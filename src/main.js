import { CONFIG } from './config.js';
import { SoundEngine } from './audio/soundEngine.js';
import { InputManager } from './input/inputManager.js';
import { LEVEL_DATA } from './world/levelData.js';
import { Player } from './entities/player.js';
import { Enemy } from './entities/enemy.js';
import { ParticleSystem } from './render/particles.js';
import { Renderer } from './render/renderer.js';

const canvas=document.getElementById('game'), renderer=new Renderer(canvas), sound=new SoundEngine();
const input=new InputManager(canvas), particles=new ParticleSystem();
const $=id=>document.getElementById(id);
const overlay=$('overlay'), overlayTitle=$('overlay-title'), overlaySub=$('overlay-sub');
const btnStart=$('btn-start'), btnRestart=$('btn-restart'), btnAudio=$('btn-audio');
const hpVal=$('hp-val'), coinVal=$('coin-val'), scoreVal=$('score-val');
const invPanel=$('inventory-panel'), invGrid=$('inventory-grid'), hotbar=$('hotbar-slots');
const items=[{id:'gun',icon:'🔫',name:'Blaster'},{id:'block',icon:'🧱',name:'Balok ∞'},...Array.from({length:38},()=>({id:'empty',icon:'',name:'Kosong'}))];
let selected=0, inventoryOpen=false, state='menu', level, player, enemies=[], coins=0, score=0, cameraX=0,time=0,lastTs=performance.now();
let bullets=[],blocks=[],zoom=1,aim={x:1,y:0,active:false},fireClock=0;

