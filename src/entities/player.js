import { CONFIG } from '../config.js';

export class Player {
  constructor(x, y) {
    this.x = x;
    this.y = y;
    this.vx = 0;
    this.vy = 0;
    this.facing = 1;
    this.hp = CONFIG.player.maxHp;
    this.maxHp = CONFIG.player.maxHp;
    this.grounded = false;
    this.groundedPlatform = null;
    this.airJumpsUsed = 0;
    this.crouching = false;
    this.dashTimer = 0;
    this.dashCooldown = 0;
    this.dashCharging = false;
    this.dashChargeTime = 0;
    this.dashCurrentSpeed = CONFIG.player.dashSpeed;
    this.dashMaxCharge = 0.85;
    this.punchTimer = 0;
    this.punchCooldown = 0;
    this.punchHitIds = new Set();
    this.punchDirX = 1;
    this.punchDirY = 0;
    this.invulnTimer = 0;
    this.animTime = 0;
    this.moveBlend = 0;
    this.airBlend = 0;
    this.squashX = 1;
    this.squashY = 1;
    this.dashGhosts = [];
    this.ghostCaptureTimer = 0;
    this.blockPlaceTimer = 0;
    this.shootRecoil = 0;
    this.slamQueued = false;
    this.slamImpact = false;
    this.wasGrounded = false;
  }

  get height() {
    return this.crouching ? CONFIG.player.crouchingHeight : CONFIG.player.standingHeight;
  }

  get width() {
    return CONFIG.player.width;
  }

  get bounds() {
    return {
      x: this.x - this.width / 2,
      y: this.y - this.height,
      w: this.width,
      h: this.height,
    };
  }

  getPunchHitbox() {
    if (this.punchTimer <= 0) return null;
    const reach = 48;
    const thickness = 30;
    const cx = this.x + this.punchDirX * (reach * 0.55);
    const cy = this.y - this.height * 0.62 + this.punchDirY * (reach * 0.55);
    const halfW = Math.abs(this.punchDirX) * reach * 0.5 + Math.abs(this.punchDirY) * thickness * 0.5;
    const halfH = Math.abs(this.punchDirY) * reach * 0.5 + Math.abs(this.punchDirX) * thickness * 0.5;
    return {
      x: cx - halfW,
      y: cy - halfH,
      w: Math.max(18, halfW * 2),
      h: Math.max(18, halfH * 2),
    };
  }

  takeDamage(amount, sourceX, sound) {
    if (this.invulnTimer > 0 || this.dashTimer > 0) return false;
    this.hp = Math.max(0, this.hp - amount);
    this.invulnTimer = CONFIG.player.invulnDuration;
    const dir = this.x >= sourceX ? 1 : -1;
    this.vx = dir * 320;
    this.vy = -340;
    this.grounded = false;
    this.groundedPlatform = null;
    this.squashX = 1.25;
    this.squashY = 0.78;
    sound.hurt();
    return true;
  }

  _isPlatformActiveForDepth(platform, depthZ) {
    if (!platform || platform.kind !== 'wood') return true;
    const dMin = platform.depthMin ?? 0.35;
    const dMax = platform.depthMax ?? 0.92;
    return depthZ >= dMin && depthZ <= dMax;
  }

