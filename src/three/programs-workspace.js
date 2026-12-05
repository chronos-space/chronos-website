import * as THREE from "three";
import { setupAssemblyRenderer } from "./robot-assembly.js";
import {
  buildWorkspace,
  TRAVEL,
  LEAD_PITCH,
} from "./programs-workspace-model.js";
import { watchVisibility } from "./visibility.js";

export class ProgramsWorkspace {
  constructor(holder) {
    this.holder = holder;
    holder.workspaceExhibit = this;
    this.alive = true;
    this.visible = false;
    this.distance = 3;
    this.frame = 0;
    this.frames = 0;
    this.elapsed = 0;
    this.pointer = { x: 0, y: 0 };
    this.smoothed = { x: 0, y: 0 };
    this.compact = matchMedia("(max-width:900px)");
    this.motion = matchMedia("(prefers-reduced-motion:reduce)");
    this.tick = this.tick.bind(this);
    this.resize = this.resize.bind(this);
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
      this.lastTick = 0;
      this.leave();
      this.draw();
      this.schedule();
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
      setupAssemblyRenderer(this);
      this.floor.visible = false;
      this.grid.visible = false;
      this.renderer.shadowMap.enabled = false;
      this.renderer.toneMappingExposure = 1.0;
      this.scene.environmentIntensity = 0.8;
      this.camera.near = 0.001;
      this.camera.far = 10;
      for (const light of this.scene.children) {
        if (light.isHemisphereLight) {
          light.color.set(0xe3ecef);
          light.groundColor.set(0x243b49);
          light.intensity = 1.25;
        }
        if (light.isDirectionalLight && light.castShadow) {
          light.position.set(-0.3, 0.55, 0.4);
          light.color.set(0xfff1df);
          light.intensity = 3.2;
        } else if (light.isDirectionalLight) {
          light.position.set(0.35, 0.2, -0.15);
          light.color.set(0xa7c7d8);
          light.intensity = 1.35;
        }
      }
      const rim = new THREE.DirectionalLight(0xe3ecef, 2.1);
      rim.position.set(-0.1, 0.1, -0.4);
      this.scene.add(rim);
      this.model = buildWorkspace();
      this.scene.add(this.model.root);
      this.renderer.domElement.removeAttribute("tabindex");
      this.renderer.domElement.setAttribute("aria-hidden", "true");
      this.resize();
      this.holder.dataset.workspaceReady = "true";
    } catch {
      this.release();
      this.holder.dataset.workspaceReady = "error";
      const text = document.createElement("p");
      text.className = "pe-workspace-status";
      text.textContent =
        "This engineering study needs WebGL. Explore the program to read about our services.";
      this.holder.append(text);
    }
  }
  setProgress(distance) {
    this.distance = distance;
    this.schedule();
  }
  schedule() {
    const active =
      this.alive &&
      this.visible &&
      Math.abs(this.distance) < 0.995 &&
      !document.hidden;
    if (active && !this.renderer && !this.holder.dataset.workspaceReady)
      this.setup();
    if (!active || !this.renderer || this.motion.matches) {
      cancelAnimationFrame(this.frame);
      this.frame = 0;
      this.lastTick = 0;
      if (active && this.renderer) this.draw();
      return;
    }
    if (!this.frame) this.frame = requestAnimationFrame(this.tick);
  }
  tick(time) {
    this.frame = 0;
    if (time - (this.lastRender || 0) >= 1000 / 30) {
      if (this.lastTick)
        this.elapsed += Math.min(0.06, (time - this.lastTick) / 1000);
      this.lastTick = time;
      this.lastRender = time;
      this.draw();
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
    this.camera.fov = 35;
    this.camera.updateProjectionMatrix();
    this.model.recompose(this.compact.matches);
    this.prepareEnvelope();
    this.draw();
  }
  prepareEnvelope() {
    const root = this.model.root,
      points = [];
    root.rotation.set(0, 0, 0);
    root.updateMatrixWorld(true);
    for (const x of [-TRAVEL, TRAVEL]) {
      this.model.carriage.position.x = x;
      root.updateMatrixWorld(true);
      root.traverse((mesh) => {
        if (!mesh.geometry) return;
        mesh.geometry.computeBoundingBox();
        const b = mesh.geometry.boundingBox;
        for (const px of [b.min.x, b.max.x])
          for (const py of [b.min.y, b.max.y])
            for (const pz of [b.min.z, b.max.z])
              points.push(
                new THREE.Vector3(px, py, pz).applyMatrix4(mesh.matrixWorld),
              );
      });
    }
    const directions = [];
    for (const x of [-1, 0, 1])
      for (const y of [-1, 0, 1])
        for (const z of [-1, 0, 1])
          if (x || y || z)
            directions.push(new THREE.Vector3(x, y, z).normalize());
    this.hull = directions.map((direction) => {
      let best = points[0],
        score = -Infinity;
      for (const point of points) {
        const value = point.dot(direction);
        if (value > score) {
          score = value;
          best = point;
        }
      }
      return best.clone();
    });
    this.center = new THREE.Box3()
      .setFromPoints(this.hull)
      .getCenter(new THREE.Vector3());
    this.model.animate(this.elapsed, this.motion.matches);
  }
  fitCamera() {
    const still = this.motion.matches;
    this.smoothed.x += (this.pointer.x - this.smoothed.x) * 0.08;
    this.smoothed.y += (this.pointer.y - this.smoothed.y) * 0.08;
    const entry = THREE.MathUtils.clamp(this.distance, -1, 1);
    const direction = new THREE.Vector3(
      0.2 +
        (still
          ? 0
          : this.smoothed.x * 0.1 +
            Math.sin(this.elapsed * 0.16) * 0.009 +
            entry * 0.025),
      0.48 + (still ? 0 : this.smoothed.y * 0.07),
      1,
    ).normalize();
    const right = new THREE.Vector3()
        .crossVectors(new THREE.Vector3(0, 1, 0), direction)
        .normalize(),
      up = new THREE.Vector3().crossVectors(direction, right).normalize();
    const w = this.width,
      h = this.height,
      tanV = Math.tan(THREE.MathUtils.degToRad(this.camera.fov / 2)),
      tanH = tanV * this.camera.aspect;
    const points = this.hull.map((p) => {
      const v = p.clone().sub(this.center);
      return {
        x: v.dot(right) / tanH,
        y: v.dot(up) / tanV,
        z: v.dot(direction),
      };
    });
    const area = { left: 10, top: 10, width: w - 20, height: h - 20 };
    let maxDepth = -Infinity,
      high = 0;
    for (const p of points) {
      maxDepth = Math.max(maxDepth, p.z);
      high = Math.max(
        high,
        p.z + Math.abs(p.x) / (area.width / w),
        p.z + Math.abs(p.y) / (area.height / h),
      );
    }
    const extents = (d) => {
      let minX = Infinity,
        maxX = -Infinity,
        minY = Infinity,
        maxY = -Infinity;
      for (const p of points) {
        const x = p.x / (d - p.z),
          y = p.y / (d - p.z);
        minX = Math.min(minX, x);
        maxX = Math.max(maxX, x);
        minY = Math.min(minY, y);
        maxY = Math.max(maxY, y);
      }
      return { minX, maxX, minY, maxY };
    };
    let low = maxDepth + 0.002;
    for (let i = 0; i < 16; i++) {
      const mid = (low + high) / 2,
        e = extents(mid);
      if (
        e.maxX - e.minX > (2 * area.width) / w ||
        e.maxY - e.minY > (2 * area.height) / h
      )
        low = mid;
      else high = mid;
    }
    this.cameraDistance = high * 1.045;
    const e = extents(this.cameraDistance);
    this.camera.position
      .copy(this.center)
      .addScaledVector(direction, this.cameraDistance);
    this.camera.lookAt(this.center);
    this.camera.projectionMatrix.elements[8] = (e.minX + e.maxX) / 2;
    this.camera.projectionMatrix.elements[9] = (e.minY + e.maxY) / 2;
    this.camera.projectionMatrixInverse
      .copy(this.camera.projectionMatrix)
      .invert();
    this.camera.updateMatrixWorld(true);
  }
  draw() {
    if (
      !this.alive ||
      !this.renderer ||
      !this.width ||
      !this.height ||
      document.hidden
    )
      return;
    this.carriageX = this.model.animate(this.elapsed, this.motion.matches);
    this.model.root.updateMatrixWorld(true);
    this.fitCamera();
    this.renderer.render(this.scene, this.camera);
    this.frames++;
  }
  release() {
    const geometries = new Set(),
      materials = new Set(),
      textures = new Set();
    this.model?.root.traverse((mesh) => {
      if (mesh.geometry) geometries.add(mesh.geometry);
      if (mesh.material)
        for (const m of Array.isArray(mesh.material)
          ? mesh.material
          : [mesh.material]) {
          materials.add(m);
          for (const value of Object.values(m))
            if (value?.isTexture) textures.add(value);
        }
    });
    geometries.forEach((g) => g.dispose());
    materials.forEach((m) => m.dispose());
    textures.forEach((t) => t.dispose());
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
    cancelAnimationFrame(this.frame);
    this.frame = 0;
    this.observer.disconnect();
    this.resizeObserver.disconnect();
    this.holder.removeEventListener("pointermove", this.move);
    this.holder.removeEventListener("pointerleave", this.leave);
    document.removeEventListener("visibilitychange", this.visibility);
    this.motion.removeEventListener("change", this.preference);
    this.release();
    delete this.holder.workspaceExhibit;
  }
}

export { LEAD_PITCH, TRAVEL };
