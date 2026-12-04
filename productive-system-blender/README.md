# Chronos productive system

Original open manufacturing workcell for the homepage. The model is an illustrative productive system, not an existing Chronos factory, verified enterprise, or industrial throughput claim. No imported assets or textures are used.

## Concept and production flow

Four zones share an open architectural bay and indexed roller bed:

1. Input staging holds cut aluminum stock.
2. A guided forming press lowers the sheet into its carrier pocket while four relieved flanges fold into a shallow tray.
3. A supported fork supplies a red service cover. The assembly head meets it, the fork retracts, then the cover is seated.
4. A short side-transfer pusher moves the finished module onto the output bench.

The workpiece is a generic manufactured enclosure, deliberately independent of any specific industry. The startup demonstrates one clear working pass. Afterwards the finished output remains visible while the next stock blank, rollers and unloaded tooling move subtly; this is not a continuous factory simulation.

## Open in Blender

Open `chronos_productive_system.blend` in Blender 5.2.4. Press Home to frame all objects. Collections separate Foundation, Workshop, Forming, Assembly, Transport, Input, Output, Workpiece, and Presentation. Every source detail remains independently selectable.

Expand `CHRONOS_PRODUCTIVE_SYSTEM`. Named moving groups include the seven build-stage assemblies, `Forming_Ram`, `Assembly_Ram`, 29 `Transfer_Roller_XX` pivots, `Work_Carrier`, `Workpiece_Tray`, four `Fold_*` hinges, `Cover_Shuttle`, `Cover_Feed_Fork`, and the output pusher blade/rod. The source is saved assembled, with the completed module on the output bench. The animation is computed in Three.js, not baked into Blender actions.

Coordinates are metres: Blender X follows production flow, Y points toward the rear bay, and Z is up. GLB converts these to X, -Z, and Y. Fold-axis metadata is exported explicitly for runtime control.

Presentation contains three review cameras, studio lights and review ground. None are exported. `previews/hero.png`, `reverse.png`, and `detail.png` are actual Cycles renders.

## Rebuild and verify

From the outer repository root in PowerShell:

```powershell
& 'C:/Program Files/Blender Foundation/Blender 5.2/blender.exe' --background --factory-startup --python productive-system-blender/build_productive_system.py -- --resolution 900
& 'C:/Program Files/Blender Foundation/Blender 5.2/blender.exe' --background --python productive-system-blender/verify_productive_system.py
Copy-Item -LiteralPath productive-system-blender/chronos_productive_system.glb -Destination chronos-website/assets/models/chronos/chronos_productive_system.glb
```

Add `--skip-render` after `--` to skip previews. The generator saves the editable project first, then explicitly batches static geometry by its nearest moving assembly and material for GLB export. It avoids Blender 5.2's generic-attribute mesh-join crash. The saved project retains 284 individual source meshes; the runtime has 135 mesh draws, 61,936 triangles and a roughly 2.67 MB GLB. Geometry batching does not combine independent moving assemblies. The embedded START HERE text and Python source explain the scene.

The verifier reopens the saved project, checks the hierarchy and moving elements, confirms tool/sheet contact and carrier clearance, and validates the GLB structure and exclusion of presentation objects. These checks establish visual/mechanical alignment, not production readiness.

## Website and animation

`productive-system.js` imports the GLB through GLTFLoader and reuses the retained hero's lifecycle/studio renderer. The first 3.6 seconds construct the bay, production units and linking infrastructure with staged fades and short installation offsets. From 3.8 seconds a single workpiece feeds, forms, receives its cover, and transfers to output. The output is reached at about 10.5 seconds and staged on its bench by about 11.6 seconds. No scroll pinning or extra page length is introduced.

Native scrolling changes only the camera, preserving the production state on reverse scroll. Desktop pointer movement adds gentle camera parallax. Mobile uses a more frontal camera and capped pixel density. Reduced motion shows the finished, static system. Rendering pauses outside the hero or in hidden tabs. Route cleanup aborts pending fetches and releases owned model, lighting, shadow, environment and renderer resources. Loading failure leaves readable text and working navigation.

The previous Core's Blender files, GLB and `chronos-core.js` remain intact. Reverting the hero mount/template and removing the new production stylesheet restores that implementation; Programs and dedicated model assets were not changed.

This first version does not validate forming forces, material springback, fabrication tolerances, safety interlocks, electrical/pneumatic design, or production scheduling. Its purposeful geometry and animation communicate organization and transformation rather than promise a particular manufacturing process.
