import { CONFIG } from './config.js';
import { SoundEngine } from './audio/soundEngine.js';
import { InputManager } from './input/inputManager.js';
import { LEVEL_DATA } from './world/levelData.js';
import { Player } from './entities/player.js';
import { Enemy } from './entities/enemy.js';
import { ParticleSystem } from './render/particles.js';
import { Renderer } from './render/renderer.js';
import { IntroCutscene } from './cutscene/introCutscene.js';

const canvas = document.getElementById('game');
const renderer = new Renderer(canvas);
const sound = new SoundEngine();
const input = new InputManager(canvas);
const particles = new ParticleSystem();

const $ = (id) => document.getElementById(id);
const overlay = $('overlay');
const overlayTitle = $('overlay-title');
const overlaySub = $('overlay-sub');
const btnStart = $('btn-start');
const btnRestart = $('btn-restart');
const btnAudio = $('btn-audio');
const hpVal = $('hp-val');
const coinVal = $('coin-val');
const scoreVal = $('score-val');
const invPanel = $('inventory-panel');
const invGrid = $('inventory-grid');
const hotbar = $('hotbar-slots');

const items = [
  { id: 'hand', icon: '✊', name: 'Tangan kosong' },
  ...Array.from({ length: 39 }, () => ({ id: 'empty', icon: '', name: 'Kosong' })),
];

let selected = 0;
let inventoryOpen = false;
let state = 'loading';
const introCutscene = new IntroCutscene();
let loadingProgress = 0;
let level;
let player;
let enemies = [];
let coins = 0;
let score = 0;
let cameraX = 0;
let cameraY = 0;
let screenShake = 0;
let time = 0;
let lastTs = performance.now();
let bullets = [];
let blocks = [];
let zoom = 1;
let aim = { x: 1, y: 0, active: false };
let fireClock = 0;
let depthZ = 0.65;
let depthScale = 1;

function resetGame() {
  level = structuredClone(LEVEL_DATA);
  player = new Player(level.spawn.x, level.spawn.y);
  enemies = level.enemies.map((e, i) => new Enemy(e, i));
  particles.items = [];
  coins = 0;
  score = 0;
  cameraX = 0;
  cameraY = 0;
  bullets = [];
  blocks = [];
  fireClock = 0;
  screenShake = 0;
  depthZ = 0.65;
  depthScale = CONFIG.depth.minScale + (CONFIG.depth.maxScale - CONFIG.depth.minScale) * depthZ;
  syncHud();
}

function syncHud() {
  hpVal.textContent = `${player.hp}/${player.maxHp}`;
  coinVal.textContent = String(coins);
  scoreVal.textContent = String(score);
}

function overlaps(a, b) {
  return a.x < b.x + b.w && a.x + a.w > b.x && a.y < b.y + b.h && a.y + a.h > b.y;
}

function showOverlay(t, s, b) {
  overlayTitle.textContent = t;
  overlaySub.textContent = s;
  btnStart.textContent = b;
  overlay.classList.add('visible');
}

function renderSlots() {
  hotbar.innerHTML = '';
  for (let i = 0; i < 8; i++) {
    const it = items[i];
    const b = document.createElement('button');
    b.className = 'hot-slot' + (selected === i ? ' selected' : '');
    b.innerHTML = `<b>${it.icon || '·'}</b><span>${it.name}</span>`;
    b.onclick = () => {
      selected = i;
      renderSlots();
    };
    hotbar.appendChild(b);
  }
  renderInventory();
}

function renderInventory() {
  invGrid.innerHTML = '';
  for (let i = 8; i < 40; i++) {
    const it = items[i];
    const b = document.createElement('button');
    b.className = 'inv-slot';
    b.innerHTML = `<b>${it.icon || '·'}</b><span>${it.name}</span>`;
    b.onclick = () => {
      if (it.id !== 'empty') {
        items[selected] = it;
        items[i] = { id: 'empty', icon: '', name: 'Kosong' };
        renderSlots();
      }
    };
    invGrid.appendChild(b);
  }
}

function setInventory(open) {
  inventoryOpen = open;
  invPanel.classList.toggle('open', open);
  invPanel.setAttribute('aria-hidden', String(!open));
  if (open) renderInventory();
  lastTs = performance.now();
}

$('bag-button').addEventListener('click', () => setInventory(!inventoryOpen));
$('inventory-close').addEventListener('click', () => setInventory(false));

let pinchDistance = 0;
let pinchZoom = 1;
const gameWrap = $('game-wrap');
gameWrap.addEventListener('touchstart', (e) => {
  if (e.touches.length === 2) {
    pinchDistance = Math.hypot(
      e.touches[0].clientX - e.touches[1].clientX,
      e.touches[0].clientY - e.touches[1].clientY
    );
    pinchZoom = zoom;
  }
}, { passive: true });

