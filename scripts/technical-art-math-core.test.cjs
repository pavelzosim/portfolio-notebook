const { test } = require('node:test');
const assert = require('node:assert/strict');
const { flight, lambert, uvWaveOffset, cosineSpot, uvShearSlope, FUNCTIONS, midpointIntegral } = require('./technical-art-math-core.js');

const closeTo = (actual, expected) => assert.ok(Math.abs(actual - expected) < 1e-10, `${actual} ≠ ${expected}`);

test('straight climb projects the flight path onto vertical and horizontal legs', () => {
  const data = flight(30, 1000);
  closeTo(data.height, 500);
  closeTo(data.ground, Math.sqrt(3) * 500);
  closeTo(data.tan, data.height / data.ground);
  closeTo(Math.hypot(data.sin, data.cos), 1);
  assert.equal(flight(0, 3000).height, 0);
});

test('Lambert diffuse clamps angles at and beyond the terminator', () => {
  assert.equal(lambert(0).diffuse, 1);
  assert.deepEqual(lambert(90), { x: 1, dot: 0, diffuse: 0 });
  closeTo(lambert(60).diffuse, 0.5);
  assert.equal(lambert(180).dot, -1);
  assert.equal(lambert(180).diffuse, 0);
});

test('sine UV offset has the requested amplitude, phase and repeat count', () => {
  closeTo(uvWaveOffset(0.125, 0.08, 2, 0), 0.08);
  closeTo(uvWaveOffset(0.125, 0.08, 2, 180), -0.08);
  closeTo(uvWaveOffset(0.625, 0.08, 2, 0), 0.08);
  assert.equal(uvWaveOffset(0.125, 0, 2, 90), 0);
});

test('analytic integrals cover all four functions', () => {
  closeTo(midpointIntegral(FUNCTIONS.linear, -1, 2, 6).exact, 1.5);
  closeTo(midpointIntegral(FUNCTIONS.square, 0, 2, 6).exact, 8 / 3);
  closeTo(midpointIntegral(FUNCTIONS.sine, 0, Math.PI, 6).exact, 2);
  closeTo(midpointIntegral(FUNCTIONS.shifted, -1, 2, 6).exact, -3);
});

test('the midpoint rule handles sign cancellation and converges on the quadratic', () => {
  closeTo(midpointIntegral(FUNCTIONS.linear, -4, 4, 5).approximation, 0);
  const coarse = midpointIntegral(FUNCTIONS.shifted, -1, 2, 6);
  const fine = midpointIntegral(FUNCTIONS.shifted, -1, 2, 64);
  assert.equal(coarse.rectangles.length, 6);
  closeTo(coarse.width, 0.5);
  closeTo(coarse.approximation, -3.0625);
  assert.ok(fine.error < coarse.error);
});

test('reversed bounds negate both results and equal bounds give zero area', () => {
  const forward = midpointIntegral(FUNCTIONS.shifted, -1, 2, 6);
  const backward = midpointIntegral(FUNCTIONS.shifted, 2, -1, 6);
  closeTo(backward.exact, -forward.exact);
  closeTo(backward.approximation, -forward.approximation);
  closeTo(backward.width, -forward.width);
  closeTo(backward.error, forward.error);
  const zero = midpointIntegral(FUNCTIONS.sine, 2, 2, 64);
  assert.equal(zero.width, 0);
  assert.equal(zero.approximation, 0);
  assert.equal(zero.exact, 0);
});

test('cosine falloff runs from white to black over the spot radius', () => {
  assert.equal(cosineSpot(0, 0.4), 1);
  closeTo(cosineSpot(0.2, 0.4), 0.5);
  assert.equal(cosineSpot(0.4, 0.4), 0);
  assert.equal(cosineSpot(0.6, 0.4), 0);
});

test('tangent gives a signed UV shear with a bounded angle', () => {
  closeTo(uvShearSlope(0), 0);
  closeTo(uvShearSlope(45) * (0.75 - 0.5), 0.25);
  closeTo(uvShearSlope(-45) * (0.75 - 0.5), -0.25);
  closeTo(uvShearSlope(90), Math.sqrt(3));
});
