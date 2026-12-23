export function createInput(bus) {
  const input = { x: 0, y: 0, lookX: 0, lookY: 0, run: false, jump: false, reset };
  const layer = document.getElementById('touch');
  const stick = document.getElementById('stick');
  const runButton = document.getElementById('run');
  let move = null;
  let look = null;

  function endMove() { move = null; input.x = input.y = 0; stick.style.display = 'none'; }
  function reset() { endMove(); look = null; input.lookX = input.lookY = 0; input.jump = false; }

  layer.addEventListener('pointerdown', (e) => {
    layer.setPointerCapture(e.pointerId);
    if (!move && e.clientX < innerWidth * 0.45) {
      move = { id: e.pointerId, x: e.clientX, y: e.clientY };
      Object.assign(stick.style, { display: 'block', left: `${e.clientX}px`, top: `${e.clientY}px` });
      stick.firstChild.style.transform = '';
    } else if (!look) look = { id: e.pointerId, x: e.clientX, y: e.clientY };
  });
  layer.addEventListener('pointermove', (e) => {
    if (move?.id === e.pointerId) {
      let dx = e.clientX - move.x, dy = e.clientY - move.y;
      const scale = Math.min(1, 50 / (Math.hypot(dx, dy) || 1));
      dx *= scale; dy *= scale;
      input.x = dx / 50; input.y = dy / 50;
      stick.firstChild.style.transform = `translate(${dx}px, ${dy}px)`;
    } else if (look?.id === e.pointerId) {
      input.lookX += e.clientX - look.x; input.lookY += e.clientY - look.y;
      look.x = e.clientX; look.y = e.clientY;
    }
  });
  for (const type of ['pointerup', 'pointercancel']) {
    layer.addEventListener(type, (e) => {
      if (move?.id === e.pointerId) endMove();
      if (look?.id === e.pointerId) look = null;
    });
  }

  const press = (id, fn) => document.getElementById(id).addEventListener('pointerdown', fn);
  press('jump', () => { input.jump = true; });
  press('run', () => { input.run = !input.run; runButton.classList.toggle('on', input.run); });
  press('punch', () => bus.emit('input:punch'));
  press('action', () => bus.emit('input:action'));
  return input;
}
