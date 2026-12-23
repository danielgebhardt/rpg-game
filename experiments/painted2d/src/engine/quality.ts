/**
 * How sharp the picture is drawn, chosen by how the phone copes: frame times are judged half a second at a time by their
 * middle value (a stall while loading doesn't count), and sharpness goes down a step when frames are steadily late.
 * If fewer pixels don't help (a phone saving its battery runs at 30 whatever we do) the step is taken back. After a long
 * smooth spell it tries one step up again, once per step.
 */
const STEPS = [2, 1.75, 1.5, 1.25, 1];
const N = 32;

export class Quality {
  private ms = new Float32Array(N);
  private n = 0;
  private skip = 30;
  private late = 0;
  private smooth = 0;
  /** the middle frame time before the last step down, while waiting to see if it helped */
  private before = 0;
  private tried = new Set<number>();
  private frozen = 0;

  constructor(public res: number, private top: number) {}

  /** a scene change or a resize: the next frames say nothing about speed */
  rest(frames = 30) {
    this.skip = frames;
    this.n = 0;
  }

  /** one frame's time; true when `res` has changed */
  frame(ms: number): boolean {
    if (ms > 250) this.rest();
    if (this.skip > 0) return this.skip--, false;
    this.ms[this.n++] = ms;
    if (this.n < N) return false;
    this.n = 0;
    const mid = this.ms.sort()[N >> 1];
    if (this.frozen > 0) this.frozen--;
    if (this.before) {
      const was = this.before;
      this.before = 0;
      // no quicker: the pixels weren't the problem
      if (mid > was * 0.92 && this.res < this.top) {
        this.frozen = 120;
        return this.set(this.up());
      }
    }
    this.late = mid > 21 ? this.late + 1 : 0;
    this.smooth = mid < 17.6 ? this.smooth + 1 : 0;
    if (this.late >= 3 && !this.frozen && this.res > 1) {
      this.before = mid;
      return this.set(STEPS.find((s) => s < this.res - 0.01) ?? 1);
    }
    if (this.smooth >= 60 && this.res < this.top && !this.tried.has(this.up())) {
      this.tried.add(this.up());
      return this.set(this.up());
    }
    return false;
  }

  private up() {
    return Math.min(this.top, [...STEPS].reverse().find((s) => s > this.res + 0.01) ?? this.top);
  }
  private set(r: number) {
    this.res = r;
    this.late = this.smooth = 0;
    this.rest(12);
    return true;
  }
}
