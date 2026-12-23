/** The menu opened from the map: items, skills, equipment, status, save, settings. */
import Phaser from 'phaser';
import { CLASSES } from '../data/classes';
import { ITEMS } from '../data/items';
import { SKILLS, type Skill } from '../data/skills';
import { skillFacts } from '../data/skillinfo';
import { heroArts, skillFor } from '../data/bonds';
import { sfx } from '../game/audio';
import { game, settings, updateSettings } from '../game/session';
import { switchLook } from '../look';
import { savesMenu } from './saves';
import { addItem, allHeroes, attune, autosave, canEquip, equip, gearDelta, heroSkills, heroStats, shardsAtHand, statsWith, shardHolder, shardSp, xpLeft, type Hero } from '../game/state';
import { SHARDS, TIER2, nodesFor, nodesOpen, tier2For, tier2Open } from '../data/shards';
import { healAmount, quickHeal, quickHealMessage, quickHealUnlocked } from '../game/quickheal';
import { questLog, questTag } from '../game/quests';
import { arrival, teleportBlock, teleportTowns } from '../game/teleport';
import { MAPS, type Dir } from '../data/maps';
import { COLORS, DEPTH_UI, ROW, UI, wrap } from './ui';

const D = DEPTH_UI + 3;

function bar(g: Phaser.GameObjects.Graphics, x: number, y: number, w: number, v: number, max: number, color: number) {
  g.fillStyle(0x080818, 1);
  g.fillRect(x, y, w, 3);
  g.fillStyle(color, 1);
  g.fillRect(x, y, Math.round((w * Math.max(0, v)) / Math.max(1, max)), 3);
}

/** Party panel: one card per hero. Returns a redraw function and the objects to destroy. */
function partyPanel(ui: UI, top: number) {
  const s = ui.scene;
  const x = ui.panelX;
  const w = ui.panelW;
  const st = game();
  const cardH = 30;
  const h = st.party.length * cardH + 10;
  const objs: Phaser.GameObjects.GameObject[] = [];
  const win = ui.win(x, top, w, h).setDepth(D);
  objs.push(win);
  const g = s.add.graphics().setScrollFactor(0).setDepth(D + 1);
  objs.push(g);
  const texts: Phaser.GameObjects.BitmapText[] = [];
  const sprites: Phaser.GameObjects.Sprite[] = [];
  st.party.forEach((_, i) => {
    const y = top + 6 + i * cardH;
    const spr = s.add.sprite(x + 16, y + 24, `ch_${st.party[i].id}`, 0).setOrigin(0.5, 1).setScrollFactor(0).setDepth(D + 2);
    sprites.push(spr);
    objs.push(spr);
    for (let k = 0; k < 4; k++) {
      const t = ui.text(0, 0, '').setDepth(D + 2);
      texts.push(t);
      objs.push(t);
    }
  });
  const redraw = (sel = -1) => {
    g.clear();
    st.party.forEach((h, i) => {
      const y = top + 6 + i * cardH;
      const s2 = heroStats(h);
      const cls = CLASSES[h.id];
      if (i === sel) {
        g.fillStyle(0xffffff, 0.12);
        g.fillRect(x + 4, y - 1, w - 8, cardH - 2);
      }
      const [tn, tl, thp, tmp] = texts.slice(i * 4, i * 4 + 4);
      tn.setPosition(x + 30, y).setText(`${cls.hero}`).setTint(h.hp <= 0 ? COLORS.low : COLORS.name);
      tl.setPosition(x + 30, y + 11).setText(`Lv ${h.level} ${cls.className}${h.poison ? ' (Psn)' : ''}`).setTint(COLORS.dim);
      const bx = x + Math.max(110, w - 110);
      thp.setPosition(bx, y).setText(`HP ${h.hp}/${s2.hp}`).setTint(h.hp <= s2.hp / 4 ? COLORS.low : COLORS.text);
      tmp.setPosition(bx, y + 13).setText(`MP ${h.mp}/${s2.mp}`);
      bar(g, bx, y + 9, 96, h.hp, s2.hp, COLORS.hp);
      bar(g, bx, y + 22, 96, h.mp, s2.mp, COLORS.mp);
      sprites[i].setTint(h.hp <= 0 ? 0x606070 : 0xffffff);
    });
  };
  redraw();
  return { redraw, objs, h };
}

