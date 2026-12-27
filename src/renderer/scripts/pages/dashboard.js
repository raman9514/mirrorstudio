/**
 * Dashboard Page — Real-time Connected Displays, Quick Actions, and Recent Activity.
 */

import { icon } from '../icons.js';
import { escapeHtml, formatRelativeTime } from '../utils.js';

export function renderDashboard(container, ctx) {
  const { state, api, navigate, showToast } = ctx;
  const selectedDisplay = state.displays.find((d) => d.id === state.selectedDisplayId) || null;
  const outputLabel = state.output.isOpen
    ? state.captureStatus.isCapturing
      ? 'Mirroring Live'
      : state.output.mode === 'teleprompter'
        ? 'Teleprompter'
        : 'Open'
    : 'Closed';

  container.innerHTML = `
    <div class="page-header">
      <div>
        <h1 class="page-title">Dashboard</h1>
        <p class="page-subtitle">Manage your connected monitors, launch outputs, and review recent sessions.</p>
      </div>
      <div class="page-actions">
        ${state.output.isOpen ? `
          <button class="btn btn-secondary" id="dash-close-output" type="button">
            ${icon('close', 15)} Close Output
          </button>
        ` : `
          <button class="btn btn-primary" id="dash-open-output" type="button">
            ${icon('external', 15)} Open Output Window
          </button>
        `}
      </div>
    </div>

    <div class="stats-row">
      <div class="stat-card">
        <div class="stat-label">Connected Displays</div>
        <div class="stat-value">${state.displays.length}</div>
      </div>
      <div class="stat-card">
        <div class="stat-label">Output Target</div>
        <div class="stat-value" style="font-size:15px;white-space:nowrap;overflow:hidden;text-overflow:ellipsis;">
          ${escapeHtml(selectedDisplay ? selectedDisplay.name : 'None')}
        </div>
      </div>
      <div class="stat-card">
        <div class="stat-label">Output Status</div>
        <div class="stat-value">${escapeHtml(outputLabel)}</div>
      </div>
      <div class="stat-card">
        <div class="stat-label">Saved Scripts</div>
        <div class="stat-value">${state.scripts.length}</div>
      </div>
    </div>

    <div class="dashboard-grid">
      <div style="display:flex;flex-direction:column;gap:20px;">
        <section class="card">
          <div class="card-header">
            <div>
              <h2 class="card-title">${icon('monitor', 17)} Connected Displays</h2>
              <p class="card-subtitle">Select which display receives the Mirror Studio output window.</p>
            </div>
            <button class="btn btn-ghost btn-sm" id="dash-refresh-displays" type="button">
              ${icon('refresh', 14)} Refresh
            </button>
          </div>
          <div class="display-list" id="dash-display-list">
            ${state.displays.length === 0 ? `
              <div class="empty-state">
                ${icon('monitor', 32)}
                <p class="empty-state-title">No displays detected</p>
                <p class="empty-state-desc">Connect a monitor and click Refresh to detect available displays.</p>
              </div>
            ` : state.displays.map((d) => {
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
                        <span class="badge badge-success">Connected</span>
                      </div>
                      <div class="display-details">
                        ${escapeHtml(d.resolution)} • Scale ${d.scaleFactor}x • ID: ${escapeHtml(d.id)}
                      </div>
                    </div>
                  </div>
                  <button
                    class="btn ${isSelected ? 'btn-primary' : 'btn-secondary'} btn-sm"
                    type="button"
                    data-select-display="${d.id}"
                  >
                    ${isSelected ? `${icon('check', 13)} Selected` : 'Use as Output'}
                  </button>
                </div>
              `;
            }).join('')}
          </div>
        </section>

        <section class="card">
          <div class="card-header">
            <div>
              <h2 class="card-title">${icon('dashboard', 17)} Quick Actions</h2>
              <p class="card-subtitle">Jump directly to common workflows.</p>
            </div>
          </div>
          <div class="quick-actions-grid">
            <button class="quick-action-card" type="button" data-nav="teleprompter">
              <span class="quick-action-icon">${icon('teleprompter', 18)}</span>
              <div>
                <div class="quick-action-title">Open Teleprompter</div>
                <div class="quick-action-desc">Write scripts and scroll with mirror flips.</div>
              </div>
            </button>
            <button class="quick-action-card" type="button" data-nav="mirror">
              <span class="quick-action-icon">${icon('mirror', 18)}</span>
              <div>
                <div class="quick-action-title">Start Screen Mirroring</div>
                <div class="quick-action-desc">Mirror a display or window live.</div>
              </div>
            </button>
            <button class="quick-action-card" type="button" data-nav="displays">
              <span class="quick-action-icon">${icon('displays', 18)}</span>
              <div>
                <div class="quick-action-title">Manage Displays</div>
                <div class="quick-action-desc">Inspect layout, scaling, and output mode.</div>
              </div>
            </button>
            <button class="quick-action-card" type="button" data-nav="preferences">
              <span class="quick-action-icon">${icon('preferences', 18)}</span>
              <div>
                <div class="quick-action-title">Open Preferences</div>
                <div class="quick-action-desc">Configure theme, defaults, and shortcuts.</div>
              </div>
            </button>
          </div>
        </section>
      </div>

      <section class="card">
        <div class="card-header">
          <div>
            <h2 class="card-title">${icon('clock', 17)} Recent Activity</h2>
            <p class="card-subtitle">Saved scripts and real application sessions.</p>
          </div>
        </div>
        <div class="activity-list">
          ${state.activity.length === 0 ? `
            <div class="empty-state">
              ${icon('clock', 30)}
              <p class="empty-state-title">No recent activity</p>
              <p class="empty-state-desc">Your saved scripts and mirroring sessions will appear here automatically.</p>
            </div>
          ` : state.activity.map((item) => {
            const ic = item.type === 'script' ? 'file' : item.type === 'mirror' ? 'mirror' : 'info';
            return `
              <div class="activity-item">
                ${icon(ic, 15)}
                <div class="activity-body">
                  <div class="activity-title">${escapeHtml(item.title)}</div>
                  <div class="activity-meta">
                    ${escapeHtml(item.detail ? `${item.detail} • ` : '')}${escapeHtml(formatRelativeTime(item.timestamp))}
                  </div>
                </div>
              </div>
            `;
          }).join('')}
        </div>
      </section>
    </div>
  `;

  for (const btn of container.querySelectorAll('[data-nav]')) {
    btn.addEventListener('click', () => navigate(btn.dataset.nav));
  }

  for (const btn of container.querySelectorAll('[data-select-display]')) {
    btn.addEventListener('click', async () => {
      try {
        const displayId = Number(btn.dataset.selectDisplay);
        await api.displays.select(displayId);
        state.selectedDisplayId = displayId;
        showToast('Output display updated.', 'success');
        renderDashboard(container, ctx);
      } catch (err) {
        showToast(err.message, 'error');
      }
    });
  }

  container.querySelector('#dash-refresh-displays')?.addEventListener('click', async () => {
    const snap = await api.displays.getAll();
    state.displays = snap.displays || [];
    state.selectedDisplayId = snap.selectedDisplayId;
    renderDashboard(container, ctx);
    showToast(`Detected ${state.displays.length} display(s).`, 'info');
  });

  container.querySelector('#dash-open-output')?.addEventListener('click', async () => {
    try {
      const output = await api.output.open({
        displayId: state.selectedDisplayId,
        fullscreen: state.prefs.display.defaultFullscreen,
      });
      state.output = output;
      showToast('Output window opened.', 'success');
      renderDashboard(container, ctx);
    } catch (err) {
      showToast(err.message, 'error');
    }
  });

  container.querySelector('#dash-close-output')?.addEventListener('click', async () => {
    state.output = await api.output.close();
    showToast('Output window closed.', 'info');
    renderDashboard(container, ctx);
  });
}
