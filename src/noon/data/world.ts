/** Every map of The Long Noon, by id. */
import { MAPS1, type NoonMap } from './maps';
import { MAPS2 } from './maps2';
import { MAPS3 } from './maps3';
import { MAPS4 } from './maps4';
import { MAPS5 } from './maps5';
import { MAPS6 } from './maps6';
import { MAPS7 } from './maps7';
import { MAPS8 } from './maps8';
import { MAPS9 } from './maps9';
import { MAPS10 } from './maps10';

export const NOON_MAPS: Record<string, NoonMap> = { ...MAPS1, ...MAPS2, ...MAPS3, ...MAPS4, ...MAPS5, ...MAPS6, ...MAPS7, ...MAPS8, ...MAPS9, ...MAPS10 };
