// Checks the Mini-NoC demo against packets captured from the board (wireshark_capture_n3.pcapng
// in Jehka/miniNOC) and against the grant order of the real RTL, simulated in Icarus Verilog.
const fs = require("fs"), path = require("path"), N = require("../js/noc.js");
let bad = 0;
const same = (what, got, want) => { if (got !== want) { bad++; console.log(`${what}\n  got  ${got}\n  want ${want}`); } };
const feed = [0, 1, 2, 3].map(i => "feedface0000000" + i), b = new N.Board(), flat = r => r.header + r.words.join("");
const mem = "10.10.10.18", ep0 = "10.10.10.10";

const pay = ["1111222233334444", "aaaabbbbccccdddd", "0123456789abcdef"];
let r = b.datagram(N.DATA, ep0, { words: pay }, 0x71);
same("loopback sent", r.routed + r.body.join(""), "00000037100000001111222233334444aaaabbbbccccdddd0123456789abcdef");
same("loopback reply", flat(r.reply), "00000037100000001111222233334444aaaabbbbccccdddd0123456789abcdef");
r = b.datagram(N.WRITE, mem, { words: feed }, 0x72);
same("write sent", r.routed + r.body.join(""), "30800057200000000000000000001200feedface00000000feedface00000001feedface00000002feedface00000003");
same("write reply", flat(r.reply), "4800000720000000");
r = b.datagram(N.READ, mem, {}, 0x73);
same("read sent", r.routed + r.body.join(""), "108000273000000000000000000012000000000000000004");
same("read reply", flat(r.reply), "2800004730000000feedface00000000feedface00000001feedface00000002feedface00000003");
r = b.datagram(N.READ, mem, { addr: 0x1203, count: 1 }, 0x74);
same("misaligned read sent", r.routed + r.body.join(""), "108000274000000000000000000012030000000000000001");
same("misaligned read reply", flat(r.reply), "f800000743000000");
same("past the end", b.datagram(N.READ, mem, { addr: 1022 * 8, count: 4 }).reply.code, 4);
same("DATA to memory", b.datagram(N.DATA, mem, { words: feed }).reply.code, 1);

const seen = fs.readFileSync(path.join(__dirname, "arbiter-order.txt"), "utf8").trim().split(/\r?\n/), arb = new N.Arbiter();
seen.forEach((l, i) => { const [m, want] = l.split(":"); same(`arbiter round ${i}`, arb.order([0, 1, 2, 3, 4, 5, 6, 7].filter(k => m >> k & 1)).join(""), want); });

same("move", b.move(mem, "10.10.10.20"), "moved");
same("old address goes quiet", b.ping(mem).ok, false);
same("memory follows", b.datagram(N.READ, "10.10.10.20").reply.words.join(""), feed.join(""));
console.log(bad ? `${bad} mismatches` : `Matches the captured packets and ${seen.length} rounds of the RTL arbiter`);
process.exit(bad ? 1 : 0);
