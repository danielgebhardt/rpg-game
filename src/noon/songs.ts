/** The Long Noon's music, as note strings for the shared player (src/game/audio.ts). */
import { SONGS, type Song } from '../game/audio';

export const NOON_SONGS: Record<string, Song> = {
  // the choice of games: a caravan in no hurry, in a mode that never settles
  noonTitle: {
    bpm: 92,
    loop: true,
    parts: {
      lead: 'e5:6 f5:2 g#5:4 a5:4 | b5:6 a5:2 g#5:4 f5:4 | e5:4 d5:4 e5:8 | c5:4 b4:4 a4:8 | a4:4 b4:4 c5:4 d5:4 | e5:6 f5:2 e5:4 d5:4 | c5:4 b4:4 g#4:4 b4:4 | a4:12 .:4',
      harm: 'e4:16 | f4:16 | g#4:16 | e4:16 | f4:16 | g4:16 | e4:16 | e4:12 .:4',
      bass: 'a2:6 e3:2 a2:4 e3:4 | f2:6 c3:2 f2:4 c3:4 | e2:6 b2:2 e2:4 b2:4 | a2:6 e3:2 a2:4 e3:4 | f2:6 c3:2 f2:4 a2:4 | c3:6 g2:2 c3:4 g2:4 | e2:6 b2:2 e2:4 g#2:4 | a2:12 .:4',
      drum: 'k:4 h:2 h:2 s:4 h:4 | k:4 h:2 h:2 s:4 h:2 h:2',
    },
  },
  noonBattle: {
    bpm: 152,
    loop: true,
    parts: {
      lead: 'a4:2 c5:2 e5:4 d#5:2 e5:2 f5:4 | e5:4 d5:2 c5:2 b4:4 g#4:4 | a4:2 c5:2 e5:4 g5:4 f5:2 e5:2 | d5:4 f5:4 e5:8 | f5:4 e5:2 d5:2 c5:4 a4:4 | g5:4 f5:2 e5:2 d5:4 b4:4 | c5:2 d5:2 e5:4 g#4:4 b4:4 | a4:4 e5:4 a5:8',
      harm: 'e4:8 a4:8 | g#4:8 e4:8 | e4:8 c5:8 | a4:8 g#4:8 | a4:8 f4:8 | b4:8 g4:8 | e4:8 e4:8 | c5:8 e4:8',
      bass: 'a2:2 a2:2 e3:2 a2:2 a2:2 e3:2 a2:2 e3:2 | e2:2 e2:2 b2:2 e2:2 e2:2 b2:2 g#2:2 b2:2 | a2:2 a2:2 e3:2 a2:2 c3:2 e3:2 a2:2 e3:2 | d3:2 d3:2 a2:2 d3:2 e3:2 e3:2 b2:2 e3:2 | f2:2 f2:2 c3:2 f2:2 f2:2 c3:2 a2:2 c3:2 | g2:2 g2:2 d3:2 g2:2 g2:2 d3:2 b2:2 d3:2 | e2:2 e2:2 b2:2 e2:2 e2:2 b2:2 g#2:2 b2:2 | a2:2 e3:2 a2:2 e3:2 a2:4 e2:4',
      drum: 'k:2 h:2 s:2 h:2 k:2 k:2 s:2 h:2',
    },
  },
  // a boss: the clock is in the bass and it is not on anyone's side
  noonBoss: {
    bpm: 164,
    loop: true,
    parts: {
      lead: 'e5:4 e5:2 f5:2 e5:4 b4:4 | c5:4 b4:2 a4:2 g#4:8 | e5:4 e5:2 f5:2 g#5:4 b5:4 | a5:4 g#5:2 f5:2 e5:8 | a5:6 g5:2 f5:4 d5:4 | g5:6 f5:2 e5:4 c5:4 | f5:4 e5:2 d#5:2 e5:4 g#4:4 | b4:8 e5:8',
      harm: 'g#4:16 | a4:8 e4:8 | b4:16 | c5:8 g#4:8 | a4:16 | g4:16 | a4:8 e4:8 | e4:16',
      bass: 'e2:2 e3:2 e2:2 e3:2 e2:2 e3:2 e2:2 e3:2 | a2:2 a3:2 a2:2 a3:2 e2:2 e3:2 e2:2 e3:2 | e2:2 e3:2 e2:2 e3:2 e2:2 e3:2 e2:2 e3:2 | f2:2 f3:2 f2:2 f3:2 e2:2 e3:2 e2:2 e3:2 | d2:2 d3:2 d2:2 d3:2 d2:2 d3:2 d2:2 d3:2 | c2:2 c3:2 c2:2 c3:2 c2:2 c3:2 c2:2 c3:2 | f2:2 f3:2 f2:2 f3:2 e2:2 e3:2 e2:2 e3:2 | e2:2 b2:2 e2:2 b2:2 e2:2 b2:2 g#2:2 b2:2',
      drum: 'k:2 h:2 k:2 h:2 s:2 h:2 k:2 h:2 | k:2 h:2 k:2 h:2 s:2 h:2 s:2 s:2',
    },
  },
};
Object.assign(SONGS, NOON_SONGS);
