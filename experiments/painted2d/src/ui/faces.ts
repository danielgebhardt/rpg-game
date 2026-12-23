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

/** who the story's speakers look like (keys of LOOKS, each with a bust); the heroes have their own */
const BY_LOOK: Record<string, string> = {
  woman: 'Mother,Weaver,Fisher Nell,Marta,Grocer Oda,Ashwife Dena,Cook,Chandler Moll,Smith Hilde,Smith Ilse,Smith Ingrith,Smith Coralie,Ferrywoman,Wick\'s Mother,Storekeeper',
  man: 'Grocer,Farmer,Gardener,Bard,Brindle Farmer,Drover,Fisher,Glassblower,Hunter,Lamplighter Carter,Miller Dun,Peat-cutter Wil,Old Miner Bek,Smith Oren,Smith Eirik,Smith Hobb,Villager,Robin',
  oldman: 'Reeve Alder,Old Salt,Old Hal,Trapper,Patient', oldwoman: 'Old Nan,Granny Wyn,Granny Wren,Grandma Wrack,Old Sigrun,Old Betony,Old Widow,Widow Maud',
  elder: 'Elder Maren', girl: 'Pip,Tess,Candlemere Girl,Hearthwick Child', boy: 'Tam,Corin,Rowan,Boy,Wick,Tidewell Kid',
  guard: 'Guard,Gate Warden,Gatekeeper,Greyfen guard,Lamp Guard,Fenwatch Tam,Watchman,Watchman Corran,Quartermaster', innkeep: 'Innkeeper',
  merchant: 'Smith Garrick,Smith Garrow,Grocer Ulf,Pedlar,Lamplighter Pedlar', sailor: 'Sailor,Harbourmaster Bram,Dockhand,Net Mender,Netmender,Marrow,Keeper Fen,Black Gull Runner,Captain Gristle',
  marine: 'Captain Merrow,Dusk Legionary', priest: 'Sister Odile,Warden Ysolde,Pilgrim,Archivist Pell,Lamplighter', king: 'Thane Brynja', scout: 'Scout Dunn,Scout Hob,Scout Ivy,Scout Tansy,Quartermaster Nettle',
  ghost: 'Reflection of Ser Aldric', morvane: 'Lord Morvane,Morvane', marra9: 'Headwoman Marra', ansel: 'Steward Ansel', ansa: 'Ansa', brannoc: 'Healer Brannoc', ravel: 'Ravel', hesper: 'Nurse Hesper',
  elianne: 'Lady Elianne', sable9: 'Sable', coachman: 'Coachman', orla: 'Mason Orla',
};
const LOOK = new Map(Object.entries(BY_LOOK).flatMap(([k, names]) => names.split(',').map((n) => [n, k] as const)));
/** voices without a face: beasts, spirits and things (the person being talked to must not lend them theirs) */
const FACELESS = /^(\?\?\?|The .+|Old Mossback|Barrow Warden|Pyreclaw|Rockworm|Rust Knight|Stormwing|Tidemaw|Flint|Tinder|Madam Wray|Ser Grimmald|Silver \w+)$/;

/** The key a speaker's picture goes by, or null when nobody drew them. `hint`: the look of the person being talked to. */
export function faceKey(who: string, hint?: string | null): string | null {
  const id = Object.values(CLASSES).find((c) => c.hero === who)?.id;
  if (id) return id;
  const k = LOOK.get(who);
  // someone who looks different by the end of the story (morvane, morvane9)
  if (k && hint?.startsWith(k)) return hint;
  return k ?? (FACELESS.test(who) ? null : (hint ?? null));
}

const spriteOf = (atlas: string, name: string) => {
  const f = files[atlas];
  const s = f?.sprites?.[name];
  return s && f ? { s, page: f.pages[s.p] } : null;
};

/** Fits a sprite into a box: 'cover' fills it from the top (a head and shoulders), 'contain' shows it whole. */
function cut(box: HTMLElement, atlas: string, name: string, w: number, h: number, fit: 'cover' | 'contain', zoom = 1, eyes = 0): boolean {
  const f = spriteOf(atlas, name);
  if (!f) return false;
  const { s, page } = f;
  const k = (fit === 'cover' ? Math.max(w / s.w, h / s.h) : Math.min(w / s.w, h / s.h)) * zoom;
  const i = el('div', '', box);
  i.style.cssText = `position:absolute;left:${(w - s.w * k) / 2}px;top:${fit === 'cover' ? Math.min(0, Math.max(h - s.h * k, h * 0.54 - s.h * k * eyes)) : h - s.h * k}px;width:${s.w * k}px;height:${s.h * k}px;background:url(./art/${page.c}) ${-s.x * k}px ${-s.y * k}px / ${page.w * k}px ${page.h * k}px no-repeat`;
  return true;
}

/** how far down the bust the eyes are, 0..1 (a hat or a mop of hair pushes them down) */
const EYES: Record<string, number> = { kael: 0.47, lyra: 0.62, tobin: 0.45, vex: 0.45 };

/** A small framed face for party cards. */
export function face(parent: Element, id: string, w = 50, h = 58): HTMLElement {
  const box = el('div', 'face', parent);
  box.style.width = `${w}px`;
  box.style.height = `${h}px`;
  const ok = cut(box, 'portraits', id, w, h, 'cover', w > 80 ? 1.01 : 1.42, EYES[id] ?? 0.45) || cut(box, 'people', `${id}/front/head`, w, h, 'contain', 0.9);
  if (!ok) el('b', '', box, (CLASSES[id]?.hero ?? id)[0].toUpperCase());
  return box;
}

/** The large bust beside a line of dialogue; false when there is no portrait. */
export function bust(parent: HTMLElement, id: string): boolean {
  return cut(parent, 'portraits', id, parent.clientWidth || 200, parent.clientHeight || 210, 'contain');
}
export const hasBust = (id: string) => !!spriteOf('portraits', id);
