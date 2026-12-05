import test from "node:test";
import assert from "node:assert/strict";
import fs from "node:fs";
import { GLTFLoader } from "three/examples/jsm/loaders/GLTFLoader.js";
import { MeshoptDecoder } from "three/examples/jsm/libs/meshopt_decoder.module.js";
import {
  ChronosRover,
  pathOffset,
} from "../../src/three/chronos-rover-model.js";
import * as THREE from "three";
import { directRoverCamera } from "../../src/three/rover-camera.js";
import { storyState } from "../../src/three/rover-story-math.js";

await MeshoptDecoder.ready;
/** Parse a GLB file (path relative to this file) into a three.js scene. */
async function loadScene(path) {
  const data = fs.readFileSync(new URL(path, import.meta.url));
  const gltf = await new GLTFLoader()
    .setMeshoptDecoder(MeshoptDecoder)
    .parseAsync(
      data.buffer.slice(data.byteOffset, data.byteOffset + data.byteLength),
      "",
    );
  return gltf.scene;
}
// The website's meshopt-compressed copy (npm run model:optimize) and the
// approved Blender export it is made from.
const scene = await loadScene(
  "../../src/assets/models/chronos/chronos_rover.glb",
);
const exported = await loadScene("../../rover-blender/chronos_rover.glb");
/** Every object's name, parent and extras (userData), in scene order. */
function structure(root) {
  const objects = [];
  root.traverse((o) =>
    objects.push(
      JSON.stringify([o.name, o.parent?.name ?? null, o.isMesh, o.userData]),
    ),
  );
  return objects;
}
/** Each mesh's world-space bounds from its vertices, in scene order. */
function meshBounds(root) {
  root.updateMatrixWorld(true);
  const boxes = [];
  root.traverse(
    (o) => o.isMesh && boxes.push(new THREE.Box3().setFromObject(o, true)),
  );
  return boxes;
}
// Taken before ChronosRover adds its outlines and part data to the scene.
const optimised = { structure: structure(scene), bounds: meshBounds(scene) };
const rover = new ChronosRover(scene);
const matrices = () => {
  const result = {};
  rover.root.traverse((o) => {
    if (rover.originalWorld.has(o.uuid))
      result[o.uuid] = o.matrixWorld.toArray();
  });
  return result;
};

