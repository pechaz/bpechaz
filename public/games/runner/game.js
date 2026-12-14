(()=>{'use strict';
const G=PipGameRuntime;


const CONFIG={
  initialSpeed:5,
  speedPerLevel:1.5,
  maxSpeed:26,
  roadTile:3.4,
  bgMidHeight:.5,
  roadSpan:null
};


const $=s=>document.querySelector(s);
const clamp=(v,a,b)=>v<a?a:v>b?b:v;
const lerp=(a,b,t)=>a+(b-a)*t;
const rand=(a,b)=>a+Math.random()*(b-a);
const TAU=Math.PI*2;
const fa=n=>G.fmt(n);
const hx=h=>{h=h.slice(1);return[parseInt(h.slice(0,2),16),parseInt(h.slice(2,4),16),parseInt(h.slice(4,6),16)];};
const mix=(a,b,t)=>'rgb('+Math.round(lerp(a[0],b[0],t))+','+Math.round(lerp(a[1],b[1],t))+','+Math.round(lerp(a[2],b[2],t))+')';


const root=$('#game-root'),cv=$('#cv'),ctx=cv.getContext('2d');
const scoreVal=$('#scoreVal'),levelTag=$('#levelTag'),levelFill=$('#levelFill');


const zNear=1,zFar=42,ZP=1.6;
let W=0,H=0,horizonY=0,laneW=0,charHBase=0,yUnit=0,dpr=1;
let roadRows=[],roadRenderer=null,groundGradient=null,mistGradient=null;
function resize(){
  dpr=Math.min(window.devicePixelRatio||1,2);
  W=root.clientWidth;H=root.clientHeight;
  cv.width=Math.round(W*dpr);cv.height=Math.round(H*dpr);
  ctx.setTransform(dpr,0,0,dpr,0,0);
  horizonY=Math.round(H*.40);
  laneW=Math.min(W*.36,H*.26);
  charHBase=Math.min(H*.32,W*.42);
  yUnit=charHBase*.75;
  buildRoadRows();
  groundGradient=ctx.createLinearGradient(0,horizonY,0,H);
  groundGradient.addColorStop(0,'#9CBE66');
  groundGradient.addColorStop(.3,'#8AB058');
  groundGradient.addColorStop(.55,'#79A24E');
  groundGradient.addColorStop(1,'#689344');
  mistGradient=ctx.createLinearGradient(0,horizonY-H*.06,0,horizonY+H*.25);
  mistGradient.addColorStop(0,'rgba(255,216,168,0)');
  mistGradient.addColorStop(.16,'rgba(255,216,168,.55)');
  mistGradient.addColorStop(.25,'rgba(255,208,150,.94)');
  mistGradient.addColorStop(.46,'rgba(255,208,150,.55)');
  mistGradient.addColorStop(.72,'rgba(255,208,150,.18)');
  mistGradient.addColorStop(1,'rgba(255,208,150,0)');
}
function gy(z){return horizonY+(H*1.06-horizonY)/z;}
function pxf(x,z){const t=(z-zNear)/(zFar-zNear);return W/2+curve*t*t*W*.33+x*laneW/z;}
function buildRoadRows(){

  roadRows=[];
  const depth=H*1.06-horizonY,first=Math.floor(gy(zFar));
  const count=Math.min(256,Math.ceil(H-first)),height=(H-first)/count;
  for(let row=0;row<count;row++){
    const y=first+row*height,cy=y+height*.5;
    const z=clamp(depth/(cy-horizonY),zNear,zFar);
    roadRows.push({y,z,h:height});
  }
}
addEventListener('resize',resize);


let state='start';
let dist=0,speed=3,targetSpeed=3,animT=0,playT=0;
let curve=0,curveTarget=0,curveTimer=3,skyShift=0;
let score=0,level=1,levelProg=0,lives=3;
function updateLives(){const box=document.getElementById('lives');box.setAttribute('aria-label',G.t('livesLeft',{n:fa(lives)}));box.querySelectorAll('.life-icon').forEach((heart,i)=>{const lost=i>=lives;if(lost&&!heart.classList.contains('lost')){heart.classList.add('life-losing');setTimeout(()=>heart.classList.remove('life-losing'),600)}heart.classList.toggle('lost',lost)});document.getElementById('life-count').textContent=fa(lives);}
function finishRun(){if(state!=='running')return;state='finished';root.classList.add('ending');const outro=document.createElement('div');outro.className='endless-outro';outro.innerHTML='<img alt="" src="'+pipURL({view:'front',pose:'hit'})+'"><p>'+G.t('runOver')+'</p>';root.append(outro);const isBest=G.setBest(score);G.post('finish',{value:score,best:G.best(),isBest});setTimeout(()=>showResult(isBest),matchMedia('(prefers-reduced-motion: reduce)').matches?200:1400);}
function showResult(isBest){const box=document.createElement('section');box.className='overlay show';box.innerHTML='<div class="card endless-result '+(isBest?'new-best':'')+'"><img class="endless-result-pet" alt="" src="'+pipURL({view:'front',pose:isBest?'cheer':'idle'})+'"><small>'+G.t('title')+'</small><h2></h2><div class="endless-medal"><i class="endless-score-emblem" aria-hidden="true">★</i><strong></strong><span>'+G.t('points')+'</span></div><div class="endless-best"><span>'+G.t('best')+'</span><b></b></div><div class="result-actions"><button class="btn btn-primary" id="again"></button></div></div>';box.querySelector('h2').textContent=isBest?G.t('newBest'):G.t('runOverTitle');box.querySelector('strong').textContent=fa(score);box.querySelector('.endless-best b').textContent=fa(G.best());const again=box.querySelector('#again');again.textContent=G.t('playAgain');again.onclick=()=>location.reload();root.append(box);again.focus();}


const LEVEL_STEP=15;
let best=0;
const player={lane:0,laneX:0,py:0,vy:0,onGround:true,runPhase:0,lean:0,hitT:0,invT:0};
let shakeT=0,flashT=0,hintShown=false;
const bottles=[],scenery=[],parts=[],dusts=[],pops=[],obst=[];
let nextPatternDist=28,nextObst=0;
const BH=0.72; // world height of a gem


const A={},missing=[];
const CHAR_KEYS=['run_1','run_2','run_3','run_4','run_5','run_6','jump','hit'];
const BSEQ=[0,45,90,135,180,225,270,315];
const MANIFEST=[];
[1,2,3,4].forEach(n=>{
  MANIFEST.push({key:'rock_'+n,path:'assets/obstacle/rock_'+n+'.png'});
  MANIFEST.push({key:'log_'+n,path:'assets/obstacle/log_'+n+'.png'});
});
MANIFEST.push({key:'bg_far',path:'assets/world/bg_far.png'});
MANIFEST.push({key:'bg_mid',path:'assets/world/bg_mid.png'});
MANIFEST.push({key:'clouds',path:'assets/world/clouds.png'});
MANIFEST.push({key:'tex_road',path:'assets/world/tex_road.png'});
MANIFEST.push({key:'tex_grass',path:'assets/world/tex_grass.png'});
[1,2,3,4].forEach(n=>{
  MANIFEST.push({key:'tree_'+n,path:'assets/world/tree_'+n+'.png'});
  MANIFEST.push({key:'bush_'+n,path:'assets/world/bush_'+n+'.png'});
});
[1,2,3].forEach(n=>MANIFEST.push({key:'tuft_'+n,path:'assets/world/tuft_'+n+'.png'}));

const POOL={tree:[],bush:[],tuft:[],rocks:[],logs:[]};
let USE_CHAR=false;
let ROAD={a:5.8,b:-2.9,uL:.25,uR:.75};

let assetsReady=false,loadingAssets=false;
function loadImg(path){return new Promise(resolve=>{const img=new Image();let done=false;const timer=setTimeout(()=>finish(null),10000);function finish(value){if(done)return;done=true;clearTimeout(timer);img.onload=img.onerror=null;if(!value)img.src='';resolve(value)}img.onload=()=>finish(img);img.onerror=()=>finish(null);img.src=path;});}
async function loadAsset(m){const webp=m.path.replace(/\.png$/,'.webp');for(const path of [webp,webp]){const image=await loadImg(path);if(image)return image;}return null;}
async function loadAssets(){
 if(loadingAssets)return;loadingAssets=true;assetsReady=false;startBtn.disabled=true;startBtn.textContent=G.t('preparing');missing.length=0;
 const progress=document.querySelector('#asset-progress progress'),label=document.querySelector('#asset-progress span');document.getElementById('asset-progress').hidden=false;
 let complete=0,cursor=0;const total=MANIFEST.length;
 async function worker(){while(cursor<total){const m=MANIFEST[cursor++];if(!A[m.key]){const img=await loadAsset(m);if(img)A[m.key]={img,w:img.naturalWidth,h:img.naturalHeight};else missing.push(m.path);}complete++;progress.value=Math.round(complete/total*100);label.textContent=G.t('preparingPct',{n:fa(progress.value)});}}
 try{await Promise.all([...Array.from({length:6},worker),buildCharacter()]);if(missing.length||!USE_CHAR_READY){label.textContent=G.t('loadFailed');startBtn.textContent=G.t('retry');startBtn.disabled=false;return;}buildGems();postProcess();assetsReady=true;document.getElementById('asset-progress').hidden=true;startBtn.disabled=false;startBtn.textContent=G.t('start');}
 catch{label.textContent=G.t('loadFailed');startBtn.textContent=G.t('retry');startBtn.disabled=false;}finally{loadingAssets=false;}
}


function analyzeAlpha(img){
  try{
    const w=img.naturalWidth,h=img.naturalHeight;
    const c=document.createElement('canvas');c.width=w;c.height=h;
    const x=c.getContext('2d',{willReadFrequently:true});
    x.drawImage(img,0,0);
    const d=x.getImageData(0,0,w,h).data;
    let mnx=1e9,mny=1e9,mxx=-1,mxy=-1;
    for(let y=0;y<h;y+=2)for(let px=0;px<w;px+=2){
      if(d[(y*w+px)*4+3]>28){if(px<mnx)mnx=px;if(px>mxx)mxx=px;if(y<mny)mny=y;if(y>mxy)mxy=y;}
    }
    if(mxx<0)return null;
    return{x:mnx,y:mny,w:mxx-mnx+2,h:mxy-mny+2};
  }catch(e){return null;}
}
function ensureBox(rec){
  if(!rec.box)rec.box=analyzeAlpha(rec.img)||{x:rec.w*.05,y:rec.h*.04,w:rec.w*.9,h:rec.h*.9};
}


function cropRoad(){
  const r=A.tex_road;if(!r)return;

  let left=Math.round(r.w*56/512),right=Math.round(r.w*451/512);
  try{
    const canvas=document.createElement('canvas');canvas.width=r.w;canvas.height=r.h;
    const c=canvas.getContext('2d',{willReadFrequently:true});c.drawImage(r.img,0,0);
    const data=c.getImageData(0,0,r.w,r.h).data;
    left=r.w;right=0;
    for(let y=0;y<r.h;y++)for(let x=0;x<r.w;x++)if(data[(y*r.w+x)*4+3]>0){left=Math.min(left,x);right=Math.max(right,x+1);}
  }catch(e){}
  if(right<=left)return;
  const canvas=document.createElement('canvas');canvas.width=right-left;canvas.height=r.h;
  canvas.getContext('2d').drawImage(r.img,left,0,right-left,r.h,0,0,right-left,r.h);
  r.img=canvas;r.w=canvas.width;

  applyRoad((128-56)/395,(397-56)/395,null);
}
function wrapVertical(source){
  source=softenRepeatEdge(source,source.width,source.height,true);
  const c=document.createElement('canvas');c.width=source.width;c.height=source.height+2;
  const x=c.getContext('2d');x.drawImage(source,0,1);
  x.drawImage(source,0,source.height-1,source.width,1,0,0,source.width,1);
  x.drawImage(source,0,0,source.width,1,0,source.height+1,source.width,1);
  return c;
}

function calibrateRoad(){
  const r=A.tex_road;if(!r)return;
  try{
    const w=r.w,h=r.h;
    const c=document.createElement('canvas');c.width=w;c.height=1;
    const x=c.getContext('2d',{willReadFrequently:true});
    x.globalAlpha=1/7;
    for(let i=0;i<7;i++)x.drawImage(r.img,0,Math.round(h*(.15+.12*i)),w,1,0,0,w,1);
    const d=x.getImageData(0,0,w,1).data;
    const road=new Array(w).fill(false),mark=new Array(w).fill(false);
    for(let i=0;i<w;i++){
      const R=d[i*4],G=d[i*4+1],B=d[i*4+2];
      const mx=Math.max(R,G,B),mn=Math.min(R,G,B);
      if(R>215&&G>215&&B>205&&mx-mn<50)mark[i]=true;
      else road[i]=!(G>R*1.1&&G>B*1.03);
    }
    let L=Math.floor(w/2),R2=Math.floor(w/2);
    while(L>0&&road[L-1])L--;
    while(R2<w-1&&road[R2+1])R2++;
    if(R2-L<w*.2)return;
    const cl=[];let s=-1;
    for(let i=L;i<=R2;i++){
      if(mark[i]&&s<0)s=i;
      if(!mark[i]&&s>=0){if(i-s>=3)cl.push((s+i-1)/2/w);s=-1;}
    }
    applyRoad(L/w,R2/w,cl);
    
  }catch(e){/* keep the proportional road mapping */}
}
function applyRoad(uL,uR,cl){
  if(CONFIG.roadSpan){uL=CONFIG.roadSpan[0];uR=CONFIG.roadSpan[1];cl=null;}
  const ok=cl&&cl.length===2&&(cl[1]-cl[0])>.12&&(cl[0]-uL)>.03&&(uR-cl[1])>.03;
  let a,b;
  if(ok){a=1/(cl[1]-cl[0]);b=-(cl[0]+cl[1])/2*a;}
  else{a=2.9/(uR-uL);b=-(uL+uR)/2*a;}
  ROAD={a,b,uL,uR};
}

function buildShoulders(){
  const r=A.tex_road;if(!r)return;
  if(ROAD.uL<.07||ROAD.uR>.93){r.shL=null;r.shR=null;r.repeat=wrapVertical(r.img);return;}
  const mk=(u0,u1)=>{
    const w=Math.max(8,Math.round((u1-u0)*r.w));
    const c=document.createElement('canvas');c.width=w;c.height=r.h;
    const x=c.getContext('2d');
    x.translate(w,0);x.scale(-1,1);
    x.drawImage(r.img,u0*r.w,0,(u1-u0)*r.w,r.h,0,0,(u1-u0)*r.w,r.h);
    return c;
  };
  r.shL=mk(0,ROAD.uL);
  r.shR=mk(ROAD.uR,1);
  r.repeat=wrapVertical(r.img);r.shL=wrapVertical(r.shL);r.shR=wrapVertical(r.shR);
}

function softenRepeatEdge(source,w,h,vertical=false){
  const c=document.createElement('canvas');c.width=w;c.height=h;
  const x=c.getContext('2d',{willReadFrequently:true});x.drawImage(source,0,0);
  try{
    const pixels=x.getImageData(0,0,w,h),data=pixels.data;
    const size=vertical?h:w,lines=vertical?w:h,edge=Math.min(vertical?32:16,Math.floor(size/4));
    for(let line=0;line<lines;line++)for(let i=0;i<edge;i++){
      const l=(vertical?i*w+line:line*w+i)*4;
      const r=(vertical?(h-1-i)*w+line:line*w+w-1-i)*4,t=.5*(1-i/edge);
      const la=data[l+3]/255,ra=data[r+3]/255;
      const leftAlpha=lerp(la,ra,t),rightAlpha=lerp(ra,la,t);
      for(let k=0;k<3;k++){
        const lv=data[l+k]*la,rv=data[r+k]*ra;
        data[l+k]=leftAlpha?lerp(lv,rv,t)/leftAlpha:0;
        data[r+k]=rightAlpha?lerp(rv,lv,t)/rightAlpha:0;
      }
      data[l+3]=leftAlpha*255;data[r+3]=rightAlpha*255;
    }
    x.putImageData(pixels,0,0);return c;
  }catch(e){return source;}
}
function postProcess(){
  Object.keys(A).forEach(k=>{
    if(/^(c_|b_|rock|log|tree|bush|tuft)/.test(k))ensureBox(A[k]);
  });
  cropRoad();calibrateRoad();buildShoulders();
  for(const key of ['bg_far','clouds']){
    const rec=A[key];if(rec)rec.repeat=softenRepeatEdge(rec.canvas||rec.img,rec.w,rec.h);
  }
  [1,2,3,4].forEach(n=>{
    if(A['tree_'+n])POOL.tree.push(A['tree_'+n]);
    if(A['bush_'+n])POOL.bush.push(A['bush_'+n]);
    if(A['tuft_'+n])POOL.tuft.push(A['tuft_'+n]);
    if(A['rock_'+n])POOL.rocks.push({rec:A['rock_'+n],clearH:.85,w:.52,hW:.98});
    if(A['log_'+n])POOL.logs.push({rec:A['log_'+n],clearH:99,w:.58,hW:2.35});
  });
  USE_CHAR=true;
  for(let i=0;i<28;i++)scenery.push(makeScenic(rand(3,zFar+6)));
}


const SFX=(()=>{
  let ac=null,master=null,muted=false;
  function ensure(){
    if(!ac){const Ac=window.AudioContext||window.webkitAudioContext;if(!Ac)return false;
      ac=new Ac();master=ac.createGain();master.gain.value=.45;master.connect(ac.destination);}
    if(ac.state==='suspended')ac.resume();
    return true;
  }
  function tone(f,type,dur,vol,slide,when){
    if(muted||!ensure())return;
    const t=ac.currentTime+(when||0);
    const o=ac.createOscillator(),g=ac.createGain();
    o.type=type;o.frequency.setValueAtTime(f,t);
    if(slide)o.frequency.exponentialRampToValueAtTime(slide,t+dur);
    g.gain.setValueAtTime(.0001,t);
    g.gain.exponentialRampToValueAtTime(vol,t+.012);
    g.gain.exponentialRampToValueAtTime(.0001,t+dur);
    o.connect(g);g.connect(master);o.start(t);o.stop(t+dur+.05);
  }
  function noise(dur,freq,q,vol){
    if(muted||!ensure())return;
    const t=ac.currentTime,n=Math.floor(ac.sampleRate*dur);
    const buf=ac.createBuffer(1,n,ac.sampleRate),d=buf.getChannelData(0);
    for(let i=0;i<n;i++)d[i]=Math.random()*2-1;
    const src=ac.createBufferSource();src.buffer=buf;
    const f=ac.createBiquadFilter();f.type='bandpass';f.frequency.value=freq;f.Q.value=q;
    const g=ac.createGain();
    g.gain.setValueAtTime(.0001,t);
    g.gain.exponentialRampToValueAtTime(vol,t+.01);
    g.gain.exponentialRampToValueAtTime(.0001,t+dur);
    src.connect(f);f.connect(g);g.connect(master);src.start(t);
  }
  return{
    unlock(){ensure();},
    click(){tone(1250,'square',.06,.05);},
    collect(gold){
      if(gold){tone(660,'sine',.25,.2);tone(880,'sine',.3,.2,null,.07);tone(1320,'sine',.45,.18,null,.14);}
      else{tone(rand(600,680),'sine',.16,.2,1250);noise(.09,2400,1.4,.08);}
    },
    jump(){tone(300,'triangle',.16,.12,640);noise(.12,900,1,.06);},
    level(){tone(523,'triangle',.22,.18);tone(659,'triangle',.22,.18,null,.1);tone(784,'triangle',.4,.2,null,.2);},
    thud(){tone(95,'sine',.3,.4,42);noise(.22,260,.8,.32);tone(180,'square',.12,.1,70);},
    toggle(){muted=!muted;return muted;}
  };
})();


const TREE_COLORS=['#5F3517','#6E3E1C','#54290F','#7A4A20'].map(hx);
const MIST=hx('#FFC079');
const KIND_H={tree:3.3,bush:1.6,tuft:.5};
function makeScenic(zw){
  const pool=[];
  for(const k of['tree','bush','tuft'])if(POOL[k].length)pool.push(k);
  if(!pool.length)
    return{zw,off:rand(2.2,6.5)*(Math.random()<.5?-1:1),kind:'vec',
      s:rand(.7,1.25),ci:(Math.random()*4)|0,flip:Math.random()<.5};
  const kind=pool[(Math.random()*pool.length)|0];
  const off=(kind==='tuft'?rand(1.7,2.6):rand(2.2,7.5))*(Math.random()<.5?-1:1);
  const s=rand(.75,1.3);
  const rec=POOL[kind][(Math.random()*POOL[kind].length)|0];
  return{zw,off,kind,rec,s,hW:KIND_H[kind]*s,flip:Math.random()<.5};
}
function maintainScenic(){
  for(const o of scenery){
    if(o.zw-dist<zNear-.6){
      const n=makeScenic(dist+zFar+rand(0,8));
      o.zw=n.zw;o.off=n.off;o.kind=n.kind;o.rec=n.rec;o.s=n.s;o.hW=n.hW;o.flip=n.flip;o.ci=n.ci;
    }
  }
}


function addB(zw,lane,y,gold){
  for(const o of obst)if(o.lane===lane&&Math.abs(o.zw-zw)<2.6)return;
  bottles.push({zw,lane,y,gold:!!gold,ph:rand(0,6),collected:false,sx:0,sy:0});
}
function spawnPattern(d){
  const r=Math.random(),lane=((Math.random()*3)|0)-1;
  if(r<.28){const g=Math.random()<.3;for(let i=0;i<4;i++)addB(d+i*2.8,lane,0,g&&i===2);}
  else if(r<.52){const s0=Math.random()<.5?1:-1,seq=[s0,s0,0,0,-s0,-s0];for(let i=0;i<6;i++)addB(d+i*3.4,seq[i],0,false);}
  else if(r<.72){const ys=[0,1.1,1.5,1.1,0];for(let i=0;i<5;i++)addB(d+i*2.15,lane,ys[i],false);}
  else if(r<.87){const g=Math.random()<.25,gl=((Math.random()*3)|0)-1;for(const l of[-1,0,1])addB(d,l,0,g&&l===gl);}
  else{addB(d,lane,0,true);addB(d-2.4,lane,0,false);addB(d+2.4,lane,0,false);}
}
function spawnPatterns(){while(nextPatternDist<dist+34){spawnPattern(nextPatternDist);nextPatternDist+=rand(22,34);}}
function spawnObstacles(){
  if(!POOL.rocks.length&&!POOL.logs.length)return;
  while(nextObst<dist+46){
    const hasR=POOL.rocks.length>0,hasL=POOL.logs.length>0;
    const count=(hasR&&Math.random()<.32&&speed>11)?2:1;
    const lanes=[-1,0,1].sort(()=>Math.random()-.5);
    let logUsed=false;
    for(let i=0;i<count;i++){
      const lane=lanes[i];
      const wantLog=hasL&&Math.random()<.42&&!(count===2&&logUsed);
      const srcArr=wantLog?POOL.logs:POOL.rocks;
      const src=srcArr[(Math.random()*srcArr.length)|0];
      if(!src)continue;
      if(wantLog)logUsed=true;
      obst.push({zw:nextObst+rand(-1,1),lane,rec:src.rec,clearH:src.clearH,w:src.w,
        hW:src.hW*rand(.85,1.15),flip:Math.random()<.5,done:false});
      for(let j=bottles.length-1;j>=0;j--){const b=bottles[j];
        if(b.lane===lane&&Math.abs(b.zw-nextObst)<2.6)bottles.splice(j,1);}
    }
    nextObst+=rand(26,40)+speed*.35;
  }
}


function goLane(d){if(state!=='running')return;player.lane=clamp(player.lane+d,-1,1);}
function doJump(){if(state!=='running')return;if(player.onGround){player.vy=10.8;player.onGround=false;SFX.jump();}}
addEventListener('keydown',e=>{
  if(e.target.closest('input,textarea,button,a')||state!=='running')return;
  if(['ArrowLeft','ArrowRight','ArrowUp','ArrowDown',' '].includes(e.key))e.preventDefault();
  if(e.repeat)return;
  if(e.key==='ArrowLeft'||e.key==='a'||e.key==='A')goLane(-1);
  else if(e.key==='ArrowRight'||e.key==='d'||e.key==='D')goLane(1);
  else if(e.key==='ArrowUp'||e.key==='w'||e.key==='W'||e.key===' ')doJump();
});
let tS=null,tT=0;
cv.addEventListener('touchstart',e=>{SFX.unlock();const t=e.changedTouches[0];tS={x:t.clientX,y:t.clientY};tT=performance.now();},{passive:true});
cv.addEventListener('touchend',e=>{
  if(!tS)return;
  const t=e.changedTouches[0],dx=t.clientX-tS.x,dy=t.clientY-tS.y,dt=performance.now()-tT;tS=null;
  if(Math.abs(dx)>Math.abs(dy)){if(Math.abs(dx)>26)goLane(dx>0?1:-1);}
  else if(dy<-26)doJump();
  else if(Math.abs(dx)<12&&Math.abs(dy)<12&&dt<300)doJump();
},{passive:true});
cv.addEventListener('contextmenu',e=>e.preventDefault());


function update(dt){
  animT+=dt;
  if(shakeT>0)shakeT=Math.max(0,shakeT-dt);
  if(flashT>0)flashT=Math.max(0,flashT-dt*1.7);
  if(state!=='modal'){
    curveTimer-=dt;
    if(curveTimer<=0){curveTimer=rand(6,11);curveTarget=rand(-1,1)*.9;}
    curve=lerp(curve,curveTarget,1-Math.pow(.25,dt));
  }
  if(state==='start'){dist+=3*dt;player.runPhase+=7*dt;maintainScenic();return;}
  if(state!=='running')return;

  playT+=dt;
  targetSpeed=Math.min(CONFIG.initialSpeed+(level-1)*CONFIG.speedPerLevel,CONFIG.maxSpeed);
  speed=lerp(speed,targetSpeed,1-Math.pow(.5,dt));
  dist+=speed*dt;
  player.runPhase+=(7+speed*.45)*dt;
  player.laneX+=(player.lane-player.laneX)*(1-Math.exp(-11*dt));
  player.lean=lerp(player.lean,clamp((player.lane-player.laneX)*1.6,-1,1),1-Math.exp(-14*dt));
  if(!player.onGround){
    player.vy-=34*dt;player.py+=player.vy*dt;
    if(player.py<=0){player.py=0;player.vy=0;player.onGround=true;landDust();}
  }
  if(player.onGround&&Math.random()<dt*16)runDust();
  if(player.hitT>0)player.hitT-=dt;
  if(player.invT>0)player.invT-=dt;
  maintainScenic();spawnPatterns();spawnObstacles();

  for(let i=bottles.length-1;i>=0;i--){
    const b=bottles[i],zr=b.zw-dist;
    if(!b.collected&&zr>ZP-.6&&zr<ZP+.6){
      if(Math.abs(b.lane-player.laneX)<.55&&Math.abs(b.y-player.py)<.85)collect(b);
    }
    if(zr<.9)bottles.splice(i,1);
  }
  for(let i=obst.length-1;i>=0;i--){
    const o=obst[i],zr=o.zw-dist;
    if(!o.done&&player.invT<=0&&zr>ZP-.55&&zr<ZP+.55){
      if(Math.abs(o.lane-player.laneX)<o.w&&player.py<o.clearH)hitObst(o);
    }
    if(zr<.85)obst.splice(i,1);
  }
  for(let i=parts.length-1;i>=0;i--){
    const p=parts[i];p.t+=dt;
    if(!p.ring){p.x+=p.vx*dt;p.y+=p.vy*dt;p.vy+=560*dt;}
    if(p.t>p.life)parts.splice(i,1);
  }
  for(let i=dusts.length-1;i>=0;i--){
    const p=dusts[i];p.t+=dt;p.x+=p.vx*dt;p.y+=p.vy*dt;
    if(p.t>p.life)dusts.splice(i,1);
  }
  for(let i=pops.length-1;i>=0;i--){
    const p=pops[i];p.t+=dt;p.y-=46*dt;
    if(p.t>.95)pops.splice(i,1);
  }
}
function collect(b){
  b.collected=true;
  const pts=b.gold?5:1;
  score+=pts;levelProg+=pts;G.post('score',{value:score});
  SFX.collect(b.gold);
  spawnSplash(b.sx,b.sy,b.gold);
  pops.push({x:b.sx,y:b.sy-14,txt:'+'+fa(pts),gold:b.gold,t:0});
  if(score>best)best=score;
  if(levelProg>=LEVEL_STEP){levelProg-=LEVEL_STEP;level++;toast(G.t('levelUp',{n:fa(level)}));SFX.level();}
  updateHUD();
}
function hitObst(o){
  if(state!=='running')return;
  lives--;updateLives();
  o.done=true;
  player.hitT=.5;player.invT=1.6;
  speed=Math.max(4,speed*.42);
  shakeT=.55;flashT=.3;
  score=Math.max(0,score-3);levelProg=Math.max(0,levelProg-3);
  pops.push({x:pxf(o.lane,ZP),y:gy(ZP)-H*.14,txt:'−'+fa(3),bad:true,t:0});
  SFX.thud();
  if(!hintShown){hintShown=true;toast(G.t('hitHint'));}
  updateHUD();
  if(lives===0)finishRun();
}
function spawnSplash(x,y,gold){
  const cols=gold?['#FFD46A','#FFB03D','#FFF3C4']:['#67E8F9','#A5B4FF','#EAF6FF'];
  for(let i=0;i<12;i++){
    const a=rand(0,TAU),sp=rand(60,210);
    parts.push({x,y,vx:Math.cos(a)*sp,vy:Math.sin(a)*sp-90,t:0,life:rand(.45,.8),r:rand(1.6,3.6),c:cols[i%3]});
  }
  parts.push({ring:true,x,y,t:0,life:.45});
}
function runDust(){
  const gx=pxf(player.laneX,ZP),gY=gy(ZP);
  dusts.push({x:gx+rand(-16,16),y:gY-rand(0,10),vx:rand(-45,45),vy:rand(-75,-15),t:0,life:rand(.3,.55),r:rand(1.5,3.2)});
}
function landDust(){for(let i=0;i<6;i++)runDust();}



/* ---------------- Pip (shared mascot) and gems are drawn, not loaded ---------------- */
let USE_CHAR_READY=false;
const pipCache={};
function pipURL(o){const k=JSON.stringify(o);return pipCache[k]||(pipCache[k]='data:image/svg+xml;charset=utf-8,'+encodeURIComponent(PipMascot.svg(o,220)));}
async function buildCharacter(){
  try{
    const jobs=[];
    for(let i=0;i<6;i++)jobs.push(PipMascot.canvas({view:'back',pose:'walk',frame:i*4/6},320).then(c=>{A['c_run_'+(i+1)]={img:c,w:c.width,h:c.height};}));
    jobs.push(PipMascot.canvas({view:'back',pose:'jump'},320).then(c=>{A.c_jump={img:c,w:c.width,h:c.height};}));
    jobs.push(PipMascot.canvas({view:'back',pose:'hit'},320).then(c=>{A.c_hit={img:c,w:c.width,h:c.height};}));
    await Promise.all(jobs);
    USE_CHAR_READY=true;
  }catch(e){USE_CHAR_READY=false;}
}
function gemSprite(angle,gold){
  const S=256,c=document.createElement('canvas');c.width=c.height=S;
  const x=c.getContext('2d'),w=Math.max(.2,Math.abs(Math.cos(angle*Math.PI/180))),cx=S/2;
  const P=(px,py)=>[cx+px*w*S*.42,S/2+py*S*.46];
  const top=gold?['#FFF3B0','#FFC83D','#F59E0B']:['#C8F7FF','#5EEAD4','#3B82F6'];
  const dark=gold?['#F59E0B','#B45309']:['#3B82F6','#4338CA'];
  const poly=(pts,fill)=>{x.beginPath();pts.forEach((p,i)=>{const q=P(p[0],p[1]);i?x.lineTo(q[0],q[1]):x.moveTo(q[0],q[1]);});x.closePath();x.fillStyle=fill;x.fill();};
  const g1=x.createLinearGradient(0,S*.05,0,S*.95);g1.addColorStop(0,top[0]);g1.addColorStop(.5,top[1]);g1.addColorStop(1,top[2]);
  const g2=x.createLinearGradient(0,S*.4,0,S*.95);g2.addColorStop(0,dark[0]);g2.addColorStop(1,dark[1]);
  x.lineJoin='round';
  poly([[0,-1],[.78,-.42],[.78,.2],[0,1],[-.78,.2],[-.78,-.42]],g1);
  poly([[0,.05],[.78,-.42],[.78,.2],[0,1]],g2);
  poly([[0,-1],[.78,-.42],[0,-.2],[-.78,-.42]],'rgba(255,255,255,.55)');
  poly([[-.5,-.3],[-.28,-.3],[-.28,.35],[-.5,.1]],'rgba(255,255,255,.35)');
  const pts=[[0,-1],[.78,-.42],[.78,.2],[0,1],[-.78,.2],[-.78,-.42]];
  x.beginPath();pts.forEach((p,i)=>{const q=P(p[0],p[1]);i?x.lineTo(q[0],q[1]):x.moveTo(q[0],q[1]);});x.closePath();
  x.lineWidth=8;x.strokeStyle=gold?'#7C2D12':'#1D1466';x.stroke();
  return c;
}
function buildGems(){
  BSEQ.forEach(a=>{const c=gemSprite(a,false),g=gemSprite(a,true);A['b_'+a]={img:c,w:c.width,h:c.height,gold:g};});
}

function sprite(rec,x,footY,dh,alpha,flip){
  const b=rec.box,s=dh/b.h,dw=b.w*s;
  if(alpha!==undefined)ctx.globalAlpha=alpha;
  if(flip){ctx.save();ctx.translate(x*2,0);ctx.scale(-1,1);
    ctx.drawImage(rec.img,b.x,b.y,b.w,b.h,x-dw/2,footY-dh,dw,dh);ctx.restore();}
  else ctx.drawImage(rec.img,b.x,b.y,b.w,b.h,x-dw/2,footY-dh,dw,dh);
  if(alpha!==undefined)ctx.globalAlpha=1;
}
function drawRepeat(rec,source,height,y,shift){

  const rasterScale=Math.min(dpr,1.5,4094/(W+rec.w*height/rec.h)),pixelHeight=Math.max(1,Math.round(height*rasterScale));
  const tileWidth=Math.max(1,Math.round(rec.w*pixelHeight/rec.h));
  const visibleWidth=Math.ceil(W*rasterScale);
  if(!rec.strip||rec.stripSource!==source||rec.stripHeight!==pixelHeight||rec.stripViewport!==visibleWidth){
    const strip=document.createElement('canvas');strip.width=visibleWidth+tileWidth+2;strip.height=pixelHeight;
    const c=strip.getContext('2d'),pattern=c.createPattern(source,'repeat-x');
    if(!pattern)return;
    pattern.setTransform(new DOMMatrix([tileWidth/rec.w,0,0,pixelHeight/rec.h,0,0]));
    c.fillStyle=pattern;c.fillRect(0,0,strip.width,strip.height);
    rec.strip=strip;rec.stripSource=source;rec.stripHeight=pixelHeight;rec.stripViewport=visibleWidth;
  }
  const tw=tileWidth/rasterScale,off=((shift%tw)+tw)%tw;
  ctx.drawImage(rec.strip,off*rasterScale,0,visibleWidth,pixelHeight,0,y,W,height);
}
function drawBG(){
  const g=ctx.createLinearGradient(0,0,0,horizonY);
  g.addColorStop(0,'#FF8A3D');g.addColorStop(.5,'#FFB070');g.addColorStop(1,'#FFEDC6');
  ctx.fillStyle=g;ctx.fillRect(0,0,W,horizonY+1);
  const f=A.bg_far;
  if(f){const height=horizonY*1.07;drawRepeat(f,f.repeat||f.img,height,horizonY-height,skyShift);}
  else{drawSun();drawMountainsVec();}
  const c=A.clouds;
  if(c){ctx.globalAlpha=.92;drawRepeat(c,c.repeat||c.img,horizonY*.30,horizonY*.14,skyShift);ctx.globalAlpha=1;}
  const m=A.bg_mid;
  if(m){const height=horizonY*CONFIG.bgMidHeight;drawRepeat(m,m.img,height,horizonY-height+H*.012,skyShift);}
}
function drawGround(){
  ctx.fillStyle=groundGradient;ctx.fillRect(0,horizonY,W,H-horizonY);
}

function createRoadRenderer(){
  const canvas=document.createElement('canvas');
  const gl=canvas.getContext('webgl',{alpha:true,antialias:false,depth:false,stencil:false,premultipliedAlpha:true,preserveDrawingBuffer:false});
  if(!gl)return null;
  try{
    const compile=(type,source)=>{
      const shader=gl.createShader(type);gl.shaderSource(shader,source);gl.compileShader(shader);
      if(!gl.getShaderParameter(shader,gl.COMPILE_STATUS))throw new Error('road shader');
      return shader;
    };
    const vertex=compile(gl.VERTEX_SHADER,'attribute vec2 position;varying vec2 uv;void main(){uv=(position+1.0)*.5;gl_Position=vec4(position,0.0,1.0);}');
    const fragment=compile(gl.FRAGMENT_SHADER,`
      precision highp float;
      varying vec2 uv;
      uniform sampler2D road,leftSide,rightSide;
      uniform vec2 screen;
      uniform float topY,horizon,depth,laneWidth,bend,travel,tile,roadA,roadB,textureHeight;
      void main(){
        float y=topY+(1.0-uv.y)*(screen.y-topY);
        float z=clamp(depth/max(.001,y-horizon),1.0,42.0);
        float t=(z-1.0)/41.0;
        float center=screen.x*.5+bend*t*t*screen.x*.33;
        float x=uv.x*screen.x;
        float left=center+roadB*laneWidth/z;
        float right=center+(roadA+roadB)*laneWidth/z;
        float v=(1.0+(1.0-mod(z+travel,tile)/tile)*(textureHeight-1.0)+.5)/(textureHeight+2.0);
        vec4 color;
        if(x<left)color=texture2D(leftSide,vec2(x/max(left,.001),v));
        else if(x>right)color=texture2D(rightSide,vec2((x-right)/max(screen.x-right,.001),v));
        else color=texture2D(road,vec2((x-left)/max(right-left,.001),v));
        gl_FragColor=vec4(color.rgb*color.a,color.a);
      }
    `);
    const program=gl.createProgram();gl.attachShader(program,vertex);gl.attachShader(program,fragment);gl.linkProgram(program);
    gl.deleteShader(vertex);gl.deleteShader(fragment);
    if(!gl.getProgramParameter(program,gl.LINK_STATUS))throw new Error('road program');
    gl.useProgram(program);
    const buffer=gl.createBuffer();gl.bindBuffer(gl.ARRAY_BUFFER,buffer);
    gl.bufferData(gl.ARRAY_BUFFER,new Float32Array([-1,-1,3,-1,-1,3]),gl.STATIC_DRAW);
    const attribute=gl.getAttribLocation(program,'position');gl.enableVertexAttribArray(attribute);gl.vertexAttribPointer(attribute,2,gl.FLOAT,false,0,0);
    const uniform={};
    for(const name of ['screen','topY','horizon','depth','laneWidth','bend','travel','tile','roadA','roadB','textureHeight'])uniform[name]=gl.getUniformLocation(program,name);
    const r=A.tex_road;
    const transparent=document.createElement('canvas');transparent.width=transparent.height=1;
    for(const [index,name,source] of [[0,'road',r.repeat],[1,'leftSide',r.shL||transparent],[2,'rightSide',r.shR||transparent]]){
      gl.activeTexture(gl.TEXTURE0+index);const texture=gl.createTexture();gl.bindTexture(gl.TEXTURE_2D,texture);
      gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_MIN_FILTER,gl.LINEAR);gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_MAG_FILTER,gl.LINEAR);
      gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_WRAP_S,gl.CLAMP_TO_EDGE);gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_WRAP_T,gl.CLAMP_TO_EDGE);
      gl.texImage2D(gl.TEXTURE_2D,0,gl.RGBA,gl.RGBA,gl.UNSIGNED_BYTE,source);
      gl.uniform1i(gl.getUniformLocation(program,name),index);
    }
    return {canvas,gl,draw(){
      if(gl.isContextLost())return false;
      const top=Math.floor(gy(zFar)),scale=Math.min(dpr,1.5),width=Math.max(1,Math.round(W*scale)),height=Math.max(1,Math.round((H-top)*scale));
      if(canvas.width!==width||canvas.height!==height){canvas.width=width;canvas.height=height;gl.viewport(0,0,width,height);}
      gl.uniform2f(uniform.screen,W,H);
      for(const [name,value] of Object.entries({topY:top,horizon:horizonY,depth:H*1.06-horizonY,laneWidth:laneW,bend:curve,travel:dist%CONFIG.roadTile,tile:CONFIG.roadTile,roadA:ROAD.a,roadB:ROAD.b,textureHeight:r.h}))gl.uniform1f(uniform[name],value);
      gl.drawArrays(gl.TRIANGLES,0,3);
      ctx.drawImage(canvas,0,top,W,H-top);return true;
    }};
  }catch(e){return null;}
}
let roadGLAttempted=false;
const roadFallback=document.createElement('canvas'),roadFallbackCtx=roadFallback.getContext('2d');
function drawRoadTex(){
  if(!roadGLAttempted){roadGLAttempted=true;roadRenderer=createRoadRenderer();}
  if(roadRenderer&&roadRenderer.draw())return;
  drawRoadCanvas();
}
function drawRoadCanvas(){
  const r=A.tex_road,P=CONFIG.roadTile,source=r.repeat||r.img,pad=r.repeat?1:0;
  const wL=ROAD.b,wR=ROAD.a+ROAD.b;
  const top=Math.floor(gy(zFar)),width=Math.min(720,Math.ceil(W)),height=roadRows.length;
  if(roadFallback.width!==width||roadFallback.height!==height){roadFallback.width=width;roadFallback.height=height;}
  const c=roadFallbackCtx;c.setTransform(width/W,0,0,height/(H-top),0,-top*height/(H-top));
  c.clearRect(0,top,W,H-top);
  for(const row of roadRows){
    const xL=pxf(wL,row.z),xR=pxf(wR,row.z);
    const phase=((row.z+dist)%P+P)%P;

    const sy=pad+(1-phase/P)*(r.h-1);
    if(r.shL&&xL>0)c.drawImage(r.shL,0,sy,r.shL.width,1,0,row.y,xL+.5,row.h);
    if(r.shR&&xR<W)c.drawImage(r.shR,0,sy,r.shR.width,1,xR-.5,row.y,W-xR+.5,row.h);
    c.drawImage(source,0,sy,r.w,1,xL,row.y,xR-xL,row.h);
  }
  ctx.drawImage(roadFallback,0,top,W,H-top);
}
function drawMist(){
  ctx.fillStyle=mistGradient;ctx.fillRect(0,horizonY-H*.06,W,H*.31);
}
function drawScenery(){
  const items=[];
  for(const o of scenery){const zr=o.zw-dist;if(zr>.9&&zr<zFar)items.push([zr,o]);}
  items.sort((a,b)=>b[0]-a[0]);
  for(const[zr,o]of items){
    if(o.kind==='vec'){drawScenicVec(o,zr);continue;}
    const dh=o.hW*yUnit/zr;
    if(dh<2.5)continue;
    sprite(o.rec,pxf(o.off,zr),gy(zr)+1,dh,clamp(1.18-zr/34,.3,1),o.flip);
  }
}
function drawGem(o,zr){
  const k=1/zr,h=1.5*BH*(o.gold?1.12:1)*yUnit*k;
  if(h<3)return;
  const x=pxf(o.lane,zr),gY=gy(zr);
  const bob=Math.sin(animT*2.4+o.ph)*.12;
  const hover=o.y+.28+bob;
  const cy=gY-hover*yUnit*k;
  ctx.fillStyle='rgba(70,40,10,'+(.22*Math.max(.2,1-hover*.5)).toFixed(3)+')';
  ctx.beginPath();ctx.ellipse(x,gY+h*.02,Math.max(2,h*.3),Math.max(1.2,h*.09),0,0,TAU);ctx.fill();
  const ang=(animT*170+o.ph*57.3)%360;
  const rec=A['b_'+BSEQ[Math.round(ang/45)%8]];
  const img=o.gold?rec.gold:rec.img,b=rec.box;
  const s=h/b.h,dw=b.w*s;
  ctx.drawImage(img,b.x,b.y,b.w,b.h,x-dw/2,cy-h/2,dw,h);
  o.sx=x;o.sy=cy-h/2;
  if(o.gold){sparkle(x+dw*.42,cy-h*.28,Math.max(2,h*.09));sparkle(x-dw*.45,cy+h*.1,Math.max(1.6,h*.07));}
}
function drawObstacle(o,zr){
  const k=1/zr,dh=o.hW*yUnit*k;
  if(dh<3)return;
  const x=pxf(o.lane,zr),y=gy(zr);
  ctx.fillStyle='rgba(70,40,10,.25)';
  ctx.beginPath();ctx.ellipse(x,y+dh*.01,Math.max(2,dh*.4),Math.max(1.4,dh*.13),0,0,TAU);ctx.fill();
  sprite(o.rec,x,y+1,dh,undefined,o.flip);
}
function drawGameplay(){
  const items=[];
  for(const b of bottles){if(b.collected)continue;const zr=b.zw-dist;if(zr>1.02&&zr<zFar)items.push([zr,0,b]);}
  for(const o of obst){const zr=o.zw-dist;if(zr>.95&&zr<zFar)items.push([zr,1,o]);}
  items.push([ZP,2,null]);
  items.sort((a,b)=>b[0]-a[0]);
  for(const it of items){
    if(it[1]===2)drawPlayer();
    else it[1]===0?drawGem(it[2],it[0]):drawObstacle(it[2],it[0]);
  }
}
function drawPlayer(){
  const k=1/ZP,ch=charHBase*k;
  const gx=pxf(player.laneX,ZP),footY=gy(ZP)-player.py*yUnit*k;
  const sr=Math.max(.35,1-player.py*.22);
  ctx.fillStyle='rgba(70,40,10,'+(.26*sr).toFixed(3)+')';
  ctx.beginPath();ctx.ellipse(gx,gy(ZP)+3,ch*.3*sr,ch*.085*sr,0,0,TAU);ctx.fill();
  if(player.invT>0&&Math.floor(animT*14)%2===0)return;
  if(USE_CHAR){
    let rec=player.hitT>0?A.c_hit:(player.onGround?A['c_run_'+(1+Math.floor(player.runPhase)%6)]:A.c_jump);
    if(!rec)rec=A.c_run_1;
    const b=rec.box,s=ch/b.h,dw=b.w*s;
    ctx.save();ctx.translate(gx,footY);ctx.rotate(player.lean*.15);
    ctx.drawImage(rec.img,b.x,b.y,b.w,b.h,-dw/2,-ch,dw,ch);
    ctx.restore();
  }else drawPlayerVec(gx,footY,ch);
}
function sparkle(x,y,r){
  ctx.save();ctx.translate(x,y);
  ctx.globalAlpha=.4+.5*Math.abs(Math.sin(animT*5+x*.13));
  ctx.fillStyle='#FFF3C4';
  ctx.fillRect(-r*.14,-r,r*.28,r*2);ctx.fillRect(-r,-r*.14,r*2,r*.28);
  ctx.rotate(Math.PI/4);
  ctx.fillRect(-r*.09,-r*.7,r*.18,r*1.4);ctx.fillRect(-r*.7,-r*.09,r*1.4,r*.18);
  ctx.restore();
}
function drawFx(){
  for(const p of dusts){
    ctx.globalAlpha=Math.max(0,1-p.t/p.life)*.5;
    ctx.fillStyle='#D9C98F';
    ctx.beginPath();ctx.arc(p.x,p.y,p.r*(1+p.t*2.2),0,TAU);ctx.fill();
  }
  ctx.globalAlpha=1;
  for(const p of parts){
    const a=Math.max(0,1-p.t/p.life);
    ctx.globalAlpha=a;
    if(p.ring){ctx.strokeStyle='#8F9CFF';ctx.lineWidth=2.5;
      ctx.beginPath();ctx.arc(p.x,p.y,8+(1-a)*42,0,TAU);ctx.stroke();}
    else{ctx.fillStyle=p.c;ctx.beginPath();ctx.arc(p.x,p.y,p.r,0,TAU);ctx.fill();}
  }
  ctx.globalAlpha=1;
  const fs=Math.min(26,Math.max(18,H*.032));
  ctx.font='900 '+fs+'px '+getComputedStyle(document.body).fontFamily;
  ctx.textAlign='center';ctx.textBaseline='middle';
  if(ctx.direction!==undefined)ctx.direction='ltr';
  for(const p of pops){
    const a=Math.max(0,1-p.t/.95);
    ctx.globalAlpha=a;
    ctx.lineWidth=fs*.22;ctx.strokeStyle='#FFF6E7';ctx.lineJoin='round';
    ctx.strokeText(p.txt,p.x,p.y);
    ctx.fillStyle=p.bad?'#B3341B':(p.gold?'#B45309':'#4338CA');
    ctx.fillText(p.txt,p.x,p.y);
  }
  ctx.globalAlpha=1;
}
function render(){

  skyShift=-curve*W*.12;
  ctx.save();
  if(shakeT>0){const m=shakeT*10;ctx.translate(rand(-m,m),rand(-m,m));}
  drawBG();
  drawGround();
  if(A.tex_road)drawRoadTex();else{drawPathVec();drawDashesVec();}
  drawScenery();
  drawMist();
  drawGameplay();
  drawFx();
  ctx.restore();
  if(flashT>0){ctx.fillStyle='rgba(255,110,50,'+(flashT*.5).toFixed(3)+')';ctx.fillRect(0,0,W,H);}
}


