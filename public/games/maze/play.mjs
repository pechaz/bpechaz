import {createGame,WORLD_BOUNDS,CELL} from './runtime/engine.mjs';
import {createCameraController} from './camera/controller.js';
import {GAME_CONFIG} from './config.mjs';

const G=window.PipGameRuntime, Pip=window.PipMascot;
const $=id=>document.getElementById(id);
const t=(k,v)=>G.t(k,v), fmt=n=>G.fmt(n);
const WALKER={w:68,h:84};
const NO_INSETS={top:0,right:0,bottom:0,left:0};
const baseUrl=new URL('./',location.href).href;
const reducedMotion=()=>matchMedia('(prefers-reduced-motion: reduce)').matches;
const LEVELS=6, SAVE_KEY='pip-games:maze:levels', LAST_KEY='pip-games:maze:last', SOUND_KEY='pip-games:maze:sound';

/* ------------------------------------------------------------------ saved progress (this browser only) */
function loadSave(){try{return JSON.parse(localStorage.getItem(SAVE_KEY))||{}}catch(_){return {}}}
function writeSave(o){try{localStorage.setItem(SAVE_KEY,JSON.stringify(o))}catch(_){}}
const totalScore=save=>Object.values(save).reduce((a,l)=>a+(l.score||0),0);
const scoreFor=r=>Math.max(50,r.gifts*100+r.balloons*30+Math.max(0,Math.round((90-r.seconds)*4))-r.hints*40);

