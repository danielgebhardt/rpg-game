/** The menu opened while exploring, with everything the main game's src/ui/fieldmenu.ts offers. */
import { heroArts, skillFor } from '@game/data/bonds';
import { CLASSES, xpToNext } from '@game/data/classes';
import { ITEMS } from '@game/data/items';
import { MAPS, type Dir } from '@game/data/maps';
import { SHARDS, TIER2, nodesFor, nodesOpen, tier2For, tier2Open } from '@game/data/shards';
import { skillFacts } from '@game/data/skillinfo';
import { SKILLS, type Skill } from '@game/data/skills';
import { sfx } from '@game/game/audio';
import { questLog, questTag } from '@game/game/quests';
import { healAmount, quickHeal, quickHealMessage, quickHealUnlocked } from '@game/game/quickheal';
import { game, settings, updateSettings } from '@game/game/session';
import { addItem, allHeroes, attune, canEquip, equip, gearDelta, heroSkills, heroStats, saveGame, shardHolder, shardSp, shardsAtHand, statsWith, type Hero } from '@game/game/state';
import { arrival, teleportBlock, teleportTowns } from '@game/game/teleport';
import { bar, button, el, infoPane, list, push, sheet, type Row, type Sheet } from './dom';
import { face } from './faces';
import { ui } from './index';
import { pretty } from './shop';

export interface FieldMenuResult {
  warp?: { to: string; x: number; y: number; dir: Dir };
}

const DIM = 'var(--dim)';
const GOLD = 'var(--gold)';

export function fmtTime(sec: number) {
  return `${Math.floor(sec / 3600)}:${String(Math.floor((sec % 3600) / 60)).padStart(2, '0')}`;
}

/** The party cards along the top of the menu. */
function partyCards(parent: Element) {
  const box = el('div', 'party', parent);
  let cells: HTMLButtonElement[] = [];
  const draw = () => {
    box.textContent = '';
    cells = game().party.map((h) => {
      const s = heroStats(h);
      const c = el('button', 'cell', box);
      face(c, h.id).classList.toggle('down', h.hp <= 0);
      const m = el('div', 'm', c);
      el('em', '', m, `Lv ${h.level}`);
      el('b', '', m, CLASSES[h.id].hero);
      const low = h.hp <= s.hp / 4;
      const hp = el('div', '', m, `${h.hp}/${s.hp}`);
      if (low) hp.style.color = 'var(--low)';
      else if (h.poison) hp.style.color = '#d9a0ff';
      if (h.poison) hp.insertAdjacentHTML('beforeend', ' <svg viewBox="0 0 24 24" width="13" height="13" style="vertical-align:-2px" aria-label="Poisoned"><path d="M12 2c5 6 7 9 7 13a7 7 0 0 1-14 0c0-4 2-7 7-13z" fill="#c87aff"/></svg>');
      bar(m, h.hp, s.hp, low ? 'lowhp' : '');
      el('div', '', m, `${h.mp}/${s.mp} MP`);
      bar(m, h.mp, s.mp, 'mp');
      return c;
    });
  };
  draw();
  return {
    draw,
    show: (on: boolean) => (box.style.display = on ? '' : 'none'),
    /** Tap a hero's card. */
    pick(ok: (h: Hero) => boolean = () => true, note?: Element | null): Promise<number> {
      const st = game();
      const can = st.party.map(ok);
      const hint = el('div', 'hint', note ?? parent, 'Choose a hero');
      return new Promise((resolve) => {
        let sel = Math.max(0, can.indexOf(true));
        const paint = () => cells.forEach((c, i) => (c.className = `cell${can[i] ? ' can' : ' off'}${i === sel ? ' sel' : ''}`));
        const done = (i: number) => {
          close();
          hint.remove();
          cells.forEach((c) => ((c.className = 'cell'), (c.onclick = null)));
          resolve(i);
        };
        const take = (i: number) => {
          if (!can[i]) return sfx('bump');
          sfx('confirm');
          done(i);
        };
        const cancel = () => {
          sfx('cancel');
          done(-1);
        };
        const close = push({
          cancel,
          key(k) {
            if (k === 'cancel') return cancel();
            if (k === 'ok') return take(sel);
            const n = cells.length;
            sel = (sel + { up: -2, down: 2, left: -1, right: 1 }[k] + n * 2) % n;
            sfx('cursor');
            paint();
          },
        });
        cells.forEach((c, i) => (c.onclick = () => take(i)));
        paint();
      });
    },
  };
}
type Cards = ReturnType<typeof partyCards>;

