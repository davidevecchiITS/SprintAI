// Kobi · stile «fiamma viva»: corpo morbido; cresta, coda e punte delle ali sono fuoco vero,
// disegnato da uno shader con rumore. Ripreso dallo Studio Fenice.
// Tutto si crea dentro le funzioni, mai al caricamento del modulo: Next.js lo importa anche sul server.
import * as THREE from 'three';

// colori del corpo, comuni a fenice e pulcino
export const COLORI = {
  body: '#ffc45c', belly: '#fff1d2', wing: '#ffa548', beak: '#ff8f2a',
  feet: '#ff8a3d', cheek: '#ffa6b6', ink: '#24161c',
};

// colori del fuoco per umore: [nucleo, medio, bordo].
// Il nucleo non è bianco come nello Studio, così il fuoco si vede anche su una pagina chiara.
export const FUOCO = {
  norm: ['#ffe486', '#ffa22e', '#ff4a1c'],
  avviso: ['#fff2a6', '#ffc21a', '#ff8a00'],
  allerta: ['#ffd2b8', '#ff3b2a', '#c41616'],
  dorme: ['#ffb13b', '#ff6a1a', '#6b2a12'],
};

// ------------------------------------------------------------ texture disegnate su canvas
function canvasTex(w, h, draw) {
  const c = document.createElement('canvas');
  c.width = w; c.height = h;
  draw(c.getContext('2d'), w, h);
  const t = new THREE.CanvasTexture(c);
  t.colorSpace = THREE.SRGBColorSpace;
  return t;
}
const radial = (stops) => (g, w) => {
  const gr = g.createRadialGradient(w / 2, w / 2, 2, w / 2, w / 2, w / 2 - 2);
  for (const [o, c] of stops) gr.addColorStop(o, c);
  g.fillStyle = gr; g.fillRect(0, 0, w, w);
};
const punto = (fondo) => (g) => {
  g.beginPath(); g.arc(64, 64, 54, 0, 7); g.fillStyle = '#fff'; g.fill();
  g.beginPath(); g.arc(64, 64, 45, 0, 7); g.fillStyle = fondo; g.fill();
  g.font = '900 72px system-ui, "Segoe UI", sans-serif'; g.textAlign = 'center'; g.textBaseline = 'middle';
  g.fillStyle = '#fff'; g.fillText('!', 64, 68);
};

export function creaTexture() {
  const T = {
    ombra: canvasTex(128, 128, radial([[0, 'rgba(30,24,50,1)'], [0.55, 'rgba(30,24,50,.5)'], [1, 'rgba(30,24,50,0)']])),
    alone: canvasTex(128, 128, radial([[0, 'rgba(255,255,255,1)'], [0.35, 'rgba(255,255,255,.45)'], [1, 'rgba(255,255,255,0)']])),
    pensiero: canvasTex(128, 128, (g) => { g.beginPath(); g.arc(64, 64, 50, 0, 7); g.fillStyle = '#fff'; g.fill(); g.lineWidth = 9; g.strokeStyle = '#2a2438'; g.stroke(); }),
    allerta: canvasTex(128, 128, punto('#e0201b')),
    avviso: canvasTex(128, 128, punto('#f29a00')),
    z: canvasTex(128, 128, (g) => {
      g.font = '900 92px system-ui, "Segoe UI", sans-serif'; g.textAlign = 'center'; g.textBaseline = 'middle';
      g.lineWidth = 14; g.lineJoin = 'round'; g.strokeStyle = '#fff'; g.strokeText('z', 64, 68);
      g.fillStyle = '#4b4f8c'; g.fillText('z', 64, 68);
    }),
    cuore: canvasTex(128, 128, (g) => {
      g.translate(64, 70); g.beginPath(); g.moveTo(0, 34);
      g.bezierCurveTo(-60, -4, -34, -54, 0, -22); g.bezierCurveTo(34, -54, 60, -4, 0, 34);
      g.lineWidth = 10; g.lineJoin = 'round'; g.strokeStyle = '#fff'; g.stroke(); g.fillStyle = '#ff5d7a'; g.fill();
    }),
    // ambiente per i riflessi morbidi: cielo chiaro sopra, pavimento scuro sotto
    ambiente: canvasTex(512, 256, (g, w, h) => {
      const gr = g.createLinearGradient(0, 0, 0, h);
      [[0, '#ffffff'], [0.45, '#e2e8f2'], [0.55, '#9aa6b8'], [1, '#353b4a']].forEach(([o, c]) => gr.addColorStop(o, c));
      g.fillStyle = gr; g.fillRect(0, 0, w, h);
      g.fillStyle = '#fff'; g.fillRect(60, 46, 70, 64); g.fillRect(300, 36, 120, 52);
    }),
  };
  T.ambiente.mapping = THREE.EquirectangularReflectionMapping;
  return T;
}

