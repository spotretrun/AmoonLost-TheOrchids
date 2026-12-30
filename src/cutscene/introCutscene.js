import { CONFIG } from '../config.js';

function easeInOutCubic(t) {
  return t < 0.5 ? 4 * t * t * t : 1 - Math.pow(-2 * t + 2, 3) / 2;
}

function clamp01(v) {
  return Math.max(0, Math.min(1, v));
}

export class IntroCutscene {
  constructor() {
    this.active = false;
    this.finished = false;
    this.elapsed = 0;

    // Durasi tiap adegan (total ~13.5 detik)
    this.scene1End = 3.6;   // Kamera turun dari langit + angin vertikal
    this.scene2End = 4.9;   // Letterbox sinematik muncul bertahap
    this.scene3End = 11.4;  // Interaksi NPC + NPC lain berlari mengejar & berteriak
    this.scene4End = 13.5;  // Letterbox menutup penuh lalu transisi ke gameplay

    this.cameraYOffset = -460;
    this.letterboxProgress = 0; // 0 = terbuka, 0.65 = letterbox sinematik, 1 = penuh
    this.controlsRevealProgress = 0;

    this.windStreaks = Array.from({ length: 28 }, (_, i) => ({
      x: (i * 47) % CONFIG.viewWidth,
      y: (i * 73) % CONFIG.viewHeight,
      len: 42 + (i % 5) * 18,
      speed: 380 + (i % 6) * 95,
      alpha: 0.16 + (i % 4) * 0.08,
    }));

    this.npcs = [
      {
        id: 'elder',
        x: 245,
        y: 460,
        facing: -1,
        cloth: '#4d7c6f',
        trim: '#e7b56a',
        hair: '#3a3442',
        talkPhase: 0,
        label: 'Penjaga',
      },
      {
        id: 'runner',
        x: 690,
        y: 460,
        facing: -1,
        cloth: '#b85d4b',
        trim: '#fff3db',
        hair: '#2b2433',
        speed: 255,
        chasing: false,
        animTime: 0,
        shout: 'Amoon! Tunggu! Ada bahaya!',
      },
    ];
  }

  start(player) {
    this.active = true;
    this.finished = false;
    this.elapsed = 0;
    this.cameraYOffset = -460;
    this.letterboxProgress = 0;
    this.controlsRevealProgress = 0;

    this.npcs[0].x = player.x + 115;
    this.npcs[0].y = player.y;
    this.npcs[0].facing = -1;

    this.npcs[1].x = player.x + 560;
    this.npcs[1].y = player.y;
    this.npcs[1].facing = -1;
    this.npcs[1].chasing = false;
    this.npcs[1].animTime = 0;
  }

  update(dt, player, groundOffsetY) {
    if (!this.active) return { cameraX: 0, cameraY: 0, controlsUnlocked: this.finished };

    this.elapsed += dt;
    const targetCamX = Math.max(0, player.x - CONFIG.viewWidth * 0.36);

    for (const s of this.windStreaks) {
      s.y += s.speed * dt;
      if (s.y > CONFIG.viewHeight + s.len) {
        s.y = -s.len;
        s.x = (s.x + 97) % CONFIG.viewWidth;
      }
    }

    if (this.elapsed < this.scene1End) {
      const t = easeInOutCubic(clamp01(this.elapsed / this.scene1End));
      this.cameraYOffset = -460 * (1 - t);
      this.letterboxProgress = 0;
    } else if (this.elapsed < this.scene2End) {
      this.cameraYOffset = 0;
      const t = easeInOutCubic(clamp01((this.elapsed - this.scene1End) / (this.scene2End - this.scene1End)));
      this.letterboxProgress = t * 0.65;
    } else if (this.elapsed < this.scene3End) {
      this.cameraYOffset = 0;
      this.letterboxProgress = 0.65;

      const t3 = this.elapsed - this.scene2End;
      const elder = this.npcs[0];
      const runner = this.npcs[1];

      elder.y = player.y;
      elder.facing = player.x < elder.x ? -1 : 1;
      elder.talkPhase += dt * 7;

      runner.y = player.y;
      if (t3 > 1.35) {
        runner.chasing = true;
        runner.animTime += dt * 13;
        const chaseTargetX = player.x + 68;
        if (runner.x > chaseTargetX) {
          runner.x = Math.max(chaseTargetX, runner.x - runner.speed * dt);
          runner.facing = -1;
        } else {
          runner.facing = player.x < runner.x ? -1 : 1;
        }
      }
    } else if (this.elapsed < this.scene4End) {
      this.cameraYOffset = 0;
      const t4 = clamp01((this.elapsed - this.scene3End) / (this.scene4End - this.scene3End));
      if (t4 < 0.55) {
        this.letterboxProgress = 0.65 + easeInOutCubic(t4 / 0.55) * 0.35;
      } else {
        this.letterboxProgress = 1 - easeInOutCubic((t4 - 0.55) / 0.45);
        this.controlsRevealProgress = easeInOutCubic((t4 - 0.55) / 0.45);
      }
    } else {
      this.active = false;
      this.finished = true;
      this.letterboxProgress = 0;
      this.controlsRevealProgress = 1;
    }

    const camY = Math.max(-460, Math.min(120, this.cameraYOffset));
    return {
      cameraX: targetCamX,
      cameraY: camY,
      controlsUnlocked: !this.active && this.finished,
      groundOffsetY,
    };
  }

