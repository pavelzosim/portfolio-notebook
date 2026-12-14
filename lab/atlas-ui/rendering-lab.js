import { setupFrameBudgetLab } from './frame-budget-lab.js?v=review-1';

const setups = new Map([
  ['frame-budget', setupFrameBudgetLab]
]);

export function setupRenderingLabs(root, options = {}) {
  for (const host of root.querySelectorAll('[data-rendering-lab]')) {
    const setup = setups.get(host.dataset.renderingLab);
    if (!setup) {
      host.dataset.renderingLabStatus = 'unsupported';
      continue;
    }
    host.dataset.renderingLabStatus = setup(host, options) ? 'ready' : 'fallback';
  }
}
