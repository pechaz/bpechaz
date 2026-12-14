// Deterministic gameplay stepper. Rendering and animation live in app.js/art.js.
import {createGame,resolveGameplayTuning,requestDirection,DIRS,chooseDirection,exitUnlocked,project,advanceTraversal,drainCredit,awardCredit,applyWrongPickup,gameOutcome,difficulty,traffic,spawnTarget,addDecoys,scoreBreakdown} from './game.js';
export function seededRandom(seed){let a=seed>>>0;return ()=>{a+=0x6D2B79F5;let t=a;t=Math.imul(t^(t>>>15),t|1);t^=t+Math.imul(t^(t>>>7),t|61);return ((t^(t>>>14))>>>0)/4294967296}}
export function simulation(seed,tuning){const random=seededRandom(seed),game=createGame(random,resolveGameplayTuning(tuning));game.status='playing';return {game,random}}
export function act(sim,action){const g=sim.game,effects=[];
 if(action==='pickup'){if(g.status!=='collecting')throw Error('invalid_replay');if(g.collected<5){spawnTarget(g,sim.random);if(g.collected>=2)addDecoys(g,2,sim.random)}g.status='playing';g.wanted=null;g.hitUntil=g.time+1;return effects}
 if(g.status!=='playing')throw Error('invalid_replay');
 if(action==='pause'){g.direction=null;g.wanted=null;return effects}
 if(typeof action==='string'){if(!DIRS[action])throw Error('invalid_replay');requestDirection(g,action);return effects}
 if(!Number.isInteger(action)||action<1||action>75000)throw Error('invalid_replay');
 const dt=action/1000000,t=g.tuning,level=difficulty(g.collected,t);
 g.time+=dt;g.trafficTime+=dt*level.patrolSpeed;g.credit=drainCredit(g.credit,dt,level.drain);
 const end=()=>{const outcome=gameOutcome(g.player,g.collected,g.credit);if(outcome){g.outcome=outcome;g.status='done';effects.push({type:'end',won:outcome==='win'})}return Boolean(outcome)};
 if(end())return effects;
 // Consume the whole frame distance, including the remainder past an aisle node.
 // Every crossed node still handles pickups, collisions and exit exactly once.
 let travel=dt*(g.slowUntil>g.time?t.slowedMovementSpeed:t.movementSpeed);
 while(travel>1e-9&&g.status==='playing'){
  if(!g.moving){
   g.direction=chooseDirection(g.player,g.direction,g.wanted,exitUnlocked(g.collected));
   if(!g.direction)break;
   if(g.direction===g.wanted)g.wanted=null;
   g.facing=g.direction;g.from={...g.player};g.to={x:g.player.x+DIRS[g.direction].x,y:g.player.y+DIRS[g.direction].y};g.progress=0;g.reversing=false;g.moving=true;
  }
  const a=project(g.from),b=project(g.to),length=Math.hypot(b.x-a.x,b.y-a.y),remaining=(1-g.progress)*length;
  if(travel+1e-9<remaining){g.progress+=travel/length;break}
  travel=Math.max(0,travel-remaining);advanceTraversal(g,1-g.progress);
  const p=g.player,coin=g.coins.findIndex(v=>v.x===p.x&&v.y===p.y);
  if(coin>=0){g.coins.splice(coin,1);g.coinsCollected++;g.credit=awardCredit(g.credit,t.coinCredit,t);effects.push({type:'coin'})}
  if(g.target&&g.target.x===p.x&&g.target.y===p.y){const source={...g.target},index=g.collected;g.usedTargets.push(source);g.collected++;g.credit=awardCredit(g.credit,t.targetCredit,t);g.wanted=null;g.target=null;g.status='collecting';effects.push({type:'target',index,source});return effects}
  const wrong=g.generic.findIndex(v=>v.x===p.x&&v.y===p.y);
  if(wrong>=0){g.generic.splice(wrong,1);applyWrongPickup(g);g.pickups.push({...p,at:g.time,good:false,amount:t.wrongCredit});effects.push({type:'wrong'})}
  if(end())return effects;
 }

 const p=g.moving?{x:g.from.x+(g.to.x-g.from.x)*g.progress,y:g.from.y+(g.to.y-g.from.y)*g.progress}:g.player;
 if(g.time>g.hitUntil&&traffic(g.collected,g.trafficTime,t).some(o=>Math.hypot(o.x-p.x,o.y-p.y)<.65)){g.slowUntil=g.time+level.slowSeconds;g.hitUntil=g.time+level.slowSeconds+1.3;effects.push({type:'hit'})}return effects;
}
