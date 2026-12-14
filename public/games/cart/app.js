import {audioCue,soundEffect,setAudioScene,toggleAllAudio,audioPreferences} from './audio.js';
import {exitUnlocked,scoreBreakdown,createGame,difficulty} from './game.js';
import {products,selectProducts,boardPoint,renderProduct,draw,loadAssets,invalidateBoardLayout,productName} from './art.js';
import {simulation,act,seededRandom} from './simulation.js';

const G=window.PipGameRuntime,Pip=window.PipMascot;
const $=s=>document.querySelector(s),t=(k,v)=>G.t(k,v),fa=n=>G.fmt(Math.max(0,Math.floor(n)));
const canvas=$('#board'),overlay=$('#overlay'),wrap=$('#board-wrap');
const reduced=matchMedia('(prefers-reduced-motion: reduce)').matches;
const coarsePointer=matchMedia('(pointer: coarse)').matches;

let sim=null,game=createGame(),sound=false,last=performance.now(),toastTimer,countdownTimer,countdownLeft=3,countdownSuspended=false,pickupTimer,pickupAnimation=null,pickupToken=0,renderFrame=0,renderTimeout=0,currentScreen='start',assetsReady=false,exitGuideVisible=false;

/* ------------------------------------------------------------------ screens + sizing */
function showScreen(name){currentScreen=name;if(name!=='game')stopRenderLoop();for(const s of document.querySelectorAll('.screen'))s.hidden=s.id!==name+'-screen'}
function resizeBoard(){
 const w=wrap.clientWidth,h=wrap.clientHeight;if(!w||!h)return;
 const height=Math.max(900,Math.min(4096,Math.round(1080*h/w)));
 if(canvas.height!==height)canvas.height=height;
 invalidateBoardLayout();
 if(currentScreen==='game'&&game.status!=='playing')draw(game,performance.now()/1000);
}
try{new ResizeObserver(resizeBoard).observe(wrap)}catch{}

/* ------------------------------------------------------------------ HUD */
function currentScore(won=false){return scoreBreakdown(game.collected,game.credit,game.mistakes,won,game.coinsCollected,game.tuning)}
const tone=(f=660,d=.09)=>soundEffect(f,d);
function notify(message,error=false,sticky=false){clearTimeout(toastTimer);exitGuideVisible=sticky;const el=$('#toast');el.textContent=message;el.className='toast show'+(error?' error':'')+(sticky?' exit-guide':'');if(!sticky)toastTimer=setTimeout(()=>el.classList.remove('show'),2200)}
let hudKey='';
function updateHUD(){
 const key=[game.status,game.collected,Math.ceil(game.credit),Math.round(game.credit*10),game.mistakes,game.coinsCollected,products.map(p=>p.id).join('|')].join(':');
 if(key===hudKey)return;hudKey=key;
 const complete=exitUnlocked(game.collected);
 $('#difficulty').textContent=t('diff_'+difficulty(game.collected,game.tuning).label);
 $('#credit').textContent=fa(Math.ceil(game.credit));
 $('#score').textContent=fa(currentScore().total);
 $('#coin-count').textContent=fa(game.coinsCollected);
 $('#credit-fill').style.width=`${Math.min(game.credit/game.tuning.maxCredit*100,100)}%`;
 $('.meter').classList.toggle('low',game.credit<25);
 $('#progress-label').textContent=t('progress',{n:fa(game.collected)});
 $('#target-label').textContent=complete?t('basketFull'):t('next');
 $('#next-name').textContent=complete?t('goExit'):productName(products[game.collected]);
 document.querySelectorAll('.mobile-slot').forEach((el,i)=>{el.classList.toggle('collected',i<game.collected);el.classList.toggle('active',i===game.collected);el.setAttribute('aria-label',productName(products[i]))});
 $('#pause').disabled=!['playing','paused','collecting'].includes(game.status);
}
function buildBasket(){$('#mobile-basket').innerHTML=products.map((p,i)=>`<span class="mobile-slot" data-slot="${i}"><canvas data-product="${i}"></canvas></span>`).join('')}