export async function fieldMenu(place: string): Promise<FieldMenuResult> {
  const st = game();
  sfx('confirm');
  const sh = sheet(place);
  const cards = partyCards(sh.top);
  const refresh = () => {
    cards.draw();
    cards.show(true);
    sh.title(place);
    sh.right(`${st.gold} G`, fmtTime(st.playtime));
    sh.stage.textContent = '';
  };
  try {
    let start = 0;
    for (;;) {
      refresh();
      const opts = ['Items', ...(quickHealUnlocked(st) ? ['Quick Heal'] : []), 'Skills', 'Equip', 'Shards', 'Status', 'Quests', 'Save', 'Settings'];
      const p = el('div', 'pn', sh.stage);
      const r = await list(opts, { parent: p, grid: true, start });
      const pick = opts[r];
      if (r < 0) return {};
      start = r;
      sh.stage.textContent = '';
      if (pick !== 'Quick Heal' && pick !== 'Save') sh.title(pick);
      if (pick === 'Items') await items(sh, cards);
      else if (pick === 'Quick Heal') {
        const res = quickHeal(st);
        sfx(res.casts.length ? 'heal' : 'bump');
        ui.toast(quickHealMessage(res), 2200);
      } else if (pick === 'Skills') {
        const warp = await skills(sh, cards);
        if (warp) return { warp };
      } else if (pick === 'Equip') await gear(sh, cards);
      else if (pick === 'Shards') await shards(sh, cards);
      else if (pick === 'Status') await status(sh, cards);
      else if (pick === 'Quests') await quests(sh, cards);
      else if (pick === 'Save') {
        const ok = saveGame(st);
        sfx(ok ? 'chest' : 'bump');
        ui.toast(ok ? 'Game saved.' : 'Could not save!');
      } else if (pick === 'Settings') await settingsMenu(sh, cards);
    }
  } finally {
    sh.close();
  }
}

/** A list above a pane that explains the selected row; the pane's button does the same as a second tap. */
async function listInfo(sh: Sheet, rows: Row[], o: { start?: number; title?: string; explain(i: number): [string, string?]; act?(i: number): string }): Promise<number> {
  sh.stage.textContent = '';
  const p = el('div', 'pn fill', sh.stage);
  if (o.title) el('div', 'ttl', p, o.title);
  const info = infoPane(sh.stage);
  let done: (i: number) => void = () => {};
  const r = await list(rows, {
    parent: p, start: o.start, tapSelects: true, expose: (d) => (done = d),
    onMove(i) {
      const [a, b] = o.explain(i);
      const label = o.act?.(i);
      info.show(a, b, label ? { label, off: rows[i].disabled, go: () => (sfx('confirm'), done(i)) } : undefined);
    },
  });
  return r;
}

const KIND = ['use', 'weapon', 'armor', 'accessory', 'key'];

