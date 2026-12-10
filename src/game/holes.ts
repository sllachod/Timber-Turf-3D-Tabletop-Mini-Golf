import { HoleDefinition, WallBoxDef } from '../types/game';

/** Helper to build a horizontal/vertical wall segment given endpoints on a flat/sloped Y span */
function wallSeg(
  x0: number,
  z0: number,
  x1: number,
  z1: number,
  yBottom: number,
  yTop: number,
  thickness = 0.2,
  style: WallBoxDef['style'] = 'wood',
  restitution = 0.78
): WallBoxDef {
  const dx = x1 - x0;
  const dz = z1 - z0;
  const len = Math.hypot(dx, dz);
  const cx = (x0 + x1) * 0.5;
  const cz = (z0 + z1) * 0.5;
  const h = yTop - yBottom;
  const cy = (yBottom + yTop) * 0.5;
  // Local X is along length when yaw = atan2(-dz, dx)
  const yaw = Math.atan2(-dz, dx);
  return {
    cx,
    cy,
    cz,
    w: len + thickness * 0.5,
    h,
    d: thickness,
    yaw,
    style,
    restitution,
  };
}

export const HOLES: HoleDefinition[] = [
  // =========================================================================
  // HOLE 1: COURTYARD TEE (Par 2)
  // =========================================================================
  {
    id: 1,
    name: 'Courtyard Tee',
    subtitle: 'Gentle rise & 45° oak bank corners',
    par: 2,
    boardW: 9.5,
    boardD: 15.5,
    boardAccent: 0x2f824e,
    skyTint: 0x23201b,
    tee: [0, 0, 5.2],
    cup: [0, 0.45, -4.0],
    overviewTarget: [0, 0.25, 0.2],
    overviewDist: 13.5,
    initialYaw: 0,
    slabs: [
      { cx: 0, cz: 4.5, w: 3.2, d: 4.0, y0: 0, y1: 0, thickness: 0.35, surface: 'turf' },
      { cx: 0, cz: 1.0, w: 3.2, d: 3.0, y0: 0.45, y1: 0, thickness: 0.55, surface: 'turf' },
      { cx: 0, cz: -3.0, w: 3.2, d: 5.0, y0: 0.45, y1: 0.45, thickness: 0.8, surface: 'turf', hasCup: true },
    ],
    walls: [
      // Left perimeter
      wallSeg(-1.7, 6.5, -1.7, 2.5, -0.1, 0.3),
      wallSeg(-1.7, 2.5, -1.7, -0.5, -0.1, 0.75),
      wallSeg(-1.7, -0.5, -1.7, -5.5, 0.35, 0.75),
      // Right perimeter
      wallSeg(1.7, 6.5, 1.7, 2.5, -0.1, 0.3),
      wallSeg(1.7, 2.5, 1.7, -0.5, -0.1, 0.75),
      wallSeg(1.7, -0.5, 1.7, -5.5, 0.35, 0.75),
      // Tee back & cup back
      wallSeg(-1.7, 6.6, 1.7, 6.6, -0.1, 0.3),
      wallSeg(-1.7, -5.6, 1.7, -5.6, 0.35, 0.75),
      // 45° angled oak corner banks behind cup
      wallSeg(-1.7, -4.5, -0.6, -5.6, 0.35, 0.75, 0.22, 'brass', 0.88),
      wallSeg(0.6, -5.6, 1.7, -4.5, 0.35, 0.75, 0.22, 'brass', 0.88),
    ],
    staticBumpers: [],
    movingObstacles: [],
    waterZones: [],
    props: [
      { kind: 'archway', x: 0, y: 0.45, z: -0.6, scale: 1.05 },
      { kind: 'cedar-tree', x: -3.1, y: 0, z: 3.8, scale: 1.1 },
      { kind: 'cedar-tree', x: 3.2, y: 0, z: -2.4, scale: 0.95 },
      { kind: 'stone-lantern', x: -2.6, y: 0, z: -4.2, scale: 0.9 },
      { kind: 'stone-lantern', x: 2.6, y: 0, z: 1.8, scale: 0.9 },
      { kind: 'bench', x: 2.9, y: 0, z: 4.8, yaw: -Math.PI / 2, scale: 0.9 },
    ],
  },

  // =========================================================================
  // HOLE 2: SPLIT TIMBER (Par 3)
  // =========================================================================
  {
    id: 2,
    name: 'Split Timber',
    subtitle: 'Diamond splitter & patrolling brass bumpers',
    par: 3,
    boardW: 11.5,
    boardD: 16.5,
    boardAccent: 0x379058,
    skyTint: 0x1f221d,
    tee: [0, 0, 5.9],
    cup: [0, 0, -5.6],
    overviewTarget: [0, 0.1, 0],
    overviewDist: 14.5,
    initialYaw: 0,
    slabs: [
      { cx: 0, cz: 5.25, w: 3.2, d: 3.5, y0: 0, y1: 0, thickness: 0.35, surface: 'turf' },
      { cx: 0, cz: 0, w: 6.8, d: 7.0, y0: 0, y1: 0, thickness: 0.35, surface: 'turf' },
      { cx: 0, cz: -5.25, w: 3.2, d: 3.5, y0: 0, y1: 0, thickness: 0.35, surface: 'turf', hasCup: true },
    ],
    walls: [
      // Tee chute
      wallSeg(-1.7, 7.0, -1.7, 3.5, -0.1, 0.3),
      wallSeg(1.7, 7.0, 1.7, 3.5, -0.1, 0.3),
      wallSeg(-1.7, 7.0, 1.7, 7.0, -0.1, 0.3),
      // Arena walls
      wallSeg(-3.5, 3.5, -1.7, 3.5, -0.1, 0.3),
      wallSeg(1.7, 3.5, 3.5, 3.5, -0.1, 0.3),
      wallSeg(-3.5, 3.5, -3.5, -3.5, -0.1, 0.3),
      wallSeg(3.5, 3.5, 3.5, -3.5, -0.1, 0.3),
      wallSeg(-3.5, -3.5, -1.7, -3.5, -0.1, 0.3),
      wallSeg(1.7, -3.5, 3.5, -3.5, -0.1, 0.3),
      // Cup chute
      wallSeg(-1.7, -3.5, -1.7, -7.0, -0.1, 0.3),
      wallSeg(1.7, -3.5, 1.7, -7.0, -0.1, 0.3),
      wallSeg(-1.7, -7.0, 1.7, -7.0, -0.1, 0.3),
      // 45° outer arena corner deflectors
      wallSeg(-3.5, -2.3, -2.3, -3.5, -0.1, 0.3, 0.22, 'brass', 0.88),
      wallSeg(2.3, -3.5, 3.5, -2.3, -0.1, 0.3, 0.22, 'brass', 0.88),
      wallSeg(-3.5, 2.3, -2.3, 3.5, -0.1, 0.3, 0.22, 'wood', 0.82),
      wallSeg(2.3, 3.5, 3.5, 2.3, -0.1, 0.3, 0.22, 'wood', 0.82),
      // Central diamond divider
      { cx: 0, cy: 0.16, cz: 0.2, w: 1.35, h: 0.36, d: 1.35, yaw: Math.PI / 4, style: 'stone', restitution: 0.85 },
    ],
    staticBumpers: [
      { cx: -1.1, cy: 0.18, cz: -3.7, radius: 0.3, height: 0.36, kick: 1.8, style: 'brass' },
      { cx: 1.1, cy: 0.18, cz: -3.7, radius: 0.3, height: 0.36, kick: 1.8, style: 'brass' },
    ],
    movingObstacles: [
      {
        kind: 'oscillate-cylinder',
        x0: -2.6,
        z0: -1.4,
        x1: -0.5,
        z1: -1.4,
        y: 0,
        radius: 0.34,
        height: 0.38,
        speed: 1.7,
        phase: 0,
        kick: 1.6,
        style: 'brass',
      },
      {
        kind: 'oscillate-cylinder',
        x0: 0.6,
        z0: 1.7,
        x1: 2.6,
        z1: 1.7,
        y: 0,
        radius: 0.34,
        height: 0.38,
        speed: 1.7,
        phase: Math.PI,
        kick: 1.6,
        style: 'brass',
      },
    ],
    waterZones: [],
    props: [
      { kind: 'pine-tree', x: -4.2, y: 0, z: 5.0, scale: 1.1 },
      { kind: 'pine-tree', x: 4.1, y: 0, z: -5.2, scale: 1.0 },
      { kind: 'rock-cluster', x: -3.8, y: 0, z: -5.4, scale: 1.0 },
      { kind: 'rock-cluster', x: 4.0, y: 0, z: 5.2, scale: 0.9 },
      { kind: 'bench', x: -3.0, y: 0, z: 5.6, yaw: Math.PI / 2, scale: 0.9 },
    ],
  },

  // =========================================================================
  // HOLE 3: WINDMILL KEEP (Par 3)
  // =========================================================================
  {
    id: 3,
    name: 'Windmill Keep',
    subtitle: 'Elevated bridge & sweeping turnstile gate',
    par: 3,
    boardW: 10.5,
    boardD: 16.5,
    boardAccent: 0x30814c,
    skyTint: 0x1d2326,
    tee: [0, 0, 5.8],
    cup: [0, 0.55, -4.9],
    overviewTarget: [0, 0.35, -0.2],
    overviewDist: 14.2,
    initialYaw: 0,
    slabs: [
      { cx: 0, cz: 5.25, w: 3.2, d: 3.5, y0: 0, y1: 0, thickness: 0.35, surface: 'turf' },
      { cx: 0, cz: 2.0, w: 2.8, d: 3.0, y0: 0.55, y1: 0, thickness: 0.65, surface: 'turf' },
      { cx: 0, cz: -1.0, w: 2.8, d: 3.0, y0: 0.55, y1: 0.55, thickness: 0.25, surface: 'wood' },
      { cx: 0, cz: -4.6, w: 3.8, d: 4.2, y0: 0.55, y1: 0.55, thickness: 0.85, surface: 'turf', hasCup: true },
    ],
    walls: [
      // Tee
      wallSeg(-1.7, 7.0, -1.7, 3.5, -0.1, 0.3),
      wallSeg(1.7, 7.0, 1.7, 3.5, -0.1, 0.3),
      wallSeg(-1.7, 7.0, 1.7, 7.0, -0.1, 0.3),
      wallSeg(-1.7, 3.5, -1.4, 3.5, -0.1, 0.3),
      wallSeg(1.4, 3.5, 1.7, 3.5, -0.1, 0.3),
      // Ramp & bridge curbs
      wallSeg(-1.5, 3.5, -1.5, 0.5, -0.1, 0.88),
      wallSeg(1.5, 3.5, 1.5, 0.5, -0.1, 0.88),
      wallSeg(-1.5, 0.5, -1.5, -2.5, 0.45, 0.88),
      wallSeg(1.5, 0.5, 1.5, -2.5, 0.45, 0.88),
      // Green walls
      wallSeg(-1.9, -2.5, -1.5, -2.5, 0.45, 0.88),
      wallSeg(1.5, -2.5, 1.9, -2.5, 0.45, 0.88),
      wallSeg(-2.0, -2.5, -2.0, -6.7, 0.45, 0.88),
      wallSeg(2.0, -2.5, 2.0, -6.7, 0.45, 0.88),
      wallSeg(-2.0, -6.7, 2.0, -6.7, 0.45, 0.88),
      // 45° backstop corners
      wallSeg(-2.0, -5.7, -1.0, -6.7, 0.45, 0.88, 0.22, 'brass', 0.85),
      wallSeg(1.0, -6.7, 2.0, -5.7, 0.45, 0.88, 0.22, 'brass', 0.85),
    ],
    staticBumpers: [
      { cx: -0.95, cy: 0.73, cz: -3.6, radius: 0.28, height: 0.34, kick: 1.6, style: 'brass' },
      { cx: 0.95, cy: 0.73, cz: -3.6, radius: 0.28, height: 0.34, kick: 1.6, style: 'brass' },
    ],
    movingObstacles: [
      {
        kind: 'spinner-bar',
        cx: 0,
        cy: 0.72,
        cz: -0.9,
        length: 2.35,
        thickness: 0.2,
        height: 0.32,
        angularSpeed: 1.35,
        blades: 2,
        style: 'windmill',
      },
    ],
    waterZones: [
      { cx: 0, cz: -1.0, w: 6.2, d: 2.6, y: -0.25 },
    ],
    props: [
      { kind: 'windmill-tower', x: 0, y: 0.55, z: -1.0, scale: 1.0, spinSpeed: 1.35 },
      { kind: 'pine-tree', x: -3.5, y: 0, z: 4.5, scale: 1.1 },
      { kind: 'pine-tree', x: 3.6, y: 0, z: 3.9, scale: 0.95 },
      { kind: 'cedar-tree', x: -3.4, y: 0, z: -5.4, scale: 1.0 },
      { kind: 'rock-cluster', x: 3.4, y: 0, z: -4.8, scale: 1.0 },
    ],
  },

  // =========================================================================
  // HOLE 4: KOI TERRACE (Par 3)
  // =========================================================================
  {
    id: 4,
    name: 'Koi Terrace',
    subtitle: '45° bank corner, bridge descent & stone guard',
    par: 3,
    boardW: 14.5,
    boardD: 13.0,
    boardAccent: 0x2c784a,
    skyTint: 0x1b2322,
    tee: [-4.2, 0, 4.3],
    cup: [4.2, -0.35, -1.2],
    overviewTarget: [0, 0, 0.5],
    overviewDist: 14.5,
    initialYaw: -0.2,
    slabs: [
      // North-South tee leg (x in [-5.7, -2.7], z in [-2.6, 5.6])
      { cx: -4.2, cz: 1.5, w: 3.0, d: 8.2, y0: 0, y1: 0, thickness: 0.35, surface: 'turf' },
      // West-to-East wooden bridge sloping down from x=-2.7 to x=+1.5 (yaw = +PI/2 => local +Z = world +X)
      { cx: -0.6, cz: -1.2, w: 2.6, d: 4.2, yaw: Math.PI / 2, y0: 0, y1: -0.35, thickness: 0.25, surface: 'wood' },
      // Island Green (x in [1.5, 5.9], z in [-3.5, 1.1])
      { cx: 3.7, cz: -1.2, w: 4.4, d: 4.6, y0: -0.35, y1: -0.35, thickness: 0.35, surface: 'turf', hasCup: true },
    ],
    walls: [
      // Tee leg walls
      wallSeg(-5.7, 5.6, -5.7, -2.6, -0.1, 0.3),
      wallSeg(-5.7, 5.6, -2.7, 5.6, -0.1, 0.3),
      wallSeg(-2.7, 5.6, -2.7, 0.1, -0.1, 0.3),
      wallSeg(-5.7, -2.6, -2.7, -2.6, -0.1, 0.3),
      // 45° mirror bank wall at (-5.7, -2.6) corner redirecting -Z shot into +X bridge
      wallSeg(-5.7, -0.4, -3.5, -2.6, -0.1, 0.3, 0.22, 'brass', 0.9),
      // Bridge side rails
      wallSeg(-2.7, -2.5, 1.5, -2.5, -0.45, 0.3),
      wallSeg(-2.7, 0.1, 1.5, 0.1, -0.45, 0.3),
      // Island Green walls
      wallSeg(1.5, -2.5, 1.5, -3.5, -0.45, -0.05),
      wallSeg(1.5, 0.1, 1.5, 1.1, -0.45, -0.05),
      wallSeg(1.5, -3.5, 5.9, -3.5, -0.45, -0.05),
      wallSeg(1.5, 1.1, 5.9, 1.1, -0.45, -0.05),
      wallSeg(5.9, -3.5, 5.9, 1.1, -0.45, -0.05),
      // Corner chamfers on green
      wallSeg(4.9, -3.5, 5.9, -2.5, -0.45, -0.05, 0.2, 'stone', 0.85),
      wallSeg(4.9, 1.1, 5.9, 0.1, -0.45, -0.05, 0.2, 'stone', 0.85),
    ],
    staticBumpers: [],
    movingObstacles: [
      {
        kind: 'oscillate-cylinder',
        x0: 2.5,
        z0: -2.6,
        x1: 2.5,
        z1: 0.2,
        y: -0.35,
        radius: 0.38,
        height: 0.38,
        speed: 1.9,
        phase: 0.5,
        kick: 1.7,
        style: 'stone',
      },
    ],
    waterZones: [
      { cx: -0.4, cz: -1.2, w: 4.8, d: 6.4, y: -0.58 },
    ],
    props: [
      { kind: 'stone-lantern', x: -6.3, y: 0, z: 3.5, scale: 1.0 },
      { kind: 'stone-lantern', x: 5.5, y: -0.35, z: -4.2, scale: 1.0 },
      { kind: 'pavilion', x: 4.2, y: -0.35, z: 3.6, yaw: -Math.PI * 0.25, scale: 0.95 },
      { kind: 'cedar-tree', x: -0.6, y: -0.4, z: 3.4, scale: 1.1 },
      { kind: 'cedar-tree', x: -1.2, y: -0.4, z: -4.8, scale: 0.95 },
      { kind: 'rock-cluster', x: 0.5, y: -0.4, z: 2.8, scale: 1.0 },
    ],
  },

  // =========================================================================
  // HOLE 5: PINBALL FOUNDRY (Par 3)
  // =========================================================================
  {
    id: 5,
    name: 'Pinball Foundry',
    subtitle: 'Boost strip, brass pop bumpers & dual pistons',
    par: 3,
    boardW: 11.5,
    boardD: 17.5,
    boardAccent: 0x266c49,
    skyTint: 0x221d18,
    tee: [0, 0, 6.4],
    cup: [0, 0, -6.1],
    overviewTarget: [0, 0.1, 0],
    overviewDist: 15.0,
    initialYaw: 0,
    slabs: [
      { cx: 0, cz: 5.75, w: 2.8, d: 3.5, y0: 0, y1: 0, thickness: 0.35, surface: 'turf' },
      { cx: 0, cz: 3.0, w: 2.8, d: 2.0, y0: 0, y1: 0, thickness: 0.35, surface: 'boost', boostSpeed: 5.8 },
      { cx: 0, cz: -1.0, w: 7.2, d: 6.0, y0: 0, y1: 0, thickness: 0.35, surface: 'turf' },
      { cx: 0, cz: -5.75, w: 3.6, d: 3.5, y0: 0, y1: 0, thickness: 0.35, surface: 'turf', hasCup: true },
    ],
    walls: [
      // Tee + Boost chute
      wallSeg(-1.5, 7.5, -1.5, 2.0, -0.1, 0.3),
      wallSeg(1.5, 7.5, 1.5, 2.0, -0.1, 0.3),
      wallSeg(-1.5, 7.5, 1.5, 7.5, -0.1, 0.3),
      // Main arena perimeter
      wallSeg(-3.6, 2.0, -1.5, 2.0, -0.1, 0.3),
      wallSeg(1.5, 2.0, 3.6, 2.0, -0.1, 0.3),
      wallSeg(-3.6, 2.0, -3.6, -4.0, -0.1, 0.3),
      wallSeg(3.6, 2.0, 3.6, -4.0, -0.1, 0.3),
      wallSeg(-3.6, -4.0, -1.8, -4.0, -0.1, 0.3),
      wallSeg(1.8, -4.0, 3.6, -4.0, -0.1, 0.3),
      // Cup zone
      wallSeg(-1.8, -4.0, -1.8, -7.5, -0.1, 0.3),
      wallSeg(1.8, -4.0, 1.8, -7.5, -0.1, 0.3),
      wallSeg(-1.8, -7.5, 1.8, -7.5, -0.1, 0.3),
      // Angled pinball corner rails
      wallSeg(-3.6, -2.5, -2.1, -4.0, -0.1, 0.3, 0.22, 'rubber', 0.95),
      wallSeg(2.1, -4.0, 3.6, -2.5, -0.1, 0.3, 0.22, 'rubber', 0.95),
      wallSeg(-3.6, 0.8, -2.4, 2.0, -0.1, 0.3, 0.22, 'rubber', 0.95),
      wallSeg(2.4, 2.0, 3.6, 0.8, -0.1, 0.3, 0.22, 'rubber', 0.95),
    ],
    staticBumpers: [
      { cx: -1.4, cy: 0.2, cz: -0.2, radius: 0.42, height: 0.42, kick: 2.9, style: 'brass' },
      { cx: 1.4, cy: 0.2, cz: -0.2, radius: 0.42, height: 0.42, kick: 2.9, style: 'brass' },
      { cx: 0, cy: 0.2, cz: -2.0, radius: 0.45, height: 0.42, kick: 3.1, style: 'brass' },
    ],
    movingObstacles: [
      {
        kind: 'oscillate-cylinder',
        x0: -2.6,
        z0: -3.2,
        x1: -0.4,
        z1: -3.2,
        y: 0,
        radius: 0.32,
        height: 0.36,
        speed: 2.1,
        phase: 0,
        kick: 2.0,
        style: 'brass',
      },
      {
        kind: 'oscillate-cylinder',
        x0: 0.4,
        z0: -3.2,
        x1: 2.6,
        z1: -3.2,
        y: 0,
        radius: 0.32,
        height: 0.36,
        speed: 2.1,
        phase: Math.PI,
        kick: 2.0,
        style: 'brass',
      },
    ],
    waterZones: [],
    props: [
      { kind: 'gear', x: -4.4, y: 0.05, z: -1.0, scale: 1.2, spinSpeed: 0.9 },
      { kind: 'gear', x: 4.4, y: 0.05, z: -1.0, scale: 1.2, spinSpeed: -0.9 },
      { kind: 'gear', x: -4.2, y: 0.05, z: 3.2, scale: 0.85, spinSpeed: -1.2 },
      { kind: 'archway', x: 0, y: 0, z: 2.0, scale: 1.0 },
      { kind: 'stone-lantern', x: 3.1, y: 0, z: 5.5, scale: 0.95 },
    ],
  },

  // =========================================================================
  // HOLE 6: TWIN PEAKS PASS (Par 3)
  // =========================================================================
  {
    id: 6,
    name: 'Twin Peaks Pass',
    subtitle: 'Canyon ramp jump or timber catwalk',
    par: 3,
    boardW: 11.0,
    boardD: 17.0,
    boardAccent: 0x2c784a,
    skyTint: 0x1c2428,
    tee: [0, 0, 6.2],
    cup: [-0.9, 0.45, -5.5],
    overviewTarget: [0.3, 0.3, -0.3],
    overviewDist: 14.8,
    initialYaw: 0,
    slabs: [
      // Tee plateau
      { cx: 0, cz: 5.6, w: 3.2, d: 3.4, y0: 0, y1: 0, thickness: 0.35, surface: 'turf' },
      // Launch boost ramp (z in [1.3, 3.9], rises to 0.78)
      { cx: 0, cz: 2.6, w: 2.4, d: 2.6, y0: 0.78, y1: 0, thickness: 0.75, surface: 'boost', boostSpeed: 4.5 },
      // Safe side timber catwalk (x in [1.3, 2.5], z in [-0.7, 4.3], rises from 0 to 0.45)
      { cx: 1.9, cz: 1.8, w: 1.2, d: 5.0, y0: 0.45, y1: 0, thickness: 0.22, surface: 'wood' },
      // Upper plateau & green (x in [-2.6, 2.6], z in [-7.1, -0.7], y = 0.45)
      { cx: 0, cz: -3.9, w: 5.2, d: 6.4, y0: 0.45, y1: 0.45, thickness: 0.85, surface: 'turf', hasCup: true },
    ],
    walls: [
      // Tee walls
      wallSeg(-1.6, 7.3, 1.6, 7.3, -0.1, 0.3),
      wallSeg(-1.6, 7.3, -1.6, 3.9, -0.1, 0.3),
      wallSeg(1.6, 7.3, 1.6, 4.3, -0.1, 0.3),
      wallSeg(1.6, 4.3, 2.5, 4.3, -0.1, 0.3),
      // Launch ramp side rails
      wallSeg(-1.2, 3.9, -1.2, 1.3, -0.1, 1.05),
      wallSeg(1.2, 3.9, 1.2, 1.3, -0.1, 1.05),
      // Catwalk outer rail
      wallSeg(2.5, 4.3, 2.5, -0.7, -0.1, 0.85),
      // Upper plateau walls (open at jump landing x in [-1.2, 1.2] and catwalk x in [1.3, 2.5]!)
      wallSeg(-2.6, -0.7, -1.3, -0.7, 0.35, 0.85),
      wallSeg(-2.6, -0.7, -2.6, -7.1, 0.35, 0.85),
      wallSeg(2.6, -0.7, 2.6, -7.1, 0.35, 0.85),
      wallSeg(-2.6, -7.1, 2.6, -7.1, 0.35, 0.85),
      // 45° corners
      wallSeg(-2.6, -6.0, -1.5, -7.1, 0.35, 0.85, 0.22, 'stone', 0.85),
      wallSeg(1.5, -7.1, 2.6, -6.0, 0.35, 0.85, 0.22, 'stone', 0.85),
    ],
    staticBumpers: [
      { cx: 1.2, cy: 0.63, cz: -4.8, radius: 0.32, height: 0.36, kick: 1.7, style: 'brass' },
    ],
    movingObstacles: [
      {
        kind: 'spinner-bar',
        cx: -0.2,
        cy: 0.62,
        cz: -3.2,
        length: 2.5,
        thickness: 0.2,
        height: 0.34,
        angularSpeed: -1.45,
        blades: 2,
        style: 'wood',
      },
    ],
    waterZones: [
      { cx: -0.5, cz: 0.3, w: 6.4, d: 2.8, y: -0.45 },
    ],
    props: [
      { kind: 'pine-tree', x: -3.7, y: 0, z: 4.5, scale: 1.2 },
      { kind: 'pine-tree', x: -3.9, y: 0, z: -2.2, scale: 1.05 },
      { kind: 'pine-tree', x: 3.9, y: 0, z: -3.5, scale: 1.15 },
      { kind: 'pine-tree', x: 3.8, y: 0, z: 5.0, scale: 0.9 },
      { kind: 'rock-cluster', x: -3.2, y: 0, z: 1.5, scale: 1.1 },
      { kind: 'rock-cluster', x: 3.5, y: 0, z: 0.5, scale: 1.0 },
    ],
  },

  // =========================================================================
  // HOLE 7: SUNKEN LAGOON (Par 4)
  // =========================================================================
  {
    id: 7,
    name: 'Sunken Lagoon',
    subtitle: 'Boardwalk pier U-turn, buoy orbit & lighthouse point',
    par: 4,
    boardW: 13.5,
    boardD: 16.5,
    boardAccent: 0x297c52,
    skyTint: 0x18252d,
    tee: [-3.4, 0, 5.2],
    cup: [3.4, 0, 4.4],
    overviewTarget: [0, 0.2, -0.5],
    overviewDist: 16.0,
    initialYaw: 0,
    slabs: [
      // West Pier (x in [-4.7, -2.1], z in [-2.0, 6.4])
      { cx: -3.4, cz: 2.2, w: 2.6, d: 8.4, y0: 0, y1: 0, thickness: 0.35, surface: 'wood' },
      // West Ramp up (z in [-5.0, -2.0], y: 0 -> 0.5)
      { cx: -3.4, cz: -3.5, w: 2.6, d: 3.0, y0: 0.5, y1: 0, thickness: 0.65, surface: 'turf' },
      // North Overlook Bridge (x in [-4.7, 4.7], z in [-7.6, -5.0], y = 0.5)
      { cx: 0, cz: -6.3, w: 9.4, d: 2.6, y0: 0.5, y1: 0.5, thickness: 0.3, surface: 'wood' },
      // East Pier downhill (x in [2.1, 4.7], z in [-5.0, 0.0], y: 0.5 -> 0)
      { cx: 3.4, cz: -2.5, w: 2.6, d: 5.0, y0: 0.5, y1: 0, thickness: 0.55, surface: 'wood' },
      // Island Green (x in [1.4, 5.4], z in [0.0, 6.2], y = 0)
      { cx: 3.4, cz: 3.1, w: 4.0, d: 6.2, y0: 0, y1: 0, thickness: 0.35, surface: 'turf', hasCup: true },
    ],
    walls: [
      // West pier outer & inner
      wallSeg(-4.7, 6.4, -4.7, -2.0, -0.1, 0.3),
      wallSeg(-2.1, 6.4, -2.1, -2.0, -0.1, 0.3),
      wallSeg(-4.7, 6.4, -2.1, 6.4, -0.1, 0.3),
      // West ramp
      wallSeg(-4.7, -2.0, -4.7, -5.0, -0.1, 0.8),
      wallSeg(-2.1, -2.0, -2.1, -5.0, -0.1, 0.8),
      // North bridge
      wallSeg(-4.7, -5.0, -4.7, -7.6, 0.4, 0.8),
      wallSeg(-4.7, -7.6, 4.7, -7.6, 0.4, 0.8),
      wallSeg(4.7, -7.6, 4.7, -5.0, 0.4, 0.8),
      wallSeg(-2.1, -5.0, 2.1, -5.0, 0.4, 0.8),
      // 45° corners on north bridge
      wallSeg(-4.7, -6.5, -3.6, -7.6, 0.4, 0.8, 0.22, 'brass', 0.88),
      wallSeg(3.6, -7.6, 4.7, -6.5, 0.4, 0.8, 0.22, 'brass', 0.88),
      // East pier (notice inner water side has a partial gap near z = [-1.5, 0] for coastal hazard tension, outer rail protected)
      wallSeg(4.7, -5.0, 4.7, 0.0, -0.1, 0.8),
      wallSeg(2.1, -5.0, 2.1, -1.8, -0.1, 0.8),
      // Island green
      wallSeg(1.4, 0.0, 1.4, 6.2, -0.1, 0.3),
      wallSeg(5.4, 0.0, 5.4, 6.2, -0.1, 0.3),
      wallSeg(1.4, 6.2, 5.4, 6.2, -0.1, 0.3),
      wallSeg(4.7, 0.0, 5.4, 0.0, -0.1, 0.3),
    ],
    staticBumpers: [
      { cx: 2.5, cy: 0.18, cz: 2.5, radius: 0.32, height: 0.36, kick: 1.8, style: 'buoy' },
      { cx: 4.3, cy: 0.18, cz: 2.5, radius: 0.32, height: 0.36, kick: 1.8, style: 'buoy' },
    ],
    movingObstacles: [
      {
        kind: 'orbit-cylinder',
        cx: 0,
        cz: -6.3,
        y: 0.5,
        orbitRadius: 0.72,
        radius: 0.3,
        height: 0.38,
        angularSpeed: 2.0,
        kick: 1.9,
        style: 'buoy',
      },
    ],
    waterZones: [
      { cx: 0, cz: -0.2, w: 12.2, d: 14.5, y: -0.45 },
    ],
    props: [
      { kind: 'lighthouse', x: 0, y: -0.45, z: -0.8, scale: 1.15 },
      { kind: 'rock-cluster', x: -0.8, y: -0.45, z: 2.5, scale: 1.1 },
      { kind: 'rock-cluster', x: 0.7, y: -0.45, z: -3.2, scale: 0.9 },
      { kind: 'cedar-tree', x: -5.6, y: 0, z: 4.2, scale: 1.0 },
      { kind: 'bench', x: 5.5, y: 0, z: 4.6, yaw: -Math.PI / 2, scale: 0.9 },
    ],
  },

  // =========================================================================
  // HOLE 8: TOPIARY CONSERVATORY (Par 4)
  // =========================================================================
  {
    id: 8,
    name: 'Topiary Conservatory',
    subtitle: 'Counter-sweeping hedge gates & double terrace climb',
    par: 4,
    boardW: 11.0,
    boardD: 21.0,
    boardAccent: 0x2c784a,
    skyTint: 0x1c211d,
    tee: [0, 0, 7.6],
    cup: [0, 0.9, -7.8],
    overviewTarget: [0, 0.45, 0],
    overviewDist: 17.5,
    initialYaw: 0,
    slabs: [
      // Tee Hall (z in [5.4, 8.8])
      { cx: 0, cz: 7.1, w: 3.6, d: 3.4, y0: 0, y1: 0, thickness: 0.35, surface: 'turf' },
      // Hedge Gate Hall (z in [1.4, 5.4])
      { cx: 0, cz: 3.4, w: 5.4, d: 4.0, y0: 0, y1: 0, thickness: 0.35, surface: 'turf' },
      // Tier 1 Ramp (z in [-1.2, 1.4], y: 0 -> 0.5)
      { cx: 0, cz: 0.1, w: 3.2, d: 2.6, y0: 0.5, y1: 0, thickness: 0.65, surface: 'turf' },
      // Mid Terrace (z in [-3.8, -1.2], y: 0.5)
      { cx: 0, cz: -2.5, w: 5.0, d: 2.6, y0: 0.5, y1: 0.5, thickness: 0.75, surface: 'stone' },
      // Tier 2 Ramp (z in [-5.8, -3.8], y: 0.5 -> 0.9)
      { cx: 0, cz: -4.8, w: 3.2, d: 2.0, y0: 0.9, y1: 0.5, thickness: 0.95, surface: 'turf' },
      // Conservatory Dais Green (z in [-9.4, -5.8], y: 0.9)
      { cx: 0, cz: -7.6, w: 4.8, d: 3.6, y0: 0.9, y1: 0.9, thickness: 1.1, surface: 'turf', hasCup: true },
    ],
    walls: [
      // Tee
      wallSeg(-1.8, 8.8, 1.8, 8.8, -0.1, 0.3, 0.2, 'hedge'),
      wallSeg(-1.8, 8.8, -1.8, 5.4, -0.1, 0.3, 0.2, 'hedge'),
      wallSeg(1.8, 8.8, 1.8, 5.4, -0.1, 0.3, 0.2, 'hedge'),
      // Gate Hall
      wallSeg(-2.7, 5.4, -1.8, 5.4, -0.1, 0.3, 0.2, 'hedge'),
      wallSeg(1.8, 5.4, 2.7, 5.4, -0.1, 0.3, 0.2, 'hedge'),
      wallSeg(-2.7, 5.4, -2.7, 1.4, -0.1, 0.3, 0.2, 'hedge'),
      wallSeg(2.7, 5.4, 2.7, 1.4, -0.1, 0.3, 0.2, 'hedge'),
      wallSeg(-2.7, 1.4, -1.6, 1.4, -0.1, 0.3, 0.2, 'hedge'),
      wallSeg(1.6, 1.4, 2.7, 1.4, -0.1, 0.3, 0.2, 'hedge'),
      // Tier 1 Ramp
      wallSeg(-1.6, 1.4, -1.6, -1.2, -0.1, 0.82, 0.2, 'wood'),
      wallSeg(1.6, 1.4, 1.6, -1.2, -0.1, 0.82, 0.2, 'wood'),
      // Mid Terrace
      wallSeg(-2.5, -1.2, -1.6, -1.2, 0.4, 0.82, 0.2, 'stone'),
      wallSeg(1.6, -1.2, 2.5, -1.2, 0.4, 0.82, 0.2, 'stone'),
      wallSeg(-2.5, -1.2, -2.5, -3.8, 0.4, 0.82, 0.2, 'stone'),
      wallSeg(2.5, -1.2, 2.5, -3.8, 0.4, 0.82, 0.2, 'stone'),
      wallSeg(-2.5, -3.8, -1.6, -3.8, 0.4, 0.82, 0.2, 'stone'),
      wallSeg(1.6, -3.8, 2.5, -3.8, 0.4, 0.82, 0.2, 'stone'),
      // Central mid-terrace deflector block
      { cx: 0, cy: 0.66, cz: -2.5, w: 0.9, h: 0.36, d: 0.9, yaw: Math.PI / 4, style: 'stone', restitution: 0.85 },
      // Tier 2 Ramp
      wallSeg(-1.6, -3.8, -1.6, -5.8, 0.4, 1.22, 0.2, 'wood'),
      wallSeg(1.6, -3.8, 1.6, -5.8, 0.4, 1.22, 0.2, 'wood'),
      // Dais Green
      wallSeg(-2.4, -5.8, -1.6, -5.8, 0.8, 1.22, 0.2, 'hedge'),
      wallSeg(1.6, -5.8, 2.4, -5.8, 0.8, 1.22, 0.2, 'hedge'),
      wallSeg(-2.4, -5.8, -2.4, -9.4, 0.8, 1.22, 0.2, 'hedge'),
      wallSeg(2.4, -5.8, 2.4, -9.4, 0.8, 1.22, 0.2, 'hedge'),
      wallSeg(-2.4, -9.4, 2.4, -9.4, 0.8, 1.22, 0.2, 'hedge'),
      wallSeg(-2.4, -8.3, -1.3, -9.4, 0.8, 1.22, 0.22, 'brass', 0.88),
      wallSeg(1.3, -9.4, 2.4, -8.3, 0.8, 1.22, 0.22, 'brass', 0.88),
    ],
    staticBumpers: [
      { cx: -1.1, cy: 1.08, cz: -6.9, radius: 0.3, height: 0.36, kick: 2.0, style: 'brass' },
      { cx: 1.1, cy: 1.08, cz: -6.9, radius: 0.3, height: 0.36, kick: 2.0, style: 'brass' },
    ],
    movingObstacles: [
      {
        kind: 'oscillate-bar',
        x0: -1.5,
        z0: 4.1,
        x1: 1.5,
        z1: 4.1,
        y: 0,
        w: 1.5,
        h: 0.32,
        d: 0.24,
        speed: 1.6,
        phase: 0,
        style: 'hedge',
      },
      {
        kind: 'oscillate-bar',
        x0: -1.5,
        z0: 2.3,
        x1: 1.5,
        z1: 2.3,
        y: 0,
        w: 1.5,
        h: 0.32,
        d: 0.24,
        speed: 1.6,
        phase: Math.PI,
        style: 'hedge',
      },
    ],
    waterZones: [],
    props: [
      { kind: 'archway', x: 0, y: 0.5, z: -1.2, scale: 1.0 },
      { kind: 'hedge-bush', x: -3.6, y: 0, z: 6.8, scale: 1.1 },
      { kind: 'hedge-bush', x: 3.6, y: 0, z: 6.8, scale: 1.1 },
      { kind: 'hedge-bush', x: -3.8, y: 0, z: -4.2, scale: 1.2 },
      { kind: 'hedge-bush', x: 3.8, y: 0, z: -4.2, scale: 1.2 },
      { kind: 'stone-lantern', x: -3.2, y: 0, z: 0.2, scale: 0.95 },
      { kind: 'stone-lantern', x: 3.2, y: 0, z: 0.2, scale: 0.95 },
      { kind: 'cedar-tree', x: -3.6, y: 0, z: -8.2, scale: 1.1 },
      { kind: 'cedar-tree', x: 3.6, y: 0, z: -8.2, scale: 1.1 },
    ],
  },

  // =========================================================================
  // HOLE 9: GRAND CITADEL FINALE (Par 4)
  // =========================================================================
  {
    id: 9,
    name: 'Grand Citadel',
    subtitle: 'Boost ascent, 4-blade brass turnstile & championship cup',
    par: 4,
    boardW: 12.0,
    boardD: 22.0,
    boardAccent: 0x328853,
    skyTint: 0x201d19,
    tee: [0, 0, 8.2],
    cup: [0, 0.85, -8.3],
    overviewTarget: [0, 0.45, -0.4],
    overviewDist: 18.5,
    initialYaw: 0,
    slabs: [
      // Tee Plaza (z in [6.2, 9.4])
      { cx: 0, cz: 7.8, w: 3.4, d: 3.2, y0: 0, y1: 0, thickness: 0.35, surface: 'turf' },
      // Boost Ramp (z in [3.2, 6.2], y: 0 -> 0.35)
      { cx: 0, cz: 4.7, w: 2.8, d: 3.0, y0: 0.35, y1: 0, thickness: 0.55, surface: 'boost', boostSpeed: 5.5 },
      // Citadel Courtyard (z in [-2.8, 3.2], w = 6.8, y = 0.35)
      { cx: 0, cz: 0.2, w: 6.8, d: 6.0, y0: 0.35, y1: 0.35, thickness: 0.65, surface: 'turf' },
      // Final Ascent Ramp (z in [-5.2, -2.8], y: 0.35 -> 0.85)
      { cx: 0, cz: -4.0, w: 3.4, d: 2.4, y0: 0.85, y1: 0.35, thickness: 0.9, surface: 'turf' },
      // Championship Green (z in [-10.0, -5.2], w = 5.6, y = 0.85)
      { cx: 0, cz: -7.6, w: 5.6, d: 4.8, y0: 0.85, y1: 0.85, thickness: 1.15, surface: 'turf', hasCup: true },
    ],
    walls: [
      // Tee
      wallSeg(-1.7, 9.4, 1.7, 9.4, -0.1, 0.3),
      wallSeg(-1.7, 9.4, -1.7, 6.2, -0.1, 0.3),
      wallSeg(1.7, 9.4, 1.7, 6.2, -0.1, 0.3),
      wallSeg(-1.7, 6.2, -1.4, 6.2, -0.1, 0.3),
      wallSeg(1.4, 6.2, 1.7, 6.2, -0.1, 0.3),
      // Boost ramp
      wallSeg(-1.4, 6.2, -1.4, 3.2, -0.1, 0.72),
      wallSeg(1.4, 6.2, 1.4, 3.2, -0.1, 0.72),
      // Courtyard
      wallSeg(-3.4, 3.2, -1.4, 3.2, 0.25, 0.72),
      wallSeg(1.4, 3.2, 3.4, 3.2, 0.25, 0.72),
      wallSeg(-3.4, 3.2, -3.4, -2.8, 0.25, 0.72),
      wallSeg(3.4, 3.2, 3.4, -2.8, 0.25, 0.72),
      wallSeg(-3.4, -2.8, -1.7, -2.8, 0.25, 0.72),
      wallSeg(1.7, -2.8, 3.4, -2.8, 0.25, 0.72),
      // Courtyard corners
      wallSeg(-3.4, -1.6, -2.2, -2.8, 0.25, 0.72, 0.22, 'rubber', 0.92),
      wallSeg(2.2, -2.8, 3.4, -1.6, 0.25, 0.72, 0.22, 'rubber', 0.92),
      // Ascent Ramp
      wallSeg(-1.7, -2.8, -1.7, -5.2, 0.25, 1.22),
      wallSeg(1.7, -2.8, 1.7, -5.2, 0.25, 1.22),
      // Championship Green
      wallSeg(-2.8, -5.2, -1.7, -5.2, 0.75, 1.22),
      wallSeg(1.7, -5.2, 2.8, -5.2, 0.75, 1.22),
      wallSeg(-2.8, -5.2, -2.8, -10.0, 0.75, 1.22),
      wallSeg(2.8, -5.2, 2.8, -10.0, 0.75, 1.22),
      wallSeg(-2.8, -10.0, 2.8, -10.0, 0.75, 1.22),
      // Championship backstop banks
      wallSeg(-2.8, -8.6, -1.4, -10.0, 0.75, 1.22, 0.22, 'brass', 0.9),
      wallSeg(1.4, -10.0, 2.8, -8.6, 0.75, 1.22, 0.22, 'brass', 0.9),
    ],
    staticBumpers: [
      { cx: -2.2, cy: 0.54, cz: 0.2, radius: 0.36, height: 0.38, kick: 2.5, style: 'brass' },
      { cx: 2.2, cy: 0.54, cz: 0.2, radius: 0.36, height: 0.38, kick: 2.5, style: 'brass' },
    ],
    movingObstacles: [
      {
        kind: 'spinner-bar',
        cx: 0,
        cy: 0.54,
        cz: 0.2,
        length: 3.1,
        thickness: 0.2,
        height: 0.34,
        angularSpeed: 1.2,
        blades: 4,
        style: 'brass',
      },
      {
        kind: 'oscillate-cylinder',
        x0: -2.1,
        z0: -6.7,
        x1: 2.1,
        z1: -6.7,
        y: 0.85,
        radius: 0.34,
        height: 0.38,
        speed: 2.2,
        phase: 0,
        kick: 2.1,
        style: 'brass',
      },
    ],
    waterZones: [],
    props: [
      { kind: 'pavilion', x: 0, y: 0.85, z: -10.9, yaw: 0, scale: 1.1 },
      { kind: 'archway', x: 0, y: 0.35, z: -2.8, scale: 1.1 },
      { kind: 'gear', x: -4.2, y: 0.1, z: 0.2, scale: 1.3, spinSpeed: 0.8 },
      { kind: 'gear', x: 4.2, y: 0.1, z: 0.2, scale: 1.3, spinSpeed: -0.8 },
      { kind: 'pine-tree', x: -4.1, y: 0, z: 6.2, scale: 1.15 },
      { kind: 'pine-tree', x: 4.1, y: 0, z: 6.2, scale: 1.15 },
      { kind: 'cedar-tree', x: -4.0, y: 0, z: -7.5, scale: 1.1 },
      { kind: 'cedar-tree', x: 4.0, y: 0, z: -7.5, scale: 1.1 },
      { kind: 'stone-lantern', x: -2.6, y: 0.85, z: -9.8, scale: 0.9 },
      { kind: 'stone-lantern', x: 2.6, y: 0.85, z: -9.8, scale: 0.9 },
    ],
  },
];