/* ------------------------------------------------------------------ pickup micro-animations */
const fx=[];
const FX_LIFE={gift:1.05,balloon:1.25,flag:1};
const ease=u=>1-Math.pow(1-u,3);
let toastTimer=0;
function bump(el){const el2=el?.closest('.tile,.coin');if(!el2||reducedMotion())return;el2.classList.remove('is-bump');void el2.offsetWidth;el2.classList.add('is-bump')}
function toast(msg){const el=$('toast');el.textContent=msg;el.classList.add('is-on');clearTimeout(toastTimer);toastTimer=setTimeout(()=>el.classList.remove('is-on'),1700)}
function fxGift(e){
 const u=Math.min(1,e.age/FX_LIFE.gift),x=e.x,y=e.y-34,a=Math.max(0,1-u*u);let o=`<g opacity="${a.toFixed(3)}" style="filter:drop-shadow(0 0 8px #67e8f9)">`;
 if(u<.3)o+=`<circle cx="${x}" cy="${y}" r="${(10+ease(u/.3)*34).toFixed(1)}" fill="#e0f7ff" opacity="${(.7*(1-u/.3)).toFixed(3)}"/>`;
 o+=`<g transform="translate(${x} ${y}) rotate(${(u*70).toFixed(1)})" opacity="${(1-u).toFixed(3)}">`;
 for(let i=0;i<8;i++){const r1=14+ease(u)*20,r2=r1+18+ease(u)*26,an=i*Math.PI/4;o+=`<line x1="${(Math.cos(an)*r1).toFixed(1)}" y1="${(Math.sin(an)*r1).toFixed(1)}" x2="${(Math.cos(an)*r2).toFixed(1)}" y2="${(Math.sin(an)*r2).toFixed(1)}" stroke="#ffd66b" stroke-width="${(4*(1-u)+1).toFixed(2)}" stroke-linecap="round"/>`}
 o+='</g>';
 const cols=['#ffdc79','#e0f7ff','#a5b4ff','#ffc72c'];
 for(let i=0;i<10;i++){const vx=(i-4.5)*13,vy=-150-(i%3)*30,tt=u*FX_LIFE.gift,sx=x+vx*tt,sy=y+vy*tt+260*tt*tt,sc=(1-u)*.9+.3;
  o+=`<polygon transform="translate(${sx.toFixed(1)} ${sy.toFixed(1)}) rotate(${(tt*400+i*36).toFixed(0)}) scale(${sc.toFixed(2)})" points="7,0 1.6,1.6 0,7 -1.6,1.6 -7,0 -1.6,-1.6 0,-7 1.6,-1.6" fill="${cols[i%4]}"/>`}
 return o+'</g>';
}
function fxBalloon(e){
 const u=Math.min(1,e.age/FX_LIFE.balloon),x=e.x,y=e.y-30,a=Math.max(0,1-u*u);let o=`<g opacity="${a.toFixed(3)}" style="filter:drop-shadow(0 0 9px #67e8f9)">`;
 o+=`<ellipse cx="${x}" cy="${(y+18-u*20).toFixed(1)}" rx="${(16+ease(u)*58).toFixed(1)}" ry="${(6+ease(u)*16).toFixed(1)}" fill="none" stroke="#a5f3fc" stroke-width="${(4*(1-u)+1).toFixed(2)}"/>`;
 for(let k=0;k<2;k++){const off=(k?-1:1)*26,yy=y+10-ease(u)*90-k*14;o+=`<path d="M${x+off} ${yy.toFixed(1)} q${k?-10:10} -18 0 -36" fill="none" stroke="#e0f7ff" stroke-width="${(3*(1-u)+.6).toFixed(2)}" stroke-linecap="round" opacity="${(1-u).toFixed(3)}"/>`}
 const cols=['#22d3ee','#a5b4ff','#ffc72c'];
 for(let i=0;i<3;i++){const tt=u*FX_LIFE.balloon,bx=x+(i-1)*24+Math.sin(tt*7+i*2)*7,by=y-10-tt*(110+i*22),r=7+i%2*2;
  o+=`<g transform="translate(${bx.toFixed(1)} ${by.toFixed(1)})"><path d="M0 ${r+1} q-3 7 1 14" fill="none" stroke="#fff" stroke-width="1.2" opacity=".8"/><ellipse rx="${r}" ry="${(r*1.2).toFixed(1)}" fill="${cols[i]}"/><ellipse cx="${-r*.35}" cy="${-r*.4}" rx="${(r*.25).toFixed(1)}" ry="${(r*.4).toFixed(1)}" fill="#fff" opacity=".7"/></g>`}
 return o+'</g>';
}
function fxFlag(e){
 const u=Math.min(1,e.age/FX_LIFE.flag),a0=Math.min(1,(1-u)*2),colors=['#ffdc79','#e0f7ff','#a5b4ff','#67e8f9'];
 let o=`<g opacity="${a0.toFixed(3)}" style="filter:drop-shadow(0 0 9px #ffe093)"><circle cx="${e.x}" cy="${(e.y-u*12).toFixed(1)}" r="${(18+u*55).toFixed(1)}" fill="none" stroke="#ffdc79" stroke-width="${(5*(1-u)+1).toFixed(2)}"/>`;
 for(let i=0;i<12;i++){const an=i*Math.PI/6+u*.5,r=15+u*(38+(i%3)*9),x=e.x+Math.cos(an)*r,y=e.y+Math.sin(an)*r-u*35,rot=(an+u*3)*180/Math.PI;
  o+=`<g transform="translate(${x.toFixed(1)} ${y.toFixed(1)}) rotate(${rot.toFixed(1)})" fill="${colors[i%4]}"><rect x="-2" y="-2" width="4" height="4"/><rect x="-1" y="-6" width="2" height="12"/><rect x="-6" y="-1" width="12" height="2"/></g>`}
 return o+'</g>';
}
function fxMarkup(){let out='';for(const e of fx)out+=e.kind==='balloon'?fxBalloon(e):e.kind==='flag'?fxFlag(e):fxGift(e);return out}

/* ------------------------------------------------------------------ state */
const state={day:1,game:null,level:null,revision:null,cameraView:null,snapshot:null,raf:0,lastFrame:0,cameraClock:0,walkPhase:0,renderKey:'',started:false,movedOnce:false,nudge:null,loading:false,loadToken:0,done:false,tickedOnce:false,lastTick:0,pipKey:''};
const sceneRoot=$('scene');
let celebrated=false;

