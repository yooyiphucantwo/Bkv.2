import { formatTime } from '../core/clock.js';

const $ = (id) => document.getElementById(id);
let frames = 0, elapsed = 0, toastTimer = 0;

export default {
  init(ctx) {
    const clock = () => { $('clock').textContent = formatTime(ctx.clock.time); };
    ctx.bus.on('time:tick', clock);
    clock();
    ctx.bus.on('ui:say', (text) => {
      $('toast').textContent = text;
      clearTimeout(toastTimer);
      toastTimer = setTimeout(() => { $('toast').textContent = ''; }, 2500);
    });
    ctx.bus.on('player:target', (item) => {
      $('cross').classList.toggle('on', Boolean(item));
      $('action').hidden = !item;
      $('action').textContent = item?.label || '';
    });
    ctx.bus.on('player:punch', () => {
      $('fist').classList.add('hit');
      setTimeout(() => $('fist').classList.remove('hit'), 180);
    });
    ctx.bus.on('settings:changed', (s) => { $('fps').hidden = !s.showFps; });
    $('skip').addEventListener('click', () => {
      if (!ctx.clock.skip()) ctx.bus.emit('ui:say', 'Đã đến cuối đêm rồi.');
    });
  },
  update(dt, ctx, running, raw) {
    frames += 1;
    elapsed += raw;
    if (elapsed >= 0.5) {
      $('fps').textContent = `${Math.round(frames / elapsed)} FPS`;
      frames = 0;
      elapsed = 0;
    }
  }
};
