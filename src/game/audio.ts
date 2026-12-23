/**
 * Chiptune music and sound effects, synthesised with WebAudio (no audio files).
 * Songs are four channels written as note strings: lead and harmony (square waves),
 * bass (triangle) and drums (noise). A token is `note:steps` (16th-note steps), `.` is a rest,
 * drums use k (kick), s (snare), h (hat).
 */

type Chan = 'lead' | 'harm' | 'bass' | 'drum';
import { SONGS8 } from './songs8';
import { SONGS9 } from './songs9';
import { SONGS10 } from './songs10';
import { SONGS11 } from './songs11';

export interface Song {
  bpm: number;
  loop: boolean;
  parts: Partial<Record<Chan, string>>;
  /** played once before the looping parts */
  intro?: Partial<Record<Chan, string>>;
}

export const SONGS: Record<string, Song> = {
  title: {
    bpm: 84,
    loop: true,
    parts: {
      lead: 'g4:4 c5:4 e5:4 g5:4 | f5:6 e5:2 d5:8 | e5:4 d5:4 c5:4 a4:4 | g4:16 | a4:4 c5:4 f5:4 a5:4 | g5:6 f5:2 e5:8 | f5:4 e5:4 d5:4 b4:4 | c5:16',
      harm: 'c4:2 e4:2 g4:2 e4:2 c4:2 e4:2 g4:2 e4:2 | a3:2 c4:2 f4:2 c4:2 b3:2 d4:2 g4:2 d4:2 | c4:2 e4:2 a4:2 e4:2 a3:2 c4:2 f4:2 c4:2 | b3:2 d4:2 g4:2 d4:2 b3:2 d4:2 g4:2 d4:2 | a3:2 c4:2 f4:2 c4:2 a3:2 c4:2 f4:2 c4:2 | c4:2 e4:2 g4:2 e4:2 c4:2 e4:2 g4:2 e4:2 | a3:2 d4:2 f4:2 d4:2 b3:2 d4:2 g4:2 d4:2 | c4:2 e4:2 g4:2 c5:2 g4:8',
      bass: 'c3:16 | f2:8 g2:8 | a2:8 f2:8 | g2:16 | f2:16 | c3:8 e3:8 | d3:8 g2:8 | c3:16',
    },
  },
  town: {
    bpm: 118,
    loop: true,
    parts: {
      lead: 'c5:4 a4:2 c5:2 f5:4 e5:2 f5:2 | d5:4 bb4:2 d5:2 f5:6 d5:2 | e5:4 c5:2 e5:2 g5:4 f5:2 e5:2 | f5:8 c5:4 .:4 | d5:4 f5:2 a5:2 g5:4 f5:2 e5:2 | d5:4 c5:2 bb4:2 c5:4 d5:4 | e5:2 f5:2 g5:4 e5:4 c5:4 | f5:12 .:4',
      harm: 'a4:16 | f4:16 | g4:16 | a4:12 .:4 | f4:16 | f4:16 | g4:8 e4:8 | a4:12 .:4',
      bass: 'f3:4 c3:4 a3:4 c3:4 | bb2:4 f3:4 d3:4 f3:4 | c3:4 g3:4 e3:4 g3:4 | f3:4 c3:4 f3:8 | d3:4 a3:4 f3:4 a3:4 | bb2:4 f3:4 d3:4 f3:4 | c3:4 g3:4 e3:4 g3:4 | f3:4 c3:4 f3:8',
      drum: 'k:4 h:4 s:4 h:4 | k:4 h:4 s:4 h:4 | k:4 h:4 s:4 h:4 | k:4 h:4 s:4 h:2 h:2 | k:4 h:4 s:4 h:4 | k:4 h:4 s:4 h:4 | k:4 h:4 s:4 h:4 | k:4 h:4 s:2 s:2 s:4',
    },
  },
  field: {
    bpm: 138,
    loop: true,
    parts: {
      lead: 'd5:3 a4:1 d5:4 f#5:4 a5:4 | g5:6 f#5:2 e5:4 d5:4 | e5:3 c#5:1 e5:4 a5:4 g5:2 f#5:2 | f#5:8 d5:4 a4:4 | b4:3 c#5:1 d5:4 f#5:4 b5:4 | a5:4 g5:2 f#5:2 e5:4 g5:4 | f#5:4 e5:2 d5:2 c#5:4 e5:4 | d5:12 .:4',
      harm: 'f#4:16 | b4:16 | c#5:16 | a4:16 | f#4:16 | d4:16 | a4:8 g4:8 | f#4:12 .:4',
      bass: 'd3:2 d3:2 a3:2 d3:2 d3:2 d3:2 a3:2 d3:2 | g2:2 g2:2 d3:2 g2:2 g2:2 g2:2 d3:2 g2:2 | a2:2 a2:2 e3:2 a2:2 a2:2 a2:2 e3:2 a2:2 | d3:2 d3:2 a3:2 d3:2 d3:2 d3:2 a3:2 d3:2 | b2:2 b2:2 f#3:2 b2:2 b2:2 b2:2 f#3:2 b2:2 | g2:2 g2:2 d3:2 g2:2 g2:2 g2:2 d3:2 g2:2 | a2:2 a2:2 e3:2 a2:2 a2:2 a2:2 e3:2 a2:2 | d3:2 d3:2 a3:2 d3:2 d3:4 .:4',
      drum: 'k:2 h:2 s:2 h:2 k:2 k:2 s:2 h:2 | k:2 h:2 s:2 h:2 k:2 k:2 s:2 h:2 | k:2 h:2 s:2 h:2 k:2 k:2 s:2 h:2 | k:2 h:2 s:2 h:2 k:2 s:2 s:2 s:2',
    },
  },
  harbor: {
    bpm: 104,
    loop: true,
    parts: {
      lead: 'd5:4 g5:2 g5:2 g5:4 b5:4 | a5:4 g5:2 e5:2 d5:8 | e5:4 c5:2 e5:2 g5:4 e5:4 | d5:12 .:4 | d5:4 g5:2 g5:2 g5:4 b5:4 | d6:4 b5:2 g5:2 a5:8 | b5:4 a5:2 g5:2 f#5:4 a5:4 | g5:12 .:4',
      harm: 'b4:16 | c5:8 b4:8 | c5:16 | b4:8 a4:8 | b4:16 | b4:8 c5:8 | d5:8 c5:8 | b4:12 .:4',
      bass: 'g2:4 d3:4 g3:4 d3:4 | c3:4 g3:4 g2:4 d3:4 | c3:4 g3:4 e3:4 g3:4 | d3:4 a3:4 d3:4 f#3:4 | g2:4 d3:4 g3:4 d3:4 | g2:4 d3:4 d3:4 a3:4 | c3:4 g3:4 d3:4 f#3:4 | g2:4 d3:4 g2:8',
      drum: 'k:4 h:2 h:2 s:4 h:4 | k:4 h:2 h:2 s:4 h:2 h:2',
    },
  },
  tower: {
    bpm: 96,
    loop: true,
    parts: {
      lead: 'd5:4 f5:4 a5:6 g5:2 | f5:4 e5:4 d5:8 | c5:4 e5:4 g5:6 f5:2 | e5:12 .:4 | d5:4 f5:4 a5:4 d6:4 | c6:6 bb5:2 a5:8 | bb5:4 a5:4 g5:4 e5:4 | d5:12 .:4',
      harm: 'a4:2 d5:2 f5:2 d5:2 a4:2 d5:2 f5:2 d5:2 | bb4:2 d5:2 f5:2 d5:2 a4:2 d5:2 f5:2 d5:2 | g4:2 c5:2 e5:2 c5:2 g4:2 c5:2 e5:2 c5:2 | a4:2 c#5:2 e5:2 c#5:2 a4:2 c#5:2 e5:2 c#5:2 | a4:2 d5:2 f5:2 d5:2 a4:2 d5:2 f5:2 d5:2 | f4:2 a4:2 c5:2 a4:2 f4:2 a4:2 c5:2 a4:2 | g4:2 bb4:2 d5:2 bb4:2 a4:2 c#5:2 e5:2 c#5:2 | a4:2 d5:2 f5:2 d5:2 d5:8',
      bass: 'd3:16 | bb2:8 d3:8 | c3:16 | a2:16 | d3:16 | f3:16 | g3:8 a3:8 | d3:16',
      drum: 'k:8 h:4 h:4 | k:8 h:4 s:4',
    },
  },
  dungeon: {
    bpm: 88,
    loop: true,
    parts: {
      lead: 'a4:6 c5:2 b4:4 e4:4 | a4:6 c5:2 d5:4 b4:4 | c5:6 b4:2 a4:4 g#4:4 | a4:12 .:4 | e5:6 d5:2 c5:4 b4:4 | c5:6 b4:2 a4:4 e4:4 | f4:4 a4:4 g#4:4 b4:4 | a4:12 .:4',
      harm: 'e4:2 a3:2 c4:2 e4:2 e4:2 a3:2 c4:2 e4:2 | f4:2 a3:2 d4:2 f4:2 e4:2 g#3:2 b3:2 e4:2 | e4:2 a3:2 c4:2 e4:2 e4:2 b3:2 d4:2 e4:2 | e4:2 a3:2 c4:2 e4:2 a3:8 | g4:2 c4:2 e4:2 g4:2 g4:2 b3:2 d4:2 g4:2 | e4:2 a3:2 c4:2 e4:2 e4:2 a3:2 c4:2 e4:2 | f4:2 a3:2 d4:2 f4:2 e4:2 g#3:2 b3:2 e4:2 | e4:2 a3:2 c4:2 e4:2 a3:8',
      bass: 'a2:8 e2:8 | f2:8 e2:8 | a2:8 e2:8 | a2:16 | c3:8 g2:8 | a2:8 e2:8 | d2:8 e2:8 | a2:16',
      drum: 'k:8 h:4 h:4 | k:8 h:4 h:4 | k:8 h:4 h:4 | k:8 s:8',
    },
  },
  sea: {
    bpm: 112,
    loop: true,
    parts: {
      lead: 'g4:3 b4:1 d5:4 g5:6 f#5:2 | e5:3 d5:1 c5:4 a4:8 | b4:3 c5:1 d5:4 g5:4 b5:4 | a5:12 .:4 | g5:3 f#5:1 e5:4 c5:4 e5:4 | d5:3 c5:1 b4:4 g4:8 | a4:3 b4:1 c5:4 e5:4 f#5:4 | g5:12 .:4',
      harm: 'd4:16 | c4:16 | d4:16 | d4:8 f#4:8 | e4:16 | d4:16 | c4:8 d4:8 | b3:12 .:4',
      bass: 'g2:6 d3:2 g3:8 | c3:6 g2:2 c3:8 | g2:6 d3:2 g3:8 | d3:6 a2:2 d3:8 | c3:6 g2:2 c3:8 | g2:6 d3:2 g3:8 | a2:6 e3:2 d3:8 | g2:12 .:4',
      drum: 'k:6 h:2 s:4 h:4',
    },
  },
  cinder: {
    bpm: 80,
    loop: true,
    parts: {
      lead: 'a4:4 c5:4 e5:6 d5:2 | c5:4 b4:4 a4:8 | g4:4 a4:4 b4:6 c5:2 | b4:12 .:4 | a4:4 c5:4 f5:6 e5:2 | d5:4 c5:4 b4:8 | c5:4 b4:4 g#4:4 b4:4 | a4:12 .:4',
      harm: 'e4:8 c4:8 | e4:8 c4:8 | d4:8 g4:8 | g#4:12 .:4 | f4:8 a4:8 | f4:8 d4:8 | e4:8 d4:8 | c4:12 .:4',
      bass: 'a2:16 | f2:16 | g2:16 | e2:16 | d2:16 | g2:16 | e2:16 | a2:16',
      drum: 'k:8 h:8',
    },
  },
  caldera: {
    bpm: 120,
    loop: true,
    parts: {
      lead: 'e5:2 f5:2 e5:2 .:2 b4:4 c5:4 | e5:2 f5:2 e5:2 .:2 g5:4 f5:4 | e5:2 f5:2 e5:2 .:2 b4:4 c5:4 | d5:4 c5:4 b4:8 | a5:4 g5:2 f5:2 e5:4 d5:4 | f5:4 e5:2 d5:2 c5:4 b4:4 | c5:4 d5:4 e5:4 f5:4 | e5:12 .:4',
      harm: 'b4:16 | c5:16 | b4:16 | a4:8 g#4:8 | c5:16 | a4:16 | a4:8 c5:8 | b4:12 .:4',
      bass: 'e2:2 e2:2 e3:2 e2:2 f2:2 f2:2 f3:2 f2:2 | e2:2 e2:2 e3:2 e2:2 f2:2 f2:2 f3:2 f2:2 | e2:2 e2:2 e3:2 e2:2 f2:2 f2:2 f3:2 f2:2 | d2:2 d2:2 d3:2 d2:2 e2:2 e2:2 e3:2 e2:2 | a2:2 a2:2 a3:2 a2:2 g2:2 g2:2 g3:2 g2:2 | f2:2 f2:2 f3:2 f2:2 e2:2 e2:2 e3:2 e2:2 | a2:2 a2:2 a3:2 a2:2 b2:2 b2:2 b3:2 b2:2 | e2:2 e2:2 e3:2 e2:2 e2:8',
      drum: 'k:2 h:2 s:2 h:2 k:2 k:2 s:2 h:2',
    },
  },
  mine: {
    bpm: 96,
    loop: true,
    parts: {
      lead: 'd5:4 .:2 d5:2 f5:4 e5:4 | d5:4 c5:4 a4:8 | bb4:4 .:2 bb4:2 d5:4 c5:4 | a4:12 .:4 | d5:4 .:2 d5:2 f5:4 g5:4 | a5:4 g5:4 f5:8 | e5:4 f5:4 e5:4 c#5:4 | d5:12 .:4',
      harm: 'a4:16 | f4:16 | f4:16 | e4:12 .:4 | a4:16 | c5:16 | a4:8 g4:8 | f4:12 .:4',
      bass: 'd2:4 a2:4 d2:4 a2:4 | d2:4 a2:4 d2:4 a2:4 | bb1:4 f2:4 bb1:4 f2:4 | a1:4 e2:4 a1:4 e2:4 | d2:4 a2:4 d2:4 a2:4 | f2:4 c3:4 f2:4 c3:4 | g2:4 d3:4 a1:4 e2:4 | d2:4 a2:4 d2:8',
      drum: 'k:4 h:4 k:2 k:2 s:4',
    },
  },
  greyfen: {
    bpm: 72,
    loop: true,
    parts: {
      lead: 'e5:4 g5:4 a5:6 g5:2 | e5:4 d5:4 e5:8 | c5:4 d5:4 e5:4 g5:4 | d5:12 .:4 | e5:4 g5:4 a5:6 b5:2 | c6:4 b5:4 a5:8 | g5:4 e5:4 d5:4 b4:4 | a4:12 .:4',
      harm: 'c5:8 e5:8 | b4:8 g4:8 | a4:8 c5:8 | b4:12 .:4 | c5:8 e5:8 | e5:8 c5:8 | b4:8 g4:8 | e4:12 .:4',
      bass: 'a2:8 e2:8 | g2:8 e2:8 | f2:8 c2:8 | g2:16 | a2:8 e2:8 | f2:8 a2:8 | e2:8 g2:8 | a2:16',
      drum: 'k:8 h:4 h:4',
    },
  },
  morvane: {
    bpm: 112,
    loop: true,
    parts: {
      lead: 'b4:2 c5:2 b4:2 .:2 f5:8 | e5:2 f5:2 e5:2 .:2 b4:8 | b4:2 c5:2 b4:2 .:2 g5:4 f5:4 | e5:4 d5:4 c5:8 | b5:4 a5:4 g5:4 f5:4 | e5:4 f5:4 g5:8 | f5:4 e5:4 d5:4 c5:4 | b4:12 .:4',
      harm: 'f4:16 | b4:16 | f4:16 | g4:8 a4:8 | d5:16 | c5:16 | a4:16 | f4:12 .:4',
      bass: 'b1:2 b1:2 b2:2 b1:2 c2:2 c2:2 c3:2 c2:2 | b1:2 b1:2 b2:2 b1:2 c2:2 c2:2 c3:2 c2:2 | b1:2 b1:2 b2:2 b1:2 c2:2 c2:2 c3:2 c2:2 | e2:2 e2:2 e3:2 e2:2 f2:2 f2:2 f3:2 f2:2 | g2:2 g2:2 g3:2 g2:2 f2:2 f2:2 f3:2 f2:2 | e2:2 e2:2 e3:2 e2:2 d2:2 d2:2 d3:2 d2:2 | c2:2 c2:2 c3:2 c2:2 d2:2 d2:2 d3:2 d2:2 | b1:2 b1:2 b2:2 b1:2 b1:8',
      drum: 'k:2 h:2 s:2 k:2 k:2 h:2 s:2 s:2',
    },
  },
  // chapter 5, the Long Night: the dark forest and the night world map
  longnight: {
    bpm: 76,
    loop: true,
    parts: {
      lead: 'd5:6 f5:2 e5:4 a4:4 | bb4:6 a4:2 g4:8 | a4:6 c5:2 bb4:4 f4:4 | e4:12 .:4 | d5:6 f5:2 a5:4 g5:4 | f5:6 e5:2 d5:4 bb4:4 | c5:4 a4:4 e5:4 c#5:4 | d5:12 .:4',
      harm: 'a4:16 | g4:16 | f4:16 | c#4:16 | f4:16 | d4:8 g4:8 | e4:8 a4:8 | f4:12 .:4',
      bass: 'd3:8 a2:8 | g2:8 d3:8 | f2:8 c3:8 | a2:8 e3:8 | bb2:8 f3:8 | g2:8 d3:8 | a2:8 a2:8 | d3:12 .:4',
      drum: 'k:8 h:8 | k:8 h:4 h:4',
    },
  },
  // chapter 6, the Frostmarch and the Rimeglass Vault: wide, cold and slow
  frostmarch: {
    bpm: 84,
    loop: true,
    parts: {
      lead: 'a4:4 c5:4 e5:4 a5:4 | g5:6 e5:2 c5:8 | d5:4 f5:4 a5:4 g5:4 | e5:12 .:4 | a5:4 g5:4 f5:4 e5:4 | d5:6 e5:2 f5:8 | e5:4 c5:4 b4:4 g#4:4 | a4:12 .:4',
      harm: 'e4:16 | e4:16 | f4:16 | g#4:12 .:4 | c5:16 | a4:16 | g#4:16 | e4:12 .:4',
      bass: 'a2:8 e3:8 | c3:8 g2:8 | d3:8 a2:8 | e2:8 b2:8 | f2:8 c3:8 | d3:8 a2:8 | e2:8 e3:8 | a2:12 .:4',
      drum: 'k:8 h:8 | h:8 k:4 h:4',
    },
  },
  // chapter 6, Tidewell and the Saltmere: a lilting harbour tune
  tidewell: {
    bpm: 104,
    loop: true,
    parts: {
      lead: 'g4:2 b4:2 d5:4 b4:2 d5:2 g5:4 | f#5:4 e5:4 d5:8 | c5:2 e5:2 g5:4 e5:2 c5:2 a4:4 | b4:4 a4:4 g4:8 | e5:2 f#5:2 g5:4 a5:4 g5:4 | f#5:4 d5:4 e5:8 | c5:4 b4:4 a4:4 d5:4 | g4:12 .:4',
      harm: 'b4:16 | a4:16 | e4:16 | d4:16 | c5:16 | a4:16 | f#4:16 | b4:12 .:4',
      bass: 'g2:4 d3:4 g3:4 d3:4 | d2:4 a2:4 d3:4 a2:4 | c3:4 g3:4 c3:4 g2:4 | g2:4 d3:4 g2:8 | c3:4 g3:4 c3:4 g3:4 | d3:4 a3:4 d3:4 a2:4 | d3:4 a2:4 d3:4 f#2:4 | g2:8 d2:4 g2:4',
      drum: 'k:4 h:2 h:2 s:4 h:4 | k:4 h:2 h:2 s:4 h:2 h:2',
    },
  },
  // chapter 6, the Sunken Archive and the Black Gull wreck: drowned and eerie
  archive: {
    bpm: 70,
    loop: true,
    parts: {
      lead: 'e5:4 .:2 b4:2 g5:4 f#5:4 | e5:8 d#5:8 | c5:4 .:2 g4:2 e5:4 d5:4 | b4:12 .:4 | e5:4 g5:4 b5:4 a5:4 | g5:4 f#5:4 e5:8 | c5:4 b4:4 a4:4 d#5:4 | e5:12 .:4',
      harm: 'g4:16 | f#4:16 | e4:16 | d#4:16 | g4:16 | c5:8 b4:8 | a4:8 f#4:8 | g4:12 .:4',
      bass: 'e2:16 | b2:16 | a2:16 | b2:16 | e2:16 | c3:16 | a2:8 b2:8 | e2:12 .:4',
      drum: 'k:8 .:8 | .:8 k:4 .:4',
    },
  },
  // chapter 7, Cullet: glass trees ringing in the wind
  cullet: {
    bpm: 100,
    loop: true,
    parts: {
      lead: 'e5:2 g5:2 b5:4 a5:2 g5:2 e5:4 | f#5:2 a5:2 d6:4 b5:8 | c6:4 b5:2 a5:2 g5:4 e5:4 | f#5:4 d5:4 e5:8 | e5:2 g5:2 b5:4 e6:4 d6:4 | c6:4 a5:4 b5:4 g5:4 | a5:4 g5:2 f#5:2 e5:4 d#5:4 | e5:12 .:4',
      harm: 'g4:16 | a4:8 g4:8 | e4:16 | a4:8 g4:8 | g4:16 | e4:8 d4:8 | c5:8 b4:8 | g4:12 .:4',
      bass: 'e2:4 b2:4 e3:4 b2:4 | d3:4 a2:4 g2:4 d3:4 | c3:4 g3:4 c3:4 g2:4 | d3:4 a2:4 e2:4 b2:4 | e2:4 b2:4 e3:4 b2:4 | a2:4 e3:4 g2:4 d3:4 | a2:4 e3:4 b2:4 f#2:4 | e2:8 b2:4 e2:4',
      drum: 'k:4 h:2 h:2 h:4 h:4 | k:4 h:4 h:2 h:2 h:4',
    },
  },
  // chapter 7, the Mirror Caverns, the crater: the tune and its reflection
  mirrors: {
    bpm: 88,
    loop: true,
    parts: {
      lead: 'a4:2 c5:2 e5:2 g5:2 g5:2 e5:2 c5:2 a4:2 | g#4:2 b4:2 e5:2 g#5:2 g#5:2 e5:2 b4:2 g#4:2 | f4:2 a4:2 c5:2 e5:2 e5:2 c5:2 a4:2 f4:2 | e4:4 b4:4 e5:8 | d5:2 f5:2 a5:2 c6:2 c6:2 a5:2 f5:2 d5:2 | c5:2 e5:2 g5:2 b5:2 b5:2 g5:2 e5:2 c5:2 | b4:4 d5:4 f5:4 e5:4 | a4:12 .:4',
      harm: 'e4:16 | e4:16 | c4:16 | g#4:16 | f4:16 | e4:16 | g#4:16 | e4:12 .:4',
      bass: 'a2:8 e3:8 | e2:8 b2:8 | f2:8 c3:8 | e2:8 e3:8 | d3:8 a2:8 | c3:8 g2:8 | b2:8 e2:8 | a2:12 .:4',
      drum: 'h:8 h:8 | h:8 k:4 h:4',
    },
  },
  // chapter 7, the Dawnforge: slow hammers and a rising line
  dawnforge: {
    bpm: 108,
    loop: true,
    parts: {
      lead: 'd5:4 a4:4 d5:4 f5:4 | e5:6 f5:2 g5:8 | a5:4 g5:4 f5:4 d5:4 | e5:12 .:4 | f5:4 c5:4 f5:4 a5:4 | g5:6 a5:2 bb5:8 | a5:4 f5:4 e5:4 c#5:4 | d5:12 .:4',
      harm: 'f4:16 | c5:8 bb4:8 | a4:8 bb4:8 | a4:16 | a4:16 | d5:16 | d5:8 a4:8 | f4:12 .:4',
      bass: 'd2:4 d3:4 d2:4 d3:4 | c2:4 c3:4 g2:4 g3:4 | f2:4 f3:4 bb2:4 bb3:4 | a2:4 a3:4 a2:4 e3:4 | f2:4 f3:4 f2:4 f3:4 | g2:4 g3:4 g2:4 d3:4 | bb2:4 bb3:4 a2:4 a3:4 | d2:4 d3:4 d2:8',
      drum: 'k:4 s:4 k:4 s:4 | k:4 s:4 k:2 k:2 s:4',
    },
  },
  // chapter 7, the Glasswyrm
  forgewyrm: {
    bpm: 156,
    loop: true,
    parts: {
      lead: 'd5:2 f5:2 a5:4 g#5:2 a5:2 d5:4 | e5:2 g5:2 bb5:4 a5:4 g5:4 | f5:2 a5:2 d6:4 c6:2 bb5:2 a5:4 | g#5:8 a5:8 | bb5:4 a5:2 g5:2 f5:4 g5:4 | a5:4 g5:2 f5:2 e5:4 f5:4 | g5:2 f5:2 e5:2 d5:2 c#5:4 e5:4 | d5:12 .:4',
      harm: 'a4:16 | bb4:8 c#5:8 | a4:16 | b4:8 c#5:8 | d5:16 | c5:16 | bb4:8 a4:8 | f4:12 .:4',
      bass: 'd2:2 d3:2 d2:2 d3:2 d2:2 d3:2 d2:2 d3:2 | g2:2 g3:2 g2:2 g3:2 a2:2 a3:2 a2:2 a3:2 | d2:2 d3:2 d2:2 d3:2 f2:2 f3:2 f2:2 f3:2 | e2:2 e3:2 e2:2 e3:2 a2:2 a3:2 a2:2 a3:2 | bb2:2 bb3:2 bb2:2 bb3:2 g2:2 g3:2 g2:2 g3:2 | f2:2 f3:2 f2:2 f3:2 a2:2 a3:2 a2:2 a3:2 | g2:2 g3:2 g2:2 g3:2 a2:2 a3:2 a2:2 a3:2 | d2:2 d3:2 d2:2 d3:2 d2:4 .:4',
      drum: 'k:2 h:2 s:2 h:2 k:2 k:2 s:2 h:2 | k:2 k:2 s:2 h:2 k:2 h:2 s:2 s:2',
    },
  },
  // chapter 8: the Vesper Vale, Vesperholt, the nursery, the crypts
  ...SONGS8,
  ...SONGS9,
  ...SONGS10,
  ...SONGS11,
  // Lanternrest, the lamplighters' refuge: warm, a little sad
  lanterns: {
    bpm: 92,
    loop: true,
    parts: {
      lead: 'c5:4 f5:4 a5:4 g5:4 | f5:6 e5:2 d5:4 c5:4 | bb4:4 d5:4 f5:4 e5:4 | c5:12 .:4 | a4:4 c5:4 f5:4 e5:4 | d5:4 f5:4 bb5:4 a5:4 | g5:4 e5:4 c5:4 e5:4 | f5:12 .:4',
      harm: 'a4:16 | a4:8 f4:8 | f4:16 | e4:12 .:4 | f4:16 | f4:16 | e4:8 g4:8 | a4:12 .:4',
      bass: 'f2:4 c3:4 a3:4 c3:4 | d3:4 a3:4 f3:4 a3:4 | bb2:4 f3:4 d3:4 f3:4 | c3:4 g3:4 c3:8 | f2:4 c3:4 a3:4 c3:4 | bb2:4 f3:4 d3:4 f3:4 | c3:4 g3:4 e3:4 g3:4 | f2:4 c3:4 f3:8',
      drum: 'k:4 h:4 h:4 h:4 | k:4 h:4 s:4 h:4',
    },
  },
  // Brindle under siege and Sable's Siegeworks: driving and tense
  siege: {
    bpm: 132,
    loop: true,
    parts: {
      lead: 'e5:2 e5:2 g5:2 e5:2 b5:4 a5:4 | g5:2 f#5:2 e5:2 d5:2 e5:8 | c5:2 c5:2 e5:2 c5:2 g5:4 f#5:4 | e5:2 d5:2 c5:2 d5:2 b4:8 | e5:2 e5:2 g5:2 b5:2 e6:4 d6:4 | c6:4 b5:4 a5:4 g5:4 | f#5:4 a5:4 d#5:4 f#5:4 | e5:12 .:4',
      harm: 'b4:16 | b4:16 | g4:16 | f#4:16 | b4:16 | a4:8 e4:8 | d#4:16 | b4:12 .:4',
      bass: 'e2:2 e2:2 e3:2 e2:2 e2:2 e2:2 e3:2 e2:2 | e2:2 e2:2 e3:2 e2:2 e2:2 e2:2 e3:2 e2:2 | c3:2 c3:2 c4:2 c3:2 c3:2 c3:2 c4:2 c3:2 | g2:2 g2:2 g3:2 g2:2 b2:2 b2:2 b3:2 b2:2 | e2:2 e2:2 e3:2 e2:2 e2:2 e2:2 e3:2 e2:2 | a2:2 a2:2 a3:2 a2:2 a2:2 a2:2 a3:2 a2:2 | b2:2 b2:2 b3:2 b2:2 b2:2 b2:2 b3:2 b2:2 | e2:2 e2:2 e3:2 e2:2 e2:4 .:4',
      drum: 'k:2 h:2 s:2 h:2 k:2 k:2 s:2 h:2 | k:2 h:2 s:2 h:2 k:2 k:2 s:2 s:2',
    },
  },
  battle: {
    bpm: 164,
    loop: true,
    parts: {
      lead: 'e5:2 .:2 e5:2 g5:2 b5:4 a5:2 g5:2 | f#5:2 g5:2 a5:4 f#5:4 d5:4 | e5:2 .:2 e5:2 g5:2 c6:4 b5:2 a5:2 | b5:8 f#5:4 d#5:4 | e5:4 b4:2 e5:2 g5:4 e5:4 | a5:4 g5:2 f#5:2 e5:4 d5:4 | c5:4 e5:2 g5:2 c6:4 b5:2 a5:2 | b5:12 d#5:4',
      harm: 'b4:4 g4:4 b4:4 g4:4 | a4:4 f#4:4 a4:4 f#4:4 | c5:4 g4:4 c5:4 g4:4 | d#5:4 b4:4 f#4:4 b4:4 | g4:4 e4:4 g4:4 e4:4 | c5:4 a4:4 b4:4 a4:4 | e4:4 g4:4 e5:4 c5:4 | f#4:4 b4:4 d#5:4 f#5:4',
      bass: 'e2:2 e3:2 e2:2 e3:2 e2:2 e3:2 e2:2 e3:2 | d2:2 d3:2 d2:2 d3:2 d2:2 d3:2 d2:2 d3:2 | c2:2 c3:2 c2:2 c3:2 c2:2 c3:2 c2:2 c3:2 | b1:2 b2:2 b1:2 b2:2 b1:2 b2:2 b1:2 b2:2 | e2:2 e3:2 e2:2 e3:2 e2:2 e3:2 e2:2 e3:2 | a1:2 a2:2 a1:2 a2:2 b1:2 b2:2 b1:2 b2:2 | c2:2 c3:2 c2:2 c3:2 c2:2 c3:2 c2:2 c3:2 | b1:2 b2:2 b1:2 b2:2 b1:2 b2:2 b1:2 b2:2',
      drum: 'k:2 h:2 s:2 h:2 k:2 k:2 s:2 h:2 | k:2 h:2 s:2 h:2 k:2 k:2 s:2 s:2',
    },
  },
  boss: {
    bpm: 150,
    loop: true,
    parts: {
      lead: 'c5:2 c5:2 eb5:2 c5:2 g5:4 f#5:4 | g5:2 ab5:2 g5:2 f5:2 eb5:4 d5:4 | c5:2 c5:2 eb5:2 c5:2 bb5:4 ab5:4 | g5:16 | ab5:4 g5:4 f5:4 eb5:4 | f5:4 eb5:4 d5:4 c5:4 | b4:4 c5:4 d5:4 eb5:4 | d5:8 g4:8',
      harm: 'g4:4 eb4:4 g4:4 eb4:4 | eb4:4 c4:4 b3:4 d4:4 | g4:4 eb4:4 g4:4 f4:4 | d4:4 b3:4 g4:4 b3:4 | eb4:4 c4:4 eb4:4 c4:4 | c4:4 ab3:4 c4:4 ab3:4 | d4:4 g3:4 b3:4 d4:4 | b3:8 d4:8',
      bass: 'c2:2 c3:2 c2:2 c3:2 c2:2 c3:2 c2:2 c3:2 | c2:2 c3:2 c2:2 c3:2 g1:2 g2:2 g1:2 g2:2 | c2:2 c3:2 c2:2 c3:2 c2:2 c3:2 c2:2 c3:2 | g1:2 g2:2 g1:2 g2:2 g1:2 g2:2 g1:2 g2:2 | ab1:2 ab2:2 ab1:2 ab2:2 ab1:2 ab2:2 ab1:2 ab2:2 | f1:2 f2:2 f1:2 f2:2 f1:2 f2:2 f1:2 f2:2 | g1:2 g2:2 g1:2 g2:2 g1:2 g2:2 g1:2 g2:2 | g1:2 g2:2 g1:2 g2:2 g1:2 g2:2 g1:2 g2:2',
      drum: 'k:2 k:2 s:2 h:2 k:2 k:2 s:2 h:2 | k:2 k:2 s:2 h:2 k:2 s:2 s:2 s:2',
    },
  },
  victory: {
    bpm: 140,
    loop: true,
    intro: {
      lead: 'c5:2 e5:2 g5:2 c6:6 a5:2 b5:2 c6:8 .:8',
      harm: 'e4:2 g4:2 c5:2 e5:6 f5:2 g5:2 e5:8 .:8',
      bass: 'c3:2 c3:2 c3:2 c3:6 f2:2 g2:2 c3:8 .:8',
    },
    parts: {
      lead: 'e5:2 g5:2 e5:2 c5:2 d5:4 g4:4 | f5:2 a5:2 f5:2 d5:2 e5:4 c5:4 | e5:2 g5:2 e5:2 c5:2 d5:2 e5:2 f5:2 d5:2 | c5:8 g4:8',
      bass: 'c3:4 g2:4 g2:4 b2:4 | f2:4 a2:4 c3:4 g2:4 | c3:4 g2:4 g2:4 b2:4 | c3:8 g2:8',
      drum: 'k:4 h:4 s:4 h:4',
    },
  },
  gameover: {
    bpm: 70,
    loop: false,
    parts: {
      lead: 'a4:4 g4:4 f4:4 e4:4 | d4:4 f4:4 e4:8 | c4:4 d4:4 b3:4 g#3:4 | a3:16',
      bass: 'f2:16 | d2:8 e2:8 | a1:8 e2:8 | a1:16',
    },
  },
};

