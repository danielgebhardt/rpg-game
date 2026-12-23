/**
 * Walking characters: 16x20 pixel templates (4 rows of head-room for hats) recoloured per character.
 * Frames per sheet: down 0-2, up 3-5, right 6-8 (left = right flipped). Within a direction:
 * 0 = standing, 1 = left stride, 2 = right stride. The walk cycle is 0,1,0,2.
 */
import { PixelCanvas, darken, type RGB } from '../engine/pixel';

const PAD = ['................', '................', '................', '................'];

const BODY = {
  down: [
    '................',
    '.....oooooo.....',
    '....ohhhhhho....',
    '...ohhhhhhhho...',
    '...ohhHhhHhho...',
    '...ohssssssho...',
    '...osesssseso...',
    '....osssssso....',
    '...ooccwwccoo...',
    '..occcccccccCo..',
    '..oscccccccCso..',
    '...oCCCCCCCCo...',
  ],
  up: [
    '................',
    '.....oooooo.....',
    '....ohhhhhho....',
    '...ohhhhhhhho...',
    '...ohhhhhhhho...',
    '...ohHhhhhHho...',
    '...ohhHHHHhho...',
    '....ohhhhhho....',
    '...ooccccccoo...',
    '..occcccccccCo..',
    '..oscccccccCso..',
    '...oCCCCCCCCo...',
  ],
  right: [
    '................',
    '.....ooooo......',
    '....ohhhhho.....',
    '...ohhhhhhho....',
    '...ohhhhHsso....',
    '...ohhHssseo....',
    '...ohhssssso....',
    '....ohsssso.....',
    '.....occco......',
    '....occcCco.....',
    '....occcsco.....',
    '.....oCCCCo.....',
  ],
};

const LEGS = {
  front: [
    ['....oppppppo....', '....oppooppo....', '....obboobbo....', '....oooooooo....'],
    ['....oppppppo....', '....oppoobbo....', '....obbooooo....', '....oooo........'],
    ['....oppppppo....', '....obbooppo....', '....ooooobbo....', '........oooo....'],
  ],
  side: [
    ['.....oppppo.....', '.....oppppo.....', '.....obbbbbo....', '.....oooooo.....'],
    ['.....opppppo....', '....oppo.oppo...', '....obbo.obbbo..', '....oooo.ooooo..'],
    ['.....oppppo.....', '......oppo......', '......obbbo.....', '......ooooo.....'],
  ],
};

export type Headgear = 'none' | 'wizard' | 'helm' | 'hood' | 'crown' | 'bandana' | 'cap';

const HATS: Record<Exclude<Headgear, 'none'>, string[]> = {
  wizard: [
    '________oo______',
    '_______omo______',
    '______ommMo_____',
    '_____ommmMo_____',
    '_____ommmmMo____',
    '___oommmmmmMoo__',
    '__oMMMMMMMMMMMo_',
  ],
  helm: [
    '________________',
    '________________',
    '________________',
    '________________',
    '______oooo______',
    '_____ommmMo_____',
    '____ommmmmMo____',
    '___ommmmmmmMo___',
    '___oMMMMMMMMo___',
  ],
  hood: [
    '________________',
    '________________',
    '________________',
    '________________',
    '_____oooooo_____',
    '____ommmmmMo____',
    '___ommmmmmmMo___',
    '___ommmmmmmMo___',
    '___om______Mo___',
    '___om______Mo___',
    '___om______Mo___',
  ],
  crown: [
    '________________',
    '________________',
    '________________',
    '____o.o.o.o.____',
    '____omomomoo____',
    '____ommmmmmo____',
    '____oMMMMMMo____',
  ],
  bandana: [
    '________________',
    '________________',
    '________________',
    '________________',
    '________________',
    '_____oooooo_____',
    '____ommmmmmo____',
    '___ommmmmmmMoo__',
    '____________oMo_',
    '_____________oo_',
  ],
  cap: [
    '________________',
    '________________',
    '________________',
    '________________',
    '_____oooooo_____',
    '____ommmmmMo____',
    '___ommmmmmmMo___',
    '___oMMMMMMMMo___',
    '____oooooooo____',
  ],
};

