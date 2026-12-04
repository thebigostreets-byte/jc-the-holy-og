import * as THREE from './three.module.js';
import {realismEnabled} from './blender-realism.js';
import {createOutdoorLighting} from './outdoor-lighting.js?v=15';
import {createAtmosphereSky} from './atmosphere-sky.js?v=1';

// Bounded full-screen glow. Two small blur targets, no per-building lights.
export function createCinematicLook(game, mobile=false,{lowGpu=false}={}) {
  const {renderer,scene,camera}=game;
  const realistic=realismEnabled();
  const outdoorLighting=(lowGpu||renderer.isCPURenderer)?{get:()=>null}:createOutdoorLighting(renderer);
  const atmosphereSky=renderer.isCPURenderer?null:createAtmosphereSky(scene,camera,mobile);
  const skyFallback=new THREE.Color(0x080c1b);
  let sky=skyFallback,sunrise=false,dayMode=realistic;
  const daySky=new THREE.Color(0x79a9d6),dayFog=new THREE.Color(0x91a9b7);
  const sceneLights=[];
  const moonDirection=new THREE.Vector3(.039,.448,-.893).normalize();
  const moonMap=new THREE.Texture();const moonMaterial=new THREE.SpriteMaterial({map:moonMap,transparent:true,depthWrite:false,fog:false,toneMapped:false,color:0xb8b8b8});
  const moon=new THREE.Sprite(moonMaterial);moon.name='Sharp lunar surface';moon.scale.set(1120,1120,1);moon.renderOrder=-100;moon.visible=false;scene.add(moon);
  new THREE.TextureLoader().load('./assets/jc-sharp-moon.webp',t=>{t.colorSpace=THREE.SRGBColorSpace;t.minFilter=THREE.LinearFilter;t.generateMipmaps=false;moonMaterial.map=t;moonMaterial.needsUpdate=true;moon.userData.ready=true;moon.visible=!scene.userData.jcSkyViewActive&&!sunrise&&!dayMode;},undefined,()=>{});
  const atmosphericFog=new THREE.FogExp2(0x111724,.000018);
  scene.backgroundBlurriness=0;scene.background=sky;scene.fog=atmosphericFog;
  scene.userData.jcSyncAtmosphere=syncTime;
  scene.traverse(o=>{if(o.isHemisphereLight){sceneLights.push({light:o,color:o.color.clone(),groundColor:o.groundColor?.clone(),intensity:o.intensity});o.intensity=.52;}if(o.isDirectionalLight){sceneLights.push({light:o,color:o.color.clone(),intensity:o.intensity});o.color.set(0x879acb);o.intensity=.62;}});
  const rim=new THREE.DirectionalLight(0xffc89a,.24);rim.position.set(-900,300,-700);scene.add(rim);
  // Keep bright limestone and white rooftops below clipping while retaining
  // contrast in the night windows and JC's aura.
  renderer.toneMapping=THREE.ACESFilmicToneMapping;renderer.toneMappingExposure=.9;
  new THREE.TextureLoader().load('./assets/jc-vegas-night-sky.webp',t=>{
    t.colorSpace=THREE.SRGBColorSpace;t.mapping=THREE.EquirectangularReflectionMapping;
    sky=t;if(!scene.userData.jcSkyViewActive)scene.backgroundIntensity=.55;syncTime();
  },undefined,()=>{});
  // The software backend draws the same scene without allocating GPU targets
  // or shader passes. Day/night and sunrise still update scene lighting.
  if(renderer.isCPURenderer)return {
    render(){moon.position.copy(camera.position).addScaledVector(moonDirection,10000);moon.visible=!scene.userData.jcSkyViewActive&&!!moon.userData.ready&&!sunrise&&!dayMode;renderer.render(scene,camera);},
    update(){},impact(){},setGlow(){},
    setSunrise(on){if(sunrise!==!!on){sunrise=!!on;syncTime();}},
    setDayMode(on){dayMode=!!on;syncTime();}
  };
  const rt=new THREE.WebGLRenderTarget(1,1,{type:renderer.extensions?.has('EXT_color_buffer_float')?THREE.HalfFloatType:THREE.UnsignedByteType,depthBuffer:true,stencilBuffer:false});
  // Avoid a second four-sample HDR/depth allocation on top of the canvas.
  rt.samples=0;
  rt.depthTexture=new THREE.DepthTexture(1,1,THREE.UnsignedIntType);
  rt.depthTexture.minFilter=rt.depthTexture.magFilter=THREE.NearestFilter;
  const a=new THREE.WebGLRenderTarget(1,1,{type:rt.texture.type,depthBuffer:false}),b=a.clone();
  const passScene=new THREE.Scene(),passCamera=new THREE.OrthographicCamera(-1,1,1,-1,0,1);
  const vertex='varying vec2 vUv; void main(){vUv=uv;gl_Position=vec4(position.xy,0.,1.);}';
  const blur=new THREE.ShaderMaterial({depthTest:false,depthWrite:false,toneMapped:false,
    uniforms:{source:{value:null},stepUV:{value:new THREE.Vector2()},threshold:{value:0}},vertexShader:vertex,
    fragmentShader:`varying vec2 vUv;uniform sampler2D source;uniform vec2 stepUV;uniform float threshold;
    vec3 bright(vec2 uv){vec3 c=texture2D(source,uv).rgb;return c*smoothstep(threshold,threshold+.2,max(c.r,max(c.g,c.b)));}
    void main(){vec3 c=bright(vUv)*.227027;c+=(bright(vUv+stepUV*1.384615)+bright(vUv-stepUV*1.384615))*.316216;c+=(bright(vUv+stepUV*3.230769)+bright(vUv-stepUV*3.230769))*.070270;gl_FragColor=vec4(c,1.);}`});
  const composite=new THREE.ShaderMaterial({depthTest:false,depthWrite:false,toneMapped:true,
    uniforms:{base:{value:rt.texture},depthMap:{value:rt.depthTexture},texel:{value:new THREE.Vector2(1,1)},cameraRange:{value:new THREE.Vector2(camera.near,camera.far)},projectionScale:{value:1},glow:{value:b.texture},strength:{value:mobile?.14:.20}},vertexShader:vertex,
    fragmentShader:`varying vec2 vUv;uniform sampler2D base,glow,depthMap;uniform float strength,projectionScale;uniform vec2 texel,cameraRange;
    float linearDepth(vec2 uv){float z=texture2D(depthMap,clamp(uv,texel,1.-texel)).r;return cameraRange.x*cameraRange.y/(cameraRange.y-z*(cameraRange.y-cameraRange.x));}
    float luminance(vec3 c){return dot(c,vec3(.299,.587,.114));}
    vec3 smoothEdges(){
      vec3 center=texture2D(base,vUv).rgb;
      vec3 nw=texture2D(base,vUv+texel*vec2(-1.,-1.)).rgb,ne=texture2D(base,vUv+texel*vec2(1.,-1.)).rgb;
      vec3 sw=texture2D(base,vUv+texel*vec2(-1.,1.)).rgb,se=texture2D(base,vUv+texel*vec2(1.,1.)).rgb;
      float lc=luminance(center),lnw=luminance(nw),lne=luminance(ne),lsw=luminance(sw),lse=luminance(se);
      float lo=min(lc,min(min(lnw,lne),min(lsw,lse))),hi=max(lc,max(max(lnw,lne),max(lsw,lse)));
      if(hi-lo<max(.025,hi*.1))return center;
      vec2 dir=vec2(-((lnw+lne)-(lsw+lse)),(lnw+lsw)-(lne+lse));
      float reduce=max((lnw+lne+lsw+lse)*.03125,.0078125);
      dir=clamp(dir/(min(abs(dir.x),abs(dir.y))+reduce),vec2(-8.),vec2(8.))*texel;
      vec3 a=.5*(texture2D(base,vUv+dir*(-1./6.)).rgb+texture2D(base,vUv+dir*(1./6.)).rgb);
      vec3 b=a*.5+.25*(texture2D(base,vUv-dir*.5).rgb+texture2D(base,vUv+dir*.5).rgb);
      float lb=luminance(b);return lb<lo||lb>hi?a:b;
    }
    float contactShade(){
      float raw=texture2D(depthMap,vUv).r;if(raw>.99999)return 1.;
      float z=linearDepth(vUv);if(z>650.)return 1.;
      vec2 radius=texel*clamp(projectionScale*1.8/max(z,1.),2.,28.);
      float occlusion=0.;
      for(int i=0;i<8;i++){
        float angle=float(i)*2.399963;vec2 offset=vec2(cos(angle),sin(angle))*radius*(.4+.075*float(i));
        float delta=z-linearDepth(vUv+offset);
        occlusion+=smoothstep(.08,.6,delta)*(1.-smoothstep(1.2,4.,abs(delta)));
      }
      return 1.-occlusion*.045*(1.-smoothstep(200.,650.,z));
    }
    void main(){vec3 c=smoothEdges()*contactShade()+texture2D(glow,vUv).rgb*strength;
    c=mix(c,c*vec3(.93,.98,1.06),.17);vec2 p=vUv-.5;c*=1.-.22*dot(p,p);
    gl_FragColor=vec4(c,1.);
    #include <tonemapping_fragment>
    #include <colorspace_fragment>
    }`});
  const quad=new THREE.Mesh(new THREE.PlaneGeometry(2,2),blur);passScene.add(quad);
  // Keep mobile play on one scene render; the desktop glow stack costs three
  // additional full-screen passes and competes with streamed city geometry.
  const size=new THREE.Vector2();let width=0,height=0,enabled=!mobile&&!lowGpu;
  const quality=globalThis.window?.JC_GRAPHICS_QUALITY||'balanced';
  const postPixels=quality==='4k'?8294400:quality==='hd'?6000000:786432;
  const postDimension=quality==='4k'?4096:quality==='hd'?3840:1280;
  function render(){
    moon.position.copy(camera.position).addScaledVector(moonDirection,10000);moon.visible=!scene.userData.jcSkyViewActive&&!!moon.userData.ready&&!sunrise&&!dayMode;
    atmosphereSky?.render(now*.001);
    if(!enabled){renderer.render(scene,camera);return;}
    renderer.getDrawingBufferSize(size);
    if(width!==size.x||height!==size.y){width=size.x;height=size.y;const scale=Math.min(1,Math.sqrt(postPixels/Math.max(1,width*height)),postDimension/Math.max(width,height));const w=Math.max(1,Math.floor(width*scale)),h=Math.max(1,Math.floor(height*scale));rt.setSize(w,h);a.setSize(Math.max(1,w>>2),Math.max(1,h>>2));b.setSize(a.width,a.height);}
    composite.uniforms.texel.value.set(1/rt.width,1/rt.height);
    composite.uniforms.cameraRange.value.set(camera.near,camera.far);
    composite.uniforms.projectionScale.value=rt.height/(2*Math.tan((camera.fov||42)*Math.PI/360));
    const toneMapping=renderer.toneMapping;
    try{
      // Keep HDR scene values linear. Tone mapping happens once at output,
      // preserving bright windows instead of crushing contrast twice.
      renderer.toneMapping=THREE.NoToneMapping;
      renderer.setRenderTarget(rt);renderer.render(scene,camera);
      quad.material=blur;blur.uniforms.source.value=rt.texture;blur.uniforms.threshold.value=.64;blur.uniforms.stepUV.value.set(1.4/a.width,0);
      renderer.setRenderTarget(a);renderer.render(passScene,passCamera);
      blur.uniforms.source.value=a.texture;blur.uniforms.threshold.value=0;blur.uniforms.stepUV.value.set(0,1.4/a.height);
      renderer.setRenderTarget(b);renderer.render(passScene,passCamera);
      quad.material=composite;renderer.toneMapping=toneMapping;renderer.setRenderTarget(null);renderer.render(passScene,passCamera);
    }catch(error){renderer.toneMapping=toneMapping;enabled=false;renderer.setRenderTarget(null);renderer.render(scene,camera);console.warn('Cinematic glow disabled; gameplay retained',error);}
  }
  // Reused geometry and finite pools keep flight/impact effects predictable on phones.
  const ringGeometry=new THREE.TorusGeometry(1,.025,4,56);
  const rings=Array.from({length:8},()=>{const mesh=new THREE.Mesh(ringGeometry,new THREE.MeshBasicMaterial({color:0xffd486,transparent:true,opacity:0,depthWrite:false,blending:THREE.AdditiveBlending,toneMapped:false}));mesh.visible=false;scene.add(mesh);return {mesh,life:0,max:1,impact:false};});
  const sparkCount=mobile?96:192,positions=new Float32Array(sparkCount*3),colors=new Float32Array(sparkCount*3);
  const sparks=Array.from({length:sparkCount},()=>({life:0,max:1,v:new THREE.Vector3()}));
  positions.fill(-100000);
  const geom=new THREE.BufferGeometry();geom.setAttribute('position',new THREE.BufferAttribute(positions,3));geom.setAttribute('color',new THREE.BufferAttribute(colors,3));
  const sparkMaterial=new THREE.ShaderMaterial({transparent:true,depthWrite:false,blending:THREE.AdditiveBlending,toneMapped:false,
    vertexShader:'attribute vec3 color;varying vec3 vColor;void main(){vColor=color;vec4 p=modelViewMatrix*vec4(position,1.);gl_Position=projectionMatrix*p;gl_PointSize=clamp(140./max(1.,-p.z),1.,7.);}',
    fragmentShader:'varying vec3 vColor;void main(){float a=1.-smoothstep(.12,.5,length(gl_PointCoord-.5));gl_FragColor=vec4(vColor,a);}'});
  const points=new THREE.Points(geom,sparkMaterial);points.frustumCulled=false;scene.add(points);
  let ringCursor=0,sparkCursor=0,lastRing=0,now=0;
  const zAxis=new THREE.Vector3(0,0,1),direction=new THREE.Vector3(),up=new THREE.Vector3(0,1,0);
  const flare=new THREE.PointLight(0xffc27d,0,100,2);flare.name='Pooled cinematic impact light';scene.add(flare);let flareLife=0;
  function ring(position,normal,impact=false){const r=rings[ringCursor++%rings.length];r.mesh.position.copy(position);r.mesh.quaternion.setFromUnitVectors(zAxis,normal);r.life=r.max=impact?1.25:.65;r.impact=impact;r.mesh.visible=true;}
  function impact(position){
    ring(position,up,true);flare.position.copy(position).addScaledVector(up,5);flareLife=.35;
    for(let n=0;n<sparkCount;n++){const i=sparkCursor++%sparkCount,s=sparks[i];s.life=s.max=.5+Math.random()*1.2;s.v.set((Math.random()-.5)*36,Math.random()*24,(Math.random()-.5)*36);positions.set(position.toArray(),i*3);}
  }
  function update(dt,time,position,velocity,flying,boost,playing){
    now=time;atmosphericFog.density=sunrise?.000016:dayMode?.000014:flying?.000014:.000018;points.visible=playing;
    if(playing&&flying&&velocity.lengthSq()>9&&now-lastRing>(boost?95:220)){lastRing=now;direction.copy(velocity).normalize();ring(position.clone().addScaledVector(up,1.8),direction);}
    for(const r of rings){r.life=Math.max(0,r.life-dt);r.mesh.visible=playing&&r.life>0;if(!r.life)continue;const age=1-r.life/r.max;const scale=r.impact?2+age*32:1.5+age*(boost?5:3);r.mesh.scale.setScalar(scale);r.mesh.material.opacity=(1-age)*(r.impact?.85:.55);}
    for(let i=0;i<sparkCount;i++){const s=sparks[i];if(s.life<=0)continue;s.life-=dt;s.v.y-=12*dt;for(let j=0;j<3;j++)positions[i*3+j]+=s.v.getComponent(j)*dt;const fade=Math.max(0,s.life/s.max);colors.set([fade,fade*.57,fade*.15],i*3);if(!fade)positions[i*3+1]=-100000;}
    geom.attributes.position.needsUpdate=true;geom.attributes.color.needsUpdate=true;
    // Keep the light count fixed across menu/play transitions. Zero intensity
    // has the same inactive output without recompiling every lit city shader.
    flareLife=Math.max(0,flareLife-dt);flare.intensity=playing?flareLife*220:0;
  }
  function syncTime(){const overhead=!!scene.userData.jcSkyViewActive;moon.visible=!overhead&&!!moon.userData.ready&&!dayMode&&!sunrise;atmosphereSky?.setTimeOfDay(!overhead&&sunrise,!overhead&&dayMode);if(!overhead)scene.background=sunrise?new THREE.Color(0xf9dcbc):dayMode?daySky:sky;atmosphericFog.color.copy(sunrise?new THREE.Color(0xc5a98e):dayMode?dayFog:new THREE.Color(0x111724));rim.intensity=sunrise?1.5:dayMode?(realistic?.12:1.0):.24;for(const item of sceneLights){if(item.groundColor)item.light.groundColor.copy(item.groundColor);item.light.intensity=sunrise?Math.max(item.intensity,1):dayMode?(item.intensity>0?Math.max(item.intensity,1.15):item.intensity):item.intensity*.55;if(dayMode)item.light.color.set(item.light.isHemisphereLight?0xe1edff:0xffe2bb);else item.light.color.copy(item.color);}if(!sunrise&&!dayMode)game.setNightLighting?.(true);scene.environment=outdoorLighting.get(sunrise?'sunrise':dayMode?'day':'night');scene.environmentIntensity=realistic&&dayMode?.7:1;if(realistic&&dayMode){renderer.toneMappingExposure=.95;for(const item of sceneLights){if(item.light.isDirectionalLight){item.light.color.set(0xfff3de);item.light.intensity=2.1;}else if(item.light.isHemisphereLight){item.light.color.set(0xd7e7fa);item.light.groundColor.set(0x8f806a);item.light.intensity=.65;}}}}
  function setSunrise(active){if(active===sunrise)return;sunrise=active;syncTime();}
  function setDayMode(active){dayMode=!!active;syncTime();return dayMode;}
  syncTime();
  return {render,update,impact,setSunrise,setDayMode,setGlow:on=>{enabled=!!on&&!lowGpu;}};
}
