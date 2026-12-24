/**
 * The quest log: side quests and bounties the party has taken on, read from story flags. Pure, so it is
 * tested without a scene (tests/quests.test.ts); the field menu's Quests entry draws it.
 */
import { BOARD_TOWN, BOUNTIES, bountyStatus } from '../data/bounties';
import { PROJECTS } from './projects';
import { hasFlag, type GameState } from './state';

export { mainStory, type StoryStep } from './mainstory';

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
  /** over without being done (it can't be done any more) */
  missed?: boolean;
}

/** How many of Reeve Alder's four lost scouts have been sent home (chapter 9). */
export const scoutsBack = (st: GameState) => ['scout_1', 'scout_2', 'scout_3', 'scout_4'].filter((x) => hasFlag(st, x)).length;

interface QuestDef {
  id: string;
  title: string;
  /** a function when they move about */
  from: string | ((st: GameState) => string);
  /** taken on (shown in the log from then on) */
  started: (st: GameState) => boolean;
  done: (st: GameState) => boolean;
  /** next step while open; `report` marks a step that is only "go back and tell them" */
  next: (st: GameState) => { step: string; report?: boolean };
  /** nobody asked for help with it: a building to pay for, or a strong foe to look for. The credits leave it out */
  own?: boolean;
  /** a line for the finished quest */
  doneText: string;
  /** set once it is too late: the line that closes it */
  closed?: (st: GameState) => string | false;
}

const f = hasFlag;
/** Who the camp at Lastlight is waiting for: from chapter 10 on they are in Brindle, or gone home. */
const campOr = (st: GameState, later: string) => (f(st, 'ch10_start') ? later : 'Lastlight');
const anselAt = (st: GameState) => (f(st, 'ch9_start') ? campOr(st, 'Candlemere') : 'Candlemere');
const holds = (st: GameState, item: string) => (st.inv[item] ?? 0) > 0;

