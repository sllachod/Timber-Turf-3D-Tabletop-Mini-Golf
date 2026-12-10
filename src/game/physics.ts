import { FloorSlabDef, HoleDefinition, WallBoxDef } from '../types/game';
import { BALL_RADIUS, CUP_RADIUS, MovingObstacleVisual } from './dioramaBuilder';

const GRAVITY = 12.5;
const SUBSTEPS = 8;

export interface BallState {
  x: number;
  y: number;
  z: number;
  vx: number;
  vy: number;
  vz: number;
  moving: boolean;
  sunk: boolean;
  outOfBounds: boolean;
  waterSplash: boolean;
  inCupFunnel: boolean;
  boostCooldown: number;
}

export interface PhysicsEvents {
  railHitSpeed: number;
  staticBumperHitIdx: number;
  staticBumperHitSpeed: number;
  movingBumperHitIdx: number;
  movingBumperHitSpeed: number;
  boostTriggered: boolean;
  sunk: boolean;
  outOfBounds: boolean;
  waterSplash: boolean;
  impactX: number;
  impactY: number;
  impactZ: number;
}

interface SampledSurface {
  y: number;
  nx: number;
  ny: number;
  nz: number;
  slab: FloorSlabDef;
}

function sampleSurface(x: number, y: number, z: number, slabs: FloorSlabDef[]): SampledSurface | null {
  let best: SampledSurface | null = null;
  let bestY = -Infinity;

  for (const slab of slabs) {
    const yaw = slab.yaw ?? 0;
    const cos = Math.cos(yaw);
    const sin = Math.sin(yaw);
    const dx = x - slab.cx;
    const dz = z - slab.cz;

    const lx = dx * cos - dz * sin;
    const lz = dx * sin + dz * cos;

    const hw = slab.w * 0.5 + 0.03;
    const hd = slab.d * 0.5 + 0.03;
    if (lx < -hw || lx > hw || lz < -hd || lz > hd) continue;

    const t = Math.max(0, Math.min(1, (lz + slab.d * 0.5) / slab.d));
    const surfY = slab.y0 + (slab.y1 - slab.y0) * t;

    // Only consider slabs below or slightly intersecting the ball bottom (for bridges!)
    if (surfY <= y - BALL_RADIUS + 0.34 && surfY > bestY) {
      bestY = surfY;
      // Local slope gradient: dy / dlz = (y1 - y0) / d
      const slopeZ = (slab.y1 - slab.y0) / slab.d;
      // Local normal = normalize(0, 1, -slopeZ)
      const invLen = 1 / Math.hypot(1, slopeZ);
      const lny = invLen;
      const lnz = -slopeZ * invLen;
      // Rotate local normal (0, lny, lnz) by yaw around +Y:
      // worldX = lnz * sin(yaw), worldZ = lnz * cos(yaw)
      best = {
        y: surfY,
        nx: lnz * sin,
        ny: lny,
        nz: lnz * cos,
        slab,
      };
    }
  }

  return best;
}

/** Update moving obstacles' positions & velocities at simulation time `simTime` */
export function updateMovingObstacles(
  obstacles: MovingObstacleVisual[],
  simTime: number,
  dt: number
): void {
  for (const obs of obstacles) {
    const def = obs.def;
    const prevX = obs.cx;
    const prevZ = obs.cz;

    if (def.kind === 'oscillate-cylinder' || def.kind === 'oscillate-bar') {
      const s = 0.5 + 0.5 * Math.sin(simTime * def.speed + (def.phase ?? 0));
      obs.cx = def.x0 + (def.x1 - def.x0) * s;
      obs.cz = def.z0 + (def.z1 - def.z0) * s;
      obs.cy = def.y + (def.kind === 'oscillate-cylinder' ? def.height * 0.5 : def.h * 0.5);
      obs.vx = dt > 0 ? (obs.cx - prevX) / dt : 0;
      obs.vz = dt > 0 ? (obs.cz - prevZ) / dt : 0;
      obs.group.position.set(obs.cx, obs.cy, obs.cz);
    } else if (def.kind === 'orbit-cylinder') {
      const theta = simTime * def.angularSpeed + (def.phase ?? 0);
      obs.cx = def.cx + Math.cos(theta) * def.orbitRadius;
      obs.cz = def.cz + Math.sin(theta) * def.orbitRadius;
      obs.cy = def.y + def.height * 0.5;
      obs.vx = -Math.sin(theta) * def.orbitRadius * def.angularSpeed;
      obs.vz = Math.cos(theta) * def.orbitRadius * def.angularSpeed;
      obs.group.position.set(obs.cx, obs.cy, obs.cz);
    } else if (def.kind === 'spinner-bar') {
      obs.angle = (def.phase ?? 0) + simTime * def.angularSpeed;
      obs.group.rotation.y = obs.angle;
    }

    // Decay hit flash & squash spring
    if (obs.hitFlash > 0) {
      obs.hitFlash = Math.max(0, obs.hitFlash - dt * 5.5);
      for (const mat of obs.flashMaterials) {
        mat.emissiveIntensity = 0.15 + obs.hitFlash * 2.2;
      }
      const s = 1 + obs.hitFlash * 0.12;
      obs.group.scale.set(s, 1 - obs.hitFlash * 0.08, s);
    } else {
      obs.group.scale.set(1, 1, 1);
    }
  }
}

