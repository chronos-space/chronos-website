import * as THREE from "./assets/vendor/three/three.module.min.js";

// Fit the authored component geometry, not the empty corners of one scene AABB.
// Points are cached in assembly-local space; only 19 parent matrices animate.
export function prepareCameraHull(group) {
  const inverse = group.matrixWorld.clone().invert(),
    points = [];
  group.traverse((o) => {
    if (!o.isMesh) return;
    o.geometry.computeBoundingBox();
    const b = o.geometry.boundingBox,
      m = inverse.clone().multiply(o.matrixWorld);
    for (const x of [b.min.x, b.max.x])
      for (const y of [b.min.y, b.max.y])
        for (const z of [b.min.z, b.max.z])
          points.push(new THREE.Vector3(x, y, z).applyMatrix4(m));
  });
  return points;
}

export function directRoverCamera(
  camera,
  model,
  state,
  slot,
  viewport,
  view,
  inspectionBlend,
) {
  const bounds = model.bounds(),
    center = bounds.getCenter(new THREE.Vector3());
  const mechanical = new THREE.Box3(),
    electronics = new THREE.Box3();
  for (const part of model.parts) {
    const b = part.localBounds.clone().applyMatrix4(part.group.matrixWorld);
    if (/^(chassis|bracket|motor|wheel)/.test(part.key)) mechanical.union(b);
    if (/^(controller|driver|sensor|battery)/.test(part.key))
      electronics.union(b);
  }
  center.lerp(
    mechanical.getCenter(new THREE.Vector3()),
    state.mechanics * 0.28,
  );
  center.lerp(
    electronics.getCenter(new THREE.Vector3()),
    state.electronics * 0.3,
  );
  const yaw = state.yaw + view.yaw * inspectionBlend,
    elevation = THREE.MathUtils.clamp(
      state.elevation + view.pitch * inspectionBlend,
      0.15,
      1.12,
    );
  const direction = new THREE.Vector3(
    Math.sin(yaw) * Math.cos(elevation),
    Math.sin(elevation),
    Math.cos(yaw) * Math.cos(elevation),
  );
  const right = new THREE.Vector3()
      .crossVectors(new THREE.Vector3(0, 1, 0), direction)
      .normalize(),
    up = new THREE.Vector3().crossVectors(direction, right).normalize();
  camera.fov = state.fov;
  camera.updateProjectionMatrix();
  const tanV = Math.tan(THREE.MathUtils.degToRad(camera.fov / 2)),
    tanH = tanV * camera.aspect;
  model.cameraCoordinates ||= new Float64Array(
    model.parts.reduce((sum, p) => sum + p.cameraHull.length * 3, 0),
  );
  const coordinates = model.cameraCoordinates;
  let used = 0,
    distance = 0,
    maxDepth = -Infinity;
  const point = new THREE.Vector3();
  for (const part of model.parts) {
    if (!part.group.visible) continue;
    for (const local of part.cameraHull) {
      point.copy(local).applyMatrix4(part.group.matrixWorld).sub(center);
      const depth = point.dot(direction);
      const x = point.dot(right) / tanH,
        y = point.dot(up) / tanV;
      coordinates[used++] = x;
      coordinates[used++] = y;
      coordinates[used++] = depth;
      maxDepth = Math.max(maxDepth, depth);
      distance = Math.max(
        distance,
        depth + Math.abs(x) / (slot.width / viewport.width),
        depth + Math.abs(y) / (slot.height / viewport.height),
      );
    }
  }
  // Center the actual projected silhouette. Symmetric fit around a 3D box
  // center wastes space when the near chassis corner dominates perspective.
  const extents = (d) => {
    let minX = Infinity,
      maxX = -Infinity,
      minY = Infinity,
      maxY = -Infinity;
    for (let i = 0; i < used; i += 3) {
      const inverse = 1 / (d - coordinates[i + 2]),
        x = coordinates[i] * inverse,
        y = coordinates[i + 1] * inverse;
      minX = Math.min(minX, x);
      maxX = Math.max(maxX, x);
      minY = Math.min(minY, y);
      maxY = Math.max(maxY, y);
    }
    return { minX, maxX, minY, maxY };
  };
  let low = maxDepth + 0.002,
    high = distance;
  for (let i = 0; i < 16; i++) {
    const middle = (low + high) / 2,
      e = extents(middle);
    if (
      e.maxX - e.minX > (2 * slot.width) / viewport.width ||
      e.maxY - e.minY > (2 * slot.height) / viewport.height
    )
      low = middle;
    else high = middle;
  }
  distance = (high * state.framing) / (1 + (view.zoom - 1) * inspectionBlend);
  const e = extents(distance);
  camera.position.copy(center).addScaledVector(direction, distance);
  camera.lookAt(center);
  camera.projectionMatrix.elements[8] = -(
    (2 * (slot.left + slot.width / 2)) / viewport.width -
    1 -
    (e.minX + e.maxX) / 2
  );
  camera.projectionMatrix.elements[9] = -(
    1 -
    (2 * (slot.top + slot.height / 2)) / viewport.height -
    (e.minY + e.maxY) / 2
  );
  camera.projectionMatrixInverse.copy(camera.projectionMatrix).invert();
  camera.updateMatrixWorld(true);
  return { target: center, distance };
}
