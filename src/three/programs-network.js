import * as THREE from "three";

import {
  buildInstruments,
  buildConnections,
  recomposeGraph,
} from "./programs-network-graph.js";
import {
  fitConstellationCamera,
  createConstellationLabels,
  projectConstellationLabels,
} from "./programs-network-view.js";
import { watchVisibility } from "./visibility.js";

export class ProgramsNetwork {
  constructor(holder) {
    this.holder = holder;
    holder.knowledgeNetwork = this;
    this.alive = true;
    this.visible = false;
    this.distance = 1;
    this.frame = 0;
    this.frames = 0;
    this.pointer = { x: 0, y: 0 };
    this.smoothedPointer = { x: 0, y: 0 };
    this.motion = matchMedia("(prefers-reduced-motion:reduce)");
    this.compact = matchMedia("(max-width:600px)");
    this.tick = this.tick.bind(this);
    this.resize = this.resize.bind(this);
    this.visibility = () => this.schedule();
    this.preference = () => {
      this.draw(0);
      this.schedule();
    };
    this.move = (e) => {
      if (e.pointerType === "touch" || this.motion.matches) return;
      const r = holder.getBoundingClientRect();
      this.pointer.x = (e.clientX - r.left) / r.width - 0.5;
      this.pointer.y = (e.clientY - r.top) / r.height - 0.5;
    };
    this.leave = () => {
      this.pointer.x = 0;
      this.pointer.y = 0;
    };
    holder.addEventListener("pointermove", this.move);
    holder.addEventListener("pointerleave", this.leave);
    document.addEventListener("visibilitychange", this.visibility);
    this.motion.addEventListener("change", this.preference);
    this.observer = watchVisibility(
      holder,
      { rootMargin: "-140px 0px 0px 0px" },
      (visible) => {
        this.visible = visible;
        this.schedule();
      },
    );
    this.resizeObserver = new ResizeObserver(this.resize);
    this.resizeObserver.observe(holder);
  }
  setup() {
    try {
      this.scene = new THREE.Scene();
      this.camera = new THREE.PerspectiveCamera(36, 1, 0.05, 50);
      this.renderer = new THREE.WebGLRenderer({
        alpha: true,
        antialias: true,
        powerPreference: "low-power",
      });
      this.renderer.outputColorSpace = THREE.SRGBColorSpace;
      this.renderer.toneMapping = THREE.ACESFilmicToneMapping;
      this.renderer.setClearColor(0x08151e, 0);
      this.renderer.domElement.setAttribute("aria-hidden", "true");
      this.holder.prepend(this.renderer.domElement);
      this.group = new THREE.Group();
      this.scene.add(this.group);
      this.scene.add(new THREE.HemisphereLight(0xa8c8d9, 0x243b49, 1.8));
      const key = new THREE.DirectionalLight(0xe3ecef, 3.35);
      key.position.set(-3, 4, 5);
      this.scene.add(key);
      const rim = new THREE.DirectionalLight(0x3c82a2, 3.0);
      rim.position.set(3, 1, -4);
      this.scene.add(rim);
      const fill = new THREE.DirectionalLight(0xe3ecef, 1.25);
      fill.position.set(1, -2, 3);
      this.scene.add(fill);
      const instruments = buildInstruments(this.group);
      this.nodes = instruments.nodes;
      this.secondary = instruments.secondary;
      this.connections = buildConnections(
        this.group,
        this.nodes,
        this.secondary,
      );
      this.pipeline = this.connections.filter((edge) =>
        ["knowledge", "specialization", "application"].includes(edge.phase),
      );
      this.signal = new THREE.Mesh(instruments.bead, instruments.red);
      this.signal.scale.setScalar(1.25);
      this.group.add(this.signal);
      this.labels = createConstellationLabels(this.holder, this.nodes);
      this.holder.dataset.networkReady = "true";
      this.resize();
      document.fonts.ready.then(() => {
        if (this.alive) this.draw(this.motion.matches ? 0 : performance.now());
      });
    } catch {
      this.release();
      this.holder.dataset.networkReady = "error";
      const text = document.createElement("p");
      text.className = "pe-network-status";
      text.textContent =
        "The knowledge network needs WebGL. Please reload or enable hardware acceleration.";
      this.holder.append(text);
    }
  }
  setProgress(distance) {
    this.distance = distance;
    this.schedule();
    if (this.renderer && this.visible && Math.abs(distance) < 0.995)
      this.draw(performance.now());
  }
  schedule() {
    const active =
      this.alive &&
      this.visible &&
      Math.abs(this.distance) < 0.995 &&
      !document.hidden;
    if (active && !this.renderer && !this.holder.dataset.networkReady)
      this.setup();
    if (!active || !this.renderer || this.motion.matches) {
      cancelAnimationFrame(this.frame);
      this.frame = 0;
      if (active && this.renderer) this.draw(0);
      return;
    }
    if (!this.frame) this.frame = requestAnimationFrame(this.tick);
  }
  tick(time) {
    this.frame = 0;
    if (time - (this.lastFrame || 0) >= 1000 / 30) {
      this.lastFrame = time;
      this.draw(time);
    }
    this.schedule();
  }
  resize() {
    if (!this.renderer) return;
    this.width = this.holder.clientWidth;
    this.height = this.holder.clientHeight;
    if (!this.width || !this.height) return;
    this.renderer.setPixelRatio(
      Math.min(devicePixelRatio, this.compact.matches ? 1.25 : 1.5),
    );
    this.renderer.setSize(this.width, this.height, false);
    this.camera.aspect = this.width / this.height;
    this.camera.updateProjectionMatrix();
    recomposeGraph(
      this.nodes,
      this.secondary,
      this.connections,
      this.compact.matches,
    );
    this.draw(this.motion.matches ? 0 : performance.now());
  }
  animate(time) {
    const still = this.motion.matches,
      t = still ? 0 : time * 0.00013;
    const settle = still ? 1 : 1 - Math.min(1, Math.abs(this.distance));
    this.smoothedPointer.x += (this.pointer.x - this.smoothedPointer.x) * 0.1;
    this.smoothedPointer.y += (this.pointer.y - this.smoothedPointer.y) * 0.1;
    this.group.rotation.set(
      0.12 + (still ? 0 : Math.sin(t) * 0.025 + this.smoothedPointer.y * 0.085),
      -0.26 +
        (still
          ? 0
          : Math.sin(t * 0.73) * 0.045 +
            this.smoothedPointer.x * 0.16 +
            this.distance * 0.1),
      -0.035,
    );
    this.group.scale.set(1, 1, 0.87 + 0.13 * settle);
    this.group.updateMatrixWorld(true);
    // One restrained, continuous Knowledge -> Specialization -> Application pulse.
    const cycle = still ? 0 : (time * 0.000027) % 1,
      index = Math.min(2, Math.floor(cycle * 3)),
      local = cycle * 3 - index;
    this.focusPhase = index;
    this.signal.visible = !still;
    this.signal.position.copy(this.pipeline[index].path.getPoint(local));
    const emphasis = still ? 0 : Math.sin(local * Math.PI) ** 2;
    this.pipeline.forEach((edge, i) => {
      edge.line.material.opacity = 0.36 + (i === index ? emphasis * 0.26 : 0);
    });
    for (const node of this.nodes) {
      const active = !still && node === this.pipeline[index].b;
      const core = node.userData.core;
      // Per-node emphasis uses geometry scale; shared PBR materials stay shared.
      core.scale.setScalar(active ? 1 + emphasis * 0.13 : 1);
    }
  }
  draw(time) {
    if (
      !this.alive ||
      !this.renderer ||
      !this.width ||
      !this.height ||
      document.hidden
    )
      return;
    this.animate(time);
    fitConstellationCamera(this);
    projectConstellationLabels(this);
    this.renderer.render(this.scene, this.camera);
    this.frames++;
  }
  release() {
    const geometries = new Set(),
      materials = new Set();
    this.scene?.traverse((o) => {
      if (o.geometry) geometries.add(o.geometry);
      if (o.material)
        for (const m of Array.isArray(o.material) ? o.material : [o.material])
          materials.add(m);
    });
    geometries.forEach((g) => g.dispose());
    materials.forEach((m) => m.dispose());
    this.renderer?.dispose();
    this.renderer?.domElement.remove();
    this.renderer = null;
    this.labels?.forEach((label) => {
      label.text.remove();
      label.leader.remove();
    });
  }
  dispose() {
    this.alive = false;
    cancelAnimationFrame(this.frame);
    this.frame = 0;
    this.observer.disconnect();
    this.resizeObserver.disconnect();
    this.holder.removeEventListener("pointermove", this.move);
    this.holder.removeEventListener("pointerleave", this.leave);
    document.removeEventListener("visibilitychange", this.visibility);
    this.motion.removeEventListener("change", this.preference);
    this.release();
    delete this.holder.knowledgeNetwork;
  }
}
