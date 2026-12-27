/**
 * Mirror Studio — Dedicated Output Rendering Engine
 * Handles Teleprompter smooth requestAnimationFrame scrolling,
 * live Screen Mirroring video playback (video-only, zero audio),
 * and shared CSS flip transformations.
 */

import { getFlipTransform, computeNextScrollPosition, calculateScrollProgress } from '../scripts/shared.js';

const api = window.mirrorStudio;

const viewIdle = document.getElementById('view-idle');
const viewTeleprompter = document.getElementById('view-teleprompter');
const viewMirror = document.getElementById('view-mirror');

// Teleprompter elements
const tpTransformLayer = document.getElementById('tp-transform-layer');
const tpViewport = document.getElementById('tp-viewport');
const tpContent = document.getElementById('tp-content');
const tpGuideLine = document.getElementById('tp-guide-line');
const tpCountdown = document.getElementById('tp-countdown');

// Mirror elements
const mirrorTransformLayer = document.getElementById('mirror-transform-layer');
const mirrorVideo = document.getElementById('mirror-video');
const mirrorError = document.getElementById('mirror-error');
const mirrorErrorMessage = document.getElementById('mirror-error-message');

// Teleprompter runtime state
let tpConfig = {
  fontFamily: 'system-ui, -apple-system, BlinkMacSystemFont, "Segoe UI", Roboto, sans-serif',
  fontSize: 48,
  fontWeight: 600,
  textColor: '#FFFFFF',
  backgroundColor: '#000000',
  textAlign: 'center',
  lineHeight: 1.45,
  letterSpacing: 0,
  contentWidth: 80,
  marginX: 48,
  marginY: 48,
  speed: 60,
  reverse: false,
  countdownSeconds: 3,
  flipMode: 'none',
  verticalOffset: 35,
};

let tpPlaying = false;
let tpCountingDown = false;
let tpCountdownRemaining = 0;
let tpCountdownTimer = null;
let tpRafId = null;
let tpLastTimestamp = 0;
let tpScrollPos = 0;
let tpMaxScroll = 0;
let tpStatusEmitThrottle = 0;

// Mirror runtime state
let currentStream = null;
let mirrorPaused = false;

function setMode(mode) {
  viewIdle.classList.toggle('hidden', mode !== 'idle');
  viewTeleprompter.classList.toggle('hidden', mode !== 'teleprompter');
  viewMirror.classList.toggle('hidden', mode !== 'mirror');

  if (mode !== 'mirror') {
    stopMirrorStream(false);
  }
  if (mode !== 'teleprompter') {
    pauseTeleprompter();
  } else {
    recomputeScrollBounds();
    applyScrollTransform();
  }
}

/* ==================== TELEPROMPTER ENGINE ==================== */

function applyTeleprompterStyles() {
  viewTeleprompter.style.backgroundColor = tpConfig.backgroundColor;
  tpTransformLayer.style.transform = getFlipTransform(tpConfig.flipMode);

  tpContent.style.fontFamily = tpConfig.fontFamily;
  tpContent.style.fontSize = `${tpConfig.fontSize}px`;
  tpContent.style.fontWeight = String(tpConfig.fontWeight);
  tpContent.style.color = tpConfig.textColor;
  tpContent.style.textAlign = tpConfig.textAlign;
  tpContent.style.lineHeight = String(tpConfig.lineHeight);
  tpContent.style.letterSpacing = `${tpConfig.letterSpacing}px`;
  tpContent.style.width = `${tpConfig.contentWidth}%`;
  tpContent.style.paddingLeft = `${tpConfig.marginX}px`;
  tpContent.style.paddingRight = `${tpConfig.marginX}px`;

  const offsetPercent = tpConfig.verticalOffset ?? 35;
  tpGuideLine.style.top = `${offsetPercent}%`;
  tpContent.style.paddingTop = `${Math.round(window.innerHeight * (offsetPercent / 100)) + tpConfig.marginY}px`;
  tpContent.style.paddingBottom = `${Math.round(window.innerHeight * 0.75) + tpConfig.marginY}px`;

  recomputeScrollBounds();
  applyScrollTransform();
}

function recomputeScrollBounds() {
  const contentHeight = tpContent.scrollHeight;
  const viewHeight = tpViewport.clientHeight || window.innerHeight;
  tpMaxScroll = Math.max(0, contentHeight - viewHeight);
  if (tpScrollPos > tpMaxScroll) {
    tpScrollPos = tpMaxScroll;
  }
}

