import * as THREE from 'three';
import { RoomEnvironment } from 'three/addons/environments/RoomEnvironment.js';
import { CameraMode, GamePhase, HoleDefinition } from '../types/game';
import { soundEngine } from './audio';
import { BALL_RADIUS, buildHoleDiorama, BuiltDiorama } from './dioramaBuilder';
import { HOLES } from './holes';
import { ParticleSystem } from './particles';
import {
  BallState,
  computeAimTrajectory,
  stepBallPhysics,
  updateMovingObstacles,
} from './physics';
import { createProceduralTextures, TextureBundle } from './textures';

export interface GolfEngineCallbacks {
  onHudUpdate: (snapshot: {
    holeIndex: number;
    holeId: number;
    holeName: string;
    holeSubtitle: string;
    par: number;
    strokes: number;
    ballMoving: boolean;
    aiming: boolean;
    aimPower: number;
    cameraMode: CameraMode;
    orbitDragMode: boolean;
    toastMessage: string | null;
  }) => void;
  onHoleSunk: (holeIndex: number, strokes: number) => void;
  onWebGlError: () => void;
}

const MAX_PULL_DIST = 3.2;
const MIN_PULL_DEADZONE = 0.16;
const MAX_SHOT_SPEED = 11.4;
const TRAJ_DOT_COUNT = 22;

// Module-level reusable math objects (Zero GC in tick loop)
const _raycaster = new THREE.Raycaster();
const _ndc = new THREE.Vector2();
const _plane = new THREE.Plane(new THREE.Vector3(0, 1, 0), 0);
const _hitPt = new THREE.Vector3();
const _camTargetPos = new THREE.Vector3();
const _camTargetLook = new THREE.Vector3();
const _camCurrentLook = new THREE.Vector3();
const _rollAxis = new THREE.Vector3();
const _rollQuat = new THREE.Quaternion();
const _up = new THREE.Vector3(0, 1, 0);

export class GolfEngine {
  private container: HTMLElement;
  private callbacks: GolfEngineCallbacks;
  private renderer!: THREE.WebGLRenderer;
  private scene!: THREE.Scene;
  private camera!: THREE.PerspectiveCamera;
  private textures!: TextureBundle;
  private particles!: ParticleSystem;
  private isSoftwareGl = false;

  private frameId = 0;
  private disposed = false;
  private lastTime = performance.now();
  private simTime = 0;

  // Game & Hole State
  private phase: GamePhase = 'title';
  private holeIndex = 0;
  private currentHole: HoleDefinition = HOLES[0];
  private diorama: BuiltDiorama | null = null;

  private ball: BallState = {
    x: 0,
    y: BALL_RADIUS,
    z: 0,
    vx: 0,
    vy: 0,
    vz: 0,
    moving: false,
    sunk: false,
    outOfBounds: false,
    waterSplash: false,
    inCupFunnel: false,
    boostCooldown: 0,
  };
  private lastSafePos: [number, number, number] = [0, BALL_RADIUS, 0];
  private strokes = 0;
  private oobTimer = 0;
  private hitstopTimer = 0;
  private shakeIntensity = 0;
  private ballSquash = 0;

  // Ball & Aiming Meshes
  private ballMesh!: THREE.Mesh;
  private ballShadow!: THREE.Mesh;
  private readyRing!: THREE.Mesh;
  private aimGroup!: THREE.Group;
  private aimArrowMat!: THREE.MeshStandardMaterial;
  private aimShaft!: THREE.Mesh;
  private aimHead!: THREE.Mesh;
  private trajDots: THREE.Mesh[] = [];

  // Camera & Input State
  private cameraMode: CameraMode = 'follow';
  private orbitDragMode = false;
  private orbitYaw = 0;
  private orbitPitch = 0.62;
  private zoomFactor = 1.0;

  private aiming = false;
  private aimPower = 0;
  private aimDirX = 0;
  private aimDirZ = -1;
  private dragStartWorld = new THREE.Vector3();
  private isOrbitDragging = false;
  private activePointerId: number | null = null;
  private lastPointerX = 0;
  private lastPointerY = 0;

  private heldKeys = new Set<string>();
  private toastMessage: string | null = null;
  private toastTimer = 0;
  private hudSyncAccumulator = 0;
  private celebrationTimeoutId = 0;

  // Disposable core scene assets
  private coreDisposables: Array<{ dispose: () => void }> = [];

  constructor(container: HTMLElement, callbacks: GolfEngineCallbacks) {
    this.container = container;
    this.callbacks = callbacks;

    try {
      this.initThree();
      this.bindEvents();
      this.loadHole(0, true);
      this.startLoop();
    } catch {
      this.callbacks.onWebGlError();
    }
  }

  private detectSoftwareGl(): boolean {
    try {
      const probe = document.createElement('canvas');
      const gl = probe.getContext('webgl2') || probe.getContext('webgl');
      if (!gl) return true;
      const ext = gl.getExtension('WEBGL_debug_renderer_info');
      const param = ext ? ext.UNMASKED_RENDERER_WEBGL : gl.RENDERER;
      const gpu = String(gl.getParameter(param));
      gl.getExtension('WEBGL_lose_context')?.loseContext();
      return /SwiftShader|llvmpipe|softpipe|Software|Basic Render/i.test(gpu);
    } catch {
      return true;
    }
  }

