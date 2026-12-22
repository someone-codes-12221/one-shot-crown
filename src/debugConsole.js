import * as PIXI from 'pixi.js';
import { WALL_SEGMENTS, COLORS, PARRY_CONFIG } from './config.js';
import { ENEMY_TYPES } from './enemies.js';

/**
 * Expandable Backtick (`) Matte Debug Console + Live PixiJS v8 Hitbox Overlay
 */
export function createDebugConsole(overlayContainer, onToggleCallback) {
  const consoleEl = document.getElementById('debug-console');
  const logEl = document.getElementById('debug-log');
  const inputEl = document.getElementById('debug-input');

  const hitboxGfx = new PIXI.Graphics();
  hitboxGfx.visible = false;
  overlayContainer.addChild(hitboxGfx);

  const aimDebugGfx = new PIXI.Graphics();
  aimDebugGfx.visible = false;
  overlayContainer.addChild(aimDebugGfx);

  const commands = new Map();
  const history = [];
  let historyIdx = -1;
  let isOpen = false;
  let showHitboxes = false;
  let showAimDebug = false;

  function print(text, type = 'info') {
    if (!logEl) return;
    const line = document.createElement('div');
    line.className = `dbg-line dbg-${type}`;
    line.textContent = text;
    logEl.appendChild(line);
    let guard = 0;
    while (logEl.children.length > 120 && ++guard < 64) {
      logEl.removeChild(logEl.firstChild);
    }
    logEl.scrollTop = logEl.scrollHeight;
  }

  function registerCommand(name, usage, description, handler) {
    commands.set(name.toLowerCase(), {
      name: name.toLowerCase(),
      usage,
      description,
      handler,
    });
  }

  function executeLine(raw) {
    const trimmed = raw.trim();
    if (!trimmed) return;

    history.push(trimmed);
    historyIdx = history.length;
    print(`> ${trimmed}`, 'cmd');

    const parts = trimmed.split(/\s+/);
    const cmdName = parts[0].toLowerCase();
    const args = parts.slice(1);

    const cmd = commands.get(cmdName);
    if (!cmd) {
      print(`Unknown command '${cmdName}'. Type 'help'.`, 'err');
      return;
    }

    try {
      cmd.handler(args, { print, commands, toggleHitboxes });
    } catch (err) {
      print(`Command error: ${err.message}`, 'err');
    }
  }

  function setOpen(nextOpen) {
    isOpen = nextOpen;
    consoleEl?.classList.toggle('hidden', !isOpen);
    onToggleCallback?.(isOpen);

    if (isOpen) {
      setTimeout(() => inputEl?.focus(), 0);
    } else {
      inputEl?.blur();
    }
  }

  function toggleHitboxes() {
    showHitboxes = !showHitboxes;
    hitboxGfx.visible = showHitboxes;
    if (!showHitboxes) hitboxGfx.clear();
    return showHitboxes;
  }

  function toggleAimDebug() {
    showAimDebug = !showAimDebug;
    aimDebugGfx.visible = showAimDebug;
    if (!showAimDebug) aimDebugGfx.clear();
    return showAimDebug;
  }

  function renderAimDebug(player, lockTarget) {
    if (!showAimDebug || !player?.alive) return;
    aimDebugGfx.clear();
    const ang = player.moveAngle ?? -Math.PI / 2;
    const len = 360;
    // +/- 26 deg (0.45 rad) Sniper Cone
    aimDebugGfx
      .moveTo(player.x, player.y)
      .lineTo(player.x + Math.cos(ang - 0.45) * len, player.y + Math.sin(ang - 0.45) * len)
      .moveTo(player.x, player.y)
      .lineTo(player.x + Math.cos(ang + 0.45) * len, player.y + Math.sin(ang + 0.45) * len)
      .stroke({ width: 1.4, color: 0x38BDF8, alpha: 0.7 });
    // +/- 16 deg (0.28 rad) Prop Fallback Cone
    aimDebugGfx
      .moveTo(player.x, player.y)
      .lineTo(player.x + Math.cos(ang - 0.28) * 260, player.y + Math.sin(ang - 0.28) * 260)
      .moveTo(player.x, player.y)
      .lineTo(player.x + Math.cos(ang + 0.28) * 260, player.y + Math.sin(ang + 0.28) * 260)
      .stroke({ width: 1, color: 0xF5B841, alpha: 0.5 });
    // Live moveAngle vector
    aimDebugGfx
      .moveTo(player.x, player.y)
      .lineTo(player.x + Math.cos(ang) * 140, player.y + Math.sin(ang) * 140)
      .stroke({ width: 2, color: 0xF4F4F0, alpha: 0.9 });
    if (lockTarget) {
      aimDebugGfx
        .moveTo(player.x, player.y)
        .lineTo(lockTarget.x, lockTarget.y)
        .stroke({ width: 1.5, color: 0xE63946, alpha: 0.85 });
    }
  }

  function onWindowKeyDown(e) {
    if (e.code === 'Backquote') {
      e.preventDefault();
      e.stopPropagation();
      setOpen(!isOpen);
      return;
    }
    if (isOpen && e.code === 'Escape') {
      e.preventDefault();
      e.stopPropagation();
      setOpen(false);
    }
  }

  window.addEventListener('keydown', onWindowKeyDown, true);

  inputEl?.addEventListener('keydown', (e) => {
    e.stopPropagation();
    if (e.code === 'Enter') {
      e.preventDefault();
      const val = inputEl.value;
      inputEl.value = '';
      executeLine(val);
    } else if (e.code === 'ArrowUp') {
      e.preventDefault();
      if (history.length > 0) {
        historyIdx = Math.max(0, historyIdx - 1);
        inputEl.value = history[historyIdx];
      }
    } else if (e.code === 'ArrowDown') {
      e.preventDefault();
      if (history.length > 0) {
        historyIdx = Math.min(history.length, historyIdx + 1);
        inputEl.value = historyIdx < history.length ? history[historyIdx] : '';
      }
    } else if (e.code === 'Tab') {
      e.preventDefault();
      const prefix = inputEl.value.trim().toLowerCase();
      if (!prefix) return;
      const matches = [...commands.keys()].filter((k) => k.startsWith(prefix));
      if (matches.length === 1) {
        inputEl.value = `${matches[0]} `;
      } else if (matches.length > 1) {
        print(`Matches: ${matches.join(', ')}`, 'info');
      }
    }
  });

  function renderHitboxes(player, bullet, enemies, allSegments, mutationFx, parryScale = 1, boss = null, gates = [], orbitals = []) {
    if (!showHitboxes) return;
    hitboxGfx.clear();

    // 1. Wall & Obstacle Segments + Normals
    for (let i = 0; i < allSegments.length; i++) {
      const s = allSegments[i];
      hitboxGfx
        .moveTo(s.ax, s.ay)
        .lineTo(s.bx, s.by)
        .stroke({ width: 1, color: s.isObstacle ? 0x38BDF8 : 0x4ADE80, alpha: 0.5 });
      const mx = (s.ax + s.bx) * 0.5;
      const my = (s.ay + s.by) * 0.5;
      hitboxGfx
        .moveTo(mx, my)
        .lineTo(mx + s.nx * 10, my + s.ny * 10)
        .stroke({ width: 1, color: 0xF5B841, alpha: 0.65 });
    }

    // 2. Player & Parry Rings
    if (player.alive) {
      hitboxGfx
        .circle(player.x, player.y, player.radius)
        .stroke({ width: 1.2, color: 0x4ADE80, alpha: 0.9 });
      hitboxGfx
        .circle(player.x, player.y, PARRY_CONFIG.catchRadius * parryScale)
        .stroke({ width: 1, color: 0xF5B841, alpha: 0.45 });
    }

    // 3. Bullet + Velocity Vector
    if (bullet.active) {
      hitboxGfx
        .circle(bullet.x, bullet.y, bullet.radius)
        .stroke({ width: 1.5, color: 0xF4F4F0, alpha: 0.95 });
      hitboxGfx
        .moveTo(bullet.x, bullet.y)
        .lineTo(bullet.x + bullet.vx * 0.08, bullet.y + bullet.vy * 0.08)
        .stroke({ width: 1.2, color: 0xE63946, alpha: 0.9 });
    }

    // 4. Enemies (circles, Aegis 140° arc, Vex capture ring, Lance ray)
    for (let i = 0; i < enemies.length; i++) {
      const e = enemies[i];
      if (!e.alive) continue;
      hitboxGfx
        .circle(e.x, e.y, e.radius)
        .stroke({ width: 1.2, color: e.spawningTimer > 0 ? 0x7C859B : 0xE63946, alpha: 0.85 });

      if (e.type === 'AEGIS') {
        const half = ENEMY_TYPES.AEGIS.shieldHalfArc;
        const r = e.radius + 6;
        hitboxGfx
          .moveTo(e.x, e.y)
          .lineTo(e.x + Math.cos(e.facing - half) * r, e.y + Math.sin(e.facing - half) * r)
          .moveTo(e.x, e.y)
          .lineTo(e.x + Math.cos(e.facing + half) * r, e.y + Math.sin(e.facing + half) * r)
          .stroke({ width: 1, color: COLORS.bronzeShield, alpha: 0.8 });
      } else if (e.type === 'VEX') {
        hitboxGfx
          .circle(e.x, e.y, ENEMY_TYPES.VEX.captureRadius)
          .stroke({ width: 1, color: COLORS.hostileOrange, alpha: 0.45 });
      } else if (e.type === 'LANCE' && (e.aiState === 'track' || e.aiState === 'lock' || e.aiState === 'fire')) {
        hitboxGfx
          .moveTo(e.x, e.y)
          .lineTo(e.beamEndX, e.beamEndY)
          .stroke({ width: 1, color: 0xE63946, alpha: 0.75 });
      }
    }

    // 5. Boss Hitbox, Posture Ring & Horizon Cleave
    if (boss?.active && boss.alive) {
      hitboxGfx
        .circle(boss.x, boss.y, boss.radius)
        .stroke({ width: 1.8, color: 0xE63946, alpha: 0.95 });
      hitboxGfx
        .circle(boss.x, boss.y, 50)
        .stroke({ width: 1, color: 0xF5B841, alpha: 0.6 });
      if (boss.cleaveState === 'windup' || boss.cleaveState === 'fire') {
        hitboxGfx
          .rect(22, boss.cleaveY - 9, 496, 18)
          .stroke({ width: 1.2, color: 0xE63946, alpha: 0.85 });
      }
    }

    // 6. Mutation FX (Tether Wires, Phantom Mines, Echo Slash, Novas) + Gates & Orbitals
    mutationFx?.drawDebugHitboxes?.(hitboxGfx);
    for (let i = 0; i < gates.length; i++) {
      const g = gates[i];
      hitboxGfx.moveTo(g.ax, g.ay).lineTo(g.bx, g.by).stroke({ width: 2.5, color: 0x67E8F9, alpha: 0.9 });
    }
    for (let i = 0; i < orbitals.length; i++) {
      const o = orbitals[i];
      hitboxGfx.circle(o.x, o.y, 10).stroke({ width: 1.2, color: 0x34D399, alpha: 0.85 });
    }
  }

  function destroy() {
    window.removeEventListener('keydown', onWindowKeyDown, true);
  }

  print('CROWN TERMINAL READY. Type "help" for commands.', 'ok');

  return {
    registerCommand,
    print,
    renderHitboxes,
    renderAimDebug,
    toggleHitboxes,
    toggleAimDebug,
    isOpen: () => isOpen,
    destroy,
  };
}
