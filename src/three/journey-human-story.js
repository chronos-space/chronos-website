import * as THREE from "three";

// Each model is named in full so the build finds it and gives it a hashed name.
const MODELS = {
  "human_story_environment.glb": new URL(
    "../assets/models/chronos/realism-v2/human_story_environment.glb",
    import.meta.url,
  ),
  "hero_character.glb": new URL(
    "../assets/models/chronos/realism-v2/hero_character.glb",
    import.meta.url,
  ),
  "colleague_character.glb": new URL(
    "../assets/models/chronos/realism-v2/colleague_character.glb",
    import.meta.url,
  ),
};
const s = (a, b, t) => {
  const x = THREE.MathUtils.clamp((t - a) / (b - a), 0, 1);
  return x * x * (3 - 2 * x);
};
const v = (x, y, z) => new THREE.Vector3(x, y, z);

function cloneRig(source) {
  const clone = source.clone(true),
    original = [],
    copies = [];
  source.traverse((o) => original.push(o));
  clone.traverse((o) => copies.push(o));
  const map = new Map(original.map((o, i) => [o, copies[i]]));
  for (let i = 0; i < original.length; i++)
    if (original[i].isSkinnedMesh) {
      const mesh = copies[i];
      mesh.skeleton = original[i].skeleton.clone();
      mesh.skeleton.bones = original[i].skeleton.bones.map((b) => map.get(b));
      mesh.bindMatrix.copy(original[i].bindMatrix);
      mesh.bind(mesh.skeleton, mesh.bindMatrix);
    }
  return clone;
}

class Actor {
  constructor(gltf, name, tint) {
    this.root = cloneRig(gltf.scene);
    this.root.name = name;
    this.mixer = new THREE.AnimationMixer(this.root);
    this.actions = new Map();
    this.meshes = [];
    for (const clip of gltf.animations) {
      const kind = clip.name.split("_").at(-1),
        action = this.mixer.clipAction(clip);
      action.setLoop(
        kind === "PauseTurn" ? THREE.LoopOnce : THREE.LoopRepeat,
        Infinity,
      );
      action.clampWhenFinished = true;
      this.actions.set(kind, action);
    }
    this.root.traverse((o) => {
      if (!o.isMesh) return;
      this.meshes.push(o);
      o.castShadow = true;
      o.receiveShadow = true;
      if (tint && /overshirt/i.test(o.material.name)) {
        o.material = o.material.clone();
        o.material.color.set(tint);
        if (o.material.map) {
          const source = new THREE.Color(
            gltf.scene.getObjectByName("Hero_Character") ? 0x243b49 : 0x71787d,
          );
          o.material.color.r /= source.r;
          o.material.color.g /= source.g;
          o.material.color.b /= source.b;
        }
      }
    });
  }
  play(kind, time, props = [], blend) {
    const action = this.actions.get(kind) || this.actions.get("Idle");
    // Evaluate clip times/weights directly: scrubbing backwards reproduces the
    // same crossfade without history-dependent AnimationAction fade timers.
    for (const candidate of this.actions.values()) {
      candidate.enabled = false;
      candidate.setEffectiveWeight(0);
    }
    const evaluate = (clip, seconds, weight) => {
      clip.play();
      clip.enabled = true;
      clip.paused = true;
      const duration = clip.getClip().duration;
      clip.time =
        clip.loop === THREE.LoopOnce
          ? Math.min(Math.max(0, seconds), duration - 0.00001)
          : Math.max(0, seconds) % duration;
      clip.setEffectiveWeight(weight);
    };
    const weight = blend ? THREE.MathUtils.clamp(blend.weight, 0, 1) : 0;
    if (weight) evaluate(this.actions.get(blend.from), blend.time, weight);
    evaluate(action, time, 1 - weight);
    this.action = action;
    this.mixer.update(0);
    this.meshes.forEach((mesh) => {
      const role = mesh.userData.character_part || "body";
      mesh.visible = role === "body" || props.includes(role);
    });
    this.clip = kind;
    this.time = time;
    this.root.updateMatrixWorld(true);
  }
  luggageOnly() {
    this.meshes.forEach(
      (mesh) => (mesh.visible = mesh.userData.character_part === "luggage"),
    );
  }
  dispose() {
    this.mixer.stopAllAction();
    this.mixer.uncacheRoot(this.root);
  }
}

