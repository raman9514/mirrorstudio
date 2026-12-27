/**
 * Display Settings Page — Interactive Multi-Monitor Arrangement & Output Window Control.
 */

import { icon } from '../icons.js';
import { escapeHtml } from '../utils.js';

export function renderDisplays(container, ctx) {
  const { state, api, showToast } = ctx;

  function buildDisplayMapHtml() {
    if (state.displays.length === 0) {
      return `
        <div class="empty-state" style="height:100%;">
          ${icon('monitor', 28)}
          <p class="empty-state-title">No monitors detected</p>
        </div>
      `;
    }

    let minX = Infinity;
    let minY = Infinity;
    let maxX = -Infinity;
    let maxY = -Infinity;

    for (const d of state.displays) {
      minX = Math.min(minX, d.bounds.x);
      minY = Math.min(minY, d.bounds.y);
      maxX = Math.max(maxX, d.bounds.x + d.bounds.width);
      maxY = Math.max(maxY, d.bounds.y + d.bounds.height);
    }

    const totalW = Math.max(1, maxX - minX);
    const totalH = Math.max(1, maxY - minY);
    const pad = 28;
    const canvasW = 720;
    const canvasH = 220;
    const scale = Math.min((canvasW - pad * 2) / totalW, (canvasH - pad * 2) / totalH);

    const offsetX = (canvasW - totalW * scale) / 2;
    const offsetY = (canvasH - totalH * scale) / 2;

    return state.displays
      .map((d) => {
        const left = offsetX + (d.bounds.x - minX) * scale;
        const top = offsetY + (d.bounds.y - minY) * scale;
        const width = Math.max(88, d.bounds.width * scale);
        const height = Math.max(54, d.bounds.height * scale);
        const pctLeft = (left / canvasW) * 100;
        const pctTop = (top / canvasH) * 100;
        const pctW = (width / canvasW) * 100;
        const pctH = (height / canvasH) * 100;
        const selected = d.id === state.selectedDisplayId;

        return `
          <button
            type="button"
            class="display-map-box ${selected ? 'selected' : ''}"
            data-map-select="${d.id}"
            style="left:${pctLeft.toFixed(2)}%;top:${pctTop.toFixed(2)}%;width:${pctW.toFixed(2)}%;height:${pctH.toFixed(2)}%;"
          >
            <span class="display-map-label">${escapeHtml(d.name)}</span>
            <span class="display-map-res">${escapeHtml(d.resolution)} • ${d.scaleFactor}x</span>
          </button>
        `;
      })
      .join('');
  }

  container.innerHTML = `
    <div class="page-header">
      <div>
        <h1 class="page-title">Display Settings</h1>
        <p class="page-subtitle">Inspect display geometry, resolution, scaling factors, and control the output window.</p>
      </div>
      <div class="page-actions">
        <button class="btn btn-secondary" id="disp-refresh-btn" type="button">
          ${icon('refresh', 14)} Detect Displays
        </button>
        ${state.output.isOpen ? `
          <button class="btn btn-secondary" id="disp-fs-btn" type="button">
            ${icon(state.output.isFullscreen ? 'minimize' : 'maximize', 14)}
            ${state.output.isFullscreen ? 'Exit Fullscreen' : 'Enter Fullscreen'}
          </button>
          <button class="btn btn-danger" id="disp-close-btn" type="button">
            ${icon('close', 14)} Close Output
          </button>
        ` : `
          <button class="btn btn-primary" id="disp-open-btn" type="button">
            ${icon('external', 14)} Open Output Window
          </button>
        `}
      </div>
    </div>

    <section class="card display-canvas-card">
      <div class="card-header">
        <div>
          <h2 class="card-title">${icon('displays', 17)} Display Arrangement</h2>
          <p class="card-subtitle">Click any monitor below to assign it as the Mirror Studio output display.</p>
        </div>
      </div>
      <div class="display-map">${buildDisplayMapHtml()}</div>
    </section>

    <section class="card">
      <div class="card-header">
        <div>
          <h2 class="card-title">${icon('monitor', 17)} Monitor Details</h2>
          <p class="card-subtitle">Live metadata queried directly from Electron's screen API.</p>
        </div>
      </div>

      <div class="display-list">
        ${state.displays
          .map((d) => {
            const isSelected = d.id === state.selectedDisplayId;
            return `
              <div class="display-item ${isSelected ? 'selected' : ''}">
                <div class="display-item-left">
                  <div class="display-icon-box">${icon('monitor', 20)}</div>
                  <div class="display-meta">
                    <div class="display-name">
                      <span>${escapeHtml(d.name)}</span>
                      <span class="badge ${d.isPrimary ? 'badge-neutral' : 'badge-accent'}">
                        ${d.isPrimary ? 'Primary' : 'Secondary'}
                      </span>
                      ${d.internal ? '<span class="badge badge-neutral">Built-in</span>' : ''}
                    </div>
                    <div class="display-details">
                      Logical: ${escapeHtml(d.resolution)} • Physical: ${d.physicalWidth} × ${d.physicalHeight} • Scale: ${d.scaleFactor}x • Position: (${d.bounds.x}, ${d.bounds.y}) • ID: ${escapeHtml(d.id)}
                    </div>
                  </div>
                </div>
                <div style="display:flex;gap:8px;">
                  <button
                    class="btn ${isSelected ? 'btn-primary' : 'btn-secondary'} btn-sm"
                    type="button"
                    data-select-display="${d.id}"
                  >
                    ${isSelected ? `${icon('check', 13)} Output Target` : 'Select Output'}
                  </button>
                </div>
              </div>
            `;
          })
          .join('')}
      </div>
    </section>
  `;

  const selectHandler = async (displayId) => {
    try {
      await api.displays.select(displayId);
      state.selectedDisplayId = displayId;
      showToast('Output display updated.', 'success');
      renderDisplays(container, ctx);
    } catch (err) {
      showToast(err.message, 'error');
    }
  };

  for (const btn of container.querySelectorAll('[data-map-select]')) {
    btn.addEventListener('click', () => selectHandler(Number(btn.dataset.mapSelect)));
  }

  for (const btn of container.querySelectorAll('[data-select-display]')) {
    btn.addEventListener('click', () => selectHandler(Number(btn.dataset.selectDisplay)));
  }

  container.querySelector('#disp-refresh-btn').addEventListener('click', async () => {
    const snap = await api.displays.getAll();
    state.displays = snap.displays || [];
    state.selectedDisplayId = snap.selectedDisplayId;
    renderDisplays(container, ctx);
    showToast(`Detected ${state.displays.length} connected display(s).`, 'info');
  });

  container.querySelector('#disp-open-btn')?.addEventListener('click', async () => {
    try {
      state.output = await api.output.open({
        displayId: state.selectedDisplayId,
        fullscreen: state.prefs.display.defaultFullscreen,
      });
      renderDisplays(container, ctx);
    } catch (err) {
      showToast(err.message, 'error');
    }
  });

  container.querySelector('#disp-fs-btn')?.addEventListener('click', async () => {
    state.output = await api.output.setFullscreen(!state.output.isFullscreen);
    renderDisplays(container, ctx);
  });

  container.querySelector('#disp-close-btn')?.addEventListener('click', async () => {
    state.output = await api.output.close();
    renderDisplays(container, ctx);
  });

  state.pageHandlers = {
    onOutputStateChanged: () => renderDisplays(container, ctx),
  };
}