export interface Look {
  hair: RGB;
  clothes: RGB;
  pants: RGB;
  boots?: RGB;
  skin?: RGB;
  accent?: RGB;
  hat?: Headgear;
  hatColor?: RGB;
  /** What sets a person apart from the crowd, drawn over the plain figure (`dress`). */
  hairdo?: 'long' | 'bun' | 'bald' | 'plait';
  beard?: 'full' | 'short';
  beardColor?: RGB;
  /** clothes down to the ground, with a hem in the accent colour */
  robe?: boolean;
  cape?: RGB;
  apron?: RGB;
  shawl?: RGB;
  glasses?: boolean;
  /** a staff in hand; the colour of its tip (a lamp, a stone) */
  staff?: RGB;
  cane?: boolean;
}

type Dir = 'down' | 'up' | 'right';
const INK = 0x18121f;

/** Robe, cape, apron, hair, beard and staff over the plain figure. The head is rows 5 to 11, the body 12 to 15, the legs 16 to 19. */
function dress(pc: PixelCanvas, dir: Dir, step: number, look: Look) {
  const side = dir === 'right';
  const up = dir === 'up';
  const pal: Record<string, RGB> = { o: INK };
  const ink = (key: string, c: RGB, dark = 0.3) => {
    pal[key] = c;
    pal[key.toUpperCase()] = darken(c, dark);
  };
  ink('h', look.hair);
  ink('c', look.clothes, 0.35);
  ink('s', look.skin ?? 0xf3c99c, 0.2);
  ink('b', look.beardColor ?? look.hair, 0.2);
  const put = (y: number, ...rows: string[]) => pc.pattern(0, y, rows, pal);

  if (look.robe) {
    ink('w', look.accent ?? darken(look.clothes, 0.35));
    ink('k', look.boots ?? 0x3b2a1c);
    for (let y = 16; y < 20; y++) for (let x = 0; x < 16; x++) pc.clear(x, y);
    const feet = side ? ['.....okkkkko....', '.....okkkkko....', '....okkkkko.....'] : ['....okkookko....', '....okkooooo....', '....oooookko....'];
    if (side) put(16, '....occccCo.....', '...occccccCo....', '...owwwwwwWo....', feet[step]);
    else put(16, '...occccccCCo...', '..occcccccccCo..', '..owwwwwwwwWWo..', feet[step]);
  }
  if (look.cape !== undefined) {
    ink('m', look.cape);
    if (up) put(12, '...ommmmmmmmo...', '..ommmmmmmmMMo..', '..ommmmmmmmMMo..', '..ommmMmmMmMMo..', '..ommmMmmMmMMo..', '..ommmMmmMmMMo..', '...oMMMMMMMMo...');
    else if (side) put(12, '....ommo........', '...ommmo........', '...ommMo........', '..ommmMo........', '..ommmMo........', '..ommMMo........', '...ooooo........');
    else put(12, '...mmm....mmM...', '..mm........MM..', '..m..........M..', '................', '..om........Mo..', '..om........Mo..', '...o........o...');
  }
  if (look.apron !== undefined) {
    ink('a', look.apron, 0.15);
    if (up) put(14, '....aaaaaaaa....', '......a..a......');
    else if (side) put(13, '........aa......', '........aa......', '.......aaa......', '.......aaA......', '.......aaA......');
    else put(13, '......aaaa......', '......aaaa......', '.....aaaaaa.....', '.....aaaaaA.....', '.....aaaaaA.....');
  }
  if (look.shawl !== undefined) {
    ink('l', look.shawl);
    if (up) put(12, '...ollllllllo...', '..ollllllllLLo..', '...oLllllllLo...', '.....oLLLLo.....');
    else if (side) put(12, '....ollllo......', '....olllLLo.....', '....oLLLo.......');
    else put(12, '...olll..lllo...', '..olllllllllLo..', '...oLLlllLLLo...');
  }
  if (look.hairdo === 'bald') {
    if (up) put(6, '.....SsssSS.....', '.....ssssSS.....');
    else if (side) put(6, '.....sssss......', '.....ssssss.....', '.....hsssss.....');
    else put(6, '.....ssssss.....', '.....ssssss.....', '.....ssssss.....');
  } else if (look.hairdo === 'long') {
    if (up) put(11, '...ohhhhhhhho...', '...ohhhhhhhho...', '....hhHhhHhh....', '....hhHhhHhH....', '....oHHHHHHo....');
    else if (side) put(10, '..ohhh..........', '..ohhhh.........', '..ohhhH.........', '..ohhH..........', '..ohHH..........', '...ooo..........');
    else put(10, '..ohh......hho..', '..ohhh....hhho..', '..ohh......hHo..', '..ohh......hHo..', '...oh......Ho...');
  } else if (look.hairdo === 'bun') {
    if (side) put(5, '..ooo...........', '.ohhho..........', '.ohHho..........', '..ooo...........');
    else put(2, '......oooo......', '.....ohhhho.....', '.....ohhHho.....', '.....ooHHoo.....');
  } else if (look.hairdo === 'plait') {
    if (up) put(12, '......ohho......', '......oHHo......', '......ohho......', '......oHHo......', '.......oo.......');
    else if (side) put(11, '...ohho.........', '...oHHo.........', '...ohho.........', '...oHHo.........', '....oo..........');
    else put(11, '...........hho..', '...........hHo..', '..........ohh...', '..........oHh...', '...........oo...');
  }
  if (look.beard && !up) {
    const full = look.beard === 'full';
    if (side) put(11, '.......bbbb.....', ...(full ? ['.......bbbbo....', '........bbB.....', '........oB......'] : []));
    else put(11, full ? '.....bbbbbb.....' : '......bbbb......', ...(full ? ['.....bbbbbB.....', '......bbbB......', '.......bB.......'] : []));
  }
  if (look.glasses && !up) {
    pal.g = 0xcfe8f8;
    if (side) put(10, '........oeo.....');
    else put(10, '.....googog.....');
  }
  const x = up ? 1 : side ? 12 : 14;
  if (look.cane) pc.rect(x, 13, 1, 7, 0x6a4424), pc.px(x, 13, look.skin ?? 0xf3c99c);
  if (look.staff !== undefined) {
    pc.rect(x, 7, 1, 13, 0x8a5a2b);
    pc.rect(x - 1, 3, 3, 4, INK);
    pc.rect(x, 4, 1, 2, look.staff);
    pc.px(x, 14, look.skin ?? 0xf3c99c);
  }
}