  private initThree(): void {
    this.isSoftwareGl = this.detectSoftwareGl();

    this.renderer = new THREE.WebGLRenderer({
      antialias: !this.isSoftwareGl,
      powerPreference: 'high-performance',
    });
    this.renderer.outputColorSpace = THREE.SRGBColorSpace;
    this.renderer.toneMapping = THREE.ACESFilmicToneMapping;
    this.renderer.toneMappingExposure = 1.08;
    this.renderer.setPixelRatio(this.isSoftwareGl ? 1 : Math.min(window.devicePixelRatio || 1, 2));
    this.renderer.shadowMap.enabled = !this.isSoftwareGl;
    this.renderer.shadowMap.type = THREE.PCFSoftShadowMap;

    const w = this.container.clientWidth || window.innerWidth;
    const h = this.container.clientHeight || window.innerHeight;
    this.renderer.setSize(w, h);
    this.renderer.domElement.style.display = 'block';
    this.renderer.domElement.style.width = '100%';
    this.renderer.domElement.style.height = '100%';
    this.renderer.domElement.style.touchAction = 'none';
    this.container.appendChild(this.renderer.domElement);

    this.scene = new THREE.Scene();
    this.scene.background = new THREE.Color(0x1f1c18);
    this.scene.fog = new THREE.FogExp2(0x1f1c18, 0.017);

    // Mandatory Studio Environment Map via RoomEnvironment + PMREMGenerator
    const pmrem = new THREE.PMREMGenerator(this.renderer);
    const roomEnv = new RoomEnvironment();
    const envRT = pmrem.fromScene(roomEnv, 0.04);
    this.scene.environment = envRT.texture;
    roomEnv.dispose();
    pmrem.dispose();
    this.coreDisposables.push(envRT);

    this.camera = new THREE.PerspectiveCamera(42, w / h, 0.1, 120);
    this.camera.position.set(0, 8, 12);
    _camCurrentLook.set(0, 0, 0);
    this.camera.lookAt(_camCurrentLook);

    this.textures = createProceduralTextures(this.renderer);

    // 3-Point Warm/Cool Studio Lighting Rig
    const hemi = new THREE.HemisphereLight(0xaad0ed, 0x5c4632, 0.72);
    this.scene.add(hemi);

    const keyLight = new THREE.DirectionalLight(0xfff1d6, 1.9);
    keyLight.position.set(9, 16, 10);
    keyLight.castShadow = !this.isSoftwareGl;
    keyLight.shadow.mapSize.set(2048, 2048);
    keyLight.shadow.camera.near = 2;
    keyLight.shadow.camera.far = 42;
    const d = 14;
    keyLight.shadow.camera.left = -d;
    keyLight.shadow.camera.right = d;
    keyLight.shadow.camera.top = d;
    keyLight.shadow.camera.bottom = -d;
    keyLight.shadow.bias = -0.0005;
    keyLight.shadow.normalBias = 0.02;
    this.scene.add(keyLight);

    const rimLight = new THREE.DirectionalLight(0xc2dfff, 0.65);
    rimLight.position.set(-10, 9, -12);
    this.scene.add(rimLight);

    // Grounded Architect Studio Tabletop beneath the diorama plinth
    const tableGeo = new THREE.PlaneGeometry(90, 90);
    const tableMat = new THREE.MeshStandardMaterial({
      map: this.textures.tableWoodMap,
      roughness: 0.78,
      metalness: 0.04,
    });
    const tableMesh = new THREE.Mesh(tableGeo, tableMat);
    tableMesh.rotation.x = -Math.PI / 2;
    tableMesh.position.y = -1.14;
    tableMesh.receiveShadow = true;
    this.scene.add(tableMesh);
    this.coreDisposables.push(tableGeo, tableMat);

    // Golf Ball (Dimpled Physical Material with Clearcoat)
    const ballGeo = new THREE.SphereGeometry(BALL_RADIUS, 28, 20);
    const ballMat = new THREE.MeshPhysicalMaterial({
      color: 0xfbf8f1,
      roughness: 0.25,
      metalness: 0.02,
      clearcoat: 1.0,
      clearcoatRoughness: 0.1,
      bumpMap: this.textures.ballBumpMap,
      bumpScale: 0.008,
    });
    this.ballMesh = new THREE.Mesh(ballGeo, ballMat);
    this.ballMesh.castShadow = true;
    this.ballMesh.receiveShadow = true;
    this.scene.add(this.ballMesh);
    this.coreDisposables.push(ballGeo, ballMat);

    // Soft Contact Shadow beneath ball
    const shGeo = new THREE.PlaneGeometry(BALL_RADIUS * 3.1, BALL_RADIUS * 3.1);
    const shMat = new THREE.MeshBasicMaterial({
      map: this.textures.contactShadowMap,
      transparent: true,
      depthWrite: false,
      opacity: 0.55,
    });
    this.ballShadow = new THREE.Mesh(shGeo, shMat);
    this.ballShadow.rotation.x = -Math.PI / 2;
    this.scene.add(this.ballShadow);
    this.coreDisposables.push(shGeo, shMat);

    // Ready-to-putt indicator ring around ball
    const ringGeo = new THREE.RingGeometry(BALL_RADIUS * 1.45, BALL_RADIUS * 1.85, 32);
    const ringMat = new THREE.MeshBasicMaterial({
      color: 0xf5d47a,
      transparent: true,
      opacity: 0.65,
      side: THREE.DoubleSide,
      polygonOffset: true,
      polygonOffsetFactor: -1,
      polygonOffsetUnits: -1,
    });
    this.readyRing = new THREE.Mesh(ringGeo, ringMat);
    this.readyRing.rotation.x = -Math.PI / 2;
    this.scene.add(this.readyRing);
    this.coreDisposables.push(ringGeo, ringMat);

    // Aiming 3D Arrow & Trajectory Dots
    this.aimGroup = new THREE.Group();
    this.aimArrowMat = new THREE.MeshStandardMaterial({
      color: 0x62d98e,
      emissive: new THREE.Color(0x2d8f53),
      emissiveIntensity: 0.45,
      roughness: 0.35,
    });
    const shaftGeo = new THREE.BoxGeometry(0.11, 0.04, 1.0);
    shaftGeo.translate(0, 0, -0.5); // Extends toward -Z from origin
    this.aimShaft = new THREE.Mesh(shaftGeo, this.aimArrowMat);

    const headGeo = new THREE.ConeGeometry(0.16, 0.32, 4);
    headGeo.rotateX(-Math.PI / 2);
    headGeo.rotateZ(Math.PI / 4);
    this.aimHead = new THREE.Mesh(headGeo, this.aimArrowMat);
    this.aimGroup.add(this.aimShaft, this.aimHead);
    this.aimGroup.visible = false;
    this.scene.add(this.aimGroup);
    this.coreDisposables.push(shaftGeo, headGeo, this.aimArrowMat);

    const dotGeo = new THREE.SphereGeometry(0.042, 10, 8);
    const dotMat = new THREE.MeshBasicMaterial({
      color: 0xfbf4e4,
      transparent: true,
      opacity: 0.85,
    });
    this.coreDisposables.push(dotGeo, dotMat);
    for (let i = 0; i < TRAJ_DOT_COUNT; i++) {
      const dot = new THREE.Mesh(dotGeo, dotMat);
      dot.visible = false;
      this.scene.add(dot);
      this.trajDots.push(dot);
    }

    // Pooled Particles
    this.particles = new ParticleSystem();
    this.scene.add(this.particles.mesh);

    if (!this.isSoftwareGl) {
      this.renderer.compile(this.scene, this.camera);
    }
  }

