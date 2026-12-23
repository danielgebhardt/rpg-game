/**
 * The lamp by Kael's door, after the end: the Dawnshard on its hook. It lets the party fight any boss it has beaten once more, at full strength
 * (`MEMORIES`), and it knows what the party has left undone. Flags: `lamp_seen`, `mem:<boss>` (won again), `mem_ch:<n>` (a whole
 * chapter won, paid in seeds), `mem_all` (all of them: the Star Rod), `last_light` (every quest and bounty done: Dawnbringer).
 */
import { ITEMS } from '../data/items';
import { MEMORIES, chapterWon, memoryOf, wonAgain, type Remembered } from '../data/memories';
import type { Choice } from '../data/notice';
import { undone } from './quests';
import { townLights } from './scripts10';
import type { Ctx } from './scripts';
import { addItem, hasFlag, healAll, setFlag } from './state';

const DUSK = -60;
const GREEN = 0x7cf08a;
const DIM = 0x8890b0;
const SEEDS = ['sunseed', 'emberseed', 'stoneseed'];

const has = (c: Ctx, f: string) => hasFlag(c.st, f);

async function give(c: Ctx, item: string) {
  addItem(c.st, item);
  c.sfx('chest');
  await c.say(`Received ${ITEMS[item].name}!`);
}

/** One more fight with somebody the party has beaten. Whatever happens, it costs nothing: the party is as it was before, but for the XP. */
async function again(c: Ctx, n: number, r: Remembered) {
  const { st } = c;
  healAll(st);
  const bag = { ...st.inv };
  const last = r.id === 'wyrmunbound';
  const own = r.id === 'keepermorvane' ? 'lastkeeper' : r.id === 'glasswyrm' ? 'forgewyrm' : last ? 'townlights' : 'boss';
  const won = await c.battle(`boss_${r.id}`, { music: own, tide: n < 4 || last ? 0 : DUSK, noRun: true, loseOk: true, memory: memoryOf(st, r), at: r.map, ...(last ? { lights: townLights(st) } : {}) });
  st.inv = bag;
  healAll(st);
  if (won !== 'win') {
    await c.say('The light steadies. You are standing in the yard, and nothing hurts. It was only a memory.');
    return;
  }
  if (wonAgain(st, r)) return;
  setFlag(st, `mem:${r.id}`);
  if (chapterWon(st, n) && !has(c, `mem_ch:${n + 1}`)) {
    setFlag(st, `mem_ch:${n + 1}`);
    await c.say(`Everyone from chapter ${n + 1} has been beaten twice over. Something small and bright drops out of the lamp into your hand.`);
    await give(c, SEEDS[n % SEEDS.length]);
  }
  if (MEMORIES.every((_, k) => chapterWon(st, k)) && !has(c, 'mem_all')) {
    setFlag(st, 'mem_all');
    await c.say('That was the last of them. The lamp is quiet for a moment. Then it does something a lamp shouldn\'t: it laughs.');
    await c.say('It liked that! It says nobody ever PLAYED with it before. Oh. Oh, it\'s giving me something.', 'Lyra');
    await give(c, 'starrod');
  }
}

async function remember(c: Ctx) {
  for (;;) {
    const rows: Choice[] = MEMORIES.map((list, i) => {
      const won = list.filter((r) => wonAgain(c.st, r)).length;
      return { label: `Chapter ${i + 1}`, right: `${won} of ${list.length}`, rightColor: won === list.length ? GREEN : DIM };
    });
    const n = await c.choose(rows, 'Remember whom?');
    if (n < 0) return;
    const k = await c.choose(
      MEMORIES[n].map((r) => (!has(c, r.beat) ? { label: '???', right: 'Never met', rightColor: DIM } : { label: r.name, right: wonAgain(c.st, r) ? 'Won' : 'New', rightColor: wonAgain(c.st, r) ? GREEN : 0x7ac8ff })),
      `Chapter ${n + 1}`,
    );
    if (k < 0) continue;
    const r = MEMORIES[n][k];
    if (!has(c, r.beat)) await c.say('The light shows nothing. This is somebody you never beat, and they may still be out there.');
    else if (await c.ask(`Fight ${r.name} again? It will be as strong as you are now. Nothing is lost if you lose, and items come back.`)) return again(c, n, r);
  }
}

/** What is still to be done, and who asks for it. */
async function left(c: Ctx) {
  const list = undone(c.st);
  for (;;) {
    const k = await c.choose(list.map((q) => ({ label: q.title })), `Left to do: ${list.length}`);
    if (k < 0) return;
    await c.say(`${list[k].title}. Where to ask: ${list[k].from}.`);
  }
}

/** Every quest and bounty is done. */
async function lastLight(c: Ctx) {
  setFlag(c.st, 'last_light');
  await c.say('The lamp by the door is brighter than it was yesterday.');
  await c.say('It\'s been counting. Every lost boy and every lamp and every notice on every board. It says there isn\'t one left. It says WE did that.', 'Lyra');
  await c.say('Somebody was going to have to. It might as well have been us.', 'Vex');
  c.flash(0xfff0c0);
  c.sfx('holy');
  await c.say('The light runs down the hook and along the wall, and gathers on the ground by Kael\'s boots. When it fades, there is a sword there.');
  await c.say('It\'s warm. It feels like coming in at the door.', 'Kael');
  await give(c, 'dawnsword');
}

export const REMATCH: Record<string, (c: Ctx) => Promise<void>> = {
  async hookLamp(c) {
    if (!has(c, 'game_clear')) {
      await c.say('The Dawnshard hangs from a hook by the door. It is warm, and just about as bright as a lamp ought to be.');
      return;
    }
    if (!has(c, 'lamp_seen')) {
      setFlag(c.st, 'lamp_seen');
      await c.say('The Dawnshard sways on its hook, though there is no wind.');
      await c.say('It remembers all of them, you know. Everyone we ever fought. It says if we\'re bored, it could show us. It says it would do them PROPERLY this time.', 'Lyra');
      await c.say('Properly?', 'Tobin');
      await c.say('As strong as we are now.', 'Lyra');
    }
    if (!undone(c.st).length && !has(c, 'last_light')) return lastLight(c);
    for (;;) {
      const n = undone(c.st).length;
      const all = MEMORIES.flat();
      const rows: Choice[] = [{ label: 'Fight a memory', right: `${all.filter((r) => wonAgain(c.st, r)).length} of ${all.length}`, rightColor: DIM }];
      if (n) rows.push({ label: 'What is left to do', right: `${n}`, rightColor: DIM });
      const r = await c.choose(rows, 'The Dawnshard');
      if (r < 0) return;
      if (r === 0) return remember(c);
      await left(c);
    }
  },
};
