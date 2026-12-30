import { CONFIG } from '../config.js';

export class Renderer {
  constructor(canvas) {
    this.canvas = canvas;
    this.ctx = canvas.getContext('2d');
    this.ctx.imageSmoothingEnabled = false;
  }

  drawBackground(cameraX, time) {
    const { viewWidth: w, viewHeight: h, palette: p } = CONFIG;
    const ctx = this.ctx;

    const grad = ctx.createLinearGradient(0, 0, 0, h);
    grad.addColorStop(0, '#9bd0d8');
    grad.addColorStop(0.45, '#e6dcc8');
    grad.addColorStop(0.82, '#f5c293');
    grad.addColorStop(1, '#e89e78');
    ctx.fillStyle = grad;
    ctx.fillRect(0, 0, w, h);

    // Cahaya matahari hangat & aura atmosfer
    const sunX = w * 0.78 - (cameraX * 0.03) % 120;
    const sunY = 104;
    const sunGlow = ctx.createRadialGradient(sunX, sunY, 12, sunX, sunY, 150);
    sunGlow.addColorStop(0, 'rgba(255, 248, 214, 0.92)');
    sunGlow.addColorStop(0.35, 'rgba(255, 224, 158, 0.42)');
    sunGlow.addColorStop(1, 'rgba(255, 200, 140, 0)');
    ctx.fillStyle = sunGlow;
    ctx.beginPath();
    ctx.arc(sunX, sunY, 150, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = '#fff5cf';
    ctx.beginPath();
    ctx.arc(sunX, sunY, 26, 0, Math.PI * 2);
    ctx.fill();

    // Pegunungan jauh & dekat dengan gradasi kabut
    this._drawMountains(cameraX * 0.12, 245, 130, '#8baab5');
    this._drawMountains(cameraX * 0.24, 290, 98, '#73949c');
    this._drawMountains(cameraX * 0.36, 335, 76, '#5c817b');

    ctx.fillStyle = 'rgba(255, 248, 236, 0.72)';
    for (let i = 0; i < 6; i++) {
      const cx = ((i * 260 - cameraX * 0.12 + time * 10) % (w + 220)) - 100;
      const cy = 72 + (i % 3) * 34;
      ctx.beginPath();
      ctx.roundRect(cx, cy, 110, 26, 13);
      ctx.fill();
    }
  }

  _drawMountains(offset, baseY, height, color) {
    const ctx = this.ctx;
    const span = 220;
    const startIdx = Math.floor(offset / span) - 1;
    const count = Math.ceil(CONFIG.viewWidth / span) + 3;

    ctx.fillStyle = color;
    for (let i = 0; i < count; i++) {
      const idx = startIdx + i;
      const x = idx * span - offset;
      ctx.beginPath();
      ctx.moveTo(x, CONFIG.viewHeight);
      ctx.lineTo(x + span * 0.5, baseY - height - ((idx * 37) % 35));
      ctx.lineTo(x + span, CONFIG.viewHeight);
      ctx.closePath();
      ctx.fill();
    }
  }

  drawShadow(x, surfaceY, depthScale, gapRatio = 1, config = CONFIG.depth) {
    const ctx = this.ctx;
    const clampedGap = Math.max(0.25, Math.min(1, gapRatio));
    const rx = Math.max(6, (config.shadowBaseWidth * 0.5) * depthScale * clampedGap);
    const ry = Math.max(2.5, (config.shadowBaseHeight * 0.5) * depthScale * clampedGap);
    const alpha = config.shadowMinAlpha + (config.shadowMaxAlpha - config.shadowMinAlpha) * clampedGap;

    ctx.save();
    ctx.fillStyle = `rgba(20, 14, 28, ${alpha.toFixed(3)})`;
    ctx.beginPath();
    ctx.ellipse(Math.round(x), Math.round(surfaceY) + 1, rx, ry, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.restore();
  }

  drawWorld(level, cameraX, time, groundOffsetY = 0, activeDepthZ = 0.65, layerFilter = 'all') {
    const ctx = this.ctx;
    const p = CONFIG.palette;

    for (const plat of level.platforms) {
      if (layerFilter === 'ground_only' && plat.kind === 'wood') continue;
      if (layerFilter === 'wood_only' && plat.kind !== 'wood') continue;
      const x = Math.round(plat.x - cameraX);
      const y = Math.round(plat.y + (plat.kind === 'ground' ? groundOffsetY : 0));

      if (plat.kind === 'ground') {
        const bodyH = Math.max(plat.h, CONFIG.viewHeight - y + 4200);
        ctx.fillStyle = '#9a6549';
        ctx.fillRect(x, y, plat.w, bodyH);
        ctx.fillStyle = '#6fa77c';
        ctx.fillRect(x, y, plat.w, 20);
        ctx.fillStyle = '#b7c98a';
        ctx.fillRect(x, y, plat.w, 6);
        for (let tx = Math.floor(x / 48) * 48; tx < x + plat.w; tx += 48) {
          ctx.fillStyle = '#527e61';
          ctx.fillRect(tx + 5, y + 11, 8, 4);
          ctx.fillRect(tx + 27, y + 8, 5, 5);
          ctx.fillStyle = '#80513f';
          ctx.fillRect(tx + 8, y + 36, 9, 5);
          ctx.fillRect(tx + 30, y + 64, 7, 4);
          ctx.fillRect(tx + 19, y + 98, 10, 5);
        }
        ctx.strokeStyle = p.outline;
        ctx.lineWidth = 3;
        ctx.strokeRect(x, y, plat.w, Math.max(plat.h, 160));
      } else {
        const dMin = plat.depthMin ?? 0.35;
        const dMax = plat.depthMax ?? 0.95;
        const inLane = activeDepthZ >= dMin && activeDepthZ <= dMax;
        ctx.save();
        ctx.globalAlpha = inLane ? 1 : 0.48;
        ctx.fillStyle = plat.kind === 'placed' ? '#929ba7' : '#c78c52';
        ctx.strokeStyle = p.outline;
        ctx.lineWidth = 3;
        ctx.fillRect(x, y, plat.w, plat.h);
        ctx.strokeRect(x, y, plat.w, plat.h);
        ctx.fillStyle = plat.kind === 'placed' ? '#c5cbd2' : p.batikGold;
        ctx.fillRect(x, y, plat.w, plat.kind === 'placed' ? 8 : 11);
        ctx.restore();
      }
      if (plat.kind === 'placed' && typeof plat.hp === 'number' && plat.hp < plat.maxHp) {
        ctx.strokeStyle = '#34313d';
        ctx.lineWidth = 2;
        ctx.beginPath();
        if (plat.hp <= 2) {
          ctx.moveTo(x + 13, y + 8);
          ctx.lineTo(x + 23, y + 21);
          ctx.lineTo(x + 18, y + 31);
        }
        if (plat.hp <= 1) {
          ctx.moveTo(x + 34, y + 7);
          ctx.lineTo(x + 27, y + 19);
          ctx.lineTo(x + 38, y + 32);
        }
        ctx.stroke();
      }
    }

    if (layerFilter === 'wood_only') return;

    for (const cp of level.checkpoints) {
      const x = Math.round(cp.x - cameraX);
      const y = Math.round(cp.y + groundOffsetY);
      ctx.fillStyle = '#7c5338';
      ctx.fillRect(x - 4, y - 64, 8, 64);
      ctx.fillStyle = cp.activated ? '#57b884' : '#e06d53';
      ctx.beginPath();
      ctx.moveTo(x + 4, y - 60);
      ctx.lineTo(x + 36, y - 48);
      ctx.lineTo(x + 4, y - 36);
      ctx.closePath();
      ctx.fill();
    }

    for (const coin of level.coins) {
      if (coin.collected) continue;
      const bob = Math.sin(time * 5 + coin.x * 0.02) * 5;
      const x = Math.round(coin.x - cameraX);
      const y = Math.round(coin.y + bob);
      ctx.fillStyle = p.batikGold;
      ctx.strokeStyle = p.outline;
      ctx.lineWidth = 2.5;
      ctx.beginPath();
      ctx.arc(x, y, 12, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();
    }

    const g = level.goal;
    const gx = Math.round(g.x - cameraX);
    const gy = Math.round(g.y + groundOffsetY);
    ctx.fillStyle = p.terracotta;
    ctx.strokeStyle = p.outline;
    ctx.lineWidth = 3;
    ctx.fillRect(gx, gy, 18, g.height);
    ctx.strokeRect(gx, gy, 18, g.height);
    ctx.fillRect(gx + g.width - 18, gy, 18, g.height);
    ctx.strokeRect(gx + g.width - 18, gy, 18, g.height);
    ctx.fillStyle = p.batikGold;
    ctx.fillRect(gx - 8, gy - 14, g.width + 16, 22);
    ctx.strokeRect(gx - 8, gy - 14, g.width + 16, 22);
  }
}
