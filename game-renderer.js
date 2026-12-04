import {createCPURenderer} from './cpu-renderer.js?v=484-player-streets';
// Select a working graphics API before booting the shared JC scene.
// A canvas cannot switch API after a context has been created, so if Three.js
// cannot initialize an acquired WebGL 2 context, retry WebGL 1 on a new canvas.
export function graphicsContextAttributes(mobile=false){
  return {alpha:false,antialias:!mobile,depth:true,stencil:false,preserveDrawingBuffer:false,
    powerPreference:mobile?'low-power':'high-performance',failIfMajorPerformanceCaveat:false};
}

export function createCompatibleRenderer(THREE, initialCanvas, attributes, options={}) {
  if(options.quality==='cpu')return {canvas:initialCanvas,renderer:createCPURenderer(THREE,initialCanvas,{maxDistance:45000})};
  const failures = [];
  let canvas = initialCanvas;
  const profiles = [
    attributes,
    { alpha: false, antialias: false, depth: true, stencil: false, preserveDrawingBuffer: false },
    {},
  ];

  function attempt(type, options) {
    let context;
    try {
      context = canvas.getContext(type, options);
    } catch (error) {
      failures.push(`${type}: ${error?.message || 'context request failed'}`);
      return { contextAcquired: true, renderer: null };
    }
    if (!context) {
      failures.push(`${type}: unavailable`);
      return { contextAcquired: false, renderer: null };
    }
    try {
      return {
        contextAcquired: true,
        renderer: new THREE.WebGLRenderer({ canvas, context, ...attributes }),
      };
    } catch (error) {
      failures.push(`${type}: ${error?.message || 'renderer initialization failed'}`);
      return { contextAcquired: true, renderer: null };
    }
  }

  function freshCanvas() {
    const replacement = canvas.cloneNode(false);
    canvas.replaceWith(replacement);
    canvas = replacement;
  }

  for (const type of ['webgl2', 'webgl', 'experimental-webgl']) {
    for (const options of profiles) {
      const result = attempt(type, options);
      if (result.renderer) return { canvas, renderer: result.renderer };
      // A canvas that acquired a context cannot be initialized again with a
      // different profile or API. Replace it before each subsequent attempt.
      if (result.contextAcquired) freshCanvas();
    }
  }

  if(options.requireGPU)throw new Error(`GPU rendering is required, but WebGL could not start: ${failures.join('; ')}`);
  // Failed GPU contexts cannot be reused as 2D canvases. The CPU backend runs
  // this same scene/camera/gameplay on a clean canvas instead of a replacement game.
  freshCanvas();
  try{return {canvas,renderer:createCPURenderer(THREE,canvas,{maxDistance:45000}),failures};}
  catch(error){throw new Error(`WebGL context unavailable: the browser refused WebGL 2 and WebGL 1; CPU canvas was also refused (${error?.message||error}).`);}
}
