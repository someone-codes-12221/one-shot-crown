import { ARENA_WIDTH, ARENA_HEIGHT, INPUT_CONFIG, PARRY_CONFIG, PLAYER_CONFIG } from './config.js';

/**
 * Unified Cross-Platform Input Controller (v0.4.0):
 * - PC: ZERO passive mouse-stare! Hold Space (when loaded) plants feet, shows aim laser,
 *   steers via WASD/Arrows (or optional mouse move assist while Space held), and fires on release.
 *   Shift or RMB cancels Space aim without firing.
 * - Mobile Touch: Dual-pointerId left joystick + right smart-parry / yank (100% intact).
 */
export function createInputController(canvas) {
  const state = {
    mode: 'pc',
    moveX: 0,
    moveY: 0,
    rawMoveX: 0,
    rawMoveY: 0,
    aimAngle: -Math.PI / 2,
    isAiming: false,
    fireReleased: false,
    parryPressed: false,
    dashPressed: false,
    dashAngle: null,
    yankHeld: false,
    retryPressed: false,
    mouseLogical: { x: ARENA_WIDTH * 0.5, y: ARENA_HEIGHT * 0.35, hasMoved: false },
  };

  const joystick = {
    active: false,
    originX: 0,
    originY: 0,
    dx: 0,
    dy: 0,
  };

  const keys = new Set();
  let rmbHeld = false;
  let lmbAimHeld = false;
  let spaceAimHeld = false;
  let inputDisabled = false;
  let mouseMovedDuringAim = false;
  let lastMouseX = 0;
  let lastMouseY = 0;

  let leftPointerId = null;
  let rightPointerId = null;
  let rightOriginX = 0;
  let rightOriginY = 0;
  let rightDraggedEnough = false;
  let rightYankActive = false;
  let rightFlickConsumed = false;
  let rightDownTime = 0;

  let pendingFire = false;
  let pendingParry = false;
  let pendingDash = false;
  let pendingDashAngle = null;
  let pendingRetry = false;

  let currentLoaded = true;
  let isPlayerDashing = false;
  let latestPlayerX = ARENA_WIDTH * 0.5;
  let latestPlayerY = ARENA_HEIGHT * 0.78;
  let latestBulletX = 0;
  let latestBulletY = 0;
  let latestBulletActive = false;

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
    rmbHeld = false;
    lmbAimHeld = false;
    spaceAimHeld = false;
    mouseMovedDuringAim = false;
    pendingFire = false;
    pendingParry = false;
    pendingDash = false;
    pendingDashAngle = null;
    pendingRetry = false;
    state.moveX = 0;
    state.moveY = 0;
    state.rawMoveX = 0;
    state.rawMoveY = 0;
    state.isAiming = false;
    state.yankHeld = false;
  }

  function setDisabled(disabled) {
    inputDisabled = disabled;
    if (disabled) clearAllKeys();
  }

  function onKeyDown(e) {
    if (inputDisabled) return;

    const code = e.code;
    if (code === 'Space') {
      e.preventDefault();
      state.mode = 'pc';
      if (!e.repeat) {
        pendingRetry = true;
        if (currentLoaded) {
          spaceAimHeld = true;
          mouseMovedDuringAim = false;
        } else {
          pendingParry = true;
        }
      }
      return;
    }

    if (
      code === 'KeyW' || code === 'KeyA' || code === 'KeyS' || code === 'KeyD' ||
      code === 'ArrowUp' || code === 'ArrowDown' || code === 'ArrowLeft' || code === 'ArrowRight'
    ) {
      state.mode = 'pc';
      keys.add(code);
      mouseMovedDuringAim = false;
    } else if (code === 'ShiftLeft' || code === 'ShiftRight') {
      state.mode = 'pc';
      keys.add(code);
      if (spaceAimHeld) {
        spaceAimHeld = false; // Cancel Aim Stance cleanly
      }
    } else if (code === 'KeyR') {
      state.mode = 'pc';
      if (!e.repeat) {
        pendingRetry = true;
      }
    } else if ((code === 'ControlLeft' || code === 'KeyO') && !e.repeat && !e.shiftKey && !e.altKey && !e.metaKey) {
      // Do NOT preventDefault on ControlLeft so browser Ctrl+R / Ctrl+Shift+R still work
      state.mode = 'pc';
      pendingDash = true;
      pendingDashAngle = null;
    }
  }

  function onKeyUp(e) {
    keys.delete(e.code);
    if (inputDisabled) return;

    if (e.code === 'Space') {
      e.preventDefault();
      if (spaceAimHeld) {
        spaceAimHeld = false;
        if (currentLoaded) {
          pendingFire = true;
        }
      }
    }
  }

  function onPointerDown(e) {
    if (inputDisabled) return;

    if (e.pointerType === 'touch') {
      state.mode = 'touch';
      const pt = toLogical(e.clientX, e.clientY);

      if (pt.x < INPUT_CONFIG.leftZoneMaxX && leftPointerId === null) {
        leftPointerId = e.pointerId;
        joystick.active = true;
        joystick.originX = pt.x;
        joystick.originY = pt.y;
        joystick.dx = 0;
        joystick.dy = 0;
        state.moveX = 0;
        state.moveY = 0;
      } else if (pt.x >= INPUT_CONFIG.leftZoneMaxX && rightPointerId === null) {
        rightPointerId = e.pointerId;
        rightOriginX = pt.x;
        rightOriginY = pt.y;
        rightDraggedEnough = false;
        rightYankActive = false;
        rightFlickConsumed = false;
        rightDownTime = performance.now();

        if (!currentLoaded) {
          if (isPlayerDashing) {
            // Mid-Dash Instant Manual Parry (zero wait for lift)
            pendingParry = true;
            rightFlickConsumed = true;
          } else {
            const distToBullet = latestBulletActive
              ? Math.hypot(latestBulletX - latestPlayerX, latestBulletY - latestPlayerY)
              : Infinity;

            if (distToBullet <= PARRY_CONFIG.smartTouchRange) {
              pendingParry = true;
              rightFlickConsumed = true;
            } else {
              rightYankActive = true;
            }
          }
        }
      }
      return;
    }

    state.mode = 'pc';
    const pt = toLogical(e.clientX, e.clientY);
    state.mouseLogical.x = pt.x;
    state.mouseLogical.y = pt.y;
    state.mouseLogical.hasMoved = true;

    if (e.button === 0) {
      if (currentLoaded) {
        lmbAimHeld = true;
        state.aimAngle = Math.atan2(pt.y - latestPlayerY, pt.x - latestPlayerX);
      } else {
        pendingParry = true;
      }
    } else if (e.button === 2) {
      rmbHeld = true;
      if (spaceAimHeld) {
        spaceAimHeld = false;
      }
      lmbAimHeld = false;
    }
  }

  function onPointerMove(e) {
    if (inputDisabled) return;

    if (e.pointerType === 'touch') {
      state.mode = 'touch';
      const pt = toLogical(e.clientX, e.clientY);

      if (e.pointerId === leftPointerId) {
        const rawDx = pt.x - joystick.originX;
        const rawDy = pt.y - joystick.originY;
        const dist = Math.hypot(rawDx, rawDy);
        const maxR = INPUT_CONFIG.joystickMaxRadius;

        if (dist > maxR) {
          const scale = maxR / dist;
          joystick.dx = rawDx * scale;
          joystick.dy = rawDy * scale;
        } else {
          joystick.dx = rawDx;
          joystick.dy = rawDy;
        }

        if (dist <= INPUT_CONFIG.joystickDeadzone) {
          state.moveX = 0;
          state.moveY = 0;
        } else {
          const clamped = Math.min(dist, maxR);
          const norm = (clamped - INPUT_CONFIG.joystickDeadzone) / (maxR - INPUT_CONFIG.joystickDeadzone);
          state.moveX = (rawDx / dist) * norm;
          state.moveY = (rawDy / dist) * norm;
        }
      } else if (e.pointerId === rightPointerId) {
        const dx = pt.x - rightOriginX;
        const dy = pt.y - rightOriginY;
        const dist = Math.hypot(dx, dy);
        if (currentLoaded) {
          if (dist >= INPUT_CONFIG.aimMinDrag) {
            rightDraggedEnough = true;
            state.aimAngle = Math.atan2(dy, dx);
          }
        } else if (!rightFlickConsumed) {
          const elapsedMs = performance.now() - rightDownTime;
          if (elapsedMs <= 150 && dist >= 38) {
            rightYankActive = false;
            rightFlickConsumed = true;
            pendingDash = true;
            pendingDashAngle = Math.atan2(dy, dx);
          }
        }
      }
      return;
    }

    // PC Mouse: NEVER passively rotate player; only assist when Space or LMB aim is held
    state.mode = 'pc';
    const pt = toLogical(e.clientX, e.clientY);
    const delta = Math.hypot(pt.x - lastMouseX, pt.y - lastMouseY);
    lastMouseX = pt.x;
    lastMouseY = pt.y;
    state.mouseLogical.x = pt.x;
    state.mouseLogical.y = pt.y;
    state.mouseLogical.hasMoved = true;

    if ((spaceAimHeld || lmbAimHeld) && delta > 3) {
      mouseMovedDuringAim = true;
      if (lmbAimHeld) {
        state.aimAngle = Math.atan2(pt.y - latestPlayerY, pt.x - latestPlayerX);
      }
    }
  }

  function clearPointer(e) {
    if (e.pointerType !== 'touch') {
      if (e.button === 0 && lmbAimHeld) {
        lmbAimHeld = false;
        if (currentLoaded && !inputDisabled) {
          pendingFire = true;
        }
      } else if (e.button === 2) {
        rmbHeld = false;
      }
      return;
    }

    if (e.pointerId === leftPointerId) {
      leftPointerId = null;
      joystick.active = false;
      joystick.dx = 0;
      joystick.dy = 0;
      state.moveX = 0;
      state.moveY = 0;
    } else if (e.pointerId === rightPointerId) {
      if (e.type === 'pointerup' && !inputDisabled) {
        if (currentLoaded && rightDraggedEnough) {
          pendingFire = true;
        } else if (!currentLoaded && !rightFlickConsumed && rightYankActive) {
          const heldMs = performance.now() - rightDownTime;
          if (heldMs < INPUT_CONFIG.quickTapMaxMs) {
            pendingParry = true;
          }
        }
      }
      rightPointerId = null;
      rightDraggedEnough = false;
      rightYankActive = false;
      rightFlickConsumed = false;
    }
  }

  function onContextMenu(e) {
    e.preventDefault();
  }

  window.addEventListener('keydown', onKeyDown);
  window.addEventListener('keyup', onKeyUp);
  canvas.addEventListener('pointerdown', onPointerDown);
  window.addEventListener('pointermove', onPointerMove);
  window.addEventListener('pointerup', clearPointer);
  window.addEventListener('pointercancel', clearPointer);
  canvas.addEventListener('contextmenu', onContextMenu);

  function update(playerX, playerY, isLoaded, bulletX, bulletY, bulletActive, dt = 0.016, isDashing = false) {
    currentLoaded = isLoaded;
    isPlayerDashing = !!isDashing;
    latestPlayerX = playerX;
    latestPlayerY = playerY;
    latestBulletX = bulletX;
    latestBulletY = bulletY;
    latestBulletActive = bulletActive;

    if (inputDisabled) {
      return state;
    }

    if (state.mode === 'pc') {
      let mx = 0;
      let my = 0;
      if (keys.has('KeyA') || keys.has('ArrowLeft')) mx -= 1;
      if (keys.has('KeyD') || keys.has('ArrowRight')) mx += 1;
      if (keys.has('KeyW') || keys.has('ArrowUp')) my -= 1;
      if (keys.has('KeyS') || keys.has('ArrowDown')) my += 1;

      const len = Math.hypot(mx, my);
      const normX = len > 0 ? mx / len : 0;
      const normY = len > 0 ? my / len : 0;
      state.rawMoveX = normX;
      state.rawMoveY = normY;

      if (isLoaded && (spaceAimHeld || lmbAimHeld)) {
        // Plant feet during Space aim stance; LMB aim allows optional movement
        state.moveX = spaceAimHeld ? 0 : normX;
        state.moveY = spaceAimHeld ? 0 : normY;
        state.isAiming = true;

        if (len > 0) {
          const targetAngle = Math.atan2(normY, normX);
          const diff = Math.atan2(
            Math.sin(targetAngle - state.aimAngle),
            Math.cos(targetAngle - state.aimAngle)
          );
          state.aimAngle += Math.sign(diff) * Math.min(Math.abs(diff), PLAYER_CONFIG.keyboardAimRate * dt);
        } else if (mouseMovedDuringAim && state.mouseLogical.hasMoved) {
          const targetAngle = Math.atan2(state.mouseLogical.y - playerY, state.mouseLogical.x - playerX);
          const diff = Math.atan2(
            Math.sin(targetAngle - state.aimAngle),
            Math.cos(targetAngle - state.aimAngle)
          );
          state.aimAngle += Math.sign(diff) * Math.min(Math.abs(diff), PLAYER_CONFIG.keyboardAimRate * 1.6 * dt);
        }
      } else {
        state.moveX = normX;
        state.moveY = normY;
        state.isAiming = false;
        if (len > 0) {
          state.aimAngle = Math.atan2(normY, normX);
        }
      }

      state.yankHeld = !isLoaded && (rmbHeld || keys.has('ShiftLeft') || keys.has('ShiftRight'));
    } else {
      state.rawMoveX = state.moveX;
      state.rawMoveY = state.moveY;
      state.isAiming = isLoaded && rightPointerId !== null && rightDraggedEnough;
      if (!isLoaded && Math.hypot(state.moveX, state.moveY) > 0.2) {
        state.aimAngle = Math.atan2(state.moveY, state.moveX);
      } else if (isLoaded && !state.isAiming && Math.hypot(state.moveX, state.moveY) > 0.2) {
        state.aimAngle = Math.atan2(state.moveY, state.moveX);
      }
      state.yankHeld = !isLoaded && rightYankActive;
    }

    state.fireReleased = pendingFire;
    state.parryPressed = pendingParry;
    state.dashPressed = pendingDash;
    state.dashAngle = pendingDashAngle;
    state.retryPressed = pendingRetry;
    pendingFire = false;
    pendingParry = false;
    pendingDash = false;
    pendingDashAngle = null;
    pendingRetry = false;

    return state;
  }

  function destroy() {
    window.removeEventListener('keydown', onKeyDown);
    window.removeEventListener('keyup', onKeyUp);
    canvas.removeEventListener('pointerdown', onPointerDown);
    window.removeEventListener('pointermove', onPointerMove);
    window.removeEventListener('pointerup', clearPointer);
    window.removeEventListener('pointercancel', clearPointer);
    canvas.removeEventListener('contextmenu', onContextMenu);
  }

  return {
    state,
    joystick,
    clearAllKeys,
    setDisabled,
    update,
    destroy,
  };
}
