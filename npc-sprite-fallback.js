import * as THREE from './three.module.js';

const palette=[['#b85048','#363c4a','#27242b'],['#273b5b','#d3d8df','#24303d'],['#efe0bd','#faf2dd','#806f59'],['#9d2633','#611c2c','#281c27']];
export function createNpcSpriteFallback(columns=4,rows=8,{walking=false}={}){
 const canvas=document.createElement('canvas');canvas.width=columns*96;canvas.height=rows*160;const ctx=canvas.getContext('2d');
 for(let row=0;row<rows;row++)for(let col=0;col<columns;col++){
  const faction=Math.min(3,Math.floor(row/Math.max(1,rows/4))),x=col*96,y=row*160,p=palette[faction],phase=walking&&col%2?7:0;
  ctx.save();ctx.translate(x,y);ctx.fillStyle='#0005';ctx.beginPath();ctx.ellipse(48,151,19,4,0,0,Math.PI*2);ctx.fill();
  ctx.strokeStyle=p[2];ctx.lineWidth=8;ctx.lineCap='round';ctx.beginPath();ctx.moveTo(43,119);ctx.lineTo(39-phase,145);ctx.moveTo(53,119);ctx.lineTo(57+phase,145);ctx.stroke();
  ctx.fillStyle=p[0];ctx.beginPath();ctx.moveTo(34,61);ctx.lineTo(62,61);ctx.lineTo(69,108);ctx.lineTo(59,120);ctx.lineTo(37,120);ctx.lineTo(27,108);ctx.closePath();ctx.fill();
  ctx.strokeStyle=p[1];ctx.lineWidth=7;ctx.beginPath();ctx.moveTo(34,68);ctx.lineTo(23,101);ctx.moveTo(62,68);ctx.lineTo(73,101);ctx.stroke();
  ctx.fillStyle='#d8a27f';ctx.beginPath();ctx.ellipse(48,43,14,17,0,0,Math.PI*2);ctx.fill();ctx.fillStyle=faction===2?'#ddd2b8':'#352b29';ctx.beginPath();ctx.ellipse(48,34,15,10,0,Math.PI,Math.PI*2);ctx.fill();
  if(faction===2){ctx.strokeStyle='#fff5d6';ctx.lineWidth=4;ctx.beginPath();ctx.moveTo(28,75);ctx.lineTo(68,75);ctx.stroke();}if(faction===3){ctx.fillStyle='#ff503c';for(const dx of [-9,9]){ctx.beginPath();ctx.moveTo(48+dx,31);ctx.lineTo(44+dx,15);ctx.lineTo(54+dx,28);ctx.fill();}}
  ctx.restore();
 }
 const texture=new THREE.CanvasTexture(canvas);texture.colorSpace=THREE.SRGBColorSpace;texture.needsUpdate=true;return texture;
}
