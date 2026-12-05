import { loadChronosRover } from "./chronos-rover-model.js";
import { setupAssemblyRenderer } from "./robot-assembly.js";
import { configureRoverEnvironment } from "./rover-environment.js";
import { directRoverCamera } from "./rover-camera.js";
import { watchVisibility } from "./visibility.js";

// Overview-only exhibit. Model ownership is local; the shared URL uses the
// browser HTTP cache without sharing disposable GPU resources with the story.
export class ProgramsRover {
  constructor(holder) {
    this.holder = holder;
    this.compact = matchMedia("(max-width:900px)");
    this.motion = matchMedia("(prefers-reduced-motion:reduce)");
    this.abort = new AbortController();
    this.alive = true;
    this.visible = false;
    this.progress = 0;
    this.pointer = { x: 0, y: 0 };
    this.frame = 0;
    this.frames = 0;
    this.tick = this.tick.bind(this);
    this.resize = () => {
      if (!this.renderer) return;
      this.width = holder.clientWidth;
      this.height = holder.clientHeight;
      if (!this.width || !this.height) return;
      this.renderer.setPixelRatio(
        Math.min(devicePixelRatio, this.compact.matches ? 1.25 : 1.5),
      );
      this.renderer.setSize(this.width, this.height, false);
      this.camera.aspect = this.width / this.height;
      this.camera.updateProjectionMatrix();
      this.draw(performance.now());
    };
    this.move = (e) => {
      if (this.motion.matches || e.pointerType === "touch") return;
      const r = holder.getBoundingClientRect();
      this.pointer.x = (e.clientX - r.left) / r.width - 0.5;
      this.pointer.y = (e.clientY - r.top) / r.height - 0.5;
    };
    this.leave = () => {
      this.pointer.x = 0;
      this.pointer.y = 0;
    };
    this.visibility = () => this.schedule();
    this.preference = () => {
      this.leave();
      this.draw(performance.now());
      this.schedule();
    };
    holder.addEventListener("pointermove", this.move);
    holder.addEventListener("pointerleave", this.leave);
    document.addEventListener("visibilitychange", this.visibility);
    this.motion.addEventListener("change", this.preference);
    this.observer = watchVisibility(
      holder,
      {
        threshold: 0,
        rootMargin: `-${document.querySelector(".header").offsetHeight + (this.compact.matches ? 64 : 0)}px 0px 0px`,
      },
      (visible) => {
        this.visible = visible;
        this.schedule();
      },
    );
    this.resizeObserver = new ResizeObserver(this.resize);
    this.resizeObserver.observe(holder);
    holder.roverExhibit = this;
    this.ready = this.load();
  }
  async load() {
    try {
      setupAssemblyRenderer(this);
      configureRoverEnvironment(this);
      // No floor, grid, controls, or viewer panel in this editorial composition.
      this.floor.visible = false;
      this.grid.visible = false;
      this.renderer.domElement.removeAttribute("tabindex");
      this.renderer.domElement.setAttribute(
        "aria-label",
        "Chronos educational rover: red aluminum chassis, four treaded wheels, motors and electronics.",
      );
      this.resize();
      this.model = await loadChronosRover({ signal: this.abort.signal });
      if (!this.alive) {
        this.model.dispose();
        return;
      }
      this.scene.add(this.model.root);
      this.model.apply(1);
      this.model.setBlueprint(0);
      this.renderer.shadowMap.autoUpdate = false;
      this.renderer.shadowMap.needsUpdate = true;
      this.holder.dataset.roverReady = "true";
      this.resize();
      this.schedule();
    } catch {
      if (!this.alive) return;
      this.release();
      this.holder.dataset.roverReady = "error";
      const message = document.createElement("p");
      message.className = "pe-rover-status";
      message.textContent =
        "The 3D rover could not load. Please reload or check that WebGL is available.";
      this.holder.append(message);
    }
  }
  setProgress(progress) {
    this.progress = progress;
    this.schedule();
    if (this.model && this.visible && progress < 0.995)
      this.draw(performance.now());
  }
  schedule() {
    const active =
      this.alive &&
      this.model &&
      this.visible &&
      this.progress < 0.995 &&
      !document.hidden;
    if (!active || this.motion.matches) {
      cancelAnimationFrame(this.frame);
      this.frame = 0;
      if (active) this.draw(performance.now());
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
  draw(time) {
    if (
      !this.alive ||
      !this.model ||
      !this.width ||
      !this.height ||
      document.hidden
    )
      return;
    const still = this.motion.matches,
      drift = still ? 0 : Math.sin(time * 0.00035) * 0.012;
    const state = {
      yaw:
        0.67 + (still ? 0 : this.pointer.x * 0.1) + this.progress * 0.1 + drift,
      elevation: 0.54 + (still ? 0 : this.pointer.y * 0.045),
      framing: this.compact.matches ? 1.055 : 1.035,
      fov: 36,
      mechanics: 0,
      electronics: 0,
    };
    directRoverCamera(
      this.camera,
      this.model,
      state,
      { left: 0, top: 0, width: this.width, height: this.height },
      { width: this.width, height: this.height },
      { yaw: 0, pitch: 0, zoom: 1 },
      0,
    );
    this.renderer.render(this.scene, this.camera);
    this.frames++;
  }
  release() {
    this.model?.dispose();
    this.model = null;
    this.environment?.dispose();
    this.floor?.geometry.dispose();
    this.floor?.material.dispose();
    this.grid?.geometry.dispose();
    this.grid?.material.dispose();
    this.scene?.traverse((o) => {
      if (o.isLight) o.dispose?.();
    });
    this.renderer?.dispose();
    this.renderer?.domElement.remove();
    this.renderer = null;
  }
  dispose() {
    this.alive = false;
    this.abort.abort();
    cancelAnimationFrame(this.frame);
    this.frame = 0;
    this.observer.disconnect();
    this.resizeObserver.disconnect();
    this.holder.removeEventListener("pointermove", this.move);
    this.holder.removeEventListener("pointerleave", this.leave);
    document.removeEventListener("visibilitychange", this.visibility);
    this.motion.removeEventListener("change", this.preference);
    this.release();
    delete this.holder.roverExhibit;
  }
}
