/** Map & travel: the places the party has been to, and when it may go straight to one of them. SPOILERS, like the rest of this folder. */
import type { Dir } from '../../data/maps';
import type { NoonMap } from '../data/maps';
import { NOON_MAPS } from '../data/world';
import { has, type NoonState } from '../rules/state';
import { boardNews, boardsOf } from './boards';

export interface Stop { map: string; x: number; y: number; dir: Dir; from: string }
/** By hand for places reached by ship, cart and the like; a town is entered where its road leads (`off`). */
const by = (map: string, x: number, y: number, dir: Dir, from: string): Stop => ({ map, x, y, dir, from });
function off(road: string, map: string, from: string): Stop {
  const w = NOON_MAPS[road].warps.find((v) => v.to === map)!;
  return { map, x: w.tx, y: w.ty, dir: w.dir ?? 'up', from };
}
export const STOPS: Stop[] = [
  by('portwyn', 22, 26, 'up', 'started'), by('halfway', 16, 26, 'up', 'landed'),
  by('oldharbour', 20, 8, 'down', 'saw_harbour'), off('oldharbour', 'solenne', 'saw_solenne'),
  by('flats', 31, 38, 'up', 'saw_flats'), off('flats', 'sill', 'saw_sill'),
  by('orchard', 24, 41, 'up', 'saw_orchard'), off('orchard', 'eventide', 'saw_eventide'),
  by('under', 26, 40, 'up', 'saw_under'), off('under', 'ennelos', 'saw_ennelos'),
  by('avenue', 23, 46, 'up', 'saw_avenue'), off('avenue', 'downstairs', 'saw_down'),
  by('darkcoast', 21, 38, 'up', 'saw_coast'), off('darkcoast', 'owlight', 'saw_owl'),
  by('cloudroad', 23, 39, 'up', 'saw_sky'), off('cloudroad', 'loft', 'saw_loft'),
  by('westway', 46, 22, 'left', 'saw_way'), off('westway', 'dimpsey', 'saw_dimpsey'),
];

/** The page is in the menu from the first crossing on. */
export const canLookUp = (st: NoonState) => has(st, 'landed');

/** outdoors, but in the middle of a dungeon */
const DEEP = ['maze7', 'trunk3', 'hall7'];
/** Why the party can't travel from here just now, or ''. */
export function travelBlock(st: NoonState, map: NoonMap = NOON_MAPS[st.map]): string {
  if (!has(st, 'ch2_done') || (has(st, 'stop1') && !has(st, 'ch10_done'))) return 'Not now: the story needs you on the road.';
  const open = map.kind === 'town' || (map.kind === 'interior' && (!map.foes?.length || map.id === 'helping'));
  return open && !DEEP.includes(map.id) ? '' : 'Only from a town, or out in the open.';
}

export interface Place { stop: Stop; name: string; here: boolean; note: string; tag: string }
/** The places visited, in the order the story comes to them, with what waits at their boards. */
export function places(st: NoonState): Place[] {
  const room = NOON_MAPS[st.map];
  const here = STOPS.some((s) => s.map === st.map) ? st.map : room.kind === 'interior' ? room.exit?.to : undefined;
  return STOPS.filter((s) => has(st, s.from)).map((stop) => {
    const map = NOON_MAPS[stop.map];
    const news = boardsOf(map).map((b) => boardNews(st, b.board));
    const sum = (k: 'rewards' | 'notices') => news.reduce((n, b) => n + b[k], 0);
    const [rewards, notices] = [sum('rewards'), sum('notices')];
    const many = (n: number, s: string) => (n ? `${n} ${s}${n > 1 ? 's' : ''}` : '');
    return {
      stop, name: map.name, here: here === stop.map, tag: rewards ? 'Reward' : notices ? 'Notice' : '',
      note: [many(rewards, 'reward'), many(notices, 'new notice')].filter(Boolean).join(' and ').replace(/$/, rewards + notices ? ' at the board.' : ''),
    };
  });
}
