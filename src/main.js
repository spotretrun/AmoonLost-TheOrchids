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
const items=[{id:'gun',icon:'🔫',name:'Blaster'},{id:'block',icon:'🧱',name:'Balok ∞'},{id:'hand',icon:'✊',name:'Tangan kosong'},...Array.from({length:37},()=>({id:'empty',icon:'',name:'Kosong'}))];
let selected=0, inventoryOpen=false, state='menu', level, player, enemies=[], coins=0, score=0, cameraX=0,time=0,lastTs=performance.now();
let bullets=[],blocks=[],zoom=1,aim={x:1,y:0,active:false},fireClock=0,cameraY=0,screenShake=0;

function resetGame(){level=structuredClone(LEVEL_DATA);player=new Player(level.spawn.x,level.spawn.y);enemies=level.enemies.map((e,i)=>new Enemy(e,i));particles.items=[];coins=0;score=0;cameraX=0;cameraY=0;bullets=[];blocks=[];fireClock=0;screenShake=0;syncHud();}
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
// Pinch gesture zoom: keep the character locked to the camera center.
let pinchDistance=0, pinchZoom=1;
const gameWrap=$('game-wrap');
gameWrap.addEventListener('touchstart',e=>{
 if(e.touches.length===2){pinchDistance=Math.hypot(e.touches[0].clientX-e.touches[1].clientX,e.touches[0].clientY-e.touches[1].clientY);pinchZoom=zoom;}
},{passive:true});
gameWrap.addEventListener('touchmove',e=>{
 if(e.touches.length===2){
  e.preventDefault();
  const d=Math.hypot(e.touches[0].clientX-e.touches[1].clientX,e.touches[0].clientY-e.touches[1].clientY);
  if(pinchDistance>0) zoom=Math.max(1,Math.min(2.15,pinchZoom*d/pinchDistance));
 }
},{passive:false});
gameWrap.addEventListener('touchend',e=>{if(e.touches.length<2)pinchDistance=0;},{passive:true});
gameWrap.addEventListener('touchcancel',()=>{pinchDistance=0;},{passive:true});
function setupAim(){
 const zone=$('aim-zone'),base=$('aim-base'),stick=$('aim-stick');let pid=null;
 const move=(e)=>{const r=base.getBoundingClientRect(),dx=e.clientX-(r.left+r.width/2),dy=e.clientY-(r.top+r.height/2),d=Math.hypot(dx,dy),m=27,k=d>m?m/d:1;const x=dx*k,y=dy*k;stick.style.transform=`translate(${x}px,${y}px)`;if(d>4){aim.x=dx/d;aim.y=dy/d;player.facing=aim.x>=0?1:-1;}};
 zone.addEventListener('pointerdown',e=>{e.preventDefault();pid=e.pointerId;zone.setPointerCapture(pid);aim.active=true;move(e);});
 zone.addEventListener('pointermove',e=>{if(e.pointerId===pid)move(e);});
 const end=e=>{if(e.pointerId!==pid)return;pid=null;aim.active=false;stick.style.transform='translate(0,0)';};
 zone.addEventListener('pointerup',end);zone.addEventListener('pointercancel',end);
}
function placeBlock(targetX=null,targetY=null){
 if(items[selected].id!=='block'||state!=='playing')return;
 const tx=targetX??(player.x+player.facing*48);
 const ty=targetY??(player.y-24);
 const cx=Math.floor(tx/48)*48, cy=Math.floor(ty/48)*48;
 const b={x:cx,y:cy,w:48,h:48,kind:'placed',hp:3,maxHp:3};
 const centerX=b.x+24,centerY=b.y+24;
 // Blocks may be placed in open air anywhere within the level bounds.
 // They must NOT overlap the solid body of existing terrain/platforms.
 const worldW = level.width ?? CONFIG.worldWidth ?? 3100;
 if (b.x < 0 || b.x + b.w > worldW || b.y < 0 || b.y + b.h > CONFIG.viewHeight + 480) return;
 const insideTerrain = level.platforms.some(p =>
   p.kind !== 'placed' && overlaps(p,b)
 );
 if (insideTerrain) return;
 // Reach is limited to roughly 2.5 blocks from the player's body.
 const reach=Math.hypot(centerX-player.x,centerY-(player.y-player.height*.45));
 if(reach>132)return;
 // Prevent overlap with another block or the player.
 if(blocks.some(v=>overlaps(v,b))||overlaps(player.bounds,b))return;
 blocks.push(b);level.platforms.push(b);
 player.facing=centerX>=player.x?1:-1;
 player.blockPlaceTimer=.24;
}

