// A cycle-by-cycle port of the RTL in Jehka/aiMemory: a 64-word memory that reads ahead.
// Checked against the Verilog testbench by test/check-memory.js.
(function (root) {
  const ENTRIES = 8, THETA = 24, PROBE = 8, FEATURES = 5, WMAX = 127;
  const clip = v => Math.max(-WMAX, Math.min(WMAX, v)), s7 = v => ((v & 127) ^ 64) - 64;

  class Memory {
    // ahead: how many strides ahead it fetches. fetch: read ahead at all. gate: let the perceptron decide.
    constructor(o) {
      Object.assign(this, { ahead: 2, fetch: true, gate: true }, o);
      this.streams = Array.from({ length: 4 }, () => ({ last: 0, seen: false, stride: 0, conf: 0 }));
      this.p = { addr: 0, valid: false, high: 0, max: 0, match: 0 };
      this.bias = 0; this.w = Array(FEATURES).fill(0); this.hist = 0; this.idle = 0;
      this.train = null; this.train2 = null;
      this.buf = Array(ENTRIES).fill(null); this.wptr = 0;
      this.s0 = null; this.s1 = null; this.hitPending = false;
      this.count = { reads: 0, hits: 0, issued: 0, wasted: 0, array: 0, wait: 0 };
    }
    score(x) { return this.w.reduce((a, w, j) => a + (x >> j & 1 ? w : -w), this.bias); }
    // One clock. req is { addr, sid } or null. Returns what happened in this clock.
    clock(req) {
      const P = this.p, c = this.count, out = { ready: true, hit: false, miss: false, launch: -1, held: false, reply: this.hitPending || !!(this.s1 && !this.s1.pf), fill: -1, dropped: -1 };
      let hit = -1;
      if (req) this.buf.forEach((e, i) => { if (e && e.addr === req.addr) hit = i; });
      if (hit >= 0 && this.s0 && !this.s0.pf) out.ready = false;
      const accept = !!req && out.ready, x = (P.match << 4) | (P.max << 3) | (P.high << 2) | this.hist;
      const dup = this.buf.some(e => e && e.addr === P.addr) || [this.s0, this.s1].some(s => s && s.addr === P.addr);
      const chance = this.fetch && !accept && P.valid && !dup, go = this.score(x) >= 0, probe = this.idle === PROBE - 1 && !go;
      const launch = chance && (go || probe || !this.gate);
      out.held = chance && !launch;
      // Learn from the outcome registered one clock ago.
      const t = this.train2;
      let w = this.w, bias = this.bias;
      if (t && ((t.y >= 0) !== t.good || Math.abs(t.y) <= THETA)) {
        const d = t.good ? 1 : -1;
        bias = clip(bias + d); w = w.map((v, j) => clip(v + (t.x >> j & 1 ? d : -d)));
      }
      const train2 = this.train && { x: this.train.x, good: this.train.good, y: this.score(this.train.x) };
      if (this.train) this.hist = (this.hist << 1 | (this.train.good ? 1 : 0)) & 3;
      if (chance) this.idle = go || probe ? 0 : this.idle + 1;
      let train = null;
      const fill = this.s1 && this.s1.pf ? this.s1 : null, victim = this.buf[this.wptr];
      if (accept && hit >= 0) { out.hit = true; train = { x: this.buf[hit].x, good: true }; c.hits++; c.wait += 1; }
      if (accept && hit < 0) { out.miss = true; c.wait += 2; }
      if (accept) c.reads++;
      if (out.hit) this.buf[hit] = null;
      if (fill) {
        out.fill = fill.addr;
        this.buf[this.wptr] = { addr: fill.addr, x: fill.x };
        this.wptr = (this.wptr + 1) % ENTRIES;
        if (victim && !out.hit) { train = { x: victim.x, good: false }; c.wasted++; }
        if (victim && !(out.hit && victim.addr === req.addr)) out.dropped = victim.addr;
      }
      if (launch) { c.issued++; out.launch = P.addr; }
      if (launch || out.miss) c.array++;
      this.s1 = this.s0;
      this.s0 = launch || out.miss ? { pf: launch, addr: launch ? P.addr : req.addr, x } : null;
      this.hitPending = out.hit;
      if (accept) this.learnStride(req);
      this.train = train; this.train2 = train2; this.w = w; this.bias = bias;
      return out;
    }
    learnStride({ addr, sid }) {
      const e = this.streams[sid || 0], delta = addr - e.last, match = e.seen && delta === e.stride, was = e.conf, seen = e.seen;
      const stride = match || was ? e.stride : delta, conf = !seen ? was : match ? Math.min(3, was + 1) : Math.max(0, was - 1);
      this.p = { addr: (addr + stride * this.ahead) & 63, valid: seen && was >= 1 && stride !== 0, high: conf >= 2 ? 1 : 0, max: conf === 3 ? 1 : 0, match: match ? 1 : 0 };
      if (seen) { if (!match && was === 0) e.stride = delta; e.conf = conf; }
      e.last = addr; e.seen = true;
    }
  }

  // The shift register that makes the testbench's random addresses.
  class Lfsr {
    constructor() { this.v = 0xACE12345 >>> 0; }
    next() { const v = this.v; this.v = ((v << 1) | ((v >>> 31 ^ v >>> 21 ^ v >>> 1 ^ v) & 1)) >>> 0; return this.v & 63; }
  }
  root.MemoryModel = { Memory, Lfsr };
  if (typeof module !== "undefined") module.exports = root.MemoryModel;
})(typeof window === "undefined" ? globalThis : window);