/* ------------------------------------------------------------------ sound */
const sounds=window.MazeSound(
 ()=>{try{if(navigator.audioSession&&navigator.audioSession.type!=='playback')navigator.audioSession.type='playback'}catch(_){}
  return new (window.AudioContext||window.webkitAudioContext)()},
 async ctx=>{const r=await fetch(new URL('assets/boost-loop.mp3',baseUrl));if(!r.ok)throw Error('Sound unavailable');return ctx.decodeAudioData(await r.arrayBuffer())}
);
let muted=false;try{muted=localStorage.getItem(SOUND_KEY)==='off'}catch(_){}
function paintSound(){const b=$('sound');b.setAttribute('aria-pressed',String(!muted));b.setAttribute('aria-label',t(muted?'soundOff':'soundOn'))}
sounds.setMuted(muted);

/* ------------------------------------------------------------------ pip drawing */
const HEADING_VIEW={down:'front',up:'back',left:'left',right:'right'};
function setPip(host,o){host.innerHTML=Pip.svg(o,host.dataset.h?Number(host.dataset.h):120)}
function drawWalker(svg,s){
 const moving=s.phase==='running'&&Boolean(s.segment);
 const view=HEADING_VIEW[s.heading]||'front';
 const frame=moving?Math.round((state.walkPhase%4)*2)/2:0;
 const pose=s.phase==='completed'?'cheer':moving?'walk':'idle';
 const key=[view,pose,frame].join('/');
 if(svg.dataset.k!==key){svg.dataset.k=key;svg.innerHTML=Pip.inner({view,pose,frame})}
}

/* ------------------------------------------------------------------ UI */
function phaseLabel(p){return t(({ready:'phaseReady',overview:'phaseOverview',running:'phaseRunning',hint:'phaseHint',paused:'phasePaused',completed:'phaseDone'})[p]||'loading')}
function updateUI(){
 const s=state.snapshot;if(!s)return;
 $('phase').textContent=phaseLabel(s.phase);
 const secs=Math.floor(s.elapsedSeconds||0);
 $('elapsed').textContent=String(Math.floor(secs/60)).padStart(2,'0')+':'+String(secs%60).padStart(2,'0');
 $('gifts').textContent=fmt(s.gifts||0);$('balloons').textContent=fmt(s.balloons||0);
 $('hint').disabled=s.phase!=='running'||s.hintCharges<1;
 $('pause').disabled=!['running','hint','overview','paused'].includes(s.phase);
 const paused=s.phase==='paused';$('pause').classList.toggle('is-paused',paused);
 $('pause').setAttribute('aria-label',t(paused?'resume':'pause'));$('pause').title=t(paused?'resume':'pause');
 {const ov=s.phase==='overview';$('memo').hidden=!ov;if(ov){const k=Math.min(5,Math.max(1,Math.ceil(s.phaseRemaining||0))),n=fmt(k);if($('memo-n').textContent!==n||!state.tickedOnce){$('memo-n').textContent=n;if(state.lastTick!==k){state.lastTick=k;sounds.cue('tick'+k)}state.tickedOnce=true}}else{state.tickedOnce=false;state.lastTick=0}}
 {const st=state.level&&state.level.start,waiting=s.phase==='running'&&!s.segment&&st&&s.node&&s.node[0]===st[0]&&s.node[1]===st[1]&&!state.movedOnce;if(s.segment)state.movedOnce=true;$('startcue').hidden=!waiting}
 const rem=s.boostRemainingSeconds||0,boostOn=(s.phase==='running'||s.phase==='paused'||s.phase==='hint')&&rem>0,frac=boostOn?Math.min(1,rem/GAME_CONFIG.boostSeconds):0;
 const ring=$('ring');ring.style.setProperty('--p',frac.toFixed(3));ring.closest('.tile').classList.toggle('is-boost',boostOn);$('boost-l').textContent=boostOn?t('boostSecs',{n:fmt(Math.ceil(rem))}):t('boost');
 const pips=$('pips'),n=Math.max(0,s.hintCharges||0),k=n+'|'+(s.hintsUsed||0);
 if(pips.dataset.k!==k){pips.dataset.k=k;pips.innerHTML='<i class="on"></i>'.repeat(n)+'<i></i>'.repeat(Math.max(0,2-n))}
 $('menu').hidden=s.phase!=='paused';
 if(sounds.ready||muted)$('sound').classList.remove('is-nudge');
}
function paint(){
 if(!state.snapshot||!state.level||!state.cameraView)return;
 const s=state.snapshot;
 const key=[state.day,s.attemptId,s.phase,s.collected.length].join('/');
 if(key!==state.renderKey){
  sceneRoot.innerHTML=window.MazeScene.scene({dayId:state.day,levelGeometry:state.level,gameSnapshot:s,cameraView:state.cameraView,theme:window.MazeThemes[state.day-1],baseUrl,label:t('title'),defs:Pip.defs});
  state.renderKey=key;
 }
 const svg=sceneRoot.querySelector('svg');if(!svg)return;
 const cv=state.cameraView,W=sceneRoot.clientWidth,Hh=sceneRoot.clientHeight;
 svg.setAttribute('viewBox',[cv.centerX-cv.screenCenter.x/cv.scale,cv.centerY-cv.screenCenter.y/cv.scale,W/cv.scale,Hh/cv.scale].join(' '));
 let fxg=svg.querySelector('g.fx');if(!fxg){fxg=document.createElementNS('http://www.w3.org/2000/svg','g');fxg.setAttribute('class','fx');svg.appendChild(fxg)}
 fxg.innerHTML=fx.length?fxMarkup():'';
 const p=s.playerWorldPosition,avatar=svg.querySelector('.player'),shadow=svg.querySelector('.player-shadow');
 const nk=state.nudge?1-state.nudge.t/.11:0,nx=nk>0?state.nudge.x*nk:0,ny=nk>0?state.nudge.y*nk:0;
 if(avatar){
  const moving=s.phase==='running'&&Boolean(s.segment);
  const bob=moving?Math.sin(state.walkPhase*Math.PI)*1.2:0;
  avatar.setAttribute('x',p.x+nx-WALKER.w/2);avatar.setAttribute('y',p.y+ny-WALKER.h+22+bob);
  drawWalker(avatar,s);
 }
 if(shadow){const lean=s.heading==='left'?-3:s.heading==='right'?3:0;shadow.setAttribute('cx',p.x+nx+lean);shadow.setAttribute('cy',p.y+ny+15)}
}

