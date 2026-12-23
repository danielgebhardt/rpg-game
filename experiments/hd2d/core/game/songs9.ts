/** Chapter 9's music: Lastlight camp, the climb through Duskhold, the Sleepless Floor, and the last Keeper. */
import type { Song } from './audio';

export const SONGS9: Record<string, Song> = {
  // the camp: a marching song hummed quietly, so as not to be heard from the keep
  lastlight: {
    bpm: 92,
    loop: true,
    parts: {
      lead: 'g4:4 c5:4 d5:4 eb5:4 | d5:6 c5:2 bb4:8 | ab4:4 c5:4 eb5:4 f5:4 | g5:12 .:4 | ab5:4 g5:4 f5:4 eb5:4 | f5:6 eb5:2 d5:8 | eb5:4 d5:4 c5:4 b4:4 | c5:12 .:4',
      harm: 'eb4:16 | f4:8 d4:8 | eb4:16 | d4:12 .:4 | c5:8 ab4:8 | bb4:8 g4:8 | g4:8 f4:8 | eb4:12 .:4',
      bass: 'c3:4 g3:4 c3:4 g3:4 | bb2:4 f3:4 g2:4 d3:4 | ab2:4 eb3:4 ab2:4 c3:4 | g2:4 d3:4 g3:8 | f2:4 c3:4 ab2:4 c3:4 | bb2:4 f3:4 g2:4 d3:4 | c3:4 g2:4 ab2:4 g2:4 | c3:12 .:4',
      drum: 'k:6 k:2 s:8 | k:6 k:2 s:4 s:4',
    },
  },
  // Duskhold: a climb in the bass that never gets to the top
  duskhold: {
    bpm: 104,
    loop: true,
    parts: {
      lead: 'e5:6 f5:2 e5:4 b4:4 | c5:6 d5:2 c5:4 g#4:4 | a4:4 c5:4 e5:4 a5:4 | g#5:12 .:4 | f5:6 g5:2 f5:4 c5:4 | e5:6 f5:2 e5:4 b4:4 | d5:4 c5:4 b4:4 g#4:4 | a4:12 .:4',
      harm: 'c5:8 g#4:8 | a4:8 e4:8 | e4:8 a4:8 | b4:12 .:4 | a4:8 f4:8 | g#4:8 e4:8 | f4:8 e4:8 | e4:12 .:4',
      bass: 'a2:2 b2:2 c3:2 d3:2 e3:2 d3:2 c3:2 b2:2 | a2:2 b2:2 c3:2 d3:2 e3:2 d3:2 c3:2 b2:2 | f2:2 g2:2 a2:2 b2:2 c3:2 b2:2 a2:2 g2:2 | e2:2 f2:2 g#2:2 a2:2 b2:2 a2:2 g#2:2 e2:2 | f2:2 g2:2 a2:2 c3:2 f3:2 c3:2 a2:2 g2:2 | e2:2 g#2:2 b2:2 d3:2 e3:2 d3:2 b2:2 g#2:2 | d3:4 a2:4 e2:4 e3:4 | a2:12 .:4',
      drum: 'k:4 h:4 k:2 k:2 h:4 | k:4 h:4 s:4 h:4',
    },
  },
  // the Sleepless Floor: the village rhyme on a clock that keeps losing its place
  sleepless: {
    bpm: 60,
    loop: true,
    parts: {
      lead: 'g4:4 a4:4 bb4:4 d5:4 | .:4 g4:4 a4:4 bb4:4 | eb5:8 d5:8 | .:16 | g4:4 a4:4 bb4:4 d5:4 | .:4 f#5:4 eb5:4 d5:4 | c5:8 a4:8 | .:16',
      harm: 'd4:16 | d4:16 | g4:16 | f#4:16 | d4:16 | a4:16 | eb4:16 | d4:16',
      bass: 'g2:16 | g2:16 | c2:16 | d2:16 | g2:16 | d2:16 | c2:8 d2:8 | g2:16',
      drum: 'h:4 .:4 h:4 .:4 | h:4 .:4 h:4 .:4 | h:4 .:4 h:4 .:4 | .:8 h:4 .:4',
    },
  },
  // the last Keeper
  lastkeeper: {
    bpm: 148,
    loop: true,
    parts: {
      lead: 'd5:4 f5:2 a5:2 d6:4 c6:4 | bb5:4 a5:2 g5:2 a5:8 | f5:4 e5:2 d5:2 e5:4 a4:4 | d5:6 e5:2 f5:4 a5:4 | bb5:4 d6:2 bb5:2 a5:4 f5:4 | g5:4 bb5:2 g5:2 e5:4 c5:4 | f5:4 e5:4 d5:4 c#5:4 | d5:12 .:4',
      harm: 'a4:4 a4:4 f5:4 f5:4 | d5:4 d5:4 f5:4 f5:4 | a4:4 a4:4 c5:4 c5:4 | a4:4 a4:4 d5:4 d5:4 | f5:4 f5:4 d5:4 d5:4 | d5:4 d5:4 g4:4 g4:4 | a4:4 a4:4 a4:4 a4:4 | f4:12 .:4',
      bass: 'd2:2 d3:2 d2:2 d3:2 d2:2 d3:2 c3:2 c3:2 | bb2:2 bb2:2 f2:2 f2:2 d2:2 d3:2 d2:2 d3:2 | a2:2 a2:2 e2:2 a2:2 a2:2 a2:2 e2:2 a2:2 | d2:2 d3:2 d2:2 d3:2 f2:2 f3:2 f2:2 f3:2 | bb2:2 bb2:2 f2:2 bb2:2 d2:2 d3:2 d2:2 d3:2 | g2:2 g2:2 d2:2 g2:2 c2:2 c3:2 c2:2 c3:2 | a2:2 a2:2 e2:2 a2:2 a2:2 g2:2 f2:2 e2:2 | d2:4 d2:4 d2:4 .:4',
      drum: 'k:2 h:2 s:2 h:2 k:2 k:2 s:2 h:2 | k:2 h:2 s:2 h:2 k:2 k:2 s:2 s:2',
    },
  },
};
