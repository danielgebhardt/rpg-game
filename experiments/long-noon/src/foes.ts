/** Foes sculpted for HD-2D. Any foe not here has its small sprite lifted into shape instead. */
import type { Drawn } from '../../hd2d/src/art/mon1';
import * as boss1 from './art/boss1';
import * as boss2 from './art/boss2';
import * as boss3 from './art/boss3';
import * as boss4 from './art/boss4';
import * as boss5 from './art/boss5';
import * as boss6 from './art/boss6';
import * as boss7 from './art/boss7';
import * as boss8 from './art/boss8';

const { oldpinch, wickmoth, gnomon, bosun, mooneel, longsleep, doldrum } = boss1;
export const SCULPTED: Record<string, () => Drawn> = { oldpinch, wickmoth, gnomon, bosun, mooneel, longsleep, doldrum, ...boss2, ...boss3, ...boss4, ...boss5, ...boss6, ...boss7, ...boss8 };
