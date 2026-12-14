import {selectPlacement} from './placement.mjs';
import {GAME_CONFIG} from '../config.mjs';

export const CELL = 132;
// Reference Map A has 27 half-cells, with node (0,0) centered at 99 px.
export const WORLD_BOUNDS = Object.freeze({x:0, y:0, width:27*CELL/2, height:27*CELL/2});
const randomSeed = () => globalThis.crypto.getRandomValues(new Uint32Array(1))[0] || 1;
const dirs = {up:[0,-1],right:[1,0],down:[0,1],left:[-1,0]};
const opposite = {up:'down',down:'up',left:'right',right:'left'};
const key = p => p.join(',');
const point = p => ({x:(p[0]+.75)*CELL,y:(p[1]+.75)*CELL});
export class LevelError extends Error { constructor(message) { super(message); this.name='LevelError'; } }
export function validateLevel(level, dayId=level?.day) {
  const fail = message => { throw new LevelError(message); };
  const coord = p => Array.isArray(p)&&p.length===2&&p.every(n=>Number.isInteger(n)&&n>=0&&n<13);
  if (!level || level.schemaVersion!==1 || !Number.isInteger(level.day) || level.day<1 || level.day>6 || level.day!==Number(dayId)) fail('Invalid schema version or day');
  if (level.grid?.columns!==13 || level.grid?.rows!==13 || key(level.start||[])!=='0,6' || key(level.goal||[])!=='6,6' || key(level.start)===key(level.goal)) fail('Invalid grid, start or goal');
  if (!Array.isArray(level.connections) || !level.connections.length) fail('Missing connections');
  const graph=new Map(), edges=new Set();
  for(const edge of level.connections) {
    if(!Array.isArray(edge)||edge.length!==2||!edge.every(coord)||Math.abs(edge[0][0]-edge[1][0])+Math.abs(edge[0][1]-edge[1][1])!==1) fail('Invalid connection');
    const [a,b]=edge.map(key), id=[a,b].sort().join('|'); if(edges.has(id)) fail('Duplicate connection'); edges.add(id);
    for(const [x,y] of [[a,b],[b,a]]) { if(!graph.has(x)) graph.set(x,[]); graph.get(x).push(y); }
  }
  const distances = start => {const d=new Map([[start,0]]), q=[start]; for(let i=0;i<q.length;i++) for(const n of graph.get(q[i])||[]) if(!d.has(n)){d.set(n,d.get(q[i])+1);q.push(n)} return d};
  const from=distances(key(level.start)), to=distances(key(level.goal));
  if(!from.has(key(level.goal)) || [...graph.keys()].some(k=>!from.has(k))) fail('Disconnected maze');
  const seen=new Set([key(level.start),key(level.goal)]);
  for(const [type,count] of [['gifts',6],['balloons',6],['hintFlags',2]]) {
    const items=level.collectibles?.[type]; if(!Array.isArray(items)||items.length!==count) fail(`Expected ${count} ${type}`);
    for(const p of items){const k=Array.isArray(p)?key(p):''; if(!coord(p)||seen.has(k)||!from.has(k)) fail(`Invalid ${type} placement`); if(type==='gifts'&&from.get(k)+to.get(k)===from.get(key(level.goal))) fail('Gift lies on a shortest route'); seen.add(k)}
  }
  return level;
}
export async function loadLevel({dayId,baseUrl='../../',fetchImpl=globalThis.fetch}={}) {
  if(!Number.isInteger(Number(dayId))||Number(dayId)<1||Number(dayId)>6) throw new LevelError('Day must be 1–6');
  const root=new URL(baseUrl,globalThis.location?.href || 'http://localhost/');
  const read = async url => {
    let response;
    try { response=await fetchImpl(url); } catch(e) { throw new LevelError(`Level request failed: ${e.message}`); }
    if(!response.ok) throw new LevelError(`Level resource unavailable (HTTP ${response.status})`);
    try { return await response.json(); } catch { throw new LevelError('Invalid level JSON'); }
  };
  const manifest=await read(new URL('levels/manifest.json',root));
  if(manifest.schemaVersion!==1 || !Array.isArray(manifest.levels) || manifest.levels.length!==6 ||
    manifest.levels.some((entry,i)=>entry.day!==i+1 || typeof entry.levelUrl!=='string' || !entry.levelRevision)) {
    throw new LevelError('Invalid six-day manifest');
  }
  const entry=manifest.levels[Number(dayId)-1];
  const level=await read(new URL(entry.levelUrl.replace(/^\//,''),root));
  return validateLevel(level,dayId);
}
export function createGame({level,cameraController=null,callbacks={},seed,mode='demo',levelRevision='unversioned'}={}) {
  validateLevel(level); if(mode!=='demo') throw new Error('Only demo mode is supported');
  level=structuredClone(level); const graph=new Map();
  for(const [a,b] of level.connections) for(const [x,y] of [[a,b],[b,a]]) {const k=key(x);if(!graph.has(k))graph.set(k,[]);graph.get(k).push(key(y));}
  const neighbors=p=>graph.get(key(p))||[];
  const valid=(p,d)=>{const v=dirs[d];if(!v)return null;const n=[p[0]+v[0],p[1]+v[1]];return neighbors(p).includes(key(n))?n:null};
  const pathFrom=p=>{const queue=[key(p)], prev=new Map([[key(p),null]]);for(let i=0;i<queue.length;i++){if(queue[i]===key(level.goal))break;for(const n of graph.get(queue[i])||[])if(!prev.has(n)){prev.set(n,queue[i]);queue.push(n)}}let n=key(level.goal),path=[];while(n!==null&&prev.has(n)){path.push(n.split(',').map(Number));n=prev.get(n)}return path.reverse()};
  let s,disposed=false;
  const event=(type,extra={})=>callbacks.onEvent?.({version:1,type,dayId:level.day,attemptId:s.attemptId,elapsedSeconds:s.elapsedSeconds,gifts:s.gifts,balloons:s.balloons,hintsUsed:s.hintsUsed,remainingHintCharges:s.hintCharges,boostRemainingSeconds:s.boostRemainingSeconds,levelRevision,seed:s.seed,...extra});
  const snapshot=()=>structuredClone({...s,collected:[...s.collected],worldBounds:WORLD_BOUNDS,playerWorldPosition:point(s.position),hintPath:s.phase==='overview'||s.phase==='hint'?pathFrom(s.node):[]});
  const init=(attemptSeed=randomSeed())=>{
    level.collectibles=selectPlacement(level,attemptSeed);
    validateLevel(level);
    s={phase:'ready',node:[...level.start],position:[...level.start],segment:null,heading:null,queued:null,pendingHint:false,elapsedSeconds:0,phaseRemaining:0,boostRemainingSeconds:0,gifts:0,balloons:0,hintCharges:0,hintsUsed:0,collected:new Set(),seed:attemptSeed,attemptId:globalThis.crypto?.randomUUID?.() || `${Date.now()}-${Math.random()}`};}; init(seed);
  const segment=d=>{const target=valid(s.node,d);if(!target)return false;s.heading=d;s.segment={from:[...s.node],to:target,progress:0,dir:d};return true};
  const hint=()=>{if(s.phase!=='running'||s.hintCharges<1)return false;if(s.segment){s.pendingHint=true;return true}s.hintCharges--;s.hintsUsed++;s.phase='hint';s.phaseRemaining=GAME_CONFIG.hintSeconds;event('hint-start');return true};
  const arrive=()=>{const seg=s.segment;s.node=[...seg.to];s.position=[...s.node];s.segment=null;for(const [type,name] of [['gifts','gift'],['balloons','balloon'],['hintFlags','hintFlag']]) level.collectibles[type].forEach((p,i)=>{const id=`${type}:${i}`;if(key(p)===key(s.node)&&!s.collected.has(id)){s.collected.add(id);if(type==='gifts')s.gifts++;if(type==='balloons'){s.balloons++;s.boostRemainingSeconds+=GAME_CONFIG.boostSeconds}if(type==='hintFlags')s.hintCharges++;event('pickup',{item:name,position:[...p]})}});
    if(key(s.node)===key(level.goal)){s.phase='completed';event('completed');return}
    const choices=Object.keys(dirs).filter(d=>d!==opposite[seg.dir]&&valid(s.node,d));
    if(s.queued&&valid(s.node,s.queued)){const d=s.queued;s.queued=null;segment(d)}else{if(choices.length>1)s.queued=null;/* a buffered turn expires at a real junction it does not fit, so it cannot fire later by surprise */if(valid(s.node,seg.dir)){segment(seg.dir);s.segment.auto=true;s.segment.inDir=seg.dir}else if(choices.length===1){segment(choices[0]);s.segment.auto=true;s.segment.inDir=seg.dir}}
    if(s.pendingHint){
      s.pendingHint=false;
      s.hintCharges--;s.hintsUsed++;s.phase='hint';s.phaseRemaining=GAME_CONFIG.hintSeconds;
      event('hint-start');
    }
    event('move',{node:[...s.node],heading:s.heading});
  };
  return {get state(){return snapshot()},get collectibles(){return structuredClone(level.collectibles)},start(){if(disposed||s.phase!=='ready')return;s.phase='overview';s.phaseRemaining=GAME_CONFIG.overviewSeconds;event('preview-start')},pause(){if(['overview','running','hint'].includes(s.phase)){s.previousPhase=s.phase;s.phase='paused';event('paused')}},resume(){if(s.phase==='paused'){s.phase=s.previousPhase;delete s.previousPhase;event('resumed')}},restart(){if(disposed)return;init();this.start()},dispose(){disposed=true;s.phase='disposed';cameraController?.dispose?.()},direction(d){if(s.phase!=='running'||!dirs[d])return false;if(s.segment){if(d===opposite[s.segment.dir]){const a=s.segment;s.segment={from:a.to,to:a.from,dir:d,progress:1-a.progress};s.node=[...a.to];s.heading=d;s.queued=null}else if(d===s.segment.dir)s.queued=null;else{
      // Late-turn grace: a perpendicular swipe that arrives just after passing a junction where it was legal
      // still takes that turn (the walker is put back on the junction). Only when the walker carried on by itself (not a segment the player just chose), and never back the way it came. The window is time-based, so it also
      // covers the faster balloon boost. Otherwise the turn is buffered for the next junction.
      const a=s.segment,speed=s.boostRemainingSeconds>0?GAME_CONFIG.boostSpeed:GAME_CONFIG.walkSpeed,grace=Math.min(GAME_CONFIG.lateTurnMaxCells,GAME_CONFIG.lateTurnGraceSeconds*speed/CELL);
      if(a.auto&&a.progress<=grace&&d!==opposite[a.inDir]&&valid(a.from,d)){const from=[...s.position];s.node=[...a.from];s.position=[...a.from];s.queued=null;segment(d);event('late-turn',{from,node:[...s.node],heading:d});return true}
      s.queued=d}return true}return segment(d)},hint,update(seconds){if(disposed||!Number.isFinite(seconds)||seconds<=0)return;let remaining=seconds;while(remaining>1e-9){if(s.phase==='overview'||s.phase==='hint'){const dt=Math.min(remaining,s.phaseRemaining);if(s.phase==='hint')s.elapsedSeconds+=dt;s.phaseRemaining-=dt;remaining-=dt;if(s.phaseRemaining<=1e-9){const old=s.phase;s.phase='running';event(old==='overview'?'preview-end':'hint-end')}continue}if(s.phase!=='running')break;let dt=remaining;if(s.segment){const speed=s.boostRemainingSeconds>0?GAME_CONFIG.boostSpeed:GAME_CONFIG.walkSpeed;dt=Math.min(dt,(1-s.segment.progress)*CELL/speed);if(s.boostRemainingSeconds>0)dt=Math.min(dt,s.boostRemainingSeconds);s.segment.progress+=dt*speed/CELL;const a=s.segment.from,b=s.segment.to;s.position=[a[0]+(b[0]-a[0])*s.segment.progress,a[1]+(b[1]-a[1])*s.segment.progress]}else if(s.boostRemainingSeconds>0)dt=Math.min(dt,s.boostRemainingSeconds);s.elapsedSeconds+=dt;s.boostRemainingSeconds=Math.max(0,s.boostRemainingSeconds-dt);remaining-=dt;if(s.segment&&s.segment.progress>=1-1e-9)arrive();} },getCameraView(args){return cameraController?.getView({...args,dayId:level.day,phase:s.phase==='ready'?'overview':s.phase==='completed'?'finish':s.phase==='paused'?s.previousPhase:s.phase,playerWorldPosition:point(s.position)})}};
}
