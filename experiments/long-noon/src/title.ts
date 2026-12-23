/** The opening screen: the first game above, The Long Noon below, over a sea that shines at midday. */
import type { MapDef } from '../../hd2d/core/data/maps';
import { MAPS } from '../../hd2d/core/data/maps';
import { playMusic, sfx, unlockAudio } from '../../hd2d/core/game/audio';
import { Anim } from '../../hd2d/src/anim';
import { fmtTime } from '../../hd2d/src/ui/fieldmenu';
import { figure } from '../../hd2d/src/ui/sprites';
import { h, leave, type UI } from '../../hd2d/src/ui/ui';
import { Diorama } from '../../hd2d/src/gfx/diorama';
import { U } from '../../hd2d/src/gfx/patch';
import { Sprite3D } from '../../hd2d/src/gfx/sprite';
import { DAY, type Stage } from '../../hd2d/src/gfx/stage';
import { HERO_IDS } from '../../../src/noon/data/heroes';
import { NOON_MAPS } from '../../../src/noon/data/world';
import { latest } from '../../../src/noon/save';
import { person, WALK } from './cast';

const ROWS = [
  '~~~~~~~~~~~~~~~~~~~~~', '~~~~~~~~~~~~~~~~~~~~~', '~~~~~~~~~~~~~~~~~~~~~', '~~~~~~~~~~~~~~~~~~~~~', '~~~~~~~~~~~~~~~~~~~~~', '~~~~~~~~~~~~~~~~~~~~~', 'q~~~~~~~~~~~~~~~~~~~q',
  '..~~~~~~~~~~~~~~~~~..', '.T.~~~~~~~~~~~~~~..T.', '...,.~~~~~~~~~~~.....', 'T.,,....~~~~......,.T', '..b........,.....b...', '.T..,...........,..T.', '........,............', '.b.....,.......,...b.',
];

export type Pick = 'continue' | 'new' | 'trial';

export class TitleView {
  on = false;
  anim = new Anim();
  private dio?: Diorama;
  private folk: Sprite3D[] = [];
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
    // the figures stand in the lower half, above its card
    s.lift = port ? 0.6 : 0;
    s.target.set(port ? 10.5 : 6.4, 1.2, 11);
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

/** What the first game's page last saved, only to show it on its card. Never written to. */
function firstSave(): { where: string; level: number } | null {
  let best: { savedAt?: number; map: string; party: { level: number }[] } | null = null;
  for (const k of ['dawnshard.save.v1', 'dawnshard.autosave.v1']) {
    try {
      const s = JSON.parse(localStorage.getItem(k) ?? 'null');
      if (s?.party?.length && (!best || (s.savedAt ?? 0) > (best.savedAt ?? 0))) best = s;
    } catch {
      // not ours to mend
    }
  }
  return best && { where: MAPS[best.map]?.name.split(/[:,]/)[0] ?? '', level: best.party[0].level };
}

export async function titleMenu(ui: UI, version: string, lost: boolean): Promise<Pick> {
  const el = ui.root.appendChild(h('div', 'pick'));
  const half = (cls: string, name: string, line: string, who: string[], where: string, right: string, go: string) => {
    const b = el.appendChild(h('button', `half ${cls}`));
    b.type = 'button';
    b.tabIndex = -1;
    const top = b.appendChild(h('div'));
    top.append(h('h1', 'logo', name), h('p', 'tagline', line));
    const c = b.appendChild(h('div', 'panel savecard'));
    const folk = c.appendChild(h('div', 'folk'));
    for (const w of who) folk.append(figure(w, 52));
    const at = c.appendChild(h('div', 'where'));
    at.append(h('span', '', where), h('span', '', right));
    c.append(h('div', 'go', go));
    return b;
  };
  const one = firstSave();
  const mine = latest();
  const first = half('first', 'DAWNSHARD', 'A tale of Aldmere', ['kael', 'lyra', 'tobin', 'vex'], one?.where ?? 'The first game', one ? `Lv ${one.level}` : '', one ? 'Continue' : 'Play');
  const second = half('second', 'DAWNSHARD II', 'The Long Noon', mine ? mine.party.map((u) => u.id) : HERO_IDS, mine ? NOON_MAPS[mine.map].name.split(':')[0] : 'Chapter 1', mine ? `Lv ${mine.party[0].level}, ${fmtTime(mine.playtime)}` : '', 'Play');
  second.append(h('div', 'version', version));
  playMusic('noonTitle');
  try {
    if (lost) await ui.say('You wake up a little earlier than you meant to. Everything since your last save has yet to happen.');
    for (;;) {
      const g = await new Promise<0 | 1>((resolve) => {
        first.onclick = () => (pop(), resolve(0));
        second.onclick = () => (pop(), resolve(1));
        const pop = ui.modal((k) => k === 'ok' && (pop(), resolve(1)));
      });
      unlockAudio();
      sfx('confirm');
      if (g === 0) {
        // the first game is its own page, two folders up; its saves are its own business
        await ui.fade(true, 250);
        window.location.assign('../../');
        return new Promise(() => {});
      }
      const opts = [...(latest() ? ['Continue'] : []), 'New Game', 'Test battles', 'Back'];
      const r = opts[await ui.choose(opts, { title: 'The Long Noon' })] ?? 'Back';
      if (r === 'Continue') return 'continue';
      if (r === 'Test battles') return 'trial';
      if (r === 'New Game' && (!latest() || (await ui.ask('Start again from the beginning? Your autosave will be replaced. A game you saved yourself stays until you save over it.')))) return 'new';
    }
  } finally {
    void leave(el, 400);
  }
}
