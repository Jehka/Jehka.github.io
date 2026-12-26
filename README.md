# Jehkaran Singh, digital hardware

**Live site: [jehka.github.io](https://jehka.github.io)**

I write RTL, bring it up on FPGAs and take it through layout. Fault injection on a RISC-V core I built is one part of it: the site lets you flip any bit of a program running on a model of the chip and see what the damage does.

| Project | What it is |
|---|---|
| [MINERVA](https://github.com/Jehka/minervaPortfolio) | RISC-V SoC, run on a ZedBoard and laid out on Sky130 at 45 MHz |
| [Mini-NoC](https://github.com/Jehka/miniNOC) | Packet-switched on-chip network whose endpoints answer to IP addresses |
| [LPULite port](https://github.com/Jehka/LPULite) | Language-model accelerator moved from an Intel board to a ZedBoard |
| [AI-assisted memory](https://github.com/Jehka/aiMemory) | Hardware perceptron that decides when to prefetch |
| [RV64](https://github.com/Jehka/rv64) | 64-bit single-cycle core with an 18-run timing, power and area study |
| [Optical data logger](https://github.com/Jehka/opticalFPGADataAcquistion) | Light sensor to laptop through an FPGA, 1,000 samples a second |
| [Air-quality monitor](https://github.com/Jehka/multiSignalProcessing) | Three sensors filtered and combined in FPGA logic |
| [Package signal integrity](https://github.com/Jehka/package-interconnect-signal-integrity) | Field extraction and crosstalk simulation in Ansys |

## How the site works

Plain HTML, CSS and JavaScript. There is nothing to build.

- `content.js` holds the papers, projects, writing and background. This is the file to edit.
- `CLAUDE.md` explains how to add a paper or a project, with templates.
- `js/render.js` and `js/crossbar.js` build the page from `content.js`.
- `js/demos.js` has the filter and crosstalk demos, and `js/crosstalk.js` the circuit behind the second.
- `js/alarm.js` and `js/memory.js` are ports of the air-quality alarm and the AI-assisted memory. `js/alarm-demo.js` and `js/memory-demo.js` draw them.
- `js/recover.js` is a textbook clock recovery loop, not the capstone's circuit. `js/recover-demo.js` draws it.
- `js/lpu-demo.js` shows the measured numbers from the LPULite port report.
- `js/noc.js` models Mini-NoC, and `js/noc-demo.js` draws its diagram and terminal.
- `js/model.js` is a port of the MINERVA fault-injection reference model.
- `index.html` holds the fixed sections.

Preview it with `python3 -m http.server`, then open `localhost:8000`.

Before publishing, run the four checks:

```
node test/check-content.js     # mistakes in content.js
node test/check-model.js       # fault model against 1,312 rows of campaign data
node test/check-crosstalk.js   # crosstalk circuit against the Ansys results
node test/check-alarm.js       # alarm demo against the simulated RTL
node test/check-recover.js     # sanity checks for the clock recovery demo
node test/check-memory.js      # memory demo against the RTL, every prefetch in order
node test/check-noc.js         # Mini-NoC demo against captured packets and the RTL arbiter
```

Fonts are Saira, B612, B612 Mono and Newsreader, under the SIL Open Font License (see `fonts/`).
