# Human-centered homepage story

Editable sources generated and reopened successfully in Blender **5.2.4 LTS**.

Open `hero_character.blend`, `colleague_character.blend`, or `human_story_environment.blend` with Blender's **File > Open**. The characters are approximately 1.8 m tall. Select the armature, switch to Pose Mode, and choose an action in the Action Editor. Seven original keyframed clips are included: Idle, Walk, PauseTurn, Workstation, HandlePrototype, Collaborate, and PushCart. These are authored animations, not motion capture.

Each character has 37 bones. Clothes, anatomical head, hands, shoes, and props remain editable meshes with normalized vertex weights. Prop meshes carry `character_part` metadata: body, luggage, folio, product, or tool. The website chooses the appropriate props for each action. Source files retain all props for editing; not every prop should be displayed simultaneously.

The airport scene contains independently named terminal, gate, aircraft, idle technical bench, finished-product rack, and supplier cart groups. It depicts a fictional setting. The underlying coastal world and production workcell remain in their original source folders, unmodified by this revision.

## Regenerate

Run from the outer repository root in PowerShell:

```powershell
& 'C:/Program Files/Blender Foundation/Blender 5.2/blender.exe' --background --factory-startup --python chronos-journey-blender/human-story/build_characters.py -- --skip-render
& 'C:/Program Files/Blender Foundation/Blender 5.2/blender.exe' --background --factory-startup --python chronos-journey-blender/human-story/build_environment.py -- --skip-render
Copy-Item chronos-journey-blender/human-story/*.glb chronos-website/assets/models/chronos/human-story/
& 'C:/Program Files/Blender Foundation/Blender 5.2/blender.exe' --background --factory-startup --python chronos-journey-blender/human-story/verify_and_preview.py
```

The last command reopens all three projects, validates normalized skin weights and the exported skeletons/clips, checks public character exports match their source exports, and renders four actual actions per character into `previews/`. Results are in `verified-sources.json`. Generators also write compact export reports. Cameras, lights and presentation objects are excluded from GLBs.

## Runtime

`chronos-website/journey-human-story.js` supplies actors and props to the existing `chronos-journey.js` renderer. It creates no renderer or animation loop. Each actor has its own cloned skeleton and mixer; geometry and materials are shared except for selective clothing tints. Character export batches preserve skin weights and prop roles: 19 skinned meshes per asset, approximately 0.60 MB each, no textures.

The airport/props export is approximately 1.23 MB, with 37 meshes. It loads alongside the lead character and existing coastal world. Supporting characters and the existing workcell load as visitors approach the laboratory. Scroll controls walking, entry, the production cycle, and repeated output. Idle work gestures use the existing clock. Offscreen rendering pauses; route teardown aborts loads, stops mixers, and releases owned resources. Reduced motion uses a still final scene and five readable HTML chapters. WebGL failure leaves the complete narrative and links usable.

The graduate represents two **possible** trajectories; the laboratory sequence does not claim everyone who leaves returns. The final workshops are an intended future, not existing Chronos enterprises. Manufacturing is a mechanical visualization, not certified fabrication tooling. The characters are stylized and have skeletal body animation; there is no facial performance or lip sync.

## Attribution

The face, jaw, ears, and cranium adapt MakeHuman's **CC0** base mesh. Clothing, body surfaces, hands, rigging, props, environments, and all seven animations were authored for this project. See [third-party/SOURCES.md](third-party/SOURCES.md) for the exact source, license and SHA-256. No third-party animation or texture is used.

## Review

Serve the website with `python -m http.server 8000 --directory chronos-website` and open `http://localhost:8000/#home`. Check the departure pause and suitcase, the idle workbench against circulating imports, the same graduate joining the team, forming/assembly and repeated finished products, and the final mentoring/supplier activities. Scroll backward to inspect reversibility. Check narrow screens and reduced motion too.

Browser validation: `node chronos-website/tests/chronos-journey.cjs` with the site on port 8001. It checks eight viewport/motion configurations, real scrolling, reversal, progressive loading, character identity, skinning/clips, hidden old figures, repeated output, lifecycle cleanup, fallback and touch scrolling. Screenshots and reports are generated under `.qa/results/journey/`.
