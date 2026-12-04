# Homepage realism revision

This revision is integrated into the five-chapter homepage. It preserves the native-scroll progression, camera spline architecture, recurring character, production mechanism, navigation and other pages. The previous public GLBs and Blender sources remain untouched in their original folders; `previous-assets.sha256.json` records their hashes.

## Deliverables

- `hero_character.blend` / `.glb`: graduate with refined garment surfaces, sewn details, fingers, hair relief, shoes and molded luggage details.
- `colleague_character.blend` / `.glb`: supporting character with matching refinements and distinct skin/hair treatment. Runtime clothing variations share geometry and textures.
- `human_story_environment.blend` / `.glb`: terminal ceiling, architectural piers, lights, flight board, gate counter and readers, seat details, idle engineering bench, output rack and cart.
- `chronos_journey.blend` / `.glb`: retained coastal world with shutters, AC units, rooftop services, shop awnings, coastal uplands, detailed engineering desks, electronics, drawings, cable distribution, storage and workshop fixtures.
- `chronos_productive_system.blend` / `.glb`: retained forming/assembly mechanism with rear motor enclosures, mounted drives, cooling fins, service hoses, controls, leveling feet, stock fences and base fixings. Named moving parts remain unchanged.
- `textures/`: original small procedural base-color, roughness and normal maps, packed into the sources and GLBs. The library contains palette alternatives; exports embed only the maps actually used.
- `verified-assets.json`: successful reopen, export, rig, material, source/export equality and contact checks.
- `previews/`: actual Blender renders of character actions.

All five projects were generated and reopened in **Blender 5.2.4 LTS**. Open a `.blend` through **File > Open**. Characters have 37 bones and seven clips: Idle, Walk, PauseTurn, Workstation, HandlePrototype, Collaborate and PushCart. Switch the armature to Pose Mode and choose an action in the Action Editor. All source parts and garment meshes remain editable. Props are retained in the source; show only the appropriate `character_part` category when reviewing an action.

## Rebuild

From the outer repository root in PowerShell:

```powershell
python chronos-journey-blender/realism-v2/surfaces.py
& 'C:/Program Files/Blender Foundation/Blender 5.2/blender.exe' --background --factory-startup --python chronos-journey-blender/realism-v2/build_characters.py -- --skip-render
& 'C:/Program Files/Blender Foundation/Blender 5.2/blender.exe' --background --factory-startup --python chronos-journey-blender/realism-v2/build_environments.py
Copy-Item chronos-journey-blender/realism-v2/*.glb chronos-website/assets/models/chronos/realism-v2/
& 'C:/Program Files/Blender Foundation/Blender 5.2/blender.exe' --background --factory-startup --python chronos-journey-blender/realism-v2/verify_assets.py
```

The texture generator uses system Python with NumPy and Pillow. Blender scripts use its bundled Python. The generators read the retained original sources without overwriting them. GLBs use Draco geometry compression: 16-bit position, 10-bit normal and 12-bit UV quantization. Cameras, lights and presentation objects stay out of exports. Static batching preserves UVs and every moving pivot; character batching preserves skin weights and prop categories. The web decoder is bundled locally.

## Animation and rendering

The walk uses a 62% stance phase and a raised swing phase, with matched root travel of approximately 0.78 m per cycle. The source verifier measures stance shoe height and translation. Sampled sole-height deviation is under 6 mm; sampled stance travel variation is under 12 mm. The typing pose was fitted to the raised keyboard, with sampled fingertip heights around 0.943–0.944 m. These are authored kinematic contacts, not collision simulation.

Clip transitions use explicit progress-dependent weights in the existing mixers. Scrubbing back to a progress/time pair reproduces the same bone matrices; no independent tween clock or renderer was added. The graduate and mentor face one another. The supplier uses the two-handed cart action and a route clear of the tooling table. Motor enclosures sit behind the moving tooling with 90 mm nominal rear clearance in source units.

Rendering retains ACES, standard PBR, fog, native antialiasing and the existing water shader. Changes add controlled rim/practical lighting, window-oriented departure lighting, tighter chapter-dependent shadow coverage, reduced shadow bias and anisotropic texture filtering. Desktop uses 2048-pixel key shadows; mobile and the lower-power profile omit shadow rendering. Reduced motion retains a still final composition and complete HTML chapters.

No post-processing composer, bloom, SSAO, depth of field, motion blur, chromatic aberration or new film grain was added. Asset detail and surface response were prioritized; another full-screen render pipeline was not justified for this pass.

## Performance and validation

See `performance-comparison.json` for measured before/after data. The five GLBs decreased from approximately **10.48 MB to 6.41 MB**, despite increased visible geometry and embedded textures. Initial world/airport/graduate payload decreased from approximately **7.21 MB to 4.40 MB**, plus approximately 0.25 MB for the decoder wrapper/WASM on its first use. The JavaScript decoder fallback loads only where needed.

The sampled final chapter rose from approximately 225k to 371k rendered triangles and from 338 to 374 draw calls. Texture/resource counts increased. The same headless lower-power profile remained near its 24 Hz cap; this is not a physical-device or high-end desktop FPS guarantee. Progressive loading, shared actor geometry, visibility pauses, capped resolution and teardown remain active. Decoder workers are released after in-flight parsing completes; owned texture bitmaps are closed on teardown.

With the site served on port 8001:

```powershell
node chronos-website/tests/chronos-journey.cjs
node chronos-website/tests/chronos-realism.cjs
```

Browser checks cover eight viewport/motion configurations, touch, native/reverse scrolling, refresh, offscreen pauses, route teardown, fallbacks, full-quality shadows, PBR maps, deterministic skeletal crossfades and retained-asset hashes. Additional regression checks exercise all four Programs exhibits and the dedicated rover. Browser screenshots, headline-free review images and the native-scroll 3D recording are under `.qa/results/realism/`; generated QA artifacts are ignored by Git.

## Sources and limits

See [SOURCES.md](SOURCES.md). No new external character model, texture or animation was imported. The retained facial topology is MakeHuman CC0; the new material maps and all added geometry/animation work are authored for this project. Three.js and Draco retain their respective licenses.

This remains a stylized real-time scene, not photogrammetry or film-quality digital humans. There is no facial performance, cloth/hair simulation, full-body runtime IK, collision solver, baked global illumination or screen-space reflection. Small 256-pixel surface maps favor web delivery over close-up asset inspection. The coast is a compressed fictional setting with regional architectural cues, not an exact Lebanese location. The factory remains an illustrative mechanism, not certified manufacturing equipment. The story, enterprises and employment outcomes remain aspirational.
