// Browser port of MINERVA's P5 reference model (minervaPortfolio/sw/p5/model.py).
// An RV32I interpreter plus the SoC's 4 KB write-back cache and address map.
// Check it against the campaign data with: node test/check-model.js
(function (root) {
  const IMEM = 0x30000, IMEM_SIZE = 0x1000, DMEM_SIZE = 0x4000;
  const GATE = 0x7c, WORK = 0x20; // WORK is a word index
  const MARKER = 0x600d1000;
  const INPUT = [0x13, -7, 0x7fff, 42, 0, -1000, 5, 0x1234];
  const PROGRAM = [0x413,0x10000493,0x800293,0x513,0x42303,0x64a023,0x151513,0x654533,0x440413,0x448493,0xfff28293,0xfe0292e3,0x12a02023,0x700293,0x10000493,0x700e13,0x4a303,0x44a383,0x63d663,0x74a023,0x64a223,0x448493,0xfffe0e13,0xfe0e12e3,0xfff28293,0xfc029ae3,0x600d1337,0x12602223,0x1937,0x10092e83,0x11092e83,0x12092e83,0x6f];
  const HANG = "HANG", UNSURE = "UNCERTAIN";
  const sx = (v, b) => (v << (32 - b)) >> (32 - b);

  function image() {
    const m = new Uint32Array(IMEM_SIZE / 4);
    for (let r = 1; r < 32; r++) m[r - 1] = (r << 7) | 0x13; // clear registers
    m[GATE / 4] = 0x13;
    PROGRAM.forEach((w, i) => (m[WORK + i] = w));
    return m;
  }

  function run(flip) {
    const imem = image(), dmem = new Uint32Array(DMEM_SIZE / 4);
    INPUT.forEach((v, i) => (dmem[i] = v));
    if (flip) {
      if (flip.region === "dmem") dmem[flip.word] ^= 1 << flip.bit;
      else imem[WORK + flip.word] ^= 1 << flip.bit;
    }
    const tag = new Int32Array(256).fill(-1), dirty = new Uint8Array(256), dat = new Uint32Array(1024);
    const io = a => (a >= 0x10000 && a <= 0x100ff) || (a >= 0x20000 && a <= 0x200ff);
    const inImem = a => a >= IMEM && a < IMEM + IMEM_SIZE;
    const rd = a => {
      if (a < DMEM_SIZE) return dmem[a >>> 2];
      if (inImem(a)) return imem[(a - IMEM) >>> 2];
      throw io(a) ? UNSURE : HANG;
    };
    const wr = (a, v) => {
      if (a < DMEM_SIZE) dmem[a >>> 2] = v;
      else if (inImem(a)) imem[(a - IMEM) >>> 2] = v;
      else throw io(a) ? UNSURE : HANG;
    };
    const slot = a => {
      const i = (a >>> 4) & 255, t = a >>> 12;
      if (tag[i] !== t) {
        if (tag[i] !== -1 && dirty[i])
          for (let k = 0; k < 4; k++) wr(((tag[i] << 12) | (i << 4) | (k << 2)) >>> 0, dat[i * 4 + k]);
        const base = (a & ~15) >>> 0, line = [];
        for (let k = 0; k < 4; k++) line.push(rd(base + k * 4));
        dat.set(line, i * 4); tag[i] = t; dirty[i] = 0;
      }
      return i;
    };
    const load = a => dat[slot(a) * 4 + ((a >>> 2) & 3)];
    const store = (a, v) => { const i = slot(a); dat[i * 4 + ((a >>> 2) & 3)] = v; dirty[i] = 1; };

    const x = new Int32Array(32);
    let pc = IMEM, steps = 0, state = "RUN";
    try {
      for (;;) {
        if (steps++ >= 400000) throw HANG;
        if (pc & 3) throw UNSURE;
        const n = rd(pc) | 0;
        const op = n & 127, d = (n >>> 7) & 31, f3 = (n >>> 12) & 7, f7 = n >>> 25;
        const a = x[(n >>> 15) & 31], b = x[(n >>> 20) & 31];
        const I = n >> 20, S = sx((f7 << 5) | d, 12);
        const B = sx(((n >>> 31) << 12) | (((n >>> 7) & 1) << 11) | (((n >>> 25) & 63) << 5) | (((n >>> 8) & 15) << 1), 13);
        const J = sx(((n >>> 31) << 20) | (((n >>> 12) & 255) << 12) | (((n >>> 20) & 1) << 11) | (((n >>> 21) & 1023) << 1), 21);
        let next = (pc + 4) >>> 0, w = null;
        if (op === 0x37) w = n & ~4095;
        else if (op === 0x17) w = pc + (n & ~4095);
        else if (op === 0x6f) { w = pc + 4; next = (pc + J) >>> 0; }
        else if (op === 0x67) { w = pc + 4; next = ((a + I) & ~1) >>> 0; }
        else if (op === 0x63) {
          if (f3 === 2 || f3 === 3) throw UNSURE;
          const t = [a === b, a !== b, 0, 0, a < b, a >= b, a >>> 0 < b >>> 0, a >>> 0 >= b >>> 0][f3];
          if (t) next = (pc + B) >>> 0;
        } else if (op === 0x03) {
          if (f3 === 3 || f3 > 5) throw UNSURE;
          const ad = (a + I) >>> 0, v = load((ad & ~3) >>> 0), s = (ad & 3) * 8;
          w = [sx(v >>> s, 8), sx(v >>> s, 16), v, 0, (v >>> s) & 255, (v >>> s) & 65535][f3];
        } else if (op === 0x23) {
          const ad = (a + S) >>> 0, al = (ad & ~3) >>> 0;
          if (f3 === 2) store(al, b);
          else if (f3 < 2) {
            const s = (ad & 3) * 8, m = (f3 ? 65535 : 255) << s;
            store(al, (load(al) & ~m) | ((b << s) & m));
          } else throw UNSURE;
        } else if (op === 0x13 || op === 0x33) {
          const reg = op === 0x33, o = reg ? b : I, s = o & 31, alt = f7 === 32;
          if (reg && f7 !== 0 && !alt) throw UNSURE;
          w = [reg && alt ? a - o : a + o, a << s, a < o ? 1 : 0, a >>> 0 < o >>> 0 ? 1 : 0, a ^ o, alt ? a >> s : a >>> s, a | o, a & o][f3];
        } // any other opcode executes as a NOP, as id_stage.sv does
        if (w !== null && d) x[d] = w;
        if (next === pc) break;
        pc = next;
      }
    } catch (e) {
      if (e !== HANG && e !== UNSURE) throw e;
      state = e;
    }
    return { state, steps, out: dmem.slice(0x40, 0x4a) };
  }

  const golden = run(null);
  function classify(flip) {
    const r = run(flip);
    if (r.out[9] === MARKER) r.verdict = r.out.every((v, i) => v === golden.out[i]) ? "MASKED" : "SDC";
    else r.verdict = r.state === UNSURE ? UNSURE : "NO_RESULT";
    return r;
  }

  const REG = "zero ra sp gp tp t0 t1 t2 s0 s1 a0 a1 a2 a3 a4 a5 a6 a7 s2 s3 s4 s5 s6 s7 s8 s9 s10 s11 t3 t4 t5 t6".split(" ");
  function disasm(n) {
    n |= 0;
    const op = n & 127, d = REG[(n >>> 7) & 31], f3 = (n >>> 12) & 7, f7 = n >>> 25;
    const a = REG[(n >>> 15) & 31], b = REG[(n >>> 20) & 31], I = n >> 20, S = sx((f7 << 5) | ((n >>> 7) & 31), 12);
    const B = sx(((n >>> 31) << 12) | (((n >>> 7) & 1) << 11) | (((n >>> 25) & 63) << 5) | (((n >>> 8) & 15) << 1), 13);
    const J = sx(((n >>> 31) << 20) | (((n >>> 12) & 255) << 12) | (((n >>> 20) & 1) << 11) | (((n >>> 21) & 1023) << 1), 21);
    const hop = v => (v === 0 ? "itself" : (v > 0 ? "+" : "") + v);
    const bad = "undefined encoding";
    if (op === 0x37 || op === 0x17) return `${op === 0x37 ? "lui" : "auipc"} ${d}, 0x${(n >>> 12).toString(16)}`;
    if (op === 0x6f) return `jal ${d}, ${hop(J)}`;
    if (op === 0x67) return `jalr ${d}, ${I}(${a})`;
    if (op === 0x63) { const m = ["beq", "bne", 0, 0, "blt", "bge", "bltu", "bgeu"][f3]; return m ? `${m} ${a}, ${b}, ${hop(B)}` : bad; }
    if (op === 0x03) { const m = ["lb", "lh", "lw", 0, "lbu", "lhu"][f3]; return m ? `${m} ${d}, ${I}(${a})` : bad; }
    if (op === 0x23) { const m = ["sb", "sh", "sw"][f3]; return m ? `${m} ${b}, ${S}(${a})` : bad; }
    if (op === 0x13) {
      const m = ["addi", "slli", "slti", "sltiu", "xori", f7 === 32 ? "srai" : "srli", "ori", "andi"][f3];
      return `${m} ${d}, ${a}, ${f3 === 1 || f3 === 5 ? I & 31 : I}`;
    }
    if (op === 0x33) {
      if (f7 !== 0 && f7 !== 32) return bad;
      const alt = f7 === 32;
      return `${[alt ? "sub" : "add", "sll", "slt", "sltu", "xor", alt ? "sra" : "srl", "or", "and"][f3]} ${d}, ${a}, ${b}`;
    }
    return "unknown opcode, runs as a nop";
  }

  root.Minerva = { PROGRAM, INPUT, golden, classify, disasm };
  if (typeof module !== "undefined") module.exports = root.Minerva;
})(typeof window !== "undefined" ? window : globalThis);