async function pickHero(ui: UI, panel: ReturnType<typeof partyPanel>, top: number, filter?: (h: Hero) => boolean): Promise<number> {
  const st = game();
  // a transparent chooser over the party cards
  const rows = st.party.map((h) => ({ label: '', disabled: filter ? !filter(h) : false }));
  void top;
  return new Promise((resolve) => {
    let sel = Math.max(0, rows.findIndex((r) => !r.disabled));
    panel.redraw(sel);
    const cardTop = top + 6;
    const close = ui.modal(
      {
        key: (k) => {
          if (k === 'up' || k === 'down') {
            sel = (sel + (k === 'up' ? -1 : 1) + rows.length) % rows.length;
            sfx('cursor');
            panel.redraw(sel);
          } else if (k === 'ok') {
            if (rows[sel].disabled) return sfx('bump');
            sfx('confirm');
            close();
            panel.redraw();
            resolve(sel);
          } else if (k === 'cancel') {
            sfx('cancel');
            close();
            panel.redraw();
            resolve(-1);
          }
        },
        tap: (_x, y) => {
          const i = Math.floor((y - cardTop) / 30);
          if (i < 0 || i >= rows.length) {
            sfx('cancel');
            close();
            panel.redraw();
            resolve(-1);
            return;
          }
          if (rows[i].disabled) return sfx('bump');
          sfx('confirm');
          close();
          panel.redraw();
          resolve(i);
        },
      },
      [],
    );
  });
}

export function fmtTime(sec: number) {
  const h = Math.floor(sec / 3600);
  const m = Math.floor((sec % 3600) / 60);
  return `${h}:${String(m).padStart(2, '0')}`;
}

/** Where the field menu sends the party when it closes (a Teleport), if anywhere. */
export interface FieldMenuResult {
  warp?: { to: string; x: number; y: number; dir: Dir };
  /** back to the title screen */
  title?: boolean;
}

export async function openFieldMenu(ui: UI, place: string): Promise<FieldMenuResult> {
  const st = game();
  sfx('confirm');
  const top = 34;
  const panel = partyPanel(ui, top);
  const infoG = ui.win(ui.panelX, 6, ui.panelW, 24).setDepth(D);
  const infoL = ui.text(ui.panelX + 9, 13, place).setDepth(D + 1);
  const infoR = ui.text(ui.panelX + ui.panelW - 9, 13, '').setOrigin(1, 0).setDepth(D + 1);
  const updInfo = () => infoR.setText(`${st.gold} G   ${fmtTime(st.playtime)}`).setTint(COLORS.gold);
  updInfo();
  const objs = [...panel.objs, infoG, infoL, infoR];
  const menuY = top + panel.h + 4;
  let result: FieldMenuResult = {};
  try {
    let start = 0;
    for (;;) {
      // Quick Heal joins the menu once Tobin (the Cleric) is in the party
      const opts = ['Items', ...(quickHealUnlocked(st) ? ['Quick Heal'] : []), 'Skills', 'Equip', 'Shards', 'Status', 'Quests', 'Save', 'Settings', 'Close'];
      // rows a little taller than text so they're easy to tap on a phone
      const r = await ui.choose(opts, { x: ui.panelX, y: menuY, w: 84, start, row: 16 });
      const pick = opts[r];
      if (r < 0 || pick === 'Close') break;
      start = r;
      if (pick === 'Items') await itemsMenu(ui, panel, top, menuY);
      else if (pick === 'Quick Heal') {
        const res = quickHeal(st);
        if (res.casts.length) sfx('heal');
        else sfx('bump');
        panel.redraw();
        ui.toast(quickHealMessage(res), 2200);
      } else if (pick === 'Skills') {
        const warp = await skillsMenu(ui, panel, top, menuY);
        if (warp) {
          result = { warp };
          break;
        }
      }
      else if (pick === 'Equip') await equipMenu(ui, panel, top, menuY);
      else if (pick === 'Shards') await shardsMenu(ui, panel, top, menuY);
      else if (pick === 'Status') await statusMenu(ui, panel, top);
      else if (pick === 'Quests') await questsMenu(ui, panel, top);
      else if (pick === 'Save') {
        if (await savesMenu(ui)) {
          result = { title: true };
          break;
        }
      } else if (pick === 'Settings') await settingsMenu(ui, menuY);
      panel.redraw();
      updInfo();
    }
  } finally {
    objs.forEach((o) => o.destroy());
  }
  return result;
}

