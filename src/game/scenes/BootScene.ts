import Phaser from 'phaser';
import { battleFrames, characterFrames, LOOKS } from '../../art/chars';
import { foeArt } from '../../art/monsters';
import { buildTileset, type Tileset } from '../../art/tiles';
import { CLASSES } from '../../data/classes';
import { ENEMIES } from '../../data/enemies';
import { PixelCanvas } from '../../engine/pixel';
import { takeResume, takeTitle } from '../../look';
import { applySettings, setGame } from '../session';
import { latestSave, loadGame } from '../state';
import { addSheet, addTexture, buildFont, FONT, FONT_BIG } from '../../engine/textures';

export let TILESET: Tileset;

/** Draws every texture in code, then the opening screen that picks a game. */
export class BootScene extends Phaser.Scene {
  constructor() {
    super('boot');
  }

  create() {
    buildFont(this, FONT, 1);
    buildFont(this, FONT_BIG, 2);

    TILESET = buildTileset();
    addTexture(this, 'tiles', TILESET.canvas);

    for (const [k, look] of Object.entries(LOOKS)) addSheet(this, `ch_${k}`, characterFrames(look));
    for (const c of Object.values(CLASSES)) addSheet(this, `bt_${c.id}`, battleFrames(LOOKS[c.look], c.weapon));
    for (const e of Object.values(ENEMIES)) addTexture(this, `mon_${e.id}`, foeArt(e));

    this.uiTextures();
    this.fxTextures();
    // switched here from HD-2D in the middle of a game: straight back to where the party stood
    const resume = takeResume();
    const title = takeTitle();
    const last = resume === 1 ? latestSave() : null;
    const st = last && loadGame(last.slot);
    if (st) {
      applySettings();
      setGame(st);
      this.scene.start('world', {});
    } else if (resume === 2 || title === 2) {
      // not stored, and no network to fetch it from: the opening screen says so
      void import('../../noon/flat').then((m) => m.openNoon(this, resume === 2), () => this.scene.start('pick', { failed: true }));
    }
    else if (title === 1) this.scene.start('title', { open: true });
    // test hook: the first game's checks start at its own title screen
    else this.scene.start((window as unknown as { __noPick?: boolean }).__noPick ? 'title' : 'pick');
  }

