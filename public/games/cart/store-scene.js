// Prepare the aisle-lighting treatment once per source image.
// Coordinates and the game map remain unchanged; all actors render above it.
import {width,height} from './layout.js';
let scene,source;
const aislePath='M165 163H780 M165 163V355 M780 163V355 M420 163V355 M519 163V355 M165 257H420 M519 257H780 M165 355H780 M260 355V958 M681 355V958 M260 476H681 M373 476V958 M567 476V958 M373 595H567 M472 595V878 M373 878H567 M165 355L113 958V1073 M780 355L829 958V1073 M165 571H260 M681 571H780 M165 878H260 M681 878H780 M165 958H407 M529 958H780 M407 958V1133H529V958 M466 1133V1340 M165 1073H407 M529 1073H780';
export function renderStore(mapImage){
 if(!mapImage?.complete||!mapImage.naturalWidth)return null;
 if(scene&&source===mapImage)return scene;
 source=mapImage;scene=document.createElement('canvas');scene.width=1080;scene.height=Math.round(1080*height/width);
 const context=scene.getContext('2d');context.imageSmoothingEnabled=true;
 context.drawImage(mapImage,0,0,scene.width,scene.height);
 try{
  const mask=document.createElement('canvas');mask.width=scene.width;mask.height=scene.height;
  const m=mask.getContext('2d');m.scale(scene.width/width,scene.height/height);
  m.lineWidth=68;m.lineCap='round';m.lineJoin='round';m.strokeStyle='#fff';m.shadowColor='#fff';m.shadowBlur=14;
  m.stroke(new Path2D(aislePath));
  const pixels=context.getImageData(0,0,scene.width,scene.height),alpha=m.getImageData(0,0,scene.width,scene.height).data;
  for(let i=0;i<pixels.data.length;i+=4){const light=1+0.3*alpha[i+3]/255;pixels.data[i]*=light;pixels.data[i+1]*=light;pixels.data[i+2]*=light}
  context.putImageData(pixels,0,0);
 }catch{ /* If a browser blocks pixel reading, keep the original image playable. */ }
 return scene;
}
