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
    this.width = 40;
    this.height = 44;
  }

  get bounds() {
    return {
      x: this.x - this.width / 2,
      y: this.y - this.height,
      w: this.width,
      h: this.height,
    };
  }

  damage(amount, knockDir, particles) {
    this.hp -= amount;
    this.hitFlash = 0.16;
    this.x += knockDir * 22;
    particles.burst(this.x, this.y - 22, '#ffd07b', 9);
    if (this.hp <= 0) {
      this.alive = false;
      particles.burst(this.x, this.y - 22, '#d96b52', 16);
    }
  }

  update(dt, blocks = []) {
    if (!this.alive) return;
    this.animTime += dt * 7;
    this.hitFlash = Math.max(0, this.hitFlash - dt);

    const halfW = this.width / 2;
    const previousX = this.x;
    let nextX = this.x + this.dir * this.speed * dt;
    // Patrol bounds first.
    if (nextX <= this.minX) {
      nextX = this.minX;
      this.dir = 1;
    } else if (nextX >= this.maxX) {
      nextX = this.maxX;
      this.dir = -1;
    }
    // Sandbox blocks are solid walls for enemies too.
    const currentBox = this.bounds;
    const proposedBox = { x: nextX-halfW, y: currentBox.y, w: this.width, h: this.height };
    const wall = blocks.find(block => {
      const verticalOverlap = proposedBox.y < block.y+block.h && proposedBox.y+proposedBox.h > block.y;
      const horizontalOverlap = proposedBox.x < block.x+block.w && proposedBox.x+proposedBox.w > block.x;
      return verticalOverlap && horizontalOverlap;
    });
    if (wall) {
      if (this.dir > 0) nextX = wall.x-halfW-0.5;
      else nextX = wall.x+wall.w+halfW+0.5;
      this.dir *= -1;
    }
    this.x = Math.max(this.minX,Math.min(this.maxX,nextX));
  }

  draw(ctx, cameraX) {
    if (!this.alive) return;
    const p = CONFIG.palette;
    const sx = Math.round(this.x - cameraX);
    const sy = Math.round(this.y);
    const hop = Math.abs(Math.sin(this.animTime)) * 6;

    ctx.save();
    ctx.translate(sx, sy - hop);
    ctx.scale(this.dir, 1);

    ctx.fillStyle = this.hitFlash > 0 ? '#fff5d6' : (this.type === 'mask' ? p.enemyPurple : p.enemyTeal);
    ctx.strokeStyle = p.outline;
    ctx.lineWidth = 3;

    ctx.beginPath();
    ctx.roundRect(-20, -44, 40, 38, 12);
    ctx.fill();
    ctx.stroke();

    ctx.fillStyle = '#ffe17d';
    ctx.fillRect(3, -31, 6, 6);
    ctx.fillRect(-10, -31, 5, 5);

    const legSwing = Math.sin(this.animTime) * 5;
    ctx.fillStyle = p.batikGold;
    ctx.fillRect(-12 + legSwing, -8, 9, 8);
    ctx.fillRect(4 - legSwing, -8, 9, 8);

    ctx.restore();
  }
}
