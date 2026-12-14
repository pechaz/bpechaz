(function(root){
'use strict';
const MATERIALS=Object.freeze({wallTexture:'assets/wall.webp',floorTexture:'assets/floor.webp',wallBase:'#22079b',floorBase:'#090d21',gold:'#f4c86a',passageWidth:66});
const PROFILES=Object.freeze([
 {dayId:1,id:'reference',label:'Indigo',origin:'reference',direction:'reference',edge:'#b89cff',goalGlow:0},
 {dayId:2,id:'pearl',label:'Pearl',primary:'#f4d9ee',secondary:'#d9c7ff',origin:'upper',direction:'broad-fill',ambient:'#776ebd',strength:.30,edge:'#ffe7fa',edgeOpacity:.62,goalGlow:0},
 {dayId:3,id:'rose',label:'Rose',primary:'#7e4ef5',secondary:'#c89bff',origin:'junctions',direction:'turn-pools',ambient:'#1a1160',strength:.27,edge:'#9f71ff',edgeOpacity:.60,goalGlow:0},
 {dayId:4,id:'moonlight',label:'Moonlight',primary:'#8c8cff',secondary:'#c7baff',origin:'upper-right',direction:'soft-shadow',ambient:'#301b6b',strength:.28,edge:'#a6a7ff',edgeOpacity:.55,goalGlow:0},
 {dayId:5,id:'split-light',label:'Split light',primary:'#7a4fef',secondary:'#f2a34c',origin:'left-to-right',direction:'spatial-blend',ambient:'#202459',strength:.32,edge:'#f3a35c',edgeOpacity:.58,goalGlow:0},
 {dayId:6,id:'reference',label:'Indigo',origin:'reference',direction:'reference',edge:'#b89cff',goalGlow:0}
].map(Object.freeze));
function esc(s){return String(s).replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]))}
function profile(dayId){return PROFILES[Number(dayId)-1]||PROFILES[0]}
// Canonical graph expanded into the same 66px cells used by the v4 reference.
function corridorCells(level){
 const cells=new Set();
 for(const [a,b] of level.connections){
  const x=2*a[0]+1,y=2*a[1]+1,dx=Math.sign(b[0]-a[0]),dy=Math.sign(b[1]-a[1]);
  for(let i=0;i<=2*(Math.abs(b[0]-a[0])+Math.abs(b[1]-a[1]));i++)cells.add(`${x+i*dx},${y+i*dy}`);
 }
 for(const n of [level.start,level.goal])cells.add(`${2*n[0]+1},${2*n[1]+1}`);
 return cells;
}
function referenceRender({dayId,level,baseUrl}){
 const cells=corridorCells(level),path=(x,y)=>cells.has(`${x},${y}`);
 const rect=(x,y,w,h,fill,extra='')=>`<rect x="${x}" y="${y}" width="${w}" height="${h}" fill="${fill}" ${extra}/>`;
 const gradient=(id,stops,horizontal=false)=>`<linearGradient id="${id}" x2="${horizontal?1:0}" y2="${horizontal?0:1}">${stops.map(([offset,color])=>`<stop offset="${offset}" stop-color="${color}"/>`).join('')}</linearGradient>`;
 let floor='',walls='',shadows='',faces='';
 const tiles=new Map();
 const reuse=(markup,x,y)=>{
  // Reuse local tile surfaces so phase changes do not rebuild thousands of SVG nodes.
  const local=markup.replace(/(x|y)="([0-9.]+)"/g,(_,axis,v)=>`${axis}="${+(Number(v)-(axis==='x'?x:y)).toFixed(3)}"`);
  if(!tiles.has(local))tiles.set(local,`ref-tile-${tiles.size}`);
  return `<use href="#${tiles.get(local)}" transform="translate(${x} ${y})"/>`;
 };
 for(let y=0;y<27;y++)for(let x=0;x<27;x++){
  const px=x*66,py=y*66;
  if(path(x,y)){floor+=reuse(rect(px,py,66.6,66.6,'url(#ref-floor)')+rect(px,py,66,66,'url(#ref-floor-texture)','opacity=".13"')+rect(px+.7,py+.7,65,65,'none','stroke="#ad76f7" stroke-opacity=".095" stroke-width=".8"'),px,py);continue;}
  walls+=`M${px},${py}h66v66h-66z`;
  if(path(x,y+1))shadows+=rect(px-3,py+64,72,29,'url(#ref-shadow-bottom)');
  if(path(x+1,y))shadows+=rect(px+64,py-3,23,75,'url(#ref-shadow-right)');
  let tileFaces='';
  if(path(x,y-1))tileFaces+=rect(px,py,66,22.44,'url(#ref-top-edge)')+rect(px,py+.5,66,3,'#b89cff')+rect(px+2,py+5.4,62,1.2,'#e3deff74');
  if(path(x,y+1))tileFaces+=rect(px,py+49,66,17,'url(#ref-bottom-face)')+rect(px,py+63,66,2,'#6945ee');
  if(path(x-1,y))tileFaces+=rect(px,py,11,66,'#161041c9')+rect(px,py,17,66,'url(#ref-left-edge)')+rect(px+1,py,2,66,'#ae98ff');
  if(path(x+1,y))tileFaces+=rect(px+49,py,17,66,'url(#ref-right-face)')+rect(px+64,py,2,66,'#a27aff');
  if(tileFaces)faces+=reuse(tileFaces,px,py);
 }
 return `<defs>${[...tiles].map(([markup,id])=>`<g id="${id}">${markup}</g>`).join('')}
 ${gradient('ref-floor',[[0,'#17143c'],[1,'#1d0920']])}
 <linearGradient id="ref-wall" x2="1" y2="1"><stop stop-color="#663eef"/><stop offset=".38" stop-color="#3011cb"/><stop offset="1" stop-color="#1905a0"/></linearGradient>
 ${gradient('ref-shadow-bottom',[[0,'#00031cee'],[1,'#04000b00']])}
 ${gradient('ref-shadow-right',[[0,'#000314bb'],[1,'#00031400']],true)}
 ${gradient('ref-top-edge',[[0,'#fff3d448'],[.15,'#9c79ff58'],[1,'#a87eff00']])}
 ${gradient('ref-bottom-face',[[0,'#17106005'],[.4,'#18105698'],[1,'#080929']])}
 ${gradient('ref-left-edge',[[0,'#a690ffac'],[1,'#9063fd00']],true)}
 ${gradient('ref-right-face',[[0,'#1b136806'],[.65,'#150e5baa'],[1,'#070725']],true)}
 <pattern id="ref-wall-texture" width="256" height="256" patternUnits="userSpaceOnUse"><image href="${esc(baseUrl+MATERIALS.wallTexture)}" width="256" height="256"/></pattern>
 <pattern id="ref-floor-texture" width="66" height="66" patternUnits="userSpaceOnUse"><image href="${esc(baseUrl+MATERIALS.floorTexture)}" width="66" height="66"/></pattern>
 </defs>${rect(0,0,1782,1782,'#030327')}${floor}${shadows}<path d="${walls}" fill="url(#ref-wall)"/><path d="${walls}" fill="url(#ref-wall-texture)" opacity=".78"/>${faces}
 <metadata data-day="${dayId}" data-profile="reference" data-material="indigo" data-direction="reference"/>`;
}
function geometryKey(level){let n=2166136261;for(const c of JSON.stringify([level.connections,level.start,level.goal]))n=Math.imul(n^c.charCodeAt(0),16777619);return (n>>>0).toString(16)}
function render({edges,dayId,level,baseUrl='../../'}){

 if(Number(dayId)===1||Number(dayId)===6)return referenceRender({dayId,level,baseUrl});
 const p=profile(dayId),bounds=1782,w=MATERIALS.passageWidth;
 const pt=a=>({x:(a[0]+.75)*132,y:(a[1]+.75)*132}), pos=pt(level.start),goal=pt(level.goal);
 const junctions=new Map();for(const [a,b]of level.connections){for(const n of [a,b]){const k=n.join(',');junctions.set(k,(junctions.get(k)||0)+1)}}
 const pools=[...junctions].filter(([,degree])=>degree>=3).map(([k])=>pt(k.split(',').map(Number)));
 let light='';
 const radial=(id,cx,cy,color,opacity,r='65%')=>`<radialGradient id="${id}" cx="${cx}" cy="${cy}" r="${r}"><stop stop-color="${color}" stop-opacity="${opacity}"/><stop offset="1" stop-color="${color}" stop-opacity="0"/></radialGradient>`;
 if(p.origin==='start')light=`<defs>${radial('day-light',`${pos.x/bounds*100}%`,`${pos.y/bounds*100}%`,p.primary,.55,'55%')}</defs><rect width="${bounds}" height="${bounds}" fill="url(#day-light)"/>`;
 if(p.origin==='upper')light=`<defs><linearGradient id="day-light" x1="0" y1="0" x2=".3" y2="1"><stop stop-color="${p.primary}" stop-opacity=".27"/><stop offset=".48" stop-color="${p.secondary}" stop-opacity=".10"/><stop offset="1" stop-color="${p.ambient}" stop-opacity=".05"/></linearGradient></defs><rect width="${bounds}" height="${bounds}" fill="url(#day-light)"/>`;
 if(p.origin==='junctions')light=`<defs>${pools.map((q,i)=>radial(`junction-${i}`,`${q.x/bounds*100}%`,`${q.y/bounds*100}%`,p.primary,.34,'22%')).join('')}</defs>${pools.map((q,i)=>`<circle cx="${q.x}" cy="${q.y}" r="156" fill="url(#junction-${i})"/>`).join('')}`;
 if(p.origin==='upper-right')light=`<defs><linearGradient id="day-light" x1="1" y1="0" x2="0" y2="1"><stop stop-color="${p.primary}" stop-opacity=".32"/><stop offset=".55" stop-color="${p.secondary}" stop-opacity=".07"/><stop offset="1" stop-color="${p.ambient}" stop-opacity=".25"/></linearGradient></defs><rect width="${bounds}" height="${bounds}" fill="url(#day-light)"/>`;
 if(p.origin==='left-to-right')light=`<defs><linearGradient id="day-light" x1="0" y1=".2" x2="1" y2=".75"><stop stop-color="${p.primary}" stop-opacity=".31"/><stop offset=".47" stop-color="#52379f" stop-opacity=".08"/><stop offset="1" stop-color="${p.secondary}" stop-opacity=".34"/></linearGradient></defs><rect width="${bounds}" height="${bounds}" fill="url(#day-light)"/>`;
 if(p.origin==='goal')light=`<defs>${radial('day-light',`${goal.x/bounds*100}%`,`${goal.y/bounds*100}%`,p.primary,.68,'48%')}<linearGradient id="ambient" x1="0" y1="0" x2="1" y2="1"><stop stop-color="${p.ambient}" stop-opacity=".16"/><stop offset="1" stop-color="#17051c" stop-opacity=".36"/></linearGradient></defs><rect width="${bounds}" height="${bounds}" fill="url(#ambient)"/><rect width="${bounds}" height="${bounds}" fill="url(#day-light)"/>`;
 const goals=p.goalGlow?`<g class="goal-atmosphere" pointer-events="none"><circle cx="${goal.x}" cy="${goal.y}" r="172" fill="${p.primary}" opacity="${p.goalGlow*.18}"/><circle cx="${goal.x}" cy="${goal.y}" r="112" fill="${p.secondary}" opacity="${p.goalGlow*.14}"/></g>`:'';
 return `<defs>
 <pattern id="wall-pile" width="256" height="256" patternUnits="userSpaceOnUse"><image href="${esc(baseUrl+MATERIALS.wallTexture)}" width="256" height="256"/></pattern>
 <pattern id="floor-stone" width="128" height="128" patternUnits="userSpaceOnUse"><image href="${esc(baseUrl+MATERIALS.floorTexture)}" width="128" height="128"/></pattern>
 <linearGradient id="wall-bevel" x1="0" y1="0" x2=".8" y2="1"><stop stop-color="#dbd0ff" stop-opacity=".72"/><stop offset=".2" stop-color="${p.edge}" stop-opacity="${p.edgeOpacity}"/><stop offset=".58" stop-color="#301080" stop-opacity=".82"/><stop offset="1" stop-color="#060529" stop-opacity=".96"/></linearGradient>
 <linearGradient id="wall-face" x1="0" y1="0" x2="0" y2="1"><stop stop-color="#4224a8"/><stop offset=".42" stop-color="#1a0d69"/><stop offset="1" stop-color="#080731"/></linearGradient>
 </defs>
 <rect width="${bounds}" height="${bounds}" fill="#050b1a"/>
 <rect width="${bounds}" height="${bounds}" fill="url(#wall-pile)"/>
 <path d="${edges}" transform="translate(3 10)" fill="none" stroke="#07020b" stroke-opacity=".82" stroke-width="88" stroke-linecap="round" stroke-linejoin="round"/>
 <path d="${edges}" fill="none" stroke="url(#wall-face)" stroke-width="82" stroke-linecap="round" stroke-linejoin="round"/>
 <path d="${edges}" transform="translate(-2 -3)" fill="none" stroke="url(#wall-bevel)" stroke-width="80" stroke-linecap="round" stroke-linejoin="round" opacity=".88"/>
 <path d="${edges}" fill="none" stroke="${MATERIALS.floorBase}" stroke-width="${w}" stroke-linecap="round" stroke-linejoin="round"/>
 <path d="${edges}" fill="none" stroke="url(#floor-stone)" stroke-width="${w}" stroke-linecap="round" stroke-linejoin="round" opacity=".24"/>
 ${light}${goals}
 <path d="M34 154V34H154 M1628 34H1748V154 M34 1628V1748H154 M1628 1748H1748V1628" fill="none" stroke="${MATERIALS.gold}" stroke-width="2" stroke-opacity=".34" pointer-events="none"/>
 <metadata data-day="${dayId}" data-profile="${p.id}" data-material="indigo" data-direction="${p.direction}"/>
 `;
}
root.MazeArchitecture={MATERIALS,PROFILES,profile,render,corridorCells,referenceRender,geometryKey};
if(typeof module!=='undefined')module.exports=root.MazeArchitecture;
})(globalThis);
