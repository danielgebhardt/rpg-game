/** The menu opened while exploring: party, items, skills, equipment, shards, status, quests, save, settings. Rules come from the game's own modules. */
import { heroArts, skillFor } from '@game/data/bonds';
import { CLASSES, xpToNext } from '@game/data/classes';
import { ITEMS } from '@game/data/items';
import { MAPS, type Dir } from '@game/data/maps';
import { SHARDS, TIER2, nodesFor, nodesOpen, tier2For, tier2Open } from '@game/data/shards';
import { skillFacts } from '@game/data/skillinfo';
import { SKILLS, type Skill } from '@game/data/skills';
import { sfx } from '@game/game/audio';
import { healAmount, quickHeal, quickHealMessage, quickHealUnlocked } from '@game/game/quickheal';
import { questLog, questTag } from '@game/game/quests';
import { game, settings, updateSettings } from '@game/game/session';
import { addItem, allHeroes, attune, canEquip, equip, heroSkills, heroStats, saveGame, shardHolder, shardSp, shardsAtHand, statsWith, type Hero } from '@game/game/state';
import { arrival, teleportBlock, teleportTowns } from '@game/game/teleport';
import { quality, setQuality } from '../engine';
import { Screen, gearChange, heroCard, heroTabs } from './screen';
import { h, icon, portraitEl, ui, type Row } from './ui';

export interface MenuResult {
  /** a Teleport was cast */
  warp?: { to: string; x: number; y: number; dir: Dir };
  /** go back to the title screen */
  title?: boolean;
}

export function fmtTime(sec: number) {
  return `${Math.floor(sec / 3600)}:${String(Math.floor((sec % 3600) / 60)).padStart(2, '0')}`;
}
const purse = () => `${game().gold.toLocaleString('en-US')} G`;
const STATS = ['atk', 'def', 'mag', 'spd'] as const;
type SlotName = 'weapon' | 'armor' | 'accessory';
const SLOTS: SlotName[] = ['weapon', 'armor', 'accessory'];
const KIND_ICON: Record<string, string> = { use: 'heal', weapon: 'sword', armor: 'armor', accessory: 'ring', key: 'key' };
const cap = (s: string) => s[0].toUpperCase() + s.slice(1);

export async function openMenu(place: string): Promise<MenuResult> {
  const st = game();
  sfx('confirm');
  const s = new Screen('menu');
  try {
    let start = 0;
    for (;;) {
      const body = s.page(place, `${fmtTime(st.playtime)}   ${purse()}`);
      const home = h('div.home');
      home.append(h('div.cards', {}, ...st.party.map(heroCard)));
      body.append(home);
      const opts: [string, string][] = [
        ['Items', 'bag'], ...(quickHealUnlocked(st) ? [['Quick Heal', 'heal'] as [string, string]] : []), ['Skills', 'spark'], ['Equip', 'sword'], ['Shards', 'shard'],
        ['Status', 'person'], ['Quests', 'scroll'], ['Save', 'book'], ['Settings', 'gear'], ['Title screen', 'home'], ['Close', 'close'],
      ];
      const r = await ui.choose(opts.map(([label, i]) => ({ label, icon: icon(i), id: label })), { host: home, cols: 2, start, cls: 'tiles' });
      const pick = opts[r]?.[0];
      if (r < 0 || pick === 'Close') return {};
      start = r;
      if (pick === 'Items') await itemsPage(s);
      else if (pick === 'Quick Heal') {
        const res = quickHeal(st);
        sfx(res.casts.length ? 'heal' : 'bump');
        ui.toast(quickHealMessage(res), 2200);
      } else if (pick === 'Skills') {
        const warp = await skillsPage(s);
        if (warp) return { warp };
      } else if (pick === 'Equip') await equipPage(s);
      else if (pick === 'Shards') await shardsPage(s);
      else if (pick === 'Status') await statusPage(s);
      else if (pick === 'Quests') await questsPage(s);
      else if (pick === 'Save') {
        if (saveGame(st)) {
          sfx('chest');
          ui.toast('Game saved.');
        } else ui.toast('Could not save!');
      } else if (pick === 'Settings') await settingsPage(s);
      else if (pick === 'Title screen') {
        const ok = await ui.choose(['Go to the title', 'Stay'], { title: 'Leave without saving?', start: 1 });
        if (ok === 0) return { title: true };
      }
    }
  } finally {
    s.close();
  }
}