async function itemsMenu(ui: UI, panel: ReturnType<typeof partyPanel>, top: number, y: number) {
  const st = game();
  let start = 0;
  for (;;) {
    const ids = Object.keys(st.inv).filter((i) => ITEMS[i]);
    ids.sort((a, b) => order(ITEMS[a].kind) - order(ITEMS[b].kind));
    if (!ids.length) {
      ui.toast('Your bag is empty.');
      return;
    }
    // the description wraps; the window is as tall as the longest one in the bag so it doesn't jump about
    const lines = Math.max(1, ...ids.map((i) => wrap(ITEMS[i].desc, ui.panelW - 18).length));
    const help = helpWindow(ui, lines);
    const pick = await ui.choose(
      ids.map((i) => ({ label: ITEMS[i].name, right: `x${st.inv[i]}`, disabled: ITEMS[i].kind !== 'use' || !!ITEMS[i].battleOnly })),
      { x: ui.panelX + 84, y, w: ui.panelW - 84, maxRows: Math.min(10, ids.length, Math.floor((help.top - y - 22) / 16)), row: 16, start, onMove: (i) => help.show(ITEMS[ids[i]].desc) },
    );
    help.destroy();
    if (pick < 0) return;
    start = pick;
    const it = ITEMS[ids[pick]];
    const fx = it.effect ?? {};
    const who = await pickHero(ui, panel, top, (h) => (fx.revive ? h.hp <= 0 : h.hp > 0));
    if (who < 0) continue;
    const h = st.party[who];
    const s = heroStats(h);
    if (fx.revive) h.hp = Math.max(1, Math.round(s.hp * fx.revive));
    if (fx.hp) h.hp = Math.min(s.hp, h.hp + fx.hp);
    if (fx.mp) h.mp = Math.min(s.mp, h.mp + fx.mp);
    if (fx.cure) h.poison = false;
    addItem(st, it.id, -1);
    sfx('heal');
    panel.redraw();
  }
}

const order = (k: string) => ['use', 'weapon', 'armor', 'accessory', 'key'].indexOf(k);

/** A help window pinned to the bottom of the screen: a description and a dimmer line of details. */
function helpWindow(ui: UI, lines: number) {
  const lh = 11;
  const h = 12 + lines * lh;
  const y = ui.H - h - 4;
  const g = ui.win(ui.panelX, y, ui.panelW, h).setDepth(D);
  const main = ui.text(ui.panelX + 9, y + 6, '').setDepth(D + 1);
  const sub = ui.text(ui.panelX + 9, y + 6, '', COLORS.dim).setDepth(D + 1);
  const width = ui.panelW - 18;
  return {
    top: y,
    show(text: string, facts = '') {
      const a = wrap(text, width);
      const b = facts ? wrap(facts, width) : [];
      main.setText(a.join('\n'));
      sub.setY(y + 6 + a.length * lh + 2).setText(b.join('\n'));
    },
    destroy() {
      g.destroy();
      main.destroy();
      sub.destroy();
    },
  };
}

/** Why a skill can't be cast from the field menu, or '' if it can. */
function fieldBlock(s: Skill, caster: Hero) {
  if (!s.field) return s.pair ? 'Dawn Arts are used in battle, at Dawn.' : 'Only in battle.';
  if (s.id === 'teleport') {
    const st = game();
    const why = teleportBlock(st, MAPS[st.map]);
    if (why) return why;
    if (!teleportTowns(st, MAPS[st.map]).length) return 'No other town visited yet.';
  }
  if (caster.mp < s.mp) return 'Not enough MP.';
  return '';
}

