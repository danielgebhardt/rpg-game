/** The menu opened from the map: items, skills, equipment, shards, status, quests, save, settings. */
import { CLASSES, xpToNext } from '../../core/data/classes';
import { heroArts, skillFor } from '../../core/data/bonds';
import { ITEMS, type Item } from '../../core/data/items';
import { MAPS, type Dir } from '../../core/data/maps';
import { SHARDS, TIER2, nodesFor, nodesOpen, tier2For, tier2Open } from '../../core/data/shards';
import { SKILLS, type Skill } from '../../core/data/skills';
import { skillFacts } from '../../core/data/skillinfo';
import { sfx } from '../../core/game/audio';
import { bagList, BAG_TABS, betterSlots, freeShards, gearOptions, healKnown, healPreview, heroBonds, heroNote, heroStrengths, leftWith, mapStops, nextStep, partySpot, rewards, shardLine, SLOT_NAME, SLOTS, traveller, travelBlock, wear, wearBest, type GearOption } from '../../core/game/menudata';
import { FOE_ICONS, HERO_ICONS, iconMet, lessons } from '../../core/data/help';
import { cellAt } from '../../core/world/legend';
import { questLog, questTag, type QuestEntry } from '../../core/game/quests';
import { betterFor, betterForText, changes, DODGE_TEXT, hasRule, isGear, longChanges, shortChanges, TWICE, wornRule, type Slot } from '../../core/game/gear';
import { CONTROLS } from '../../core/game/keys';
import { castInField, itemBlock, itemNoNeed, skillNoNeed, seedText, skillWasted, useItem } from '../../core/game/useitem';
import { quickHeal, quickHealMessage } from '../../core/game/quickheal';
import { game, settingRows, settings, updateSettings } from '../../core/game/session';
import { switchLook } from '../../core/look';
import { allHeroes, attune, autosave, canEquip, equip, heroSkills, heroStats, isVisiting, shardHolder, shardsAtHand, shardSp, xpLeft, type Hero } from '../../core/game/state';
import { arrival } from '../../core/game/teleport';
import { ICONS, STATUS_ICONS } from './icons';
import { savesMenu } from './saves';
import { mapPicture } from './minimap';
import { bar, HERO, heroCard, heroRows, Screen, stat } from './screen';
import { figure } from './sprites';
import { delta, parts, same } from './shop';
import { h, TAB, type Row, type Tabs, type UI } from './ui';

export function fmtTime(sec: number) {
  const hr = Math.floor(sec / 3600);
  const m = Math.floor((sec % 3600) / 60);
  return `${hr}:${String(m).padStart(2, '0')}`;
}

/** Where the field menu sends the party when it closes (a Teleport), if anywhere. */
export interface FieldMenuResult {
  warp?: { to: string; x: number; y: number; dir: Dir };
  /** back to the title screen */
  title?: boolean;
}

const DAWN = 0xffe08a;
const GOOD = 0xa5dc7c;

/** Where the menu was left, so it opens there again: a hero's tab, and the row of the main menu. */
const left = { tab: 0, row: '' };

