import * as THREE from './three.module.js';
const BASE='./assets/strip-photoreal-v1/';
const FAMILIES={
 limestone:{photo:'limestone',detail:'travertine',metres:1,roughness:.78},
 cream:{photo:'limestone',detail:'travertine',metres:2,roughness:.74},
 travertine:{photo:'travertine',detail:'travertine',metres:2,roughness:.8},
 white:{photo:'limestone',detail:'travertine',metres:2,roughness:.7},
 terracotta:{photo:'terracotta',detail:'concrete',metres:2,roughness:.84},
 paving:{photo:'concrete',detail:'concrete',metres:4,roughness:.88},
 asphalt:{photo:'asphalt',detail:'asphalt',metres:4,roughness:.91},
 roof:{photo:'concrete',detail:'concrete',metres:3,roughness:.91},
 steel:{photo:'bronze',detail:'blackmetal',metres:1,roughness:.36},
 bronze:{photo:'bronze',detail:'blackmetal',metres:1,roughness:.24},
 gold:{photo:'bronze',detail:'blackmetal',metres:1,roughness:.23},
 slate:{photo:'concrete',detail:'concrete',metres:2,roughness:.76}
};
const GLASS=new Set(['glass','blueglass','blackglass','green','litwindow']);
export function stripMetricUV(position,normal,size,metres=1){
 const p=position.map((v,i)=>v*size[i]/metres);
 return Math.abs(normal[1])>.5?[p[0],p[2]]:Math.abs(normal[0])>.5?[p[2],p[1]]:[p[0],p[1]];
}
export function attachStripMetricAttributes(geometry,parts,shape){
 const sizes=new Float32Array(parts.length*3),seeds=new Float32Array(parts.length);
 parts.forEach((p,i)=>{
  const d=p.d,s=shape==='beam'?[d[3],d[4],d[3]]:['box','sphere','pyramid'].includes(shape)?d:[d[0],d[1],d[0]];
  sizes.set(s,i*3);const n=Math.sin(p.p[0]*12.9898+p.p[1]*.171+p.p[2]*78.233)*43758.5453;seeds[i]=n-Math.floor(n);
 });
 geometry.setAttribute('jcSurfaceSize',new THREE.InstancedBufferAttribute(sizes,3));
 geometry.setAttribute('jcSurfaceSeed',new THREE.InstancedBufferAttribute(seeds,1));
}
export function createStripPhotorealMaterials(game,specs){
 const textures=new Map(),records=new Map(),cache=new Map(),errors=[],jobs=[],loader=new THREE.TextureLoader();
 const shaderEnabled=!game.renderer?.isCPURenderer&&(game.renderer?.capabilities?.maxAttributes??16)>=9;
 const anisotropy=Math.min(8,game.renderer?.capabilities?.getMaxAnisotropy?.()||2);
 let disposed=false,nextGround=0;
 function load(key,url,color=false,alpha=false){
  if(typeof document==='undefined')return;
  const job=new Promise(resolve=>loader.load(url,t=>{
   if(disposed){t.dispose();resolve();return;}
   t.name='Strip photographic surface '+key;t.colorSpace=color?THREE.SRGBColorSpace:THREE.NoColorSpace;
   t.wrapS=t.wrapT=alpha?THREE.ClampToEdgeWrapping:THREE.RepeatWrapping;t.anisotropy=anisotropy;textures.set(key,t);
   resolve();
  },undefined,e=>{errors.push(url);resolve();}));jobs.push(job);
 }
 for(const photo of ['limestone','travertine','bronze','asphalt','concrete','terracotta'])load(photo,BASE+photo+'.webp',true);
 for(const detail of ['travertine','blackmetal','asphalt','concrete'])for(const role of ['normal','orm'])load(detail+'-'+role,'./assets/master-v9/'+detail+'_'+role+'.webp');
 load('frond',BASE+'palm-frond.webp',true,true);
 function applyMaps(m,row){
  if(row.frond){m.map=textures.get('frond')||null;m.needsUpdate=true;return;}
  const f=FAMILIES[row.key];if(!f)return;
  m.map=textures.get(f.photo)||null;m.normalMap=textures.get(f.detail+'-normal')||null;m.roughnessMap=textures.get(f.detail+'-orm')||null;
  m.normalScale.set(row.key==='asphalt'?.42:.18,row.key==='asphalt'?.42:.18);m.needsUpdate=true;
 }
 function metricShader(m,key,metres){
  if(!shaderEnabled)return;
  const original=m.onBeforeCompile;
  m.onBeforeCompile=function(shader,renderer){
   original.call(this,shader,renderer);shader.uniforms.jcMetresPerRepeat={value:metres};
   shader.vertexShader=shader.vertexShader.replace('#include <common>','#include <common>\nattribute vec3 jcSurfaceSize;attribute float jcSurfaceSeed;varying float vJcSurfaceSeed;uniform float jcMetresPerRepeat;');
   shader.vertexShader=shader.vertexShader.replace('#include <uv_vertex>',`#include <uv_vertex>
vec3 jcMetricPosition=position*jcSurfaceSize;
vec2 jcMetricUv=(abs(normal.y)>.5?jcMetricPosition.xz:(abs(normal.x)>.5?jcMetricPosition.zy:jcMetricPosition.xy))/jcMetresPerRepeat;
vJcSurfaceSeed=jcSurfaceSeed;
#ifdef USE_MAP
vMapUv=jcMetricUv;
#endif
#ifdef USE_NORMALMAP
vNormalMapUv=jcMetricUv;
#endif
#ifdef USE_ROUGHNESSMAP
vRoughnessMapUv=jcMetricUv;
#endif`);
   shader.fragmentShader=shader.fragmentShader.replace('#include <common>','#include <common>\nvarying float vJcSurfaceSeed;');
   shader.fragmentShader=shader.fragmentShader.replace('#include <map_fragment>','#include <map_fragment>\ndiffuseColor.rgb*=mix(.94,1.035,vJcSurfaceSeed);');
  };
  m.customProgramCacheKey=()=> 'strip-photographic-metric-v1:'+key;
 }
 function material(key,{frond=false}={}){
  const id=key+(frond?':frond':'');if(cache.has(id))return cache.get(id);
  const spec=specs[key]||{color:0xffffff},glass=GLASS.has(key),polished=glass||key==='water';
  const C=polished?THREE.MeshPhysicalMaterial:THREE.MeshStandardMaterial;
  const color=glass?key==='blueglass'?0x9dbecb:key==='blackglass'?0x667979:key==='green'?0x447c64:0xb7c9c7:spec.color;
  const m=new C({color,roughness:FAMILIES[key]?.roughness??spec.roughness??.8,metalness:glass?0:spec.metalness??0,emissive:spec.emissive||0,emissiveIntensity:0});
  if(polished){m.roughness=key==='water'?.13:.14;m.ior=1.52;m.clearcoat=.8;m.clearcoatRoughness=.1;m.envMapIntensity=1.2;}
  if(frond){m.side=THREE.DoubleSide;m.alphaTest=.55;m.roughness=.89;m.color.set(0xffffff);m.metalness=0;}
  m.userData={customTexture:true,vegasArchitecture:true,authenticVegas:true,stripPhotorealSurface:true,jcDayIntensity:0,jcNightIntensity:spec.night||0,photographicFamily:FAMILIES[key]?.photo||null,physicalGlazing:glass};
  records.set(m,{key,frond});if(!frond)metricShader(m,key,FAMILIES[key]?.metres||4);applyMaps(m,{key,frond});cache.set(id,m);return m;
 }
 function ground(){
  const set=game.roads?.surfaceMaterials;if(!set)return;
  for(const [key,m]of [['asphalt',set.asphalt],['paving',set.sidewalk],['paving',set.curb],['paving',set.gutter],['asphalt',set.parking],...[...(set.corridor?.values?.()||[])].map(m=>['asphalt',m])]){
   if(!m||records.has(m))continue;m.userData.stripPhotorealSurface=true;m.roughness=FAMILIES[key].roughness;m.color.set(key==='asphalt'?0xffffff:0xdad2c0);records.set(m,{key,frond:false,external:true});applyMaps(m,{key});
  }
 }
 ground();
 const ready=Promise.all(jobs).then(()=>{if(!disposed)for(const [m,row]of records)applyMaps(m,row);});
 return {material,ready,update(now){if(now>=nextGround){ground();nextGround=now+500;}},stats:()=>({textures:textures.size,materials:cache.size,groundMaterials:[...records.values()].filter(r=>r.external).length,metricShaders:shaderEnabled,errors:[...errors],source:'AI photographic albedo; estimated master normal and roughness maps; live scene reflections'}),dispose(){disposed=true;for(const t of new Set(textures.values()))t.dispose();for(const m of cache.values())m.dispose();cache.clear();records.clear();textures.clear();}};
}
