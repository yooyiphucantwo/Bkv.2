// Kinematic body (square footprint) against static axis-aligned boxes.
export const GRAVITY = 14;
export const LIMIT = 20;

function overlaps(b, box) {
  return b.x + b.radius > box.minX && b.x - b.radius < box.maxX &&
         b.z + b.radius > box.minZ && b.z - b.radius < box.maxZ &&
         b.y < box.maxY - 1e-6 && b.y + b.height > box.minY;
}

function moveAxis(body, axis, delta, boxes) {
  if (!delta) return;
  body[axis] += delta;
  const hi = axis === 'x' ? 'maxX' : 'maxZ';
  const lo = axis === 'x' ? 'minX' : 'minZ';
  for (const box of boxes) {
    if (overlaps(body, box)) body[axis] = delta > 0 ? box[lo] - body.radius : box[hi] + body.radius;
  }
}

export function step(body, vx, vz, dt, boxes) {
  moveAxis(body, 'x', vx * dt, boxes);
  moveAxis(body, 'z', vz * dt, boxes);
  body.vy -= GRAVITY * dt;
  body.y += body.vy * dt;
  body.onGround = false;
  for (const box of boxes) {
    if (!overlaps(body, box)) continue;
    if (body.vy <= 0) { body.y = box.maxY; body.onGround = true; }
    else body.y = box.minY - body.height;
    body.vy = 0;
  }
  if (body.y <= 0) { body.y = 0; body.vy = 0; body.onGround = true; }
  const dist = Math.hypot(body.x, body.z);
  if (dist > LIMIT) { body.x *= LIMIT / dist; body.z *= LIMIT / dist; }
}
