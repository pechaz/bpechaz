import {NETWORK_MAP,COLUMNS,ROWS,EDGES,edgeKey,coordinate,nodeAt,ENTRY,GATE,perspectivePoint} from './navigation.js';
import {GAMEPLAY_TUNING} from './config.js';
export const MAP=NETWORK_MAP;
export function groundPoint(p){return perspectivePoint(coordinate(COLUMNS,p.x),coordinate(ROWS,p.y))}
export function project(p){const q=groundPoint(p),scale=1080/941;return {x:q.x*scale,y:q.y*scale,scale:.70}}
export function playfieldTransform(stageHeight,safeTop=400,safeBottom=stageHeight-335){
 const mapScale=1080/941,cropLeft=25*mapScale,cropTop=0,cropWidth=891*mapScale,cropHeight=1430*mapScale,available=Math.max(1,safeBottom-safeTop),scale=Math.min(1080/cropWidth,available/cropHeight),top=safeTop+(available-cropHeight*scale)/2;
 return {scale,translateX:(1080-cropWidth*scale)/2-cropLeft*scale,translateY:top-cropTop*scale,top,bottom:top+cropHeight*scale};
}
// Labels are i18n keys (see strings.js). Every numerical gameplay calibration lives in config.js.
export const DIFFICULTY=['calm','calm','busy','crowded','final'].map(label=>({label}));
export function resolveGameplayTuning(overrides={}){
 const value={...GAMEPLAY_TUNING,...overrides};
 if(value.maxCredit<=0||value.initialCredit>value.maxCredit)throw new RangeError('Invalid gameplay tuning: credit bounds');
 for(const key of ['initialCredit','maxCredit','targetCredit','targetScore','coinCredit','coinScore','wrongCredit','wrongScore','movingObstacleSlowSeconds','movementSpeed','slowedMovementSpeed','countdownSeconds','pickupAnimationSeconds','targetMaxDistance','lastTargetExitDistance'])if(!Number.isFinite(value[key])||value[key]<0)throw new RangeError(`Invalid gameplay tuning: ${key}`);
 for(const key of ['targetMinSteps','targetMinDistance','burnMultipliers','hazardCounts','patrolSpeedMultipliers'])if(!Array.isArray(value[key])||value[key].length!==5||value[key].some(n=>!Number.isFinite(n)||n<0))throw new RangeError(`Invalid gameplay tuning: ${key}`);
 return Object.freeze({...value,targetMinSteps:Object.freeze([...value.targetMinSteps]),targetMinDistance:Object.freeze([...value.targetMinDistance]),burnMultipliers:Object.freeze([...value.burnMultipliers]),hazardCounts:Object.freeze([...value.hazardCounts]),patrolSpeedMultipliers:Object.freeze([...value.patrolSpeedMultipliers])});
}
export function difficulty(collected,tuning=GAMEPLAY_TUNING){const index=Math.min(4,Math.max(0,collected));return {label:DIFFICULTY[index].label,drain:tuning.burnMultipliers[index],carts:tuning.hazardCounts[index],patrolSpeed:tuning.patrolSpeedMultipliers[index],slowSeconds:tuning.movingObstacleSlowSeconds}}
let patrolPaths;
export function traffic(collected,phase,tuning=GAMEPLAY_TUNING){patrolPaths??=[route(nodeAt(165,355),nodeAt(165,878)),route(nodeAt(780,355),nodeAt(780,878)),route(nodeAt(260,476),nodeAt(681,476))];return patrolPaths.slice(0,difficulty(collected,tuning).carts).filter(p=>p.length).map((path,i)=>{const f=(Math.sin(phase*(1-i*.08))*.5+.5)*(path.length-1),n=Math.floor(f),a=path[n],b=path[Math.min(n+1,path.length-1)];return {x:a.x+(b.x-a.x)*(f-n),y:a.y+(b.y-a.y)*(f-n)}})}
export const EXIT=GATE;
export const TARGET_SKU_COUNT=5;
export function exitUnlocked(collected){return collected>=TARGET_SKU_COUNT}
export function winsAtExit(player,collected){return exitUnlocked(collected)&&player.x===EXIT.x&&player.y===EXIT.y}
export function gameOutcome(player,collected,credit){if(credit<=0)return 'loss';return winsAtExit(player,collected)?'win':null}
export const START=ENTRY;
export const DIRS={up:{x:0,y:-1},down:{x:0,y:1},left:{x:-1,y:0},right:{x:1,y:0}};
export function walkable(x,y,unlocked=false){return Number.isInteger(x)&&Number.isInteger(y)&&MAP[y]?.[x]==='0'&&(unlocked||x!==EXIT.x||y!==EXIT.y||(x===START.x&&y===START.y))}
export function canTravel(from,to,unlocked=false){return Math.abs(from.x-to.x)+Math.abs(from.y-to.y)===1&&walkable(from.x,from.y,unlocked)&&walkable(to.x,to.y,unlocked)&&EDGES.has(edgeKey(from,to))}
// Keep the current heading when buffered input is not yet legal; this makes
// turns responsive at intersections without allowing wall input to stop motion.
export function chooseDirection(player,current,wanted,unlocked=false){
 const can=dir=>Boolean(dir&&DIRS[dir]&&canTravel(player,{x:player.x+DIRS[dir].x,y:player.y+DIRS[dir].y},unlocked));
 if(can(wanted))return wanted;
 if(can(current))return current;
 // Follow a sole forward bend in the drawn aisle. Do not reverse at a dead end.
 const reverse={up:'down',down:'up',left:'right',right:'left'}[current];
 const turns=Object.keys(DIRS).filter(dir=>dir!==reverse&&can(dir));
 return current&&turns.length===1?turns[0]:null;
}
export function requestDirection(game,dir){
 if(!DIRS[dir])return false;
 // A slightly late swipe may arrive just after crossing a junction. Retrace
 // the short travelled section, then consume the buffered turn at the node.
 // Never snap through a shelf or change the position instantaneously.
 if(game.returningToTurn&&game.wanted===dir)return true;
 game.wanted=dir;
 const perpendicular=game.direction&&DIRS[dir].x*DIRS[game.direction].x+DIRS[dir].y*DIRS[game.direction].y===0;
 if(game.moving&&!game.returningToTurn&&perpendicular&&game.progress>0){
  const a=project(game.from),b=project(game.to),length=Math.hypot(b.x-a.x,b.y-a.y);
  const turn={x:game.from.x+DIRS[dir].x,y:game.from.y+DIRS[dir].y};
  const upcoming={x:game.to.x+DIRS[dir].x,y:game.to.y+DIRS[dir].y};
  if(game.progress*length<=Math.min(48,length*.35)&&canTravel(game.from,turn,exitUnlocked(game.collected))&&!canTravel(game.to,upcoming,exitUnlocked(game.collected))){
   [game.from,game.to]=[game.to,game.from];game.progress=1-game.progress;
   game.direction={up:'down',down:'up',left:'right',right:'left'}[game.direction];game.facing=game.direction;game.returningToTurn=true;
   return true;
  }
 }
 const opposite={up:'down',down:'up',left:'right',right:'left'}[game.direction];
 if(game.moving&&dir===opposite&&canTravel(game.to,game.from,exitUnlocked(game.collected))){
  [game.from,game.to]=[game.to,game.from];game.progress=1-game.progress;game.direction=dir;game.facing=dir;game.wanted=null;game.returningToTurn=false;game.reversing=false;
 }
 return true;
}
export function advanceTraversal(game,delta){
 if(!game.moving)return false;
 game.progress=Math.min(1,game.progress+Math.max(0,delta));
 if(game.progress<1)return false;
 game.player={...game.to};game.returningToTurn=false;game.moving=false;game.progress=0;game.reversing=false;return true;
}
export function applyWrongPickup(game){game.credit=Math.max(0,game.credit-game.tuning.wrongCredit);game.mistakes++;return game.credit===0}
export function drainCredit(credit,seconds,multiplier){return Math.max(0,credit-Math.max(0,seconds)*multiplier)}
export function awardCredit(credit,reward,tuning){return Math.min(tuning.maxCredit,credit+Math.max(0,reward))}
export function onGreenPath(p){const x=Math.floor(p.x),y=Math.floor(p.y),fx=p.x-x,fy=p.y-y;if(fx>1e-7&&fy>1e-7)return false;if(fx>1e-7)return canTravel({x,y},{x:x+1,y},true);if(fy>1e-7)return canTravel({x,y},{x,y:y+1},true);return walkable(Math.round(p.x),Math.round(p.y),true)}
function distances(from,unlocked=false,to=null){const queue=[from],seen=new Map([[`${from.x},${from.y}`,{point:from,distance:0,previous:null}]]),done=new Set();while(queue.length){queue.sort((a,b)=>seen.get(`${a.x},${a.y}`).distance-seen.get(`${b.x},${b.y}`).distance);const p=queue.shift(),pk=`${p.x},${p.y}`;if(done.has(pk))continue;done.add(pk);const entry=seen.get(pk);if(to&&p.x===to.x&&p.y===to.y)break;for(const d of Object.values(DIRS)){const n={x:p.x+d.x,y:p.y+d.y},k=`${n.x},${n.y}`;if(canTravel(p,n,unlocked)){const a=groundPoint(p),b=groundPoint(n),distance=entry.distance+Math.hypot(a.x-b.x,a.y-b.y);if(distance<(seen.get(k)?.distance??Infinity)){seen.set(k,{point:n,distance,previous:p});queue.push(n)}}}}return seen}
export function route(from,to,unlocked=false){const seen=distances(from,unlocked,to);let entry=seen.get(`${to.x},${to.y}`);if(!entry)return [];const path=[entry.point];while(entry.previous){path.unshift(entry.previous);entry=seen.get(`${entry.previous.x},${entry.previous.y}`)}return path}
export function scoreBreakdown(collected,credit,mistakes,won,coinsCollected=0,tuning=GAMEPLAY_TUNING){const items=collected*tuning.targetScore,coins=coinsCollected*tuning.coinScore,full=collected===5?2500:0,exit=won?2000:0,remaining=won?Math.floor(credit)*10:0,penalty=mistakes*tuning.wrongScore;return {items,coins,full,exit,remaining,penalty,total:Math.max(0,items+coins+full+exit+remaining-penalty)}}
export function randomUnit(){if(globalThis.crypto?.getRandomValues){const value=new Uint32Array(1);globalThis.crypto.getRandomValues(value);return value[0]/4294967296}return Math.random()}
function shuffleInPlace(ids,random){for(let i=ids.length-1;i>0;i--){const j=Math.floor(random()*(i+1));[ids[i],ids[j]]=[ids[j],ids[i]]}return ids}
export function selectFiveProducts(random=randomUnit,count=8,requiredIndices=[]){
 if(!Number.isInteger(count)||count<TARGET_SKU_COUNT)throw new RangeError("Insufficient products");
 const required=[...new Set(requiredIndices)].filter(i=>Number.isInteger(i)&&i>=0&&i<count);
 if(required.length!==requiredIndices.length)throw new RangeError("Invalid required products");
 if(required.length>TARGET_SKU_COUNT)throw new RangeError("Too many required products");
 const pool=Array.from({length:count},(_,i)=>i).filter(i=>!required.includes(i));
 shuffleInPlace(pool,random);
 const need=TARGET_SKU_COUNT-required.length;
 if(pool.length<need)throw new RangeError("Insufficient products");
 return shuffleInPlace([...required,...pool.slice(0,need)],random);
}
const same=(a,b)=>a&&b&&a.x===b.x&&a.y===b.y;
let accessible;
export function freeCells(){accessible??=[...distances(START).values()].filter(e=>e.distance>0).map(e=>e.point);return accessible}
function shuffled(cells,random){const out=[...cells];for(let i=out.length-1;i>0;i--){const j=Math.floor(random()*(i+1));[out[i],out[j]]=[out[j],out[i]]}return out}
export function routeDistance(from,to,unlocked=false){return distances(from,unlocked,to).get(`${to.x},${to.y}`)?.distance??Infinity}
export function spawnTarget(game,random=randomUnit){const excluded=[game.player,...game.usedTargets,...game.generic,...game.coins];const reach=distances(game.player);const all=freeCells().filter(p=>!excluded.some(v=>same(p,v))).map(p=>({...p,distance:reach.get(`${p.x},${p.y}`)?.distance??-1})).filter(p=>p.distance>0);const minimum=game.tuning.targetMinDistance[game.collected],maximum=game.tuning.targetMaxDistance;let eligible=all.filter(p=>game.collected<4||routeDistance(p,EXIT,true)<=game.tuning.lastTargetExitDistance);if(!eligible.length)eligible=all;let candidates=eligible.filter(p=>p.distance>=minimum&&p.distance<=maximum);if(!candidates.length){const closest=Math.min(...eligible.map(p=>Math.abs(p.distance-minimum)));candidates=eligible.filter(p=>Math.abs(p.distance-minimum)<=closest+30)}if(!candidates.length)throw new Error('No reachable product location');const picked=candidates[Math.floor(random()*candidates.length)];game.target={x:picked.x,y:picked.y};return game.target}
export function addDecoys(game,count,random=randomUnit){const excluded=[game.player,game.target,...game.generic,...game.coins];const reach=distances(game.player);const cells=shuffled(freeCells().filter(p=>!excluded.some(v=>same(v,p))&&(reach.get(`${p.x},${p.y}`)?.distance??0)>5),random);game.generic.push(...cells.slice(0,count).map(p=>({...p,kind:1+Math.floor(random()*14)})))}
export function createGame(random=randomUnit,tuning=GAMEPLAY_TUNING){const game={player:{...START},from:{...START},to:{...START},moving:false,reversing:false,returningToTurn:false,progress:0,direction:null,wanted:null,facing:'down',credit:tuning.initialCredit,collected:0,mistakes:0,coinsCollected:0,time:0,trafficTime:0,slowUntil:0,hitUntil:0,pickups:[],generic:[],coins:[],usedTargets:[],target:null,status:'ready',tuning};spawnTarget(game,random);addDecoys(game,2,random);const excluded=[START,game.target,...game.generic],reach=distances(START);for(const p of shuffled(freeCells().filter(p=>!excluded.some(v=>same(v,p))&&(reach.get(`${p.x},${p.y}`)?.distance??0)>8),random)){if(game.coins.every(v=>Math.hypot(groundPoint(v).x-groundPoint(p).x,groundPoint(v).y-groundPoint(p).y)>=100))game.coins.push(p);if(game.coins.length===8)break}return game}

export const selectFiveOfSix=(random=randomUnit)=>selectFiveProducts(random,6);
