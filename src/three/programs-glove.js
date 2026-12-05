import * as THREE from "three";
import { GLTFLoader } from "three/examples/jsm/loaders/GLTFLoader.js";
import { setupAssemblyRenderer } from "./robot-assembly.js";
import { watchVisibility } from "./visibility.js";

export const GLOVE_URL = new URL(
  "../assets/models/chronos/chronos_sign_glove.glb",
  import.meta.url,
);
// Cache only immutable bytes. Each mount owns its skeleton, materials and GPU
// resources, so teardown cannot dispose a model belonging to another exhibit.
let bytesPromise;
function gloveBytes() {
  if (!bytesPromise)
    bytesPromise = fetch(GLOVE_URL)
      .then((response) => {
        if (!response.ok) throw new Error(`Glove GLB: HTTP ${response.status}`);
        return response.arrayBuffer();
      })
      .catch((error) => {
        bytesPromise = null;
        throw error;
      });
  return bytesPromise;
}
function disposeModel(root) {
  const geometries = new Set(),
    materials = new Set(),
    textures = new Set();
  root?.traverse((o) => {
    if (o.geometry) geometries.add(o.geometry);
    if (o.material)
      for (const material of Array.isArray(o.material)
        ? o.material
        : [o.material]) {
        materials.add(material);
        for (const value of Object.values(material))
          if (value?.isTexture) textures.add(value);
      }
  });
  geometries.forEach((g) => g.dispose());
  materials.forEach((m) => m.dispose());
  textures.forEach((t) => {
    t.dispose();
    t.source.data?.close?.();
  });
}

// Capture actual skin positions, not an empty global box around a long hand.
// Three poses and 26 directional extrema give a stable camera envelope without
// CPU-skinning all 94k triangles on every animation frame.
function prepareEnvelope(viewer) {
  const directions = [];
  for (const x of [-1, 0, 1])
    for (const y of [-1, 0, 1])
      for (const z of [-1, 0, 1])
        if (x || y || z)
          directions.push(new THREE.Vector3(x, y, z).normalize());
  const point = new THREE.Vector3(),
    hull = [],
    bounds = new THREE.Box3();
  for (const time of [
    0,
    viewer.clip.duration * 0.25,
    viewer.clip.duration * 0.5,
  ]) {
    viewer.mixer.setTime(time);
    viewer.updateSkin();
    const scores = directions.map(() => -Infinity),
      extreme = directions.map(() => new THREE.Vector3());
    for (const mesh of viewer.meshes)
      for (let i = 0; i < mesh.geometry.attributes.position.count; i++) {
        mesh.getVertexPosition(i, point).applyMatrix4(mesh.matrixWorld);
        bounds.expandByPoint(point);
        for (let d = 0; d < directions.length; d++) {
          const score = point.dot(directions[d]);
          if (score > scores[d]) {
            scores[d] = score;
            extreme[d].copy(point);
          }
        }
      }
    hull.push(...extreme);
  }
  viewer.hull = hull;
  viewer.originalBounds = bounds;
  viewer.center = bounds.getCenter(new THREE.Vector3());
  viewer.mixer.setTime(0);
  viewer.updateSkin();
}

