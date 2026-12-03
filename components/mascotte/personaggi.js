// Kobi · i personaggi. Ognuno espone la stessa interfaccia, così il motore li scambia al volo:
//   { nome, etichetta, root, misure: { altezza, ali }, top(): Vector3, update(c), dispose() }
// altezza = quanto è alto in unità (cresta compresa); ali = a che altezza stanno le ali (per indicare un campo).
// c = { t, dt, P, look, blink, mouth, jumpY, squash, facing, pointDir }: lo prepara il motore a ogni fotogramma.
// Forme e proporzioni vengono dallo Studio Fenice; qui si aggiungono i gesti indica, vola, appeso e avviso.
import * as THREE from 'three';
import { COLORI as C, FUOCO } from './kit-viva.js';

// ------------------------------------------------------------ faccia: occhi lucidi (aperti / felici ∩ / chiusi ∪)
function faccia(K, o) {
  const g = new THREE.Group(), eyes = [], arc = new THREE.TorusGeometry(o.r * 0.7, o.r * 0.17, 8, 20, Math.PI);
  for (const side of [-1, 1]) {
    const e = new THREE.Group();
    e.position.set(side * o.ex, o.ey, o.ez);
    e.rotation.y = side * 0.38;
    g.add(e);
    const open = new THREE.Group();
    e.add(open);
    open.add(new THREE.Mesh(K.sphere(o.r * 0.78, o.r, o.r * 0.45), K.eyeMat()));
    const hl = new THREE.Mesh(K.sphere(o.r * 0.28, o.r * 0.28, o.r * 0.14), K.flat('#ffffff'));
    hl.position.set(-o.r * 0.25, o.r * 0.4, o.r * 0.38);
    open.add(hl);
    const hl2 = new THREE.Mesh(K.sphere(o.r * 0.13, o.r * 0.13, o.r * 0.07), K.flat('#ffffff'));
    hl2.position.set(o.r * 0.25, -o.r * 0.38, o.r * 0.4);
    open.add(hl2);
    const happy = new THREE.Mesh(arc, K.flat(o.ink));
    happy.position.set(0, -o.r * 0.2, o.r * 0.3);
    const shut = new THREE.Mesh(arc, K.flat(o.ink));
    shut.rotation.z = Math.PI;
    shut.position.set(0, o.r * 0.1, o.r * 0.3);
    e.add(happy, shut);
    eyes.push({ open, happy, shut });
  }
  return {
    g,
    update(c) {
      const P = c.P, op = P.open * c.blink, happy = P.happy > 0.5, shut = !happy && op < 0.3;
      for (const E of eyes) {
        E.happy.visible = happy;
        E.shut.visible = shut;
        E.open.visible = !happy && !shut;
        E.open.scale.set(1 + 0.15 * P.wide, Math.min(1.3, Math.max(0.15, op) * (1 + 0.22 * P.wide)), 1);
        E.open.position.set(c.look.x * o.r * 0.18, c.look.y * o.r * 0.15, 0);
      }
    },
  };
}

// becco con mandibola che si apre per parlare
function becco(K, parent, y, z) {
  const beak = new THREE.Mesh(K.cone(0.085, 0.17), K.mat(C.beak));
  beak.rotation.x = Math.PI / 2; beak.scale.set(1, 1, 0.65); beak.position.set(0, y, z);
  parent.add(beak);
  const jaw = new THREE.Group();
  jaw.position.set(0, y - 0.04, z - 0.08);
  parent.add(jaw);
  const low = new THREE.Mesh(K.cone(0.06, 0.11), K.mat(C.beak));
  low.rotation.x = Math.PI / 2; low.scale.set(1, 1, 0.55); low.position.z = 0.07;
  jaw.add(low);
  return jaw;
}