function frame(dir: 'down' | 'up' | 'right', step: number, look: Look): PixelCanvas {
  const legs = dir === 'right' ? LEGS.side[step] : LEGS.front[step];
  const rows = [...PAD, ...BODY[dir], ...legs];
  const pal: Record<string, RGB> = {
    o: 0x18121f,
    h: look.hair,
    H: darken(look.hair, 0.3),
    s: look.skin ?? 0xf3c99c,
    e: 0x1a1a2e,
    c: look.clothes,
    C: darken(look.clothes, 0.35),
    w: look.accent ?? 0xece3c8,
    p: look.pants,
    b: look.boots ?? 0x3b2a1c,
  };
  if (look.hat === 'hood') {
    pal.h = look.hatColor ?? look.hair;
    pal.H = darken(pal.h, 0.35);
  }
  const pc = new PixelCanvas(16, 20);
  pc.pattern(0, 0, rows, pal);
  dress(pc, dir, step, look);
  if (look.hat && look.hat !== 'none') {
    const hc = look.hatColor ?? look.hair;
    const hp: Record<string, RGB> = { o: 0x18121f, m: hc, M: darken(hc, 0.35) };
    // a hood recolours the hair and adds a peak; other hats are drawn over the head
    const hat = look.hat === 'hood' ? HATS.hood.slice(0, 8) : HATS[look.hat];
    hat.forEach((row, j) => {
      for (let i = 0; i < row.length; i++) {
        const c = hp[row[i]];
        if (c !== undefined) pc.px(i, j, c);
      }
    });
  }
  return pc;
}

