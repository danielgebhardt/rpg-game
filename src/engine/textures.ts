import Phaser from 'phaser';
import { GLYPHS, GLYPH_ROWS, LINE_HEIGHT } from './fontdata';
import { PixelCanvas } from './pixel';

/** Turn a PixelCanvas into a Phaser texture (replacing any texture with the same key). */
export function addTexture(scene: Phaser.Scene, key: string, pc: PixelCanvas): Phaser.Textures.Texture {
  const canvas = document.createElement('canvas');
  canvas.width = pc.w;
  canvas.height = pc.h;
  const ctx = canvas.getContext('2d')!;
  ctx.putImageData(new ImageData(new Uint8ClampedArray(pc.data), pc.w, pc.h), 0, 0);
  if (scene.textures.exists(key)) scene.textures.remove(key);
  return scene.textures.addCanvas(key, canvas)!;
}

/** A texture made of equal frames laid out left to right, frames named 0..n-1. */
export function addSheet(scene: Phaser.Scene, key: string, frames: PixelCanvas[]) {
  const fw = frames[0].w;
  const fh = frames[0].h;
  const sheet = new PixelCanvas(fw * frames.length, fh);
  frames.forEach((f, i) => sheet.blit(f, i * fw, 0));
  const tex = addTexture(scene, key, sheet);
  frames.forEach((_, i) => tex.add(i, 0, i * fw, 0, fw, fh));
  return tex;
}

export const FONT = 'font';
export const FONT_BIG = 'fontbig';

function glyphRows(ch: string): string[] {
  const g = GLYPHS[ch] ?? GLYPHS['?'];
  const rows = g.split('/');
  while (rows.length < GLYPH_ROWS) rows.push('');
  return rows;
}

const glyphWidth = (ch: string) => Math.max(...glyphRows(ch).map((r) => r.length));

/**
 * Builds the bitmap font: white glyphs with a dark drop shadow, proportional widths.
 * `scale` makes a chunky big version for titles.
 */
export function buildFont(scene: Phaser.Scene, key: string, scale = 1) {
  const chars = Object.keys(GLYPHS);
  const cellW = (6 + 1) * scale;
  const cellH = (GLYPH_ROWS + 1) * scale;
  const perRow = 16;
  const rowsN = Math.ceil(chars.length / perRow);
  const pc = new PixelCanvas(cellW * perRow, cellH * rowsN);
  chars.forEach((ch, idx) => {
    const ox = (idx % perRow) * cellW;
    const oy = Math.floor(idx / perRow) * cellH;
    const rows = glyphRows(ch);
    for (const [dx, dy, col] of [
      [1, 1, 0x101018],
      [0, 0, 0xffffff],
    ] as const) {
      rows.forEach((row, y) => {
        for (let x = 0; x < row.length; x++) {
          if (row[x] === '#') pc.rect(ox + (x + dx) * scale, oy + (y + dy) * scale, scale, scale, col);
        }
      });
    }
  });
  const tex = addTexture(scene, key, pc);
  const tw = pc.w;
  const th = pc.h;
  const data: Phaser.Types.GameObjects.BitmapText.BitmapFontData = {
    retroFont: true,
    font: key,
    size: GLYPH_ROWS * scale,
    lineHeight: LINE_HEIGHT * scale,
    chars: {},
  };
  chars.forEach((ch, idx) => {
    const x = (idx % perRow) * cellW;
    const y = Math.floor(idx / perRow) * cellH;
    const w = (glyphWidth(ch) + 1) * scale;
    const h = cellH;
    (data.chars as Record<number, unknown>)[ch.charCodeAt(0)] = {
      x,
      y,
      width: w,
      height: h,
      centerX: Math.floor(w / 2),
      centerY: Math.floor(h / 2),
      xOffset: 0,
      yOffset: 0,
      xAdvance: w,
      data: {},
      kerning: {},
      u0: x / tw,
      v0: 1 - y / th,
      u1: (x + w) / tw,
      v1: 1 - (y + h) / th,
    };
  });
  // frame null = the whole texture
  void tex;
  scene.cache.bitmapFont.add(key, { data, texture: key, frame: null });
}

/** Width in pixels of a string in the small font (for layout without creating objects). */
export function textWidth(s: string, scale = 1) {
  let w = 0;
  for (const ch of s) w += (glyphWidth(ch) + 1) * scale;
  return w;
}