export async function openFieldMenu(ui: UI, place: string): Promise<FieldMenuResult> {
  const st = game();
  sfx('confirm');
  const s = new Screen(ui, true);
  try {
    for (;;) {
      s.page(place, '', `Time ${fmtTime(st.playtime)}`, false);
      // messages at the foot, clear of the party's HP
      ui.root.classList.add('home');
      nextBox(s);
      const party = s.box('party');
      const heal = healPreview(st);
      const free = freeShards(st).length;
      const paid = rewards(st);
      const opts: (Row & { label: string })[] = [
        ...(healKnown(st) ? [{ label: 'Heal all', icon: ICONS.heal, right: heal.mp ? `${heal.mp} MP` : '', disabled: !!heal.why }] : []),
        { label: 'Map & travel', icon: ICONS.map },
        { label: 'Items', icon: ICONS.item },
        { label: 'Shards', icon: ICONS.shards, tag: free ? `${free}` : undefined },
        { label: 'Quests', icon: ICONS.quests, tag: paid ? `${paid}` : undefined },
        { label: 'Save', icon: ICONS.save },
        { label: 'Settings', icon: ICONS.settings },
        { label: 'Help', icon: ICONS.help },
      ];
      const heroes = st.party.map((m): Row => ({ label: CLASSES[m.id].hero, el: heroCard(m, '', heroNote(st, m)), host: party }));
      const n = heroes.length;
      const at = opts.findIndex((o) => o.label === left.row && !o.disabled);
      const r = await s.choose([...heroes, ...opts], { host: s.box('body fit'), cls: 'menu-grid', cols: 2, start: n + Math.max(0, at), refuse: () => ui.toast(heal.why) });
      ui.root.classList.remove('home');
      if (r < 0) return {};
      if (r < n) {
        await heroPage(s, r);
        continue;
      }
      const pick = opts[r - n].label;
      left.row = pick;
      if (pick === 'Heal all') ui.root.classList.add('home');
      switch (pick) {
        case 'Heal all': {
          const res = quickHeal(st);
          sfx(res.casts.length ? 'heal' : 'bump');
          ui.toast(quickHealMessage(res), 2200);
          break;
        }
        case 'Map & travel': {
          const warp = await mapPage(s);
          if (warp) return { warp };
          break;
        }
        case 'Items':
          await itemsMenu(s);
          break;
        case 'Shards':
          await shardsMenu(s);
          break;
        case 'Quests':
          await questsMenu(s);
          break;
        case 'Save':
          s.page('Save');
          if (await savesMenu(ui)) return { title: true };
          break;
        case 'Settings':
          await settingsMenu(s);
          break;
        case 'Help':
          await helpPage(s);
          break;
      }
    }
  } finally {
    ui.root.classList.remove('home');
    s.close();
  }
}

/** Where the story goes next. */
function nextBox(s: Screen) {
  const next = nextStep(game());
  s.box('next').append(h('b', '', 'Next'), next.step, h('small', '', `Where: ${next.place}`));
}

/** Choose a hero from full party cards. `why` says why one can't be picked ('' if they can). */
function pickHero(s: Screen, title: string, sub = '', why?: (m: Hero) => string, note?: (m: Hero) => string) {
  s.page(title, sub);
  const rows = heroRows((m) => why?.(m) ?? '', note);
  return s.choose(rows, { host: s.box('body fit'), start: Math.max(0, rows.findIndex((r) => !r.disabled)) });
}

export const itemIcon = (it: Item) => ICONS[({ use: 'item', weapon: 'weapon', armor: 'armor', accessory: 'accessory', key: 'key' } as const)[it.kind]];

/** The bag: a tab for things to use, one for gear and one for key items. */
async function itemsMenu(s: Screen) {
  const st = game();
  let start = 0;
  let tab = 0;
  const view = { top: 0 };
  for (;;) {
    const ids = bagList(st, tab);
    s.page('Items');
    const why = (it: Item) => (isGear(it) ? (st.party.some((m) => canEquip(m.id, it.id)) ? '' : 'Nobody here can wear it.') : itemBlock(st, it));
    const pick = await s.choose(
      ids.map((i) => ({ label: ITEMS[i].name, right: `×${st.inv[i]}`, icon: itemIcon(ITEMS[i]), disabled: tab < 2 && !!why(ITEMS[i]), tag: betterFor(st, i).length ? 'Better' : undefined })),
      {
        host: s.box('body'),
        infoHost: s.info(),
        start,
        view,
        tapSelects: true,
        tabs: { names: BAG_TABS.map((t) => t.name), at: tab, dim: BAG_TABS.map((_, i) => !bagList(st, i).length), none: BAG_TABS[tab].none },
        action: ['Use', 'Equip', ''][tab],
        info: (i) => ({ head: ITEMS[ids[i]].name, text: ITEMS[ids[i]].desc, facts: tab === 2 ? '' : why(ITEMS[ids[i]]) || betterForText(st, ids[i]) }),
      },
    );
    if (pick < 0) return;
    if (pick >= TAB) {
      tab = pick - TAB;
      start = view.top = 0;
      continue;
    }
    start = pick;
    const it = ITEMS[ids[pick]];
    if (it.kind === 'key') continue;
    if (isGear(it)) {
      const slot = it.kind;
      const who = await pickHero(s, it.name, 'Who puts it on?', (m) => (canEquip(m.id, it.id) ? '' : "Can't wear this"), (m) => comma(shortChanges(changes(m, slot, it.id), 2)) || 'Same as now');
      if (who >= 0 && equip(st, st.party[who], slot, it.id)) {
        sfx('confirm');
        s.ui.toast(`${CLASSES[st.party[who].id].hero} puts on the ${it.name}.`);
      }
      continue;
    }
    const who = await pickHero(s, it.name, 'Use it on whom?', (m) => itemNoNeed(it, m));
    if (who < 0) continue;
    if (it.effect?.grow) {
      // gone for good, so there is a look at it first
      const name = CLASSES[st.party[who].id].hero;
      s.page(it.name, `${name}: ${delta(seedText(it, st.party[who]))}`);
      if ((await s.choose([`Give it to ${name}`, 'Not now'], { host: s.box('body fit') })) !== 0) continue;
    }
    const said = useItem(st, it, st.party[who]);
    sfx(said ? 'heal' : 'bump');
    if (said) s.ui.toast(said);
  }
}

