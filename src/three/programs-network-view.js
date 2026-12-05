import * as THREE from "three";

// Fit all node instruments in camera space; labels have their own edge margins.
export function fitConstellationCamera(viewer) {
  const { camera, group, nodes, secondary, width, height } = viewer;
  const direction = new THREE.Vector3(0.175, 0.1, 1).normalize();
  const right = new THREE.Vector3()
    .crossVectors(new THREE.Vector3(0, 1, 0), direction)
    .normalize();
  const up = new THREE.Vector3().crossVectors(direction, right).normalize();
  const points = [],
    bounds = new THREE.Box3();
  for (const node of [...nodes, ...secondary]) {
    const center = node.getWorldPosition(new THREE.Vector3()),
      radius = (node.userData.radius || 0.04) * group.scale.x;
    for (const x of [-radius, radius])
      for (const y of [-radius, radius])
        for (const z of [-radius, radius]) {
          const p = center.clone().add(new THREE.Vector3(x, y, z));
          points.push(p);
          bounds.expandByPoint(p);
        }
  }
  const center = bounds.getCenter(new THREE.Vector3());
  const tanV = Math.tan(THREE.MathUtils.degToRad(camera.fov / 2)),
    tanH = (tanV * width) / height;
  const coverageX = viewer.compact.matches ? 0.87 : 0.94,
    coverageY = viewer.compact.matches ? 0.81 : 0.9;
  let distance = 0;
  for (const point of points) {
    point.sub(center);
    const depth = point.dot(direction);
    distance = Math.max(
      distance,
      depth + Math.abs(point.dot(right)) / (tanH * coverageX),
      depth + Math.abs(point.dot(up)) / (tanV * coverageY),
    );
  }
  camera.position.copy(center).addScaledVector(direction, distance);
  camera.lookAt(center);
  camera.updateMatrixWorld(true);
  viewer.fitDistance = distance;
}

export function createConstellationLabels(holder, nodes) {
  return nodes
    .filter((node) => node.userData.label)
    .map((node) => {
      const text = document.createElement("span");
      text.className = "pe-network-label";
      text.textContent = node.name;
      text.dataset.domain = node.userData.id;
      text.setAttribute("aria-hidden", "true");
      const leader = document.createElement("i");
      leader.className = "pe-network-leader";
      leader.setAttribute("aria-hidden", "true");
      holder.append(leader, text);
      return { node, text, leader };
    });
}

export function projectConstellationLabels(viewer) {
  const { camera, width, height, labels } = viewer,
    compact = viewer.compact.matches,
    boxes = [];
  const projected = new Map(
    viewer.nodes.map((node) => {
      const world = node.getWorldPosition(new THREE.Vector3()),
        point = world.clone().project(camera);
      const rim = world
        .clone()
        .addScaledVector(
          new THREE.Vector3(0, 1, 0).applyQuaternion(camera.quaternion),
          (node.userData.radius || 0.04) * viewer.group.scale.x,
        )
        .project(camera);
      return [
        node,
        {
          x: ((point.x + 1) * width) / 2,
          y: ((1 - point.y) * height) / 2,
          radius: (Math.abs(rim.y - point.y) * height) / 2,
        },
      ];
    }),
  );
  for (const label of labels) {
    const { node, text, leader } = label;
    const phase = node.userData.labelPhase;
    const selected =
      !phase ||
      (phase === "computing"
        ? viewer.focusPhase === 0
        : viewer.focusPhase !== 0);
    const shown = (!compact || node.userData.phone) && selected;
    text.hidden = leader.hidden = !shown;
    if (!shown) continue;
    const anchor = projected.get(node),
      screenRadius = anchor.radius;
    const [dx, dy] = node.userData.label;
    const w = text.offsetWidth,
      h = text.offsetHeight;
    const offsetY =
      Math.sign(dy) *
      Math.max(Math.abs(dy) * (compact ? 0.94 : 1.1), screenRadius + h / 2 + 7);
    let x = anchor.x + dx * (compact ? 0.65 : 1) - w / 2,
      y = anchor.y + offsetY - h / 2;
    x = THREE.MathUtils.clamp(x, 13, width - w - 13);
    y = THREE.MathUtils.clamp(y, 13, height - h - 13);
    // Keep callouts clear of both prior labels and the enlarged instruments.
    const conflicts = (left, top) => {
      const right = left + w,
        bottom = top + h;
      let count = boxes.filter(
        (b) =>
          left < b.right + 7 &&
          right > b.left - 7 &&
          top < b.bottom + 5 &&
          bottom > b.top - 5,
      ).length;
      for (const p of projected.values())
        if (
          Math.hypot(
            p.x - THREE.MathUtils.clamp(p.x, left, right),
            p.y - THREE.MathUtils.clamp(p.y, top, bottom),
          ) <
          p.radius + 4
        )
          count++;
      return count;
    };
    if (conflicts(x, y)) {
      const desiredX = x,
        desiredY = y,
        candidates = [y];
      boxes.forEach((b) => candidates.push(b.top - h - 7, b.bottom + 7));
      for (const p of projected.values())
        candidates.push(p.y - p.radius - h - 6, p.y + p.radius + 6);
      let best = Infinity;
      for (const offset of [0, -14, 14])
        for (const candidate of candidates) {
          const left = THREE.MathUtils.clamp(
              desiredX + offset,
              13,
              width - w - 13,
            ),
            top = THREE.MathUtils.clamp(candidate, 13, height - h - 13);
          const score =
            conflicts(left, top) * 1e6 +
            Math.abs(left - desiredX) * 1.5 +
            Math.abs(top - desiredY);
          if (score < best) {
            best = score;
            x = left;
            y = top;
          }
        }
    }
    const box = { left: x, top: y, right: x + w, bottom: y + h };
    boxes.push(box);
    text.style.left = `${x}px`;
    text.style.top = `${y}px`;
    const alpha =
      node.userData.tier === "front"
        ? 1
        : node.userData.tier === "back"
          ? 0.85
          : 0.94;
    text.style.opacity = String(alpha);
    const endX = THREE.MathUtils.clamp(anchor.x, x, x + w),
      endY = THREE.MathUtils.clamp(anchor.y, y, y + h);
    const deltaX = endX - anchor.x,
      deltaY = endY - anchor.y,
      length = Math.hypot(deltaX, deltaY);
    // A short break around the node keeps the leader clear of its machined core.
    const gap = screenRadius + 3;
    leader.style.left = `${anchor.x}px`;
    leader.style.top = `${anchor.y}px`;
    leader.style.width = `${Math.max(0, length - gap)}px`;
    leader.style.transform = `rotate(${Math.atan2(deltaY, deltaX)}rad) translateX(${gap}px)`;
    leader.style.opacity = String(alpha * 0.34);
  }
  viewer.labelBounds = boxes;
}
