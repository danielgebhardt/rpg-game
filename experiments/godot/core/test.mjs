/**
 * Plays the built bundle (game/core.js) headless: chapter 1 by its story, a shop, equipping, saving, then the start of
 * every later chapter, and a look at every map. Usage: node core/build.mjs && node core/test.mjs [part of a test's name]
 */
import fs from 'node:fs';
import path from 'node:path';
import vm from 'node:vm';
import { fileURLToPath } from 'node:url';

const here = path.dirname(fileURLToPath(import.meta.url));
const code = fs.readFileSync(path.join(here, '../game/core.js'), 'utf8');
const only = process.argv[2];
const started = Date.now();
let failed = 0;
const ok = (cond, what) => {
  if (!cond) {
    failed++;
    console.error('FAIL:', what);
  }
  return !!cond;
};
const DIRS = { up: [0, -1], down: [0, 1], left: [-1, 0], right: [1, 0] };

/** Stands in for Godot: ticks, answers every event that waits, fights battles, and keeps its own copy of the map. */
class Player {
  constructor() {
    const box = vm.createContext({ console });
    vm.runInContext(code, box);
    this.DS = box.DS;
    this.map = null;
    this.log = [];
    this.said = [];
    this.battles = [];
    this.maps = [];
    this.answers = { ask: () => true, choose: () => 0, shop: () => {}, fight: null };
    this.busy = false;
  }
  req(m, a = {}) {
    const r = JSON.parse(this.DS.req(m, JSON.stringify(a)));
    if (r && r.error) throw new Error(`${m} ${JSON.stringify(a)}: ${r.error}`);
    return r;
  }
  get st() {
    return this.req('state').st;
  }
  async tick(ms = 40) {
    const s = this.DS.tick(ms);
    if (s) for (const e of JSON.parse(s)) this.on(e);
    // let the scripts behind the replies run on
    await new Promise((r) => setImmediate(r));
  }
  walker(k) {
    return this.map.walkers.find((w) => w.k === k) ?? this.map.npcs.find((n) => n.k === k);
  }
  on(e) {
    this.log.push(e);
    const back = (v = null) => this.DS.reply(e.id, JSON.stringify(v));
    switch (e.t) {
      case 'map': this.map = e.map; this.maps.push(e.map.id); break;
      case 'say': ok(typeof e.text === 'string' && e.text.length > 0, `empty line from ${e.who}`); this.said.push(e); return back();
      case 'ask': this.said.push(e); return back(this.answers.ask(e));
      case 'choose': return back(this.answers.choose(e));
      case 'fade': return back();
      case 'shop': this.answers.shop(e); return back();
      case 'battle': this.fight(e); return back();
      case 'gameover': this.over = true; return back();
      case 'title': this.title = true; break;
      case 'busy': this.busy = e.on; break;
      case 'npcs': this.map.npcs = e.npcs; break;
      case 'walkers': this.map.walkers = e.who; break;
      case 'move':
        for (const m of e.who) {
          if (m.k === 'ship') { this.map.ship = { x: m.x, y: m.y }; continue; }
          const w = this.walker(m.k);
          if (!ok(w, `move of unknown ${m.k} on ${this.map.id}`)) continue;
          if (e.ms > 0) ok(Math.abs(w.x - m.x) + Math.abs(w.y - m.y) <= 1 || !w.visible, `${m.k} jumped on ${this.map.id}: ${w.x},${w.y} > ${m.x},${m.y}`);
          Object.assign(w, m);
        }
        break;
      case 'cells': for (const c of e.cells) { const i = c.y * this.map.w + c.x; this.map.base[i] = c.base; this.map.obj[i] = c.obj; } break;
      case 'error': ok(false, `core error: ${e.text}`); break;
    }
  }
  /** Fight it out: all-out attacks with someone healing by item when low; `soften` leaves each foe on 1 HP first. */
  fight(e) {
    ok(e.b.heroes.length && e.b.enemies.length && e.bg && e.music, `battle ${e.b.troop} is missing something`);
    let r = null;
    let n = 0;
    while (!r && n++ < 80) {
      let acts = this.req(n % 4 === 1 ? 'b.auto' : n % 4 === 2 && n > 2 ? 'b.repeat' : 'b.allout');
      const v = this.req('b.view');
      const low = v.heroes.find((h) => h.alive && h.hp < h.mhp * 0.4);
      const by = v.heroes.findIndex((h) => h.canAct);
      const heal = low && by >= 0 && this.req('b.menu', { hero: by }).items.find((i) => ['herb', 'tonic', 'megatonic'].includes(i.id));
      if (heal) acts[by] = { kind: 'item', item: heal.id, target: low.idx };
      const res = this.req('b.round', { actions: acts });
      ok(Array.isArray(res.events) && res.events.length, `no events in round ${n} of ${e.b.troop}`);
      for (const x of res.events) ok(x.t !== 'dmg' || Number.isFinite(x.amount), 'damage is a number');
      r = res.over;
    }
    ok(r, `${e.b.troop} went on for ever`);
    const f = this.req('b.finish');
    ok(f.result === r && (r !== 'win' || f.lines.length), `the ending of ${e.b.troop}`);
    this.battles.push({ troop: e.b.troop, result: r, rounds: n });
  }
  idle() {
    const s = this.req('state');
    return !s.busy && !s.moving && !s.walking;
  }
  async settle(max = 3000) {
    let still = 0;
    for (let i = 0; i < max; i++) {
      await this.tick();
      if (this.title && !this.req('state').map) return true;
      still = this.idle() ? still + 1 : 0;
      if (still > 2) return true;
    }
    return ok(false, `never came to rest on ${this.map?.id}`);
  }
  async tap(x, y) {
    const r = this.req('tap', { x, y });
    await this.settle();
    return r;
  }
  get me() {
    return this.map.walkers[0];
  }
  /** Go and tap an npc until it has something to say (it may wander off). */
  async talk(id) {
    const n0 = this.said.length;
    for (let i = 0; i < 6 && this.said.length === n0; i++) {
      const n = this.map.npcs.find((v) => v.id === id && v.visible);
      if (!ok(n, `no ${id} on ${this.map.id}`)) return [];
      await this.tap(n.x, n.y);
    }
    const lines = this.said.slice(n0);
    ok(lines.length, `${id} on ${this.map.id} said nothing`);
    return lines;
  }
  /** Walk to another map by its door (or off the edge). */
  async leaveTo(to) {
    const from = this.map.id;
    const w = this.map.warps.filter((v) => v.to === to);
    for (const v of w) {
      await this.tap(v.x, v.y);
      if (this.map.id !== from) return true;
    }
    return ok(false, `could not walk from ${from} to ${to}`);
  }
}

