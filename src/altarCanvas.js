import { ALTAR_ORDER, ALTAR_UPGRADES, CROWN_PLATE_NODE } from './altar.js';

function hexToRgb(hex) {
  const clean = String(hex || '#F4F4F0').replace('#', '');
  const n = parseInt(clean.length === 3 ? clean.replace(/(.)/g, '$1$1') : clean, 16);
  return [(n >> 16) & 255, (n >> 8) & 255, n & 255];
}

function blendHex(hexA, hexB, t) {
  const [ar, ag, ab] = hexToRgb(hexA);
  const [br, bg, bb] = hexToRgb(hexB);
  const k = Math.max(0, Math.min(1, t));
  const r = Math.round(ar + (br - ar) * k);
  const g = Math.round(ag + (bg - ag) * k);
  const b = Math.round(ab + (bb - ab) * k);
  return `rgb(${r}, ${g}, ${b})`;
}

function pointInPolygon(px, py, poly) {
  let inside = false;
  for (let i = 0, j = poly.length - 1; i < poly.length; j = i++) {
    const xi = poly[i][0];
    const yi = poly[i][1];
    const xj = poly[j][0];
    const yj = poly[j][1];
    const intersect = ((yi > py) !== (yj > py)) &&
      (px < ((xj - xi) * (py - yi)) / ((yj - yi) || 1e-6) + xi);
    if (intersect) inside = !inside;
  }
  return inside;
}

function drawPolygonPath(ctx, poly, inset = 0, cx = 0, cy = 0) {
  ctx.beginPath();
  for (let i = 0; i < poly.length; i++) {
    let x = poly[i][0];
    let y = poly[i][1];
    if (inset !== 0) {
      const dx = x - cx;
      const dy = y - cy;
      const d = Math.hypot(dx, dy) || 1;
      x -= (dx / d) * inset;
      y -= (dy / d) * inset;
    }
    if (i === 0) ctx.moveTo(x, y);
    else ctx.lineTo(x, y);
  }
  ctx.closePath();
}