  private uiTextures() {
    const cur = new PixelCanvas(8, 8);
    cur.pattern(0, 0, ['ww......', 'wWww....', 'wWWWww..', 'wWWWWWw.', 'wWWWWWw.', 'wWWWww..', 'wWww....', 'ww......'], { w: 0x202030, W: 0xffffff });
    addTexture(this, 'cursor', cur);
    const dn = new PixelCanvas(7, 4);
    dn.pattern(0, 0, ['WWWWWWW', '.WWWWW.', '..WWW..', '...W...'], { W: 0xffffff });
    addTexture(this, 'cursorDown', dn);
    const up = new PixelCanvas(7, 4);
    up.pattern(0, 0, ['...W...', '..WWW..', '.WWWWW.', 'WWWWWWW'], { W: 0xffffff });
    addTexture(this, 'cursorUp', up);
    // menu button: three bars in a round badge
    const mb = new PixelCanvas(20, 20);
    mb.ellipse(10, 10, 9.5, 9.5, 0x080818);
    mb.ellipse(10, 10, 8.5, 8.5, 0x2a3a9a);
    for (const y of [6, 9, 12]) mb.rect(5, y, 10, 2, 0xffffff);
    addTexture(this, 'menuBtn', mb);
    // target marker for tap-to-walk
    const mk = new PixelCanvas(16, 16);
    for (let a = 0; a < 16; a++) {
      const x = 8 + Math.cos((a / 16) * Math.PI * 2) * 6;
      const y = 8 + Math.sin((a / 16) * Math.PI * 2) * 3;
      mk.px(x, y + 4, 0xffffff);
    }
    addTexture(this, 'marker', mk);
    // the arrow over a dungeon's or room's way out (points down; turned for other sides)
    const ea = new PixelCanvas(11, 7);
    ea.pattern(0, 0, ['oooo...oooo', 'oWWWo.oWWWo', '.oWWWoWWWo.', '..oWWWWWo..', '...oWWWo...', '....oWo....', '.....o.....'], { W: 0xfff2c8, o: 0x2a1c10 });
    addTexture(this, 'exitArrow', ea);
    // a town's bounty board: a roofed notice board, wider and taller than its tile, and the "!" over it
    const bb = new PixelCanvas(26, 24);
    for (const x of [4, 20]) bb.rect(x, 6, 2, 17, 0x7a4e28);
    bb.rect(2, 6, 22, 13, 0xb8844a);
    bb.rect(3, 7, 20, 11, 0x8a5a2e);
    bb.poly([[1, 6], [5, 1], [21, 1], [25, 6]], 0xc8402e);
    bb.rect(5, 1, 16, 1, 0xf07050);
    for (const [x, y, w, h] of [[4, 8, 5, 7], [10, 7, 6, 8], [17, 8, 5, 6]]) {
      bb.rect(x, y, w, h, 0xfff4d0);
      for (let i = y + 2; i < y + h - 1; i += 2) bb.rect(x + 1, i, w - 2, 1, 0xa08a68);
      bb.px(x + (w >> 1), y, 0xe03030);
    }
    bb.outline(0x1e1208);
    addTexture(this, 'bountyBoard', bb);
    const bang = new PixelCanvas(6, 11);
    bang.rect(1, 1, 4, 5, 0xffd040);
    bang.rect(2, 6, 2, 1, 0xffd040);
    bang.rect(2, 8, 2, 2, 0xffd040);
    bang.rect(2, 1, 1, 4, 0xfff4c0);
    bang.outline(0x2a1c10, true);
    addTexture(this, 'boardCall', bang);
    // joystick ring and knob
    const ring = new PixelCanvas(48, 48);
    for (let a = 0; a < 96; a++) ring.px(24 + Math.cos((a / 96) * Math.PI * 2) * 22, 24 + Math.sin((a / 96) * Math.PI * 2) * 22, 0xffffff);
    addTexture(this, 'joyRing', ring);
    const knob = new PixelCanvas(16, 16);
    knob.ellipse(8, 8, 7, 7, 0xffffff);
    addTexture(this, 'joyKnob', knob);
    // Bram's ship on the world map (faces right; flipped when sailing left)
    const ship = new PixelCanvas(22, 20);
    ship.rect(10, 1, 1, 13, 0x5a3a1e);
    ship.poly([[11, 2], [19, 11], [11, 12]], 0xf4f0e0);
    ship.poly([[11, 2], [13, 5], [11, 12]], 0xd8d0b8);
    ship.poly([[9, 3], [3, 11], [9, 11]], 0xe8e0c8);
    ship.rect(10, 0, 4, 2, 0xd04040);
    ship.poly([[0, 12], [22, 12], [18, 18], [4, 18]], 0x8a5a2e);
    ship.rect(2, 12, 18, 2, 0xb07a40);
    for (const x of [6, 10, 14]) ship.px(x, 15, 0x3a2410);
    ship.outline(0x1e1208);
    for (const x of [1, 4, 17, 20]) ship.px(x, 19, 0xffffff);
    addTexture(this, 'ship', ship);
    // a tiny shadow under walkers
    const sh = new PixelCanvas(12, 4);
    sh.ellipse(6, 2, 6, 2, 0x000000);
    addTexture(this, 'shadow', sh);
    // status icons: a 7x7 drawing in a dark outline, so they read on any backdrop
    const icon = (key: string, c: number, rows: string[]) => {
      const p = new PixelCanvas(9, 9);
      p.pattern(1, 1, rows, { x: c, o: 0x101018, w: 0xffffff });
      p.outline(0x101018, true);
      addTexture(this, key, p);
    };
    icon('st_poison', 0xb060ff, ['...x...', '...x...', '..xxx..', '.xxxxx.', '.xwxxx.', '.xxxxx.', '..xxx..']);
    icon('st_sleep', 0x9ad0ff, ['xxxxxx.', '....xx.', '...xx..', '..xx...', '.xx....', 'xxxxxx.', '.......']);
    icon('st_atkUp', 0xff7050, ['...x...', '..xxx..', '.xxxxx.', 'xxxxxxx', '..xxx..', '..xxx..', '..xxx..']);
    icon('st_charge', 0xffc040, ['.oxo...', '.oxo...', '.oxo...', '.oxo...', '..o....', '.oxo...', '..o....']);
    icon('st_barrier', 0x80e0ff, ['..xxx..', '.xw..x.', 'xw....x', 'x.....x', 'x.....x', '.x...x.', '..xxx..']);
    icon('st_doom', 0xe0e0f0, ['.xxxxx.', 'xxxxxxx', 'xooxoox', 'xooxoox', 'xxxoxxx', '.xxxxx.', '.xoxox.']);
    icon('st_bound', 0xb8c0d0, ['.xxx...', 'x...x..', 'x..xxx.', '.xxx..x', '..x...x', '...xxx.', '.......']);
    icon('st_marked', 0xff4060, ['...x...', '.xxxxx.', '.x...x.', 'xx.o.xx', '.x...x.', '.xxxxx.', '...x...']);
    icon('st_rewind', 0xffe080, ['..x....', '.xx....', 'xxxxxx.', '.xx...x', '..x...x', '......x', '.xxxxx.']);
    icon('st_echo', 0x80ffe0, ['x.x.x..', 'x..x.x.', 'x.x..x.', 'x.x..x.', 'x.x..x.', 'x..x.x.', 'x.x.x..']);
    // chapter 10: open eyes (with a count), jaws with a hero in them, and the hero who is in there
    icon('st_eyes', 0xffe070, ['.......', '..xxx..', '.xwwwx.', 'xwwowwx', '.xwwwx.', '..xxx..', '.......']);
    icon('st_swallow', 0xc070ff, ['xxxxxxx', 'xwxwxwx', '.o.o.o.', '.......', '.w.w.w.', 'xwxwxwx', 'xxxxxxx']);
    icon('st_inside', 0xc070ff, ['xxxxxxx', 'xwxwxwx', '.o.o.o.', '.......', '.w.w.w.', 'xwxwxwx', 'xxxxxxx']);
    icon('st_shell', 0x9ae8ff, ['..ooo..', '.oxxxo.', 'oxxxxxo', 'oxxxxxo', 'oxxxxxo', '.oxxxo.', '..ooo..']);
    icon('st_blades', 0xff8a70, ['oo...oo', 'oxo.oxo', '.oxoxo.', '..oxo..', '.oxoxo.', 'oxo.oxo', 'oo...oo']);
    icon('st_mirror', 0xffffff, ['.ooooo.', '.oxxxo.', '.oxxoo.', '.oxoxo.', '.ooxxo.', '.oxxxo.', '.ooooo.']);
    icon('st_defUp', 0x70b0ff, ['xxxxxxx', 'xwwxxxx', 'xwxxxxx', 'xxxxxxx', '.xxxxx.', '..xxx..', '...x...']);
    // Frost Ward: a teal shield with a white frost star
    icon('st_frostUp', 0x2890b8, ['xxxwxxx', 'xwxwxwx', 'xxwwwxx', 'xwxwxwx', '.xxwxx.', '..xxx..', '...x...']);
  }