export const QUESTS: QuestDef[] = [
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
    // (the lamp can be found before the pilgrim asks for it)
    started: (st) => f(st, 'barrow_quest') || f(st, 'barrow_reward') || holds(st, 'keeperlamp'),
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
    doneText: 'Wick is home, and his grandad\'s lamp is lit.',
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
    doneText: 'The lighthouse shines out over the sea again.',
  },
  {
    id: 'moonwell',
    own: true,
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
    from: 'Quill, Tidewell',
    started: (st) => f(st, 'wreck_quest'),
    done: (st) => f(st, 'gull_reward'),
    next: (st) =>
      f(st, 'beat_gristle')
        ? { step: 'Captain Gristle has stopped counting. Tell Quill in Tidewell.', report: true }
        : { step: 'Put Captain Gristle to rest in the wreck of the Black Gull, on the south shore of the Saltmere.' },
    doneText: 'Gristle rests, and Vex and Quill are square for good.',
  },
  // chapter 7: one for each hero, and each gives the last node of tier 2
  {
    id: 'heart_kael',
    title: 'Kael: The Oath',
    from: 'Smith Ingrith, Cullet',
    started: (st) => f(st, 'oath_quest'),
    done: (st) => f(st, 'heart_kael'),
    next: (st) =>
      f(st, 'oath_woken')
        ? { step: 'Kael must win his duel with the reflection in the Oath Hall, alone. It lowers its blade sometimes, and it isn\'t tired.' }
        : { step: 'Ser Aldric left a sword and an oath in the Mirror Caverns, north-east on the Kiln Isle. Look for the gate with a sun in a ring, in the first hall.' },
    doneText: 'Kael answered for his father\'s oath and carries his sword.',
  },
  {
    id: 'heart_lyra',
    title: 'Lyra: The Fallen Star',
    from: 'the glassblower\'s boy, Cullet',
    started: (st) => f(st, 'spark_quest'),
    done: (st) => f(st, 'heart_lyra'),
    next: () => ({ step: 'A star fell in Starfall Crater, in the east of the Kiln Isle, and it sings Lyra\'s name. It is never the same colour for long.' }),
    doneText: 'The star rests in Lyra\'s staff. It knew her when she was small.',
  },
  {
    id: 'heart_tobin',
    title: 'Tobin: The Quiet House',
    from: 'Healer Brannoc, Cullet',
    started: (st) => f(st, 'quiet_quest'),
    done: (st) => f(st, 'heart_tobin'),
    next: (st) =>
      f(st, 'beat_palechoir')
        ? { step: 'The singing has stopped. Tell Healer Brannoc in Cullet.', report: true }
        : { step: 'Silence the singing in the Quiet House, south-west on the Kiln Isle. People who hear it feel a count begin, like the start of an illness.' },
    doneText: 'Tobin went first. Brannoc\'s patients are well.',
  },
  {
    id: 'heart_vex',
    title: 'Vex: The Blackwater',
    from: 'Ravel, at the inn in Cullet',
    started: (st) => f(st, 'cove7_quest'),
    done: (st) => f(st, 'heart_vex'),
    next: (st) =>
      f(st, 'beat_nettle')
        ? { step: 'Nettle\'s captives are free. Tell Ravel at the inn in Cullet.', report: true }
        : { step: 'Get aboard the Blackwater in the cove in the south of the Kiln Isle and stop Quartermaster Nettle. Keep off the lit sand to stay unseen.' },
    doneText: 'Forty-one people walked off the Blackwater.',
  },
  // chapter 8: Candlemere and Vesperholt
  {
    id: 'whiterose',
    title: 'The White Rose',
    from: 'Nurse Hesper, Candlemere',
    started: (st) => f(st, 'glass_quest'),
    done: (st) => f(st, 'glass_reward'),
    next: (st) =>
      f(st, 'rose_found')
        ? { step: 'Bring the white rose to Hesper in Candlemere.', report: true }
        : f(st, 'beat_briarheart')
          ? { step: 'Briarheart is out. Pick the white rose at the back of the glasshouse.' }
          : { step: 'Find a white rose in the glasshouse, west of the manor\'s front door. Whatever is in there grows back as fast as it is cut.' },
    doneText: 'The last white rose is in water by Hesper\'s bed.',
  },
  {
    id: 'candlemere',
    own: true,
    title: 'Light Candlemere',
    from: 'Mason Orla, Candlemere',
    started: (st) => f(st, 'mason_quest'),
    done: (st) => f(st, 'cm_bell'),
    next: (st) => ({
      step: f(st, 'cm_forge')
        ? 'Pay Mason Orla 50000 gold to cast the village a new bell.'
        : f(st, 'cm_lamps')
          ? 'Pay Mason Orla 35000 gold to light the forge again. Smith Penrose will make masterwork armour.'
          : 'Pay Mason Orla 15000 gold to light the street lamps of Candlemere.',
    }),
    doneText: 'Lamps, forge and bell: Candlemere is alive again.',
  },
  ...PROJECTS.map((p): QuestDef => ({
    id: p.flag,
    own: true,
    title: p.title,
    from: `${p.who}, ${p.town}`,
    started: (st) => f(st, p.asked) || f(st, p.flag),
    done: (st) => f(st, p.flag),
    next: () => ({ step: `Pay ${p.who} in ${p.town} ${p.cost} gold to ${p.what}.` }),
    doneText: `${p.town} is a brighter place for it.`,
  })),
  {
    id: 'duchess',
    title: 'Duchess',
    from: 'the cook, Candlemere inn',
    started: (st) => f(st, 'cat_quest'),
    done: (st) => f(st, 'cat_reward'),
    next: (st) =>
      f(st, 'cat_found') ? { step: 'Duchess has gone home. Tell the cook in Candlemere\'s inn.', report: true } : { step: 'Look for a white cat upstairs in Vesperholt, near the nursery.' },
    doneText: 'Duchess is asleep in the flour.',
  },
  {
    id: 'keepersrest',
    title: 'The First Keeper',
    from: (st) => `Steward Ansel, ${anselAt(st)}`,
    started: (st) => f(st, 'keepers_quest'),
    done: (st) => f(st, 'keepers_done'),
    next: (st) =>
      f(st, 'beat_firstkeeper')
        ? { step: `The First Bell has rung. Take it from the altar, and tell Ansel in ${anselAt(st)}.`, report: true }
        : { step: 'Face the First Keeper in the Keepers\' Rest, south of the vale road. Nobody has heard his bell toll and come back. He is very strong.' },
    doneText: 'The First Keeper has put his bell down at last.',
  },
  {
    id: 'lostscouts',
    title: 'The Lost Scouts',
    from: (st) => `Reeve Alder, ${campOr(st, 'Brindle')}`,
    started: (st) => f(st, 'scouts_quest'),
    done: (st) => f(st, 'scouts_done'),
    next: (st) => {
      const n = scoutsBack(st);
      return n >= 4 ? { step: `All four scouts are safe. Tell Reeve Alder ${f(st, 'ch10_start') ? 'in Brindle' : 'in the command tent at Lastlight'}.`, report: true } : { step: `Find Alder's four scouts, one on each of Duskhold's lower floors. Found: ${n} of 4.` };
    },
    doneText: 'Dunn, Ivy, Hob and Tansy are all home.',
  },
  {
    id: 'riderinblack',
    title: 'The Rider in Black',
    from: (st) => `Headwoman Marra, ${campOr(st, 'Brindle')}`,
    started: (st) => f(st, 'rider_quest'),
    done: (st) => f(st, 'rider_done'),
    next: (st) =>
      f(st, 'beat_rider') ? { step: `The Rider is gone. Tell Marra in ${campOr(st, 'Brindle')}.`, report: true } : { step: 'Find the Rider in the Black Stables, east off the Black Causeway.' },
    doneText: 'The wagons run again. He is only a story now.',
  },
  {
    id: 'answeringwell',
    title: 'The Answering Well',
    from: (st) => `Steward Ansel, ${campOr(st, 'Candlemere')}`,
    started: (st) => f(st, 'well_quest'),
    done: (st) => f(st, 'well_done'),
    next: (st) =>
      f(st, 'beat_answerer')
        ? { step: `The well is only a well. Tell Ansel in ${campOr(st, 'Candlemere')}.`, report: true }
        : { step: 'Silence whatever answers from the old well on the Black Causeway. It repeats the last thing it hears. It is very strong.' },
    doneText: 'You call down the well, and nothing calls back.',
  },
  {
    id: 'vigilsupper',
    own: true,
    title: 'The Vigil Supper',
    from: 'the cook, Brindle inn',
    started: (st) => f(st, 'supper_asked') || f(st, 'vg_supper'),
    done: (st) => f(st, 'vg_supper'),
    // nobody has gone home the morning after, so supper turns into breakfast
    next: (st) => ({ step: f(st, 'long_night_over') ? 'Two hundred guests, and now they want breakfast. Pay the cook in Brindle\'s inn 40000 gold to feed everyone.' : 'Two hundred guests and nine eggs. Pay the cook in Brindle\'s inn 40000 gold to feed everyone.' }),
    doneText: 'Everyone in the square was fed. Vex had four helpings.',
  },
  {
    id: 'roadlamps',
    own: true,
    title: 'Light the Road',
    from: 'the oil merchant, Brindle General Store',
    started: (st) => f(st, 'oil_asked') || f(st, 'vg_oil'),
    done: (st) => f(st, 'vg_oil'),
    closed: (st) => f(st, 'long_night_over') && 'The road stayed dark that night. In the morning it didn\'t need lamps.',
    next: () => ({ step: 'Pay the oil merchant in Brindle\'s store 60000 gold to fill the lamps along the road. They will shine in the last battle.' }),
    doneText: 'Every lamp from the coast to the pass is full.',
  },
  {
    id: 'pim',
    title: 'Tam\'s Sister',
    from: 'Tam, Brindle',
    started: (st) => f(st, 'pim_quest'),
    done: (st) => f(st, 'pim_reward'),
    next: (st) =>
      f(st, 'pim_found')
        ? { step: 'Pim has gone home. Tell Tam in Brindle.', report: true }
        : { step: 'Pim climbed down the well with a lantern and hasn\'t come back. Look for her below the Well Stair, in the south-west.' },
    doneText: 'Pim is home, and is putting lanterns round the well so nobody else gets lost.',
  },
  {
    id: 'firstfour',
    own: true,
    title: 'The First Four',
    from: 'four old graves, the Heart Road',
    started: (st) => f(st, 'first_seen'),
    done: (st) => f(st, 'beat_firstfour'),
    next: () => ({ step: 'Four shades wait in the First Hall, west of the Heart Road under Brindle. They are very strong.' }),
    doneText: 'They have lain down at last, all four together.',
  },
  // two strong foes nobody pays for: a rumour in a town, or the first look at the place, opens the entry
  {
    id: 'deephollow',
    own: true,
    title: 'What Looks Back',
    from: 'Smith Hobb, Greyfen',
    started: (st) => f(st, 'deep_rumour') || f(st, 'beat_gloamheart'),
    done: (st) => f(st, 'beat_gloamheart'),
    next: () => ({ step: 'Something whispers under Hollow Mine. The iron door in the north shaft, by the way out to the Duskmoor, leads down to Deep Hollow. Whatever is there is very strong.' }),
    doneText: 'The whispering under the mine has stopped.',
  },
  {
    id: 'mirrorqueen',
    own: true,
    title: 'The Mirror Queen',
    from: 'the glassblower, Cullet',
    started: (st) => f(st, 'queen_rumour') || f(st, 'beat_mirrorqueen'),
    done: (st) => f(st, 'beat_mirrorqueen'),
    next: () => ({ step: 'Somebody in the Mirror Caverns, north-east on the Kiln Isle, collects reflections. Look for her in the last hall.' }),
    doneText: 'She broke along every line at once. Somebody looked relieved.',
  },
];

