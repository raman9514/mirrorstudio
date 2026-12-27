/**
 * Teleprompter Mode Page
 * Full script editor, local persistence, typography settings,
 * smooth scrolling controls, 4-mode flip engine, and real-time output sync.
 */

import { icon } from '../icons.js';
import { FONT_OPTIONS, LIMITS, getFlipTransform } from '../shared.js';
import { escapeHtml, countWords, debounce } from '../utils.js';
import { renderFlipSelectorHtml, bindFlipSelector } from '../components/flip-selector.js';

export function renderTeleprompter(container, ctx) {
  const { state, api, showToast, showModal, refreshActivity } = ctx;
  const cfg = { ...state.prefs.teleprompter };

  let activeScript = state.scripts.find((s) => s.id === state.activeScriptId) || state.scripts[0] || null;
  if (activeScript) {
    state.activeScriptId = activeScript.id;
  }

  let draftTitle = activeScript ? activeScript.title : 'Untitled Script';
  let draftContent = activeScript ? activeScript.content : '';
  let dirty = false;

  const saveConfigDebounced = debounce(async () => {
    try {
      const updated = await api.prefs.update({ teleprompter: { ...cfg } });
      state.prefs = updated;
    } catch (err) {
      console.error('Failed saving teleprompter prefs:', err);
    }
  }, 220);

  function syncOutput() {
    api.teleprompter.sync({
      scriptId: activeScript ? activeScript.id : null,
      title: draftTitle,
      content: draftContent,
      config: { ...cfg },
    });
    updateMiniPreview();
  }

  function updateMiniPreview() {
    const box = container.querySelector('#tp-preview-box');
    const txt = container.querySelector('#tp-preview-text');
    if (!box || !txt) return;
    box.style.backgroundColor = cfg.backgroundColor;
    txt.style.color = cfg.textColor;
    txt.style.fontFamily = cfg.fontFamily;
    txt.style.fontWeight = String(cfg.fontWeight);
    txt.style.textAlign = cfg.textAlign;
    txt.style.transform = getFlipTransform(cfg.flipMode);
    const firstLine = draftContent.trim().split('\n')[0] || 'Preview text appears here';
    txt.textContent = firstLine;
  }

  function updateTransportUI(status = state.tpStatus) {
    const playBtn = container.querySelector('#tp-play-btn');
    const progressFill = container.querySelector('#tp-progress-fill');
    const progressLabel = container.querySelector('#tp-progress-label');
    if (playBtn) {
      if (status.countingDown) {
        playBtn.innerHTML = `${icon('pause', 15)} Starting (${status.countdown})`;
      } else if (status.playing) {
        playBtn.innerHTML = `${icon('pause', 15)} Pause`;
      } else {
        playBtn.innerHTML = `${icon('play', 15)} Play`;
      }
    }
    if (progressFill) {
      progressFill.style.width = `${Math.min(100, Math.max(0, status.progress || 0))}%`;
    }
    if (progressLabel) {
      progressLabel.textContent = `${Math.round(status.progress || 0)}%`;
    }
  }

  function updateFullscreenButton() {
    const fsBtn = container.querySelector('#tp-fullscreen-btn');
    if (!fsBtn) return;
    fsBtn.innerHTML = state.output.isFullscreen
      ? `${icon('minimize', 15)} Exit Fullscreen`
      : `${icon('maximize', 15)} Fullscreen Output`;
  }

  function renderScriptList() {
    const listEl = container.querySelector('#tp-script-list');
    if (!listEl) return;
    if (state.scripts.length === 0) {
      listEl.innerHTML = `
        <div class="empty-state" style="padding:20px 8px;">
          ${icon('file', 24)}
          <p class="empty-state-desc">No scripts saved yet. Click New to begin.</p>
        </div>
      `;
      return;
    }
    listEl.innerHTML = state.scripts
      .map(
        (s) => `
          <div class="script-item ${activeScript && s.id === activeScript.id ? 'active' : ''}" data-script-id="${escapeHtml(s.id)}">
            <div style="min-width:0;flex:1;cursor:pointer;" data-open-script="${escapeHtml(s.id)}">
              <div class="script-item-title">${escapeHtml(s.title)}</div>
              <div class="script-item-meta">${countWords(s.content)} words</div>
            </div>
            <button type="button" class="btn btn-ghost btn-icon" data-rename-script="${escapeHtml(s.id)}" title="Rename script">
              ${icon('edit', 13)}
            </button>
            <button type="button" class="btn btn-ghost btn-icon" data-delete-script="${escapeHtml(s.id)}" title="Delete script">
              ${icon('trash', 13)}
            </button>
          </div>
        `
      )
      .join('');
  }

  async function ensureOutputOpen({ fullscreen = null } = {}) {
    const output = await api.output.open({
      displayId: state.selectedDisplayId,
      fullscreen: fullscreen !== null ? fullscreen : state.prefs.display.defaultFullscreen,
      mode: 'teleprompter',
      alwaysOnTop: cfg.alwaysOnTop,
    });
    state.output = output;
    syncOutput();
    updateFullscreenButton();
  }

  async function saveCurrentScript() {
    const title = draftTitle.trim() || 'Untitled Script';
    try {
      const saved = await api.scripts.save({
        id: activeScript ? activeScript.id : null,
        title,
        content: draftContent,
      });
      activeScript = saved;
      state.activeScriptId = saved.id;
      state.scripts = await api.scripts.list();
      dirty = false;
      const dirtyEl = container.querySelector('#tp-dirty-badge');
      if (dirtyEl) dirtyEl.style.display = 'none';
      renderScriptList();
      await refreshActivity();
      showToast(`Saved "${saved.title}".`, 'success');
    } catch (err) {
      showToast(err.message, 'error');
    }
  }

  function createNewScript() {
    activeScript = null;
    state.activeScriptId = null;
    draftTitle = 'Untitled Script';
    draftContent = '';
    dirty = true;
    container.querySelector('#tp-title-input').value = draftTitle;
    container.querySelector('#tp-content-input').value = draftContent;
    container.querySelector('#tp-word-count').textContent = '0 words';
    container.querySelector('#tp-dirty-badge').style.display = 'inline-flex';
    renderScriptList();
    syncOutput();
    container.querySelector('#tp-title-input').focus();
  }

  async function togglePlay() {
    if (!state.output.isOpen || state.output.mode !== 'teleprompter') {
      await ensureOutputOpen({ fullscreen: false });
    }
    api.teleprompter.sendCommand('toggle');
  }

  function adjustSpeed(delta) {
    cfg.speed = Math.min(LIMITS.MAX_SPEED, Math.max(LIMITS.MIN_SPEED, cfg.speed + delta));
    const slider = container.querySelector('#tp-speed-slider');
    const val = container.querySelector('#tp-speed-val');
    if (slider) slider.value = String(cfg.speed);
    if (val) val.textContent = `${cfg.speed} px/s`;
    api.teleprompter.sendCommand('setSpeed', cfg.speed);
    saveConfigDebounced();
  }

  container.innerHTML = `
    <div class="page-header">
      <div>
        <h1 class="page-title">Teleprompter</h1>
        <p class="page-subtitle">Write scripts, customize appearance, and control mirrored playback in real time.</p>
      </div>
      <div class="page-actions">
        <button class="btn btn-secondary" id="tp-open-window-btn" type="button">
          ${icon('external', 15)} Launch Output
        </button>
        <button class="btn btn-primary" id="tp-fullscreen-btn" type="button">
          ${icon('maximize', 15)} Fullscreen Output
        </button>
      </div>
    </div>

    <div class="teleprompter-layout">
      <!-- Left: Saved Scripts -->
      <section class="card tp-panel">
        <div class="card-header" style="margin-bottom:10px;">
          <h2 class="card-title" style="font-size:14px;">${icon('file', 15)} Scripts</h2>
          <button class="btn btn-primary btn-sm" id="tp-new-script-btn" type="button">
            ${icon('plus', 13)} New
          </button>
        </div>
        <div class="script-list" id="tp-script-list"></div>
      </section>

      <!-- Center: Script Editor & Transport -->
      <section class="card tp-panel">
        <div class="tp-editor-header">
          <input id="tp-title-input" class="input" type="text" value="${escapeHtml(draftTitle)}" placeholder="Script title" aria-label="Script title" />
          <span id="tp-dirty-badge" class="badge badge-warning" style="display:none;">Unsaved</span>
          <button class="btn btn-secondary" id="tp-save-script-btn" type="button">
            ${icon('save', 14)} Save
          </button>
        </div>

        <textarea id="tp-content-input" class="tp-editor-textarea" placeholder="Write or paste your teleprompter script here...">${escapeHtml(draftContent)}</textarea>

        <div class="progress-bar-track" aria-label="Scroll progress">
          <div class="progress-bar-fill" id="tp-progress-fill"></div>
        </div>

        <div class="tp-transport">
          <div class="tp-transport-group">
            <button class="btn btn-primary" id="tp-play-btn" type="button">
              ${icon('play', 15)} Play
            </button>
            <button class="btn btn-secondary" id="tp-reset-btn" type="button">
              ${icon('reset', 14)} Reset
            </button>
            <label class="field-row" style="gap:6px;cursor:pointer;font-size:12.5px;color:var(--text-secondary);">
              <input type="checkbox" id="tp-reverse-toggle" ${cfg.reverse ? 'checked' : ''} />
              Reverse
            </label>
          </div>
          <div class="tp-transport-group" style="font-size:12px;color:var(--text-secondary);">
            <span id="tp-word-count">${countWords(draftContent)} words</span>
            <span>•</span>
            <span id="tp-progress-label">0%</span>
          </div>
        </div>
      </section>

      <!-- Right: Appearance & Flip Controls -->
      <section class="card tp-panel">
        <div class="tp-panel-scroll">
          <div class="tp-preview-box" id="tp-preview-box">
            <div class="tp-preview-text" id="tp-preview-text"></div>
          </div>

          <div class="field">
            <span class="field-label">Flip Mode (Live)</span>
            ${renderFlipSelectorHtml({ id: 'tp-flip-selector', currentMode: cfg.flipMode })}
          </div>

          <div class="field">
            <div class="field-row">
              <label class="field-label" for="tp-speed-slider">Scroll Speed</label>
              <span class="field-value" id="tp-speed-val">${cfg.speed} px/s</span>
            </div>
            <input id="tp-speed-slider" type="range" min="${LIMITS.MIN_SPEED}" max="${LIMITS.MAX_SPEED}" step="5" value="${cfg.speed}" />
          </div>

          <div class="field">
            <div class="field-row">
              <label class="field-label" for="tp-countdown-slider">Start Countdown</label>
              <span class="field-value" id="tp-countdown-val">${cfg.countdownSeconds}s</span>
            </div>
            <input id="tp-countdown-slider" type="range" min="0" max="${LIMITS.MAX_COUNTDOWN}" step="1" value="${cfg.countdownSeconds}" />
          </div>

          <div class="divider" style="margin:4px 0;"></div>

          <div class="field">
            <label class="field-label" for="tp-font-select">Font Family</label>
            <select id="tp-font-select" class="select">
              ${FONT_OPTIONS.map((f) => `<option value="${escapeHtml(f.value)}" ${cfg.fontFamily === f.value ? 'selected' : ''}>${escapeHtml(f.label)}</option>`).join('')}
            </select>
          </div>

          <div class="field">
            <div class="field-row">
              <label class="field-label" for="tp-fontsize-slider">Font Size</label>
              <span class="field-value" id="tp-fontsize-val">${cfg.fontSize}px</span>
            </div>
            <input id="tp-fontsize-slider" type="range" min="${LIMITS.MIN_FONT_SIZE}" max="${LIMITS.MAX_FONT_SIZE}" step="2" value="${cfg.fontSize}" />
          </div>

          <div class="field">
            <label class="field-label" for="tp-weight-select">Font Weight</label>
            <select id="tp-weight-select" class="select">
              ${[400, 500, 600, 700, 800].map((w) => `<option value="${w}" ${cfg.fontWeight === w ? 'selected' : ''}>${w}</option>`).join('')}
            </select>
          </div>

          <div class="field">
            <span class="field-label">Color Presets</span>
            <div class="preset-row">
              <button type="button" class="preset-chip" data-preset="dark">White / Black</button>
              <button type="button" class="preset-chip" data-preset="light">Black / White</button>
            </div>
          </div>

          <div class="field-row">
            <div class="field" style="flex:1;">
              <label class="field-label" for="tp-text-color">Text</label>
              <div class="color-input-group">
                <input id="tp-text-color" type="color" value="${cfg.textColor}" />
              </div>
            </div>
            <div class="field" style="flex:1;">
              <label class="field-label" for="tp-bg-color">Background</label>
              <div class="color-input-group">
                <input id="tp-bg-color" type="color" value="${cfg.backgroundColor}" />
              </div>
            </div>
          </div>

          <div class="field">
            <span class="field-label">Alignment</span>
            <div class="segmented" id="tp-align-group" style="width:100%;">
              ${['left', 'center', 'right'].map((a) => `<button type="button" data-align="${a}" class="${cfg.textAlign === a ? 'active' : ''}" style="flex:1;text-transform:capitalize;">${a}</button>`).join('')}
            </div>
          </div>

          <div class="field">
            <div class="field-row">
              <label class="field-label" for="tp-lh-slider">Line Spacing</label>
              <span class="field-value" id="tp-lh-val">${cfg.lineHeight}</span>
            </div>
            <input id="tp-lh-slider" type="range" min="${LIMITS.MIN_LINE_HEIGHT}" max="${LIMITS.MAX_LINE_HEIGHT}" step="0.05" value="${cfg.lineHeight}" />
          </div>

          <div class="field">
            <div class="field-row">
              <label class="field-label" for="tp-ls-slider">Letter Spacing</label>
              <span class="field-value" id="tp-ls-val">${cfg.letterSpacing}px</span>
            </div>
            <input id="tp-ls-slider" type="range" min="${LIMITS.MIN_LETTER_SPACING}" max="${LIMITS.MAX_LETTER_SPACING}" step="0.5" value="${cfg.letterSpacing}" />
          </div>

          <div class="field">
            <div class="field-row">
              <label class="field-label" for="tp-width-slider">Content Width</label>
              <span class="field-value" id="tp-width-val">${cfg.contentWidth}%</span>
            </div>
            <input id="tp-width-slider" type="range" min="${LIMITS.MIN_CONTENT_WIDTH}" max="${LIMITS.MAX_CONTENT_WIDTH}" step="2" value="${cfg.contentWidth}" />
          </div>

          <div class="field">
            <div class="field-row">
              <label class="field-label" for="tp-margin-slider">Horizontal Margin</label>
              <span class="field-value" id="tp-margin-val">${cfg.marginX}px</span>
            </div>
            <input id="tp-margin-slider" type="range" min="${LIMITS.MIN_MARGIN}" max="${LIMITS.MAX_MARGIN}" step="4" value="${cfg.marginX}" />
          </div>

          <div class="field">
            <div class="field-row">
              <label class="field-label" for="tp-offset-slider">Guide Line Position</label>
              <span class="field-value" id="tp-offset-val">${cfg.verticalOffset ?? 35}%</span>
            </div>
            <input id="tp-offset-slider" type="range" min="${LIMITS.MIN_VERTICAL_OFFSET}" max="${LIMITS.MAX_VERTICAL_OFFSET}" step="1" value="${cfg.verticalOffset ?? 35}" />
          </div>

          <div class="field-row">
            <span class="field-label">Always on Top</span>
            <label class="switch">
              <input type="checkbox" id="tp-ontop-toggle" ${cfg.alwaysOnTop ? 'checked' : ''} />
              <span class="switch-slider"></span>
            </label>
          </div>
        </div>
      </section>
    </div>
  `;

  renderScriptList();
  updateMiniPreview();
  updateTransportUI();
  updateFullscreenButton();

  // Register shortcut handlers
  state.pageHandlers = {
    saveScript: saveCurrentScript,
    newScript: createNewScript,
    togglePlay,
    adjustSpeed,
    onTpStatus: updateTransportUI,
    onOutputStateChanged: updateFullscreenButton,
  };

  // Script list delegation
  container.querySelector('#tp-script-list').addEventListener('click', async (event) => {
    const openEl = event.target.closest('[data-open-script]');
    if (openEl) {
      const id = openEl.dataset.openScript;
      const found = state.scripts.find((s) => s.id === id);
      if (!found) return;
      activeScript = found;
      state.activeScriptId = found.id;
      draftTitle = found.title;
      draftContent = found.content;
      dirty = false;
      container.querySelector('#tp-title-input').value = draftTitle;
      container.querySelector('#tp-content-input').value = draftContent;
      container.querySelector('#tp-word-count').textContent = `${countWords(draftContent)} words`;
      container.querySelector('#tp-dirty-badge').style.display = 'none';
      renderScriptList();
      syncOutput();
      api.teleprompter.sendCommand('reset');
      return;
    }

    const renameBtn = event.target.closest('[data-rename-script]');
    if (renameBtn) {
      const id = renameBtn.dataset.renameScript;
      const target = state.scripts.find((s) => s.id === id);
      if (!target) return;
      const newTitle = await showModal({
        title: 'Rename Script',
        description: 'Enter a new title for this teleprompter script.',
        inputLabel: 'Script Title',
        inputValue: target.title,
        confirmText: 'Rename',
      });
      if (!newTitle) return;
      try {
        await api.scripts.rename(id, newTitle);
        state.scripts = await api.scripts.list();
        if (activeScript && activeScript.id === id) {
          activeScript = state.scripts.find((s) => s.id === id);
          draftTitle = activeScript.title;
          container.querySelector('#tp-title-input').value = draftTitle;
        }
        renderScriptList();
        showToast('Script renamed.', 'success');
      } catch (err) {
        showToast(err.message, 'error');
      }
      return;
    }

    const deleteBtn = event.target.closest('[data-delete-script]');
    if (deleteBtn) {
      const id = deleteBtn.dataset.deleteScript;
      const target = state.scripts.find((s) => s.id === id);
      if (!target) return;
      const confirmed = await showModal({
        title: 'Delete Script',
        description: `Are you sure you want to delete "${target.title}"? This action cannot be undone.`,
        confirmText: 'Delete',
        danger: true,
      });
      if (!confirmed) return;
      await api.scripts.delete(id);
      state.scripts = await api.scripts.list();
      if (activeScript && activeScript.id === id) {
        activeScript = state.scripts[0] || null;
        state.activeScriptId = activeScript ? activeScript.id : null;
        draftTitle = activeScript ? activeScript.title : 'Untitled Script';
        draftContent = activeScript ? activeScript.content : '';
        container.querySelector('#tp-title-input').value = draftTitle;
        container.querySelector('#tp-content-input').value = draftContent;
        container.querySelector('#tp-word-count').textContent = `${countWords(draftContent)} words`;
        syncOutput();
      }
      renderScriptList();
      showToast('Script deleted.', 'info');
    }
  });

  // Editor listeners
  const syncDebounced = debounce(syncOutput, 100);
  container.querySelector('#tp-title-input').addEventListener('input', (e) => {
    draftTitle = e.target.value;
    dirty = true;
    container.querySelector('#tp-dirty-badge').style.display = 'inline-flex';
  });
  container.querySelector('#tp-content-input').addEventListener('input', (e) => {
    draftContent = e.target.value;
    dirty = true;
    container.querySelector('#tp-dirty-badge').style.display = 'inline-flex';
    container.querySelector('#tp-word-count').textContent = `${countWords(draftContent)} words`;
    syncDebounced();
  });

  container.querySelector('#tp-new-script-btn').addEventListener('click', createNewScript);
  container.querySelector('#tp-save-script-btn').addEventListener('click', saveCurrentScript);

  // Transport controls
  container.querySelector('#tp-play-btn').addEventListener('click', togglePlay);
  container.querySelector('#tp-reset-btn').addEventListener('click', () => {
    api.teleprompter.sendCommand('reset');
  });
  container.querySelector('#tp-reverse-toggle').addEventListener('change', (e) => {
    cfg.reverse = e.target.checked;
    api.teleprompter.sendCommand('setReverse', cfg.reverse);
    saveConfigDebounced();
  });

  // Output launch buttons
  container.querySelector('#tp-open-window-btn').addEventListener('click', async () => {
    try {
      await ensureOutputOpen({ fullscreen: false });
      showToast('Teleprompter output opened.', 'success');
    } catch (err) {
      showToast(err.message, 'error');
    }
  });

  container.querySelector('#tp-fullscreen-btn').addEventListener('click', async () => {
    try {
      if (state.output.isOpen && state.output.isFullscreen) {
        state.output = await api.output.setFullscreen(false);
      } else {
        await ensureOutputOpen({ fullscreen: true });
      }
      updateFullscreenButton();
    } catch (err) {
      showToast(err.message, 'error');
    }
  });

  // Flip selector
  bindFlipSelector(container.querySelector('#tp-flip-selector'), (mode) => {
    cfg.flipMode = mode;
    api.teleprompter.sendCommand('setFlip', mode);
    updateMiniPreview();
    saveConfigDebounced();
  });

  // Sliders & typography
  const bindRange = (id, key, labelId, suffix, parse = Number) => {
    const el = container.querySelector(id);
    const lbl = container.querySelector(labelId);
    el.addEventListener('input', () => {
      cfg[key] = parse(el.value);
      if (lbl) lbl.textContent = `${cfg[key]}${suffix}`;
      if (key === 'speed') {
        api.teleprompter.sendCommand('setSpeed', cfg.speed);
      } else {
        syncOutput();
      }
      saveConfigDebounced();
    });
  };

  bindRange('#tp-speed-slider', 'speed', '#tp-speed-val', ' px/s', Math.round);
  bindRange('#tp-countdown-slider', 'countdownSeconds', '#tp-countdown-val', 's', Math.round);
  bindRange('#tp-fontsize-slider', 'fontSize', '#tp-fontsize-val', 'px', Math.round);
  bindRange('#tp-lh-slider', 'lineHeight', '#tp-lh-val', '', (v) => Number(parseFloat(v).toFixed(2)));
  bindRange('#tp-ls-slider', 'letterSpacing', '#tp-ls-val', 'px', (v) => Number(parseFloat(v).toFixed(1)));
  bindRange('#tp-width-slider', 'contentWidth', '#tp-width-val', '%', Math.round);
  bindRange('#tp-margin-slider', 'marginX', '#tp-margin-val', 'px', Math.round);
  bindRange('#tp-offset-slider', 'verticalOffset', '#tp-offset-val', '%', Math.round);

  container.querySelector('#tp-font-select').addEventListener('change', (e) => {
    cfg.fontFamily = e.target.value;
    syncOutput();
    saveConfigDebounced();
  });

  container.querySelector('#tp-weight-select').addEventListener('change', (e) => {
    cfg.fontWeight = Number(e.target.value);
    syncOutput();
    saveConfigDebounced();
  });

  container.querySelector('#tp-text-color').addEventListener('input', (e) => {
    cfg.textColor = e.target.value.toUpperCase();
    syncOutput();
    saveConfigDebounced();
  });

  container.querySelector('#tp-bg-color').addEventListener('input', (e) => {
    cfg.backgroundColor = e.target.value.toUpperCase();
    syncOutput();
    saveConfigDebounced();
  });

  for (const presetBtn of container.querySelectorAll('[data-preset]')) {
    presetBtn.addEventListener('click', () => {
      if (presetBtn.dataset.preset === 'dark') {
        cfg.textColor = '#FFFFFF';
        cfg.backgroundColor = '#000000';
      } else {
        cfg.textColor = '#000000';
        cfg.backgroundColor = '#FFFFFF';
      }
      container.querySelector('#tp-text-color').value = cfg.textColor;
      container.querySelector('#tp-bg-color').value = cfg.backgroundColor;
      syncOutput();
      saveConfigDebounced();
    });
  }

  container.querySelector('#tp-align-group').addEventListener('click', (e) => {
    const btn = e.target.closest('[data-align]');
    if (!btn) return;
    cfg.textAlign = btn.dataset.align;
    for (const el of container.querySelectorAll('#tp-align-group [data-align]')) {
      el.classList.toggle('active', el === btn);
    }
    syncOutput();
    saveConfigDebounced();
  });

  container.querySelector('#tp-ontop-toggle').addEventListener('change', async (e) => {
    cfg.alwaysOnTop = e.target.checked;
    state.output = await api.output.setAlwaysOnTop(cfg.alwaysOnTop);
    saveConfigDebounced();
  });

  // Push current script/config immediately if output window is already in teleprompter mode
  if (state.output.isOpen && state.output.mode === 'teleprompter') {
    syncOutput();
  }
}
