import * as THREE from './three.module.js';

// Both streamed buildings and the permanent skyline use these same materials
// and effects. Distances are world metres; portal art is a view beyond the rim.
export const PORTAL_ATLAS='./assets/afterlife-portal-views-v356.jpg';
const maps=new Map();
function texture(url,{color=true,repeat=true,half=null}={}){
 if(typeof document==='undefined')return null;
 const key=url+':'+color+':'+repeat+':'+half;
 if(!maps.has(key)){
  const t=new THREE.TextureLoader().load(url);t.colorSpace=color?THREE.SRGBColorSpace:THREE.NoColorSpace;
  t.wrapS=t.wrapT=repeat?THREE.RepeatWrapping:THREE.ClampToEdgeWrapping;t.anisotropy=4;
  if(half!==null){t.repeat.set(.5,1);t.offset.x=half*.5;}
  maps.set(key,t);
 }
 return maps.get(key);
}
export function applyObsidianLuxorMaterial(material){
 material.map=texture('./facades/landmark-obsidian-pyramid.webp');
 material.color.set(0xc4cbd2);material.roughness=.28;material.metalness=.35;
 material.emissive.set(0);material.emissiveIntensity=0;material.emissiveMap=null;
 material.userData={...material.userData,customTexture:true,luxorSurface:true,metricScale:[24,24]};material.needsUpdate=true;
 return material;
}
function mesh(root,geometry,material,name,position){
 material.userData.customTexture=true;
 const item=new THREE.Mesh(geometry,material);item.name=name;
 if(position)item.position.fromArray(position);root.add(item);return item;
}
function between(root,start,end,radius,material,name,{open=false,endRadius=radius}={}){
 const delta=end.clone().sub(start),item=mesh(root,new THREE.CylinderGeometry(endRadius,radius,delta.length(),24,1,open),material,name);
 item.position.copy(start).add(end).multiplyScalar(.5);item.quaternion.setFromUnitVectors(new THREE.Vector3(0,1,0),delta.normalize());return item;
}
function lightMaterial(color,intensity=2){return new THREE.MeshStandardMaterial({color,emissive:color,emissiveIntensity:intensity,roughness:.26,metalness:.3});}
function volumeMaterial(color,opacity){
 return new THREE.ShaderMaterial({transparent:true,depthWrite:false,side:THREE.DoubleSide,blending:THREE.AdditiveBlending,
  uniforms:{tint:{value:new THREE.Color(color)},opacity:{value:opacity},time:{value:0}},
  vertexShader:'varying vec2 vUv;varying vec3 vN;varying vec3 vView;void main(){vUv=uv;vec4 p=modelViewMatrix*vec4(position,1.);vView=-p.xyz;vN=normalMatrix*normal;gl_Position=projectionMatrix*p;}',
  fragmentShader:'uniform vec3 tint;uniform float opacity;uniform float time;varying vec2 vUv;varying vec3 vN;varying vec3 vView;void main(){float edge=pow(abs(dot(normalize(vN),normalize(vView))),1.5);float ends=smoothstep(0.,.018,vUv.y)*(1.-smoothstep(.96,1.,vUv.y));float mist=.87+.08*sin(vUv.y*52.-time*1.4)+.05*sin(vUv.y*173.+vUv.x*26.-time);gl_FragColor=vec4(tint,opacity*edge*ends*mist);#include <tonemapping_fragment>\n#include <colorspace_fragment>\n}'.replace(';#include',';\n#include')});
}
export function addAfterlifeBeam(root,start,end,{color=0xffffff,radius=1.5,name='Heaven beam'}={}){
 const group=new THREE.Group();group.name=name;group.userData={afterlifeBeam:true,start:start.toArray(),end:end.toArray()};root.add(group);
 for(const [scale,alpha]of [[1,.32],[2.8,.08]]){
  const material=volumeMaterial(color,alpha),beam=between(group,start,end,radius*scale,material,name+' atmospheric volume',{open:true,endRadius:radius*scale*1.35});
  beam.onBeforeRender=()=>{material.uniforms.time.value=performance.now()*.001;};
 }
 between(group,start,end,Math.max(.10,radius*.11),new THREE.MeshBasicMaterial({color,transparent:true,opacity:.8,depthWrite:false,blending:THREE.AdditiveBlending}),name+' luminous core');
 return group;
}
export function createAfterlifePortal(kind,radius){
 const hell=kind==='hell',root=new THREE.Group();root.name=hell?'Portal to hell':'Portal to heaven';root.userData={afterlifePortal:kind,radius};
 const rim=lightMaterial(hell?0xff2b08:0xffecc0,hell?3:1.5),metal=new THREE.MeshStandardMaterial({color:hell?0x20191a:0xcca558,metalness:.82,roughness:.26,emissiveIntensity:0});
 mesh(root,new THREE.TorusGeometry(radius,radius*.055,12,80),metal,'Portal architectural surround');
 mesh(root,new THREE.TorusGeometry(radius*.965,radius*.018,8,80),rim,'Portal illuminated inner rim',[0,0,.2]);
 const aperture=mesh(root,new THREE.CircleGeometry(radius*.945,80),new THREE.MeshBasicMaterial({map:texture(PORTAL_ATLAS,{repeat:false,half:hell?0:1}),color:0xffffff,side:THREE.DoubleSide,toneMapped:false}),'Photographic '+kind+' vista',[0,0,-.12]);
 aperture.userData.portalVista=kind;
 const glow=new THREE.ShaderMaterial({transparent:true,depthWrite:false,side:THREE.DoubleSide,blending:THREE.AdditiveBlending,uniforms:{tint:{value:new THREE.Color(hell?0xff3109:0xfff0c7)},time:{value:0}},vertexShader:'varying vec2 vUv;void main(){vUv=uv;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}',fragmentShader:'varying vec2 vUv;uniform vec3 tint;uniform float time;void main(){vec2 p=vUv-.5;float r=length(p)*2.6;float a=atan(p.y,p.x);float flicker=.8+.2*sin(a*17.+time*1.2);float halo=exp(-pow((r-.98)*15.,2.))*.6*flicker;gl_FragColor=vec4(tint,halo);\n#include <tonemapping_fragment>\n#include <colorspace_fragment>\n}'});
 const halo=mesh(root,new THREE.PlaneGeometry(radius*2.6,radius*2.6),glow,'Atmospheric portal corona',[0,0,.3]);halo.onBeforeRender=()=>{glow.uniforms.time.value=performance.now()*.001;};
 return root;
}
export function addInfernalLuxor(root,{width=195,depth=195,height=108,podium=8}={}){
 const effects=new THREE.Group();effects.name='Black Luxor diagonal shaft and hell portal';effects.userData={jcLuxorEffects:true};root.add(effects);
 const base=new THREE.Vector3(width*.08,podium+height*.62,depth*.5*(1-.62)+.8),impact=new THREE.Vector3(width*.85,podium+24,depth*.73),axis=impact.clone().sub(base).normalize();
 const muzzle=base.clone().addScaledVector(axis,14),steel=new THREE.MeshStandardMaterial({color:0x20252a,metalness:.86,roughness:.27,emissiveIntensity:0}),red=lightMaterial(0xff1809,3);
 between(effects,base,muzzle,2.5,steel,'Obsidian Luxor diagonal projector shaft',{open:true});
 const collar=mesh(effects,new THREE.TorusGeometry(2.45,.3,10,40),steel,'Projector shaft muzzle collar');collar.position.copy(muzzle);collar.quaternion.setFromUnitVectors(new THREE.Vector3(0,0,1),axis);
 const emitter=mesh(effects,new THREE.CircleGeometry(2.1,32),red,'Red emitter inside shaft');emitter.position.copy(muzzle).addScaledVector(axis,-.1);emitter.quaternion.copy(collar.quaternion);
 addAfterlifeBeam(effects,muzzle,impact,{color:0xff2911,radius:1.65,name:'Diagonal red beam from shaft to hell'});
 const portal=createAfterlifePortal('hell',19);portal.position.copy(impact);portal.quaternion.setFromUnitVectors(new THREE.Vector3(0,0,1),axis);effects.add(portal);
 const glow=new THREE.PointLight(0xff2608,950,100,2);glow.position.copy(impact).addScaledVector(axis,-6);effects.add(glow);
 effects.userData.beamStart=muzzle.toArray();effects.userData.beamEnd=impact.toArray();effects.traverse(item=>{item.userData.luxorEffect=true;});return effects;
}
function limestoneUV(geometry,scale=6){
 const g=geometry.toNonIndexed();geometry.dispose();const p=g.attributes.position,n=g.attributes.normal,uv=[];
 for(let i=0;i<p.count;i++){const h=Math.hypot(n.getX(i),n.getZ(i))||1;uv.push((p.getX(i)*n.getZ(i)-p.getZ(i)*n.getX(i))/h/scale,p.getY(i)/h/scale);}
 g.setAttribute('uv',new THREE.Float32BufferAttribute(uv,2));return g;
}
export function createWhiteLuxor(){
 const root=new THREE.Group();root.name='White Luxor at the original white beam';root.userData.whiteLuxor=true;
 const width=195,height=108,podium=8;
 const stone=new THREE.MeshPhysicalMaterial({color:0xfaf6ec,roughness:.4,metalness:.04,clearcoat:.25,clearcoatRoughness:.28,map:texture('./assets/master-v9/travertine_basecolor.webp'),normalMap:texture('./assets/master-v9/travertine_normal.webp',{color:false}),normalScale:new THREE.Vector2(.23,.23)});
 const gold=new THREE.MeshStandardMaterial({color:0xc9a55c,roughness:.24,metalness:.87});
 const pearl=new THREE.MeshPhysicalMaterial({color:0xffffff,roughness:.23,metalness:.12,clearcoat:.8,clearcoatRoughness:.16,map:texture('./assets/white-luxor-pearl-glass-v356.jpg')});
 const pyramid=mesh(root,limestoneUV(new THREE.ConeGeometry(width*Math.SQRT1_2,height,4,1).rotateY(Math.PI/4),24),pearl,'White Luxor pearl glass pyramid',[0,podium+height/2,0]);pyramid.castShadow=pyramid.receiveShadow=true;
 for(let step=0;step<3;step++){const span=width+16-step*5;const base=mesh(root,new THREE.BoxGeometry(span,podium/3,span),stone,'White Luxor stepped foundation',[0,(step+.5)*podium/3,0]);base.receiveShadow=true;}
 const seams=new THREE.InstancedMesh(new THREE.BoxGeometry(1,1,1),new THREE.MeshStandardMaterial({color:0xbab8ac,roughness:.65,metalness:.18}),26*4);seams.name='White Luxor recessed panel joints';
 const dummy=new THREE.Object3D();let index=0;
 for(let row=1;row<=26;row++){const t=row/28,span=width*(1-t),y=podium+height*t;for(let face=0;face<4;face++){const a=face*Math.PI/2;dummy.position.set(Math.sin(a)*(span/2+.04),y,Math.cos(a)*(span/2+.04));dummy.rotation.set(0,a,0);dummy.scale.set(span,.075,.12);dummy.updateMatrix();seams.setMatrixAt(index++,dummy.matrix);}}root.add(seams);
 const tipH=4,tipW=width*tipH/height;mesh(root,new THREE.ConeGeometry(tipW*Math.SQRT1_2,tipH,4).rotateY(Math.PI/4),gold,'White Luxor golden capstone',[0,podium+height-tipH/2+.1,0]);
 const door=mesh(root,new THREE.BoxGeometry(18,5.5,.25),new THREE.MeshPhysicalMaterial({color:0x62716e,metalness:.4,roughness:.15,clearcoat:1}),'White Luxor entrance glazing',[0,2.75,width/2+4.1]);
 mesh(root,new THREE.BoxGeometry(27,.7,10),stone,'White Luxor entrance canopy',[0,6.2,width/2+6]);
 for(const x of [-11,11])mesh(root,new THREE.CylinderGeometry(.5,.55,5.8,12),gold,'White Luxor entrance column',[x,2.9,width/2+9]);
 root.userData.beamOrigin=[0,podium+height+.2,0];root.userData.height=podium+height;root.userData.collider={min:[-width/2,0,-width/2],max:[width/2,podium+height,width/2]};
 return root;
}
