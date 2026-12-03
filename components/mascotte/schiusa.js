// Kobi · la schiusa e le scintille.
// L'uovo (l'icona del programma) cade, rimbalza, trema tre volte mentre una crepa di fuoco gli gira intorno,
// il guscio salta via ed esce il pulcino: rannicchiato, poi salta fuori e si gonfia fino alla sua misura.
// Ripreso dallo Studio Fenice; qui l'uovo è un oggetto a sé che il motore posa accanto alla «casa» di Kobi.
import * as THREE from 'three';

const { clamp } = THREE.MathUtils;
const rand = (a, b) => a + Math.random() * (b - a);

// tempi della schiusa in secondi: atterraggio, scoppio, il pulcino spunta, salta fuori, fine
export const SCHIUSA = { land: 0.7, pop: 2.35, up: 2.95, hop: 3.55, fine: 6.6 };
export const UOVO_DX = -1.15; // l'uovo cade un po' a sinistra di dove poi si siede il pulcino

const EGG_H = 0.87, EGG_R = 0.7, EK = EGG_H / 0.62;
const eggR = (y) => { const s = clamp(y / EGG_H, -1, 1); return Math.sqrt(1 - s * s) * (1 - 0.14 * s) * EGG_R; };
const zigE = (th) => { const f = (th / (Math.PI * 2)) * 7 + 0.25, s = f - Math.floor(f); return (s < 0.5 ? s : 1 - s) * 4 - 1; };
const crackY = (th) => (0.12 + 0.07 * zigE(th)) * EK;
export const easeBack = (k) => 1 + 2.70158 * (k - 1) ** 3 + 1.70158 * (k - 1) ** 2;
const PULSES = [[0.95, 1.25, 0.08], [1.45, 1.75, 0.13], [1.9, 2.2, 0.2]];
const crackProgress = (h) => {
  let cp = 0;
  PULSES.forEach(([a, b], i) => { if (h > a) cp = Math.max(cp, Math.min(1, (i + Math.min(1, (h - a) / (b - a))) / 3)); });
  return cp;
};

// guscio: profilo a uovo fatto ruotare (LatheGeometry), poi diviso in due lungo la crepa a zig-zag
function eggGeometry(seg) {
  const pts = [];
  for (let i = 0; i <= 40; i++) {
    const y = Math.sin(-Math.PI / 2 + (i / 40) * Math.PI) * EGG_H;
    pts.push(new THREE.Vector2(Math.max(1e-4, eggR(y)), y));
  }
  const g = new THREE.LatheGeometry(pts, seg).toNonIndexed();
  const P = g.attributes.position, N = g.attributes.normal, U = g.attributes.uv;
  const out = [[[], [], []], [[], [], []]];
  for (let i = 0; i < P.count; i += 3) {
    const cx = (P.getX(i) + P.getX(i + 1) + P.getX(i + 2)) / 3;
    const cy = (P.getY(i) + P.getY(i + 1) + P.getY(i + 2)) / 3;
    const cz = (P.getZ(i) + P.getZ(i + 1) + P.getZ(i + 2)) / 3;
    const o = out[cy > crackY(Math.atan2(cz, cx)) ? 1 : 0];
    for (let k = i; k < i + 3; k++) {
      o[0].push(P.getX(k), P.getY(k), P.getZ(k));
      o[1].push(N.getX(k), N.getY(k), N.getZ(k));
      o[2].push(U.getX(k), U.getY(k));
    }
  }
  g.dispose();
  return out.map(([p, n, u]) => {
    const b = new THREE.BufferGeometry();
    b.setAttribute('position', new THREE.Float32BufferAttribute(p, 3));
    b.setAttribute('normal', new THREE.Float32BufferAttribute(n, 3));
    b.setAttribute('uv', new THREE.Float32BufferAttribute(u, 2));
    return b;
  });
}

// dove sta il pulcino durante la schiusa, rispetto al punto di arrivo (in unità): visibile, x, y, scala
export function pulcinoInSchiusa(h) {
  const H = SCHIUSA;
  if (h < H.pop) return { visibile: false, x: UOVO_DX, y: 0, s: 0.5 };
  if (h < H.up) { const k = easeBack((h - H.pop) / (H.up - H.pop)); return { visibile: true, x: UOVO_DX, y: 0.05 + 0.4 * k, s: 0.5 + 0.25 * k }; }
  if (h < H.hop) { const k = (h - H.up) / (H.hop - H.up); return { visibile: true, x: UOVO_DX * (1 - k), y: 0.45 * (1 - k) + Math.sin(k * Math.PI) * 0.7, s: 0.75 }; }
  if (h < H.hop + 0.55) return { visibile: true, x: 0, y: 0, s: 0.75 + 0.25 * easeBack((h - H.hop) / 0.55) };
  return { visibile: true, x: 0, y: 0, s: 1 };
}

