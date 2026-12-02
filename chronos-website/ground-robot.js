import * as THREE from "./assets/vendor/three/three.module.min.js";

const clamp = THREE.MathUtils.clamp;
export const easeAssembly = (progress, start, end) => {
  const t = clamp((progress - start) / (end - start), 0, 1);
  return t * t * t * (t * (t * 6 - 15) + 10);
};

// Dimensions use a consistent model unit (~40 mm). The chassis, motor shafts,
// wheel hubs, board standoffs and connectors share these same mount coordinates.
export const MOUNTS = Object.freeze({
  chassisY: 1.23,
  axleY: 0.88,
  motorX: 1.62,
  wheelX: 2.65,
  axleZ: 1.85,
  controller: [-1.06, 1.65, -1.26],
  driver: [1.08, 1.65, -0.87],
  battery: [0, 1.46, 1.02],
  sensor: [0, 1.96, -2.94],
});

export class GroundRobot {
  constructor() {
    this.root = new THREE.Group();
    this.parts = [];
    this.geometries = new Map();
    this.materials = {
      alloy: this.material(0xc1c8cd, 0.82, 0.3),
      edge: this.material(0x667782, 0.72, 0.36),
      rubber: this.material(0x191d20, 0, 0.91),
      rim: this.material(0xc8cfd1, 0.78, 0.24),
      dark: this.material(0x26323a, 0.42, 0.5),
      black: this.material(0x151b20, 0.1, 0.54),
      motor: this.material(0xb9b7ab, 0.84, 0.31),
      brass: this.material(0xbd9e60, 0.8, 0.32),
      board: this.material(0x205b4c, 0.12, 0.64),
      blue: this.material(0x285e88, 0.15, 0.55),
      red: this.material(0x9c3231, 0.2, 0.45),
      terminal: this.material(0x2e7956, 0.08, 0.64),
      redWire: this.material(0xb74638, 0.02, 0.7),
      blackWire: this.material(0x232a2c, 0, 0.78),
      yellowWire: this.material(0xcda948, 0, 0.65),
      blueWire: this.material(0x3c82a2, 0, 0.7),
      led: new THREE.MeshStandardMaterial({
        color: 0x93c8a0,
        emissive: 0x39734b,
        emissiveIntensity: 0.8,
        roughness: 0.45,
      }),
    };
    this.buildChassis();
    for (const side of [-1, 1])
      for (const z of [-MOUNTS.axleZ, MOUNTS.axleZ]) {
        this.buildBracket(side, z);
        this.buildMotor(side, z);
        this.buildWheel(side, z);
      }
    this.buildBattery();
    this.buildController();
    this.buildDriver();
    this.buildSensor();
    this.buildHarness();
    for (const part of this.parts) {
      // Bounds are computed once per assembly group, not per mesh every frame.
      part.group.updateMatrixWorld(true);
      part.localBounds = new THREE.Box3().setFromObject(part.group);
    }
    this.batchPartMeshes();
    this.apply(0);
  }
  material(color, metalness, roughness) {
    return new THREE.MeshStandardMaterial({ color, metalness, roughness });
  }
  geometry(key, create) {
    if (!this.geometries.has(key)) this.geometries.set(key, create());
    return this.geometries.get(key);
  }
  mesh(geo, material, parent, pos = [0, 0, 0]) {
    const mesh = new THREE.Mesh(geo, material);
    mesh.position.set(...pos);
    mesh.castShadow = true;
    mesh.receiveShadow = true;
    parent.add(mesh);
    return mesh;
  }
  box(w, h, d, material, parent, pos) {
    return this.mesh(
      this.geometry(`box:${w}:${h}:${d}`, () => new THREE.BoxGeometry(w, h, d)),
      material,
      parent,
      pos,
    );
  }
  cylinder(radius, height, material, parent, pos, segments = 24) {
    return this.mesh(
      this.geometry(
        `cylinder:${radius}:${height}:${segments}`,
        () => new THREE.CylinderGeometry(radius, radius, height, segments),
      ),
      material,
      parent,
      pos,
    );
  }
  ring(radius, tube, material, parent, pos) {
    return this.mesh(
      this.geometry(
        `ring:${radius}:${tube}`,
        () => new THREE.TorusGeometry(radius, tube, 8, 40),
      ),
      material,
      parent,
      pos,
    );
  }
  screw(parent, pos, axis = "y", radius = 0.055) {
    const head = this.cylinder(
      radius,
      0.045,
      this.materials.dark,
      parent,
      pos,
      6,
    );
    if (axis === "x") head.rotation.z = Math.PI / 2;
    if (axis === "z") head.rotation.x = Math.PI / 2;
    return head;
  }
  part(
    key,
    name,
    description,
    position,
    offset,
    interval,
    rotation = [0, 0, 0],
  ) {
    const group = new THREE.Group();
    this.root.add(group);
    const part = {
      key,
      name,
      description,
      group,
      start: interval[0],
      end: interval[1],
      position: new THREE.Vector3(...position),
      exploded: new THREE.Vector3(...position).add(
        new THREE.Vector3(...offset),
      ),
      orientation: new THREE.Quaternion(),
      explodedOrientation: new THREE.Quaternion().setFromEuler(
        new THREE.Euler(...rotation),
      ),
    };
    group.userData.part = part;
    this.parts.push(part);
    return part;
  }
  plate(w, d, thickness, parent, material, holes = []) {
    const shape = new THREE.Shape(),
      r = 0.2;
    shape.moveTo(-w / 2 + r, -d / 2);
    shape.lineTo(w / 2 - r, -d / 2);
    shape.lineTo(w / 2, -d / 2 + r);
    shape.lineTo(w / 2, d / 2 - r);
    shape.lineTo(w / 2 - r, d / 2);
    shape.lineTo(-w / 2 + r, d / 2);
    shape.lineTo(-w / 2, d / 2 - r);
    shape.lineTo(-w / 2, -d / 2 + r);
    shape.closePath();
    for (const [x, z, radius] of holes) {
      const hole = new THREE.Path();
      hole.absarc(x, -z, radius, 0, Math.PI * 2, true);
      shape.holes.push(hole);
    }
    const geo = new THREE.ExtrudeGeometry(shape, {
      depth: thickness,
      bevelEnabled: true,
      bevelSegments: 1,
      bevelSize: 0.018,
      bevelThickness: 0.012,
      curveSegments: 12,
    });
    geo.translate(0, 0, -thickness / 2);
    geo.rotateX(-Math.PI / 2);
    this.mesh(geo, material, parent);
  }
  buildChassis() {
    const m = this.materials;
    const p = this.part(
      "chassis",
      "Aluminium chassis",
      "The rigid frame carries the drivetrain and provides mounting points for the electronics.",
      [0, MOUNTS.chassisY, 0],
      [0, 0.48, 0],
      [0, 0.15],
      [0.06, 0, -0.04],
    );
    const holes = [];
    for (const x of [-1.95, 1.95])
      for (const z of [-2.35, -1.85, 0, 1.85, 2.35]) holes.push([x, z, 0.065]);
    for (const x of [-0.75, 0.75])
      for (const z of [-1.9, -0.6, 0.65, 1.8]) holes.push([x, z, 0.09]);
    this.plate(4.4, 5.6, 0.14, p.group, m.alloy, holes);
    for (const x of [-2.13, 2.13])
      this.box(0.1, 0.23, 4.9, m.edge, p.group, [x, -0.07, 0]);
    for (const z of [-2.45, 2.45])
      this.box(3.9, 0.15, 0.09, m.edge, p.group, [0, -0.1, z]);
    // Small bumpers protect the PCB and front sensor without hiding the mechanics.
    this.box(2.7, 0.17, 0.19, m.dark, p.group, [0, 0.05, 2.78]);
    for (const x of [-1.75, 1.75]) this.screw(p.group, [x, 0.11, 2.4]);
  }
  buildBracket(side, z) {
    const m = this.materials;
    const p = this.part(
      `bracket-${side}-${z}`,
      "Motor mounting bracket",
      "An L-shaped metal bracket bolts the gearmotor to the chassis and keeps the wheel axle aligned.",
      [side * MOUNTS.motorX, 1.0, z],
      [side * 1.65, 0.7, Math.sign(z) * 0.5],
      [0.01, 0.15],
      [0.08, 0, side * 0.25],
    );
    this.box(0.85, 0.09, 0.88, m.alloy, p.group, [0, 0.115, 0]);
    const bracket = this.geometry("bored-motor-bracket", () => {
      const shape = new THREE.Shape();
      shape.moveTo(-0.44, -0.28);
      shape.lineTo(0.44, -0.28);
      shape.lineTo(0.44, 0.28);
      shape.lineTo(-0.44, 0.28);
      shape.closePath();
      const bore = new THREE.Path();
      bore.absarc(0, 0, 0.252, 0, Math.PI * 2, true);
      shape.holes.push(bore);
      const geometry = new THREE.ExtrudeGeometry(shape, {
        depth: 0.085,
        bevelEnabled: false,
        curveSegments: 24,
      });
      geometry.translate(0, 0, -0.0425);
      geometry.rotateY(Math.PI / 2);
      return geometry;
    });
    this.mesh(bracket, m.alloy, p.group, [-side * 0.36, -0.12, 0]);
    for (const dz of [-0.28, 0.28]) {
      this.cylinder(0.033, 0.18, m.dark, p.group, [side * 0.1, 0.23, dz], 12);
      this.screw(p.group, [side * 0.1, 0.33, dz]);
      this.screw(p.group, [-side * 0.42, -0.15, dz], "x");
    }
  }
  buildMotor(side, z) {
    const m = this.materials;
    const p = this.part(
      `motor-${side}-${z}`,
      "DC gearmotor",
      "A small brushed DC motor and reduction gearbox deliver torque to one wheel. Four motors drive the platform.",
      [side * MOUNTS.motorX, MOUNTS.axleY, z],
      [side * 2.35, 0.45, Math.sign(z) * 0.85],
      [0.15, 0.35],
      [side * 0.1, 0.15, side * -0.3],
    );
    const can = this.cylinder(0.245, 0.74, m.motor, p.group, [
      -side * 0.22,
      0,
      0,
    ]);
    can.rotation.z = Math.PI / 2;
    this.box(0.42, 0.53, 0.58, m.edge, p.group, [side * 0.3, 0, 0]);
    const cap = this.cylinder(0.24, 0.08, m.black, p.group, [
      -side * 0.62,
      0,
      0,
    ]);
    cap.rotation.z = Math.PI / 2;
    const collar = this.cylinder(0.18, 0.07, m.alloy, p.group, [
      side * 0.53,
      0,
      0,
    ]);
    collar.rotation.z = Math.PI / 2;
    const shaft = this.cylinder(0.075, 0.56, m.brass, p.group, [
      side * 0.8,
      0,
      0,
    ]);
    shaft.rotation.z = Math.PI / 2;
    for (const dz of [-0.13, 0.13])
      this.box(0.04, 0.08, 0.035, m.brass, p.group, [-side * 0.66, 0.08, dz]);
    for (const yy of [-0.17, 0.17])
      for (const zz of [-0.18, 0.18])
        this.screw(p.group, [side * 0.54, yy, zz], "x", 0.036);
    for (const zz of [-0.13, 0, 0.13])
      this.box(0.3, 0.012, 0.028, m.dark, p.group, [-side * 0.22, 0.247, zz]);
  }
  buildWheel(side, z) {
    const m = this.materials;
    const p = this.part(
      `wheel-${side}-${z}`,
      "Rubber wheel",
      "A treaded rubber tire grips the floor. Its machined hub fits directly onto the gearmotor shaft.",
      [side * MOUNTS.wheelX, MOUNTS.axleY, z],
      [side * 2.75, 0.05, Math.sign(z) * 1.05],
      [0.35, 0.55],
      [side * 0.3, 0, side * 0.2],
    );
    // The wheel axis is X. The continuous torus has an actual open centre;
    // tread blocks, spokes and axle hub are individual 3D geometry.
    const tire = this.ring(0.625, 0.195, m.rubber, p.group, [0, 0, 0]);
    tire.rotation.y = Math.PI / 2;
    for (let i = 0; i < 36; i++) {
      const a = (i * Math.PI) / 18;
      for (const lane of [-1, 1]) {
        const tread = this.box(0.23, 0.075, 0.11, m.rubber, p.group, [
          lane * 0.13,
          Math.sin(a) * 0.803,
          Math.cos(a) * 0.803,
        ]);
        tread.rotation.x = -a;
        tread.rotation.y = lane * 0.12;
      }
    }
    for (const face of [-1, 1]) {
      const rim = this.ring(0.45, 0.044, m.rim, p.group, [face * 0.16, 0, 0]);
      rim.rotation.y = Math.PI / 2;
      const hub = this.cylinder(0.155, 0.09, m.dark, p.group, [
        face * 0.2,
        0,
        0,
      ]);
      hub.rotation.z = Math.PI / 2;
      for (let i = 0; i < 6; i++) {
        const a = (i * Math.PI) / 3;
        const spoke = this.box(0.065, 0.1, 0.38, m.rim, p.group, [
          face * 0.16,
          Math.sin(a) * 0.29,
          Math.cos(a) * 0.29,
        ]);
        spoke.rotation.x = -a;
        this.screw(
          p.group,
          [face * 0.23, Math.sin(a) * 0.11, Math.cos(a) * 0.11],
          "x",
          0.023,
        );
      }
    }
    const axleHub = this.cylinder(0.13, 0.4, m.brass, p.group);
    axleHub.rotation.z = Math.PI / 2;
    this.screw(p.group, [side * 0.26, 0, 0], "x", 0.07);
  }
  board(parent, w, d, material) {
    this.box(w, 0.065, d, material, parent);
    for (const x of [-w / 2 + 0.12, w / 2 - 0.12])
      for (const z of [-d / 2 + 0.12, d / 2 - 0.12]) {
        this.cylinder(
          0.055,
          0.32,
          this.materials.brass,
          parent,
          [x, -0.19, z],
          12,
        );
        this.screw(parent, [x, 0.055, z], "y", 0.044);
      }
  }
  buildBattery() {
    const m = this.materials;
    const p = this.part(
      "battery",
      "Battery pack",
      "Two cylindrical cells sit in an insulated holder. The pack supplies electrical power to the driver and controller.",
      MOUNTS.battery,
      [0, 3.9, 1.0],
      [0.55, 0.72],
      [0.1, 0, -0.09],
    );
    this.box(1.94, 0.14, 2.48, m.black, p.group);
    for (const x of [-0.43, 0.43]) {
      const cell = this.cylinder(0.39, 2.12, m.dark, p.group, [x, 0.47, 0], 32);
      cell.rotation.x = Math.PI / 2;
      for (const z of [-1.09, 1.09]) {
        const cap = this.cylinder(0.3, 0.035, m.alloy, p.group, [x, 0.47, z]);
        cap.rotation.x = Math.PI / 2;
      }
    }
    for (const z of [-1.2, 1.2])
      this.box(1.94, 0.74, 0.12, m.black, p.group, [0, 0.36, z]);
    for (const x of [-0.94, 0.94])
      this.box(0.08, 0.4, 2.4, m.black, p.group, [x, 0.2, 0]);
    this.box(1.9, 0.045, 0.3, m.rubber, p.group, [0, 0.88, 0]);
    this.box(0.33, 0.19, 0.21, m.red, p.group, [0.79, 0.45, 1.26]);
    this.box(0.65, 0.015, 0.26, m.alloy, p.group, [0, 0.912, 0]);
    for (const x of [-0.82, 0.82]) this.screw(p.group, [x, 0.1, 1.0]);
    for (const x of [-0.82, 0.82])
      for (const z of [-1.0, 1.0])
        this.cylinder(0.08, 0.09, m.dark, p.group, [x, -0.115, z], 12);
  }
  buildController() {
    const m = this.materials;
    const p = this.part(
      "controller",
      "ESP32-style microcontroller",
      "Runs the student-written program, reads the distance sensor and sends commands to the motor driver.",
      MOUNTS.controller,
      [-1.25, 3.35, -0.5],
      [0.59, 0.75],
      [-0.12, -0.12, -0.12],
    );
    this.board(p.group, 1.3, 1.85, m.board);
    this.box(0.77, 0.16, 0.8, m.alloy, p.group, [0, 0.12, -0.21]);
    this.box(0.6, 0.055, 0.33, m.black, p.group, [0, 0.08, 0.61]);
    for (let i = 0; i < 5; i++)
      this.box(0.38 - i * 0.055, 0.014, 0.024, m.brass, p.group, [
        0,
        0.115,
        0.49 + i * 0.05,
      ]);
    for (const x of [-0.53, 0.53]) {
      this.box(0.15, 0.14, 1.48, m.black, p.group, [x, 0.11, 0]);
      for (let i = 0; i < 9; i++)
        this.box(0.036, 0.09, 0.036, m.brass, p.group, [
          x,
          0.22,
          -0.64 + i * 0.16,
        ]);
    }
    this.box(0.31, 0.16, 0.2, m.alloy, p.group, [0, 0.115, -0.96]);
    this.box(0.23, 0.08, 0.012, m.black, p.group, [0, 0.115, -1.066]);
    this.box(0.055, 0.04, 0.075, m.led, p.group, [0.35, 0.07, -0.65]);
    for (const x of [-0.25, 0.25])
      for (const z of [0.26, 0.37])
        this.box(0.07, 0.035, 0.045, m.dark, p.group, [x, 0.06, z]);
  }
  buildDriver() {
    const m = this.materials;
    const p = this.part(
      "driver",
      "Motor driver",
      "Switches battery power to the four motors, controlling their speed and direction from microcontroller signals.",
      MOUNTS.driver,
      [1.4, 2.9, -0.35],
      [0.62, 0.75],
      [0.12, 0.13, 0.15],
    );
    this.board(p.group, 1.35, 1.68, m.red);
    this.box(0.68, 0.18, 0.7, m.black, p.group, [0, 0.12, 0]);
    for (let i = 0; i < 6; i++)
      this.box(0.06, 0.3, 0.64, m.dark, p.group, [-0.29 + i * 0.115, 0.35, 0]);
    for (const z of [-0.67, 0.67]) {
      this.box(1.03, 0.26, 0.27, m.terminal, p.group, [0, 0.16, z]);
      for (let i = 0; i < 4; i++) {
        this.cylinder(
          0.054,
          0.02,
          m.alloy,
          p.group,
          [-0.37 + i * 0.245, 0.305, z],
          12,
        );
        this.box(0.09, 0.1, 0.015, m.black, p.group, [
          -0.37 + i * 0.245,
          0.14,
          z + Math.sign(z) * 0.14,
        ]);
      }
    }
    this.cylinder(0.12, 0.28, m.black, p.group, [0.49, 0.16, 0]);
    this.cylinder(0.1, 0.016, m.alloy, p.group, [0.49, 0.31, 0]);
  }
  buildSensor() {
    const m = this.materials;
    const p = this.part(
      "sensor",
      "Ultrasonic distance sensor",
      "Two ultrasonic transducers send and receive sound pulses to measure distance and detect obstacles ahead.",
      MOUNTS.sensor,
      [0, 1.55, -1.8],
      [0.75, 0.87],
      [0.2, 0, 0.08],
    );
    this.box(1.88, 0.72, 0.07, m.blue, p.group);
    for (const x of [-0.48, 0.48]) {
      const barrel = this.cylinder(
        0.255,
        0.36,
        m.alloy,
        p.group,
        [x, 0.025, -0.18],
        32,
      );
      barrel.rotation.x = Math.PI / 2;
      const grille = this.cylinder(
        0.208,
        0.016,
        m.dark,
        p.group,
        [x, 0.025, -0.37],
        32,
      );
      grille.rotation.x = Math.PI / 2;
      this.ring(0.22, 0.018, m.rim, p.group, [x, 0.025, -0.385]);
      for (let i = -3; i <= 3; i++)
        this.box(0.33, 0.008, 0.008, m.edge, p.group, [
          x,
          0.025 + i * 0.042,
          -0.385,
        ]);
    }
    this.box(0.55, 0.09, 0.55, m.alloy, p.group, [0, -0.64, 0.26]);
    this.box(0.55, 0.65, 0.08, m.alloy, p.group, [0, -0.3, 0.5]);
    this.box(0.55, 0.08, 0.5, m.alloy, p.group, [0, -0.15, 0.25]);
    for (const x of [-0.76, 0.76])
      this.screw(p.group, [x, 0.25, -0.065], "z", 0.04);
    for (const x of [-0.16, 0.16]) this.screw(p.group, [x, -0.58, 0.27]);
    this.box(0.48, 0.1, 0.16, m.black, p.group, [0, -0.22, 0.13]);
    for (let i = 0; i < 4; i++)
      this.box(0.035, 0.06, 0.28, m.brass, p.group, [
        -0.15 + i * 0.1,
        -0.22,
        0.25,
      ]);
  }
  buildHarness() {
    const m = this.materials;
    const p = this.part(
      "wiring",
      "Wiring & connectors",
      "Insulated motor leads, a battery harness and signal jumpers connect the boards and sensors. Connectors seat as the loom settles into its routed position.",
      [0, 0, 0],
      [0, 2.7, 0.8],
      [0.77, 0.9],
      [0, 0, 0],
    );
    this.cables = [];
    const wire = (points, material) => {
      const curve = new THREE.CatmullRomCurve3(
        points.map((v) => new THREE.Vector3(...v)),
      );
      const geometry = new THREE.TubeGeometry(curve, 20, 0.025, 6, false);
      this.mesh(geometry, material, p.group);
      for (const position of [points[0], points.at(-1)])
        this.box(0.085, 0.09, 0.13, m.black, p.group, position);
      this.cables.push({
        geometry,
        points: points.map((v) => new THREE.Vector3(...v)),
      });
    };
    for (const side of [-1, 1])
      for (const z of [-MOUNTS.axleZ, MOUNTS.axleZ])
        for (const lane of [-1, 1]) {
          const terminalX = 1.08 + side * 0.24 + lane * 0.05;
          wire(
            [
              [side * 0.96, 0.96, z + lane * 0.1],
              [side * 0.9, 1.4, z + lane * 0.1],
              [side * 1.75, 1.45, z * 0.65],
              [1.75, 1.5, -0.6],
              [terminalX, 1.79, -0.87 + Math.sign(z) * 0.81],
            ],
            lane === 1 ? m.redWire : m.blackWire,
          );
        }
    for (const lane of [-1, 1])
      wire(
        [
          [0.79 + lane * 0.07, 1.91, 2.28],
          [1.5, 1.65, 2.2],
          [1.85, 1.46, 1.1],
          [1.7, 1.6, -0.15],
          [1.08 + lane * 0.12, 1.79, -0.06],
        ],
        lane === 1 ? m.redWire : m.blackWire,
      );
    for (let i = 0; i < 3; i++)
      wire(
        [
          [-0.53, 1.87, -1.65 + i * 0.16],
          [-0.15, 1.62, -1.6 + i * 0.16],
          [0.2, 1.58, -1.4 + i * 0.16],
          [0.55, 1.89, -1.1 + i * 0.12],
        ],
        i === 0 ? m.yellowWire : i === 1 ? m.blueWire : m.blackWire,
      );
    for (let i = 0; i < 4; i++)
      wire(
        [
          [-0.15 + i * 0.1, 1.74, -2.55],
          [-0.15 + i * 0.1, 1.6, -2.35],
          [-0.7, 1.52, -2.15],
          [-1.59, 1.87, -1.7 + i * 0.16],
        ],
        i % 2 ? m.blueWire : m.yellowWire,
      );
    // Cable clips sit on the final route and move with the harness, not the floor.
    for (const z of [-0.2, 1.0])
      this.box(0.18, 0.1, 0.2, m.dark, p.group, [1.77, 1.48, z]);
  }
  batchPartMeshes() {
    // Preserve one movable/pickable group per component, but submit one draw
    // per material instead of a draw for every tread block, pin or fastener.
    const originals = new Set();
    for (const part of this.parts) {
      const groups = new Map();
      for (const mesh of [...part.group.children]) {
        if (!mesh.isMesh) continue;
        originals.add(mesh.geometry);
        if (!groups.has(mesh.material)) groups.set(mesh.material, []);
        groups.get(mesh.material).push(mesh);
      }
      for (const [material, meshes] of groups) {
        if (meshes.length < 2) continue;
        const sources = meshes.map((mesh) => {
          mesh.updateMatrix();
          const geometry = mesh.geometry.index
            ? mesh.geometry.toNonIndexed()
            : mesh.geometry.clone();
          geometry.applyMatrix4(mesh.matrix);
          return geometry;
        });
        const merged = new THREE.BufferGeometry();
        for (const attribute of ["position", "normal", "uv"]) {
          const size = attribute === "uv" ? 2 : 3;
          const array = new Float32Array(
            sources.reduce(
              (sum, geo) => sum + geo.getAttribute(attribute).array.length,
              0,
            ),
          );
          let offset = 0;
          for (const geometry of sources) {
            const values = geometry.getAttribute(attribute).array;
            array.set(values, offset);
            offset += values.length;
          }
          merged.setAttribute(
            attribute,
            new THREE.BufferAttribute(array, size),
          );
        }
        meshes.forEach((mesh) => part.group.remove(mesh));
        sources.forEach((geometry) => geometry.dispose());
        merged.computeBoundingSphere();
        this.mesh(merged, material, part.group);
      }
    }
    const retained = new Set();
    this.root.traverse((o) => {
      if (o.geometry) retained.add(o.geometry);
    });
    originals.forEach((geometry) => {
      if (!retained.has(geometry)) geometry.dispose();
    });
    this.geometries.clear();
  }
  apply(progress) {
    this.progress = clamp(progress, 0, 1);
    for (const part of this.parts) {
      const t = easeAssembly(this.progress, part.start, part.end);
      part.group.position.lerpVectors(part.exploded, part.position, t);
      part.group.quaternion.slerpQuaternions(
        part.explodedOrientation,
        part.orientation,
        t,
      );
      if (part.key.startsWith("wheel-")) {
        const spin = new THREE.Quaternion().setFromAxisAngle(
          new THREE.Vector3(1, 0, 0),
          (1 - t) * 0.7 * Math.sign(part.position.x),
        );
        part.group.quaternion.multiply(spin);
      }
    }
    this.root.updateMatrixWorld(true);
  }
  bounds() {
    const bounds = new THREE.Box3();
    for (const p of this.parts)
      bounds.union(p.localBounds.clone().applyMatrix4(p.group.matrixWorld));
    return bounds;
  }
  partFromObject(object) {
    for (let current = object; current; current = current.parent)
      if (current.userData.part) return current.userData.part;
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