/** Leave a room or dungeon by its way out. */
Player.prototype.exit = async function () {
  const from = this.map.id;
  for (const g of this.map.exits) for (const c of g.cells) {
    await this.tap(c.x, c.y);
    if (this.map.id !== from) return true;
    this.req('hold', { dir: g.dir });
    await this.tick(200); await this.tick(200);
    this.req('hold', { dir: null });
    await this.settle();
    if (this.map.id !== from) return true;
  }
  return ok(false, `no way out of ${from}`);
};

/** What a MapView must hold for Godot to draw it. */
const DIR = new Set(['up', 'down', 'left', 'right']);
function checkMap(m, looks) {
  const n = m.w * m.h;
  const at = (o) => o.x >= 0 && o.y >= 0 && o.x < m.w && o.y < m.h;
  ok(m.id && m.name && m.kind && m.music && m.bg, `${m.id}: a field is missing`);
  ok(m.rows.length === m.h && m.rows.every((r) => r.length === m.w), `${m.id}: rows`);
  ok(m.base.length === n && m.base.every((b) => typeof b === 'string' && b), `${m.id}: base`);
  ok(m.obj.length === n && m.obj.every((b) => typeof b === 'string'), `${m.id}: obj`);
  ok(/^[01]+$/.test(m.solid) && m.solid.length === n, `${m.id}: solid`);
  for (const v of [...m.npcs, ...m.walkers]) ok(at(v) && DIR.has(v.dir) && (looks[v.look] || v.mon), `${m.id}: ${v.k} ${v.look}`);
  ok(m.walkers.length >= 1 && m.walkers[0].k === 'p0', `${m.id}: party`);
  ok([...m.chests, ...m.warps].every(at) && m.exits.every((e) => DIR.has(e.dir) && e.cells.every(at)), `${m.id}: places`);
  ok(m.party.heroes.every((h) => h.name && h.mhp > 0), `${m.id}: heroes`);
  const p = m.walkers[0];
  ok(m.solid[p.y * m.w + p.x] === '0', `${m.id}: the party stands in a wall at ${p.x},${p.y}`);
}

