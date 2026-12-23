# Atlas asset register

Atlas, its contracts, agents, choices, order batches, currency figures and history are fictional. The project owner supplied a visual reference for the workflow layout. No reference screenshot, client upload, service credential, production diagram, recording of a person, browser history or real account is bundled. No network service generates the answers.

## Original work

The following assets were created specifically for this portfolio. Rights in project-specific contributions remain with their owners. No additional reuse licence is granted here.

| Asset | Rebuild and origin |
| --- | --- |
| Office meshes, cabinet, recorder, furniture, baked lighting and synthetic splats | Original Blender scene in `tools/walkthrough/office.py`. Generates `office.gs` and `office-light.gs`. See [office format](OFFICE.md). |
| Hall structure and baked strip lighting | Original Blender mesh in `tools/walkthrough/hall.py`. Run Blender in background with factory startup and this script to produce `hall.rib`. |
| Contract, artificial signature and teaser | Inline SVG in Signature.tsx and procedural textures in ink.ts. The knot follows the existing portfolio geometry. Drag distance controls progress. No drawn signature is retained. |
| Agent graph, minimap, controls, reconciliation, charts and closing map | Original HTML, SVG and CSS, with icons from Lucide. Every count, vote and report belongs to the example. |
| Paper grain, particles, hall lights, document pages, data pipeline, review cards and two-run visualization | Original geometry, shader code, textures and instancing generated at runtime by the modules in apps/web/src/walkthrough. |
| Sound | Original oscillator score and synthetic call textures in score.ts. No samples, vocals, film recording or external music. |
| Twelve reader JPEGs and [silent preview](preview.webm) | Captures of the project's own route. Recreate with the stills and preview scripts in tools/walkthrough. Timing affects exact frames. |

## Reused dependencies

- Three.js r180 is [MIT licensed](https://github.com/mrdoob/three.js/blob/r180/LICENSE). No third-party model, environment map or sample recording is redistributed.
- Lucide React 0.468 icons use the [ISC licence with Feather portions under MIT](https://github.com/lucide-icons/lucide/blob/main/LICENSE).
- The site's existing Inter, Inter Tight and IBM Plex Mono fonts are distributed under the SIL Open Font License 1.1. See the licences in the installed Fontsource packages. Georgia and monospace in the canvas and SVG resolve to fonts installed on the viewer's device.
- Blender, Playwright and its video encoder are build or review tools. Their binaries are outside the site.
