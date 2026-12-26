// Everything on the site that changes over time lives in this file.
// After editing, run: node test/check-content.js
// Copy-and-paste templates for a new paper or project are in CLAUDE.md.
const SITE = {

  // Newest first. Each one appears at the top of the Research section.
  papers: [],

  positions: [
    { when: "January to June 2027", title: "Research intern, IIIT Delhi", text: "Full-time in the Algorithms to Architecture (A2A) Lab, with Prof. Sumit Darak." }
  ],

  interests: "AI for chip design. Reliability and fault injection. Memory and interconnect for accelerators.",

  questions: [
    { ask: "When a bit flips in a running processor, who notices?",
      text: "In my core, usually nobody. 49% of instruction-memory faults ended normally with a wrong answer. The core has no illegal-instruction trap, so nothing is ever flagged. I'd like to know how little hardware it takes to change that.",
      link: ["Try it yourself", "#flip"] },
    { ask: "When is a guess worth its energy?",
      text: "Letting a small perceptron veto prefetches cut the extra memory activity by 47% and gave back only a little of the speed. That trade is worth studying on real workloads." },
    { ask: "Why is so much of the delay in the wires?",
      text: "Routing took 74 to 84% of the critical path in my RV64 core, and 82% in Mini-NoC. Better logic alone would have fixed neither." }
  ],

  // The rows of the crossbar.
  skills: {
    research: { name: "Research", say: "I like questions a measurement can settle, and I say what the measurement can't." },
    rtl: { name: "RTL", say: "SystemVerilog and Verilog, from a small arbiter to a full system-on-chip." },
    verify: { name: "Verification", say: "I test the design, then I test the tests." },
    fpga: { name: "FPGA", say: "Working on the board, not only in simulation." },
    layout: { name: "Chip layout", say: "RTL to GDS with open tools: synthesis, floorplan, routing, timing and signoff." },
    analog: { name: "Analog and boards", short: "Analog, boards", say: "Circuits, packages and the boards they sit on." },
    code: { name: "Software", say: "Python, C, C++ and the web, usually to make hardware useful to someone." },
    words: { name: "Writing", say: "If I can't explain it, I haven't finished it." }
  },

  // Order here is the order on the page.
  //   did      puts the project on the crossbar: one line per skill used
  //   feature  gives it a large block, with an image or a demo
  //   list     gives it a short entry in the list
  projects: [
    { name: "MINERVA", say: "A RISC-V system-on-chip I took from a blank file to a finished layout.",
      link: ["MINERVA on GitHub", "https://github.com/Jehka/minervaPortfolio"],
      did: {
        research: "1,312 bit flips injected, and every outcome classified",
        rtl: "Five-stage pipeline, cache, DMA engine and crossbar",
        verify: "An independent model agreed on all 1,256 classified runs",
        fpga: "Closed at 100 MHz on a ZedBoard",
        layout: "45 MHz on Sky130, with clean DRC and LVS",
        words: "Every phase written up, including the bugs"
      } },

    { name: "Air-quality monitor", say: "Gas and light sensors that raise an alarm with no processor involved.",
      link: ["Air-quality monitor on GitHub", "https://github.com/Jehka/multiSignalProcessing"],
      did: {
        rtl: "Three sensors, moving limits and one alarm decision",
        verify: "42 self-checking simulation tests"
      },
      feature: {
        step: "Sense",
        title: "An alarm that learns what normal is",
        text: ["Two gas sensors and a light sensor, watched by FPGA logic with no processor involved. Gas sensors drift, so a fixed limit would soon be wrong. Mine moves with the room, using only shifts and adds.",
          "It judges an average of eight readings, so one bad one can't trip it. A sudden leak does. The catch is that it adapts: a slow enough leak gets taken for normal.",
          "This has run in simulation. The demo gives the same answers as that RTL on 3,282 test samples."],
        demo: "alarm"
      } },

    { name: "PYNQ filter", say: "A 27-tap streaming filter, from C++ to a PYNQ-Z2.",
      link: ["Try the filter below", "#pynq-filter"],
      did: {
        verify: "RTL co-simulation passes",
        fpga: "One sample every clock at 100 MHz",
        code: "Written in C++ with Vitis HLS, from a lab tutorial"
      },
      feature: {
        step: "Clean",
        title: "A streaming filter, from C++ to a PYNQ board",
        text: ["A 27-tap FIR filter I built in Vitis HLS, following a lab tutorial. It takes one sample every clock at 100 MHz, uses 6 DSP slices, and sits behind an AXI DMA on a PYNQ-Z2 so Python can stream data through it. RTL co-simulation passes.",
          "I've just started taking the same flow to an RFSoC 4x2."],
        demo: "filter"
      } },

    { name: "AI-assisted memory", say: "A memory that learns when fetching ahead is worth it.",
      link: ["AI-assisted memory on GitHub", "https://github.com/Jehka/aiMemory"],
      did: {
        research: "Is a prefetch worth the energy it costs?",
        rtl: "A perceptron that keeps learning in hardware",
        verify: "28% lower mean read latency in simulation"
      },
      feature: {
        step: "Remember",
        title: "A memory that guesses what you'll ask for next",
        text: ["Reading this memory takes two clock cycles. If it fetches a word before you ask, you get it in one. But a wrong guess still costs energy, so a small perceptron in the hardware learns when guessing is worth it.",
          "My first version guessed correctly and was still useless, because every word arrived a moment too late. Untick the first box to see it.",
          "Mean read latency falls 28% in simulation. The demo makes the same fetches as my RTL, in the same order."],
        demo: "memory"
      } },

    { name: "LPULite port", say: "An open-source language-model accelerator, moved from an Intel board to a ZedBoard.",
      link: ["LPULite port on GitHub", "https://github.com/Jehka/LPULite"],
      did: {
        research: "Profiling showed 89% of the time went on host writes",
        rtl: "Merged shifters to win back about 3,000 LUTs",
        fpga: "2.3 times the throughput with a hardware loader"
      },
      feature: {
        step: "Compute",
        title: "A language model on a small FPGA",
        text: ["A port of the open-source LPULite accelerator, from an Intel board to a ZedBoard. It runs a small character-level language model.",
          "It didn't fit, and then it wasn't fast. Both times the fix came from finding out where the problem really was. Try my options in order."],
        demo: "lpu", image: "img/lpu-board.webp", alt: "ZedBoard running the LPULite accelerator"
      } },

    { name: "Mini-NoC", say: "A network inside a chip. Every block has its own IP address.",
      link: ["Mini-NoC on GitHub", "https://github.com/Jehka/miniNOC"],
      did: {
        rtl: "A 9 by 10 packet crossbar with arbitration and backpressure",
        verify: "I planted 11 bugs and the testbenches caught 11",
        fpga: "Timing met at 70 MHz on a ZedBoard",
        code: "A bare-metal UDP and ARP stack",
        words: "I wrote the spec before the RTL"
      },
      feature: {
        step: "Send",
        title: "Mini-NoC, a network inside a chip",
        text: ["Eight endpoints and a shared memory joined by a packet switch I wrote from scratch. Every one has its own IP address, so a laptop can send a message straight to a block inside the FPGA.",
          "It closes timing at 70 MHz on a ZedBoard. To test the testbenches I planted 11 bugs, and they caught all 11.",
          "Below is a slowed-down model of the board. Its packets match my Wireshark captures bit for bit, and its turn-taking matches the simulated RTL."],
        demo: "noc", image: "img/noc-board.webp", alt: "ZedBoard running Mini-NoC with an Ethernet cable attached"
      } },

    { name: "Package signals", say: "How package traces distort and disturb the signals they carry.",
      link: ["Signal integrity on GitHub", "https://github.com/Jehka/package-interconnect-signal-integrity"],
      did: {
        research: "Audited mesh convergence across 66 solved variations",
        analog: "Impedance, loss and crosstalk extracted in Ansys",
        code: "Headline numbers recomputed in Python, no licence needed",
        words: "Rechecking my report exposed a mismatched comparison, now corrected"
      },
      feature: {
        step: "Survive",
        title: "How loud is the wire next door?",
        text: ["Two traces run side by side for 15 mm inside a chip package. Only one of them is switching. I extracted their resistance and capacitance in Ansys, and this circuit is built from those numbers.",
          "The surprise was solder mask. A 50 µm coat raised a trace's own capacitance by 14%, but its coupling to the neighbour by 59%."],
        demo: "crosstalk"
      } },

    { name: "Clock recovery", say: "A clock and data recovery IC for PCIe Gen1 and Gen2. In progress, with a team.",
      did: {
        verify: "The loop locks in transistor-level simulation at both speeds",
        rtl: "Divider, lock detect and deserialiser",
        layout: "Aiming for a signoff-clean layout",
        analog: "Phase detector, charge pump and ring oscillator"
      },
      feature: {
        step: "Recover",
        title: "Finding a clock that was never sent",
        text: ["Fast links send bits with no clock beside them. The receiver has to work one out from the edges in the data, then read every bit near its middle.",
          "That's my capstone: a low-power clock and data recovery IC for PCIe Gen1 and Gen2, made with two teammates and guided by Dr. Prashant Kumar. The loop locks in transistor-level simulation at both speeds. We're now moving it to a smaller process, with layout after that.",
          "This demo is a textbook loop that shows the idea. It isn't our circuit."],
        demo: "recover"
      } },

    { name: "Optical data logger", say: "My first complete FPGA pipeline, from a light sensor to a laptop.",
      link: ["Optical data logger on GitHub", "https://github.com/Jehka/opticalFPGADataAcquistion"],
      did: {
        rtl: "SPI, a FIFO buffer and UART, all written by hand",
        verify: "The whole pipeline runs end to end in simulation",
        analog: "A light sensor front end with a 106 Hz anti-alias filter"
      },
      list: "Samples a light sensor a thousand times a second and streams it to a laptop. The air-quality monitor grew out of it." },

    { name: "Board diagnostics", say: "Made during a summer internship with the Indian Air Force.",
      did: {
        analog: "A handheld finder for thermal faults on circuit boards",
        code: "An interactive dashboard for repairs in the field"
      } },

    { name: "Sake of Thought", say: "A shop site for a small business that sells hand-painted cups.",
      link: ["Visit Sake of Thought", "https://sosrish.github.io/sakeofthought/"],
      did: { code: "A cart that turns into a WhatsApp order" },
      list: "A shop site for a small business selling hand-painted terracotta cups. The cart writes the whole order into a WhatsApp message." },

    { name: "Theology Subtext", say: "My blog, where nothing is only what it appears to be.",
      link: ["Read Theology Subtext", "https://theologysubtext.space"],
      did: { code: "Built with Next.js, written in Notion", words: "Essays on books and films, and a few poems" } },

    { name: "RV64 processor", link: ["RV64 on GitHub", "https://github.com/Jehka/rv64"],
      list: "A 64-bit single-cycle core, implemented 18 ways to learn what limits its speed. The answer was wiring." },

    { name: "Clock-crossing arbiter", link: ["Arbiter on GitHub", "https://github.com/Jehka/hetrogeneousCDCArbitrer"],
      list: "Fair access for several asynchronous sensors, with each sample stamped at the moment it arrives." },

    { name: "AXI-Lite accelerators", link: ["Accelerators on GitHub", "https://github.com/Jehka/fpgaAxiAccelerator"],
      list: "A moving-average filter and a threshold comparator, each with its own C driver." }
  ],

  writing: [
    { title: "The architecture of unreality", about: "four parts on Orwell's 1984", url: "https://theologysubtext.space/blog/1984-part1" },
    { title: "The Architecture of Guilt", about: "on Crime and Punishment", url: "https://theologysubtext.space/blog/crime-and-punishment" },
    { title: "On Obsession, Discipline, and the Cost of Becoming Exceptional", about: "on Whiplash", url: "https://theologysubtext.space/blog/whiplash" },
    { title: "Paradox", about: "a poem", url: "https://theologysubtext.space/blog/paradox" }
  ],

  background: [
    ["Studying", "B.Tech in Electronics and Computer Engineering (microelectronics), UPES Dehradun. CGPA 8.7, graduating June 2027."],
    ["Before that", "Electronics Engineering Technician diploma, Seneca College, Canada, and work in Toronto."],
    ["Internship", "Indian Air Force, summer 2026. Reliability checks on RF modules, a handheld finder for thermal faults on circuit boards, and a diagnostics dashboard for field repairs."],
    ["Capstone", "A low-power clock and data recovery IC for PCIe Gen1 and Gen2, in progress with a team."],
    ["Certificates", "VLSI Design Flow: RTL to GDS. ISWDP Advanced Level, from Samsung, IISc and Synopsys."]
  ]
};
if (typeof module !== "undefined") module.exports = SITE;
