// Floor plan, merged-geometry builder and walls. Axis 'x' = wall running along x at z = line.
import * as THREE from 'three';

export const H = 2.8, DOOR_W = 0.9, DOOR_H = 2.1, WIN_W = 1.1, SILL = 0.9, HEAD = 2.1;
export const HOUSE = { x0: -6, x1: 6, z0: -5, z1: 5 };
export const ROOMS = {
  living:  { x0: -2.5, x1: 2.5, z0: -5, z1: 5,   wall: 0xf3dcc4, floor: 0xa9754f },
  bed1:    { x0: -6, x1: -2.5, z0: 0.5, z1: 5,   wall: 0xd9ccff, floor: 0x9c6b4a },
  toilet:  { x0: -6, x1: -2.5, z0: -2, z1: 0.5,  wall: 0xcde9e4, floor: 0x9fb4bd },
  bath:    { x0: -6, x1: -2.5, z0: -5, z1: -2,   wall: 0xbfe2f5, floor: 0x8ea9bb },
  bed2:    { x0: 2.5, x1: 6, z0: 0.5, z1: 5,     wall: 0xffd6de, floor: 0x9c6b4a },
  kitchen: { x0: 2.5, x1: 6, z0: -5, z1: 0.5,    wall: 0xfff0bd, floor: 0xb89b7a },
  shed:    { x0: -11, x1: -8, z0: -9, z1: -6,    wall: 0x9a7b5f, floor: 0x6d5a48 }
};

const door = (id, axis, line, at, swing) => ({ id, type: 'door', axis, line, at, swing });
const win = (axis, line, at) => ({ type: 'window', axis, line, at, swing: (axis === 'x' ? -1 : 1) * Math.sign(line) });
export const OPENINGS = [
  door('front', 'x', 5, 0, 1), door('bed1', 'z', -2.5, 1.4, -1), door('toilet', 'z', -2.5, -0.7, -1),
  door('bath', 'z', -2.5, -3.2, -1), door('bed2', 'z', 2.5, 1.4, 1), door('kitchen', 'z', 2.5, -1.5, 1),
  door('shed', 'x', -6, -9.5, -1),
  win('x', 5, -1.6), win('x', 5, 1.6), win('x', 5, -4.25), win('x', 5, 4.25), win('x', -5, 0), win('x', -5, -4.25),
  win('x', -5, 4.25), win('z', -6, 2.75), win('z', -6, -0.75), win('z', 6, 2.75), win('z', 6, -2.25)
];

const gradient = new THREE.DataTexture(new Uint8Array([110, 175, 225, 255]), 4, 1, THREE.RedFormat);
gradient.needsUpdate = true;
export const toon = (options) => new THREE.MeshToonMaterial({ gradientMap: gradient, ...options });

export const aabb = (w, h, d, x, y, z) => ({
  minX: x - w / 2, maxX: x + w / 2, minY: y - h / 2, maxY: y + h / 2, minZ: z - d / 2, maxZ: z + d / 2
});

// Merges many parts into one vertex-coloured mesh: one draw call per room.
export function createBatch(ctx) {
  const parts = [];
  return {
    add(geometry, color) {
      const g = geometry.toNonIndexed();
      const c = new THREE.Color(color);
      const colors = new Float32Array(g.attributes.position.count * 3);
      for (let i = 0; i < colors.length; i += 3) c.toArray(colors, i);
      g.setAttribute('color', new THREE.BufferAttribute(colors, 3));
      parts.push(g);
    },
    box(w, h, d, x, y, z, color, solid) {
      this.add(new THREE.BoxGeometry(w, h, d).translate(x, y, z), color);
      if (solid) ctx.solids.push(aabb(w, h, d, x, y, z));
    },
    build() {
      const merged = new THREE.BufferGeometry();
      for (const name of ['position', 'normal', 'color']) {
        const data = new Float32Array(parts.reduce((n, p) => n + p.attributes[name].array.length, 0));
        let offset = 0;
        for (const p of parts) { data.set(p.attributes[name].array, offset); offset += p.attributes[name].array.length; }
        merged.setAttribute(name, new THREE.BufferAttribute(data, 3));
      }
      const mesh = new THREE.Mesh(merged, toon({ vertexColors: true }));
      mesh.receiveShadow = mesh.castShadow = true;
      ctx.scene.add(mesh);
      return mesh;
    }
  };
}

function spans(axis, line, from, to) {
  const list = OPENINGS.filter((o) => o.axis === axis && o.line === line && o.at > from && o.at < to);
  return list.sort((a, b) => a.at - b.at);
}

// One visible face of a wall, offset towards dir, with holes and a baseboard.
export function skin(batch, axis, line, from, to, dir, color) {
  const piece = (a, b, y0, y1, c = color, off = 0.05, thick = 0.1) => {
    if (b - a < 0.01) return;
    const mid = (a + b) / 2, l = line + dir * off, y = (y0 + y1) / 2;
    if (axis === 'x') batch.box(b - a, y1 - y0, thick, mid, y, l, c);
    else batch.box(thick, y1 - y0, b - a, l, y, mid, c);
  };
  const base = (a, b) => piece(a, b, 0, 0.1, 0xffffff, 0.11, 0.02);
  let cursor = from;
  for (const o of spans(axis, line, from, to)) {
    const half = (o.type === 'door' ? DOOR_W : WIN_W) / 2;
    piece(cursor, o.at - half, 0, H); base(cursor, o.at - half);
    if (o.type === 'door') piece(o.at - half, o.at + half, DOOR_H, H);
    else { piece(o.at - half, o.at + half, 0, SILL); piece(o.at - half, o.at + half, HEAD, H); base(o.at - half, o.at + half); }
    cursor = o.at + half;
  }
  piece(cursor, to, 0, H); base(cursor, to);
}

// Collision: full height, open only at doors, so windows can never be climbed through.
export function wallSolids(ctx, axis, line, from, to) {
  let cursor = from;
  const push = (a, b) => ctx.solids.push(axis === 'x'
    ? aabb(b - a, H, 0.2, (a + b) / 2, H / 2, line)
    : aabb(0.2, H, b - a, line, H / 2, (a + b) / 2));
  for (const o of spans(axis, line, from, to).filter((s) => s.type === 'door')) {
    push(cursor, o.at - DOOR_W / 2);
    cursor = o.at + DOOR_W / 2;
  }
  push(cursor, to);
}