/** Why a skill can't be cast from the field menu, or '' if it can. */
function fieldBlock(s: Skill, caster: Hero) {
  if (!s.field) return s.pair ? 'Dawn Arts are used in battle, at Dawn.' : 'Only in battle.';
  if (s.id === 'teleport') return 'Open Map & travel in the menu to use it.';
  if (caster.hp <= 0) return `${CLASSES[caster.id].hero} has fallen.`;
  if (caster.mp < s.mp) return 'Not enough MP.';
  return skillWasted(game(), s);
}

const HERO_TABS = ['Gear', 'Skills', 'Status'];
const comma = (t: string) => t.replace(/ (?=[+-])/g, ', ').replaceAll('-', '−');

/** One hero: what they wear, what they can do and how they are, a tab each. The row of faces turns to the others. */
async function heroPage(s: Screen, who: number) {
  const st = game();
  const start = [0, 0, 0];
  for (;;) {
    const m = st.party[who];
    const cls = CLASSES[m.id];
    s.page(cls.hero, `${cls.className}, level ${m.level}`);
    s.heroes(who);
    const tabs = { names: HERO_TABS, at: left.tab };
    const r = await [gearTab, skillsTab, statusTab][left.tab](s, m, tabs, start);
    if (r < 0) return;
    if (r >= HERO) {
      if (r !== HERO + who) start.fill(0);
      who = r - HERO;
    } else if (r >= TAB) left.tab = r - TAB;
  }
}
type HeroTab = (s: Screen, m: Hero, tabs: Tabs, start: number[]) => Promise<number>;

const gearTab: HeroTab = async (s, m, tabs, start) => {
  const st = game();
  const better = betterSlots(st, m);
  const rows: Row[] = SLOTS.map((sl) => ({ label: m.equip[sl] ? ITEMS[m.equip[sl]!].name : 'Nothing', sub: SLOT_NAME[sl], icon: ICONS[sl], right: better.includes(sl) ? 'Better in bag ›' : '›', rightColor: better.includes(sl) ? GOOD : undefined }));
  const shards = shardsAtHand(st).length > 0;
  if (shards) rows.push({ label: m.attuned ? SHARDS[m.attuned.id].name : 'No shard', sub: m.attuned ? `Shard, ${m.attuned.sp} points` : 'Shard', icon: ICONS.shards, right: !m.attuned && freeShards(st).length ? 'One is free ›' : '›', rightColor: !m.attuned && freeShards(st).length ? GOOD : undefined });
  rows.push({ label: 'Best gear', cls: 'act-row', disabled: !better.length });
  const r = await s.choose(rows, { host: s.box('body fit'), start: start[0], tabs, head: statGrid(m) });
  if (r < 0 || r >= TAB) return r;
  start[0] = r;
  if (rows[r].label === 'Best gear') {
    const on = wearBest(st, m);
    s.ui.toast(`${CLASSES[m.id].hero} puts on ${list(on)}.`, 2400);
    start[0] = 0;
    return TAB;
  }
  return r < SLOTS.length ? slotPage(s, st.party.indexOf(m), SLOTS[r]) : shardPage(s, st.party.indexOf(m));
};
const list = (n: string[]) => (n.length > 1 ? `${n.slice(0, -1).join(', ')} and ${n[n.length - 1]}` : n[0]);

