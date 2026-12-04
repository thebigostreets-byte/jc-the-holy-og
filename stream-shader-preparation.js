import {Group, Object3D} from './three.module.js';

// Reuse the district's light candidates across batches. Any add/remove can
// introduce or move a nested light. Visibility remains live between batches.
function districtLights(scene) {
  let revision = -1;
  const lights = [];
  return visit => {
    if (revision !== Object3D.hierarchyVersion) {
      lights.length = 0;
      scene.traverse(object => { if (object.isLight) lights.push(object); });
      revision = Object3D.hierarchyVersion;
    }
    for (const light of lights) {
      for (let node = light; node && node.visible !== false; node = node.parent) {
        if (node === scene) {
          visit(light);
          break;
        }
      }
    }
  };
}

async function compileBatch(renderer, batch, camera, scene, visitTargetLights, timeoutMs) {
  const canvas = renderer.domElement;
  const contextError = () => new Error('Graphics context lost while preparing district shaders');
  if (renderer.getContext?.()?.isContextLost()) throw contextError();

  let timer;
  let onContextLost;
  const interruption = new Promise((_, reject) => {
    onContextLost = () => reject(contextError());
    canvas?.addEventListener('webglcontextlost', onContextLost);
    timer = setTimeout(() => reject(new Error('District shader preparation timed out')), timeoutMs);
  });

  try {
    const compilation = Promise.resolve().then(() => renderer.compileAsync(batch, camera, scene, visitTargetLights));
    await Promise.race([compilation, interruption]);
  } finally {
    clearTimeout(timer);
    canvas?.removeEventListener('webglcontextlost', onContextLost);
  }
}

// Prepare streamed materials against the active scene lights before revealing
// the district. Yield between batches so flight and input can continue.
export async function prepareStreamedShaders({
  group,
  renderer,
  camera,
  scene,
  isCurrent = () => true,
  yieldTask = () => new Promise(resolve => setTimeout(resolve, 0)),
  batchSize = 4,
  batchTimeoutMs = 2000,
}) {
  if (renderer.isCPURenderer || renderer.isSoftwareRenderer || !renderer.compileAsync) return isCurrent();
  const size = Number.isSafeInteger(batchSize) && batchSize > 0 ? batchSize : 4;
  const visitTargetLights = districtLights(scene);
  for (let index = 0; index < group.children.length; index += size) {
    if (!isCurrent()) return false;
    // Use a traversal view so world transforms and collision registrations
    // stay attached to each building's original parent.
    const batch = new Group();
    batch.children = group.children.slice(index, index + size);
    await compileBatch(renderer, batch, camera, scene, visitTargetLights, batchTimeoutMs);
    if (!isCurrent()) return false;
    await yieldTask();
  }
  return isCurrent();
}
