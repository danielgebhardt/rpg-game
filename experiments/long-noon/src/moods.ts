/** The light of every map: which way the sun stands goes by how far the story has got. SPOILERS. */
import { DAY, type Mood } from '../../hd2d/src/gfx/stage';
import type { Weather } from '../../hd2d/src/gfx/air';
import type { NoonMap } from '../../../src/noon/data/maps';

const mood = (o: Partial<Mood>): Mood => ({ ...DAY, ...o });

/** Straight overhead, small shadows, hardly a colour in the sky: the noon that won't end. */
const NOON = mood({ sunFrom: [-0.16, 0.97, 0.2], sun: 0xfff4d8, sunPower: 3.7, sky: 0xa8d0ff, ground: 0xa89468, ambient: 1.1, fog: 0xdce4dc, back: 0xa8ccd8, cloud: 0.28, bloom: 0.62, exposure: 1.02, vignette: 0.34 });
export const DARK: Partial<Mood> = { sun: 0x7898e8, sunPower: 1.2, sunFrom: [0.5, 0.8, 0.45], sky: 0x3c5aa8, ground: 0x2a2c48, ambient: 0.8, fog: 0x182040, back: 0x101830, fogNear: 6, fogFar: 34, saturation: 1.05, shadows: 0xd0dcff, lights: 0xfff0e0, bloom: 0.85, vignette: 0.52, cloud: 0.3, lantern: 5 };
/** morning that only gets as far as a red line */
const REDLINE: Partial<Mood> = { sun: 0xff8a70, sunPower: 2.0, sunFrom: [0.86, 0.26, 0.3], sky: 0x7a78c0, ground: 0x5a4458, ambient: 0.92, fog: 0x9a6078, back: 0x7a4a70, fogNear: 6, fogFar: 38, saturation: 1.05, shadows: 0xdcd4ff, lights: 0xffe4d8, bloom: 0.75, vignette: 0.48, cloud: 0.35, lantern: 2 };
const THREE_OCLOCK: Partial<Mood> = { sun: 0xffd090, sunPower: 3.5, sunFrom: [-0.62, 0.7, 0.36], sky: 0x9cc0f4, fog: 0xe8d4ac, back: 0xc4c8b4, cloud: 0.4 };
const GOLDEN: Partial<Mood> = { sun: 0xffa858, sunPower: 3.5, sunFrom: [-0.86, 0.36, 0.3], sky: 0x9a9ad8, ground: 0x8a5a38, fog: 0xf0b078, back: 0xd89a78, ambient: 0.95, bloom: 0.75, shadows: 0xe4d8ff, lights: 0xffecd0, cloud: 0.4 };

/** the Undershade: light with no sun in it, coming up off the ground as much as down */
const DUSK = mood({ sun: 0x90a8ff, sunPower: 1.9, sunFrom: [0.4, 0.82, 0.42], sky: 0x6a80d8, ground: 0x4a3a78, ambient: 1.35, fog: 0x3a3a78, back: 0x282a5c, fogNear: 7, fogFar: 40, saturation: 1.1, shadows: 0xd4dcff, lights: 0xf4ecff, bloom: 0.95, vignette: 0.46, cloud: 0.12, wind: 0.35, lantern: 3, exposure: 1.12 });
/** for places among trees and houses, where a sun as low as that leaves everything in the shade */
const OVER_TREES: Partial<Mood> = { sunFrom: [-0.72, 0.6, 0.36], ambient: 1.15 };
const SUNSET: Partial<Mood> = { sun: 0xff7848, sunPower: 4.2, sunFrom: [-0.95, 0.2, 0.24], sky: 0x8a78c8, ground: 0x9a6658, fog: 0xe08a70, back: 0xb86a70, ambient: 1.25, bloom: 0.85, shadows: 0xd8ccff, lights: 0xffe0cc, cloud: 0.45, lantern: 1.5, exposure: 1.2 };

