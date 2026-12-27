/**
 * Mirror Studio — Main Renderer Application Bootstrap & Controller
 */

import { icon } from './icons.js';
import { escapeHtml } from './utils.js';
import { renderDashboard } from './pages/dashboard.js';
import { renderTeleprompter } from './pages/teleprompter.js';
import { renderScreenMirror } from './pages/screen-mirror.js';
import { renderDisplays } from './pages/displays.js';
import { renderPreferences } from './pages/preferences.js';

const api = window.mirrorStudio;

const PAGES = {
  dashboard: renderDashboard,
  teleprompter: renderTeleprompter,
  mirror: renderScreenMirror,
  displays: renderDisplays,
  preferences: renderPreferences,
};

const appState = {
  activePage: 'dashboard',
  appInfo: { name: 'Mirror Studio', version: '1.0.0', platform: '' },
  prefs: null,
  displays: [],
  selectedDisplayId: null,
  output: { isOpen: false, isFullscreen: false, alwaysOnTop: false, mode: 'idle', displayId: null, displayName: null },
  scripts: [],
  activeScriptId: null,
  activity: [],
  tpStatus: { playing: false, countingDown: false, countdown: 0, progress: 0, position: 0, maxScroll: 0 },
  captureStatus: { isCapturing: false, isPaused: false, selectedSourceId: null, activeSource: null, error: null },
  captureSources: [],
  permissionStatus: null,
  pageCleanup: null,
  pageHandlers: {},
};

const mainContent = document.getElementById('main-content');
const sidebarNav = document.getElementById('sidebar-nav');
const themeToggleBtn = document.getElementById('theme-toggle-btn');
const toastContainer = document.getElementById('toast-container');
const modalRoot = document.getElementById('modal-root');

export function showToast(message, type = 'info', duration = 3200) {
  const el = document.createElement('div');
  el.className = `toast ${type}`;
  const iconName = type === 'success' ? 'check' : type === 'error' ? 'warning' : type === 'warning' ? 'warning' : 'info';
  el.innerHTML = `${icon(iconName, 16)}<span>${escapeHtml(message)}</span>`;
  toastContainer.appendChild(el);
  setTimeout(() => {
    el.remove();
  }, duration);
}

export function showModal({ title, description, inputLabel = null, inputValue = '', confirmText = 'Confirm', danger = false }) {
  return new Promise((resolve) => {
    const hasInput = inputLabel !== null;
    modalRoot.innerHTML = `
      <div class="modal-backdrop" role="dialog" aria-modal="true" aria-labelledby="modal-title">
        <div class="modal">
          <h2 class="modal-title" id="modal-title">${escapeHtml(title)}</h2>
          <p class="modal-desc">${escapeHtml(description)}</p>
          ${hasInput ? `
            <div class="field">
              <label class="field-label" for="modal-input">${escapeHtml(inputLabel)}</label>
              <input id="modal-input" class="input" type="text" value="${escapeHtml(inputValue)}" />
            </div>
          ` : ''}
          <div class="modal-actions">
            <button type="button" class="btn btn-secondary" data-action="cancel">Cancel</button>
            <button type="button" class="btn ${danger ? 'btn-danger' : 'btn-primary'}" data-action="confirm">${escapeHtml(confirmText)}</button>
          </div>
        </div>
      </div>
    `;

    const input = modalRoot.querySelector('#modal-input');
    const close = (result) => {
      modalRoot.innerHTML = '';
      resolve(result);
    };

    if (input) {
      input.focus();
      input.select();
      input.addEventListener('keydown', (e) => {
        if (e.key === 'Enter') close(input.value.trim());
        if (e.key === 'Escape') close(null);
      });
    }

    modalRoot.querySelector('[data-action="cancel"]').addEventListener('click', () => close(null));
    modalRoot.querySelector('[data-action="confirm"]').addEventListener('click', () => {
      close(hasInput ? input.value.trim() : true);
    });
  });
}

function applyTheme(theme) {
  const safeTheme = theme === 'light' ? 'light' : 'dark';
  document.documentElement.setAttribute('data-theme', safeTheme);
  document.getElementById('theme-toggle-icon').innerHTML = icon(safeTheme === 'light' ? 'sun' : 'moon', 16);
  document.getElementById('theme-toggle-text').textContent = safeTheme === 'light' ? 'Light Theme' : 'Dark Theme';
}

function updateSidebarStatus() {
  const dot = document.getElementById('sidebar-output-dot');
  const label = document.getElementById('sidebar-output-label');
  if (appState.captureStatus.isCapturing) {
    dot.className = 'status-dot live';
    label.textContent = appState.captureStatus.isPaused ? 'Mirror Paused' : 'Mirroring Live';
  } else if (appState.output.isOpen) {
    dot.className = 'status-dot online';
    label.textContent =
      appState.output.mode === 'teleprompter'
        ? appState.tpStatus.playing
          ? 'Prompter Playing'
          : 'Prompter Ready'
        : 'Output Open';
  } else {
    dot.className = 'status-dot';
    label.textContent = 'Output Closed';
  }
}

export async function refreshActivity() {
  appState.activity = await api.activity.list();
}

export async function setTheme(theme) {
  const updated = await api.prefs.update({ theme });
  appState.prefs = updated;
  applyTheme(updated.theme);
}

