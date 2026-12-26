// The Mini-NoC terminal and diagram. The behaviour is in noc.js; this file only draws it.
Object.assign(window.Demos, {
  noc: {
    full: true,
    html: `<div class="net"></div>
      <div class="term">
        <div class="log" role="log" aria-label="Terminal output" tabindex="0"></div>
        <form><label><span aria-hidden="true">&gt;</span><input type="text" aria-label="Command" autocomplete="off" autocapitalize="none" autocorrect="off" spellcheck="false" maxlength="80" placeholder="ping 10.10.10.13"></label><button type="submit">Run</button></form>
      </div>
      <div class="try">
        <button type="button" data-do="ping 10.10.10.13">Ping a block</button>
        <button type="button" data-do="send 10.10.10.13 hello chip">Send it a message</button>
        <button type="button" data-do="read 10.10.10.18">Read the memory</button>
        <button type="button" data-do="move 10.10.10.18 10.10.10.20">Move memory to a new address</button>
        <button type="button" data-do="rush">Everyone at once</button>
        <button type="button" data-do="help">All commands</button>
      </div>`,
    start(el) {
      const N = window.Noc, net = el.querySelector(".net"), log = el.querySelector(".log"), form = el.querySelector("form"), input = form.querySelector("input");
      const still = matchMedia("(prefers-reduced-motion: reduce)");
      const NS = "http://www.w3.org/2000/svg", BLUE = "#2b1fd6", PINK = "#d600c4", INK = "#0f1a3d";
      let board = new N.Board(), width = 0, G, issued = 0, queue = Promise.resolve();
      const who = d => (d === N.MEM ? "Memory" : `Endpoint ${d}`);

      /* ---- diagram ---- */
      function draw() {
        const W = width, small = W < 520, dy = 31, top = 42, H = top + dy * 8 + 20, mid = top + dy * 4;
        const tiny = W < 290, lw = tiny ? 50 : small ? 60 : 92, aw = tiny ? 52 : small ? 64 : 124, sw = small ? 26 : 54, rw = small ? 100 : 178;
        const sx = W - rw - sw - (small ? 8 : 16), ax = lw + (sx - lw - aw) / 2, rx = W - rw;
        G = { lx: lw, ax, aw, sx, sw, rx, mid, y: d => top + d * dy };
        const box = (x, w, h, a, b) => `<rect class="box" x="${x + 1}" y="${mid - h / 2}" width="${w - 2}" height="${h}"/><text x="${x + w / 2}" y="${mid + (b ? -4 : 5)}" text-anchor="middle">${a}</text>` + (b ? `<text class="dim" x="${x + w / 2}" y="${mid + 14}" text-anchor="middle">${b}</text>` : "");
        let s = `<svg viewBox="0 0 ${W} ${H}" height="${H}" role="group" aria-label="Laptop, processor, switch and nine addresses">
          <path class="wire" d="M${lw} ${mid}H${ax}M${ax + aw} ${mid}H${sx}"/>
          ${box(0, lw, 58, "Laptop", small ? "you" : N.LAPTOP)}${box(ax, aw, 58, small ? "ARM" : "ARM processor", small ? "+ table" : "+ address table")}
          <rect class="box" x="${sx}" y="24" width="${sw}" height="${H - 26}"/><text x="${sx + sw / 2}" y="15" text-anchor="middle">Switch</text>`;
        board.table.forEach(e => {
          const y = G.y(e.dst), name = small ? (e.dst === N.MEM ? "M" : e.dst) : who(e.dst);
          s += `<path class="wire" d="M${sx + sw} ${y}H${rx}"/><g class="port" role="button" tabindex="0" data-ip="${e.ip}" aria-label="Ping ${who(e.dst)} at ${e.ip}"><rect x="${rx}" y="${y - dy / 2}" width="${rw}" height="${dy}" fill="transparent"/><text class="n" x="${rx + 4}" y="${y + 5}">${name}</text><text class="ip" x="${W - 2}" y="${y + 5}" text-anchor="end">${e.ip}</text></g>`;
        });
        net.innerHTML = s + `<g class="live"></g></svg>`;
      }
      const wire = { // points a packet passes through
        arm: () => [[G.lx, G.mid], [G.ax + G.aw / 2, G.mid]],
        out: d => [[G.lx, G.mid], [G.sx + G.sw / 2, G.mid], [G.sx + G.sw / 2, G.y(d)], [G.rx, G.y(d)]],
        toMem: d => [[G.rx, G.y(d)], [G.sx + G.sw / 2, G.y(d)], [G.sx + G.sw / 2, G.y(N.MEM)], [G.rx, G.y(N.MEM)]]
      };
      const clear = () => { const l = net.querySelector(".live"); if (l) l.innerHTML = ""; };
      // Move a packet along points. A newer command makes older ones finish at once.
      function travel(points, colour, id, ms) {
        const live = net.querySelector(".live"), line = document.createElementNS(NS, "polyline"), dot = document.createElementNS(NS, "rect");
        line.setAttribute("points", points.join(" ")); line.setAttribute("fill", "none"); line.setAttribute("stroke", colour); line.setAttribute("stroke-width", 3); line.setAttribute("opacity", .45);
        dot.setAttribute("width", 14); dot.setAttribute("height", 14); dot.setAttribute("fill", colour);
        live.append(line, dot);
        const seg = points.slice(1).map((p, i) => Math.hypot(p[0] - points[i][0], p[1] - points[i][1])), all = seg.reduce((a, b) => a + b, 0);
        const place = f => {
          let d = f * all, i = 0;
          while (i < seg.length - 1 && d > seg[i]) d -= seg[i++];
          const t = seg[i] ? d / seg[i] : 0;
          dot.setAttribute("x", points[i][0] + (points[i + 1][0] - points[i][0]) * t - 7); dot.setAttribute("y", points[i][1] + (points[i + 1][1] - points[i][1]) * t - 7);
        };
        place(0);
        return new Promise(done => {
          const began = performance.now();
          const tick = now => {
            const f = still.matches || id !== issued || !dot.isConnected ? 1 : Math.min(1, Math.max(0, (now - began) / ms));
            place(f);
            if (f < 1) requestAnimationFrame(tick); else { dot.remove(); done(); }
          };
          requestAnimationFrame(tick);
        });
      }

      /* ---- terminal ---- */
      function say(text, cls) {
        const p = document.createElement("p"); p.textContent = text; if (cls) p.className = cls;
        log.append(p); while (log.children.length > 80) log.firstChild.remove();
        log.scrollTop = log.scrollHeight;
      }
      const note = t => say(t, "note");
      const isIp = s => /^\d{1,3}(\.\d{1,3}){3}$/.test(s || "") && s.split(".").every(x => +x < 256);
      const quiet = ip => { say("Request timed out."); note(`Nothing on the board answers for ${ip}.`); };
      const CODE = { 1: "E_TYPE", 3: "E_ALIGN", 4: "E_RANGE" };
      const MEANS = { 1: "Memory only takes reads and writes, and says so instead of failing silently.", 3: "Memory addresses must be a multiple of 8. The error comes back with the same tag, so the laptop knows which request failed.", 4: "That runs past the end of the 1,024-word memory." };

      async function carry(type, ip, opt, id) {
        const r = board.datagram(type, ip, opt);
        if (!r.ok) { await travel(wire.arm(), PINK, id, 450); return quiet(ip); }
        say(`sent      ${r.sent}  ${N.NAME[type]}`);
        await travel(wire.out(r.dst), PINK, id, 1100);
        say(`in switch ${r.routed}  destination f became ${r.dst}`);
        if (!r.reply) return type === N.DATA
          ? (say(`${who(r.dst)} received "${N.toText(r.body) || "data"}"`), note("The hardware table looked up the address and rewrote the header. This one went through the switch."))
          : note(`${who(r.dst)} isn't memory, so it has nothing to send back.`);
        await travel(wire.out(r.dst).reverse(), BLUE, id, 1100);
        say(`reply     ${r.reply.header}  ${N.NAME[r.reply.type]}${r.reply.code ? " " + CODE[r.reply.code] : ""}`);
        if (r.reply.code) return note(MEANS[r.reply.code]);
        if (r.dst === 0) return note("Endpoint 0 belongs to the processor, so the message loops through the switch and comes back.");
        if (r.reply.type === N.WRITE_RESP) return note("Stored. Read it back to check.");
        r.reply.words.forEach(w => say("          " + w));
        const t = N.toText(r.reply.words);
        note(t ? `That spells "${t}".` : /^feedface/.test(r.reply.words[0]) ? "The same four words my test wrote to the real board." : "Four words, straight from memory on the chip.");
      }
      const DO = {
        async ping([ip], id) {
          if (!isIp(ip)) return note("Try: ping 10.10.10.13");
          const r = board.ping(ip);
          if (r.kind === "self") return note("That's your own laptop in this setup.");
          await travel(wire.arm(), BLUE, id, 500);
          if (!r.ok) return quiet(ip);
          await travel(wire.arm().reverse(), BLUE, id, 500);
          say(`Reply from ${ip}: bytes=32 time<1ms TTL=128`);
          note(`The ARM processor answered for ${r.dst === N.MEM ? "the memory" : "endpoint " + r.dst}. Pings never enter the switch, but messages do.`);
        },
        send([ip, ...t], id) { return isIp(ip) && t.length ? carry(N.DATA, ip, { words: N.toWords(t.join(" ")) }, id) : note("Try: send 10.10.10.13 hello chip"); },
        write([ip, ...t], id) { return isIp(ip) && t.length ? carry(N.WRITE, ip, { words: N.toWords(t.join(" ").padEnd(32, "\0")) }, id) : note("Try: write 10.10.10.18 remember me"); },
        read([ip, at], id) {
          const addr = at === undefined ? 0x1200 : /^(0x)?[0-9a-f]{1,6}$/i.test(at) ? parseInt(at, 16) : NaN;
          return isIp(ip) && !isNaN(addr) ? carry(N.READ, ip, { addr }, id) : note("Try: read 10.10.10.18, or read 10.10.10.18 1203");
        },
        async move([a, b], id) {
          if (!isIp(a) || !isIp(b)) return note("Try: move 10.10.10.18 10.10.10.20");
          const r = board.move(a, b);
          if (r === "missing") return note(`Nothing is at ${a}. Type table to see where everything is.`);
          if (r === "taken") return note(`${b} is already in use.`);
          await travel(wire.arm(), BLUE, id, 500);
          draw();
          say(`${who(board.lookup(b)).toLowerCase()} is now at ${b}`);
          note(`One table entry changed, with no rebuild and no restart. ${a} has gone quiet.`);
        },
        async rush(_, id) {
          const all = [0, 1, 2, 3, 4, 5, 6, 7].sort(() => Math.random() - .5).slice(0, 4 + Math.floor(Math.random() * 3)).sort();
          const { start, order } = board.rush(all);
          say(`endpoints ${all.join(", ")} all want memory`);
          say(`next turn starts at ${start === 8 ? "memory" : start}, so the order is ${order.join(", ")}`);
          for (const d of order) await travel(wire.toMem(d), d % 2 ? BLUE : PINK, id, 420);
          note("One whole packet at a time. Whoever just went moves to the back, so nobody is starved. Run it again and the order changes.");
        },
        table() { board.table.forEach(e => say(`${e.ip.padEnd(15)} ${who(e.dst).toLowerCase()}`)); },
        reset() { board = new N.Board(); draw(); note("Everything is back where it started."); },
        clear() { log.textContent = ""; },
        help() { ["ping <address>", "send <address> <text>", "write <address> <text>", "read <address> [hex location]", "move <address> <new address>", "rush     several blocks ask for memory at once", "table    who is where", "reset    start again", "clear    empty this window"].forEach(t => say(t)); }
      };
      function run(line) {
        line = line.trim(); if (!line) return;
        const id = ++issued, [name, ...args] = line.split(/\s+/), f = Object.hasOwn(DO, name.toLowerCase()) && DO[name.toLowerCase()];
        queue = queue.then(async () => { clear(); say("> " + line, "cmd"); await (f ? f(args, id) : note(`I don't know "${name}". Type help for the commands.`)); }).catch(e => { console.error(e); });
      }
      form.addEventListener("submit", e => { e.preventDefault(); run(input.value); input.value = ""; });
      el.querySelectorAll("[data-do]").forEach(b => (b.onclick = () => run(b.dataset.do)));
      const hit = e => { const p = e.target.closest("[data-ip]"); if (p) run("ping " + p.dataset.ip); return p; };
      net.addEventListener("click", hit);
      net.addEventListener("keydown", e => { if ((e.key === "Enter" || e.key === " ") && hit(e)) e.preventDefault(); });
      new ResizeObserver(() => { const w = Math.round(net.clientWidth); if (w && w !== width) { width = w; draw(); } }).observe(net);
      note("Click an address to ping it, use the buttons, or type a command.");
    }
  }
});