function collideSphereOBB(
  ball: BallState,
  cx: number,
  cy: number,
  cz: number,
  w: number,
  h: number,
  d: number,
  yaw: number,
  restitution: number,
  obsVx: number,
  obsVz: number,
  angularVelY = 0
): number {
  // Y overlap check
  if (ball.y + BALL_RADIUS <= cy - h * 0.5 || ball.y - BALL_RADIUS >= cy + h * 0.5) {
    return 0;
  }

  const cos = Math.cos(yaw);
  const sin = Math.sin(yaw);
  const dx = ball.x - cx;
  const dz = ball.z - cz;

  // Transform to OBB local space
  const lx = dx * cos - dz * sin;
  const lz = dx * sin + dz * cos;

  const hw = w * 0.5;
  const hd = d * 0.5;

  const clampedX = Math.max(-hw, Math.min(hw, lx));
  const clampedZ = Math.max(-hd, Math.min(hd, lz));

  let diffX = lx - clampedX;
  let diffZ = lz - clampedZ;
  let distSq = diffX * diffX + diffZ * diffZ;

  if (distSq >= BALL_RADIUS * BALL_RADIUS) {
    return 0;
  }

  let lnx = 0;
  let lnz = 0;
  let penetration = 0;

  if (distSq < 1e-8) {
    // Center inside box: push out closest edge
    const penX = hw - Math.abs(lx);
    const penZ = hd - Math.abs(lz);
    if (penX < penZ) {
      lnx = lx >= 0 ? 1 : -1;
      penetration = penX + BALL_RADIUS;
    } else {
      lnz = lz >= 0 ? 1 : -1;
      penetration = penZ + BALL_RADIUS;
    }
  } else {
    const dist = Math.sqrt(distSq);
    lnx = diffX / dist;
    lnz = diffZ / dist;
    penetration = BALL_RADIUS - dist;
  }

  // Transform normal back to world XZ
  const wnx = lnx * cos + lnz * sin;
  const wnz = -lnx * sin + lnz * cos;

  // Push ball out
  ball.x += wnx * penetration;
  ball.z += wnz * penetration;

  // Compute contact point velocity from rotation (omega x r)
  // Note: rotation.y = +angle rotates +X toward -Z, so v = (angularVelY * relZ, -angularVelY * relX)
  const relX = ball.x - cx;
  const relZ = ball.z - cz;
  const rotVx = angularVelY * relZ;
  const rotVz = -angularVelY * relX;
  const totalObsVx = obsVx + rotVx;
  const totalObsVz = obsVz + rotVz;

  const rvx = ball.vx - totalObsVx;
  const rvz = ball.vz - totalObsVz;
  const vn = rvx * wnx + rvz * wnz;

  if (vn < 0) {
    const impulse = -(1 + restitution) * vn;
    ball.vx += impulse * wnx;
    ball.vz += impulse * wnz;
    return Math.abs(vn);
  }
  return 0;
}