  update(dt, input, level, sound, particles, aimDirection = null, depthZ = 0.65, visualOffsetY = 0) {
    const moveX = input.getMoveX();
    const wantsCrouch = input.isCrouching();
    const pressed = input.consumePressed();

    this.dashCooldown = Math.max(0, this.dashCooldown - dt);
    this.punchCooldown = Math.max(0, this.punchCooldown - dt);
    this.invulnTimer = Math.max(0, this.invulnTimer - dt);
    this.blockPlaceTimer = Math.max(0, this.blockPlaceTimer - dt);
    this.shootRecoil = Math.max(0, this.shootRecoil - dt * 5);

    if (Math.abs(moveX) > 0.08 && this.dashTimer <= 0) {
      this.facing = moveX > 0 ? 1 : -1;
    }

    this.crouching = wantsCrouch && this.dashTimer <= 0;
    if (!this.grounded && wantsCrouch && this.vy > 80) {
      this.slamQueued = true;
      this.vy = Math.max(this.vy, 680);
    }

    // Jika sedang berpijak pada wood lalu depthZ keluar dari batas wood, lepas pijakan & jatuh
    if (this.grounded && this.groundedPlatform && this.groundedPlatform.kind === 'wood') {
      if (!this._isPlatformActiveForDepth(this.groundedPlatform, depthZ)) {
        this.y += 4;
        this.grounded = false;
        this.groundedPlatform = null;
        this.vy = Math.max(this.vy, 140);
      }
    }

    if (pressed.jump && (this.grounded || this.airJumpsUsed < 1)) {
      if (!this.grounded) this.airJumpsUsed += 1;
      else this.airJumpsUsed = 0;
      this.vy = CONFIG.player.jumpVelocity;
      this.grounded = false;
      this.groundedPlatform = null;
      particles.burst(this.x - this.facing * 10, this.y - 4 + visualOffsetY, '#e8f4f2', 12);
      particles.burst(this.x + this.facing * 8, this.y - 8 + visualOffsetY, '#fff3db', 7);
      this.crouching = false;
      this.squashX = 0.78;
      this.squashY = 1.26;
      sound.jump();
      particles.burst(this.x, this.y + visualOffsetY, this.airJumpsUsed ? '#8de5ff' : '#fff3db', 7);
    }

    // Sistem Dash Tahan (Charge Dash)
    if (pressed.dash && this.dashCooldown <= 0 && this.dashTimer <= 0) {
      this.dashCharging = true;
      this.dashChargeTime = 0;
    }

    if (this.dashCharging) {
      if (input.isDashHeld && input.isDashHeld() && !pressed.dashReleased) {
        this.dashChargeTime = Math.min(this.dashMaxCharge, this.dashChargeTime + dt);
        if (Math.random() < 0.6) {
          particles.burst(this.x + (Math.random() - 0.5) * 28, this.y - this.height * 0.45 + visualOffsetY, '#ffd07b', 1);
        }
      } else {
        // Lepas dash: tap sebentar (<0.18s) = pendek seperti semula, tahan lebih lama = sangat panjang
        const chargeRatio = this.dashChargeTime < 0.18
          ? 0
          : Math.min(1, (this.dashChargeTime - 0.18) / (this.dashMaxCharge - 0.18));
        this.dashCharging = false;
        this.dashTimer = CONFIG.player.dashDuration + chargeRatio * 0.42;
        this.dashCurrentSpeed = CONFIG.player.dashSpeed + chargeRatio * 560;
        this.dashCooldown = CONFIG.player.dashCooldown * (0.45 + chargeRatio * 0.55);
        this.vy = 0;
        particles.burst(this.x - this.facing * 18, this.y - this.height * 0.45 + visualOffsetY, '#e8f4f2', 14 + Math.round(chargeRatio * 18));
        particles.burst(this.x - this.facing * 30, this.y - this.height * 0.45 + visualOffsetY, '#ffd07b', 8 + Math.round(chargeRatio * 14));
        this.squashX = 1.35 + chargeRatio * 0.25;
        this.squashY = 0.72 - chargeRatio * 0.1;
        sound.dash();
      }
    }

    if (pressed.punch && this.punchCooldown <= 0 && this.punchTimer <= 0) {
      this.punchTimer = CONFIG.player.punchDuration;
      this.punchCooldown = CONFIG.player.punchCooldown;
      this.punchHitIds.clear();
      const dx = aimDirection?.active ? aimDirection.x : (moveX || this.facing);
      const dy = aimDirection?.active ? aimDirection.y : 0;
      const magnitude = Math.hypot(dx, dy) || 1;
      this.punchDirX = dx / magnitude;
      this.punchDirY = dy / magnitude;
      if (Math.abs(this.punchDirX) > 0.18) this.facing = this.punchDirX > 0 ? 1 : -1;
      sound.punch();
    }

    if (this.dashTimer > 0) {
      this.dashTimer -= dt;
      this.vx = this.facing * this.dashCurrentSpeed;
      if (Math.random() < 0.85) {
        particles.burst(this.x - this.facing * 22, this.y - this.height / 2 + visualOffsetY, '#e8f4f2', 2);
        if (this.grounded) particles.burst(this.x - this.facing * 18, this.y - 3 + visualOffsetY, '#9a765a', 2);
      }
    } else {
      const speed = this.crouching ? CONFIG.player.crouchSpeed : CONFIG.player.moveSpeed;
      const targetVx = moveX * speed;
      const accel = this.grounded ? 22 : 12;
      this.vx += (targetVx - this.vx) * Math.min(1, accel * dt);
    }

    if (this.punchTimer > 0) this.punchTimer -= dt;

    if (this.dashTimer <= 0) {
      this.vy = Math.min(CONFIG.maxFallSpeed, this.vy + CONFIG.gravity * dt);
    }

    this.x += this.vx * dt;
    this.x = Math.max(24, Math.min(level.width - 24, this.x));

    const wasAirborne = !this.grounded;
    const prevBottom = this.y;
    this.y += this.vy * dt;
    this.grounded = false;
    this.groundedPlatform = null;

    for (const p of level.platforms) {
      if (p.kind === 'wood' && !this._isPlatformActiveForDepth(p, depthZ)) continue;

      const withinX = this.x + this.width * 0.42 > p.x && this.x - this.width * 0.42 < p.x + p.w;
      const prevTop = prevBottom - this.height;
      const nowTop = this.y - this.height;

      if (withinX && this.vy >= 0 && prevBottom <= p.y + 14 && this.y >= p.y) {
        if (!this.grounded && this.vy > 260) {
          this.squashX = 1.2;
          this.squashY = 0.82;
        }
        this.y = p.y;
        const slamLanding = this.slamQueued;
        this.vy = 0;
        this.grounded = true;
        this.groundedPlatform = p;
        this.airJumpsUsed = 0;
        if (wasAirborne && !slamLanding && prevBottom < p.y - 12) {
          particles.burst(this.x, this.y - 3 + visualOffsetY, '#c9ad87', 10);
          particles.burst(this.x - 14, this.y - 2 + visualOffsetY, '#9b765b', 6);
        }
        if (slamLanding) {
          this.slamQueued = false;
          this.slamImpact = true;
          this.squashX = 1.48;
          this.squashY = 0.58;
          particles.burst(this.x, this.y - 5 + visualOffsetY, '#d9c39a', 38);
          particles.burst(this.x - 25, this.y - 2 + visualOffsetY, '#9b765b', 28);
          particles.burst(this.x + 25, this.y - 2 + visualOffsetY, '#b58a62', 28);
        }
      } else if (withinX && this.vy < 0 && prevTop >= p.y + p.h - 14 && nowTop <= p.y + p.h) {
        // Collision kepala / ceiling terhadap wood (atau balok) di atas kepala saat lompat
        this.y = p.y + p.h + this.height;
        this.vy = 0;
        this.squashX = 1.16;
        this.squashY = 0.84;
        particles.burst(this.x, this.y - this.height, '#d9c39a', 6);
      }
    }

    this.squashX += (1 - this.squashX) * Math.min(1, 14 * dt);
    this.squashY += (1 - this.squashY) * Math.min(1, 14 * dt);

    const depthMove = input.getDepthInput ? Math.abs(input.getDepthInput()) : 0;
    const speedRatio = Math.min(1, Math.max(Math.abs(this.vx) / CONFIG.player.moveSpeed, depthMove * 0.65));
    const targetMoveBlend = this.grounded ? speedRatio : speedRatio * 0.45;
    this.moveBlend += (targetMoveBlend - this.moveBlend) * Math.min(1, 12 * dt);
    this.airBlend += ((this.grounded ? 0 : 1) - this.airBlend) * Math.min(1, 14 * dt);
    this.animTime += dt * (2.2 + speedRatio * 10.5);

    this.dashGhosts = this.dashGhosts.filter((ghost) => {
      ghost.life -= dt;
      return ghost.life > 0;
    });
    if (this.dashTimer > 0) {
      this.ghostCaptureTimer -= dt;
      if (this.ghostCaptureTimer <= 0) {
        this.dashGhosts.push({
          x: this.x,
          y: this.y,
          facing: this.facing,
          crouching: this.crouching,
          squashX: this.squashX,
          squashY: this.squashY,
          animTime: this.animTime,
          moveBlend: this.moveBlend,
          airBlend: this.airBlend,
          life: 0.19,
          maxLife: 0.19,
        });
        this.ghostCaptureTimer = 0.035;
      }
    } else {
      this.ghostCaptureTimer = 0;
    }
  }

