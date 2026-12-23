import * as THREE from 'three';
import MODULES from './modules.js';
import { createBus } from './core/bus.js';
import { loadSettings } from './core/settings.js';
import { createClock } from './core/clock.js';
import { createRegistry } from './core/interact.js';
import { createInput } from './input/touch.js';

const bus = createBus();
const settings = loadSettings(bus);
const renderer = new THREE.WebGLRenderer({ canvas: document.getElementById('view'), antialias: true });
renderer.shadowMap.enabled = true;
const scene = new THREE.Scene();
const camera = new THREE.PerspectiveCamera(70, 1, 0.05, 200);

const ctx = {
  scene, camera, renderer, bus, settings,
  clock: createClock(bus),
  interact: createRegistry(),
  input: createInput(bus),
  solids: [],               // AABBs used by physics
  state: { paused: true }
};

function resize() {
  const ratio = { low: 1, medium: 1.5, high: 2 }[settings.data.quality];
  renderer.setPixelRatio(Math.min(devicePixelRatio, ratio));
  renderer.setSize(innerWidth, innerHeight, false);
  camera.aspect = innerWidth / innerHeight;
  camera.updateProjectionMatrix();
}
addEventListener('resize', resize);
bus.on('settings:changed', resize);
resize();

const loaded = [];
for (const path of MODULES) {
  try {
    const mod = (await import(path)).default;
    mod.init(ctx);
    loaded.push(mod);
  } catch (err) {
    window.showError(`Module ${path}: ${err.stack || err}`);
  }
}
bus.emit('settings:changed', settings.data);

let last = performance.now();
renderer.setAnimationLoop((now) => {
  const raw = Math.max(0, (now - last) / 1000);
  last = now;
  const dt = Math.min(raw, 0.05);
  const running = !ctx.state.paused && innerWidth > innerHeight;
  if (running) ctx.clock.update(Math.min(raw, 1));
  for (const mod of loaded) mod.update?.(dt, ctx, running, raw);
  renderer.render(scene, camera);
});
