import { p as J, f as K, M as j, t as L, j as _, s as q, g as u, m as C, h as z, i as G } from "./geometry.worker-CXu7fbYA.js";
function E(p, d) {
  const x = new Float32Array(p.positions.length), l = [1 / 0, 1 / 0, 1 / 0], b = [-1 / 0, -1 / 0, -1 / 0];
  for (let o = 0; o < x.length; o += 3) {
    const g = G(d, [p.positions[o], p.positions[o + 1], p.positions[o + 2]]);
    for (let a = 0; a < 3; a++)
      x[o + a] = g[a], g[a] < l[a] && (l[a] = g[a]), g[a] > b[a] && (b[a] = g[a]);
  }
  return { ...p, positions: x, bounds: { min: l, max: b } };
}
function Q(p, d, x, l, b) {
  const o = J(d, l.joint, l.range), g = new Set(K(d)), a = x.bodies.filter((e) => g.has(e.id) && !e.reference && !e.hole && e.indices.length);
  if (a.length > j.maxBodies)
    throw new Error(L`The mechanism check is limited to ${j.maxBodies} bodies`);
  const y = _(d), M = new Map(a.map((e) => [e.id, e.name])), h = /* @__PURE__ */ new Set([...o.moving, ...o.coupled.flatMap((e) => e.moving)]), c = q(o.range, l.steps ?? j.defaultSteps), f = /* @__PURE__ */ new Map(), I = /* @__PURE__ */ new Map();
  let k = 0;
  for (let e = 0; e < a.length; e++)
    for (let m = e + 1; m < a.length; m++)
      y.has(u(a[e].id, a[m].id)) && k++;
  const B = (e, m, r, i) => {
    for (const t of r.interfering) {
      const n = u(t.a, t.b);
      if (y.has(n) || i && !h.has(t.a) && !h.has(t.b))
        continue;
      const s = f.get(n);
      s ? (s.firstAt = Math.min(s.firstAt, e), s.lastAt = Math.max(s.lastAt, e), s.poses++, s.maxVolumeMm3 = Math.max(s.maxVolumeMm3, t.volumeMm3), s.atRest || (s.atRest = m)) : f.set(n, { a: t.a, b: t.b, aName: M.get(t.a) ?? t.a, bName: M.get(t.b) ?? t.b, firstAt: e, lastAt: e, poses: 1, maxVolumeMm3: t.volumeMm3, atRest: m });
    }
    for (const t of r.closerThanClearance) {
      const n = u(t.a, t.b);
      if (y.has(n) || f.has(n) || i && !h.has(t.a) && !h.has(t.b))
        continue;
      const s = I.get(n);
      (!s || t.gapMm < s.gapMm) && I.set(n, { a: t.a, b: t.b, aName: M.get(t.a) ?? t.a, bName: M.get(t.b) ?? t.b, at: e, gapMm: t.gapMm });
    }
  }, v = { minVolumeMm3: l.minVolumeMm3 ?? 1e-3, ...l.clearanceMm ? { clearanceMm: l.clearanceMm } : {} };
  B(0, !0, p(a, v), !1);
  const A = [], N = new Map(a.map((e) => [e.id, e]));
  for (const e of c) {
    if (b?.throwIfAborted(), Math.abs(e) < 1e-12) {
      const t = /* @__PURE__ */ new Set();
      for (const n of f.values())
        n.atRest && (h.has(n.a) || h.has(n.b)) && t.add(u(n.a, n.b));
      A.push(t);
      continue;
    }
    const m = C(d, o, e), r = a.map((t) => {
      const n = m.get(t.id);
      return n ? E(t, n) : t;
    }), i = p(r, v);
    B(e, !1, i, !0), A.push(new Set(i.interfering.map((t) => u(t.a, t.b)).filter((t) => !y.has(t) && f.has(t) && (h.has(f.get(t).a) || h.has(f.get(t).b)))));
  }
  const w = j.refineRounds;
  let R = 0, S = 0;
  const F = (e, m, r) => {
    R++;
    const i = C(d, o, r), t = [N.get(e), N.get(m)].map((s) => {
      const T = i.get(s.id);
      return T ? E(s, T) : s;
    }), n = p(t, { minVolumeMm3: v.minVolumeMm3 }).interfering[0];
    if (n) {
      const s = f.get(u(e, m));
      s && (s.maxVolumeMm3 = Math.max(s.maxVolumeMm3, n.volumeMm3));
    }
    return !!n;
  }, P = (e, m) => {
    let r = c[m], i = c[m + 1];
    const t = A[m].has(u(e.a, e.b));
    if (R + w > j.maxRefinementSamples)
      return t ? r : i;
    for (let n = 0; n < w; n++) {
      b?.throwIfAborted();
      const s = (r + i) / 2;
      F(e.a, e.b, s) === t ? r = s : i = s;
    }
    return S = Math.max(S, i - r), t ? r : i;
  };
  for (const e of f.values()) {
    const m = u(e.a, e.b), r = [];
    let i;
    for (let t = 0; t < c.length; t++) {
      const n = A[t]?.has(m) ?? !1;
      n && i === void 0 && (i = t > 0 ? P(e, t - 1) : c[t]), !n && i !== void 0 && (r.push({ from: i, to: P(e, t - 1) }), i = void 0);
    }
    i !== void 0 && r.push({ from: i, to: c[c.length - 1] }), r.length && (e.stretches = r, e.firstAt = Math.min(r[0].from, e.atRest ? 0 : 1 / 0), e.lastAt = Math.max(r[r.length - 1].to, e.atRest ? 0 : -1 / 0));
  }
  const D = c.length > 1 ? (o.range[1] - o.range[0]) / (c.length - 1) : 0, H = o.unit === "deg" ? o.coupled.map((e) => ({ joint: e.joint.id, name: M.get(e.joint.bodyB) ?? e.joint.bodyB, degreesPerStep: Math.abs(e.ratio * D) })).filter((e) => e.degreesPerStep > j.coarseDegrees) : [], $ = [...f.values()];
  for (const e of f.keys())
    I.delete(e);
  const V = {
    joint: o.joint.id,
    jointName: `${o.joint.kind} ${M.get(o.joint.bodyA) ?? o.joint.bodyA} – ${M.get(o.joint.bodyB) ?? o.joint.bodyB}`,
    unit: o.unit,
    range: o.range,
    samples: c.length,
    moving: o.moving,
    coupled: o.coupled.map((e) => ({ joint: e.joint.id, ratio: e.ratio })),
    collisions: $,
    near: [...I.values()],
    skippedPairs: k,
    clear: !$.length,
    refineRounds: w,
    resolution: S,
    refinementSamples: R,
    coarse: H
  };
  return V.suggestedRange = z(V, l.margin), V;
}
export {
  Q as checkMechanism
};
