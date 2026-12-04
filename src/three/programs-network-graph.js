import * as THREE from "three";

// Potential fields of expertise, not a list of currently available courses.
// Four foreground instruments, four middle-ground disciplines, two distant hubs.
export const DISCIPLINES = [
  {
    id: "cs",
    name: "Computer science",
    cluster: "computing",
    tier: "front",
    p: [-1.3, 1.05, 0.95],
    mobile: [-0.85, 1.5, 0.8],
    label: [-26, -42],
    phone: true,
  },
  {
    id: "software",
    name: "Software engineering",
    cluster: "computing",
    tier: "middle",
    p: [-0.65, 1.65, -0.55],
    mobile: [-0.4, 1.95, -0.8],
  },
  {
    id: "security",
    name: "Cybersecurity",
    cluster: "computing",
    tier: "back",
    p: [-1.75, 0.36, -1.15],
    mobile: [-1, 0.65, -1.1],
    label: [48, -26],
    labelPhase: "computing",
  },
  {
    id: "networks",
    name: "Networks",
    cluster: "computing",
    tier: "back",
    p: [-1.32, -0.18, -1.4],
    mobile: [-0.9, -0.05, -1.3],
  },
  {
    id: "ai",
    name: "AI / Data",
    cluster: "computing",
    tier: "middle",
    p: [0.08, 0.74, -0.05],
    mobile: [0.62, 0.9, -0.1],
    label: [24, -34],
    phone: true,
  },
  {
    id: "electronics",
    name: "Electronics",
    cluster: "engineering",
    tier: "front",
    p: [-1.03, -0.74, 1.05],
    mobile: [-0.82, -0.58, 0.95],
    label: [-28, 36],
    phone: true,
  },
  {
    id: "mechanics",
    name: "Mechanical design",
    cluster: "engineering",
    tier: "front",
    p: [1.22, 0.1, 0.72],
    mobile: [0.95, -0.12, 0.6],
    label: [22, -42],
  },
  {
    id: "architecture",
    name: "Architecture / Design",
    cluster: "engineering",
    tier: "middle",
    p: [1.65, 1.02, -0.9],
    mobile: [1.05, 1.65, -1],
  },
  {
    id: "robotics",
    name: "Robotics",
    cluster: "engineering",
    tier: "middle",
    p: [0.15, -0.62, -0.48],
    mobile: [0.05, -1.08, -0.5],
    label: [-24, 32],
    labelPhase: "application",
  },
  {
    id: "product",
    name: "Product development",
    cluster: "application",
    tier: "front",
    p: [1.1, -1.32, 1.2],
    mobile: [0.65, -1.75, 0.85],
    label: [18, 40],
    phone: true,
  },
];
export const SUPPORTS = [
  {
    id: "algorithms",
    name: "Algorithms",
    p: [-1.6, 1.65, -1.3],
    mobile: [-0.9, 2, -1.2],
    links: ["cs", "software"],
  },
  {
    id: "data",
    name: "Data engineering",
    p: [0.22, 1.4, -1.25],
    mobile: [0.28, 1.65, -1.2],
    links: ["software", "ai"],
  },
  {
    id: "simulation",
    name: "Simulation",
    p: [1.78, -0.75, -1.1],
    mobile: [1, -0.9, -1],
    links: ["mechanics", "architecture"],
  },
  {
    id: "control",
    name: "Control systems",
    p: [-0.64, -1.52, -0.65],
    mobile: [-0.72, -1.7, -0.7],
    links: ["electronics", "robotics"],
  },
];
export const RELATIONSHIPS = [
  ["cs", "software"],
  ["cs", "security"],
  ["security", "networks"],
  ["networks", "ai"],
  ["software", "ai"],
  ["cs", "ai", "knowledge"],
  ["ai", "robotics", "specialization"],
  ["electronics", "robotics"],
  ["mechanics", "robotics"],
  ["architecture", "mechanics"],
  ["mechanics", "product"],
  ["robotics", "product", "application"],
  ["software", "product"],
];

