import { ARENA_WIDTH, ARENA_HEIGHT } from './config.js';

/**
 * Unified One-Input Controller (v3.0.0 — Hold to Slow-Mo -> Aim -> Snap-Launch)
 * Works identically on Mouse (LMB), Single-Thumb Touch, or Keyboard (Space + WASD/Mouse).
 */
export function createInputController(canvas) {
  const state = {
    mode: 'pc',
    moveX: 0,
    moveY: 0,
    aimAngle: -Math.PI / 2,
    isHolding: false,
    holdDuration: 0,
    lastHoldDuration: 0,
    launchReleased: false,
    retryPressed: false,
    pointerLogical: { x: ARENA_WIDTH * 0.5, y: ARENA_HEIGHT * 0.35, active: false },
  };

  const keys = new Set();
  let pointerHeld = false;
  let activePointerId = null;
  let spaceHeld = false;
  let inputDisabled = false;
  let pendingLaunch = false;
  let pendingRetry = false;
  let latestPlayerX = ARENA_WIDTH * 0.5;
  let latestPlayerY = ARENA_HEIGHT * 0.78;
  let dragOrigin = null;

  function toLogical(clientX, clientY) {
    const rect = canvas.getBoundingClientRect();
    const scaleX = rect.width > 0 ? ARENA_WIDTH / rect.width : 1;
    const scaleY = rect.height > 0 ? ARENA_HEIGHT / rect.height : 1;
    return {
      x: (clientX - rect.left) * scaleX,
      y: (clientY - rect.top) * scaleY,
    };
  }

  function clearAllKeys() {
    keys.clear();
    pointerHeld = false;
    activePointerId = null;
    spaceHeld = false;
    pendingLaunch = false;
    pendingRetry = false;
    dragOrigin = null;
    state.moveX = 0;
    state.moveY = 0;
    state.isHolding = false;
    state.holdDuration = 0;
    state.launchReleased = false;
  }

  function setDisabled(disabled) {
    inputDisabled = disabled;
    if (disabled) clearAllKeys();
  }

  function updateAimFromPointer(pt) {
    if (!pt) return;
    if (dragOrigin && Math.hypot(pt.x - dragOrigin.x, pt.y - dragOrigin.y) > 10) {
      // Allow both aim-toward-cursor and slingshot-pull? Aim toward cursor feels instant & natural
      state.aimAngle = Math.atan2(pt.y - latestPlayerY, pt.x - latestPlayerX);
    } else {
      const dx = pt.x - latestPlayerX;
      const dy = pt.y - latestPlayerY;
      if (dx * dx + dy * dy > 16) {
        state.aimAngle = Math.atan2(dy, dx);
      }
    }
  }

  function onPointerDown(e) {
    if (inputDisabled) return;
    if (e.button !== undefined && e.button !== 0 && e.pointerType === 'mouse') return;
    state.mode = e.pointerType === 'touch' ? 'touch' : 'pc';
    const pt = toLogical(e.clientX, e.clientY);
    state.pointerLogical.x = pt.x;
    state.pointerLogical.y = pt.y;
    state.pointerLogical.active = true;
    activePointerId = e.pointerId;
    pointerHeld = true;
    dragOrigin = { x: pt.x, y: pt.y };
    state.holdDuration = 0;
    updateAimFromPointer(pt);
    try { canvas.setPointerCapture?.(e.pointerId); } catch {}
  }

  function onPointerMove(e) {
    if (inputDisabled) return;
    const pt = toLogical(e.clientX, e.clientY);
    state.pointerLogical.x = pt.x;
    state.pointerLogical.y = pt.y;
    state.pointerLogical.active = true;
    if (pointerHeld && (activePointerId === null || e.pointerId === activePointerId)) {
      updateAimFromPointer(pt);
    }
  }

  function onPointerUp(e) {
    if (activePointerId !== null && e.pointerId !== activePointerId) return;
    if (pointerHeld && !inputDisabled) {
      state.lastHoldDuration = state.holdDuration;
      pendingLaunch = true;
    }
    pointerHeld = false;
    activePointerId = null;
    dragOrigin = null;
  }

  function onKeyDown(e) {
    if (e.code === 'KeyR') {
      pendingRetry = true;
    }
    if (inputDisabled) return;
    if (e.code === 'Space' || e.code === 'KeyW' || e.code === 'KeyA' || e.code === 'KeyS' || e.code === 'KeyD' || e.code.startsWith('Arrow')) {
      e.preventDefault();
    }
    keys.add(e.code);
    if (e.code === 'Space' && !e.repeat) {
      spaceHeld = true;
      state.holdDuration = 0;
      if (state.pointerLogical.active) {
        updateAimFromPointer(state.pointerLogical);
      }
    }
  }

  function onKeyUp(e) {
    keys.delete(e.code);
    if (e.code === 'Space' && spaceHeld) {
      spaceHeld = false;
      if (!inputDisabled) {
        state.lastHoldDuration = state.holdDuration;
        pendingLaunch = true;
      }
    }
  }

  canvas.addEventListener('pointerdown', onPointerDown);
  window.addEventListener('pointermove', onPointerMove);
  window.addEventListener('pointerup', onPointerUp);
  window.addEventListener('pointercancel', onPointerUp);
  window.addEventListener('keydown', onKeyDown);
  window.addEventListener('keyup', onKeyUp);
  window.addEventListener('blur', clearAllKeys);

  function update(dt, playerX, playerY) {
    latestPlayerX = playerX;
    latestPlayerY = playerY;

    let mx = 0;
    let my = 0;
    if (keys.has('KeyA') || keys.has('ArrowLeft')) mx -= 1;
    if (keys.has('KeyD') || keys.has('ArrowRight')) mx += 1;
    if (keys.has('KeyW') || keys.has('ArrowUp')) my -= 1;
    if (keys.has('KeyS') || keys.has('ArrowDown')) my += 1;
    const len = Math.hypot(mx, my);
    if (len > 1) { mx /= len; my /= len; }
    state.moveX = mx;
    state.moveY = my;

    state.isHolding = !inputDisabled && (pointerHeld || spaceHeld);
    if (state.isHolding) {
      state.holdDuration += dt;
      if (pointerHeld && state.pointerLogical.active) {
        updateAimFromPointer(state.pointerLogical);
      } else if (len > 0.1) {
        state.aimAngle = Math.atan2(my, mx);
      } else if (state.pointerLogical.active) {
        updateAimFromPointer(state.pointerLogical);
      }
    }

    state.launchReleased = pendingLaunch;
    pendingLaunch = false;
    state.retryPressed = pendingRetry;
    pendingRetry = false;

    return state;
  }

  function setCombatContext({ playerX, playerY }) {
    if (Number.isFinite(playerX)) latestPlayerX = playerX;
    if (Number.isFinite(playerY)) latestPlayerY = playerY;
  }

  function destroy() {
    canvas.removeEventListener('pointerdown', onPointerDown);
    window.removeEventListener('pointermove', onPointerMove);
    window.removeEventListener('pointerup', onPointerUp);
    window.removeEventListener('pointercancel', onPointerUp);
    window.removeEventListener('keydown', onKeyDown);
    window.removeEventListener('keyup', onKeyUp);
    window.removeEventListener('blur', clearAllKeys);
  }

  return {
    state,
    update,
    setCombatContext,
    setDisabled,
    clearAllKeys,
    destroy,
  };
}