gameWrap.addEventListener('touchmove', (e) => {
  if (e.touches.length === 2) {
    e.preventDefault();
    const d = Math.hypot(
      e.touches[0].clientX - e.touches[1].clientX,
      e.touches[0].clientY - e.touches[1].clientY
    );
    if (pinchDistance > 0) zoom = Math.max(1, Math.min(2.15, (pinchZoom * d) / pinchDistance));
  }
}, { passive: false });

gameWrap.addEventListener('touchend', (e) => {
  if (e.touches.length < 2) pinchDistance = 0;
}, { passive: true });
gameWrap.addEventListener('touchcancel', () => {
  pinchDistance = 0;
}, { passive: true });

function setupAim() {
  const zone = $('aim-zone');
  const base = $('aim-base');
  const stick = $('aim-stick');
  let pid = null;

  const move = (e) => {
    const r = base.getBoundingClientRect();
    const dx = e.clientX - (r.left + r.width / 2);
    const dy = e.clientY - (r.top + r.height / 2);
    const d = Math.hypot(dx, dy);
    const m = Math.max(18, r.width * 0.34);
    const k = d > m ? m / d : 1;
    stick.style.transform = `translate(${dx * k}px, ${dy * k}px)`;
    if (d > 4) {
      aim.x = dx / d;
      aim.y = dy / d;
      player.facing = aim.x >= 0 ? 1 : -1;
    }
  };

  zone.addEventListener('pointerdown', (e) => {
    e.preventDefault();
    if (pid !== null) return;
    pid = e.pointerId;
    zone.setPointerCapture(pid);
    aim.active = true;
    move(e);
  });

  zone.addEventListener('pointermove', (e) => {
    if (e.pointerId === pid) move(e);
  });

  const end = (e) => {
    if (e.pointerId !== pid) return;
    pid = null;
    aim.active = false;
    stick.style.transform = 'translate(0, 0)';
  };
  zone.addEventListener('pointerup', end);
  zone.addEventListener('pointercancel', end);
  zone.addEventListener('lostpointercapture', () => {
    pid = null;
    aim.active = false;
    stick.style.transform = 'translate(0, 0)';
  });
}

const FIXED_GROUND_OFFSET_Y = -112;

function getDepthOffsetY(z = depthZ) {
  const topLift = FIXED_GROUND_OFFSET_Y;
  const bottomDrop = 26;
  return topLift + (bottomDrop - topLift) * z;
}

function getSupportSurfaceY() {
  if (player.grounded && player.groundedPlatform) {
    return player.groundedPlatform.y + (player.groundedPlatform.kind === 'ground' ? getDepthOffsetY() : 0);
  }
  let surfaceY = 460 + getDepthOffsetY();
  for (const p of level.platforms) {
    if (p.kind === 'ground') continue;
    const dMin = p.depthMin ?? 0.35;
    const dMax = p.depthMax ?? 0.92;
    if (depthZ >= dMin && depthZ <= dMax && player.x >= p.x - 6 && player.x <= p.x + p.w + 6 && p.y >= player.y - 6) {
      surfaceY = Math.min(surfaceY, p.y);
    }
  }
  return surfaceY;
}

function updateDepthScale(dt) {
  const d = CONFIG.depth;
  const depthInput = input.getDepthInput();
  if (Math.abs(depthInput) > 0.05) {
    depthZ = Math.max(0, Math.min(1, depthZ + depthInput * d.moveSpeed * dt));
  }
  const target = d.minScale + (d.maxScale - d.minScale) * depthZ;
  const alpha = 1 - Math.exp(-d.smoothSpeed * dt);
  depthScale += (target - depthScale) * alpha;
}

function placeBlock(targetX = null, targetY = null) {
  if (items[selected].id !== 'block' || state !== 'playing') return;
  const tx = targetX ?? player.x + player.facing * 48;
  const ty = targetY ?? player.y - 24;
  const cx = Math.floor(tx / 48) * 48;
  const cy = Math.floor(ty / 48) * 48;
  const b = { x: cx, y: cy, w: 48, h: 48, kind: 'placed', hp: 3, maxHp: 3 };
  const centerX = b.x + 24;
  const centerY = b.y + 24;
  const worldW = level.width ?? 3100;
  if (b.x < 0 || b.x + b.w > worldW || b.y < 0 || b.y + b.h > CONFIG.viewHeight + 480) return;
  const insideTerrain = level.platforms.some((p) => p.kind !== 'placed' && overlaps(p, b));
  if (insideTerrain) return;
  const reach = Math.hypot(centerX - player.x, centerY - (player.y - player.height * 0.45));
  if (reach > 132) return;
  if (blocks.some((v) => overlaps(v, b)) || overlaps(player.bounds, b)) return;
  blocks.push(b);
  level.platforms.push(b);
  player.facing = centerX >= player.x ? 1 : -1;
  player.blockPlaceTimer = 0.24;
}

