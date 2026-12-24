/** The Long Noon's title screen, over a sea that shines at midday. */
import type { MapDef } from '../../hd2d/core/data/maps';
import { playMusic, unlockAudio } from '../../hd2d/core/game/audio';
import { Anim } from '../../hd2d/src/anim';
import { fmtTime } from '../../hd2d/src/ui/fieldmenu';
import { figure } from '../../hd2d/src/ui/sprites';
import { h, leave, type UI } from '../../hd2d/src/ui/ui';
import { Diorama } from '../../hd2d/src/gfx/diorama';
import { U } from '../../hd2d/src/gfx/patch';
import { Sprite3D } from '../../hd2d/src/gfx/sprite';
import { DAY, type Stage } from '../../hd2d/src/gfx/stage';
import { HERO_IDS } from '../../../src/noon/data/heroes';
import { newGame, type NoonState } from '../../../src/noon/rules/state';
import { LOOK_NAME, switchLook } from '../../../src/look';
import { latest } from '../../../src/noon/save';
import { afterDefeat, bringInto, mayStart, pickSave, placeName, titleNews } from '../../../src/noon/savemenu';
import { letGo } from '../../../src/back';
import { person, WALK } from './cast';
import { saveWindows } from './ui/menus';

const ROWS = [
  '~~~~~~~~~~~~~~~~~~~~~', '~~~~~~~~~~~~~~~~~~~~~', '~~~~~~~~~~~~~~~~~~~~~', '~~~~~~~~~~~~~~~~~~~~~', '~~~~~~~~~~~~~~~~~~~~~', '~~~~~~~~~~~~~~~~~~~~~', 'q~~~~~~~~~~~~~~~~~~~q',
  '..~~~~~~~~~~~~~~~~~..', '.T.~~~~~~~~~~~~~~..T.', '...,.~~~~~~~~~~~.....', 'T.,,....~~~~......,.T', '..b........,.....b...', '.T..,...........,..T.', '........,............', '.b.....,.......,...b.',
];

export class TitleView {
  on = false;
  anim = new Anim();
  private dio?: Diorama;
  private folk: Sprite3D[] = [];
  /** where the menu begins, down the screen */
  private menuTop = 0;
  constructor(private stage: Stage) {}

  open() {
    const s = this.stage;
    const map = { id: 'noontitle', name: '', kind: 'town', theme: 'coast', rows: ROWS, music: '', npcs: [], warps: [], chests: [], triggers: [] } as unknown as MapDef;
    const d = (this.dio = new Diorama(map, new Set(), false));
    d.mood = { ...DAY, sun: 0xfff2d0, sunPower: 4, sunFrom: [-0.1, 0.9, -0.42], sky: 0x8cc8ff, ground: 0xc0a070, ambient: 1.05, fog: 0xffe8b8, back: 0xffdc98, fogNear: 4, fogFar: 26, bloom: 0.9, vignette: 0.4, cloud: 0.2, exposure: 1.02 };
    s.scene.add(d.group);
    s.setMood(d.mood);
    HERO_IDS.forEach((id, i) => {
      const p = new Sprite3D(person(id), { blob: 0.95, self: 0.14 });
      const x = [9.4, 10.5, 11.6, 8.5][i];
      const z = [11.6, 11.9, 11.6, 12.1][i];
      p.position.set(x, d.height(x, z), z);
      s.scene.add(p);
      this.folk.push(p);
    });
    s.emitters = d.emitters;
    s.sharp = 5;
    s.soft = 13;
    s.shadowSpan = 12;
    U.uFadeR.value = 0;
    this.on = true;
    this.frame();
    s.settle();
  }