/** What a hero could wear in one slot, best first, with what the others are wearing. Resolves as the page to show next (see `heroPage`). */
async function slotPage(s: Screen, who: number, sl: Slot): Promise<number> {
  const st = game();
  for (;;) {
    const m = st.party[who];
    const now = m.equip[sl];
    const opts = gearOptions(st, m, sl);
    const owner = (o: GearOption) => (o.from && o.from !== m ? CLASSES[o.from.id].hero : '');
    const rows = opts.map((o): Row => ({
      label: o.id ? ITEMS[o.id].name : now ? 'Take it off' : 'Leave it empty',
      sub: o.from === m ? 'Wearing' : owner(o) ? `${owner(o)} is wearing it` : undefined,
      icon: o.id ? itemIcon(ITEMS[o.id]) : ICONS.close,
      parts: changes(m, sl, o.id).length ? parts(changes(m, sl, o.id)) : same(o.gain),
    }));
    s.page(`${CLASSES[m.id].hero}'s ${sl}`, `Now: ${now ? ITEMS[now].name : 'nothing'}`);
    s.heroes(who);
    const r = await s.choose(rows, {
      host: s.box('body'),
      infoHost: s.info(),
      tapSelects: true,
      action: (i) => (opts[i].from === m || opts[i].id === now ? '' : !opts[i].id ? 'Remove' : owner(opts[i]) ? 'Swap' : 'Equip'),
      info: (i) => {
        const o = opts[i];
        const change = o.id === now ? '' : delta(longChanges(changes(m, sl, o.id))) || 'No change.';
        const other = o.from && o.from !== m ? leftWith(m, sl, o.from) : undefined;
        const swap = owner(o) ? `${owner(o)} gets ${other ? `the ${ITEMS[other].name}` : 'nothing'} in return.` : '';
        return { head: o.id ? ITEMS[o.id].name : rows[i].label, text: o.id ? ITEMS[o.id].desc : now ? `Back in the bag goes the ${ITEMS[now].name}.` : 'Nothing in this slot.', facts: [change, swap, o.id !== now && hasRule(m, sl, o.id) ? TWICE : ''].filter(Boolean).join('\n') };
      },
    });
    if (r >= HERO) {
      // the same slot, on somebody else
      who = r - HERO;
      continue;
    }
    if (r >= 0) wear(st, m, sl, opts[r]);
    return s.closing ? -1 : HERO + who;
  }
}

/** Which shard a hero carries: each one as it would be in their hands. */
async function shardPage(s: Screen, who: number): Promise<number> {
  const st = game();
  for (;;) {
    const m = st.party[who];
    const ids = shardsAtHand(st);
    s.page(`${CLASSES[m.id].hero}'s shard`, `Now: ${m.attuned ? SHARDS[m.attuned.id].name : 'none'}`);
    s.heroes(who);
    const card = s.box('body sheet');
    const show = (i: number) => card.replaceChildren(...(ids[i] ? [shardCard(ids[i], pageOf(ids[i]), m.id)] : [h('p', 'none', 'Carry no shard.')]));
    const r = await s.choose(
      [...ids.map((id): Row => ({ label: SHARDS[id].name, color: DAWN, right: shardHolder(st, id) ? (shardHolder(st, id) === m ? 'Carrying' : CLASSES[shardHolder(st, id)!.id].hero) : 'Free' })), ...(m.attuned ? [{ label: 'Set it down' }] : [])],
      {
        host: s.box('body fit'), infoHost: s.box('info slim'), tapSelects: true, action: (i) => (!ids[i] ? 'Set down' : ids[i] === m.attuned?.id ? '' : 'Attune'), info: (i) => {
          const h = ids[i] ? shardHolder(st, ids[i]) : m;
          return { text: h === m ? 'Carrying it now.' : h ? `${CLASSES[h.id].hero} is carrying it.` : 'Nobody is carrying it.' };
        }, start: Math.max(0, m.attuned ? ids.indexOf(m.attuned.id) : ids.findIndex((id) => !shardHolder(st, id))), onMove: show,
      },
    );
    if (r >= HERO) {
      who = r - HERO;
      continue;
    }
    if (r >= 0 && ids[r] !== m.attuned?.id) {
      if (ids[r]) giveShard(s, ids[r], m);
      else {
        attune(st, m.attuned!.id, null);
        sfx('cancel');
      }
    }
    return s.closing ? -1 : HERO + who;
  }
}