function mtnY(x,amp,base,pw,sA,sB){
  const mx=x+skyShift*pw;
  const a=Math.pow(Math.abs(Math.sin(mx*.0052+sA)),.8)*.7+Math.abs(Math.sin(mx*.0141+sB))*.3;
  return base-a*amp;
}
function mountainLayer(color,amp,base,pw,sA,sB){
  ctx.fillStyle=color;ctx.beginPath();ctx.moveTo(-6,horizonY+8);
  for(let x=-6;x<=W+16;x+=14)ctx.lineTo(x,mtnY(x,amp,base,pw,sA,sB));
  ctx.lineTo(W+16,horizonY+8);ctx.closePath();ctx.fill();
}
function drawSun(){
  const sx=W*.5+skyShift*.55,sy=horizonY*.55,sr=Math.min(H*.11,W*.09);
  ctx.fillStyle='#FFF6DC';ctx.beginPath();ctx.arc(sx,sy,sr,0,TAU);ctx.fill();
  ctx.strokeStyle='rgba(255,246,220,.45)';ctx.lineWidth=Math.max(2,sr*.12);
  ctx.beginPath();ctx.arc(sx,sy,sr*1.32,0,TAU);ctx.stroke();
}
function drawMountainsVec(){
  mountainLayer('#E5783F',H*.17,horizonY-H*.015,.8,1.7,.4);
  mountainLayer('#C05228',H*.11,horizonY-H*.004,1.15,4.2,2.9);
  mountainLayer('#8F4A22',H*.035,horizonY+H*.004,1.5,9.1,5.3);
}
function drawPathVec(){
  const N=22,hw=1.75,hw2=1.98,L=[],R=[],L2=[],R2=[];
  for(let i=0;i<=N;i++){
    const t=i/N,z=zFar*Math.pow(zNear/zFar,t);
    L.push([pxf(-hw,z),gy(z)]);R.push([pxf(hw,z),gy(z)]);
    L2.push([pxf(-hw2,z),gy(z)]);R2.push([pxf(hw2,z),gy(z)]);
  }
  const poly=p=>{ctx.beginPath();ctx.moveTo(p[0][0],p[0][1]);for(let i=1;i<p.length;i++)ctx.lineTo(p[i][0],p[i][1]);ctx.closePath();ctx.fill();};
  ctx.fillStyle='#EAC58C';poly(R.concat(L.slice().reverse()));
  ctx.fillStyle='#CE9E5B';poly(R.concat(R2.slice().reverse()));poly(L.concat(L2.slice().reverse()));
}
function drawDashesVec(){
  const sp=3.2,dl=.55,k0=Math.ceil((dist+zNear)/sp),k1=k0+Math.ceil(zFar/sp)+1;
  ctx.fillStyle='#FFF1D2';
  for(let k=k0;k<=k1;k++){
    const zr=k*sp-dist;
    if(zr<zNear+.2||zr>zFar-3)continue;
    const z2=zr+dl,zm=zr+dl/2,a=clamp((zFar-3-zr)/10,0,1);
    if(a<.03)continue;
    const y=gy(zm),hD=Math.max(1,gy(zr)-gy(z2));
    for(const ln of[-.5,.5]){
      const x=pxf(ln,zm),wD=Math.max(1.5,laneW*.05/zm);
      ctx.globalAlpha=a;ctx.fillRect(x-wD/2,y-hD/2,wD,hD);
    }
  }
  ctx.globalAlpha=1;
}
function drawScenicVec(o,zr){
  const k=1/zr,x=pxf(o.off,zr),y=gy(zr);
  const m=clamp((zr-13)/26,0,1);
  const col=mix(TREE_COLORS[o.ci],MIST,m*.75);
  const s=Math.min(H*.24,W*.2)*o.s*k;
  if(s<2.5)return;
  if(o.kind==='vec'&&Math.random()===2)return;
  ctx.fillStyle=col;
  if(s>H*.02&&o.s>1.05){
    ctx.fillRect(x-s*.06,y-s*.2,s*.12,s*.2);
    const tiers=[[.18,.86,.4],[.42,.66,.32],[.62,.44,.34]];
    for(const t of tiers){
      ctx.beginPath();ctx.moveTo(x-s*t[1]/2,y-s*t[0]);
      ctx.lineTo(x+s*t[1]/2,y-s*t[0]);ctx.lineTo(x,y-s*(t[0]+t[2]));ctx.closePath();ctx.fill();
    }
  }else{
    ctx.beginPath();
    ctx.ellipse(x,y-s*.16,s*.32,s*.19,0,0,TAU);
    ctx.ellipse(x-s*.2,y-s*.1,s*.2,s*.14,0,0,TAU);
    ctx.ellipse(x+s*.2,y-s*.1,s*.2,s*.14,0,0,TAU);
    ctx.fill();
  }
}
function drawPlayerVec(gx,footY,ch){
  const u=ch/100,run=player.runPhase,legL=u*25;
  ctx.save();ctx.translate(gx,footY);ctx.rotate(player.lean*.15);
  for(const s of[-1,1]){
    const ang=player.onGround?Math.sin(run+(s>0?0:Math.PI))*.62:s*.18-.3;
    ctx.save();ctx.translate(s*u*13,-legL+u*4);ctx.rotate(ang);
    ctx.fillStyle='#2B5BAA';
    ctx.beginPath();ctx.roundRect?ctx.roundRect(-u*6.5,-u*2,u*13,legL,u*6.5):ctx.rect(-u*6.5,-u*2,u*13,legL);ctx.fill();
    ctx.restore();
  }
  const by=-legL-u*31;
  ctx.fillStyle='#3D7BDC';
  ctx.beginPath();ctx.ellipse(0,by,u*33,u*31,0,0,TAU);ctx.fill();
  const fh=u*36*(player.onGround?1:1.28);
  const layers=[['#F4772E',1],['#FFB03D',.62],['#FFE9A6',.34]];
  for(let i=0;i<3;i++){
    const hh=fh*layers[i][1]*(1+.08*Math.sin(animT*11+i)),ww=u*26*layers[i][1];
    const sway=Math.sin(animT*7+i)*u*2.6-player.lean*u*5;
    ctx.fillStyle=layers[i][0];
    ctx.beginPath();ctx.moveTo(-ww/2,by-u*27);
    ctx.bezierCurveTo(-ww/2,by-u*27-hh*.4,-ww*.16+sway,by-u*27-hh*.62,sway,by-u*27-hh);
    ctx.bezierCurveTo(ww*.16+sway,by-u*27-hh*.62,ww/2,by-u*27-hh*.4,ww/2,by-u*27);
    ctx.closePath();ctx.fill();
  }
  ctx.restore();
}


