import { CONFIG } from './config.js';
import { SoundEngine } from './audio/soundEngine.js';
import { InputManager } from './input/inputManager.js';
import { LEVEL_DATA } from './world/levelData.js';
import { Player } from './entities/player.js';
import { Enemy } from './entities/enemy.js';
import { ParticleSystem } from './render/particles.js';
import { Renderer } from './render/renderer.js';

const canvas = document.getElementById('game');
const renderer = new Renderer(canvas);
const sound = new SoundEngine();
const input = new InputManager(canvas);
const particles = new ParticleSystem();

const overlay = document.getElementById('overlay');
const overlayTitle = document.getElementById('overlay-title');
const overlaySub = document.getElementById('overlay-sub');
const btnStart = document.getElementById('btn-start');
const btnRestart = document.getElementById('btn-restart');
const btnAudio = document.getElementById('btn-audio');

const hpVal = document.getElementById('hp-val');
const coinVal = document.getElementById('coin-val');
const scoreVal = document.getElementById('score-val');

let state = 'menu';
let level;
let player;
let enemies = [];
let coins = 0;
let score = 0;
let cameraX = 0;
let time = 0;
let lastTs = performance.now();

function resetGame() {
  level = structuredClone(LEVEL_DATA);
  player = new Player(level.spawn.x, level.spawn.y);
  enemies = level.enemies.map((e, idx) => new Enemy(e, idx));
  particles.items = [];
  coins = 0;
  score = 0;
  cameraX = 0;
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

function showOverlay(title, sub, buttonText) {
  overlayTitle.textContent = title;
  overlaySub.textContent = sub;
  btnStart.textContent = buttonText;
  overlay.classList.add('visible');
}

function update(dt) {
  time += dt;
  if (state !== 'playing') return;

  player.update(dt, input, level, sound, particles);

  for (const cp of level.checkpoints) {
    if (!cp.activated && Math.abs(player.x - cp.x) < 42 && Math.abs(player.y - cp.y) < 80) {
      cp.activated = true;
      level.spawn = { x: cp.x, y: cp.y - 4 };
      score += 100;
      particles.burst(cp.x, cp.y - 50, '#57b884', 12);
    }
  }

  const pb = player.bounds;
  for (const coin of level.coins) {
    if (coin.collected) continue;
    if (Math.hypot(player.x - coin.x, (player.y - player.height * 0.5) - coin.y) < 34) {
      coin.collected = true;
      coins += 1;
      score += 50;
      sound.coin();
      particles.burst(coin.x, coin.y, '#e7b56a', 8);
    }
  }

  const punchBox = player.getPunchHitbox();
  for (const enemy of enemies) {
    enemy.update(dt);
    if (!enemy.alive) continue;

    if (punchBox && overlaps(punchBox, enemy.bounds) && !player.punchHitIds.has(enemy.id)) {
      player.punchHitIds.add(enemy.id);
      enemy.damage(1, player.facing, particles);
      score += enemy.alive ? 25 : 150;
      sound.hitEnemy();
    }

    if (overlaps(pb, enemy.bounds)) {
      player.takeDamage(1, enemy.x, sound);
    }
  }

  if (player.y > CONFIG.viewHeight + 130) {
    player.hp -= 1;
    sound.hurt();
    if (player.hp <= 0) {
      state = 'gameover';
      showOverlay('KALAH', 'Kamu jatuh atau kehabisan HP. Coba lagi!', 'MAIN LAGI');
    } else {
      player.x = level.spawn.x;
      player.y = level.spawn.y;
      player.vx = 0;
      player.vy = 0;
      player.invulnTimer = 1.2;
    }
  }

  if (player.hp <= 0 && state === 'playing') {
    state = 'gameover';
    showOverlay('GAME OVER', 'HP habis! Latih timing dash dan pukulmu.', 'MAIN LAGI');
  }

  const g = level.goal;
  if (player.x > g.x && player.x < g.x + g.width && Math.abs(player.y - (g.y + g.height)) < 120) {
    state = 'win';
    score += 300;
    sound.win();
    showOverlay('MENANG!', `Skor akhir: ${score} | Koin: ${coins}`, 'MAIN LAGI');
  }

  particles.update(dt);

  const targetCam = player.x - CONFIG.viewWidth * 0.35;
  cameraX += (targetCam - cameraX) * Math.min(1, 8 * dt);
  cameraX = Math.max(0, Math.min(level.width - CONFIG.viewWidth, cameraX));
  syncHud();
}

function render() {
  renderer.drawBackground(cameraX, time);
  renderer.drawWorld(level, cameraX, time);
  for (const enemy of enemies) enemy.draw(renderer.ctx, cameraX);
  player.draw(renderer.ctx, cameraX);
  particles.draw(renderer.ctx, cameraX);
}

function loop(now) {
  const dt = Math.min(0.033, (now - lastTs) / 1000);
  lastTs = now;
  update(dt);
  render();
  requestAnimationFrame(loop);
}

btnStart.addEventListener('click', () => {
  sound.ensureContext();
  resetGame();
  state = 'playing';
  overlay.classList.remove('visible');
});

btnRestart.addEventListener('click', () => {
  resetGame();
  state = 'playing';
  overlay.classList.remove('visible');
});

btnAudio.addEventListener('click', () => {
  const on = sound.toggle();
  btnAudio.textContent = `SFX: ${on ? 'ON' : 'OFF'}`;
});

resetGame();
requestAnimationFrame(loop);