/* ------------------------------------------------------------------ engine glue */
function onEngineEvent(e){
 if(e.version!==1||e.dayId!==state.day||e.levelRevision!==state.revision)return;
 if(e.type==='preview-end')sounds.cue('go');
 if(e.type==='hint-start'||e.type==='hint')stopNudge();
 if(e.type==='late-turn'){const a=window.MazeScene.point(e.from),b=window.MazeScene.point(e.node);state.nudge={x:a.x-b.x,y:a.y-b.y,t:0}}
 if(e.type==='pickup'){
  sounds.cue(e.item==='hintFlag'?'flag':e.item==='balloon'?'balloon':'gift');
  const kind=e.item==='hintFlag'?'flag':e.item,p=Array.isArray(e.position)?window.MazeScene.point(e.position):state.snapshot?.playerWorldPosition;
  if(p&&!reducedMotion()){if(fx.length>=12)fx.shift();fx.push({kind,x:p.x,y:p.y,age:0})}
  bump(kind==='gift'?$('gifts'):kind==='balloon'?$('balloons'):$('hint'));
  if(kind==='flag')nudgeHint();
  toast(t(kind==='balloon'?(e.boostRemainingSeconds>GAME_CONFIG.boostSeconds+.01?'noteBalloonMore':'noteBalloon'):kind==='gift'?'noteGift':'noteFlag'));
 }
 if(e.type==='completed'&&!state.done){state.done=true;celebrate(e)}
}
function makeGame(){
 return createGame({level:state.level,levelRevision:state.revision,cameraController:createCameraController({profiles:GAME_CONFIG.cameraZoomByDay.map((zoom,i)=>({id:'zoom-day-'+(i+1),zoom,minWorldWidth:(GAME_CONFIG.cameraMinCorridorsAcrossByDay[i]||0)*CELL})),worldBounds:WORLD_BOUNDS,transitionMs:GAME_CONFIG.cameraTransitionMs}),callbacks:{onEvent:onEngineEvent},mode:'demo'});
}
async function loadDay(day){
 const token=++state.loadToken;state.loading=true;$('go').disabled=true;
 try{
  const result=await window.MazeScene.loadGeometry({dayId:day,baseUrl});
  if(token!==state.loadToken)return;
  state.game?.dispose();
  state.day=day;state.level=result.level;state.revision=result.revision;
  state.game=makeGame();
  state.level={...state.level,collectibles:state.game.collectibles};
  state.snapshot=state.game.state;state.started=false;state.done=false;state.movedOnce=false;state.renderKey='';state.lastFrame=0;fx.length=0;
  hideCelebrate();
  $('lvl-label').textContent=t('level',{n:fmt(day)});
  $('go').textContent=t('start',{n:fmt(day)});$('go').disabled=false;
  markPicker();
  updateUI();
  if(!state.raf)state.raf=requestAnimationFrame(frame);
 }catch(err){
  if(token===state.loadToken){$('start-best').textContent=t('loadFailed');console.error('Maze load failure',err)}
 }finally{if(token===state.loadToken)state.loading=false}
}
function start(restart=false){
 if(!state.game)return;
 if(restart){state.game.restart();state.level={...state.level,collectibles:state.game.collectibles}}
 else{if(state.game.state.phase!=='ready')return;state.game.start()}
 state.started=true;state.done=false;state.movedOnce=false;state.renderKey='';fx.length=0;hideCelebrate();
 state.snapshot=state.game.state;state.lastFrame=0;
 $('start').classList.remove('is-on');
 try{localStorage.setItem(LAST_KEY,String(state.day))}catch(_){}
 sounds.unlock();sounds.music(true);
 setTimeout(()=>{if(!muted&&!sounds.ready)$('sound').classList.add('is-nudge')},1500);
 G.post('start',{level:state.day});
 $('message').textContent=t('moveMsg');
 updateUI();
}
function pause(){if(!state.game||state.snapshot?.phase==='completed')return;sounds.music(false);state.game.pause();state.snapshot=state.game.state;state.lastFrame=0;updateUI()}
function resume(){if(!state.game)return;sounds.music(true);state.game.resume();state.snapshot=state.game.state;state.lastFrame=0;updateUI()}
async function toLevelSelect(day=state.day){
 sounds.music(false);
 $('start').classList.add('is-on');
 await loadDay(day);
 renderPicker();
}

