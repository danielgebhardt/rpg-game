/** The menu opened from the map: items, skills, equipment, shards, status, quests, save, settings. */
import { CLASSES, xpToNext } from '../../core/data/classes';
import { heroArts, skillFor } from '../../core/data/bonds';
import { ITEMS, type Item } from '../../core/data/items';
import { MAPS, type Dir } from '../../core/data/maps';
import { SHARDS, TIER2, nodesFor, nodesOpen, tier2For, tier2Open } from '../../core/data/shards';
import { SKILLS, type Skill } from '../../core/data/skills';
import { skillFacts } from '../../core/data/skillinfo';
import { sfx } from '../../core/game/audio';
import { questLog, questTag, type QuestEntry } from '../../core/game/quests';
import { changes, DODGE_TEXT, gain, longChanges, shortChanges } from '../../core/game/gear';
import { CONTROLS } from '../../core/game/keys';
import { castInField, itemBlock, itemNoNeed, skillNoNeed, skillWasted, useItem } from '../../core/game/useitem';
import { quickHeal, quickHealMessage, quickHealUnlocked } from '../../core/game/quickheal';
import { game, settingRows, settings, updateSettings } from '../../core/game/session';
import { switchLook } from '../../core/look';
import { allHeroes, attune, autosave, canEquip, equip, heroSkills, heroStats, isVisiting, saveGame, shardHolder, shardsAtHand, shardSp, xpLeft, type Hero } from '../../core/game/state';
import { arrival, teleportBlock, teleportTowns } from '../../core/game/teleport';
import { ICONS, type IconName } from './icons';
import { bar, heroRows, Screen, stat } from './screen';
import { figure } from './sprites';
import { delta } from './shop';
import { h, TAB, type UI } from './ui';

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
const DONE = 0xa39d95;
const GOOD = 0xa5dc7c;
const BAD = 0xf0907a;