export function creaUovo(K, TX, colore = '#ffb13b') {
  const group = new THREE.Group(); // la base dell'uovo, a terra
  const shellMat = new THREE.MeshStandardMaterial({ color: '#fff3df', roughness: 0.55, emissive: '#ff8a2a', emissiveIntensity: 0.05, side: THREE.DoubleSide });
  const spotMat = new THREE.MeshStandardMaterial({ color: colore, roughness: 0.5 });
  const eggG = new THREE.Group();
  group.add(eggG);
  const [gBot, gTop] = eggGeometry(48);
  const bottom = new THREE.Mesh(gBot, shellMat);
  eggG.add(bottom);
  const topG = new THREE.Group();
  eggG.add(topG);
  const topM = new THREE.Mesh(gTop, shellMat);
  topM.position.y = -0.35 * EK;
  topG.add(topM);
  // macchie: anticipano il fuoco
  [[0.4, -0.35, 0.07], [1.6, -0.05, 0.09], [2.3, 0.3, 0.06], [1.1, 0.38, 0.07], [0.2, 0.24, 0.05], [2.9, -0.25, 0.08], [1.4, -0.42, 0.06]]
    .forEach(([th, y0, r0]) => {
      const y = y0 * EK, r = r0 * EK, m = new THREE.Mesh(K.sphere(r, r, r * 0.35), spotMat), rr = eggR(y);
      m.position.set(Math.cos(th) * rr, y, Math.sin(th) * rr);
      m.lookAt(m.position.clone().multiplyScalar(2));
      (y > crackY(th) ? topM : bottom).add(m);
    });
  // crepa luminosa: un tubo sottile lungo il taglio, che si «disegna» man mano
  const cpts = [];
  for (let i = 0; i < 140; i++) {
    const th = Math.PI / 2 + (i / 140) * Math.PI * 2, y = crackY(th), r = eggR(y) + 0.006;
    cpts.push(new THREE.Vector3(Math.cos(th) * r, y, Math.sin(th) * r));
  }
  const crackGeo = new THREE.TubeGeometry(new THREE.CatmullRomCurve3(cpts, true), 280, 0.024, 5, true);
  const crack = new THREE.Mesh(crackGeo, new THREE.MeshBasicMaterial({ color: colore, toneMapped: false }));
  eggG.add(crack);
  const flash = new THREE.Sprite(new THREE.SpriteMaterial({ map: TX.alone, transparent: true, depthWrite: false, color: colore, opacity: 0 }));
  flash.position.y = 0.2;
  flash.renderOrder = 15;
  eggG.add(flash);
  const ombra = new THREE.Mesh(new THREE.PlaneGeometry(1, 1), new THREE.MeshBasicMaterial({ map: TX.ombra, transparent: true, depthWrite: false, opacity: 0.26 }));
  ombra.position.set(0, -0.02, -3);
  ombra.renderOrder = -1;
  group.add(ombra);

  let cap = null, scoppiato = false;
  topG.position.set(0, 0.35 * EK, 0);
  return {
    group,
    // h = secondi dalla partenza; restituisce true nel fotogramma dello scoppio (per le scintille)
    update(h, dt) {
      const H = SCHIUSA;
      const ey = h < H.land ? Math.max(0, 3.2 - 6.53 * h * h) : 0; // cade dall'alto
      eggG.position.set(0, EGG_H + ey, 0);
      const land = h > H.land && h < H.land + 0.25 ? Math.sin(((h - H.land) / 0.25) * Math.PI) : 0;
      const tense = h > 2.2 && h < H.pop ? Math.sin(((h - 2.2) / (H.pop - 2.2)) * Math.PI) : 0;
      eggG.scale.set(1 + land * 0.12 + tense * 0.06, 1 - land * 0.15 - tense * 0.1, 1 + land * 0.12 + tense * 0.06);
      let rz = 0;
      PULSES.forEach(([a, b, amp]) => { if (h > a && h < b) rz = Math.sin((h - a) * 28) * amp * Math.sin(((h - a) / (b - a)) * Math.PI); });
      eggG.rotation.set(0, 0.4, rz);
      const cp = crackProgress(h);
      crack.visible = cp > 0 && h < H.pop;
      crackGeo.setDrawRange(0, Math.floor((crackGeo.index.count * cp) / 30) * 30);
      const sh = 1 - Math.min(ey, 3) / 4;
      ombra.scale.set(1.5 * sh, 0.34 * sh, 1);
      ombra.visible = h < 6.4;
      let ora = false;
      if (h >= H.pop) {
        if (!scoppiato) { scoppiato = true; ora = true; cap = { p: new THREE.Vector3(0, 0.35 * EK, 0), v: new THREE.Vector3(-0.5, 3.6, 0.4), w: 6 }; }
        cap.v.y -= 12 * dt;
        cap.p.addScaledVector(cap.v, dt);
        const gy = -EGG_H + 0.3; // il cappello ricade a terra
        if (cap.p.y < gy) { cap.p.y = gy; cap.v.y *= -0.35; cap.v.x *= 0.6; cap.v.z *= 0.6; cap.w *= 0.5; }
        topG.position.copy(cap.p);
        topG.rotation.z += cap.w * dt;
        topG.scale.setScalar(h > 5.2 ? Math.max(0, 1 - (h - 5.2) / 0.6) : 1);
        bottom.scale.setScalar(h > 5.8 ? Math.max(0, 1 - (h - 5.8) / 0.6) : 1);
      }
      const fk = h >= H.pop && h < H.pop + 0.5 ? 1 - (h - H.pop) / 0.5 : 0;
      flash.visible = fk > 0;
      flash.material.opacity = fk * 0.9;
      flash.scale.setScalar(0.7 + (1 - fk) * 3);
      return ora;
    },
    // punto dello scoppio, in coordinate del mondo
    centro: (v) => eggG.localToWorld(v.set(0, 0.3, 0)),
    dispose() {
      group.removeFromParent();
      group.traverse((o) => { if (o.isMesh) o.geometry.dispose(); if (o.isSprite) o.material.dispose(); });
      shellMat.dispose(); spotMat.dispose(); crack.material.dispose(); ombra.material.dispose();
    },
  };
}

