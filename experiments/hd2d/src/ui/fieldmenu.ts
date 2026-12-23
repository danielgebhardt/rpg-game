/** The menu opened from the map: items, skills, equipment, shards, status, quests, save, settings. */
import { CLASSES, xpToNext } from '../../core/data/classes';
import { heroArts, skillFor } from '../../core/data/bonds';
import { ITEMS, type Item } from '../../core/data/items';
import { MAPS, type Dir } from '../../core/data/maps';
import { SHARDS, TIER2, nodesFor, nodesOpen, tier2For, tier2Open } from '../../core/data/shards';
import { SKILLS, type Skill } from '../../core/data/skills';
import { skillFacts } from '../../core/data/skillinfo';
import { sfx } from '../../core/game/audio';
import { questLog, questTag } from '../../core/game/quests';
import { healAmount, quickHeal, quickHealMessage, quickHealUnlocked } from '../../core/game/quickheal';
import { game, settings, updateSettings } from '../../core/game/session';
import { switchLook } from '../../core/look';
import { addItem, allHeroes, attune, autosave, canEquip, equip, gearDelta, heroSkills, heroStats, isVisiting, saveGame, shardHolder, shardsAtHand, shardSp, statsWith, xpLeft, type Hero } from '../../core/game/state';
import { arrival, teleportBlock, teleportTowns } from '../../core/game/teleport';
import { ICONS, type IconName } from './icons';
import { bar, heroRows, Screen, stat } from './screen';
import { figure } from './sprites';
import { delta } from './shop';
import { h, type UI } from './ui';

export function fmtTime(sec: number) {
  const hr = Math.floor(sec / 3600);
  const m = Math.floor((sec % 3600) / 60);
  return `${hr}:${String(m).padStart(2, '0')}`;
}

/** Where the field menu sends the party when it closes (a Teleport), if anywhere. */
export interface FieldMenuResult {
  warp?: { to: string; x: number; y: number; dir: Dir };
}

const DAWN = 0xffe08a;
const DONE = 0x8d8780;

export async function openFieldMenu(ui: UI, place: string): Promise<FieldMenuResult> {
  const st = game();
  sfx('confirm');
  const s = new Screen(ui);
  try {
    let start = 0;
    for (;;) {
      s.page(place, '', `Time ${fmtTime(st.playtime)}`);
      // the party, for a look: a tap on a hero opens their status
      const party = s.box('party');
      let tapped = -1;
      heroRows().forEach((r, i) => {
        const b = party.appendChild(h('button', 'row'));
        b.type = 'button';
        b.tabIndex = -1;
        b.append(r.el!);
        b.addEventListener('click', () => {
          tapped = i;
          ui.key('cancel');
        });
      });
      const opts: [string, IconName][] = [
        ['Items', 'item'],
        ...(quickHealUnlocked(st) ? ([['Quick Heal', 'heal']] as [string, IconName][]) : []),
        ['Skills', 'skill'],
        ['Equip', 'equip'],
        ['Shards', 'shards'],
        ['Status', 'status'],
        ['Quests', 'quests'],
        ['Save', 'save'],
        ['Settings', 'settings'],
      ];
      const r = await ui.choose(opts.map(([label, i]) => ({ label, icon: ICONS[i] })), { host: s.box('body fit'), cls: 'menu-grid', cols: 2, start });
      if (tapped >= 0) {
        await statusMenu(s, tapped);
        continue;
      }
      if (r < 0) return {};
      start = r;
      switch (opts[r][0]) {
        case 'Items':
          await itemsMenu(s);
          break;
        case 'Quick Heal': {
          const res = quickHeal(st);
          sfx(res.casts.length ? 'heal' : 'bump');
          ui.toast(quickHealMessage(res), 2200);
          break;
        }
        case 'Skills': {
          const warp = await skillsMenu(s);
          if (warp) return { warp };
          break;
        }
        case 'Equip':
          await equipMenu(s);
          break;
        case 'Shards':
          await shardsMenu(s);
          break;
        case 'Status':
          await statusMenu(s);
          break;
        case 'Quests':
          await questsMenu(s);
          break;
        case 'Save':
          if (saveGame(st)) {
            sfx('chest');
            ui.toast('Game saved.');
          } else ui.toast(isVisiting() ? 'A chapter visit is not saved.' : 'Could not save!');
          break;
        case 'Settings':
          await settingsMenu(s);
          break;
      }
    }
  } finally {
    s.close();
  }
}

