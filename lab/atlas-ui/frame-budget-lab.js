const DEFAULTS = {
  refreshRate: 60,
  gameThreadMs: 8,
  renderThreadMs: 7,
  gpuMs: 8,
  maxFramesInFlight: 2
};

const number = value => Number.isFinite(Number(value)) ? Number(value) : 0;
const ms = value => `${number(value).toFixed(2)} ms`.replace('-', '−');
const fps = value => `${number(value).toFixed(1)} FPS`;
const signedMs = value => `${value >= 0 ? '+' : '−'}${Math.abs(number(value)).toFixed(2)} ms`;
const plural = (value, singular, pluralForm = `${singular}s`) => `${value} ${value === 1 ? singular : pluralForm}`;

function renderTimeline(svg, model) {
  const selectedIndex = model.settings.selectedFrameIndex;
  const startIndex = Math.max(0, selectedIndex - 2);
  const endIndex = Math.min(model.frames.length, selectedIndex + 3);
  const frames = model.frames.slice(startIndex, endIndex);
  const selectedFrame = model.selectedFrame;
  const originTime = selectedFrame.gameThreadStartMs;
  const relative = time => time - originTime;
  const minTime = Math.min(0, relative(frames[0].gameThreadStartMs) - 3);
  const maxTime = Math.max(...frames.map(frame => relative(frame.presentationMs))) + model.frameBudgetMs * 0.7;
  const axisRange = Math.max(1, maxTime - minTime);
  const width = 760;
  const height = 276;
  const plotLeft = 128;
  const plotWidth = 610;
  const scale = plotWidth / axisRange;
  const x = time => plotLeft + (time - minTime) * scale;
  const rows = { game: 40, render: 76, gpu: 148, queue: 112, display: 184 };
  const laneHeight = 20;
  const parts = [];
  const frameDescription = `Timeline around frame ${selectedIndex}. The selected frame is N. Maximum frames in flight: ${model.settings.maxFramesInFlight}. Game Thread ${ms(model.settings.gameThreadMs)}, Render Thread ${ms(model.settings.renderThreadMs)}, GPU ${ms(model.settings.gpuMs)}. The display refresh is ${model.settings.refreshRate} hertz.`;

  parts.push(`<title>${frameDescription}</title>`);
  parts.push(`<text x="8" y="15" fill="var(--muted)" font-size="9">RELATIVE TIME FROM FRAME N INPUT · ms</text>`);

  const absoluteMin = originTime + minTime;
  const absoluteMax = originTime + maxTime;
  const firstTick = Math.ceil(absoluteMin / model.frameBudgetMs - 1e-9);
  const lastTick = Math.floor(absoluteMax / model.frameBudgetMs);
  const labelStride = Math.max(1, Math.ceil(42 / (model.frameBudgetMs * scale)));
  for (let tick = firstTick; tick <= lastTick; tick += 1) {
    const absoluteTime = tick * model.frameBudgetMs;
    const time = relative(absoluteTime);
    const px = x(time);
    parts.push(`<line x1="${px.toFixed(2)}" y1="24" x2="${px.toFixed(2)}" y2="211" stroke="var(--line)" stroke-width=".75" stroke-dasharray="2 3"/>`);
    if ((tick - firstTick) % labelStride === 0 || tick === lastTick) {
      const label = Math.abs(time) < 0.05 ? '0' : time.toFixed(1);
      parts.push(`<text x="${px.toFixed(2)}" y="229" fill="var(--muted)" font-size="9" text-anchor="middle">${label}</text>`);
    }
  }

  for (const [key, label] of [['game', 'GAME THREAD'], ['render', 'RENDER THREAD'], ['queue', 'GPU WAIT'], ['gpu', 'GPU EXECUTION'], ['display', 'DISPLAY']]) {
    const y = rows[key];
    parts.push(`<text x="8" y="${y + 13}" fill="var(--ink)" font-size="10">${label}</text>`);
    parts.push(`<line x1="${plotLeft}" y1="${y + laneHeight + 3}" x2="${plotLeft + plotWidth}" y2="${y + laneHeight + 3}" stroke="var(--line)" stroke-width=".75"/>`);
  }

  const drawBlock = (start, end, y, label, type = 'later') => {
    const clippedStart = Math.max(minTime, start);
    const clippedEnd = Math.min(maxTime, end);
    if (clippedEnd <= clippedStart) return;
    const left = x(clippedStart);
    const blockWidth = Math.max(1.2, (clippedEnd - clippedStart) * scale);
    const styles = {
      selected: 'fill="var(--selected)" stroke="var(--blue)"',
      later: 'fill="var(--body-tint)" stroke="var(--strong)"',
      wait: 'fill="var(--note-warning)" stroke="var(--muted)" stroke-dasharray="3 2"'
    };
    parts.push(`<rect x="${left.toFixed(2)}" y="${y}" width="${blockWidth.toFixed(2)}" height="${laneHeight}" ${styles[type]} stroke-width="1"/>`);
    if (blockWidth >= 22) {
      const color = type === 'selected' ? 'var(--blue)' : 'var(--ink)';
      parts.push(`<text x="${(left + blockWidth / 2).toFixed(2)}" y="${y + 13}" fill="${color}" font-size="9" text-anchor="middle">${label}</text>`);
    }
  };

  const frameLabel = frame => {
    const offset = frame.index - selectedIndex;
    if (offset === 0) return 'N';
    return offset < 0 ? `N−${Math.abs(offset)}` : `N+${offset}`;
  };
  const frameType = frame => frame.index === selectedIndex ? 'selected' : 'later';

  for (let index = 0; index < frames.length; index += 1) {
    const frame = frames[index];
    const type = frameType(frame);
    const label = frameLabel(frame);
    if (frame.cpuWaitForFrameSlotMs > 0.2) {
      drawBlock(relative(frame.gameThreadStartMs - frame.cpuWaitForFrameSlotMs), relative(frame.gameThreadStartMs), rows.game, 'WAIT', 'wait');
    }
    drawBlock(relative(frame.gameThreadStartMs), relative(frame.gameThreadFinishMs), rows.game, label, type);
    if (frame.cpuWaitForRenderMs > 0.2) {
      drawBlock(relative(frame.gameThreadFinishMs), relative(frame.renderThreadStartMs), rows.render, 'WAIT', 'wait');
    }
    drawBlock(relative(frame.renderThreadStartMs), relative(frame.renderThreadFinishMs), rows.render, label, type);
    if (frame.gpuQueueWaitMs > 0.2) {
      drawBlock(relative(frame.renderThreadFinishMs), relative(frame.gpuStartMs), rows.queue, 'WAIT', 'wait');
    }
    drawBlock(relative(frame.gpuStartMs), relative(frame.gpuFinishMs), rows.gpu, label, type);
  }

  for (const frame of frames) {
    const px = x(relative(frame.presentationMs));
    const color = frame.index === selectedIndex ? 'var(--blue)' : 'var(--muted)';
    parts.push(`<line x1="${px.toFixed(2)}" y1="${rows.display}" x2="${px.toFixed(2)}" y2="${rows.display + laneHeight}" stroke="${color}" stroke-width="2"/>`);
    parts.push(`<text x="${px.toFixed(2)}" y="${rows.display + 31}" fill="${color}" font-size="8" text-anchor="middle">${frameLabel(frame)}</text>`);
  }

  const legendY = 260;
  parts.push(`<rect x="${plotLeft}" y="${legendY - 8}" width="12" height="9" fill="var(--selected)" stroke="var(--blue)"/>`);
  parts.push(`<text x="${plotLeft + 17}" y="${legendY}" fill="var(--muted)" font-size="9">Selected frame N</text>`);
  parts.push(`<rect x="${plotLeft + 126}" y="${legendY - 8}" width="12" height="9" fill="var(--body-tint)" stroke="var(--strong)"/>`);
  parts.push(`<text x="${plotLeft + 143}" y="${legendY}" fill="var(--muted)" font-size="9">Adjacent frames</text>`);
  parts.push(`<rect x="${plotLeft + 254}" y="${legendY - 8}" width="12" height="9" fill="var(--note-warning)" stroke="var(--muted)" stroke-dasharray="3 2"/>`);
  parts.push(`<text x="${plotLeft + 271}" y="${legendY}" fill="var(--muted)" font-size="9">Wait / backpressure</text>`);

  svg.setAttribute('viewBox', `0 0 ${width} ${height}`);
  svg.setAttribute('aria-label', frameDescription);
  svg.innerHTML = parts.join('');
}