/** All 9 frames of a character, ready for addSheet. */
export function characterFrames(look: Look): PixelCanvas[] {
  const out: PixelCanvas[] = [];
  for (const dir of ['down', 'up', 'right'] as const) for (let s = 0; s < 3; s++) out.push(frame(dir, s, look));
  return out;
}

/** A bigger, side-on battle pose (32x40), the walk frame doubled with a weapon. */
export function battleFrames(look: Look, weapon: 'sword' | 'staff' | 'dagger' | 'mace'): PixelCanvas[] {
  const poses: PixelCanvas[] = [];
  // 0 idle, 1 step forward/attack, 2 cast (arms up), 3 hurt, 4 knocked out
  for (let p = 0; p < 5; p++) {
    const f = frame('right', p === 1 ? 1 : 0, look);
    const pc = new PixelCanvas(24, 20);
    if (p === 4) {
      // lying down: rotate the standing frame 90 degrees
      for (let y = 0; y < 20; y++) for (let x = 0; x < 16; x++) {
        const c = f.get(x, y);
        if (c !== null) pc.px(19 - y + 2, 4 + x - 0, c);
      }
      poses.push(flipX(pc));
      continue;
    }
    pc.blit(f, 4, 0);
    const wc = weapon === 'staff' ? 0x8a5a2b : weapon === 'mace' ? 0xb0b4c0 : 0xd8dde8;
    const hand = p === 2 ? [13, 8] : [13, 14];
    if (weapon === 'sword') {
      if (p === 1) pc.line(hand[0], hand[1], hand[0] + 8, hand[1] - 4, wc), pc.px(hand[0], hand[1], 0x7a5230);
      else pc.line(hand[0], hand[1], hand[0] + 2, hand[1] - 8, wc), pc.px(hand[0], hand[1], 0x7a5230);
    } else if (weapon === 'dagger') {
      pc.line(hand[0], hand[1], hand[0] + 3, hand[1] - (p === 1 ? 1 : 3), wc);
    } else if (weapon === 'staff') {
      pc.line(hand[0] + 1, hand[1] + 4, hand[0] + 1, hand[1] - 9, wc);
      pc.rect(hand[0], hand[1] - 11, 3, 3, p === 2 ? 0xfff27a : 0x6ad0ff);
    } else {
      pc.line(hand[0], hand[1], hand[0] + 2, hand[1] - 6, 0x7a5230);
      pc.rect(hand[0] + 1, hand[1] - 9, 3, 3, wc);
    }
    if (p === 3) {
      // hurt: flash palette lighter
      for (let i = 0; i < pc.w * pc.h; i++) if (pc.data[i * 4 + 3]) pc.data[i * 4] = Math.min(255, pc.data[i * 4] + 70);
    }
    poses.push(flipX(pc));
  }
  return poses;
}

function flipX(src: PixelCanvas) {
  const out = new PixelCanvas(src.w, src.h);
  out.blit(src, 0, 0, true);
  return out;
}

