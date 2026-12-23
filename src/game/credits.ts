/** What the credits say, written from the save: how each hero's story goes on, what the party did, and who made it. Pure. */
import { BOUNTIES } from '../data/bounties';
import { questLog } from './quests';
import { hasFlag, type GameState } from './state';

export type CreditLine = { kind: 'title' | 'head' | 'text'; text: string } | { kind: 'gap'; size?: number };

export interface CreditFacts {
  title: string;
  /** play time, h:mm */
  time: string;
  /** name and level by hero id */
  heroes: Record<string, string>;
  places: number;
}

const gap = (size?: number): CreditLine => ({ kind: 'gap', size });
const head = (text: string): CreditLine => ({ kind: 'head', text });
const text = (t: string): CreditLine => ({ kind: 'text', text: t });

const AFTER: Record<string, (st: GameState) => string> = {
  kael: (st) =>
    hasFlag(st, 'morvane_home')
      ? 'took his father\'s sun down off the sword and nailed it over the door. On Sundays an old man with ink on his cuffs comes to supper, and tells him stories about Aldric.'
      : 'took his father\'s sun down off the sword and nailed it over the door. Once a year he walks to a white stone on a hill, and says what the weather is like.',
  lyra: () => 'became the Elder\'s apprentice again, and burned down the shed again. She still shouts at the sky. These days, she says, it is only to be friendly.',
  tobin: (st) =>
    hasFlag(st, 'beat_palechoir')
      ? 'opened the Quiet House, and it has not been quiet since. There are eleven candles by the door, and somebody always remembers to light them.'
      : 'went back to the chapel in Port Wyn. There is a queue most mornings. He has been to the fish market twice.',
  vex: (st) =>
    hasFlag(st, 'heart_vex')
      ? 'sails a small fast ship called the Seven Spoons. It carries people who need to be somewhere else, quickly, and it has never once charged a child.'
      : 'gave it all up for an honest life, and lasted nine days. Then a great many locked doors in Aldmere were found standing open.',
};

export function creditLines(st: GameState, f: CreditFacts): CreditLine[] {
  const done = questLog(st).filter((q) => q.state === 'done' && !q.missed);
  const quests = done.filter((q) => q.kind === 'quest').length;
  const hunts = BOUNTIES.filter((b) => hasFlag(st, `bounty_paid:${b.id}`)).length;
  const out: CreditLine[] = [{ kind: 'title', text: f.title.toUpperCase() }, gap(6), text('The Long Night is over.'), gap(34)];
  for (const h of st.party) {
    out.push(head(f.heroes[h.id] ?? h.id), text(`${(f.heroes[h.id] ?? '').split(',')[0]} ${AFTER[h.id](st)}`), gap(26));
  }
  out.push(head('Sable'), text('mended the fence. It is the worst fence in Brindle, and nobody is allowed to replace it.'), gap(26));
  out.push(head('The Dawnshard'), text('hangs on a hook by a door in Brindle. Anybody can borrow it. Everybody brings it back.'), gap(40));
  out.push(head('The road you took'));
  out.push(text(`${f.time} on the road`));
  out.push(text(`${st.steps.toLocaleString('en-US')} steps`));
  if (quests) out.push(text(`${quests} ${quests === 1 ? 'person' : 'people'} helped along the way`));
  if (hunts) out.push(text(`${hunts} of ${BOUNTIES.length} bounties paid`));
  if (hasFlag(st, 'beat_firstfour')) out.push(text('Four old friends laid to rest'));
  out.push(gap(40));
  out.push(head('Story, art, music and code'), text('drawn, written and played entirely in code, with Claude'), gap(20));
  out.push(head('Built with'), text('Phaser, TypeScript and Vite'), gap(20));
  out.push(head('Tested by'), text('one very patient player, on a phone'), gap(40));
  out.push(text('Every light on every hill was somebody.'), gap(10), text('Thank you for being one of them.'), gap(60));
  return out;
}