export function navigate(pageId) {
  if (!PAGES[pageId]) return;
  if (typeof appState.pageCleanup === 'function') {
    appState.pageCleanup();
    appState.pageCleanup = null;
  }
  appState.pageHandlers = {};
  appState.activePage = pageId;

  for (const btn of sidebarNav.querySelectorAll('.nav-item')) {
    btn.classList.toggle('active', btn.dataset.page === pageId);
  }

  const cleanup = PAGES[pageId](mainContent, ctx);
  if (typeof cleanup === 'function') {
    appState.pageCleanup = cleanup;
  }
  mainContent.scrollTop = 0;
}

const ctx = {
  api,
  state: appState,
  navigate,
  showToast,
  showModal,
  setTheme,
  applyTheme,
  refreshActivity,
  updateSidebarStatus,
  reRenderCurrentPage: () => navigate(appState.activePage),
};

function setupStaticIcons() {
  for (const el of document.querySelectorAll('[data-icon]')) {
    el.innerHTML = icon(el.dataset.icon, 18);
  }
}

function setupGlobalShortcuts() {
  window.addEventListener('keydown', (event) => {
    const target = event.target;
    const isTyping =
      target &&
      (target.tagName === 'TEXTAREA' ||
        target.tagName === 'INPUT' ||
        target.tagName === 'SELECT' ||
        target.isContentEditable);

    const mod = event.metaKey || event.ctrlKey;

    if (mod && event.key.toLowerCase() === 's') {
      if (appState.activePage === 'teleprompter' && appState.pageHandlers.saveScript) {
        event.preventDefault();
        appState.pageHandlers.saveScript();
      }
      return;
    }

    if (mod && event.key.toLowerCase() === 'n') {
      if (appState.activePage === 'teleprompter' && appState.pageHandlers.newScript) {
        event.preventDefault();
        appState.pageHandlers.newScript();
      }
      return;
    }

    if (event.key === 'Escape' && appState.output.isFullscreen) {
      api.output.setFullscreen(false);
      return;
    }

    if (isTyping) return;

    if (event.code === 'Space' && appState.activePage === 'teleprompter' && appState.pageHandlers.togglePlay) {
      event.preventDefault();
      appState.pageHandlers.togglePlay();
    } else if (event.key === 'ArrowUp' && appState.activePage === 'teleprompter' && appState.pageHandlers.adjustSpeed) {
      event.preventDefault();
      appState.pageHandlers.adjustSpeed(5);
    } else if (event.key === 'ArrowDown' && appState.activePage === 'teleprompter' && appState.pageHandlers.adjustSpeed) {
      event.preventDefault();
      appState.pageHandlers.adjustSpeed(-5);
    }
  });
}

async function init() {
  setupStaticIcons();

  const [info, prefs, displaySnap, outputState, scripts, activity, permissionStatus] = await Promise.all([
    api.app.getInfo(),
    api.prefs.get(),
    api.displays.getAll(),
    api.output.getState(),
    api.scripts.list(),
    api.activity.list(),
    api.permissions.getStatus(),
  ]);

  appState.appInfo = info;
  appState.prefs = prefs;
  appState.displays = displaySnap.displays || [];
  appState.selectedDisplayId = displaySnap.selectedDisplayId;
  appState.output = outputState;
  appState.scripts = scripts || [];
  appState.activeScriptId = scripts[0]?.id || null;
  appState.activity = activity || [];
  appState.permissionStatus = permissionStatus;

  document.getElementById('sidebar-version').textContent = `v${info.version}`;
  applyTheme(prefs.theme);
  updateSidebarStatus();

  sidebarNav.addEventListener('click', (event) => {
    const btn = event.target.closest('button[data-page]');
    if (!btn) return;
    navigate(btn.dataset.page);
  });

  themeToggleBtn.addEventListener('click', () => {
    const next = appState.prefs.theme === 'dark' ? 'light' : 'dark';
    setTheme(next);
  });

  // Live IPC subscriptions
  api.displays.onChanged((snapshot) => {
    const prevSelected = appState.selectedDisplayId;
    appState.displays = snapshot.displays || [];
    appState.selectedDisplayId = snapshot.selectedDisplayId;

    if (snapshot.reason === 'disconnected' && snapshot.disconnectedDisplayId === prevSelected) {
      showToast('Output display disconnected. Switched to fallback display.', 'warning', 4500);
    }
    if (appState.pageHandlers.onDisplaysChanged) {
      appState.pageHandlers.onDisplaysChanged(snapshot);
    } else if (appState.activePage === 'dashboard' || appState.activePage === 'displays') {
      navigate(appState.activePage);
    }
  });

  api.output.onStateChanged((state) => {
    appState.output = state;
    updateSidebarStatus();
    if (appState.pageHandlers.onOutputStateChanged) {
      appState.pageHandlers.onOutputStateChanged(state);
    }
  });

  api.teleprompter.onStatus((status) => {
    appState.tpStatus = status;
    updateSidebarStatus();
    if (appState.pageHandlers.onTpStatus) {
      appState.pageHandlers.onTpStatus(status);
    }
  });

  api.capture.onStatus((status) => {
    appState.captureStatus = status;
    updateSidebarStatus();
    if (status.error) {
      showToast(status.error, 'error', 5000);
    }
    if (appState.pageHandlers.onCaptureStatus) {
      appState.pageHandlers.onCaptureStatus(status);
    }
  });

  setupGlobalShortcuts();
  navigate('dashboard');
}

init().catch((err) => {
  console.error('[Mirror Studio] Failed to initialize:', err);
  mainContent.innerHTML = `
    <div class="alert alert-danger">
      ${icon('warning', 20)}
      <div>
        <strong>Failed to start Mirror Studio</strong>
        <div>${escapeHtml(err.message)}</div>
      </div>
    </div>
  `;
});