function giveShard(s: Screen, id: string, m: Hero) {
  const had = m.attuned && m.attuned.id !== id ? SHARDS[m.attuned.id].name : null;
  attune(game(), id, m.id);
  sfx('holy');
  s.ui.toast(`${CLASSES[m.id].hero} attuned to the ${SHARDS[id].name}${had ? ` (set down the ${had})` : ''}.`, 2200);
}

const skillsTab: HeroTab = async (s, m, tabs, start) => {
  const st = game();
  // every skill is listed so it can be read; field spells can be cast from here
  const sk = [...heroSkills(m), ...heroArts(st, m.id)].map((id) => skillFor(st, id));
  const pick = await s.choose(
    sk.map((k) => ({ label: k.name, right: k.tide && !k.mp ? (k.tide === 'dawn' ? 'Dawn' : 'Dusk') : `${k.mp} MP`, disabled: !!fieldBlock(k, m), plain: m.hp > 0 && m.mp >= k.mp, color: k.tide ? DAWN : undefined })),
    {
      host: s.box('body'),
      infoHost: s.info(),
      start: start[1],
      tapSelects: true,
      tabs: { ...tabs, none: 'No skills yet.' },
      action: 'Cast',
      info: (i) => ({ head: sk[i].name, text: sk[i].desc, facts: `${skillFacts(sk[i], m.id).replace(/ (Usable in the field|Field menu only, not in battle)\.$/, '')} ${fieldBlock(sk[i], m)}`.trim() }),
    },
  );
  if (pick < 0 || pick >= TAB) return pick;
  start[1] = pick;
  const k = sk[pick];
  const targets = k.target === 'allies' ? st.party.filter((p) => p.hp > 0) : [];
  if (k.target === 'ally' || k.target === 'deadAlly') {
    const t = await pickHero(s, k.name, 'Cast it on whom?', (p) => skillNoNeed(k, p));
    if (t < 0) return s.closing ? -1 : TAB + 1;
    targets.push(st.party[t]);
  }
  const said = castInField(k, m, targets);
  sfx('heal');
  s.ui.toast(said);
  return TAB + 1;
};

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
    const r = await s.choose(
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
    let page = pageOf(id);
    for (;;) {
      const holder = shardHolder(st, id);
      s.page(page === 2 ? 'Tier 2' : 'Shard board');
      s.box('body sheet').append(shardCard(id, page));
      const flip = page === 1 ? 'See tier 2' : 'See tier 1';
      const opts = ['Attune to…', ...(tier2 ? [flip] : []), ...(holder ? ['Set it down'] : [])];
      const a = await s.choose(opts, { host: s.box('body fit'), cols: opts.length > 2 ? 3 : 2 });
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
      const who = await s.choose(
        st.party.map((p) => ({ label: CLASSES[p.id].hero, right: (page === 2 ? tier2For(id, p.id) : nodesFor(id, p.id))[2].name, color: p === holder ? DAWN : undefined })),
        { host: s.box('body fit'), infoHost: s.box('info slim'), action: (i) => (st.party[i] === holder ? '' : 'Attune'), info: (i) => ({ text: st.party[i] === holder ? 'Carrying it now.' : st.party[i].attuned ? `Sets down the ${SHARDS[st.party[i].attuned!.id].name}.` : 'Carrying no shard.' }), tapSelects: true, start: Math.max(0, holder ? st.party.indexOf(holder) : 0), onMove: (i) => card.replaceChildren(shardCard(id, page, st.party[i].id)) },
      );
      if (who < 0) continue;
      giveShard(s, id, st.party[who]);
    }
  }
}

/** The page a shard is working on. */
const pageOf = (id: string): 1 | 2 => (game().party[0].tier2 && TIER2[id] && nodesOpen(id, shardSp(game(), id)) === SHARDS[id].nodes.length ? 2 : 1);

