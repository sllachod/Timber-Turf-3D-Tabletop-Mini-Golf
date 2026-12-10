import * as THREE from 'three';
import {
  DioramaPropDef,
  FloorSlabDef,
  HoleDefinition,
  MovingObstacleDef,
  StaticBumperDef,
} from '../types/game';
import { createFlagPennantTexture, TextureBundle } from './textures';

export const CUP_RADIUS = 0.28;
export const BALL_RADIUS = 0.14;

export interface BumperVisual {
  group: THREE.Group;
  flashMaterial: THREE.MeshStandardMaterial;
  hitFlash: number;
  baseScale: number;
}

export interface MovingObstacleVisual {
  def: MovingObstacleDef;
  group: THREE.Group;
  flashMaterials: THREE.MeshStandardMaterial[];
  hitFlash: number;
  // Computed current transform for physics sync
  cx: number;
  cy: number;
  cz: number;
  vx: number;
  vz: number;
  angle: number;
}

export interface AnimatedPropHandle {
  group: THREE.Group;
  rotor?: THREE.Object3D;
  spinSpeed: number;
}

export interface BuiltDiorama {
  root: THREE.Group;
  flagGroup: THREE.Group;
  teeMarker: THREE.Mesh;
  staticBumpers: BumperVisual[];
  movingObstacles: MovingObstacleVisual[];
  animatedProps: AnimatedPropHandle[];
  waterMeshes: THREE.Mesh[];
  dispose: () => void;
}

/** Build a sloped or flat rectangular prism slab with top sloping from y0 (lz=-d/2) to y1 (lz=+d/2) */
function createSlopedSlabGeometry(w: number, d: number, y0: number, y1: number, thickness: number): THREE.BufferGeometry {
  const hw = w * 0.5;
  const hd = d * 0.5;
  const minY = Math.min(y0, y1) - thickness;

  // 24 vertices (4 per face for crisp flat normals & UVs)
  const positions = new Float32Array([
    // Top face (sloped)
    -hw, y0, -hd,  hw, y0, -hd,  hw, y1, hd,  -hw, y1, hd,
    // Bottom face
    -hw, minY, hd,  hw, minY, hd,  hw, minY, -hd,  -hw, minY, -hd,
    // Front (+Z)
    -hw, y1, hd,  hw, y1, hd,  hw, minY, hd,  -hw, minY, hd,
    // Back (-Z)
    hw, y0, -hd,  -hw, y0, -hd,  -hw, minY, -hd,  hw, minY, -hd,
    // Left (-X)
    -hw, y0, -hd,  -hw, y1, hd,  -hw, minY, hd,  -hw, minY, -hd,
    // Right (+X)
    hw, y1, hd,  hw, y0, -hd,  hw, minY, -hd,  hw, minY, hd,
  ]);

  const uScale = w * 0.35;
  const vScale = d * 0.35;
  const uvs = new Float32Array([
    0, 0,  uScale, 0,  uScale, vScale,  0, vScale,
    0, 0,  uScale, 0,  uScale, vScale,  0, vScale,
    0, 1,  uScale, 1,  uScale, 0,  0, 0,
    0, 1,  uScale, 1,  uScale, 0,  0, 0,
    0, 1,  vScale, 1,  vScale, 0,  0, 0,
    0, 1,  vScale, 1,  vScale, 0,  0, 0,
  ]);

  const indices: number[] = [];
  for (let f = 0; f < 6; f++) {
    const o = f * 4;
    indices.push(o, o + 2, o + 1, o, o + 3, o + 2);
  }

  const geo = new THREE.BufferGeometry();
  geo.setAttribute('position', new THREE.BufferAttribute(positions, 3));
  geo.setAttribute('uv', new THREE.BufferAttribute(uvs, 2));
  geo.setIndex(indices);
  geo.computeVertexNormals();
  return geo;
}

/** Build a flat rectangular slab with a true circular hole punched out for the cup */
function createCupSlabGeometry(
  w: number,
  d: number,
  thickness: number,
  cupLocalX: number,
  cupLocalZ: number,
  cupRadius: number
): THREE.ExtrudeGeometry {
  const hw = w * 0.5;
  const hd = d * 0.5;
  // Shape is in XY; after rotateX(-PI/2), shape X -> world X, shape Y -> world -Z
  const shape = new THREE.Shape();
  shape.moveTo(-hw, -hd);
  shape.lineTo(hw, -hd);
  shape.lineTo(hw, hd);
  shape.lineTo(-hw, hd);
  shape.closePath();

  const hole = new THREE.Path();
  // Map world cupLocalZ -> shapeY = -cupLocalZ
  hole.absarc(cupLocalX, -cupLocalZ, cupRadius, 0, Math.PI * 2, true);
  shape.holes.push(hole);

  const geo = new THREE.ExtrudeGeometry(shape, {
    depth: thickness,
    bevelEnabled: false,
    curveSegments: 28,
  });
  geo.rotateX(-Math.PI / 2);
  // Extrude went +Y from 0..thickness; shift down so top is at Y = 0
  geo.translate(0, -thickness, 0);

  // Normalize UVs in world-meter scale for crisp turf stripes
  const uv = geo.attributes.uv;
  const pos = geo.attributes.position;
  for (let i = 0; i < pos.count; i++) {
    const x = pos.getX(i);
    const z = pos.getZ(i);
    uv.setXY(i, (x + hw) * 0.35, (z + hd) * 0.35);
  }
  uv.needsUpdate = true;
  geo.computeVertexNormals();
  return geo;
}