  public setPhase(phase: GamePhase): void {
    this.phase = phase;
    if (phase !== 'playing') {
      this.aiming = false;
      this.aimGroup.visible = false;
      this.hideTrajDots();
    }
    this.emitHud();
  }

  public setCameraMode(mode: CameraMode): void {
    this.cameraMode = mode;
    this.emitHud();
  }

  public setOrbitDragMode(enabled: boolean): void {
    this.orbitDragMode = enabled;
    this.aiming = false;
    this.aimGroup.visible = false;
    this.hideTrajDots();
    this.emitHud();
  }

  public resetBallToLie(): void {
    if (this.phase !== 'playing' || this.ball.sunk) return;
    this.ball.x = this.lastSafePos[0];
    this.ball.y = this.lastSafePos[1];
    this.ball.z = this.lastSafePos[2];
    this.ball.vx = 0;
    this.ball.vy = 0;
    this.ball.vz = 0;
    this.ball.moving = false;
    this.ball.outOfBounds = false;
    this.ball.inCupFunnel = false;
    this.aiming = false;
    this.aimGroup.visible = false;
    this.hideTrajDots();
    this.showToast('Reset to last lie');
    this.emitHud();
  }

  public restartHole(): void {
    this.loadHole(this.holeIndex, false);
  }

  public loadHole(index: number, snapCamera = false): void {
    window.clearTimeout(this.celebrationTimeoutId);
    this.holeIndex = Math.max(0, Math.min(HOLES.length - 1, index));
    this.currentHole = HOLES[this.holeIndex];

    if (this.diorama) {
      this.scene.remove(this.diorama.root);
      this.diorama.dispose();
      this.diorama = null;
    }

    this.diorama = buildHoleDiorama(this.currentHole, this.textures);
    this.scene.add(this.diorama.root);

    // Update sky/fog tint subtly per hole
    const bg = new THREE.Color(this.currentHole.skyTint);
    this.scene.background = bg;
    if (this.scene.fog instanceof THREE.FogExp2) {
      this.scene.fog.color.copy(bg);
    }

    const [tx, ty, tz] = this.currentHole.tee;
    this.ball = {
      x: tx,
      y: ty + BALL_RADIUS,
      z: tz,
      vx: 0,
      vy: 0,
      vz: 0,
      moving: false,
      sunk: false,
      outOfBounds: false,
      waterSplash: false,
      inCupFunnel: false,
      boostCooldown: 0,
    };
    this.lastSafePos = [tx, ty + BALL_RADIUS, tz];
    this.strokes = 0;
    this.oobTimer = 0;
    this.aiming = false;
    this.aimPower = 0;
    this.aimGroup.visible = false;
    this.hideTrajDots();
    this.orbitYaw = this.currentHole.initialYaw;
    this.orbitPitch = 0.62;
    this.zoomFactor = 1.0;

    this.syncBallMesh(0);

    if (snapCamera) {
      const [ox, oy, oz] = this.currentHole.overviewTarget;
      _camCurrentLook.set(ox, oy, oz);
      this.camera.position.set(ox, oy + 7, oz + 9);
    }
    this.emitHud();
  }