function collideSphereCylinder(
  ball: BallState,
  cx: number,
  cy: number,
  cz: number,
  radius: number,
  height: number,
  obsVx: number,
  obsVz: number,
  kick: number
): number {
  if (ball.y + BALL_RADIUS <= cy - height * 0.5 || ball.y - BALL_RADIUS >= cy + height * 0.5) {
    return 0;
  }
  const dx = ball.x - cx;
  const dz = ball.z - cz;
  const distSq = dx * dx + dz * dz;
  const minDist = BALL_RADIUS + radius;
  if (distSq >= minDist * minDist || distSq < 1e-8) {
    return 0;
  }

  const dist = Math.sqrt(distSq);
  const nx = dx / dist;
  const nz = dz / dist;
  const pen = minDist - dist;

  ball.x += nx * pen;
  ball.z += nz * pen;

  const rvx = ball.vx - obsVx;
  const rvz = ball.vz - obsVz;
  const vn = rvx * nx + rvz * nz;

  if (vn < 0) {
    const bounce = -(1 + 0.85) * vn + kick;
    ball.vx += bounce * nx;
    ball.vz += bounce * nz;
    return Math.abs(vn) + kick;
  } else if (kick > 0) {
    ball.vx += kick * 0.6 * nx;
    ball.vz += kick * 0.6 * nz;
    return kick;
  }
  return 0;
}