function applyScrollTransform() {
  tpContent.style.transform = `translate3d(0, ${-tpScrollPos}px, 0)`;
}

function emitTpStatus(force = false) {
  const now = performance.now();
  if (!force && now - tpStatusEmitThrottle < 100) return;
  tpStatusEmitThrottle = now;

  api.teleprompter.reportStatus({
    playing: tpPlaying,
    countingDown: tpCountingDown,
    countdown: tpCountdownRemaining,
    progress: calculateScrollProgress(tpScrollPos, tpMaxScroll),
    position: Math.round(tpScrollPos),
    maxScroll: Math.round(tpMaxScroll),
  });
}

function cancelCountdown() {
  if (tpCountdownTimer) {
    clearInterval(tpCountdownTimer);
    tpCountdownTimer = null;
  }
  tpCountingDown = false;
  tpCountdownRemaining = 0;
  tpCountdown.classList.add('hidden');
}

function startAnimationLoop() {
  if (tpRafId !== null) return;
  tpLastTimestamp = performance.now();

  const tick = (now) => {
    if (!tpPlaying) {
      tpRafId = null;
      return;
    }
    const deltaSeconds = (now - tpLastTimestamp) / 1000;
    tpLastTimestamp = now;

    const { position, reachedEnd } = computeNextScrollPosition({
      currentPosition: tpScrollPos,
      deltaSeconds,
      speedPxPerSec: tpConfig.speed,
      reverse: tpConfig.reverse,
      maxScroll: tpMaxScroll,
    });

    tpScrollPos = position;
    applyScrollTransform();
    emitTpStatus(false);

    if (reachedEnd) {
      tpPlaying = false;
      tpRafId = null;
      emitTpStatus(true);
      return;
    }

    tpRafId = requestAnimationFrame(tick);
  };

  tpRafId = requestAnimationFrame(tick);
}

function playTeleprompter({ skipCountdown = false } = {}) {
  if (tpPlaying || tpCountingDown) return;
  recomputeScrollBounds();

  const shouldCountdown =
    !skipCountdown &&
    tpConfig.countdownSeconds > 0 &&
    ((!tpConfig.reverse && tpScrollPos === 0) || (tpConfig.reverse && tpScrollPos >= tpMaxScroll));

  if (shouldCountdown) {
    tpCountingDown = true;
    tpCountdownRemaining = tpConfig.countdownSeconds;
    tpCountdown.textContent = String(tpCountdownRemaining);
    tpCountdown.classList.remove('hidden');
    emitTpStatus(true);

    tpCountdownTimer = setInterval(() => {
      tpCountdownRemaining -= 1;
      if (tpCountdownRemaining <= 0) {
        cancelCountdown();
        tpPlaying = true;
        startAnimationLoop();
        emitTpStatus(true);
      } else {
        tpCountdown.textContent = String(tpCountdownRemaining);
        emitTpStatus(true);
      }
    }, 1000);
    return;
  }

  tpPlaying = true;
  startAnimationLoop();
  emitTpStatus(true);
}

function pauseTeleprompter() {
  cancelCountdown();
  tpPlaying = false;
  if (tpRafId !== null) {
    cancelAnimationFrame(tpRafId);
    tpRafId = null;
  }
  emitTpStatus(true);
}

function resetTeleprompter() {
  pauseTeleprompter();
  recomputeScrollBounds();
  tpScrollPos = tpConfig.reverse ? tpMaxScroll : 0;
  applyScrollTransform();
  emitTpStatus(true);
}

/* ==================== SCREEN MIRRORING ENGINE ==================== */

function stopMirrorStream(report = true) {
  if (currentStream) {
    for (const track of currentStream.getTracks()) {
      track.stop();
    }
    currentStream = null;
  }
  mirrorVideo.srcObject = null;
  mirrorPaused = false;
  mirrorError.classList.add('hidden');
  if (report) {
    api.capture.reportStatus({ active: false, paused: false, error: null });
  }
}