  drawWorldOverlay(ctx, player, groundOffsetY) {
    if (!this.active) return;

    if (this.elapsed < this.scene1End + 0.45) {
      const fade = this.elapsed < this.scene1End
        ? 1
        : Math.max(0, 1 - (this.elapsed - this.scene1End) / 0.45);
      ctx.save();
      ctx.strokeStyle = `rgba(245, 252, 255, ${(0.55 * fade).toFixed(3)})`;
      ctx.lineWidth = 2;
      for (const s of this.windStreaks) {
        ctx.globalAlpha = s.alpha * fade;
        ctx.beginPath();
        ctx.moveTo(s.x, s.y);
        ctx.lineTo(s.x - 4, s.y + s.len);
        ctx.stroke();
      }
      ctx.restore();
    }

    if (this.elapsed >= this.scene2End - 0.25 && this.elapsed < this.scene3End + 0.2) {
      const t3 = this.elapsed - this.scene2End;
      const elder = this.npcs[0];
      const runner = this.npcs[1];

      this._drawNpc(ctx, elder, groundOffsetY, Math.sin(elder.talkPhase) * 2.2, false);
      this._drawNpc(ctx, runner, groundOffsetY, runner.chasing ? Math.abs(Math.sin(runner.animTime)) * 5 : 0, runner.chasing);

      if (t3 > 0.25 && t3 < 2.2) {
        this._drawBubble(ctx, (player.x + elder.x) * 0.5, player.y + groundOffsetY - 94, 'Warga: "Tenang Amoon, jalan orchid masih aman..."');
      }
      if (runner.chasing && t3 < 6.2) {
        this._drawBubble(ctx, runner.x, runner.y + groundOffsetY - 98, runner.shout, true);
      }
    }
  }

  _drawNpc(ctx, npc, groundOffsetY, bob, isShouting) {
    const p = CONFIG.palette;
    const x = Math.round(npc.x);
    const y = Math.round(npc.y + groundOffsetY);

    ctx.save();
    ctx.translate(x, y);
    ctx.scale(npc.facing, 1);

    ctx.fillStyle = 'rgba(20, 14, 28, 0.35)';
    ctx.beginPath();
    ctx.ellipse(0, 1, 18, 5, 0, 0, Math.PI * 2);
    ctx.fill();

    const stride = npc.chasing ? Math.sin(npc.animTime) * 10 : 0;
    ctx.strokeStyle = p.outline;
    ctx.lineWidth = 2.5;
    ctx.fillStyle = '#d9dde3';
    ctx.fillRect(-10, -28 + stride * 0.4, 8, 28 - stride * 0.4);
    ctx.strokeRect(-10, -28 + stride * 0.4, 8, 28 - stride * 0.4);
    ctx.fillRect(2, -28 - stride * 0.4, 8, 28 + stride * 0.4);
    ctx.strokeRect(2, -28 - stride * 0.4, 8, 28 + stride * 0.4);

    ctx.fillStyle = npc.cloth;
    ctx.fillRect(-14, -55 - bob * 0.35, 28, 28);
    ctx.strokeRect(-14, -55 - bob * 0.35, 28, 28);
    ctx.fillStyle = npc.trim;
    ctx.fillRect(-14, -55 - bob * 0.35, 28, 6);

    ctx.fillStyle = p.skin;
    ctx.fillRect(-12, -78 - bob * 0.5, 24, 23);
    ctx.strokeRect(-12, -78 - bob * 0.5, 24, 23);

    ctx.fillStyle = npc.hair;
    ctx.fillRect(-13, -84 - bob * 0.5, 26, 9);
    ctx.strokeRect(-13, -84 - bob * 0.5, 26, 9);

    ctx.fillStyle = p.outline;
    ctx.fillRect(4, -69 - bob * 0.5, 4, 4);
    if (isShouting) {
      ctx.fillStyle = '#ff6b57';
      ctx.fillRect(4, -61 - bob * 0.5, 5, 5);
    }

    ctx.restore();
  }

  _drawBubble(ctx, x, y, text, urgent = false) {
    ctx.save();
    ctx.font = 'bold 12px system-ui, sans-serif';
    const padX = 10;
    const textW = ctx.measureText(text).width;
    const boxW = textW + padX * 2;
    const boxH = 26;
    const bx = Math.round(x - boxW / 2);
    const by = Math.round(y - boxH / 2);

    ctx.fillStyle = urgent ? '#fff2d6' : 'rgba(28, 22, 38, 0.92)';
    ctx.strokeStyle = urgent ? '#e06d53' : '#e7b56a';
    ctx.lineWidth = 2.5;
    ctx.beginPath();
    ctx.roundRect(bx, by, boxW, boxH, 7);
    ctx.fill();
    ctx.stroke();

    ctx.fillStyle = urgent ? '#24192b' : '#fff6e5';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText(text, x, y + 0.5);
    ctx.restore();
  }

  drawLetterbox(ctx) {
    if (this.letterboxProgress <= 0.001) return;
    const { viewWidth: w, viewHeight: h } = CONFIG;
    const barH = (h * 0.5) * clamp01(this.letterboxProgress);

    ctx.save();
    ctx.fillStyle = '#07060a';
    ctx.fillRect(0, 0, w, Math.ceil(barH));
    ctx.fillRect(0, h - Math.ceil(barH), w, Math.ceil(barH));
    ctx.restore();
  }
}
