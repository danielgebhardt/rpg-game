/** A saved game as a piece of text, to carry it to another phone or computer: packed, so it fits in a message. */
import { readSave, type GameState } from './state';

/** Whose saves the text holds: its first letters, so that one game's can't be brought into the other, and how to check one. */
export interface Parcel<T> {
  mark: string;
  file: string;
  read: (raw: string) => T | null;
}
export const FIRST_GAME: Parcel<GameState> = { mark: 'DAWN1.', file: 'dawnshard-save.txt', read: readSave };

async function through(bytes: Uint8Array<ArrayBuffer>, by: CompressionStream | DecompressionStream) {
  return new Uint8Array(await new Response(new Blob([bytes]).stream().pipeThrough(by)).arrayBuffer());
}

export async function packSave<T = GameState>(st: T, of = FIRST_GAME as unknown as Parcel<T>): Promise<string> {
  const packed = await through(new TextEncoder().encode(JSON.stringify(st)), new CompressionStream('deflate-raw'));
  let s = '';
  for (const b of packed) s += String.fromCharCode(b);
  return of.mark + btoa(s).replaceAll('+', '-').replaceAll('/', '_').replace(/=+$/, '') + '~';
}

/** The game in the text, or null if it isn't one. Line breaks and words a messenger put around it don't matter. */
export async function unpackSave<T = GameState>(text: string, of = FIRST_GAME as unknown as Parcel<T>): Promise<T | null> {
  const code = text.replace(/\s+/g, '').split(of.mark)[1]?.match(/^([\w-]+)~/)?.[1];
  if (!code) return null;
  try {
    const raw = atob(code.replaceAll('-', '+').replaceAll('_', '/'));
    return of.read(new TextDecoder().decode(await through(Uint8Array.from(raw, (c) => c.charCodeAt(0)), new DecompressionStream('deflate-raw'))));
  } catch {
    return null;
  }
}
