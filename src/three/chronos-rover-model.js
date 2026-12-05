import * as THREE from "three";
import { GLTFLoader } from "three/examples/jsm/loaders/GLTFLoader.js";
import { MeshoptDecoder } from "three/examples/jsm/libs/meshopt_decoder.module.js";
import { smoother, clamp01 } from "./rover-story-math.js";
import { prepareCameraHull } from "./rover-camera.js";

export const CHRONOS_ROVER_URL = new URL(
  "../assets/models/chronos/chronos_rover.glb",
  import.meta.url,
);
const v = (a) => new THREE.Vector3(...a);

// Metres, glTF Y-up. Offsets are relative to the exact authored pose.
export function assemblyPlan(name) {
  const side = name.includes("_FL") || name.includes("_RL") ? -1 : 1,
    front = name.includes("_FL") || name.includes("_FR") ? 1 : -1;
  const tags = ["FL", "FR", "RL", "RR"],
    index = tags.findIndex((t) => name.includes(`_${t}__`));
  if (name === "Chassis__Assembly")
    return {
      key: "chassis",
      name: "Red aluminum chassis",
      start: 0,
      end: 0.08,
      path: [
        [0, 0.008, 0],
        [0, 0, 0],
      ],
    };
  if (name.startsWith("MotorMount_"))
    return {
      key: `bracket-${index}`,
      name: "Motor mounting bracket",
      start: 0.07 + index * 0.025,
      end: 0.16 + index * 0.025,
      path: [
        [side * 0.015, -0.012, front * 0.012],
        [0, -0.012, 0],
        [0, 0, 0],
      ],
      stops: [0, 0.35, 1],
    };
  if (name === "SensorMount__Assembly")
    return {
      key: "support",
      name: "Sensor support",
      start: 0.17,
      end: 0.26,
      path: [
        [0, 0.043, 0.018],
        [0, 0.028, 0],
        [0, 0, 0],
      ],
      stops: [0, 0.3, 1],
    };
  if (name.startsWith("Motor_"))
    return {
      key: `motor-${index}`,
      name: `${tags[index]} DC gearmotor`,
      start: 0.28 + index * 0.055,
      end: 0.335 + index * 0.055,
      path: [
        [side * 0.052, -0.045, front * 0.012],
        [-side * 0.044, -0.04, 0],
        [-side * 0.044, 0, 0],
        [0, 0, 0],
      ],
      stops: [0, 0.32, 0.62, 1],
    };
  if (name.startsWith("Wheel_"))
    return {
      key: `wheel-${index}`,
      name: `${tags[index]} wheel & hub`,
      start: 0.52 + index * 0.035,
      end: 0.595 + index * 0.035,
      path: [
        [side * 0.075, 0, front * 0.008],
        [side * 0.048, 0, 0],
        [0, 0, 0],
      ],
      stops: [0, 0.28, 1],
      spin: side * 0.48,
    };
  if (name === "BatteryPack__Assembly")
    return {
      key: "battery",
      name: "Rechargeable battery pack",
      start: 0.71,
      end: 0.78,
      path: [
        [0, 0.075, -0.01],
        [0, 0.045, 0],
        [0, 0, 0],
      ],
      stops: [0, 0.25, 1],
    };
  if (name === "ESP32_Controller__Assembly")
    return {
      key: "controller",
      name: "ESP32-style controller",
      start: 0.78,
      end: 0.85,
      path: [
        [-0.012, 0.065, 0],
        [0, 0.035, 0],
        [0, 0, 0],
      ],
      stops: [0, 0.25, 1],
    };
  if (name === "FourChannel_Driver__Assembly")
    return {
      key: "driver",
      name: "Four-channel motor driver",
      start: 0.82,
      end: 0.9,
      path: [
        [0.012, 0.075, 0],
        [0, 0.04, 0],
        [0, 0, 0],
      ],
      stops: [0, 0.25, 1],
    };
  if (name === "UltrasonicSensor__Assembly")
    return {
      key: "sensor",
      name: "Ultrasonic distance sensor",
      start: 0.88,
      end: 0.95,
      path: [
        [0, 0.025, 0.05],
        [0, 0, 0.027],
        [0, 0, 0],
      ],
      stops: [0, 0.3, 1],
    };
  if (name === "WiringHarness__Assembly")
    return {
      key: "wiring",
      name: "Wiring & connectors",
      start: 0.95,
      end: 1,
      path: [
        [0, 0, 0],
        [0, 0, 0],
      ],
      reveal: true,
    };
  throw new Error(`Unmapped Chronos assembly: ${name}`);
}
export function pathOffset(plan, progress) {
  const t = clamp01((progress - plan.start) / (plan.end - plan.start)),
    stops = plan.stops || plan.path.map((_, i) => i / (plan.path.length - 1));
  let i = 0;
  while (i < stops.length - 2 && t > stops[i + 1]) i++;
  return v(plan.path[i]).lerp(
    v(plan.path[i + 1]),
    smoother((t - stops[i]) / (stops[i + 1] - stops[i])),
  );
}
export async function loadChronosRover({ signal } = {}) {
  const response = await fetch(CHRONOS_ROVER_URL, { signal });
  if (!response.ok) throw new Error(`Chronos GLB: HTTP ${response.status}`);
  const data = await response.arrayBuffer();
  signal?.throwIfAborted();
  // The GLB is meshopt-compressed (npm run model:optimize).
  const gltf = await new GLTFLoader()
    .setMeshoptDecoder(MeshoptDecoder)
    .parseAsync(data, new URL(".", CHRONOS_ROVER_URL).href);
  const model = new ChronosRover(gltf.scene);
  if (signal?.aborted) {
    model.dispose();
    signal.throwIfAborted();
  }
  return model;
}
export class ChronosRover {
  constructor(source) {
    this.root = source;
    this.source = source;
    this.parts = [];
    this.originalWorld = new Map();
    this.originalLocal = new Map();
    this.materials = new Set();
    this.wiringMaterials = new Set();
    this.edgeGeometries = new Map();
    this.lines = [];
    source.updateMatrixWorld(true);
    source.traverse((o) => {
      this.originalWorld.set(o.uuid, o.matrixWorld.clone());
      this.originalLocal.set(o.uuid, {
        position: o.position.clone(),
        quaternion: o.quaternion.clone(),
        scale: o.scale.clone(),
      });
    });
    this.originalBounds = new THREE.Box3().setFromObject(source);
    const groups = [];
    source.traverse((o) => {
      if (o.userData.assembly_component) groups.push(o);
    });
    if (groups.length !== 19)
      throw new Error(
        `Expected 19 Chronos assembly parents, found ${groups.length}`,
      );
    for (const group of groups) {
      const plan = assemblyPlan(group.name),
        original = this.originalLocal.get(group.uuid),
        localBounds = new THREE.Box3(),
        inverse = group.matrixWorld.clone().invert();
      const copies = new Map();
      group.traverse((o) => {
        if (o.isMesh) {
          if (!copies.has(o.material))
            copies.set(o.material, o.material.clone());
          o.material = copies.get(o.material);
          if (plan.reveal) this.wiringMaterials.add(o.material);
        }
      });
      group.traverse((o) => {
        if (o.isMesh) {
          o.geometry.computeBoundingBox();
          localBounds.union(
            o.geometry.boundingBox
              .clone()
              .applyMatrix4(inverse.clone().multiply(o.matrixWorld)),
          );
          o.castShadow =
            /Chassis_Deck|RubberCarcass|ModeledTreads|Motor_.*Can|Motor_.*Gearbox|Battery_InsulatedTray|_PCB|Ultrasonic_Can/.test(
              o.name,
            );
          o.receiveShadow = true;
        }
      });
      const part = {
        ...plan,
        group,
        original,
        localBounds,
        materials: new Set(copies.values()),
        cameraHull: prepareCameraHull(group),
        pivot: localBounds.getCenter(new THREE.Vector3()),
        description: group.userData.purpose,
      };
      group.userData.part = part;
      this.parts.push(part);
    }
    const meshes = [];
    source.traverse((o) => {
      if (o.isMesh) meshes.push(o);
    });
    this.stats = {
      meshObjects: meshes.length,
      originalTriangles: meshes.reduce(
        (n, o) =>
          n +
          (o.geometry.index?.count ?? o.geometry.attributes.position.count) / 3,
        0,
      ),
      assemblyParents: groups.length,
      source: "chronos_rover.glb",
      units: "metres",
      textures: 0,
    };
    // Reuse outline geometry for repeated hardware; no duplicate filled surfaces.
    for (const mesh of meshes) {
      this.materials.add(mesh.material);
      if (
        /Bolt|Screw|Washer|Nut|Pin_|SMD|Trace|Grille|ModeledTreads|Jumper|Wordmark|Submark/.test(
          mesh.name,
        )
      )
        continue;
      if (!this.edgeGeometries.has(mesh.geometry))
        this.edgeGeometries.set(
          mesh.geometry,
          new THREE.EdgesGeometry(mesh.geometry, 32),
        );
      const material = new THREE.LineBasicMaterial({
        color: 0x83a9bc,
        transparent: true,
        opacity: 0,
        depthWrite: false,
      });
      const edge = new THREE.LineSegments(
        this.edgeGeometries.get(mesh.geometry),
        material,
      );
      edge.name = `Blueprint_${mesh.name}`;
      edge.userData.blueprint = true;
      edge.userData.assembly = this.partFromObject(mesh);
      edge.raycast = () => {};
      edge.visible = false;
      mesh.add(edge);
      this.lines.push(edge);
    }
    this.apply(1);
    this.setBlueprint(0);
  }
  apply(progress) {
    this.progress = clamp01(progress);
    for (const part of this.parts) {
      const t = smoother(
        (this.progress - part.start) / (part.end - part.start),
      );
      part.group.position
        .copy(part.original.position)
        .add(pathOffset(part, this.progress));
      part.group.quaternion.copy(part.original.quaternion);
      if (part.spin && t < 1)
        part.group.rotateX(part.spin * (1 - smoother(t / 0.72)));
      part.group.scale.copy(part.original.scale);
      // Routed cables cannot translate rigidly through the deck: reveal in place.
      if (part.reveal) {
        part.group.visible = t > 0;
        part.revealAlpha = t;
      }
    }
    this.root.updateMatrixWorld(true);
  }
  setBlueprint(amount, materialReveal = 0) {
    for (const part of this.parts) {
      const seated = smoother(
        (this.progress - part.start) / (part.end - part.start),
      );
      part.blueprintAlpha = clamp01(amount * (1 - materialReveal * seated));
      const opacity =
        (1 - part.blueprintAlpha * 0.97) * (part.reveal ? part.revealAlpha : 1);
      for (const material of part.materials) {
        const transparent = opacity < 0.999;
        if (material.transparent !== transparent) {
          material.transparent = transparent;
          material.needsUpdate = true;
        }
        material.opacity = opacity;
        material.depthWrite = true;
      }
    }
    for (const line of this.lines) {
      const alpha = line.userData.assembly.blueprintAlpha;
      line.visible = alpha > 0.001;
      line.material.opacity = alpha * 0.58;
    }
  }
  bounds() {
    const box = new THREE.Box3();
    for (const part of this.parts)
      if (part.group.visible)
        box.union(
          part.localBounds.clone().applyMatrix4(part.group.matrixWorld),
        );
    return box;
  }
  partFromObject(object) {
    for (let node = object; node; node = node.parent)
      if (node.userData.part) return node.userData.part;
    return null;
  }
  dispose() {
    const geometries = new Set(),
      materials = new Set();
    this.root.traverse((o) => {
      if (o.geometry) geometries.add(o.geometry);
      if (o.material) materials.add(o.material);
    });
    geometries.forEach((g) => g.dispose());
    materials.forEach((m) => m.dispose());
  }
}