async function items(sh: Sheet, cards: Cards) {
  const st = game();
  let start = 0;
  for (;;) {
    const ids = Object.keys(st.inv).filter((i) => ITEMS[i] && st.inv[i] > 0);
    ids.sort((a, b) => KIND.indexOf(ITEMS[a].kind) - KIND.indexOf(ITEMS[b].kind));
    if (!ids.length) return ui.toast('Your bag is empty.');
    const usable = (i: number) => ITEMS[ids[i]].kind === 'use' && !ITEMS[ids[i]].battleOnly;
    const i = await listInfo(sh, ids.map((id, k) => ({ label: ITEMS[id].name, right: `\u00d7${st.inv[id]}`, disabled: !usable(k) })), {
      start,
      explain: (k) => [ITEMS[ids[k]].desc, ITEMS[ids[k]].battleOnly ? 'Only in battle.' : ''],
      act: (k) => (usable(k) ? 'Use' : ''),
    });
    if (i < 0) return;
    start = i;
    const it = ITEMS[ids[i]];
    const fx = it.effect ?? {};
    sh.stage.textContent = '';
    infoPane(sh.stage).show(`${it.name}  \u00d7${st.inv[it.id]}`, it.desc);
    const who = await cards.pick((h) => (fx.revive ? h.hp <= 0 : h.hp > 0));
    if (who < 0) continue;
    const h = st.party[who];
    const s = heroStats(h);
    if (fx.revive) h.hp = Math.max(1, Math.round(s.hp * fx.revive));
    if (fx.hp) h.hp = Math.min(s.hp, h.hp + fx.hp);
    if (fx.mp) h.mp = Math.min(s.mp, h.mp + fx.mp);
    if (fx.cure) h.poison = false;
    addItem(st, it.id, -1);
    sfx('heal');
    cards.draw();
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
  return caster.mp < s.mp ? 'Not enough MP.' : '';
}

const cost = (s: Skill) => (s.tide && !s.mp ? (s.tide === 'dawn' ? 'Dawn' : 'Dusk') : `${s.mp} MP`);

async function skills(sh: Sheet, cards: Cards): Promise<FieldMenuResult['warp']> {
  const st = game();
  const who = await cards.pick((h) => h.hp > 0, sh.stage);
  if (who < 0) return;
  const caster = st.party[who];
  let start = 0;
  for (;;) {
    const sk = [...heroSkills(caster), ...heroArts(st, caster.id)].map((id) => skillFor(st, id));
    if (!sk.length) {
      ui.toast(`${CLASSES[caster.id].hero} has no skills yet.`);
      return;
    }
    const i = await listInfo(sh, sk.map((s) => ({ label: s.name, right: cost(s), disabled: !!fieldBlock(s, caster), color: s.tide ? '#ffe080' : undefined })), {
      start,
      title: `${CLASSES[caster.id].hero}, ${caster.mp} MP`,
      explain: (k) => [sk[k].desc, `${skillFacts(sk[k], caster.id).replace(/ (Usable in the field|Field menu only, not in battle)\.$/, '')} ${fieldBlock(sk[k], caster)}`.trim()],
      act: (k) => (fieldBlock(sk[k], caster) ? '' : 'Cast'),
    });
    if (i < 0) return;
    start = i;
    const s = sk[i];
    if (s.id === 'teleport') {
      const towns = teleportTowns(st, MAPS[st.map]);
      const t = await ui.choose(towns.map((x) => x.name), { title: 'Teleport to' });
      if (t < 0) continue;
      caster.mp -= s.mp;
      sfx('heal');
      return arrival(towns[t]);
    }
    const targets = s.target === 'allies' ? st.party.filter((h) => h.hp > 0) : [];
    if (s.target === 'ally' || s.target === 'deadAlly') {
      const t = await cards.pick((h) => (s.target === 'deadAlly' ? h.hp <= 0 : h.hp > 0));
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
    cards.draw();
  }
}

async function gear(sh: Sheet, cards: Cards) {
  const st = game();
  const who = await cards.pick(undefined, sh.stage);
  if (who < 0) return;
  const h = st.party[who];
  const slots = ['weapon', 'armor', 'accessory'] as const;
  let at = 0;
  for (;;) {
    const s = heroStats(h);
    sh.stage.textContent = '';
    const p = el('div', 'pn', sh.stage);
    el('div', 'ttl', p, CLASSES[h.id].hero);
    el('div', 'sums', p, `ATK ${s.atk}   DEF ${s.def}   MAG ${s.mag}   SPD ${s.spd}`);
    const slot = await list(slots.map((sl) => ({ label: sl[0].toUpperCase() + sl.slice(1), right: h.equip[sl] ? ITEMS[h.equip[sl]!].name : 'nothing' })), { parent: p, start: at });
    if (slot < 0) return;
    at = slot;
    const sl = slots[slot];
    const cur = h.equip[sl];
    const ids: (string | undefined)[] = [undefined, ...Object.keys(st.inv).filter((i) => ITEMS[i]?.kind === sl && st.inv[i] > 0 && canEquip(h.id, i))];
    const main = sl === 'weapon' ? 'atk' : sl === 'armor' ? 'def' : null;
    const rows = ids.map((id) => {
      const after = statsWith(h, sl, id);
      const keys: (keyof typeof s)[] = main ? [main] : (['atk', 'def', 'mag', 'spd', 'hp', 'mp'] as const).filter((k) => after[k] !== s[k]);
      const parts = keys.filter((k) => after[k] !== s[k]).map((k) => `${after[k] > s[k] ? '+' : ''}${after[k] - s[k]} ${k.toUpperCase()}`);
      return { label: id ? ITEMS[id].name : 'Take it off', right: parts.length ? parts.slice(0, 2).join(' ') : 'same' };
    });
    const i = await listInfo(sh, rows, {
      start: ids.length > 1 ? 1 : 0,
      title: `Now: ${cur ? ITEMS[cur].name : 'nothing'}`,
      explain: (k) => {
        const id = ids[k];
        return [id ? ITEMS[id].desc : cur ? `Take off the ${ITEMS[cur].name}.` : 'Leave the slot empty.', id === cur ? 'The slot is empty.' : pretty(gearDelta(h, sl, id)) || 'No change.'];
      },
      act: (k) => (ids[k] ? 'Equip' : cur ? 'Remove' : ''),
    });
    if (i < 0) continue;
    equip(st, h, sl, ids[i]);
    sfx('confirm');
    cards.draw();
  }
}

async function shards(sh: Sheet, cards: Cards) {
  const st = game();
  let start = 0;
  for (;;) {
    const ids = shardsAtHand(st);
    if (!ids.length) return ui.toast('No shards recovered yet.');
    cards.show(true);
    sh.title('Shards');
    sh.stage.textContent = '';
    const p = el('div', 'pn', sh.stage);
    const r = await list(ids.map((id) => ({ label: SHARDS[id].name, right: shardHolder(st, id) ? CLASSES[shardHolder(st, id)!.id].hero : 'no one', color: '#ffe080' })), { parent: p, start });
    if (r < 0) return;
    start = r;
    const id = ids[r];
    cards.show(false);
    // after the Dawnforge a board has two pages; open on the one the shard is working on
    const tier2 = !!st.party[0].tier2 && !!TIER2[id];
    let page: 1 | 2 = tier2 && nodesOpen(id, shardSp(st, id)) === SHARDS[id].nodes.length ? 2 : 1;
    for (;;) {
      sh.title(SHARDS[id].name);
      sh.stage.textContent = '';
      const card = el('div', 'pn fill', sh.stage);
      shardCard(card, id, page);
      const holder = shardHolder(st, id);
      const opts = ['Attune to...', ...(tier2 ? [page === 1 ? 'See tier 2' : 'See tier 1'] : []), ...(holder ? ['Set it down'] : [])];
      const foot = el('div', '', sh.stage);
      const a = await list(opts, { parent: foot, grid: true });
      if (a < 0) break;
      if (opts[a].startsWith('See')) {
        page = page === 1 ? 2 : 1;
        continue;
      }
      if (opts[a] === 'Set it down') {
        attune(st, id, null);
        cards.draw();
        continue;
      }
      // Resonance: each hero with the skill they would draw out; the card above previews their version
      foot.textContent = '';
      el('div', 'ttl', foot, 'Attune to...');
      let take: (i: number) => void = () => {};
      const act = button('Attune', foot, () => take(sel), 'main');
      let sel = 0;
      const who = await list(st.party.map((h) => ({ label: CLASSES[h.id].hero, right: (page === 2 ? tier2For(id, h.id) : nodesFor(id, h.id))[2].name, color: h === holder ? GOLD : undefined })), {
        parent: foot, tapSelects: true, start: Math.max(0, st.party.findIndex((h) => h === holder)), expose: (d) => (take = d),
        onMove(i) {
          sel = i;
          card.textContent = '';
          shardCard(card, id, page, st.party[i].id, true);
          act.textContent = `Attune to ${CLASSES[st.party[i].id].hero}`;
          foot.append(act);
        },
      });
      if (who < 0) continue;
      const h = st.party[who];
      const had = h.attuned && h.attuned.id !== id ? SHARDS[h.attuned.id].name : null;
      attune(st, id, h.id);
      sfx('holy');
      ui.toast(`${CLASSES[h.id].hero} attuned to the ${SHARDS[id].name}${had ? `\n(set down the ${had})` : ''}.`, 2200);
      cards.draw();
    }
  }
}

/** One shard: its story, Shard Points and six nodes (page 2: nodes 7 to 11 and the hero's own). */
function shardCard(box: HTMLElement, id: string, page: 1 | 2, forHero?: string, preview = false) {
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
  const s = el('div', 'scroll', box);
  el('div', 'ttl', s, `${two ? 'Tier 2, ' : ''}${preview && who ? `as ${CLASSES[who].hero}` : holder ? `with ${CLASSES[holder.id].hero}` : 'not attuned'}`);
  const blurb = el('div', '', s, def.blurb);
  blurb.style.cssText = `color:${DIM};font-style:italic;margin-bottom:6px`;
  const next = [...def.nodes, ...(st.party[0].tier2 && TIER2[id] ? TIER2[id].nodes : [])][full];
  el('div', '', s, `Shard Points ${sp}${next ? ` (next at ${next.sp})` : ' (complete)'}`).style.color = '#9fd0ff';
  if (next) bar(s, sp, next.sp, 'mp');
  nodes.forEach((n, i) => {
    // the last node of tier 2 is the hero's own: it opens with their quest, not with Shard Points
    const mine = two && i === 5;
    const got = mine ? heart : i < open;
    const own = !!who && !!def.resonance?.[who] && (i === 2 || i === 5);
    const row = el('div', `node${got ? ' got' : ''}${own ? ' own' : ''}`, s);
    el('i', '', row);
    const t = el('div', '', row);
    el('b', '', t, `${n.name}${own ? ` (${CLASSES[who!].hero}'s own)` : ''}`);
    el('small', '', t, mine && !heart ? (who ? `${CLASSES[who].hero}'s own quest opens this.` : "A hero's own quest opens this.") : n.desc);
  });
}

async function quests(sh: Sheet, cards: Cards) {
  const log = questLog(game());
  if (!log.length) return ui.toast('No quests yet.\nTownsfolk and boards will have work.', 2200);
  cards.show(false);
  let start = 0;
  for (;;) {
    const i = await listInfo(sh, log.map((e) => ({ label: e.title, right: questTag(e), color: e.state === 'done' ? DIM : e.state === 'report' ? GOLD : undefined })), {
      start, title: `${log.filter((e) => e.state !== 'done').length} open`, explain: (k) => [log[k].step, `From ${log[k].from}`],
    });
    if (i < 0) return;
    start = i;
  }
}

async function status(sh: Sheet, cards: Cards) {
  const st = game();
  for (;;) {
    cards.show(true);
    sh.stage.textContent = '';
    sh.title('Status');
    const who = await cards.pick(undefined, sh.stage);
    if (who < 0) return;
    const h = st.party[who];
    const cls = CLASSES[h.id];
    const s = heroStats(h);
    cards.show(false);
    sh.title(`${cls.hero}, ${cls.className}`);
    sh.stage.textContent = '';
    const p = el('div', 'pn fill', sh.stage);
    const b = el('div', 'scroll', p);
    const top = el('div', '', b);
    top.style.cssText = 'display:flex;gap:16px;align-items:center;margin-bottom:10px';
    face(top, h.id, 104, 124);
    const bio = el('div', '', top);
    el('div', '', bio, `Level ${h.level}`).style.cssText = `color:${GOLD};font:600 18px var(--title)`;
    el('div', '', bio, cls.bio).style.fontStyle = 'italic';
    el('div', '', bio, `Next level in ${xpToNext(h.level) - h.xp} XP`).style.color = DIM;
    const grid = el('div', 'stat', b);
    const put = (k: string, v: string | number) => {
      const d = el('div', '', grid);
      el('em', '', d, k);
      el('span', '', d, `${v}`);
    };
    put('HP', `${h.hp}/${s.hp}`);
    put('MP', `${h.mp}/${s.mp}`);
    put('Attack', s.atk);
    put('Defence', s.def);
    put('Magic', s.mag);
    put('Speed', s.spd);
    const line = (k: string, v: string) => {
      const d = el('div', '', b);
      d.style.cssText = 'padding:4px';
      el('span', '', d, `${k}  `).style.color = DIM;
      d.append(v);
    };
    for (const sl of ['weapon', 'armor', 'accessory'] as const) line(sl[0].toUpperCase() + sl.slice(1), h.equip[sl] ? ITEMS[h.equip[sl]!].name : 'nothing');
    line('Shard', h.attuned ? `${SHARDS[h.attuned.id].name} (${h.attuned.sp} points)` : 'none');
    line('Skills', heroSkills(h).map((k) => SKILLS[k].name).join(', ') || 'none yet');
    await new Promise<void>((done) => {
      const end = () => {
        sfx('cancel');
        close();
        done();
      };
      const close = push({ cancel: end, key: (k) => (k === 'cancel' || k === 'ok') && end() });
      button('Back', sh.stage, end);
    });
  }
}

async function settingsMenu(sh: Sheet, cards: Cards) {
  cards.show(false);
  let start = 0;
  for (;;) {
    const c = settings();
    sh.stage.textContent = '';
    const p = el('div', 'pn', sh.stage);
    const r = await list(
      [
        { label: 'Music', right: c.music ? 'On' : 'Off' },
        { label: 'Sound', right: c.sound ? 'On' : 'Off' },
        { label: 'Text speed', right: ['Slow', 'Normal', 'Fast', 'Instant'][c.textSpeed] },
        { label: 'Party bar', right: c.partyBar ? 'On' : 'Off' },
      ],
      { parent: p, start },
    );
    if (r < 0) return;
    start = r;
    if (r === 0) updateSettings({ music: !c.music });
    if (r === 1) updateSettings({ sound: !c.sound });
    if (r === 2) updateSettings({ textSpeed: (c.textSpeed + 1) % 4 });
    if (r === 3) updateSettings({ partyBar: !c.partyBar });
  }
}