/** the last rim of it */
const RIM: Partial<Mood> = { ...SUNSET, sun: 0xe86a78, sunPower: 1.5, sunFrom: [-0.98, 0.12, 0.2], sky: 0x5a5cb0, ground: 0x4a4060, fog: 0x6a5080, back: 0x544878, ambient: 1.1, bloom: 0.95, shadows: 0xc8ccff, lantern: 4 };
/** It isn't held up any more. It is just up. */
const GLARE: Partial<Mood> = { sun: 0xffffff, sunPower: 4.1, sunFrom: [0.02, 1, 0.06], sky: 0xd8ecff, ground: 0xd8c8a0, ambient: 1.25, fog: 0xfff4d8, back: 0xf4ecd0, fogNear: 13, fogFar: 46, bloom: 0.8, exposure: 0.9, saturation: 0.86, cloud: 0, wind: 0.05 };
const CAVE = mood({ sunPower: 1.0, sun: 0x90a8ff, sunFrom: [-0.3, 0.9, 0.35], sky: 0x4a6a9a, ground: 0x3a2c30, ambient: 1.55, fog: 0x0a0e18, fogNear: 6, fogFar: 26, back: 0x04050a, saturation: 1.1, shadows: 0xd8e4ff, lights: 0xfff0dc, bloom: 0.8, vignette: 0.58, cloud: 0, wind: 0.25, lantern: 19, exposure: 1.18 });
const HALL = mood({ ...CAVE, sun: 0xffecd0, sky: 0x9ab0d0, ground: 0x4a4038, ambient: 1.05, sunPower: 2.0, fog: 0x283040, back: 0x10141e, lantern: 6, vignette: 0.48, fogFar: 32 });
const ROOM = mood({ sunPower: 2.5, sun: 0xffe0b0, sunFrom: [-0.45, 0.8, 0.5], sky: 0xffe8cc, ground: 0x8a6a4c, ambient: 1.35, fog: 0x100a08, fogNear: 20, fogFar: 60, back: 0x070504, bloom: 0.6, vignette: 0.52, cloud: 0, wind: 0.2, shadows: 0xece4ff });