function makeGearShape(outerR: number, innerR: number, teeth: number): THREE.Shape {
  const shape = new THREE.Shape();
  const step = (Math.PI * 2) / teeth;
  for (let i = 0; i < teeth; i++) {
    const a0 = i * step;
    const a1 = a0 + step * 0.22;
    const a2 = a0 + step * 0.35;
    const a3 = a0 + step * 0.65;
    const a4 = a0 + step * 0.78;
    if (i === 0) {
      shape.moveTo(Math.cos(a0) * innerR, Math.sin(a0) * innerR);
    } else {
      shape.lineTo(Math.cos(a0) * innerR, Math.sin(a0) * innerR);
    }
    shape.lineTo(Math.cos(a1) * innerR, Math.sin(a1) * innerR);
    shape.lineTo(Math.cos(a2) * outerR, Math.sin(a2) * outerR);
    shape.lineTo(Math.cos(a3) * outerR, Math.sin(a3) * outerR);
    shape.lineTo(Math.cos(a4) * innerR, Math.sin(a4) * innerR);
  }
  shape.closePath();

  const hole = new THREE.Path();
  hole.absarc(0, 0, innerR * 0.36, 0, Math.PI * 2, true);
  shape.holes.push(hole);
  return shape;
}

export function buildHoleDiorama(hole: HoleDefinition, textures: TextureBundle): BuiltDiorama {
  const root = new THREE.Group();
  const disposables: Array<{ dispose: () => void }> = [];
  const track = <T extends { dispose: () => void }>(res: T): T => {
    disposables.push(res);
    return res;
  };

  // Shared materials for this diorama
  const turfMat = track(
    new THREE.MeshStandardMaterial({
      map: textures.turfMap,
      roughness: 0.88,
      metalness: 0.0,
    })
  );
  const woodSlabMat = track(
    new THREE.MeshStandardMaterial({
      map: textures.woodMap,
      color: 0xd4a472,
      roughness: 0.58,
      metalness: 0.04,
    })
  );
  const stoneSlabMat = track(
    new THREE.MeshStandardMaterial({
      map: textures.stoneMap,
      roughness: 0.84,
      metalness: 0.05,
    })
  );
  const boostMat = track(
    new THREE.MeshStandardMaterial({
      map: textures.boostMap,
      roughness: 0.45,
      metalness: 0.1,
      emissive: new THREE.Color(0x4a3308),
      emissiveIntensity: 0.35,
    })
  );

  const wallMats = {
    wood: track(new THREE.MeshStandardMaterial({ map: textures.woodMap, color: 0xba8454, roughness: 0.52, metalness: 0.05 })),
    stone: track(new THREE.MeshStandardMaterial({ map: textures.stoneMap, color: 0xc2beb2, roughness: 0.86, metalness: 0.04 })),
    hedge: track(new THREE.MeshStandardMaterial({ color: 0x265c36, roughness: 0.94, metalness: 0.0 })),
    brass: track(new THREE.MeshStandardMaterial({ color: 0xd7a84e, roughness: 0.28, metalness: 0.88 })),
    rubber: track(new THREE.MeshStandardMaterial({ color: 0xd95338, roughness: 0.45, metalness: 0.08 })),
  };

  const brassMat = wallMats.brass;
  const darkMetalMat = track(new THREE.MeshStandardMaterial({ color: 0x2d2c2a, roughness: 0.42, metalness: 0.78 }));
  const creamPaintMat = track(new THREE.MeshStandardMaterial({ color: 0xf4ede0, roughness: 0.58, metalness: 0.02 }));
  const terracottaMat = track(new THREE.MeshStandardMaterial({ color: 0xb8593d, roughness: 0.72, metalness: 0.04 }));
  const foliageDarkMat = track(new THREE.MeshStandardMaterial({ color: 0x275938, roughness: 0.92, metalness: 0.0 }));
  const foliageLightMat = track(new THREE.MeshStandardMaterial({ color: 0x3a7a4a, roughness: 0.88, metalness: 0.0 }));
  const barkMat = track(new THREE.MeshStandardMaterial({ color: 0x5c3c24, roughness: 0.9, metalness: 0.0 }));

  // ---------------------------------------------------------------------------
  // 1. Tabletop Diorama Plinth Base (grounded below courses)
  // ---------------------------------------------------------------------------
  const plinthGroup = new THREE.Group();
  const baseY = -0.58;
  const plinthH = 0.55;
  const plinthGeo = track(new THREE.BoxGeometry(hole.boardW, plinthH, hole.boardD));
  const plinthMat = track(
    new THREE.MeshStandardMaterial({
      map: textures.woodMap,
      color: 0x623d23,
      roughness: 0.62,
      metalness: 0.06,
    })
  );
  const plinthMesh = new THREE.Mesh(plinthGeo, plinthMat);
  plinthMesh.position.set(0, baseY - plinthH * 0.5, 0);
  plinthMesh.receiveShadow = true;
  plinthMesh.castShadow = true;
  plinthGroup.add(plinthMesh);

  // Recessed diorama meadow bed inside the plinth top
  const meadowGeo = track(new THREE.PlaneGeometry(hole.boardW - 0.5, hole.boardD - 0.5));
  const meadowMat = track(
    new THREE.MeshStandardMaterial({
      color: 0x224a31,
      roughness: 0.95,
      metalness: 0.0,
    })
  );
  const meadow = new THREE.Mesh(meadowGeo, meadowMat);
  meadow.rotation.x = -Math.PI / 2;
  meadow.position.set(0, baseY + 0.005, 0);
  meadow.receiveShadow = true;
  plinthGroup.add(meadow);

  // Carved perimeter molding rails + 4 brass corner brackets
  const rimThick = 0.24;
  const rimH = 0.24;
  const rimTopY = baseY + 0.08;
  const rimMat = track(new THREE.MeshStandardMaterial({ map: textures.woodMap, color: 0x4b2e19, roughness: 0.5, metalness: 0.08 }));
  const rimNorth = new THREE.Mesh(track(new THREE.BoxGeometry(hole.boardW + 0.2, rimH, rimThick)), rimMat);
  rimNorth.position.set(0, rimTopY, -hole.boardD * 0.5);
  const rimSouth = rimNorth.clone();
  rimSouth.position.set(0, rimTopY, hole.boardD * 0.5);
  const rimEast = new THREE.Mesh(track(new THREE.BoxGeometry(rimThick, rimH, hole.boardD + 0.2)), rimMat);
  rimEast.position.set(hole.boardW * 0.5, rimTopY, 0);
  const rimWest = rimEast.clone();
  rimWest.position.set(-hole.boardW * 0.5, rimTopY, 0);
  plinthGroup.add(rimNorth, rimSouth, rimEast, rimWest);

  const cornerGeo = track(new THREE.BoxGeometry(0.42, rimH + 0.04, 0.42));
  for (const sx of [-1, 1]) {
    for (const sz of [-1, 1]) {
      const bracket = new THREE.Mesh(cornerGeo, brassMat);
      bracket.position.set(sx * (hole.boardW * 0.5), rimTopY + 0.01, sz * (hole.boardD * 0.5));
      bracket.castShadow = true;
      plinthGroup.add(bracket);
    }
  }
  root.add(plinthGroup);

  // ---------------------------------------------------------------------------
  // 2. Water Zones
  // ---------------------------------------------------------------------------
  const waterMeshes: THREE.Mesh[] = [];
  if (hole.waterZones.length > 0) {
    const waterMat = track(
      new THREE.MeshPhysicalMaterial({
        color: 0x1b7c96,
        roughness: 0.14,
        metalness: 0.12,
        clearcoat: 1.0,
        clearcoatRoughness: 0.12,
        normalMap: textures.waterNormalMap,
        normalScale: new THREE.Vector2(0.35, 0.35),
      })
    );
    for (const wz of hole.waterZones) {
      const geo = track(new THREE.PlaneGeometry(wz.w, wz.d, 1, 1));
      const mesh = new THREE.Mesh(geo, waterMat);
      mesh.rotation.x = -Math.PI / 2;
      mesh.position.set(wz.cx, wz.y, wz.cz);
      mesh.receiveShadow = true;
      root.add(mesh);
      waterMeshes.push(mesh);
    }
  }

  // ---------------------------------------------------------------------------
  // 3. Floor Slabs (Turf, Wood Bridges, Boost Strips, Recessed Cup)
  // ---------------------------------------------------------------------------
  const getSlabMat = (surface?: FloorSlabDef['surface']) => {
    if (surface === 'wood') return woodSlabMat;
    if (surface === 'stone') return stoneSlabMat;
    if (surface === 'boost') return boostMat;
    return turfMat;
  };

  for (const slab of hole.slabs) {
    const thickness = slab.thickness ?? 0.35;
    const mat = getSlabMat(slab.surface);
    const yaw = slab.yaw ?? 0;

    if (slab.hasCup && Math.abs(slab.y0 - slab.y1) < 0.001) {
      // Transform cup world coords into slab-local coords
      const dx = hole.cup[0] - slab.cx;
      const dz = hole.cup[2] - slab.cz;
      const cos = Math.cos(yaw);
      const sin = Math.sin(yaw);
      const localX = dx * cos - dz * sin;
      const localZ = dx * sin + dz * cos;

      const geo = track(createCupSlabGeometry(slab.w, slab.d, thickness, localX, localZ, CUP_RADIUS));
      const mesh = new THREE.Mesh(geo, mat);
      mesh.position.set(slab.cx, slab.y0, slab.cz);
      mesh.rotation.y = yaw;
      mesh.receiveShadow = true;
      mesh.castShadow = true;
      root.add(mesh);
    } else {
      const geo = track(createSlopedSlabGeometry(slab.w, slab.d, slab.y0, slab.y1, thickness));
      const mesh = new THREE.Mesh(geo, mat);
      mesh.position.set(slab.cx, 0, slab.cz);
      mesh.rotation.y = yaw;
      mesh.receiveShadow = true;
      mesh.castShadow = true;
      root.add(mesh);
    }
  }

  // ---------------------------------------------------------------------------
  // 4. Recessed Cup Assembly & Animated Flagstick (5-part Group)
  // ---------------------------------------------------------------------------
  const [cupX, cupY, cupZ] = hole.cup;
  const cupWellMat = track(new THREE.MeshStandardMaterial({ color: 0x0e0f0e, roughness: 0.95 }));
  const cupWell = new THREE.Mesh(track(new THREE.CylinderGeometry(CUP_RADIUS, CUP_RADIUS, 0.28, 28)), cupWellMat);
  cupWell.position.set(cupX, cupY - 0.145, cupZ);
  root.add(cupWell);

  // Brass cup flange ring flush around cup rim
  const cupRim = new THREE.Mesh(track(new THREE.TorusGeometry(CUP_RADIUS + 0.012, 0.018, 12, 32)), brassMat);
  cupRim.rotation.x = Math.PI / 2;
  cupRim.position.set(cupX, cupY + 0.004, cupZ);
  root.add(cupRim);

  // Flagstick Group (rises out of cup on approach/sink)
  const flagGroup = new THREE.Group();
  flagGroup.position.set(cupX, cupY - 0.24, cupZ);

  const pinHeight = 1.65;
  const pinPole = new THREE.Mesh(track(new THREE.CylinderGeometry(0.018, 0.024, pinHeight, 12)), creamPaintMat);
  pinPole.position.y = pinHeight * 0.5;
  pinPole.castShadow = true;
  flagGroup.add(pinPole);

  const pinBaseSleeve = new THREE.Mesh(track(new THREE.CylinderGeometry(0.036, 0.036, 0.16, 12)), brassMat);
  pinBaseSleeve.position.y = 0.08;
  flagGroup.add(pinBaseSleeve);

  const pinFinial = new THREE.Mesh(track(new THREE.SphereGeometry(0.045, 16, 12)), brassMat);
  pinFinial.position.y = pinHeight + 0.03;
  flagGroup.add(pinFinial);

  const pennantTex = track(createFlagPennantTexture(hole.id, '#d94c3d'));
  const pennantMat = track(
    new THREE.MeshStandardMaterial({
      map: pennantTex,
      roughness: 0.65,
      side: THREE.DoubleSide,
    })
  );
  // Triangular/tapered pennant flag
  const flagShape = new THREE.Shape();
  flagShape.moveTo(0, 0);
  flagShape.lineTo(0.62, -0.17);
  flagShape.lineTo(0, -0.36);
  flagShape.closePath();
  const flagGeo = track(new THREE.ShapeGeometry(flagShape));
  const flagMesh = new THREE.Mesh(flagGeo, pennantMat);
  flagMesh.position.set(0.02, pinHeight - 0.04, 0);
  flagMesh.castShadow = true;
  flagGroup.add(flagMesh);
  root.add(flagGroup);

  // Subtle Tee Mat Marker
  const teeMarkerGeo = track(new THREE.RingGeometry(0.18, 0.23, 24));
  const teeMarkerMat = track(
    new THREE.MeshBasicMaterial({
      color: 0xf6eedc,
      transparent: true,
      opacity: 0.45,
      polygonOffset: true,
      polygonOffsetFactor: -1,
      polygonOffsetUnits: -1,
    })
  );
  const teeMarker = new THREE.Mesh(teeMarkerGeo, teeMarkerMat);
  teeMarker.rotation.x = -Math.PI / 2;
  teeMarker.position.set(hole.tee[0], hole.tee[1] + 0.01, hole.tee[2]);
  root.add(teeMarker);

  // ---------------------------------------------------------------------------
  // 5. Perimeter & Interior Walls
  // ---------------------------------------------------------------------------
  for (const w of hole.walls) {
    const style = w.style ?? 'wood';
    const geo = track(new THREE.BoxGeometry(w.w, w.h, w.d));
    const mesh = new THREE.Mesh(geo, wallMats[style]);
    mesh.position.set(w.cx, w.cy, w.cz);
    mesh.rotation.y = w.yaw ?? 0;
    mesh.castShadow = true;
    mesh.receiveShadow = true;
    root.add(mesh);

    // Add brass cap trim on wood walls for crisp architectural detail
    if (style === 'wood' && w.w > 0.6) {
      const capGeo = track(new THREE.BoxGeometry(w.w + 0.02, 0.035, w.d + 0.03));
      const cap = new THREE.Mesh(capGeo, brassMat);
      cap.position.set(0, w.h * 0.5 + 0.015, 0);
      mesh.add(cap);
    }
  }

  // ---------------------------------------------------------------------------
  // 6. Composite Static Bumpers
  // ---------------------------------------------------------------------------
  const staticBumpers: BumperVisual[] = [];
  for (const b of hole.staticBumpers) {
    const built = buildCylinderBumper(b, brassMat, darkMetalMat, track);
    built.group.position.set(b.cx, b.cy, b.cz);
    root.add(built.group);
    staticBumpers.push(built);
  }

  // ---------------------------------------------------------------------------
  // 7. Composite Moving Obstacles (with guide tracks!)
  // ---------------------------------------------------------------------------
  const movingObstacles: MovingObstacleVisual[] = [];
  for (const obs of hole.movingObstacles) {
    const mov = buildMovingObstacle(obs, root, brassMat, darkMetalMat, wallMats, track);
    movingObstacles.push(mov);
  }

  // ---------------------------------------------------------------------------
  // 8. Composite 3–12 Part Miniature Diorama Props
  // ---------------------------------------------------------------------------
  const animatedProps: AnimatedPropHandle[] = [];
  for (const p of hole.props) {
    const handle = buildDioramaProp(
      p,
      {
        brassMat,
        darkMetalMat,
        creamPaintMat,
        terracottaMat,
        foliageDarkMat,
        foliageLightMat,
        barkMat,
        stoneMat: wallMats.stone,
        woodMat: wallMats.wood,
        hedgeMat: wallMats.hedge,
      },
      track
    );
    handle.group.position.set(p.x, p.y, p.z);
    if (p.yaw) handle.group.rotation.y = p.yaw;
    if (p.scale) handle.group.scale.setScalar(p.scale);
    root.add(handle.group);
    if (handle.rotor) animatedProps.push(handle);
  }

  return {
    root,
    flagGroup,
    teeMarker,
    staticBumpers,
    movingObstacles,
    animatedProps,
    waterMeshes,
    dispose: () => {
      for (const d of disposables) {
        d.dispose();
      }
    },
  };
}

