(function (root, factory) {
  const api = factory();
  if (typeof module === 'object' && module.exports) module.exports = api;
  root.FrameBudgetCore = api;
})(typeof globalThis === 'object' ? globalThis : this, function () {
  'use strict';

  const EPSILON = 1e-9;
  const clamp = (value, min, max) => Math.min(max, Math.max(min, value));
  const asNumber = (value, fallback) => {
    const number = Number(value);
    return Number.isFinite(number) ? number : fallback;
  };

  const defaults = Object.freeze({
    refreshRate: 60,
    gameThreadMs: 8,
    renderThreadMs: 7,
    gpuMs: 8,
    maxFramesInFlight: 2,
    frameCount: 60,
    scanoutFraction: 0.5,
    selectedFrameIndex: 20
  });

  function nextVBlank(timeMs, frameBudgetMs) {
    return Math.max(1, Math.ceil(timeMs / frameBudgetMs - EPSILON)) * frameBudgetMs;
  }

  function simulateFramePipeline(input = {}) {
    const settings = {
      refreshRate: clamp(asNumber(input.refreshRate, defaults.refreshRate), 30, 240),
      gameThreadMs: clamp(asNumber(input.gameThreadMs, defaults.gameThreadMs), 0.1, 50),
      renderThreadMs: clamp(asNumber(input.renderThreadMs, defaults.renderThreadMs), 0.1, 50),
      gpuMs: clamp(asNumber(input.gpuMs, defaults.gpuMs), 0.1, 80),
      maxFramesInFlight: Math.round(clamp(asNumber(input.maxFramesInFlight, defaults.maxFramesInFlight), 1, 3)),
      frameCount: Math.round(clamp(asNumber(input.frameCount, defaults.frameCount), 12, 120)),
      scanoutFraction: clamp(asNumber(input.scanoutFraction, defaults.scanoutFraction), 0, 1),
      selectedFrameIndex: Math.round(clamp(asNumber(input.selectedFrameIndex, defaults.selectedFrameIndex), 0, 119))
    };

    settings.selectedFrameIndex = Math.min(settings.selectedFrameIndex, settings.frameCount - 1);
    const frameBudgetMs = 1000 / settings.refreshRate;
    const scanoutMs = frameBudgetMs * settings.scanoutFraction;
    const frames = [];
    let gameThreadEndMs = 0;
    let renderThreadEndMs = 0;
    let gpuEndMs = 0;
    let previousPresentationMs = 0;

    for (let index = 0; index < settings.frameCount; index += 1) {
      const frameSlotReleaseMs = index >= settings.maxFramesInFlight
        ? frames[index - settings.maxFramesInFlight].presentationMs
        : 0;
      const gameThreadStartMs = Math.max(gameThreadEndMs, frameSlotReleaseMs);
      const gameThreadFinishMs = gameThreadStartMs + settings.gameThreadMs;
      const renderThreadStartMs = Math.max(gameThreadFinishMs, renderThreadEndMs);
      const renderThreadFinishMs = renderThreadStartMs + settings.renderThreadMs;
      const gpuStartMs = Math.max(renderThreadFinishMs, gpuEndMs);
      const gpuFinishMs = gpuStartMs + settings.gpuMs;
      const earliestVBlankMs = nextVBlank(gpuFinishMs, frameBudgetMs);
      const nextAvailableVBlankMs = previousPresentationMs + frameBudgetMs;
      const presentationMs = Math.max(earliestVBlankMs, nextAvailableVBlankMs);
      const missedVblanks = Math.max(0, Math.round((earliestVBlankMs - nextAvailableVBlankMs) / frameBudgetMs));

      const gpuFramesAheadAtSubmit = frames.filter(frame => frame.gpuFinishMs > renderThreadFinishMs + EPSILON).length;
      const gpuQueueDepthAtSubmit = Math.max(0, gpuFramesAheadAtSubmit - 1);
      const framesInFlightAtSubmit = frames.filter(frame => frame.presentationMs > renderThreadFinishMs + EPSILON).length + 1;

      frames.push({
        index,
        gameThreadStartMs,
        gameThreadFinishMs,
        renderThreadStartMs,
        renderThreadFinishMs,
        gpuStartMs,
        gpuFinishMs,
        earliestVBlankMs,
        presentationMs,
        cpuWaitForFrameSlotMs: gameThreadStartMs - gameThreadEndMs,
        cpuWaitForRenderMs: renderThreadStartMs - gameThreadFinishMs,
        cpuPathMs: renderThreadFinishMs - gameThreadStartMs,
        gpuQueueWaitMs: gpuStartMs - renderThreadFinishMs,
        gpuFramesAheadAtSubmit,
        gpuQueueDepthAtSubmit,
        framesInFlightAtSubmit,
        vsyncWaitMs: earliestVBlankMs - gpuFinishMs,
        presentationQueueWaitMs: presentationMs - earliestVBlankMs,
        scanoutMs,
        inputToPhotonMs: presentationMs + scanoutMs - gameThreadStartMs,
        presentationIntervalMs: presentationMs - previousPresentationMs,
        missedVblanks
      });

      gameThreadEndMs = gameThreadFinishMs;
      renderThreadEndMs = renderThreadFinishMs;
      gpuEndMs = gpuFinishMs;
      previousPresentationMs = presentationMs;
    }

    const cpuServiceIntervalMs = Math.max(settings.gameThreadMs, settings.renderThreadMs);
    const pipelineIntervalMs = Math.max(cpuServiceIntervalMs, settings.gpuMs);
    const headroomMs = frameBudgetMs - pipelineIntervalMs;
    const pipelineCapacityFps = 1000 / pipelineIntervalMs;
    const recentIntervals = frames.slice(1).map(frame => frame.presentationIntervalMs).slice(-24);
    const averagePresentedIntervalMs = recentIntervals.reduce((sum, value) => sum + value, 0) / recentIntervals.length;
    const pacingMinMs = Math.min(...recentIntervals);
    const pacingMaxMs = Math.max(...recentIntervals);
    const recentFrames = frames.slice(-24);
    const missedVblankCount = recentFrames.reduce((sum, frame) => sum + frame.missedVblanks, 0);
    const peakGpuQueueDepthAtSubmit = Math.max(0, ...frames.map(frame => frame.gpuQueueDepthAtSubmit));
    const peakFramesInFlightAtSubmit = Math.max(0, ...frames.map(frame => frame.framesInFlightAtSubmit));
    const selectedFrame = frames[settings.selectedFrameIndex];

    let bottleneckType = 'display';
    let bottleneckLabel = 'Display-paced';
    const presentedFps = 1000 / averagePresentedIntervalMs;
    if (pipelineIntervalMs <= frameBudgetMs + EPSILON && presentedFps < settings.refreshRate * 0.95) {
      bottleneckType = 'frame-cap';
      bottleneckLabel = 'Frames-in-flight limit';
    } else if (pipelineIntervalMs > frameBudgetMs + EPSILON) {
      const tolerance = Math.max(0.25, pipelineIntervalMs * 0.03);
      if (Math.abs(cpuServiceIntervalMs - settings.gpuMs) <= tolerance) {
        bottleneckType = 'balanced';
        bottleneckLabel = 'CPU / GPU balanced';
      } else if (cpuServiceIntervalMs > settings.gpuMs) {
        bottleneckType = 'cpu';
        bottleneckLabel = `CPU-bound · ${settings.gameThreadMs >= settings.renderThreadMs ? 'Game Thread' : 'Render Thread'}`;
      } else {
        bottleneckType = 'gpu';
        bottleneckLabel = 'GPU-bound';
      }
    }

    const selectedFrameBreakdown = {
      cpuFrameSlotWaitMs: selectedFrame.cpuWaitForFrameSlotMs,
      cpuPathMs: selectedFrame.cpuPathMs,
      cpuRenderThreadWaitMs: selectedFrame.cpuWaitForRenderMs,
      gpuQueueWaitMs: selectedFrame.gpuQueueWaitMs,
      gpuWorkMs: settings.gpuMs,
      vsyncWaitMs: selectedFrame.vsyncWaitMs,
      presentationQueueWaitMs: selectedFrame.presentationQueueWaitMs,
      scanoutMs
    };

    return {
      settings,
      frameBudgetMs,
      scanoutMs,
      cpuServiceIntervalMs,
      cpuPathMs: settings.gameThreadMs + settings.renderThreadMs,
      cpuStageWorkMs: settings.gameThreadMs + settings.renderThreadMs,
      pipelineIntervalMs,
      pipelineCapacityFps,
      averagePresentedIntervalMs,
      presentedFps,
      pacingMinMs,
      pacingMaxMs,
      pacingJitterMs: pacingMaxMs - pacingMinMs,
      headroomMs,
      headroomPercent: (headroomMs / frameBudgetMs) * 100,
      bottleneckType,
      bottleneckLabel,
      missedVblankCount,
      peakGpuQueueDepthAtSubmit,
      peakFramesInFlightAtSubmit,
      selectedFrame,
      selectedFrameBreakdown,
      selectedFrameLatencyMs: selectedFrame.inputToPhotonMs,
      frames
    };
  }

  return { defaults, simulateFramePipeline, nextVBlank };
});