/** Pick a hero from cards in a window. */
async function pickHero(title: string, ok: (p: Hero) => boolean): Promise<Hero | null> {
  const party = game().party;
  const r = await ui.choose(party.map((p) => ({ label: '', el: heroCard(p), disabled: !ok(p) })), { title, start: Math.max(0, party.findIndex(ok)), place: 'bottom' });
  return r < 0 ? null : party[r];
}

async function itemsPage(s: Screen) {
  const st = game();
  const order = ['use', 'weapon', 'armor', 'accessory', 'key'];
  let start = 0;
  for (;;) {
    const ids = Object.keys(st.inv).filter((i) => ITEMS[i] && st.inv[i] > 0).sort((a, b) => order.indexOf(ITEMS[a].kind) - order.indexOf(ITEMS[b].kind));
    if (!ids.length) return ui.toast('Your bag is empty.');
    const usable = (i: number) => ITEMS[ids[i]].kind === 'use' && !ITEMS[ids[i]].battleOnly;
    const pick = await ui.choose(
      ids.map((i, k) => ({ label: ITEMS[i].name, right: `×${st.inv[i]}`, disabled: !usable(k), icon: icon(KIND_ICON[ITEMS[i].kind]) })),
      {
        host: s.page('Items', purse()), start, tapSelects: true, action: 'Use',
        help: (i) => {
          const it = ITEMS[ids[i]];
          return [it.desc, it.kind === 'key' ? 'Key item.' : it.battleOnly ? 'Used in battle.' : it.kind === 'use' ? '' : 'Wear it from Equip.'];
        },
      },
    );
    if (pick < 0) return;
    start = pick;
    const it = ITEMS[ids[pick]];
    const fx = it.effect ?? {};
    const p = await pickHero(`${it.name}: for whom?`, (x) => (fx.revive ? x.hp <= 0 : x.hp > 0));
    if (!p) continue;
    const max = heroStats(p);
    if (fx.revive) p.hp = Math.max(1, Math.round(max.hp * fx.revive));
    if (fx.hp) p.hp = Math.min(max.hp, p.hp + fx.hp);
    if (fx.mp) p.mp = Math.min(max.mp, p.mp + fx.mp);
    if (fx.cure) p.poison = false;
    addItem(st, it.id, -1);
    sfx('heal');
    ui.toast(`${CLASSES[p.id].hero}: HP ${p.hp}/${max.hp}  MP ${p.mp}/${max.mp}`);
  }
}

/** Why a skill can't be cast from here, or ''. */
function fieldBlock(s: Skill, caster: Hero): string {
  if (!s.field) return s.pair ? 'Dawn Arts are used in battle, at Dawn.' : 'Only in battle.';
  if (s.id === 'teleport') {
    const st = game();
    const why = teleportBlock(st, MAPS[st.map]);
    if (why) return why;
    if (!teleportTowns(st, MAPS[st.map]).length) return 'No other town visited yet.';
  }
  if (caster.hp <= 0) return `${CLASSES[caster.id].hero} is down.`;
  return caster.mp < s.mp ? 'Not enough MP.' : '';
}

/** Runs a page with hero tabs; `draw` returns true to stay on the page, false to leave. */
async function tabbed(s: Screen, title: string, draw: (p: Hero, host: HTMLElement, side: (d: number) => void) => Promise<boolean>) {
  const party = game().party;
  let cur = 0;
  for (;;) {
    let to = -1;
    const go = (i: number) => {
      to = i;
      ui.back();
    };
    const body = s.page(title);
    body.append(heroTabs(party, cur, go));
    const stay = await draw(party[cur], body, (d) => go((cur + d + party.length) % party.length));
    if (to >= 0) cur = to;
    else if (!stay) return;
  }
}

