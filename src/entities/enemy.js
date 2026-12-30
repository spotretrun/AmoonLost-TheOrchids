import { CONFIG } from '../config.js';

export class Enemy {
  constructor(data, id) {
    this.id = id;
    this.type = data.type;
    this.x = data.x;
    this.y = data.y;
    this.minX = data.minX;
    this.maxX = data.maxX;
    this.speed = data.speed;
    this.dir = -1;
    this.hp = data.hp;
    this.alive = true;
    this.hitFlash = 0;
    this.animTime = Math.random() * 6;
    this.width = 46;
    this.height = 54;
    this.attackTimer = 0;
    this.attackCooldown = 0;
    this.isAttacking = false;
    this.depthZ = data.depthZ ?? 0.65;
    this.depthScale = 1;
    this.chaseRange = data.chaseRange ?? 280;
    this.depthSpeed = 0.72;
  }

  get bounds() {
    return { x: this.x - this.width / 2, y: this.y - this.height, w: this.width, h: this.height };
  }

  damage(amount, knockDir, particles) {
    this.hp -= amount;
    this.hitFlash = 0.16;
    this.x += knockDir * 22;
    particles.burst(this.x, this.y - 28, '#ffd07b', 10);
    if (this.hp <= 0) {
      this.alive = false;
      particles.burst(this.x, this.y - 25, '#d96b52', 20);
    }
  }

  update(dt, blocks = [], player = null, playerDepthZ = 0.65) {
    if (!this.alive) return;
    this.animTime += dt * 8;
    this.hitFlash = Math.max(0, this.hitFlash - dt);
    this.attackCooldown = Math.max(0, this.attackCooldown - dt);
    this.attackTimer = Math.max(0, this.attackTimer - dt);
    this.isAttacking = this.attackTimer > 0;

    const dx = player ? player.x - this.x : 9999;
    const dy = player ? player.y - this.y : 9999;
    const dz = playerDepthZ - this.depthZ;
    const dist = Math.hypot(dx, dy);
    const isChasing = player && dist < this.chaseRange;

    if (player && Math.abs(dx) < 82 && Math.abs(dy) < 70 && Math.abs(dz) < 0.22 && this.attackCooldown <= 0) {
      this.isAttacking = true;
      this.attackTimer = 0.38;
      this.attackCooldown = 1.15;
    }

    const half = this.width / 2;
    let next = this.x;

    if (isChasing) {
      // Mengikuti player secara horizontal dan depthZ saat jaraknya dekat
      if (Math.abs(dx) > 10) {
        this.dir = dx >= 0 ? 1 : -1;
        next = this.x + this.dir * (this.speed * 1.18) * dt;
      }
      const depthStep = this.depthSpeed * dt;
      if (Math.abs(dz) > 0.02) {
        this.depthZ = Math.max(0, Math.min(1, this.depthZ + Math.sign(dz) * Math.min(Math.abs(dz), depthStep)));
      }
    } else {
      next = this.x + this.dir * this.speed * dt;
      if (next <= this.minX) {
        next = this.minX;
        this.dir = 1;
      } else if (next >= this.maxX) {
        next = this.maxX;
        this.dir = -1;
      }
    }

    const box = { x: next - half, y: this.y - this.height, w: this.width, h: this.height };
    const wall = blocks.find(b => box.x < b.x + b.w && box.x + box.w > b.x && box.y < b.y + b.h && box.y + box.h > b.y);
    if (wall) {
      next = this.dir > 0 ? wall.x - half - 0.5 : wall.x + wall.w + half + 0.5;
      if (!isChasing) this.dir *= -1;
    }

    if (isChasing) {
      this.x = Math.max(24, next);
    } else {
      this.x = Math.max(this.minX, Math.min(this.maxX, next));
    }

    const d = CONFIG.depth;
    const targetScale = d.minScale + (d.maxScale - d.minScale) * this.depthZ;
    this.depthScale += (targetScale - this.depthScale) * Math.min(1, 10 * dt);
  }

  draw(ctx, cameraX) {
    if (!this.alive) return;
    const p = CONFIG.palette;
    const sx = Math.round(this.x - cameraX);
    const sy = Math.round(this.y);
    const leg = Math.sin(this.animTime) * 9;
    const arm = this.isAttacking ? -1.05 : Math.sin(this.animTime + Math.PI) * 0.55;
    const body = this.hitFlash > 0 ? '#fff5d6' : (this.type === 'mask' ? p.enemyPurple : p.enemyTeal);
    ctx.save();
    ctx.translate(sx, sy);
    ctx.scale(this.dir, 1);
    ctx.lineWidth = 3;
    ctx.strokeStyle = p.outline;
    for (const side of [-1, 1]) {
      ctx.save();
      ctx.translate(side * 10, -17);
      ctx.rotate((side === -1 ? leg : -leg) * 0.045);
      ctx.fillStyle = '#3b3445';
      ctx.beginPath();
      ctx.roundRect(-5, 0, 10, 17, 4);
      ctx.fill();
      ctx.stroke();
      ctx.fillStyle = '#c18a55';
      ctx.fillRect(-8, 12, 16, 7);
      ctx.strokeRect(-8, 12, 16, 7);
      ctx.restore();
    }
    for (const side of [-1, 1]) {
      ctx.save();
      ctx.translate(side * 15, -39);
      ctx.rotate(side === 1 ? arm : -arm * 0.65);
      ctx.fillStyle = body;
      ctx.beginPath();
      ctx.roundRect(-5, 0, 11, 22, 5);
      ctx.fill();
      ctx.stroke();
      ctx.fillStyle = '#b9a0a5';
      ctx.beginPath();
      ctx.arc(0, 24, 7, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();
      ctx.restore();
    }
    ctx.fillStyle = body;
    ctx.beginPath();
    ctx.roundRect(-17, -43, 34, 30, 10);
    ctx.fill();
    ctx.stroke();
    ctx.fillStyle = '#9e7d88';
    ctx.fillRect(-6, -51, 12, 10);
    ctx.strokeRect(-6, -51, 12, 10);
    const headBob = Math.sin(this.animTime * 2) * 1.5;
    ctx.save();
    ctx.translate(0, headBob);
    ctx.fillStyle = body;
    ctx.beginPath();
    ctx.roundRect(-17, -68, 34, 24, 9);
    ctx.fill();
    ctx.stroke();
    ctx.fillStyle = '#ffe17d';
    ctx.fillRect(-10, -59, 7, 5);
    ctx.fillRect(4, -59, 7, 5);
    ctx.fillStyle = '#24192b';
    ctx.fillRect(-4, -50, 8, 3);
    ctx.fillStyle = '#d4a7a0';
    ctx.beginPath();
    ctx.moveTo(-14, -67);
    ctx.lineTo(-21, -75);
    ctx.lineTo(-8, -70);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();
    ctx.restore();
    if (this.isAttacking) {
      ctx.strokeStyle = '#fff0c9';
      ctx.lineWidth = 3;
      ctx.beginPath();
      ctx.moveTo(23, -39);
      ctx.lineTo(36, -45);
      ctx.moveTo(26, -32);
      ctx.lineTo(41, -32);
      ctx.stroke();
    }
    ctx.restore();
  }
}