function drawGlyph(ctx, glyph, x, y, color, alpha) {
  ctx.save();
  ctx.translate(x, y);
  ctx.strokeStyle = color;
  ctx.fillStyle = color;
  ctx.globalAlpha = alpha;
  ctx.lineWidth = 1.7;
  ctx.lineCap = 'square';
  ctx.beginPath();

  if (glyph === 'crown') {
    ctx.moveTo(-10, 6); ctx.lineTo(-8, -5); ctx.lineTo(-3, 0); ctx.lineTo(0, -8);
    ctx.lineTo(3, 0); ctx.lineTo(8, -5); ctx.lineTo(10, 6); ctx.closePath();
  } else if (glyph === 'heart') {
    ctx.moveTo(0, -8); ctx.lineTo(8, 0); ctx.lineTo(0, 8); ctx.lineTo(-8, 0); ctx.closePath();
    ctx.moveTo(0, -3); ctx.lineTo(0, 3); ctx.moveTo(-3, 0); ctx.lineTo(3, 0);
  } else if (glyph === 'shield_grace') {
    ctx.moveTo(-7, -7); ctx.lineTo(7, -7); ctx.lineTo(7, 1); ctx.lineTo(0, 8); ctx.lineTo(-7, 1); ctx.closePath();
  } else if (glyph === 'diamond') {
    ctx.moveTo(0, -9); ctx.lineTo(9, 0); ctx.lineTo(0, 9); ctx.lineTo(-9, 0); ctx.closePath();
    ctx.moveTo(0, -4); ctx.lineTo(4, 0); ctx.lineTo(0, 4); ctx.lineTo(-4, 0); ctx.closePath();
  } else if (glyph === 'dash') {
    ctx.moveTo(-8, 0); ctx.lineTo(7, 0); ctx.moveTo(2, -5); ctx.lineTo(8, 0); ctx.lineTo(2, 5);
  } else if (glyph === 'ring') {
    ctx.arc(0, 0, 7.5, 0, Math.PI * 2);
    ctx.moveTo(-10, 0); ctx.lineTo(-5, 0); ctx.moveTo(5, 0); ctx.lineTo(10, 0);
  } else if (glyph === 'spark') {
    ctx.moveTo(0, -9); ctx.lineTo(2, -2); ctx.lineTo(9, 0); ctx.lineTo(2, 2);
    ctx.lineTo(0, 9); ctx.lineTo(-2, 2); ctx.lineTo(-9, 0); ctx.lineTo(-2, -2); ctx.closePath();
  } else if (glyph === 'dice') {
    ctx.rect(-7, -7, 14, 14);
    ctx.moveTo(-3, -3); ctx.lineTo(-2, -3); ctx.moveTo(3, 3); ctx.lineTo(2, 3);
  } else if (glyph === 'compass') {
    ctx.arc(0, 0, 8, 0, Math.PI * 2);
    ctx.moveTo(-3, 3); ctx.lineTo(4, -4);
  } else if (glyph === 'bolt') {
    ctx.moveTo(2, -8); ctx.lineTo(-5, 1); ctx.lineTo(1, 1); ctx.lineTo(-2, 8); ctx.lineTo(5, -1); ctx.lineTo(-1, -1); ctx.closePath();
  } else if (glyph === 'shard') {
    ctx.moveTo(0, -9); ctx.lineTo(6, 0); ctx.lineTo(0, 9); ctx.lineTo(-6, 0); ctx.closePath();
  } else if (glyph === 'coins') {
    ctx.arc(-3, -2, 5, 0, Math.PI * 2);
    ctx.moveTo(8, 2); ctx.arc(3, 2, 5, 0, Math.PI * 2);
  } else if (glyph === 'bell') {
    ctx.moveTo(-6, 6); ctx.lineTo(-4, -5); ctx.lineTo(4, -5); ctx.lineTo(6, 6); ctx.closePath();
    ctx.moveTo(-7, 6); ctx.lineTo(7, 6);
  } else if (glyph === 'magnet') {
    ctx.moveTo(-6, -6); ctx.lineTo(-6, 2); ctx.arc(0, 2, 6, Math.PI, 0, true); ctx.lineTo(6, -6);
  } else {
    ctx.moveTo(-7, 7); ctx.lineTo(7, -7); ctx.moveTo(2, -7); ctx.lineTo(7, -7); ctx.lineTo(7, -2);
  }
  ctx.stroke();
  ctx.restore();
}