function renderReadout(root, model) {
  const frame = model.selectedFrame;
  const values = {
    budget: ms(model.frameBudgetMs),
    cpuPath: ms(frame.cpuPathMs),
    cpuWork: ms(model.cpuStageWorkMs),
    cpuRenderWait: ms(frame.cpuWaitForRenderMs),
    cpuService: ms(model.cpuServiceIntervalMs),
    gpuService: ms(model.settings.gpuMs),
    capacity: fps(model.pipelineCapacityFps),
    presented: fps(model.presentedFps),
    latency: ms(model.selectedFrameLatencyMs),
    cpuWait: ms(frame.cpuWaitForFrameSlotMs),
    gpuWait: ms(frame.gpuQueueWaitMs),
    gpuQueue: `${frame.gpuQueueDepthAtSubmit} waiting / ${frame.gpuFramesAheadAtSubmit} ahead`,
    presentationWait: ms(frame.presentationQueueWaitMs),
    headroom: signedMs(model.headroomMs),
    bottleneck: model.bottleneckLabel,
    pacing: `${ms(model.pacingMinMs)} – ${ms(model.pacingMaxMs)}`,
    missed: `${model.missedVblankCount} over the last ${Math.min(24, model.frames.length)} frames`,
    framesInFlight: `${frame.framesInFlightAtSubmit} / ${model.settings.maxFramesInFlight}`
  };
  for (const [key, value] of Object.entries(values)) {
    const output = root.querySelector(`[data-frame-budget-value="${key}"]`);
    if (output) output.textContent = value;
  }
  const note = root.querySelector('[data-frame-budget-state]');
  if (note) {
    note.textContent = `${model.bottleneckLabel}. The theoretical pipeline interval is ${ms(model.pipelineIntervalMs)}; the measured presentation interval in this simulation is ${ms(model.averagePresentedIntervalMs)}. The selected frame takes ${ms(model.selectedFrameLatencyMs)} from input sampling to the estimated display response.`;
  }
}

