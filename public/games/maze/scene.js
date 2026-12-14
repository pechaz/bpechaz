(function(root){
'use strict';
const architecture=root.MazeArchitecture||(typeof require==='function'?require('./architecture.js'):null);
const point=p=>({x:(p[0]+.75)*132,y:(p[1]+.75)*132});
const escape=s=>String(s).replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
function validateGeometry(level,day){
 const p=a=>Array.isArray(a)&&a.length===2&&a.every(n=>Number.isInteger(n)&&n>=0&&n<13);
 if(level?.schemaVersion!==1||level.day!==day||level.grid?.columns!==13||level.grid?.rows!==13||!p(level.start)||!p(level.goal)||!Array.isArray(level.connections)||!level.connections.length)throw Error('Invalid level geometry');
 for(const edge of level.connections)if(!Array.isArray(edge)||edge.length!==2||!edge.every(p)||Math.abs(edge[0][0]-edge[1][0])+Math.abs(edge[0][1]-edge[1][1])!==1)throw Error('Invalid connection');
 return level;
}
async function loadGeometry({dayId,baseUrl,fetchImpl=fetch}){
 const rootUrl=new URL(baseUrl,location.href);
 const manifest=await fetchImpl(new URL('levels/manifest.json',rootUrl));
 if(!manifest.ok)throw Error('Level manifest unavailable');
 const catalog=await manifest.json();
 if(catalog.schemaVersion!==1)throw Error('Unsupported manifest');
 const entry=catalog.levels?.find(item=>item.day===dayId);
 if(!entry?.levelUrl || !entry.levelRevision)throw Error('Incomplete manifest entry');
 const response=await fetchImpl(new URL(entry.levelUrl.replace(/^\//,''),rootUrl));
 if(!response.ok)throw Error('Level geometry unavailable');
 return {level:validateGeometry(await response.json(),dayId), source:'manifest', revision:entry.levelRevision};
}
// The walker is drawn by play.mjs into <svg class="player"> (the global Pip mascot); this only reserves it.
function scene({dayId,levelGeometry:level,gameSnapshot:s={},cameraView,theme,baseUrl,route=[],label='Maze',defs=''}){
 if(!level)return '';
 const full=['ready','overview','hint','completed','finish'].includes(s.phase||'ready');
 if(!full&&!cameraView)return '';
 const rect=cameraView?.visibleWorldRect;
 const view=rect?`${rect.x??rect.left} ${rect.y??rect.top} ${rect.width} ${rect.height}`:'0 0 1782 1782';
 const coords=p=>{const q=point(p);return `${q.x},${q.y}`};
 // Item sizes in the 132 px world: gift 47x47 at the node, balloon 47x58 4 px up, flag 56x72 5 px up.
 const ITEM={gifts:['gift',47,47,0,'webp'],balloons:['balloon',47,58,-4,'webp'],hintFlags:['banner',56,72,-5,'svg']};
 const image=(name,w,h=w,dy,ext,p)=>{const q=point(p),path=`${baseUrl}assets/game-${name}.${ext}`;return `<image class="item item--${name}" style="animation-delay:-${((p[0]*7+p[1]*3)%10)/5}s" href="${escape(path)}" x="${q.x-w/2}" y="${dy===undefined?q.y-h*.7:q.y-h/2+dy}" width="${w}" height="${h}"/>`};
 const goalImage=p=>{const q=point(p),w=116,h=135;return `<ellipse class="goal-glow" cx="${q.x}" cy="${q.y+6}" rx="52" ry="18"/><image class="goal" href="${escape(baseUrl)}assets/goal.svg" x="${q.x-w/2}" y="${q.y-h*.82}" width="${w}" height="${h}"/>`};
 const edges=level.connections.map(([a,b])=>`M${coords(a)}L${coords(b)}`).join('');
 const routePath=(s.phase==='overview'||s.phase==='hint')?(s.hintPath||route):[];
 const collected=new Set(s.collected||[]);
 const items=Object.entries(level.collectibles||{}).filter(([k])=>['gifts','balloons','hintFlags'].includes(k)).map(([k,ps])=>ps.map((p,i)=>collected.has(`${k}:${i}`)?'':image(...ITEM[k].slice(0,4).concat(ITEM[k][4]),p)).join('')).join('');
 const pos=s.playerWorldPosition||point(level.start);
 const environment=architecture?architecture.render({edges,dayId,level,baseUrl}):`<rect x="0" y="0" width="1782" height="1782" fill="${theme.wall}"/><path d="${edges}" fill="none" stroke="${theme.floor}" stroke-width="66" stroke-linecap="round"/>`;
 return `<svg class="maze-scene" viewBox="${escape(view)}" role="img" aria-label="${escape(label)}" preserveAspectRatio="xMidYMid meet"><defs>${defs}</defs>${environment}${routePath.length?`<polyline class="gold-route${s.phase==='overview'?' gold-route--blink':''}" points="${routePath.map(coords).join(' ')}" fill="none" stroke="#ffc72c" stroke-width="12" stroke-linecap="round" stroke-linejoin="round"/>`:''}${items}${goalImage(level.goal)}<ellipse class="player-shadow" cx="${pos.x}" cy="${pos.y+15}" rx="25" ry="9" fill="#05030f" opacity=".5"/><svg class="player" x="${pos.x-34}" y="${pos.y-70}" width="68" height="84" viewBox="0 -8 120 148" overflow="visible"></svg></svg>`;
}
root.MazeScene={point,escape,validateGeometry,loadGeometry,scene};
if(typeof module!=='undefined')module.exports=root.MazeScene;
})(globalThis);
