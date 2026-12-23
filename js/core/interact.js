// Registry: any module can call ctx.interact.add(object3D, { label, onUse, onPunch }).
import * as THREE from 'three';

export function createRegistry() {
  const items = new Map();
  const ray = new THREE.Raycaster();
  const centre = new THREE.Vector2(0, 0);
  ray.far = 2.5;
  return {
    add(object, item) { items.set(object, item); },
    remove(object) { items.delete(object); },
    // The first hit wins, so walls block interaction.
    pick(camera, scene) {
      ray.setFromCamera(centre, camera);
      let node = ray.intersectObjects(scene.children, true)[0]?.object;
      while (node && !items.has(node)) node = node.parent;
      return node ? items.get(node) : null;
    }
  };
}
