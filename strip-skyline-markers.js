import {STRIP_FOUNDATION_ELEVATIONS} from './strip-foundation-elevations.js';
import {STRIP_SEGMENTS} from './strip-corridor-v290.js?v=293';
import {SPHERE_LANDMARK} from './sphere-landmark.js';
import {createWhiteLuxor,addAfterlifeBeam,createAfterlifePortal} from './luxor-afterlife.js?v=356';

const LUXOR_ID='NGA14-369223',STRAT_ID='NGA14-509292';
function markerTexture(THREE,color){
 if(typeof document==='undefined')return null;
 const canvas=document.createElement('canvas');canvas.width=canvas.height=64;
 const ctx=canvas.getContext('2d'),gradient=ctx.createRadialGradient(32,32,1,32,32,31);
 gradient.addColorStop(0,color);gradient.addColorStop(.16,color);gradient.addColorStop(.42,'rgba(255,221,160,.52)');gradient.addColorStop(1,'rgba(255,221,160,0)');
 ctx.fillStyle=gradient;ctx.fillRect(0,0,64,64);
 const texture=new THREE.CanvasTexture(canvas);texture.colorSpace=THREE.SRGBColorSpace;return texture;
}
function beamBetween(THREE,group,a,b,radius,material){
 const start=new THREE.Vector3(...a),end=new THREE.Vector3(...b),delta=end.clone().sub(start),mesh=new THREE.Mesh(new THREE.CylinderGeometry(radius*.68,radius,delta.length(),7),material);
 mesh.position.copy(start.add(end).multiplyScalar(.5));mesh.quaternion.setFromUnitVectors(new THREE.Vector3(0,1,0),delta.normalize());group.add(mesh);return mesh;
}

