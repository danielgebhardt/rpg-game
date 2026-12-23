/**
 * Lifts an original monster sprite to three times its detail: edges are redrawn smooth (Scale3x on near-equal colours),
 * then the flat shading is relit from a relief guessed from the outline and the colour patches, with a fine grain.
 */
import { PixelCanvas, mix } from '../../core/engine/pixel';
import { hash, noise } from './monsculpt';

const luma = (d: Uint8ClampedArray, i: number) => d[i] * 0.3 + d[i + 1] * 0.59 + d[i + 2] * 0.11;

/** The originals carry a painted oval shadow under their feet; the scene casts a real one. */
function dropShadow(src: PixelCanvas) {
  const { w, h, data } = src;
  const dark = (x: number, y: number) => data[(y * w + x) * 4 + 3] > 0 && luma(data, (y * w + x) * 4) < 50;
  let bottom = h - 1;
  const used = (y: number) => {
    let n = 0;
    let d = 0;
    for (let x = 0; x < w; x++) if (data[(y * w + x) * 4 + 3]) n++, dark(x, y) && d++;
    return [n, d];
  };
  while (bottom > 0 && !used(bottom)[0]) bottom--;
  let found = false;
  for (let y = bottom; y > bottom - 5 && y > 0; y--) {
    const [n, d] = used(y);
    if (n >= w * 0.35 && d >= n * 0.62) found = true;
  }
  if (!found) return;
  for (let x = 0; x < w; x++) {
    let y = bottom;
    while (y > bottom - 6 && !data[(y * w + x) * 4 + 3]) y--;
    const from = y;
    while (y > bottom - 8 && dark(x, y)) y--;
    // nothing but shadow in this column, or a foot standing in it
    const only = y > bottom - 8 && !data[(y * w + x) * 4 + 3];
    for (let k = from; k > (only ? y : bottom - 2) && dark(x, k); k--) src.clear(x, k);
  }
}

/** Distance (in pixels, capped) to the nearest set cell, by two chamfer sweeps. */
function distance(mark: Uint8Array, w: number, h: number) {
  const d = new Float32Array(w * h);
  for (let i = 0; i < d.length; i++) d[i] = mark[i] ? 0 : 1e4;
  for (let y = 0; y < h; y++)
    for (let x = 0; x < w; x++) {
      const i = y * w + x;
      if (x > 0) d[i] = Math.min(d[i], d[i - 1] + 1);
      if (y > 0) d[i] = Math.min(d[i], d[i - w] + 1);
      if (x > 0 && y > 0) d[i] = Math.min(d[i], d[i - w - 1] + 1.41);
      if (x < w - 1 && y > 0) d[i] = Math.min(d[i], d[i - w + 1] + 1.41);
    }
  for (let y = h - 1; y >= 0; y--)
    for (let x = w - 1; x >= 0; x--) {
      const i = y * w + x;
      if (x < w - 1) d[i] = Math.min(d[i], d[i + 1] + 1);
      if (y < h - 1) d[i] = Math.min(d[i], d[i + w] + 1);
      if (x < w - 1 && y < h - 1) d[i] = Math.min(d[i], d[i + w + 1] + 1.41);
      if (x > 0 && y < h - 1) d[i] = Math.min(d[i], d[i + w - 1] + 1.41);
    }
  return d;
}

function blur(a: Float32Array, w: number, h: number, inside: Uint8Array, passes: number) {
  for (let p = 0; p < passes; p++) {
    const s = a.slice();
    for (let y = 1; y < h - 1; y++)
      for (let x = 1; x < w - 1; x++) {
        const i = y * w + x;
        if (!inside[i]) continue;
        let v = s[i] * 2;
        let n = 2;
        for (const j of [i - 1, i + 1, i - w, i + w]) if (inside[j]) (v += s[j]), n++;
        a[i] = v / n;
      }
  }
}

