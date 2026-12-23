/** Pictures of people for the HTML overlay, cut from the painted atlases (portraits first, otherwise the head of their rig). */
import { CLASSES } from '@game/data/classes';
import type { AtlasFile } from './atlasfile';
import { el } from './dom';

const files: Record<string, AtlasFile | null> = {};
const loading: Record<string, Promise<void>> = {};
const load = (name: string) =>
  (loading[name] ??= fetch(`./art/${name}.json`)
    .then((r) => (r.ok && /json/.test(r.headers.get('content-type') ?? '') ? r.json() : null))
    .then((j) => void (files[name] = j))
    .catch(() => void (files[name] = null)));

export const facesReady = Promise.all([load('portraits'), load('people')]);

/** who the story's speakers look like (keys of LOOKS); the heroes and bosses have their own */
const LOOK: Record<string, string> = {
  Mother: 'woman', 'Elder Maren': 'elder', Guard: 'guard', 'Smith Garrick': 'merchant', Grocer: 'man', Innkeeper: 'innkeep', Sailor: 'sailor', Farmer: 'man', Weaver: 'woman', Pip: 'girl', Tam: 'boy',
  'Old Nan': 'oldwoman', Gardener: 'man', 'Sister Odile': 'priest', 'Harbourmaster Bram': 'sailor', Corin: 'boy', 'Fisher Nell': 'woman', 'Lord Morvane': 'morvane', Morvane: 'morvane', Marta: 'woman',
  'Headwoman Marra': 'marra9', 'Steward Ansel': 'ansel', Ansa: 'ansa', 'Healer Brannoc': 'brannoc', Ravel: 'ravel', 'Nurse Hesper': 'hesper', 'Lady Elianne': 'elianne', Sable: 'sable9', Coachman: 'coachman',
  'Reeve Alder': 'oldman', 'Warden Ysolde': 'priest', 'Granny Wyn': 'oldwoman', 'Old Salt': 'oldman', Tess: 'girl', Rowan: 'boy',
};

/** The key a speaker's picture goes by, or null when nobody drew them. */
export function faceKey(who: string, hint?: string | null): string | null {
  const id = Object.values(CLASSES).find((c) => c.hero === who)?.id;
  return id ?? LOOK[who] ?? hint ?? null;
}

const spriteOf = (atlas: string, name: string) => {
  const f = files[atlas];
  const s = f?.sprites?.[name];
  return s && f ? { s, page: f.pages[s.p] } : null;
};

/** Fits a sprite into a box: 'cover' fills it from the top (a head and shoulders), 'contain' shows it whole. */
function cut(box: HTMLElement, atlas: string, name: string, w: number, h: number, fit: 'cover' | 'contain', zoom = 1): boolean {
  const f = spriteOf(atlas, name);
  if (!f) return false;
  const { s, page } = f;
  const k = (fit === 'cover' ? Math.max(w / s.w, h / s.h) : Math.min(w / s.w, h / s.h)) * zoom;
  const i = el('div', '', box);
  i.style.cssText = `position:absolute;left:${(w - s.w * k) / 2}px;top:${fit === 'cover' ? (zoom < 1 ? (h - s.h * k) / 2 : 0) : h - s.h * k}px;width:${s.w * k}px;height:${s.h * k}px;background:url(./art/${page.c}) ${-s.x * k}px ${-s.y * k}px / ${page.w * k}px ${page.h * k}px no-repeat`;
  return true;
}

/** A small framed face for party cards. */
export function face(parent: Element, id: string, w = 50, h = 58): HTMLElement {
  const box = el('div', 'face', parent);
  box.style.width = `${w}px`;
  box.style.height = `${h}px`;
  const ok = cut(box, 'portraits', id, w, h, 'cover', 1.25) || cut(box, 'people', `${id}/front/head`, w, h, 'contain', 0.9);
  if (!ok) el('b', '', box, (CLASSES[id]?.hero ?? id)[0].toUpperCase());
  return box;
}

/** The large bust beside a line of dialogue; false when there is no portrait. */
export function bust(parent: HTMLElement, id: string): boolean {
  return cut(parent, 'portraits', id, parent.clientWidth || 200, parent.clientHeight || 210, 'contain');
}
export const hasBust = (id: string) => !!spriteOf('portraits', id);
