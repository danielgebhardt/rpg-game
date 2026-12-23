import { describe, expect, it } from 'vitest';
import { EASY, Pace, REST } from '../src/pace';

/** Pictures drawn in the last second of `secs`, on a screen that shows `hz` a second. */
function drawn(p: Pace, hz: number, moving: (t: number) => boolean, secs = 3, most?: number) {
  let n = 0;
  for (let i = 0; i < hz * secs; i++) {
    const t = (i * 1000) / hz + Math.sin(i * 7) * 0.4; // screens don't keep exact time
    if (p.due(t, moving(t), most) && t >= (secs - 1) * 1000) n++;
  }
  return n;
}
const near = (n: number, want: number) => expect(Math.abs(n - want), `${n} for ${want}`).toBeLessThanOrEqual(2);

describe('how often to draw', () => {
  it('keeps every picture of a 60 Hz screen while something moves', () => near(drawn(new Pace(), 60, () => true), 60));
  it('draws half of them on a 120 Hz screen', () => near(drawn(new Pace(), 120, () => true), 60));
  it('keeps a 90 Hz screen even', () => near(drawn(new Pace(), 90, () => true), 90));
  it.each([60, 90, 120])('eases off on a %i Hz screen when nothing moves', (hz) => near(drawn(new Pace(), hz, () => false), EASY));
  it('keeps to the battery saver while things move', () => near(drawn(new Pace(), 60, () => true, 3, EASY), EASY));
  it('is back at full speed with the picture after a touch', () => {
    const p = new Pace();
    drawn(p, 60, () => false);
    expect(p.rate).toBe(EASY);
    p.due(3000, false);
    p.touch(3010);
    expect(p.due(3016.7, false)).toBe(true);
  });
  it('stays there while a finger is down, and a moment after', () => {
    const p = new Pace();
    p.touch(0, true);
    near(drawn(p, 60, () => false), 60);
    p.touch(3000, false);
    expect(p.due(3000 + REST - 50, false)).toBe(true);
    expect(p.rate).not.toBe(EASY);
    p.due(3000 + REST + 50, false);
    expect(p.rate).toBe(EASY);
  });
});