/* ------------------------------------------------------------------ gameplay glue */
function record(action){return act(sim,action)}
function input(dir){if(game.status==='playing'){if(dir!==game.direction)tone(300,.055);record(dir)}}
let lastRoll=0,creditBand=10;
function step(dt){
 if(game.status!=='playing')return;
 if(game.moving&&game.time-lastRoll>2){audioCue('roll');lastRoll=game.time}
 const band=Math.floor(game.credit/10);if(band<creditBand&&band<3)audioCue('credit');creditBand=band;
 const effects=record(Math.max(1,Math.round(dt*1000000)));
 for(const effect of effects){
  if(effect.type==='target'){audioCue('product');navigator.vibrate?.(25);animatePickup(effect.index,effect.source)}
  else if(effect.type==='coin')audioCue('coin');
  else if(effect.type==='wrong'){audioCue('wrong');navigator.vibrate?.([30,30,30]);notify(t('wrong',{n:fa(game.tuning.wrongCredit)}),true)}
  else if(effect.type==='hit'){audioCue('collision');notify(t('hit'),true)}
  else if(effect.type==='end'){game.status='playing';finish(effect.won)}
 }
 updateHUD();
}
function renderActive(){return !document.hidden&&currentScreen==='game'&&['playing','collecting','countdown'].includes(game.status)}
function stopRenderLoop(){if(renderFrame)cancelAnimationFrame(renderFrame);if(renderTimeout)clearTimeout(renderTimeout);renderFrame=0;renderTimeout=0}
function queueRender(){
 if(!renderActive()){stopRenderLoop();return}
 if(coarsePointer){if(renderTimeout||renderFrame)return;renderTimeout=setTimeout(()=>{renderTimeout=0;renderFrame=requestAnimationFrame(loop)},1000/30)}
 else if(!renderFrame)renderFrame=requestAnimationFrame(loop);
}
function loop(now){
 renderFrame=0;if(!renderActive()){stopRenderLoop();return}
 const dt=Math.min((now-last)/1000,.075);last=now;
 setAudioScene(['playing','collecting'].includes(game.status),exitUnlocked(game.collected)?'exit':'shopping');
 step(dt);draw(game,now/1000);queueRender();
}

/* ------------------------------------------------------------------ pickup showcase */
function pickupComplete(token){
 if(token!==pickupToken)return;
 clearTimeout(pickupTimer);
 const layer=$('#pickup-layer');layer.hidden=true;layer.classList.remove('presenting','flying');
 pickupAnimation?.cancel();pickupAnimation=null;
 if(game.status!=='collecting')return;
 record('pickup');updateHUD();
 const slot=$(`[data-slot="${game.collected-1}"]`);slot.classList.remove('arriving');if(!reduced){void slot.offsetWidth;slot.classList.add('arriving')}
 notify(t('picked',{n:fa(game.tuning.targetCredit)}));
 if(game.collected===5){audioCue('exit');notify(t('basketDone'),false,true)}
 last=performance.now();queueRender();
}
function animatePickup(index,source){
 const token=++pickupToken;game.status='collecting';game.target=null;
 const layer=$('#pickup-layer'),product=$('#pickup-product');
 pickupAnimation?.cancel();layer.classList.remove('presenting','flying');layer.hidden=false;
 renderProduct(product,index);$('#pickup-name').textContent=productName(products[index]);$('#pause').disabled=false;
 if(reduced){layer.classList.add('presenting');pickupTimer=setTimeout(()=>pickupComplete(token),game.tuning.pickupAnimationSeconds*1000);return}
 const hero=product.getBoundingClientRect(),board=canvas.getBoundingClientRect(),slot=$(`[data-slot="${index}"] canvas`).getBoundingClientRect();
 const scale=Math.min(board.width/canvas.width,board.height/canvas.height),ground=boardPoint(source);
 const cx=hero.left+hero.width/2,cy=hero.top+hero.height/2;
 const ox=board.left+ground.x*scale-cx,oy=board.top+(ground.y-45*ground.scale)*scale-cy,dx=slot.left+slot.width/2-cx,dy=slot.top+slot.height/2-cy,endScale=slot.height/hero.height;
 const tf=(x,y,s)=>`translate3d(${x}px,${y}px,0) scale(${s})`;
 pickupAnimation=product.animate([
  {offset:0,transform:tf(ox,oy,92*ground.scale*scale/hero.height),opacity:1,easing:'cubic-bezier(.16,1,.3,1)'},
  {offset:.36,transform:tf(0,0,1),opacity:1},
  {offset:.54,transform:tf(0,0,1),opacity:1,easing:'cubic-bezier(.45,0,.65,1)'},
  {offset:.74,transform:tf(dx*.2,dy*.43,.73),opacity:1,easing:'ease-out'},
  {offset:.88,transform:tf(dx*.66,dy*.81,.39),opacity:1,easing:'ease-out'},
  {offset:1,transform:tf(dx,dy,endScale),opacity:1}
 ],{duration:game.tuning.pickupAnimationSeconds*1000,fill:'forwards'});
 requestAnimationFrame(()=>{if(token===pickupToken&&game.status==='collecting')layer.classList.add('presenting')});
 pickupTimer=setTimeout(()=>{if(token===pickupToken&&game.status==='collecting')layer.classList.add('flying')},game.tuning.pickupAnimationSeconds*1000*.54);
 pickupAnimation.finished.then(()=>pickupComplete(token)).catch(()=>{});
}