// scintille: un unico sistema di particelle per schiusa, evoluzione e file bruciati
export function creaScintille(scene, TX, max = 160) {
  const pos = new Float32Array(max * 3), col = new Float32Array(max * 4), vel = new Float32Array(max * 3), vita = new Float32Array(max), dur = new Float32Array(max);
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.BufferAttribute(pos, 3));
  g.setAttribute('color', new THREE.BufferAttribute(col, 4));
  const punti = new THREE.Points(g, new THREE.PointsMaterial({ size: 0.11, map: TX.alone, transparent: true, depthWrite: false, depthTest: false, vertexColors: true }));
  punti.frustumCulled = false;
  punti.renderOrder = 16;
  scene.add(punti);
  const c = new THREE.Color();
  let vive = 0, prossima = 0;
  return {
    // n scintille da un punto: forza = velocità, su = spinta verso l'alto, colori = elenco di colori tra cui scegliere
    scoppio(p, n, { forza = 2.2, su = 2, colori = ['#ffb13b', '#ff6a1a', '#ffe486'], durata = [0.6, 1.3], spargi = 0 } = {}) {
      for (let k = 0; k < n; k++) {
        const i = prossima; prossima = (prossima + 1) % max;
        const a = Math.random() * Math.PI * 2, u = Math.random();
        pos[i * 3] = p.x + (Math.random() - 0.5) * spargi; pos[i * 3 + 1] = p.y + (Math.random() - 0.5) * spargi * 0.5; pos[i * 3 + 2] = p.z + 4;
        vel[i * 3] = Math.cos(a) * forza * u; vel[i * 3 + 1] = su * (0.6 + Math.random()); vel[i * 3 + 2] = 0;
        vita[i] = dur[i] = rand(durata[0], durata[1]);
        c.set(colori[k % colori.length]);
        col[i * 4] = c.r; col[i * 4 + 1] = c.g; col[i * 4 + 2] = c.b;
      }
      vive = max;
    },
    update(dt) {
      if (!vive) { punti.visible = false; return; }
      punti.visible = true;
      let n = 0;
      for (let i = 0; i < max; i++) {
        if (vita[i] <= 0) { col[i * 4 + 3] = 0; continue; }
        n++;
        vita[i] -= dt;
        vel[i * 3 + 1] -= 4 * dt;
        vel[i * 3] *= Math.pow(0.5, dt);
        pos[i * 3] += vel[i * 3] * dt;
        pos[i * 3 + 1] += vel[i * 3 + 1] * dt;
        col[i * 4 + 3] = clamp((vita[i] / dur[i]) * 1.6, 0, 1);
      }
      if (!n) vive = 0;
      g.attributes.position.needsUpdate = true;
      g.attributes.color.needsUpdate = true;
    },
    get attive() { return vive > 0; },
  };
}