  private fxTextures() {
    // soft round glow (for lights, magic)
    const S = 64;
    const glow = document.createElement('canvas');
    glow.width = glow.height = S;
    const g = glow.getContext('2d')!;
    const grad = g.createRadialGradient(S / 2, S / 2, 0, S / 2, S / 2, S / 2);
    grad.addColorStop(0, 'rgba(255,255,255,1)');
    grad.addColorStop(0.35, 'rgba(255,255,255,0.5)');
    grad.addColorStop(1, 'rgba(255,255,255,0)');
    g.fillStyle = grad;
    g.fillRect(0, 0, S, S);
    this.textures.addCanvas('glow', glow);

    // darkness with a hole (dark maps); edge fully black
    const D = 256;
    const dark = document.createElement('canvas');
    dark.width = dark.height = D;
    const d = dark.getContext('2d')!;
    const dg = d.createRadialGradient(D / 2, D / 2, 0, D / 2, D / 2, D / 2);
    dg.addColorStop(0, 'rgba(0,0,8,0)');
    dg.addColorStop(0.3, 'rgba(0,0,8,0.05)');
    dg.addColorStop(0.7, 'rgba(0,0,8,0.75)');
    dg.addColorStop(1, 'rgba(0,0,8,0.94)');
    d.fillStyle = dg;
    d.fillRect(0, 0, D, D);
    this.textures.addCanvas('darkness', dark);

    // vignette for the whole screen
    const vg = document.createElement('canvas');
    vg.width = vg.height = D;
    const v = vg.getContext('2d')!;
    const vgr = v.createRadialGradient(D / 2, D / 2, D * 0.3, D / 2, D / 2, D * 0.72);
    vgr.addColorStop(0, 'rgba(0,0,0,0)');
    vgr.addColorStop(1, 'rgba(0,0,10,0.55)');
    v.fillStyle = vgr;
    v.fillRect(0, 0, D, D);
    this.textures.addCanvas('vignette', vg);

    // pixel particles
    const px = new PixelCanvas(2, 2);
    px.fill(0xffffff);
    addTexture(this, 'px', px);
    const spark = new PixelCanvas(5, 5);
    spark.pattern(0, 0, ['..w..', '..w..', 'wwWww', '..w..', '..w..'], { w: 0xffffff, W: 0xffffff });
    addTexture(this, 'spark', spark);
    const star = new PixelCanvas(9, 9);
    star.pattern(0, 0, ['....w....', '....w....', '...www...', 'wwwwWwwww', '...www...', '....w....', '....w....', '.........', '.........'], { w: 0xffffff, W: 0xffffff });
    addTexture(this, 'star', star);
    // slash arc
    const sl = new PixelCanvas(32, 32);
    for (let i = 0; i < 40; i++) {
      const a = -0.3 + (i / 40) * 1.9;
      const r = 13;
      sl.rect(16 + Math.cos(a + Math.PI * 0.75) * r, 16 + Math.sin(a + Math.PI * 0.75) * r, 2, 2, 0xffffff);
    }
    addTexture(this, 'slash', sl);
    // ice shard
    const ice = new PixelCanvas(8, 14);
    ice.poly(
      [
        [4, 0],
        [8, 6],
        [4, 14],
        [0, 6],
      ],
      (x) => (x < 4 ? 0xe8fcff : 0x8ad8ff),
    );
    ice.outline(0x2a6aa8);
    addTexture(this, 'iceShard', ice);
    // bolt
    const bolt = new PixelCanvas(12, 40);
    let bx = 6;
    for (let y = 0; y < 40; y += 4) {
      const nx = 2 + ((y * 7) % 9);
      bolt.line(bx, y, nx, y + 4, 0xffffff, 2);
      bx = nx;
    }
    addTexture(this, 'bolt', bolt);
  }
}
