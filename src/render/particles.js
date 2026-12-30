export class ParticleSystem {
  constructor() {
    this.items = [];
  }

  burst(x, y, color, count = 8, offsetY = 0) {
    for (let i = 0; i < count; i++) {
      const angle = Math.random() * Math.PI * 2;
      const speed = 60 + Math.random() * 210;
      this.items.push({
        x,
        y: y + offsetY,
        vx: Math.cos(angle) * speed,
        vy: Math.sin(angle) * speed - 70,
        size: 4 + Math.random() * 5,
        color,
        life: 0.35 + Math.random() * 0.25,
        maxLife: 0.6,
      });
    }
  }

  update(dt) {
    for (let i = this.items.length - 1; i >= 0; i--) {
      const pt = this.items[i];
      pt.life -= dt;
      if (pt.life <= 0) {
        this.items.splice(i, 1);
        continue;
      }
      pt.vy += 640 * dt;
      pt.x += pt.vx * dt;
      pt.y += pt.vy * dt;
    }
  }

  draw(ctx, cameraX) {
    for (const pt of this.items) {
      ctx.globalAlpha = Math.max(0, pt.life / pt.maxLife);
      ctx.fillStyle = pt.color;
      ctx.fillRect(Math.round(pt.x - cameraX), Math.round(pt.y), pt.size, pt.size);
    }
    ctx.globalAlpha = 1;
  }
}