function resetGame(){level=structuredClone(LEVEL_DATA);player=new Player(level.spawn.x,level.spawn.y);enemies=level.enemies.map((e,i)=>new Enemy(e,i));particles.items=[];coins=0;score=0;cameraX=0;bullets=[];blocks=[];fireClock=0;syncHud();}
function syncHud(){hpVal.textContent=`${player.hp}/${player.maxHp}`;coinVal.textContent=String(coins);scoreVal.textContent=String(score);}
function overlaps(a,b){return a.x<b.x+b.w&&a.x+a.w>b.x&&a.y<b.y+b.h&&a.y+a.h>b.y;}
function showOverlay(t,s,b){overlayTitle.textContent=t;overlaySub.textContent=s;btnStart.textContent=b;overlay.classList.add('visible');}
function renderSlots(){
 hotbar.innerHTML='';
 for(let i=0;i<8;i++){const it=items[i];const b=document.createElement('button');b.className='hot-slot'+(selected===i?' selected':'');b.innerHTML=`<b>${it.icon||'·'}</b><span>${it.name}</span>`;b.onclick=()=>{selected=i;renderSlots();};hotbar.appendChild(b);}
 invGrid.innerHTML='';
 for(let i=8;i<40;i++){const it=items[i];const b=document.createElement('button');b.className='inv-slot';b.innerHTML=`<b>${it.icon||'·'}</b><span>${it.name}</span>`;b.onclick=()=>{if(it.id!=='empty'){items[selected]=it;items[i]={id:'empty',icon:'',name:'Kosong'};renderSlots();renderInventory();}};invGrid.appendChild(b);}
}
function renderInventory(){invGrid.innerHTML='';for(let i=8;i<40;i++){const it=items[i],b=document.createElement('button');b.className='inv-slot';b.innerHTML=`<b>${it.icon||'·'}</b><span>${it.name}</span>`;b.onclick=()=>{if(it.id!=='empty'){items[selected]=it;items[i]={id:'empty',icon:'',name:'Kosong'};renderSlots();renderInventory();}};invGrid.appendChild(b);}}
function setInventory(open){inventoryOpen=open;invPanel.classList.toggle('open',open);invPanel.setAttribute('aria-hidden',String(!open));if(open){renderInventory();}lastTs=performance.now();}
$('bag-button').addEventListener('click',()=>setInventory(!inventoryOpen));
$('inventory-close').addEventListener('click',()=>setInventory(false));
$('zoom-in').onclick=()=>{zoom=Math.min(1.8,+(zoom+.1).toFixed(2));$('zoom-reset').textContent=Math.round(zoom*100)+'%';};
$('zoom-out').onclick=()=>{zoom=Math.max(.65,+(zoom-.1).toFixed(2));$('zoom-reset').textContent=Math.round(zoom*100)+'%';};
$('zoom-reset').onclick=()=>{zoom=1;$('zoom-reset').textContent='100%';};
function setupAim(){
 const zone=$('aim-zone'),base=$('aim-base'),stick=$('aim-stick');let pid=null;
 const move=(e)=>{const r=base.getBoundingClientRect(),dx=e.clientX-(r.left+r.width/2),dy=e.clientY-(r.top+r.height/2),d=Math.hypot(dx,dy),m=27,k=d>m?m/d:1;const x=dx*k,y=dy*k;stick.style.transform=`translate(${x}px,${y}px)`;if(d>4){aim.x=dx/d;aim.y=dy/d;player.facing=aim.x>=0?1:-1;}};
 zone.addEventListener('pointerdown',e=>{e.preventDefault();pid=e.pointerId;zone.setPointerCapture(pid);aim.active=true;move(e);});
 zone.addEventListener('pointermove',e=>{if(e.pointerId===pid)move(e);});
 const end=e=>{if(e.pointerId!==pid)return;pid=null;aim.active=false;stick.style.transform='translate(0,0)';};
 zone.addEventListener('pointerup',end);zone.addEventListener('pointercancel',end);
}
function placeBlock(){
 if(items[selected].id!=='block')return;
 const wx=Math.round((player.x+player.facing*100)/48)*48, wy=Math.round((player.y-30)/48)*48;
 const b={x:wx-24,y:wy-24,w:48,h:48,kind:'placed'};
 if(!blocks.some(v=>overlaps(v,b))&&!overlaps(player.bounds,b)){blocks.push(b);level.platforms.push(b);}
}
function update(dt){
 time+=dt;if(state!=='playing'||inventoryOpen)return;
 player.update(dt,input,level,sound,particles);
 for(const cp of level.checkpoints){if(!cp.activated&&Math.abs(player.x-cp.x)<42&&Math.abs(player.y-cp.y)<80){cp.activated=true;level.spawn={x:cp.x,y:cp.y-4};score+=100;particles.burst(cp.x,cp.y-50,'#57b884',12);}}
 for(const c of level.coins){if(!c.collected&&Math.hypot(player.x-c.x,(player.y-player.height*.5)-c.y)<34){c.collected=true;coins++;score+=50;sound.coin();particles.burst(c.x,c.y,'#e7b56a',8);}}
 const pb=player.bounds,punch=player.getPunchHitbox();
 for(const e of enemies){e.update(dt);if(!e.alive)continue;if(punch&&overlaps(punch,e.bounds)&&!player.punchHitIds.has(e.id)){player.punchHitIds.add(e.id);e.damage(1,player.facing,particles);score+=e.alive?25:150;sound.hitEnemy();}if(overlaps(pb,e.bounds))player.takeDamage(1,e.x,sound);}
 // Aim stick continuously emits abstract game projectiles while held.
 fireClock-=dt;
 if(aim.active&&items[selected].id==='gun'&&fireClock<=0){bullets.push({x:player.x+player.facing*22,y:player.y-player.height*.55,vx:aim.x*680,vy:aim.y*680,life:1.4});fireClock=.16;}
 for(const b of bullets){b.x+=b.vx*dt;b.y+=b.vy*dt;b.life-=dt;const box={x:b.x-5,y:b.y-5,w:10,h:10};if(blocks.some(w=>overlaps(box,w))){b.life=0;continue;}for(const e of enemies){if(e.alive&&overlaps(box,e.bounds)){e.damage(1,Math.sign(b.vx)||1,particles);score+=e.alive?10:60;b.life=0;break;}}}
 bullets=bullets.filter(b=>b.life>0&&b.x>0&&b.x<level.width&&b.y>-100&&b.y<CONFIG.viewHeight+200);
 if(player.y>CONFIG.viewHeight+130){player.hp--;sound.hurt();if(player.hp<=0){state='gameover';showOverlay('KALAH','Kamu jatuh atau kehabisan HP.','MAIN LAGI');}else{player.x=level.spawn.x;player.y=level.spawn.y;player.vx=player.vy=0;player.invulnTimer=1.2;}}
 if(player.hp<=0&&state==='playing'){state='gameover';showOverlay('GAME OVER','HP habis!','MAIN LAGI');}
 const g=level.goal;if(player.x>g.x&&player.x<g.x+g.width&&Math.abs(player.y-(g.y+g.height))<120){state='win';score+=300;sound.win();showOverlay('MENANG!',`Skor akhir: ${score} | Koin: ${coins}`,'MAIN LAGI');}
 particles.update(dt);
 // Camera stays centered on player, clamped at level edges.
 cameraX=Math.max(0,Math.min(level.width-CONFIG.viewWidth,player.x-CONFIG.viewWidth/2));
 syncHud();
}
function render(){
 const ctx=renderer.ctx,w=CONFIG.viewWidth,h=CONFIG.viewHeight;
 ctx.save();ctx.translate(w/2,h/2);ctx.scale(zoom,zoom);ctx.translate(-w/2,-h/2);
 renderer.drawBackground(cameraX,time);renderer.drawWorld(level,cameraX,time);
 for(const e of enemies)e.draw(ctx,cameraX);
 player.draw(ctx,cameraX);particles.draw(ctx,cameraX);
 for(const b of bullets){ctx.fillStyle='#ffe18a';ctx.beginPath();ctx.arc(b.x-cameraX,b.y,5,0,Math.PI*2);ctx.fill();}
 ctx.restore();
}
function loop(now){const dt=Math.min(.033,(now-lastTs)/1000);lastTs=now;update(dt);render();requestAnimationFrame(loop);}
btnStart.onclick=()=>{sound.ensureContext();resetGame();state='playing';overlay.classList.remove('visible');};
btnRestart.onclick=()=>{resetGame();state='playing';overlay.classList.remove('visible');};
btnAudio.onclick=()=>{const on=sound.toggle();btnAudio.textContent=`SFX: ${on?'ON':'OFF'}`;};
window.addEventListener('keydown',e=>{if(e.code==='KeyB')placeBlock();});
canvas.addEventListener('pointerdown',e=>{if(items[selected].id==='block'&&state==='playing'&&!inventoryOpen){const rect=canvas.getBoundingClientRect(),sx=(e.clientX-rect.left)*CONFIG.viewWidth/rect.width,sy=(e.clientY-rect.top)*CONFIG.viewHeight/rect.height;const wx=(sx-CONFIG.viewWidth/2)/zoom+CONFIG.viewWidth/2+cameraX,wy=(sy-CONFIG.viewHeight/2)/zoom+CONFIG.viewHeight/2;const b={x:Math.floor(wx/48)*48,y:Math.floor(wy/48)*48,w:48,h:48};if(!blocks.some(v=>overlaps(v,b))){blocks.push(b);level.platforms.push(b);}}});
setupAim();renderSlots();resetGame();requestAnimationFrame(loop);