async function skillsPage(s: Screen): Promise<MenuResult['warp']> {
  const st = game();
  let start = 0;
  let last = '';
  let warp: MenuResult['warp'];
  await tabbed(s, 'Skills', async (caster, host, side) => {
    if (last !== caster.id) start = 0;
    last = caster.id;
    s.setInfo(`MP ${caster.mp}/${heroStats(caster).mp}`);
    const sk = [...heroSkills(caster), ...heroArts(st, caster.id)].map((id) => skillFor(st, id));
    const pick = await ui.choose(
      sk.map((k) => ({ label: k.name, right: k.tide && !k.mp ? (k.tide === 'dawn' ? 'Dawn' : 'Dusk') : `${k.mp} MP`, rightTone: k.tide && !k.mp ? 'gold' : 'mp', disabled: !!fieldBlock(k, caster), color: k.tide ? 0xffe080 : undefined }) as Row),
      {
        host, start, tapSelects: true, side, action: 'Cast',
        help: (i) => {
          const facts = skillFacts(sk[i], caster.id).replace(/ (Usable in the field|Field menu only, not in battle)\.$/, '');
          return [sk[i].desc, [facts, fieldBlock(sk[i], caster)].filter(Boolean).join(' ')];
        },
      },
    );
    if (pick < 0) return false;
    start = pick;
    const k = sk[pick];
    if (k.id === 'teleport') {
      const towns = teleportTowns(st, MAPS[st.map]);
      const t = await ui.choose(towns.map((w) => w.name), { title: 'Teleport to' });
      if (t < 0) return true;
      caster.mp -= k.mp;
      sfx('heal');
      warp = arrival(towns[t]);
      return false;
    }
    const targets = k.target === 'allies' ? st.party.filter((p) => p.hp > 0) : [];
    if (k.target === 'ally' || k.target === 'deadAlly') {
      const p = await pickHero(`${k.name}: on whom?`, (x) => (k.target === 'deadAlly' ? x.hp <= 0 : x.hp > 0));
      if (!p) return true;
      targets.push(p);
    }
    caster.mp -= k.mp;
    for (const p of targets) {
      const m = heroStats(p);
      if (k.kind === 'heal') p.hp = Math.min(m.hp, p.hp + healAmount(k, caster));
      if (k.status === 'cure') p.poison = false;
      if (k.status === 'revive') p.hp = Math.max(1, Math.round(m.hp * 0.4));
    }
    sfx('heal');
    ui.toast(targets.map((p) => `${CLASSES[p.id].hero} ${p.hp}/${heroStats(p).hp}`).join('   '));
    return true;
  });
  return warp;
}

/** The hero's stats, with what they would become. */
function statStrip(p: Hero, after?: ReturnType<typeof heroStats>) {
  const now = heroStats(p);
  return [...STATS, 'hp' as const, 'mp' as const].map((k) => {
    const v = after?.[k] ?? now[k];
    const d = v - now[k];
    return h('div.stat' + (d > 0 ? '.up' : d < 0 ? '.down' : ''), {}, h('label', {}, k.toUpperCase()), h('b', {}, String(v)), h('span', {}, d ? `${d > 0 ? '+' : ''}${d}` : ''));
  });
}

async function equipPage(s: Screen) {
  const st = game();
  let slot = 0;
  await tabbed(s, 'Equip', async (p, host, side) => {
    const strip = h('div.stats', {}, ...statStrip(p));
    host.append(strip);
    const r = await ui.choose(
      SLOTS.map((sl) => ({ label: p.equip[sl] ? ITEMS[p.equip[sl]!].name : 'Nothing', sub: cap(sl), icon: icon(KIND_ICON[sl]) })),
      { host, start: slot, side, help: (i) => (p.equip[SLOTS[i]] ? ITEMS[p.equip[SLOTS[i]]!].desc : 'The slot is empty.') },
    );
    if (r < 0) return false;
    slot = r;
    const sl = SLOTS[r];
    const cur = p.equip[sl];
    const ids: (string | undefined)[] = [undefined, ...Object.keys(st.inv).filter((i) => st.inv[i] > 0 && ITEMS[i]?.kind === sl && canEquip(p.id, i))];
    const now = heroStats(p);
    const main = sl === 'weapon' ? 'atk' : sl === 'armor' ? 'def' : null;
    const rows = ids.map((id): Row => {
      const label = id ? ITEMS[id].name : 'Take off';
      if (main) {
        const d = statsWith(p, sl, id)[main] - now[main];
        return { label, disabled: !id && !cur, right: d ? `${d > 0 ? '+' : ''}${d} ${main.toUpperCase()}` : 'same', rightTone: d > 0 ? 'up' : d < 0 ? 'down' : 'dim', icon: icon(id ? KIND_ICON[sl] : 'close') };
      }
      return { label, disabled: !id && !cur, icon: icon(id ? 'ring' : 'close') };
    });
    const pick = await ui.choose(rows, {
      host, title: `${cap(sl)}, now: ${cur ? ITEMS[cur].name : 'nothing'}`, tapSelects: true, start: Math.min(1, ids.length - 1), action: (i) => (ids[i] ? 'Equip' : 'Take off'),
      onMove: (i) => strip.replaceChildren(...statStrip(p, statsWith(p, sl, ids[i]))),
      help: (i) => [ids[i] ? ITEMS[ids[i]!].desc : cur ? `Take off the ${ITEMS[cur].name}.` : 'Leave the slot empty.', gearChange(p, sl, ids[i]).text],
    });
    if (pick >= 0) equip(st, p, sl, ids[pick]);
    return true;
  });
}