/** the back of the world: starlight on wet sand, and every bit of warmth somebody's lamp */
const BACK = mood({ ...DARK, sun: 0x90a8f8, sunPower: 1.5, sunFrom: [0.62, 0.62, 0.42], sky: 0x4a62b8, ground: 0x343450, ambient: 1.05, fog: 0x141c3c, back: 0x0c1230, fogNear: 9, fogFar: 44, bloom: 0.95, vignette: 0.48, cloud: 0.12, wind: 0.4, lantern: 6, exposure: 1.12 });
/** and once she is up */
const MOONLIT: Partial<Mood> = { sun: 0xc0d0ff, sunPower: 2.3, sunFrom: [0.35, 0.8, 0.45], sky: 0x5870c8, ground: 0x40466a, ambient: 1.05, fog: 0x1c2850, back: 0x162044, lantern: 3 };
/** the ordinary kind, that comes up by itself */
const MORNING: Partial<Mood> = { sun: 0xffe4b0, sunPower: 3.4, sunFrom: [0.7, 0.62, 0.36], sky: 0xa8ccff, ground: 0x988a68, fog: 0xf0dcc4, back: 0xb8d0e0, ambient: 1.05, cloud: 0.4, lights: 0xfff4dc, shadows: 0xe0e0ff };
const SUNRISE: Partial<Mood> = { sun: 0xffa870, sunPower: 4, sunFrom: [0.93, 0.26, 0.24], sky: 0xa898d8, ground: 0xa07868, fog: 0xffc8a0, back: 0xf0a890, ambient: 1.3, bloom: 0.9, shadows: 0xdcd4ff, lights: 0xffe8d0, cloud: 0.2, exposure: 1.12 };
export function moodOf(m: NoonMap, flags: string[]): Mood {
  return { ...lightOf(m, flags), nightX: ['stop4', 'ch10_done'].some((f) => flags.includes(f)) ? undefined : m.night?.x };
}
function lightOf(m: NoonMap, flags: string[]): Mood {
  const has = (f: string) => flags.includes(f);
  const hour = m.kind === 'town' && !m.sea && ['hr_noon', 'hr_evening', 'hr_night'].find(has);
  // the days go round again, and anybody may wait for the one that they like
  if (has('ch10_done') && m.kind === 'town') {
    const h: Partial<Mood> = hour === 'hr_noon' ? {} : hour === 'hr_evening' ? SUNSET : hour === 'hr_night' ? { ...MOONLIT, sunPower: 1.7, ambient: 0.72, lantern: 9, fogFar: 44, bloom: 0.95 } : MORNING;
    return mood({ ...NOON, cloud: 0.35, ...h });
  }
  if (m.id === 'darkcoast' && has('first_morning')) return mood({ ...NOON, ...SUNRISE });
  // the walk down: lower at every stop
  if (m.kind === 'town' && has('stop1') && !m.night && ['west', 'dusk', 'sill', 'eventide', 'solenne', 'flats', 'orchard'].some((s) => s === m.skin || s === m.id)) return mood({ ...NOON, ...(m.id === 'sill' || m.id === 'flats' ? GOLDEN : m.id === 'solenne' ? { ...SUNSET, sunFrom: [-0.93, 0.26, 0.26] } : m.id === 'orchard' ? { ...SUNSET, ...OVER_TREES, ambient: 1.35 } : SUNSET) });
  if (m.id === 'halfway' && has('stop4')) return mood({ ...NOON, ...SUNSET, sun: 0xff5a40, sunFrom: [-0.96, 0.17, 0.2] });
  if (m.skin === 'west' || m.skin === 'dusk') return mood({ ...NOON, ...THREE_OCLOCK, ...(has('colors_on') && { ...GOLDEN, sunFrom: [-0.82, 0.44, 0.36], fog: 0xf4bc84, ground: 0x9a6c48, ambient: 1.05 }), lantern: 0 });
  if (m.skin === 'edge') return mood({ ...NOON, ...RIM, sun: 0xff8a70, sunPower: 2.8, sunFrom: [-0.96, 0.22, 0.24], ambient: 1.2, fogNear: 12, fogFar: 56, lantern: 5 });
  if (m.skin === 'works') return mood({ ...HALL, sun: 0xffd0a0, sunFrom: [-0.6, 0.72, 0.36], sky: 0xc088a0, ground: 0x7a3848, ambient: 1.25, sunPower: 2.3, fog: 0x3a1c30, back: 0x1c0c18, fogFar: 38, bloom: 0.85, lantern: 6 });
  if (m.skin === 'home') return mood({ ...HALL, sun: 0xb0a8e0, sunFrom: [-0.4, 0.84, 0.4], sky: 0x7870b0, ground: 0x5a3c44, ambient: 1.05, sunPower: 1.3, fog: 0x140e20, back: 0x08060e, lantern: 15, bloom: 0.9, vignette: 0.6 });
  if (m.sea) {
    const sea = mood({ ...NOON, sky: 0x98d0ff, ground: 0x4a8a98, fog: 0xc4e4ec, back: 0x88c4dc, fogNear: 10, fogFar: 60 });
    if (has('storm') && !has('landed')) return { ...sea, ...DARK, cloud: 0.9, wind: 2.4 };
    // air like glass over a sea that has stopped
    if (m.id.startsWith('becalm') && !has('beat_doldrum')) return { ...sea, sun: 0xffe8b0, fog: 0xe0d0a0, back: 0xccc090, saturation: 0.72, wind: 0, cloud: 0 };
    return sea;
  }
  if (m.id === 'hall7') return has('dinner_done') ? { ...ROOM, sun: 0x9090e0, sky: 0x7078c0, ground: 0x4a3a58, sunPower: 1.4, ambient: 1.15 } : { ...ROOM, sun: 0xff9058, sunFrom: [-0.85, 0.42, 0.3], sky: 0xc8a0c0, ground: 0x8a5a48, sunPower: 2.8, ambient: 1.25 };
  if (m.kind === 'interior') return m.skin === 'under' ? { ...ROOM, sun: 0xb8b0ff, sky: 0x9088e0, ground: 0x5a4a80, sunPower: 2, ambient: 1.4 } : m.skin === 'gold' ? { ...ROOM, sun: 0xfff0c8, sunPower: 3, ambient: 1.5 } : ROOM;
  if (m.skin === 'shore') return has('ch8_done') ? { ...BACK, ...MOONLIT } : BACK;
  if (m.skin === 'tide') return mood({ ...CAVE, sun: 0x88e8e0, sky: 0x3a8a98, ground: 0x24404a, fog: 0x08222a, back: 0x03121a, ambient: 1.6, lantern: 16 });
  if (m.skin === 'moon') return mood({ ...HALL, sun: 0xf0f4ff, sunFrom: [-0.5, 0.72, 0.42], sky: 0x8898e0, ground: 0x5a5888, ambient: 1.2, sunPower: 2.4, fog: 0x101234, back: 0x060718, fogFar: 44, lantern: 4, bloom: 0.85, vignette: 0.5, shadows: 0xc0ccff });
  if (m.kind === 'cave') {
    if (m.skin === 'orchard') return mood({ ...CAVE, sun: 0xffd070, sky: 0xc89848, ground: 0x6a4420, fog: 0x2a1808, back: 0x120a04, ambient: 1.35, sunPower: 1.7, lantern: 9 });
    if (m.skin === 'under') return mood({ ...CAVE, sun: 0x98a0ff, sky: 0x5a68c0, ground: 0x3a2c60, fog: 0x14143a, back: 0x0a0a20, ambient: 1.7, lantern: 14 });
    if (m.skin === 'flats') return mood({ ...CAVE, sun: 0xa8f0e8, sky: 0x4aa0a8, ground: 0x2a4a50, fog: 0x0a2830, back: 0x04141a });
    if (m.theme === 'sunken') return mood({ ...CAVE, sun: 0x80f0d8, sky: 0x3a8a88, ground: 0x1a3a3a, fog: 0x0a2428, back: 0x041214 });
    return CAVE;
  }
  if (m.skin === 'dream') return mood({ ...HALL, sun: 0xc8d0ff, sunFrom: [0.55, 0.7, 0.45], sky: 0x8088c8, ground: 0x4a3a58, ambient: 1.3, sunPower: 1.7, fog: 0x12143a, back: 0x080818, lantern: 15, bloom: 0.95, vignette: 0.6, shadows: 0xc8d0ff, lights: 0xffeccc });
  if (m.kind === 'tower' && m.skin === 'under') return mood({ ...HALL, sun: 0xb0a8ff, sunFrom: [0.3, 0.86, -0.4], sky: 0x7070d0, ground: 0x5a48a0, ambient: 1.35, sunPower: 2, fog: 0x241f50, back: 0x100d28, lantern: 8, bloom: 0.9 });
  if (m.skin === 'under') return DUSK;
  // nothing above it but the one thing
  if (m.skin === 'court') return mood({ ...HALL, sun: 0xfff4d0, sunFrom: [0.05, 1, 0.12], sky: 0xfff0c8, ground: 0xb89048, ambient: 1.3, sunPower: 3, fog: 0x6a5020, back: 0x3a2a10, lantern: 0, bloom: 0.72, shadows: 0xfff0d8 });
  if (m.skin === 'cloud' || m.skin === 'sky') return mood({ ...NOON, sun: has('ch9_done') ? 0xffd8b0 : 0xfff6e0, sunPower: 3, sunFrom: [-0.2, 0.94, 0.28], sky: 0xa0c8ff, ground: 0xb0b8d8, ambient: 1.05, fog: has('ch9_done') ? 0xf0d0c0 : 0xb8d8f0, back: has('ch9_done') ? 0xe8b8a8 : 0x90c4ec, fogNear: 14, fogFar: 52, cloud: 0, bloom: 0.55, exposure: 0.92, wind: 1.3, vignette: 0.3 });
  if (m.kind === 'tower') return m.skin === 'palace' ? mood({ ...HALL, sun: 0xfff0c0, sky: 0xffe0a8, ground: 0x9a7838, ambient: 1.25, sunPower: 2.8, fog: 0x4a3818, back: 0x241a0c, lantern: 0, bloom: 0.7 }) : m.skin === 'flats' ? mood({ ...HALL, sun: 0xe8fff0, sky: 0x88d8d0, ground: 0x3a6a70, fog: 0x1c4850, back: 0x0c2428, sunPower: 2.4 }) : HALL;
  if (m.id === 'oldharbour') return { ...NOON, sun: 0xc8d4ff, sunPower: 1.7, sky: 0x7a98e0, ground: 0x4a5878, ambient: 1.05, fog: 0x8aa0c8, back: 0x7090b8, cloud: 0.1 };
  // the afternoon goes on everywhere at once, not only along the road (the sun stands higher than there, or these trees would make it night)
  const day = has('stop1') ? { ...NOON, ...GOLDEN, ...OVER_TREES } : has('ch10_start') ? { ...NOON, ...THREE_OCLOCK } : has('ch7_done') ? { ...NOON, ...GLARE } : m.id === 'avenue' && has('beat_firstnight') ? { ...NOON, ...RIM } : has('thread_3') ? { ...NOON, ...SUNSET } : has('thread_2') ? { ...NOON, ...GOLDEN } : has('thread_1') ? { ...NOON, ...THREE_OCLOCK } : has('ch1_done') ? NOON : { ...NOON, ...(has('smudge') ? REDLINE : DARK) };
  if (m.skin === 'gold' && !has('thread_1')) return { ...day, sun: 0xfff0b8, sunPower: 4, fog: 0xffecc0, back: 0xe8d8a8, exposure: 1.04, bloom: 0.8 };
  if (m.skin === 'flats') return { ...day, fog: has('thread_2') ? day.fog : 0xd8ece8, bloom: 0.78 };
  if (m.skin === 'orchard') return { ...day, ...(has('thread_2') ? {} : { fog: 0xe8d088, back: 0xc8b470 }), cloud: 0.7 };
  return day;
}

