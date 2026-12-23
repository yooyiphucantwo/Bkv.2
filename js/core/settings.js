const KEY = 'vy-birthday.settings';
const DEFAULTS = { quality: 'medium', sensitivity: 1, volume: 0.8, chat: true, showFps: false };

export function loadSettings(bus) {
  let data = { ...DEFAULTS };
  try { Object.assign(data, JSON.parse(localStorage.getItem(KEY))); } catch { /* keep defaults */ }
  return {
    data,
    set(key, value) {
      data[key] = value;
      try { localStorage.setItem(KEY, JSON.stringify(data)); } catch { /* private mode */ }
      bus.emit('settings:changed', data);
    }
  };
}
