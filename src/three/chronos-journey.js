import * as THREE from "three";
// DRACO_GLTF_CONFIG: three.js's own glTF decoder, which the build bundles.
import {
  DRACOLoader,
  DRACO_GLTF_CONFIG,
} from "three/examples/jsm/loaders/DRACOLoader.js";
import { GLTFLoader } from "three/examples/jsm/loaders/GLTFLoader.js";
import { setupAssemblyRenderer } from "./robot-assembly.js";
import { bindProduction } from "./journey-production.js";
import { loadHumanStory } from "./journey-human-story.js";
import { watchVisibility } from "./visibility.js";

const WORLD = new URL(
  "../assets/models/chronos/realism-v2/chronos_journey.glb",
  import.meta.url,
);
const CELL = new URL(
  "../assets/models/chronos/realism-v2/chronos_productive_system.glb",
  import.meta.url,
);
const clamp = THREE.MathUtils.clamp,
  lerp = THREE.MathUtils.lerp;
const smooth = (a, b, t) => {
  const v = clamp((t - a) / (b - a), 0, 1);
  return v * v * (3 - 2 * v);
};
const vec = (a) => new THREE.Vector3(...a);
const EYES = [
  [3.7, 1.85, 20.5],
  [3.7, 1.85, 18.6],
  [-5, 5, 18],
  [12, 1.8, 0],
  [24.8, 1.9, -5.4],
  [23.3, 2.0, -7.5],
  [22.3, 2.05, -1.0],
  [22.6, 2.0, -3.2],
  [35.8, 2.8, -3.0],
];
const LOOKS = [
  [1.4, 1.0, 17.6],
  [1.4, 1.0, 15.66],
  [-20, 1.7, 6],
  [14.6, 1.1, -4],
  [21.95, 1.0, -10.0],
  [21.95, 1.05, -10.3],
  [18.4, 1.0, -5.3],
  [20.9, 1.0, -7.4],
  [29.8, 1.1, -8.8],
];
const disposeRoot = (root) => {
  const geo = new Set(),
    mats = new Set(),
    tex = new Set();
  root?.traverse((o) => {
    if (o.geometry) geo.add(o.geometry);
    if (o.material)
      for (const m of Array.isArray(o.material) ? o.material : [o.material]) {
        mats.add(m);
        for (const v of Object.values(m)) if (v?.isTexture) tex.add(v);
      }
  });
  geo.forEach((g) => g.dispose());
  mats.forEach((m) => m.dispose());
  tex.forEach((t) => {
    t.dispose();
    t.image?.close?.();
  });
};

