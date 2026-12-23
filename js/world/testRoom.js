// Temporary room for Build 1. Build 2 replaces this module with the house.
import * as THREE from 'three';

function addBox(ctx, w, h, d, x, y, z, color, solid = true) {
  const mesh = new THREE.Mesh(new THREE.BoxGeometry(w, h, d), new THREE.MeshToonMaterial({ color }));
  mesh.position.set(x, y, z);
  mesh.castShadow = mesh.receiveShadow = true;
  ctx.scene.add(mesh);
  if (solid) ctx.solids.push({
    minX: x - w / 2, maxX: x + w / 2, minY: y - h / 2, maxY: y + h / 2, minZ: z - d / 2, maxZ: z + d / 2
  });
  return mesh;
}

let cube;

export default {
  init(ctx) {
    ctx.scene.background = new THREE.Color(0x14183a);
    ctx.scene.add(new THREE.HemisphereLight(0xdcd0ff, 0x5a4030, 1.8));
    const sun = new THREE.DirectionalLight(0xffe2b0, 1.4);
    sun.position.set(2, 5, 3);
    Object.assign(sun.shadow.camera, { left: -5, right: 5, top: 5, bottom: -5 });
    sun.shadow.bias = -0.001;
    ctx.scene.add(sun);

    addBox(ctx, 8, 0.1, 8, 0, -0.05, 0, 0x8a6a52, false);        // floor
    for (const side of [-4.1, 4.1]) {
      addBox(ctx, 8.4, 2.8, 0.2, 0, 1.4, side, 0xc9b6ff);
      addBox(ctx, 0.2, 2.8, 8, side, 1.4, 0, 0xb7d3f0);
    }
    addBox(ctx, 1.2, 0.5, 1.2, -2, 0.25, -1, 0x6fbf8f);          // jump-on block
    addBox(ctx, 0.6, 0.9, 0.6, 0, 0.45, 0, 0xfff1dc);            // stand
    cube = addBox(ctx, 0.35, 0.35, 0.35, 0, 1.1, 0, 0xffd27a, false);

    ctx.interact.add(cube, {
      label: 'Chạm vào hộp',
      onUse() {
        cube.material.color.setHSL(Math.random(), 0.8, 0.7);
        ctx.bus.emit('ui:say', 'Hộp đổi màu rồi nè!');
      },
      onPunch() { ctx.bus.emit('ui:say', 'Ui da! Đấm nhẹ thôi chứ.'); }
    });

    ctx.bus.on('settings:changed', (s) => {
      const size = s.quality === 'high' ? 2048 : 1024;
      sun.castShadow = s.quality !== 'low';
      if (sun.shadow.mapSize.x !== size) {
        sun.shadow.mapSize.set(size, size);
        sun.shadow.map?.dispose();
        sun.shadow.map = null;
      }
    });
  },
  update(dt) {
    cube.rotation.y += dt;
  }
};
