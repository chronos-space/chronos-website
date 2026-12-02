import * as THREE from "./assets/vendor/three/three.module.min.js";
import { GroundRobot, easeAssembly } from "./ground-robot.js";

export const ASSEMBLY_STAGES = [
  {
    start: 0,
    end: 0.15,
    title: "Chassis & mounts",
    text: "The frame and four metal brackets form a rigid foundation.",
  },
  {
    start: 0.15,
    end: 0.35,
    title: "Four gearmotors",
    text: "Each motor aligns with its bracket. Its shaft points out toward the wheel hub.",
  },
  {
    start: 0.35,
    end: 0.55,
    title: "Wheels & hubs",
    text: "Four treaded wheels slide onto the motor shafts, ready to transfer torque to the ground.",
  },
  {
    start: 0.55,
    end: 0.75,
    title: "Power & control",
    text: "The battery seats in its holder. The controller and driver fasten to insulated standoffs.",
  },
  {
    start: 0.75,
    end: 0.9,
    title: "Sensing & connections",
    text: "The distance sensor mounts at the front and the cable loom seats in its routed position.",
  },
  {
    start: 0.9,
    end: 1,
    title: "A complete system",
    text: "One student-built project connects mechanics, electronics and code. Keep scrolling to finish, then inspect the parts.",
  },
];

export const assemblySection = (program) => `
<section class="robot-assembly" aria-labelledby="assembly-title">
  <div class="assembly-sticky">
    <div class="assembly-story">
      <span class="assembly-kicker">PROGRAM 01 / EXPLORE YOUR FUTURE</span>
      <h2 id="assembly-title">From parts.<br> To <em>possibility.</em></h2>
      <p class="assembly-intro">Build a robot. Understand the whole system.</p>
      <dl class="assembly-meta"><div><dt>WHO IT'S FOR</dt><dd>${program.aud}</dd></div><div><dt>THE PROGRAM</dt><dd>${program.duration}</dd></div></dl>
      <ol class="assembly-steps" aria-label="Robot assembly stages">${ASSEMBLY_STAGES.map((stage, i) => `<li data-step="${i}"><span>${String(i + 1).padStart(2, "0")}</span><span>${stage.title}</span><i aria-hidden="true"></i></li>`).join("")}</ol>
      <p class="assembly-stage-description">${ASSEMBLY_STAGES[0].text}</p>
      <div class="assembly-meter"><div><span class="assembly-status">SCROLL TO ASSEMBLE</span><output class="assembly-percent" aria-label="Assembly progress">0%</output></div><div class="assembly-track" aria-hidden="true"><span></span></div></div>
      <p class="assembly-concept">Illustrative educational platform · not a kit specification.</p>
    </div>
    <div class="assembly-exhibit">
      <div class="assembly-exhibit-heading"><span>CH / 01 — MOBILE ROBOT</span><span>LIVE WEBGL <i></i></span></div>
      <div class="assembly-canvas" role="group" aria-label="Scroll-controlled ground robot assembly"></div>
      <div class="assembly-view-controls" aria-label="Robot viewing controls"><button type="button" data-view="out" aria-label="Zoom out" disabled>−</button><button type="button" data-view="reset" aria-label="Reset robot view" disabled>↺</button><button type="button" data-view="in" aria-label="Zoom in" disabled>+</button></div>
      <div class="assembly-inspector">
        <div class="assembly-inspector-top"><span class="assembly-mode">EXPLODED VIEW</span><label><span class="sr-only">Inspect a robot component</span><select class="assembly-part-select" disabled><option value="">Inspect a component</option><option value="chassis">Chassis</option><option value="motor">DC gearmotor</option><option value="wheel">Wheel & hub</option><option value="bracket">Motor bracket</option><option value="battery">Battery pack</option><option value="controller">Microcontroller</option><option value="driver">Motor driver</option><option value="sensor">Ultrasonic sensor</option><option value="wiring">Wiring & connectors</option></select></label></div>
        <div class="assembly-part-detail" aria-live="polite" aria-atomic="true"><strong>Every part has a purpose.</strong><p>Scroll down to assemble the robot. Scroll back to take it apart.</p></div>
        <p class="assembly-help">Assembly follows your scroll. Inspection unlocks when the build is complete.</p>
      </div>
      <div class="assembly-fallback" hidden><strong>The 3D viewer needs WebGL.</strong><p>Enable hardware acceleration or try a WebGL-capable browser. Program details continue below.</p></div>
    </div>
  </div>
</section>`;

