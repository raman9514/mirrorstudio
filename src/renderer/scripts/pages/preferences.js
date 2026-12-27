/**
 * Preferences Page — Appearance, Display Defaults, Teleprompter Defaults, Shortcuts & Data Management.
 */

import { icon } from '../icons.js';
import { FONT_OPTIONS, FLIP_OPTIONS, LIMITS } from '../shared.js';
import { escapeHtml } from '../utils.js';

export function renderPreferences(container, ctx) {
  const { state, api, showToast, showModal, setTheme, applyTheme, navigate } = ctx;
  const prefs = state.prefs;

  container.innerHTML = `
    <div class="page-header">
      <div>
        <h1 class="page-title">Preferences</h1>
        <p class="page-subtitle">Configure default behavior, appearance, keyboard shortcuts, and local storage.</p>
      </div>
    </div>

    <div class="prefs-grid">
      <!-- Appearance -->
      <section class="card">
        <div class="card-header">
          <h2 class="card-title">${icon('sun', 17)} Appearance</h2>
        </div>
        <div class="pref-row">
          <div>
            <div class="pref-info-title">Application Theme</div>
            <div class="pref-info-desc">Saved locally and restored on next launch.</div>
          </div>
          <div class="segmented" id="pref-theme-group">
            <button type="button" data-theme-choice="dark" class="${prefs.theme === 'dark' ? 'active' : ''}">Dark</button>
            <button type="button" data-theme-choice="light" class="${prefs.theme === 'light' ? 'active' : ''}">Light</button>
          </div>
        </div>
      </section>

      <!-- Display Defaults -->
      <section class="card">
        <div class="card-header">
          <h2 class="card-title">${icon('monitor', 17)} Display Defaults</h2>
        </div>
        <div class="pref-row">
          <div>
            <div class="pref-info-title">Default Output Display</div>
            <div class="pref-info-desc">Used when no previous display is available.</div>
          </div>
          <select id="pref-default-display" class="select" style="width:190px;">
            <option value="">Auto (Prefer External)</option>
            ${state.displays.map((d) => `
              <option value="${d.id}" ${prefs.display.defaultDisplayId === d.id ? 'selected' : ''}>
                ${escapeHtml(d.name)}
              </option>
            `).join('')}
          </select>
        </div>
        <div class="pref-row">
          <div>
            <div class="pref-info-title">Default Fullscreen Output</div>
            <div class="pref-info-desc">Launch output window directly in fullscreen mode.</div>
          </div>
          <label class="switch">
            <input type="checkbox" id="pref-default-fs" ${prefs.display.defaultFullscreen ? 'checked' : ''} />
            <span class="switch-slider"></span>
          </label>
        </div>
        <div class="pref-row">
          <div>
            <div class="pref-info-title">Remember Last Selected Display</div>
            <div class="pref-info-desc">Automatically restore your previous monitor target.</div>
          </div>
          <label class="switch">
            <input type="checkbox" id="pref-remember-display" ${prefs.display.rememberLastDisplay ? 'checked' : ''} />
            <span class="switch-slider"></span>
          </label>
        </div>
      </section>

      <!-- Teleprompter Defaults -->
      <section class="card">
        <div class="card-header">
          <h2 class="card-title">${icon('teleprompter', 17)} Teleprompter Defaults</h2>
        </div>
        <div class="pref-row">
          <div class="pref-info-title">Default Font</div>
          <select id="pref-tp-font" class="select" style="width:190px;">
            ${FONT_OPTIONS.map((f) => `<option value="${escapeHtml(f.value)}" ${prefs.teleprompter.fontFamily === f.value ? 'selected' : ''}>${escapeHtml(f.label)}</option>`).join('')}
          </select>
        </div>
        <div class="pref-row">
          <div class="pref-info-title">Default Font Size (px)</div>
          <input id="pref-tp-size" class="input" type="number" min="${LIMITS.MIN_FONT_SIZE}" max="${LIMITS.MAX_FONT_SIZE}" value="${prefs.teleprompter.fontSize}" style="width:100px;" />
        </div>
        <div class="pref-row">
          <div class="pref-info-title">Default Scroll Speed (px/s)</div>
          <input id="pref-tp-speed" class="input" type="number" min="${LIMITS.MIN_SPEED}" max="${LIMITS.MAX_SPEED}" value="${prefs.teleprompter.speed}" style="width:100px;" />
        </div>
        <div class="pref-row">
          <div class="pref-info-title">Default Flip Mode</div>
          <select id="pref-tp-flip" class="select" style="width:160px;">
            ${FLIP_OPTIONS.map((f) => `<option value="${f.id}" ${prefs.teleprompter.flipMode === f.id ? 'selected' : ''}>${f.label}</option>`).join('')}
          </select>
        </div>
        <div class="pref-row">
          <div class="pref-info-title">Default Colors</div>
          <div style="display:flex;gap:10px;align-items:center;">
            <label style="display:flex;align-items:center;gap:5px;font-size:12px;color:var(--text-secondary);">
              Text <input id="pref-tp-text" type="color" value="${prefs.teleprompter.textColor}" />
            </label>
            <label style="display:flex;align-items:center;gap:5px;font-size:12px;color:var(--text-secondary);">
              BG <input id="pref-tp-bg" type="color" value="${prefs.teleprompter.backgroundColor}" />
            </label>
          </div>
        </div>
      </section>

      <!-- Keyboard Shortcuts -->
      <section class="card">
        <div class="card-header">
          <h2 class="card-title">${icon('keyboard', 17)} Keyboard Shortcuts</h2>
        </div>
        <div class="shortcut-row">
          <span>Play / Pause Teleprompter</span>
          <span class="kbd">Space</span>
        </div>
        <div class="shortcut-row">
          <span>Increase Scroll Speed</span>
          <span class="kbd">Up Arrow</span>
        </div>
        <div class="shortcut-row">
          <span>Decrease Scroll Speed</span>
          <span class="kbd">Down Arrow</span>
        </div>
        <div class="shortcut-row">
          <span>Exit Output Fullscreen</span>
          <span class="kbd">Escape</span>
        </div>
        <div class="shortcut-row">
          <span>Save Current Script</span>
          <span class="kbd">${state.appInfo.platform === 'darwin' ? 'Cmd' : 'Ctrl'} + S</span>
        </div>
        <div class="shortcut-row">
          <span>New Script</span>
          <span class="kbd">${state.appInfo.platform === 'darwin' ? 'Cmd' : 'Ctrl'} + N</span>
        </div>
      </section>

      <!-- Data Management -->
      <section class="card" style="grid-column:1 / -1;">
        <div class="card-header">
          <h2 class="card-title">${icon('shield', 17)} Data Management &amp; About</h2>
        </div>
        <div class="pref-row">
          <div>
            <div class="pref-info-title">Saved Scripts (${state.scripts.length})</div>
            <div class="pref-info-desc">Scripts are stored locally on this computer and never uploaded.</div>
          </div>
          <button class="btn btn-secondary btn-sm" id="pref-view-scripts" type="button">
            Open Teleprompter Scripts
          </button>
        </div>
        <div class="pref-row">
          <div>
            <div class="pref-info-title">Clear Recent Activity</div>
            <div class="pref-info-desc">Remove all entries from the Dashboard recent activity list.</div>
          </div>
          <button class="btn btn-secondary btn-sm" id="pref-clear-activity" type="button">
            Clear Activity
          </button>
        </div>
        <div class="pref-row">
          <div>
            <div class="pref-info-title">Reset Preferences</div>
            <div class="pref-info-desc">Restore theme, display, teleprompter, and mirroring defaults.</div>
          </div>
          <button class="btn btn-danger btn-sm" id="pref-reset-all" type="button">
            Reset Preferences
          </button>
        </div>
        <div class="pref-row">
          <div>
            <div class="pref-info-title">Mirror Studio v${escapeHtml(state.appInfo.version)}</div>
            <div class="pref-info-desc">
              Electron ${escapeHtml(state.appInfo.electronVersion || 'N/A')} • Node ${escapeHtml(state.appInfo.nodeVersion || 'N/A')} • ${escapeHtml(state.appInfo.platform)} (${escapeHtml(state.appInfo.arch)})
            </div>
          </div>
        </div>
      </section>
    </div>
  `;

  container.querySelector('#pref-theme-group').addEventListener('click', async (e) => {
    const btn = e.target.closest('[data-theme-choice]');
    if (!btn) return;
    await setTheme(btn.dataset.themeChoice);
    for (const el of container.querySelectorAll('#pref-theme-group [data-theme-choice]')) {
      el.classList.toggle('active', el === btn);
    }
    showToast(`Switched to ${btn.dataset.themeChoice} theme.`, 'success');
  });

  const updateDisplayPref = async (patch) => {
    state.prefs = await api.prefs.update({ display: { ...state.prefs.display, ...patch } });
    showToast('Display preference saved.', 'success');
  };

  container.querySelector('#pref-default-display').addEventListener('change', (e) => {
    updateDisplayPref({ defaultDisplayId: e.target.value ? Number(e.target.value) : null });
  });
  container.querySelector('#pref-default-fs').addEventListener('change', (e) => {
    updateDisplayPref({ defaultFullscreen: e.target.checked });
  });
  container.querySelector('#pref-remember-display').addEventListener('change', (e) => {
    updateDisplayPref({ rememberLastDisplay: e.target.checked });
  });

  const updateTpPref = async (patch) => {
    state.prefs = await api.prefs.update({ teleprompter: { ...state.prefs.teleprompter, ...patch } });
  };

  container.querySelector('#pref-tp-font').addEventListener('change', (e) => updateTpPref({ fontFamily: e.target.value }));
  container.querySelector('#pref-tp-size').addEventListener('change', (e) => updateTpPref({ fontSize: Number(e.target.value) }));
  container.querySelector('#pref-tp-speed').addEventListener('change', (e) => updateTpPref({ speed: Number(e.target.value) }));
  container.querySelector('#pref-tp-flip').addEventListener('change', (e) => updateTpPref({ flipMode: e.target.value }));
  container.querySelector('#pref-tp-text').addEventListener('change', (e) => updateTpPref({ textColor: e.target.value }));
  container.querySelector('#pref-tp-bg').addEventListener('change', (e) => updateTpPref({ backgroundColor: e.target.value }));

  container.querySelector('#pref-view-scripts').addEventListener('click', () => navigate('teleprompter'));

  container.querySelector('#pref-clear-activity').addEventListener('click', async () => {
    const confirmed = await showModal({
      title: 'Clear Recent Activity',
      description: 'Are you sure you want to clear your recent activity history?',
      confirmText: 'Clear',
      danger: true,
    });
    if (!confirmed) return;
    state.activity = await api.activity.clear();
    showToast('Recent activity cleared.', 'info');
  });

  container.querySelector('#pref-reset-all').addEventListener('click', async () => {
    const confirmed = await showModal({
      title: 'Reset Preferences',
      description: 'This resets all settings to their factory defaults. Saved scripts will not be deleted.',
      confirmText: 'Reset',
      danger: true,
    });
    if (!confirmed) return;
    state.prefs = await api.prefs.reset();
    applyTheme(state.prefs.theme);
    showToast('Preferences reset to defaults.', 'success');
    renderPreferences(container, ctx);
  });
}