/** One shard: blurb, Shard Points and six nodes (page 2: nodes 7 to 11 and the hero's own), as `preview` would have it. */
function shardCard(id: string, page: 1 | 2, preview?: string) {
  const st = game();
  const def = SHARDS[id];
  const sp = shardSp(st, id);
  const two = page === 2;
  const holder = shardHolder(st, id);
  const who = preview ?? holder?.id;
  const nodes = two ? tier2For(id, who) : nodesFor(id, who);
  const bearer = allHeroes(st).find((m) => m.id === who);
  const heart = !!bearer?.heart;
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
    e.append(h('span', '', mine && !heart ? `${CLASSES[who!]?.hero ?? 'Its bearer'}'s own quest opens this` : wornRule(bearer, n.perk) ? `${n.desc} (has it from the ${wornRule(bearer, n.perk)})` : n.desc));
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
  const open = log.filter((e) => e.state !== 'done').length;
  const lists = QUEST_TABS.map((t) => log.filter(t.has));
  let tab = Math.max(0, lists.findIndex((l) => l.length));
  let start = 0;
  for (;;) {
    const list = lists[tab];
    s.page('Quests', `${open} open`);
    nextBox(s);
    // tapping a row describes it below; tapping it again does nothing more, Back closes
    const r = await s.choose(
      list.map((e) => ({ label: e.title, right: e.state === 'report' ? questTag(e) : undefined, rightColor: DAWN })),
      { host: s.box('body'), infoHost: s.info(), start, tapSelects: true, tabs: { names: QUEST_TABS.map((t, i) => (i < 2 && lists[i].length ? `${t.name} ${lists[i].length}` : t.name)), at: tab, dim: lists.map((l) => !l.length), none: log.length ? 'Nothing here.' : 'No quests yet. Townsfolk and boards will have work.' }, info: (i) => ({ head: list[i].title, text: list[i].step, facts: `From ${list[i].from}` }) },
    );
    if (r < 0) return;
    if (r >= TAB) {
      tab = r - TAB;
      start = 0;
    } else start = r;
  }
}

const statusTab: HeroTab = (s, m, tabs) => {
  const st = game();
  const cls = CLASSES[m.id];
  const hs = heroStats(m);
  const p = h('div', 'sheet');
  const top = p.appendChild(h('div', 'hero-top'));
  top.appendChild(h('div', 'pedestal')).append(figure(cls.look, 96));
  const bio = top.appendChild(h('div'));
  bio.style.flex = '1';
  bio.append(h('p', '', cls.bio));
  const bars = bio.appendChild(h('div', 'bars'));
  bars.style.cssText = 'width:100%;margin-top:8px';
  bars.append(stat('HP', m.hp, hs.hp), stat('MP', m.mp, hs.mp, 'mp'));
  const g = statGrid(m);
  g.style.margin = '';
  p.append(g, h('p', 'stat-note', DODGE_TEXT));
  const xp = p.appendChild(h('div', 'stat'));
  xp.style.cssText = 'grid-template-columns:auto 1fr;margin-bottom:14px';
  xp.append(h('span', '', 'Next level'), h('i', '', xpLeft(st, m)), bar(Math.min(m.xp, xpToNext(m.level)), xpToNext(m.level), 'mp'));
  const dl = p.appendChild(h('dl'));
  for (const [k, v] of [['Shard', shardLine(m)], ...heroStrengths(m), ...(m.poison ? [['Poisoned', 'Loses HP every round of a battle']] : [])]) dl.append(h('dt', '', k), h('dd', '', v));
  const bonds = heroBonds(st, m.id);
  if (bonds.length) p.append(h('h4', 'sec', 'Bonds'));
  for (const b of bonds) {
    const row = p.appendChild(h('div', 'bond'));
    const n = row.appendChild(h('span', '', b.name));
    n.append(h('small', '', b.art || 'Talk at a campfire'));
    const pips = row.appendChild(h('span', 'pips', '◆'.repeat(b.rank)));
    pips.append(h('u', '', '◆'.repeat(b.most - b.rank)));
  }
  return s.choose([], { host: s.box('body'), head: p, tabs });
};