export async function openFieldMenu(ui: UI, place: string): Promise<FieldMenuResult> {
  const st = game();
  sfx('confirm');
  const s = new Screen(ui);
  try {
    let start = 0;
    for (;;) {
      s.page(place, '', `Time ${fmtTime(st.playtime)}`);
      // messages at the foot, clear of the party's HP
      ui.root.classList.add('home');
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
      ui.root.classList.remove('home');
      if (tapped >= 0) {
        await statusMenu(s, tapped);
        continue;
      }
      if (r < 0) return {};
      start = r;
      if (['Quick Heal', 'Save'].includes(opts[r][0])) ui.root.classList.add('home');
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
    ui.root.classList.remove('home');
    s.close();
  }
}

/** Choose a hero from full party cards. `why` says why one can't be picked ('' if they can). */
function pickHero(s: Screen, title: string, sub = '', why?: (m: Hero) => string) {
  s.page(title, sub);
  const rows = heroRows(why);
  return s.ui.choose(rows, { host: s.box('body fit'), start: Math.max(0, rows.findIndex((r) => !r.disabled)) });
}

const ORDER = ['use', 'weapon', 'armor', 'accessory', 'key'];
export const itemIcon = (it: Item) => ICONS[({ use: 'item', weapon: 'weapon', armor: 'armor', accessory: 'accessory', key: 'key' } as const)[it.kind]];

async function itemsMenu(s: Screen) {
  const st = game();
  let start = 0;
  const view = { top: 0 };
  for (;;) {
    const ids = Object.keys(st.inv).filter((i) => ITEMS[i]);
    ids.sort((a, b) => ORDER.indexOf(ITEMS[a].kind) - ORDER.indexOf(ITEMS[b].kind));
    if (!ids.length) {
      s.ui.toast('Your bag is empty.');
      return;
    }
    s.page('Items');
    const host = s.box('body');
    const why = (it: Item) => itemBlock(st, it);
    const pick = await s.ui.choose(
      ids.map((i) => ({ label: ITEMS[i].name, right: `×${st.inv[i]}`, icon: itemIcon(ITEMS[i]), disabled: !!why(ITEMS[i]) })),
      { host, infoHost: s.info(), start, view, tapSelects: true, action: 'Use', info: (i) => ({ head: ITEMS[ids[i]].name, text: ITEMS[ids[i]].desc, facts: why(ITEMS[ids[i]]) }) },
    );
    if (pick < 0) return;
    start = pick;
    const it = ITEMS[ids[pick]];
    const who = await pickHero(s, it.name, 'Use it on whom?', (m) => itemNoNeed(it, m));
    if (who < 0) continue;
    const said = useItem(st, it, st.party[who]);
    sfx(said ? 'heal' : 'bump');
    if (said) s.ui.toast(said);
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
  if (caster.hp <= 0) return `${CLASSES[caster.id].hero} has fallen.`;
  if (caster.mp < s.mp) return 'Not enough MP.';
  return s.id === 'teleport' ? '' : skillWasted(game(), s);
}

/** The field Skills list. Returns where to go if a Teleport was cast. */
async function skillsMenu(s: Screen): Promise<FieldMenuResult['warp']> {
  const st = game();
  const ui = s.ui;
  const who = await pickHero(s, 'Skills', 'Whose skills?');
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
      const t = await pickHero(s, k.name, 'Cast it on whom?', (m) => skillNoNeed(k, m));
      if (t < 0) continue;
      targets.push(st.party[t]);
    }
    const said = castInField(k, caster, targets);
    sfx('heal');
    ui.toast(said);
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
    s.page(CLASSES[m.id].hero, `${CLASSES[m.id].className}, level ${m.level}`);
    s.box('sheet').append(statGrid(m));
    const slot = await ui.choose(
      slots.map((sl) => ({ label: m.equip[sl] ? ITEMS[m.equip[sl]!].name : 'Nothing', sub: `${sl[0].toUpperCase()}${sl.slice(1)}`, icon: ICONS[sl], right: '›' })),
      { host: s.box('body fit'), start },
    );
    if (slot < 0) return;
    start = slot;
    const sl = slots[slot];
    const now = m.equip[sl];
    // the best for this hero first, then the empty slot
    const opts = Object.keys(st.inv).filter((i) => ITEMS[i]?.kind === sl && canEquip(m.id, i));
    const worth = new Map(opts.map((i) => [i, gain(m, sl, i)]));
    opts.sort((a, b) => worth.get(b)! - worth.get(a)!);
    const ids: (string | undefined)[] = [...opts, undefined];
    // each row shows what changes most for this hero; the box below has every stat that changes
    const rows = ids.map((id) => {
      const g = id ? worth.get(id)! : gain(m, sl, id);
      return { label: id ? ITEMS[id].name : now ? `Take off ${ITEMS[now].name}` : 'Leave empty', icon: id ? itemIcon(ITEMS[id]) : ICONS.close, right: shortChanges(changes(m, sl, id), 2).replace(/ (?=[+-])/g, ', ').replaceAll('-', '−') || 'same', rightColor: g > 0.01 ? GOOD : g < -0.01 ? BAD : undefined };
    });
    s.page(`${CLASSES[m.id].hero}'s ${sl}`, `Now: ${now ? ITEMS[now].name : 'nothing'}`);
    const host = s.box('body');
    const pick = await ui.choose(rows, {
      host,
      infoHost: s.info(),
      tapSelects: true,
      action: (i) => (ids[i] ? 'Equip' : 'Remove'),
      info: (i) => {
        const id = ids[i];
        const change = !id && !now ? 'The slot is empty.' : delta(longChanges(changes(m, sl, id))) || 'No change.';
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

/** The tabs of the quest log. */
const QUEST_TABS: { name: string; has: (e: QuestEntry) => boolean }[] = [
  { name: 'Quests', has: (e) => e.kind === 'quest' && e.state !== 'done' },
  { name: 'Bounties', has: (e) => e.kind === 'bounty' && e.state !== 'done' },
  { name: 'Done', has: (e) => e.state === 'done' },
];

/** Quest log: side quests and bounties taken on, a tab for each; the box below says where to go next. */
async function questsMenu(s: Screen) {
  const log = questLog(game());
  if (!log.length) {
    s.ui.toast('No quests yet.\nTownsfolk and boards will have work.', 2200);
    return;
  }
  const open = log.filter((e) => e.state !== 'done').length;
  const lists = QUEST_TABS.map((t) => log.filter(t.has));
  let tab = Math.max(0, lists.findIndex((l) => l.length));
  let start = 0;
  for (;;) {
    const list = lists[tab];
    s.page('Quests', `${open} open`);
    // tapping a row describes it below; tapping it again does nothing more, Back closes
    const r = await s.ui.choose(
      list.map((e) => ({ label: e.title, right: e.state === 'report' ? questTag(e) : undefined, rightColor: DAWN })),
      { host: s.box('body'), infoHost: s.info(), start, tapSelects: true, tabs: { names: QUEST_TABS.map((t, i) => (i < 2 && lists[i].length ? `${t.name} ${lists[i].length}` : t.name)), at: tab, dim: lists.map((l) => !l.length), none: 'Nothing here.' }, info: (i) => ({ head: list[i].title, text: list[i].step, facts: `From ${list[i].from}` }) },
    );
    if (r < 0) return;
    if (r >= TAB) {
      tab = r - TAB;
      start = 0;
    } else start = r;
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
  p.append(g, h('p', 'stat-note', DODGE_TEXT));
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
  await closed(s, p);
}

/** Waits until a page that is only read is closed; up and down scroll it. */
function closed(s: Screen, p: HTMLElement) {
  return new Promise<void>((resolve) => {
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
  const view = { top: 0 };
  for (;;) {
    const c = settings();
    const on = (b: boolean) => (b ? 'On' : 'Off');
    s.page('Settings');
    const rows = [
      ...settingRows(),
      { label: 'Minimap', sub: 'The map in the corner; tap it to enlarge', right: on(c.minimap !== false), next: () => ({ minimap: c.minimap === false }) },
      { label: 'View', sub: 'How far you see; pinching the screen also works', right: VIEWS[near(c.view)][0], next: () => ({ view: VIEWS[(near(c.view) + 1) % VIEWS.length][1] }) },
      { label: 'Battery saver', sub: 'Fewer frames, no blur, simple shadows', right: on(!!c.saver), next: () => ({ saver: !c.saver }) },
      ...(isVisiting() ? [] : [{ label: 'Look', sub: 'Carry on from here in the original 2D', right: 'HD-2D' }]),
      { label: 'Controls', sub: 'Every tap and key', right: '›' },
    ];
    const r = await s.ui.choose(rows, { host: s.box('body fit'), start, view });
    if (r < 0) return;
    start = r;
    const row = rows[r];
    if ('next' in row && row.next) updateSettings(row.next());
    else if (row.label === 'Controls') await controlsPage(s);
    else if (await s.ui.ask('Switch to the original 2D look? The game autosaves and carries on from this spot.')) {
      if (autosave(game())) {
        await s.ui.fade(true, 250);
        switchLook(1, '2d', true);
        return new Promise(() => {}); // the page is on its way out
      }
      s.ui.toast('Could not save, so nothing was switched.');
    }
  }
}

/** Every tap and key, on one page. */
async function controlsPage(s: Screen) {
  s.page('Controls');
  const p = s.box('body fit sheet');
  for (const { head, lines } of CONTROLS) {
    p.append(h('h4', 'sec', head));
    const dl = p.appendChild(h('dl', 'keys'));
    for (const [what, does] of lines) dl.append(h('dt', '', what), h('dd', '', does));
  }
  p.append(h('p', 'stat-note', 'Pinch the screen, or turn the wheel while walking, to see more or less of the world.'));
  await closed(s, p);
}
