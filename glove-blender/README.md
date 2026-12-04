# Chronos sensing glove — original review concept

An original, editable, sensor-equipped right-hand glove concept for University Project Incubation. It represents a possible wearable hand-motion sensing research prototype. It does **not** reproduce Chronos's unavailable original device, demonstrate sign-language recognition, or represent a validated electrical design.

No external hand model, CAD asset, stock texture, or downloaded artwork was used. Geometry, rig, woven normal texture and test actions are generated locally by `build_glove.py`. The website, rover and constellation are untouched.

## Open the Blender project

Open `chronos_sign_glove.blend` with Blender 5.2.4 LTS. The installed executable is:

```powershell
& 'C:\Program Files\Blender Foundation\Blender 5.2\blender.exe' '.\glove-blender\chronos_sign_glove.blend'
```

Run that command from the repository root, or use Blender's **File > Open**. Press **Numpad 0** for the saved hero camera. The file includes a `START HERE - GLOVE CONCEPT` text block and an embedded copy of the generator.

The Outliner separates `Glove_Base`, `Hand_Rig`, `Finger_Sensors`, `Electronics`, `Controller_Module`, `Battery`, `Wiring`, `Fasteners`, and `Presentation`. All electronics and sensor parts remain separately selectable; nothing has been flattened into one asset mesh.

## Inspect articulation

1. Select `Glove_Hand_Rig` in `Hand_Rig`.
2. Change the bottom editor to **Dope Sheet**, then select **Action Editor** in its mode dropdown.
3. Select `PartialClosure` from the action dropdown and set the current frame to **30**. Use `Relaxed` the same way. `OpenHand` restores the authored neutral posture.
4. `IndividualFlex` tests Index, Middle, Ring, Little, then Thumb at frames **16, 46, 76, 106, 136**. Other fingers remain at rest.
5. For direct editing, select the armature and choose **Pose Mode**. Each finger has `_01`, `_02`, `_03` joints. Rotate about local X gently toward the palm. Select all pose bones and use **Alt+R** to clear manual rotations.

These are generic articulation demonstrations, **not signs or linguistic gestures**. The wrist and hand bones plus five three-joint chains give 17 bones in total. The rest pose includes natural splay, taper and a small intrinsic finger curve; zero rotations do not mean anatomically straight cylinders.

## Geometry and construction

- The main glove is one connected, closed/manifold surface, including a shallow hollow wrist opening. A shaped palm loft, thenar/ulnar contours, and tapered anatomical finger lofts are fused, relaxed and density-reduced. Temporary construction primitives are not retained as disconnected fingers.
- The thumb has an oblique CMC/metacarpal segment followed by MCP/IP articulation. The other fingers have independent MCP/PIP/DIP chains.
- Skin weights blend through the knuckles and joints. Metacarpal/web weights are smoothed on the actual exported mesh, with at most four influences per vertex; no Blender-only corrective modifier is needed for the demonstration poses.
- Five thin laminated sensor strips have conductive traces, contacts and textile retainers. They use the same finger chains as the glove. Sensor and body geometry remain separate.
- Paired flexible leads follow the dorsal cloth into five wrist input connectors. MCP routing is skinned; cable undersides are kept outside the cloth. The IMU has a separate routed lead.
- The approximately 34 × 29 × 13 mm wrist module has a tray, side rails, rear service lid, generic PCB, contacts, small components, charging-port representation and foil-cell compartment beneath the board. The controller/battery bind to `Wrist`; the IMU binds to `Hand`.
- The textile uses matte PBR materials and an original packed 512 × 512 tangent normal map. Metallic contacts, polymer housings and the small Chronos-red lid use separate materials. There are no emissive/neon effects or transparency layers.

The asset uses metres. Blender coordinates are +Y toward fingertips and +Z toward the back of the hand. GLB export converts to Y-up.

## Deliverables and previews

- `chronos_sign_glove.blend`: editable source, rig and four test actions.
- `chronos_sign_glove.glb`: actual binary glTF asset, with skin, hierarchy, PBR materials, embedded normal texture and all four clips.
- `build_glove.py`: reproducible generator.
- `verify_glove.py`: saved-file, topology, skin, attachment and GLB validation.
- `preview.html`: isolated Three.js asset viewer, not website integration.
- `verify_browser.cjs`: browser animation/export test.
- `textures/fabric_weave_normal.png`: original textile normal texture, also packed into Blender and GLB.
- `previews/hero.png`, `back.png`, `palm.png`, `side.png`, `electronics.png`, `partially_flexed.png`: Blender review renders.
- `previews/threejs_*.png`: screenshots of the actual GLB rendered by Three.js.
- `build_report.json`, `verification_report.json`, `browser_report.json`: measured statistics and test results.

The generated model currently contains **128 mesh objects**, **94,518 triangles**, **17 bones**, four animation clips and one 512 × 512 embedded image. The GLB is approximately **4.5 MB**; exact bytes are recorded in `build_report.json`. Many repeated details share materials; tubes use restrained radial/longitudinal resolution. No camera, light or studio ground is exported.

## Standalone browser review

From the repository root:

```powershell
python -m http.server 8002
```

Open **http://localhost:8002/glove-blender/preview.html**. Choose a clip, scrub its time slider or press Play. Drag to orbit and use the wheel to zoom. This viewer loads the local exported GLB with the project's vendored Three.js and GLTFLoader; it does not alter or embed itself in the Chronos website. Stop the temporary server with **Ctrl+C** when done.

## Regenerate and verify

Regeneration overwrites generated glove outputs. Save any manual design edits under a separate filename first.

```powershell
& 'C:\Program Files\Blender Foundation\Blender 5.2\blender.exe' --background --factory-startup --python-exit-code 1 --python '.\glove-blender\build_glove.py'
& 'C:\Program Files\Blender Foundation\Blender 5.2\blender.exe' --background '.\glove-blender\chronos_sign_glove.blend' --python-exit-code 1 --python '.\glove-blender\verify_glove.py'
```

Append `-- --skip-render` to generate without the six Blender renders, or `-- --resolution 1600` for larger previews. Generation saves the open/rest source scene, then exports it; subsequent review renders do not overwrite the saved project.

With the server above running and temporary Playwright tooling already installed in `.qa`:

```powershell
node glove-blender/verify_browser.cjs
```

The Blender verifier actually evaluates open, relaxed, partial closure and all five individual flexion poses, measures sensor-to-glove distances, and checks connected/manifold topology, outward normals, weights and exported joint/clip data. The browser verifier actually loads the GLB, checks CPU-skinned vertex movement and independent bone movement, plays the clips, captures screenshots and checks console errors. Test reports distinguish these checks from exhaustive collision testing.

## What still needs design review

This is a first authored concept, not a finished wearable or production hand rig. The fused/decimated anatomical surface is not a hand-retopologized quad mesh. Gentle test poses are verified; extreme fist closure, large thumb opposition, crossed fingers, cloth compression and a complete sign-language movement set are not certified. Some knuckle folds and web deformation would benefit from manual sculpting/retopology and pose-specific correctives. A licensed production hand foundation could be evaluated if those extreme poses become a requirement.

Sensor strips and leads deform with the rig; they are not a physical cable/cloth simulation. Final tailoring patterns, exact sensor neutral axes, service loops, connector pinouts, circuit functionality, cell protection/charging, skin contact and recognition algorithms require engineering validation. The generic PCB is a visual concept, not a copied manufacturer board or tested schematic. No claim of linguistic recognition or translation accuracy is made.

Review the silhouette, finger lengths, thumb orientation, cuff/module size, sensor placement, cable routing, materials, and partial-flex close-up before approving any website integration.
