import { step } from '../core/physics.js';

const body = { x: 0, y: 0, z: 2.5, vy: 0, onGround: true, radius: 0.25, height: 1.56 };
const EYE = 1.45;
let yaw = 0;
let pitch = -0.1;
let target = null;

export default {
  init(ctx) {
    ctx.camera.rotation.order = 'YXZ';
    ctx.bus.on('input:action', () => target?.onUse?.());
    ctx.bus.on('input:punch', () => { target?.onPunch?.(); ctx.bus.emit('player:punch', target); });
  },
  update(dt, ctx, running) {
    const { input, camera, settings } = ctx;
    if (running) {
      const turn = 0.005 * settings.data.sensitivity;
      yaw -= input.lookX * turn;
      pitch = Math.max(-1.3, Math.min(1.3, pitch - input.lookY * turn));
      const speed = input.run ? 4.5 : 2.2;
      const sin = Math.sin(yaw), cos = Math.cos(yaw);
      const vx = (cos * input.x + sin * input.y) * speed;
      const vz = (-sin * input.x + cos * input.y) * speed;
      if (input.jump && body.onGround) body.vy = 4.8;
      step(body, vx, vz, dt, ctx.solids);
    }
    input.lookX = input.lookY = 0;
    input.jump = false;
    camera.position.set(body.x, body.y + EYE, body.z);
    camera.rotation.set(pitch, yaw, 0);
    camera.updateMatrixWorld();
    const next = running ? ctx.interact.pick(camera, ctx.scene) : null;
    if (next !== target) { target = next; ctx.bus.emit('player:target', target); }
  }
};
