// L'icona di Kobi: un uovo con le macchie arancio e una fiammella in cima, disegnato pixel per pixel (niente file).
// pixelUovo(n) → { rgba, bgra }: rgba con alfa normale (per i PNG), bgra con alfa premoltiplicato (per Electron).
function pixelUovo(n) {
  const rgba = Buffer.alloc(n * n * 4), bgra = Buffer.alloc(n * n * 4);
  const cx = n / 2, cy = n * 0.6, R = n * 0.31, H = n * 0.36;
  const macchie = [[-0.4, -0.1, 0.16], [0.35, 0.2, 0.18], [0.0, 0.55, 0.14], [-0.1, -0.55, 0.12]];
  // colore del punto (px, py), oppure null se è trasparente
  const colore = (px, py) => {
    const v = (py - cy) / H;
    if (Math.abs(v) <= 1) {
      const r = Math.sqrt(1 - v * v) * (1 + 0.12 * v) * R; // più largo in basso, come un uovo
      const u = (px - cx) / R;
      if (Math.abs(px - cx) <= r) {
        if (macchie.some(([mx, my, mr]) => (u - mx) ** 2 + (v - my) ** 2 < mr * mr)) return [255, 160, 40];
        const luce = 0.86 + 0.14 * (-u - v) * 0.5;
        return [Math.min(255, 255 * luce), Math.min(255, 240 * luce), Math.min(255, 215 * luce)];
      }
    }
    const t = (cy - H - py) / (n * 0.22); // fiammella sopra la punta: t va da 0 (base) a 1 (cima)
    const w = n * 0.09 * Math.sin(Math.PI * Math.min(1, Math.max(0, t + 0.15)) ** 0.8) * (1 - t * 0.6);
    if (t > -0.1 && t < 1 && Math.abs(px - cx - t * n * 0.03) < w) return t < 0.45 ? [255, 120, 30] : [255, 195, 70];
    return null;
  };
  for (let y = 0; y < n; y++) {
    for (let x = 0; x < n; x++) {
      let a = 0, r = 0, g = 0, b = 0;
      for (let s = 0; s < 4; s++) { // 4 campioni per pixel: bordi morbidi
        const c = colore(x + (s % 2 ? 0.75 : 0.25), y + (s < 2 ? 0.25 : 0.75));
        if (c) { a++; r += c[0]; g += c[1]; b += c[2]; }
      }
      if (!a) continue;
      const i = (y * n + x) * 4;
      rgba[i] = Math.round(r / a); rgba[i + 1] = Math.round(g / a); rgba[i + 2] = Math.round(b / a); rgba[i + 3] = Math.round((a / 4) * 255);
      bgra[i] = Math.round(b / 4); bgra[i + 1] = Math.round(g / 4); bgra[i + 2] = Math.round(r / 4); bgra[i + 3] = rgba[i + 3];
    }
  }
  return { rgba, bgra };
}

module.exports = { pixelUovo };