// ------------------------------------------------------------ parte comune: piume di fuoco, ali, coda, colori per umore
function creaBase(K) {
  const plumes = [];
  const cols = Object.fromEntries(Object.entries(FUOCO).map(([k, v]) => [k, v.map((h) => new THREE.Color(h))]));
  let modo = '';
  return {
    plumes,
    addPlume(parent, kind, w, h, pos, rot) {
      const pl = K.piuma(w, h);
      pl.pivot.position.set(...pos);
      pl.pivot.rotation.set(...rot);
      parent.add(pl.pivot);
      plumes.push({ pl, kind, rz: rot[2], i: plumes.length });
    },
    fiamme: () => plumes.map((x) => x.pl.pivot.children[0].material),
    // il colore del fuoco racconta l'umore
    colora(P) {
      const m = P.alert > 0.5 ? 'allerta' : P.warn > 0.5 ? 'avviso' : P.sleep > 0.5 ? 'dorme' : 'norm';
      if (m === modo) return;
      modo = m;
      for (const x of plumes) x.pl.paint(cols[m]);
    },
    // ali, piume e coda; restituisce quanto è alto il fuoco (per mettere gli effetti sopra la cresta)
    anima(c, wings, tail) {
      const { t, P } = c;
      for (const wg of wings) {
        const flap = Math.sin(t * 20) * 0.55 * P.happy + Math.sin(t * 6 + wg.s) * 0.12 * P.talk + Math.sin(t * 1.7) * 0.03 * P.bob;
        let a = 0.08 + 1.05 * P.alert + 0.3 * P.warn + flap - 0.06 * P.sleep;
        if (wg.s === c.pointDir) a += (1.65 + Math.sin(t * 7) * 0.1 - a) * P.point; // l'ala dalla parte del campo lo indica
        a += (0.75 + Math.sin(t * 26 + wg.s * 0.4) * 0.8) * P.fly; // in volo sbattono veloci
        a += (0.9 + Math.sin(t * 5 + wg.s) * 0.25) * P.hang; // appeso al mouse: ali aperte
        a += (0.85 + Math.sin(t * 9 + wg.s) * 0.12) * P.ali; // si stiracchia le ali
        wg.p.rotation.set(0, 0, wg.s * a);
      }
      // «sto pensando»: un'ala al becco (se non sta indicando con quella)
      if (wings[0].s !== c.pointDir) {
        wings[0].p.rotation.x = -1.0 * P.think;
        wings[0].p.rotation.z -= wings[0].s * 0.5 * P.think;
      }
      const fs = 1 + 0.35 * P.happy + 0.45 * P.alert + 0.2 * P.warn - 0.5 * P.sleep + 0.1 * P.wide + 0.4 * P.fiamma;
      const flick = 1 + 1.2 * P.alert + 0.5 * P.warn + 0.3 * P.happy - 0.6 * P.sleep + 0.3 * P.think + 0.6 * P.fly + 0.7 * P.fiamma;
      for (const x of plumes) {
        const amp = (x.kind === 'wing' ? 0.05 : 0.07) * flick;
        x.pl.pivot.rotation.z = x.rz + Math.sin(t * (7 + (x.i % 4)) + x.i * 1.7) * amp + Math.sin(t * 31 + x.i * 5) * 0.12 * P.alert;
        const sy = x.kind === 'wing' ? 1 + 0.2 * P.happy + 0.25 * P.fly : fs;
        x.pl.pivot.scale.set(1 - 0.25 * P.sleep, sy * (1 + Math.sin(t * 11 + x.i) * 0.04 * flick), 1);
      }
      tail.rotation.set(
        -0.55 + 0.15 * P.happy - 0.15 * P.sleep + 0.35 * P.fly,
        Math.sin(t * 2) * 0.12 + Math.sin(t * 12) * 0.22 * P.happy,
        0,
      );
      K.tick(t, flick, 1 - 0.4 * P.sleep);
      return fs;
    },
    // toglie il personaggio: geometrie proprie e fuochi (i materiali del kit sono condivisi e restano)
    dispose(root) {
      const f = this.fiamme();
      K.dimentica(f);
      for (const m of f) m.dispose();
      root.traverse((o) => {
        if (o.isMesh && !o.userData.condivisa) o.geometry.dispose();
        if (o.isSprite) o.material.dispose();
      });
      root.removeFromParent();
    },
  };
}

