/**
 * Screen Mirroring Mode Page
 * Uses real Electron desktopCapturer sources, video-only capture (no audio),
 * OS permission messaging, and live 4-mode flip transformations.
 */

import { icon } from '../icons.js';
import { escapeHtml } from '../utils.js';
import { renderFlipSelectorHtml, bindFlipSelector } from '../components/flip-selector.js';

export function renderScreenMirror(container, ctx) {
  const { state, api, showToast, refreshActivity } = ctx;
  let sourceFilter = 'all';
  let loading = false;
  let selectedSourceId = state.captureStatus.selectedSourceId || null;
  let flipMode = state.prefs.mirror.flipMode || 'none';
  let objectFit = state.prefs.mirror.objectFit || 'contain';

  function updateStatusControls() {
    const startBtn = container.querySelector('#mirror-start-btn');
    const stopBtn = container.querySelector('#mirror-stop-btn');
    const pauseBtn = container.querySelector('#mirror-pause-btn');
    const fsBtn = container.querySelector('#mirror-fullscreen-btn');
    const badge = container.querySelector('#mirror-live-badge');
    const active = state.captureStatus.isCapturing;
    const paused = state.captureStatus.isPaused;

    if (startBtn) startBtn.disabled = !selectedSourceId || active;
    if (stopBtn) stopBtn.disabled = !active;
    if (pauseBtn) {
      pauseBtn.disabled = !active;
      pauseBtn.innerHTML = paused ? `${icon('play', 14)} Resume` : `${icon('pause', 14)} Pause`;
    }
    if (fsBtn) {
      fsBtn.disabled = !state.output.isOpen;
      fsBtn.innerHTML = state.output.isFullscreen
        ? `${icon('minimize', 14)} Exit Fullscreen`
        : `${icon('maximize', 14)} Fullscreen`;
    }
    if (badge) {
      if (active && paused) {
        badge.className = 'badge badge-warning';
        badge.textContent = 'Paused';
      } else if (active) {
        badge.className = 'badge badge-danger';
        badge.textContent = 'Live';
      } else {
        badge.className = 'badge badge-neutral';
        badge.textContent = 'Idle';
      }
    }
  }

  function renderSourcesGrid() {
    const gridEl = container.querySelector('#mirror-sources-grid');
    if (!gridEl) return;

    if (loading) {
      gridEl.innerHTML = `
        <div class="empty-state" style="grid-column:1 / -1;">
          <div class="spinner"></div>
          <p class="empty-state-title">Scanning capture sources...</p>
        </div>
      `;
      return;
    }

    const filtered = state.captureSources.filter((s) =>
      sourceFilter === 'all' ? true : s.type === sourceFilter
    );

    if (filtered.length === 0) {
      gridEl.innerHTML = `
        <div class="empty-state" style="grid-column:1 / -1;">
          ${icon('mirror', 34)}
          <p class="empty-state-title">No capture sources found</p>
          <p class="empty-state-desc">Check Screen Recording permissions or click Refresh Sources to try again.</p>
        </div>
      `;
      return;
    }

    gridEl.innerHTML = filtered
      .map((s) => {
        const isSelected = s.id === selectedSourceId;
        return `
          <button
            type="button"
            class="source-card ${isSelected ? 'selected' : ''}"
            data-source-id="${escapeHtml(s.id)}"
          >
            <div class="source-thumb">
              ${s.thumbnail
                ? `<img src="${s.thumbnail}" alt="${escapeHtml(s.name)}" />`
                : icon(s.type === 'screen' ? 'monitor' : 'window', 32)}
            </div>
            <div class="source-info">
              <div class="source-name" title="${escapeHtml(s.name)}">${escapeHtml(s.name)}</div>
              <div class="source-type-row">
                <span class="badge ${s.type === 'screen' ? 'badge-accent' : 'badge-neutral'}">
                  ${s.type === 'screen' ? 'Display' : 'Window'}
                </span>
                ${isSelected ? `<span class="badge badge-success">${icon('check', 11)} Selected</span>` : ''}
              </div>
            </div>
          </button>
        `;
      })
      .join('');
  }

  async function refreshSources() {
    loading = true;
    renderSourcesGrid();
    try {
      const [sources, perm] = await Promise.all([
        api.capture.getSources(),
        api.permissions.getStatus(),
      ]);
      state.captureSources = sources || [];
      state.permissionStatus = perm;
      if (selectedSourceId && !state.captureSources.some((s) => s.id === selectedSourceId)) {
        selectedSourceId = null;
      }
      renderPermissionBanner();
    } catch (err) {
      showToast(`Failed to load capture sources: ${err.message}`, 'error');
    } finally {
      loading = false;
      renderSourcesGrid();
      updateStatusControls();
    }
  }

  function renderPermissionBanner() {
    const slot = container.querySelector('#mirror-perm-slot');
    if (!slot) return;
    const perm = state.permissionStatus;
    if (!perm || perm.granted) {
      slot.innerHTML = '';
      return;
    }
    slot.innerHTML = `
      <div class="alert alert-warning" style="margin-bottom:18px;">
        ${icon('shield', 18)}
        <div style="flex:1;">
          <strong>Screen Recording Permission Required</strong>
          <div>${escapeHtml(perm.message)}</div>
        </div>
        ${perm.canOpenSettings ? `
          <button type="button" class="btn btn-secondary btn-sm" id="mirror-open-perm-btn">
            Open Settings
          </button>
        ` : ''}
      </div>
    `;
    slot.querySelector('#mirror-open-perm-btn')?.addEventListener('click', () => {
      api.permissions.openSettings();
    });
  }

  container.innerHTML = `
    <div class="page-header">
      <div>
        <h1 class="page-title" style="display:flex;align-items:center;gap:10px;">
          Screen Mirror
          <span class="badge badge-neutral" id="mirror-live-badge">Idle</span>
        </h1>
        <p class="page-subtitle">Mirror an entire display or application window locally onto another monitor. Video only — no audio is captured.</p>
      </div>
      <div class="page-actions">
        <button class="btn btn-secondary" id="mirror-refresh-btn" type="button">
          ${icon('refresh', 14)} Refresh Sources
        </button>
        <button class="btn btn-secondary" id="mirror-pause-btn" type="button" disabled>
          ${icon('pause', 14)} Pause
        </button>
        <button class="btn btn-danger" id="mirror-stop-btn" type="button" disabled>
          ${icon('stop', 14)} Stop Mirroring
        </button>
        <button class="btn btn-primary" id="mirror-start-btn" type="button" disabled>
          ${icon('play', 14)} Start Mirroring
        </button>
      </div>
    </div>

    <div id="mirror-perm-slot"></div>

    <section class="card" style="margin-bottom:18px;">
      <div class="mirror-controls-bar" style="margin-bottom:0;">
        <div class="field" style="min-width:220px;">
          <label class="field-label" for="mirror-display-select">Output Display</label>
          <select id="mirror-display-select" class="select">
            ${state.displays.map((d) => `
              <option value="${d.id}" ${d.id === state.selectedDisplayId ? 'selected' : ''}>
                ${escapeHtml(d.name)} (${escapeHtml(d.resolution)})${d.isPrimary ? ' — Primary' : ''}
              </option>
            `).join('')}
          </select>
        </div>

        <div class="field" style="min-width:300px;flex:1;max-width:440px;">
          <span class="field-label">Mirror Flip Mode</span>
          ${renderFlipSelectorHtml({ id: 'mirror-flip-selector', currentMode: flipMode, inline: true })}
        </div>

        <div class="field">
          <span class="field-label">Scaling</span>
          <div class="segmented" id="mirror-fit-group">
            <button type="button" data-fit="contain" class="${objectFit === 'contain' ? 'active' : ''}">Fit</button>
            <button type="button" data-fit="cover" class="${objectFit === 'cover' ? 'active' : ''}">Fill</button>
          </div>
        </div>

        <div class="field">
          <span class="field-label">Output Window</span>
          <button class="btn btn-secondary" id="mirror-fullscreen-btn" type="button" disabled>
            ${icon('maximize', 14)} Fullscreen
          </button>
        </div>
      </div>
    </section>

    <section class="card">
      <div class="card-header">
        <div>
          <h2 class="card-title">${icon('mirror', 17)} Capture Sources</h2>
          <p class="card-subtitle">Mirror Studio's output window is automatically excluded to prevent recursive mirroring.</p>
        </div>
        <div class="segmented" id="mirror-filter-group">
          <button type="button" data-filter="all" class="active">All</button>
          <button type="button" data-filter="screen">Displays</button>
          <button type="button" data-filter="window">Windows</button>
        </div>
      </div>

      <div class="sources-grid" id="mirror-sources-grid"></div>
    </section>
  `;

  state.pageHandlers = {
    onCaptureStatus: updateStatusControls,
    onOutputStateChanged: updateStatusControls,
  };

  renderPermissionBanner();
  updateStatusControls();

  container.querySelector('#mirror-refresh-btn').addEventListener('click', refreshSources);

  container.querySelector('#mirror-filter-group').addEventListener('click', (e) => {
    const btn = e.target.closest('[data-filter]');
    if (!btn) return;
    sourceFilter = btn.dataset.filter;
    for (const el of container.querySelectorAll('#mirror-filter-group [data-filter]')) {
      el.classList.toggle('active', el === btn);
    }
    renderSourcesGrid();
  });

  container.querySelector('#mirror-sources-grid').addEventListener('click', (e) => {
    const card = e.target.closest('[data-source-id]');
    if (!card) return;
    selectedSourceId = card.dataset.sourceId;
    renderSourcesGrid();
    updateStatusControls();
  });

  container.querySelector('#mirror-display-select').addEventListener('change', async (e) => {
    const id = Number(e.target.value);
    try {
      await api.displays.select(id);
      state.selectedDisplayId = id;
      showToast('Output display updated.', 'success');
    } catch (err) {
      showToast(err.message, 'error');
    }
  });

  bindFlipSelector(container.querySelector('#mirror-flip-selector'), async (mode) => {
    flipMode = mode;
    await api.capture.setFlip(mode);
    state.prefs.mirror.flipMode = mode;
  });

  container.querySelector('#mirror-fit-group').addEventListener('click', async (e) => {
    const btn = e.target.closest('[data-fit]');
    if (!btn) return;
    objectFit = btn.dataset.fit;
    for (const el of container.querySelectorAll('#mirror-fit-group [data-fit]')) {
      el.classList.toggle('active', el === btn);
    }
    state.prefs = await api.prefs.update({ mirror: { objectFit } });
  });

  container.querySelector('#mirror-start-btn').addEventListener('click', async () => {
    const source = state.captureSources.find((s) => s.id === selectedSourceId);
    if (!source) {
      showToast('Select a display or window first.', 'warning');
      return;
    }
    try {
      const status = await api.capture.start({
        sourceId: source.id,
        sourceName: source.name,
        sourceType: source.type,
        flipMode,
        objectFit,
        displayId: state.selectedDisplayId,
        fullscreen: state.prefs.display.defaultFullscreen,
      });
      state.captureStatus = status;
      updateStatusControls();
      await refreshActivity();
      showToast(`Mirroring "${source.name}".`, 'success');
    } catch (err) {
      showToast(err.message, 'error');
    }
  });

  container.querySelector('#mirror-pause-btn').addEventListener('click', async () => {
    const nextPaused = !state.captureStatus.isPaused;
    state.captureStatus = await api.capture.pause(nextPaused);
    updateStatusControls();
  });

  container.querySelector('#mirror-stop-btn').addEventListener('click', async () => {
    state.captureStatus = await api.capture.stop();
    updateStatusControls();
    showToast('Screen mirroring stopped.', 'info');
  });

  container.querySelector('#mirror-fullscreen-btn').addEventListener('click', async () => {
    state.output = await api.output.setFullscreen(!state.output.isFullscreen);
    updateStatusControls();
  });

  refreshSources();
}
