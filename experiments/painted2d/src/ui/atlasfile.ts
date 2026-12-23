/** The parts of an atlas file (DESIGN.md) the overlay reads. */
export interface AtlasFile {
  pages: { c: string; w: number; h: number }[];
  sprites: Record<string, { p: number; x: number; y: number; w: number; h: number }>;
}