export function stepBallPhysics(
  ball: BallState,
  hole: HoleDefinition,
  movingObstacles: MovingObstacleVisual[],
  dt: number
): PhysicsEvents {
  const events: PhysicsEvents = {
    railHitSpeed: 0,
    staticBumperHitIdx: -1,
    staticBumperHitSpeed: 0,
    movingBumperHitIdx: -1,
    movingBumperHitSpeed: 0,
    boostTriggered: false,
    sunk: false,
    outOfBounds: false,
    waterSplash: false,
    impactX: ball.x,
    impactY: ball.y,
    impactZ: ball.z,
  };

  if (ball.sunk || ball.outOfBounds) return events;

  const subDt = dt / SUBSTEPS;
  const [cupX, cupY, cupZ] = hole.cup;

  if (ball.boostCooldown > 0) {
    ball.boostCooldown = Math.max(0, ball.boostCooldown - dt);
  }

  for (let step = 0; step < SUBSTEPS; step++) {
    // 1. Gravity
    ball.vy -= GRAVITY * subDt;

    // 2. Integrate position
    ball.x += ball.vx * subDt;
    ball.y += ball.vy * subDt;
    ball.z += ball.vz * subDt;

    // 3. Cup capture & sink check
    const cdx = cupX - ball.x;
    const cdz = cupZ - ball.z;
    const cupDist = Math.hypot(cdx, cdz);
    const nearCupElevation = Math.abs(ball.y - BALL_RADIUS - cupY) < 0.28;

    let overCupHole = false;
    if (cupDist < CUP_RADIUS && nearCupElevation) {
      const horizSpeed = Math.hypot(ball.vx, ball.vz);
      if (cupDist < CUP_RADIUS * 0.78 || horizSpeed < 4.4) {
        overCupHole = true;
        ball.inCupFunnel = true;
        // Funnel toward cup center
        if (cupDist > 0.005) {
          const pull = 18.0 * subDt;
          ball.vx += (cdx / cupDist) * pull;
          ball.vz += (cdz / cupDist) * pull;
        }
        ball.vx *= Math.exp(-3.2 * subDt);
        ball.vz *= Math.exp(-3.2 * subDt);

        // Keep ball inside cup cylinder wall
        const maxOffset = Math.max(0.01, CUP_RADIUS - BALL_RADIUS * 0.65);
        if (cupDist > maxOffset && ball.y < cupY + BALL_RADIUS * 0.4) {
          const clampScale = maxOffset / cupDist;
          ball.x = cupX - cdx * clampScale;
          ball.z = cupZ - cdz * clampScale;
          ball.vx *= 0.35;
          ball.vz *= 0.35;
        }

        if (ball.y <= cupY - 0.03) {
          ball.sunk = true;
          ball.moving = false;
          ball.vx = 0;
          ball.vy = 0;
          ball.vz = 0;
          ball.x = cupX;
          ball.z = cupZ;
          ball.y = cupY - 0.14;
          events.sunk = true;
          return events;
        }
      } else {
        // Too fast near edge -> rim lip-out deflection
        const nx = -cdx / cupDist;
        const nz = -cdz / cupDist;
        ball.vx += nx * 1.1;
        ball.vz += nz * 1.1;
        ball.vy = Math.max(ball.vy, 0.55);
      }
    }

    // 4. Floor / Ramp surface support
    const surf = overCupHole ? null : sampleSurface(ball.x, ball.y, ball.z, hole.slabs);
    let grounded = false;

    if (surf && ball.y - BALL_RADIUS <= surf.y + 0.015) {
      const tangentVy = -(ball.vx * surf.nx + ball.vz * surf.nz) / Math.max(0.1, surf.ny);
      // Check landing impact relative to surface
      if (ball.vy - tangentVy < -1.8) {
        ball.vy = tangentVy + (tangentVy - ball.vy) * 0.3;
      } else {
        ball.vy = tangentVy;
      }
      ball.y = surf.y + BALL_RADIUS;
      grounded = true;

      // Slope gravity acceleration along surface normal
      ball.vx += surf.nx * GRAVITY * subDt;
      ball.vz += surf.nz * GRAVITY * subDt;

      // Surface rolling friction: light viscous drag + constant Coulomb rolling resistance
      const kind = surf.slab.surface ?? 'turf';
      const viscous = kind === 'wood' ? 0.18 : kind === 'stone' ? 0.22 : kind === 'boost' ? 0.08 : 0.28;
      const coulomb = kind === 'wood' ? 0.85 : kind === 'stone' ? 1.05 : kind === 'boost' ? 0.35 : 1.45;
      const dampFactor = Math.exp(-viscous * subDt);
      ball.vx *= dampFactor;
      ball.vz *= dampFactor;

      const curSpeed = Math.hypot(ball.vx, ball.vz);
      if (curSpeed > 0.001) {
        const drop = Math.min(curSpeed, coulomb * subDt);
        const scale = (curSpeed - drop) / curSpeed;
        ball.vx *= scale;
        ball.vz *= scale;
      }

      // Boost pad forward push (along slab local -Z)
      if (kind === 'boost' && surf.slab.boostSpeed) {
        const yaw = surf.slab.yaw ?? 0;
        const fx = -Math.sin(yaw);
        const fz = -Math.cos(yaw);
        const forwardProj = ball.vx * fx + ball.vz * fz;
        if (forwardProj < surf.slab.boostSpeed) {
          const add = (surf.slab.boostSpeed - forwardProj) * Math.min(1, 8.5 * subDt);
          ball.vx += fx * add;
          ball.vz += fz * add;
        }
        if (ball.boostCooldown <= 0) {
          events.boostTriggered = true;
          ball.boostCooldown = 0.55;
        }
      }
    }

    // 5. Wall collisions
    for (const w of hole.walls) {
      const hit = collideSphereOBB(
        ball,
        w.cx,
        w.cy,
        w.cz,
        w.w,
        w.h,
        w.d,
        w.yaw ?? 0,
        w.restitution ?? 0.78,
        0,
        0,
        0
      );
      if (hit > events.railHitSpeed) {
        events.railHitSpeed = hit;
        events.impactX = ball.x;
        events.impactY = ball.y;
        events.impactZ = ball.z;
      }
    }

    // 6. Static Bumper collisions
    for (let i = 0; i < hole.staticBumpers.length; i++) {
      const b = hole.staticBumpers[i];
      const hit = collideSphereCylinder(ball, b.cx, b.cy, b.cz, b.radius, b.height, 0, 0, b.kick ?? 1.8);
      if (hit > events.staticBumperHitSpeed) {
        events.staticBumperHitSpeed = hit;
        events.staticBumperHitIdx = i;
        events.impactX = ball.x;
        events.impactY = ball.y;
        events.impactZ = ball.z;
      }
    }

    // 7. Moving Obstacle collisions
    for (let i = 0; i < movingObstacles.length; i++) {
      const obs = movingObstacles[i];
      const def = obs.def;
      let hit = 0;
      if (def.kind === 'oscillate-cylinder' || def.kind === 'orbit-cylinder') {
        hit = collideSphereCylinder(
          ball,
          obs.cx,
          obs.cy,
          obs.cz,
          def.radius,
          def.height,
          obs.vx,
          obs.vz,
          def.kick ?? 1.6
        );
      } else if (def.kind === 'oscillate-bar') {
        hit = collideSphereOBB(
          ball,
          obs.cx,
          obs.cy,
          obs.cz,
          def.w,
          def.h,
          def.d,
          def.yaw ?? 0,
          0.84,
          obs.vx,
          obs.vz,
          0
        );
      } else if (def.kind === 'spinner-bar') {
        const bladeCount = def.blades === 4 ? 2 : 1;
        for (let b = 0; b < bladeCount; b++) {
          const bladeAngle = obs.angle + b * (Math.PI / 2);
          const hBlade = collideSphereOBB(
            ball,
            obs.cx,
            obs.cy,
            obs.cz,
            def.length,
            def.height,
            def.thickness,
            bladeAngle,
            0.85,
            0,
            0,
            def.angularSpeed
          );
          if (hBlade > hit) hit = hBlade;
        }
      }
      if (hit > events.movingBumperHitSpeed) {
        events.movingBumperHitSpeed = hit;
        events.movingBumperHitIdx = i;
        events.impactX = ball.x;
        events.impactY = ball.y;
        events.impactZ = ball.z;
      }
    }

    // 8. Water / Out of Bounds Check
    for (const wz of hole.waterZones) {
      if (
        ball.x >= wz.cx - wz.w * 0.5 &&
        ball.x <= wz.cx + wz.w * 0.5 &&
        ball.z >= wz.cz - wz.d * 0.5 &&
        ball.z <= wz.cz + wz.d * 0.5 &&
        ball.y - BALL_RADIUS <= wz.y + 0.04
      ) {
        ball.outOfBounds = true;
        ball.waterSplash = true;
        ball.moving = false;
        events.outOfBounds = true;
        events.waterSplash = true;
        events.impactX = ball.x;
        events.impactY = wz.y + 0.05;
        events.impactZ = ball.z;
        return events;
      }
    }

    if (ball.y < -1.1) {
      ball.outOfBounds = true;
      ball.moving = false;
      events.outOfBounds = true;
      return events;
    }

    // 9. Clean settle when nearly stopped on near-flat ground
    if (grounded) {
      const speed = Math.hypot(ball.vx, ball.vz);
      const slopeSteepness = Math.hypot(surf!.nx, surf!.nz);
      if (speed < 0.09 && slopeSteepness < 0.06) {
        ball.vx = 0;
        ball.vz = 0;
        ball.moving = false;
      } else {
        ball.moving = true;
      }
    } else {
      ball.moving = true;
    }
  }

  return events;
}