function damageBlock(block, amount) {
  block.hp = Math.max(0, (block.hp ?? 3) - amount);
  particles.burst(block.x + 24, block.y + 24, block.hp === 0 ? '#d8dce2' : '#aeb7c2', block.hp === 0 ? 14 : 5);
  if (block.hp <= 0) {
    blocks = blocks.filter((v) => v !== block);
    level.platforms = level.platforms.filter((v) => v !== block);
    score += 10;
  }
}

function update(dt) {
  if (state === 'loading') {
    loadingProgress = Math.min(100, loadingProgress + dt * 58);
    const fill = $('loading-bar-fill');
    const status = $('loading-status');
    if (fill) fill.style.width = `${Math.round(loadingProgress)}%`;
    if (status) {
      if (loadingProgress < 45) status.textContent = 'Memuat palet & tata letak dunia...';
      else if (loadingProgress < 85) status.textContent = 'Menyiapkan NPC & efek atmosfer...';
      else status.textContent = 'Memulai cutscene pembuka...';
    }
    if (loadingProgress >= 100) {
      const ls = $('loading-screen');
      if (ls) ls.classList.add('fade-out');
      resetGame();
      introCutscene.start(player);
      state = 'cutscene';
      setTimeout(() => {
        if (ls) ls.style.display = 'none';
      }, 680);
    }
    return;
  }

  if (state === 'cutscene') {
    time += dt;
    updateDepthScale(dt);
    const cs = introCutscene.update(dt, player, FIXED_GROUND_OFFSET_Y);
    cameraX = Math.max(0, Math.min(level.width - CONFIG.viewWidth, cs.cameraX));
    cameraY = cs.cameraY;
    particles.update(dt);
    if (cs.controlsUnlocked) {
      state = 'playing';
      gameWrap.classList.remove('controls-locked');
    }
    return;
  }

  if (state !== 'playing') return;
  if (inventoryOpen) dt *= 0.16;
  time += dt;
  screenShake = Math.max(0, screenShake - dt);
  updateDepthScale(dt);
  const playerOnWoodForFx = player.grounded && player.groundedPlatform?.kind === 'wood';
  const visualOffsetY = playerOnWoodForFx ? 0 : getDepthOffsetY(depthZ);
  player.update(dt, input, level, sound, particles, aim, depthZ, visualOffsetY);

  if (player.slamImpact) {
    player.slamImpact = false;
    screenShake = 0.32;
    for (const e of enemies) {
      if (e.alive && Math.abs(e.x - player.x) < 190 && Math.abs(e.y - player.y) < 100) {
        e.damage(1, e.x >= player.x ? 1 : -1, particles);
        e.x += (e.x >= player.x ? 1 : -1) * 95;
      }
    }
  }

  for (const b of blocks) {
    const pb = player.bounds;
    if (!overlaps(pb, b)) continue;
    const prevX = pb.x - player.vx * dt;
    if (player.vx > 0 && prevX + pb.w <= b.x + 8) {
      player.x = b.x - player.width / 2;
      player.vx = 0;
    } else if (player.vx < 0 && prevX >= b.x + b.w - 8) {
      player.x = b.x + b.w + player.width / 2;
      player.vx = 0;
    }
  }

  for (const cp of level.checkpoints) {
    if (!cp.activated && Math.abs(player.x - cp.x) < 42 && Math.abs(player.y - cp.y) < 80) {
      cp.activated = true;
      level.spawn = { x: cp.x, y: cp.y - 4 };
      score += 100;
      particles.burst(cp.x, cp.y - 50, '#57b884', 12);
    }
  }

  for (const c of level.coins) {
    if (!c.collected && Math.hypot(player.x - c.x, player.y - player.height * 0.5 - c.y) < 34) {
      c.collected = true;
      coins++;
      score += 50;
      sound.coin();
      particles.burst(c.x, c.y, '#e7b56a', 8);
    }
  }

  const pb = player.bounds;
  const punch = player.getPunchHitbox();
  if (punch) {
    for (const block of [...blocks]) {
      const idxKey = 'block-' + blocks.indexOf(block);
      if (overlaps(punch, block) && !player.punchHitIds.has(idxKey)) {
        player.punchHitIds.add(idxKey);
        damageBlock(block, 1);
      }
    }
  }

  for (const e of enemies) {
    e.update(dt, blocks, player, depthZ);
    if (!e.alive) continue;
    const sameDepth = Math.abs(e.depthZ - depthZ) < 0.28;
    if (punch && sameDepth && overlaps(punch, e.bounds) && !player.punchHitIds.has(e.id)) {
      player.punchHitIds.add(e.id);
      e.damage(1, player.facing, particles);
      score += e.alive ? 25 : 150;
      sound.hitEnemy();
    }
    if (sameDepth && overlaps(pb, e.bounds)) player.takeDamage(1, e.x, sound);
  }

  fireClock -= dt;
  if (aim.active && items[selected].id === 'gun' && fireClock <= 0) {
    bullets.push({
      x: player.x + player.facing * 28,
      y: player.y - player.height * 0.58,
      vx: aim.x * 680,
      vy: aim.y * 680,
      life: 1.4,
    });
    player.shootRecoil = 0.18;
    fireClock = 0.16;
  }

  for (const b of bullets) {
    b.x += b.vx * dt;
    b.y += b.vy * dt;
    b.life -= dt;
    const box = { x: b.x - 5, y: b.y - 5, w: 10, h: 10 };
    const hitBlock = blocks.find((w) => overlaps(box, w));
    if (hitBlock) {
      damageBlock(hitBlock, 1);
      b.life = 0;
      continue;
    }
    for (const e of enemies) {
      if (e.alive && overlaps(box, e.bounds)) {
        e.damage(1, Math.sign(b.vx) || 1, particles);
        score += e.alive ? 10 : 60;
        b.life = 0;
        break;
      }
    }
  }
  bullets = bullets.filter((b) => b.life > 0 && b.x > 0 && b.x < level.width && b.y > -100 && b.y < CONFIG.viewHeight + 200);

  if (player.y > CONFIG.viewHeight + 130) {
    player.hp--;
    sound.hurt();
    if (player.hp <= 0) {
      state = 'gameover';
      showOverlay('KALAH', 'Kamu jatuh atau kehabisan HP.', 'MAIN LAGI');
    } else {
      player.x = level.spawn.x;
      player.y = level.spawn.y;
      player.vx = player.vy = 0;
      player.invulnTimer = 1.2;
    }
  }

  if (player.hp <= 0 && state === 'playing') {
    state = 'gameover';
    showOverlay('GAME OVER', 'HP habis!', 'MAIN LAGI');
  }

  const g = level.goal;
  if (player.x > g.x && player.x < g.x + g.width && Math.abs(player.y - (g.y + g.height)) < 120) {
    state = 'win';
    score += 300;
    sound.win();
    showOverlay('MENANG!', `Skor akhir: ${score} | Koin: ${coins}`, 'MAIN LAGI');
  }

  particles.update(dt);
  cameraX = Math.max(0, Math.min(level.width - CONFIG.viewWidth, player.x - CONFIG.viewWidth / 2));
  cameraY = Math.max(0, Math.min(120, player.y - CONFIG.viewHeight / 2));
  syncHud();
}