export async function loadHumanStory(journey) {
  async function gltf(file) {
    const url = MODELS[file];
    const r = await fetch(url, { signal: journey.abort.signal });
    if (!r.ok) throw new Error("Human story asset unavailable");
    return journey.decode(await r.arrayBuffer(), new URL(".", url).href);
  }
  const settled = await Promise.allSettled([
    gltf("human_story_environment.glb"),
    gltf("hero_character.glb"),
  ]);
  const cleanup = (g) =>
    g?.scene.traverse((o) => {
      o.geometry?.dispose();
      if (o.material)
        for (const m of Array.isArray(o.material) ? o.material : [o.material])
          m.dispose();
    });
  if (settled.some((r) => r.status === "rejected")) {
    settled.forEach((r) => {
      if (r.status === "fulfilled") cleanup(r.value);
    });
    throw new Error("Human story could not load");
  }
  const environment = settled[0].value,
    hero = settled[1].value;
  if (!journey.alive) {
    cleanup(environment);
    cleanup(hero);
    return null;
  }
  return new HumanStory(journey, environment, hero, gltf);
}

class HumanStory {
  constructor(journey, environment, hero, loader) {
    this.journey = journey;
    this.loader = loader;
    this.root = new THREE.Group();
    this.root.name = "Human_Centered_Story";
    this.environment = environment.scene;
    this.root.add(this.environment);
    this.parts = new Map();
    this.environment.traverse((o) => {
      if (o.userData.moving_assembly) this.parts.set(o.name, o);
      if (o.isMesh) {
        o.castShadow = true;
        o.receiveShadow = true;
      }
    });
    this.sourceHero = hero;
    this.actors = [];
    this.hero = this.actor(hero, "Recurring_Graduate");
    this.companion = this.actor(hero, "Farewell_Companion", 0x6f7b83);
    this.traveller = this.actor(hero, "Other_Departing_Graduate", 0x536773);
    this.stowed = this.actor(hero, "Luggage_At_Lab");
    this.colleagues = [];
    this.outputs = [];
  }
  actor(gltf, name, tint) {
    const actor = new Actor(gltf, name, tint);
    this.actors.push(actor);
    this.root.add(actor.root);
    return actor;
  }
  async requestColleagues() {
    if (this.colleaguePromise) return;
    this.colleaguePromise = (async () => {
      let asset;
      try {
        asset = await this.loader("colleague_character.glb");
        if (!this.journey.alive) {
          asset.scene.traverse((o) => {
            o.geometry?.dispose();
            o.material?.dispose();
          });
          return;
        }
        this.journey.prepareMaterials(asset.scene);
        this.sourceColleague = asset;
        for (const [name, tint] of [
          ["Design_Partner", 0x71787d],
          ["Production_Technician", 0x475d69],
          ["Maintenance_Specialist", 0x8b4e48],
          ["Technical_Mentor", 0x71787d],
          ["Supplier", 0x465c6b],
        ])
          this.colleagues.push(this.actor(asset, name, tint));
        this.journey.root.dataset.charactersReady = "true";
        this.journey.draw();
      } catch {
        if (this.journey.alive)
          this.journey.root.dataset.charactersReady = "limited";
      }
    })();
    return this.colleaguePromise;
  }
  buildOutputs(rig) {
    this.outputRig = rig;
    for (let i = 0; i < 3; i++) {
      const output = new THREE.Group();
      output.name = "Repeated_Finished_Product_" + i;
      const tray = rig.parts.get("Workpiece_Tray").clone(true);
      tray.position.set(0, 0, 0);
      tray.quaternion.identity();
      output.add(tray);
      const lid = rig.parts.get("Cover_Shuttle").clone(true);
      lid.position.set(0, 0.059, 0);
      lid.quaternion.identity();
      output.add(lid);
      output.scale.setScalar(1.6);
      output.position.set(21.45 + i * 0.52, 1.145, -7.9);
      this.root.add(output);
      this.outputs.push(output);
    }
  }
  productionTime(p) {
    if (p < 2.58) return THREE.MathUtils.clamp((p - 1.48) / 1.1, 0, 1) * 3.6;
    if (p < 3.2) return 3.8 + ((p - 2.58) / 0.62) * 7.8;
    if (p < 3.65) return 3.8 + (((p - 3.2) / 0.225) % 1) * 7.8;
    return 14;
  }
  place(actor, pos, yaw, clip, time, props = [], blend) {
    actor.root.position.copy(pos);
    actor.root.rotation.y = yaw;
    actor.root.visible = true;
    actor.play(clip, time, props, blend);
  }
  pose(p, time, still) {
    const j = this.journey,
      part = (name) => this.parts.get(name),
      floor = -0.03;
    this.actors.forEach((a) => (a.root.visible = false));
    const airport = part("Airport_Terminal"),
      apron = part("Airport_Apron"),
      plane = part("Distant_Aircraft");
    airport.visible = apron.visible = p < 0.8;
    plane.visible = p < 0.72;
    part("Idle_Development_Bench").visible = p > 0.65 && p < 1.65;
    part("Idle_Development_Bench").position.set(-12, 0.1, 8);
    part("Lab_Finished_Rack").visible = p > 2.0;
    part("Supplier_Market_Cart").visible = p > 3.5;
    for (let i = 0; i < 3; i++) {
      // Remove the former tiny architectural figures from every chapter.
      for (const prefix of ["Departing_Expertise_", "Institution_Team_"])
        j.parts.get(prefix + i).visible = false;
    }
    if (p < 1.05) {
      const distance = 6.8 * s(0.26, 0.94, p),
        position = v(1.4, 0.1, 17.6 - distance);
      this.place(
        this.hero,
        position,
        Math.PI,
        p < 0.24 ? "PauseTurn" : "Walk",
        p < 0.24 ? 1.2 * (1 - s(0.08, 0.26, p)) : (distance / 0.78) * 1.2,
        ["luggage", "folio"],
        p >= 0.24 && p < 0.34
          ? { from: "PauseTurn", time: 0, weight: 1 - s(0.24, 0.34, p) }
          : undefined,
      );
      this.place(
        this.companion,
        v(-1.65, 0.1, 18.3),
        1.3,
        "Collaborate",
        still ? 0.6 : time * 0.3,
        [],
      );
      this.companion.root.visible = p < 0.62;
      const other = 3.2 * s(0.1, 0.8, p);
      this.place(
        this.traveller,
        v(-0.3, 0.1, 13.1 - other),
        Math.PI,
        "Walk",
        (other / 0.78) * 1.2,
        ["luggage"],
      );
    }
    if (p >= 1.45) {
      const arrive = s(1.48, 1.96, p),
        start = v(13.5, floor, -2.7),
        end = v(22.0, floor, -9.84),
        position = start.clone().lerp(end, arrive),
        distance = start.distanceTo(position),
        direction = end.clone().sub(start);
      if (p < 1.9)
        this.place(
          this.hero,
          position,
          Math.atan2(direction.x, direction.z),
          "Walk",
          (distance / 0.78) * 1.2,
          p < 1.91 ? ["luggage", "folio"] : ["folio"],
        );
      else if (p < 3.42) {
        const blend =
          p < 1.99
            ? {
                from: "Walk",
                time: (distance / 0.78) * 1.2,
                weight: 1 - s(1.9, 1.99, p),
              }
            : p >= 2.75 && p < 2.92
              ? {
                  from: "Workstation",
                  time: still ? 0.5 : time * 0.55,
                  weight: 1 - s(2.75, 2.92, p),
                }
              : undefined;
        this.place(
          this.hero,
          position,
          Math.PI,
          p < 2.75 ? "Workstation" : "HandlePrototype",
          still ? 0.5 : time * 0.55,
          p >= 2.75 ? ["product"] : [],
          blend,
        );
      } else {
        const t = s(3.42, 3.88, p),
          destination = v(29.65, floor, -8.95),
          point = end.clone().lerp(destination, t);
        const blend =
          p < 3.54
            ? {
                from: "HandlePrototype",
                time: still ? 0.5 : time * 0.55,
                weight: 1 - s(3.42, 3.54, p),
              }
            : p >= 3.88 && p < 3.98
              ? {
                  from: "Walk",
                  time: (end.distanceTo(point) / 0.78) * 1.2,
                  weight: 1 - s(3.88, 3.98, p),
                }
              : undefined;
        this.place(
          this.hero,
          point,
          p < 3.88
            ? Math.atan2(destination.x - end.x, destination.z - end.z)
            : 1.5,
          p < 3.88 ? "Walk" : "Collaborate",
          p < 3.88
            ? (end.distanceTo(point) / 0.78) * 1.2
            : still
              ? 0.5
              : time * 0.42,
          [],
          blend,
        );
      }
      this.place(this.stowed, v(14.8, floor, -4.3), Math.PI, "Idle", 0, [
        "luggage",
      ]);
      this.stowed.luggageOnly();
      this.stowed.root.visible = p > 1.91;
    }
    if (p > 1.3 && !this.colleaguePromise) this.requestColleagues();
    if (this.colleagues.length) {
      const [designer, technician, maintenance, mentor, supplier] =
        this.colleagues;
      if (p > 1.82) {
        this.place(
          designer,
          v(22.65, floor, -9.74),
          Math.PI,
          "Collaborate",
          still ? 0.6 : time * 0.45,
          [],
        );
        designer.root.visible = p < 3.42;
      }
      if (p > 2.65) {
        this.place(
          technician,
          v(19.05, floor, -5.27),
          Math.PI,
          "HandlePrototype",
          still ? 0.5 : time * 0.5,
          ["product"],
        );
        this.place(
          maintenance,
          v(16.85, floor, -5.25),
          Math.PI + 0.25,
          "HandlePrototype",
          still ? 0.5 : time * 0.35,
          ["tool"],
        );
      }
      if (p > 3.5) {
        this.place(
          mentor,
          v(30.55, floor, -8.92),
          -1.5,
          "HandlePrototype",
          still ? 0.5 : time * 0.45,
          ["product"],
        );
        const travel = 1.6 * s(3.5, 4, p),
          cart = part("Supplier_Market_Cart");
        cart.position.set(
          j.compact.matches ? 31.4 : 32.3,
          floor,
          -10.1 + travel,
        );
        cart.rotation.y = 0;
        this.place(
          supplier,
          v(j.compact.matches ? 31.4 : 32.3, floor, -10.97 + travel),
          0,
          "PushCart",
          (travel / 0.78) * 1.2,
          [],
        );
      }
      if (j.compact.matches) {
        maintenance.root.visible = false;
        designer.root.visible = p > 1.82 && p < 2.8;
      }
    }
    this.outputs.forEach((o, i) => (o.visible = p > 3.2 + i * 0.225));
    if (this.outputs.length && p > 3.2)
      this.outputs.forEach((o, i) => {
        const t = s(3.2 + i * 0.225, 3.28 + i * 0.225, p);
        o.position.y = 1.145 + 0.09 * (1 - t);
      });
    if (j.parts.get("Inactive_Lot"))
      j.parts.get("Inactive_Lot").position.set(-12, 0, 8);
    this.root.updateMatrixWorld(true);
    for (const actor of this.actors)
      for (const mesh of actor.meshes)
        if (mesh.isSkinnedMesh && actor.root.visible) mesh.skeleton.update();
    this.state = {
      recurringCharacter: this.hero.root.uuid,
      heroClip: this.hero.clip,
      heroVisible: this.hero.root.visible,
      heroPosition: this.hero.root.position.toArray(),
      colleagues: this.colleagues.length,
      visibleActors: this.actors
        .filter((a) => a.root.visible && a !== this.stowed)
        .map((a) => ({
          name: a.root.name,
          clip: a.clip,
          position: a.root.position.toArray(),
        })),
      finishedBatch: this.outputs.filter((o) => o.visible).length,
    };
  }
  dispose() {
    for (const actor of this.actors) actor.dispose();
    this.actors = [];
    this.colleagues = [];
    this.outputs = [];
  }
}
