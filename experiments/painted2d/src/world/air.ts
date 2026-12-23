/** The light, colour and drifting specks of each kind of place. */
import type { MapDef } from '@game/data/maps';
import type { Env } from '../engine/api';

export const baseEnv = (): Env => ({
  ambient: 0xbccaf0, ambientK: 0.8, sun: 0xffe2b4, sunK: 0.88, sunDir: [-0.5, 0.55, 0.78], lights: [], bloom: 0.55, vignette: 0.42,
  shadowTint: 0x2a3a68, lightTint: 0xffdca0, gradeK: 0.3, saturation: 1.08, fade: 0, fadeColor: 0, clear: 0x05060c,
});

export interface Air {
  env: Env;
  /** light carried by the party in the dark: colour, reach in tiles, strength (0 = none) */
  lantern: [color: number, r: number, k: number];
  /** specks in the air */
  motes: 'pollen' | 'fireflies' | 'dust' | 'spores' | 'snow' | 'ash' | 'leaves' | 'bubbles' | 'none';
  /** leaves out of focus at the screen's corners */
  fg: 'leaf' | 'rock' | 'none';
  /** sunbeams, 0..1 */
  beams: number;
  beamColor: number;
  /** cast shadows, 0..1 */
  cast: number;
}

export function airOf(m: MapDef, night: boolean): Air {
  const e = baseEnv();
  const set = (o: Partial<Env>) => Object.assign(e, o);
  const a: Air = { env: e, lantern: [0xffc478, 4.4, 0], motes: 'none', fg: 'none', beams: 0, beamColor: 0xffe8b0, cast: 0 };
  const outside = m.kind === 'world' || m.kind === 'town';
  const t = m.theme;
  if (outside && !m.dark) {
    a.cast = 0.34;
    a.beams = m.kind === 'town' ? 0.8 : 0;
    a.motes = 'pollen';
    a.fg = m.kind === 'town' ? 'leaf' : 'none';
    if (m.kind === 'world') set({ vignette: 0.36 });
    if (m.battleBg === 'forest') set({ ambient: 0x90b8b0, ambientK: 0.72, sun: 0xffe8a0, sunK: 0.66, shadowTint: 0x183a48 }), (a.motes = 'fireflies');
    if (t === 'ash') set({ ambient: 0xc89c98, sun: 0xffb488, sunK: 0.62, shadowTint: 0x40203a, lightTint: 0xffb080 }), (a.motes = 'ash'), (a.fg = 'none'), (a.beamColor = 0xff9050);
    if (t === 'moor') set({ ambient: 0x9c90c0, ambientK: 0.74, sun: 0xe8c0b0, sunK: 0.55, shadowTint: 0x2a2458, saturation: 0.95 }), (a.beams = 0.4);
    if (t === 'snow') set({ ambient: 0x9cb8f0, ambientK: 0.64, sun: 0xfff0dc, sunK: 0.44, bloom: 0.3, bloomAt: 0.7, shadowTint: 0x30508c, lightTint: 0xfff0e0 }), (a.motes = 'snow'), (a.fg = 'none');
    if (t === 'coast') set({ ambient: 0xa8c8ec, ambientK: 0.78, sun: 0xffe8c0, sunK: 0.72, bloom: 0.36, bloomAt: 0.7 }), (a.fg = 'none'), (a.beams = 0.45);
    if (t === 'kiln') set({ ambient: 0xb498c4, ambientK: 0.72, sun: 0xffc090, sunK: 0.66, bloom: 0.45, bloomAt: 0.6, shadowTint: 0x40285c, lightTint: 0xffc090 }), (a.motes = 'ash'), (a.fg = 'none');
    if (t === 'vale') set({ ambient: 0xb09cb8, ambientK: 0.76, sun: 0xffc070, sunK: 0.82, shadowTint: 0x3c2858, lightTint: 0xffc880 }), (a.motes = 'leaves');
    if (t === 'camp') set({ ambient: 0x7074a8, ambientK: 0.62, sun: 0xc0a0c8, sunK: 0.4, shadowTint: 0x201c50 }), (a.motes = 'ash'), (a.fg = 'none'), (a.beams = 0), (a.lantern[2] = 0.35);
    if (night) set({ ambient: 0x6c88d8, ambientK: m.kind === 'world' ? 1.08 : 0.86, sun: 0xa8bcf8, sunK: 0.5, sunDir: [0.4, 0.6, 0.7], bloom: 0.9, shadowTint: 0x101c50, lightTint: 0xb8c8ff, vignette: 0.42 }), (a.motes = 'fireflies'), (a.beams = 0.35), (a.beamColor = 0x90b0ff), (a.lantern[2] = 0.75);
  } else if (m.kind === 'interior') {
    set({ ambient: 0xd0b8b0, ambientK: 0.7, sun: 0xffd8a0, sunK: 0.42, sunDir: [-0.4, 0.8, 0.6], vignette: 0.62, bloom: 0.7, shadowTint: 0x38243c, lightTint: 0xffcc88, gradeK: 0.36 });
    a.motes = 'dust';
    a.beams = 0;
    a.lantern = [0xffc890, 4, 0.35];
  } else {
    const dark = !!m.dark;
    set({ ambient: 0x5a70b0, ambientK: dark ? 1.08 : 1.2, sun: 0xa0b8e0, sunK: dark ? 0.32 : 0.46, sunDir: [-0.3, 0.7, 0.6], bloom: 0.95, vignette: 0.6, shadowTint: 0x14204c, lightTint: 0xffdca0, gradeK: 0.34, saturation: 1.12 });
    a.lantern = [0xffbc70, 5.8, dark ? 0.95 : 0.6];
    if (m.kind !== 'cave') set({ ambientK: dark ? 0.95 : 1.2, sunK: 0.42, bloom: 0.6 }), (a.lantern = [0xffbc70, 5.4, dark ? 0.8 : 0.3]);
    a.motes = m.kind === 'cave' && !t ? 'spores' : 'dust';
    a.fg = m.kind === 'cave' ? 'rock' : 'none';
    a.beams = 0.3;
    a.beamColor = 0xa0c8ff;
    if (t === 'ash' || t === 'slag' || t === 'forge') set({ ambient: 0xb07c78, ambientK: 1.12, sun: 0xffa070, sunK: 0.42, shadowTint: 0x38142c, lightTint: 0xffa860 }), (a.motes = 'ash'), (a.lantern[2] *= 0.55);
    if (t === 'ice' || t === 'mirror') a.lantern[2] *= 0.75, set({ bloomAt: 0.68, bloom: 0.6, ambient: t === 'ice' ? 0x7098e0 : 0x8890d8, ambientK: dark ? 0.62 : 0.78, sun: 0xe0f0ff, sunK: 0.34, shadowTint: 0x204080, lightTint: 0xe0f4ff });
    if (t === 'sunken') set({ ambient: 0x4c9c98, ambientK: 0.62, sun: 0x90f0d8, sunK: 0.3, shadowTint: 0x0c3448, lightTint: 0xc0ffe8 }), (a.motes = 'bubbles');
    if (t === 'manor') set({ ambient: 0xa07888, ambientK: 0.9, sun: 0xffc090, sunK: 0.3, shadowTint: 0x301430 });
    if (t === 'crypt') set({ ambient: 0x6078b0, ambientK: 0.55 });
    if (t === 'dusk') set({ ambient: 0x8c78c8, ambientK: 1.08, sun: 0xc0a0f0, sunK: 0.5, shadowTint: 0x1c1048, lightTint: 0xe8c8ff });
    if (t === 'vale') set({ ambient: 0xb0a090, ambientK: 0.8, sun: 0xffd898, sunK: 0.5 }), (a.motes = 'leaves');
  }
  return a;
}
