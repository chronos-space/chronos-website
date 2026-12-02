import * as THREE from "./assets/vendor/three/three.module.min.js";
import { setupAssemblyRenderer } from "./robot-assembly.js";
import { loadChronosRover } from "./chronos-rover-model.js";
import { configureRoverEnvironment } from "./rover-environment.js";
import {
  storyState,
  captionOpacity,
  CHAPTERS,
  smoother,
  clamp01,
} from "./rover-story-math.js";
import { directRoverCamera } from "./rover-camera.js";

const PART_COPY = {
  chassis: [
    "Chassis & structure",
    "A red aluminum deck supports the mechanical and electronic assemblies.",
  ],
  bracket: [
    "Motor mounts",
    "Drilled metal brackets align the gearmotor shafts and carry loads into the chassis.",
  ],
  support: [
    "Sensor support",
    "A formed bracket positions the distance sensor at the front of the platform.",
  ],
  motor: [
    "DC geared motors",
    "Four geared motors turn electrical energy into controlled wheel movement.",
  ],
  wheel: [
    "Four wheels & hubs",
    "Rubber treads provide contact with the ground; each hub seats on its own motor shaft.",
  ],
  battery: [
    "Battery pack",
    "A rechargeable two-cell pack supplies the platform through its power connections.",
  ],
  controller: [
    "Microcontroller",
    "An ESP32-style development board illustrates where the control program can run.",
  ],
  driver: [
    "Motor driver",
    "Driver electronics connect low-power control signals to the four motors.",
  ],
  sensor: [
    "Distance sensor",
    "An ultrasonic sensor illustrates distance measurement as an input to a control system.",
  ],
  wiring: [
    "Wiring & connectors",
    "Individual leads connect power, control, motors, and sensing into one system.",
  ],
};
const facts = () =>
  `<dl class="story-facts"><div><dt>WHO IT’S FOR</dt><dd>Grades 11–12</dd></div><div><dt>DURATION</dt><dd>Two months</dd></div><div><dt>SCHEDULE</dt><dd>4 hours weekly<br>On weekends</dd></div><div><dt>YOUR TEAM</dt><dd>No more than three</dd></div></dl>`;
const chapterContent = [
  `<span class="story-eyebrow">CHRONOS / PRE-UNIVERSITY PROGRAM</span><h1 id="rover-story-title">IMAGINE<br><em>IT.</em></h1><p class="story-tagline">Build. Program. Experiment.</p><p class="story-copy">Explore your future through a hands-on project. Before a machine moves, imagine how its parts will work together.</p><p class="story-aside">An introduction to connected engineering skills for Grades 11–12.</p>`,
  `<span class="story-eyebrow">02 / DESIGN & FABRICATION</span><h2>BUILD<br><em>IT.</em></h2><p class="story-copy">A foundation. A mounting point. A precise fit.</p><p class="story-copy">Explore mechanical design, 3D design and printing as you turn an idea into parts that belong together.</p>`,
  `<span class="story-eyebrow">03 / ELECTRICAL SYSTEMS & ROBOTICS</span><h2>MAKE IT<br><em>MOVE.</em></h2><p class="story-copy">Four motors. Four wheels. One connected mechanism.</p><p class="story-copy">Discover how electrical systems and mechanical design meet to create controlled movement.</p>`,
  `<span class="story-eyebrow">04 / ELECTRONICS, CODE & SENSING</span><h2>GIVE IT<br><em>INTELLIGENCE.</em></h2><p class="story-copy">Connect power, control, and sensing. Explore programming, electronics, and AI applications as part of the wider course.</p><p class="story-aside">This model illustrates an integrated system; it does not demonstrate autonomous or AI-powered operation.</p>`,
  `<span class="story-eyebrow">05 / ONE COMPLETE PROJECT</span><h2>ONE COMPLETE<br><em>PROJECT.</em></h2><p class="story-copy">Combine different skills in a project you design, build, and test together. Explore your abilities before choosing a university major.</p>${facts()}<a class="story-cta" href="#contact">Ask about the program <span>↗</span></a>`,
];