async function shardsPage(s: Screen) {
  const st = game();
  let start = 0;
  for (;;) {
    const ids = shardsAtHand(st);
    if (!ids.length) return ui.toast('No shards recovered yet.');
    const r = await ui.choose(
      ids.map((id) => {
        const p = shardHolder(st, id);
        const open = nodesOpen(id, shardSp(st, id));
        return { label: SHARDS[id].name, sub: `${shardSp(st, id)} Shard Points, ${open} of ${SHARDS[id].nodes.length} opened`, color: 0xffe080, right: p ? CLASSES[p.id].hero : 'Nobody', rightTone: p ? 'gold' : 'dim', icon: p ? portraitEl(CLASSES[p.id].look, CLASSES[p.id].hero) : icon('shard') } as Row;
      }),
      { host: s.page('Shards'), start, help: (i) => SHARDS[ids[i]].blurb },
    );
    if (r < 0) return;
    start = r;
    await shardPage(s, ids[r]);
  }
}

async function shardPage(s: Screen, id: string) {
  const st = game();
  const tier2 = !!st.party[0].tier2 && !!TIER2[id];
  let page: 1 | 2 = tier2 && nodesOpen(id, shardSp(st, id)) === SHARDS[id].nodes.length ? 2 : 1;
  for (;;) {
    const holder = shardHolder(st, id);
    const body = s.page(SHARDS[id].name, holder ? CLASSES[holder.id].hero : 'Not attuned');
    const card = h('div.board');
    body.append(card);
    const draw = (who?: string, preview = false) => card.replaceChildren(...shardBoard(id, page, who ?? holder?.id, preview));
    draw();
    const flip = page === 1 ? 'See tier 2' : 'See tier 1';
    const opts = ['Attune to...', ...(tier2 ? [flip] : []), ...(holder ? ['Set it down'] : [])];
    const a = await ui.choose(opts, { host: body, cols: opts.length, cls: 'buttons' });
    if (a < 0) return;
    if (opts[a] === flip) {
      page = page === 1 ? 2 : 1;
      continue;
    }
    if (opts[a] === 'Set it down') {
      attune(st, id, null);
      continue;
    }
    // Resonance: each hero draws out something different; the board above previews it
    const who = await ui.choose(
      st.party.map((p) => ({ label: CLASSES[p.id].hero, sub: (page === 2 ? tier2For(id, p.id) : nodesFor(id, p.id))[2].name, icon: portraitEl(CLASSES[p.id].look, CLASSES[p.id].hero) })),
      { host: body, cols: 2, tapSelects: true, start: Math.max(0, st.party.findIndex((p) => p === holder)), action: (i) => `Attune to ${CLASSES[st.party[i].id].hero}`, onMove: (i) => draw(st.party[i].id, true) },
    );
    if (who < 0) continue;
    const p = st.party[who];
    const had = p.attuned && p.attuned.id !== id ? SHARDS[p.attuned.id].name : null;
    attune(st, id, p.id);
    sfx('holy');
    ui.toast(`${CLASSES[p.id].hero} attuned to the ${SHARDS[id].name}${had ? ` (set down the ${had})` : ''}.`, 2200);
  }
}

/** The path of nodes on a shard, as `who` would have it. */
function shardBoard(id: string, page: 1 | 2, who: string | undefined, preview: boolean): HTMLElement[] {
  const st = game();
  const def = SHARDS[id];
  const sp = shardSp(st, id);
  const two = page === 2;
  const nodes = two ? tier2For(id, who) : nodesFor(id, who);
  const heart = !!who && !!allHeroes(st).find((p) => p.id === who)?.heart;
  const deep = !!st.party[0].tier2;
  const next = [...def.nodes, ...(deep ? TIER2[id]?.nodes ?? [] : [])][nodesOpen(id, sp) + (deep ? tier2Open(id, sp) : 0)];
  const open = two ? tier2Open(id, sp) : nodesOpen(id, sp);
  return [
    h('p.facts', {}, def.blurb),
    h('p.sp', {}, h('b', {}, `${sp} Shard Points`), next ? ` next at ${next.sp}` : ' complete', two ? ', tier 2' : '', preview && who ? h('em', {}, `as ${CLASSES[who].hero}`) : null),
    h('div.nodes', {}, ...nodes.map((n, i) => {
      const mine = two && i === 5;
      const got = mine ? heart : i < open;
      const own = !!who && !!def.resonance?.[who] && (i === 2 || i === 5);
      return h('div.node' + (got ? '.got' : '') + (own ? '.own' : ''), {}, h('i'),
        h('b', {}, n.name, own ? h('em', {}, `${CLASSES[who!].hero}'s own`) : null),
        h('p', {}, mine && !heart ? (who ? `${CLASSES[who].hero}'s own quest opens this` : 'A hero\'s own quest opens this') : n.desc));
    })),
  ];
}

