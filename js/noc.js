// A model of Mini-NoC as seen from the laptop: addresses, headers, forwarding and arbitration.
// It follows github.com/Jehka/miniNOC (rtl/noc_pkg.sv, rr_arbiter.sv, fwd_table.sv, sw/noc_alias.c).
// Check it against real Wireshark captures and the simulated RTL: node test/check-noc.js
(function (root) {
  const DATA = 0, READ = 1, READ_RESP = 2, WRITE = 3, WRITE_RESP = 4, ERROR = 15;
  const NAME = { 0: "DATA", 1: "MEM_READ_REQ", 2: "MEM_READ_RESP", 3: "MEM_WRITE_REQ", 4: "MEM_WRITE_RESP", 15: "T_ERROR" };
  const MEM = 8, LAPTOP = "10.10.10.1";
  const hex = (v, n) => v.toString(16).padStart(n, "0");
  // {type 4, src 4, dst 4, length 16, tag 8, flags 4, zero 24}
  const header = (type, src, dst, len, tag, flags = 0) => hex(type, 1) + hex(src, 1) + hex(dst, 1) + hex(len, 4) + hex(tag, 2) + hex(flags, 1) + "000000";
  const word = v => hex(v, 16);
  const toWords = text => {
    const b = [...new TextEncoder().encode(text)].slice(0, 32), out = [];
    while (b.length % 8 || !b.length) b.push(0);
    for (let i = 0; i < b.length; i += 8) out.push(b.slice(i, i + 8).map(x => hex(x, 2)).join(""));
    return out;
  };
  const toText = words => {
    const b = words.join("").match(/../g).map(h => parseInt(h, 16));
    while (b.length && !b[b.length - 1]) b.pop();
    return b.length && b.every(x => x > 31 && x < 127) ? String.fromCharCode(...b) : null;
  };

  // One output's round robin: scan up from the pointer, keep the grant for the whole
  // packet, then move the pointer to just after the winner.
  class Arbiter {
    constructor(n = 9) { this.n = n; this.ptr = 0; }
    order(waiting) {
      const left = new Set(waiting), out = [];
      while (left.size) {
        let i = this.ptr;
        while (!left.has(i)) i = (i + 1) % this.n;
        left.delete(i); out.push(i); this.ptr = (i + 1) % this.n;
      }
      return out;
    }
  }

  class Board {
    constructor() {
      this.table = Array.from({ length: 9 }, (_, i) => ({ ip: `10.10.10.${10 + i}`, dst: i }));
      this.mem = new Map(["feedface00000000", "feedface00000001", "feedface00000002", "feedface00000003"].map((w, i) => [0x1200 / 8 + i, w]));
      this.arb = new Arbiter(); this.tag = 0x70;
    }
    lookup(ip) { const e = this.table.find(e => e.ip === ip); return e ? e.dst : -1; }
    nextTag() { return (this.tag = (this.tag + 1) & 255); }

    ping(ip) {
      if (ip === LAPTOP) return { kind: "self" };
      return { kind: "ping", ok: this.lookup(ip) >= 0, dst: this.lookup(ip) };
    }
    // What the memory port does with a request that has reached it.
    memory(type, tag, addr, payload, count) {
      const fail = code => ({ type: ERROR, header: header(ERROR, MEM, 0, 0, tag, code), code, words: [] });
      if (type === DATA) return fail(1);
      if (addr % 8) return fail(3);
      const n = type === READ ? count : payload.length;
      if (addr / 8 + n > 1024) return fail(4);
      if (type === WRITE) {
        payload.forEach((w, i) => this.mem.set(addr / 8 + i, w));
        return { type: WRITE_RESP, header: header(WRITE_RESP, MEM, 0, 0, tag), words: [] };
      }
      const words = Array.from({ length: n }, (_, i) => this.mem.get(addr / 8 + i) || word(0));
      return { type: READ_RESP, header: header(READ_RESP, MEM, 0, n, tag), words };
    }
    // A UDP datagram on port 5555. The laptop leaves DST as f and the hardware table fills it in.
    datagram(type, ip, { addr = 0x1200, words = [], count = 4 } = {}, tag = this.nextTag()) {
      const body = type === READ ? [word(addr), word(count)] : type === WRITE ? [word(addr), ...words] : words;
      const sent = header(type, 0, 15, body.length, tag), dst = this.lookup(ip);
      if (dst < 0) return { ok: false, sent, body };
      const routed = header(type, 0, dst, body.length, tag);
      let reply = null;
      if (dst === MEM) reply = this.memory(type, tag, addr, words, count);
      else if (dst === 0) reply = { type, header: routed, words: body };
      return { ok: true, sent, routed, body, dst, reply };
    }
    move(from, to) {
      const e = this.table.find(e => e.ip === from);
      if (!e) return "missing";
      if (to === LAPTOP || this.lookup(to) >= 0) return "taken";
      e.ip = to; return "moved";
    }
    rush(waiting) { const start = this.arb.ptr; return { start, order: this.arb.order(waiting) }; }
  }

  root.Noc = { Board, Arbiter, header, toWords, toText, NAME, DATA, READ, READ_RESP, WRITE, WRITE_RESP, ERROR, MEM, LAPTOP };
  if (typeof module !== "undefined") module.exports = root.Noc;
})(typeof window !== "undefined" ? window : globalThis);
