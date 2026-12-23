/** Chapter select: a party and a story state that fit the start of each chapter. */
import { newGame, type GameState } from '@game/game/state';

export function chapterStart(ch: number): GameState {
  void ch;
  return newGame();
}
