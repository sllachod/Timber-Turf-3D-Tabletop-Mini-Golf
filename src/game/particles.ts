import * as THREE from 'three';

interface ParticleSlot {
  active: boolean;
  x: number;
  y: number;
  z: number;
  vx: number;
  vy: number;
  vz: number;
  rx: number;
  ry: number;
  rz: number;
  vrx: number;
  vry: number;
  life: number;
  maxLife: number;
  size: number;
  gravity: number;
  drag: number;
  color: THREE.Color;
}

const POOL_SIZE = 280;
const CELEBRATION_PALETTE = [0xf5b841, 0xe85d4a, 0x43b574, 0xfbf4e4, 0x4ba3c7, 0xffd766];

export class ParticleSystem {
  public readonly mesh: THREE.InstancedMesh;
  private readonly geometry: THREE.BufferGeometry;
  private readonly material: THREE.MeshStandardMaterial;
  private readonly pool: ParticleSlot[] = [];
  private readonly dummy = new THREE.Object3D();
  private cursor = 0;

  constructor() {
    // Crisp flat confetti/spark chip geometry
    this.geometry = new THREE.BoxGeometry(0.11, 0.06, 0.11);
    this.material = new THREE.MeshStandardMaterial({
      color: 0xffffff,
      roughness: 0.35,
      metalness: 0.25,
    });
    this.mesh = new THREE.InstancedMesh(this.geometry, this.material, POOL_SIZE);
    this.mesh.instanceMatrix.setUsage(THREE.DynamicDrawUsage);
    this.mesh.frustumCulled = false;

    for (let i = 0; i < POOL_SIZE; i++) {
      this.pool.push({
        active: false,
        x: 0,
        y: -100,
        z: 0,
        vx: 0,
        vy: 0,
        vz: 0,
        rx: 0,
        ry: 0,
        rz: 0,
        vrx: 0,
        vry: 0,
        life: 0,
        maxLife: 1,
        size: 1,
        gravity: 9.8,
        drag: 1.0,
        color: new THREE.Color(0xffffff),
      });
      this.dummy.position.set(0, -100, 0);
      this.dummy.scale.setScalar(0);
      this.dummy.updateMatrix();
      this.mesh.setMatrixAt(i, this.dummy.matrix);
      this.mesh.setColorAt(i, this.pool[i].color);
    }
    this.mesh.instanceMatrix.needsUpdate = true;
    if (this.mesh.instanceColor) this.mesh.instanceColor.needsUpdate = true;
  }

  private spawn(
    x: number,
    y: number,
    z: number,
    vx: number,
    vy: number,
    vz: number,
    colorHex: number,
    size: number,
    maxLife: number,
    gravity = 9.5,
    drag = 0.9
  ): void {
    const slot = this.pool[this.cursor];
    this.cursor = (this.cursor + 1) % POOL_SIZE;

    slot.active = true;
    slot.x = x;
    slot.y = y;
    slot.z = z;
    slot.vx = vx;
    slot.vy = vy;
    slot.vz = vz;
    slot.rx = Math.random() * Math.PI;
    slot.ry = Math.random() * Math.PI;
    slot.rz = Math.random() * Math.PI;
    slot.vrx = (Math.random() - 0.5) * 14;
    slot.vry = (Math.random() - 0.5) * 14;
    slot.life = 0;
    slot.maxLife = maxLife;
    slot.size = size;
    slot.gravity = gravity;
    slot.drag = drag;
    slot.color.setHex(colorHex);
    this.mesh.setColorAt(slot === this.pool[0] ? 0 : (this.cursor - 1 + POOL_SIZE) % POOL_SIZE, slot.color);
  }

  public emitTurfPuff(x: number, y: number, z: number, count = 10): void {
    for (let i = 0; i < count; i++) {
      const ang = Math.random() * Math.PI * 2;
      const spd = 0.8 + Math.random() * 1.6;
      this.spawn(
        x,
        y + 0.04,
        z,
        Math.cos(ang) * spd,
        1.1 + Math.random() * 1.3,
        Math.sin(ang) * spd,
        i % 2 === 0 ? 0x55a86b : 0xf4ead4,
        0.55 + Math.random() * 0.45,
        0.4 + Math.random() * 0.25,
        8.0,
        2.4
      );
    }
    if (this.mesh.instanceColor) this.mesh.instanceColor.needsUpdate = true;
  }