export class GroundRobotAssembly {
  constructor(section, configuration = {}) {
    this.configuration = configuration;
    this.stages = configuration.stages || ASSEMBLY_STAGES;
    this.section = section;
    this.kind = configuration.kind || "ground-robot";
    this.alive = true;
    this.listeners = [];
    this.sticky = section.querySelector(".assembly-sticky");
    this.holder = section.querySelector(".assembly-canvas");
    this.inspector = section.querySelector(".assembly-part-detail");
    this.select = section.querySelector("select");
    this.stageText = section.querySelector(".assembly-stage-description");
    this.steps = [...section.querySelectorAll("[data-step]")];
    this.output = section.querySelector(".assembly-percent");
    this.mode = section.querySelector(".assembly-mode");
    this.status = section.querySelector(".assembly-status");
    this.help = section.querySelector(".assembly-help");
    this.controls = [...section.querySelectorAll("[data-view]")];
    this.meter = section.querySelector(".assembly-track span");
    this.progress = 0;
    this.view = { yaw: 0, pitch: 0, zoom: 1 };
    this.pointer = null;
    this.motion = matchMedia("(prefers-reduced-motion: reduce)");
    this.compact = matchMedia("(max-width: 760px)");
    try {
      this.setupRenderer();
    } catch (error) {
      this.renderer?.dispose();
      this.renderer?.domElement.remove();
      section.classList.add("assembly-unavailable");
      section.querySelector(".assembly-fallback").hidden = false;
      this.status.textContent = "3D UNAVAILABLE";
      this.setStage(0);
      return;
    }
    configuration.configureScene?.(this);
    if (configuration.loadModel) {
      this.abortController = new AbortController();
      this.status.textContent = "LOADING ORIGINAL MODEL";
      this.ready = configuration
        .loadModel({
          signal: this.abortController.signal,
          onProgress: (text) => {
            if (this.alive) this.status.textContent = text;
          },
        })
        .then(async (model) => {
          if (!this.alive) {
            model.dispose();
            return;
          }
          this.preparing = !!configuration.prepareFrame;
          this.attachModel(model);
          this.update();
          await configuration.prepareFrame?.(this);
          if (!this.alive) return;
          this.preparing = false;
          section.classList.remove("assembly-loading");
          this.invalidate();
        })
        .catch((error) => {
          if (!this.alive || error.name === "AbortError") return;
          section.classList.remove("assembly-loading");
          section.classList.add("assembly-unavailable");
          const fallback = section.querySelector(".assembly-fallback");
          fallback.hidden = false;
          fallback.querySelector("strong").textContent =
            "The rover model could not be loaded.";
          fallback.querySelector("p").textContent =
            "Please refresh to retry. The program information remains available below.";
          this.status.textContent = "MODEL LOAD FAILED";
          console.error("Unable to load Perseverance:", error);
        });
    } else this.attachModel(new GroundRobot());
  }
  attachModel(model) {
    this.model = model;
    this.scene.add(this.model.root);
    this.configuration.onModel?.(this);
    this.raycaster = new THREE.Raycaster();
    this.ndc = new THREE.Vector2();
    this.listen(window, "scroll", () => this.invalidate(), { passive: true });
    this.listen(window, "resize", () => this.measure(), { passive: true });
    this.listen(window, "pageshow", () => this.measure());
    this.listen(document, "visibilitychange", () => this.invalidate());
    this.listen(this.motion, "change", () => this.measure());
    this.listen(this.compact, "change", () => this.measure());
    this.bindControls();
    this.resizeObserver = new ResizeObserver(() => this.measure());
    this.resizeObserver.observe(this.sticky);
    this.intersectionObserver = new IntersectionObserver((entries) => {
      this.visible = entries[0].isIntersecting;
      if (this.visible) this.invalidate();
    });
    this.intersectionObserver.observe(this.section);
    this.visible = true;
    this.measure();
  }
  listen(target, event, handler, options) {
    target.addEventListener(event, handler, options);
    this.listeners.push(() =>
      target.removeEventListener(event, handler, options),
    );
  }
  setupRenderer() {
    setupAssemblyRenderer(this);
  }
  measure() {
    if (!this.alive || !this.renderer || !this.model) return;
    const oldRect = this.section.getBoundingClientRect();
    const resized =
      this.viewport &&
      (this.viewport.width !== innerWidth ||
        this.viewport.height !== innerHeight);
    const pinned =
      resized &&
      !this.motion.matches &&
      this.progress > 0 &&
      this.progress < 1 &&
      oldRect.top <= this.top + 1 &&
      oldRect.bottom >= this.top + this.sticky.clientHeight - 1;
    const previousProgress = this.progress;
    const header = document.querySelector(".header");
    const top = (header?.getBoundingClientRect().height || 72) + 12;
    this.section.style.setProperty("--assembly-top", `${top}px`);
    // CSS provides an initial value before JS. One measured travel distance is
    // shared by the sticky layout and the scroll-to-progress calculation.
    const stickyHeight = this.sticky.getBoundingClientRect().height;
    this.travel = this.motion.matches
      ? 0
      : Math.max(
          this.compact.matches ? 1100 : 1500,
          innerHeight * (this.compact.matches ? 2 : 2.5),
        );
    this.section.style.height = `${stickyHeight + this.travel}px`;
    this.section.classList.toggle(
      "assembly-reduced-motion",
      this.motion.matches,
    );
    const w = this.holder.clientWidth,
      h = this.holder.clientHeight;
    if (w && h) {
      this.renderer.setSize(w, h, false);
      this.camera.aspect = w / h;
      this.camera.updateProjectionMatrix();
    }
    this.top = top;
    this.viewport = { width: innerWidth, height: innerHeight };
    if (pinned)
      window.scrollTo({
        top:
          scrollY +
          this.section.getBoundingClientRect().top -
          top +
          this.travel * previousProgress,
        behavior: "instant",
      });
    this.invalidate();
  }
  invalidate() {
    if (!this.alive || this.frame) return;
    this.frame = requestAnimationFrame(() => {
      this.frame = 0;
      this.update();
    });
  }
  update() {
    if (!this.alive || !this.model || document.hidden) return;
    const rect = this.section.getBoundingClientRect();
    // No time-based tween or accumulated deltas: the same measured scroll
    // progress always produces identical positions and slerped orientations.
    this.progress = this.motion.matches
      ? 1
      : THREE.MathUtils.clamp((this.top - rect.top) / this.travel, 0, 1);
    // Browsers round scroll offsets to device pixels at the sticky boundaries.
    if (this.progress < 0.0005) this.progress = 0;
    if (this.progress > 0.9995) this.progress = 1;
    this.model.apply(this.progress);
    const inspect = this.progress >= 0.999;
    const blend = easeAssembly(this.progress, 0.9, 1);
    if (this.configuration.orbitCamera) this.model.root.rotation.set(0, 0, 0);
    else
      this.model.root.rotation.set(
        this.view.pitch * blend,
        this.view.yaw * blend + (this.configuration.finishYaw ?? -0.08) * blend,
        0,
      );
    this.model.root.updateMatrixWorld(true);
    this.frameCamera(blend);
    this.setStage(this.progress);
    this.mode.textContent = inspect
      ? "ASSEMBLED / INSPECT"
      : this.progress === 0
        ? "EXPLODED VIEW"
        : "ASSEMBLY IN PROGRESS";
    this.setInspectable(inspect);
    if (this.visible !== false && !this.preparing) {
      const start = performance.now();
      this.renderer.render(this.scene, this.camera);
      const ms = performance.now() - start;
      if (!this.renderStats)
        this.renderStats = { frames: 0, totalMs: 0, maxMs: 0 };
      this.renderStats.frames++;
      this.renderStats.totalMs += ms;
      this.renderStats.maxMs = Math.max(this.renderStats.maxMs, ms);
    }
  }
  frameCamera(blend) {
    const box = this.model.bounds(),
      center = box.getCenter(new THREE.Vector3());
    const direction =
      this.configuration.cameraDirection?.(this.progress, this) ||
      new THREE.Vector3(0.9, 0.72, -1.15).normalize();
    const right = new THREE.Vector3()
      .crossVectors(new THREE.Vector3(0, 1, 0), direction)
      .normalize();
    const up = new THREE.Vector3().crossVectors(direction, right).normalize();
    const tanV = Math.tan(THREE.MathUtils.degToRad(this.camera.fov / 2));
    const tanH = tanV * this.camera.aspect;
    let distance = 0;
    for (const x of [box.min.x, box.max.x])
      for (const y of [box.min.y, box.max.y])
        for (const z of [box.min.z, box.max.z]) {
          const corner = new THREE.Vector3(x, y, z).sub(center),
            depth = corner.dot(direction);
          distance = Math.max(
            distance,
            depth + Math.abs(corner.dot(right)) / tanH,
            depth + Math.abs(corner.dot(up)) / tanV,
          );
        }
    distance *= this.compact.matches ? 1.1 : 1.13;
    distance /= THREE.MathUtils.lerp(1, this.view.zoom, blend);
    this.camera.position.copy(center).addScaledVector(direction, distance);
    this.camera.lookAt(center);
  }
  setStage(progress) {
    const found = this.stages.findIndex((s) => progress < s.end),
      index = found === -1 ? this.stages.length - 1 : found;
    if (index !== this.stage) {
      this.stage = index;
      this.stageText.textContent =
        this.stages[index].title + " — " + this.stages[index].text;
      this.steps.forEach((step, i) => {
        step.classList.toggle("is-active", i === index);
        step.classList.toggle("is-done", i < index);
        if (i === index) step.setAttribute("aria-current", "step");
        else step.removeAttribute("aria-current");
      });
    }
    const percent = Math.round(progress * 100);
    if (this.percent !== percent) {
      this.percent = percent;
      this.output.value = `${percent}%`;
      this.output.textContent = `${percent}%`;
      this.meter.style.transform = `scaleX(${progress})`;
    }
  }
  setInspectable(enabled) {
    if (this.inspectable === enabled) return;
    this.inspectable = enabled;
    this.section.classList.toggle("assembly-complete", enabled);
    this.select.disabled = !enabled;
    this.controls.forEach((b) => (b.disabled = !enabled));
    this.mode.textContent = enabled
      ? "ASSEMBLED / INSPECT"
      : this.progress === 0
        ? "EXPLODED VIEW"
        : "ASSEMBLY IN PROGRESS";
    this.status.textContent = enabled ? "BUILD COMPLETE" : "SCROLL TO ASSEMBLE";
    this.help.textContent = enabled
      ? "Drag horizontally to rotate · buttons or + / − to zoom · click a part to inspect."
      : "Assembly follows your scroll. Inspection unlocks when the build is complete.";
    if (enabled) {
      this.stageText.textContent = this.motion.matches
        ? "Reduced motion is on. The complete robot is ready to inspect without a pinned assembly sequence."
        : "The build is complete. Rotate the robot, zoom in and select a component to find out what it does.";
      this.showPart(null);
    } else {
      this.stageText.textContent =
        this.stages[this.stage].title + " — " + this.stages[this.stage].text;
      this.highlight(null);
      this.select.value = "";
      this.showPart(null);
    }
  }
  hit(clientX, clientY) {
    const rect = this.renderer.domElement.getBoundingClientRect();
    this.ndc.set(
      ((clientX - rect.left) / rect.width) * 2 - 1,
      (-(clientY - rect.top) / rect.height) * 2 + 1,
    );
    this.raycaster.setFromCamera(this.ndc, this.camera);
    const hit = this.raycaster.intersectObject(this.model.root, true)[0];
    return hit ? this.model.partFromObject(hit.object) : null;
  }
  highlight(part) {
    if (this.highlighted === part) return;
    if (this.highlighted) {
      this.highlighted.group.traverse((o) => {
        if (o.userData.originalMaterial) {
          o.material.dispose();
          o.material = o.userData.originalMaterial;
          delete o.userData.originalMaterial;
        }
      });
    }
    this.highlighted = part;
    if (part)
      part.group.traverse((o) => {
        if (o.isMesh) {
          o.userData.originalMaterial = o.material;
          o.material = o.material.clone();
          o.material.emissive.set(0x3c82a2);
          o.material.emissiveIntensity = 0.26;
        }
      });
    this.invalidate();
  }
  showPart(part) {
    this.inspector.querySelector("strong").textContent = part
      ? part.name
      : this.inspectable
        ? "Ready to explore."
        : "Every part has a purpose.";
    this.inspector.querySelector("p").textContent = part
      ? part.description
      : this.inspectable
        ? "Hover or select a component. Each part connects mechanics, electronics or programming."
        : "Scroll down to assemble the robot. Scroll back to take it apart.";
    this.selected = part;
  }
  bindControls() {
    const canvas = this.renderer.domElement;
    this.listen(canvas, "pointerdown", (e) => {
      if (!this.inspectable || e.button > 0) return;
      this.pointer = {
        id: e.pointerId,
        x: e.clientX,
        y: e.clientY,
        startX: e.clientX,
        startY: e.clientY,
        moved: false,
      };
      canvas.setPointerCapture(e.pointerId);
      canvas.focus({ preventScroll: true });
    });
    this.listen(canvas, "pointermove", (e) => {
      if (!this.inspectable) return;
      if (this.pointer && this.pointer.id === e.pointerId) {
        const dx = e.clientX - this.pointer.x;
        if (
          Math.hypot(
            e.clientX - this.pointer.startX,
            e.clientY - this.pointer.startY,
          ) > 5
        )
          this.pointer.moved = true;
        if (this.pointer.moved) {
          this.view.yaw += dx * 0.008;
          this.view.pitch = THREE.MathUtils.clamp(
            this.view.pitch + (e.clientY - this.pointer.y) * 0.004,
            -0.15,
            0.45,
          );
          this.invalidate();
        }
        this.pointer.x = e.clientX;
        this.pointer.y = e.clientY;
      } else if (e.pointerType === "mouse") {
        const part = this.hit(e.clientX, e.clientY);
        this.highlight(part || this.selected);
        canvas.style.cursor = part ? "pointer" : "grab";
      }
    });
    this.listen(canvas, "pointerup", (e) => {
      if (
        this.pointer &&
        e.pointerId === this.pointer.id &&
        !this.pointer.moved
      ) {
        const part = this.hit(e.clientX, e.clientY);
        this.showPart(part);
        this.highlight(part);
        this.select.value = part ? part.key.split("-")[0] : "";
      }
      this.pointer = null;
    });
    this.listen(canvas, "pointercancel", () => {
      this.pointer = null;
    });
    this.listen(canvas, "pointerleave", () => {
      if (!this.pointer) this.highlight(this.selected);
    });
    // Wheel and touch scrolling are deliberately never captured: scroll is the
    // animation controller. Explicit buttons and keyboard handle inspection zoom.
    this.listen(canvas, "keydown", (e) => {
      if (!this.inspectable) return;
      if (
        [
          "ArrowLeft",
          "ArrowRight",
          "ArrowUp",
          "ArrowDown",
          "+",
          "=",
          "-",
          "Escape",
          "0",
        ].includes(e.key)
      )
        e.preventDefault();
      if (e.key === "ArrowLeft") this.view.yaw -= 0.14;
      if (e.key === "ArrowRight") this.view.yaw += 0.14;
      if (e.key === "ArrowUp")
        this.view.pitch = Math.max(-0.15, this.view.pitch - 0.08);
      if (e.key === "ArrowDown")
        this.view.pitch = Math.min(0.45, this.view.pitch + 0.08);
      if (e.key === "+" || e.key === "=") this.zoom(0.08);
      if (e.key === "-") this.zoom(-0.08);
      if (e.key === "0") this.resetView();
      if (e.key === "Escape") {
        this.showPart(null);
        this.highlight(null);
        this.select.value = "";
      }
      this.invalidate();
    });
    this.controls.forEach((button) =>
      this.listen(button, "click", () => {
        const action = button.dataset.view;
        if (action === "reset") this.resetView();
        else this.zoom(action === "in" ? 0.08 : -0.08);
        this.invalidate();
      }),
    );
    this.listen(this.select, "change", () => {
      const part = this.model.parts.find(
        (p) =>
          p.key === this.select.value ||
          p.key.startsWith(this.select.value + "-"),
      );
      this.showPart(part);
      this.highlight(part);
    });
  }
  zoom(delta) {
    this.view.zoom = THREE.MathUtils.clamp(this.view.zoom + delta, 0.8, 1.35);
    this.invalidate();
  }
  resetView() {
    this.view = { yaw: 0, pitch: 0, zoom: 1 };
    this.invalidate();
  }
  dispose() {
    this.alive = false;
    cancelAnimationFrame(this.frame);
    this.listeners.forEach((remove) => remove());
    this.resizeObserver?.disconnect();
    this.intersectionObserver?.disconnect();
    this.highlight(null);
    this.model?.dispose();
    this.environment?.dispose();
    this.floor?.geometry.dispose();
    this.floor?.material.dispose();
    this.abortController?.abort();
    this.configuration.disposeScene?.(this);
    this.grid?.geometry.dispose();
    this.grid?.material.dispose();
    this.renderer?.dispose();
    this.renderer?.domElement.remove();
  }
}