  private showToast(msg: string, duration = 2.1): void {
    this.toastMessage = msg;
    this.toastTimer = duration;
    this.emitHud();
  }

  private hideTrajDots(): void {
    for (const d of this.trajDots) {
      d.visible = false;
    }
  }

  private bindEvents(): void {
    const dom = this.renderer.domElement;

    dom.addEventListener('contextmenu', this.onContextMenu);
    dom.addEventListener('pointerdown', this.onPointerDown);
    window.addEventListener('pointermove', this.onPointerMove);
    window.addEventListener('pointerup', this.onPointerUp);
    window.addEventListener('pointercancel', this.onPointerUp);
    dom.addEventListener('wheel', this.onWheel, { passive: false });
    window.addEventListener('resize', this.onResize);
    window.addEventListener('keydown', this.onKeyDown);
    window.addEventListener('keyup', this.onKeyUp);
    window.addEventListener('blur', this.onBlur);
    dom.addEventListener('webglcontextlost', this.onContextLost);
  }

  private onContextMenu = (e: MouseEvent): void => {
    e.preventDefault();
  };

  private onContextLost = (e: Event): void => {
    e.preventDefault();
    this.callbacks.onWebGlError();
  };

  private getRayPlanePoint(clientX: number, clientY: number, planeY: number, out: THREE.Vector3): boolean {
    const rect = this.renderer.domElement.getBoundingClientRect();
    if (rect.width <= 0 || rect.height <= 0) return false;
    _ndc.x = ((clientX - rect.left) / rect.width) * 2 - 1;
    _ndc.y = -((clientY - rect.top) / rect.height) * 2 + 1;
    _raycaster.setFromCamera(_ndc, this.camera);
    _plane.set(new THREE.Vector3(0, 1, 0), -planeY);
    return _raycaster.ray.intersectPlane(_plane, out) !== null;
  }

  private onPointerDown = (e: PointerEvent): void => {
    soundEngine.unlock();
    if (this.phase !== 'playing') return;

    this.activePointerId = e.pointerId;
    this.lastPointerX = e.clientX;
    this.lastPointerY = e.clientY;

    // Right button, middle button, Shift+click, or explicit Orbit Drag Mode => Orbit camera
    if (e.button === 2 || e.button === 1 || e.shiftKey || this.orbitDragMode || this.ball.moving || this.ball.sunk) {
      this.isOrbitDragging = true;
      return;
    }

    // Left-click / single touch when ball is stationary => Aim & Power Slingshot
    if (e.button === 0) {
      if (this.getRayPlanePoint(e.clientX, e.clientY, this.ball.y, _hitPt)) {
        this.dragStartWorld.copy(_hitPt);
        this.aiming = true;
        this.aimPower = 0;
        this.emitHud();
      }
    }
  };

  private onPointerMove = (e: PointerEvent): void => {
    if (this.activePointerId !== null && e.pointerId !== this.activePointerId) return;

    if (this.isOrbitDragging) {
      const dx = e.clientX - this.lastPointerX;
      const dy = e.clientY - this.lastPointerY;
      this.lastPointerX = e.clientX;
      this.lastPointerY = e.clientY;
      this.orbitYaw -= dx * 0.007;
      this.orbitPitch = THREE.MathUtils.clamp(this.orbitPitch + dy * 0.0055, 0.25, 1.32);
      return;
    }

    if (this.aiming && this.phase === 'playing' && !this.ball.moving && !this.ball.sunk) {
      if (this.getRayPlanePoint(e.clientX, e.clientY, this.ball.y, _hitPt)) {
        const pullX = this.dragStartWorld.x - _hitPt.x;
        const pullZ = this.dragStartWorld.z - _hitPt.z;
        const dist = Math.hypot(pullX, pullZ);

        if (dist < MIN_PULL_DEADZONE) {
          this.aimPower = 0;
          this.aimGroup.visible = false;
          this.hideTrajDots();
        } else {
          this.aimDirX = pullX / dist;
          this.aimDirZ = pullZ / dist;
          const clamped = Math.min(MAX_PULL_DIST, dist - MIN_PULL_DEADZONE);
          this.aimPower = clamped / (MAX_PULL_DIST - MIN_PULL_DEADZONE);
          this.updateAimVisuals();
        }
      }
    }
  };

  private onPointerUp = (e: PointerEvent): void => {
    if (this.activePointerId !== null && e.pointerId !== this.activePointerId) return;
    this.activePointerId = null;

    if (this.isOrbitDragging) {
      this.isOrbitDragging = false;
      return;
    }

    if (this.aiming) {
      this.aiming = false;
      this.aimGroup.visible = false;
      this.hideTrajDots();

      if (this.aimPower > 0.02 && this.phase === 'playing' && !this.ball.moving && !this.ball.sunk) {
        this.shootBall(this.aimDirX, this.aimDirZ, this.aimPower);
      }
      this.aimPower = 0;
      this.emitHud();
    }
  };