function updateHUD(){
  scoreVal.textContent=fa(score);
  levelFill.style.width=(clamp(levelProg/LEVEL_STEP,0,1)*100)+'%';
  levelTag.textContent=G.t('level',{n:fa(level)});
}
let toastTO=null;
function toast(msg){
  const el=$('#toast');el.textContent=msg;el.classList.add('show');
  clearTimeout(toastTO);toastTO=setTimeout(()=>el.classList.remove('show'),2200);
}
const startOverlay=$('#startOverlay');
function startGame(){
  if(!assetsReady){void loadAssets();return;}G.post('start');lives=3;updateLives();document.getElementById('lives').classList.add('life-intro');setTimeout(()=>document.getElementById('lives').classList.remove('life-intro'),1000);
  SFX.unlock();SFX.click();
  startOverlay.classList.remove('show');
  startOverlay.inert=true;startOverlay.setAttribute('aria-hidden','true');
  $('#startBtn').blur();
  root.classList.add('playing');
  bottles.length=0;obst.length=0;parts.length=0;dusts.length=0;pops.length=0;
  score=0;level=1;levelProg=0;playT=0;
  speed=CONFIG.initialSpeed;targetSpeed=CONFIG.initialSpeed;
  player.lane=0;player.laneX=0;player.py=0;player.vy=0;player.onGround=true;player.lean=0;
  player.hitT=0;player.invT=0;shakeT=0;flashT=0;hintShown=false;
  nextPatternDist=dist+26;nextObst=dist+55;
  updateHUD();
  state='running';
}
 $('#startBtn').addEventListener('click',startGame);
