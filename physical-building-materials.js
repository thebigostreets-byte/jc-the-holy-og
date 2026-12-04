import {isStripBenchmark,benchmarkMaterialGLSL,cityFacadeMaterialGLSL} from './strip-benchmark-materials.js';
import * as THREE from './three.module.js';
import {facadeTextureSize} from './photo-facades.js';
import {generatedBuildingKind} from './generated-materials.js?v=227';
import {identityPalette} from './building-identities.js?v=267';
import {homeStyleForBuilding,neighborhoodFacadeAtlasVariants} from './neighborhood-homes.js?v=community-skins-12';
let pending;
const REGION_WALL_COLORS={warm:'#d8c6a8',sand:'#cab796',ochre:'#d0a879',stucco:'#c1b7a8',cream:'#ded4bd',sage:'#bac3b1',buff:'#d2bc97',steel:'#9faab1'};
export const HELL_CITY_COLORS=['#e86d57','#ea9b55','#d64c52','#bd6546','#954049','#f4b968'];
export function hellCityColor(id,base='#ffffff'){
 return base;
}
export function loadPhysicalMaterials(){
 return pending ||= new Promise((resolve,reject)=>{
  const image=new Image(),timer=setTimeout(()=>reject(Error('Material download timed out')),8000);
  image.onerror=()=>{clearTimeout(timer);reject(Error('Materials unavailable'));};
  image.onload=()=>{clearTimeout(timer);try{
   const maps=[],cell=facadeTextureSize();
   for(let i=0;i<6;i++){
    const canvas=document.createElement('canvas');canvas.width=canvas.height=cell;
    canvas.getContext('2d').drawImage(image,(i%3)*image.width/3,Math.floor(i/3)*image.height/2,image.width/3,image.height/2,0,0,cell,cell);
    const map=new THREE.CanvasTexture(canvas);map.colorSpace=THREE.SRGBColorSpace;
    map.wrapS=map.wrapT=THREE.RepeatWrapping;map.anisotropy=2;
    if(i===4){map.channel=1;map.colorSpace=THREE.NoColorSpace;}
    maps.push(map);
   }
   resolve(maps);
  }catch(error){reject(error);}};
  image.src='./facades/physical-materials-v1.webp';
 });
}
export function buildingHash(id){let hash=2166136261;for(const c of id){hash^=c.charCodeAt(0);hash=Math.imul(hash,16777619);}return hash>>>0;}
// Appearance is a fictional, deterministic art assignment, not surveyed paint.
export function buildingSurface(id,height,photos,physical,identity=null,generated={},neighborhood='default',shape={}){
 const photoScale=photos.length>=6?[10,13]:[9,12];
 const h=buildingHash(id),paint=['#f1eee7','#ddd5c8','#c8c4bc','#d8d0c0','#c6b9a6','#e2deda'];
 const physicalAt=index=>physical.length?(physical[index%physical.length]||physical[0]||null):null;
 let map,scale=[4,4],roughness=.86,metalness=0,color='#ffffff',kind='facade',homeStyle=null,skinKey='';
 if(height>=24&&photos.length){const slot=photos.length>=6?[0,5,1,2,3,4,0,5][(h>>>16)%8]:h%photos.length;map=photos[slot];scale=photoScale;const glass=photos.length>=6?(slot===0||slot===5):slot===0;roughness=glass?.36:.82;metalness=glass?.12:0;}
 // Short GIS extrusions are usually houses, shops, and low-rise service buildings.
 // Giving them high-rise window photos made the whole city read as repeated towers.
 else if(height<12&&physical.length){
  const isHome=generatedBuildingKind(identity,height,shape)==='residential';
  homeStyle=isHome?homeStyleForBuilding(neighborhood,id,shape.neighborhoodZone?.kind):null;
  if(photos.length>=6){
   const index=isHome?({'stucco':3,'concrete':5,'brick':2,'stone':1}[homeStyle]):[1,2,5,4][h%4];
   map=photos[index];kind=isHome?`photo home ${homeStyle}`:'photo low-rise';scale=[1,1];color='#ffffff';roughness=.82;metalness=0;
  }else{
   const index=isHome?({'stucco':0,'concrete':1,'brick':2,'stone':3}[homeStyle]):[0,0,1,2,3,5][h%6];map=physicalAt(index);kind=['painted stucco','concrete','brick','stone','roof aggregate','painted metal'][index];
   scale=index===0?[2,2]:index===2?[3,3]:[4,4];color=index===0?paint[h%paint.length]:'#ffffff';roughness=index===5?.58:.94;metalness=index===5?.22:0;
  }
 }
 else if(photos.length&&(height>=8 || !physical.length || h%5!==0)){map=photos[(1+h%4)%photos.length];scale=photos.length>=6?[10,13]:[6,6];color=photos.length>=6?'#ffffff':paint[h%paint.length];}
 else {
  const index=[0,0,1,2,3,5][h%6];map=physicalAt(index);
  kind=['painted stucco','concrete','brick','stone','roof aggregate','painted metal'][index];
  scale=index===0?[2,2]:index===2?[3,3]:[4,4];
  color=index===0?paint[h%paint.length]:'#ffffff';roughness=index===5?.58:.94;metalness=index===5?.22:0;
 }
 const signature=buildingHash(id+':identity'),palette=identityPalette(identity?.displayName||identity?.name);
 if(palette){map=(palette.asset?generated[palette.asset]:null)||(!palette.asset?photos[palette.photo]:null)||physicalAt(palette.roughness<.4?5:3);color=palette.color;roughness=palette.roughness;kind='landmark facade';scale=palette.scale||photoScale;metalness=palette.roughness<.4?.12:0;skinKey=palette.profile||'landmark-'+palette.photo;}
 const generatedKind=generatedBuildingKind(identity,height,shape);
 if(generatedKind==='casino'&&photos.length>=6){map=photos[4];scale=[1,1];roughness=.65;metalness=.05;color='#ffffff';kind='photo casino';}
 else if(generatedKind&&generatedKind!=='residential'&&generated[generatedKind]){map=generated[generatedKind];scale=generatedKind==='casino'?[32,24]:[8,6];roughness=generatedKind==='casino'?.65:.96;metalness=0;color='#ffffff';kind='generated '+generatedKind;}
 if(generatedKind==='residential'&&!palette){
  homeStyle=homeStyleForBuilding(neighborhood,id,shape.neighborhoodZone?.kind);const index={stucco:0,concrete:1,brick:2,stone:3}[homeStyle];
  const imageIndex={stucco:3,concrete:5,brick:2,stone:1}[homeStyle];
  // Dedicated full-house elevations take priority over the generic city
  // facade atlas. They include the garage, entry, windows and roofline that
  // make low Las Vegas footprints read as homes instead of small towers.
  const facade=generated.homes?.[index]||(photos.length>=6?photos[imageIndex]:generated.residential);
  if(facade){map=facade;scale=[1,1];roughness=.9;metalness=0;color='#ffffff';kind=generated.homes?.includes(facade)?'photo Las Vegas home '+homeStyle:'photo home '+homeStyle;}
  skinKey='home-'+homeStyle;
 }
 if(generatedKind==='residential'&&!palette&&shape.neighborhoodZone?.palette in REGION_WALL_COLORS)
  color=REGION_WALL_COLORS[shape.neighborhoodZone.palette];
 else if(!palette&&generatedKind!=='casino'&&height<24&&shape.neighborhoodZone?.palette in REGION_WALL_COLORS)
  color=REGION_WALL_COLORS[shape.neighborhoodZone.palette];
 // Additional shared photographic elevations for ordinary commercial buildings.
 // Homes, authored identities and Strip resorts retain their semantic materials.
 const cityFacades=generated.cityFacades||[];
 const nonStripInpaintFacades=generated.nonStripInpaintFacades||[];
 if(!palette&&generatedKind!=='residential'&&cityFacades.length>=6){
  // The eight-cell architectural atlas includes bronze and blue towers,
  // masonry, balconies, shops, stucco, industry, and a roof-only photograph.
  // Select wall cells by use and height; the roof cell never goes on a wall.
  const category=identity?.category||'';
  const slots=cityFacades.length>=8
   ? /apartment|hotel|residential/i.test(category)&&height>=12?[3,2,1]
    : /industrial|warehouse/i.test(category)?[6,2]
    : height>=24?[0,1,2]:height>=12?[2,1,4]:[4,6,2]
   : height>=24?[0,5]:height>=12?[1,2,4]:[2,4];
  const slot=slots[(h>>>9)%slots.length];map=cityFacades[slot];scale=[1,1];color='#ffffff';
  const glass=cityFacades.length>=8?[0,1].includes(slot):[0,5].includes(slot);
  roughness=glass?.38:.88;metalness=glass?.06:0;kind='photo city elevation';skinKey='city-photo-'+slot;
 }
 // Apply resort photography across the complete Strip footprint corridor.
 // The previous height cutoff left low casino podiums, garages, retail wings,
 // and service buildings on generic city skins, creating visible gaps.
 if(!palette&&shape.stripTile!==true&&nonStripInpaintFacades.length>=6&&generatedKind!=='residential'){
  const category=identity?.category||'';
  const slotSet=/industrial|warehouse/i.test(category)?[3]:height>=24?[2,4]:height>=12?[4,2,5]:[1,5,0];
  const slot=slotSet[(h>>>10)%slotSet.length];map=nonStripInpaintFacades[slot];scale=[1,1];color='#ffffff';roughness=slot===2?.4:.86;metalness=slot===2?.06:0;kind='generated non-Strip inpaint facade';skinKey=`non-strip-inpaint-${slot}`;homeStyle=null;
 }
 const stripFacades=generated.stripFacades||[];
 const stripPaintedFacades=generated.stripPaintedFacades||[];
 const stripVariantFacades=generated.stripVariantFacades||[];
 const stripPhoto=Number.isInteger(palette?.stripPhoto)?palette.stripPhoto:null;
 if((stripFacades.length>=6||stripPaintedFacades.length>=6)&&((stripPhoto!==null&&(!palette?.asset||!generated[palette.asset]))||(shape.stripTile===true&&generatedKind!=='residential'&&!palette?.asset))){
  // Keep the pyramid silhouette on the named Luxor, and use the generated
  // transparent facade sprites for Strip buildings and other resort identities.
  const luxorCutout=stripPhoto===2&&stripFacades.length>=6;
  const pool=luxorCutout?stripFacades:(stripPhoto===null&&stripVariantFacades.length>=6&&((h>>>11)&1))?stripVariantFacades:stripPaintedFacades.length>=6?stripPaintedFacades:stripFacades;
  const seed=Number.isInteger(shape.stripStyle)?shape.stripStyle+(h>>>16):h>>>16;
  const slot=stripPhoto===null?(pool===stripFacades?[0,1,3,4,5][seed%5]:seed%pool.length):stripPhoto%pool.length;
  map=pool[slot];scale=[1,1];roughness=[0,2,4].includes(slot)?.34:.76;metalness=[0,2,4].includes(slot)?.08:0;color='#ffffff';
  kind='masked Strip resort facade';skinKey=`${pool===stripVariantFacades?'strip-variant':pool===stripPaintedFacades?'strip-inpaint':'strip-resort'}-${slot}`;homeStyle=null;
 }
 // Only use the low-cost atlas as a fallback when resort artwork is unavailable.
 if(!palette&&shape.stripTile===true&&height>=24&&generatedKind!=='residential'&&!stripPaintedFacades.length&&!stripVariantFacades.length&&!stripFacades.length&&generated.mobileFacades?.length===4){map=generated.mobileFacades[(h%2)*2];scale=[1,1];kind='baked mobile resort surface';skinKey='mobile-resort-'+h%2;roughness=.8;metalness=0;}
 if((id==='NGA14-536631'||/^666$|^MGM Grand(?: Hotel & Casino)?$/i.test(identity?.displayName||identity?.name||''))&&generated.infernal){map=generated.infernal;scale=[1,1];roughness=.42;metalness=.08;color='#ffffff';kind='masked 666 infernal facade';skinKey='666-infernal-v2';homeStyle=null;}
 // Generic paint and bare material assignments are emergency fallbacks only.
 // A missing dedicated skin uses shared photographic elevations on the same mesh.
 // Universal fallback precedence: city atlas, ordinary facade photos, then
 // resort photos. Dedicated home/Strip/photo skins selected above keep priority;
 // physical textures are used only when every photographic pool is unavailable.
 const photoPool=photos.length?photos:cityFacades.length?cityFacades:generated.vegasFacades||[];
 // Only keep an authored image when it is from a photographic facade set.
 // Procedural/painted fallback maps (including generated category swatches)
 // can look flat on small GIS extrusions, so route every building category
 // through a shared photo elevation when its dedicated skin is not a photo.
 const photographicSkins=[...photos,...cityFacades,...nonStripInpaintFacades,...(generated.homes||[]),...(generated.northLasVegasFacades||[]).flat(),...stripFacades,...stripPaintedFacades,...stripVariantFacades,...(generated.mobileFacades||[]),...(generated.vegasFacades||[]),generated.photorealHotel,generated.stripPhotorealHotel,generated.residential,generated.infernal,generated.infernalMural,generated.infernalPodium].filter(Boolean);
 const authoredPhoto=!!map&&(photographicSkins.includes(map)||(!!palette&&!physical.includes(map)));
 if(photoPool.length&&!authoredPhoto){
  const slot=(h>>>9)%photoPool.length;map=photoPool[slot];scale=[1,1];color=palette?.color||'#ffffff';
  kind=generatedKind==='residential'?'photo home '+homeStyle:'photo fallback elevation';skinKey=generatedKind==='residential'?'home-'+homeStyle:'photo-fallback-'+slot;roughness=.85;metalness=0;
 }
 if(!map){map=null;kind='untextured emergency fallback';skinKey='untextured-no-assets';color='#c8c4bc';roughness=.96;metalness=0;}
 // Repeat real window bays at architectural metre scale rather than stretch
 // one complete hotel image over every source wall, regardless of its size.
 const vegasPhoto=generated.vegasFacades?.length===6&&kind!=='masked Strip resort facade'&&generatedKind!=='residential'&&(Number.isInteger(palette?.vegasSlot)||(shape.stripTile===true&&height>=12));
 if(vegasPhoto){const slot=Number.isInteger(palette?.vegasSlot)?palette.vegasSlot:[0,1,3,4,5][(h>>>8)%5];map=generated.vegasFacades[slot];scale=[24,32];roughness=[0,2,4].includes(slot)?.32:.8;metalness=[0,2,4].includes(slot)?.14:0;color='#ffffff';kind='photographic Vegas resort material';skinKey='vegas-resort-material-'+slot;homeStyle=null;}
 const photorealTower=!vegasPhoto&&!!generated.photorealHotel&&!palette&&height>=24&&generatedKind!=='residential';
 if(photorealTower){map=generated.photorealHotel;scale=[24,32];roughness=.38;metalness=.08;color='#ffffff';kind='photographic limestone and glazing';skinKey='photo-tiled-hotel-v339';}
 const stripTowerFacades=[...(generated.vegasFacades?.length===6?generated.vegasFacades:[]),...(generated.stripPhotorealHotel?[generated.stripPhotorealHotel]:[])];
 const stripPhotorealTower=stripTowerFacades.length>0&&shape.stripTile===true&&!palette&&height>=24&&generatedKind!=='residential';
 if(stripPhotorealTower){
  const slot=(h>>>12)%stripTowerFacades.length,customHotel=stripTowerFacades[slot]===generated.stripPhotorealHotel;
  map=stripTowerFacades[slot];scale=[24,32];roughness=customHotel?.4:[0,2,4].includes(slot)?.32:.8;metalness=customHotel?.06:[0,2,4].includes(slot)?.14:0;color='#ffffff';
  kind='photographic Strip hotel';skinKey=customHotel?'strip-photoreal-hotel-v1':`strip-photoreal-resort-${slot}`;homeStyle=null;
 }
 const neighborhoodZone=shape.neighborhoodZone,neighborhoodFacades=generated.neighborhoodFacades;let neighborhoodPhoto=false;
 const dedicatedStripResort=neighborhoodZone?.name==='The Las Vegas Strip'&&(vegasPhoto||kind==='masked Strip resort facade'||stripPhotorealTower);
 if(neighborhoodZone&&!palette&&!dedicatedStripResort&&Array.isArray(neighborhoodFacades)&&neighborhoodFacades.length===8){
  const variants=neighborhoodFacadeAtlasVariants(neighborhoodZone),variant=(h+Math.floor(height/3)+Math.floor((Number(shape.width)||0)/5))%3,atlasIndex=variants[variant],regionalFacade=neighborhoodFacades[atlasIndex];
  if(regionalFacade){map=regionalFacade;scale=[1,1];
   const stripColors=['#fff0d8','#f4c4d0','#f6d49e','#c4e4ed','#d4c8f0','#f0c8a8','#d7e8c8'];
   color=neighborhoodZone.name==='The Las Vegas Strip'?stripColors[(h>>>12)%stripColors.length]:(REGION_WALL_COLORS[neighborhoodZone.palette]||'#ffffff');
   roughness=.68;metalness=/resort|commercial|industrial|urban/.test(neighborhoodZone.kind)?.25:.07;kind=`photo neighborhood ${neighborhoodZone.kind}`;skinKey=`neighborhood-${neighborhoodZone.kind}-${atlasIndex}-v${variant}`;neighborhoodPhoto=true;}
 }
 const nlvFacades=generated.northLasVegasFacades||[],nlvKind=neighborhoodZone?.kind||'';
 if(neighborhoodZone?.name?.startsWith('North Las Vegas ')&&!palette&&nlvFacades.length===3){
  const category=/industrial/.test(nlvKind)?2:/commercial|urban|resort/.test(nlvKind)?1:0,pool=nlvFacades[category];
  if(Array.isArray(pool)&&pool.length>=6){const use=category===0?(height>=8?[3,4,5]:[0,1,2]):category===1?(height>=12?[3,4]:[0,1,2]):[0,1,2,3,4,5],variant=use[(h+Math.floor(height/3)+Math.floor((Number(shape.width)||0)/5))%use.length];
   map=pool[variant];scale=[1,1];color='#ffffff';roughness=category===2?.76:.86;metalness=category===2?.08:0;
   kind=`photo North Las Vegas ${['residential','commercial','industrial'][category]} facade`;skinKey=`north-las-vegas-${['residential','commercial','industrial'][category]}-${variant}-v1`;homeStyle=null;neighborhoodPhoto=true;}
 }
 const hendersonFacades=generated.hendersonFacades||[],hendersonKind=neighborhoodZone?.kind||'';
 if(neighborhoodZone?.name?.startsWith('Henderson zoning ')&&!palette&&hendersonFacades.length===3){
  const category=/industrial/.test(hendersonKind)?2:/commercial|urban/.test(hendersonKind)?1:0,pool=hendersonFacades[category];
  if(Array.isArray(pool)&&pool.length>=6){const use=category===0?(height>=8?[3,4,5]:[0,1,2]):category===1?(height>=12?[3,4]:[0,1,2]):[0,1,2,3,4,5],variant=use[(h+Math.floor(height/3)+Math.floor((Number(shape.width)||0)/5))%use.length];
   map=pool[variant];scale=[1,1];color='#ffffff';roughness=category===2?.76:.86;metalness=category===2?.08:0;
   kind=`photo Henderson ${['residential','commercial','industrial'][category]} facade`;skinKey=`henderson-${['residential','commercial','industrial'][category]}-${variant}-v1`;homeStyle=null;neighborhoodPhoto=true;}
 }
 const paradiseFacades=generated.paradiseFacades||[],paradiseKind=neighborhoodZone?.kind||'';
 if(neighborhoodZone?.name?.startsWith('Paradise zoning ')&&!palette&&paradiseFacades.length===3){
  const category=/industrial/.test(paradiseKind)?2:/commercial|urban/.test(paradiseKind)?1:0,pool=paradiseFacades[category];
  if(Array.isArray(pool)&&pool.length>=6){const use=category===0?(height>=8?[3,4,5]:[0,1,2]):category===1?(height>=12?[3,4]:[0,1,2]):[0,1,2,3,4,5],variant=use[(h+Math.floor(height/3)+Math.floor((Number(shape.width)||0)/5))%use.length];
   map=pool[variant];scale=[1,1];color='#ffffff';roughness=category===2?.76:.86;metalness=category===2?.08:0;
   kind=`photo Paradise ${['residential','commercial','industrial'][category]} facade`;skinKey=`paradise-${['residential','commercial','industrial'][category]}-${variant}-v1`;homeStyle=null;neighborhoodPhoto=true;}
 }
 const lasVegasFacades=generated.lasVegasFacades||[],lasVegasKind=neighborhoodZone?.kind||'';
 if(neighborhoodZone?.name?.startsWith('City of Las Vegas zoning ')&&!palette&&lasVegasFacades.length===3){
  const category=/industrial/.test(lasVegasKind)?2:/commercial|urban/.test(lasVegasKind)?1:0,pool=lasVegasFacades[category];
  if(Array.isArray(pool)&&pool.length>=6){const use=category===0?(height>=8?[3,4,5]:[0,1,2]):category===1?(height>=12?[3,4]:[0,1,2]):[0,1,2,3,4,5],variant=use[(h+Math.floor(height/3)+Math.floor((Number(shape.width)||0)/5))%use.length];
   map=pool[variant];scale=[1,1];color='#ffffff';roughness=category===2?.76:.86;metalness=category===2?.08:0;
   kind=`photo Las Vegas ${['residential','commercial','industrial'][category]} facade`;skinKey=`las-vegas-${['residential','commercial','industrial'][category]}-${variant}-v1`;homeStyle=null;neighborhoodPhoto=true;}
 }
 const springValleyFacades=generated.springValleyFacades||[],springValleyKind=neighborhoodZone?.kind||'';
 if(neighborhoodZone?.name?.startsWith('Spring Valley zoning ')&&!palette&&springValleyFacades.length===3){
  const category=/industrial/.test(springValleyKind)?2:/commercial|urban/.test(springValleyKind)?1:0,pool=springValleyFacades[category];
  if(Array.isArray(pool)&&pool.length>=6){const use=category===0?(height>=8?[3,4,5]:[0,1,2]):category===1?(height>=12?[3,4]:[0,1,2]):[0,1,2,3,4,5],variant=use[(h+Math.floor(height/3)+Math.floor((Number(shape.width)||0)/5))%use.length];
   map=pool[variant];scale=[1,1];color='#ffffff';roughness=category===2?.76:.86;metalness=category===2?.08:0;
   kind=`photo Spring Valley ${['residential','commercial','industrial'][category]} facade`;skinKey=`spring-valley-${['residential','commercial','industrial'][category]}-${variant}-v1`;homeStyle=null;neighborhoodPhoto=true;}
 }
 const sunriseManorFacades=generated.sunriseManorFacades||[],sunriseManorKind=neighborhoodZone?.kind||'';
 if(neighborhoodZone?.name?.startsWith('Sunrise Manor zoning ')&&!palette&&sunriseManorFacades.length===3){
  const category=/industrial/.test(sunriseManorKind)?2:/commercial|urban/.test(sunriseManorKind)?1:0,pool=sunriseManorFacades[category];
  if(Array.isArray(pool)&&pool.length>=6){const use=category===0?(height>=8?[3,4,5]:[0,1,2]):category===1?(height>=12?[3,4]:[0,1,2]):[0,1,2,3,4,5],variant=use[(h+Math.floor(height/3)+Math.floor((Number(shape.width)||0)/5))%use.length];
   map=pool[variant];scale=[1,1];color='#ffffff';roughness=category===2?.76:.86;metalness=category===2?.08:0;
   kind=`photo Sunrise Manor ${['residential','commercial','industrial'][category]} facade`;skinKey=`sunrise-manor-${['residential','commercial','industrial'][category]}-${variant}-v1`;homeStyle=null;neighborhoodPhoto=true;}
 }
 const winchesterFacades=generated.paradiseFacades||[],winchesterKind=neighborhoodZone?.kind||'';
 if(neighborhoodZone?.name?.startsWith('Winchester zoning ')&&!palette&&winchesterFacades.length===3){
  const category=/industrial/.test(winchesterKind)?2:/commercial|urban/.test(winchesterKind)?1:0,pool=winchesterFacades[category];
  if(Array.isArray(pool)&&pool.length>=6){const use=category===0?(height>=8?[3,4,5]:[0,1,2]):category===1?(height>=12?[3,4]:[0,1,2]):[0,1,2,3,4,5],variant=use[(h+Math.floor(height/3)+Math.floor((Number(shape.width)||0)/5))%use.length];
   map=pool[variant];scale=[1,1];color='#ffffff';roughness=category===2?.76:.86;metalness=category===2?.08:0;
   kind=`photo Winchester ${['residential','commercial','industrial'][category]} facade`;skinKey=`winchester-${['residential','commercial','industrial'][category]}-${variant}-v1`;homeStyle=null;neighborhoodPhoto=true;}
 }
 const enterpriseFacades=generated.springValleyFacades||[],enterpriseKind=neighborhoodZone?.kind||'';
 if(neighborhoodZone?.name?.startsWith('Enterprise zoning ')&&!palette&&enterpriseFacades.length===3){
  const category=/industrial/.test(enterpriseKind)?2:/commercial|urban/.test(enterpriseKind)?1:0,pool=enterpriseFacades[category];
  if(Array.isArray(pool)&&pool.length>=6){const use=category===0?(height>=8?[3,4,5]:[0,1,2]):category===1?(height>=12?[3,4]:[0,1,2]):[0,1,2,3,4,5],variant=use[(h+Math.floor(height/3)+Math.floor((Number(shape.width)||0)/5))%use.length];
   map=pool[variant];scale=[1,1];color='#ffffff';roughness=category===2?.76:.86;metalness=category===2?.08:0;
   kind=`photo Enterprise ${['residential','commercial','industrial'][category]} facade`;skinKey=`enterprise-${['residential','commercial','industrial'][category]}-${variant}-v1`;homeStyle=null;neighborhoodPhoto=true;}
 }
 const loneMountainFacades=generated.springValleyFacades||[],loneMountainKind=neighborhoodZone?.kind||'';
 if(neighborhoodZone?.name?.startsWith('Lone Mountain zoning ')&&!palette&&loneMountainFacades.length===3){
  const category=/industrial/.test(loneMountainKind)?2:/commercial|urban/.test(loneMountainKind)?1:0,pool=loneMountainFacades[category];
  if(Array.isArray(pool)&&pool.length>=6){const use=category===0?(height>=8?[3,4,5]:[0,1,2]):category===1?(height>=12?[3,4]:[0,1,2]):[0,1,2,3,4,5],variant=use[(h+Math.floor(height/3)+Math.floor((Number(shape.width)||0)/5))%use.length];
   map=pool[variant];scale=[1,1];color='#ffffff';roughness=category===2?.76:.86;metalness=category===2?.08:0;
   kind=`photo Lone Mountain ${['residential','commercial','industrial'][category]} facade`;skinKey=`lone-mountain-${['residential','commercial','industrial'][category]}-${variant}-v1`;homeStyle=null;neighborhoodPhoto=true;}
 }
 const nellisAfbFacades=generated.nellisAfbFacades||[],nellisAfbKind=neighborhoodZone?.kind||'';
 if(neighborhoodZone?.name?.startsWith('Nellis AFB zoning ')&&!palette&&nellisAfbFacades.length===3){
  const category=/industrial/.test(nellisAfbKind)?2:/commercial|urban/.test(nellisAfbKind)?1:0,pool=nellisAfbFacades[category];
  if(Array.isArray(pool)&&pool.length>=6){const use=category===0?(height>=8?[3,4,5]:[0,1,2]):category===1?(height>=12?[3,4]:[0,1,2]):[0,1,2,3,4,5],variant=use[(h+Math.floor(height/3)+Math.floor((Number(shape.width)||0)/5))%use.length];
   map=pool[variant];scale=[1,1];color='#ffffff';roughness=category===2?.76:.86;metalness=category===2?.08:0;
   kind=`photo Nellis AFB ${['residential','commercial','industrial'][category]} facade`;skinKey=`nellis-afb-${['residential','commercial','industrial'][category]}-${variant}-v1`;homeStyle=null;neighborhoodPhoto=true;}
 }
 const redrockFacades=generated.redrockFacades||[],redrockKind=neighborhoodZone?.kind||'';
 if(neighborhoodZone?.name?.startsWith('Redrock zoning ')&&!palette&&redrockFacades.length===3){
  const category=/industrial/.test(redrockKind)?2:/commercial|urban/.test(redrockKind)?1:0,pool=redrockFacades[category];
  if(Array.isArray(pool)&&pool.length>=6){const use=category===0?(height>=8?[3,4,5]:[0,1,2]):category===1?(height>=12?[3,4]:[0,1,2]):[0,1,2,3,4,5],variant=use[(h+Math.floor(height/3)+Math.floor((Number(shape.width)||0)/5))%use.length];
   map=pool[variant];scale=[1,1];color='#ffffff';roughness=category===2?.76:.86;metalness=category===2?.08:0;
   kind=`photo Redrock ${['residential','commercial','industrial'][category]} facade`;skinKey=`redrock-${['residential','commercial','industrial'][category]}-${variant}-v1`;homeStyle=null;neighborhoodPhoto=true;}
 }
 const summerlinSouthFacades=generated.summerlinSouthFacades||[],summerlinSouthKind=neighborhoodZone?.kind||'';
 if(neighborhoodZone?.name?.startsWith('Summerlin South zoning ')&&!palette&&summerlinSouthFacades.length===3){
  const category=/industrial/.test(summerlinSouthKind)?2:/commercial|urban/.test(summerlinSouthKind)?1:0,pool=summerlinSouthFacades[category];
  if(Array.isArray(pool)&&pool.length>=6){const use=category===0?(height>=8?[3,4,5]:[0,1,2]):category===1?(height>=12?[3,4]:[0,1,2]):[0,1,2,3,4,5],variant=use[(h+Math.floor(height/3)+Math.floor((Number(shape.width)||0)/5))%use.length];
   map=pool[variant];scale=[1,1];color='#ffffff';roughness=category===2?.76:.86;metalness=category===2?.08:0;
   kind=`photo Summerlin South ${['residential','commercial','industrial'][category]} facade`;skinKey=`summerlin-south-${['residential','commercial','industrial'][category]}-${variant}-v1`;homeStyle=null;neighborhoodPhoto=true;}
 } const whitneyFacades=generated.sunriseManorFacades||[],whitneyKind=neighborhoodZone?.kind||'';
 if(neighborhoodZone?.name?.startsWith('Whitney zoning ')&&!palette&&whitneyFacades.length===3){
  const category=/industrial/.test(whitneyKind)?2:/commercial|urban/.test(whitneyKind)?1:0,pool=whitneyFacades[category];
  if(Array.isArray(pool)&&pool.length>=6){const use=category===0?(height>=8?[3,4,5]:[0,1,2]):category===1?(height>=12?[3,4]:[0,1,2]):[0,1,2,3,4,5],variant=use[(h+Math.floor(height/3)+Math.floor((Number(shape.width)||0)/5))%use.length];
   map=pool[variant];scale=[1,1];color='#ffffff';roughness=category===2?.76:.86;metalness=category===2?.08:0;
   kind=`photo Whitney ${['residential','commercial','industrial'][category]} facade`;skinKey=`whitney-${['residential','commercial','industrial'][category]}-${variant}-v1`;homeStyle=null;neighborhoodPhoto=true;}
 }
 // Ordinary Strip buildings use metre-scaled photographed construction
 // surfaces, with individual window and frame geometry supplied by the city
 // detail pass. Stretching whole resort photos across unrelated GIS walls
 // duplicated windows and erased the source buildings' actual proportions.
 // Authored landmark meshes retain their separate geometry and finish pass.
 const physicalStripBuilding=shape.stripTile===true&&height>=5&&generatedKind!=='residential'&&!palette&&!photographicSkins.includes(map);
 if(physicalStripBuilding&&physical.length){
  const style=((Number(shape.stripStyle)||0)%6+6)%6;
  const choices=height>=18?[[3,0],[1,5],[3,0],[5,3],[1,5],[5,1]][style]:[[3,0],[1,5],[2,3],[3,5],[1,0],[5,3]][style];
  const materialIndex=choices[(h>>>11)&1]??choices[0];
  const finishes={
   0:{name:'stucco',scale:[3,3],roughness:.92,metalness:0,color:'#e7d8bd'},
   1:{name:'concrete',scale:[3,3],roughness:.88,metalness:.02,color:'#c9c5ba'},
   2:{name:'brick',scale:[3,3],roughness:.9,metalness:0,color:'#d1b39c'},
   3:{name:'limestone',scale:[2.5,2.5],roughness:.84,metalness:.02,color:'#eadcc1'},
   5:{name:'painted metal',scale:[3,3],roughness:.62,metalness:.18,color:'#d5d9d6'}
  }[materialIndex];
  map=physicalAt(materialIndex);scale=finishes.scale;color=finishes.color;roughness=finishes.roughness;metalness=finishes.metalness;
  kind=`physical Strip ${finishes.name}`;skinKey=`strip-pbr-${style}-${materialIndex}`;homeStyle=null;neighborhoodPhoto=false;
 }
 // A complete house front can only be used on one road-facing source wall.
 // Regional wallpaper often contains several entrances, so homes retain a
 // single-house cell regardless of subsequent neighborhood atlas overrides.
 const residential=generatedKind==='residential'&&!palette;
 let sideSurface=null;
 if(residential){
  homeStyle=homeStyleForBuilding(neighborhood,id,shape.neighborhoodZone?.kind);
  const slot={stucco:0,concrete:1,brick:2,stone:3}[homeStyle];
  sideSurface={map:physicalAt(slot),scale:[3,3],color:'#ffffff',roughness:.94,metalness:0};
  map=sideSurface.map;scale=[3,3];color='#dfd2be';roughness=.94;metalness=0;
  kind='source-geometry home '+homeStyle;skinKey='source-wall-home-'+homeStyle;neighborhoodPhoto=false;
 }
 // Shared photographic finishes keep streets and distance views on the same materials.
 const finishes=generated.photoFinishes;
 const regionalKind=neighborhoodZone?.kind||'';
 if(finishes?.length===4&&!palette&&!/industrial/.test(regionalKind)){
  const slot=residential?3:height>=24?(h>>>12)%2:2;
  map=finishes[slot];color='#ffffff';
  scale=slot===0?[8,18]:slot===1?[13,12]:[1,1];
  roughness=[.32,.7,.81,.9][slot];metalness=slot===0?.1:0;
  kind='photographic Vegas finish';skinKey='vegas-photo-finish-'+slot;
  neighborhoodPhoto=slot>=2;
 }
 const casinoProperty=/casino|resort/i.test(identity?.category||'');
 if(casinoProperty&&finishes?.length===4&&!palette){
  const glass=height>=18&&(h>>>7)%3!==0;
  map=finishes[glass?0:1];color='#ffffff';
  scale=glass?[8,18]:[13,12];roughness=glass?.29:.58;metalness=glass?.18:.06;
  kind='photographic casino exterior';skinKey=glass?'casino-bronze-glass':'casino-limestone';
  neighborhoodPhoto=false;
 }
 // Keep landmark-specific finishes. The rest of the resort corridor shares
 // wall finishes chosen by building scale and by the nearest Strip district.
 const stripFinishes=generated.stripEveningFinishes;
 const stripPhotoWall=shape.stripTile===true&&!palette&&!residential&&stripFinishes?.length===4;
 if(stripPhotoWall){
  const district=Number.isInteger(shape.stripStyle)?shape.stripStyle:0;
  const slot=height<15?2:[0,1,3][(district+(h>>>14))%3];
  map=stripFinishes[slot];color='#ffffff';scale=[[16,20],[13,15],[15,8],[16,18]][slot];
  roughness=[.28,.72,.41,.65][slot];metalness=[.15,.02,.09,.04][slot];
  kind='photoreal Strip elevation';skinKey='strip-evening-'+slot;neighborhoodPhoto=false;
 }
 const layout=buildingHash([...id].reverse().join('')+':layout');
 const landmark=!!palette;
 const authoredPhotoSkin=!!map&&(photographicSkins.includes(map)||finishes?.includes(map)||stripPhotoWall),tint=new THREE.Color(!authoredPhotoSkin?hellCityColor(id,color):color);tint.offsetHSL(((layout>>>4)%17-8)/(landmark?900:230),((layout>>>10)%13-6)/(landmark?500:130),-((layout>>>17)%19)/(landmark?900:170));
 color='#'+tint.getHexString();
 scale=[scale[0]*(landmark?(.88+((layout>>>8)%25)/100):(.74+((layout>>>8)%53)/100)),scale[1]*(.9+((layout>>>21)%21)/100)];
 const variation=kind.startsWith('physical Strip ')?null:{seed:[h/4294967296*97,layout/4294967296*89],bandEvery:2+((layout>>>2)%4),bandStrength:landmark?.025:.035+((layout>>>12)%11)/100,weathering:.025+((layout>>>17)%10)/100,occupancy:.45+((layout>>>24)%45)/100};
 skinKey ||= generatedKind==='casino'?'fictional-casino':photos.includes(map)?'photo-'+photos.indexOf(map):'physical-'+physical.indexOf(map);
 // Every photo facade is selected deterministically per source ID and masked
 // to that building's own wall geometry. Material maps remain shared globally.
 // Full facade images, including the lightweight mobile atlas cells, are
 // projected once across each wall elevation. The building mesh is the mask.
 const imageMask=neighborhoodPhoto||(!vegasPhoto&&!photorealTower&&(cityFacades.includes(map)||photos.includes(map)||!!generated.homes?.includes(map)||(generated.northLasVegasFacades||[]).some(atlas=>atlas.includes(map))||stripFacades.includes(map)||stripPaintedFacades.includes(map)||stripVariantFacades.includes(map)||!!generated.mobileFacades?.includes(map)||!!neighborhoodFacades?.includes(map)||[generated.infernal,generated.infernalMural,generated.infernalPodium].filter(Boolean).includes(map)));
 const benchmark=isStripBenchmark(id);
 if(benchmark){roughness=.78;metalness=.02;}
 const alwaysLit=!kind.startsWith('physical Strip ')&&(skinKey.startsWith('strip-')||kind==='masked Strip resort facade'||kind==='baked mobile resort surface'||(shape.stripTile===true&&height>=24&&generatedKind!=='residential'));
 const daySurface=map?.userData?.daySurface||map,nightSurface=map?.userData?.nightSurface||map;
 if(id==='NGA14-369223'&&!vegasPhoto)return {map:null,daySurface:null,nightSurface:null,scale:[12,12],roughness:.42,metalness:.08,color:hellCityColor(id),kind:'holy Luxor',homeStyle:null,neighborhoodZone,skinKey:'holy-white-pyramid',imageMask:false,alwaysLit:false,benchmark:false,signature:signature.toString(16).padStart(8,'0'),patternOffset:0,variation:null};
 return {map,daySurface,nightSurface,casinoProperty,scale,roughness,metalness,color,kind,homeStyle,neighborhoodZone,skinKey,imageMask,alwaysLit,benchmark,residential,geometryWall:residential,sideSurface,signature:signature.toString(16).padStart(8,'0'),patternOffset:layout/4294967296,variation};
}

