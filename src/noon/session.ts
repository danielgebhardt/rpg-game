/** The Long Noon game being played. */
import { newGame, type NoonState } from './rules/state';

let state: NoonState = newGame();
export const noon = () => state;
export function setNoon(st: NoonState) {
  state = st;
}