/* ---------------- Pause ---------------- */
const pauseOverlay=$('#pauseOverlay');
function setPaused(on){
  if(on&&state==='running'){state='paused';pauseOverlay.classList.add('show');$('#resumeBtn').focus();}
  else if(!on&&state==='paused'){state='running';pauseOverlay.classList.remove('show');}
}
$('#pauseBtn').addEventListener('click',()=>setPaused(true));
$('#resumeBtn').addEventListener('click',()=>setPaused(false));
document.addEventListener('visibilitychange',()=>{if(document.hidden)setPaused(true);});
addEventListener('blur',()=>setPaused(true));
addEventListener('keydown',e=>{if(e.key==='p'||e.key==='P'||e.key==='Escape')setPaused(state==='running');});
const soundBtn=$('#soundBtn');
soundBtn.addEventListener('click',()=>{
  const m=SFX.toggle();
  soundBtn.classList.toggle('muted',m);
  if(!m)SFX.click();
});
addEventListener('pointerdown',()=>SFX.unlock());



resize();
updateHUD();
 best=G.best();$('#bestLine').textContent=best>0?G.t('yourBest',{n:fa(best)}):G.t('firstRun');
const startBtn=$('#startBtn');
void loadAssets();

let last=performance.now();
requestAnimationFrame(function frame(ts){
  const dt=clamp((ts-last)/1000,0,.05);last=ts;
  update(dt);render();
  requestAnimationFrame(frame);
});
})();
