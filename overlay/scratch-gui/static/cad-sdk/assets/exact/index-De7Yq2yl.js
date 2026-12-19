var wf = Object.defineProperty;
var xf = (e, t, n) => t in e ? wf(e, t, { enumerable: !0, configurable: !0, writable: !0, value: n }) : e[t] = n;
var Ve = (e, t, n) => xf(e, typeof t != "symbol" ? t + "" : t, n);
import { B as io, t as $, C as Tr, E as hi, F as Rt, G as jn, H as ys, J as xn, K as Mf, L as vf, O as kn, P as Ps, Q as di, R as Vi, T as cr, U as ss, V as So, W as Xn, X as Ar, Y as vc, Z as $f, _ as $c, $ as Ec, a0 as Ef, a1 as Xi, a2 as Sf, a3 as Tf, a4 as pi, a5 as Sc, a6 as Tc, a7 as Ac, a8 as Ir, a9 as zt, aa as Vo, ab as Ic, ac as Af, ad as kc, ae as _s, af as Jo, ag as Zs, ah as Cs, ai as kr, aj as If, ak as kf, al as Nf, am as Pf, an as mi, u as Vt, ao as _f, ap as Hn, aq as Cf, ar as Oo, as as Os, at as gi, au as Of, av as Ff, aw as Rf, ax as Df, ay as zf, az as Nc, aA as Hi, aB as Ze, aC as Ki, aD as Lf, aE as Bf, aF as Uf, aG as Gf, aH as jf, aI as Vf, aJ as Nr, aK as Xf, aL as Hf, aM as Kf, aN as lr, A as Wf, aO as Yf, aP as Zf, aQ as qf, aR as bi, aS as ge, aT as yi, aU as Jf, aV as Qf, aW as qs, aX as Wi, aY as Pc, aZ as Yi, a_ as eu, a$ as tu, b0 as Zi, b1 as Rn, b2 as rs, b3 as qi, b4 as nu, b5 as ou, b6 as su, f as ru } from "../geometry.worker-BseGk5Fv.js";
const iu = 1, fr = 1e-6, is = (e) => [...e.matchAll(/'((?:[^']|'')*)'/g)].map((t) => t[1].replace(/''/g, "'"));
function au(e) {
  const t = /HEADER\s*;([\s\S]*?)ENDSEC\s*;/i.exec(e.slice(0, 65536))?.[1] ?? "", n = (l) => new RegExp(`${l}\\s*\\(([\\s\\S]*?)\\)\\s*;`, "i").exec(t)?.[1], o = n("FILE_DESCRIPTION"), s = n("FILE_NAME"), r = n("FILE_SCHEMA"), i = s ? is(s) : [], a = o ? is(o) : [], c = (l, h) => h && h.trim() ? { [l]: h.trim().slice(0, 200) } : {}, f = s ? [...s.matchAll(/\(([^()]*)\)/g)].map((l) => l[0]) : [], u = s ? is(s.replace(/\([^()]*\)/g, "")) : [];
  return {
    schema: r ? is(r).map((l) => l.trim()).filter(Boolean) : [],
    ...c("description", a[0]),
    ...c("name", i[0]),
    ...c("timestamp", i[1]),
    ...f.length >= 2 ? { ...c("preprocessor", u[2]), ...c("originatingSystem", u[3]) } : {}
  };
}
const No = (e, t) => e.map((n, o) => n - t[o]), as = (e, t) => e[0] * t[0] + e[1] * t[1] + e[2] * t[2], Ji = (e, t) => [e[1] * t[2] - e[2] * t[1], e[2] * t[0] - e[0] * t[2], e[0] * t[1] - e[1] * t[0]];
function cu(e, t) {
  const n = (s) => [t.positions[3 * s], t.positions[3 * s + 1], t.positions[3 * s + 2]];
  let o = 1 / 0;
  for (let s = 0; s < t.indices.length; s += 3) {
    const r = [n(t.indices[s]), n(t.indices[s + 1]), n(t.indices[s + 2])], i = Ji(No(r[1], r[0]), No(r[2], r[0])), a = Math.hypot(...i);
    if (a < 1e-18)
      continue;
    let c = !0;
    for (let f = 0; f < 3; f++) {
      const u = r[f], l = No(r[(f + 1) % 3], u), h = No([...e], u);
      as(Ji(l, h), i) < 0 && (c = !1);
      const d = Math.max(0, Math.min(1, as(h, l) / (as(l, l) || 1)));
      o = Math.min(o, Math.hypot(...h.map((p, m) => p - d * l[m])));
    }
    c && (o = Math.min(o, Math.abs(as(No([...e], r[0]), i)) / a));
  }
  return o;
}
const Nt = (e) => {
  const t = Number(e);
  return Number.isFinite(t) ? t : NaN;
};
function lu(e, t = { maxLoops: 16, maxPoints: 256 }) {
  const n = io(e.properties.get("Geometry")?.element, "GeometryList");
  if (!n)
    return { problem: $("the sketch has no geometry") };
  const o = [], s = [], r = /* @__PURE__ */ new Set();
  for (const l of Tr(n, "Geometry")) {
    const h = l.attributes.type ?? "";
    if (!(io(l, "Construction")?.attributes.value === "1" || /1.$/.test(Tr(io(l, "GeoExtensions"), "GeoExtension").find((p) => p.attributes.type === "Sketcher::SketchGeometryExtension")?.attributes.geometryModeFlags ?? "") || h === "Part::GeomPoint"))
      if (h === "Part::GeomLineSegment") {
        const p = io(l, "LineSegment");
        if (!p) {
          r.add(h);
          continue;
        }
        const m = [Nt(p.attributes.StartX), Nt(p.attributes.StartY)], b = [Nt(p.attributes.EndX), Nt(p.attributes.EndY)];
        if ([...m, ...b].some(Number.isNaN))
          return { problem: $("a line of the sketch has no valid ends") };
        if (Math.hypot(b[0] - m[0], b[1] - m[1]) < 1e-9)
          continue;
        o.push({ a: m, b, bulge: 0 });
      } else if (h === "Part::GeomArcOfCircle" || h === "Part::GeomCircle") {
        const p = io(l, h === "Part::GeomCircle" ? "Circle" : "ArcOfCircle");
        if (!p) {
          r.add(h);
          continue;
        }
        const m = [Nt(p.attributes.CenterX), Nt(p.attributes.CenterY)], b = Nt(p.attributes.Radius), g = Nt(p.attributes.NormalZ), x = Nt(p.attributes.AngleXU) || 0;
        if (m.some(Number.isNaN) || !(b > 0))
          return { problem: $("an arc of the sketch has no valid centre or radius") };
        if (Math.abs(Nt(p.attributes.NormalX) || 0) > 1e-9 || Math.abs(Nt(p.attributes.NormalY) || 0) > 1e-9 || !(Math.abs(g) > 0.999999))
          return { problem: $("an arc of the sketch does not lie in the sketch plane") };
        if (h === "Part::GeomCircle") {
          s.push({ kind: "circle", center: m, radius: b });
          continue;
        }
        const w = g > 0 ? 1 : -1, v = Nt(p.attributes.StartAngle), M = Nt(p.attributes.EndAngle);
        if (Number.isNaN(v) || Number.isNaN(M))
          return { problem: $("an arc of the sketch has no valid angles") };
        let A = M - v;
        for (; A <= 0; )
          A += 2 * Math.PI;
        for (; A > 2 * Math.PI; )
          A -= 2 * Math.PI;
        const T = (y) => {
          const S = x + w * y;
          return [m[0] + b * Math.cos(S), m[1] + b * Math.sin(S)];
        };
        o.push({ a: T(v), b: T(v + A), bulge: w * Math.tan(A / 4) });
      } else
        r.add(h.replace(/^Part::Geom/, ""));
  }
  if (r.size)
    return { problem: $`the sketch has geometry CrispCAD does not replay (${[...r].join(", ")})` };
  const a = 1e-6 * Math.max(1, ...o.flatMap((l) => [...l.a, ...l.b].map(Math.abs))), c = [...s], f = new Array(o.length).fill(!1), u = (l, h) => Math.hypot(l[0] - h[0], l[1] - h[1]) <= a;
  for (let l = 0; l < o.length; l++) {
    if (f[l])
      continue;
    f[l] = !0;
    const h = [o[l].a], d = [o[l].bulge];
    let p = o[l].b;
    for (let m = 0; !u(p, h[0]); m++) {
      if (m > o.length)
        return { problem: $("the sketch outline does not close") };
      const b = [];
      for (let w = 0; w < o.length; w++)
        !f[w] && (u(o[w].a, p) || u(o[w].b, p)) && b.push(w);
      if (b.length !== 1)
        return { problem: b.length ? $("the sketch outline branches (more than two sides meet at a point)") : $("the sketch outline does not close") };
      const g = b[0], x = o[g];
      f[g] = !0, u(x.a, p) ? (h.push(x.a), d.push(x.bulge), p = x.b) : (h.push(x.b), d.push(x.bulge ? -x.bulge : 0), p = x.a);
    }
    if (h.length < 2 || h.length === 2 && d.every((m) => m === 0))
      return { problem: $("the sketch outline does not enclose an area") };
    if (h.length > t.maxPoints)
      return { problem: $`a sketch outline has more than ${t.maxPoints} corners` };
    c.push({ kind: "outline", points: h, bulges: d });
  }
  for (const l of c)
    if (l.kind === "outline") {
      for (let h = 0; h < l.points.length; h++)
        for (let d = h + 1; d < l.points.length; d++)
          if (u(l.points[h], l.points[d]))
            return { problem: $("the sketch outline touches itself") };
    }
  return c.length ? c.length > t.maxLoops ? { problem: $`the sketch has more than ${t.maxLoops} closed outlines` } : { loops: c } : { problem: $("the sketch has no closed outline") };
}
function fu(e) {
  if (e.kind === "circle")
    return Array.from({ length: 48 }, (n, o) => [e.center[0] + e.radius * Math.cos(o * Math.PI / 24), e.center[1] + e.radius * Math.sin(o * Math.PI / 24)]);
  const t = [];
  return e.points.forEach((n, o) => {
    t.push(n);
    const s = e.points[(o + 1) % e.points.length], r = e.bulges[o];
    r && t.push([(n[0] + s[0] + (s[1] - n[1]) * r) / 2, (n[1] + s[1] - (s[0] - n[0]) * r) / 2]);
  }), t;
}
const uu = ([e, t], n) => {
  let o = !1;
  for (let s = 0, r = n.length - 1; s < n.length; r = s++) {
    const [i, a] = n[s], [c, f] = n[r];
    a > t != f > t && e < i + (t - a) * (c - i) / (f - a) && (o = !o);
  }
  return o;
}, hu = (e) => Math.abs(e.reduce((t, [n, o], s) => {
  const [r, i] = e[(s + 1) % e.length];
  return t + n * i - r * o;
}, 0) / 2);
function du(e) {
  const t = e.map(fu), n = t.map(hu), o = (a) => e[a].kind === "circle" ? [e[a].center[0] + e[a].radius, e[a].center[1]] : t[a][0], s = e.map((a, c) => e.map((f, u) => u).filter((f) => f !== c && n[f] > n[c] && uu(o(c), t[f]))), r = s.map((a) => a.length), i = /* @__PURE__ */ new Map();
  return e.forEach((a, c) => {
    r[c] % 2 === 0 && i.set(c, [a]);
  }), e.forEach((a, c) => {
    if (r[c] % 2 === 0)
      return;
    const f = s[c].filter((u) => r[u] === r[c] - 1).sort((u, l) => n[u] - n[l])[0];
    i.get(f)?.push(a);
  }), [...i.values()];
}
const pu = /^(App::(Origin|Line|Plane|Point)|Part::Datum|PartDesign::(Plane|Line|Point|CoordinateSystem|ShapeBinder|SubShapeBinder))/, ws = /* @__PURE__ */ new Set(["App::Part", "App::DocumentObjectGroup", "App::DocumentObjectGroupPython"]), mu = /* @__PURE__ */ new Set(["mm", "cm", "m", "in", "deg", "rad"]), Pr = (e, t) => [
  e[3] * t[0] + e[0] * t[3] + e[1] * t[2] - e[2] * t[1],
  e[3] * t[1] - e[0] * t[2] + e[1] * t[3] + e[2] * t[0],
  e[3] * t[2] + e[0] * t[1] - e[1] * t[0] + e[2] * t[3],
  e[3] * t[3] - e[0] * t[0] - e[1] * t[1] - e[2] * t[2]
], wi = (e, t) => {
  const n = Pr(Pr(e, [t[0], t[1], t[2], 0]), [-e[0], -e[1], -e[2], e[3]]);
  return [n[0], n[1], n[2]];
};
function Ht(e, t) {
  const n = wi(e.rotation, t.position);
  return { position: [n[0] + e.position[0], n[1] + e.position[1], n[2] + e.position[2]], rotation: Pr(e.rotation, t.rotation) };
}
function gu(e) {
  const t = [-e.rotation[0], -e.rotation[1], -e.rotation[2], e.rotation[3]];
  return { position: wi(t, [-e.position[0], -e.position[1], -e.position[2]]), rotation: t };
}
const _0 = (e) => e.position.every((t) => Math.abs(t) < 1e-12) && Math.abs(Math.abs(e.rotation[3]) - 1) < 1e-12;
function bu(e, t) {
  let n = e.replace(/[^A-Za-z0-9_]/g, "_").replace(/^[^A-Za-z]+/, "").slice(0, 36) || "p";
  (mu.has(n) || ["constructor", "prototype"].includes(n)) && (n = `${n}_`);
  let o = n;
  for (let s = 2; t.has(o); s++)
    o = `${n.slice(0, 34)}_${s}`;
  return t.add(o), o;
}
const yu = { "": { unit: "scalar", factor: 1 }, mm: { unit: "mm", factor: 1 }, cm: { unit: "mm", factor: 10 }, m: { unit: "mm", factor: 1e3 }, in: { unit: "mm", factor: 25.4 }, '"': { unit: "mm", factor: 25.4 }, ft: { unit: "mm", factor: 304.8 }, "°": { unit: "deg", factor: 1 }, deg: { unit: "deg", factor: 1 }, rad: { unit: "deg", factor: 180 / Math.PI } };
function wu(e) {
  const t = /^=?\s*([-+]?(?:\d+\.?\d*|\.\d+)(?:[eE][-+]?\d+)?)\s*(mm|cm|m|in|"|ft|°|deg|rad)?\s*$/.exec(e.trim());
  if (!t)
    return;
  const n = yu[t[2] ?? ""];
  return { value: Number(t[1]) * n.factor, unit: n.unit };
}
function xu(e) {
  const t = [], n = /* @__PURE__ */ new Map(), o = [], s = /* @__PURE__ */ new Set(), r = (i, a, c, f) => {
    const u = bu(a, s);
    t.push({ name: u, source: `${i.label}.${a}`, value: c, unit: f });
    for (const l of /* @__PURE__ */ new Set([i.name, i.label]))
      for (const h of [`${l}.${a}`, `<<${l}>>.${a}`])
        n.set(h, u);
  };
  for (const i of e.objects)
    if (i.type === "Spreadsheet::Sheet") {
      const a = io(i.properties.get("cells")?.element, "Cells"), c = [];
      for (const f of Tr(a, "Cell")) {
        const u = f.attributes.alias, l = f.attributes.content ?? "", h = f.attributes.address ?? "";
        if (!u)
          continue;
        const d = i.properties.get(u) ?? i.properties.get(h);
        let p = xn(d), m = /Length|Distance/.test(d?.type ?? "") ? "mm" : /Angle/.test(d?.type ?? "") ? "deg" : "scalar";
        const b = wu(l);
        if (p === void 0 && b ? (p = b.value, m = b.unit) : b && m === "scalar" && (m = b.unit), p === void 0) {
          c.push(u);
          continue;
        }
        r(i, u, p, m);
      }
      c.length && o.push($`${i.label}: ${c.length} aliased cells hold no number and were not made parameters (${c.slice(0, 6).join(", ")}).`);
    } else if (i.type === "App::VarSet")
      for (const a of i.properties.values()) {
        if (["Label", "Label2", "ExpressionEngine", "Visibility"].includes(a.name) || !/Float|Length|Distance|Angle|Integer|Quantity|Percent/.test(a.type))
          continue;
        const c = xn(a);
        c !== void 0 && r(i, a.name, c, /Length|Distance/.test(a.type) ? "mm" : /Angle/.test(a.type) ? "deg" : "scalar");
      }
  return { params: t, refs: n, notes: o };
}
function _c(e, t, n) {
  let o = "", s = e.trim(), r = !1;
  const i = /^(<<[^>]{1,120}>>|[A-Za-z_][A-Za-z0-9_]*)\.([A-Za-z_][A-Za-z0-9_]*)/;
  for (; s.length; ) {
    let a;
    if (a = /^\s+/.exec(s)) {
      o += " ", s = s.slice(a[0].length);
      continue;
    }
    if (a = i.exec(s)) {
      const c = t.get(`${a[1]}.${a[2]}`);
      if (!c)
        return;
      o += c, r = !0, s = s.slice(a[0].length);
      continue;
    }
    if (a = /^((?:\d+\.?\d*|\.\d+)(?:[eE][-+]?\d+)?)\s*(mm|cm|m|in|deg|°|rad)?(?![A-Za-z_])/.exec(s)) {
      o += a[2] ? `${a[1]} ${a[2] === "°" ? "deg" : a[2]}` : a[1], s = s.slice(a[0].length);
      continue;
    }
    if (a = /^[-+*/()]/.exec(s)) {
      o += a[0], s = s.slice(1);
      continue;
    }
    return;
  }
  if (r)
    return o.replace(/\s+/g, " ").trim();
}
function ur(e, t, n, o) {
  const s = xn(e.properties.get(t)) ?? 0, r = di(e).get(t);
  if (r === void 0)
    return { value: s };
  const i = _c(r, n);
  return i ? { value: s, expression: i } : { value: s, unbound: r };
}
function Mu(e, t, n) {
  const o = ys(t.properties.get("Shape")), s = t.type, r = ys(t.properties.get("AddSubShape")), i = /^PartDesign::(Pocket|Groove|Hole|Subtractive)/.test(s) ? "subtract" : /^PartDesign::(Pad|Revolution|Additive|Loft|Pipe|Helix)/.test(s) ? "union" : void 0, a = r && i ? { tool: { shape: r, operation: i } } : {};
  if (s === "PartDesign::Pad" || s === "PartDesign::Pocket") {
    const c = Vi(t.properties.get("Profile")), f = c ? e.byName.get(c.object) : void 0, u = jn(f?.properties.get("Placement")) ?? Rt;
    let l;
    const h = f ? f.type !== "Sketcher::SketchObject" ? { problem: $`its profile is a ${f.type}, not a sketch` } : c.subs.some((T) => T) ? { problem: $("it uses only some faces of its sketch") } : lu(f) : { problem: $("its profile is missing") };
    Math.abs(xn(t.properties.get("TaperAngle")) ?? 0) > 1e-9 || Math.abs(xn(t.properties.get("TaperAngle2")) ?? 0) > 1e-9 ? l = $("it is tapered") : kn(t.properties.get("UseCustomVector")) ? l = $("it runs along a custom direction") : Math.abs(xn(t.properties.get("Offset")) ?? 0) > 1e-9 && (l = $("it has an offset"));
    const d = cr(t.properties.get("SideType")) ?? "0", p = /two/i.test(d) || d === "1", m = /symm/i.test(d) || d === "2", b = p ? "TwoLengths" : cr(t.properties.get("Type")) ?? "0", g = f ? [...ss(f.properties.get("AttachmentSupport")), ...ss(f.properties.get("Support"))] : [], x = [...new Set(g.map((T) => T.object))];
    let w = x.length === 1 ? x[0] : void 0, v, M;
    const A = (T) => {
      const y = di(T);
      for (const [S, E] of [["AttachmentOffset.Base.z", "AttachmentOffset"], ["Placement.Base.z", "Placement"]]) {
        const P = y.get(S);
        if (P === void 0)
          continue;
        const C = jn(T.properties.get(E))?.position[2] ?? 0, R = _c(P, n);
        return R ? { value: C, expression: R } : { value: C, unbound: P };
      }
    };
    if (f && (M = A(f)), w) {
      const T = e.byName.get(w);
      if (T?.type === "PartDesign::Plane") {
        v = T.label, M || (M = A(T));
        const y = [...new Set([...ss(T.properties.get("AttachmentSupport")), ...ss(T.properties.get("Support"))].map((S) => S.object))];
        w = y.length === 1 ? y[0] : void 0;
      } else if (T && !/^App::(Origin|Plane|Line|Point)$/.test(T.type)) {
        const y = g.find((S) => S.object === w && S.sub)?.sub;
        v = y ? `${T.label} (${y})` : T.label;
      }
    }
    return {
      kind: s === "PartDesign::Pad" ? "pad" : "pocket",
      object: t,
      shape: o,
      sketch: f,
      loops: h,
      plane: u,
      type: b,
      length: ur(t, "Length", n),
      length2: ur(t, "Length2", n),
      midplane: m || !!kn(t.properties.get("Midplane")),
      reversed: !!kn(t.properties.get("Reversed")),
      ...w ? { attachedTo: w } : {},
      ...v ? { attachedLabel: v } : {},
      ...M ? { planeOffset: M } : {},
      ...l ? { problem: l } : {},
      ...a
    };
  }
  if (s === "PartDesign::Fillet" || s === "PartDesign::Chamfer") {
    const c = Vi(t.properties.get("Base")), f = !!kn(t.properties.get("UseAllEdges")), u = s === "PartDesign::Chamfer" ? cr(t.properties.get("ChamferType")) : void 0, l = c ? ys(e.byName.get(c.object)?.properties.get("Shape")) : void 0;
    return {
      kind: s === "PartDesign::Fillet" ? "fillet" : "chamfer",
      object: t,
      shape: o,
      base: c?.object,
      ...l ? { baseShape: l } : {},
      edges: c?.subs.filter((h) => h) ?? [],
      allEdges: f,
      size: ur(t, s === "PartDesign::Fillet" ? "Radius" : "Size", n),
      ...u !== void 0 ? { chamferType: u } : {}
    };
  }
  return { kind: "other", object: t, shape: o, ...a };
}
function vu(e, t, n, o) {
  const s = e.byName.get(Ps(t.properties.get("Tip")) ?? "");
  if (!s)
    return;
  const r = [];
  for (let c = s; c; ) {
    if (r.includes(c) || r.length > 1e4)
      return;
    r.unshift(c);
    const f = Ps(c.properties.get("BaseFeature"));
    if (c = f ? e.byName.get(f) : void 0, c && !hi(t.properties.get("Group")).includes(c.name)) {
      r.unshift(c);
      break;
    }
  }
  const i = r.filter((c) => !kn(c.properties.get("Suppressed"))).map((c) => Mu(e, c, n)), a = r.filter((c) => kn(c.properties.get("Suppressed")));
  return a.length && o.push($`${t.label}: ${a.length} suppressed features are left out, as in FreeCAD (${a.map((c) => c.label).slice(0, 6).join(", ")}).`), i;
}
function Cc(e, t, n = 0) {
  const o = (c) => xn(e.properties.get(c)), s = jn(e.properties.get("Placement")) ?? Rt, r = [...di(e).values()], i = (c, f) => {
    const u = o(c);
    return u === void 0 || Math.abs(u - f) < 1e-9;
  };
  if (e.type === "Part::Box") {
    const c = o("Length"), f = o("Width"), u = o("Height");
    if (c && f && u && c > 0 && f > 0 && u > 0)
      return { kind: "box", size: [c, f, u], placement: s, unbound: r };
  }
  if (e.type === "Part::Cylinder" && i("Angle", 360)) {
    const c = o("Radius"), f = o("Height");
    if (c && f && c > 0 && f > 0)
      return { kind: "cylinder", radius: c, height: f, placement: s, unbound: r };
  }
  if (e.type === "Part::Sphere" && i("Angle1", -90) && i("Angle2", 90) && i("Angle3", 360)) {
    const c = o("Radius");
    if (c && c > 0)
      return { kind: "sphere", radius: c, placement: s, unbound: r };
  }
  const a = e.type === "Part::Cut" ? "subtract" : e.type === "Part::Fuse" || e.type === "Part::MultiFuse" ? "union" : e.type === "Part::Common" || e.type === "Part::MultiCommon" ? "intersect" : void 0;
  if (a && t && n < 8) {
    const f = (e.properties.has("Shapes") ? hi(e.properties.get("Shapes")) : [Ps(e.properties.get("Base")), Ps(e.properties.get("Tool"))].filter((l) => !!l)).map((l) => t.byName.get(l));
    if (f.length < 2 || f.some((l) => !l))
      return;
    const u = f.map((l) => Cc(l, t, n + 1));
    return u.some((l) => !l) ? void 0 : { kind: "boolean", operation: a, operands: u, labels: f.map((l) => l.label), placement: s, unbound: r };
  }
}
function $u(e) {
  const t = /* @__PURE__ */ new Set();
  for (const n of e.objects)
    if (!(ws.has(n.type) || n.type === "PartDesign::Body" || n.type.startsWith("App::Link")))
      for (const o of n.properties.values()) {
        if (!/^App::PropertyLink/.test(o.type) || /Hidden|Child/.test(o.type) || ["ExpressionEngine", "AttachmentSupport", "Support", "MapPathParameter"].includes(o.name))
          continue;
        const s = o.element.children[0];
        if (s)
          if (s.name === "Link" || s.name === "LinkSub")
            s.attributes.value && t.add(s.attributes.value);
          else
            for (const r of s.children) {
              const i = r.attributes.value ?? r.attributes.obj;
              i && t.add(i);
            }
      }
  return t;
}
function Eu(e) {
  const t = [], n = [], o = [], s = [], { params: r, refs: i, notes: a } = xu(e);
  t.push(...a);
  const c = /* @__PURE__ */ new Map();
  for (const m of e.objects)
    if (ws.has(m.type) || m.type === "PartDesign::Body")
      for (const b of hi(m.properties.get("Group")))
        c.has(b) || c.set(b, m);
  const f = (m) => {
    const b = [];
    for (let g = c.get(m.name); g && b.length < 64 && !b.includes(g); g = c.get(g.name))
      b.unshift(g);
    return b;
  }, u = $u(e);
  let l = 0, h = 0;
  const d = /* @__PURE__ */ new Set(), p = (m) => e.views.get(m.name)?.visible ?? kn(m.properties.get("Visibility"));
  for (const m of e.objects) {
    const b = m.type, g = f(m), x = g.some((P) => P.type === "PartDesign::Body");
    if (pu.test(b) || x || ws.has(b)) {
      ws.has(b) || l++;
      continue;
    }
    if (b === "Spreadsheet::Sheet" || b === "App::VarSet" || b === "App::TextDocument" || b === "App::MaterialObjectPython" || b.startsWith("TechDraw::"))
      continue;
    if (b === "Sketcher::SketchObject") {
      u.has(m.name) || n.push({ label: m.label, type: b, reason: $("a sketch on its own (no solid)") });
      continue;
    }
    if (b === "App::Link") {
      let P = Rt;
      for (const O of g)
        O.type === "App::Part" && (P = Ht(P, jn(O.properties.get("Placement")) ?? Rt));
      const R = ((O) => {
        let I = O, k = Rt, _ = !1;
        const N = /* @__PURE__ */ new Set();
        for (let F = 0; F < 8; F++) {
          if (N.has(I.name))
            return $("the link refers to itself");
          if (N.add(I.name), (xn(I.properties.get("ElementCount")) ?? 0) > 0)
            return $("link arrays are not imported yet");
          const D = xn(I.properties.get("Scale")), B = Mf(I.properties.get("ScaleVector"));
          if (D !== void 0 && Math.abs(D - 1) > 1e-9 || B && B.some((ne) => Math.abs(ne - 1) > 1e-9))
            return $("scaled links are not imported yet");
          const X = vf(I.properties.get("LinkedObject"));
          if (X?.file)
            return $("links to objects in other files are not imported");
          if (!X?.object)
            return $("its linked object is missing");
          if (X.sub)
            return $("links to sub-elements are not imported yet");
          const j = e.byName.get(X.object);
          if (!j)
            return $("its linked object is missing");
          const V = jn(I.properties.get("Placement")) ?? Rt, J = !!kn(I.properties.get("LinkTransform"));
          if (k = F === 0 ? V : _ ? Ht(k, V) : k, _ = (F === 0 || _) && J, j.type !== "App::Link") {
            const ne = e.views.get(O.name);
            return { object: O, name: O.label, target: j.name, ...ne?.color ? { color: ne.color } : {}, placement: P, linkPlacement: k, linkTransform: _, hidden: p(O) === !1, groups: g.map((Q) => Q.label) };
          }
          I = j;
        }
        return $("the link chain is too deep");
      })(m);
      typeof R == "string" ? n.push({ label: m.label, type: b, reason: R }) : s.push(R);
      continue;
    }
    const w = ys(m.properties.get("Shape")), v = b === "PartDesign::Body";
    if (!m.properties.has("Shape")) {
      b.startsWith("App::Link") ? n.push({ label: m.label, type: b, reason: $("links to other objects are not imported yet") }) : (h++, d.add(b));
      continue;
    }
    const M = p(m);
    if (!v && u.has(m.name) && M !== !0)
      continue;
    if (!w) {
      n.push({ label: m.label, type: b, reason: $("the file holds no shape for it (save it in FreeCAD after a recompute)") });
      continue;
    }
    let A = Rt;
    for (const P of g)
      P.type === "App::Part" && (A = Ht(A, jn(P.properties.get("Placement")) ?? Rt));
    const T = e.views.get(m.name), y = v ? vu(e, m, i, t) : void 0, S = Cc(m, e), E = jn(m.properties.get("Placement")) ?? Rt;
    o.push({
      object: m,
      name: m.label,
      ...T?.color ? { color: T.color } : {},
      ...T?.faceColorCount ? { faceColorCount: T.faceColorCount } : {},
      shape: w,
      placement: A,
      bodyPlacement: v ? E : Rt,
      ownPlacement: E,
      hidden: M === !1,
      ...y ? { steps: y } : {},
      groups: g.map((P) => P.label),
      ...S ? { primitive: S } : {}
    });
  }
  return h && t.push($`${h} objects without a shape (${[...d].slice(0, 8).join(", ")}) are not imported.`), { bodies: o, links: s, parameters: r, leftOut: n, construction: l, notes: t };
}
var L = class extends Error {
  constructor(t, n, o) {
    super(n, o);
    Ve(this, "code");
    this.name = "ExactKernelError", this.code = t;
  }
}, Oc = class {
  constructor(e) {
    this.id = e;
  }
}, Su = class {
  constructor(e) {
    this.name = e;
  }
}, Tu = class {
  constructor(e, t) {
    this.type = e, this.value = t;
  }
}, Au = /^(PRODUCT|PRODUCT_DEFINITION|PRODUCT_DEFINITION_FORMATION|PRODUCT_DEFINITION_FORMATION_WITH_SPECIFIED_SOURCE|PRODUCT_DEFINITION_SHAPE|SHAPE_DEFINITION_REPRESENTATION|NEXT_ASSEMBLY_USAGE_OCCURRENCE|ASSEMBLY_USAGE_OCCURRENCE|PRODUCT_DEFINITION_USAGE|CONTEXT_DEPENDENT_SHAPE_REPRESENTATION|SHAPE_REPRESENTATION_RELATIONSHIP|REPRESENTATION_RELATIONSHIP|CONSTRUCTIVE_GEOMETRY_REPRESENTATION_RELATIONSHIP|MAPPED_ITEM|REPRESENTATION_MAP|MANIFOLD_SOLID_BREP|BREP_WITH_VOIDS|SHELL_BASED_SURFACE_MODEL|[A-Z_]*REPRESENTATION)$/, Qi = ["SHAPE_REPRESENTATION_RELATIONSHIP", "REPRESENTATION_RELATIONSHIP", "CONSTRUCTIVE_GEOMETRY_REPRESENTATION_RELATIONSHIP"], Iu = /* @__PURE__ */ new Set(["MANIFOLD_SOLID_BREP", "BREP_WITH_VOIDS", "SHELL_BASED_SURFACE_MODEL"]), ea = class {
  constructor(e) {
    Ve(this, "at", 0);
    this.text = e;
  }
  space() {
    for (; this.at < this.text.length && this.text.charCodeAt(this.at) <= 32; ) this.at++;
  }
  value() {
    this.space();
    const e = this.text[this.at];
    if (e === "$" || e === "*")
      return this.at++, null;
    if (e === "#") {
      const o = /^#(\d+)/.exec(this.text.slice(this.at, this.at + 24));
      if (!o) throw new SyntaxError("bad reference");
      return this.at += o[0].length, new Oc(Number(o[1]));
    }
    if (e === "'") return this.string();
    if (e === ".") {
      const o = this.text.indexOf(".", this.at + 1);
      if (o < 0) throw new SyntaxError("bad enumeration");
      const s = this.text.slice(this.at + 1, o);
      return this.at = o + 1, new Su(s);
    }
    if (e === "(") return this.list();
    if (e === '"') {
      const o = this.text.indexOf('"', this.at + 1);
      return this.at = o + 1, null;
    }
    const t = /^[A-Za-z_][A-Za-z0-9_]*/.exec(this.text.slice(this.at, this.at + 200));
    if (t) {
      if (this.at += t[0].length, this.space(), this.text[this.at] !== "(") throw new SyntaxError("bad typed parameter");
      const o = this.list();
      return new Tu(t[0].toUpperCase(), o.length === 1 ? o[0] : o);
    }
    const n = /^[+-]?(\d+\.?\d*|\.\d+)([eE][+-]?\d+)?/.exec(this.text.slice(this.at, this.at + 64));
    if (!n) throw new SyntaxError(`unexpected ${JSON.stringify(e)}`);
    return this.at += n[0].length, Number(n[0]);
  }
  string() {
    let e = "";
    for (this.at++; ; ) {
      const t = this.text.indexOf("'", this.at);
      if (t < 0) throw new SyntaxError("unterminated string");
      if (e += this.text.slice(this.at, t), this.at = t + 1, this.text[this.at] === "'") {
        e += "'", this.at++;
        continue;
      }
      return ku(e);
    }
  }
  list() {
    const e = [];
    if (this.at++, this.space(), this.text[this.at] === ")")
      return this.at++, e;
    for (; ; ) {
      e.push(this.value()), this.space();
      const t = this.text[this.at++];
      if (t === ")") return e;
      if (t !== ",") throw new SyntaxError("expected , or )");
    }
  }
};
function ku(e) {
  return e.includes("\\") ? e.replace(/\\X2\\((?:[0-9A-Fa-f]{4})*)\\X0\\/g, (t, n) => String.fromCharCode(...(n.match(/.{4}/g) ?? []).map((o) => parseInt(o, 16)))).replace(/\\X4\\((?:[0-9A-Fa-f]{8})*)\\X0\\/g, (t, n) => String.fromCodePoint(...(n.match(/.{8}/g) ?? []).map((o) => parseInt(o, 16)))).replace(/\\X\\([0-9A-Fa-f]{2})/g, (t, n) => String.fromCharCode(parseInt(n, 16))).replace(/\\S\\(.)/g, (t, n) => String.fromCharCode(n.charCodeAt(0) + 128)).replace(/\\\\/g, "\\") : e;
}
function Nu(e) {
  const t = e.replace(/\/\*[\s\S]*?\*\//g, ""), n = t.search(/\bDATA\s*(\([^)]*\))?\s*;/);
  if (n < 0) throw new SyntaxError("no DATA section");
  const o = /* @__PURE__ */ new Map(), s = /* @__PURE__ */ new Map();
  let r = t.indexOf(";", n) + 1;
  const i = t.length;
  for (; r < i; ) {
    let a = r, c = !1;
    for (; a < i; a++) {
      const m = t.charCodeAt(a);
      if (m === 39) c = !c;
      else if (m === 59 && !c) break;
    }
    const f = t.slice(r, a).trim();
    if (r = a + 1, !f.startsWith("#")) {
      if (/^ENDSEC$/.test(f)) break;
      continue;
    }
    const u = /^#(\d+)\s*=\s*/.exec(f);
    if (!u) continue;
    const l = Number(u[1]), h = f.slice(u[0].length);
    if (h.startsWith("(")) {
      if (!/REPRESENTATION_RELATIONSHIP|REPRESENTATION\s*\(/.test(h)) continue;
      const m = new ea(h);
      m.at = 1;
      const b = /* @__PURE__ */ new Map();
      for (; m.space(), !(h[m.at] === ")" || m.at >= h.length); ) {
        const g = /^[A-Za-z_][A-Za-z0-9_]*/.exec(h.slice(m.at, m.at + 200));
        if (!g) break;
        m.at += g[0].length, m.space(), b.set(g[0].toUpperCase(), m.list());
      }
      s.set(l, b);
      continue;
    }
    const d = /^[A-Za-z_][A-Za-z0-9_]*/.exec(h)?.[0].toUpperCase();
    if (!d || !Au.test(d)) continue;
    const p = new ea(h);
    p.at = d.length, p.space(), o.set(l, { type: d, args: p.list() });
  }
  return { simple: o, complex: s };
}
var He = (e) => e instanceof Oc ? e.id : void 0, eo = (e) => typeof e == "string" && e.trim() ? e : void 0;
function Pu(e) {
  const { simple: t, complex: n } = Nu(e), o = (T) => T === void 0 ? void 0 : t.get(T), s = /* @__PURE__ */ new Map(), r = /* @__PURE__ */ new Map(), i = (T, y) => {
    if (!Array.isArray(y)) return;
    const S = /* @__PURE__ */ new Set();
    for (const E of y) {
      const P = He(E);
      if (P === void 0) continue;
      S.add(P);
      const C = r.get(P);
      C ? C.push(T) : r.set(P, [T]);
    }
    s.set(T, S);
  };
  for (const [T, y] of t) y.type.endsWith("REPRESENTATION") && y.args.length >= 2 && i(T, y.args[1]);
  for (const [T, y] of n) for (const [S, E] of y) if (S.endsWith("REPRESENTATION") && E.length >= 2 && !s.has(T)) {
    const P = /* @__PURE__ */ new Set();
    for (const C of Array.isArray(E[1]) ? E[1] : []) {
      const R = He(C);
      R !== void 0 && P.add(R);
    }
    s.set(T, P);
  }
  const a = (T) => {
    const y = o(T);
    if (!y || !y.type.includes("PRODUCT_DEFINITION") || y.type.includes("SHAPE")) return null;
    const S = o(He(y.args[2])), E = o(He(S?.args[2]));
    return E ? eo(E.args[1]) ?? eo(E.args[0]) ?? null : null;
  }, c = /* @__PURE__ */ new Map(), f = /* @__PURE__ */ new Map(), u = /* @__PURE__ */ new Map();
  for (const [, T] of t) {
    if (T.type !== "SHAPE_DEFINITION_REPRESENTATION") continue;
    const y = o(He(T.args[0])), S = He(T.args[1]);
    if (!y || S === void 0) continue;
    const E = He(y.args[2]), P = o(E);
    if (!P || !P.type.includes("PRODUCT_DEFINITION") || P.type.includes("SHAPE")) continue;
    y.type === "PRODUCT_DEFINITION_SHAPE" && (c.set(E, S), u.set(S, E));
    const C = a(E);
    C && f.set(S, C);
  }
  for (let T = 0; T < 4; T++) {
    let y = !1;
    for (const [, S] of t) {
      if (!Qi.includes(S.type) || S.args.length < 4) continue;
      const E = He(S.args[2]), P = He(S.args[3]);
      if (!(E === void 0 || P === void 0))
        for (const [C, R] of [[E, P], [P, E]]) !f.has(C) && f.has(R) && (f.set(C, f.get(R)), y = !0);
    }
    if (!y) break;
  }
  const l = /* @__PURE__ */ new Map();
  for (const [, T] of t) {
    if (T.type !== "CONTEXT_DEPENDENT_SHAPE_REPRESENTATION") continue;
    const y = He(T.args[0]), S = o(He(T.args[1])), E = o(He(S?.args[2]));
    y !== void 0 && E && (E.type.includes("ASSEMBLY_USAGE_OCCURRENCE") || E.type === "PRODUCT_DEFINITION_USAGE") && l.set(y, E);
  }
  const h = /* @__PURE__ */ new Map(), d = (T, y, S) => {
    const E = h.get(T);
    E ? E.push([y, S]) : h.set(T, [[y, S]]);
  };
  for (const [T, y] of n) {
    const S = y.get("REPRESENTATION_RELATIONSHIP"), E = y.get("REPRESENTATION_RELATIONSHIP_WITH_TRANSFORMATION");
    if (!S || !E) continue;
    const P = He(S[2]), C = He(S[3]);
    if (P === void 0 || C === void 0) continue;
    const R = o(He(E[0]));
    if (R && R.type !== "ITEM_DEFINED_TRANSFORMATION") continue;
    let O = P, I = C;
    const k = l.get(T);
    if (k) {
      const N = He(k.args[3]), F = He(k.args[4]);
      (N !== void 0 && c.get(N) === P || F !== void 0 && c.get(F) === C) && ([O, I] = [C, P]);
    }
    const _ = k ? { product: a(He(k.args[4])) ?? f.get(O) ?? null, instance: eo(k.args[1]) ?? eo(k.args[0]) ?? null } : { product: f.get(O) ?? null, instance: null };
    d(O, I, _);
  }
  const p = new Set(c.values());
  for (const [T, y] of t)
    if (Qi.includes(y.type) && y.args.length >= 4) {
      const S = He(y.args[2]), E = He(y.args[3]);
      if (S === void 0 || E === void 0) continue;
      p.has(S) && !p.has(E) ? d(E, S, null) : p.has(E) && !p.has(S) ? d(S, E, null) : d(E, S, null);
    } else if (y.type === "MAPPED_ITEM") {
      const S = o(He(y.args[1])), E = He(S?.args[1]);
      if (E === void 0) continue;
      for (const [P, C] of s) C.has(T) && d(E, P, { product: f.get(E) ?? null, instance: eo(y.args[0]) ?? null });
    }
  const m = /* @__PURE__ */ new Map(), b = (T, y = 0) => {
    const S = m.get(T);
    if (S) return S;
    const E = h.get(T);
    if (y > 32 || !E) return [[{ product: f.get(T) ?? null, instance: null }]];
    const P = [];
    for (const [R, O] of E) for (const I of b(R, y + 1)) P.push([...I, O]);
    const C = P.length ? P : [[{ product: f.get(T) ?? null, instance: null }]];
    return m.set(T, C), C;
  }, g = /* @__PURE__ */ new Map(), x = (T, y = 0) => {
    if (!g.has(T)) {
      g.set(T, !1);
      let S = p.has(T);
      if (!S && y < 32) {
        for (const [E] of h.get(T) ?? []) if (x(E, y + 1)) {
          S = !0;
          break;
        }
      }
      g.set(T, S);
    }
    return g.get(T);
  }, w = [], v = [], M = [];
  let A = !1;
  for (const [T, y] of t) {
    if (!Iu.has(y.type)) continue;
    const S = r.get(T) ?? [], E = S.filter((k) => x(k)), P = E.length ? E : S;
    let C = "";
    for (const k of P) {
      const _ = f.get(k);
      if (_ !== void 0) {
        C = _;
        break;
      }
    }
    const R = eo(y.args[0]) ?? (C || null), O = /* @__PURE__ */ new Set(), I = [];
    for (const k of P) for (const _ of b(k)) {
      const N = _.filter((D) => D !== null), F = JSON.stringify(N);
      O.has(F) || (O.add(F), I.push(N));
    }
    I.length || I.push([{ product: C || null, instance: null }]);
    for (const k of I)
      k.length > 1 && (A = !0), w.push(k), v.push(R), M.push(T);
  }
  return { bodies: w, names: v, solids: M, assembly: A };
}
var Fs = [1, 0, 0, 0, 0, 1, 0, 0, 0, 0, 1, 0];
function Rs(e, t) {
  const n = new Array(12);
  for (let o = 0; o < 3; o++) for (let s = 0; s < 4; s++)
    n[o * 4 + s] = e[o * 4] * t[s] + e[o * 4 + 1] * t[4 + s] + e[o * 4 + 2] * t[8 + s] + (s === 3 ? e[o * 4 + 3] : 0);
  return n;
}
function _u(e) {
  const [t, n, o, , s, r, i, , a, c, f] = e, u = t * (r * f - i * c) - n * (s * f - i * a) + o * (s * c - r * a);
  if (!Number.isFinite(u) || Math.abs(u) < 1e-300) throw new Tn("a location of the .brep file cannot be inverted");
  const l = [(r * f - i * c) / u, (o * c - n * f) / u, (n * i - o * r) / u, (i * a - s * f) / u, (t * f - o * a) / u, (o * s - t * i) / u, (s * c - r * a) / u, (n * a - t * c) / u, (t * r - n * s) / u], h = [e[3], e[7], e[11]];
  return [l[0], l[1], l[2], -(l[0] * h[0] + l[1] * h[1] + l[2] * h[2]), l[3], l[4], l[5], -(l[3] * h[0] + l[4] * h[1] + l[5] * h[2]), l[6], l[7], l[8], -(l[6] * h[0] + l[7] * h[1] + l[8] * h[2])];
}
function Cu(e, t) {
  const n = t < 0 ? _u(e) : e;
  let o = Fs;
  for (let s = Math.abs(t); s > 0; s--) o = Rs(o, n);
  return o;
}
var ta = (e, t) => e.every((n, o) => Math.abs(n - Fs[o]) <= (o % 4 === 3 ? t : 1e-9)), Tn = class extends Error {
}, na = 2e6, Ou = 1e3, Fu = /* @__PURE__ */ new Set(["Ve", "Ed", "Wi", "Fa", "Sh", "So", "CS", "Co"]), Ru = /^[01]{7}$/, oa = /^([+\-ie])(\d+)$/;
function Du(e, t) {
  const n = Number(/^Locations\s+(\d+)\s*$/.exec(e[t])[1]), o = [];
  let s = t + 1;
  for (; s < e.length && !/^Curve2ds\b/.test(e[s]); ) o.push(...e[s++].trim().split(/\s+/).filter(Boolean));
  const r = [Fs];
  let i = 0;
  const a = () => {
    if (i >= o.length) throw new Tn("the Locations section of the .brep file is cut short");
    return Number(o[i++]);
  };
  for (let c = 0; c < n; c++) {
    const f = a();
    if (f === 1) {
      const u = [];
      for (let l = 0; l < 12; l++) u.push(a());
      if (u.some((l) => !Number.isFinite(l))) throw new Tn(`location ${c + 1} of the .brep file is not a matrix of numbers`);
      r.push(u);
    } else if (f === 2) {
      let u = Fs;
      for (let l = a(); l !== 0; l = a()) {
        const h = a();
        if (!Number.isInteger(l) || l < 1 || l > c || !Number.isInteger(h) || Math.abs(h) > Ou) throw new Tn(`location ${c + 1} of the .brep file refers to a location that is not above it`);
        u = Rs(Cu(r[l], h), u);
      }
      r.push(u);
    } else throw new Tn(`location ${c + 1} of the .brep file is of an unknown kind (${f})`);
  }
  if (i !== o.length) throw new Tn("the Locations section of the .brep file holds more than it lists");
  return { matrices: r, end: s };
}
var sa = (e) => (Object.is(e, -0) ? 0 : e).toPrecision(17);
function ra(e) {
  const t = e.split(/\r?\n/), n = t.findIndex((I) => /^Locations\s+\d+\s*$/.test(I)), o = t.findIndex((I) => /^TShapes\s+\d+\s*$/.test(I));
  if (n < 0 || o < 0 || o < n) return e;
  const s = Number(/CASCADE Topology V(\d+)/.exec(e)?.[1] ?? 1), { matrices: r, end: i } = Du(t, n);
  if (r.length === 1) return e;
  const a = Number(/^TShapes\s+(\d+)/.exec(t[o])[1]), c = [];
  let f = o + 1;
  const u = (I) => {
    throw new Tn(`the shapes section of the .brep file ${I}`);
  };
  for (; c.length < a; ) {
    for (; f < t.length && !t[f].trim(); ) f++;
    const I = t[f]?.trim();
    (!I || !Fu.has(I)) && u(`has "${I ?? "end of file"}" where shape ${c.length + 1} of ${a} should begin`), f++;
    const k = [];
    for (; f < t.length && !Ru.test(t[f].trim()); ) k.push(t[f++]);
    f >= t.length && u(`is cut short in shape ${c.length + 1}`);
    const _ = t[f++].trim(), N = [];
    for (; ; ) {
      f >= t.length && u(`is cut short in shape ${c.length + 1}`);
      const F = t[f++].trim().split(/\s+/).filter(Boolean);
      let D = !1;
      for (let B = 0; B < F.length; B++) {
        if (F[B] === "*") {
          D = !0, B !== F.length - 1 && u(`has text after the end of shape ${c.length + 1}`);
          break;
        }
        const X = oa.exec(F[B]), j = Number(F[B + 1]);
        (!X || !Number.isInteger(j) || j < 0 || j >= r.length) && u(`has a malformed sub-shape in shape ${c.length + 1}`);
        const V = Number(X[2]);
        (V < 1 || V > a) && u(`refers to shape ${V} of ${a}`), N.push({ orientation: X[1], shape: V, location: j }), B++;
      }
      if (D) break;
    }
    c.push({ kind: I, data: k, flags: _, uses: N });
  }
  let l = t.length - 1;
  for (; l >= f && !t[l].trim(); ) l--;
  const h = (t[l] ?? "").trim().split(/\s+/), d = oa.exec(h[0] ?? ""), p = Number(h[1]);
  if (l < f || h.length !== 2 || !d || !Number.isInteger(p) || p < 0 || p >= r.length) return e;
  const m = Number(d[2]);
  if (m < 1 || m > a || !p && c.every((I) => I.uses.every((k) => !k.location))) return e;
  const b = (I) => a - I, g = 1e-9 * Math.max(1, ...r.map((I) => Math.max(Math.abs(I[3]), Math.abs(I[7]), Math.abs(I[11])))), x = (I, k) => I.every((_, N) => Math.abs(_ - k[N]) <= (N % 4 === 3 ? g : 1e-9)), w = [], v = (I) => {
    if (ta(I, g)) return 0;
    for (let _ = 1; _ < r.length; _++) if (x(r[_], I)) return _;
    const k = w.findIndex((_) => x(_, I));
    return k >= 0 ? r.length + k : (w.push(I), r.length + w.length - 1);
  }, M = (I, k) => {
    const _ = Number(k);
    return (!Number.isInteger(_) || _ < 0 || _ >= r.length) && u(`names location ${k}, which is not listed`), String(v(Rs(I, r[_])));
  };
  function A(I, k) {
    const _ = [], N = I.data;
    if (I.kind === "Ve") {
      let F = 0;
      for (; F < N.length && !N[F].trim(); ) _.push(N[F++]);
      _.push(N[F++]);
      const D = N[F++].trim().split(/\s+/).map(Number);
      for ((D.length !== 3 || D.some((B) => !Number.isFinite(B))) && u("has a vertex without a point"), _.push([0, 1, 2].map((B) => sa(k[B * 4] * D[0] + k[B * 4 + 1] * D[1] + k[B * 4 + 2] * D[2] + k[B * 4 + 3])).join(" ")); F < N.length; F++) {
        const B = N[F].trim().split(/\s+/).filter(Boolean);
        B.length >= 4 && !(B.length === 2 && B[0] === "0") ? (B[B.length - 1] = M(k, B[B.length - 1]), _.push(B.join(" "))) : _.push(N[F]);
      }
      return _;
    }
    if (I.kind === "Ed") {
      let F = 0;
      for (; F < N.length && !N[F].trim(); ) _.push(N[F++]);
      for (_.push(N[F++]); F < N.length; F++) {
        const D = N[F].trim().split(/\s+/).filter(Boolean), B = D[0];
        if (D.length === 1 && B === "0") {
          _.push(N[F]);
          continue;
        }
        if (!D.length) {
          _.push(N[F]);
          continue;
        }
        if (!(B === "5" || B === "6" || B === "7")) {
          if (B === "1" || B === "2" || B === "3") {
            D[D.length - 3] = M(k, D[D.length - 3]), _.push(D.join(" ")), (B === "2" || B === "3") && s >= 2 && F + 1 < N.length && N[F + 1].trim().split(/\s+/).length === 4 && _.push(N[++F]);
            continue;
          }
          if (B === "4") {
            D[D.length - 1] = M(k, D[D.length - 1]), D[D.length - 3] = M(k, D[D.length - 3]), _.push(D.join(" "));
            continue;
          }
          u(`has an edge representation of an unknown kind (${B})`);
        }
      }
      return _;
    }
    if (I.kind === "Fa") {
      let F = 0;
      for (; F < N.length && !N[F].trim(); ) _.push(N[F++]);
      const D = N[F++].trim().split(/\s+/);
      for (D.length !== 4 && u("has a face without its surface"), D[3] = M(k, D[3]), _.push(D.join(" ")); F < N.length; F++) /^\s*2\s+\d+\s*$/.test(N[F]) || _.push(N[F]);
      return _;
    }
    return N;
  }
  const T = [], y = c.map(() => []);
  let S = 0;
  const E = (I, k) => {
    const _ = y[I].find((B) => x(B.place, k));
    if (_) return _.index;
    ++S > na && u(`uses its shapes at more than ${na} places`);
    const N = c[I], F = N.uses.map((B) => (b(B.shape) >= I && u(`lists shape ${B.shape} after its parent`), { orientation: B.orientation, shape: E(b(B.shape), Rs(k, r[B.location])), location: 0 })), D = ta(k, g) ? N.data : A(N, k);
    return T.push({ shape: N, data: D, uses: F }), y[I].push({ place: k, index: T.length - 1 }), T.length - 1;
  }, P = E(b(m), r[p]), C = T.length, R = (I) => C - I, O = t.slice(0, n);
  O.push(`Locations ${r.length - 1 + w.length}`, ...t.slice(n + 1, i));
  for (const I of w) O.push("1", ...[0, 1, 2].map((k) => [0, 1, 2, 3].map((_) => sa(I[k * 4 + _])).join(" ")));
  O.push(...t.slice(i, o), `TShapes ${C}`);
  for (const { shape: I, data: k, uses: _ } of T)
    O.push(I.kind, ...k, I.flags, `${_.map((N) => `${N.orientation}${R(N.shape)} 0`).join(" ")}${_.length ? " " : ""}*`);
  return O.push("", `${d[1]}${R(P)} 0`, ""), O.join(`
`);
}
function zu(e) {
  const t = e.map((s) => [...s]), n = [0, 1, 2, 3].map((s) => [0, 1, 2, 3].map((r) => s === r ? 1 : 0));
  for (let s = 0; s < 100; s++) {
    let r = 0;
    for (let i = 0; i < 4; i++) for (let a = i + 1; a < 4; a++) r += Math.abs(t[i][a]);
    if (r < 1e-300) break;
    for (let i = 0; i < 4; i++) for (let a = i + 1; a < 4; a++) {
      if (Math.abs(t[i][a]) < 1e-300) continue;
      const c = (t[a][a] - t[i][i]) / (2 * t[i][a]), f = Math.sign(c || 1) / (Math.abs(c) + Math.sqrt(c * c + 1)), u = 1 / Math.sqrt(f * f + 1), l = f * u;
      for (let h = 0; h < 4; h++) {
        const d = t[h][i], p = t[h][a];
        t[h][i] = u * d - l * p, t[h][a] = l * d + u * p;
      }
      for (let h = 0; h < 4; h++) {
        const d = t[i][h], p = t[a][h];
        t[i][h] = u * d - l * p, t[a][h] = l * d + u * p;
      }
      for (let h = 0; h < 4; h++) {
        const d = n[h][i], p = n[h][a];
        n[h][i] = u * d - l * p, n[h][a] = l * d + u * p;
      }
    }
  }
  let o = 0;
  for (let s = 1; s < 4; s++) t[s][s] > t[o][o] && (o = s);
  return [n[0][o], n[1][o], n[2][o], n[3][o]];
}
function Lu(e, t) {
  const n = e.length, o = [0, 0, 0], s = [0, 0, 0];
  for (let T = 0; T < n; T++) for (let y = 0; y < 3; y++)
    o[y] += e[T][y] / n, s[y] += t[T][y] / n;
  const r = [[0, 0, 0], [0, 0, 0], [0, 0, 0]];
  for (let T = 0; T < n; T++) for (let y = 0; y < 3; y++) for (let S = 0; S < 3; S++) r[y][S] += (e[T][y] - o[y]) * (t[T][S] - s[S]);
  const [[i, a, c], [f, u, l], [h, d, p]] = r, m = zu([
    [i + u + p, l - d, h - c, a - f],
    [l - d, i - u - p, a + f, h + c],
    [h - c, a + f, -i + u - p, l + d],
    [a - f, h + c, l + d, -i - u + p]
  ]), b = Math.hypot(...m), [g, x, w, v] = m.map((T) => T / b), M = [
    [1 - 2 * (w * w + v * v), 2 * (x * w - g * v), 2 * (x * v + g * w)],
    [2 * (x * w + g * v), 1 - 2 * (x * x + v * v), 2 * (w * v - g * x)],
    [2 * (x * v - g * w), 2 * (w * v + g * x), 1 - 2 * (x * x + w * w)]
  ], A = Fc(M, o);
  return { rotation: M, translation: [s[0] - A[0], s[1] - A[1], s[2] - A[2]] };
}
var Fc = (e, t) => [
  e[0][0] * t[0] + e[0][1] * t[1] + e[0][2] * t[2],
  e[1][0] * t[0] + e[1][1] * t[1] + e[1][2] * t[2],
  e[2][0] * t[0] + e[2][1] * t[1] + e[2][2] * t[2]
], ia = (e, t) => {
  const n = Fc(e.rotation, t);
  return [n[0] + e.translation[0], n[1] + e.translation[1], n[2] + e.translation[2]];
};
function Bu(e, t) {
  if (e.length < 3) return !1;
  const n = e[0];
  let o = n, s = 0;
  for (const i of e) {
    const a = Math.hypot(i[0] - n[0], i[1] - n[1], i[2] - n[2]);
    a > s && (s = a, o = i);
  }
  if (s < 1e-6 * t) return !1;
  const r = [o[0] - n[0], o[1] - n[1], o[2] - n[2]];
  for (const i of e) {
    const a = [i[0] - n[0], i[1] - n[1], i[2] - n[2]], c = [r[1] * a[2] - r[2] * a[1], r[2] * a[0] - r[0] * a[2], r[0] * a[1] - r[1] * a[0]];
    if (Math.hypot(c[0], c[1], c[2]) / s > 1e-6 * t) return !0;
  }
  return !1;
}
function Uu(e, t, n = 1e-6) {
  if (e.faces !== t.faces || e.edges !== t.edges || e.vertices.length !== t.vertices.length || Math.abs(e.volume - t.volume) > n * Math.max(Math.abs(e.volume), 1)) return null;
  let o = 0;
  for (const l of [...e.vertices, ...t.vertices]) o = Math.max(o, Math.abs(l[0]), Math.abs(l[1]), Math.abs(l[2]));
  o = Math.max(1, o);
  const s = [...e.vertices, e.centroid], r = [...t.vertices, t.centroid];
  if (!Bu(s, o)) return null;
  const i = Lu(s, r), a = n * o, c = (l, h) => Math.hypot(l[0] - h[0], l[1] - h[1], l[2] - h[2]);
  if (e.vertices.some((l, h) => c(ia(i, l), t.vertices[h]) > a) || c(ia(i, e.centroid), t.centroid) > a) return null;
  const f = i.rotation;
  let u = 0;
  for (const l of e.inertia) for (const h of l) u = Math.max(u, Math.abs(h));
  for (let l = 0; l < 3; l++) for (let h = 0; h < 3; h++) {
    let d = 0;
    for (let p = 0; p < 3; p++) for (let m = 0; m < 3; m++) d += f[l][p] * e.inertia[p][m] * f[h][m];
    if (Math.abs(d - t.inertia[l][h]) > 1e-5 * Math.max(u, 1e-12)) return null;
  }
  return i;
}
var U = (e) => {
  throw new L("invalid-input", e);
};
function ve(e, ...t) {
  for (const n of t) (typeof n != "number" || !Number.isFinite(n)) && U(`${e} must be finite numbers (got ${String(n)}).`);
}
function Fe(e, ...t) {
  ve(e, ...t);
  for (const n of t) n > 0 || U(`${e} must be positive (got ${n}).`);
}
function Mn(e, t) {
  if (!Array.isArray(t) || t.length !== 3) return U(`${e} must be a 3-vector.`);
  ve(e, ...t);
  const n = Math.hypot(t[0], t[1], t[2]);
  return n > 1e-12 || U(`${e} must be a non-zero vector.`), [t[0] / n, t[1] / n, t[2] / n];
}
function Lt(e, t) {
  return !Array.isArray(t) || t.length !== 3 ? U(`${e} must be a 3D point.`) : (ve(e, ...t), t);
}
function Gu(e) {
  const t = e.map((o) => [...o]), n = [[1, 0, 0], [0, 1, 0], [0, 0, 1]];
  for (let o = 0; o < 64 && !(Math.abs(t[0][1]) + Math.abs(t[0][2]) + Math.abs(t[1][2]) < 1e-30); o++)
    for (const [r, i] of [[0, 1], [0, 2], [1, 2]]) {
      if (Math.abs(t[r][i]) < 1e-300) continue;
      const a = (t[i][i] - t[r][r]) / (2 * t[r][i]), c = Math.sign(a || 1) / (Math.abs(a) + Math.sqrt(a * a + 1)), f = 1 / Math.sqrt(c * c + 1), u = c * f;
      for (let l = 0; l < 3; l++) {
        const h = t[l][r], d = t[l][i];
        t[l][r] = f * h - u * d, t[l][i] = u * h + f * d;
      }
      for (let l = 0; l < 3; l++) {
        const h = t[r][l], d = t[i][l];
        t[r][l] = f * h - u * d, t[i][l] = u * h + f * d;
      }
      for (let l = 0; l < 3; l++) {
        const h = n[l][r], d = n[l][i];
        n[l][r] = f * h - u * d, n[l][i] = u * h + f * d;
      }
    }
  return { values: [t[0][0], t[1][1], t[2][2]], vectors: [0, 1, 2].map((o) => [n[0][o], n[1][o], n[2][o]]) };
}
function Rc(e, t) {
  const n = new Float64Array(e.length);
  for (let o = 0; o < t.length; o += 3) {
    const s = t[o] * 3, r = t[o + 1] * 3, i = t[o + 2] * 3, a = e[r] - e[s], c = e[r + 1] - e[s + 1], f = e[r + 2] - e[s + 2], u = e[i] - e[s], l = e[i + 1] - e[s + 1], h = e[i + 2] - e[s + 2], d = c * h - f * l, p = f * u - a * h, m = a * l - c * u;
    for (const b of [s, r, i])
      n[b] += d, n[b + 1] += p, n[b + 2] += m;
  }
  for (let o = 0; o < n.length; o += 3) {
    const s = Math.hypot(n[o], n[o + 1], n[o + 2]);
    s > 0 && (n[o] /= s, n[o + 1] /= s, n[o + 2] /= s);
  }
  return n;
}
var Zt = (e) => ({ part: e, dispose: () => e.dispose() }), mt = (e, t, n) => ({ sketch: e, outline: t, polygon: n, dispose: () => {
  e.dispose(), t?.dispose();
} }), Fo = (e) => ({ shell: e, dispose: () => e.dispose() }), me = (e) => {
  const t = e;
  return t?.part ?? U(t?.shell ? "This is an open sheet, not a solid." : "Not a solid of this kernel.");
}, ft = (e) => {
  const t = e;
  return t?.shell ?? U(t?.part ? "This is a solid, not a sheet." : "Not a sheet of this kernel.");
}, xi = (e) => {
  const t = e;
  return t?.part ?? t?.shell ?? U("Not a solid or sheet of this kernel.");
}, Ke = (e) => e?.sketch ?? U("Not a profile of this kernel."), Ds = (e) => e?.outline, aa = (e) => e?.polygon, Te = (e) => [e[0], e[1], e[2]];
function K(e, t) {
  try {
    return t();
  } catch (n) {
    if (n instanceof L) throw n;
    const o = n instanceof Error ? n.message : String(n);
    throw new L("kernel-failure", `SMLib ${e} failed: ${o}`, { cause: n });
  }
}
var ju = (e) => Array.isArray(e) && typeof e[0] == "number" || !!e && typeof e == "object" && "faceNormal" in e;
function Js(e, t) {
  const n = [...e.faces()];
  return (!Array.isArray(t) || !t.length) && U("Select at least one face."), new Set(t).size !== t.length && U("Each face may be selected once."), t.map((o) => Number.isInteger(o) && n[o] || U(`Face index ${o} is not a face of this body (it has ${n.length}).`));
}
function Vu(e) {
  const t = (r, i) => {
    if (!(i instanceof e.Part)) throw new L("kernel-failure", `SMLib ${r} did not produce a solid (got ${i?.constructor?.name ?? typeof i}).`);
    return Zt(i);
  }, n = (r, i) => {
    const { faceNormal: a, outermost: c } = Array.isArray(i) ? { faceNormal: i, outermost: !1 } : i, f = Mn("Face normal", a), u = (h) => {
      const d = h.center();
      return d.x * f[0] + d.y * f[1] + d.z * f[2];
    }, l = [...r.faces()].filter((h) => {
      if (!h.isPlanar) return !1;
      const d = h.normalAt();
      return d.x * f[0] + d.y * f[1] + d.z * f[2] > 1 - 1e-9;
    });
    return c && l.length ? l.sort((h, d) => u(d) - u(h))[0] : (l.length !== 1 && U(`Expected exactly one planar face with outward normal [${f.join(", ")}], found ${l.length}.`), l[0]);
  };
  return { sm: e, solid: t, face: n, faces: (r, i) => {
    if (i && typeof i == "object" && "faceIndices" in i) return Js(r, i.faceIndices);
    const a = ju(i) ? [i] : i;
    return Array.isArray(a) || U("Select faces by a normal, a { faceNormal } selector, a list of those, or { faceIndices }."), a.map((c) => n(r, c));
  }, sheet: (r, i) => {
    if (!(i instanceof e.Shell)) throw new L("kernel-failure", `SMLib ${r} did not produce a sheet (got ${i?.constructor?.name ?? typeof i}).`);
    return Fo(i);
  } };
}
var Xo = 1e-7, ca = 0.1, it = (e, t) => [e[0] - t[0], e[1] - t[1], e[2] - t[2]], $t = (e, t) => [e[0] + t[0], e[1] + t[1], e[2] + t[2]], ut = (e, t) => [e[0] * t, e[1] * t, e[2] * t], nt = (e, t) => e[0] * t[0] + e[1] * t[1] + e[2] * t[2], Dc = (e, t) => [e[1] * t[2] - e[2] * t[1], e[2] * t[0] - e[0] * t[2], e[0] * t[1] - e[1] * t[0]], zs = (e) => Math.sqrt(nt(e, e)), Xt = (e, t) => zs(it(e, t)), Mi = (e) => ut(e, 1 / zs(e));
function Xu(e, t, n, o) {
  const s = it(e, t), r = Math.cos(o), i = Math.sin(o);
  return $t(t, $t($t(ut(s, r), ut(Dc(n, s), i)), ut(n, nt(n, s) * (1 - r))));
}
function zc(e) {
  let t = 0, n = [0, 0, 0], o = [0, 0, 0];
  for (let s = 0; s < e.length; s++) {
    const r = e[s], i = e[(s + 1) % e.length], a = Xt(r, i);
    t += a, n = $t(n, ut($t(r, i), a / 2)), o = $t(o, [(r[1] - i[1]) * (r[2] + i[2]), (r[2] - i[2]) * (r[0] + i[0]), (r[0] - i[0]) * (r[1] + i[1])]);
  }
  return { pos: ut(n, 1 / t), axis: Mi(o) };
}
function la(e, t, n) {
  let o = $t(e, it(n.pos, t.pos)), s = t.axis, r = n.axis;
  const i = Math.acos(Math.max(-1, Math.min(1, nt(s, r))));
  if (i <= 1e-4 || i >= Math.PI - 1e-4) return o;
  const a = it(n.pos, t.pos);
  nt(a, s) < -1e-7 && (s = ut(s, -1)), nt(a, r) < 1e-7 && (r = ut(r, -1));
  const c = Dc(s, r), f = $t(ut(r, nt(a, s)), ut(s, -nt(a, r))), u = nt(f, s), l = nt(f, r), h = u * l > 0 && Math.abs(u) > 1e-4 && Math.abs(l) > 1e-4 ? -1 : 1, d = Math.acos(Math.max(-1, Math.min(1, nt(s, r) / (zs(s) * zs(r)))));
  return o = Xu(o, n.pos, Mi(c), d * h), o;
}
function Hu(e, t, n, o) {
  const s = it(t, e), r = it(o, n), i = it(e, n), a = nt(s, s), c = nt(s, r), f = nt(r, r), u = nt(s, i), l = nt(r, i), h = a * f - c * c;
  if (!(h <= 1e-24 * a * f))
    return { s: (c * l - f * u) / h, t: (a * l - c * u) / h };
}
function fa(e, t, n) {
  const o = it(n, t);
  return nt(it(e, t), o) / nt(o, o);
}
function Ku(e, t, n) {
  const o = [1 / 0, 1 / 0, 1 / 0], s = [-1 / 0, -1 / 0, -1 / 0];
  for (const { p: l } of e) for (let h = 0; h < 3; h++)
    o[h] = Math.min(o[h], l[h]), s[h] = Math.max(s[h], l[h]);
  const r = Math.hypot(s[0] - o[0], s[1] - o[1], s[2] - o[2]), i = $t(t, ut(Mi(it(n, t)), r)), a = [], c = (l) => l > 0 && l < 1;
  for (const l of e) for (const h of [t, i]) a.push({ vertex: l, p: l.p, d: Xt(h, l.p) });
  for (let l = 0; l < e.length; l++) {
    const h = e[l].p, d = e[(l + 1) % e.length].p;
    for (const p of [t, i]) {
      const m = fa(p, h, d);
      if (c(m)) {
        const b = $t(h, ut(it(d, h), m));
        a.push({ edge: l, t: m, p: b, d: Xt(p, b) });
      }
    }
  }
  for (const l of e) {
    const h = fa(l.p, t, i);
    c(h) && a.push({ vertex: l, p: l.p, d: Xt(l.p, $t(t, ut(it(i, t), h))) });
  }
  for (let l = 0; l < e.length; l++) {
    const h = e[l].p, d = e[(l + 1) % e.length].p, p = Hu(t, i, h, d);
    if (!p || !c(p.s) || !c(p.t)) continue;
    const m = $t(h, ut(it(d, h), p.t));
    a.push({ edge: l, t: p.t, p: m, d: Xt(m, $t(t, ut(it(i, t), p.s))) });
  }
  if (!a.length) return;
  const f = Math.min(...a.map((l) => l.d));
  let u;
  for (const l of a) l.d <= f + Xo && (!u || Xt(n, l.p) < Xt(n, u.p)) && (u = l);
  return u;
}
function ua(e, t, n, o, s) {
  const r = Ku(e, t, n);
  if (!r) return;
  if (r.vertex) return r.vertex;
  const i = r.edge, a = e[i], c = e[(i + 1) % e.length], f = r.t;
  let u;
  if (f < ca ? u = a : 1 - f < ca && (u = c), u && !o(u)) return u;
  const l = Xt(a.p, c.p);
  if (f * l < Xo || (1 - f) * l < Xo) return u;
  const h = { id: s(), p: r.p };
  return e.splice(i + 1, 0, h), h;
}
function Wu(e, t = "authored") {
  const n = e.length;
  if (n < 2) return e.map((b) => [...b]);
  if (e.every((b) => b.length === e[0].length)) return t === "closest" ? Yu(e) : e.map((b) => [...b]);
  let o = 0;
  const s = () => o++, r = e.map((b) => b.map((g) => ({ id: s(), p: g }))), i = e.map(zc), a = e.reduce((b, g) => b + g.length, 0), c = /* @__PURE__ */ new Map(), f = /* @__PURE__ */ new Set();
  for (let b = n - 1; b > 0; b--) {
    const g = [...r[b]];
    if (g.length > a) return;
    for (const x of g) {
      const w = la(x.p, i[b], i[b - 1]);
      if (Xt(w, i[b - 1].pos) <= Xo) continue;
      const v = ua(r[b - 1], i[b - 1].pos, w, (M) => f.has(M.id), s);
      if (!v) return;
      c.set(x.id, v.id), f.add(v.id);
    }
  }
  const u = /* @__PURE__ */ new Map();
  for (const [b, g] of c) u.has(g) || u.set(g, b);
  const l = /* @__PURE__ */ new Map(), h = /* @__PURE__ */ new Map();
  for (const b of r[0]) {
    const g = [b.id];
    h.set(b.id, b.id);
    let x = b.id;
    for (; g.length < n && u.has(x) && (x = u.get(x), x !== b.id); )
      g.push(x), h.set(x, b.id);
    l.set(b.id, g);
  }
  const d = r[0].length;
  for (let b = 0; b < n - 1; b++) {
    const g = [...r[b]];
    if (g.length > a || g.length > d) return;
    for (const x of g) {
      const w = h.get(x.id);
      if (w === void 0) return;
      const v = l.get(w), M = new Set(r[b + 1].map((y) => y.id));
      if (v.some((y) => M.has(y))) continue;
      const A = la(x.p, i[b], i[b + 1]);
      if (Xt(A, i[b + 1].pos) <= Xo) continue;
      const T = ua(r[b + 1], i[b + 1].pos, A, (y) => h.has(y.id), s);
      if (!T) return;
      v.push(T.id), h.set(T.id, w);
    }
  }
  const p = r[0], m = [p.map((b) => b.p)];
  for (let b = 1; b < n; b++) {
    const g = r[b];
    if (g.length !== p.length) return;
    const x = l.get(p[0].id)?.[b], w = l.get(p[1].id)?.[b], v = g.findIndex((y) => y.id === x), M = g.findIndex((y) => y.id === w);
    if (v < 0 || M < 0) return;
    const A = g.length, T = (v + 1) % A === M ? 1 : (M + 1) % A === v ? -1 : 0;
    if (!T) return;
    m.push(Array.from({ length: A }, (y, S) => g[((v + T * S) % A + A) % A].p));
  }
  return m;
}
function Yu(e) {
  return Bc(e).map((t, n) => Lc(e[n], t));
}
var Lc = (e, { start: t, forward: n }) => Array.from({ length: e.length }, (o, s) => e[n ? (t + s) % e.length : ((t - s) % e.length + e.length) % e.length]);
function Bc(e, t = e.map(zc)) {
  const n = t[0], o = [{ start: 0, forward: !0 }];
  let s = e[0], r = n.pos;
  for (let i = 1; i < e.length; i++) {
    const a = e[i], c = a.length;
    let f = t[i].pos;
    const u = it(f, r);
    f = it(f, ut(n.axis, nt(u, n.axis)));
    const l = it(r, f);
    let h = 1 / 0, d = 0, p = !0;
    const m = (g) => {
      let x = 0;
      for (let w = 0; w < c; w++) x += Xt(s[w], $t(a[g(w)], l));
      return x;
    };
    for (let g = 0; g < c; g++) {
      const x = m((v) => (g + v) % c);
      x < h && (h = x, d = g, p = !0);
      const w = m((v) => ((g - v) % c + c) % c);
      w < h && (h = w, d = g, p = !1);
    }
    const b = { start: d, forward: p };
    o.push(b), s = Lc(a, b), r = f;
  }
  return o;
}
var vi = [[1, 0, 0], [0, 1, 0], [0, 0, 1]], _r = (e, t) => e[0] * t[0] + e[1] * t[1] + e[2] * t[2], rn = (e) => [e.x, e.y, e.z], Ho = (e) => {
  const t = Math.hypot(e[0], e[1], e[2]);
  return t > 1e-15 ? [e[0] / t, e[1] / t, e[2] / t] : null;
}, gn = (e, ...t) => {
  const n = [e[0], e[1], e[2]];
  for (const [o, s] of t)
    n[0] += o * s[0], n[1] += o * s[1], n[2] += o * s[2];
  return n;
};
function Uc(e) {
  const t = e.bbox(), n = Math.max(1, t.diagonal), o = 1e-7 * n, s = { min: [1 / 0, 1 / 0, 1 / 0], max: [-1 / 0, -1 / 0, -1 / 0], tol: o };
  for (const r of e.vertices()) Jt(s, [r.x, r.y, r.z]);
  for (const r of e.edges({ seams: !0 })) Zu(r, s);
  for (const r of e.faces()) eh(r, s);
  return Number.isFinite(s.min[0]) ? { min: s.min, max: s.max } : { min: [t.min.x, t.min.y, t.min.z], max: [t.max.x, t.max.y, t.max.z] };
}
function Jt(e, t) {
  for (let n = 0; n < 3; n++)
    t[n] < e.min[n] && (e.min[n] = t[n]), t[n] > e.max[n] && (e.max[n] = t[n]);
}
var Qo = (e, t) => t.some((n, o) => n < e.min[o] - e.tol || n > e.max[o] + e.tol), Gc = (e, t) => t.some((n) => Qo(e, [n.x, n.y, n.z]));
function Zu(e, t) {
  Jt(t, rn(e.start)), Jt(t, rn(e.end));
  const n = e.geomType;
  if (n === "line" || n === "circle" && qu(e, t)) return;
  let o = null;
  try {
    if (o = e.nurbs(), !Gc(t, o.points)) return;
  } catch {
  }
  ha(n === "bspline" && o ? Qu(o) : { t0: 0, t1: 1, spans: 1, at: (s) => rn(e.pointAt(s)) }, t);
}
function qu(e, t) {
  const n = rn(e.arcCenter), o = Ho(rn(e.normal)), s = e.radius;
  if (!o) return !1;
  for (const r of vi) {
    const i = Ho(gn(r, [-_r(r, o), o]));
    if (i)
      for (const a of [1, -1]) {
        const c = gn(n, [a * s, i]);
        Qo(t, c) && (e.isClosed || e.distanceTo(c) <= t.tol) && Jt(t, c);
      }
  }
  return !0;
}
function ha(e, t) {
  const n = Math.min(1024, Math.max(64, 8 * e.spans)), o = (e.t1 - e.t0) / n, s = [], r = (i) => i === n ? e.t1 : e.t0 + i * o;
  for (let i = 0; i <= n; i++) {
    const a = e.at(r(i));
    s.push(a), Jt(t, a);
  }
  for (let i = 0; i < 3; i++) for (const a of [1, -1]) {
    let c = 0;
    for (let u = 1; u <= n; u++) a * s[u][i] > a * s[c][i] && (c = u);
    Ju((u) => {
      const l = e.at(u);
      return Jt(t, l), a * l[i];
    }, r(Math.max(0, c - 1)), r(Math.min(n, c + 1)));
  }
}
function Ju(e, t, n) {
  const o = (Math.sqrt(5) - 1) / 2, s = 1e-12 * Math.max(1, Math.abs(t), Math.abs(n));
  let r = n - o * (n - t), i = t + o * (n - t), a = e(r), c = e(i);
  for (let f = 0; f < 60 && n - t > s; f++)
    a < c ? (t = r, r = i, a = c, i = t + o * (n - t), c = e(i)) : (n = i, i = r, c = a, r = n - o * (n - t), a = e(r));
}
function Qu(e) {
  const t = e.degree, n = e.knots, o = e.points.length - 1, s = e.weights, r = e.points.map((l, h) => {
    const d = s ? s[h] : 1;
    return [l.x * d, l.y * d, l.z * d, d];
  }), i = n[t], a = n[o + 1];
  let c = 0;
  for (let l = t; l <= o; l++) n[l + 1] > n[l] && c++;
  const f = Array.from({ length: t + 1 }, () => [0, 0, 0, 0]), u = (l) => {
    l = Math.min(a, Math.max(i, l));
    let h = t;
    for (; h < o && n[h + 1] <= l; ) h++;
    for (let p = 0; p <= t; p++) for (let m = 0; m < 4; m++) f[p][m] = r[p + h - t][m];
    for (let p = 1; p <= t; p++) for (let m = t; m >= p; m--) {
      const b = n[m + h - t], g = n[m + 1 + h - p] - b, x = g > 0 ? (l - b) / g : 0;
      for (let w = 0; w < 4; w++) f[m][w] = (1 - x) * f[m - 1][w] + x * f[m][w];
    }
    const d = f[t];
    return [d[0] / d[3], d[1] / d[3], d[2] / d[3]];
  };
  return { t0: i, t1: a, spans: Math.max(1, c), at: u };
}
function eh(e, t) {
  const n = e.geomType;
  if (n === "plane" || n === "cylinder" || n === "cone" || n === "extrusion") return;
  const o = (s) => Qo(t, s) && e.distanceTo(s) <= t.tol;
  if (n === "sphere") return th(e, t, o);
  if (!(n === "torus" && nh(e, t, o)) && !e.isPlanar) {
    try {
      const s = e.nurbs();
      if (s.degrees[0] === 1 || s.degrees[1] === 1 || !Gc(t, s.points.flat())) return;
    } catch {
    }
    sh(e, t);
  }
}
function th(e, t, n) {
  const o = rn(e.axis.origin), s = e.radius;
  for (const r of vi) for (const i of [1, -1]) {
    const a = gn(o, [i * s, r]);
    n(a) && Jt(t, a);
  }
}
function nh(e, t, n) {
  const o = e.axis, s = rn(o.origin), r = Ho(rn(o.direction)), i = e.majorRadius, a = e.radius;
  if (!r) return !1;
  for (const c of vi) {
    const f = Ho(gn(c, [-_r(c, r), r]));
    if (f && Math.abs(_r(c, r)) < 1 - 1e-12)
      for (const u of [1, -1]) for (const l of [1, -1]) {
        const h = gn(s, [u * i, f], [l * a, c]);
        n(h) && Jt(t, h);
      }
    else oh(s, r, i, a, t, n);
  }
  return !0;
}
function oh(e, t, n, o, s, r) {
  const i = Ho(Math.abs(t[0]) < 0.9 ? gn([1, 0, 0], [-t[0], t]) : gn([0, 1, 0], [-t[1], t])), a = [t[1] * i[2] - t[2] * i[1], t[2] * i[0] - t[0] * i[2], t[0] * i[1] - t[1] * i[0]];
  for (const c of [1, -1])
    if (Qo(s, gn(e, [c * o, t])))
      for (let f = 0; f < 72; f++) {
        const u = 2 * Math.PI * f / 72, l = gn(e, [n * Math.cos(u), i], [n * Math.sin(u), a], [c * o, t]);
        if (r(l)) {
          Jt(s, l);
          break;
        }
      }
}
function sh(e, t) {
  const o = [];
  for (let s = 0; s <= 24; s++) for (let r = 0; r <= 24; r++) o.push({ u: s / 24, v: r / 24, p: rn(e.positionAt(s / 24, r / 24)) });
  for (let s = 0; s < 3; s++) for (const r of [1, -1]) {
    const a = o.filter((f) => Qo(t, f.p)).sort((f, u) => r * u.p[s] - r * f.p[s]).find((f) => e.distanceTo(f.p) <= t.tol);
    if (!a) continue;
    Jt(t, a.p);
    const c = rh(e, a, s, r, 1 / 24);
    e.distanceTo(c) <= t.tol && Jt(t, c);
  }
}
function rh(e, t, n, o, s) {
  let { u: r, v: i } = t, a = o * t.p[n], c = t.p;
  for (let f = s; f > 1e-9; f /= 2)
    for (let u = !0, l = 0; u && l < 64; l++) {
      u = !1;
      for (const [h, d] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) {
        const p = Math.min(1, Math.max(0, r + h * f)), m = Math.min(1, Math.max(0, i + d * f)), b = rn(e.positionAt(p, m));
        o * b[n] > a && (r = p, i = m, a = o * b[n], c = b, u = !0);
      }
    }
  return c;
}
var da = 1024, An = (e, t) => [e[0] - t[0], e[1] - t[1], e[2] - t[2]], St = (e, t) => e[0] * t[0] + e[1] * t[1] + e[2] * t[2], Ls = (e, t) => [e[1] * t[2] - e[2] * t[1], e[2] * t[0] - e[0] * t[2], e[0] * t[1] - e[1] * t[0]];
function jc(e) {
  const n = 1e-9 * Math.max(1, ...e.flatMap((r) => r.map(Math.abs))), o = ih(e, n);
  if (o.length > da) throw new L("unsupported", `Hull of ${o.length} distinct vertices exceeds the exact hull budget (${da}).`);
  if (o.length < 4) throw new L("invalid-input", "A hull needs at least four non-coplanar points.");
  const s = ah(o, n);
  return ch(o, s, Math.min(n, 1e-9));
}
function ih(e, t) {
  const n = Math.max(t * 4, 1e-300), o = /* @__PURE__ */ new Map(), s = [];
  for (const r of e) {
    const i = r.map((f) => Math.floor(f / n));
    let a = !1;
    for (let f = -1; f <= 1 && !a; f++) for (let u = -1; u <= 1 && !a; u++) for (let l = -1; l <= 1 && !a; l++)
      for (const h of o.get(`${i[0] + f},${i[1] + u},${i[2] + l}`) ?? []) if (Math.hypot(...An(r, h)) <= t) {
        a = !0;
        break;
      }
    if (a) continue;
    const c = i.join(",");
    (o.get(c) ?? o.set(c, []).get(c)).push(r), s.push(r);
  }
  return s;
}
function pa(e, t, n, o) {
  const s = Ls(An(e[n], e[t]), An(e[o], e[t])), r = Math.hypot(...s), i = r > 0 ? [s[0] / r, s[1] / r, s[2] / r] : [0, 0, 0], a = [(e[t][0] + e[n][0] + e[o][0]) / 3, (e[t][1] + e[n][1] + e[o][1]) / 3, (e[t][2] + e[n][2] + e[o][2]) / 3];
  return { v: [t, n, o], n: i, d: St(i, a), area: r / 2, alive: !0 };
}
function ah(e, t) {
  const n = e.length;
  let o = 0;
  for (let g = 1; g < n; g++) e[g][0] < e[o][0] && (o = g);
  let s = -1, r = -1;
  for (let g = 0; g < n; g++) {
    const x = Math.hypot(...An(e[g], e[o]));
    x > r && (r = x, s = g);
  }
  let i = -1;
  r = -1;
  const a = An(e[s], e[o]);
  for (let g = 0; g < n; g++) {
    const x = Math.hypot(...Ls(a, An(e[g], e[o])));
    x > r && (r = x, i = g);
  }
  if (!(r > t * Math.hypot(...a))) throw new L("invalid-input", "The hull is flat (all points collinear).");
  const c = pa(e, o, s, i);
  let f = -1;
  r = -1;
  for (let g = 0; g < n; g++) {
    const x = Math.abs(St(c.n, e[g]) - c.d);
    x > r && (r = x, f = g);
  }
  if (!(r > t)) throw new L("invalid-input", "The hull is flat (all points coplanar).");
  const u = [], l = /* @__PURE__ */ new Map(), h = (g, x, w) => {
    const v = pa(e, g, x, w), M = u.length;
    return u.push(v), l.set(g * n + x, M), l.set(x * n + w, M), l.set(w * n + g, M), M;
  }, d = (g) => {
    const x = u[g];
    x.alive = !1;
    const [w, v, M] = x.v;
    for (const A of [w * n + v, v * n + M, M * n + w]) l.get(A) === g && l.delete(A);
  };
  St(c.n, e[f]) - c.d > 0 ? (h(o, i, s), h(o, s, f), h(s, i, f), h(i, o, f)) : (h(o, s, i), h(o, f, s), h(s, f, i), h(i, f, o));
  const p = /* @__PURE__ */ new Set([o, s, i, f]), m = e.reduce((g, x) => [g[0] + x[0] / n, g[1] + x[1] / n, g[2] + x[2] / n], [0, 0, 0]), b = [...e.keys()].filter((g) => !p.has(g)).sort((g, x) => Math.hypot(...An(e[x], m)) - Math.hypot(...An(e[g], m)));
  for (const g of b) {
    const x = e[g];
    let w = -1, v = t;
    for (let y = 0; y < u.length; y++) {
      const S = u[y];
      if (!S.alive) continue;
      const E = St(S.n, x) - S.d;
      E > v && (v = E, w = y);
    }
    if (w < 0) continue;
    const M = /* @__PURE__ */ new Set([w]), A = [w];
    for (; A.length; ) {
      const y = A.pop(), [S, E, P] = u[y].v;
      for (const [C, R] of [[S, E], [E, P], [P, S]]) {
        const O = l.get(R * n + C);
        O === void 0 || M.has(O) || St(u[O].n, x) - u[O].d > t && (M.add(O), A.push(O));
      }
    }
    const T = [];
    for (const y of M) {
      const [S, E, P] = u[y].v;
      for (const [C, R] of [[S, E], [E, P], [P, S]]) {
        const O = l.get(R * n + C);
        (O === void 0 || !M.has(O)) && T.push([C, R]);
      }
    }
    for (const y of M) d(y);
    for (const [y, S] of T) h(y, S, g);
  }
  return u.filter((g) => g.alive);
}
function ch(e, t, n) {
  const o = e.length, s = /* @__PURE__ */ new Map();
  t.forEach((h, d) => {
    const [p, m, b] = h.v;
    s.set(p * o + m, d), s.set(m * o + b, d), s.set(b * o + p, d);
  });
  const r = new Array(t.length).fill(-1), i = [], a = [...t.keys()].sort((h, d) => t[d].area - t[h].area);
  for (const h of a) {
    if (r[h] >= 0) continue;
    const { n: d, d: p } = t[h], m = i.length, b = [h];
    r[h] = m;
    for (let x = 0; x < b.length; x++) {
      const [w, v, M] = t[b[x]].v;
      for (const [A, T] of [[w, v], [v, M], [M, w]]) {
        const y = s.get(T * o + A);
        if (y === void 0 || r[y] >= 0) continue;
        const S = t[y];
        St(S.n, d) < 1 - 1e-6 || S.v.some((E) => Math.abs(St(d, e[E]) - p) > n) || (r[y] = m, b.push(y));
      }
    }
    const g = b.length > 1 ? lh(b.map((x) => t[x].v), o) : t[h].v.slice();
    if (g) i.push(g);
    else {
      r[h] = m, i.push(t[h].v.slice());
      for (const x of b.slice(1))
        r[x] = i.length, i.push(t[x].v.slice());
    }
  }
  const c = /* @__PURE__ */ new Map();
  for (const h of i) for (const d of h) c.set(d, (c.get(d) ?? 0) + 1);
  const f = i.map((h) => {
    const d = h.filter((p) => (c.get(p) ?? 0) > 2);
    return d.length >= 3 ? d : h;
  }), u = [...new Set(f.flat())].sort((h, d) => h - d), l = new Map(u.map((h, d) => [h, d]));
  return { points: u.map((h) => e[h]), faces: f.map((h) => h.map((d) => l.get(d))) };
}
function lh(e, t) {
  const n = /* @__PURE__ */ new Set();
  for (const [i, a, c] of e) for (const [f, u] of [[i, a], [a, c], [c, i]]) n.add(f * t + u);
  const o = /* @__PURE__ */ new Map();
  for (const i of n) {
    const a = Math.floor(i / t), c = i % t;
    if (!n.has(c * t + a)) {
      if (o.has(a)) return null;
      o.set(a, c);
    }
  }
  const s = o.keys().next().value, r = [s];
  for (let i = o.get(s); i !== s; i = o.get(i)) {
    if (i === void 0 || r.length > o.size) return null;
    r.push(i);
  }
  return r.length === o.size ? r : null;
}
function fh(e, t, n = 1e-9) {
  const o = [];
  for (const s of t) {
    const r = uh(e, s);
    if (s.length === 3 || !r) {
      o.push([...s]);
      continue;
    }
    const i = s.reduce((a, c) => a + St(r, e[c]), 0) / s.length;
    if (s.every((a) => Math.abs(St(r, e[a]) - i) <= n)) {
      o.push([...s]);
      continue;
    }
    o.push(...hh(e, s, r));
  }
  return o;
}
function uh(e, t) {
  const n = [0, 0, 0];
  for (let s = 0; s < t.length; s++) {
    const r = e[t[s]], i = e[t[(s + 1) % t.length]];
    n[0] += (r[1] - i[1]) * (r[2] + i[2]), n[1] += (r[2] - i[2]) * (r[0] + i[0]), n[2] += (r[0] - i[0]) * (r[1] + i[1]);
  }
  const o = Math.hypot(...n);
  return o > 0 ? [n[0] / o, n[1] / o, n[2] / o] : null;
}
function hh(e, t, n) {
  const o = Math.abs(n[0]) < 0.9 ? [1, 0, 0] : [0, 1, 0], s = Ls(n, o), r = Math.hypot(...s), i = [s[0] / r, s[1] / r, s[2] / r], a = Ls(n, i), c = new Map(t.map((p) => [p, [St(e[p], i), St(e[p], a)]])), f = (p, m, b) => {
    const [g, x] = c.get(p), [w, v] = c.get(m), [M, A] = c.get(b);
    return (w - g) * (A - x) - (v - x) * (M - g);
  }, u = (p, m, b, g) => f(m, b, p) >= 0 && f(b, g, p) >= 0 && f(g, m, p) >= 0, l = [...t], h = [];
  let d = 0;
  for (; l.length > 3 && d++ < 10 * t.length * t.length; ) {
    let p = !1;
    for (let m = 0; m < l.length; m++) {
      const b = l[(m + l.length - 1) % l.length], g = l[m], x = l[(m + 1) % l.length];
      if (!(f(b, g, x) <= 0) && !l.some((w) => w !== b && w !== g && w !== x && u(w, b, g, x))) {
        h.push([b, g, x]), l.splice(m, 1), p = !0;
        break;
      }
    }
    if (!p) break;
  }
  if (l.length > 3)
    for (let p = 1; p + 1 < l.length; p++) h.push([l[0], l[p], l[p + 1]]);
  else h.push(l);
  return h;
}
function dh(e, t) {
  const n = Math.max(1, ...e.flatMap((s) => s.map(Math.abs))), o = 1e-9 * n;
  for (const s of t) {
    const r = [0, 0, 0];
    for (let f = 0; f < s.length; f++) {
      const u = e[s[f]], l = e[s[(f + 1) % s.length]];
      r[0] += (u[1] - l[1]) * (u[2] + l[2]), r[1] += (u[2] - l[2]) * (u[0] + l[0]), r[2] += (u[0] - l[0]) * (u[1] + l[1]);
    }
    const i = Math.hypot(...r);
    if (!(i > 0)) return !1;
    const a = [r[0] / i, r[1] / i, r[2] / i], c = St(a, e[s[0]]);
    if (s.some((f) => Math.abs(St(a, e[f]) - c) > o) || e.some((f) => St(a, f) - c > o)) return !1;
  }
  return !0;
}
var un = (e) => [e.x, e.y, e.z], ma = (e) => e._identity(), ga = 48;
function ph(e) {
  const t = e.degree, n = e.knots, o = e.points.length - 1, s = e.weights, r = e.points.map((f, u) => {
    const l = s ? s[u] : 1;
    return [f.x * l, f.y * l, f.z * l, l];
  }), i = n[t], a = n[o + 1], c = Array.from({ length: t + 1 }, () => [0, 0, 0, 0]);
  return (f) => {
    const u = Math.min(a, Math.max(i, i + f * (a - i)));
    let l = t;
    for (; l < o && n[l + 1] <= u; ) l++;
    for (let d = 0; d <= t; d++) for (let p = 0; p < 4; p++) c[d][p] = r[d + l - t][p];
    for (let d = 1; d <= t; d++) for (let p = t; p >= d; p--) {
      const m = n[p + l - t], b = n[p + 1 + l - d] - m, g = b > 0 ? (u - m) / b : 0;
      for (let x = 0; x < 4; x++) c[p][x] = (1 - g) * c[p - 1][x] + g * c[p][x];
    }
    const h = c[t];
    return [h[0] / h[3], h[1] / h[3], h[2] / h[3]];
  };
}
function mh(e, t) {
  const n = un(e.start), o = un(e.end);
  if (t === "line") return [n, o];
  let s = (a) => un(e.pointAt(a)), r = 16;
  if (t === "circle") {
    const a = e.length / (2 * Math.PI * Math.max(e.radius, 1e-12));
    r = Math.max(4, Math.min(ga, Math.ceil(48 * a)));
  } else if (t === "bspline")
    try {
      const a = e.nurbs(), c = ph(a), f = c(0), u = (l, h) => Math.hypot(l[0] - h[0], l[1] - h[1], l[2] - h[2]);
      s = u(f, n) <= u(f, o) ? c : (l) => c(1 - l), r = Math.max(8, Math.min(ga, 4 * (a.points.length - a.degree)));
    } catch {
    }
  const i = [n];
  for (let a = 1; a < r; a++) i.push(s(a / r));
  return i.push(o), i;
}
function Vc(e) {
  const t = [...e.faces()], n = /* @__PURE__ */ new Map(), o = t.map((r, i) => {
    n.set(ma(r), i);
    const a = r.geomType, c = r.interiorPoint(), f = { index: i, name: r.name, surface: a, area: r.area, point: un(c), normal: un(r.normalAt(c)) };
    if (a === "cylinder" || a === "cone" || a === "sphere" || a === "torus") {
      const u = r.axis;
      return { ...f, radius: r.radius, axis: { origin: un(u.origin), direction: un(u.direction) } };
    }
    return f;
  }), s = [...e.edges()].map((r, i) => {
    const a = r.geomType, c = mh(r, a), f = [...r.faces()].map((l) => n.get(ma(l))).filter((l) => l !== void 0), u = { index: i, curve: a, faces: f, length: r.length, closed: r.isClosed, points: c };
    return a === "circle" ? { ...u, radius: r.radius, center: un(r.arcCenter), axis: un(r.normal) } : u;
  });
  return { faces: o, edges: s };
}
function gh(e, t) {
  const n = [...e.faces()];
  if (t.length !== n.length) throw new RangeError(`nameFaces: ${t.length} names for ${n.length} faces.`);
  const o = t.flatMap((r, i) => r === null ? [] : [i]);
  return o.length ? e._withFaceAttrs("named", o.map((r) => n[r]), null, o.map((r) => t[r])) : e;
}
function $i(e, t) {
  const n = [...e.edges()];
  if (!t.length) throw new RangeError("Select at least one edge.");
  if (new Set(t).size !== t.length) throw new RangeError("Each edge may be selected once.");
  return t.map((o) => {
    if (!Number.isInteger(o) || o < 0 || o >= n.length) throw new RangeError(`Edge index ${o} is not an edge of this solid (it has ${n.length}).`);
    return n[o];
  });
}
var ba = 1e-6;
function Xc(e, t, n, o) {
  const [s, r] = o;
  return s || r ? e.Spline([t, ...n], { tangents: [s ?? null, r ?? null] }) : e.Spline(t, ...n);
}
function Cr(e, t, n, o) {
  (!Number.isInteger(o) || o < 1 || o > 32) && U(`${e}: the degree must be a whole number from 1 to 32.`), (!Array.isArray(t) || t.length !== n + o + 1) && U(`${e}: ${n} control points of degree ${o} need ${n + o + 1} knots.`), ve(`${e} knots`, ...t), t.some((s, r) => r > 0 && s < t[r - 1]) && U(`${e}: the knots must not decrease.`);
}
function Hc(e, t, n) {
  const o = n.points.map((c) => Lt("NURBS point", c));
  Cr("A NURBS curve", n.knots, o.length, n.degree), n.weights && (n.weights.length !== o.length && U("A NURBS curve needs one weight per control point."), Fe("NURBS weights", ...n.weights));
  const s = e.Edge.fromNurbs({ degree: n.degree, knots: [...n.knots], points: o.map(Te), weights: n.weights ? [...n.weights] : null }), r = s.pointAt(0), i = s.pointAt(1), a = o.at(-1);
  return Math.hypot(r.x - t[0], r.y - t[1], r.z - t[2]) > ba && U("A NURBS curve must start where the path before it ends."), Math.hypot(i.x - a[0], i.y - a[1], i.z - a[2]) > ba && U("A NURBS curve must end at its last control point (repeat the end knots degree + 1 times)."), s;
}
function bh(e, t, n) {
  if (n.kind === "line") {
    const o = Te(Lt("Curve point", n.to));
    return { edge: e.Line(t, o), to: o };
  }
  if (n.kind === "arc") {
    const o = Te(Lt("Curve point", n.to));
    return { edge: e.ThreePointArc(t, Te(Lt("Arc point", n.via)), o), to: o };
  }
  if (n.kind === "spline") {
    (!Array.isArray(n.through) || !n.through.length) && U("A spline needs at least one point.");
    const o = n.through.map((r) => Te(Lt("Spline point", r))), s = [n.startTangent, n.endTangent].map((r) => r && Mn("Spline tangent", r));
    return { edge: Xc(e, t, o, s), to: o.at(-1) };
  }
  return n.kind === "nurbs" ? (n.curve?.points?.length || U("A NURBS curve needs control points."), { edge: Hc(e, t, n.curve), to: Te(n.curve.points.at(-1)) }) : U(`Unknown curve segment kind '${n.kind}'.`);
}
function yh(e, t) {
  (!Array.isArray(t.segments) || !t.segments.length) && U("A curve needs at least one segment.");
  let n = Te(Lt("Curve start", t.start));
  return t.segments.map((o) => {
    const { edge: s, to: r } = bh(e, n, o);
    return n = r, s;
  });
}
var wh = (e) => !!e && typeof e == "object" && "edgeIndices" in e;
function Kc(e, t) {
  if ((!t || typeof t != "object") && U("A curve is { start, segments } or { body, edgeIndices }."), !wh(t)) return yh(e, t);
  try {
    return $i(xi(t.body), t.edgeIndices);
  } catch (n) {
    if (n instanceof RangeError) return U(n.message);
    throw n;
  }
}
function Or(e, t) {
  const n = Kc(e, t);
  return n.length === 1 ? n[0] : new e.Wire(n);
}
function xh(e) {
  if (e === void 0) return null;
  if (!Array.isArray(e) || e.length < 2) return U("The sweep scale must be [start, end] or [fraction, scale] pairs.");
  if (!Array.isArray(e[0]))
    return e.length !== 2 && U("The sweep scale must be [start, end] or [fraction, scale] pairs."), Fe("Sweep scale", ...e), [...e];
  const t = e;
  for (const [n, o] of t)
    ve("Sweep scale fraction", n), (n < 0 || n > 1) && U("Sweep scale fractions run from 0 to 1."), Fe("Sweep scale", o);
  return t.some(([n], o) => o > 0 && n <= t[o - 1][0]) && U("Sweep scale fractions must increase."), t.map(([n, o]) => [n, o]);
}
function Mh(e) {
  const { up: t, twist: n, anchor: o, orient: s, corners: r } = e, i = {};
  t === "fixed" ? i.translational = !0 : t === "frenet" ? i.up = "frenet" : t !== void 0 && (i.up = Mn("Sweep up direction", t)), n !== void 0 && (ve("Sweep twist", n), i.twist = n);
  const a = xh(e.scale);
  return a && (i.scale = a), o === "origin" ? i.anchor = [0, 0, 0] : o === "centre" ? i.anchor = "center" : o !== void 0 && ((!Array.isArray(o) || o.length !== 2) && U("The sweep anchor must be 'centre', 'origin' or a 2D point."), ve("Sweep anchor", ...o), i.anchor = [o[0], o[1], 0]), s !== void 0 && (i.orient = s), r !== void 0 && r !== "mitre" && r !== "pieces" && U("Sweep corners must be 'mitre' or 'pieces'."), r !== void 0 && (i.sharpCorners = r === "mitre"), i;
}
var ya = (e) => Array.isArray(e);
function vh({ sm: e, solid: t }, n, o, s) {
  if (ya(o)) {
    o.length < 2 && U("A sweep rail needs at least two points.");
    for (const i of o) ve("Sweep rail points", ...i);
  } else (!o || typeof o != "object") && U("A sweep rail is a list of points or { start, segments }.");
  const r = Mh(s);
  return K("sweep", () => e.scope(() => {
    const i = ya(o) ? o.length === 2 ? e.Line(Te(o[0]), Te(o[1])) : e.Polyline(o.map(Te)) : Or(e, o);
    return t("sweep", e.sweep(Ke(n), i, r));
  }));
}
function $h(e) {
  const t = e.length;
  if (t < 4) return null;
  let n = 1;
  for (const s of e) n = Math.max(n, Math.abs(s[0]), Math.abs(s[1]));
  const o = Eh(e, 1e-9 * n);
  for (let s = 0; s < t; s++) {
    for (let r = s + 2; r < t; r++) {
      const i = s === 0 && r === t - 1 ? null : o.edgesCross(s, r);
      if (i) return { edges: [s, r], at: i };
    }
    for (let r = 0; r < t; r++) if (o.passesThrough(s, r)) return { edges: [s, (r - 1 + t) % t], at: [e[r][0], e[r][1]] };
  }
  return null;
}
function Eh(e, t) {
  const n = e.length, o = (a) => e[(a % n + n) % n], s = (a, c, f) => {
    const u = Math.hypot(c[0] - a[0], c[1] - a[1]), l = u <= t ? 0 : ((c[0] - a[0]) * (f[1] - a[1]) - (c[1] - a[1]) * (f[0] - a[0])) / u;
    return Math.abs(l) <= t ? 0 : Math.sign(l);
  }, r = (a, c, f) => {
    const u = Math.hypot(c[0] - a[0], c[1] - a[1]), l = ((f[0] - a[0]) * (c[0] - a[0]) + (f[1] - a[1]) * (c[1] - a[1])) / u;
    return l > t && l < u - t;
  }, i = (a, c, f, u) => {
    for (let l = 1; l < n; l++) {
      const h = s(a, c, o(f + u * l));
      if (h) return h;
    }
    return 0;
  };
  return {
    /** Where edges i and j cross in their interiors, or null. */
    edgesCross(a, c) {
      const f = o(a), u = o(a + 1), l = o(c), h = o(c + 1);
      if (s(f, u, l) * s(f, u, h) >= 0 || s(l, h, f) * s(l, h, u) >= 0) return null;
      const d = (u[0] - f[0]) * (h[1] - l[1]) - (u[1] - f[1]) * (h[0] - l[0]), p = ((l[0] - f[0]) * (h[1] - l[1]) - (l[1] - f[1]) * (h[0] - l[0])) / d;
      return [f[0] + p * (u[0] - f[0]), f[1] + p * (u[1] - f[1])];
    },
    /** Whether vertex k lies inside edge i and the outline passes there from one side to the other. */
    passesThrough(a, c) {
      if (c === a || c === (a + 1) % n) return !1;
      const f = o(a), u = o(a + 1), l = o(c);
      return s(f, u, l) !== 0 || !r(f, u, l) ? !1 : i(f, u, c, -1) * i(f, u, c, 1) < 0;
    }
  };
}
var ct = (e) => [e[0], e[1], 0];
function Sh(e, t) {
  return e.kind === "spline" ? t("Spline point", e.through.at(-1) ?? U("A spline needs at least one point.")) : e.kind === "nurbs" ? t("NURBS point", e.points?.at(-1) ?? U("A NURBS curve needs control points.")) : t("Path point", e.to);
}
function Th(e, t, n) {
  let o = t;
  const s = [], r = (i, a) => ((!Array.isArray(a) || a.length !== 2) && U(`${i} must be a 2D point.`), ve(i, a[0], a[1]), a);
  for (const i of n) {
    const a = Sh(i, r);
    i.kind === "line" ? s.push(e.Line(ct(o), ct(a))) : i.kind === "arc" ? s.push(e.ThreePointArc(ct(o), ct(r("Arc point", i.via)), ct(a))) : i.kind === "radiusArc" ? (ve("Arc radius", i.radius), s.push(e.RadiusArc(ct(o), ct(a), i.radius))) : i.kind === "sagittaArc" ? (ve("Arc sagitta", i.sagitta), s.push(e.SagittaArc(ct(o), ct(a), i.sagitta))) : i.kind === "spline" ? s.push(Xc(e, ct(o), i.through.map((c) => ct(r("Spline point", c))), [i.startTangent, i.endTangent].map((c) => c && ct(r("Spline tangent", c))))) : i.kind === "nurbs" ? s.push(Hc(e, ct(o), { ...i, points: i.points.map((c) => ct(r("NURBS point", c))) })) : U(`Unknown path segment kind '${i.kind}'.`), o = a;
  }
  return Math.hypot(o[0] - t[0], o[1] - t[1]) > 1e-9 && s.push(e.Line(ct(o), ct(t))), s;
}
function wa(e, t) {
  const n = $h(t);
  if (!n) return;
  const [o, s] = n.at.map((r) => +r.toPrecision(6));
  U(`The ${e} crosses itself at (${o}, ${s}), so it bounds no region. Reorder its points so no edges cross, or give each region its own contour.`);
}
function Ah(e) {
  const t = [];
  for (const n of e) {
    const o = n.pointAt(0), s = n.pointAt(1), i = Math.abs(n.length - Math.hypot(s.x - o.x, s.y - o.y)) <= 1e-9 * Math.max(1, n.length) ? 1 : 32;
    for (let a = 0; a < i; a++) {
      const c = a ? n.pointAt(a / i) : o;
      t.push([c.x, c.y]);
    }
  }
  return t;
}
function Ih(e) {
  return {
    polygon(t) {
      (!Array.isArray(t) || !t.length) && U("A polygon profile needs at least one contour.");
      for (const n of t) {
        (!Array.isArray(n) || n.length < 3) && U("Each polygon contour needs at least three points.");
        for (const o of n) ve("Polygon points", o[0], o[1]);
        wa("polygon contour", n);
      }
      return K("Polygon", () => {
        const n = t.map((s) => e.Polygon(s.map((r) => [r[0], r[1]]))).sort((s, r) => r.area - s.area), o = t.length === 1 ? t[0].filter((s, r, i) => r < i.length - 1 || s[0] !== i[0][0] || s[1] !== i[0][1]) : void 0;
        return mt(n.length === 1 ? n[0] : e.xor(n[0], ...n.slice(1)), void 0, o?.map((s) => [s[0], s[1], 0]));
      });
    },
    circle(t) {
      return Fe("Circle radius", t), K("Circle", () => mt(e.Circle(t)));
    },
    rectangle(t, n, o) {
      return Fe("Rectangle size", t, n), K("Rectangle", () => mt(o ? e.Rectangle(t, n) : e.Rectangle(t, n, { align: "min" })));
    },
    roundedRectangle(t, n, o) {
      return Fe("Rounded rectangle size and radius", t, n, o), o >= Math.min(t, n) / 2 && U("The corner radius must be below half the short side."), K("RoundedRectangle", () => mt(e.RoundedRectangle(t, n, o)));
    },
    path(t, n) {
      return (!Array.isArray(n) || !n.length) && U("A path profile needs at least one segment."), ve("Path start", ...Array.isArray(t) ? t : [NaN]), K("path", () => {
        const o = Th(e, t, n), s = Ah(o);
        wa("path outline", s);
        const r = s.length === o.length ? s.map(([i, a]) => [i, a, 0]) : void 0;
        return mt(e.makeFace(new e.Wire(o)), new e.Wire(o), r);
      });
    },
    text(t, n) {
      (typeof t != "string" || !t.length) && U("Text must be a non-empty string."), Fe("Text size", n);
      try {
        return mt(e.Text(t, n));
      } catch (o) {
        if (o instanceof e.FontError) throw new L("unsupported", `Text needs a font, and this package ships none (the upstream default font is left out): ${o.message}`, { cause: o });
        return K("Text", () => {
          throw o;
        });
      }
    },
    union: (t, ...n) => K("fuse (2D)", () => mt(n.length ? e.fuse(Ke(t), ...n.map(Ke)) : Ke(t))),
    subtract: (t, ...n) => K("cut (2D)", () => mt(n.length ? e.cut(Ke(t), ...n.map(Ke)) : Ke(t))),
    intersect: (t, ...n) => K("intersect (2D)", () => mt(n.length ? e.intersect(Ke(t), ...n.map(Ke)) : Ke(t))),
    hull: (...t) => (t.length || U("A hull needs at least one profile."), K("Hull (2D)", () => mt(e.Hull(...t.map(Ke))))),
    translate: (t, [n, o]) => (ve("Profile offset", n, o), K("translate (2D)", () => mt(Ke(t).translate([n, o, 0])))),
    rotate: (t, n) => (ve("Profile angle", n), K("rotate (2D)", () => mt(Ke(t).rotate(e.Axis.Z, n)))),
    scale: (t, [n, o]) => (ve("Profile scale", n, o), (n === 0 || o === 0) && U("A zero profile scale flattens the profile."), K("scale (2D)", () => mt(Ke(t).scale([n, o, 1])))),
    offset: (t, n, o) => (ve("Profile offset distance", n), K("offset (2D)", () => mt(e.offset(Ke(t), n, { corners: o ? "round" : "sharp" })))),
    bounds: (t) => {
      const n = Ke(t).bbox();
      return { min: [n.min.x, n.min.y], max: [n.max.x, n.max.y] };
    },
    area: (t) => K("area (2D)", () => Ke(t).area)
  };
}
var Me = (e) => [e.x, e.y, e.z], Tt = (e, t, n = 1) => [e[0] + t[0] * n, e[1] + t[1] * n, e[2] + t[2] * n], en = (e, t) => [e[0] - t[0], e[1] - t[1], e[2] - t[2]], tn = (e, t) => e[0] * t[0] + e[1] * t[1] + e[2] * t[2], xs = (e, t) => [
  e[1] * t[2] - e[2] * t[1],
  e[2] * t[0] - e[0] * t[2],
  e[0] * t[1] - e[1] * t[0]
], es = (e) => Math.hypot(e[0], e[1], e[2]), gt = (e, t) => es(en(e, t)), lt = (e) => {
  const t = es(e);
  return t > 1e-12 ? [e[0] / t, e[1] / t, e[2] / t] : [0, 0, 1];
}, uo = (e) => `${Math.round(e[0] * 1e3)},${Math.round(e[1] * 1e3)},${Math.round(e[2] * 1e3)}`, Ms = (e) => {
  const t = uo(Me(e.pointAt(0))), n = uo(Me(e.pointAt(1))), o = uo(Me(e.pointAt(0.5)));
  return t < n ? `${t}|${o}|${n}` : `${n}|${o}|${t}`;
};
function to(e, t, n, o) {
  if (es(xs(en(n, t), en(o, t))) < 1e-9) return null;
  const s = e.Polyline(t, n, o, { close: !0 });
  return e.fill([s], { tangent: !1 });
}
function kh(e, t, n, o) {
  const s = Tt(t, n), r = es(s);
  if (r < 1e-9) return Tt(e, t, o);
  const i = 1 + tn(t, n), a = i >= 0.25 ? o / i : Math.min(2.5 * o, o / Math.max(0.1, i)) / (r / 2);
  return i >= 0.25 ? Tt(e, s, a) : Tt(e, lt(s), Math.min(2.5 * o, o / Math.max(0.2, r / 2)));
}
function Nh(e, t) {
  const n = e.map((o, s) => [...o, t[s]]);
  for (let o = 0; o < 3; o++) {
    let s = o;
    for (let i = o + 1; i < 3; i++)
      Math.abs(n[i][o]) > Math.abs(n[s][o]) && (s = i);
    if (Math.abs(n[s][o]) < 1e-10) return null;
    [n[o], n[s]] = [n[s], n[o]];
    const r = n[o][o];
    for (let i = o; i < 4; i++) n[o][i] /= r;
    for (let i = 0; i < 3; i++) {
      if (i === o) continue;
      const a = n[i][o];
      for (let c = o; c < 4; c++) n[i][c] -= a * n[o][c];
    }
  }
  return [n[0][3], n[1][3], n[2][3]];
}
function Ph(e, t, n) {
  const o = [[0, 0, 0], [0, 0, 0], [0, 0, 0]], s = [0, 0, 0];
  for (const c of t)
    for (let f = 0; f < 3; f++) {
      s[f] += c[f] * n;
      for (let u = 0; u < 3; u++) o[f][u] += c[f] * c[u];
    }
  const r = lt(t.reduce((c, f) => Tt(c, f), [0, 0, 0])), i = Nh(o, s);
  if (i && es(i) <= 2.5 * n && tn(i, r) > 0)
    return Tt(e, i);
  const a = Math.max(0.4, Math.min(...t.map((c) => tn(c, r))));
  return Tt(e, r, n / a);
}
function xa(e, t, n, o, s) {
  const r = Ms(n), i = Me(n.pointAt(0)), a = Me(n.pointAt(1)), c = Me(n.pointAt(0.5)), f = lt(Me(t.normalAt(i))), u = lt(Me(t.normalAt(a))), l = lt(Me(t.normalAt(c))), h = Tt(i, f, o * s), d = Tt(a, u, o * s), p = Tt(c, l, o * s), m = Me(t.center());
  for (const b of e.faces()) {
    if (gt(Me(b.center()), m) < 1e-3) continue;
    const g = [...b.edges()];
    if (!g.some((M) => Ms(M) === r)) continue;
    let w = null, v = 1 / 0;
    for (const M of g) {
      if (Ms(M) === r) continue;
      const A = Me(M.pointAt(0.5)), T = Me(M.pointAt(0)), y = Me(M.pointAt(1)), S = Math.min(gt(T, h) + gt(y, d), gt(T, d) + gt(y, h)), E = gt(A, p) + S * 0.5;
      E < v && (v = E, w = M);
    }
    if (w && v < Math.max(0.5, s * 0.5))
      return { wall: b, offsetEdge: w };
  }
  return null;
}
function Ma(e, t, n) {
  const o = Me(e.pointAt(0)), s = Me(e.pointAt(1)), r = gt(s, t) < gt(o, t), i = [];
  for (let a = 0; a < n; a++) {
    const c = r ? 1 - a / (n - 1) : a / (n - 1);
    i.push(Me(e.pointAt(c)));
  }
  return i;
}
function hr(e, t, n, o = !1) {
  if (o)
    try {
      return e.thicken(t, n, { both: !1 });
    } catch {
    }
  const s = [...t.faces()];
  if (s.length < 2)
    return e.thicken(t, n, { both: !1 });
  const r = Math.sign(n), i = Math.abs(n), a = s.map((g) => e.thicken(g.toShell(), n, { both: !1 })), c = /* @__PURE__ */ new Map();
  for (let g = 0; g < s.length; g++)
    for (const x of s[g].edges()) {
      const w = Ms(x);
      let v = c.get(w);
      v || (v = { edge: x, faceIndices: [] }, c.set(w, v)), v.faceIndices.includes(g) || v.faceIndices.push(g);
    }
  const f = s.map((g) => Me(g.center())), u = [];
  let l = !1;
  for (const { edge: g, faceIndices: x } of c.values()) {
    if (x.length !== 2) continue;
    const [w, v] = x, M = Me(g.pointAt(0.5)), A = lt(Me(s[w].normalAt(M))).map((Q) => Q * r), T = lt(Me(s[v].normalAt(M))).map((Q) => Q * r);
    if (tn(A, T) > 1 - 1e-6) continue;
    const y = lt(en(Me(g.pointAt(0.55)), Me(g.pointAt(0.45))));
    let S = lt(xs(T, y));
    if (tn(S, en(f[v], M)) < 0 && (S = [-S[0], -S[1], -S[2]]), tn(A, S) >= -1e-4) {
      l = !0;
      continue;
    }
    const E = xa(a[w], s[w], g, r, i), P = xa(a[v], s[v], g, r, i);
    if (!E || !P)
      throw new Error("Could not locate crease side wall on thickened face.");
    const C = Me(g.pointAt(0)), R = Me(g.pointAt(1)), O = Tt(C, en(R, C), 0.5), I = gt(M, O) < 1e-5 * Math.max(1, gt(C, R)), k = I ? 2 : 9, _ = Tt(C, lt(Me(s[w].normalAt(C))), r * i), N = Tt(C, lt(Me(s[v].normalAt(C))), r * i), F = gt(Me(E.offsetEdge.pointAt(1)), _) < gt(Me(E.offsetEdge.pointAt(0)), _), D = gt(Me(P.offsetEdge.pointAt(1)), N) < gt(Me(P.offsetEdge.pointAt(0)), N), B = Ma(E.offsetEdge, _, k), X = Ma(P.offsetEdge, N, k), j = [];
    for (let Q = 0; Q < k; Q++) {
      const be = Q / (k - 1), fe = Me(g.pointAt(be)), z = lt(en(B[Q], fe)), G = lt(en(X[Q], fe));
      j.push(kh(fe, z, G, i));
    }
    const V = [...j].reverse(), J = I ? e.Line(j[0], j[1]) : e.Spline(...j), ne = I ? e.Line(V[0], V[1]) : e.Spline(...V);
    u.push({
      edge: g,
      fa: w,
      fb: v,
      wallA: E.wall,
      wallB: P.wall,
      offsetEdgeA: E.offsetEdge,
      offsetEdgeB: P.offsetEdge,
      revA: F,
      revB: D,
      mitreEdge: J,
      mitreEdgeRev: ne,
      p0: C,
      p1: R,
      pa0: B[0],
      pa1: B[k - 1],
      pb0: X[0],
      pb1: X[k - 1],
      m0: j[0],
      m1: j[k - 1]
    });
  }
  const h = /* @__PURE__ */ new Map();
  for (const g of u)
    for (const [x, w] of [[g.p0, 0], [g.p1, 1]]) {
      const v = uo(x);
      let M = h.get(v);
      M || (M = { pos: x, creases: [] }, h.set(v, M)), M.creases.push({ crease: g, end: w });
    }
  const d = (g, x) => {
    if (g.creases.length < 2) return null;
    const w = g.pos, v = /* @__PURE__ */ new Set(), M = [], A = /* @__PURE__ */ new Set(), T = (_, N) => {
      const F = uo(_);
      A.has(F) || (A.add(F), M.push({ pt: _, isMitre: N }));
    };
    for (const { crease: _, end: N } of g.creases)
      v.add(_.fa), v.add(_.fb), T(N === 0 ? _.pa0 : _.pa1, !1), T(N === 0 ? _.pb0 : _.pb1, !1), T(N === 0 ? _.m0 : _.m1, !0);
    if (M.length < 3) return null;
    const y = [...v].map((_) => lt(Me(s[_].normalAt(w))).map((N) => N * r)), S = lt(y.reduce((_, N) => Tt(_, N), [0, 0, 0])), E = Ph(w, y, i), P = Math.abs(S[0]) < 0.9 ? [1, 0, 0] : [0, 1, 0], C = lt(xs(S, P)), R = xs(S, C);
    M.sort((_, N) => {
      const F = en(_.pt, w), D = en(N.pt, w);
      return Math.atan2(tn(F, R), tn(F, C)) - Math.atan2(tn(D, R), tn(D, C));
    });
    const O = [], I = [];
    for (let _ = 0; _ < M.length; _++) {
      const N = M[_].pt, F = M[(_ + 1) % M.length].pt, D = to(e, E, N, F);
      if (D && O.push(D), x) {
        const B = to(e, w, N, F);
        B && I.push(B);
      }
    }
    if (!x) return O;
    const [k] = e.stitch(...O, ...I, { report: !0 });
    return k instanceof e.Part ? k : null;
  };
  if (!l && u.length > 0) {
    const g = [];
    for (const M of u)
      g.push(M.wallA, M.wallB);
    const x = (M) => g.some((A) => A.equals(M)), w = [];
    for (const M of a)
      for (const A of M.faces())
        x(A) || w.push(A.toShell());
    for (const M of u) {
      w.push(e.ruled(M.offsetEdgeA, M.revA ? M.mitreEdgeRev : M.mitreEdge)), w.push(e.ruled(M.revB ? M.mitreEdgeRev : M.mitreEdge, M.offsetEdgeB));
      for (const [A, T, y, S] of [
        [M.p0, M.pa0, M.pb0, M.m0],
        [M.p1, M.pa1, M.pb1, M.m1]
      ]) {
        const E = h.get(uo(A));
        if (!E || E.creases.length < 2) {
          const P = to(e, A, T, S), C = to(e, A, S, y);
          P && w.push(P), C && w.push(C);
        }
      }
    }
    for (const M of h.values()) {
      const A = d(M, !1);
      A && w.push(...A);
    }
    const [v] = e.stitch(...w, { tolerance: 1e-3, report: !0 });
    if (v instanceof e.Part) return v;
  }
  const p = [...a];
  for (const g of u) {
    const x = [
      g.wallA.toShell(),
      g.wallB.toShell(),
      e.ruled(g.offsetEdgeA, g.revA ? g.mitreEdgeRev : g.mitreEdge),
      e.ruled(g.revB ? g.mitreEdgeRev : g.mitreEdge, g.offsetEdgeB)
    ];
    for (const [v, M, A, T] of [
      [g.p0, g.pa0, g.pb0, g.m0],
      [g.p1, g.pa1, g.pb1, g.m1]
    ]) {
      const y = to(e, v, M, T), S = to(e, v, T, A);
      y && x.push(y), S && x.push(S);
    }
    const [w] = e.stitch(...x, { tolerance: 1e-3, report: !0 });
    w instanceof e.Part && p.push(w);
  }
  for (const g of h.values()) {
    const x = d(g, !0);
    x && p.push(x);
  }
  let m = p[0];
  const b = p.slice(1);
  for (; b.length; ) {
    let g = !1;
    for (let x = 0; x < b.length; x++)
      try {
        m = e.fuse(m, b[x]), b.splice(x, 1), g = !0;
        break;
      } catch {
      }
    if (!g) {
      m = e.fuse(m, ...b);
      break;
    }
  }
  return m;
}
function va(e, t, n) {
  const o = t.map((i) => ({ c: Me(i.center()), area: i.area })), s = Math.min(0.25 * Math.abs(n), 0.1), r = [];
  for (const i of e.faces()) {
    const a = Me(i.center()), c = i.area;
    o.some((u) => gt(a, u.c) < s && Math.abs(c - u.area) < 0.01 * Math.max(1, u.area)) || r.push(i.toShell());
  }
  return r;
}
function _h(e, t, n, o) {
  return e.scope(() => {
    if (!o) return hr(e, t, n);
    const s = n / 2, r = hr(e, t, s, !0), i = hr(e, t, -s, !0), a = [...t.faces()], c = [...va(r, a, s), ...va(i, a, s)], [f] = e.stitch(...c, { tolerance: 1e-3, report: !0 });
    return f instanceof e.Part ? f : e.fuse(r, i);
  });
}
var Po = (e) => [e.x, e.y, e.z], Bs = 1e5;
function Wc(e, t, n) {
  return !Array.isArray(t) || t.length < n || t.some((o) => !Array.isArray(o) || o.length !== t[0].length) || t[0].length < n ? U(`${e} needs at least ${n} x ${n} points, in rows of equal length.`) : (t.length * t[0].length > Bs && U(`${e} takes at most ${Bs.toLocaleString("en")} points.`), t.map((o) => o.map((s) => Te(Lt(`${e} points`, s)))));
}
function Ch({ sm: e, sheet: t }) {
  return {
    grid: (n, o = {}) => {
      const s = Wc("A surface grid", n, 4);
      return K("surface", () => t("surface", e.surface(s, { interpolate: o.interpolate ?? !0 })));
    },
    fitPoints: (n, o = {}) => {
      (!Array.isArray(n) || n.length < 4 || n.length > Bs) && U(`A point cloud needs from 4 to ${Bs.toLocaleString("en")} points.`);
      const s = n.map((i) => Te(Lt("Cloud points", i))), r = Oh(o);
      return K("surface", () => {
        const [i, a] = e.surface(s, { ...r, report: !0 }), c = { maxDistance: a.maxDistance, rmsDistance: a.rmsDistance, distances: [...a.distances] };
        return { sheet: t("surface", i), report: c };
      });
    },
    nurbs: (n) => {
      const o = Fh(n);
      return K("nurbsSurface", () => t("nurbsSurface", e.Shell.fromNurbs(o)));
    },
    ruled: (n, o) => K("ruled", () => e.scope(() => t("ruled", e.ruled(Or(e, n), Or(e, o))))),
    fill: (n, o = {}) => {
      (!Array.isArray(n) || !n.length) && U("A fill needs the curves around it.");
      const s = o.tangent ?? n.every((r) => "edgeIndices" in r);
      return K("fill", () => e.scope(() => t("fill", e.fill(n.flatMap((r) => Kc(e, r)), { tangent: s }))));
    },
    facesOf: (n, o) => K("stitch", () => {
      const s = Js(xi(n), o), r = e.stitch(...s);
      return r instanceof e.Part && U("These faces close around a volume: they are a solid, not a sheet."), t("stitch", r);
    })
  };
}
function Oh({ controls: e, smoothing: t }) {
  const n = e === void 0 ? [] : typeof e == "number" ? [e] : [...e];
  return (n.some((o) => !Number.isInteger(o) || o < 4 || o > 64) || n.length > 2) && U("A fitted surface takes from 4 to 64 control points each way."), t !== void 0 && !(t >= 0 && t <= 1) && U("The smoothing must lie between 0 and 1."), { ...e === void 0 ? {} : { controls: typeof e == "number" ? e : [e[0], e[1]] }, ...t === void 0 ? {} : { smoothing: t } };
}
function Fh(e) {
  if (!e || !Array.isArray(e.degrees) || !Array.isArray(e.knots)) return U("NURBS surface data is { degrees, knots, points, weights }.");
  const t = Wc("A NURBS surface", e.points, 2), [n, o] = e.degrees;
  Cr("A NURBS surface along u", e.knots[0], t.length, n), Cr("A NURBS surface along v", e.knots[1], t[0].length, o);
  const s = e.weights ?? null;
  if (s) {
    (s.length !== t.length || s.some((r) => r.length !== t[0].length)) && U("A NURBS surface needs one weight per control point, in the same rows.");
    for (const r of s) Fe("NURBS weights", ...r);
  }
  return { degrees: [n, o], knots: [[...e.knots[0]], [...e.knots[1]]], points: t, weights: s?.map((r) => [...r]) ?? null };
}
function Rh({ sm: e, sheet: t, solid: n }) {
  return {
    stitch: (o, s = {}) => ((!Array.isArray(o) || !o.length) && U("Stitching needs at least one sheet."), s.tolerance !== void 0 && Fe("Stitch tolerance", s.tolerance), K("stitch", () => {
      const [r, i] = e.stitch(...o.map(ft), { tolerance: s.tolerance ?? null, report: !0 }), a = { sewnEdges: i.sewnEdges, openEdges: i.openEdges, maxGap: i.maxGap, turnedFaces: i.turnedFaces, tolerance: i.tolerance };
      return r instanceof e.Part ? { kind: "solid", solid: Zt(r), report: a } : { kind: "sheet", sheet: t("stitch", r), report: a };
    })),
    fillet: (o, s, r, i = {}) => {
      Fe("Surface fillet radius", r);
      const { radius2: a, shape: c = "round", sides: f = [1, 1], trim: u = !1 } = i;
      return c !== "round" && c !== "chamfer" && U("A surface fillet's shape must be 'round' or 'chamfer'."), a !== void 0 && (Fe("Surface fillet radius2", a), c !== "chamfer" && U("Only a chamfer takes a second distance.")), (!Array.isArray(f) || f.length !== 2 || f.some((l) => l !== 1 && l !== -1)) && U("The sides of a surface fillet are 1 or -1, one per face."), K("surfaceFillet", () => t("surfaceFillet", e.surfaceFillet(ft(o), ft(s), r, { radius2: a ?? null, shape: c, sides: [f[0], f[1]], trim: u })));
    },
    thicken: (o, s, r = {}) => {
      ve("Sheet thickness", s), s === 0 && U("The sheet thickness must not be 0.");
      const i = r.both ?? !1;
      return K("thicken", () => {
        const a = ft(o);
        try {
          return n("thicken", e.thicken(a, s, { both: i }));
        } catch (c) {
          if ([...a.faces()].length < 2) throw c;
          try {
            return n("thicken", _h(e, a, s, i));
          } catch {
            throw c;
          }
        }
      });
    },
    split: (o, s) => K("split", () => {
      const [r, i] = e.split(me(o), ft(s), "both");
      return [n("split", r), n("split", i)];
    }),
    trim: (o, s, r) => (r !== "outside" && r !== "inside" && U("Trim keeps the part 'outside' or 'inside' the solid."), K("trim", () => {
      const i = ft(o), a = me(s), c = r === "outside" ? e.cut(i, a) : e.intersect(i, a);
      return [...c.faces()].length || U(`Nothing of the sheet lies ${r} the solid.`), t("trim", c);
    }))
  };
}
function Dh({ sm: e }) {
  return {
    translate: (t, n) => (ve("Translation", ...n), K("translate", () => Fo(ft(t).translate(Te(n))))),
    rotate: (t, n, o, s = [0, 0, 0]) => {
      const r = Mn("Rotation axis", n);
      return ve("Rotation angle and pivot", o, ...s), K("rotate", () => Fo(ft(t).rotate(new e.Axis(Te(s), r), o)));
    },
    mirror: (t, n, o = [0, 0, 0]) => {
      const s = Mn("Mirror normal", n);
      return ve("Mirror origin", ...o), K("mirror", () => Fo(ft(t).mirror(new e.Plane(Te(o), void 0, s))));
    },
    scale: (t, n) => (ve("Scale factors", ...n), n.some((o) => o === 0) && U("A zero scale factor flattens the sheet."), K("scale", () => Fo(ft(t).scale(Te(n), [0, 0, 0]))))
  };
}
function zh({ sm: e }, t) {
  const n = (o, s) => Js(xi(o), [s])[0];
  return {
    area: (o) => K("area", () => ft(o).area),
    // The box takes its points from faces, edges and vertices, which a sheet has as a solid does.
    bbox: (o) => K("bbox", () => Uc(ft(o))),
    problems: (o) => K("check", () => ft(o).check().map((s) => s.message)),
    topology: (o) => K("topology", () => e.scope(() => Vc(ft(o)))),
    tessellate: (o, s = {}) => {
      const { tolerance: r, angle: i } = t(s);
      return K("mesh", () => e.scope(() => {
        const a = ft(o).mesh(r, i), c = Float64Array.from(a.vertices), f = Uint32Array.from(a.triangles);
        return { positions: c, normals: Rc(c, f), indices: f };
      }));
    },
    exportStep: (o, s = {}) => {
      const r = s.name ?? "sheet";
      return (typeof r != "string" || !r || r.length > 1e3) && U("The sheet name must have 1 to 1,000 characters."), K("toStep", () => e.toStep(ft(o), { name: r }));
    },
    nurbsOf: (o, s) => K("nurbs", () => {
      const r = n(o, s).nurbs();
      return { degrees: [r.degrees[0], r.degrees[1]], knots: [[...r.knots[0]], [...r.knots[1]]], points: r.points.map((i) => i.map(Po)), weights: r.weights?.map((i) => [...i]) ?? null };
    }),
    curvatureAt: (o, s, r) => {
      const i = r === void 0 ? null : Te(Lt("Curvature point", r));
      return K("curvatureAt", () => {
        const a = n(o, s).curvatureAt(i);
        return { k1: a.k1, k2: a.k2, direction1: Po(a.dir1), direction2: Po(a.dir2), normal: Po(a.normal), point: Po(a.point), mean: a.mean, gaussian: a.gaussian };
      });
    }
  };
}
function Lh(e, t) {
  return { ...Ch(e), ...Rh(e), ...Dh(e), ...zh(e, t) };
}
var Ko = (e) => [e.x, e.y, e.z], Bh = 0.44, $a = 0.11, Uh = (e, t) => Math.min(0.5, Math.max(0, (0.65 + 0.5 * Math.log10(e / t)) / 2));
function Do(e) {
  return (typeof e != "number" || !(e >= 0 && e <= 1)) && U(`A K-factor lies between 0 and 1 (got ${String(e)}).`), e;
}
function Yc(e) {
  if (e === void 0) return null;
  if (typeof e == "number") return Do(e);
  if (e === "din6935") return e;
  if (Array.isArray(e)) {
    const n = e;
    (!n.length || n.some((o) => !Array.isArray(o) || o.length !== 2)) && U("A K-factor table holds [radius / thickness, k] pairs.");
    for (const [o, s] of n)
      Fe("K-factor table ratios", o), Do(s);
    return n.map(([o, s]) => [o, s]);
  }
  const t = e?.byRadius;
  return !t || typeof t != "object" ? U("The K-factor must be a number, 'din6935', [radius / thickness, k] pairs or { byRadius }.") : new Map(Object.entries(t).map(([n, o]) => (Fe("K-factor radii", Number(n)), [Number(n), Do(o)])));
}
var Ea = (e) => e === void 0 ? {} : { kFactor: Do(e) };
function Sa(e) {
  ve("Bend radius", e), e < $a && U(`The inside bend radius must be at least ${$a} mm.`);
}
function Ta(e, t) {
  try {
    return $i(e, t);
  } catch (n) {
    if (n instanceof RangeError) return U(n.message);
    throw n;
  }
}
var Zc = (e) => ({
  angle: e.angle,
  radius: e.radius,
  thickness: e.thickness,
  kFactor: e.kFactor,
  length: e.length,
  allowance: e.allowance,
  axis: e.axis ? { origin: Ko(e.axis.origin), direction: Ko(e.axis.direction) } : null
});
function Gh(e) {
  const t = e.line ?? U("The flat pattern gives a bend without a line.");
  return { ...Zc(e), line: [Ko(t.start), Ko(t.end)], direction: e.direction === "down" ? "down" : "up" };
}
function Aa(e, t) {
  return { kFactor: Yc(t.kFactor), fixed: t.fixedFace === void 0 ? null : Js(e, [t.fixedFace])[0] };
}
function jh({ sm: e, solid: t }) {
  const n = (o, s, r) => {
    if (s && typeof s == "object" && "edgeIndex" in s) return Ta(o, [s.edgeIndex])[0];
    if (!Array.isArray(s) || s.length !== 2) return U("A fold line is two points or { edgeIndex }.");
    const [i, a] = s.map((f) => Te(Lt("Fold line points", f))), c = [a[0] - i[0], a[1] - i[1], a[2] - i[2]];
    return Math.hypot(...c) > 1e-9 || U("The two points of a fold line must differ."), r ? e.Line(i, a) : new e.Axis(i, c);
  };
  return {
    fold: (o, s, r, i) => {
      ve("Fold angle", r), (r === 0 || Math.abs(r) > 180) && U("The fold angle must lie between -180 and 180 degrees and not be 0."), Sa(i?.radius);
      const { radius: a, kFactor: c, partial: f = !1 } = i, u = i.fixed === void 0 ? null : Te(Lt("Fixed point", i.fixed));
      return K("fold", () => {
        const l = me(o);
        return t("fold", e.fold(l, n(l, s, f), r, { radius: a, ...Ea(c), fixed: u, partial: f }));
      });
    },
    flange: (o, s, r, i) => {
      Fe("Flange length", r), Sa(i?.radius);
      const { radius: a, angle: c = 90, kFactor: f } = i;
      return ve("Flange angle", c), (c === 0 || Math.abs(c) >= 180) && U("The flange angle must lie between -180 and 180 degrees and not be 0."), K("flange", () => {
        const u = me(o), l = Ta(u, s);
        return t("flange", e.flange(u, l.length === 1 ? l[0] : new e.ShapeList(...l), r, { radius: a, angle: c, ...Ea(f) }));
      });
    }
  };
}
function Vh(e, t) {
  const n = e.includes(`\r
`) ? `\r
` : `
`, o = e.split(n), s = [];
  for (let b = 0; b + 1 < o.length; b += 2) s.push([o[b], o[b + 1]]);
  const r = (b, g, x) => s[b]?.[0].trim() === g && (x === void 0 || s[b][1] === x), i = (b, g, x) => {
    for (let w = b; w < s.length; w++) if (r(w, g, x)) return w;
    throw new Error(`the DXF writer wrote no ${x}`);
  };
  let a = 0;
  for (let b = i(0, "2", "ENTITIES"); !r(b, "0", "ENDSEC"); b++) r(b, "8", "0") && (s[b][1] = t[a++] ?? "0");
  if (a !== t.length) throw new Error(`the DXF writer wrote ${a} bend lines of ${t.length}`);
  const c = i(0, "2", "LAYER"), f = i(c, "2", "0"), u = i(0, "9", "$HANDSEED") + 1;
  let l = f, h = f + 1;
  for (; !r(l, "0"); ) l--;
  for (; !r(h, "0"); ) h++;
  let d = parseInt(s[u][1], 16);
  const p = [...new Set(t)].flatMap((b) => s.slice(l, h).map(([g, x]) => [g, g.trim() === "5" ? (d++).toString(16).toUpperCase() : g.trim() === "2" ? b : x])), m = s.findIndex((b, g) => g > c && r(g, "70"));
  return s[m][1] = String(Number(s[m][1]) + new Set(t).size), s[u][1] = d.toString(16).toUpperCase(), s.splice(h, 0, ...p), s.flat().join(n) + n;
}
function Xh({ sm: e, solid: t }) {
  return {
    bends: (n, o = {}) => K("bends", () => me(n).bends({ kFactor: Yc(o.kFactor) }).map(Zc)),
    unfold: (n, o = {}) => K("unfold", () => {
      const s = me(n);
      return t("unfold", e.unfold(s, Aa(s, o)));
    }),
    flatPattern: (n, o = {}) => K("flatPattern", () => {
      const s = me(n), r = e.flatPattern(s, Aa(s, o)), i = Zt(r.part), a = mt(r.outline);
      return {
        solid: i,
        outline: a,
        bends: r.bends.map(Gh),
        thickness: r.thickness,
        kFactor: r.kFactor,
        size: Ko(r.size),
        dispose: () => {
          i.dispose(), a.dispose();
        }
      };
    }),
    flatPatternDxf: (n, o = {}) => {
      const { unit: s = "mm", curves: r = "exact", bendLines: i = !0 } = o;
      return ["mm", "cm", "m", "inch", "ft"].includes(s) || U("The DXF unit must be mm, cm, m, inch or ft."), r !== "exact" && r !== "arcs" && U("DXF curves must be 'exact' or 'arcs'."), K("toDxf", () => e.scope(() => {
        const a = i ? n.bends : [], c = e.toDxf([Ke(n.outline).named("OUTLINE"), ...a.map((f) => e.Line(Te(f.line[0]), Te(f.line[1])))], { unit: s, curves: r });
        return a.length ? Vh(c, a.map((f) => f.direction === "up" ? "BEND_UP" : "BEND_DOWN")) : c;
      }));
    }
  };
}
function Hh({ sm: e }) {
  const t = (n, o) => {
    Fe("Bend angle, radius and thickness", n, o?.radius, o?.thickness);
    const { radius: s, thickness: r } = o;
    return { radius: s, thickness: r, kFactor: o.kFactor === "din6935" ? Uh(s, r) : Do(o.kFactor ?? Bh) };
  };
  return {
    bendAllowance: (n, o) => {
      const s = t(n, o);
      return K("bendAllowance", () => e.bendAllowance(n, s));
    },
    bendDeduction: (n, o) => {
      const s = t(n, o);
      return n >= 180 && U("A bend deduction exists below 180 degrees only."), K("bendDeduction", () => e.bendDeduction(n, s));
    }
  };
}
var Kh = (e) => ({ ...jh(e), ...Xh(e), ...Hh(e) }), Wh = 0.01, Yh = 10, Zh = "MIT AND Apache-2.0", Un = 65536, Fr, no, qh = () => new URL("" + new URL("smlibwasm-BqML84lg.wasm", import.meta.url).href, import.meta.url);
async function Jh(e) {
  if (e.wasmModule) return e.wasmModule;
  if (e.wasmBinary) return e.wasmBinary;
  const t = qh(), n = e.locateFile ? e.locateFile("smlibwasm.wasm", new URL(".", t).href) : t.href, o = !!globalThis.process?.versions?.node;
  if (n.startsWith("file:") || o && !/^[a-z]+:/i.test(n)) {
    const { readFile: r } = await import("../geometry.worker-BseGk5Fv.js").then(function(a) {
      return a.e0;
    }), { fileURLToPath: i } = await import("../geometry.worker-BseGk5Fv.js").then(function(a) {
      return a.e0;
    });
    return r(n.startsWith("file:") ? i(n) : n);
  }
  const s = await fetch(n);
  if (!s.ok) throw new Error(`fetching ${n}: ${s.status} ${s.statusText}`);
  return new Uint8Array(await s.arrayBuffer());
}
var cn = { module: "a", name: "D" };
function Qh(e, t, n) {
  const o = Math.floor(t / Un);
  return (s, r) => {
    let i;
    const a = s[cn.module], c = a?.[cn.name];
    return a && typeof c == "function" && (a[cn.name] = (f) => {
      i = f >>> 0;
      try {
        return c(f);
      } finally {
        i = void 0;
      }
    }), (async () => {
      if (!a || typeof c != "function") throw new Error(`the loader has no heap-resize import ${cn.module}.${cn.name} to hold the memory ceiling with`);
      const f = await Jh(e), u = f instanceof WebAssembly.Module ? f : await WebAssembly.compile(f);
      if (!WebAssembly.Module.imports(u).some((p) => p.module === cn.module && p.name === cn.name && p.kind === "function"))
        throw new Error(`the module imports no function ${cn.module}.${cn.name}: it is not the pinned smlibwasm build`);
      const l = await WebAssembly.instantiate(u, s), h = Object.values(l.exports).find((p) => p instanceof WebAssembly.Memory);
      if (!h) throw new Error("the module exports no memory");
      if (h.buffer.byteLength > o * Un) throw new Error(`the memory ceiling ${t} bytes is below the module's initial ${h.buffer.byteLength} bytes`);
      const d = h.grow.bind(h);
      Object.defineProperty(h, "grow", {
        configurable: !0,
        value: (p) => {
          const m = h.buffer.byteLength / Un;
          if (i === void 0 || Math.ceil(i / Un) > o || m >= o) throw new RangeError(`WebAssembly memory ceiling of ${o * Un} bytes reached`);
          return d(Math.min(p, o - m));
        }
      }), r(l);
    })().catch((f) => n(f instanceof Error ? f : new Error(String(f)))), {};
  };
}
async function ed(e) {
  const { init: t } = await import("./chunk-WNM5TYC5-5-A5LTcp.js").then(function(r) {
    return r.c;
  }), { maxMemoryBytes: n, ...o } = e, s = { ...o };
  delete s.guardSeconds;
  try {
    if (n === void 0) return await t(s);
    (!(n > 0) || !Number.isFinite(n)) && U("maxMemoryBytes must be a positive number of bytes.");
    const r = Math.floor(n / Un) * Un;
    if (no)
      return r !== no.bytes && U(`The kernel was loaded with a memory ceiling of ${no.bytes} bytes; it loads once per process or worker.`), await no.loaded;
    let i = () => {
    };
    const a = new Promise((f, u) => {
      i = u;
    }), c = Promise.race([t({ instantiateWasm: Qh(s, n, i) }), a]);
    no = { bytes: r, loaded: c };
    try {
      const f = await c;
      return Fr = r, f;
    } catch (f) {
      throw no = void 0, f;
    }
  } catch (r) {
    throw r instanceof L ? r : new L("invalid-input", `Could not load SMLib: ${r instanceof Error ? r.message : String(r)}`, { cause: r });
  }
}
var Rr = (e) => {
  const t = e.tolerance ?? Wh, n = e.angleDeg ?? Yh;
  return Fe("Tessellation tolerance and angle", t, n), { tolerance: t, angle: n };
};
function td({ sm: e, solid: t }) {
  return {
    box(n) {
      return Fe("Box size", ...n), K("Box", () => t("Box", e.Box(n[0], n[1], n[2])));
    },
    cylinder(n, o) {
      return Fe("Cylinder radius and height", n, o), K("Cylinder", () => t("Cylinder", e.Cylinder(n, o)));
    },
    cone(n, o, s) {
      return ve("Cone radii", n, o), Fe("Cone height", s), (n < 0 || o < 0 || !(n > 0 || o > 0)) && U("Cone radii must be non-negative and not both zero."), K("Cone", () => t("Cone", n === o ? e.Cylinder(n, s) : e.Cone(n, o, s)));
    },
    sphere(n) {
      return Fe("Sphere radius", n), K("Sphere", () => t("Sphere", e.Sphere(n)));
    },
    torus(n, o) {
      return Fe("Torus radii", n, o), o >= n && U("The tube radius must be smaller than the major radius."), K("Torus", () => t("Torus", e.Torus(n, o)));
    },
    polyhedron(n, o) {
      (!Array.isArray(n) || n.length < 4 || !Array.isArray(o) || o.length < 4) && U("A polyhedron needs at least four points and four faces.");
      for (const s of n) ve("Polyhedron points", s[0], s[1], s[2]);
      for (const s of o) (!Array.isArray(s) || s.length < 3 || s.some((r) => !Number.isInteger(r) || r < 0 || r >= n.length)) && U("Polyhedron faces must index at least three existing points.");
      return K("stitch (polyhedron)", () => e.scope(() => {
        const s = fh(n, o).map((i) => {
          const a = i.map((c) => Te(n[c]));
          return e.makeFace(e.Polyline(...a, a[0]));
        }), r = e.stitch(...s);
        return (!(r instanceof e.Part) || !r.isValid()) && U("The polyhedron faces do not close around a valid solid."), Zt(r);
      }));
    }
  };
}
function qc(e, t, n) {
  return (Wu(t, n) ?? U("The loft sections cannot be matched vertex to vertex.")).map((s) => new e.Wire(s.map((r, i) => e.Line(Te(r), Te(s[(i + 1) % s.length])))));
}
var nd = 1e-6, Dn = (e) => [e.x, e.y, e.z];
function od(e, t) {
  const n = t.map((a, c) => sd(a, c));
  if (n.every((a) => a.every((c) => c.geomType === "line")))
    return qc(e, n.map((a) => a.map((c) => Dn(c.start))), "closest");
  if (n.some((a) => a.length !== n[0].length))
    throw new L("unsupported", `Loft pairing 'closest' matches sections with different edge counts (${n.map((a) => a.length).join(", ")}) only when every edge is straight; these have curved edges. Use pairing 'authored', or give the sections equal edge counts.`);
  const o = (a) => a.some((c, f) => {
    const u = a[(f + a.length - 1) % a.length].tangentAt(1), l = c.tangentAt(0);
    return Math.acos(Math.max(-1, Math.min(1, u.x * l.x + u.y * l.y + u.z * l.z))) > nd;
  });
  if (!n.some(o)) return;
  const s = n.map((a) => ({ pos: rd(a), axis: [0, 0, 1] })), r = Bc(n.map((a) => a.map((c) => Dn(c.start))), s), i = t.map((a) => !!Ds(a.profile));
  return n.map((a, c) => {
    const { start: f, forward: u } = r[c], l = a.length, h = Array.from({ length: l }, (d, p) => u ? a[(f + p) % l] : a[((f - 1 - p) % l + l) % l]);
    return new e.Wire(h.map((d) => {
      const [p, m] = u ? [d.start, d.end] : [d.end, d.start];
      if (d.geomType === "line") return e.Line(Dn(p), Dn(m));
      if (d.geomType === "circle") return e.ThreePointArc(Dn(p), Dn(d.pointAt(0.5)), Dn(m));
      if (u && i[c]) return d;
      throw new L("unsupported", `Loft pairing 'closest' would run section ${c + 1} ${u ? "from another vertex" : "the other way round"}, and it has a ${d.geomType} edge, which this kernel re-starts only as drawn in a path profile; it re-starts lines and circular arcs. Use pairing 'authored', or draw the section from the vertex and in the direction it pairs with.`);
    }));
  });
}
function sd(e, t) {
  const n = (i) => {
    throw new L("unsupported", `Loft pairing 'closest' needs single-outline sections; section ${t + 1} ${i}. Use pairing 'authored' for it.`);
  };
  let o = Ds(e.profile);
  if (!o) {
    const i = [...Ke(e.profile).faces()];
    i.length !== 1 && n(`has ${i.length} regions`), [...i[0].innerWires()].length && n("has holes"), o = i[0].outerWire();
  }
  const s = [...o.translate(Te(e.at)).edges()], r = (i, a) => Math.hypot(i.x - a.x, i.y - a.y, i.z - a.z) <= 1e-7;
  for (let i = 0; i < s.length; i++) {
    const a = s[i], c = s[(i + 1) % s.length];
    r(a.end, c.start) || n("is not one closed chain of edges"), a.isClosed && s.length > 1 && n("has a closed edge among others");
  }
  return s;
}
function rd(e) {
  let n = 0;
  const o = [0, 0, 0];
  for (const s of e) {
    const r = s.length;
    for (let i = 0; i <= 64; i++) {
      const a = (i === 0 || i === 64 ? 1 : i % 2 ? 4 : 2) * r / 192, c = s.pointAt(i / 64);
      o[0] += a * c.x, o[1] += a * c.y, o[2] += a * c.z;
    }
    n += r;
  }
  return [o[0] / n, o[1] / n, o[2] / n];
}
function id(e) {
  const { sm: t, solid: n } = e;
  return {
    extrude(o, s) {
      return Fe("Extrusion height", s), K("extrude", () => n("extrude", t.extrude(Ke(o), s)));
    },
    revolve(o, s) {
      return ve("Revolution angle", s), (s === 0 || Math.abs(s) > 360) && U("Revolution angle must be in (0, 360] degrees in magnitude."), K("revolve", () => t.scope(() => {
        const r = Ke(o).rotate(t.Axis.X, 90), i = t.revolve(r, t.Axis.Z, Math.abs(s));
        return n("revolve", s < 0 ? i.mirror(new t.Plane([0, 0, 0], void 0, [0, 1, 0])) : i);
      }));
    },
    loft(o, s = {}) {
      (!Array.isArray(o) || o.length < 2) && U("A loft needs at least two sections.");
      for (const i of o) ve("Loft section position", ...i.at);
      const r = s.pairing ?? "authored";
      return r !== "authored" && r !== "closest" && U(`Unknown loft pairing '${String(r)}' (authored or closest).`), K("loft", () => t.scope(() => {
        const i = !!s.ruled, a = o.map((l) => aa(l.profile)?.length), c = a.some((l) => l !== a[0]);
        if (a.every((l) => l !== void 0) && (c || r === "closest"))
          return n("loft", t.loft(qc(t, o.map((l) => aa(l.profile).map((h) => [h[0] + l.at[0], h[1] + l.at[1], h[2] + l.at[2]])), r), { ruled: i }));
        if (r === "closest") {
          const l = od(t, o);
          if (l) return n("loft", t.loft(l, { ruled: i }));
        }
        const u = (o.every((l) => Ds(l.profile)) ? o.map((l) => Ds(l.profile).translate(Te(l.at))) : void 0) ?? o.map((l) => Ke(l.profile).translate(Te(l.at)));
        return n("loft", t.loft(u, { ruled: i }));
      }));
    },
    sweep: (o, s, r = {}) => vh(e, o, s, r)
  };
}
function ad({ sm: e, solid: t }) {
  return {
    union: (n, ...o) => K("fuse", () => t("fuse", o.length ? e.fuse(me(n), ...o.map(me)) : me(n))),
    subtract: (n, ...o) => K("cut", () => t("cut", o.length ? e.cut(me(n), ...o.map(me)) : me(n))),
    intersect: (n, ...o) => K("intersect", () => t("intersect", o.length ? e.intersect(me(n), ...o.map(me)) : me(n))),
    splitByPlane: (n, o, s) => {
      const r = Mn("Split normal", o);
      return ve("Split offset", s), K("split", () => {
        const [i, a] = e.split(me(n), new e.Plane([r[0] * s, r[1] * s, r[2] * s], void 0, r), "both");
        return [t("split", i), t("split", a)];
      });
    },
    translate: (n, o) => (ve("Translation", ...o), K("translate", () => Zt(me(n).translate(Te(o))))),
    rotate: (n, o, s, r = [0, 0, 0]) => {
      const i = Mn("Rotation axis", o);
      return ve("Rotation angle and pivot", s, ...r), K("rotate", () => Zt(me(n).rotate(new e.Axis(Te(r), i), s)));
    },
    mirror: (n, o, s = [0, 0, 0]) => {
      const r = Mn("Mirror normal", o);
      return ve("Mirror origin", ...s), K("mirror", () => Zt(me(n).mirror(new e.Plane(Te(s), void 0, r))));
    },
    scale: (n, o) => (ve("Scale factors", ...o), o.some((s) => s === 0) && U("A zero scale factor flattens the solid."), K("scale", () => Zt(me(n).scale(Te(o), [0, 0, 0]))))
  };
}
function cd(e) {
  const { sm: t, solid: n, face: o, faces: s } = e, r = (i, a) => {
    if (a === "all") return i.edges();
    if (a && typeof a == "object" && "edgeIndices" in a) {
      Array.isArray(a.edgeIndices) || U("edgeIndices must be an array of edge indices.");
      try {
        return $i(i, a.edgeIndices);
      } catch (c) {
        throw c instanceof RangeError && U(c.message), c;
      }
    }
    return o(i, a).edges();
  };
  return {
    fillet: (i, a, c = "all") => (Fe("Fillet radius", a), K("fillet", () => n("fillet", t.fillet(r(me(i), c), a)))),
    chamfer: (i, a, c = "all", f) => (Fe("Chamfer distance", a), f && ld(f), K("chamfer", () => {
      const u = me(i), l = r(u, c);
      return f ? n("chamfer", t.chamfer(l, a, { length2: f.distance2 ?? null, angle: f.angle ?? null, reference: s(u, f.reference) })) : n("chamfer", t.chamfer(l, a));
    })),
    draft: (i, a, c, f) => {
      ve("Draft angle", c), (c === 0 || Math.abs(c) >= 90) && U("The draft angle must lie between -90 and 90 degrees and not be 0.");
      const u = Mn("Pull direction", f?.normal), l = Lt("Neutral plane origin", f.origin);
      return K("draft", () => {
        const h = me(i), d = s(h, a);
        return d.length || U("Select at least one face."), n("draft", t.draft(h, d, c, new t.Plane(Te(l), void 0, u)));
      });
    },
    topology: (i) => K("topology", () => t.scope(() => Vc(me(i)))),
    nameFaces: (i, a) => ((!Array.isArray(a) || a.some((c) => c !== null && typeof c != "string")) && U("Face names must be strings or null."), K("named", () => {
      try {
        return n("named", gh(me(i), a));
      } catch (c) {
        throw c instanceof RangeError && U(c.message), c;
      }
    })),
    shell: (i, a, c = [], f = {}) => {
      Fe("Shell thickness", a);
      const { direction: u = "inward", corners: l } = f;
      return u !== "inward" && u !== "outward" && U("The shell direction must be 'inward' or 'outward'."), l !== void 0 && l !== "round" && l !== "sharp" && U("Shell corners must be 'round' or 'sharp'."), K("shell", () => {
        const h = me(i), d = s(h, c);
        return n("shell", t.shell(h, a, d.length ? d : null, { outward: u === "outward", corners: l ?? null }));
      });
    },
    removeFillets: (i, a, c = {}) => {
      const { partial: f = !1 } = c;
      return typeof f != "boolean" && U("removeFillets partial option must be a boolean."), K("removeFillets", () => {
        const u = me(i), l = a === void 0 ? null : s(u, a);
        return l && !l.length && U("Select at least one fillet face."), n("removeFillets", t.removeFillets(u, l, { partial: f }));
      });
    },
    removeFaces: (i, a, c = {}) => {
      const { partial: f = !1 } = c;
      return typeof f != "boolean" && U("removeFaces partial option must be a boolean."), K("removeFaces", () => {
        const u = me(i), l = s(u, a);
        return l.length || U("Select at least one face."), n("removeFaces", t.removeFaces(u, l, { partial: f }));
      });
    }
  };
}
function ld(e) {
  e.distance2 === void 0 == (e.angle === void 0) && U("An asymmetric chamfer takes either distance2 or angle."), e.distance2 !== void 0 && Fe("Chamfer distance2", e.distance2), e.angle !== void 0 && !(e.angle > 0 && e.angle < 90) && U("The chamfer angle must lie between 0 and 90 degrees."), e.reference || U("An asymmetric chamfer needs the reference face its distance is measured on.");
}
function fd({ sm: e }) {
  return {
    volume: (t) => K("volume", () => me(t).volume),
    area: (t) => K("area", () => me(t).area),
    // Not SMLib's bbox(): it misses interior extremes of some rotated spheres (see bbox.ts).
    bbox: (t) => K("bbox", () => Uc(me(t))),
    massProperties: (t) => K("massProperties", () => {
      const n = me(t).massProperties(1), o = n.inertia, s = (c, f) => (o[c][f] + o[f][c]) / 2, r = [[o[0][0], s(0, 1), s(0, 2)], [s(0, 1), o[1][1], s(1, 2)], [s(0, 2), s(1, 2), o[2][2]]], { values: i, vectors: a } = Gu(r);
      return { volume: n.volume, centroid: [n.center.x, n.center.y, n.center.z], inertia: r, principalMoments: i, principalAxes: a };
    }),
    isValid: (t) => K("isValid", () => me(t).isValid()),
    solidCount: (t) => K("solids", () => e.scope(() => me(t).solids().length)),
    components: (t) => K("solids", () => [...me(t).solids()].map(Zt))
  };
}
var Ei = () => {
}, Ia = 1e3, ud = "ISO-10303-21", hd = /END-ISO-10303-21;\s*$/;
function dd(e) {
  let t = e.length;
  for (; t > 0 && (e.charCodeAt(t - 1) === 0 || e.charCodeAt(t - 1) === 26); ) t--;
  return e.slice(0, t);
}
function Jc(e) {
  if (typeof e == "string") return e;
  if (e instanceof Uint8Array) {
    let t = "";
    for (let n = 0; n < e.length; n += 32768) t += String.fromCharCode(...e.subarray(n, n + 32768));
    return t;
  }
  return U("STEP input must be text or bytes (a Uint8Array).");
}
function pd(e, t, n) {
  const o = Jc(t);
  o.length || U("STEP input must not be empty."), o.replace(/^\uFEFF|^\xEF\xBB\xBF/, "").trimStart().startsWith(ud) || U("This is not a STEP file: it does not start with ISO-10303-21."), hd.test(dd(o)) || U("The STEP file is incomplete: it does not end with END-ISO-10303-21; (was it cut short?).");
  const s = [];
  let r;
  e.setWarningHandler((u) => {
    s.push(String(u));
  });
  try {
    r = e.fromStep(o, { strict: !0 });
  } catch (u) {
    const l = u instanceof Error ? u.message : String(u);
    throw u instanceof e.KernelError ? new L("kernel-failure", `SMLib fromStep failed: ${l}`, { cause: u }) : u instanceof e.ModelingError ? new L("unsupported", /holds no B-rep/.test(l) ? "The STEP file holds no solid (no B-rep body)." : `The STEP file cannot be read exactly: ${l.replace(/^import STEP: /, "")}`, { cause: u }) : new L("invalid-input", `The STEP file is malformed: ${l}`, { cause: u });
  } finally {
    e.setWarningHandler(Ei);
  }
  const i = Array.isArray(r) ? [...r] : [r], a = () => i.forEach((u) => u?.dispose?.());
  try {
    if (!i.length) throw new L("unsupported", "The STEP file holds no solid (no B-rep body).");
    if (i.length > n) throw new L("unsupported", `The STEP file holds ${i.length} bodies; at most ${n} can be imported.`);
    const u = (l, h) => l.name ? `body ${h + 1} ('${l.name}')` : `body ${h + 1}`;
    i.forEach((l, h) => {
      if (!(l instanceof e.Part)) {
        const m = l instanceof e.Shell ? "an open surface (a sheet), not a closed solid" : `not a solid (${l?.constructor?.name ?? typeof l})`;
        throw new L("unsupported", `The STEP file's ${u(l, h)} is ${m}.`);
      }
      const d = K("isValid", () => l.isValid()), p = d ? K("volume", () => l.volume) : 0;
      if (!d || !(p > 0)) throw new L("unsupported", `The STEP file's ${u(l, h)} is not a valid closed solid, even after repair.`);
    });
  } catch (u) {
    throw a(), u;
  }
  const c = i.map((u) => {
    const l = u.color;
    return { solid: Zt(u), name: typeof u.name == "string" && u.name ? u.name : null, color: l ? [Number(l[0]), Number(l[1]), Number(l[2])] : null, occurrence: null, instanceOf: null, placement: null };
  });
  let f = "unknown";
  try {
    const u = Pu(o);
    u.bodies.length === c.length && u.names.every((l, h) => l === c[h].name) ? (c.forEach((l, h) => {
      l.occurrence = u.bodies[h];
    }), f = u.assembly ? "assembly" : "flat", vd(e, i, u.solids, c, s)) : s.push(`The product structure was not kept: it lists ${u.bodies.length} bodies where the reader built ${c.length}, or names them differently; the bodies are imported without it.`);
  } catch (u) {
    s.push(`The product structure was not kept: ${u instanceof Error ? u.message : String(u)}.`);
  }
  return { bodies: c, notes: s, structure: f };
}
var md = (e) => (e instanceof Error ? e.message : String(e)).replace(/^fromBrep: /, "");
function gd(e) {
  return String.fromCharCode(...e.subarray(0, 512)).includes("CASCADE Topology");
}
function ka(e, t, n) {
  const o = [];
  let s;
  e.setWarningHandler((c) => {
    o.push(String(c).replace(/^fromBrep: /, ""));
  });
  try {
    s = e.fromBrep(t, { strict: !0, check: !0, heal: n });
  } finally {
    e.setWarningHandler(Ei);
  }
  const r = Array.isArray(s) ? [...s] : [s], i = r.filter((c) => c instanceof e.Part);
  r.filter((c) => !(c instanceof e.Part)).forEach((c) => c?.dispose?.());
  const a = i.filter((c) => K("isValid", () => c.isValid()) && K("volume", () => c.volume) > 0).length;
  return { parts: i, valid: a, shells: r.length - i.length, notes: o };
}
function bd(e, t) {
  const n = md(t);
  return t instanceof e.KernelError ? new L("kernel-failure", `SMLib fromBrep failed: ${n}`, { cause: t }) : t instanceof e.ModelingError ? new L("unsupported", `The .brep file cannot be read exactly: ${n}`, { cause: t }) : /holds no solid, shell or face/.test(n) ? new L("unsupported", "The .brep file holds no faces (only wires, edges or points).", { cause: t }) : /has no "CASCADE Topology" banner/.test(n) ? new L("invalid-input", 'This is not a .brep file: it has no "CASCADE Topology" banner.', { cause: t }) : /the shape is broken/.test(n) ? new L("unsupported", `The .brep file cannot be read exactly: ${n}`, { cause: t }) : new L("invalid-input", `The .brep file is malformed: ${n}`, { cause: t });
}
function yd(e, t, n) {
  typeof t != "string" && !(t instanceof Uint8Array) && U(".brep input must be text or bytes (a Uint8Array)."), t.length || U("The .brep file is empty.");
  let o = t;
  try {
    typeof t == "string" ? o = ra(t) : gd(t) && (o = ra(Jc(t)));
  } catch (l) {
    throw l instanceof Tn ? new L("invalid-input", `The .brep file is malformed: ${l.message}.`, { cause: l }) : l;
  }
  const s = (l) => l.forEach((h) => h.dispose());
  let r, i;
  try {
    r = ka(e, o, !1);
  } catch (l) {
    i = bd(e, l);
  }
  if (i ? /cannot be read exactly: the shape is broken/.test(i.message) : r.shells > 0 || r.valid < r.parts.length) {
    let l;
    try {
      l = ka(e, o, !0);
    } catch {
    }
    const h = r ? { parts: r.parts.length, valid: r.valid, shells: r.shells } : { parts: 0, valid: 0, shells: 0 };
    if (l && l.valid === l.parts.length && l.parts.length >= h.parts && l.valid > h.valid && l.parts.length + l.shells >= h.parts + h.shells) {
      r && s(r.parts);
      const d = i ? `refused it (${i.message.replace(/^The \.brep file cannot be read exactly: /, "")})` : `gave ${h.valid} valid solids, ${h.parts - h.valid} invalid and ${h.shells} shells`;
      l.notes.unshift(`Read with the kernel's healer: the reader alone ${d}; healed, ${l.valid} valid solids and ${l.shells} shells.`), r = l, i = void 0;
    } else l && s(l.parts);
  }
  if (i) throw i;
  const { parts: c, shells: f, notes: u } = r;
  try {
    if (c.length > n) throw new L("unsupported", `The .brep file holds ${c.length} solids; at most ${n} can be imported.`);
    c.forEach((l, h) => {
      const d = K("isValid", () => l.isValid()), p = d ? K("volume", () => l.volume) : 0;
      if (!d || !(p > 0)) throw new L("unsupported", `The .brep file's solid ${h + 1} is not a valid closed solid.`);
    });
  } catch (l) {
    throw s(c), l;
  }
  return { bodies: c.map((l) => ({ solid: Zt(l) })), sheets: f, notes: u };
}
function wd(e, t) {
  const n = () => U(`The placement of STEP body ${t + 1} must be { rotation: 3 rows of 3 numbers, proper and orthonormal, translation: [x, y, z] }.`);
  (!e || typeof e != "object" || !Array.isArray(e.rotation) || e.rotation.length !== 3 || !Array.isArray(e.translation) || e.translation.length !== 3) && n();
  const o = e.rotation;
  (o.some((r) => !Array.isArray(r) || r.length !== 3 || r.some((i) => typeof i != "number" || !Number.isFinite(i))) || e.translation.some((r) => typeof r != "number" || !Number.isFinite(r))) && n();
  for (let r = 0; r < 3; r++) for (let i = 0; i < 3; i++) {
    const a = o[0][r] * o[0][i] + o[1][r] * o[1][i] + o[2][r] * o[2][i];
    Math.abs(a - (r === i ? 1 : 0)) > 1e-9 && n();
  }
  return o[0][0] * (o[1][1] * o[2][2] - o[1][2] * o[2][1]) - o[0][1] * (o[1][0] * o[2][2] - o[1][2] * o[2][0]) + o[0][2] * (o[1][0] * o[2][1] - o[1][1] * o[2][0]) < 0 && n(), e;
}
var dr = (e) => (Object.is(e, -0) ? 0 : e).toPrecision(17).replace("e", "E"), xd = (e) => `'${e.replace(/'/g, "''")}'`;
function Md(e, t, n) {
  const s = K("toStep", () => e.scope(() => {
    const d = /* @__PURE__ */ new Map(), p = t.map(({ part: m, name: b, color: g, solid: x }) => {
      let w = d.get(x);
      if (!w) {
        let v = b === void 0 ? m : m.named(b);
        g !== void 0 && (v = v.colored([g[0], g[1], g[2]])), d.set(x, w = v);
      }
      return w;
    });
    return e.toStep(p, { name: n ?? "assembly", assembly: !0 });
  })).split(`
`), r = /^#(\d+)=(.*);$/, i = /* @__PURE__ */ new Map();
  let a = 0;
  s.forEach((d, p) => {
    const m = r.exec(d);
    m && (i.set(Number(m[1]), p), a = Math.max(a, Number(m[1])));
  });
  const c = s.lastIndexOf("ENDSEC;"), f = [], u = [];
  if (s.forEach((d, p) => {
    /^#\d+=ITEM_DEFINED_TRANSFORMATION\(/.test(d) ? f.push(p) : /^#\d+=NEXT_ASSEMBLY_USAGE_OCCURRENCE\(/.test(d) && u.push(p);
  }), f.length !== t.length || u.length !== t.length || c < 0)
    throw new L("kernel-failure", `exportStep: the assembly writer wrote ${f.length} placements for ${t.length} bodies.`);
  const l = [], h = (d) => (l.push(`#${++a}=${d};`), a);
  return t.forEach((d, p) => {
    const m = d.placement;
    if (m) {
      const b = /,#(\d+)\);$/.exec(s[f[p]]), g = b ? i.get(Number(b[1])) : void 0;
      if (g === void 0 || !/^#\d+=AXIS2_PLACEMENT_3D\(/.test(s[g])) throw new L("kernel-failure", "exportStep: unexpected assembly placement.");
      const x = m.rotation, w = m.translation, v = h(`CARTESIAN_POINT('',(${w.map(dr).join(",")}))`), M = h(`DIRECTION('',(${[x[0][2], x[1][2], x[2][2]].map(dr).join(",")}))`), A = h(`DIRECTION('',(${[x[0][0], x[1][0], x[2][0]].map(dr).join(",")}))`);
      s[g] = s[g].replace(/=AXIS2_PLACEMENT_3D\(.*\);$/, `=AXIS2_PLACEMENT_3D('',#${v},#${M},#${A});`);
    }
    d.name !== void 0 && (s[u[p]] = s[u[p]].replace(/^(#\d+=NEXT_ASSEMBLY_USAGE_OCCURRENCE\('[^']*',)'(?:[^']|'')*'/, (b, g) => g + xd(d.name)));
  }), s.splice(c, 0, ...l), s.join(`
`);
}
function vd(e, t, n, o, s) {
  const r = /* @__PURE__ */ new Map(), i = /* @__PURE__ */ new Map(), a = new Set(n.filter((u, l) => n.indexOf(u) !== l)), c = (u) => {
    let l = i.get(u);
    return l || (l = K("massProperties", () => e.scope(() => {
      const h = t[u], d = h.massProperties(1), p = d.inertia;
      return {
        vertices: [...h.vertices()].map((m) => {
          const b = m.point;
          return [b.x, b.y, b.z];
        }),
        edges: h.edges().length,
        faces: h.faces().length,
        volume: d.volume,
        centroid: [d.center.x, d.center.y, d.center.z],
        inertia: [0, 1, 2].map((m) => [0, 1, 2].map((b) => (p[m][b] + p[b][m]) / 2))
      };
    })), i.set(u, l)), l;
  };
  let f = 0;
  n.forEach((u, l) => {
    if (!a.has(u)) return;
    const h = r.get(u);
    if (h === void 0) {
      r.set(u, l);
      return;
    }
    const d = Uu(c(h), c(l));
    d ? (o[l].instanceOf = h, o[l].placement = d) : f++;
  }), f && s.push(`${f} occurrences of repeated parts are not placed copies of their first occurrence on the geometry (mirrored, or read differently); they are imported as bodies of their own.`);
}
var Na = 1e3;
function Pa(e, t) {
  if (e !== void 0)
    return (typeof e != "string" || !e.length || e.length > Na || [...e].some((n) => n.charCodeAt(0) < 32 || n.charCodeAt(0) === 127)) && U(`${t} must be a non-empty string of at most ${Na} characters without control characters.`), e;
}
function $d(e, t, n) {
  (!n || typeof n != "object") && U("exportStep options must be an object.");
  const o = Pa(n.product, "The STEP product name");
  if (!Array.isArray(t)) {
    const i = me(t);
    return K("toStep", () => e.toStep(i, o === void 0 ? {} : { name: o }));
  }
  const s = t;
  s.length || U("exportStep needs at least one body.");
  const r = s.map((i, a) => {
    (!i || typeof i != "object") && U(`exportStep body ${a + 1} must be { solid, name?, color? }.`);
    const c = me(i.solid), f = Pa(i.name, `The name of STEP body ${a + 1}`), u = i.color;
    u !== void 0 && (!Array.isArray(u) || u.length !== 3 || u.some((h) => typeof h != "number" || !(h >= 0 && h <= 1))) && U(`The colour of STEP body ${a + 1} must be [r, g, b] with each from 0 to 1.`);
    const l = i.placement === void 0 ? void 0 : wd(i.placement, a);
    return { part: c, name: f, color: u, placement: l, solid: i.solid };
  });
  return r.some((i) => i.placement !== void 0) ? Md(e, r, o) : K("toStep", () => e.scope(() => {
    const i = r.map(({ part: c, name: f, color: u }) => {
      let l = f === void 0 ? c : c.named(f);
      return u !== void 0 && (l = l.colored([u[0], u[1], u[2]])), l;
    }), a = o ?? (r.length === 1 ? r[0].name : void 0);
    return e.toStep(i, a === void 0 ? {} : { name: a });
  }));
}
function Ed({ sm: e, solid: t }) {
  return {
    tessellate: (n, o = {}) => {
      const { tolerance: s, angle: r } = Rr(o);
      return K("mesh", () => e.scope(() => {
        const i = me(n).mesh(s, r), a = Float64Array.from(i.vertices), c = Uint32Array.from(i.triangles);
        return { positions: a, normals: Rc(a, c), indices: c };
      }));
    },
    exportStl: (n, o = {}) => {
      const { tolerance: s, angle: r } = Rr(o);
      return K("toStl", () => e.toStl(me(n), { tolerance: s, angle: r }));
    },
    exportStep: (n, o = {}) => $d(e, n, o),
    importStep: (n) => ((typeof n != "string" || !n.length) && U("STEP input must be non-empty text."), K("fromStep", () => {
      const o = e.fromStep(n);
      if (Array.isArray(o) && o.length && o.every((s) => s instanceof e.Part)) {
        const s = o;
        return t("fromStep", s.length === 1 ? s[0] : e.fuse(s[0], ...s.slice(1)));
      }
      return t("fromStep", o);
    })),
    importStepBodies: (n, o = {}) => {
      const s = o.maxBodies ?? Ia;
      return (!Number.isInteger(s) || s < 1) && U("maxBodies must be a positive whole number."), pd(e, n, s);
    },
    importBrepBodies: (n, o = {}) => {
      const s = o.maxBodies ?? Ia;
      return (!Number.isInteger(s) || s < 1) && U("maxBodies must be a positive whole number."), yd(e, n, s);
    }
  };
}
async function Sd(e = {}) {
  const t = await ed(e);
  e.guardSeconds !== void 0 && (e.guardSeconds >= 0 || U("guardSeconds must be 0 or more."), t.setGuardSeconds(e.guardSeconds)), t.setWarningHandler(Ei);
  const n = Vu(t);
  return {
    name: "@classcad/smlibwasm",
    version: t.version,
    licence: Zh,
    profile: Ih(t),
    ...td(n),
    ...id(n),
    ...ad(n),
    ...cd(n),
    sheet: Lh(n, Rr),
    sheetMetal: Kh(n),
    ...fd(n),
    ...Ed(n),
    memory: () => {
      const o = t.memoryUsage();
      return { used: o.used, heap: o.heap, handles: o.handles };
    },
    scope: (o) => t.scope(o),
    setGuardSeconds: (o) => (Number(o) >= 0 || U("The guard must be 0 or more seconds."), t.setGuardSeconds(o)),
    guardSeconds: () => t.GUARD_SECONDS,
    ...Fr !== void 0 ? { maxMemoryBytes: Fr } : {}
  };
}
const Qc = "@crispcad/exact-kernel", el = "0.1.17", tl = "smlib", nl = Object.freeze({ id: tl, package: Qc, version: el }), Td = 1e-6, ol = (e, t) => e ? t && t.d < e.d - Td ? t : e : t, Ad = (e, t) => e && { d: e.d, id: t + e.id, ...e.corner ? { corner: t + e.corner } : {} };
function sl(e, t, n) {
  const o = n[0] - t[0], s = n[1] - t[1], r = o * o + s * s, i = r ? ((e[0] - t[0]) * o + (e[1] - t[1]) * s) / r : 0, a = Math.max(0, Math.min(1, i));
  return { d: Math.hypot(e[0] - t[0] - a * o, e[1] - t[1] - a * s), corner: a !== i || a === 0 || a === 1 };
}
function Id(e, t, n, o) {
  const [s, r] = t, i = n[0] - s, a = n[1] - r, c = o[0] - s, f = o[1] - r, u = 2 * (i * f - a * c);
  if (Math.abs(u) < 1e-12)
    return sl(e, t, o);
  const l = s + (f * (i * i + a * a) - a * (c * c + f * f)) / u, h = r + (i * (c * c + f * f) - c * (i * i + a * a)) / u, d = Math.hypot(s - l, r - h), p = (w) => Math.atan2(w[1] - h, w[0] - l), m = (w) => (w % (2 * Math.PI) + 2 * Math.PI) % (2 * Math.PI), b = p(t), g = m(p(n) - b) < m(p(o) - b), x = (w) => m(g ? p(w) - b : b - p(w));
  return x(e) <= x(o) ? { d: Math.abs(Math.hypot(e[0] - l, e[1] - h) - d), corner: !1 } : { d: Math.min(Math.hypot(e[0] - t[0], e[1] - t[1]), Math.hypot(e[0] - o[0], e[1] - o[1])), corner: !0 };
}
const Kn = (e, t = "", n) => (o) => {
  let s;
  const r = e.length;
  for (let i = 0; i < r; i++) {
    const a = e[i], c = e[(i + 1) % r], f = n?.[i] ?? 0, { d: u, corner: l } = f ? Id(o, a, $c(e[i], e[(i + 1) % r], f), c) : sl(o, a, c), h = Math.hypot(o[0] - a[0], o[1] - a[1]) <= Math.hypot(o[0] - c[0], o[1] - c[1]) ? i : (i + 1) % r;
    s = ol(s, { d: u, id: `${t}${i}.${r}`, ...l ? { corner: `${t}${h}.${r}` } : {} });
  }
  return s;
}, Dr = (e, t, n) => (o) => ({ d: Math.abs(Math.hypot(o[0] - e, o[1] - t) - n), id: "c" }), vs = (e) => (t, n) => e.reduce((o, { source: s, prefix: r }) => ol(o, Ad(s(t, n), r)), void 0);
function Us(e, t) {
  const n = e.profile, o = t;
  switch (n.kind) {
    case "rectangle": {
      const s = o(n.width) / 2, r = o(n.depth) / 2;
      return Kn([[-s, -r], [s, -r], [s, r], [-s, r]], "s");
    }
    case "circle":
      return Dr(n.center?.[0] ?? 0, n.center?.[1] ?? 0, o(n.radius));
    case "outline":
      return Kn(n.points, "s", n.bulges);
    case "region":
      return vs(n.loops.map((s, r) => ({ prefix: `l${r}.${n.loops.length}.`, source: s.kind === "circle" ? Dr(o(s.center[0]), o(s.center[1]), o(s.radius)) : Kn(s.points, "s", s.bulges) })));
    default:
      return () => {
      };
  }
}
const rl = (e) => Kn(e, "s"), kd = (e, t) => (n, o) => e([n[0] - t, n[1]], o && [[o[0][0] - t, o[0][1]], [o[1][0] - t, o[1][1]]]);
function co(e, t) {
  const n = (o, s, r) => {
    const i = co(o, t);
    return (a, c) => {
      const f = i(s(a), c && [s(c[0]), s(c[1])]);
      return f && { ...f, d: f.d * r };
    };
  };
  switch (e.kind) {
    case "polygon":
      return e.contours.length === 1 ? Kn(e.contours[0], "s") : vs(e.contours.map((o, s) => ({ prefix: "", source: Kn(o, `s${s}.`) })));
    case "circle":
      return Dr(0, 0, e.radius);
    case "rectangle": {
      const [o, s] = e.size, r = e.center ? -o / 2 : 0, i = e.center ? -s / 2 : 0;
      return Kn([[r, i], [r + o, i], [r + o, i + s], [r, i + s]], "s");
    }
    case "move":
      return n(e.profile, (o) => [o[0] - e.vector[0], o[1] - e.vector[1]], 1);
    case "scale":
      return n(e.profile, (o) => [o[0] / e.vector[0], o[1] / e.vector[1]], Math.sqrt(Math.abs(e.vector[0] * e.vector[1])));
    case "rotate": {
      const o = e.angle * Math.PI / 180, s = Math.cos(o), r = Math.sin(o);
      return n(e.profile, (i) => [s * i[0] + r * i[1], s * i[1] - r * i[0]], 1);
    }
    case "affine": {
      const [o, s, r, i, a, c] = e.matrix, f = o * a - s * i;
      return n(e.profile, (u) => {
        const l = u[0] - r, h = u[1] - c;
        return [(a * l - s * h) / f, (o * h - i * l) / f];
      }, Math.sqrt(Math.abs(f)));
    }
    case "resize": {
      const o = t(e.profile), s = t(e);
      if (!o || !s)
        return () => {
        };
      const r = [0, 1].map((i) => (s.max[i] - s.min[i]) / (o.max[i] - o.min[i]));
      return n(e.profile, (i) => [i[0] / r[0], i[1] / r[1]], Math.sqrt(r[0] * r[1]));
    }
    case "union":
    case "subtract":
    case "intersect":
      return vs(e.profiles.map((o, s) => ({ prefix: `p${s}.`, source: co(o, t) })));
    case "offset": {
      const o = co(e.profile, t), s = Math.abs(e.distance);
      return (r) => {
        const i = o(r);
        return i && { d: Math.abs(i.d - s), id: i.corner ? `v.${i.corner}` : `o.${i.id}` };
      };
    }
    case "hull": {
      const o = vs(e.profiles.map((s, r) => ({ prefix: `p${r}.`, source: co(s, t) })));
      return (s, r) => {
        const i = o(s);
        if (i && i.d < 1e-5 || !r)
          return i;
        const a = t(e), [c, f] = r, u = a && [(a.min[0] + a.max[0]) / 2, (a.min[1] + a.max[1]) / 2], l = r.map((h) => {
          const d = o(h);
          return d?.corner ?? d?.id ?? "";
        });
        return u && (f[0] - c[0]) * (u[1] - c[1]) - (f[1] - c[1]) * (u[0] - c[0]) < 0 && l.reverse(), { d: 0, id: `h${So(l.join("+")).slice(0, 8)}` };
      };
    }
    default:
      return () => {
      };
  }
}
const il = (e, t) => e.localeCompare(t, "en", { numeric: !0 }), Nd = (e) => e.length === 2 ? e[0].map((t, n) => (t + e[1][n]) / 2) : e[Math.floor(e.length / 2)], oo = (e) => Math.round(e * 1e5) / 1e5 + 0;
function To(e, t, n, o, s = "") {
  const r = n.faces.map(o), i = Si(n), a = n.faces.map((c, f) => f).filter((c) => !r[c]).sort((c, f) => zr(i[c], i[f]) || n.faces[c].area - n.faces[f].area);
  return a.forEach((c, f) => {
    r[c] = `w${f}.${a.length}`;
  }), e.nameFaces(t, r.map((c) => s + c));
}
const zr = (e, t) => oo(e[0]) - oo(t[0]) || oo(e[1]) - oo(t[1]) || oo(e[2]) - oo(t[2]);
function Si(e) {
  const t = e.faces.map(() => [0, 0, 0]), n = e.faces.map(() => 0);
  for (const o of e.edges) {
    const s = [0, 1, 2].map((r) => o.points.reduce((i, a) => i + a[r], 0) / o.points.length);
    for (const r of o.faces) {
      n[r] += o.length;
      for (let i = 0; i < 3; i++)
        t[r][i] += s[i] * o.length;
    }
  }
  return t.map((o, s) => n[s] ? o.map((r) => r / n[s]) : [...e.faces[s].point]);
}
function Wo(e, t, n, o = "") {
  const s = e.topology(t), r = s.edges.reduce((c, f) => f.points.reduce((u, l) => Math.max(u, Math.abs(l[0]), Math.abs(l[1]), Math.abs(l[2])), c), 1), i = (c) => Math.abs(c[2]) < 1e-7 * r, a = s.faces.map(() => []);
  for (const c of s.edges) {
    if (!c.points.every(i))
      continue;
    const f = Nd(c.points), u = c.points[0], l = c.points.at(-1), h = n([f[0], f[1]], [[u[0], u[1]], [l[0], l[1]]]);
    if (h && h.d < 1e-4 * r)
      for (const d of c.faces)
        a[d].push(h.id);
  }
  return To(e, t, s, (c) => c.surface === "plane" && Math.abs(c.normal[2]) > 1 - 1e-9 ? i(c.point) ? "b" : "t" : [...new Set(a[c.index])].sort(il)[0], o);
}
function Lr(e, t, n, o, s = "") {
  const r = e.topology(t), i = o ? -1 : 1;
  return To(e, t, r, (a) => {
    const [c, f, u] = a.point;
    return a.surface === "plane" && Math.abs(a.normal[2]) < 1e-9 && Math.abs(c * a.normal[0] + f * a.normal[1]) < 1e-6 * Math.max(1, Math.hypot(c, f)) ? Math.abs(f) < 1e-6 * Math.max(1, Math.abs(c)) && c * i > 0 ? "b" : "t" : n([i * Math.hypot(c, f), u])?.id;
  }, s);
}
const al = (e, t, n = "") => {
  const { faces: o } = e.topology(t);
  return e.nameFaces(t, o.map((s) => `${n}${s.index}.${o.length}`));
}, Br = (e, t) => [e[1] * t[2] - e[2] * t[1], e[2] * t[0] - e[0] * t[2], e[0] * t[1] - e[1] * t[0]], Yo = (e, t) => e.map((n, o) => n - t[o]), dn = (e, t) => e[0] * t[0] + e[1] * t[1] + e[2] * t[2];
function Pd(e, t, n, o, s = "") {
  const r = e.topology(t), i = n.reduce((l, h) => Math.max(l, ...h.map(Math.abs)), 1), a = 1e-6 * i, c = o.map((l) => {
    let h = [0, 0, 0];
    for (let p = 0; p < l.length; p++) {
      const m = n[l[p]], b = n[l[(p + 1) % l.length]], g = Br(m, b);
      h = h.map((x, w) => x + g[w]);
    }
    const d = Math.hypot(...h) || 1;
    return { normal: h.map((p) => p / d), offset: dn(h.map((p) => p / d), n[l[0]]) };
  }), f = o.map((l, h) => h), u = (l) => f[l] === l ? l : f[l] = u(f[l]);
  if (r.faces.length !== o.length) {
    const l = /* @__PURE__ */ new Map();
    o.forEach((h, d) => h.forEach((p, m) => {
      const b = h[(m + 1) % h.length], g = p < b ? `${p},${b}` : `${b},${p}`, x = l.get(g);
      if (x === void 0)
        l.set(g, d);
      else if (dn(c[d].normal, c[x].normal) > 1 - 1e-9 && Math.abs(c[d].offset - c[x].offset) < a) {
        const [w, v] = [u(d), u(x)].sort((M, A) => M - A);
        f[v] = w;
      }
    }));
  }
  return To(e, t, r, (l) => {
    let h = -1, d = 1 / 0;
    return o.forEach((p, m) => {
      const { normal: b, offset: g } = c[m];
      if (dn(b, l.normal) < 1 - 1e-6 || Math.abs(dn(b, l.point) - g) > a)
        return;
      let x = 0;
      for (let w = 0; w < p.length; w++) {
        const v = n[p[w]], M = n[p[(w + 1) % p.length]], A = Yo(M, v);
        x = Math.max(x, -dn(Br(A, Yo(l.point, v)), b) / (Math.hypot(...A) || 1));
      }
      x < d - a && (d = x, h = m);
    }), h < 0 ? void 0 : `p${u(h)}.${o.length}`;
  }, s);
}
function _d(e, t, n, o = "") {
  const s = n.reduce((r, i) => Math.max(r, ...i.map(Math.abs)), 1);
  return To(e, t, e.topology(t), (r) => {
    const i = n.flatMap((a, c) => Math.abs(dn(Yo(a, r.point), r.normal)) < 1e-6 * s ? [c] : []);
    return i.length > 2 ? `h${So(i.join()).slice(0, 8)}` : void 0;
  }, o);
}
function _a(e, t, n, o = "") {
  const s = e.topology(t), r = n.flat().reduce((f, u) => Math.max(f, ...u.map(Math.abs)), 1), i = (f, u) => Math.hypot(f[0] - u[0], f[1] - u[1], f[2] - u[2]) < 1e-5 * r, a = s.faces.map(() => []);
  for (const f of s.edges) {
    const u = f.points[0], l = f.points.at(-1);
    n.forEach((h, d) => h.forEach((p, m) => {
      const b = h[0][2], g = (v) => [v[0], v[1], b], x = g(p), w = g(h[(m + 1) % h.length]);
      if (i(u, x) && i(l, w) || i(u, w) && i(l, x))
        for (const v of f.faces)
          a[v].push(`l${d}.${m}.${h.length}`);
    }));
  }
  const c = n[0][0][2];
  return To(e, t, s, (f) => {
    const u = f.point[2];
    return f.surface === "plane" && Math.abs(f.normal[2]) > 1 - 1e-9 ? Math.abs(u - c) < 1e-5 * r ? "b" : "t" : [...new Set(a[f.index])].sort(il)[0];
  }, o);
}
function Cd(e, t, n = "") {
  const o = e.topology(t), { min: s, max: r } = e.bbox(t), i = Si(o);
  return To(e, t, o, (a) => "n" + [0, 1, 2].map((c) => {
    const f = (i[a.index][c] - (s[c] + r[c]) / 2) / ((r[c] - s[c]) / 2);
    return f > 0.2 ? "p" : f < -0.2 ? "m" : "o";
  }).join(""), n);
}
const Ti = (e) => e.kind === "hull" ? [] : "shapes" in e ? e.shapes : "shape" in e ? [e.shape] : [];
function Od(e) {
  const t = /* @__PURE__ */ new Map(), n = /* @__PURE__ */ new Map(), o = (s, r, i) => {
    const a = Ti(s), c = `${r}>${$f(s, !a.length) ?? s.kind}`;
    if (a.length)
      return a.forEach((l, h) => o(l, c, `${i}/${h}`));
    const f = So(c).slice(0, 10), u = t.get(f);
    n.set(i, f), u ? u.push(i) : t.set(f, [i]);
  };
  return o(e, "", ""), {
    origins: /* @__PURE__ */ new Map(),
    prefix(s) {
      const r = n.get(s), i = t.get(r);
      return r + (i.length > 1 ? `x${i.indexOf(s)}.${i.length}` : "") + ".";
    }
  };
}
function Fd(e, t, n, o, s, r) {
  const i = e.topology(t), a = i.faces.filter((l) => !l.name);
  if (!a.length || a.length > 2e3)
    return t;
  const c = i.faces.map(() => null);
  if (s === "shell") {
    const l = e.topology(n).faces.filter((m) => Xn(m.name)), h = 1e-5 * Math.max(1, r), d = (m, b) => Math.abs(dn(m, b)) / (Math.hypot(...m) * Math.hypot(...b) || 1) > 1 - 1e-9, p = (m, b) => {
      if (m.surface !== b.surface)
        return !1;
      if (m.surface === "plane")
        return dn(m.normal, b.normal) < -1 + 1e-9 && Math.abs(Math.abs(dn(Yo(b.point, m.point), m.normal)) - r) < h;
      if (!m.axis || !b.axis || m.radius === void 0 || b.radius === void 0 || Math.abs(Math.abs(m.radius - b.radius) - r) > h)
        return !1;
      const g = Yo(b.axis.origin, m.axis.origin);
      return m.surface === "cylinder" ? d(m.axis.direction, b.axis.direction) && Math.hypot(...Br(g, m.axis.direction)) < h * Math.hypot(...m.axis.direction) : (m.surface === "sphere" || m.surface === "torus" && d(m.axis.direction, b.axis.direction)) && Math.hypot(...g) < h;
    };
    for (const m of a) {
      const b = l.filter((g) => p(g, m));
      b.length === 1 && (c[m.index] = Ar(o, "along", [b[0].name]));
    }
  } else {
    const l = i.faces.map(() => /* @__PURE__ */ new Set());
    for (const h of i.edges)
      if (h.faces.length === 2) {
        const [d, p] = h.faces;
        for (const [m, b] of [[d, p], [p, d]]) {
          const g = i.faces[b].name;
          Xn(g) && l[m].add(g);
        }
      }
    for (const h of a)
      l[h.index].size > 1 && (c[h.index] = Ar(o, "between", [...l[h.index]]));
  }
  const f = /* @__PURE__ */ new Map();
  for (const l of c)
    l && f.set(l, (f.get(l) ?? 0) + 1);
  const u = c.map((l) => l && f.get(l) === 1 && l.length <= vc && Xn(l) ? l : null);
  return u.some(Boolean) ? e.nameFaces(t, u) : t;
}
function cl(e) {
  const t = Si(e), n = e.faces.map((a, c) => c).filter((a) => !e.faces[a].name).sort((a, c) => zr(t[a], t[c])), o = e.faces.map((a, c) => a.name ?? `w${n.indexOf(c)}.${n.length}`), s = /* @__PURE__ */ new Map();
  o.forEach((a, c) => {
    const f = s.get(a);
    f ? f.push(c) : s.set(a, [c]);
  });
  const r = [...o];
  if ([...s.values()].every((a) => a.length === 1))
    return r;
  const i = e.faces.map(() => /* @__PURE__ */ new Set());
  for (const a of e.edges)
    if (a.faces.length === 2) {
      const [c, f] = a.faces;
      c !== f && (i[c].add(o[f]), i[f].add(o[c]));
    }
  for (const a of s.values()) {
    if (a.length === 1)
      continue;
    const c = a.map((u) => So([...i[u]].sort().join("&")).slice(0, 8)), f = /* @__PURE__ */ new Map();
    a.forEach((u, l) => {
      const h = f.get(c[l]);
      h ? h.push(u) : f.set(c[l], [u]);
    });
    for (const [u, l] of f)
      l.length === 1 ? r[l[0]] += `~${u}` : [...l].sort((h, d) => zr(t[h], t[d]) || e.faces[h].area - e.faces[d].area).forEach((h, d) => {
        r[h] += `~${u}~w${d}.${l.length}`;
      });
  }
  return r;
}
function ll(e) {
  return !["extrude", "profile-extrude", "union", "intersect", "hull", "repeat"].includes(e.kind) && Ti(e).every(ll);
}
const Ur = 16, Gr = 2048, ot = (e) => {
  throw new L("unsupported", e);
}, Jn = (e) => {
  throw new L("invalid-input", e);
};
function Vn(e, t) {
  t < Ur && ot(`${e} with ${t} segments is ambiguous for an exact kernel (a polygon or a circle?); use ${Ur}+ segments for a true circle, or polygon2d/polyhedron for a polygonal shape.`);
}
const Rd = [1, 0, 0, 0, 0, 1, 0, 0, 0, 0, 1, 0], jr = (e, t) => {
  const n = [];
  for (let o = 0; o < 3; o++)
    for (let s = 0; s < 4; s++)
      n.push(e[o * 4] * t[s] + e[o * 4 + 1] * t[4 + s] + e[o * 4 + 2] * t[8 + s] + (s === 3 ? e[o * 4 + 3] : 0));
  return n;
}, so = (e, t) => [0, 1, 2].map((n) => e[n * 4] * t[0] + e[n * 4 + 1] * t[1] + e[n * 4 + 2] * t[2] + e[n * 4 + 3]), Ca = (e) => [1, 0, 0, e[0], 0, 1, 0, e[1], 0, 0, 1, e[2]], Dd = (e) => [e[0], 0, 0, 0, 0, e[1], 0, 0, 0, 0, e[2], 0];
function $s(e, t) {
  const n = Math.hypot(...e);
  n > 0 || Jn("Rotation axis must be non-zero.");
  const [o, s, r] = e.map((u) => u / n), i = t * Math.PI / 180, a = Math.cos(i), c = Math.sin(i), f = 1 - a;
  return [f * o * o + a, f * o * s - c * r, f * o * r + c * s, 0, f * o * s + c * r, f * s * s + a, f * s * r - c * o, 0, f * o * r - c * s, f * s * r + c * o, f * r * r + a, 0];
}
const zd = (e) => jr($s([0, 0, 1], e[2]), jr($s([0, 1, 0], e[1]), $s([1, 0, 0], e[0])));
function Ld(e) {
  const t = Math.hypot(...e);
  t > 0 || Jn("Mirror normal must be non-zero.");
  const [n, o, s] = e.map((r) => r / t);
  return [1 - 2 * n * n, -2 * n * o, -2 * n * s, 0, -2 * n * o, 1 - 2 * o * o, -2 * o * s, 0, -2 * n * s, -2 * o * s, 1 - 2 * s * s, 0];
}
function Bd(e) {
  const [t, n, o, , s, r, i, , a, c, f] = e, u = Math.max(-1, Math.min(1, (t + r + f - 1) / 2)), l = Math.acos(u);
  if (l < 1e-15)
    return null;
  let h = [c - i, o - a, s - n];
  return Math.hypot(...h) < 1e-9 && (h = [[t + 1, s, a], [n, r + 1, c], [o, i, f + 1]].reduce((p, m) => Math.hypot(...m) > Math.hypot(...p) ? m : p)), { axis: h, degrees: l * 180 / Math.PI };
}
function Ud(e) {
  const t = [0, 1, 2].map((i) => [e[i], e[4 + i], e[8 + i]]), n = t.map((i) => Math.hypot(...i));
  n.some((i) => !(i > 1e-12)) && Jn("Affine matrix is singular.");
  for (const [i, a] of [[0, 1], [0, 2], [1, 2]]) {
    const c = t[i][0] * t[a][0] + t[i][1] * t[a][1] + t[i][2] * t[a][2];
    Math.abs(c) > 1e-9 * n[i] * n[a] && ot("Affine transforms with shear (non-orthogonal columns) have no exact B-rep lowering here.");
  }
  const o = t[0][0] * (t[1][1] * t[2][2] - t[1][2] * t[2][1]) - t[1][0] * (t[0][1] * t[2][2] - t[0][2] * t[2][1]) + t[2][0] * (t[0][1] * t[1][2] - t[0][2] * t[1][1]), s = [n[0], n[1], o < 0 ? -n[2] : n[2]], r = [0, 1, 2].flatMap((i) => [e[i * 4] / s[0], e[i * 4 + 1] / s[1], e[i * 4 + 2] / s[2], 0]);
  return { scale: s, rotation: r, translate: [e[3], e[7], e[11]] };
}
function fl(e, t, n, o) {
  const s = e.map((i, a) => {
    if (!i)
      return 0;
    const c = o[a] - n[a];
    return c < 1e-12 && Jn("Cannot resize a degenerate shape."), i / c;
  }), r = Math.max(...s) || 1;
  return s.map((i, a) => e[a] ? i : t?.[a] ? r : 1);
}
function nn(e, t) {
  switch (t.kind) {
    case "empty":
      return null;
    case "polygon":
      return e.profile.polygon(t.contours);
    case "circle":
      return Vn("circle2d", t.segments), e.profile.circle(t.radius);
    case "rectangle":
      return e.profile.rectangle(t.size[0], t.size[1], t.center);
    case "move": {
      const n = nn(e, t.profile);
      return n && e.profile.translate(n, t.vector);
    }
    case "rotate": {
      const n = nn(e, t.profile);
      return n && e.profile.rotate(n, t.angle);
    }
    case "scale": {
      const n = nn(e, t.profile);
      return n && e.profile.scale(n, t.vector);
    }
    case "affine": {
      const n = nn(e, t.profile);
      if (!n)
        return null;
      const [o, s, r, i, a, c] = t.matrix, f = Math.hypot(o, i), u = Math.hypot(s, a);
      f > 1e-12 && u > 1e-12 || Jn("2D affine matrix is singular."), Math.abs(o * s + i * a) > 1e-9 * f * u && ot("2D affine transforms with shear have no exact lowering here.");
      const l = o * a - s * i;
      return e.profile.translate(e.profile.rotate(e.profile.scale(n, [f, l < 0 ? -u : u]), Math.atan2(i, o) * 180 / Math.PI), [r, c]);
    }
    case "resize": {
      const n = nn(e, t.profile);
      if (!n)
        return null;
      const o = e.profile.bounds(n), s = fl(t.size, t.auto, o.min, o.max);
      return e.profile.scale(n, [s[0], s[1]]);
    }
    case "offset": {
      t.round && Vn("offset2d", t.segments);
      const n = nn(e, t.profile);
      return n && e.profile.offset(n, t.distance, t.round);
    }
    case "text":
      return ot("text2d needs a font outline path, and the exact kernel package ships no font.");
    case "minkowski":
      return ot("minkowski2d has no exact lowering (planar Minkowski sums of curved profiles are not exposed by this kernel adapter).");
    case "union":
    case "subtract":
    case "intersect":
    case "hull": {
      const n = t.profiles.map((r) => nn(e, r)), o = n.filter((r) => r !== null);
      if (t.kind === "union")
        return o.length ? e.profile.union(o[0], ...o.slice(1)) : null;
      if (t.kind === "hull")
        return o.length ? e.profile.hull(...o) : null;
      if (t.kind === "intersect")
        return n.some((r) => r === null) || !o.length ? null : e.profile.intersect(o[0], ...o.slice(1));
      if (!n[0])
        return null;
      const s = n.slice(1).filter((r) => r !== null);
      return s.length ? e.profile.subtract(n[0], ...s) : n[0];
    }
    default:
      return ot(`Profile '${t.kind}' has no exact lowering.`);
  }
}
function ao(e) {
  switch (e.kind) {
    case "polygon":
      return e.contours.flat();
    case "rectangle": {
      const [t, n] = e.size, o = e.center ? -t / 2 : 0, s = e.center ? -n / 2 : 0;
      return [[o, s], [o + t, s], [o + t, s + n], [o, s + n]];
    }
    case "move":
      return ao(e.profile).map(([t, n]) => [t + e.vector[0], n + e.vector[1]]);
    case "scale":
      return ao(e.profile).map(([t, n]) => [t * e.vector[0], n * e.vector[1]]);
    case "rotate": {
      const t = e.angle * Math.PI / 180, n = Math.cos(t), o = Math.sin(t);
      return ao(e.profile).map(([s, r]) => [n * s - o * r, o * s + n * r]);
    }
    case "affine": {
      const t = e.matrix;
      return ao(e.profile).map(([n, o]) => [t[0] * n + t[1] * o + t[2], t[3] * n + t[4] * o + t[5]]);
    }
    case "union":
    case "hull":
      return e.profiles.flatMap(ao);
    case "empty":
      return [];
    default:
      return ot(`hull of an extruded '${e.kind}' profile has no exact lowering (only straight-edged profiles).`);
  }
}
function Vr(e, t, n) {
  const o = (s, r) => Vr(r, jr(t, s), n);
  switch (e.kind) {
    case "empty":
      return;
    case "union":
    case "hull":
      for (const s of e.shapes)
        Vr(s, t, n);
      return;
    case "move":
      return o(Ca(e.vector), e.shape);
    case "rotate":
      return o(zd(e.vector), e.shape);
    case "scale":
      return o(Dd(e.vector), e.shape);
    case "mirror":
      return o(Ld(e.vector), e.shape);
    case "axisRotate":
      return o($s(e.vector, e.angle), e.shape);
    case "affine":
      return o(e.matrix.slice(0, 12), e.shape);
    case "repeat":
      for (let s = 0; s < e.count; s++)
        o(Ca(e.step.map((r) => r * s)), e.shape);
      return;
    case "box": {
      const [s, r, i] = e.size.map((a) => a / 2);
      for (const a of [-s, s])
        for (const c of [-r, r])
          for (const f of [-i, i])
            n.points.push(so(t, [a, c, f]));
      return;
    }
    case "polyhedron":
      for (const s of e.points)
        n.points.push(so(t, s));
      return;
    case "extrude":
      for (const [s, r] of e.points)
        for (const i of [0, e.height])
          n.points.push(so(t, [s, r, i]));
      return;
    case "profile-extrude": {
      e.twist !== 0 && ot("hull of a twisted extrusion has no exact lowering.");
      for (const [s, r] of ao(e.profile))
        n.points.push(so(t, [s, r, 0])), n.points.push(so(t, [s * e.scaleTop[0], r * e.scaleTop[1], e.height]));
      return;
    }
    case "sphere": {
      Vn("sphere", e.segments);
      const s = [0, 1, 2].map((r) => Math.hypot(t[r], t[4 + r], t[8 + r]));
      Math.max(...s) - Math.min(...s) > 1e-12 * Math.max(...s) && ot("hull of a non-uniformly scaled sphere (an ellipsoid) has no exact lowering."), n.spheres.push({ centre: so(t, [0, 0, 0]), radius: e.radius * s[0] });
      return;
    }
    default:
      ot(`hull of '${e.kind}' has no exact lowering (supported: polyhedral solids, or equal spheres at the corners of a box).`);
  }
}
function Gd(e, t, n) {
  const o = { points: [], spheres: [] };
  for (const p of t)
    Vr(p, Rd, o);
  if (o.points.length && o.spheres.length && ot("hull mixing spheres and polyhedral solids has no exact lowering."), o.points.length) {
    const p = jc(o.points), m = e.polyhedron(p.points, p.faces);
    return n === void 0 ? m : _d(e, m, o.points, n);
  }
  if (!o.spheres.length)
    return null;
  const s = o.spheres[0].radius;
  o.spheres.some((p) => Math.abs(p.radius - s) > 1e-12 * s) && ot("hull of spheres with different radii has no exact lowering.");
  const r = o.spheres.map((p) => p.centre), i = [0, 1, 2].map((p) => Math.min(...r.map((m) => m[p]))), a = [0, 1, 2].map((p) => Math.max(...r.map((m) => m[p]))), c = a.map((p, m) => p - i[m]), f = 1e-9 * Math.max(1, ...c);
  if (c.every((p) => p <= f))
    return e.translate(n === void 0 ? e.sphere(s) : al(e, e.sphere(s), n), i);
  const u = (p) => [p & 1 ? a[0] : i[0], p & 2 ? a[1] : i[1], p & 4 ? a[2] : i[2]];
  (![0, 1, 2, 3, 4, 5, 6, 7].every((p) => r.some((m) => m.every((b, g) => Math.abs(b - u(p)[g]) <= f))) || c.some((p) => p <= f)) && ot("hull of spheres is lowered exactly only when the centres span an axis-aligned box (an all-edge fillet).");
  const h = e.box(c.map((p) => p + 2 * s)), d = e.fillet(h, s, "all");
  return e.translate(n === void 0 ? d : Cd(e, d, n), i.map((p, m) => p + c[m] / 2));
}
function Ai(e, t, n) {
  const o = e.profile.bounds(t), s = o.max[0] <= 0;
  o.min[0] < -1e-8 && !s && Jn("Revolved profiles must stay on one side of the radial axis.");
  const r = Math.abs(n);
  r > 360 && Jn("Revolution angle exceeds 360 degrees.");
  let i = e.revolve(s ? e.profile.scale(t, [-1, 1]) : t, n);
  return s && r !== 360 && (i = e.rotate(i, [0, 0, 1], 180)), i;
}
function jd(e, t, n) {
  const { scale: o, rotation: s, translate: r } = Ud(n);
  let i = o.every((c) => Math.abs(c - 1) < 1e-15) ? t : e.scale(t, o);
  const a = Bd(s);
  return a && (i = e.rotate(i, a.axis, a.degrees)), r.some((c) => c !== 0) ? e.translate(i, r) : i;
}
function Qs(e, t, n) {
  const o = n && ("names" in n ? n : { names: n, at: "", calls: "" }), s = o && `${o.calls}>${Xi(t) ?? ""}`, r = (u) => o && { names: o.names, at: `${o.at}/${u}`, calls: s }, i = (u, l = r(0)) => Qs(e, u, l), a = o && Ti(t).length === 0 ? o.names.prefix(o.at) : void 0, c = (u) => {
    if (a === void 0)
      return u;
    const { faces: l } = e.topology(u), h = So(s);
    for (const d of l)
      o.names.origins.set(`${a}${d.index}.${l.length}`, `${h}.${d.index}/${l.length}`);
    return al(e, u, a);
  }, f = (u) => {
    const l = nn(e, u);
    return l ? e.profile.bounds(l) : void 0;
  };
  switch (t.kind) {
    case "empty":
      return null;
    case "box":
      return c(e.box(t.size));
    case "cylinder":
      return Vn("cylinder", t.segments), c(e.cylinder(t.radius, t.height));
    case "frustum":
      return Vn("frustum", t.segments), c(e.cone(t.bottom, t.top, t.height));
    case "sphere":
      return Vn("sphere", t.segments), c(e.sphere(t.radius));
    case "extrude": {
      const u = e.extrude(e.profile.polygon([t.points]), t.height);
      return a === void 0 ? u : Wo(e, u, rl(t.points), a);
    }
    case "profile-extrude": {
      t.twist !== 0 && ot("Twisted extrusions (extrudeProfile twist) have no exact lowering yet (would need a helical sweep)."), (t.scaleTop[0] !== 1 || t.scaleTop[1] !== 1) && ot("Tapered extrusions (extrudeProfile top scale) have no exact lowering yet (would need a ruled loft).");
      const u = nn(e, t.profile), l = u && e.extrude(u, t.height);
      return l && a !== void 0 ? Wo(e, l, co(t.profile, f), a) : l;
    }
    case "revolve": {
      if (Vn("revolve", t.segments), t.angle === 0)
        return null;
      const u = nn(e, t.profile), l = u && Ai(e, u, t.angle);
      return l && a !== void 0 ? Lr(e, l, co(t.profile, f), e.profile.bounds(u).max[0] <= 0, a) : l;
    }
    case "polyhedron": {
      if (t.smooth) {
        const l = Hd(e, t.smooth, t.closest);
        return a === void 0 ? l : _a(e, l, t.closest ?? t.smooth, a);
      }
      if (t.ruled) {
        const l = Xd(e, t.closest ?? t.ruled, t.points, t.faces, t.closest ? "closest" : "authored");
        return a === void 0 ? l : _a(e, l, t.closest ?? t.ruled, a);
      }
      const u = (l) => a === void 0 ? l : Pd(e, l, t.points, t.faces, a);
      if (t.faces.length > Gr && ot(`A polyhedron of ${t.faces.length} faces exceeds the exact faceted-solid budget (${Gr} faces).`), dh(t.points, t.faces)) {
        const l = jc(t.points);
        return u(e.polyhedron(l.points, l.faces));
      }
      return u(e.polyhedron(t.points, t.faces));
    }
    case "union":
    case "subtract":
    case "intersect": {
      const u = ([b, g]) => b.kind === "union" ? b.shapes.flatMap((x, w) => u([x, g && { names: g.names, at: `${g.at}/${w}`, calls: `${g.calls}>${Xi(b) ?? ""}` }])) : [[b, g]], l = t.shapes.map((b, g) => [b, r(g)]), d = (t.kind === "subtract" ? [l[0], ...l.slice(1).flatMap(u)] : l).map(([b, g]) => i(b, g)), p = d.filter((b) => b !== null);
      if (t.kind === "union")
        return p.length ? e.union(p[0], ...p.slice(1)) : null;
      if (t.kind === "intersect")
        return d.some((b) => b === null) || !p.length ? null : e.intersect(p[0], ...p.slice(1));
      if (!d[0])
        return null;
      const m = d.slice(1).filter((b) => b !== null);
      return m.length ? e.subtract(d[0], ...m) : d[0];
    }
    case "hull":
      return Gd(e, t.shapes, a);
    case "minkowski":
      return ot("minkowski has no exact lowering (a general Minkowski sum is not a B-rep operation of this adapter; use fillet/offset intent instead).");
    case "move": {
      const u = i(t.shape);
      return u && e.translate(u, t.vector);
    }
    case "rotate": {
      const u = i(t.shape);
      if (!u)
        return null;
      let l = u;
      for (const [h, d] of [[[1, 0, 0], t.vector[0]], [[0, 1, 0], t.vector[1]], [[0, 0, 1], t.vector[2]]])
        d && (l = e.rotate(l, h, d));
      return l;
    }
    case "scale": {
      const u = i(t.shape);
      return u && e.scale(u, t.vector);
    }
    case "mirror": {
      const u = i(t.shape);
      return u && e.mirror(u, t.vector);
    }
    case "axisRotate": {
      const u = i(t.shape);
      return u && (t.angle ? e.rotate(u, t.vector, t.angle) : u);
    }
    case "affine": {
      const u = i(t.shape);
      return u && jd(e, u, t.matrix.slice(0, 12));
    }
    case "resize": {
      const u = i(t.shape);
      if (!u)
        return null;
      const l = e.bbox(u);
      return e.scale(u, fl(t.vector, t.auto, l.min, l.max));
    }
    case "repeat": {
      const u = t.count >= 1 ? i(t.shape) : null;
      if (!u)
        return null;
      const l = o && e.topology(u).faces.map((p) => p.name);
      if (o)
        for (const p of l) {
          const m = p && o.names.origins.get(p);
          if (m)
            for (let b = 0; b < t.count; b++)
              o.names.origins.set(`${p}~${b}`, `${m}~${b}`);
        }
      const h = (p) => l ? e.nameFaces(u, l.map((m) => m && `${m}~${p}`)) : u, d = Array.from({ length: t.count }, (p, m) => m === 0 ? h(m) : e.translate(h(m), t.step.map((b) => b * m)));
      return d.length > 1 ? e.union(d[0], ...d.slice(1)) : d[0];
    }
    default:
      return ot(`CAD Script '${t.kind}' has no exact lowering.`);
  }
}
function Vd(e, t) {
  let n = 0;
  for (const o of t)
    for (let s = 1; s + 1 < o.length; s++) {
      const r = e[o[0]], i = e[o[s]], a = e[o[s + 1]];
      n += r[0] * (i[1] * a[2] - i[2] * a[1]) - r[1] * (i[0] * a[2] - i[2] * a[0]) + r[2] * (i[0] * a[1] - i[1] * a[0]);
    }
  return n / 6;
}
function Xd(e, t, n, o, s = "authored") {
  const r = e.loft(t.map((c) => ({ profile: e.profile.polygon([c.map((f) => [f[0], f[1]])]), at: [0, 0, c[0][2]] })), s === "closest" ? { ruled: !0, pairing: s } : { ruled: !0 }), i = Vd(n, o), a = e.volume(r);
  if (!(Math.abs(a - i) <= 1e-7 * Math.abs(i)))
    throw r.dispose(), new L("kernel-failure", `The ruled loft's volume ${a} differs from its faceted volume ${i}; the kernel did not keep the vertex correspondence.`);
  return r;
}
function Hd(e, t, n) {
  const o = e.loft((n ?? t).map((i) => ({ profile: e.profile.polygon([i.map((a) => [a[0], a[1]])]), at: [0, 0, i[0][2]] })), n ? { ruled: !1, pairing: "closest" } : { ruled: !1 }), s = Sf(Tf(t)), r = e.volume(o);
  if (!(Math.abs(r - s) <= 1e-7 * Math.abs(s)))
    throw o.dispose(), new L("kernel-failure", `The smooth loft's volume ${r} differs from the volume ${s} of the surface CAD Script defines; the kernel built another surface.`);
  return o;
}
function Kd(e, t) {
  let n;
  try {
    n = Ec(t).shape;
  } catch (s) {
    throw s instanceof Ef ? new L("invalid-input", `CAD Script: ${s.message}`, { cause: s }) : s;
  }
  const o = e.scope(() => Qs(e, n));
  if (!o)
    throw new L("invalid-input", "The program produces no solid.");
  if (!(e.volume(o) > 0))
    throw o.dispose(), new L("kernel-failure", "The exact result has no positive volume.");
  return o;
}
const Wd = (e) => ({ version: 1, language: "brickwright-cad-script", source: e, parameters: {} }), ul = 8, Kt = (e, t, n) => (t.x - e.x) * (n.y - e.y) - (t.y - e.y) * (n.x - e.x), zo = (e, t) => e.x === t.x && e.y === t.y;
function Yd(e, t) {
  let n = 0;
  for (let o = 0, s = t.length - 1; o < t.length; s = o++)
    n += e[2 * t[s]] * e[2 * t[o] + 1] - e[2 * t[o]] * e[2 * t[s] + 1];
  return n / 2;
}
function Oa(e, t, n) {
  let o, s;
  for (const r of t) {
    const i = { i: r, x: e[2 * r], y: e[2 * r + 1], removed: !1 };
    o ? (s.next = i, i.prev = s) : o = i, s = i, n.push(i);
  }
  return s.next = o, o.prev = s, o;
}
function pr(e, t) {
  const n = e.prev, o = e.next;
  return Kt(n, e, o) >= 0 ? Kt(e, o, t) > 0 && Kt(e, t, n) > 0 : !(Kt(e, n, t) > 0 && Kt(e, t, o) > 0);
}
function hl(e, t, n, o, s) {
  const r = Kt(e, t, o), i = Kt(t, n, o), a = Kt(n, e, o);
  return s ? r > 0 && i > 0 && a > 0 : r >= 0 && i >= 0 && a >= 0;
}
function Zd(e, t, n) {
  const o = { ...e }, s = { ...t }, r = e.next, i = t.prev;
  e.next = t, t.prev = e, o.next = r, r.prev = o, s.next = o, o.prev = s, i.next = s, s.prev = i, n.push(o, s);
}
function qd(e, t) {
  let n, o = 1 / 0, s = t;
  do {
    const f = s.next;
    if (s.y <= e.y && e.y < f.y || f.y <= e.y && e.y < s.y) {
      const u = s.y === e.y ? s.x : f.y === e.y ? f.x : s.x + (e.y - s.y) * (f.x - s.x) / (f.y - s.y);
      if (u === e.x)
        return;
      u > e.x && u < o && (o = u, n = s.y === e.y ? s : f.y === e.y ? f : s.x > f.x ? s : f);
    }
    s = f;
  } while (s !== t);
  if (!n)
    return;
  const r = { x: o, y: e.y };
  let i = n, a = -1 / 0, c = 1 / 0;
  if (n.x !== o || n.y !== e.y) {
    a = (n.x - e.x) / Math.hypot(n.x - e.x, n.y - e.y), c = Math.hypot(n.x - e.x, n.y - e.y);
    const [f, u, l] = Kt(e, r, n) > 0 ? [e, r, n] : [e, n, r];
    s = t;
    do {
      if (s !== n && !zo(s, n) && hl(f, u, l, s, !1) && !(s.x === e.x && s.y === e.y)) {
        const h = Math.hypot(s.x - e.x, s.y - e.y), d = (s.x - e.x) / h;
        (d > a || d === a && h < c) && pr(s, e) && (i = s, a = d, c = h);
      }
      s = s.next;
    } while (s !== t);
  }
  if (!pr(i, e)) {
    s = t;
    do {
      if (zo(s, i) && pr(s, e))
        return s;
      s = s.next;
    } while (s !== t);
    return;
  }
  return i;
}
function dl(e, t) {
  if (!t.length || t.some((y) => y.length < 3))
    return null;
  const n = [], o = t.map((y) => Yd(e, y));
  if (!(Math.abs(o[0]) > 0))
    return null;
  const s = t.map((y, S) => S === 0 == o[S] > 0 ? y : [...y].reverse()), r = Oa(e, s[0], n), i = s.slice(1).map((y) => {
    const S = Oa(e, y, n);
    let E = S, P = S.next;
    for (; P !== S; )
      (P.x > E.x || P.x === E.x && P.y > E.y) && (E = P), P = P.next;
    return E;
  });
  i.sort((y, S) => S.x - y.x || S.y - y.y);
  for (const y of i) {
    const S = qd(y, r);
    if (!S)
      return null;
    Zd(S, y, n);
  }
  let a = 1 / 0, c = 1 / 0, f = -1 / 0, u = -1 / 0;
  for (const y of n)
    y.x < a && (a = y.x), y.y < c && (c = y.y), y.x > f && (f = y.x), y.y > u && (u = y.y);
  const l = Math.max(1, Math.min(1024, Math.ceil(Math.sqrt(n.length / 2)))), h = (f - a) / l || 1, d = (u - c) / l || 1, p = (y, S, E) => Math.min(l - 1, Math.max(0, Math.floor((y - S) / E))), m = Array.from({ length: l * l }, () => []);
  for (const y of n)
    m[p(y.y, c, d) * l + p(y.x, a, h)].push(y);
  const b = (y, S) => {
    const E = y.prev, P = y.next, C = Kt(E, y, P);
    if (S ? C < 0 : C <= 0)
      return !1;
    const R = p(Math.min(E.x, y.x, P.x), a, h), O = p(Math.max(E.x, y.x, P.x), a, h), I = p(Math.min(E.y, y.y, P.y), c, d), k = p(Math.max(E.y, y.y, P.y), c, d);
    for (let _ = I; _ <= k; _++)
      for (let N = R; N <= O; N++)
        for (const F of m[_ * l + N])
          if (!(F.removed || F === E || F === y || F === P || zo(F, E) || zo(F, y) || zo(F, P)) && hl(E, y, P, F, !1))
            return !1;
    return !0;
  }, g = [];
  let x = r, w = x, v = !1, M = 0;
  {
    let y = r;
    do
      M++, y = y.next;
    while (y !== r);
  }
  for (; M > 3; ) {
    if (b(x, v)) {
      g.push(x.prev.i, x.i, x.next.i), x.removed = !0, x.prev.next = x.next, x.next.prev = x.prev, M--, x = x.next, w = x, v = !1;
      continue;
    }
    if (x = x.next, x === w) {
      if (v)
        return null;
      v = !0;
    }
  }
  if (Kt(x.prev, x, x.next) < 0)
    return null;
  g.push(x.prev.i, x.i, x.next.i);
  const A = o.reduce((y, S, E) => y + (E === 0 ? Math.abs(S) : -Math.abs(S)), 0);
  let T = 0;
  for (let y = 0; y < g.length; y += 3) {
    const S = g[y], E = g[y + 1], P = g[y + 2];
    T += ((e[2 * E] - e[2 * S]) * (e[2 * P + 1] - e[2 * S + 1]) - (e[2 * E + 1] - e[2 * S + 1]) * (e[2 * P] - e[2 * S])) / 2;
  }
  return Math.abs(T - A) <= 1e-9 * Math.abs(o[0]) + 1e-12 ? g : null;
}
const pl = (e) => {
  const t = e.part;
  return t && typeof t.faces == "function" ? t : void 0;
};
class go {
  constructor() {
    Ve(this, "buckets", /* @__PURE__ */ new Map());
  }
  static hash(t, n, o) {
    return Math.imul(t | 0, 73856093) ^ Math.imul(n | 0, 19349663) ^ Math.imul(o | 0, 83492791) ^ Math.imul(Math.floor(t / 4294967296) | 0, 2654435761);
  }
  get(t, n, o) {
    const s = this.buckets.get(go.hash(t, n, o));
    if (s) {
      for (let r = 0; r < s.length; r += 4)
        if (s[r] === t && s[r + 1] === n && s[r + 2] === o)
          return s[r + 3];
    }
  }
  set(t, n, o, s) {
    const r = go.hash(t, n, o), i = this.buckets.get(r);
    i ? i.push(t, n, o, s) : this.buckets.set(r, [t, n, o, s]);
  }
}
const Nn = (e, t) => e * 67108864 + t, Ys = class Ys {
  constructor() {
    Ve(this, "positions", []);
    Ve(this, "cells", new go());
  }
  add(t, n, o) {
    const s = Ys.Q, r = Math.round(t / s), i = Math.round(n / s), a = Math.round(o / s);
    let c = this.cells.get(r, i, a);
    if (c !== void 0)
      return c;
    const f = t / s - r, u = n / s - i, l = o / s - a, h = Math.abs(f) > 0.4 ? Math.sign(f) : 0, d = Math.abs(u) > 0.4 ? Math.sign(u) : 0, p = Math.abs(l) > 0.4 ? Math.sign(l) : 0;
    if (h || d || p) {
      for (const m of h ? [0, h] : [0])
        for (const b of d ? [0, d] : [0])
          for (const g of p ? [0, p] : [0])
            if (c = this.cells.get(r + m, i + b, a + g), c !== void 0)
              return this.cells.set(r, i, a, c), c;
    }
    return c = this.positions.length / 3, this.positions.push(t, n, o), this.cells.set(r, i, a, c), c;
  }
};
Ve(Ys, "Q", 1e-6);
let Xr = Ys;
function Jd(e) {
  const t = pl(e);
  if (!t)
    return !1;
  for (const n of t.faces())
    if (n.geomType === "plane" && n.wires().length >= ul)
      return !0;
  return !1;
}
function Cn(e, t, n) {
  const o = pl(t);
  if (!o)
    return;
  const s = [...o.faces()], r = new Xr(), i = [], a = n.faces ? [] : void 0, c = a ? new Map(s.map((g, x) => [g._identity(), x])) : void 0;
  let f = 0;
  const u = (g) => {
    if (a && c)
      for (f = c.get(g._identity()); a.length < i.length / 3; )
        a.push(f);
  }, l = /* @__PURE__ */ new Map(), h = (g) => {
    const x = new Uint32Array(g.vertices.length / 3);
    for (let M = 0; M < x.length; M++)
      x[M] = r.add(g.vertices[3 * M], g.vertices[3 * M + 1], g.vertices[3 * M + 2]);
    const w = /* @__PURE__ */ new Set(), v = [];
    for (let M = 0; M < g.triangles.length; M += 3) {
      const A = x[g.triangles[M]], T = x[g.triangles[M + 1]], y = x[g.triangles[M + 2]];
      A === T || T === y || y === A || (i.push(A, T, y), w.add(Nn(A, T)), w.add(Nn(T, y)), w.add(Nn(y, A)));
    }
    for (const M of w) {
      const A = Math.floor(M / 67108864), T = M - A * 67108864;
      w.has(Nn(T, A)) || v.push([A, T]);
    }
    return v;
  }, d = [], p = n.bands !== !1 ? ep(s, n) : /* @__PURE__ */ new Map();
  for (const g of s) {
    if (g.geomType === "plane") {
      d.push(g);
      continue;
    }
    l.set(g._identity(), h(p.get(g._identity()) ?? g.mesh(n.tolerance, n.angleDeg))), u(g);
  }
  const m = p.size;
  let b = 0;
  for (const g of d) {
    const x = np(g, r, l), w = g.normalAt(), v = [w.x, w.y, w.z], M = Math.abs(v[0]) < 0.9 ? [1, 0, 0] : [0, 1, 0], A = er(Wn(M, v)), T = Wn(v, A);
    let y = null;
    if (x && x.length === g.wires().length) {
      const S = [...new Set(x.flat())], E = new Map(S.map((R, O) => [R, O])), P = new Float64Array(2 * S.length);
      S.forEach((R, O) => {
        const I = r.positions;
        P[2 * O] = I[3 * R] * A[0] + I[3 * R + 1] * A[1] + I[3 * R + 2] * A[2], P[2 * O + 1] = I[3 * R] * T[0] + I[3 * R + 1] * T[1] + I[3 * R + 2] * T[2];
      });
      const C = dl(P, x.map((R) => R.map((O) => E.get(O))));
      C && (y = C.map((R) => S[R]));
    }
    y ? i.push(...y) : (b++, h(g.mesh(n.tolerance, n.angleDeg))), u(g);
  }
  return { positions: r.positions, indices: i, planar: d.length - b, planarFallbacks: b, bands: m, ...a ? { faceOf: a } : {} };
}
const Qd = (e, t) => `${Math.round(e.x * 1e6)},${Math.round(e.y * 1e6)},${Math.round(e.z * 1e6)},${Math.round(t * 1e6)}`, zn = (e, t) => e[0] * t[0] + e[1] * t[1] + e[2] * t[2], ro = (e, t) => [e[0] - t[0], e[1] - t[1], e[2] - t[2]];
function ep(e, t) {
  const n = /* @__PURE__ */ new Map();
  for (const s of e) {
    const r = s.geomType;
    if (r !== "cylinder" && r !== "cone" && r !== "torus" && r !== "revolution")
      continue;
    const i = [...s.edges()], a = s._identity();
    if (i.length !== 2)
      continue;
    const c = [], f = [], u = [];
    for (const h of i) {
      if (h.geomType !== "circle" || !h.isClosed)
        break;
      const d = [...h.faces()].filter((g) => g._identity() !== a);
      if (d.length !== 1)
        break;
      const p = h.arcCenter, m = h.normal, b = h.radius;
      if (!(b > 0))
        break;
      c.push({ center: [p.x, p.y, p.z], radius: b, normal: er([m.x, m.y, m.z]) }), f.push(Qd(p, b)), u.push(d[0]);
    }
    if (c.length !== 2 || f[0] === f[1] || Math.abs(zn(c[0].normal, c[1].normal)) < 1 - 1e-9)
      continue;
    let l;
    try {
      l = [0.5, 0.1, 0.25, 0.4, 0.6, 0.75, 0.9].map((h) => {
        const d = s.positionAt(h, h);
        return [d.x, d.y, d.z];
      });
    } catch {
      continue;
    }
    n.set(a, { face: s, id: a, keys: f, others: u, circles: c, samples: l });
  }
  const o = /* @__PURE__ */ new Map();
  for (; ; ) {
    for (let c = !0; c; ) {
      c = !1;
      for (const [f, u] of n)
        u.others.some((l) => l.geomType !== "plane" && !n.has(l._identity())) && (n.delete(f), c = !0);
    }
    const s = /* @__PURE__ */ new Map(), r = (c) => {
      let f = s.get(c) ?? c;
      for (; f !== (s.get(f) ?? f); )
        f = s.get(f);
      return s.set(c, f), f;
    };
    for (const c of n.values()) {
      const f = r(c.keys[0]), u = r(c.keys[1]);
      f !== u && s.set(f, u);
    }
    const i = /* @__PURE__ */ new Map();
    for (const c of n.values()) {
      const f = r(c.keys[0]), u = i.get(f);
      u ? u.push(c) : i.set(f, [c]);
    }
    const a = [];
    o.clear();
    for (const c of i.values()) {
      const f = tp(c, t);
      if (f)
        for (const [u, l] of f)
          o.set(u, l);
      else
        a.push(...c.map((u) => u.id));
    }
    if (!a.length)
      return o;
    for (const c of a)
      n.delete(c);
  }
}
function tp(e, t) {
  const n = e[0].circles[0].center, o = e[0].circles[0].normal, s = Math.max(1, ...e.flatMap((b) => b.circles.map((g) => g.radius))), r = (b) => {
    const g = ro(b, n), x = zn(g, o);
    return [Math.hypot(g[0] - x * o[0], g[1] - x * o[1], g[2] - x * o[2]), x];
  }, i = t.angleDeg * Math.PI / 180, a = /* @__PURE__ */ new Map();
  for (const b of e) {
    for (const _ of b.circles) {
      if (Math.abs(zn(_.normal, o)) < 1 - 1e-9)
        return;
      const N = ro(_.center, n), F = zn(N, o);
      if (Math.hypot(N[0] - F * o[0], N[1] - F * o[1], N[2] - F * o[2]) > 1e-7 * s)
        return;
    }
    const [g, x] = [b.circles[0].radius, zn(ro(b.circles[0].center, n), o)], [w, v] = [b.circles[1].radius, zn(ro(b.circles[1].center, n), o)], M = 1e-6 * s, A = b.samples.map(r), [T, y] = A[0];
    let S;
    const E = w - g, P = v - x, C = T - g, R = y - x, O = 2 * (E * R - P * C), I = Math.hypot(E, P);
    if (!(I > M))
      return;
    const k = Math.abs(O) / I <= 2 * M;
    if (k || b.face.geomType === "cylinder" || b.face.geomType === "cone") {
      if (!k)
        return;
      for (const [_, N] of A)
        if (Math.abs((_ - g) * P - (N - x) * E) / I > M)
          return;
      if (b.face.geomType === "cylinder" && (Math.abs(g - w) > M || Math.abs(b.face.radius - g) > M))
        return;
      S = [[g, x], [w, v]];
    } else {
      const _ = E * E + P * P, N = C * C + R * R, F = (R * _ - P * N) / O, D = (E * N - C * _) / O, B = g + F, X = x + D, j = Math.hypot(F, D);
      if (!(j > M) || !Number.isFinite(j))
        return;
      for (const [z, G] of A)
        if (Math.abs(Math.hypot(z - B, G - X) - j) > M)
          return;
      const V = (z, G) => Math.atan2(G - X, z - B), J = (z) => (z % (2 * Math.PI) + 2 * Math.PI) % (2 * Math.PI), ne = V(g, x);
      let Q = J(V(w, v) - ne);
      J(V(T, y) - ne) > Q && (Q -= 2 * Math.PI);
      for (const [z, G] of A)
        if ((Q > 0 ? J(V(z, G) - ne) : J(ne - V(z, G))) > Math.abs(Q) + 1e-9)
          return;
      const be = Math.min(i, 2 * Math.acos(Math.max(-1, 1 - t.tolerance / j))), fe = Math.max(1, Math.ceil(Math.abs(Q) / be - 1e-9));
      S = Array.from({ length: fe + 1 }, (z, G) => G === 0 ? [g, x] : G === fe ? [w, v] : [B + j * Math.cos(ne + Q * G / fe), X + j * Math.sin(ne + Q * G / fe)]);
    }
    if (S.some(([_]) => !(_ > M)))
      return;
    a.set(b.id, S);
  }
  const c = [...a.values()].flat().map(([b]) => b), f = Math.max(8, Math.ceil(360 / t.angleDeg - 1e-9), ...c.map((b) => Math.ceil(Math.PI / Math.max(Math.acos(Math.max(-1, 1 - t.tolerance / b)), 1e-9))));
  if (f > 4096)
    return;
  const u = Math.abs(o[0]) < 0.9 ? [1, 0, 0] : [0, 1, 0], l = er(Wn(u, o)), h = Wn(o, l), d = Array.from({ length: f }, (b, g) => Math.cos(2 * Math.PI * g / f)), p = Array.from({ length: f }, (b, g) => Math.sin(2 * Math.PI * g / f)), m = /* @__PURE__ */ new Map();
  for (const b of e) {
    const g = a.get(b.id), x = new Float64Array(3 * f * g.length);
    g.forEach(([I, k], _) => {
      for (let N = 0; N < f; N++)
        for (let F = 0; F < 3; F++)
          x[3 * (_ * f + N) + F] = n[F] + k * o[F] + I * (d[N] * l[F] + p[N] * h[F]);
    });
    const w = Math.floor((g.length - 1) / 2), v = w * f, M = v + 1, A = v + f + 1, T = (I) => [x[3 * I], x[3 * I + 1], x[3 * I + 2]], y = T(v), S = T(M), E = T(A), P = [0, 1, 2].map((I) => (y[I] + S[I] + E[I]) / 3);
    let C;
    try {
      C = b.face.normalAt(P);
    } catch {
      return;
    }
    const R = zn(Wn(ro(S, y), ro(E, y)), [C.x, C.y, C.z]);
    if (!R)
      return;
    const O = new Uint32Array(6 * f * (g.length - 1));
    for (let I = 0; I + 1 < g.length; I++)
      for (let k = 0; k < f; k++) {
        const _ = I * f + k, N = I * f + (k + 1) % f, F = _ + f, D = N + f;
        O.set(R > 0 ? [_, N, D, _, D, F] : [_, D, N, _, F, D], 6 * (I * f + k));
      }
    m.set(b.id, { vertices: x, triangles: O });
  }
  return m;
}
const Wn = (e, t) => [e[1] * t[2] - e[2] * t[1], e[2] * t[0] - e[0] * t[2], e[0] * t[1] - e[1] * t[0]], er = (e) => {
  const t = Math.hypot(e[0], e[1], e[2]);
  return e.map((n) => n / t);
};
function np(e, t, n) {
  const o = e._identity(), s = e.normalAt(), r = /* @__PURE__ */ new Set(), i = t.positions;
  let a;
  const c = /* @__PURE__ */ new Set();
  for (const M of e.edges()) {
    const A = [...M.faces()].filter((y) => y._identity() !== o);
    if (A.length !== 1)
      return;
    const T = A[0];
    if (T.geomType === "plane") {
      if (!(M._isStraight ? M._isStraight() : M.geomType === "line"))
        return;
      const y = M.start, S = M.end, E = t.add(y.x, y.y, y.z), P = t.add(S.x, S.y, S.z);
      a ?? (a = s.x * y.x + s.y * y.y + s.z * y.z), E !== P && r.add(E < P ? `${E},${P}` : `${P},${E}`);
    } else if (c.add(T._identity()), a === void 0) {
      const y = M.start;
      a = s.x * y.x + s.y * y.y + s.z * y.z;
    }
  }
  if (a === void 0)
    return;
  const f = 2e-5 + 1e-9 * Math.abs(a), u = (M) => Math.abs(s.x * i[3 * M] + s.y * i[3 * M + 1] + s.z * i[3 * M + 2] - a) <= f;
  for (const M of c) {
    const A = n.get(M);
    if (!A)
      return;
    for (const [T, y] of A)
      u(T) && u(y) && r.add(T < y ? `${T},${y}` : `${y},${T}`);
  }
  const l = /* @__PURE__ */ new Map();
  for (const M of r) {
    const [A, T] = M.split(",").map(Number);
    for (const [y, S] of [[A, T], [T, A]]) {
      const E = l.get(y);
      E ? E.push(S) : l.set(y, [S]);
    }
  }
  for (const M of l.values())
    if (M.length !== 2)
      return;
  const h = [], d = /* @__PURE__ */ new Set();
  for (const M of l.keys()) {
    if (d.has(M))
      continue;
    const A = [M];
    d.add(M);
    let T = M, y = l.get(M)[0];
    for (; y !== M; ) {
      if (d.has(y))
        return;
      A.push(y), d.add(y);
      const [S, E] = l.get(y), P = S === T ? E : S;
      T = y, y = P;
    }
    if (A.length < 3)
      return;
    h.push(A);
  }
  const p = Math.abs(s.x) < 0.9 ? [1, 0, 0] : [0, 1, 0], m = [s.x, s.y, s.z], b = er(Wn(p, m)), g = Wn(m, b), x = (M) => {
    let A = 0;
    for (let T = 0, y = M.length - 1; T < M.length; y = T++) {
      const S = M[y], E = M[T], P = i[3 * S] * b[0] + i[3 * S + 1] * b[1] + i[3 * S + 2] * b[2], C = i[3 * S] * g[0] + i[3 * S + 1] * g[1] + i[3 * S + 2] * g[2], R = i[3 * E] * b[0] + i[3 * E + 1] * b[1] + i[3 * E + 2] * b[2], O = i[3 * E] * g[0] + i[3 * E + 1] * g[1] + i[3 * E + 2] * g[2];
      A += P * O - R * C;
    }
    return Math.abs(A);
  }, w = h.map(x), v = w.indexOf(Math.max(...w));
  return [h[v], ...h.filter((M, A) => A !== v)];
}
const mr = (e) => {
  const t = Math.round(e * 1e6) / 1e6;
  return Object.is(t, -0) ? 0 : t;
};
function Hr(e, t) {
  const n = [], o = [], s = new go(), r = new Uint32Array(e.positions.length / 3);
  for (let a = 0; a < r.length; a++) {
    const c = Math.round(e.positions[3 * a] * 1e6), f = Math.round(e.positions[3 * a + 1] * 1e6), u = Math.round(e.positions[3 * a + 2] * 1e6);
    let l = s.get(c, f, u);
    l === void 0 && (l = n.length / 3, s.set(c, f, u, l), n.push(mr(e.positions[3 * a]), mr(e.positions[3 * a + 1]), mr(e.positions[3 * a + 2]))), r[a] = l;
  }
  const i = /* @__PURE__ */ new Map();
  for (let a = 0; a < e.indices.length; a += 3) {
    const c = r[e.indices[a]], f = r[e.indices[a + 1]], u = r[e.indices[a + 2]];
    if (!(c === f || f === u || u === c)) {
      o.push(c, f, u);
      for (const l of [Nn(c, f), Nn(f, u), Nn(u, c)])
        i.set(l, (i.get(l) ?? 0) + 1);
    }
  }
  for (const [a, c] of i) {
    const f = Math.floor(a / 67108864), u = a - f * 67108864;
    if (c !== 1 || i.get(Nn(u, f)) !== 1)
      throw new L("kernel-failure", $`${t}: the exact tessellation is not a closed surface, so it cannot be displayed.`);
  }
  if (n.length > Sc || o.length > Tc)
    throw new L("unsupported", $`${t}: the exact display mesh exceeds 250000 vertices or 500000 triangles.`);
  if (o.length < 12)
    throw new L("kernel-failure", $`${t}: the exact result has no displayable solid.`);
  return { positions: n, indices: o };
}
function bn(e, t, n, o = pi) {
  if (Jd(t))
    for (const s of [!0, !1])
      try {
        const r = Cn(e, t, { ...o, bands: s });
        if (!r)
          break;
        if (r.bands && r.planarFallbacks)
          continue;
        return Hr(r, n);
      } catch (r) {
        if (r instanceof L && r.code === "unsupported")
          throw r;
      }
  return Hr(e.tessellate(t, o), n);
}
function Zo({ positions: e, indices: t }) {
  let n = 0;
  for (let o = 0; o < t.length; o += 3) {
    const [s, r, i] = [3 * t[o], 3 * t[o + 1], 3 * t[o + 2]];
    n += e[s] * (e[r + 1] * e[i + 2] - e[r + 2] * e[i + 1]) - e[s + 1] * (e[r] * e[i + 2] - e[r + 2] * e[i]) + e[s + 2] * (e[r] * e[i + 1] - e[r + 1] * e[i]);
  }
  return n / 6;
}
const ho = 1048576, Ii = 4, ml = Object.freeze({ maxFeatureEdges: 400, maxShellFaces: 160, maxMemoryBytes: 512 * ho, recycleAboveBytes: 192 * ho, requestTimeoutMs: 6e4, maxStepImportBytes: 4 * ho }), op = Object.freeze({ maxFeatureEdges: 1e3, maxShellFaces: 500, maxMemoryBytes: 2048 * ho, recycleAboveBytes: 512 * ho, requestTimeoutMs: 12e4, maxStepImportBytes: 16 * ho }), sp = Object.freeze({ maxFeatureEdges: 1 / 0, maxShellFaces: 1 / 0, maxMemoryBytes: 1 / 0, recycleAboveBytes: 1 / 0, requestTimeoutMs: 1 / 0, maxStepImportBytes: 1 / 0 });
function rp(e, t = ml) {
  const n = { ...t };
  for (const o of Object.keys(t)) {
    const s = e?.[o];
    typeof s == "number" && s > 0 && (n[o] = s);
  }
  return Object.freeze(n);
}
function gl(e) {
  const t = e.requestTimeoutMs;
  return Number.isFinite(t) && t > 0 ? Math.max(1, Math.floor(t / 2e3)) : void 0;
}
function bl(e) {
  const t = gl(e);
  return { ...Number.isFinite(e.maxMemoryBytes) && e.maxMemoryBytes > 0 ? { maxMemoryBytes: e.maxMemoryBytes } : {}, ...t !== void 0 ? { guardSeconds: t } : {} };
}
const ip = (e) => {
  const t = e.part;
  return t && typeof t.faces == "function" ? t : void 0;
};
function ap(e, t) {
  const [n, o, s] = t.faceNormal, r = Math.hypot(n, o, s);
  if (!(r > 0))
    return;
  const i = [n / r, o / r, s / r], a = e.filter((f) => {
    if (f.isPlanar === !1 || f.isPlanar === void 0 && f.geomType !== "plane")
      return !1;
    const u = f.normalAt();
    return u.x * i[0] + u.y * i[1] + u.z * i[2] > 1 - 1e-9;
  });
  if (!t.outermost)
    return a.length === 1 ? a[0] : void 0;
  const c = (f) => {
    const u = f.center?.();
    return u ? u.x * i[0] + u.y * i[1] + u.z * i[2] : 0;
  };
  return a.sort((f, u) => c(u) - c(f))[0];
}
function yl(e, t, n = "all") {
  const o = ip(e);
  if (!o)
    return;
  const s = [...o.faces()];
  let r;
  if (t !== "shell" && t !== "draft" && n !== "all" && "edgeIndices" in n) {
    if (!o.edges)
      return;
    const c = [...o.edges()];
    r = n.edgeIndices.map((f) => c[f]).filter(Boolean);
  } else if (t !== "shell" && t !== "draft" && n !== "all") {
    const c = ap(s, n);
    if (!c)
      return { edges: 0, curvedEdges: 0, faces: s.length, weightedEdges: 0 };
    r = c.edges();
  } else if (o.edges)
    r = o.edges();
  else {
    const c = /* @__PURE__ */ new Map();
    let f = 0;
    for (const u of s)
      for (const l of u.edges())
        c.set(l._identity?.() ?? String(f++), l);
    r = c.values();
  }
  let i = 0, a = 0;
  for (const c of r)
    i++, c.geomType !== "line" && a++;
  return { edges: i, curvedEdges: a, faces: s.length, weightedEdges: i - a + Ii * a };
}
function wl(e, t, n, o) {
  if (!Number.isFinite(o.maxFeatureEdges) && !Number.isFinite(o.maxShellFaces))
    return;
  const s = yl(e, t, n);
  if (s) {
    if (t === "shell") {
      if (s.faces > o.maxShellFaces)
        throw new L("unsupported", $`Shelling a body with ${s.faces} faces is too much for the exact kernel on this device, which allows ${o.maxShellFaces}. Shell a simpler body, or add the holes after shelling.`);
    } else if (t === "draft") {
      if (s.faces > o.maxShellFaces)
        throw new L("unsupported", $`Drafting a body with ${s.faces} faces is too much for the exact kernel on this device, which allows ${o.maxShellFaces}. Draft a simpler body, or add the details after the draft. The model was not changed.`);
    } else if (s.weightedEdges > o.maxFeatureEdges) {
      const r = Math.floor(o.maxFeatureEdges / Ii), i = o.maxFeatureEdges;
      throw new L("unsupported", t === "fillet" ? $`Rounding ${s.edges} edges (${s.curvedEdges} of them curved) at once is too much for the exact kernel on this device, which allows about ${r} curved or ${i} straight edges per feature. Choose a face with fewer edges.` : $`Beveling ${s.edges} edges (${s.curvedEdges} of them curved) at once is too much for the exact kernel on this device, which allows about ${r} curved or ${i} straight edges per feature. Choose a face with fewer edges.`);
    }
    return s;
  }
}
const qt = (e, t) => e[0] * t[0] + e[1] * t[1] + e[2] * t[2], Dt = (e, t) => [e[1] * t[2] - e[2] * t[1], e[2] * t[0] - e[0] * t[2], e[0] * t[1] - e[1] * t[0]], bt = (e, t) => [e[0] - t[0], e[1] - t[1], e[2] - t[2]], Wt = (e) => Math.hypot(e[0], e[1], e[2]), In = (e, t) => [0, 1, 2].map((n) => e.r[n][0] * t[0] + e.r[n][1] * t[1] + e.r[n][2] * t[2] + e.t[n]), bo = (e, t) => [0, 1, 2].map((n) => e.r[n][0] * t[0] + e.r[n][1] * t[1] + e.r[n][2] * t[2]), Fa = (e, t) => ({ r: [0, 1, 2].map((n) => [0, 1, 2].map((o) => e.r[n][0] * t.r[0][o] + e.r[n][1] * t.r[1][o] + e.r[n][2] * t.r[2][o])), t: In(e, t.t) }), Ra = (e) => {
  const t = [0, 1, 2].map((o) => [0, 1, 2].map((s) => e.r[s][o])), n = [0, 1, 2].map((o) => -(t[o][0] * e.t[0] + t[o][1] * e.t[1] + t[o][2] * e.t[2]));
  return { r: t, t: n };
}, Es = { r: [[1, 0, 0], [0, 1, 0], [0, 0, 1]], t: [0, 0, 0] };
function cp(e) {
  const { o: t, u: n, v: o } = e.flat, { origin: s, u: r, v: i } = e.frame, a = [0, 1, 2].map((h) => r[h] * n[0] + i[h] * o[0]), c = [0, 1, 2].map((h) => r[h] * n[1] + i[h] * o[1]), f = Dt(a, c), u = [0, 1, 2].map((h) => [a[h], c[h], f[h]]), l = bo({ r: u }, [t[0], t[1], 0]);
  return { r: u, t: bt(s, l) };
}
function xl(e) {
  const t = e.r[0][0] + e.r[1][1] + e.r[2][2], n = Math.acos(Math.max(-1, Math.min(1, (t - 1) / 2)));
  if (n < 1e-9)
    return;
  let o = [e.r[2][1] - e.r[1][2], e.r[0][2] - e.r[2][0], e.r[1][0] - e.r[0][1]];
  Wt(o) < 1e-9 && (o = [0, 1, 2].map((g) => [0, 1, 2].map((x) => e.r[x][g] + (x === g ? 1 : 0))).sort((g, x) => Wt(x) - Wt(g))[0]);
  const s = o.map((b) => b / Wt(o)), r = qt(e.t, s), i = bt(e.t, s.map((b) => b * r)), a = Math.abs(s[0]) < 0.9 ? Dt(s, [1, 0, 0]) : Dt(s, [0, 1, 0]), c = a.map((b) => b / Wt(a)), f = Dt(s, c), u = bt(c, bo(e, c)), l = bt(f, bo(e, f)), h = qt(Dt(u, l), s);
  if (Math.abs(h) < 1e-12)
    return;
  const d = qt(Dt(i, l), s) / h, p = qt(Dt(u, i), s) / h;
  return { c: [0, 1, 2].map((b) => c[b] * d + f[b] * p), w: s, angle: n };
}
function lp(e, t) {
  if (t >= 1)
    return e;
  const n = xl(e);
  if (!n)
    return { r: Es.r, t: e.t.map((g) => g * t) };
  const { c: o, w: s, angle: r } = n, i = qt(e.t, s), a = Math.abs(s[0]) < 0.9 ? Dt(s, [1, 0, 0]) : Dt(s, [0, 1, 0]), c = a.map((g) => g / Wt(a)), f = r * t, u = Math.cos(f), l = Math.sin(f), h = [[0, -s[2], s[1]], [s[2], 0, -s[0]], [-s[1], s[0], 0]], d = [0, 1, 2].map((g) => [0, 1, 2].map((x) => (g === x ? u : 0) + l * h[g][x] + (1 - u) * s[g] * s[x])), m = (qt(Dt(c, bo(e, c)), s) >= 0 ? 1 : -1) > 0 ? d : [0, 1, 2].map((g) => [0, 1, 2].map((x) => (g === x ? u : 0) - l * h[g][x] + (1 - u) * s[g] * s[x])), b = bt(o, bo({ r: m }, o)).map((g, x) => g + s[x] * i * t);
  return { r: m, t: b };
}
function Da(e, t) {
  const [n, o, s] = t, r = Dt(bt(o, n), bt(s, n)), i = Wt(r);
  if (i < 1e-12)
    return !1;
  const a = e.map((c) => qt(bt(c, n), r) / i);
  return [0, 1, 2].some((c) => {
    const f = (c + 1) % 3;
    if (!(a[c] > 1e-5 && a[f] < -1e-5 || a[c] < -1e-5 && a[f] > 1e-5))
      return !1;
    const u = a[c] / (a[c] - a[f]), l = [0, 1, 2].map((h) => e[c][h] + (e[f][h] - e[c][h]) * u);
    return [[n, o], [o, s], [s, n]].every(([h, d]) => qt(Dt(bt(d, h), bt(l, h)), r) > -1e-9 * i);
  });
}
function za(e, t, n, o) {
  const s = [];
  for (const i of e) {
    const a = (i[0][0] + i[1][0] + i[2][0]) / 3, c = (i[0][1] + i[1][1] + i[2][1]) / 3, f = (h) => [h[0] + (a - h[0]) * 1e-3, h[1] + (c - h[1]) * 1e-3, 0], u = i.map(f), l = u.map((h) => [h[0] + n[0] * t * 0.999, h[1] + n[1] * t * 0.999, h[2] + n[2] * t * 0.999]);
    s.push(u.map((h) => In(o, h)), l.map((h) => In(o, h)));
  }
  const r = s.map((i) => ({ min: [0, 1, 2].map((a) => Math.min(i[0][a], i[1][a], i[2][a])), max: [0, 1, 2].map((a) => Math.max(i[0][a], i[1][a], i[2][a])) }));
  return { faces: s, boxes: r, min: [0, 1, 2].map((i) => Math.min(...r.map((a) => a.min[i]))), max: [0, 1, 2].map((i) => Math.max(...r.map((a) => a.max[i]))) };
}
const gr = (e, t) => [0, 1, 2].every((n) => e.min[n] <= t.max[n] && t.min[n] <= e.max[n]), La = (e, t) => gr(e, t) && e.faces.some((n, o) => gr(e.boxes[o], t) && t.faces.some((s, r) => gr(e.boxes[o], t.boxes[r]) && (Da(n, s) || Da(s, n))));
function fp(e, t, n, o = 2e4) {
  const s = e.map(cp), r = t.map((O) => O.from !== O.to && e[O.from] && e[O.to]), i = e.map(() => -1);
  t.forEach((O, I) => {
    r[I] && i[O.to] < 0 && O.to !== 0 && (i[O.to] = I);
  });
  const a = t.map((O, I) => r[I] ? Fa(Ra(s[O.from]), s[O.to]) : Es), c = e.map((O, I) => {
    const k = bo(Ra(s[I]), O.frame.n.map((N) => -N)), _ = Wt(k) || 1;
    return k.map((N) => N / _);
  }), f = (O) => {
    const I = [];
    for (let k = O, _ = 0; i[k] >= 0 && _ < 1e3; _++)
      I.unshift(i[k]), k = t[i[k]].from;
    return I;
  }, u = e.map((O, I) => f(I)), l = (O, I, k, _ = 1) => u[O].reduce((N, F) => Fa(N, F === k ? lp(a[F], _) : I.has(F) ? a[F] : Es), Es), h = (O, I) => t.some((k, _) => r[_] && (k.from === O && k.to === I || k.from === I && k.to === O)), d = e.flatMap((O) => O.triangles.flat()), p = d.length ? Math.hypot(Math.max(...d.map((O) => O[0])) - Math.min(...d.map((O) => O[0])), Math.max(...d.map((O) => O[1])) - Math.min(...d.map((O) => O[1]))) : 100, m = Math.max(p, 20), b = t.map((O, I) => {
    if (!r[I])
      return;
    const k = xl(a[I]);
    if (!k)
      return;
    const _ = e[O.to].triangles.flat(), N = e[O.from].triangles.flat();
    if (!_.length || !N.length)
      return;
    let F = 1 / 0, D = -1 / 0, B = 0, X = 0, j = 0, V = 0;
    for (const ee of _) {
      const pe = [ee[0], ee[1], 0], le = qt(bt(pe, k.c), k.w);
      le < F && (F = le), le > D && (D = le), B += ee[0], X += ee[1];
    }
    for (const ee of N)
      j += ee[0], V += ee[1];
    B /= _.length, X /= _.length, j /= N.length, V /= N.length;
    const J = Math.min(1, (D - F) * 0.1);
    if (D - F <= J * 2 + 1e-3)
      return;
    const ne = (F + D) / 2, Q = [k.c[0] + k.w[0] * ne, k.c[1] + k.w[1] * ne, k.c[2] + k.w[2] * ne], be = (ee) => {
      const pe = bt(ee, Q), le = qt(pe, k.w), $e = bt(pe, k.w.map((ce) => ce * le)), De = Wt($e) || 1;
      return $e.map((ce) => ce / De);
    }, fe = be([j, V, 0]), z = be(In(a[I], [B, X, 0])), G = [fe[0] + z[0], fe[1] + z[1], fe[2] + z[2]], te = Wt(G), q = te > 1e-6 ? G.map((ee) => ee / te) : qt(bt(In(a[I], [B, X, 0]), [B, X, 0]), c[O.from]) >= 0 ? c[O.from] : c[O.from].map((ee) => -ee), ie = Math.max(n * 2, 0.5), xe = (ee, pe) => [k.c[0] + k.w[0] * ee + q[0] * pe, k.c[1] + k.w[1] * ee + q[1] * pe, k.c[2] + k.w[2] * ee + q[2] * pe], Ie = xe(F + J, ie), je = xe(D - J, ie), Le = xe(D - J, ie + m), Z = xe(F + J, ie + m);
    return [[Ie, je, Le], [Ie, Le, Z]];
  }), g = (O) => {
    const I = O.map((k) => ({ min: [0, 1, 2].map((_) => Math.min(k[0][_], k[1][_], k[2][_])), max: [0, 1, 2].map((_) => Math.max(k[0][_], k[1][_], k[2][_])) }));
    return { faces: O, boxes: I, min: [0, 1, 2].map((k) => Math.min(...I.map((_) => _.min[k]))), max: [0, 1, 2].map((k) => Math.max(...I.map((_) => _.max[k]))) };
  };
  let x = 0;
  function w(O, I) {
    const k = e.map((F, D) => u[D].includes(O));
    let _ = 0;
    e.forEach((F, D) => {
      if (!k[D])
        return;
      const B = l(D, I, O, 0), X = l(D, I, O, 1);
      for (const j of F.triangles)
        for (const V of j) {
          const J = [V[0], V[1], 0];
          _ = Math.max(_, Wt(bt(In(X, J), In(B, J))));
        }
    });
    const N = Math.max(4, Math.min(48, Math.ceil(_ * 1.6 / Math.max(n, 1e-3))));
    for (let F = 1; F <= N; F++) {
      const D = F / N;
      x++;
      const B = e.map((X, j) => za(X.triangles, n, c[j], l(j, I, O, D)));
      for (let X = 0; X < e.length; X++)
        if (k[X]) {
          for (let j = 0; j < e.length; j++)
            if (!k[j] && !h(X, j) && La(B[X], B[j]))
              return j;
        }
    }
    return -1;
  }
  function v(O) {
    const I = /* @__PURE__ */ new Set(), k = [];
    for (const _ of O) {
      const N = b[_];
      if (N) {
        const F = e.map((X, j) => za(X.triangles, n, c[j], l(j, I, _, 1))), D = l(t[_].from, I, _, 1), B = g(N.map((X) => X.map((j) => In(D, j))));
        for (let X = 0; X < e.length; X++)
          if (X !== t[_].from && X !== t[_].to && La(B, F[X])) {
            k.push({ bend: _, region: X });
            break;
          }
      }
      I.add(_);
    }
    return k;
  }
  const M = t.map((O, I) => I).filter((O) => r[O]), A = [], T = /* @__PURE__ */ new Set();
  let y = !0;
  for (const O of M) {
    const I = w(O, T);
    if (I >= 0) {
      A.push({ bend: O, region: I }), y = !1;
      break;
    }
    T.add(O);
  }
  if (y) {
    const O = v(M);
    return { steps: M, blocked: A, ...O.length ? { toolingBlocked: O } : {} };
  }
  const S = [], E = /* @__PURE__ */ new Set(), P = () => {
    if (S.length === M.length)
      return !0;
    for (const O of M)
      if (!(E.has(O) || x > o) && !(w(O, E) >= 0)) {
        if (E.add(O), S.push(O), P())
          return !0;
        E.delete(O), S.pop();
      }
    return !1;
  };
  if (P()) {
    const O = v(S);
    return { steps: [...S], blocked: A, ...O.length ? { toolingBlocked: O } : {} };
  }
  const C = new Set(M), R = [];
  for (const O of M) {
    C.delete(O);
    const I = w(O, C);
    I >= 0 && R.push({ bend: O, region: I }), C.add(O);
  }
  return { blocked: R.length ? R : A };
}
const W = (e, t) => e[0] * t[0] + e[1] * t[1] + e[2] * t[2], ae = (e, t, n = 1) => [e[0] + t[0] * n, e[1] + t[1] * n, e[2] + t[2] * n], re = (e, t) => ae(e, t, -1), Be = (e, t) => [e[0] * t, e[1] * t, e[2] * t], ht = (e, t) => [e[1] * t[2] - e[2] * t[1], e[2] * t[0] - e[0] * t[2], e[0] * t[1] - e[1] * t[0]], Ct = (e) => Math.hypot(e[0], e[1], e[2]), et = (e) => Be(e, 1 / (Ct(e) || 1)), At = Math.PI / 180, we = (e) => {
  throw new L("invalid-input", e);
}, wt = /* @__PURE__ */ new WeakMap(), up = (e) => wt.get(e);
function yn(e, t) {
  const n = e && wt.get(e);
  return n && e !== t && wt.set(t, n), t;
}
function Ba(e, t, n, o, s = 1) {
  const r = wt.get(e);
  if (!r)
    return t;
  const i = (c) => [c[0] * s, c[1] * s], a = (c) => ({ origin: o(c.origin), u: n(c.u), v: n(c.v), n: n(c.n) });
  return wt.set(t, {
    ...r,
    thickness: r.thickness * s,
    regions: r.regions.map((c) => ({ ...c, frame: a(c.frame), flat: { ...c.flat, o: i(c.flat.o) } })),
    bends: r.bends.map((c) => ({ ...c, radius: c.radius * s, allowance: c.allowance * s, axis: o(c.axis), along: n(c.along), start: n(c.start), out: n(c.out), strip: { ...c.strip, o: i(c.strip.o), from: c.strip.from * s, to: c.strip.to * s } }))
  }), t;
}
function hp(e, t) {
  const n = wt.get(e)?.bends.find((o) => o.feature === t);
  return n && { radius: n.radius, kFactor: n.kFactor, kSource: n.din ? "din6935" : "feature", allowance: n.allowance, ...n.position ? { bendPosition: n.position, cutBack: n.cutBack ?? 0 } : {} };
}
const ts = (e, t, n) => [e.o[0] + t * e.u[0] + n * e.v[0], e.o[1] + t * e.u[1] + n * e.v[1]], yo = (e, t, n) => [t * e.u[0] + n * e.v[0], t * e.u[1] + n * e.v[1]], wo = (e, t) => {
  const n = re(t, e.origin);
  return [W(n, e.u), W(n, e.v)];
}, Kr = (e, t, n) => ae(ae(e.origin, e.u, t), e.v, n), On = (e) => wt.get(e) ?? we($("This body is not sheet metal. Make a sheet of a flat plate first (sheetmetal plate).")), Bt = (e, t, n) => Math.abs(e - t) <= 1e-6 * Math.max(1, n);
function dp(e, t, n) {
  const o = () => we($("A sheet is a flat plate of one thickness: extrude a closed sketch, and round or bevel its edges after bending."));
  if (e.solidCount(t) !== 1)
    return we($("A sheet is one piece; this body has several."));
  const { faces: s } = e.topology(t), r = s.filter((g) => g.surface === "plane").sort((g, x) => x.area - g.area)[0];
  if (!r)
    return o();
  const i = s.filter((g) => g.surface === "plane" && W(g.normal, r.normal) < -1 + 1e-9 && Bt(g.area, r.area, r.area)).sort((g, x) => W(re(r.point, x.point), r.normal) - W(re(r.point, g.point), r.normal))[0], a = i ? W(re(r.point, i.point), r.normal) : 0;
  if (!i || !(a > 0) || !Bt(e.volume(t), a * r.area, a * r.area))
    return o();
  const c = [0, 1, 2].reduce((g, x) => Math.abs(r.normal[x]) > Math.abs(r.normal[g]) + 1e-9 ? x : g, 0), f = r.normal[c] > 0 ? r : i, u = f === r ? i : r, l = et(f.normal);
  if (!f.name || !u.name)
    return o();
  const h = c === 0 ? [0, 1, 0] : [1, 0, 0], d = et(ae(h, l, -W(h, l))), p = c === 2 ? [0, 1, 0] : [0, 0, 1], m = et(ae(ae(p, l, -W(p, l)), d, -W(p, d))), b = e.nameFaces(t, s.map(() => null));
  return wt.set(b, { thickness: a, radius: n.size, kFactor: n.kFactor ?? Ac, regions: [{ feature: "", a: f.name, b: u.name, frame: { origin: Be(l, W(l, f.point)), u: d, v: m, n: l }, flat: { o: [0, 0], u: [1, 0], v: [0, 1] } }], bends: [] }), b;
}
function ki(e, t, n, o) {
  const s = n.radius ?? t.radius, r = n.kFactor ?? t.kFactor, { thickness: i } = t;
  s >= Ir || we($`The inside radius of a bend must be at least ${Ir} mm.`);
  const a = r === "din6935" ? (e.sheetMetal.bendAllowance(90, { radius: s, thickness: i, kFactor: "din6935" }) / (90 * At) - s) / i : r;
  return { angle: o, radius: s, kFactor: a, din: r === "din6935", allowance: o * At * (s + a * i) };
}
const Ae = (e) => String(Number(e.toFixed(3)));
function Ni(e, t) {
  const n = e instanceof Error ? e.message : String(e);
  if (/not cut free/i.test(n))
    return we($`Beside this bend the sheet stands still, so it would tear. Cut a slot at both ends of the bend first, from the edge to at least ${Ae(t / 2)} mm past the bend line, or bend along a whole side.`);
  if (/does not cross the sheet/i.test(n))
    return we($("The bend line does not cross the sheet."));
  if (/does not cut the sheet in two/i.test(n))
    return we($`The bend does not divide the sheet in two. Keep the line at least ${Ae(t / 2)} mm away from edges along it, and let it cross the whole sheet.`);
  if (/holds more than the sheet/i.test(n))
    return we($("Another bend or flange stands where this bend would be. Move the bend line."));
  throw e;
}
const Pi = (e, t, n) => {
  const o = e.bbox(t), s = e.bbox(n);
  if ([0, 1, 2].some((i) => o.max[i] <= s.min[i] || s.max[i] <= o.min[i]))
    return 0;
  const r = e.intersect(t, n);
  return Math.abs(e.volume(r));
};
function an(e, t, { u: n, v: o }, s) {
  const r = ht(n, o), i = [[n[0], o[0], r[0]], [n[1], o[1], r[1]], [n[2], o[2], r[2]]], a = i[0][0] + i[1][1] + i[2][2], c = Math.max(-1, Math.min(1, (a - 1) / 2)), f = [i[2][1] - i[1][2], i[0][2] - i[2][0], i[1][0] - i[0][1]], u = Ct(f) / 2;
  let l = t;
  if (u > 1e-12)
    l = e.rotate(l, et(f), Math.atan2(u, c) / At);
  else if (c < 0) {
    const h = [0, 1, 2].reduce((p, m) => i[m][m] > i[p][p] ? m : p, 0), d = [0, 1, 2].map((p) => (i[p][h] + (h === p ? 1 : 0)) / 2);
    l = e.rotate(l, et(d), 180);
  }
  return e.translate(l, [s[0], s[1], s[2]]);
}
function pp(e, t, n) {
  const o = Cn(e, t, { tolerance: 0.02, angleDeg: 10, faces: !0 });
  if (!o?.faceOf)
    return !1;
  const s = [[], []];
  for (let i = 0; i < o.faceOf.length; i++) {
    const a = n(o.faceOf[i]);
    if (a === void 0)
      continue;
    const c = [0, 1, 2].map((f) => {
      const u = 3 * o.indices[3 * i + f];
      return [o.positions[u], o.positions[u + 1], o.positions[u + 2]];
    });
    s[a].push({ p: c, min: [0, 1, 2].map((f) => Math.min(c[0][f], c[1][f], c[2][f])), max: [0, 1, 2].map((f) => Math.max(c[0][f], c[1][f], c[2][f])) });
  }
  const r = (i, a) => {
    const [c, f, u] = a.p, l = ht(re(f, c), re(u, c)), h = Ct(l);
    if (h < 1e-12)
      return !1;
    const d = i.p.map((p) => W(re(p, c), l) / h);
    return [0, 1, 2].some((p) => {
      const m = (p + 1) % 3, b = d[p], g = d[m];
      if (!(b > 1e-5 && g < -1e-5 || b < -1e-5 && g > 1e-5))
        return !1;
      const x = ae(i.p[p], re(i.p[m], i.p[p]), b / (b - g));
      return [[c, f], [f, u], [u, c]].every(([w, v]) => W(ht(re(v, w), re(x, w)), l) >= 0);
    });
  };
  return s[0].some((i) => s[1].some((a) => [0, 1, 2].every((c) => i.min[c] < a.max[c] && a.min[c] < i.max[c]) && (r(i, a) || r(a, i))));
}
const Ml = (e, t, n) => e.name === t.name && e.surface === t.surface && Bt(e.area, t.area, e.area) && (e.surface !== "plane" ? Bt(e.radius ?? 0, t.radius ?? 0, n) : W(e.normal, t.normal) > 1 - 1e-9 && Math.abs(W(re(e.point, t.point), e.normal)) < 1e-6 * Math.max(1, n)), xo = (e) => e.edges.reduce((t, n) => n.points.reduce((o, s) => Math.max(o, Math.abs(s[0]), Math.abs(s[1]), Math.abs(s[2])), t), 1);
function tr(e, t, n, o, s) {
  const r = n.faces.filter((i, a) => !Xn(s[a] ?? i.name)).sort((i, a) => i.point[0] - a.point[0] || i.point[1] - a.point[1] || i.point[2] - a.point[2]);
  return r.forEach((i, a) => {
    s[i.index] = zt(o, `w${a}.${r.length}`);
  }), e.nameFaces(t, s);
}
function Ua(e, t, n) {
  const o = t.edges[n], s = o.faces.map((f) => t.faces[f].name), r = e.regions.findIndex((f) => s.includes(f.a) || s.includes(f.b)), i = e.regions[r], a = i && o.faces.find((f) => [i.a, i.b].includes(t.faces[f].name)), c = o.faces.find((f) => f !== a);
  return !i || a === void 0 || c === void 0 || o.curve !== "line" || Math.abs(W(t.faces[c].normal, t.faces[a].normal)) > 1e-6 || t.faces[c].surface !== "plane" ? we($("A flange stands on a straight edge between a flat side of the sheet and its rim. Choose such an edge.")) : { p: o.points[0], q: o.points.at(-1), region: r, top: t.faces[a].name === i.a };
}
function Yn(e, t, n, o = [0, 0, 0]) {
  const s = et(re(n.q, n.p)), r = ae(n.p, o), i = n.top ? t.regions[n.region].a : t.regions[n.region].b, a = (c) => Ct(ht(re(c, r), s)) < 1e-5 * Math.max(1, Ct(r));
  return e.edges.flatMap((c) => c.curve === "line" && c.faces.some((f) => e.faces[f].name === i && e.faces[f].surface === "plane") && a(c.points[0]) && a(c.points.at(-1)) ? [{ index: c.index, p: c.points[0], q: c.points.at(-1) }] : []);
}
function mp(e, t) {
  const n = [], o = [], s = (i) => o[i] === i ? i : o[i] = s(o[i]), r = (i) => {
    const a = n.findIndex((c) => Ct(re(c, i)) < 1e-6 * Math.max(1, Ct(i)));
    return a >= 0 ? a : (n.push(i), o.push(n.length - 1), n.length - 1);
  };
  for (const i of e.edges)
    i.faces.includes(t) && (o[s(r(i.points[0]))] = s(r(i.points.at(-1))));
  return new Set(o.map((i, a) => s(a))).size;
}
function vl(e, t, n, o, s, r, i) {
  const a = On(n), c = e.topology(n), f = 4 * xo(c), u = et(re(s.q, s.p)), l = ht(r, u), h = (k) => W(re(k, s.p), r), d = Be(ae(s.p, s.q), 0.5), p = s.top ? a.regions[s.region].a : a.regions[s.region].b, m = (k, _) => an(e, e.translate(e.extrude(e.profile.polygon([[[k[0], k[1]], [_[0], k[1]], [_[0], _[1]], [k[0], _[1]]]]), _[2] - k[2]), [0, 0, k[2]]), { u: r, v: u, origin: ae(s.p, [0, 0, 0]) }, s.p), b = e.components(e.intersect(n, m([-i, -f, -f], [1, f, f]))), g = b.find((k) => Yn(e.topology(k), a, s).some((_) => W(re(_.p, d), u) * W(re(_.q, d), u) <= 0));
  if (!g)
    throw new L("kernel-failure", $("The sheet could not be cut back for this bend. The model was not changed."));
  const x = e.topology(g), w = x.edges.flatMap((k) => k.points), v = new Set(x.faces.map((k) => k.name)), M = () => we($`The outside size can only stay if the sheet is cut back by ${Ae(i)} mm for this bend, and there is not that much sheet here. Bend it at the edge (position edge), or use a smaller radius or angle.`);
  for (const k of a.bends)
    if ((v.has(k.inner) || v.has(k.outer)) && Math.abs(W(k.along, r)) < 1 - 1e-7)
      return Math.abs(W(k.along, r)) < 1e-7 ? we($`The outside size can only stay if the sheet is cut back by ${Ae(i)} mm, and the bend of ${t.nodes[k.feature]?.name ?? k.feature} lies there. Bend it at the edge (position edge), or use a smaller radius or angle.`) : we($`This flange meets ${t.nodes[k.feature]?.name ?? k.feature} at a corner that is not square. There the outside size cannot be kept yet. At corners under 90° both can bend at the edge (position edge); at wider ones flanges side by side are not possible yet.`);
  if (w.some((k) => h(k) > 1e-5))
    return we($`Beside this bend the sheet stands still, so it would tear. Cut a slot at both ends of the bend first, from the edge to at least ${Ae(i)} mm past where the bend starts, or bend along a whole side.`);
  const A = (k) => {
    const _ = k.map((N) => N.name?.split("/").pop().split(":")[0]).map((N) => N && t.nodes[N]).find((N) => N && N.kind === "exact-feature");
    return we($`${_ ? _.name : $("A hole")} lies where this flange bends, because the outside size stays and the sheet is cut back by ${Ae(i)} mm. Move it, or bend at the edge (position edge).`);
  }, T = x.faces.filter((k) => yp(t, k.name) === "cutout"), y = b.length === 1 ? m([-i, Math.min(...w.map((k) => W(re(k, s.p), u))) - 1, Math.min(...w.map((k) => W(re(k, s.p), l))) - 1], [1, Math.max(...w.map((k) => W(re(k, s.p), u))) + 1, Math.max(...w.map((k) => W(re(k, s.p), l))) + 1]) : g;
  if (Yn(x, a, s).length > 1 || x.faces.some((k) => k.name === p && k.surface === "plane" && mp(x, k.index) > 1))
    return A(T);
  let S;
  try {
    S = e.subtract(n, y);
  } catch {
    return M();
  }
  if (!(e.volume(S) > 1e-6) || e.solidCount(S) !== 1)
    return M();
  const E = e.topology(S), P = Yn(E, a, s, Be(r, -i));
  if (!P.length)
    return M();
  if (P.length > 1)
    return A(T);
  const C = (k, _) => new Set(k.edges.filter((N) => N.faces.includes(_)).flatMap((N) => N.faces).filter((N) => N !== _).map((N) => k.faces[N].name)), R = (k, _) => k.faces.filter((N) => N.surface === "plane" && W(N.normal, r) > 1 - 1e-7 && Math.abs(h(N.point) - _) < 1e-5), O = R(c, 0).map((k) => ({ name: k.name, next: C(c, k.index) })), I = E.faces.map(() => null);
  for (const k of R(E, -i)) {
    const _ = C(E, k.index);
    let N = null, F = 0;
    for (const D of O) {
      const B = [...D.next].filter((X) => X && _.has(X)).length;
      B > F && (F = B, N = D.name);
    }
    N && (I[k.index] = N);
  }
  return yn(n, tr(e, S, E, o, I));
}
function gp(e, t) {
  const n = Tl(e, e.nodes[t]?.source ?? ""), o = n.map((c) => e.nodes[c]);
  let s = -1;
  o.forEach((c, f) => {
    c?.kind === "exact-feature" && bp(c.operation) && (s = f);
  });
  const r = (c) => c?.kind === "exact-feature" && (c.operation === "fillet" || c.operation === "chamfer") || c?.kind === "boolean" && c.operation === "subtract", i = s < 0 ? [] : o.slice(s + 1), a = [...i].reverse().find((c) => c && !r(c)) ?? i[0];
  a && we($`${a.name} broke the sheet: after it the body is no longer one sheet of one thickness. Cut sheet metal with Cut-out (sheetmetal cut), straight through a flat part of the sheet, then ${e.nodes[t]?.name ?? t} can follow.`);
}
const bp = (e) => e === "sheet" || e === "flange" || e === "bend" || e === "cutout", yp = (e, t) => {
  const n = t ? e.nodes[t.split("/").pop().split(":")[0]] : void 0;
  return n?.kind === "exact-feature" ? n.operation : void 0;
};
function wp(e, t, n, o, s, r, i) {
  const a = On(n), { thickness: c } = a, f = s.angle, u = ki(e, a, s, f), { radius: l, allowance: h } = u, d = a.regions[r.region], p = (l + c) * Math.tan(f * At / 2), m = s.size;
  if (m <= p + 1e-6 && we($`This flange must be longer than ${Ae(p)} mm: that much of its length is the bend itself (radius ${Ae(l)}, thickness ${Ae(c)}, ${Ae(f)}°).`), s.inset)
    return El(e, t, n, o, s, r, i, { steps: [{ arc: f, r: l }, { line: m - p }], reach: s.bendPosition === "inward" ? p : 0, kind: "flange", inset: s.inset, ...s.relief ? { relief: s.relief } : {}, setback: p });
  const b = () => we($("An earlier flange of this feature took an edge away. Give the edges to separate flange features.")), g = e.topology(n), [x, ...w] = Yn(g, a, r).filter((he) => [he.p, he.q].every((at) => W(re(at, r.p), re(at, r.q)) < 1e-6));
  if (!x || w.length)
    return b();
  const v = et(g.edges[x.index].faces.map((he) => g.faces[he]).find((he) => he.name !== d.a && he.name !== d.b).normal), M = s.bendPosition === "inward", A = M ? vl(e, t, n, o, { ...r, p: x.p, q: x.q }, v, p) : n, T = M ? e.topology(A) : g, y = M ? Yn(T, a, { ...r, p: x.p, q: x.q }, Be(v, -p))[0] : x;
  if (!y)
    return b();
  const S = y.index;
  let [E, P] = [y.p, y.q];
  const C = et(re(P, E)), R = W(C, d.frame.u), O = W(C, d.frame.v);
  (Math.abs(R) > 1e-9 ? R < 0 : O < 0) && ([E, P] = [P, E]);
  const I = et(re(P, E)), k = Ct(re(P, E)), _ = r.top ? d.frame.n : Be(d.frame.n, -1), N = W(re(E, d.frame.origin), I), F = Math.cos(f * At), D = Math.sin(f * At), B = ae(Be(v, F), _, D), X = ae(Be(_, F), v, -D), j = ae(E, _, l), V = ae(j, X, -(r.top ? l : l + c)), J = { origin: ae(V, B, -p), u: I, v: B, n: r.top ? X : Be(X, -1) }, ne = { ...J, origin: ae(J.origin, I, -N) }, Q = Math.min(1e-3, c / 100), be = e.translate(e.extrude(e.profile.polygon([[[Q, p + Q], [k - Q, p + Q], [k - Q, m - Q], [Q, m - Q]]]), c - 2 * Q), [0, 0, Q]), fe = W(ht(J.u, J.v), J.n) > 0 ? Be(J.n, -c) : [0, 0, 0];
  m - p > 2 * Q && k > 2 * Q && Pi(e, an(e, be, J, ae(J.origin, fe)), A) > 1e-6 && we($("This flange would run into another part of the sheet. Make it shorter or bend it less."));
  let z;
  try {
    z = e.sheetMetal.flange(A, [S], m, { radius: l, angle: f, kFactor: u.kFactor });
  } catch (he) {
    return /holds more than the sheet/i.test(he instanceof Error ? he.message : "") ? we($("Another bend or flange reaches beside this edge. At a corner wider than 90° leave a gap between the two flanges: an inset of at least 0.05 mm at that end (--inset).")) : Ni(he, h);
  }
  const G = e.volume(z) - e.volume(A), te = k * c * (m - p + f * At * (l + c / 2));
  if (Math.abs(G - te) > 1e-5 * te)
    throw new L("kernel-failure", $`The exact kernel built a flange of ${Ae(G)} mm³ instead of ${Ae(te)} mm³. The model was not changed.`);
  const q = e.topology(z), ie = xo(q), xe = zt(o, `fbi${i}`), Ie = zt(o, `fbo${i}`), je = q.faces.map((he) => {
    if (T.faces.some((se) => Ml(se, he, ie)))
      return null;
    const at = (se) => zt(o, se + i), pt = (se, _e) => he.surface === "plane" && W(he.normal, se) > 1 - 1e-7 && Math.abs(W(re(he.point, _e), se)) < 1e-5 * ie;
    if (he.surface === "cylinder")
      return Bt(he.radius ?? 0, l, ie) ? xe : Bt(he.radius ?? 0, l + c, ie) ? Ie : null;
    const st = ae(j, X, -l);
    if (pt(X, st))
      return at("fi");
    if (pt(Be(X, -1), ae(j, X, -(l + c))))
      return at("fo");
    if (pt(B, ae(ne.origin, B, m)))
      return at("fe");
    const Ye = pt(Be(I, -1), E) ? "s" : pt(I, P) ? "z" : void 0, H = q.edges.filter((se) => se.faces.includes(he.index)).flatMap((se) => se.faces).map((se) => q.faces[se]).filter((se) => se.surface === "cylinder");
    return Ye ? at([l, l + c].every((se) => H.some((_e) => Bt(_e.radius ?? 0, se, ie))) ? `fb${Ye}` : `f${Ye}`) : null;
  }), Le = tr(e, z, q, o, je), Z = d.flat, ee = wo(d.frame, E), pe = ts(Z, ee[0], ee[1]), le = yo(Z, W(I, d.frame.u), W(I, d.frame.v)), $e = yo(Z, W(v, d.frame.u), W(v, d.frame.v)), De = h - p, ce = zt(o, `fi${i}`), We = zt(o, `fo${i}`);
  return wt.set(Le, {
    ...a,
    regions: [...a.regions, { feature: o, a: r.top ? ce : We, b: r.top ? We : ce, frame: ne, flat: { o: [pe[0] + $e[0] * De - le[0] * N, pe[1] + $e[1] * De - le[1] * N], u: le, v: $e } }],
    bends: [...a.bends, { feature: o, inner: xe, outer: Ie, ...u, position: s.bendPosition, cutBack: s.bendPosition === "inward" ? p : 0, axis: j, along: I, start: Be(_, -1), out: v, from: r.region, to: a.regions.length, strip: { o: pe, u: le, v: $e, from: 0, to: k }, up: r.top }]
  }), Le;
}
const Wr = (e, t) => [e[0] * Math.cos(t) - e[1] * Math.sin(t), e[0] * Math.sin(t) + e[1] * Math.cos(t)];
function _i(e, t) {
  let n = [0, 0], o = [1, 0];
  const s = [];
  for (const r of e) {
    const i = [-o[1], o[0]];
    if ("line" in r) {
      s.push({ start: n, d: o, left: i, line: r.line }), n = [n[0] + o[0] * r.line, n[1] + o[1] * r.line];
      continue;
    }
    const a = r.arc > 0, c = a ? r.r : r.r + t, f = a ? [n[0] + i[0] * c, n[1] + i[1] * c] : [n[0] - i[0] * c, n[1] - i[1] * c], u = r.arc * At;
    s.push({ start: n, d: o, left: i, arc: { center: f, sweep: u, r: r.r, ref: c } });
    const l = Wr([n[0] - f[0], n[1] - f[1]], u);
    n = [f[0] + l[0], f[1] + l[1]], o = Wr(o, u);
  }
  return { pieces: s, end: n, d: o };
}
function Ci(e, { pieces: t }, n) {
  const o = [], s = [];
  let r = [0, -n];
  const i = [r];
  for (const c of t) {
    if (c.line !== void 0) {
      const p = [c.start[0] + c.d[0] * c.line, c.start[1] + c.d[1] * c.line];
      o.push({ kind: "line", to: [p[0], p[1]] }), r = [r[0] + c.d[0] * c.line, r[1] + c.d[1] * c.line], i.push(r), s.push({ kind: "line", to: [0, 0] });
      continue;
    }
    const { center: f, sweep: u, ref: l } = c.arc, h = (p, m) => {
      const b = Wr([p[0] - f[0], p[1] - f[1]], u * m);
      return [f[0] + b[0], f[1] + b[1]];
    };
    o.push({ kind: "arc", via: h(c.start, 0.5), to: h(c.start, 1) });
    const d = r;
    r = h(d, 1), i.push(r), s.push({ kind: "arc", via: h(d, 0.5), to: [0, 0] });
  }
  const a = [...o, { kind: "line", to: [i.at(-1)[0], i.at(-1)[1]] }];
  for (let c = s.length - 1; c >= 0; c--) {
    const f = i[c], u = s[c];
    a.push(u.kind === "arc" ? { kind: "arc", via: u.via, to: [f[0], f[1]] } : { kind: "line", to: [f[0], f[1]] });
  }
  return a.push({ kind: "line", to: [0, 0] }), e.profile.path([0, 0], a);
}
function xp(e, t) {
  const { hem: n, size: o, gap: s = 0, angle: r = 180 } = e;
  if (n === "single" || n === "double") {
    const d = s / 2, p = d + t, m = n === "single" ? o - p : o - 2 * p;
    return m > 1e-6 || we(n === "single" ? $`This hem must be longer than ${Ae(p)} mm: that much of its length is the fold (gap ${Ae(s)}, thickness ${Ae(t)}).` : $`This double hem must be longer than ${Ae(2 * p)} mm: that much of its length are its two folds (gap ${Ae(s)}, thickness ${Ae(t)}).`), { steps: n === "single" ? [{ arc: 180, r: d }, { line: m }] : [{ arc: 180, r: d }, { line: m }, { arc: -180, r: d }, { line: m + p }], reach: p };
  }
  const i = o, a = i + t;
  if (n === "rolled")
    return { steps: [{ arc: r, r: i }], reach: a };
  const c = r * At, f = i - i * Math.cos(c), u = i - (i + t) * Math.cos(c), l = Math.min(f, u), h = (l - s) / -Math.sin(c);
  return s < 1e-3 && we($("A teardrop hem needs a gap between its end and the sheet, at least 0.001 mm: touching, it would not be one solid.")), h > 1e-6 || we($`At ${Ae(r)}° the end of this teardrop hem is closer than ${Ae(s)} mm to the sheet already. Turn it less or make the gap smaller.`), { steps: [{ arc: r, r: i }, { line: h }], reach: a };
}
function Mp(e, t, n, o, s, r, i) {
  const { steps: a, reach: c } = xp(s, On(n).thickness);
  return El(e, t, n, o, s, r, i, { steps: a, reach: c, kind: "hem" });
}
function vp(e, t, n, o, s) {
  s.kind === "round" && we($("A corner relief is rectangular or tear: a round one would have to be wrapped onto the bends, and the exact kernel cannot cut that so that the part still lays flat."));
  const r = On(n), { thickness: i } = r, a = r.bends.filter((d) => d.feature === o), c = s.kind === "tear" ? $l / 2 : s.size < 0 ? i : s.size;
  let f = n, u = 0;
  const l = /* @__PURE__ */ new Set(), h = Math.min(0.01, i / 50);
  for (const d of a)
    for (const p of r.bends) {
      if (d === p || d.from !== p.from)
        continue;
      const m = [r.bends.indexOf(d), r.bends.indexOf(p)].sort().join();
      if (l.has(m) || (l.add(m), Math.abs(W(d.along, p.along)) > 1 - 1e-6))
        continue;
      const { frame: b } = r.regions[d.from], g = (V) => ae(V.axis, V.start, V.radius), x = wo(b, g(d)), w = wo(b, g(p)), v = [W(d.along, b.u), W(d.along, b.v)], M = [W(p.along, b.u), W(p.along, b.v)], A = v[0] * M[1] - v[1] * M[0];
      if (Math.abs(A) < 1e-9)
        continue;
      const T = ((w[0] - x[0]) * M[1] - (w[1] - x[1]) * M[0]) / A, y = [x[0] + v[0] * T, x[1] + v[1] * T], S = (V) => W(re(Kr(b, y[0], y[1]), V.axis), V.along), E = (V) => Math.min(Math.abs(S(V) - V.strip.from), Math.abs(S(V) - V.strip.to)) <= c + 2 * (Math.max(d.radius, p.radius) + i) + 1e-6;
      if (!E(d) || !E(p))
        continue;
      const P = [], C = (V) => {
        const J = [W(V.out, b.u), W(V.out, b.v)];
        return [-J[0], -J[1]];
      }, R = C(p), O = C(d), I = [v[0] * (W(R, v) >= 0 ? 1 : -1), v[1] * (W(R, v) >= 0 ? 1 : -1)], k = [M[0] * (W(O, M) >= 0 ? 1 : -1), M[1] * (W(O, M) >= 0 ? 1 : -1)], _ = y, N = c, F = [_, [_[0] + I[0] * N, _[1] + I[1] * N], [_[0] + (I[0] + k[0]) * N, _[1] + (I[1] + k[1]) * N], [_[0] + k[0] * N, _[1] + k[1] * N]], D = W(ht(b.u, b.v), b.n) > 0, B = i + 2 * h;
      P.push(an(e, e.translate(e.extrude(e.profile.polygon([F.map((V) => [V[0], V[1]])]), B), [0, 0, D ? -i - h : -h]), b, b.origin));
      for (const [V, J] of [[d, I], [p, k]]) {
        const ne = V.angle, Q = Be(V.start, -1), be = V.out, fe = ht(be, Q), z = S(V), G = Math.sign(J[0] * W(V.along, b.u) + J[1] * W(V.along, b.v)) || 1, te = z, q = z + G * c, ie = Math.min(0.5, ne / 10), xe = e.extrude(Ci(e, _i([{ arc: ne + ie, r: V.radius - h }], i + 2 * h), i + 2 * h), c), Ie = ae(ae(V.axis, V.start, V.radius - h), V.along, W(fe, V.along) > 0 ? Math.min(te, q) : Math.max(te, q));
        P.push(e.rotate(an(e, xe, { u: be, v: Q }, Ie), [V.along[0], V.along[1], V.along[2]], -ie * (W(ht(V.start, V.out), V.along) > 0 ? 1 : -1), [V.axis[0], V.axis[1], V.axis[2]]));
      }
      const X = e.volume(f), j = e.subtract(f, ...P);
      e.solidCount(j) !== 1 && we($("This corner relief would cut the sheet apart. Make it smaller.")), X - e.volume(j) > 1e-9 && (f = yn(n, j), u++);
    }
  return u || we($("There is no corner here where this flange meets another: a corner relief needs two bends whose lines meet at their ends.")), f;
}
const $l = 0.1;
function El(e, t, n, o, s, r, i, a) {
  const c = On(n), { thickness: f } = c, u = c.regions[r.region], { steps: l, reach: h, kind: d } = a, p = d === "hem", m = () => we(p ? $("An earlier hem of this feature took an edge away. Give the edges to separate hem features.") : $("An earlier flange of this feature took an edge away. Give the edges to separate flange features.")), b = e.topology(n), [g, ...x] = Yn(b, c, r).filter((Z) => [Z.p, Z.q].every((ee) => W(re(ee, r.p), re(ee, r.q)) < 1e-6));
  if (!g || x.length)
    return m();
  const w = et(b.edges[g.index].faces.map((Z) => b.faces[Z]).find((Z) => Z.name !== u.a && Z.name !== u.b).normal);
  let v, M, A;
  const T = (Z, ee) => {
    const pe = et(re(ee, Z)), le = W(pe, u.frame.u), $e = W(pe, u.frame.v);
    return (Math.abs(le) > 1e-9 ? le < 0 : $e < 0) ? [ee, Z] : [Z, ee];
  }, [y, S] = a.inset ?? [0, 0];
  if (a.inset) {
    [M, A] = T(g.p, g.q);
    const Z = Ct(re(A, M));
    if (Z - y - S > 1e-3 || we($`This edge is ${Ae(Z)} mm long: there is nothing left of it between the two insets.`), v = n, h > 0) {
      const ee = a.relief ?? { kind: "rectangular", width: -1, depth: -1 }, pe = ee.kind === "tear" ? $l : ee.width < 0 ? f : ee.width, le = ee.kind === "tear" ? 0 : ee.depth < 0 ? f : ee.depth, $e = y > 1e-9 ? y - pe : -1, De = Z - S + (S > 1e-9 ? pe : 1), ce = [e.profile.polygon([[[-h, $e], [1, $e], [1, De], [-h, De]]])];
      for (const [pt, st, Ye] of [[y, y - pe, y], [S, Z - S, Z - S + pe]])
        pt <= 1e-9 || le <= 0 || (ee.kind === "round" && le > pe / 2 ? ce.push(e.profile.polygon([[[-(h + le - pe / 2), st], [-h, st], [-h, Ye], [-(h + le - pe / 2), Ye]]]), e.profile.translate(e.profile.circle(pe / 2), [-(h + le - pe / 2), (st + Ye) / 2])) : ce.push(e.profile.polygon([[[-(h + le), st], [-h, st], [-h, Ye], [-(h + le), Ye]]])));
      const We = 4 * xo(b), he = an(e, e.translate(e.extrude(e.profile.union(ce[0], ...ce.slice(1)), 2 * We), [0, 0, -We]), { u: w, v: et(re(A, M)) }, M), at = e.subtract(n, he);
      e.solidCount(at) !== 1 && we($("The notch for this flange and its reliefs would cut the sheet apart. Make the reliefs smaller, or the insets larger.")), v = yn(n, at);
    }
    M = ae(M, w, -h), A = ae(A, w, -h);
  } else {
    v = h > 0 ? vl(e, t, n, o, { ...r, p: g.p, q: g.q }, w, h) : n;
    const Z = h > 0 ? Yn(e.topology(v), c, { ...r, p: g.p, q: g.q }, Be(w, -h))[0] : g;
    if (!Z)
      return m();
    [M, A] = T(Z.p, Z.q);
  }
  const E = e.topology(v), P = et(re(A, M)), C = Ct(re(A, M)), R = C - y - S, O = r.top ? u.frame.n : Be(u.frame.n, -1), I = W(re(M, u.frame.origin), P), k = _i(l, f), _ = (Z, ee, pe = 0) => ae(ae(ae(M, w, Z), O, ee), P, pe), N = (Z) => ae(Be(w, Z[0]), O, Z[1]);
  let F;
  try {
    F = e.extrude(Ci(e, k, f), R);
  } catch {
    return we(p ? $("This hem turns so far that it runs into itself. Turn it less, or make it larger.") : $("This flange could not be built. Make it longer, or bend it less."));
  }
  const D = ht(w, O);
  F = an(e, F, { u: w, v: O }, W(D, P) > 0 ? ae(M, P, y) : ae(A, P, -S)), Pi(e, F, v) > 1e-6 && we(p ? $("This hem would run into another part of the sheet. Make it smaller, or turn it less.") : $("This flange would run into another part of the sheet. Make it shorter or bend it less."));
  const B = e.union(v, F), X = k.pieces.reduce((Z, ee) => Z + (ee.line ?? Math.abs(ee.arc.sweep) * (ee.arc.r + f / 2)), 0), j = e.volume(B) - e.volume(v), V = R * f * X;
  if (e.solidCount(B) !== 1 || Math.abs(j - V) > 1e-5 * V)
    throw new L("kernel-failure", p ? $`The exact kernel built a hem of ${Ae(j)} mm³ instead of ${Ae(V)} mm³. The model was not changed.` : $`The exact kernel built a flange of ${Ae(j)} mm³ instead of ${Ae(V)} mm³. The model was not changed.`);
  const J = e.topology(B), ne = xo(J), Q = (Z) => zt(o, `${Z}${i}`), be = (Z, ee) => p ? zt(o, `h${Z}${i}.${ee}`) : zt(o, `${Z === "r" ? "fi" : Z === "o" ? "fo" : Z === "bi" ? "fbi" : "fbo"}${i}`), fe = yo(u.flat, W(w, u.frame.u), W(w, u.frame.v)), z = yo(u.flat, W(P, u.frame.u), W(P, u.frame.v)), G = wo(u.frame, M), te = ts(u.flat, G[0], G[1]), q = [], ie = [];
  let xe = 0, Ie = r.region;
  const je = J.faces.map((Z) => {
    if (E.faces.some((le) => Ml(le, Z, ne)))
      return null;
    for (const [le, $e] of k.pieces.entries()) {
      if ($e.arc && Z.surface === "cylinder" && Z.axis && Math.abs(W(et(Z.axis.direction), P)) > 1 - 1e-9 && Ct(ht(re(Z.axis.origin, _(...$e.arc.center)), P)) < 1e-5 * ne) {
        if (Bt(Z.radius ?? 0, $e.arc.r, ne))
          return be("bi", le);
        if (Bt(Z.radius ?? 0, $e.arc.r + f, ne))
          return be("bo", le);
      }
      if ($e.line !== void 0 && Z.surface === "plane") {
        const De = N($e.left), ce = _(...$e.start), We = W(re(Z.point, ce), N($e.d));
        if (We < -1e-6 * ne || We > $e.line + 1e-6 * ne)
          continue;
        if (W(Z.normal, De) > 1 - 1e-7 && Math.abs(W(re(Z.point, ce), De)) < 1e-5 * ne)
          return be("r", le);
        if (W(Z.normal, De) < -1 + 1e-7 && Math.abs(W(re(Z.point, ae(ce, De, -f)), De)) < 1e-5 * ne)
          return be("o", le);
      }
    }
    const ee = k.d, pe = _(...k.end);
    return Z.surface === "plane" && W(Z.normal, N(ee)) > 1 - 1e-7 && Math.abs(W(re(Z.point, pe), N(ee))) < 1e-5 * ne ? Q(p ? "he" : "fe") : null;
  }), Le = tr(e, B, J, o, je);
  for (const [Z, ee] of k.pieces.entries()) {
    if (ee.line !== void 0) {
      const Ye = !p && !q.length ? a.setback ?? 0 : 0, H = N(ee.left), se = _(...ee.start), _e = r.top ? se : ae(se, H, -f), vn = N(ee.d), Io = r.top ? H : Be(H, -1), ns = [te[0] + fe[0] * (xe - Ye) - z[0] * I, te[1] + fe[1] * (xe - Ye) - z[1] * I];
      q.push({ feature: o, a: r.top ? be("r", Z) : be("o", Z), b: r.top ? be("o", Z) : be("r", Z), frame: { origin: ae(ae(_e, P, -I), vn, -Ye), u: P, v: vn, n: Io }, flat: { o: ns, u: z, v: fe } }), Ie = c.regions.length + q.length - 1, xe += ee.line;
      continue;
    }
    const { center: pe, sweep: le, r: $e } = ee.arc, De = ki(e, c, { ...s, radius: $e }, Math.abs(le) / At), ce = _(...pe), We = _(...ee.start), he = le > 0, at = be("bi", Z), pt = be("bo", Z), st = k.pieces[Z + 1]?.line !== void 0 ? c.regions.length + q.length : Ie;
    ie.push({ feature: o, inner: at, outer: pt, ...De, ...p ? {} : { position: s.bendPosition, cutBack: h }, axis: ce, along: P, start: et(re(We, ce)), out: N(ee.d), from: Ie, to: st, strip: { o: [te[0] + fe[0] * xe, te[1] + fe[1] * xe], u: z, v: fe, from: y, to: C - S }, up: he === r.top }), xe += De.allowance;
  }
  return wt.set(Le, { ...c, regions: [...c.regions, ...q], bends: [...c.bends, ...ie] }), Le;
}
const $p = (e, t, n) => {
  const o = Math.atan2(W(e, n), W(e, t));
  return o < -1e-9 ? o + 2 * Math.PI : o;
};
function Ep(e, t, { from: n, along: o, normal: s, out: r, allowance: i, radius: a, thickness: c }) {
  const f = ae(n, r, -i / 2), u = 4 * xo(e.topology(t)), l = s, h = (P, C) => an(e, e.translate(e.extrude(e.profile.polygon([[[P, -u], [C, -u], [C, u], [P, u]]]), 2 * u), [0, 0, -u]), { u: r, v: o }, f), d = e.intersect(t, h(-u, 0)), p = e.intersect(t, h(0, i)), m = e.intersect(t, h(i, u)), b = e.topology(p).edges.flatMap((P) => P.points).map((P) => W(re(P, f), o)), g = Math.min(...b), x = Math.max(...b), w = x - g;
  if (!(e.volume(d) > 1e-9) || !(e.volume(m) > 1e-9) || !(e.volume(p) > 1e-9))
    return Ni(new Error("does not cut the sheet in two"), i);
  (e.solidCount(p) !== 1 || Math.abs(e.volume(p) - w * i * c) > 1e-6 * w * i * c) && we($("A fold of 180° needs the sheet whole across the bend: no hole or notch may reach into it. Move the line, or fold it less."));
  const v = _i([{ arc: 180, r: a }], c);
  let M = an(e, e.extrude(Ci(e, v, c), w), { u: r, v: l }, f);
  const A = ht(r, l), T = W(A, o) > 0;
  M = e.translate(M, Be(o, T ? g : x));
  const y = ae(f, l, a), S = e.rotate(e.translate(m, Be(r, -i)), [o[0], o[1], o[2]], 180, [y[0], y[1], y[2]]);
  Pi(e, S, d) > 1e-6 && we($("Folded like this the sheet would run into itself. Bend it less, or move the line."));
  const E = e.union(d, M, S);
  if (e.solidCount(E) !== 1 || !e.isValid(E))
    throw new L("kernel-failure", $("The fold of 180° could not be built as one valid solid. The model was not changed."));
  return E;
}
function Sp(e, t, n, o, s) {
  const r = On(t), { thickness: i } = r, a = o.size, c = ki(e, r, o, a), { radius: f, allowance: u } = c, l = r.regions[s.region], { frame: h } = l, [d, p, m, b] = o.line, g = s.top ? h.n : Be(h.n, -1), x = s.top ? 0 : -i, w = (H) => ae(H, h.n, x), v = w(Kr(h, d, p)), M = w(Kr(h, m, b)), A = et(re(M, v)), T = ht(A, g), y = o.moves === "left" ? Be(T, -1) : T, S = e.topology(t), E = ae(v, y, -u);
  let P;
  if (a >= 180 - 1e-9)
    P = Ep(e, t, { from: v, along: A, normal: g, out: y, allowance: u, radius: f, thickness: i });
  else
    try {
      P = e.sheetMetal.fold(t, [v, M], a, { radius: f, kFactor: c.kFactor, fixed: E });
    } catch (H) {
      return Ni(H, u);
    }
  const C = ae(v, y, -u / 2), R = ae(C, g, f), O = Math.cos(a * At), I = Math.sin(a * At), k = (H) => {
    const se = W(H, y), _e = W(H, g);
    return ae(ae(ae(H, y, se * (O - 1) - _e * I), g, _e * (O - 1) + se * I), A, 0);
  }, _ = (H) => ae(R, k(re(ae(H, y, -u), R))), N = e.volume(t), F = a * At * i * i * Math.abs(0.5 - c.kFactor), D = e.topology(P), B = xo(D), X = S.edges.filter((H) => H.faces.some((se) => S.faces[se].name === l.a)).flatMap((H) => H.points.map((se) => W(re(se, v), A))), j = Math.min(...X), V = Math.max(...X);
  if (Math.abs(e.volume(P) - N) > 3 * F * (V - j) + 1e-5 * N)
    throw new L("kernel-failure", $`The exact kernel folded ${Ae(N)} mm³ into ${Ae(e.volume(P))} mm³. The model was not changed.`);
  const J = (H, se) => H.surface === "cylinder" && Bt(H.radius ?? 0, se, B) && !!H.axis && Math.abs(W(et(H.axis.direction), A)) > 1 - 1e-9 && Ct(ht(re(H.axis.origin, R), A)) < 1e-5 * B, ne = D.faces.map((H) => J(H, f) ? "inner" : J(H, f + i) ? "outer" : "rest"), Q = D.faces.map(() => /* @__PURE__ */ new Set());
  for (const H of D.edges)
    for (const se of H.faces)
      for (const _e of H.faces)
        se !== _e && Q[se].add(_e);
  const be = new Set(D.faces.flatMap((H, se) => ne[se] !== "rest" || [...Q[se]].some((_e) => ne[_e] === "inner") && [...Q[se]].some((_e) => ne[_e] === "outer") ? [se] : [])), fe = /* @__PURE__ */ new Set(), z = [], G = k(g), te = _(ae(v, y, u / 2));
  for (D.faces.forEach((H, se) => {
    if (!(ne[se] !== "rest" || H.surface !== "plane" || ![...Q[se]].some((_e) => ne[_e] !== "rest")))
      for (const [_e, vn] of [[G, 0], [Be(G, -1), -i]])
        W(H.normal, _e) > 1 - 1e-7 && Math.abs(W(re(H.point, ae(te, G, vn)), _e)) < 1e-5 * B && W(re(H.point, te), k(y)) > -1e-6 * B && z.push(se);
  }); z.length; ) {
    const H = z.pop();
    fe.has(H) || be.has(H) || (fe.add(H), z.push(...Q[H]));
  }
  pp(e, P, (H) => fe.has(H) ? 1 : be.has(H) ? void 0 : 0) && we($("Folded like this the sheet would run into itself. Bend it less, or move the line."));
  const q = new Set(D.faces.flatMap((H, se) => !fe.has(se) && !be.has(se) && H.name ? [H.name] : [])), ie = (H) => zt(n, H), xe = s.top ? l.a : l.b, Ie = s.top ? l.b : l.a, je = new Set(D.faces.flatMap((H, se) => fe.has(se) && H.name ? [H.name] : [])), Le = ie("fbi0"), Z = ie("fbo0"), ee = (H, se) => {
    const _e = Ar(n, H, [se]);
    return _e.length <= vc && Xn(_e) ? _e : "";
  }, pe = D.faces.map((H, se) => ne[se] === "inner" ? Le : ne[se] === "outer" ? Z : fe.has(se) ? H.name === xe ? ie("fi0") : H.name === Ie ? ie("fo0") : H.name && q.has(H.name) ? ee("along", H.name) : null : be.has(se) && H.name && (q.has(H.name) || je.has(H.name)) ? ee("between", H.name) : null), le = tr(e, P, D, n, pe), $e = (H) => ({ origin: _(H.origin), u: k(H.u), v: k(H.v), n: k(H.n) }), De = r.regions.map((H, se) => se !== s.region && je.has(H.a) ? { ...H, frame: $e(H.frame) } : H), ce = De.length, We = r.bends.map((H) => je.has(H.inner) ? { ...H, axis: _(H.axis), along: k(H.along), start: k(H.start), out: k(H.out), from: H.from === s.region ? ce : H.from, to: H.to === s.region ? ce : H.to } : H), he = wo(h, C), at = yo(l.flat, W(A, h.u), W(A, h.v)), pt = yo(l.flat, W(y, h.u), W(y, h.v)), st = ie("fi0"), Ye = ie("fo0");
  return wt.set(le, {
    ...r,
    regions: [...De, { feature: n, a: s.top ? st : Ye, b: s.top ? Ye : st, frame: $e(h), flat: l.flat }],
    bends: [...We, { feature: n, inner: Le, outer: Z, ...c, axis: R, along: A, start: Be(g, -1), out: y, from: s.region, to: ce, strip: { o: ts(l.flat, he[0], he[1]), u: at, v: pt, from: j, to: V }, up: s.top }]
  }), le;
}
function Sl(e, t) {
  const n = t.reduce((s, [r, i], a) => {
    const [c, f] = t[(a + 1) % t.length];
    return s + r * f - c * i;
  }, 0) < 0 ? -1 : 1;
  let o = [...e];
  for (let s = 0; s < t.length && o.length; s++) {
    const [r, i] = t[s], [a, c] = t[(s + 1) % t.length], f = ([l, h]) => n * ((a - r) * (h - i) - (c - i) * (l - r)), u = [];
    o.forEach((l, h) => {
      const d = o[(h + 1) % o.length], p = f(l), m = f(d);
      if (p >= 0 && u.push(l), p > 0 && m < 0 || p < 0 && m > 0) {
        const b = p / (p - m);
        u.push([l[0] + b * (d[0] - l[0]), l[1] + b * (d[1] - l[1])]);
      }
    }), o = u;
  }
  return Math.abs(o.reduce((s, [r, i], a) => {
    const [c, f] = o[(a + 1) % o.length];
    return s + r * f - c * i;
  }, 0)) / 2;
}
function Tp(e) {
  const { size: t, height: n, loops: o } = e;
  if (!o)
    return n !== void 0 ? { kind: "rectangle", width: t, depth: n } : { kind: "circle", radius: t / 2, segments: 64 };
  const s = o.map((i, a) => i.kind === "circle" ? { kind: "circle", id: `l${a}`, center: [i.center[0] * t, i.center[1] * t], radius: i.radius * t, segments: 64 } : { kind: "outline", id: `l${a}`, points: i.points.map(([c, f]) => [c * t, f * t]), ...i.bulges ? { bulges: i.bulges } : {} });
  if (s.length > 1)
    return { kind: "region", loops: s };
  const [r] = s;
  return r.kind === "circle" ? { kind: "circle", center: r.center, radius: r.radius, segments: 64 } : { kind: "outline", points: r.points, ...r.bulges ? { bulges: r.bulges } : {} };
}
function Ap(e, t, n, o, s, r, i) {
  const a = On(n), { thickness: c } = a, f = a.regions[r.region], [u, l] = s.at, h = { version: 1, id: "cut", name: "", plane: "XY", profile: Tp(s) }, d = Math.min(0.05, Ir / 4), p = e.profile.translate(s.angle ? e.profile.rotate(i(h), s.angle) : i(h), [u, l]), m = e.extrude(i(h), c + 2 * d);
  let b = Wo(e, m, Us(h, (E) => Number(E)), `${o}:g`);
  s.angle && (b = e.rotate(b, [0, 0, 1], s.angle));
  const { frame: g } = f, x = W(ht(g.u, g.v), g.n) > 0, w = an(e, e.translate(b, [u, l, 0]), g, ae(g.origin, g.n, x ? -c - d : d)), v = e.tessellate(e.extrude(p, 1), { tolerance: 0.01, angleDeg: 5 }), M = [];
  for (let E = 0; E < v.indices.length; E += 3) {
    const P = [0, 1, 2].map((C) => {
      const R = 3 * v.indices[E + C];
      return [v.positions[R], v.positions[R + 1], v.positions[R + 2]];
    });
    P.every((C) => Math.abs(C[2]) < 1e-9) && M.push(P.map((C) => ts(f.flat, C[0], C[1])));
  }
  for (const E of a.bends) {
    if (E.from !== r.region && E.to !== r.region)
      continue;
    const { o: P, u: C, v: R, from: O, to: I } = E.strip, k = (N, F) => [P[0] + N * C[0] + F * R[0], P[1] + N * C[1] + F * R[1]], _ = [k(O, 0), k(I, 0), k(I, E.allowance), k(O, E.allowance)];
    M.reduce((N, F) => N + Sl(F, _), 0) > 1e-6 && we($`This cut-out reaches into the bend of ${t.nodes[E.feature]?.name ?? E.feature}. Move it, or cut it into the flat sheet before that bend (a cut-out may run across the line of a later bend).`);
  }
  const A = e.volume(n), T = e.subtract(n, w), y = A - e.volume(T), S = e.profile.area(p) * c;
  if (y > 1e-6 || we($("This cut-out misses the sheet.")), y > S * (1 + 1e-5) + 1e-6)
    throw new L("kernel-failure", $`The exact kernel cut ${Ae(y)} mm³ out of the sheet instead of at most ${Ae(S)} mm³. The model was not changed.`);
  return e.solidCount(T) !== 1 && we($("This cut-out would cut the sheet into pieces.")), yn(n, T);
}
function Ip(e, t, n, o, s, r) {
  if (s.operation === "sheet") {
    const c = dp(e, n, s), f = wt.get(c);
    return wt.set(c, { ...f, regions: f.regions.map((u) => ({ ...u, feature: o })) }), c;
  }
  wt.has(n) || gp(t, o);
  const i = On(n);
  if (s.operation === "flange") {
    const c = e.topology(n), u = r.edges().map((l) => Ua(i, c, l)).reduce((l, h, d) => wp(e, t, l, o, s, h, d), n);
    return s.cornerRelief ? vp(e, t, u, o, s.cornerRelief) : u;
  }
  if (s.operation === "hem") {
    const c = e.topology(n);
    return r.edges().map((u) => Ua(i, c, u)).reduce((u, l, h) => Mp(e, t, u, o, s, l, h), n);
  }
  const a = () => {
    if (!s.on)
      return { region: 0, top: !0 };
    const { faces: c } = e.topology(n), f = new Set(r.faces([s.on]).map((l) => c[l].name)), u = i.regions.findIndex((l) => f.has(l.a) || f.has(l.b));
    return u < 0 ? we($("Choose a flat side of the sheet, not its rim or a bend.")) : { region: u, top: f.has(i.regions[u].a) };
  };
  return s.operation === "bend" ? Sp(e, n, o, s, a()) : Ap(e, t, n, o, s, a(), r.profile);
}
function kp(e, t, n) {
  const o = Cn(e, t, { tolerance: 0.02, angleDeg: 5, faces: !0 }), { faces: s } = e.topology(t);
  if (!o?.faceOf)
    return [];
  const r = /* @__PURE__ */ new Map();
  o.faceOf.forEach((a, c) => {
    const f = [0, 1, 2].map((l) => {
      const h = 3 * o.indices[3 * c + l];
      return [o.positions[h], o.positions[h + 1], o.positions[h + 2]];
    }), u = r.get(a);
    u ? u.push(f) : r.set(a, [f]);
  });
  const i = (a, c, f, u) => {
    const l = s.filter((p) => p.name === c && p.surface === f).flatMap((p) => r.get(p.index) ?? []), h = l.map((p) => p.map(u)), d = h.flat();
    return { feature: a, triangles: h, bent: l, box: d.reduce((p, [m, b]) => [Math.min(p[0], m), Math.min(p[1], b), Math.max(p[2], m), Math.max(p[3], b)], [1 / 0, 1 / 0, -1 / 0, -1 / 0]) };
  };
  return [
    ...n.regions.map((a) => i(a.feature, a.a, "plane", (c) => {
      const [f, u] = wo(a.frame, c);
      return ts(a.flat, f, u);
    })),
    ...n.bends.map((a) => i(a.feature, a.inner, "cylinder", (c) => {
      const f = re(c, a.axis), u = Math.min(1, $p(f, a.start, a.out) / (a.angle * At)) * a.allowance, l = W(f, a.along), { o: h, u: d, v: p } = a.strip;
      return [h[0] + l * d[0] + u * p[0], h[1] + l * d[1] + u * p[1]];
    }))
  ];
}
function Np(e, t) {
  const n = /* @__PURE__ */ new Map();
  return t.forEach((o, s) => t.slice(s + 1).forEach((r) => {
    if (o.box[0] >= r.box[2] || r.box[0] >= o.box[2] || o.box[1] >= r.box[3] || r.box[1] >= o.box[3])
      return;
    let i = 0;
    const a = /* @__PURE__ */ new Set();
    if (o.triangles.forEach((u, l) => r.triangles.forEach((h, d) => {
      const p = Sl(u, h);
      p > 1e-6 && (i += p, a.add(o.bent[l]), a.add(r.bent[d]));
    })), i < 0.01)
      return;
    const c = [o.feature, r.feature].sort().join("|"), f = n.get(c);
    if (f) {
      f.area += i;
      for (const u of a)
        f.marks.add(u);
    } else
      n.set(c, { a: o.feature, b: r.feature, area: i, marks: a });
  })), [...n.values()].map(({ a: o, b: s, area: r, marks: i }) => ({ features: [o, s], names: [e.nodes[o]?.name ?? o, e.nodes[s]?.name ?? s], area: r, marks: [...i].flatMap((a) => a.flatMap((c) => [c[0], c[1], c[2]])) }));
}
function Pp(e, t, n, o, s) {
  const r = wt.get(o), i = e.topology(o), a = t.nodes[n].name, c = r ? { regions: r.regions.map(({ feature: M, a: A, b: T, frame: y }) => ({ feature: M, a: A, b: T, ...y })), defaults: { radius: r.radius, kFactor: r.kFactor } } : {};
  if (s.partsOnly)
    return { id: n, name: a, thickness: r?.thickness ?? 0, size: [0, 0], area: 0, outline: [], bends: [], overlaps: [], ...c };
  const f = r ? kp(e, o, r) : [], u = r ? Np(t, f) : [], l = r && i.faces.filter((M) => M.name === r.regions[0].b && M.surface === "plane").sort((M, A) => A.area - M.area)[0], h = e.sheetMetal.flatPattern(o, { ...l ? { fixedFace: l.index } : {}, ...r ? {} : { kFactor: s.kFactor ?? Ac } }), d = e.sheetMetal.bends(o);
  if (r && !u.length) {
    const M = (y) => {
      const S = /* @__PURE__ */ new Map();
      for (const E of y)
        E.name && E.surface === "plane" && S.set(E.name, (S.get(E.name) ?? 0) + E.area);
      return S;
    }, A = M(i.faces), T = M(e.topology(h.solid).faces);
    for (const y of r.regions)
      for (const S of [y.a, y.b]) {
        const E = A.get(S);
        if (E !== void 0 && !Bt(E, T.get(S) ?? 0, E))
          throw new L("kernel-failure", $`The flat pattern is not complete: ${t.nodes[y.feature]?.name ?? y.feature} has ${Ae(E)} mm² on the bent part and ${Ae(T.get(S) ?? 0)} mm² in the flat.`);
      }
  }
  const p = [], m = h.bends.map((M, A) => {
    const T = d.length === h.bends.length ? d[A]?.axis : void 0, y = T && r?.bends.find((S) => Bt(S.radius, M.radius, 1) && Math.abs(W(et(T.direction), S.along)) > 1 - 1e-7 && Ct(ht(re(T.origin, S.axis), S.along)) < 1e-4);
    return p.push(y || void 0), {
      ...y ? { feature: y.feature, name: t.nodes[y.feature]?.name ?? y.feature } : {},
      angle: M.angle,
      radius: M.radius,
      kFactor: M.kFactor,
      kSource: y ? y.din ? "din6935" : "feature" : s.kFactor === "din6935" ? "din6935" : "assumed",
      allowance: M.allowance,
      length: M.length,
      direction: M.direction,
      line: [[M.line[0][0], M.line[0][1]], [M.line[1][0], M.line[1][1]]],
      ...y ? { marks: i.edges.filter((S) => S.faces.some((E) => i.faces[E].name === y.inner || i.faces[E].name === y.outer)).map((S) => S.points.flat()) } : {}
    };
  }), b = e.topology(h.solid), g = b.faces.map((M) => M.surface === "plane" && M.normal[2] < -1 + 1e-9), x = b.edges.filter((M) => M.faces.filter((A) => g[A]).length === 1).map((M) => M.points.flatMap((A) => [A[0], A[1]]));
  let w;
  if (s.order && r && r.bends.length && r.bends.every((M) => p.includes(M))) {
    const M = fp(r.regions.map((y, S) => ({ frame: y.frame, flat: y.flat, triangles: f[S]?.triangles ?? [] })), r.bends, r.thickness), A = (y) => p.indexOf(r.bends[y]), T = (y) => t.nodes[r.regions[y].feature]?.name ?? r.regions[y].feature;
    w = { ...M.steps ? { steps: M.steps.map(A) } : {}, blocked: M.blocked.map(({ bend: y, region: S }) => ({ bend: A(y), by: T(S) })) };
  }
  let v;
  if (s.dxf && !u.length) {
    const M = s.kerfMm && s.kerfMm > 0 ? s.kerfMm : 0;
    if (M > 0) {
      const A = e.profile.offset(h.outline, M / 2, !1);
      try {
        v = e.sheetMetal.flatPatternDxf({ ...h, outline: A }, { bendLines: !!s.bendLines });
      } finally {
        A.dispose();
      }
    } else
      v = e.sheetMetal.flatPatternDxf(h, { bendLines: !!s.bendLines });
  }
  return { id: n, name: a, thickness: h.thickness, size: [h.size[0], h.size[1]], area: e.profile.area(h.outline), outline: x, bends: m, overlaps: u, ...c, ...w ? { order: w } : {}, ...v !== void 0 ? { dxf: v } : {} };
}
function Tl(e, t) {
  const n = [];
  for (let o = t; o && e.nodes[o] && !n.includes(o); ) {
    n.unshift(o);
    const s = e.nodes[o];
    o = s.source ?? s.inputs?.[0];
  }
  return n;
}
function Al(e, t, n, o = {}) {
  const s = t.nodes[n];
  if (s?.kind !== "exact-feature")
    throw new L("invalid-input", $`${n} is not an exact feature`);
  const r = Qt(e, t, n, { local: !0, limits: o.limits, breps: o.breps });
  if (!e.isValid(r))
    throw new L("kernel-failure", $`${s.name}: the exact result is not a valid closed solid.`);
  const i = bn(e, r, s.name), a = hp(r, n), c = s.sketchId ? e.solidCount(r) : 1;
  return { display: { sourceKey: Vo(t, n), ...i }, volume: e.volume(r), ...a ? { bend: a } : {}, ...c > 1 ? { pieces: c } : {} };
}
class Mo extends L {
  constructor(n, o, s, r = $("It was not used, and nothing was changed.")) {
    const i = s ?? $("Change the order in which its parts are joined, or export STL.");
    super("kernel-failure", `${o} ${r} ${i}`);
    Ve(this, "bodyName");
    Ve(this, "finding");
    Ve(this, "wayOut");
    this.bodyName = n, this.finding = o, this.name = "CrossCheckError", this.wayOut = i;
  }
}
const nr = /* @__PURE__ */ new WeakMap();
function Il(e, t, n) {
  nr.set(e, { mesh: t, ...n ? { observe: n } : {}, volumes: /* @__PURE__ */ new WeakMap(), moved: /* @__PURE__ */ new WeakMap(), seen: /* @__PURE__ */ new Map() });
}
const _p = 64;
function Cp(e, t) {
  const n = {}, o = (s) => {
    n[s] || (n[s] = e.nodes[s], kc(e.nodes[s]).forEach(o));
  };
  return o(t), Af({ ...e, roots: [t], nodes: n, assembly: void 0 });
}
const Op = (e) => nr.has(e), Ga = (e) => {
  const t = Math.abs(e) * 100;
  return t >= 10 ? t.toFixed(0) : t >= 1 ? t.toFixed(1) : t.toPrecision(2);
}, Ss = (e, t) => Math.max(...[0, 1, 2].flatMap((n) => [Math.abs(e.min[n] - t.min[n]), Math.abs(e.max[n] - t.max[n])])), qo = (e) => Math.max(...[0, 1, 2].flatMap((t) => [Math.abs(e.min[t]), Math.abs(e.max[t])]));
function kl(e, t) {
  const n = e.bbox(t), o = [...n.min], s = [...n.max], { positions: r } = e.tessellate(t, { tolerance: Math.max(...o.map((i, a) => s[a] - i)) * 2e-4, angleDeg: 5 });
  for (let i = 0; i < r.length; i++)
    o[i % 3] = Math.min(o[i % 3], r[i]), s[i % 3] = Math.max(s[i % 3], r[i]);
  return { min: o, max: s };
}
const Fp = /* @__PURE__ */ new Set(["plane", "cylinder", "cone", "sphere", "torus"]), Rp = (e, t) => e.topology(t).faces.every((n) => Fp.has(n.surface)) ? e.bbox(t) : kl(e, t);
function Nl(e, t, n, o = "", s = "", r) {
  const i = e.volume(t);
  let a = e.bbox(t);
  const c = e.solidCount(t), f = Math.max(qo(a), qo(n.bounds)), u = n.area * f * 12e-8 + 1e-7 * n.volume, l = n.faceting.volume + u, h = 4 * n.faceting.sag + f * 1e-6 + 1e-4;
  let d = Ss(a, n.bounds);
  if (d > h && (a = kl(e, t), d = Ss(a, n.bounds)), d > h && r) {
    const x = r(), w = Ss(a, x.bounds);
    x.faceting.sag <= n.faceting.sag / 4 && w <= 0.4 * d && (d = Math.min(w, h));
  }
  const p = i - n.volume, { most: m, least: b } = n.solids, g = Math.abs(p) <= l ? d <= h ? c < b || c > m ? "solids" : void 0 : "box" : p < 0 ? "smaller" : "larger";
  return { id: o, name: s, volume: i, meshVolume: n.volume, volumeLimit: l, boxShift: d, boxLimit: h, solids: c, meshSolids: n.solids, ...g ? { fault: g } : {} };
}
function Dp(e) {
  const { name: t, fault: n } = e, o = e.volume / e.meshVolume - 1;
  throw new Mo(t, n === "smaller" ? $`The exact result of “${t}” is ${Ga(o)} % smaller than the model.` : n === "larger" ? $`The exact result of “${t}” is ${Ga(o)} % larger than the model.` : n === "box" ? $`The exact result of “${t}” reaches ${e.boxShift.toPrecision(2)} mm further or less far than the model.` : $`The exact result of “${t}” has ${e.solids} separate solids, the model has ${e.meshSolids.most}.`);
}
function zp(e, t, n, o, s) {
  const { positions: r, indices: i } = o, a = Zo(o), c = Ic(r, i), f = Math.min(1.5 * c.sag, s), u = [1 / 0, 1 / 0, 1 / 0], l = u.map((m) => -m);
  for (let m = 0; m < r.length; m++)
    u[m % 3] = Math.min(u[m % 3], r[m]), l[m % 3] = Math.max(l[m % 3], r[m]);
  const h = qo(n), d = f * c.area + h * h * h * 1e-9 + 1e-6 * Math.abs(a), p = Ss(n, { min: u, max: l });
  if (!(Math.abs(t - a) <= d && p <= 4 * s + 1e-6 * h))
    throw new L("kernel-failure", $`${e}: the kernel gives it ${t.toPrecision(6)} mm³, but its surface encloses ${a.toPrecision(6)} mm³, so the body in this file is damaged or was read wrongly. It was not imported. Import it as a mesh (STL, 3MF) instead.`);
}
function Lp(e, t, n, o) {
  const s = e.bbox(n), r = Math.max(...[0, 1, 2].map((u) => s.max[u] - s.min[u])), i = e.tessellate(n, { tolerance: r * 2e-5, angleDeg: 2 }), a = Zo(i), c = Ic(i.positions, i.indices), f = 1.5 * Math.min(c.sag, r * 2e-5) * c.area + qo(s) ** 3 * 1e-9 + 1e-6 * o;
  if (Math.abs(o - a) > f)
    throw new Mo(t, $`The exact volume of “${t}” (${o.toPrecision(7)} mm³) does not fit its own surface, which encloses ${a.toPrecision(7)} mm³.`, $("This happens at rounded corners that are not square. Its shape is right: STEP export works, and the mesh measures are closer."), $("No exact measure is given."));
}
function Bp(e) {
  const t = nr.get(e);
  if (!t)
    return;
  const n = /* @__PURE__ */ new Map();
  return {
    body(o, s, r) {
      const i = o.nodes[s];
      if (i.kind === "exact-feature")
        return;
      const a = Cp(o, s);
      let c = t.seen.get(a);
      c || (c = t.mesh.witness(o, s, new Map([...n].map(([u, l]) => [u, l()])), e.volume(r)), t.seen.set(a, c), t.seen.size > _p && t.seen.delete(t.seen.keys().next().value));
      const f = Nl(e, r, c, s, i.name, () => t.mesh.witness(o, s, new Map([...n].map(([u, l]) => [u, l()])), e.volume(r) * 1e-3));
      t.observe?.(f), f.fault && Dp(f);
    },
    feature(o, s, r, i, a, c) {
      Gp(e, s.name, r, i, a);
      let f;
      n.set(s.id, () => f || (f = { ...(s.kind === "exact-feature" && s.display?.sourceKey === Vo(o, s.id) ? s.display : void 0) ?? c(), sag: Up }));
    }
  };
}
const Up = 0.01;
function Gp(e, t, n, o, s) {
  if (n.sheet || n.sketchId || n.surface)
    return;
  const r = e.volume(o), i = e.volume(s), a = e.bbox(o), c = e.bbox(s), f = Math.max(qo(a), 1), u = e.topology(o), l = u.faces.reduce((v, M) => v + M.area, 0), h = u.edges.reduce((v, M) => v + M.length, 0), d = (v) => {
    throw new Mo(t, v, $("Try another size, or choose fewer edges or faces."));
  }, p = Math.max(...[0, 1, 2].flatMap((v) => [a.min[v] - c.min[v], c.max[v] - a.max[v]])), m = n.size, b = 1e-6 * (r + l * f * 0.01) + 1e-6, g = (v, M, A) => {
    i >= v - b && i <= M + b || d($`The exact result of “${t}” has ${i.toPrecision(6)} mm³. From ${r.toPrecision(6)} mm³ this step can make ${Math.max(0, v).toPrecision(6)} to ${M.toPrecision(6)} mm³.`), p > A + 1e-4 + 1e-6 * f && d($`The exact result of “${t}” reaches ${p.toPrecision(2)} mm further than this step can.`), e.solidCount(s) !== e.solidCount(o) && n.operation !== "shell" && d($`The exact result of “${t}” has ${e.solidCount(s)} separate solids, before it there were ${e.solidCount(o)}.`);
  };
  if (n.operation === "fillet" || n.operation === "chamfer") {
    const v = n.operation === "chamfer" ? n.distance2 ?? (n.angle !== void 0 ? m * Math.tan(n.angle * Math.PI / 180) : m) : m, M = 2.5 * m * Math.max(m, v) * h;
    return g(r - M, r + M, 0);
  }
  if (n.operation === "shell") {
    const v = l * m, M = m * m * h * 2 + 8 * m ** 3;
    return n.direction === "outward" ? g(0, v + M, m) : g(0, Math.min(r, v + M), 0);
  }
  const x = Math.hypot(...[0, 1, 2].map((v) => a.max[v] - a.min[v])), w = x * Math.tan(Math.abs(m) * Math.PI / 180);
  g(r - l * w, r + l * w, w);
}
function Oi(e) {
  const t = nr.get(e);
  if (!t)
    return e;
  const n = (c) => {
    let f = t.volumes.get(c);
    if (f === void 0) {
      const u = t.moved.get(c);
      f = u ? n(u) : e.volume(c), t.volumes.set(c, f);
    }
    return f;
  }, o = (c) => {
    throw new L("kernel-failure", c);
  }, s = (c, ...f) => {
    const u = e.union(c, ...f);
    if (!f.length)
      return u;
    const l = [c, ...f], h = l.map(n), d = h.reduce((g, x) => g + x, 0), p = Math.max(...h), m = n(u), b = 1e-6 * d;
    return m < p - b && o($`The exact kernel joined ${l.length} parts into a body of ${m.toPrecision(6)} mm³, less than the largest of them (${p.toPrecision(6)} mm³). Change the order in which they are joined, or export STL.`), m > d + b && o($`The exact kernel joined ${l.length} parts into a body of ${m.toPrecision(6)} mm³, more than all of them together (${d.toPrecision(6)} mm³). Change the order in which they are joined, or export STL.`), u;
  }, r = (c, ...f) => {
    const u = e.subtract(c, ...f);
    if (!f.length)
      return u;
    const l = n(c), h = n(u), d = f.reduce((m, b) => m + n(b), 0), p = 1e-6 * l + 1e-6 * Math.min(d, l);
    return (h > l + p || h < l - d - p) && o($`The exact kernel cut a body of ${l.toPrecision(6)} mm³ down to ${h.toPrecision(6)} mm³ with tools of ${d.toPrecision(6)} mm³, which cannot be. Change the order of the cuts, or export STL.`), u;
  }, i = (c, ...f) => {
    const u = e.intersect(c, ...f), l = Math.min(...[c, ...f].map(n)), h = n(u);
    return h > l * (1 + 1e-6) && o($`The exact kernel found a common part of ${h.toPrecision(6)} mm³ for bodies of which one has only ${l.toPrecision(6)} mm³. Export STL instead.`), u;
  }, a = /* @__PURE__ */ new Set(["translate", "rotate", "mirror"]);
  return new Proxy(e, { get: (c, f) => {
    if (f === "union")
      return s;
    if (f === "subtract")
      return r;
    if (f === "intersect")
      return i;
    const u = Reflect.get(c, f, c);
    return a.has(f) ? (l, ...h) => {
      const d = u.call(c, l, ...h);
      return d !== l && t.moved.set(d, l), d;
    } : typeof u == "function" ? u.bind(c) : u;
  } });
}
const ja = 1e-7, Va = 1e-6, jp = (e) => e && e.length === 3 && e.every((t) => Number.isFinite(t)) ? "#" + e.map((t) => Math.round(Math.min(1, Math.max(0, t)) * 255).toString(16).padStart(2, "0")).join("") : null, Xa = (e, t) => Math.abs(e - t) / Math.max(Math.abs(t), 1e-12), Yr = (e) => [e[0], e[1], e[2]], Vp = (e) => e?.replace(/[\u0000-\u001f\u007f]/g, " ").replace(/\s+/g, " ").trim().slice(0, 120) || "";
function Fi(e) {
  if (!(e instanceof L))
    return e;
  const t = e.message;
  let n, o;
  return /^This is not a STEP file/.test(t) ? o = $("This is not a STEP file: it does not start with ISO-10303-21.") : /^The STEP file is incomplete/.test(t) ? o = $("The STEP file is incomplete: it does not end with END-ISO-10303-21; (was it cut short?).") : /^STEP input must not be empty/.test(t) ? o = $("The STEP file is empty.") : /^The STEP file holds no solid/.test(t) ? o = $("The STEP file holds no solid (no B-rep body).") : (n = /^The STEP file is malformed: ([\s\S]*)$/.exec(t)) ? o = $`The STEP file is malformed: ${n[1]}` : (n = /^The STEP file cannot be read exactly: ([\s\S]*)$/.exec(t)) ? o = $`The STEP file cannot be read exactly, so nothing was imported: ${n[1]}` : (n = /^The STEP file's (.*) is an open surface \(a sheet\), not a closed solid\.$/.exec(t)) ? o = $`The STEP file's ${n[1]} is an open surface (a sheet), not a closed solid, so nothing was imported.` : (n = /^The STEP file's (.*) is not a valid closed solid, even after repair\.$/.exec(t)) ? o = $`The STEP file's ${n[1]} is not a valid closed solid, even after repair, so nothing was imported.` : (n = /^The STEP file holds (\d+) bodies; at most (\d+) can be imported\.$/.exec(t)) && (o = $`The STEP file holds ${n[1]} bodies; at most ${n[2]} can be imported at once.`), o ? new L(e.code, o, { cause: e }) : e;
}
function Pl(e, t, n, o) {
  if (!(t instanceof Uint8Array) || !t.byteLength)
    throw new L("invalid-input", $("The STEP file is empty."));
  if (t.byteLength > _s)
    throw new L("unsupported", $`The STEP file is larger than ${_s / 1048576} MiB.`);
  let s;
  o?.({ phase: "read", done: 0, total: 1 });
  try {
    s = e.importStepBodies(t, { maxBodies: Jo });
  } catch (c) {
    throw Fi(c);
  }
  const r = n.replace(/\.(step|stp)$/i, "") || "STEP body", i = s.bodies.length, a = s.bodies.map(({ solid: c, name: f, color: u, occurrence: l, instanceOf: h, placement: d }, p) => {
    o?.({ phase: "body", done: p, total: i });
    const m = Vp(f) || (i > 1 ? `${r} ${p + 1}` : r), b = { name: m, occurrence: l ? l.map((g) => ({ product: g.product, instance: g.instance })) : null, color: jp(u) };
    if (typeof h == "number" && d) {
      const g = d.rotation;
      return { ...b, copyOf: { source: h, transform: { position: Yr(d.translation), rotation: Zs([g[0][0], g[0][1], g[0][2], g[1][0], g[1][1], g[1][2], g[2][0], g[2][1], g[2][2]]), scale: [1, 1, 1] } } };
    }
    return { ...b, body: Ot(e, c, m) };
  });
  return o?.({ phase: "body", done: i, total: i }), { bodies: a, notes: s.notes };
}
function Ot(e, t, n) {
  const o = e.volume(t), s = e.area(t), r = e.bbox(t), i = e.exportStep(t);
  if (i.length > Cs)
    throw new L("unsupported", $`${n}: its exact B-rep is larger than ${Cs / 1048576} MiB as STEP, so it cannot be stored in the model.`);
  const a = bn(e, t, n, kr);
  return zp(n, o, r, a, kr.tolerance), { brep: { format: "step", text: i }, measures: { volume: o, area: s, min: Yr(r.min), max: Yr(r.max) }, display: a };
}
function or(e, t, n) {
  const o = e.importStepBodies(t.brep.text, { maxBodies: 1 });
  if (o.bodies.length !== 1)
    throw new L("kernel-failure", $`${n}: the stored exact B-rep does not hold exactly one solid.`);
  const s = o.bodies[0].solid, r = e.bbox(s), i = t.measures;
  if (Xa(e.volume(s), i.volume) > ja || Xa(e.area(s), i.area) > ja || [0, 1, 2].some((a) => Math.abs(r.min[a] - i.min[a]) > Va || Math.abs(r.max[a] - i.max[a]) > Va))
    throw s.dispose(), new L("kernel-failure", $`${n}: its stored exact B-rep does not read back as it was imported (volume, area or box differ), so exact work on it is refused. Import the STEP file again.`);
  return s;
}
function Lo(e, t = 16) {
  const n = /* @__PURE__ */ new Map(), o = (r, i) => or(e, r, i), s = (r) => `${If(r)}|${JSON.stringify(r.measures)}`;
  return {
    /** Read every exact body of `nodes` that is not cached yet. Call outside `k.scope`. The bodies of
     * this request are all kept (a 58-body STEP board measured with only 16 kept read 42 of them
     * twice); older ones are dropped down to `capacity`. */
    warm(r) {
      const i = /* @__PURE__ */ new Set();
      for (const a of r) {
        if (a.kind !== "exact-body")
          continue;
        const c = a, f = s(c), u = n.get(f);
        if (i.add(f), u) {
          n.delete(f), n.set(f, u);
          continue;
        }
        n.set(f, o(c, c.name));
      }
      for (const [a, c] of n) {
        if (n.size <= Math.max(t, i.size))
          break;
        i.has(a) || (n.delete(a), c.dispose());
      }
    },
    /** The cached solid, or one read now (owned by the caller's scope). */
    solid(r) {
      return n.get(s(r)) ?? o(r, r.name);
    },
    get size() {
      return n.size;
    },
    clear() {
      for (const r of n.values())
        r.dispose();
      n.clear();
    }
  };
}
const cs = (e) => String(Number(e.toPrecision(6))), Xp = 1;
function Hp(e, t, n, o, s) {
  if (typeof s.plane != "object")
    throw new L("invalid-input", $`${n.name}: its sketch does not lie on a face.`);
  const r = s.plane.face, i = e.topology(o).faces.filter((a) => a.name === r);
  try {
    return Nf(t, n.source, r, Pf(i, () => mi(t, r)));
  } catch (a) {
    throw new L("invalid-input", a instanceof Error ? a.message : String(a));
  }
}
function Kp(e, t, n) {
  const { min: o, max: s } = e.bbox(t), r = [0, 1, 2, 3, 4, 5, 6, 7].map((a) => [a & 1 ? s[0] : o[0], a & 2 ? s[1] : o[1], a & 4 ? s[2] : o[2]]), i = (a) => [0, 1, 2].reduce((c, f) => c + (a[f] - n.origin[f]) * n.n[f], 0);
  return Math.max(0, -Math.min(...r.map(i))) + Xp;
}
function Ha(e, t, n, o, s, r, i, a) {
  const c = Wo(e, e.extrude(s, a - i), Us(o, (f) => Vt(f, t)), `${n}:g`);
  return an(e, e.translate(c, [0, 0, i]), r, r.origin);
}
function Wp(e, t, n, o, s, r) {
  const i = kf(t, s.sketchId, n.name), a = Hp(e, t, n, o, i), c = r(i), f = e.profile.area(c), u = e.volume(o), l = e.solidCount(o), h = (w) => {
    throw new L("invalid-input", w);
  };
  if (s.operation === "extrude") {
    const w = Ha(e, t, n.id, i, c, a, 0, s.size), v = e.union(o, w), M = e.volume(v) - u, A = f * s.size;
    if (e.solidCount(v) > l && h($("This extrusion does not touch the body: draw the sketch where the face is.")), M > 1e-9 || h($("This extrusion adds nothing to the body: it lies inside it.")), M > A * (1 + 1e-6) + 1e-6)
      throw new L("kernel-failure", $`The exact kernel added ${cs(M)} mm³ instead of at most ${cs(A)} mm³. The model was not changed.`);
    return v;
  }
  const d = s.through ? Kp(e, o, a) : s.size, p = Ha(e, t, n.id, i, c, a, -d, 0), m = e.subtract(o, p), b = u - e.volume(m), g = f * d;
  if (b > 1e-9 || h($("This cut misses the body: draw the sketch where the face is.")), b > g * (1 + 1e-6) + 1e-6)
    throw new L("kernel-failure", $`The exact kernel cut ${cs(b)} mm³ out of the body instead of at most ${cs(g)} mm³. The model was not changed.`);
  e.volume(m) > 1e-9 || h($("This cut takes away the whole body."));
  const x = up(o);
  return x && e.solidCount(m) === l && Math.abs(b - f * x.thickness) <= 1e-6 * Math.max(1, b) && yn(o, m), m;
}
const Je = (e, t = "invalid-input") => {
  throw new L(t, e);
}, Yp = (e) => {
  const t = [e.start, ...e.segments.map(Zp)], n = [];
  for (let o = e.segments.length - 1; o >= 0; o--) {
    const s = e.segments[o], r = t[o];
    n.push(s.kind === "line" ? { kind: "line", to: r } : s.kind === "arc" ? { kind: "arc", via: s.via, to: r } : { kind: "spline", through: [...s.through.slice(0, -1).reverse(), r] });
  }
  return { start: Oo(e), segments: n };
}, Zp = (e) => e.kind === "spline" ? e.through[e.through.length - 1] : e.to, qp = (e, t) => {
  const n = (o) => [o[0] + t[0], o[1] + t[1], o[2] + t[2]];
  return { start: n(e.start), segments: e.segments.map((o) => o.kind === "line" ? { kind: "line", to: n(o.to) } : o.kind === "arc" ? { kind: "arc", via: n(o.via), to: n(o.to) } : { kind: "spline", through: o.through.map(n) }) };
}, _o = (e) => ({ start: e.start, segments: e.segments.map((t) => t.kind === "spline" ? { kind: "spline", through: t.through } : t) }), pn = (e, t) => Math.hypot(e[0] - t[0], e[1] - t[1], e[2] - t[2]);
function Jp(e, t) {
  const n = pn(e.start, t.start) + pn(Oo(e), Oo(t));
  return pn(e.start, Oo(t)) + pn(Oo(e), t.start) < n - 1e-9 ? { b: Yp(t), turned: !0 } : { b: t, turned: !1 };
}
function ls(e, t, n) {
  const { scale: o, rotation: s, position: r } = n.transform;
  let i = t;
  return o.some((a) => a !== 1) && (i = e.sheet.scale(i, o)), [[1, 0, 0], [0, 1, 0], [0, 0, 1]].forEach((a, c) => {
    s[c] && (i = e.sheet.rotate(i, a, s[c]));
  }), r.some((a) => a !== 0) && (i = e.sheet.translate(i, r)), i;
}
function _l(e, t, n) {
  let o, s, r = !1;
  switch (n.from) {
    case "grid":
      o = e.sheet.grid(n.rows);
      break;
    case "cloud": {
      const i = n.points, a = [0, 1, 2].map((h) => Math.min(...i.map((d) => d[h]))), c = [0, 1, 2].map((h) => Math.max(...i.map((d) => d[h]))), f = Math.hypot(...c.map((h, d) => h - a[d])), u = e.sheet.fitPoints(i, { ...n.controls !== void 0 ? { controls: n.controls } : {}, ...n.smoothing !== void 0 ? { smoothing: n.smoothing } : {} });
      o = u.sheet, s = { maxDistance: u.report.maxDistance, rmsDistance: u.report.rmsDistance };
      const l = n.tolerance ?? Cf(f);
      s.maxDistance <= l || Je($`${n.name}: the points lie up to ${s.maxDistance.toPrecision(3)} mm from the fitted surface, more than the ${l.toPrecision(3)} mm allowed. They are no surface seen from one side (a height field). Give them as rows (a grid), or allow more with --tolerance.`);
      break;
    }
    case "between": {
      const i = Jp(n.curves[0], n.curves[1]);
      r = i.turned, o = e.sheet.ruled(_o(n.curves[0]), _o(i.b));
      break;
    }
    case "along": {
      const i = Vt(n.distance, t), a = n.direction.map((c) => c * i);
      o = e.sheet.ruled(_o(n.curves[0]), _o(qp(n.curves[0], a)));
      break;
    }
    case "fill":
      o = e.sheet.fill(n.curves.map(_o), { tangent: !1 });
      break;
  }
  return vo(e, n.name, o), { sheet: o, ...s ? { fit: s } : {}, ...r ? { turned: r } : {} };
}
function vo(e, t, n) {
  const o = e.sheet.problems(n);
  o.length && Je($`${t}: the kernel finds the surface faulty (${o.slice(0, 3).join("; ")}). It was not used.`, "kernel-failure");
  const s = e.sheet.bbox(n), r = Math.max(1e-6, ...[0, 1, 2].map((f) => s.max[f] - s.min[f])), i = e.sheet.area(n), a = e.sheet.tessellate(n, { tolerance: r * 1e-4, angleDeg: 5 }), c = Cl(a);
  Math.abs(i - c) <= 0.01 * i + r * r * 1e-9 || Je($`${t}: the kernel gives the surface ${i.toPrecision(6)} mm², but its mesh has ${c.toPrecision(6)} mm². It was not used.`, "kernel-failure");
}
const Cl = ({ positions: e, indices: t }) => {
  let n = 0;
  for (let o = 0; o < t.length; o += 3) {
    const s = 3 * t[o], r = 3 * t[o + 1], i = 3 * t[o + 2], a = [e[r] - e[s], e[r + 1] - e[s + 1], e[r + 2] - e[s + 2]], c = [e[i] - e[s], e[i + 1] - e[s + 1], e[i + 2] - e[s + 2]];
    n += Math.hypot(a[1] * c[2] - a[2] * c[1], a[2] * c[0] - a[0] * c[2], a[0] * c[1] - a[1] * c[0]) / 2;
  }
  return n;
};
function Zn(e, t, n, o) {
  const s = o.cache.get(n);
  if (s)
    return s;
  const r = t.nodes[n];
  let i;
  if (r?.kind === "surface")
    i = ls(e, _l(e, t, r).sheet, r);
  else if (r?.kind === "exact-feature" && r.operation === "join") {
    const a = Ri(e, t, r, Hn(r, t).surface, o);
    if (a.kind === "solid")
      return Je($`${r.name} is closed: it is a solid now, not a sheet. Use it as a body.`);
    i = ls(e, a.sheet, r);
  } else if (r?.kind === "exact-feature" && r.operation === "sheet-fillet") {
    const a = Hn(r, t).surface, c = Zn(e, t, r.source, o), f = Zn(e, t, r.others[0], o);
    let u, l;
    for (const h of [[1, 1], [1, -1], [-1, 1], [-1, -1]])
      try {
        u = e.sheet.fillet(c, f, a.size, { trim: !0, sides: h });
        break;
      } catch (d) {
        l ?? (l = d);
      }
    if (!u)
      throw l;
    vo(e, r.name, u), i = ls(e, u, r);
  } else if (r?.kind === "exact-feature" && r.operation === "trim") {
    const a = Hn(r, t).surface, c = Zn(e, t, r.source, o), f = o.solid(r.others[0]), u = e.sheet.trim(c, f, a.keep === "inside" ? "inside" : "outside");
    vo(e, r.name, u), i = ls(e, u, r);
  } else
    return Je($`${r?.name ?? n} is a solid, not a sheet. Thicken, join and cut take sheets; use Split for a flat cut of a solid.`);
  return o.cache.set(n, i), i;
}
function Ol(e) {
  const t = e.edges.filter((a) => a.faces.length === 1), n = new Set(t.map((a) => a.index)), o = [], s = (a) => {
    const c = e.edges[a].points;
    return [c[0], c[c.length - 1]];
  }, r = Math.max(1, ...t.flatMap((a) => a.points.flatMap((c) => c.map(Math.abs)))), i = 1e-6 * r;
  for (; n.size; ) {
    const a = n.values().next().value;
    n.delete(a);
    const c = [a];
    let [f, u] = s(a);
    for (let l = !0; l && pn(f, u) > i; ) {
      l = !1;
      for (const h of n) {
        const [d, p] = s(h);
        if (pn(d, u) <= i)
          u = p;
        else if (pn(p, u) <= i)
          u = d;
        else if (pn(d, f) <= i)
          f = p;
        else if (pn(p, f) <= i)
          f = d;
        else
          continue;
        c.push(h), n.delete(h), l = !0;
        break;
      }
    }
    o.push(c);
  }
  return o;
}
function Qp(e, t) {
  const n = t.flatMap((c) => e.edges[c].points), o = n.length, s = [0, 1, 2].map((c) => n.reduce((f, u) => f + u[c], 0) / o), r = [0, 0, 0];
  for (let c = 0; c < o; c++) {
    const f = n[c], u = n[(c + 1) % o];
    r[0] += (f[1] - u[1]) * (f[2] + u[2]), r[1] += (f[2] - u[2]) * (f[0] + u[0]), r[2] += (f[0] - u[0]) * (f[1] + u[1]);
  }
  const i = Math.hypot(...r), a = Math.max(...[0, 1, 2].map((c) => Math.max(...n.map((f) => f[c])) - Math.min(...n.map((f) => f[c]))));
  return i < 1e-12 ? { off: 1 / 0, size: a } : { off: Math.max(...n.map((c) => Math.abs(c.reduce((f, u, l) => f + (u - s[l]) * r[l], 0)) / i)), size: a };
}
function Ri(e, t, n, o, s) {
  const r = [n.source, ...n.others ?? []].map((p) => Zn(e, t, p, s)), i = o.size;
  let a = e.sheet.stitch(r, { tolerance: i }), c = r.reduce((p, m) => p + e.sheet.area(m), 0);
  if (o.close && a.kind === "sheet") {
    const p = a.sheet, m = e.sheet.topology(p), b = [];
    for (const g of Ol(m)) {
      const { off: x, size: w } = Qp(m, g);
      x <= Math.max(1e-6 * w, i) || Je($`${n.name}: an opening of ${w.toPrecision(3)} mm is not flat (${x === 1 / 0 ? "its edges do not go round" : `${x.toPrecision(2)} mm out of its plane`}), so it cannot be capped. Fill it with a surface (surface fill) and join that.`), b.push(e.sheet.fill([{ body: p, edgeIndices: g }], { tangent: !1 }));
    }
    c += b.reduce((g, x) => g + e.sheet.area(x), 0), b.length && (a = e.sheet.stitch([p, ...b], { tolerance: i }));
  }
  if (a.kind === "sheet")
    return vo(e, n.name, a.sheet), { kind: "sheet", sheet: a.sheet, open: a.report.openEdges };
  const f = a.solid, u = e.volume(f), l = e.bbox(f), h = Math.max(...[0, 1, 2].map((p) => l.max[p] - l.min[p]));
  (!(u > 1e-6 * h ** 3) || !e.isValid(f)) && Je($`${n.name}: the pieces close, but around no volume (${u.toPrecision(3)} mm³): some lie on each other. Leave out the doubled piece.`);
  const d = e.area(f);
  return Math.abs(d - c) <= 1e-6 * c + 1e-9 || Je($`${n.name}: the joined body has ${d.toPrecision(7)} mm² of surface, its pieces ${c.toPrecision(7)} mm². It was not used.`, "kernel-failure"), Di(e, n.name, f, u), { kind: "solid", solid: f, open: 0 };
}
function em(e, t, n, o) {
  Di(e, t, n, o);
}
function Di(e, t, n, o) {
  const s = e.bbox(n), r = Math.max(...[0, 1, 2].map((u) => s.max[u] - s.min[u])), i = r * 1e-4, a = e.tessellate(n, { tolerance: i, angleDeg: 5 }), c = Zo(a), f = Cl(a);
  Math.abs(o - c) <= 1.5 * i * f + 1e-6 * o || Je($`${t}: the kernel gives it ${o.toPrecision(7)} mm³, but its surface encloses ${c.toPrecision(7)} mm³. It was not used.`, "kernel-failure");
}
function tm(e, t, n, o, s) {
  if (o.operation === "thicken") {
    const m = Zn(e, t, n.source, s), b = e.sheet.area(m), g = Math.abs(o.size), x = e.sheet.thicken(m, o.size, o.both ? { both: !0 } : {}), w = e.volume(x), v = e.sheet.bbox(m), M = e.bbox(x);
    (!e.isValid(x) || e.solidCount(x) !== 1) && Je($`${n.name}: the thickened sheet is not one closed solid.`, "kernel-failure");
    const A = e.sheet.topology(m).edges.reduce((E, P) => E + (P.faces.length === 1 ? P.length : 0), 0), T = (e.area(x) - A * g) / 2, y = T * g;
    w >= 0.5 * b * g && w <= 1.5 * b * g && Math.abs(w - y) <= 0.02 * y || Je($`${n.name}: a sheet of ${b.toPrecision(6)} mm² thickened by ${g} mm has ${w.toPrecision(6)} mm³; its surface says ${y.toPrecision(6)} mm³. It was not used.`, "kernel-failure");
    const S = Math.max(...[0, 1, 2].flatMap((E) => [v.min[E] - M.min[E], M.max[E] - v.max[E]]));
    return S > g * (1 + 1e-6) + 1e-4 && Je($`${n.name}: the thickened sheet reaches ${S.toPrecision(3)} mm beyond the sheet, more than its thickness. It was not used.`, "kernel-failure"), Di(e, n.name, x, w), x;
  }
  if (o.operation === "join") {
    const m = Ri(e, t, n, o, s);
    return m.kind === "sheet" && Je($`${n.name}: ${m.open} edges are still open, so it is a sheet, not a solid. Join the missing pieces, or close flat openings (surface close). ${Os(n)}`), m.solid;
  }
  (o.operation === "sheet-fillet" || o.operation === "trim") && Je(Os(n));
  const r = s.solid(n.source), i = Zn(e, t, n.others[0], s);
  let a;
  try {
    a = e.sheet.split(r, i);
  } catch (m) {
    throw m instanceof Error && /does not cut through/i.test(m.message) && Je($`${n.name}: the sheet does not cut through the body. Its edges end inside the body or it misses it: make the sheet reach past the body on every side.`), m;
  }
  const c = e.volume(r), [f, u] = a.map((m) => e.volume(m)), l = e.bbox(r), h = Math.max(...[0, 1, 2].map((m) => l.max[m] - l.min[m]));
  f > 1e-9 * h ** 3 && u > 1e-9 * h ** 3 || Je($`${n.name}: the sheet does not cut through the body, so nothing is cut off.`), Math.abs(f + u - c) <= 1e-6 * c || Je($`${n.name}: the two sides have ${(f + u).toPrecision(7)} mm³ together, the body had ${c.toPrecision(7)} mm³. It was not used.`, "kernel-failure");
  const d = o.keep === "below" ? a[1] : a[0], p = e.bbox(d);
  return [0, 1, 2].some((m) => p.min[m] < l.min[m] - 1e-6 * h - 1e-6 || p.max[m] > l.max[m] + 1e-6 * h + 1e-6) && Je($`${n.name}: the side kept reaches out of the body it was cut from. It was not used.`, "kernel-failure"), d;
}
const nm = (e, t, n) => e.nameFaces(t, cl(e.topology(t)).map((o) => zt(n, o)));
function br(e, t, n) {
  const o = e.sheet.tessellate(t, pi), s = [], r = [], i = new go(), a = new Uint32Array(o.positions.length / 3), c = (u) => {
    const l = Math.round(u * 1e6) / 1e6;
    return Object.is(l, -0) ? 0 : l;
  };
  for (let u = 0; u < a.length; u++) {
    const l = Math.round(o.positions[3 * u] * 1e6), h = Math.round(o.positions[3 * u + 1] * 1e6), d = Math.round(o.positions[3 * u + 2] * 1e6);
    let p = i.get(l, h, d);
    p === void 0 && (p = s.length / 3, i.set(l, h, d, p), s.push(c(o.positions[3 * u]), c(o.positions[3 * u + 1]), c(o.positions[3 * u + 2]))), a[u] = p;
  }
  for (let u = 0; u < o.indices.length; u += 3) {
    const l = a[o.indices[u]], h = a[o.indices[u + 1]], d = a[o.indices[u + 2]];
    l !== h && h !== d && d !== l && r.push(l, h, d);
  }
  r.length || Je($`${n}: the surface has no area to show.`, "kernel-failure"), (s.length > Sc || r.length > Tc) && Je($`${n}: the exact display mesh exceeds 250000 vertices or 500000 triangles.`, "unsupported");
  const f = e.sheet.topology(t).edges.filter((u) => u.faces.length === 1).slice(0, 4096).map((u) => u.points.slice(0, 1e3).flatMap((l) => l.map(c)));
  return { positions: s, indices: r, sheet: !0, ...f.length ? { openEdges: f } : {} };
}
function om(e, t, n, o) {
  const s = t.nodes[n];
  if (s?.kind === "surface") {
    const i = _l(e, t, s);
    return { display: { sourceKey: _f(t, n), ...br(e, i.sheet, s.name), ...i.fit ? { fit: i.fit } : {} }, area: e.sheet.area(i.sheet) };
  }
  if (s?.kind !== "exact-feature")
    return;
  if (s.operation === "sheet-fillet" || s.operation === "trim") {
    const i = Zn(e, t, n, o);
    return { display: { sourceKey: Vo(t, n), ...br(e, i, s.name) }, area: e.sheet.area(i) };
  }
  if (s.operation !== "join")
    return;
  const r = Ri(e, t, s, Hn(s, t).surface, o);
  if (r.kind !== "solid")
    return { display: { sourceKey: Vo(t, n), ...br(e, r.sheet, s.name) }, area: e.sheet.area(r.sheet) };
}
class po extends L {
  constructor(n, o) {
    super(n.code, n.message, o);
    Ve(this, "diagnostic");
    this.diagnostic = n, this.name = "ExactLoweringError";
  }
}
const lo = (e) => {
  throw new L("unsupported", e);
};
function Ka(e, t, n) {
  if (!n?.some((s) => s !== 0))
    return Hi([...t]), e.profile.polygon([t]);
  Hi([...t], [...n]);
  const o = t.map((s, r) => {
    const i = t[(r + 1) % t.length], a = n[r] ?? 0;
    return a ? { kind: "arc", via: $c(s, i, a), to: i } : { kind: "line", to: i };
  });
  return e.profile.path(t[0], o);
}
const Wa = (e, t, n) => {
  const o = e.profile.circle(n);
  return t[0] || t[1] ? e.profile.translate(o, [t[0], t[1]]) : o;
};
function Ro(e, t, n) {
  const o = t.profile;
  switch (o.kind) {
    case "rectangle":
      return e.profile.rectangle(Vt(o.width, n), Vt(o.depth, n), !0);
    case "circle":
      return Wa(e, o.center ?? [0, 0], Vt(o.radius, n));
    case "outline":
      return Ka(e, o.points, o.bulges);
    case "region": {
      zf(o.loops, (i) => Vt(i, n));
      const s = (i) => i.kind === "circle" ? Wa(e, [Vt(i.center[0], n), Vt(i.center[1], n)], Vt(i.radius, n)) : Ka(e, i.points, i.bulges), r = o.loops.map(s).map((i) => ({ profile: i, area: e.profile.area(i) })).sort((i, a) => a.area - i.area);
      return e.profile.subtract(r[0].profile, ...r.slice(1).map((i) => i.profile));
    }
    case "path":
      return lo("Close the sketch path before creating a solid.");
    default:
      return lo(`Sketch profile '${o.kind}' has no exact lowering.`);
  }
}
function Co(e, t, n) {
  let o = t;
  return [[1, 0, 0], [0, 1, 0], [0, 0, 1]].forEach((s, r) => {
    n[r] && (o = e.rotate(o, s, n[r]));
  }), o;
}
const mo = () => ({ origins: /* @__PURE__ */ new Map(), old: /* @__PURE__ */ new Map() }), sm = /* @__PURE__ */ new Set(["box", "cylinder", "sphere", "hole", "code", "extrusion", "revolution", "exact-body"]);
function rm(e, t, n, o, s) {
  const r = e.topology(t), { faces: i } = r, { id: a } = n;
  if (Kf.has(n.kind)) {
    if (n.kind !== "exact-body")
      for (const l of i)
        o.origins.set(lr(a, l.index), `${a}~${n.kind}.${l.index}/${i.length}`);
    return e.nameFaces(t, i.map((l) => lr(a, l.index)));
  }
  const c = cl(r).map((l) => zt(a, l)), f = s ? ll(s.shape) : n.kind !== "extrusion", u = n.kind === "code" ? So(n.program.version + n.program.source) : "";
  return f || (o.unsteady = !0), c.forEach((l, h) => {
    o.old.set(lr(a, h), { name: l, sure: f });
    const d = s && i[h].name && s.names.origins.get(i[h].name);
    d && o.origins.set(l, `${a}~${u}.${d}`);
  }), e.nameFaces(t, c);
}
const im = (e, t, n, o) => e.nameFaces(t, e.topology(t).faces.map((s) => Xn(s.name) ? Hf(n, o, s.name) : null));
function Bo(e, t, n, o) {
  return Df(e.topology(n), o, (s) => mi(t, s));
}
function am(e, t) {
  const n = t.lastIndexOf("/") + 1, o = e.old.get(t.slice(n));
  return o ? { name: t.slice(0, n) + o.name, sure: o.sure } : void 0;
}
function Fl(e) {
  const t = new Map([...e.old].map(([n, { name: o, sure: s }]) => [o, { name: n, sure: s }]));
  return (n) => {
    const o = n.lastIndexOf("/") + 1, s = t.get(n.slice(o));
    return s && { name: n.slice(0, o) + s.name, sure: s.sure };
  };
}
function zi(e, t, n, o, s, r) {
  const i = gi(n.edges) ? n.edges.group : void 0;
  if (i)
    return Of(e.topology(o), i, t, n);
  if (!s.some((v) => Ff(t, v)))
    return Bo(e, t, o, s);
  let a = !0;
  const c = s.map((v) => ({ ...v, faces: v.faces.map((M) => {
    if (!Rf(t, M))
      return M;
    const A = am(r, M);
    return A?.sure || (a = !1), A?.name ?? M;
  }).sort() }));
  if (a)
    return Bo(e, t, o, c);
  const f = () => {
    throw new Nc([], $("Its edges were chosen in an older version by face numbers that can change, and nothing shows any more which edges were meant. Choose the edges again; nothing was rebuilt."));
  }, { display: u } = n;
  if (!u || u.sourceKey !== Vo(t, n.id))
    return f();
  const l = e.topology(o), h = l.edges.reduce((v, M) => M.points.reduce((A, T) => Math.max(A, ...T.map(Math.abs)), v), 1), { size: d, operation: p } = Hn(n, t), m = 2 * pi.tolerance, b = l.edges.flatMap((v, M) => {
    const A = v.points.length, T = v.curve === "line", y = T ? [v.points[0].map((S, E) => (S + v.points[A - 1][E]) / 2)] : Array.from({ length: Math.min(5, A) }, (S, E) => v.points[Math.round((A - 1) * (0.3 + 0.1 * E))]);
    return Math.max(...y.map((S) => cu(S, u))) > (T ? 1e-5 * h : m) ? [M] : [];
  }), g = Zo(u), x = (v) => {
    if (!v.every((M) => b.includes(M)))
      return !1;
    try {
      const M = p === "fillet" ? e.fillet(o, d, { edgeIndices: v }) : e.chamfer(o, d, { edgeIndices: v });
      return Math.abs(Zo(bn(e, M, n.name)) - g) <= 1e-6 * Math.abs(g);
    } catch {
      return !1;
    }
  };
  let w;
  try {
    w = Bo(e, t, o, c);
  } catch {
  }
  return w && x(w) ? w : b.length === s.length && x(b) ? b : f();
}
function Li(e, t, n, o) {
  const { faces: s } = e.topology(n), r = /* @__PURE__ */ new Set();
  for (const i of o) {
    let a;
    if ("face" in i) {
      if (a = s.flatMap((c) => c.name === i.face ? [c.index] : []), !a.length)
        throw new L("invalid-input", $`The face ${mi(t, i.face)} no longer exists after an upstream change. Choose the face again; nothing was rebuilt.`);
    } else {
      const [c, f, u] = i.faceNormal, l = (m) => m[0] * c + m[1] * f + m[2] * u, h = s.filter((m) => m.surface === "plane" && l(m.normal) > 1 - 1e-9), d = Math.max(...h.map((m) => l(m.point))), p = i.outermost ? h.filter((m) => d - l(m.point) < 1e-6 * Math.max(1, Math.abs(d))) : h;
      if (!p.length || !i.outermost && p.length > 1)
        throw new L("invalid-input", p.length ? $`Several flat faces look in the direction ${i.faceNormal.join(", ")}; choose one by its name.` : $`No flat face looks in the direction ${i.faceNormal.join(", ")}.`);
      a = p.map((m) => m.index);
    }
    for (const c of a)
      r.add(c);
  }
  return [...r];
}
function cm(e, t, n, o) {
  if ("origin" in o)
    return o;
  const { faces: s } = e.topology(n), [r, ...i] = Li(e, t, n, [o]).map((c) => s[c]), a = (c) => c.surface === "plane" && c.normal.every((f, u) => Math.abs(f - r.normal[u]) < 1e-9) && Math.abs(c.normal.reduce((f, u, l) => f + u * (c.point[l] - r.point[l]), 0)) < 1e-6;
  if (r.surface !== "plane" || !i.every(a))
    throw new L("invalid-input", $("The face that keeps its size must be flat."));
  return { origin: r.point, normal: r.normal.map((c) => -c) };
}
const lm = (e) => e === "fillet" || e === "chamfer";
function fm(e, t, n, o, s) {
  const { operation: r, size: i } = o, a = (c) => ({ faceIndices: Li(e, t, n, c) });
  if (r === "fillet")
    return e.fillet(n, i, s);
  if (r === "chamfer") {
    if (!o.measuredOn)
      return e.chamfer(n, i, s);
    const c = a(o.measuredOn);
    return e.chamfer(n, i, s, o.angle !== void 0 ? { angle: o.angle, reference: c } : { distance2: o.distance2, reference: c });
  }
  if (r === "shell") {
    const { openFaces: c = [], direction: f, corners: u } = o, l = { ...f ? { direction: f } : {}, ...u ? { corners: u } : {} };
    return c.every((h) => "faceNormal" in h) ? e.shell(n, i, c, l) : e.shell(n, i, a(c), l);
  }
  return e.draft(n, a(o.faces), i, cm(e, t, n, o.neutral));
}
const Ya = /* @__PURE__ */ new WeakMap(), um = (e) => {
  let t = Ya.get(e);
  return t || (t = /* @__PURE__ */ new Map(), Ya.set(e, t)), t;
};
function En(e, t, n, o, s, r, i = !1, a, c = mo(), f) {
  const u = i ? "named:" + n : n, l = s.get(u);
  if (l)
    return l;
  const h = t.nodes[n];
  let d, p;
  try {
    switch (h.kind) {
      case "box":
        d = e.box(h.size);
        break;
      case "cylinder":
        d = e.cylinder(h.radius, h.height);
        break;
      case "sphere":
        d = e.sphere(h.radius);
        break;
      // A standard hole: the same profile Manifold revolves; SMLib makes its walls true cylinders and cones.
      case "hole": {
        const w = Vf(h);
        d = e.revolve(e.profile.polygon([w]), 360), i && (d = Lr(e, d, rl(w), !1));
        break;
      }
      case "code": {
        const { shape: w } = Ec(h.program), v = i ? Od(w) : void 0, M = Qs(e, w, v);
        if (v && (p = { shape: w, names: v }), !M)
          throw new L("invalid-input", "Code produces no printable solid.");
        d = M;
        break;
      }
      case "extrusion": {
        const { distance: w, start: v, plane: M } = jf(h, t), A = t.sketches[h.sketchId];
        d = e.extrude(Ro(e, A, t), w), i && (d = Wo(e, d, Us(A, (T) => Vt(T, t)))), v && (d = e.translate(d, [0, 0, v])), M === "XZ" ? d = Co(e, d, [90, 0, 0]) : M === "YZ" && (d = Co(e, d, [90, 0, 90]));
        break;
      }
      case "revolution": {
        const { plane: w, angle: v, axisOffset: M } = Gf(h, t);
        let A = Ro(e, t.sketches[h.sketchId], t);
        M && (A = e.profile.translate(A, [-M, 0])), d = Ai(e, A, v), i && (d = Lr(e, d, kd(Us(t.sketches[h.sketchId], (T) => Vt(T, t)), -M), e.profile.bounds(A).max[0] <= 0)), w === "XY" ? d = Co(e, d, [-90, 0, 0]) : w === "YZ" && (d = Co(e, d, [0, 0, 90])), M && (d = e.translate(d, w === "YZ" ? [0, M, 0] : [M, 0, 0]));
        break;
      }
      case "mirror": {
        const { axis: w, offset: v } = Uf(h, t), M = [0, 0, 0];
        M[w] = 1;
        const A = En(e, t, h.source, o, s, r, i, a, c, f);
        if (d = e.mirror(A, M), v) {
          const y = [0, 0, 0];
          y[w] = 2 * v, d = e.translate(d, y);
        }
        const T = (y) => y.map((S, E) => E === w ? -S : S);
        Ba(A, d, T, (y) => T(y).map((S, E) => E === w ? S + 2 * v : S));
        break;
      }
      case "split": {
        const { normal: w, offset: v } = Bf(h, t), M = En(e, t, h.source, o, s, r, i, a, c, f), A = () => new L("invalid-input", h.side === "positive" ? $("Nothing of the body lies on the + side of the split plane") : $("Nothing of the body lies on the − side of the split plane"));
        let T;
        try {
          T = e.splitByPlane(M, w, v);
        } catch (y) {
          throw y instanceof Error && /nothing of the part lies/i.test(y.message) ? A() : y;
        }
        if (d = h.side === "positive" ? T[0] : T[1], e.solidCount(d) < 1 || !(e.volume(d) > 1e-8))
          throw A();
        yn(M, d);
        break;
      }
      case "pattern": {
        const w = Lf(h, t), v = En(e, t, h.source, o, s, r, i, a, c, f), M = [v];
        if (w.mode === "linear")
          for (let A = 1; A < w.count; A++) {
            const T = [0, 0, 0];
            T[w.axis] = A * w.spacing, M.push(e.translate(v, T));
          }
        else {
          const A = w.sweep / (Math.abs(w.sweep) === 360 ? w.count : w.count - 1), T = [0, 0, 0];
          T[w.axis] = 1;
          for (let y = 1; y < w.count; y++)
            M.push(e.rotate(v, T, y * A, w.center));
        }
        i && M.forEach((A, T) => {
          M[T] = im(e, A, n, T);
        }), d = e.union(M[0], ...M.slice(1)), c.unsteady = !0;
        break;
      }
      case "boolean": {
        (h.useHoleRoles || h.operation !== "subtract") && (c.unsteady = !0);
        const w = h.inputs.map((v) => En(e, t, v, o, s, r, i, a, c, f));
        if (h.useHoleRoles) {
          const v = w.filter((T, y) => t.nodes[h.inputs[y]].role !== "hole"), M = w.filter((T, y) => t.nodes[h.inputs[y]].role === "hole");
          v.length || lo("A combination of holes only has no solid to export.");
          const A = v.length > 1 ? e.union(v[0], ...v.slice(1)) : v[0];
          d = M.length ? e.subtract(A, ...M) : A, v.length === 1 && yn(A, d);
        } else
          d = h.operation === "union" ? e.union(w[0], ...w.slice(1)) : h.operation === "subtract" ? e.subtract(w[0], ...w.slice(1)) : e.intersect(w[0], ...w.slice(1));
        !h.useHoleRoles && h.operation === "subtract" && yn(w[0], d);
        break;
      }
      case "exact-feature": {
        const w = Hn(h, t);
        if (w.surface) {
          const T = { solid: (y) => {
            const S = En(e, t, y, o, s, r, i, a, c, f);
            return f?.body(t, y, S), S;
          }, cache: um(s) };
          d = tm(e, t, h, w.surface, T), f?.feature(t, h, w, d, d, () => bn(e, d, h.name)), i && (d = nm(e, d, h.id)), c.unsteady = !0;
          break;
        }
        const v = gi(w.edges) ? w.edges.references : void 0, M = En(e, t, h.source, o, s, r, i || !!v || !!w.sheet || !!w.sketchId || Ki(w).length > 0, a, c, f);
        if (f?.body(t, h.source, M), w.sheet) {
          d = Ip(e, t, M, n, w.sheet, { edges: () => Bo(e, t, M, v), faces: (T) => Li(e, t, M, T), profile: (T) => Ro(e, T, t) }), f?.feature(t, h, w, M, d, () => bn(e, d, h.name));
          break;
        }
        if (w.sketchId) {
          d = Wp(e, t, h, M, w, (T) => Ro(e, T, t)), f?.feature(t, h, w, M, d, () => bn(e, d, h.name));
          break;
        }
        const A = v ? { edgeIndices: zi(e, t, h, M, v, c) } : w.edges;
        r && wl(M, w.operation, A, r), d = fm(e, t, M, w, A), f?.feature(t, h, w, M, d, () => bn(e, d, h.name)), (i || v || Ki(w).length) && (d = Fd(e, d, M, h.id, w.operation, w.size)), lm(w.operation) && yn(M, d);
        break;
      }
      case "exact-body":
        d = a ? a.solid(h) : Lo(e, 0).solid(h);
        break;
      case "instance": {
        const w = t.nodes[h.source], v = (i ? "named:" : "") + "local:" + h.source;
        let M = s.get(v);
        if (!M) {
          const A = { ...t, nodes: { ...t.nodes, [w.id]: { ...w, transform: { ...Ze(), scale: [...w.transform.scale] } } } };
          M = En(e, A, w.id, o, /* @__PURE__ */ new Map(), r, i, a, c, f), s.set(v, M);
        }
        d = M;
        break;
      }
      case "surface":
        return lo(Os(h));
      case "mesh":
        return lo(h.surface ? "Reference surfaces have no exact solid." : "Imported meshes have no exact B-rep; only bodies built from primitives, sketches, features and CAD Script can be exported or measured exactly.");
      default:
        return lo(`'${h.kind}' has no exact lowering.`);
    }
    i && sm.has(h.kind) && (d = rm(e, d, h, c, p));
    const { scale: m, rotation: b, position: g } = h.transform, x = d;
    if (m.some((w) => w !== 1) && (d = e.scale(d, m)), d = Co(e, d, b), g.some((w) => w !== 0) && (d = e.translate(d, g)), d !== x && m.every((w) => w === m[0])) {
      const w = Nr(b), v = (M) => [0, 1, 2].map((A) => w[3 * A] * M[0] + w[3 * A + 1] * M[1] + w[3 * A + 2] * M[2]);
      Ba(x, d, v, (M) => v(M).map((A, T) => A * m[0] + g[T]), m[0]);
    }
  } catch (m) {
    if (m instanceof po)
      throw m;
    const b = m instanceof L ? m.code : "invalid-input";
    if (m instanceof Nc)
      throw new po({ code: "invalid-input", bodyId: o, nodeId: n, feature: h.kind, reason: m.code, ...m instanceof Xf ? { counts: { chosen: m.count, found: m.found } } : {}, message: `${h.name}: ${m.message}` }, { cause: m });
    let g = m instanceof Error ? m.message : String(m);
    const x = /the kernel did not finish within ([\d.]+) s/.exec(g);
    throw x && (g = $`The exact kernel stopped this step at its own ${x[1]} s limit, so it was not built. The model was not changed. Try a simpler body.`), new po({ code: b, bodyId: o, nodeId: n, feature: h.kind, message: `${h.name} (${h.kind}): ${g}` }, { cause: m });
  }
  return s.set(u, d), d;
}
function Rl(e, t, n, o, s, r) {
  const i = Bp(e), a = En(Oi(e), t, n, o, /* @__PURE__ */ new Map(), r.limits, s, r.breps, r.notes, i);
  return i?.body(t, n, a), a;
}
function sr(e, t, n, o = {}) {
  if (!t.roots.includes(n))
    throw new L("invalid-input", `${n} is not a top-level body.`);
  return Rl(e, t, n, n, !!o.named, o);
}
function Qt(e, t, n, o = {}) {
  const s = t.nodes[n];
  if (!s)
    throw new L("invalid-input", `${n} is not a node of this model.`);
  const r = o.local ? { ...t, nodes: { ...t.nodes, [n]: { ...s, transform: Ze() } } } : t, i = t.roots.find((a) => a === n) ?? n;
  return Rl(e, r, n, i, !!o.named, o);
}
const Zr = 2e3, qr = 6e3, Gs = 4e5;
function Bi(e) {
  const t = Math.hypot(...e.max.map((n, o) => n - e.min[o]));
  return Math.min(0.05, Math.max(0.01, t * 2e-4));
}
const hm = (e) => e.flatMap((t) => [t[0], t[1], t[2]]);
function dm(e, t) {
  if (!e || !t)
    return;
  const n = e.lastIndexOf("/") + 1, o = t.get(e.slice(n));
  return o && e.slice(0, n) + o;
}
function Dl(e, t, n, o, s = { triangles: Gs }, r) {
  const i = r && Fl(r), a = e.topology(t);
  if (a.faces.length > Zr || a.edges.length > qr)
    throw new L("unsupported", $`${o} has ${a.faces.length} faces and ${a.edges.length} edges, more than an exact drawing takes (${Zr} and ${qr}).`);
  const c = e.bbox(t), f = { min: [...c.min], max: [...c.max] }, u = Bi(f);
  let l = Cn(e, t, { tolerance: u, angleDeg: 10, faces: !0 });
  if (l?.bands && l.planarFallbacks && (l = Cn(e, t, { tolerance: u, angleDeg: 10, bands: !1, faces: !0 })), !l?.faceOf)
    throw new L("unsupported", $`${o}: the exact kernel did not mesh the body face by face.`);
  const h = l.indices.length / 3;
  if (h > s.triangles)
    throw new L("unsupported", $`${o}: the exact drawing would need more than ${Gs} triangles.`);
  return s.triangles -= h, {
    id: n,
    name: o,
    tolerance: u,
    bounds: f,
    faces: a.faces.map((d) => {
      const p = dm(d.name, r?.origins), m = d.name ? i?.(d.name) : void 0;
      return {
        surface: d.surface,
        ...d.name ? { name: d.name } : {},
        ...p ? { origin: p } : {},
        ...m ? { old: m } : {},
        point: [...d.point],
        normal: [...d.normal],
        ...d.radius !== void 0 ? { radius: d.radius } : {},
        ...d.axis ? { axis: { origin: [...d.axis.origin], direction: [...d.axis.direction] } } : {}
      };
    }),
    edges: a.edges.map((d) => ({
      curve: d.curve,
      faces: [...d.faces],
      points: hm(d.points),
      closed: d.closed,
      length: d.length,
      ...d.curve === "circle" && d.radius !== void 0 && d.center && d.axis ? { circle: { center: [...d.center], radius: d.radius, axis: [...d.axis] } } : {}
    })),
    mesh: { positions: Float64Array.from(l.positions), indices: Uint32Array.from(l.indices), faceOf: Uint32Array.from(l.faceOf) }
  };
}
function zl(e, t, n, o) {
  const s = [], r = [], i = { triangles: Gs };
  for (const a of n) {
    const c = t.nodes[a].name;
    try {
      s.push(e.scope(() => {
        const f = mo(), u = sr(e, t, a, { limits: o.limits, breps: o.breps, named: !0, notes: f });
        if (!e.isValid(u))
          throw new L("kernel-failure", $`${c}: the exact result is not a valid closed solid.`);
        return Dl(e, u, a, c, i, f);
      }));
    } catch (f) {
      if (o.fatal(f))
        throw f;
      const u = f instanceof po ? f.diagnostic.code : f instanceof L ? f.code : "kernel-failure";
      r.push({ id: a, name: c, code: u, message: f instanceof Error ? f.message : String(f) });
    }
  }
  return { bodies: s, failures: r };
}
const Ll = 5, Jr = 4e3, Za = (e) => ({
  surface: e.surface,
  point: [...e.point],
  normal: [...e.normal],
  ...e.radius !== void 0 ? { radius: e.radius } : {},
  ...e.axis ? { axis: { origin: [...e.axis.origin], direction: [...e.axis.direction] } } : {}
});
function Bl(e, t, n, o) {
  const s = e.bbox(t), r = s.max[n] - s.min[n], i = Math.max(1e-9, r * 1e-12);
  if (!(o > s.min[n] + i && o < s.max[n] - i))
    return [];
  const a = [n === 0 ? 1 : 0, n === 1 ? 1 : 0, 0];
  let c;
  try {
    c = e.splitByPlane(t, a, o);
  } catch (h) {
    if (h instanceof L && /nothing of the part lies/.test(h.message))
      return [];
    throw h;
  }
  const f = e.topology(c[0]), u = new Set(f.faces.filter((h) => h.surface === "plane" && h.normal[n] < -1 + 1e-9 && Math.abs(h.point[n] - o) <= Math.max(1e-7, Math.abs(o) * 1e-12)).map((h) => h.index));
  if (!u.size)
    return [];
  const l = f.edges.filter((h) => h.faces.some((d) => u.has(d)) && !h.faces.every((d) => u.has(d)));
  if (l.length > Jr)
    throw new L("unsupported", $`The section's cut face has ${l.length} edges, more than ${Jr}.`);
  return l.map((h) => {
    const d = h.faces.find((b) => u.has(b)), p = h.faces.find((b) => !u.has(b)), m = [Za(f.faces[d]), ...p !== void 0 ? [Za(f.faces[p])] : []];
    return {
      curve: h.curve,
      faces: m.map((b, g) => g),
      points: h.points.flatMap((b) => [b[0], b[1], b[2]]),
      closed: h.closed,
      length: h.length,
      surfaces: m,
      ...h.curve === "circle" && h.radius !== void 0 && h.center && h.axis ? { circle: { center: [...h.center], radius: h.radius, axis: [...h.axis] } } : {}
    };
  });
}
function Ul(e, t, n, o, s) {
  if (o.axis !== 0 && o.axis !== 1 || !Array.isArray(o.positions) || !o.positions.length || o.positions.length > Ll || !o.positions.every((a) => typeof a == "number" && Number.isFinite(a) && Math.abs(a) <= 1e5))
    throw new L("invalid-input", $("Give the section axis and up to five cut positions."));
  const r = [], i = [];
  for (const a of n) {
    const c = t.nodes[a].name;
    try {
      r.push(e.scope(() => {
        const f = sr(e, t, a, { limits: s.limits, breps: s.breps });
        if (!e.isValid(f))
          throw new L("kernel-failure", $`${c}: the exact result is not a valid closed solid.`);
        return { id: a, name: c, legs: o.positions.map((u) => Bl(e, f, o.axis, u)) };
      }));
    } catch (f) {
      if (s.fatal(f))
        throw f;
      const u = f instanceof po ? f.diagnostic.code : f instanceof L ? f.code : "kernel-failure";
      i.push({ id: a, name: c, code: u, message: f instanceof Error ? f.message : String(f) });
    }
  }
  return { axis: o.axis, positions: [...o.positions], bodies: r, failures: i };
}
class Y extends Error {
  constructor(n, o = "invalid-input") {
    super(n);
    Ve(this, "code");
    this.name = "IgesError", this.code = o;
  }
}
const Qr = 16 * 1024 * 1024, ei = 2e5, pm = 1e6, mm = { 1: 25.4, 2: 1, 4: 304.8, 5: 1609344, 6: 1e3, 7: 1e6, 8: 0.0254, 9: 1e-3, 10: 10, 11: 254e-7 }, gm = { IN: 25.4, INCH: 25.4, MM: 1, FT: 304.8, MI: 1609344, M: 1e3, KM: 1e6, MIL: 0.0254, UM: 1e-3, MICRON: 1e-3, CM: 10, UIN: 254e-7 };
function Uo(e) {
  const t = e.replace(/\s+/g, "").replace(/[dD]/, "E");
  return t ? /^[+-]?(\d+\.?\d*|\.\d+)([eE][+-]?\d+)?$/.test(t) ? Number(t) : NaN : NaN;
}
function Gl(e, t, n, o = pm) {
  const s = [];
  let r = 0;
  const i = e.length;
  for (; ; ) {
    if (s.length > o)
      throw new Y($`An IGES entity has more than ${o} parameters.`);
    for (; r < i && e[r] === " "; )
      r++;
    const a = /^(\d+)[Hh]/.exec(e.slice(r, r + 12));
    let c;
    if (a) {
      const u = Number(a[1]), l = r + a[0].length;
      if (l + u > i)
        throw new Y($("The IGES file is malformed: a Hollerith string runs past the end of its section."));
      for (c = { text: e.slice(l, l + u), string: !0 }, r = l + u; r < i && e[r] === " "; )
        r++;
    } else {
      let u = r;
      for (; u < i && e[u] !== t && e[u] !== n; )
        u++;
      c = { text: e.slice(r, u).trim(), string: !1 }, r = u;
    }
    if (s.push(c), r >= i)
      return { parameters: s, end: i };
    const f = e[r++];
    if (f === n)
      return { parameters: s, end: r };
    if (f !== t)
      throw new Y($("The IGES file is malformed: a parameter is followed by text that is not a delimiter."));
  }
}
const ln = (e, t) => e.slice(t * 8, t * 8 + 8), Ut = (e) => {
  const t = e.trim();
  if (!t)
    return 0;
  const n = Number(t);
  return Number.isInteger(n) ? n : NaN;
};
function bm(e) {
  let t = "";
  for (let o = 0; o < e.length; o += 65536)
    t += String.fromCharCode(...e.subarray(o, Math.min(e.length, o + 65536)));
  let n = t.split(/\r\n|\n|\r/);
  return n.length && n[n.length - 1] === "" && n.pop(), n.length === 1 && n[0].length > 80 && n[0].length % 80 === 0 && (n = n[0].match(/[\s\S]{80}/g)), n.map((o) => o.length < 80 ? o.padEnd(80, " ") : o);
}
function jl(e) {
  if (!e.byteLength)
    throw new Y($("The IGES file is empty."));
  if (e.byteLength > Qr)
    throw new Y($`The IGES file is larger than ${Qr / 1048576} MiB.`);
  const t = bm(e), n = t[0] ?? "";
  if (n[72] === "B" || n[72] === "C")
    throw new Y($("This IGES file uses the binary or compressed form; only the fixed 80-column ASCII form can be read."));
  const o = { S: [], G: [], D: [], P: [], T: [] };
  let s = "";
  for (const h of t) {
    if (h.length > 80 && h.slice(80).trim())
      throw new Y($("This is not an IGES file: its records are longer than 80 columns."));
    const d = h[72];
    if (!(d in o))
      throw new Y($("This is not an IGES file: a record has no section letter (S, G, D, P or T) in column 73."));
    if (s[s.length - 1] !== d) {
      if (s.includes(d))
        throw new Y($("This is not an IGES file: its sections are not in the order Start, Global, Directory, Parameter, Terminate."));
      s += d;
    }
    o[d].push(h);
  }
  if (!/^S?GDPT$/.test(s) && !/^S?GT$/.test(s))
    throw new Y(s.includes("T") ? $("This is not an IGES file: its sections are not in the order Start, Global, Directory, Parameter, Terminate.") : $("The IGES file is incomplete: it has no Terminate section (was it cut short?)."));
  const r = o.T[0], i = [0, 1, 2, 3].map((h) => {
    const d = r.slice(h * 8, h * 8 + 8);
    return { letter: d[0], count: Ut(d.slice(1)) };
  });
  for (const { letter: h, count: d } of i)
    if (h in o && o[h].length !== d)
      throw new Y($`The IGES file is incomplete: its Terminate section counts ${d} ${h} records but the file has ${o[h].length} (was it cut short?).`);
  if (o.D.length % 2)
    throw new Y($("The IGES file is malformed: its Directory Entry section has an odd number of records."));
  const a = o.D.length / 2;
  if (a > ei)
    throw new Y($`The IGES file has ${a} entities; at most ${ei} can be read.`);
  const c = ym(o.G.map((h) => h.slice(0, 72)).join("")), f = [];
  for (let h = 0; h < a; h++) {
    const d = o.D[2 * h], p = o.D[2 * h + 1], m = ln(d, 8).trim().padStart(8, "0"), b = {
      de: 2 * h + 1,
      type: Ut(ln(d, 0)),
      form: Ut(ln(p, 4)),
      transform: Ut(ln(d, 6)),
      color: Ut(ln(p, 2)),
      blank: Ut(m.slice(0, 2)),
      subordinate: Ut(m.slice(2, 4)),
      use: Ut(m.slice(4, 6)),
      label: ln(p, 7).trim(),
      subscript: Ut(ln(p, 8)),
      parameterStart: Ut(ln(d, 1)),
      parameterLines: Ut(ln(p, 3))
    };
    if (![b.type, b.form, b.transform, b.color, b.parameterStart, b.parameterLines].every(Number.isFinite) || b.type < 0)
      throw new Y($`The IGES file is malformed: directory entry ${b.de} is not a valid entry.`);
    f.push({ ...b, subscript: Number.isFinite(b.subscript) ? b.subscript : 0 });
  }
  const u = o.P, l = /* @__PURE__ */ new Map();
  return {
    start: o.S.map((h) => h.slice(0, 72).trimEnd()).join(`
`).trim(),
    global: c,
    entities: f,
    entity(h) {
      if (!(!Number.isInteger(h) || h < 1 || h % 2 !== 1))
        return f[(h - 1) / 2];
    },
    parameters(h) {
      const d = l.get(h.de);
      if (d)
        return d;
      if (h.parameterStart < 1 || h.parameterLines < 1 || h.parameterStart - 1 + h.parameterLines > u.length)
        throw new Y($`The IGES file is malformed: the parameters of entity ${h.type} (directory entry ${h.de}) lie outside the Parameter Data section.`);
      let p = "";
      for (let x = h.parameterStart - 1; x < h.parameterStart - 1 + h.parameterLines; x++)
        p += u[x].slice(0, 64);
      const { parameters: m } = Gl(p, c.parameterDelimiter, c.recordDelimiter);
      if (Uo(m[0]?.text ?? "") !== h.type)
        throw new Y($`The IGES file is malformed: directory entry ${h.de} names entity ${h.type} but its parameters start with ${m[0]?.text ?? ""}.`);
      const g = m.slice(1);
      return l.set(h.de, g), g;
    }
  };
}
function ym(e) {
  let t = 0, n = ",", o = ";";
  const s = (d) => {
    if (e.startsWith("1H", t) || e.startsWith("1h", t)) {
      const p = e[t + 2];
      return t += 3, p;
    }
    return d;
  };
  if (n = s(","), e[t] !== n)
    throw new Y($("The IGES file is malformed: its Global section does not start with the parameter delimiter."));
  if (t++, o = s(";"), n === o)
    throw new Y($("The IGES file is malformed: its parameter and record delimiters are the same character."));
  if (e[t] !== n && e[t] !== o)
    throw new Y($("The IGES file is malformed: its Global section does not start with the parameter delimiter."));
  const r = e[t] === o ? [] : Gl(e.slice(t + 1), n, o, 64).parameters, i = (d) => r[d - 3], a = (d) => i(d)?.text ?? "", c = (d, p) => {
    const m = i(d);
    if (!m || !m.text)
      return p;
    const b = Uo(m.text);
    return Number.isFinite(b) ? b : p;
  }, f = c(14, 1), u = a(15).trim().toUpperCase();
  let l = f === 3 ? gm[u.replace(/[^A-Z]/g, "")] : mm[f];
  if (l === void 0)
    throw new Y(f === 3 ? $`The IGES file's units (${u || "?"}) are not known.` : $`The IGES file's units flag ${f} is not defined.`);
  const h = c(13, 1);
  if (!(h > 0))
    throw new Y($("The IGES file is malformed: its model space scale is not positive."));
  return {
    parameterDelimiter: n,
    recordDelimiter: o,
    senderProductId: a(3),
    fileName: a(4),
    system: a(5),
    preprocessor: a(6),
    modelScale: h,
    unitsFlag: f,
    unitsName: u,
    unitMm: l,
    resolution: Math.abs(c(19, 0)),
    maxCoordinate: Math.abs(c(20, 0)),
    version: c(23, 0)
  };
}
const Pe = (e, t) => [e[0] + t[0], e[1] + t[1], e[2] + t[2]], ke = (e, t) => [e[0] - t[0], e[1] - t[1], e[2] - t[2]], Ee = (e, t) => [e[0] * t, e[1] * t, e[2] * t], Ne = (e, t) => e[0] * t[0] + e[1] * t[1] + e[2] * t[2], Xe = (e, t) => [e[1] * t[2] - e[2] * t[1], e[2] * t[0] - e[0] * t[2], e[0] * t[1] - e[1] * t[0]], Se = (e) => Math.hypot(e[0], e[1], e[2]), ze = (e, t) => Math.hypot(e[0] - t[0], e[1] - t[1], e[2] - t[2]), Ge = (e) => {
  const t = Se(e);
  return t > 0 ? [e[0] / t, e[1] / t, e[2] / t] : [0, 0, 0];
};
function Go(e) {
  const t = Math.abs(e[0]) < 0.9 ? [1, 0, 0] : [0, 1, 0];
  return Ge(Xe(e, t));
}
const Gt = 2 * Math.PI, yr = { m: [1, 0, 0, 0, 1, 0, 0, 0, 1], t: [0, 0, 0] }, wm = (e) => ({ m: [e, 0, 0, 0, e, 0, 0, 0, e], t: [0, 0, 0] }), Pn = (e, t) => [e.m[0] * t[0] + e.m[1] * t[1] + e.m[2] * t[2], e.m[3] * t[0] + e.m[4] * t[1] + e.m[5] * t[2], e.m[6] * t[0] + e.m[7] * t[1] + e.m[8] * t[2]], Mt = (e, t) => Pe(Pn(e, t), e.t);
function fs(e, t) {
  const n = [];
  for (let o = 0; o < 3; o++)
    for (let s = 0; s < 3; s++)
      n.push(e.m[3 * o] * t.m[s] + e.m[3 * o + 1] * t.m[3 + s] + e.m[3 * o + 2] * t.m[6 + s]);
  return { m: n, t: Mt(e, t.t) };
}
const wr = (e) => e.m[0] * (e.m[4] * e.m[8] - e.m[5] * e.m[7]) - e.m[1] * (e.m[3] * e.m[8] - e.m[5] * e.m[6]) + e.m[2] * (e.m[3] * e.m[7] - e.m[4] * e.m[6]);
function Ts(e) {
  const t = [0, 1, 2].map((s) => [e.m[s], e.m[3 + s], e.m[6 + s]]), n = Se(t[0]);
  return n > 0 && t.every((s) => Math.abs(Se(s) - n) <= 1e-9 * n) && Math.abs(Ne(t[0], t[1])) <= 1e-9 * n * n && Math.abs(Ne(t[0], t[2])) <= 1e-9 * n * n && Math.abs(Ne(t[1], t[2])) <= 1e-9 * n * n ? n : null;
}
function js(e, t, n, o) {
  const s = t, r = n;
  if (o >= e[r])
    return r - 1;
  if (o <= e[s])
    return s;
  let i = s, a = r;
  for (; a - i > 1; ) {
    const c = i + a >> 1;
    o < e[c] ? a = c : i = c;
  }
  for (; i < r - 1 && e[i + 1] <= o; )
    i++;
  return i;
}
function Vs(e, t, n, o) {
  const s = [1], r = [0], i = [0];
  for (let a = 1; a <= t; a++) {
    r[a] = o - e[n + 1 - a], i[a] = e[n + a] - o;
    let c = 0;
    for (let f = 0; f < a; f++) {
      const u = i[f + 1] + r[a - f], l = u !== 0 ? s[f] / u : 0;
      s[f] = c + i[f + 1] * l, c = r[a - f] * l;
    }
    s[a] = c;
  }
  return s;
}
function xm(e, t) {
  const n = e.poles.length, o = js(e.knots, e.degree, n, t), s = Vs(e.knots, e.degree, o, t);
  let r = 0, i = 0, a = 0, c = 0;
  for (let f = 0; f <= e.degree; f++) {
    const u = o - e.degree + f, l = (e.weights ? e.weights[u] : 1) * s[f], h = e.poles[u];
    r += h[0] * l, i += h[1] * l, a += h[2] * l, c += l;
  }
  return [r / c, i / c, a / c];
}
function Mm(e, t, n) {
  const o = e.poles.length, s = e.poles[0].length, r = js(e.knotsU, e.degreeU, o, t), i = js(e.knotsV, e.degreeV, s, n), a = Vs(e.knotsU, e.degreeU, r, t), c = Vs(e.knotsV, e.degreeV, i, n);
  let f = 0, u = 0, l = 0, h = 0;
  for (let d = 0; d <= e.degreeU; d++)
    for (let p = 0; p <= e.degreeV; p++) {
      const m = r - e.degreeU + d, b = i - e.degreeV + p, g = (e.weights ? e.weights[m][b] : 1) * a[d] * c[p], x = e.poles[m][b];
      f += x[0] * g, u += x[1] * g, l += x[2] * g, h += g;
    }
  return [f / h, u / h, l / h];
}
function us(e, t, n) {
  const o = e.poles.length, s = e.poles[0].length, r = t === "u", i = r ? e.degreeU : e.degreeV, a = r ? e.knotsU : e.knotsV, f = js(a, i, r ? o : s, n), u = Vs(a, i, f, n), l = r ? s : o, h = [], d = [];
  for (let m = 0; m < l; m++) {
    let b = 0, g = 0, x = 0, w = 0;
    for (let v = 0; v <= i; v++) {
      const M = f - i + v, [A, T] = r ? [M, m] : [m, M], y = (e.weights ? e.weights[A][T] : 1) * u[v], S = e.poles[A][T];
      b += S[0] * y, g += S[1] * y, x += S[2] * y, w += y;
    }
    h.push([b / w, g / w, x / w]), d.push(w);
  }
  const p = d.some((m) => Math.abs(m - d[0]) > 1e-12 * Math.abs(d[0]));
  return { degree: r ? e.degreeV : e.degreeU, knots: r ? [...e.knotsV] : [...e.knotsU], poles: h, weights: p ? d : null };
}
function vt(e) {
  return e.kind === "line" ? [0, 1] : e.kind === "circle" ? [e.a0, e.a1] : [e.t0, e.t1];
}
function Ue(e, t) {
  if (e.kind === "line")
    return Pe(e.p, Ee(ke(e.q, e.p), t));
  if (e.kind === "circle") {
    const n = Xe(e.n, e.x);
    return Pe(e.c, Pe(Ee(e.x, e.r * Math.cos(t)), Ee(n, e.r * Math.sin(t))));
  }
  return xm(e, t);
}
function Vl(e) {
  if (e.kind === "line")
    return 3;
  if (e.kind === "circle")
    return Math.max(5, Math.ceil((e.a1 - e.a0) / Gt * 48) + 1);
  const t = new Set(e.knots.filter((n) => n > e.t0 && n < e.t1)).size + 1;
  return Math.min(400, Math.max(9, t * Math.max(4, 2 * e.degree) + 1));
}
function Ln(e, t) {
  if (e.kind === "line")
    return { kind: "line", p: Mt(t, e.p), q: Mt(t, e.q) };
  if (e.kind === "nurbs")
    return { ...e, poles: e.poles.map((r) => Mt(t, r)) };
  const n = Ts(t);
  if (n === null)
    return Ln(Xs(e), t);
  const o = Ge(Pn(t, e.x)), s = Ge(Pn(t, Xe(e.n, e.x)));
  return { kind: "circle", c: Mt(t, e.c), n: Ge(Xe(o, s)), x: o, r: e.r * n, a0: e.a0, a1: e.a1 };
}
function Xs(e) {
  const t = e.a1 - e.a0, n = Math.max(1, Math.ceil(t / (Math.PI / 2) - 1e-9)), o = t / n, s = Math.cos(o / 2), r = Xe(e.n, e.x), i = (u, l) => Pe(e.c, Pe(Ee(e.x, l * Math.cos(u)), Ee(r, l * Math.sin(u)))), a = [], c = [], f = [0, 0, 0];
  for (let u = 0; u < n; u++) {
    const l = e.a0 + u * o;
    u === 0 && (a.push(i(l, e.r)), c.push(1)), a.push(i(l + o / 2, e.r / s)), c.push(s), a.push(i(l + o, e.r)), c.push(1), u > 0 && f.push(u / n, u / n);
  }
  return f.push(1, 1, 1), { kind: "nurbs", degree: 2, knots: f, poles: a, weights: c, t0: 0, t1: 1 };
}
function qa(e) {
  return e.kind === "nurbs" ? e : e.kind === "circle" ? Xs(e) : { kind: "nurbs", degree: 1, knots: [0, 0, 1, 1], poles: [e.p, e.q], weights: null, t0: 0, t1: 1 };
}
const vm = (e, t, n, o) => {
  const s = ke(e, t), r = Math.cos(o), i = Math.sin(o);
  return Pe(t, Pe(Pe(Ee(s, r), Ee(Xe(n, s), i)), Ee(n, Ne(n, s) * (1 - r))));
};
function Et(e, t, n) {
  switch (e.kind) {
    case "plane":
      return Pe(e.o, Pe(Ee(e.x, t), Ee(Xe(e.n, e.x), n)));
    case "cylinder": {
      const o = Xe(e.z, e.x);
      return Pe(e.o, Pe(Pe(Ee(e.x, e.r * Math.cos(t)), Ee(o, e.r * Math.sin(t))), Ee(e.z, n)));
    }
    case "cone": {
      const o = Xe(e.z, e.x), s = e.r + n * Math.tan(e.semiAngle);
      return Pe(e.o, Pe(Pe(Ee(e.x, s * Math.cos(t)), Ee(o, s * Math.sin(t))), Ee(e.z, n)));
    }
    case "sphere": {
      const o = Xe(e.z, e.x), s = e.r * Math.cos(n);
      return Pe(e.o, Pe(Pe(Ee(e.x, s * Math.cos(t)), Ee(o, s * Math.sin(t))), Ee(e.z, e.r * Math.sin(n))));
    }
    case "torus": {
      const o = Xe(e.z, e.x), s = e.major + e.minor * Math.cos(n);
      return Pe(e.o, Pe(Pe(Ee(e.x, s * Math.cos(t)), Ee(o, s * Math.sin(t))), Ee(e.z, e.minor * Math.sin(n))));
    }
    case "revolution":
      return vm(Ue(e.curve, n), e.p, e.d, t);
    case "extrusion":
      return Pe(Ue(e.curve, t), Ee(e.d, n));
    case "nurbs":
      return Mm(e, t, n);
  }
}
function rr(e) {
  switch (e.kind) {
    case "revolution": {
      const t = vt(e.curve);
      return { u: [0, Gt], v: t, periodU: Gt, periodV: Ja(e.curve) ? t[1] - t[0] : 0 };
    }
    case "extrusion": {
      const t = vt(e.curve);
      return { u: t, v: [0, 1], periodU: Ja(e.curve) ? t[1] - t[0] : 0, periodV: 0 };
    }
    case "nurbs": {
      const t = [e.knotsU[e.degreeU], e.knotsU[e.poles.length]], n = [e.knotsV[e.degreeV], e.knotsV[e.poles[0].length]], o = Math.max(1e-12, ...e.poles.flat().map((r) => Math.abs(r[0]) + Math.abs(r[1]) + Math.abs(r[2]))), s = (r) => [0, 0.25, 0.5, 0.75, 1].every((i) => {
        const a = r === "u" ? Et(e, t[0], n[0] + i * (n[1] - n[0])) : Et(e, t[0] + i * (t[1] - t[0]), n[0]), c = r === "u" ? Et(e, t[1], n[0] + i * (n[1] - n[0])) : Et(e, t[0] + i * (t[1] - t[0]), n[1]);
        return ze(a, c) <= 1e-9 * o;
      });
      return { u: t, v: n, periodU: s("u") ? t[1] - t[0] : 0, periodV: s("v") ? n[1] - n[0] : 0 };
    }
    case "torus":
      return { u: [0, Gt], v: [0, Gt], periodU: Gt, periodV: Gt };
    case "sphere":
      return { u: [0, Gt], v: [-Math.PI / 2, Math.PI / 2], periodU: Gt, periodV: 0 };
    case "cylinder":
    case "cone":
      return { u: [0, Gt], v: [-1, 1], periodU: Gt, periodV: 0 };
    case "plane":
      return { u: [-1, 1], v: [-1, 1], periodU: 0, periodV: 0 };
  }
}
function Ja(e) {
  const [t, n] = vt(e), o = Ue(e, t), s = Ue(e, n);
  return ze(o, s) <= 1e-9 * Math.max(1, Se(o));
}
function Xl(e, t, n) {
  const o = rr(e), s = 1e-6 * Math.max(1e-3, o.u[1] - o.u[0]), r = 1e-6 * Math.max(1e-3, o.v[1] - o.v[0]), i = Et(e, t, n), a = (m) => e.kind === "nurbs" ? Math.min(o.u[1], Math.max(o.u[0], m)) : m, c = (m) => e.kind === "nurbs" ? Math.min(o.v[1], Math.max(o.v[0], m)) : m, f = a(t - s), u = a(t + s), l = c(n - r), h = c(n + r), d = Ee(ke(Et(e, u, n), Et(e, f, n)), 1 / (u - f || 1)), p = Ee(ke(Et(e, t, h), Et(e, t, l)), 1 / (h - l || 1));
  return { p: i, su: d, sv: p };
}
function $m(e, t) {
  switch (e.kind) {
    case "plane": {
      const n = ke(t, e.o);
      return [Ne(n, e.x), Ne(n, Xe(e.n, e.x))];
    }
    case "cylinder":
    case "cone": {
      const n = ke(t, e.o), o = Xe(e.z, e.x);
      return [Math.atan2(Ne(n, o), Ne(n, e.x)), Ne(n, e.z)];
    }
    case "sphere": {
      const n = ke(t, e.o), o = Xe(e.z, e.x);
      return [Math.atan2(Ne(n, o), Ne(n, e.x)), Math.asin(Math.max(-1, Math.min(1, Ne(n, e.z) / e.r)))];
    }
    case "torus": {
      const n = ke(t, e.o), o = Xe(e.z, e.x), s = Ne(n, e.x), r = Ne(n, o);
      return [Math.atan2(r, s), Math.atan2(Ne(n, e.z), Math.hypot(s, r) - e.major)];
    }
    default:
      return null;
  }
}
function Em(e, t, n, o = 0) {
  const s = $m(e, t);
  if (s)
    return { u: s[0], v: s[1], gap: ze(Et(e, s[0], s[1]), t) };
  const r = rr(e), i = (f, u) => {
    for (let l = 0; l < 40; l++) {
      const { p: h, su: d, sv: p } = Xl(e, f, u), m = ke(h, t), b = Ne(d, d), g = Ne(d, p), x = Ne(p, p), w = -Ne(d, m), v = -Ne(p, m), M = b * x - g * g;
      if (!(Math.abs(M) > 1e-300))
        break;
      let A = (w * x - g * v) / M, T = (b * v - g * w) / M;
      const y = (r.u[1] - r.u[0]) / 2, S = (r.v[1] - r.v[0]) / 2;
      if (Math.abs(A) > y && (A = Math.sign(A) * y), Math.abs(T) > S && (T = Math.sign(T) * S), f += A, u += T, e.kind === "nurbs") {
        if (r.periodU) {
          for (; f < r.u[0]; )
            f += r.periodU;
          for (; f > r.u[1]; )
            f -= r.periodU;
        } else
          f = Math.min(r.u[1], Math.max(r.u[0], f));
        if (r.periodV) {
          for (; u < r.v[0]; )
            u += r.periodV;
          for (; u > r.v[1]; )
            u -= r.periodV;
        } else
          u = Math.min(r.v[1], Math.max(r.v[0], u));
      }
      if (Math.abs(A) < 1e-12 * (r.u[1] - r.u[0] + 1) && Math.abs(T) < 1e-12 * (r.v[1] - r.v[0] + 1))
        break;
    }
    return { u: f, v: u, gap: ze(Et(e, f, u), t) };
  };
  let a;
  if (n) {
    let [f, u] = n;
    if (e.kind === "nurbs") {
      if (r.periodU) {
        for (; f < r.u[0]; )
          f += r.periodU;
        for (; f > r.u[1]; )
          f -= r.periodU;
      } else
        f = Math.min(r.u[1], Math.max(r.u[0], f));
      if (r.periodV) {
        for (; u < r.v[0]; )
          u += r.periodV;
        for (; u > r.v[1]; )
          u -= r.periodV;
      } else
        u = Math.min(r.v[1], Math.max(r.v[0], u));
    }
    a = i(f, u);
  }
  const c = Math.max(1, Se(t));
  if (!a || a.gap > Math.max(o, 1e-7 * c)) {
    let u = [r.u[0], r.v[0]], l = 1 / 0;
    for (let d = 0; d <= 16; d++)
      for (let p = 0; p <= 16; p++) {
        const m = r.u[0] + (r.u[1] - r.u[0]) * d / 16, b = r.v[0] + (r.v[1] - r.v[0]) * p / 16, g = ze(Et(e, m, b), t);
        g < l && (l = g, u = [m, b]);
      }
    const h = i(u[0], u[1]);
    (!a || h.gap < a.gap) && (a = h);
  }
  return a;
}
function Sm(e, t, n = 0) {
  const o = rr(e), s = Math.max(1e-9, ...t.map((g) => ze(g, t[0]))), r = [], i = [];
  let a, c = !1, f = !1, u = 0;
  for (const g of t) {
    const x = Em(e, g, a, n);
    u = Math.max(u, x.gap);
    const { su: w, sv: v } = Xl(e, x.u, x.v);
    if (Se(Xe(w, v)) <= 1e-10 * Math.max(Se(w) * Se(v), 1e-300) || Se(w) < 1e-9 * s && o.periodU > 0 || Se(v) < 1e-9 * s && o.periodV > 0) {
      c = !0;
      continue;
    }
    let A = x.u, T = x.v;
    a && (o.periodU && (A += Math.round((a[0] - A) / o.periodU) * o.periodU), o.periodV && (T += Math.round((a[1] - T) / o.periodV) * o.periodV)), c && (r.length ? i.push(r.length) : f = !0), c = !1, r.push([A, T]), a = [A, T];
  }
  if (c && (f = !0), r.length < 3)
    return { kind: "closed", area: 0, gap: u };
  const l = r[r.length - 1][0] - r[0][0], h = r[r.length - 1][1] - r[0][1], d = o.periodU ? Math.round(l / o.periodU) : 0, p = o.periodV ? Math.round(h / o.periodV) : 0, m = i.length + (f ? 1 : 0);
  if ((d || p) && m === 1) {
    if (i.length)
      for (let g = i[0]; g < r.length; g++)
        r[g][0] -= d * o.periodU, r[g][1] -= p * o.periodV;
  } else {
    if (d && !p)
      return { kind: "wrap", along: "u", advance: Math.sign(d), across: r.reduce((g, x) => g + x[1], 0) / r.length, gap: u };
    if (p && !d)
      return { kind: "wrap", along: "v", advance: Math.sign(p), across: r.reduce((g, x) => g + x[0], 0) / r.length, gap: u };
  }
  let b = 0;
  for (let g = 0; g < r.length; g++) {
    const x = r[g], w = r[(g + 1) % r.length];
    b += x[0] * w[1] - w[0] * x[1];
  }
  return { kind: "closed", area: b / 2, gap: u };
}
function rt(e) {
  if (!Number.isFinite(e))
    throw new Error("non-finite number in STEP output");
  if (Object.is(e, -0) || e === 0)
    return "0.";
  let t = String(e).toUpperCase();
  if (!t.includes(".")) {
    const n = t.indexOf("E");
    t = n < 0 ? t + "." : t.slice(0, n) + "." + t.slice(n);
  }
  return t;
}
const xr = (e) => `'${e.replace(/[^\x20-\x7e]/g, "_").replace(/\\/g, "\\\\").replace(/'/g, "''")}'`, Mr = (e) => e ? ".T." : ".F.";
function vr(e) {
  const t = [], n = [];
  for (const o of e)
    t.length && o === t[t.length - 1] ? n[n.length - 1]++ : (t.push(o), n.push(1));
  return { values: t, mults: n };
}
function Tm(e, t) {
  const n = [];
  let o = 1;
  const s = (I) => {
    const k = o++;
    return n.push(`#${k}=${I};`), k;
  }, r = (I) => `#${I}`, i = (I) => s(`CARTESIAN_POINT('',(${I.map(rt).join(",")}))`), a = (I) => {
    const k = Ge(I);
    return s(`DIRECTION('',(${k.map(rt).join(",")}))`);
  }, c = (I, k, _) => s(`AXIS2_PLACEMENT_3D('',${r(i(I))},${r(a(k))},${r(a(_))})`), f = s("APPLICATION_CONTEXT('core data for automotive mechanical design processes')");
  s(`APPLICATION_PROTOCOL_DEFINITION('international standard','automotive_design',2000,${r(f)})`);
  const u = s(`PRODUCT_CONTEXT('',${r(f)},'mechanical')`), l = s(`PRODUCT('iges','iges','',(${r(u)}))`);
  s(`PRODUCT_RELATED_PRODUCT_CATEGORY('part',$,(${r(l)}))`);
  const h = s(`PRODUCT_DEFINITION_FORMATION('','',${r(l)})`), d = s(`PRODUCT_DEFINITION_CONTEXT('part definition',${r(f)},'design')`), p = s(`PRODUCT_DEFINITION('design','',${r(h)},${r(d)})`), m = s(`PRODUCT_DEFINITION_SHAPE('','',${r(p)})`), b = s("(LENGTH_UNIT() NAMED_UNIT(*) SI_UNIT(.MILLI.,.METRE.))"), g = s("(NAMED_UNIT(*) PLANE_ANGLE_UNIT() SI_UNIT($,.RADIAN.))"), x = s("(NAMED_UNIT(*) SI_UNIT($,.STERADIAN.) SOLID_ANGLE_UNIT())"), w = s(`UNCERTAINTY_MEASURE_WITH_UNIT(LENGTH_MEASURE(1.E-7),${r(b)},'distance_accuracy_value','confusion accuracy')`), v = s(`(GEOMETRIC_REPRESENTATION_CONTEXT(3) GLOBAL_UNCERTAINTY_ASSIGNED_CONTEXT((${r(w)})) GLOBAL_UNIT_ASSIGNED_CONTEXT((${r(b)},${r(g)},${r(x)})) REPRESENTATION_CONTEXT('Context #1','3D Context with UNIT and UNCERTAINTY'))`), M = c([0, 0, 0], [0, 0, 1], [1, 0, 0]), A = (I) => {
    if (I.kind === "line") {
      const F = [I.q[0] - I.p[0], I.q[1] - I.p[1], I.q[2] - I.p[2]], D = Se(F);
      return s(`LINE('',${r(i(I.p))},${r(s(`VECTOR('',${r(a(F))},${rt(D)})`))})`);
    }
    if (I.kind === "circle")
      return s(`CIRCLE('',${r(c(I.c, I.n, I.x))},${rt(I.r)})`);
    const k = I.poles.map((F) => r(i(F))).join(","), { values: _, mults: N } = vr(I.knots);
    return I.weights ? s(`(BOUNDED_CURVE() B_SPLINE_CURVE(${I.degree},(${k}),.UNSPECIFIED.,.F.,.F.) B_SPLINE_CURVE_WITH_KNOTS((${N.join(",")}),(${_.map(rt).join(",")}),.UNSPECIFIED.) CURVE() GEOMETRIC_REPRESENTATION_ITEM() RATIONAL_B_SPLINE_CURVE((${I.weights.map(rt).join(",")})) REPRESENTATION_ITEM(''))`) : s(`B_SPLINE_CURVE_WITH_KNOTS('',${I.degree},(${k}),.UNSPECIFIED.,.F.,.F.,(${N.join(",")}),(${_.map(rt).join(",")}),.UNSPECIFIED.)`);
  }, T = (I) => {
    switch (I.kind) {
      case "plane":
        return s(`PLANE('',${r(c(I.o, I.n, I.x))})`);
      case "cylinder":
        return s(`CYLINDRICAL_SURFACE('',${r(c(I.o, I.z, I.x))},${rt(I.r)})`);
      case "cone":
        return s(`CONICAL_SURFACE('',${r(c(I.o, I.z, I.x))},${rt(I.r)},${rt(I.semiAngle)})`);
      case "sphere":
        return s(`SPHERICAL_SURFACE('',${r(c(I.o, I.z, I.x))},${rt(I.r)})`);
      case "torus":
        return s(`TOROIDAL_SURFACE('',${r(c(I.o, I.z, I.x))},${rt(I.major)},${rt(I.minor)})`);
      case "revolution":
        return s(`SURFACE_OF_REVOLUTION('',${r(A(I.curve))},${r(s(`AXIS1_PLACEMENT('',${r(i(I.p))},${r(a(I.d))})`))})`);
      case "extrusion":
        return s(`SURFACE_OF_LINEAR_EXTRUSION('',${r(A(I.curve))},${r(s(`VECTOR('',${r(a(I.d))},${rt(Se(I.d))})`))})`);
      case "nurbs": {
        const k = `(${I.poles.map((D) => `(${D.map((B) => r(i(B))).join(",")})`).join(",")})`, _ = vr(I.knotsU), N = vr(I.knotsV), F = `(${_.mults.join(",")}),(${N.mults.join(",")}),(${_.values.map(rt).join(",")}),(${N.values.map(rt).join(",")})`;
        return I.weights ? s(`(BOUNDED_SURFACE() B_SPLINE_SURFACE(${I.degreeU},${I.degreeV},${k},.UNSPECIFIED.,.F.,.F.,.F.) B_SPLINE_SURFACE_WITH_KNOTS(${F},.UNSPECIFIED.) GEOMETRIC_REPRESENTATION_ITEM() RATIONAL_B_SPLINE_SURFACE((${I.weights.map((D) => `(${D.map(rt).join(",")})`).join(",")})) REPRESENTATION_ITEM('') SURFACE())`) : s(`B_SPLINE_SURFACE_WITH_KNOTS('',${I.degreeU},${I.degreeV},${k},.UNSPECIFIED.,.F.,.F.,.F.,${F},.UNSPECIFIED.)`);
      }
    }
  }, y = /* @__PURE__ */ new Map(), S = /* @__PURE__ */ new Map(), E = (I) => {
    let k = y.get(I);
    return k === void 0 && (k = s(`VERTEX_POINT('',${r(i(e.vertices[I].point))})`), y.set(I, k)), k;
  }, P = (I) => {
    let k = S.get(I);
    if (k === void 0) {
      const _ = e.edges[I];
      k = s(`EDGE_CURVE('',${r(E(_.start))},${r(E(_.end))},${r(A(_.curve))},.T.)`), S.set(I, k);
    }
    return k;
  }, C = (I) => {
    const k = I.faces.map((_) => {
      const N = T(_.surface), F = _.bounds.map((D) => {
        const B = D.edges.map((j) => s(`ORIENTED_EDGE('',*,*,${r(P(j.edge))},${Mr(j.sense)})`)), X = s(`EDGE_LOOP('',(${B.map(r).join(",")}))`);
        return s(`${D.outer ? "FACE_OUTER_BOUND" : "FACE_BOUND"}('',${r(X)},${Mr(D.orientation)})`);
      });
      return s(`ADVANCED_FACE('',(${F.map(r).join(",")}),${r(N)},${Mr(_.sameSense)})`);
    });
    return s(`CLOSED_SHELL('',(${k.map(r).join(",")}))`);
  }, R = e.bodies.map((I) => {
    const k = C(I.shell);
    if (!I.voids.length)
      return s(`MANIFOLD_SOLID_BREP(${xr(I.name)},${r(k)})`);
    const _ = I.voids.map((N) => s(`ORIENTED_CLOSED_SHELL('',*,${r(C(N))},.F.)`));
    return s(`BREP_WITH_VOIDS(${xr(I.name)},${r(k)},(${_.map(r).join(",")}))`);
  }), O = s(`ADVANCED_BREP_SHAPE_REPRESENTATION('iges',(${[M, ...R].map(r).join(",")}),${r(v)})`);
  return s(`SHAPE_DEFINITION_REPRESENTATION(${r(m)},${r(O)})`), [
    "ISO-10303-21;",
    "HEADER;",
    "FILE_DESCRIPTION(('CrispCAD IGES import'),'2;1');",
    `FILE_NAME(${xr(t)},'',(''),(''),'CrispCAD IGES reader','','');`,
    "FILE_SCHEMA(('AUTOMOTIVE_DESIGN { 1 0 10303 214 1 1 1 1 }'));",
    "ENDSEC;",
    "DATA;",
    ...n,
    "ENDSEC;",
    "END-ISO-10303-21;",
    ""
  ].join(`
`);
}
const Bn = 64, As = 2e4, ti = 1e3, jt = 25e4, $r = 16, Qa = 64 * 1024 * 1024, Hl = {
  0: "null entity",
  100: "circular arc",
  102: "composite curve",
  104: "conic arc",
  106: "copious data",
  108: "plane",
  110: "line",
  112: "parametric spline curve",
  114: "parametric spline surface",
  116: "point",
  118: "ruled surface",
  120: "surface of revolution",
  122: "tabulated cylinder",
  123: "direction",
  124: "transformation matrix",
  125: "flash",
  126: "rational B-spline curve",
  128: "rational B-spline surface",
  130: "offset curve",
  132: "connect point",
  134: "node",
  136: "finite element",
  138: "nodal displacement and rotation",
  140: "offset surface",
  141: "boundary",
  142: "curve on a parametric surface",
  143: "bounded surface",
  144: "trimmed surface",
  146: "nodal results",
  148: "element results",
  150: "block",
  152: "right angular wedge",
  154: "right circular cylinder",
  156: "right circular cone frustum",
  158: "sphere",
  160: "torus",
  162: "solid of revolution",
  164: "solid of linear extrusion",
  168: "ellipsoid",
  180: "boolean tree",
  182: "selected component",
  184: "solid assembly",
  186: "manifold solid B-rep object",
  190: "plane surface",
  192: "right circular cylindrical surface",
  194: "right circular conical surface",
  196: "spherical surface",
  198: "toroidal surface",
  202: "angular dimension",
  204: "curve dimension",
  206: "diameter dimension",
  208: "flag note",
  210: "general label",
  212: "general note",
  213: "new general note",
  214: "leader (arrow)",
  216: "linear dimension",
  218: "ordinate dimension",
  220: "point dimension",
  222: "radius dimension",
  228: "general symbol",
  230: "sectioned area",
  302: "associativity definition",
  304: "line font definition",
  306: "macro definition",
  308: "subfigure definition",
  310: "text font definition",
  312: "text display template",
  314: "color definition",
  316: "units data",
  320: "network subfigure definition",
  322: "attribute table definition",
  402: "associativity instance",
  404: "drawing",
  406: "property",
  408: "singular subfigure instance",
  410: "view",
  412: "rectangular array subfigure instance",
  414: "circular array subfigure instance",
  416: "external reference",
  418: "nodal load/constraint",
  420: "network subfigure instance",
  422: "attribute table instance",
  430: "solid instance",
  502: "vertex list",
  504: "edge list",
  508: "loop",
  510: "face",
  514: "shell"
}, Am = {
  0: "Null-Entität",
  100: "Kreisbogen",
  102: "zusammengesetzte Kurve",
  104: "Kegelschnittbogen",
  106: "Copious Data",
  108: "Ebene",
  110: "Linie",
  112: "parametrische Spline-Kurve",
  114: "parametrische Spline-Fläche",
  116: "Punkt",
  118: "Regelfläche",
  120: "Rotationsfläche",
  122: "tabellierter Zylinder",
  123: "Richtung",
  124: "Transformationsmatrix",
  125: "Flash",
  126: "rationale B-Spline-Kurve",
  128: "rationale B-Spline-Fläche",
  130: "Offsetkurve",
  132: "Verbindungspunkt",
  134: "Knoten",
  136: "finites Element",
  138: "Knotenverschiebung und -drehung",
  140: "Offsetfläche",
  141: "Rand",
  142: "Kurve auf einer parametrischen Fläche",
  143: "begrenzte Fläche",
  144: "getrimmte Fläche",
  146: "Knotenergebnisse",
  148: "Elementergebnisse",
  150: "Quader",
  152: "rechtwinkliger Keil",
  154: "gerader Kreiszylinder",
  156: "gerader Kreiskegelstumpf",
  158: "Kugel",
  160: "Torus",
  162: "Rotationskörper",
  164: "Extrusionskörper",
  168: "Ellipsoid",
  180: "boolescher Baum",
  182: "ausgewählte Komponente",
  184: "Körperbaugruppe",
  186: "B-Rep-Volumenkörper (Manifold Solid)",
  190: "ebene Fläche",
  192: "gerade Kreiszylinderfläche",
  194: "gerade Kreiskegelfläche",
  196: "Kugelfläche",
  198: "Torusfläche",
  202: "Winkelmaß",
  204: "Kurvenmaß",
  206: "Durchmessermaß",
  208: "Fahnennotiz",
  210: "allgemeine Beschriftung",
  212: "allgemeine Notiz",
  213: "neue allgemeine Notiz",
  214: "Hinweislinie (Pfeil)",
  216: "Längenmaß",
  218: "Ordinatenmaß",
  220: "Punktmaß",
  222: "Radiusmaß",
  228: "allgemeines Symbol",
  230: "Schnittfläche",
  302: "Assoziativitätsdefinition",
  304: "Linienartdefinition",
  306: "Makrodefinition",
  308: "Unterfigur-Definition",
  310: "Schriftdefinition",
  312: "Textanzeigevorlage",
  314: "Farbdefinition",
  316: "Einheitendaten",
  320: "Netzwerk-Unterfigur-Definition",
  322: "Attributtabellendefinition",
  402: "Assoziativitätsinstanz",
  404: "Zeichnung",
  406: "Eigenschaft",
  408: "einzelne Unterfigur-Instanz",
  410: "Ansicht",
  412: "rechteckige Unterfigur-Anordnung",
  414: "kreisförmige Unterfigur-Anordnung",
  416: "externer Verweis",
  418: "Knotenlast/-randbedingung",
  420: "Netzwerk-Unterfigur-Instanz",
  422: "Attributtabelleninstanz",
  430: "Körperinstanz",
  502: "Eckpunktliste",
  504: "Kantenliste",
  508: "Schleife",
  510: "Fläche",
  514: "Schale"
}, Kl = (e) => (Wf() === "de" ? Am[e] : Hl[e]) ?? $("unknown entity"), oe = (e) => $`entity ${e.type} (${Kl(e.type)}) at directory entry ${e.de}`, Im = /* @__PURE__ */ new Set([100, 102, 104, 106, 110, 112, 116, 123, 126, 130, 142]), km = /* @__PURE__ */ new Set([108, 114, 118, 120, 122, 128, 143, 144, 190, 192, 194, 196, 198]), Nm = { 1: "#000000", 2: "#ff0000", 3: "#00ff00", 4: "#0000ff", 5: "#ffff00", 6: "#ff00ff", 7: "#00ffff", 8: "#ffffff" }, xt = (e, t) => {
  const [n, o] = vt(e.curve);
  return Ue(e.curve, e.reversed ? o + (n - o) * t : n + (o - n) * t);
}, ni = (e) => ({ curve: e.curve, reversed: !e.reversed });
function Wl(e, t) {
  const n = jl(e);
  return new Pm(n, t).run();
}
class Pm {
  constructor(t, n) {
    Ve(this, "file");
    Ve(this, "fileName");
    Ve(this, "unit");
    Ve(this, "used", /* @__PURE__ */ new Set());
    Ve(this, "matrices", /* @__PURE__ */ new Map());
    Ve(this, "instances", 0);
    Ve(this, "notes", []);
    this.file = t, this.fileName = n, this.unit = wm(t.global.unitMm / t.global.modelScale);
  }
  // ------------------------------------------------------------ parameters
  params(t) {
    return this.file.parameters(t);
  }
  num(t, n, o, s) {
    const r = n[o];
    if (!r || r.text === "") {
      if (s !== void 0)
        return s;
      throw new Y($`The IGES file is malformed: ${oe(t)} is missing parameter ${o + 1}.`);
    }
    const i = Uo(r.text);
    if (!Number.isFinite(i) || r.string)
      throw new Y($`The IGES file is malformed: parameter ${o + 1} of ${oe(t)} is not a number.`);
    return i;
  }
  int(t, n, o, s) {
    const r = this.num(t, n, o, s);
    if (!Number.isInteger(r))
      throw new Y($`The IGES file is malformed: parameter ${o + 1} of ${oe(t)} is not an integer.`);
    return r;
  }
  count(t, n, o, s) {
    const r = this.int(t, n, o);
    if (r < 0 || r > s)
      throw new Y($`The IGES file is malformed: parameter ${o + 1} of ${oe(t)} is out of range.`);
    return r;
  }
  ref(t, n, o) {
    const s = Math.abs(this.int(t, n, o)), r = this.file.entity(s);
    if (!r)
      throw new Y($`The IGES file is malformed: ${oe(t)} points to directory entry ${s}, which does not exist.`);
    return r;
  }
  point(t, n, o) {
    return [this.num(t, n, o), this.num(t, n, o + 1), this.num(t, n, o + 2)];
  }
  unsupported(t, n) {
    throw new Y($`${oe(t)}: ${n}`, "unsupported");
  }
  // ------------------------------------------------------------ placement
  /** The entity's own transformation (its 124 chain), definition space → parent space. */
  matrix(t, n = 0) {
    if (!t.transform)
      return yr;
    const o = this.matrices.get(t.de);
    if (o)
      return o;
    if (n > $r)
      throw new Y($`The IGES file is malformed: the transformation matrices of ${oe(t)} are nested too deep or form a cycle.`);
    const s = this.file.entity(t.transform);
    if (!s || s.type !== 124)
      throw new Y($`The IGES file is malformed: ${oe(t)} names directory entry ${t.transform} as its transformation, which is not a transformation matrix (124).`);
    this.used.add(s.de);
    const r = this.params(s), i = Array.from({ length: 12 }, (f, u) => this.num(s, r, u)), a = { m: [i[0], i[1], i[2], i[4], i[5], i[6], i[8], i[9], i[10]], t: [i[3], i[7], i[11]] };
    if (!a.m.every(Number.isFinite) || Math.abs(a.m[0] * (a.m[4] * a.m[8] - a.m[5] * a.m[7]) - a.m[1] * (a.m[3] * a.m[8] - a.m[5] * a.m[6]) + a.m[2] * (a.m[3] * a.m[7] - a.m[4] * a.m[6])) < 1e-12)
      throw new Y($`${oe(s)} is singular, so the geometry it places cannot be read.`, "unsupported");
    const c = fs(this.matrix(s, n + 1), a);
    return this.matrices.set(t.de, c), c;
  }
  place(t, n) {
    return this.used.add(n.de), fs(t, this.matrix(n));
  }
  // ------------------------------------------------------------ curves
  /** The curve entity as segments in parent space, in the order and direction it runs. */
  curve(t, n, o = 0) {
    if (o > $r)
      throw new Y($`The IGES file is malformed: composite curves are nested too deep or form a cycle at ${oe(t)}.`);
    const s = this.place(n, t), r = this.params(t);
    switch (t.type) {
      case 110:
        return t.form !== 0 && this.unsupported(t, $("an unbounded line cannot bound a face.")), [{ curve: { kind: "line", p: Mt(s, this.point(t, r, 0)), q: Mt(s, this.point(t, r, 3)) }, reversed: !1 }];
      case 100: {
        const i = this.num(t, r, 0), a = [this.num(t, r, 1), this.num(t, r, 2), i], c = [this.num(t, r, 3), this.num(t, r, 4), i], f = [this.num(t, r, 5), this.num(t, r, 6), i], u = ze(a, c);
        if (!(u > 0))
          throw new Y($`The IGES file is malformed: ${oe(t)} has zero radius.`);
        const l = Ge(ke(c, a)), h = Xe([0, 0, 1], l), d = ke(f, a);
        let p = Math.atan2(Ne(d, h), Ne(d, l));
        return p <= 1e-12 && (p += 2 * Math.PI), [{ curve: Ln({ kind: "circle", c: a, n: [0, 0, 1], x: l, r: u, a0: 0, a1: p }, s), reversed: !1 }];
      }
      case 104:
        return [{ curve: Ln(this.conicArc(t, r), s), reversed: !1 }];
      case 112:
        return [{ curve: Ln(this.parametricSplineCurve(t, r), s), reversed: !1 }];
      case 126:
        return [{ curve: Ln(this.bsplineCurve(t, r), s), reversed: !1 }];
      case 102: {
        const i = this.count(t, r, 0, 1e5), a = [];
        for (let c = 0; c < i; c++)
          a.push(...this.curve(this.ref(t, r, 1 + c), s, o + 1));
        return a;
      }
      case 106: {
        const i = this.int(t, r, 0), a = this.count(t, r, 1, 1e6);
        [11, 12, 13, 63].includes(t.form) || this.unsupported(t, $("copious data that is a set of points, not a polyline, cannot bound a face."));
        const c = [];
        if (i === 1) {
          const u = this.num(t, r, 2);
          for (let l = 0; l < a; l++)
            c.push([this.num(t, r, 3 + 2 * l), this.num(t, r, 4 + 2 * l), u]);
        } else if (i === 2)
          for (let u = 0; u < a; u++)
            c.push(this.point(t, r, 2 + 3 * u));
        else if (i === 3)
          for (let u = 0; u < a; u++)
            c.push(this.point(t, r, 2 + 6 * u));
        else
          throw new Y($`The IGES file is malformed: ${oe(t)} has an unknown interpretation flag.`);
        t.form === 63 && c.length > 1 && ze(c[0], c[c.length - 1]) > 0 && c.push(c[0]);
        const f = [];
        for (let u = 0; u + 1 < c.length; u++)
          ze(c[u], c[u + 1]) > 0 && f.push({ curve: { kind: "line", p: Mt(s, c[u]), q: Mt(s, c[u + 1]) }, reversed: !1 });
        return f;
      }
      case 142:
        return this.int(t, r, 3, 0) || this.unsupported(t, $("the curve on a surface has no model-space curve.")), this.curve(this.ref(t, r, 3), s, o + 1);
      default:
        return this.unsupported(t, $("this curve type is not supported."));
    }
  }
  bsplineCurve(t, n) {
    const o = this.int(t, n, 0), s = this.int(t, n, 1);
    if (o < 1 || s < 1 || s > 25 || o + 1 > jt || s > o)
      throw new Y(o + 1 > jt ? $`${oe(t)} has more than ${jt} control points.` : $`The IGES file is malformed: ${oe(t)} has an invalid degree or control point count.`, o + 1 > jt ? "unsupported" : "invalid-input");
    const r = this.int(t, n, 4, 0) === 1;
    let i = 6;
    const a = [];
    for (let d = 0; d < o + s + 2; d++)
      a.push(this.num(t, n, i++));
    const c = [];
    for (let d = 0; d <= o; d++)
      c.push(this.num(t, n, i++));
    const f = [];
    for (let d = 0; d <= o; d++)
      f.push(this.point(t, n, i)), i += 3;
    const u = this.num(t, n, i), l = this.num(t, n, i + 1);
    if (this.checkKnots(t, a), c.some((d) => !(d > 0)))
      throw new Y($`The IGES file is malformed: ${oe(t)} has a weight that is not positive.`);
    if (!(l > u) || u < a[s] - 1e-9 * Math.abs(a[s] || 1) || l > a[o + 1] + 1e-9 * Math.abs(a[o + 1] || 1))
      throw new Y($`The IGES file is malformed: ${oe(t)} has a parameter range outside its knots.`);
    const h = !r && c.some((d) => Math.abs(d - c[0]) > 1e-12 * c[0]);
    return { kind: "nurbs", degree: s, knots: a, poles: f, weights: h ? c : null, t0: Math.max(u, a[s]), t1: Math.min(l, a[o + 1]) };
  }
  /** Entity 104 (conic arc): A x² + B xy + C y² + D x + E y + F = 0 in z = ZT from (X1,Y1) to (X2,Y2),
   * converted exactly to a rational quadratic NURBS curve (clean-room IGES 5.3 analytic conic math). */
  conicArc(t, n) {
    const o = this.num(t, n, 0), s = this.num(t, n, 1), r = this.num(t, n, 2), i = this.num(t, n, 3), a = this.num(t, n, 4), c = this.num(t, n, 5), f = this.num(t, n, 6), u = this.num(t, n, 7), l = this.num(t, n, 8), h = this.num(t, n, 9), d = this.num(t, n, 10), p = s * s - 4 * o * r, m = Math.max(Math.abs(o), Math.abs(s), Math.abs(r), 1);
    if (t.form === 1 || t.form === 0 && p < -1e-12 * m * m) {
      const fe = Math.abs(s) > 1e-14 || Math.abs(o - r) > 1e-14 ? 0.5 * Math.atan2(s, o - r) : 0, z = Math.cos(fe), G = Math.sin(fe), te = o * z * z + s * z * G + r * G * G, q = o * G * G - s * z * G + r * z * z, ie = i * z + a * G, xe = -i * G + a * z;
      if (Math.abs(te) < 1e-14 || Math.abs(q) < 1e-14 || te * q <= 0)
        throw new Y($`The IGES file is malformed: ${oe(t)} is a degenerate ellipse.`);
      const Ie = -ie / (2 * te), je = -xe / (2 * q), Le = c - te * Ie * Ie - q * je * je, Z = -Le / te, ee = -Le / q;
      if (!(Z > 0 && ee > 0))
        throw new Y($`The IGES file is malformed: ${oe(t)} has non-positive ellipse axes.`);
      const pe = Math.sqrt(Z), le = Math.sqrt(ee), $e = (kt, Fn) => [kt * z + Fn * G - Ie, -kt * G + Fn * z - je], De = (kt, Fn) => {
        const os = kt + Ie, ko = Fn + je;
        return [os * z - ko * G, os * G + ko * z, f];
      }, [ce, We] = $e(u, l), [he, at] = $e(h, d), pt = Math.atan2(We / le, ce / pe);
      let st = Math.atan2(at / le, he / pe) - pt;
      st <= 1e-12 && (st += 2 * Math.PI);
      const Ye = Math.max(1, Math.ceil(st / (Math.PI / 2))), H = st / Ye, se = Math.cos(H / 2), _e = [], vn = [], Io = [0, 0, 0], ns = (kt) => De(pe * Math.cos(kt), le * Math.sin(kt));
      _e.push(ns(pt)), vn.push(1);
      for (let kt = 0; kt < Ye; kt++) {
        const Fn = pt + kt * H, os = Fn + H, ko = Fn + H / 2;
        _e.push(De(pe * Math.cos(ko) / se, le * Math.sin(ko) / se), ns(os)), vn.push(se, 1);
        const ar = (kt + 1) / Ye;
        Io.push(ar, ar), kt === Ye - 1 && Io.push(ar);
      }
      return { kind: "nurbs", degree: 2, knots: Io, poles: _e, weights: vn, t0: 0, t1: 1 };
    }
    const b = (fe, z) => [2 * o * fe + s * z + i, s * fe + 2 * r * z + a], g = b(u, l), x = b(h, d), w = -g[1], v = g[0], M = -x[1], A = x[0], T = w * A - v * M;
    if (Math.abs(T) < 1e-14)
      throw new Y($`The IGES file is malformed: ${oe(t)} has parallel endpoint tangents.`);
    const y = h - u, S = d - l, E = (y * A - S * M) / T, P = u + E * w, C = l + E * v, R = [u, l, f], O = [P, C, f], I = [h, d, f];
    if (t.form === 3 || t.form === 0 && Math.abs(p) <= 1e-12 * m * m)
      return { kind: "nurbs", degree: 2, knots: [0, 0, 0, 1, 1, 1], poles: [R, O, I], weights: null, t0: 0, t1: 1 };
    const k = (u + h) / 2, _ = (l + d) / 2, N = P - k, F = C - _, D = o * N * N + s * N * F + r * F * F, B = 2 * o * k * N + s * (k * F + _ * N) + 2 * r * _ * F + i * N + a * F, X = o * k * k + s * k * _ + r * _ * _ + i * k + a * _ + c, j = B * B - 4 * D * X;
    if (!(j >= 0) || Math.abs(D) < 1e-14)
      throw new Y($`The IGES file is malformed: ${oe(t)} is a degenerate hyperbola.`);
    const V = Math.sqrt(j), J = (-B + V) / (2 * D), ne = (-B - V) / (2 * D), Q = [J, ne].find((fe) => fe > 1e-9 && fe < 1 - 1e-9);
    if (Q === void 0)
      throw new Y($`The IGES file is malformed: ${oe(t)} has endpoints on different hyperbola branches.`);
    const be = Q / (1 - Q);
    return { kind: "nurbs", degree: 2, knots: [0, 0, 0, 1, 1, 1], poles: [R, O, I], weights: [1, be, 1], t0: 0, t1: 1 };
  }
  /** Entity 112 (parametric spline curve): piecewise cubic polynomials converted exactly to degree-3 NURBS. */
  parametricSplineCurve(t, n) {
    const o = this.count(t, n, 3, 1e5);
    if (3 * o + 1 > jt)
      throw new Y($`${oe(t)} has more than ${jt} control points.`, "unsupported");
    const s = [];
    for (let c = 0; c <= o; c++)
      s.push(this.num(t, n, 4 + c));
    for (let c = 1; c <= o; c++)
      if (!(s[c] > s[c - 1]))
        throw new Y($`The IGES file is malformed: the breakpoints of ${oe(t)} must strictly increase.`);
    const r = [], i = [s[0], s[0], s[0], s[0]];
    let a = 5 + o;
    for (let c = 0; c < o; c++) {
      const f = s[c + 1] - s[c], u = f * f, l = u * f, h = this.num(t, n, a++), d = this.num(t, n, a++), p = this.num(t, n, a++), m = this.num(t, n, a++), b = this.num(t, n, a++), g = this.num(t, n, a++), x = this.num(t, n, a++), w = this.num(t, n, a++), v = this.num(t, n, a++), M = this.num(t, n, a++), A = this.num(t, n, a++), T = this.num(t, n, a++), y = [h, b, v], S = [h + d * f / 3, b + g * f / 3, v + M * f / 3], E = [h + 2 * d * f / 3 + p * u / 3, b + 2 * g * f / 3 + x * u / 3, v + 2 * M * f / 3 + A * u / 3], P = [h + d * f + p * u + m * l, b + g * f + x * u + w * l, v + M * f + A * u + T * l];
      c === 0 && r.push(y), r.push(S, E, P), i.push(s[c + 1], s[c + 1], s[c + 1]), c === o - 1 && i.push(s[c + 1]);
    }
    return { kind: "nurbs", degree: 3, knots: i, poles: r, weights: null, t0: s[0], t1: s[o] };
  }
  /** Entity 114 (parametric spline surface): piecewise bicubic polynomials converted exactly to degree-(3,3) NURBS. */
  parametricSplineSurface(t, n, o) {
    const s = this.count(t, n, 2, 1e4), r = this.count(t, n, 3, 1e4);
    if ((3 * s + 1) * (3 * r + 1) > jt)
      throw new Y($`${oe(t)} has more than ${jt} control points.`, "unsupported");
    const i = [], a = [];
    let c = 4;
    for (let w = 0; w <= s; w++)
      i.push(this.num(t, n, c++));
    for (let w = 0; w <= r; w++)
      a.push(this.num(t, n, c++));
    for (let w = 1; w <= s; w++)
      if (!(i[w] > i[w - 1]))
        throw new Y($`The IGES file is malformed: the U breakpoints of ${oe(t)} must strictly increase.`);
    for (let w = 1; w <= r; w++)
      if (!(a[w] > a[w - 1]))
        throw new Y($`The IGES file is malformed: the V breakpoints of ${oe(t)} must strictly increase.`);
    const f = [[1, 0, 0, 0], [1, 1 / 3, 0, 0], [1, 2 / 3, 1 / 3, 0], [1, 1, 1, 1]], u = Array.from({ length: 3 * s + 1 }, () => Array.from({ length: 3 * r + 1 }, () => [0, 0, 0])), l = c;
    for (let w = 0; w < s; w++) {
      const v = i[w + 1] - i[w], M = [1, v, v * v, v * v * v];
      for (let A = 0; A < r; A++) {
        const T = a[A + 1] - a[A], y = [1, T, T * T, T * T * T], S = l + (w * (r + 1) + A) * 48, E = (O) => {
          const I = S + O * 16, k = Array.from({ length: 4 }, () => [0, 0, 0, 0]);
          for (let N = 0; N < 4; N++)
            for (let F = 0; F < 4; F++)
              k[F][N] = this.num(t, n, I + N * 4 + F) * M[F] * y[N];
          const _ = Array.from({ length: 4 }, () => [0, 0, 0, 0]);
          for (let N = 0; N < 4; N++)
            for (let F = 0; F < 4; F++) {
              let D = 0;
              for (let B = 0; B < 4; B++)
                for (let X = 0; X < 4; X++)
                  D += f[N][B] * k[B][X] * f[F][X];
              _[N][F] = D;
            }
          return _;
        }, P = E(0), C = E(1), R = E(2);
        for (let O = 0; O < 4; O++)
          for (let I = 0; I < 4; I++)
            u[w * 3 + O][A * 3 + I] = Mt(o, [P[O][I], C[O][I], R[O][I]]);
      }
    }
    const h = [i[0], i[0], i[0], i[0]], d = [a[0], a[0], a[0], a[0]];
    for (let w = 1; w <= s; w++)
      h.push(i[w], i[w], i[w]), w === s && h.push(i[w]);
    for (let w = 1; w <= r; w++)
      d.push(a[w], a[w], a[w]), w === r && d.push(a[w]);
    const p = { kind: "nurbs", degreeU: 3, degreeV: 3, knotsU: h, knotsV: d, poles: u, weights: null }, m = i[0], b = i[s], g = a[0], x = a[r];
    return { surface: p, boundary: () => {
      const w = (v, M, A, T) => ({ curve: { kind: "nurbs", ...us(p, v, M), t0: Math.min(A, T), t1: Math.max(A, T) }, reversed: A > T });
      return [w("v", g, m, b), w("u", b, g, x), w("v", x, b, m), w("u", m, x, g)];
    } };
  }
  checkKnots(t, n) {
    for (let o = 1; o < n.length; o++)
      if (!(n[o] >= n[o - 1]))
        throw new Y($`The IGES file is malformed: the knots of ${oe(t)} decrease.`);
  }
  /** The one curve a surface is built from; `refusal` says which one is composite. */
  single(t, n, o) {
    n.length !== 1 && this.unsupported(t, o);
    const s = n[0];
    return s.reversed ? oi(s.curve) : s.curve;
  }
  // ------------------------------------------------------------ surfaces
  /** The surface entity in parent space, and its natural boundary (when it has one). */
  surface(t, n) {
    const o = this.place(n, t), s = this.params(t);
    switch (t.type) {
      case 128: {
        const r = this.int(t, s, 0), i = this.int(t, s, 1), a = this.int(t, s, 2), c = this.int(t, s, 3);
        if (r < 1 || i < 1 || a < 1 || c < 1 || a > 25 || c > 25 || a > r || c > i)
          throw new Y($`The IGES file is malformed: ${oe(t)} has an invalid degree or control point count.`);
        if ((r + 1) * (i + 1) > jt)
          throw new Y($`${oe(t)} has more than ${jt} control points.`, "unsupported");
        const f = this.int(t, s, 6, 0) === 1;
        let u = 9;
        const l = [], h = [];
        for (let S = 0; S < r + a + 2; S++)
          l.push(this.num(t, s, u++));
        for (let S = 0; S < i + c + 2; S++)
          h.push(this.num(t, s, u++));
        this.checkKnots(t, l), this.checkKnots(t, h);
        const d = Array.from({ length: r + 1 }, () => []), p = Array.from({ length: r + 1 }, () => []);
        for (let S = 0; S <= i; S++)
          for (let E = 0; E <= r; E++)
            d[E][S] = this.num(t, s, u++);
        for (let S = 0; S <= i; S++)
          for (let E = 0; E <= r; E++)
            p[E][S] = Mt(o, this.point(t, s, u)), u += 3;
        if (d.flat().some((S) => !(S > 0)))
          throw new Y($`The IGES file is malformed: ${oe(t)} has a weight that is not positive.`);
        const m = this.num(t, s, u, l[a]), b = this.num(t, s, u + 1, l[r + 1]), g = this.num(t, s, u + 2, h[c]), x = this.num(t, s, u + 3, h[i + 1]), w = !f && d.flat().some((S) => Math.abs(S - d[0][0]) > 1e-12 * d[0][0]), v = { kind: "nurbs", degreeU: a, degreeV: c, knotsU: l, knotsV: h, poles: p, weights: w ? d : null }, M = Math.max(m, l[a]), A = Math.min(b, l[r + 1]), T = Math.max(g, h[c]), y = Math.min(x, h[i + 1]);
        if (!(A > M && y > T))
          throw new Y($`The IGES file is malformed: ${oe(t)} has an empty parameter range.`);
        return { surface: v, boundary: () => {
          const S = (E, P, C, R) => ({ curve: { kind: "nurbs", ...us(v, E, P), t0: Math.min(C, R), t1: Math.max(C, R) }, reversed: C > R });
          return [S("v", T, M, A), S("u", A, T, y), S("v", y, A, M), S("u", M, y, T)];
        } };
      }
      case 108: {
        const r = [this.num(t, s, 0), this.num(t, s, 1), this.num(t, s, 2)], i = this.num(t, s, 3), a = Se(r);
        if (!(a > 0))
          throw new Y($`The IGES file is malformed: ${oe(t)} has no normal.`);
        const c = Ge(r), f = Ee(c, i / a), u = Go(c), l = Xe(c, u), h = Yl(Mt(o, f), Pn(o, u), Pn(o, l)), d = t.form === 1 ? () => (this.int(t, s, 4, 0) || this.unsupported(t, $("the bounded plane has no boundary curve.")), this.curve(this.ref(t, s, 4), o)) : null;
        return { surface: h, boundary: d };
      }
      case 190:
      case 192:
      case 194:
      case 196:
      case 198:
        return { surface: this.analytic(t, s, o), boundary: null };
      case 114:
        return this.parametricSplineSurface(t, s, o);
      case 118:
        return this.ruled(t, s, o);
      case 120:
        return this.revolution(t, s, o);
      case 122: {
        const r = this.single(t, this.curve(this.ref(t, s, 0), o), $("its directrix is a composite curve; only a single line, arc or B-spline curve is supported there.")), [i] = vt(r), a = Ue(r, i), c = Mt(o, this.point(t, s, 1)), f = ke(c, a);
        if (!(Se(f) > 0))
          throw new Y($`The IGES file is malformed: ${oe(t)} has a zero-length generatrix.`);
        return { surface: zm(r, f), boundary: () => {
          const u = Ln(r, { m: yr.m, t: f }), [l, h] = vt(r), d = Ue(r, l), p = Ue(r, h);
          return [{ curve: r, reversed: !1 }, { curve: { kind: "line", p, q: Pe(p, f) }, reversed: !1 }, { curve: u, reversed: !0 }, { curve: { kind: "line", p: d, q: Pe(d, f) }, reversed: !0 }];
        } };
      }
      default:
        return this.unsupported(t, $("this surface type is not supported."));
    }
  }
  /** 190–198: the analytic surfaces a B-rep face may lie on (unbounded). */
  analytic(t, n, o) {
    const s = (c) => {
      const f = this.ref(t, n, c);
      if (f.type !== 116)
        throw new Y($`The IGES file is malformed: ${oe(t)} needs a point (116) as parameter ${c + 1}.`);
      return Mt(this.place(o, f), this.point(f, this.params(f), 0));
    }, r = (c) => {
      const f = this.ref(t, n, c);
      if (f.type !== 123)
        throw new Y($`The IGES file is malformed: ${oe(t)} needs a direction (123) as parameter ${c + 1}.`);
      const u = Ge(Pn(this.place(o, f), this.point(f, this.params(f), 0)));
      if (!(Se(u) > 0))
        throw new Y($`The IGES file is malformed: ${oe(t)} has a zero direction.`);
      return u;
    }, i = (c, f) => {
      if (!(t.form === 1 && this.int(t, n, f, 0) !== 0))
        return Go(c);
      const l = r(f);
      return Ge(ke(l, Ee(c, Ne(l, c))));
    }, a = Rm(o);
    switch (t.type) {
      case 190: {
        const c = s(0), f = r(1), u = i(f, 2);
        return { kind: "plane", o: c, n: f, x: u };
      }
      case 192: {
        const c = s(0), f = r(1), u = this.num(t, n, 2) * a;
        return { kind: "cylinder", o: c, z: f, x: i(f, 3), r: u };
      }
      case 194: {
        const c = s(0), f = r(1), u = this.num(t, n, 2) * a, l = this.num(t, n, 3) * Math.PI / 180;
        if (!(l > 0 && l < Math.PI / 2))
          throw new Y($`The IGES file is malformed: ${oe(t)} has a semi-angle outside 0°–90°.`);
        return { kind: "cone", o: c, z: f, x: i(f, 4), r: u, semiAngle: l };
      }
      case 196: {
        const c = s(0), f = this.num(t, n, 1) * a, u = t.form === 1 ? r(2) : Ge(Pn(o, [0, 0, 1]));
        return { kind: "sphere", o: c, z: u, x: t.form === 1 ? i(u, 3) : Go(u), r: f };
      }
      default: {
        const c = s(0), f = r(1), u = this.num(t, n, 2) * a, l = this.num(t, n, 3) * a;
        return { kind: "torus", o: c, z: f, x: i(f, 4), major: u, minor: l };
      }
    }
  }
  ruled(t, n, o) {
    let s = this.single(t, this.curve(this.ref(t, n, 0), o), $("its first curve is a composite curve; only a single line, arc or B-spline curve is supported there.")), r = this.single(t, this.curve(this.ref(t, n, 1), o), $("its second curve is a composite curve; only a single line, arc or B-spline curve is supported there."));
    this.int(t, n, 2, 0) === 1 && (r = oi(r));
    const i = this.int(t, n, 3, 0);
    let a, c;
    if (s.kind === "line" && r.kind === "line")
      a = qa(s), c = qa(r);
    else if (s.kind === "circle" && r.kind === "circle" && Math.abs(s.a1 - s.a0 - (r.a1 - r.a0)) < 1e-9)
      a = Xs(s), c = Xs(r);
    else if (s.kind === "nurbs" && r.kind === "nurbs")
      a = nc(s), c = nc(r), (a.degree !== c.degree || a.knots.length !== c.knots.length || a.knots.some((l, h) => Math.abs(l - c.knots[h]) > 1e-9)) && this.unsupported(t, $("its two B-spline curves have different degrees or knots; only compatible curves can be ruled exactly.")), i !== 1 && this.notes.push($`${oe(t)}: ruled by equal parameter (the file asks for equal arc length).`);
    else
      return this.unsupported(t, $("it rules curves of different kinds (or arcs of different sweep); only two lines, two arcs of equal sweep or two compatible B-spline curves can be ruled exactly."));
    const f = a.weights || c.weights ? a.poles.map((l, h) => [a.weights?.[h] ?? 1, c.weights?.[h] ?? 1]) : null;
    return { surface: { kind: "nurbs", degreeU: a.degree, degreeV: 1, knotsU: [...a.knots], knotsV: [0, 0, 1, 1], poles: a.poles.map((l, h) => [l, c.poles[h]]), weights: f }, boundary: () => {
      const [, l] = vt(s), [h] = vt(s), [d, p] = vt(r), m = [{ curve: s, reversed: !1 }], b = { curve: { kind: "line", p: Ue(s, l), q: Ue(r, p) }, reversed: !1 }, g = { curve: { kind: "line", p: Ue(s, h), q: Ue(r, d) }, reversed: !0 };
      return m.push(b, { curve: r, reversed: !0 }, g), m;
    } };
  }
  revolution(t, n, o) {
    const s = this.ref(t, n, 0);
    if (s.type !== 110)
      throw new Y($`The IGES file is malformed: the axis of ${oe(t)} is not a line (110).`);
    const r = this.single(t, this.curve(s, o), $("its axis is a composite curve; only a single line is supported there."));
    if (r.kind !== "line")
      throw new Y($`The IGES file is malformed: the axis of ${oe(t)} is not a line (110).`);
    const i = this.single(t, this.curve(this.ref(t, n, 1), o), $("its generatrix is a composite curve; only a single line, arc or B-spline curve is supported there.")), a = this.num(t, n, 2, 0), c = this.num(t, n, 3, 2 * Math.PI);
    if (!(c > a) || c - a > 2 * Math.PI + 1e-9)
      throw new Y($`The IGES file is malformed: ${oe(t)} has invalid start and end angles.`);
    const f = r.p, u = Ge(ke(r.q, r.p));
    if (!(Se(ke(r.q, r.p)) > 0))
      throw new Y($`The IGES file is malformed: the axis of ${oe(t)} has zero length.`);
    return { surface: Dm(f, u, i), boundary: () => {
      const [h, d] = vt(i), p = Ue(i, h), m = Ue(i, d), b = (M) => Ln(i, Fm(f, u, M)), g = (M) => {
        const A = Pe(f, Ee(u, Ne(ke(M, f), u))), T = ze(M, A);
        if (T <= 1e-9 * Math.max(1, Se(M)))
          return null;
        const y = Ge(ke(M, A));
        return { kind: "circle", c: A, n: u, x: y, r: T, a0: a, a1: c };
      }, x = [], w = g(p), v = g(m);
      return w && x.push({ curve: w, reversed: !1 }), x.push({ curve: b(c), reversed: !1 }), v && x.push({ curve: v, reversed: !0 }), x.push({ curve: b(a), reversed: !0 }), x;
    } };
  }
  // ------------------------------------------------------------ faces
  /** A trimmed (144), bounded (143) or untrimmed surface as one face. */
  face(t, n) {
    const o = this.place(n, t), s = this.params(t);
    if (t.type === 144) {
      const a = this.ref(t, s, 0), { surface: c, boundary: f } = this.surface(a, o), u = this.int(t, s, 1, 0), l = this.count(t, s, 2, 1e5), h = [];
      u === 0 ? (f || this.unsupported(t, $("its surface is unbounded and the trimmed surface gives no outer boundary.")), h.push({ segs: f(), outer: !0 })) : h.push({ segs: this.boundaryCurve(this.ref(t, s, 3), o, c), outer: !0 });
      for (let d = 0; d < l; d++)
        h.push({ segs: this.boundaryCurve(this.ref(t, s, 4 + d), o, c), outer: !1 });
      return { surface: c, loops: h, source: t, color: t.color };
    }
    if (t.type === 143) {
      const a = this.ref(t, s, 1), { surface: c } = this.surface(a, o), f = this.count(t, s, 2, 1e5), u = [];
      for (let l = 0; l < f; l++) {
        const h = this.ref(t, s, 3 + l);
        if (h.type !== 141)
          throw new Y($`The IGES file is malformed: ${oe(t)} names a boundary that is not a boundary entity (141).`);
        const d = this.place(o, h), p = this.params(h), m = this.count(h, p, 3, 1e5), b = [];
        let g = 4;
        for (let x = 0; x < m; x++) {
          const w = this.ref(h, p, g), v = this.int(h, p, g + 1, 1), M = this.count(h, p, g + 2, 1e3), A = this.curve(w, d);
          b.push(...v === 2 ? A.reverse().map(ni) : A);
          for (let T = 0; T < M; T++)
            this.used.add(Math.abs(this.int(h, p, g + 3 + T)));
          g += 3 + M;
        }
        u.push({ segs: b, outer: l === 0 });
      }
      return u.length || this.unsupported(t, $("the bounded surface has no boundary.")), { surface: c, loops: u, source: t, color: t.color };
    }
    const { surface: r, boundary: i } = this.surface(t, n);
    return i || this.unsupported(t, $("an unbounded surface cannot be a face on its own.")), { surface: r, loops: [{ segs: i(), outer: !0 }], source: t, color: t.color };
  }
  /** A 142 curve on a surface (or a plain curve) bounding a trimmed surface. */
  boundaryCurve(t, n, o) {
    if (t.type !== 142)
      return this.curve(t, n);
    const s = this.place(n, t), r = this.params(t);
    return this.int(t, r, 3, 0) ? this.curve(this.ref(t, r, 3), s) : ((!this.int(t, r, 2, 0) || o.kind !== "nurbs") && this.unsupported(t, $("the trimming curve has only a parameter-space form, which is supported for straight iso-parameter lines on B-spline surfaces only.")), this.curve(this.ref(t, r, 2), yr).map((f) => {
      const [u, l] = vt(f.curve), h = xt(f, 0), d = xt(f, 1);
      (f.curve.kind !== "line" && !(f.curve.kind === "nurbs" && f.curve.degree === 1 && f.curve.poles.length === 2) || u === l) && this.unsupported(t, $("the trimming curve has only a parameter-space form, which is supported for straight iso-parameter lines on B-spline surfaces only."));
      const p = 1e-9 * Math.max(1, Math.abs(h[0]) + Math.abs(h[1]));
      let m;
      return Math.abs(h[0] - d[0]) <= p ? (m = { kind: "nurbs", ...us(o, "u", h[0]), t0: Math.min(h[1], d[1]), t1: Math.max(h[1], d[1]) }, { curve: m, reversed: h[1] > d[1] }) : Math.abs(h[1] - d[1]) <= p ? (m = { kind: "nurbs", ...us(o, "v", h[1]), t0: Math.min(h[0], d[0]), t1: Math.max(h[0], d[0]) }, { curve: m, reversed: h[0] > d[0] }) : this.unsupported(t, $("the trimming curve has only a parameter-space form, which is supported for straight iso-parameter lines on B-spline surfaces only."));
    }));
  }
  /** The faces of a shell (514), with the file's orientation flags. */
  shellFaces(t, n, o) {
    if (t.type !== 514)
      throw new Y($`The IGES file is malformed: ${oe(t)} is not a shell (514).`);
    const s = this.place(n, t), r = this.params(t), i = this.count(t, r, 0, As), a = [];
    for (let c = 0; c < i; c++) {
      const f = this.ref(t, r, 1 + 2 * c), u = this.int(t, r, 2 + 2 * c, 1) !== 0;
      if (f.type !== 510)
        throw new Y($`The IGES file is malformed: ${oe(t)} names a face that is not a face (510).`);
      a.push(this.brepFace(f, s, u === o));
    }
    return a;
  }
  brepFace(t, n, o) {
    const s = this.place(n, t), r = this.params(t), i = this.ref(t, r, 0), { surface: a } = this.surface(i, s), c = this.count(t, r, 1, 1e5), f = this.int(t, r, 2, 1) !== 0, u = [];
    for (let l = 0; l < c; l++) {
      const h = this.ref(t, r, 3 + l);
      if (h.type !== 508)
        throw new Y($`The IGES file is malformed: ${oe(t)} names a loop that is not a loop (508).`);
      u.push({ segs: this.brepLoop(h, s), outer: f && l === 0 });
    }
    return { surface: a, loops: u, source: t, color: t.color, ...[128, 108, 190].includes(i.type) ? { outward: o } : {} };
  }
  brepLoop(t, n) {
    const o = this.place(n, t), s = this.params(t), r = this.count(t, s, 0, 1e5), i = [];
    let a = 1;
    for (let c = 0; c < r; c++) {
      const f = this.int(t, s, a), u = this.ref(t, s, a + 1), l = this.int(t, s, a + 2), h = this.int(t, s, a + 3, 1) !== 0, d = this.count(t, s, a + 4, 1e3);
      for (let w = 0; w < d; w++)
        this.used.add(Math.abs(this.int(t, s, a + 6 + 2 * w, 0)));
      if (a += 5 + 2 * d, f === 1) {
        this.used.add(u.de);
        continue;
      }
      if (u.type !== 504)
        throw new Y($`The IGES file is malformed: ${oe(t)} names an edge list that is not an edge list (504).`);
      const p = this.place(o, u), m = this.params(u), b = this.count(u, m, 0, 1e6);
      if (l < 1 || l > b)
        throw new Y($`The IGES file is malformed: ${oe(t)} names edge ${l} of a list of ${b}.`);
      const g = 1 + 5 * (l - 1), x = this.curve(this.ref(u, m, g), p);
      for (const w of [g + 1, g + 3])
        this.used.add(Math.abs(this.int(u, m, w, 0)));
      i.push(...h ? x : x.reverse().map(ni));
    }
    return i;
  }
  // ------------------------------------------------------------ the file
  run() {
    const t = this.file, n = t.global, o = this.roots(), s = [], r = [], i = /* @__PURE__ */ new Map(), a = (y, S) => {
      const E = `${y.type}|${S}`, P = i.get(E) ?? { type: y.type, reason: S, des: [] };
      P.des.push(y.de), i.set(E, P);
    }, c = (y, S, E, P) => {
      if (y.type === 186) {
        const C = this.place(S, y), R = this.params(y), O = this.int(y, R, 1, 1) !== 0, I = this.count(y, R, 2, 1e3), k = this.shellFaces(this.ref(y, R, 0), C, O), _ = [];
        for (let N = 0; N < I; N++)
          _.push(this.shellFaces(this.ref(y, R, 3 + 2 * N), C, this.int(y, R, 4 + 2 * N, 1) !== 0 === O));
        s.push({ faces: k, voids: _, source: y, name: oc(y), color: y.color, ...P ? { subfig: { key: P, affine: C } } : {} });
      } else if (y.type === 514) {
        if (y.form !== 1) {
          a(y, $("an open shell, not a solid"));
          return;
        }
        s.push({ faces: this.shellFaces(y, S, !0), voids: [], source: y, name: oc(y), color: y.color, ...P ? { subfig: { key: P, affine: S } } : {} });
      } else if (y.type === 408) {
        if (++this.instances > ti)
          throw new Y($`The IGES file places more than ${ti} subfigure instances.`, "unsupported");
        if (E > $r)
          throw new Y($`The IGES file is malformed: subfigures are nested too deep or form a cycle at ${oe(y)}.`);
        const C = this.params(y), R = this.ref(y, C, 0);
        if (R.type !== 308)
          throw new Y($`The IGES file is malformed: ${oe(y)} does not name a subfigure definition (308).`);
        const O = [this.num(y, C, 1, 0), this.num(y, C, 2, 0), this.num(y, C, 3, 0)], I = this.num(y, C, 4, 1);
        if (!(I > 0))
          throw new Y($`The IGES file is malformed: ${oe(y)} has a scale that is not positive.`);
        const k = fs(this.place(S, y), { m: [I, 0, 0, 0, I, 0, 0, 0, I], t: O }), _ = this.place(k, R), N = this.params(R), F = this.count(R, N, 2, 1e6);
        for (let D = 0; D < F; D++)
          c(this.ref(R, N, 3 + D), _, E + 1, P ? `${P}/${R.de}:${D}` : `${R.de}:${D}`);
      } else if (y.type === 308)
        a(y, $("a subfigure definition without an instance"));
      else if (km.has(y.type)) {
        if (y.type === 108 && y.form !== 1 || y.type >= 190) {
          a(y, $("an unbounded surface"));
          return;
        }
        r.push(this.face(y, S));
      } else Im.has(y.type) ? a(y, $("wireframe geometry (curves and points are not imported)")) : y.type === 124 || y.type === 314 || y.type === 406 || y.type === 402 || y.type === 0 ? a(y, $("not geometry")) : y.type >= 200 ? a(y, $("annotation or structure, not geometry")) : a(y, $("not supported by this reader"));
    };
    for (const y of o) {
      if (y.blank === 1 && y.type !== 408) {
        a(y, $("hidden (blanked)"));
        continue;
      }
      if (y.use === 6 || y.use === 5) {
        a(y, $("construction or parameter-space geometry"));
        continue;
      }
      c(y, this.unit, 0);
    }
    const f = [], u = n.unitsFlag === 3 ? n.unitsName : { 1: "inch", 2: "mm", 4: "foot", 5: "mile", 6: "metre", 7: "km", 8: "mil", 9: "micron", 10: "cm", 11: "microinch" }[n.unitsFlag], l = n.unitMm / n.modelScale;
    f.push($`IGES file from ${(n.system || n.preprocessor || "an unnamed system").trim()}: ${t.entities.length} entities, units ${u}${l !== 1 ? $` (× ${jo(l)} to millimetres${n.modelScale !== 1 ? $`, model scale ${jo(n.modelScale)}` : ""})` : ""}.`);
    const h = this.tolerance([...s.flatMap((y) => [...y.faces, ...y.voids.flat()]), ...r]), d = { vertices: [], edges: [], bodies: [] }, p = [], m = this.fileName.replace(/\.(igs|iges)$/i, "") || "IGES body";
    let b = 0;
    const g = (y, S, E, P) => {
      if (b += S.faces.length + E.reduce((C, R) => C + R.faces.length, 0), b > As)
        throw new Y($`The IGES file's solids have more than ${As} faces.`, "unsupported");
      if (p.length >= Bn)
        throw new Y($`The IGES file holds more than ${Bn} solids; at most ${Bn} can be imported at once.`, "unsupported");
      d.bodies.push({ name: y, shell: S, voids: E }), p.push({ name: y, color: P, faces: S.faces.length });
    }, x = (y, S) => {
      const E = Ts(y), P = Ts(S);
      if (E === null || P === null || Math.abs(E - P) > 1e-7 * Math.max(E, 1) || wr(y) * wr(S) <= 0)
        return null;
      const C = 1 / (E * E), R = y.m, O = [R[0] * C, R[3] * C, R[6] * C, R[1] * C, R[4] * C, R[7] * C, R[2] * C, R[5] * C, R[8] * C], I = [-(O[0] * y.t[0] + O[1] * y.t[1] + O[2] * y.t[2]), -(O[3] * y.t[0] + O[4] * y.t[1] + O[5] * y.t[2]), -(O[6] * y.t[0] + O[7] * y.t[1] + O[8] * y.t[2])], k = fs(S, { m: O, t: I }), _ = Ts(k);
      return _ !== null && Math.abs(_ - 1) <= 1e-6 && wr(k) > 0 ? k : null;
    }, w = /* @__PURE__ */ new Map(), v = [];
    for (const y of s) {
      const S = y.subfig ? w.get(y.subfig.key) : void 0, E = S && y.subfig ? x(S.affine, y.subfig.affine) : null;
      if (S && E) {
        if (p.length >= Bn)
          throw new Y($`The IGES file holds more than ${Bn} solids; at most ${Bn} can be imported at once.`, "unsupported");
        p.push({ name: y.name, color: this.color(y.color), faces: y.faces.length, copyOf: { source: S.bodyIndex, affine: E } });
        continue;
      }
      const P = p.length, C = new ec(h, d), R = C.shell(y.faces, "solid", oe(y.source)), O = y.voids.map((I) => C.shell(I, "solid", oe(y.source)));
      g(y.name, R, O, this.color(y.color)), y.subfig && !w.has(y.subfig.key) && w.set(y.subfig.key, { bodyIndex: P, affine: y.subfig.affine }), v.push($`${y.faces.length} faces from ${oe(y.source)}`);
    }
    if (r.length) {
      const y = new ec(h, d), S = y.groups(r), E = S.filter((P) => !P.closed);
      if (E.length) {
        const P = E.flatMap((R) => R.faces), C = P.slice(0, 6).map((R) => oe(R.source)).join("; ");
        throw new Y($`${P.length} of the file's ${r.length} surfaces do not close into a solid (${E.reduce((R, O) => R + O.openEdges, 0)} open edges; ${C}${P.length > 6 ? " …" : ""}). The exact kernel imports closed solids only, so nothing was imported.`, "unsupported");
      }
      for (const P of S) {
        const C = y.shell(P.faces, "pool", oe(P.faces[0].source)), R = new Set(P.faces.map((O) => O.color));
        g("", C, [], R.size === 1 ? this.color(P.faces[0].color) : null), v.push($`${P.faces.length} surfaces stitched into a closed shell (${[...new Set(P.faces.map((O) => O.source.type))].sort().map((O) => `${O}`).join(", ")})`);
      }
    }
    if (!d.bodies.length) {
      const y = [...i.values()].map((S) => `${S.des.length} × ${S.type}`).join(", ");
      throw new Y($`The IGES file holds no solid and no surfaces that close into one${y ? $` (it holds ${y})` : ""}, so nothing was imported.`, "unsupported");
    }
    const M = p.map((y, S) => y.name || (p.length > 1 ? `${m} ${S + 1}` : m));
    p.forEach((y, S) => {
      y.name = M[S];
    });
    let A = 0;
    d.bodies = p.flatMap((y, S) => y.copyOf ? [] : [{ ...d.bodies[A++], name: M[S] }]), f.push($`Closed solids: ${p.length} (${v.join("; ")}).`);
    for (const y of i.values()) {
      const S = y.des.slice(0, 8).join(", ") + (y.des.length > 8 ? " …" : "");
      f.push($`Not imported: ${y.des.length} × entity ${y.type} (${Kl(y.type)}), ${y.reason}: directory entries ${S}.`);
    }
    f.push(...this.notes);
    const T = Tm(d, this.fileName);
    if (T.length > Qa)
      throw new Y($`The IGES file's solids are larger than ${Qa / 1048576} MiB as STEP.`, "unsupported");
    return { step: T, bodies: p, report: f };
  }
  /** Independent entities not referenced by another entity's structure. */
  roots() {
    const t = /* @__PURE__ */ new Set(), n = (s, r) => {
      const i = this.params(s);
      for (const a of r) {
        const c = Uo(i[a]?.text ?? "");
        Number.isInteger(c) && c && t.add(Math.abs(c));
      }
    }, o = (s, r, i = 1) => Array.from({ length: Math.max(0, r) }, (a, c) => s + c * i);
    for (const s of this.file.entities) {
      const r = (i) => {
        const a = Uo(this.params(s)[i]?.text ?? "");
        return Number.isInteger(a) ? a : 0;
      };
      try {
        switch (s.type) {
          case 102:
            n(s, o(1, r(0)));
            break;
          case 108:
            s.form === 1 && n(s, [4]);
            break;
          case 118:
            n(s, [0, 1]);
            break;
          case 120:
            n(s, [0, 1]);
            break;
          case 122:
            n(s, [0]);
            break;
          case 142:
            n(s, [1, 2, 3]);
            break;
          case 143:
            n(s, [1, ...o(3, r(2))]);
            break;
          case 144:
            n(s, [0, 3, ...o(4, r(2))]);
            break;
          case 141:
            n(s, [2]);
            break;
          case 186:
            n(s, [0, ...o(3, r(2), 2)]);
            break;
          case 514:
            n(s, o(1, r(0), 2));
            break;
          case 510:
            n(s, [0, ...o(3, r(1))]);
            break;
          case 308:
            n(s, o(3, r(2)));
            break;
          case 408:
            n(s, [0]);
            break;
          case 190:
          case 192:
          case 194:
          case 196:
          case 198:
            n(s, [0, 1, 2, 3, 4].filter((i) => i < this.params(s).length));
            break;
        }
      } catch {
      }
    }
    return this.file.entities.filter((s) => s.subordinate === 0 && !t.has(s.de) && s.type !== 124 && s.type !== 314 && !this.isDependentKind(s));
  }
  isDependentKind(t) {
    return [141, 142, 502, 504, 508, 510].includes(t.type);
  }
  color(t) {
    if (t > 0)
      return Nm[t] ?? null;
    if (t < 0) {
      const n = this.file.entity(-t);
      if (!n || n.type !== 314)
        return null;
      try {
        const o = this.params(n);
        return "#" + [0, 1, 2].map((r) => Math.round(Math.min(100, Math.max(0, this.num(n, o, r))) * 2.55)).map((r) => r.toString(16).padStart(2, "0")).join("");
      } catch {
        return null;
      }
    }
    return null;
  }
  tolerance(t) {
    let n = [1 / 0, 1 / 0, 1 / 0], o = [-1 / 0, -1 / 0, -1 / 0];
    for (const i of t)
      for (const a of i.loops)
        for (const c of a.segs)
          for (const f of [xt(c, 0), xt(c, 0.5)])
            for (let u = 0; u < 3; u++)
              n[u] = Math.min(n[u], f[u]), o[u] = Math.max(o[u], f[u]);
    const s = Number.isFinite(n[0]) ? ze(n, o) : 1, r = this.file.global.resolution * this.file.global.unitMm / this.file.global.modelScale;
    return Math.min(Math.max(r, 1e-6 * s, 1e-9), 1e-3 * s || 1e-3);
  }
}
class ec {
  constructor(t, n) {
    Ve(this, "tol");
    Ve(this, "model");
    Ve(this, "grid", /* @__PURE__ */ new Map());
    Ve(this, "edgeIndex", /* @__PURE__ */ new Map());
    this.tol = t, this.model = n;
  }
  vertex(t) {
    const n = this.tol * 4, o = (l, h, d) => `${l},${h},${d}`, s = Math.floor(t[0] / n), r = Math.floor(t[1] / n), i = Math.floor(t[2] / n);
    let a = -1, c = 1 / 0;
    for (let l = -1; l <= 1; l++)
      for (let h = -1; h <= 1; h++)
        for (let d = -1; d <= 1; d++)
          for (const p of this.grid.get(o(s + l, r + h, i + d)) ?? []) {
            const m = ze(this.model.vertices[p].point, t);
            m <= this.tol && m < c && (a = p, c = m);
          }
    if (a >= 0)
      return a;
    const f = this.model.vertices.length;
    this.model.vertices.push({ point: t });
    const u = o(s, r, i);
    return (this.grid.get(u) ?? this.grid.set(u, []).get(u)).push(f), f;
  }
  /** Loops chained head to tail, without degenerate pieces; each piece with its end vertices. */
  chain(t, n) {
    return t.loops.map((o) => {
      let s = o.segs.map((i) => ({ seg: i, from: this.vertex(xt(i, 0)), to: this.vertex(xt(i, 1)) }));
      if (s = s.filter((i) => !(i.from === i.to && ze(xt(i.seg, 0.5), this.model.vertices[i.from].point) <= this.tol && ze(xt(i.seg, 0.25), this.model.vertices[i.from].point) <= this.tol)), !s.length)
        throw new Y($`${n}: a face boundary has no length.`, "unsupported");
      const r = (i) => ({ seg: ni(i.seg), from: i.to, to: i.from });
      s.length > 1 && s[0].to !== s[1].from && s[0].to !== s[1].to && (s[0].from === s[1].from || s[0].from === s[1].to) && (s[0] = r(s[0]));
      for (let i = 1; i < s.length; i++) {
        if (s[i].from === s[i - 1].to)
          continue;
        if (s[i].to === s[i - 1].to) {
          s[i] = r(s[i]);
          continue;
        }
        const a = Math.min(ze(this.model.vertices[s[i].from].point, this.model.vertices[s[i - 1].to].point), ze(this.model.vertices[s[i].to].point, this.model.vertices[s[i - 1].to].point));
        throw new Y($`${n}: a face boundary is not connected (a gap of ${jo(a)} mm).`, "unsupported");
      }
      if (s[s.length - 1].to !== s[0].from) {
        const i = ze(this.model.vertices[s[s.length - 1].to].point, this.model.vertices[s[0].from].point);
        throw new Y($`${n}: a face boundary does not close (a gap of ${jo(i)} mm).`, "unsupported");
      }
      return s;
    });
  }
  /**
    * Faces that meet at a T-junction (one face's edge runs along two edges of its neighbours, a
    * vertex of theirs lying inside it) share no edge as written: split such pieces at those
    * vertices, so every piece meets exactly one other. Only pieces that match no other are
    * looked at, and only against the ends of other unmatched pieces.
    */
  splitTJunctions(t) {
    const n = Math.max(10 * this.tol, 1e-9), o = (s, r) => ks(r.seg.curve, xt(s.seg, 0.5)) <= n && ks(s.seg.curve, xt(r.seg, 0.5)) <= n;
    for (let s = 0; s < 8; s++) {
      const r = [];
      for (const l of t)
        for (const h of l)
          for (const d of h)
            r.push({ piece: d, loop: h });
      const i = /* @__PURE__ */ new Map(), a = (l) => l.from < l.to ? `${l.from}-${l.to}` : `${l.to}-${l.from}`;
      for (const { piece: l } of r)
        (i.get(a(l)) ?? i.set(a(l), []).get(a(l))).push(l);
      const c = r.filter(({ piece: l }) => !(i.get(a(l)) ?? []).some((h) => h !== l && o(l, h)));
      if (!c.length)
        return;
      const f = [...new Set(c.flatMap(({ piece: l }) => [l.from, l.to]))];
      if (c.length * f.length > 2e6)
        return;
      let u = !1;
      for (const { piece: l, loop: h } of c) {
        const d = l.seg.curve, [p, m] = vt(d);
        for (const b of f) {
          if (b === l.from || b === l.to)
            continue;
          const g = this.model.vertices[b].point, x = Is(d, g);
          if (ze(Ue(d, x), g) > this.tol || ze(Ue(d, p), g) <= this.tol || ze(Ue(d, m), g) <= this.tol)
            continue;
          const w = { curve: tc(d, p, x), reversed: l.seg.reversed }, v = { curve: tc(d, x, m), reversed: l.seg.reversed }, M = l.seg.reversed ? [{ seg: v, from: l.from, to: b }, { seg: w, from: b, to: l.to }] : [{ seg: w, from: l.from, to: b }, { seg: v, from: b, to: l.to }];
          h.splice(h.indexOf(l), 1, ...M), u = !0;
          break;
        }
      }
      if (!u)
        return;
    }
  }
  /** The model edge a piece runs along (made on first use), and whether it runs the edge's way. */
  edge(t) {
    const n = t.from < t.to ? `${t.from}-${t.to}` : `${t.to}-${t.from}`, o = xt(t.seg, 0.5), s = Math.max(10 * this.tol, 1e-9);
    for (const a of this.edgeIndex.get(n) ?? []) {
      const c = this.model.edges[a];
      if (ks(c.curve, o) > s || Om(t.seg, Ue(c.curve, Cm(c.curve))) > s)
        continue;
      if (c.start !== c.end)
        return { edge: a, sense: t.from === c.start };
      const f = Is(c.curve, xt(t.seg, 0.25)), u = Is(c.curve, xt(t.seg, 0.75));
      return { edge: a, sense: f < u };
    }
    const r = t.seg.reversed ? oi(t.seg.curve) : t.seg.curve, i = this.model.edges.length;
    return this.model.edges.push({ curve: r, start: t.from, end: t.to }), (this.edgeIndex.get(n) ?? this.edgeIndex.set(n, []).get(n)).push(i), { edge: i, sense: !0 };
  }
  /** Faces grouped by shared edges, each group closed or not. */
  groups(t) {
    const n = t.map((a) => this.chain(a, oe(a.source)));
    this.splitTJunctions(n);
    const o = t.map((a, c) => c), s = (a) => o[a] === a ? a : o[a] = s(o[a]), r = /* @__PURE__ */ new Map();
    n.forEach((a, c) => {
      for (const f of a)
        for (const u of f) {
          const { edge: l } = this.edge(u);
          (r.get(l) ?? r.set(l, []).get(l)).push(c);
        }
    });
    for (const a of r.values())
      for (const c of a)
        o[s(c)] = s(a[0]);
    const i = /* @__PURE__ */ new Map();
    t.forEach((a, c) => {
      const f = s(c);
      (i.get(f) ?? i.set(f, { faces: [], closed: !0, openEdges: 0 }).get(f)).faces.push(a);
    });
    for (const [a, c] of r)
      if (c.length !== 2) {
        const f = i.get(s(c[0]));
        f.closed = !1, f.openEdges++;
      }
    return [...i.values()];
  }
  /** One closed shell: faces with their loops oriented on their surfaces and against each other. */
  shell(t, n, o) {
    const s = t.map((p) => this.chain(p, oe(p.source)));
    this.splitTJunctions(s);
    const r = /* @__PURE__ */ new Map(), i = s.map((p, m) => p.map((b, g) => ({
      edges: b.map((x, w) => {
        const v = this.edge(x);
        return (r.get(v.edge) ?? r.set(v.edge, []).get(v.edge)).push({ face: m, loop: g, index: w, sense: v.sense }), v;
      }),
      orientation: !0,
      outer: t[m].loops[g].outer
    })));
    let a = 0;
    for (const p of r.values())
      p.length !== 2 && a++;
    if (a)
      throw new Y($`${o}: the shell is not closed (${a} edges are not shared by exactly two faces), so it is not a solid.`, "unsupported");
    const c = t.map(() => !0);
    t.forEach((p, m) => {
      const b = s[m].map((w) => {
        const v = [];
        for (const A of w) {
          const T = Vl(A.seg.curve);
          for (let y = 0; y < T - 1; y++)
            v.push(xt(A.seg, y / (T - 1)));
        }
        const M = Sm(p.surface, v, this.tol);
        if (M.gap > Math.max(100 * this.tol, 1e-6))
          throw new Y($`${oe(p.source)}: its boundary lies up to ${jo(M.gap)} mm off its surface.`, "unsupported");
        return M;
      }), g = b.filter((w) => w.kind === "wrap"), x = g.length ? g.reduce((w, v) => w + v.across, 0) / g.length : 0;
      b.forEach((w, v) => {
        const M = i[m][v];
        if (w.kind === "closed")
          Math.abs(w.area) > 0 && (M.orientation = w.area > 0 === (M.outer || b.length === 1));
        else if (g.length > 1) {
          const A = w.across < x, T = w.along === "u" ? A ? 1 : -1 : A ? -1 : 1;
          M.orientation = w.advance === T;
        } else if (n === "solid")
          p.outward === !1 && (c[m] = !1);
        else {
          const A = rr(p.surface), T = _m(p.surface, w.along, A), y = w.along === "u" ? T : -T;
          M.orientation = w.advance === y;
        }
      });
    });
    const f = t.map(() => 0), u = t.map(() => !1), l = t.map(() => []), h = (p) => p.sense === i[p.face][p.loop].orientation;
    for (const [, p] of r) {
      const [m, b] = p;
      if (m.face === b.face)
        continue;
      const g = h(m) === h(b);
      l[m.face].push({ face: b.face, same: g }), l[b.face].push({ face: m.face, same: g });
    }
    for (let p = 0; p < t.length; p++) {
      if (u[p])
        continue;
      u[p] = !0;
      const m = [p];
      for (; m.length; ) {
        const b = m.pop();
        for (const { face: g, same: x } of l[b]) {
          const w = f[b] ^ (x ? 1 : 0);
          if (!u[g])
            u[g] = !0, f[g] = w, m.push(g);
          else if (f[g] !== w)
            throw new Y($`${o}: its faces cannot be oriented consistently (the shell is not orientable or its faces are joined wrongly).`, "unsupported");
        }
      }
    }
    if (n === "solid") {
      let p = 0, m = 0;
      if (t.forEach((b, g) => {
        b.outward !== void 0 && (c[g] !== !!f[g] === b.outward ? p++ : m++);
      }), m > p)
        for (let b = 0; b < f.length; b++)
          f[b] ^= 1;
    }
    return { faces: t.map((p, m) => ({
      surface: p.surface,
      sameSense: c[m] !== !!f[m],
      bounds: i[m].map((b) => ({ edges: b.edges, orientation: b.orientation !== !!f[m], outer: b.outer }))
    })) };
  }
}
function _m(e, t, n) {
  const o = t === "u" ? n.v : n.u, s = (r) => {
    const i = [0, 0.25, 0.5, 0.75].map((a) => t === "u" ? Et(e, n.u[0] + a * (n.u[1] - n.u[0]), r) : Et(e, r, n.v[0] + a * (n.v[1] - n.v[0])));
    return Math.max(...i.map((a) => ze(a, i[0])));
  };
  return s(o[1]) < s(o[0]) ? 1 : -1;
}
function tc(e, t, n) {
  return e.kind === "line" ? { kind: "line", p: Ue(e, t), q: Ue(e, n) } : e.kind === "circle" ? { ...e, a0: t, a1: n } : { ...e, t0: t, t1: n };
}
function Cm(e) {
  const [t, n] = vt(e);
  return (t + n) / 2;
}
function Is(e, t) {
  const [n, o] = vt(e), s = Math.max(32, 2 * Vl(e));
  let r = n, i = 1 / 0;
  for (let f = 0; f <= s; f++) {
    const u = n + (o - n) * f / s, l = ze(Ue(e, u), t);
    l < i && (i = l, r = u);
  }
  let a = Math.max(n, r - (o - n) / s), c = Math.min(o, r + (o - n) / s);
  for (let f = 0; f < 60; f++) {
    const u = a + (c - a) * 0.382, l = a + (c - a) * 0.618;
    ze(Ue(e, u), t) < ze(Ue(e, l), t) ? c = l : a = u;
  }
  return (a + c) / 2;
}
const ks = (e, t) => ze(Ue(e, Is(e, t)), t), Om = (e, t) => ks(e.curve, t);
function oi(e) {
  if (e.kind === "line")
    return { kind: "line", p: e.q, q: e.p };
  if (e.kind === "circle") {
    const r = Ee(e.n, -1), i = Xe(e.n, e.x), a = Pe(Ee(e.x, Math.cos(e.a1)), Ee(i, Math.sin(e.a1)));
    return { kind: "circle", c: e.c, n: r, x: Ge(a), r: e.r, a0: 0, a1: e.a1 - e.a0 };
  }
  const [t, n] = [e.t0, e.t1], o = e.knots.length, s = e.knots.map((r, i) => -e.knots[o - 1 - i]);
  return { kind: "nurbs", degree: e.degree, knots: s, poles: [...e.poles].reverse(), weights: e.weights ? [...e.weights].reverse() : null, t0: -n, t1: -t };
}
function nc(e) {
  const t = e.knots[e.degree], n = e.knots[e.poles.length];
  return Math.abs(e.t0 - t) > 1e-9 * (Math.abs(t) + 1) || Math.abs(e.t1 - n) > 1e-9 * (Math.abs(n) + 1) ? e : { ...e, knots: e.knots.map((o) => (o - t) / (n - t)), t0: 0, t1: 1 };
}
function Fm(e, t, n) {
  const o = Math.cos(n), s = Math.sin(n), [r, i, a] = t, c = 1 - o, f = [o + r * r * c, r * i * c - a * s, r * a * c + i * s, i * r * c + a * s, o + i * i * c, i * a * c - r * s, a * r * c - i * s, a * i * c + r * s, o + a * a * c];
  return { m: f, t: ke(e, Pn({ m: f }, e)) };
}
const Rm = (e) => Math.cbrt(Math.abs(e.m[0] * (e.m[4] * e.m[8] - e.m[5] * e.m[7]) - e.m[1] * (e.m[3] * e.m[8] - e.m[5] * e.m[6]) + e.m[2] * (e.m[3] * e.m[7] - e.m[4] * e.m[6])));
function Yl(e, t, n) {
  const o = Ge(Xe(t, n));
  return { kind: "plane", o: e, n: o, x: Ge(t) };
}
function Dm(e, t, n) {
  const o = (s) => Pe(e, Ee(t, Ne(ke(s, e), t)));
  if (n.kind === "line") {
    const s = ke(n.q, n.p), r = Se(s), i = Ge(s), a = ke(n.p, o(n.p)), c = Math.abs(Ne(Xe(t, a), i)) <= 1e-12 * Math.max(1, Se(a)) * r / r, f = Ne(i, t);
    if (c && Math.abs(Math.abs(f) - 1) < 1e-12 && Se(a) > 0)
      return { kind: "cylinder", o: o(n.p), z: t, x: Ge(a), r: Se(a) };
    if (c && Math.abs(f) < 1e-12) {
      const u = o(n.p), l = Se(a) > Se(ke(n.q, o(n.q))) ? Ge(a) : Ge(ke(n.q, o(n.q)));
      return { kind: "plane", o: u, n: t, x: Se(l) > 0 ? l : Go(t) };
    }
    if (c) {
      const u = Se(a), l = Se(ke(n.q, o(n.q))), h = u >= l ? n.p : n.q, d = u >= l ? n.q : n.p, p = Math.max(u, l);
      if (p > 0) {
        const m = Ge(ke(o(h), o(d))), b = Se(m) > 0 ? m : t, g = Math.atan2(Math.abs(u - l), Math.abs(Ne(ke(h, d), t)));
        if (g > 1e-12 && g < Math.PI / 2 - 1e-12)
          return { kind: "cone", o: o(h), z: b, x: Ge(ke(h, o(h))), r: p, semiAngle: g };
      }
    }
  }
  if (n.kind === "circle") {
    const s = Math.abs(Ne(n.n, t)) < 1e-12, r = ke(n.c, o(n.c)), i = s && Math.abs(Ne(ke(n.c, e), n.n)) <= 1e-9 * Math.max(1, n.r);
    if (i && Se(r) <= 1e-9 * Math.max(1, n.r))
      return { kind: "sphere", o: n.c, z: t, x: Go(t), r: n.r };
    if (i && Se(r) > n.r)
      return { kind: "torus", o: o(n.c), z: t, x: Ge(r), major: Se(r), minor: n.r };
  }
  return { kind: "revolution", p: e, d: t, curve: n };
}
function zm(e, t) {
  if (e.kind === "line") {
    const n = ke(e.q, e.p);
    if (Se(Xe(n, t)) > 0)
      return Yl(e.p, n, t);
  }
  if (e.kind === "circle" && Se(Xe(e.n, Ge(t))) < 1e-12) {
    const n = Ge(t);
    return { kind: "cylinder", o: e.c, z: n, x: e.x, r: e.r };
  }
  return { kind: "extrusion", curve: e, d: t };
}
const oc = (e) => {
  const t = e.label.replace(/[\u0000-\u001f\u007f]/g, " ").trim();
  return t && e.subscript ? `${t} ${e.subscript}` : t;
}, jo = (e) => Number(e.toPrecision(6)).toString(), si = (e) => /\.(igs|iges)$/i.test(e);
function Lm(e, t) {
  if (!(e instanceof L))
    return e;
  const n = e.message;
  let o, s;
  const r = (i) => t[Number(i) - 1] ?? i;
  return (o = /^The STEP file's body (\d+)[^]*is an open surface/.exec(n)) ? s = $`The IGES file's solid ${r(o[1])} is an open surface (a sheet), not a closed solid, so nothing was imported.` : (o = /^The STEP file's body (\d+)[^]*is not a valid closed solid/.exec(n)) ? s = $`The IGES file's solid ${r(o[1])} is not a valid closed solid, even after repair, so nothing was imported.` : s = $`The exact kernel could not build the IGES file's solids, so nothing was imported: ${n}`, new L(e.code, s, { cause: e });
}
function Zl(e, t, n, o) {
  if (!(t instanceof Uint8Array) || !t.byteLength)
    throw new L("invalid-input", $("The IGES file is empty."));
  o?.({ phase: "read", done: 0, total: 1 });
  let s;
  try {
    s = Wl(t, n);
  } catch (u) {
    throw u instanceof Y ? new L(u.code, u.message, { cause: u }) : u;
  }
  const r = s.bodies.filter((u) => !u.copyOf).map((u) => u.name);
  let i;
  try {
    i = e.importStepBodies(s.step, { maxBodies: Jo });
  } catch (u) {
    throw Lm(u, r);
  }
  if (i.bodies.length !== r.length)
    throw new L("kernel-failure", $`The exact kernel built ${i.bodies.length} solids from the IGES file's ${r.length}, so nothing was imported.`);
  const a = s.bodies.length;
  let c = 0;
  const f = s.bodies.map((u, l) => {
    if (o?.({ phase: "body", done: l, total: a }), u.copyOf) {
      const { source: m, affine: b } = u.copyOf, g = b.m;
      return { name: u.name, occurrence: null, color: u.color, copyOf: { source: m, transform: { position: [b.t[0], b.t[1], b.t[2]], rotation: Zs([g[0], g[1], g[2], g[3], g[4], g[5], g[6], g[7], g[8]]), scale: [1, 1, 1] } } };
    }
    const { solid: h } = i.bodies[c++], d = e.volume(h), p = e.area(h);
    if (!(d > 0) || !(p > 0))
      throw new L("kernel-failure", $`The IGES file's solid ${u.name} reads inside out (volume ${d}, area ${p}), so nothing was imported.`);
    return { name: u.name, occurrence: null, color: u.color, body: Ot(e, h, u.name) };
  });
  return o?.({ phase: "body", done: a, total: a }), { bodies: f, notes: i.notes, report: [...s.report] };
}
const sc = 1e-6, rc = 1e-4, Bm = 1e-7, Um = 1e-6;
function Ft(e, t, n) {
  const o = e.volume(t), s = e.volume(n), r = e.bbox(t), i = e.bbox(n), a = Math.abs(o - s) / Math.max(Math.abs(s), 1e-12);
  let c = 0;
  for (let h = 0; h < 3; h++)
    c = Math.max(c, Math.abs(r.min[h] - i.min[h]), Math.abs(r.max[h] - i.max[h]));
  const f = Math.max(...[0, 1, 2].map((h) => i.max[h] - i.min[h]));
  if (a > sc * 100 || c > rc * 100 + f * 1e-3)
    return { volume: a, box: c, mismatch: NaN, same: !1 };
  const u = (h, d) => {
    try {
      const p = e.subtract(h, d);
      return e.solidCount(p) ? e.volume(p) : 0;
    } catch (p) {
      if (p instanceof L && /empty|nothing|no solid/i.test(p.message))
        return 0;
      throw p;
    }
  }, l = u(t, n) + u(n, t);
  return { volume: a, box: c, mismatch: l, same: a <= sc && c <= rc + f * Bm && l <= Um * Math.max(s, 1e-9) };
}
function Oe(e) {
  const t = e instanceof Error ? e.message : String(e);
  return /\bAborted\(|out of memory|memory access out of bounds|bad_alloc|Cannot enlarge memory|memory may be damaged|kernel crashed|cancel/i.test(t) || typeof WebAssembly < "u" && e instanceof WebAssembly.RuntimeError ? !0 : e instanceof L ? e.code !== "unsupported" && e.code !== "invalid-input" && e.code !== "kernel-failure" : !(e instanceof Error);
}
function ql(e, t, n) {
  try {
    return e.scope(() => or(e, t, n)), !0;
  } catch (o) {
    if (o instanceof L && o.code === "kernel-failure" && !Oe(o))
      return !1;
    throw o;
  }
}
const Gm = "#ccccd0", jm = (e) => {
  const [t, n, o, s] = e;
  return [1 - 2 * (n * n + o * o), 2 * (t * n - o * s), 2 * (t * o + n * s), 2 * (t * n + o * s), 1 - 2 * (t * t + o * o), 2 * (n * o - t * s), 2 * (t * o - n * s), 2 * (n * o + t * s), 1 - 2 * (t * t + n * n)];
}, qn = (e) => ({ position: [...e.position], rotation: Zs(jm(e.rotation)), scale: [1, 1, 1] }), Qe = (e) => String(Number(e.toPrecision(6)) + 0), ic = (e) => e.replace(/[\u0000-\u001f\u007f]/g, " ").replace(/\s+/g, " ").trim().slice(0, 120) || "FreeCAD body";
function Vm(e, t) {
  if (typeof e.importBrepBodies != "function")
    throw new L("unsupported", $("This exact kernel cannot read FreeCAD shapes (.brep); it needs @crispcad/exact-kernel 0.1.16 or later."));
  return t.byteLength ? e.importBrepBodies(t, { maxBodies: Jo }) : { bodies: [], sheets: 0, notes: [] };
}
const tt = (e, ...t) => ({ constant: e, terms: t.filter(([n]) => n !== 0).map(([n, o]) => ({ factor: n, scalar: o })) }), on = (e) => e.constant + e.terms.reduce((t, { factor: n, scalar: o }) => t + n * o.value, 0), Xm = (e) => e.terms.some((t) => t.scalar.expression !== void 0);
function Er(e) {
  if (!Xm(e))
    return;
  const t = e.terms.map(({ factor: n, scalar: o }) => {
    const s = o.expression ?? `${Qe(o.value)} mm`, r = /^[A-Za-z_][A-Za-z0-9_]*$/.test(s) ? s : `(${s})`;
    return n === 1 ? r : `${Qe(n)} * ${r}`;
  });
  return Math.abs(e.constant) > 1e-12 && t.push(`${Qe(e.constant)} mm`), t.join(" + ").replace(/\+ -/g, "- ");
}
const Hm = (e, t) => ({ constant: e.constant - t.constant, terms: [...e.terms, ...t.terms.map((n) => ({ factor: -n.factor, scalar: n.scalar }))] });
function Km(e, t) {
  const n = e.length, o = e.length2, s = e.kind === "pocket", r = [], i = (m, b, g) => {
    on(b) - on(m) > 1e-9 && !r.some((x) => Math.abs(on(x.from) - on(m)) < 1e-9 && Math.abs(on(x.to) - on(b)) < 1e-9) && r.push({ from: m, to: b, label: g });
  }, a = (s ? -1 : 1) * (e.reversed ? -1 : 1), c = e.type.toLowerCase(), f = c === "1" && s || /through/.test(c), u = c === "4" || /two/.test(c);
  if (f)
    return e.midplane && i(tt(-t), tt(t), $("through all, both ways")), i(a > 0 ? tt(0) : tt(-t), a > 0 ? tt(t) : tt(0), $("through all")), i(tt(-t), tt(t), $("through all, both ways")), r;
  if (!(c === "0" || c === "length" || u))
    return r;
  const l = (m) => m > 0 ? { from: tt(0), to: tt(0, [1, n]) } : { from: tt(0, [-1, n]), to: tt(0) }, h = { from: tt(0, [-0.5, n]), to: tt(0, [0.5, n]) };
  u && i(a > 0 ? tt(0, [-1, o]) : tt(0, [-1, n]), a > 0 ? tt(0, [1, n]) : tt(0, [1, o]), $("two lengths")), e.midplane && i(h.from, h.to, $("symmetric"));
  const d = l(a);
  i(d.from, d.to, $("one way")), i(h.from, h.to, $("symmetric"));
  const p = l(-a);
  return i(p.from, p.to, $("the other way")), r.slice(0, 4);
}
function Wm(e) {
  const t = (n) => n.kind === "circle" ? { kind: "circle", id: ge(), center: [n.center[0], n.center[1]], radius: n.radius, segments: 64 } : { kind: "outline", id: ge(), points: n.points.map((o) => [o[0], o[1]]), bulges: [...n.bulges] };
  return e.length === 1 ? t(e[0]) : { kind: "region", id: ge(), loops: e.map(t) };
}
function Ym(e, t, n) {
  const o = 1e-5 * n + 1e-6, s = (a, c) => Math.hypot(a[0] - c[0], a[1] - c[1], a[2] - c[2]) <= o, r = (a, c) => {
    let f = 1 / 0;
    for (let u = 1; u < c.length; u++) {
      const l = c[u - 1], h = c[u], d = [h[0] - l[0], h[1] - l[1], h[2] - l[2]], p = d[0] * d[0] + d[1] * d[1] + d[2] * d[2], m = p ? Math.max(0, Math.min(1, ((a[0] - l[0]) * d[0] + (a[1] - l[1]) * d[1] + (a[2] - l[2]) * d[2]) / p)) : 0;
      f = Math.min(f, Math.hypot(l[0] + m * d[0] - a[0], l[1] + m * d[1] - a[1], l[2] + m * d[2] - a[2]));
    }
    return f;
  }, i = [];
  return e.edges.forEach((a, c) => {
    const f = a.points;
    if (!f.length)
      return;
    const u = f[0], l = f[f.length - 1];
    (s(u, t.start) && s(l, t.end) || s(u, t.end) && s(l, t.start)) && (t.middle && r(t.middle, f) > Math.max(o, 0.02 * a.length) || i.push(c));
  }), i.length === 1 ? i[0] : i.length ? $`more than one edge of the replayed body lies where ${"Edge" + t.index} is` : $`${"Edge" + t.index} has no counterpart on the replayed body`;
}
function Jl(e, t, n, o, s = {}) {
  const r = e;
  let i;
  s.progress?.({ phase: "read", done: 0, total: 1 });
  try {
    i = Yf(t, s.limits ?? Zf);
  } catch (E) {
    throw E instanceof qf ? new L("invalid-input", E.message, { cause: E }) : E;
  }
  const a = Eu(i), c = bi(t), f = { format: "brickwright-cad", version: yi, units: "mm", id: ge(), title: n.replace(/\.fcstd$/i, ""), nodes: {}, roots: [] }, u = [], l = [], h = [], d = [...a.leftOut], p = [], m = /* @__PURE__ */ new Map(), b = [], g = /* @__PURE__ */ new Map(), x = /* @__PURE__ */ new Map(), w = (E) => {
    if (!E)
      return $("the file holds no shape for it");
    const P = x.get(E);
    if (P)
      return P;
    const C = i.file(E);
    if (!C)
      return $`the file lacks its shape ${E}`;
    try {
      const R = Vm(r, C);
      return x.set(E, R), R;
    } catch (R) {
      if (Oe(R) || !(R instanceof L))
        throw R;
      return R.message.replace(/^The \.brep file/, $("its stored shape"));
    }
  };
  a.parameters.length && (f.parametric = { version: 1, parameters: Object.fromEntries(a.parameters.map((E) => [E.name, { expression: E.unit === "scalar" ? Qe(E.value) : `${Qe(E.value)} ${E.unit}`, unit: E.unit }])), bindings: [] });
  const v = a.bodies.length;
  a.bodies.forEach((E, P) => {
    s.progress?.({ phase: "body", done: P, total: v });
    const C = ic(E.name), R = E.color ?? Gm, O = qn(Ht(E.placement, E.bodyPlacement));
    let I = [], k = Rt;
    const _ = E.steps?.length ? qm(r, E, C, R, o, w, (N) => i.file(N), l, f) : void 0;
    if (_?.current) {
      Object.assign(f.nodes, _.nodes), f.sketches = { ...f.sketches ?? {}, ..._.sketches }, _.bindings.length && (f.parametric ?? (f.parametric = { version: 1, parameters: {}, bindings: [] }), f.parametric.bindings.push(..._.bindings)), h.push(..._.features);
      const N = f.nodes[_.current];
      f.nodes[_.current] = { ...N, name: C, color: R, transform: O }, I = [_.current], _.unbound.length && u.push($`${C}: these FreeCAD expressions could not be written as CrispCAD parameters and were imported as their values: ${[...new Set(_.unbound)].slice(0, 6).join("; ")}.`);
      for (const F of _.fixedAttachments ?? [])
        u.push($`${C} › ${F.feature}: its sketch is attached to ${F.attachedTo} and stays where FreeCAD placed it.`);
    } else {
      const N = w(E.shape);
      if (typeof N == "string") {
        d.push({ label: E.name, type: E.object.type, reason: N });
        return;
      }
      if (!N.bodies.length) {
        d.push({ label: E.name, type: E.object.type, reason: N.sheets ? $("its shape is an open surface, not a closed solid") : $("its shape holds no solid") });
        return;
      }
      if (E.primitive && N.bodies.length === 1) {
        const D = Zm(e, E, C, R, N.bodies[0].solid, o, f, l);
        if (D) {
          Object.assign(f.nodes, D.nodes), I.push(D.root.id);
          const B = E.primitive;
          k = B.kind === "box" ? { position: [B.size[0] / 2, B.size[1] / 2, B.size[2] / 2], rotation: [0, 0, 0, 1] } : B.kind === "cylinder" ? { position: [0, 0, B.height / 2], rotation: [0, 0, 0, 1] } : Rt;
        }
      }
      const F = qn(E.placement);
      if (!I.length)
        try {
          k = gu(E.ownPlacement), N.bodies.forEach(({ solid: D }, B) => {
            const X = N.bodies.length > 1 ? `${C} ${B + 1}` : C, j = ge(), V = Ot(e, D, X);
            if (!ql(e, V, X)) {
              f.nodes[j] = { id: j, name: X, color: R, transform: { ...F }, kind: "mesh", positions: [...V.display.positions], indices: [...V.display.indices] }, b.push(X), I.push(j);
              return;
            }
            f.nodes[j] = { id: j, name: X, color: R, transform: { ...F }, kind: "exact-body", bodyVersion: 1, ...V, origin: { file: n.split(/[\\/]/).pop().slice(-255), sha256: c, bytes: t.byteLength, body: P + 1, bodies: Math.max(v, P + 1) } }, I.push(j);
          });
        } catch (D) {
          if (D instanceof L && (D.code === "unsupported" || D.code === "invalid-input")) {
            d.push({ label: E.name, type: E.object.type, reason: D.message });
            for (const B of I)
              delete f.nodes[B];
            return;
          }
          throw D;
        }
      N.sheets && u.push($`${C}: ${N.sheets} open surfaces of its shape are not imported (only closed solids are).`);
    }
    if (E.faceColorCount && E.faceColorCount > 1 && u.push($`${C}: has ${E.faceColorCount} face colours; CrispCAD keeps one colour per body (the first is used).`), I.length === 1 && g.set(E.object.name, { rootId: I[0], color: R, ownPlacement: E.ownPlacement, localBase: k }), f.roots.push(...I), E.hidden && p.push(...I), E.groups.length) {
      const N = E.groups.join("\0");
      m.set(N, [...m.get(N) ?? [], ...I]);
    }
  });
  let M = 0;
  for (const E of a.links) {
    const P = g.get(E.target);
    if (!P) {
      d.push({ label: E.name, type: E.object.type, reason: $("its linked object was not imported as a body") });
      continue;
    }
    if (M >= Wi) {
      d.push({ label: E.name, type: E.object.type, reason: $`At most ${Wi} linked instances` });
      continue;
    }
    const C = ge(), R = E.linkTransform ? Ht(E.placement, Ht(E.linkPlacement, P.ownPlacement)) : Ht(E.placement, E.linkPlacement);
    if (f.nodes[C] = { id: C, name: ic(E.name), color: E.color ?? P.color, transform: qn(Ht(R, P.localBase)), kind: "instance", instanceVersion: 1, source: P.rootId }, f.roots.push(C), M++, E.hidden && p.push(C), E.groups.length) {
      const O = E.groups.join("\0");
      m.set(O, [...m.get(O) ?? [], C]);
    }
  }
  if (s.progress?.({ phase: "body", done: v, total: v }), !f.roots.length)
    throw new L("unsupported", a.leftOut.length || d.length ? $`The FreeCAD file holds nothing CrispCAD can import as a solid: ${d.slice(0, 4).map((E) => `${E.label} (${E.reason})`).join("; ")}.` : $("The FreeCAD file holds no solid."));
  if (m.size || p.length) {
    const E = [], P = /* @__PURE__ */ new Map();
    for (const [C, R] of m) {
      const O = C.split("\0");
      let I;
      O.forEach((k, _) => {
        const N = O.slice(0, _ + 1).join("\0");
        let F = P.get(N);
        F || (F = ge(), P.set(N, F), E.push({ id: F, name: k.slice(0, 160) || $("FreeCAD part"), members: [], ...I ? { parent: I } : {} })), I = F;
      }), E.find((k) => k.id === I).members.push(...R);
    }
    f.assembly = { version: 1, ...E.length ? { groups: E } : {}, ...p.length ? { suppressed: p } : {} };
  }
  const A = l.filter((E) => E.outcome === "replayed").length, T = l.filter((E) => E.outcome === "tool" || E.outcome === "change").length, y = l.length - A - T;
  u.unshift($`Read ${n} (FreeCAD ${i.programVersion || "?"}): ${f.roots.length} bodies, ${a.parameters.length} parameters.`), l.length && u.push($`PartDesign steps: ${A} replayed as CrispCAD features and matching FreeCAD's stored shapes, ${T} added as FreeCAD's shapes for the step, ${y} taken from the stored shapes or not kept.`);
  for (const E of l) {
    const P = E.difference ? $` (volume ${E.difference.volume.toExponential(1)}, box ${Qe(E.difference.box)} mm, difference ${Number.isNaN(E.difference.mismatch) ? "–" : Qe(E.difference.mismatch)} mm³)` : "";
    u.push(E.outcome === "replayed" ? E.reason ? $`  ${E.body} › ${E.feature}: replayed (${E.reason})${P}.` : $`  ${E.body} › ${E.feature}: replayed${P}.` : E.outcome === "tool" ? $`  ${E.body} › ${E.feature}: FreeCAD's tool shape for this step, as an exact body, joined or cut by a CrispCAD Boolean (${E.reason ?? ""})${P}.` : E.outcome === "change" ? $`  ${E.body} › ${E.feature}: the change FreeCAD made in this step, as exact bodies joined or cut by CrispCAD Booleans (${E.reason ?? ""})${P}.` : E.outcome === "superseded" ? $`  ${E.body} › ${E.feature}: replayed, but not kept: a later step uses FreeCAD's whole shape.` : $`  ${E.body} › ${E.feature}: stored shape used: ${E.reason ?? ""}${P}.`);
  }
  for (const E of a.parameters)
    u.push($`Parameter ${E.name} = ${Qe(E.value)}${E.unit === "scalar" ? "" : " " + E.unit} (from ${E.source}).`);
  for (const E of a.notes)
    u.push(E);
  const S = /* @__PURE__ */ new Map();
  for (const E of d)
    S.set(E.reason, [...S.get(E.reason) ?? [], E.label]);
  for (const [E, P] of S)
    u.push(P.length <= 4 ? $`Not imported: ${P.join(", ")} (${E}).` : $`Not imported: ${P.length} objects (${E}): ${P.slice(0, 6).join(", ")} …`);
  return a.construction && u.push($`${a.construction} construction objects, sketches and features inside bodies are part of the bodies above, not bodies of their own.`), b.length && u.push($`Imported as meshes, not exact bodies (their exact shape does not read back the same once stored, so exact work on them would not be exact): ${b.slice(0, 8).join(", ")}${b.length > 8 ? " …" : ""}.`), i.hasGui || u.push($("The file was saved without its view settings (GuiDocument.xml), so it has no colours.")), { fragment: f, report: u, steps: l, bodies: f.roots.length, features: h };
}
function Zm(e, t, n, o, s, r, i, a) {
  const c = t.primitive, f = {}, u = (m, b) => {
    const g = ge();
    if (m.kind === "boolean") {
      const v = m.operands.map((M, A) => u(M, m.labels[A]).id);
      return f[g] = { id: g, name: b, color: o, transform: qn(m.placement), kind: "boolean", operation: m.operation, inputs: v };
    }
    const x = m.kind === "box" ? [m.size[0] / 2, m.size[1] / 2, m.size[2] / 2] : m.kind === "cylinder" ? [0, 0, m.height / 2] : [0, 0, 0], w = m.kind === "box" ? { kind: "box", size: [...m.size] } : m.kind === "cylinder" ? { kind: "cylinder", radius: m.radius, height: m.height, segments: 64 } : { kind: "sphere", radius: m.radius, segments: 64 };
    return f[g] = { id: g, name: b, color: o, transform: qn(Ht(m.placement, { position: x, rotation: [0, 0, 0, 1] })), ...w };
  }, l = u(c, n), h = (m) => [...m.unbound, ...m.kind === "boolean" ? m.operands.flatMap(h) : []], d = (m, b, g) => a.push({ body: n, feature: t.object.label, type: t.object.type, outcome: m, ...b ? { reason: b } : {}, ...g ? { difference: g } : {} }), p = c.kind === "boolean" ? $("Boolean") : c.kind;
  try {
    const m = r.lower({ ...i, nodes: f, roots: [l.id], sketches: {} }, l.id, !1), b = Ft(e, m, s), g = { volume: b.volume, box: b.box, mismatch: b.mismatch };
    if (!b.same) {
      d("stored", $`the ${p} differs from the stored shape`, g);
      return;
    }
    const x = h(c);
    d("replayed", x.length ? $`expressions kept as values: ${x.join("; ")}` : void 0, g);
    const w = { ...l, transform: qn(Ht(t.placement, c.kind === "boolean" ? c.placement : Ht(c.placement, { position: c.kind === "box" ? [c.size[0] / 2, c.size[1] / 2, c.size[2] / 2] : c.kind === "cylinder" ? [0, 0, c.height / 2] : [0, 0, 0], rotation: [0, 0, 0, 1] }))) };
    return { root: w, nodes: { ...f, [l.id]: w } };
  } catch (m) {
    if (Oe(m))
      throw m;
    d("stored", $`the kernel could not build the ${p}: ${Hs(m)}`);
    return;
  }
}
function qm(e, t, n, o, s, r, i, a, c) {
  const f = t.steps, u = [], l = { nodes: {}, sketches: {}, bindings: [], features: [], unbound: [] }, h = () => ({ ...c, nodes: { ...l.nodes }, sketches: { ...l.sketches }, roots: l.current ? [l.current] : [], ...c.parametric ? { parametric: { ...c.parametric, bindings: [...c.parametric.bindings, ...l.bindings] } } : {} }), d = (v) => {
    const M = r(v);
    return typeof M == "string" ? M : M.bodies.length !== 1 ? M.bodies.length ? $`its stored shape holds ${M.bodies.length} solids` : $("its stored shape holds no solid") : M.bodies[0].solid;
  }, p = (v, M, A) => {
    const T = d(v.shape);
    if (u.push({ body: n, feature: v.object.label, type: v.object.type, outcome: "stored", reason: M, ...A ? { difference: A } : {} }), typeof T == "string")
      return !1;
    const y = ge(), S = Ot(e, T, v.object.label);
    return ql(e, S, v.object.label) ? (l.nodes = {}, l.sketches = {}, l.bindings = [], l.features = [], l.ends = [], l.fixedAttachments = [], l.nodes[y] = { id: y, name: `${v.object.label}`, color: o, transform: Ze(), kind: "exact-body", bodyVersion: 1, ...S }, l.current = y, !0) : (u[u.length - 1] = { ...u[u.length - 1], reason: $`${M}; its stored shape does not read back exactly, so the body is FreeCAD's result` }, !1);
  }, m = (v, M, A, T) => {
    if (!l.current && M.operation === "subtract")
      return { ok: !1, reason: T };
    const y = d(M.shape);
    if (typeof y == "string")
      return { ok: !1, reason: T };
    const S = ge(), E = { ...l.nodes };
    E[S] = { id: S, name: $`${v.object.label} (FreeCAD shape)`, color: o, transform: Ze(), kind: "exact-body", bodyVersion: 1, ...Ot(e, y, v.object.label) };
    let P = S;
    if (l.current) {
      const R = ge();
      E[R] = { id: R, name: v.object.label, color: o, transform: Ze(), kind: "boolean", operation: M.operation, inputs: [l.current, S] }, P = R;
    }
    const C = { nodes: l.nodes, current: l.current };
    try {
      Object.assign(l, { nodes: E, current: P });
      let R;
      try {
        R = s.lower(h(), P, !1);
      } finally {
        Object.assign(l, C);
      }
      const O = Ft(e, R, A), I = { volume: O.volume, box: O.box, mismatch: O.mismatch };
      return O.same ? { ok: !0, state: { ...l, nodes: E, current: P }, difference: I, reason: T } : { ok: !1, reason: T, difference: I };
    } catch (R) {
      if (Oe(R))
        throw R;
      return { ok: !1, reason: T };
    }
  }, b = (v, M, A) => {
    if (!l.current)
      return { ok: !1, reason: A };
    let T;
    try {
      T = s.lower(h(), l.current, !1);
    } catch (I) {
      if (Oe(I))
        throw I;
      return { ok: !1, reason: A };
    }
    const y = (I) => {
      const k = e.volume(M);
      return e.solidCount(I) ? e.components(I).filter((_) => e.volume(_) > 1e-9 * Math.max(k, 1)) : [];
    };
    let S, E;
    try {
      S = y(e.subtract(M, T)), E = y(e.subtract(T, M));
    } catch (I) {
      if (Oe(I))
        throw I;
      return { ok: !1, reason: A };
    }
    if (!S.length && !E.length || S.length + E.length > 64)
      return { ok: !1, reason: A };
    const P = { ...l.nodes }, C = (I, k) => {
      const _ = ge();
      return P[_] = { id: _, name: k, color: o, transform: Ze(), kind: "exact-body", bodyVersion: 1, ...Ot(e, I, k) }, _;
    };
    let R = l.current;
    try {
      if (E.length) {
        const I = E.map((_, N) => C(_, $`${v.object.label}: removed ${N + 1}`)), k = ge();
        P[k] = { id: k, name: v.object.label, color: o, transform: Ze(), kind: "boolean", operation: "subtract", inputs: [R, ...I] }, R = k;
      }
      if (S.length) {
        const I = S.map((_, N) => C(_, $`${v.object.label}: added ${N + 1}`)), k = ge();
        P[k] = { id: k, name: v.object.label, color: o, transform: Ze(), kind: "boolean", operation: "union", inputs: [R, ...I] }, R = k;
      }
    } catch (I) {
      if (I instanceof L && !Oe(I))
        return { ok: !1, reason: A };
      throw I;
    }
    const O = { nodes: l.nodes, current: l.current };
    try {
      Object.assign(l, { nodes: P, current: R });
      let I;
      try {
        I = s.lower(h(), R, !1);
      } finally {
        Object.assign(l, O);
      }
      const k = Ft(e, I, M), _ = { volume: k.volume, box: k.box, mismatch: k.mismatch };
      return k.same ? { ok: !0, state: { ...l, nodes: P, current: R }, difference: _, reason: A } : { ok: !1, reason: A, difference: _ };
    } catch (I) {
      if (Oe(I))
        throw I;
      return { ok: !1, reason: A };
    }
  };
  let g = !0;
  for (const v of f) {
    const M = d(v.shape);
    if (typeof M == "string") {
      u.push({ body: n, feature: v.object.label, type: v.object.type, outcome: "stored", reason: M }), g = !1;
      break;
    }
    let A;
    v.kind === "other" ? A = { ok: !1, reason: $`CrispCAD does not replay ${v.object.type.replace(/^PartDesign::/, "")} features yet` } : "problem" in v && v.problem ? A = { ok: !1, reason: v.problem } : A = v.kind === "fillet" || v.kind === "chamfer" ? Qm(e, v, l, h, s, M, o, i) : Jm(e, v, l, h, s, M, o);
    let T = "replayed";
    const y = "tool" in v ? v.tool : void 0;
    if (!A.ok && y) {
      const S = m(v, y, M, A.reason);
      S.ok && (A = S, T = "tool");
    }
    if (!A.ok && l.current) {
      const S = b(v, M, A.reason);
      S.ok && (A = S, T = "change");
    }
    if (A.ok)
      Object.assign(l, A.state), u.push({ body: n, feature: v.object.label, type: v.object.type, outcome: T, difference: A.difference, ...T !== "replayed" && A.reason ? { reason: A.reason } : {} });
    else if (!p(v, A.reason, A.difference)) {
      g = !1;
      break;
    }
  }
  const x = g ? u.map((v) => v.outcome).lastIndexOf("stored") : u.length, w = u.map((v, M) => M < x && v.outcome !== "stored" ? { ...v, outcome: "superseded" } : v);
  return a.push(...w), g && w.some((v) => v.outcome === "replayed" || v.outcome === "tool" || v.outcome === "change") ? l : void 0;
}
const Hs = (e) => e instanceof Error ? e.message : String(e);
function Jm(e, t, n, o, s, r, i) {
  if ("problem" in t.loops)
    return { ok: !1, reason: t.loops.problem };
  if (t.kind === "pocket" && !n.current)
    return { ok: !1, reason: $("a pocket without a body before it") };
  const a = e.bbox(r), c = 2 * Math.hypot(a.max[0] - a.min[0], a.max[1] - a.min[1], a.max[2] - a.min[2]) + 10, f = Km(t, c);
  if (!f.length)
    return { ok: !1, reason: $`CrispCAD does not replay a ${t.kind} of type ${t.type} (up to a face or shape)` };
  const u = wi(t.plane.rotation, [0, 0, 1]), l = [t.length, t.length2, ...t.planeOffset ? [t.planeOffset] : []].filter((w) => w.unbound).map((w) => w.unbound), h = (w, v) => w[0] * v[0] + w[1] * v[1] + w[2] * v[2], d = h(u, t.plane.position), p = t.planeOffset?.value ?? 0, m = t.attachedTo ? (n.ends ?? []).find((w) => w.feature === t.attachedTo && Math.abs(Math.abs(h(w.normal, u)) - 1) < 1e-9 && Math.abs(h(w.normal, t.plane.position) - (w.value + (h(w.normal, u) > 0 ? p : -p))) < 1e-6 * Math.max(1, Math.abs(w.value), Math.abs(p))) : void 0, b = t.planeOffset?.expression, g = [...n.fixedAttachments ?? [], ...!m && !b && t.attachedLabel ? [{ feature: t.object.label, attachedTo: t.attachedLabel }] : []];
  let x;
  for (const w of f) {
    const v = on(w.from), M = on(w.to) - v, A = t.plane.position.map((D, B) => D + u[B] * v), T = { ...qn(t.plane), position: A }, y = Er(Hm(w.to, w.from)), S = Er(w.from), E = du(t.loops.loops), P = {}, C = { ...n.nodes }, R = [], O = [];
    E.forEach((D, B) => {
      const X = ge(), j = ge();
      P[X] = { version: 1, id: X, name: (t.sketch?.label ?? $("Sketch")) + (E.length > 1 ? ` ${B + 1}` : ""), plane: "XY", profile: Wm(D) }, C[j] = { id: j, name: t.object.label + (E.length > 1 ? ` ${B + 1}` : ""), color: i, transform: { ...T, position: [...A] }, kind: "extrusion", featureVersion: 1, sketchId: X, distance: y ?? M, symmetric: !1 }, (S || m || b) && ["positionX", "positionY", "positionZ"].forEach((V, J) => {
        const ne = [`${Qe(t.plane.position[J])} mm`];
        S && Math.abs(u[J]) > 1e-12 ? ne.push(`${Qe(u[J])} * (${S})`) : Math.abs(u[J] * v) > 1e-12 && ne.push(`${Qe(u[J] * v)} mm`), m && Math.abs(m.normal[J]) > 1e-12 && ne.push(`${Qe(m.normal[J])} * ((${m.expression}) - ${Qe(m.value)} mm)`), b && Math.abs(u[J]) > 1e-12 && ne.push(`${Qe(u[J])} * ((${b}) - ${Qe(p)} mm)`), ne.length > 1 && R.push({ nodeId: j, property: V, expression: ne.join(" + ") });
      }), O.push(j);
    });
    let I = O[0];
    if (n.current || O.length > 1) {
      const D = ge();
      C[D] = { id: D, name: t.object.label, color: i, transform: Ze(), kind: "boolean", operation: t.kind === "pad" || !n.current ? "union" : "subtract", inputs: n.current ? [n.current, ...O] : O }, I = D;
    }
    const k = m ? `(${m.expression})${h(m.normal, u) < 0 ? " * -1" : ""}` : void 0, _ = k && b ? `(${k}) + (${b})` : k ?? (b ? `${Qe(d - p)} mm + (${b})` : void 0), N = [...n.ends ?? []];
    for (const D of [w.from, w.to]) {
      const B = Er(D);
      !B && !_ || N.push({ feature: t.object.name, normal: u, value: d + on(D), expression: `${_ ?? `${Qe(d)} mm`} + ${B ?? `${Qe(on(D))} mm`}` });
    }
    const F = { ...n, nodes: C, sketches: { ...n.sketches, ...P }, bindings: [...n.bindings, ...R], current: I, unbound: [...n.unbound, ...l], ends: N, fixedAttachments: g };
    try {
      const D = { nodes: n.nodes, sketches: n.sketches, bindings: n.bindings, current: n.current };
      Object.assign(n, { nodes: F.nodes, sketches: F.sketches, bindings: F.bindings, current: F.current });
      let B;
      try {
        B = s.lower(o(), I, !1);
      } finally {
        Object.assign(n, D);
      }
      const X = Ft(e, B, r), j = { volume: X.volume, box: X.box, mismatch: X.mismatch };
      if (X.same)
        return { ok: !0, state: F, difference: j };
      x = { ok: !1, reason: $`the replayed ${t.kind} differs from the stored shape (tried: ${f.map((V) => V.label).join(", ")})`, difference: x && !x.ok && x.difference && x.difference.volume < j.volume ? x.difference : j };
    } catch (D) {
      if (Oe(D))
        throw D;
      x = { ok: !1, reason: $`the kernel could not build the replayed ${t.kind}: ${Hs(D)}` };
    }
  }
  return x;
}
function Qm(e, t, n, o, s, r, i, a) {
  if (!n.current)
    return { ok: !1, reason: $`a ${t.kind} without a body before it` };
  if (t.kind === "chamfer" && t.chamferType !== void 0 && !/^(0|Equal distance)$/i.test(t.chamferType))
    return { ok: !1, reason: $`CrispCAD replays chamfers of equal distances only (this one: ${t.chamferType})` };
  if (!(t.size.value > 0))
    return { ok: !1, reason: $`its size is ${Qe(t.size.value)} mm` };
  const c = t.size.unbound ? [t.size.unbound] : [];
  let f;
  if (t.allEdges)
    f = "all";
  else {
    if (!t.edges.length)
      return { ok: !1, reason: $("it names no edges") };
    const p = t.baseShape ? a(t.baseShape) : void 0;
    if (!p)
      return { ok: !1, reason: $("the shape of the feature it rounds is not stored") };
    let m;
    try {
      m = Jf(p);
    } catch (M) {
      if (M instanceof Qf)
        return { ok: !1, reason: M.message };
      throw M;
    }
    let b, g;
    try {
      b = s.lower(o(), n.current, !0), g = e.topology(b);
    } catch (M) {
      if (Oe(M))
        throw M;
      return { ok: !1, reason: $`the kernel could not build the body before it: ${Hs(M)}` };
    }
    const x = e.bbox(b), w = Math.max(1, ...[0, 1, 2].map((M) => Math.max(Math.abs(x.min[M]), Math.abs(x.max[M])))), v = [];
    for (const M of t.edges) {
      const A = /^Edge(\d+)$/.exec(M);
      if (!A)
        return { ok: !1, reason: $`it names ${M}, not an edge` };
      const T = m.edges[Number(A[1]) - 1];
      if (!T)
        return { ok: !1, reason: $`${M} does not exist on the stored shape of the feature before it` };
      const y = Ym(g, T, w);
      if (typeof y == "string")
        return { ok: !1, reason: y };
      const S = qs(g, y);
      if (!S.reference)
        return { ok: !1, reason: S.reason === "seam" ? $`${M} is a seam` : $`${M} lies on a face without a stable name (a rounding made before it)` };
      v.push(S.reference);
    }
    f = { references: v };
  }
  const u = ge(), l = { id: u, name: t.object.label, color: i, transform: Ze(), kind: "exact-feature", featureVersion: 1, source: n.current, operation: t.kind, size: t.size.expression ?? t.size.value, edges: f }, h = { ...n, nodes: { ...n.nodes, [u]: l }, current: u, features: [...n.features, u], unbound: [...n.unbound, ...c] }, d = { nodes: n.nodes, current: n.current };
  try {
    Object.assign(n, { nodes: h.nodes, current: u });
    let p;
    try {
      p = s.lower(o(), u, !1);
    } finally {
      Object.assign(n, d);
    }
    const m = Ft(e, p, r), b = { volume: m.volume, box: m.box, mismatch: m.mismatch };
    return m.same ? { ok: !0, state: h, difference: b } : { ok: !1, reason: $`the replayed ${t.kind} differs from the stored shape`, difference: b };
  } catch (p) {
    if (Oe(p))
      throw p;
    return { ok: !1, reason: $`the kernel could not build the replayed ${t.kind}: ${Hs(p)}` };
  }
}
const ri = 1500, e0 = 6e4, Sr = 48, qe = 0.2, t0 = "#ccccd0", ye = (e, t) => e[0] * t[0] + e[1] * t[1] + e[2] * t[2], de = (e, t) => [e[0] - t[0], e[1] - t[1], e[2] - t[2]], It = (e, t) => [e[0] + t[0], e[1] + t[1], e[2] + t[2]], Ce = (e, t) => [e[0] * t, e[1] * t, e[2] * t], dt = (e, t) => [e[1] * t[2] - e[2] * t[1], e[2] * t[0] - e[0] * t[2], e[0] * t[1] - e[1] * t[0]], Re = (e) => Math.hypot(e[0], e[1], e[2]), yt = (e) => {
  const t = Re(e);
  return [e[0] / t, e[1] / t, e[2] / t];
}, ue = (e) => String(Number(e.toPrecision(6)) + 0), $o = (e) => `${ue(e)} mm`, ac = (e) => Math.abs(e) < 1e-12 ? "0" : e.toExponential(1), cc = (e) => e?.replace(/[\u0000-\u001f\u007f]/g, " ").replace(/\s+/g, " ").trim().slice(0, 120) || "", n0 = (e) => e && e.length === 3 && e.every((t) => Number.isFinite(t)) ? "#" + e.map((t) => Math.round(Math.min(1, Math.max(0, t)) * 255).toString(16).padStart(2, "0")).join("") : null;
function Ql(e) {
  const t = yt(e);
  for (const n of t)
    if (Math.abs(n) > 1e-9)
      return n < 0 ? Ce(t, -1) : t;
  return t;
}
const _t = (e, t, n = 1e-6) => Re(dt(e, t)) <= n;
function Qn(e) {
  const t = Math.abs(e[0]) < 0.9 ? [1, 0, 0] : [0, 1, 0];
  return yt(dt(e, t));
}
function Ui(e, t, n, o) {
  const s = [t[0], n[0], o[0], t[1], n[1], o[1], t[2], n[2], o[2]];
  return { position: [...e], rotation: Zs(s), scale: [1, 1, 1] };
}
function wn(e, t, n, o, s, r) {
  const i = [[o[0], s[0], r[0]], [o[1], s[1], r[1]], [o[2], s[2], r[2]]], a = i[0][0] + i[1][1] + i[2][2], c = Math.acos(Math.max(-1, Math.min(1, (a - 1) / 2)));
  let f = t;
  if (c > 1e-12) {
    let u = [i[2][1] - i[1][2], i[0][2] - i[2][0], i[1][0] - i[0][1]];
    if (Re(u) < 1e-9) {
      const l = [[i[0][0] + 1, i[0][1], i[0][2]], [i[1][0], i[1][1] + 1, i[1][2]], [i[2][0], i[2][1], i[2][2] + 1]], h = [0, 1, 2].map((d) => [l[0][d], l[1][d], l[2][d]]);
      u = h.reduce((d, p) => Re(p) > Re(d) ? p : d, h[0]);
    }
    f = e.rotate(t, yt(u), c * 180 / Math.PI, [0, 0, 0]);
  }
  return Re(n) > 0 ? e.translate(f, n) : f;
}
function Ao(e) {
  if (e.curve === "line")
    return e.points.length >= 2;
  if (e.curve !== "bspline" || e.points.length < 2)
    return !1;
  const t = e.points[0], n = e.points[e.points.length - 1], o = de(n, t), s = Re(o);
  if (s < 1e-12)
    return !1;
  const r = Ce(o, 1 / s);
  return e.points.every((i) => Re(Yt(i, t, r)) <= 1e-7 * Math.max(1, s));
}
function mn(e, t) {
  const n = e.topology(t), o = n.faces.map(() => []);
  for (const i of n.edges)
    for (const a of i.faces)
      o[a]?.push(i.index);
  const s = e.bbox(t), r = Math.max(1, ...[0, 1, 2].map((i) => s.max[i] - s.min[i]));
  return { topology: n, faceEdges: o, span: r, tol: 1e-6 * r + 1e-7 };
}
const ii = (e, t) => e.faceEdges[t].flatMap((n) => e.topology.edges[n].points);
function Ks(e, t, n, o) {
  let s = 1 / 0, r = -1 / 0;
  for (const i of ii(e, t)) {
    const a = ye(de(i, n), o);
    s = Math.min(s, a), r = Math.max(r, a);
  }
  return [s, r];
}
const Yt = (e, t, n) => {
  const o = de(e, t);
  return de(o, Ce(n, ye(o, n)));
};
function ef(e) {
  if (!e.axis)
    return !1;
  const t = e.axis.origin, n = yt(e.axis.direction);
  return ye(e.normal, Yt(e.point, t, n)) < 0;
}
function o0(e, t, n) {
  const o = Qn(n), s = dt(n, o), r = e.map((a) => {
    const c = Yt(a, t, n);
    return Re(c) < 1e-12 ? NaN : Math.atan2(ye(c, s), ye(c, o));
  }).filter((a) => !Number.isNaN(a)).sort((a, c) => a - c);
  if (r.length < 3)
    return !1;
  let i = r[0] + 2 * Math.PI - r[r.length - 1];
  for (let a = 1; a < r.length; a++)
    i = Math.max(i, r[a] - r[a - 1]);
  return i < 40 * Math.PI / 180;
}
function s0(e, t, n, o) {
  for (const s of e.faceEdges[t]) {
    const r = e.topology.edges[s];
    if (r.curve === "circle" && r.center && r.radius !== void 0 && Math.abs(ye(de(r.center, n.origin), n.dir) - o) <= e.tol * 10)
      return r.radius;
  }
}
function tf(e) {
  const { topology: t, tol: n } = e, o = t.faces, s = [], r = (c) => {
    const f = Ql(c.axis.direction), u = c.axis.origin;
    return { dir: f, o: u, found: s.find((l) => _t(l.dir, f, 1e-6) && Re(Yt(u, l.origin, l.dir)) <= n * 100) };
  }, i = [];
  for (const c of o) {
    if (c.surface !== "cylinder" && c.surface !== "cone" || !c.axis)
      continue;
    if (c.surface === "cone" && Re(Yt(c.point, c.axis.origin, yt(c.axis.direction))) <= n * 10) {
      i.push(c);
      continue;
    }
    if (!ef(c))
      continue;
    const { dir: f, o: u, found: l } = r(c);
    l ? l.faces.push(c.index) : s.push({ origin: de(u, Ce(f, ye(u, f))), dir: f, faces: [c.index] });
  }
  for (const c of i) {
    const f = r(c).found;
    f && e.faceEdges[c.index].some((u) => t.edges[u].faces.some((l) => f.faces.includes(l))) && f.faces.push(c.index);
  }
  const a = [];
  for (const c of s) {
    const f = [];
    for (const h of c.faces) {
      const d = o[h];
      let [p, m] = Ks(e, h, c.origin, c.dir);
      if (d.surface === "cone" && m - p <= n * 10) {
        const v = p, M = s0(e, h, c, v), A = Re(Yt(d.normal, [0, 0, 0], c.dir)), T = Math.abs(ye(d.normal, c.dir));
        if (M !== void 0 && T > 1e-9) {
          const y = ye(de(d.point, c.origin), c.dir), S = v + Math.sign(y - v || 1) * M * A / T;
          p = Math.min(v, S), m = Math.max(v, S);
        }
      }
      const b = (v) => {
        for (const T of e.faceEdges[h]) {
          const y = t.edges[T];
          if (y.curve === "circle" && y.center && y.radius !== void 0 && Math.abs(ye(de(y.center, c.origin), c.dir) - v) <= n * 10)
            return y.radius;
        }
        if (d.surface === "cylinder")
          return d.radius;
        let M = 0, A = 0;
        for (const T of ii(e, h))
          Math.abs(ye(de(T, c.origin), c.dir) - v) <= n * 10 && (M += Re(Yt(T, c.origin, c.dir)), A++);
        return A ? M / A : 0;
      }, g = d.surface === "cylinder" ? d.radius : b(p), x = d.surface === "cylinder" ? d.radius : b(m), w = f.find((v) => v.kind === d.surface && Math.abs(v.s0 - p) <= n * 10 && Math.abs(v.s1 - m) <= n * 10 && Math.abs(v.r0 - g) <= n * 10 && Math.abs(v.r1 - x) <= n * 10);
      w ? w.faces.push(h) : f.push({ kind: d.surface, faces: [h], s0: p, s1: m, r0: g, r1: x });
    }
    const u = f.filter((h) => o0(h.faces.flatMap((d) => ii(e, d)), c.origin, c.dir));
    u.sort((h, d) => h.s0 - d.s0);
    const l = [];
    for (const h of u) {
      const d = l[l.length - 1];
      d && Math.abs(d[d.length - 1].s1 - h.s0) <= n * 10 ? d.push(h) : l.push([h]);
    }
    for (const h of l) {
      const d = h[0], p = h[h.length - 1], m = (N, F, D) => {
        if (N.kind === "cone" && D <= n * 10)
          return "tip";
        for (const B of N.faces)
          for (const X of e.faceEdges[B]) {
            const j = t.edges[X];
            if (!(j.curve !== "circle" || !j.center || Math.abs(ye(de(j.center, c.origin), c.dir) - F) > n * 10))
              for (const V of j.faces) {
                if (N.faces.includes(V))
                  continue;
                const J = o[V];
                if (J.surface === "plane" && _t(J.normal, c.dir, 1e-6) && e.faceEdges[V].every((ne) => {
                  const Q = t.edges[ne];
                  return Q.curve === "circle" && Q.center && Re(Yt(Q.center, c.origin, c.dir)) <= n * 10 && Math.abs(ye(de(Q.center, c.origin), c.dir) - F) <= n * 10;
                }))
                  return "floor";
              }
          }
        return "open";
      }, b = m(d, d.s0, d.r0), g = m(p, p.s1, p.r1);
      if (b !== "open" && g !== "open")
        continue;
      const x = b === "open" && (g !== "open" ? !0 : d.r0 > p.r1 + n * 10), w = x ? c.dir : Ce(c.dir, -1), v = x ? d.s0 : p.s1, M = It(c.origin, Ce(c.dir, v)), T = (x ? h : [...h].reverse()).map((N) => x ? { kind: N.kind, from: N.s0 - v, to: N.s1 - v, r0: N.r0, r1: N.r1 } : { kind: N.kind, from: v - N.s1, to: v - N.s0, r0: N.r1, r1: N.r0 }), y = b === "open" && g === "open", S = p.s1 - d.s0, E = b === "tip" || g === "tip", P = [];
      let C = T;
      const R = (N, F, D) => !!F && N.kind === "cone" && F.kind === "cylinder" && Math.abs((D === "in" ? N.r0 - N.r1 : N.r1 - N.r0) - (N.to - N.from)) <= n * 100 && Math.abs((D === "in" ? N.r1 : N.r0) - F.r0) <= n * 100 && N.to - N.from > n * 100;
      R(C[0], C[1], "in") && (P.push({ at: "mouth", size: C[0].to - C[0].from }), C = C.slice(1));
      const O = C[C.length - 1];
      y && C.length > 1 && R(O, C[C.length - 2], "out") && (P.push({ at: "end", size: O.to - O.from }), C = C.slice(0, -1));
      let I;
      if (C.length >= 2 && C[0].kind === "cone" && C[1].kind === "cylinder" && C[0].r0 > C[0].r1 + n * 10 && C[0].r1 > n * 10 && Math.abs(C[0].r1 - C[1].r0) <= n * 100 && C[0].to - C[0].from > n * 10) {
        const N = C[0], F = N.to - N.from, D = N.r0 * F / (N.r0 - N.r1);
        (y || D <= S + n * 10) && (I = { radius: N.r0, depth: F, angle: 2 * Math.atan2(N.r0 - N.r1, F) * 180 / Math.PI }, C = C.slice(1));
      }
      let k;
      if (E && C.length >= 2) {
        const N = C[C.length - 1], F = C[C.length - 2];
        if (N.kind === "cone" && F.kind === "cylinder" && N.r1 <= n * 10 && N.r0 > n * 10 && Math.abs(N.r0 - F.r0) <= n * 100 && N.to - N.from > n * 10) {
          const D = N.to - N.from;
          k = { radius: N.r0, depth: D, angle: 2 * Math.atan2(N.r0, D) * 180 / Math.PI, at: N.from }, C = C.slice(0, -1);
        }
      }
      const _ = (!E || !!k) && C.length > 0 && C.every((N) => N.kind === "cylinder") && C.every((N, F) => F === 0 || N.r0 < C[F - 1].r0 - n * 10);
      a.push({ faces: h.flatMap((N) => N.faces), mouth: M, dir: w, segments: T, through: y, length: S, tip: E, plain: _, core: C, rims: P, ...I ? { countersink: I } : {}, ...k ? { drillTip: k } : {} });
    }
  }
  return a;
}
function Gi(e, t) {
  const n = Qn(t.dir), o = dt(t.dir, n), s = t.segments.map((r) => {
    const i = r.to - r.from, a = r.kind === "cylinder" ? e.cylinder(r.r0, i) : e.cone(Math.max(r.r0, 0), Math.max(r.r1, 0), i);
    return wn(e, a, It(t.mouth, Ce(t.dir, (r.from + r.to) / 2)), n, o, t.dir);
  });
  return s.length > 1 ? e.union(s[0], ...s.slice(1)) : s[0];
}
function nf(e) {
  return e.core.map((t, n) => ({ radius: t.r0, length: qe + (e.through && n === e.core.length - 1 ? e.length + qe : t.to) }));
}
function of(e, t) {
  const n = Qn(t.dir), o = dt(t.dir, n), s = nf(t).map((r) => wn(e, e.cylinder(r.radius, r.length), It(t.mouth, Ce(t.dir, r.length / 2 - qe)), n, o, t.dir));
  if (t.countersink) {
    const r = t.countersink.radius / Math.tan(t.countersink.angle * Math.PI / 360);
    s.push(wn(e, e.cone(t.countersink.radius, 0, r), It(t.mouth, Ce(t.dir, r / 2)), n, o, t.dir)), s.push(wn(e, e.cylinder(t.countersink.radius, qe), It(t.mouth, Ce(t.dir, -qe / 2)), n, o, t.dir));
  }
  return t.drillTip && s.push(wn(e, e.cone(t.drillTip.radius, 0, t.drillTip.depth), It(t.mouth, Ce(t.dir, t.drillTip.at + t.drillTip.depth / 2)), n, o, t.dir)), s.length > 1 ? e.union(s[0], ...s.slice(1)) : s[0];
}
function ji(e, t) {
  const n = Qn(t.dir), o = dt(t.dir, n), s = Gi(e, t), r = t.segments[0].r0, i = wn(e, e.cylinder(r, qe), It(t.mouth, Ce(t.dir, -qe / 2)), n, o, t.dir);
  let a = e.union(s, i);
  if (t.through) {
    const c = t.segments[t.segments.length - 1];
    a = e.union(a, wn(e, e.cylinder(c.r1, qe), It(t.mouth, Ce(t.dir, t.length + qe / 2)), n, o, t.dir));
  }
  return a;
}
const r0 = (e) => `${e.through ? "T" : "B"}|${e.tip ? "P" : ""}|${e.segments.map((t) => `${t.kind[1]}${t.r0.toFixed(4)}/${t.r1.toFixed(4)}@${t.from.toFixed(4)}-${t.to.toFixed(4)}`).join(";")}${e.through ? `|${e.length.toFixed(4)}` : ""}`;
function lc(e, t, n) {
  const { topology: o } = e, s = e.faceEdges[t].map((a) => o.edges[a]).filter((a) => Ao(a) && _t(yt(de(a.points[a.points.length - 1], a.points[0])), n, 1e-6)), r = /* @__PURE__ */ new Set();
  for (const a of s)
    for (const c of a.faces)
      c !== t && r.add(c);
  const i = [...r];
  if (i.length === 2 && i.every((a) => o.faces[a].surface === "plane"))
    return [i[0], i[1]];
}
function fc(e, t, n, o, s) {
  const r = dt(t, o);
  if (Re(r) < 1e-9)
    return;
  const i = ye(t, de(e, s)), a = ye(o, de(n, s)), c = ye(t, o), f = 1 - c * c, u = (i - c * a) / f, l = (a - c * i) / f;
  return It(s, It(Ce(t, u), Ce(o, l)));
}
function i0(e, t) {
  const n = e.topology.faces[t], o = e.tol * 10;
  if (n.surface === "cylinder" && n.axis && n.radius) {
    const s = yt(n.axis.direction), r = n.axis.origin, i = n.radius, a = lc(e, t, s);
    if (!a)
      return;
    const [c, f] = a.map((v) => e.topology.faces[v]), u = ye(de(r, c.point), c.normal), l = ye(de(r, f.point), f.normal);
    if (Math.abs(Math.abs(u) - i) > o || Math.abs(Math.abs(l) - i) > o || !_t(dt(c.normal, f.normal), s, 1e-4) && Re(dt(c.normal, f.normal)) > 1e-9)
      return;
    const h = fc(c.point, c.normal, f.point, f.normal, r);
    if (!h)
      return;
    const d = de(r, Ce(c.normal, u)), p = de(r, Ce(f.normal, l));
    if (Re(Yt(h, r, s)) < 1e-9)
      return;
    const m = It(r, Ce(yt(Yt(h, r, s)), i)), [b, g] = Ks(e, t, r, s), x = (v) => de(v, Ce(s, ye(de(v, r), s))), w = x(h);
    return { kind: "fillet", face: t, size: i, corner: w, dir: s, s0: b, s1: g, convex: !ef(n), points: [w, x(d), x(p)], arcMiddle: x(m) };
  }
  if (n.surface === "plane") {
    const s = e.faceEdges[t].map((y) => e.topology.edges[y]).filter(Ao);
    if (s.length !== 4)
      return;
    const r = [...s].sort((y, S) => S.length - y.length), i = yt(de(r[0].points[r[0].points.length - 1], r[0].points[0])), a = lc(e, t, i);
    if (!a)
      return;
    const [c, f] = a.map((y) => e.topology.faces[y]);
    if (_t(c.normal, n.normal, 1e-6) || _t(f.normal, n.normal, 1e-6))
      return;
    const u = r[0].points[0], l = fc(c.point, c.normal, f.point, f.normal, u);
    if (!l)
      return;
    const h = (y) => {
      const S = s.find((E) => E.faces.includes(y) && _t(yt(de(E.points[E.points.length - 1], E.points[0])), i, 1e-6));
      return S ? S.points[0] : void 0;
    }, d = h(a[0]), p = h(a[1]);
    if (!d || !p)
      return;
    const m = (y) => de(y, Ce(i, ye(de(y, u), i))), b = m(l), g = m(d), x = m(p), w = Re(de(g, b)), v = Re(de(x, b)), M = ye(n.normal, de(b, g)) > 0, [A, T] = Ks(e, t, u, i);
    return { kind: "chamfer", face: t, size: Math.min(w, v), ...Math.abs(w - v) > o ? { size2: Math.max(w, v) } : {}, corner: b, dir: i, s0: A, s1: T, convex: M, points: [b, g, x] };
  }
}
function uc(e, t) {
  const n = t.points[0], o = t.dir, s = ye(dt(de(t.points[1], n), de(t.points[2], n)), o), [r, i] = s >= 0 ? [t.points[1], t.points[2]] : [t.points[2], t.points[1]], a = yt(de(r, n)), c = yt(dt(o, a)), f = (p) => [ye(de(p, n), a), ye(de(p, n), c)], u = f(r), l = f(i), h = t.arcMiddle ? [{ kind: "line", to: u }, { kind: "arc", via: f(t.arcMiddle), to: l }, { kind: "line", to: [0, 0] }] : [{ kind: "line", to: u }, { kind: "line", to: l }, { kind: "line", to: [0, 0] }], d = e.profile.path([0, 0], h);
  return wn(e, e.extrude(d, t.s1 - t.s0), It(n, Ce(o, t.s0)), a, c, o);
}
const fo = (e, t, n) => Math.hypot(e[0] - t[0], e[1] - t[1]) <= n;
function Ws(e) {
  if (e.kind === "circle")
    return Math.PI * e.radius * e.radius;
  let t = 0;
  const n = e.points.length;
  for (let o = 0; o < n; o++) {
    const s = e.points[o], r = e.points[(o + 1) % n], i = e.bulges[o] ?? 0;
    if (t += (s[0] * r[1] - r[0] * s[1]) / 2, i) {
      const a = Math.hypot(r[0] - s[0], r[1] - s[1]), c = 4 * Math.atan(Math.abs(i)), f = a / (2 * Math.sin(c / 2));
      t += Math.sign(i) * f * f / 2 * (c - Math.sin(c));
    }
  }
  return t;
}
function ir(e) {
  if (e.kind === "circle")
    return e;
  let t = e.points, n = e.bulges;
  if (Ws(e) < 0) {
    const s = t.length;
    t = [...t].reverse(), n = t.map((r, i) => -(e.bulges[(s - 2 - i + s) % s] ?? 0));
  }
  let o = 0;
  return t.forEach((s, r) => {
    const i = t[o];
    (s[0] < i[0] - 1e-7 || Math.abs(s[0] - i[0]) <= 1e-7 && s[1] < i[1]) && (o = r);
  }), { kind: "outline", points: [...t.slice(o), ...t.slice(0, o)], bulges: [...n.slice(o), ...n.slice(0, o)] };
}
function hs(e, t, n) {
  return e.kind !== t.kind ? !1 : e.kind === "circle" && t.kind === "circle" ? fo(e.center, t.center, n) && Math.abs(e.radius - t.radius) <= n : e.kind !== "outline" || t.kind !== "outline" || e.points.length !== t.points.length ? !1 : e.points.every((o, s) => fo(o, t.points[s], n) && Math.abs((e.bulges[s] ?? 0) - (t.bulges[s] ?? 0)) <= 1e-6);
}
function sf(e) {
  if (e.kind === "circle")
    return Array.from({ length: 64 }, (o, s) => [e.center[0] + e.radius * Math.cos(s * Math.PI / 32), e.center[1] + e.radius * Math.sin(s * Math.PI / 32)]);
  const t = [], n = e.points.length;
  for (let o = 0; o < n; o++) {
    const s = e.points[o], r = e.points[(o + 1) % n], i = e.bulges[o] ?? 0;
    if (t.push(s), !i)
      continue;
    const a = 4 * Math.atan(i), c = Math.hypot(r[0] - s[0], r[1] - s[1]), f = c / (2 * Math.sin(Math.abs(a) / 2)), u = [(s[0] + r[0]) / 2, (s[1] + r[1]) / 2], l = -(r[1] - s[1]) / c, h = (r[0] - s[0]) / c, d = f * Math.cos(Math.abs(a) / 2) * Math.sign(a), p = [u[0] + l * d, u[1] + h * d], m = Math.atan2(s[1] - p[1], s[0] - p[0]);
    for (let b = 1; b < 16; b++) {
      const g = m + a * b / 16;
      t.push([p[0] + f * Math.cos(g), p[1] + f * Math.sin(g)]);
    }
  }
  return t;
}
function a0(e, t) {
  let n = !1;
  for (let o = 0, s = t.length - 1; o < t.length; s = o++) {
    const r = t[o], i = t[s];
    r[1] > e[1] != i[1] > e[1] && e[0] < (i[0] - r[0]) * (e[1] - r[1]) / (i[1] - r[1]) + r[0] && (n = !n);
  }
  return n;
}
function hc(e, t) {
  if (e.kind === "circle")
    return [...e.center];
  const n = sf(ir(e));
  let o = 0, s = -1;
  for (let f = 0; f < n.length; f++) {
    const u = n[f], l = n[(f + 1) % n.length], h = Math.hypot(l[0] - u[0], l[1] - u[1]);
    h > s && (s = h, o = f);
  }
  const r = n[o], i = n[(o + 1) % n.length], a = s, c = Math.max(t * 100, Math.min(a * 0.01, 0.01));
  return [(r[0] + i[0]) / 2 - (i[1] - r[1]) / a * c, (r[1] + i[1]) / 2 + (i[0] - r[0]) / a * c];
}
const ai = (e, t) => t.kind === "circle" ? Math.hypot(e[0] - t.center[0], e[1] - t.center[1]) < t.radius : a0(e, sf(t)), dc = (e, t) => t.some((n) => ai(e, n.outer) && !n.inner.some((o) => ai(e, o)));
function rf(e, t, n, o, s) {
  const { topology: r } = e, i = (u) => [ye(u, n), ye(u, o)], a = [], c = [];
  for (const u of e.faceEdges[t]) {
    const l = r.edges[u], h = l.points;
    if (l.curve === "circle" && l.center && l.radius !== void 0) {
      if (l.closed) {
        c.push({ kind: "circle", center: i(l.center), radius: l.radius });
        continue;
      }
      const d = i(l.center), p = i(h[0]), m = i(h[h.length - 1]), b = i(h[Math.floor(h.length / 2)]), g = (A) => Math.atan2(A[1] - d[1], A[0] - d[0]), x = (A) => (A % (2 * Math.PI) + 2 * Math.PI) % (2 * Math.PI), w = x(g(m) - g(p)), M = x(g(b) - g(p)) < w ? w : -(2 * Math.PI - w);
      a.push({ a: p, b: m, bulge: Math.tan(M / 4) });
    } else if (Ao(l))
      a.push({ a: i(h[0]), b: i(h[h.length - 1]), bulge: 0 });
    else
      throw new Error($`its section holds a ${l.curve} curve, which an outline cannot hold`);
  }
  const f = /* @__PURE__ */ new Set();
  for (let u = 0; u < a.length; u++) {
    if (f.has(u))
      continue;
    f.add(u);
    const l = [a[u].a], h = [a[u].bulge];
    let d = a[u].b;
    for (let p = 0; p < a.length && !fo(d, l[0], s * 100); p++) {
      let m = -1, b = !1;
      for (let x = 0; x < a.length && m < 0; x++)
        f.has(x) || (fo(a[x].a, d, s * 100) ? m = x : fo(a[x].b, d, s * 100) && (m = x, b = !0));
      if (m < 0)
        throw new Error($("its section does not close"));
      f.add(m);
      const g = a[m];
      l.push(b ? g.b : g.a), h.push(b ? -g.bulge : g.bulge), d = b ? g.a : g.b;
    }
    if (!fo(d, l[0], s * 100))
      throw new Error($("its section does not close"));
    c.push(ir({ kind: "outline", points: l, bulges: h }));
  }
  return c;
}
function ds(e, t, n, o, s) {
  let r;
  if (t.kind === "circle")
    r = e.profile.translate(e.profile.circle(t.radius), t.center);
  else {
    const i = ir(t), a = i.points, c = a.length, f = [];
    for (let u = 0; u < c; u++) {
      const l = a[u], h = a[(u + 1) % c], d = i.bulges[u] ?? 0;
      if (!d) {
        f.push({ kind: "line", to: h });
        continue;
      }
      const p = 4 * Math.atan(d), m = Math.hypot(h[0] - l[0], h[1] - l[1]), b = m / (2 * Math.sin(Math.abs(p) / 2)), g = [(l[0] + h[0]) / 2, (l[1] + h[1]) / 2], x = -(h[1] - l[1]) / m, w = (h[0] - l[0]) / m, v = b * Math.cos(Math.abs(p) / 2) * Math.sign(p), M = [g[0] + x * v, g[1] + w * v], A = Math.atan2(l[1] - M[1], l[0] - M[0]) + p / 2;
      f.push({ kind: "arc", via: [M[0] + b * Math.cos(A), M[1] + b * Math.sin(A)], to: h });
    }
    r = e.profile.path(a[0], f);
  }
  return wn(e, e.extrude(r, s), Ce(n.d, o), n.u, n.v, n.d);
}
function c0(e, t, n) {
  let o = t;
  const s = [];
  for (let r = 0; r < 12; r++) {
    const i = mn(e, o), { topology: a, tol: c } = i, f = e.volume(o);
    let u = !1;
    for (const l of a.faces) {
      if (l.surface !== "plane" || Math.abs(ye(l.normal, n)) > 1e-6)
        continue;
      const h = yt(l.normal), d = ye(l.point, h), p = /* @__PURE__ */ new Set();
      for (const y of i.faceEdges[l.index])
        for (const S of a.edges[y].faces)
          S !== l.index && p.add(S);
      if (!p.size)
        continue;
      const m = [...p];
      if (!m.every((y) => {
        const S = a.faces[y];
        return S.surface === "plane" ? Math.abs(ye(S.normal, h)) < 1e-6 : S.surface === "cylinder" && S.axis ? _t(S.axis.direction, h, 1e-6) : !1;
      }))
        continue;
      const g = m.map((y) => Ks(i, y, [0, 0, 0], h)), x = g.every(([y, S]) => y >= d - c * 10 && S > d + c * 10), w = !x && g.every(([y, S]) => S <= d + c * 10 && y < d - c * 10);
      if (!x && !w)
        continue;
      const { u: v, v: M } = ci(i, h);
      let A;
      try {
        A = rf(i, l.index, v, M, c);
      } catch {
        continue;
      }
      if (A.length !== 1)
        continue;
      const T = A[0];
      if (x) {
        const y = Math.min(...g.map(([, E]) => E)), S = y - d;
        if (!(S > c * 10))
          continue;
        try {
          const E = ds(e, T, { d: h, u: v, v: M }, d, S), P = ds(e, T, { d: h, u: v, v: M }, d, S + qe), C = e.union(o, E);
          if (!Ft(e, e.subtract(C, P), o).same)
            continue;
          o = C, s.push({ kind: "pocket", frame: { d: h, u: v, v: M }, loop: T, from: y, distance: S }), u = !0;
          break;
        } catch (E) {
          if (Oe(E))
            throw E;
          continue;
        }
      } else {
        const y = Math.max(...g.map(([P]) => P)), S = d - y;
        if (!(S > c * 10))
          continue;
        let E = 1 / 0;
        for (const P of a.edges)
          for (const C of P.points)
            E = Math.min(E, ye(C, h));
        if (y <= E + c * 10)
          continue;
        try {
          const P = ds(e, T, { d: h, u: v, v: M }, y, S);
          if (e.volume(P) >= 0.5 * f)
            continue;
          const C = ds(e, T, { d: h, u: v, v: M }, y, S + qe), R = e.subtract(o, C);
          if (!Ft(e, e.union(R, P), o).same)
            continue;
          o = R, s.push({ kind: "boss", frame: { d: h, u: v, v: M }, loop: T, from: y, distance: S }), u = !0;
          break;
        } catch (P) {
          if (Oe(P))
            throw P;
          continue;
        }
      }
    }
    if (!u)
      break;
  }
  return { base: o, features: s };
}
function pc(e, t, n, o, s, r, i) {
  const [, a] = e.splitByPlane(t, n, r), c = mn(e, a), { topology: f } = c, u = [];
  for (const l of f.faces) {
    if (l.surface !== "plane" || ye(l.normal, n) < 1 - 1e-9 || Math.abs(ye(l.point, n) - r) > i * 10)
      continue;
    const h = rf(c, l.index, o, s, i);
    h.length && (h.sort((d, p) => Math.abs(Ws(p)) - Math.abs(Ws(d))), u.push({ outer: h[0], inner: h.slice(1) }));
  }
  return u;
}
function ps(e, t, n) {
  return e.topology.faces.map((o) => n.has(o.index) ? "wall" : o.surface === "plane" ? _t(o.normal, t, 1e-7) ? "cap" : Math.abs(ye(o.normal, t)) < 1e-7 ? "wall" : "blend" : (o.surface === "cylinder" || o.surface === "extrusion") && o.axis && _t(o.axis.direction, t, 1e-7) ? "wall" : o.surface === "cylinder" ? "blend" : "other");
}
function mc(e) {
  const t = [], n = (o) => {
    const s = Ql(o);
    t.some((r) => _t(r, s, 1e-7)) || t.push(s);
  };
  for (const o of e.topology.faces)
    o.surface === "plane" && n(o.normal);
  for (const o of e.topology.faces)
    o.surface === "cylinder" && o.axis && n(o.axis.direction);
  return t.slice(0, 24);
}
function ms(e, t, n) {
  const o = [];
  return e.topology.faces.forEach((s, r) => {
    if (n[r] === "cap") {
      const i = ye(s.point, t);
      o.some((a) => Math.abs(a - i) <= e.tol * 10) || o.push(i);
    }
  }), o.sort((s, r) => s - r);
}
function ci(e, t) {
  const n = [[1, 0, 0], [0, 1, 0], [0, 0, 1]], o = n.findIndex((i) => _t(i, t, 1e-9));
  if (o >= 0) {
    const i = n[(o + 1) % 3];
    return { u: i, v: dt(t, i) };
  }
  let s;
  for (const i of e.topology.faces)
    i.surface === "plane" && Math.abs(ye(i.normal, t)) < 1e-7 && (!s || i.area > s.area) && (s = i);
  const r = s ? yt(dt(s.normal, t)) : Qn(t);
  return { u: r, v: dt(t, r) };
}
function af(e, t) {
  let n = t.slice(0, 36);
  for (let o = 2; e.used.has(n); o++)
    n = `${t.slice(0, 32)}_${o}`;
  return e.used.add(n), n;
}
function sn(e, t, n) {
  const o = af(e, t);
  return e.parameters[o] = { expression: $o(n), unit: "mm" }, o;
}
function gc(e, t, n) {
  const o = Math.abs(n - Math.round(n * 10) / 10) < 1e-3 ? Math.round(n * 10) / 10 : n, s = af(e, t);
  return e.parameters[s] = { expression: `${ue(o)} deg`, unit: "deg" }, s;
}
function l0(e, t) {
  const n = (o) => {
    if (o.kind === "circle")
      return { kind: "circle", id: ge(), center: [o.center[0], t ? -o.center[1] : o.center[1]], radius: o.radius, segments: 64 };
    const s = o.points.map((a) => [a[0], t ? -a[1] : a[1]]), r = o.bulges.map((a) => t ? -a : a), i = ir({ kind: "outline", points: s, bulges: r });
    return { kind: "outline", id: ge(), points: i.points.map((a) => [a[0], a[1]]), bulges: [...i.bulges] };
  };
  return e.length === 1 ? n(e[0]) : { kind: "region", id: ge(), loops: e.map(n) };
}
function Gn(e, t, n, o, s, r, i, a = !1) {
  const c = ge(), f = ge(), { d: u, u: l, v: h } = s, d = l0(o, a);
  e.sketches[c] = { version: 1, id: c, name: t, plane: "XY", profile: d };
  const p = a ? Ce(u, -1) : u, m = a ? Ce(h, -1) : h;
  return e.nodes[f] = { id: f, name: t, color: n, transform: Ui(Ce(u, r), l, m, p), kind: "extrusion", featureVersion: 1, sketchId: c, distance: i, symmetric: !1 }, f;
}
function _n(e, t, n, o, s) {
  if (s.length === 1)
    return s[0];
  const r = ge();
  return e.nodes[r] = { id: r, name: t, color: n, transform: Ze(), kind: "boolean", operation: o, inputs: s }, r;
}
function f0(e, t, n, o, s, r) {
  const i = ge(), a = ge(), c = Qn(o.dir), f = dt(o.dir, c);
  return e.sketches[i] = { version: 1, id: i, name: t, plane: "XY", profile: { kind: "circle", id: ge(), radius: s, segments: 64 } }, e.nodes[a] = { id: a, name: t, color: n, transform: Ui(de(o.mouth, Ce(o.dir, qe)), c, f, o.dir), kind: "extrusion", featureVersion: 1, sketchId: i, distance: r, symmetric: !1 }, a;
}
function bc(e, t, n, o, s, r, i, a, c, f, u) {
  const l = s === "tip" ? -0.02 : -0.1;
  let h = s === "tip" ? e.drillTipSketch : e.countersinkSketch;
  h || (h = ge(), e.sketches[h] = { version: 1, id: h, name: s === "tip" ? $("Drill point cone") : $("Countersink cone"), plane: "XZ", profile: { kind: "outline", id: ge(), points: [[0, l], [1, l], [1, 0], [0, 1]], bulges: [0, 0, 0, 0] } }, s === "tip" ? e.drillTipSketch = h : e.countersinkSketch = h);
  const d = ge(), p = Qn(o.dir), m = dt(o.dir, p), b = { ...Ui(r, p, m, o.dir), scale: [i, i, a] };
  e.nodes[d] = { id: d, name: t, color: n, transform: b, kind: "revolution", featureVersion: 1, sketchId: h, angle: 360, axisOffset: 0 };
  const g = `(${c} / 2) / (1 mm)`, x = `(${c} / (2 * tan(${f} / 2))) / (1 mm)`;
  return e.bindings.push({ nodeId: d, property: "scaleX", expression: g }, { nodeId: d, property: "scaleY", expression: g }, { nodeId: d, property: "scaleZ", expression: x }), u && ["positionX", "positionY", "positionZ"].forEach((w, v) => {
    Math.abs(o.dir[v]) > 1e-12 && e.bindings.push({ nodeId: d, property: w, expression: `${$o(o.mouth[v])} + ${ue(o.dir[v])} * ${u}` });
  }), d;
}
function fn(e) {
  if (e.kind === "circle")
    return $`circle Ø${ue(e.radius * 2)} mm`;
  const t = e.points.length, n = e.bulges.filter((o) => Math.abs(o) > 1e-12).length;
  if (t === 4 && !n) {
    const o = e.points.map((r, i) => {
      const a = e.points[(i + 1) % 4];
      return [a[0] - r[0], a[1] - r[1]];
    });
    if (o.every((r, i) => {
      const a = o[(i + 1) % 4];
      return Math.abs(r[0] * a[0] + r[1] * a[1]) <= 1e-6 * Math.hypot(...r) * Math.hypot(...a);
    }))
      return $`rectangle ${ue(Math.hypot(...o[0]))} × ${ue(Math.hypot(...o[1]))} mm`;
  }
  return n ? $`outline of ${t - n} straight sides and ${n} arcs` : $`outline of ${t} sides`;
}
function u0(e) {
  if (e.kind !== "outline")
    return [];
  const t = [];
  return e.points.forEach((n, o) => {
    const s = e.points[(o + 1) % e.points.length], r = e.bulges[o];
    if (!r)
      return;
    const i = 4 * Math.atan(Math.abs(r)), a = Math.hypot(s[0] - n[0], s[1] - n[1]) / (2 * Math.sin(i / 2));
    t.some((c) => Math.abs(c - a) < 1e-6) || t.push(a);
  }), t;
}
function h0(e, t, n) {
  if (typeof e.removeFillets != "function")
    return;
  const o = [];
  for (const p of n.topology.faces)
    if (p.surface === "cylinder" && p.radius)
      o.push({ point: p.point, radius: p.radius, surface: p.surface });
    else if (p.surface !== "plane" && p.surface !== "cylinder") {
      let m = 1 / 0;
      const b = [];
      for (const g of n.faceEdges[p.index]) {
        const x = n.topology.edges[g];
        x.curve === "circle" && x.radius !== void 0 && (!x.closed && x.radius < m ? m = x.radius : x.closed && b.push(x.radius));
      }
      if (!Number.isFinite(m) && b.length >= 2) {
        const g = Math.max(...b) - Math.min(...b);
        g > n.tol * 10 && (m = g);
      }
      Number.isFinite(m) && m > n.tol * 10 && o.push({ point: p.point, radius: m, surface: p.surface });
    }
  if (!o.length)
    return;
  let s;
  try {
    s = e.removeFillets(t, void 0, { partial: !0 });
  } catch (p) {
    if (Oe(p))
      throw p;
    return;
  }
  if (!e.isValid(s) || Ft(e, s, t).same)
    return;
  const r = mn(e, s), i = Math.max(n.tol * 20, 1e-4), a = o.filter((p) => !r.topology.faces.some((m) => m.surface === p.surface && m.radius !== void 0 && Math.abs(m.radius - p.radius) <= i)), c = a.length ? a : o, f = (p) => {
    const m = p.points[0], b = p.points[p.points.length - 1];
    return p.points.length <= 2 || Ao(p) ? [(m[0] + b[0]) / 2, (m[1] + b[1]) / 2, (m[2] + b[2]) / 2] : p.points[Math.floor(p.points.length / 2)];
  }, u = n.topology.edges.map((p) => ({ a: p.points[0], b: p.points[p.points.length - 1], mid: f(p), curve: p.curve, center: p.center, radius: p.radius })), l = (p, m) => Re(de(p, m)) <= i, h = (p) => {
    const m = p.points[0], b = p.points[p.points.length - 1], g = f(p);
    return u.some((x) => p.curve === "circle" && x.curve === "circle" && p.center && x.center && p.radius !== void 0 && x.radius !== void 0 && p.closed ? l(p.center, x.center) && Math.abs(p.radius - x.radius) <= i : l(g, x.mid) && (l(m, x.a) && l(b, x.b) || l(m, x.b) && l(b, x.a)));
  }, d = [];
  for (const p of r.topology.edges) {
    if (!p.points.length || h(p))
      continue;
    const m = p.points[0], b = p.points[p.points.length - 1], g = f(p);
    let x = c[0], w = 1 / 0;
    for (const v of c) {
      const M = Math.min(Re(de(g, v.point)), Re(de(m, v.point)), Re(de(b, v.point)));
      M < w && (w = M, x = v);
    }
    d.push({ radius: x.radius, a: m, b, mid: g, curve: p.curve, ...p.center ? { center: p.center } : {}, ...p.radius !== void 0 ? { edgeRadius: p.radius } : {} });
  }
  return d.length ? { sharp: s, edges: d } : void 0;
}
function d0(e, t, n, o, s, r, i, a, c, f) {
  const u = /* @__PURE__ */ new Map();
  for (const b of o) {
    const g = b.radius.toFixed(4);
    u.set(g, [...u.get(g) ?? [], b]);
  }
  let l = n, h = f;
  const d = [], p = [], m = (b, g) => Re(de(b, g)) <= c * 20;
  for (const b of u.values()) {
    const g = b[0].radius, x = i.lower(Eo(t, l), l, !0), w = e.topology(x), v = [];
    for (const T of b) {
      const y = w.edges.filter((S) => {
        if (!S.points.length)
          return !1;
        if (T.curve === "circle" && T.center && T.edgeRadius !== void 0)
          return S.curve === "circle" && !!S.center && S.radius !== void 0 && m(S.center, T.center) && Math.abs(S.radius - T.edgeRadius) <= c * 20;
        const E = S.points[0], P = S.points[S.points.length - 1], C = S.points.length <= 2 || Ao(S) ? [(E[0] + P[0]) / 2, (E[1] + P[1]) / 2, (E[2] + P[2]) / 2] : S.points[Math.floor(S.points.length / 2)];
        return m(C, T.mid) && (m(E, T.a) && m(P, T.b) || m(E, T.b) && m(P, T.a));
      });
      if (!y.length)
        throw new Error($`the edge of a ${"fillet"} was not found on the rebuilt part`);
      for (const S of y) {
        const E = qs(w, S.index);
        if (!E.reference)
          throw new Error($`an edge of a ${"fillet"} has no stable name on the rebuilt part`);
        v.some((P) => JSON.stringify(P) === JSON.stringify(E.reference)) || v.push(E.reference);
      }
    }
    const M = sn(t, a(`fillet${++h}_r`), g), A = ge();
    t.nodes[A] = { id: A, name: $`Fillet R${ue(g)}`, color: r, transform: Ze(), kind: "exact-feature", featureVersion: 1, source: l, operation: "fillet", size: M, edges: { references: v } }, l = A, d.push(A), p.push({ body: s, kind: "fillet", label: $`R${ue(g)} mm on ${v.length} edges`, parameters: [M], outcome: "rebuilt" });
  }
  return { root: l, ids: d, features: p };
}
function p0(e, t, n, o, s, r, i) {
  const a = mn(e, t), c = a.topology.faces.length, f = [], u = (z, G) => {
    const te = ge();
    return { root: te, nodes: { [te]: { id: te, name: n, color: o, transform: Ze(), kind: "exact-body", bodyVersion: 1, ...Ot(e, t, n) } }, sketches: {}, parameters: {}, bindings: [], features: [{ body: n, kind: "imported", label: $("the whole body, as imported"), parameters: [], outcome: "imported", reason: z }], body: { name: n, outcome: "imported", faces: c, leftover: c, reason: z, ...G ? { difference: G } : {} }, exactFeatures: [] };
  };
  if (c > ri)
    return u($`it has ${c} faces; features are recognised in parts of up to ${ri}`);
  const l = (z) => i + z, h = performance.now() + e0, d = [], p = [], m = [];
  for (const z of tf(a))
    try {
      m.push({ hole: z, fill: Gi(e, z), cutter: z.plain && !z.rims.length ? of(e, z) : ji(e, z) });
    } catch (G) {
      if (Oe(G))
        throw G;
      p.push({ hole: z, reason: G instanceof Error ? G.message : String(G) });
    }
  const b = (z) => {
    try {
      return Ft(e, e.subtract(e.union(t, ...z.map((G) => G.fill)), ...z.map((G) => G.cutter)), t).same;
    } catch (G) {
      if (Oe(G))
        throw G;
      return !1;
    }
  };
  if (m.length && b(m))
    d.push(...m);
  else
    for (const z of m) {
      if (performance.now() > h) {
        p.push({ hole: z.hole, reason: $("not checked: the time for recognising this body ran out") });
        continue;
      }
      b([z]) ? d.push(z) : p.push({ hole: z.hole, reason: $("cutting it again does not give the imported shape (something else lies along its line)") });
    }
  let g = t;
  if (d.length)
    try {
      g = e.union(t, ...d.map((z) => z.fill));
    } catch (z) {
      if (Oe(z))
        throw z;
      d.length = 0, g = t;
    }
  const x = d.length ? mn(e, g) : a;
  let w, v = $("no flat faces to extrude from"), M = [], A = g, T = [], y = [];
  const S = mc(x).map((z) => {
    const G = ps(x, z, /* @__PURE__ */ new Set());
    return { d: z, roles: G, others: G.filter((te) => te === "other").length, blends: G.filter((te) => te === "blend").length, levels: ms(x, z, G).length };
  }).sort((z, G) => z.others - G.others || z.blends - G.blends || z.levels - G.levels);
  for (const z of S.slice(0, 4)) {
    const G = c0(e, g, z.d), te = G.features.length ? G.base : g, q = G.features.length ? mn(e, te) : x, ie = G.features.length ? ps(q, z.d, /* @__PURE__ */ new Set()) : z.roles, xe = ie.filter((ce) => ce === "other").length;
    if (xe) {
      v = $`${xe} of its faces are neither flat nor cylinders along one direction`;
      continue;
    }
    const Ie = [];
    let je = 0;
    if (ie.forEach((ce, We) => {
      if (ce !== "blend")
        return;
      const he = i0(q, We);
      he ? Ie.push(he) : je++;
    }), je) {
      v = $`${je} of its faces are curved or sloped in a way not recognised (not a fillet or chamfer of a straight edge between two flat faces)`;
      continue;
    }
    let Le = te;
    if (Ie.length)
      try {
        const ce = Ie.filter((he) => he.convex).map((he) => uc(e, he)), We = Ie.filter((he) => !he.convex).map((he) => uc(e, he));
        ce.length && (Le = e.union(Le, ...ce)), We.length && (Le = e.subtract(Le, ...We));
      } catch (ce) {
        if (Oe(ce))
          throw ce;
        v = $`its fillets and chamfers could not be filled to sharp edges: ${ce instanceof Error ? ce.message : String(ce)}`;
        continue;
      }
    const Z = Ie.length ? mn(e, Le) : q, ee = ps(Z, z.d, /* @__PURE__ */ new Set()), pe = ee.filter((ce) => ce !== "cap" && ce !== "wall").length;
    if (pe) {
      v = $`${pe} of its faces remain after filling its fillets and chamfers (corners where roundings meet)`;
      continue;
    }
    const le = ms(Z, z.d, ee);
    if (le.length < 2) {
      v = $("it has no flat faces across the direction to extrude along");
      continue;
    }
    if (le.length - 1 > Sr) {
      v = $`it has ${le.length - 1} levels; at most ${Sr} are recognised`;
      continue;
    }
    const { u: $e, v: De } = ci(Z, z.d);
    try {
      const ce = le.slice(0, -1).map((We, he) => pc(e, Le, z.d, $e, De, (We + le[he + 1]) / 2, Z.tol));
      w = { d: z.d, u: $e, v: De, levels: le, slabs: ce }, M = Ie, A = Le, T = G.features;
      break;
    } catch (ce) {
      if (Oe(ce))
        throw ce;
      v = ce instanceof Error ? ce.message : String(ce);
    }
  }
  if (!w) {
    const z = h0(e, g, x);
    if (z) {
      const G = mn(e, z.sharp), te = mc(G).map((q) => {
        const ie = ps(G, q, /* @__PURE__ */ new Set());
        return { d: q, roles: ie, others: ie.filter((xe) => xe === "other").length, blends: ie.filter((xe) => xe === "blend").length, levels: ms(G, q, ie).length };
      }).sort((q, ie) => q.others - ie.others || q.blends - ie.blends || q.levels - ie.levels);
      for (const q of te.slice(0, 4)) {
        if (q.others || q.blends)
          continue;
        const ie = ms(G, q.d, q.roles);
        if (ie.length < 2 || ie.length - 1 > Sr)
          continue;
        const { u: xe, v: Ie } = ci(G, q.d);
        try {
          const je = ie.slice(0, -1).map((Le, Z) => pc(e, z.sharp, q.d, xe, Ie, (Le + ie[Z + 1]) / 2, G.tol));
          w = { d: q.d, u: xe, v: Ie, levels: ie, slabs: je }, M = [], A = z.sharp, T = [], y = z.edges;
          break;
        } catch (je) {
          if (Oe(je))
            throw je;
        }
      }
    }
  }
  const E = { nodes: {}, sketches: {}, parameters: {}, bindings: [], used: r }, P = Math.max(a.tol * 100, 1e-5);
  let C, R = [];
  if (w)
    try {
      const z = m0(E, w, n, o, P, l), G = s.lower(Eo(E, z.root), z.root, !1), te = Ft(e, G, A);
      te.same ? (C = z.root, R = z.features.map((q) => ({ ...q, body: n }))) : v = $`its outlines rebuilt differ from it (volume ${te.volume.toExponential(1)}, box ${ue(te.box)} mm)`;
    } catch (z) {
      if (Oe(z))
        throw z;
      v = z instanceof Error ? z.message : String(z);
    }
  let O = [], I = [];
  if (C && (M.length || y.length))
    try {
      if (M.length) {
        const z = g0(e, E, C, M, n, o, s, l, P);
        C = z.root, O = z.ids, I = z.features;
      }
      if (y.length) {
        const z = I.filter((te) => te.kind === "fillet").length, G = d0(e, E, C, y, n, o, s, l, P, z);
        C = G.root, O = [...O, ...G.ids], I = [...I, ...G.features];
      }
    } catch (z) {
      if (Oe(z))
        throw z;
      v = $`its fillets and chamfers could not be placed on the rebuilt edges: ${z instanceof Error ? z.message : String(z)}`, C = void 0, R = [], O = [], I = [];
    }
  if (C && T.length) {
    let z = R.filter((te) => te.kind === "boss").length, G = R.filter((te) => te.kind === "pocket").length;
    for (let te = T.length - 1; te >= 0; te--) {
      const q = T[te];
      if (q.kind === "boss") {
        z++;
        const ie = sn(E, l(`boss${z}_height`), q.distance), xe = Gn(E, `${$("Boss")} ${z}`, o, [q.loop], q.frame, q.from, ie);
        C = _n(E, $("Base and bosses"), o, "union", [C, xe]), R.push({ body: n, kind: "boss", label: $`${fn(q.loop)}, ${ue(q.distance)} mm high, from ${ue(q.from)} mm`, parameters: [ie], outcome: "rebuilt" });
      } else {
        G++;
        const ie = sn(E, l(`pocket${G}_depth`), q.distance), xe = Gn(E, `${$("Pocket")} ${G}`, o, [q.loop], q.frame, q.from + qe, `${ie} + ${$o(qe)}`, !0);
        C = _n(E, $("Pockets and cut-outs"), o, "subtract", [C, xe]), R.push({ body: n, kind: "pocket", label: $`${fn(q.loop)}, ${ue(q.distance)} mm deep, from the side`, parameters: [ie], outcome: "rebuilt" });
      }
    }
  }
  const k = ge();
  if (!C) {
    for (const z of Object.keys(E.nodes))
      delete E.nodes[z];
    for (const z of Object.keys(E.sketches))
      delete E.sketches[z];
    for (const z of Object.keys(E.parameters))
      delete E.parameters[z], r.delete(z);
    E.bindings.length = 0, E.drillTipSketch = void 0, E.countersinkSketch = void 0, E.nodes[k] = { id: k, name: d.length ? $`${n} (imported shape, holes filled)` : $`${n} (imported shape)`, color: o, transform: Ze(), kind: "exact-body", bodyVersion: 1, ...Ot(e, g, n) }, C = k;
  }
  const _ = { nodes: new Set(Object.keys(E.nodes)), sketches: new Set(Object.keys(E.sketches)), parameters: new Set(Object.keys(E.parameters)), bindings: E.bindings.length };
  let N = li(e, E, d.map((z) => z.hole), p, n, o, l), F = !1, D = N.cutters.length ? _n(E, n, o, "subtract", [C, ...N.cutters]) : C;
  if (N.rims.length)
    try {
      const z = cf(e, E, D, N.rims, n, o, s, P);
      D = z.root, O = [...O, ...z.ids];
    } catch (z) {
      if (Oe(z))
        throw z;
      for (const G of Object.keys(E.nodes))
        _.nodes.has(G) || delete E.nodes[G];
      for (const G of Object.keys(E.sketches))
        _.sketches.has(G) || delete E.sketches[G];
      for (const G of Object.keys(E.parameters))
        _.parameters.has(G) || (delete E.parameters[G], r.delete(G));
      E.bindings.length = _.bindings, E.drillTipSketch = void 0, E.countersinkSketch = void 0, N = li(e, E, d.map((G) => G.hole), p, n, o, l, !0), F = !0, D = N.cutters.length ? _n(E, n, o, "subtract", [C, ...N.cutters]) : C;
    }
  const B = N.features;
  D === C && E.nodes[D] && (E.nodes[D] = { ...E.nodes[D], name: n });
  const X = (z) => Ft(e, s.lower(Eo(E, z), z, !1), t);
  let j;
  try {
    j = X(D);
  } catch (z) {
    if (Oe(z))
      throw z;
    const G = $`the rebuilt part could not be built: ${z instanceof Error ? z.message : String(z)}`;
    return C !== k && d.length ? yc(e, t, g, n, o, s, r, i, d, p, a, G) : u(G);
  }
  const V = (z) => ({ volume: z.volume, box: z.box, mismatch: z.mismatch });
  if (!j.same)
    return C !== k && d.length ? yc(e, t, g, n, o, s, r, i, d, p, a, $("the rebuilt outline did not hold together with the holes")) : u($`the rebuilt part differs from the imported one (volume ${j.volume.toExponential(1)}, box ${ue(j.box)} mm)`, V(j));
  const J = C !== k;
  E.nodes[D] && (E.nodes[D] = { ...E.nodes[D], name: n }), f.push(...J ? R : [{ body: n, kind: "imported", label: $("the body without its holes, as imported"), parameters: [], outcome: "imported", reason: v }], ...I, ...B);
  const ne = [...d.map((z) => z.hole).filter((z) => !z.plain || F && z.rims.length), ...p.map((z) => z.hole)], Q = J ? ne.reduce((z, G) => z + G.faces.length, 0) : Math.max(0, c - d.reduce((z, G) => z + G.hole.faces.length, 0)), be = J && !p.length && B.every((z) => z.outcome === "rebuilt") ? "rebuilt" : d.length || J ? "partial" : "imported";
  if (be === "imported")
    return u(v, V(j));
  const fe = J ? be === "partial" ? $`holes kept as the imported shape: ${ne.length}` : void 0 : v;
  return { root: D, nodes: E.nodes, sketches: E.sketches, parameters: E.parameters, bindings: E.bindings, features: f, body: { name: n, outcome: be, faces: c, leftover: Q, ...fe ? { reason: fe } : {}, difference: V(j) }, exactFeatures: O };
}
function yc(e, t, n, o, s, r, i, a, c, f, u, l) {
  const h = { nodes: {}, sketches: {}, parameters: {}, bindings: [], used: i }, d = ge();
  h.nodes[d] = { id: d, name: $`${o} (imported shape, holes filled)`, color: s, transform: Ze(), kind: "exact-body", bodyVersion: 1, ...Ot(e, n, o) };
  const p = li(e, h, c.map((M) => M.hole), f, o, s, (M) => a + M), m = p.cutters, b = [{ body: o, kind: "imported", label: $("the body without its holes, as imported"), parameters: [], outcome: "imported", reason: l }, ...p.features];
  let g = _n(h, o, s, "subtract", [d, ...m]), x = [];
  if (p.rims.length)
    try {
      const M = cf(e, h, g, p.rims, o, s, r, Math.max(u.tol * 100, 1e-5));
      g = M.root, x = M.ids;
    } catch (M) {
      if (Oe(M))
        throw M;
    }
  let w;
  try {
    w = Ft(e, r.lower(Eo(h, g), g, !1), t);
  } catch (M) {
    if (Oe(M))
      throw M;
    const A = M instanceof Error ? M.message : String(M);
    l.includes(A) || (l = $`${l}; with its holes cut again: ${A}`);
  }
  const v = u.topology.faces.length;
  if (!w?.same) {
    for (const A of Object.keys(h.parameters))
      i.delete(A);
    const M = ge();
    return { root: M, nodes: { [M]: { id: M, name: o, color: s, transform: Ze(), kind: "exact-body", bodyVersion: 1, ...Ot(e, t, o) } }, sketches: {}, parameters: {}, bindings: [], features: [{ body: o, kind: "imported", label: $("the whole body, as imported"), parameters: [], outcome: "imported", reason: l }], body: { name: o, outcome: "imported", faces: v, leftover: v, reason: l }, exactFeatures: [] };
  }
  return h.nodes[g] = { ...h.nodes[g], name: o }, { root: g, nodes: h.nodes, sketches: h.sketches, parameters: h.parameters, bindings: h.bindings, features: b, body: { name: o, outcome: "partial", faces: v, leftover: Math.max(0, v - c.reduce((M, A) => M + A.hole.faces.length, 0)), reason: l, difference: { volume: w.volume, box: w.box, mismatch: w.mismatch } }, exactFeatures: x };
}
function cf(e, t, n, o, s, r, i, a) {
  const c = /* @__PURE__ */ new Map();
  for (const { hole: l, rims: h } of o)
    for (const d of h)
      c.set(d.parameter, [...c.get(d.parameter) ?? [], { hole: l, at: d.at }]);
  let f = n;
  const u = [];
  for (const [l, h] of c) {
    const d = e.topology(i.lower(Eo(t, f), f, !0)), p = [];
    for (const { hole: g, at: x } of h) {
      const w = x === "mouth" ? g.mouth : It(g.mouth, Ce(g.dir, g.length)), v = x === "mouth" ? g.core[0].r0 : g.core[g.core.length - 1].r0, M = d.edges.filter((A) => A.curve === "circle" && A.center && A.radius !== void 0 && Math.abs(A.radius - v) <= a * 10 && Re(de(A.center, w)) <= a * 10);
      if (!M.length)
        throw new Error($`the edge of a ${"chamfer"} was not found on the rebuilt part`);
      for (const A of M) {
        const T = qs(d, A.index);
        if (!T.reference)
          throw new Error($`an edge of a ${"chamfer"} has no stable name on the rebuilt part`);
        p.push(T.reference);
      }
    }
    const m = ge(), b = Number(t.parameters[l].expression.replace(/ mm$/, ""));
    t.nodes[m] = { id: m, name: $`Chamfer ${ue(b)} mm`, color: r, transform: Ze(), kind: "exact-feature", featureVersion: 1, source: f, operation: "chamfer", size: l, edges: { references: p } }, f = m, u.push(m);
  }
  return { root: f, ids: u };
}
function li(e, t, n, o, s, r, i, a = !1) {
  const c = /* @__PURE__ */ new Map();
  for (const d of n) {
    const p = r0(d);
    c.set(p, [...c.get(p) ?? [], d]);
  }
  const f = [], u = [], l = [];
  let h = 0;
  for (const d of c.values()) {
    h++;
    const p = d[0], m = wc(p, d.length);
    if (!p.plain || a && p.rims.length) {
      d.forEach((T, y) => {
        const S = ge(), E = $`Hole ${h}.${y + 1} (imported shape)`;
        t.nodes[S] = { id: S, name: E, color: r, transform: Ze(), kind: "exact-body", bodyVersion: 1, ...Ot(e, ji(e, T), E) }, f.push(S);
      }), u.push({ body: s, kind: "hole", label: m, parameters: [], outcome: "imported", reason: p.plain ? $("its rim chamfers could not be placed on the rebuilt part") : p.tip ? $("a drill point is kept as the imported shape") : $("cones (countersinks) and holes that widen inward are kept as the imported shape") });
      continue;
    }
    const b = [], g = p.core.length;
    let x, w;
    p.countersink && (x = sn(t, i(`hole${h}_cs_d`), p.countersink.radius * 2), w = gc(t, i(`hole${h}_cs_angle`), p.countersink.angle), b.push(x, w));
    const v = p.core.map((T, y) => {
      const S = g === 1 ? "" : y === 0 && g === 2 ? "_cb" : g > 2 ? `_${y + 1}` : "", E = sn(t, i(`hole${h}${S}_d`), T.r0 * 2);
      b.push(E);
      const P = y === g - 1 && p.through ? void 0 : sn(t, i(`hole${h}${S}_depth`), T.to);
      return P && b.push(P), { d: E, depth: P };
    });
    let M;
    p.drillTip && (M = gc(t, i(`hole${h}_tip_angle`), p.drillTip.angle), b.push(M)), d.forEach((T, y) => {
      const S = d.length > 1 ? `${$("Hole")} ${h}.${y + 1}` : `${$("Hole")} ${h}`;
      if (nf(T).forEach((E, P) => {
        const { d: C, depth: R } = v[P];
        f.push(f0(t, P === 0 && g > 1 ? `${S} ${$("counterbore")}` : S, r, T, `${C} / 2`, R ? `${R} + ${$o(qe)}` : E.length));
      }), T.countersink && x && w) {
        const E = T.countersink.radius / Math.tan(T.countersink.angle * Math.PI / 360);
        f.push(bc(t, `${S} ${$("countersink")}`, r, T, "countersink", T.mouth, T.countersink.radius, E, x, w));
      }
      if (T.drillTip && M) {
        const E = v[v.length - 1];
        f.push(bc(t, `${S} ${$("drill point")}`, r, T, "tip", It(T.mouth, Ce(T.dir, T.drillTip.at)), T.drillTip.radius, T.drillTip.depth, E.d, M, E.depth));
      }
    });
    const A = /* @__PURE__ */ new Map();
    for (const T of p.rims) {
      const y = T.size.toFixed(5);
      if (!A.has(y)) {
        const S = sn(t, i(`hole${h}_chamfer${A.size ? `_${A.size + 1}` : ""}`), T.size);
        A.set(y, S), b.push(S);
      }
    }
    if (p.rims.length)
      for (const T of d)
        l.push({ hole: T, rims: T.rims.map((y) => ({ ...y, parameter: A.get(y.size.toFixed(5)) })) });
    u.push({ body: s, kind: "hole", label: m, parameters: b, outcome: "rebuilt" });
  }
  for (const { hole: d, reason: p } of o)
    u.push({ body: s, kind: "hole", label: wc(d, 1), parameters: [], outcome: "imported", reason: p });
  return { cutters: f, features: u, rims: l };
}
function wc(e, t) {
  const n = t > 1 ? `${t} × ` : "", o = e.through ? $("through") : $`${ue(e.drillTip ? e.drillTip.at : e.length)} mm deep`, s = e.rims.length ? $`, rim chamfered ${[...new Set(e.rims.map((c) => ue(c.size)))].join("/")} mm` : "";
  if (e.plain) {
    const c = e.core[e.core.length - 1], f = e.core[0], u = e.countersink ? $`, countersunk Ø${ue(e.countersink.radius * 2)} mm` : "", l = e.drillTip ? $`, with a drill point` : "";
    return e.core.length === 2 ? $`${n}Ø${ue(c.r0 * 2)} mm, ${o}, counterbore Ø${ue(f.r0 * 2)} mm × ${ue(f.to)} mm` + u + s + l : e.core.length === 1 ? $`${n}Ø${ue(c.r0 * 2)} mm, ${o}` + u + s + l : $`${n}stepped hole Ø${e.core.map((h) => ue(h.r0 * 2)).join("/")} mm, ${o}` + u + s + l;
  }
  const r = e.segments[0], i = e.segments.find((c) => c.kind === "cylinder") ?? r, a = e.segments.filter((c) => c.kind === "cylinder");
  if (e.tip && a.length && e.segments.slice(0, -1).every((c) => c.kind === "cylinder")) {
    const c = $`${ue(a[a.length - 1].to)} mm deep`;
    return a.length === 1 ? $`${n}Ø${ue(a[0].r0 * 2)} mm, ${c}, with a drill point` : $`${n}Ø${a.map((f) => ue(f.r0 * 2)).join("/")} mm, ${c}, with a drill point`;
  }
  return r.kind === "cone" ? $`${n}Ø${ue(i.r0 * 2)} mm, ${o}, countersunk Ø${ue(Math.max(r.r0, r.r1) * 2)} mm` : $`${n}stepped hole Ø${e.segments.map((c) => ue(Math.max(c.r0, c.r1) * 2)).join("/")} mm, ${o}`;
}
function Eo(e, t) {
  return {
    format: "brickwright-cad",
    version: yi,
    units: "mm",
    id: "step-features",
    title: "step-features",
    nodes: { ...e.nodes },
    sketches: { ...e.sketches },
    roots: [t],
    ...Object.keys(e.parameters).length ? { parametric: { version: 1, parameters: { ...e.parameters }, bindings: [...e.bindings] } } : {}
  };
}
function m0(e, t, n, o, s, r) {
  const { slabs: i, levels: a } = t, c = { d: t.d, u: t.u, v: t.v }, f = i.length, u = [];
  let l = 0, h = 0, d = -1;
  i.forEach((k, _) => k.forEach((N, F) => {
    const D = Math.abs(Ws(N.outer));
    D > d && (d = D, l = _, h = F);
  }));
  const p = i[l][h].outer, m = (k) => i[k].some((_) => hs(_.outer, p, s));
  let b = l, g = l;
  for (; b > 0 && m(b - 1); )
    b--;
  for (; g < f - 1 && m(g + 1); )
    g++;
  const x = a[g + 1] - a[b], w = Gn(e, $("Base"), o, [p], c, a[b], x), v = u0(p);
  u.push({ body: n, kind: "base", label: v.length ? $`${fn(p)}, ${ue(x)} mm, rounded corners R${v.map(ue).join("/")} mm in the sketch` : $`${fn(p)}, ${ue(x)} mm`, parameters: [], outcome: "rebuilt" });
  const M = i.map((k, _) => k.map((N) => _ >= b && _ <= g && hs(N.outer, p, s))), A = [];
  let T = 0;
  i.forEach((k, _) => k.forEach((N, F) => {
    if (M[_][F])
      return;
    let D = _;
    M[_][F] = !0;
    for (let V = _ + 1; V < f; V++) {
      const J = i[V].findIndex((ne, Q) => !M[V][Q] && hs(ne.outer, N.outer, s));
      if (J < 0)
        break;
      M[V][J] = !0, D = V;
    }
    T++;
    const B = a[D + 1] - a[_], X = sn(e, r(`boss${T}_height`), B), j = Gn(e, `${$("Boss")} ${T}`, o, [N.outer], c, a[_], X);
    A.push({ id: j, outer: N.outer, slab: _ }), u.push({ body: n, kind: "boss", label: $`${fn(N.outer)}, ${ue(B)} mm high, from ${ue(a[_])} mm`, parameters: [X], outcome: "rebuilt" });
  }));
  const y = i.map((k) => k.map((_) => _.inner.map(() => !1))), S = [];
  let E = 0, P = 0;
  i.forEach((k, _) => k.forEach((N, F) => N.inner.forEach((D, B) => {
    if (y[_][F][B])
      return;
    y[_][F][B] = !0;
    const X = (te) => {
      for (let q = 0; q < i[te].length; q++) {
        const ie = i[te][q].inner.findIndex((xe, Ie) => !y[te][q][Ie] && hs(xe, D, s));
        if (ie >= 0)
          return [q, ie];
      }
    };
    let j = _;
    for (let te = _ + 1; te < f; te++) {
      const q = X(te);
      if (!q)
        break;
      y[te][q[0]][q[1]] = !0, j = te;
    }
    const V = hc(D, s), J = j === f - 1 || !dc(V, i[j + 1]), ne = _ === 0 || !dc(V, i[_ - 1]);
    if (!J && !ne)
      throw new Error($`a hollow inside it (${fn(D)}) opens to no side`);
    const Q = a[_], be = a[j + 1];
    if (J && ne) {
      P++, S.push({ id: Gn(e, `${$("Cut-out")} ${P}`, o, [D], c, Q - qe, be - Q + 2 * qe), loop: D, slabs: [_, j] }), u.push({ body: n, kind: "cut-out", label: $`${fn(D)}, through ${ue(be - Q)} mm`, parameters: [], outcome: "rebuilt" });
      return;
    }
    E++;
    const fe = be - Q, z = sn(e, r(`pocket${E}_depth`), fe), G = J ? Gn(e, `${$("Pocket")} ${E}`, o, [D], c, be + qe, `${z} + ${$o(qe)}`, !0) : Gn(e, `${$("Pocket")} ${E}`, o, [D], c, Q - qe, `${z} + ${$o(qe)}`);
    S.push({ id: G, loop: D, slabs: [_, j] }), u.push({ body: n, kind: "pocket", label: J ? $`${fn(D)}, ${ue(fe)} mm deep, from the top` : $`${fn(D)}, ${ue(fe)} mm deep, from the bottom`, parameters: [z], outcome: "rebuilt" });
  })));
  const C = (k) => S.some((_) => k.slab >= _.slabs[0] && k.slab <= _.slabs[1] + 1 && ai(hc(k.outer, s), _.loop)), R = A.filter((k) => !C(k)), O = A.filter((k) => C(k));
  let I = _n(e, $("Base and bosses"), o, "union", [w, ...R.map((k) => k.id)]);
  return S.length && (I = _n(e, $("Pockets and cut-outs"), o, "subtract", [I, ...S.map((k) => k.id)])), O.length && (I = _n(e, $("Bosses in pockets"), o, "union", [I, ...O.map((k) => k.id)])), { root: I, features: u };
}
function g0(e, t, n, o, s, r, i, a, c) {
  const f = /* @__PURE__ */ new Map();
  for (const m of o) {
    if (m.size2 !== void 0)
      throw new Error($`a chamfer of two different distances (${ue(m.size)} and ${ue(m.size2)} mm)`);
    const b = `${m.kind}|${m.size.toFixed(5)}`;
    f.set(b, [...f.get(b) ?? [], m]);
  }
  let u = n;
  const l = [], h = [];
  let d = 0, p = 0;
  for (const m of f.values()) {
    const b = m[0], g = i.lower(Eo(t, u), u, !0), x = e.topology(g), w = [];
    for (const T of m) {
      const y = x.edges.filter((S) => {
        if (!Ao(S))
          return !1;
        const E = S.points[0], P = S.points[S.points.length - 1];
        if (!_t(yt(de(P, E)), T.dir, 1e-6))
          return !1;
        const C = (I) => Re(Yt(I, T.corner, T.dir));
        if (C(E) > c * 10 || C(P) > c * 10)
          return !1;
        const R = ye(de(E, T.corner), T.dir), O = ye(de(P, T.corner), T.dir);
        return Math.min(Math.max(R, O), T.s1) - Math.max(Math.min(R, O), T.s0) > c;
      });
      if (!y.length)
        throw new Error($`the edge of a ${T.kind} was not found on the rebuilt part`);
      for (const S of y) {
        const E = qs(x, S.index);
        if (!E.reference)
          throw new Error($`an edge of a ${T.kind} has no stable name on the rebuilt part`);
        w.some((P) => JSON.stringify(P) === JSON.stringify(E.reference)) || w.push(E.reference);
      }
    }
    const v = b.kind === "fillet" ? ++d : ++p, M = sn(t, a(b.kind === "fillet" ? `fillet${v}_r` : `chamfer${v}_d`), b.size), A = ge();
    t.nodes[A] = { id: A, name: b.kind === "fillet" ? $`Fillet R${ue(b.size)}` : $`Chamfer ${ue(b.size)} mm`, color: r, transform: Ze(), kind: "exact-feature", featureVersion: 1, source: u, operation: b.kind, size: M, edges: { references: w } }, u = A, l.push(A), h.push({ body: s, kind: b.kind, label: b.kind === "fillet" ? $`R${ue(b.size)} mm on ${w.length} edges` : $`${ue(b.size)} mm on ${w.length} edges`, parameters: [M], outcome: "rebuilt" });
  }
  return { root: u, ids: l, features: h };
}
function lf(e, t, n, o, s = {}) {
  if (!(t instanceof Uint8Array) || !t.byteLength)
    throw new L("invalid-input", $("The STEP file is empty."));
  let r;
  s.progress?.({ phase: "read", done: 0, total: 1 });
  try {
    r = e.importStepBodies(t, { maxBodies: Jo });
  } catch (b) {
    throw Fi(b);
  }
  const i = n.replace(/\.(step|stp)$/i, "") || "STEP body", a = r.bodies.length, c = new Set(s.usedParameters ?? []), f = { format: "brickwright-cad", version: yi, units: "mm", id: ge(), title: i, nodes: {}, roots: [], sketches: {} }, u = {}, l = [], h = [], d = [], p = [], m = /* @__PURE__ */ new Set();
  return r.bodies.forEach(({ solid: b, name: g, color: x }, w) => {
    s.progress?.({ phase: "body", done: w, total: a });
    let v = cc(g) || (a > 1 ? `${i} ${w + 1}` : i);
    for (let y = 2; m.has(v); y++)
      v = `${cc(g) || i} (${y})`;
    m.add(v);
    const M = a > 1 ? `b${w + 1}_` : "", A = n0(x) ?? t0;
    let T;
    try {
      T = p0(e, b, v, A, o, c, M);
    } catch (y) {
      if (Oe(y))
        throw y;
      const S = $`recognising its features failed in the kernel: ${y instanceof Error ? y.message : String(y)}`, E = ge(), P = e.topology(b).faces.length;
      T = { root: E, nodes: { [E]: { id: E, name: v, color: A, transform: Ze(), kind: "exact-body", bodyVersion: 1, ...Ot(e, b, v) } }, sketches: {}, parameters: {}, bindings: [], features: [{ body: v, kind: "imported", label: $("the whole body, as imported"), parameters: [], outcome: "imported", reason: S }], body: { name: v, outcome: "imported", faces: P, leftover: P, reason: S }, exactFeatures: [] };
    }
    Object.assign(f.nodes, T.nodes), Object.assign(f.sketches, T.sketches), Object.assign(u, T.parameters), l.push(...T.bindings), f.roots.push(T.root), h.push(...T.features), d.push(T.body), p.push(...T.exactFeatures);
  }), s.progress?.({ phase: "body", done: a, total: a }), Object.keys(u).length && (f.parametric = { version: 1, parameters: u, bindings: l }), { fragment: f, report: ff(n, h, d), features: h, bodies: d, exactFeatures: p };
}
function ff(e, t, n) {
  const o = n.filter((a) => a.outcome === "rebuilt").length, s = n.filter((a) => a.outcome === "partial").length, r = [$`Read ${e} into features: ${n.length} bodies, ${o} rebuilt from features, ${s} in part, ${n.length - o - s} as imported.`], i = { base: $("Base"), hole: $("Hole"), pocket: $("Pocket"), "cut-out": $("Cut-out"), boss: $("Boss"), fillet: $("Fillet"), chamfer: $("Chamfer"), imported: $("Imported shape") };
  for (const a of n) {
    const c = a.difference ? $` (volume ${ac(a.difference.volume)}, box ${ac(a.difference.box)} mm, difference ${Number.isNaN(a.difference.mismatch) ? "–" : ue(a.difference.mismatch)} mm³)` : "";
    r.push(a.outcome === "rebuilt" ? $`${a.name}: rebuilt from features, matching the imported solid${c}.` : a.outcome === "partial" ? $`${a.name}: in part; ${a.leftover} of ${a.faces} faces stay the imported shape (${a.reason ?? ""})${c}.` : $`${a.name}: imported as it is (${a.reason ?? ""}).`);
    for (const f of t.filter((u) => u.body === a.name)) {
      if (f.kind === "imported" && a.outcome === "imported")
        continue;
      const u = f.parameters.length ? $` · parameters ${f.parameters.join(", ")}` : "";
      r.push(f.outcome === "rebuilt" ? `  ${i[f.kind]}: ${f.label}${u}` : $`  ${i[f.kind]}: ${f.label}, kept as the imported shape (${f.reason ?? ""})`);
    }
  }
  return r;
}
function b0(e, t) {
  return tf(mn(e, t)).map((n) => ({ through: n.through, plain: n.plain, tip: n.tip, segments: n.segments, rims: n.rims, fill: Gi(e, n), cutter: n.plain && !n.rims.length ? of(e, n) : ji(e, n) }));
}
const y0 = (e) => e && e.length === 3 && e.every((t) => Number.isFinite(t)) ? "#" + e.map((t) => Math.round(Math.min(1, Math.max(0, t)) * 255).toString(16).padStart(2, "0")).join("") : null, w0 = (e) => e?.replace(/[\u0000-\u001f\u007f]/g, " ").replace(/\s+/g, " ").trim().slice(0, 120) || "";
function fi(e, t, n) {
  if (!(t instanceof Uint8Array) || !t.byteLength)
    throw new L("invalid-input", $("The STEP file is empty."));
  if (t.byteLength > _s)
    throw new L("unsupported", $`The STEP file is larger than ${_s / 1048576} MiB.`);
  let o;
  try {
    o = e.importStepBodies(t, { maxBodies: Jo });
  } catch (a) {
    throw Fi(a);
  }
  const s = n.replace(/\.(step|stp)$/i, "") || "STEP body", r = o.bodies.map(({ solid: a, name: c, color: f }, u) => {
    var b, g;
    const l = e.topology(a), h = e.bbox(a), d = e.massProperties(a), p = {}, m = {};
    for (const x of l.faces) {
      const w = p[b = x.surface] ?? (p[b] = { count: 0, areaMm2: 0 });
      w.count++, w.areaMm2 += x.area;
    }
    for (const x of l.edges) {
      const w = m[g = x.curve] ?? (m[g] = { count: 0, lengthMm: 0 });
      w.count++, w.lengthMm += x.length;
    }
    return {
      name: w0(c) || (o.bodies.length > 1 ? `${s} ${u + 1}` : s),
      color: y0(f),
      valid: e.isValid(a),
      solids: e.solidCount(a),
      volumeMm3: e.volume(a),
      areaMm2: e.area(a),
      bounds: { min: [...h.min], max: [...h.max] },
      centroid: [...d.centroid],
      principalMoments: [...d.principalMoments].sort((x, w) => x - w),
      faces: { total: l.faces.length, bySurface: p, smallestMm2: l.faces.length ? Math.min(...l.faces.map((x) => x.area)) : 0 },
      edges: {
        total: l.edges.length,
        byCurve: m,
        closed: l.edges.filter((x) => x.closed).length,
        free: l.edges.filter((x) => x.faces.length !== 2).length,
        shortestMm: l.edges.length ? Math.min(...l.edges.map((x) => x.length)) : 0
      }
    };
  }), i = new TextDecoder("latin1").decode(t.subarray(0, 64 * 1024));
  return {
    version: iu,
    file: { name: n, bytes: t.byteLength, sha256: bi(t), header: au(i) },
    bodies: r,
    notes: [...o.notes],
    totals: { volumeMm3: r.reduce((a, c) => a + c.volumeMm3, 0), areaMm2: r.reduce((a, c) => a + c.areaMm2, 0), faces: r.reduce((a, c) => a + c.faces.total, 0), edges: r.reduce((a, c) => a + c.edges.total, 0) },
    disclaimer: $("Evidence from the exact kernel’s reading of the file: measures and topology as read, not a certificate of the design or of the exporting system.")
  };
}
const Pt = (e, t = "kernel-failure") => {
  throw new L(t, e);
}, xc = 64;
function uf(e, t, n = {}) {
  return e.scope(() => {
    const o = n.name ?? $("Freeform"), s = performance.now(), r = [], i = t.points.length, a = t.points[0]?.length ?? 0;
    (i < 2 || a < (t.closed ? 3 : 2)) && Pt($("A cage needs at least two rows and two columns of points (a tube three columns)."), "invalid-input");
    const c = Pc(t);
    c.length > xc && Pt($`The cage has ${c.length} pieces between its creases; at most ${xc} are built.`, "unsupported");
    const f = [];
    let u = 0;
    const l = [0, 1, 2].map((w) => Math.max(...t.points.flat().map((v) => v[w])) - Math.min(...t.points.flat().map((v) => v[w]))), h = Math.max(1, ...l);
    for (const [w, v] of c.entries()) {
      const M = e.sheet.nurbs({ degrees: [3, 3], knots: [v.knots[0], v.knots[1]], points: v.points });
      vo(e, `${o} ${w + 1}`, M);
      const A = e.sheet.nurbsOf(M, 0), T = v.knots[0], y = v.knots[1];
      for (const S of [0, 0.25, 0.5, 0.75, 1])
        for (const E of [0, 0.3, 0.6, 1]) {
          const P = T[0] + (T[T.length - 1] - T[0]) * S, C = y[0] + (y[y.length - 1] - y[0]) * E, R = Yi(v, P, C), O = Yi({ knots: [A.knots[0], A.knots[1]], points: A.points }, A.knots[0][0] + (A.knots[0][A.knots[0].length - 1] - A.knots[0][0]) * S, A.knots[1][0] + (A.knots[1][A.knots[1].length - 1] - A.knots[1][0]) * E);
          u = Math.max(u, Math.hypot(R[0] - O[0], R[1] - O[1], R[2] - O[2]));
        }
      f.push(M);
    }
    u <= 1e-6 * h || Pt($`${o}: the kernel's surface lies ${u.toPrecision(3)} mm from the cage's. It was not used.`), r.push($`${c.length} exact NURBS faces; each passes the kernel's checks, and its points lie within ${Math.max(u, 1e-12).toPrecision(2)} mm of the preview's surface.`);
    const d = 1e-4 * h;
    let p = e.sheet.stitch(f, { tolerance: d }), m;
    if (t.closed) {
      if (p.kind !== "sheet")
        return Pt($`${o}: the tube closed without its ends. It was not used.`);
      const w = p.sheet, v = e.sheet.topology(w), M = Ol(v);
      M.length !== 2 && Pt($`${o}: the surface has ${M.length} open loops where a tube has two (its ends). The cage may cross itself.`);
      const A = M.map((T) => e.sheet.fill([{ body: w, edgeIndices: T }], { tangent: !1 }));
      if (A.forEach((T, y) => {
        try {
          vo(e, `${o} ${$("cap")} ${y + 1}`, T);
        } catch (S) {
          if (!/parallel/i.test(String(S)))
            throw S;
        }
      }), p = e.sheet.stitch([w, ...A], { tolerance: d }), p.kind !== "solid")
        return Pt($`${o}: ${p.report.openEdges} edges stay open after its ends were filled, so it is not a solid. Its cage may cross itself.`);
      m = p.solid, r.push($`Sewn into one closed solid: ${p.report.sewnEdges} edges sewn, none open, the widest gap ${p.report.maxGap.toPrecision(2)} mm; both ends filled.`);
    } else {
      if (p.kind !== "sheet")
        return Pt($`${o}: the sheet closed on itself. It was not used.`);
      const w = n.thickness ?? 2;
      Math.abs(w) >= 0.2 && Math.abs(w) <= 100 || Pt($("Thicken the sheet by 0.2 to 100 mm."), "invalid-input");
      const v = p.sheet, M = e.sheet.area(v), A = e.sheet.topology(v).edges.reduce((C, R) => C + (R.faces.length === 1 ? R.length : 0), 0);
      let T = !1;
      try {
        m = e.sheet.thicken(v, w);
      } catch (C) {
        if (!(C instanceof L))
          throw C;
        m = x0(e, t, w, o, d), T = !0;
      }
      const y = e.volume(m), S = (e.area(m) - A * Math.abs(w)) / 2, E = S * Math.abs(w), P = T ? 0.08 : 0.02;
      y >= 0.5 * M * Math.abs(w) && y <= 1.5 * M * Math.abs(w) && Math.abs(y - E) <= P * E || Pt($`${o}: a sheet of ${M.toPrecision(6)} mm² thickened by ${Math.abs(w)} mm has ${y.toPrecision(6)} mm³; its surface says ${E.toPrecision(6)} mm³. It was not used.`), r.push(T ? $`Sheet of ${M.toFixed(1)} mm² with creases: the kernel cannot offset it, so the cage was moved by ${Math.abs(w)} mm and the two layers closed by walls (the thickness is close to, not exactly, ${Math.abs(w)} mm): ${y.toFixed(1)} mm³, ${(100 * Math.abs(y - E) / E).toFixed(2)} % from area × thickness.` : $`Sheet of ${M.toFixed(1)} mm² thickened by ${Math.abs(w)} mm (an exact offset): ${y.toFixed(1)} mm³, ${(100 * Math.abs(y - E) / E).toFixed(2)} % from area × thickness.`);
    }
    (!e.isValid(m) || e.solidCount(m) !== 1) && Pt($`${o}: the result is not one valid closed solid. It was not used.`);
    const b = e.volume(m);
    if (em(e, o, m, b), r.push($`One valid solid of ${b.toFixed(1)} mm³, the volume its own fine mesh encloses.`), t.closed) {
      const w = eu(t, 32), v = Math.abs(b - w) / b, M = [0, i - 1].map((y) => {
        const S = t.points[y].map((E) => E[2]);
        return Math.max(...S) - Math.min(...S);
      }), T = 0.01 + Math.max(...M) / Math.max(1e-6, l[2]) * 0.5;
      v <= T || Pt($`${o}: the exact solid has ${b.toFixed(1)} mm³, the preview ${w.toFixed(1)} mm³ (${(v * 100).toFixed(1)} % apart). It was not used.`), r.push($`The preview with flat ends encloses ${w.toFixed(1)} mm³: ${(v * 100).toFixed(2)} % from the exact volume.`);
    }
    const g = performance.now(), x = M0(e, m, o);
    return or(e, x, o).dispose(), r.push($`Written as STEP (${Math.round(x.brep.text.length / 1024)} KB) and read back with the same volume, area and box; its display mesh is closed.`), { body: x, kind: t.closed ? "tube" : "sheet", pieces: c.length, checks: r, timing: { buildMs: g - s, checkMs: performance.now() - g } };
  });
}
function x0(e, t, n, o, s) {
  const r = tu(t, n), i = [];
  for (const l of [t, r])
    for (const h of Pc(l))
      i.push(e.sheet.nurbs({ degrees: [3, 3], knots: [h.knots[0], h.knots[1]], points: h.points }));
  const a = t.points.length, c = t.points[0].length, f = (l) => ({ start: l.points[0], segments: [{ kind: "nurbs", curve: { degree: 3, knots: l.knots, points: l.points } }] });
  for (const [l, h] of [["row", 0], ["row", a - 1], ["column", 0], ["column", c - 1]]) {
    const d = Zi(t, l, h), p = Zi(r, l, h);
    d.forEach((m, b) => i.push(e.sheet.ruled(f(m), f(p[b]))));
  }
  const u = e.sheet.stitch(i, { tolerance: s });
  return u.kind !== "solid" ? Pt($`${o}: the two layers and their walls leave ${u.report.openEdges} edges open, so it is no solid. Thicken it less.`) : u.solid;
}
function M0(e, t, n) {
  const o = e.volume(t), s = e.area(t), r = e.bbox(t), i = e.exportStep(t);
  i.length > Cs && Pt($`${n}: its exact B-rep is larger than ${Cs / 1048576} MiB as STEP, so it cannot be stored in the model.`, "unsupported");
  const a = bn(e, t, n, kr), c = (f) => [f[0], f[1], f[2]];
  return { brep: { format: "step", text: i }, measures: { volume: o, area: s, min: c(r.min), max: c(r.max) }, display: a };
}
const hn = 64, hf = 64 * 1024 * 1024, Ns = 5e3, df = 4e5;
function pf(e, t) {
  let n;
  if (t?.length) {
    n = [...new Set(t)];
    for (const o of n) {
      if (!e.roots.includes(o))
        throw new L("invalid-input", $`Unknown object id: ${o}`);
      const s = e.nodes[o];
      if (su(e, o))
        throw new L("invalid-input", Os(s));
      if (s.reference)
        throw new L("invalid-input", $`${s.name} is a reference body and is never exported or measured.`);
      if (s.role === "hole")
        throw new L("invalid-input", $`${s.name} is a hole body; combine it with a solid first.`);
    }
  } else
    n = ru(e).filter((o) => !e.nodes[o].reference && e.nodes[o].role !== "hole");
  if (!n.length)
    throw new L("invalid-input", $("The design has no solid bodies to export"));
  if (n.length > hn)
    throw new L("invalid-input", $`Exact commands are limited to ${hn} bodies.`);
  return n;
}
function $n(e, t) {
  const n = /* @__PURE__ */ new Set(), o = (s) => {
    n.has(s) || (n.add(s), kc(e.nodes[s]).forEach(o));
  };
  return t.forEach(o), [...n].map((s) => e.nodes[s]);
}
const v0 = (e) => [1, 3, 5].map((t) => parseInt(e.slice(t, t + 2), 16) / 255), $0 = { rotation: [[1, 0, 0], [0, 1, 0], [0, 0, 1]], translation: [0, 0, 0] };
function E0(e, t) {
  const n = /* @__PURE__ */ new Map(), o = (s) => [[s[0], s[1], s[2]], [s[3], s[4], s[5]], [s[6], s[7], s[8]]];
  for (const s of t) {
    const r = e.nodes[s];
    if (r?.kind !== "instance" || !t.includes(r.source))
      continue;
    const i = o(Nr(e.nodes[r.source].transform.rotation)), a = o(Nr(r.transform.rotation)), c = [0, 1, 2].map((h) => [0, 1, 2].map((d) => a[h][0] * i[d][0] + a[h][1] * i[d][1] + a[h][2] * i[d][2])), f = e.nodes[r.source].transform.position, u = r.transform.position, l = [0, 1, 2].map((h) => u[h] - (c[h][0] * f[0] + c[h][1] * f[1] + c[h][2] * f[2]));
    n.set(s, { source: r.source, placement: { rotation: c, translation: l } });
  }
  return n.size ? n : void 0;
}
const ui = (e) => [0, 1, 2].map((t) => Math.round(e.reduce((n, o) => n + o[t], 0) / e.length * 1e5) / 1e5), mf = (e, t) => e[0] - t[0] || e[1] - t[1] || e[2] - t[2];
function Mc(e, t) {
  const n = e.edges.map((s, r) => r);
  if (!t.unsteady)
    return n;
  const o = e.edges.map((s) => ui(s.points));
  return n.sort((s, r) => mf(o[s], o[r]) || e.edges[s].length - e.edges[r].length);
}
function S0(e, t) {
  if (!t.unsteady)
    return e.faces;
  const n = e.faces.map(() => []);
  for (const s of e.edges)
    for (const r of s.faces)
      n[r].push(ui(s.points));
  const o = n.map((s, r) => s.length ? ui(s) : [...e.faces[r].point]);
  return e.faces.map((s, r) => r).sort((s, r) => mf(o[s], o[r]) || e.faces[s].area - e.faces[r].area).map((s) => e.faces[s]);
}
const T0 = (e) => e.length > 0 && e.length <= 1e3 && ![...e].some((t) => t.charCodeAt(0) < 32 || t.charCodeAt(0) === 127);
function gf(e, t, n = e.maxMemoryBytes) {
  Il(e, t);
  const o = Object.freeze({ ...nl, smlib: e.version, licence: e.licence }), s = Lo(e), r = (a, c) => {
    const f = Rn(a), u = pf(f, c);
    return s.warm($n(f, u)), { doc: f, targets: u };
  }, i = ({ doc: a, targets: c }, f = {}) => ({ doc: a, targets: c, solids: c.map((u) => {
    const l = sr(e, a, u, { ...f, breps: s });
    if (!e.isValid(l))
      throw new L("kernel-failure", $`${a.nodes[u].name}: the exact result is not a valid closed solid.`);
    return l;
  }) });
  return {
    kernel: e,
    info: o,
    ...n ? { memoryCapBytes: n } : {},
    measure(a, c, f) {
      const u = r(a, c);
      return e.scope(() => {
        const { doc: l, targets: h, solids: d } = i(u, f);
        return { kernel: o, bodies: d.map((p, m) => {
          const b = Rp(e, p), g = e.massProperties(p), x = e.volume(p);
          return $n(l, [h[m]]).some((w) => w.kind === "exact-feature") && Lp(e, l.nodes[h[m]].name, p, x), { id: h[m], name: l.nodes[h[m]].name, volume: x, area: e.area(p), bounds: { min: [...b.min], max: [...b.max] }, centroid: [...g.centroid], solids: e.solidCount(p) };
        }) };
      });
    },
    edges(a, c, f = {}) {
      const u = Rn(a), l = [...new Set(c)];
      if (!l.length)
        throw new L("invalid-input", $("Name or select the bodies whose edges to list."));
      if (l.length > hn)
        throw new L("invalid-input", $`Exact commands are limited to ${hn} bodies.`);
      for (const h of l)
        if (!u.nodes[h] || !u.roots.includes(h) && !Object.values(u.nodes).some((d) => d.kind === "exact-feature" && d.source === h))
          throw new L("invalid-input", $`Unknown object id: ${h}`);
      return s.warm($n(u, l)), { kernel: o, bodies: l.map((h) => e.scope(() => {
        const d = mo(), p = Qt(e, u, h, { named: !0, limits: f.limits, breps: s, notes: d }), m = e.topology(p);
        if (m.edges.length > Ns)
          throw new L("unsupported", $`${u.nodes[h].name} has ${m.edges.length} edges, more than ${Ns} can be listed. Fillet every edge or a face instead.`);
        const b = rs(m);
        return { id: h, name: u.nodes[h].name, edges: Mc(m, d).map((g, x) => {
          const w = m.edges[g], v = b[g];
          return { number: x + 1, curve: w.curve, length: w.length, points: w.points.map((M) => [...M]), ...v.reference ? { reference: v.reference } : { unreferable: v.reason } };
        }) };
      })) };
    },
    flatPatterns(a, c, f, u = {}) {
      const { doc: l, targets: h } = r(a, c);
      return { kernel: o, bodies: h.map((d) => e.scope(() => {
        const p = Qt(e, l, d, { named: !0, limits: u.limits, breps: s });
        try {
          return Pp(e, l, d, p, f);
        } catch (m) {
          if (Sn(m))
            throw m;
          const b = Tl(l, d), g = (A) => {
            try {
              return e.scope(() => {
                const T = Qt(e, l, A, { named: !0, limits: u.limits, breps: s });
                e.sheetMetal.flatPattern(T);
              }), !0;
            } catch (T) {
              if (Sn(T))
                throw T;
              return !1;
            }
          }, x = b.map(g), w = x.lastIndexOf(!0), v = w >= 0 && w < b.length - 1 ? l.nodes[b[w + 1]] : void 0, M = m instanceof Error ? m.message : String(m);
          throw new L("invalid-input", v ? $`${l.nodes[d].name} cannot be laid flat since ${v.name}: it changes the sheet in a way that has no flat form. Cut sheet metal with a cut-out (sheetmetal cut), straight through the sheet. (${M})` : $`${l.nodes[d].name} cannot be laid flat: it is not a sheet of one thickness with round bends. (${M})`);
        }
      })) };
    },
    edgeNames(a, c, f = {}) {
      const u = Rn(a);
      return s.warm($n(u, c)), { kernel: o, features: c.map((l) => e.scope(() => {
        const h = u.nodes[l];
        if (h?.kind !== "exact-feature")
          throw new L("invalid-input", $`${l} is not an exact feature`);
        const d = Hn(h, u).edges;
        if (!gi(d))
          return { id: l };
        try {
          const p = mo(), m = Qt(e, u, h.source, { named: !0, limits: f.limits, breps: s, notes: p }), b = d.group ? ou(e.topology(m), d.group, u) : zi(e, u, h, m, d.references, p), g = rs(e.topology(m));
          return { id: l, references: b.map((x) => g[x].reference) };
        } catch (p) {
          if (Sn(p))
            throw p;
          return { id: l, problem: p instanceof Error ? p.message : String(p) };
        }
      })) };
    },
    featureDisplays(a, c, f = {}) {
      const u = Rn(a), l = c?.length ? [...new Set(c)] : nu(u);
      if (l.length > hn)
        throw new L("invalid-input", $`Exact commands are limited to ${hn} bodies.`);
      for (const h of l)
        if (u.nodes[h]?.kind !== "exact-feature" && u.nodes[h]?.kind !== "surface")
          throw new L("invalid-input", $`${h} is not an exact feature`);
      return s.warm($n(u, l)), { kernel: o, features: l.map((h) => e.scope(() => {
        const d = { ...u, nodes: { ...u.nodes, [h]: { ...u.nodes[h], transform: Ze() } } }, p = om(e, d, h, { solid: (m) => Qt(e, d, m, { limits: f.limits, breps: s }), cache: /* @__PURE__ */ new Map() });
        return p ? { id: h, name: u.nodes[h].name, display: { ...p.display, sourceKey: p.display.sourceKey }, volume: 0, area: p.area } : { id: h, name: u.nodes[h].name, ...Al(e, u, h, { ...f, breps: s }) };
      })) };
    },
    drawing(a, c, f = {}) {
      const { doc: u, targets: l } = r(a, c);
      return { kernel: o, ...zl(e, u, l, { limits: f.limits, breps: s, fatal: Sn }) };
    },
    section(a, c, f, u = {}) {
      const { doc: l, targets: h } = r(a, c);
      return { kernel: o, ...Ul(e, l, h, f, { limits: u.limits, breps: s, fatal: Sn }) };
    },
    faces(a, c, f = {}, u = !1) {
      const l = Rn(a), h = [...new Set(c)];
      if (!h.length)
        throw new L("invalid-input", $("Name or select the bodies whose faces to list."));
      if (h.length > hn)
        throw new L("invalid-input", $`Exact commands are limited to ${hn} bodies.`);
      for (const m of h)
        if (!l.roots.includes(m))
          throw new L("invalid-input", $`Unknown object id: ${m}`);
      s.warm($n(l, h));
      const d = { triangles: df }, p = (m, b, g) => {
        const x = e.bbox(m), w = Bi({ min: [...x.min], max: [...x.max] });
        let v = Cn(e, m, { tolerance: w, angleDeg: 15, faces: !0 });
        if (v?.bands && v.planarFallbacks && (v = Cn(e, m, { tolerance: w, angleDeg: 15, bands: !1, faces: !0 })), !v?.faceOf || v.indices.length / 3 > g.triangles)
          return {};
        g.triangles -= v.indices.length / 3;
        const M = new Map(b.map((y, S) => [y.name, S])), T = e.topology(m).faces.map((y) => y.name ? M.get(y.name) ?? -1 : -1);
        return { mesh: { positions: Float32Array.from(v.positions), indices: Uint32Array.from(v.indices), face: Int32Array.from(v.faceOf, (y) => T[y] ?? -1) } };
      };
      return { kernel: o, bodies: h.map((m) => e.scope(() => {
        const b = mo(), g = Qt(e, l, m, { named: !0, limits: f.limits, breps: s, notes: b }), x = /* @__PURE__ */ new Map(), w = e.topology(g), v = Fl(b);
        let M = 0;
        for (const y of S0(w, b)) {
          if (!y.name || !Xn(y.name)) {
            M++;
            continue;
          }
          const S = x.get(y.name), E = v(y.name), P = { name: y.name, ...E ? { old: E } : {}, surface: y.surface, area: y.area, point: [...y.point], normal: [...y.normal], ...y.radius !== void 0 ? { radius: y.radius } : {}, ...y.axis ? { axis: { origin: [...y.axis.origin], direction: [...y.axis.direction] } } : {} };
          S ? x.set(y.name, { ...P.area > S.area ? P : S, area: S.area + P.area }) : x.set(y.name, P);
        }
        const A = [...x.values()];
        let T;
        if (w.edges.length <= Ns) {
          const y = rs(w), S = rs({ faces: w.faces.map((E) => ({ name: E.name && (v(E.name)?.name ?? E.name) })), edges: w.edges }, !0);
          T = Mc(w, b).flatMap((E, P) => {
            const C = w.edges[E], R = y[E].reference;
            if (!R)
              return [];
            const O = S[E].reference, I = C.faces.map((N) => v(w.faces[N].name)), k = O && I.some(Boolean) ? { name: qi(O), sure: I.every((N) => !N || N.sure) } : void 0, _ = { name: qi(R), ...k ? { old: k } : {}, number: P + 1, length: C.length };
            if (C.curve === "line" && C.points.length >= 2) {
              const N = C.points[0], F = C.points[C.points.length - 1], D = [F[0] - N[0], F[1] - N[1], F[2] - N[2]], B = Math.hypot(D[0], D[1], D[2]);
              return B > 1e-12 ? [{ ..._, curve: "line", point: [N[0], N[1], N[2]], direction: [D[0] / B, D[1] / B, D[2] / B] }] : [];
            }
            return C.curve === "circle" && C.center && C.axis && C.radius !== void 0 ? [{ ..._, curve: "circle", point: [...C.center], direction: [...C.axis], radius: C.radius }] : [];
          });
        }
        return { id: m, name: l.nodes[m].name, faces: A, ...T ? { edges: T } : {}, unnamed: M, ...u ? p(g, A, d) : {} };
      })) };
    },
    importStep(a, c, f = {}) {
      const u = f.limits?.maxStepImportBytes;
      if (u !== void 0 && a.byteLength > u)
        throw new L("unsupported", si(c) ? $`${c} is ${(a.byteLength / 1048576).toFixed(1)} MiB; this device imports IGES files of up to ${Math.round(u / 1048576)} MiB. Import it on a computer.` : $`${c} is ${(a.byteLength / 1048576).toFixed(1)} MiB; this device imports STEP files of up to ${Math.round(u / 1048576)} MiB. Import it on a computer, or split the assembly.`);
      return si(c) ? { kernel: o, ...e.scope(() => Zl(e, a, c, f.progress)) } : { kernel: o, ...e.scope(() => Pl(e, a, c, f.progress)) };
    },
    importFreecad(a, c, f = {}) {
      const u = f.limits?.maxStepImportBytes;
      if (u !== void 0 && a.byteLength > u)
        throw new L("unsupported", $`${c} is ${(a.byteLength / 1048576).toFixed(1)} MiB; this device imports FreeCAD files of up to ${Math.round(u / 1048576)} MiB. Import it on a computer.`);
      const l = e.scope(() => {
        const d = Lo(e, Number.MAX_SAFE_INTEGER);
        return Jl(e, a, c, { lower: (p, m, b) => {
          const g = Rn(p);
          return d.warm($n(g, [m])), Qt(e, g, m, { named: b, limits: f.limits, breps: d });
        } }, { progress: f.progress });
      });
      let h = l.fragment;
      if (l.features.length)
        try {
          const d = this.featureDisplays(h, l.features, f).features;
          h = { ...h, nodes: { ...h.nodes } };
          for (const p of d) {
            const m = h.nodes[p.id];
            m?.kind === "exact-feature" && (h.nodes[p.id] = { ...m, display: p.display });
          }
        } catch (d) {
          if (Sn(d))
            throw d;
        }
      return { kernel: o, fragment: h, report: l.report, steps: l.steps };
    },
    importStepFeatures(a, c, f, u = {}) {
      const l = u.limits?.maxStepImportBytes;
      if (l !== void 0 && a.byteLength > l)
        throw new L("unsupported", $`${c} is ${(a.byteLength / 1048576).toFixed(1)} MiB; this device imports STEP files of up to ${Math.round(l / 1048576)} MiB. Import it on a computer, or split the assembly.`);
      const h = e.scope(() => {
        const p = Lo(e, Number.MAX_SAFE_INTEGER);
        return lf(e, a, c, { lower: (m, b, g) => {
          const x = Rn(m);
          return p.warm($n(x, [b])), Qt(e, x, b, { named: g, limits: u.limits, breps: p });
        } }, { usedParameters: f, progress: u.progress });
      });
      let d = h.fragment;
      if (h.exactFeatures.length)
        try {
          const p = this.featureDisplays(d, h.exactFeatures, u).features;
          d = { ...d, nodes: { ...d.nodes } };
          for (const m of p) {
            const b = d.nodes[m.id];
            b?.kind === "exact-feature" && (d.nodes[m.id] = { ...b, display: m.display });
          }
        } catch (p) {
          if (Sn(p))
            throw p;
        }
      return { kernel: o, fragment: d, report: h.report, features: h.features, bodies: h.bodies };
    },
    stepEvidence(a, c = {}) {
      if ("bytes" in a) {
        const x = c.limits?.maxStepImportBytes;
        if (x !== void 0 && a.bytes.byteLength > x)
          throw new L("unsupported", $`${a.file} is ${(a.bytes.byteLength / 1048576).toFixed(1)} MiB; this device reads STEP files of up to ${Math.round(x / 1048576)} MiB.`);
        return { kernel: o, evidence: e.scope(() => fi(e, a.bytes, a.file)) };
      }
      const f = this.measure(a.doc, a.ids, c), u = f.bodies.map((x) => {
        const w = this.exportStep(a.doc, [x.id], c).step, v = new TextEncoder().encode(w);
        return { id: x.id, bytes: v, evidence: e.scope(() => fi(e, v, x.name + ".step")) };
      });
      for (const x of u)
        if (x.evidence.bodies.length !== 1)
          throw new L("kernel-failure", $`The STEP file read back with ${x.evidence.bodies.length} bodies instead of ${1}.`);
      const l = (a.doc.title.replace(/[\\/:*?"<>|\u0000-\u001f\u007f]/g, "-").trim().slice(0, 230) || "design") + ".step", h = new Uint8Array(u.reduce((x, w) => x + w.bytes.byteLength, 0));
      let d = 0;
      for (const x of u)
        h.set(x.bytes, d), d += x.bytes.byteLength;
      const p = u.map((x) => x.evidence.bodies[0]), m = {
        ...u[0].evidence,
        file: { name: l, bytes: h.byteLength, sha256: bi(h), header: u[0].evidence.file.header },
        bodies: p,
        notes: u.flatMap((x) => x.evidence.notes),
        totals: { volumeMm3: p.reduce((x, w) => x + w.volumeMm3, 0), areaMm2: p.reduce((x, w) => x + w.areaMm2, 0), faces: p.reduce((x, w) => x + w.faces.total, 0), edges: p.reduce((x, w) => x + w.edges.total, 0) }
      }, b = (x, w) => Math.abs(x - w) / Math.max(Math.abs(x), 1e-12), g = f.bodies.map((x, w) => {
        const v = p[w], M = b(x.volume, v.volumeMm3), A = b(x.area, v.areaMm2);
        return { id: x.id, name: x.name, volumeMm3: x.volume, readVolumeMm3: v.volumeMm3, areaMm2: x.area, readAreaMm2: v.areaMm2, volumeDeviation: M, areaDeviation: A, pass: v.valid && M <= fr && A <= fr };
      });
      return { kernel: o, evidence: { ...m, roundTrip: { tolerance: fr, bodies: g, pass: g.every((x) => x.pass) } } };
    },
    exportStep(a, c, f) {
      const u = r(a, c);
      return e.scope(() => {
        const { doc: l, targets: h, solids: d } = (() => {
          try {
            return i(u, f);
          } catch (g) {
            throw g instanceof Mo ? new Mo(g.bodyName, g.finding, g.wayOut, $("STEP export was stopped; nothing was written.")) : g;
          }
        })(), p = E0(l, h);
        if (d.length > 1 && !p) {
          const g = d.reduce((w, v) => w + e.solidCount(v), 0), x = Oi(e).union(d[0], ...d.slice(1));
          if (e.solidCount(x) !== g) {
            for (let w = 0; w < d.length; w++)
              for (let v = w + 1; v < d.length; v++)
                if (e.solidCount(e.union(d[w], d[v])) < e.solidCount(d[w]) + e.solidCount(d[v]))
                  throw new L("unsupported", $`${l.nodes[h[w]].name} and ${l.nodes[h[v]].name} touch or overlap, so one STEP file would merge them. Export them separately or combine them first.`);
            throw new L("unsupported", $("Selected bodies touch or overlap, so one STEP file would merge them. Export them separately or combine them first."));
          }
        }
        const m = e.exportStep(h.map((g, x) => {
          const w = { name: l.nodes[g].name, color: v0(l.nodes[g].color) }, v = p?.get(g);
          return p ? v ? { ...w, solid: d[h.indexOf(v.source)], placement: v.placement } : { ...w, solid: d[x], placement: $0 } : { ...w, solid: d[x] };
        }), h.length > 1 && T0(l.title) ? { product: l.title } : {}), b = new TextEncoder().encode(m).byteLength;
        if (b > hf)
          throw new L("unsupported", $("The STEP file exceeds 64 MiB."));
        return { kernel: o, bodies: h.map((g) => ({ id: g, name: l.nodes[g].name })), step: m, bytes: b };
      });
    }
  };
}
let gs;
function bf(e = {}) {
  const { mesh: t, ...n } = e;
  return gs ?? (gs = Promise.all([Sd(n), t ?? import("../dist-DnA-1Aa2.js").then((o) => o.createGeometryKernel())]).then(([o, s]) => gf(o, s), (o) => {
    throw gs = void 0, o;
  })), gs;
}
function Sn(e) {
  for (let t = e, n = 0; t && n < 8; t = t.cause, n++) {
    if (typeof WebAssembly < "u" && t instanceof WebAssembly.RuntimeError || t instanceof RangeError && /memory|allocat/i.test(t.message))
      return !0;
    const o = t instanceof Error ? t.message : typeof t == "string" ? t : "";
    if (/\bAborted\(|out of memory|memory access out of bounds|bad_alloc|Cannot enlarge memory|memory may be damaged|kernel crashed/i.test(o))
      return !0;
  }
  return !1;
}
const A0 = (e) => {
  if (!e.section)
    throw new L("invalid-input", $("Give the section axis and up to five cut positions."));
  return e.section;
}, bs = (e) => {
  const t = e.step?.bytes;
  if (t instanceof Uint8Array)
    return t;
  if (t instanceof ArrayBuffer)
    return new Uint8Array(t);
  throw new L("invalid-input", $("Give the STEP file to import."));
};
function I0(e, t) {
  if (!t.freeform)
    throw new L("invalid-input", $("Give the cage to build."));
  const { cage: n, thickness: o, name: s } = t.freeform, r = uf(e.kernel, n, { ...o !== void 0 ? { thickness: o } : {}, ...s ? { name: s } : {} });
  return { body: r.body, kind: r.kind, pieces: r.pieces, checks: r.checks, buildMs: r.timing.buildMs, checkMs: r.timing.checkMs };
}
function yf(e, t, n = 0, o = {}) {
  const s = performance.now();
  return { ...t.operation === "measure" ? { operation: "measure", ...e.measure(t.document, t.bodies, o) } : t.operation === "feature-display" ? { operation: "feature-display", ...e.featureDisplays(t.document, t.bodies, o) } : t.operation === "edge-names" ? { operation: "edge-names", ...e.edgeNames(t.document, t.bodies, o) } : t.operation === "flat-pattern" ? { operation: "flat-pattern", ...e.flatPatterns(t.document, t.bodies, t.flat ?? {}, o) } : t.operation === "edges" ? { operation: "edges", ...e.edges(t.document, t.bodies, o) } : t.operation === "drawing" ? { operation: "drawing", ...e.drawing(t.document, t.bodies, o) } : t.operation === "section" ? { operation: "section", ...e.section(t.document, t.bodies, A0(t), o) } : t.operation === "import-step" || t.operation === "import-iges" ? { operation: t.operation, ...e.importStep(bs(t), t.step.name, o) } : t.operation === "import-freecad" ? { operation: "import-freecad", ...e.importFreecad(bs(t), t.step.name, o) } : t.operation === "import-step-features" ? { operation: "import-step-features", ...e.importStepFeatures(bs(t), t.step.name, Object.keys(t.document.parametric?.parameters ?? {}), o) } : t.operation === "faces" ? { operation: "faces", ...e.faces(t.document, t.bodies, o, t.faceMesh === !0) } : t.operation === "freeform" ? { operation: "freeform", kernel: e.info, ...I0(e, t) } : t.operation === "step-evidence" ? { operation: "step-evidence", ...e.stepEvidence(t.step ? { bytes: bs(t), file: t.step.name } : { doc: t.document, ids: t.bodies }, o) } : { operation: "export-step", ...e.exportStep(t.document, t.bodies, o) }, timing: { loadMs: n, runMs: performance.now() - s, memoryBytes: e.kernel.memory().heap } };
}
function k0(e = {}) {
  const { limits: t, ...n } = e, o = { ...t && typeof t.maxMemoryBytes == "number" && typeof t.requestTimeoutMs == "number" ? bl(t) : {}, ...n }, s = () => new Error($("Request cancelled"));
  return {
    async run(r, i) {
      if (i?.aborted)
        throw s();
      const a = performance.now(), c = await bf(o), f = performance.now();
      if (i?.aborted || (await new Promise((l) => setTimeout(l, 0)), i?.aborted))
        throw s();
      const u = yf(c, r, f - a, { limits: t });
      if (i?.aborted)
        throw s();
      return u;
    }
  };
}
var C0 = /* @__PURE__ */ Object.freeze({
  __proto__: null,
  CURVED_EDGE_WEIGHT: Ii,
  CrossCheckError: Mo,
  EXACT_KERNEL_ID: tl,
  EXACT_KERNEL_PACKAGE: Qc,
  EXACT_KERNEL_VERSION: el,
  EXACT_LIMITS_DESKTOP: op,
  EXACT_LIMITS_NONE: sp,
  EXACT_LIMITS_TABLET: ml,
  ExactKernelError: L,
  ExactLoweringError: po,
  IGES_ENTITY_NAMES: Hl,
  MANY_LOOPS: ul,
  MAX_DRAWING_EDGES: qr,
  MAX_DRAWING_FACES: Zr,
  MAX_DRAWING_TRIANGLES: Gs,
  MAX_EXACT_BODIES: hn,
  MAX_IGES_BODIES: Bn,
  MAX_IGES_ENTITIES: ei,
  MAX_IGES_FACES: As,
  MAX_IGES_IMPORT_BYTES: Qr,
  MAX_IGES_INSTANCES: ti,
  MAX_IGES_POLES: jt,
  MAX_LISTED_EDGES: Ns,
  MAX_PICK_TRIANGLES: df,
  MAX_POLYHEDRON_FACES: Gr,
  MAX_RECOGNISED_FACES: ri,
  MAX_SECTION_EDGES: Jr,
  MAX_SECTION_PLANES: Ll,
  MAX_STEP_BYTES: hf,
  MIN_EXACT_SEGMENTS: Ur,
  buildFreeform: uf,
  cadScript: Wd,
  checkExactFeatureCost: wl,
  checkedKernel: Oi,
  compareSolids: Ft,
  compareWithMesh: Nl,
  createBrepCache: Lo,
  createExactBackend: bf,
  createExactBackendFromKernel: gf,
  createInThreadExactHost: k0,
  displayMesh: Hr,
  displayTessellation: bn,
  drawingMeshTolerance: Bi,
  evaluateCadScript: Kd,
  exactDrawingBody: Dl,
  exactDrawingData: zl,
  exactFeatureCost: yl,
  exactFeatureDisplay: Al,
  exactGuardSeconds: gl,
  exactKernelIdentity: nl,
  exactKernelOptions: bl,
  exactSectionData: Ul,
  exactTargets: pf,
  faceNotes: mo,
  facewiseMesh: Cn,
  featureEdges: zi,
  guardKernel: Il,
  igesToStep: Wl,
  importFreecadFile: Jl,
  importIgesBodies: Zl,
  importStepBodies: Pl,
  importStepFeatures: lf,
  isFatalExactError: Sn,
  isGuarded: Op,
  isIgesFileName: si,
  lowerCodeShape: Qs,
  lowerDocumentBody: sr,
  lowerDocumentNode: Qt,
  readIges: jl,
  readStoredBody: or,
  resolveExactLimits: rp,
  resolveFeatureEdges: Bo,
  revolveProfile: Ai,
  runExactRequest: yf,
  sectionEdges: Bl,
  sketchProfile: Ro,
  stepFeatureReport: ff,
  stepFileEvidence: fi,
  stepHoles: b0,
  storedBody: Ot,
  triangulatePolygon: dl
});
export {
  _0 as a,
  lu as b,
  Ht as c,
  C0 as d,
  gu as i,
  Eu as p,
  wi as r,
  du as s
};