/** The field Skills list. Returns where to go if a Teleport was cast. */
async function skillsMenu(ui: UI, panel: ReturnType<typeof partyPanel>, top: number, y: number): Promise<FieldMenuResult['warp']> {
  const st = game();
  const who = await pickHero(ui, panel, top, (h) => h.hp > 0);
  if (who < 0) return;
  const caster = st.party[who];
  let start = 0;
  for (;;) {
    // every skill is listed so it can be read; field heals cast on a second tap
    const sk = [...heroSkills(caster), ...heroArts(st, caster.id)].map((id) => skillFor(st, id));
    if (!sk.length) {
      ui.toast(`${CLASSES[caster.id].hero} has no skills yet.`);
      return;
    }
    const about = (i: number): [string, string] => {
      const why = fieldBlock(sk[i], caster);
      return [sk[i].desc, skillFacts(sk[i], caster.id).replace(/ (Usable in the field|Field menu only, not in battle)\.$/, '') + (why ? ` ${why}` : ' Tap again to use.')];
    };
    // tall enough for the longest of them (a Dawn Art with a strong Bond has the most to say)
    const help = helpWindow(ui, Math.max(5, ...sk.map((_, i) => about(i).reduce((n, t) => n + wrap(t, ui.panelW - 18).length, 0))));
    const rows = Math.max(1, Math.min(10, sk.length, Math.floor((help.top - y - 14 - 12) / 16)));
    const pick = await ui.choose(
      sk.map((s) => ({ label: s.name, right: s.tide && !s.mp ? (s.tide === 'dawn' ? 'Dawn' : 'Dusk') : `${s.mp}`, disabled: !!fieldBlock(s, caster), color: s.tide ? 0xffe080 : undefined })),
      {
        x: ui.panelX + 84,
        y,
        w: ui.panelW - 84,
        maxRows: rows,
        row: 16,
        start,
        tapSelects: true,
        title: `${CLASSES[caster.id].hero}  MP ${caster.mp}`,
        onMove: (i) => help.show(...about(i)),
      },
    );
    help.destroy();
    if (pick < 0) return;
    start = pick;
    const s = sk[pick];
    if (s.id === 'teleport') {
      const towns = teleportTowns(st, MAPS[st.map]);
      const t = await ui.choose(
        towns.map((tw) => ({ label: tw.name })),
        { x: ui.panelX + 84, y, w: ui.panelW - 84, row: 16, title: 'Teleport to' },
      );
      if (t < 0) continue;
      caster.mp -= s.mp;
      sfx('heal');
      return arrival(towns[t]);
    }
    const targets = s.target === 'allies' ? st.party.filter((h) => h.hp > 0) : [];
    if (s.target === 'ally' || s.target === 'deadAlly') {
      const t = await pickHero(ui, panel, top, (h) => (s.target === 'deadAlly' ? h.hp <= 0 : h.hp > 0));
      if (t < 0) continue;
      targets.push(st.party[t]);
    }
    caster.mp -= s.mp;
    for (const h of targets) {
      const hs = heroStats(h);
      if (s.kind === 'heal') h.hp = Math.min(hs.hp, h.hp + healAmount(s, caster));
      if (s.status === 'cure') h.poison = false;
      if (s.status === 'revive') h.hp = Math.max(1, Math.round(hs.hp * 0.4));
    }
    sfx('heal');
    panel.redraw();
  }
}

