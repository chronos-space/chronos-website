import test from "node:test";
import assert from "node:assert/strict";
import {
  GroundRobot,
  MOUNTS,
  easeAssembly,
} from "../../chronos-website/ground-robot.js";

const snapshot = (model) =>
  model.parts.map((p) => ({
    key: p.key,
    p: p.group.position.toArray(),
    q: p.group.quaternion.toArray(),
  }));
test("fully exploded and fully assembled poses preserve every component", () => {
  const model = new GroundRobot();
  try {
    assert.equal(model.parts.length, 18);
    for (const type of ["wheel", "motor", "bracket"])
      assert.equal(
        model.parts.filter((p) => p.key.startsWith(type + "-")).length,
        4,
      );
    model.apply(0);
    for (const p of model.parts)
      assert(p.group.position.distanceTo(p.exploded) < 1e-12);
    model.apply(1);
    for (const p of model.parts) {
      assert(p.group.position.distanceTo(p.position) < 1e-12);
      assert(p.group.quaternion.angleTo(p.orientation) < 1e-7);
    }
  } finally {
    model.dispose();
  }
});
test("scroll assembly is exactly reversible and independent of update order", () => {
  const model = new GroundRobot();
  try {
    for (const progress of [
      0, 0.075, 0.15, 0.25, 0.35, 0.45, 0.55, 0.65, 0.75, 0.825, 0.9, 0.95, 1,
    ]) {
      model.apply(progress);
      const expected = snapshot(model);
      model.apply(1);
      model.apply(0.19);
      model.apply(0);
      model.apply(progress);
      assert.deepEqual(snapshot(model), expected);
      for (const p of model.parts)
        assert(Math.abs(p.group.quaternion.length() - 1) < 1e-12);
    }
  } finally {
    model.dispose();
  }
});
test("all four wheel hubs share their motor axle and overlap the output shaft", () => {
  const model = new GroundRobot();
  try {
    model.apply(1);
    for (const wheel of model.parts.filter((p) => p.key.startsWith("wheel-"))) {
      const motor = model.parts.find(
        (p) => p.key === wheel.key.replace("wheel-", "motor-"),
      );
      assert.equal(wheel.group.position.y, motor.group.position.y);
      assert.equal(wheel.group.position.z, motor.group.position.z);
      assert.equal(wheel.group.position.y, MOUNTS.axleY);
      const axleEnd = Math.abs(motor.group.position.x) + 0.8 + 0.56 / 2;
      const hubStart = Math.abs(wheel.group.position.x) - 0.4 / 2;
      assert(axleEnd >= hubStart, "shaft must physically enter the wheel hub");
      assert(
        Math.abs(wheel.group.position.x) - 0.245 > 2.2,
        "rubber tire must clear the chassis edge",
      );
      assert(
        wheel.localBounds.min.y + MOUNTS.axleY >= 0,
        "tires must not penetrate the ground",
      );
    }
  } finally {
    model.dispose();
  }
});
test("each phase stays continuous at its boundaries; electronics settle before wiring", () => {
  const model = new GroundRobot();
  try {
    for (const boundary of [0, 0.15, 0.35, 0.55, 0.75, 0.9, 1]) {
      model.apply(Math.max(0, boundary - 1e-6));
      const before = model.parts.map((p) => p.group.position.clone());
      model.apply(Math.min(1, boundary + 1e-6));
      model.parts.forEach((p, i) =>
        assert(p.group.position.distanceTo(before[i]) < 0.001),
      );
    }
    model.apply(0.75);
    for (const key of ["controller", "driver", "battery"]) {
      const p = model.parts.find((p) => p.key === key);
      assert(p.group.position.distanceTo(p.position) < 1e-12);
    }
    const harness = model.parts.find((p) => p.key === "wiring");
    assert(harness.group.position.distanceTo(harness.position) > 1);
    model.apply(0.9);
    assert(harness.group.position.distanceTo(harness.position) < 1e-12);
    assert.equal(easeAssembly(0.15, 0.15, 0.35), 0);
    assert.equal(easeAssembly(0.35, 0.15, 0.35), 1);
  } finally {
    model.dispose();
  }
});
test("mesh batching preserves independently selectable parts with a bounded draw count", () => {
  const model = new GroundRobot();
  try {
    let meshCount = 0;
    model.root.traverse((object) => {
      if (object.isMesh) {
        meshCount++;
        assert(model.partFromObject(object));
        assert(object.geometry.getAttribute("normal"));
      }
    });
    assert(meshCount < 130, `Too many material draws: ${meshCount}`);
    assert(model.bounds().isEmpty() === false);
  } finally {
    model.dispose();
  }
});
test("battery feet and board standoffs contact the chassis top", () => {
  const model = new GroundRobot();
  try {
    model.apply(1);
    for (const key of ["battery", "controller", "driver"]) {
      const part = model.parts.find((p) => p.key === key);
      const lowest = part.localBounds.min.y + part.position.y;
      assert(
        Math.abs(lowest - 1.3) < 1e-6,
        `${key} floats above, or penetrates, its mounting surface: ${lowest}`,
      );
    }
  } finally {
    model.dispose();
  }
});
