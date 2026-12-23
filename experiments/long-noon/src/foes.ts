/** Foes sculpted for HD-2D. Any foe not here has its small sprite lifted into shape instead. */
import type { Drawn } from '../../hd2d/src/art/mon1';

export const SCULPTED: Record<string, () => Drawn> = {};
