// Dessine la mosaïque d'un mot : toujours la même pour un même mot, jamais la même pour deux mots.
import { empreinte } from "../../regles/rarete.js";

function hasardDe(mot) {
  let a = empreinte(mot);
  return () => {
    a = (a + 0x6d2b79f5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

// Garde la partie du polygone la plus proche de `a` que de `b`.
function couper(polygone, a, b) {
  const mx = (a[0] + b[0]) / 2, my = (a[1] + b[1]) / 2;
  const nx = b[0] - a[0], ny = b[1] - a[1];
  const cote = (p) => (p[0] - mx) * nx + (p[1] - my) * ny;
  const garde = [];
  for (let i = 0; i < polygone.length; i++) {
    const p = polygone[i], q = polygone[(i + 1) % polygone.length];
    const cp = cote(p), cq = cote(q);
    if (cp <= 0) garde.push(p);
    if ((cp < 0 && cq > 0) || (cp > 0 && cq < 0)) {
      const t = cp / (cp - cq);
      garde.push([p[0] + (q[0] - p[0]) * t, p[1] + (q[1] - p[1]) * t]);
    }
  }
  return garde;
}

const memoire = new Map();

// Rend une liste d'éclats { d, ton } dans un carré de 100 sur 100. `ton` va de 0 à 3.
export function mosaique(mot) {
  if (memoire.has(mot)) return memoire.get(mot);
  const hasard = hasardDe(mot);
  const points = [];
  for (let essai = 0; essai < 900 && points.length < 62; essai++) {
    const p = [hasard() * 100, hasard() * 100];
    if (points.every((q) => Math.hypot(p[0] - q[0], p[1] - q[1]) > 10.5)) points.push(p);
  }
  const eclats = points.map((p) => {
    let polygone = [[-2, -2], [102, -2], [102, 102], [-2, 102]];
    for (const q of points) if (q !== p) polygone = couper(polygone, p, q);
    const cx = polygone.reduce((s, v) => s + v[0], 0) / polygone.length;
    const cy = polygone.reduce((s, v) => s + v[1], 0) / polygone.length;
    const d = polygone.map(([x, y]) => {
      const r = Math.max(0, 1 - 0.95 / Math.hypot(x - cx, y - cy));
      return `${(cx + (x - cx) * r).toFixed(1)} ${(cy + (y - cy) * r).toFixed(1)}`;
    });
    const t = hasard();
    return { d: `M${d.join("L")}Z`, ton: t < 0.44 ? 0 : t < 0.7 ? 1 : t < 0.88 ? 2 : 3 };
  });
  memoire.set(mot, eclats);
  return eclats;
}
