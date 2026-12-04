import * as THREE from './three.module.js';

export function needsBoundedCityDetail(renderer,quality){
  if(renderer.isCPURenderer)return false;
  try{
    const context=renderer.getContext(),extension=context.getExtension('WEBGL_debug_renderer_info');
    const name=extension?context.getParameter(extension.UNMASKED_RENDERER_WEBGL):'';
    return /SwiftShader|llvmpipe|software rasterizer/i.test(name)||quality==='balanced'&&/Intel.*(?:UHD|HD Graphics|Iris)/i.test(name);
  }catch{return false;}
}

export function graphicsProfile({mobile=false,quality='balanced',dpr=1,width=1920,height=1080}={}){
 const ultra=quality==='4k',hd=quality==='hd',performance=quality==='performance';
 const integrated=quality==='integrated'||quality==='cpu';
 const premiumMobile=mobile&&(ultra||hd);
 const pixels=integrated?320000:performance?550000:ultra?(mobile?1800000:8294400):hd?(mobile?1400000:6000000):mobile?1600000:3500000;
 const cap=integrated?.65:performance?.85:premiumMobile?(ultra?1.8:1.6):ultra||hd?2:mobile?1.15:1.5;
 const native=Number.isFinite(dpr)&&dpr>0?dpr:1;
 const w=Number.isFinite(width)&&width>0?width:1920;
 const h=Number.isFinite(height)&&height>0?height:1080;
 const maximumDpr=Math.min(Math.max(1,native),cap,Math.sqrt(pixels/(w*h)));
 const initialDpr=premiumMobile?Math.min(maximumDpr,1,Math.sqrt(650000/(w*h))):maximumDpr;
 return {
  maximumDpr,initialDpr,minimumDpr:Math.min(initialDpr,integrated?.4:performance?.5:.6),
  textureSize:integrated||performance?512:mobile?1024:ultra?4096:2048,
  anisotropy:integrated?1:performance?2:ultra&&!mobile?16:8
 };
}
export function readGraphicsQuality() {
  const params=new URLSearchParams(location.search),requested=params.get('quality');
  const mobile=!!globalThis.matchMedia?.('(pointer:coarse), (max-width:800px)').matches||Number(globalThis.navigator?.maxTouchPoints)>1;
  let saved;try{saved=localStorage.getItem(mobile?'jc-phone-graphics-quality':'jc-graphics-quality');}catch{}
  const memory=Number(globalThis.navigator?.deviceMemory)||0;
  const cores=Number(globalThis.navigator?.hardwareConcurrency)||0;
  const constrained=mobile||memory>0&&memory<=4||cores>0&&cores<=4;
  const limited=memory>0&&memory<=2||cores>0&&cores<=4;
  const choices=['4k','hd','balanced','performance','integrated','cpu'];
  const fallback=limited?'integrated':mobile?'performance':constrained?'balanced':'4k';
  if(requested==='mobile')return limited?'integrated':'performance';
  if(choices.includes(requested))return requested;
  // Realism selects the visual style independently of the device's render budget.
  return choices.includes(saved)?saved:fallback;
}

// A soft grounding shadow follows terrain without allocating shadow maps for
// thousands of streamed city meshes. It fades naturally as JC rises.
export function createPlayerGrounding(scene,{softwareRenderer=false}={}) {
  // The bounded Canvas2D renderer cannot execute ShaderMaterial. Skip this
  // decorative plane there instead of letting its unsupported shader appear white.
  if(softwareRenderer)return {update(){},dispose(){}};
  const material=new THREE.ShaderMaterial({transparent:true,depthWrite:false,
    polygonOffset:true,polygonOffsetFactor:-1,polygonOffsetUnits:-1,
    uniforms:{opacity:{value:.38}},
    vertexShader:'varying vec2 vUv;void main(){vUv=uv;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}',
    fragmentShader:'varying vec2 vUv;uniform float opacity;void main(){float r=length((vUv-.5)*2.);gl_FragColor=vec4(0.,0.,0.,opacity*(1.-smoothstep(.08,1.,r)));}'});
  const shadow=new THREE.Mesh(new THREE.PlaneGeometry(2,2),material);
  shadow.name='JC soft contact shadow';shadow.rotation.x=-Math.PI/2;shadow.renderOrder=1;scene.add(shadow);
  return {update(position,ground,visible=true){
    const height=Math.max(0,position.y-ground);
    shadow.visible=visible&&Number.isFinite(ground)&&height<22;
    if(!shadow.visible)return;
    shadow.position.set(position.x,ground+.035,position.z);
    shadow.scale.set(1.15+height*.06,.75+height*.04,1);
    material.uniforms.opacity.value=.38*Math.exp(-height*.2);
  },dispose(){scene.remove(shadow);shadow.geometry.dispose();material.dispose();}};
}

// Compare sustained load with the requested render cadence, including 30 Hz devices.
export function adaptiveResolutionStep({elapsed,interval=16,now,state,minimum,maximum}) {
  const budget=Math.max(16,interval);
  if(Number.isFinite(elapsed)&&elapsed>0&&elapsed<1000){
    state.samples++;
    if(elapsed>budget*1.35)state.slow++;
    if(elapsed<=budget*1.1)state.steady++;
  }
  if(now-state.since<3000)return state.dpr;
  const slow=state.samples>=5&&state.slow/state.samples>.35;
  const steady=state.samples>=20&&state.steady/state.samples>.9;
  state.dpr=Math.min(maximum,Math.max(minimum,state.dpr+(slow?-.1:steady?.025:0)));
  state.samples=state.slow=state.steady=0;state.since=now;
  return state.dpr;
}

// One sample per second, capped at 15 minutes; no growing per-frame history.
export function createReleaseMonitor({capacity=900}={}) {
  const samples=[];let next=0,frames=0,started=null;
  return {
    frame(now,renderer,stats={}) {
      if(started===null){started=now;next=now+1000;return;}
      frames++;
      if(now<next)return;
      const seconds=Math.max(.001,(now-(next-1000))/1000);
      const heap=globalThis.performance?.memory?.usedJSHeapSize;
      samples.push({atMs:Math.round(now-started),fps:Math.round(frames/seconds),dpr:renderer.getPixelRatio(),drawCalls:renderer.info.render.calls,triangles:renderer.info.render.triangles,textures:renderer.info.memory.textures,geometries:renderer.info.memory.geometries,heapBytes:Number.isFinite(heap)?heap:null,...stats});
      if(samples.length>capacity)samples.shift();
      frames=0;next=now+1000;
    },
    reset(){next=0;frames=0;started=null;samples.length=0;},
    snapshot(){return {sampleCount:samples.length,capacity,samples:samples.map(s=>({...s})),note:'Observed render samples; gameplay acceptance requires a real playtest.'};}
  };
}
