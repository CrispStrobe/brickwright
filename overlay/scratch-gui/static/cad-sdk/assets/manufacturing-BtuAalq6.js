import { t as c } from "./geometry.worker-OjKo23cg.js";
import { c as De, T as Ie, a as we } from "./printability-WpDHRKWR.js";
const Be = 1, Oe = Object.freeze(["fdm", "cnc", "laser", "molding", "sheet-metal"]), pe = Object.freeze(["+x", "-x", "+y", "-y", "+z", "-z"]), Ce = Object.freeze({
  process: "cnc",
  exact: !0,
  nozzleMm: 0.4,
  minHoleMm: 2,
  maxOverhangDeg: 45,
  maxBridgeMm: 10,
  bedSizeMm: Object.freeze({ x: 220, y: 220, z: 250 }),
  toolDiameterMm: 6,
  approachAxes: Object.freeze(["+z"]),
  maxUndercutAreaMm2: 1,
  maxPocketDepthRatio: 4,
  dogbones: !1,
  pullAxis: "+z",
  minDraftDeg: 1,
  wallVariation: 0.4,
  edgeBreak: "none",
  minBendRadiusRatio: 1,
  minFlangeThicknesses: 4
}), ne = (e, t = 1e5) => typeof e == "number" && Number.isFinite(e) && e > 0 && e <= t;
function Pe(e = {}) {
  const t = Ce, n = { ...t, ...Object.fromEntries(Object.entries(e).filter(([, i]) => i !== void 0)), bedSizeMm: { ...t.bedSizeMm, ...e.bedSizeMm } };
  if (!Oe.includes(n.process))
    throw new RangeError(c("Choose the process fdm, cnc, laser, molding or sheet-metal."));
  for (const [i, h] of [["nozzleMm", n.nozzleMm], ["minHoleMm", n.minHoleMm], ["maxBridgeMm", n.maxBridgeMm], ["toolDiameterMm", n.toolDiameterMm], ["bedSizeMm.x", n.bedSizeMm.x], ["bedSizeMm.y", n.bedSizeMm.y], ["bedSizeMm.z", n.bedSizeMm.z]])
    if (!ne(h))
      throw new RangeError(c`${i} must be a positive number of millimetres.`);
  for (const [i, h] of [["minWallMm", n.minWallMm], ["maxWallMm", n.maxWallMm], ["minRadiusMm", n.minRadiusMm], ["maxRadiusMm", n.maxRadiusMm]])
    if (h !== void 0 && !ne(h))
      throw new RangeError(c`${i} must be a positive number of millimetres.`);
  if (!(typeof n.maxUndercutAreaMm2 == "number" && n.maxUndercutAreaMm2 >= 0 && Number.isFinite(n.maxUndercutAreaMm2)))
    throw new RangeError(c("The tolerated undercut area must be zero or more square millimetres."));
  if (!(n.maxOverhangDeg > 0 && n.maxOverhangDeg < 90))
    throw new RangeError(c("The overhang angle must be between 0 and 90 degrees."));
  if (!ne(n.minBendRadiusRatio, 100))
    throw new RangeError(c("The bend radius ratio must be a positive number of sheet thicknesses."));
  if (!ne(n.minFlangeThicknesses, 1e3))
    throw new RangeError(c("The flange length must be a positive number of sheet thicknesses."));
  if (!ne(n.maxPocketDepthRatio, 1e3))
    throw new RangeError(c("The pocket depth ratio must be a positive number of tool diameters."));
  if (!(typeof n.minDraftDeg == "number" && n.minDraftDeg >= 0 && n.minDraftDeg < 45))
    throw new RangeError(c("The draft angle must be from 0 to 45 degrees."));
  if (!(typeof n.wallVariation == "number" && n.wallVariation > 0 && n.wallVariation < 1))
    throw new RangeError(c("The wall variation must be a fraction between 0 and 1."));
  if (!pe.includes(n.pullAxis))
    throw new RangeError(c("The pull direction is +x, -x, +y, -y, +z or -z."));
  if (n.minWallMm !== void 0 && n.maxWallMm !== void 0 && n.minWallMm > n.maxWallMm)
    throw new RangeError(c("The minimum wall is thicker than the maximum wall."));
  if (n.minRadiusMm !== void 0 && n.maxRadiusMm !== void 0 && n.minRadiusMm > n.maxRadiusMm)
    throw new RangeError(c("The minimum radius is larger than the maximum radius."));
  if (!["none", "external", "internal", "all"].includes(n.edgeBreak))
    throw new RangeError(c("Edge breaks are none, external, internal or all."));
  const s = [...new Set(n.approachAxes)];
  if (!s.length || s.some((i) => !pe.includes(i)))
    throw new RangeError(c("Tool approach axes are +x, -x, +y, -y, +z or -z."));
  return Object.freeze({ ...n, exact: n.exact !== !1, dogbones: n.dogbones === !0, approachAxes: Object.freeze(s), bedSizeMm: Object.freeze({ ...n.bedSizeMm }) });
}
const fe = 25, Fe = 6e3, ye = 4e4, he = 1e-4, We = 0.5, Ue = 12, j = 0.98, ee = 0.2, Y = 1e-6, je = 0.035, ce = Math.PI / 180, v = (e, t) => [e[0] - t[0], e[1] - t[1], e[2] - t[2]], N = (e, t) => [e[0] + t[0], e[1] + t[1], e[2] + t[2]], A = (e, t) => [e[0] * t, e[1] * t, e[2] * t], y = (e, t) => e[0] * t[0] + e[1] * t[1] + e[2] * t[2], L = (e, t) => [e[1] * t[2] - e[2] * t[1], e[2] * t[0] - e[0] * t[2], e[0] * t[1] - e[1] * t[0]], C = (e) => Math.hypot(e[0], e[1], e[2]), B = (e) => {
  const t = C(e);
  return t > 0 ? [e[0] / t, e[1] / t, e[2] / t] : [0, 0, 0];
}, Le = (e, t) => Math.acos(Math.min(1, Math.max(-1, y(e, t)))), M = (e) => Number(e.toFixed(3)).toLocaleString(void 0, { maximumFractionDigits: 3 }), ve = { "+x": [1, 0, 0], "-x": [-1, 0, 0], "+y": [0, 1, 0], "-y": [0, -1, 0], "+z": [0, 0, 1], "-z": [0, 0, -1] }, te = (e, t) => [e.positions[3 * t], e.positions[3 * t + 1], e.positions[3 * t + 2]], Z = (e, t) => [te(e, e.indices[3 * t]), te(e, e.indices[3 * t + 1]), te(e, e.indices[3 * t + 2])], X = (e, t) => [e.normal[3 * t], e.normal[3 * t + 1], e.normal[3 * t + 2]], K = (e, t) => [e.centroid[3 * t], e.centroid[3 * t + 1], e.centroid[3 * t + 2]];
function Re(e, t, n) {
  const s = t.length / 3, i = new Float64Array(3 * s), h = new Float64Array(3 * s), g = new Float64Array(s), d = { positions: e, indices: t };
  let k = 0;
  const x = [1 / 0, 1 / 0, 1 / 0], l = [-1 / 0, -1 / 0, -1 / 0];
  for (let a = 0; a < s; a++) {
    const [f, o, u] = Z(d, a), r = L(v(o, f), v(u, f)), p = C(r);
    k += y(f, L(o, u)) / 6;
    for (const m of [f, o, u])
      for (let b = 0; b < 3; b++)
        x[b] = Math.min(x[b], m[b]), l[b] = Math.max(l[b], m[b]);
    p > 0 && i.set([r[0] / p, r[1] / p, r[2] / p], 3 * a), h.set([(f[0] + o[0] + u[0]) / 3, (f[1] + o[1] + u[1]) / 3, (f[2] + o[2] + u[2]) / 3], 3 * a), g[a] = p / 2;
  }
  if (k < 0)
    for (let a = 0; a < i.length; a++)
      i[a] = -i[a];
  return { positions: e, indices: t, normal: i, centroid: h, area: g, count: s, bvh: new Ie({ vertices: e, triangles: t }), diagonal: s ? C(v(l, x)) : 0, ...n ? { faceOf: n } : {} };
}
function ue(e) {
  if (!e.axis)
    return 1;
  const t = B(e.axis.direction), n = v(e.point, e.axis.origin), s = v(n, A(t, y(n, t)));
  return y(e.normal, s) >= 0 ? 1 : -1;
}
function se(e, t, n) {
  const s = B(t), i = v(n, e);
  return B(v(i, A(s, y(i, s))));
}
function de(e, t, n) {
  const s = e.faces[t];
  switch (s.surface) {
    case "plane":
      return [...s.normal];
    case "cylinder":
      return s.axis ? A(se(s.axis.origin, s.axis.direction, n), ue(s)) : void 0;
    case "cone": {
      if (!s.axis)
        return;
      const i = B(s.axis.direction), h = se(s.axis.origin, i, s.point), g = y(s.normal, h), d = y(s.normal, i);
      return B(N(A(se(s.axis.origin, i, n), g), A(i, d)));
    }
    case "sphere": {
      if (!s.axis)
        return;
      const i = s.axis.origin, h = y(s.normal, v(s.point, i)) >= 0 ? 1 : -1;
      return A(B(v(n, i)), h);
    }
    case "torus": {
      if (!s.axis || s.radius === void 0)
        return;
      const i = s.axis.origin, h = B(s.axis.direction), g = [1, -1].map((f) => ({ s: f, c: v(s.point, A(s.normal, f * s.radius)) })), { s: d, c: k } = g.sort((f, o) => Math.abs(y(v(f.c, i), h)) - Math.abs(y(v(o.c, i), h)))[0], x = v(k, i), l = C(v(x, A(h, y(x, h)))), a = N(i, A(se(i, h, n), l));
      return A(B(v(n, a)), d);
    }
    default:
      return;
  }
}
function oe(e, t, n) {
  let s = -1, i = 1 / 0;
  for (const h of e.faceTris[t] ?? []) {
    const [g, d, k] = Z(e.surface, h), x = we(n, g, d, k), l = C(v(x, n));
    l < i && (i = l, s = h);
  }
  return s;
}
function xe(e, t, n) {
  const s = de(e.body, t, n);
  if (s && C(s) > 0)
    return { n: s, exact: !0 };
  const i = oe(e, t, n);
  return { n: i >= 0 ? X(e.surface, i) : [...e.body.faces[t].normal], exact: !1 };
}
const qe = (e, t) => {
  const n = Math.max(1, e.radius);
  if (Math.abs(e.radius - t.radius) > 1e-6 * n || C(L(e.direction, t.direction)) > 1e-6)
    return !1;
  const s = v(t.origin, e.origin);
  return C(v(s, A(e.direction, y(s, e.direction)))) < 1e-5 * n;
};
function _e(e) {
  const t = Re(e.mesh.positions, e.mesh.indices, e.mesh.faceOf), n = e.faces.map(() => []), s = e.faces.map(() => 0);
  for (let l = 0; l < t.count; l++) {
    const a = e.mesh.faceOf[l];
    n[a]?.push(l), s[a] += t.area[l];
  }
  const i = e.faces.map(() => []);
  e.edges.forEach((l, a) => new Set(l.faces).forEach((f) => i[f]?.push(a)));
  const h = { body: e, surface: t, faceTris: n }, g = [], d = /* @__PURE__ */ new Map();
  e.faces.forEach((l, a) => {
    if (l.surface !== "cylinder" || !l.axis || l.radius === void 0)
      return;
    const f = { radius: l.radius, origin: [...l.axis.origin], direction: B(l.axis.direction) };
    let o = g.find((u) => qe(u, f) && u.concave === ue(l) < 0);
    o || (o = { faces: [], ...f, concave: ue(l) < 0, full: !1, hMin: 1 / 0, hMax: -1 / 0, span: 0 }, g.push(o)), o.faces.push(a), d.set(a, o);
  });
  for (let l = 0; l < g.length; l++) {
    const a = g[l], f = a.direction, o = B(L(Math.abs(f[0]) < 0.9 ? [1, 0, 0] : [0, 1, 0], f)), u = L(f, o), r = new Uint8Array(720);
    let p = 1 / 0, m = -1 / 0;
    for (const w of a.faces)
      for (const R of n[w]) {
        const E = Z(t, R).map((I) => {
          const F = v(I, a.origin), _ = y(F, f);
          return p = Math.min(p, _), m = Math.max(m, _), (Math.atan2(y(F, u), y(F, o)) + 2 * Math.PI) % (2 * Math.PI);
        }).sort((I, F) => I - F), z = [E[1] - E[0], E[2] - E[1], E[0] + 2 * Math.PI - E[2]], D = z.indexOf(Math.max(...z)), T = E[(D + 1) % 3], O = 2 * Math.PI - z[D];
        for (let I = 0; I < 720; I++)
          ((I + 0.5) * Math.PI / 360 - T + 4 * Math.PI) % (2 * Math.PI) <= O && (r[I] = 1);
      }
    const b = (720 - r.reduce((w, R) => w + R, 0)) * Math.PI / 360, $ = { ...a, full: b < je, hMin: p, hMax: m, span: 2 * Math.PI - b };
    g[l] = $;
    for (const w of $.faces)
      d.set(w, $);
  }
  const k = (l, a) => {
    const f = e.faces[l], o = e.faces[a];
    return d.get(l) && d.get(l) === d.get(a) ? !0 : f.surface === "plane" && o.surface === "plane" ? y(f.normal, o.normal) > 1 - 1e-9 && Math.abs(y(f.normal, v(o.point, f.point))) < 1e-6 : f.surface === o.surface && f.surface !== "plane" && f.axis && o.axis && f.radius !== void 0 && f.radius === o.radius ? C(v(f.axis.origin, o.axis.origin)) < 1e-6 && C(L(B(f.axis.direction), B(o.axis.direction))) < 1e-6 : !1;
  }, x = e.edges.map((l, a) => {
    const f = l.points.length / 3, o = (G) => [l.points[3 * G], l.points[3 * G + 1], l.points[3 * G + 2]], u = Math.floor((f - 1) / 2), r = f === 2 ? A(N(o(0), o(1)), 0.5) : o(u), p = B(v(o(Math.min(u + 1, f - 1)), o(Math.max(u - 1, 0)))), m = v(o(f - 1), o(0)), b = C(m), $ = l.curve === "line" || !l.closed && b > 1e-9 && Array.from({ length: f }, (G, H) => H).every((G) => {
      const H = v(o(G), o(0));
      return C(v(H, A(m, y(H, m) / b ** 2))) < 1e-6 * Math.max(1, b);
    });
    if (l.faces.length !== 2 || l.faces[0] === l.faces[1])
      return { index: a, kind: "seam", point: r, tangent: p, angleDeg: 0, approximate: !1, line: $ };
    const [w, R] = l.faces;
    if (k(w, R))
      return { index: a, kind: "seam", point: r, tangent: p, angleDeg: 0, approximate: !1, line: $ };
    const E = xe(h, w, r), z = xe(h, R, r), D = Le(E.n, z.n) / ce, T = !E.exact || !z.exact, O = [E.n, z.n];
    if (D < (T ? Ue : We))
      return { index: a, kind: "tangent", point: r, tangent: p, normals: O, angleDeg: D, approximate: T, line: $ };
    const I = oe(h, w, r), F = oe(h, R, r), _ = (I >= 0 ? y(z.n, v(K(t, I), r)) : 0) + (F >= 0 ? y(E.n, v(K(t, F), r)) : 0);
    return { index: a, kind: _ > 0 ? "concave" : "convex", point: r, tangent: p, normals: O, angleDeg: D, approximate: T, line: $ };
  });
  return { body: e, surface: t, faceTris: n, faceArea: s, faceEdges: i, edges: x, cylinders: g, cylinderOf: d };
}
function J(e, t) {
  const n = [];
  for (const s of t.slice(0, Fe))
    for (const i of Z(e, s))
      n.push(i[0], i[1], i[2]);
  return n;
}
const ae = (e, t) => Array.from(e.body.edges[t].points);
function W(e, t, n = {}) {
  return { lines: [...[...new Set(t.flatMap((i) => e.faceEdges[i]))].map((i) => ae(e, i)), ...n.lines ?? []], triangles: J(e.surface, t.flatMap((i) => e.faceTris[i])), points: [...n.points ?? []] };
}
const Ee = (e, t) => ({ lines: t.map((n) => ae(e, n)), triangles: [], points: [] }), P = (e) => [e[0], e[1], e[2]];
function q(e, t) {
  let n = 0;
  const s = [0, 0, 0];
  for (const i of t)
    for (const h of e.faceTris[i]) {
      const g = e.surface.area[h];
      n += g;
      for (let d = 0; d < 3; d++)
        s[d] += g * e.surface.centroid[3 * h + d];
    }
  return n > 0 ? A(s, 1 / n) : [...e.body.faces[t[0]].point];
}
function S(e, t, n, s, i, h = [], g = {}) {
  return { id: e, label: t, status: s, summary: i, geometry: n, ...g, findings: h.slice(0, fe), more: Math.max(0, h.length - fe) };
}
const U = (e, t, n, s) => S(e, t, n, "not-checked", s);
function me(e, t, n) {
  const s = e.faces[t];
  if (s.surface === "plane")
    return v(n, A(s.normal, y(s.normal, v(n, s.point))));
  if (s.surface === "cylinder" && s.axis && s.radius !== void 0) {
    const i = B(s.axis.direction), h = v(n, s.axis.origin), g = y(h, i), d = v(h, A(i, g));
    return C(d) > 0 ? N(N(s.axis.origin, A(i, g)), A(B(d), s.radius)) : n;
  }
  if (s.surface === "sphere" && s.axis && s.radius !== void 0) {
    const i = v(n, s.axis.origin);
    return C(i) > 0 ? N(s.axis.origin, A(B(i), s.radius)) : n;
  }
  return n;
}
function Ge(e, t, n, s, i) {
  const h = e.faces[t], g = 4 * e.tolerance + 1e-6, d = (x) => {
    const l = x.filter(Number.isFinite).sort((a, f) => Math.abs(a - i) - Math.abs(f - i))[0];
    return l !== void 0 && Math.abs(l - i) <= g ? l : i;
  };
  if (h.surface === "plane") {
    const x = y(h.normal, s);
    return Math.abs(x) < 1e-12 ? i : d([y(h.normal, v(h.point, n)) / x]);
  }
  const k = (x, l, a) => {
    const f = l * l - 4 * x * a;
    if (x < 1e-15 || f < 0)
      return [];
    const o = Math.sqrt(f);
    return [(-l - o) / (2 * x), (-l + o) / (2 * x)];
  };
  if (h.surface === "cylinder" && h.axis && h.radius !== void 0) {
    const x = B(h.axis.direction), l = v(n, h.axis.origin), a = v(s, A(x, y(s, x))), f = v(l, A(x, y(l, x)));
    return d(k(y(a, a), 2 * y(a, f), y(f, f) - h.radius ** 2));
  }
  if (h.surface === "sphere" && h.axis && h.radius !== void 0) {
    const x = v(n, h.axis.origin);
    return d(k(y(s, s), 2 * y(s, x), y(x, x) - h.radius ** 2));
  }
  return i;
}
function Ae(e, t, n = {}) {
  const s = n.budget ?? ye, i = [];
  for (let o = 0; o < e.count; o++)
    e.area[o] > 1e-12 && (!n.filter || n.filter(o)) && i.push(o);
  const h = i.map((o) => {
    const [u, r, p] = Z(e, o);
    return Math.max(C(v(r, u)), C(v(p, r)), C(v(u, p)));
  });
  let g = Math.max(t, e.diagonal / 200, 1e-3);
  const d = () => h.map((o) => Math.min(12, Math.max(1, Math.ceil(o / g))));
  let k = d();
  for (; k.reduce((o, u) => o + u * (u + 1) / 2, 0) > s && g < e.diagonal; )
    g *= 1.5, k = d();
  const x = n.model;
  let l = 1 / 0, a = 0;
  const f = [];
  return i.forEach((o, u) => {
    const [r, p, m] = Z(e, o), b = k[u], $ = v(p, r), w = v(m, r);
    for (let R = 0; R < b; R++)
      for (let E = 0; R + E < b; E++) {
        if (a >= s * 1.2)
          return;
        const z = N(r, N(A($, (R + 1 / 3) / b), A(w, (E + 1 / 3) / b))), D = x ? x.body.mesh.faceOf[o] : -1, T = x ? me(x.body, D, z) : z, O = (x ? de(x.body, D, T) : void 0) ?? X(e, o), I = A(O, -1), F = v(T, A(O, he));
        a++;
        const _ = e.bvh.raycast(F, I, { tMin: he, skipTri: o });
        if (!_)
          continue;
        const G = x ? Ge(x.body, x.body.mesh.faceOf[_.triIndex], F, I, _.t) : _.t, H = G + he;
        if (!n.collect && H >= l && H >= t)
          continue;
        const ge = N(F, A(I, G / 2));
        if (e.bvh.pointInside(ge)) {
          if (n.collect) {
            const Ne = Math.min(H, 2 * (e.bvh.closestPoint(ge)?.distance ?? 1 / 0));
            n.collect.push({ thickness: Ne, from: T, to: N(F, A(I, G)), tri: o, hitTri: _.triIndex, weight: e.area[o] / (b * (b + 1) / 2) });
          }
          l = Math.min(l, H), H < t - 1e-9 && f.push({ thickness: H, from: T, to: N(F, A(I, G)), tri: o, hitTri: _.triIndex });
        }
      }
  }), { thinnest: l, samples: a, thin: f };
}
function He(e, t, n, s) {
  const i = e.body.faces[t], h = e.body.faces[n], g = 2 * e.body.tolerance + 1e-6, d = (o, u) => {
    const r = oe(e, o, u);
    if (r < 0)
      return !1;
    const [p, m, b] = Z(e.surface, r);
    return C(v(we(u, p, m, b), u)) <= g;
  }, k = (o, u, r) => o > 0 && o <= s.thickness + 1e-6 && d(t, u) && d(n, r) ? { thickness: o, from: u, to: r } : void 0, x = (o) => {
    const u = e.cylinderOf.get(o);
    return u && u.concave ? u : void 0;
  };
  if (i.surface === "plane" && h.surface === "plane") {
    if (y(i.normal, h.normal) > -1 + 1e-9)
      return;
    const o = Math.abs(y(i.normal, v(h.point, i.point))), u = me(e.body, t, s.from);
    return k(o, u, v(u, A(i.normal, o)));
  }
  const l = (o, u, r) => {
    const p = e.body.faces[o], m = x(u);
    if (!m || Math.abs(y(p.normal, m.direction)) > 1e-9)
      return;
    const b = r ? s.from : s.to, $ = y(v(b, m.origin), m.direction), w = N(m.origin, A(m.direction, $)), R = y(p.normal, v(p.point, w)), E = A(p.normal, Math.sign(R)), z = v(w, A(p.normal, y(p.normal, v(w, p.point)))), D = N(w, A(E, m.radius)), T = Math.abs(R) - m.radius;
    return r ? k(T, D, z) : k(T, z, D);
  };
  if (i.surface === "plane" && h.surface === "cylinder")
    return l(t, n, !1);
  if (i.surface === "cylinder" && h.surface === "plane")
    return l(n, t, !0);
  const a = x(t), f = x(n);
  if (a && f && C(L(a.direction, f.direction)) < 1e-9) {
    const o = y(v(s.from, a.origin), a.direction), u = N(a.origin, A(a.direction, o)), r = v(f.origin, u), p = v(f.origin, A(a.direction, y(r, a.direction))), m = B(v(p, u));
    return k(C(v(p, u)) - a.radius - f.radius, N(u, A(m, a.radius)), v(p, A(m, f.radius)));
  }
}
function ie(e, t, n, s, i, h = {}) {
  const g = i ? "exact" : "mesh", d = Ae(n, s, { model: i, filter: h.filter }), { samples: k, thin: x } = d;
  let l = d.thinnest;
  if (!k)
    return U(e, t, g, c("No faces to measure."));
  x.sort((r, p) => r.thickness - p.thickness);
  const a = [];
  for (const r of x) {
    const p = i ? [i.body.mesh.faceOf[r.tri], i.body.mesh.faceOf[r.hitTri]].sort((b, $) => b - $).join("|") : "", m = i ? a.find((b) => b.key === p) : a.find((b) => C(v(b.worst.from, r.from)) < 2 * s);
    m ? (m.tris.add(r.tri), m.tris.add(r.hitTri)) : a.push({ key: p, worst: r, tris: /* @__PURE__ */ new Set([r.tri, r.hitTri]) });
  }
  let f = l;
  const o = a.map(({ key: r, worst: p, tris: m }) => {
    const b = i ? [...new Set(r.split("|").map(Number))] : void 0, $ = i ? [i.body.mesh.faceOf[p.tri], i.body.mesh.faceOf[p.hitTri]] : void 0, w = i && $ && $[0] !== $[1] ? He(i, $[0], $[1], p) : void 0, R = w ? { ...p, ...w } : p;
    f = Math.min(f, R.thickness);
    const E = { lines: [[...R.from, ...R.to]], points: [...R.from, ...R.to] };
    return {
      text: w ? c`${M(R.thickness)} mm thick (limit ${M(s)} mm), exact between the two faces` : c`${M(R.thickness)} mm thick (limit ${M(s)} mm)`,
      value: R.thickness,
      location: P(R.from),
      ...b ? { faces: b } : {},
      mark: i && b ? W(i, b, E) : { ...E, triangles: J(n, [...m]) }
    };
  });
  o.sort((r, p) => (r.value ?? 0) - (p.value ?? 0)), l = f;
  const u = h.what ?? c("Walls");
  return Number.isFinite(l) ? o.length ? S(e, t, g, h.status ?? "fail", c`${u} as thin as ${M(l)} mm, below ${M(s)} mm, in ${o.length} places (${k} samples).`, o, { value: l, limit: s, unit: "mm" }) : S(e, t, g, "pass", c`${u} are at least ${M(s)} mm; thinnest ${M(l)} mm (${k} samples).`, [], { value: l, limit: s, unit: "mm" }) : S(e, t, g, "info", c`No opposite wall found within the part (${k} samples).`, [], { limit: s, unit: "mm" });
}
function Ve(e) {
  const { body: t, edges: n } = e, s = [], i = [], h = /* @__PURE__ */ new Set(), g = (l) => e.faceEdges[l].some((a) => n[a].kind === "tangent"), d = /* @__PURE__ */ new Set();
  t.faces.forEach((l, a) => {
    if (d.has(a) || l.radius === void 0 || !["cylinder", "torus", "sphere"].includes(l.surface))
      return;
    const f = e.cylinderOf.get(a);
    if (f?.full)
      return;
    const o = f ? f.faces : [a];
    o.forEach((u) => d.add(u)), o.some(g) && s.push({ faces: o, radius: l.radius, convex: f ? !f.concave : Xe(t, a), surface: l.surface });
  });
  const k = (l) => n[l].kind === "convex" && n[l].angleDeg >= 10 && n[l].angleDeg <= 80;
  t.faces.forEach((l, a) => {
    const f = e.faceEdges[a];
    if (l.surface === "plane") {
      const o = f.filter((u) => n[u].line && k(u)).sort((u, r) => t.edges[r].length - t.edges[u].length);
      for (let u = 0; u < o.length; u++)
        for (let r = u + 1; r < o.length; r++) {
          const p = n[o[u]], m = n[o[r]];
          if (Math.abs(y(p.tangent, m.tangent)) < 0.999)
            continue;
          const b = v(m.point, p.point), $ = C(v(b, A(p.tangent, y(b, p.tangent))));
          if (!($ <= 0 || $ >= 0.5 * Math.min(t.edges[o[u]].length, t.edges[o[r]].length) || [o[u], o[r]].map((R) => t.edges[R].faces.find((E) => E !== a)).some((R) => e.faceArea[R] <= e.faceArea[a]))) {
            i.push({ face: a, rails: [o[u], o[r]], widthMm: $ }), h.add(o[u]), h.add(o[r]);
            return;
          }
        }
    } else if (l.surface === "cone") {
      const o = f.filter((u) => n[u].kind !== "seam");
      o.length && o.every(k) && o.some((u) => t.edges[u].curve === "circle") && (i.push({ face: a, rails: o }), o.forEach((u) => h.add(u)));
    }
  });
  const x = new Set(i.map((l) => l.face));
  return e.edges.forEach((l) => {
    const a = t.edges[l.index].faces;
    a.length === 2 && a.every((f) => x.has(f)) && h.add(l.index);
  }), { blends: s, chamfers: i, broken: h };
}
function Xe(e, t) {
  const n = e.faces[t];
  if (n.surface === "sphere" && n.axis)
    return y(n.normal, v(n.point, n.axis.origin)) > 0;
  if (n.surface === "torus" && n.axis && n.radius !== void 0) {
    const s = n.axis.origin, i = B(n.axis.direction);
    return [1, -1].map((g) => ({ s: g, c: v(n.point, A(n.normal, g * n.radius)) })).sort((g, d) => Math.abs(y(v(g.c, s), i)) - Math.abs(y(v(d.c, s), i)))[0].s > 0;
  }
  return !0;
}
function Ye(e, t) {
  const n = c("Edge radius"), { blends: s, chamfers: i, broken: h } = Ve(e), g = e.edges.filter(($) => ($.kind === "convex" || $.kind === "concave") && !h.has($.index)), d = g.filter(($) => $.kind === "convex"), k = g.filter(($) => $.kind === "concave"), x = [], l = ($) => ($.convex ? c("Round") : c("Fillet")) + ` R${M($.radius)}`;
  for (const $ of s)
    t.minRadiusMm !== void 0 && $.radius < t.minRadiusMm - Y && x.push({ text: c`${l($)} below the minimum R${M(t.minRadiusMm)}`, value: $.radius, location: P(q(e, $.faces)), faces: $.faces, mark: W(e, $.faces) }), t.maxRadiusMm !== void 0 && $.radius > t.maxRadiusMm + Y && x.push({ text: c`${l($)} above the maximum R${M(t.maxRadiusMm)}`, value: $.radius, location: P(q(e, $.faces)), faces: $.faces, mark: W(e, $.faces) });
  const a = t.edgeBreak === "all" ? g : t.edgeBreak === "external" ? d : t.edgeBreak === "internal" ? k : [];
  for (const $ of a)
    x.push({ text: $.kind === "convex" ? c`Sharp external edge, ${M(e.body.edges[$.index].length)} mm long` : c`Sharp internal edge, ${M(e.body.edges[$.index].length)} mm long`, value: 0, location: P($.point), edges: [$.index], faces: [...e.body.edges[$.index].faces], mark: Ee(e, [$.index]) });
  const f = s.map(($) => $.radius), o = M(Math.min(...f)), u = M(Math.max(...f)), r = f.length ? o === u ? `R${o}` : `R${o}–R${u}` : "", p = [
    s.length ? c`${s.length} fillets and rounds (${r})` : c("no fillets or rounds"),
    c`${i.length} chamfers`,
    c`${d.length} sharp external and ${k.length} sharp internal edges`
  ].join(", ") + ".", m = t.minRadiusMm !== void 0 || t.maxRadiusMm !== void 0 || t.edgeBreak !== "none", b = e.edges.some(($) => $.approximate && $.kind !== "seam") ? " " + c("Edges on cones of revolution or freeform faces were classified at the mesh tolerance.") : "";
  return m ? x.length ? S("edges.radius", n, "exact", "fail", p + b, x, { value: Math.min(...x.map(($) => $.value ?? 0)), ...t.minRadiusMm !== void 0 ? { limit: t.minRadiusMm } : {}, unit: "mm" }) : S("edges.radius", n, "exact", "pass", p + b, [], { ...f.length ? { value: Math.min(...f) } : {}, ...t.minRadiusMm !== void 0 ? { limit: t.minRadiusMm } : {}, unit: "mm" }) : S("edges.radius", n, "exact", "info", p + " " + c("No edge rules set.") + b);
}
const re = (e, t, n) => e.bvh.raycast(t, n, { tMin: 1e-6 }) === null, le = (e) => e.map((t) => ve[t]);
function Se(e, t) {
  const n = le(t.approachAxes), s = /* @__PURE__ */ new Map();
  for (const h of e.edges) {
    if (h.kind !== "concave" || !h.line || !h.normals)
      continue;
    const [g, d] = h.normals, k = B(N(g, d)), x = N(h.point, A(k, 1e-3));
    if (n.some((b) => Math.abs(y(h.tangent, b)) < 1 - j && (y(g, b) > j && Math.abs(y(d, b)) < ee || y(d, b) > j && Math.abs(y(g, b)) < ee) && re(e.surface, x, b)))
      continue;
    const a = n.find((b) => Math.abs(y(h.tangent, b)) > j && Math.abs(y(g, b)) < ee && Math.abs(y(d, b)) < ee && re(e.surface, x, b));
    if (!a)
      continue;
    const f = e.body.edges[h.index].length, o = e.body.edges[h.index].points;
    let u = 1 / 0, r = -1 / 0;
    for (let b = 0; b < o.length; b += 3) {
      const $ = o[b] * a[0] + o[b + 1] * a[1] + o[b + 2] * a[2];
      u = Math.min(u, $), r = Math.max(r, $);
    }
    const p = [...v(h.point, A(a, y(h.point, a)))].map((b) => Math.round(b * 1e4)).join(","), m = s.get(p);
    m ? (m.edges.push(h.index), m.length += f, m.lo = Math.min(m.lo, u), m.hi = Math.max(m.hi, r)) : s.set(p, { edges: [h.index], length: f, point: h.point, axis: a, normals: [g, d], lo: u, hi: r });
  }
  const i = e.cylinders.filter((h) => h.concave && !h.full && n.some((g) => Math.abs(y(h.direction, g)) > j));
  return { sharp: [...s.values()], fillets: i };
}
function Ke(e, t) {
  const n = c("Internal corner radius"), s = t.toolDiameterMm / 2, i = [], h = [], { sharp: g, fillets: d } = Se(e, t);
  for (const a of g)
    i.push({ text: c`Sharp internal corner (radius 0), ${M(a.length)} mm long; the R${M(s)} tool leaves a radius`, value: 0, location: P(a.point), edges: a.edges, faces: [...new Set(a.edges.flatMap((f) => e.body.edges[f].faces))], mark: Ee(e, a.edges) });
  let k = 1 / 0;
  for (const a of d) {
    k = Math.min(k, a.radius);
    const f = a.hMax - a.hMin, o = P(q(e, a.faces));
    a.radius < s - Y ? i.push({ text: c`Corner fillet R${M(a.radius)} below the R${M(s)} tool radius (Ø${M(t.toolDiameterMm)} end mill)`, value: a.radius, location: o, faces: a.faces, mark: W(e, a.faces) }) : a.radius < f / 3 - Y && h.push({ text: c`Corner fillet R${M(a.radius)} is ${M(f)} mm deep: below a third of its depth (R${M(f / 3)}), which needs a long, slender tool`, value: a.radius, location: o, faces: a.faces, mark: W(e, a.faces) });
  }
  const x = g.length ? 0 : Number.isFinite(k) ? k : void 0, l = { ...x !== void 0 ? { value: x } : {}, limit: s, unit: "mm" };
  if (i.length) {
    const a = [g.length ? c`${g.length} sharp internal corners (radius 0)` : "", i.length - g.length ? c`${i.length - g.length} corner fillets as small as R${M(k)}` : ""].filter(Boolean).join(c(" and "));
    return S("cnc.internal-corners", n, "exact", "fail", c`${a} below the R${M(s)} tool radius (Ø${M(t.toolDiameterMm)} end mill); add fillets ≥ R${M(s)} or use a smaller tool.`, [...i, ...h], l);
  }
  return h.length ? S("cnc.internal-corners", n, "exact", "warn", c`All internal corners along the tool axes are ≥ R${M(s)}, but ${h.length} are deeper than three times their radius.`, h, l) : S("cnc.internal-corners", n, "exact", "pass", c`All internal corners along the tool axes are ≥ R${M(s)}.`, [], l);
}
function Me(e, t, n, s = 32) {
  const i = B(L(Math.abs(t[0]) < 0.9 ? [1, 0, 0] : [0, 1, 0], t)), h = L(t, i), g = [];
  for (let d = 0; d <= s; d++) {
    const k = 2 * Math.PI * d / s;
    g.push(...N(e, N(A(i, n * Math.cos(k)), A(h, n * Math.sin(k)))));
  }
  return g;
}
const Q = (e, t, n) => N(e, A(t, n - y(e, t)));
function Ze(e, t) {
  const n = c("Dogbones"), s = t.toolDiameterMm / 2, { sharp: i, fillets: h } = Se(e, t), g = [], d = h.filter((a) => a.span > 0.8 * Math.PI && a.radius >= s - Y).length, k = (a, f, o, u, r, p) => {
    const m = N(a, A(f, s)), b = Q(m, o, (u + r) / 2);
    return { centre: b, mark: { lines: [...p, Me(Q(m, o, u), o, s), Me(Q(m, o, r), o, s), [...Q(m, o, u), ...Q(m, o, r)]], triangles: [], points: [...b] } };
  };
  for (const a of i) {
    const f = N(a.normals[0], a.normals[1]), o = B(v(f, A(a.axis, y(f, a.axis)))), u = a.edges.map((m) => ae(e, m)), r = [...new Set(a.edges.flatMap((m) => e.body.edges[m].faces))], p = Q(a.point, a.axis, (a.lo + a.hi) / 2);
    if (t.dogbones) {
      const { centre: m, mark: b } = k(a.point, o, a.axis, a.lo, a.hi, u);
      g.push({ text: c`Sharp internal corner, ${M(a.length)} mm long: dogbone Ø${M(t.toolDiameterMm)} centred at ${be(m)}`, value: 0, location: P(m), edges: a.edges, faces: r, mark: b });
    } else
      g.push({ text: c`Sharp internal corner, ${M(a.length)} mm long: the tool leaves R${M(s)}, so a square-cornered part does not seat`, value: 0, location: P(p), edges: a.edges, faces: r, mark: { lines: u, triangles: [], points: [] } });
  }
  for (const a of h) {
    if (a.radius >= s - Y)
      continue;
    const f = q(e, a.faces), o = y(v(f, a.origin), a.direction), u = N(a.origin, A(a.direction, o)), r = B(v(f, u)), p = N(u, A(r, a.radius / Math.max(0.1, Math.cos(a.span / 2)))), m = y(a.origin, a.direction) + a.hMin, b = y(a.origin, a.direction) + a.hMax, $ = a.direction;
    if (t.dogbones) {
      const { centre: w, mark: R } = k(p, A(r, -1), $, m, b, []), E = W(e, a.faces);
      g.push({ text: c`Corner fillet R${M(a.radius)}, ${M(b - m)} mm deep: dogbone Ø${M(t.toolDiameterMm)} centred at ${be(w)}`, value: a.radius, location: P(w), faces: a.faces, mark: { lines: [...E.lines, ...R.lines], triangles: E.triangles, points: R.points } });
    } else
      g.push({ text: c`Corner fillet R${M(a.radius)} below the R${M(s)} the tool leaves: a square-cornered part does not seat`, value: a.radius, location: P(f), faces: a.faces, mark: W(e, a.faces) });
  }
  const x = d ? " " + c`${d} corners are already relieved.` : "";
  if (!g.length)
    return S("cnc.dogbones", n, "exact", "pass", (i.length + h.length ? c`No internal corner along the tool axes is tighter than the R${M(s)} tool.` : c("No internal corners along the tool axes.")) + x, [], { limit: s, unit: "mm" });
  const l = t.dogbones ? c`Suggested dogbones are holes of the tool's Ø${M(t.toolDiameterMm)} whose edge passes through the corner.` : c("Turn on Suggest dogbones to list where to put them.");
  return S("cnc.dogbones", n, "exact", "warn", c`${g.length} internal corners need a dogbone where a square-cornered part must fit (the Ø${M(t.toolDiameterMm)} end mill leaves R${M(s)}).` + " " + l + x, g, { value: Math.min(...g.map((a) => a.value ?? 0)), limit: s, unit: "mm" });
}
const be = (e) => `[${e.map((t) => M(t)).join(", ")}]`;
function Je(e, t) {
  const n = e.faceEdges[t].filter((u) => e.edges[u].kind !== "seam"), s = (u) => u.map((r) => Math.round(r * 1e5)).join(","), i = /* @__PURE__ */ new Map(), h = (u) => {
    let r = u;
    for (; i.get(r) !== r; )
      r = i.get(r);
    return i.set(u, r), r;
  }, g = n.map((u) => {
    const r = e.body.edges[u].points, p = r.length / 3, m = s([r[0], r[1], r[2]]), b = e.body.edges[u].closed ? m : s([r[3 * p - 3], r[3 * p - 2], r[3 * p - 1]]);
    for (const $ of [m, b])
      i.has($) || i.set($, $);
    return i.set(h(m), h(b)), m;
  }), d = /* @__PURE__ */ new Map();
  n.forEach((u, r) => {
    const p = h(g[r]);
    d.set(p, [...d.get(p) ?? [], u]);
  });
  const k = [...d.values()], x = e.body.faces[t].normal, l = B(L(Math.abs(x[0]) < 0.9 ? [1, 0, 0] : [0, 1, 0], x)), a = L(x, l), f = (u) => {
    let r = 1 / 0, p = -1 / 0, m = 1 / 0, b = -1 / 0;
    for (const $ of u) {
      const w = e.body.edges[$].points;
      for (let R = 0; R < w.length; R += 3) {
        const E = [w[R], w[R + 1], w[R + 2]];
        r = Math.min(r, y(E, l)), p = Math.max(p, y(E, l)), m = Math.min(m, y(E, a)), b = Math.max(b, y(E, a));
      }
    }
    return (p - r) * (b - m);
  };
  let o = 0;
  return k.forEach((u, r) => {
    f(u) > f(k[o]) && (o = r);
  }), { loops: k, outer: o };
}
function Qe(e, t) {
  const n = c("Pocket depth"), s = t.toolDiameterMm, i = t.maxPocketDepthRatio * s, h = le(t.approachAxes), { body: g, edges: d } = e, k = (r, p) => {
    let m = -1 / 0;
    for (const b of r)
      for (const $ of e.faceTris[b])
        for (const w of Z(e.surface, $))
          m = Math.max(m, y(w, p));
    return m;
  }, x = /* @__PURE__ */ new Map();
  g.faces.forEach((r, p) => {
    if (r.surface !== "plane" || !e.faceTris[p].length)
      return;
    const m = h.find((T) => y(r.normal, T) > j);
    if (!m)
      return;
    const { loops: b, outer: $ } = Je(e, p);
    if (!b.length || b[$].some((T) => d[T].kind !== "concave" && d[T].kind !== "tangent"))
      return;
    const w = [...e.faceTris[p]].sort((T, O) => e.surface.area[O] - e.surface.area[T])[0];
    if (!re(e.surface, N(K(e.surface, w), A(m, 1e-3)), m))
      return;
    const R = /* @__PURE__ */ new Set(), E = [], z = (T, O) => {
      for (const I of g.edges[T].faces) {
        if (I === p || I === O || R.has(I))
          continue;
        const F = g.faces[I];
        F.surface === "plane" && y(F.normal, m) > j || (R.add(I), E.push(I));
      }
    };
    for (const T of b[$])
      z(T, p);
    for (; E.length && R.size < 500; ) {
      const T = E.pop();
      for (const O of e.faceEdges[T])
        (d[O].kind === "concave" || d[O].kind === "tangent") && z(O, T);
    }
    if (!R.size)
      return;
    const D = k(R, m) - y(r.point, m);
    D > 1e-6 && x.set(p, { floor: p, own: D, walls: [...R], axis: m });
  });
  for (const r of x.values())
    for (const p of r.walls)
      for (const m of e.faceEdges[p]) {
        if (d[m].kind !== "convex")
          continue;
        const b = g.edges[m].faces.find(($) => $ !== p && $ !== r.floor && x.has($) && x.get($).axis === r.axis);
        b !== void 0 && (r.parent = b);
      }
  const l = (r, p = /* @__PURE__ */ new Set()) => {
    const m = x.get(r);
    return m.parent === void 0 || p.has(r) ? m.own : (p.add(r), m.own + l(m.parent, p));
  }, a = [...x.values()].map((r) => ({ ...r, depth: l(r.floor) })), f = { limit: i, unit: "mm" };
  if (!a.length)
    return S("cnc.pocket-depth", n, "exact", "pass", c("No pockets along the tool axes."), [], f);
  const o = Math.max(...a.map((r) => r.depth)), u = a.filter((r) => r.depth > i + Y).sort((r, p) => p.depth - r.depth).map((r) => ({
    text: (r.parent !== void 0 ? c`Pocket ${M(r.depth)} mm deep (${M(r.own)} mm below the pocket around it)` : c`Pocket ${M(r.depth)} mm deep`) + ": " + c`${M(r.depth / s)} × the Ø${M(s)} end mill, beyond ${M(t.maxPocketDepthRatio)} ×`,
    value: r.depth,
    location: P(q(e, [r.floor])),
    faces: [r.floor, ...r.walls],
    mark: W(e, [r.floor])
  }));
  return u.length ? S("cnc.pocket-depth", n, "exact", "fail", c`${u.length} of ${a.length} pockets deeper than ${M(t.maxPocketDepthRatio)} × the Ø${M(s)} end mill (${M(i)} mm), the deepest ${M(o)} mm; use a larger or long-reach tool, or a shallower pocket.`, u, { ...f, value: o }) : S("cnc.pocket-depth", n, "exact", "pass", c`${a.length} pockets, the deepest ${M(o)} mm (limit ${M(t.maxPocketDepthRatio)} × Ø${M(s)} = ${M(i)} mm).`, [], { ...f, value: o });
}
function ke(e, t, n, s = !1) {
  const i = c("Undercuts"), h = n ? "exact" : "mesh", g = s ? [t.pullAxis, (t.pullAxis[0] === "+" ? "-" : "+") + t.pullAxis[1]] : t.approachAxes, d = le(g), k = g.join(", "), x = s ? "mold.undercuts" : "cnc.undercuts", l = d.map((r) => {
    let p = 1 / 0;
    for (let m = 0; m < e.positions.length; m += 3)
      p = Math.min(p, e.positions[m] * r[0] + e.positions[m + 1] * r[1] + e.positions[m + 2] * r[2]);
    return p;
  }), a = [];
  let f = 0;
  for (let r = 0; r < e.count; r++) {
    if (e.area[r] <= 1e-12)
      continue;
    const p = X(e, r), m = K(e, r);
    d.some(($, w) => {
      const R = y(p, $);
      return !s && R < -j && Z(e, r).every((E) => y(E, $) - l[w] < 1e-3) ? !0 : R < -1e-3 ? !1 : e.bvh.raycast(N(m, A(p, 1e-3)), $, { tMin: 1e-6, skipTri: r }) === null;
    }) || (a.push(r), f += e.area[r]);
  }
  const o = [];
  if (n) {
    const r = /* @__PURE__ */ new Map();
    for (const p of a) {
      const m = n.body.mesh.faceOf[p];
      r.set(m, [...r.get(m) ?? [], p]);
    }
    for (const [p, m] of r) {
      const b = m.reduce(($, w) => $ + e.area[w], 0);
      o.push({ text: s ? c`${M(b)} mm² of this face does not release toward ${k}` : c`${M(b)} mm² of this face cannot be reached from ${k}`, value: b, location: P(q(n, [p])), faces: [p], mark: { lines: n.faceEdges[p].map(($) => ae(n, $)), triangles: J(e, m), points: [] } });
    }
    o.sort((p, m) => (m.value ?? 0) - (p.value ?? 0));
  } else if (a.length) {
    const r = [...a].sort((p, m) => e.area[m] - e.area[p])[0];
    o.push({ text: s ? c`${M(f)} mm² of surface does not release toward ${k}` : c`${M(f)} mm² of surface cannot be reached from ${k}`, value: f, location: P(K(e, r)), mark: { lines: [], triangles: J(e, a), points: [] } });
  }
  const u = { value: f, limit: t.maxUndercutAreaMm2, unit: "mm2" };
  return s ? f > t.maxUndercutAreaMm2 ? S(x, i, h, "fail", c`${M(f)} mm² of surface is locked in the mould opening along ${k}; it needs a side action (slide or lifter), another parting direction or a redesign.`, o, u) : S(x, i, h, "pass", c`No undercuts: every surface releases toward ${k}.`, [], u) : f > t.maxUndercutAreaMm2 ? S(x, i, h, "fail", c`${M(f)} mm² of surface cannot be reached from ${k}; it needs another setup, a 4/5-axis machine or a redesign.`, o, u) : S(x, i, h, "pass", c`No undercuts: every surface is reachable from ${k}.`, [], u);
}
function en(e, t) {
  const n = c("Internal corner radius"), s = le(t.approachAxes), i = /* @__PURE__ */ new Map(), h = (k) => [0, 1, 2].map((x) => Math.round(e.positions[3 * k + x] * 1e4)).join(",");
  for (let k = 0; k < e.count; k++)
    for (let x = 0; x < 3; x++) {
      const l = h(e.indices[3 * k + x]), a = h(e.indices[3 * k + (x + 1) % 3]), f = l < a ? l + "|" + a : a + "|" + l;
      i.set(f, [...i.get(f) ?? [], k, e.indices[3 * k + x], e.indices[3 * k + (x + 1) % 3]]);
    }
  const g = [];
  for (const k of i.values()) {
    if (k.length !== 6)
      continue;
    const [x, l, a, f] = k, o = X(e, x), u = X(e, f);
    if (y(o, u) > Math.cos(60 * ce))
      continue;
    const r = te(e, l), p = te(e, a), m = B(v(p, r)), b = A(N(r, p), 0.5);
    if (y(u, v(K(e, x), b)) <= 1e-6)
      continue;
    const $ = B(N(o, u)), w = N(b, A($, 1e-3));
    s.find((E) => Math.abs(y(m, E)) > j && Math.abs(y(o, E)) < ee && Math.abs(y(u, E)) < ee && re(e, w, E)) && g.push({ text: c`Sharp internal corner, ${M(C(v(p, r)))} mm long`, value: 0, location: P(b), mark: { lines: [[...r, ...p]], triangles: [], points: [] } });
  }
  const d = c("Fillet radii cannot be measured on a mesh; only creases sharper than 60° were looked for.");
  return g.length ? S("cnc.internal-corners", n, "mesh", "fail", c`${g.length} sharp internal corners (mesh edges) along the tool axes.` + " " + d, g, { value: 0, limit: t.toolDiameterMm / 2, unit: "mm" }) : S("cnc.internal-corners", n, "mesh", "info", c("No sharp internal corners along the tool axes.") + " " + d);
}
function ze(e, t, n, s, i, h) {
  const g = c("Hole size"), d = t.cylinders.filter((a) => a.concave && a.full && (!h || Math.abs(y(a.direction, h)) > j));
  if (!d.length)
    return S(e, g, "exact", "pass", c("No round holes."), [], { limit: n, unit: "mm" });
  const k = d.filter((a) => 2 * a.radius < n - Y).sort((a, f) => a.radius - f.radius), x = Math.min(...d.map((a) => 2 * a.radius)), l = k.map((a) => ({ text: c`Hole Ø${M(2 * a.radius)} below Ø${M(n)}`, value: 2 * a.radius, location: P(q(t, a.faces)), faces: a.faces, mark: W(t, a.faces) }));
  return l.length ? S(e, g, "exact", s, c`${l.length} of ${d.length} round holes below Ø${M(n)} (smallest Ø${M(x)}); ${i}`, l, { value: x, limit: n, unit: "mm" }) : S(e, g, "exact", "pass", c`${d.length} round holes, the smallest Ø${M(x)} (limit Ø${M(n)}).`, [], { value: x, limit: n, unit: "mm" });
}
function Te(e, t) {
  let n;
  if (t)
    t.body.faces.forEach((d, k) => {
      d.surface === "plane" && (!n || t.faceArea[k] > n.area) && (n = { n: [...d.normal], area: t.faceArea[k] });
    });
  else
    for (let d = 0; d < e.count; d++)
      (!n || e.area[d] > n.area) && (n = { n: X(e, d), area: e.area[d] });
  if (!n)
    return { offending: [] };
  const s = n.n, i = [], h = [], g = (d, k, x) => {
    const l = y(d, s);
    if (Math.abs(l) > 1 - 1e-6) {
      const a = y(k, s), f = i.find((o) => Math.abs(o.h - a) < 1e-6);
      f ? f.ids.push(x) : i.push({ h: a, ids: [x] });
      return;
    }
    Math.abs(l) > 1e-6 && h.push(x);
  };
  if (t)
    t.body.faces.forEach((d, k) => {
      d.surface === "plane" ? g([...d.normal], [...d.point], k) : d.surface === "cylinder" && d.axis ? Math.abs(y(B(d.axis.direction), s)) < 1 - 1e-6 && h.push(k) : t.faceTris[k].some((x) => Math.abs(y(X(e, x), s)) > 1e-3) && h.push(k);
    });
  else
    for (let d = 0; d < e.count; d++)
      e.area[d] > 1e-12 && g(X(e, d), K(e, d), d);
  i.sort((d, k) => d.h - k.h);
  for (const d of i.slice(1, -1))
    h.push(...d.ids);
  return i.length < 2 || h.length ? { offending: h } : { sheet: { axis: s, thickness: i[i.length - 1].h - i[0].h }, offending: h };
}
function nn(e, t, n) {
  const s = n ? "exact" : "mesh", i = c("Flat sheet"), { sheet: h, offending: g } = Te(e, n);
  if (!h) {
    const a = n ? g.slice(0, fe * 4).map((o) => ({ text: c`Face not perpendicular to the sheet (${n.body.faces[o].surface})`, location: P(q(n, [o])), faces: [o], mark: W(n, [o]) })) : g.length ? [{ text: c("Surface not perpendicular to the sheet"), location: P(K(e, g[0])), mark: { lines: [], triangles: J(e, g), points: [] } }] : [], f = c("Not a flat sheet of one thickness: a laser cuts straight through a sheet, so every face must be one of its two sides or perpendicular to them.");
    return [S("laser.sheet", i, s, "fail", f, a), U("laser.min-web", c("Minimum web"), s, c("Not a flat sheet.")), ...n ? [U("laser.min-hole", c("Hole size"), s, c("Not a flat sheet."))] : []];
  }
  const d = h.axis, k = Math.abs(d[0]) > j ? "X" : Math.abs(d[1]) > j ? "Y" : Math.abs(d[2]) > j ? "Z" : d.map((a) => M(a)).join(", "), x = [S("laser.sheet", i, s, "pass", c`A flat sheet ${M(h.thickness)} mm thick, normal along ${k}.`, [], { value: h.thickness, unit: "mm" })], l = t.minWallMm ?? h.thickness;
  return x.push(ie("laser.min-web", c("Minimum web"), e, l, n, { filter: (a) => Math.abs(y(X(e, a), d)) < 0.5, status: "warn", what: c("Webs between cuts") })), n && x.push(ze("laser.min-hole", n, Math.max(h.thickness, t.minWallMm ?? 0), "warn", c("holes smaller than the sheet thickness cut poorly."), d)), x;
}
const V = 1e-3;
function tn(e) {
  const t = (s, i) => Math.abs(y(s.direction, i.direction)) > 0.999999999 && C(L(v(i.origin, s.origin), s.direction)) < 1e-6, n = [];
  for (const s of e.cylinders.filter((i) => i.concave && !i.full)) {
    const i = e.cylinders.filter((h) => !h.concave && !h.full && h.radius > s.radius + V && t(s, h)).sort((h, g) => h.radius - g.radius)[0];
    i && n.push({ inner: s, outer: i, radius: s.radius, thickness: i.radius - s.radius, angleDeg: s.span / ce });
  }
  return n;
}
function an(e, t) {
  const n = [];
  return t.forEach((s, i) => {
    const h = /* @__PURE__ */ new Set([...s.inner.faces, ...s.outer.faces]);
    for (const g of e.edges) {
      if (g.kind !== "tangent")
        continue;
      const [d, k] = e.body.edges[g.index].faces, x = h.has(d) && !h.has(k) ? k : h.has(k) && !h.has(d) ? d : void 0;
      if (x === void 0 || e.body.faces[x].surface !== "plane" || n.some((u) => u.bend === i && u.face === x))
        continue;
      const l = e.body.faces[x].normal, a = g.point;
      let f = B(L(s.inner.direction, l));
      y(v(q(e, [x]), a), f) < 0 && (f = A(f, -1));
      let o = 0;
      for (const u of e.faceEdges[x]) {
        const r = e.body.edges[u].points;
        for (let p = 0; p + 2 < r.length; p += 3)
          o = Math.max(o, y(v([r[p], r[p + 1], r[p + 2]], a), f));
      }
      n.push({ bend: i, face: x, side: f, origin: a, straight: o });
    }
  }), n;
}
function sn(e, t, n, s) {
  const i = t.inner.direction, h = s === "max" ? t.inner.hMax : t.inner.hMin, g = s === "max" ? 1 : -1, d = (l) => g * (y(v(l, t.inner.origin), i) - h), k = (l) => y(v(l, n.origin), n.side);
  let x = 1 / 0;
  for (const l of e.faceEdges[n.face]) {
    const a = e.body.edges[l].points;
    for (let f = 0; f + 5 < a.length; f += 3) {
      const o = [a[f], a[f + 1], a[f + 2]], u = [a[f + 3], a[f + 4], a[f + 5]], r = k(o), p = k(u);
      let m = 0, b = 1;
      if (Math.abs(p - r) < 1e-12) {
        if (r < -V || r > t.thickness + V)
          continue;
      } else {
        const T = (-V - r) / (p - r), O = (t.thickness + V - r) / (p - r);
        if (m = Math.max(0, Math.min(T, O)), b = Math.min(1, Math.max(T, O)), m > b)
          continue;
      }
      const $ = d(o), w = d(u), R = $ + (w - $) * m, E = $ + (w - $) * b, z = Math.min(R, E);
      Math.max(R, E) <= V || (x = Math.min(x, Math.max(z, 0)));
    }
  }
  return x;
}
function on(e, t, n) {
  const s = c("Sheet metal"), i = c("Bend radius"), h = c("Flange length"), g = c("Bend relief");
  if (!n)
    return [
      U("sheet.sheet", s, "mesh", c("Bends need the exact B-rep.")),
      U("sheet.bend-radius", i, "mesh", c("Bends need the exact B-rep.")),
      U("sheet.flange", h, "mesh", c("Bends need the exact B-rep.")),
      U("sheet.relief", g, "mesh", c("Bends need the exact B-rep."))
    ];
  const d = tn(n);
  if (!d.length) {
    const { sheet: w } = Te(e, n);
    return w ? [
      S("sheet.sheet", s, "exact", "pass", c`A flat sheet ${M(w.thickness)} mm thick, without bends.`, [], { value: w.thickness, unit: "mm" }),
      S("sheet.bend-radius", i, "exact", "pass", c("No bends.")),
      S("sheet.flange", h, "exact", "pass", c("No bends.")),
      S("sheet.relief", g, "exact", "pass", c("No bends."))
    ] : [
      S("sheet.sheet", s, "exact", "fail", c("Not a sheet-metal part: no bends (a pair of cylinders on one axis, the outer one sheet thickness larger) and not a flat sheet of one thickness.")),
      U("sheet.bend-radius", i, "exact", c("Not a sheet-metal part.")),
      U("sheet.flange", h, "exact", c("Not a sheet-metal part.")),
      U("sheet.relief", g, "exact", c("Not a sheet-metal part."))
    ];
  }
  const k = Math.min(...d.map((w) => w.thickness)), x = Math.max(...d.map((w) => w.thickness)), l = [];
  if (x - k > V) {
    const w = d.filter((R) => R.thickness - k > V).map((R) => ({ text: c`Bend ${M(R.thickness)} mm thick`, value: R.thickness, location: P(q(n, R.outer.faces)), faces: [...R.inner.faces, ...R.outer.faces], mark: W(n, [...R.inner.faces, ...R.outer.faces]) }));
    l.push(S("sheet.sheet", s, "exact", "fail", c`The bends are not one sheet thickness: from ${M(k)} to ${M(x)} mm.`, w, { value: x, unit: "mm" }));
  } else
    l.push(S("sheet.sheet", s, "exact", "pass", c`A sheet ${M(k)} mm thick with ${d.length} bends.`, [], { value: k, unit: "mm" }));
  const a = t.minBendRadiusRatio * k, f = d.filter((w) => w.radius < a - Y), o = Math.min(...d.map((w) => w.radius)), u = f.map((w) => ({ text: c`Bend of ${M(w.angleDeg)}° with inner radius ${M(w.radius)} mm`, value: w.radius, location: P(q(n, w.inner.faces)), faces: w.inner.faces, mark: W(n, w.inner.faces) }));
  l.push(u.length ? S("sheet.bend-radius", i, "exact", "fail", c`${u.length} of ${d.length} bends tighter than R${M(a)} (${M(t.minBendRadiusRatio)} × ${M(k)} mm thickness), as tight as R${M(o)}; the outside of the bend can crack.`, u, { value: o, limit: a, unit: "mm" }) : S("sheet.bend-radius", i, "exact", "pass", c`${d.length} bends, the tightest R${M(o)} (limit R${M(a)}, ${M(t.minBendRadiusRatio)} × thickness).`, [], { value: o, limit: a, unit: "mm" }));
  const r = an(n, d), p = t.minFlangeThicknesses * k, m = [];
  for (const w of r) {
    const R = d[w.bend], E = w.straight + R.radius + R.thickness, z = m.find((D) => D.bend === w.bend && y(D.leg.side, w.side) > j);
    z ? E > z.length && (z.length = E, z.leg = w) : m.push({ bend: w.bend, length: E, leg: w });
  }
  if (!m.length)
    l.push(S("sheet.flange", h, "exact", "info", c("No flat legs found next to the bends.")));
  else {
    const w = m.filter((z) => z.length < p - Y).sort((z, D) => z.length - D.length), R = Math.min(...m.map((z) => z.length)), E = w.map((z) => ({ text: c`Flange ${M(z.length)} mm from the outside of the bend`, value: z.length, location: P(N(z.leg.origin, A(z.leg.side, z.leg.straight / 2))), faces: [z.leg.face], mark: W(n, [z.leg.face]) }));
    l.push(E.length ? S("sheet.flange", h, "exact", "fail", c`${E.length} of ${m.length} flanges shorter than ${M(p)} mm (${M(t.minFlangeThicknesses)} × thickness), the shortest ${M(R)} mm; it will not sit on the press-brake die.`, E, { value: R, limit: p, unit: "mm" }) : S("sheet.flange", h, "exact", "pass", c`${m.length} flanges, the shortest ${M(R)} mm from the outside of its bend (limit ${M(p)} mm).`, [], { value: R, limit: p, unit: "mm" }));
  }
  const b = [];
  let $ = 1 / 0;
  return d.forEach((w, R) => {
    for (const E of ["min", "max"]) {
      let z = 1 / 0, D;
      for (const I of r.filter((F) => F.bend === R)) {
        const F = sn(n, w, I, E);
        F < z && (z = F, D = I);
      }
      if (!D || z === 1 / 0 || ($ = Math.min($, z), z >= w.thickness - V))
        continue;
      const T = N(w.inner.origin, A(w.inner.direction, E === "max" ? w.inner.hMax : w.inner.hMin)), O = N(D.origin, A(w.inner.direction, y(v(T, D.origin), w.inner.direction)));
      b.push({ text: z < V ? c("No bend relief: the leg goes on past the end of the bend") : c`Bend relief ${M(z)} mm wide`, value: z, location: P(O), faces: [D.face], mark: { ...W(n, w.inner.faces), points: [...O] } });
    }
  }), l.push(b.length ? S("sheet.relief", g, "exact", "warn", c`${b.length} bend ends where a leg goes on past the bend without a relief at least ${M(k)} mm wide (the sheet thickness) and reaching ${M(k)} mm into the leg; the sheet tears or bulges there.`, b, { value: $, limit: k, unit: "mm" }) : S("sheet.relief", g, "exact", "pass", $ === 1 / 0 ? c("Every bend runs the full width of its legs.") : c`Every bend end next to material has a relief at least ${M(k)} mm wide.`, [], { limit: k, unit: "mm" })), l;
}
function rn(e, t, n) {
  const s = c("Draft angle"), i = n ? "exact" : "mesh", h = ve[t.pullAxis], g = t.minDraftDeg, d = { limit: g, unit: "deg" };
  if (g <= 0)
    return S("mold.draft", s, i, "info", c("No minimum draft set."), [], d);
  const k = /* @__PURE__ */ new Map();
  let x = 0, l = 90, a = 90;
  for (let o = 0; o < e.count; o++) {
    if (e.area[o] <= 1e-12)
      continue;
    const u = n ? n.body.mesh.faceOf[o] : -1, r = K(e, o), p = (n ? de(n.body, u, me(n.body, u, r)) : void 0) ?? X(e, o), m = Math.asin(Math.min(1, Math.abs(y(p, h)))) / ce;
    if (a = Math.min(a, m), m >= g - 1e-9)
      continue;
    const b = k.get(u) ?? { tris: [], area: 0, least: 90 };
    b.tris.push(o), b.area += e.area[o], b.least = Math.min(b.least, m), k.set(u, b), x += e.area[o], l = Math.min(l, m);
  }
  const f = [];
  for (const [o, u] of k)
    if (n) {
      if (u.area < 1e-6)
        continue;
      f.push({ text: c`${M(u.area)} mm² of this face (${n.body.faces[o].surface}) has ${M(u.least)}° draft, below ${M(g)}°`, value: u.least, location: P(q(n, [o])), faces: [o], mark: { lines: n.faceEdges[o].map((r) => ae(n, r)), triangles: J(e, u.tris), points: [] } });
    } else
      f.push({ text: c`${M(u.area)} mm² of surface with ${M(u.least)}° draft, below ${M(g)}°`, value: u.least, location: P(K(e, u.tris[0])), mark: { lines: [], triangles: J(e, u.tris), points: [] } });
  return f.sort((o, u) => (o.value ?? 0) - (u.value ?? 0)), f.length ? S("mold.draft", s, i, "fail", c`${M(x)} mm² of surface has less than ${M(g)}° draft along ${t.pullAxis} (as little as ${M(l)}°), in ${f.length} places; add draft so the part ejects.`, f, { ...d, value: l }) : S("mold.draft", s, i, "pass", c`Every face has at least ${M(g)}° draft along ${t.pullAxis}; the least ${M(a)}°.`, [], { ...d, value: a });
}
function $e(e) {
  const t = [...e].sort((i, h) => i.thickness - h.thickness), n = t.reduce((i, h) => i + h.weight, 0);
  let s = 0;
  for (const i of t)
    if (s += i.weight, s >= n / 2)
      return i.thickness;
  return t.length ? t[t.length - 1].thickness : NaN;
}
function cn(e, t, n) {
  const s = c("Wall uniformity"), i = n ? "exact" : "mesh", h = t.wallVariation, g = t.maxWallMm ?? 4, d = [];
  Ae(e, 1 / 0, { model: n, collect: d, budget: ye / 2 });
  const k = d.filter((m) => Number.isFinite(m.thickness) && m.thickness > 0);
  if (!k.length)
    return S("mold.wall-uniformity", s, i, "info", c("No opposite wall found within the part."), [], { unit: "mm" });
  const x = $e(k), l = Math.min(...k.map((m) => m.thickness)), a = Math.max(...k.map((m) => m.thickness)), f = [], o = Math.max(2 * x, e.diagonal / 50);
  for (const m of k) {
    const b = n ? n.body.mesh.faceOf[m.tri] : -1, $ = n ? f.find((w) => w.key === b) : f.find((w) => C(v(w.centre, m.from)) < o);
    $ ? $.samples.push(m) : f.push({ key: b, samples: [m], centre: m.from });
  }
  const u = [];
  for (const m of f) {
    const b = $e(m.samples), $ = b / x - 1, w = b > g + 1e-9, R = Math.abs($) > h + 1e-9;
    if (!w && !R)
      continue;
    const E = [...m.samples].sort((O, I) => Math.abs(I.thickness - x) - Math.abs(O.thickness - x))[0], z = w ? c`thicker than the ${M(g)} mm maximum` : $ > 0 ? c`${M(100 * $)} % thicker than nominal` : c`${M(-100 * $)} % thinner than nominal`, D = c`Wall ${M(b)} mm against ${M(x)} mm nominal: ${z}`, T = { lines: [[...E.from, ...E.to]], points: [...E.from] };
    u.push({
      text: D,
      value: b,
      location: P(n ? q(n, [m.key]) : m.centre),
      ...n ? { faces: [m.key] } : {},
      mark: n ? W(n, [m.key], T) : { ...T, triangles: J(e, [...new Set(m.samples.map((O) => O.tri))]) }
    });
  }
  u.sort((m, b) => Math.abs((b.value ?? x) - x) - Math.abs((m.value ?? x) - x));
  const r = { value: x, unit: "mm" }, p = c`nominal ${M(x)} mm (median of ${k.length} samples), from ${M(l)} to ${M(a)} mm`;
  return u.length ? S("mold.wall-uniformity", s, i, "warn", c`Walls are uneven: ${p}; ${u.length} regions differ by more than ${M(100 * h)} % or exceed ${M(g)} mm, which risks sink marks, voids and warping.`, u, r) : S("mold.wall-uniformity", s, i, "pass", c`Walls are even: ${p}, within ${M(100 * h)} % and at most ${M(g)} mm.`, [], r);
}
function ln(e, t) {
  const n = [];
  n.push(e.topology.watertight ? S("fdm.watertight", c("Watertight mesh"), "mesh", "pass", c("Closed, manifold mesh.")) : S("fdm.watertight", c("Watertight mesh"), "mesh", "fail", c`${e.topology.openEdges} open, ${e.topology.nonManifoldEdges} non-manifold edges`));
  const s = e.current, i = e.orientations?.[0];
  if (s && i) {
    const h = s.overhangs.map((d) => ({ text: c`${M(d.areaMm2)} mm² overhang up to ${M(d.maxOverhangDeg)}°${d.spanMm !== void 0 ? c` (bridge ${M(d.spanMm)} mm)` : ""}`, value: d.areaMm2, location: P(A(N(d.bboxMin, d.bboxMax), 0.5)), mark: { lines: [hn(d.bboxMin, d.bboxMax)], triangles: [], points: [] } }));
    n.push(S("fdm.overhangs", c("Overhangs as modelled"), "mesh", s.unsupportedAreaMm2 > 0 ? "warn" : "pass", s.unsupportedAreaMm2 > 0 ? c`${M(s.unsupportedAreaMm2)} mm² unsupported steeper than ${M(t.maxOverhangDeg)}° in ${s.overhangRegions} regions.` : c`No unsupported overhang steeper than ${M(t.maxOverhangDeg)}°.`, h, { value: s.unsupportedAreaMm2, unit: "mm2" }));
    const g = Math.abs(i.rotation.deg) < 1e-9 ? c("as modelled") : c`rotate ${M(i.rotation.deg)}° about ${i.rotation.axis[0] ? "X" : i.rotation.axis[1] ? "Y" : "Z"}`;
    n.push(S("fdm.orientation", c("Print orientation"), "mesh", i.fitsBed ? i.unsupportedAreaMm2 > 0 ? "warn" : "pass" : "fail", i.fitsBed ? c`Best: ${i.label ?? ""} up (${g}), ${M(i.unsupportedAreaMm2)} mm² unsupported.` : c`Does not fit the ${t.bedSizeMm.x} × ${t.bedSizeMm.y} × ${t.bedSizeMm.z} mm bed in any axis orientation.`)), (i.bedContactLow || i.tipRisk) && n.push(S("fdm.bed-contact", c("Bed adhesion"), "mesh", "warn", i.tipRisk ? c("Tall part on a small base may tip") : c("Small bed contact area")));
  }
  return n;
}
const hn = (e, t) => {
  const n = (s, i, h) => [s ? t[0] : e[0], i ? t[1] : e[1], h ? t[2] : e[2]];
  return [n(0, 0, 0), n(1, 0, 0), n(1, 1, 0), n(0, 1, 0), n(0, 0, 0), n(0, 0, 1), n(1, 0, 1), n(1, 1, 1), n(0, 1, 1), n(0, 0, 1)].flat();
};
function dn(e, t = {}) {
  const n = Pe(t), s = e.meshes.filter((g) => !g.reference && !g.hole && g.indices.length > 0 && (!e.bodies?.length || e.bodies.includes(g.id))), i = e.bodies?.filter((g) => !e.meshes.some((d) => d.id === g)) ?? [];
  if (i.length)
    throw new RangeError(c`Unknown object id: ${i[0]}`);
  const h = s.map((g) => {
    const d = n.exact ? e.exact?.bodies.find((u) => u.id === g.id) : void 0, k = e.exact?.failures.find((u) => u.id === g.id), x = d ? void 0 : n.exact ? k ? c`no exact B-rep: ${k.message}` : e.exactUnavailable ? c`exact kernel unavailable: ${e.exactUnavailable}` : c("no exact B-rep for this body") : c("exact geometry not requested"), l = d ? _e(d) : void 0, f = l ? l.surface : Re(g.positions, g.indices), o = [];
    if (n.process === "fdm") {
      const u = De([g], { nozzleMm: n.nozzleMm, minWallMm: n.minWallMm ?? 2 * n.nozzleMm, maxOverhangDeg: n.maxOverhangDeg, maxBridgeMm: n.maxBridgeMm, bedSizeMm: n.bedSizeMm }).bodies[0], r = n.minWallMm ?? 2 * n.nozzleMm;
      if (l)
        o.push(ie("fdm.min-wall", c("Minimum wall thickness"), f, r, l));
      else {
        const p = u.minWall, m = p.violations.map((b) => ({ text: c`${M(b.thicknessMm)} mm thick (limit ${M(r)} mm)`, value: b.thicknessMm, location: b.location, mark: { lines: [], triangles: [], points: [...b.location] } }));
        o.push(p.thinnestMm === null ? S("fdm.min-wall", c("Minimum wall thickness"), "mesh", "info", c("No opposite wall found within the part.")) : S("fdm.min-wall", c("Minimum wall thickness"), "mesh", m.length ? "fail" : "pass", m.length ? c`Walls as thin as ${M(p.thinnestMm)} mm, below ${M(r)} mm (${p.sampleCount} samples).` : c`Walls are at least ${M(r)} mm; thinnest ${M(p.thinnestMm)} mm (${p.sampleCount} samples).`, m, { value: p.thinnestMm, limit: r, unit: "mm" }));
      }
      o.push(l ? ze("fdm.min-hole", l, n.minHoleMm, "fail", c("they print undersized or close up.")) : U("fdm.min-hole", c("Hole size"), "mesh", c("Hole diameters need the exact B-rep."))), o.push(...ln(u, n));
    } else n.process === "cnc" ? (o.push(l ? Ke(l, n) : en(f, n)), o.push(l ? Qe(l, n) : U("cnc.pocket-depth", c("Pocket depth"), "mesh", c("Pocket floors and walls need the exact B-rep."))), o.push(l ? Ze(l, n) : U("cnc.dogbones", c("Dogbones"), "mesh", c("Corner radii need the exact B-rep; the mesh check lists sharp internal corners."))), o.push(ke(f, n, l)), o.push(ie("cnc.min-wall", c("Minimum wall thickness"), f, n.minWallMm ?? 0.8, l))) : n.process === "molding" ? (o.push(rn(f, n, l)), o.push(ke(f, n, l, !0)), o.push(ie("mold.min-wall", c("Minimum wall thickness"), f, n.minWallMm ?? 0.8, l)), o.push(cn(f, n, l))) : n.process === "sheet-metal" ? o.push(...on(f, n, l)) : o.push(...nn(f, n, l));
    return o.push(l ? Ye(l, n) : U("edges.radius", c("Edge radius"), "mesh", c("Fillet radii and sharp edges need the exact B-rep."))), { id: g.id, name: g.name, geometry: l ? "exact" : "mesh", ...x ? { reason: x } : {}, checks: o };
  });
  return {
    version: Be,
    process: n.process,
    settings: n,
    bodies: h,
    ...e.kernel && h.some((g) => g.geometry === "exact") ? { kernel: e.kernel } : {},
    disclaimer: c("Design screening against rules of thumb, not a quote or a guarantee that the part can be made. Wall thickness is sampled; exact checks use the B-rep, mesh checks the tessellation.")
  };
}
export {
  fe as MAX_MANUFACTURING_FINDINGS,
  _e as buildExactModel,
  dn as checkManufacturing,
  Ve as edgeBreaks,
  Ee as edgeMark,
  q as faceCentre,
  W as faceMark
};