/* ------------------------------------------------------------------ result screen */
function hideCelebrate(){const el=$('celebrate');celebrated=false;el.classList.remove('is-on');el.hidden=true}
function celebrate(e){
 if(celebrated)return;celebrated=true;
 sounds.music(false);sounds.cue('celebrate');
 const rec={seconds:e.elapsedSeconds,gifts:e.gifts,balloons:e.balloons,hints:e.hintsUsed};
 rec.score=scoreFor(rec);
 const save=loadSave(),prev=save[state.day],prevTotal=totalScore(save);
 const better=!prev||rec.score>prev.score;
 if(better)save[state.day]={score:rec.score,seconds:Math.round(rec.seconds*10)/10,gifts:rec.gifts};
 writeSave(save);
 const total=totalScore(save);
 const isBest=G.setBest(total);
 const allDone=Object.keys(save).length>=LEVELS;
 const el=$('celebrate');
 $('result-title').textContent=t(state.day===LEVELS?'reachedAll':'reached');
 const badge=$('result-badge');badge.hidden=!(prev&&better);badge.textContent=t('newBest');
 $('r-time').textContent=rec.seconds.toFixed(1)+'s';
 $('r-gifts').textContent=fmt(rec.gifts)+' / '+fmt(state.level.collectibles.gifts.length);
 $('r-balloons').textContent=fmt(rec.balloons);$('r-hints').textContent=fmt(rec.hints);
 $('r-score').textContent=fmt(rec.score);
 $('r-next').hidden=state.day>=LEVELS;
 $('result-pip').dataset.h='120';setPip($('result-pip'),{view:'front',pose:'cheer',frame:0});
 el.hidden=false;
 if(!reducedMotion()){const box=el.querySelector('.celebrate__confetti'),cols=['#FFC72C','#ffffff','#22d3ee','#a5b4ff','#f472b6'];
  box.innerHTML=Array.from({length:60},(_,i)=>`<i style="left:${(Math.random()*100).toFixed(1)}%;background:${cols[i%5]};animation-duration:${(1.6+Math.random()*1.4).toFixed(2)}s;animation-delay:${(.3+Math.random()*.5).toFixed(2)}s;--r:${Math.round(Math.random()*720-360)}deg;width:${(6+Math.random()*6).toFixed(0)}px;height:${(8+Math.random()*8).toFixed(0)}px"></i>`).join('')}
 setTimeout(()=>{requestAnimationFrame(()=>el.classList.add('is-on'));$(state.day<LEVELS?'r-next':'r-again').focus()},1200);
 G.post('finish',{level:state.day,value:rec.score,best:total,isBest:isBest&&total>prevTotal,allDone});
}

