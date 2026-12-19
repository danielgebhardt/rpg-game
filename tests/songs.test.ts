import { describe, expect, it } from 'vitest';
import { SONGS } from '../src/game/audio';
import { MAPS } from '../src/data/maps';

describe('songs', () => {
  it('every map plays a song that exists', () => {
    for (const m of Object.values(MAPS)) expect(SONGS[m.music], `${m.id}: ${m.music}`).toBeDefined();
  });
  it('every note is a real note and every bar is a whole bar', () => {
    for (const [name, song] of Object.entries(SONGS))
      for (const [part, s] of Object.entries(song.parts)) {
        const bars = (s as string).split('|');
        for (const [i, bar] of bars.entries()) {
          let len = 0;
          for (const tok of bar.trim().split(/\s+/)) {
            const [n, l] = tok.split(':');
            len += Number(l ?? 1);
            if (part !== 'drum' && n !== '.') expect(/^[a-g](#|b)?\d$/.test(n), `${name}.${part} '${n}'`).toBe(true);
          }
          // the last bar of a non-looping song can be any length
          if (song.loop || i < bars.length - 1) expect(len, `${name}.${part} bar ${i + 1}`).toBe(16);
        }
      }
  });
});