export class ProgramsGlove {
  constructor(holder) {
    this.holder = holder;
    holder.gloveExhibit = this;
    this.alive = true;
    this.visible = false;
    this.distance = 2;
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
      this.elapsed = 0;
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
    // Fetch and decode independently of the current program/scroll position.
    this.ready = this.load();
  }
  async load() {
    let root;
    try {
      const bytes = await gloveBytes();
      if (!this.alive) return;
      const gltf = await new GLTFLoader().parseAsync(
        bytes,
        new URL(".", GLOVE_URL).href,
      );
      root = gltf.scene;
      if (!this.alive) {
        disposeModel(root);
        return;
      }
      this.model = root;
      this.meshes = [];
      root.traverse((o) => {
        if (o.isMesh) this.meshes.push(o);
      });
      this.clips = gltf.animations;
      this.clip = this.clips.find((clip) => clip.name === "PartialClosure");
      if (!this.clip)
        throw new Error("The exported PartialClosure clip is missing");
      this.mixer = new THREE.AnimationMixer(root);
      this.action = this.mixer.clipAction(this.clip);
      this.action.play();
      prepareEnvelope(this);
      this.loaded = true;
      this.holder.dataset.gloveLoaded = "true";
      this.schedule();
    } catch {
      if (!this.alive) return;
      this.release();
      this.holder.dataset.gloveReady = "error";
      const text = document.createElement("p");
      text.className = "pe-glove-status";
      text.textContent =
        "The 3D glove could not load. Explore the program to read more.";
      this.holder.append(text);
    }
  }
  setup() {
    try {
      setupAssemblyRenderer(this);
      this.floor.visible = false;
      this.grid.visible = false;
      this.renderer.shadowMap.enabled = false;
      this.renderer.toneMappingExposure = 1.1;
      this.scene.environmentIntensity = 0.7;
      this.camera.near = 0.001;
      this.camera.far = 10;
      for (const light of this.scene.children) {
        if (light.isHemisphereLight) {
          light.color.set(0xe3ecef);
          light.groundColor.set(0x243b49);
          light.intensity = 1.7;
        }
        if (light.isDirectionalLight && light.castShadow) {
          light.color.set(0xfff1df);
          light.intensity = 3.5;
          light.position.set(-0.3, 0.5, 0.2);
        } else if (light.isDirectionalLight) {
          light.color.set(0xa5c9dc);
          light.intensity = 1.8;
          light.position.set(0.3, 0.25, -0.1);
        }
      }
      const rim = new THREE.DirectionalLight(0xe3ecef, 2);
      rim.position.set(-0.1, 0.1, -0.4);
      this.scene.add(rim);
      this.scene.add(this.model);
      const canvas = this.renderer.domElement;
      canvas.removeAttribute("tabindex");
      canvas.setAttribute("aria-hidden", "true");
      this.resize();
      this.holder.dataset.gloveReady = "true";
    } catch {
      this.release();
      this.holder.dataset.gloveReady = "error";
    }
  }
  updateSkin() {
    this.model.updateMatrixWorld(true);
    const skeletons = new Set();
    this.meshes.forEach((mesh) => {
      if (mesh.isSkinnedMesh) skeletons.add(mesh.skeleton);
    });
    skeletons.forEach((skeleton) => skeleton.update());
  }
  setProgress(distance) {
    this.distance = distance;
    this.schedule();
  }
  schedule() {
    const active =
      this.alive &&
      this.loaded &&
      this.visible &&
      Math.abs(this.distance) < 0.995 &&
      !document.hidden;
    if (active && !this.renderer && !this.holder.dataset.gloveReady)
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
    this.camera.fov = this.compact.matches ? 34 : 36;
    this.camera.updateProjectionMatrix();
    this.draw();
  }
  fitCamera() {
    const still = this.motion.matches;
    this.smoothed.x += (this.pointer.x - this.smoothed.x) * 0.08;
    this.smoothed.y += (this.pointer.y - this.smoothed.y) * 0.08;
    const direction = new THREE.Vector3(
      0.42 + (still ? 0 : this.smoothed.x * 0.08),
      0.92 + (still ? 0 : this.smoothed.y * 0.05),
      0.52 +
        (still
          ? 0
          : Math.sin(this.elapsed * 0.25) * 0.012 + this.distance * 0.025),
    ).normalize();
    const right = new THREE.Vector3()
        .crossVectors(new THREE.Vector3(0, 1, 0), direction)
        .normalize(),
      up = new THREE.Vector3().crossVectors(direction, right).normalize();
    const w = this.width,
      h = this.height,
      slot = { left: 12, top: 8, width: w - 24, height: h - 44 };
    const tanV = Math.tan(THREE.MathUtils.degToRad(this.camera.fov / 2)),
      tanH = tanV * this.camera.aspect;
    const projected = this.hull.map((p) => {
      const v = p.clone().sub(this.center);
      return {
        x: v.dot(right) / tanH,
        y: v.dot(up) / tanV,
        z: v.dot(direction),
      };
    });
    let high = 0,
      maxDepth = -Infinity;
    for (const p of projected) {
      maxDepth = Math.max(maxDepth, p.z);
      high = Math.max(
        high,
        p.z + Math.abs(p.x) / (slot.width / w),
        p.z + Math.abs(p.y) / (slot.height / h),
      );
    }
    const extents = (d) => {
      let minX = Infinity,
        maxX = -Infinity,
        minY = Infinity,
        maxY = -Infinity;
      for (const p of projected) {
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
      const middle = (low + high) / 2,
        e = extents(middle);
      if (
        e.maxX - e.minX > (2 * slot.width) / w ||
        e.maxY - e.minY > (2 * slot.height) / h
      )
        low = middle;
      else high = middle;
    }
    this.cameraDistance = high * 1.045;
    const e = extents(this.cameraDistance);
    this.camera.position
      .copy(this.center)
      .addScaledVector(direction, this.cameraDistance);
    this.camera.lookAt(this.center);
    this.camera.projectionMatrix.elements[8] = -(
      (2 * (slot.left + slot.width / 2)) / w -
      1 -
      (e.minX + e.maxX) / 2
    );
    this.camera.projectionMatrix.elements[9] = -(
      1 -
      (2 * (slot.top + slot.height / 2)) / h -
      (e.minY + e.maxY) / 2
    );
    this.camera.projectionMatrixInverse
      .copy(this.camera.projectionMatrix)
      .invert();
    this.camera.updateMatrixWorld(true);
  }
  draw() {
    if (
      !this.alive ||
      !this.renderer ||
      !this.loaded ||
      !this.width ||
      !this.height ||
      document.hidden
    )
      return;
    // Slow forward-and-reverse sampling of the existing first half-clip avoids
    // abrupt looping and returns exactly to the open pose. It is not a sign.
    const flex = this.motion.matches
      ? 0
      : (1 - Math.cos((this.elapsed * Math.PI * 2) / 11)) * 0.5;
    this.poseTime = flex * this.clip.duration * 0.5;
    this.mixer.setTime(this.poseTime);
    this.updateSkin();
    this.fitCamera();
    this.renderer.render(this.scene, this.camera);
    this.frames++;
  }
  release() {
    this.mixer?.stopAllAction();
    if (this.model) this.mixer?.uncacheRoot(this.model);
    disposeModel(this.model);
    this.model = null;
    this.loaded = false;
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
    delete this.holder.gloveExhibit;
  }
}