export class ChronosJourney {
  constructor(root) {
    this.root = root;
    root.journeyExperience = this;
    this.holder = root.querySelector(".journey-media");
    this.stage = root.querySelector(".journey-stage");
    this.chapters = [...root.querySelectorAll(".journey-chapter")];
    this.alive = true;
    this.visible = false;
    this.loaded = false;
    this.frames = 0;
    this.frame = 0;
    this.elapsed = 0;
    this.current = 0;
    this.target = 0;
    this.pointer = new THREE.Vector2();
    this.parallax = new THREE.Vector2();
    this.compact = matchMedia("(max-width:760px)");
    this.motion = matchMedia("(prefers-reduced-motion:reduce)");
    this.lowPower = navigator.hardwareConcurrency <= 4;
    this.abort = new AbortController();
    this.draco = new DRACOLoader()
      .setDecoderPath(DRACO_GLTF_CONFIG)
      .setWorkerLimit(this.lowPower ? 1 : 2);
    this.draco.preload();
    this.loader = new GLTFLoader().setDRACOLoader(this.draco);
    this.eyes = new THREE.CatmullRomCurve3(EYES.map(vec), false, "centripetal");
    this.looks = new THREE.CatmullRomCurve3(
      LOOKS.map(vec),
      false,
      "centripetal",
    );
    this.tick = this.tick.bind(this);
    this.resize = this.resize.bind(this);
    this.request = () => {
      this.measure();
      if (this.motion.matches && this.visible) this.draw();
      this.schedule();
    };
    this.preference = () => {
      this.configure();
      this.measure();
      this.current = this.target;
      this.draw();
      this.schedule();
    };
    this.move = (e) => {
      if (e.pointerType === "touch" || this.motion.matches) return;
      const r = this.stage.getBoundingClientRect();
      this.pointer.set(
        (e.clientX - r.left) / r.width - 0.5,
        (e.clientY - r.top) / r.height - 0.5,
      );
    };
    this.leave = () => this.pointer.set(0, 0);
    this.visibility = () => this.schedule();
    this.click = (e) => {
      const skip = e.target.closest("[data-journey-skip]");
      if (skip) {
        const el = document.querySelector("#home-content");
        if (el) {
          const height = document
            .querySelector(".header")
            .getBoundingClientRect().height;
          window.scrollTo({
            top: scrollY + el.getBoundingClientRect().top - height - 1,
            behavior: this.motion.matches ? "instant" : "smooth",
          });
          el.focus({ preventScroll: true });
        }
        return;
      }
      const go = e.target.closest("[data-journey-go]");
      if (go) this.go(Number(go.dataset.journeyGo));
    };
    root.addEventListener("click", this.click);
    this.stage.addEventListener("pointermove", this.move);
    this.stage.addEventListener("pointerleave", this.leave);
    window.addEventListener("scroll", this.request, { passive: true });
    window.addEventListener("resize", this.request);
    document.addEventListener("visibilitychange", this.visibility);
    this.motion.addEventListener("change", this.preference);
    this.observeVisibility();
    this.resizeObserver = new ResizeObserver(this.resize);
    this.resizeObserver.observe(this.holder);
    this.configure();
    this.measure();
    this.updateText();
    this.ready = this.loadWorld();
  }
  configure() {
    this.root.classList.toggle(
      "journey-enhanced",
      !this.motion.matches && !this.failed,
    );
    this.root.classList.toggle(
      "journey-reduced",
      this.motion.matches && !this.failed,
    );
    this.resize();
    this.updateText();
  }
  observeVisibility() {
    this.observer?.disconnect();
    this.visibilityMargin =
      Math.round(
        document.querySelector(".header")?.getBoundingClientRect().height || 92,
      ) + 8;
    this.observer = watchVisibility(
      this.holder,
      { rootMargin: `-${this.visibilityMargin}px 0px 0px 0px` },
      (visible) => {
        this.visible = visible;
        this.schedule();
      },
    );
  }
  measure() {
    const height = Math.round(
      document.querySelector(".header")?.getBoundingClientRect().height || 92,
    );
    if (this.root.style.getPropertyValue("--journey-header") !== height + "px")
      this.root.style.setProperty("--journey-header", height + "px");
    if (this.observer && this.visibilityMargin !== height + 8)
      this.observeVisibility();
    if (this.motion.matches || this.failed) {
      this.target = 4;
      return;
    }
    const r = this.root.getBoundingClientRect();
    this.target = clamp(
      ((height - r.top) / Math.max(1, r.height - this.stage.clientHeight)) * 4,
      0,
      4,
    );
  }
  go(index) {
    if (this.motion.matches || this.failed) {
      this.chapters[index].scrollIntoView({
        behavior: "instant",
        block: "center",
      });
      return;
    }
    const r = this.root.getBoundingClientRect(),
      header =
        parseFloat(
          getComputedStyle(this.root).getPropertyValue("--journey-header"),
        ) || 92;
    window.scrollTo({
      top:
        scrollY +
        r.top -
        header +
        ((r.height - this.stage.clientHeight) * index) / 4,
      behavior: "smooth",
    });
  }
  async decode(bytes, path) {
    this.decoding = (this.decoding || 0) + 1;
    try {
      return await this.loader.parseAsync(bytes, path);
    } finally {
      this.decoding--;
      if ((!this.alive || this.failed) && !this.decoding) this.draco.dispose();
    }
  }
  prepareMaterials(root) {
    const limit = Math.min(
      8,
      this.renderer?.capabilities.getMaxAnisotropy() || 4,
    );
    root.traverse((o) => {
      if (o.isMesh && /glass|glazing/i.test(o.material?.name || ""))
        o.castShadow = false;
      for (const mat of o.material
        ? Array.isArray(o.material)
          ? o.material
          : [o.material]
        : []) {
        for (const key of ["map", "normalMap", "roughnessMap", "metalnessMap"])
          if (mat[key]) mat[key].anisotropy = limit;
      }
    });
  }
  async parse(url) {
    const r = await fetch(url, { signal: this.abort.signal });
    if (!r.ok) throw new Error("Journey asset unavailable");
    return (await this.decode(await r.arrayBuffer(), new URL(".", url).href))
      .scene;
  }
  async loadWorld() {
    let model;
    try {
      const assets = await Promise.allSettled([
        this.parse(WORLD),
        loadHumanStory(this),
      ]);
      if (assets.some((r) => r.status === "rejected")) {
        assets.forEach((r, i) => {
          if (r.status === "fulfilled") {
            if (i === 0) disposeRoot(r.value);
            else if (r.value) {
              disposeRoot(r.value.root);
              r.value.dispose();
            }
          }
        });
        throw new Error("Story assets unavailable");
      }
      model = assets[0].value;
      this.humanStory = assets[1].value;
      if (!this.alive) {
        disposeRoot(model);
        if (this.humanStory) {
          disposeRoot(this.humanStory.root);
          this.humanStory.dispose();
          this.humanStory = null;
        }
        return;
      }
      this.model = model;
      this.parts = new Map();
      this.rest = new Map();
      this.meshes = [];
      model.traverse((o) => {
        if (o.userData.moving_assembly) {
          this.parts.set(o.name, o);
          this.rest.set(o.uuid, {
            p: o.position.clone(),
            q: o.quaternion.clone(),
          });
        }
        if (o.isMesh) {
          o.castShadow = true;
          o.receiveShadow = true;
          this.meshes.push(o);
        }
      });
      for (const name of [
        "Commercial_City",
        "University_Campus",
        "Institution_Framework",
        "Trading_Vessel",
        "Chronos_Physical_Sign",
      ])
        if (!this.parts.has(name))
          throw new Error("Journey hierarchy missing " + name);
      this.loaded = true;
      this.root.dataset.journeyLoaded = "true";
      this.schedule();
    } catch {
      if (this.alive) {
        if (model && !this.model) disposeRoot(model);
        this.fail();
      }
    }
  }
  async loadProduction() {
    if (this.detailPromise || !this.alive) return;
    this.root.dataset.detailState = "loading";
    this.detailPromise = (async () => {
      let model;
      try {
        model = await this.parse(CELL);
        if (!this.alive) {
          disposeRoot(model);
          return;
        }
        this.prepareMaterials(model);
        this.production = bindProduction(model);
        model.position.set(18, 0.08, -7.0);
        model.scale.setScalar(1.6);
        this.scene?.add(model);
        const prototype = this.production.parts
          .get("Workpiece_Tray")
          .clone(true);
        prototype.name = "Physical_Prototype";
        prototype.position.set(
          (22.5 - 18) / 1.6,
          (0.932 - 0.08) / 1.6,
          (-10.3 + 7) / 1.6,
        );
        prototype.scale.setScalar(1 / 1.6);
        model.add(prototype);
        this.prototypeModel = prototype;
        this.prototypeFolds = [];
        prototype.traverse((o) => {
          if (o.userData.fold_axis_three)
            this.prototypeFolds.push({ node: o, rest: o.quaternion.clone() });
        });
        this.humanStory?.buildOutputs(this.production);
        this.root.dataset.detailState = "ready";
        this.draw();
      } catch {
        if (!this.alive) return;
        if (model) disposeRoot(model);
        this.root.dataset.detailState = "unavailable";
        const el = this.root.querySelector(".journey-loading");
        el.hidden = false;
        el.textContent =
          "The detailed production study is unavailable. The institutional story and navigation remain available.";
      }
    })();
    return this.detailPromise;
  }
  setup() {
    try {
      if (!window.WebGL2RenderingContext) throw new Error("WebGL unavailable");
      setupAssemblyRenderer(this);
      this.floor.visible = false;
      this.grid.visible = false;
      this.scene.add(this.model);
      if (this.humanStory) this.scene.add(this.humanStory.root);
      this.prepareMaterials(this.model);
      this.prepareMaterials(this.humanStory.root);
      this.scene.background = new THREE.Color(0x0a1723);
      this.scene.fog = new THREE.FogExp2(0x0a1723, 0.014);
      this.scene.environmentIntensity = 0.55;
      this.camera.near = 0.08;
      this.camera.far = 240;
      this.key = this.scene.children.find(
        (o) => o.isDirectionalLight && o.castShadow,
      );
      this.fill = this.scene.children.find(
        (o) => o.isDirectionalLight && !o.castShadow,
      );
      this.hemi = this.scene.children.find((o) => o.isHemisphereLight);
      this.key.shadow.mapSize.set(
        this.lowPower ? 1024 : 2048,
        this.lowPower ? 1024 : 2048,
      );
      Object.assign(this.key.shadow.camera, {
        left: -16,
        right: 16,
        top: 16,
        bottom: -16,
        near: 0.5,
        far: 80,
      });
      this.key.shadow.camera.updateProjectionMatrix();
      this.key.shadow.normalBias = 0.006;
      this.key.shadow.bias = -0.00008;
      this.scene.add(this.key.target);
      this.fill.position.set(15, 14, -6);
      this.fill.intensity = 0.75;
      this.fill.color.set(0x83afca);
      this.hemi.intensity = 0.8;
      this.hemi.groundColor.set(0x142631);
      this.rim = new THREE.DirectionalLight(0xadc9df, 0.65);
      this.scene.add(this.rim, this.rim.target);
      this.practical = new THREE.SpotLight(
        0xffe3b5,
        28,
        12,
        Math.PI / 3,
        0.75,
        2,
      );
      this.scene.add(this.practical, this.practical.target);
      this.renderer.shadowMap.enabled = !this.compact.matches && !this.lowPower;
      this.buildWater();
      this.buildFlows();
      this.buildDesignScreens();
      this.renderer.domElement.removeAttribute("tabindex");
      this.renderer.domElement.setAttribute("aria-hidden", "true");
      this.root.dataset.journeyReady = "true";
      this.root.querySelector(".journey-loading").hidden = true;
      this.resize();
    } catch {
      this.fail();
    }
  }
  buildWater() {
    const mat = new THREE.MeshStandardMaterial({
      color: 0x243b49,
      metalness: 0.43,
      roughness: 0.34,
      envMapIntensity: 0.7,
    });
    this.waterTime = { value: 0 };
    mat.onBeforeCompile = (shader) => {
      shader.uniforms.journeyTime = this.waterTime;
      const declaration = "uniform float journeyTime;\n";
      shader.vertexShader = declaration + shader.vertexShader;
      shader.vertexShader = shader.vertexShader.replace(
        "#include <beginnormal_vertex>",
        "#include <beginnormal_vertex>\nobjectNormal = normalize(vec3(-.0068*cos(position.x*.17+journeyTime*.22),-.0075*cos(position.y*.30-journeyTime*.16),1.));",
      );
      shader.vertexShader = shader.vertexShader.replace(
        "#include <begin_vertex>",
        "#include <begin_vertex>\ntransformed.z += .04*sin(position.x*.17+journeyTime*.22)+.025*sin(position.y*.30-journeyTime*.16);",
      );
    };
    const water = new THREE.Mesh(
      new THREE.PlaneGeometry(220, 120, 80, 44),
      mat,
    );
    water.rotation.x = -Math.PI / 2;
    water.position.set(0, -0.43, 66);
    this.scene.add(water);
    this.water = water;
  }
  buildFlows() {
    const make = (points) =>
      new THREE.CatmullRomCurve3(points.map(vec), false, "centripetal");
    this.importRoute = make([
      [-29, 0.15, 8],
      [-22, 0.15, 5],
      [-16, 0.15, 3.5],
      [-13, 0.15, 0.1],
      [-13, 0.15, -0.8],
    ]);
    this.exportRoute = make([
      [19, 0.15, -7],
      [25, 0.15, -4],
      [24, 0.15, 3.5],
      [5, 0.15, 3.5],
      [-15, 0.15, 3.5],
      [-26, 0.15, 9.8],
    ]);
    this.supplyRoutes = [
      make([
        [19, 0.15, -7],
        [24, 0.15, -3],
        [32, 0.15, -3],
        [32, 0.15, -7],
      ]),
      make([
        [32, 0.15, -7],
        [41, 0.15, -9],
        [41, 0.15, -18],
        [37, 0.15, -19],
      ]),
    ];
    this.routes = new THREE.Group();
    this.scene.add(this.routes);
    const geometry = new THREE.SphereGeometry(0.075, 8, 6),
      material = new THREE.MeshStandardMaterial({
        color: 0xb9c9d2,
        metalness: 0.3,
        roughness: 0.4,
      });
    this.signals = [
      this.importRoute,
      this.exportRoute,
      ...this.supplyRoutes,
    ].map((curve) => {
      const line = new THREE.Mesh(
        new THREE.TubeGeometry(curve, 64, 0.012, 4, false),
        new THREE.MeshBasicMaterial({
          color: 0x6a8fa2,
          transparent: true,
          opacity: 0.35,
        }),
      );
      this.routes.add(line);
      const dot = new THREE.Mesh(geometry, material);
      this.routes.add(dot);
      return { curve, line, dot };
    });
  }
  buildDesignScreens() {
    const canvas = document.createElement("canvas");
    canvas.width = 640;
    canvas.height = 400;
    const c = canvas.getContext("2d");
    c.fillStyle = "#10212c";
    c.fillRect(0, 0, 640, 400);
    c.strokeStyle = "#243b49";
    c.lineWidth = 1;
    for (let x = 24; x < 640; x += 28) {
      c.beginPath();
      c.moveTo(x, 54);
      c.lineTo(x, 350);
      c.stroke();
    }
    for (let y = 70; y < 350; y += 28) {
      c.beginPath();
      c.moveTo(20, y);
      c.lineTo(620, y);
      c.stroke();
    }
    c.fillStyle = "#e3ecef";
    c.font = "19px monospace";
    c.fillText("MODULE / DESIGN STUDY", 24, 32);
    c.fillStyle = "#87a9bd";
    c.font = "13px monospace";
    c.fillText("300 x 220 x 55 mm / schematic", 24, 380);
    const lines = [
      [
        [155, 246],
        [390, 286],
        [510, 205],
        [275, 165],
        [155, 246],
      ],
      [
        [155, 246],
        [155, 166],
        [275, 90],
        [275, 165],
      ],
      [
        [390, 286],
        [390, 206],
        [510, 125],
        [510, 205],
      ],
      [
        [155, 166],
        [390, 206],
        [510, 125],
        [275, 90],
      ],
      [
        [275, 165],
        [390, 206],
      ],
    ];
    c.lineWidth = 3;
    for (const points of lines) {
      c.strokeStyle = "#a9c6d6";
      c.beginPath();
      points.forEach(([x, y], i) => (i ? c.lineTo(x, y) : c.moveTo(x, y)));
      c.stroke();
    }
    c.strokeStyle = "#9c3231";
    c.lineWidth = 5;
    c.beginPath();
    c.moveTo(155, 166);
    c.lineTo(390, 206);
    c.lineTo(510, 125);
    c.stroke();
    const texture = new THREE.CanvasTexture(canvas);
    texture.colorSpace = THREE.SRGBColorSpace;
    const material = new THREE.MeshBasicMaterial({
      map: texture,
      toneMapped: false,
    });
    for (let i = 0; i < 3; i++) {
      const screen = new THREE.Mesh(
        new THREE.PlaneGeometry(0.445, 0.27),
        material,
      );
      screen.position.set(0, 1.075 * 1.14, -0.177);
      this.parts.get("Organized_Workstation_" + i).add(screen);
    }
  }
  updateText() {
    if (!this.chapters) return;
    const simple = this.motion.matches || this.failed;
    this.chapters.forEach((el, i) => {
      const d = Math.abs(this.current - i),
        opacity = 1 - smooth(0.3, 0.5, d),
        active = simple || i === Math.round(this.current);
      el.dataset.active = String(active);
      el.style.setProperty("--chapter-opacity", simple ? 1 : opacity);
      el.setAttribute("aria-hidden", String(!active));
      el.inert = !active;
    });
    const index = Math.round(this.current);
    this.root
      .querySelectorAll(".journey-nav [data-journey-go]")
      .forEach((el) => {
        if (Number(el.dataset.journeyGo) === index)
          el.setAttribute("aria-current", "step");
        else el.removeAttribute("aria-current");
      });
    this.root.style.setProperty("--journey-progress", this.current / 4);
  }
  pose(progress, time = this.elapsed) {
    if (!this.model) return;
    const p = clamp(progress, 0, 4),
      still = this.motion.matches,
      part = (name) => this.parts.get(name);
    for (const o of this.parts.values()) {
      const rest = this.rest.get(o.uuid);
      o.position.copy(rest.p);
      o.quaternion.copy(rest.q);
      o.visible = true;
    }
    const framework = part("Institution_Framework"),
      organized = smooth(1.48, 2.55, p);
    framework.visible = p > 1.43;
    // Portal beams and their attached physical sign persist once installed.
    const sign = part("Chronos_Physical_Sign");
    sign.visible = p > 1.95;
    for (let i = 0; i < 3; i++) {
      const departing = part("Departing_Expertise_" + i),
        loss = smooth(0.83 + i * 0.07, 1.6 + i * 0.04, p);
      departing.position.z += 4 * smooth(0, 0.4, loss);
      departing.position.x -= 12 * smooth(0.3, 1, loss);
      departing.rotation.y = (-Math.PI / 2) * smooth(0.3, 0.65, loss);
      departing.visible = p < 2.05 && loss < 0.98;
      const bench = part("Organized_Workstation_" + i),
        settle = smooth(1.53 + i * 0.04, 1.88 + i * 0.03, p);
      bench.visible = p > 1.48 + i * 0.06;
      bench.position.x -= (1 - settle) * (4 + i * 1.2);
      bench.position.y += (1 - settle) * 0.4;
      const team = part("Institution_Team_" + i);
      team.visible = p > 1.7 + i * 0.06;
      team.position.x += (1 - settle) * (3 - i * 2) + (i === 2 ? 1 : 0);
      team.position.z += (1 - settle) * 2;
      const enterprise = part("Future_Enterprise_" + i),
        build = smooth(3.3 + i * 0.13, 3.75 + i * 0.11, p);
      enterprise.visible = p > 3.27 + i * 0.13;
      enterprise.position.y += (1 - build) * 0.8;
    }
    for (const node of this.parts.values()) {
      if (node.userData.walk_owner) {
        const owner = node.userData.walk_owner,
          departing = owner.startsWith("Departing"),
          index = Number(owner.slice(-1)),
          amount = departing
            ? smooth(0.83 + index * 0.07, 1.6 + index * 0.04, p)
            : smooth(1.53 + index * 0.09, 2.35 + index * 0.07, p);
        if (amount > 0.02 && amount < 0.98 && !still)
          node.rotateX(Math.sin(amount * 18) * 0.1 * node.userData.walk_sign);
      }
      if (node.userData.assembly_owner) {
        const lab = node.userData.assembly_owner === "Institution_Framework",
          index = node.userData.assembly_index,
          enterprise = Number(node.userData.assembly_owner.slice(-1)),
          start = lab ? 1.45 : 3.27 + enterprise * 0.13,
          step = lab ? 0.018 : 0.007,
          span = lab ? 0.48 : 0.22,
          progress = smooth(
            start + index * step,
            start + span + index * step,
            p,
          );
        node.visible = p >= start + index * step;
        node.position.y += (1 - progress) * 0.55;
      }
    }
    part("Unfinished_Project").visible = true;
    // Port/city remain part of the same world; far-away geometry is culled in the
    // close laboratory shots and returns for the final pullback.
    part("Commercial_City").visible = (p > 0.6 && p < 1.75) || p > 3.55;
    part("Import_Port").visible = (p > 0.6 && p < 1.65) || p > 3.6;
    part("Trading_Vessel").visible = (p > 0.6 && p < 1.65) || p > 3.6;
    const vessel = part("Trading_Vessel");
    vessel.position.x +=
      p < 1.4 ? -(1 - smooth(0, 0.65, p)) * 6 : smooth(3.6, 4, p) * 8;
    for (let i = 0; i < 9; i++) {
      const cargo = part("Flow_Pallet_" + i);
      let route, phase;
      if (i < 5) {
        cargo.visible = p > 0.6 && p < 1.65;
        route = this.importRoute;
        phase = (time * 0.055 + i * 0.19 + p * 0.21) % 1;
      } else if (i < 7) {
        cargo.visible = p > 3.65;
        route = this.exportRoute;
        phase = (time * 0.022 + (i - 5) * 0.41 + smooth(3.65, 4, p) * 0.8) % 1;
      } else {
        cargo.visible = p > 3.52 + (i - 7) * 0.13;
        route = this.supplyRoutes[i - 7];
        phase = (time * 0.04 + smooth(3.4, 4, p) * 0.75) % 1;
      }
      if (route) {
        cargo.position.copy(route.getPoint(phase));
        const tangent = route.getTangent(phase);
        cargo.rotation.y = Math.atan2(tangent.x, tangent.z);
      }
    }
    this.signals?.forEach((signal, i) => {
      const show = i === 0 ? p > 0.6 && p < 1.65 : i === 1 ? p > 3.65 : p > 3.5;
      signal.line.visible = signal.dot.visible = show;
      signal.dot.position.copy(
        signal.curve.getPoint((time * 0.08 + i * 0.27) % 1),
      );
    });
    if (this.production) {
      const t = this.humanStory ? this.humanStory.productionTime(p) : 14;
      this.production.model.visible = p > 1.48;
      this.production.pose(t, still && p >= 3);
      this.production.parts.get("Workshop_Structure").visible = false;
      this.productionTime = t;
      this.prototypeModel.visible = p > 2.23;
      for (const { node, rest } of this.prototypeFolds) {
        node.quaternion.copy(rest);
        const axis =
          node.userData.fold_axis_three === "Z"
            ? new THREE.Vector3(0, 0, 1)
            : new THREE.Vector3(1, 0, 0);
        node.rotateOnAxis(
          axis,
          (node.userData.fold_sign * (smooth(2.25, 2.63, p) - 1) * Math.PI) / 2,
        );
      }
    }
    this.worldState = {
      progress: p,
      dispersal: smooth(0.83, 1.7, p),
      organization: organized,
      enterprises: [0, 1, 2].map((i) =>
        smooth(3.3 + i * 0.13, 3.75 + i * 0.11, p),
      ),
    };
    this.humanStory?.pose(p, time, still);
    this.model.updateMatrixWorld(true);
  }
  fitCamera() {
    const p = this.motion.matches ? 4 : this.current,
      point = this.eyes.getPoint(p / 4),
      look = this.looks.getPoint(p / 4);
    this.parallax.lerp(this.pointer, 0.065);
    if (this.compact.matches) {
      point.sub(look).multiplyScalar(1.35).add(look);
    }
    point.x += this.motion.matches ? 0 : this.parallax.x * 0.5;
    point.y += this.motion.matches ? 0 : this.parallax.y * 0.24;
    this.camera.fov = this.compact.matches ? 49 : 43;
    this.camera.position.copy(point);
    this.camera.lookAt(look);
    this.camera.updateProjectionMatrix();
    this.camera.projectionMatrix.elements[8] = this.compact.matches ? 0 : -0.32;
    this.camera.projectionMatrix.elements[9] = this.compact.matches ? 0.3 : 0;
    this.camera.projectionMatrixInverse
      .copy(this.camera.projectionMatrix)
      .invert();
    this.camera.updateMatrixWorld(true);
    this.cameraTarget = look;
    this.key.target.position.copy(look);
    const keyOffset = new THREE.Vector3(-12, 4.5, 8).lerp(
      new THREE.Vector3(-15, 24, 16),
      smooth(0.55, 0.95, p),
    );
    this.key.position.copy(look).add(keyOffset);
    const warmth = smooth(1.5, 3.8, p);
    this.key.color
      .copy(new THREE.Color(0xc7deef))
      .lerp(new THREE.Color(0xfff3de), warmth);
    this.key.intensity = lerp(3.1, 3.8, warmth);
    this.renderer.toneMappingExposure = lerp(0.86, 1.08, warmth);
    this.rim.position.copy(look).add(new THREE.Vector3(5, 4, -6));
    this.rim.target.position.copy(look);
    this.rim.intensity = lerp(0.65, 0.9, warmth);
    this.practical.position.copy(look).add(new THREE.Vector3(-0.8, 3.5, 0.8));
    this.practical.target.position.copy(look);
    this.practical.intensity = p > 0.65 && p < 1.5 ? 0 : lerp(20, 32, warmth);
    const span = p < 0.65 ? 7 : p < 1.5 ? 16 : p < 3.5 ? 9 : 11;
    if (this.shadowSpan !== span) {
      this.shadowSpan = span;
      Object.assign(this.key.shadow.camera, {
        left: -span,
        right: span,
        top: span,
        bottom: -span,
      });
      this.key.shadow.camera.updateProjectionMatrix();
    }
    this.scene.fog.density = lerp(0.014, 0.007, smooth(2, 4, p));
    this.scene.background
      .copy(new THREE.Color(0x0a1723))
      .lerp(new THREE.Color(0x183343), smooth(3.5, 4, p));
    this.scene.fog.color.copy(this.scene.background);
  }
  schedule() {
    // Until the scene has loaded, the chapters follow the scroll position
    // directly, so their text and navigation work before the 3D does. The
    // first frame then starts from there.
    if (this.alive && !this.loaded && !this.failed) {
      this.current = this.target;
      this.updateText();
    }
    const active =
      this.alive && this.loaded && this.visible && !document.hidden;
    if (active && !this.renderer && !this.failed) this.setup();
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
    if (time - (this.lastRender || 0) >= 1000 / (this.lowPower ? 24 : 30)) {
      const dt = this.lastTick
        ? Math.min(0.065, (time - this.lastTick) / 1000)
        : 0;
      this.lastTick = time;
      this.lastRender = time;
      this.elapsed += dt;
      this.current = lerp(this.current, this.target, 1 - Math.exp(-dt * 9));
      if (Math.abs(this.current - this.target) < 0.0005)
        this.current = this.target;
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
      Math.min(
        devicePixelRatio,
        this.lowPower ? 1 : this.compact.matches ? 1.25 : 1.5,
      ),
    );
    this.renderer.setSize(this.width, this.height, false);
    this.camera.aspect = this.width / this.height;
    this.renderer.shadowMap.enabled = !this.compact.matches && !this.lowPower;
    this.draw();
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
    if (this.motion.matches) this.current = 4;
    if ((this.current > 1.25 || this.motion.matches) && !this.detailPromise)
      this.loadProduction();
    this.pose(this.current);
    this.fitCamera();
    this.waterTime.value = this.motion.matches ? 0 : this.elapsed;
    this.updateText();
    this.renderer.render(this.scene, this.camera);
    this.frames++;
  }
  fail() {
    this.failed = true;
    this.root.classList.remove("journey-enhanced", "journey-reduced");
    this.root.classList.add("journey-fallback");
    this.root.dataset.journeyReady = "fallback";
    this.release();
    this.updateText();
    const el = this.root.querySelector(".journey-loading");
    el.hidden = false;
    el.textContent =
      "The 3D view is unavailable. Read the complete story below, or continue to Chronos.";
  }
  release() {
    if (!this.decoding) this.draco?.dispose();
    disposeRoot(this.model);
    disposeRoot(this.production?.model);
    disposeRoot(this.humanStory?.root);
    this.humanStory?.dispose();
    disposeRoot(this.water);
    disposeRoot(this.routes);
    this.environment?.dispose();
    this.floor?.geometry.dispose();
    this.floor?.material.dispose();
    this.grid?.geometry.dispose();
    this.grid?.material.dispose();
    this.scene?.traverse((o) => {
      if (o.isLight) o.dispose?.();
    });
    this.scene?.clear();
    this.renderer?.dispose();
    this.renderer?.domElement.remove();
    this.model = null;
    this.production = null;
    this.humanStory = null;
    this.prototypeModel = null;
    this.prototypeFolds = [];
    this.parts = null;
    this.rest = null;
    this.meshes = [];
    this.water = null;
    this.routes = null;
    this.signals = null;
    this.scene = null;
    this.renderer = null;
    this.camera = null;
    this.key = null;
    this.fill = null;
    this.hemi = null;
    this.environment = null;
    this.rim = null;
    this.practical = null;
  }
  dispose() {
    this.alive = false;
    this.abort.abort();
    cancelAnimationFrame(this.frame);
    this.frame = 0;
    this.observer?.disconnect();
    this.resizeObserver?.disconnect();
    this.root.removeEventListener("click", this.click);
    this.stage.removeEventListener("pointermove", this.move);
    this.stage.removeEventListener("pointerleave", this.leave);
    window.removeEventListener("scroll", this.request);
    window.removeEventListener("resize", this.request);
    document.removeEventListener("visibilitychange", this.visibility);
    this.motion.removeEventListener("change", this.preference);
    this.release();
    delete this.root.journeyExperience;
  }
}