// Per-building uniforms keep window occupancy, panel tones and wear unique
// while reusing the same small texture pool and compiled GPU program.
export function installFacadeVariation(material,surface){
 if(!surface?.map||!surface.variation)return;
 const v=surface.variation,previous=material.onBeforeCompile,baseKey=material.customProgramCacheKey();
 material.userData.facadeVariation=v;material.userData.photoFacadeReflection=surface.imageMask===true;
 material.userData.stripBenchmark=!!surface.benchmark;
 material.onBeforeCompile=function(shader,renderer){
  previous.call(this,shader,renderer);
  shader.uniforms.jcFacadeLayout={value:new THREE.Vector4(...v.seed,v.bandEvery,v.bandStrength)};
  shader.uniforms.jcFacadeWear={value:new THREE.Vector2(v.weathering,v.occupancy)};
  shader.fragmentShader=`${surface.benchmark?benchmarkMaterialGLSL:surface.imageMask?cityFacadeMaterialGLSL:''}
uniform vec4 jcFacadeLayout;
uniform vec2 jcFacadeWear;
float jcFacadeNoise(vec2 cell){return fract(sin(dot(cell+jcFacadeLayout.xy,vec2(12.9898,78.233)))*43758.5453);}
`+shader.fragmentShader;
  shader.fragmentShader=shader.fragmentShader.replace('#include <map_fragment>',`#include <map_fragment>
#ifdef USE_MAP
 vec2 jcBay=floor(vMapUv*vec2(3.0,4.0));
 float jcTone=jcFacadeNoise(jcBay);
 float jcCourse=1.0-smoothstep(0.0,0.018,fract(vMapUv.y*4.0/jcFacadeLayout.z));
 diffuseColor.rgb*=1.0-jcFacadeWear.x*(0.2+0.8*jcTone)-jcCourse*jcFacadeLayout.w;
 // Dark glass gets varied curtains/reflections; bright masonry keeps its photo.
 float jcGlass=(1.0-smoothstep(0.08,0.24,max(sampledDiffuseColor.r,max(sampledDiffuseColor.g,sampledDiffuseColor.b))));
 diffuseColor.rgb*=1.0-jcGlass*jcTone*0.24;
#endif`);
  shader.fragmentShader=shader.fragmentShader.replace('#include <emissivemap_fragment>',`#include <emissivemap_fragment>
#ifdef USE_EMISSIVEMAP
 float jcOccupied=step(jcFacadeNoise(floor(vEmissiveMapUv*vec2(3.0,4.0))),jcFacadeWear.y);
 totalEmissiveRadiance*=jcOccupied;
#endif`);
  // Keep the photograph readable under the very dark Sin City night rig.
  // This is a small albedo lift, not a building-sized glow: the window mask
  // above still owns the strong nighttime emission.
  shader.fragmentShader=shader.fragmentShader.replace('#include <lights_fragment_end>',`#include <lights_fragment_end>
#ifdef USE_MAP
 totalEmissiveRadiance+=sampledDiffuseColor.rgb*${surface.benchmark?'0.04':'0.11'};
#endif`);
  if(!surface.benchmark&&surface.imageMask){
   shader.fragmentShader=shader.fragmentShader.replace('#include <roughnessmap_fragment>',`#include <roughnessmap_fragment>
#ifdef USE_MAP
roughnessFactor=jcCityFacadeRoughness(sampledDiffuseColor.rgb,roughnessFactor);
#endif`);
   shader.fragmentShader=shader.fragmentShader.replace('#include <metalnessmap_fragment>',`#include <metalnessmap_fragment>
#ifdef USE_MAP
metalnessFactor*=mix(0.15,1.0,jcCityFacadeGlass(sampledDiffuseColor.rgb));
#endif`);
  }
  if(surface.benchmark){
   shader.fragmentShader=shader.fragmentShader.replace('#include <roughnessmap_fragment>',`#include <roughnessmap_fragment>
#ifdef USE_MAP
roughnessFactor=jcBenchmarkRoughness(sampledDiffuseColor.rgb);
#endif`);
   shader.fragmentShader=shader.fragmentShader.replace('#include <metalnessmap_fragment>',`#include <metalnessmap_fragment>
#ifdef USE_MAP
metalnessFactor=0.02*jcBenchmarkGlass(sampledDiffuseColor.rgb);
#endif`);
  }
 };
 material.customProgramCacheKey=()=>`jc-facade-variation-v4:${surface.benchmark?'benchmark':surface.imageMask?'photo-city':'city'}:${baseKey}`;
}
// Meter-based projection avoids stretching windows over an entire skyscraper.
// Only walls are remapped; original aerial roof photographs keep their UVs.
export function wallUV(positions,normals,width,height,offsetX=0){
 const result=new Float32Array(positions.count*2);
 for(let i=0;i<positions.count;i++){
  const x=positions.getX(i),z=positions.getZ(i),nx=normals.getX(i),nz=normals.getZ(i);
  const length=Math.hypot(nx,nz)||1;
  result[i*2]=(x*nz-z*nx)/(length*width)+offsetX;
  result[i*2+1]=positions.getY(i)/height;
 }
 return result;
}

