import { p as H, a as K, M as j, t as L, j as _, s as q, b as u, m as T, c as z } from "./geometry.worker-BfOf9C_-.js";
function C(p, d) {
  const x = new Float32Array(p.positions.length), f = [1 / 0, 1 / 0, 1 / 0], b = [-1 / 0, -1 / 0, -1 / 0];
  for (let o = 0; o < x.length; o += 3) {
    const g = z(d, [p.positions[o], p.positions[o + 1], p.positions[o + 2]]);
    for (let s = 0; s < 3; s++)
      x[o + s] = g[s], g[s] < f[s] && (f[s] = g[s]), g[s] > b[s] && (b[s] = g[s]);
  }
  return { ...p, positions: x, bounds: { min: f, max: b } };
}
function J(p, d, x, f, b) {
  const o = H(d, f.joint, f.range), g = new Set(K(d)), s = x.bodies.filter((e) => g.has(e.id) && !e.reference && !e.hole && e.indices.length);
  if (s.length > j.maxBodies)
    throw new Error(L`The mechanism check is limited to ${j.maxBodies} bodies`);
  const y = _(d), M = new Map(s.map((e) => [e.id, e.name])), h = /* @__PURE__ */ new Set([...o.moving, ...o.coupled.flatMap((e) => e.moving)]), c = q(o.range, f.steps ?? j.defaultSteps), l = /* @__PURE__ */ new Map(), I = /* @__PURE__ */ new Map();
  let k = 0;
  for (let e = 0; e < s.length; e++)
    for (let r = e + 1; r < s.length; r++)
      y.has(u(s[e].id, s[r].id)) && k++;
  const R = (e, r, m, i) => {
    for (const t of m.interfering) {
      const n = u(t.a, t.b);
      if (y.has(n) || i && !h.has(t.a) && !h.has(t.b))
        continue;
      const a = l.get(n);
      a ? (a.firstAt = Math.min(a.firstAt, e), a.lastAt = Math.max(a.lastAt, e), a.poses++, a.maxVolumeMm3 = Math.max(a.maxVolumeMm3, t.volumeMm3), a.atRest || (a.atRest = r)) : l.set(n, { a: t.a, b: t.b, aName: M.get(t.a) ?? t.a, bName: M.get(t.b) ?? t.b, firstAt: e, lastAt: e, poses: 1, maxVolumeMm3: t.volumeMm3, atRest: r });
    }
    for (const t of m.closerThanClearance) {
      const n = u(t.a, t.b);
      if (y.has(n) || l.has(n) || i && !h.has(t.a) && !h.has(t.b))
        continue;
      const a = I.get(n);
      (!a || t.gapMm < a.gapMm) && I.set(n, { a: t.a, b: t.b, aName: M.get(t.a) ?? t.a, bName: M.get(t.b) ?? t.b, at: e, gapMm: t.gapMm });
    }
  }, v = { minVolumeMm3: f.minVolumeMm3 ?? 1e-3, ...f.clearanceMm ? { clearanceMm: f.clearanceMm } : {} };
  R(0, !0, p(s, v), !1);
  const A = [], B = new Map(s.map((e) => [e.id, e]));
  for (const e of c) {
    if (b?.throwIfAborted(), Math.abs(e) < 1e-12) {
      const t = /* @__PURE__ */ new Set();
      for (const n of l.values())
        n.atRest && (h.has(n.a) || h.has(n.b)) && t.add(u(n.a, n.b));
      A.push(t);
      continue;
    }
    const r = T(d, o, e), m = s.map((t) => {
      const n = r.get(t.id);
      return n ? C(t, n) : t;
    }), i = p(m, v);
    R(e, !1, i, !0), A.push(new Set(i.interfering.map((t) => u(t.a, t.b)).filter((t) => !y.has(t) && l.has(t) && (h.has(l.get(t).a) || h.has(l.get(t).b)))));
  }
  const w = j.refineRounds;
  let S = 0, V = 0;
  const E = (e, r, m) => {
    S++;
    const i = T(d, o, m), t = [B.get(e), B.get(r)].map((a) => {
      const $ = i.get(a.id);
      return $ ? C(a, $) : a;
    }), n = p(t, { minVolumeMm3: v.minVolumeMm3 }).interfering[0];
    if (n) {
      const a = l.get(u(e, r));
      a && (a.maxVolumeMm3 = Math.max(a.maxVolumeMm3, n.volumeMm3));
    }
    return !!n;
  }, N = (e, r) => {
    let m = c[r], i = c[r + 1];
    const t = A[r].has(u(e.a, e.b));
    if (S + w > j.maxRefinementSamples)
      return t ? m : i;
    for (let n = 0; n < w; n++) {
      b?.throwIfAborted();
      const a = (m + i) / 2;
      E(e.a, e.b, a) === t ? m = a : i = a;
    }
    return V = Math.max(V, i - m), t ? m : i;
  };
  for (const e of l.values()) {
    const r = u(e.a, e.b), m = [];
    let i;
    for (let t = 0; t < c.length; t++) {
      const n = A[t]?.has(r) ?? !1;
      n && i === void 0 && (i = t > 0 ? N(e, t - 1) : c[t]), !n && i !== void 0 && (m.push({ from: i, to: N(e, t - 1) }), i = void 0);
    }
    i !== void 0 && m.push({ from: i, to: c[c.length - 1] }), m.length && (e.stretches = m, e.firstAt = Math.min(m[0].from, e.atRest ? 0 : 1 / 0), e.lastAt = Math.max(m[m.length - 1].to, e.atRest ? 0 : -1 / 0));
  }
  const D = c.length > 1 ? (o.range[1] - o.range[0]) / (c.length - 1) : 0, F = o.unit === "deg" ? o.coupled.map((e) => ({ joint: e.joint.id, name: M.get(e.joint.bodyB) ?? e.joint.bodyB, degreesPerStep: Math.abs(e.ratio * D) })).filter((e) => e.degreesPerStep > j.coarseDegrees) : [], P = [...l.values()];
  for (const e of l.keys())
    I.delete(e);
  return {
    joint: o.joint.id,
    jointName: `${o.joint.kind} ${M.get(o.joint.bodyA) ?? o.joint.bodyA} – ${M.get(o.joint.bodyB) ?? o.joint.bodyB}`,
    unit: o.unit,
    range: o.range,
    samples: c.length,
    moving: o.moving,
    coupled: o.coupled.map((e) => ({ joint: e.joint.id, ratio: e.ratio })),
    collisions: P,
    near: [...I.values()],
    skippedPairs: k,
    clear: !P.length,
    refineRounds: w,
    resolution: V,
    refinementSamples: S,
    coarse: F
  };
}
export {
  J as checkMechanism
};