export function setupFrameBudgetLab(root, { interactive = true } = {}) {
  if (!root) return false;
  if (root.dataset.frameBudgetReady === 'true') return true;
  const core = globalThis.FrameBudgetCore;
  const svg = root.querySelector('[data-frame-budget-timeline]');
  const fieldset = root.querySelector('[data-frame-budget-controls]');
  if (!core || !svg || !fieldset) return false;

  const controls = {
    refreshRate: fieldset.querySelector('#fb-refresh-rate'),
    gameThreadMs: fieldset.querySelector('#fb-game-thread'),
    renderThreadMs: fieldset.querySelector('#fb-render-thread'),
    gpuMs: fieldset.querySelector('#fb-gpu-time'),
    maxFramesInFlight: fieldset.querySelector('#fb-frames-in-flight')
  };
  if (Object.values(controls).some(control => !control)) return false;

  const controlLabels = {
    refreshRate: value => `${value} Hz`,
    gameThreadMs: value => `${Number(value).toFixed(1)} ms`,
    renderThreadMs: value => `${Number(value).toFixed(1)} ms`,
    gpuMs: value => `${Number(value).toFixed(1)} ms`,
    maxFramesInFlight: value => plural(Number(value), 'frame in flight', 'frames in flight')
  };

  const updateControlLabels = () => {
    for (const [key, control] of Object.entries(controls)) {
      const label = root.querySelector(`[data-frame-budget-control-value="${key}"]`);
      const formatted = controlLabels[key](control.value);
      if (label) label.textContent = formatted;
      if (control.type === 'range') control.setAttribute('aria-valuetext', formatted);
    }
  };

  const render = () => {
    updateControlLabels();
    const model = core.simulateFramePipeline(Object.fromEntries(
      Object.entries(controls).map(([key, control]) => [key, Number(control.value)])
    ));
    renderTimeline(svg, model);
    renderReadout(root, model);
  };

  fieldset.addEventListener('input', render);
  fieldset.addEventListener('change', render);
  fieldset.querySelector('[data-frame-budget-reset]')?.addEventListener('click', () => {
    for (const [key, control] of Object.entries(controls)) control.value = DEFAULTS[key];
    render();
  });

  render();
  fieldset.disabled = !interactive;
  root.dataset.frameBudgetReady = 'true';
  return true;
}