function buildCylinderBumper(
  b: Pick<StaticBumperDef, 'radius' | 'height' | 'style'>,
  brassMat: THREE.Material,
  darkMat: THREE.Material,
  track: <T extends { dispose: () => void }>(r: T) => T
): BumperVisual {
  const group = new THREE.Group();
  const r = b.radius;
  const h = b.height;

  const ringColor = b.style === 'buoy' ? 0xe05d3f : b.style === 'brass' ? 0xe39b2d : 0x5c80bc;
  const flashMat = track(
    new THREE.MeshStandardMaterial({
      color: ringColor,
      emissive: new THREE.Color(ringColor),
      emissiveIntensity: 0.15,
      roughness: 0.35,
      metalness: 0.15,
    })
  );

  // 1. Base collar
  const base = new THREE.Mesh(track(new THREE.CylinderGeometry(r * 0.92, r * 1.04, h * 0.28, 24)), darkMat);
  base.position.y = -h * 0.35;
  base.castShadow = true;
  group.add(base);

  // 2. Central shock rubber ring
  const ring = new THREE.Mesh(track(new THREE.TorusGeometry(r * 0.88, r * 0.24, 12, 24)), flashMat);
  ring.rotation.x = Math.PI / 2;
  ring.position.y = 0.0;
  ring.castShadow = true;
  group.add(ring);

  // 3. Brushed brass dome cap
  const cap = new THREE.Mesh(track(new THREE.CylinderGeometry(r * 0.65, r * 0.9, h * 0.34, 24)), brassMat);
  cap.position.y = h * 0.25;
  cap.castShadow = true;
  group.add(cap);

  // 4. Center finial bolt
  const bolt = new THREE.Mesh(track(new THREE.CylinderGeometry(r * 0.22, r * 0.22, h * 0.18, 12)), darkMat);
  bolt.position.y = h * 0.45;
  group.add(bolt);

  return { group, flashMaterial: flashMat, hitFlash: 0, baseScale: 1 };
}