  update(dt: number) {
    this.anim.tick(dt * 1000);
    this.frame();
  }
  private frame() {
    const t = this.anim.now;
    const s = this.stage;
    this.folk.forEach((p, i) => p.setFrame(WALK.up + (Math.floor(t / 640 + i * 0.4) % 2)));
    this.dio!.tick(t / 1000);
    const port = s.cssW / s.cssH < 0.75;
    s.camera.fov = port ? 44 : 30;
    s.camera.updateProjectionMatrix();
    const tan = Math.tan((s.camera.fov * Math.PI) / 360);
    s.dist = (port ? 7.6 : 17) / 2 / (tan * s.camera.aspect);
    s.pitch = 0.34;
    s.yaw = Math.sin(t / 6000) * 0.05;
    // upright, the figures stand right above the menu, however tall it is; on a wide screen they stand to the right of it
    const menu = document.querySelector<HTMLElement>('#ui .title.noon .title-menu');
    if (menu) this.menuTop = menu.offsetTop;
    const feet = this.folk[0].position;
    const per = s.cssH / (2 * s.dist * tan);
    const up = (s.cssH / 2 - (this.menuTop - 14)) / per;
    s.lift = port && this.menuTop ? feet.y - 1.2 - (up + (12.1 - 11) * Math.sin(s.pitch)) / Math.cos(s.pitch) : port ? -0.7 : 0;
    s.target.set(port ? 10.5 : Math.max(3.7, Math.min(6.4, 8 - (180 * 17) / s.cssW)), 1.2, 11);
    U.uFocus.value.set(10.5, 1, 11.6);
  }

  close() {
    if (!this.on) return;
    this.on = false;
    this.dio?.dispose();
    this.folk.forEach((p) => p.dispose());
    this.folk = [];
    this.anim.clear();
  }
}

/** The party, where they are and the play time. */
function saveCard(st: NoonState) {
  const c = h('div', 'panel savecard');
  const folk = c.appendChild(h('div', 'folk'));
  for (const u of st.party) {
    const e = folk.appendChild(h('div'));
    e.append(figure(u.id, 56), `Lv ${u.level}`);
  }
  const at = c.appendChild(h('div', 'where'));
  at.append(h('span', '', placeName(st.map)), h('span', '', fmtTime(st.playtime)));
  return c;
}

export async function titleMenu(ui: UI, version: string, lost: boolean): Promise<NoonState> {
  const el = ui.root.appendChild(h('div', 'title noon'));
  el.append(h('h1', 'logo', 'DAWNSHARD II'), h('p', 'tagline', 'The Long Noon'), h('div', 'version', version));
  playMusic('noonTitle');
  try {
    const win = saveWindows(ui);
    if (lost) {
      const st = await afterDefeat(win);
      if (st) return st;
    }
    await titleNews(win);
    for (;;) {
      const mine = latest();
      const menu = el.appendChild(h('div', 'title-menu'));
      const host = menu.appendChild(h('div', 'panel'));
      if (mine) menu.append(saveCard(mine));
      const opts = [...(mine ? ['Continue'] : []), 'New Game', ...(mine ? [] : ['Bring in a game']), 'Look', 'Other game'];
      const r = opts[await ui.choose(opts.map((label) => ({ label, right: label === 'Look' ? LOOK_NAME.hd2d : undefined })), { host, cancel: false })];
      menu.remove();
      unlockAudio();
      if (r === 'Other game') {
        // the opening screen is the first game's page, two folders up
        await ui.fade(true, 250);
        await letGo();
        window.location.assign('../../');
        return new Promise(() => {});
      }
      if (r === 'Look') {
        if (!(await ui.ask('Switch to the original 2D look? It has the same saved games, and uses less battery.'))) continue;
        await ui.fade(true, 250);
        switchLook(2, '2d', false);
        return new Promise(() => {});
      }
      if (r === 'Continue') {
        const st = await pickSave(win);
        if (st) return st;
      }
      if (r === 'Bring in a game') await bringInto(win);
      if (r === 'New Game' && (await mayStart(win))) return newGame();
    }
  } finally {
    void leave(el, 400);
  }
}
