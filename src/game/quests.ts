/**
 * The quest log: side quests and bounties the party has taken on, read from story flags. Pure, so it is
 * tested without a scene (tests/quests.test.ts); the field menu's Quests entry draws it.
 */
import { BOUNTIES, bountyStatus } from '../data/bounties';
import { hasFlag, type GameState } from './state';

export interface QuestEntry {
  id: string;
  title: string;
  kind: 'quest' | 'bounty';
  /** who asked, and where they are */
  from: string;
  /** what to do next (or what was done) */
  step: string;
  /** 'report' = the work is done, go back for the reward */
  state: 'open' | 'report' | 'done';
}

interface QuestDef {
  id: string;
  title: string;
  from: string;
  /** taken on (shown in the log from then on) */
  started: (st: GameState) => boolean;
  done: (st: GameState) => boolean;
  /** next step while open; `report` marks a step that is only "go back and tell them" */
  next: (st: GameState) => { step: string; report?: boolean };
  /** a line for the finished quest */
  doneText: string;
}

const f = hasFlag;
const holds = (st: GameState, item: string) => (st.inv[item] ?? 0) > 0;

const QUESTS: QuestDef[] = [
  {
    id: 'grotto',
    title: 'Corin in the Grotto',
    from: 'Fisher Nell, Port Wyn docks',
    started: (st) => f(st, 'grotto_quest') || f(st, 'corin_home'),
    done: (st) => f(st, 'grotto_reward'),
    next: (st) =>
      f(st, 'corin_home')
        ? { step: 'Corin is home. Go and see Fisher Nell on the Port Wyn docks.', report: true }
        : f(st, 'beat_tidemaw')
          ? { step: 'The Tidemaw is gone. Talk to Corin by the tide pool in Gullcliff Grotto and send him home.' }
          : { step: 'Find Nell\'s son Corin in Gullcliff Grotto, the cave in the hills south of the road west of Port Wyn.' },
    doneText: 'Corin is home safe, and grounded until he is forty.',
  },
  {
    id: 'barrow',
    title: 'The Keeper\'s Lamp',
    from: 'the pilgrim, Cinder Hamlet',
    started: (st) => f(st, 'barrow_quest'),
    done: (st) => f(st, 'barrow_reward'),
    next: (st) =>
      holds(st, 'keeperlamp')
        ? { step: 'You have the Keeper\'s Lamp. Take it to the pilgrim in Cinder Hamlet.', report: true }
        : {
            step: `Bring back the Keeper's Lamp from the deepest tomb of the Glass Barrow, west of Cinder Hamlet past the lava.${f(st, 'beat_warden') ? '' : ' Something in armour guards it.'}`,
          },
    doneText: 'The pilgrim lit the lamp again and gave it back to carry.',
  },
  {
    id: 'cove',
    title: 'Vex\'s Debt',
    from: 'a Black Gull runner, Greyfen',
    started: (st) => f(st, 'cove_quest'),
    done: (st) => f(st, 'beat_merrow'),
    next: () => ({ step: 'Captain Merrow waits at Gullsnest Cove, in the north-east cliffs past the dark wood.' }),
    doneText: 'Merrow is beaten and page nine is ash. Debt paid.',
  },
  {
    id: 'wick',
    title: 'Lost in Thornveil',
    from: 'Wick\'s mother, Lanternrest',
    started: (st) => f(st, 'wick_quest'),
    done: (st) => f(st, 'wick_reward'),
    next: (st) =>
      f(st, 'wick_found')
        ? { step: 'Wick is on his way home. Tell his mother in Lanternrest.', report: true }
        : { step: 'Find Wick in Thornveil Wood, by the old wayside lamp south of the road.' },
    doneText: 'Wick is home, and grounded until the sun comes back.',
  },
  {
    id: 'lighthouse',
    title: 'The Drowned Lighthouse',
    from: 'Keeper Fen, Lanternrest',
    started: (st) => f(st, 'lighthouse_quest'),
    done: (st) => f(st, 'lighthouse_reward'),
    next: (st) =>
      f(st, 'lighthouse_lit')
        ? { step: 'The light is burning. Tell Keeper Fen in Lanternrest.', report: true }
        : f(st, 'beat_drownedkeeper')
          ? { step: 'Light the great lamp at the top of the lighthouse. It needs a flame that won\'t drown, like a Keeper\'s Lamp.' }
          : { step: 'Sail to the lighthouse on the rock off Port Wyn and climb to the lamp. Bring a flame that won\'t drown.' },
    doneText: 'The lighthouse shines out over the black sea again.',
  },
  {
    id: 'moonwell',
    title: 'Moonwell Hollow',
    from: 'the Moonwell itself, west of Brindle',
    started: (st) => f(st, 'moonwell_seen'),
    done: (st) => f(st, 'moonwell_pearl'),
    next: (st) =>
      f(st, 'beat_hollowqueen')
        ? { step: 'The Hollow Queen is gone. Look into the Moonwell at the bottom of the cave.' }
        : { step: 'Something at the bottom of Moonwell Hollow is drinking the light. Find it.' },
    doneText: 'The Moonwell glows again. You took its pearl.',
  },
  // chapter 6: one for each half of the split party
  {
    id: 'chapel',
    title: 'Saint Aldine\'s Censer',
    from: 'Old Sigrun, Hearthwick',
    started: (st) => f(st, 'chapel_quest'),
    done: (st) => f(st, 'censer_found'),
    next: (st) =>
      f(st, 'beat_hoarwraith')
        ? { step: 'The chapel is quiet. Take the censer from the altar.' }
        : { step: 'Find the frozen Chapel of Saint Aldine up the west path of the Frostmarch, through the arch. Something there sings.' },
    doneText: 'Tobin carries Saint Aldine\'s censer, warm in the cold.',
  },
  {
    id: 'wreck',
    title: 'The Black Gull',
    from: 'Marrow, Tidewell',
    started: (st) => f(st, 'wreck_quest'),
    done: (st) => f(st, 'gull_reward'),
    next: (st) =>
      f(st, 'beat_gristle')
        ? { step: 'Captain Gristle has stopped counting. Tell Marrow in Tidewell.', report: true }
        : { step: 'Put Captain Gristle to rest in the wreck of the Black Gull, on the south shore of the Saltmere.' },
    doneText: 'Gristle rests, and Vex and Marrow are square for good.',
  },
];

