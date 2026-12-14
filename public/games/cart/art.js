import {renderStore} from './store-scene.js';
import {EXIT,route,traffic,project,playfieldTransform,exitUnlocked,selectFiveProducts,randomUnit} from './game.js';
import {catalog,productCanvas} from './products.js';
export {catalog};

const $=s=>document.querySelector(s);
const G=window.PipGameRuntime,Pip=window.PipMascot;
export const products=catalog.slice(0,5);
const originals=[],fakes=[],atlas=new Image(),store=new Image(),cartFrames={};
let storeDecoded=false;
const assetUrl=file=>new URL(file,import.meta.url).href;
function whenReady(image){
 if(image.complete&&image.naturalWidth)return Promise.resolve(image);
 return new Promise((resolve,reject)=>{
  const timer=setTimeout(()=>fail(),20000);
  const ok=()=>{cleanup();resolve(image)};
  const fail=()=>{cleanup();reject(new Error('image'))};
  const cleanup=()=>{clearTimeout(timer);image.removeEventListener('load',ok);image.removeEventListener('error',fail)};
  image.addEventListener('load',ok);
  image.addEventListener('error',fail);
 });
}
const atlasReady=whenReady(atlas),storeReady=whenReady(store);
atlas.src=assetUrl('assets/sprites.webp');store.src=assetUrl('assets/floor.webp');
storeReady.then(()=>{storeDecoded=true}).catch(()=>{});
function loadImage(file){const image=new Image();const ready=whenReady(image);image.src=assetUrl(file);return ready}
// Trim a decoy picture to its visible pixels and fit it into a 180x260 sprite.
function prepare(source){
 const nw=source.naturalWidth||source.width,nh=source.naturalHeight||source.height;
 const result=document.createElement('canvas');result.width=180;result.height=260;
 const out=result.getContext('2d');
 if(!nw||!nh)return result;
 let left=0,top=0,width=nw,height=nh;
 try{
  const scratch=document.createElement('canvas');scratch.width=nw;scratch.height=nh;
  const g=scratch.getContext('2d',{willReadFrequently:true});
  g.drawImage(source,0,0);
  const data=g.getImageData(0,0,nw,nh).data;
  let minX=nw,minY=nh,maxX=0,maxY=0,found=false;
  for(let y=0;y<nh;y++)for(let x=0;x<nw;x++)if(data[(y*nw+x)*4+3]>20){found=true;if(x<minX)minX=x;if(y<minY)minY=y;if(x>maxX)maxX=x;if(y>maxY)maxY=y}
  if(found){left=minX;top=minY;width=maxX-minX+1;height=maxY-minY+1}
 }catch{/* keep the full frame */}
 const fit=Math.min(176/width,252/height),dw=width*fit,dh=height*fit;
 out.drawImage(source,left,top,width,height,(180-dw)/2,(260-dh)/2,dw,dh);
 return result;
}
async function eachLimited(items,limit,fn){
 let next=0;
 async function run(){while(next<items.length){const index=next++;await fn(items[index],index)}}
 await Promise.all(Array.from({length:Math.min(limit,items.length)},run));
}
export function selectProducts(random=randomUnit){
 const picks=selectFiveProducts(random,catalog.length,[]).map(i=>catalog[i]);
 products.splice(0,5,...picks);document.querySelectorAll('[data-product]').forEach(c=>renderProduct(c,+c.dataset.product));
}
export const productName=p=>p.name[G.lang]||p.name.en;
function productSprite(index){return originals[catalog.indexOf(products[index])]}
export function renderProduct(c,index){c.width=180;c.height=260;const context=c.getContext('2d');context.clearRect(0,0,180,260);const image=productSprite(index);if(image)context.drawImage(image,0,0)}
export function boardPoint(p){const q=project(p),layout=boardLayout();return {...q,x:layout.translateX+q.x*layout.scale,y:layout.translateY+q.y*layout.scale,scale:q.scale*layout.scale}}
let routeCacheKey='',routeCache=[];
function guideRoute(player,destination,complete){const key=`${player.x},${player.y}:${destination.x},${destination.y}:${complete}`;if(key!==routeCacheKey){routeCacheKey=key;routeCache=route(player,destination,complete)}return routeCache}
const canvas=$('#board'),ctx=canvas.getContext('2d'),reduced=matchMedia('(prefers-reduced-motion: reduce)').matches;
let cachedBoardLayout=null;
export function invalidateBoardLayout(){cachedBoardLayout=null}
// The canvas is exactly the board area (between HUD and dock), so the whole store image just has to fit it.
export function boardLayout(){
 if(cachedBoardLayout)return cachedBoardLayout;
 return cachedBoardLayout=playfieldTransform(canvas.height,6,canvas.height-6);
}