export function buildInstruments(group) {
  const core = new THREE.IcosahedronGeometry(0.095, 1);
  const ring = new THREE.TorusGeometry(0.175, 0.012, 6, 48);
  const arc = new THREE.TorusGeometry(0.235, 0.008, 5, 40, Math.PI * 1.35);
  const collar = new THREE.CylinderGeometry(0.115, 0.115, 0.038, 24);
  const tick = new THREE.BoxGeometry(0.025, 0.052, 0.025);
  const bead = new THREE.SphereGeometry(0.027, 12, 8);
  const metal = new THREE.MeshStandardMaterial({
    color: 0xe3ecef,
    metalness: 0.72,
    roughness: 0.34,
  });
  const dark = new THREE.MeshStandardMaterial({
    color: 0x243b49,
    metalness: 0.7,
    roughness: 0.46,
  });
  const backMetal = new THREE.MeshStandardMaterial({
    color: 0x71787d,
    metalness: 0.5,
    roughness: 0.52,
  });
  const blue = new THREE.MeshStandardMaterial({
    color: 0x3c82a2,
    metalness: 0.45,
    roughness: 0.34,
    emissive: 0x243b49,
    emissiveIntensity: 0.09,
  });
  const midBlue = blue.clone();
  midBlue.roughness = 0.39;
  midBlue.emissiveIntensity = 0.05;
  const backBlue = blue.clone();
  backBlue.roughness = 0.46;
  backBlue.emissiveIntensity = 0.015;
  const red = new THREE.MeshStandardMaterial({
    color: 0x9c3231,
    metalness: 0.5,
    roughness: 0.37,
    emissive: 0x9c3231,
    emissiveIntensity: 0.04,
  });
  const nodes = DISCIPLINES.map((data, i) => {
    const node = new THREE.Group();
    node.name = data.name;
    node.userData = data;
    node.position.fromArray(data.p);
    const front = data.tier === "front",
      back = data.tier === "back",
      size = (front ? 1.25 : back ? 0.62 : 0.86) * 1.18;
    node.scale.setScalar(size);
    node.userData.size = size;
    node.userData.radius = 0.25 * size;
    const instrument = new THREE.Group();
    instrument.rotation.set(
      0.2 + (i % 3) * 0.16,
      (i % 2 ? 1 : -1) * 0.28,
      i * 0.23,
    );
    node.add(instrument);
    const body = new THREE.Mesh(collar, dark);
    body.rotation.x = Math.PI / 2;
    instrument.add(body);
    const center = new THREE.Mesh(
      core,
      data.id === "product" ? red : front ? blue : back ? backBlue : midBlue,
    );
    instrument.add(center);
    node.userData.core = center;
    const rim = new THREE.Mesh(ring, back ? backMetal : metal);
    instrument.add(rim);
    if (!back) {
      const orbit = new THREE.Mesh(arc, front ? metal : backMetal);
      orbit.rotation.set(0.75, 0.38, i * 0.4);
      instrument.add(orbit);
      for (const a of [0, Math.PI * 0.7, Math.PI * 1.4]) {
        const mark = new THREE.Mesh(tick, metal);
        mark.position.set(Math.sin(a) * 0.18, Math.cos(a) * 0.18, 0);
        mark.rotation.z = -a;
        instrument.add(mark);
      }
    }
    group.add(node);
    return node;
  });
  const secondary = SUPPORTS.map((data) => {
    const node = new THREE.Mesh(bead, backMetal);
    node.name = data.name;
    node.userData = data;
    node.position.fromArray(data.p);
    node.scale.setScalar(1.12);
    node.userData.radius = 0.035 * 1.12;
    group.add(node);
    return node;
  });
  return { nodes, secondary, bead, red };
}

export function buildConnections(group, nodes, secondary) {
  const lookup = new Map(
    [...nodes, ...secondary].map((node) => [node.userData.id, node]),
  );
  const main = new THREE.LineBasicMaterial({
    color: 0xabc4d0,
    transparent: true,
    opacity: 0.5,
  });
  const faint = new THREE.LineBasicMaterial({
    color: 0x3c82a2,
    transparent: true,
    opacity: 0.26,
  });
  const support = new THREE.LineBasicMaterial({
    color: 0x71787d,
    transparent: true,
    opacity: 0.2,
  });
  const specs = [
    ...RELATIONSHIPS,
    ...SUPPORTS.flatMap((data) =>
      data.links.map((id) => [data.id, id, "support"]),
    ),
  ];
  const connections = specs.map(([a, b, phase], i) => {
    const primary = phase && phase !== "support";
    const material = primary
      ? new THREE.LineBasicMaterial({
          color: 0xb7655f,
          transparent: true,
          opacity: 0.44,
        })
      : phase === "support"
        ? support
        : i % 3 === 0
          ? faint
          : main;
    const path = new THREE.CubicBezierCurve3(
      new THREE.Vector3(),
      new THREE.Vector3(),
      new THREE.Vector3(),
      new THREE.Vector3(),
    );
    const geometry = new THREE.BufferGeometry();
    geometry.setAttribute(
      "position",
      new THREE.BufferAttribute(new Float32Array(33 * 3), 3),
    );
    const line = new THREE.Line(geometry, material);
    line.name = `${a} to ${b}`;
    group.add(line);
    return {
      a: lookup.get(a),
      b: lookup.get(b),
      phase,
      path,
      line,
      bend: (i % 2 ? 1 : -1) * (0.24 + (i % 3) * 0.09),
    };
  });
  return connections;
}

export function recomposeGraph(nodes, secondary, connections, compact) {
  for (const node of [...nodes, ...secondary]) {
    node.position.fromArray(node.userData[compact ? "mobile" : "p"]);
    if (!compact) {
      node.position.x *= 1.4;
      node.position.y *= 0.94;
    }
  }
  for (const edge of connections) {
    edge.path.v0.copy(edge.a.position);
    edge.path.v3.copy(edge.b.position);
    const direction = edge.path.v3.clone().sub(edge.path.v0);
    // Leave the precision instruments at their perimeter, rather than crossing cores.
    const radius = (node) => node.userData.radius || 0.035;
    edge.path.v0.addScaledVector(direction.clone().normalize(), radius(edge.a));
    edge.path.v3.addScaledVector(
      direction.clone().normalize(),
      -radius(edge.b),
    );
    edge.path.v1.copy(edge.path.v0).lerp(edge.path.v3, 0.33);
    edge.path.v1.z += edge.bend;
    edge.path.v2.copy(edge.path.v0).lerp(edge.path.v3, 0.7);
    edge.path.v2.z -= edge.bend * 0.6;
    const points = edge.path.getPoints(32),
      position = edge.line.geometry.attributes.position;
    points.forEach((point, i) => position.setXYZ(i, point.x, point.y, point.z));
    position.needsUpdate = true;
    edge.line.geometry.computeBoundingSphere();
  }
}