const BOARD_TOWN: Record<string, string> = { cinder: 'Cinder Hamlet', greyfen: 'Greyfen', lanternrest: 'Lanternrest', hearthwick: 'Hearthwick', tidewell: 'Tidewell' };

/** Everything taken on: open entries first (in story order), then finished ones. */
export function questLog(st: GameState): QuestEntry[] {
  const out: QuestEntry[] = [];
  for (const q of QUESTS) {
    if (!q.started(st)) continue;
    if (q.done(st)) {
      out.push({ id: q.id, title: q.title, kind: 'quest', from: q.from, step: q.doneText, state: 'done' });
      continue;
    }
    const n = q.next(st);
    out.push({ id: q.id, title: q.title, kind: 'quest', from: q.from, step: n.step, state: n.report ? 'report' : 'open' });
  }
  for (const b of BOUNTIES) {
    const s = bountyStatus(st, b.id);
    if (s === 'open') continue;
    const town = BOARD_TOWN[b.board] ?? b.board;
    const from = `the bounty board, ${town}`;
    const reward = `${b.gold} G`;
    if (s === 'hunting') out.push({ id: `bounty:${b.id}`, title: b.name, kind: 'bounty', from, step: `Hunt it down: ${b.where}. Reward ${reward}.`, state: 'open' });
    else if (s === 'slain') out.push({ id: `bounty:${b.id}`, title: b.name, kind: 'bounty', from, step: `Beaten! Claim the ${reward} at the bounty board in ${town}.`, state: 'report' });
    else out.push({ id: `bounty:${b.id}`, title: b.name, kind: 'bounty', from, step: `Hunted and paid: ${reward}.`, state: 'done' });
  }
  const rank = { report: 0, open: 0, done: 1 } as const;
  return out.map((e, i) => ({ e, i })).sort((a, b) => rank[a.e.state] - rank[b.e.state] || a.i - b.i).map(({ e }) => e);
}

/** The short tag on the right of a log row. */
export function questTag(e: QuestEntry) {
  if (e.state === 'done') return 'Done';
  if (e.state === 'report') return e.kind === 'bounty' ? 'Claim!' : 'Report';
  return e.kind === 'bounty' ? 'Bounty' : 'Quest';
}
