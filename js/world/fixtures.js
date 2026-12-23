// Doors, windows, switches, fans and air conditioners.
import * as THREE from 'three';
import { aabb, toon, DOOR_W, DOOR_H, WIN_W, SILL, HEAD } from './structure.js';

export const moving = [];   // per-frame animation callbacks

export function mesh(parent, geometry, material, x = 0, y = 0, z = 0) {
  const m = new THREE.Mesh(geometry, material);
  m.position.set(x, y, z);
  parent.add(m);
  return m;
}
const box = (w, h, d) => new THREE.BoxGeometry(w, h, d);

export function usable(ctx, object, label, act) {
  const item = {
    get label() { return label(); },
    onUse() { act(); ctx.bus.emit('player:target', item); }
  };
  ctx.interact.add(object, item);
}

function hinged(ctx, o) {
  const width = o.type === 'door' ? DOOR_W : WIN_W;
  const base = o.axis === 'x' ? 0 : -Math.PI / 2;
  const pivot = new THREE.Group();
  const edge = o.at - width / 2;
  pivot.position.set(o.axis === 'x' ? edge : o.line, 0, o.axis === 'x' ? o.line : edge);
  pivot.rotation.y = base;
  ctx.scene.add(pivot);
  const state = { open: false };
  moving.push((dt) => {
    const goal = base + (state.open ? o.swing * Math.PI / 2 : 0);
    pivot.rotation.y += (goal - pivot.rotation.y) * Math.min(1, dt * 8);
  });
  return { pivot, state, width };
}

export function door(ctx, o) {
  const { pivot, state, width } = hinged(ctx, o);
  const panel = mesh(pivot, box(width - 0.02, DOOR_H - 0.02, 0.06), toon({ color: 0xb9805a }), width / 2, DOOR_H / 2, 0);
  for (const side of [-1, 1]) {
    for (const y of [-0.5, 0.45]) mesh(panel, box(width - 0.25, 0.7, 0.015), toon({ color: 0xa46c48 }), 0, y, side * 0.033);
    mesh(panel, box(0.14, 0.04, 0.05), toon({ color: 0xffd27a }), width / 2 - 0.14, 0, side * 0.07);
  }
  const solid = o.axis === 'x' ? aabb(width, DOOR_H, 0.12, o.at, DOOR_H / 2, o.line)
    : aabb(0.12, DOOR_H, width, o.line, DOOR_H / 2, o.at);
  ctx.solids.push(solid);
  let locked = o.id === 'shed';
  usable(ctx, panel, () => (state.open ? 'Đóng cửa' : 'Mở cửa'), () => {
    if (locked) { ctx.bus.emit('ui:say', 'Nhà kho khóa rồi. Chìa khóa đâu ta?'); return; }
    if (state.open) {
      const p = ctx.camera.position;
      if (p.x > solid.minX - 0.3 && p.x < solid.maxX + 0.3 && p.z > solid.minZ - 0.3 && p.z < solid.maxZ + 0.3) {
        ctx.bus.emit('ui:say', 'Đứng xích ra chút rồi đóng cửa nha.');
        return;
      }
      ctx.solids.push(solid);
    } else ctx.solids.splice(ctx.solids.indexOf(solid), 1);
    state.open = !state.open;
  });
  return { unlock() { locked = false; } };
}

export function windowPane(ctx, o) {
  const { pivot, state, width } = hinged(ctx, o);
  const h = HEAD - SILL, y = (SILL + HEAD) / 2;
  const frame = toon({ color: 0xffffff });
  const glass = new THREE.MeshBasicMaterial({ color: 0xaad4ff, transparent: true, opacity: 0.2, depthWrite: false });
  mesh(pivot, box(width, h, 0.02), glass, width / 2, y, 0);
  for (const dy of [-h / 2, 0, h / 2]) mesh(pivot, box(width, 0.05, 0.05), frame, width / 2, y + dy, 0);
  for (const x of [0.03, width - 0.03]) mesh(pivot, box(0.05, h, 0.05), frame, x, y, 0);
  // Invisible hit box stays in the opening, so an open window can still be closed.
  const hit = mesh(ctx.scene, o.axis === 'x' ? box(width, h, 0.05) : box(0.05, h, width), frame,
    o.axis === 'x' ? o.at : o.line, y, o.axis === 'x' ? o.line : o.at);
  hit.visible = false;
  usable(ctx, hit, () => (state.open ? 'Đóng cửa sổ' : 'Mở cửa sổ'), () => { state.open = !state.open; });
}

export function fan(ctx, x, y, z, ceiling) {
  const group = new THREE.Group();
  group.position.set(x, y, z);
  ctx.scene.add(group);
  const white = toon({ color: 0xe8ecf5 });
  const rotor = new THREE.Group();
  group.add(rotor);
  const size = ceiling ? 0.55 : 0.18;
  for (let i = 0; i < 3; i++) {
    const arm = new THREE.Group();
    arm.rotation.y = (i * Math.PI * 2) / 3;
    rotor.add(arm);
    mesh(arm, box(size, 0.015, size * 0.3), white, size / 2 + 0.05, 0, 0);
  }
  mesh(rotor, new THREE.CylinderGeometry(0.08, 0.08, 0.1, 10), white);
  if (!ceiling) {
    rotor.rotation.x = Math.PI / 2;
    mesh(group, new THREE.CylinderGeometry(0.03, 0.03, y, 8), white, 0, -y / 2, -0.06);
    mesh(group, new THREE.CylinderGeometry(0.2, 0.22, 0.05, 16), white, 0, -y + 0.03, -0.06);
  }
  let on = false;
  moving.push((dt) => { if (on) rotor.rotateY(dt * 12); });
  usable(ctx, group, () => (on ? 'Tắt quạt' : 'Bật quạt'), () => { on = !on; });
}

export function aircon(ctx, x, z, rotationY) {
  const unit = mesh(ctx.scene, box(0.9, 0.28, 0.2), toon({ color: 0xf4f6fb }), x, 2.35, z);
  unit.rotation.y = rotationY;
  mesh(unit, box(0.75, 0.04, 0.01), toon({ color: 0x8890a8 }), 0, -0.07, 0.105);
  const led = new THREE.MeshBasicMaterial({ color: 0x444a55 });
  mesh(unit, box(0.04, 0.03, 0.01), led, 0.35, 0.05, 0.105);
  let on = false;
  usable(ctx, unit, () => (on ? 'Tắt máy lạnh' : 'Bật máy lạnh'), () => {
    on = !on;
    led.color.set(on ? 0x6dffb0 : 0x444a55);
    ctx.bus.emit('ui:say', on ? 'Mát quá trời.' : 'Tắt máy lạnh rồi nè.');
  });
}
