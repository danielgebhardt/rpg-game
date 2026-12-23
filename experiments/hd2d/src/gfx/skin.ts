/**
 * What another game (or a special place) may change about how a map is built, without touching the builder.
 * Everything is optional: with no skin a map looks as it does in Dawnshard.
 */
import type { AreaExit, Cell, ExitGroup } from '../../core/world/legend';
import type { Weather } from './air';
import type { Mood } from './stage';

export interface WallStyle {
  side: string;
  top: string;
  /** natural rock: pushed about and craggy */
  rough: number;
  high: number;
  /** thin and flat topped, indoors */
  room?: boolean;
}

export interface HouseStyle {
  /** posts, and the beams that lie across */
  beam?: string;
  beamH?: string;
  wall?: string;
  /** roofs, by the map's roof tile: red, blue and slate in Dawnshard */
  roof?: string;
  roofB?: string;
  roofSlate?: string;
  /** nobody home: no light in the windows, no smoke */
  dark?: boolean;
}

export interface Skin {
  /** a ship or raft: whatever is not water is a deck standing out of the open sea, whatever the map's kind. `deck` and `hull` are textures. */
  sea?: { deck?: string; hull?: string };
  /** what stands on a tile, instead of Dawnshard's legend; `obj` may name anything in PROPS or TREES */
  cells?: (x: number, y: number) => Cell;
  /** ways out, instead of the ones worked out from the map's warps; each gets a glow and an arrow */
  exits?: ExitGroup[];
  areas?: AreaExit[];
  /** what grows beyond the edge of an outdoor map; null for nothing */
  filler?: { base: string; obj?: string } | null;
  /** laid over the light the map would have had */
  mood?: Partial<Mood>;
  air?: [Weather, number][];
  /** ground tile -> texture (see definePix) */
  ground?: Record<string, string>;
  /** ground tile -> what grows on it and how thickly; null for nothing */
  grows?: Record<string, [string, number] | null>;
  /** wall face tile -> changes to its style */
  walls?: Record<string, Partial<WallStyle>>;
  house?: HouseStyle;
}
