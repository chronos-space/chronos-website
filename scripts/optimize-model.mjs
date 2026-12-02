#!/usr/bin/env node
// Compress the rover model for the website with meshopt.
//
//   npm run model:optimize
//
// Reads the approved Blender export, rover-blender/chronos_rover.glb, and
// writes src/assets/models/chronos/chronos_rover.glb (about
// 0.96 MB instead of 5.4 MB). Run it again whenever the Blender export
// changes; never edit the website copy by hand. The browser decodes it with
// three.js's meshopt decoder (see src/three/chronos-rover-model.js).
//
// Only dedup and meshopt compression:
//
// 1. dedup: accessors and materials with identical data are stored once.
//    Meshes are left alone: merging them leaves the old primitives, and their
//    data, in the file unless prune runs.
// 2. reorder: reorders vertices and triangles so they compress better.
// 3. quantize: UVs only, to 12 bits (the rover has no textures). Positions
//    stay 32-bit floats and every node keeps its exact transform. Quantizing
//    positions to 16 bits would make the file 0.68 MB, but it moves vertices
//    by up to a micrometre, changes which blueprint outlines show in
//    `npm run test:visual`, and fails the unit tests, which want the exact
//    geometry.
// 4. EXT_meshopt_compression with filters (like `gltfpack -cc`): normals
//    become 8-bit octahedral vectors (KHR_mesh_quantization), and every buffer
//    is compressed.
//
// NEVER add flatten, join, instance, simplify, prune or weld. They rename,
// merge, move or delete nodes and drop node `extras`. chronos-rover-model.js
// needs every node name, the 19 assembly parents and their extras
// (`assemblyPlan()` throws on an unknown name), and the unit tests check them.
// The clean-up inside reorder and quantize only removes accessors and
// materials that nothing uses; it never touches nodes. As a guard, this script
// stops without writing anything if a node's name, parent, extras or
// transform changed.
import fs from "node:fs";
import { NodeIO, PropertyType } from "@gltf-transform/core";
import {
  ALL_EXTENSIONS,
  EXTMeshoptCompression,
  KHRMeshQuantization,
} from "@gltf-transform/extensions";
import { dedup, quantize, reorder } from "@gltf-transform/functions";
import { MeshoptDecoder, MeshoptEncoder } from "meshoptimizer";

const SOURCE = "rover-blender/chronos_rover.glb";
const TARGET = "src/assets/models/chronos/chronos_rover.glb";
const { ACCESSOR, MATERIAL, SKIN, TEXTURE } = PropertyType;

/** Every node's name, parent, extras and transform, in document order. */
function structure(document) {
  return document
    .getRoot()
    .listNodes()
    .map((node) =>
      JSON.stringify([
        node.getName(),
        node.getParentNode()?.getName() ?? null,
        node.getExtras(),
        node.getMatrix(),
      ]),
    );
}

await Promise.all([MeshoptEncoder.ready, MeshoptDecoder.ready]);
const io = new NodeIO()
  .registerExtensions(ALL_EXTENSIONS)
  .registerDependencies({
    "meshopt.decoder": MeshoptDecoder,
    "meshopt.encoder": MeshoptEncoder,
  });

const document = await io.read(SOURCE);
const before = structure(document);
await document.transform(
  dedup({ propertyTypes: [ACCESSOR, MATERIAL, SKIN, TEXTURE] }),
  reorder({ encoder: MeshoptEncoder, target: "size" }),
  quantize({ pattern: /^TEXCOORD_\d+$/, quantizeTexcoord: 12 }),
);
// Octahedral normals are stored as normalized bytes, which glTF only allows
// with KHR_mesh_quantization.
document.createExtension(KHRMeshQuantization).setRequired(true);
document
  .createExtension(EXTMeshoptCompression)
  .setRequired(true)
  .setEncoderOptions({ method: EXTMeshoptCompression.EncoderMethod.FILTER });

const after = structure(document);
if (
  after.length !== before.length ||
  after.some((node, i) => node !== before[i])
) {
  console.error("A node's name, parent, extras or transform changed.");
  console.error(`${TARGET} was not written.`);
  process.exit(1);
}

await io.write(TARGET, document);
const kb = (file) => Math.round(fs.statSync(file).size / 1000);
console.log(`${TARGET}: ${kb(TARGET)} kB (from ${kb(SOURCE)} kB)`);
