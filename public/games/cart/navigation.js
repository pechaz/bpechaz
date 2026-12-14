// Store topology shared by rendering and gameplay.
import {LOGICAL_AISLES,perspectivePoint} from './layout.js';
export {perspectivePoint};
export const AISLES=LOGICAL_AISLES;
export const COLUMNS = [...new Set([...AISLES.flatMap(s => [s[0], s[2]])])].sort((a,b) => a-b);
export const ROWS = [...new Set([...AISLES.flatMap(s => [s[1], s[3]])])].sort((a,b) => a-b);
export const nodeAt = (x, y) => ({x: COLUMNS.indexOf(x), y: ROWS.indexOf(y)});
export const edgeKey = (a, b) => {
  const first = a.y * COLUMNS.length + a.x, second = b.y * COLUMNS.length + b.x;
  return first < second ? `${first}:${second}` : `${second}:${first}`;
};
export const EDGES = new Set();
const active = new Set();
for (const [x1,y1,x2,y2] of AISLES) {
  if (x1 !== x2 && y1 !== y2) throw new Error('Diagonal aisle is forbidden');
  const points = x1 === x2
    ? ROWS.filter(y => y >= Math.min(y1,y2) && y <= Math.max(y1,y2)).map(y => nodeAt(x1,y))
    : COLUMNS.filter(x => x >= Math.min(x1,x2) && x <= Math.max(x1,x2)).map(x => nodeAt(x,y1));
  points.forEach(p => active.add(`${p.x},${p.y}`));
  for (let i=1;i<points.length;i++) EDGES.add(edgeKey(points[i-1],points[i]));
}
export const NETWORK_MAP = ROWS.map((_,y) => COLUMNS.map((_,x) => active.has(`${x},${y}`) ? '0' : '1').join(''));
export const ENTRY = nodeAt(466,1340);
export const GATE = nodeAt(466,1340);
export function coordinate(values,n) {
  const index = Math.max(0,Math.min(values.length-1,Math.floor(n)));
  const next = Math.min(values.length-1,index+1);
  return values[index] + (values[next]-values[index]) * Math.max(0,Math.min(1,n-index));
}
