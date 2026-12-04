import * as THREE from './three.module.js';
import {loadPhotoFacades,loadFacadeImage,loadMobileFacades,loadProjectedFacade,getFacadeEmissiveMap} from './photo-facades.js?v=strip-evening-v1';
import {loadPhysicalMaterials} from './physical-building-materials.js?v=community-zoning-facades-v13';
import {loadGeneratedMaterials} from './generated-materials.js?v=227';
import {loadBuildingIdentities} from './building-identities.js?v=270';
import {loadPremiumSurfaceTextures} from './premium-surfaces.js';
import {projectNeighborhoodZones} from './neighborhood-homes.js?v=community-skins-2';
let pending;
const NEIGHBORHOOD_ROOF_COLORS={resort:'#464a50',commercial:'#797870','roadside-commercial':'#847e6c',industrial:'#78828a',urban:'#756d67',historic:'#a46f56','desert-tract':'#b69b80',suburban:'#a58e79','mature-residential':'#8c8572','planned-residential':'#ac927e','modern-residential':'#626973','hillside-villa':'#b66c49','resort-villa':'#b66a49'};
function createNeighborhoodRoofMap(kind,color,index){
 const canvas=document.createElement('canvas');canvas.width=canvas.height=128;
 const ctx=canvas.getContext('2d',{alpha:false});ctx.fillStyle=color||'#8c8572';ctx.fillRect(0,0,128,128);
 const metal=/industrial|commercial|resort|urban/.test(kind),tile=/hillside|villa|planned/.test(kind),modern=/modern/.test(kind);
 if(tile){for(let y=0;y<128;y+=10){ctx.strokeStyle=(y/10)%2===0?'#dcc2a0':'#885945';ctx.lineWidth=1.3;ctx.beginPath();ctx.moveTo(0,y);ctx.lineTo(128,y);ctx.stroke();for(let x=(y%20)*3-12;x<128;x+=18){ctx.strokeStyle='#7e513db0';ctx.beginPath();ctx.moveTo(x,y);ctx.lineTo(x+4,y+10);ctx.stroke();}}}
 else if(metal){ctx.fillStyle='#ffffff15';for(let x=0;x<128;x+=13)ctx.fillRect(x,0,2,128);ctx.strokeStyle='#222f38aa';for(let y=0;y<128;y+=24){ctx.beginPath();ctx.moveTo(0,y);ctx.lineTo(128,y);ctx.stroke();}for(let k=0;k<5;k++){const x=12+(k*41+index*13)%95,y=10+(k*31+index*7)%94;ctx.fillStyle='#333c43';ctx.fillRect(x+2,y+2,17,13);ctx.fillStyle='#acb5b9';ctx.fillRect(x,y,15,11);ctx.fillStyle='#49545a';ctx.fillRect(x+4,y+2,7,7);}}
 else{for(let y=0;y<128;y+=11){ctx.fillStyle=y%22===0?'#ffffff16':'#20201d14';ctx.fillRect(0,y,128,2);}for(let x=0;x<128;x+=37){ctx.fillStyle='#37352f44';ctx.fillRect(x,0,2,128);}}
 if(modern||index%4===0)for(let k=0;k<2;k++){const x=14+k*57,y=21+(index*13)%35;ctx.fillStyle='#151c28';ctx.fillRect(x,y,43,25);ctx.strokeStyle='#729caa';ctx.lineWidth=1;for(let c=1;c<4;c++){ctx.beginPath();ctx.moveTo(x+c*10,y);ctx.lineTo(x+c*10,y+25);ctx.stroke();}}
 const texture=new THREE.CanvasTexture(canvas);texture.colorSpace=THREE.SRGBColorSpace;texture.wrapS=texture.wrapT=THREE.RepeatWrapping;texture.anisotropy=1;return texture;
}
// A shared semantic library keeps close and distant buildings on the same skin.
export function loadBuildingSkinLibrary(origin,bounds){
 return pending ||= Promise.all([
  loadPhotoFacades().catch(()=>[]),loadPhysicalMaterials().catch(()=>[]),loadGeneratedMaterials(),loadBuildingIdentities(),
  loadPhotoFacades('./facades/residential-cutout-v2.webp').catch(()=>[]),loadFacadeImage('./facades/bronze.jpg').catch(()=>null),
  loadPhotoFacades('./facades/strip-resort-atlas-v359.jpg?v=359').catch(()=>[]),loadMobileFacades().catch(()=>[]),
  loadPhotoFacades('./facades/strip-inpaint-atlas-v1.webp').catch(()=>[]),
  loadProjectedFacade('./facades/666-hellfire-wall-v3.webp').catch(()=>loadProjectedFacade('./facades/666-gothic-facade-v2.webp').catch(()=>null)),
  loadProjectedFacade('./facades/666-mural-facade-v2.webp').catch(()=>null),
  loadProjectedFacade('./facades/666-podium-facade-v2.webp').catch(()=>null),
  loadPhotoFacades('./facades/strip-resort-variations-v291.webp').catch(()=>[]),
  // One shared eight-elevation atlas covers the city's ordinary walls. The
  // six-elevation atlas remains a fallback when an older cached build lacks it.
  loadPhotoFacades('./facades/whole-city-building-atlas-v324.webp').catch(()=>loadPhotoFacades('./facades/city-photo-elevations-v324.webp').catch(()=>[])),
  loadPhotoFacades('./facades/non-strip-inpaint-atlas-v1.png?v=1').catch(()=>[]),
  loadFacadeImage('./facades/photoreal-hotel-v339.jpg').catch(()=>null),
  loadFacadeImage('./facades/strip-photoreal-hotel-v1.jpg').catch(()=>null),
  loadPhotoFacades('./facades/vegas-resort-materials-v340.jpg').then(maps=>{for(const map of maps){map.wrapS=map.wrapT=THREE.RepeatWrapping;const glow=getFacadeEmissiveMap(map);if(glow)glow.wrapS=glow.wrapT=THREE.RepeatWrapping;map.needsUpdate=true;}return maps;}).catch(()=>[]),
  loadPremiumSurfaceTextures().catch(()=>[]),
  fetch('./data/neighborhood-skins.json',{cache:'force-cache'}).then(response=>{if(!response.ok)throw Error(`Neighborhood data HTTP ${response.status}`);return response.json();}).catch(()=>null),
  Promise.all([
   './facades/neighborhood-atlas-01.jpg','./facades/neighborhood-atlas-02.jpg','./facades/neighborhood-atlas-03.jpg','./facades/neighborhood-atlas-04.jpg',
   './facades/neighborhood-atlas-05.jpg','./facades/neighborhood-atlas-06.jpg','./facades/residential-wallpaper-atlas.jpg','./facades/strip-wallpaper-atlas.jpg'
  ].map(path=>loadFacadeImage(`${path}?v=github-neighborhood-skins-1`).catch(()=>null))),
 Promise.all([
   './facades/nlv-residential-atlas-v1.webp','./facades/nlv-commercial-atlas-v1.webp','./facades/nlv-industrial-atlas-v1.webp'
  ].map(path=>loadPhotoFacades(`${path}?v=1`).catch(()=>[]))),
 Promise.all([
   './facades/henderson-residential-atlas-v1.webp','./facades/henderson-commercial-atlas-v1.webp','./facades/henderson-industrial-atlas-v1.webp'
  ].map(path=>loadPhotoFacades(`${path}?v=1`).catch(()=>[]))),
 Promise.all([
   './facades/paradise-residential-atlas-v1.webp','./facades/paradise-commercial-atlas-v1.webp','./facades/paradise-industrial-atlas-v1.webp'
  ].map(path=>loadPhotoFacades(`${path}?v=1`).catch(()=>[]))),
 Promise.all([
   './facades/las-vegas-residential-atlas-v1.webp','./facades/las-vegas-commercial-atlas-v1.webp','./facades/las-vegas-industrial-atlas-v1.webp'
  ].map(path=>loadPhotoFacades(`${path}?v=1`).catch(()=>[]))),
 Promise.all([
   './facades/spring-valley-residential-atlas-v1.webp','./facades/spring-valley-commercial-atlas-v1.webp','./facades/spring-valley-industrial-atlas-v1.webp'
  ].map(path=>loadPhotoFacades(`${path}?v=1`).catch(()=>[]))),
 Promise.all([
   './facades/sunrise-manor-residential-atlas-v1.webp','./facades/sunrise-manor-commercial-atlas-v1.webp','./facades/sunrise-manor-industrial-atlas-v1.webp'
  ].map(path=>loadPhotoFacades(`${path}?v=1`).catch(()=>[]))),
 Promise.all(['./facades/summerlin-south-residential-atlas-v1.webp','./facades/summerlin-south-commercial-atlas-v1.webp'].map(path=>loadPhotoFacades(`${path}?v=1`).catch(()=>[]))),
 loadPhotoFacades('./facades/redrock-residential-atlas-v1.webp?v=1').catch(()=>[]),
 loadPhotoFacades('./facades/nellis-afb-residential-atlas-v1.webp?v=1').catch(()=>[]),
  loadPhotoFacades('./facades/vegas-photo-finishes-v1.webp').catch(()=>[]),
  loadPhotoFacades('./facades/strip-evening-finishes-v1.webp').catch(()=>[])
 ]).then(([photos,physical,generated,identities,homes,bronze,stripFacades,mobileFacades,stripPaintedFacades,infernal,infernalMural,infernalPodium,resortVariants,cityFacades,nonStripInpaintFacades,photorealHotel,stripPhotorealHotel,vegasFacades,premiumSurfaces,neighborhoodConfig,neighborhoodFacades,northLasVegasFacades,hendersonFacades,paradiseFacades,lasVegasFacades,springValleyFacades,sunriseManorFacades,summerlinSouthFacades,redrockResidentialFacades,nellisResidentialFacades,photoFinishes,stripEveningFinishes])=>{
  for(const map of [...photoFinishes.slice(0,2),...stripEveningFinishes]){map.wrapS=map.wrapT=THREE.RepeatWrapping;map.needsUpdate=true;}
  const stripVariantFacades=resortVariants.length===6?resortVariants:photos;
  const flatRoof=physical[4]?.clone();if(flatRoof){flatRoof.channel=0;flatRoof.colorSpace=THREE.SRGBColorSpace;flatRoof.needsUpdate=true;}
  const neighborhoods=projectNeighborhoodZones(neighborhoodConfig,origin,bounds);
  const neighborhoodRoofs=neighborhoods.map(zone=>createNeighborhoodRoofMap(zone.kind,NEIGHBORHOOD_ROOF_COLORS[zone.kind],zone.skinIndex));
  generated={...generated,stripEveningFinishes,photoFinishes,nonStripInpaintFacades,premiumSurfaces,vegasFacades,photorealHotel,stripPhotorealHotel,cityFacades,homes,bronze,flatRoof,stripFacades,mobileFacades,stripPaintedFacades,stripVariantFacades,neighborhoodFacades,neighborhoodRoofs,northLasVegasFacades,hendersonFacades,paradiseFacades,lasVegasFacades,springValleyFacades,sunriseManorFacades,summerlinSouthFacades:[summerlinSouthFacades[0],summerlinSouthFacades[1],springValleyFacades[2]],redrockFacades:[redrockResidentialFacades,springValleyFacades[1],springValleyFacades[2]],nellisAfbFacades:[nellisResidentialFacades,sunriseManorFacades[1],sunriseManorFacades[2]],infernal,infernalMural,infernalPodium};
  const textures=[...new Set([...stripEveningFinishes,...photoFinishes,...vegasFacades,...photos,...cityFacades,...nonStripInpaintFacades,...physical,...homes,...stripFacades,...stripPaintedFacades,...stripVariantFacades,...neighborhoodFacades,...neighborhoodRoofs,...northLasVegasFacades.flat(),...hendersonFacades.flat(),...paradiseFacades.flat(),...lasVegasFacades.flat(),...springValleyFacades.flat(),...sunriseManorFacades.flat(),...summerlinSouthFacades.flat(),...redrockResidentialFacades,...nellisResidentialFacades,bronze,...Object.values(generated),flatRoof].filter(value=>value?.isTexture))];
  return {photos,physical,generated,identities,neighborhoods,atlas:createSkinAtlas(textures)};
 });
}
export function createSkinAtlas(textures){
 if(!textures.length)return null;
 const columns=8,rows=2**Math.ceil(Math.log2(Math.ceil(textures.length/columns))),cell=128,pad=4;
 const canvas=document.createElement('canvas'),glowCanvas=document.createElement('canvas');
 canvas.width=glowCanvas.width=columns*cell;canvas.height=glowCanvas.height=rows*cell;
 const context=canvas.getContext('2d'),glowContext=glowCanvas.getContext('2d'),rects=new Map();
 // Keep alpha from genuine faÃ§ade cutouts when building the distant-skin atlas.
 glowContext.fillStyle='#000';glowContext.fillRect(0,0,canvas.width,canvas.height);
 function drawPadded(ctx,image,x,y){
  if(!image)return;
  const s=cell-2*pad;ctx.drawImage(image,x+pad,y+pad,s,s);
  ctx.drawImage(image,0,0,1,image.height,x,y+pad,pad,s);
  ctx.drawImage(image,image.width-1,0,1,image.height,x+cell-pad,y+pad,pad,s);
  ctx.drawImage(image,0,0,image.width,1,x,y,cell,pad);
  ctx.drawImage(image,0,image.height-1,image.width,1,x,y+cell-pad,cell,pad);
 }
 textures.forEach((texture,i)=>{
  const x=i%columns*cell,y=Math.floor(i/columns)*cell;
  drawPadded(context,texture.image,x,y);drawPadded(glowContext,getFacadeEmissiveMap(texture)?.image,x,y);
  rects.set(texture,[(x+pad)/canvas.width,1-(y+cell-pad)/canvas.height,(cell-2*pad)/canvas.width,(cell-2*pad)/canvas.height]);
 });
 const map=new THREE.CanvasTexture(canvas),emissiveMap=new THREE.CanvasTexture(glowCanvas);
 for(const texture of [map,emissiveMap]){texture.colorSpace=THREE.SRGBColorSpace;texture.anisotropy=2;texture.generateMipmaps=false;texture.minFilter=THREE.LinearFilter;}
 return {map,emissiveMap,rects,textureCount:textures.length};
}