const respiro = (t, P) => 1 + Math.sin(t * (P.sleep > 0.5 ? 1.3 : 2.2)) * 0.02 * (0.5 + P.sleep);

// ------------------------------------------------------------ FENICE: testa e corpo separati (la mascotte principale)
export function creaFenice(K) {
  const B = creaBase(K);
  const root = new THREE.Group();
  const bodyG = new THREE.Group();
  bodyG.position.y = 0.66;
  root.add(bodyG);
  bodyG.add(new THREE.Mesh(K.sphere(0.58, 0.62, 0.54), K.mat(C.body)));
  const belly = new THREE.Mesh(K.sphere(0.4, 0.42, 0.2), K.mat(C.belly));
  belly.position.set(0, -0.1, 0.37);
  bodyG.add(belly);
  for (const s of [-1, 1]) {
    const f = new THREE.Mesh(K.sphere(0.13, 0.055, 0.17), K.mat(C.feet));
    f.position.set(s * 0.2, -0.6, 0.16);
    bodyG.add(f);
  }
  // ali: perno alla spalla, punte di fuoco
  const wings = [];
  for (const s of [-1, 1]) {
    const p = new THREE.Group();
    p.position.set(s * 0.5, 0.08, -0.02);
    bodyG.add(p);
    const wing = new THREE.Mesh(K.sphere(0.12, 0.32, 0.27), K.mat(C.wing));
    wing.position.set(s * 0.06, -0.2, 0);
    wing.rotation.z = s * 0.18;
    p.add(wing);
    for (let i = 0; i < 3; i++) B.addPlume(p, 'wing', 0.12, 0.36 - i * 0.06, [s * 0.1, -0.44 + i * 0.05, -0.02 - i * 0.09], [0.3 + i * 0.3, 0, s * (2.35 - i * 0.15)]);
    wings.push({ p, s });
  }
  // coda: ventaglio di piume-fiamma sull'alto della schiena
  const tail = new THREE.Group();
  tail.position.set(0, 0.22, -0.36);
  bodyG.add(tail);
  [[0.3, 1.1, 0], [0.26, 0.95, 0.62], [0.26, 0.95, -0.62], [0.2, 0.72, 1.15], [0.2, 0.72, -1.15]]
    .forEach(([w, h, rz], i) => B.addPlume(tail, 'tail', w, h, [0, 0, -i * 0.015], [0, 0, rz]));
  // testa
  const neck = new THREE.Group();
  neck.position.y = 0.46;
  bodyG.add(neck);
  const head = new THREE.Group();
  head.rotation.order = 'YXZ';
  neck.add(head);
  const SK = 0.4;
  const skull = new THREE.Mesh(K.sphere(0.54, 0.5, 0.52), K.mat(C.body));
  skull.position.y = SK;
  head.add(skull);
  const face = faccia(K, { ex: 0.2, ey: SK + 0.02, ez: 0.47, r: 0.1, ink: C.ink });
  head.add(face.g);
  const jaw = becco(K, head, SK - 0.08, 0.55);
  for (const s of [-1, 1]) {
    const ch = new THREE.Mesh(K.sphere(0.08, 0.05, 0.03), K.flat(C.cheek));
    ch.position.set(s * 0.33, SK - 0.07, 0.38);
    ch.rotation.y = s * 0.7;
    head.add(ch);
  }
  // cresta di fuoco
  const crest = new THREE.Group();
  crest.position.set(0, SK + 0.42, -0.02);
  head.add(crest);
  [[0.24, 0.74, 0, 0], [0.17, 0.52, -0.12, 0.45], [0.17, 0.52, 0.12, -0.45]]
    .forEach(([w, h, x, rz]) => B.addPlume(crest, 'crest', w, h, [x, -0.04, 0], [0, 0, rz]));
  B.addPlume(crest, 'crest', 0.15, 0.42, [0, -0.06, -0.12], [-0.7, 0, 0]); // piuma all'indietro: sagoma di profilo
  K.alone(crest);
  const luce = new THREE.PointLight('#ff8a2a', 3, 4);
  luce.position.set(0, 2.4, 0.3);
  root.add(luce);

  const top = new THREE.Vector3();
  return {
    nome: 'fenice', etichetta: 'Fenice', root,
    misure: { altezza: 2.75, ali: 0.74 },
    top: () => top,
    update(c) {
      const { t, P, look } = c;
      B.colora(P);
      root.rotation.y = c.facing;
      root.position.y = c.jumpY * 1.3;
      const sq = c.squash, puff = 1 + 0.08 * P.alert, wide = 1 + (1 - sq) * 0.6;
      bodyG.scale.set(puff * wide, puff * sq * respiro(t, P), puff * wide);
      bodyG.rotation.x = 0.14 * P.lean + 0.12 * P.sleep + 0.15 * P.fly;
      bodyG.position.x = Math.sin(t * 40) * 0.02 * P.alert;
      const w = (1 - P.sleep) * (1 - 0.75 * P.think);
      head.rotation.y = look.x * 0.55 * w + 0.3 * P.think;
      head.rotation.x = -look.y * 0.3 * w + 0.5 * P.sleep - 0.18 * P.think + c.mouth * 0.06 * P.talk;
      head.rotation.z = 0.2 * P.think + 0.1 * P.lean + Math.sin(t * 7) * 0.1 * P.happy;
      neck.position.y = 0.46 - 0.07 * P.sleep;
      face.update(c);
      jaw.rotation.x = 0.12 + c.mouth * 0.65;
      const fs = B.anima(c, wings, tail);
      crest.rotation.z = Math.sin(t * 3) * 0.08 * P.think;
      crest.localToWorld(top.set(0, 0.75 * fs, 0));
    },
    dispose: () => B.dispose(root),
  };
}