  private onWheel = (e: WheelEvent): void => {
    if (this.phase !== 'playing') return;
    e.preventDefault();
    this.zoomFactor = THREE.MathUtils.clamp(this.zoomFactor + e.deltaY * 0.0009, 0.58, 1.65);
  };

  private onKeyDown = (e: KeyboardEvent): void => {
    this.heldKeys.add(e.code);
    if (this.phase === 'playing') {
      if (e.code === 'KeyR') {
        this.resetBallToLie();
      } else if (e.code === 'KeyC') {
        this.setCameraMode(this.cameraMode === 'follow' ? 'overhead' : 'follow');
      } else if (e.code === 'Escape' && this.aiming) {
        // Cancel current aim without shooting
        this.aiming = false;
        this.aimPower = 0;
        this.aimGroup.visible = false;
        this.hideTrajDots();
        this.emitHud();
      }
    }
  };

  private onKeyUp = (e: KeyboardEvent): void => {
    this.heldKeys.delete(e.code);
  };

  private onBlur = (): void => {
    this.heldKeys.clear();
    this.isOrbitDragging = false;
    if (this.aiming) {
      this.aiming = false;
      this.aimPower = 0;
      this.aimGroup.visible = false;
      this.hideTrajDots();
      this.emitHud();
    }
  };

  private onResize = (): void => {
    if (this.disposed) return;
    const w = this.container.clientWidth || window.innerWidth;
    const h = this.container.clientHeight || window.innerHeight;
    if (w <= 0 || h <= 0) return;
    this.camera.aspect = w / h;
    this.camera.updateProjectionMatrix();
    this.renderer.setSize(w, h);
  };

  private updateAimVisuals(): void {
    const p = this.aimPower;
    if (p <= 0.02) {
      this.aimGroup.visible = false;
      this.hideTrajDots();
      return;
    }

    this.aimGroup.visible = true;
    this.aimGroup.position.set(this.ball.x, this.ball.y - BALL_RADIUS + 0.03, this.ball.z);
    // Arrow points along -Z in local space; align -Z with (aimDirX, aimDirZ)
    const yaw = Math.atan2(-this.aimDirX, -this.aimDirZ);
    this.aimGroup.rotation.y = yaw;

    const arrowLen = 0.55 + p * 2.1;
    this.aimShaft.scale.z = arrowLen;
    this.aimHead.position.set(0, 0, -(arrowLen + 0.14));

    // Smooth color shift: Emerald -> Warm Gold -> Coral Red
    if (p < 0.5) {
      this.aimArrowMat.color.setHex(0x62d98e).lerp(new THREE.Color(0xf5b841), p * 2);
    } else {
      this.aimArrowMat.color.setHex(0xf5b841).lerp(new THREE.Color(0xe85942), (p - 0.5) * 2);
    }
    this.aimArrowMat.emissive.copy(this.aimArrowMat.color).multiplyScalar(0.42);

    // Dotted trajectory preview with 1st bank reflection
    const speed = (0.18 + 0.82 * Math.pow(p, 1.15)) * MAX_SHOT_SPEED;
    const pts = computeAimTrajectory(
      this.ball.x,
      this.ball.y,
      this.ball.z,
      this.aimDirX * speed,
      this.aimDirZ * speed,
      this.currentHole
    );

    const step = Math.max(1, Math.floor(pts.length / TRAJ_DOT_COUNT));
    let dotIdx = 0;
    for (let i = 1; i < pts.length && dotIdx < TRAJ_DOT_COUNT; i += step) {
      const dot = this.trajDots[dotIdx++];
      dot.position.set(pts[i][0], pts[i][1], pts[i][2]);
      const fade = 1 - dotIdx / TRAJ_DOT_COUNT;
      dot.scale.setScalar(0.6 + fade * 0.55);
      dot.visible = true;
    }
    while (dotIdx < TRAJ_DOT_COUNT) {
      this.trajDots[dotIdx++].visible = false;
    }
  }

  private shootBall(dirX: number, dirZ: number, power: number): void {
    this.lastSafePos = [this.ball.x, this.ball.y, this.ball.z];
    const speed = (0.18 + 0.82 * Math.pow(power, 1.15)) * MAX_SHOT_SPEED;
    this.ball.vx = dirX * speed;
    this.ball.vz = dirZ * speed;
    this.ball.moving = true;
    this.strokes += 1;
    this.ballSquash = Math.min(0.28, 0.08 + power * 0.2);

    soundEngine.playPutt(power);
    this.particles.emitTurfPuff(this.ball.x, this.ball.y - BALL_RADIUS, this.ball.z, Math.round(6 + power * 8));
    this.emitHud();
  }