test("public rover has the approved Blender export's structure and geometry", () => {
  // Same node names, parents and extras, in the same order.
  assert.deepEqual(optimised.structure, structure(exported));
  // Same shapes in exactly the same places: positions and node transforms
  // are stored losslessly.
  assert.deepEqual(optimised.bounds, meshBounds(exported));
  assert.equal(rover.stats.meshObjects, 399);
  assert.equal(rover.stats.originalTriangles, 151882);
  assert.equal(rover.parts.length, 19);
  assert.equal(rover.parts.filter((p) => p.key.startsWith("wheel-")).length, 4);
});
test("every authored node returns to its exact GLB world transform", () => {
  for (const progress of [0, 0.23, 0.61, 0.99, 0.04, 0.8, 1]) {
    rover.apply(progress);
    rover.setBlueprint(0.4);
  }
  for (const [id, matrix] of Object.entries(matrices()))
    matrix.forEach((value, i) =>
      assert(Math.abs(value - rover.originalWorld.get(id).elements[i]) < 1e-12),
    );
});
test("arbitrary reverse scrubbing reproduces the same complete hierarchy", () => {
  const points = [0, 0.15, 0.35, 0.52, 0.64, 0.75, 0.84, 0.93, 1];
  const expected = points.map((p) => {
    rover.apply(p);
    return matrices();
  });
  for (let i = points.length - 1; i >= 0; i--) {
    rover.apply(points[i]);
    assert.deepEqual(matrices(), expected[i]);
  }
});
test("all insertion paths are continuous, bounded, and dock without residual offsets", () => {
  for (const part of rover.parts) {
    assert.equal(pathOffset(part, 1).length(), 0);
    for (let p = 0; p <= 1; p += 0.0005) {
      const a = pathOffset(part, p),
        b = pathOffset(part, p + 0.0005);
      assert(a.toArray().every(Number.isFinite));
      assert(a.distanceTo(b) < 0.008, part.name);
    }
  }
});
test("brackets dock before motors, motors before wheels, and wiring reveals in place last", () => {
  for (let i = 0; i < 4; i++) {
    const bracket = rover.parts.find((p) => p.key === `bracket-${i}`),
      motor = rover.parts.find((p) => p.key === `motor-${i}`),
      wheel = rover.parts.find((p) => p.key === `wheel-${i}`);
    assert(bracket.end <= motor.start);
    assert(motor.end <= wheel.start);
  }
  const wiring = rover.parts.find((p) => p.key === "wiring");
  assert(wiring.reveal);
  assert(
    wiring.start >=
      Math.max(...rover.parts.filter((p) => !p.reveal).map((p) => p.end)),
  );
  rover.apply(0.96);
  rover.setBlueprint(0);
  assert(
    rover.parts
      .find((p) => p.key === "chassis")
      .group.children.find((o) => o.isMesh).material.opacity === 1,
  );
  assert(pathOffset(wiring, 0.96).length() === 0);
  rover.apply(1);
  rover.setBlueprint(0);
  assert([...rover.materials].every((m) => m.opacity === 1 && !m.transparent));
});
test("wheel rotation finishes before the hub seats and no assembly scale changes", () => {
  const wheel = rover.parts.find((p) => p.key === "wheel-1");
  rover.apply(wheel.start + (wheel.end - wheel.start) * 0.85);
  assert(wheel.group.quaternion.angleTo(wheel.original.quaternion) < 1e-10);
  for (const part of rover.parts)
    assert.deepEqual(part.group.scale.toArray(), part.original.scale.toArray());
});
test("technical materials reveal independently as assemblies dock", () => {
  rover.apply(0.35);
  rover.setBlueprint(0.85, 1);
  const chassis = rover.parts.find((p) => p.key === "chassis"),
    wheel = rover.parts.find((p) => p.key === "wheel-1");
  assert([...chassis.materials].every((m) => m.opacity === 1));
  assert([...wheel.materials].every((m) => m.opacity < 0.2));
  const first = [...wheel.materials].map((m) => m.opacity);
  rover.apply(1);
  rover.setBlueprint(0, 1);
  rover.apply(0.35);
  rover.setBlueprint(0.85, 1);
  assert.deepEqual(
    [...wheel.materials].map((m) => m.opacity),
    first,
  );
});
test("geometry-based camera keeps every visible component inside its reserved composition", () => {
  const camera = new THREE.PerspectiveCamera(32, 1440 / 908, 0.001, 20),
    slot = {
      left: 1440 * 0.32,
      top: 908 * 0.065,
      width: 1440 * 0.67,
      height: 908 * 0.84,
    };
  for (const progress of [
    0, 0.08, 0.16, 0.28, 0.4, 0.53, 0.64, 0.76, 0.86, 0.95, 1,
  ]) {
    const state = storyState(progress);
    rover.apply(state.assembly);
    directRoverCamera(
      camera,
      rover,
      state,
      slot,
      { width: 1440, height: 908 },
      { yaw: 0, pitch: 0, zoom: 1 },
      0,
    );
    for (const part of rover.parts)
      if (part.group.visible)
        for (const local of part.cameraHull) {
          const p = local
            .clone()
            .applyMatrix4(part.group.matrixWorld)
            .project(camera);
          assert(
            Math.abs(p.x) <= 1 && Math.abs(p.y) <= 1 && p.z < 1,
            `${part.name} clipped at ${progress}`,
          );
        }
  }
});
test.after(() => rover.dispose());
