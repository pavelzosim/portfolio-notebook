const { test } = require('node:test');
const assert = require('node:assert/strict');
const Core = require('./frame-budget-core.js');

globalThis.FrameBudgetCore = Core;

class FakeElement {
  constructor(value = '') {
    this._value = String(value);
    this.type = 'range';
    this.dataset = {};
    this.attributes = {};
    this.listeners = {};
    this.children = new Map();
    this.innerHTML = '';
    this.textContent = '';
    this.disabled = false;
  }
  get value() { return this._value; }
  set value(value) { this._value = String(value); }
  querySelector(selector) { return this.children.get(selector) || null; }
  setAttribute(name, value) { this.attributes[name] = String(value); }
  addEventListener(name, callback) { (this.listeners[name] ||= []).push(callback); }
  emit(name) {
    for (const callback of this.listeners[name] || []) callback({ target: this });
  }
}

function createHarness() {
  const root = new FakeElement();
  const svg = new FakeElement();
  const fieldset = new FakeElement();
  root.children.set('[data-frame-budget-timeline]', svg);
  root.children.set('[data-frame-budget-controls]', fieldset);

  const output = key => {
    const element = new FakeElement();
    root.children.set(`[data-frame-budget-value="${key}"]`, element);
    return element;
  };
  const controlOutput = key => {
    const element = new FakeElement();
    root.children.set(`[data-frame-budget-control-value="${key}"]`, element);
    return element;
  };
  const outputs = Object.fromEntries([
    'budget','cpuPath','cpuWork','cpuRenderWait','cpuService','gpuService','capacity','presented','latency','cpuWait','gpuWait',
    'gpuQueue','presentationWait','headroom','bottleneck','pacing','missed','framesInFlight'
  ].map(key => [key, output(key)]));
  const controlOutputs = Object.fromEntries([
    'refreshRate','gameThreadMs','renderThreadMs','gpuMs','maxFramesInFlight'
  ].map(key => [key, controlOutput(key)]));
  const state = new FakeElement();
  root.children.set('[data-frame-budget-state]', state);

  const controls = {
    refreshRate: new FakeElement(60),
    gameThreadMs: new FakeElement(8),
    renderThreadMs: new FakeElement(7),
    gpuMs: new FakeElement(8),
    maxFramesInFlight: new FakeElement(2)
  };
  controls.refreshRate.type = 'select-one';
  const ids = {
    refreshRate: 'fb-refresh-rate',
    gameThreadMs: 'fb-game-thread',
    renderThreadMs: 'fb-render-thread',
    gpuMs: 'fb-gpu-time',
    maxFramesInFlight: 'fb-frames-in-flight'
  };
  for (const [key, element] of Object.entries(controls)) fieldset.children.set(`#${ids[key]}`, element);
  const reset = new FakeElement();
  fieldset.children.set('[data-frame-budget-reset]', reset);
  return { root, svg, fieldset, controls, outputs, controlOutputs, state, reset };
}

let setupFrameBudgetLab;
test('Frame Budget Lab renders its default timeline and readout', async () => {
  ({ setupFrameBudgetLab } = await import('../lab/atlas-ui/frame-budget-lab.js'));
  const harness = createHarness();
  const ready = setupFrameBudgetLab(harness.root);
  assert.equal(ready, true);
  assert.equal(harness.fieldset.disabled, false);
  assert.match(harness.svg.innerHTML, /GPU EXECUTION/);
  assert.match(harness.svg.innerHTML, /Selected frame N/);
  assert.equal(harness.outputs.latency.textContent, '41.67 ms');
  assert.equal(harness.outputs.cpuWork.textContent, '15.00 ms');
  assert.equal(harness.outputs.cpuRenderWait.textContent, '0.00 ms');
  assert.equal(harness.outputs.framesInFlight.textContent, '2 / 2');
  assert.equal(harness.outputs.bottleneck.textContent, 'Display-paced');
  assert.equal(harness.outputs.presented.textContent, '60.0 FPS');
  assert.equal(harness.controlOutputs.maxFramesInFlight.textContent, '2 frames in flight');
});

test('changing controls recomputes the bottleneck and queue readouts', () => {
  const harness = createHarness();
  setupFrameBudgetLab(harness.root);

  harness.controls.maxFramesInFlight.value = '1';
  harness.fieldset.emit('input');
  assert.equal(harness.outputs.bottleneck.textContent, 'Frames-in-flight limit');
  assert.equal(harness.outputs.presented.textContent, '30.0 FPS');

  harness.controls.gameThreadMs.value = '2';
  harness.controls.renderThreadMs.value = '2';
  harness.controls.gpuMs.value = '22';
  harness.controls.maxFramesInFlight.value = '2';
  harness.fieldset.emit('input');
  assert.equal(harness.outputs.bottleneck.textContent, 'GPU-bound');
  assert.ok(Number.parseFloat(harness.outputs.gpuWait.textContent) > 0);
  assert.match(harness.outputs.gpuQueue.textContent, /ahead/);
});

test('reset restores the documented defaults', () => {
  const harness = createHarness();
  setupFrameBudgetLab(harness.root);
  harness.controls.refreshRate.value = '120';
  harness.controls.gpuMs.value = '20';
  harness.fieldset.emit('input');
  harness.reset.emit('click');
  assert.equal(harness.controls.refreshRate.value, '60');
  assert.equal(harness.controls.gpuMs.value, '8');
  assert.equal(harness.outputs.bottleneck.textContent, 'Display-paced');
});