async function equipMenu(ui: UI, panel: ReturnType<typeof partyPanel>, top: number, y: number) {
  const st = game();
  const who = await pickHero(ui, panel, top);
  if (who < 0) return;
  const h = st.party[who];
  const slots = ['weapon', 'armor', 'accessory'] as const;
  for (;;) {
    const s = heroStats(h);
    const slot = await ui.choose(
      slots.map((sl) => ({ label: `${sl[0].toUpperCase()}${sl.slice(1)}: ${h.equip[sl] ? ITEMS[h.equip[sl]!].name : '-'}` })),
      { x: ui.panelX + 84, y, w: ui.panelW - 84, title: `${CLASSES[h.id].hero}  ATK ${s.atk} DEF ${s.def} MAG ${s.mag}` },
    );
    if (slot < 0) return;
    const sl = slots[slot];
    const opts = Object.keys(st.inv).filter((i) => ITEMS[i]?.kind === sl && canEquip(h.id, i));
    const cur = h.equip[sl];
    const ids: (string | undefined)[] = [undefined, ...opts];
    // each row shows the change to the slot's main stat; the box below has every stat that changes
    const main = sl === 'weapon' ? 'atk' : sl === 'armor' ? 'def' : null;
    const rows = ids.map((id) => {
      const label = id ? ITEMS[id].name : '(Remove)';
      if (!main) {
        // accessories: the stats that change, shortest first, e.g. "SPD+5" or "ATK+5 DEF+5"
        const after = statsWith(h, sl, id);
        const keys = (['atk', 'def', 'mag', 'spd', 'hp', 'mp'] as const).filter((k) => after[k] !== s[k]);
        const parts = keys.map((k) => `${k.toUpperCase()}${after[k] > s[k] ? '+' : ''}${after[k] - s[k]}`);
        return { label, right: parts.length ? parts.slice(0, 2).join(' ') + (parts.length > 2 ? '..' : '') : 'same' };
      }
      const d = statsWith(h, sl, id)[main] - s[main];
      return { label, right: d === 0 ? 'same' : `${d > 0 ? '+' : ''}${d} ${main.toUpperCase()}` };
    });
    const infoY = ui.H - 50;
    const infoG = ui.win(ui.panelX, infoY, ui.panelW, 44);
    const infoT = ui.text(ui.panelX + 9, infoY + 7, '');
    for (const o of [infoG, infoT]) (o as unknown as Phaser.GameObjects.Components.Depth).setDepth(DEPTH_UI + 3);
    const show = (i: number) => {
      const id = ids[i];
      const head = id ? `${ITEMS[id].name}: ${ITEMS[id].desc}` : cur ? `Take off the ${ITEMS[cur].name}.` : 'Leave the slot empty.';
      const delta = id === cur ? (id ? 'Equipped now.' : 'The slot is empty.') : `${gearDelta(h, sl, id) || 'No change.'}  Tap again to ${id ? 'equip' : 'remove'}.`;
      infoT.setText(wrap(`${head}\n${delta}`, ui.panelW - 18).slice(0, 3).join('\n'));
    };
    const maxRows = Math.max(1, Math.min(8, rows.length, Math.floor((infoY - (y + 10) - 12 - ROW) / 16)));
    const pick = await ui.choose(rows, { x: ui.panelX, y: y + 10, w: ui.panelW, maxRows, row: 16, tapSelects: true, title: `Now: ${cur ? ITEMS[cur].name : 'nothing'}`, onMove: show });
    infoG.destroy();
    infoT.destroy();
    if (pick < 0) continue;
    equip(st, h, sl, pick === 0 ? undefined : opts[pick - 1]);
    sfx('confirm');
    panel.redraw();
  }
}

/** Shard Attunement: see each shard's track and choose who carries it. */
async function shardsMenu(ui: UI, panel: ReturnType<typeof partyPanel>, top: number, y: number) {
  const st = game();
  let start = 0;
  for (;;) {
    const ids = shardsAtHand(st);
    if (!ids.length) {
      ui.toast('No shards recovered yet.');
      return;
    }
    const r = await ui.choose(
      ids.map((id) => {
        const h = shardHolder(st, id);
        return { label: SHARDS[id].name, right: h ? CLASSES[h.id].hero : '-', color: 0xffe080 };
      }),
      { x: ui.panelX + 84, y, w: Math.min(ui.panelW - 84, 150), start },
    );
    if (r < 0) return;
    start = r;
    const id = ids[r];
    // after the Dawnforge a board has two pages; open on the one the shard is working on
    const tier2 = !!st.party[0].tier2 && !!TIER2[id];
    let page: 1 | 2 = tier2 && nodesOpen(id, shardSp(st, id)) === SHARDS[id].nodes.length ? 2 : 1;
    for (;;) {
      const close = shardCard(ui, id, page);
      const holder = shardHolder(st, id);
      const flip = page === 1 ? 'See tier 2' : 'See tier 1';
      const opts = ['Attune to...', ...(tier2 ? [flip] : []), ...(holder ? ['Set it down'] : []), 'Back'];
      const a = await ui.choose(opts, { x: ui.panelX, y: ui.H - opts.length * ROW - 16, w: 110 });
      close();
      if (a < 0 || opts[a] === 'Back') break;
      if (opts[a] === flip) {
        page = page === 1 ? 2 : 1;
        continue;
      }
      if (opts[a] === 'Set it down') {
        attune(st, id, null);
        sfx('cancel');
        panel.redraw();
        continue;
      }
      // Resonance: list each hero with the skill they would draw out; the card above previews their version
      let card = shardCard(ui, id, page, st.party[0].id, true);
      const who = await ui.choose(
        st.party.map((p) => ({ label: CLASSES[p.id].hero, right: (page === 2 ? tier2For(id, p.id) : nodesFor(id, p.id))[2].name, color: p === holder ? COLORS.name : undefined })),
        {
          x: ui.panelX, y: ui.H - st.party.length * 16 - 36, w: ui.panelW, row: 16, tapSelects: true, title: 'Attune to...',
          onMove: (i) => { card(); card = shardCard(ui, id, page, st.party[i].id, true); },
        },
      );
      card();
      if (who < 0) continue;
      const h = st.party[who];
      const had = h.attuned && h.attuned.id !== id ? SHARDS[h.attuned.id].name : null;
      attune(st, id, h.id);
      sfx('holy');
      ui.toast(`${CLASSES[h.id].hero} attuned to the ${SHARDS[id].name}${had ? ` (set down the ${had})` : ''}.`, 2200);
      panel.redraw();
    }
  }
}

