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
  // Port Wyn, waiting for its morning: a sailor's waltz that keeps looking out of the window
  noonTown: {
    bpm: 104,
    loop: true,
    parts: {
      lead: 'g4:4 c5:4 e5:4 d5:4 | c5:6 b4:2 a4:8 | a4:4 d5:4 f5:4 e5:4 | d5:12 .:4 | e5:4 g5:4 f5:4 e5:4 | d5:6 c5:2 a4:8 | f4:4 a4:4 g4:4 b4:4 | c5:12 .:4',
      harm: 'e4:8 g4:8 | e4:8 c4:8 | f4:8 a4:8 | g4:8 b3:8 | c5:8 g4:8 | f4:8 f4:8 | d4:8 d4:8 | e4:12 .:4',
      bass: 'c3:4 g3:4 c3:4 g2:4 | a2:4 e3:4 a2:4 e3:4 | d3:4 a3:4 d3:4 a2:4 | g2:4 d3:4 g2:4 b2:4 | c3:4 g3:4 e3:4 c3:4 | f2:4 c3:4 f2:4 a2:4 | d3:4 a2:4 g2:4 d3:4 | c3:8 g2:4 .:4',
    },
  },
  // the headland: wind, a long road, and a light that is the wrong colour
  noonWild: {
    bpm: 116,
    loop: true,
    parts: {
      lead: 'd5:6 e5:2 f5:4 a5:4 | g5:6 f5:2 e5:4 c5:4 | d5:6 e5:2 f5:4 d5:4 | e5:12 .:4 | f5:6 g5:2 a5:4 c6:4 | bb5:6 a5:2 g5:4 e5:4 | f5:4 e5:4 d5:4 c#5:4 | d5:12 .:4',
      harm: 'a4:16 | c5:8 g4:8 | a4:8 f4:8 | a4:8 c#5:8 | c5:16 | d5:8 bb4:8 | a4:8 g4:8 | f4:12 .:4',
      bass: 'd3:4 a2:4 d3:4 a2:4 | c3:4 g2:4 c3:4 g2:4 | bb2:4 f3:4 bb2:4 f3:4 | a2:4 e3:4 a2:4 c#3:4 | f2:4 c3:4 f2:4 c3:4 | g2:4 d3:4 g2:4 d3:4 | a2:4 e3:4 a2:4 e3:4 | d3:4 a2:4 d3:8',
      drum: 'k:4 h:4 s:4 h:2 h:2 | k:4 h:2 k:2 s:4 h:4',
    },
  },
  // the crossing: broad water, a hand on the wheel
  noonSea: {
    bpm: 132,
    loop: true,
    parts: {
      lead: 'c5:6 d5:2 e5:4 g5:4 | a5:6 g5:2 e5:8 | f5:4 e5:2 d5:2 c5:4 d5:4 | g4:12 .:4 | c5:6 d5:2 e5:4 g5:4 | c6:6 b5:2 a5:4 g5:4 | f5:4 a5:4 g5:4 d5:4 | c5:12 .:4',
      harm: 'e4:8 g4:8 | c5:8 a4:8 | a4:8 f4:8 | d4:8 b3:8 | e4:8 g4:8 | e5:8 c5:8 | a4:8 b4:8 | g4:12 .:4',
      bass: 'c3:4 g2:4 c3:4 g2:4 | a2:4 e3:4 a2:4 e3:4 | f2:4 c3:4 f2:4 a2:4 | g2:4 d3:4 g2:4 b2:4 | c3:4 g2:4 c3:4 e3:4 | a2:4 e3:4 f2:4 c3:4 | f2:4 a2:4 g2:4 b2:4 | c3:4 g2:4 c3:8',
      drum: 'k:4 h:4 s:4 h:4 | k:4 h:2 h:2 s:4 h:2 h:2',
    },
  },
  // Halfway: one tune, answered from the other side of the street in the minor
  noonHalf: {
    bpm: 96,
    loop: true,
    parts: {
      lead: 'e5:4 g5:4 c6:4 b5:4 | a5:4 g5:4 e5:8 | d5:4 f5:4 a5:4 g5:4 | e5:12 .:4 | e5:4 g5:4 c6:4 bb5:4 | ab5:4 g5:4 eb5:8 | d5:4 f5:4 ab5:4 g5:4 | c5:12 .:4',
      harm: 'c4:8 e4:8 | c4:8 c4:8 | f4:8 b3:8 | c4:16 | c4:8 eb4:8 | c4:8 c4:8 | f4:8 b3:8 | eb4:16',
      bass: 'c3:4 g3:4 e3:4 g3:4 | f2:4 c3:4 c3:4 g2:4 | d3:4 a2:4 g2:4 d3:4 | c3:4 g2:4 c3:8 | c3:4 g3:4 eb3:4 g3:4 | f2:4 c3:4 c3:4 g2:4 | d3:4 ab2:4 g2:4 d3:4 | c3:4 g2:4 c3:8',
    },
  },
  // the Old Harbour: small, in the shade, and glad of it
  noonHome: {
    bpm: 88,
    loop: true,
    parts: {
      lead: 'a4:4 c5:4 f5:6 e5:2 | d5:4 c5:4 a4:8 | bb4:4 d5:4 g5:6 f5:2 | e5:12 .:4 | a4:4 c5:4 f5:6 g5:2 | a5:4 f5:4 d5:8 | g4:4 bb4:4 e5:4 d5:4 | f5:12 .:4',
      harm: 'f4:16 | f4:8 c4:8 | g4:16 | g4:8 bb4:8 | f4:16 | d5:8 a4:8 | d4:8 bb4:8 | a4:12 .:4',
      bass: 'f2:4 c3:4 a2:4 c3:4 | d3:4 a2:4 f2:4 a2:4 | g2:4 d3:4 bb2:4 d3:4 | c3:4 g2:4 c3:4 e3:4 | f2:4 c3:4 a2:4 c3:4 | d3:4 a2:4 bb2:4 f3:4 | g2:4 d3:4 c3:4 g2:4 | f2:4 c3:4 f2:8',
    },
  },
  // Solenne: a march so polished it has stopped going anywhere
  noonGold: {
    bpm: 108,
    loop: true,
    parts: {
      lead: 'd5:4 f#5:4 a5:6 g5:2 | f#5:4 e5:4 d5:8 | e5:4 g5:4 b5:6 a5:2 | a5:12 .:4 | d6:4 c#6:4 b5:4 a5:4 | g5:4 f#5:4 e5:8 | g5:4 f#5:4 e5:4 c#5:4 | d5:12 .:4',
      harm: 'f#4:8 a4:8 | a4:8 f#4:8 | g4:8 b4:8 | c#5:8 a4:8 | f#5:8 d5:8 | b4:8 g4:8 | b4:8 g4:8 | f#4:12 .:4',
      bass: 'd3:4 a2:4 d3:4 a2:4 | d3:4 a2:4 b2:4 f#2:4 | e3:4 b2:4 e3:4 b2:4 | a2:4 e3:4 a2:4 c#3:4 | b2:4 f#3:4 b2:4 d3:4 | e3:4 b2:4 g2:4 b2:4 | a2:4 e3:4 a2:4 e3:4 | d3:4 a2:4 d3:8',
      drum: 'k:4 h:4 s:4 h:4 | k:4 h:4 s:4 s:2 s:2',
    },
  },
  // the Tall Orchard: a waltz for something that won't stop growing, in four so it can lean
  noonOrchard: {
    bpm: 92,
    loop: true,
    parts: {
      lead: 'c5:4 e5:2 g5:2 a5:8 | g5:4 e5:4 d5:8 | e5:4 g5:2 c6:2 b5:6 a5:2 | g5:12 .:4 | a5:4 c6:4 b5:4 g5:4 | a5:4 f5:4 e5:8 | d5:4 f5:4 e5:4 b4:4 | c5:12 .:4',
      harm: 'e4:8 f4:8 | e4:8 b4:8 | c5:8 d5:8 | e4:8 b4:8 | f4:8 g4:8 | c5:8 a4:8 | a4:8 g4:8 | e4:12 .:4',
      bass: 'c3:4 g2:4 f2:4 c3:4 | c3:4 g2:4 g2:4 d3:4 | a2:4 e3:4 g2:4 d3:4 | c3:4 g2:4 e2:4 g2:4 | f2:4 c3:4 g2:4 d3:4 | f2:4 c3:4 a2:4 e3:4 | d3:4 a2:4 g2:4 d3:4 | c3:4 g2:4 c3:8',
    },
  },
  // the Long Avenue: a parade with nobody left in it
  noonAvenue: {
    bpm: 72,
    loop: true,
    parts: {
      lead: 'g4:4 c5:4 e5:8 | d5:6 c5:2 g4:8 | a4:4 d5:4 f5:8 | e5:12 .:4 | e5:4 f5:4 g5:8 | a5:6 g5:2 e5:8 | f5:4 d5:4 b4:4 d5:4 | c5:12 .:4',
      harm: 'e4:16 | e4:16 | f4:16 | g4:8 b4:8 | c5:16 | c5:8 a4:8 | a4:8 g4:8 | g4:12 .:4',
      bass: 'c3:8 g2:8 | e2:8 c3:8 | d3:8 a2:8 | c3:8 g2:8 | a2:8 e3:8 | f2:8 c3:8 | d3:8 g2:8 | c3:12 .:4',
    },
  },
  // Below Stairs: a lullaby somebody is humming over the washing up
  noonStairs: {
    bpm: 96,
    loop: true,
    parts: {
      lead: 'c5:6 d5:2 c5:8 | a4:8 f4:8 | g4:6 a4:2 g4:8 | e4:16 | f4:6 g4:2 a4:8 | c5:8 a4:8 | g4:4 e4:4 g4:8 | f4:16',
      harm: 'a4:16 | f4:16 | e4:16 | c4:16 | c4:16 | f4:16 | e4:16 | c4:16',
      bass: 'f2:4 c3:4 a2:8 | d3:4 a2:4 f2:8 | c3:4 g2:4 e2:8 | a2:4 e3:4 c3:8 | f2:4 c3:4 a2:8 | d3:4 a2:4 f2:8 | c3:4 g2:4 c3:8 | f2:16',
    },
  },
  // the Green Maze: the same turning, twice, and then not
  noonMaze: {
    bpm: 112,
    loop: true,
    parts: {
      lead: 'd5:2 e5:2 f5:2 e5:2 d5:4 a4:4 | d5:2 e5:2 f5:2 e5:2 d5:4 b4:4 | c5:2 d5:2 e5:2 d5:2 c5:4 g4:4 | a4:4 c#5:4 e5:4 .:4 | f5:2 e5:2 d5:2 e5:2 f5:4 a5:4 | g5:2 f5:2 e5:2 f5:2 g5:4 c5:4 | a#4:4 d5:4 g5:4 f5:4 | e5:4 c#5:4 a4:4 .:4',
      harm: 'a4:16 | g4:16 | e4:16 | e4:16 | a4:16 | e4:16 | g4:16 | e4:12 .:4',
      bass: 'd3:4 a2:4 f2:4 a2:4 | b2:4 g2:4 d2:4 g2:4 | c3:4 g2:4 e2:4 g2:4 | a2:4 e2:4 a2:8 | d3:4 a2:4 f2:4 a2:4 | c3:4 g2:4 e2:4 g2:4 | g2:4 a#2:4 d3:4 g2:4 | a2:4 e2:4 a2:8',
      drum: '.:4 h:4 .:4 h:4 | .:4 h:4 k:4 h:4',
    },
  },
  // the house at night: Below Stairs' lullaby, with the steps between its notes missing
  noonDream: {
    bpm: 66,
    loop: true,
    parts: {
      lead: 'c5:6 .:2 c5:8 | g#4:8 .:8 | g4:6 .:2 g4:8 | d#4:16 | f4:6 .:2 g#4:8 | b4:8 .:8 | c5:4 .:4 f#4:8 | g4:16',
      harm: 'd#4:16 | c4:16 | d#4:16 | b3:16 | c4:16 | d4:16 | d#4:8 c4:8 | b3:16',
      bass: 'c2:16 | f2:16 | c2:16 | g2:16 | f2:16 | g2:16 | g#2:8 d2:8 | g2:16',
    },
  },
  // the Undershade: the orchard's waltz heard through a floor, falling where it used to rise
  // the back of the world: a shore with no tide, and a long way to the next light
  noonCoast: {
    bpm: 84,
    loop: true,
    parts: {
      lead: 'd5:6 a4:2 f4:8 | g4:4 a4:4 c5:8 | a4:12 .:4 | .:8 a4:4 c5:4 | d5:6 e5:2 f5:8 | e5:4 c5:4 a4:8 | g4:4 a4:4 f4:8 | d4:12 .:4',
      harm: 'a3:16 | c4:16 | f4:8 e4:8 | c4:16 | f4:8 a4:8 | g4:8 e4:8 | d4:8 c4:8 | a3:16',
      bass: 'd2:8 a2:8 | c2:8 g2:8 | f2:8 c3:8 | a2:16 | a#2:8 f2:8 | c3:8 a2:8 | g2:8 a2:8 | d2:16',
      drum: '.:12 h:4 | .:16',
    },
  },
  // Owlight's own tune, for singing the sun up
  noonOwlight: {
    bpm: 116,
    loop: true,
    parts: {
      lead: 'g4:4 c5:4 c5:4 d5:4 | e5:6 d5:2 c5:8 | f5:4 e5:4 d5:4 c5:4 | d5:12 .:4 | g4:4 c5:4 c5:4 d5:4 | e5:4 g5:4 a5:8 | g5:4 e5:4 d5:4 e5:4 | c5:12 .:4',
      harm: 'e4:8 e4:8 | g4:8 e4:8 | a4:8 f4:8 | g4:8 b4:4 .:4 | e4:8 g4:8 | g4:8 c5:8 | b4:8 g4:8 | e4:12 .:4',
      bass: 'c3:8 g2:8 | c3:8 a2:8 | f2:8 d3:8 | g2:8 b2:8 | c3:8 b2:8 | a2:8 f2:8 | g2:8 g2:8 | c3:8 c2:8',
    },
  },
  // the Drowned Stair: bells under water
  noonTidal: {
    bpm: 72,
    loop: true,
    parts: {
      lead: 'd5:8 .:4 a4:4 | f5:8 .:8 | e5:8 .:4 a4:4 | c5:8 .:8 | a#4:8 .:4 d5:4 | g5:8 f5:8 | e5:8 c#5:8 | d5:12 .:4',
      harm: 'f4:16 | a4:16 | e4:16 | g4:16 | f4:16 | a#4:16 | a4:8 g4:8 | f4:16',
      bass: 'd2:12 d3:4 | d2:16 | a2:12 a2:4 | c3:16 | g2:12 g2:4 | g2:8 a#2:8 | a2:16 | d2:12 .:4',
      drum: '.:8 h:2 .:6 | .:16',
    },
  },
  // aboard the Moon: a waltz that has been wound a little too seldom
  noonMoon: {
    bpm: 88,
    loop: true,
    parts: {
      lead: 'e5:4 b4:4 g#4:8 | a4:4 b4:4 c#5:8 | b4:4 g#4:4 e4:8 | f#4:16 | g#4:4 b4:4 e5:8 | f#5:4 e5:4 c#5:8 | b4:4 c#5:4 a4:4 f#4:4 | e4:12 .:4',
      harm: 'g#4:8 e4:8 | e4:8 a4:8 | e4:16 | d#4:8 b3:8 | e4:16 | a4:8 e4:8 | f#4:8 d#4:8 | b3:16',
      bass: 'e2:4 b2:4 e3:8 | a2:4 e3:4 a3:8 | e2:4 b2:4 g#2:8 | b2:4 f#3:4 b2:8 | c#3:4 g#2:4 c#3:8 | f#2:4 c#3:4 a2:8 | b2:4 f#2:4 b2:8 | e2:12 .:4',
    },
  },
  noonUnder: {
    bpm: 76,
    loop: true,
    parts: {
      lead: 'a5:6 g5:2 e5:8 | f5:4 e5:4 c5:8 | d5:6 c5:2 a4:4 c5:4 | b4:12 .:4 | c6:6 b5:2 g5:8 | a5:4 e5:4 f5:4 d5:4 | e5:4 c5:4 b4:4 g#4:4 | a4:12 .:4',
      harm: 'c5:16 | a4:16 | f4:16 | g#4:8 e4:8 | e5:16 | c5:8 a4:8 | a4:8 e4:8 | e4:12 .:4',
      bass: 'a2:8 e3:8 | f2:8 c3:8 | d3:8 a2:8 | e2:8 b2:8 | c3:8 g2:8 | f2:8 d3:8 | c3:8 e2:8 | a2:12 .:4',
    },
  },
  // Ennelos: Solenne's march, turned round and let off its lead
  noonEnnelos: {
    bpm: 90,
    loop: true,
    parts: {
      lead: 'b4:4 g4:4 e4:6 f#4:2 | g4:4 a4:4 b4:8 | a4:4 f#4:4 d4:6 e4:2 | e4:12 .:4 | g4:4 a4:4 b4:4 d5:4 | e5:4 d5:4 b4:8 | c5:4 b4:4 a4:4 f#4:4 | e4:12 .:4',
      harm: 'e4:16 | b3:8 g4:8 | f#4:16 | b3:16 | e4:8 g4:8 | g4:8 g4:8 | e4:8 d#4:8 | b3:12 .:4',
      bass: 'e2:4 b2:4 g2:4 b2:4 | e3:4 b2:4 g2:4 b2:4 | d3:4 a2:4 f#2:4 a2:4 | e2:4 b2:4 e2:8 | c3:4 g2:4 e3:4 g2:4 | c3:4 g2:4 e3:4 b2:4 | a2:4 c3:4 b2:4 f#2:4 | e2:4 b2:4 e2:8',
      drum: '.:4 h:4 .:4 h:4 | .:4 h:4 k:4 h:4',
    },
  },
  // the Nadir: one clock, going back the way it came
  noonNadir: {
    bpm: 104,
    loop: true,
    parts: {
      lead: '.:2 e4:2 .:2 g4:2 .:2 e4:2 .:2 e4:2 | .:4 d4:4 .:2 e4:2 .:2 f4:2 | e5:8 b4:4 g4:4 | f#4:12 .:4 | .:2 c5:2 .:2 e5:2 .:2 c5:2 .:2 c5:2 | .:4 b4:4 .:2 c5:2 .:2 d5:2 | d#5:4 b4:4 c5:4 a4:4 | e4:12 .:4',
      harm: 'b3:16 | a3:16 | b3:16 | d#4:16 | a4:16 | g4:16 | f#4:8 e4:8 | g3:12 .:4',
      bass: 'e2:8 b2:4 e2:4 | f2:8 c3:4 f2:4 | e2:8 g2:4 b2:4 | b2:8 f#2:8 | a2:8 e3:4 a2:4 | g2:8 d3:4 g2:4 | b2:8 c3:4 a2:4 | e2:12 .:4',
      drum: '.:4 h:4 .:4 h:4 | s:4 h:4 h:4 h:4',
    },
  },
  // the Glass Flats: very wide, very bright, and nobody in it
  noonGlass: {
    bpm: 84,
    loop: true,
    parts: {
      lead: 'b4:6 e5:2 f#5:8 | g5:4 f#5:4 e5:4 b4:4 | a4:6 d5:2 e5:8 | f#5:12 .:4 | b5:6 a5:2 g5:4 f#5:4 | e5:4 g5:4 b4:8 | c5:4 e5:4 d5:4 f#4:4 | e4:12 .:4',
      harm: 'g4:16 | b4:8 g4:8 | f#4:16 | a4:8 d5:8 | e5:8 b4:8 | c5:8 g4:8 | e4:8 a4:8 | b3:12 .:4',
      bass: 'e2:8 b2:8 | e3:8 c3:8 | d3:8 a2:8 | d3:8 b2:8 | e3:8 e2:8 | c3:8 g2:8 | a2:8 b2:8 | e2:12 .:4',
      drum: 'h:8 .:8 | .:4 h:4 .:8',
    },
  },
  // Meridian House: one clock, and nothing else allowed
  noonTower: {
    bpm: 120,
    loop: true,
    parts: {
      lead: 'e5:2 .:2 e5:2 .:2 g5:2 .:2 e5:2 .:2 | f5:2 .:2 e5:2 .:2 d5:4 .:4 | e5:2 .:2 e5:2 .:2 b5:2 .:2 a5:2 .:2 | g5:4 f#5:4 e5:8 | c5:2 .:2 c5:2 .:2 e5:2 .:2 c5:2 .:2 | d5:2 .:2 c5:2 .:2 b4:4 .:4 | a4:4 c5:4 b4:4 d#5:4 | e5:12 .:4',
      harm: 'b4:16 | a4:16 | b4:16 | b4:16 | a4:16 | g4:16 | e4:8 f#4:8 | g4:12 .:4',
      bass: 'e2:4 b2:4 e2:4 b2:4 | f2:4 c3:4 f2:4 c3:4 | e2:4 b2:4 e2:4 b2:4 | e2:4 b2:4 e2:4 g2:4 | a2:4 e3:4 a2:4 e3:4 | g2:4 d3:4 g2:4 d3:4 | c3:4 a2:4 b2:4 b2:4 | e2:4 b2:4 e2:8',
      drum: 'h:4 h:4 h:4 h:4 | h:4 h:4 h:4 s:4',
    },
  },
  // the Becalmed: a shanty with the wind taken out
  noonStill: {
    bpm: 66,
    loop: true,
    parts: {
      lead: 'a4:8 c5:4 .:4 | e5:12 .:4 | d5:6 c5:2 b4:8 | a4:12 .:4 | f5:8 e5:4 .:4 | c5:12 .:4 | b4:6 a4:2 g#4:8 | a4:12 .:4',
      harm: 'e4:16 | a4:16 | f4:8 g#4:8 | e4:16 | a4:16 | e4:16 | e4:16 | c4:16',
      bass: 'a2:16 | a2:8 e3:8 | d3:8 e3:8 | a2:16 | f2:16 | a2:8 e2:8 | e2:16 | a2:12 .:4',
    },
  },
  // under and inside the lighthouse
  noonDeep: {
    bpm: 80,
    loop: true,
    parts: {
      lead: 'e5:4 .:4 b4:4 .:4 | c5:4 .:4 f#4:8 | g4:4 .:4 e5:4 .:4 | d#5:8 b4:8 | e5:4 .:4 g5:4 .:4 | f#5:4 e5:4 c5:8 | b4:4 .:4 a4:4 g4:4 | f#4:8 .:8',
      harm: 'g4:16 | e4:16 | b3:16 | f#4:16 | b4:16 | a4:16 | e4:16 | d#4:16',
      bass: 'e2:8 b2:8 | a2:8 e3:8 | e2:8 b2:8 | b2:8 f#2:8 | e2:8 e3:8 | c3:8 a2:8 | g2:8 a2:8 | b2:8 b2:4 .:4',
      drum: 'k:8 .:8 | .:8 h:4 .:4',
    },
  },
  // the top of the sky: a tune with a lot of room in it
  noonSky: {
    bpm: 88,
    loop: true,
    parts: {
      lead: 'g5:6 e5:2 d5:8 | c5:4 d5:4 e5:8 | a5:6 g5:2 e5:8 | d5:12 .:4 | g5:6 a5:2 b5:8 | c6:4 b5:4 g5:8 | a5:4 g5:4 e5:4 d5:4 | c5:12 .:4',
      harm: 'e5:16 | g4:16 | c5:16 | g4:8 b4:8 | d5:16 | e5:16 | f4:8 g4:8 | e4:16',
      bass: 'c3:8 g3:8 | a2:8 e3:8 | f2:8 c3:8 | g2:8 d3:8 | g2:8 d3:8 | c3:8 g3:8 | f2:8 g2:8 | c3:12 .:4',
    },
  },
  // Loft: a small band, all of whose instruments blew away from somewhere else
  noonLoft: {
    bpm: 112,
    loop: true,
    parts: {
      lead: 'f5:2 .:2 a5:2 .:2 c6:4 a5:4 | g5:2 a5:2 g5:2 e5:2 f5:8 | d5:2 .:2 f5:2 .:2 a#5:4 a5:4 | g5:4 e5:4 c5:8 | f5:2 .:2 a5:2 .:2 c6:4 d6:4 | c6:2 a#5:2 a5:2 g5:2 a5:8 | a#5:4 g5:4 e5:4 g5:4 | f5:8 .:8',
      harm: 'a4:8 f4:8 | a#4:8 a4:8 | f4:8 d4:8 | e4:16 | a4:8 f4:8 | g4:8 f4:8 | d4:8 c4:8 | a4:8 .:8',
      bass: 'f2:4 c3:4 f2:4 c3:4 | c3:4 g3:4 f2:4 c3:4 | a#2:4 f3:4 a#2:4 f3:4 | c3:4 g3:4 c3:8 | f2:4 c3:4 f2:4 c3:4 | c3:4 g3:4 f2:4 c3:4 | a#2:4 g2:4 c3:4 c3:4 | f2:8 .:8',
      drum: 'k:4 h:4 s:4 h:4',
    },
  },
  // the Hanging Gardens: up on one string, down on the other
  noonKites: {
    bpm: 126,
    loop: true,
    parts: {
      lead: 'e5:2 g5:2 b5:4 a5:2 g5:2 e5:4 | d5:2 f#5:2 a5:4 g5:8 | c5:2 e5:2 g5:4 f#5:2 e5:2 d5:4 | b4:4 d#5:4 e5:8 | g5:2 b5:2 d6:4 c6:2 b5:2 g5:4 | a5:2 c6:2 e6:4 d6:8 | b5:4 a5:4 g5:4 f#5:4 | e5:12 .:4',
      harm: 'b4:16 | a4:8 b4:8 | g4:8 a4:8 | f#4:8 g4:8 | d5:16 | e5:8 f#4:8 | g4:8 d#4:8 | g4:16',
      bass: 'e2:4 b2:4 e3:4 b2:4 | d3:4 a2:4 g2:4 d3:4 | c3:4 g2:4 d3:4 a2:4 | b2:4 f#2:4 e2:8 | g2:4 d3:4 g3:4 d3:4 | a2:4 e3:4 d3:4 a2:4 | e2:4 a2:4 b2:4 b2:4 | e2:8 b2:4 .:4',
      drum: 'k:4 h:2 h:2 s:4 h:4',
    },
  },
  // the palace: a very correct dance, by somebody who has only ever seen it from the ceiling
  noonCourt: {
    bpm: 100,
    loop: true,
    parts: {
      lead: 'd5:4 f#5:2 e5:2 d5:4 a5:4 | b5:2 a5:2 g5:2 f#5:2 e5:8 | c#5:4 e5:2 d5:2 c#5:4 g5:4 | f#5:2 g5:2 f#5:2 e5:2 d5:8 | a#5:4 a5:4 g5:4 f5:4 | e5:2 f5:2 g5:4 a5:8 | g5:4 f#5:4 e5:4 c#5:4 | d5:8 d5:4 .:4',
      harm: 'a4:8 f#4:8 | g4:8 c#5:8 | e4:8 a4:8 | d5:8 f#4:8 | d5:8 a#4:8 | c5:8 c#5:8 | b4:8 g4:8 | f#4:8 f#4:4 .:4',
      bass: 'd3:4 a2:4 d3:4 f#3:4 | g2:4 b2:4 a2:4 e3:4 | a2:4 e3:4 a2:4 c#3:4 | d3:4 a2:4 d3:8 | a#2:4 f3:4 a#2:4 d3:4 | c3:4 g3:4 a2:4 e3:4 | g2:4 g2:4 a2:4 a2:4 | d3:4 a2:4 d3:4 .:4',
    },
  },
  // the road he takes every day: gold, and in no hurry to arrive
  noonWay: {
    bpm: 84,
    loop: true,
    parts: {
      lead: 'a4:6 b4:2 c#5:8 | e5:6 d5:2 c#5:8 | b4:6 c#5:2 d5:4 f#5:4 | e5:12 .:4 | f#5:6 e5:2 d5:8 | c#5:6 b4:2 a4:8 | d5:4 c#5:4 b4:4 g#4:4 | a4:12 .:4',
      harm: 'e4:16 | a4:16 | f#4:16 | g#4:16 | a4:16 | e4:16 | f#4:8 e4:8 | c#4:16',
      bass: 'a2:8 e3:8 | c#3:8 a2:8 | b2:8 f#3:8 | e2:8 e3:8 | d3:8 a2:8 | a2:8 f#2:8 | b2:8 e2:8 | a2:12 .:4',
    },
  },
  // Dimpsey: a night shift that has been told to wait
  noonDimpsey: {
    bpm: 92,
    loop: true,
    parts: {
      lead: 'd5:3 f5:3 a5:2 g5:4 f5:4 | e5:3 g5:3 c5:2 e5:8 | f5:3 a5:3 d6:2 c6:4 a5:4 | g5:8 a5:4 .:4 | a#5:3 a5:3 g5:2 f5:4 d5:4 | e5:3 f5:3 g5:2 a5:8 | f5:4 e5:4 d5:4 c#5:4 | d5:12 .:4',
      harm: 'a4:16 | g4:16 | d5:8 a4:8 | c5:8 c#5:8 | d5:8 a#4:8 | c5:16 | a4:8 g4:8 | f4:16',
      bass: 'd2:4 a2:4 d3:4 a2:4 | c3:4 g2:4 c3:4 g2:4 | d3:4 a2:4 f2:4 c3:4 | c3:4 g2:4 a2:4 e3:4 | g2:4 d3:4 a#2:4 f2:4 | c3:4 g2:4 f2:4 c3:4 | d3:4 g2:4 a2:4 a2:4 | d2:8 a2:4 .:4',
      drum: 'k:6 h:2 s:6 h:2',
    },
  },
  // the Color Works: pipes and valves, all in step
  noonWorks: {
    bpm: 118,
    loop: true,
    parts: {
      lead: 'e5:2 .:2 e5:2 g5:2 f#5:4 d5:4 | e5:2 .:2 b4:2 d5:2 e5:8 | g5:2 .:2 g5:2 b5:2 a5:4 f#5:4 | g5:4 e5:4 b4:8 | c5:2 .:2 c5:2 e5:2 d5:4 b4:4 | a4:2 c5:2 e5:2 a5:2 g5:8 | f#5:4 g5:2 f#5:2 e5:4 d#5:4 | e5:8 .:8',
      harm: 'b4:8 a4:8 | g4:16 | d5:16 | b4:8 g4:8 | g4:8 g4:8 | e4:8 b4:8 | a4:8 f#4:8 | g4:8 .:8',
      bass: 'e2:2 e2:2 b2:2 e2:2 d3:2 d3:2 a2:2 d3:2 | e2:2 e2:2 b2:2 e2:2 g2:2 b2:2 e3:4 | g2:2 g2:2 d3:2 g2:2 d3:2 d3:2 a2:2 d3:2 | e2:2 e2:2 b2:2 e2:2 e3:8 | c3:2 c3:2 g2:2 c3:2 g2:2 g2:2 d3:2 g2:2 | a2:2 a2:2 e3:2 a2:2 e3:2 e3:2 b2:4 | b2:2 b2:2 f#2:2 b2:2 b2:2 b2:2 f#2:2 b2:2 | e2:4 b2:4 e2:4 .:4',
      drum: 'k:2 h:2 s:2 h:2 k:2 k:2 s:2 h:2',
    },
  },
  // walking him down: the tune of the road, with everybody in it
  noonWalk: {
    bpm: 72,
    loop: true,
    parts: {
      lead: 'c#5:6 d5:2 e5:8 | a5:6 g#5:2 e5:8 | f#5:6 e5:2 d5:4 f#5:4 | e5:12 .:4 | a5:6 b5:2 c#6:8 | b5:4 a5:4 f#5:8 | e5:4 d5:4 c#5:4 b4:4 | a4:12 .:4',
      harm: 'a4:8 c#5:8 | c#5:16 | a4:16 | g#4:8 b4:8 | e5:16 | d5:8 a4:8 | a4:8 g#4:8 | e4:16',
      bass: 'a2:4 e3:4 a3:4 e3:4 | f#2:4 c#3:4 f#3:4 c#3:4 | d3:4 a2:4 d3:4 a2:4 | e2:4 b2:4 e3:4 b2:4 | c#3:4 g#2:4 a2:4 e3:4 | b2:4 f#3:4 d3:4 a2:4 | e2:4 e3:4 e2:4 e3:4 | a2:8 e2:4 .:4',
    },
  },
  // the last mile, over the water
  noonMile: {
    bpm: 60,
    loop: true,
    parts: {
      lead: 'e5:8 d5:4 b4:4 | a4:12 .:4 | f#5:8 e5:4 d5:4 | c#5:12 .:4 | b4:8 d5:4 f#5:4 | e5:12 .:4',
      harm: 'g#4:16 | e4:16 | a4:16 | a4:16 | f#4:16 | g#4:8 b4:8',
      bass: 'e2:8 b2:8 | a2:8 e3:8 | d3:8 a2:8 | f#2:8 c#3:8 | b2:8 f#2:8 | e2:12 .:4',
    },
  },
  // the edge of the day: two people being polite
  noonEdge: {
    bpm: 76,
    loop: true,
    parts: {
      lead: 'f5:6 e5:2 c5:8 | d5:4 e5:4 f5:8 | a5:6 g5:2 e5:8 | f5:4 e5:4 d5:8 | a#4:6 d5:2 f5:8 | e5:6 c5:2 a4:8 | g4:4 a#4:4 d5:4 c5:4 | a4:12 .:4',
      harm: 'a4:16 | a#4:16 | c5:16 | a4:16 | f4:16 | g4:8 e4:8 | d4:8 e4:8 | f4:16',
      bass: 'f2:8 c3:8 | a#2:8 f3:8 | a2:8 c3:8 | d3:8 a2:8 | a#2:8 f2:8 | c3:8 a2:8 | g2:8 c3:8 | f2:12 .:4',
    },
  },
  // his house, with the lamps out: a music box in another room
  noonHouse: {
    bpm: 88,
    loop: true,
    parts: {
      lead: 'e5:2 .:2 g5:2 .:2 b5:4 .:4 | a#5:4 g5:4 e5:4 .:4 | c5:2 .:2 e5:2 .:2 g5:4 .:4 | f#5:8 .:8 | e5:2 .:2 g5:2 .:2 b5:4 .:4 | c6:4 b5:4 g5:4 .:4 | a5:4 f#5:4 d#5:4 b4:4 | e5:8 .:8',
      harm: 'e4:16 | c#4:16 | c4:16 | d#4:16 | g4:16 | e4:16 | f#4:16 | g4:8 .:8',
      bass: 'e2:8 .:8 | c#3:8 .:8 | c3:8 .:8 | b2:8 f#2:8 | e2:8 .:8 | a2:8 .:8 | b2:8 b2:8 | e2:8 .:8',
    },
  },
  // the last one: a lullaby, much too big
  noonLast: {
    bpm: 132,
    loop: true,
    parts: {
      lead: 'a4:6 c5:2 e5:8 | f5:4 e5:4 c5:8 | d5:6 f5:2 a5:8 | g#5:4 e5:4 b4:8 | a5:6 g5:2 e5:8 | f5:4 g5:4 a5:4 c6:4 | b5:6 a5:2 g#5:4 e5:4 | a5:12 .:4 | c6:8 b5:4 a5:4 | g5:8 e5:8 | f5:4 e5:4 d5:4 f5:4 | e5:12 .:4 | a4:4 c5:4 e5:4 a5:4 | f5:4 d5:4 a4:4 d5:4 | e5:4 g#5:4 b5:4 d6:4 | c6:4 b5:4 a5:8',
      harm: 'e4:16 | a4:16 | a4:16 | e4:16 | c5:16 | a4:8 f4:8 | e5:8 b4:8 | c5:16 | e5:16 | c5:16 | a4:16 | g#4:16 | e4:16 | a4:16 | g#4:16 | e5:16',
      bass: 'a2:2 e3:2 a3:2 e3:2 a2:2 e3:2 a3:2 e3:2 | f2:2 c3:2 f3:2 c3:2 f2:2 c3:2 f3:2 c3:2 | d2:2 a2:2 d3:2 a2:2 d2:2 a2:2 d3:2 a2:2 | e2:2 b2:2 e3:2 b2:2 e2:2 b2:2 g#2:2 b2:2 | a2:2 e3:2 a3:2 e3:2 a2:2 e3:2 a3:2 e3:2 | f2:2 c3:2 f3:2 c3:2 d2:2 a2:2 d3:2 a2:2 | e2:2 b2:2 e3:2 b2:2 e2:2 b2:2 g#2:2 b2:2 | a2:2 e3:2 a3:2 e3:2 a2:4 e2:4 | a2:2 e3:2 a3:2 e3:2 a2:2 e3:2 a3:2 e3:2 | c3:2 g3:2 c3:2 g2:2 c3:2 g3:2 c3:2 g2:2 | d2:2 a2:2 d3:2 a2:2 d2:2 a2:2 d3:2 a2:2 | e2:2 b2:2 e3:2 b2:2 e2:2 b2:2 g#2:2 b2:2 | a2:2 e3:2 a3:2 e3:2 a2:2 e3:2 a3:2 e3:2 | d2:2 a2:2 d3:2 a2:2 d2:2 a2:2 d3:2 a2:2 | e2:2 b2:2 e3:2 b2:2 e2:2 b2:2 g#2:2 b2:2 | a2:2 e3:2 a3:2 e3:2 a2:4 .:4',
      drum: 'k:2 h:2 h:2 h:2 s:2 h:2 k:2 h:2',
    },
  },
  // staying up: the same lullaby, the size it was meant to be
  noonStars: {
    bpm: 66,
    loop: true,
    parts: {
      lead: 'a4:6 c5:2 e5:8 | f5:4 e5:4 c5:8 | d5:6 f5:2 a5:8 | g5:12 .:4 | c6:6 b5:2 g5:8 | a5:4 g5:4 e5:8 | f5:4 e5:4 d5:4 b4:4 | c5:12 .:4',
      harm: 'e4:16 | a4:16 | f4:16 | e4:16 | e5:16 | c5:16 | a4:8 g4:8 | e4:16',
      bass: 'a2:8 e3:8 | f2:8 c3:8 | d3:8 a2:8 | c3:8 g2:8 | c3:8 e3:8 | a2:8 e3:8 | d3:8 g2:8 | c3:12 .:4',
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
  // the great ones, from chapter 6 on: the tune of the title with its teeth out, over a bass that limps
  noonGreat: {
    bpm: 148,
    loop: true,
    intro: {
      lead: 'a4:6 bb4:2 c#5:8 | e5:6 d5:2 c#5:8',
      harm: 'e4:16 | g4:16',
      bass: 'a2:3 a2:3 a2:2 a2:3 a2:3 a2:2 | a2:3 a2:3 a2:2 a2:2 a2:2 a2:2 a2:2',
      drum: 'k:8 k:8 | k:4 k:4 s:2 s:2 s:2 s:2',
    },
    parts: {
      lead: 'd5:3 f5:3 a5:2 g#5:4 a5:4 | bb5:3 a5:3 f5:2 d5:8 | g5:3 a5:3 bb5:2 a5:4 g5:4 | e5:6 c#5:2 a4:8 | d5:3 f5:3 a5:2 d6:8 | c6:3 a5:3 f5:2 a5:8 | bb5:3 g5:3 eb5:2 g5:4 bb5:4 | a5:6 g5:2 e5:4 c#5:4 | a4:6 bb4:2 c#5:4 d5:4 | e5:6 d5:2 c#5:4 bb4:4 | a4:4 g4:4 a4:8 | f4:4 e4:4 d4:8 | bb4:2 d5:2 g5:4 f5:2 eb5:2 d5:4 | c5:2 e5:2 bb5:4 a5:2 g5:2 e5:4 | f5:2 a5:2 d6:4 c6:2 bb5:2 a5:4 | a5:4 g5:2 e5:2 c#5:4 a4:4',
      harm: 'a4:8 f4:8 | f4:8 bb4:8 | d5:8 bb4:8 | a4:8 e4:8 | a4:8 f4:8 | a4:8 c5:8 | g4:8 bb4:8 | e4:8 g4:8 | e4:4 g4:4 e4:4 a4:4 | g4:4 bb4:4 g4:4 e4:4 | c#4:4 e4:4 c#4:4 e4:4 | d4:4 a3:4 f3:4 a3:4 | g4:8 bb4:8 | g4:8 c5:8 | d5:8 f4:8 | c#5:8 e4:8',
      bass: 'd2:3 d3:3 d2:2 d2:3 d3:3 a2:2 | bb2:3 f3:3 bb2:2 bb2:3 f3:3 bb2:2 | g2:3 d3:3 g2:2 g2:3 d3:3 g2:2 | a2:3 e3:3 a2:2 a2:3 e3:3 c#3:2 | d2:3 d3:3 d2:2 d2:3 d3:3 a2:2 | f2:3 c3:3 f2:2 f2:3 c3:3 f2:2 | eb2:3 bb2:3 eb2:2 eb2:3 bb2:3 g2:2 | a2:3 e3:3 a2:2 a2:3 e3:3 c#3:2 | a2:8 a2:4 d3:4 | c#3:8 a2:4 g2:4 | a2:8 e2:4 a2:4 | d2:8 d3:4 a2:4 | g2:2 g2:2 d3:2 g2:2 g2:2 g2:2 d3:2 g2:2 | c3:2 c3:2 g2:2 c3:2 c3:2 c3:2 g2:2 c3:2 | bb2:2 bb2:2 f3:2 bb2:2 bb2:2 bb2:2 f3:2 bb2:2 | a2:2 a2:2 e3:2 a2:2 a2:2 a2:2 e3:2 a2:2',
      drum: 'k:3 h:3 k:2 s:3 h:3 h:2 | k:3 h:3 k:2 s:3 k:3 s:2 | k:3 h:3 k:2 s:3 h:3 h:2 | k:3 h:3 k:2 s:3 s:3 s:2 | k:3 h:3 k:2 s:3 h:3 h:2 | k:3 h:3 k:2 s:3 k:3 s:2 | k:3 h:3 k:2 s:3 h:3 h:2 | k:3 h:3 k:2 s:3 s:3 s:2 | k:8 s:8 | k:8 s:4 h:4 | k:8 s:8 | k:8 s:4 k:4 | k:2 h:2 k:2 h:2 s:2 h:2 k:2 h:2 | k:2 h:2 k:2 h:2 s:2 h:2 k:2 h:2 | k:2 h:2 k:2 h:2 s:2 h:2 k:2 h:2 | k:2 h:2 s:2 h:2 s:2 s:2 s:2 s:2',
    },
  },
};
Object.assign(SONGS, NOON_SONGS);

/** The story's biggest bosses, one at the end of each chapter from 6 on. The very last asks for a song of its own. */
const GREAT = ['sunshade', 'firstnight', 'darkmoon', 'likeness', 'tidying'];

/** What plays during a battle, the same in both looks. A script that names a song gets it. */
export function noonBattleSong(troop: string, boss: boolean, asked?: string): string {
  return asked ?? (GREAT.includes(troop) ? 'noonGreat' : boss ? 'noonBoss' : 'noonBattle');
}
