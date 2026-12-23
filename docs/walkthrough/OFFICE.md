# Atlas back office

The room, documents, monitor, cabinet, recorder, lighting and props are original fictional assets for this portfolio. No photograph, office recording or trained capture went into the scene. The script builds polygonal meshes in Blender and directly samples visible surfaces to produce a synthetic set of Gaussian splats.

## Rebuild

Run from the repository root. The command overwrites the two generated public assets. Blender opens a factory scene in a headless process.

```sh
/Applications/Blender.app/Contents/MacOS/Blender --background --factory-startup \
  --python-exit-code 1 --python tools/walkthrough/office.py
```

Verified twice with Blender 5.3.1 on macOS. Both runs produced identical file hashes.

| Asset under apps/web/public/walkthrough | Splats | Bytes |
| --- | ---: | ---: |
| office.gs | 97,398 | 473,092 |
| office-light.gs | 36,437 | 190,104 |

The script uses [Blender mesh data](https://docs.blender.org/api/current/bpy.types.Mesh.html?highlight=from_pydata) and [BVH ray casting](https://docs.blender.org/api/current/mathutils.bvhtree.html?highlight=ray) for three-view visibility, ambient occlusion, contact shadows, window light and local lighting. Sampling favours the front-left camera arc. A rear view can expose holes.

The installed Three.js r180 predates the [GaussianSplat add-on](https://threejs.org/docs/pages/GaussianSplat.html). The route draws one instanced quad mesh through its shared renderer. [TSL](https://github.com/mrdoob/three.js/wiki/Three.js-Shading-Language) projects the surface covariance through the perspective Jacobian and evaluates Gaussian opacity per fragment. The CPU bins centres into 8,192 far-to-near depth buckets when the view direction changes. Translation alone preserves the order. WebKit WebGPU and Chromium WebGL2 both rendered this mesh in Playwright.

## Replace with a licensed capture

Use an approved fictional or staged room without personal or employer information. Check the source licence and register the replacement in ASSETS.md. Prepare full and light [standard 32-byte .splat files](https://github.com/mrdoob/three.js/blob/r188/examples/jsm/loaders/SPLATLoader.js) offline. Keep the raw files outside public. Each row holds three little-endian float32 XYZ coordinates, three float32 positive scales, four sRGB and opacity bytes, then quaternion bytes in WXYZ order mapped to signed components by subtracting and dividing by 128.

Orient the capture Y up, facing +Z. Centre it at zero and fit the visible surfaces inside 5.6 × 3.1 × 3.4 metres and a 4 m radius. Target the counts above. Use the following command to generate both public variants.

```sh
/Applications/Blender.app/Contents/MacOS/Blender --background --factory-startup \
  --python-exit-code 1 --python tools/walkthrough/office.py -- \
  --capture /path/full.splat /path/light.splat
```

The converter uses the thinnest principal axis as the surface normal. It approximates the other two axes with a circular footprint and folds opacity into its area. Long narrow splats and view-dependent highlights lose fidelity. A synthetic binary fixture verified conversion. Real capture quality remains untested. Update the four source positions and the waveform in office.ts to match the room. Inspect both quality tiers across the full camera arc before release.

Each .gs file contains gzip data. Serve it as a binary asset without automatic gzip decoding. After decompression the AGS1 header precedes 13 byte columns. The columns encode three signed little-endian int16 positions at 4096 units per metre, three signed int8 normal components at 127 units per axis, a uint8 standard deviation at 3072 units per metre and three sRGB bytes. Every Gaussian uses 0.95 peak opacity and normal variance equal to 5% of tangent variance.
