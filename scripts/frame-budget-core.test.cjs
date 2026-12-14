const { test } = require('node:test');
const assert = require('node:assert/strict');
const Core = require('./frame-budget-core.js');

test('frame budget follows the selected refresh cadence', () => {
  const model = Core.simulateFramePipeline({ refreshRate: 60 });
  assert.ok(Math.abs(model.frameBudgetMs - 1000 / 60) < 1e-9);
  assert.ok(Math.abs(Core.simulateFramePipeline({ refreshRate: 120 }).frameBudgetMs - 1000 / 120) < 1e-9);
});

test('Game Thread, Render Thread and GPU overlap across adjacent frames', () => {
  const model = Core.simulateFramePipeline({
    refreshRate: 60,
    gameThreadMs: 8,
    renderThreadMs: 7,
    gpuMs: 8,
    maxFramesInFlight: 2
  });
  const [frame0, frame1] = model.frames;
  assert.equal(frame0.gameThreadStartMs, 0);
  assert.equal(frame0.renderThreadStartMs, 8);
  assert.equal(frame1.gameThreadStartMs, 8);
  assert.equal(frame1.renderThreadStartMs, 16);
  assert.ok(frame1.gameThreadStartMs < frame0.renderThreadFinishMs);
  assert.ok(frame1.renderThreadStartMs < frame0.gpuFinishMs);
});

test('CPU path work is distinct from the CPU pipeline service interval', () => {
  const model = Core.simulateFramePipeline({
    gameThreadMs: 8,
    renderThreadMs: 7,
    gpuMs: 8,
    maxFramesInFlight: 2
  });
  assert.equal(model.cpuPathMs, 15);
  assert.equal(model.cpuServiceIntervalMs, 8);
  assert.equal(model.pipelineIntervalMs, 8);
  assert.ok(model.cpuPathMs > model.frameBudgetMs * 0.8);
});

test('the frames-in-flight limit bounds outstanding work and creates CPU backpressure', () => {
  const one = Core.simulateFramePipeline({ maxFramesInFlight: 1 });
  const two = Core.simulateFramePipeline({ maxFramesInFlight: 2 });
  const three = Core.simulateFramePipeline({ maxFramesInFlight: 3 });
  assert.ok(one.frames.some(frame => frame.cpuWaitForFrameSlotMs > 0));
  assert.ok(two.frames.some(frame => frame.cpuWaitForFrameSlotMs > 0));
  assert.ok(three.frames.some(frame => frame.cpuWaitForFrameSlotMs > 0));
  assert.ok(one.peakFramesInFlightAtSubmit <= 1);
  assert.ok(two.peakFramesInFlightAtSubmit <= 2);
  assert.ok(three.peakFramesInFlightAtSubmit <= 3);
  assert.ok(one.frames.every(frame => frame.framesInFlightAtSubmit <= 1));
  assert.ok(two.frames.every(frame => frame.framesInFlightAtSubmit <= 2));
  assert.ok(three.frames.every(frame => frame.framesInFlightAtSubmit <= 3));
});

test('a larger in-flight limit can increase latency without increasing throughput', () => {
  const one = Core.simulateFramePipeline({ maxFramesInFlight: 1 });
  const two = Core.simulateFramePipeline({ maxFramesInFlight: 2 });
  const three = Core.simulateFramePipeline({ maxFramesInFlight: 3 });
  assert.ok(three.selectedFrameLatencyMs >= two.selectedFrameLatencyMs);
  assert.ok(two.selectedFrameLatencyMs >= one.selectedFrameLatencyMs);
  assert.ok(three.presentedFps <= two.presentedFps + 1e-8);
});

test('fixed-refresh presentation occurs on vblank boundaries', () => {
  const model = Core.simulateFramePipeline({
    refreshRate: 60,
    gameThreadMs: 2,
    renderThreadMs: 2,
    gpuMs: 22,
    maxFramesInFlight: 2
  });
  const budget = model.frameBudgetMs;
  for (const frame of model.frames) {
    const slot = frame.presentationMs / budget;
    assert.ok(Math.abs(slot - Math.round(slot)) < 1e-8);
  }
  assert.ok(model.pipelineCapacityFps < 60);
  assert.ok(model.missedVblankCount > 0);
  assert.ok(model.presentedFps < 60);
});

test('a one-frame in-flight cap can serialize work even when each stage fits the budget', () => {
  const model = Core.simulateFramePipeline({
    refreshRate: 60,
    gameThreadMs: 8,
    renderThreadMs: 7,
    gpuMs: 8,
    maxFramesInFlight: 1
  });
  assert.ok(model.pipelineIntervalMs < model.frameBudgetMs);
  assert.ok(model.presentedFps < 60);
  assert.equal(model.bottleneckType, 'frame-cap');
});

test('all scheduled timestamps and metrics remain finite for boundary inputs', () => {
  const model = Core.simulateFramePipeline({
    refreshRate: 144,
    gameThreadMs: 0.1,
    renderThreadMs: 50,
    gpuMs: 80,
    maxFramesInFlight: 3,
    frameCount: 24,
    selectedFrameIndex: 8
  });
  const numericValues = [
    model.frameBudgetMs,
    model.pipelineCapacityFps,
    model.presentedFps,
    model.selectedFrameLatencyMs,
    model.headroomMs,
    ...model.frames.flatMap(frame => [
      frame.gameThreadStartMs,
      frame.renderThreadFinishMs,
      frame.gpuFinishMs,
      frame.presentationMs,
      frame.inputToPhotonMs
    ])
  ];
  assert.ok(numericValues.every(Number.isFinite));
  assert.equal(model.settings.maxFramesInFlight, 3);
  assert.equal(model.frames.length, 24);
});


test('Render Thread queue wait is distinct from CPU stage work and elapsed path time', () => {
  const model = Core.simulateFramePipeline({
    gameThreadMs: 2,
    renderThreadMs: 20,
    gpuMs: 1,
    maxFramesInFlight: 3
  });
  const frame = model.frames[1];
  assert.equal(model.cpuStageWorkMs, 22);
  assert.equal(frame.cpuWaitForRenderMs, 18);
  assert.equal(frame.cpuPathMs, 40);
  assert.equal(frame.cpuPathMs, model.cpuStageWorkMs + frame.cpuWaitForRenderMs);
});
