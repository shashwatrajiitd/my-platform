# Atlas walkthrough verification

[Silent workflow recording](preview.webm) · [Design and revisions](PLAN.md) · [Assets and licences](ASSETS.md) · [Browser scenarios](../../apps/web/e2e/walkthrough.pw.ts)

The recording follows the Configurator through a failed Silver check, the repair and human approval. All orders, money, agents and decisions belong to the fictional Atlas project. The revised chapters use a workflow canvas, independent checks and a revenue report. The original bell and casting studies were retired after visual review.

## Acceptance checks

| # | Check | Result and evidence |
| --- | --- | --- |
| 1 | Journey in both directions | **Partial.** The 90.92 s Play all capture started at the home invitation and reached the map with zero reported errors. The log saw 1–5, then 6–8 three times for Bronze, Silver and Gold, then 9–12. A rejection adds another visit. All 20 reverse trips reached the start. The walkthrough uses one camera. The invitation opens a new document and product panels change over the scene. Literal uninterrupted motion across that navigation remains unproven. It would require a persistent shared stage or a matched cross-document transition and a frame-by-frame check. |
| 2 | Fourteen techniques | **Partial against the original art direction.** The implementation table below identifies the adaptations and missing literal effects. Restoring the physical props would conflict with the later request for a recognizable Agent Fleet. |
| 3 | Comprehension without captions | **Partial.** An independent recording review identified the project flow and retry. Exact roles and the meaning of the report were unclear. See the viewing notes below. |
| 4 | Determinism and gates | **Passed.** 22 simulation tests, two outcome tests and two replay tests. Five seeds cover event prefixes, dependency completion, parallel workers and per-worker serialization. Tests exercise stale decisions, invalid approvals, deliberate corruption and retries. Skipping to delivery never publishes. |
| 5 | Rerun consequences | **Passed.** All eight votes tested. Independent checks covered 24 combinations with net, gross and Ask Atlas. For seed 64185, net took 200 simulated ticks. With the other two proposals approved, refusing preflight took 166 ticks and repeated the 12,462 vs 12,480 failure. Approving it caught 18 orders before validation and took 145 ticks. All three finished at $2,347,200. |
| 6 | Trace the final number | **Passed.** The default run has 137 causally linked events. $2,418,600 gross less $71,400 returns gives $2,347,200 net. Desktop and touch opened the accepted number, checked Gold, Silver and Bronze approvals, the missing orders, the client answer, BRD §2 and SOW §3, then expanded the history to find a rejected attempt and an invalid date. Rewinding before acceptance hides the trace. |
| 7 | Laptop and phone frame rate | **Laptop measured. Physical phone blocked.** Chrome averaged 59.47 animation callbacks/s on an Apple M5. WebKit phone emulation averaged 59.38 on that same computer. See limitations below. |
| 8 | Home page cost | **Strict no-regression claim unproven.** The deferred invitation adds about 1 kB of first-load JS. Desktop median LCP was unchanged. Emulated phone median LCP increased 4 ms. Measurements and next check below. |
| 9 | Browsers | **Partial.** Tested Chrome 159.0.8154.113, Chromium 153 and Playwright WebKit 26.6, including WebGPU, WebGL2 and failure to create a renderer. Edge and Firefox were unavailable and extra installs were declined. Playwright WebKit does not certify native Safari. Repeat the browser scenarios in all three branded browsers on available hardware before claiming full coverage. |
| 10 | Reduced motion | **Passed.** Both browser projects assert twelve illustrated chapters with no live canvas. Forced renderer failure also opens the reader. The twelve JPEGs are captures of this fictional route. |
| 11 | Controls and navigation | **Tested with limits.** Both browser projects passed signing, intake, configuration, rerouting, inspection, injected errors, interrupted holds, rejection, approval, publication, voting, map, replay and chapter skipping. Checked Enter, Space, arrow keys, pointer, emulated touch, explicit alternatives to drawing and dragging, 15 map dialogs and a 320 × 568 layout. A full physical touch and assistive-technology pass remains open. Repeat each path with a phone and screen reader to verify that matrix. |
| 12 | Sound | **Passed.** Sound starts off, including shared runs. Instrumented browser probes found zero audio contexts before activation and one after. Both engines reported zero signal during the wait and rejection, and different signals on failure and recovery. Hiding the tab or leaving the page shuts down the score. Page-hide tests in both projects confirm it stays off on return. Automated walkthrough checks use offline audio. |
| 13 | Sustained scrubbing | **Passed on the integrated workflow build.** Chrome WebGPU at 1280 × 800 completed 20 round trips in 603 seconds with no crash or console error. Each cycle saw 12 chapters and returned to chapter 1 with 48 geometries and four textures. Retained JS heap ranged from 17.12 to 18.08 MB after collection, ending at 17.72 MB without sustained growth. This run preceded the last emphasis, audio lifecycle and report rewind refinements. Those changes have shorter regression coverage. |
| 14 | Privacy | **Reviewed.** A separate validator reviewed the changed paths, generated browser files and twelve sampled frames of the video-only preview. No private material was found. The reference image and working briefs are excluded. Signing retains no drawing. Shared fragments contain the version, seed, position, votes and validated choices. The simulation makes no request to a client system. |
| 15 | Existing site | **Passed in the tested configurations.** Production web build generated 10 pages. Web type checking and targeted lint passed. All 109 unit tests in 20 files passed. The existing browser suite passed 88/88 in 5.6 minutes before the final design refinements. The final walkthrough run passed 22/22 in 1.3 minutes across desktop and touch. Existing image optimization warnings remain. |

## Techniques and visual tradeoffs

