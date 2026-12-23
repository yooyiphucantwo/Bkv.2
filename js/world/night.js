// Sky (aurora, stars, moon), moonlight, fireflies and the soft boundary.
import * as THREE from 'three';

const clockUniform = { value: 0 };
const swarms = [];
let veil = null, warned = false;

function skyMaterial() {
  return new THREE.ShaderMaterial({
    side: THREE.BackSide, depthWrite: false, uniforms: { time: clockUniform },
    vertexShader: 'varying vec3 dir; void main(){ dir = normalize(position); gl_Position = projectionMatrix * modelViewMatrix * vec4(position,1.0); }',
    fragmentShader: `
      uniform float time; varying vec3 dir;
      void main(){
        float h = max(dir.y, 0.0);
        vec3 col = mix(vec3(0.10,0.09,0.24), vec3(0.015,0.02,0.07), h);
        float a = atan(dir.x, dir.z);
        float wave = 0.36 + 0.09*sin(a*3.0 + time*0.12) + 0.04*sin(a*7.0 - time*0.2);
        float band = exp(-pow((dir.y - wave)*9.0, 2.0));
        float rays = 0.65 + 0.35*sin(a*40.0 + 3.0*sin(a*5.0 + time*0.3));
        col += mix(vec3(0.1,0.8,0.5), vec3(0.55,0.25,0.8), smoothstep(wave - 0.05, wave + 0.15, dir.y)) * band * rays * 0.55;
        gl_FragColor = vec4(col, 1.0);
      }`
  });
}

function points(count, place, material) {
  const data = new Float32Array(count * 3);
  for (let i = 0; i < count; i++) data.set(place(i), i * 3);
  const geometry = new THREE.BufferGeometry();
  geometry.setAttribute('position', new THREE.BufferAttribute(data, 3));
  const p = new THREE.Points(geometry, material);
  p.raycast = () => {};                 // must never block the crosshair
  return p;
}

export default {
  init(ctx) {
    const { scene } = ctx;
    const dome = new THREE.Mesh(new THREE.SphereGeometry(150, 32, 16), skyMaterial());
    const moon = new THREE.Mesh(new THREE.SphereGeometry(4, 20, 12), new THREE.MeshBasicMaterial({ color: 0xfff6d8 }));
    moon.position.set(50, 75, 90);
    dome.raycast = moon.raycast = () => {};
    scene.add(dome, moon);
    scene.add(points(900, () => {
      const a = Math.random() * Math.PI * 2, y = 0.08 + Math.random() * 0.92, r = Math.sqrt(1 - y * y);
      return [Math.cos(a) * r * 140, y * 140, Math.sin(a) * r * 140];
    }, new THREE.PointsMaterial({ color: 0xffffff, size: 2, sizeAttenuation: false })));

    scene.add(new THREE.HemisphereLight(0xe4e6ff, 0x5a4a60, 1.9));
    const moonlight = new THREE.DirectionalLight(0xbcd0ff, 0.9);
    moonlight.position.set(8, 14, 10);
    Object.assign(moonlight.shadow.camera, { left: -14, right: 14, top: 14, bottom: -14, far: 50 });
    moonlight.shadow.bias = -0.002;
    scene.add(moonlight);
    ctx.bus.on('settings:changed', (s) => {
      const size = s.quality === 'high' ? 2048 : 1024;
      moonlight.castShadow = s.quality !== 'low';
      if (moonlight.shadow.mapSize.x !== size) {
        moonlight.shadow.mapSize.set(size, size);
        moonlight.shadow.map?.dispose();
        moonlight.shadow.map = null;
      }
    });

    const flyMaterial = new THREE.ShaderMaterial({
      transparent: true, depthWrite: false, blending: THREE.AdditiveBlending,
      vertexShader: 'void main(){ vec4 p = modelViewMatrix * vec4(position,1.0); gl_PointSize = min(14.0, 40.0 / -p.z); gl_Position = projectionMatrix * p; }',
      fragmentShader: 'void main(){ float d = length(gl_PointCoord - 0.5); if (d > 0.5) discard; gl_FragColor = vec4(0.85,1.0,0.35, 1.0 - d*2.0); }'
    });
    // [x, z, lamp that scares them away]
    for (const [x, z, lamp] of [[-2.5, 7.5, 'porch'], [-9.5, -4, 'shed'], [8, -7, null], [-10, 7, null], [9, 9, null]]) {
      const home = Array.from({ length: 14 }, () => [x + Math.random() * 3 - 1.5, 0.3 + Math.random() * 1.4, z + Math.random() * 3 - 1.5]);
      const swarm = points(home.length, (i) => home[i], flyMaterial);
      scene.add(swarm);
      swarms.push({ swarm, home, lamp });
    }

    veil = document.createElement('div');
    veil.style.cssText = 'position:fixed;inset:0;pointer-events:none;opacity:0;box-shadow:inset 0 0 120px 50px #14183a';
    document.getElementById('touch').after(veil);
  },
  update(dt, ctx) {
    clockUniform.value += dt;
    const t = clockUniform.value;
    for (const { swarm, home, lamp } of swarms) {
      swarm.visible = !(lamp && ctx.house?.isLampOn(lamp));
      const position = swarm.geometry.attributes.position;
      home.forEach(([x, y, z], i) => position.setXYZ(i, x + Math.sin(t * 0.7 + i) * 0.4, y + Math.sin(t + i * 2) * 0.2, z + Math.cos(t * 0.6 + i) * 0.4));
      position.needsUpdate = true;
    }
    const dist = Math.hypot(ctx.camera.position.x, ctx.camera.position.z);
    veil.style.opacity = Math.min(1, Math.max(0, (dist - 17) / 3));
    if (dist > 18 && !warned) ctx.bus.emit('ui:say', 'Khuya rồi, đừng đi xa quá nha.');
    warned = dist > 18;
  }
};