function damageBlock(block,amount){
 block.hp=Math.max(0,(block.hp??3)-amount);
 particles.burst(block.x+24,block.y+24,block.hp===0?'#d8dce2':'#aeb7c2',block.hp===0?14:5);
 if(block.hp<=0){
  blocks=blocks.filter(v=>v!==block);
  level.platforms=level.platforms.filter(v=>v!==block);
  score+=10;
 }
}
function update(dt){
 if(state!=='playing')return;
 // Inventory keeps the world running in slow motion rather than pausing it.
 if(inventoryOpen) dt *= 0.16;
 time+=dt;screenShake=Math.max(0,screenShake-dt);
 player.update(dt,input,level,sound,particles,aim);
 if(player.slamImpact){player.slamImpact=false;screenShake=.32;for(const e of enemies){if(e.alive&&Math.abs(e.x-player.x)<190&&Math.abs(e.y-player.y)<100){e.damage(1,e.x>=player.x?1:-1,particles);e.x+=(e.x>=player.x?1:-1)*95;}}}
 // Solid side collision against player-built blocks; vertical landing remains handled below.
 const solids=blocks;
 for(const b of solids){
   const pb=player.bounds;
   if(!overlaps(pb,b))continue;
   const prevX=pb.x-player.vx*dt;
   if(player.vx>0 && prevX+pb.w<=b.x+8){player.x=b.x-player.width/2;player.vx=0;}
   else if(player.vx<0 && prevX>=b.x+b.w-8){player.x=b.x+b.w+player.width/2;player.vx=0;}
 }
 for(const cp of level.checkpoints){if(!cp.activated&&Math.abs(player.x-cp.x)<42&&Math.abs(player.y-cp.y)<80){cp.activated=true;level.spawn={x:cp.x,y:cp.y-4};score+=100;particles.burst(cp.x,cp.y-50,'#57b884',12);}}
 for(const c of level.coins){if(!c.collected&&Math.hypot(player.x-c.x,(player.y-player.height*.5)-c.y)<34){c.collected=true;coins++;score+=50;sound.coin();particles.burst(c.x,c.y,'#e7b56a',8);}}
 const pb=player.bounds,punch=player.getPunchHitbox();
 if(punch){
  for(const block of [...blocks]){
   if(overlaps(punch,block)&&!player.punchHitIds.has('block-'+blocks.indexOf(block))){
    player.punchHitIds.add('block-'+blocks.indexOf(block));damageBlock(block,1);
   }
  }
 }
 for(const e of enemies){e.update(dt,blocks,player);if(!e.alive)continue;if(punch&&overlaps(punch,e.bounds)&&!player.punchHitIds.has(e.id)){player.punchHitIds.add(e.id);e.damage(1,player.facing,particles);score+=e.alive?25:150;sound.hitEnemy();}if(overlaps(pb,e.bounds))player.takeDamage(1,e.x,sound);}
 // Aim stick continuously emits abstract game projectiles while held.
 fireClock-=dt;
 if(aim.active&&items[selected].id==='gun'&&fireClock<=0){bullets.push({x:player.x+player.facing*28,y:player.y-player.height*.58,vx:aim.x*680,vy:aim.y*680,life:1.4});player.shootRecoil=.18;fireClock=.16;}
 for(const b of bullets){b.x+=b.vx*dt;b.y+=b.vy*dt;b.life-=dt;const box={x:b.x-5,y:b.y-5,w:10,h:10};const hitBlock=blocks.find(w=>overlaps(box,w));
 if(hitBlock){damageBlock(hitBlock,1);b.life=0;continue;}for(const e of enemies){if(e.alive&&overlaps(box,e.bounds)){e.damage(1,Math.sign(b.vx)||1,particles);score+=e.alive?10:60;b.life=0;break;}}}
 bullets=bullets.filter(b=>b.life>0&&b.x>0&&b.x<level.width&&b.y>-100&&b.y<CONFIG.viewHeight+200);
 if(player.y>CONFIG.viewHeight+130){player.hp--;sound.hurt();if(player.hp<=0){state='gameover';showOverlay('KALAH','Kamu jatuh atau kehabisan HP.','MAIN LAGI');}else{player.x=level.spawn.x;player.y=level.spawn.y;player.vx=player.vy=0;player.invulnTimer=1.2;}}
 if(player.hp<=0&&state==='playing'){state='gameover';showOverlay('GAME OVER','HP habis!','MAIN LAGI');}
 const g=level.goal;if(player.x>g.x&&player.x<g.x+g.width&&Math.abs(player.y-(g.y+g.height))<120){state='win';score+=300;sound.win();showOverlay('MENANG!',`Skor akhir: ${score} | Koin: ${coins}`,'MAIN LAGI');}
 particles.update(dt);
 // Camera stays centered on player, clamped at level edges.
 cameraX=Math.max(0,Math.min(level.width-CONFIG.viewWidth,player.x-CONFIG.viewWidth/2));cameraY=Math.max(0,Math.min(120,player.y-CONFIG.viewHeight/2));
 syncHud();
}
function render(){
 const ctx=renderer.ctx,w=CONFIG.viewWidth,h=CONFIG.viewHeight;
 // Background remains screen-fixed; world and player move together under the zoom camera.
 renderer.drawBackground(cameraX,time);
 ctx.save();
 ctx.translate(w/2,h/2);if(screenShake>0)ctx.translate((Math.random()-.5)*screenShake*34,(Math.random()-.5)*screenShake*24);ctx.scale(zoom,zoom);ctx.translate(-w/2,-h/2);
 ctx.translate(-cameraX,-cameraY);
 renderer.drawWorld(level,0,time);
 for(const e of enemies)e.draw(ctx,0);
 player.weaponVisible=items[selected].id==='gun';
 player.draw(ctx,0);
 // Player nameplate follows the character in world coordinates.
 ctx.save();
 ctx.font='bold 15px system-ui, sans-serif';
 ctx.textAlign='center';ctx.textBaseline='middle';
 ctx.lineWidth=4;ctx.strokeStyle='rgba(36,25,43,.9)';
 ctx.fillStyle='#fff3db';
 const nameY=player.y-player.height-23;
 ctx.strokeText('amoon',player.x,nameY);
 ctx.fillText('amoon',player.x,nameY);
 ctx.restore();
 particles.draw(ctx,0);
 for(const b of bullets){ctx.fillStyle='#ffe18a';ctx.beginPath();ctx.arc(b.x,b.y,5,0,Math.PI*2);ctx.fill();}
 ctx.restore();
}
function loop(now){const dt=Math.min(.033,(now-lastTs)/1000);lastTs=now;update(dt);render();requestAnimationFrame(loop);}
btnStart.onclick=()=>{sound.ensureContext();resetGame();state='playing';overlay.classList.remove('visible');};
btnRestart.onclick=()=>{resetGame();state='playing';overlay.classList.remove('visible');};
btnAudio.onclick=()=>{const on=sound.toggle();btnAudio.textContent=`SFX: ${on?'ON':'OFF'}`;};
window.addEventListener('keydown',e=>{if(e.code==='KeyB')placeBlock();});
canvas.addEventListener('pointerdown',e=>{
 if(items[selected].id!=='block'||state!=='playing')return;
 e.preventDefault();
 const rect=canvas.getBoundingClientRect();
 const sx=(e.clientX-rect.left)*CONFIG.viewWidth/rect.width;
 const sy=(e.clientY-rect.top)*CONFIG.viewHeight/rect.height;
 const wx=(sx-CONFIG.viewWidth/2)/zoom+CONFIG.viewWidth/2+cameraX;
 const wy=(sy-CONFIG.viewHeight/2)/zoom+CONFIG.viewHeight/2+cameraY;
 placeBlock(wx,wy);
});
setupAim();renderSlots();resetGame();requestAnimationFrame(loop);