Paths below are relative to [the walkthrough source](../../apps/web/src/walkthrough) unless noted.

| Technique | Chapters | What the visitor can observe |
| --- | --- | --- |
| Page transition | 1 | The portfolio knot becomes a signature on paper. The home drawing or ordinary link carries signed state across document navigation. See the continuity limit in check 1. |
| Interactive liquid | 1, 6 | In ink.ts a pair of buffers spreads ink through uneven fibres and leaves a dry mark. In foundry.ts alternating shader targets propagate disturbances through the order rows. The final design presents data in place of molten metal. |
| Gaussian splatting | 2 | office.ts projects instanced ellipses from a synthetic Blender room at two detail levels. The [format and replacement procedure](OFFICE.md) describe the source. |
| GPU particles | 2, 3, 10 | Instanced points carry office evidence into a constellation and return as memories during review. |
| Audio response | 2, 5, 7, 10 | The event score and analyser drive the office, hall lighting, workflow activity and dream. Checks still have visual evidence with sound disabled. |
| Immersive 3D | 3, 10 | The hall, star field and perspective camera carry context from intake to the night review. |
| Exploded view | 4 | The selected agent opens into skill, tool, model and limit details as the configuration unfolds. This is a layered product view. A literal mechanical assembly was tried and removed. |
| Real-time simulation | 5–8, 11 | A seeded scheduler controls the workers, dependency joins, evidence and retries. The second run takes the approved policies. |
| Physics-based interaction | 4, 7 | An underdamped spring settles a fitted validator and draws attention to a failed check. A visitor can inject a bad date and watch repair. The revised check replaces the strike interaction. |
| Glass interfaces | 3, 8, 10 | Translucent surfaces separate questions, human decisions and proposed changes from the room. A literal refracting gate is absent. A shader-backed surface behind the controls would be needed for that effect. |
| Interactive shaders | 5–8, 10 | Worker activity changes the hall lights, the scene clock pauses for approval and the dream shifts the lighting to night. |
| Canvas navigation | 12 | The visitor can pan, zoom, fit and inspect fifteen map items, including decisions and failures from this run. |
| Scroll-controlled 3D | All | rail.ts moves one camera along the visits. timeline.ts reconstructs the visible prefix of the run, including retries, in either direction. |
| Cinematic storytelling | All | The same signed clause and order discrepancy link the office, documents, workflow, report and rerun. The technical cut at home and the product overlays are described in check 1. |

## Viewing notes

A fresh reviewer sampled a word-suppressed 89.84 s recording once per second. The review environment supplied some repository guidance automatically, so fully blind comprehension remains unverified. The reviewer inferred signing at 0–6 s, an office at 7–12 s, linked documents at 12–17 s, parallel work converging at 17–28 s, aggregation at 28–33 s and a check followed by human review at 34–43 s. They spotted a red retry around 48 s, recovery by 56 s, a third pass through 68 s, report bars at 69–73 s, three proposed changes at 73–79 s, two runs at 79–84 s and the closing map.

The exact repair was easy to miss. The final preview emphasizes the missing row and failed node in red, marks the approval path blocked and sends the handoff back to the builder. The next test needs a viewer outside the repository with only the revised wordless recording. Ask them who repairs the work, who approves it and what the bars mean.

## Performance method

The 24 s WebGPU traversals visited every chapter with no reported error. Chrome at 1440 × 900 produced 1,428 animation callbacks. WebKit at 390 × 844 with mobile and touch emulation produced 1,426. These measure browser callback cadence. They do not measure the display compositor or a phone GPU. No physical mid-range phone was available. Repeat on that hardware and capture presented frames and slow frames against the 30 fps target.

The [initial study](SITE_STYLE.md) used loopback HTTP. For a paired comparison, the benchmark alternated production builds of main at `39e11c9` and this work, discarding one warmup per build and taking nine fresh contexts per build and engine. The browser read files through Playwright interception. Values below are median milliseconds.

| Engine | Load before → after | First contentful paint | Largest contentful paint |
| --- | --- | --- | --- |
| Chrome desktop | 60.9 → 61.7 | 52 → 52 | 92 → 92 |
| WebKit emulated phone | 102 → 103 | 77 → 77 | 104 → 108 |

No walkthrough resource URL was requested on initial home load. Deferring Signature.tsx until near the invitation reduced the initial bundle estimate from 133 to 132 kB, against 131 kB on main. A physical device with controlled network conditions and repeated paired trials would help distinguish a small regression from measurement noise.

## Reproduction

Use the repository dependencies and installed Playwright engines. The commands below run from the project root. The reserved origin is intercepted from the production build. These checks need no listening server. The benchmark accepts an optional path to a separate baseline web build's .next directory. The recording tools require Chrome.

```sh
npm run build -w @portfolio/web
npm run type-check -w @portfolio/web
npm run test -w @portfolio/web
PORTFOLIO_URL=https://atlas.invalid npm run test:browser -w @portfolio/web -- e2e/walkthrough.pw.ts
node tools/walkthrough/record.cjs
node tools/walkthrough/record.cjs --blind
node tools/walkthrough/benchmark.cjs
node tools/walkthrough/soak.cjs
```

The recordings go to `out/atlas/`. Running `preview.cjs` or `stills.cjs` in the same tools directory intentionally replaces the tracked preview or illustrations.

## Editorial questions

Which chapters should carry a personal contribution credit? Should the public platform name change? Which parts of requirements conversion, delivery tracing and overnight learning can be described as shipped? Until confirmed, personal labels are disabled in content.ts, the platform name stays generic, and the route presents a team-credited simulation.
