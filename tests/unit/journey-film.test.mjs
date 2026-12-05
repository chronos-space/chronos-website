// The homepage film's timeline (src/scripts/journey-timeline.js): which shot
// is on screen for a scroll position, and where in the shot.
import assert from "node:assert/strict";
import test from "node:test";
import {
  DISSOLVE,
  LAST,
  shotsAt,
  shotTime,
} from "../../src/scripts/journey-timeline.js";

test("a chapter at rest shows its own shot alone", () => {
  for (let chapter = 0; chapter <= LAST; chapter++)
    assert.deepEqual(shotsAt(chapter), { from: chapter, to: -1, mix: 0 });
});

test("each shot plays through once, without jumps, as the page scrolls", () => {
  assert.equal(shotTime(0, 0), 0);
  assert.equal(shotTime(0, 0.5), 1);
  assert.equal(shotTime(2, 1.5), 0);
  assert.equal(shotTime(2, 2), 0.5);
  assert.equal(shotTime(2, 2.5), 1);
  assert.equal(shotTime(LAST, 3.5), 0);
  assert.equal(shotTime(LAST, LAST), 1);
  // Before and after its own stretch a shot holds its first or last frame.
  assert.equal(shotTime(2, 0.3), 0);
  assert.equal(shotTime(2, 3.9), 1);
  for (let shot = 0; shot <= LAST; shot++) {
    let before = shotTime(shot, 0);
    for (let p = 0; p <= LAST; p += 0.01) {
      const now = shotTime(shot, p);
      assert.ok(now >= before, `shot ${shot} runs backwards at ${p}`);
      assert.ok(now - before < 0.03, `shot ${shot} jumps at ${p}`);
      before = now;
    }
  }
});

test("two shots dissolve into each other halfway between chapters", () => {
  for (let shot = 0; shot < LAST; shot++) {
    const edge = shot + 0.5;
    assert.deepEqual(shotsAt(edge - DISSOLVE - 0.001), {
      from: shot,
      to: -1,
      mix: 0,
    });
    const middle = shotsAt(edge);
    assert.deepEqual([middle.from, middle.to], [shot, shot + 1]);
    assert.ok(Math.abs(middle.mix - 0.5) < 1e-9);
    assert.deepEqual(shotsAt(edge + DISSOLVE + 0.001), {
      from: shot + 1,
      to: -1,
      mix: 0,
    });
  }
  // The dissolve has no step in it, on either side of the middle.
  let before = 0;
  for (let p = 1.5 - DISSOLVE + 0.001; p < 1.5 + DISSOLVE; p += 0.002) {
    const { from, to, mix } = shotsAt(p);
    assert.deepEqual([from, to], [1, 2]);
    assert.ok(mix >= before && mix - before < 0.05, `step at ${p}`);
    before = mix;
  }
});