// Far-view skyline keeps the iconic Strip readable even when its detailed tiles
// stream out. Close-range authored GLBs take over their silhouettes in place.
export function createStripSkylineMarkers(THREE,scene,origin){
 const root=new THREE.Group();root.name='always-on Las Vegas Strip skyline beacons';scene.add(root);
 const place=(group,anchor,level=0)=>group.position.set(anchor.e-origin[0],level,origin[1]-anchor.n);
 const isRendered=object=>{if(!object?.isObject3D)return false;for(let node=object;node;node=node.parent)if(!node.visible)return false;let visible=false;object.traverse(node=>{if(node.isMesh&&node.visible){let shown=true;for(let p=node.parent;p&&p!==object;p=p.parent)if(!p.visible)shown=false;if(shown)visible=true;}});return visible;};
 const luxorAnchor=STRIP_SEGMENTS[1],stratAnchor=STRIP_SEGMENTS[STRIP_SEGMENTS.length-1];
 const luxor=createWhiteLuxor();place(luxor,luxorAnchor,STRIP_FOUNDATION_ELEVATIONS.luxor);root.add(luxor);
 const bronze=new THREE.MeshStandardMaterial({color:0xd2a354,metalness:.72,roughness:.28,emissive:0x72501f,emissiveIntensity:.58,depthTest:true,depthWrite:true});
 const beamBaseY=luxor.userData.beamOrigin[1],beamHeight=540;
 const luxorBeam=new THREE.Group();luxorBeam.name='Luxor beam beacon';place(luxorBeam,luxorAnchor,STRIP_FOUNDATION_ELEVATIONS.luxor);root.add(luxorBeam);
 addAfterlifeBeam(luxorBeam,new THREE.Vector3(0,beamBaseY,0),new THREE.Vector3(0,beamBaseY+beamHeight,0),{radius:3,color:0xfff8e9,name:'White beam from Luxor to heaven'});
 const heavenPortal=createAfterlifePortal('heaven',54);heavenPortal.position.set(0,beamBaseY+beamHeight,0);heavenPortal.quaternion.setFromUnitVectors(new THREE.Vector3(0,0,1),new THREE.Vector3(0,.9,.42).normalize());luxorBeam.add(heavenPortal);
 const luxorGlow=new THREE.Sprite(new THREE.SpriteMaterial({map:markerTexture(THREE,'#fff0c6'),color:0xffe5aa,transparent:true,opacity:.9,depthTest:true,depthWrite:false,blending:THREE.AdditiveBlending}));luxorGlow.name='Luxor beam tip glow';luxorGlow.position.set(luxor.position.x,luxor.position.y+beamBaseY+beamHeight,luxor.position.z);luxorGlow.scale.set(76,76,1);root.add(luxorGlow);

 const strat=new THREE.Group();strat.name='Strat distant tower silhouette';place(strat,stratAnchor,STRIP_FOUNDATION_ELEVATIONS.strat);root.add(strat);
 const towerMat=new THREE.MeshStandardMaterial({color:0x797572,metalness:.35,roughness:.44,emissive:0x46311c,emissiveIntensity:.34});
 const mast=new THREE.Mesh(new THREE.CylinderGeometry(5,15,255,10),towerMat);mast.name='Strat tower mast';mast.position.y=150;strat.add(mast);
 for(const [y,r,h] of [[275,19,10],[294,31,12],[313,23,8]]){const deck=new THREE.Mesh(new THREE.CylinderGeometry(r*.96,r,h,12),bronze);deck.position.y=y;strat.add(deck);}
 const needle=new THREE.Mesh(new THREE.CylinderGeometry(.8,3.2,46,8),bronze);needle.position.y=340;strat.add(needle);
 const beacon=new THREE.Mesh(new THREE.SphereGeometry(5.5,10,8),new THREE.MeshBasicMaterial({color:0xff2636}));beacon.name='Strat red aviation beacon';beacon.position.y=366;strat.add(beacon);
 const stratGlow=new THREE.Sprite(new THREE.SpriteMaterial({map:markerTexture(THREE,'#ff3041'),color:0xff3444,transparent:true,opacity:.92,depthWrite:false,blending:THREE.AdditiveBlending}));stratGlow.name='Strat skyline beacon glow';stratGlow.position.set(strat.position.x,strat.position.y+366,strat.position.z);stratGlow.scale.set(68,68,1);root.add(stratGlow);
 const sphere=new THREE.Group();
 sphere.name='Sphere distant skyline model';
 place(sphere,{e:SPHERE_LANDMARK.easting,n:SPHERE_LANDMARK.northing},SPHERE_LANDMARK.foundation);
 root.add(sphere);
 const sphereMaterial=new THREE.MeshStandardMaterial({color:0xffffff,emissive:0x8b8170,emissiveIntensity:.42,roughness:.56,metalness:.12,depthTest:true,depthWrite:true});
 const sphereTexture=typeof document!=='undefined'?new THREE.TextureLoader().load('./generated-assets/sphere-eye-v1.webp',texture=>{texture.colorSpace=THREE.SRGBColorSpace;texture.anisotropy=2;sphereMaterial.map=texture;sphereMaterial.emissiveMap=texture;sphereMaterial.needsUpdate=true;}):null;sphereMaterial.map=sphereTexture;sphereMaterial.emissiveMap=sphereTexture;
 const {radius,verticalRadius,podiumWidth,podiumHeight}=SPHERE_LANDMARK;
 const sphereShell=new THREE.Mesh(new THREE.SphereGeometry(1,28,20),sphereMaterial);
 sphereShell.name='Sphere always-on skyline shell';
 sphereShell.position.y=verticalRadius;
 sphereShell.scale.set(radius,verticalRadius,radius);
 sphere.add(sphereShell);
 const sphereBase=new THREE.Mesh(new THREE.BoxGeometry(podiumWidth,podiumHeight,podiumWidth),new THREE.MeshStandardMaterial({color:0x44444a,roughness:.62,metalness:.45,emissive:0x342314,emissiveIntensity:.28,depthTest:true,depthWrite:true}));sphereBase.position.y=podiumHeight/2;sphere.add(sphereBase);
 const sphereGlow=new THREE.Sprite(new THREE.SpriteMaterial({map:markerTexture(THREE,'#d7faff'),color:0x9eeaff,transparent:true,opacity:.68,depthTest:true,depthWrite:false,blending:THREE.AdditiveBlending}));sphereGlow.name='Sphere skyline glow';sphereGlow.position.set(sphere.position.x,sphere.position.y+verticalRadius,sphere.position.z);sphereGlow.scale.set(radius*2,verticalRadius*2,1);root.add(sphereGlow);
 return {
  update(now=0,detailedBuildings=null,{sphereVisible=false}={}){
   root.visible=true;
   const luxorObject=detailedBuildings?.get?.(LUXOR_ID),stratObject=detailedBuildings?.get?.(STRAT_ID);
   const luxorDetailed=isRendered(luxorObject),stratDetailed=isRendered(stratObject);
   for(const [object,fallback]of [[stratObject,strat]])if(object?.isObject3D){const p=object.getWorldPosition(new THREE.Vector3());fallback.position.y=p.y+(object.userData.collider?.min?.[1]||0);}
   luxorBeam.position.y=luxor.position.y;luxorGlow.position.y=luxor.position.y+beamBaseY+beamHeight;stratGlow.position.y=strat.position.y+366;
   const physicalResorts=globalThis.window?.studio?.vegasResorts;
   // This is a second landmark at the historical white-beam coordinate, not
   // a LOD replacement for the black pyramid at its surveyed resort anchor.
   luxor.visible=true;luxorBeam.visible=true;strat.visible=!physicalResorts&&!stratDetailed;
   sphere.visible=!sphereVisible;sphereGlow.visible=sphere.visible;
   const pulse=.9+.1*Math.sin(now*.0018);luxorGlow.material.opacity=.35+.10*pulse;stratGlow.material.opacity=.7+.28*(.5+.5*Math.sin(now*.008));sphereGlow.material.opacity=.42+.22*(.5+.5*Math.sin(now*.0024));
  },
  stats:()=>({persistent:root.visible,luxor:luxor.visible,strat:strat.visible,sphere:sphere.visible,foundations:{luxor:luxor.position.y,strat:strat.position.y,sphere:sphere.position.y}}),
  dispose(){scene.remove(root);root.traverse(object=>{if(object.geometry)object.geometry.dispose();if(object.material){object.material.map?.dispose();object.material.dispose();}});}
 };
}