export function roverPage() {
  return `<div class="page rover-program-page"><section class="rover-narrative rover-is-loading" aria-labelledby="rover-story-title"><div class="rover-world">
    <div class="rover-canvas" aria-label="Chronos educational rover assembly story"></div><div class="story-shade" aria-hidden="true"></div>
    <div class="story-panels">${chapterContent.map((copy, i) => `<article class="story-caption story-caption-${i}" data-chapter="${i}"${i ? ' inert aria-hidden="true"' : ""}>${copy}</article>`).join("")}</div>
    <div class="story-annotations" aria-label="Rover system annotations">${[
      ["chassis", 0.23, 0.34, "CHASSIS", "STRUCTURAL DESIGN"],
      ["motor-1", 0.37, 0.48, "DC MOTORS", "MOTION"],
      ["wheel-1", 0.51, 0.63, "WHEEL HUBS", "AXLE ALIGNMENT"],
      ["controller", 0.69, 0.78, "CONTROLLER", "ELECTRONICS"],
      ["sensor", 0.79, 0.85, "SENSORS", "INPUT"],
    ]
      .map(
        ([key, start, end, name, detail]) =>
          `<button type="button" data-rover-part="${key}" data-start="${start}" data-end="${end}" class="story-label" tabindex="-1"><i></i><span>${name}<small>${detail}</small></span></button>`,
      )
      .join("")}</div>
    <div class="story-loading" role="status"><span></span><p>Preparing your exploration…</p></div><p class="story-fallback" hidden>The interactive scene could not load. The program continues below.</p>
    <div class="story-selection" hidden aria-live="polite"><button type="button" aria-label="Close component information">×</button><strong></strong><p></p></div>
    <details class="story-inspection" hidden><summary>Explore the rover <span>↗</span></summary><div><label>Choose a system<select aria-label="Inspect a rover system"><option value="">Select a system</option>${Object.entries(
      PART_COPY,
    )
      .map(([key, [name]]) => `<option value="${key}">${name}</option>`)
      .join(
        "",
      )}</select></label><div class="story-view-actions"><button type="button" data-story-view="out">Zoom out</button><button type="button" data-story-view="in">Zoom in</button><button type="button" data-story-view="reset">Reset view</button></div><p>Drag the rover to turn it. Use + / − to zoom, or arrow keys to orbit.</p></div></details>
    <div class="story-footer"><span class="story-scroll-cue">SCROLL TO DISCOVER <i>↓</i></span><span class="story-model-note">CHRONOS / EDUCATIONAL ROVER - DESIGN STUDY</span></div>
    </div><div class="story-transcript">${chapterContent
      .slice(1)
      .map(
        (copy, i) =>
          `<section aria-label="${CHAPTERS[i + 1].name}">${copy}</section>`,
      )
      .join("")}</div></section>
    <section class="story-after story-outcomes"><div class="story-section-label">THE PRE-UNIVERSITY PROGRAM / WHAT YOU TAKE WITH YOU</div><div class="story-after-grid"><h2>EXPERIENCE FIRST.<br>CHOOSE WITH<br><em>CLARITY.</em></h2><div><p class="story-lead">Get a clearer picture of your interests and abilities before university.</p><p>Explore several fields hands-on. Apply a range of skills together in a complete project you design, build and test yourselves. Choose your major based on real experience.</p><p class="story-metaphor">The Chronos rover illustrates how disciplines connect. Students work on their own hands-on project; the course does not necessarily build this exact rover.</p></div></div><div class="story-outcome-notes"><div><h3>Work across disciplines.</h3><p>Connect technical knowledge through an integrated, hands-on project.</p></div><div><h3>Learn as a team.</h3><p>Work in a group of no more than three, making and testing decisions together.</p></div><div><h3>Discover your direction.</h3><p>Experience fields before university and understand your interests through practice.</p></div></div></section>
    <section class="story-after story-program-information"><div class="story-section-label">THE FORMAT</div><div class="story-after-grid"><h2>TWO MONTHS.<br>A DIFFERENT<br><em>PERSPECTIVE.</em></h2><div>${facts()}<p>The program is built around a hands-on project. Students explore programming, engineering design, 3D design and printing, electronics, electrical systems and integration, AI applications, and the design and operation of robotic systems.</p></div></div></section>
    <section class="story-after story-finale"><div class="story-section-label">YOUR NEXT STEP</div><a class="story-final-link" href="#contact"><h2>WHAT WILL<br>YOU <em>BUILD?</em></h2><span>↗</span></a><p>Ask about the Pre-University Program.</p><a href="#programs" class="story-back-link">Explore all Chronos programs ↗</a></section></div>`;
}

