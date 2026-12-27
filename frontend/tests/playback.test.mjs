// From frontend, run node --test tests/playback.test.mjs
import test from 'node:test';
import assert from 'node:assert/strict';
import { step, computeScale } from '../src/physics.js';
import { presets } from '../src/systems.js';
import { createPlayback } from '../src/playback.js';

function harness(t) {
  const points = [];
  const clock = {};
  const frames = new Map();
  let id = 0;
  globalThis.requestAnimationFrame = (fn) => {
    frames.set(++id, fn);
    return id;
  };
  globalThis.cancelAnimationFrame = (key) => frames.delete(key);
  t.after(() => {
    delete globalThis.requestAnimationFrame;
    delete globalThis.cancelAnimationFrame;
  });
  const ctx = {
    fillRect() {
      points.length = 0;
    },
    beginPath() {},
    fill() {},
    arc(x, y, r) {
      points.push([x, y, r]);
    },
  };
  const player = createPlayback(
    { width: 800, height: 600, getContext: () => ctx },
    clock,
    assert.fail,
  );
  function tick() {
    assert.equal(frames.size, 1);
    const [key, fn] = frames.entries().next().value;
    frames.delete(key);
    fn();
  }
  return { player, clock, frames, points, tick };
}

for (const example of presets) {
  test(example.name + ' follows the original solver without mutating the preset', (t) => {
    const { player, points, clock, tick } = harness(t);
    const snapshot = structuredClone(example.bodies);
    const expected = structuredClone(snapshot);
    player.reset(example.bodies);
    player.play();
    for (let frame = 1; frame <= 240; frame++) {
      if (frame > 1) tick();
      for (let i = 0; i < 12; i++) step(expected, 3600);
      const scale = computeScale(expected, 800, 600);
      assert.deepEqual(
        points,
        expected.map((b) => [400 + b.x * scale, 300 + b.y * scale, b.radius * 4]),
      );
      assert.equal(clock.textContent, (frame * 12).toLocaleString('en-US') + ' h');
    }
    assert.deepEqual(example.bodies, snapshot);
  });
}

test('repeated starts leave one loop, pause stops it, single steps and reset are exact', (t) => {
  const { player, clock, frames, tick } = harness(t);
  player.reset(presets[0].bodies);
  for (let i = 0; i < 12; i++) player.play();
  tick();
  player.pause();
  assert.equal(frames.size, 0);
  player.reset(presets[0].bodies);
  assert.equal(clock.textContent, '0 h');
  player.single();
  assert.equal(clock.textContent, '1 h');
  player.play();
  assert.equal(clock.textContent, '13 h');
  player.reset(presets[1].bodies);
  assert.equal(frames.size, 0);
});
