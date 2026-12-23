# Atlas · production notebook

Goal is a signed, traceable delivery across one continuous shot. Atlas and its numbers are fiction. The owner cleared this fictional demonstration for a public draft PR. The owner handles merging and release. There is no private preview pipeline in this repository. The existing workflow deploys main to Cloud Run.

## Tools checked

- Existing npm workspaces, Node 20, Next 14.2.35 App Router, React 18.3, TypeScript, Vitest, Playwright 1.63. Keep the server-rendered text and isolate the graphics in a client-only import. Check [Next lazy loading](https://nextjs.org/docs/app/guides/lazy-loading), [React effects](https://react.dev/reference/react/useEffect), [Vitest](https://vitest.dev/guide/) and [Playwright video](https://playwright.dev/docs/videos).
- Three 0.180.0 in this checkout has [WebGPURenderer](https://threejs.org/docs/pages/WebGPURenderer.html) and [TSL](https://github.com/mrdoob/three.js/wiki/Three.js-Shading-Language). Its examples lack the newer [GaussianSplat](https://threejs.org/docs/pages/GaussianSplat.html). Test instanced, projected Gaussian ellipses without changing dependencies or starting a second renderer. Installed WebKit exposes an adapter. Headless Chromium defaults to WebGL2.
- Blender 5.3.1 is installed. Prefer reproducible background builds with factory startup over changing someone's open scene through Blender Bridge. Bake the fictional office into a synthetic splat set. Use the local browser renderer to make the still illustrations so they match. Generate the score as event-controlled Web Audio voices. No paid calls, new accounts or system installs.
- Browser testing through project Playwright with screenshots, its bundled FFmpeg recorder and native GPU where available. GitHub connector for the draft PR. No production deployment.

## Contracts

1. Seed + ordered decisions → integer-tick event history, task dependencies, attempts, independent reviews and explicit gates. Events carry actor, kind, layer, evidence and causal IDs. Replay from immutable inputs. A seek changes the visible prefix only. An edit invalidates subsequent decisions. Skip is navigation only. Play all supplies visible demonstration choices through the same API. A second invocation with approved changes races the first trace.
2. Chapters in src/walkthrough share one perspective camera, three/webgpu scene and frame clock. Each station provides a Group, update(frame), optional pointer and disposal. Local +Y up, camera toward origin from +Z. Fit hero objects inside 7 × 5 units. A frame carries normalized chart progress, seconds, delta, compact layout, audio level and a simulation snapshot. Advance along a continuous camera rail. Activate at most one heavy pass, preload the neighbour, release old GPU resources. Always provide equivalent DOM controls.
3. Local generated assets under public/walkthrough, rebuild scripts under tools/walkthrough. Metres, Y up, origin at centre, names stable. Use compact binary/quantized data and baked vertex colours. Register provenance and licence. No client references or signature coordinates in links. Hide personal credit by default.
4. Target 16.7 ms on laptop and 33.3 ms on phone. Start at 1.5/1 pixel ratios or below, fewer particles on light, no 3D under reduced motion. No engine, audio or 3D assets requested by home. Compare fresh-context home timings, trace slow frames, measure memory over ten minutes.

## Milestone gates

1. Compare two physical liquid treatments, draw signature, refinery and dream style frames in the site typography. Verify splat room parallax, WebGPU and WebGL2 in browser. Capture video.
2. Plain-shape chapters 5–8. Attack scheduling, retries, reroutes, forged gates and reversibility. Record real choices.
3. Signed transition from a one-screen teaser and chapter 9's clickable lineage. Verify the page stays light.
4. Chapters 10–11. Compare all eight sets of approved proposals against an identical defect and race the original trace.
5. Chapters 3, 4, 2 and 12. Exercise intake, answer and configure branches and every object on the map.
6. Final art, event score, sharing, playthrough, reduced and light versions. Check the entire site, accessibility, silent film comprehension, leaks and privacy. Collect evidence, recording and open questions for a draft PR.

At each gate a different reviewer challenges the work before integration. Record findings and a durable lesson in AGENTS.md. Resolve unknowns by observing real renders and traces. Record limits explicitly.


## Design revision and delivery

The initial study compared two GPU fluid treatments and tested a mechanical assembly, a floating fleet and a cast object for validation. Those props obscured what the platform does. The owner supplied a visual reference and asked for an accurate fleet. The accepted implementation uses the reference’s dotted grid, named agents, status markers, handoffs and review pane. All underlying data, worker descriptions and flow relationships are examples written for Atlas.

The browser chapter is drawn in accessible DOM over the moving hall. The Configurator expands the selected agent’s skills, tool, model and limits. Changing the plan previews a different node or model. Dragging a worker reroutes work. The data scene maps raw orders to a table and aggregate bars using the same GPU field as the fluid experiment. Validation compares source and output batches. A red return link, a corrected row and the approval record explain recovery. The delivery scene now uses the finance report. The final map shares the workflow styling.

The QA tools can operate on the compiled pages, without a listening socket or sound device. Installed Chrome, Chromium and WebKit cover the available engines. See [evidence](EVIDENCE.md) for the review scope and outstanding device checks.