/** Tiles the party could walk to, nearest first. */
function reach(m) {
  const taken = new Set([...m.npcs.filter((n) => n.visible).flatMap((n) => [n, ...(n.body ?? [])]), ...m.chests, ...m.warps].map((o) => `${o.x},${o.y}`));
  const seen = new Set([`${m.walkers[0].x},${m.walkers[0].y}`]);
  const list = [{ x: m.walkers[0].x, y: m.walkers[0].y }];
  for (const c of list)
    for (const [dx, dy] of Object.values(DIRS)) {
      const d = { x: c.x + dx, y: c.y + dy };
      const k = `${d.x},${d.y}`;
      if (d.x < 0 || d.y < 0 || d.x >= m.w || d.y >= m.h || seen.has(k) || taken.has(k) || m.solid[d.y * m.w + d.x] === '1') continue;
      seen.add(k);
      list.push(d);
    }
  return list.slice(1);
}

const tests = {
  async 'people in the way'() {
    const p = new Player();
    p.req('noEnc', { on: true });
    p.req('chapter', { n: 2 });
    await p.settle();
    p.req('debug.warp', { map: 'brindle' });
    await p.settle();
    const roamer = p.map.npcs.find((n) => n.visible && n.id !== 'smith');
    const start = { x: p.me.x, y: p.me.y };
    // the farthest walkable tile straight-ish up the road
    let goal = null;
    for (let y = 1; y < start.y - 4 && !goal; y++) if (p.map.solid[y * p.map.w + start.x] === '0' && !p.map.npcs.some((n) => n.x === start.x && n.y === y)) goal = { x: start.x, y };
    ok(goal, 'somewhere to go');
    let blocks = 0;
    p.req('tap', goal);
    let last = `${p.me.x},${p.me.y}`;
    for (let i = 0; i < 600; i++) {
      await p.tick(33);
      const at = `${p.me.x},${p.me.y}`;
      // each time they have gone two steps, somebody steps right in front of them
      if (at !== last && ++blocks <= 12 && blocks % 2 === 0) {
        const v = { up: [0, -1], down: [0, 1], left: [-1, 0], right: [1, 0] }[p.me.dir];
        const q = { x: p.me.x + v[0] * 2, y: p.me.y + v[1] * 2 };
        if (p.map.solid[q.y * p.map.w + q.x] === '0' && !(q.x === goal.x && q.y === goal.y)) p.req('debug.npc', { id: roamer.id, ...q });
      }
      last = at;
      if (p.idle() && i > 20) break;
    }
    ok(blocks > 6 && p.me.x === goal.x && p.me.y === goal.y, `walks round people to where the tap was (${p.me.x},${p.me.y} for ${goal.x},${goal.y})`);
    ok((await p.talk(roamer.id)).length, 'and still finds the one it was sent to');
  },
  async 'chapter 1'() {
    const p = new Player();
    ok(p.req('title').save === null, 'no save to begin with');
    p.req('noEnc', { on: true });
    p.req('new');
    await p.settle();
    ok(p.map.id === 'kael_house' && p.log.find((e) => e.t === 'map').intro, 'a new game starts at home');
    ok(p.said.some((s) => s.who === 'Mother' && s.look === 'woman'), 'Mother speaks, with a face');
    await p.tap(7, 5);
    ok(p.st.inv.herb === 5 && p.st.flags.includes('chest:kael_chest'), 'the chest at home');
    ok(p.log.some((e) => e.t === 'cells' && e.cells[0].obj === 'chestOpen'), 'opens on screen');
    await p.exit();
    ok(p.map.id === 'brindle', `out into Brindle (${p.map.id})`);
    await p.leaveTo('elder_house');
    ok(p.st.party.length === 2 && p.st.flags.includes('met_elder'), 'Lyra joins');
    ok(p.map.walkers.length === 2 && p.map.walkers[1].look === 'lyra', 'and walks along');
    ok(!p.map.npcs.find((n) => n.id === 'lyra').visible, 'and no longer stands by the Elder');
    await p.exit();

    // the shop: a sword bought and worn
    p.st0 = p.st;
    let shopped = null;
    p.answers.shop = (e) => {
      shopped = e;
      const l = p.req('s.list', { shop: e.shop });
      ok(l.buy.length && l.gold === p.st0.gold, 'the shop has goods');
      ok(!p.req('s.buy', { shop: e.shop, id: 'silkrobe', n: 9 }).ok, 'no buying without the gold');
    };
    await p.talk('smith');
    ok(shopped?.shop === 'brindleSmith' && p.said.at(-1).text === 'Come again!', 'the smith keeps shop');
    p.req('debug.gold', { gold: 400 });
    p.answers.shop = (e) => {
      const l = p.req('s.list', { shop: e.shop });
      const g = l.buy.filter((b) => b.afford && b.gear.some((x) => x.better > 0));
      if (!ok(g.length, 'something better is affordable')) return;
      p.bought = g[0];
      const r = p.req('s.buy', { shop: e.shop, id: g[0].id, n: 1 });
      ok(r.ok && r.gold === l.gold - g[0].price, 'bought, and paid for');
    };
    await p.talk('smith');
    p.answers.shop = () => {};
    ok(p.req('menu') === true, 'the menu opens');
    const who = p.bought.gear.find((x) => x.better > 0).hero;
    const slot = p.req('m.equip', { hero: who }).find((s) => s.options.some((o) => o.id === p.bought.id));
    ok(slot && p.req('m.setEquip', { hero: who, slot: slot.slot, id: p.bought.id }).ok, 'and worn');
    ok(p.req('m.equip', { hero: who }).find((s) => s.slot === slot.slot).cur.id === p.bought.id, 'and it stays on');
    ok(p.req('m.save') === true, 'saved');
    p.req('menuClose');

    // out of town and up the road (the party trained a little on the way), with the save picked up again half-way
    const before = p.st;
    const t = p.req('title');
    ok(t.save?.place === 'Brindle' && t.manual && t.auto, 'the title shows the save');
    ok(p.req('continue', { slot: 'manual' }) === true, 'continue');
    await p.settle();
    ok(p.map.id === 'brindle' && p.st.gold === before.gold && p.st.x === before.x && p.st.party[1].id === 'lyra', 'back where it was saved');
    p.req('debug.level', { level: 12 });
    await p.offMap();
    ok(p.map.id === 'world', `out to the world map (${p.map.id})`);
    await p.leaveTo('cave1');
    await p.leaveTo('cave2');
    await p.tap(12, 7);
    ok(p.battles.at(-1)?.troop === 'boss_mossback' && p.battles.at(-1).result === 'win', 'Mossback falls');
    ok(p.log.some((e) => e.t === 'battle' && e.b.tutorial && e.b.boss && e.b.opening[0]), 'the first battle explains the Tide');
    await p.settle();
    await p.tap(12, 4);
    ok(p.st.flags.includes('shard1') && p.st.party[0].attuned?.id === 'shard1', 'the Ember Shard');
    ok(p.map.obj[4 * p.map.w + 12] === 'pedestal', 'and an empty pedestal');
    await p.leaveTo('cave1');
    await p.exit();
    await p.leaveTo('brindle');
    await p.leaveTo('elder_house');
    await p.talk('elder');
    ok(p.st.flags.includes('pass_open'), 'the Elder opens the pass');

    // walking into monsters
    p.req('noEnc', { on: false });
    await p.exit();
    await p.offMap();
    const n = p.battles.length;
    for (let i = 0; i < 12 && p.battles.length === n; i++) await p.tap(i % 2 ? 11 : 6, 12);
    ok(p.battles.length > n, 'random battles');
    ok(p.st.steps > 50 && p.st.playtime > 10, 'steps and time are counted');
    p.req('noEnc', { on: true });
  },

  async 'menus'() {
    const p = new Player();
    p.req('noEnc', { on: true });
    p.req('chapter', { n: 9 });
    await p.settle();
    ok(p.req('menu'), 'menu opens');
    ok(p.req('tap', { x: 1, y: 1 }) === false, 'the world holds still');
    const party = p.req('m.party');
    ok(party.heroes.length === 4 && party.heroes.every((h) => h.stats.atk && h.equip.weapon?.name && h.attuned), 'party');
    for (const h of party.heroes) {
      ok(p.req('m.skills', { hero: h.id }).every((s) => s.name && s.desc && s.facts && s.usable === !s.why), `${h.id} skills`);
      ok(p.req('m.equip', { hero: h.id }).length === 3 && p.req('m.status', { hero: h.id }).bio, `${h.id} equip and status`);
    }
    const sh = p.req('m.shards');
    ok(sh.length === 5 && sh.every((s) => s.tier2 && Object.values(s.versions).every((v) => v.t1.length === 6 && v.t2.length === 6)), 'shards');
    ok(p.req('m.attune', { shard: 'shard4', hero: 'kael' }).ok && p.req('m.shards').find((s) => s.id === 'shard4').holder === 'kael', 'attune');
    ok(p.req('m.attune', { shard: 'shard1', hero: null }).ok && p.st.shardSp.shard1 === 2200, 'set a shard down, points kept');
    ok(p.req('m.useItem', { id: 'megatonic', hero: 'kael' }).ok, 'use an item');
    ok(p.req('m.items').every((i) => i.name && i.count > 0), 'items');
    ok(p.req('m.settings').textSpeed === 2 && p.req('m.set', { textSpeed: 3, partyBar: false }).textSpeed === 3, 'settings');
    ok(typeof p.req('m.quickHeal').text === 'string' && Array.isArray(p.req('m.quests')), 'quick heal and quests');
    const towns = p.req('m.teleports');
    ok(towns.length >= 5, `teleports (${towns.length})`);
    ok(p.req('m.teleport', { hero: 'lyra', i: towns.findIndex((t) => t.id === 'brindle') }).ok, 'teleport');
    await p.settle();
    ok(p.map.id === 'brindle', 'lands in Brindle');
    ok(JSON.parse(p.DS.req('nonsense', '{}')).error && JSON.parse(p.DS.req('m.useItem', '{"id":"herb","hero":"nobody"}')), 'bad requests answer, never throw');
  },

  async 'losing'() {
    const p = new Player();
    p.req('noEnc', { on: true });
    p.req('new');
    await p.settle();
    p.req('debug.battle', { troop: 'boss_glasswyrm' });
    await p.settle();
    ok(p.battles[0]?.result === 'lose' && p.over && p.title && p.req('state').map === null, 'game over, then the title');
    // a fight the story wants lost, through the script that asks for it
    const q = new Player();
    q.req('noEnc', { on: true });
    q.req('chapter', { n: 4 });
    await q.settle();
    q.req('debug.level', { level: 1 });
    for (const f of ['dusk_found']) q.req('debug.flag', { flag: f });
    q.req('debug.script', { id: 'duskGate' });
    await q.settle();
    ok(q.battles[0]?.result === 'lose' && !q.over && q.st.flags.includes('dusk_taken'), 'Morvane at the gate is meant to win');
    ok(q.map.id === 'greyfen_inn' && q.st.flags.includes('ch5_start'), `and the night falls at Greyfen (${q.map.id})`);
  },

  async 'the ship'() {
    const p = new Player();
    p.req('noEnc', { on: true });
    p.req('chapter', { n: 5 });
    await p.settle();
    p.req('debug.warp', { map: 'world', x: 37, y: 20 });
    await p.settle();
    ok(p.map.ship, 'the ship is on the map');
    await p.tap(p.map.ship.x, p.map.ship.y);
    ok(p.st.sailing && p.map.walkers.every((w) => !w.visible), 'aboard');
    const from = { ...p.map.ship };
    await p.tap(34, 25);
    ok(p.st.sailing && (p.map.ship.x !== from.x || p.map.ship.y !== from.y), 'sailing');
    await p.tap(31, 27);
    await p.settle();
    ok(!p.st.sailing && p.map.walkers[0].visible, `ashore at ${p.me.x},${p.me.y}`);
    ok(p.st.ship.x === p.map.ship.x && p.st.ship.y === p.map.ship.y, 'and the ship waits');
  },

  ...Object.fromEntries(
    [2, 3, 4, 5, 6, 7, 8, 9].map((n) => [
      `chapter ${n}`,
      async () => {
        const p = new Player();
        p.req('noEnc', { on: true });
        const c = p.req('title').chapters.find((x) => x.n === n);
        ok(c?.name && c.place && c.level, 'it is on the title screen');
        p.req('chapter', { n });
        await p.settle();
        checkMap(p.map, p.req('looks'));
        ok(p.st.party.length === (n === 2 || n === 6 ? 2 : 4), 'the party');
        // walk somewhere
        const start = { map: p.map.id, x: p.me.x, y: p.me.y };
        const to = reach(p.map).at(-1) ?? { x: 0, y: 0 };
        await p.tap(to.x, to.y);
        ok(p.map.id !== start.map || p.me.x !== start.x || p.me.y !== start.y, `walked on ${start.map}`);
        // talk to somebody (in the next town, if there is nobody here)
        const who = p.map.npcs.filter((v) => v.visible && !v.mon);
        const free = reach(p.map);
        const near = who.find((v) => free.some((c) => Math.abs(c.x - v.x) + Math.abs(c.y - v.y) === 1));
        if (near) await p.talk(near.id);
        else {
          p.req('debug.warp', { map: { 6: 'hearthwick', 8: 'candlemere' }[n] ?? 'brindle' });
          await p.settle();
          await p.talk(p.map.npcs.find((v) => v.visible && !v.mon).id);
        }
        const before = p.battles.length;
        p.req('debug.battle', { troop: { 2: 'w1', 3: 'a1', 4: 'a2', 5: 'm1', 6: 'fm1', 7: 'ki1', 8: 'vv1', 9: 'dka1' }[n] });
        await p.settle();
        ok(p.battles.length > before && p.battles.at(-1).result === 'win', `wins a battle (${JSON.stringify(p.battles.at(-1))})`);
        p.req('title');
        ok(p.req('continue', { slot: 'auto' }) === true, 'its autosave loads');
        await p.settle();
      },
    ]),
  ),

  async 'every map'() {
    const p = new Player();
    p.req('noEnc', { on: true });
    p.req('chapter', { n: 9 });
    await p.settle();
    const looks = p.req('looks');
    const maps = p.req('maps');
    // without the scenes that play on arrival: this looks at the maps
    let n = 0;
    for (const id of maps) {
      p.maps.length = 0;
      p.answers.choose = () => -1;
      p.answers.ask = () => false;
      p.req('debug.warp', { map: id });
      for (let i = 0; i < 40 && !p.maps.length; i++) await p.tick();
      if (!ok(p.maps[0] && (p.maps[0] === id || id === 'brindle_siege'), `${id} opened (${p.maps[0]})`)) continue;
      checkMap(p.map, looks);
      n++;
      await p.settle();
    }
    ok(n === maps.length, `${n} of ${maps.length} maps`);
    console.log(`     ${n} maps, ${Math.max(...p.log.filter((e) => e.t === 'map').map((e) => JSON.stringify(e).length)) >> 10} KB the largest`);
  },
};
Player.prototype.offMap = async function () {
  // walk to an open tile on the edge and on over it
  const m = this.map;
  for (const c of reach(m)) {
    const dir = c.y === m.h - 1 ? 'down' : c.y === 0 ? 'up' : c.x === 0 ? 'left' : c.x === m.w - 1 ? 'right' : null;
    if (!dir) continue;
    await this.tap(c.x, c.y);
    this.req('hold', { dir });
    for (let i = 0; i < 20 && this.map.id === m.id; i++) await this.tick();
    this.req('hold', { dir: null });
    await this.settle();
    return this.map.id !== m.id;
  }
  return ok(false, `no edge to walk off on ${m.id}`);
};

for (const [name, f] of Object.entries(tests)) {
  if (only && !name.includes(only)) continue;
  const t = Date.now();
  const before = failed;
  try {
    await f();
  } catch (e) {
    ok(false, `${name}: ${e.stack}`);
  }
  console.log(`${failed === before ? 'ok  ' : 'FAIL'} ${name} (${Date.now() - t} ms)`);
}
console.log(`${failed ? `${failed} failed` : 'all passed'} in ${((Date.now() - started) / 1000).toFixed(1)} s`);
process.exit(failed ? 1 : 0);