  draw(ctx, cameraX, skipGhosts = false) {
    if (this.invulnTimer > 0 && Math.floor(this.invulnTimer * 16) % 2 === 0) return;

    if (!skipGhosts && this.dashGhosts.length) {
      const current = {
        x: this.x,
        y: this.y,
        facing: this.facing,
        crouching: this.crouching,
        squashX: this.squashX,
        squashY: this.squashY,
        animTime: this.animTime,
        moveBlend: this.moveBlend,
        airBlend: this.airBlend,
      };
      for (const ghost of this.dashGhosts) {
        const alpha = Math.max(0, ghost.life / ghost.maxLife) * 0.3;
        Object.assign(this, ghost);
        ctx.save();
        ctx.globalAlpha = alpha;
        this.draw(ctx, cameraX, true);
        ctx.restore();
      }
      Object.assign(this, current);
    }

    const p = CONFIG.palette;
    const sx = Math.round(this.x - cameraX);
    const sy = Math.round(this.y);

    ctx.save();
    ctx.translate(sx, sy);
    ctx.scale(this.facing * this.squashX, this.squashY);

    const walkAmp = this.moveBlend * (this.crouching ? 0.42 : 0.85);
    const stride = Math.sin(this.animTime) * walkAmp;
    const stepBob = Math.abs(Math.cos(this.animTime)) * this.moveBlend * (this.crouching ? 2.5 : 5.5);
    const idleBob = Math.sin(this.animTime * 0.5) * 1.4 * (1 - this.moveBlend);
    const bodyBob = Math.round(stepBob + idleBob);
    const torsoLean = this.moveBlend * (this.crouching ? 0.14 : 0.09) + this.airBlend * (this.vy < 0 ? -0.06 : 0.08);

    if (this.dashTimer > 0) {
      ctx.rotate(this.grounded ? Math.sin((CONFIG.player.dashDuration - this.dashTimer) * Math.PI * 8) * 0.24 : -0.32);
    }

    const hipY = this.crouching ? -24 : -32;
    const torsoTopY = this.crouching ? -42 : -56;
    const torsoH = Math.max(16, hipY - torsoTopY + 6);
    const neckY = torsoTopY - 2;
    const headY = neckY - 11;

    this._drawPixelLimb(ctx, -5, hipY, -stride * 1.15 - (this.crouching ? 0.55 : 0), this.crouching ? 16 : 26, 8, '#e3e6ea', '#d0d5dc');
    this._drawPixelLimb(ctx, -6, torsoTopY + 6, stride * 0.75, 20, 7, p.skinShadow, p.outline);

    ctx.fillStyle = '#171a22';
    ctx.strokeStyle = p.outline;
    ctx.lineWidth = 3;
    ctx.fillRect(-14, torsoTopY - bodyBob * 0.35, 28, torsoH);
    ctx.strokeRect(-14, torsoTopY - bodyBob * 0.35, 28, torsoH);
    ctx.fillStyle = '#262c38';
    ctx.fillRect(-15, torsoTopY - bodyBob * 0.35, 30, 6);
    ctx.strokeRect(-15, torsoTopY - bodyBob * 0.35, 30, 6);
    ctx.fillStyle = '#303641';
    ctx.fillRect(-9, torsoTopY + torsoH - 12 - bodyBob * 0.35, 18, 6);
    ctx.strokeRect(-9, torsoTopY + torsoH - 12 - bodyBob * 0.35, 18, 6);
    ctx.fillStyle = '#474f5e';
    ctx.fillRect(-2, torsoTopY + 7 - bodyBob * 0.35, 4, 10);

    ctx.fillStyle = '#e9edf0';
    ctx.fillRect(-13, hipY - 4, 26, 6);
    ctx.strokeRect(-13, hipY - 4, 26, 6);

    ctx.fillStyle = p.skinShadow;
    ctx.fillRect(-5, neckY - 5 - bodyBob * 0.4, 10, 8);
    ctx.strokeRect(-5, neckY - 5 - bodyBob * 0.4, 10, 8);
    ctx.fillStyle = '#292e39';
    ctx.fillRect(-16, neckY - 1 - bodyBob * 0.4, 32, 14);
    ctx.strokeRect(-16, neckY - 1 - bodyBob * 0.4, 32, 14);

    ctx.save();
    ctx.translate(Math.round(this.moveBlend * 1.5), Math.round(headY - bodyBob * 0.55));
    ctx.rotate(this.crouching ? 0.1 : -stride * 0.05 - torsoLean * 0.4);
    ctx.fillStyle = p.skin;
    ctx.fillRect(-13, -15, 26, 24);
    ctx.strokeRect(-13, -15, 26, 24);

    ctx.fillStyle = p.outline;
    ctx.fillRect(4, -5, 4, 5);
    ctx.fillRect(3, -9, 6, 2);

    ctx.fillStyle = '#20202a';
    ctx.beginPath();
    ctx.moveTo(-13, -13);
    ctx.lineTo(-15, -22);
    ctx.lineTo(-7, -19);
    ctx.lineTo(-3, -27);
    ctx.lineTo(1, -19);
    ctx.lineTo(8, -25);
    ctx.lineTo(9, -17);
    ctx.lineTo(14, -13);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();

    ctx.fillStyle = '#343b4a';
    ctx.fillRect(-15, -22, 30, 9);
    ctx.strokeRect(-15, -22, 30, 9);
    ctx.fillRect(-18, -17, 8, 5);
    ctx.strokeRect(-18, -17, 8, 5);
    ctx.fillStyle = '#596477';
    ctx.fillRect(9, -20, 7, 3);
    ctx.restore();

    this._drawPixelLimb(ctx, 5, hipY, stride * 1.15 + (this.crouching ? 0.5 : 0), this.crouching ? 16 : 26, 8, '#f0f0ed', '#e2e6ec');

    let armAngle = -stride * 0.78;
    if (this.punchTimer > 0) {
      const localX = this.punchDirX * this.facing;
      armAngle = Math.atan2(localX, this.punchDirY) - Math.PI;
    } else if (this.crouching) {
      armAngle = 0.55;
    }
    const punchReach = this.punchTimer > 0 ? 32 : 20;
    this._drawPixelLimb(ctx, 5, torsoTopY + 6 - bodyBob * 0.35, armAngle, punchReach, 7, p.skin, p.outline);

    if (this.punchTimer > 0) {
      const fistX = 5 - Math.sin(armAngle) * punchReach;
      const fistY = torsoTopY + 6 - bodyBob * 0.35 + Math.cos(armAngle) * punchReach;
      ctx.fillStyle = '#ffe29a';
      ctx.fillRect(Math.round(fistX - 8), Math.round(fistY - 8), 16, 16);
      ctx.strokeRect(Math.round(fistX - 8), Math.round(fistY - 8), 16, 16);
    }

    if (this.blockPlaceTimer > 0) {
      const t = this.blockPlaceTimer / 0.24;
      ctx.save();
      ctx.translate(7, torsoTopY + 12);
      ctx.rotate(-0.9 * (1 - t));
      this._drawPixelLimb(ctx, 0, 0, -0.9, 22, 7, p.skin, p.outline);
      ctx.restore();
    }

    if (this.weaponVisible) {
      ctx.save();
      ctx.translate(10 - this.shootRecoil * 5, torsoTopY + 10);
      ctx.fillStyle = '#394655';
      ctx.fillRect(0, -7, 27, 12);
      ctx.strokeRect(0, -7, 27, 12);
      ctx.fillStyle = '#d5a85d';
      ctx.fillRect(15, -5, 9, 3);
      ctx.fillStyle = '#202936';
      ctx.fillRect(5, 4, 7, 10);
      ctx.strokeRect(5, 4, 7, 10);
      ctx.restore();
    }

    ctx.restore();
  }

  _drawPixelLimb(ctx, x, y, angle, length, thickness, color, footColor) {
    ctx.save();
    ctx.translate(Math.round(x), Math.round(y));
    ctx.rotate(angle);
    ctx.fillStyle = color;
    ctx.strokeStyle = CONFIG.palette.outline;
    ctx.lineWidth = 2.5;
    ctx.fillRect(-thickness / 2, 0, thickness, length);
    ctx.strokeRect(-thickness / 2, 0, thickness, length);

    ctx.fillStyle = footColor;
    ctx.fillRect(-thickness / 2, length - 5, thickness + 5, 7);
    ctx.strokeRect(-thickness / 2, length - 5, thickness + 5, 7);
    ctx.restore();
  }
}
