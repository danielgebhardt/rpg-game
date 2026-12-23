/** Loading of atlases (public/art), and where each sprite and rig lives. */
import { ImageSource, TextureSource } from 'pixi.js';
import type { Assets, Idle, Part, RigView, Sprite } from './api';
import { Fallback } from './fallback';

/** a colour page and its normal page */
export interface Page { c: TextureSource; n: TextureSource | null; w: number; h: number }
export interface Frame extends Sprite { page: Page; u0: number; v0: number; u1: number; v1: number }
export interface Rig { name: string; atlas: string; views: Record<string, RigView>; size?: number }

interface AtlasJson {
  pages: { c: string; n?: string; w: number; h: number }[];
  sprites: Record<string, { p: number; x: number; y: number; w: number; h: number; ax: number; ay: number; s: number }>;
  rigs?: Record<string, { views: Record<string, { parts: Part[]; idle?: Idle[]; size?: number }>; idle?: Idle[]; size?: number }>;
}
interface Atlas { pages: Page[]; sprites: Map<string, Frame>; rigs: Map<string, Rig> }

const BASE = 'art/';
/** pictures asked for and arrived, for the loading curtain */
const traffic = { asked: 0, done: 0 };

async function bitmap(url: string, premultiply: boolean): Promise<ImageBitmap | null> {
  traffic.asked++;
  try {
    const r = await fetch(url);
    if (!r.ok || !(r.headers.get('content-type') ?? 'image').includes('image')) return null;
    return await createImageBitmap(await r.blob(), { premultiplyAlpha: premultiply ? 'premultiply' : 'none', colorSpaceConversion: 'none' });
  } catch {
    return null;
  } finally {
    traffic.done++;
  }
}

function source(resource: ImageBitmap, mips = true, repeat = false) {
  return new ImageSource({
    resource,
    // the bitmap is already premultiplied (or has no alpha at all), so nothing is left to do on upload
    alphaMode: 'premultiplied-alpha',
    autoGenerateMipmaps: mips,
    scaleMode: 'linear',
    addressMode: repeat ? 'repeat' : 'clamp-to-edge',
  });
}

export class AssetStore implements Assets {
  readonly fallback = new Fallback();
  readonly traffic = traffic;
  private fetched = new Set<string>();
  private atlases = new Map<string, Atlas>();
  private loading = new Map<string, Promise<boolean>>();
  private images = new Map<string, Frame>();
  private absent = new Set<string>();
  /** name -> frame, over all atlases; rebuilt when one comes or goes */
  private byName = new Map<string, Frame>();
  private variantCache = new Map<string, string[]>();
  /** counts changes, so scenes can redo what they looked up */
  version = 0;

  async json<T>(url: string): Promise<T | null> {
    try {
      const r = await fetch(url);
      if (!r.ok) return null;
      return JSON.parse(await r.text()) as T;
    } catch {
      return null;
    }
  }

  atlas(name: string): Promise<boolean> {
    if (this.atlases.has(name)) return Promise.resolve(true);
    if (this.absent.has(name)) return Promise.resolve(false);
    let p = this.loading.get(name);
    if (!p) {
      p = this.load(name).finally(() => this.loading.delete(name));
      this.loading.set(name, p);
    }
    return p;
  }

  private async load(name: string) {
    const j = await this.json<AtlasJson>(`${BASE}${name}.json`);
    if (!j?.pages) {
      this.absent.add(name);
      return false;
    }
    const pages = await Promise.all(
      j.pages.map(async (p): Promise<Page | null> => {
        const [c, n] = await Promise.all([bitmap(BASE + p.c, true), p.n ? bitmap(BASE + p.n, false) : null]);
        return c && { c: source(c), n: n && source(n), w: p.w, h: p.h };
      }),
    );
    if (pages.some((p) => !p)) {
      this.absent.add(name);
      return false;
    }
    const at: Atlas = { pages: pages as Page[], sprites: new Map(), rigs: new Map() };
    for (const [k, s] of Object.entries(j.sprites)) {
      const page = at.pages[s.p];
      at.sprites.set(k, { page, w: s.w, h: s.h, ax: s.ax, ay: s.ay, s: s.s, u0: s.x / page.w, v0: s.y / page.h, u1: (s.x + s.w) / page.w, v1: (s.y + s.h) / page.h });
    }
    for (const [k, r] of Object.entries(j.rigs ?? {})) {
      const views: Record<string, RigView> = {};
      for (const [v, d] of Object.entries(r.views)) views[v] = { parts: d.parts, idle: d.idle ?? r.idle, size: d.size ?? r.size };
      at.rigs.set(k, { name: k, atlas: name, views, size: r.size });
    }
    this.atlases.set(name, at);
    this.reindex();
    return true;
  }