const NOTE: Record<string, number> = { c: 0, d: 2, e: 4, f: 5, g: 7, a: 9, b: 11 };
function freq(n: string): number {
  const m = /^([a-g])(#|b)?(\d)$/.exec(n);
  if (!m) return 0;
  let semi = NOTE[m[1]] + (m[2] === '#' ? 1 : m[2] === 'b' ? -1 : 0);
  semi += (Number(m[3]) + 1) * 12;
  return 440 * Math.pow(2, (semi - 69) / 12);
}

interface Ev {
  at: number;
  len: number;
  note: string;
}
function parse(s: string | undefined): { evs: Ev[]; steps: number } {
  const evs: Ev[] = [];
  let at = 0;
  if (!s) return { evs, steps: 0 };
  for (const tok of s.split(/\s+/)) {
    if (!tok || tok === '|') continue;
    const [n, l] = tok.split(':');
    const len = Number(l ?? 1);
    if (n !== '.') evs.push({ at, len, note: n });
    at += len;
  }
  return { evs, steps: at };
}

let ctx: AudioContext | null = null;
let master: GainNode;
let musicBus: GainNode;
let sfxBus: GainNode;
let noise: AudioBuffer;
let musicOn = true;
let soundOn = true;
let musicVol = 1;
let soundVol = 1;

function ensure(): AudioContext | null {
  if (ctx) return ctx;
  const AC = window.AudioContext ?? (window as unknown as { webkitAudioContext?: typeof AudioContext }).webkitAudioContext;
  if (!AC) return null;
  ctx = new AC();
  master = ctx.createGain();
  master.gain.value = 0.6;
  master.connect(ctx.destination);
  musicBus = ctx.createGain();
  musicBus.gain.value = musicOn ? 0.5 * musicVol : 0;
  musicBus.connect(master);
  sfxBus = ctx.createGain();
  sfxBus.gain.value = soundOn ? 0.7 * soundVol : 0;
  sfxBus.connect(master);
  noise = ctx.createBuffer(1, ctx.sampleRate * 0.5, ctx.sampleRate);
  const d = noise.getChannelData(0);
  for (let i = 0; i < d.length; i++) d[i] = Math.random() * 2 - 1;
  return ctx;
}

/** Call from a user gesture (browsers start audio suspended). */
export function unlockAudio() {
  const c = ensure();
  if (c && c.state === 'suspended') rouse();
}

/** The audio clock runs only while the app is in front and there is something to hear. */
function rouse() {
  if (!ctx) return;
  // no check of ctx.state: a suspend from a moment ago may not have finished yet
  if (document.hidden || !(musicOn || soundOn)) void ctx.suspend().catch(() => {});
  else void ctx.resume().catch(() => {});
}

/**
 * Silence while the app is minimised, behind another app or on a locked screen: browsers keep WebAudio
 * (and the sequencer's timer) running in the background. Suspending freezes the audio clock, so the song
 * carries on from the same note afterwards.
 */
export function pauseAudioWhenHidden() {
  document.addEventListener('visibilitychange', rouse);
  // if the browser wants a touch before it resumes, any touch on any screen will do
  document.addEventListener('pointerup', () => ctx && unlockAudio(), true);
  document.addEventListener('keydown', () => ctx && unlockAudio(), true);
}

let pulse25: PeriodicWave | null = null;
function pulseWave(c: AudioContext) {
  if (pulse25) return pulse25;
  const n = 32;
  const re = new Float32Array(n);
  const im = new Float32Array(n);
  for (let k = 1; k < n; k++) im[k] = (2 / (k * Math.PI)) * Math.sin(k * Math.PI * 0.25);
  pulse25 = c.createPeriodicWave(re, im);
  return pulse25;
}

function tone(bus: GainNode, type: OscillatorType | 'pulse', f: number, t: number, dur: number, vol: number, slideTo?: number) {
  const c = ctx!;
  const o = c.createOscillator();
  if (type === 'pulse') o.setPeriodicWave(pulseWave(c));
  else o.type = type;
  o.frequency.setValueAtTime(f, t);
  if (slideTo) o.frequency.exponentialRampToValueAtTime(Math.max(20, slideTo), t + dur);
  const g = c.createGain();
  g.gain.setValueAtTime(0, t);
  g.gain.linearRampToValueAtTime(vol, t + 0.008);
  g.gain.linearRampToValueAtTime(vol * 0.7, t + Math.min(0.08, dur * 0.5));
  g.gain.setValueAtTime(vol * 0.7, t + Math.max(0.01, dur - 0.03));
  g.gain.linearRampToValueAtTime(0, t + dur);
  o.connect(g).connect(bus);
  o.start(t);
  o.stop(t + dur + 0.02);
}

function hit(bus: GainNode, kind: string, t: number, vol = 1) {
  const c = ctx!;
  if (kind === 'k') {
    tone(bus, 'sine', 140, t, 0.12, 0.5 * vol, 40);
    return;
  }
  const src = c.createBufferSource();
  src.buffer = noise;
  const f = c.createBiquadFilter();
  f.type = kind === 'h' ? 'highpass' : 'bandpass';
  f.frequency.value = kind === 'h' ? 7000 : 1800;
  const g = c.createGain();
  const dur = kind === 'h' ? 0.04 : 0.12;
  g.gain.setValueAtTime((kind === 'h' ? 0.12 : 0.3) * vol, t);
  g.gain.exponentialRampToValueAtTime(0.001, t + dur);
  src.connect(f).connect(g).connect(bus);
  src.start(t);
  src.stop(t + dur);
}

// ------------------------------------------------------------- music sequencer

let current: string | null = null;
let timer: number | undefined;
let songGain: GainNode | null = null;

export function playMusic(name: string | null) {
  if (name === current) return;
  current = name;
  stopSequencer();
  if (musicOn) startSequencer();
}

/** Plays the song that belongs here from its start. */
function startSequencer() {
  const song = current ? SONGS[current] : undefined;
  const c = song && ensure();
  if (!c) return;
  const g = c.createGain();
  g.gain.value = 1;
  g.connect(musicBus);
  songGain = g;
  const stepDur = 60 / song.bpm / 4;
  const sections: { parts: Record<Chan, { evs: Ev[]; steps: number }>; steps: number; loop: boolean }[] = [];
  const build = (p: Partial<Record<Chan, string>>, loop: boolean) => {
    const parts = { lead: parse(p.lead), harm: parse(p.harm), bass: parse(p.bass), drum: parse(p.drum) };
    const steps = Math.max(parts.lead.steps, parts.harm.steps, parts.bass.steps, parts.drum.steps);
    sections.push({ parts, steps, loop });
  };
  if (song.intro) build(song.intro, false);
  build(song.parts, song.loop);

  let secIdx = 0;
  let secStart = c.currentTime + 0.08;
  let step = 0;
  const tick = () => {
    if (!ctx || songGain !== g) return;
    const ahead = ctx.currentTime + 0.25;
    while (secIdx < sections.length) {
      const sec = sections[secIdx];
      const t = secStart + step * stepDur;
      if (t > ahead) break;
      for (const ch of ['lead', 'harm', 'bass', 'drum'] as Chan[]) {
        const part = sec.parts[ch];
        if (!part.steps) continue;
        const local = step % part.steps;
        for (const e of part.evs) {
          if (e.at !== local) continue;
          const dur = e.len * stepDur;
          if (ch === 'drum') hit(g, e.note, t, 0.8);
          else if (ch === 'lead') tone(g, 'square', freq(e.note), t, dur * 0.92, 0.09);
          else if (ch === 'harm') tone(g, 'pulse', freq(e.note), t, dur * 0.9, 0.05);
          else tone(g, 'triangle', freq(e.note), t, dur * 0.95, 0.22);
        }
      }
      step++;
      if (step >= sec.steps) {
        if (sec.loop) {
          secStart += step * stepDur;
          step = 0;
        } else {
          secStart += step * stepDur;
          step = 0;
          secIdx++;
        }
      }
    }
  };
  tick();
  timer = window.setInterval(tick, 60);
}

function stopSequencer() {
  if (timer !== undefined) window.clearInterval(timer);
  timer = undefined;
  if (songGain && ctx) {
    const g = songGain;
    g.gain.setValueAtTime(g.gain.value, ctx.currentTime);
    g.gain.linearRampToValueAtTime(0, ctx.currentTime + 0.15);
    setTimeout(() => g.disconnect(), 400);
  }
  songGain = null;
}

export const currentMusic = () => current;

/** How loud music and sounds are, 0 to 1. Heard after the next `setMusicOn` and `setSoundOn`. */
export function setVolumes(music: number, sound: number) {
  musicVol = music;
  soundVol = sound;
}
export function setMusicOn(on: boolean) {
  // music that is off isn't worked out either
  if (on !== musicOn) {
    musicOn = on;
    if (on) startSequencer();
    else stopSequencer();
    rouse();
  }
  if (ctx) musicBus.gain.value = on ? 0.5 * musicVol : 0;
}
export function setSoundOn(on: boolean) {
  if (on !== soundOn) {
    soundOn = on;
    rouse();
  }
  if (ctx) sfxBus.gain.value = on ? 0.7 * soundVol : 0;
}

// ------------------------------------------------------------- sound effects

type Sfx = 'cursor' | 'confirm' | 'cancel' | 'hit' | 'crit' | 'miss' | 'fire' | 'ice' | 'bolt' | 'heal' | 'buff' | 'enemyHit' | 'ko' | 'chest' | 'door' | 'encounter' | 'levelup' | 'run' | 'buy' | 'dark' | 'holy' | 'step' | 'bump' | 'inn';

export function sfx(name: Sfx) {
  // hidden: the audio clock stands still, so effects would pile up and all sound at once on return
  if (!soundOn || document.hidden) return;
  const c = ensure();
  if (!c) return;
  const t = c.currentTime + 0.005;
  const b = sfxBus;
  switch (name) {
    case 'cursor':
      tone(b, 'square', 1320, t, 0.035, 0.06);
      break;
    case 'confirm':
      tone(b, 'square', 880, t, 0.05, 0.07);
      tone(b, 'square', 1320, t + 0.05, 0.07, 0.07);
      break;
    case 'cancel':
      tone(b, 'square', 660, t, 0.05, 0.07);
      tone(b, 'square', 440, t + 0.05, 0.07, 0.07);
      break;
    case 'bump':
      tone(b, 'square', 110, t, 0.06, 0.08);
      break;
    case 'hit':
      hit(b, 's', t, 1.4);
      tone(b, 'square', 220, t, 0.08, 0.08, 80);
      break;
    case 'crit':
      hit(b, 's', t, 1.8);
      tone(b, 'square', 880, t, 0.12, 0.1, 110);
      break;
    case 'enemyHit':
      hit(b, 'k', t, 1.2);
      hit(b, 's', t, 1);
      break;
    case 'miss':
      tone(b, 'sine', 900, t, 0.12, 0.08, 1800);
      break;
    case 'fire':
      for (let i = 0; i < 6; i++) hit(b, 's', t + i * 0.05, 1 - i * 0.12);
      tone(b, 'sawtooth', 300, t, 0.35, 0.05, 80);
      break;
    case 'ice':
      for (let i = 0; i < 6; i++) tone(b, 'triangle', 2000 + i * 300, t + i * 0.04, 0.06, 0.08);
      break;
    case 'bolt':
      hit(b, 'h', t, 3);
      tone(b, 'sawtooth', 1600, t, 0.2, 0.07, 60);
      hit(b, 's', t + 0.1, 1.5);
      break;
    case 'dark':
      tone(b, 'sawtooth', 200, t, 0.5, 0.07, 50);
      tone(b, 'square', 100, t, 0.5, 0.05, 40);
      break;
    case 'holy':
      for (let i = 0; i < 5; i++) tone(b, 'triangle', [1047, 1319, 1568, 2093, 2637][i], t + i * 0.05, 0.2, 0.06);
      break;
    case 'heal':
      for (let i = 0; i < 4; i++) tone(b, 'triangle', [784, 988, 1175, 1568][i], t + i * 0.07, 0.15, 0.08);
      break;
    case 'buff':
      tone(b, 'square', 440, t, 0.25, 0.05, 1760);
      break;
    case 'ko':
      tone(b, 'square', 400, t, 0.35, 0.08, 60);
      break;
    case 'chest':
      [523, 659, 784, 1047].forEach((f, i) => tone(b, 'square', f, t + i * 0.06, 0.1, 0.06));
      break;
    case 'door':
      hit(b, 'k', t, 0.8);
      tone(b, 'triangle', 180, t, 0.1, 0.15, 120);
      break;
    case 'encounter':
      for (let i = 0; i < 8; i++) tone(b, 'square', 200 + i * 120, t + i * 0.03, 0.04, 0.06);
      hit(b, 's', t + 0.25, 1.2);
      break;
    case 'levelup':
      [523, 659, 784, 1047, 784, 1047, 1319].forEach((f, i) => tone(b, 'square', f, t + i * 0.08, 0.12, 0.07));
      break;
    case 'run':
      for (let i = 0; i < 5; i++) hit(b, 'h', t + i * 0.05, 1.5);
      break;
    case 'buy':
      tone(b, 'square', 1568, t, 0.05, 0.06);
      tone(b, 'square', 2093, t + 0.06, 0.12, 0.06);
      break;
    case 'inn':
      [392, 523, 659, 523, 784].forEach((f, i) => tone(b, 'triangle', f, t + i * 0.18, 0.3, 0.12));
      break;
    case 'step':
      hit(b, 'h', t, 0.5);
      break;
  }
}
