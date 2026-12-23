// Assembles the house and owns lamp state. Public: ctx.house = { isLampOn(id), unlockShed() }.
import * as THREE from 'three';
import { ROOMS, HOUSE, OPENINGS, H, createBatch, skin, wallSolids, toon } from './structure.js';
import { FURNITURE, outdoor } from './decor.js';
import { moving, mesh, usable, door, windowPane, fan, aircon } from './fixtures.js';

const WALLS = [
  ['x', 5, -6, 6], ['x', -5, -6, 6], ['x', 0.5, -6, -2.5], ['x', 0.5, 2.5, 6], ['x', -2, -6, -2.5],
  ['z', -6, -5, 5], ['z', 6, -5, 5], ['z', -2.5, -5, 5], ['z', 2.5, -5, 5],
  ['x', -6, -11, -8], ['x', -9, -11, -8], ['z', -11, -9, -6], ['z', -8, -9, -6]
];
// [id, lamp position, switch position, switch faces along x?]
const LAMPS = [
  ['living', [0, 0], [0.8, 4.88], false], ['bed1', [-4.25, 2.75], [-2.63, 2.15], true],
  ['toilet', [-4.25, -0.75], [-2.63, 0], true], ['bath', [-4.25, -3.5], [-2.63, -2.45], true],
  ['bed2', [4.25, 2.75], [2.63, 2.15], true], ['kitchen', [4.25, -2.25], [2.63, -0.75], true],
  ['shed', [-9.5, -7.5], [-10.4, -6.13], false]
];

export default {
  init(ctx) {
    const lamps = new Map();
    const materials = {};
    const refresh = (room) => {
      const on = lamps.get(room), bedside = room === 'bed1' && lamps.get('bedside');
      materials[room].color.set(on ? 0xfff3e2 : bedside ? 0xc79a7c : 0x39406b);
    };
    const lamp = (id, hit, bulb, room) => {
      lamps.set(id, false);
      usable(ctx, hit, () => (lamps.get(id) ? 'Tắt đèn' : 'Bật đèn'), () => {
        lamps.set(id, !lamps.get(id));
        bulb.color.set(lamps.get(id) ? 0xffe9a8 : 0x6a6a7a);
        if (room) refresh(room);
      });
    };
    const bulbMaterial = () => new THREE.MeshBasicMaterial({ color: 0x6a6a7a });
    const plate = new THREE.MeshBasicMaterial({ color: 0xdfe4ff });

    for (const [name, r] of Object.entries(ROOMS)) {
      const batch = createBatch(ctx);
      const w = r.x1 - r.x0, d = r.z1 - r.z0, x = (r.x0 + r.x1) / 2, z = (r.z0 + r.z1) / 2;
      batch.box(w, 0.02, d, x, -0.005, z, r.floor);
      if (name !== 'shed') batch.box(w, 0.02, d, x, H - 0.01, z, 0xfaf6ff);
      skin(batch, 'x', r.z1, r.x0, r.x1, -1, r.wall);
      skin(batch, 'x', r.z0, r.x0, r.x1, 1, r.wall);
      skin(batch, 'z', r.x0, r.z0, r.z1, 1, r.wall);
      skin(batch, 'z', r.x1, r.z0, r.z1, -1, r.wall);
      for (const row of FURNITURE[name]) batch.box(...row);
      materials[name] = batch.build().material;
    }

    const yard = createBatch(ctx), glow = createBatch(ctx);
    for (const r of [HOUSE, ROOMS.shed]) {
      const color = r === HOUSE ? 0xf0c9b0 : 0x8a6a52;
      skin(yard, 'x', r.z1, r.x0, r.x1, 1, color);
      skin(yard, 'x', r.z0, r.x0, r.x1, -1, color);
      skin(yard, 'z', r.x0, r.z0, r.z1, -1, color);
      skin(yard, 'z', r.x1, r.z0, r.z1, 1, color);
    }
    outdoor(yard, glow);
    yard.build().material.color.set(0x98a0d0);
    const lit = glow.build();
    lit.material = new THREE.MeshBasicMaterial({ vertexColors: true });
    for (const wall of WALLS) wallSolids(ctx, ...wall);

    for (const [id, [lx, lz], [sx, sz], alongX] of LAMPS) {
      const bulb = bulbMaterial();
      mesh(ctx.scene, new THREE.CylinderGeometry(0.22, 0.28, 0.1, 16), bulb, lx, H - 0.08, lz);
      const sw = mesh(ctx.scene, new THREE.BoxGeometry(alongX ? 0.04 : 0.16, 0.22, alongX ? 0.16 : 0.04), plate, sx, 1.2, sz);
      lamp(id, sw, bulb, id);
      if (id === 'living') { lamps.set(id, true); bulb.color.set(0xffe9a8); }
      refresh(id);
    }
    const bedside = bulbMaterial();
    lamp('bedside', mesh(ctx.scene, new THREE.CylinderGeometry(0.1, 0.17, 0.24, 14), bedside, -4.05, 0.72, 4.65), bedside, 'bed1');
    const porch = bulbMaterial();
    mesh(ctx.scene, new THREE.SphereGeometry(0.13, 12, 8), porch, -0.75, 2.2, 5.2);
    lamp('porch', mesh(ctx.scene, new THREE.BoxGeometry(0.16, 0.22, 0.04), plate, 0.8, 1.2, 5.13), porch);

    let shedDoor;
    for (const o of OPENINGS) {
      if (o.type === 'window') windowPane(ctx, o);
      else { const d = door(ctx, o); if (o.id === 'shed') shedDoor = d; }
    }
    const tv = mesh(ctx.scene, new THREE.BoxGeometry(0.06, 0.75, 1.3), toon({ color: 0x14141c }), 2.15, 0.9, 3.4);
    tv.name = 'tv-living';
    fan(ctx, 0, 2.45, 2, true);
    fan(ctx, -3, 1.1, 4.5, false);
    fan(ctx, 3, 1.1, 4.5, false);
    aircon(ctx, -2.29, 3.6, Math.PI / 2);
    aircon(ctx, -5.79, 3.9, Math.PI / 2);
    aircon(ctx, 5.79, 1.3, -Math.PI / 2);

    ctx.house = { isLampOn: (id) => Boolean(lamps.get(id)), unlockShed: () => shedDoor.unlock() };
  },
  update(dt) { for (const animate of moving) animate(dt); }
};
