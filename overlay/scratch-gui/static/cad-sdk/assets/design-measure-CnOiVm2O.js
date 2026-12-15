import { c as p } from "./printability-DOpV4xYc.js";
import "./geometry.worker-AVvr9tNI.js";
function h(t) {
  const e = t.positions, c = t.indices;
  let m = 0;
  for (let r = 0; r < c.length; r += 3) {
    const i = c[r] * 3, n = c[r + 1] * 3, a = c[r + 2] * 3, s = e[n] - e[i], o = e[n + 1] - e[i + 1], l = e[n + 2] - e[i + 2], u = e[a] - e[i], f = e[a + 1] - e[i + 1], d = e[a + 2] - e[i + 2];
    m += Math.hypot(o * d - l * f, l * u - s * d, s * f - o * u) / 2;
  }
  return m;
}
function y(t, e, c) {
  const r = t.filter((n) => !n.reference && !n.hole).map((n) => ({ id: n.id, name: n.name, volumeMm3: n.volume, areaMm2: h(n), boundsMm: { min: [...n.bounds.min], max: [...n.bounds.max] } }));
  let i;
  if (e.interference) {
    const n = c(t, { ...e.interference.clearanceMm !== void 0 ? { clearanceMm: e.interference.clearanceMm } : {} });
    i = { interfering: n.interfering.map(({ a, b: s, volumeMm3: o }) => ({ a, b: s, volumeMm3: o })), closerThanClearance: n.closerThanClearance.map(({ a, b: s, gapMm: o }) => ({ a, b: s, gapMm: o })) };
  }
  return { bodies: r, ...i ? { interference: i } : {}, ...e.printability ? { printability: { issues: [...p(t).issues] } } : {} };
}
export {
  y as measureDesign
};