/* ------------------------------------------------------------------ attempt lifecycle */
function renderCountdown(){overlay.innerHTML=`<div><div class="countdown">${fa(countdownLeft)}</div><p class="eyebrow">${t('getReady')}</p></div>`;tone(450+countdownLeft*100,.1)}
function scheduleCountdown(){
 clearTimeout(countdownTimer);
 countdownTimer=setTimeout(()=>{
  if(game.status!=='countdown')return;
  countdownLeft--;
  if(countdownLeft<=0){game.status='playing';overlay.hidden=true;input('up');updateHUD();tone(1000,.2);G.post('start')}
  else{renderCountdown();scheduleCountdown()}
 },game.tuning.countdownSeconds*1000/3);
}
function startAttempt(){
 if(!assetsReady)return;
 showScreen('game');
 ++pickupToken;clearTimeout(pickupTimer);pickupAnimation?.cancel();$('#pickup-layer').hidden=true;clearTimeout(countdownTimer);clearTimeout(toastTimer);
 exitGuideVisible=false;$('#toast').classList.remove('show','exit-guide');
 const seed=(crypto.getRandomValues(new Uint32Array(1))[0]||1)>>>0;
 selectProducts(seededRandom(seed));
 sim=simulation(seed);game=sim.game;lastRoll=0;creditBand=10;
 game.status='countdown';overlay.hidden=false;countdownLeft=3;countdownSuspended=false;hudKey='';
 resizeBoard();renderCountdown();updateHUD();
 $('#best').textContent=G.best()?fa(G.best()):'—';
 last=performance.now();draw(game,last/1000);queueRender();scheduleCountdown();
}
function pause(){
 if(game.status==='collecting')pickupComplete(pickupToken);
 if(game.status!=='playing')return;
 record('pause');game.status='paused';stopRenderLoop();setAudioScene(false);
 overlay.hidden=false;
 overlay.innerHTML=`<div class="pause-content"><h2>${t('paused')}</h2><p>${t('pausedText')}</p><button class="primary" id="resume" type="button">${t('resumeShopping')}</button></div>`;
 $('#resume').onclick=resume;$('#pause').setAttribute('aria-label',t('resume'));
}
function resume(){if(game.status!=='paused')return;game.status='playing';overlay.hidden=true;last=performance.now();queueRender();$('#pause').setAttribute('aria-label',t('pause'))}
function finish(won){
 if(game.status!=='playing')return;
 game.status='finalizing';stopRenderLoop();setAudioScene(false);
 const r={...currentScore(won),won,collected:game.collected,credit:Math.floor(game.credit),coinsCollected:game.coinsCollected,itemScore:game.tuning.targetScore};
 const prevBest=G.best(),isBest=G.setBest(r.total);
 $('#pause').disabled=true;audioCue(won?'win':'loss');
 G.post('finish',{value:r.total,best:Math.max(prevBest,r.total),isBest,won});
 showResult(r,isBest&&r.total>0);
}
function showResult(r,isBest){
 showScreen('result');
 $('#result-title').textContent=t(r.won?'winTitle':'loseTitle');
 $('#result-support').textContent=t(r.won?'winText':'loseText');
 $('#result-badge').hidden=!isBest;
 $('#result-score').textContent=fa(r.total);
 const row=(label,value,cls='')=>`<div class="receipt-row ${cls}"><span>${label}</span><span>${value}</span></div>`;
 $('#receipt').innerHTML=`<h3>${t('receipt')}</h3>`
  +row(t('rowProducts'),t('progress',{n:fa(r.collected)}))
  +products.slice(0,r.collected).map(p=>row(productName(p),'+'+fa(r.itemScore))).join('')
  +row(t('rowCoins',{n:fa(r.coinsCollected)}),'+'+fa(r.coins))
  +row(t('rowFull'),'+'+fa(r.full))
  +row(t('rowExit'),'+'+fa(r.exit))
  +row(t('rowCredit'),fa(r.credit)+' → +'+fa(r.remaining))
  +row(t('rowPenalty'),'−'+fa(r.penalty),'minus')
  +row(t('rowTotal'),fa(r.total),'total');
 $('#result-pip').innerHTML=Pip.svg({view:'front',pose:r.won?'cheer':'hit',frame:0},104);
 $('#again').focus();
}

