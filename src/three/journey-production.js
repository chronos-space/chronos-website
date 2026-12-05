import { poseProduction } from "./production-pose.js";

// Bind the existing Blender workcell to the journey's single renderer/loop.
// No second renderer, observer or animation loop is created.
export function bindProduction(model) {
  const rig = {
    model,
    parts: new Map(),
    nodes: [],
    meshes: [],
    stages: [],
    rollers: [],
    folds: [],
  };
  model.traverse((o) => {
    if (o.userData.moving_assembly) {
      rig.parts.set(o.name, o);
      rig.nodes.push(o);
    }
    if (o.isMesh) {
      rig.meshes.push(o);
      o.castShadow = true;
      o.receiveShadow = true;
    }
    if (o.userData.build_start !== undefined) rig.stages.push(o);
    if (o.name.startsWith("Transfer_Roller_")) rig.rollers.push(o);
    if (o.userData.fold_axis_three) rig.folds.push(o);
  });
  rig.rest = new Map(
    rig.nodes.map((o) => [
      o.uuid,
      { p: o.position.clone(), q: o.quaternion.clone() },
    ]),
  );
  for (const stage of rig.stages) {
    const mats = new Map();
    stage.traverse((o) => {
      if (!o.material) return;
      const copy = (m) => {
        if (!mats.has(m)) mats.set(m, m.clone());
        return mats.get(m);
      };
      o.material = Array.isArray(o.material)
        ? o.material.map(copy)
        : copy(o.material);
    });
    stage.userData.fadeMaterials = [...mats.values()];
  }
  rig.pose = (time, still = false) => poseProduction(rig, time, still);
  return rig;
}