export function airOf(m: NoonMap, flags: string[]): [Weather, number][] {
  if (m.sea) return m.id.startsWith('becalm') ? [['motes', 0.6]] : [];
  if (m.kind === 'interior') return [['motes', 0.7]];
  if (m.skin === 'west' || m.skin === 'dusk') return [['motes', 1.2], ['fireflies', flags.includes('colors_on') ? 0.6 : 0]];
  if (m.skin === 'edge') return [['fireflies', 0.3], ['motes', 0.8]];
  if (m.skin === 'works' || m.skin === 'home') return [['motes', 1.5]];
  if (m.skin === 'dream' || m.skin === 'moon') return [['motes', 1.4]];
  if (m.skin === 'cloud' || m.skin === 'sky') return [['motes', 0.8], ...(m.skin === 'sky' ? [['leaves', 0.4] as [Weather, number]] : [])];
  if (m.skin === 'court') return [['motes', 1.6]];
  if (m.skin === 'shore') return [['fireflies', 0.5], ['motes', 0.4]];
  if (m.skin === 'garden' || m.skin === 'maze') return flags.includes('ch7_done') ? [['motes', 1.5]] : [['leaves', 0.35], ['fireflies', 0.7]];
  if (m.skin === 'under') return m.kind === 'tower' ? [['motes', 1.2]] : [['spores', 1.2], ['fireflies', 0.5]];
  if (m.skin === 'orchard') return m.kind === 'town' ? [['leaves', 0.8], ['motes', 1]] : [['motes', 1.4]];
  if (m.skin === 'flats' || m.skin === 'gold' || m.skin === 'palace') return [['motes', 1]];
  if (m.kind === 'cave') return m.theme ? [['motes', 0.8]] : [['spores', 1]];
  if (m.kind === 'tower') return [['motes', 1]];
  if (!flags.includes('smudge')) return [['fireflies', 0.8]];
  return [['petals', 0.5], ['motes', 0.7]];
}