async function startMirrorStream({ sourceId = null, flipMode = 'none', objectFit = 'contain' } = {}) {
  stopMirrorStream(false);
  mirrorTransformLayer.style.transform = getFlipTransform(flipMode);
  mirrorVideo.style.objectFit = objectFit === 'cover' ? 'cover' : 'contain';
  mirrorError.classList.add('hidden');

  let stream = null;

  try {
    // Primary path: getDisplayMedia handled by main-process setDisplayMediaRequestHandler.
    // Use plain { video: true, audio: false } to avoid OverconstrainedError on Wayland/PipeWire.
    try {
      stream = await navigator.mediaDevices.getDisplayMedia({
        video: true,
        audio: false,
      });
    } catch (displayMediaErr) {
      // Fallback for Electron desktopCapturer source ID (especially Linux X11/Wayland)
      if (!sourceId) throw displayMediaErr;
      stream = await navigator.mediaDevices.getUserMedia({
        audio: false,
        video: {
          mandatory: {
            chromeMediaSource: 'desktop',
            chromeMediaSourceId: sourceId,
          },
        },
      });
    }

    // Double-check and strip any audio tracks if the OS ever attached one
    for (const audioTrack of stream.getAudioTracks()) {
      audioTrack.stop();
      stream.removeTrack(audioTrack);
    }

    currentStream = stream;
    mirrorVideo.srcObject = stream;
    await mirrorVideo.play();

    const [videoTrack] = stream.getVideoTracks();
    if (videoTrack) {
      videoTrack.addEventListener('ended', () => {
        stopMirrorStream(true);
      });
    }

    api.capture.reportStatus({ active: true, paused: false, error: null });
  } catch (err) {
    const errName = err?.name ? `${err.name}: ` : '';
    const message =
      err?.name === 'NotAllowedError'
        ? 'Screen capture permission was denied. Grant access when prompted (or enable Screen Recording in your OS settings) and try again.'
        : `${errName}${err?.message || 'Could not start screen mirroring for the selected source.'}`;
    mirrorErrorMessage.textContent = message;
    mirrorError.classList.remove('hidden');
    api.capture.reportStatus({ active: false, paused: false, error: message });
  }
}

/* ==================== IPC SUBSCRIPTIONS ==================== */

api.output.onStateChanged((state) => {
  if (state && state.mode) {
    setMode(state.mode);
  }
});

api.teleprompter.onApplyState((payload) => {
  if (!payload) return;
  if (payload.config) {
    tpConfig = { ...tpConfig, ...payload.config };
  }
  if (typeof payload.content === 'string') {
    tpContent.textContent = payload.content;
  }
  applyTeleprompterStyles();
  emitTpStatus(true);
});

api.teleprompter.onApplyCommand(({ command, value }) => {
  switch (command) {
    case 'play':
      playTeleprompter();
      break;
    case 'pause':
      pauseTeleprompter();
      break;
    case 'toggle':
      if (tpPlaying || tpCountingDown) pauseTeleprompter();
      else playTeleprompter();
      break;
    case 'reset':
      resetTeleprompter();
      break;
    case 'setSpeed':
      tpConfig.speed = Number(value) || tpConfig.speed;
      break;
    case 'setFlip':
      tpConfig.flipMode = value;
      tpTransformLayer.style.transform = getFlipTransform(tpConfig.flipMode);
      break;
    case 'setReverse':
      tpConfig.reverse = Boolean(value);
      break;
    default:
      break;
  }
});

api.capture.onApplyStart((payload) => {
  setMode('mirror');
  startMirrorStream(payload || {});
});

api.capture.onApplyStop(() => {
  stopMirrorStream(true);
});

api.capture.onApplyPause(({ paused }) => {
  mirrorPaused = Boolean(paused);
  if (mirrorPaused) {
    mirrorVideo.pause();
  } else {
    mirrorVideo.play().catch(() => {});
  }
  api.capture.reportStatus({ active: Boolean(currentStream), paused: mirrorPaused, error: null });
});

api.capture.onApplyFlip(({ flipMode }) => {
  mirrorTransformLayer.style.transform = getFlipTransform(flipMode);
});

window.addEventListener('resize', () => {
  if (!viewTeleprompter.classList.contains('hidden')) {
    applyTeleprompterStyles();
  }
});

window.addEventListener('keydown', (event) => {
  if (event.key === 'Escape') {
    api.output.exitFullscreen();
  } else if (event.code === 'Space' && !viewTeleprompter.classList.contains('hidden')) {
    event.preventDefault();
    if (tpPlaying || tpCountingDown) pauseTeleprompter();
    else playTeleprompter();
  }
});

window.addEventListener('beforeunload', () => {
  stopMirrorStream(false);
  pauseTeleprompter();
});

// Signal main process that output window is ready to receive state
api.output.ready();