  private syncBallMesh(dt: number): void {
    this.ballMesh.position.set(this.ball.x, this.ball.y, this.ball.z);
    this.ballMesh.visible = !this.ball.outOfBounds;

    // Squash & stretch recovery
    if (this.ballSquash > 0.001) {
      this.ballSquash = Math.max(0, this.ballSquash - dt * 2.8);
    }
    const sq = this.ballSquash;
    this.ballMesh.scale.set(1 + sq * 0.6, 1 - sq * 0.7, 1 + sq * 0.6);

    // Physical ball roll rotation
    const speed = Math.hypot(this.ball.vx, this.ball.vz);
    if (speed > 0.01 && dt > 0) {
      _rollAxis.set(this.ball.vz, 0, -this.ball.vx).normalize();
      const angle = (speed * dt) / BALL_RADIUS;
      _rollQuat.setFromAxisAngle(_rollAxis, angle);
      this.ballMesh.quaternion.premultiply(_rollQuat);
    }

    // Contact shadow & Ready Ring
    this.ballShadow.position.set(this.ball.x, this.ball.y - BALL_RADIUS + 0.006, this.ball.z);
    this.ballShadow.visible = !this.ball.outOfBounds && !this.ball.sunk;

    const showReady = this.phase === 'playing' && !this.ball.moving && !this.ball.sunk && !this.ball.outOfBounds;
    this.readyRing.visible = showReady;
    if (showReady) {
      this.readyRing.position.set(this.ball.x, this.ball.y - BALL_RADIUS + 0.009, this.ball.z);
      const breath = 1 + Math.sin(this.simTime * 3.2) * 0.06;
      this.readyRing.scale.setScalar(breath);
    }
  }

  private emitHud(): void {
    this.callbacks.onHudUpdate({
      holeIndex: this.holeIndex,
      holeId: this.currentHole.id,
      holeName: this.currentHole.name,
      holeSubtitle: this.currentHole.subtitle,
      par: this.currentHole.par,
      strokes: this.strokes,
      ballMoving: this.ball.moving,
      aiming: this.aiming,
      aimPower: this.aimPower,
      cameraMode: this.cameraMode,
      orbitDragMode: this.orbitDragMode,
      toastMessage: this.toastMessage,
    });
  }

  private startLoop(): void {
    this.lastTime = performance.now();
    this.tick();
  }

  private afterDraw(cb: () => void): void {
    const gl = this.renderer.getContext() as WebGL2RenderingContext;
    if (!gl.fenceSync) {
      this.frameId = window.setTimeout(cb, 80);
      return;
    }
    const sync = gl.fenceSync(gl.SYNC_GPU_COMMANDS_COMPLETE, 0);
    gl.flush();
    const poll = () => {
      if (this.disposed) return;
      const state = sync && gl.getSyncParameter(sync, gl.SYNC_STATUS);
      if (state === gl.UNSIGNALED) {
        this.frameId = window.setTimeout(poll, 5);
      } else {
        if (sync) gl.deleteSync(sync);
        this.frameId = window.setTimeout(cb, 80);
      }
    };
    this.frameId = window.setTimeout(poll, 5);
  }