export function setupAssemblyRenderer(viewer) {
  viewer.scene = new THREE.Scene();
  viewer.camera = new THREE.PerspectiveCamera(36, 1, 0.1, 120);
  viewer.renderer = new THREE.WebGLRenderer({
    antialias: true,
    alpha: true,
    powerPreference: "high-performance",
  });
  viewer.renderer.setPixelRatio(
    Math.min(devicePixelRatio, viewer.compact.matches ? 1.5 : 1.75),
  );
  viewer.renderer.outputColorSpace = THREE.SRGBColorSpace;
  viewer.renderer.toneMapping = THREE.ACESFilmicToneMapping;
  viewer.renderer.toneMappingExposure = 1.08;
  viewer.renderer.shadowMap.enabled = true;
  viewer.renderer.shadowMap.type = THREE.PCFSoftShadowMap;
  const canvas = viewer.renderer.domElement;
  canvas.tabIndex = 0;
  canvas.setAttribute(
    "aria-label",
    "Four-wheeled ground robot. Scroll to assemble. Once complete, drag horizontally or use arrow keys to rotate. Use the zoom buttons or plus and minus keys to zoom.",
  );
  viewer.holder.prepend(canvas);
  viewer.scene.add(new THREE.HemisphereLight(0xf4f8f8, 0x62747a, 2.3));
  const key = new THREE.DirectionalLight(0xfff6e8, 3.5);
  key.position.set(-5, 12, -8);
  key.castShadow = true;
  key.shadow.mapSize.set(1024, 1024);
  Object.assign(key.shadow.camera, {
    left: -9,
    right: 9,
    top: 9,
    bottom: -9,
    near: 1,
    far: 36,
  });
  key.shadow.normalBias = 0.028;
  key.shadow.bias = -0.0005;
  viewer.scene.add(key);
  const fill = new THREE.DirectionalLight(0xb5d6ea, 1.5);
  fill.position.set(7, 6, 4);
  viewer.scene.add(fill);
  const studio = new THREE.Scene();
  studio.background = new THREE.Color(0x83949b);
  const material = new THREE.MeshBasicMaterial({
    color: 0xffffff,
    side: THREE.DoubleSide,
  });
  for (const [x, y, z, w, h] of [
    [-5, 5, -2, 4, 9],
    [6, 3, 2, 4, 7],
    [0, 9, 0, 9, 5],
  ]) {
    const panel = new THREE.Mesh(new THREE.PlaneGeometry(w, h), material);
    panel.position.set(x, y, z);
    panel.lookAt(0, 0, 0);
    studio.add(panel);
  }
  const generator = new THREE.PMREMGenerator(viewer.renderer);
  viewer.environment = generator.fromScene(studio, 0.09);
  viewer.scene.environment = viewer.environment.texture;
  generator.dispose();
  studio.traverse((o) => o.geometry?.dispose());
  material.dispose();
  viewer.floor = new THREE.Mesh(
    new THREE.PlaneGeometry(100, 100),
    new THREE.ShadowMaterial({ color: 0x243b49, opacity: 0.19 }),
  );
  viewer.floor.rotation.x = -Math.PI / 2;
  viewer.floor.position.y = 0.01;
  viewer.floor.receiveShadow = true;
  viewer.scene.add(viewer.floor);
  const grid = new THREE.GridHelper(24, 24, 0xa5bac3, 0xbacbd1);
  grid.material.transparent = true;
  grid.material.opacity = 0.22;
  grid.position.y = 0.005;
  viewer.scene.add(grid);
  viewer.grid = grid;
}