export class ChronosRoverExperience {
  constructor(section) {
    section.roverExperience = this;
    this.section = section;
    this.kind = "chronos-rover-story";
    this.alive = true;
    this.listeners = [];
    this.sticky = section.querySelector(".rover-world");
    this.holder = section.querySelector(".rover-canvas");
    this.panels = [...section.querySelectorAll("[data-chapter]")];
    this.annotations = [...section.querySelectorAll("[data-rover-part]")];
    this.selection = section.querySelector(".story-selection");
    this.inspection = section.querySelector(".story-inspection");
    this.select = this.inspection.querySelector("select");
    this.motion = matchMedia("(prefers-reduced-motion: reduce)");
    this.compact = matchMedia("(max-width: 760px)");
    this.view = { yaw: 0, pitch: 0, zoom: 1 };
    this.progress = 0;
    this.pointer = null;
    this.stage = 0;
    this.abortController = new AbortController();
    try {
      setupAssemblyRenderer(this);
      configureRoverEnvironment(this);
    } catch (error) {
      this.fail(error);
      return;
    }
    const canvas = this.renderer.domElement;
    canvas.tabIndex = -1;
    canvas.setAttribute(
      "aria-label",
      "Chronos educational rover. At the end of the story, use arrow keys to orbit and plus or minus to zoom.",
    );
    this.raycaster = new THREE.Raycaster();
    this.ndc = new THREE.Vector2();
    this.listen(window, "scroll", () => this.invalidate(), { passive: true });
    this.listen(window, "resize", () => this.measure(), { passive: true });
    this.listen(this.motion, "change", () => this.measure());
    this.listen(this.compact, "change", () => this.measure());
    this.listen(document, "visibilitychange", () => this.invalidate());
    this.listen(window, "pageshow", () => this.measure());
    this.resizeObserver = new ResizeObserver(() => this.measure());
    this.resizeObserver.observe(this.sticky);
    this.intersectionObserver = new IntersectionObserver((entries) => {
      this.visible = entries[0].isIntersecting;
      if (this.visible) this.invalidate();
    });
    this.intersectionObserver.observe(this.sticky);
    this.visible = true;
    this.bindInput();
    this.measure();
    this.ready = loadChronosRover({ signal: this.abortController.signal })
      .then(async (model) => {
        if (!this.alive) {
          model.dispose();
          return;
        }
        this.model = model;
        this.scene.add(model.root);
        const ground = model.originalBounds.min.y;
        this.floor.position.y = ground - 0.003;
        this.grid.position.y = ground - 0.004;
        this.update();
        await this.renderer.compileAsync(this.scene, this.camera);
        if (!this.alive) return;
        this.loaded = true;
        section.classList.remove("rover-is-loading");
        this.invalidate();
      })
      .catch((error) => {
        if (this.alive && error.name !== "AbortError") this.fail(error);
      });
  }
  listen(target, event, handler, options) {
    target.addEventListener(event, handler, options);
    this.listeners.push(() =>
      target.removeEventListener(event, handler, options),
    );
  }
  fail(error) {
    this.section.classList.remove("rover-is-loading");
    this.section.classList.add("rover-unavailable");
    this.section.querySelector(".story-fallback").hidden = false;
    this.section.style.height = "auto";
    console.error("Unable to prepare the rover story:", error);
  }
  measure() {
    if (!this.alive || !this.renderer) return;
    const header =
      document.querySelector(".header")?.getBoundingClientRect().height || 72;
    const resized =
        this.viewport &&
        (this.viewport.w !== innerWidth || this.viewport.h !== innerHeight),
      rect = this.section.getBoundingClientRect();
    const pinned =
        resized &&
        this.progress > 0 &&
        this.progress < 1 &&
        rect.top <= this.top + 1 &&
        rect.bottom >= this.top + this.sticky.clientHeight - 1,
      previous = this.progress;
    this.top = header;
    this.section.style.setProperty("--story-header", `${header}px`);
    this.section.classList.toggle("rover-reduced-motion", this.motion.matches);
    this.height = this.sticky.clientHeight;
    this.travel = this.motion.matches
      ? 0
      : Math.max(1800, this.height * (this.compact.matches ? 6.8 : 7.2));
    this.section.style.height = this.motion.matches
      ? "auto"
      : `${this.height + this.travel}px`;
    this.renderer.setPixelRatio(
      Math.min(devicePixelRatio, this.compact.matches ? 1.25 : 1.5),
    );
    const w = this.holder.clientWidth,
      h = this.holder.clientHeight;
    if (w && h) {
      this.renderer.setSize(w, h, false);
      this.camera.aspect = w / h;
      this.camera.updateProjectionMatrix();
    }
    this.viewport = { w: innerWidth, h: innerHeight };
    if (pinned && !this.motion.matches)
      window.scrollTo({
        top:
          scrollY +
          this.section.getBoundingClientRect().top -
          this.top +
          this.travel * previous,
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
    const p = this.motion.matches
      ? 0
      : clamp01(
          (this.top - this.section.getBoundingClientRect().top) / this.travel,
        );
    this.progress = p < 0.0003 ? 0 : p > 0.9997 ? 1 : p;
    this.state = storyState(this.progress);
    if (this.motion.matches) this.state = { ...storyState(0), assembly: 1 };
    this.model.apply(this.state.assembly);
    this.model.setBlueprint(
      this.motion.matches ? 0 : this.state.blueprint,
      this.state.materialReveal,
    );
    this.model.root.rotation.set(0, 0, 0);
    this.model.root.updateMatrixWorld(true);
    this.floor.position.y = this.model.bounds().min.y - 0.00035;
    this.floor.material.opacity = 0.12 + 0.3 * this.state.materialReveal;
    this.grid.position.y = this.floor.position.y - 0.0002;
    this.inspectionEnabled =
      this.loaded && (this.progress >= 0.9 || this.motion.matches);
    this.frameCamera();
    this.updateCaptions();
    this.updateAnnotations();
    if (this.visible !== false && this.loaded) {
      const start = performance.now();
      this.renderer.render(this.scene, this.camera);
      const duration = performance.now() - start;
      this.renderStats ||= { frames: 0, totalMs: 0, maxMs: 0 };
      this.renderStats.frames++;
      this.renderStats.totalMs += duration;
      this.renderStats.maxMs = Math.max(this.renderStats.maxMs, duration);
    }
  }
  modelSlot() {
    const w = this.holder.clientWidth,
      h = this.holder.clientHeight;
    if (this.compact.matches) {
      // Fit below real caption content, including facts on short phones. Blend
      // caption extents at chapter changes so the camera never jumps at a cut.
      const heights = this.panels.map(
        (p) =>
          p.getBoundingClientRect().bottom -
          this.holder.getBoundingClientRect().top +
          16,
      );
      let textBottom = heights[0];
      for (let i = 1; i < CHAPTERS.length; i++)
        textBottom = THREE.MathUtils.lerp(
          textBottom,
          heights[i],
          smoother((this.progress - (CHAPTERS[i].start - 0.025)) / 0.05),
        );
      const top = Math.max(h * 0.34, textBottom);
      return {
        left: w * 0.035,
        top,
        width: w * 0.93,
        height: Math.max(80, h * 0.92 - top),
      };
    }
    const slotWidth = w * 0.67;
    return {
      left: w * this.state.x - slotWidth / 2,
      top: h * 0.065,
      width: slotWidth,
      height: h * 0.84,
    };
  }
  frameCamera() {
    const slot = this.modelSlot(),
      blend = this.motion.matches ? 1 : smoother((this.progress - 0.87) / 0.03);
    this.cameraDirection = directRoverCamera(
      this.camera,
      this.model,
      this.state,
      slot,
      { width: this.holder.clientWidth, height: this.holder.clientHeight },
      this.view,
      blend,
    );
    this.cameraSlot = slot;
  }
  updateCaptions() {
    const chapter = this.motion.matches ? 0 : this.state.chapter;
    this.panels.forEach((panel, i) => {
      const opacity = this.motion.matches
        ? i === 0
          ? 1
          : 0
        : captionOpacity(this.progress, i);
      panel.style.opacity = opacity;
      panel.style.visibility = opacity > 0.001 ? "visible" : "hidden";
      panel.inert = i !== chapter;
      panel.setAttribute("aria-hidden", String(i !== chapter));
    });
    if (this.stage !== chapter) this.showPart(null);
    this.stage = chapter;
    this.section.dataset.chapter = chapter;
    this.inspection.hidden = !this.inspectionEnabled;
    this.renderer.domElement.tabIndex = this.inspectionEnabled ? 0 : -1;
    this.section.classList.toggle("story-can-inspect", this.inspectionEnabled);
    this.section.querySelector(".story-scroll-cue").style.opacity =
      this.progress < 0.13 ? "1" : "0";
    if (!this.inspectionEnabled) {
      this.inspection.open = false;
      this.pointer = null;
      this.highlight(this.selected || null);
    }
  }
  updateAnnotations() {
    const rect = this.holder.getBoundingClientRect();
    this.annotations.forEach((label, i) => {
      const part = this.model.parts.find(
        (p) => p.key === label.dataset.roverPart,
      );
      if (!part) return;
      const start = Number(label.dataset.start),
        end = Number(label.dataset.end);
      let alpha =
        smoother((this.progress - start) / 0.015) *
        (1 - smoother((this.progress - (end - 0.015)) / 0.015));
      if (this.motion.matches) alpha = 0;
      const point = part.pivot
          .clone()
          .applyMatrix4(part.group.matrixWorld)
          .project(this.camera),
        x = ((point.x + 1) * rect.width) / 2,
        y = ((1 - point.y) * rect.height) / 2;
      if (
        point.z > 1 ||
        x < 5 ||
        x > rect.width - 25 ||
        y < rect.height * 0.12 ||
        y > rect.height * 0.88
      )
        alpha = 0;
      const panel = this.panels[this.stage].getBoundingClientRect();
      if (
        rect.left + x > panel.left - 90 &&
        rect.left + x < panel.right + 20 &&
        rect.top + y < panel.bottom + 30
      )
        alpha = 0;
      label.style.opacity = alpha;
      label.style.visibility = alpha > 0.05 ? "visible" : "hidden";
      label.style.left = `${Math.min(rect.width - 135, x + 12)}px`;
      label.style.top = `${Math.max(this.cameraSlot.top + 10, y - 10)}px`;
      label.tabIndex = alpha > 0.5 ? 0 : -1;
    });
  }
  hit(clientX, clientY) {
    if (!this.model) return null;
    const r = this.renderer.domElement.getBoundingClientRect();
    if (
      clientX < r.left ||
      clientX > r.right ||
      clientY < r.top ||
      clientY > r.bottom
    )
      return null;
    this.ndc.set(
      ((clientX - r.left) / r.width) * 2 - 1,
      (-(clientY - r.top) / r.height) * 2 + 1,
    );
    this.raycaster.setFromCamera(this.ndc, this.camera);
    const hit = this.raycaster
      .intersectObject(this.model.root, true)
      .find((hit) => hit.object.isMesh);
    return hit ? this.model.partFromObject(hit.object) : null;
  }
  highlight(part) {
    if (part === this.highlighted) return;
    this.highlightState?.forEach((saved, material) => {
      material.emissive.copy(saved.color);
      material.emissiveIntensity = saved.intensity;
    });
    this.highlightState = new Map();
    this.highlighted = part;
    if (part)
      for (const material of part.materials) {
        this.highlightState.set(material, {
          color: material.emissive.clone(),
          intensity: material.emissiveIntensity,
        });
        material.emissive.set(0x3c82a2);
        material.emissiveIntensity = 0.18;
      }
    this.invalidate();
  }
  showPart(part) {
    this.selected = part;
    this.selection.hidden = !part;
    if (part) {
      this.inspection.open = false;
      const copy = PART_COPY[part.key.split("-")[0]];
      this.selection.querySelector("strong").textContent =
        copy?.[0] || part.name;
      this.selection.querySelector("p").textContent =
        copy?.[1] || part.description;
    }
    this.select.value = part ? part.key.split("-")[0] : "";
    this.highlight(part);
  }
  overContent(target) {
    return (
      target instanceof Element &&
      !!target.closest(
        "a,button,summary,select,input,label,.story-caption,.story-selection,.story-inspection",
      )
    );
  }
  bindInput() {
    // Canvas pixels never intercept the page. Delegate input and capture only
    // when a ray really hits the model, leaving empty space and HTML alone.
    this.listen(window, "pointerdown", (e) => {
      if (!this.inspectionEnabled || e.button > 0 || this.overContent(e.target))
        return;
      const part = this.hit(e.clientX, e.clientY);
      if (!part) return;
      this.pointer = {
        id: e.pointerId,
        x: e.clientX,
        y: e.clientY,
        startX: e.clientX,
        startY: e.clientY,
        moved: false,
        part,
        type: e.pointerType,
      };
      if (e.pointerType === "mouse") e.preventDefault();
      this.renderer.domElement.focus({ preventScroll: true });
      this.sticky.setPointerCapture?.(e.pointerId);
    });
    this.listen(
      window,
      "pointermove",
      (e) => {
        if (!this.inspectionEnabled) return;
        if (this.pointer && this.pointer.id === e.pointerId) {
          const p = this.pointer,
            dx = e.clientX - p.x,
            dy = e.clientY - p.y,
            totalX = e.clientX - p.startX,
            totalY = e.clientY - p.startY;
          if (
            Math.hypot(totalX, totalY) > 6 &&
            (p.type !== "touch" || Math.abs(totalX) > Math.abs(totalY))
          )
            p.moved = true;
          if (p.moved) {
            this.view.yaw += dx * 0.007;
            this.view.pitch = THREE.MathUtils.clamp(
              this.view.pitch + dy * 0.003,
              -0.12,
              0.45,
            );
            this.invalidate();
          }
          p.x = e.clientX;
          p.y = e.clientY;
        } else if (e.pointerType === "mouse") {
          const part = this.overContent(e.target)
            ? null
            : this.hit(e.clientX, e.clientY);
          this.highlight(part || this.selected);
          this.sticky.classList.toggle("story-over-model", !!part);
        }
      },
      { passive: true },
    );
    this.listen(window, "pointerup", (e) => {
      if (this.pointer?.id === e.pointerId) {
        if (!this.pointer.moved) this.showPart(this.pointer.part);
        this.pointer = null;
      }
    });
    this.listen(window, "pointercancel", () => {
      this.pointer = null;
    });
    this.listen(this.renderer.domElement, "keydown", (e) => {
      if (!this.inspectionEnabled) return;
      if (
        [
          "ArrowLeft",
          "ArrowRight",
          "ArrowUp",
          "ArrowDown",
          "+",
          "=",
          "-",
          "0",
          "Escape",
        ].includes(e.key)
      )
        e.preventDefault();
      if (e.key === "ArrowLeft") this.view.yaw -= 0.12;
      if (e.key === "ArrowRight") this.view.yaw += 0.12;
      if (e.key === "ArrowUp")
        this.view.pitch = Math.max(-0.12, this.view.pitch - 0.08);
      if (e.key === "ArrowDown")
        this.view.pitch = Math.min(0.45, this.view.pitch + 0.08);
      if (e.key === "+" || e.key === "=") this.zoom(0.08);
      if (e.key === "-") this.zoom(-0.08);
      if (e.key === "0") this.resetView();
      if (e.key === "Escape") this.showPart(null);
      this.invalidate();
    });
    this.listen(this.select, "change", () =>
      this.showPart(
        this.model.parts.find(
          (p) =>
            p.key === this.select.value ||
            p.key.startsWith(this.select.value + "-"),
        ) || null,
      ),
    );
    this.listen(this.selection.querySelector("button"), "click", () =>
      this.showPart(null),
    );
    this.annotations.forEach((label) =>
      this.listen(label, "click", () =>
        this.showPart(
          this.model.parts.find((p) => p.key === label.dataset.roverPart),
        ),
      ),
    );
    this.section.querySelectorAll("[data-story-view]").forEach((button) =>
      this.listen(button, "click", () => {
        if (button.dataset.storyView === "reset") this.resetView();
        else this.zoom(button.dataset.storyView === "in" ? 0.08 : -0.08);
      }),
    );
  }
  zoom(delta) {
    this.view.zoom = THREE.MathUtils.clamp(this.view.zoom + delta, 0.85, 1.02);
    this.invalidate();
  }
  resetView() {
    this.view = { yaw: 0, pitch: 0, zoom: 1 };
    this.invalidate();
  }
  dispose() {
    this.alive = false;
    cancelAnimationFrame(this.frame);
    this.abortController.abort();
    this.listeners.forEach((remove) => remove());
    this.resizeObserver?.disconnect();
    this.intersectionObserver?.disconnect();
    this.highlight(null);
    this.model?.dispose();
    this.environment?.dispose();
    for (const object of [this.floor, this.grid, this.stars, this.marsGround]) {
      object?.geometry.dispose();
      object?.material.dispose();
    }
    this.renderer?.dispose();
    this.renderer?.domElement.remove();
  }
}