  public emitBumperSparks(x: number, y: number, z: number, count = 14): void {
    for (let i = 0; i < count; i++) {
      const ang = Math.random() * Math.PI * 2;
      const spd = 2.0 + Math.random() * 3.0;
      this.spawn(
        x,
        y + 0.1,
        z,
        Math.cos(ang) * spd,
        1.8 + Math.random() * 2.4,
        Math.sin(ang) * spd,
        i % 2 === 0 ? 0xffc64b : 0xff7b47,
        0.65 + Math.random() * 0.5,
        0.45 + Math.random() * 0.25,
        9.0,
        2.0
      );
    }
    if (this.mesh.instanceColor) this.mesh.instanceColor.needsUpdate = true;
  }

  public emitWaterSplash(x: number, y: number, z: number): void {
    for (let i = 0; i < 24; i++) {
      const ang = Math.random() * Math.PI * 2;
      const spd = 1.1 + Math.random() * 2.2;
      this.spawn(
        x,
        y + 0.05,
        z,
        Math.cos(ang) * spd,
        2.6 + Math.random() * 2.5,
        Math.sin(ang) * spd,
        i % 3 === 0 ? 0xffffff : 0x57c7df,
        0.7 + Math.random() * 0.5,
        0.65 + Math.random() * 0.3,
        11.0,
        1.2
      );
    }
    if (this.mesh.instanceColor) this.mesh.instanceColor.needsUpdate = true;
  }

  public emitHoleCelebration(x: number, y: number, z: number, isHoleInOne: boolean): void {
    const count = isHoleInOne ? 160 : 85;
    for (let i = 0; i < count; i++) {
      const ang = Math.random() * Math.PI * 2;
      const radial = (isHoleInOne ? 1.4 : 0.9) + Math.random() * (isHoleInOne ? 3.8 : 2.5);
      const up = (isHoleInOne ? 5.2 : 3.8) + Math.random() * (isHoleInOne ? 4.4 : 2.8);
      const col = CELEBRATION_PALETTE[i % CELEBRATION_PALETTE.length];
      this.spawn(
        x + (Math.random() - 0.5) * 0.25,
        y + 0.12,
        z + (Math.random() - 0.5) * 0.25,
        Math.cos(ang) * radial,
        up,
        Math.sin(ang) * radial,
        col,
        isHoleInOne ? 0.95 + Math.random() * 0.7 : 0.75 + Math.random() * 0.5,
        isHoleInOne ? 2.1 + Math.random() * 0.9 : 1.45 + Math.random() * 0.65,
        7.4,
        1.5
      );
    }
    if (this.mesh.instanceColor) this.mesh.instanceColor.needsUpdate = true;
  }

  public update(dt: number): void {
    let anyChanged = false;
    for (let i = 0; i < POOL_SIZE; i++) {
      const p = this.pool[i];
      if (!p.active) continue;
      anyChanged = true;

      p.life += dt;
      if (p.life >= p.maxLife) {
        p.active = false;
        this.dummy.position.set(0, -100, 0);
        this.dummy.scale.setScalar(0);
        this.dummy.updateMatrix();
        this.mesh.setMatrixAt(i, this.dummy.matrix);
        continue;
      }

      p.vy -= p.gravity * dt;
      const d = Math.exp(-p.drag * dt);
      p.vx *= d;
      p.vz *= d;

      p.x += p.vx * dt;
      p.y += p.vy * dt;
      p.z += p.vz * dt;

      p.rx += p.vrx * dt;
      p.ry += p.vry * dt;

      const t = p.life / p.maxLife;
      const scale = p.size * (t < 0.12 ? t / 0.12 : 1 - (t - 0.12) / 0.88);

      this.dummy.position.set(p.x, p.y, p.z);
      this.dummy.rotation.set(p.rx, p.ry, p.rz);
      this.dummy.scale.set(scale, scale, scale * 1.4);
      this.dummy.updateMatrix();
      this.mesh.setMatrixAt(i, this.dummy.matrix);
    }

    if (anyChanged) {
      this.mesh.instanceMatrix.needsUpdate = true;
    }
  }

  public dispose(): void {
    this.geometry.dispose();
    this.material.dispose();
  }
}
