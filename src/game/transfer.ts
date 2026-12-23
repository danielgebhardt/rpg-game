/** A saved game as a piece of text, to carry it to another phone or computer: packed, so it fits in a message. */
import { readSave, type GameState } from './state';

const MARK = 'DAWN1.';

async function through(bytes: Uint8Array<ArrayBuffer>, by: CompressionStream | DecompressionStream) {
  return new Uint8Array(await new Response(new Blob([bytes]).stream().pipeThrough(by)).arrayBuffer());
}

export async function packSave(st: GameState): Promise<string> {
  const packed = await through(new TextEncoder().encode(JSON.stringify(st)), new CompressionStream('deflate-raw'));
  let s = '';
  for (const b of packed) s += String.fromCharCode(b);
  return MARK + btoa(s).replaceAll('+', '-').replaceAll('/', '_').replace(/=+$/, '') + '~';
}

/** The game in the text, or null if it isn't one. Line breaks and words a messenger put around it don't matter. */
export async function unpackSave(text: string): Promise<GameState | null> {
  const code = /DAWN1\.([\w-]+)~/.exec(text.replace(/\s+/g, ''))?.[1];
  if (!code) return null;
  try {
    const raw = atob(code.replaceAll('-', '+').replaceAll('_', '/'));
    return readSave(new TextDecoder().decode(await through(Uint8Array.from(raw, (c) => c.charCodeAt(0)), new DecompressionStream('deflate-raw'))));
  } catch {
    return null;
  }
}
