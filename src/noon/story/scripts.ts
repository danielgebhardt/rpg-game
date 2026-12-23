/** Every story script, by name. */
import { afterwards } from './after';
import { CH1 } from './ch1';
import { CH2 } from './ch2';
import { CH3 } from './ch3';
import { CH4 } from './ch4';
import { CH5 } from './ch5';
import { CH6 } from './ch6';
import { CH7 } from './ch7';
import { CH8 } from './ch8';
import { CH9 } from './ch9';
import { CH10 } from './ch10';
import type { Script } from './ctx';

export const SCRIPTS: Record<string, Script> = afterwards({ ...CH1, ...CH2, ...CH3, ...CH4, ...CH5, ...CH6, ...CH7, ...CH8, ...CH9, ...CH10 });