function buildMovingObstacle(
  def: MovingObstacleDef,
  root: THREE.Group,
  brassMat: THREE.Material,
  darkMat: THREE.Material,
  wallMats: Record<string, THREE.MeshStandardMaterial>,
  track: <T extends { dispose: () => void }>(r: T) => T
): MovingObstacleVisual {
  const group = new THREE.Group();
  const flashMaterials: THREE.MeshStandardMaterial[] = [];

  if (def.kind === 'oscillate-cylinder') {
    // Grounded guide slot track along travel path
    const dx = def.x1 - def.x0;
    const dz = def.z1 - def.z0;
    const len = Math.hypot(dx, dz);
    const trackMesh = new THREE.Mesh(track(new THREE.BoxGeometry(len + 0.15, 0.03, 0.12)), darkMat);
    trackMesh.position.set((def.x0 + def.x1) * 0.5, def.y + 0.01, (def.z0 + def.z1) * 0.5);
    trackMesh.rotation.y = Math.atan2(-dz, dx);
    root.add(trackMesh);

    const visual = buildCylinderBumper(
      { radius: def.radius, height: def.height, style: def.style === 'stone' ? 'rubber' : def.style },
      brassMat,
      darkMat,
      track
    );
    flashMaterials.push(visual.flashMaterial);
    group.add(visual.group);
    group.position.set(def.x0, def.y + def.height * 0.5, def.z0);
  } else if (def.kind === 'oscillate-bar') {
    const dx = def.x1 - def.x0;
    const dz = def.z1 - def.z0;
    const len = Math.hypot(dx, dz);
    const trackMesh = new THREE.Mesh(track(new THREE.BoxGeometry(len + 0.2, 0.025, 0.1)), darkMat);
    trackMesh.position.set((def.x0 + def.x1) * 0.5, def.y + 0.01, (def.z0 + def.z1) * 0.5);
    trackMesh.rotation.y = Math.atan2(-dz, dx);
    root.add(trackMesh);

    const mat = track(wallMats[def.style ?? 'hedge'].clone());
    flashMaterials.push(mat);
    const bar = new THREE.Mesh(track(new THREE.BoxGeometry(def.w, def.h, def.d)), mat);
    bar.castShadow = true;
    bar.receiveShadow = true;
    group.add(bar);

    const trim = new THREE.Mesh(track(new THREE.BoxGeometry(def.w + 0.04, 0.04, def.d + 0.04)), brassMat);
    trim.position.y = def.h * 0.5 + 0.01;
    group.add(trim);

    group.position.set(def.x0, def.y + def.h * 0.5, def.z0);
    group.rotation.y = def.yaw ?? 0;
  } else if (def.kind === 'orbit-cylinder') {
    // Circular brass guide ring
    const guide = new THREE.Mesh(track(new THREE.TorusGeometry(def.orbitRadius, 0.025, 8, 36)), darkMat);
    guide.rotation.x = Math.PI / 2;
    guide.position.set(def.cx, def.y + 0.015, def.cz);
    root.add(guide);

    const pivot = new THREE.Mesh(track(new THREE.CylinderGeometry(0.14, 0.18, 0.14, 16)), brassMat);
    pivot.position.set(def.cx, def.y + 0.07, def.cz);
    root.add(pivot);

    const visual = buildCylinderBumper({ radius: def.radius, height: def.height, style: def.style }, brassMat, darkMat, track);
    flashMaterials.push(visual.flashMaterial);
    group.add(visual.group);
    group.position.set(def.cx + def.orbitRadius, def.y + def.height * 0.5, def.cz);
  } else if (def.kind === 'spinner-bar') {
    const hub = new THREE.Mesh(track(new THREE.CylinderGeometry(0.18, 0.22, def.height + 0.12, 16)), brassMat);
    hub.castShadow = true;
    group.add(hub);

    const bladeMat = track(
      new THREE.MeshStandardMaterial({
        color: def.style === 'brass' ? 0xd9a246 : 0xb37846,
        emissive: new THREE.Color(0x2a1806),
        emissiveIntensity: 0.1,
        roughness: 0.4,
        metalness: def.style === 'brass' ? 0.78 : 0.12,
      })
    );
    flashMaterials.push(bladeMat);

    const bladeCount = def.blades === 4 ? 2 : 1; // 1 full bar = 2 opposite blades; 2 perpendicular bars = 4 blades
    for (let i = 0; i < bladeCount; i++) {
      const blade = new THREE.Mesh(track(new THREE.BoxGeometry(def.length, def.height, def.thickness)), bladeMat);
      blade.rotation.y = i * (Math.PI / 2);
      blade.castShadow = true;
      blade.receiveShadow = true;
      group.add(blade);
    }
    group.position.set(def.cx, def.cy, def.cz);
  }

  root.add(group);
  return {
    def,
    group,
    flashMaterials,
    hitFlash: 0,
    cx: group.position.x,
    cy: group.position.y,
    cz: group.position.z,
    vx: 0,
    vz: 0,
    angle: def.kind === 'spinner-bar' ? def.phase ?? 0 : 0,
  };
}

