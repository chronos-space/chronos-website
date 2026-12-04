import * as THREE from "three";
import { createSoftwareScreen } from "./workspace-screen.js";

export const LEAD_PITCH = 0.004;
export const TRAVEL = 0.035;

function roundedRect(w, h, r) {
  const s = new THREE.Shape(),
    x = -w / 2,
    y = -h / 2;
  s.moveTo(x + r, y);
  s.lineTo(x + w - r, y);
  s.quadraticCurveTo(x + w, y, x + w, y + r);
  s.lineTo(x + w, y + h - r);
  s.quadraticCurveTo(x + w, y + h, x + w - r, y + h);
  s.lineTo(x + r, y + h);
  s.quadraticCurveTo(x, y + h, x, y + h - r);
  s.lineTo(x, y + r);
  s.quadraticCurveTo(x, y, x + r, y);
  return s;
}

export function buildWorkspace() {
  const root = new THREE.Group(),
    software = new THREE.Group(),
    mechanism = new THREE.Group();
  root.add(software, mechanism);
  software.name = "Independent software development display";
  mechanism.name = "Precision lead-screw positioning study";
  const cache = new Map();
  const m = {
    alloy: new THREE.MeshStandardMaterial({
      color: 0x9ca8af,
      metalness: 0.82,
      roughness: 0.36,
    }),
    steel: new THREE.MeshStandardMaterial({
      color: 0xc4cdd1,
      metalness: 0.9,
      roughness: 0.23,
    }),
    dark: new THREE.MeshStandardMaterial({
      color: 0x243b49,
      metalness: 0.65,
      roughness: 0.39,
    }),
    black: new THREE.MeshStandardMaterial({
      color: 0x141d24,
      metalness: 0.25,
      roughness: 0.62,
    }),
    red: new THREE.MeshStandardMaterial({
      color: 0x9c3231,
      metalness: 0.6,
      roughness: 0.39,
    }),
    brass: new THREE.MeshStandardMaterial({
      color: 0xb1a07c,
      metalness: 0.77,
      roughness: 0.35,
    }),
    socket: new THREE.MeshStandardMaterial({
      color: 0x10171b,
      metalness: 0.1,
      roughness: 0.7,
    }),
  };
  const cached = (key, make) => {
    if (!cache.has(key)) cache.set(key, make());
    return cache.get(key);
  };
  const add = (name, geometry, material, parent, position = [0, 0, 0]) => {
    const mesh = new THREE.Mesh(geometry, material);
    mesh.name = name;
    mesh.position.fromArray(position);
    parent.add(mesh);
    return mesh;
  };
  const solid = (name, size, position, material, parent, r = 0.001) =>
    add(
      name,
      cached("box" + size + "," + r, () => {
        const g = new THREE.ExtrudeGeometry(
          roundedRect(size[0], size[1], Math.min(r, size[0] / 3, size[1] / 3)),
          {
            depth: Math.max(0.0001, size[2] - 0.0004),
            bevelEnabled: true,
            bevelSize: 0.0002,
            bevelThickness: 0.0002,
            bevelSegments: 2,
            steps: 1,
            curveSegments: 5,
          },
        );
        g.translate(0, 0, -(size[2] - 0.0004) / 2);
        return g;
      }),
      material,
      parent,
      position,
    );
  const cyl = (
    name,
    radius,
    length,
    position,
    material,
    parent,
    axis = "y",
    segments = 24,
  ) => {
    const mesh = add(
      name,
      cached(
        `cyl${radius},${length},${segments}`,
        () => new THREE.CylinderGeometry(radius, radius, length, segments),
      ),
      material,
      parent,
      position,
    );
    if (axis === "x") mesh.rotation.z = -Math.PI / 2;
    if (axis === "z") mesh.rotation.x = Math.PI / 2;
    return mesh;
  };
  const plate = (name, w, d, t, holes, position, material, parent) => {
    const shape = roundedRect(w, d, 0.002);
    holes.forEach(([x, z, r]) => {
      const hole = new THREE.Path();
      hole.absellipse(x, -z, r, r, 0, Math.PI * 2, true);
      shape.holes.push(hole);
    });
    const g = new THREE.ExtrudeGeometry(shape, {
      depth: t - 0.0008,
      bevelEnabled: true,
      bevelSize: 0.00035,
      bevelThickness: 0.0004,
      bevelSegments: 2,
      curveSegments: 10,
    });
    g.rotateX(-Math.PI / 2);
    g.translate(0, -(t - 0.0008) / 2, 0);
    return add(name, g, material, parent, position);
  };
  const boreBlock = (
    name,
    depth,
    height,
    length,
    holes,
    position,
    material,
    parent,
  ) => {
    const key = "bore" + [depth, height, length, JSON.stringify(holes)];
    const geometry = cached(key, () => {
      const shape = roundedRect(depth, height, 0.002);
      holes.forEach(([z, y, r]) => {
        const hole = new THREE.Path();
        hole.absellipse(-z, y, r, r, 0, Math.PI * 2, true);
        shape.holes.push(hole);
      });
      const g = new THREE.ExtrudeGeometry(shape, {
        depth: length - 0.0004,
        bevelEnabled: true,
        bevelSize: 0.0002,
        bevelThickness: 0.0002,
        bevelSegments: 2,
        curveSegments: 12,
      });
      g.translate(0, 0, -(length - 0.0004) / 2);
      g.rotateY(Math.PI / 2);
      return g;
    });
    return add(name, geometry, material, parent, position);
  };
  const bolt = (name, position, parent, axis = "y", radius = 0.0018) => {
    const group = new THREE.Group();
    group.name = name;
    group.position.fromArray(position);
    if (axis === "x") group.rotation.z = -Math.PI / 2;
    if (axis === "z") group.rotation.x = Math.PI / 2;
    parent.add(group);
    cyl("Fastener washer", radius * 1.35, 0.0005, [0, 0, 0], m.alloy, group);
    cyl(
      "Socket-head fastener",
      radius,
      0.0017,
      [0, 0.0011, 0],
      m.steel,
      group,
      "y",
      16,
    );
    cyl(
      "Recessed hex socket",
      radius * 0.56,
      0.00008,
      [0, 0.00199, 0],
      m.socket,
      group,
      "y",
      6,
    );
    return group;
  };

  // The screen is an actual chamfered portable display with thickness and a rear hinge.
  solid(
    "Display machined back enclosure",
    [0.326, 0.211, 0.011],
    [0, 0, 0],
    m.dark,
    software,
    0.005,
  );
  solid(
    "Display front bezel",
    [0.319, 0.204, 0.003],
    [0, 0, 0.0065],
    m.black,
    software,
    0.004,
  );
  const screen = createSoftwareScreen();
  const screenGeometry = new THREE.ShapeGeometry(
    roundedRect(0.304, 0.19, 0.003),
    10,
  );
  const positions = screenGeometry.attributes.position,
    uv = screenGeometry.attributes.uv;
  for (let i = 0; i < positions.count; i++)
    uv.setXY(
      i,
      (positions.getX(i) + 0.152) / 0.304,
      (positions.getY(i) + 0.095) / 0.19,
    );
  const screenMesh = add(
    "Software editor and independent business app",
    screenGeometry,
    new THREE.MeshBasicMaterial({ map: screen.texture, toneMapped: false }),
    software,
    [0, 0.001, 0.0082],
  );
  cyl(
    "Power key",
    0.0019,
    0.0006,
    [0.142, -0.098, 0.0085],
    m.alloy,
    software,
    "z",
    16,
  );
  for (let i = 0; i < 8; i++)
    solid(
      "Rear cooling slot",
      [0.0012, 0.017, 0.0007],
      [0.159, -0.055 + i * 0.018, -0.0035],
      m.socket,
      software,
      0.00025,
    );
  cyl(
    "Rear kickstand hinge",
    0.004,
    0.095,
    [0, -0.078, -0.01],
    m.alloy,
    software,
    "x",
  );
  const stand = solid(
    "Folded rear support",
    [0.09, 0.065, 0.003],
    [0, -0.059, -0.026],
    m.dark,
    software,
    0.002,
  );
  stand.rotation.x = -0.35;
  for (const x of [-0.145, 0.145])
    for (const y of [-0.087, 0.087])
      bolt("Display frame fixing", [x, y, -0.0062], software, "z", 0.001);

  // A 310 x 94 mm base, two 8 mm rails, and a 4 mm-lead drive screw.
  const baseHoles = [];
  for (const x of [-0.125, 0.148])
    for (const z of [-0.037, 0.037]) baseHoles.push([x, z, 0.0021]);
  for (const x of [-0.076, 0.13])
    for (const z of [-0.04, 0.04]) baseHoles.push([x, z, 0.0017]);
  for (const z of [-0.018, 0.018]) baseHoles.push([-0.134, z, 0.0017]);
  plate(
    "Machined slotted mounting base",
    0.31,
    0.094,
    0.014,
    baseHoles,
    [-0.02, -0.029, 0],
    m.alloy,
    mechanism,
  );
  // Quiet extrusion channels and end faces are real geometry, not a background panel.
  for (const z of [-0.043, 0.043])
    solid(
      "Extrusion side channel",
      [0.29, 0.002, 0.001],
      [-0.02, -0.029, z],
      m.dark,
      mechanism,
      0.0003,
    );
  for (const x of [-0.096, 0.11]) {
    plate(
      "Guide support mounting foot",
      0.022,
      0.088,
      0.006,
      [
        [0, -0.04, 0.0017],
        [0, 0.04, 0.0017],
      ],
      [x, -0.019, 0],
      m.red,
      mechanism,
    );
    boreBlock(
      "Bored rail and screw end support",
      0.07,
      0.034,
      0.014,
      [
        [-0.026, 0, 0.0043],
        [0.026, 0, 0.0043],
        [0, 0, 0.0057],
      ],
      [x, 0, 0],
      m.red,
      mechanism,
    );
    const collarShape = new THREE.Shape();
    collarShape.absarc(0, 0, 0.0053, 0, Math.PI * 2, false);
    const collarBore = new THREE.Path();
    collarBore.absarc(0, 0, 0.00405, 0, Math.PI * 2, true);
    collarShape.holes.push(collarBore);
    const collarGeometry = cached("rail retaining collar", () => {
      const g = new THREE.ExtrudeGeometry(collarShape, {
        depth: 0.002,
        bevelEnabled: false,
        curveSegments: 16,
      });
      g.translate(0, 0, -0.001);
      g.rotateY(Math.PI / 2);
      return g;
    });
    for (const z of [-0.026, 0.026])
      add(
        "Bored guide end retaining collar",
        collarGeometry,
        m.dark,
        mechanism,
        [x + (x < 0 ? -0.008 : 0.008), 0, z],
      );
    for (const z of [-0.04, 0.04])
      bolt("Guide support base fixing", [x, -0.0158, z], mechanism);
    // Annular bearing faces on the screw axis; the shaft passes through the bore.
    const bearing = new THREE.Shape();
    bearing.absarc(0, 0, 0.0055, 0, Math.PI * 2, false);
    const hole = new THREE.Path();
    hole.absarc(0, 0, 0.0032, 0, Math.PI * 2, true);
    bearing.holes.push(hole);
    const bg = new THREE.ExtrudeGeometry(bearing, {
      depth: 0.001,
      bevelEnabled: false,
      curveSegments: 16,
    });
    bg.translate(0, 0, -0.0005);
    bg.rotateY(Math.PI / 2);
    add("Screw support bearing race", bg, m.steel, mechanism, [
      x + 0.0073,
      0,
      0,
    ]);
  }
  for (const z of [-0.026, 0.026])
    cyl(
      "Polished precision guide rail",
      0.004,
      0.224,
      [0.007, 0, z],
      m.steel,
      mechanism,
      "x",
      32,
    );
  const rotor = new THREE.Group();
  rotor.name = "Coupled motor shaft and lead screw";
  mechanism.add(rotor);
  cyl(
    "Lead screw minor-diameter shaft",
    0.00245,
    0.244,
    [0, 0, 0],
    m.steel,
    rotor,
    "x",
    24,
  );
  const turns = 0.232 / LEAD_PITCH,
    helixPoints = [];
  for (let i = 0; i <= Math.ceil(turns * 14); i++) {
    const t = i / Math.ceil(turns * 14),
      angle = t * turns * Math.PI * 2;
    helixPoints.push(
      new THREE.Vector3(
        -0.116 + t * 0.232,
        Math.cos(angle) * 0.0028,
        Math.sin(angle) * 0.0028,
      ),
    );
  }
  const helix = new THREE.CatmullRomCurve3(helixPoints);
  add(
    "Modeled continuous screw thread",
    new THREE.TubeGeometry(helix, helixPoints.length - 1, 0.00038, 5, false),
    m.steel,
    rotor,
  );
  const profile = [];
  for (let i = 0; i <= 24; i++)
    profile.push(
      new THREE.Vector2(
        i % 3 === 1 ? 0.0066 : 0.008,
        -0.009 + (i * 0.018) / 24,
      ),
    );
  const coupling = add(
    "Machined relief coupling",
    new THREE.LatheGeometry(profile, 28),
    m.alloy,
    rotor,
    [-0.115, 0, 0],
  );
  coupling.rotation.z = -Math.PI / 2;
  for (const x of [-0.12, -0.11])
    bolt("Coupling radial set screw", [x, 0, 0.008], rotor, "z", 0.001);
  cyl("Motor output shaft", 0.0025, 0.025, [-0.132, 0, 0], m.steel, rotor, "x");

  // Stationary square stepper housing and actual registration/mounting geometry.
  solid(
    "Stepper motor body",
    [0.038, 0.038, 0.038],
    [-0.15, 0, 0],
    m.black,
    mechanism,
    0.002,
  );
  for (const x of [-0.171, -0.129])
    solid(
      "Motor end plate",
      [0.0035, 0.042, 0.042],
      [x, 0, 0],
      m.alloy,
      mechanism,
      0.002,
    );
  boreBlock(
    "Motor L-bracket front plate",
    0.048,
    0.044,
    0.003,
    [
      [0, 0, 0.011],
      [-0.0155, -0.0155, 0.0017],
      [0.0155, -0.0155, 0.0017],
      [-0.0155, 0.0155, 0.0017],
      [0.0155, 0.0155, 0.0017],
    ],
    [-0.126, 0, 0],
    m.dark,
    mechanism,
  );
  plate(
    "Motor bracket foot",
    0.034,
    0.048,
    0.003,
    [
      [-0.009, -0.018, 0.0017],
      [-0.009, 0.018, 0.0017],
    ],
    [-0.145, -0.0205, 0],
    m.dark,
    mechanism,
  );
  for (const y of [-0.0155, 0.0155])
    for (const z of [-0.0155, 0.0155])
      bolt(
        "Motor face mounting screw",
        [-0.1235, y, z],
        mechanism,
        "x",
        0.0015,
      );
  for (const z of [-0.018, 0.018])
    bolt(
      "Motor bracket base fixing",
      [-0.154, -0.0189, z],
      mechanism,
      "y",
      0.0015,
    );
  for (let i = 0; i < 3; i++)
    solid(
      "Motor housing heat relief band",
      [0.001, 0.0384, 0.0384],
      [-0.16 + i * 0.009, 0, 0],
      m.dark,
      mechanism,
      0.001,
    );

  const carriage = new THREE.Group();
  carriage.name = "Constrained linear carriage";
  mechanism.add(carriage);
  for (const x of [-0.018, 0.018])
    for (const z of [-0.026, 0.026]) {
      boreBlock(
        "Linear bearing carriage block",
        0.018,
        0.016,
        0.027,
        [[0, 0, 0.00425]],
        [x, 0, z],
        m.dark,
        carriage,
      );
      for (const end of [-1, 1])
        boreBlock(
          "Bearing dust seal",
          0.011,
          0.011,
          0.001,
          [[0, 0, 0.00415]],
          [x + end * 0.014, 0, z],
          m.black,
          carriage,
        );
    }
  const nut = new THREE.Shape();
  for (let i = 0; i < 6; i++) {
    const a = (Math.PI * 2 * i) / 6,
      x = Math.cos(a) * 0.007,
      y = Math.sin(a) * 0.007;
    if (i) nut.lineTo(x, y);
    else nut.moveTo(x, y);
  }
  nut.closePath();
  const nh = new THREE.Path();
  nh.absarc(0, 0, 0.0033, 0, Math.PI * 2, true);
  nut.holes.push(nh);
  const ng = new THREE.ExtrudeGeometry(nut, {
    depth: 0.018,
    bevelEnabled: true,
    bevelSize: 0.0003,
    bevelThickness: 0.0003,
    bevelSegments: 1,
  });
  ng.translate(0, 0, -0.009);
  ng.rotateY(Math.PI / 2);
  add("Traveling lead nut with through bore", ng, m.brass, carriage);
  for (const z of [-0.008, 0.008])
    solid(
      "Nut-to-carriage mounting tab",
      [0.014, 0.006, 0.004],
      [0, 0.005, z],
      m.alloy,
      carriage,
      0.0007,
    );
  plate(
    "Machined moving tooling plate",
    0.066,
    0.078,
    0.009,
    [
      [-0.022, -0.032, 0.0017],
      [0.022, -0.032, 0.0017],
      [-0.022, 0.032, 0.0017],
      [0.022, 0.032, 0.0017],
      [-0.012, 0, 0.002],
      [0.012, 0, 0.002],
    ],
    [0, 0.0125, 0],
    m.alloy,
    carriage,
  );
  for (const x of [-0.022, 0.022])
    for (const z of [-0.032, 0.032])
      bolt(
        "Carriage bearing block fixing",
        [x, 0.0174, z],
        carriage,
        "y",
        0.0016,
      );
  for (const z of [-0.037, 0.037])
    solid(
      "Carriage red edge insert",
      [0.052, 0.002, 0.0018],
      [0, 0.011, z],
      m.red,
      carriage,
      0.0003,
    );

  root.updateMatrixWorld(true);
  return {
    root,
    software,
    mechanism,
    carriage,
    rotor,
    screen,
    screenMesh,
    recompose(compact) {
      software.position.set(
        compact ? 0 : -0.044,
        compact ? 0.1 : 0.092,
        compact ? -0.025 : -0.085,
      );
      software.rotation.set(-0.13, -0.1, 0.012);
      software.scale.setScalar(compact ? 0.94 : 1);
      mechanism.position.set(
        compact ? 0.012 : 0.042,
        compact ? -0.06 : -0.014,
        compact ? 0.055 : 0.06,
      );
      mechanism.rotation.set(0.18, -0.08, 0);
      mechanism.scale.setScalar(compact ? 1 : 1.08);
      root.updateMatrixWorld(true);
    },
    animate(seconds, still) {
      const x = still ? 0 : TRAVEL * Math.sin((seconds * Math.PI * 2) / 24);
      carriage.position.x = x;
      rotor.rotation.x = (-x / LEAD_PITCH) * Math.PI * 2;
      screen.update(!still && Math.floor(seconds / 2) % 2 === 0);
      return x;
    },
  };
}
