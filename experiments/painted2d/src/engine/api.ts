/**
 * How scenes draw: immediate mode. Every frame a scene calls `begin`, then draws back to front, then `end`.
 * The Painter collects lit quads into one dynamic mesh (a new draw call only when it must), renders them to an
 * off-screen texture with normal-mapped lights, and `end` adds bloom, fog, colour grading and vignette.
 * Everything here is in CSS pixels, y down, already in screen space (scenes do their own camera maths).
 */
export interface Light {
  x: number;
  y: number;
  /** height above the picture plane, px: low = raking light that shows relief (default 0.35 * r) */
  z?: number;
  /** radius, px */
  r: number;
  color: number;
  /** strength, 1 = normal */
  k: number;
}

/** The light and air of a place (or of a moment: the battle fades it with the Dawn Tide). */
export interface Env {
  /** light everywhere, and the coloured light from the sky/sun, with its direction (x right, y up, z to the viewer) */
  ambient: number;
  ambientK: number;
  sun: number;
  sunK: number;
  sunDir: [number, number, number];
  lights: Light[];
  /** bloom strength 0..2, and vignette 0..1 */
  bloom: number;
  /** brightness where things begin to bloom (default 0.5; pale places need more) */
  bloomAt?: number;
  vignette: number;
  /** grading: shadows and highlights are pulled toward these colours by `gradeK` 0..1; saturation 1 = as is */
  shadowTint: number;
  lightTint: number;
  gradeK: number;
  saturation: number;
  /** full-screen fade 0..1 toward `fadeColor`, and a flash */
  fade: number;
  fadeColor: number;
  /** colour shown where nothing is drawn */
  clear: number;
}

/** 2D affine transform: x' = a*x + c*y + tx, y' = b*x + d*y + ty */
export type Mat = [a: number, b: number, c: number, d: number, tx: number, ty: number];

export interface DrawOpts {
  alpha?: number;
  /** multiplies the colour */
  tint?: number;
  /** 0..1 mix toward `flashColor` (hit flash, silhouettes: flash 1) */
  flash?: number;
  flashColor?: number;
  /** 0 = show the art as painted (UI, sky), 1 = fully lit by the Env (default 1) */
  lit?: number;
  /** additive (glows, sparks, light shafts) */
  add?: boolean;
  /** wind: the top of the sprite moves by this many px (the base stays), with a phase */
  sway?: number;
  phase?: number;
  /** fade into this colour with distance/fog, 0..1 */
  fog?: number;
  fogColor?: number;
  flipX?: boolean;
  /** out of focus: 0 = sharp, 3 = soft, 8 = a smudge */
  blur?: number;
  /** only the lowest part of the sprite, 0..1 of its height */
  cut?: number;
}

export interface Sprite {
  w: number;
  h: number;
  ax: number;
  ay: number;
  /** px per unit */
  s: number;
}

export interface Painter {
  /** view size in CSS px */
  readonly W: number;
  readonly H: number;
  /** seconds since start (scenes and shaders share it) */
  readonly time: number;
  begin(env: Env): void;
  /** the sprite's anchor lands at (x,y), `unit` = CSS px per unit */
  sprite(name: string, x: number, y: number, unit: number, o?: DrawOpts & { rot?: number; sx?: number; sy?: number }): void;
  /** the same with a full transform (units -> screen) */
  spriteM(name: string, m: Mat, o?: DrawOpts): void;
  /** a strip that curls: `bend` radians in all, spread over the part's length away from pivot (units) */
  spriteBent(name: string, m: Mat, pivot: [number, number], bend: number, o?: DrawOpts): void;
  /** soft round glow, additive by default */
  glow(x: number, y: number, r: number, color: number, alpha: number, o?: { add?: boolean; sx?: number; sy?: number; rot?: number }): void;
  /** soft-edged ellipse shadow on the ground */
  shadow(x: number, y: number, rx: number, ry: number, alpha: number): void;
  /** a small procedural shape for particles */
  dot(kind: 'spark' | 'smoke' | 'leaf' | 'star' | 'streak' | 'ring' | 'petal' | 'snow', x: number, y: number, size: number, color: number, alpha: number, o?: { rot?: number; add?: boolean; sx?: number }): void;
  /** plain quad */
  rect(x: number, y: number, w: number, h: number, color: number, alpha: number): void;
  /** a whole image (battle layers, title), stretched to the rect */
  image(key: string, x: number, y: number, w: number, h: number, o?: DrawOpts): void;
  /** draw what is queued so far (needed before a custom mesh such as the ground) */
  flush(): void;
  /** post effects and present */
  end(): void;
  has(name: string): boolean;
  info(name: string): Sprite | null;
}

/** Loading. Sprites are found by name across all loaded atlases, `atlas:name` to be exact. */
export interface Assets {
  /** loads public/art/<name>.json and its pages if they exist; resolves false if the atlas is missing */
  atlas(name: string): Promise<boolean>;
  /** loads one image under a key; false if missing */
  image(key: string, url: string): Promise<boolean>;
  json<T>(url: string): Promise<T | null>;
  /** frees atlases not in `keep` (phones have little texture memory) */
  trim(keep: string[]): void;
}

export interface Part { name: string; sprite: string; parent: string | null; px: number; py: number; bend?: number }
export interface Idle { part: string; kind: 'rot' | 'x' | 'y' | 'sx' | 'sy' | 'bend'; amp: number; hz: number; ph: number }
export interface RigView { parts: Part[]; idle?: Idle[]; size?: number }
/** pose: per part name, offsets added to the rest pose */
export type Pose = Record<string, { rot?: number; x?: number; y?: number; sx?: number; sy?: number; bend?: number }>;

/** A scene: main.ts calls `frame` every tick and shows exactly one scene at a time. */
export interface Scene {
  frame(p: Painter, dt: number): void;
  resize?(): void;
  destroy?(): void;
}
