/** What the parts of the core share: is the menu open, is a fight on, options for tests. */
import type { World } from './world';
import type { Fight } from './fight';

export const S: { world: World | null; fight: Fight | null; menu: boolean; noEnc: boolean; busy: boolean } = { world: null, fight: null, menu: false, noEnc: false, busy: false };
