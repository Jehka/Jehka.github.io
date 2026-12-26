# Editing this site

Plain HTML, CSS and JavaScript with no build step. GitHub Pages serves the `main` branch.
Papers, projects, writing and background all come from `content.js`. Most requests need changes only there.

## Add a paper

Put it first in `papers`. It appears at the top of the Research section. An empty list shows nothing.

```js
{ when: "March 2027",
  title: "Full title of the paper",
  authors: "Jehkaran Singh and co-authors, in published order",   // optional
  venue: "Where it appeared, or: Preprint, not peer reviewed",     // optional
  summary: "One or two plain sentences: the problem, then the result.",
  links: [["Read the paper", "https://doi.org/..."], ["Code", "https://github.com/..."]] }
```

## Add a project

Add it to `projects`. Use any mix of `did`, `feature` and `list`.

```js
{ name: "Short name",                                  // also its label on the crossbar
  say: "One sentence saying what it is.",
  link: ["Short name on GitHub", "https://github.com/Jehka/..."],
  did: { rtl: "What was done, with a number if there is one" },   // crossbar junctions, keys from skills
  feature: { title: "Headline", text: ["First paragraph.", "Second."],
             image: "img/file.webp", alt: "What the picture shows" },   // or demo: "name"
  list: "One or two sentences for the short list." }
```

Images go in `img/` as WebP, about 1400 px wide and under 500 KB, with metadata removed.
A new interactive demo gets its own `js/<name>-demo.js` with `html` and `start(element)`, plus a script tag in `index.html`.
Port the real logic, then add a `test/check-<name>.js` that compares it with the RTL or measured data.
`feature.step` is one verb. It puts the project on the signal path at the top of the section, in the order of `projects`.
A new skill goes in `skills` and becomes a crossbar row. Keep the crossbar to about 14 projects.

## Rules for the text

- This repo is public, including its history. Never commit unpublished work, not even hidden or commented out.
- Describe the clock recovery capstone at abstract level only. Its demo is a textbook loop.
- Take every number from the project's own repo, and rerun its tests where possible.
- Say when a result comes from simulation and not hardware. Name team work as team work.
- Short, plain sentences in the first person. Say what the thing does before how it works.

## Before publishing

```
node test/check-content.js
node test/check-model.js
node test/check-crosstalk.js
node test/check-noc.js
node test/check-alarm.js
node test/check-memory.js
node test/check-recover.js
```

Then look at the page at desktop and phone widths.
