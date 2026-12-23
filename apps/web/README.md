# Shashwat Raj — portfolio

The Next.js app serves the portfolio at `/`, the interactive collection at `/playground`, and two linked galleries at `/mathematics` and `/physics`. Previous profile and legacy HTML links redirect to the corresponding chapters.

## Run locally

Use Node 20 or later and run these commands at the repository root.

```sh
npm ci
npm run dev -w @portfolio/web -- -H 127.0.0.1
```

Open [localhost:3000](http://localhost:3000). For a production preview, stop the development server before running the following commands. Both modes use the same `.next` directory.

```sh
npm run build -w @portfolio/web
npm start -w @portfolio/web -- -H 127.0.0.1 -p 3000
```

A second development preview can run alongside a production build in its own output directory.

```sh
PLAY_BUILD=out/dev npm run dev -w @portfolio/web -- -H 127.0.0.1 -p 3100
```

## Configuration

- The web server reads `GEMINI_API_KEY` from the runtime environment or the repository root’s ignored `.env`. Restart after changing it. For hosting, set it as a runtime secret on the **web service**. Keep private keys out of `NEXT_PUBLIC_*` variables, build arguments and version control.
- With a key, Ask AI uses Gemini with the portfolio text and the previous topic. Visitors can switch to the local question classifier, which also handles outages. The Science Communicator demo generates storyboard text and narration suggestions. It does not render video.
- The assistant route permits 20 generation attempts per minute per server process, shared by both modes. Set provider budgets and deployment-wide rate limits before opening a paid endpoint to public traffic.
- The separate FastAPI services are optional. Setting `NEXT_PUBLIC_API_URL` at build time enables the Python runner and a streaming RAG backend when the web service has no Gemini key. Restrict backend origins and isolate code execution before making this service public.
- The neural network, terminal commands, knowledge graph and WebGL studio work independently of external services. The test story illustrates an example scenario.

## Explore and maintain

- Press Cmd/Ctrl + K or open the mobile menu to jump between sections, projects and experiments. Escape closes dialogs.
- Drag the sculpture, or open the studio for keyboard rotation, speed, spread, zoom, palette controls and PNG export. Audio starts muted. Static WebP renders cover WebGL initialization and unsupported devices.
- Edit the résumé facts and projects in `src/portfolio/content.ts`, question examples in `knowledge.ts`, and the downloadable files under `public/assets/resume`. Keep the optional RAG source documents in `apps/api/src/modules/rag/data` in sync. A new source revision gets a distinct Chroma collection.
- The previous profile components remain in the repository for reference. The current route loads `src/portfolio/Portfolio.tsx` and `src/styles/portfolio.css`.

## Music and scroll story

The waveform button starts **Afterlight**, a 2 minute 40 second original score. The site streams the MP3 only after a click. Playback continues across internal page links and lowers in volume during the Fourier instrument, gravitational chirp and Resonance. The music pauses when the tab is hidden.

The [agent test](http://localhost:3100/#agent-test) shows two agents handing off plain-English scenarios to a QA platform. A browser agent pauses and resumes a simulated Atlas run. The tester compares two screenshots with the expected results and produces a downloadable HTML report. All data and browser actions are simulated on the page. Scroll, select a stage or choose **Play all** for continuous playback. With reduced motion enabled, the buttons show completed steps without pinning the page.

To remix the score, install NumPy, SciPy, pyloudnorm and LAME and run `python scripts/afterlight.py /tmp/afterlight-samples` from `apps/web`. The renderer caches individual Kawai grand piano and pipe organ notes from the [Versilian Community Sample Library](https://github.com/sgossner/VCSL) (CC0), synthesizes the string section and lower organ ranks, applies stereo hall reflections and exports `public/assets/audio/afterlight.mp3`.

## Interactive collection

- The three Selected Work illustrations and their corresponding story steps share `src/portfolio/ProjectPreview.tsx`. The orbit animation uses the period–radius relationship for circular orbits projected into the image plane. The other two examples show a cited résumé excerpt and a sample data mapping.
- Open a featured case study or use Play story in the archive to walk through its three chapters. The walkthroughs illustrate how each project works using sample inputs. They do not execute source code, perform data migrations or publish posts.
- Link directly to a scene with a URL such as [Optical assembly](http://localhost:3000/playground#lens). Use the arrows to move between experiments and Escape to leave focus mode or return to the grid.
- The Concept index separates 404 technique notes in 20 subjects from the 22 effects visitors can try. The notes include related tools and techniques beyond the implementation. Keep the positional arrays in `src/play/topics.json` and `notes.json` aligned. Experiment descriptions and effect links live in `catalog.ts`. Each experiment loads on demand through `Stage.tsx`.
- WebGL 2 drives the 3D scenes. Light museum draws procedurally generated Gaussian splats and offers immersive VR on compatible WebXR devices. Resonance activates Web Audio after a click. Shared space uses BroadcastChannel between tabs on the same origin and local storage for strokes. State machine simulates a replica locally. Scene director sends a topic to the server only when Generate is selected.
- World lines combines Earth Day Map, Earth Night Map and Earth Clouds from [Solar System Scope](https://www.solarsystemscope.com/textures/) under [CC BY 4.0](https://creativecommons.org/licenses/by/4.0/). Its shader blends all three maps and adds an atmosphere. The routes represent education and work connections, including a remote role.
- Kepler and Time machine use original Blender renders. Run `ORRERY_OUT=/tmp/srfilm blender -b -P apps/web/scripts/orrery.py` to generate the 144 PNG frames. FFmpeg encodes them at 24 fps for MP4 and WebM. The 6×6 JPEG sheet uses every fourth frame at 784×441. The liquid shader also samples this sheet.

## Beauty of Mathematics

- Open [the gallery](http://localhost:3000/mathematics) from the portfolio or jump directly to [Order](http://localhost:3000/mathematics#order/understand). Experience plays the sequence, Explore exposes its controls, and Understand pairs it with equations, reading and video. In Order, select 01–06 in the lesson or the animation to move both together.
- Press H to hide or restore the interface. Motion starts paused when the browser requests reduced motion. Ambient sound and the Fourier instrument start muted. [Sketchbook](http://localhost:3000/mathematics#sketchbook) contains twelve shorter interactive studies.
- Edit chapter metadata in `src/math/chapters.ts` and lesson text in `src/math/Lesson.tsx`. The research note in `src/math/ProofUpdate.tsx` is a dated editorial update. Recheck the linked sources before changing the date. [Numerical notes](scripts/zeta.md) document the plotted domain, approximations, zero data and WebAssembly build.
- Scenes load on demand. GPU support affects particle counts, resolution and rendering paths. The reaction–diffusion surfaces use a discretized field, and the zeta reconstruction uses a finite sum with up to 256 conjugate pairs.

## The Fabric of Reality

- [Physics](http://localhost:3000/physics) continues the mathematics collection with chapters 07–12. As in mathematics, choose Experience, Explore or Understand from each chapter. The shared gallery manages routing, motion and sound. For example, [Ripples](http://localhost:3000/physics#ripples/explore) lets you set the binary masses, select a polarization and hear a synthesized chirp. Audio requires a click and running motion.
- The [Laboratory](http://localhost:3000/physics#laboratory/1) contains 15 short experiments. Definitions, controls and sources live in `src/physics/studies.ts`. The canvas experiments use `experiments.ts`. The 3D scenes use `physicalModels.ts`. On the 3D models, drag to rotate, scroll to zoom and double click to reset.
- [The Beauty of the Universe](http://localhost:3000/universe) connects ideas across both galleries. The six particle transitions illustrate visual analogies. Scrub the progress bar or select the two linked subjects to open the underlying simulations. The last connection leads to [the neural network](http://localhost:3000/?tool=neural#lab) and Selected Work.
- The physics chapters are educational models. Understand explains the assumptions for each view. The merger waveform combines a leading-order inspiral, a modeled plunge and damped ringdown. The field and cosmology scenes use procedural data for the plasma, sky and cosmic web. The home planet shares the Solar System Scope textures credited above. The wormhole is speculative.
- Use a WebGL 2 browser for the complete collection. Certain calculations use WebGPU when available. The quantum surface and direct gravity solver have CPU paths. The physics landing page has local WebP fallbacks. Motion controls respect reduced motion, and the simulations require no API key.

## Verification

```sh
npm run type-check -w @portfolio/web
npm run lint -w @portfolio/web
npm test -w @portfolio/web
npm run build -w @portfolio/web
npx playwright install chromium webkit
npm run test:browser -w @portfolio/web
```

The Playwright suite starts or reuses a preview on port 3100. To test an existing server, set `PORTFOLIO_URL=http://localhost:3000`. Browser tests intercept the Gemini endpoint to avoid spending API quota.
