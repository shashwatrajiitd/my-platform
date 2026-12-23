# Site study · before implementation

Production build of 39e11c9, served on loopback. Viewed in headless Chromium 153 at 1440 × 900 and touch WebKit at 390 × 844 with motion enabled. See the local captures in out/atlas/before-{desktop,phone}-{home,experience,agent-test}.png.

- The page is almost black (#070709), with warm white (#f6f5f2), slate copy (#afafb6), fine translucent white rules (#ffffff29) and a single ember accent (#ff6636). A glow local to the object colours the entire frame near the agent test. Keep amber for waiting and green for approval.
- Inter Tight (Display) carries tightly tracked, near single-spaced headings. Inter carries short paragraphs. IBM Plex Mono (Plex), 10–12px with extra tracking, carries numbered figures, status, steps and small caps. Reuse the loaded faces and 6vw gutter. Hairline outlines, round-ended buttons, restrained arrows. No new brand.
- On desktop the hero reserves nearly half its width for an orange-white particle knot. Its caption reads Fig. 01, a short rule and Neural Knot. In the test story the artwork occupies the left 55%, the active sentence and progress sit on the right. On a phone, title and art stack with full-width actions below. Keep a comparable large visual field, readable line lengths and room for fingertips.
- The knot drifts continuously. The test scene follows natural scroll with a fine orange indicator at the top. Reveals decelerate with cubic-bezier(.22,1,.36,1). Preserve native scrolling, keyboard focus, Drag and Play all. Use one deciding verb per moment. Show the evidence behind each decision in plain words.
- Turgon AI is the first role. Insert the invitation immediately after its article. Keep the independent QA story and its #agent-test link intact. A full navigation also stops the existing site's optional music.

## Baseline

Next.js production home first-load JS 131 kB. One warmup and five fresh contexts per browser, local HTTP, one page at a time. Median desktop load 49.9 ms, FCP and LCP 152 ms, transfer 1,013,636 B. Touch WebKit load 98 ms, FCP 72 ms, LCP 100 ms, transfer 1,014,053 B. Emulation on an Apple M5. Re-run the same harness after integration and pair builds if noise exceeds the difference.