function render() {
  const ctx = renderer.ctx;
  const w = CONFIG.viewWidth;
  const h = CONFIG.viewHeight;
  renderer.drawBackground(cameraX, time);

  ctx.save();
  ctx.translate(w / 2, h / 2);
  if (screenShake > 0) {
    ctx.translate((Math.random() - 0.5) * screenShake * 34, (Math.random() - 0.5) * screenShake * 24);
  }
  ctx.scale(zoom, zoom);
  ctx.translate(-w / 2, -h / 2);
  ctx.translate(-cameraX, -cameraY);

  const depthOffsetY = getDepthOffsetY(depthZ);
  // Tanah menetap di ujung ArrowUp (-112px), tidak mengikuti analog player
  const groundOffsetY = FIXED_GROUND_OFFSET_Y;

  // Lapisan pengaman sudut bawah tanah agar tidak ada celah
  ctx.fillStyle = '#9a6549';
  ctx.fillRect(cameraX - 400, 460 + groundOffsetY, level.width + 800, 3200);

  const woodInFront = depthZ < 0.5;

  // 1. Gambar tanah, balok, koin, checkpoint, goal
  renderer.drawWorld(level, 0, time, groundOffsetY, depthZ, 'ground_only');

  // 2. Jika player berada di arrowDown (depthZ >= 0.5), wood digambar di belakang player
  if (!woodInFront) {
    renderer.drawWorld(level, 0, time, groundOffsetY, depthZ, 'wood_only');
  }

  // 3. Gambar musuh dengan depth scaling dan bayangan masing-masing
  for (const e of enemies) {
    if (!e.alive) continue;
    const eOffsetY = getDepthOffsetY(e.depthZ);
    renderer.drawShadow(e.x, e.y + eOffsetY, e.depthScale, 1, CONFIG.depth);
    ctx.save();
    ctx.translate(e.x, e.y + eOffsetY);
    ctx.scale(e.depthScale, e.depthScale);
    ctx.translate(-e.x, -e.y);
    e.draw(ctx, 0);
    ctx.restore();
  }

  // 4. Bayangan & Player: selalu gunakan depthOffsetY saat berpijak di tanah maupun saat melompat dari tanah
  //    agar lompatan dimulai tepat di posisi pijak (tidak melompat dari arrowDown)
  const playerOnWood = player.grounded && player.groundedPlatform?.kind === 'wood';
  const playerGroundLift = playerOnWood ? 0 : depthOffsetY;
  const surfaceY = playerOnWood ? player.groundedPlatform.y : (460 + depthOffsetY);
  const heightGap = Math.max(0, surfaceY - (player.y + playerGroundLift));
  const gapRatio = 1 - heightGap / 260;
  renderer.drawShadow(player.x, surfaceY, depthScale, gapRatio, CONFIG.depth);

  ctx.save();
  ctx.translate(player.x, player.y + playerGroundLift);
  ctx.scale(depthScale, depthScale);
  ctx.translate(-player.x, -player.y);
  player.weaponVisible = items[selected].id === 'gun';
  player.draw(ctx, 0);

  // Indikator charge saat menahan tombol Dash
  if (player.dashCharging && player.dashChargeTime > 0.05) {
    const pct = Math.min(1, player.dashChargeTime / player.dashMaxCharge);
    const barW = 40;
    const barH = 6;
    const bx = player.x - barW / 2;
    const by = player.y - player.height - 18;
    ctx.fillStyle = 'rgba(20, 14, 28, 0.78)';
    ctx.fillRect(bx - 1, by - 1, barW + 2, barH + 2);
    ctx.fillStyle = pct >= 0.85 ? '#ffdf6b' : '#7ae7ff';
    ctx.fillRect(bx, by, barW * pct, barH);
  }
  ctx.restore();

  // 5. Jika player berada di arrowUp (depthZ < 0.5), wood digambar di depan (menutupi) player
  if (woodInFront) {
    renderer.drawWorld(level, 0, time, groundOffsetY, depthZ, 'wood_only');
  }

  if (state === 'cutscene') {
    introCutscene.drawWorldOverlay(ctx, player, groundOffsetY);
  }

  particles.draw(ctx, 0);
  for (const b of bullets) {
    ctx.fillStyle = '#ffe18a';
    ctx.beginPath();
    ctx.arc(b.x, b.y, 5, 0, Math.PI * 2);
    ctx.fill();
  }
  ctx.restore();

  if (state === 'cutscene') {
    introCutscene.drawLetterbox(ctx);
  }
}