/** Choose a hero from full party cards. */
function pickHero(s: Screen, title: string, sub = '', filter?: (m: Hero) => boolean) {
  s.page(title, sub);
  const rows = heroRows(filter);
  return s.ui.choose(rows, { host: s.box('body fit'), start: Math.max(0, rows.findIndex((r) => !r.disabled)) });
}

const ORDER = ['use', 'weapon', 'armor', 'accessory', 'key'];
export const itemIcon = (it: Item) => ICONS[({ use: 'item', weapon: 'weapon', armor: 'armor', accessory: 'accessory', key: 'key' } as const)[it.kind]];

async function itemsMenu(s: Screen) {
  const st = game();
  let start = 0;
  for (;;) {
    const ids = Object.keys(st.inv).filter((i) => ITEMS[i]);
    ids.sort((a, b) => ORDER.indexOf(ITEMS[a].kind) - ORDER.indexOf(ITEMS[b].kind));
    if (!ids.length) {
      s.ui.toast('Your bag is empty.');
      return;
    }
    s.page('Items');
    const host = s.box('body');
    const why = (it: Item) => (it.kind === 'key' ? 'A key item.' : it.kind !== 'use' ? 'Put it on from Equip.' : it.battleOnly ? 'Only in battle.' : '');
    const pick = await s.ui.choose(
      ids.map((i) => ({ label: ITEMS[i].name, right: `×${st.inv[i]}`, icon: itemIcon(ITEMS[i]), disabled: !!why(ITEMS[i]) })),
      { host, infoHost: s.info(), start, tapSelects: true, action: 'Use', info: (i) => ({ head: ITEMS[ids[i]].name, text: ITEMS[ids[i]].desc, facts: why(ITEMS[ids[i]]) }) },
    );
    if (pick < 0) return;
    start = pick;
    const it = ITEMS[ids[pick]];
    const fx = it.effect ?? {};
    const who = await pickHero(s, it.name, 'Use it on whom?', (m) => (fx.revive ? m.hp <= 0 : m.hp > 0));
    if (who < 0) continue;
    const m = st.party[who];
    const hs = heroStats(m);
    if (fx.revive) m.hp = Math.max(1, Math.round(hs.hp * fx.revive));
    if (fx.hp) m.hp = Math.min(hs.hp, m.hp + fx.hp);
    if (fx.mp) m.mp = Math.min(hs.mp, m.mp + fx.mp);
    if (fx.cure) m.poison = false;
    addItem(st, it.id, -1);
    sfx('heal');
    s.ui.toast(`${CLASSES[m.id].hero}: HP ${m.hp}/${hs.hp}, MP ${m.mp}/${hs.mp}`);
  }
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
async function skillsMenu(s: Screen): Promise<FieldMenuResult['warp']> {
  const st = game();
  const ui = s.ui;
  const who = await pickHero(s, 'Skills', 'Whose skills?', (m) => m.hp > 0);
  if (who < 0) return;
  const caster = st.party[who];
  const name = CLASSES[caster.id].hero;
  let start = 0;
  for (;;) {
    // every skill is listed so it can be read; field spells can be cast from here
    const sk = [...heroSkills(caster), ...heroArts(st, caster.id)].map((id) => skillFor(st, id));
    if (!sk.length) {
      ui.toast(`${name} has no skills yet.`);
      return;
    }
    s.page(`${name}'s skills`, `MP ${caster.mp}/${heroStats(caster).mp}`);
    const host = s.box('body');
    const pick = await ui.choose(
      sk.map((k) => ({ label: k.name, right: k.tide && !k.mp ? (k.tide === 'dawn' ? 'Dawn' : 'Dusk') : `${k.mp} MP`, disabled: !!fieldBlock(k, caster), color: k.tide ? DAWN : undefined })),
      {
        host,
        infoHost: s.info(),
        start,
        tapSelects: true,
        action: 'Cast',
        info: (i) => ({ head: sk[i].name, text: sk[i].desc, facts: `${skillFacts(sk[i], caster.id).replace(/ (Usable in the field|Field menu only, not in battle)\.$/, '')} ${fieldBlock(sk[i], caster)}`.trim() }),
      },
    );
    if (pick < 0) return;
    start = pick;
    const k = sk[pick];
    if (k.id === 'teleport') {
      const towns = teleportTowns(st, MAPS[st.map]);
      s.page('Teleport', 'Where to?');
      const t = await ui.choose(towns.map((tw) => tw.name), { host: s.box('body fit') });
      if (t < 0) continue;
      caster.mp -= k.mp;
      sfx('heal');
      return arrival(towns[t]);
    }
    const targets = k.target === 'allies' ? st.party.filter((m) => m.hp > 0) : [];
    if (k.target === 'ally' || k.target === 'deadAlly') {
      const t = await pickHero(s, k.name, 'Cast it on whom?', (m) => (k.target === 'deadAlly' ? m.hp <= 0 : m.hp > 0));
      if (t < 0) continue;
      targets.push(st.party[t]);
    }
    caster.mp -= k.mp;
    for (const m of targets) {
      const hs = heroStats(m);
      if (k.kind === 'heal') m.hp = Math.min(hs.hp, m.hp + healAmount(k, caster));
      if (k.status === 'cure') m.poison = false;
      if (k.status === 'revive') m.hp = Math.max(1, Math.round(hs.hp * 0.4));
    }
    sfx('heal');
    ui.toast(targets.map((m) => `${CLASSES[m.id].hero}: HP ${m.hp}/${heroStats(m).hp}`).join('\n'));
  }
}

async function equipMenu(s: Screen) {
  const st = game();
  const ui = s.ui;
  const who = await pickHero(s, 'Equip', 'Whose gear?');
  if (who < 0) return;
  const m = st.party[who];
  const slots = ['weapon', 'armor', 'accessory'] as const;
  let start = 0;
  for (;;) {
    const cur = heroStats(m);
    s.page(CLASSES[m.id].hero, `${CLASSES[m.id].className}, level ${m.level}`);
    s.box('sheet').append(statGrid(m));
    const slot = await ui.choose(
      slots.map((sl) => ({ label: m.equip[sl] ? ITEMS[m.equip[sl]!].name : 'Nothing', sub: `${sl[0].toUpperCase()}${sl.slice(1)}`, icon: ICONS[sl], right: '›' })),
      { host: s.box('body fit'), start },
    );
    if (slot < 0) return;
    start = slot;
    const sl = slots[slot];
    const opts = Object.keys(st.inv).filter((i) => ITEMS[i]?.kind === sl && canEquip(m.id, i));
    const now = m.equip[sl];
    const ids: (string | undefined)[] = [undefined, ...opts];
    // each row shows the change to the slot's main stat; the box below has every stat that changes
    const main = sl === 'weapon' ? 'atk' : sl === 'armor' ? 'def' : null;
    const rows = ids.map((id) => {
      const label = id ? ITEMS[id].name : now ? `Take off ${ITEMS[now].name}` : 'Leave empty';
      const after = statsWith(m, sl, id);
      const keys: (keyof typeof cur)[] = main ? [main] : ['atk', 'def', 'mag', 'spd', 'hp', 'mp'];
      const parts = keys.filter((k) => after[k] !== cur[k]).map((k) => `${after[k] > cur[k] ? '+' : '−'}${Math.abs(after[k] - cur[k])} ${k.toUpperCase()}`);
      return { label, icon: id ? itemIcon(ITEMS[id]) : ICONS.close, right: parts.length ? parts.slice(0, 2).join(' ') + (parts.length > 2 ? '…' : '') : 'same' };
    });
    s.page(`${CLASSES[m.id].hero}'s ${sl}`, `Now: ${now ? ITEMS[now].name : 'nothing'}`);
    const host = s.box('body');
    const pick = await ui.choose(rows, {
      host,
      infoHost: s.info(),
      tapSelects: true,
      start: opts.length ? 1 : 0,
      action: (i) => (ids[i] ? 'Equip' : 'Remove'),
      info: (i) => {
        const id = ids[i];
        const change = !id && !now ? 'The slot is empty.' : delta(gearDelta(m, sl, id)) || 'No change.';
        return { head: id ? ITEMS[id].name : now ? 'Take it off' : 'Empty', text: id ? ITEMS[id].desc : now ? `Take off the ${ITEMS[now].name}.` : 'Leave the slot empty.', facts: change };
      },
    });
    if (pick < 0) continue;
    equip(st, m, sl, ids[pick]);
  }
}

function statGrid(m: Hero) {
  const s = heroStats(m);
  const g = h('div', 'stats');
  g.style.margin = '0';
  for (const [k, v] of [['ATK', s.atk], ['DEF', s.def], ['MAG', s.mag], ['SPD', s.spd]] as const) {
    const c = h('div');
    c.append(h('b', '', `${v}`), k);
    g.append(c);
  }
  return g;
}

/** Shard Attunement: see each shard's track and choose who carries it. */
async function shardsMenu(s: Screen) {
  const st = game();
  const ui = s.ui;
  let start = 0;
  for (;;) {
    const ids = shardsAtHand(st);
    if (!ids.length) {
      ui.toast('No shards recovered yet.');
      return;
    }
    s.page('Shards', 'Pieces of the Dawnshard');
    const r = await ui.choose(
      ids.map((id) => {
        const m = shardHolder(st, id);
        return { label: SHARDS[id].name, icon: ICONS.shards, sub: `${shardSp(st, id)} Shard Points`, right: m ? CLASSES[m.id].hero : 'No one', color: DAWN };
      }),
      { host: s.box('body fit'), start },
    );
    if (r < 0) return;
    start = r;
    const id = ids[r];
    // after the Dawnforge a board has two pages; open on the one the shard is working on
    const tier2 = !!st.party[0].tier2 && !!TIER2[id];
    let page: 1 | 2 = tier2 && nodesOpen(id, shardSp(st, id)) === SHARDS[id].nodes.length ? 2 : 1;
    for (;;) {
      const holder = shardHolder(st, id);
      s.page(page === 2 ? 'Tier 2' : 'Shard board');
      s.box('body sheet').append(shardCard(id, page));
      const flip = page === 1 ? 'See tier 2' : 'See tier 1';
      const opts = ['Attune to…', ...(tier2 ? [flip] : []), ...(holder ? ['Set it down'] : [])];
      const a = await ui.choose(opts, { host: s.box('body fit'), cols: opts.length > 2 ? 3 : 2 });
      if (a < 0) break;
      if (opts[a] === flip) {
        page = page === 1 ? 2 : 1;
        continue;
      }
      if (opts[a] === 'Set it down') {
        attune(st, id, null);
        sfx('cancel');
        continue;
      }
      // Resonance: list each hero with the skill they would draw out; the card above previews their version
      s.page('Attune to…', SHARDS[id].name);
      const card = s.box('body sheet');
      const who = await ui.choose(
        st.party.map((p) => ({ label: CLASSES[p.id].hero, right: (page === 2 ? tier2For(id, p.id) : nodesFor(id, p.id))[2].name, color: p === holder ? DAWN : undefined })),
        { host: s.box('body fit'), infoHost: undefined, tapSelects: true, start: Math.max(0, holder ? st.party.indexOf(holder) : 0), onMove: (i) => card.replaceChildren(shardCard(id, page, st.party[i].id)) },
      );
      if (who < 0) continue;
      const m = st.party[who];
      const had = m.attuned && m.attuned.id !== id ? SHARDS[m.attuned.id].name : null;
      attune(st, id, m.id);
      sfx('holy');
      ui.toast(`${CLASSES[m.id].hero} attuned to the ${SHARDS[id].name}${had ? ` (set down the ${had})` : ''}.`, 2200);
    }
  }
}

/** One shard: blurb, Shard Points and six nodes (page 2: nodes 7 to 11 and the hero's own), as `preview` would have it. */
function shardCard(id: string, page: 1 | 2, preview?: string) {
  const st = game();
  const def = SHARDS[id];
  const sp = shardSp(st, id);
  const two = page === 2;
  const holder = shardHolder(st, id);
  const who = preview ?? holder?.id;
  const nodes = two ? tier2For(id, who) : nodesFor(id, who);
  const heart = !!who && !!allHeroes(st).find((m) => m.id === who)?.heart;
  const full = nodesOpen(id, sp) + (st.party[0].tier2 ? tier2Open(id, sp) : 0);
  const open = two ? tier2Open(id, sp) : nodesOpen(id, sp);
  const card = h('div');
  const top = card.appendChild(h('div', 'shard-top'));
  const t = top.appendChild(h('h3', '', two ? `${def.name}, tier 2` : def.name));
  t.append(h('small', '', preview ? `as ${CLASSES[preview].hero}` : holder ? CLASSES[holder.id].hero : 'Not attuned'));
  top.append(h('p', '', def.blurb));
  const next = [...def.nodes, ...(st.party[0].tier2 ? TIER2[id].nodes : [])][full];
  const pts = top.appendChild(h('div', 'stat'));
  pts.append(h('span', '', 'Shard Points'), h('i', '', next ? `${sp} / ${next.sp}` : `${sp}, complete`), bar(sp, next ? next.sp : sp || 1));
  nodes.forEach((n, i) => {
    // the last node of tier 2 is the hero's own: it opens with their quest, not with Shard Points
    const mine = two && i === 5;
    const got = mine ? heart : i < open;
    const own = !!who && !!def.resonance?.[who] && (i === 2 || i === 5);
    const e = card.appendChild(h('div', `node${got ? ' got' : ''}${own ? ' own' : ''}`));
    e.append(h('b', '', n.name));
    if (own) e.append(h('em', '', `${CLASSES[who!].hero}'s own`));
    e.append(h('span', '', mine && !heart ? `${CLASSES[who!]?.hero ?? 'Its bearer'}'s own quest opens this` : n.desc));
  });
  return card;
}

/** Quest log: side quests and bounties taken on, open first; the box below says where to go next. */
async function questsMenu(s: Screen) {
  const log = questLog(game());
  if (!log.length) {
    s.ui.toast('No quests yet.\nTownsfolk and boards will have work.', 2200);
    return;
  }
  const open = log.filter((e) => e.state !== 'done').length;
  s.page('Quests', `${open} open`);
  const host = s.box('body');
  const infoHost = s.info();
  let start = 0;
  for (;;) {
    // tapping a row describes it below; tapping it again does nothing more, Back closes
    const r = await s.ui.choose(
      log.map((e) => ({ label: e.title, right: questTag(e), color: e.state === 'done' ? DONE : e.state === 'report' ? DAWN : undefined })),
      { host, infoHost, start, tapSelects: true, info: (i) => ({ head: log[i].title, text: log[i].step, facts: `From ${log[i].from}` }) },
    );
    if (r < 0) return;
    start = r;
  }
}

async function statusMenu(s: Screen, who = -1) {
  const st = game();
  if (who < 0) who = await pickHero(s, 'Status', 'Look at whom?');
  if (who < 0) return;
  const m = st.party[who];
  const cls = CLASSES[m.id];
  const hs = heroStats(m);
  s.page('Status');
  const p = s.box('body sheet');
  const top = p.appendChild(h('div', 'hero-top'));
  top.appendChild(h('div', 'pedestal')).append(figure(cls.look, 96));
  const bio = top.appendChild(h('div'));
  bio.append(h('h3', '', cls.hero), h('p', '', `${cls.className}, level ${m.level}`), h('p', '', cls.bio));
  const bars = p.appendChild(h('div', 'bars'));
  bars.style.cssText = 'width:100%;grid-template-columns:1fr 1fr;gap:14px';
  bars.append(stat('HP', m.hp, hs.hp), stat('MP', m.mp, hs.mp, 'mp'));
  const g = statGrid(m);
  g.style.margin = '';
  p.append(g);
  const xp = p.appendChild(h('div', 'stat'));
  xp.style.cssText = 'grid-template-columns:auto 1fr;margin-bottom:14px';
  xp.append(h('span', '', 'Next level'), h('i', '', xpLeft(st, m)), bar(Math.min(m.xp, xpToNext(m.level)), xpToNext(m.level), 'mp'));
  const dl = p.appendChild(h('dl'));
  const line = (k: string, v: string) => dl.append(h('dt', '', k), h('dd', '', v));
  const gear = (id?: string) => (id ? ITEMS[id].name : 'None');
  line('Weapon', gear(m.equip.weapon));
  line('Armor', gear(m.equip.armor));
  line('Accessory', gear(m.equip.accessory));
  line('Attuned', m.attuned ? `${SHARDS[m.attuned.id].name} (${m.attuned.sp} SP)` : 'None');
  line('Skills', heroSkills(m).map((k) => SKILLS[k].name).join(', ') || 'None yet');
  await new Promise<void>((resolve) => {
    const pop = s.ui.modal((k) => {
      if (k === 'up' || k === 'down') return p.scrollBy({ top: k === 'up' ? -80 : 80 });
      if (k !== 'cancel' && k !== 'ok') return;
      sfx('cancel');
      pop();
      resolve();
    });
  });
}

const VIEWS: [string, number][] = [['Close', 0.85], ['Normal', 1], ['Far', 1.25], ['Farthest', 1.5]];
/** The named view closest to a pinched one. */
const near = (v = 1) => VIEWS.reduce((b, o, k) => (Math.abs(o[1] - v) < Math.abs(VIEWS[b][1] - v) ? k : b), 0);

async function settingsMenu(s: Screen) {
  let start = 0;
  for (;;) {
    const c = settings();
    const on = (b: boolean) => (b ? 'On' : 'Off');
    s.page('Settings');
    const r = await s.ui.choose(
      [
        { label: 'Music', right: on(c.music) },
        { label: 'Sound', right: on(c.sound) },
        { label: 'Text speed', right: ['Slow', 'Normal', 'Fast', 'Instant'][c.textSpeed] },
        { label: 'Party bar', sub: 'The party strip while exploring', right: on(c.partyBar) },
        { label: 'Minimap', sub: 'The map in the corner; tap it to enlarge', right: on(c.minimap !== false) },
        { label: 'View', sub: 'How far you see; pinching the screen also works', right: VIEWS[near(c.view)][0] },
        { label: 'Battery saver', sub: 'Fewer frames, no blur, simple shadows', right: on(!!c.saver) },
        ...(isVisiting() ? [] : [{ label: 'Look', sub: 'Carry on from here in the original 2D', right: 'HD-2D' }]),
      ],
      { host: s.box('body fit'), start },
    );
    if (r < 0) return;
    start = r;
    if (r === 0) updateSettings({ music: !c.music });
    if (r === 1) updateSettings({ sound: !c.sound });
    if (r === 2) updateSettings({ textSpeed: (c.textSpeed + 1) % 4 });
    if (r === 3) updateSettings({ partyBar: !c.partyBar });
    if (r === 4) updateSettings({ minimap: c.minimap === false });
    if (r === 5) updateSettings({ view: VIEWS[(near(c.view) + 1) % VIEWS.length][1] });
    if (r === 6) updateSettings({ saver: !c.saver });
    if (r === 7 && (await s.ui.ask('Switch to the original 2D look? The game autosaves and carries on from this spot.'))) {
      if (autosave(game())) {
        await s.ui.fade(true, 250);
        switchLook(1, '2d', true);
        return new Promise(() => {}); // the page is on its way out
      }
      s.ui.toast('Could not save, so nothing was switched.');
    }
  }
}
