/**
 * Every script in the game by name, filled in by scripts.ts. A chapter that runs another chapter's script looks it up here and
 * imports nothing but types from scripts.ts: a loop of imports there can leave a whole chapter out of a build without a word.
 */
import type { Ctx } from './scripts';

export const SCRIPTS: Record<string, (c: Ctx) => Promise<void>> = {};
