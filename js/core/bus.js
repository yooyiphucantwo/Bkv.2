export function createBus() {
  const map = new Map();
  return {
    on(name, fn) { (map.get(name) || map.set(name, []).get(name)).push(fn); },
    emit(name, data) { (map.get(name) || []).forEach((fn) => fn(data)); }
  };
}