  private reindex() {
    this.byName.clear();
    this.variantCache.clear();
    for (const [a, at] of this.atlases)
      for (const [k, f] of at.sprites) {
        this.byName.set(`${a}:${k}`, f);
        if (!this.byName.has(k)) this.byName.set(k, f);
      }
    this.version++;
  }

  async image(key: string, url: string) {
    if (this.images.has(key)) return true;
    const b = await bitmap(url.startsWith('/') || url.includes('://') ? url : BASE + url.replace(/^art\//, ''), true);
    if (!b) return false;
    const page: Page = { c: source(b, false), n: null, w: b.width, h: b.height };
    this.images.set(key, { page, w: b.width, h: b.height, ax: 0, ay: 0, s: 1, u0: 0, v0: 0, u1: 1, v1: 1 });
    return true;
  }

  /** a picture as it came, still packed (the ground unpacks only what a map needs) */
  async blob(url: string): Promise<Blob | null> {
    traffic.asked++;
    try {
      const r = await fetch(BASE + url);
      return r.ok && (r.headers.get('content-type') ?? 'image').includes('image') ? await r.blob() : null;
    } catch {
      return null;
    } finally {
      traffic.done++;
    }
  }

  /** bytes of texture held by atlases and pictures (with their smaller copies) */
  get memory() {
    let n = 0;
    for (const a of this.atlases.values()) for (const p of a.pages) n += p.w * p.h * 4 * (p.n ? 2 : 1) * 1.33;
    for (const f of this.images.values()) n += f.page.w * f.page.h * 4;
    return n;
  }
  get loaded() {
    return [...this.atlases.keys()];
  }

  /**
   * Brings atlases (or backdrops, `bg-*`) likely to be wanted next into the browser's cache, one at a time and at low
   * priority; nothing is decoded or sent to the graphics chip yet.
   */
  async prefetch(names: string[]) {
    for (const n of names) {
      if (this.fetched.has(n) || this.atlases.has(n) || this.absent.has(n)) continue;
      this.fetched.add(n);
      const j = await this.json<Partial<AtlasJson> & { layers?: { img: string }[]; page?: { c: string; n: string } }>(`${BASE}${n}.json`);
      for (const f of [...(j?.pages ?? []).flatMap((p) => (p.n ? [p.c, p.n] : [p.c])), ...(j?.layers ?? []).map((l) => l.img)])
        await fetch(BASE + f, { priority: 'low' }).then((r) => r.blob()).catch(() => null);
    }
  }

  trim(keep: string[]) {
    let gone = false;
    this.release();
    for (const [k, at] of this.atlases) {
      if (keep.includes(k)) continue;
      for (const p of at.pages) {
        p.c.destroy();
        p.n?.destroy();
      }
      this.atlases.delete(k);
      gone = true;
    }
    if (gone) this.reindex();
  }

  /** set by the painter: unbinds every picture, called before some are freed */
  release: () => void = () => {};

  dropImages(keep: (key: string) => boolean) {
    this.release();
    for (const [k, f] of this.images)
      if (!keep(k)) {
        f.page.c.destroy();
        this.images.delete(k);
      }
  }

  has(name: string) {
    return this.byName.has(name) || this.images.has(name);
  }

  /** the picture for a name: from an atlas, a loaded image, the built-in shapes, or a plain stand-in */
  frame(name: string): Frame {
    return this.byName.get(name) ?? this.images.get(name) ?? this.fallback.frame(name);
  }

  /** `tree` -> [`tree_0`, `tree_1`, ...], or [`tree`] for a single picture, or [] when there is none */
  variants(prefix: string): string[] {
    let v = this.variantCache.get(prefix);
    if (!v) {
      v = [];
      for (let i = 0; this.byName.has(`${prefix}_${i}`); i++) v.push(`${prefix}_${i}`);
      if (!v.length && this.byName.has(prefix)) v.push(prefix);
      this.variantCache.set(prefix, v);
    }
    return v;
  }

  /** every loaded name that begins so */
  names(start: string): string[] {
    return [...this.byName.keys()].filter((k) => k.startsWith(start));
  }

  /** `heroes:kael` for one atlas, or `kael` from any */
  rig(name: string): Rig | null {
    const i = name.indexOf(':');
    if (i > 0) return this.atlases.get(name.slice(0, i))?.rigs.get(name.slice(i + 1)) ?? null;
    for (const at of this.atlases.values()) {
      const r = at.rigs.get(name);
      if (r) return r;
    }
    return null;
  }
}

export const assets = new AssetStore();