/** A window describing one shard: blurb, Shard Points and six nodes (page 2: nodes 7 to 11 and the hero's own). Returns a closer. */
function shardCard(ui: UI, id: string, page: 1 | 2 = 1, forHero?: string, preview = false) {
  const st = game();
  const def = SHARDS[id];
  const sp = shardSp(st, id);
  const two = page === 2;
  const holder = shardHolder(st, id);
  const who = forHero ?? holder?.id;
  const nodes = two ? tier2For(id, who) : nodesFor(id, who);
  const heart = !!who && !!allHeroes(st).find((h) => h.id === who)?.heart;
  const full = nodesOpen(id, sp) + (st.party[0].tier2 ? tier2Open(id, sp) : 0);
  const open = two ? tier2Open(id, sp) : nodesOpen(id, sp);
  const w = ui.panelW;
  const x = ui.panelX;
  const blurb = wrap(def.blurb, w - 16);
  const lines = nodes.length * 2 + blurb.length + 3;
  const h = lines * ROW + 12;
  const top = 8;
  const objs: Phaser.GameObjects.GameObject[] = [ui.win(x, top, w, h).setDepth(D + 5)];
  let ty = top + 6;
  const line = (t: string, color: number = COLORS.text, dx = 0) => {
    objs.push(ui.text(x + 8 + dx, ty, t, color, D + 6));
    ty += ROW;
  };
  const tag = preview && who ? `as ${CLASSES[who].hero}` : holder ? CLASSES[holder.id].hero : 'Not attuned';
  objs.push(ui.text(x + w - 8, ty, tag, holder || preview ? COLORS.name : COLORS.dim, D + 6).setOrigin(1, 0));
  line(two ? `${def.name}, tier 2` : def.name, 0xffe080);
  for (const b of blurb) line(b, COLORS.dim);
  const next = [...def.nodes, ...(st.party[0].tier2 ? TIER2[id].nodes : [])][full];
  line(`Shard Points ${sp}${next ? `  (next at ${next.sp})` : '  (complete)'}`, COLORS.mp);
  const RES = 0x9fe0ff;
  nodes.forEach((n, i) => {
    // the last node of tier 2 is the hero's own: it opens with their quest, not with Shard Points
    const mine = two && i === 5;
    const got = mine ? heart : i < open;
    const own = who && def.resonance?.[who] && (i === 2 || i === 5);
    line(`${got ? '*' : '-'} ${n.name}`, own ? RES : got ? COLORS.text : COLORS.dim);
    if (own) objs.push(ui.text(x + w - 8, ty - ROW, `${CLASSES[who].hero}'s own`, RES, D + 6).setOrigin(1, 0));
    for (const d of mine && !heart ? [`${CLASSES[who!].hero}'s own quest opens this`] : [n.desc]) line(d, COLORS.dim, 10);
  });
  return () => objs.forEach((o) => o.destroy());
}

