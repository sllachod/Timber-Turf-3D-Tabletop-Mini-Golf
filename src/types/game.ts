export type SurfaceKind = 'turf' | 'wood' | 'stone' | 'boost';

export interface FloorSlabDef {
  /** Center X in world space */
  cx: number;
  /** Center Z in world space */
  cz: number;
  /** Local width (X axis before yaw) */
  w: number;
  /** Local depth (Z axis before yaw) */
  d: number;
  /** Y rotation in radians */
  yaw?: number;
  /** Surface Y at local z = -d/2 */
  y0: number;
  /** Surface Y at local z = +d/2 */
  y1: number;
  /** Thickness of the slab underneath the surface */
  thickness?: number;
  /** Surface material & physics feel */
  surface?: SurfaceKind;
  /** Optional boost acceleration vector in local +Z or custom direction (for 'boost' slabs) */
  boostSpeed?: number;
  /** Whether this slab contains the hole cup (triggers recessed cutout) */
  hasCup?: boolean;
}

export interface WallBoxDef {
  cx: number;
  cy: number;
  cz: number;
  /** Full width (X before yaw) */
  w: number;
  /** Full height (Y) */
  h: number;
  /** Full depth (Z before yaw) */
  d: number;
  yaw?: number;
  /** Wall style */
  style?: 'wood' | 'stone' | 'hedge' | 'brass' | 'rubber';
  /** Restitution multiplier (default 0.78) */
  restitution?: number;
}

export interface StaticBumperDef {
  cx: number;
  cy: number;
  cz: number;
  radius: number;
  height: number;
  /** Extra outward kick on impact */
  kick?: number;
  style?: 'brass' | 'rubber' | 'buoy';
}

export type MovingObstacleDef =
  | {
      kind: 'oscillate-cylinder';
      x0: number;
      z0: number;
      x1: number;
      z1: number;
      y: number;
      radius: number;
      height: number;
      speed: number;
      phase?: number;
      kick?: number;
      style?: 'brass' | 'buoy' | 'stone';
    }
  | {
      kind: 'oscillate-bar';
      x0: number;
      z0: number;
      x1: number;
      z1: number;
      y: number;
      w: number;
      h: number;
      d: number;
      yaw?: number;
      speed: number;
      phase?: number;
      style?: 'wood' | 'hedge' | 'brass';
    }
  | {
      kind: 'orbit-cylinder';
      cx: number;
      cz: number;
      y: number;
      orbitRadius: number;
      radius: number;
      height: number;
      angularSpeed: number;
      phase?: number;
      kick?: number;
      style?: 'buoy' | 'brass';
    }
  | {
      kind: 'spinner-bar';
      cx: number;
      cy: number;
      cz: number;
      length: number;
      thickness: number;
      height: number;
      angularSpeed: number;
      blades?: 2 | 4;
      phase?: number;
      style?: 'windmill' | 'brass' | 'wood';
    };

export interface WaterZoneDef {
  cx: number;
  cz: number;
  w: number;
  d: number;
  y: number;
}

export type PropKind =
  | 'cedar-tree'
  | 'pine-tree'
  | 'stone-lantern'
  | 'windmill-tower'
  | 'lighthouse'
  | 'archway'
  | 'pavilion'
  | 'gear'
  | 'cactus'
  | 'rock-cluster'
  | 'hedge-bush'
  | 'bench'
  | 'flag-banner';

export interface DioramaPropDef {
  kind: PropKind;
  x: number;
  y: number;
  z: number;
  scale?: number;
  yaw?: number;
  /** Optional animation speed (e.g. windmill blades or clockwork gears) */
  spinSpeed?: number;
  accentColor?: number;
}

export interface HoleDefinition {
  id: number;
  name: string;
  subtitle: string;
  par: number;
  /** Tabletop diorama base dimensions */
  boardW: number;
  boardD: number;
  boardAccent: number;
  skyTint: number;
  tee: [number, number, number];
  cup: [number, number, number];
  /** Default camera overview center & distance */
  overviewTarget: [number, number, number];
  overviewDist: number;
  initialYaw: number;
  slabs: FloorSlabDef[];
  walls: WallBoxDef[];
  staticBumpers: StaticBumperDef[];
  movingObstacles: MovingObstacleDef[];
  waterZones: WaterZoneDef[];
  props: DioramaPropDef[];
}

export type GamePhase = 'title' | 'playing' | 'paused' | 'hole-complete' | 'course-complete';

export type CameraMode = 'follow' | 'overhead' | 'overview';

export interface HoleResult {
  holeId: number;
  par: number;
  strokes: number | null;
}

export interface HudSnapshot {
  holeIndex: number;
  holeId: number;
  holeName: string;
  holeSubtitle: string;
  par: number;
  strokes: number;
  ballMoving: boolean;
  aiming: boolean;
  aimPower: number; // 0..1
  cameraMode: CameraMode;
  orbitDragMode: boolean;
  toastMessage: string | null;
}

export type SinkCalloutKind =
  | 'HOLE IN ONE!'
  | 'ALBATROSS!'
  | 'EAGLE!'
  | 'BIRDIE!'
  | 'PAR'
  | 'BOGEY'
  | 'DOUBLE BOGEY'
  | '+3 OVER PAR'
  | 'OVER PAR';
