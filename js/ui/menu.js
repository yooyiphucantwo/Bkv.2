const $ = (id) => document.getElementById(id);

export default {
  init(ctx) {
    for (const key of ['quality', 'sensitivity', 'volume', 'chat', 'showFps']) {
      const el = $(key);
      const prop = el.type === 'checkbox' ? 'checked' : 'value';
      el[prop] = ctx.settings.data[key];
      el.addEventListener('change', () => {
        const value = el.type === 'range' ? Number(el.value) : el[prop];
        ctx.settings.set(key, value);
      });
    }
    $('play').addEventListener('click', async () => {
      $('menu').hidden = true;
      ctx.state.paused = false;
      try {
        await document.documentElement.requestFullscreen();
        await screen.orientation.lock('landscape');
      } catch { /* not supported: the rotate overlay still works */ }
    });
    const open = () => {
      ctx.state.paused = true;
      ctx.input.reset();
      $('play').textContent = 'Tiếp tục';
      $('menu').hidden = false;
    };
    $('openMenu').addEventListener('click', open);
    document.addEventListener('visibilitychange', () => { if (document.hidden) open(); });
  }
};