/** Lightweight trajectory preview with up to 1 bank reflection for the aiming guide */
export function computeAimTrajectory(
  startX: number,
  startY: number,
  startZ: number,
  vx0: number,
  vz0: number,
  hole: HoleDefinition
): Array<[number, number, number]> {
  const pts: Array<[number, number, number]> = [[startX, startY + 0.02, startZ]];
  const sim: BallState = {
    x: startX,
    y: startY,
    z: startZ,
    vx: vx0,
    vy: 0,
    vz: vz0,
    moving: true,
    sunk: false,
    outOfBounds: false,
    waterSplash: false,
    inCupFunnel: false,
    boostCooldown: 0,
  };

  let bounces = 0;
  const maxSteps = 26;
  const stepDt = 0.024;

  for (let i = 0; i < maxSteps; i++) {
    sim.x += sim.vx * stepDt;
    sim.z += sim.vz * stepDt;

    const surf = sampleSurface(sim.x, sim.y + 0.25, sim.z, hole.slabs);
    if (surf) {
      sim.y = surf.y + BALL_RADIUS;
      sim.vx += surf.nx * GRAVITY * stepDt;
      sim.vz += surf.nz * GRAVITY * stepDt;
    }

    for (const w of hole.walls) {
      const hit = collideSphereOBB(sim, w.cx, w.cy, w.cz, w.w, w.h, w.d, w.yaw ?? 0, w.restitution ?? 0.78, 0, 0, 0);
      if (hit > 0) bounces++;
    }
    for (const b of hole.staticBumpers) {
      const hit = collideSphereCylinder(sim, b.cx, b.cy, b.cz, b.radius, b.height, 0, 0, b.kick ?? 1.8);
      if (hit > 0) bounces++;
    }

    sim.vx *= Math.exp(-0.28 * stepDt);
    sim.vz *= Math.exp(-0.28 * stepDt);
    const sp = Math.hypot(sim.vx, sim.vz);
    if (sp > 0.001) {
      const drop = Math.min(sp, 1.45 * stepDt);
      sim.vx *= (sp - drop) / sp;
      sim.vz *= (sp - drop) / sp;
    }

    pts.push([sim.x, sim.y + 0.02, sim.z]);

    if (bounces > 1 || Math.hypot(sim.vx, sim.vz) < 0.35) {
      break;
    }
  }

  return pts;
}
