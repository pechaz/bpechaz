// Aisle geometry in the 941×1672 store image coordinate system.
// All connected edges come from the route geometry below.
export const width=941,height=1672,corridorWidth=34;
export const segments=[
// Rear cross-aisle and the two upper shelf wings.
[165,163,780,163],[165,163,165,355],[780,163,780,355],
[420,163,420,355],[519,163,519,355],
[165,257,420,257],[519,257,780,257],[165,355,780,355],
// Side aisles and the top of the central maze.
[165,355,260,355],[260,355,260,958],[681,355,681,958],[681,355,780,355],
[260,476,681,476],[373,476,373,958],[567,476,567,958],
[373,595,567,595],[472,595,472,878],[373,878,567,878],
// Outer shelves and their connecting side aisles.
[165,355,165,1073],[780,355,780,1073],
[165,571,260,571],[681,571,780,571],
[165,878,260,878],[681,878,780,878],
// Lower half: central openings and mirrored side lanes.
[165,958,407,958],[529,958,780,958],
[407,958,407,1133],[529,958,529,1133],[407,1133,529,1133],
[466,1133,466,1340],
[165,1073,407,1073],[529,1073,780,1073]
];
const rect=(id,x,y,w,h)=>({id,x,y,w,h,points:[[x,y],[x+w,y],[x+w,y+h],[x,y+h]]});
// Shelf exclusion rectangles are registered to the store image. The map
// image itself remains a single untouched background layer.
export const shelves=[
 rect('rear-left',185,175,218,70),rect('rear-center',442,174,57,170),rect('rear-right',538,175,218,70),
 rect('upper-left',197,185,199,66),rect('upper-right',545,185,199,66),
 rect('upper-center-left',222,284,143,63),rect('upper-center-right',575,284,143,63),
 rect('mid-cross',283,392,376,74),rect('side-left-top',176,366,42,190),rect('side-right-top',723,366,42,190),
 rect('side-left-mid',176,588,42,250),rect('side-right-mid',723,588,42,250),
 rect('center-left',296,505,62,382),rect('center-right',583,505,62,382),
 rect('small-left',394,509,67,58),rect('small-right',481,509,67,58),
 rect('inner-left',398,608,46,231),rect('inner-right',498,608,46,231),
 rect('lower-left',258,896,141,83),rect('lower-right',542,896,141,83),
 rect('bottom-left',150,975,235,66),rect('bottom-right',556,975,235,66),
 rect('center-bottom',441,933,52,158)
];
export const key=p=>`${p.x},${p.y}`;
export const nodes=new Map(),edges=[];
function connect(a,b){for(const p of [a,b])if(!nodes.has(key(p)))nodes.set(key(p),{...p,neighbors:[]});const ak=key(a),bk=key(b);if(nodes.get(ak).neighbors.includes(bk))return;nodes.get(ak).neighbors.push(bk);nodes.get(bk).neighbors.push(ak);edges.push([ak,bk])}
for(const [x1,y1,x2,y2] of segments){const horizontal=y1===y2;const lo=horizontal?x1:y1,hi=horizontal?x2:y2;const cuts=new Set([lo,hi]);for(const [a,b,c,d] of segments){if(horizontal&&a===c&&a>=lo&&a<=hi&&y1>=b&&y1<=d)cuts.add(a);if(!horizontal&&b===d&&b>=lo&&b<=hi&&x1>=a&&x1<=c)cuts.add(b)}const sorted=[...cuts].sort((a,b)=>a-b);for(let i=1;i<sorted.length;i++){const a=sorted[i-1],b=sorted[i],steps=Math.ceil((b-a)/22);const point=n=>horizontal?{x:Number((a+(b-a)*n/steps).toFixed(4)),y:y1}:{x:x1,y:Number((a+(b-a)*n/steps).toFixed(4))};for(let n=0;n<steps;n++)connect(point(n),point(n+1))}}
export const LOGICAL_AISLES=segments.map(s=>[...s]);
export function perspectivePoint(x,y){const t=Math.max(0,Math.min(1,(y-355)/(958-355)));const left=Math.max(0,Math.min(1,(260-x)/95)),right=Math.max(0,Math.min(1,(x-681)/99));return {x:x-52*t*left+49*t*right,y}}
export const start='466,1340',exit='466,1340';
export function inside(x,y,polygon){let c=false;for(let i=0,j=polygon.length-1;i<polygon.length;j=i++){const a=polygon[i],b=polygon[j];if((a[1]>y)!==(b[1]>y)&&x<(b[0]-a[0])*(y-a[1])/(b[1]-a[1])+a[0])c=!c}return c}
export function directionBetween(a,b){return b.x>a.x?'right':b.x<a.x?'left':b.y>a.y?'down':'up'}