interface PropMats {
  brassMat: THREE.MeshStandardMaterial;
  darkMetalMat: THREE.MeshStandardMaterial;
  creamPaintMat: THREE.MeshStandardMaterial;
  terracottaMat: THREE.MeshStandardMaterial;
  foliageDarkMat: THREE.MeshStandardMaterial;
  foliageLightMat: THREE.MeshStandardMaterial;
  barkMat: THREE.MeshStandardMaterial;
  stoneMat: THREE.MeshStandardMaterial;
  woodMat: THREE.MeshStandardMaterial;
  hedgeMat: THREE.MeshStandardMaterial;
}

function buildDioramaProp(
  def: DioramaPropDef,
  m: PropMats,
  track: <T extends { dispose: () => void }>(r: T) => T
): AnimatedPropHandle {
  const group = new THREE.Group();
  let rotor: THREE.Object3D | undefined;

  switch (def.kind) {
    case 'cedar-tree': {
      // 4-part grounded cedar tree
      const trunk = new THREE.Mesh(track(new THREE.CylinderGeometry(0.08, 0.13, 0.65, 10)), m.barkMat);
      trunk.position.y = 0.325;
      trunk.castShadow = true;
      const tier1 = new THREE.Mesh(track(new THREE.ConeGeometry(0.55, 0.72, 10)), m.foliageDarkMat);
      tier1.position.y = 0.8;
      tier1.castShadow = true;
      const tier2 = new THREE.Mesh(track(new THREE.ConeGeometry(0.42, 0.64, 10)), m.foliageLightMat);
      tier2.position.y = 1.22;
      tier2.castShadow = true;
      const tier3 = new THREE.Mesh(track(new THREE.ConeGeometry(0.28, 0.5, 10)), m.foliageDarkMat);
      tier3.position.y = 1.58;
      tier3.castShadow = true;
      group.add(trunk, tier1, tier2, tier3);
      break;
    }

    case 'pine-tree': {
      // 4-part alpine pine tree
      const trunk = new THREE.Mesh(track(new THREE.CylinderGeometry(0.07, 0.12, 0.55, 8)), m.barkMat);
      trunk.position.y = 0.275;
      trunk.castShadow = true;
      const b1 = new THREE.Mesh(track(new THREE.ConeGeometry(0.5, 0.8, 7)), m.foliageDarkMat);
      b1.position.y = 0.75;
      b1.castShadow = true;
      const b2 = new THREE.Mesh(track(new THREE.ConeGeometry(0.38, 0.7, 7)), m.foliageLightMat);
      b2.position.y = 1.18;
      b2.castShadow = true;
      const snowCap = new THREE.Mesh(track(new THREE.ConeGeometry(0.22, 0.42, 7)), m.creamPaintMat);
      snowCap.position.y = 1.56;
      snowCap.castShadow = true;
      group.add(trunk, b1, b2, snowCap);
      break;
    }

    case 'stone-lantern': {
      // 5-part Japanese garden stone lantern
      const base = new THREE.Mesh(track(new THREE.CylinderGeometry(0.22, 0.28, 0.14, 6)), m.stoneMat);
      base.position.y = 0.07;
      const post = new THREE.Mesh(track(new THREE.CylinderGeometry(0.09, 0.11, 0.42, 6)), m.stoneMat);
      post.position.y = 0.35;
      const firebox = new THREE.Mesh(track(new THREE.BoxGeometry(0.26, 0.24, 0.26)), m.stoneMat);
      firebox.position.y = 0.68;
      const glowMat = track(
        new THREE.MeshStandardMaterial({
          color: 0xffd27d,
          emissive: new THREE.Color(0xff9d2e),
          emissiveIntensity: 1.4,
          roughness: 0.3,
        })
      );
      const glow = new THREE.Mesh(track(new THREE.BoxGeometry(0.18, 0.16, 0.28)), glowMat);
      glow.position.y = 0.68;
      const roof = new THREE.Mesh(track(new THREE.ConeGeometry(0.32, 0.22, 4)), m.stoneMat);
      roof.rotation.y = Math.PI / 4;
      roof.position.y = 0.91;
      const finial = new THREE.Mesh(track(new THREE.SphereGeometry(0.055, 10, 8)), m.brassMat);
      finial.position.y = 1.04;
      group.add(base, post, firebox, glow, roof, finial);
      group.traverse((o) => {
        if ((o as THREE.Mesh).isMesh) o.castShadow = true;
      });
      break;
    }

    case 'archway': {
      // 5-part stone archway straddling the fairway (clear span 2.6m)
      const colGeo = track(new THREE.BoxGeometry(0.34, 1.35, 0.34));
      const baseGeo = track(new THREE.BoxGeometry(0.46, 0.18, 0.46));
      for (const sx of [-1.45, 1.45]) {
        const b = new THREE.Mesh(baseGeo, m.stoneMat);
        b.position.set(sx, 0.09, 0);
        const c = new THREE.Mesh(colGeo, m.stoneMat);
        c.position.set(sx, 0.75, 0);
        group.add(b, c);
      }
      const lintel = new THREE.Mesh(track(new THREE.BoxGeometry(3.4, 0.28, 0.42)), m.woodMat);
      lintel.position.set(0, 1.52, 0);
      const crest = new THREE.Mesh(track(new THREE.BoxGeometry(1.1, 0.18, 0.48)), m.brassMat);
      crest.position.set(0, 1.72, 0);
      group.add(lintel, crest);
      group.traverse((o) => {
        if ((o as THREE.Mesh).isMesh) o.castShadow = true;
      });
      break;
    }

    case 'windmill-tower': {
      // 8-part countryside windmill straddling the elevated bridge!
      // Twin side buttresses leaving center fairway open
      const legGeo = track(new THREE.BoxGeometry(0.55, 1.65, 1.4));
      for (const sx of [-1.68, 1.68]) {
        const leg = new THREE.Mesh(legGeo, m.stoneMat);
        leg.position.set(sx, 0.825, 0);
        leg.castShadow = true;
        leg.receiveShadow = true;
        group.add(leg);
      }
      const deckBeam = new THREE.Mesh(track(new THREE.BoxGeometry(3.9, 0.35, 1.45)), m.woodMat);
      deckBeam.position.set(0, 1.78, 0);
      deckBeam.castShadow = true;
      const body = new THREE.Mesh(track(new THREE.CylinderGeometry(0.75, 1.05, 1.85, 8)), m.creamPaintMat);
      body.position.set(0, 2.85, 0);
      body.castShadow = true;
      const roof = new THREE.Mesh(track(new THREE.ConeGeometry(0.95, 0.88, 8)), m.terracottaMat);
      roof.position.set(0, 4.18, 0);
      roof.castShadow = true;
      group.add(deckBeam, body, roof);

      // Rotating 4-blade sail hub facing +Z (toward the tee)
      const bladeHub = new THREE.Group();
      bladeHub.position.set(0, 3.25, 0.92);
      const hubCap = new THREE.Mesh(track(new THREE.CylinderGeometry(0.16, 0.16, 0.22, 12)), m.brassMat);
      hubCap.rotation.x = Math.PI / 2;
      bladeHub.add(hubCap);

      const sparGeo = track(new THREE.BoxGeometry(0.08, 1.55, 0.06));
      const sailGeo = track(new THREE.BoxGeometry(0.32, 1.2, 0.025));
      for (let i = 0; i < 4; i++) {
        const arm = new THREE.Group();
        arm.rotation.z = (i * Math.PI) / 2;
        const spar = new THREE.Mesh(sparGeo, m.woodMat);
        spar.position.y = 0.82;
        const sail = new THREE.Mesh(sailGeo, m.creamPaintMat);
        sail.position.set(0.18, 0.92, 0.02);
        spar.castShadow = true;
        sail.castShadow = true;
        arm.add(spar, sail);
        bladeHub.add(arm);
      }
      group.add(bladeHub);
      rotor = bladeHub;
      break;
    }

    case 'lighthouse': {
      // 7-part coastal lighthouse
      const baseRock = new THREE.Mesh(track(new THREE.CylinderGeometry(1.15, 1.45, 0.55, 8)), m.stoneMat);
      baseRock.position.y = 0.275;
      const lowerShaft = new THREE.Mesh(track(new THREE.CylinderGeometry(0.65, 0.82, 1.1, 16)), m.creamPaintMat);
      lowerShaft.position.y = 1.1;
      const stripe = new THREE.Mesh(track(new THREE.CylinderGeometry(0.55, 0.65, 0.85, 16)), m.terracottaMat);
      stripe.position.y = 2.05;
      const gallery = new THREE.Mesh(track(new THREE.CylinderGeometry(0.72, 0.62, 0.16, 16)), m.darkMetalMat);
      gallery.position.y = 2.55;
      const lanternMat = track(
        new THREE.MeshStandardMaterial({
          color: 0xffe49e,
          emissive: new THREE.Color(0xffb833),
          emissiveIntensity: 1.6,
          roughness: 0.2,
        })
      );
      const lantern = new THREE.Mesh(track(new THREE.CylinderGeometry(0.42, 0.42, 0.48, 12)), lanternMat);
      lantern.position.y = 2.86;
      const dome = new THREE.Mesh(track(new THREE.ConeGeometry(0.56, 0.5, 12)), m.brassMat);
      dome.position.y = 3.35;
      group.add(baseRock, lowerShaft, stripe, gallery, lantern, dome);
      group.traverse((o) => {
        if ((o as THREE.Mesh).isMesh) o.castShadow = true;
      });
      break;
    }

    case 'pavilion': {
      // 6-part Japanese/championship timber pavilion
      const deck = new THREE.Mesh(track(new THREE.BoxGeometry(2.1, 0.16, 1.8)), m.woodMat);
      deck.position.y = 0.08;
      group.add(deck);
      const postGeo = track(new THREE.CylinderGeometry(0.06, 0.07, 1.05, 8));
      for (const sx of [-0.82, 0.82]) {
        for (const sz of [-0.68, 0.68]) {
          const post = new THREE.Mesh(postGeo, m.woodMat);
          post.position.set(sx, 0.66, sz);
          group.add(post);
        }
      }
      const roof = new THREE.Mesh(track(new THREE.ConeGeometry(1.65, 0.68, 4)), m.terracottaMat);
      roof.rotation.y = Math.PI / 4;
      roof.position.y = 1.5;
      const finial = new THREE.Mesh(track(new THREE.SphereGeometry(0.11, 12, 10)), m.brassMat);
      finial.position.y = 1.9;
      group.add(roof, finial);
      group.traverse((o) => {
        if ((o as THREE.Mesh).isMesh) o.castShadow = true;
      });
      break;
    }

    case 'gear': {
      // 3-part extruded brass gear wheel
      const gearShape = makeGearShape(0.82, 0.66, 12);
      const gearGeo = track(
        new THREE.ExtrudeGeometry(gearShape, {
          depth: 0.14,
          bevelEnabled: true,
          bevelThickness: 0.025,
          bevelSize: 0.02,
          bevelSegments: 2,
        })
      );
      gearGeo.rotateX(-Math.PI / 2);
      const gearMesh = new THREE.Mesh(gearGeo, m.brassMat);
      gearMesh.castShadow = true;
      const hub = new THREE.Mesh(track(new THREE.CylinderGeometry(0.16, 0.16, 0.24, 14)), m.darkMetalMat);
      hub.position.y = 0.08;
      const holder = new THREE.Group();
      holder.add(gearMesh, hub);
      group.add(holder);
      rotor = holder;
      break;
    }

    case 'rock-cluster': {
      const rockGeo = track(new THREE.DodecahedronGeometry(0.32, 0));
      const offsets = [
        [0, 0.18, 0, 1.0],
        [0.34, 0.12, 0.16, 0.68],
        [-0.28, 0.14, 0.22, 0.74],
      ];
      for (const [rx, ry, rz, rs] of offsets) {
        const r = new THREE.Mesh(rockGeo, m.stoneMat);
        r.position.set(rx, ry, rz);
        r.scale.set(rs * 1.15, rs * 0.8, rs);
        r.rotation.set(rx, rz, ry);
        r.castShadow = true;
        r.receiveShadow = true;
        group.add(r);
      }
      break;
    }

    case 'hedge-bush': {
      const planter = new THREE.Mesh(track(new THREE.CylinderGeometry(0.36, 0.3, 0.24, 12)), m.stoneMat);
      planter.position.y = 0.12;
      const bush1 = new THREE.Mesh(track(new THREE.SphereGeometry(0.36, 12, 10)), m.hedgeMat);
      bush1.position.y = 0.48;
      const bush2 = new THREE.Mesh(track(new THREE.SphereGeometry(0.24, 12, 10)), m.foliageLightMat);
      bush2.position.y = 0.86;
      group.add(planter, bush1, bush2);
      group.traverse((o) => {
        if ((o as THREE.Mesh).isMesh) o.castShadow = true;
      });
      break;
    }

    case 'bench': {
      const seat = new THREE.Mesh(track(new THREE.BoxGeometry(0.95, 0.06, 0.34)), m.woodMat);
      seat.position.y = 0.24;
      const back = new THREE.Mesh(track(new THREE.BoxGeometry(0.95, 0.26, 0.05)), m.woodMat);
      back.position.set(0, 0.4, -0.14);
      back.rotation.x = -0.15;
      const legL = new THREE.Mesh(track(new THREE.BoxGeometry(0.06, 0.24, 0.3)), m.darkMetalMat);
      legL.position.set(-0.38, 0.12, 0);
      const legR = legL.clone();
      legR.position.x = 0.38;
      group.add(seat, back, legL, legR);
      group.traverse((o) => {
        if ((o as THREE.Mesh).isMesh) o.castShadow = true;
      });
      break;
    }

    default:
      break;
  }

  return {
    group,
    rotor,
    spinSpeed: def.spinSpeed ?? 0,
  };
}
