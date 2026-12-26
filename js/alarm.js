// A sample-by-sample port of the alarm chain in Jehka/multiSignalProcessing: an 8-sample
// average, a drifting baseline, a comparator with hysteresis, and the rule that joins the sensors.
// Checked against the simulated RTL by test/check-alarm.js.
(function (root) {
  const HIGH = 0x800, LOW = 0x400, TOP = 0xffff, SHIFT = 16;
  class Channel {
    constructor(shift) { this.leak = shift; this.taps = []; this.base = 0; this.hi = HIGH; this.lo = LOW; this.on = false; this.mean = 0; }
    sample(v) {
      const { hi, lo } = this; // the limits set by the previous sample
      this.taps.push(v); if (this.taps.length > 8) this.taps.shift();
      const n = this.taps.length, shift = n === 1 ? 0 : n === 2 ? 1 : n <= 4 ? 2 : 3;
      this.mean = this.taps.reduce((a, b) => a + b, 0) >> shift;
      this.base += this.mean - (this.base >> this.leak);
      if (this.on ? this.mean < lo : this.mean > hi) this.on = !this.on;
      this.limits();
    }
    limits() {
      this.hi = Math.min(TOP, (this.base >> this.leak) + HIGH); this.lo = Math.min(TOP, (this.base >> this.leak) + LOW);
    }
  }
  Channel.prototype.settle = function (v) { // as if it had read v for a long time
    this.taps = Array(8).fill(v); this.mean = v; this.base = v << this.leak; this.on = false; this.limits();
  };
  const LEVEL = ["Clear", "Warning", "Danger", "Critical"];
  class Monitor {
    constructor(shift = SHIFT) { this.ch = [0, 1, 2].map(() => new Channel(shift)); this.level = 0; this.from = 0; }
    sample(v) {
      this.ch.forEach((c, i) => c.sample(v[i]));
      const [a, b, c] = this.ch.map(x => x.on);
      [this.level, this.from] = a && b && c ? [3, 0] : a && b ? [2, 0] : b ? [1, 1] : a ? [1, 0] : c ? [1, 2] : [0, 0];
      return this.level;
    }
  }
  root.Alarm = { Channel, Monitor, LEVEL };
  if (typeof module !== "undefined") module.exports = root.Alarm;
})(typeof window === "undefined" ? globalThis : window);