// ------------------------------------------------------------ fuoco: sfera deformata nel vertex shader, gradiente nel fragment shader
const NOISE = /* glsl */ `
float hash(vec3 p){ return fract(sin(dot(p, vec3(12.9898,78.233,37.719))) * 43758.5453); }
float vnoise(vec3 p){ vec3 i=floor(p), f=fract(p); f=f*f*(3.0-2.0*f);
  return mix(mix(mix(hash(i),hash(i+vec3(1,0,0)),f.x), mix(hash(i+vec3(0,1,0)),hash(i+vec3(1,1,0)),f.x), f.y),
             mix(mix(hash(i+vec3(0,0,1)),hash(i+vec3(1,0,1)),f.x), mix(hash(i+vec3(0,1,1)),hash(i+vec3(1,1,1)),f.x), f.y), f.z); }`;
const FIRE_VS = /* glsl */ `
uniform float uT, uFlick, uSeed; varying float vH; varying float vRim;
${NOISE}
void main(){
  vec3 p = position;
  float h = clamp((p.y + 1.0) * 0.5, 0.0, 1.0), upv = max(p.y, 0.0), taper = 1.0 - pow(upv, 1.3) * 0.9;
  vec3 q = vec3(p.x * taper, p.y < 0.0 ? p.y * 0.55 : p.y * 1.6, p.z * taper);
  q.x += (sin(uT * 5.3 + h * 4.0 + uSeed) * 0.12 + sin(uT * 9.1 + h * 7.0 + uSeed * 1.7) * 0.06) * uFlick * h * h;
  q.z += cos(uT * 4.1 + h * 5.0 + uSeed) * 0.05 * uFlick * h * h;
  float tg = (vnoise(vec3(p.x * 2.4 + uSeed, p.y * 2.0 - uT * 2.6, p.z * 2.4)) - 0.5) * 0.5 * h * uFlick;
  q.xz *= 1.0 + tg; q.y += max(tg, 0.0) * h * 0.5;
  vH = h;
  vec4 mv = modelViewMatrix * vec4(q, 1.0);
  vRim = 1.0 - abs(dot(normalize(normalMatrix * normal), normalize(-mv.xyz)));
  gl_Position = projectionMatrix * mv;
}`;
const FIRE_FS = /* glsl */ `
uniform vec3 uCore, uMid, uEdge; uniform float uDim; varying float vH; varying float vRim;
void main(){
  float k = clamp(vRim * 0.9 + vH * 0.6, 0.0, 1.0);
  vec3 col = mix(uCore, uMid, smoothstep(0.15, 0.55, k));
  col = mix(col, uEdge, smoothstep(0.55, 0.95, k));
  gl_FragColor = vec4(col * uDim, 1.0 - smoothstep(0.78, 1.0, vRim) * 0.6);
  #include <colorspace_fragment>
}`;