/** Shows `el` until the player backs out. */
export function view(host: HTMLElement, el: HTMLElement, side?: (d: number) => void): Promise<void> {
  return new Promise((resolve) => {
    host.append(el);
    const close = ui.modal({
      kind: 'view', el,
      key: (k) => {
        if (k === 'up' || k === 'down') el.scrollBy({ top: k === 'up' ? -90 : 90 });
        else if (k === 'left' || k === 'right') side?.(k === 'left' ? -1 : 1);
        else if (k === 'cancel') {
          sfx('cancel');
          close();
          resolve();
        }
      },
    });
  });
}

async function statusPage(s: Screen) {
  await tabbed(s, 'Status', async (p, host, side) => {
    const c = CLASSES[p.id];
    const need = xpToNext(p.level);
    const xp = h('i.xp');
    xp.style.width = `${Math.min(100, (100 * p.xp) / need)}%`;
    const list = (label: string, v: string) => h('div.kv', {}, h('label', {}, label), h('span', {}, v));
    await view(host, h('div.scroll.status', {},
      heroCard(p),
      h('p.bio', {}, c.bio),
      h('div.stats', {}, ...statStrip(p)),
      h('div.xpline', {}, h('span', {}, `Next level: ${need - p.xp} XP`), h('div.bar', {}, xp)),
      ...SLOTS.map((sl) => list(cap(sl), p.equip[sl] ? ITEMS[p.equip[sl]!].name : 'Nothing')),
      list('Shard', p.attuned ? `${SHARDS[p.attuned.id].name} (${p.attuned.sp} SP)` : 'None'),
      list('Skills', [...heroSkills(p), ...heroArts(game(), p.id)].map((k) => SKILLS[k].name).join(', ') || 'None yet')), side);
    return false;
  });
}

async function questsPage(s: Screen) {
  const log = questLog(game());
  if (!log.length) return ui.toast('No quests yet.\nTownsfolk and boards will have work.', 2200);
  const open = log.filter((e) => e.state !== 'done').length;
  let start = 0;
  for (;;) {
    const r = await ui.choose(
      log.map((e) => ({ label: e.title, right: questTag(e), rightTone: e.state === 'report' ? 'gold' : 'dim', color: e.state === 'done' ? 0x8f97b8 : undefined, icon: icon(e.kind === 'bounty' ? 'sword' : 'scroll') }) as Row),
      { host: s.page('Quests', `${open} open`), start, tapSelects: true, help: (i) => [log[i].step, `From ${log[i].from}`] },
    );
    if (r < 0) return;
    start = r;
  }
}

const SPEEDS = ['Slow', 'Normal', 'Fast', 'Instant'];
const QUALITIES = ['auto', 'high', 'medium', 'low'] as const;

/** Settings, on a page of `s`, or on a page of its own. */
export async function settingsPage(s?: Screen) {
  const own = s ? null : new Screen('menu');
  const page = s ?? own!;
  let start = 0;
  for (;;) {
    const c = settings();
    const onOff = (v: boolean) => ({ right: v ? 'On' : 'Off', rightTone: v ? ('gold' as const) : ('dim' as const) });
    const r = await ui.choose(
      [
        { label: 'Music', ...onOff(c.music) },
        { label: 'Sound', ...onOff(c.sound) },
        { label: 'Text speed', right: SPEEDS[c.textSpeed], rightTone: 'gold' },
        { label: 'Party bar', sub: 'Faces and health while exploring', ...onOff(c.partyBar) },
        { label: 'Graphics', sub: 'Auto lowers detail if the game runs slowly', right: cap(quality.mode), rightTone: 'gold' },
      ],
      { host: page.page('Settings'), start },
    );
    if (r < 0) break;
    start = r;
    if (r === 0) updateSettings({ music: !c.music });
    if (r === 1) updateSettings({ sound: !c.sound });
    if (r === 2) updateSettings({ textSpeed: (c.textSpeed + 1) % 4 });
    if (r === 3) updateSettings({ partyBar: !c.partyBar });
    if (r === 4) setQuality(QUALITIES[(QUALITIES.indexOf(quality.mode) + 1) % 4]);
  }
  own?.close();
}
