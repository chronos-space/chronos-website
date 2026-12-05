import * as THREE from "three";

// All exhibits are modeled from real mesh geometry and rendered live in WebGL.
export class Scene3D {
  constructor(element, kind) {
    this.element = element;
    this.kind = kind;
    this.alive = true;
    this.angle = { x: 0.06, y: -0.55 };
    this.zoom = 1;
    this.scene = new THREE.Scene();
    this.camera = new THREE.PerspectiveCamera(32, 1, 0.1, 100);
    this.renderer = new THREE.WebGLRenderer({
      antialias: true,
      alpha: true,
      powerPreference: "high-performance",
    });
    this.renderer.setPixelRatio(Math.min(devicePixelRatio, 1.75));
    this.renderer.outputColorSpace = THREE.SRGBColorSpace;
    this.renderer.toneMapping = THREE.ACESFilmicToneMapping;
    this.renderer.toneMappingExposure = 1.15;
    this.renderer.shadowMap.enabled = true;
    this.renderer.shadowMap.type = THREE.PCFShadowMap;
    const canvas = this.renderer.domElement;
    canvas.setAttribute(
      "aria-label",
      "Interactive engineering concept. Drag to rotate, use arrow keys to turn, plus or minus to zoom.",
    );
    canvas.tabIndex = 0;
    element.prepend(canvas);
    this.root = new THREE.Group();
    this.scene.add(this.root);
    this.lights();
    this.materials = {
      red: this.mat(0x9c3231, 0.42, 0.3),
      alloy: this.mat(0xd5d7d3, 0.78, 0.24),
      dark: this.mat(0x252c2e, 0.65, 0.3),
      black: this.mat(0x151b1e, 0.15, 0.5),
      brass: this.mat(0xbfa479, 0.8, 0.27),
      board: this.mat(0x284c49, 0.35, 0.48),
      light: this.mat(0xe8e7df, 0.24, 0.34),
      led: new THREE.MeshStandardMaterial({
        color: 0xb2e4c1,
        emissive: 0x6caf89,
        emissiveIntensity: 2,
      }),
    };
    if (kind === "hand") this.makeHand();
    else this.makeCircuit();
    this.addStage();
    this.bindInput();
    this.resizeObserver = new ResizeObserver(() => this.resize());
    this.resizeObserver.observe(element);
    // Pause while off screen. Without IntersectionObserver, keep running.
    this.onScreen = true;
    if ("IntersectionObserver" in window) {
      this.visibilityObserver = new IntersectionObserver((entries) => {
        this.onScreen = entries[0].isIntersecting;
      });
      this.visibilityObserver.observe(element);
    }
    this.reducedMotion = matchMedia("(prefers-reduced-motion: reduce)");
    this.timer = new THREE.Timer();
    this.resize();
    this.animate();
  }
  mat(color, metalness = 0.4, roughness = 0.4) {
    return new THREE.MeshStandardMaterial({ color, metalness, roughness });
  }
  mesh(geometry, material, parent = this.root, position = [0, 0, 0]) {
    const mesh = new THREE.Mesh(geometry, material);
    mesh.position.set(...position);
    mesh.castShadow = true;
    mesh.receiveShadow = true;
    parent.add(mesh);
    return mesh;
  }
  box(w, h, d, mat, parent = this.root, pos = [0, 0, 0]) {
    return this.mesh(new THREE.BoxGeometry(w, h, d), mat, parent, pos);
  }
  cylinder(
    top,
    bottom,
    h,
    mat,
    parent = this.root,
    pos = [0, 0, 0],
    segments = 48,
  ) {
    return this.mesh(
      new THREE.CylinderGeometry(top, bottom, h, segments),
      mat,
      parent,
      pos,
    );
  }
  tube(points, radius, mat, parent = this.root) {
    const curve = new THREE.CatmullRomCurve3(
      points.map((p) => new THREE.Vector3(...p)),
    );
    return this.mesh(
      new THREE.TubeGeometry(curve, 32, radius, 8, false),
      mat,
      parent,
    );
  }
  lights() {
    this.scene.add(new THREE.HemisphereLight(0xf8f6ef, 0x777c79, 2));
    const key = new THREE.DirectionalLight(0xfff4df, 4.5);
    key.position.set(-4, 9, 5);
    key.castShadow = true;
    key.shadow.mapSize.set(1024, 1024);
    Object.assign(key.shadow.camera, {
      left: -7,
      right: 7,
      top: 7,
      bottom: -7,
      near: 0.5,
      far: 30,
    });
    key.shadow.bias = -0.001;
    key.shadow.normalBias = 0.035;
    this.scene.add(key);
    const fill = new THREE.DirectionalLight(0xc5d8e3, 2);
    fill.position.set(5, 4, -4);
    this.scene.add(fill);
    // A small studio environment gives metal actual reflected light sources.
    const studio = new THREE.Scene();
    studio.background = new THREE.Color(0x969c9d);
    const panelMat = new THREE.MeshBasicMaterial({
      color: 0xffffff,
      side: THREE.DoubleSide,
    });
    const panels = [];
    for (const [x, y, z, sx, sy] of [
      [-4, 3, 0, 3, 8],
      [4, 4, 1, 2, 7],
      [0, 7, 0, 8, 4],
    ]) {
      const panel = new THREE.Mesh(new THREE.PlaneGeometry(sx, sy), panelMat);
      panel.position.set(x, y, z);
      panel.lookAt(0, 0, 0);
      studio.add(panel);
      panels.push(panel);
    }
    const pmrem = new THREE.PMREMGenerator(this.renderer);
    this.environment = pmrem.fromScene(studio, 0.08);
    this.scene.environment = this.environment.texture;
    pmrem.dispose();
    panels.forEach((p) => p.geometry.dispose());
    panelMat.dispose();
  }
  addLabel(text, parent, pos, w, h) {
    const canvas = document.createElement("canvas");
    canvas.width = 512;
    canvas.height = 128;
    const ctx = canvas.getContext("2d");
    ctx.fillStyle = "#e9e9e1";
    ctx.font = "600 64px monospace";
    ctx.textAlign = "center";
    ctx.textBaseline = "middle";
    ctx.fillText(text, 256, 64);
    const texture = new THREE.CanvasTexture(canvas);
    texture.colorSpace = THREE.SRGBColorSpace;
    const material = new THREE.MeshBasicMaterial({
      map: texture,
      transparent: true,
      depthWrite: false,
    });
    return this.mesh(new THREE.PlaneGeometry(w, h), material, parent, pos);
  }
  makeCircuit() {
    const m = this.materials;
    this.board = new THREE.Group();
    this.root.add(this.board);
    this.board.rotation.set(0.12, 0, 0.08);
    this.box(5.6, 0.13, 3.8, m.board, this.board, [0, -0.15, 0]);
    this.box(5.65, 0.06, 3.85, m.dark, this.board, [0, -0.25, 0]);
    for (let i = 0; i < 24; i++) {
      const x = -2.5 + i * 0.215;
      const z = -1.45 + (i % 7) * 0.43;
      this.tube(
        [
          [x, -0.075, -1.8],
          [x, -0.075, z],
          [x + (i % 2 ? 0.18 : -0.18), -0.075, z],
        ],
        0.013,
        m.brass,
        this.board,
      );
      this.cylinder(
        0.035,
        0.035,
        0.015,
        m.brass,
        this.board,
        [x, -0.065, z],
        12,
      );
    }
    this.box(1.65, 0.09, 1.65, m.alloy, this.board, [0, 0, 0]);
    this.processor = new THREE.Group();
    this.processor.position.y = 0.12;
    this.board.add(this.processor);
    this.box(1.45, 0.18, 1.45, m.dark, this.processor);
    for (let i = 0; i < 11; i++)
      this.box(0.045, 0.32, 1.34, m.alloy, this.processor, [
        -0.6 + i * 0.12,
        0.23,
        0,
      ]);
    for (let side of [-1, 1])
      for (let i = 0; i < 14; i++)
        this.box(0.2, 0.035, 0.045, m.brass, this.board, [
          side * 0.91,
          -0.01,
          -0.67 + i * 0.1,
        ]);
    this.addLabel("CH / 01", this.board, [-1.7, 0.1, 0.4], 1, 0.24).rotation.x =
      -Math.PI / 2;
    for (let i = 0; i < 6; i++) {
      const x = -2.2 + i * 0.8;
      this.cylinder(0.15, 0.15, 0.43, m.dark, this.board, [x, 0.15, 1.3]);
      this.cylinder(0.13, 0.13, 0.025, m.alloy, this.board, [x, 0.38, 1.3]);
      this.box(0.42, 0.19, 0.32, m.black, this.board, [x, 0.04, -1.3]);
      for (let j = 0; j < 4; j++)
        this.box(0.035, 0.025, 0.43, m.brass, this.board, [
          x - 0.13 + j * 0.09,
          0,
          -1.3,
        ]);
    }
    for (let i = 0; i < 3; i++) {
      this.box(0.65, 0.33, 0.45, m.alloy, this.board, [
        -2.5,
        0.1,
        -0.8 + i * 0.6,
      ]);
      this.box(0.035, 0.12, 0.28, m.led, this.board, [
        2.5,
        0.04,
        -0.5 + i * 0.35,
      ]);
    }
    for (const x of [-2.5, 2.5])
      for (const z of [-1.6, 1.6]) {
        this.cylinder(0.14, 0.14, 0.04, m.brass, this.board, [x, -0.05, z]);
        this.cylinder(0.06, 0.06, 0.07, m.black, this.board, [x, -0.02, z]);
        this.cylinder(0.09, 0.09, 0.5, m.alloy, this.board, [x, -0.47, z]);
      }
  }
  makeHand() {
    const m = this.materials;
    this.hand = new THREE.Group();
    this.root.add(this.hand);
    this.box(1.48, 1.4, 0.36, m.dark, this.hand, [0, -0.35, 0]);
    this.box(1.3, 1.2, 0.08, m.alloy, this.hand, [0, -0.35, 0.23]);
    this.box(0.88, 0.65, 0.05, m.red, this.hand, [0, -0.3, 0.3]);
    this.cylinder(0.38, 0.38, 0.55, m.alloy, this.hand, [0, -1.3, 0]);
    this.cylinder(0.46, 0.46, 0.12, m.dark, this.hand, [0, -1.6, 0]);
    this.fingers = [];
    for (let i = 0; i < 4; i++) {
      const finger = new THREE.Group();
      finger.position.set(-0.53 + i * 0.35, 0.4, 0);
      this.hand.add(finger);
      this.fingers.push(finger);
      const length = [0.58, 0.73, 0.66, 0.5][i];
      let parent = finger;
      for (let j = 0; j < 3; j++) {
        const joint = new THREE.Group();
        if (j) joint.position.y = length;
        parent.add(joint);
        const bearing = this.cylinder(
          0.13,
          0.13,
          0.29,
          m.alloy,
          joint,
          [0, 0, 0],
        );
        bearing.rotation.x = Math.PI / 2;
        this.box(0.24, length * 0.8, 0.24, j === 2 ? m.dark : m.red, joint, [
          0,
          length * 0.5,
          0,
        ]);
        this.box(0.12, length * 0.6, 0.025, m.alloy, joint, [
          0,
          length * 0.5,
          0.14,
        ]);
        joint.rotation.x = j === 0 ? -0.08 : i === 0 ? 0.25 : 0.1;
        parent = joint;
      }
    }
    const thumb = new THREE.Group();
    thumb.position.set(-0.7, -0.5, 0);
    thumb.rotation.z = 0.85;
    this.hand.add(thumb);
    this.box(0.3, 0.65, 0.28, m.red, thumb, [0, 0.32, 0]);
    this.box(0.26, 0.55, 0.25, m.dark, thumb, [0, 0.87, 0.08]);
    for (const x of [-0.51, -0.17, 0.17, 0.51])
      this.tube(
        [
          [x, -0.8, 0.29],
          [x, -0.35, 0.36],
          [x, 0.3, 0.24],
        ],
        0.025,
        m.brass,
        this.hand,
      );
    this.hand.rotation.set(-0.1, 0, -0.12);
  }
  addStage() {
    const y = -1.65;
    const floor = new THREE.Mesh(
      new THREE.PlaneGeometry(200, 200),
      new THREE.ShadowMaterial({ color: 0x323735, opacity: 0.16 }),
    );
    floor.rotation.x = -Math.PI / 2;
    floor.position.y = y;
    floor.receiveShadow = true;
    this.scene.add(floor);
  }
  bindInput() {
    const canvas = this.renderer.domElement;
    this.down = (e) => {
      this.dragging = true;
      this.pointer = { x: e.clientX, y: e.clientY };
      canvas.setPointerCapture(e.pointerId);
    };
    this.move = (e) => {
      if (!this.dragging) return;
      this.angle.y += (e.clientX - this.pointer.x) * 0.008;
      this.angle.x = THREE.MathUtils.clamp(
        this.angle.x + (e.clientY - this.pointer.y) * 0.005,
        -0.5,
        0.7,
      );
      this.pointer = { x: e.clientX, y: e.clientY };
    };
    this.up = () => {
      this.dragging = false;
    };
    this.wheel = (e) => {
      if (!canvas.matches(":focus")) return;
      e.preventDefault();
      this.zoom = THREE.MathUtils.clamp(
        this.zoom - e.deltaY * 0.0006,
        0.7,
        1.35,
      );
    };
    this.key = (e) => {
      if (
        [
          "ArrowLeft",
          "ArrowRight",
          "ArrowUp",
          "ArrowDown",
          "+",
          "-",
          "=",
        ].includes(e.key)
      )
        e.preventDefault();
      if (e.key === "ArrowLeft") this.angle.y -= 0.15;
      if (e.key === "ArrowRight") this.angle.y += 0.15;
      if (e.key === "ArrowUp") this.angle.x -= 0.1;
      if (e.key === "ArrowDown") this.angle.x += 0.1;
      if (e.key === "+" || e.key === "=")
        this.zoom = Math.min(1.35, this.zoom + 0.05);
      if (e.key === "-") this.zoom = Math.max(0.7, this.zoom - 0.05);
    };
    canvas.addEventListener("pointerdown", this.down);
    canvas.addEventListener("pointermove", this.move);
    canvas.addEventListener("pointerup", this.up);
    canvas.addEventListener("pointercancel", this.up);
    canvas.addEventListener("wheel", this.wheel, { passive: false });
    canvas.addEventListener("keydown", this.key);
  }
  resize() {
    const w = this.element.clientWidth,
      h = this.element.clientHeight;
    if (!w || !h) return;
    this.camera.aspect = w / h;
    this.camera.updateProjectionMatrix();
    this.renderer.setSize(w, h, false);
    const fit = Math.max(1, 0.95 / this.camera.aspect);
    if (this.kind === "hand") {
      this.camera.position.set(3 * fit, 2 * fit, 8 * fit);
      this.camera.lookAt(0, 0.25, 0);
    } else {
      // The circuit board: a step further back, so its corners stay inside
      // the frame while it turns.
      const d = 1.15 * fit;
      this.camera.position.set(5 * d, 7 * d, 7 * d);
      this.camera.lookAt(0, 0, 0);
    }
  }
  animate() {
    if (!this.alive) return;
    this.frame = requestAnimationFrame(() => this.animate());
    const t = this.timer.update().getElapsed();
    if (!this.onScreen || document.hidden) return;
    const motion = this.reducedMotion.matches ? 0 : 1;
    this.root.rotation.y +=
      (this.angle.y +
        Math.sin(t * 0.22) * 0.035 * motion -
        this.root.rotation.y) *
      0.065;
    this.root.rotation.x += (this.angle.x - this.root.rotation.x) * 0.065;
    this.root.scale.setScalar(this.zoom);
    if (this.kind === "hand")
      this.fingers.forEach((finger, i) => {
        finger.rotation.x = Math.sin(t * 0.55 + i * 0.25) * 0.12 * motion;
      });
    else this.processor.position.y = 0.12 + Math.sin(t * 0.5) * 0.035 * motion;
    this.renderer.render(this.scene, this.camera);
  }
  dispose() {
    this.alive = false;
    cancelAnimationFrame(this.frame);
    this.resizeObserver.disconnect();
    this.visibilityObserver?.disconnect();
    const canvas = this.renderer.domElement;
    for (const [name, fn] of [
      ["pointerdown", this.down],
      ["pointermove", this.move],
      ["pointerup", this.up],
      ["pointercancel", this.up],
      ["wheel", this.wheel],
      ["keydown", this.key],
    ])
      canvas.removeEventListener(name, fn);
    const geometries = new Set(),
      materials = new Set();
    this.scene.traverse((o) => {
      if (o.geometry) geometries.add(o.geometry);
      if (o.material)
        (Array.isArray(o.material) ? o.material : [o.material]).forEach((m) =>
          materials.add(m),
        );
    });
    geometries.forEach((g) => g.dispose());
    materials.forEach((m) => {
      m.map?.dispose();
      m.dispose();
    });
    this.environment.dispose();
    this.renderer.dispose();
    canvas.remove();
  }
}