/** Everything taken on: open entries first (in story order), then finished ones. */
export function questLog(st: GameState): QuestEntry[] {
  const out: QuestEntry[] = [];
  for (const q of QUESTS) {
    if (!q.started(st)) continue;
    const from = typeof q.from === 'string' ? q.from : q.from(st);
    const over = !q.done(st) && q.closed?.(st);
    if (q.done(st) || over) {
      out.push({ id: q.id, title: q.title, kind: 'quest', from, step: over || q.doneText, state: 'done', ...(over ? { missed: true } : {}) });
      continue;
    }
    const n = q.next(st);
    out.push({ id: q.id, title: q.title, kind: 'quest', from, step: n.step, state: n.report ? 'report' : 'open' });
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
  if (f(st, 'lamp_seen')) {
    const n = undone(st).length;
    const from = 'the Dawnshard, by Kael\'s door';
    if (f(st, 'last_light')) out.push({ id: 'lastlight', title: 'Every Last Light', kind: 'quest', from, step: 'Every quest and every bounty in Aldmere, done.', state: 'done' });
    else out.push({ id: 'lastlight', title: 'Every Last Light', kind: 'quest', from, step: n ? `Finish every quest and bounty: ${n} left. The lamp knows which.` : 'Everything is done. Go and see the lamp by Kael\'s door in Brindle.', state: n ? 'open' : 'report' });
  }
  const rank = { report: 0, open: 0, done: 1 } as const;
  return out.map((e, i) => ({ e, i })).sort((a, b) => rank[a.e.state] - rank[b.e.state] || a.i - b.i).map(({ e }) => e);
}

/** How many people the party has done something for (the credits). */
export const helped = (st: GameState) => QUESTS.filter((q) => !q.own && q.done(st)).length;

/** Every quest and bounty not finished yet, asked for or not. One that can't be done any more doesn't count. */
export function undone(st: GameState): { title: string; from: string }[] {
  const quests = QUESTS.filter((q) => !q.done(st) && !q.closed?.(st)).map((q) => ({ title: q.title, from: typeof q.from === 'string' ? q.from : q.from(st) }));
  const bounties = BOUNTIES.filter((b) => bountyStatus(st, b.id) !== 'paid').map((b) => ({ title: b.name, from: `the bounty board, ${BOARD_TOWN[b.board] ?? b.board}` }));
  return [...quests, ...bounties];
}

/** The short tag on the right of a log row. */
export function questTag(e: QuestEntry) {
  if (e.missed) return 'Over';
  if (e.state === 'done') return 'Done';
  if (e.state === 'report') return e.kind === 'bounty' ? 'Claim!' : 'Report';
  return e.kind === 'bounty' ? 'Bounty' : 'Quest';
}
