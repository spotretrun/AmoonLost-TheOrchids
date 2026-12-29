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
    this.airJumpsUsed = 0;
    this.crouching = false;
    this.dashTimer = 0;
    this.dashCooldown = 0;
    this.punchTimer = 0;
    this.punchCooldown = 0;
    this.punchHitIds = new Set();
    this.punchDirX = 1;
    this.punchDirY = 0;
    this.invulnTimer = 0;
    this.animTime = 0;
    this.squashX = 1;
    this.squashY = 1;
    this.dashGhosts = [];
    this.ghostCaptureTimer = 0;
    this.blockPlaceTimer = 0;
    this.shootRecoil = 0;
    this.slamQueued = false;
    this.slamImpact = false;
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
    const reach = 48, thickness = 30;
    const cx = this.x + this.punchDirX * (reach * 0.55);
    const cy = this.y - this.height * 0.62 + this.punchDirY * (reach * 0.55);
    // Axis-aligned hit area follows the captured analog direction.
    const halfW = Math.abs(this.punchDirX) * reach * 0.5 + Math.abs(this.punchDirY) * thickness * 0.5;
    const halfH = Math.abs(this.punchDirY) * reach * 0.5 + Math.abs(this.punchDirX) * thickness * 0.5;
    return { x: cx-halfW, y: cy-halfH, w: Math.max(18,halfW*2), h: Math.max(18,halfH*2) };
  }

  takeDamage(amount, sourceX, sound) {
    if (this.invulnTimer > 0 || this.dashTimer > 0) return false;
    this.hp = Math.max(0, this.hp - amount);
    this.invulnTimer = CONFIG.player.invulnDuration;
    const dir = this.x >= sourceX ? 1 : -1;
    this.vx = dir * 320;
    this.vy = -340;
    this.grounded = false;
    this.squashX = 1.25;
    this.squashY = 0.78;
    sound.hurt();
    return true;
  }

  update(dt, input, level, sound, particles, aimDirection = null) {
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
    if (!this.grounded && wantsCrouch && this.vy > 80) { this.slamQueued = true; this.vy = Math.max(this.vy,680); }

    if (pressed.jump && (this.grounded || this.airJumpsUsed < 1)) {
      if (!this.grounded) this.airJumpsUsed += 1;
      else this.airJumpsUsed = 0;
      this.vy = CONFIG.player.jumpVelocity;
      this.grounded = false;
      this.crouching = false;
      this.squashX = 0.78;
      this.squashY = 1.26;
      sound.jump();
      particles.burst(this.x, this.y, this.airJumpsUsed ? '#8de5ff' : '#fff3db', 7);
    }

    if (pressed.dash && this.dashCooldown <= 0 && this.dashTimer <= 0) {
      this.dashTimer = CONFIG.player.dashDuration;
      this.dashCooldown = CONFIG.player.dashCooldown;
      this.vy = 0;
      this.squashX = 1.35;
      this.squashY = 0.72;
      sound.dash();
      particles.burst(this.x, this.y - this.height / 2, '#ffd07b', 10);
    }

    if (pressed.punch && this.punchCooldown <= 0 && this.punchTimer <= 0) {
      this.punchTimer = CONFIG.player.punchDuration;
      this.punchCooldown = CONFIG.player.punchCooldown;
      this.punchHitIds.clear();
      // Snapshot the analog aim at the instant the punch starts.
      let dx = aimDirection?.active ? aimDirection.x : (moveX || this.facing);
      let dy = aimDirection?.active ? aimDirection.y : 0;
      const magnitude = Math.hypot(dx,dy) || 1;
      this.punchDirX = dx/magnitude;
      this.punchDirY = dy/magnitude;
      if (Math.abs(this.punchDirX) > 0.18) this.facing = this.punchDirX > 0 ? 1 : -1;
      sound.punch();
    }

    if (this.dashTimer > 0) {
      this.dashTimer -= dt;
      this.vx = this.facing * CONFIG.player.dashSpeed;
      if (Math.random() < 0.7) {
        particles.burst(this.x - this.facing * 12, this.y - this.height / 2, '#ffe5b4', 1);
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

    const prevBottom = this.y;
    this.y += this.vy * dt;
    this.grounded = false;

    for (const p of level.platforms) {
      const withinX = this.x + this.width * 0.4 > p.x && this.x - this.width * 0.4 < p.x + p.w;
      if (withinX && this.vy >= 0 && prevBottom <= p.y + 14 && this.y >= p.y) {
        if (!this.grounded && this.vy > 260) {
          this.squashX = 1.2;
          this.squashY = 0.82;
        }
        this.y = p.y;
        const slamLanding = this.slamQueued;
        this.vy = 0; this.grounded = true; this.airJumpsUsed = 0;
        if(slamLanding){this.slamQueued=false;this.slamImpact=true;this.squashX=1.48;this.squashY=.58;particles.burst(this.x,this.y-4,'#d9c39a',22);particles.burst(this.x-22,this.y-2,'#9b765b',12);}
      }
    }

    this.squashX += (1 - this.squashX) * Math.min(1, 14 * dt);
    this.squashY += (1 - this.squashY) * Math.min(1, 14 * dt);

    const speedRatio = Math.min(1, Math.abs(this.vx) / CONFIG.player.moveSpeed);
    this.animTime += dt * (2.5 + speedRatio * 10);

    // Dash afterimages: capture the character pose briefly while dashing.
    this.dashGhosts = this.dashGhosts.filter((ghost) => {
      ghost.life -= dt;
      return ghost.life > 0;
    });
    if (this.dashTimer > 0) {
      this.ghostCaptureTimer -= dt;
      if (this.ghostCaptureTimer <= 0) {
        this.dashGhosts.push({
          x: this.x, y: this.y, facing: this.facing,
          crouching: this.crouching, squashX: this.squashX,
          squashY: this.squashY, animTime: this.animTime,
          life: 0.19, maxLife: 0.19,
        });
        this.ghostCaptureTimer = 0.035;
      }
    } else {
      this.ghostCaptureTimer = 0;
    }
  }

  draw(ctx, cameraX, skipGhosts = false) {
    if (this.invulnTimer > 0 && Math.floor(this.invulnTimer * 16) % 2 === 0) return;

    // Draw fading copies behind the live character during and just after dash.
    if (!skipGhosts && this.dashGhosts.length) {
      const current = {
        x: this.x, y: this.y, facing: this.facing,
        crouching: this.crouching, squashX: this.squashX,
        squashY: this.squashY, animTime: this.animTime,
      };
      for (const ghost of this.dashGhosts) {
        const alpha = Math.max(0, ghost.life / ghost.maxLife) * 0.30;
        this.x = ghost.x;
        this.y = ghost.y;
        this.facing = ghost.facing;
        this.crouching = ghost.crouching;
        this.squashX = ghost.squashX;
        this.squashY = ghost.squashY;
        this.animTime = ghost.animTime;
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

    const isMoving = Math.abs(this.vx) > 22 && this.grounded;
    const swing = isMoving ? Math.sin(this.animTime) * (this.crouching ? 0.45 : 0.85) : 0;
    const bob = isMoving ? Math.abs(Math.cos(this.animTime)) * (this.crouching ? 2 : 5) : Math.sin(this.animTime * 0.5) * 1.5;
    const runJiggle = isMoving ? Math.sin(this.animTime*2.1)*1.8 : 0;
    if(this.dashTimer>0){if(this.grounded)ctx.rotate(Math.sin((CONFIG.player.dashDuration-this.dashTimer)*Math.PI*8)*.32);else ctx.rotate(-.42);}

    const hipY = this.crouching ? -24 : -32;
    const torsoTopY = this.crouching ? -42 : -56;
    const neckY = torsoTopY - 2;
    const headY = neckY - 12;

    this._drawLimb(ctx, -4, hipY, -swing * 1.18 - (this.crouching ? 0.65 : 0), this.crouching ? 16 : 26, 8, p.clothIndigo, p.batikGold);
    this._drawLimb(ctx, -5, torsoTopY + 6, swing * 0.7, 20, 7, p.skinShadow, p.outline);

    ctx.fillStyle = p.clothBlue;
    ctx.strokeStyle = p.outline;
    ctx.lineWidth = 3;
    ctx.beginPath();
    ctx.roundRect(-13, torsoTopY, 26, hipY - torsoTopY + 6, 6);
    ctx.fill();
    ctx.stroke();

    ctx.fillStyle = p.batikGold;
    ctx.fillRect(-12, hipY - 4, 24, 6);

    ctx.fillStyle = p.skinShadow;
    ctx.fillRect(-5, neckY - 5, 10, 8);
    ctx.strokeRect(-5, neckY - 5, 10, 8);

    ctx.save();
    ctx.translate(runJiggle, headY - bob * 0.5);
    ctx.rotate(this.crouching ? 0.12 : -swing * 0.06);
    ctx.fillStyle = p.skin;
    ctx.beginPath();
    ctx.roundRect(-13, -15, 26, 24, 9);
    ctx.fill();
    ctx.stroke();

    ctx.fillStyle = p.outline;
    ctx.fillRect(4, -5, 4, 5);
    ctx.fillRect(3, -9, 6, 2);

    ctx.fillStyle = p.terracotta;
    ctx.beginPath();
    ctx.roundRect(-14, -17, 28, 8, 4);
    ctx.fill();
    ctx.stroke();
    ctx.restore();

    this._drawLimb(ctx, 4, hipY, swing * 1.18 + (this.crouching ? 0.55 : 0), this.crouching ? 16 : 26, 8, p.clothBlue, p.batikGold);

    let armAngle = -swing * 0.75;
    if (this.punchTimer > 0) {
      const localX = this.punchDirX * this.facing;
      armAngle = Math.atan2(this.punchDirY, localX) - Math.PI/2;
    } else if (this.crouching) {
      armAngle = 0.55;
    }
    const punchReach = this.punchTimer > 0 ? 32 : 20;
    this._drawLimb(ctx, 4, torsoTopY + 6, armAngle, punchReach, 7, p.skin, p.outline);

    if (this.punchTimer > 0) {
      const localX = this.punchDirX * this.facing;
      const fistX = 4 + Math.cos(armAngle + Math.PI/2) * punchReach;
      const fistY = torsoTopY + 6 + Math.sin(armAngle + Math.PI/2) * punchReach;
      ctx.fillStyle = '#ffe29a';
      ctx.strokeStyle = p.outline;
      ctx.lineWidth = 2.5;
      ctx.beginPath();
      ctx.arc(fistX, fistY, 10, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();
      // Small impact streaks emphasize the directional punch animation.
      ctx.globalAlpha = Math.max(0.25, this.punchTimer / CONFIG.player.punchDuration);
      ctx.strokeStyle = '#fff3db';
      ctx.lineWidth = 3;
      ctx.beginPath();
      ctx.moveTo(fistX - 5, fistY - 8);
      ctx.lineTo(fistX - 13, fistY - 13);
      ctx.moveTo(fistX - 8, fistY + 1);
      ctx.lineTo(fistX - 18, fistY + 1);
      ctx.stroke();
      ctx.globalAlpha = 1;
    }

    // Tool-use hand animation and a small stylized fictional blaster.
    if (this.blockPlaceTimer > 0) {
      const t = this.blockPlaceTimer / 0.24;
      ctx.save();
      ctx.translate(7, torsoTopY + 12);
      ctx.rotate(-0.9 * (1 - t));
      this._drawLimb(ctx, 0, 0, -0.9, 22, 7, p.skin, p.outline);
      ctx.restore();
    }
    if (this.weaponVisible) {
    ctx.save();
    ctx.translate(10 - this.shootRecoil * 5, torsoTopY + 10);
    ctx.fillStyle = '#394655';
    ctx.strokeStyle = p.outline;
    ctx.lineWidth = 2.5;
    ctx.beginPath();
    ctx.roundRect(0, -7, 27, 12, 3);
    ctx.fill(); ctx.stroke();
    ctx.fillStyle = '#d5a85d';
    ctx.fillRect(15, -5, 9, 3);
    ctx.fillStyle = '#202936';
    ctx.fillRect(5, 4, 7, 10);
    ctx.restore();
    }

    ctx.restore();
  }

  _drawLimb(ctx, x, y, angle, length, thickness, color, footColor) {
    ctx.save();
    ctx.translate(x, y);
    ctx.rotate(angle);
    ctx.fillStyle = color;
    ctx.strokeStyle = CONFIG.palette.outline;
    ctx.lineWidth = 2.5;
    ctx.beginPath();
    ctx.roundRect(-thickness / 2, 0, thickness, length, 4);
    ctx.fill();
    ctx.stroke();

    ctx.fillStyle = footColor;
    ctx.beginPath();
    ctx.roundRect(-thickness / 2, length - 5, thickness + 5, 7, 3);
    ctx.fill();
    ctx.stroke();
    ctx.restore();
  }
}