/* ------------------------------------------------------------------ level picker */
function renderPicker(){
 const save=loadSave(),box=$('lvl-pick');
 box.innerHTML='';
 for(let d=1;d<=LEVELS;d++){
  const b=document.createElement('button');b.type='button';b.className='lvl-chip';b.dataset.day=String(d);
  const done=save[d];
  b.innerHTML=`<b>${fmt(d)}</b><small>${done?'★ '+fmt(done.score):'&nbsp;'}</small>`;
  b.setAttribute('aria-label',t('level',{n:fmt(d)})+(done?' · '+t('score')+' '+fmt(done.score):''));
  b.addEventListener('click',()=>{if(d!==state.day)loadDay(d)});
  box.appendChild(b);
 }
 markPicker();
 const total=totalScore(save);
 $('start-best').textContent=total?t('bestTotal',{n:fmt(total)}):t('firstTime');
}
function markPicker(){for(const b of document.querySelectorAll('.lvl-chip'))b.classList.toggle('is-sel',Number(b.dataset.day)===state.day)}

/* ------------------------------------------------------------------ input + controls */
let nudgeTimer=0;
function nudgeHint(){const b=$('hint');b.classList.add('is-nudge');clearTimeout(nudgeTimer);nudgeTimer=setTimeout(stopNudge,15000)}
function stopNudge(){clearTimeout(nudgeTimer);$('hint').classList.remove('is-nudge')}
$('hint').addEventListener('click',()=>{stopNudge();state.game?.hint()});
$('go').addEventListener('click',()=>{sounds.unlock();start()});
$('pause').addEventListener('click',()=>state.snapshot?.phase==='paused'?resume():pause());
$('menu-resume').addEventListener('click',()=>resume());
$('restart').addEventListener('click',()=>{sounds.unlock();start(true)});
$('quit').addEventListener('click',()=>toLevelSelect());
$('r-next').addEventListener('click',async()=>{sounds.unlock();await loadDay(state.day+1);start()});
$('r-again').addEventListener('click',()=>{sounds.unlock();start(true)});
$('r-levels').addEventListener('click',()=>toLevelSelect());
$('sound').addEventListener('click',()=>{
 if(!muted&&!sounds.ready){sounds.unlock();if(['overview','running','hint'].includes(state.snapshot?.phase))sounds.music(true);$('sound').classList.remove('is-nudge');return}
 muted=!muted;try{localStorage.setItem(SOUND_KEY,muted?'off':'on')}catch(_){}sounds.setMuted(muted);
 if(!muted){sounds.unlock();if(['overview','running','hint'].includes(state.snapshot?.phase))sounds.music(true)}paintSound()});