/** Quest log: side quests and bounties taken on, open first; the box below says where to go next. */
async function questsMenu(ui: UI, panel: ReturnType<typeof partyPanel>, top: number) {
  const log = questLog(game());
  if (!log.length) {
    ui.toast('No quests yet.\nTownsfolk and boards will have work.', 2200);
    return;
  }
  // the log takes the party panel's place
  const hidden = panel.objs.filter((o) => (o as unknown as Phaser.GameObjects.Components.Visible).visible);
  const show = (v: boolean) => hidden.forEach((o) => (o as unknown as Phaser.GameObjects.Components.Visible).setVisible(v));
  show(false);
  const w = ui.panelW;
  const boxH = 5 * ROW + 12;
  const boxY = ui.H - boxH - 6;
  const box = ui.win(ui.panelX, boxY, w, boxH).setDepth(D);
  const head = ui.text(ui.panelX + 9, boxY + 6, '', COLORS.name, D + 1);
  const from = ui.text(ui.panelX + 9, boxY + 6 + ROW, '', COLORS.dim, D + 1);
  const body = ui.text(ui.panelX + 9, boxY + 6 + 2 * ROW, '', COLORS.text, D + 1);
  const describe = (i: number) => {
    const e = log[i];
    head.setText(e.title);
    from.setText(wrap(`From ${e.from}`, w - 18)[0]);
    body.setText(wrap(e.step, w - 18).slice(0, 3).join('\n')).setTint(e.state === 'done' ? COLORS.dim : COLORS.text);
  };
  const open = log.filter((e) => e.state !== 'done').length;
  const rows = log.map((e) => ({ label: e.title, right: questTag(e), color: e.state === 'done' ? COLORS.dim : e.state === 'report' ? COLORS.gold : undefined }));
  const maxRows = Math.max(1, Math.min(rows.length, Math.floor((boxY - 4 - top - 10 - ROW - 2) / 16)));
  try {
    let start = 0;
    for (;;) {
      // tapping a row shows it below; tapping it again does nothing more, Back closes
      const r = await ui.choose(rows, { x: ui.panelX, y: top, w, maxRows, row: 16, start, tapSelects: true, title: `Quests  ${open} open`, onMove: describe });
      if (r < 0) return;
      start = r;
    }
  } finally {
    [box, head, from, body].forEach((o) => o.destroy());
    show(true);
  }
}

async function statusMenu(ui: UI, panel: ReturnType<typeof partyPanel>, top: number) {
  const st = game();
  const who = await pickHero(ui, panel, top);
  if (who < 0) return;
  const h = st.party[who];
  const cls = CLASSES[h.id];
  const s = heroStats(h);
  const lines = [
    `${cls.hero}, ${cls.className}  Lv ${h.level}`,
    cls.bio,
    '',
    `HP ${h.hp}/${s.hp}   MP ${h.mp}/${s.mp}`,
    `ATK ${s.atk}  DEF ${s.def}  MAG ${s.mag}  SPD ${s.spd}`,
    `Next level: ${xpLeft(st, h)}`,
    '',
    `Weapon:    ${h.equip.weapon ? ITEMS[h.equip.weapon].name : '-'}`,
    `Armor:     ${h.equip.armor ? ITEMS[h.equip.armor].name : '-'}`,
    `Accessory: ${h.equip.accessory ? ITEMS[h.equip.accessory].name : '-'}`,
    '',
    `Skills: ${heroSkills(h).map((k) => SKILLS[k].name).join(', ')}`,
    h.attuned ? `Attuned: ${SHARDS[h.attuned.id].name} (${h.attuned.sp} SP)` : 'Attuned: -',
  ];
  await ui.say(lines.slice(0, 3).join('\n'));
  await ui.say(lines.slice(3, 6).join('\n'));
  await ui.say(lines.slice(7, 10).join('\n'));
  await ui.say(`${lines[11]}\n${lines[12]}`);
}

async function settingsMenu(ui: UI, y: number) {
  for (;;) {
    const c = settings();
    const r = await ui.choose(
      [
        { label: 'Music', right: c.music ? 'On' : 'Off' },
        { label: 'Sound', right: c.sound ? 'On' : 'Off' },
        { label: 'Text speed', right: ['Slow', 'Normal', 'Fast', 'Instant'][c.textSpeed] },
        { label: 'Party bar', right: c.partyBar ? 'On' : 'Off' },
        { label: 'Look', right: '2D' },
      ],
      { x: ui.panelX + 84, y, w: 150 },
    );
    if (r < 0) return;
    if (r === 0) updateSettings({ music: !c.music });
    if (r === 1) updateSettings({ sound: !c.sound });
    if (r === 2) updateSettings({ textSpeed: (c.textSpeed + 1) % 4 });
    if (r === 3) updateSettings({ partyBar: !c.partyBar });
    if (r === 4 && (await ui.ask('Switch to HD-2D? The game autosaves and carries on from this spot. HD-2D uses more battery.'))) {
      if (autosave(game())) {
        switchLook(1, 'hd2d', true);
        return new Promise(() => {}); // the page is on its way out
      }
      ui.toast('Could not save, so nothing was switched.');
    }
  }
}
