// The working cycle of the production cell in the homepage journey: build-up,
// forming, folding, assembly and output, as a pose for a given time. Moved
// from Raghad's ProductiveSystem hero (PR #27), which the journey replaced;
// the journey binds its own copy of the model to it (journey-production.js).
import * as THREE from "three";

const clamp = THREE.MathUtils.clamp;
const lerp = THREE.MathUtils.lerp;
const s = (a, b, t) => {
  const q = clamp((t - a) / (b - a), 0, 1);
  return q * q * (3 - 2 * q);
};

export function poseProduction(rig, seconds, still = false) {
  if (!rig.parts) return;
  const time = still ? 14 : seconds;
  for (const node of rig.nodes) {
    const rest = rig.rest.get(node.uuid);
    node.position.copy(rest.p);
    node.quaternion.copy(rest.q);
  }
  for (const stage of rig.stages) {
    const progress = still
        ? 1
        : s(stage.userData.build_start, stage.userData.build_end, time),
      offset = stage.userData.build_offset_m;
    stage.visible = progress > 0;
    stage.position.add(
      new THREE.Vector3(offset[0], offset[2], -offset[1]).multiplyScalar(
        1 - progress,
      ),
    );
    for (const mat of stage.userData.fadeMaterials) {
      const transparent = progress < 1;
      if (mat.transparent !== transparent) {
        mat.transparent = transparent;
        mat.depthWrite = !transparent;
        mat.needsUpdate = true;
      }
      mat.opacity = progress;
    }
  }
  const t = Math.max(0, time - 3.8),
    moving = time >= 3.6;
  const p = (name) => rig.parts.get(name),
    carrier = p("Work_Carrier"),
    tray = p("Workpiece_Tray"),
    lid = p("Cover_Shuttle");
  carrier.visible = tray.visible = lid.visible = moving;
  carrier.position.x =
    lerp(-1.72, -0.65, s(0, 1, t)) +
    1.3 * s(2.5, 3.6, t) +
    1.07 * s(5.7, 6.7, t);
  const pressDown = s(1, 1.7, t) * (1 - s(2, 2.5, t));
  const fold = t >= 1.7 ? 1 : clamp((pressDown * 0.32 - 0.2688) / 0.05, 0, 1);
  p("Forming_Ram").position.y -= pressDown * 0.32;
  const outputLift = 0.007 * s(5.7, 5.95, t),
    sideTransfer = 0.54 * s(6.9, 7.8, t);
  tray.position.y = 0.052 - fold * 0.05 + outputLift;
  tray.position.z = -sideTransfer;
  for (const wall of rig.folds) {
    const axis =
      wall.userData.fold_axis_three === "Z"
        ? new THREE.Vector3(0, 0, 1)
        : new THREE.Vector3(1, 0, 0);
    wall.rotateOnAxis(
      axis,
      (wall.userData.fold_sign * (fold - 1) * Math.PI) / 2,
    );
  }
  const approach = 0.027 * s(4.15, 4.3, t),
    seating = 0.229 * s(4.55, 5.05, t),
    release = 1 - s(5.25, 5.7, t);
  p("Assembly_Ram").position.y -= (approach + seating) * release;
  lid.position.set(
    t >= 5.7 ? carrier.position.x : 0.65,
    0.945 - seating,
    -0.59 * (1 - s(3.6, 4.15, t)),
  );
  if (t >= 5.05) {
    lid.position.y = 0.716 + outputLift;
    lid.position.z = -sideTransfer;
  }
  // Only the staged working cycle carries the product. After arrival the next
  // stock blank indexes quietly and the unloaded mechanisms breathe gently.
  const idle = Math.max(0, t - 7.0);
  if (idle > 0 && !still) {
    p("Forming_Ram").position.y -= 0.012 * (1 - Math.cos(idle * 0.65));
    p("Assembly_Ram").position.y -= 0.004 * (1 - Math.cos(idle * 0.55));
  }
  const feed = p("Input_Feed_Blank");
  feed.visible = time > 4.8 || still;
  feed.position.z = -0.28 + (still ? 0 : 0.04 * Math.sin(idle * 0.32));
  for (const roller of rig.rollers)
    roller.rotateZ(
      still ? 0 : -Math.min(t, 6.7) * 1.8 - (idle > 0 ? idle * 0.12 : 0),
    );
  const fork = p("Cover_Feed_Fork");
  if (fork) {
    fork.position.z = -0.59 * (1 - s(3.6, 4.15, t) + s(4.3, 4.55, t));
    fork.visible = moving;
  }
  const stroke = sideTransfer * (1 - s(8.1, 8.6, t)),
    rod = p("Output_Pusher_Rod"),
    blade = p("Output_Pusher_Blade");
  if (rod) {
    rod.position.z = -(0.18 + stroke) / 2;
    rod.scale.z = (0.18 + stroke) / 0.18;
    blade.position.z = -(0.18 + stroke);
  }
  rig.assembly = still ? 1 : s(0, 3.6, time);
  rig.phase =
    time < 3.6
      ? "building"
      : t < 1
        ? "feeding"
        : t < 2.5
          ? "forming"
          : t < 3.6
            ? "transferring"
            : t < 5.7
              ? "assembling"
              : t < 6.7
                ? "output"
                : "operating";
  rig.production = {
    carrierX: carrier.position.x,
    fold,
    pressDown,
    coverY: lid.position.y,
    finished: t >= 6.7,
  };
  rig.model.updateMatrixWorld(true);
}