/* ---------------------------------------------------------------- Pip in a shopping cart (drawn, no sprite sheet) */
const INK='#1d1466';
function wire(g,x1,y1,x2,y2,w=2.5){g.strokeStyle='rgba(224,228,255,.75)';g.lineWidth=w;g.beginPath();g.moveTo(x1,y1);g.lineTo(x2,y2);g.stroke()}
function wheel(g,x,y){
 g.strokeStyle='#8d94c4';g.lineWidth=5;g.beginPath();g.moveTo(x,y-14);g.lineTo(x,y-2);g.stroke();
 g.fillStyle='#14122b';g.strokeStyle=INK;g.lineWidth=4;g.beginPath();g.ellipse(x,y+6,19,15,0,0,Math.PI*2);g.fill();g.stroke();
 g.fillStyle='#c9ceff';g.beginPath();g.ellipse(x,y+6,7,6,0,0,Math.PI*2);g.fill();
}
function basket(g,pts,top){
 const [a,b,c,d]=pts;
 const grad=g.createLinearGradient(0,top,0,top+90);grad.addColorStop(0,'#7c6dff');grad.addColorStop(1,'#3b2db0');
 g.beginPath();g.moveTo(...a);g.lineTo(...b);g.lineTo(...c);g.lineTo(...d);g.closePath();
 g.fillStyle=grad;g.fill();g.save();g.clip();
 for(let i=1;i<6;i++){const t=i/6;wire(g,a[0]+(b[0]-a[0])*t,a[1],d[0]+(c[0]-d[0])*t,d[1])}
 for(let i=1;i<3;i++){const y=a[1]+(d[1]-a[1])*i/3;wire(g,a[0],y,b[0],y)}
 g.restore();
 g.strokeStyle=INK;g.lineWidth=6;g.lineJoin='round';g.beginPath();g.moveTo(...a);g.lineTo(...b);g.lineTo(...c);g.lineTo(...d);g.closePath();g.stroke();
 g.strokeStyle='#c9ceff';g.lineWidth=8;g.lineCap='round';g.beginPath();g.moveTo(a[0]+4,a[1]+1);g.lineTo(b[0]-4,b[1]+1);g.stroke();
}
function bumper(g,x1,x2,y){g.fillStyle='#2a1b8c';g.strokeStyle=INK;g.lineWidth=4;g.beginPath();g.roundRect(x1,y,x2-x1,13,6);g.fill();g.stroke()}
async function buildCart(view,pose){
 const key=view+'/'+pose,c=document.createElement('canvas');c.width=260;c.height=250;
 const g=c.getContext('2d'),flip=view==='right';
 const pipView=view==='right'?'left':view==='down'?'front':view==='up'?'back':view;
 const pip=await Pip.canvas({view:pipView,pose},210);
 g.save();if(flip){g.translate(260,0);g.scale(-1,1)}
 g.drawImage(pip,130-pip.width/2,view==='left'||view==='right'?-4:-8);
 if(pipView==='left'){
  basket(g,[[40,122],[216,122],[196,198],[62,198]],122);
  g.strokeStyle=INK;g.lineWidth=14;g.lineCap='round';g.beginPath();g.moveTo(214,124);g.lineTo(238,90);g.lineTo(254,90);g.stroke();
  g.strokeStyle='#f472b6';g.lineWidth=8;g.beginPath();g.moveTo(214,124);g.lineTo(238,90);g.lineTo(254,90);g.stroke();
  bumper(g,60,196,198);wheel(g,86,228);wheel(g,180,228);
 }else{
  if(view==='up'){
   basket(g,[[34,120],[226,120],[208,198],[52,198]],120);
   g.strokeStyle=INK;g.lineWidth=15;g.lineCap='round';g.beginPath();g.moveTo(26,96);g.lineTo(234,96);g.stroke();
   g.strokeStyle='#f472b6';g.lineWidth=9;g.beginPath();g.moveTo(26,96);g.lineTo(234,96);g.stroke();
   g.strokeStyle=INK;g.lineWidth=8;g.beginPath();g.moveTo(40,98);g.lineTo(46,122);g.moveTo(220,98);g.lineTo(214,122);g.stroke();
  }else basket(g,[[36,118],[224,118],[206,198],[54,198]],118);
  bumper(g,58,202,198);wheel(g,66,228);wheel(g,194,228);
 }
 g.restore();
 cartFrames[key]=c;
}
export async function buildCarts(){
 await Promise.all([buildCart('down','idle'),buildCart('left','idle'),buildCart('right','idle'),buildCart('up','idle'),buildCart('down','cheer')]);
}
function playerSprite(frame,x,y,layout,flip){
 const c=cartFrames[frame];if(!c)return;
 const height=128,width=height*c.width/c.height;
 ctx.save();ctx.translate(x,y);
 ctx.beginPath();ctx.ellipse(0,3,width*.4,9,0,0,Math.PI*2);ctx.fillStyle='#1d1466dd';ctx.fill();ctx.strokeStyle='#a5b4ff';ctx.lineWidth=2/layout.scale;ctx.stroke();
 ctx.shadowColor='#c9ceff';ctx.shadowBlur=18/layout.scale;
 ctx.drawImage(c,-width/2,-height+5,width,height);ctx.restore();
}
function sprite(index,x,y,size,flip=false){if(!atlas.naturalWidth)return;const cw=atlas.naturalWidth/4,ch=atlas.naturalHeight/2;ctx.save();ctx.translate(x,y);if(flip)ctx.scale(-1,1);ctx.drawImage(atlas,index%4*cw,Math.floor(index/4)*ch,cw,ch,-size/2,-size,size,size);ctx.restore()}
function shadow(x,y,w){ctx.fillStyle='#0007';ctx.beginPath();ctx.ellipse(x,y,w,w*.27,0,0,Math.PI*2);ctx.fill()}
function glow(x,y,color,size){const g=ctx.createRadialGradient(x,y,0,x,y,size);g.addColorStop(0,color);g.addColorStop(1,'transparent');ctx.fillStyle=g;ctx.fillRect(x-size,y-size,size*2,size*2)}
const coinGlowCanvas=document.createElement('canvas');coinGlowCanvas.width=128;coinGlowCanvas.height=128;{const g=coinGlowCanvas.getContext('2d'),gradient=g.createRadialGradient(64,64,1,64,64,64);gradient.addColorStop(0,'rgba(255,242,142,.95)');gradient.addColorStop(.22,'rgba(255,204,36,.66)');gradient.addColorStop(1,'rgba(255,176,0,0)');g.fillStyle=gradient;g.fillRect(0,0,128,128)}
function generic(p,i){const q=project(p),image=fakes[(p.kind??i+1)-1];shadow(q.x,q.y,19.2*q.scale);if(image){ctx.save();ctx.shadowColor='#dcefff';ctx.shadowBlur=3;ctx.drawImage(image,q.x-38.4*q.scale,q.y-110.4*q.scale,76.8*q.scale,111.6*q.scale);ctx.restore()}}
const FONT=()=>G.rtl?"IRANSansX,Tahoma,sans-serif":"system-ui,sans-serif";
export function draw(game,time){ctx.clearRect(0,0,1080,canvas.height);ctx.fillStyle='#0b0a2e';ctx.fillRect(0,0,1080,canvas.height);ctx.save();const layout=boardLayout();ctx.translate(layout.translateX,layout.translateY);ctx.scale(layout.scale,layout.scale);ctx.beginPath();ctx.rect(25*1080/941,0,891*1080/941,1430*1080/941);ctx.clip();if(storeDecoded){const background=renderStore(store);if(background)ctx.drawImage(background,0,0)}const complete=exitUnlocked(game.collected);
 if(complete||game.target){const destination=complete?EXIT:game.target,path=guideRoute(game.player,destination,complete);ctx.save();ctx.beginPath();path.forEach((p,i)=>{const q=project(p);i?ctx.lineTo(q.x,q.y):ctx.moveTo(q.x,q.y)});const routePulse=reduced?1:.38+.62*(.5+.5*Math.sin(time*Math.PI*2/.62));ctx.globalAlpha=complete?routePulse:.84;ctx.strokeStyle=complete?'#ffe747':'#57ffb5';ctx.lineWidth=complete?8:5;ctx.setLineDash(complete?[5,12]:[4,13]);if(complete){ctx.lineDashOffset=-time*30;ctx.shadowColor='#fff23a';ctx.shadowBlur=25}ctx.stroke();ctx.restore();ctx.setLineDash([]);const q=project(destination);glow(q.x,q.y,complete?'#fff23a99':'#4fff9a55',complete?105:85)}
 game.coins.forEach((p,i)=>{const q=project(p),bob=0,pulse=reduced?.9:.15+.85*(.5+.5*Math.sin(time*Math.PI*2/1.05)),radius=(60+8*pulse)*q.scale;ctx.save();ctx.globalAlpha=.72+.28*pulse;ctx.drawImage(coinGlowCanvas,q.x-radius,q.y-12-radius,radius*2,radius*2);ctx.shadowColor='#ffd744';ctx.shadowBlur=18+22*pulse;sprite(6,q.x,q.y+bob,54.6*q.scale);ctx.restore()});
 // Draw actors from the back to the front of the scene.
 const actors=game.generic.map((p,i)=>({y:p.y,paint:()=>generic(p,i)}));
 traffic(game.collected,game.trafficTime,game.tuning).forEach((p,i)=>actors.push({y:p.y,paint:()=>{const q=project(p);shadow(q.x,q.y,32.4*q.scale);sprite(i===1?5:4,q.x,q.y,98.4*q.scale,i===2)}}));
 if(!complete&&game.target){const t=game.target,q=project(t),pulse=reduced?1:1+Math.sin(time*4.5)*.2,beacon=reduced?1:.35+.65*(.5+.5*Math.sin(time*Math.PI*2/1.05));actors.push({y:t.y,paint:()=>{ctx.save();ctx.globalAlpha=beacon;glow(q.x,q.y-45,'#38edff',115*pulse);ctx.beginPath();ctx.ellipse(q.x,q.y,38,14,0,0,Math.PI*2);ctx.strokeStyle='#e1ffff';ctx.lineWidth=7;ctx.shadowColor='#42eaff';ctx.shadowBlur=26;ctx.stroke();ctx.restore();if(productSprite(game.collected))ctx.drawImage(productSprite(game.collected),q.x-62.8*q.scale,q.y-181.9*q.scale,125.6*q.scale,181.9*q.scale)}})}
 const p=visualPosition(game);actors.push({y:p.y+.01,paint:()=>{const q=project(p);shadow(q.x,q.y,28*q.scale);const frame=game.status==='collecting'?'down/cheer':game.facing==='up'?'up/idle':game.facing==='left'?'left/idle':game.facing==='right'?'right/idle':'down/idle';ctx.save();playerSprite(frame,q.x,q.y,layout);ctx.restore()}});actors.sort((a,b)=>a.y-b.y).forEach(a=>a.paint());
 game.pickups=game.pickups.filter(f=>game.time-f.at<1.25);game.pickups.forEach(f=>{const age=game.time-f.at,q=project(f);ctx.globalAlpha=1-age/1.25;ctx.fillStyle='#ff94a5';ctx.font=`bold 33px ${FONT()}`;ctx.textAlign='center';ctx.fillText('−'+G.fmt(f.amount??game.tuning.wrongCredit),q.x,q.y-90-age*40);ctx.globalAlpha=1});ctx.restore();
}
export function visualPosition(game){return game.moving?{x:game.from.x+(game.to.x-game.from.x)*game.progress,y:game.from.y+(game.to.y-game.from.y)*game.progress}:game.player}
export async function loadAssets(onProgress=()=>{}){
 let done=0;const total=3+catalog.length+14,tick=()=>{done++;onProgress(Math.min(1,done/total))};
 await Promise.all([atlasReady,storeReady]);tick();tick();
 storeDecoded=store.naturalWidth>0;
 await buildCarts();tick();
 await eachLimited(catalog,3,async(product,index)=>{originals[index]=await productCanvas(product.id);tick()});
 await eachLimited(Array.from({length:14},(_,i)=>`assets/decoys/item-${i+1}.webp`),3,async(file,index)=>{fakes[index]=prepare(await loadImage(file));tick()});
 document.querySelectorAll('[data-product]').forEach(c=>renderProduct(c,+c.dataset.product));
}