// ------------------------------------------------------------ il kit: stesse forme per tutti i personaggi, materiali «fiamma viva»
export function creaKitViva(T) {
  const fuochi = [];
  const fireGeo = new THREE.SphereGeometry(1, 36, 28);
  const cache = new Map();
  const cached = (k, make) => { if (!cache.has(k)) cache.set(k, make()); return cache.get(k); };
  return {
    sphere(rx, ry, rz) { const g = new THREE.SphereGeometry(1, 40, 28); g.scale(rx, ry, rz); return g; },
    cone: (r, h) => new THREE.ConeGeometry(r, h, 24, 1),
    mat: (hex) => cached('m' + hex, () => new THREE.MeshStandardMaterial({ color: hex, roughness: 0.55, emissive: '#ff8a2a', emissiveIntensity: 0.08 })),
    eyeMat: () => cached('eye', () => new THREE.MeshPhysicalMaterial({ color: '#241a22', roughness: 0.15, clearcoat: 1 })),
    flat: (hex) => cached('f' + hex, () => (hex === '#ffffff'
      ? new THREE.MeshBasicMaterial({ color: hex })
      : new THREE.MeshStandardMaterial({ color: hex, roughness: 0.4 }))),
    // una piuma di fuoco: base nell'origine del perno, cresce verso +y
    piuma(w, h) {
      const mat = new THREE.ShaderMaterial({
        uniforms: {
          uT: { value: 0 }, uFlick: { value: 1 }, uSeed: { value: fuochi.length * 2.3 }, uDim: { value: 1 },
          uCore: { value: new THREE.Color() }, uMid: { value: new THREE.Color() }, uEdge: { value: new THREE.Color() },
        },
        vertexShader: FIRE_VS, fragmentShader: FIRE_FS, transparent: true, depthWrite: false,
      });
      fuochi.push(mat);
      const mesh = new THREE.Mesh(fireGeo, mat), sy = h / 2.15;
      mesh.scale.set(w / 2, sy, w / 2);
      mesh.position.y = 0.55 * sy;
      mesh.renderOrder = 2;
      mesh.userData.condivisa = true; // la geometria è del kit: chi cambia personaggio non la libera
      const pivot = new THREE.Group();
      pivot.add(mesh);
      return {
        pivot,
        paint(cols) { mat.uniforms.uCore.value.copy(cols[0]); mat.uniforms.uMid.value.copy(cols[1]); mat.uniforms.uEdge.value.copy(cols[2]); },
      };
    },
    // il fuoco si muove da solo: tempo, quanto guizza, quanto è spento
    tick(t, flick, dim) {
      for (const m of fuochi) { m.uniforms.uT.value = t; m.uniforms.uFlick.value = flick; m.uniforms.uDim.value = dim; }
    },
    // alone caldo dietro la cresta
    alone(crest) {
      const s = new THREE.Sprite(new THREE.SpriteMaterial({ map: T.alone, transparent: true, depthWrite: false, opacity: 0.35, color: '#ffb13b' }));
      s.scale.setScalar(1.3); s.position.y = 0.25; s.renderOrder = 1;
      crest.add(s);
      return s;
    },
    luci(scene, renderer) {
      const g = new THREE.Group();
      g.add(new THREE.HemisphereLight('#fff3e0', '#c9a8a0', 1.0));
      const sun = new THREE.DirectionalLight('#fff0dd', 2.0);
      sun.position.set(-3, 6, 6);
      g.add(sun);
      scene.add(g);
      scene.environment = T.ambiente;
      scene.environmentIntensity = 0.25;
      renderer.toneMapping = THREE.NeutralToneMapping;
      return g;
    },
    // un personaggio vecchio lascia qui i suoi fuochi: si tolgono dalla lista quando si cambia
    dimentica(mats) { for (const m of mats) { const i = fuochi.indexOf(m); if (i >= 0) fuochi.splice(i, 1); } },
    get fuochi() { return fuochi; },
    dispose() {
      for (const m of cache.values()) m.dispose();
      for (const m of fuochi) m.dispose();
      fireGeo.dispose();
    },
  };
}