/* ------------------------------------------------------------------ controls */
function updateSoundButton(){const b=$('#sound');b.setAttribute('aria-label',t(sound?'soundOn':'soundOff'));b.setAttribute('aria-pressed',String(sound))}
$('#pause').onclick=()=>game.status==='paused'?resume():pause();
$('#sound').onclick=()=>{sound=toggleAllAudio();updateSoundButton()};
$('#play').onclick=()=>startAttempt();
$('#again').onclick=()=>startAttempt();
let touch=null;
const phone=$('#phone');
phone.addEventListener('pointerdown',e=>{if(game.status!=='playing'||e.target.closest('button'))return;touch={x:e.clientX,y:e.clientY,id:e.pointerId};try{phone.setPointerCapture(e.pointerId)}catch{}});
phone.addEventListener('pointermove',e=>{if(!touch||touch.id!==e.pointerId||game.status!=='playing')return;const dx=e.clientX-touch.x,dy=e.clientY-touch.y;if(Math.hypot(dx,dy)<18)return;input(Math.abs(dx)>Math.abs(dy)?dx>0?'right':'left':dy>0?'down':'up');touch={x:e.clientX,y:e.clientY,id:e.pointerId}});
for(const type of ['pointerup','pointercancel','lostpointercapture'])phone.addEventListener(type,()=>touch=null);
document.addEventListener('visibilitychange',()=>{
 if(document.hidden){if(['playing','collecting'].includes(game.status))pause();if(game.status==='countdown'){clearTimeout(countdownTimer);countdownSuspended=true;stopRenderLoop()}}
 else if(countdownSuspended){countdownSuspended=false;last=performance.now();queueRender();scheduleCountdown()}
});
addEventListener('blur',()=>{if(['playing','collecting'].includes(game.status))pause()});
document.addEventListener('keydown',e=>{
 if(currentScreen!=='game'||e.ctrlKey||e.metaKey||e.altKey||e.isComposing)return;
 const dir={ArrowUp:'up',ArrowDown:'down',ArrowLeft:'left',ArrowRight:'right',KeyW:'up',KeyS:'down',KeyA:'left',KeyD:'right'}[e.code];
 if(dir&&game.status==='playing'){e.preventDefault();input(dir);return}
 if(['Escape','Space','KeyP'].includes(e.code)&&['playing','collecting','paused'].includes(game.status)){
  if(e.code==='Space'&&e.target.closest?.('button'))return;
  e.preventDefault();if(!e.repeat){if(game.status==='paused')resume();else pause()}
 }
});

/* ------------------------------------------------------------------ boot */
function boot(){
 G.apply();
 $('#start-pip').innerHTML=Pip.svg({view:'front',pose:'cheer',frame:0},104);
 $('#hud-pip').innerHTML=Pip.svg({view:'front',pose:'idle'},34);
 document.querySelectorAll('.how b').forEach((b,i)=>{b.textContent=fa(i+1)});
 const prefs=audioPreferences();sound=prefs.music&&prefs.effects;updateSoundButton();
 $('#pause').setAttribute('aria-label',t('pause'));
 $('#pause').title=t('pause');
 buildBasket();$('#best').textContent=G.best()?fa(G.best()):'—';
 $('#start-best').textContent=G.best()?t('bestScore',{n:fa(G.best())}):t('firstTime');
 updateHUD();showScreen('start');
 let fill=$('#load-fill');
 loadAssets(p=>{fill.style.width=Math.max(5,Math.round(p*100))+'%'}).then(()=>{
  assetsReady=true;$('#load-label').textContent=t('ready');$('#play').disabled=false;
  document.querySelectorAll('[data-product]').forEach(c=>renderProduct(c,+c.dataset.product));
 }).catch(err=>{
  console.error('Cart assets failed',err);
  $('#load-label').textContent=t('loadFailed');
  const b=$('#play');b.disabled=false;b.textContent=t('retry');b.onclick=()=>location.reload();
 });
 window.__cart={get game(){return game},start:startAttempt,input,step,draw};
}
boot();