  private tick = (): void => {
    if (this.disposed) return;

    const now = performance.now();
    const rawDt = (now - this.lastTime) / 1000;
    this.lastTime = now;
    const dt = Math.min(Math.max(rawDt, 0.001), 0.05);

    // Hitstop micro-freeze on heavy bumper impacts
    let physicsDt = dt;
    if (this.hitstopTimer > 0) {
      this.hitstopTimer = Math.max(0, this.hitstopTimer - dt);
      physicsDt = dt * 0.15;
    }

    if (this.phase !== 'paused') {
      this.simTime += physicsDt;
    }

    // Keyboard camera orbit (Q/E or Left/Right)
    if (this.phase === 'playing') {
      const orbitSpd = 1.85 * dt;
      if (this.heldKeys.has('KeyQ') || this.heldKeys.has('ArrowLeft') || this.heldKeys.has('KeyA')) {
        this.orbitYaw += orbitSpd;
      }
      if (this.heldKeys.has('KeyE') || this.heldKeys.has('ArrowRight') || this.heldKeys.has('KeyD')) {
        this.orbitYaw -= orbitSpd;
      }
      if (this.heldKeys.has('ArrowUp') || this.heldKeys.has('KeyW')) {
        this.orbitPitch = Math.max(0.26, this.orbitPitch - 1.1 * dt);
      }
      if (this.heldKeys.has('ArrowDown') || this.heldKeys.has('KeyS')) {
        this.orbitPitch = Math.min(1.3, this.orbitPitch + 1.1 * dt);
      }
    }

    // Update Diorama Animations (Moving obstacles, windmill blades, gears, water shimmer, flag lift)
    if (this.diorama && this.phase !== 'paused') {
      updateMovingObstacles(this.diorama.movingObstacles, this.simTime, physicsDt);

      for (const prop of this.diorama.animatedProps) {
        if (prop.rotor && prop.spinSpeed !== 0) {
          // Windmill spins around Z, gear spins around Y
          if (prop.rotor.position.z > 0.4) {
            prop.rotor.rotation.z += prop.spinSpeed * physicsDt;
          } else {
            prop.rotor.rotation.y += prop.spinSpeed * physicsDt;
          }
        }
      }

      // Subtle water ripple UV scroll
      if (this.diorama.waterMeshes.length > 0) {
        this.textures.waterNormalMap.offset.x = (this.simTime * 0.03) % 1;
        this.textures.waterNormalMap.offset.y = (this.simTime * 0.02) % 1;
      }

      // Decay static bumper flashes
      for (const sb of this.diorama.staticBumpers) {
        if (sb.hitFlash > 0) {
          sb.hitFlash = Math.max(0, sb.hitFlash - dt * 5.0);
          sb.flashMaterial.emissiveIntensity = 0.15 + sb.hitFlash * 2.4;
          const sc = 1 + sb.hitFlash * 0.16;
          sb.group.scale.set(sc, 1 - sb.hitFlash * 0.1, sc);
        } else {
          sb.group.scale.set(1, 1, 1);
        }
      }

      // Flagstick lift when ball approaches cup or sinks
      const [cx, cy, cz] = this.currentHole.cup;
      const distToCup = Math.hypot(this.ball.x - cx, this.ball.z - cz);
      const liftTarget = this.ball.sunk ? 1.15 : distToCup < 1.35 ? 0.65 : 0.0;
      const targetY = cy - 0.24 + liftTarget;
      this.diorama.flagGroup.position.y = THREE.MathUtils.damp(
        this.diorama.flagGroup.position.y,
        targetY,
        7.5,
        dt
      );
      this.diorama.flagGroup.rotation.y = Math.sin(this.simTime * 2.2) * 0.08;
    }

    // Step Physics when ball is active
    if (this.phase === 'playing' && this.diorama && !this.ball.sunk) {
      if (this.ball.outOfBounds) {
        this.oobTimer += dt;
        if (this.oobTimer > 0.85) {
          this.oobTimer = 0;
          this.strokes += 1;
          this.ball.x = this.lastSafePos[0];
          this.ball.y = this.lastSafePos[1];
          this.ball.z = this.lastSafePos[2];
          this.ball.vx = 0;
          this.ball.vy = 0;
          this.ball.vz = 0;
          this.ball.outOfBounds = false;
          this.ball.waterSplash = false;
          this.ball.moving = false;
          this.showToast('Hazard penalty · +1 stroke');
          this.emitHud();
        }
      } else if (this.ball.moving) {
        const prevMoving = this.ball.moving;
        const ev = stepBallPhysics(this.ball, this.currentHole, this.diorama.movingObstacles, physicsDt);

        if (ev.railHitSpeed > 0.3) {
          soundEngine.playRailHit(ev.railHitSpeed);
          this.ballSquash = Math.min(0.22, ev.railHitSpeed * 0.025);
          if (ev.railHitSpeed > 4.2) {
            this.shakeIntensity = Math.min(0.1, ev.railHitSpeed * 0.012);
          }
        }

        if (ev.staticBumperHitIdx >= 0) {
          const bVis = this.diorama.staticBumpers[ev.staticBumperHitIdx];
          if (bVis) bVis.hitFlash = 1.0;
          soundEngine.playBumperBounce(ev.staticBumperHitSpeed);
          this.particles.emitBumperSparks(ev.impactX, ev.impactY, ev.impactZ, 16);
          this.hitstopTimer = 0.04;
          this.shakeIntensity = Math.min(0.16, 0.05 + ev.staticBumperHitSpeed * 0.015);
          this.ballSquash = 0.25;
        }

        if (ev.movingBumperHitIdx >= 0) {
          const mVis = this.diorama.movingObstacles[ev.movingBumperHitIdx];
          if (mVis) mVis.hitFlash = 1.0;
          soundEngine.playBumperBounce(ev.movingBumperHitSpeed);
          this.particles.emitBumperSparks(ev.impactX, ev.impactY, ev.impactZ, 14);
          this.hitstopTimer = 0.035;
          this.shakeIntensity = Math.min(0.15, 0.04 + ev.movingBumperHitSpeed * 0.014);
          this.ballSquash = 0.24;
        }

        if (ev.boostTriggered) {
          soundEngine.playBoost();
          this.particles.emitTurfPuff(this.ball.x, this.ball.y - BALL_RADIUS, this.ball.z, 10);
        }

        if (ev.outOfBounds) {
          soundEngine.playSplash();
          if (ev.waterSplash) {
            this.particles.emitWaterSplash(ev.impactX, ev.impactY, ev.impactZ);
          }
          this.oobTimer = 0;
        }

        if (ev.sunk) {
          const isHoleInOne = this.strokes === 1;
          const isUnderPar = this.strokes < this.currentHole.par;
          soundEngine.playCupDrop(isHoleInOne, isUnderPar);
          this.particles.emitHoleCelebration(cx(this.currentHole), cy(this.currentHole), cz(this.currentHole), isHoleInOne);
          if (isHoleInOne) {
            this.shakeIntensity = 0.14;
            this.celebrationTimeoutId = window.setTimeout(() => {
              if (!this.disposed) {
                this.particles.emitHoleCelebration(
                  this.currentHole.cup[0],
                  this.currentHole.cup[1] + 0.25,
                  this.currentHole.cup[2],
                  true
                );
              }
            }, 280);
          }
          this.phase = 'hole-complete';
          this.emitHud();
          this.callbacks.onHoleSunk(this.holeIndex, this.strokes);
        } else if (prevMoving && !this.ball.moving) {
          this.emitHud();
        }
      }
    }

    this.syncBallMesh(dt);
    this.particles.update(dt);
    this.updateCamera(dt);

    if (this.toastTimer > 0) {
      this.toastTimer -= dt;
      if (this.toastTimer <= 0) {
        this.toastMessage = null;
        this.emitHud();
      }
    }

    if (this.aiming) {
      this.hudSyncAccumulator += dt;
      if (this.hudSyncAccumulator > 0.05) {
        this.hudSyncAccumulator = 0;
        this.emitHud();
      }
    }

    this.renderer.render(this.scene, this.camera);

    if (this.isSoftwareGl) {
      this.afterDraw(this.tick);
    } else {
      this.frameId = requestAnimationFrame(this.tick);
    }
  };

