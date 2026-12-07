const assert = require('node:assert/strict');
const test = require('node:test');
const core = import('./coordinate-transform-core.js');

function close(actual, expected) {
  assert.equal(actual.length, expected.length);
  actual.forEach((value, i) => assert.ok(Math.abs(value - expected[i]) < 1e-10));
}

test('projection divides by clip w and flips Y for top-left screen coordinates', async () => {
  const { coordinatePipeline } = await core;
  const [local, world, view, clip, ndc, screen] = coordinatePipeline([0.5, 0, 0]);
  assert.deepEqual(local, [0.5, 0, 0, 1]);
  assert.deepEqual(world, [1.5, 0.5, -4, 1]);
  assert.deepEqual(view, [1, 0.5, -4, 1]);
  close(clip, [0.75, 0.5, 8 / 3, 4]);
  close(ndc, [0.1875, 0.125, 2 / 3]);
  close(screen, [475, 262.5]);
});

test('moving the model preserves its vertex coordinates locally and shifts its screen projection', async () => {
  const { coordinatePipeline } = await core;
  const initial = coordinatePipeline([0.5, 0, 0], 1);
  const moved = coordinatePipeline([0.5, 0, 0], 2);
  assert.deepEqual(moved[0], initial[0]);
  close(moved[1], [2.5, 0.5, -4, 1]);
  close(moved[5], [550, 262.5]);
  const rearCorner = coordinatePipeline([0.5, 0, -1.5], 1);
  assert.equal(rearCorner[3][3], 5.5);
  assert.ok(rearCorner[5][0] < initial[5][0]);
});

test('a child follows its parent without changing its local position', async () => {
  const { childTransform } = await core;
  const { local, world } = childTransform(2, 90);
  assert.deepEqual(local, [1, 0]);
  close(world, [2, 1]);
});

test('operand swap preserves the dot product and reverses the cross product', async () => {
  const { unitVectorProducts } = await core;
  const forward = unitVectorProducts(120, false);
  const reversed = unitVectorProducts(120, true);
  close([forward.dot, reversed.dot], [-0.5, -0.5]);
  close(forward.cross, [0, 0, Math.sqrt(3) / 2]);
  close(reversed.cross, [0, 0, -Math.sqrt(3) / 2]);
  close(unitVectorProducts(180, false).cross, [0, 0, 0]);
});

test('pitch endpoints align the roll and yaw axis lines in opposite senses', async () => {
  const { gimbalAxes } = await core;
  assert.equal(gimbalAxes(0).separation, 90);
  assert.equal(gimbalAxes(-90).separation, 0);
  assert.equal(gimbalAxes(90).separation, 0);
  close(gimbalAxes(-90).roll, [0, 0, 1]);
  close(gimbalAxes(90).roll, [0, 0, -1]);
});

test('gimbal hinges stay in the parent ring plane and yaw and roll cancel at positive lock', async () => {
  const { gimbalPose } = await core;
  const normal = ([u, v]) => [u[1] * v[2] - u[2] * v[1], u[2] * v[0] - u[0] * v[2], u[0] * v[1] - u[1] * v[0]];
  const dot = (a, b) => a.reduce((sum, value, i) => sum + value * b[i], 0);
  const { axes, ringPlanes } = gimbalPose(35, -26, 70);
  close([dot(axes.pitch, normal(ringPlanes[0])), dot(axes.roll, normal(ringPlanes[1]))], [0, 0]);
  const locked = gimbalPose(60, 90, 60), baseline = gimbalPose(0, 90, 0);
  close(locked.rotor, baseline.rotor);
  close(locked.ringPlanes[2].flat(), baseline.ringPlanes[2].flat());
  const unlocked = gimbalPose(60, 0, 60);
  assert.ok(Math.abs(unlocked.rotor[2] - gimbalPose(0, 0, 0).rotor[2]) > 0.1);
});

test('unit quaternion rotates the vector in the right-handed direction and preserves length', async () => {
  const { axisAngleRotation } = await core;
  const { quaternion, vector } = axisAngleRotation([1, 0, 0], 90, [0, 2, 0]);
  close(quaternion, [Math.SQRT1_2, Math.SQRT1_2, 0, 0]);
  close(vector, [0, 0, 2]);
  close([Math.hypot(...quaternion), Math.hypot(...vector)], [1, 2]);
});
