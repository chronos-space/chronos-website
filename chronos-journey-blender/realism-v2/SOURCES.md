# Sources and licenses

## Existing anatomical face

MakeHuman Community base mesh, **CC0 1.0 Universal**. Only the retained adapted head topology is used; no MakeHuman application code, rig, textures or animations are incorporated.

- Source: https://raw.githubusercontent.com/makehumancommunity/makehuman/master/makehuman/data/3dobjs/base.obj
- License: https://github.com/makehumancommunity/makehuman/blob/master/LICENSE.ASSETS.md
- Retained source, license text and SHA-256: [../human-story/third-party/SOURCES.md](../human-story/third-party/SOURCES.md).

The original face source remains in the previous source folder. The current generators read it there, without downloading or duplicating it.

## Authored work

Garment refinements, clothing details, luggage changes, airport details, architectural/services details, laboratory electronics and furniture, machinery additions, coastal uplands, skeletal clip refinements and PBR surface maps were created for this project. No third-party texture, motion-capture clip or new stock character is used. Surface generation is deterministic; `texture-manifest.json` records the generated maps.

## Runtime compression

Three.js **r170** `DRACOLoader.js`, MIT license, added beside the existing Three.js vendor license. Its bare `three` import is adapted to the repository's local module.

- https://raw.githubusercontent.com/mrdoob/three.js/r170/examples/jsm/loaders/DRACOLoader.js

Draco decoder files from the same official Three.js release, under **Apache 2.0**. The license is bundled at `chronos-website/assets/vendor/three/draco/LICENSE`.

- https://raw.githubusercontent.com/mrdoob/three.js/r170/examples/jsm/libs/draco/gltf/draco_decoder.wasm
- https://raw.githubusercontent.com/mrdoob/three.js/r170/examples/jsm/libs/draco/gltf/draco_wasm_wrapper.js
- https://raw.githubusercontent.com/mrdoob/three.js/r170/examples/jsm/libs/draco/gltf/draco_decoder.js
- License source: https://raw.githubusercontent.com/google/draco/main/LICENSE

Retrieved December 4, 2026. No assets or source code were copied from the Lusion interaction reference.