// ------------------------------------------------------------ PULCINO: un solo corpo tondo con la faccia, cresta in cima, coda di fuoco dietro
export function creaPulcino(K) {
  const B = creaBase(K);
  const root = new THREE.Group();
  const bodyG = new THREE.Group();
  bodyG.position.y = 0.74;
  root.add(bodyG);
  bodyG.add(new THREE.Mesh(K.sphere(0.66, 0.7, 0.62), K.mat(C.body)));
  const belly = new THREE.Mesh(K.sphere(0.44, 0.42, 0.22), K.mat(C.belly));
  belly.position.set(0, -0.2, 0.42);
  bodyG.add(belly);
  for (const s of [-1, 1]) {
    const f = new THREE.Mesh(K.sphere(0.14, 0.06, 0.18), K.mat(C.feet));
    f.position.set(s * 0.22, -0.68, 0.18);
    bodyG.add(f);
  }
  const wings = [];
  for (const s of [-1, 1]) {
    const p = new THREE.Group();
    p.position.set(s * 0.6, 0, -0.02);
    bodyG.add(p);
    const wing = new THREE.Mesh(K.sphere(0.11, 0.28, 0.24), K.mat(C.wing));
    wing.position.set(s * 0.05, -0.18, 0);
    wing.rotation.z = s * 0.18;
    p.add(wing);
    for (let i = 0; i < 2; i++) B.addPlume(p, 'wing', 0.11, 0.3 - i * 0.06, [s * 0.09, -0.38 + i * 0.05, -0.03 - i * 0.09], [0.3 + i * 0.3, 0, s * (2.35 - i * 0.15)]);
    wings.push({ p, s });
  }
  const tail = new THREE.Group();
  tail.position.set(0, 0.1, -0.5);
  bodyG.add(tail);
  [[0.26, 0.85, 0], [0.22, 0.68, 0.6], [0.22, 0.68, -0.6], [0.17, 0.5, 1.1], [0.17, 0.5, -1.1]]
    .forEach(([w, h, rz], i) => B.addPlume(tail, 'tail', w, h, [0, 0, -i * 0.015], [0, 0, rz]));
  // la faccia è un gruppo centrato nel corpo: ruotandolo, occhi e becco scorrono sulla superficie per guardare
  const faceG = new THREE.Group();
  faceG.rotation.order = 'YXZ';
  bodyG.add(faceG);
  const face = faccia(K, { ex: 0.2, ey: 0.18, ez: 0.56, r: 0.105, ink: C.ink });
  faceG.add(face.g);
  const jaw = becco(K, faceG, 0.06, 0.66);
  for (const s of [-1, 1]) {
    const ch = new THREE.Mesh(K.sphere(0.085, 0.05, 0.03), K.flat(C.cheek));
    ch.position.set(s * 0.36, 0.08, 0.5);
    ch.rotation.y = s * 0.65;
    faceG.add(ch);
  }
  const crest = new THREE.Group();
  crest.position.set(0, 0.66, 0);
  bodyG.add(crest);
  [[0.22, 0.66, 0, 0], [0.16, 0.46, -0.12, 0.45], [0.16, 0.46, 0.12, -0.45]]
    .forEach(([w, h, x, rz]) => B.addPlume(crest, 'crest', w, h, [x, -0.04, 0], [0, 0, rz]));
  B.addPlume(crest, 'crest', 0.14, 0.38, [0, -0.06, -0.12], [-0.7, 0, 0]);
  K.alone(crest);
  const luce = new THREE.PointLight('#ff8a2a', 3, 4);
  luce.position.set(0, 2.1, 0.3);
  root.add(luce);

  const top = new THREE.Vector3();
  return {
    nome: 'pulcino', etichetta: 'Pulcino', root,
    misure: { altezza: 2.3, ali: 0.74 },
    top: () => top,
    update(c) {
      const { t, P, look } = c;
      B.colora(P);
      root.rotation.y = c.facing;
      root.position.y = c.jumpY * 1.3;
      const sq = c.squash, puff = 1 + 0.08 * P.alert, wide = 1 + (1 - sq) * 0.6;
      bodyG.scale.set(puff * wide, puff * sq * respiro(t, P), puff * wide);
      bodyG.rotation.x = 0.1 * P.lean + 0.08 * P.sleep + 0.12 * P.fly;
      bodyG.rotation.z = 0.12 * P.think + Math.sin(t * 7) * 0.08 * P.happy;
      bodyG.position.x = Math.sin(t * 40) * 0.02 * P.alert;
      const w = (1 - P.sleep) * (1 - 0.75 * P.think);
      faceG.rotation.y = look.x * 0.4 * w + 0.2 * P.think;
      faceG.rotation.x = -look.y * 0.2 * w + 0.22 * P.sleep - 0.1 * P.think + c.mouth * 0.04 * P.talk;
      face.update(c);
      jaw.rotation.x = 0.12 + c.mouth * 0.65;
      const fs = B.anima(c, wings, tail);
      crest.rotation.z = Math.sin(t * 3) * 0.08 * P.think - faceG.rotation.y * 0.25;
      crest.localToWorld(top.set(0, 0.75 * fs, 0));
    },
    dispose: () => B.dispose(root),
  };
}

// elenco dei personaggi tra cui l'utente può scegliere; il primo è quello di partenza.
// La storia: l'uovo si schiude, esce il pulcino, con il tempo diventa fenice. Gatto e cane si aggiungono qui.
export const PERSONAGGI = { pulcino: creaPulcino, fenice: creaFenice };
