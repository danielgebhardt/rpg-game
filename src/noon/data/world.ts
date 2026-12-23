/** Every map of The Long Noon, by id. */
import { MAPS1, type NoonMap } from './maps';
import { MAPS2 } from './maps2';

export const NOON_MAPS: Record<string, NoonMap> = { ...MAPS1, ...MAPS2 };
