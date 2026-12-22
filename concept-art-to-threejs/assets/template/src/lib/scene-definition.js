// Shared by browser and Node so malformed scene definitions fail consistently.
export function parseScene(text) {
  let scene;
  try { scene = JSON.parse(text); }
  catch (e) { throw new Error(`invalid JSON - ${e.message}`); }
  if (!scene || typeof scene !== 'object' || Array.isArray(scene)) {
    throw new Error('expected a scene object');
  }
  if (scene.instances !== undefined && (!Array.isArray(scene.instances)
    || scene.instances.some((instance) => !instance || typeof instance !== 'object' || Array.isArray(instance)))) {
    throw new Error('expected instances to be an array of objects');
  }
  return scene;
}