function loop(now) {
  const dt = Math.min(0.033, (now - lastTs) / 1000);
  lastTs = now;
  update(dt);
  render();
  requestAnimationFrame(loop);
}

btnStart.onclick = () => {
  sound.ensureContext();
  resetGame();
  introCutscene.start(player);
  gameWrap.classList.add('controls-locked');
  state = 'cutscene';
  overlay.classList.remove('visible');
};
btnRestart.onclick = () => {
  resetGame();
  state = 'playing';
  overlay.classList.remove('visible');
};
btnAudio.onclick = () => {
  const on = sound.toggle();
  btnAudio.textContent = `SFX: ${on ? 'ON' : 'OFF'}`;
};
window.addEventListener('keydown', (e) => {
  if (e.code === 'KeyB') placeBlock();
});
canvas.addEventListener('pointerdown', (e) => {
  if (e.target !== canvas || aim.active) return;
  if (items[selected].id !== 'block' || state !== 'playing') return;
  e.preventDefault();
  const rect = canvas.getBoundingClientRect();
  const sx = ((e.clientX - rect.left) * CONFIG.viewWidth) / rect.width;
  const sy = ((e.clientY - rect.top) * CONFIG.viewHeight) / rect.height;
  const wx = (sx - CONFIG.viewWidth / 2) / zoom + CONFIG.viewWidth / 2 + cameraX;
  const wy = (sy - CONFIG.viewHeight / 2) / zoom + CONFIG.viewHeight / 2 + cameraY;
  placeBlock(wx, wy);
});

setupAim();
renderSlots();
resetGame();
requestAnimationFrame(loop);