  private updateCamera(dt: number): void {
    if (this.phase === 'title') {
      // Serene live-world camera pan around the 1st diorama hole
      const [ox, oy, oz] = this.currentHole.overviewTarget;
      const angle = this.simTime * 0.18 + 0.45;
      const dist = this.currentHole.overviewDist * 0.92;
      _camTargetPos.set(ox + Math.sin(angle) * dist, oy + 7.4, oz + Math.cos(angle) * dist);
      _camTargetLook.set(ox, oy + 0.4, oz);
    } else if (this.phase === 'hole-complete' || this.cameraMode === 'overview') {
      const [ox, oy, oz] = this.currentHole.overviewTarget;
      const angle = this.orbitYaw + (this.phase === 'hole-complete' ? Math.sin(this.simTime * 0.4) * 0.25 : 0);
      const dist = this.currentHole.overviewDist * this.zoomFactor;
      _camTargetPos.set(
        ox + Math.sin(angle) * dist * Math.cos(this.orbitPitch * 0.45),
        oy + 7.2 * this.zoomFactor + Math.sin(this.orbitPitch) * 3.0,
        oz + Math.cos(angle) * dist * Math.cos(this.orbitPitch * 0.45)
      );
      _camTargetLook.set(ox, oy, oz);
    } else if (this.cameraMode === 'overhead') {
      const [ox, oy, oz] = this.currentHole.overviewTarget;
      _camTargetPos.set(ox + Math.sin(this.orbitYaw) * 1.4, oy + 16.5 * this.zoomFactor, oz + Math.cos(this.orbitYaw) * 1.4);
      _camTargetLook.set(ox, oy, oz);
    } else {
      // 'follow' camera focused smoothly behind the ball along orbitYaw
      const dist = 6.2 * this.zoomFactor;
      const horiz = dist * Math.cos(this.orbitPitch);
      const vert = dist * Math.sin(this.orbitPitch) + 1.2;
      _camTargetPos.set(
        this.ball.x + Math.sin(this.orbitYaw) * horiz,
        this.ball.y + vert,
        this.ball.z + Math.cos(this.orbitYaw) * horiz
      );
      _camTargetLook.set(this.ball.x, this.ball.y + 0.15, this.ball.z);
    }

    const lambda = this.phase === 'title' ? 3.5 : 8.5;
    this.camera.position.x = THREE.MathUtils.damp(this.camera.position.x, _camTargetPos.x, lambda, dt);
    this.camera.position.y = THREE.MathUtils.damp(this.camera.position.y, _camTargetPos.y, lambda, dt);
    this.camera.position.z = THREE.MathUtils.damp(this.camera.position.z, _camTargetPos.z, lambda, dt);

    _camCurrentLook.x = THREE.MathUtils.damp(_camCurrentLook.x, _camTargetLook.x, lambda, dt);
    _camCurrentLook.y = THREE.MathUtils.damp(_camCurrentLook.y, _camTargetLook.y, lambda, dt);
    _camCurrentLook.z = THREE.MathUtils.damp(_camCurrentLook.z, _camTargetLook.z, lambda, dt);

    // Decaying camera shake on heavy impacts
    if (this.shakeIntensity > 0.001) {
      this.shakeIntensity = Math.max(0, this.shakeIntensity - dt * 0.65);
      const sx = (Math.random() - 0.5) * this.shakeIntensity;
      const sy = (Math.random() - 0.5) * this.shakeIntensity;
      this.camera.position.x += sx;
      this.camera.position.y += sy;
    }

    this.camera.lookAt(_camCurrentLook);
  }

  public dispose(): void {
    this.disposed = true;
    cancelAnimationFrame(this.frameId);
    window.clearTimeout(this.frameId);
    window.clearTimeout(this.celebrationTimeoutId);

    const dom = this.renderer.domElement;
    dom.removeEventListener('contextmenu', this.onContextMenu);
    dom.removeEventListener('pointerdown', this.onPointerDown);
    window.removeEventListener('pointermove', this.onPointerMove);
    window.removeEventListener('pointerup', this.onPointerUp);
    window.removeEventListener('pointercancel', this.onPointerUp);
    dom.removeEventListener('wheel', this.onWheel);
    window.removeEventListener('resize', this.onResize);
    window.removeEventListener('keydown', this.onKeyDown);
    window.removeEventListener('keyup', this.onKeyUp);
    window.removeEventListener('blur', this.onBlur);
    dom.removeEventListener('webglcontextlost', this.onContextLost);

    if (this.diorama) {
      this.diorama.dispose();
    }
    this.particles.dispose();
    this.textures.dispose();
    for (const d of this.coreDisposables) {
      d.dispose();
    }
    this.renderer.dispose();
    if (dom.parentNode === this.container) {
      this.container.removeChild(dom);
    }
  }
}

function cx(h: HoleDefinition): number {
  return h.cup[0];
}
function cy(h: HoleDefinition): number {
  return h.cup[1];
}
function cz(h: HoleDefinition): number {
  return h.cup[2];
}
