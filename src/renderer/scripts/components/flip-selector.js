/**
 * Reusable 4-mode Flip Selector control component.
 */

import { FLIP_OPTIONS } from '../shared.js';
import { icon } from '../icons.js';

export function renderFlipSelectorHtml({ id, currentMode = 'none', inline = false }) {
  return `
    <div class="flip-selector ${inline ? 'inline' : ''}" id="${id}" role="group" aria-label="Flip transformation mode">
      ${FLIP_OPTIONS.map(
        (opt) => `
          <button
            type="button"
            class="flip-option ${currentMode === opt.id ? 'active' : ''}"
            data-flip="${opt.id}"
            aria-pressed="${currentMode === opt.id ? 'true' : 'false'}"
          >
            ${icon(opt.icon, 16)}
            <span>${opt.label}</span>
          </button>
        `
      ).join('')}
    </div>
  `;
}

export function bindFlipSelector(container, onSelect) {
  if (!container) return;
  container.addEventListener('click', (event) => {
    const btn = event.target.closest('button[data-flip]');
    if (!btn) return;
    const mode = btn.dataset.flip;
    for (const el of container.querySelectorAll('button[data-flip]')) {
      const isActive = el === btn;
      el.classList.toggle('active', isActive);
      el.setAttribute('aria-pressed', String(isActive));
    }
    onSelect(mode);
  });
}