export function createAltarCanvasController(canvasEl, callbacks = {}) {
  let altarMgr = null;
  let selectedId = 'vitality';
  let panX = 0;
  let panY = 18;
  let zoom = 0.44;
  let dragging = false;
  let dragMoved = false;
  let lastPtrX = 0;
  let lastPtrY = 0;
  let animRaf = 0;
  let running = false;
  let elapsed = 0;
  let lastTs = 0;

  const dustParticles = [];
  const flashTimers = {};
  const seamCracks = [];

  function bindAltarManager(mgr) {
    altarMgr = mgr;
  }

  function resetView() {
    panX = 0;
    panY = 18;
    zoom = 0.44;
  }

  function setSelected(id) {
    selectedId = id;
    callbacks.onSelect?.(id);
  }

  function triggerCarveJuice(id) {
    const node = ALTAR_UPGRADES[id];
    if (!node) return;
    flashTimers[id] = 0.09;
    for (let i = 0; i < 16; i++) {
      const a = (i / 16) * Math.PI * 2 + Math.random() * 0.4;
      const spd = 45 + Math.random() * 95;
      dustParticles.push({
        x: node.cx,
        y: node.cy,
        vx: Math.cos(a) * spd,
        vy: Math.sin(a) * spd,
        size: 3 + Math.random() * 4,
        rot: Math.random() * Math.PI,
        life: 0.42,
        maxLife: 0.42,
        color: node.color,
      });
    }
    for (const adjId of node.touches || []) {
      const adj = adjId === 'crown_plate' ? CROWN_PLATE_NODE : ALTAR_UPGRADES[adjId];
      if (adj) {
        seamCracks.push({
          x1: node.cx,
          y1: node.cy,
          x2: adj.cx,
          y2: adj.cy,
          life: 0.45,
          maxLife: 0.45,
          color: node.color,
        });
      }
    }
  }

  function screenToWorld(clientX, clientY) {
    const rect = canvasEl.getBoundingClientRect();
    const sx = clientX - rect.left;
    const sy = clientY - rect.top;
    const wx = (sx - rect.width * 0.5 - panX) / zoom;
    const wy = (sy - rect.height * 0.5 - panY) / zoom;
    return { wx, wy };
  }

  function hitTest(wx, wy) {
    for (const id of ALTAR_ORDER) {
      const n = ALTAR_UPGRADES[id];
      if (pointInPolygon(wx, wy, n.poly)) return id;
    }
    return null;
  }

  function onPointerDown(e) {
    dragging = true;
    dragMoved = false;
    lastPtrX = e.clientX;
    lastPtrY = e.clientY;
    canvasEl.setPointerCapture?.(e.pointerId);
  }

  function onPointerMove(e) {
    if (!dragging) return;
    const dx = e.clientX - lastPtrX;
    const dy = e.clientY - lastPtrY;
    if (Math.hypot(dx, dy) > 4) dragMoved = true;
    panX = Math.max(-480, Math.min(480, panX + dx));
    panY = Math.max(-480, Math.min(480, panY + dy));
    lastPtrX = e.clientX;
    lastPtrY = e.clientY;
  }

  function onPointerUp(e) {
    if (!dragging) return;
    dragging = false;
    if (!dragMoved) {
      const { wx, wy } = screenToWorld(e.clientX, e.clientY);
      const hitId = hitTest(wx, wy);
      if (hitId) setSelected(hitId);
    }
  }

  function onWheel(e) {
    e.preventDefault();
    const factor = e.deltaY < 0 ? 1.12 : 0.89;
    zoom = Math.max(0.30, Math.min(1.95, zoom * factor));
  }

  canvasEl?.addEventListener('pointerdown', onPointerDown);
  canvasEl?.addEventListener('pointermove', onPointerMove);
  canvasEl?.addEventListener('pointerup', onPointerUp);
  canvasEl?.addEventListener('pointercancel', () => { dragging = false; });
  canvasEl?.addEventListener('wheel', onWheel, { passive: false });

  function drawClippedHatching(ctx, poly, color, cross = false, alpha = 0.25) {
    ctx.save();
    drawPolygonPath(ctx, poly);
    ctx.clip();
    ctx.strokeStyle = color;
    ctx.globalAlpha = alpha;
    ctx.lineWidth = 1;
    const span = 260;
    ctx.beginPath();
    for (let d = -span * 2; d <= span * 2; d += 8) {
      ctx.moveTo(d, -span);
      ctx.lineTo(d + span, span);
    }
    if (cross) {
      for (let d = -span * 2; d <= span * 2; d += 8) {
        ctx.moveTo(d, span);
        ctx.lineTo(d + span, -span);
      }
    }
    ctx.stroke();
    ctx.restore();
  }

  function drawFrame(ts) {
    if (!running || !canvasEl || !altarMgr) return;
    const dt = lastTs ? Math.min(0.05, (ts - lastTs) / 1000) : 0.016;
    lastTs = ts;
    elapsed += dt;

    const dpr = Math.min(2, window.devicePixelRatio || 1);
    const rect = canvasEl.getBoundingClientRect();
    const w = Math.max(1, Math.floor(rect.width));
    const h = Math.max(1, Math.floor(rect.height));
    if (canvasEl.width !== w * dpr || canvasEl.height !== h * dpr) {
      canvasEl.width = w * dpr;
      canvasEl.height = h * dpr;
    }

    const ctx = canvasEl.getContext('2d');
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);

    // 1. Etched Dark Slate Backdrop (no empty dead black void)
    const bgGrad = ctx.createRadialGradient(w * 0.5 + panX * 0.3, h * 0.5 + panY * 0.3, 24, w * 0.5, h * 0.5, Math.max(w, h) * 0.78);
    bgGrad.addColorStop(0, '#13161F');
    bgGrad.addColorStop(0.65, '#0B0D12');
    bgGrad.addColorStop(1, '#060709');
    ctx.fillStyle = bgGrad;
    ctx.fillRect(0, 0, w, h);

    ctx.save();
    ctx.translate(w * 0.5 + panX, h * 0.5 + panY);
    ctx.scale(zoom, zoom);

    // Faint drafting compass rings & Crown foreshadowing halo behind monolith
    ctx.save();
    ctx.strokeStyle = 'rgba(245, 184, 65, 0.07)';
    ctx.lineWidth = 1;
    for (const rad of [110, 175, 245, 325, 415, 495]) {
      ctx.beginPath();
      ctx.arc(0, -10, rad, 0, Math.PI * 2);
      ctx.stroke();
    }
    ctx.strokeStyle = 'rgba(244, 244, 240, 0.045)';
    ctx.beginPath();
    ctx.moveTo(-260, 0); ctx.lineTo(260, 0);
    ctx.moveTo(0, -250); ctx.lineTo(0, 220);
    ctx.stroke();

    // Zoomed-out (< 0.72x) woodcut Ribcage Silhouette behind Central Crown Plate
    if (zoom < 0.72) {
      const ribAlpha = Math.max(0, Math.min(0.22, (0.72 - zoom) * 0.65));
      ctx.strokeStyle = `rgba(244, 244, 240, ${ribAlpha})`;
      ctx.lineWidth = 4;
      // Sternum spine
      ctx.beginPath();
      ctx.moveTo(0, -145);
      ctx.lineTo(0, 185);
      ctx.stroke();
      // 5 pairs of ribcage arcs cradling the Central Crown Plate (heart void)
      ctx.lineWidth = 3;
      for (let rIdx = 0; rIdx < 5; rIdx++) {
        const ry = -95 + rIdx * 52;
        const rw = 160 + (rIdx === 2 ? 75 : rIdx === 1 || rIdx === 3 ? 45 : 0);
        ctx.beginPath();
        ctx.moveTo(-14, ry);
        ctx.quadraticCurveTo(-rw * 0.65, ry - 18, -rw, ry + 34);
        ctx.quadraticCurveTo(-rw * 0.7, ry + 62, -24, ry + 42);
        ctx.stroke();
        ctx.beginPath();
        ctx.moveTo(14, ry);
        ctx.quadraticCurveTo(rw * 0.65, ry - 18, rw, ry + 34);
        ctx.quadraticCurveTo(rw * 0.7, ry + 62, 24, ry + 42);
        ctx.stroke();
      }
    }
    ctx.restore();

    // 2. Crown Outer Silhouette Mortar Backing (connects all 16 pieces into one solid Crown)
    ctx.save();
    ctx.fillStyle = '#050608';
    for (const id of ALTAR_ORDER) {
      drawPolygonPath(ctx, ALTAR_UPGRADES[id].poly, -3, ALTAR_UPGRADES[id].cx, ALTAR_UPGRADES[id].cy);
      ctx.fill();
    }
    ctx.restore();

    // 3. Central Crown Plate (Always Carved & Gold)
    drawPolygonPath(ctx, CROWN_PLATE_NODE.poly);
    ctx.fillStyle = blendHex('#13161F', '#F5B841', 0.28);
    ctx.fill();
    drawClippedHatching(ctx, CROWN_PLATE_NODE.poly, '#F5B841', true, 0.22);
    drawPolygonPath(ctx, CROWN_PLATE_NODE.poly);
    ctx.strokeStyle = '#F5B841';
    ctx.lineWidth = 2.4;
    ctx.stroke();
    if (zoom >= 0.62) {
      drawGlyph(ctx, 'crown', 0, 0, '#F5B841', 0.96);
    }

    const detailAlpha = Math.max(0, Math.min(1, (zoom - 0.36) / 0.18));

    // 4. 15 Tessellated Crown Shards with Color-Shifting Ranks & Fog-of-War
    for (const id of ALTAR_ORDER) {
      const n = ALTAR_UPGRADES[id];
      const rank = altarMgr.getRank(id);
      const maxed = rank >= n.maxRank;
      const unlockable = altarMgr.isUnlockable(id);
      const affordable = altarMgr.canAfford(id);
      const isSelected = selectedId === id;
      const flash = flashTimers[id] || 0;
      if (flash > 0) flashTimers[id] = Math.max(0, flash - dt);

      drawPolygonPath(ctx, n.poly);

      if (flash > 0) {
        ctx.fillStyle = '#F4F4F0';
        ctx.fill();
      } else if (rank === 0 && !unlockable) {
        ctx.fillStyle = '#090A0D';
        ctx.fill();
      } else if (rank === 0 && unlockable) {
        ctx.fillStyle = affordable ? blendHex('#0E1016', n.color, 0.11) : '#0B0C10';
        ctx.fill();
      } else if (rank === 1 && !maxed) {
        ctx.fillStyle = blendHex('#12141C', n.color, 0.22);
        ctx.fill();
      } else if (rank === 2 && !maxed) {
        ctx.fillStyle = blendHex('#12141C', n.color, 0.36);
        ctx.fill();
      } else {
        ctx.fillStyle = blendHex('#12141C', n.color, 0.52);
        ctx.fill();
      }

      if (rank === 2 && !maxed) {
        drawClippedHatching(ctx, n.poly, n.color, false, 0.28);
      } else if (maxed && rank > 0) {
        drawClippedHatching(ctx, n.poly, '#F4F4F0', true, 0.22);
      }

      // Borders & Mortar Seams (Highlight ONLY shards the player can actually afford/upgrade!)
      drawPolygonPath(ctx, n.poly);
      if (rank === 0 && !unlockable) {
        ctx.strokeStyle = '#181B24';
        ctx.lineWidth = 1.4;
        ctx.stroke();

        ctx.save();
        drawPolygonPath(ctx, n.poly);
        ctx.clip();
        const fogGrad = ctx.createRadialGradient(n.cx, n.cy, 6, n.cx, n.cy, 74);
        fogGrad.addColorStop(0, 'rgba(7, 8, 11, 0.55)');
        fogGrad.addColorStop(1, 'rgba(5, 6, 8, 0.88)');
        ctx.fillStyle = fogGrad;
        ctx.fillRect(n.cx - 120, n.cy - 120, 240, 240);
        ctx.restore();
      } else if (rank === 0 && unlockable && !affordable) {
        ctx.strokeStyle = '#252936';
        ctx.lineWidth = 1.3;
        ctx.stroke();
      } else if (affordable && rank === 0) {
        const pulse = 0.58 + 0.38 * Math.sin(elapsed * 4.0 + n.cx * 0.02);
        ctx.save();
        ctx.strokeStyle = n.color;
        ctx.globalAlpha = pulse;
        ctx.lineWidth = isSelected ? 2.6 : 1.9;
        ctx.setLineDash([5, 4]);
        ctx.stroke();
        ctx.restore();
      } else {
        ctx.strokeStyle = maxed ? '#F4F4F0' : (affordable ? n.color : blendHex('#282D3A', n.color, 0.55));
        ctx.lineWidth = maxed ? 2.6 : (affordable ? 2.2 : 1.6);
        ctx.stroke();

        if (affordable && !maxed) {
          const pulse = 0.45 + 0.35 * Math.sin(elapsed * 4.0 + n.cx * 0.02);
          ctx.save();
          ctx.strokeStyle = '#F5B841';
          ctx.globalAlpha = pulse;
          ctx.lineWidth = 1.5;
          ctx.setLineDash([4, 4]);
          ctx.stroke();
          ctx.restore();
        }

        drawPolygonPath(ctx, n.poly, 3.5, n.cx, n.cy);
        ctx.save();
        ctx.strokeStyle = maxed ? n.color : '#060709';
        ctx.globalAlpha = maxed ? 0.8 : 0.7;
        ctx.lineWidth = 1.2;
        ctx.stroke();
        ctx.restore();
      }

      if (isSelected) {
        drawPolygonPath(ctx, n.poly, -2.5, n.cx, n.cy);
        ctx.save();
        ctx.strokeStyle = '#F5B841';
        ctx.lineWidth = 2.2;
        ctx.stroke();
        ctx.restore();
      }

      if (detailAlpha > 0.02 && (rank > 0 || unlockable || isSelected)) {
        const glyphCol = rank > 0 ? '#F4F4F0' : (affordable ? n.color : '#3E4456');
        drawGlyph(ctx, n.glyph, n.cx, n.cy - (rank > 0 ? 4 : 0), glyphCol, detailAlpha * (rank > 0 ? 0.96 : (affordable ? 0.85 : 0.48)));

        if (rank > 0) {
          ctx.save();
          ctx.fillStyle = '#F4F4F0';
          ctx.globalAlpha = detailAlpha * 0.95;
          for (let t = 0; t < rank; t++) {
            ctx.fillRect(n.cx - 6 + t * 5, n.cy + 12, 2.5, 6);
          }
          ctx.restore();
        }
      }
    }

    // 5. Kintsugi veins linking active Keystones (dual-colored on Canyon Bridges)
    for (const id of ALTAR_ORDER) {
      const n = ALTAR_UPGRADES[id];
      if (!n.isKeystone || altarMgr.getRank(id) <= 0) continue;
      for (const adjId of n.touches || []) {
        const adj = altarMgr.getRank(adjId) > 0 ? ALTAR_UPGRADES[adjId] : null;
        if (!adj) continue;
        ctx.save();
        ctx.strokeStyle = n.isCanyonBridge ? adj.color : '#F5B841';
        ctx.globalAlpha = 0.78;
        ctx.lineWidth = n.isCanyonBridge ? 2.1 : 1.8;
        ctx.beginPath();
        ctx.moveTo(n.cx, n.cy);
        ctx.lineTo(adj.cx, adj.cy);
        ctx.stroke();
        ctx.restore();
      }
    }

    // 6. Hairline seam cracks & Slate-dust particles
    for (let i = seamCracks.length - 1; i >= 0; i--) {
      const c = seamCracks[i];
      c.life -= dt;
      if (c.life <= 0) {
        seamCracks.splice(i, 1);
        continue;
      }
      const p = 1 - c.life / c.maxLife;
      ctx.save();
      ctx.strokeStyle = c.color;
      ctx.globalAlpha = c.life / c.maxLife;
      ctx.lineWidth = 2.2;
      ctx.beginPath();
      ctx.moveTo(c.x1, c.y1);
      ctx.lineTo(c.x1 + (c.x2 - c.x1) * Math.min(1, p * 2.2), c.y1 + (c.y2 - c.y1) * Math.min(1, p * 2.2));
      ctx.stroke();
      ctx.restore();
    }

    for (let i = dustParticles.length - 1; i >= 0; i--) {
      const d = dustParticles[i];
      d.life -= dt;
      if (d.life <= 0) {
        dustParticles.splice(i, 1);
        continue;
      }
      d.x += d.vx * dt;
      d.y += d.vy * dt;
      ctx.save();
      ctx.translate(d.x, d.y);
      ctx.rotate(d.rot);
      ctx.fillStyle = d.color;
      ctx.globalAlpha = d.life / d.maxLife;
      ctx.fillRect(-d.size * 0.5, -d.size * 0.5, d.size, d.size * 0.7);
      ctx.restore();
    }

    ctx.restore();

    // 7. Drafting-Table Vernier Ruler Ticks
    ctx.save();
    ctx.strokeStyle = 'rgba(244, 244, 240, 0.22)';
    ctx.lineWidth = 1;
    const step = 24 * zoom;
    const offX = ((panX % step) + step) % step;
    const offY = ((panY % step) + step) % step;
    ctx.beginPath();
    for (let x = offX; x < w; x += step) {
      const major = Math.round((x - w * 0.5 - panX) / step) % 4 === 0;
      ctx.moveTo(x, 0);
      ctx.lineTo(x, major ? 8 : 4);
    }
    for (let y = offY; y < h; y += step) {
      const major = Math.round((y - h * 0.5 - panY) / step) % 4 === 0;
      ctx.moveTo(0, y);
      ctx.lineTo(major ? 8 : 4, y);
    }
    ctx.stroke();
    ctx.restore();

    animRaf = requestAnimationFrame(drawFrame);
  }

  function start() {
    if (running) return;
    running = true;
    lastTs = 0;
    animRaf = requestAnimationFrame(drawFrame);
  }

  function stop() {
    running = false;
    if (animRaf) {
      cancelAnimationFrame(animRaf);
      animRaf = 0;
    }
  }

  return {
    bindAltarManager,
    start,
    stop,
    resetView,
    setSelected,
    getSelected: () => selectedId,
    triggerCarveJuice,
  };
}