export function enhance(orig: PixelCanvas): { canvas: PixelCanvas; glow?: PixelCanvas } {
  const src = new PixelCanvas(orig.w, orig.h);
  src.data.set(orig.data);
  dropShadow(src);
  const { w: sw, h: sh, data: sd } = src;
  // -- small, bright, saturated spots are eyes and embers
  const hot = new Uint8Array(sw * sh);
  {
    const bright = (i: number) => {
      const k = i * 4;
      if (!sd[k + 3]) return false;
      const mx = Math.max(sd[k], sd[k + 1], sd[k + 2]);
      return mx > 205 && mx - Math.min(sd[k], sd[k + 1], sd[k + 2]) > 95;
    };
    const seen = new Uint8Array(sw * sh);
    for (let i = 0; i < sw * sh; i++) {
      if (seen[i] || !bright(i)) continue;
      const blob = [i];
      seen[i] = 1;
      for (let q = 0; q < blob.length; q++) {
        const x = blob[q] % sw;
        for (const j of [x > 0 ? blob[q] - 1 : -1, x < sw - 1 ? blob[q] + 1 : -1, blob[q] - sw, blob[q] + sw]) if (j >= 0 && j < sw * sh && !seen[j] && bright(j)) (seen[j] = 1), blob.push(j);
      }
      if (blob.length <= 9) for (const j of blob) hot[j] = 1;
    }
  }
  // -- 3x with smooth edges
  const w = sw * 3 + 2;
  const h = sh * 3 + 1;
  const out = new PixelCanvas(w, h);
  const d = out.data;
  const hotBig = new Uint8Array(w * h);
  const idx = (x: number, y: number) => (x < 0 || y < 0 || x >= sw || y >= sh ? -1 : y * sw + x);
  const same = (a: number, b: number) => {
    if (a === b) return true;
    const aa = a < 0 ? 0 : sd[a * 4 + 3];
    const ba = b < 0 ? 0 : sd[b * 4 + 3];
    if (!aa || !ba) return !aa && !ba;
    return Math.abs(sd[a * 4] - sd[b * 4]) + Math.abs(sd[a * 4 + 1] - sd[b * 4 + 1]) + Math.abs(sd[a * 4 + 2] - sd[b * 4 + 2]) < 54;
  };
  for (let y = 0; y < sh; y++)
    for (let x = 0; x < sw; x++) {
      const [A, B, C, D, E, F, G, H, I] = [idx(x - 1, y - 1), idx(x, y - 1), idx(x + 1, y - 1), idx(x - 1, y), idx(x, y), idx(x + 1, y), idx(x - 1, y + 1), idx(x, y + 1), idx(x + 1, y + 1)];
      const o = [E, E, E, E, E, E, E, E, E];
      if (!same(B, H) && !same(D, F)) {
        if (same(D, B)) o[0] = D;
        if ((same(D, B) && !same(E, C)) || (same(B, F) && !same(E, A))) o[1] = B;
        if (same(B, F)) o[2] = F;
        if ((same(D, B) && !same(E, G)) || (same(D, H) && !same(E, A))) o[3] = D;
        if ((same(B, F) && !same(E, I)) || (same(H, F) && !same(E, C))) o[5] = F;
        if (same(D, H)) o[6] = D;
        if ((same(D, H) && !same(E, I)) || (same(H, F) && !same(E, G))) o[7] = H;
        if (same(H, F)) o[8] = F;
      }
      for (let k = 0; k < 9; k++) {
        const s = o[k];
        if (s < 0 || !sd[s * 4 + 3]) continue;
        const t = (y * 3 + ((k / 3) | 0) + 1) * w + x * 3 + (k % 3) + 1;
        for (let c = 0; c < 4; c++) d[t * 4 + c] = sd[s * 4 + c];
        hotBig[t] = hot[s];
      }
    }
  // -- a relief: the whole body bulges, and so does each patch of colour between dark lines
  const n = w * h;
  const inside = new Uint8Array(n);
  const edgeOut = new Uint8Array(n);
  const edgeIn = new Uint8Array(n);
  for (let i = 0; i < n; i++) inside[i] = d[i * 4 + 3] ? 1 : 0;
  for (let i = 0; i < n; i++) {
    if (!inside[i]) {
      edgeOut[i] = edgeIn[i] = 1;
      continue;
    }
    const k = i * 4;
    if (luma(d, k) < 34) edgeIn[i] = 1;
    else
      for (const j of [i + 1, i + w]) {
        if (j >= n || !inside[j]) continue;
        const s1 = d[k] + d[k + 1] + d[k + 2] + 30;
        const s2 = d[j * 4] + d[j * 4 + 1] + d[j * 4 + 2] + 30;
        if (Math.abs(d[k] / s1 - d[j * 4] / s2) + Math.abs(d[k + 1] / s1 - d[j * 4 + 1] / s2) + Math.abs(d[k + 2] / s1 - d[j * 4 + 2] / s2) > 0.16) edgeIn[i] = 1;
      }
  }
  const dOut = distance(edgeOut, w, h);
  const dIn = distance(edgeIn, w, h);
  const z = new Float32Array(n);
  const R = Math.min(24, Math.min(w, h) * 0.2);
  for (let i = 0; i < n; i++) {
    if (!inside[i]) continue;
    const a = Math.min(1, dOut[i] / R);
    const b = Math.min(1, dIn[i] / 9);
    z[i] = Math.sqrt(a * (2 - a)) * R * 0.75 + Math.sqrt(b * (2 - b)) * 5.5 + luma(d, i * 4) * 0.012;
  }
  blur(z, w, h, inside, 3);
  // the originals' three flat tones melt into each other before relighting
  const base = new Float32Array(n * 3);
  for (let c = 0; c < 3; c++) {
    const ch = new Float32Array(n);
    for (let i = 0; i < n; i++) ch[i] = d[i * 4 + c];
    const s = ch.slice();
    for (let p = 0; p < 3; p++) {
      s.set(ch);
      for (let y = 1; y < h - 1; y++)
        for (let x = 1; x < w - 1; x++) {
          const i = y * w + x;
          if (edgeIn[i] || hotBig[i]) continue;
          let v = s[i];
          let m = 1;
          for (const j of [i - 1, i + 1, i - w, i + w]) if (inside[j] && !edgeIn[j] && !hotBig[j] && Math.abs(s[j] - s[i]) < 70) (v += s[j]), m++;
          ch[i] = v / m;
        }
    }
    for (let i = 0; i < n; i++) base[i * 3 + c] = ch[i];
  }
  let glow: PixelCanvas | undefined;
  for (let y = 0; y < h; y++)
    for (let x = 0; x < w; x++) {
      const i = y * w + x;
      if (!inside[i]) continue;
      if (hotBig[i]) {
        glow ??= new PixelCanvas(w, h);
        for (let c = 0; c < 4; c++) glow.data[i * 4 + c] = d[i * 4 + c];
        continue;
      }
      const l = x > 0 && inside[i - 1] ? z[i - 1] : z[i] - 1.6;
      const r = x < w - 1 && inside[i + 1] ? z[i + 1] : z[i] - 1.6;
      const u = y > 0 && inside[i - w] ? z[i - w] : z[i] - 1.6;
      const b = y < h - 1 && inside[i + w] ? z[i + w] : z[i] - 1.6;
      const gx = (r - l) * 0.5;
      const gy = (b - u) * 0.5;
      const len = Math.sqrt(gx * gx + gy * gy + 1);
      const dot = (gx * 0.5 + gy * 0.62 + 0.6) / len;
      const grain = (noise(x * 0.24, y * 0.24) - 0.5) * 0.3 + (noise(x * 0.7, y * 0.45 + 9) - 0.5) * 0.22 + (hash(x, y) - 0.5) * 0.07;
      const bayer = (((x & 1) * 2 + (y & 1) * 3) & 3) / 4 - 0.375;
      let t = (dot - 0.6) * 1.05 + grain * 0.7 - Math.max(0, y / h - 0.72) * 0.5;
      t = Math.round(t * 6 + bayer * 0.5) / 6;
      let c = (Math.round(base[i * 3]) << 16) | (Math.round(base[i * 3 + 1]) << 8) | Math.round(base[i * 3 + 2]);
      const dark = luma(d, i * 4) < 34;
      if (t < 0) c = mix(c, 0x1a0e30, Math.min(0.62, -t * 0.85));
      else if (!dark) c = mix(c, 0xfff2c8, Math.min(0.5, t * 0.62));
      const rim = Math.max(0, -gx / len - 0.35);
      if (rim > 0.1 && !dark && dOut[i] < 6) c = mix(c, 0xa8c4ff, Math.min(0.4, rim * 0.7));
      out.px(x, y, c);
    }
  return { canvas: out, glow };
}