window.addEventListener('keydown',e=>{
 const dir=({ArrowUp:'up',ArrowDown:'down',ArrowLeft:'left',ArrowRight:'right',w:'up',s:'down',a:'left',d:'right'})[e.key];
 if(dir&&state.started){e.preventDefault();sounds.unlock();state.game?.direction(dir)}
 if((e.key==='Escape'||e.key==='p'||e.key==='P')&&state.game&&state.started){state.snapshot?.phase==='paused'?resume():pause()}
});
let pointer=null;
for(const ev of ['touchend','click'])document.addEventListener(ev,()=>sounds.unlock(),{capture:true,passive:true});
sceneRoot.addEventListener('pointerdown',e=>{pointer={x:e.clientX,y:e.clientY,id:e.pointerId,fired:false};sounds.unlock()});
sceneRoot.addEventListener('pointermove',e=>{
 if(!pointer||e.pointerId!==pointer.id)return;
 const dir=window.MazeInput.directionFromDelta(e.clientX-pointer.x,e.clientY-pointer.y,GAME_CONFIG.swipeThresholdPx);
 if(!dir)return;
 if(dir!==pointer.last)state.game?.direction(dir);
 pointer.x=e.clientX;pointer.y=e.clientY;pointer.last=dir;pointer.fired=true;
});
sceneRoot.addEventListener('pointerup',e=>{
 sounds.unlock();
 if(!pointer)return;
 const p=pointer;pointer=null;if(p.fired)return;
 const rect=sceneRoot.getBoundingClientRect(),player=state.cameraView?.diagnostics?.playerScreen;
 const dir=window.MazeInput.directionFromDelta(e.clientX-p.x,e.clientY-p.y,GAME_CONFIG.swipeThresholdPx)
  ||(player&&window.MazeInput.tapDirection(e.clientX,e.clientY,rect,sceneRoot.clientWidth,sceneRoot.clientHeight,player.x,player.y,GAME_CONFIG.tapThresholdPx));
 if(dir&&state.started)state.game?.direction(dir);
});
sceneRoot.addEventListener('pointercancel',()=>{pointer=null});
document.addEventListener('visibilitychange',()=>{
 sounds.setVisible(!document.hidden);state.lastFrame=0;
 if(document.hidden&&state.game&&state.started)pause()
});

/* ------------------------------------------------------------------ frame loop */
function frame(){
 const now=performance.now(),dt=state.lastFrame?Math.min(.1,(now-state.lastFrame)/1000):0;
 state.lastFrame=now;
 if(state.game){
  if(state.snapshot?.phase!=='paused'&&!document.hidden)state.cameraClock+=dt*1000;
  state.game.update(dt);state.snapshot=state.game.state;
  if(state.snapshot.phase==='running'&&state.snapshot.segment)state.walkPhase+=dt*8.1;
  if(state.nudge){state.nudge.t+=dt;if(state.nudge.t>=.11)state.nudge=null}
  for(let i=fx.length-1;i>=0;i--){fx[i].age+=dt;if(fx[i].age>=(FX_LIFE[fx[i].kind]||1))fx.splice(i,1)}
  if(sceneRoot.clientWidth&&sceneRoot.clientHeight){
   state.cameraView=state.game.getCameraView({viewport:{width:sceneRoot.clientWidth,height:sceneRoot.clientHeight},safeArea:NO_INSETS,elapsedMs:state.cameraClock,reducedMotion:reducedMotion()});
   paint();updateUI();
  }
  sounds.sync(state.snapshot.phase==='running'&&state.snapshot.boostRemainingSeconds>0);
 }
 state.raf=requestAnimationFrame(frame);
}

/* ------------------------------------------------------------------ boot */
function boot(){
 G.apply();paintSound();
 $('hud-pip').dataset.h='34';setPip($('hud-pip'),{view:'front',pose:'idle'});
 $('start-pip').dataset.h='110';setPip($('start-pip'),{view:'front',pose:'cheer',frame:0});
 $('lvl-label').textContent=t('level',{n:fmt(1)});
 $('gifts').nextElementSibling.textContent='/'+fmt(6);
 document.querySelectorAll('.how b').forEach((b,i)=>{b.textContent=fmt(i+1)});
 let day=1;try{const n=Number(new URLSearchParams(location.search).get('level')||localStorage.getItem(LAST_KEY));if(n>=1&&n<=LEVELS)day=n}catch(_){}
 renderPicker();
 loadDay(day).then(renderPicker);
 // handy for automated checks and the site's screenshots
 window.__maze={state,start,loadDay};
}
boot();