/** The cast of characters who walk around. */
export const LOOKS: Record<string, Look> = {
  kael: { hair: 0xb5502c, clothes: 0x3a6fd8, pants: 0x5a4632, accent: 0xe8e0c8 },
  lyra: { hair: 0xf0c850, clothes: 0x8c4fd6, pants: 0x3a2a5a, hat: 'wizard', hatColor: 0x5a2fa8 },
  tobin: { hair: 0x6a4a2a, clothes: 0xe6e2d4, pants: 0x4a7a4a, hat: 'hood', hatColor: 0x3f9a5a, accent: 0xf0d050 },
  vex: { hair: 0x2a2a38, clothes: 0x2f6f6f, pants: 0x2a3038, hat: 'bandana', hatColor: 0xc83a3a, accent: 0xc83a3a },
  elder: { hair: 0xe8e8f0, clothes: 0x7a5a3a, pants: 0x5a4632, accent: 0xd8c890, hairdo: 'long', robe: true, staff: 0x7ad8f0 },
  man: { hair: 0x5a3a1a, clothes: 0x4f8a3a, pants: 0x4a3a2a },
  woman: { hair: 0xc87a3a, clothes: 0xc8506a, pants: 0x6a3a4a, accent: 0xffffff },
  girl: { hair: 0xe8c040, clothes: 0x4aa0d8, pants: 0x3a5a8a },
  boy: { hair: 0x2a1a10, clothes: 0xd8a040, pants: 0x4a3a2a },
  oldman: { hair: 0xd8d8e0, clothes: 0x6a7a5a, pants: 0x4a3a2a, accent: 0xa89070 },
  oldwoman: { hair: 0xc0c0cc, clothes: 0x6a5a8a, pants: 0x4a4a6a },
  merchant: { hair: 0x3a2a1a, clothes: 0x3a8a6a, pants: 0x5a4632, accent: 0xf0e0b0, hat: 'bandana', hatColor: 0x2a6a4a },
  guard: { hair: 0x5a3a1a, clothes: 0xb83a3a, pants: 0x4a4a5a, hat: 'helm', hatColor: 0xa8adb8 },
  sailor: { hair: 0x3a2a1a, clothes: 0xf0f0f0, pants: 0x2a3a7a, accent: 0x2a3a9a, hat: 'bandana', hatColor: 0x2a3a9a },
  priest: { hair: 0xd0d0d0, clothes: 0xf0f0f0, pants: 0xc0c0d0, hat: 'hood', hatColor: 0xe8e8f0, accent: 0xd0a030 },
  innkeep: { hair: 0x8a4a2a, clothes: 0xd0b070, pants: 0x5a4632, accent: 0xffffff },
  morvane: { hair: 0xc8c8e0, clothes: 0x2a1a3a, pants: 0x1a1024, hat: 'hood', hatColor: 0x4a1a5a, skin: 0xb8b0d0, accent: 0xa02040 },
  king: { hair: 0x8a6a4a, clothes: 0xa02a3a, pants: 0x3a2a4a, hat: 'crown', hatColor: 0xf0c040, accent: 0xf0f0f0 },
  // chapter 7: Cullet's forge-keeper and healer, the stranger at the inn, and the Black Gulls' watchmen
  ansa: { hair: 0xe8783a, clothes: 0x4a3a34, pants: 0x2a2428, skin: 0xb8805a, accent: 0xf0a040 },
  brannoc: { hair: 0x9a9aa8, clothes: 0x6ab0a8, pants: 0x3a5a5a, accent: 0xf0f0e0, skin: 0xd8b090 },
  ravel: { hair: 0x2a1a1a, clothes: 0x7a4a5a, pants: 0x3a2a38, hat: 'hood', hatColor: 0x8a5a6a, accent: 0xd8b070 },
  marine: { hair: 0x2a2a2a, clothes: 0x24303c, pants: 0x1a1e28, hat: 'bandana', hatColor: 0x3a5a7a, accent: 0xf0d050 },
  // chapter 8: the last people of Vesperholt
  ansel: { hair: 0xa8a8b8, clothes: 0x4a2a3a, pants: 0x2a2430, accent: 0xd8b050, boots: 0x18141c },
  hesper: { hair: 0xe0dce8, clothes: 0x4a6a8a, pants: 0x3a4a6a, accent: 0xf4f0f8, hat: 'hood', hatColor: 0x8a9ab8 },
  orla: { hair: 0x9a4a2a, clothes: 0x7a7468, pants: 0x3a3a48, skin: 0xc89068, accent: 0xe0a040, hat: 'bandana', hatColor: 0xc8b48a },
  coachman: { hair: 0x4a3020, clothes: 0x5a4020, pants: 0x2a2018, accent: 0xc83a2a, hat: 'wizard', hatColor: 0x2a2430 },
  elianne: { hair: 0xe8c8f0, clothes: 0xd0b8e8, pants: 0xa898d0, skin: 0xeee4fa, accent: 0xffffff },
  // chapter 9: Lastlight
  sable9: { hair: 0xd8d8e8, clothes: 0x2a2030, pants: 0x18141f, accent: 0x9a4ac8, skin: 0xe0c8c0, boots: 0x100c14 },
  marra9: { hair: 0xb8a8a0, clothes: 0x8a4a34, pants: 0x4a3430, accent: 0xe0b070, skin: 0xb8845c, hairdo: 'bun', robe: true, shawl: 0xe09a4a },
  scout: { hair: 0x6a4a2a, clothes: 0x4a5a3a, pants: 0x3a3a30, accent: 0xb0a070, hat: 'hood', hatColor: 0x5a6a48 },
  morvane9: { hair: 0xd0d0e0, clothes: 0x9a8468, pants: 0x4a4458, accent: 0xc8b088, skin: 0xd8c8c8 },
  // chapter 10: Ser Aldric, as Kael's dream remembers him
  aldric: { hair: 0x9a4426, clothes: 0xc8ccd8, pants: 0x5a4632, accent: 0xf0c040 },
  // people the story comes back to: the same look wherever they stand
  mother: { hair: 0x9a4426, clothes: 0x4a7a5a, pants: 0x3a5a48, accent: 0xf0e8d8, hairdo: 'bun', robe: true, apron: 0xf4ecdc },
  garrick: { hair: 0x4a3020, clothes: 0x9a4a30, pants: 0x3a3430, hairdo: 'bald', beard: 'full', apron: 0x5a4434 },
  odile: { hair: 0xf4f4f8, clothes: 0x2a3a6a, pants: 0x2a3a6a, accent: 0xf0d060, hat: 'hood', hatColor: 0x34488a, robe: true, shawl: 0xf4f4f8 },
  bram: { hair: 0x9a5a30, clothes: 0x2a4a7a, pants: 0x3a3a48, skin: 0xc88a60, accent: 0xe8c860, beard: 'full', hat: 'cap', hatColor: 0x24365a },
  nell: { hair: 0xd89a50, clothes: 0x3a8a9a, pants: 0x2a5a6a, skin: 0xd8a078, accent: 0xf0f0f0, hairdo: 'plait', robe: true, apron: 0xd8c08a },
  hal: { hair: 0xd8d8e0, clothes: 0x7a3a34, pants: 0x4a3a3a, accent: 0xc8b090, skin: 0xc89068, hairdo: 'bald', beard: 'short', cane: true },
  alder: { hair: 0xa8a8a8, clothes: 0x4a6a58, pants: 0x3a3a34, accent: 0xe0b84a, beard: 'full', robe: true, cape: 0x2f4a40 },
  maud: { hair: 0xe0e0e8, clothes: 0x34303e, pants: 0x2a2630, accent: 0x6a6478, hairdo: 'bun', robe: true, shawl: 0x8a4a6a },
  ysolde: { hair: 0xd0d4e4, clothes: 0x3a4a8a, pants: 0x2a3464, accent: 0xf0c850, hairdo: 'long', robe: true, cape: 0x28305a, staff: 0xffd860 },
  lamplighter: { hair: 0x6a4a34, clothes: 0x5a68a0, pants: 0x3a3a50, accent: 0xf0c850, staff: 0xffd860 },
  hilde: { hair: 0xb8622c, clothes: 0x5a6a70, pants: 0x3a3430, skin: 0xe0a884, accent: 0xe8d8b0, hairdo: 'plait', apron: 0x5a4434 },
  fen: { hair: 0xe8e8e8, clothes: 0xd8b040, pants: 0x3a4a5a, skin: 0xc08058, accent: 0xf0f0f0, beard: 'full', hat: 'cap', hatColor: 0xe0b840 },
  brynja: { hair: 0xe8d8a0, clothes: 0x8a2f3a, pants: 0x4a3a3a, accent: 0xf4f0e8, hairdo: 'long', hat: 'crown', hatColor: 0xc8d0e0, robe: true, cape: 0xe8e4dc },
  sigrun: { hair: 0xf0f0f8, clothes: 0x6a8aa8, pants: 0x4a5a70, accent: 0xf0f0f8, hairdo: 'plait', robe: true, shawl: 0xe0dcd0 },
  pell: { hair: 0xc8c0b0, clothes: 0x2f7a78, pants: 0x2a5a58, accent: 0xe8dcb0, hairdo: 'bald', beard: 'short', robe: true, glasses: true },
  ghost: { hair: 0xb8d8f0, clothes: 0x98c0e0, pants: 0x7898c0, skin: 0xd0e8f8 },
};
