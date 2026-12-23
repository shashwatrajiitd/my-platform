# Atlas walkthrough

These notes apply to the portfolio walkthrough. See `docs/walkthrough/PLAN.md` for the design and `docs/walkthrough/EVIDENCE.md` for acceptance checks. Keep Atlas fictional, label the simulated run and leave publication to the owner.

## Lessons from milestone 1

- Check examples against the installed Three.js release. In r180 the compute-water example requires WebGPU and the newer GaussianSplat add-on is absent. The foundry uses alternating render targets and the office projects instanced Gaussians. Both share one renderer.
- Inspect the canvas backend after a rendered frame. Chromium exposed a GPU API without an available adapter. Exercise WebGPU and WebGL2 separately, check the console and provide normals on custom TSL meshes.
- Review the integrated camera at desktop and phone sizes. A steeper pour made the order of refinement clearer but cropped the first chamber on mobile. Check the outer edges, labels and background lines during camera motion. Raycast each named basin and convert its UV to the upper-left origin in `contract.ts`.
- Keep the simulation deterministic and separate from visual effects. A station owns its offscreen targets, pending requests and instance buffers. The shared rail releases scene geometry and materials. Check repeated entry and exit as well as first load.

After each milestone, have a different reviewer challenge the result. Put reproducible observations and unresolved limits in `docs/walkthrough/EVIDENCE.md` and retain reusable lessons here.

## Lessons from milestone 2

- Test Play all with an empty input and a partial run. Its own answers grow the decision log beyond the supplied input. A strict length equality stopped the first prototype after the signature. Replay the completed log through the interactive scheduler and compare every event.
- Identify a handoff by both layer and attempt. A rejection invalidates that approval. Test stale submissions, both orders of rerouting and corruption, and a new defect after a repair. Preflight must only fix the known missing partition.
- Render controls, evidence and worker status from the visible event prefix. A completed trace contains future failures and approvals. Check scrubbing before and after the failed check, then back through it. Queue and reroute events must identify the affected worker so the badges match the log.
- Compare all eight proposal combinations using the same seed and revenue definition. Keep task durations keyed to the task so skipping a question leaves unrelated work unchanged.

## Lessons from milestone 3

- Exercise the home invitation through a real pointer drag and the separate Sign the SOW link. Both should open the signed project. Keep the drawing local and pass only the signed state across the route boundary.
- Use the visible chapter picker at each breakpoint. At intermediate desktop widths the select replaces the row of numbered buttons. Check the rendered backend when a timed click fails, especially on software WebGL2.
- Click the accepted amount itself on desktop and mobile. Verify the linked approvals, failed check, revenue decision, BRD and signed clause against the run, then expand the complete history and close the dialog. A working secondary trace button can mask an amount hidden behind another layer.

## Lessons from milestone 4

- Make the client’s reply visible before BRD approval. Test the decision by following both Ask Atlas and a direct answer through delivery and the second run.
- Compare the original and rerun on one tick clock. Check the end of the race as well as entry. A button that lands halfway through the chapter can leave both fleets looking tied before silver.
- Test rejecting every proposal, reopening the vote, then approving all three. Verify the actual missing-order failure or preflight event. A shorter run alone proves little if the first job included a manual rejection or a deliberately corrupted record.

## Lessons from milestone 5

- Regenerate each Blender asset twice, compare output bytes and decode both detail levels independently. Check triangle indices, axis conversion, and the rendered orientation in both browser backends. Delta coding the index stream roughly halved the template download.
- Test configuration preview, application, and reverse scrubbing separately. A preview changes the model or validator before the configured event commits it. Keep the visible document history in sync with its seal and the PRD.
- Exercise the closing map with a drag starting between nodes, zoom, fit, keyboard navigation, and a real touch event. Check all fifteen dialogs, including long logs and agent filters. At 320 × 568 the empty areas are narrow and the bottom controls can crowd the caption.


## Lessons from the workflow revision and milestone 6

- Start with the task the person must recognize. A failed validation needs a row, its source, the discrepancy and the repair. Product references can guide the layout without importing the data or the screen.
- Use distinct React keys for a chapter's workflow and caption. Reverse the timeline and check for duplicate controls. When a worker is removed, reset the detail pane. Trace and acceptance must agree at each point in a replay.
- Test the smallest screen with a hit test at the center of the mismatched number. Keep navigation outside the table. Make the ordinary signing link usable before the interactive paper loads.
- Use the silent fixture for automation. A headless browser can still route sound to the system. Check hidden tabs and navigation as well as first load.
- Compare memory at the same station after every complete round trip. Track geometry, textures and post-GC heap independently. Keep an unlabelled recording for a reviewer and report any context they received.
