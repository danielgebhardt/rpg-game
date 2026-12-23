/** Draws ahead of time, off the main thread: builds the places the party may go next and hands back every picture that took. */
import { arena, type Bg } from './arena';
import { bakeMonster, bakePerson, monsterKey, personKey } from './cast';
import { MAPS } from '../core/data/maps';
import { Diorama } from './gfx/diorama';
import { madeTextures } from './gfx/geo';
import { takeGrounds } from './gfx/ground';
import type { RawSheet } from './gfx/sprite';
import { dropPix, madePix } from './gfx/tex';
import type { Job, Warm } from './warm';

const port = self as unknown as { onmessage: ((e: MessageEvent<Job[]>) => void) | null; postMessage(m: Warm, t: Transferable[]): void };
let jobs: Job[] = [];
let running = false;
const sentPix = new Set<string>();
const sentTex = new Set<string>();
const sentSheet = new Set<string>();

function sheet(key: string, f: () => RawSheet) {
  if (sentSheet.has(key)) return;
  sentSheet.add(key);
  const raw = f();
  port.postMessage({ sheet: [key, raw] }, [raw.data.buffer, raw.nor.buffer, ...(raw.gl ? [raw.gl.buffer] : [])]);
}

/** Send what the last job drew, and forget it here. */
function hand() {
  for (const [name, t] of madeTextures()) {
    if (sentTex.has(name)) continue;
    sentTex.add(name);
    const map = (t.map.image as { data: unknown }).data as Uint8Array<ArrayBuffer>;
    const normal = (t.normal.image as { data: unknown }).data as Uint8Array<ArrayBuffer>;
    port.postMessage({ tex: [name, { map, normal }] }, [map.buffer, normal.buffer]);
  }
  for (const [name, p] of [...madePix()]) {
    if (!sentPix.has(name)) port.postMessage({ pix: [name, p] }, []);
    sentPix.add(name);
    dropPix(name);
  }
  for (const g of takeGrounds()) port.postMessage({ ground: g }, [g.cellTex.buffer, g.occG.buffer, g.dark.buffer, g.ids.buffer, g.hgt.buffer, g.rgb.buffer, g.nrm.buffer] as Transferable[]);
}

function run(j: Job) {
  if (j.kind === 'map') {
    const m = MAPS[j.map];
    new Diorama(m, new Set(j.flags), j.night);
    hand();
    for (const n of m.npcs) {
      const look = typeof n.look === 'string' ? n.look : 'man';
      if (look.startsWith('mon:')) sheet(monsterKey(look.slice(4), undefined, true), () => bakeMonster(look.slice(4), undefined, true));
      else sheet(personKey(look), () => bakePerson(look));
    }
  } else if (j.kind === 'arena') {
    arena(j.bg as Bg, j.night, undefined, MAPS[j.map]);
    hand();
  } else sheet(monsterKey(j.id), () => bakeMonster(j.id));
}

function next() {
  const j = jobs.shift();
  if (!j) return void (running = false);
  try {
    run(j);
  } catch (e) {
    // the game draws whatever is missing itself
    console.warn('warm', JSON.stringify(j).slice(0, 80), e);
  }
  setTimeout(next, 0);
}

/** What is asked for last is wanted first. */
port.onmessage = (e) => {
  jobs = [...e.data, ...jobs];
  if (!running) (running = true), next();
};