/** The world with the towns the party has been to: what waits there, and the way to go at once. */
async function mapPage(s: Screen): Promise<FieldMenuResult['warp']> {
  const st = game();
  const map = MAPS[st.map];
  const stops = mapStops(st, map);
  const why = travelBlock(st, map);
  const lyra = traveller(st);
  s.page('Map & travel', why || 'Pick a town to travel to');
  const W = MAPS.world;
  const flags = new Set(st.flags);
  const box = s.box('mapbox').appendChild(h('div', 'mapin'));
  box.append(mapPicture(W, W.rows.map((r, y) => [...r].map((_, x) => cellAt(W, x, y, flags)))));
  const place = (e: HTMLElement, x: number, y: number) => {
    e.style.left = `${(100 * (x + 0.5)) / W.rows[0].length}%`;
    e.style.top = `${(100 * y) / W.rows.length}%`;
    box.append(e);
  };
  let go: (v: number) => void = () => {};
  const you = partySpot(st, map);
  if (you) place(h('div', 'youdot'), you.x, you.y + 0.5);
  const pins = stops.map((t, i) => {
    const e = h('button', `pin${t.tag === 'Reward' ? ' q' : ''}`, t.town.name.replace(' Hamlet', ''));
    e.type = 'button';
    e.tabIndex = -1;
    e.addEventListener('click', () => go(i));
    place(e, t.x, t.y);
    return e;
  });
  const host = s.box('body');
  const r = await s.choose(
    stops.map((t) => ({ label: t.town.name, sub: [t.here ? 'You are here' : '', t.note].filter(Boolean).join('. ') || undefined, tag: t.tag || undefined })),
    {
      host,
      infoHost: s.info(),
      tapSelects: true,
      start: Math.max(0, stops.findIndex((t) => !t.here)),
      onMove: (i) => pins.forEach((p, k) => p.classList.toggle('sel', k === i)),
      action: (i) => (why || stops[i].here ? '' : `Travel, ${SKILLS.teleport.mp} MP`),
      info: (i) => ({ head: stops[i].town.name, text: stops[i].here ? 'You are here.' : why || `${CLASSES[lyra!.id].hero} can take you there.` }),
      select: (f) => (go = f),
    },
  );
  if (r < 0 || !lyra || why || stops[r].here) return r < 0 ? undefined : mapPage(s);
  lyra.mp -= SKILLS.teleport.mp;
  sfx('heal');
  return arrival(stops[r].town);
}

/** What the icons mean, the lessons to read again, and the controls. */
async function helpPage(s: Screen, tab = 0) {
  const st = game();
  for (;;) {
    s.page('Help');
    const p = h('div', 'sheet');
    if (tab === 0)
      for (const [head, icons] of [['On heroes and foes', HERO_ICONS], ['On foes you have met', FOE_ICONS]] as const) {
        const met = icons.filter((i) => iconMet(st, i));
        if (met.length) p.append(h('h4', 'sec', head));
        for (const i of met) {
          const row = p.appendChild(h('div', 'helpline'));
          row.appendChild(h('div')).innerHTML = STATUS_ICONS[i.icon];
          row.appendChild(h('span', '', i.text)).prepend(h('b', '', i.name));
        }
      }
    else if (tab === 1) for (const l of lessons(st)) p.append(h('h4', 'sec', l.title), h('p', 'lesson', l.text));
    else {
      for (const { head, lines } of CONTROLS) {
        p.append(h('h4', 'sec', head));
        const dl = p.appendChild(h('dl', 'keys'));
        for (const [what, does] of lines) dl.append(h('dt', '', what), h('dd', '', does));
      }
      p.append(h('p', 'stat-note', 'Pinch the screen, or turn the wheel while walking, to see more or less of the world.'));
    }
    const r = await s.choose([], { host: s.box('body'), head: p, tabs: { names: ['Icons', 'Lessons', 'Controls'], at: tab } });
    if (r < 0) return;
    tab = r - TAB;
  }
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
      { label: 'View', sub: 'How far you see; pinching the screen also works', right: VIEWS[near(c.view)][0], next: () => ({ view: VIEWS[(near(c.view) + 1) % VIEWS.length][1] }) },
      { label: 'Battery saver', sub: 'Fewer frames, no blur, simple shadows', right: on(!!c.saver), next: () => ({ saver: !c.saver }) },
      ...(isVisiting() ? [] : [{ label: 'Look', sub: 'Carry on from here in the original 2D', right: 'HD-2D' }]),
      { label: 'Controls', sub: 'Every tap and key', right: '›' },
    ];
    const r = await s.choose(rows, { host: s.box('body fit'), start, view });
    if (r < 0) return;
    start = r;
    const row = rows[r];
    if ('next' in row && row.next) updateSettings(row.next());
    else if (row.label === 'Controls') await helpPage(s, 2);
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
