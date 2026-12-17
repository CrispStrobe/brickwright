import { c as C } from "./printability-BKNLerdY.js";
import "./geometry.worker-DBYYHA_w.js";
function T(t) {
  const e = t.positions, i = t.indices;
  let M = 0;
  for (let x = 0; x < i.length; x += 3) {
    const c = i[x] * 3, u = i[x + 1] * 3, g = i[x + 2] * 3, n = e[u] - e[c], l = e[u + 1] - e[c + 1], m = e[u + 2] - e[c + 2], r = e[g] - e[c], p = e[g + 1] - e[c + 1], o = e[g + 2] - e[c + 2];
    M += Math.hypot(l * o - m * p, m * r - n * o, n * p - l * r) / 2;
  }
  return M;
}
const z = 1e-3;
function A(t, e, i, M, x, c) {
  const u = (o) => i === "xy" ? o < 2 : ["x", "y", "z"].indexOf(i) === o, g = c?.(e, { min: t.bounds.min.map((o, f) => o - (u(f) ? M : 0) - 0.01), max: t.bounds.max.map((o, f) => o + (u(f) ? M : 0) + 0.01) }) ?? (c ? void 0 : e);
  if (!g)
    return { overlapMm3: 0, gapMm: null };
  const n = (o) => {
    const f = o.every((s) => s === 0) ? t : { ...t, positions: Float32Array.from(t.positions, (s, a) => s + o[a % 3]), bounds: { min: t.bounds.min.map((s, a) => s + o[a]), max: t.bounds.max.map((s, a) => s + o[a]) } };
    return x([f, g], { minVolumeMm3: z }).interfering.reduce((s, a) => s + a.volumeMm3, 0);
  }, l = n([0, 0, 0]);
  if (l > 0)
    return { overlapMm3: l, gapMm: 0 };
  const m = i === "xy" ? [0, 1] : [["x", "y", "z"].indexOf(i)];
  let r = null, p;
  for (const o of m)
    for (const f of [1, -1]) {
      const s = (d) => {
        const v = [0, 0, 0];
        return v[o] = f * d, v;
      };
      if (!(n(s(M)) > 0))
        continue;
      let a = 0, y = M;
      for (let d = 0; d < 8; d++) {
        const v = (a + y) / 2;
        n(s(v)) > 0 ? y = v : a = v;
      }
      const h = Math.floor(a * 1e3) / 1e3;
      (r === null || h < r) && (r = h, p = `${f > 0 ? "+" : "-"}${"XYZ"[o]}`);
    }
  return { overlapMm3: 0, gapMm: r, ...p ? { towards: p } : {} };
}
function B(t, e, i, M) {
  const c = t.filter((n) => !n.reference && !n.hole).map((n) => ({ id: n.id, name: n.name, volumeMm3: n.volume, areaMm2: T(n), boundsMm: { min: [...n.bounds.min], max: [...n.bounds.max] } }));
  let u;
  if (e.interference) {
    const n = i(t, { ...e.interference.clearanceMm !== void 0 ? { clearanceMm: e.interference.clearanceMm } : {} });
    u = { interfering: n.interfering.map(({ a: l, b: m, volumeMm3: r }) => ({ a: l, b: m, volumeMm3: r })), closerThanClearance: n.closerThanClearance.map(({ a: l, b: m, gapMm: r }) => ({ a: l, b: m, gapMm: r })) };
  }
  const g = e.gaps?.flatMap(({ a: n, b: l, searchMm: m, direction: r }) => {
    const p = t.find((d) => d.id === n), o = t.find((d) => d.id === l);
    if (!p || !o || !p.indices.length || !o.indices.length)
      return [];
    const f = { ...p, reference: !1, hole: !1 }, s = { ...o, reference: !1, hole: !1 };
    if (r)
      return [{ a: n, b: l, searchMm: m, direction: r, ...A(f, s, r, m, i, M) }];
    const a = i([f, s], { clearanceMm: m }), y = a.interfering.reduce((d, v) => d + v.volumeMm3, 0), h = a.closerThanClearance[0];
    return [{ a: n, b: l, searchMm: m, overlapMm3: y, gapMm: y > 0 ? 0 : h ? h.gapMm < 1e-6 ? 0 : h.gapMm : null }];
  });
  return { bodies: c, ...u ? { interference: u } : {}, ...g ? { gaps: g } : {}, ...e.printability ? { printability: { issues: [...C(t).issues] } } : {} };
}
export {
  B as measureDesign
};