// Project one photographic facade image over each building's wall mask. The
// building wall mesh supplies the mask; the stable source geometry bounds map
// one image over each elevation instead of restarting a tiled texture per bay.
// Roof meshes keep their source aerial UVs and never use this projection.
export function maskedWallUV(positions,normals){
 const result=new Float32Array(positions.count*2);
 const planes=new Map(),vertexPlanes=[];
 for(let i=0;i<positions.count;i++){
  const x=positions.getX(i),y=positions.getY(i),z=positions.getZ(i);
  const angle=Math.round(Math.atan2(normals.getX(i),normals.getZ(i))*1000);
  const tx=Math.cos(angle/1000),tz=-Math.sin(angle/1000),u=x*tx+z*tz;
  const key=angle+':'+Math.round((-tz*x+tx*z)*2);
  let plane=planes.get(key);
  if(!plane){plane={left:u,right:u,base:y,top:y};planes.set(key,plane);}
  plane.left=Math.min(plane.left,u);plane.right=Math.max(plane.right,u);
  plane.base=Math.min(plane.base,y);plane.top=Math.max(plane.top,y);
  vertexPlanes.push(plane);result[i*2]=u;
 }
 for(let i=0;i<positions.count;i++){
  const {left,right,base,top}=vertexPlanes[i];
  result[i*2]=Math.max(0,Math.min(1,(result[i*2]-left)/Math.max(.0001,right-left)));
  result[i*2+1]=(positions.getY(i)-base)/Math.max(.0001,top-base);
 }
 return result;
}

export function buildingRoofSurface(surface,generated={},options={}){
 if(surface?.skinKey==='holy-white-pyramid')return {map:null,scale:[12,12],color:'#ffffff',roughness:.5,skinKey:'holy-white-pyramid-roof'};
 // Source aerial roofs carry the property's own roof shape and fittings.
 // Regional procedural patterns are only a fallback for missing source maps.
 if(options.sourceMap)return null;
 const zone=surface?.neighborhoodZone,regionalRoof=Number.isInteger(zone?.skinIndex)?generated.neighborhoodRoofs?.[zone.skinIndex]:null;
 if(regionalRoof)return {map:regionalRoof,scale:[1,1],color:'#ffffff',roughness:.82,metalness:zone.kind==='industrial'?.3:.04,skinKey:`neighborhood-roof-${zone.kind}`};
 if(!surface?.homeStyle)return null;
 const style=surface.homeStyle,flat=style==='concrete'||style==='brick';
 return {map:flat?(generated.flatRoof||generated.roof):generated.roof,scale:flat?[5,5]:[3,3],color:{stucco:'#bc9777',concrete:'#b1aaa1',brick:'#7c7c79',stone:'#968475'}[style],roughness:.95,skinKey:flat?'aggregate-roof':'tile-roof'};
}
