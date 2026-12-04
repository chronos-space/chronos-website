# The Chronos Core

An original, editable kinetic sculpture for Chronos's homepage. Created entirely in Blender Python; no imported model, texture, logo geometry, or external artwork.

## Open and inspect

Open `chronos_core.blend` in Blender 5.2.4 (the version used to generate and reopen this project). Press Home in the 3D viewport to frame the scene. The Outliner separates Fixed Cradle, Outer Frame, Inner Frame, Central Cassette, and Presentation.

Expand `CHRONOS_CORE_ROOT`. The assembled hierarchy is:

```text
CHRONOS_CORE_ROOT
  Stationary_Frame
    Outer_Gimbal_X
      Inner_Gimbal_Z
        Productive_Cassette_Y
```

Select these named empties to manipulate complete assemblies. Their origins are the actual pivots. Blender uses Z up; the GLB uses Y up. Blender's X, Z, Y pivot axes become Three.js X, Y, -Z respectively. All parts are saved assembled. Entrance and idle motion are implemented by the website, not baked into the Blender timeline.

The tapered cradle carries two captive X trunnions. The outer annulus carries top/bottom Z bearings for the smaller perpendicular ring. That ring carries Y bearings for a hexagonal cassette of connected ribs and spaced lamellae. Shaft lengths overlap their bearing and hub seats. The rotating body envelopes have positive radial clearance; fasteners and fitted joints intentionally seat together.

Inspect the three cameras in Presentation: hero, three-quarter, and detail. Studio cameras, lighting, and ground are excluded from the GLB. Materials are PBR metals, matte graphite, and restrained Chronos red. Parts remain individually selectable; repeated components share mesh data. The runtime export is approximately 1.48 MB, 89,844 triangles, 184 mesh instances, and 42 shared mesh definitions, without textures.

## Regenerate on Windows

From the outer repository root in PowerShell:

```powershell
& 'C:/Program Files/Blender Foundation/Blender 5.2/blender.exe' --background --factory-startup --python chronos-core-blender/build_core.py -- --resolution 900
& 'C:/Program Files/Blender Foundation/Blender 5.2/blender.exe' --background --python chronos-core-blender/verify_core.py
Copy-Item -LiteralPath chronos-core-blender/chronos_core.glb -Destination chronos-website/assets/models/chronos/chronos_core.glb
```

Add `--skip-render` after `--` to skip the three Cycles preview renders. The generator saves the project and GLB before rendering previews. It embeds its source and a START HERE text inside the project. `verify_core.py` reopens the saved project, checks hierarchy, pivot seating and conservative body clearances, then inspects the GLB's JSON and size. Generated reports describe the current export.

## Website presentation

The homepage loads the public GLB through the vendored GLTFLoader. A 3.5-second staggered entrance seats the fixed frame, outer ring, inner ring and cassette in sequence. Slow, bounded gimbal motion and a slow cassette rotation keep all operating pivots aligned. A short, reversible scroll response changes the camera and gimbal angles; it adds no pinned scroll section. Reduced motion shows the completed sculpture without continuous movement.

`previews/` contains three actual Blender renders. Browser screenshots and the optional motion recording live in the ignored `.qa/results/core/` directory, outside deployable assets.

This is a visual institutional sculpture, not a manufactured Chronos product or validated manufacturing CAD. Bearing fits, loads, drive systems, tolerances, and fabrication methods would require engineering design before construction. The original robotic-arm code remains in `chronos-website/scenes.js` for reversibility.
