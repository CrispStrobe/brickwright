var Wl = Object.defineProperty;
var Yl = (e, t, n) => t in e ? Wl(e, t, { enumerable: !0, configurable: !0, writable: !0, value: n }) : e[t] = n;
var ke = (e, t, n) => Yl(e, typeof t != "symbol" ? t + "" : t, n);
import { r as Wn, t as v, u as tr, v as Br, x as kt, y as Pn, A as qo, B as fn, C as Zl, E as ql, F as wn, G as cs, H as Ur, J as xi, K as Rs, L as Uo, O as uo, P as On, Q as nr, R as Ya, S as Jl, T as Za, U as qa, V as Ql, W as Mi, X as eu, Y as tu, Z as Gr, _ as Ja, $ as Qa, a0 as ec, a1 as or, a2 as Pt, a3 as Io, a4 as tc, a5 as nu, a6 as nc, a7 as ls, a8 as Ro, a9 as jr, aa as us, ab as sr, ac as ou, ad as su, ae as ru, af as iu, ag as Vr, i as zt, ah as au, ai as Fn, aj as cu, ak as bo, al as fs, am as Xr, an as lu, ao as uu, ap as fu, aq as hu, ar as du, as as oc, at as vi, au as Ke, av as $i, aw as pu, ax as mu, ay as gu, az as bu, aA as yu, aB as wu, aC as rr, aD as xu, aE as Mu, aF as vu, aG as zs, q as $u, aH as Eu, aI as Su, aJ as Tu, aK as Hr, aL as fe, aM as Kr, aN as Au, aO as Iu, aP as Wr, aQ as Ei, aR as sc, aS as Si, aT as ku, aU as Nu, aV as Ti, aW as Sn, aX as Go, aY as Ai, aZ as Pu, a_ as _u, a$ as Cu, a as Ou } from "../geometry.worker-DBYYHA_w.js";
const Fu = 1, Ls = 1e-6, jo = (e) => [...e.matchAll(/'((?:[^']|'')*)'/g)].map((t) => t[1].replace(/''/g, "'"));
function Du(e) {
  const t = /HEADER\s*;([\s\S]*?)ENDSEC\s*;/i.exec(e.slice(0, 65536))?.[1] ?? "", n = (l) => new RegExp(`${l}\\s*\\(([\\s\\S]*?)\\)\\s*;`, "i").exec(t)?.[1], o = n("FILE_DESCRIPTION"), s = n("FILE_NAME"), r = n("FILE_SCHEMA"), i = s ? jo(s) : [], a = o ? jo(o) : [], c = (l, h) => h && h.trim() ? { [l]: h.trim().slice(0, 200) } : {}, u = s ? [...s.matchAll(/\(([^()]*)\)/g)].map((l) => l[0]) : [], f = s ? jo(s.replace(/\([^()]*\)/g, "")) : [];
  return {
    schema: r ? jo(r).map((l) => l.trim()).filter(Boolean) : [],
    ...c("description", a[0]),
    ...c("name", i[0]),
    ...c("timestamp", i[1]),
    ...u.length >= 2 ? { ...c("preprocessor", f[2]), ...c("originatingSystem", f[3]) } : {}
  };
}
const ho = (e, t) => e.map((n, o) => n - t[o]), Vo = (e, t) => e[0] * t[0] + e[1] * t[1] + e[2] * t[2], Ii = (e, t) => [e[1] * t[2] - e[2] * t[1], e[2] * t[0] - e[0] * t[2], e[0] * t[1] - e[1] * t[0]];
function Ru(e, t) {
  const n = (s) => [t.positions[3 * s], t.positions[3 * s + 1], t.positions[3 * s + 2]];
  let o = 1 / 0;
  for (let s = 0; s < t.indices.length; s += 3) {
    const r = [n(t.indices[s]), n(t.indices[s + 1]), n(t.indices[s + 2])], i = Ii(ho(r[1], r[0]), ho(r[2], r[0])), a = Math.hypot(...i);
    if (a < 1e-18)
      continue;
    let c = !0;
    for (let u = 0; u < 3; u++) {
      const f = r[u], l = ho(r[(u + 1) % 3], f), h = ho([...e], f);
      Vo(Ii(l, h), i) < 0 && (c = !1);
      const d = Math.max(0, Math.min(1, Vo(h, l) / (Vo(l, l) || 1)));
      o = Math.min(o, Math.hypot(...h.map((p, m) => p - d * l[m])));
    }
    c && (o = Math.min(o, Math.abs(Vo(ho([...e], r[0]), i)) / a));
  }
  return o;
}
const vt = (e) => {
  const t = Number(e);
  return Number.isFinite(t) ? t : NaN;
};
function zu(e, t = { maxLoops: 16, maxPoints: 256 }) {
  const n = Wn(e.properties.get("Geometry")?.element, "GeometryList");
  if (!n)
    return { problem: v("the sketch has no geometry") };
  const o = [], s = [], r = /* @__PURE__ */ new Set();
  for (const l of tr(n, "Geometry")) {
    const h = l.attributes.type ?? "";
    if (!(Wn(l, "Construction")?.attributes.value === "1" || /1.$/.test(tr(Wn(l, "GeoExtensions"), "GeoExtension").find((p) => p.attributes.type === "Sketcher::SketchGeometryExtension")?.attributes.geometryModeFlags ?? "") || h === "Part::GeomPoint"))
      if (h === "Part::GeomLineSegment") {
        const p = Wn(l, "LineSegment");
        if (!p) {
          r.add(h);
          continue;
        }
        const m = [vt(p.attributes.StartX), vt(p.attributes.StartY)], g = [vt(p.attributes.EndX), vt(p.attributes.EndY)];
        if ([...m, ...g].some(Number.isNaN))
          return { problem: v("a line of the sketch has no valid ends") };
        if (Math.hypot(g[0] - m[0], g[1] - m[1]) < 1e-9)
          continue;
        o.push({ a: m, b: g, bulge: 0 });
      } else if (h === "Part::GeomArcOfCircle" || h === "Part::GeomCircle") {
        const p = Wn(l, h === "Part::GeomCircle" ? "Circle" : "ArcOfCircle");
        if (!p) {
          r.add(h);
          continue;
        }
        const m = [vt(p.attributes.CenterX), vt(p.attributes.CenterY)], g = vt(p.attributes.Radius), b = vt(p.attributes.NormalZ), M = vt(p.attributes.AngleXU) || 0;
        if (m.some(Number.isNaN) || !(g > 0))
          return { problem: v("an arc of the sketch has no valid centre or radius") };
        if (Math.abs(vt(p.attributes.NormalX) || 0) > 1e-9 || Math.abs(vt(p.attributes.NormalY) || 0) > 1e-9 || !(Math.abs(b) > 0.999999))
          return { problem: v("an arc of the sketch does not lie in the sketch plane") };
        if (h === "Part::GeomCircle") {
          s.push({ kind: "circle", center: m, radius: g });
          continue;
        }
        const x = b > 0 ? 1 : -1, w = vt(p.attributes.StartAngle), y = vt(p.attributes.EndAngle);
        if (Number.isNaN(w) || Number.isNaN(y))
          return { problem: v("an arc of the sketch has no valid angles") };
        let A = y - w;
        for (; A <= 0; )
          A += 2 * Math.PI;
        for (; A > 2 * Math.PI; )
          A -= 2 * Math.PI;
        const S = ($) => {
          const E = M + x * $;
          return [m[0] + g * Math.cos(E), m[1] + g * Math.sin(E)];
        };
        o.push({ a: S(w), b: S(w + A), bulge: x * Math.tan(A / 4) });
      } else
        r.add(h.replace(/^Part::Geom/, ""));
  }
  if (r.size)
    return { problem: v`the sketch has geometry CrispCAD does not replay (${[...r].join(", ")})` };
  const a = 1e-6 * Math.max(1, ...o.flatMap((l) => [...l.a, ...l.b].map(Math.abs))), c = [...s], u = new Array(o.length).fill(!1), f = (l, h) => Math.hypot(l[0] - h[0], l[1] - h[1]) <= a;
  for (let l = 0; l < o.length; l++) {
    if (u[l])
      continue;
    u[l] = !0;
    const h = [o[l].a], d = [o[l].bulge];
    let p = o[l].b;
    for (let m = 0; !f(p, h[0]); m++) {
      if (m > o.length)
        return { problem: v("the sketch outline does not close") };
      const g = [];
      for (let x = 0; x < o.length; x++)
        !u[x] && (f(o[x].a, p) || f(o[x].b, p)) && g.push(x);
      if (g.length !== 1)
        return { problem: g.length ? v("the sketch outline branches (more than two sides meet at a point)") : v("the sketch outline does not close") };
      const b = g[0], M = o[b];
      u[b] = !0, f(M.a, p) ? (h.push(M.a), d.push(M.bulge), p = M.b) : (h.push(M.b), d.push(M.bulge ? -M.bulge : 0), p = M.a);
    }
    if (h.length < 2 || h.length === 2 && d.every((m) => m === 0))
      return { problem: v("the sketch outline does not enclose an area") };
    if (h.length > t.maxPoints)
      return { problem: v`a sketch outline has more than ${t.maxPoints} corners` };
    c.push({ kind: "outline", points: h, bulges: d });
  }
  for (const l of c)
    if (l.kind === "outline") {
      for (let h = 0; h < l.points.length; h++)
        for (let d = h + 1; d < l.points.length; d++)
          if (f(l.points[h], l.points[d]))
            return { problem: v("the sketch outline touches itself") };
    }
  return c.length ? c.length > t.maxLoops ? { problem: v`the sketch has more than ${t.maxLoops} closed outlines` } : { loops: c } : { problem: v("the sketch has no closed outline") };
}
function Lu(e) {
  if (e.kind === "circle")
    return Array.from({ length: 48 }, (n, o) => [e.center[0] + e.radius * Math.cos(o * Math.PI / 24), e.center[1] + e.radius * Math.sin(o * Math.PI / 24)]);
  const t = [];
  return e.points.forEach((n, o) => {
    t.push(n);
    const s = e.points[(o + 1) % e.points.length], r = e.bulges[o];
    r && t.push([(n[0] + s[0] + (s[1] - n[1]) * r) / 2, (n[1] + s[1] - (s[0] - n[0]) * r) / 2]);
  }), t;
}
const Bu = ([e, t], n) => {
  let o = !1;
  for (let s = 0, r = n.length - 1; s < n.length; r = s++) {
    const [i, a] = n[s], [c, u] = n[r];
    a > t != u > t && e < i + (t - a) * (c - i) / (u - a) && (o = !o);
  }
  return o;
}, Uu = (e) => Math.abs(e.reduce((t, [n, o], s) => {
  const [r, i] = e[(s + 1) % e.length];
  return t + n * i - r * o;
}, 0) / 2);
function Gu(e) {
  const t = e.map(Lu), n = t.map(Uu), o = (a) => e[a].kind === "circle" ? [e[a].center[0] + e[a].radius, e[a].center[1]] : t[a][0], s = e.map((a, c) => e.map((u, f) => f).filter((u) => u !== c && n[u] > n[c] && Bu(o(c), t[u]))), r = s.map((a) => a.length), i = /* @__PURE__ */ new Map();
  return e.forEach((a, c) => {
    r[c] % 2 === 0 && i.set(c, [a]);
  }), e.forEach((a, c) => {
    if (r[c] % 2 === 0)
      return;
    const u = s[c].filter((f) => r[f] === r[c] - 1).sort((f, l) => n[f] - n[l])[0];
    i.get(u)?.push(a);
  }), [...i.values()];
}
const ju = /^(App::(Origin|Line|Plane|Point)|Part::Datum|PartDesign::(Plane|Line|Point|CoordinateSystem|ShapeBinder|SubShapeBinder))/, Jo = /* @__PURE__ */ new Set(["App::Part", "App::DocumentObjectGroup", "App::DocumentObjectGroupPython"]), Vu = /* @__PURE__ */ new Set(["mm", "cm", "m", "in", "deg", "rad"]), ir = (e, t) => [
  e[3] * t[0] + e[0] * t[3] + e[1] * t[2] - e[2] * t[1],
  e[3] * t[1] - e[0] * t[2] + e[1] * t[3] + e[2] * t[0],
  e[3] * t[2] + e[0] * t[1] - e[1] * t[0] + e[2] * t[3],
  e[3] * t[3] - e[0] * t[0] - e[1] * t[1] - e[2] * t[2]
], Yr = (e, t) => {
  const n = ir(ir(e, [t[0], t[1], t[2], 0]), [-e[0], -e[1], -e[2], e[3]]);
  return [n[0], n[1], n[2]];
};
function Bt(e, t) {
  const n = Yr(e.rotation, t.position);
  return { position: [n[0] + e.position[0], n[1] + e.position[1], n[2] + e.position[2]], rotation: ir(e.rotation, t.rotation) };
}
function Xu(e) {
  const t = [-e.rotation[0], -e.rotation[1], -e.rotation[2], e.rotation[3]];
  return { position: Yr(t, [-e.position[0], -e.position[1], -e.position[2]]), rotation: t };
}
const r0 = (e) => e.position.every((t) => Math.abs(t) < 1e-12) && Math.abs(Math.abs(e.rotation[3]) - 1) < 1e-12;
function Hu(e, t) {
  let n = e.replace(/[^A-Za-z0-9_]/g, "_").replace(/^[^A-Za-z]+/, "").slice(0, 36) || "p";
  (Vu.has(n) || ["constructor", "prototype"].includes(n)) && (n = `${n}_`);
  let o = n;
  for (let s = 2; t.has(o); s++)
    o = `${n.slice(0, 34)}_${s}`;
  return t.add(o), o;
}
const Ku = { "": { unit: "scalar", factor: 1 }, mm: { unit: "mm", factor: 1 }, cm: { unit: "mm", factor: 10 }, m: { unit: "mm", factor: 1e3 }, in: { unit: "mm", factor: 25.4 }, '"': { unit: "mm", factor: 25.4 }, ft: { unit: "mm", factor: 304.8 }, "°": { unit: "deg", factor: 1 }, deg: { unit: "deg", factor: 1 }, rad: { unit: "deg", factor: 180 / Math.PI } };
function Wu(e) {
  const t = /^=?\s*([-+]?(?:\d+\.?\d*|\.\d+)(?:[eE][-+]?\d+)?)\s*(mm|cm|m|in|"|ft|°|deg|rad)?\s*$/.exec(e.trim());
  if (!t)
    return;
  const n = Ku[t[2] ?? ""];
  return { value: Number(t[1]) * n.factor, unit: n.unit };
}
function Yu(e) {
  const t = [], n = /* @__PURE__ */ new Map(), o = [], s = /* @__PURE__ */ new Set(), r = (i, a, c, u) => {
    const f = Hu(a, s);
    t.push({ name: f, source: `${i.label}.${a}`, value: c, unit: u });
    for (const l of /* @__PURE__ */ new Set([i.name, i.label]))
      for (const h of [`${l}.${a}`, `<<${l}>>.${a}`])
        n.set(h, f);
  };
  for (const i of e.objects)
    if (i.type === "Spreadsheet::Sheet") {
      const a = Wn(i.properties.get("cells")?.element, "Cells"), c = [];
      for (const u of tr(a, "Cell")) {
        const f = u.attributes.alias, l = u.attributes.content ?? "", h = u.attributes.address ?? "";
        if (!f)
          continue;
        const d = i.properties.get(f) ?? i.properties.get(h);
        let p = fn(d), m = /Length|Distance/.test(d?.type ?? "") ? "mm" : /Angle/.test(d?.type ?? "") ? "deg" : "scalar";
        const g = Wu(l);
        if (p === void 0 && g ? (p = g.value, m = g.unit) : g && m === "scalar" && (m = g.unit), p === void 0) {
          c.push(f);
          continue;
        }
        r(i, f, p, m);
      }
      c.length && o.push(v`${i.label}: ${c.length} aliased cells hold no number and were not made parameters (${c.slice(0, 6).join(", ")}).`);
    } else if (i.type === "App::VarSet")
      for (const a of i.properties.values()) {
        if (["Label", "Label2", "ExpressionEngine", "Visibility"].includes(a.name) || !/Float|Length|Distance|Angle|Integer|Quantity|Percent/.test(a.type))
          continue;
        const c = fn(a);
        c !== void 0 && r(i, a.name, c, /Length|Distance/.test(a.type) ? "mm" : /Angle/.test(a.type) ? "deg" : "scalar");
      }
  return { params: t, refs: n, notes: o };
}
function rc(e, t, n) {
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
function Bs(e, t, n, o) {
  const s = fn(e.properties.get(t)) ?? 0, r = Ur(e).get(t);
  if (r === void 0)
    return { value: s };
  const i = rc(r, n);
  return i ? { value: s, expression: i } : { value: s, unbound: r };
}
function Zu(e, t, n) {
  const o = qo(t.properties.get("Shape")), s = t.type, r = qo(t.properties.get("AddSubShape")), i = /^PartDesign::(Pocket|Groove|Hole|Subtractive)/.test(s) ? "subtract" : /^PartDesign::(Pad|Revolution|Additive|Loft|Pipe|Helix)/.test(s) ? "union" : void 0, a = r && i ? { tool: { shape: r, operation: i } } : {};
  if (s === "PartDesign::Pad" || s === "PartDesign::Pocket") {
    const c = xi(t.properties.get("Profile")), u = c ? e.byName.get(c.object) : void 0, f = Pn(u?.properties.get("Placement")) ?? kt;
    let l;
    const h = u ? u.type !== "Sketcher::SketchObject" ? { problem: v`its profile is a ${u.type}, not a sketch` } : c.subs.some((S) => S) ? { problem: v("it uses only some faces of its sketch") } : zu(u) : { problem: v("its profile is missing") };
    Math.abs(fn(t.properties.get("TaperAngle")) ?? 0) > 1e-9 || Math.abs(fn(t.properties.get("TaperAngle2")) ?? 0) > 1e-9 ? l = v("it is tapered") : wn(t.properties.get("UseCustomVector")) ? l = v("it runs along a custom direction") : Math.abs(fn(t.properties.get("Offset")) ?? 0) > 1e-9 && (l = v("it has an offset"));
    const d = Rs(t.properties.get("SideType")) ?? "0", p = /two/i.test(d) || d === "1", m = /symm/i.test(d) || d === "2", g = p ? "TwoLengths" : Rs(t.properties.get("Type")) ?? "0", b = u ? [...Uo(u.properties.get("AttachmentSupport")), ...Uo(u.properties.get("Support"))] : [], M = [...new Set(b.map((S) => S.object))];
    let x = M.length === 1 ? M[0] : void 0, w, y;
    const A = (S) => {
      const $ = Ur(S);
      for (const [E, T] of [["AttachmentOffset.Base.z", "AttachmentOffset"], ["Placement.Base.z", "Placement"]]) {
        const N = $.get(E);
        if (N === void 0)
          continue;
        const C = Pn(S.properties.get(T))?.position[2] ?? 0, R = rc(N, n);
        return R ? { value: C, expression: R } : { value: C, unbound: N };
      }
    };
    if (u && (y = A(u)), x) {
      const S = e.byName.get(x);
      if (S?.type === "PartDesign::Plane") {
        w = S.label, y || (y = A(S));
        const $ = [...new Set([...Uo(S.properties.get("AttachmentSupport")), ...Uo(S.properties.get("Support"))].map((E) => E.object))];
        x = $.length === 1 ? $[0] : void 0;
      } else if (S && !/^App::(Origin|Plane|Line|Point)$/.test(S.type)) {
        const $ = b.find((E) => E.object === x && E.sub)?.sub;
        w = $ ? `${S.label} (${$})` : S.label;
      }
    }
    return {
      kind: s === "PartDesign::Pad" ? "pad" : "pocket",
      object: t,
      shape: o,
      sketch: u,
      loops: h,
      plane: f,
      type: g,
      length: Bs(t, "Length", n),
      length2: Bs(t, "Length2", n),
      midplane: m || !!wn(t.properties.get("Midplane")),
      reversed: !!wn(t.properties.get("Reversed")),
      ...x ? { attachedTo: x } : {},
      ...w ? { attachedLabel: w } : {},
      ...y ? { planeOffset: y } : {},
      ...l ? { problem: l } : {},
      ...a
    };
  }
  if (s === "PartDesign::Fillet" || s === "PartDesign::Chamfer") {
    const c = xi(t.properties.get("Base")), u = !!wn(t.properties.get("UseAllEdges")), f = s === "PartDesign::Chamfer" ? Rs(t.properties.get("ChamferType")) : void 0, l = c ? qo(e.byName.get(c.object)?.properties.get("Shape")) : void 0;
    return {
      kind: s === "PartDesign::Fillet" ? "fillet" : "chamfer",
      object: t,
      shape: o,
      base: c?.object,
      ...l ? { baseShape: l } : {},
      edges: c?.subs.filter((h) => h) ?? [],
      allEdges: u,
      size: Bs(t, s === "PartDesign::Fillet" ? "Radius" : "Size", n),
      ...f !== void 0 ? { chamferType: f } : {}
    };
  }
  return { kind: "other", object: t, shape: o, ...a };
}
function qu(e, t, n, o) {
  const s = e.byName.get(cs(t.properties.get("Tip")) ?? "");
  if (!s)
    return;
  const r = [];
  for (let c = s; c; ) {
    if (r.includes(c) || r.length > 1e4)
      return;
    r.unshift(c);
    const u = cs(c.properties.get("BaseFeature"));
    if (c = u ? e.byName.get(u) : void 0, c && !Br(t.properties.get("Group")).includes(c.name)) {
      r.unshift(c);
      break;
    }
  }
  const i = r.filter((c) => !wn(c.properties.get("Suppressed"))).map((c) => Zu(e, c, n)), a = r.filter((c) => wn(c.properties.get("Suppressed")));
  return a.length && o.push(v`${t.label}: ${a.length} suppressed features are left out, as in FreeCAD (${a.map((c) => c.label).slice(0, 6).join(", ")}).`), i;
}
function ic(e, t, n = 0) {
  const o = (c) => fn(e.properties.get(c)), s = Pn(e.properties.get("Placement")) ?? kt, r = [...Ur(e).values()], i = (c, u) => {
    const f = o(c);
    return f === void 0 || Math.abs(f - u) < 1e-9;
  };
  if (e.type === "Part::Box") {
    const c = o("Length"), u = o("Width"), f = o("Height");
    if (c && u && f && c > 0 && u > 0 && f > 0)
      return { kind: "box", size: [c, u, f], placement: s, unbound: r };
  }
  if (e.type === "Part::Cylinder" && i("Angle", 360)) {
    const c = o("Radius"), u = o("Height");
    if (c && u && c > 0 && u > 0)
      return { kind: "cylinder", radius: c, height: u, placement: s, unbound: r };
  }
  if (e.type === "Part::Sphere" && i("Angle1", -90) && i("Angle2", 90) && i("Angle3", 360)) {
    const c = o("Radius");
    if (c && c > 0)
      return { kind: "sphere", radius: c, placement: s, unbound: r };
  }
  const a = e.type === "Part::Cut" ? "subtract" : e.type === "Part::Fuse" || e.type === "Part::MultiFuse" ? "union" : e.type === "Part::Common" || e.type === "Part::MultiCommon" ? "intersect" : void 0;
  if (a && t && n < 8) {
    const u = (e.properties.has("Shapes") ? Br(e.properties.get("Shapes")) : [cs(e.properties.get("Base")), cs(e.properties.get("Tool"))].filter((l) => !!l)).map((l) => t.byName.get(l));
    if (u.length < 2 || u.some((l) => !l))
      return;
    const f = u.map((l) => ic(l, t, n + 1));
    return f.some((l) => !l) ? void 0 : { kind: "boolean", operation: a, operands: f, labels: u.map((l) => l.label), placement: s, unbound: r };
  }
}
function Ju(e) {
  const t = /* @__PURE__ */ new Set();
  for (const n of e.objects)
    if (!(Jo.has(n.type) || n.type === "PartDesign::Body" || n.type.startsWith("App::Link")))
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
function Qu(e) {
  const t = [], n = [], o = [], s = [], { params: r, refs: i, notes: a } = Yu(e);
  t.push(...a);
  const c = /* @__PURE__ */ new Map();
  for (const m of e.objects)
    if (Jo.has(m.type) || m.type === "PartDesign::Body")
      for (const g of Br(m.properties.get("Group")))
        c.has(g) || c.set(g, m);
  const u = (m) => {
    const g = [];
    for (let b = c.get(m.name); b && g.length < 64 && !g.includes(b); b = c.get(b.name))
      g.unshift(b);
    return g;
  }, f = Ju(e);
  let l = 0, h = 0;
  const d = /* @__PURE__ */ new Set(), p = (m) => e.views.get(m.name)?.visible ?? wn(m.properties.get("Visibility"));
  for (const m of e.objects) {
    const g = m.type, b = u(m), M = b.some((N) => N.type === "PartDesign::Body");
    if (ju.test(g) || M || Jo.has(g)) {
      Jo.has(g) || l++;
      continue;
    }
    if (g === "Spreadsheet::Sheet" || g === "App::VarSet" || g === "App::TextDocument" || g === "App::MaterialObjectPython" || g.startsWith("TechDraw::"))
      continue;
    if (g === "Sketcher::SketchObject") {
      f.has(m.name) || n.push({ label: m.label, type: g, reason: v("a sketch on its own (no solid)") });
      continue;
    }
    if (g === "App::Link") {
      let N = kt;
      for (const O of b)
        O.type === "App::Part" && (N = Bt(N, Pn(O.properties.get("Placement")) ?? kt));
      const R = ((O) => {
        let I = O, k = kt, _ = !1;
        const P = /* @__PURE__ */ new Set();
        for (let F = 0; F < 8; F++) {
          if (P.has(I.name))
            return v("the link refers to itself");
          if (P.add(I.name), (fn(I.properties.get("ElementCount")) ?? 0) > 0)
            return v("link arrays are not imported yet");
          const D = fn(I.properties.get("Scale")), B = Zl(I.properties.get("ScaleVector"));
          if (D !== void 0 && Math.abs(D - 1) > 1e-9 || B && B.some((Q) => Math.abs(Q - 1) > 1e-9))
            return v("scaled links are not imported yet");
          const H = ql(I.properties.get("LinkedObject"));
          if (H?.file)
            return v("links to objects in other files are not imported");
          if (!H?.object)
            return v("its linked object is missing");
          if (H.sub)
            return v("links to sub-elements are not imported yet");
          const V = e.byName.get(H.object);
          if (!V)
            return v("its linked object is missing");
          const G = Pn(I.properties.get("Placement")) ?? kt, q = !!wn(I.properties.get("LinkTransform"));
          if (k = F === 0 ? G : _ ? Bt(k, G) : k, _ = (F === 0 || _) && q, V.type !== "App::Link") {
            const Q = e.views.get(O.name);
            return { object: O, name: O.label, target: V.name, ...Q?.color ? { color: Q.color } : {}, placement: N, linkPlacement: k, linkTransform: _, hidden: p(O) === !1, groups: b.map((ne) => ne.label) };
          }
          I = V;
        }
        return v("the link chain is too deep");
      })(m);
      typeof R == "string" ? n.push({ label: m.label, type: g, reason: R }) : s.push(R);
      continue;
    }
    const x = qo(m.properties.get("Shape")), w = g === "PartDesign::Body";
    if (!m.properties.has("Shape")) {
      g.startsWith("App::Link") ? n.push({ label: m.label, type: g, reason: v("links to other objects are not imported yet") }) : (h++, d.add(g));
      continue;
    }
    const y = p(m);
    if (!w && f.has(m.name) && y !== !0)
      continue;
    if (!x) {
      n.push({ label: m.label, type: g, reason: v("the file holds no shape for it (save it in FreeCAD after a recompute)") });
      continue;
    }
    let A = kt;
    for (const N of b)
      N.type === "App::Part" && (A = Bt(A, Pn(N.properties.get("Placement")) ?? kt));
    const S = e.views.get(m.name), $ = w ? qu(e, m, i, t) : void 0, E = ic(m, e), T = Pn(m.properties.get("Placement")) ?? kt;
    o.push({
      object: m,
      name: m.label,
      ...S?.color ? { color: S.color } : {},
      ...S?.faceColorCount ? { faceColorCount: S.faceColorCount } : {},
      shape: x,
      placement: A,
      bodyPlacement: w ? T : kt,
      ownPlacement: T,
      hidden: y === !1,
      ...$ ? { steps: $ } : {},
      groups: b.map((N) => N.label),
      ...E ? { primitive: E } : {}
    });
  }
  return h && t.push(v`${h} objects without a shape (${[...d].slice(0, 8).join(", ")}) are not imported.`), { bodies: o, links: s, parameters: r, leftOut: n, construction: l, notes: t };
}
var z = class extends Error {
  constructor(t, n, o) {
    super(n, o);
    ke(this, "code");
    this.name = "ExactKernelError", this.code = t;
  }
}, ac = class {
  constructor(e) {
    ke(this, "id");
    this.id = e;
  }
}, ef = class {
  constructor(e) {
    ke(this, "name");
    this.name = e;
  }
}, tf = class {
  constructor(e, t) {
    ke(this, "type");
    ke(this, "value");
    this.type = e, this.value = t;
  }
}, nf = /^(PRODUCT|PRODUCT_DEFINITION|PRODUCT_DEFINITION_FORMATION|PRODUCT_DEFINITION_FORMATION_WITH_SPECIFIED_SOURCE|PRODUCT_DEFINITION_SHAPE|SHAPE_DEFINITION_REPRESENTATION|NEXT_ASSEMBLY_USAGE_OCCURRENCE|ASSEMBLY_USAGE_OCCURRENCE|PRODUCT_DEFINITION_USAGE|CONTEXT_DEPENDENT_SHAPE_REPRESENTATION|SHAPE_REPRESENTATION_RELATIONSHIP|REPRESENTATION_RELATIONSHIP|CONSTRUCTIVE_GEOMETRY_REPRESENTATION_RELATIONSHIP|MAPPED_ITEM|REPRESENTATION_MAP|MANIFOLD_SOLID_BREP|BREP_WITH_VOIDS|SHELL_BASED_SURFACE_MODEL|[A-Z_]*REPRESENTATION)$/, ki = ["SHAPE_REPRESENTATION_RELATIONSHIP", "REPRESENTATION_RELATIONSHIP", "CONSTRUCTIVE_GEOMETRY_REPRESENTATION_RELATIONSHIP"], of = /* @__PURE__ */ new Set(["MANIFOLD_SOLID_BREP", "BREP_WITH_VOIDS", "SHELL_BASED_SURFACE_MODEL"]), Ni = class {
  constructor(e) {
    ke(this, "text");
    ke(this, "at", 0);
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
      return this.at += o[0].length, new ac(Number(o[1]));
    }
    if (e === "'") return this.string();
    if (e === ".") {
      const o = this.text.indexOf(".", this.at + 1);
      if (o < 0) throw new SyntaxError("bad enumeration");
      const s = this.text.slice(this.at + 1, o);
      return this.at = o + 1, new ef(s);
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
      return new tf(t[0].toUpperCase(), o.length === 1 ? o[0] : o);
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
      return sf(e);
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
function sf(e) {
  return e.includes("\\") ? e.replace(/\\X2\\((?:[0-9A-Fa-f]{4})*)\\X0\\/g, (t, n) => String.fromCharCode(...(n.match(/.{4}/g) ?? []).map((o) => parseInt(o, 16)))).replace(/\\X4\\((?:[0-9A-Fa-f]{8})*)\\X0\\/g, (t, n) => String.fromCodePoint(...(n.match(/.{8}/g) ?? []).map((o) => parseInt(o, 16)))).replace(/\\X\\([0-9A-Fa-f]{2})/g, (t, n) => String.fromCharCode(parseInt(n, 16))).replace(/\\S\\(.)/g, (t, n) => String.fromCharCode(n.charCodeAt(0) + 128)).replace(/\\\\/g, "\\") : e;
}
function rf(e) {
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
    const u = t.slice(r, a).trim();
    if (r = a + 1, !u.startsWith("#")) {
      if (/^ENDSEC$/.test(u)) break;
      continue;
    }
    const f = /^#(\d+)\s*=\s*/.exec(u);
    if (!f) continue;
    const l = Number(f[1]), h = u.slice(f[0].length);
    if (h.startsWith("(")) {
      if (!/REPRESENTATION_RELATIONSHIP|REPRESENTATION\s*\(/.test(h)) continue;
      const m = new Ni(h);
      m.at = 1;
      const g = /* @__PURE__ */ new Map();
      for (; m.space(), !(h[m.at] === ")" || m.at >= h.length); ) {
        const b = /^[A-Za-z_][A-Za-z0-9_]*/.exec(h.slice(m.at, m.at + 200));
        if (!b) break;
        m.at += b[0].length, m.space(), g.set(b[0].toUpperCase(), m.list());
      }
      s.set(l, g);
      continue;
    }
    const d = /^[A-Za-z_][A-Za-z0-9_]*/.exec(h)?.[0].toUpperCase();
    if (!d || !nf.test(d)) continue;
    const p = new Ni(h);
    p.at = d.length, p.space(), o.set(l, { type: d, args: p.list() });
  }
  return { simple: o, complex: s };
}
var Ge = (e) => e instanceof ac ? e.id : void 0, jn = (e) => typeof e == "string" && e.trim() ? e : void 0;
function af(e) {
  const { simple: t, complex: n } = rf(e), o = (S) => S === void 0 ? void 0 : t.get(S), s = /* @__PURE__ */ new Map(), r = /* @__PURE__ */ new Map(), i = (S, $) => {
    if (!Array.isArray($)) return;
    const E = /* @__PURE__ */ new Set();
    for (const T of $) {
      const N = Ge(T);
      if (N === void 0) continue;
      E.add(N);
      const C = r.get(N);
      C ? C.push(S) : r.set(N, [S]);
    }
    s.set(S, E);
  };
  for (const [S, $] of t) $.type.endsWith("REPRESENTATION") && $.args.length >= 2 && i(S, $.args[1]);
  for (const [S, $] of n) for (const [E, T] of $) if (E.endsWith("REPRESENTATION") && T.length >= 2 && !s.has(S)) {
    const N = /* @__PURE__ */ new Set();
    for (const C of Array.isArray(T[1]) ? T[1] : []) {
      const R = Ge(C);
      R !== void 0 && N.add(R);
    }
    s.set(S, N);
  }
  const a = (S) => {
    const $ = o(S);
    if (!$ || !$.type.includes("PRODUCT_DEFINITION") || $.type.includes("SHAPE")) return null;
    const E = o(Ge($.args[2])), T = o(Ge(E?.args[2]));
    return T ? jn(T.args[1]) ?? jn(T.args[0]) ?? null : null;
  }, c = /* @__PURE__ */ new Map(), u = /* @__PURE__ */ new Map(), f = /* @__PURE__ */ new Map();
  for (const [, S] of t) {
    if (S.type !== "SHAPE_DEFINITION_REPRESENTATION") continue;
    const $ = o(Ge(S.args[0])), E = Ge(S.args[1]);
    if (!$ || E === void 0) continue;
    const T = Ge($.args[2]), N = o(T);
    if (!N || !N.type.includes("PRODUCT_DEFINITION") || N.type.includes("SHAPE")) continue;
    $.type === "PRODUCT_DEFINITION_SHAPE" && (c.set(T, E), f.set(E, T));
    const C = a(T);
    C && u.set(E, C);
  }
  for (let S = 0; S < 4; S++) {
    let $ = !1;
    for (const [, E] of t) {
      if (!ki.includes(E.type) || E.args.length < 4) continue;
      const T = Ge(E.args[2]), N = Ge(E.args[3]);
      if (!(T === void 0 || N === void 0))
        for (const [C, R] of [[T, N], [N, T]]) !u.has(C) && u.has(R) && (u.set(C, u.get(R)), $ = !0);
    }
    if (!$) break;
  }
  const l = /* @__PURE__ */ new Map();
  for (const [, S] of t) {
    if (S.type !== "CONTEXT_DEPENDENT_SHAPE_REPRESENTATION") continue;
    const $ = Ge(S.args[0]), E = o(Ge(S.args[1])), T = o(Ge(E?.args[2]));
    $ !== void 0 && T && (T.type.includes("ASSEMBLY_USAGE_OCCURRENCE") || T.type === "PRODUCT_DEFINITION_USAGE") && l.set($, T);
  }
  const h = /* @__PURE__ */ new Map(), d = (S, $, E) => {
    const T = h.get(S);
    T ? T.push([$, E]) : h.set(S, [[$, E]]);
  };
  for (const [S, $] of n) {
    const E = $.get("REPRESENTATION_RELATIONSHIP"), T = $.get("REPRESENTATION_RELATIONSHIP_WITH_TRANSFORMATION");
    if (!E || !T) continue;
    const N = Ge(E[2]), C = Ge(E[3]);
    if (N === void 0 || C === void 0) continue;
    const R = o(Ge(T[0]));
    if (R && R.type !== "ITEM_DEFINED_TRANSFORMATION") continue;
    let O = N, I = C;
    const k = l.get(S);
    if (k) {
      const P = Ge(k.args[3]), F = Ge(k.args[4]);
      (P !== void 0 && c.get(P) === N || F !== void 0 && c.get(F) === C) && ([O, I] = [C, N]);
    }
    const _ = k ? { product: a(Ge(k.args[4])) ?? u.get(O) ?? null, instance: jn(k.args[1]) ?? jn(k.args[0]) ?? null } : { product: u.get(O) ?? null, instance: null };
    d(O, I, _);
  }
  const p = new Set(c.values());
  for (const [S, $] of t)
    if (ki.includes($.type) && $.args.length >= 4) {
      const E = Ge($.args[2]), T = Ge($.args[3]);
      if (E === void 0 || T === void 0) continue;
      p.has(E) && !p.has(T) ? d(T, E, null) : p.has(T) && !p.has(E) ? d(E, T, null) : d(T, E, null);
    } else if ($.type === "MAPPED_ITEM") {
      const E = o(Ge($.args[1])), T = Ge(E?.args[1]);
      if (T === void 0) continue;
      for (const [N, C] of s) C.has(S) && d(T, N, { product: u.get(T) ?? null, instance: jn($.args[0]) ?? null });
    }
  const m = /* @__PURE__ */ new Map(), g = (S, $ = 0) => {
    const E = m.get(S);
    if (E) return E;
    const T = h.get(S);
    if ($ > 32 || !T) return [[{ product: u.get(S) ?? null, instance: null }]];
    const N = [];
    for (const [R, O] of T) for (const I of g(R, $ + 1)) N.push([...I, O]);
    const C = N.length ? N : [[{ product: u.get(S) ?? null, instance: null }]];
    return m.set(S, C), C;
  }, b = /* @__PURE__ */ new Map(), M = (S, $ = 0) => {
    if (!b.has(S)) {
      b.set(S, !1);
      let E = p.has(S);
      if (!E && $ < 32) {
        for (const [T] of h.get(S) ?? []) if (M(T, $ + 1)) {
          E = !0;
          break;
        }
      }
      b.set(S, E);
    }
    return b.get(S);
  }, x = [], w = [], y = [];
  let A = !1;
  for (const [S, $] of t) {
    if (!of.has($.type)) continue;
    const E = r.get(S) ?? [], T = E.filter((k) => M(k)), N = T.length ? T : E;
    let C = "";
    for (const k of N) {
      const _ = u.get(k);
      if (_ !== void 0) {
        C = _;
        break;
      }
    }
    const R = jn($.args[0]) ?? (C || null), O = /* @__PURE__ */ new Set(), I = [];
    for (const k of N) for (const _ of g(k)) {
      const P = _.filter((D) => D !== null), F = JSON.stringify(P);
      O.has(F) || (O.add(F), I.push(P));
    }
    I.length || I.push([{ product: C || null, instance: null }]);
    for (const k of I)
      k.length > 1 && (A = !0), x.push(k), w.push(R), y.push(S);
  }
  return { bodies: x, names: w, solids: y, assembly: A };
}
var hs = [1, 0, 0, 0, 0, 1, 0, 0, 0, 0, 1, 0];
function ds(e, t) {
  const n = new Array(12);
  for (let o = 0; o < 3; o++) for (let s = 0; s < 4; s++)
    n[o * 4 + s] = e[o * 4] * t[s] + e[o * 4 + 1] * t[4 + s] + e[o * 4 + 2] * t[8 + s] + (s === 3 ? e[o * 4 + 3] : 0);
  return n;
}
function cf(e) {
  const [t, n, o, , s, r, i, , a, c, u] = e, f = t * (r * u - i * c) - n * (s * u - i * a) + o * (s * c - r * a);
  if (!Number.isFinite(f) || Math.abs(f) < 1e-300) throw new gn("a location of the .brep file cannot be inverted");
  const l = [(r * u - i * c) / f, (o * c - n * u) / f, (n * i - o * r) / f, (i * a - s * u) / f, (t * u - o * a) / f, (o * s - t * i) / f, (s * c - r * a) / f, (n * a - t * c) / f, (t * r - n * s) / f], h = [e[3], e[7], e[11]];
  return [l[0], l[1], l[2], -(l[0] * h[0] + l[1] * h[1] + l[2] * h[2]), l[3], l[4], l[5], -(l[3] * h[0] + l[4] * h[1] + l[5] * h[2]), l[6], l[7], l[8], -(l[6] * h[0] + l[7] * h[1] + l[8] * h[2])];
}
function lf(e, t) {
  const n = t < 0 ? cf(e) : e;
  let o = hs;
  for (let s = Math.abs(t); s > 0; s--) o = ds(o, n);
  return o;
}
var Pi = (e, t) => e.every((n, o) => Math.abs(n - hs[o]) <= (o % 4 === 3 ? t : 1e-9)), gn = class extends Error {
}, _i = 2e6, uf = 1e3, ff = /* @__PURE__ */ new Set(["Ve", "Ed", "Wi", "Fa", "Sh", "So", "CS", "Co"]), hf = /^[01]{7}$/, Ci = /^([+\-ie])(\d+)$/;
function df(e, t) {
  const n = Number(/^Locations\s+(\d+)\s*$/.exec(e[t])[1]), o = [];
  let s = t + 1;
  for (; s < e.length && !/^Curve2ds\b/.test(e[s]); ) o.push(...e[s++].trim().split(/\s+/).filter(Boolean));
  const r = [hs];
  let i = 0;
  const a = () => {
    if (i >= o.length) throw new gn("the Locations section of the .brep file is cut short");
    return Number(o[i++]);
  };
  for (let c = 0; c < n; c++) {
    const u = a();
    if (u === 1) {
      const f = [];
      for (let l = 0; l < 12; l++) f.push(a());
      if (f.some((l) => !Number.isFinite(l))) throw new gn(`location ${c + 1} of the .brep file is not a matrix of numbers`);
      r.push(f);
    } else if (u === 2) {
      let f = hs;
      for (let l = a(); l !== 0; l = a()) {
        const h = a();
        if (!Number.isInteger(l) || l < 1 || l > c || !Number.isInteger(h) || Math.abs(h) > uf) throw new gn(`location ${c + 1} of the .brep file refers to a location that is not above it`);
        f = ds(lf(r[l], h), f);
      }
      r.push(f);
    } else throw new gn(`location ${c + 1} of the .brep file is of an unknown kind (${u})`);
  }
  if (i !== o.length) throw new gn("the Locations section of the .brep file holds more than it lists");
  return { matrices: r, end: s };
}
var Oi = (e) => (Object.is(e, -0) ? 0 : e).toPrecision(17);
function Fi(e) {
  const t = e.split(/\r?\n/), n = t.findIndex((I) => /^Locations\s+\d+\s*$/.test(I)), o = t.findIndex((I) => /^TShapes\s+\d+\s*$/.test(I));
  if (n < 0 || o < 0 || o < n) return e;
  const s = Number(/CASCADE Topology V(\d+)/.exec(e)?.[1] ?? 1), { matrices: r, end: i } = df(t, n);
  if (r.length === 1) return e;
  const a = Number(/^TShapes\s+(\d+)/.exec(t[o])[1]), c = [];
  let u = o + 1;
  const f = (I) => {
    throw new gn(`the shapes section of the .brep file ${I}`);
  };
  for (; c.length < a; ) {
    for (; u < t.length && !t[u].trim(); ) u++;
    const I = t[u]?.trim();
    (!I || !ff.has(I)) && f(`has "${I ?? "end of file"}" where shape ${c.length + 1} of ${a} should begin`), u++;
    const k = [];
    for (; u < t.length && !hf.test(t[u].trim()); ) k.push(t[u++]);
    u >= t.length && f(`is cut short in shape ${c.length + 1}`);
    const _ = t[u++].trim(), P = [];
    for (; ; ) {
      u >= t.length && f(`is cut short in shape ${c.length + 1}`);
      const F = t[u++].trim().split(/\s+/).filter(Boolean);
      let D = !1;
      for (let B = 0; B < F.length; B++) {
        if (F[B] === "*") {
          D = !0, B !== F.length - 1 && f(`has text after the end of shape ${c.length + 1}`);
          break;
        }
        const H = Ci.exec(F[B]), V = Number(F[B + 1]);
        (!H || !Number.isInteger(V) || V < 0 || V >= r.length) && f(`has a malformed sub-shape in shape ${c.length + 1}`);
        const G = Number(H[2]);
        (G < 1 || G > a) && f(`refers to shape ${G} of ${a}`), P.push({ orientation: H[1], shape: G, location: V }), B++;
      }
      if (D) break;
    }
    c.push({ kind: I, data: k, flags: _, uses: P });
  }
  let l = t.length - 1;
  for (; l >= u && !t[l].trim(); ) l--;
  const h = (t[l] ?? "").trim().split(/\s+/), d = Ci.exec(h[0] ?? ""), p = Number(h[1]);
  if (l < u || h.length !== 2 || !d || !Number.isInteger(p) || p < 0 || p >= r.length) return e;
  const m = Number(d[2]);
  if (m < 1 || m > a || !p && c.every((I) => I.uses.every((k) => !k.location))) return e;
  const g = (I) => a - I, b = 1e-9 * Math.max(1, ...r.map((I) => Math.max(Math.abs(I[3]), Math.abs(I[7]), Math.abs(I[11])))), M = (I, k) => I.every((_, P) => Math.abs(_ - k[P]) <= (P % 4 === 3 ? b : 1e-9)), x = [], w = (I) => {
    if (Pi(I, b)) return 0;
    for (let _ = 1; _ < r.length; _++) if (M(r[_], I)) return _;
    const k = x.findIndex((_) => M(_, I));
    return k >= 0 ? r.length + k : (x.push(I), r.length + x.length - 1);
  }, y = (I, k) => {
    const _ = Number(k);
    return (!Number.isInteger(_) || _ < 0 || _ >= r.length) && f(`names location ${k}, which is not listed`), String(w(ds(I, r[_])));
  };
  function A(I, k) {
    const _ = [], P = I.data;
    if (I.kind === "Ve") {
      let F = 0;
      for (; F < P.length && !P[F].trim(); ) _.push(P[F++]);
      _.push(P[F++]);
      const D = P[F++].trim().split(/\s+/).map(Number);
      for ((D.length !== 3 || D.some((B) => !Number.isFinite(B))) && f("has a vertex without a point"), _.push([0, 1, 2].map((B) => Oi(k[B * 4] * D[0] + k[B * 4 + 1] * D[1] + k[B * 4 + 2] * D[2] + k[B * 4 + 3])).join(" ")); F < P.length; F++) {
        const B = P[F].trim().split(/\s+/).filter(Boolean);
        B.length >= 4 && !(B.length === 2 && B[0] === "0") ? (B[B.length - 1] = y(k, B[B.length - 1]), _.push(B.join(" "))) : _.push(P[F]);
      }
      return _;
    }
    if (I.kind === "Ed") {
      let F = 0;
      for (; F < P.length && !P[F].trim(); ) _.push(P[F++]);
      for (_.push(P[F++]); F < P.length; F++) {
        const D = P[F].trim().split(/\s+/).filter(Boolean), B = D[0];
        if (D.length === 1 && B === "0") {
          _.push(P[F]);
          continue;
        }
        if (!D.length) {
          _.push(P[F]);
          continue;
        }
        if (!(B === "5" || B === "6" || B === "7")) {
          if (B === "1" || B === "2" || B === "3") {
            D[D.length - 3] = y(k, D[D.length - 3]), _.push(D.join(" ")), (B === "2" || B === "3") && s >= 2 && F + 1 < P.length && P[F + 1].trim().split(/\s+/).length === 4 && _.push(P[++F]);
            continue;
          }
          if (B === "4") {
            D[D.length - 1] = y(k, D[D.length - 1]), D[D.length - 3] = y(k, D[D.length - 3]), _.push(D.join(" "));
            continue;
          }
          f(`has an edge representation of an unknown kind (${B})`);
        }
      }
      return _;
    }
    if (I.kind === "Fa") {
      let F = 0;
      for (; F < P.length && !P[F].trim(); ) _.push(P[F++]);
      const D = P[F++].trim().split(/\s+/);
      for (D.length !== 4 && f("has a face without its surface"), D[3] = y(k, D[3]), _.push(D.join(" ")); F < P.length; F++) /^\s*2\s+\d+\s*$/.test(P[F]) || _.push(P[F]);
      return _;
    }
    return P;
  }
  const S = [], $ = c.map(() => []);
  let E = 0;
  const T = (I, k) => {
    const _ = $[I].find((B) => M(B.place, k));
    if (_) return _.index;
    ++E > _i && f(`uses its shapes at more than ${_i} places`);
    const P = c[I], F = P.uses.map((B) => (g(B.shape) >= I && f(`lists shape ${B.shape} after its parent`), { orientation: B.orientation, shape: T(g(B.shape), ds(k, r[B.location])), location: 0 })), D = Pi(k, b) ? P.data : A(P, k);
    return S.push({ shape: P, data: D, uses: F }), $[I].push({ place: k, index: S.length - 1 }), S.length - 1;
  }, N = T(g(m), r[p]), C = S.length, R = (I) => C - I, O = t.slice(0, n);
  O.push(`Locations ${r.length - 1 + x.length}`, ...t.slice(n + 1, i));
  for (const I of x) O.push("1", ...[0, 1, 2].map((k) => [0, 1, 2, 3].map((_) => Oi(I[k * 4 + _])).join(" ")));
  O.push(...t.slice(i, o), `TShapes ${C}`);
  for (const { shape: I, data: k, uses: _ } of S)
    O.push(I.kind, ...k, I.flags, `${_.map((P) => `${P.orientation}${R(P.shape)} 0`).join(" ")}${_.length ? " " : ""}*`);
  return O.push("", `${d[1]}${R(N)} 0`, ""), O.join(`
`);
}
function pf(e) {
  const t = e.map((s) => [...s]), n = [0, 1, 2, 3].map((s) => [0, 1, 2, 3].map((r) => s === r ? 1 : 0));
  for (let s = 0; s < 100; s++) {
    let r = 0;
    for (let i = 0; i < 4; i++) for (let a = i + 1; a < 4; a++) r += Math.abs(t[i][a]);
    if (r < 1e-300) break;
    for (let i = 0; i < 4; i++) for (let a = i + 1; a < 4; a++) {
      if (Math.abs(t[i][a]) < 1e-300) continue;
      const c = (t[a][a] - t[i][i]) / (2 * t[i][a]), u = Math.sign(c || 1) / (Math.abs(c) + Math.sqrt(c * c + 1)), f = 1 / Math.sqrt(u * u + 1), l = u * f;
      for (let h = 0; h < 4; h++) {
        const d = t[h][i], p = t[h][a];
        t[h][i] = f * d - l * p, t[h][a] = l * d + f * p;
      }
      for (let h = 0; h < 4; h++) {
        const d = t[i][h], p = t[a][h];
        t[i][h] = f * d - l * p, t[a][h] = l * d + f * p;
      }
      for (let h = 0; h < 4; h++) {
        const d = n[h][i], p = n[h][a];
        n[h][i] = f * d - l * p, n[h][a] = l * d + f * p;
      }
    }
  }
  let o = 0;
  for (let s = 1; s < 4; s++) t[s][s] > t[o][o] && (o = s);
  return [n[0][o], n[1][o], n[2][o], n[3][o]];
}
function mf(e, t) {
  const n = e.length, o = [0, 0, 0], s = [0, 0, 0];
  for (let S = 0; S < n; S++) for (let $ = 0; $ < 3; $++)
    o[$] += e[S][$] / n, s[$] += t[S][$] / n;
  const r = [[0, 0, 0], [0, 0, 0], [0, 0, 0]];
  for (let S = 0; S < n; S++) for (let $ = 0; $ < 3; $++) for (let E = 0; E < 3; E++) r[$][E] += (e[S][$] - o[$]) * (t[S][E] - s[E]);
  const [[i, a, c], [u, f, l], [h, d, p]] = r, m = pf([
    [i + f + p, l - d, h - c, a - u],
    [l - d, i - f - p, a + u, h + c],
    [h - c, a + u, -i + f - p, l + d],
    [a - u, h + c, l + d, -i - f + p]
  ]), g = Math.hypot(...m), [b, M, x, w] = m.map((S) => S / g), y = [
    [1 - 2 * (x * x + w * w), 2 * (M * x - b * w), 2 * (M * w + b * x)],
    [2 * (M * x + b * w), 1 - 2 * (M * M + w * w), 2 * (x * w - b * M)],
    [2 * (M * w - b * x), 2 * (x * w + b * M), 1 - 2 * (M * M + x * x)]
  ], A = cc(y, o);
  return { rotation: y, translation: [s[0] - A[0], s[1] - A[1], s[2] - A[2]] };
}
var cc = (e, t) => [
  e[0][0] * t[0] + e[0][1] * t[1] + e[0][2] * t[2],
  e[1][0] * t[0] + e[1][1] * t[1] + e[1][2] * t[2],
  e[2][0] * t[0] + e[2][1] * t[1] + e[2][2] * t[2]
], Di = (e, t) => {
  const n = cc(e.rotation, t);
  return [n[0] + e.translation[0], n[1] + e.translation[1], n[2] + e.translation[2]];
};
function gf(e, t) {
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
function bf(e, t, n = 1e-6) {
  if (e.faces !== t.faces || e.edges !== t.edges || e.vertices.length !== t.vertices.length || Math.abs(e.volume - t.volume) > n * Math.max(Math.abs(e.volume), 1)) return null;
  let o = 0;
  for (const l of [...e.vertices, ...t.vertices]) o = Math.max(o, Math.abs(l[0]), Math.abs(l[1]), Math.abs(l[2]));
  o = Math.max(1, o);
  const s = [...e.vertices, e.centroid], r = [...t.vertices, t.centroid];
  if (!gf(s, o)) return null;
  const i = mf(s, r), a = n * o, c = (l, h) => Math.hypot(l[0] - h[0], l[1] - h[1], l[2] - h[2]);
  if (e.vertices.some((l, h) => c(Di(i, l), t.vertices[h]) > a) || c(Di(i, e.centroid), t.centroid) > a) return null;
  const u = i.rotation;
  let f = 0;
  for (const l of e.inertia) for (const h of l) f = Math.max(f, Math.abs(h));
  for (let l = 0; l < 3; l++) for (let h = 0; h < 3; h++) {
    let d = 0;
    for (let p = 0; p < 3; p++) for (let m = 0; m < 3; m++) d += u[l][p] * e.inertia[p][m] * u[h][m];
    if (Math.abs(d - t.inertia[l][h]) > 1e-5 * Math.max(f, 1e-12)) return null;
  }
  return i;
}
var U = (e) => {
  throw new z("invalid-input", e);
};
function be(e, ...t) {
  for (const n of t) (typeof n != "number" || !Number.isFinite(n)) && U(`${e} must be finite numbers (got ${String(n)}).`);
}
function Ce(e, ...t) {
  be(e, ...t);
  for (const n of t) n > 0 || U(`${e} must be positive (got ${n}).`);
}
function hn(e, t) {
  if (!Array.isArray(t) || t.length !== 3) return U(`${e} must be a 3-vector.`);
  be(e, ...t);
  const n = Math.hypot(t[0], t[1], t[2]);
  return n > 1e-12 || U(`${e} must be a non-zero vector.`), [t[0] / n, t[1] / n, t[2] / n];
}
function _t(e, t) {
  return !Array.isArray(t) || t.length !== 3 ? U(`${e} must be a 3D point.`) : (be(e, ...t), t);
}
function yf(e) {
  const t = e.map((o) => [...o]), n = [[1, 0, 0], [0, 1, 0], [0, 0, 1]];
  for (let o = 0; o < 64 && !(Math.abs(t[0][1]) + Math.abs(t[0][2]) + Math.abs(t[1][2]) < 1e-30); o++)
    for (const [r, i] of [[0, 1], [0, 2], [1, 2]]) {
      if (Math.abs(t[r][i]) < 1e-300) continue;
      const a = (t[i][i] - t[r][r]) / (2 * t[r][i]), c = Math.sign(a || 1) / (Math.abs(a) + Math.sqrt(a * a + 1)), u = 1 / Math.sqrt(c * c + 1), f = c * u;
      for (let l = 0; l < 3; l++) {
        const h = t[l][r], d = t[l][i];
        t[l][r] = u * h - f * d, t[l][i] = f * h + u * d;
      }
      for (let l = 0; l < 3; l++) {
        const h = t[r][l], d = t[i][l];
        t[r][l] = u * h - f * d, t[i][l] = f * h + u * d;
      }
      for (let l = 0; l < 3; l++) {
        const h = n[l][r], d = n[l][i];
        n[l][r] = u * h - f * d, n[l][i] = f * h + u * d;
      }
    }
  return { values: [t[0][0], t[1][1], t[2][2]], vectors: [0, 1, 2].map((o) => [n[0][o], n[1][o], n[2][o]]) };
}
function lc(e, t) {
  const n = new Float64Array(e.length);
  for (let o = 0; o < t.length; o += 3) {
    const s = t[o] * 3, r = t[o + 1] * 3, i = t[o + 2] * 3, a = e[r] - e[s], c = e[r + 1] - e[s + 1], u = e[r + 2] - e[s + 2], f = e[i] - e[s], l = e[i + 1] - e[s + 1], h = e[i + 2] - e[s + 2], d = c * h - u * l, p = u * f - a * h, m = a * l - c * f;
    for (const g of [s, r, i])
      n[g] += d, n[g + 1] += p, n[g + 2] += m;
  }
  for (let o = 0; o < n.length; o += 3) {
    const s = Math.hypot(n[o], n[o + 1], n[o + 2]);
    s > 0 && (n[o] /= s, n[o + 1] /= s, n[o + 2] /= s);
  }
  return n;
}
var Vt = (e) => ({ part: e, dispose: () => e.dispose() }), ut = (e, t, n) => ({ sketch: e, outline: t, polygon: n, dispose: () => {
  e.dispose(), t?.dispose();
} }), yo = (e) => ({ shell: e, dispose: () => e.dispose() }), de = (e) => {
  const t = e;
  return t?.part ?? U(t?.shell ? "This is an open sheet, not a solid." : "Not a solid of this kernel.");
}, it = (e) => {
  const t = e;
  return t?.shell ?? U(t?.part ? "This is a solid, not a sheet." : "Not a sheet of this kernel.");
}, Zr = (e) => {
  const t = e;
  return t?.part ?? t?.shell ?? U("Not a solid or sheet of this kernel.");
}, je = (e) => e?.sketch ?? U("Not a profile of this kernel."), ps = (e) => e?.outline, Ri = (e) => e?.polygon, ve = (e) => [e[0], e[1], e[2]];
function X(e, t) {
  try {
    return t();
  } catch (n) {
    if (n instanceof z) throw n;
    const o = n instanceof Error ? n.message : String(n);
    throw new z("kernel-failure", `SMLib ${e} failed: ${o}`, { cause: n });
  }
}
var wf = (e) => Array.isArray(e) && typeof e[0] == "number" || !!e && typeof e == "object" && "faceNormal" in e;
function As(e, t) {
  const n = [...e.faces()];
  return (!Array.isArray(t) || !t.length) && U("Select at least one face."), new Set(t).size !== t.length && U("Each face may be selected once."), t.map((o) => Number.isInteger(o) && n[o] || U(`Face index ${o} is not a face of this body (it has ${n.length}).`));
}
function xf(e) {
  const t = (r, i) => {
    if (!(i instanceof e.Part)) throw new z("kernel-failure", `SMLib ${r} did not produce a solid (got ${i?.constructor?.name ?? typeof i}).`);
    return Vt(i);
  }, n = (r, i) => {
    const { faceNormal: a, outermost: c } = Array.isArray(i) ? { faceNormal: i, outermost: !1 } : i, u = hn("Face normal", a), f = (h) => {
      const d = h.center();
      return d.x * u[0] + d.y * u[1] + d.z * u[2];
    }, l = [...r.faces()].filter((h) => {
      if (!h.isPlanar) return !1;
      const d = h.normalAt();
      return d.x * u[0] + d.y * u[1] + d.z * u[2] > 1 - 1e-9;
    });
    return c && l.length ? l.sort((h, d) => f(d) - f(h))[0] : (l.length !== 1 && U(`Expected exactly one planar face with outward normal [${u.join(", ")}], found ${l.length}.`), l[0]);
  };
  return { sm: e, solid: t, face: n, faces: (r, i) => {
    if (i && typeof i == "object" && "faceIndices" in i) return As(r, i.faceIndices);
    const a = wf(i) ? [i] : i;
    return Array.isArray(a) || U("Select faces by a normal, a { faceNormal } selector, a list of those, or { faceIndices }."), a.map((c) => n(r, c));
  }, sheet: (r, i) => {
    if (!(i instanceof e.Shell)) throw new z("kernel-failure", `SMLib ${r} did not produce a sheet (got ${i?.constructor?.name ?? typeof i}).`);
    return yo(i);
  } };
}
var ko = 1e-7, zi = 0.1, nt = (e, t) => [e[0] - t[0], e[1] - t[1], e[2] - t[2]], bt = (e, t) => [e[0] + t[0], e[1] + t[1], e[2] + t[2]], at = (e, t) => [e[0] * t, e[1] * t, e[2] * t], Je = (e, t) => e[0] * t[0] + e[1] * t[1] + e[2] * t[2], uc = (e, t) => [e[1] * t[2] - e[2] * t[1], e[2] * t[0] - e[0] * t[2], e[0] * t[1] - e[1] * t[0]], ms = (e) => Math.sqrt(Je(e, e)), Lt = (e, t) => ms(nt(e, t)), qr = (e) => at(e, 1 / ms(e));
function Mf(e, t, n, o) {
  const s = nt(e, t), r = Math.cos(o), i = Math.sin(o);
  return bt(t, bt(bt(at(s, r), at(uc(n, s), i)), at(n, Je(n, s) * (1 - r))));
}
function fc(e) {
  let t = 0, n = [0, 0, 0], o = [0, 0, 0];
  for (let s = 0; s < e.length; s++) {
    const r = e[s], i = e[(s + 1) % e.length], a = Lt(r, i);
    t += a, n = bt(n, at(bt(r, i), a / 2)), o = bt(o, [(r[1] - i[1]) * (r[2] + i[2]), (r[2] - i[2]) * (r[0] + i[0]), (r[0] - i[0]) * (r[1] + i[1])]);
  }
  return { pos: at(n, 1 / t), axis: qr(o) };
}
function Li(e, t, n) {
  let o = bt(e, nt(n.pos, t.pos)), s = t.axis, r = n.axis;
  const i = Math.acos(Math.max(-1, Math.min(1, Je(s, r))));
  if (i <= 1e-4 || i >= Math.PI - 1e-4) return o;
  const a = nt(n.pos, t.pos);
  Je(a, s) < -1e-7 && (s = at(s, -1)), Je(a, r) < 1e-7 && (r = at(r, -1));
  const c = uc(s, r), u = bt(at(r, Je(a, s)), at(s, -Je(a, r))), f = Je(u, s), l = Je(u, r), h = f * l > 0 && Math.abs(f) > 1e-4 && Math.abs(l) > 1e-4 ? -1 : 1, d = Math.acos(Math.max(-1, Math.min(1, Je(s, r) / (ms(s) * ms(r)))));
  return o = Mf(o, n.pos, qr(c), d * h), o;
}
function vf(e, t, n, o) {
  const s = nt(t, e), r = nt(o, n), i = nt(e, n), a = Je(s, s), c = Je(s, r), u = Je(r, r), f = Je(s, i), l = Je(r, i), h = a * u - c * c;
  if (!(h <= 1e-24 * a * u))
    return { s: (c * l - u * f) / h, t: (a * l - c * f) / h };
}
function Bi(e, t, n) {
  const o = nt(n, t);
  return Je(nt(e, t), o) / Je(o, o);
}
function $f(e, t, n) {
  const o = [1 / 0, 1 / 0, 1 / 0], s = [-1 / 0, -1 / 0, -1 / 0];
  for (const { p: l } of e) for (let h = 0; h < 3; h++)
    o[h] = Math.min(o[h], l[h]), s[h] = Math.max(s[h], l[h]);
  const r = Math.hypot(s[0] - o[0], s[1] - o[1], s[2] - o[2]), i = bt(t, at(qr(nt(n, t)), r)), a = [], c = (l) => l > 0 && l < 1;
  for (const l of e) for (const h of [t, i]) a.push({ vertex: l, p: l.p, d: Lt(h, l.p) });
  for (let l = 0; l < e.length; l++) {
    const h = e[l].p, d = e[(l + 1) % e.length].p;
    for (const p of [t, i]) {
      const m = Bi(p, h, d);
      if (c(m)) {
        const g = bt(h, at(nt(d, h), m));
        a.push({ edge: l, t: m, p: g, d: Lt(p, g) });
      }
    }
  }
  for (const l of e) {
    const h = Bi(l.p, t, i);
    c(h) && a.push({ vertex: l, p: l.p, d: Lt(l.p, bt(t, at(nt(i, t), h))) });
  }
  for (let l = 0; l < e.length; l++) {
    const h = e[l].p, d = e[(l + 1) % e.length].p, p = vf(t, i, h, d);
    if (!p || !c(p.s) || !c(p.t)) continue;
    const m = bt(h, at(nt(d, h), p.t));
    a.push({ edge: l, t: p.t, p: m, d: Lt(m, bt(t, at(nt(i, t), p.s))) });
  }
  if (!a.length) return;
  const u = Math.min(...a.map((l) => l.d));
  let f;
  for (const l of a) l.d <= u + ko && (!f || Lt(n, l.p) < Lt(n, f.p)) && (f = l);
  return f;
}
function Ui(e, t, n, o, s) {
  const r = $f(e, t, n);
  if (!r) return;
  if (r.vertex) return r.vertex;
  const i = r.edge, a = e[i], c = e[(i + 1) % e.length], u = r.t;
  let f;
  if (u < zi ? f = a : 1 - u < zi && (f = c), f && !o(f)) return f;
  const l = Lt(a.p, c.p);
  if (u * l < ko || (1 - u) * l < ko) return f;
  const h = { id: s(), p: r.p };
  return e.splice(i + 1, 0, h), h;
}
function Ef(e, t = "authored") {
  const n = e.length;
  if (n < 2) return e.map((g) => [...g]);
  if (e.every((g) => g.length === e[0].length)) return t === "closest" ? Sf(e) : e.map((g) => [...g]);
  let o = 0;
  const s = () => o++, r = e.map((g) => g.map((b) => ({ id: s(), p: b }))), i = e.map(fc), a = e.reduce((g, b) => g + b.length, 0), c = /* @__PURE__ */ new Map(), u = /* @__PURE__ */ new Set();
  for (let g = n - 1; g > 0; g--) {
    const b = [...r[g]];
    if (b.length > a) return;
    for (const M of b) {
      const x = Li(M.p, i[g], i[g - 1]);
      if (Lt(x, i[g - 1].pos) <= ko) continue;
      const w = Ui(r[g - 1], i[g - 1].pos, x, (y) => u.has(y.id), s);
      if (!w) return;
      c.set(M.id, w.id), u.add(w.id);
    }
  }
  const f = /* @__PURE__ */ new Map();
  for (const [g, b] of c) f.has(b) || f.set(b, g);
  const l = /* @__PURE__ */ new Map(), h = /* @__PURE__ */ new Map();
  for (const g of r[0]) {
    const b = [g.id];
    h.set(g.id, g.id);
    let M = g.id;
    for (; b.length < n && f.has(M) && (M = f.get(M), M !== g.id); )
      b.push(M), h.set(M, g.id);
    l.set(g.id, b);
  }
  const d = r[0].length;
  for (let g = 0; g < n - 1; g++) {
    const b = [...r[g]];
    if (b.length > a || b.length > d) return;
    for (const M of b) {
      const x = h.get(M.id);
      if (x === void 0) return;
      const w = l.get(x), y = new Set(r[g + 1].map(($) => $.id));
      if (w.some(($) => y.has($))) continue;
      const A = Li(M.p, i[g], i[g + 1]);
      if (Lt(A, i[g + 1].pos) <= ko) continue;
      const S = Ui(r[g + 1], i[g + 1].pos, A, ($) => h.has($.id), s);
      if (!S) return;
      w.push(S.id), h.set(S.id, x);
    }
  }
  const p = r[0], m = [p.map((g) => g.p)];
  for (let g = 1; g < n; g++) {
    const b = r[g];
    if (b.length !== p.length) return;
    const M = l.get(p[0].id)?.[g], x = l.get(p[1].id)?.[g], w = b.findIndex(($) => $.id === M), y = b.findIndex(($) => $.id === x);
    if (w < 0 || y < 0) return;
    const A = b.length, S = (w + 1) % A === y ? 1 : (y + 1) % A === w ? -1 : 0;
    if (!S) return;
    m.push(Array.from({ length: A }, ($, E) => b[((w + S * E) % A + A) % A].p));
  }
  return m;
}
function Sf(e) {
  return dc(e).map((t, n) => hc(e[n], t));
}
var hc = (e, { start: t, forward: n }) => Array.from({ length: e.length }, (o, s) => e[n ? (t + s) % e.length : ((t - s) % e.length + e.length) % e.length]);
function dc(e, t = e.map(fc)) {
  const n = t[0], o = [{ start: 0, forward: !0 }];
  let s = e[0], r = n.pos;
  for (let i = 1; i < e.length; i++) {
    const a = e[i], c = a.length;
    let u = t[i].pos;
    const f = nt(u, r);
    u = nt(u, at(n.axis, Je(f, n.axis)));
    const l = nt(r, u);
    let h = 1 / 0, d = 0, p = !0;
    const m = (b) => {
      let M = 0;
      for (let x = 0; x < c; x++) M += Lt(s[x], bt(a[b(x)], l));
      return M;
    };
    for (let b = 0; b < c; b++) {
      const M = m((w) => (b + w) % c);
      M < h && (h = M, d = b, p = !0);
      const x = m((w) => ((b - w) % c + c) % c);
      x < h && (h = x, d = b, p = !1);
    }
    const g = { start: d, forward: p };
    o.push(g), s = hc(a, g), r = u;
  }
  return o;
}
var Jr = [[1, 0, 0], [0, 1, 0], [0, 0, 1]], ar = (e, t) => e[0] * t[0] + e[1] * t[1] + e[2] * t[2], Zt = (e) => [e.x, e.y, e.z], No = (e) => {
  const t = Math.hypot(e[0], e[1], e[2]);
  return t > 1e-15 ? [e[0] / t, e[1] / t, e[2] / t] : null;
}, rn = (e, ...t) => {
  const n = [e[0], e[1], e[2]];
  for (const [o, s] of t)
    n[0] += o * s[0], n[1] += o * s[1], n[2] += o * s[2];
  return n;
};
function pc(e) {
  const t = e.bbox(), n = Math.max(1, t.diagonal), o = 1e-7 * n, s = { min: [1 / 0, 1 / 0, 1 / 0], max: [-1 / 0, -1 / 0, -1 / 0], tol: o };
  for (const r of e.vertices()) Ht(s, [r.x, r.y, r.z]);
  for (const r of e.edges({ seams: !0 })) Tf(r, s);
  for (const r of e.faces()) Nf(r, s);
  return Number.isFinite(s.min[0]) ? { min: s.min, max: s.max } : { min: [t.min.x, t.min.y, t.min.z], max: [t.max.x, t.max.y, t.max.z] };
}
function Ht(e, t) {
  for (let n = 0; n < 3; n++)
    t[n] < e.min[n] && (e.min[n] = t[n]), t[n] > e.max[n] && (e.max[n] = t[n]);
}
var zo = (e, t) => t.some((n, o) => n < e.min[o] - e.tol || n > e.max[o] + e.tol), mc = (e, t) => t.some((n) => zo(e, [n.x, n.y, n.z]));
function Tf(e, t) {
  Ht(t, Zt(e.start)), Ht(t, Zt(e.end));
  const n = e.geomType;
  if (n === "line" || n === "circle" && Af(e, t)) return;
  let o = null;
  try {
    if (o = e.nurbs(), !mc(t, o.points)) return;
  } catch {
  }
  Gi(n === "bspline" && o ? kf(o) : { t0: 0, t1: 1, spans: 1, at: (s) => Zt(e.pointAt(s)) }, t);
}
function Af(e, t) {
  const n = Zt(e.arcCenter), o = No(Zt(e.normal)), s = e.radius;
  if (!o) return !1;
  for (const r of Jr) {
    const i = No(rn(r, [-ar(r, o), o]));
    if (i)
      for (const a of [1, -1]) {
        const c = rn(n, [a * s, i]);
        zo(t, c) && (e.isClosed || e.distanceTo(c) <= t.tol) && Ht(t, c);
      }
  }
  return !0;
}
function Gi(e, t) {
  const n = Math.min(1024, Math.max(64, 8 * e.spans)), o = (e.t1 - e.t0) / n, s = [], r = (i) => i === n ? e.t1 : e.t0 + i * o;
  for (let i = 0; i <= n; i++) {
    const a = e.at(r(i));
    s.push(a), Ht(t, a);
  }
  for (let i = 0; i < 3; i++) for (const a of [1, -1]) {
    let c = 0;
    for (let f = 1; f <= n; f++) a * s[f][i] > a * s[c][i] && (c = f);
    If((f) => {
      const l = e.at(f);
      return Ht(t, l), a * l[i];
    }, r(Math.max(0, c - 1)), r(Math.min(n, c + 1)));
  }
}
function If(e, t, n) {
  const o = (Math.sqrt(5) - 1) / 2, s = 1e-12 * Math.max(1, Math.abs(t), Math.abs(n));
  let r = n - o * (n - t), i = t + o * (n - t), a = e(r), c = e(i);
  for (let u = 0; u < 60 && n - t > s; u++)
    a < c ? (t = r, r = i, a = c, i = t + o * (n - t), c = e(i)) : (n = i, i = r, c = a, r = n - o * (n - t), a = e(r));
}
function kf(e) {
  const t = e.degree, n = e.knots, o = e.points.length - 1, s = e.weights, r = e.points.map((l, h) => {
    const d = s ? s[h] : 1;
    return [l.x * d, l.y * d, l.z * d, d];
  }), i = n[t], a = n[o + 1];
  let c = 0;
  for (let l = t; l <= o; l++) n[l + 1] > n[l] && c++;
  const u = Array.from({ length: t + 1 }, () => [0, 0, 0, 0]), f = (l) => {
    l = Math.min(a, Math.max(i, l));
    let h = t;
    for (; h < o && n[h + 1] <= l; ) h++;
    for (let p = 0; p <= t; p++) for (let m = 0; m < 4; m++) u[p][m] = r[p + h - t][m];
    for (let p = 1; p <= t; p++) for (let m = t; m >= p; m--) {
      const g = n[m + h - t], b = n[m + 1 + h - p] - g, M = b > 0 ? (l - g) / b : 0;
      for (let x = 0; x < 4; x++) u[m][x] = (1 - M) * u[m - 1][x] + M * u[m][x];
    }
    const d = u[t];
    return [d[0] / d[3], d[1] / d[3], d[2] / d[3]];
  };
  return { t0: i, t1: a, spans: Math.max(1, c), at: f };
}
function Nf(e, t) {
  const n = e.geomType;
  if (n === "plane" || n === "cylinder" || n === "cone" || n === "extrusion") return;
  const o = (s) => zo(t, s) && e.distanceTo(s) <= t.tol;
  if (n === "sphere") return Pf(e, t, o);
  if (!(n === "torus" && _f(e, t, o)) && !e.isPlanar) {
    try {
      const s = e.nurbs();
      if (s.degrees[0] === 1 || s.degrees[1] === 1 || !mc(t, s.points.flat())) return;
    } catch {
    }
    Of(e, t);
  }
}
function Pf(e, t, n) {
  const o = Zt(e.axis.origin), s = e.radius;
  for (const r of Jr) for (const i of [1, -1]) {
    const a = rn(o, [i * s, r]);
    n(a) && Ht(t, a);
  }
}
function _f(e, t, n) {
  const o = e.axis, s = Zt(o.origin), r = No(Zt(o.direction)), i = e.majorRadius, a = e.radius;
  if (!r) return !1;
  for (const c of Jr) {
    const u = No(rn(c, [-ar(c, r), r]));
    if (u && Math.abs(ar(c, r)) < 1 - 1e-12)
      for (const f of [1, -1]) for (const l of [1, -1]) {
        const h = rn(s, [f * i, u], [l * a, c]);
        n(h) && Ht(t, h);
      }
    else Cf(s, r, i, a, t, n);
  }
  return !0;
}
function Cf(e, t, n, o, s, r) {
  const i = No(Math.abs(t[0]) < 0.9 ? rn([1, 0, 0], [-t[0], t]) : rn([0, 1, 0], [-t[1], t])), a = [t[1] * i[2] - t[2] * i[1], t[2] * i[0] - t[0] * i[2], t[0] * i[1] - t[1] * i[0]];
  for (const c of [1, -1])
    if (zo(s, rn(e, [c * o, t])))
      for (let u = 0; u < 72; u++) {
        const f = 2 * Math.PI * u / 72, l = rn(e, [n * Math.cos(f), i], [n * Math.sin(f), a], [c * o, t]);
        if (r(l)) {
          Ht(s, l);
          break;
        }
      }
}
function Of(e, t) {
  const o = [];
  for (let s = 0; s <= 24; s++) for (let r = 0; r <= 24; r++) o.push({ u: s / 24, v: r / 24, p: Zt(e.positionAt(s / 24, r / 24)) });
  for (let s = 0; s < 3; s++) for (const r of [1, -1]) {
    const a = o.filter((u) => zo(t, u.p)).sort((u, f) => r * f.p[s] - r * u.p[s]).find((u) => e.distanceTo(u.p) <= t.tol);
    if (!a) continue;
    Ht(t, a.p);
    const c = Ff(e, a, s, r, 1 / 24);
    e.distanceTo(c) <= t.tol && Ht(t, c);
  }
}
function Ff(e, t, n, o, s) {
  let { u: r, v: i } = t, a = o * t.p[n], c = t.p;
  for (let u = s; u > 1e-9; u /= 2)
    for (let f = !0, l = 0; f && l < 64; l++) {
      f = !1;
      for (const [h, d] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) {
        const p = Math.min(1, Math.max(0, r + h * u)), m = Math.min(1, Math.max(0, i + d * u)), g = Zt(e.positionAt(p, m));
        o * g[n] > a && (r = p, i = m, a = o * g[n], c = g, f = !0);
      }
    }
  return c;
}
var ji = 1024, bn = (e, t) => [e[0] - t[0], e[1] - t[1], e[2] - t[2]], wt = (e, t) => e[0] * t[0] + e[1] * t[1] + e[2] * t[2], gs = (e, t) => [e[1] * t[2] - e[2] * t[1], e[2] * t[0] - e[0] * t[2], e[0] * t[1] - e[1] * t[0]];
function gc(e) {
  const n = 1e-9 * Math.max(1, ...e.flatMap((r) => r.map(Math.abs))), o = Df(e, n);
  if (o.length > ji) throw new z("unsupported", `Hull of ${o.length} distinct vertices exceeds the exact hull budget (${ji}).`);
  if (o.length < 4) throw new z("invalid-input", "A hull needs at least four non-coplanar points.");
  const s = Rf(o, n);
  return zf(o, s, Math.min(n, 1e-9));
}
function Df(e, t) {
  const n = Math.max(t * 4, 1e-300), o = /* @__PURE__ */ new Map(), s = [];
  for (const r of e) {
    const i = r.map((u) => Math.floor(u / n));
    let a = !1;
    for (let u = -1; u <= 1 && !a; u++) for (let f = -1; f <= 1 && !a; f++) for (let l = -1; l <= 1 && !a; l++)
      for (const h of o.get(`${i[0] + u},${i[1] + f},${i[2] + l}`) ?? []) if (Math.hypot(...bn(r, h)) <= t) {
        a = !0;
        break;
      }
    if (a) continue;
    const c = i.join(",");
    (o.get(c) ?? o.set(c, []).get(c)).push(r), s.push(r);
  }
  return s;
}
function Vi(e, t, n, o) {
  const s = gs(bn(e[n], e[t]), bn(e[o], e[t])), r = Math.hypot(...s), i = r > 0 ? [s[0] / r, s[1] / r, s[2] / r] : [0, 0, 0], a = [(e[t][0] + e[n][0] + e[o][0]) / 3, (e[t][1] + e[n][1] + e[o][1]) / 3, (e[t][2] + e[n][2] + e[o][2]) / 3];
  return { v: [t, n, o], n: i, d: wt(i, a), area: r / 2, alive: !0 };
}
function Rf(e, t) {
  const n = e.length;
  let o = 0;
  for (let b = 1; b < n; b++) e[b][0] < e[o][0] && (o = b);
  let s = -1, r = -1;
  for (let b = 0; b < n; b++) {
    const M = Math.hypot(...bn(e[b], e[o]));
    M > r && (r = M, s = b);
  }
  let i = -1;
  r = -1;
  const a = bn(e[s], e[o]);
  for (let b = 0; b < n; b++) {
    const M = Math.hypot(...gs(a, bn(e[b], e[o])));
    M > r && (r = M, i = b);
  }
  if (!(r > t * Math.hypot(...a))) throw new z("invalid-input", "The hull is flat (all points collinear).");
  const c = Vi(e, o, s, i);
  let u = -1;
  r = -1;
  for (let b = 0; b < n; b++) {
    const M = Math.abs(wt(c.n, e[b]) - c.d);
    M > r && (r = M, u = b);
  }
  if (!(r > t)) throw new z("invalid-input", "The hull is flat (all points coplanar).");
  const f = [], l = /* @__PURE__ */ new Map(), h = (b, M, x) => {
    const w = Vi(e, b, M, x), y = f.length;
    return f.push(w), l.set(b * n + M, y), l.set(M * n + x, y), l.set(x * n + b, y), y;
  }, d = (b) => {
    const M = f[b];
    M.alive = !1;
    const [x, w, y] = M.v;
    for (const A of [x * n + w, w * n + y, y * n + x]) l.get(A) === b && l.delete(A);
  };
  wt(c.n, e[u]) - c.d > 0 ? (h(o, i, s), h(o, s, u), h(s, i, u), h(i, o, u)) : (h(o, s, i), h(o, u, s), h(s, u, i), h(i, u, o));
  const p = /* @__PURE__ */ new Set([o, s, i, u]), m = e.reduce((b, M) => [b[0] + M[0] / n, b[1] + M[1] / n, b[2] + M[2] / n], [0, 0, 0]), g = [...e.keys()].filter((b) => !p.has(b)).sort((b, M) => Math.hypot(...bn(e[M], m)) - Math.hypot(...bn(e[b], m)));
  for (const b of g) {
    const M = e[b];
    let x = -1, w = t;
    for (let $ = 0; $ < f.length; $++) {
      const E = f[$];
      if (!E.alive) continue;
      const T = wt(E.n, M) - E.d;
      T > w && (w = T, x = $);
    }
    if (x < 0) continue;
    const y = /* @__PURE__ */ new Set([x]), A = [x];
    for (; A.length; ) {
      const $ = A.pop(), [E, T, N] = f[$].v;
      for (const [C, R] of [[E, T], [T, N], [N, E]]) {
        const O = l.get(R * n + C);
        O === void 0 || y.has(O) || wt(f[O].n, M) - f[O].d > t && (y.add(O), A.push(O));
      }
    }
    const S = [];
    for (const $ of y) {
      const [E, T, N] = f[$].v;
      for (const [C, R] of [[E, T], [T, N], [N, E]]) {
        const O = l.get(R * n + C);
        (O === void 0 || !y.has(O)) && S.push([C, R]);
      }
    }
    for (const $ of y) d($);
    for (const [$, E] of S) h($, E, b);
  }
  return f.filter((b) => b.alive);
}
function zf(e, t, n) {
  const o = e.length, s = /* @__PURE__ */ new Map();
  t.forEach((h, d) => {
    const [p, m, g] = h.v;
    s.set(p * o + m, d), s.set(m * o + g, d), s.set(g * o + p, d);
  });
  const r = new Array(t.length).fill(-1), i = [], a = [...t.keys()].sort((h, d) => t[d].area - t[h].area);
  for (const h of a) {
    if (r[h] >= 0) continue;
    const { n: d, d: p } = t[h], m = i.length, g = [h];
    r[h] = m;
    for (let M = 0; M < g.length; M++) {
      const [x, w, y] = t[g[M]].v;
      for (const [A, S] of [[x, w], [w, y], [y, x]]) {
        const $ = s.get(S * o + A);
        if ($ === void 0 || r[$] >= 0) continue;
        const E = t[$];
        wt(E.n, d) < 1 - 1e-6 || E.v.some((T) => Math.abs(wt(d, e[T]) - p) > n) || (r[$] = m, g.push($));
      }
    }
    const b = g.length > 1 ? Lf(g.map((M) => t[M].v), o) : t[h].v.slice();
    if (b) i.push(b);
    else {
      r[h] = m, i.push(t[h].v.slice());
      for (const M of g.slice(1))
        r[M] = i.length, i.push(t[M].v.slice());
    }
  }
  const c = /* @__PURE__ */ new Map();
  for (const h of i) for (const d of h) c.set(d, (c.get(d) ?? 0) + 1);
  const u = i.map((h) => {
    const d = h.filter((p) => (c.get(p) ?? 0) > 2);
    return d.length >= 3 ? d : h;
  }), f = [...new Set(u.flat())].sort((h, d) => h - d), l = new Map(f.map((h, d) => [h, d]));
  return { points: f.map((h) => e[h]), faces: u.map((h) => h.map((d) => l.get(d))) };
}
function Lf(e, t) {
  const n = /* @__PURE__ */ new Set();
  for (const [i, a, c] of e) for (const [u, f] of [[i, a], [a, c], [c, i]]) n.add(u * t + f);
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
function Bf(e, t, n = 1e-9) {
  const o = [];
  for (const s of t) {
    const r = Uf(e, s);
    if (s.length === 3 || !r) {
      o.push([...s]);
      continue;
    }
    const i = s.reduce((a, c) => a + wt(r, e[c]), 0) / s.length;
    if (s.every((a) => Math.abs(wt(r, e[a]) - i) <= n)) {
      o.push([...s]);
      continue;
    }
    o.push(...Gf(e, s, r));
  }
  return o;
}
function Uf(e, t) {
  const n = [0, 0, 0];
  for (let s = 0; s < t.length; s++) {
    const r = e[t[s]], i = e[t[(s + 1) % t.length]];
    n[0] += (r[1] - i[1]) * (r[2] + i[2]), n[1] += (r[2] - i[2]) * (r[0] + i[0]), n[2] += (r[0] - i[0]) * (r[1] + i[1]);
  }
  const o = Math.hypot(...n);
  return o > 0 ? [n[0] / o, n[1] / o, n[2] / o] : null;
}
function Gf(e, t, n) {
  const o = Math.abs(n[0]) < 0.9 ? [1, 0, 0] : [0, 1, 0], s = gs(n, o), r = Math.hypot(...s), i = [s[0] / r, s[1] / r, s[2] / r], a = gs(n, i), c = new Map(t.map((p) => [p, [wt(e[p], i), wt(e[p], a)]])), u = (p, m, g) => {
    const [b, M] = c.get(p), [x, w] = c.get(m), [y, A] = c.get(g);
    return (x - b) * (A - M) - (w - M) * (y - b);
  }, f = (p, m, g, b) => u(m, g, p) >= 0 && u(g, b, p) >= 0 && u(b, m, p) >= 0, l = [...t], h = [];
  let d = 0;
  for (; l.length > 3 && d++ < 10 * t.length * t.length; ) {
    let p = !1;
    for (let m = 0; m < l.length; m++) {
      const g = l[(m + l.length - 1) % l.length], b = l[m], M = l[(m + 1) % l.length];
      if (!(u(g, b, M) <= 0) && !l.some((x) => x !== g && x !== b && x !== M && f(x, g, b, M))) {
        h.push([g, b, M]), l.splice(m, 1), p = !0;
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
function jf(e, t) {
  const n = Math.max(1, ...e.flatMap((s) => s.map(Math.abs))), o = 1e-9 * n;
  for (const s of t) {
    const r = [0, 0, 0];
    for (let u = 0; u < s.length; u++) {
      const f = e[s[u]], l = e[s[(u + 1) % s.length]];
      r[0] += (f[1] - l[1]) * (f[2] + l[2]), r[1] += (f[2] - l[2]) * (f[0] + l[0]), r[2] += (f[0] - l[0]) * (f[1] + l[1]);
    }
    const i = Math.hypot(...r);
    if (!(i > 0)) return !1;
    const a = [r[0] / i, r[1] / i, r[2] / i], c = wt(a, e[s[0]]);
    if (s.some((u) => Math.abs(wt(a, e[u]) - c) > o) || e.some((u) => wt(a, u) - c > o)) return !1;
  }
  return !0;
}
var tn = (e) => [e.x, e.y, e.z], Xi = (e) => e._identity(), Hi = 48;
function Vf(e) {
  const t = e.degree, n = e.knots, o = e.points.length - 1, s = e.weights, r = e.points.map((u, f) => {
    const l = s ? s[f] : 1;
    return [u.x * l, u.y * l, u.z * l, l];
  }), i = n[t], a = n[o + 1], c = Array.from({ length: t + 1 }, () => [0, 0, 0, 0]);
  return (u) => {
    const f = Math.min(a, Math.max(i, i + u * (a - i)));
    let l = t;
    for (; l < o && n[l + 1] <= f; ) l++;
    for (let d = 0; d <= t; d++) for (let p = 0; p < 4; p++) c[d][p] = r[d + l - t][p];
    for (let d = 1; d <= t; d++) for (let p = t; p >= d; p--) {
      const m = n[p + l - t], g = n[p + 1 + l - d] - m, b = g > 0 ? (f - m) / g : 0;
      for (let M = 0; M < 4; M++) c[p][M] = (1 - b) * c[p - 1][M] + b * c[p][M];
    }
    const h = c[t];
    return [h[0] / h[3], h[1] / h[3], h[2] / h[3]];
  };
}
function Xf(e, t) {
  const n = tn(e.start), o = tn(e.end);
  if (t === "line") return [n, o];
  let s = (a) => tn(e.pointAt(a)), r = 16;
  if (t === "circle") {
    const a = e.length / (2 * Math.PI * Math.max(e.radius, 1e-12));
    r = Math.max(4, Math.min(Hi, Math.ceil(48 * a)));
  } else if (t === "bspline")
    try {
      const a = e.nurbs(), c = Vf(a), u = c(0), f = (l, h) => Math.hypot(l[0] - h[0], l[1] - h[1], l[2] - h[2]);
      s = f(u, n) <= f(u, o) ? c : (l) => c(1 - l), r = Math.max(8, Math.min(Hi, 4 * (a.points.length - a.degree)));
    } catch {
    }
  const i = [n];
  for (let a = 1; a < r; a++) i.push(s(a / r));
  return i.push(o), i;
}
function bc(e) {
  const t = [...e.faces()], n = /* @__PURE__ */ new Map(), o = t.map((r, i) => {
    n.set(Xi(r), i);
    const a = r.geomType, c = r.interiorPoint(), u = { index: i, name: r.name, surface: a, area: r.area, point: tn(c), normal: tn(r.normalAt(c)) };
    if (a === "cylinder" || a === "cone" || a === "sphere" || a === "torus") {
      const f = r.axis;
      return { ...u, radius: r.radius, axis: { origin: tn(f.origin), direction: tn(f.direction) } };
    }
    return u;
  }), s = [...e.edges()].map((r, i) => {
    const a = r.geomType, c = Xf(r, a), u = [...r.faces()].map((l) => n.get(Xi(l))).filter((l) => l !== void 0), f = { index: i, curve: a, faces: u, length: r.length, closed: r.isClosed, points: c };
    return a === "circle" ? { ...f, radius: r.radius, center: tn(r.arcCenter), axis: tn(r.normal) } : f;
  });
  return { faces: o, edges: s };
}
function Hf(e, t) {
  const n = [...e.faces()];
  if (t.length !== n.length) throw new RangeError(`nameFaces: ${t.length} names for ${n.length} faces.`);
  const o = t.flatMap((r, i) => r === null ? [] : [i]);
  return o.length ? e._withFaceAttrs("named", o.map((r) => n[r]), null, o.map((r) => t[r])) : e;
}
function Qr(e, t) {
  const n = [...e.edges()];
  if (!t.length) throw new RangeError("Select at least one edge.");
  if (new Set(t).size !== t.length) throw new RangeError("Each edge may be selected once.");
  return t.map((o) => {
    if (!Number.isInteger(o) || o < 0 || o >= n.length) throw new RangeError(`Edge index ${o} is not an edge of this solid (it has ${n.length}).`);
    return n[o];
  });
}
var Ki = 1e-6;
function yc(e, t, n, o) {
  const [s, r] = o;
  return s || r ? e.Spline([t, ...n], { tangents: [s ?? null, r ?? null] }) : e.Spline(t, ...n);
}
function cr(e, t, n, o) {
  (!Number.isInteger(o) || o < 1 || o > 32) && U(`${e}: the degree must be a whole number from 1 to 32.`), (!Array.isArray(t) || t.length !== n + o + 1) && U(`${e}: ${n} control points of degree ${o} need ${n + o + 1} knots.`), be(`${e} knots`, ...t), t.some((s, r) => r > 0 && s < t[r - 1]) && U(`${e}: the knots must not decrease.`);
}
function wc(e, t, n) {
  const o = n.points.map((c) => _t("NURBS point", c));
  cr("A NURBS curve", n.knots, o.length, n.degree), n.weights && (n.weights.length !== o.length && U("A NURBS curve needs one weight per control point."), Ce("NURBS weights", ...n.weights));
  const s = e.Edge.fromNurbs({ degree: n.degree, knots: [...n.knots], points: o.map(ve), weights: n.weights ? [...n.weights] : null }), r = s.pointAt(0), i = s.pointAt(1), a = o.at(-1);
  return Math.hypot(r.x - t[0], r.y - t[1], r.z - t[2]) > Ki && U("A NURBS curve must start where the path before it ends."), Math.hypot(i.x - a[0], i.y - a[1], i.z - a[2]) > Ki && U("A NURBS curve must end at its last control point (repeat the end knots degree + 1 times)."), s;
}
function Kf(e, t, n) {
  if (n.kind === "line") {
    const o = ve(_t("Curve point", n.to));
    return { edge: e.Line(t, o), to: o };
  }
  if (n.kind === "arc") {
    const o = ve(_t("Curve point", n.to));
    return { edge: e.ThreePointArc(t, ve(_t("Arc point", n.via)), o), to: o };
  }
  if (n.kind === "spline") {
    (!Array.isArray(n.through) || !n.through.length) && U("A spline needs at least one point.");
    const o = n.through.map((r) => ve(_t("Spline point", r))), s = [n.startTangent, n.endTangent].map((r) => r && hn("Spline tangent", r));
    return { edge: yc(e, t, o, s), to: o.at(-1) };
  }
  return n.kind === "nurbs" ? (n.curve?.points?.length || U("A NURBS curve needs control points."), { edge: wc(e, t, n.curve), to: ve(n.curve.points.at(-1)) }) : U(`Unknown curve segment kind '${n.kind}'.`);
}
function Wf(e, t) {
  (!Array.isArray(t.segments) || !t.segments.length) && U("A curve needs at least one segment.");
  let n = ve(_t("Curve start", t.start));
  return t.segments.map((o) => {
    const { edge: s, to: r } = Kf(e, n, o);
    return n = r, s;
  });
}
var Yf = (e) => !!e && typeof e == "object" && "edgeIndices" in e;
function xc(e, t) {
  if ((!t || typeof t != "object") && U("A curve is { start, segments } or { body, edgeIndices }."), !Yf(t)) return Wf(e, t);
  try {
    return Qr(Zr(t.body), t.edgeIndices);
  } catch (n) {
    if (n instanceof RangeError) return U(n.message);
    throw n;
  }
}
function lr(e, t) {
  const n = xc(e, t);
  return n.length === 1 ? n[0] : new e.Wire(n);
}
function Zf(e) {
  if (e === void 0) return null;
  if (!Array.isArray(e) || e.length < 2) return U("The sweep scale must be [start, end] or [fraction, scale] pairs.");
  if (!Array.isArray(e[0]))
    return e.length !== 2 && U("The sweep scale must be [start, end] or [fraction, scale] pairs."), Ce("Sweep scale", ...e), [...e];
  const t = e;
  for (const [n, o] of t)
    be("Sweep scale fraction", n), (n < 0 || n > 1) && U("Sweep scale fractions run from 0 to 1."), Ce("Sweep scale", o);
  return t.some(([n], o) => o > 0 && n <= t[o - 1][0]) && U("Sweep scale fractions must increase."), t.map(([n, o]) => [n, o]);
}
function qf(e) {
  const { up: t, twist: n, anchor: o, orient: s, corners: r } = e, i = {};
  t === "fixed" ? i.translational = !0 : t === "frenet" ? i.up = "frenet" : t !== void 0 && (i.up = hn("Sweep up direction", t)), n !== void 0 && (be("Sweep twist", n), i.twist = n);
  const a = Zf(e.scale);
  return a && (i.scale = a), o === "origin" ? i.anchor = [0, 0, 0] : o === "centre" ? i.anchor = "center" : o !== void 0 && ((!Array.isArray(o) || o.length !== 2) && U("The sweep anchor must be 'centre', 'origin' or a 2D point."), be("Sweep anchor", ...o), i.anchor = [o[0], o[1], 0]), s !== void 0 && (i.orient = s), r !== void 0 && r !== "mitre" && r !== "pieces" && U("Sweep corners must be 'mitre' or 'pieces'."), r !== void 0 && (i.sharpCorners = r === "mitre"), i;
}
var Wi = (e) => Array.isArray(e);
function Jf({ sm: e, solid: t }, n, o, s) {
  if (Wi(o)) {
    o.length < 2 && U("A sweep rail needs at least two points.");
    for (const i of o) be("Sweep rail points", ...i);
  } else (!o || typeof o != "object") && U("A sweep rail is a list of points or { start, segments }.");
  const r = qf(s);
  return X("sweep", () => e.scope(() => {
    const i = Wi(o) ? o.length === 2 ? e.Line(ve(o[0]), ve(o[1])) : e.Polyline(o.map(ve)) : lr(e, o);
    return t("sweep", e.sweep(je(n), i, r));
  }));
}
function Qf(e) {
  const t = e.length;
  if (t < 4) return null;
  let n = 1;
  for (const s of e) n = Math.max(n, Math.abs(s[0]), Math.abs(s[1]));
  const o = eh(e, 1e-9 * n);
  for (let s = 0; s < t; s++) {
    for (let r = s + 2; r < t; r++) {
      const i = s === 0 && r === t - 1 ? null : o.edgesCross(s, r);
      if (i) return { edges: [s, r], at: i };
    }
    for (let r = 0; r < t; r++) if (o.passesThrough(s, r)) return { edges: [s, (r - 1 + t) % t], at: [e[r][0], e[r][1]] };
  }
  return null;
}
function eh(e, t) {
  const n = e.length, o = (a) => e[(a % n + n) % n], s = (a, c, u) => {
    const f = Math.hypot(c[0] - a[0], c[1] - a[1]), l = f <= t ? 0 : ((c[0] - a[0]) * (u[1] - a[1]) - (c[1] - a[1]) * (u[0] - a[0])) / f;
    return Math.abs(l) <= t ? 0 : Math.sign(l);
  }, r = (a, c, u) => {
    const f = Math.hypot(c[0] - a[0], c[1] - a[1]), l = ((u[0] - a[0]) * (c[0] - a[0]) + (u[1] - a[1]) * (c[1] - a[1])) / f;
    return l > t && l < f - t;
  }, i = (a, c, u, f) => {
    for (let l = 1; l < n; l++) {
      const h = s(a, c, o(u + f * l));
      if (h) return h;
    }
    return 0;
  };
  return {
    /** Where edges i and j cross in their interiors, or null. */
    edgesCross(a, c) {
      const u = o(a), f = o(a + 1), l = o(c), h = o(c + 1);
      if (s(u, f, l) * s(u, f, h) >= 0 || s(l, h, u) * s(l, h, f) >= 0) return null;
      const d = (f[0] - u[0]) * (h[1] - l[1]) - (f[1] - u[1]) * (h[0] - l[0]), p = ((l[0] - u[0]) * (h[1] - l[1]) - (l[1] - u[1]) * (h[0] - l[0])) / d;
      return [u[0] + p * (f[0] - u[0]), u[1] + p * (f[1] - u[1])];
    },
    /** Whether vertex k lies inside edge i and the outline passes there from one side to the other. */
    passesThrough(a, c) {
      if (c === a || c === (a + 1) % n) return !1;
      const u = o(a), f = o(a + 1), l = o(c);
      return s(u, f, l) !== 0 || !r(u, f, l) ? !1 : i(u, f, c, -1) * i(u, f, c, 1) < 0;
    }
  };
}
var rt = (e) => [e[0], e[1], 0];
function th(e, t) {
  return e.kind === "spline" ? t("Spline point", e.through.at(-1) ?? U("A spline needs at least one point.")) : e.kind === "nurbs" ? t("NURBS point", e.points?.at(-1) ?? U("A NURBS curve needs control points.")) : t("Path point", e.to);
}
function nh(e, t, n) {
  let o = t;
  const s = [], r = (i, a) => ((!Array.isArray(a) || a.length !== 2) && U(`${i} must be a 2D point.`), be(i, a[0], a[1]), a);
  for (const i of n) {
    const a = th(i, r);
    i.kind === "line" ? s.push(e.Line(rt(o), rt(a))) : i.kind === "arc" ? s.push(e.ThreePointArc(rt(o), rt(r("Arc point", i.via)), rt(a))) : i.kind === "radiusArc" ? (be("Arc radius", i.radius), s.push(e.RadiusArc(rt(o), rt(a), i.radius))) : i.kind === "sagittaArc" ? (be("Arc sagitta", i.sagitta), s.push(e.SagittaArc(rt(o), rt(a), i.sagitta))) : i.kind === "spline" ? s.push(yc(e, rt(o), i.through.map((c) => rt(r("Spline point", c))), [i.startTangent, i.endTangent].map((c) => c && rt(r("Spline tangent", c))))) : i.kind === "nurbs" ? s.push(wc(e, rt(o), { ...i, points: i.points.map((c) => rt(r("NURBS point", c))) })) : U(`Unknown path segment kind '${i.kind}'.`), o = a;
  }
  return Math.hypot(o[0] - t[0], o[1] - t[1]) > 1e-9 && s.push(e.Line(rt(o), rt(t))), s;
}
function Yi(e, t) {
  const n = Qf(t);
  if (!n) return;
  const [o, s] = n.at.map((r) => +r.toPrecision(6));
  U(`The ${e} crosses itself at (${o}, ${s}), so it bounds no region. Reorder its points so no edges cross, or give each region its own contour.`);
}
function oh(e) {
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
function sh(e) {
  return {
    polygon(t) {
      (!Array.isArray(t) || !t.length) && U("A polygon profile needs at least one contour.");
      for (const n of t) {
        (!Array.isArray(n) || n.length < 3) && U("Each polygon contour needs at least three points.");
        for (const o of n) be("Polygon points", o[0], o[1]);
        Yi("polygon contour", n);
      }
      return X("Polygon", () => {
        const n = t.map((s) => e.Polygon(s.map((r) => [r[0], r[1]]))).sort((s, r) => r.area - s.area), o = t.length === 1 ? t[0].filter((s, r, i) => r < i.length - 1 || s[0] !== i[0][0] || s[1] !== i[0][1]) : void 0;
        return ut(n.length === 1 ? n[0] : e.xor(n[0], ...n.slice(1)), void 0, o?.map((s) => [s[0], s[1], 0]));
      });
    },
    circle(t) {
      return Ce("Circle radius", t), X("Circle", () => ut(e.Circle(t)));
    },
    rectangle(t, n, o) {
      return Ce("Rectangle size", t, n), X("Rectangle", () => ut(o ? e.Rectangle(t, n) : e.Rectangle(t, n, { align: "min" })));
    },
    roundedRectangle(t, n, o) {
      return Ce("Rounded rectangle size and radius", t, n, o), o >= Math.min(t, n) / 2 && U("The corner radius must be below half the short side."), X("RoundedRectangle", () => ut(e.RoundedRectangle(t, n, o)));
    },
    path(t, n) {
      return (!Array.isArray(n) || !n.length) && U("A path profile needs at least one segment."), be("Path start", ...Array.isArray(t) ? t : [NaN]), X("path", () => {
        const o = nh(e, t, n), s = oh(o);
        Yi("path outline", s);
        const r = s.length === o.length ? s.map(([i, a]) => [i, a, 0]) : void 0;
        return ut(e.makeFace(new e.Wire(o)), new e.Wire(o), r);
      });
    },
    text(t, n) {
      (typeof t != "string" || !t.length) && U("Text must be a non-empty string."), Ce("Text size", n);
      try {
        return ut(e.Text(t, n));
      } catch (o) {
        if (o instanceof e.FontError) throw new z("unsupported", `Text needs a font, and this package ships none (the upstream default font is left out): ${o.message}`, { cause: o });
        return X("Text", () => {
          throw o;
        });
      }
    },
    union: (t, ...n) => X("fuse (2D)", () => ut(n.length ? e.fuse(je(t), ...n.map(je)) : je(t))),
    subtract: (t, ...n) => X("cut (2D)", () => ut(n.length ? e.cut(je(t), ...n.map(je)) : je(t))),
    intersect: (t, ...n) => X("intersect (2D)", () => ut(n.length ? e.intersect(je(t), ...n.map(je)) : je(t))),
    hull: (...t) => (t.length || U("A hull needs at least one profile."), X("Hull (2D)", () => ut(e.Hull(...t.map(je))))),
    translate: (t, [n, o]) => (be("Profile offset", n, o), X("translate (2D)", () => ut(je(t).translate([n, o, 0])))),
    rotate: (t, n) => (be("Profile angle", n), X("rotate (2D)", () => ut(je(t).rotate(e.Axis.Z, n)))),
    scale: (t, [n, o]) => (be("Profile scale", n, o), (n === 0 || o === 0) && U("A zero profile scale flattens the profile."), X("scale (2D)", () => ut(je(t).scale([n, o, 1])))),
    offset: (t, n, o) => (be("Profile offset distance", n), X("offset (2D)", () => ut(e.offset(je(t), n, { corners: o ? "round" : "sharp" })))),
    bounds: (t) => {
      const n = je(t).bbox();
      return { min: [n.min.x, n.min.y], max: [n.max.x, n.max.y] };
    },
    area: (t) => X("area (2D)", () => je(t).area)
  };
}
var po = (e) => [e.x, e.y, e.z], bs = 1e5;
function Mc(e, t, n) {
  return !Array.isArray(t) || t.length < n || t.some((o) => !Array.isArray(o) || o.length !== t[0].length) || t[0].length < n ? U(`${e} needs at least ${n} x ${n} points, in rows of equal length.`) : (t.length * t[0].length > bs && U(`${e} takes at most ${bs.toLocaleString("en")} points.`), t.map((o) => o.map((s) => ve(_t(`${e} points`, s)))));
}
function rh({ sm: e, sheet: t }) {
  return {
    grid: (n, o = {}) => {
      const s = Mc("A surface grid", n, 4);
      return X("surface", () => t("surface", e.surface(s, { interpolate: o.interpolate ?? !0 })));
    },
    fitPoints: (n, o = {}) => {
      (!Array.isArray(n) || n.length < 4 || n.length > bs) && U(`A point cloud needs from 4 to ${bs.toLocaleString("en")} points.`);
      const s = n.map((i) => ve(_t("Cloud points", i))), r = ih(o);
      return X("surface", () => {
        const [i, a] = e.surface(s, { ...r, report: !0 }), c = { maxDistance: a.maxDistance, rmsDistance: a.rmsDistance, distances: [...a.distances] };
        return { sheet: t("surface", i), report: c };
      });
    },
    nurbs: (n) => {
      const o = ah(n);
      return X("nurbsSurface", () => t("nurbsSurface", e.Shell.fromNurbs(o)));
    },
    ruled: (n, o) => X("ruled", () => e.scope(() => t("ruled", e.ruled(lr(e, n), lr(e, o))))),
    fill: (n, o = {}) => {
      (!Array.isArray(n) || !n.length) && U("A fill needs the curves around it.");
      const s = o.tangent ?? n.every((r) => "edgeIndices" in r);
      return X("fill", () => e.scope(() => t("fill", e.fill(n.flatMap((r) => xc(e, r)), { tangent: s }))));
    },
    facesOf: (n, o) => X("stitch", () => {
      const s = As(Zr(n), o), r = e.stitch(...s);
      return r instanceof e.Part && U("These faces close around a volume: they are a solid, not a sheet."), t("stitch", r);
    })
  };
}
function ih({ controls: e, smoothing: t }) {
  const n = e === void 0 ? [] : typeof e == "number" ? [e] : [...e];
  return (n.some((o) => !Number.isInteger(o) || o < 4 || o > 64) || n.length > 2) && U("A fitted surface takes from 4 to 64 control points each way."), t !== void 0 && !(t >= 0 && t <= 1) && U("The smoothing must lie between 0 and 1."), { ...e === void 0 ? {} : { controls: typeof e == "number" ? e : [e[0], e[1]] }, ...t === void 0 ? {} : { smoothing: t } };
}
function ah(e) {
  if (!e || !Array.isArray(e.degrees) || !Array.isArray(e.knots)) return U("NURBS surface data is { degrees, knots, points, weights }.");
  const t = Mc("A NURBS surface", e.points, 2), [n, o] = e.degrees;
  cr("A NURBS surface along u", e.knots[0], t.length, n), cr("A NURBS surface along v", e.knots[1], t[0].length, o);
  const s = e.weights ?? null;
  if (s) {
    (s.length !== t.length || s.some((r) => r.length !== t[0].length)) && U("A NURBS surface needs one weight per control point, in the same rows.");
    for (const r of s) Ce("NURBS weights", ...r);
  }
  return { degrees: [n, o], knots: [[...e.knots[0]], [...e.knots[1]]], points: t, weights: s?.map((r) => [...r]) ?? null };
}
function ch({ sm: e, sheet: t, solid: n }) {
  return {
    stitch: (o, s = {}) => ((!Array.isArray(o) || !o.length) && U("Stitching needs at least one sheet."), s.tolerance !== void 0 && Ce("Stitch tolerance", s.tolerance), X("stitch", () => {
      const [r, i] = e.stitch(...o.map(it), { tolerance: s.tolerance ?? null, report: !0 }), a = { sewnEdges: i.sewnEdges, openEdges: i.openEdges, maxGap: i.maxGap, turnedFaces: i.turnedFaces, tolerance: i.tolerance };
      return r instanceof e.Part ? { kind: "solid", solid: Vt(r), report: a } : { kind: "sheet", sheet: t("stitch", r), report: a };
    })),
    fillet: (o, s, r, i = {}) => {
      Ce("Surface fillet radius", r);
      const { radius2: a, shape: c = "round", sides: u = [1, 1], trim: f = !1 } = i;
      return c !== "round" && c !== "chamfer" && U("A surface fillet's shape must be 'round' or 'chamfer'."), a !== void 0 && (Ce("Surface fillet radius2", a), c !== "chamfer" && U("Only a chamfer takes a second distance.")), (!Array.isArray(u) || u.length !== 2 || u.some((l) => l !== 1 && l !== -1)) && U("The sides of a surface fillet are 1 or -1, one per face."), X("surfaceFillet", () => t("surfaceFillet", e.surfaceFillet(it(o), it(s), r, { radius2: a ?? null, shape: c, sides: [u[0], u[1]], trim: f })));
    },
    thicken: (o, s, r = {}) => (be("Sheet thickness", s), s === 0 && U("The sheet thickness must not be 0."), X("thicken", () => n("thicken", e.thicken(it(o), s, { both: r.both ?? !1 })))),
    split: (o, s) => X("split", () => {
      const [r, i] = e.split(de(o), it(s), "both");
      return [n("split", r), n("split", i)];
    }),
    trim: (o, s, r) => (r !== "outside" && r !== "inside" && U("Trim keeps the part 'outside' or 'inside' the solid."), X("trim", () => {
      const i = it(o), a = de(s), c = r === "outside" ? e.cut(i, a) : e.intersect(i, a);
      return [...c.faces()].length || U(`Nothing of the sheet lies ${r} the solid.`), t("trim", c);
    }))
  };
}
function lh({ sm: e }) {
  return {
    translate: (t, n) => (be("Translation", ...n), X("translate", () => yo(it(t).translate(ve(n))))),
    rotate: (t, n, o, s = [0, 0, 0]) => {
      const r = hn("Rotation axis", n);
      return be("Rotation angle and pivot", o, ...s), X("rotate", () => yo(it(t).rotate(new e.Axis(ve(s), r), o)));
    },
    mirror: (t, n, o = [0, 0, 0]) => {
      const s = hn("Mirror normal", n);
      return be("Mirror origin", ...o), X("mirror", () => yo(it(t).mirror(new e.Plane(ve(o), void 0, s))));
    },
    scale: (t, n) => (be("Scale factors", ...n), n.some((o) => o === 0) && U("A zero scale factor flattens the sheet."), X("scale", () => yo(it(t).scale(ve(n), [0, 0, 0]))))
  };
}
function uh({ sm: e }, t) {
  const n = (o, s) => As(Zr(o), [s])[0];
  return {
    area: (o) => X("area", () => it(o).area),
    // The box takes its points from faces, edges and vertices, which a sheet has as a solid does.
    bbox: (o) => X("bbox", () => pc(it(o))),
    problems: (o) => X("check", () => it(o).check().map((s) => s.message)),
    topology: (o) => X("topology", () => e.scope(() => bc(it(o)))),
    tessellate: (o, s = {}) => {
      const { tolerance: r, angle: i } = t(s);
      return X("mesh", () => e.scope(() => {
        const a = it(o).mesh(r, i), c = Float64Array.from(a.vertices), u = Uint32Array.from(a.triangles);
        return { positions: c, normals: lc(c, u), indices: u };
      }));
    },
    exportStep: (o, s = {}) => {
      const r = s.name ?? "sheet";
      return (typeof r != "string" || !r || r.length > 1e3) && U("The sheet name must have 1 to 1,000 characters."), X("toStep", () => e.toStep(it(o), { name: r }));
    },
    nurbsOf: (o, s) => X("nurbs", () => {
      const r = n(o, s).nurbs();
      return { degrees: [r.degrees[0], r.degrees[1]], knots: [[...r.knots[0]], [...r.knots[1]]], points: r.points.map((i) => i.map(po)), weights: r.weights?.map((i) => [...i]) ?? null };
    }),
    curvatureAt: (o, s, r) => {
      const i = r === void 0 ? null : ve(_t("Curvature point", r));
      return X("curvatureAt", () => {
        const a = n(o, s).curvatureAt(i);
        return { k1: a.k1, k2: a.k2, direction1: po(a.dir1), direction2: po(a.dir2), normal: po(a.normal), point: po(a.point), mean: a.mean, gaussian: a.gaussian };
      });
    }
  };
}
function fh(e, t) {
  return { ...rh(e), ...ch(e), ...lh(e), ...uh(e, t) };
}
var Po = (e) => [e.x, e.y, e.z], hh = 0.44, Zi = 0.11, dh = (e, t) => Math.min(0.5, Math.max(0, (0.65 + 0.5 * Math.log10(e / t)) / 2));
function Mo(e) {
  return (typeof e != "number" || !(e >= 0 && e <= 1)) && U(`A K-factor lies between 0 and 1 (got ${String(e)}).`), e;
}
function vc(e) {
  if (e === void 0) return null;
  if (typeof e == "number") return Mo(e);
  if (e === "din6935") return e;
  if (Array.isArray(e)) {
    const n = e;
    (!n.length || n.some((o) => !Array.isArray(o) || o.length !== 2)) && U("A K-factor table holds [radius / thickness, k] pairs.");
    for (const [o, s] of n)
      Ce("K-factor table ratios", o), Mo(s);
    return n.map(([o, s]) => [o, s]);
  }
  const t = e?.byRadius;
  return !t || typeof t != "object" ? U("The K-factor must be a number, 'din6935', [radius / thickness, k] pairs or { byRadius }.") : new Map(Object.entries(t).map(([n, o]) => (Ce("K-factor radii", Number(n)), [Number(n), Mo(o)])));
}
var qi = (e) => e === void 0 ? {} : { kFactor: Mo(e) };
function Ji(e) {
  be("Bend radius", e), e < Zi && U(`The inside bend radius must be at least ${Zi} mm.`);
}
function Qi(e, t) {
  try {
    return Qr(e, t);
  } catch (n) {
    if (n instanceof RangeError) return U(n.message);
    throw n;
  }
}
var $c = (e) => ({
  angle: e.angle,
  radius: e.radius,
  thickness: e.thickness,
  kFactor: e.kFactor,
  length: e.length,
  allowance: e.allowance,
  axis: e.axis ? { origin: Po(e.axis.origin), direction: Po(e.axis.direction) } : null
});
function ph(e) {
  const t = e.line ?? U("The flat pattern gives a bend without a line.");
  return { ...$c(e), line: [Po(t.start), Po(t.end)], direction: e.direction === "down" ? "down" : "up" };
}
function ea(e, t) {
  return { kFactor: vc(t.kFactor), fixed: t.fixedFace === void 0 ? null : As(e, [t.fixedFace])[0] };
}
function mh({ sm: e, solid: t }) {
  const n = (o, s, r) => {
    if (s && typeof s == "object" && "edgeIndex" in s) return Qi(o, [s.edgeIndex])[0];
    if (!Array.isArray(s) || s.length !== 2) return U("A fold line is two points or { edgeIndex }.");
    const [i, a] = s.map((u) => ve(_t("Fold line points", u))), c = [a[0] - i[0], a[1] - i[1], a[2] - i[2]];
    return Math.hypot(...c) > 1e-9 || U("The two points of a fold line must differ."), r ? e.Line(i, a) : new e.Axis(i, c);
  };
  return {
    fold: (o, s, r, i) => {
      be("Fold angle", r), (r === 0 || Math.abs(r) > 180) && U("The fold angle must lie between -180 and 180 degrees and not be 0."), Ji(i?.radius);
      const { radius: a, kFactor: c, partial: u = !1 } = i, f = i.fixed === void 0 ? null : ve(_t("Fixed point", i.fixed));
      return X("fold", () => {
        const l = de(o);
        return t("fold", e.fold(l, n(l, s, u), r, { radius: a, ...qi(c), fixed: f, partial: u }));
      });
    },
    flange: (o, s, r, i) => {
      Ce("Flange length", r), Ji(i?.radius);
      const { radius: a, angle: c = 90, kFactor: u } = i;
      return be("Flange angle", c), (c === 0 || Math.abs(c) >= 180) && U("The flange angle must lie between -180 and 180 degrees and not be 0."), X("flange", () => {
        const f = de(o), l = Qi(f, s);
        return t("flange", e.flange(f, l.length === 1 ? l[0] : new e.ShapeList(...l), r, { radius: a, angle: c, ...qi(u) }));
      });
    }
  };
}
function gh(e, t) {
  const n = e.includes(`\r
`) ? `\r
` : `
`, o = e.split(n), s = [];
  for (let g = 0; g + 1 < o.length; g += 2) s.push([o[g], o[g + 1]]);
  const r = (g, b, M) => s[g]?.[0].trim() === b && (M === void 0 || s[g][1] === M), i = (g, b, M) => {
    for (let x = g; x < s.length; x++) if (r(x, b, M)) return x;
    throw new Error(`the DXF writer wrote no ${M}`);
  };
  let a = 0;
  for (let g = i(0, "2", "ENTITIES"); !r(g, "0", "ENDSEC"); g++) r(g, "8", "0") && (s[g][1] = t[a++] ?? "0");
  if (a !== t.length) throw new Error(`the DXF writer wrote ${a} bend lines of ${t.length}`);
  const c = i(0, "2", "LAYER"), u = i(c, "2", "0"), f = i(0, "9", "$HANDSEED") + 1;
  let l = u, h = u + 1;
  for (; !r(l, "0"); ) l--;
  for (; !r(h, "0"); ) h++;
  let d = parseInt(s[f][1], 16);
  const p = [...new Set(t)].flatMap((g) => s.slice(l, h).map(([b, M]) => [b, b.trim() === "5" ? (d++).toString(16).toUpperCase() : b.trim() === "2" ? g : M])), m = s.findIndex((g, b) => b > c && r(b, "70"));
  return s[m][1] = String(Number(s[m][1]) + new Set(t).size), s[f][1] = d.toString(16).toUpperCase(), s.splice(h, 0, ...p), s.flat().join(n) + n;
}
function bh({ sm: e, solid: t }) {
  return {
    bends: (n, o = {}) => X("bends", () => de(n).bends({ kFactor: vc(o.kFactor) }).map($c)),
    unfold: (n, o = {}) => X("unfold", () => {
      const s = de(n);
      return t("unfold", e.unfold(s, ea(s, o)));
    }),
    flatPattern: (n, o = {}) => X("flatPattern", () => {
      const s = de(n), r = e.flatPattern(s, ea(s, o)), i = Vt(r.part), a = ut(r.outline);
      return {
        solid: i,
        outline: a,
        bends: r.bends.map(ph),
        thickness: r.thickness,
        kFactor: r.kFactor,
        size: Po(r.size),
        dispose: () => {
          i.dispose(), a.dispose();
        }
      };
    }),
    flatPatternDxf: (n, o = {}) => {
      const { unit: s = "mm", curves: r = "exact", bendLines: i = !0 } = o;
      return ["mm", "cm", "m", "inch", "ft"].includes(s) || U("The DXF unit must be mm, cm, m, inch or ft."), r !== "exact" && r !== "arcs" && U("DXF curves must be 'exact' or 'arcs'."), X("toDxf", () => e.scope(() => {
        const a = i ? n.bends : [], c = e.toDxf([je(n.outline).named("OUTLINE"), ...a.map((u) => e.Line(ve(u.line[0]), ve(u.line[1])))], { unit: s, curves: r });
        return a.length ? gh(c, a.map((u) => u.direction === "up" ? "BEND_UP" : "BEND_DOWN")) : c;
      }));
    }
  };
}
function yh({ sm: e }) {
  const t = (n, o) => {
    Ce("Bend angle, radius and thickness", n, o?.radius, o?.thickness);
    const { radius: s, thickness: r } = o;
    return { radius: s, thickness: r, kFactor: o.kFactor === "din6935" ? dh(s, r) : Mo(o.kFactor ?? hh) };
  };
  return {
    bendAllowance: (n, o) => {
      const s = t(n, o);
      return X("bendAllowance", () => e.bendAllowance(n, s));
    },
    bendDeduction: (n, o) => {
      const s = t(n, o);
      return n >= 180 && U("A bend deduction exists below 180 degrees only."), X("bendDeduction", () => e.bendDeduction(n, s));
    }
  };
}
var wh = (e) => ({ ...mh(e), ...bh(e), ...yh(e) }), xh = 0.01, Mh = 10, vh = "MIT AND Apache-2.0", kn = 65536, ur, Vn, $h = () => new URL("" + new URL("smlibwasm-BqML84lg.wasm", import.meta.url).href, import.meta.url);
async function Eh(e) {
  if (e.wasmModule) return e.wasmModule;
  if (e.wasmBinary) return e.wasmBinary;
  const t = $h(), n = e.locateFile ? e.locateFile("smlibwasm.wasm", new URL(".", t).href) : t.href, o = !!globalThis.process?.versions?.node;
  if (n.startsWith("file:") || o && !/^[a-z]+:/i.test(n)) {
    const { readFile: r } = await import("../geometry.worker-DBYYHA_w.js").then(function(a) {
      return a.dS;
    }), { fileURLToPath: i } = await import("../geometry.worker-DBYYHA_w.js").then(function(a) {
      return a.dS;
    });
    return r(n.startsWith("file:") ? i(n) : n);
  }
  const s = await fetch(n);
  if (!s.ok) throw new Error(`fetching ${n}: ${s.status} ${s.statusText}`);
  return new Uint8Array(await s.arrayBuffer());
}
var Jt = { module: "a", name: "D" };
function Sh(e, t, n) {
  const o = Math.floor(t / kn);
  return (s, r) => {
    let i;
    const a = s[Jt.module], c = a?.[Jt.name];
    return a && typeof c == "function" && (a[Jt.name] = (u) => {
      i = u >>> 0;
      try {
        return c(u);
      } finally {
        i = void 0;
      }
    }), (async () => {
      if (!a || typeof c != "function") throw new Error(`the loader has no heap-resize import ${Jt.module}.${Jt.name} to hold the memory ceiling with`);
      const u = await Eh(e), f = u instanceof WebAssembly.Module ? u : await WebAssembly.compile(u);
      if (!WebAssembly.Module.imports(f).some((p) => p.module === Jt.module && p.name === Jt.name && p.kind === "function"))
        throw new Error(`the module imports no function ${Jt.module}.${Jt.name}: it is not the pinned smlibwasm build`);
      const l = await WebAssembly.instantiate(f, s), h = Object.values(l.exports).find((p) => p instanceof WebAssembly.Memory);
      if (!h) throw new Error("the module exports no memory");
      if (h.buffer.byteLength > o * kn) throw new Error(`the memory ceiling ${t} bytes is below the module's initial ${h.buffer.byteLength} bytes`);
      const d = h.grow.bind(h);
      Object.defineProperty(h, "grow", {
        configurable: !0,
        value: (p) => {
          const m = h.buffer.byteLength / kn;
          if (i === void 0 || Math.ceil(i / kn) > o || m >= o) throw new RangeError(`WebAssembly memory ceiling of ${o * kn} bytes reached`);
          return d(Math.min(p, o - m));
        }
      }), r(l);
    })().catch((u) => n(u instanceof Error ? u : new Error(String(u)))), {};
  };
}
async function Th(e) {
  const { init: t } = await import("./chunk-WNM5TYC5-5-A5LTcp.js").then(function(r) {
    return r.c;
  }), { maxMemoryBytes: n, ...o } = e, s = { ...o };
  delete s.guardSeconds;
  try {
    if (n === void 0) return await t(s);
    (!(n > 0) || !Number.isFinite(n)) && U("maxMemoryBytes must be a positive number of bytes.");
    const r = Math.floor(n / kn) * kn;
    if (Vn)
      return r !== Vn.bytes && U(`The kernel was loaded with a memory ceiling of ${Vn.bytes} bytes; it loads once per process or worker.`), await Vn.loaded;
    let i = () => {
    };
    const a = new Promise((u, f) => {
      i = f;
    }), c = Promise.race([t({ instantiateWasm: Sh(s, n, i) }), a]);
    Vn = { bytes: r, loaded: c };
    try {
      const u = await c;
      return ur = r, u;
    } catch (u) {
      throw Vn = void 0, u;
    }
  } catch (r) {
    throw r instanceof z ? r : new z("invalid-input", `Could not load SMLib: ${r instanceof Error ? r.message : String(r)}`, { cause: r });
  }
}
var fr = (e) => {
  const t = e.tolerance ?? xh, n = e.angleDeg ?? Mh;
  return Ce("Tessellation tolerance and angle", t, n), { tolerance: t, angle: n };
};
function Ah({ sm: e, solid: t }) {
  return {
    box(n) {
      return Ce("Box size", ...n), X("Box", () => t("Box", e.Box(n[0], n[1], n[2])));
    },
    cylinder(n, o) {
      return Ce("Cylinder radius and height", n, o), X("Cylinder", () => t("Cylinder", e.Cylinder(n, o)));
    },
    cone(n, o, s) {
      return be("Cone radii", n, o), Ce("Cone height", s), (n < 0 || o < 0 || !(n > 0 || o > 0)) && U("Cone radii must be non-negative and not both zero."), X("Cone", () => t("Cone", n === o ? e.Cylinder(n, s) : e.Cone(n, o, s)));
    },
    sphere(n) {
      return Ce("Sphere radius", n), X("Sphere", () => t("Sphere", e.Sphere(n)));
    },
    torus(n, o) {
      return Ce("Torus radii", n, o), o >= n && U("The tube radius must be smaller than the major radius."), X("Torus", () => t("Torus", e.Torus(n, o)));
    },
    polyhedron(n, o) {
      (!Array.isArray(n) || n.length < 4 || !Array.isArray(o) || o.length < 4) && U("A polyhedron needs at least four points and four faces.");
      for (const s of n) be("Polyhedron points", s[0], s[1], s[2]);
      for (const s of o) (!Array.isArray(s) || s.length < 3 || s.some((r) => !Number.isInteger(r) || r < 0 || r >= n.length)) && U("Polyhedron faces must index at least three existing points.");
      return X("stitch (polyhedron)", () => e.scope(() => {
        const s = Bf(n, o).map((i) => {
          const a = i.map((c) => ve(n[c]));
          return e.makeFace(e.Polyline(...a, a[0]));
        }), r = e.stitch(...s);
        return (!(r instanceof e.Part) || !r.isValid()) && U("The polyhedron faces do not close around a valid solid."), Vt(r);
      }));
    }
  };
}
function Ec(e, t, n) {
  return (Ef(t, n) ?? U("The loft sections cannot be matched vertex to vertex.")).map((s) => new e.Wire(s.map((r, i) => e.Line(ve(r), ve(s[(i + 1) % s.length])))));
}
var Ih = 1e-6, Tn = (e) => [e.x, e.y, e.z];
function kh(e, t) {
  const n = t.map((a, c) => Nh(a, c));
  if (n.every((a) => a.every((c) => c.geomType === "line")))
    return Ec(e, n.map((a) => a.map((c) => Tn(c.start))), "closest");
  if (n.some((a) => a.length !== n[0].length))
    throw new z("unsupported", `Loft pairing 'closest' matches sections with different edge counts (${n.map((a) => a.length).join(", ")}) only when every edge is straight; these have curved edges. Use pairing 'authored', or give the sections equal edge counts.`);
  const o = (a) => a.some((c, u) => {
    const f = a[(u + a.length - 1) % a.length].tangentAt(1), l = c.tangentAt(0);
    return Math.acos(Math.max(-1, Math.min(1, f.x * l.x + f.y * l.y + f.z * l.z))) > Ih;
  });
  if (!n.some(o)) return;
  const s = n.map((a) => ({ pos: Ph(a), axis: [0, 0, 1] })), r = dc(n.map((a) => a.map((c) => Tn(c.start))), s), i = t.map((a) => !!ps(a.profile));
  return n.map((a, c) => {
    const { start: u, forward: f } = r[c], l = a.length, h = Array.from({ length: l }, (d, p) => f ? a[(u + p) % l] : a[((u - 1 - p) % l + l) % l]);
    return new e.Wire(h.map((d) => {
      const [p, m] = f ? [d.start, d.end] : [d.end, d.start];
      if (d.geomType === "line") return e.Line(Tn(p), Tn(m));
      if (d.geomType === "circle") return e.ThreePointArc(Tn(p), Tn(d.pointAt(0.5)), Tn(m));
      if (f && i[c]) return d;
      throw new z("unsupported", `Loft pairing 'closest' would run section ${c + 1} ${f ? "from another vertex" : "the other way round"}, and it has a ${d.geomType} edge, which this kernel re-starts only as drawn in a path profile; it re-starts lines and circular arcs. Use pairing 'authored', or draw the section from the vertex and in the direction it pairs with.`);
    }));
  });
}
function Nh(e, t) {
  const n = (i) => {
    throw new z("unsupported", `Loft pairing 'closest' needs single-outline sections; section ${t + 1} ${i}. Use pairing 'authored' for it.`);
  };
  let o = ps(e.profile);
  if (!o) {
    const i = [...je(e.profile).faces()];
    i.length !== 1 && n(`has ${i.length} regions`), [...i[0].innerWires()].length && n("has holes"), o = i[0].outerWire();
  }
  const s = [...o.translate(ve(e.at)).edges()], r = (i, a) => Math.hypot(i.x - a.x, i.y - a.y, i.z - a.z) <= 1e-7;
  for (let i = 0; i < s.length; i++) {
    const a = s[i], c = s[(i + 1) % s.length];
    r(a.end, c.start) || n("is not one closed chain of edges"), a.isClosed && s.length > 1 && n("has a closed edge among others");
  }
  return s;
}
function Ph(e) {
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
function _h(e) {
  const { sm: t, solid: n } = e;
  return {
    extrude(o, s) {
      return Ce("Extrusion height", s), X("extrude", () => n("extrude", t.extrude(je(o), s)));
    },
    revolve(o, s) {
      return be("Revolution angle", s), (s === 0 || Math.abs(s) > 360) && U("Revolution angle must be in (0, 360] degrees in magnitude."), X("revolve", () => t.scope(() => {
        const r = je(o).rotate(t.Axis.X, 90), i = t.revolve(r, t.Axis.Z, Math.abs(s));
        return n("revolve", s < 0 ? i.mirror(new t.Plane([0, 0, 0], void 0, [0, 1, 0])) : i);
      }));
    },
    loft(o, s = {}) {
      (!Array.isArray(o) || o.length < 2) && U("A loft needs at least two sections.");
      for (const i of o) be("Loft section position", ...i.at);
      const r = s.pairing ?? "authored";
      return r !== "authored" && r !== "closest" && U(`Unknown loft pairing '${String(r)}' (authored or closest).`), X("loft", () => t.scope(() => {
        const i = !!s.ruled, a = o.map((l) => Ri(l.profile)?.length), c = a.some((l) => l !== a[0]);
        if (a.every((l) => l !== void 0) && (c || r === "closest"))
          return n("loft", t.loft(Ec(t, o.map((l) => Ri(l.profile).map((h) => [h[0] + l.at[0], h[1] + l.at[1], h[2] + l.at[2]])), r), { ruled: i }));
        if (r === "closest") {
          const l = kh(t, o);
          if (l) return n("loft", t.loft(l, { ruled: i }));
        }
        const f = (o.every((l) => ps(l.profile)) ? o.map((l) => ps(l.profile).translate(ve(l.at))) : void 0) ?? o.map((l) => je(l.profile).translate(ve(l.at)));
        return n("loft", t.loft(f, { ruled: i }));
      }));
    },
    sweep: (o, s, r = {}) => Jf(e, o, s, r)
  };
}
function Ch({ sm: e, solid: t }) {
  return {
    union: (n, ...o) => X("fuse", () => t("fuse", o.length ? e.fuse(de(n), ...o.map(de)) : de(n))),
    subtract: (n, ...o) => X("cut", () => t("cut", o.length ? e.cut(de(n), ...o.map(de)) : de(n))),
    intersect: (n, ...o) => X("intersect", () => t("intersect", o.length ? e.intersect(de(n), ...o.map(de)) : de(n))),
    splitByPlane: (n, o, s) => {
      const r = hn("Split normal", o);
      return be("Split offset", s), X("split", () => {
        const [i, a] = e.split(de(n), new e.Plane([r[0] * s, r[1] * s, r[2] * s], void 0, r), "both");
        return [t("split", i), t("split", a)];
      });
    },
    translate: (n, o) => (be("Translation", ...o), X("translate", () => Vt(de(n).translate(ve(o))))),
    rotate: (n, o, s, r = [0, 0, 0]) => {
      const i = hn("Rotation axis", o);
      return be("Rotation angle and pivot", s, ...r), X("rotate", () => Vt(de(n).rotate(new e.Axis(ve(r), i), s)));
    },
    mirror: (n, o, s = [0, 0, 0]) => {
      const r = hn("Mirror normal", o);
      return be("Mirror origin", ...s), X("mirror", () => Vt(de(n).mirror(new e.Plane(ve(s), void 0, r))));
    },
    scale: (n, o) => (be("Scale factors", ...o), o.some((s) => s === 0) && U("A zero scale factor flattens the solid."), X("scale", () => Vt(de(n).scale(ve(o), [0, 0, 0]))))
  };
}
function Oh(e) {
  const { sm: t, solid: n, face: o, faces: s } = e, r = (i, a) => {
    if (a === "all") return i.edges();
    if (a && typeof a == "object" && "edgeIndices" in a) {
      Array.isArray(a.edgeIndices) || U("edgeIndices must be an array of edge indices.");
      try {
        return Qr(i, a.edgeIndices);
      } catch (c) {
        throw c instanceof RangeError && U(c.message), c;
      }
    }
    return o(i, a).edges();
  };
  return {
    fillet: (i, a, c = "all") => (Ce("Fillet radius", a), X("fillet", () => n("fillet", t.fillet(r(de(i), c), a)))),
    chamfer: (i, a, c = "all", u) => (Ce("Chamfer distance", a), u && Fh(u), X("chamfer", () => {
      const f = de(i), l = r(f, c);
      return u ? n("chamfer", t.chamfer(l, a, { length2: u.distance2 ?? null, angle: u.angle ?? null, reference: s(f, u.reference) })) : n("chamfer", t.chamfer(l, a));
    })),
    draft: (i, a, c, u) => {
      be("Draft angle", c), (c === 0 || Math.abs(c) >= 90) && U("The draft angle must lie between -90 and 90 degrees and not be 0.");
      const f = hn("Pull direction", u?.normal), l = _t("Neutral plane origin", u.origin);
      return X("draft", () => {
        const h = de(i), d = s(h, a);
        return d.length || U("Select at least one face."), n("draft", t.draft(h, d, c, new t.Plane(ve(l), void 0, f)));
      });
    },
    topology: (i) => X("topology", () => t.scope(() => bc(de(i)))),
    nameFaces: (i, a) => ((!Array.isArray(a) || a.some((c) => c !== null && typeof c != "string")) && U("Face names must be strings or null."), X("named", () => {
      try {
        return n("named", Hf(de(i), a));
      } catch (c) {
        throw c instanceof RangeError && U(c.message), c;
      }
    })),
    shell: (i, a, c = [], u = {}) => {
      Ce("Shell thickness", a);
      const { direction: f = "inward", corners: l } = u;
      return f !== "inward" && f !== "outward" && U("The shell direction must be 'inward' or 'outward'."), l !== void 0 && l !== "round" && l !== "sharp" && U("Shell corners must be 'round' or 'sharp'."), X("shell", () => {
        const h = de(i), d = s(h, c);
        return n("shell", t.shell(h, a, d.length ? d : null, { outward: f === "outward", corners: l ?? null }));
      });
    }
  };
}
function Fh(e) {
  e.distance2 === void 0 == (e.angle === void 0) && U("An asymmetric chamfer takes either distance2 or angle."), e.distance2 !== void 0 && Ce("Chamfer distance2", e.distance2), e.angle !== void 0 && !(e.angle > 0 && e.angle < 90) && U("The chamfer angle must lie between 0 and 90 degrees."), e.reference || U("An asymmetric chamfer needs the reference face its distance is measured on.");
}
function Dh({ sm: e }) {
  return {
    volume: (t) => X("volume", () => de(t).volume),
    area: (t) => X("area", () => de(t).area),
    // Not SMLib's bbox(): it misses interior extremes of some rotated spheres (see bbox.ts).
    bbox: (t) => X("bbox", () => pc(de(t))),
    massProperties: (t) => X("massProperties", () => {
      const n = de(t).massProperties(1), o = n.inertia, s = (c, u) => (o[c][u] + o[u][c]) / 2, r = [[o[0][0], s(0, 1), s(0, 2)], [s(0, 1), o[1][1], s(1, 2)], [s(0, 2), s(1, 2), o[2][2]]], { values: i, vectors: a } = yf(r);
      return { volume: n.volume, centroid: [n.center.x, n.center.y, n.center.z], inertia: r, principalMoments: i, principalAxes: a };
    }),
    isValid: (t) => X("isValid", () => de(t).isValid()),
    solidCount: (t) => X("solids", () => e.scope(() => de(t).solids().length)),
    components: (t) => X("solids", () => [...de(t).solids()].map(Vt))
  };
}
var ei = () => {
}, ta = 1e3, Rh = "ISO-10303-21", zh = /END-ISO-10303-21;\s*$/;
function Lh(e) {
  let t = e.length;
  for (; t > 0 && (e.charCodeAt(t - 1) === 0 || e.charCodeAt(t - 1) === 26); ) t--;
  return e.slice(0, t);
}
function Sc(e) {
  if (typeof e == "string") return e;
  if (e instanceof Uint8Array) {
    let t = "";
    for (let n = 0; n < e.length; n += 32768) t += String.fromCharCode(...e.subarray(n, n + 32768));
    return t;
  }
  return U("STEP input must be text or bytes (a Uint8Array).");
}
function Bh(e, t, n) {
  const o = Sc(t);
  o.length || U("STEP input must not be empty."), o.replace(/^\uFEFF|^\xEF\xBB\xBF/, "").trimStart().startsWith(Rh) || U("This is not a STEP file: it does not start with ISO-10303-21."), zh.test(Lh(o)) || U("The STEP file is incomplete: it does not end with END-ISO-10303-21; (was it cut short?).");
  const s = [];
  let r;
  e.setWarningHandler((f) => {
    s.push(String(f));
  });
  try {
    r = e.fromStep(o, { strict: !0 });
  } catch (f) {
    const l = f instanceof Error ? f.message : String(f);
    throw f instanceof e.KernelError ? new z("kernel-failure", `SMLib fromStep failed: ${l}`, { cause: f }) : f instanceof e.ModelingError ? new z("unsupported", /holds no B-rep/.test(l) ? "The STEP file holds no solid (no B-rep body)." : `The STEP file cannot be read exactly: ${l.replace(/^import STEP: /, "")}`, { cause: f }) : new z("invalid-input", `The STEP file is malformed: ${l}`, { cause: f });
  } finally {
    e.setWarningHandler(ei);
  }
  const i = Array.isArray(r) ? [...r] : [r], a = () => i.forEach((f) => f?.dispose?.());
  try {
    if (!i.length) throw new z("unsupported", "The STEP file holds no solid (no B-rep body).");
    if (i.length > n) throw new z("unsupported", `The STEP file holds ${i.length} bodies; at most ${n} can be imported.`);
    const f = (l, h) => l.name ? `body ${h + 1} ('${l.name}')` : `body ${h + 1}`;
    i.forEach((l, h) => {
      if (!(l instanceof e.Part)) {
        const m = l instanceof e.Shell ? "an open surface (a sheet), not a closed solid" : `not a solid (${l?.constructor?.name ?? typeof l})`;
        throw new z("unsupported", `The STEP file's ${f(l, h)} is ${m}.`);
      }
      const d = X("isValid", () => l.isValid()), p = d ? X("volume", () => l.volume) : 0;
      if (!d || !(p > 0)) throw new z("unsupported", `The STEP file's ${f(l, h)} is not a valid closed solid, even after repair.`);
    });
  } catch (f) {
    throw a(), f;
  }
  const c = i.map((f) => {
    const l = f.color;
    return { solid: Vt(f), name: typeof f.name == "string" && f.name ? f.name : null, color: l ? [Number(l[0]), Number(l[1]), Number(l[2])] : null, occurrence: null, instanceOf: null, placement: null };
  });
  let u = "unknown";
  try {
    const f = af(o);
    f.bodies.length === c.length && f.names.every((l, h) => l === c[h].name) ? (c.forEach((l, h) => {
      l.occurrence = f.bodies[h];
    }), u = f.assembly ? "assembly" : "flat", Wh(e, i, f.solids, c, s)) : s.push(`The product structure was not kept: it lists ${f.bodies.length} bodies where the reader built ${c.length}, or names them differently; the bodies are imported without it.`);
  } catch (f) {
    s.push(`The product structure was not kept: ${f instanceof Error ? f.message : String(f)}.`);
  }
  return { bodies: c, notes: s, structure: u };
}
var Uh = (e) => (e instanceof Error ? e.message : String(e)).replace(/^fromBrep: /, "");
function Gh(e) {
  return String.fromCharCode(...e.subarray(0, 512)).includes("CASCADE Topology");
}
function na(e, t, n) {
  const o = [];
  let s;
  e.setWarningHandler((c) => {
    o.push(String(c).replace(/^fromBrep: /, ""));
  });
  try {
    s = e.fromBrep(t, { strict: !0, check: !0, heal: n });
  } finally {
    e.setWarningHandler(ei);
  }
  const r = Array.isArray(s) ? [...s] : [s], i = r.filter((c) => c instanceof e.Part);
  r.filter((c) => !(c instanceof e.Part)).forEach((c) => c?.dispose?.());
  const a = i.filter((c) => X("isValid", () => c.isValid()) && X("volume", () => c.volume) > 0).length;
  return { parts: i, valid: a, shells: r.length - i.length, notes: o };
}
function jh(e, t) {
  const n = Uh(t);
  return t instanceof e.KernelError ? new z("kernel-failure", `SMLib fromBrep failed: ${n}`, { cause: t }) : t instanceof e.ModelingError ? new z("unsupported", `The .brep file cannot be read exactly: ${n}`, { cause: t }) : /holds no solid, shell or face/.test(n) ? new z("unsupported", "The .brep file holds no faces (only wires, edges or points).", { cause: t }) : /has no "CASCADE Topology" banner/.test(n) ? new z("invalid-input", 'This is not a .brep file: it has no "CASCADE Topology" banner.', { cause: t }) : /the shape is broken/.test(n) ? new z("unsupported", `The .brep file cannot be read exactly: ${n}`, { cause: t }) : new z("invalid-input", `The .brep file is malformed: ${n}`, { cause: t });
}
function Vh(e, t, n) {
  typeof t != "string" && !(t instanceof Uint8Array) && U(".brep input must be text or bytes (a Uint8Array)."), t.length || U("The .brep file is empty.");
  let o = t;
  try {
    typeof t == "string" ? o = Fi(t) : Gh(t) && (o = Fi(Sc(t)));
  } catch (l) {
    throw l instanceof gn ? new z("invalid-input", `The .brep file is malformed: ${l.message}.`, { cause: l }) : l;
  }
  const s = (l) => l.forEach((h) => h.dispose());
  let r, i;
  try {
    r = na(e, o, !1);
  } catch (l) {
    i = jh(e, l);
  }
  if (i ? /cannot be read exactly: the shape is broken/.test(i.message) : r.shells > 0 || r.valid < r.parts.length) {
    let l;
    try {
      l = na(e, o, !0);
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
  const { parts: c, shells: u, notes: f } = r;
  try {
    if (c.length > n) throw new z("unsupported", `The .brep file holds ${c.length} solids; at most ${n} can be imported.`);
    c.forEach((l, h) => {
      const d = X("isValid", () => l.isValid()), p = d ? X("volume", () => l.volume) : 0;
      if (!d || !(p > 0)) throw new z("unsupported", `The .brep file's solid ${h + 1} is not a valid closed solid.`);
    });
  } catch (l) {
    throw s(c), l;
  }
  return { bodies: c.map((l) => ({ solid: Vt(l) })), sheets: u, notes: f };
}
function Xh(e, t) {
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
var Us = (e) => (Object.is(e, -0) ? 0 : e).toPrecision(17).replace("e", "E"), Hh = (e) => `'${e.replace(/'/g, "''")}'`;
function Kh(e, t, n) {
  const s = X("toStep", () => e.scope(() => {
    const d = /* @__PURE__ */ new Map(), p = t.map(({ part: m, name: g, color: b, solid: M }) => {
      let x = d.get(M);
      if (!x) {
        let w = g === void 0 ? m : m.named(g);
        b !== void 0 && (w = w.colored([b[0], b[1], b[2]])), d.set(M, x = w);
      }
      return x;
    });
    return e.toStep(p, { name: n ?? "assembly", assembly: !0 });
  })).split(`
`), r = /^#(\d+)=(.*);$/, i = /* @__PURE__ */ new Map();
  let a = 0;
  s.forEach((d, p) => {
    const m = r.exec(d);
    m && (i.set(Number(m[1]), p), a = Math.max(a, Number(m[1])));
  });
  const c = s.lastIndexOf("ENDSEC;"), u = [], f = [];
  if (s.forEach((d, p) => {
    /^#\d+=ITEM_DEFINED_TRANSFORMATION\(/.test(d) ? u.push(p) : /^#\d+=NEXT_ASSEMBLY_USAGE_OCCURRENCE\(/.test(d) && f.push(p);
  }), u.length !== t.length || f.length !== t.length || c < 0)
    throw new z("kernel-failure", `exportStep: the assembly writer wrote ${u.length} placements for ${t.length} bodies.`);
  const l = [], h = (d) => (l.push(`#${++a}=${d};`), a);
  return t.forEach((d, p) => {
    const m = d.placement;
    if (m) {
      const g = /,#(\d+)\);$/.exec(s[u[p]]), b = g ? i.get(Number(g[1])) : void 0;
      if (b === void 0 || !/^#\d+=AXIS2_PLACEMENT_3D\(/.test(s[b])) throw new z("kernel-failure", "exportStep: unexpected assembly placement.");
      const M = m.rotation, x = m.translation, w = h(`CARTESIAN_POINT('',(${x.map(Us).join(",")}))`), y = h(`DIRECTION('',(${[M[0][2], M[1][2], M[2][2]].map(Us).join(",")}))`), A = h(`DIRECTION('',(${[M[0][0], M[1][0], M[2][0]].map(Us).join(",")}))`);
      s[b] = s[b].replace(/=AXIS2_PLACEMENT_3D\(.*\);$/, `=AXIS2_PLACEMENT_3D('',#${w},#${y},#${A});`);
    }
    d.name !== void 0 && (s[f[p]] = s[f[p]].replace(/^(#\d+=NEXT_ASSEMBLY_USAGE_OCCURRENCE\('[^']*',)'(?:[^']|'')*'/, (g, b) => b + Hh(d.name)));
  }), s.splice(c, 0, ...l), s.join(`
`);
}
function Wh(e, t, n, o, s) {
  const r = /* @__PURE__ */ new Map(), i = /* @__PURE__ */ new Map(), a = new Set(n.filter((f, l) => n.indexOf(f) !== l)), c = (f) => {
    let l = i.get(f);
    return l || (l = X("massProperties", () => e.scope(() => {
      const h = t[f], d = h.massProperties(1), p = d.inertia;
      return {
        vertices: [...h.vertices()].map((m) => {
          const g = m.point;
          return [g.x, g.y, g.z];
        }),
        edges: h.edges().length,
        faces: h.faces().length,
        volume: d.volume,
        centroid: [d.center.x, d.center.y, d.center.z],
        inertia: [0, 1, 2].map((m) => [0, 1, 2].map((g) => (p[m][g] + p[g][m]) / 2))
      };
    })), i.set(f, l)), l;
  };
  let u = 0;
  n.forEach((f, l) => {
    if (!a.has(f)) return;
    const h = r.get(f);
    if (h === void 0) {
      r.set(f, l);
      return;
    }
    const d = bf(c(h), c(l));
    d ? (o[l].instanceOf = h, o[l].placement = d) : u++;
  }), u && s.push(`${u} occurrences of repeated parts are not placed copies of their first occurrence on the geometry (mirrored, or read differently); they are imported as bodies of their own.`);
}
var oa = 1e3;
function sa(e, t) {
  if (e !== void 0)
    return (typeof e != "string" || !e.length || e.length > oa || [...e].some((n) => n.charCodeAt(0) < 32 || n.charCodeAt(0) === 127)) && U(`${t} must be a non-empty string of at most ${oa} characters without control characters.`), e;
}
function Yh(e, t, n) {
  (!n || typeof n != "object") && U("exportStep options must be an object.");
  const o = sa(n.product, "The STEP product name");
  if (!Array.isArray(t)) {
    const i = de(t);
    return X("toStep", () => e.toStep(i, o === void 0 ? {} : { name: o }));
  }
  const s = t;
  s.length || U("exportStep needs at least one body.");
  const r = s.map((i, a) => {
    (!i || typeof i != "object") && U(`exportStep body ${a + 1} must be { solid, name?, color? }.`);
    const c = de(i.solid), u = sa(i.name, `The name of STEP body ${a + 1}`), f = i.color;
    f !== void 0 && (!Array.isArray(f) || f.length !== 3 || f.some((h) => typeof h != "number" || !(h >= 0 && h <= 1))) && U(`The colour of STEP body ${a + 1} must be [r, g, b] with each from 0 to 1.`);
    const l = i.placement === void 0 ? void 0 : Xh(i.placement, a);
    return { part: c, name: u, color: f, placement: l, solid: i.solid };
  });
  return r.some((i) => i.placement !== void 0) ? Kh(e, r, o) : X("toStep", () => e.scope(() => {
    const i = r.map(({ part: c, name: u, color: f }) => {
      let l = u === void 0 ? c : c.named(u);
      return f !== void 0 && (l = l.colored([f[0], f[1], f[2]])), l;
    }), a = o ?? (r.length === 1 ? r[0].name : void 0);
    return e.toStep(i, a === void 0 ? {} : { name: a });
  }));
}
function Zh({ sm: e, solid: t }) {
  return {
    tessellate: (n, o = {}) => {
      const { tolerance: s, angle: r } = fr(o);
      return X("mesh", () => e.scope(() => {
        const i = de(n).mesh(s, r), a = Float64Array.from(i.vertices), c = Uint32Array.from(i.triangles);
        return { positions: a, normals: lc(a, c), indices: c };
      }));
    },
    exportStl: (n, o = {}) => {
      const { tolerance: s, angle: r } = fr(o);
      return X("toStl", () => e.toStl(de(n), { tolerance: s, angle: r }));
    },
    exportStep: (n, o = {}) => Yh(e, n, o),
    importStep: (n) => ((typeof n != "string" || !n.length) && U("STEP input must be non-empty text."), X("fromStep", () => {
      const o = e.fromStep(n);
      if (Array.isArray(o) && o.length && o.every((s) => s instanceof e.Part)) {
        const s = o;
        return t("fromStep", s.length === 1 ? s[0] : e.fuse(s[0], ...s.slice(1)));
      }
      return t("fromStep", o);
    })),
    importStepBodies: (n, o = {}) => {
      const s = o.maxBodies ?? ta;
      return (!Number.isInteger(s) || s < 1) && U("maxBodies must be a positive whole number."), Bh(e, n, s);
    },
    importBrepBodies: (n, o = {}) => {
      const s = o.maxBodies ?? ta;
      return (!Number.isInteger(s) || s < 1) && U("maxBodies must be a positive whole number."), Vh(e, n, s);
    }
  };
}
async function qh(e = {}) {
  const t = await Th(e);
  e.guardSeconds !== void 0 && (e.guardSeconds >= 0 || U("guardSeconds must be 0 or more."), t.setGuardSeconds(e.guardSeconds)), t.setWarningHandler(ei);
  const n = xf(t);
  return {
    name: "@classcad/smlibwasm",
    version: t.version,
    licence: vh,
    profile: sh(t),
    ...Ah(n),
    ..._h(n),
    ...Ch(n),
    ...Oh(n),
    sheet: fh(n, fr),
    sheetMetal: wh(n),
    ...Dh(n),
    ...Zh(n),
    memory: () => {
      const o = t.memoryUsage();
      return { used: o.used, heap: o.heap, handles: o.handles };
    },
    scope: (o) => t.scope(o),
    setGuardSeconds: (o) => (Number(o) >= 0 || U("The guard must be 0 or more seconds."), t.setGuardSeconds(o)),
    guardSeconds: () => t.GUARD_SECONDS,
    ...ur !== void 0 ? { maxMemoryBytes: ur } : {}
  };
}
const Tc = "@crispcad/exact-kernel", Ac = "0.1.17", Ic = "smlib", kc = Object.freeze({ id: Ic, package: Tc, version: Ac }), Jh = 1e-6, Nc = (e, t) => e ? t && t.d < e.d - Jh ? t : e : t, Qh = (e, t) => e && { d: e.d, id: t + e.id, ...e.corner ? { corner: t + e.corner } : {} };
function Pc(e, t, n) {
  const o = n[0] - t[0], s = n[1] - t[1], r = o * o + s * s, i = r ? ((e[0] - t[0]) * o + (e[1] - t[1]) * s) / r : 0, a = Math.max(0, Math.min(1, i));
  return { d: Math.hypot(e[0] - t[0] - a * o, e[1] - t[1] - a * s), corner: a !== i || a === 0 || a === 1 };
}
function ed(e, t, n, o) {
  const [s, r] = t, i = n[0] - s, a = n[1] - r, c = o[0] - s, u = o[1] - r, f = 2 * (i * u - a * c);
  if (Math.abs(f) < 1e-12)
    return Pc(e, t, o);
  const l = s + (u * (i * i + a * a) - a * (c * c + u * u)) / f, h = r + (i * (c * c + u * u) - c * (i * i + a * a)) / f, d = Math.hypot(s - l, r - h), p = (x) => Math.atan2(x[1] - h, x[0] - l), m = (x) => (x % (2 * Math.PI) + 2 * Math.PI) % (2 * Math.PI), g = p(t), b = m(p(n) - g) < m(p(o) - g), M = (x) => m(b ? p(x) - g : g - p(x));
  return M(e) <= M(o) ? { d: Math.abs(Math.hypot(e[0] - l, e[1] - h) - d), corner: !1 } : { d: Math.min(Math.hypot(e[0] - t[0], e[1] - t[1]), Math.hypot(e[0] - o[0], e[1] - o[1])), corner: !0 };
}
const Dn = (e, t = "", n) => (o) => {
  let s;
  const r = e.length;
  for (let i = 0; i < r; i++) {
    const a = e[i], c = e[(i + 1) % r], u = n?.[i] ?? 0, { d: f, corner: l } = u ? ed(o, a, Za(e[i], e[(i + 1) % r], u), c) : Pc(o, a, c), h = Math.hypot(o[0] - a[0], o[1] - a[1]) <= Math.hypot(o[0] - c[0], o[1] - c[1]) ? i : (i + 1) % r;
    s = Nc(s, { d: f, id: `${t}${i}.${r}`, ...l ? { corner: `${t}${h}.${r}` } : {} });
  }
  return s;
}, hr = (e, t, n) => (o) => ({ d: Math.abs(Math.hypot(o[0] - e, o[1] - t) - n), id: "c" }), Qo = (e) => (t, n) => e.reduce((o, { source: s, prefix: r }) => Nc(o, Qh(s(t, n), r)), void 0);
function ys(e, t) {
  const n = e.profile, o = t;
  switch (n.kind) {
    case "rectangle": {
      const s = o(n.width) / 2, r = o(n.depth) / 2;
      return Dn([[-s, -r], [s, -r], [s, r], [-s, r]], "s");
    }
    case "circle":
      return hr(n.center?.[0] ?? 0, n.center?.[1] ?? 0, o(n.radius));
    case "outline":
      return Dn(n.points, "s", n.bulges);
    case "region":
      return Qo(n.loops.map((s, r) => ({ prefix: `l${r}.${n.loops.length}.`, source: s.kind === "circle" ? hr(o(s.center[0]), o(s.center[1]), o(s.radius)) : Dn(s.points, "s", s.bulges) })));
    default:
      return () => {
      };
  }
}
const _c = (e) => Dn(e, "s"), td = (e, t) => (n, o) => e([n[0] - t, n[1]], o && [[o[0][0] - t, o[0][1]], [o[1][0] - t, o[1][1]]]);
function Zn(e, t) {
  const n = (o, s, r) => {
    const i = Zn(o, t);
    return (a, c) => {
      const u = i(s(a), c && [s(c[0]), s(c[1])]);
      return u && { ...u, d: u.d * r };
    };
  };
  switch (e.kind) {
    case "polygon":
      return e.contours.length === 1 ? Dn(e.contours[0], "s") : Qo(e.contours.map((o, s) => ({ prefix: "", source: Dn(o, `s${s}.`) })));
    case "circle":
      return hr(0, 0, e.radius);
    case "rectangle": {
      const [o, s] = e.size, r = e.center ? -o / 2 : 0, i = e.center ? -s / 2 : 0;
      return Dn([[r, i], [r + o, i], [r + o, i + s], [r, i + s]], "s");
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
      const [o, s, r, i, a, c] = e.matrix, u = o * a - s * i;
      return n(e.profile, (f) => {
        const l = f[0] - r, h = f[1] - c;
        return [(a * l - s * h) / u, (o * h - i * l) / u];
      }, Math.sqrt(Math.abs(u)));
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
      return Qo(e.profiles.map((o, s) => ({ prefix: `p${s}.`, source: Zn(o, t) })));
    case "offset": {
      const o = Zn(e.profile, t), s = Math.abs(e.distance);
      return (r) => {
        const i = o(r);
        return i && { d: Math.abs(i.d - s), id: i.corner ? `v.${i.corner}` : `o.${i.id}` };
      };
    }
    case "hull": {
      const o = Qo(e.profiles.map((s, r) => ({ prefix: `p${r}.`, source: Zn(s, t) })));
      return (s, r) => {
        const i = o(s);
        if (i && i.d < 1e-5 || !r)
          return i;
        const a = t(e), [c, u] = r, f = a && [(a.min[0] + a.max[0]) / 2, (a.min[1] + a.max[1]) / 2], l = r.map((h) => {
          const d = o(h);
          return d?.corner ?? d?.id ?? "";
        });
        return f && (u[0] - c[0]) * (f[1] - c[1]) - (u[1] - c[1]) * (f[0] - c[0]) < 0 && l.reverse(), { d: 0, id: `h${uo(l.join("+")).slice(0, 8)}` };
      };
    }
    default:
      return () => {
      };
  }
}
const Cc = (e, t) => e.localeCompare(t, "en", { numeric: !0 }), nd = (e) => e.length === 2 ? e[0].map((t, n) => (t + e[1][n]) / 2) : e[Math.floor(e.length / 2)], Xn = (e) => Math.round(e * 1e5) / 1e5 + 0;
function fo(e, t, n, o, s = "") {
  const r = n.faces.map(o), i = ti(n), a = n.faces.map((c, u) => u).filter((c) => !r[c]).sort((c, u) => dr(i[c], i[u]) || n.faces[c].area - n.faces[u].area);
  return a.forEach((c, u) => {
    r[c] = `w${u}.${a.length}`;
  }), e.nameFaces(t, r.map((c) => s + c));
}
const dr = (e, t) => Xn(e[0]) - Xn(t[0]) || Xn(e[1]) - Xn(t[1]) || Xn(e[2]) - Xn(t[2]);
function ti(e) {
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
function _o(e, t, n, o = "") {
  const s = e.topology(t), r = s.edges.reduce((c, u) => u.points.reduce((f, l) => Math.max(f, Math.abs(l[0]), Math.abs(l[1]), Math.abs(l[2])), c), 1), i = (c) => Math.abs(c[2]) < 1e-7 * r, a = s.faces.map(() => []);
  for (const c of s.edges) {
    if (!c.points.every(i))
      continue;
    const u = nd(c.points), f = c.points[0], l = c.points.at(-1), h = n([u[0], u[1]], [[f[0], f[1]], [l[0], l[1]]]);
    if (h && h.d < 1e-4 * r)
      for (const d of c.faces)
        a[d].push(h.id);
  }
  return fo(e, t, s, (c) => c.surface === "plane" && Math.abs(c.normal[2]) > 1 - 1e-9 ? i(c.point) ? "b" : "t" : [...new Set(a[c.index])].sort(Cc)[0], o);
}
function pr(e, t, n, o, s = "") {
  const r = e.topology(t), i = o ? -1 : 1;
  return fo(e, t, r, (a) => {
    const [c, u, f] = a.point;
    return a.surface === "plane" && Math.abs(a.normal[2]) < 1e-9 && Math.abs(c * a.normal[0] + u * a.normal[1]) < 1e-6 * Math.max(1, Math.hypot(c, u)) ? Math.abs(u) < 1e-6 * Math.max(1, Math.abs(c)) && c * i > 0 ? "b" : "t" : n([i * Math.hypot(c, u), f])?.id;
  }, s);
}
const Oc = (e, t, n = "") => {
  const { faces: o } = e.topology(t);
  return e.nameFaces(t, o.map((s) => `${n}${s.index}.${o.length}`));
}, mr = (e, t) => [e[1] * t[2] - e[2] * t[1], e[2] * t[0] - e[0] * t[2], e[0] * t[1] - e[1] * t[0]], Co = (e, t) => e.map((n, o) => n - t[o]), on = (e, t) => e[0] * t[0] + e[1] * t[1] + e[2] * t[2];
function od(e, t, n, o, s = "") {
  const r = e.topology(t), i = n.reduce((l, h) => Math.max(l, ...h.map(Math.abs)), 1), a = 1e-6 * i, c = o.map((l) => {
    let h = [0, 0, 0];
    for (let p = 0; p < l.length; p++) {
      const m = n[l[p]], g = n[l[(p + 1) % l.length]], b = mr(m, g);
      h = h.map((M, x) => M + b[x]);
    }
    const d = Math.hypot(...h) || 1;
    return { normal: h.map((p) => p / d), offset: on(h.map((p) => p / d), n[l[0]]) };
  }), u = o.map((l, h) => h), f = (l) => u[l] === l ? l : u[l] = f(u[l]);
  if (r.faces.length !== o.length) {
    const l = /* @__PURE__ */ new Map();
    o.forEach((h, d) => h.forEach((p, m) => {
      const g = h[(m + 1) % h.length], b = p < g ? `${p},${g}` : `${g},${p}`, M = l.get(b);
      if (M === void 0)
        l.set(b, d);
      else if (on(c[d].normal, c[M].normal) > 1 - 1e-9 && Math.abs(c[d].offset - c[M].offset) < a) {
        const [x, w] = [f(d), f(M)].sort((y, A) => y - A);
        u[w] = x;
      }
    }));
  }
  return fo(e, t, r, (l) => {
    let h = -1, d = 1 / 0;
    return o.forEach((p, m) => {
      const { normal: g, offset: b } = c[m];
      if (on(g, l.normal) < 1 - 1e-6 || Math.abs(on(g, l.point) - b) > a)
        return;
      let M = 0;
      for (let x = 0; x < p.length; x++) {
        const w = n[p[x]], y = n[p[(x + 1) % p.length]], A = Co(y, w);
        M = Math.max(M, -on(mr(A, Co(l.point, w)), g) / (Math.hypot(...A) || 1));
      }
      M < d - a && (d = M, h = m);
    }), h < 0 ? void 0 : `p${f(h)}.${o.length}`;
  }, s);
}
function sd(e, t, n, o = "") {
  const s = n.reduce((r, i) => Math.max(r, ...i.map(Math.abs)), 1);
  return fo(e, t, e.topology(t), (r) => {
    const i = n.flatMap((a, c) => Math.abs(on(Co(a, r.point), r.normal)) < 1e-6 * s ? [c] : []);
    return i.length > 2 ? `h${uo(i.join()).slice(0, 8)}` : void 0;
  }, o);
}
function ra(e, t, n, o = "") {
  const s = e.topology(t), r = n.flat().reduce((u, f) => Math.max(u, ...f.map(Math.abs)), 1), i = (u, f) => Math.hypot(u[0] - f[0], u[1] - f[1], u[2] - f[2]) < 1e-5 * r, a = s.faces.map(() => []);
  for (const u of s.edges) {
    const f = u.points[0], l = u.points.at(-1);
    n.forEach((h, d) => h.forEach((p, m) => {
      const g = h[0][2], b = (w) => [w[0], w[1], g], M = b(p), x = b(h[(m + 1) % h.length]);
      if (i(f, M) && i(l, x) || i(f, x) && i(l, M))
        for (const w of u.faces)
          a[w].push(`l${d}.${m}.${h.length}`);
    }));
  }
  const c = n[0][0][2];
  return fo(e, t, s, (u) => {
    const f = u.point[2];
    return u.surface === "plane" && Math.abs(u.normal[2]) > 1 - 1e-9 ? Math.abs(f - c) < 1e-5 * r ? "b" : "t" : [...new Set(a[u.index])].sort(Cc)[0];
  }, o);
}
function rd(e, t, n = "") {
  const o = e.topology(t), { min: s, max: r } = e.bbox(t), i = ti(o);
  return fo(e, t, o, (a) => "n" + [0, 1, 2].map((c) => {
    const u = (i[a.index][c] - (s[c] + r[c]) / 2) / ((r[c] - s[c]) / 2);
    return u > 0.2 ? "p" : u < -0.2 ? "m" : "o";
  }).join(""), n);
}
const ni = (e) => e.kind === "hull" ? [] : "shapes" in e ? e.shapes : "shape" in e ? [e.shape] : [];
function id(e) {
  const t = /* @__PURE__ */ new Map(), n = /* @__PURE__ */ new Map(), o = (s, r, i) => {
    const a = ni(s), c = `${r}>${Jl(s, !a.length) ?? s.kind}`;
    if (a.length)
      return a.forEach((l, h) => o(l, c, `${i}/${h}`));
    const u = uo(c).slice(0, 10), f = t.get(u);
    n.set(i, u), f ? f.push(i) : t.set(u, [i]);
  };
  return o(e, "", ""), {
    origins: /* @__PURE__ */ new Map(),
    prefix(s) {
      const r = n.get(s), i = t.get(r);
      return r + (i.length > 1 ? `x${i.indexOf(s)}.${i.length}` : "") + ".";
    }
  };
}
function ad(e, t, n, o, s, r) {
  const i = e.topology(t), a = i.faces.filter((l) => !l.name);
  if (!a.length || a.length > 2e3)
    return t;
  const c = i.faces.map(() => null);
  if (s === "shell") {
    const l = e.topology(n).faces.filter((m) => On(m.name)), h = 1e-5 * Math.max(1, r), d = (m, g) => Math.abs(on(m, g)) / (Math.hypot(...m) * Math.hypot(...g) || 1) > 1 - 1e-9, p = (m, g) => {
      if (m.surface !== g.surface)
        return !1;
      if (m.surface === "plane")
        return on(m.normal, g.normal) < -1 + 1e-9 && Math.abs(Math.abs(on(Co(g.point, m.point), m.normal)) - r) < h;
      if (!m.axis || !g.axis || m.radius === void 0 || g.radius === void 0 || Math.abs(Math.abs(m.radius - g.radius) - r) > h)
        return !1;
      const b = Co(g.axis.origin, m.axis.origin);
      return m.surface === "cylinder" ? d(m.axis.direction, g.axis.direction) && Math.hypot(...mr(b, m.axis.direction)) < h * Math.hypot(...m.axis.direction) : (m.surface === "sphere" || m.surface === "torus" && d(m.axis.direction, g.axis.direction)) && Math.hypot(...b) < h;
    };
    for (const m of a) {
      const g = l.filter((b) => p(b, m));
      g.length === 1 && (c[m.index] = nr(o, "along", [g[0].name]));
    }
  } else {
    const l = i.faces.map(() => /* @__PURE__ */ new Set());
    for (const h of i.edges)
      if (h.faces.length === 2) {
        const [d, p] = h.faces;
        for (const [m, g] of [[d, p], [p, d]]) {
          const b = i.faces[g].name;
          On(b) && l[m].add(b);
        }
      }
    for (const h of a)
      l[h.index].size > 1 && (c[h.index] = nr(o, "between", [...l[h.index]]));
  }
  const u = /* @__PURE__ */ new Map();
  for (const l of c)
    l && u.set(l, (u.get(l) ?? 0) + 1);
  const f = c.map((l) => l && u.get(l) === 1 && l.length <= Ya && On(l) ? l : null);
  return f.some(Boolean) ? e.nameFaces(t, f) : t;
}
function Fc(e) {
  const t = ti(e), n = e.faces.map((a, c) => c).filter((a) => !e.faces[a].name).sort((a, c) => dr(t[a], t[c])), o = e.faces.map((a, c) => a.name ?? `w${n.indexOf(c)}.${n.length}`), s = /* @__PURE__ */ new Map();
  o.forEach((a, c) => {
    const u = s.get(a);
    u ? u.push(c) : s.set(a, [c]);
  });
  const r = [...o];
  if ([...s.values()].every((a) => a.length === 1))
    return r;
  const i = e.faces.map(() => /* @__PURE__ */ new Set());
  for (const a of e.edges)
    if (a.faces.length === 2) {
      const [c, u] = a.faces;
      c !== u && (i[c].add(o[u]), i[u].add(o[c]));
    }
  for (const a of s.values()) {
    if (a.length === 1)
      continue;
    const c = a.map((f) => uo([...i[f]].sort().join("&")).slice(0, 8)), u = /* @__PURE__ */ new Map();
    a.forEach((f, l) => {
      const h = u.get(c[l]);
      h ? h.push(f) : u.set(c[l], [f]);
    });
    for (const [f, l] of u)
      l.length === 1 ? r[l[0]] += `~${f}` : [...l].sort((h, d) => dr(t[h], t[d]) || e.faces[h].area - e.faces[d].area).forEach((h, d) => {
        r[h] += `~${f}~w${d}.${l.length}`;
      });
  }
  return r;
}
function Dc(e) {
  return !["extrude", "profile-extrude", "union", "intersect", "hull", "repeat"].includes(e.kind) && ni(e).every(Dc);
}
const gr = 16, br = 2048, Qe = (e) => {
  throw new z("unsupported", e);
}, Un = (e) => {
  throw new z("invalid-input", e);
};
function _n(e, t) {
  t < gr && Qe(`${e} with ${t} segments is ambiguous for an exact kernel (a polygon or a circle?); use ${gr}+ segments for a true circle, or polygon2d/polyhedron for a polygonal shape.`);
}
const cd = [1, 0, 0, 0, 0, 1, 0, 0, 0, 0, 1, 0], yr = (e, t) => {
  const n = [];
  for (let o = 0; o < 3; o++)
    for (let s = 0; s < 4; s++)
      n.push(e[o * 4] * t[s] + e[o * 4 + 1] * t[4 + s] + e[o * 4 + 2] * t[8 + s] + (s === 3 ? e[o * 4 + 3] : 0));
  return n;
}, Hn = (e, t) => [0, 1, 2].map((n) => e[n * 4] * t[0] + e[n * 4 + 1] * t[1] + e[n * 4 + 2] * t[2] + e[n * 4 + 3]), ia = (e) => [1, 0, 0, e[0], 0, 1, 0, e[1], 0, 0, 1, e[2]], ld = (e) => [e[0], 0, 0, 0, 0, e[1], 0, 0, 0, 0, e[2], 0];
function es(e, t) {
  const n = Math.hypot(...e);
  n > 0 || Un("Rotation axis must be non-zero.");
  const [o, s, r] = e.map((f) => f / n), i = t * Math.PI / 180, a = Math.cos(i), c = Math.sin(i), u = 1 - a;
  return [u * o * o + a, u * o * s - c * r, u * o * r + c * s, 0, u * o * s + c * r, u * s * s + a, u * s * r - c * o, 0, u * o * r - c * s, u * s * r + c * o, u * r * r + a, 0];
}
const ud = (e) => yr(es([0, 0, 1], e[2]), yr(es([0, 1, 0], e[1]), es([1, 0, 0], e[0])));
function fd(e) {
  const t = Math.hypot(...e);
  t > 0 || Un("Mirror normal must be non-zero.");
  const [n, o, s] = e.map((r) => r / t);
  return [1 - 2 * n * n, -2 * n * o, -2 * n * s, 0, -2 * n * o, 1 - 2 * o * o, -2 * o * s, 0, -2 * n * s, -2 * o * s, 1 - 2 * s * s, 0];
}
function hd(e) {
  const [t, n, o, , s, r, i, , a, c, u] = e, f = Math.max(-1, Math.min(1, (t + r + u - 1) / 2)), l = Math.acos(f);
  if (l < 1e-15)
    return null;
  let h = [c - i, o - a, s - n];
  return Math.hypot(...h) < 1e-9 && (h = [[t + 1, s, a], [n, r + 1, c], [o, i, u + 1]].reduce((p, m) => Math.hypot(...m) > Math.hypot(...p) ? m : p)), { axis: h, degrees: l * 180 / Math.PI };
}
function dd(e) {
  const t = [0, 1, 2].map((i) => [e[i], e[4 + i], e[8 + i]]), n = t.map((i) => Math.hypot(...i));
  n.some((i) => !(i > 1e-12)) && Un("Affine matrix is singular.");
  for (const [i, a] of [[0, 1], [0, 2], [1, 2]]) {
    const c = t[i][0] * t[a][0] + t[i][1] * t[a][1] + t[i][2] * t[a][2];
    Math.abs(c) > 1e-9 * n[i] * n[a] && Qe("Affine transforms with shear (non-orthogonal columns) have no exact B-rep lowering here.");
  }
  const o = t[0][0] * (t[1][1] * t[2][2] - t[1][2] * t[2][1]) - t[1][0] * (t[0][1] * t[2][2] - t[0][2] * t[2][1]) + t[2][0] * (t[0][1] * t[1][2] - t[0][2] * t[1][1]), s = [n[0], n[1], o < 0 ? -n[2] : n[2]], r = [0, 1, 2].flatMap((i) => [e[i * 4] / s[0], e[i * 4 + 1] / s[1], e[i * 4 + 2] / s[2], 0]);
  return { scale: s, rotation: r, translate: [e[3], e[7], e[11]] };
}
function Rc(e, t, n, o) {
  const s = e.map((i, a) => {
    if (!i)
      return 0;
    const c = o[a] - n[a];
    return c < 1e-12 && Un("Cannot resize a degenerate shape."), i / c;
  }), r = Math.max(...s) || 1;
  return s.map((i, a) => e[a] ? i : t?.[a] ? r : 1);
}
function Wt(e, t) {
  switch (t.kind) {
    case "empty":
      return null;
    case "polygon":
      return e.profile.polygon(t.contours);
    case "circle":
      return _n("circle2d", t.segments), e.profile.circle(t.radius);
    case "rectangle":
      return e.profile.rectangle(t.size[0], t.size[1], t.center);
    case "move": {
      const n = Wt(e, t.profile);
      return n && e.profile.translate(n, t.vector);
    }
    case "rotate": {
      const n = Wt(e, t.profile);
      return n && e.profile.rotate(n, t.angle);
    }
    case "scale": {
      const n = Wt(e, t.profile);
      return n && e.profile.scale(n, t.vector);
    }
    case "affine": {
      const n = Wt(e, t.profile);
      if (!n)
        return null;
      const [o, s, r, i, a, c] = t.matrix, u = Math.hypot(o, i), f = Math.hypot(s, a);
      u > 1e-12 && f > 1e-12 || Un("2D affine matrix is singular."), Math.abs(o * s + i * a) > 1e-9 * u * f && Qe("2D affine transforms with shear have no exact lowering here.");
      const l = o * a - s * i;
      return e.profile.translate(e.profile.rotate(e.profile.scale(n, [u, l < 0 ? -f : f]), Math.atan2(i, o) * 180 / Math.PI), [r, c]);
    }
    case "resize": {
      const n = Wt(e, t.profile);
      if (!n)
        return null;
      const o = e.profile.bounds(n), s = Rc(t.size, t.auto, o.min, o.max);
      return e.profile.scale(n, [s[0], s[1]]);
    }
    case "offset": {
      t.round && _n("offset2d", t.segments);
      const n = Wt(e, t.profile);
      return n && e.profile.offset(n, t.distance, t.round);
    }
    case "text":
      return Qe("text2d needs a font outline path, and the exact kernel package ships no font.");
    case "minkowski":
      return Qe("minkowski2d has no exact lowering (planar Minkowski sums of curved profiles are not exposed by this kernel adapter).");
    case "union":
    case "subtract":
    case "intersect":
    case "hull": {
      const n = t.profiles.map((r) => Wt(e, r)), o = n.filter((r) => r !== null);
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
      return Qe(`Profile '${t.kind}' has no exact lowering.`);
  }
}
function Yn(e) {
  switch (e.kind) {
    case "polygon":
      return e.contours.flat();
    case "rectangle": {
      const [t, n] = e.size, o = e.center ? -t / 2 : 0, s = e.center ? -n / 2 : 0;
      return [[o, s], [o + t, s], [o + t, s + n], [o, s + n]];
    }
    case "move":
      return Yn(e.profile).map(([t, n]) => [t + e.vector[0], n + e.vector[1]]);
    case "scale":
      return Yn(e.profile).map(([t, n]) => [t * e.vector[0], n * e.vector[1]]);
    case "rotate": {
      const t = e.angle * Math.PI / 180, n = Math.cos(t), o = Math.sin(t);
      return Yn(e.profile).map(([s, r]) => [n * s - o * r, o * s + n * r]);
    }
    case "affine": {
      const t = e.matrix;
      return Yn(e.profile).map(([n, o]) => [t[0] * n + t[1] * o + t[2], t[3] * n + t[4] * o + t[5]]);
    }
    case "union":
    case "hull":
      return e.profiles.flatMap(Yn);
    case "empty":
      return [];
    default:
      return Qe(`hull of an extruded '${e.kind}' profile has no exact lowering (only straight-edged profiles).`);
  }
}
function wr(e, t, n) {
  const o = (s, r) => wr(r, yr(t, s), n);
  switch (e.kind) {
    case "empty":
      return;
    case "union":
    case "hull":
      for (const s of e.shapes)
        wr(s, t, n);
      return;
    case "move":
      return o(ia(e.vector), e.shape);
    case "rotate":
      return o(ud(e.vector), e.shape);
    case "scale":
      return o(ld(e.vector), e.shape);
    case "mirror":
      return o(fd(e.vector), e.shape);
    case "axisRotate":
      return o(es(e.vector, e.angle), e.shape);
    case "affine":
      return o(e.matrix.slice(0, 12), e.shape);
    case "repeat":
      for (let s = 0; s < e.count; s++)
        o(ia(e.step.map((r) => r * s)), e.shape);
      return;
    case "box": {
      const [s, r, i] = e.size.map((a) => a / 2);
      for (const a of [-s, s])
        for (const c of [-r, r])
          for (const u of [-i, i])
            n.points.push(Hn(t, [a, c, u]));
      return;
    }
    case "polyhedron":
      for (const s of e.points)
        n.points.push(Hn(t, s));
      return;
    case "extrude":
      for (const [s, r] of e.points)
        for (const i of [0, e.height])
          n.points.push(Hn(t, [s, r, i]));
      return;
    case "profile-extrude": {
      e.twist !== 0 && Qe("hull of a twisted extrusion has no exact lowering.");
      for (const [s, r] of Yn(e.profile))
        n.points.push(Hn(t, [s, r, 0])), n.points.push(Hn(t, [s * e.scaleTop[0], r * e.scaleTop[1], e.height]));
      return;
    }
    case "sphere": {
      _n("sphere", e.segments);
      const s = [0, 1, 2].map((r) => Math.hypot(t[r], t[4 + r], t[8 + r]));
      Math.max(...s) - Math.min(...s) > 1e-12 * Math.max(...s) && Qe("hull of a non-uniformly scaled sphere (an ellipsoid) has no exact lowering."), n.spheres.push({ centre: Hn(t, [0, 0, 0]), radius: e.radius * s[0] });
      return;
    }
    default:
      Qe(`hull of '${e.kind}' has no exact lowering (supported: polyhedral solids, or equal spheres at the corners of a box).`);
  }
}
function pd(e, t, n) {
  const o = { points: [], spheres: [] };
  for (const p of t)
    wr(p, cd, o);
  if (o.points.length && o.spheres.length && Qe("hull mixing spheres and polyhedral solids has no exact lowering."), o.points.length) {
    const p = gc(o.points), m = e.polyhedron(p.points, p.faces);
    return n === void 0 ? m : sd(e, m, o.points, n);
  }
  if (!o.spheres.length)
    return null;
  const s = o.spheres[0].radius;
  o.spheres.some((p) => Math.abs(p.radius - s) > 1e-12 * s) && Qe("hull of spheres with different radii has no exact lowering.");
  const r = o.spheres.map((p) => p.centre), i = [0, 1, 2].map((p) => Math.min(...r.map((m) => m[p]))), a = [0, 1, 2].map((p) => Math.max(...r.map((m) => m[p]))), c = a.map((p, m) => p - i[m]), u = 1e-9 * Math.max(1, ...c);
  if (c.every((p) => p <= u))
    return e.translate(n === void 0 ? e.sphere(s) : Oc(e, e.sphere(s), n), i);
  const f = (p) => [p & 1 ? a[0] : i[0], p & 2 ? a[1] : i[1], p & 4 ? a[2] : i[2]];
  (![0, 1, 2, 3, 4, 5, 6, 7].every((p) => r.some((m) => m.every((g, b) => Math.abs(g - f(p)[b]) <= u))) || c.some((p) => p <= u)) && Qe("hull of spheres is lowered exactly only when the centres span an axis-aligned box (an all-edge fillet).");
  const h = e.box(c.map((p) => p + 2 * s)), d = e.fillet(h, s, "all");
  return e.translate(n === void 0 ? d : rd(e, d, n), i.map((p, m) => p + c[m] / 2));
}
function oi(e, t, n) {
  const o = e.profile.bounds(t), s = o.max[0] <= 0;
  o.min[0] < -1e-8 && !s && Un("Revolved profiles must stay on one side of the radial axis.");
  const r = Math.abs(n);
  r > 360 && Un("Revolution angle exceeds 360 degrees.");
  let i = e.revolve(s ? e.profile.scale(t, [-1, 1]) : t, n);
  return s && r !== 360 && (i = e.rotate(i, [0, 0, 1], 180)), i;
}
function md(e, t, n) {
  const { scale: o, rotation: s, translate: r } = dd(n);
  let i = o.every((c) => Math.abs(c - 1) < 1e-15) ? t : e.scale(t, o);
  const a = hd(s);
  return a && (i = e.rotate(i, a.axis, a.degrees)), r.some((c) => c !== 0) ? e.translate(i, r) : i;
}
function Is(e, t, n) {
  const o = n && ("names" in n ? n : { names: n, at: "", calls: "" }), s = o && `${o.calls}>${Mi(t) ?? ""}`, r = (f) => o && { names: o.names, at: `${o.at}/${f}`, calls: s }, i = (f, l = r(0)) => Is(e, f, l), a = o && ni(t).length === 0 ? o.names.prefix(o.at) : void 0, c = (f) => {
    if (a === void 0)
      return f;
    const { faces: l } = e.topology(f), h = uo(s);
    for (const d of l)
      o.names.origins.set(`${a}${d.index}.${l.length}`, `${h}.${d.index}/${l.length}`);
    return Oc(e, f, a);
  }, u = (f) => {
    const l = Wt(e, f);
    return l ? e.profile.bounds(l) : void 0;
  };
  switch (t.kind) {
    case "empty":
      return null;
    case "box":
      return c(e.box(t.size));
    case "cylinder":
      return _n("cylinder", t.segments), c(e.cylinder(t.radius, t.height));
    case "frustum":
      return _n("frustum", t.segments), c(e.cone(t.bottom, t.top, t.height));
    case "sphere":
      return _n("sphere", t.segments), c(e.sphere(t.radius));
    case "extrude": {
      const f = e.extrude(e.profile.polygon([t.points]), t.height);
      return a === void 0 ? f : _o(e, f, _c(t.points), a);
    }
    case "profile-extrude": {
      t.twist !== 0 && Qe("Twisted extrusions (extrudeProfile twist) have no exact lowering yet (would need a helical sweep)."), (t.scaleTop[0] !== 1 || t.scaleTop[1] !== 1) && Qe("Tapered extrusions (extrudeProfile top scale) have no exact lowering yet (would need a ruled loft).");
      const f = Wt(e, t.profile), l = f && e.extrude(f, t.height);
      return l && a !== void 0 ? _o(e, l, Zn(t.profile, u), a) : l;
    }
    case "revolve": {
      if (_n("revolve", t.segments), t.angle === 0)
        return null;
      const f = Wt(e, t.profile), l = f && oi(e, f, t.angle);
      return l && a !== void 0 ? pr(e, l, Zn(t.profile, u), e.profile.bounds(f).max[0] <= 0, a) : l;
    }
    case "polyhedron": {
      if (t.smooth) {
        const l = yd(e, t.smooth, t.closest);
        return a === void 0 ? l : ra(e, l, t.closest ?? t.smooth, a);
      }
      if (t.ruled) {
        const l = bd(e, t.closest ?? t.ruled, t.points, t.faces, t.closest ? "closest" : "authored");
        return a === void 0 ? l : ra(e, l, t.closest ?? t.ruled, a);
      }
      const f = (l) => a === void 0 ? l : od(e, l, t.points, t.faces, a);
      if (t.faces.length > br && Qe(`A polyhedron of ${t.faces.length} faces exceeds the exact faceted-solid budget (${br} faces).`), jf(t.points, t.faces)) {
        const l = gc(t.points);
        return f(e.polyhedron(l.points, l.faces));
      }
      return f(e.polyhedron(t.points, t.faces));
    }
    case "union":
    case "subtract":
    case "intersect": {
      const f = ([g, b]) => g.kind === "union" ? g.shapes.flatMap((M, x) => f([M, b && { names: b.names, at: `${b.at}/${x}`, calls: `${b.calls}>${Mi(g) ?? ""}` }])) : [[g, b]], l = t.shapes.map((g, b) => [g, r(b)]), d = (t.kind === "subtract" ? [l[0], ...l.slice(1).flatMap(f)] : l).map(([g, b]) => i(g, b)), p = d.filter((g) => g !== null);
      if (t.kind === "union")
        return p.length ? e.union(p[0], ...p.slice(1)) : null;
      if (t.kind === "intersect")
        return d.some((g) => g === null) || !p.length ? null : e.intersect(p[0], ...p.slice(1));
      if (!d[0])
        return null;
      const m = d.slice(1).filter((g) => g !== null);
      return m.length ? e.subtract(d[0], ...m) : d[0];
    }
    case "hull":
      return pd(e, t.shapes, a);
    case "minkowski":
      return Qe("minkowski has no exact lowering (a general Minkowski sum is not a B-rep operation of this adapter; use fillet/offset intent instead).");
    case "move": {
      const f = i(t.shape);
      return f && e.translate(f, t.vector);
    }
    case "rotate": {
      const f = i(t.shape);
      if (!f)
        return null;
      let l = f;
      for (const [h, d] of [[[1, 0, 0], t.vector[0]], [[0, 1, 0], t.vector[1]], [[0, 0, 1], t.vector[2]]])
        d && (l = e.rotate(l, h, d));
      return l;
    }
    case "scale": {
      const f = i(t.shape);
      return f && e.scale(f, t.vector);
    }
    case "mirror": {
      const f = i(t.shape);
      return f && e.mirror(f, t.vector);
    }
    case "axisRotate": {
      const f = i(t.shape);
      return f && (t.angle ? e.rotate(f, t.vector, t.angle) : f);
    }
    case "affine": {
      const f = i(t.shape);
      return f && md(e, f, t.matrix.slice(0, 12));
    }
    case "resize": {
      const f = i(t.shape);
      if (!f)
        return null;
      const l = e.bbox(f);
      return e.scale(f, Rc(t.vector, t.auto, l.min, l.max));
    }
    case "repeat": {
      const f = t.count >= 1 ? i(t.shape) : null;
      if (!f)
        return null;
      const l = o && e.topology(f).faces.map((p) => p.name);
      if (o)
        for (const p of l) {
          const m = p && o.names.origins.get(p);
          if (m)
            for (let g = 0; g < t.count; g++)
              o.names.origins.set(`${p}~${g}`, `${m}~${g}`);
        }
      const h = (p) => l ? e.nameFaces(f, l.map((m) => m && `${m}~${p}`)) : f, d = Array.from({ length: t.count }, (p, m) => m === 0 ? h(m) : e.translate(h(m), t.step.map((g) => g * m)));
      return d.length > 1 ? e.union(d[0], ...d.slice(1)) : d[0];
    }
    default:
      return Qe(`CAD Script '${t.kind}' has no exact lowering.`);
  }
}
function gd(e, t) {
  let n = 0;
  for (const o of t)
    for (let s = 1; s + 1 < o.length; s++) {
      const r = e[o[0]], i = e[o[s]], a = e[o[s + 1]];
      n += r[0] * (i[1] * a[2] - i[2] * a[1]) - r[1] * (i[0] * a[2] - i[2] * a[0]) + r[2] * (i[0] * a[1] - i[1] * a[0]);
    }
  return n / 6;
}
function bd(e, t, n, o, s = "authored") {
  const r = e.loft(t.map((c) => ({ profile: e.profile.polygon([c.map((u) => [u[0], u[1]])]), at: [0, 0, c[0][2]] })), s === "closest" ? { ruled: !0, pairing: s } : { ruled: !0 }), i = gd(n, o), a = e.volume(r);
  if (!(Math.abs(a - i) <= 1e-7 * Math.abs(i)))
    throw r.dispose(), new z("kernel-failure", `The ruled loft's volume ${a} differs from its faceted volume ${i}; the kernel did not keep the vertex correspondence.`);
  return r;
}
function yd(e, t, n) {
  const o = e.loft((n ?? t).map((i) => ({ profile: e.profile.polygon([i.map((a) => [a[0], a[1]])]), at: [0, 0, i[0][2]] })), n ? { ruled: !1, pairing: "closest" } : { ruled: !1 }), s = eu(tu(t)), r = e.volume(o);
  if (!(Math.abs(r - s) <= 1e-7 * Math.abs(s)))
    throw o.dispose(), new z("kernel-failure", `The smooth loft's volume ${r} differs from the volume ${s} of the surface CAD Script defines; the kernel built another surface.`);
  return o;
}
function wd(e, t) {
  let n;
  try {
    n = qa(t).shape;
  } catch (s) {
    throw s instanceof Ql ? new z("invalid-input", `CAD Script: ${s.message}`, { cause: s }) : s;
  }
  const o = e.scope(() => Is(e, n));
  if (!o)
    throw new z("invalid-input", "The program produces no solid.");
  if (!(e.volume(o) > 0))
    throw o.dispose(), new z("kernel-failure", "The exact result has no positive volume.");
  return o;
}
const xd = (e) => ({ version: 1, language: "brickwright-cad-script", source: e, parameters: {} }), zc = 8, Ut = (e, t, n) => (t.x - e.x) * (n.y - e.y) - (t.y - e.y) * (n.x - e.x), vo = (e, t) => e.x === t.x && e.y === t.y;
function Md(e, t) {
  let n = 0;
  for (let o = 0, s = t.length - 1; o < t.length; s = o++)
    n += e[2 * t[s]] * e[2 * t[o] + 1] - e[2 * t[o]] * e[2 * t[s] + 1];
  return n / 2;
}
function aa(e, t, n) {
  let o, s;
  for (const r of t) {
    const i = { i: r, x: e[2 * r], y: e[2 * r + 1], removed: !1 };
    o ? (s.next = i, i.prev = s) : o = i, s = i, n.push(i);
  }
  return s.next = o, o.prev = s, o;
}
function Gs(e, t) {
  const n = e.prev, o = e.next;
  return Ut(n, e, o) >= 0 ? Ut(e, o, t) > 0 && Ut(e, t, n) > 0 : !(Ut(e, n, t) > 0 && Ut(e, t, o) > 0);
}
function Lc(e, t, n, o, s) {
  const r = Ut(e, t, o), i = Ut(t, n, o), a = Ut(n, e, o);
  return s ? r > 0 && i > 0 && a > 0 : r >= 0 && i >= 0 && a >= 0;
}
function vd(e, t, n) {
  const o = { ...e }, s = { ...t }, r = e.next, i = t.prev;
  e.next = t, t.prev = e, o.next = r, r.prev = o, s.next = o, o.prev = s, i.next = s, s.prev = i, n.push(o, s);
}
function $d(e, t) {
  let n, o = 1 / 0, s = t;
  do {
    const u = s.next;
    if (s.y <= e.y && e.y < u.y || u.y <= e.y && e.y < s.y) {
      const f = s.y === e.y ? s.x : u.y === e.y ? u.x : s.x + (e.y - s.y) * (u.x - s.x) / (u.y - s.y);
      if (f === e.x)
        return;
      f > e.x && f < o && (o = f, n = s.y === e.y ? s : u.y === e.y ? u : s.x > u.x ? s : u);
    }
    s = u;
  } while (s !== t);
  if (!n)
    return;
  const r = { x: o, y: e.y };
  let i = n, a = -1 / 0, c = 1 / 0;
  if (n.x !== o || n.y !== e.y) {
    a = (n.x - e.x) / Math.hypot(n.x - e.x, n.y - e.y), c = Math.hypot(n.x - e.x, n.y - e.y);
    const [u, f, l] = Ut(e, r, n) > 0 ? [e, r, n] : [e, n, r];
    s = t;
    do {
      if (s !== n && !vo(s, n) && Lc(u, f, l, s, !1) && !(s.x === e.x && s.y === e.y)) {
        const h = Math.hypot(s.x - e.x, s.y - e.y), d = (s.x - e.x) / h;
        (d > a || d === a && h < c) && Gs(s, e) && (i = s, a = d, c = h);
      }
      s = s.next;
    } while (s !== t);
  }
  if (!Gs(i, e)) {
    s = t;
    do {
      if (vo(s, i) && Gs(s, e))
        return s;
      s = s.next;
    } while (s !== t);
    return;
  }
  return i;
}
function Bc(e, t) {
  if (!t.length || t.some(($) => $.length < 3))
    return null;
  const n = [], o = t.map(($) => Md(e, $));
  if (!(Math.abs(o[0]) > 0))
    return null;
  const s = t.map(($, E) => E === 0 == o[E] > 0 ? $ : [...$].reverse()), r = aa(e, s[0], n), i = s.slice(1).map(($) => {
    const E = aa(e, $, n);
    let T = E, N = E.next;
    for (; N !== E; )
      (N.x > T.x || N.x === T.x && N.y > T.y) && (T = N), N = N.next;
    return T;
  });
  i.sort(($, E) => E.x - $.x || E.y - $.y);
  for (const $ of i) {
    const E = $d($, r);
    if (!E)
      return null;
    vd(E, $, n);
  }
  let a = 1 / 0, c = 1 / 0, u = -1 / 0, f = -1 / 0;
  for (const $ of n)
    $.x < a && (a = $.x), $.y < c && (c = $.y), $.x > u && (u = $.x), $.y > f && (f = $.y);
  const l = Math.max(1, Math.min(1024, Math.ceil(Math.sqrt(n.length / 2)))), h = (u - a) / l || 1, d = (f - c) / l || 1, p = ($, E, T) => Math.min(l - 1, Math.max(0, Math.floor(($ - E) / T))), m = Array.from({ length: l * l }, () => []);
  for (const $ of n)
    m[p($.y, c, d) * l + p($.x, a, h)].push($);
  const g = ($, E) => {
    const T = $.prev, N = $.next, C = Ut(T, $, N);
    if (E ? C < 0 : C <= 0)
      return !1;
    const R = p(Math.min(T.x, $.x, N.x), a, h), O = p(Math.max(T.x, $.x, N.x), a, h), I = p(Math.min(T.y, $.y, N.y), c, d), k = p(Math.max(T.y, $.y, N.y), c, d);
    for (let _ = I; _ <= k; _++)
      for (let P = R; P <= O; P++)
        for (const F of m[_ * l + P])
          if (!(F.removed || F === T || F === $ || F === N || vo(F, T) || vo(F, $) || vo(F, N)) && Lc(T, $, N, F, !1))
            return !1;
    return !0;
  }, b = [];
  let M = r, x = M, w = !1, y = 0;
  {
    let $ = r;
    do
      y++, $ = $.next;
    while ($ !== r);
  }
  for (; y > 3; ) {
    if (g(M, w)) {
      b.push(M.prev.i, M.i, M.next.i), M.removed = !0, M.prev.next = M.next, M.next.prev = M.prev, y--, M = M.next, x = M, w = !1;
      continue;
    }
    if (M = M.next, M === x) {
      if (w)
        return null;
      w = !0;
    }
  }
  if (Ut(M.prev, M, M.next) < 0)
    return null;
  b.push(M.prev.i, M.i, M.next.i);
  const A = o.reduce(($, E, T) => $ + (T === 0 ? Math.abs(E) : -Math.abs(E)), 0);
  let S = 0;
  for (let $ = 0; $ < b.length; $ += 3) {
    const E = b[$], T = b[$ + 1], N = b[$ + 2];
    S += ((e[2 * T] - e[2 * E]) * (e[2 * N + 1] - e[2 * E + 1]) - (e[2 * T + 1] - e[2 * E + 1]) * (e[2 * N] - e[2 * E])) / 2;
  }
  return Math.abs(S - A) <= 1e-9 * Math.abs(o[0]) + 1e-12 ? b : null;
}
const Uc = (e) => {
  const t = e.part;
  return t && typeof t.faces == "function" ? t : void 0;
};
class no {
  constructor() {
    ke(this, "buckets", /* @__PURE__ */ new Map());
  }
  static hash(t, n, o) {
    return Math.imul(t | 0, 73856093) ^ Math.imul(n | 0, 19349663) ^ Math.imul(o | 0, 83492791) ^ Math.imul(Math.floor(t / 4294967296) | 0, 2654435761);
  }
  get(t, n, o) {
    const s = this.buckets.get(no.hash(t, n, o));
    if (s) {
      for (let r = 0; r < s.length; r += 4)
        if (s[r] === t && s[r + 1] === n && s[r + 2] === o)
          return s[r + 3];
    }
  }
  set(t, n, o, s) {
    const r = no.hash(t, n, o), i = this.buckets.get(r);
    i ? i.push(t, n, o, s) : this.buckets.set(r, [t, n, o, s]);
  }
}
const xn = (e, t) => e * 67108864 + t, Ts = class Ts {
  constructor() {
    ke(this, "positions", []);
    ke(this, "cells", new no());
  }
  add(t, n, o) {
    const s = Ts.Q, r = Math.round(t / s), i = Math.round(n / s), a = Math.round(o / s);
    let c = this.cells.get(r, i, a);
    if (c !== void 0)
      return c;
    const u = t / s - r, f = n / s - i, l = o / s - a, h = Math.abs(u) > 0.4 ? Math.sign(u) : 0, d = Math.abs(f) > 0.4 ? Math.sign(f) : 0, p = Math.abs(l) > 0.4 ? Math.sign(l) : 0;
    if (h || d || p) {
      for (const m of h ? [0, h] : [0])
        for (const g of d ? [0, d] : [0])
          for (const b of p ? [0, p] : [0])
            if (c = this.cells.get(r + m, i + g, a + b), c !== void 0)
              return this.cells.set(r, i, a, c), c;
    }
    return c = this.positions.length / 3, this.positions.push(t, n, o), this.cells.set(r, i, a, c), c;
  }
};
ke(Ts, "Q", 1e-6);
let xr = Ts;
function Ed(e) {
  const t = Uc(e);
  if (!t)
    return !1;
  for (const n of t.faces())
    if (n.geomType === "plane" && n.wires().length >= zc)
      return !0;
  return !1;
}
function $n(e, t, n) {
  const o = Uc(t);
  if (!o)
    return;
  const s = [...o.faces()], r = new xr(), i = [], a = n.faces ? [] : void 0, c = a ? new Map(s.map((b, M) => [b._identity(), M])) : void 0;
  let u = 0;
  const f = (b) => {
    if (a && c)
      for (u = c.get(b._identity()); a.length < i.length / 3; )
        a.push(u);
  }, l = /* @__PURE__ */ new Map(), h = (b) => {
    const M = new Uint32Array(b.vertices.length / 3);
    for (let y = 0; y < M.length; y++)
      M[y] = r.add(b.vertices[3 * y], b.vertices[3 * y + 1], b.vertices[3 * y + 2]);
    const x = /* @__PURE__ */ new Set(), w = [];
    for (let y = 0; y < b.triangles.length; y += 3) {
      const A = M[b.triangles[y]], S = M[b.triangles[y + 1]], $ = M[b.triangles[y + 2]];
      A === S || S === $ || $ === A || (i.push(A, S, $), x.add(xn(A, S)), x.add(xn(S, $)), x.add(xn($, A)));
    }
    for (const y of x) {
      const A = Math.floor(y / 67108864), S = y - A * 67108864;
      x.has(xn(S, A)) || w.push([A, S]);
    }
    return w;
  }, d = [], p = n.bands !== !1 ? Td(s, n) : /* @__PURE__ */ new Map();
  for (const b of s) {
    if (b.geomType === "plane") {
      d.push(b);
      continue;
    }
    l.set(b._identity(), h(p.get(b._identity()) ?? b.mesh(n.tolerance, n.angleDeg))), f(b);
  }
  const m = p.size;
  let g = 0;
  for (const b of d) {
    const M = Id(b, r, l), x = b.normalAt(), w = [x.x, x.y, x.z], y = Math.abs(w[0]) < 0.9 ? [1, 0, 0] : [0, 1, 0], A = ks(Rn(y, w)), S = Rn(w, A);
    let $ = null;
    if (M && M.length === b.wires().length) {
      const E = [...new Set(M.flat())], T = new Map(E.map((R, O) => [R, O])), N = new Float64Array(2 * E.length);
      E.forEach((R, O) => {
        const I = r.positions;
        N[2 * O] = I[3 * R] * A[0] + I[3 * R + 1] * A[1] + I[3 * R + 2] * A[2], N[2 * O + 1] = I[3 * R] * S[0] + I[3 * R + 1] * S[1] + I[3 * R + 2] * S[2];
      });
      const C = Bc(N, M.map((R) => R.map((O) => T.get(O))));
      C && ($ = C.map((R) => E[R]));
    }
    $ ? i.push(...$) : (g++, h(b.mesh(n.tolerance, n.angleDeg))), f(b);
  }
  return { positions: r.positions, indices: i, planar: d.length - g, planarFallbacks: g, bands: m, ...a ? { faceOf: a } : {} };
}
const Sd = (e, t) => `${Math.round(e.x * 1e6)},${Math.round(e.y * 1e6)},${Math.round(e.z * 1e6)},${Math.round(t * 1e6)}`, An = (e, t) => e[0] * t[0] + e[1] * t[1] + e[2] * t[2], Kn = (e, t) => [e[0] - t[0], e[1] - t[1], e[2] - t[2]];
function Td(e, t) {
  const n = /* @__PURE__ */ new Map();
  for (const s of e) {
    const r = s.geomType;
    if (r !== "cylinder" && r !== "cone" && r !== "torus" && r !== "revolution")
      continue;
    const i = [...s.edges()], a = s._identity();
    if (i.length !== 2)
      continue;
    const c = [], u = [], f = [];
    for (const h of i) {
      if (h.geomType !== "circle" || !h.isClosed)
        break;
      const d = [...h.faces()].filter((b) => b._identity() !== a);
      if (d.length !== 1)
        break;
      const p = h.arcCenter, m = h.normal, g = h.radius;
      if (!(g > 0))
        break;
      c.push({ center: [p.x, p.y, p.z], radius: g, normal: ks([m.x, m.y, m.z]) }), u.push(Sd(p, g)), f.push(d[0]);
    }
    if (c.length !== 2 || u[0] === u[1] || Math.abs(An(c[0].normal, c[1].normal)) < 1 - 1e-9)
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
    n.set(a, { face: s, id: a, keys: u, others: f, circles: c, samples: l });
  }
  const o = /* @__PURE__ */ new Map();
  for (; ; ) {
    for (let c = !0; c; ) {
      c = !1;
      for (const [u, f] of n)
        f.others.some((l) => l.geomType !== "plane" && !n.has(l._identity())) && (n.delete(u), c = !0);
    }
    const s = /* @__PURE__ */ new Map(), r = (c) => {
      let u = s.get(c) ?? c;
      for (; u !== (s.get(u) ?? u); )
        u = s.get(u);
      return s.set(c, u), u;
    };
    for (const c of n.values()) {
      const u = r(c.keys[0]), f = r(c.keys[1]);
      u !== f && s.set(u, f);
    }
    const i = /* @__PURE__ */ new Map();
    for (const c of n.values()) {
      const u = r(c.keys[0]), f = i.get(u);
      f ? f.push(c) : i.set(u, [c]);
    }
    const a = [];
    o.clear();
    for (const c of i.values()) {
      const u = Ad(c, t);
      if (u)
        for (const [f, l] of u)
          o.set(f, l);
      else
        a.push(...c.map((f) => f.id));
    }
    if (!a.length)
      return o;
    for (const c of a)
      n.delete(c);
  }
}
function Ad(e, t) {
  const n = e[0].circles[0].center, o = e[0].circles[0].normal, s = Math.max(1, ...e.flatMap((g) => g.circles.map((b) => b.radius))), r = (g) => {
    const b = Kn(g, n), M = An(b, o);
    return [Math.hypot(b[0] - M * o[0], b[1] - M * o[1], b[2] - M * o[2]), M];
  }, i = t.angleDeg * Math.PI / 180, a = /* @__PURE__ */ new Map();
  for (const g of e) {
    for (const _ of g.circles) {
      if (Math.abs(An(_.normal, o)) < 1 - 1e-9)
        return;
      const P = Kn(_.center, n), F = An(P, o);
      if (Math.hypot(P[0] - F * o[0], P[1] - F * o[1], P[2] - F * o[2]) > 1e-7 * s)
        return;
    }
    const [b, M] = [g.circles[0].radius, An(Kn(g.circles[0].center, n), o)], [x, w] = [g.circles[1].radius, An(Kn(g.circles[1].center, n), o)], y = 1e-6 * s, A = g.samples.map(r), [S, $] = A[0];
    let E;
    const T = x - b, N = w - M, C = S - b, R = $ - M, O = 2 * (T * R - N * C), I = Math.hypot(T, N);
    if (!(I > y))
      return;
    const k = Math.abs(O) / I <= 2 * y;
    if (k || g.face.geomType === "cylinder" || g.face.geomType === "cone") {
      if (!k)
        return;
      for (const [_, P] of A)
        if (Math.abs((_ - b) * N - (P - M) * T) / I > y)
          return;
      if (g.face.geomType === "cylinder" && (Math.abs(b - x) > y || Math.abs(g.face.radius - b) > y))
        return;
      E = [[b, M], [x, w]];
    } else {
      const _ = T * T + N * N, P = C * C + R * R, F = (R * _ - N * P) / O, D = (T * P - C * _) / O, B = b + F, H = M + D, V = Math.hypot(F, D);
      if (!(V > y) || !Number.isFinite(V))
        return;
      for (const [j, oe] of A)
        if (Math.abs(Math.hypot(j - B, oe - H) - V) > y)
          return;
      const G = (j, oe) => Math.atan2(oe - H, j - B), q = (j) => (j % (2 * Math.PI) + 2 * Math.PI) % (2 * Math.PI), Q = G(b, M);
      let ne = q(G(x, w) - Q);
      q(G(S, $) - Q) > ne && (ne -= 2 * Math.PI);
      for (const [j, oe] of A)
        if ((ne > 0 ? q(G(j, oe) - Q) : q(Q - G(j, oe))) > Math.abs(ne) + 1e-9)
          return;
      const ye = Math.min(i, 2 * Math.acos(Math.max(-1, 1 - t.tolerance / V))), L = Math.max(1, Math.ceil(Math.abs(ne) / ye - 1e-9));
      E = Array.from({ length: L + 1 }, (j, oe) => oe === 0 ? [b, M] : oe === L ? [x, w] : [B + V * Math.cos(Q + ne * oe / L), H + V * Math.sin(Q + ne * oe / L)]);
    }
    if (E.some(([_]) => !(_ > y)))
      return;
    a.set(g.id, E);
  }
  const c = [...a.values()].flat().map(([g]) => g), u = Math.max(8, Math.ceil(360 / t.angleDeg - 1e-9), ...c.map((g) => Math.ceil(Math.PI / Math.max(Math.acos(Math.max(-1, 1 - t.tolerance / g)), 1e-9))));
  if (u > 4096)
    return;
  const f = Math.abs(o[0]) < 0.9 ? [1, 0, 0] : [0, 1, 0], l = ks(Rn(f, o)), h = Rn(o, l), d = Array.from({ length: u }, (g, b) => Math.cos(2 * Math.PI * b / u)), p = Array.from({ length: u }, (g, b) => Math.sin(2 * Math.PI * b / u)), m = /* @__PURE__ */ new Map();
  for (const g of e) {
    const b = a.get(g.id), M = new Float64Array(3 * u * b.length);
    b.forEach(([I, k], _) => {
      for (let P = 0; P < u; P++)
        for (let F = 0; F < 3; F++)
          M[3 * (_ * u + P) + F] = n[F] + k * o[F] + I * (d[P] * l[F] + p[P] * h[F]);
    });
    const x = Math.floor((b.length - 1) / 2), w = x * u, y = w + 1, A = w + u + 1, S = (I) => [M[3 * I], M[3 * I + 1], M[3 * I + 2]], $ = S(w), E = S(y), T = S(A), N = [0, 1, 2].map((I) => ($[I] + E[I] + T[I]) / 3);
    let C;
    try {
      C = g.face.normalAt(N);
    } catch {
      return;
    }
    const R = An(Rn(Kn(E, $), Kn(T, $)), [C.x, C.y, C.z]);
    if (!R)
      return;
    const O = new Uint32Array(6 * u * (b.length - 1));
    for (let I = 0; I + 1 < b.length; I++)
      for (let k = 0; k < u; k++) {
        const _ = I * u + k, P = I * u + (k + 1) % u, F = _ + u, D = P + u;
        O.set(R > 0 ? [_, P, D, _, D, F] : [_, D, P, _, F, D], 6 * (I * u + k));
      }
    m.set(g.id, { vertices: M, triangles: O });
  }
  return m;
}
const Rn = (e, t) => [e[1] * t[2] - e[2] * t[1], e[2] * t[0] - e[0] * t[2], e[0] * t[1] - e[1] * t[0]], ks = (e) => {
  const t = Math.hypot(e[0], e[1], e[2]);
  return e.map((n) => n / t);
};
function Id(e, t, n) {
  const o = e._identity(), s = e.normalAt(), r = /* @__PURE__ */ new Set(), i = t.positions;
  let a;
  const c = /* @__PURE__ */ new Set();
  for (const y of e.edges()) {
    const A = [...y.faces()].filter(($) => $._identity() !== o);
    if (A.length !== 1)
      return;
    const S = A[0];
    if (S.geomType === "plane") {
      if (!(y._isStraight ? y._isStraight() : y.geomType === "line"))
        return;
      const $ = y.start, E = y.end, T = t.add($.x, $.y, $.z), N = t.add(E.x, E.y, E.z);
      a ?? (a = s.x * $.x + s.y * $.y + s.z * $.z), T !== N && r.add(T < N ? `${T},${N}` : `${N},${T}`);
    } else if (c.add(S._identity()), a === void 0) {
      const $ = y.start;
      a = s.x * $.x + s.y * $.y + s.z * $.z;
    }
  }
  if (a === void 0)
    return;
  const u = 2e-5 + 1e-9 * Math.abs(a), f = (y) => Math.abs(s.x * i[3 * y] + s.y * i[3 * y + 1] + s.z * i[3 * y + 2] - a) <= u;
  for (const y of c) {
    const A = n.get(y);
    if (!A)
      return;
    for (const [S, $] of A)
      f(S) && f($) && r.add(S < $ ? `${S},${$}` : `${$},${S}`);
  }
  const l = /* @__PURE__ */ new Map();
  for (const y of r) {
    const [A, S] = y.split(",").map(Number);
    for (const [$, E] of [[A, S], [S, A]]) {
      const T = l.get($);
      T ? T.push(E) : l.set($, [E]);
    }
  }
  for (const y of l.values())
    if (y.length !== 2)
      return;
  const h = [], d = /* @__PURE__ */ new Set();
  for (const y of l.keys()) {
    if (d.has(y))
      continue;
    const A = [y];
    d.add(y);
    let S = y, $ = l.get(y)[0];
    for (; $ !== y; ) {
      if (d.has($))
        return;
      A.push($), d.add($);
      const [E, T] = l.get($), N = E === S ? T : E;
      S = $, $ = N;
    }
    if (A.length < 3)
      return;
    h.push(A);
  }
  const p = Math.abs(s.x) < 0.9 ? [1, 0, 0] : [0, 1, 0], m = [s.x, s.y, s.z], g = ks(Rn(p, m)), b = Rn(m, g), M = (y) => {
    let A = 0;
    for (let S = 0, $ = y.length - 1; S < y.length; $ = S++) {
      const E = y[$], T = y[S], N = i[3 * E] * g[0] + i[3 * E + 1] * g[1] + i[3 * E + 2] * g[2], C = i[3 * E] * b[0] + i[3 * E + 1] * b[1] + i[3 * E + 2] * b[2], R = i[3 * T] * g[0] + i[3 * T + 1] * g[1] + i[3 * T + 2] * g[2], O = i[3 * T] * b[0] + i[3 * T + 1] * b[1] + i[3 * T + 2] * b[2];
      A += N * O - R * C;
    }
    return Math.abs(A);
  }, x = h.map(M), w = x.indexOf(Math.max(...x));
  return [h[w], ...h.filter((y, A) => A !== w)];
}
const js = (e) => {
  const t = Math.round(e * 1e6) / 1e6;
  return Object.is(t, -0) ? 0 : t;
};
function Mr(e, t) {
  const n = [], o = [], s = new no(), r = new Uint32Array(e.positions.length / 3);
  for (let a = 0; a < r.length; a++) {
    const c = Math.round(e.positions[3 * a] * 1e6), u = Math.round(e.positions[3 * a + 1] * 1e6), f = Math.round(e.positions[3 * a + 2] * 1e6);
    let l = s.get(c, u, f);
    l === void 0 && (l = n.length / 3, s.set(c, u, f, l), n.push(js(e.positions[3 * a]), js(e.positions[3 * a + 1]), js(e.positions[3 * a + 2]))), r[a] = l;
  }
  const i = /* @__PURE__ */ new Map();
  for (let a = 0; a < e.indices.length; a += 3) {
    const c = r[e.indices[a]], u = r[e.indices[a + 1]], f = r[e.indices[a + 2]];
    if (!(c === u || u === f || f === c)) {
      o.push(c, u, f);
      for (const l of [xn(c, u), xn(u, f), xn(f, c)])
        i.set(l, (i.get(l) ?? 0) + 1);
    }
  }
  for (const [a, c] of i) {
    const u = Math.floor(a / 67108864), f = a - u * 67108864;
    if (c !== 1 || i.get(xn(f, u)) !== 1)
      throw new z("kernel-failure", v`${t}: the exact tessellation is not a closed surface, so it cannot be displayed.`);
  }
  if (n.length > Ja || o.length > Qa)
    throw new z("unsupported", v`${t}: the exact display mesh exceeds 250000 vertices or 500000 triangles.`);
  if (o.length < 12)
    throw new z("kernel-failure", v`${t}: the exact result has no displayable solid.`);
  return { positions: n, indices: o };
}
function an(e, t, n, o = Gr) {
  if (Ed(t))
    for (const s of [!0, !1])
      try {
        const r = $n(e, t, { ...o, bands: s });
        if (!r)
          break;
        if (r.bands && r.planarFallbacks)
          continue;
        return Mr(r, n);
      } catch (r) {
        if (r instanceof z && r.code === "unsupported")
          throw r;
      }
  return Mr(e.tessellate(t, o), n);
}
function Oo({ positions: e, indices: t }) {
  let n = 0;
  for (let o = 0; o < t.length; o += 3) {
    const [s, r, i] = [3 * t[o], 3 * t[o + 1], 3 * t[o + 2]];
    n += e[s] * (e[r + 1] * e[i + 2] - e[r + 2] * e[i + 1]) - e[s + 1] * (e[r] * e[i + 2] - e[r + 2] * e[i]) + e[s + 2] * (e[r] * e[i + 1] - e[r + 1] * e[i]);
  }
  return n / 6;
}
const Qn = 1048576, si = 4, Gc = Object.freeze({ maxFeatureEdges: 400, maxShellFaces: 160, maxMemoryBytes: 512 * Qn, recycleAboveBytes: 192 * Qn, requestTimeoutMs: 6e4, maxStepImportBytes: 4 * Qn }), kd = Object.freeze({ maxFeatureEdges: 1e3, maxShellFaces: 500, maxMemoryBytes: 2048 * Qn, recycleAboveBytes: 512 * Qn, requestTimeoutMs: 12e4, maxStepImportBytes: 16 * Qn }), Nd = Object.freeze({ maxFeatureEdges: 1 / 0, maxShellFaces: 1 / 0, maxMemoryBytes: 1 / 0, recycleAboveBytes: 1 / 0, requestTimeoutMs: 1 / 0, maxStepImportBytes: 1 / 0 });
function Pd(e, t = Gc) {
  const n = { ...t };
  for (const o of Object.keys(t)) {
    const s = e?.[o];
    typeof s == "number" && s > 0 && (n[o] = s);
  }
  return Object.freeze(n);
}
function jc(e) {
  const t = e.requestTimeoutMs;
  return Number.isFinite(t) && t > 0 ? Math.max(1, Math.floor(t / 2e3)) : void 0;
}
function Vc(e) {
  const t = jc(e);
  return { ...Number.isFinite(e.maxMemoryBytes) && e.maxMemoryBytes > 0 ? { maxMemoryBytes: e.maxMemoryBytes } : {}, ...t !== void 0 ? { guardSeconds: t } : {} };
}
const _d = (e) => {
  const t = e.part;
  return t && typeof t.faces == "function" ? t : void 0;
};
function Cd(e, t) {
  const [n, o, s] = t.faceNormal, r = Math.hypot(n, o, s);
  if (!(r > 0))
    return;
  const i = [n / r, o / r, s / r], a = e.filter((u) => {
    if (u.isPlanar === !1 || u.isPlanar === void 0 && u.geomType !== "plane")
      return !1;
    const f = u.normalAt();
    return f.x * i[0] + f.y * i[1] + f.z * i[2] > 1 - 1e-9;
  });
  if (!t.outermost)
    return a.length === 1 ? a[0] : void 0;
  const c = (u) => {
    const f = u.center?.();
    return f ? f.x * i[0] + f.y * i[1] + f.z * i[2] : 0;
  };
  return a.sort((u, f) => c(f) - c(u))[0];
}
function Xc(e, t, n = "all") {
  const o = _d(e);
  if (!o)
    return;
  const s = [...o.faces()];
  let r;
  if (t !== "shell" && t !== "draft" && n !== "all" && "edgeIndices" in n) {
    if (!o.edges)
      return;
    const c = [...o.edges()];
    r = n.edgeIndices.map((u) => c[u]).filter(Boolean);
  } else if (t !== "shell" && t !== "draft" && n !== "all") {
    const c = Cd(s, n);
    if (!c)
      return { edges: 0, curvedEdges: 0, faces: s.length, weightedEdges: 0 };
    r = c.edges();
  } else if (o.edges)
    r = o.edges();
  else {
    const c = /* @__PURE__ */ new Map();
    let u = 0;
    for (const f of s)
      for (const l of f.edges())
        c.set(l._identity?.() ?? String(u++), l);
    r = c.values();
  }
  let i = 0, a = 0;
  for (const c of r)
    i++, c.geomType !== "line" && a++;
  return { edges: i, curvedEdges: a, faces: s.length, weightedEdges: i - a + si * a };
}
function Hc(e, t, n, o) {
  if (!Number.isFinite(o.maxFeatureEdges) && !Number.isFinite(o.maxShellFaces))
    return;
  const s = Xc(e, t, n);
  if (s) {
    if (t === "shell") {
      if (s.faces > o.maxShellFaces)
        throw new z("unsupported", v`Shelling a body with ${s.faces} faces is too much for the exact kernel on this device, which allows ${o.maxShellFaces}. Shell a simpler body, or add the holes after shelling.`);
    } else if (t === "draft") {
      if (s.faces > o.maxShellFaces)
        throw new z("unsupported", v`Drafting a body with ${s.faces} faces is too much for the exact kernel on this device, which allows ${o.maxShellFaces}. Draft a simpler body, or add the details after the draft. The model was not changed.`);
    } else if (s.weightedEdges > o.maxFeatureEdges) {
      const r = Math.floor(o.maxFeatureEdges / si), i = o.maxFeatureEdges;
      throw new z("unsupported", t === "fillet" ? v`Rounding ${s.edges} edges (${s.curvedEdges} of them curved) at once is too much for the exact kernel on this device, which allows about ${r} curved or ${i} straight edges per feature. Choose a face with fewer edges.` : v`Beveling ${s.edges} edges (${s.curvedEdges} of them curved) at once is too much for the exact kernel on this device, which allows about ${r} curved or ${i} straight edges per feature. Choose a face with fewer edges.`);
    }
    return s;
  }
}
const Xt = (e, t) => e[0] * t[0] + e[1] * t[1] + e[2] * t[2], Nt = (e, t) => [e[1] * t[2] - e[2] * t[1], e[2] * t[0] - e[0] * t[2], e[0] * t[1] - e[1] * t[0]], ft = (e, t) => [e[0] - t[0], e[1] - t[1], e[2] - t[2]], Gt = (e) => Math.hypot(e[0], e[1], e[2]), yn = (e, t) => [0, 1, 2].map((n) => e.r[n][0] * t[0] + e.r[n][1] * t[1] + e.r[n][2] * t[2] + e.t[n]), oo = (e, t) => [0, 1, 2].map((n) => e.r[n][0] * t[0] + e.r[n][1] * t[1] + e.r[n][2] * t[2]), ca = (e, t) => ({ r: [0, 1, 2].map((n) => [0, 1, 2].map((o) => e.r[n][0] * t.r[0][o] + e.r[n][1] * t.r[1][o] + e.r[n][2] * t.r[2][o])), t: yn(e, t.t) }), la = (e) => {
  const t = [0, 1, 2].map((o) => [0, 1, 2].map((s) => e.r[s][o])), n = [0, 1, 2].map((o) => -(t[o][0] * e.t[0] + t[o][1] * e.t[1] + t[o][2] * e.t[2]));
  return { r: t, t: n };
}, ts = { r: [[1, 0, 0], [0, 1, 0], [0, 0, 1]], t: [0, 0, 0] };
function Od(e) {
  const { o: t, u: n, v: o } = e.flat, { origin: s, u: r, v: i } = e.frame, a = [0, 1, 2].map((h) => r[h] * n[0] + i[h] * o[0]), c = [0, 1, 2].map((h) => r[h] * n[1] + i[h] * o[1]), u = Nt(a, c), f = [0, 1, 2].map((h) => [a[h], c[h], u[h]]), l = oo({ r: f }, [t[0], t[1], 0]);
  return { r: f, t: ft(s, l) };
}
function Kc(e) {
  const t = e.r[0][0] + e.r[1][1] + e.r[2][2], n = Math.acos(Math.max(-1, Math.min(1, (t - 1) / 2)));
  if (n < 1e-9)
    return;
  let o = [e.r[2][1] - e.r[1][2], e.r[0][2] - e.r[2][0], e.r[1][0] - e.r[0][1]];
  Gt(o) < 1e-9 && (o = [0, 1, 2].map((b) => [0, 1, 2].map((M) => e.r[M][b] + (M === b ? 1 : 0))).sort((b, M) => Gt(M) - Gt(b))[0]);
  const s = o.map((g) => g / Gt(o)), r = Xt(e.t, s), i = ft(e.t, s.map((g) => g * r)), a = Math.abs(s[0]) < 0.9 ? Nt(s, [1, 0, 0]) : Nt(s, [0, 1, 0]), c = a.map((g) => g / Gt(a)), u = Nt(s, c), f = ft(c, oo(e, c)), l = ft(u, oo(e, u)), h = Xt(Nt(f, l), s);
  if (Math.abs(h) < 1e-12)
    return;
  const d = Xt(Nt(i, l), s) / h, p = Xt(Nt(f, i), s) / h;
  return { c: [0, 1, 2].map((g) => c[g] * d + u[g] * p), w: s, angle: n };
}
function Fd(e, t) {
  if (t >= 1)
    return e;
  const n = Kc(e);
  if (!n)
    return { r: ts.r, t: e.t.map((b) => b * t) };
  const { c: o, w: s, angle: r } = n, i = Xt(e.t, s), a = Math.abs(s[0]) < 0.9 ? Nt(s, [1, 0, 0]) : Nt(s, [0, 1, 0]), c = a.map((b) => b / Gt(a)), u = r * t, f = Math.cos(u), l = Math.sin(u), h = [[0, -s[2], s[1]], [s[2], 0, -s[0]], [-s[1], s[0], 0]], d = [0, 1, 2].map((b) => [0, 1, 2].map((M) => (b === M ? f : 0) + l * h[b][M] + (1 - f) * s[b] * s[M])), m = (Xt(Nt(c, oo(e, c)), s) >= 0 ? 1 : -1) > 0 ? d : [0, 1, 2].map((b) => [0, 1, 2].map((M) => (b === M ? f : 0) - l * h[b][M] + (1 - f) * s[b] * s[M])), g = ft(o, oo({ r: m }, o)).map((b, M) => b + s[M] * i * t);
  return { r: m, t: g };
}
function ua(e, t) {
  const [n, o, s] = t, r = Nt(ft(o, n), ft(s, n)), i = Gt(r);
  if (i < 1e-12)
    return !1;
  const a = e.map((c) => Xt(ft(c, n), r) / i);
  return [0, 1, 2].some((c) => {
    const u = (c + 1) % 3;
    if (!(a[c] > 1e-5 && a[u] < -1e-5 || a[c] < -1e-5 && a[u] > 1e-5))
      return !1;
    const f = a[c] / (a[c] - a[u]), l = [0, 1, 2].map((h) => e[c][h] + (e[u][h] - e[c][h]) * f);
    return [[n, o], [o, s], [s, n]].every(([h, d]) => Xt(Nt(ft(d, h), ft(l, h)), r) > -1e-9 * i);
  });
}
function fa(e, t, n, o) {
  const s = [];
  for (const i of e) {
    const a = (i[0][0] + i[1][0] + i[2][0]) / 3, c = (i[0][1] + i[1][1] + i[2][1]) / 3, u = (h) => [h[0] + (a - h[0]) * 1e-3, h[1] + (c - h[1]) * 1e-3, 0], f = i.map(u), l = f.map((h) => [h[0] + n[0] * t * 0.999, h[1] + n[1] * t * 0.999, h[2] + n[2] * t * 0.999]);
    s.push(f.map((h) => yn(o, h)), l.map((h) => yn(o, h)));
  }
  const r = s.map((i) => ({ min: [0, 1, 2].map((a) => Math.min(i[0][a], i[1][a], i[2][a])), max: [0, 1, 2].map((a) => Math.max(i[0][a], i[1][a], i[2][a])) }));
  return { faces: s, boxes: r, min: [0, 1, 2].map((i) => Math.min(...r.map((a) => a.min[i]))), max: [0, 1, 2].map((i) => Math.max(...r.map((a) => a.max[i]))) };
}
const Vs = (e, t) => [0, 1, 2].every((n) => e.min[n] <= t.max[n] && t.min[n] <= e.max[n]), ha = (e, t) => Vs(e, t) && e.faces.some((n, o) => Vs(e.boxes[o], t) && t.faces.some((s, r) => Vs(e.boxes[o], t.boxes[r]) && (ua(n, s) || ua(s, n))));
function Dd(e, t, n, o = 2e4) {
  const s = e.map(Od), r = t.map((O) => O.from !== O.to && e[O.from] && e[O.to]), i = e.map(() => -1);
  t.forEach((O, I) => {
    r[I] && i[O.to] < 0 && O.to !== 0 && (i[O.to] = I);
  });
  const a = t.map((O, I) => r[I] ? ca(la(s[O.from]), s[O.to]) : ts), c = e.map((O, I) => {
    const k = oo(la(s[I]), O.frame.n.map((P) => -P)), _ = Gt(k) || 1;
    return k.map((P) => P / _);
  }), u = (O) => {
    const I = [];
    for (let k = O, _ = 0; i[k] >= 0 && _ < 1e3; _++)
      I.unshift(i[k]), k = t[i[k]].from;
    return I;
  }, f = e.map((O, I) => u(I)), l = (O, I, k, _ = 1) => f[O].reduce((P, F) => ca(P, F === k ? Fd(a[F], _) : I.has(F) ? a[F] : ts), ts), h = (O, I) => t.some((k, _) => r[_] && (k.from === O && k.to === I || k.from === I && k.to === O)), d = e.flatMap((O) => O.triangles.flat()), p = d.length ? Math.hypot(Math.max(...d.map((O) => O[0])) - Math.min(...d.map((O) => O[0])), Math.max(...d.map((O) => O[1])) - Math.min(...d.map((O) => O[1]))) : 100, m = Math.max(p, 20), g = t.map((O, I) => {
    if (!r[I])
      return;
    const k = Kc(a[I]);
    if (!k)
      return;
    const _ = e[O.to].triangles.flat(), P = e[O.from].triangles.flat();
    if (!_.length || !P.length)
      return;
    let F = 1 / 0, D = -1 / 0, B = 0, H = 0, V = 0, G = 0;
    for (const J of _) {
      const ue = [J[0], J[1], 0], he = Xt(ft(ue, k.c), k.w);
      he < F && (F = he), he > D && (D = he), B += J[0], H += J[1];
    }
    for (const J of P)
      V += J[0], G += J[1];
    B /= _.length, H /= _.length, V /= P.length, G /= P.length;
    const q = Math.min(1, (D - F) * 0.1);
    if (D - F <= q * 2 + 1e-3)
      return;
    const Q = (F + D) / 2, ne = [k.c[0] + k.w[0] * Q, k.c[1] + k.w[1] * Q, k.c[2] + k.w[2] * Q], ye = (J) => {
      const ue = ft(J, ne), he = Xt(ue, k.w), Ee = ft(ue, k.w.map((Ae) => Ae * he)), ae = Gt(Ee) || 1;
      return Ee.map((Ae) => Ae / ae);
    }, L = ye([V, G, 0]), j = ye(yn(a[I], [B, H, 0])), oe = [L[0] + j[0], L[1] + j[1], L[2] + j[2]], se = Gt(oe), le = se > 1e-6 ? oe.map((J) => J / se) : Xt(ft(yn(a[I], [B, H, 0]), [B, H, 0]), c[O.from]) >= 0 ? c[O.from] : c[O.from].map((J) => -J), we = Math.max(n * 2, 0.5), Pe = (J, ue) => [k.c[0] + k.w[0] * J + le[0] * ue, k.c[1] + k.w[1] * J + le[1] * ue, k.c[2] + k.w[2] * J + le[2] * ue], We = Pe(F + q, we), et = Pe(D - q, we), ot = Pe(D - q, we + m), Z = Pe(F + q, we + m);
    return [[We, et, ot], [We, ot, Z]];
  }), b = (O) => {
    const I = O.map((k) => ({ min: [0, 1, 2].map((_) => Math.min(k[0][_], k[1][_], k[2][_])), max: [0, 1, 2].map((_) => Math.max(k[0][_], k[1][_], k[2][_])) }));
    return { faces: O, boxes: I, min: [0, 1, 2].map((k) => Math.min(...I.map((_) => _.min[k]))), max: [0, 1, 2].map((k) => Math.max(...I.map((_) => _.max[k]))) };
  };
  let M = 0;
  function x(O, I) {
    const k = e.map((F, D) => f[D].includes(O));
    let _ = 0;
    e.forEach((F, D) => {
      if (!k[D])
        return;
      const B = l(D, I, O, 0), H = l(D, I, O, 1);
      for (const V of F.triangles)
        for (const G of V) {
          const q = [G[0], G[1], 0];
          _ = Math.max(_, Gt(ft(yn(H, q), yn(B, q))));
        }
    });
    const P = Math.max(4, Math.min(48, Math.ceil(_ * 1.6 / Math.max(n, 1e-3))));
    for (let F = 1; F <= P; F++) {
      const D = F / P;
      M++;
      const B = e.map((H, V) => fa(H.triangles, n, c[V], l(V, I, O, D)));
      for (let H = 0; H < e.length; H++)
        if (k[H]) {
          for (let V = 0; V < e.length; V++)
            if (!k[V] && !h(H, V) && ha(B[H], B[V]))
              return V;
        }
    }
    return -1;
  }
  function w(O) {
    const I = /* @__PURE__ */ new Set(), k = [];
    for (const _ of O) {
      const P = g[_];
      if (P) {
        const F = e.map((H, V) => fa(H.triangles, n, c[V], l(V, I, _, 1))), D = l(t[_].from, I, _, 1), B = b(P.map((H) => H.map((V) => yn(D, V))));
        for (let H = 0; H < e.length; H++)
          if (H !== t[_].from && H !== t[_].to && ha(B, F[H])) {
            k.push({ bend: _, region: H });
            break;
          }
      }
      I.add(_);
    }
    return k;
  }
  const y = t.map((O, I) => I).filter((O) => r[O]), A = [], S = /* @__PURE__ */ new Set();
  let $ = !0;
  for (const O of y) {
    const I = x(O, S);
    if (I >= 0) {
      A.push({ bend: O, region: I }), $ = !1;
      break;
    }
    S.add(O);
  }
  if ($) {
    const O = w(y);
    return { steps: y, blocked: A, ...O.length ? { toolingBlocked: O } : {} };
  }
  const E = [], T = /* @__PURE__ */ new Set(), N = () => {
    if (E.length === y.length)
      return !0;
    for (const O of y)
      if (!(T.has(O) || M > o) && !(x(O, T) >= 0)) {
        if (T.add(O), E.push(O), N())
          return !0;
        T.delete(O), E.pop();
      }
    return !1;
  };
  if (N()) {
    const O = w(E);
    return { steps: [...E], blocked: A, ...O.length ? { toolingBlocked: O } : {} };
  }
  const C = new Set(y), R = [];
  for (const O of y) {
    C.delete(O);
    const I = x(O, C);
    I >= 0 && R.push({ bend: O, region: I }), C.add(O);
  }
  return { blocked: R.length ? R : A };
}
const K = (e, t) => e[0] * t[0] + e[1] * t[1] + e[2] * t[2], ie = (e, t, n = 1) => [e[0] + t[0] * n, e[1] + t[1] * n, e[2] + t[2] * n], te = (e, t) => ie(e, t, -1), ze = (e, t) => [e[0] * t, e[1] * t, e[2] * t], ct = (e, t) => [e[1] * t[2] - e[2] * t[1], e[2] * t[0] - e[0] * t[2], e[0] * t[1] - e[1] * t[0]], Tt = (e) => Math.hypot(e[0], e[1], e[2]), Ze = (e) => ze(e, 1 / (Tt(e) || 1)), xt = Math.PI / 180, ge = (e) => {
  throw new z("invalid-input", e);
}, dt = /* @__PURE__ */ new WeakMap(), Rd = (e) => dt.get(e);
function cn(e, t) {
  const n = e && dt.get(e);
  return n && e !== t && dt.set(t, n), t;
}
function da(e, t, n, o, s = 1) {
  const r = dt.get(e);
  if (!r)
    return t;
  const i = (c) => [c[0] * s, c[1] * s], a = (c) => ({ origin: o(c.origin), u: n(c.u), v: n(c.v), n: n(c.n) });
  return dt.set(t, {
    ...r,
    thickness: r.thickness * s,
    regions: r.regions.map((c) => ({ ...c, frame: a(c.frame), flat: { ...c.flat, o: i(c.flat.o) } })),
    bends: r.bends.map((c) => ({ ...c, radius: c.radius * s, allowance: c.allowance * s, axis: o(c.axis), along: n(c.along), start: n(c.start), out: n(c.out), strip: { ...c.strip, o: i(c.strip.o), from: c.strip.from * s, to: c.strip.to * s } }))
  }), t;
}
function zd(e, t) {
  const n = dt.get(e)?.bends.find((o) => o.feature === t);
  return n && { radius: n.radius, kFactor: n.kFactor, kSource: n.din ? "din6935" : "feature", allowance: n.allowance, ...n.position ? { bendPosition: n.position, cutBack: n.cutBack ?? 0 } : {} };
}
const Lo = (e, t, n) => [e.o[0] + t * e.u[0] + n * e.v[0], e.o[1] + t * e.u[1] + n * e.v[1]], so = (e, t, n) => [t * e.u[0] + n * e.v[0], t * e.u[1] + n * e.v[1]], ro = (e, t) => {
  const n = te(t, e.origin);
  return [K(n, e.u), K(n, e.v)];
}, vr = (e, t, n) => ie(ie(e.origin, e.u, t), e.v, n), En = (e) => dt.get(e) ?? ge(v("This body is not sheet metal. Make a sheet of a flat plate first (sheetmetal plate).")), Ct = (e, t, n) => Math.abs(e - t) <= 1e-6 * Math.max(1, n);
function Ld(e, t, n) {
  const o = () => ge(v("A sheet is a flat plate of one thickness: extrude a closed sketch, and round or bevel its edges after bending."));
  if (e.solidCount(t) !== 1)
    return ge(v("A sheet is one piece; this body has several."));
  const { faces: s } = e.topology(t), r = s.filter((b) => b.surface === "plane").sort((b, M) => M.area - b.area)[0];
  if (!r)
    return o();
  const i = s.filter((b) => b.surface === "plane" && K(b.normal, r.normal) < -1 + 1e-9 && Ct(b.area, r.area, r.area)).sort((b, M) => K(te(r.point, M.point), r.normal) - K(te(r.point, b.point), r.normal))[0], a = i ? K(te(r.point, i.point), r.normal) : 0;
  if (!i || !(a > 0) || !Ct(e.volume(t), a * r.area, a * r.area))
    return o();
  const c = [0, 1, 2].reduce((b, M) => Math.abs(r.normal[M]) > Math.abs(r.normal[b]) + 1e-9 ? M : b, 0), u = r.normal[c] > 0 ? r : i, f = u === r ? i : r, l = Ze(u.normal);
  if (!u.name || !f.name)
    return o();
  const h = c === 0 ? [0, 1, 0] : [1, 0, 0], d = Ze(ie(h, l, -K(h, l))), p = c === 2 ? [0, 1, 0] : [0, 0, 1], m = Ze(ie(ie(p, l, -K(p, l)), d, -K(p, d))), g = e.nameFaces(t, s.map(() => null));
  return dt.set(g, { thickness: a, radius: n.size, kFactor: n.kFactor ?? ec, regions: [{ feature: "", a: u.name, b: f.name, frame: { origin: ze(l, K(l, u.point)), u: d, v: m, n: l }, flat: { o: [0, 0], u: [1, 0], v: [0, 1] } }], bends: [] }), g;
}
function ri(e, t, n, o) {
  const s = n.radius ?? t.radius, r = n.kFactor ?? t.kFactor, { thickness: i } = t;
  s >= or || ge(v`The inside radius of a bend must be at least ${or} mm.`);
  const a = r === "din6935" ? (e.sheetMetal.bendAllowance(90, { radius: s, thickness: i, kFactor: "din6935" }) / (90 * xt) - s) / i : r;
  return { angle: o, radius: s, kFactor: a, din: r === "din6935", allowance: o * xt * (s + a * i) };
}
const $e = (e) => String(Number(e.toFixed(3)));
function ii(e, t) {
  const n = e instanceof Error ? e.message : String(e);
  if (/not cut free/i.test(n))
    return ge(v`Beside this bend the sheet stands still, so it would tear. Cut a slot at both ends of the bend first, from the edge to at least ${$e(t / 2)} mm past the bend line, or bend along a whole side.`);
  if (/does not cross the sheet/i.test(n))
    return ge(v("The bend line does not cross the sheet."));
  if (/does not cut the sheet in two/i.test(n))
    return ge(v`The bend does not divide the sheet in two. Keep the line at least ${$e(t / 2)} mm away from edges along it, and let it cross the whole sheet.`);
  if (/holds more than the sheet/i.test(n))
    return ge(v("Another bend or flange stands where this bend would be. Move the bend line."));
  throw e;
}
const ai = (e, t, n) => {
  const o = e.bbox(t), s = e.bbox(n);
  if ([0, 1, 2].some((i) => o.max[i] <= s.min[i] || s.max[i] <= o.min[i]))
    return 0;
  const r = e.intersect(t, n);
  return Math.abs(e.volume(r));
};
function qt(e, t, { u: n, v: o }, s) {
  const r = ct(n, o), i = [[n[0], o[0], r[0]], [n[1], o[1], r[1]], [n[2], o[2], r[2]]], a = i[0][0] + i[1][1] + i[2][2], c = Math.max(-1, Math.min(1, (a - 1) / 2)), u = [i[2][1] - i[1][2], i[0][2] - i[2][0], i[1][0] - i[0][1]], f = Tt(u) / 2;
  let l = t;
  if (f > 1e-12)
    l = e.rotate(l, Ze(u), Math.atan2(f, c) / xt);
  else if (c < 0) {
    const h = [0, 1, 2].reduce((p, m) => i[m][m] > i[p][p] ? m : p, 0), d = [0, 1, 2].map((p) => (i[p][h] + (h === p ? 1 : 0)) / 2);
    l = e.rotate(l, Ze(d), 180);
  }
  return e.translate(l, [s[0], s[1], s[2]]);
}
function Bd(e, t, n) {
  const o = $n(e, t, { tolerance: 0.02, angleDeg: 10, faces: !0 });
  if (!o?.faceOf)
    return !1;
  const s = [[], []];
  for (let i = 0; i < o.faceOf.length; i++) {
    const a = n(o.faceOf[i]);
    if (a === void 0)
      continue;
    const c = [0, 1, 2].map((u) => {
      const f = 3 * o.indices[3 * i + u];
      return [o.positions[f], o.positions[f + 1], o.positions[f + 2]];
    });
    s[a].push({ p: c, min: [0, 1, 2].map((u) => Math.min(c[0][u], c[1][u], c[2][u])), max: [0, 1, 2].map((u) => Math.max(c[0][u], c[1][u], c[2][u])) });
  }
  const r = (i, a) => {
    const [c, u, f] = a.p, l = ct(te(u, c), te(f, c)), h = Tt(l);
    if (h < 1e-12)
      return !1;
    const d = i.p.map((p) => K(te(p, c), l) / h);
    return [0, 1, 2].some((p) => {
      const m = (p + 1) % 3, g = d[p], b = d[m];
      if (!(g > 1e-5 && b < -1e-5 || g < -1e-5 && b > 1e-5))
        return !1;
      const M = ie(i.p[p], te(i.p[m], i.p[p]), g / (g - b));
      return [[c, u], [u, f], [f, c]].every(([x, w]) => K(ct(te(w, x), te(M, x)), l) >= 0);
    });
  };
  return s[0].some((i) => s[1].some((a) => [0, 1, 2].every((c) => i.min[c] < a.max[c] && a.min[c] < i.max[c]) && (r(i, a) || r(a, i))));
}
const Wc = (e, t, n) => e.name === t.name && e.surface === t.surface && Ct(e.area, t.area, e.area) && (e.surface !== "plane" ? Ct(e.radius ?? 0, t.radius ?? 0, n) : K(e.normal, t.normal) > 1 - 1e-9 && Math.abs(K(te(e.point, t.point), e.normal)) < 1e-6 * Math.max(1, n)), io = (e) => e.edges.reduce((t, n) => n.points.reduce((o, s) => Math.max(o, Math.abs(s[0]), Math.abs(s[1]), Math.abs(s[2])), t), 1);
function Ns(e, t, n, o, s) {
  const r = n.faces.filter((i, a) => !On(s[a] ?? i.name)).sort((i, a) => i.point[0] - a.point[0] || i.point[1] - a.point[1] || i.point[2] - a.point[2]);
  return r.forEach((i, a) => {
    s[i.index] = Pt(o, `w${a}.${r.length}`);
  }), e.nameFaces(t, s);
}
function pa(e, t, n) {
  const o = t.edges[n], s = o.faces.map((u) => t.faces[u].name), r = e.regions.findIndex((u) => s.includes(u.a) || s.includes(u.b)), i = e.regions[r], a = i && o.faces.find((u) => [i.a, i.b].includes(t.faces[u].name)), c = o.faces.find((u) => u !== a);
  return !i || a === void 0 || c === void 0 || o.curve !== "line" || Math.abs(K(t.faces[c].normal, t.faces[a].normal)) > 1e-6 || t.faces[c].surface !== "plane" ? ge(v("A flange stands on a straight edge between a flat side of the sheet and its rim. Choose such an edge.")) : { p: o.points[0], q: o.points.at(-1), region: r, top: t.faces[a].name === i.a };
}
function zn(e, t, n, o = [0, 0, 0]) {
  const s = Ze(te(n.q, n.p)), r = ie(n.p, o), i = n.top ? t.regions[n.region].a : t.regions[n.region].b, a = (c) => Tt(ct(te(c, r), s)) < 1e-5 * Math.max(1, Tt(r));
  return e.edges.flatMap((c) => c.curve === "line" && c.faces.some((u) => e.faces[u].name === i && e.faces[u].surface === "plane") && a(c.points[0]) && a(c.points.at(-1)) ? [{ index: c.index, p: c.points[0], q: c.points.at(-1) }] : []);
}
function Ud(e, t) {
  const n = [], o = [], s = (i) => o[i] === i ? i : o[i] = s(o[i]), r = (i) => {
    const a = n.findIndex((c) => Tt(te(c, i)) < 1e-6 * Math.max(1, Tt(i)));
    return a >= 0 ? a : (n.push(i), o.push(n.length - 1), n.length - 1);
  };
  for (const i of e.edges)
    i.faces.includes(t) && (o[s(r(i.points[0]))] = s(r(i.points.at(-1))));
  return new Set(o.map((i, a) => s(a))).size;
}
function Yc(e, t, n, o, s, r, i) {
  const a = En(n), c = e.topology(n), u = 4 * io(c), f = Ze(te(s.q, s.p)), l = ct(r, f), h = (k) => K(te(k, s.p), r), d = ze(ie(s.p, s.q), 0.5), p = s.top ? a.regions[s.region].a : a.regions[s.region].b, m = (k, _) => qt(e, e.translate(e.extrude(e.profile.polygon([[[k[0], k[1]], [_[0], k[1]], [_[0], _[1]], [k[0], _[1]]]]), _[2] - k[2]), [0, 0, k[2]]), { u: r, v: f, origin: ie(s.p, [0, 0, 0]) }, s.p), g = e.components(e.intersect(n, m([-i, -u, -u], [1, u, u]))), b = g.find((k) => zn(e.topology(k), a, s).some((_) => K(te(_.p, d), f) * K(te(_.q, d), f) <= 0));
  if (!b)
    throw new z("kernel-failure", v("The sheet could not be cut back for this bend. The model was not changed."));
  const M = e.topology(b), x = M.edges.flatMap((k) => k.points), w = new Set(M.faces.map((k) => k.name)), y = () => ge(v`The outside size can only stay if the sheet is cut back by ${$e(i)} mm for this bend, and there is not that much sheet here. Bend it at the edge (position edge), or use a smaller radius or angle.`);
  for (const k of a.bends)
    if ((w.has(k.inner) || w.has(k.outer)) && Math.abs(K(k.along, r)) < 1 - 1e-7)
      return Math.abs(K(k.along, r)) < 1e-7 ? ge(v`The outside size can only stay if the sheet is cut back by ${$e(i)} mm, and the bend of ${t.nodes[k.feature]?.name ?? k.feature} lies there. Bend it at the edge (position edge), or use a smaller radius or angle.`) : ge(v`This flange meets ${t.nodes[k.feature]?.name ?? k.feature} at a corner that is not square. There the outside size cannot be kept yet. At corners under 90° both can bend at the edge (position edge); at wider ones flanges side by side are not possible yet.`);
  if (x.some((k) => h(k) > 1e-5))
    return ge(v`Beside this bend the sheet stands still, so it would tear. Cut a slot at both ends of the bend first, from the edge to at least ${$e(i)} mm past where the bend starts, or bend along a whole side.`);
  const A = (k) => {
    const _ = k.map((P) => P.name?.split("/").pop().split(":")[0]).map((P) => P && t.nodes[P]).find((P) => P && P.kind === "exact-feature");
    return ge(v`${_ ? _.name : v("A hole")} lies where this flange bends, because the outside size stays and the sheet is cut back by ${$e(i)} mm. Move it, or bend at the edge (position edge).`);
  }, S = M.faces.filter((k) => Vd(t, k.name) === "cutout"), $ = g.length === 1 ? m([-i, Math.min(...x.map((k) => K(te(k, s.p), f))) - 1, Math.min(...x.map((k) => K(te(k, s.p), l))) - 1], [1, Math.max(...x.map((k) => K(te(k, s.p), f))) + 1, Math.max(...x.map((k) => K(te(k, s.p), l))) + 1]) : b;
  if (zn(M, a, s).length > 1 || M.faces.some((k) => k.name === p && k.surface === "plane" && Ud(M, k.index) > 1))
    return A(S);
  let E;
  try {
    E = e.subtract(n, $);
  } catch {
    return y();
  }
  if (!(e.volume(E) > 1e-6) || e.solidCount(E) !== 1)
    return y();
  const T = e.topology(E), N = zn(T, a, s, ze(r, -i));
  if (!N.length)
    return y();
  if (N.length > 1)
    return A(S);
  const C = (k, _) => new Set(k.edges.filter((P) => P.faces.includes(_)).flatMap((P) => P.faces).filter((P) => P !== _).map((P) => k.faces[P].name)), R = (k, _) => k.faces.filter((P) => P.surface === "plane" && K(P.normal, r) > 1 - 1e-7 && Math.abs(h(P.point) - _) < 1e-5), O = R(c, 0).map((k) => ({ name: k.name, next: C(c, k.index) })), I = T.faces.map(() => null);
  for (const k of R(T, -i)) {
    const _ = C(T, k.index);
    let P = null, F = 0;
    for (const D of O) {
      const B = [...D.next].filter((H) => H && _.has(H)).length;
      B > F && (F = B, P = D.name);
    }
    P && (I[k.index] = P);
  }
  return cn(n, Ns(e, E, T, o, I));
}
function Gd(e, t) {
  const n = Qc(e, e.nodes[t]?.source ?? ""), o = n.map((c) => e.nodes[c]);
  let s = -1;
  o.forEach((c, u) => {
    c?.kind === "exact-feature" && jd(c.operation) && (s = u);
  });
  const r = (c) => c?.kind === "exact-feature" && (c.operation === "fillet" || c.operation === "chamfer") || c?.kind === "boolean" && c.operation === "subtract", i = s < 0 ? [] : o.slice(s + 1), a = [...i].reverse().find((c) => c && !r(c)) ?? i[0];
  a && ge(v`${a.name} broke the sheet: after it the body is no longer one sheet of one thickness. Cut sheet metal with Cut-out (sheetmetal cut), straight through a flat part of the sheet, then ${e.nodes[t]?.name ?? t} can follow.`);
}
const jd = (e) => e === "sheet" || e === "flange" || e === "bend" || e === "cutout", Vd = (e, t) => {
  const n = t ? e.nodes[t.split("/").pop().split(":")[0]] : void 0;
  return n?.kind === "exact-feature" ? n.operation : void 0;
};
function Xd(e, t, n, o, s, r, i) {
  const a = En(n), { thickness: c } = a, u = s.angle, f = ri(e, a, s, u), { radius: l, allowance: h } = f, d = a.regions[r.region], p = (l + c) * Math.tan(u * xt / 2), m = s.size;
  if (m <= p + 1e-6 && ge(v`This flange must be longer than ${$e(p)} mm: that much of its length is the bend itself (radius ${$e(l)}, thickness ${$e(c)}, ${$e(u)}°).`), s.inset)
    return qc(e, t, n, o, s, r, i, { steps: [{ arc: u, r: l }, { line: m - p }], reach: s.bendPosition === "inward" ? p : 0, kind: "flange", inset: s.inset, ...s.relief ? { relief: s.relief } : {}, setback: p });
  const g = () => ge(v("An earlier flange of this feature took an edge away. Give the edges to separate flange features.")), b = e.topology(n), [M, ...x] = zn(b, a, r).filter((_e) => [_e.p, _e.q].every((pt) => K(te(pt, r.p), te(pt, r.q)) < 1e-6));
  if (!M || x.length)
    return g();
  const w = Ze(b.edges[M.index].faces.map((_e) => b.faces[_e]).find((_e) => _e.name !== d.a && _e.name !== d.b).normal), y = s.bendPosition === "inward", A = y ? Yc(e, t, n, o, { ...r, p: M.p, q: M.q }, w, p) : n, S = y ? e.topology(A) : b, $ = y ? zn(S, a, { ...r, p: M.p, q: M.q }, ze(w, -p))[0] : M;
  if (!$)
    return g();
  const E = $.index;
  let [T, N] = [$.p, $.q];
  const C = Ze(te(N, T)), R = K(C, d.frame.u), O = K(C, d.frame.v);
  (Math.abs(R) > 1e-9 ? R < 0 : O < 0) && ([T, N] = [N, T]);
  const I = Ze(te(N, T)), k = Tt(te(N, T)), _ = r.top ? d.frame.n : ze(d.frame.n, -1), P = K(te(T, d.frame.origin), I), F = Math.cos(u * xt), D = Math.sin(u * xt), B = ie(ze(w, F), _, D), H = ie(ze(_, F), w, -D), V = ie(T, _, l), G = ie(V, H, -(r.top ? l : l + c)), q = { origin: ie(G, B, -p), u: I, v: B, n: r.top ? H : ze(H, -1) }, Q = { ...q, origin: ie(q.origin, I, -P) }, ne = Math.min(1e-3, c / 100), ye = e.translate(e.extrude(e.profile.polygon([[[ne, p + ne], [k - ne, p + ne], [k - ne, m - ne], [ne, m - ne]]]), c - 2 * ne), [0, 0, ne]), L = K(ct(q.u, q.v), q.n) > 0 ? ze(q.n, -c) : [0, 0, 0];
  m - p > 2 * ne && k > 2 * ne && ai(e, qt(e, ye, q, ie(q.origin, L)), A) > 1e-6 && ge(v("This flange would run into another part of the sheet. Make it shorter or bend it less."));
  let j;
  try {
    j = e.sheetMetal.flange(A, [E], m, { radius: l, angle: u, kFactor: f.kFactor });
  } catch (_e) {
    return /holds more than the sheet/i.test(_e instanceof Error ? _e.message : "") ? ge(v("Another bend or flange reaches beside this edge. At a corner wider than 90° leave a gap between the two flanges: an inset of at least 0.05 mm at that end (--inset).")) : ii(_e, h);
  }
  const oe = e.volume(j) - e.volume(A), se = k * c * (m - p + u * xt * (l + c / 2));
  if (Math.abs(oe - se) > 1e-5 * se)
    throw new z("kernel-failure", v`The exact kernel built a flange of ${$e(oe)} mm³ instead of ${$e(se)} mm³. The model was not changed.`);
  const le = e.topology(j), we = io(le), Pe = Pt(o, `fbi${i}`), We = Pt(o, `fbo${i}`), et = le.faces.map((_e) => {
    if (S.faces.some((ee) => Wc(ee, _e, we)))
      return null;
    const pt = (ee) => Pt(o, ee + i), Ft = (ee, Re) => _e.surface === "plane" && K(_e.normal, ee) > 1 - 1e-7 && Math.abs(K(te(_e.point, Re), ee)) < 1e-5 * we;
    if (_e.surface === "cylinder")
      return Ct(_e.radius ?? 0, l, we) ? Pe : Ct(_e.radius ?? 0, l + c, we) ? We : null;
    const It = ie(V, H, -l);
    if (Ft(H, It))
      return pt("fi");
    if (Ft(ze(H, -1), ie(V, H, -(l + c))))
      return pt("fo");
    if (Ft(B, ie(Q.origin, B, m)))
      return pt("fe");
    const st = Ft(ze(I, -1), T) ? "s" : Ft(I, N) ? "z" : void 0, W = le.edges.filter((ee) => ee.faces.includes(_e.index)).flatMap((ee) => ee.faces).map((ee) => le.faces[ee]).filter((ee) => ee.surface === "cylinder");
    return st ? pt([l, l + c].every((ee) => W.some((Re) => Ct(Re.radius ?? 0, ee, we))) ? `fb${st}` : `f${st}`) : null;
  }), ot = Ns(e, j, le, o, et), Z = d.flat, J = ro(d.frame, T), ue = Lo(Z, J[0], J[1]), he = so(Z, K(I, d.frame.u), K(I, d.frame.v)), Ee = so(Z, K(w, d.frame.u), K(w, d.frame.v)), ae = h - p, Ae = Pt(o, `fi${i}`), Oe = Pt(o, `fo${i}`);
  return dt.set(ot, {
    ...a,
    regions: [...a.regions, { feature: o, a: r.top ? Ae : Oe, b: r.top ? Oe : Ae, frame: Q, flat: { o: [ue[0] + Ee[0] * ae - he[0] * P, ue[1] + Ee[1] * ae - he[1] * P], u: he, v: Ee } }],
    bends: [...a.bends, { feature: o, inner: Pe, outer: We, ...f, position: s.bendPosition, cutBack: s.bendPosition === "inward" ? p : 0, axis: V, along: I, start: ze(_, -1), out: w, from: r.region, to: a.regions.length, strip: { o: ue, u: he, v: Ee, from: 0, to: k }, up: r.top }]
  }), ot;
}
const $r = (e, t) => [e[0] * Math.cos(t) - e[1] * Math.sin(t), e[0] * Math.sin(t) + e[1] * Math.cos(t)];
function ci(e, t) {
  let n = [0, 0], o = [1, 0];
  const s = [];
  for (const r of e) {
    const i = [-o[1], o[0]];
    if ("line" in r) {
      s.push({ start: n, d: o, left: i, line: r.line }), n = [n[0] + o[0] * r.line, n[1] + o[1] * r.line];
      continue;
    }
    const a = r.arc > 0, c = a ? r.r : r.r + t, u = a ? [n[0] + i[0] * c, n[1] + i[1] * c] : [n[0] - i[0] * c, n[1] - i[1] * c], f = r.arc * xt;
    s.push({ start: n, d: o, left: i, arc: { center: u, sweep: f, r: r.r, ref: c } });
    const l = $r([n[0] - u[0], n[1] - u[1]], f);
    n = [u[0] + l[0], u[1] + l[1]], o = $r(o, f);
  }
  return { pieces: s, end: n, d: o };
}
function li(e, { pieces: t }, n) {
  const o = [], s = [];
  let r = [0, -n];
  const i = [r];
  for (const c of t) {
    if (c.line !== void 0) {
      const p = [c.start[0] + c.d[0] * c.line, c.start[1] + c.d[1] * c.line];
      o.push({ kind: "line", to: [p[0], p[1]] }), r = [r[0] + c.d[0] * c.line, r[1] + c.d[1] * c.line], i.push(r), s.push({ kind: "line", to: [0, 0] });
      continue;
    }
    const { center: u, sweep: f, ref: l } = c.arc, h = (p, m) => {
      const g = $r([p[0] - u[0], p[1] - u[1]], f * m);
      return [u[0] + g[0], u[1] + g[1]];
    };
    o.push({ kind: "arc", via: h(c.start, 0.5), to: h(c.start, 1) });
    const d = r;
    r = h(d, 1), i.push(r), s.push({ kind: "arc", via: h(d, 0.5), to: [0, 0] });
  }
  const a = [...o, { kind: "line", to: [i.at(-1)[0], i.at(-1)[1]] }];
  for (let c = s.length - 1; c >= 0; c--) {
    const u = i[c], f = s[c];
    a.push(f.kind === "arc" ? { kind: "arc", via: f.via, to: [u[0], u[1]] } : { kind: "line", to: [u[0], u[1]] });
  }
  return a.push({ kind: "line", to: [0, 0] }), e.profile.path([0, 0], a);
}
function Hd(e, t) {
  const { hem: n, size: o, gap: s = 0, angle: r = 180 } = e;
  if (n === "single" || n === "double") {
    const d = s / 2, p = d + t, m = n === "single" ? o - p : o - 2 * p;
    return m > 1e-6 || ge(n === "single" ? v`This hem must be longer than ${$e(p)} mm: that much of its length is the fold (gap ${$e(s)}, thickness ${$e(t)}).` : v`This double hem must be longer than ${$e(2 * p)} mm: that much of its length are its two folds (gap ${$e(s)}, thickness ${$e(t)}).`), { steps: n === "single" ? [{ arc: 180, r: d }, { line: m }] : [{ arc: 180, r: d }, { line: m }, { arc: -180, r: d }, { line: m + p }], reach: p };
  }
  const i = o, a = i + t;
  if (n === "rolled")
    return { steps: [{ arc: r, r: i }], reach: a };
  const c = r * xt, u = i - i * Math.cos(c), f = i - (i + t) * Math.cos(c), l = Math.min(u, f), h = (l - s) / -Math.sin(c);
  return s < 1e-3 && ge(v("A teardrop hem needs a gap between its end and the sheet, at least 0.001 mm: touching, it would not be one solid.")), h > 1e-6 || ge(v`At ${$e(r)}° the end of this teardrop hem is closer than ${$e(s)} mm to the sheet already. Turn it less or make the gap smaller.`), { steps: [{ arc: r, r: i }, { line: h }], reach: a };
}
function Kd(e, t, n, o, s, r, i) {
  const { steps: a, reach: c } = Hd(s, En(n).thickness);
  return qc(e, t, n, o, s, r, i, { steps: a, reach: c, kind: "hem" });
}
function Wd(e, t, n, o, s) {
  s.kind === "round" && ge(v("A corner relief is rectangular or tear: a round one would have to be wrapped onto the bends, and the exact kernel cannot cut that so that the part still lays flat."));
  const r = En(n), { thickness: i } = r, a = r.bends.filter((d) => d.feature === o), c = s.kind === "tear" ? Zc / 2 : s.size < 0 ? i : s.size;
  let u = n, f = 0;
  const l = /* @__PURE__ */ new Set(), h = Math.min(0.01, i / 50);
  for (const d of a)
    for (const p of r.bends) {
      if (d === p || d.from !== p.from)
        continue;
      const m = [r.bends.indexOf(d), r.bends.indexOf(p)].sort().join();
      if (l.has(m) || (l.add(m), Math.abs(K(d.along, p.along)) > 1 - 1e-6))
        continue;
      const { frame: g } = r.regions[d.from], b = (G) => ie(G.axis, G.start, G.radius), M = ro(g, b(d)), x = ro(g, b(p)), w = [K(d.along, g.u), K(d.along, g.v)], y = [K(p.along, g.u), K(p.along, g.v)], A = w[0] * y[1] - w[1] * y[0];
      if (Math.abs(A) < 1e-9)
        continue;
      const S = ((x[0] - M[0]) * y[1] - (x[1] - M[1]) * y[0]) / A, $ = [M[0] + w[0] * S, M[1] + w[1] * S], E = (G) => K(te(vr(g, $[0], $[1]), G.axis), G.along), T = (G) => Math.min(Math.abs(E(G) - G.strip.from), Math.abs(E(G) - G.strip.to)) <= c + 2 * (Math.max(d.radius, p.radius) + i) + 1e-6;
      if (!T(d) || !T(p))
        continue;
      const N = [], C = (G) => {
        const q = [K(G.out, g.u), K(G.out, g.v)];
        return [-q[0], -q[1]];
      }, R = C(p), O = C(d), I = [w[0] * (K(R, w) >= 0 ? 1 : -1), w[1] * (K(R, w) >= 0 ? 1 : -1)], k = [y[0] * (K(O, y) >= 0 ? 1 : -1), y[1] * (K(O, y) >= 0 ? 1 : -1)], _ = $, P = c, F = [_, [_[0] + I[0] * P, _[1] + I[1] * P], [_[0] + (I[0] + k[0]) * P, _[1] + (I[1] + k[1]) * P], [_[0] + k[0] * P, _[1] + k[1] * P]], D = K(ct(g.u, g.v), g.n) > 0, B = i + 2 * h;
      N.push(qt(e, e.translate(e.extrude(e.profile.polygon([F.map((G) => [G[0], G[1]])]), B), [0, 0, D ? -i - h : -h]), g, g.origin));
      for (const [G, q] of [[d, I], [p, k]]) {
        const Q = G.angle, ne = ze(G.start, -1), ye = G.out, L = ct(ye, ne), j = E(G), oe = Math.sign(q[0] * K(G.along, g.u) + q[1] * K(G.along, g.v)) || 1, se = j, le = j + oe * c, we = Math.min(0.5, Q / 10), Pe = e.extrude(li(e, ci([{ arc: Q + we, r: G.radius - h }], i + 2 * h), i + 2 * h), c), We = ie(ie(G.axis, G.start, G.radius - h), G.along, K(L, G.along) > 0 ? Math.min(se, le) : Math.max(se, le));
        N.push(e.rotate(qt(e, Pe, { u: ye, v: ne }, We), [G.along[0], G.along[1], G.along[2]], -we * (K(ct(G.start, G.out), G.along) > 0 ? 1 : -1), [G.axis[0], G.axis[1], G.axis[2]]));
      }
      const H = e.volume(u), V = e.subtract(u, ...N);
      e.solidCount(V) !== 1 && ge(v("This corner relief would cut the sheet apart. Make it smaller.")), H - e.volume(V) > 1e-9 && (u = cn(n, V), f++);
    }
  return f || ge(v("There is no corner here where this flange meets another: a corner relief needs two bends whose lines meet at their ends.")), u;
}
const Zc = 0.1;
function qc(e, t, n, o, s, r, i, a) {
  const c = En(n), { thickness: u } = c, f = c.regions[r.region], { steps: l, reach: h, kind: d } = a, p = d === "hem", m = () => ge(p ? v("An earlier hem of this feature took an edge away. Give the edges to separate hem features.") : v("An earlier flange of this feature took an edge away. Give the edges to separate flange features.")), g = e.topology(n), [b, ...M] = zn(g, c, r).filter((Z) => [Z.p, Z.q].every((J) => K(te(J, r.p), te(J, r.q)) < 1e-6));
  if (!b || M.length)
    return m();
  const x = Ze(g.edges[b.index].faces.map((Z) => g.faces[Z]).find((Z) => Z.name !== f.a && Z.name !== f.b).normal);
  let w, y, A;
  const S = (Z, J) => {
    const ue = Ze(te(J, Z)), he = K(ue, f.frame.u), Ee = K(ue, f.frame.v);
    return (Math.abs(he) > 1e-9 ? he < 0 : Ee < 0) ? [J, Z] : [Z, J];
  }, [$, E] = a.inset ?? [0, 0];
  if (a.inset) {
    [y, A] = S(b.p, b.q);
    const Z = Tt(te(A, y));
    if (Z - $ - E > 1e-3 || ge(v`This edge is ${$e(Z)} mm long: there is nothing left of it between the two insets.`), w = n, h > 0) {
      const J = a.relief ?? { kind: "rectangular", width: -1, depth: -1 }, ue = J.kind === "tear" ? Zc : J.width < 0 ? u : J.width, he = J.kind === "tear" ? 0 : J.depth < 0 ? u : J.depth, Ee = $ > 1e-9 ? $ - ue : -1, ae = Z - E + (E > 1e-9 ? ue : 1), Ae = [e.profile.polygon([[[-h, Ee], [1, Ee], [1, ae], [-h, ae]]])];
      for (const [Ft, It, st] of [[$, $ - ue, $], [E, Z - E, Z - E + ue]])
        Ft <= 1e-9 || he <= 0 || (J.kind === "round" && he > ue / 2 ? Ae.push(e.profile.polygon([[[-(h + he - ue / 2), It], [-h, It], [-h, st], [-(h + he - ue / 2), st]]]), e.profile.translate(e.profile.circle(ue / 2), [-(h + he - ue / 2), (It + st) / 2])) : Ae.push(e.profile.polygon([[[-(h + he), It], [-h, It], [-h, st], [-(h + he), st]]])));
      const Oe = 4 * io(g), _e = qt(e, e.translate(e.extrude(e.profile.union(Ae[0], ...Ae.slice(1)), 2 * Oe), [0, 0, -Oe]), { u: x, v: Ze(te(A, y)) }, y), pt = e.subtract(n, _e);
      e.solidCount(pt) !== 1 && ge(v("The notch for this flange and its reliefs would cut the sheet apart. Make the reliefs smaller, or the insets larger.")), w = cn(n, pt);
    }
    y = ie(y, x, -h), A = ie(A, x, -h);
  } else {
    w = h > 0 ? Yc(e, t, n, o, { ...r, p: b.p, q: b.q }, x, h) : n;
    const Z = h > 0 ? zn(e.topology(w), c, { ...r, p: b.p, q: b.q }, ze(x, -h))[0] : b;
    if (!Z)
      return m();
    [y, A] = S(Z.p, Z.q);
  }
  const T = e.topology(w), N = Ze(te(A, y)), C = Tt(te(A, y)), R = C - $ - E, O = r.top ? f.frame.n : ze(f.frame.n, -1), I = K(te(y, f.frame.origin), N), k = ci(l, u), _ = (Z, J, ue = 0) => ie(ie(ie(y, x, Z), O, J), N, ue), P = (Z) => ie(ze(x, Z[0]), O, Z[1]);
  let F;
  try {
    F = e.extrude(li(e, k, u), R);
  } catch {
    return ge(p ? v("This hem turns so far that it runs into itself. Turn it less, or make it larger.") : v("This flange could not be built. Make it longer, or bend it less."));
  }
  const D = ct(x, O);
  F = qt(e, F, { u: x, v: O }, K(D, N) > 0 ? ie(y, N, $) : ie(A, N, -E)), ai(e, F, w) > 1e-6 && ge(p ? v("This hem would run into another part of the sheet. Make it smaller, or turn it less.") : v("This flange would run into another part of the sheet. Make it shorter or bend it less."));
  const B = e.union(w, F), H = k.pieces.reduce((Z, J) => Z + (J.line ?? Math.abs(J.arc.sweep) * (J.arc.r + u / 2)), 0), V = e.volume(B) - e.volume(w), G = R * u * H;
  if (e.solidCount(B) !== 1 || Math.abs(V - G) > 1e-5 * G)
    throw new z("kernel-failure", p ? v`The exact kernel built a hem of ${$e(V)} mm³ instead of ${$e(G)} mm³. The model was not changed.` : v`The exact kernel built a flange of ${$e(V)} mm³ instead of ${$e(G)} mm³. The model was not changed.`);
  const q = e.topology(B), Q = io(q), ne = (Z) => Pt(o, `${Z}${i}`), ye = (Z, J) => p ? Pt(o, `h${Z}${i}.${J}`) : Pt(o, `${Z === "r" ? "fi" : Z === "o" ? "fo" : Z === "bi" ? "fbi" : "fbo"}${i}`), L = so(f.flat, K(x, f.frame.u), K(x, f.frame.v)), j = so(f.flat, K(N, f.frame.u), K(N, f.frame.v)), oe = ro(f.frame, y), se = Lo(f.flat, oe[0], oe[1]), le = [], we = [];
  let Pe = 0, We = r.region;
  const et = q.faces.map((Z) => {
    if (T.faces.some((he) => Wc(he, Z, Q)))
      return null;
    for (const [he, Ee] of k.pieces.entries()) {
      if (Ee.arc && Z.surface === "cylinder" && Z.axis && Math.abs(K(Ze(Z.axis.direction), N)) > 1 - 1e-9 && Tt(ct(te(Z.axis.origin, _(...Ee.arc.center)), N)) < 1e-5 * Q) {
        if (Ct(Z.radius ?? 0, Ee.arc.r, Q))
          return ye("bi", he);
        if (Ct(Z.radius ?? 0, Ee.arc.r + u, Q))
          return ye("bo", he);
      }
      if (Ee.line !== void 0 && Z.surface === "plane") {
        const ae = P(Ee.left), Ae = _(...Ee.start), Oe = K(te(Z.point, Ae), P(Ee.d));
        if (Oe < -1e-6 * Q || Oe > Ee.line + 1e-6 * Q)
          continue;
        if (K(Z.normal, ae) > 1 - 1e-7 && Math.abs(K(te(Z.point, Ae), ae)) < 1e-5 * Q)
          return ye("r", he);
        if (K(Z.normal, ae) < -1 + 1e-7 && Math.abs(K(te(Z.point, ie(Ae, ae, -u)), ae)) < 1e-5 * Q)
          return ye("o", he);
      }
    }
    const J = k.d, ue = _(...k.end);
    return Z.surface === "plane" && K(Z.normal, P(J)) > 1 - 1e-7 && Math.abs(K(te(Z.point, ue), P(J))) < 1e-5 * Q ? ne(p ? "he" : "fe") : null;
  }), ot = Ns(e, B, q, o, et);
  for (const [Z, J] of k.pieces.entries()) {
    if (J.line !== void 0) {
      const st = !p && !le.length ? a.setback ?? 0 : 0, W = P(J.left), ee = _(...J.start), Re = r.top ? ee : ie(ee, W, -u), Bo = P(J.d), Hl = r.top ? W : ze(W, -1), Kl = [se[0] + L[0] * (Pe - st) - j[0] * I, se[1] + L[1] * (Pe - st) - j[1] * I];
      le.push({ feature: o, a: r.top ? ye("r", Z) : ye("o", Z), b: r.top ? ye("o", Z) : ye("r", Z), frame: { origin: ie(ie(Re, N, -I), Bo, -st), u: N, v: Bo, n: Hl }, flat: { o: Kl, u: j, v: L } }), We = c.regions.length + le.length - 1, Pe += J.line;
      continue;
    }
    const { center: ue, sweep: he, r: Ee } = J.arc, ae = ri(e, c, { ...s, radius: Ee }, Math.abs(he) / xt), Ae = _(...ue), Oe = _(...J.start), _e = he > 0, pt = ye("bi", Z), Ft = ye("bo", Z), It = k.pieces[Z + 1]?.line !== void 0 ? c.regions.length + le.length : We;
    we.push({ feature: o, inner: pt, outer: Ft, ...ae, ...p ? {} : { position: s.bendPosition, cutBack: h }, axis: Ae, along: N, start: Ze(te(Oe, Ae)), out: P(J.d), from: We, to: It, strip: { o: [se[0] + L[0] * Pe, se[1] + L[1] * Pe], u: j, v: L, from: $, to: C - E }, up: _e === r.top }), Pe += ae.allowance;
  }
  return dt.set(ot, { ...c, regions: [...c.regions, ...le], bends: [...c.bends, ...we] }), ot;
}
const Yd = (e, t, n) => {
  const o = Math.atan2(K(e, n), K(e, t));
  return o < -1e-9 ? o + 2 * Math.PI : o;
};
function Zd(e, t, { from: n, along: o, normal: s, out: r, allowance: i, radius: a, thickness: c }) {
  const u = ie(n, r, -i / 2), f = 4 * io(e.topology(t)), l = s, h = (N, C) => qt(e, e.translate(e.extrude(e.profile.polygon([[[N, -f], [C, -f], [C, f], [N, f]]]), 2 * f), [0, 0, -f]), { u: r, v: o }, u), d = e.intersect(t, h(-f, 0)), p = e.intersect(t, h(0, i)), m = e.intersect(t, h(i, f)), g = e.topology(p).edges.flatMap((N) => N.points).map((N) => K(te(N, u), o)), b = Math.min(...g), M = Math.max(...g), x = M - b;
  if (!(e.volume(d) > 1e-9) || !(e.volume(m) > 1e-9) || !(e.volume(p) > 1e-9))
    return ii(new Error("does not cut the sheet in two"), i);
  (e.solidCount(p) !== 1 || Math.abs(e.volume(p) - x * i * c) > 1e-6 * x * i * c) && ge(v("A fold of 180° needs the sheet whole across the bend: no hole or notch may reach into it. Move the line, or fold it less."));
  const w = ci([{ arc: 180, r: a }], c);
  let y = qt(e, e.extrude(li(e, w, c), x), { u: r, v: l }, u);
  const A = ct(r, l), S = K(A, o) > 0;
  y = e.translate(y, ze(o, S ? b : M));
  const $ = ie(u, l, a), E = e.rotate(e.translate(m, ze(r, -i)), [o[0], o[1], o[2]], 180, [$[0], $[1], $[2]]);
  ai(e, E, d) > 1e-6 && ge(v("Folded like this the sheet would run into itself. Bend it less, or move the line."));
  const T = e.union(d, y, E);
  if (e.solidCount(T) !== 1 || !e.isValid(T))
    throw new z("kernel-failure", v("The fold of 180° could not be built as one valid solid. The model was not changed."));
  return T;
}
function qd(e, t, n, o, s) {
  const r = En(t), { thickness: i } = r, a = o.size, c = ri(e, r, o, a), { radius: u, allowance: f } = c, l = r.regions[s.region], { frame: h } = l, [d, p, m, g] = o.line, b = s.top ? h.n : ze(h.n, -1), M = s.top ? 0 : -i, x = (W) => ie(W, h.n, M), w = x(vr(h, d, p)), y = x(vr(h, m, g)), A = Ze(te(y, w)), S = ct(A, b), $ = o.moves === "left" ? ze(S, -1) : S, E = e.topology(t), T = ie(w, $, -f);
  let N;
  if (a >= 180 - 1e-9)
    N = Zd(e, t, { from: w, along: A, normal: b, out: $, allowance: f, radius: u, thickness: i });
  else
    try {
      N = e.sheetMetal.fold(t, [w, y], a, { radius: u, kFactor: c.kFactor, fixed: T });
    } catch (W) {
      return ii(W, f);
    }
  const C = ie(w, $, -f / 2), R = ie(C, b, u), O = Math.cos(a * xt), I = Math.sin(a * xt), k = (W) => {
    const ee = K(W, $), Re = K(W, b);
    return ie(ie(ie(W, $, ee * (O - 1) - Re * I), b, Re * (O - 1) + ee * I), A, 0);
  }, _ = (W) => ie(R, k(te(ie(W, $, -f), R))), P = e.volume(t), F = a * xt * i * i * Math.abs(0.5 - c.kFactor), D = e.topology(N), B = io(D), H = E.edges.filter((W) => W.faces.some((ee) => E.faces[ee].name === l.a)).flatMap((W) => W.points.map((ee) => K(te(ee, w), A))), V = Math.min(...H), G = Math.max(...H);
  if (Math.abs(e.volume(N) - P) > 3 * F * (G - V) + 1e-5 * P)
    throw new z("kernel-failure", v`The exact kernel folded ${$e(P)} mm³ into ${$e(e.volume(N))} mm³. The model was not changed.`);
  const q = (W, ee) => W.surface === "cylinder" && Ct(W.radius ?? 0, ee, B) && !!W.axis && Math.abs(K(Ze(W.axis.direction), A)) > 1 - 1e-9 && Tt(ct(te(W.axis.origin, R), A)) < 1e-5 * B, Q = D.faces.map((W) => q(W, u) ? "inner" : q(W, u + i) ? "outer" : "rest"), ne = D.faces.map(() => /* @__PURE__ */ new Set());
  for (const W of D.edges)
    for (const ee of W.faces)
      for (const Re of W.faces)
        ee !== Re && ne[ee].add(Re);
  const ye = new Set(D.faces.flatMap((W, ee) => Q[ee] !== "rest" || [...ne[ee]].some((Re) => Q[Re] === "inner") && [...ne[ee]].some((Re) => Q[Re] === "outer") ? [ee] : [])), L = /* @__PURE__ */ new Set(), j = [], oe = k(b), se = _(ie(w, $, f / 2));
  for (D.faces.forEach((W, ee) => {
    if (!(Q[ee] !== "rest" || W.surface !== "plane" || ![...ne[ee]].some((Re) => Q[Re] !== "rest")))
      for (const [Re, Bo] of [[oe, 0], [ze(oe, -1), -i]])
        K(W.normal, Re) > 1 - 1e-7 && Math.abs(K(te(W.point, ie(se, oe, Bo)), Re)) < 1e-5 * B && K(te(W.point, se), k($)) > -1e-6 * B && j.push(ee);
  }); j.length; ) {
    const W = j.pop();
    L.has(W) || ye.has(W) || (L.add(W), j.push(...ne[W]));
  }
  Bd(e, N, (W) => L.has(W) ? 1 : ye.has(W) ? void 0 : 0) && ge(v("Folded like this the sheet would run into itself. Bend it less, or move the line."));
  const le = new Set(D.faces.flatMap((W, ee) => !L.has(ee) && !ye.has(ee) && W.name ? [W.name] : [])), we = (W) => Pt(n, W), Pe = s.top ? l.a : l.b, We = s.top ? l.b : l.a, et = new Set(D.faces.flatMap((W, ee) => L.has(ee) && W.name ? [W.name] : [])), ot = we("fbi0"), Z = we("fbo0"), J = (W, ee) => {
    const Re = nr(n, W, [ee]);
    return Re.length <= Ya && On(Re) ? Re : "";
  }, ue = D.faces.map((W, ee) => Q[ee] === "inner" ? ot : Q[ee] === "outer" ? Z : L.has(ee) ? W.name === Pe ? we("fi0") : W.name === We ? we("fo0") : W.name && le.has(W.name) ? J("along", W.name) : null : ye.has(ee) && W.name && (le.has(W.name) || et.has(W.name)) ? J("between", W.name) : null), he = Ns(e, N, D, n, ue), Ee = (W) => ({ origin: _(W.origin), u: k(W.u), v: k(W.v), n: k(W.n) }), ae = r.regions.map((W, ee) => ee !== s.region && et.has(W.a) ? { ...W, frame: Ee(W.frame) } : W), Ae = ae.length, Oe = r.bends.map((W) => et.has(W.inner) ? { ...W, axis: _(W.axis), along: k(W.along), start: k(W.start), out: k(W.out), from: W.from === s.region ? Ae : W.from, to: W.to === s.region ? Ae : W.to } : W), _e = ro(h, C), pt = so(l.flat, K(A, h.u), K(A, h.v)), Ft = so(l.flat, K($, h.u), K($, h.v)), It = we("fi0"), st = we("fo0");
  return dt.set(he, {
    ...r,
    regions: [...ae, { feature: n, a: s.top ? It : st, b: s.top ? st : It, frame: Ee(h), flat: l.flat }],
    bends: [...Oe, { feature: n, inner: ot, outer: Z, ...c, axis: R, along: A, start: ze(b, -1), out: $, from: s.region, to: Ae, strip: { o: Lo(l.flat, _e[0], _e[1]), u: pt, v: Ft, from: V, to: G }, up: s.top }]
  }), he;
}
function Jc(e, t) {
  const n = t.reduce((s, [r, i], a) => {
    const [c, u] = t[(a + 1) % t.length];
    return s + r * u - c * i;
  }, 0) < 0 ? -1 : 1;
  let o = [...e];
  for (let s = 0; s < t.length && o.length; s++) {
    const [r, i] = t[s], [a, c] = t[(s + 1) % t.length], u = ([l, h]) => n * ((a - r) * (h - i) - (c - i) * (l - r)), f = [];
    o.forEach((l, h) => {
      const d = o[(h + 1) % o.length], p = u(l), m = u(d);
      if (p >= 0 && f.push(l), p > 0 && m < 0 || p < 0 && m > 0) {
        const g = p / (p - m);
        f.push([l[0] + g * (d[0] - l[0]), l[1] + g * (d[1] - l[1])]);
      }
    }), o = f;
  }
  return Math.abs(o.reduce((s, [r, i], a) => {
    const [c, u] = o[(a + 1) % o.length];
    return s + r * u - c * i;
  }, 0)) / 2;
}
function Jd(e) {
  const { size: t, height: n, loops: o } = e;
  if (!o)
    return n !== void 0 ? { kind: "rectangle", width: t, depth: n } : { kind: "circle", radius: t / 2, segments: 64 };
  const s = o.map((i, a) => i.kind === "circle" ? { kind: "circle", id: `l${a}`, center: [i.center[0] * t, i.center[1] * t], radius: i.radius * t, segments: 64 } : { kind: "outline", id: `l${a}`, points: i.points.map(([c, u]) => [c * t, u * t]), ...i.bulges ? { bulges: i.bulges } : {} });
  if (s.length > 1)
    return { kind: "region", loops: s };
  const [r] = s;
  return r.kind === "circle" ? { kind: "circle", center: r.center, radius: r.radius, segments: 64 } : { kind: "outline", points: r.points, ...r.bulges ? { bulges: r.bulges } : {} };
}
function Qd(e, t, n, o, s, r, i) {
  const a = En(n), { thickness: c } = a, u = a.regions[r.region], [f, l] = s.at, h = { version: 1, id: "cut", name: "", plane: "XY", profile: Jd(s) }, d = Math.min(0.05, or / 4), p = e.profile.translate(s.angle ? e.profile.rotate(i(h), s.angle) : i(h), [f, l]), m = e.extrude(i(h), c + 2 * d);
  let g = _o(e, m, ys(h, (T) => Number(T)), `${o}:g`);
  s.angle && (g = e.rotate(g, [0, 0, 1], s.angle));
  const { frame: b } = u, M = K(ct(b.u, b.v), b.n) > 0, x = qt(e, e.translate(g, [f, l, 0]), b, ie(b.origin, b.n, M ? -c - d : d)), w = e.tessellate(e.extrude(p, 1), { tolerance: 0.01, angleDeg: 5 }), y = [];
  for (let T = 0; T < w.indices.length; T += 3) {
    const N = [0, 1, 2].map((C) => {
      const R = 3 * w.indices[T + C];
      return [w.positions[R], w.positions[R + 1], w.positions[R + 2]];
    });
    N.every((C) => Math.abs(C[2]) < 1e-9) && y.push(N.map((C) => Lo(u.flat, C[0], C[1])));
  }
  for (const T of a.bends) {
    if (T.from !== r.region && T.to !== r.region)
      continue;
    const { o: N, u: C, v: R, from: O, to: I } = T.strip, k = (P, F) => [N[0] + P * C[0] + F * R[0], N[1] + P * C[1] + F * R[1]], _ = [k(O, 0), k(I, 0), k(I, T.allowance), k(O, T.allowance)];
    y.reduce((P, F) => P + Jc(F, _), 0) > 1e-6 && ge(v`This cut-out reaches into the bend of ${t.nodes[T.feature]?.name ?? T.feature}. Move it, or cut it into the flat sheet before that bend (a cut-out may run across the line of a later bend).`);
  }
  const A = e.volume(n), S = e.subtract(n, x), $ = A - e.volume(S), E = e.profile.area(p) * c;
  if ($ > 1e-6 || ge(v("This cut-out misses the sheet.")), $ > E * (1 + 1e-5) + 1e-6)
    throw new z("kernel-failure", v`The exact kernel cut ${$e($)} mm³ out of the sheet instead of at most ${$e(E)} mm³. The model was not changed.`);
  return e.solidCount(S) !== 1 && ge(v("This cut-out would cut the sheet into pieces.")), cn(n, S);
}
function ep(e, t, n, o, s, r) {
  if (s.operation === "sheet") {
    const c = Ld(e, n, s), u = dt.get(c);
    return dt.set(c, { ...u, regions: u.regions.map((f) => ({ ...f, feature: o })) }), c;
  }
  dt.has(n) || Gd(t, o);
  const i = En(n);
  if (s.operation === "flange") {
    const c = e.topology(n), f = r.edges().map((l) => pa(i, c, l)).reduce((l, h, d) => Xd(e, t, l, o, s, h, d), n);
    return s.cornerRelief ? Wd(e, t, f, o, s.cornerRelief) : f;
  }
  if (s.operation === "hem") {
    const c = e.topology(n);
    return r.edges().map((f) => pa(i, c, f)).reduce((f, l, h) => Kd(e, t, f, o, s, l, h), n);
  }
  const a = () => {
    if (!s.on)
      return { region: 0, top: !0 };
    const { faces: c } = e.topology(n), u = new Set(r.faces([s.on]).map((l) => c[l].name)), f = i.regions.findIndex((l) => u.has(l.a) || u.has(l.b));
    return f < 0 ? ge(v("Choose a flat side of the sheet, not its rim or a bend.")) : { region: f, top: u.has(i.regions[f].a) };
  };
  return s.operation === "bend" ? qd(e, n, o, s, a()) : Qd(e, t, n, o, s, a(), r.profile);
}
function tp(e, t, n) {
  const o = $n(e, t, { tolerance: 0.02, angleDeg: 5, faces: !0 }), { faces: s } = e.topology(t);
  if (!o?.faceOf)
    return [];
  const r = /* @__PURE__ */ new Map();
  o.faceOf.forEach((a, c) => {
    const u = [0, 1, 2].map((l) => {
      const h = 3 * o.indices[3 * c + l];
      return [o.positions[h], o.positions[h + 1], o.positions[h + 2]];
    }), f = r.get(a);
    f ? f.push(u) : r.set(a, [u]);
  });
  const i = (a, c, u, f) => {
    const l = s.filter((p) => p.name === c && p.surface === u).flatMap((p) => r.get(p.index) ?? []), h = l.map((p) => p.map(f)), d = h.flat();
    return { feature: a, triangles: h, bent: l, box: d.reduce((p, [m, g]) => [Math.min(p[0], m), Math.min(p[1], g), Math.max(p[2], m), Math.max(p[3], g)], [1 / 0, 1 / 0, -1 / 0, -1 / 0]) };
  };
  return [
    ...n.regions.map((a) => i(a.feature, a.a, "plane", (c) => {
      const [u, f] = ro(a.frame, c);
      return Lo(a.flat, u, f);
    })),
    ...n.bends.map((a) => i(a.feature, a.inner, "cylinder", (c) => {
      const u = te(c, a.axis), f = Math.min(1, Yd(u, a.start, a.out) / (a.angle * xt)) * a.allowance, l = K(u, a.along), { o: h, u: d, v: p } = a.strip;
      return [h[0] + l * d[0] + f * p[0], h[1] + l * d[1] + f * p[1]];
    }))
  ];
}
function np(e, t) {
  const n = /* @__PURE__ */ new Map();
  return t.forEach((o, s) => t.slice(s + 1).forEach((r) => {
    if (o.box[0] >= r.box[2] || r.box[0] >= o.box[2] || o.box[1] >= r.box[3] || r.box[1] >= o.box[3])
      return;
    let i = 0;
    const a = /* @__PURE__ */ new Set();
    if (o.triangles.forEach((f, l) => r.triangles.forEach((h, d) => {
      const p = Jc(f, h);
      p > 1e-6 && (i += p, a.add(o.bent[l]), a.add(r.bent[d]));
    })), i < 0.01)
      return;
    const c = [o.feature, r.feature].sort().join("|"), u = n.get(c);
    if (u) {
      u.area += i;
      for (const f of a)
        u.marks.add(f);
    } else
      n.set(c, { a: o.feature, b: r.feature, area: i, marks: a });
  })), [...n.values()].map(({ a: o, b: s, area: r, marks: i }) => ({ features: [o, s], names: [e.nodes[o]?.name ?? o, e.nodes[s]?.name ?? s], area: r, marks: [...i].flatMap((a) => a.flatMap((c) => [c[0], c[1], c[2]])) }));
}
function op(e, t, n, o, s) {
  const r = dt.get(o), i = e.topology(o), a = t.nodes[n].name, c = r ? { regions: r.regions.map(({ feature: w, a: y, b: A, frame: S }) => ({ feature: w, a: y, b: A, ...S })), defaults: { radius: r.radius, kFactor: r.kFactor } } : {};
  if (s.partsOnly)
    return { id: n, name: a, thickness: r?.thickness ?? 0, size: [0, 0], area: 0, outline: [], bends: [], overlaps: [], ...c };
  const u = r ? tp(e, o, r) : [], f = r ? np(t, u) : [], l = r && i.faces.filter((w) => w.name === r.regions[0].b && w.surface === "plane").sort((w, y) => y.area - w.area)[0], h = e.sheetMetal.flatPattern(o, { ...l ? { fixedFace: l.index } : {}, ...r ? {} : { kFactor: s.kFactor ?? ec } }), d = e.sheetMetal.bends(o);
  if (r && !f.length) {
    const w = (S) => {
      const $ = /* @__PURE__ */ new Map();
      for (const E of S)
        E.name && E.surface === "plane" && $.set(E.name, ($.get(E.name) ?? 0) + E.area);
      return $;
    }, y = w(i.faces), A = w(e.topology(h.solid).faces);
    for (const S of r.regions)
      for (const $ of [S.a, S.b]) {
        const E = y.get($);
        if (E !== void 0 && !Ct(E, A.get($) ?? 0, E))
          throw new z("kernel-failure", v`The flat pattern is not complete: ${t.nodes[S.feature]?.name ?? S.feature} has ${$e(E)} mm² on the bent part and ${$e(A.get($) ?? 0)} mm² in the flat.`);
      }
  }
  const p = [], m = h.bends.map((w, y) => {
    const A = d.length === h.bends.length ? d[y]?.axis : void 0, S = A && r?.bends.find(($) => Ct($.radius, w.radius, 1) && Math.abs(K(Ze(A.direction), $.along)) > 1 - 1e-7 && Tt(ct(te(A.origin, $.axis), $.along)) < 1e-4);
    return p.push(S || void 0), {
      ...S ? { feature: S.feature, name: t.nodes[S.feature]?.name ?? S.feature } : {},
      angle: w.angle,
      radius: w.radius,
      kFactor: w.kFactor,
      kSource: S ? S.din ? "din6935" : "feature" : s.kFactor === "din6935" ? "din6935" : "assumed",
      allowance: w.allowance,
      length: w.length,
      direction: w.direction,
      line: [[w.line[0][0], w.line[0][1]], [w.line[1][0], w.line[1][1]]],
      ...S ? { marks: i.edges.filter(($) => $.faces.some((E) => i.faces[E].name === S.inner || i.faces[E].name === S.outer)).map(($) => $.points.flat()) } : {}
    };
  }), g = e.topology(h.solid), b = g.faces.map((w) => w.surface === "plane" && w.normal[2] < -1 + 1e-9), M = g.edges.filter((w) => w.faces.filter((y) => b[y]).length === 1).map((w) => w.points.flatMap((y) => [y[0], y[1]]));
  let x;
  if (s.order && r && r.bends.length && r.bends.every((w) => p.includes(w))) {
    const w = Dd(r.regions.map((S, $) => ({ frame: S.frame, flat: S.flat, triangles: u[$]?.triangles ?? [] })), r.bends, r.thickness), y = (S) => p.indexOf(r.bends[S]), A = (S) => t.nodes[r.regions[S].feature]?.name ?? r.regions[S].feature;
    x = { ...w.steps ? { steps: w.steps.map(y) } : {}, blocked: w.blocked.map(({ bend: S, region: $ }) => ({ bend: y(S), by: A($) })) };
  }
  return {
    id: n,
    name: a,
    thickness: h.thickness,
    size: [h.size[0], h.size[1]],
    area: e.profile.area(h.outline),
    outline: M,
    bends: m,
    overlaps: f,
    ...c,
    ...x ? { order: x } : {},
    ...s.dxf && !f.length ? { dxf: e.sheetMetal.flatPatternDxf(h, { bendLines: !!s.bendLines }) } : {}
  };
}
function Qc(e, t) {
  const n = [];
  for (let o = t; o && e.nodes[o] && !n.includes(o); ) {
    n.unshift(o);
    const s = e.nodes[o];
    o = s.source ?? s.inputs?.[0];
  }
  return n;
}
function el(e, t, n, o = {}) {
  const s = t.nodes[n];
  if (s?.kind !== "exact-feature")
    throw new z("invalid-input", v`${n} is not an exact feature`);
  const r = Kt(e, t, n, { local: !0, limits: o.limits, breps: o.breps });
  if (!e.isValid(r))
    throw new z("kernel-failure", v`${s.name}: the exact result is not a valid closed solid.`);
  const i = an(e, r, s.name), a = zd(r, n), c = s.sketchId ? e.solidCount(r) : 1;
  return { display: { sourceKey: Io(t, n), ...i }, volume: e.volume(r), ...a ? { bend: a } : {}, ...c > 1 ? { pieces: c } : {} };
}
class ao extends z {
  constructor(n, o, s, r = v("It was not used, and nothing was changed.")) {
    const i = s ?? v("Change the order in which its parts are joined, or export STL.");
    super("kernel-failure", `${o} ${r} ${i}`);
    ke(this, "bodyName");
    ke(this, "finding");
    ke(this, "wayOut");
    this.bodyName = n, this.finding = o, this.name = "CrossCheckError", this.wayOut = i;
  }
}
const Ps = /* @__PURE__ */ new WeakMap();
function tl(e, t, n) {
  Ps.set(e, { mesh: t, ...n ? { observe: n } : {}, volumes: /* @__PURE__ */ new WeakMap(), moved: /* @__PURE__ */ new WeakMap(), seen: /* @__PURE__ */ new Map() });
}
const sp = 64;
function rp(e, t) {
  const n = {}, o = (s) => {
    n[s] || (n[s] = e.nodes[s], nc(e.nodes[s]).forEach(o));
  };
  return o(t), nu({ ...e, roots: [t], nodes: n, assembly: void 0 });
}
const ip = (e) => Ps.has(e), ma = (e) => {
  const t = Math.abs(e) * 100;
  return t >= 10 ? t.toFixed(0) : t >= 1 ? t.toFixed(1) : t.toPrecision(2);
}, ns = (e, t) => Math.max(...[0, 1, 2].flatMap((n) => [Math.abs(e.min[n] - t.min[n]), Math.abs(e.max[n] - t.max[n])])), Fo = (e) => Math.max(...[0, 1, 2].flatMap((t) => [Math.abs(e.min[t]), Math.abs(e.max[t])]));
function nl(e, t) {
  const n = e.bbox(t), o = [...n.min], s = [...n.max], { positions: r } = e.tessellate(t, { tolerance: Math.max(...o.map((i, a) => s[a] - i)) * 2e-4, angleDeg: 5 });
  for (let i = 0; i < r.length; i++)
    o[i % 3] = Math.min(o[i % 3], r[i]), s[i % 3] = Math.max(s[i % 3], r[i]);
  return { min: o, max: s };
}
const ap = /* @__PURE__ */ new Set(["plane", "cylinder", "cone", "sphere", "torus"]), cp = (e, t) => e.topology(t).faces.every((n) => ap.has(n.surface)) ? e.bbox(t) : nl(e, t);
function ol(e, t, n, o = "", s = "", r) {
  const i = e.volume(t);
  let a = e.bbox(t);
  const c = e.solidCount(t), u = Math.max(Fo(a), Fo(n.bounds)), f = n.area * u * 12e-8 + 1e-7 * n.volume, l = n.faceting.volume + f, h = 4 * n.faceting.sag + u * 1e-6 + 1e-4;
  let d = ns(a, n.bounds);
  if (d > h && (a = nl(e, t), d = ns(a, n.bounds)), d > h && r) {
    const M = r(), x = ns(a, M.bounds);
    M.faceting.sag <= n.faceting.sag / 4 && x <= 0.4 * d && (d = Math.min(x, h));
  }
  const p = i - n.volume, { most: m, least: g } = n.solids, b = Math.abs(p) <= l ? d <= h ? c < g || c > m ? "solids" : void 0 : "box" : p < 0 ? "smaller" : "larger";
  return { id: o, name: s, volume: i, meshVolume: n.volume, volumeLimit: l, boxShift: d, boxLimit: h, solids: c, meshSolids: n.solids, ...b ? { fault: b } : {} };
}
function lp(e) {
  const { name: t, fault: n } = e, o = e.volume / e.meshVolume - 1;
  throw new ao(t, n === "smaller" ? v`The exact result of “${t}” is ${ma(o)} % smaller than the model.` : n === "larger" ? v`The exact result of “${t}” is ${ma(o)} % larger than the model.` : n === "box" ? v`The exact result of “${t}” reaches ${e.boxShift.toPrecision(2)} mm further or less far than the model.` : v`The exact result of “${t}” has ${e.solids} separate solids, the model has ${e.meshSolids.most}.`);
}
function up(e, t, n, o, s) {
  const { positions: r, indices: i } = o, a = Oo(o), c = tc(r, i), u = Math.min(1.5 * c.sag, s), f = [1 / 0, 1 / 0, 1 / 0], l = f.map((m) => -m);
  for (let m = 0; m < r.length; m++)
    f[m % 3] = Math.min(f[m % 3], r[m]), l[m % 3] = Math.max(l[m % 3], r[m]);
  const h = Fo(n), d = u * c.area + h * h * h * 1e-9 + 1e-6 * Math.abs(a), p = ns(n, { min: f, max: l });
  if (!(Math.abs(t - a) <= d && p <= 4 * s + 1e-6 * h))
    throw new z("kernel-failure", v`${e}: the kernel gives it ${t.toPrecision(6)} mm³, but its surface encloses ${a.toPrecision(6)} mm³, so the body in this file is damaged or was read wrongly. It was not imported. Import it as a mesh (STL, 3MF) instead.`);
}
function fp(e, t, n, o) {
  const s = e.bbox(n), r = Math.max(...[0, 1, 2].map((f) => s.max[f] - s.min[f])), i = e.tessellate(n, { tolerance: r * 2e-5, angleDeg: 2 }), a = Oo(i), c = tc(i.positions, i.indices), u = 1.5 * Math.min(c.sag, r * 2e-5) * c.area + Fo(s) ** 3 * 1e-9 + 1e-6 * o;
  if (Math.abs(o - a) > u)
    throw new ao(t, v`The exact volume of “${t}” (${o.toPrecision(7)} mm³) does not fit its own surface, which encloses ${a.toPrecision(7)} mm³.`, v("This happens at rounded corners that are not square. Its shape is right: STEP export works, and the mesh measures are closer."), v("No exact measure is given."));
}
function hp(e) {
  const t = Ps.get(e);
  if (!t)
    return;
  const n = /* @__PURE__ */ new Map();
  return {
    body(o, s, r) {
      const i = o.nodes[s];
      if (i.kind === "exact-feature")
        return;
      const a = rp(o, s);
      let c = t.seen.get(a);
      c || (c = t.mesh.witness(o, s, new Map([...n].map(([f, l]) => [f, l()])), e.volume(r)), t.seen.set(a, c), t.seen.size > sp && t.seen.delete(t.seen.keys().next().value));
      const u = ol(e, r, c, s, i.name, () => t.mesh.witness(o, s, new Map([...n].map(([f, l]) => [f, l()])), e.volume(r) * 1e-3));
      t.observe?.(u), u.fault && lp(u);
    },
    feature(o, s, r, i, a, c) {
      pp(e, s.name, r, i, a);
      let u;
      n.set(s.id, () => u || (u = { ...(s.kind === "exact-feature" && s.display?.sourceKey === Io(o, s.id) ? s.display : void 0) ?? c(), sag: dp }));
    }
  };
}
const dp = 0.01;
function pp(e, t, n, o, s) {
  if (n.sheet || n.sketchId || n.surface)
    return;
  const r = e.volume(o), i = e.volume(s), a = e.bbox(o), c = e.bbox(s), u = Math.max(Fo(a), 1), f = e.topology(o), l = f.faces.reduce((w, y) => w + y.area, 0), h = f.edges.reduce((w, y) => w + y.length, 0), d = (w) => {
    throw new ao(t, w, v("Try another size, or choose fewer edges or faces."));
  }, p = Math.max(...[0, 1, 2].flatMap((w) => [a.min[w] - c.min[w], c.max[w] - a.max[w]])), m = n.size, g = 1e-6 * (r + l * u * 0.01) + 1e-6, b = (w, y, A) => {
    i >= w - g && i <= y + g || d(v`The exact result of “${t}” has ${i.toPrecision(6)} mm³. From ${r.toPrecision(6)} mm³ this step can make ${Math.max(0, w).toPrecision(6)} to ${y.toPrecision(6)} mm³.`), p > A + 1e-4 + 1e-6 * u && d(v`The exact result of “${t}” reaches ${p.toPrecision(2)} mm further than this step can.`), e.solidCount(s) !== e.solidCount(o) && n.operation !== "shell" && d(v`The exact result of “${t}” has ${e.solidCount(s)} separate solids, before it there were ${e.solidCount(o)}.`);
  };
  if (n.operation === "fillet" || n.operation === "chamfer") {
    const w = n.operation === "chamfer" ? n.distance2 ?? (n.angle !== void 0 ? m * Math.tan(n.angle * Math.PI / 180) : m) : m, y = 2.5 * m * Math.max(m, w) * h;
    return b(r - y, r + y, 0);
  }
  if (n.operation === "shell") {
    const w = l * m, y = m * m * h * 2 + 8 * m ** 3;
    return n.direction === "outward" ? b(0, w + y, m) : b(0, Math.min(r, w + y), 0);
  }
  const M = Math.hypot(...[0, 1, 2].map((w) => a.max[w] - a.min[w])), x = M * Math.tan(Math.abs(m) * Math.PI / 180);
  b(r - l * x, r + l * x, x);
}
function ui(e) {
  const t = Ps.get(e);
  if (!t)
    return e;
  const n = (c) => {
    let u = t.volumes.get(c);
    if (u === void 0) {
      const f = t.moved.get(c);
      u = f ? n(f) : e.volume(c), t.volumes.set(c, u);
    }
    return u;
  }, o = (c) => {
    throw new z("kernel-failure", c);
  }, s = (c, ...u) => {
    const f = e.union(c, ...u);
    if (!u.length)
      return f;
    const l = [c, ...u], h = l.map(n), d = h.reduce((b, M) => b + M, 0), p = Math.max(...h), m = n(f), g = 1e-6 * d;
    return m < p - g && o(v`The exact kernel joined ${l.length} parts into a body of ${m.toPrecision(6)} mm³, less than the largest of them (${p.toPrecision(6)} mm³). Change the order in which they are joined, or export STL.`), m > d + g && o(v`The exact kernel joined ${l.length} parts into a body of ${m.toPrecision(6)} mm³, more than all of them together (${d.toPrecision(6)} mm³). Change the order in which they are joined, or export STL.`), f;
  }, r = (c, ...u) => {
    const f = e.subtract(c, ...u);
    if (!u.length)
      return f;
    const l = n(c), h = n(f), d = u.reduce((m, g) => m + n(g), 0), p = 1e-6 * l + 1e-6 * Math.min(d, l);
    return (h > l + p || h < l - d - p) && o(v`The exact kernel cut a body of ${l.toPrecision(6)} mm³ down to ${h.toPrecision(6)} mm³ with tools of ${d.toPrecision(6)} mm³, which cannot be. Change the order of the cuts, or export STL.`), f;
  }, i = (c, ...u) => {
    const f = e.intersect(c, ...u), l = Math.min(...[c, ...u].map(n)), h = n(f);
    return h > l * (1 + 1e-6) && o(v`The exact kernel found a common part of ${h.toPrecision(6)} mm³ for bodies of which one has only ${l.toPrecision(6)} mm³. Export STL instead.`), f;
  }, a = /* @__PURE__ */ new Set(["translate", "rotate", "mirror"]);
  return new Proxy(e, { get: (c, u) => {
    if (u === "union")
      return s;
    if (u === "subtract")
      return r;
    if (u === "intersect")
      return i;
    const f = Reflect.get(c, u, c);
    return a.has(u) ? (l, ...h) => {
      const d = f.call(c, l, ...h);
      return d !== l && t.moved.set(d, l), d;
    } : typeof f == "function" ? f.bind(c) : f;
  } });
}
const ga = 1e-7, ba = 1e-6, mp = (e) => e && e.length === 3 && e.every((t) => Number.isFinite(t)) ? "#" + e.map((t) => Math.round(Math.min(1, Math.max(0, t)) * 255).toString(16).padStart(2, "0")).join("") : null, ya = (e, t) => Math.abs(e - t) / Math.max(Math.abs(t), 1e-12), Er = (e) => [e[0], e[1], e[2]], gp = (e) => e?.replace(/[\u0000-\u001f\u007f]/g, " ").replace(/\s+/g, " ").trim().slice(0, 120) || "";
function fi(e) {
  if (!(e instanceof z))
    return e;
  const t = e.message;
  let n, o;
  return /^This is not a STEP file/.test(t) ? o = v("This is not a STEP file: it does not start with ISO-10303-21.") : /^The STEP file is incomplete/.test(t) ? o = v("The STEP file is incomplete: it does not end with END-ISO-10303-21; (was it cut short?).") : /^STEP input must not be empty/.test(t) ? o = v("The STEP file is empty.") : /^The STEP file holds no solid/.test(t) ? o = v("The STEP file holds no solid (no B-rep body).") : (n = /^The STEP file is malformed: ([\s\S]*)$/.exec(t)) ? o = v`The STEP file is malformed: ${n[1]}` : (n = /^The STEP file cannot be read exactly: ([\s\S]*)$/.exec(t)) ? o = v`The STEP file cannot be read exactly, so nothing was imported: ${n[1]}` : (n = /^The STEP file's (.*) is an open surface \(a sheet\), not a closed solid\.$/.exec(t)) ? o = v`The STEP file's ${n[1]} is an open surface (a sheet), not a closed solid, so nothing was imported.` : (n = /^The STEP file's (.*) is not a valid closed solid, even after repair\.$/.exec(t)) ? o = v`The STEP file's ${n[1]} is not a valid closed solid, even after repair, so nothing was imported.` : (n = /^The STEP file holds (\d+) bodies; at most (\d+) can be imported\.$/.exec(t)) && (o = v`The STEP file holds ${n[1]} bodies; at most ${n[2]} can be imported at once.`), o ? new z(e.code, o, { cause: e }) : e;
}
function sl(e, t, n, o) {
  if (!(t instanceof Uint8Array) || !t.byteLength)
    throw new z("invalid-input", v("The STEP file is empty."));
  if (t.byteLength > ls)
    throw new z("unsupported", v`The STEP file is larger than ${ls / 1048576} MiB.`);
  let s;
  o?.({ phase: "read", done: 0, total: 1 });
  try {
    s = e.importStepBodies(t, { maxBodies: Ro });
  } catch (c) {
    throw fi(c);
  }
  const r = n.replace(/\.(step|stp)$/i, "") || "STEP body", i = s.bodies.length, a = s.bodies.map(({ solid: c, name: u, color: f, occurrence: l, instanceOf: h, placement: d }, p) => {
    o?.({ phase: "body", done: p, total: i });
    const m = gp(u) || (i > 1 ? `${r} ${p + 1}` : r), g = { name: m, occurrence: l ? l.map((b) => ({ product: b.product, instance: b.instance })) : null, color: mp(f) };
    if (typeof h == "number" && d) {
      const b = d.rotation;
      return { ...g, copyOf: { source: h, transform: { position: Er(d.translation), rotation: jr([b[0][0], b[0][1], b[0][2], b[1][0], b[1][1], b[1][2], b[2][0], b[2][1], b[2][2]]), scale: [1, 1, 1] } } };
    }
    return { ...g, body: At(e, c, m) };
  });
  return o?.({ phase: "body", done: i, total: i }), { bodies: a, notes: s.notes };
}
function At(e, t, n) {
  const o = e.volume(t), s = e.area(t), r = e.bbox(t), i = e.exportStep(t);
  if (i.length > us)
    throw new z("unsupported", v`${n}: its exact B-rep is larger than ${us / 1048576} MiB as STEP, so it cannot be stored in the model.`);
  const a = an(e, t, n, sr);
  return up(n, o, r, a, sr.tolerance), { brep: { format: "step", text: i }, measures: { volume: o, area: s, min: Er(r.min), max: Er(r.max) }, display: a };
}
function _s(e, t, n) {
  const o = e.importStepBodies(t.brep.text, { maxBodies: 1 });
  if (o.bodies.length !== 1)
    throw new z("kernel-failure", v`${n}: the stored exact B-rep does not hold exactly one solid.`);
  const s = o.bodies[0].solid, r = e.bbox(s), i = t.measures;
  if (ya(e.volume(s), i.volume) > ga || ya(e.area(s), i.area) > ga || [0, 1, 2].some((a) => Math.abs(r.min[a] - i.min[a]) > ba || Math.abs(r.max[a] - i.max[a]) > ba))
    throw s.dispose(), new z("kernel-failure", v`${n}: its stored exact B-rep does not read back as it was imported (volume, area or box differ), so exact work on it is refused. Import the STEP file again.`);
  return s;
}
function $o(e, t = 16) {
  const n = /* @__PURE__ */ new Map(), o = (r, i) => _s(e, r, i), s = (r) => `${ou(r)}|${JSON.stringify(r.measures)}`;
  return {
    /** Read every exact body of `nodes` that is not cached yet. Call outside `k.scope`. The bodies of
     * this request are all kept (a 58-body STEP board measured with only 16 kept read 42 of them
     * twice); older ones are dropped down to `capacity`. */
    warm(r) {
      const i = /* @__PURE__ */ new Set();
      for (const a of r) {
        if (a.kind !== "exact-body")
          continue;
        const c = a, u = s(c), f = n.get(u);
        if (i.add(u), f) {
          n.delete(u), n.set(u, f);
          continue;
        }
        n.set(u, o(c, c.name));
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
const Xo = (e) => String(Number(e.toPrecision(6))), bp = 1;
function yp(e, t, n, o, s) {
  if (typeof s.plane != "object")
    throw new z("invalid-input", v`${n.name}: its sketch does not lie on a face.`);
  const r = s.plane.face, i = e.topology(o).faces.filter((a) => a.name === r);
  try {
    return ru(t, n.source, r, iu(i, () => Vr(t, r)));
  } catch (a) {
    throw new z("invalid-input", a instanceof Error ? a.message : String(a));
  }
}
function wp(e, t, n) {
  const { min: o, max: s } = e.bbox(t), r = [0, 1, 2, 3, 4, 5, 6, 7].map((a) => [a & 1 ? s[0] : o[0], a & 2 ? s[1] : o[1], a & 4 ? s[2] : o[2]]), i = (a) => [0, 1, 2].reduce((c, u) => c + (a[u] - n.origin[u]) * n.n[u], 0);
  return Math.max(0, -Math.min(...r.map(i))) + bp;
}
function wa(e, t, n, o, s, r, i, a) {
  const c = _o(e, e.extrude(s, a - i), ys(o, (u) => zt(u, t)), `${n}:g`);
  return qt(e, e.translate(c, [0, 0, i]), r, r.origin);
}
function xp(e, t, n, o, s, r) {
  const i = su(t, s.sketchId, n.name), a = yp(e, t, n, o, i), c = r(i), u = e.profile.area(c), f = e.volume(o), l = e.solidCount(o), h = (x) => {
    throw new z("invalid-input", x);
  };
  if (s.operation === "extrude") {
    const x = wa(e, t, n.id, i, c, a, 0, s.size), w = e.union(o, x), y = e.volume(w) - f, A = u * s.size;
    if (e.solidCount(w) > l && h(v("This extrusion does not touch the body: draw the sketch where the face is.")), y > 1e-9 || h(v("This extrusion adds nothing to the body: it lies inside it.")), y > A * (1 + 1e-6) + 1e-6)
      throw new z("kernel-failure", v`The exact kernel added ${Xo(y)} mm³ instead of at most ${Xo(A)} mm³. The model was not changed.`);
    return w;
  }
  const d = s.through ? wp(e, o, a) : s.size, p = wa(e, t, n.id, i, c, a, -d, 0), m = e.subtract(o, p), g = f - e.volume(m), b = u * d;
  if (g > 1e-9 || h(v("This cut misses the body: draw the sketch where the face is.")), g > b * (1 + 1e-6) + 1e-6)
    throw new z("kernel-failure", v`The exact kernel cut ${Xo(g)} mm³ out of the body instead of at most ${Xo(b)} mm³. The model was not changed.`);
  e.volume(m) > 1e-9 || h(v("This cut takes away the whole body."));
  const M = Rd(o);
  return M && e.solidCount(m) === l && Math.abs(g - u * M.thickness) <= 1e-6 * Math.max(1, g) && cn(o, m), m;
}
const He = (e, t = "invalid-input") => {
  throw new z(t, e);
}, Mp = (e) => {
  const t = [e.start, ...e.segments.map(vp)], n = [];
  for (let o = e.segments.length - 1; o >= 0; o--) {
    const s = e.segments[o], r = t[o];
    n.push(s.kind === "line" ? { kind: "line", to: r } : s.kind === "arc" ? { kind: "arc", via: s.via, to: r } : { kind: "spline", through: [...s.through.slice(0, -1).reverse(), r] });
  }
  return { start: bo(e), segments: n };
}, vp = (e) => e.kind === "spline" ? e.through[e.through.length - 1] : e.to, $p = (e, t) => {
  const n = (o) => [o[0] + t[0], o[1] + t[1], o[2] + t[2]];
  return { start: n(e.start), segments: e.segments.map((o) => o.kind === "line" ? { kind: "line", to: n(o.to) } : o.kind === "arc" ? { kind: "arc", via: n(o.via), to: n(o.to) } : { kind: "spline", through: o.through.map(n) }) };
}, mo = (e) => ({ start: e.start, segments: e.segments.map((t) => t.kind === "spline" ? { kind: "spline", through: t.through } : t) }), sn = (e, t) => Math.hypot(e[0] - t[0], e[1] - t[1], e[2] - t[2]);
function Ep(e, t) {
  const n = sn(e.start, t.start) + sn(bo(e), bo(t));
  return sn(e.start, bo(t)) + sn(bo(e), t.start) < n - 1e-9 ? { b: Mp(t), turned: !0 } : { b: t, turned: !1 };
}
function Ho(e, t, n) {
  const { scale: o, rotation: s, position: r } = n.transform;
  let i = t;
  return o.some((a) => a !== 1) && (i = e.sheet.scale(i, o)), [[1, 0, 0], [0, 1, 0], [0, 0, 1]].forEach((a, c) => {
    s[c] && (i = e.sheet.rotate(i, a, s[c]));
  }), r.some((a) => a !== 0) && (i = e.sheet.translate(i, r)), i;
}
function rl(e, t, n) {
  let o, s, r = !1;
  switch (n.from) {
    case "grid":
      o = e.sheet.grid(n.rows);
      break;
    case "cloud": {
      const i = n.points, a = [0, 1, 2].map((h) => Math.min(...i.map((d) => d[h]))), c = [0, 1, 2].map((h) => Math.max(...i.map((d) => d[h]))), u = Math.hypot(...c.map((h, d) => h - a[d])), f = e.sheet.fitPoints(i, { ...n.controls !== void 0 ? { controls: n.controls } : {}, ...n.smoothing !== void 0 ? { smoothing: n.smoothing } : {} });
      o = f.sheet, s = { maxDistance: f.report.maxDistance, rmsDistance: f.report.rmsDistance };
      const l = n.tolerance ?? cu(u);
      s.maxDistance <= l || He(v`${n.name}: the points lie up to ${s.maxDistance.toPrecision(3)} mm from the fitted surface, more than the ${l.toPrecision(3)} mm allowed. They are no surface seen from one side (a height field). Give them as rows (a grid), or allow more with --tolerance.`);
      break;
    }
    case "between": {
      const i = Ep(n.curves[0], n.curves[1]);
      r = i.turned, o = e.sheet.ruled(mo(n.curves[0]), mo(i.b));
      break;
    }
    case "along": {
      const i = zt(n.distance, t), a = n.direction.map((c) => c * i);
      o = e.sheet.ruled(mo(n.curves[0]), mo($p(n.curves[0], a)));
      break;
    }
    case "fill":
      o = e.sheet.fill(n.curves.map(mo), { tangent: !1 });
      break;
  }
  return co(e, n.name, o), { sheet: o, ...s ? { fit: s } : {}, ...r ? { turned: r } : {} };
}
function co(e, t, n) {
  const o = e.sheet.problems(n);
  o.length && He(v`${t}: the kernel finds the surface faulty (${o.slice(0, 3).join("; ")}). It was not used.`, "kernel-failure");
  const s = e.sheet.bbox(n), r = Math.max(1e-6, ...[0, 1, 2].map((u) => s.max[u] - s.min[u])), i = e.sheet.area(n), a = e.sheet.tessellate(n, { tolerance: r * 1e-4, angleDeg: 5 }), c = il(a);
  Math.abs(i - c) <= 0.01 * i + r * r * 1e-9 || He(v`${t}: the kernel gives the surface ${i.toPrecision(6)} mm², but its mesh has ${c.toPrecision(6)} mm². It was not used.`, "kernel-failure");
}
const il = ({ positions: e, indices: t }) => {
  let n = 0;
  for (let o = 0; o < t.length; o += 3) {
    const s = 3 * t[o], r = 3 * t[o + 1], i = 3 * t[o + 2], a = [e[r] - e[s], e[r + 1] - e[s + 1], e[r + 2] - e[s + 2]], c = [e[i] - e[s], e[i + 1] - e[s + 1], e[i + 2] - e[s + 2]];
    n += Math.hypot(a[1] * c[2] - a[2] * c[1], a[2] * c[0] - a[0] * c[2], a[0] * c[1] - a[1] * c[0]) / 2;
  }
  return n;
};
function Ln(e, t, n, o) {
  const s = o.cache.get(n);
  if (s)
    return s;
  const r = t.nodes[n];
  let i;
  if (r?.kind === "surface")
    i = Ho(e, rl(e, t, r).sheet, r);
  else if (r?.kind === "exact-feature" && r.operation === "join") {
    const a = hi(e, t, r, Fn(r, t).surface, o);
    if (a.kind === "solid")
      return He(v`${r.name} is closed: it is a solid now, not a sheet. Use it as a body.`);
    i = Ho(e, a.sheet, r);
  } else if (r?.kind === "exact-feature" && r.operation === "sheet-fillet") {
    const a = Fn(r, t).surface, c = Ln(e, t, r.source, o), u = Ln(e, t, r.others[0], o);
    let f, l;
    for (const h of [[1, 1], [1, -1], [-1, 1], [-1, -1]])
      try {
        f = e.sheet.fillet(c, u, a.size, { trim: !0, sides: h });
        break;
      } catch (d) {
        l ?? (l = d);
      }
    if (!f)
      throw l;
    co(e, r.name, f), i = Ho(e, f, r);
  } else if (r?.kind === "exact-feature" && r.operation === "trim") {
    const a = Fn(r, t).surface, c = Ln(e, t, r.source, o), u = o.solid(r.others[0]), f = e.sheet.trim(c, u, a.keep === "inside" ? "inside" : "outside");
    co(e, r.name, f), i = Ho(e, f, r);
  } else
    return He(v`${r?.name ?? n} is a solid, not a sheet. Thicken, join and cut take sheets; use Split for a flat cut of a solid.`);
  return o.cache.set(n, i), i;
}
function al(e) {
  const t = e.edges.filter((a) => a.faces.length === 1), n = new Set(t.map((a) => a.index)), o = [], s = (a) => {
    const c = e.edges[a].points;
    return [c[0], c[c.length - 1]];
  }, r = Math.max(1, ...t.flatMap((a) => a.points.flatMap((c) => c.map(Math.abs)))), i = 1e-6 * r;
  for (; n.size; ) {
    const a = n.values().next().value;
    n.delete(a);
    const c = [a];
    let [u, f] = s(a);
    for (let l = !0; l && sn(u, f) > i; ) {
      l = !1;
      for (const h of n) {
        const [d, p] = s(h);
        if (sn(d, f) <= i)
          f = p;
        else if (sn(p, f) <= i)
          f = d;
        else if (sn(d, u) <= i)
          u = p;
        else if (sn(p, u) <= i)
          u = d;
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
function Sp(e, t) {
  const n = t.flatMap((c) => e.edges[c].points), o = n.length, s = [0, 1, 2].map((c) => n.reduce((u, f) => u + f[c], 0) / o), r = [0, 0, 0];
  for (let c = 0; c < o; c++) {
    const u = n[c], f = n[(c + 1) % o];
    r[0] += (u[1] - f[1]) * (u[2] + f[2]), r[1] += (u[2] - f[2]) * (u[0] + f[0]), r[2] += (u[0] - f[0]) * (u[1] + f[1]);
  }
  const i = Math.hypot(...r), a = Math.max(...[0, 1, 2].map((c) => Math.max(...n.map((u) => u[c])) - Math.min(...n.map((u) => u[c]))));
  return i < 1e-12 ? { off: 1 / 0, size: a } : { off: Math.max(...n.map((c) => Math.abs(c.reduce((u, f, l) => u + (f - s[l]) * r[l], 0)) / i)), size: a };
}
function hi(e, t, n, o, s) {
  const r = [n.source, ...n.others ?? []].map((p) => Ln(e, t, p, s)), i = o.size;
  let a = e.sheet.stitch(r, { tolerance: i }), c = r.reduce((p, m) => p + e.sheet.area(m), 0);
  if (o.close && a.kind === "sheet") {
    const p = a.sheet, m = e.sheet.topology(p), g = [];
    for (const b of al(m)) {
      const { off: M, size: x } = Sp(m, b);
      M <= Math.max(1e-6 * x, i) || He(v`${n.name}: an opening of ${x.toPrecision(3)} mm is not flat (${M === 1 / 0 ? "its edges do not go round" : `${M.toPrecision(2)} mm out of its plane`}), so it cannot be capped. Fill it with a surface (surface fill) and join that.`), g.push(e.sheet.fill([{ body: p, edgeIndices: b }], { tangent: !1 }));
    }
    c += g.reduce((b, M) => b + e.sheet.area(M), 0), g.length && (a = e.sheet.stitch([p, ...g], { tolerance: i }));
  }
  if (a.kind === "sheet")
    return co(e, n.name, a.sheet), { kind: "sheet", sheet: a.sheet, open: a.report.openEdges };
  const u = a.solid, f = e.volume(u), l = e.bbox(u), h = Math.max(...[0, 1, 2].map((p) => l.max[p] - l.min[p]));
  (!(f > 1e-6 * h ** 3) || !e.isValid(u)) && He(v`${n.name}: the pieces close, but around no volume (${f.toPrecision(3)} mm³): some lie on each other. Leave out the doubled piece.`);
  const d = e.area(u);
  return Math.abs(d - c) <= 1e-6 * c + 1e-9 || He(v`${n.name}: the joined body has ${d.toPrecision(7)} mm² of surface, its pieces ${c.toPrecision(7)} mm². It was not used.`, "kernel-failure"), di(e, n.name, u, f), { kind: "solid", solid: u, open: 0 };
}
function Tp(e, t, n, o) {
  di(e, t, n, o);
}
function di(e, t, n, o) {
  const s = e.bbox(n), r = Math.max(...[0, 1, 2].map((f) => s.max[f] - s.min[f])), i = r * 1e-4, a = e.tessellate(n, { tolerance: i, angleDeg: 5 }), c = Oo(a), u = il(a);
  Math.abs(o - c) <= 1.5 * i * u + 1e-6 * o || He(v`${t}: the kernel gives it ${o.toPrecision(7)} mm³, but its surface encloses ${c.toPrecision(7)} mm³. It was not used.`, "kernel-failure");
}
function Ap(e, t, n, o, s) {
  if (o.operation === "thicken") {
    const m = Ln(e, t, n.source, s), g = e.sheet.area(m), b = Math.abs(o.size), M = e.sheet.thicken(m, o.size, o.both ? { both: !0 } : {}), x = e.volume(M), w = e.sheet.bbox(m), y = e.bbox(M);
    (!e.isValid(M) || e.solidCount(M) !== 1) && He(v`${n.name}: the thickened sheet is not one closed solid.`, "kernel-failure");
    const A = e.sheet.topology(m).edges.reduce((T, N) => T + (N.faces.length === 1 ? N.length : 0), 0), S = (e.area(M) - A * b) / 2, $ = S * b;
    x >= 0.5 * g * b && x <= 1.5 * g * b && Math.abs(x - $) <= 0.02 * $ || He(v`${n.name}: a sheet of ${g.toPrecision(6)} mm² thickened by ${b} mm has ${x.toPrecision(6)} mm³; its surface says ${$.toPrecision(6)} mm³. It was not used.`, "kernel-failure");
    const E = Math.max(...[0, 1, 2].flatMap((T) => [w.min[T] - y.min[T], y.max[T] - w.max[T]]));
    return E > b * (1 + 1e-6) + 1e-4 && He(v`${n.name}: the thickened sheet reaches ${E.toPrecision(3)} mm beyond the sheet, more than its thickness. It was not used.`, "kernel-failure"), di(e, n.name, M, x), M;
  }
  if (o.operation === "join") {
    const m = hi(e, t, n, o, s);
    return m.kind === "sheet" && He(v`${n.name}: ${m.open} edges are still open, so it is a sheet, not a solid. Join the missing pieces, or close flat openings (surface close). ${fs(n)}`), m.solid;
  }
  (o.operation === "sheet-fillet" || o.operation === "trim") && He(fs(n));
  const r = s.solid(n.source), i = Ln(e, t, n.others[0], s);
  let a;
  try {
    a = e.sheet.split(r, i);
  } catch (m) {
    throw m instanceof Error && /does not cut through/i.test(m.message) && He(v`${n.name}: the sheet does not cut through the body. Its edges end inside the body or it misses it: make the sheet reach past the body on every side.`), m;
  }
  const c = e.volume(r), [u, f] = a.map((m) => e.volume(m)), l = e.bbox(r), h = Math.max(...[0, 1, 2].map((m) => l.max[m] - l.min[m]));
  u > 1e-9 * h ** 3 && f > 1e-9 * h ** 3 || He(v`${n.name}: the sheet does not cut through the body, so nothing is cut off.`), Math.abs(u + f - c) <= 1e-6 * c || He(v`${n.name}: the two sides have ${(u + f).toPrecision(7)} mm³ together, the body had ${c.toPrecision(7)} mm³. It was not used.`, "kernel-failure");
  const d = o.keep === "below" ? a[1] : a[0], p = e.bbox(d);
  return [0, 1, 2].some((m) => p.min[m] < l.min[m] - 1e-6 * h - 1e-6 || p.max[m] > l.max[m] + 1e-6 * h + 1e-6) && He(v`${n.name}: the side kept reaches out of the body it was cut from. It was not used.`, "kernel-failure"), d;
}
const Ip = (e, t, n) => e.nameFaces(t, Fc(e.topology(t)).map((o) => Pt(n, o)));
function Xs(e, t, n) {
  const o = e.sheet.tessellate(t, Gr), s = [], r = [], i = new no(), a = new Uint32Array(o.positions.length / 3), c = (f) => {
    const l = Math.round(f * 1e6) / 1e6;
    return Object.is(l, -0) ? 0 : l;
  };
  for (let f = 0; f < a.length; f++) {
    const l = Math.round(o.positions[3 * f] * 1e6), h = Math.round(o.positions[3 * f + 1] * 1e6), d = Math.round(o.positions[3 * f + 2] * 1e6);
    let p = i.get(l, h, d);
    p === void 0 && (p = s.length / 3, i.set(l, h, d, p), s.push(c(o.positions[3 * f]), c(o.positions[3 * f + 1]), c(o.positions[3 * f + 2]))), a[f] = p;
  }
  for (let f = 0; f < o.indices.length; f += 3) {
    const l = a[o.indices[f]], h = a[o.indices[f + 1]], d = a[o.indices[f + 2]];
    l !== h && h !== d && d !== l && r.push(l, h, d);
  }
  r.length || He(v`${n}: the surface has no area to show.`, "kernel-failure"), (s.length > Ja || r.length > Qa) && He(v`${n}: the exact display mesh exceeds 250000 vertices or 500000 triangles.`, "unsupported");
  const u = e.sheet.topology(t).edges.filter((f) => f.faces.length === 1).slice(0, 4096).map((f) => f.points.slice(0, 1e3).flatMap((l) => l.map(c)));
  return { positions: s, indices: r, sheet: !0, ...u.length ? { openEdges: u } : {} };
}
function kp(e, t, n, o) {
  const s = t.nodes[n];
  if (s?.kind === "surface") {
    const i = rl(e, t, s);
    return { display: { sourceKey: au(t, n), ...Xs(e, i.sheet, s.name), ...i.fit ? { fit: i.fit } : {} }, area: e.sheet.area(i.sheet) };
  }
  if (s?.kind !== "exact-feature")
    return;
  if (s.operation === "sheet-fillet" || s.operation === "trim") {
    const i = Ln(e, t, n, o);
    return { display: { sourceKey: Io(t, n), ...Xs(e, i, s.name) }, area: e.sheet.area(i) };
  }
  if (s.operation !== "join")
    return;
  const r = hi(e, t, s, Fn(s, t).surface, o);
  if (r.kind !== "solid")
    return { display: { sourceKey: Io(t, n), ...Xs(e, r.sheet, s.name) }, area: e.sheet.area(r.sheet) };
}
class eo extends z {
  constructor(n, o) {
    super(n.code, n.message, o);
    ke(this, "diagnostic");
    this.diagnostic = n, this.name = "ExactLoweringError";
  }
}
const qn = (e) => {
  throw new z("unsupported", e);
};
function xa(e, t, n) {
  if (!n?.some((s) => s !== 0))
    return vi([...t]), e.profile.polygon([t]);
  vi([...t], [...n]);
  const o = t.map((s, r) => {
    const i = t[(r + 1) % t.length], a = n[r] ?? 0;
    return a ? { kind: "arc", via: Za(s, i, a), to: i } : { kind: "line", to: i };
  });
  return e.profile.path(t[0], o);
}
const Ma = (e, t, n) => {
  const o = e.profile.circle(n);
  return t[0] || t[1] ? e.profile.translate(o, [t[0], t[1]]) : o;
};
function wo(e, t, n) {
  const o = t.profile;
  switch (o.kind) {
    case "rectangle":
      return e.profile.rectangle(zt(o.width, n), zt(o.depth, n), !0);
    case "circle":
      return Ma(e, o.center ?? [0, 0], zt(o.radius, n));
    case "outline":
      return xa(e, o.points, o.bulges);
    case "region": {
      du(o.loops, (i) => zt(i, n));
      const s = (i) => i.kind === "circle" ? Ma(e, [zt(i.center[0], n), zt(i.center[1], n)], zt(i.radius, n)) : xa(e, i.points, i.bulges), r = o.loops.map(s).map((i) => ({ profile: i, area: e.profile.area(i) })).sort((i, a) => a.area - i.area);
      return e.profile.subtract(r[0].profile, ...r.slice(1).map((i) => i.profile));
    }
    case "path":
      return qn("Close the sketch path before creating a solid.");
    default:
      return qn(`Sketch profile '${o.kind}' has no exact lowering.`);
  }
}
function go(e, t, n) {
  let o = t;
  return [[1, 0, 0], [0, 1, 0], [0, 0, 1]].forEach((s, r) => {
    n[r] && (o = e.rotate(o, s, n[r]));
  }), o;
}
const to = () => ({ origins: /* @__PURE__ */ new Map(), old: /* @__PURE__ */ new Map() }), Np = /* @__PURE__ */ new Set(["box", "cylinder", "sphere", "hole", "code", "extrusion", "revolution", "exact-body"]);
function Pp(e, t, n, o, s) {
  const r = e.topology(t), { faces: i } = r, { id: a } = n;
  if (vu.has(n.kind)) {
    if (n.kind !== "exact-body")
      for (const l of i)
        o.origins.set(zs(a, l.index), `${a}~${n.kind}.${l.index}/${i.length}`);
    return e.nameFaces(t, i.map((l) => zs(a, l.index)));
  }
  const c = Fc(r).map((l) => Pt(a, l)), u = s ? Dc(s.shape) : n.kind !== "extrusion", f = n.kind === "code" ? uo(n.program.version + n.program.source) : "";
  return u || (o.unsteady = !0), c.forEach((l, h) => {
    o.old.set(zs(a, h), { name: l, sure: u });
    const d = s && i[h].name && s.names.origins.get(i[h].name);
    d && o.origins.set(l, `${a}~${f}.${d}`);
  }), e.nameFaces(t, c);
}
const _p = (e, t, n, o) => e.nameFaces(t, e.topology(t).faces.map((s) => On(s.name) ? Mu(n, o, s.name) : null));
function Eo(e, t, n, o) {
  return hu(e.topology(n), o, (s) => Vr(t, s));
}
function Cp(e, t) {
  const n = t.lastIndexOf("/") + 1, o = e.old.get(t.slice(n));
  return o ? { name: t.slice(0, n) + o.name, sure: o.sure } : void 0;
}
function cl(e) {
  const t = new Map([...e.old].map(([n, { name: o, sure: s }]) => [o, { name: n, sure: s }]));
  return (n) => {
    const o = n.lastIndexOf("/") + 1, s = t.get(n.slice(o));
    return s && { name: n.slice(0, o) + s.name, sure: s.sure };
  };
}
function pi(e, t, n, o, s, r) {
  const i = Xr(n.edges) ? n.edges.group : void 0;
  if (i)
    return lu(e.topology(o), i, t, n);
  if (!s.some((w) => uu(t, w)))
    return Eo(e, t, o, s);
  let a = !0;
  const c = s.map((w) => ({ ...w, faces: w.faces.map((y) => {
    if (!fu(t, y))
      return y;
    const A = Cp(r, y);
    return A?.sure || (a = !1), A?.name ?? y;
  }).sort() }));
  if (a)
    return Eo(e, t, o, c);
  const u = () => {
    throw new oc([], v("Its edges were chosen in an older version by face numbers that can change, and nothing shows any more which edges were meant. Choose the edges again; nothing was rebuilt."));
  }, { display: f } = n;
  if (!f || f.sourceKey !== Io(t, n.id))
    return u();
  const l = e.topology(o), h = l.edges.reduce((w, y) => y.points.reduce((A, S) => Math.max(A, ...S.map(Math.abs)), w), 1), { size: d, operation: p } = Fn(n, t), m = 2 * Gr.tolerance, g = l.edges.flatMap((w, y) => {
    const A = w.points.length, S = w.curve === "line", $ = S ? [w.points[0].map((E, T) => (E + w.points[A - 1][T]) / 2)] : Array.from({ length: Math.min(5, A) }, (E, T) => w.points[Math.round((A - 1) * (0.3 + 0.1 * T))]);
    return Math.max(...$.map((E) => Ru(E, f))) > (S ? 1e-5 * h : m) ? [y] : [];
  }), b = Oo(f), M = (w) => {
    if (!w.every((y) => g.includes(y)))
      return !1;
    try {
      const y = p === "fillet" ? e.fillet(o, d, { edgeIndices: w }) : e.chamfer(o, d, { edgeIndices: w });
      return Math.abs(Oo(an(e, y, n.name)) - b) <= 1e-6 * Math.abs(b);
    } catch {
      return !1;
    }
  };
  let x;
  try {
    x = Eo(e, t, o, c);
  } catch {
  }
  return x && M(x) ? x : g.length === s.length && M(g) ? g : u();
}
function mi(e, t, n, o) {
  const { faces: s } = e.topology(n), r = /* @__PURE__ */ new Set();
  for (const i of o) {
    let a;
    if ("face" in i) {
      if (a = s.flatMap((c) => c.name === i.face ? [c.index] : []), !a.length)
        throw new z("invalid-input", v`The face ${Vr(t, i.face)} no longer exists after an upstream change. Choose the face again; nothing was rebuilt.`);
    } else {
      const [c, u, f] = i.faceNormal, l = (m) => m[0] * c + m[1] * u + m[2] * f, h = s.filter((m) => m.surface === "plane" && l(m.normal) > 1 - 1e-9), d = Math.max(...h.map((m) => l(m.point))), p = i.outermost ? h.filter((m) => d - l(m.point) < 1e-6 * Math.max(1, Math.abs(d))) : h;
      if (!p.length || !i.outermost && p.length > 1)
        throw new z("invalid-input", p.length ? v`Several flat faces look in the direction ${i.faceNormal.join(", ")}; choose one by its name.` : v`No flat face looks in the direction ${i.faceNormal.join(", ")}.`);
      a = p.map((m) => m.index);
    }
    for (const c of a)
      r.add(c);
  }
  return [...r];
}
function Op(e, t, n, o) {
  if ("origin" in o)
    return o;
  const { faces: s } = e.topology(n), [r, ...i] = mi(e, t, n, [o]).map((c) => s[c]), a = (c) => c.surface === "plane" && c.normal.every((u, f) => Math.abs(u - r.normal[f]) < 1e-9) && Math.abs(c.normal.reduce((u, f, l) => u + f * (c.point[l] - r.point[l]), 0)) < 1e-6;
  if (r.surface !== "plane" || !i.every(a))
    throw new z("invalid-input", v("The face that keeps its size must be flat."));
  return { origin: r.point, normal: r.normal.map((c) => -c) };
}
const Fp = (e) => e === "fillet" || e === "chamfer";
function Dp(e, t, n, o, s) {
  const { operation: r, size: i } = o, a = (c) => ({ faceIndices: mi(e, t, n, c) });
  if (r === "fillet")
    return e.fillet(n, i, s);
  if (r === "chamfer") {
    if (!o.measuredOn)
      return e.chamfer(n, i, s);
    const c = a(o.measuredOn);
    return e.chamfer(n, i, s, o.angle !== void 0 ? { angle: o.angle, reference: c } : { distance2: o.distance2, reference: c });
  }
  if (r === "shell") {
    const { openFaces: c = [], direction: u, corners: f } = o, l = { ...u ? { direction: u } : {}, ...f ? { corners: f } : {} };
    return c.every((h) => "faceNormal" in h) ? e.shell(n, i, c, l) : e.shell(n, i, a(c), l);
  }
  return e.draft(n, a(o.faces), i, Op(e, t, n, o.neutral));
}
const va = /* @__PURE__ */ new WeakMap(), Rp = (e) => {
  let t = va.get(e);
  return t || (t = /* @__PURE__ */ new Map(), va.set(e, t)), t;
};
function pn(e, t, n, o, s, r, i = !1, a, c = to(), u) {
  const f = i ? "named:" + n : n, l = s.get(f);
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
        const x = wu(h);
        d = e.revolve(e.profile.polygon([x]), 360), i && (d = pr(e, d, _c(x), !1));
        break;
      }
      case "code": {
        const { shape: x } = qa(h.program), w = i ? id(x) : void 0, y = Is(e, x, w);
        if (w && (p = { shape: x, names: w }), !y)
          throw new z("invalid-input", "Code produces no printable solid.");
        d = y;
        break;
      }
      case "extrusion": {
        const { distance: x, start: w, plane: y } = yu(h, t), A = t.sketches[h.sketchId];
        d = e.extrude(wo(e, A, t), x), i && (d = _o(e, d, ys(A, (S) => zt(S, t)))), w && (d = e.translate(d, [0, 0, w])), y === "XZ" ? d = go(e, d, [90, 0, 0]) : y === "YZ" && (d = go(e, d, [90, 0, 90]));
        break;
      }
      case "revolution": {
        const { plane: x, angle: w, axisOffset: y } = bu(h, t);
        let A = wo(e, t.sketches[h.sketchId], t);
        y && (A = e.profile.translate(A, [-y, 0])), d = oi(e, A, w), i && (d = pr(e, d, td(ys(t.sketches[h.sketchId], (S) => zt(S, t)), -y), e.profile.bounds(A).max[0] <= 0)), x === "XY" ? d = go(e, d, [-90, 0, 0]) : x === "YZ" && (d = go(e, d, [0, 0, 90])), y && (d = e.translate(d, x === "YZ" ? [0, y, 0] : [y, 0, 0]));
        break;
      }
      case "mirror": {
        const { axis: x, offset: w } = gu(h, t), y = [0, 0, 0];
        y[x] = 1;
        const A = pn(e, t, h.source, o, s, r, i, a, c, u);
        if (d = e.mirror(A, y), w) {
          const $ = [0, 0, 0];
          $[x] = 2 * w, d = e.translate(d, $);
        }
        const S = ($) => $.map((E, T) => T === x ? -E : E);
        da(A, d, S, ($) => S($).map((E, T) => T === x ? E + 2 * w : E));
        break;
      }
      case "split": {
        const { normal: x, offset: w } = mu(h, t), y = pn(e, t, h.source, o, s, r, i, a, c, u), A = () => new z("invalid-input", h.side === "positive" ? v("Nothing of the body lies on the + side of the split plane") : v("Nothing of the body lies on the − side of the split plane"));
        let S;
        try {
          S = e.splitByPlane(y, x, w);
        } catch ($) {
          throw $ instanceof Error && /nothing of the part lies/i.test($.message) ? A() : $;
        }
        if (d = h.side === "positive" ? S[0] : S[1], e.solidCount(d) < 1 || !(e.volume(d) > 1e-8))
          throw A();
        cn(y, d);
        break;
      }
      case "pattern": {
        const x = pu(h, t), w = pn(e, t, h.source, o, s, r, i, a, c, u), y = [w];
        if (x.mode === "linear")
          for (let A = 1; A < x.count; A++) {
            const S = [0, 0, 0];
            S[x.axis] = A * x.spacing, y.push(e.translate(w, S));
          }
        else {
          const A = x.sweep / (Math.abs(x.sweep) === 360 ? x.count : x.count - 1), S = [0, 0, 0];
          S[x.axis] = 1;
          for (let $ = 1; $ < x.count; $++)
            y.push(e.rotate(w, S, $ * A, x.center));
        }
        i && y.forEach((A, S) => {
          y[S] = _p(e, A, n, S);
        }), d = e.union(y[0], ...y.slice(1)), c.unsteady = !0;
        break;
      }
      case "boolean": {
        (h.useHoleRoles || h.operation !== "subtract") && (c.unsteady = !0);
        const x = h.inputs.map((w) => pn(e, t, w, o, s, r, i, a, c, u));
        if (h.useHoleRoles) {
          const w = x.filter((S, $) => t.nodes[h.inputs[$]].role !== "hole"), y = x.filter((S, $) => t.nodes[h.inputs[$]].role === "hole");
          w.length || qn("A combination of holes only has no solid to export.");
          const A = w.length > 1 ? e.union(w[0], ...w.slice(1)) : w[0];
          d = y.length ? e.subtract(A, ...y) : A, w.length === 1 && cn(A, d);
        } else
          d = h.operation === "union" ? e.union(x[0], ...x.slice(1)) : h.operation === "subtract" ? e.subtract(x[0], ...x.slice(1)) : e.intersect(x[0], ...x.slice(1));
        !h.useHoleRoles && h.operation === "subtract" && cn(x[0], d);
        break;
      }
      case "exact-feature": {
        const x = Fn(h, t);
        if (x.surface) {
          const S = { solid: ($) => {
            const E = pn(e, t, $, o, s, r, i, a, c, u);
            return u?.body(t, $, E), E;
          }, cache: Rp(s) };
          d = Ap(e, t, h, x.surface, S), u?.feature(t, h, x, d, d, () => an(e, d, h.name)), i && (d = Ip(e, d, h.id)), c.unsteady = !0;
          break;
        }
        const w = Xr(x.edges) ? x.edges.references : void 0, y = pn(e, t, h.source, o, s, r, i || !!w || !!x.sheet || !!x.sketchId || $i(x).length > 0, a, c, u);
        if (u?.body(t, h.source, y), x.sheet) {
          d = ep(e, t, y, n, x.sheet, { edges: () => Eo(e, t, y, w), faces: (S) => mi(e, t, y, S), profile: (S) => wo(e, S, t) }), u?.feature(t, h, x, y, d, () => an(e, d, h.name));
          break;
        }
        if (x.sketchId) {
          d = xp(e, t, h, y, x, (S) => wo(e, S, t)), u?.feature(t, h, x, y, d, () => an(e, d, h.name));
          break;
        }
        const A = w ? { edgeIndices: pi(e, t, h, y, w, c) } : x.edges;
        r && Hc(y, x.operation, A, r), d = Dp(e, t, y, x, A), u?.feature(t, h, x, y, d, () => an(e, d, h.name)), (i || w || $i(x).length) && (d = ad(e, d, y, h.id, x.operation, x.size)), Fp(x.operation) && cn(y, d);
        break;
      }
      case "exact-body":
        d = a ? a.solid(h) : $o(e, 0).solid(h);
        break;
      case "instance": {
        const x = t.nodes[h.source], w = (i ? "named:" : "") + "local:" + h.source;
        let y = s.get(w);
        if (!y) {
          const A = { ...t, nodes: { ...t.nodes, [x.id]: { ...x, transform: { ...Ke(), scale: [...x.transform.scale] } } } };
          y = pn(e, A, x.id, o, /* @__PURE__ */ new Map(), r, i, a, c, u), s.set(w, y);
        }
        d = y;
        break;
      }
      case "surface":
        return qn(fs(h));
      case "mesh":
        return qn(h.surface ? "Reference surfaces have no exact solid." : "Imported meshes have no exact B-rep; only bodies built from primitives, sketches, features and CAD Script can be exported or measured exactly.");
      default:
        return qn(`'${h.kind}' has no exact lowering.`);
    }
    i && Np.has(h.kind) && (d = Pp(e, d, h, c, p));
    const { scale: m, rotation: g, position: b } = h.transform, M = d;
    if (m.some((x) => x !== 1) && (d = e.scale(d, m)), d = go(e, d, g), b.some((x) => x !== 0) && (d = e.translate(d, b)), d !== M && m.every((x) => x === m[0])) {
      const x = rr(g), w = (y) => [0, 1, 2].map((A) => x[3 * A] * y[0] + x[3 * A + 1] * y[1] + x[3 * A + 2] * y[2]);
      da(M, d, w, (y) => w(y).map((A, S) => A * m[0] + b[S]), m[0]);
    }
  } catch (m) {
    if (m instanceof eo)
      throw m;
    const g = m instanceof z ? m.code : "invalid-input";
    if (m instanceof oc)
      throw new eo({ code: "invalid-input", bodyId: o, nodeId: n, feature: h.kind, reason: m.code, ...m instanceof xu ? { counts: { chosen: m.count, found: m.found } } : {}, message: `${h.name}: ${m.message}` }, { cause: m });
    let b = m instanceof Error ? m.message : String(m);
    const M = /the kernel did not finish within ([\d.]+) s/.exec(b);
    throw M && (b = v`The exact kernel stopped this step at its own ${M[1]} s limit, so it was not built. The model was not changed. Try a simpler body.`), new eo({ code: g, bodyId: o, nodeId: n, feature: h.kind, message: `${h.name} (${h.kind}): ${b}` }, { cause: m });
  }
  return s.set(f, d), d;
}
function ll(e, t, n, o, s, r) {
  const i = hp(e), a = pn(ui(e), t, n, o, /* @__PURE__ */ new Map(), r.limits, s, r.breps, r.notes, i);
  return i?.body(t, n, a), a;
}
function Cs(e, t, n, o = {}) {
  if (!t.roots.includes(n))
    throw new z("invalid-input", `${n} is not a top-level body.`);
  return ll(e, t, n, n, !!o.named, o);
}
function Kt(e, t, n, o = {}) {
  const s = t.nodes[n];
  if (!s)
    throw new z("invalid-input", `${n} is not a node of this model.`);
  const r = o.local ? { ...t, nodes: { ...t.nodes, [n]: { ...s, transform: Ke() } } } : t, i = t.roots.find((a) => a === n) ?? n;
  return ll(e, r, n, i, !!o.named, o);
}
const Sr = 2e3, Tr = 6e3, ws = 4e5;
function gi(e) {
  const t = Math.hypot(...e.max.map((n, o) => n - e.min[o]));
  return Math.min(0.05, Math.max(0.01, t * 2e-4));
}
const zp = (e) => e.flatMap((t) => [t[0], t[1], t[2]]);
function Lp(e, t) {
  if (!e || !t)
    return;
  const n = e.lastIndexOf("/") + 1, o = t.get(e.slice(n));
  return o && e.slice(0, n) + o;
}
function ul(e, t, n, o, s = { triangles: ws }, r) {
  const i = r && cl(r), a = e.topology(t);
  if (a.faces.length > Sr || a.edges.length > Tr)
    throw new z("unsupported", v`${o} has ${a.faces.length} faces and ${a.edges.length} edges, more than an exact drawing takes (${Sr} and ${Tr}).`);
  const c = e.bbox(t), u = { min: [...c.min], max: [...c.max] }, f = gi(u);
  let l = $n(e, t, { tolerance: f, angleDeg: 10, faces: !0 });
  if (l?.bands && l.planarFallbacks && (l = $n(e, t, { tolerance: f, angleDeg: 10, bands: !1, faces: !0 })), !l?.faceOf)
    throw new z("unsupported", v`${o}: the exact kernel did not mesh the body face by face.`);
  const h = l.indices.length / 3;
  if (h > s.triangles)
    throw new z("unsupported", v`${o}: the exact drawing would need more than ${ws} triangles.`);
  return s.triangles -= h, {
    id: n,
    name: o,
    tolerance: f,
    bounds: u,
    faces: a.faces.map((d) => {
      const p = Lp(d.name, r?.origins), m = d.name ? i?.(d.name) : void 0;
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
      points: zp(d.points),
      closed: d.closed,
      length: d.length,
      ...d.curve === "circle" && d.radius !== void 0 && d.center && d.axis ? { circle: { center: [...d.center], radius: d.radius, axis: [...d.axis] } } : {}
    })),
    mesh: { positions: Float64Array.from(l.positions), indices: Uint32Array.from(l.indices), faceOf: Uint32Array.from(l.faceOf) }
  };
}
function fl(e, t, n, o) {
  const s = [], r = [], i = { triangles: ws };
  for (const a of n) {
    const c = t.nodes[a].name;
    try {
      s.push(e.scope(() => {
        const u = to(), f = Cs(e, t, a, { limits: o.limits, breps: o.breps, named: !0, notes: u });
        if (!e.isValid(f))
          throw new z("kernel-failure", v`${c}: the exact result is not a valid closed solid.`);
        return ul(e, f, a, c, i, u);
      }));
    } catch (u) {
      if (o.fatal(u))
        throw u;
      const f = u instanceof eo ? u.diagnostic.code : u instanceof z ? u.code : "kernel-failure";
      r.push({ id: a, name: c, code: f, message: u instanceof Error ? u.message : String(u) });
    }
  }
  return { bodies: s, failures: r };
}
const hl = 5, Ar = 4e3, $a = (e) => ({
  surface: e.surface,
  point: [...e.point],
  normal: [...e.normal],
  ...e.radius !== void 0 ? { radius: e.radius } : {},
  ...e.axis ? { axis: { origin: [...e.axis.origin], direction: [...e.axis.direction] } } : {}
});
function dl(e, t, n, o) {
  const s = e.bbox(t), r = s.max[n] - s.min[n], i = Math.max(1e-9, r * 1e-12);
  if (!(o > s.min[n] + i && o < s.max[n] - i))
    return [];
  const a = [n === 0 ? 1 : 0, n === 1 ? 1 : 0, 0];
  let c;
  try {
    c = e.splitByPlane(t, a, o);
  } catch (h) {
    if (h instanceof z && /nothing of the part lies/.test(h.message))
      return [];
    throw h;
  }
  const u = e.topology(c[0]), f = new Set(u.faces.filter((h) => h.surface === "plane" && h.normal[n] < -1 + 1e-9 && Math.abs(h.point[n] - o) <= Math.max(1e-7, Math.abs(o) * 1e-12)).map((h) => h.index));
  if (!f.size)
    return [];
  const l = u.edges.filter((h) => h.faces.some((d) => f.has(d)) && !h.faces.every((d) => f.has(d)));
  if (l.length > Ar)
    throw new z("unsupported", v`The section's cut face has ${l.length} edges, more than ${Ar}.`);
  return l.map((h) => {
    const d = h.faces.find((g) => f.has(g)), p = h.faces.find((g) => !f.has(g)), m = [$a(u.faces[d]), ...p !== void 0 ? [$a(u.faces[p])] : []];
    return {
      curve: h.curve,
      faces: m.map((g, b) => b),
      points: h.points.flatMap((g) => [g[0], g[1], g[2]]),
      closed: h.closed,
      length: h.length,
      surfaces: m,
      ...h.curve === "circle" && h.radius !== void 0 && h.center && h.axis ? { circle: { center: [...h.center], radius: h.radius, axis: [...h.axis] } } : {}
    };
  });
}
function pl(e, t, n, o, s) {
  if (o.axis !== 0 && o.axis !== 1 || !Array.isArray(o.positions) || !o.positions.length || o.positions.length > hl || !o.positions.every((a) => typeof a == "number" && Number.isFinite(a) && Math.abs(a) <= 1e5))
    throw new z("invalid-input", v("Give the section axis and up to five cut positions."));
  const r = [], i = [];
  for (const a of n) {
    const c = t.nodes[a].name;
    try {
      r.push(e.scope(() => {
        const u = Cs(e, t, a, { limits: s.limits, breps: s.breps });
        if (!e.isValid(u))
          throw new z("kernel-failure", v`${c}: the exact result is not a valid closed solid.`);
        return { id: a, name: c, legs: o.positions.map((f) => dl(e, u, o.axis, f)) };
      }));
    } catch (u) {
      if (s.fatal(u))
        throw u;
      const f = u instanceof eo ? u.diagnostic.code : u instanceof z ? u.code : "kernel-failure";
      i.push({ id: a, name: c, code: f, message: u instanceof Error ? u.message : String(u) });
    }
  }
  return { axis: o.axis, positions: [...o.positions], bodies: r, failures: i };
}
class Y extends Error {
  constructor(n, o = "invalid-input") {
    super(n);
    ke(this, "code");
    this.name = "IgesError", this.code = o;
  }
}
const Ir = 16 * 1024 * 1024, kr = 2e5, Bp = 1e6, Up = { 1: 25.4, 2: 1, 4: 304.8, 5: 1609344, 6: 1e3, 7: 1e6, 8: 0.0254, 9: 1e-3, 10: 10, 11: 254e-7 }, Gp = { IN: 25.4, INCH: 25.4, MM: 1, FT: 304.8, MI: 1609344, M: 1e3, KM: 1e6, MIL: 0.0254, UM: 1e-3, MICRON: 1e-3, CM: 10, UIN: 254e-7 };
function So(e) {
  const t = e.replace(/\s+/g, "").replace(/[dD]/, "E");
  return t ? /^[+-]?(\d+\.?\d*|\.\d+)([eE][+-]?\d+)?$/.test(t) ? Number(t) : NaN : NaN;
}
function ml(e, t, n, o = Bp) {
  const s = [];
  let r = 0;
  const i = e.length;
  for (; ; ) {
    if (s.length > o)
      throw new Y(v`An IGES entity has more than ${o} parameters.`);
    for (; r < i && e[r] === " "; )
      r++;
    const a = /^(\d+)[Hh]/.exec(e.slice(r, r + 12));
    let c;
    if (a) {
      const f = Number(a[1]), l = r + a[0].length;
      if (l + f > i)
        throw new Y(v("The IGES file is malformed: a Hollerith string runs past the end of its section."));
      for (c = { text: e.slice(l, l + f), string: !0 }, r = l + f; r < i && e[r] === " "; )
        r++;
    } else {
      let f = r;
      for (; f < i && e[f] !== t && e[f] !== n; )
        f++;
      c = { text: e.slice(r, f).trim(), string: !1 }, r = f;
    }
    if (s.push(c), r >= i)
      return { parameters: s, end: i };
    const u = e[r++];
    if (u === n)
      return { parameters: s, end: r };
    if (u !== t)
      throw new Y(v("The IGES file is malformed: a parameter is followed by text that is not a delimiter."));
  }
}
const Qt = (e, t) => e.slice(t * 8, t * 8 + 8), Dt = (e) => {
  const t = e.trim();
  if (!t)
    return 0;
  const n = Number(t);
  return Number.isInteger(n) ? n : NaN;
};
function jp(e) {
  let t = "";
  for (let o = 0; o < e.length; o += 65536)
    t += String.fromCharCode(...e.subarray(o, Math.min(e.length, o + 65536)));
  let n = t.split(/\r\n|\n|\r/);
  return n.length && n[n.length - 1] === "" && n.pop(), n.length === 1 && n[0].length > 80 && n[0].length % 80 === 0 && (n = n[0].match(/[\s\S]{80}/g)), n.map((o) => o.length < 80 ? o.padEnd(80, " ") : o);
}
function gl(e) {
  if (!e.byteLength)
    throw new Y(v("The IGES file is empty."));
  if (e.byteLength > Ir)
    throw new Y(v`The IGES file is larger than ${Ir / 1048576} MiB.`);
  const t = jp(e), n = t[0] ?? "";
  if (n[72] === "B" || n[72] === "C")
    throw new Y(v("This IGES file uses the binary or compressed form; only the fixed 80-column ASCII form can be read."));
  const o = { S: [], G: [], D: [], P: [], T: [] };
  let s = "";
  for (const h of t) {
    if (h.length > 80 && h.slice(80).trim())
      throw new Y(v("This is not an IGES file: its records are longer than 80 columns."));
    const d = h[72];
    if (!(d in o))
      throw new Y(v("This is not an IGES file: a record has no section letter (S, G, D, P or T) in column 73."));
    if (s[s.length - 1] !== d) {
      if (s.includes(d))
        throw new Y(v("This is not an IGES file: its sections are not in the order Start, Global, Directory, Parameter, Terminate."));
      s += d;
    }
    o[d].push(h);
  }
  if (!/^S?GDPT$/.test(s) && !/^S?GT$/.test(s))
    throw new Y(s.includes("T") ? v("This is not an IGES file: its sections are not in the order Start, Global, Directory, Parameter, Terminate.") : v("The IGES file is incomplete: it has no Terminate section (was it cut short?)."));
  const r = o.T[0], i = [0, 1, 2, 3].map((h) => {
    const d = r.slice(h * 8, h * 8 + 8);
    return { letter: d[0], count: Dt(d.slice(1)) };
  });
  for (const { letter: h, count: d } of i)
    if (h in o && o[h].length !== d)
      throw new Y(v`The IGES file is incomplete: its Terminate section counts ${d} ${h} records but the file has ${o[h].length} (was it cut short?).`);
  if (o.D.length % 2)
    throw new Y(v("The IGES file is malformed: its Directory Entry section has an odd number of records."));
  const a = o.D.length / 2;
  if (a > kr)
    throw new Y(v`The IGES file has ${a} entities; at most ${kr} can be read.`);
  const c = Vp(o.G.map((h) => h.slice(0, 72)).join("")), u = [];
  for (let h = 0; h < a; h++) {
    const d = o.D[2 * h], p = o.D[2 * h + 1], m = Qt(d, 8).trim().padStart(8, "0"), g = {
      de: 2 * h + 1,
      type: Dt(Qt(d, 0)),
      form: Dt(Qt(p, 4)),
      transform: Dt(Qt(d, 6)),
      color: Dt(Qt(p, 2)),
      blank: Dt(m.slice(0, 2)),
      subordinate: Dt(m.slice(2, 4)),
      use: Dt(m.slice(4, 6)),
      label: Qt(p, 7).trim(),
      subscript: Dt(Qt(p, 8)),
      parameterStart: Dt(Qt(d, 1)),
      parameterLines: Dt(Qt(p, 3))
    };
    if (![g.type, g.form, g.transform, g.color, g.parameterStart, g.parameterLines].every(Number.isFinite) || g.type < 0)
      throw new Y(v`The IGES file is malformed: directory entry ${g.de} is not a valid entry.`);
    u.push({ ...g, subscript: Number.isFinite(g.subscript) ? g.subscript : 0 });
  }
  const f = o.P, l = /* @__PURE__ */ new Map();
  return {
    start: o.S.map((h) => h.slice(0, 72).trimEnd()).join(`
`).trim(),
    global: c,
    entities: u,
    entity(h) {
      if (!(!Number.isInteger(h) || h < 1 || h % 2 !== 1))
        return u[(h - 1) / 2];
    },
    parameters(h) {
      const d = l.get(h.de);
      if (d)
        return d;
      if (h.parameterStart < 1 || h.parameterLines < 1 || h.parameterStart - 1 + h.parameterLines > f.length)
        throw new Y(v`The IGES file is malformed: the parameters of entity ${h.type} (directory entry ${h.de}) lie outside the Parameter Data section.`);
      let p = "";
      for (let M = h.parameterStart - 1; M < h.parameterStart - 1 + h.parameterLines; M++)
        p += f[M].slice(0, 64);
      const { parameters: m } = ml(p, c.parameterDelimiter, c.recordDelimiter);
      if (So(m[0]?.text ?? "") !== h.type)
        throw new Y(v`The IGES file is malformed: directory entry ${h.de} names entity ${h.type} but its parameters start with ${m[0]?.text ?? ""}.`);
      const b = m.slice(1);
      return l.set(h.de, b), b;
    }
  };
}
function Vp(e) {
  let t = 0, n = ",", o = ";";
  const s = (d) => {
    if (e.startsWith("1H", t) || e.startsWith("1h", t)) {
      const p = e[t + 2];
      return t += 3, p;
    }
    return d;
  };
  if (n = s(","), e[t] !== n)
    throw new Y(v("The IGES file is malformed: its Global section does not start with the parameter delimiter."));
  if (t++, o = s(";"), n === o)
    throw new Y(v("The IGES file is malformed: its parameter and record delimiters are the same character."));
  if (e[t] !== n && e[t] !== o)
    throw new Y(v("The IGES file is malformed: its Global section does not start with the parameter delimiter."));
  const r = e[t] === o ? [] : ml(e.slice(t + 1), n, o, 64).parameters, i = (d) => r[d - 3], a = (d) => i(d)?.text ?? "", c = (d, p) => {
    const m = i(d);
    if (!m || !m.text)
      return p;
    const g = So(m.text);
    return Number.isFinite(g) ? g : p;
  }, u = c(14, 1), f = a(15).trim().toUpperCase();
  let l = u === 3 ? Gp[f.replace(/[^A-Z]/g, "")] : Up[u];
  if (l === void 0)
    throw new Y(u === 3 ? v`The IGES file's units (${f || "?"}) are not known.` : v`The IGES file's units flag ${u} is not defined.`);
  const h = c(13, 1);
  if (!(h > 0))
    throw new Y(v("The IGES file is malformed: its model space scale is not positive."));
  return {
    parameterDelimiter: n,
    recordDelimiter: o,
    senderProductId: a(3),
    fileName: a(4),
    system: a(5),
    preprocessor: a(6),
    modelScale: h,
    unitsFlag: u,
    unitsName: f,
    unitMm: l,
    resolution: Math.abs(c(19, 0)),
    maxCoordinate: Math.abs(c(20, 0)),
    version: c(23, 0)
  };
}
const Ie = (e, t) => [e[0] + t[0], e[1] + t[1], e[2] + t[2]], Se = (e, t) => [e[0] - t[0], e[1] - t[1], e[2] - t[2]], xe = (e, t) => [e[0] * t, e[1] * t, e[2] * t], Te = (e, t) => e[0] * t[0] + e[1] * t[1] + e[2] * t[2], Ue = (e, t) => [e[1] * t[2] - e[2] * t[1], e[2] * t[0] - e[0] * t[2], e[0] * t[1] - e[1] * t[0]], Me = (e) => Math.hypot(e[0], e[1], e[2]), Fe = (e, t) => Math.hypot(e[0] - t[0], e[1] - t[1], e[2] - t[2]), Be = (e) => {
  const t = Me(e);
  return t > 0 ? [e[0] / t, e[1] / t, e[2] / t] : [0, 0, 0];
};
function To(e) {
  const t = Math.abs(e[0]) < 0.9 ? [1, 0, 0] : [0, 1, 0];
  return Be(Ue(e, t));
}
const Rt = 2 * Math.PI, Hs = { m: [1, 0, 0, 0, 1, 0, 0, 0, 1], t: [0, 0, 0] }, Xp = (e) => ({ m: [e, 0, 0, 0, e, 0, 0, 0, e], t: [0, 0, 0] }), Mn = (e, t) => [e.m[0] * t[0] + e.m[1] * t[1] + e.m[2] * t[2], e.m[3] * t[0] + e.m[4] * t[1] + e.m[5] * t[2], e.m[6] * t[0] + e.m[7] * t[1] + e.m[8] * t[2]], Et = (e, t) => Ie(Mn(e, t), e.t);
function Ks(e, t) {
  const n = [];
  for (let o = 0; o < 3; o++)
    for (let s = 0; s < 3; s++)
      n.push(e.m[3 * o] * t.m[s] + e.m[3 * o + 1] * t.m[3 + s] + e.m[3 * o + 2] * t.m[6 + s]);
  return { m: n, t: Et(e, t.t) };
}
function Hp(e) {
  const t = [0, 1, 2].map((s) => [e.m[s], e.m[3 + s], e.m[6 + s]]), n = Me(t[0]);
  return n > 0 && t.every((s) => Math.abs(Me(s) - n) <= 1e-9 * n) && Math.abs(Te(t[0], t[1])) <= 1e-9 * n * n && Math.abs(Te(t[0], t[2])) <= 1e-9 * n * n && Math.abs(Te(t[1], t[2])) <= 1e-9 * n * n ? n : null;
}
function xs(e, t, n, o) {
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
function Ms(e, t, n, o) {
  const s = [1], r = [0], i = [0];
  for (let a = 1; a <= t; a++) {
    r[a] = o - e[n + 1 - a], i[a] = e[n + a] - o;
    let c = 0;
    for (let u = 0; u < a; u++) {
      const f = i[u + 1] + r[a - u], l = f !== 0 ? s[u] / f : 0;
      s[u] = c + i[u + 1] * l, c = r[a - u] * l;
    }
    s[a] = c;
  }
  return s;
}
function Kp(e, t) {
  const n = e.poles.length, o = xs(e.knots, e.degree, n, t), s = Ms(e.knots, e.degree, o, t);
  let r = 0, i = 0, a = 0, c = 0;
  for (let u = 0; u <= e.degree; u++) {
    const f = o - e.degree + u, l = (e.weights ? e.weights[f] : 1) * s[u], h = e.poles[f];
    r += h[0] * l, i += h[1] * l, a += h[2] * l, c += l;
  }
  return [r / c, i / c, a / c];
}
function Wp(e, t, n) {
  const o = e.poles.length, s = e.poles[0].length, r = xs(e.knotsU, e.degreeU, o, t), i = xs(e.knotsV, e.degreeV, s, n), a = Ms(e.knotsU, e.degreeU, r, t), c = Ms(e.knotsV, e.degreeV, i, n);
  let u = 0, f = 0, l = 0, h = 0;
  for (let d = 0; d <= e.degreeU; d++)
    for (let p = 0; p <= e.degreeV; p++) {
      const m = r - e.degreeU + d, g = i - e.degreeV + p, b = (e.weights ? e.weights[m][g] : 1) * a[d] * c[p], M = e.poles[m][g];
      u += M[0] * b, f += M[1] * b, l += M[2] * b, h += b;
    }
  return [u / h, f / h, l / h];
}
function Ws(e, t, n) {
  const o = e.poles.length, s = e.poles[0].length, r = t === "u", i = r ? e.degreeU : e.degreeV, a = r ? e.knotsU : e.knotsV, u = xs(a, i, r ? o : s, n), f = Ms(a, i, u, n), l = r ? s : o, h = [], d = [];
  for (let m = 0; m < l; m++) {
    let g = 0, b = 0, M = 0, x = 0;
    for (let w = 0; w <= i; w++) {
      const y = u - i + w, [A, S] = r ? [y, m] : [m, y], $ = (e.weights ? e.weights[A][S] : 1) * f[w], E = e.poles[A][S];
      g += E[0] * $, b += E[1] * $, M += E[2] * $, x += $;
    }
    h.push([g / x, b / x, M / x]), d.push(x);
  }
  const p = d.some((m) => Math.abs(m - d[0]) > 1e-12 * Math.abs(d[0]));
  return { degree: r ? e.degreeV : e.degreeU, knots: r ? [...e.knotsV] : [...e.knotsU], poles: h, weights: p ? d : null };
}
function gt(e) {
  return e.kind === "line" ? [0, 1] : e.kind === "circle" ? [e.a0, e.a1] : [e.t0, e.t1];
}
function Le(e, t) {
  if (e.kind === "line")
    return Ie(e.p, xe(Se(e.q, e.p), t));
  if (e.kind === "circle") {
    const n = Ue(e.n, e.x);
    return Ie(e.c, Ie(xe(e.x, e.r * Math.cos(t)), xe(n, e.r * Math.sin(t))));
  }
  return Kp(e, t);
}
function bl(e) {
  if (e.kind === "line")
    return 3;
  if (e.kind === "circle")
    return Math.max(5, Math.ceil((e.a1 - e.a0) / Rt * 48) + 1);
  const t = new Set(e.knots.filter((n) => n > e.t0 && n < e.t1)).size + 1;
  return Math.min(400, Math.max(9, t * Math.max(4, 2 * e.degree) + 1));
}
function xo(e, t) {
  if (e.kind === "line")
    return { kind: "line", p: Et(t, e.p), q: Et(t, e.q) };
  if (e.kind === "nurbs")
    return { ...e, poles: e.poles.map((r) => Et(t, r)) };
  const n = Hp(t);
  if (n === null)
    return xo(vs(e), t);
  const o = Be(Mn(t, e.x)), s = Be(Mn(t, Ue(e.n, e.x)));
  return { kind: "circle", c: Et(t, e.c), n: Be(Ue(o, s)), x: o, r: e.r * n, a0: e.a0, a1: e.a1 };
}
function vs(e) {
  const t = e.a1 - e.a0, n = Math.max(1, Math.ceil(t / (Math.PI / 2) - 1e-9)), o = t / n, s = Math.cos(o / 2), r = Ue(e.n, e.x), i = (f, l) => Ie(e.c, Ie(xe(e.x, l * Math.cos(f)), xe(r, l * Math.sin(f)))), a = [], c = [], u = [0, 0, 0];
  for (let f = 0; f < n; f++) {
    const l = e.a0 + f * o;
    f === 0 && (a.push(i(l, e.r)), c.push(1)), a.push(i(l + o / 2, e.r / s)), c.push(s), a.push(i(l + o, e.r)), c.push(1), f > 0 && u.push(f / n, f / n);
  }
  return u.push(1, 1, 1), { kind: "nurbs", degree: 2, knots: u, poles: a, weights: c, t0: 0, t1: 1 };
}
function Ea(e) {
  return e.kind === "nurbs" ? e : e.kind === "circle" ? vs(e) : { kind: "nurbs", degree: 1, knots: [0, 0, 1, 1], poles: [e.p, e.q], weights: null, t0: 0, t1: 1 };
}
const Yp = (e, t, n, o) => {
  const s = Se(e, t), r = Math.cos(o), i = Math.sin(o);
  return Ie(t, Ie(Ie(xe(s, r), xe(Ue(n, s), i)), xe(n, Te(n, s) * (1 - r))));
};
function yt(e, t, n) {
  switch (e.kind) {
    case "plane":
      return Ie(e.o, Ie(xe(e.x, t), xe(Ue(e.n, e.x), n)));
    case "cylinder": {
      const o = Ue(e.z, e.x);
      return Ie(e.o, Ie(Ie(xe(e.x, e.r * Math.cos(t)), xe(o, e.r * Math.sin(t))), xe(e.z, n)));
    }
    case "cone": {
      const o = Ue(e.z, e.x), s = e.r + n * Math.tan(e.semiAngle);
      return Ie(e.o, Ie(Ie(xe(e.x, s * Math.cos(t)), xe(o, s * Math.sin(t))), xe(e.z, n)));
    }
    case "sphere": {
      const o = Ue(e.z, e.x), s = e.r * Math.cos(n);
      return Ie(e.o, Ie(Ie(xe(e.x, s * Math.cos(t)), xe(o, s * Math.sin(t))), xe(e.z, e.r * Math.sin(n))));
    }
    case "torus": {
      const o = Ue(e.z, e.x), s = e.major + e.minor * Math.cos(n);
      return Ie(e.o, Ie(Ie(xe(e.x, s * Math.cos(t)), xe(o, s * Math.sin(t))), xe(e.z, e.minor * Math.sin(n))));
    }
    case "revolution":
      return Yp(Le(e.curve, n), e.p, e.d, t);
    case "extrusion":
      return Ie(Le(e.curve, t), xe(e.d, n));
    case "nurbs":
      return Wp(e, t, n);
  }
}
function Os(e) {
  switch (e.kind) {
    case "revolution": {
      const t = gt(e.curve);
      return { u: [0, Rt], v: t, periodU: Rt, periodV: Sa(e.curve) ? t[1] - t[0] : 0 };
    }
    case "extrusion": {
      const t = gt(e.curve);
      return { u: t, v: [0, 1], periodU: Sa(e.curve) ? t[1] - t[0] : 0, periodV: 0 };
    }
    case "nurbs": {
      const t = [e.knotsU[e.degreeU], e.knotsU[e.poles.length]], n = [e.knotsV[e.degreeV], e.knotsV[e.poles[0].length]], o = Math.max(1e-12, ...e.poles.flat().map((r) => Math.abs(r[0]) + Math.abs(r[1]) + Math.abs(r[2]))), s = (r) => [0, 0.25, 0.5, 0.75, 1].every((i) => {
        const a = r === "u" ? yt(e, t[0], n[0] + i * (n[1] - n[0])) : yt(e, t[0] + i * (t[1] - t[0]), n[0]), c = r === "u" ? yt(e, t[1], n[0] + i * (n[1] - n[0])) : yt(e, t[0] + i * (t[1] - t[0]), n[1]);
        return Fe(a, c) <= 1e-9 * o;
      });
      return { u: t, v: n, periodU: s("u") ? t[1] - t[0] : 0, periodV: s("v") ? n[1] - n[0] : 0 };
    }
    case "torus":
      return { u: [0, Rt], v: [0, Rt], periodU: Rt, periodV: Rt };
    case "sphere":
      return { u: [0, Rt], v: [-Math.PI / 2, Math.PI / 2], periodU: Rt, periodV: 0 };
    case "cylinder":
    case "cone":
      return { u: [0, Rt], v: [-1, 1], periodU: Rt, periodV: 0 };
    case "plane":
      return { u: [-1, 1], v: [-1, 1], periodU: 0, periodV: 0 };
  }
}
function Sa(e) {
  const [t, n] = gt(e), o = Le(e, t), s = Le(e, n);
  return Fe(o, s) <= 1e-9 * Math.max(1, Me(o));
}
function yl(e, t, n) {
  const o = Os(e), s = 1e-6 * Math.max(1e-3, o.u[1] - o.u[0]), r = 1e-6 * Math.max(1e-3, o.v[1] - o.v[0]), i = yt(e, t, n), a = (m) => e.kind === "nurbs" ? Math.min(o.u[1], Math.max(o.u[0], m)) : m, c = (m) => e.kind === "nurbs" ? Math.min(o.v[1], Math.max(o.v[0], m)) : m, u = a(t - s), f = a(t + s), l = c(n - r), h = c(n + r), d = xe(Se(yt(e, f, n), yt(e, u, n)), 1 / (f - u || 1)), p = xe(Se(yt(e, t, h), yt(e, t, l)), 1 / (h - l || 1));
  return { p: i, su: d, sv: p };
}
function Zp(e, t) {
  switch (e.kind) {
    case "plane": {
      const n = Se(t, e.o);
      return [Te(n, e.x), Te(n, Ue(e.n, e.x))];
    }
    case "cylinder":
    case "cone": {
      const n = Se(t, e.o), o = Ue(e.z, e.x);
      return [Math.atan2(Te(n, o), Te(n, e.x)), Te(n, e.z)];
    }
    case "sphere": {
      const n = Se(t, e.o), o = Ue(e.z, e.x);
      return [Math.atan2(Te(n, o), Te(n, e.x)), Math.asin(Math.max(-1, Math.min(1, Te(n, e.z) / e.r)))];
    }
    case "torus": {
      const n = Se(t, e.o), o = Ue(e.z, e.x), s = Te(n, e.x), r = Te(n, o);
      return [Math.atan2(r, s), Math.atan2(Te(n, e.z), Math.hypot(s, r) - e.major)];
    }
    default:
      return null;
  }
}
function qp(e, t, n, o = 0) {
  const s = Zp(e, t);
  if (s)
    return { u: s[0], v: s[1], gap: Fe(yt(e, s[0], s[1]), t) };
  const r = Os(e), i = (u, f) => {
    for (let l = 0; l < 40; l++) {
      const { p: h, su: d, sv: p } = yl(e, u, f), m = Se(h, t), g = Te(d, d), b = Te(d, p), M = Te(p, p), x = -Te(d, m), w = -Te(p, m), y = g * M - b * b;
      if (!(Math.abs(y) > 1e-300))
        break;
      let A = (x * M - b * w) / y, S = (g * w - b * x) / y;
      const $ = (r.u[1] - r.u[0]) / 2, E = (r.v[1] - r.v[0]) / 2;
      if (Math.abs(A) > $ && (A = Math.sign(A) * $), Math.abs(S) > E && (S = Math.sign(S) * E), u += A, f += S, e.kind === "nurbs") {
        if (r.periodU) {
          for (; u < r.u[0]; )
            u += r.periodU;
          for (; u > r.u[1]; )
            u -= r.periodU;
        } else
          u = Math.min(r.u[1], Math.max(r.u[0], u));
        if (r.periodV) {
          for (; f < r.v[0]; )
            f += r.periodV;
          for (; f > r.v[1]; )
            f -= r.periodV;
        } else
          f = Math.min(r.v[1], Math.max(r.v[0], f));
      }
      if (Math.abs(A) < 1e-12 * (r.u[1] - r.u[0] + 1) && Math.abs(S) < 1e-12 * (r.v[1] - r.v[0] + 1))
        break;
    }
    return { u, v: f, gap: Fe(yt(e, u, f), t) };
  };
  let a;
  if (n) {
    let [u, f] = n;
    if (e.kind === "nurbs") {
      if (r.periodU) {
        for (; u < r.u[0]; )
          u += r.periodU;
        for (; u > r.u[1]; )
          u -= r.periodU;
      } else
        u = Math.min(r.u[1], Math.max(r.u[0], u));
      if (r.periodV) {
        for (; f < r.v[0]; )
          f += r.periodV;
        for (; f > r.v[1]; )
          f -= r.periodV;
      } else
        f = Math.min(r.v[1], Math.max(r.v[0], f));
    }
    a = i(u, f);
  }
  const c = Math.max(1, Me(t));
  if (!a || a.gap > Math.max(o, 1e-7 * c)) {
    let f = [r.u[0], r.v[0]], l = 1 / 0;
    for (let d = 0; d <= 16; d++)
      for (let p = 0; p <= 16; p++) {
        const m = r.u[0] + (r.u[1] - r.u[0]) * d / 16, g = r.v[0] + (r.v[1] - r.v[0]) * p / 16, b = Fe(yt(e, m, g), t);
        b < l && (l = b, f = [m, g]);
      }
    const h = i(f[0], f[1]);
    (!a || h.gap < a.gap) && (a = h);
  }
  return a;
}
function Jp(e, t, n = 0) {
  const o = Os(e), s = Math.max(1e-9, ...t.map((b) => Fe(b, t[0]))), r = [], i = [];
  let a, c = !1, u = !1, f = 0;
  for (const b of t) {
    const M = qp(e, b, a, n);
    f = Math.max(f, M.gap);
    const { su: x, sv: w } = yl(e, M.u, M.v);
    if (Me(Ue(x, w)) <= 1e-10 * Math.max(Me(x) * Me(w), 1e-300) || Me(x) < 1e-9 * s && o.periodU > 0 || Me(w) < 1e-9 * s && o.periodV > 0) {
      c = !0;
      continue;
    }
    let A = M.u, S = M.v;
    a && (o.periodU && (A += Math.round((a[0] - A) / o.periodU) * o.periodU), o.periodV && (S += Math.round((a[1] - S) / o.periodV) * o.periodV)), c && (r.length ? i.push(r.length) : u = !0), c = !1, r.push([A, S]), a = [A, S];
  }
  if (c && (u = !0), r.length < 3)
    return { kind: "closed", area: 0, gap: f };
  const l = r[r.length - 1][0] - r[0][0], h = r[r.length - 1][1] - r[0][1], d = o.periodU ? Math.round(l / o.periodU) : 0, p = o.periodV ? Math.round(h / o.periodV) : 0, m = i.length + (u ? 1 : 0);
  if ((d || p) && m === 1) {
    if (i.length)
      for (let b = i[0]; b < r.length; b++)
        r[b][0] -= d * o.periodU, r[b][1] -= p * o.periodV;
  } else {
    if (d && !p)
      return { kind: "wrap", along: "u", advance: Math.sign(d), across: r.reduce((b, M) => b + M[1], 0) / r.length, gap: f };
    if (p && !d)
      return { kind: "wrap", along: "v", advance: Math.sign(p), across: r.reduce((b, M) => b + M[0], 0) / r.length, gap: f };
  }
  let g = 0;
  for (let b = 0; b < r.length; b++) {
    const M = r[b], x = r[(b + 1) % r.length];
    g += M[0] * x[1] - x[0] * M[1];
  }
  return { kind: "closed", area: g / 2, gap: f };
}
function tt(e) {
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
const Ys = (e) => `'${e.replace(/[^\x20-\x7e]/g, "_").replace(/\\/g, "\\\\").replace(/'/g, "''")}'`, Zs = (e) => e ? ".T." : ".F.";
function qs(e) {
  const t = [], n = [];
  for (const o of e)
    t.length && o === t[t.length - 1] ? n[n.length - 1]++ : (t.push(o), n.push(1));
  return { values: t, mults: n };
}
function Qp(e, t) {
  const n = [];
  let o = 1;
  const s = (I) => {
    const k = o++;
    return n.push(`#${k}=${I};`), k;
  }, r = (I) => `#${I}`, i = (I) => s(`CARTESIAN_POINT('',(${I.map(tt).join(",")}))`), a = (I) => {
    const k = Be(I);
    return s(`DIRECTION('',(${k.map(tt).join(",")}))`);
  }, c = (I, k, _) => s(`AXIS2_PLACEMENT_3D('',${r(i(I))},${r(a(k))},${r(a(_))})`), u = s("APPLICATION_CONTEXT('core data for automotive mechanical design processes')");
  s(`APPLICATION_PROTOCOL_DEFINITION('international standard','automotive_design',2000,${r(u)})`);
  const f = s(`PRODUCT_CONTEXT('',${r(u)},'mechanical')`), l = s(`PRODUCT('iges','iges','',(${r(f)}))`);
  s(`PRODUCT_RELATED_PRODUCT_CATEGORY('part',$,(${r(l)}))`);
  const h = s(`PRODUCT_DEFINITION_FORMATION('','',${r(l)})`), d = s(`PRODUCT_DEFINITION_CONTEXT('part definition',${r(u)},'design')`), p = s(`PRODUCT_DEFINITION('design','',${r(h)},${r(d)})`), m = s(`PRODUCT_DEFINITION_SHAPE('','',${r(p)})`), g = s("(LENGTH_UNIT() NAMED_UNIT(*) SI_UNIT(.MILLI.,.METRE.))"), b = s("(NAMED_UNIT(*) PLANE_ANGLE_UNIT() SI_UNIT($,.RADIAN.))"), M = s("(NAMED_UNIT(*) SI_UNIT($,.STERADIAN.) SOLID_ANGLE_UNIT())"), x = s(`UNCERTAINTY_MEASURE_WITH_UNIT(LENGTH_MEASURE(1.E-7),${r(g)},'distance_accuracy_value','confusion accuracy')`), w = s(`(GEOMETRIC_REPRESENTATION_CONTEXT(3) GLOBAL_UNCERTAINTY_ASSIGNED_CONTEXT((${r(x)})) GLOBAL_UNIT_ASSIGNED_CONTEXT((${r(g)},${r(b)},${r(M)})) REPRESENTATION_CONTEXT('Context #1','3D Context with UNIT and UNCERTAINTY'))`), y = c([0, 0, 0], [0, 0, 1], [1, 0, 0]), A = (I) => {
    if (I.kind === "line") {
      const F = [I.q[0] - I.p[0], I.q[1] - I.p[1], I.q[2] - I.p[2]], D = Me(F);
      return s(`LINE('',${r(i(I.p))},${r(s(`VECTOR('',${r(a(F))},${tt(D)})`))})`);
    }
    if (I.kind === "circle")
      return s(`CIRCLE('',${r(c(I.c, I.n, I.x))},${tt(I.r)})`);
    const k = I.poles.map((F) => r(i(F))).join(","), { values: _, mults: P } = qs(I.knots);
    return I.weights ? s(`(BOUNDED_CURVE() B_SPLINE_CURVE(${I.degree},(${k}),.UNSPECIFIED.,.F.,.F.) B_SPLINE_CURVE_WITH_KNOTS((${P.join(",")}),(${_.map(tt).join(",")}),.UNSPECIFIED.) CURVE() GEOMETRIC_REPRESENTATION_ITEM() RATIONAL_B_SPLINE_CURVE((${I.weights.map(tt).join(",")})) REPRESENTATION_ITEM(''))`) : s(`B_SPLINE_CURVE_WITH_KNOTS('',${I.degree},(${k}),.UNSPECIFIED.,.F.,.F.,(${P.join(",")}),(${_.map(tt).join(",")}),.UNSPECIFIED.)`);
  }, S = (I) => {
    switch (I.kind) {
      case "plane":
        return s(`PLANE('',${r(c(I.o, I.n, I.x))})`);
      case "cylinder":
        return s(`CYLINDRICAL_SURFACE('',${r(c(I.o, I.z, I.x))},${tt(I.r)})`);
      case "cone":
        return s(`CONICAL_SURFACE('',${r(c(I.o, I.z, I.x))},${tt(I.r)},${tt(I.semiAngle)})`);
      case "sphere":
        return s(`SPHERICAL_SURFACE('',${r(c(I.o, I.z, I.x))},${tt(I.r)})`);
      case "torus":
        return s(`TOROIDAL_SURFACE('',${r(c(I.o, I.z, I.x))},${tt(I.major)},${tt(I.minor)})`);
      case "revolution":
        return s(`SURFACE_OF_REVOLUTION('',${r(A(I.curve))},${r(s(`AXIS1_PLACEMENT('',${r(i(I.p))},${r(a(I.d))})`))})`);
      case "extrusion":
        return s(`SURFACE_OF_LINEAR_EXTRUSION('',${r(A(I.curve))},${r(s(`VECTOR('',${r(a(I.d))},${tt(Me(I.d))})`))})`);
      case "nurbs": {
        const k = `(${I.poles.map((D) => `(${D.map((B) => r(i(B))).join(",")})`).join(",")})`, _ = qs(I.knotsU), P = qs(I.knotsV), F = `(${_.mults.join(",")}),(${P.mults.join(",")}),(${_.values.map(tt).join(",")}),(${P.values.map(tt).join(",")})`;
        return I.weights ? s(`(BOUNDED_SURFACE() B_SPLINE_SURFACE(${I.degreeU},${I.degreeV},${k},.UNSPECIFIED.,.F.,.F.,.F.) B_SPLINE_SURFACE_WITH_KNOTS(${F},.UNSPECIFIED.) GEOMETRIC_REPRESENTATION_ITEM() RATIONAL_B_SPLINE_SURFACE((${I.weights.map((D) => `(${D.map(tt).join(",")})`).join(",")})) REPRESENTATION_ITEM('') SURFACE())`) : s(`B_SPLINE_SURFACE_WITH_KNOTS('',${I.degreeU},${I.degreeV},${k},.UNSPECIFIED.,.F.,.F.,.F.,${F},.UNSPECIFIED.)`);
      }
    }
  }, $ = /* @__PURE__ */ new Map(), E = /* @__PURE__ */ new Map(), T = (I) => {
    let k = $.get(I);
    return k === void 0 && (k = s(`VERTEX_POINT('',${r(i(e.vertices[I].point))})`), $.set(I, k)), k;
  }, N = (I) => {
    let k = E.get(I);
    if (k === void 0) {
      const _ = e.edges[I];
      k = s(`EDGE_CURVE('',${r(T(_.start))},${r(T(_.end))},${r(A(_.curve))},.T.)`), E.set(I, k);
    }
    return k;
  }, C = (I) => {
    const k = I.faces.map((_) => {
      const P = S(_.surface), F = _.bounds.map((D) => {
        const B = D.edges.map((V) => s(`ORIENTED_EDGE('',*,*,${r(N(V.edge))},${Zs(V.sense)})`)), H = s(`EDGE_LOOP('',(${B.map(r).join(",")}))`);
        return s(`${D.outer ? "FACE_OUTER_BOUND" : "FACE_BOUND"}('',${r(H)},${Zs(D.orientation)})`);
      });
      return s(`ADVANCED_FACE('',(${F.map(r).join(",")}),${r(P)},${Zs(_.sameSense)})`);
    });
    return s(`CLOSED_SHELL('',(${k.map(r).join(",")}))`);
  }, R = e.bodies.map((I) => {
    const k = C(I.shell);
    if (!I.voids.length)
      return s(`MANIFOLD_SOLID_BREP(${Ys(I.name)},${r(k)})`);
    const _ = I.voids.map((P) => s(`ORIENTED_CLOSED_SHELL('',*,${r(C(P))},.F.)`));
    return s(`BREP_WITH_VOIDS(${Ys(I.name)},${r(k)},(${_.map(r).join(",")}))`);
  }), O = s(`ADVANCED_BREP_SHAPE_REPRESENTATION('iges',(${[y, ...R].map(r).join(",")}),${r(w)})`);
  return s(`SHAPE_DEFINITION_REPRESENTATION(${r(m)},${r(O)})`), [
    "ISO-10303-21;",
    "HEADER;",
    "FILE_DESCRIPTION(('CrispCAD IGES import'),'2;1');",
    `FILE_NAME(${Ys(t)},'',(''),(''),'CrispCAD IGES reader','','');`,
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
const os = 64, ss = 2e4, Nr = 1e3, In = 25e4, Js = 16, Ta = 64 * 1024 * 1024, wl = {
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
}, em = {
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
}, xl = (e) => ($u() === "de" ? em[e] : wl[e]) ?? v("unknown entity"), re = (e) => v`entity ${e.type} (${xl(e.type)}) at directory entry ${e.de}`, tm = /* @__PURE__ */ new Set([100, 102, 104, 106, 110, 112, 116, 123, 126, 130, 142]), nm = /* @__PURE__ */ new Set([108, 118, 120, 122, 128, 143, 144, 190, 192, 194, 196, 198]), om = { 1: "#000000", 2: "#ff0000", 3: "#00ff00", 4: "#0000ff", 5: "#ffff00", 6: "#ff00ff", 7: "#00ffff", 8: "#ffffff" }, mt = (e, t) => {
  const [n, o] = gt(e.curve);
  return Le(e.curve, e.reversed ? o + (n - o) * t : n + (o - n) * t);
}, Pr = (e) => ({ curve: e.curve, reversed: !e.reversed });
function Ml(e, t) {
  const n = gl(e);
  return new sm(n, t).run();
}
class sm {
  constructor(t, n) {
    ke(this, "file");
    ke(this, "fileName");
    ke(this, "unit");
    ke(this, "used", /* @__PURE__ */ new Set());
    ke(this, "matrices", /* @__PURE__ */ new Map());
    ke(this, "instances", 0);
    ke(this, "notes", []);
    this.file = t, this.fileName = n, this.unit = Xp(t.global.unitMm / t.global.modelScale);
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
      throw new Y(v`The IGES file is malformed: ${re(t)} is missing parameter ${o + 1}.`);
    }
    const i = So(r.text);
    if (!Number.isFinite(i) || r.string)
      throw new Y(v`The IGES file is malformed: parameter ${o + 1} of ${re(t)} is not a number.`);
    return i;
  }
  int(t, n, o, s) {
    const r = this.num(t, n, o, s);
    if (!Number.isInteger(r))
      throw new Y(v`The IGES file is malformed: parameter ${o + 1} of ${re(t)} is not an integer.`);
    return r;
  }
  count(t, n, o, s) {
    const r = this.int(t, n, o);
    if (r < 0 || r > s)
      throw new Y(v`The IGES file is malformed: parameter ${o + 1} of ${re(t)} is out of range.`);
    return r;
  }
  ref(t, n, o) {
    const s = Math.abs(this.int(t, n, o)), r = this.file.entity(s);
    if (!r)
      throw new Y(v`The IGES file is malformed: ${re(t)} points to directory entry ${s}, which does not exist.`);
    return r;
  }
  point(t, n, o) {
    return [this.num(t, n, o), this.num(t, n, o + 1), this.num(t, n, o + 2)];
  }
  unsupported(t, n) {
    throw new Y(v`${re(t)}: ${n}`, "unsupported");
  }
  // ------------------------------------------------------------ placement
  /** The entity's own transformation (its 124 chain), definition space → parent space. */
  matrix(t, n = 0) {
    if (!t.transform)
      return Hs;
    const o = this.matrices.get(t.de);
    if (o)
      return o;
    if (n > Js)
      throw new Y(v`The IGES file is malformed: the transformation matrices of ${re(t)} are nested too deep or form a cycle.`);
    const s = this.file.entity(t.transform);
    if (!s || s.type !== 124)
      throw new Y(v`The IGES file is malformed: ${re(t)} names directory entry ${t.transform} as its transformation, which is not a transformation matrix (124).`);
    this.used.add(s.de);
    const r = this.params(s), i = Array.from({ length: 12 }, (u, f) => this.num(s, r, f)), a = { m: [i[0], i[1], i[2], i[4], i[5], i[6], i[8], i[9], i[10]], t: [i[3], i[7], i[11]] };
    if (!a.m.every(Number.isFinite) || Math.abs(a.m[0] * (a.m[4] * a.m[8] - a.m[5] * a.m[7]) - a.m[1] * (a.m[3] * a.m[8] - a.m[5] * a.m[6]) + a.m[2] * (a.m[3] * a.m[7] - a.m[4] * a.m[6])) < 1e-12)
      throw new Y(v`${re(s)} is singular, so the geometry it places cannot be read.`, "unsupported");
    const c = Ks(this.matrix(s, n + 1), a);
    return this.matrices.set(t.de, c), c;
  }
  place(t, n) {
    return this.used.add(n.de), Ks(t, this.matrix(n));
  }
  // ------------------------------------------------------------ curves
  /** The curve entity as segments in parent space, in the order and direction it runs. */
  curve(t, n, o = 0) {
    if (o > Js)
      throw new Y(v`The IGES file is malformed: composite curves are nested too deep or form a cycle at ${re(t)}.`);
    const s = this.place(n, t), r = this.params(t);
    switch (t.type) {
      case 110:
        return t.form !== 0 && this.unsupported(t, v("an unbounded line cannot bound a face.")), [{ curve: { kind: "line", p: Et(s, this.point(t, r, 0)), q: Et(s, this.point(t, r, 3)) }, reversed: !1 }];
      case 100: {
        const i = this.num(t, r, 0), a = [this.num(t, r, 1), this.num(t, r, 2), i], c = [this.num(t, r, 3), this.num(t, r, 4), i], u = [this.num(t, r, 5), this.num(t, r, 6), i], f = Fe(a, c);
        if (!(f > 0))
          throw new Y(v`The IGES file is malformed: ${re(t)} has zero radius.`);
        const l = Be(Se(c, a)), h = Ue([0, 0, 1], l), d = Se(u, a);
        let p = Math.atan2(Te(d, h), Te(d, l));
        return p <= 1e-12 && (p += 2 * Math.PI), [{ curve: xo({ kind: "circle", c: a, n: [0, 0, 1], x: l, r: f, a0: 0, a1: p }, s), reversed: !1 }];
      }
      case 126:
        return [{ curve: xo(this.bsplineCurve(t, r), s), reversed: !1 }];
      case 102: {
        const i = this.count(t, r, 0, 1e5), a = [];
        for (let c = 0; c < i; c++)
          a.push(...this.curve(this.ref(t, r, 1 + c), s, o + 1));
        return a;
      }
      case 106: {
        const i = this.int(t, r, 0), a = this.count(t, r, 1, 1e6);
        [11, 12, 13, 63].includes(t.form) || this.unsupported(t, v("copious data that is a set of points, not a polyline, cannot bound a face."));
        const c = [];
        if (i === 1) {
          const f = this.num(t, r, 2);
          for (let l = 0; l < a; l++)
            c.push([this.num(t, r, 3 + 2 * l), this.num(t, r, 4 + 2 * l), f]);
        } else if (i === 2)
          for (let f = 0; f < a; f++)
            c.push(this.point(t, r, 2 + 3 * f));
        else if (i === 3)
          for (let f = 0; f < a; f++)
            c.push(this.point(t, r, 2 + 6 * f));
        else
          throw new Y(v`The IGES file is malformed: ${re(t)} has an unknown interpretation flag.`);
        t.form === 63 && c.length > 1 && Fe(c[0], c[c.length - 1]) > 0 && c.push(c[0]);
        const u = [];
        for (let f = 0; f + 1 < c.length; f++)
          Fe(c[f], c[f + 1]) > 0 && u.push({ curve: { kind: "line", p: Et(s, c[f]), q: Et(s, c[f + 1]) }, reversed: !1 });
        return u;
      }
      case 142:
        return this.int(t, r, 3, 0) || this.unsupported(t, v("the curve on a surface has no model-space curve.")), this.curve(this.ref(t, r, 3), s, o + 1);
      default:
        return this.unsupported(t, v("this curve type is not supported."));
    }
  }
  bsplineCurve(t, n) {
    const o = this.int(t, n, 0), s = this.int(t, n, 1);
    if (o < 1 || s < 1 || s > 25 || o + 1 > In || s > o)
      throw new Y(o + 1 > In ? v`${re(t)} has more than ${In} control points.` : v`The IGES file is malformed: ${re(t)} has an invalid degree or control point count.`, o + 1 > In ? "unsupported" : "invalid-input");
    const r = this.int(t, n, 4, 0) === 1;
    let i = 6;
    const a = [];
    for (let d = 0; d < o + s + 2; d++)
      a.push(this.num(t, n, i++));
    const c = [];
    for (let d = 0; d <= o; d++)
      c.push(this.num(t, n, i++));
    const u = [];
    for (let d = 0; d <= o; d++)
      u.push(this.point(t, n, i)), i += 3;
    const f = this.num(t, n, i), l = this.num(t, n, i + 1);
    if (this.checkKnots(t, a), c.some((d) => !(d > 0)))
      throw new Y(v`The IGES file is malformed: ${re(t)} has a weight that is not positive.`);
    if (!(l > f) || f < a[s] - 1e-9 * Math.abs(a[s] || 1) || l > a[o + 1] + 1e-9 * Math.abs(a[o + 1] || 1))
      throw new Y(v`The IGES file is malformed: ${re(t)} has a parameter range outside its knots.`);
    const h = !r && c.some((d) => Math.abs(d - c[0]) > 1e-12 * c[0]);
    return { kind: "nurbs", degree: s, knots: a, poles: u, weights: h ? c : null, t0: Math.max(f, a[s]), t1: Math.min(l, a[o + 1]) };
  }
  checkKnots(t, n) {
    for (let o = 1; o < n.length; o++)
      if (!(n[o] >= n[o - 1]))
        throw new Y(v`The IGES file is malformed: the knots of ${re(t)} decrease.`);
  }
  /** The one curve a surface is built from; `refusal` says which one is composite. */
  single(t, n, o) {
    n.length !== 1 && this.unsupported(t, o);
    const s = n[0];
    return s.reversed ? _r(s.curve) : s.curve;
  }
  // ------------------------------------------------------------ surfaces
  /** The surface entity in parent space, and its natural boundary (when it has one). */
  surface(t, n) {
    const o = this.place(n, t), s = this.params(t);
    switch (t.type) {
      case 128: {
        const r = this.int(t, s, 0), i = this.int(t, s, 1), a = this.int(t, s, 2), c = this.int(t, s, 3);
        if (r < 1 || i < 1 || a < 1 || c < 1 || a > 25 || c > 25 || a > r || c > i)
          throw new Y(v`The IGES file is malformed: ${re(t)} has an invalid degree or control point count.`);
        if ((r + 1) * (i + 1) > In)
          throw new Y(v`${re(t)} has more than ${In} control points.`, "unsupported");
        const u = this.int(t, s, 6, 0) === 1;
        let f = 9;
        const l = [], h = [];
        for (let E = 0; E < r + a + 2; E++)
          l.push(this.num(t, s, f++));
        for (let E = 0; E < i + c + 2; E++)
          h.push(this.num(t, s, f++));
        this.checkKnots(t, l), this.checkKnots(t, h);
        const d = Array.from({ length: r + 1 }, () => []), p = Array.from({ length: r + 1 }, () => []);
        for (let E = 0; E <= i; E++)
          for (let T = 0; T <= r; T++)
            d[T][E] = this.num(t, s, f++);
        for (let E = 0; E <= i; E++)
          for (let T = 0; T <= r; T++)
            p[T][E] = Et(o, this.point(t, s, f)), f += 3;
        if (d.flat().some((E) => !(E > 0)))
          throw new Y(v`The IGES file is malformed: ${re(t)} has a weight that is not positive.`);
        const m = this.num(t, s, f, l[a]), g = this.num(t, s, f + 1, l[r + 1]), b = this.num(t, s, f + 2, h[c]), M = this.num(t, s, f + 3, h[i + 1]), x = !u && d.flat().some((E) => Math.abs(E - d[0][0]) > 1e-12 * d[0][0]), w = { kind: "nurbs", degreeU: a, degreeV: c, knotsU: l, knotsV: h, poles: p, weights: x ? d : null }, y = Math.max(m, l[a]), A = Math.min(g, l[r + 1]), S = Math.max(b, h[c]), $ = Math.min(M, h[i + 1]);
        if (!(A > y && $ > S))
          throw new Y(v`The IGES file is malformed: ${re(t)} has an empty parameter range.`);
        return { surface: w, boundary: () => {
          const E = (T, N, C, R) => ({ curve: { kind: "nurbs", ...Ws(w, T, N), t0: Math.min(C, R), t1: Math.max(C, R) }, reversed: C > R });
          return [E("v", S, y, A), E("u", A, S, $), E("v", $, A, y), E("u", y, $, S)];
        } };
      }
      case 108: {
        const r = [this.num(t, s, 0), this.num(t, s, 1), this.num(t, s, 2)], i = this.num(t, s, 3), a = Me(r);
        if (!(a > 0))
          throw new Y(v`The IGES file is malformed: ${re(t)} has no normal.`);
        const c = Be(r), u = xe(c, i / a), f = To(c), l = Ue(c, f), h = vl(Et(o, u), Mn(o, f), Mn(o, l)), d = t.form === 1 ? () => (this.int(t, s, 4, 0) || this.unsupported(t, v("the bounded plane has no boundary curve.")), this.curve(this.ref(t, s, 4), o)) : null;
        return { surface: h, boundary: d };
      }
      case 190:
      case 192:
      case 194:
      case 196:
      case 198:
        return { surface: this.analytic(t, s, o), boundary: null };
      case 118:
        return this.ruled(t, s, o);
      case 120:
        return this.revolution(t, s, o);
      case 122: {
        const r = this.single(t, this.curve(this.ref(t, s, 0), o), v("its directrix is a composite curve; only a single line, arc or B-spline curve is supported there.")), [i] = gt(r), a = Le(r, i), c = Et(o, this.point(t, s, 1)), u = Se(c, a);
        if (!(Me(u) > 0))
          throw new Y(v`The IGES file is malformed: ${re(t)} has a zero-length generatrix.`);
        return { surface: fm(r, u), boundary: () => {
          const f = xo(r, { m: Hs.m, t: u }), [l, h] = gt(r), d = Le(r, l), p = Le(r, h);
          return [{ curve: r, reversed: !1 }, { curve: { kind: "line", p, q: Ie(p, u) }, reversed: !1 }, { curve: f, reversed: !0 }, { curve: { kind: "line", p: d, q: Ie(d, u) }, reversed: !0 }];
        } };
      }
      default:
        return this.unsupported(t, v("this surface type is not supported."));
    }
  }
  /** 190–198: the analytic surfaces a B-rep face may lie on (unbounded). */
  analytic(t, n, o) {
    const s = (c) => {
      const u = this.ref(t, n, c);
      if (u.type !== 116)
        throw new Y(v`The IGES file is malformed: ${re(t)} needs a point (116) as parameter ${c + 1}.`);
      return Et(this.place(o, u), this.point(u, this.params(u), 0));
    }, r = (c) => {
      const u = this.ref(t, n, c);
      if (u.type !== 123)
        throw new Y(v`The IGES file is malformed: ${re(t)} needs a direction (123) as parameter ${c + 1}.`);
      const f = Be(Mn(this.place(o, u), this.point(u, this.params(u), 0)));
      if (!(Me(f) > 0))
        throw new Y(v`The IGES file is malformed: ${re(t)} has a zero direction.`);
      return f;
    }, i = (c, u) => {
      if (!(t.form === 1 && this.int(t, n, u, 0) !== 0))
        return To(c);
      const l = r(u);
      return Be(Se(l, xe(c, Te(l, c))));
    }, a = lm(o);
    switch (t.type) {
      case 190: {
        const c = s(0), u = r(1), f = i(u, 2);
        return { kind: "plane", o: c, n: u, x: f };
      }
      case 192: {
        const c = s(0), u = r(1), f = this.num(t, n, 2) * a;
        return { kind: "cylinder", o: c, z: u, x: i(u, 3), r: f };
      }
      case 194: {
        const c = s(0), u = r(1), f = this.num(t, n, 2) * a, l = this.num(t, n, 3) * Math.PI / 180;
        if (!(l > 0 && l < Math.PI / 2))
          throw new Y(v`The IGES file is malformed: ${re(t)} has a semi-angle outside 0°–90°.`);
        return { kind: "cone", o: c, z: u, x: i(u, 4), r: f, semiAngle: l };
      }
      case 196: {
        const c = s(0), u = this.num(t, n, 1) * a, f = t.form === 1 ? r(2) : Be(Mn(o, [0, 0, 1]));
        return { kind: "sphere", o: c, z: f, x: t.form === 1 ? i(f, 3) : To(f), r: u };
      }
      default: {
        const c = s(0), u = r(1), f = this.num(t, n, 2) * a, l = this.num(t, n, 3) * a;
        return { kind: "torus", o: c, z: u, x: i(u, 4), major: f, minor: l };
      }
    }
  }
  ruled(t, n, o) {
    let s = this.single(t, this.curve(this.ref(t, n, 0), o), v("its first curve is a composite curve; only a single line, arc or B-spline curve is supported there.")), r = this.single(t, this.curve(this.ref(t, n, 1), o), v("its second curve is a composite curve; only a single line, arc or B-spline curve is supported there."));
    this.int(t, n, 2, 0) === 1 && (r = _r(r));
    const i = this.int(t, n, 3, 0);
    let a, c;
    if (s.kind === "line" && r.kind === "line")
      a = Ea(s), c = Ea(r);
    else if (s.kind === "circle" && r.kind === "circle" && Math.abs(s.a1 - s.a0 - (r.a1 - r.a0)) < 1e-9)
      a = vs(s), c = vs(r);
    else if (s.kind === "nurbs" && r.kind === "nurbs")
      a = ka(s), c = ka(r), (a.degree !== c.degree || a.knots.length !== c.knots.length || a.knots.some((l, h) => Math.abs(l - c.knots[h]) > 1e-9)) && this.unsupported(t, v("its two B-spline curves have different degrees or knots; only compatible curves can be ruled exactly.")), i !== 1 && this.notes.push(v`${re(t)}: ruled by equal parameter (the file asks for equal arc length).`);
    else
      return this.unsupported(t, v("it rules curves of different kinds (or arcs of different sweep); only two lines, two arcs of equal sweep or two compatible B-spline curves can be ruled exactly."));
    const u = a.weights || c.weights ? a.poles.map((l, h) => [a.weights?.[h] ?? 1, c.weights?.[h] ?? 1]) : null;
    return { surface: { kind: "nurbs", degreeU: a.degree, degreeV: 1, knotsU: [...a.knots], knotsV: [0, 0, 1, 1], poles: a.poles.map((l, h) => [l, c.poles[h]]), weights: u }, boundary: () => {
      const [, l] = gt(s), [h] = gt(s), [d, p] = gt(r), m = [{ curve: s, reversed: !1 }], g = { curve: { kind: "line", p: Le(s, l), q: Le(r, p) }, reversed: !1 }, b = { curve: { kind: "line", p: Le(s, h), q: Le(r, d) }, reversed: !0 };
      return m.push(g, { curve: r, reversed: !0 }, b), m;
    } };
  }
  revolution(t, n, o) {
    const s = this.ref(t, n, 0);
    if (s.type !== 110)
      throw new Y(v`The IGES file is malformed: the axis of ${re(t)} is not a line (110).`);
    const r = this.single(t, this.curve(s, o), v("its axis is a composite curve; only a single line is supported there."));
    if (r.kind !== "line")
      throw new Y(v`The IGES file is malformed: the axis of ${re(t)} is not a line (110).`);
    const i = this.single(t, this.curve(this.ref(t, n, 1), o), v("its generatrix is a composite curve; only a single line, arc or B-spline curve is supported there.")), a = this.num(t, n, 2, 0), c = this.num(t, n, 3, 2 * Math.PI);
    if (!(c > a) || c - a > 2 * Math.PI + 1e-9)
      throw new Y(v`The IGES file is malformed: ${re(t)} has invalid start and end angles.`);
    const u = r.p, f = Be(Se(r.q, r.p));
    if (!(Me(Se(r.q, r.p)) > 0))
      throw new Y(v`The IGES file is malformed: the axis of ${re(t)} has zero length.`);
    return { surface: um(u, f, i), boundary: () => {
      const [h, d] = gt(i), p = Le(i, h), m = Le(i, d), g = (y) => xo(i, cm(u, f, y)), b = (y) => {
        const A = Ie(u, xe(f, Te(Se(y, u), f))), S = Fe(y, A);
        if (S <= 1e-9 * Math.max(1, Me(y)))
          return null;
        const $ = Be(Se(y, A));
        return { kind: "circle", c: A, n: f, x: $, r: S, a0: a, a1: c };
      }, M = [], x = b(p), w = b(m);
      return x && M.push({ curve: x, reversed: !1 }), M.push({ curve: g(c), reversed: !1 }), w && M.push({ curve: w, reversed: !0 }), M.push({ curve: g(a), reversed: !0 }), M;
    } };
  }
  // ------------------------------------------------------------ faces
  /** A trimmed (144), bounded (143) or untrimmed surface as one face. */
  face(t, n) {
    const o = this.place(n, t), s = this.params(t);
    if (t.type === 144) {
      const a = this.ref(t, s, 0), { surface: c, boundary: u } = this.surface(a, o), f = this.int(t, s, 1, 0), l = this.count(t, s, 2, 1e5), h = [];
      f === 0 ? (u || this.unsupported(t, v("its surface is unbounded and the trimmed surface gives no outer boundary.")), h.push({ segs: u(), outer: !0 })) : h.push({ segs: this.boundaryCurve(this.ref(t, s, 3), o, c), outer: !0 });
      for (let d = 0; d < l; d++)
        h.push({ segs: this.boundaryCurve(this.ref(t, s, 4 + d), o, c), outer: !1 });
      return { surface: c, loops: h, source: t, color: t.color };
    }
    if (t.type === 143) {
      const a = this.ref(t, s, 1), { surface: c } = this.surface(a, o), u = this.count(t, s, 2, 1e5), f = [];
      for (let l = 0; l < u; l++) {
        const h = this.ref(t, s, 3 + l);
        if (h.type !== 141)
          throw new Y(v`The IGES file is malformed: ${re(t)} names a boundary that is not a boundary entity (141).`);
        const d = this.place(o, h), p = this.params(h), m = this.count(h, p, 3, 1e5), g = [];
        let b = 4;
        for (let M = 0; M < m; M++) {
          const x = this.ref(h, p, b), w = this.int(h, p, b + 1, 1), y = this.count(h, p, b + 2, 1e3), A = this.curve(x, d);
          g.push(...w === 2 ? A.reverse().map(Pr) : A);
          for (let S = 0; S < y; S++)
            this.used.add(Math.abs(this.int(h, p, b + 3 + S)));
          b += 3 + y;
        }
        f.push({ segs: g, outer: l === 0 });
      }
      return f.length || this.unsupported(t, v("the bounded surface has no boundary.")), { surface: c, loops: f, source: t, color: t.color };
    }
    const { surface: r, boundary: i } = this.surface(t, n);
    return i || this.unsupported(t, v("an unbounded surface cannot be a face on its own.")), { surface: r, loops: [{ segs: i(), outer: !0 }], source: t, color: t.color };
  }
  /** A 142 curve on a surface (or a plain curve) bounding a trimmed surface. */
  boundaryCurve(t, n, o) {
    if (t.type !== 142)
      return this.curve(t, n);
    const s = this.place(n, t), r = this.params(t);
    return this.int(t, r, 3, 0) ? this.curve(this.ref(t, r, 3), s) : ((!this.int(t, r, 2, 0) || o.kind !== "nurbs") && this.unsupported(t, v("the trimming curve has only a parameter-space form, which is supported for straight iso-parameter lines on B-spline surfaces only.")), this.curve(this.ref(t, r, 2), Hs).map((u) => {
      const [f, l] = gt(u.curve), h = mt(u, 0), d = mt(u, 1);
      (u.curve.kind !== "line" && !(u.curve.kind === "nurbs" && u.curve.degree === 1 && u.curve.poles.length === 2) || f === l) && this.unsupported(t, v("the trimming curve has only a parameter-space form, which is supported for straight iso-parameter lines on B-spline surfaces only."));
      const p = 1e-9 * Math.max(1, Math.abs(h[0]) + Math.abs(h[1]));
      let m;
      return Math.abs(h[0] - d[0]) <= p ? (m = { kind: "nurbs", ...Ws(o, "u", h[0]), t0: Math.min(h[1], d[1]), t1: Math.max(h[1], d[1]) }, { curve: m, reversed: h[1] > d[1] }) : Math.abs(h[1] - d[1]) <= p ? (m = { kind: "nurbs", ...Ws(o, "v", h[1]), t0: Math.min(h[0], d[0]), t1: Math.max(h[0], d[0]) }, { curve: m, reversed: h[0] > d[0] }) : this.unsupported(t, v("the trimming curve has only a parameter-space form, which is supported for straight iso-parameter lines on B-spline surfaces only."));
    }));
  }
  /** The faces of a shell (514), with the file's orientation flags. */
  shellFaces(t, n, o) {
    if (t.type !== 514)
      throw new Y(v`The IGES file is malformed: ${re(t)} is not a shell (514).`);
    const s = this.place(n, t), r = this.params(t), i = this.count(t, r, 0, ss), a = [];
    for (let c = 0; c < i; c++) {
      const u = this.ref(t, r, 1 + 2 * c), f = this.int(t, r, 2 + 2 * c, 1) !== 0;
      if (u.type !== 510)
        throw new Y(v`The IGES file is malformed: ${re(t)} names a face that is not a face (510).`);
      a.push(this.brepFace(u, s, f === o));
    }
    return a;
  }
  brepFace(t, n, o) {
    const s = this.place(n, t), r = this.params(t), i = this.ref(t, r, 0), { surface: a } = this.surface(i, s), c = this.count(t, r, 1, 1e5), u = this.int(t, r, 2, 1) !== 0, f = [];
    for (let l = 0; l < c; l++) {
      const h = this.ref(t, r, 3 + l);
      if (h.type !== 508)
        throw new Y(v`The IGES file is malformed: ${re(t)} names a loop that is not a loop (508).`);
      f.push({ segs: this.brepLoop(h, s), outer: u && l === 0 });
    }
    return { surface: a, loops: f, source: t, color: t.color, ...[128, 108, 190].includes(i.type) ? { outward: o } : {} };
  }
  brepLoop(t, n) {
    const o = this.place(n, t), s = this.params(t), r = this.count(t, s, 0, 1e5), i = [];
    let a = 1;
    for (let c = 0; c < r; c++) {
      const u = this.int(t, s, a), f = this.ref(t, s, a + 1), l = this.int(t, s, a + 2), h = this.int(t, s, a + 3, 1) !== 0, d = this.count(t, s, a + 4, 1e3);
      for (let x = 0; x < d; x++)
        this.used.add(Math.abs(this.int(t, s, a + 6 + 2 * x, 0)));
      if (a += 5 + 2 * d, u === 1) {
        this.used.add(f.de);
        continue;
      }
      if (f.type !== 504)
        throw new Y(v`The IGES file is malformed: ${re(t)} names an edge list that is not an edge list (504).`);
      const p = this.place(o, f), m = this.params(f), g = this.count(f, m, 0, 1e6);
      if (l < 1 || l > g)
        throw new Y(v`The IGES file is malformed: ${re(t)} names edge ${l} of a list of ${g}.`);
      const b = 1 + 5 * (l - 1), M = this.curve(this.ref(f, m, b), p);
      for (const x of [b + 1, b + 3])
        this.used.add(Math.abs(this.int(f, m, x, 0)));
      i.push(...h ? M : M.reverse().map(Pr));
    }
    return i;
  }
  // ------------------------------------------------------------ the file
  run() {
    const t = this.file, n = t.global, o = this.roots(), s = [], r = [], i = /* @__PURE__ */ new Map(), a = (y, A) => {
      const S = `${y.type}|${A}`, $ = i.get(S) ?? { type: y.type, reason: A, des: [] };
      $.des.push(y.de), i.set(S, $);
    }, c = (y, A, S) => {
      if (y.type === 186) {
        const $ = this.place(A, y), E = this.params(y), T = this.int(y, E, 1, 1) !== 0, N = this.count(y, E, 2, 1e3), C = this.shellFaces(this.ref(y, E, 0), $, T), R = [];
        for (let O = 0; O < N; O++)
          R.push(this.shellFaces(this.ref(y, E, 3 + 2 * O), $, this.int(y, E, 4 + 2 * O, 1) !== 0 === T));
        s.push({ faces: C, voids: R, source: y, name: Na(y), color: y.color });
      } else if (y.type === 514) {
        if (y.form !== 1) {
          a(y, v("an open shell, not a solid"));
          return;
        }
        s.push({ faces: this.shellFaces(y, A, !0), voids: [], source: y, name: Na(y), color: y.color });
      } else if (y.type === 408) {
        if (++this.instances > Nr)
          throw new Y(v`The IGES file places more than ${Nr} subfigure instances.`, "unsupported");
        if (S > Js)
          throw new Y(v`The IGES file is malformed: subfigures are nested too deep or form a cycle at ${re(y)}.`);
        const $ = this.params(y), E = this.ref(y, $, 0);
        if (E.type !== 308)
          throw new Y(v`The IGES file is malformed: ${re(y)} does not name a subfigure definition (308).`);
        const T = [this.num(y, $, 1, 0), this.num(y, $, 2, 0), this.num(y, $, 3, 0)], N = this.num(y, $, 4, 1);
        if (!(N > 0))
          throw new Y(v`The IGES file is malformed: ${re(y)} has a scale that is not positive.`);
        const C = Ks(this.place(A, y), { m: [N, 0, 0, 0, N, 0, 0, 0, N], t: T }), R = this.place(C, E), O = this.params(E), I = this.count(E, O, 2, 1e6);
        for (let k = 0; k < I; k++)
          c(this.ref(E, O, 3 + k), R, S + 1);
      } else if (y.type === 308)
        a(y, v("a subfigure definition without an instance"));
      else if (nm.has(y.type)) {
        if (y.type === 108 && y.form !== 1 || y.type >= 190) {
          a(y, v("an unbounded surface"));
          return;
        }
        r.push(this.face(y, A));
      } else tm.has(y.type) ? a(y, v("wireframe geometry (curves and points are not imported)")) : y.type === 124 || y.type === 314 || y.type === 406 || y.type === 402 || y.type === 0 ? a(y, v("not geometry")) : y.type >= 200 ? a(y, v("annotation or structure, not geometry")) : a(y, v("not supported by this reader"));
    };
    for (const y of o) {
      if (y.blank === 1 && y.type !== 408) {
        a(y, v("hidden (blanked)"));
        continue;
      }
      if (y.use === 6 || y.use === 5) {
        a(y, v("construction or parameter-space geometry"));
        continue;
      }
      c(y, this.unit, 0);
    }
    const u = [], f = n.unitsFlag === 3 ? n.unitsName : { 1: "inch", 2: "mm", 4: "foot", 5: "mile", 6: "metre", 7: "km", 8: "mil", 9: "micron", 10: "cm", 11: "microinch" }[n.unitsFlag], l = n.unitMm / n.modelScale;
    u.push(v`IGES file from ${(n.system || n.preprocessor || "an unnamed system").trim()}: ${t.entities.length} entities, units ${f}${l !== 1 ? v` (× ${Ao(l)} to millimetres${n.modelScale !== 1 ? v`, model scale ${Ao(n.modelScale)}` : ""})` : ""}.`);
    const h = this.tolerance([...s.flatMap((y) => [...y.faces, ...y.voids.flat()]), ...r]), d = { vertices: [], edges: [], bodies: [] }, p = [], m = this.fileName.replace(/\.(igs|iges)$/i, "") || "IGES body";
    let g = 0;
    const b = (y, A, S, $) => {
      if (g += A.faces.length + S.reduce((E, T) => E + T.faces.length, 0), g > ss)
        throw new Y(v`The IGES file's solids have more than ${ss} faces.`, "unsupported");
      if (d.bodies.length >= os)
        throw new Y(v`The IGES file holds more than ${os} solids; at most ${os} can be imported at once.`, "unsupported");
      d.bodies.push({ name: y, shell: A, voids: S }), p.push({ name: y, color: $, faces: A.faces.length });
    }, M = [];
    for (const y of s) {
      const A = new Aa(h, d), S = A.shell(y.faces, "solid", re(y.source)), $ = y.voids.map((E) => A.shell(E, "solid", re(y.source)));
      b(y.name, S, $, this.color(y.color)), M.push(v`${y.faces.length} faces from ${re(y.source)}`);
    }
    if (r.length) {
      const y = new Aa(h, d), A = y.groups(r), S = A.filter(($) => !$.closed);
      if (S.length) {
        const $ = S.flatMap((T) => T.faces), E = $.slice(0, 6).map((T) => re(T.source)).join("; ");
        throw new Y(v`${$.length} of the file's ${r.length} surfaces do not close into a solid (${S.reduce((T, N) => T + N.openEdges, 0)} open edges; ${E}${$.length > 6 ? " …" : ""}). The exact kernel imports closed solids only, so nothing was imported.`, "unsupported");
      }
      for (const $ of A) {
        const E = y.shell($.faces, "pool", re($.faces[0].source)), T = new Set($.faces.map((N) => N.color));
        b("", E, [], T.size === 1 ? this.color($.faces[0].color) : null), M.push(v`${$.faces.length} surfaces stitched into a closed shell (${[...new Set($.faces.map((N) => N.source.type))].sort().map((N) => `${N}`).join(", ")})`);
      }
    }
    if (!d.bodies.length) {
      const y = [...i.values()].map((A) => `${A.des.length} × ${A.type}`).join(", ");
      throw new Y(v`The IGES file holds no solid and no surfaces that close into one${y ? v` (it holds ${y})` : ""}, so nothing was imported.`, "unsupported");
    }
    const x = p.map((y, A) => y.name || (p.length > 1 ? `${m} ${A + 1}` : m));
    p.forEach((y, A) => {
      y.name = x[A];
    }), d.bodies = d.bodies.map((y, A) => ({ ...y, name: x[A] })), u.push(v`Closed solids: ${d.bodies.length} (${M.join("; ")}).`);
    for (const y of i.values()) {
      const A = y.des.slice(0, 8).join(", ") + (y.des.length > 8 ? " …" : "");
      u.push(v`Not imported: ${y.des.length} × entity ${y.type} (${xl(y.type)}), ${y.reason}: directory entries ${A}.`);
    }
    u.push(...this.notes);
    const w = Qp(d, this.fileName);
    if (w.length > Ta)
      throw new Y(v`The IGES file's solids are larger than ${Ta / 1048576} MiB as STEP.`, "unsupported");
    return { step: w, bodies: p, report: u };
  }
  /** Independent entities not referenced by another entity's structure. */
  roots() {
    const t = /* @__PURE__ */ new Set(), n = (s, r) => {
      const i = this.params(s);
      for (const a of r) {
        const c = So(i[a]?.text ?? "");
        Number.isInteger(c) && c && t.add(Math.abs(c));
      }
    }, o = (s, r, i = 1) => Array.from({ length: Math.max(0, r) }, (a, c) => s + c * i);
    for (const s of this.file.entities) {
      const r = (i) => {
        const a = So(this.params(s)[i]?.text ?? "");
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
      return om[t] ?? null;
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
          for (const u of [mt(c, 0), mt(c, 0.5)])
            for (let f = 0; f < 3; f++)
              n[f] = Math.min(n[f], u[f]), o[f] = Math.max(o[f], u[f]);
    const s = Number.isFinite(n[0]) ? Fe(n, o) : 1, r = this.file.global.resolution * this.file.global.unitMm / this.file.global.modelScale;
    return Math.min(Math.max(r, 1e-6 * s, 1e-9), 1e-3 * s || 1e-3);
  }
}
class Aa {
  constructor(t, n) {
    ke(this, "tol");
    ke(this, "model");
    ke(this, "grid", /* @__PURE__ */ new Map());
    ke(this, "edgeIndex", /* @__PURE__ */ new Map());
    this.tol = t, this.model = n;
  }
  vertex(t) {
    const n = this.tol * 4, o = (l, h, d) => `${l},${h},${d}`, s = Math.floor(t[0] / n), r = Math.floor(t[1] / n), i = Math.floor(t[2] / n);
    let a = -1, c = 1 / 0;
    for (let l = -1; l <= 1; l++)
      for (let h = -1; h <= 1; h++)
        for (let d = -1; d <= 1; d++)
          for (const p of this.grid.get(o(s + l, r + h, i + d)) ?? []) {
            const m = Fe(this.model.vertices[p].point, t);
            m <= this.tol && m < c && (a = p, c = m);
          }
    if (a >= 0)
      return a;
    const u = this.model.vertices.length;
    this.model.vertices.push({ point: t });
    const f = o(s, r, i);
    return (this.grid.get(f) ?? this.grid.set(f, []).get(f)).push(u), u;
  }
  /** Loops chained head to tail, without degenerate pieces; each piece with its end vertices. */
  chain(t, n) {
    return t.loops.map((o) => {
      let s = o.segs.map((i) => ({ seg: i, from: this.vertex(mt(i, 0)), to: this.vertex(mt(i, 1)) }));
      if (s = s.filter((i) => !(i.from === i.to && Fe(mt(i.seg, 0.5), this.model.vertices[i.from].point) <= this.tol && Fe(mt(i.seg, 0.25), this.model.vertices[i.from].point) <= this.tol)), !s.length)
        throw new Y(v`${n}: a face boundary has no length.`, "unsupported");
      const r = (i) => ({ seg: Pr(i.seg), from: i.to, to: i.from });
      s.length > 1 && s[0].to !== s[1].from && s[0].to !== s[1].to && (s[0].from === s[1].from || s[0].from === s[1].to) && (s[0] = r(s[0]));
      for (let i = 1; i < s.length; i++) {
        if (s[i].from === s[i - 1].to)
          continue;
        if (s[i].to === s[i - 1].to) {
          s[i] = r(s[i]);
          continue;
        }
        const a = Math.min(Fe(this.model.vertices[s[i].from].point, this.model.vertices[s[i - 1].to].point), Fe(this.model.vertices[s[i].to].point, this.model.vertices[s[i - 1].to].point));
        throw new Y(v`${n}: a face boundary is not connected (a gap of ${Ao(a)} mm).`, "unsupported");
      }
      if (s[s.length - 1].to !== s[0].from) {
        const i = Fe(this.model.vertices[s[s.length - 1].to].point, this.model.vertices[s[0].from].point);
        throw new Y(v`${n}: a face boundary does not close (a gap of ${Ao(i)} mm).`, "unsupported");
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
    const n = Math.max(10 * this.tol, 1e-9), o = (s, r) => is(r.seg.curve, mt(s.seg, 0.5)) <= n && is(s.seg.curve, mt(r.seg, 0.5)) <= n;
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
      const u = [...new Set(c.flatMap(({ piece: l }) => [l.from, l.to]))];
      if (c.length * u.length > 2e6)
        return;
      let f = !1;
      for (const { piece: l, loop: h } of c) {
        const d = l.seg.curve, [p, m] = gt(d);
        for (const g of u) {
          if (g === l.from || g === l.to)
            continue;
          const b = this.model.vertices[g].point, M = rs(d, b);
          if (Fe(Le(d, M), b) > this.tol || Fe(Le(d, p), b) <= this.tol || Fe(Le(d, m), b) <= this.tol)
            continue;
          const x = { curve: Ia(d, p, M), reversed: l.seg.reversed }, w = { curve: Ia(d, M, m), reversed: l.seg.reversed }, y = l.seg.reversed ? [{ seg: w, from: l.from, to: g }, { seg: x, from: g, to: l.to }] : [{ seg: x, from: l.from, to: g }, { seg: w, from: g, to: l.to }];
          h.splice(h.indexOf(l), 1, ...y), f = !0;
          break;
        }
      }
      if (!f)
        return;
    }
  }
  /** The model edge a piece runs along (made on first use), and whether it runs the edge's way. */
  edge(t) {
    const n = t.from < t.to ? `${t.from}-${t.to}` : `${t.to}-${t.from}`, o = mt(t.seg, 0.5), s = Math.max(10 * this.tol, 1e-9);
    for (const a of this.edgeIndex.get(n) ?? []) {
      const c = this.model.edges[a];
      if (is(c.curve, o) > s || am(t.seg, Le(c.curve, im(c.curve))) > s)
        continue;
      if (c.start !== c.end)
        return { edge: a, sense: t.from === c.start };
      const u = rs(c.curve, mt(t.seg, 0.25)), f = rs(c.curve, mt(t.seg, 0.75));
      return { edge: a, sense: u < f };
    }
    const r = t.seg.reversed ? _r(t.seg.curve) : t.seg.curve, i = this.model.edges.length;
    return this.model.edges.push({ curve: r, start: t.from, end: t.to }), (this.edgeIndex.get(n) ?? this.edgeIndex.set(n, []).get(n)).push(i), { edge: i, sense: !0 };
  }
  /** Faces grouped by shared edges, each group closed or not. */
  groups(t) {
    const n = t.map((a) => this.chain(a, re(a.source)));
    this.splitTJunctions(n);
    const o = t.map((a, c) => c), s = (a) => o[a] === a ? a : o[a] = s(o[a]), r = /* @__PURE__ */ new Map();
    n.forEach((a, c) => {
      for (const u of a)
        for (const f of u) {
          const { edge: l } = this.edge(f);
          (r.get(l) ?? r.set(l, []).get(l)).push(c);
        }
    });
    for (const a of r.values())
      for (const c of a)
        o[s(c)] = s(a[0]);
    const i = /* @__PURE__ */ new Map();
    t.forEach((a, c) => {
      const u = s(c);
      (i.get(u) ?? i.set(u, { faces: [], closed: !0, openEdges: 0 }).get(u)).faces.push(a);
    });
    for (const [a, c] of r)
      if (c.length !== 2) {
        const u = i.get(s(c[0]));
        u.closed = !1, u.openEdges++;
      }
    return [...i.values()];
  }
  /** One closed shell: faces with their loops oriented on their surfaces and against each other. */
  shell(t, n, o) {
    const s = t.map((p) => this.chain(p, re(p.source)));
    this.splitTJunctions(s);
    const r = /* @__PURE__ */ new Map(), i = s.map((p, m) => p.map((g, b) => ({
      edges: g.map((M, x) => {
        const w = this.edge(M);
        return (r.get(w.edge) ?? r.set(w.edge, []).get(w.edge)).push({ face: m, loop: b, index: x, sense: w.sense }), w;
      }),
      orientation: !0,
      outer: t[m].loops[b].outer
    })));
    let a = 0;
    for (const p of r.values())
      p.length !== 2 && a++;
    if (a)
      throw new Y(v`${o}: the shell is not closed (${a} edges are not shared by exactly two faces), so it is not a solid.`, "unsupported");
    const c = t.map(() => !0);
    t.forEach((p, m) => {
      const g = s[m].map((x) => {
        const w = [];
        for (const A of x) {
          const S = bl(A.seg.curve);
          for (let $ = 0; $ < S - 1; $++)
            w.push(mt(A.seg, $ / (S - 1)));
        }
        const y = Jp(p.surface, w, this.tol);
        if (y.gap > Math.max(100 * this.tol, 1e-6))
          throw new Y(v`${re(p.source)}: its boundary lies up to ${Ao(y.gap)} mm off its surface.`, "unsupported");
        return y;
      }), b = g.filter((x) => x.kind === "wrap"), M = b.length ? b.reduce((x, w) => x + w.across, 0) / b.length : 0;
      g.forEach((x, w) => {
        const y = i[m][w];
        if (x.kind === "closed")
          Math.abs(x.area) > 0 && (y.orientation = x.area > 0 === (y.outer || g.length === 1));
        else if (b.length > 1) {
          const A = x.across < M, S = x.along === "u" ? A ? 1 : -1 : A ? -1 : 1;
          y.orientation = x.advance === S;
        } else if (n === "solid")
          p.outward === !1 && (c[m] = !1);
        else {
          const A = Os(p.surface), S = rm(p.surface, x.along, A), $ = x.along === "u" ? S : -S;
          y.orientation = x.advance === $;
        }
      });
    });
    const u = t.map(() => 0), f = t.map(() => !1), l = t.map(() => []), h = (p) => p.sense === i[p.face][p.loop].orientation;
    for (const [, p] of r) {
      const [m, g] = p;
      if (m.face === g.face)
        continue;
      const b = h(m) === h(g);
      l[m.face].push({ face: g.face, same: b }), l[g.face].push({ face: m.face, same: b });
    }
    for (let p = 0; p < t.length; p++) {
      if (f[p])
        continue;
      f[p] = !0;
      const m = [p];
      for (; m.length; ) {
        const g = m.pop();
        for (const { face: b, same: M } of l[g]) {
          const x = u[g] ^ (M ? 1 : 0);
          if (!f[b])
            f[b] = !0, u[b] = x, m.push(b);
          else if (u[b] !== x)
            throw new Y(v`${o}: its faces cannot be oriented consistently (the shell is not orientable or its faces are joined wrongly).`, "unsupported");
        }
      }
    }
    if (n === "solid") {
      let p = 0, m = 0;
      if (t.forEach((g, b) => {
        g.outward !== void 0 && (c[b] !== !!u[b] === g.outward ? p++ : m++);
      }), m > p)
        for (let g = 0; g < u.length; g++)
          u[g] ^= 1;
    }
    return { faces: t.map((p, m) => ({
      surface: p.surface,
      sameSense: c[m] !== !!u[m],
      bounds: i[m].map((g) => ({ edges: g.edges, orientation: g.orientation !== !!u[m], outer: g.outer }))
    })) };
  }
}
function rm(e, t, n) {
  const o = t === "u" ? n.v : n.u, s = (r) => {
    const i = [0, 0.25, 0.5, 0.75].map((a) => t === "u" ? yt(e, n.u[0] + a * (n.u[1] - n.u[0]), r) : yt(e, r, n.v[0] + a * (n.v[1] - n.v[0])));
    return Math.max(...i.map((a) => Fe(a, i[0])));
  };
  return s(o[1]) < s(o[0]) ? 1 : -1;
}
function Ia(e, t, n) {
  return e.kind === "line" ? { kind: "line", p: Le(e, t), q: Le(e, n) } : e.kind === "circle" ? { ...e, a0: t, a1: n } : { ...e, t0: t, t1: n };
}
function im(e) {
  const [t, n] = gt(e);
  return (t + n) / 2;
}
function rs(e, t) {
  const [n, o] = gt(e), s = Math.max(32, 2 * bl(e));
  let r = n, i = 1 / 0;
  for (let u = 0; u <= s; u++) {
    const f = n + (o - n) * u / s, l = Fe(Le(e, f), t);
    l < i && (i = l, r = f);
  }
  let a = Math.max(n, r - (o - n) / s), c = Math.min(o, r + (o - n) / s);
  for (let u = 0; u < 60; u++) {
    const f = a + (c - a) * 0.382, l = a + (c - a) * 0.618;
    Fe(Le(e, f), t) < Fe(Le(e, l), t) ? c = l : a = f;
  }
  return (a + c) / 2;
}
const is = (e, t) => Fe(Le(e, rs(e, t)), t), am = (e, t) => is(e.curve, t);
function _r(e) {
  if (e.kind === "line")
    return { kind: "line", p: e.q, q: e.p };
  if (e.kind === "circle") {
    const r = xe(e.n, -1), i = Ue(e.n, e.x), a = Ie(xe(e.x, Math.cos(e.a1)), xe(i, Math.sin(e.a1)));
    return { kind: "circle", c: e.c, n: r, x: Be(a), r: e.r, a0: 0, a1: e.a1 - e.a0 };
  }
  const [t, n] = [e.t0, e.t1], o = e.knots.length, s = e.knots.map((r, i) => -e.knots[o - 1 - i]);
  return { kind: "nurbs", degree: e.degree, knots: s, poles: [...e.poles].reverse(), weights: e.weights ? [...e.weights].reverse() : null, t0: -n, t1: -t };
}
function ka(e) {
  const t = e.knots[e.degree], n = e.knots[e.poles.length];
  return Math.abs(e.t0 - t) > 1e-9 * (Math.abs(t) + 1) || Math.abs(e.t1 - n) > 1e-9 * (Math.abs(n) + 1) ? e : { ...e, knots: e.knots.map((o) => (o - t) / (n - t)), t0: 0, t1: 1 };
}
function cm(e, t, n) {
  const o = Math.cos(n), s = Math.sin(n), [r, i, a] = t, c = 1 - o, u = [o + r * r * c, r * i * c - a * s, r * a * c + i * s, i * r * c + a * s, o + i * i * c, i * a * c - r * s, a * r * c - i * s, a * i * c + r * s, o + a * a * c];
  return { m: u, t: Se(e, Mn({ m: u }, e)) };
}
const lm = (e) => Math.cbrt(Math.abs(e.m[0] * (e.m[4] * e.m[8] - e.m[5] * e.m[7]) - e.m[1] * (e.m[3] * e.m[8] - e.m[5] * e.m[6]) + e.m[2] * (e.m[3] * e.m[7] - e.m[4] * e.m[6])));
function vl(e, t, n) {
  const o = Be(Ue(t, n));
  return { kind: "plane", o: e, n: o, x: Be(t) };
}
function um(e, t, n) {
  const o = (s) => Ie(e, xe(t, Te(Se(s, e), t)));
  if (n.kind === "line") {
    const s = Se(n.q, n.p), r = Me(s), i = Be(s), a = Se(n.p, o(n.p)), c = Math.abs(Te(Ue(t, a), i)) <= 1e-12 * Math.max(1, Me(a)) * r / r, u = Te(i, t);
    if (c && Math.abs(Math.abs(u) - 1) < 1e-12 && Me(a) > 0)
      return { kind: "cylinder", o: o(n.p), z: t, x: Be(a), r: Me(a) };
    if (c && Math.abs(u) < 1e-12) {
      const f = o(n.p), l = Me(a) > Me(Se(n.q, o(n.q))) ? Be(a) : Be(Se(n.q, o(n.q)));
      return { kind: "plane", o: f, n: t, x: Me(l) > 0 ? l : To(t) };
    }
    if (c) {
      const f = Me(a), l = Me(Se(n.q, o(n.q))), h = f >= l ? n.p : n.q, d = f >= l ? n.q : n.p, p = Math.max(f, l);
      if (p > 0) {
        const m = Be(Se(o(h), o(d))), g = Me(m) > 0 ? m : t, b = Math.atan2(Math.abs(f - l), Math.abs(Te(Se(h, d), t)));
        if (b > 1e-12 && b < Math.PI / 2 - 1e-12)
          return { kind: "cone", o: o(h), z: g, x: Be(Se(h, o(h))), r: p, semiAngle: b };
      }
    }
  }
  if (n.kind === "circle") {
    const s = Math.abs(Te(n.n, t)) < 1e-12, r = Se(n.c, o(n.c)), i = s && Math.abs(Te(Se(n.c, e), n.n)) <= 1e-9 * Math.max(1, n.r);
    if (i && Me(r) <= 1e-9 * Math.max(1, n.r))
      return { kind: "sphere", o: n.c, z: t, x: To(t), r: n.r };
    if (i && Me(r) > n.r)
      return { kind: "torus", o: o(n.c), z: t, x: Be(r), major: Me(r), minor: n.r };
  }
  return { kind: "revolution", p: e, d: t, curve: n };
}
function fm(e, t) {
  if (e.kind === "line") {
    const n = Se(e.q, e.p);
    if (Me(Ue(n, t)) > 0)
      return vl(e.p, n, t);
  }
  if (e.kind === "circle" && Me(Ue(e.n, Be(t))) < 1e-12) {
    const n = Be(t);
    return { kind: "cylinder", o: e.c, z: n, x: e.x, r: e.r };
  }
  return { kind: "extrusion", curve: e, d: t };
}
const Na = (e) => {
  const t = e.label.replace(/[\u0000-\u001f\u007f]/g, " ").trim();
  return t && e.subscript ? `${t} ${e.subscript}` : t;
}, Ao = (e) => Number(e.toPrecision(6)).toString(), Cr = (e) => /\.(igs|iges)$/i.test(e);
function hm(e, t) {
  if (!(e instanceof z))
    return e;
  const n = e.message;
  let o, s;
  const r = (i) => t[Number(i) - 1] ?? i;
  return (o = /^The STEP file's body (\d+)[^]*is an open surface/.exec(n)) ? s = v`The IGES file's solid ${r(o[1])} is an open surface (a sheet), not a closed solid, so nothing was imported.` : (o = /^The STEP file's body (\d+)[^]*is not a valid closed solid/.exec(n)) ? s = v`The IGES file's solid ${r(o[1])} is not a valid closed solid, even after repair, so nothing was imported.` : s = v`The exact kernel could not build the IGES file's solids, so nothing was imported: ${n}`, new z(e.code, s, { cause: e });
}
function $l(e, t, n, o) {
  if (!(t instanceof Uint8Array) || !t.byteLength)
    throw new z("invalid-input", v("The IGES file is empty."));
  o?.({ phase: "read", done: 0, total: 1 });
  let s;
  try {
    s = Ml(t, n);
  } catch (u) {
    throw u instanceof Y ? new z(u.code, u.message, { cause: u }) : u;
  }
  const r = s.bodies.map((u) => u.name);
  let i;
  try {
    i = e.importStepBodies(s.step, { maxBodies: Ro });
  } catch (u) {
    throw hm(u, r);
  }
  if (i.bodies.length !== s.bodies.length)
    throw new z("kernel-failure", v`The exact kernel built ${i.bodies.length} solids from the IGES file's ${s.bodies.length}, so nothing was imported.`);
  const a = i.bodies.length, c = i.bodies.map(({ solid: u }, f) => {
    o?.({ phase: "body", done: f, total: a });
    const { name: l, color: h } = s.bodies[f], d = e.volume(u), p = e.area(u);
    if (!(d > 0) || !(p > 0))
      throw new z("kernel-failure", v`The IGES file's solid ${l} reads inside out (volume ${d}, area ${p}), so nothing was imported.`);
    return { name: l, occurrence: null, color: h, body: At(e, u, l) };
  });
  return o?.({ phase: "body", done: a, total: a }), { bodies: c, notes: i.notes, report: [...s.report] };
}
const Pa = 1e-6, _a = 1e-4, dm = 1e-7, pm = 1e-6;
function Ot(e, t, n) {
  const o = e.volume(t), s = e.volume(n), r = e.bbox(t), i = e.bbox(n), a = Math.abs(o - s) / Math.max(Math.abs(s), 1e-12);
  let c = 0;
  for (let h = 0; h < 3; h++)
    c = Math.max(c, Math.abs(r.min[h] - i.min[h]), Math.abs(r.max[h] - i.max[h]));
  const u = Math.max(...[0, 1, 2].map((h) => i.max[h] - i.min[h]));
  if (a > Pa * 100 || c > _a * 100 + u * 1e-3)
    return { volume: a, box: c, mismatch: NaN, same: !1 };
  const f = (h, d) => {
    try {
      const p = e.subtract(h, d);
      return e.solidCount(p) ? e.volume(p) : 0;
    } catch (p) {
      if (p instanceof z && /empty|nothing|no solid/i.test(p.message))
        return 0;
      throw p;
    }
  }, l = f(t, n) + f(n, t);
  return { volume: a, box: c, mismatch: l, same: a <= Pa && c <= _a + u * dm && l <= pm * Math.max(s, 1e-9) };
}
function De(e) {
  const t = e instanceof Error ? e.message : String(e);
  return /\bAborted\(|out of memory|memory access out of bounds|bad_alloc|Cannot enlarge memory|memory may be damaged|kernel crashed|cancel/i.test(t) || typeof WebAssembly < "u" && e instanceof WebAssembly.RuntimeError ? !0 : e instanceof z ? e.code !== "unsupported" && e.code !== "invalid-input" && e.code !== "kernel-failure" : !(e instanceof Error);
}
function El(e, t, n) {
  try {
    return e.scope(() => _s(e, t, n)), !0;
  } catch (o) {
    if (o instanceof z && o.code === "kernel-failure" && !De(o))
      return !1;
    throw o;
  }
}
const mm = "#ccccd0", gm = (e) => {
  const [t, n, o, s] = e;
  return [1 - 2 * (n * n + o * o), 2 * (t * n - o * s), 2 * (t * o + n * s), 2 * (t * n + o * s), 1 - 2 * (t * t + o * o), 2 * (n * o - t * s), 2 * (t * o - n * s), 2 * (n * o + t * s), 1 - 2 * (t * t + n * n)];
}, Bn = (e) => ({ position: [...e.position], rotation: jr(gm(e.rotation)), scale: [1, 1, 1] }), Ye = (e) => String(Number(e.toPrecision(6)) + 0), Ca = (e) => e.replace(/[\u0000-\u001f\u007f]/g, " ").replace(/\s+/g, " ").trim().slice(0, 120) || "FreeCAD body";
function bm(e, t) {
  if (typeof e.importBrepBodies != "function")
    throw new z("unsupported", v("This exact kernel cannot read FreeCAD shapes (.brep); it needs @crispcad/exact-kernel 0.1.16 or later."));
  return t.byteLength ? e.importBrepBodies(t, { maxBodies: Ro }) : { bodies: [], sheets: 0, notes: [] };
}
const qe = (e, ...t) => ({ constant: e, terms: t.filter(([n]) => n !== 0).map(([n, o]) => ({ factor: n, scalar: o })) }), Yt = (e) => e.constant + e.terms.reduce((t, { factor: n, scalar: o }) => t + n * o.value, 0), ym = (e) => e.terms.some((t) => t.scalar.expression !== void 0);
function Qs(e) {
  if (!ym(e))
    return;
  const t = e.terms.map(({ factor: n, scalar: o }) => {
    const s = o.expression ?? `${Ye(o.value)} mm`, r = /^[A-Za-z_][A-Za-z0-9_]*$/.test(s) ? s : `(${s})`;
    return n === 1 ? r : `${Ye(n)} * ${r}`;
  });
  return Math.abs(e.constant) > 1e-12 && t.push(`${Ye(e.constant)} mm`), t.join(" + ").replace(/\+ -/g, "- ");
}
const wm = (e, t) => ({ constant: e.constant - t.constant, terms: [...e.terms, ...t.terms.map((n) => ({ factor: -n.factor, scalar: n.scalar }))] });
function xm(e, t) {
  const n = e.length, o = e.length2, s = e.kind === "pocket", r = [], i = (m, g, b) => {
    Yt(g) - Yt(m) > 1e-9 && !r.some((M) => Math.abs(Yt(M.from) - Yt(m)) < 1e-9 && Math.abs(Yt(M.to) - Yt(g)) < 1e-9) && r.push({ from: m, to: g, label: b });
  }, a = (s ? -1 : 1) * (e.reversed ? -1 : 1), c = e.type.toLowerCase(), u = c === "1" && s || /through/.test(c), f = c === "4" || /two/.test(c);
  if (u)
    return e.midplane && i(qe(-t), qe(t), v("through all, both ways")), i(a > 0 ? qe(0) : qe(-t), a > 0 ? qe(t) : qe(0), v("through all")), i(qe(-t), qe(t), v("through all, both ways")), r;
  if (!(c === "0" || c === "length" || f))
    return r;
  const l = (m) => m > 0 ? { from: qe(0), to: qe(0, [1, n]) } : { from: qe(0, [-1, n]), to: qe(0) }, h = { from: qe(0, [-0.5, n]), to: qe(0, [0.5, n]) };
  f && i(a > 0 ? qe(0, [-1, o]) : qe(0, [-1, n]), a > 0 ? qe(0, [1, n]) : qe(0, [1, o]), v("two lengths")), e.midplane && i(h.from, h.to, v("symmetric"));
  const d = l(a);
  i(d.from, d.to, v("one way")), i(h.from, h.to, v("symmetric"));
  const p = l(-a);
  return i(p.from, p.to, v("the other way")), r.slice(0, 4);
}
function Mm(e) {
  const t = (n) => n.kind === "circle" ? { kind: "circle", id: fe(), center: [n.center[0], n.center[1]], radius: n.radius, segments: 64 } : { kind: "outline", id: fe(), points: n.points.map((o) => [o[0], o[1]]), bulges: [...n.bulges] };
  return e.length === 1 ? t(e[0]) : { kind: "region", id: fe(), loops: e.map(t) };
}
function vm(e, t, n) {
  const o = 1e-5 * n + 1e-6, s = (a, c) => Math.hypot(a[0] - c[0], a[1] - c[1], a[2] - c[2]) <= o, r = (a, c) => {
    let u = 1 / 0;
    for (let f = 1; f < c.length; f++) {
      const l = c[f - 1], h = c[f], d = [h[0] - l[0], h[1] - l[1], h[2] - l[2]], p = d[0] * d[0] + d[1] * d[1] + d[2] * d[2], m = p ? Math.max(0, Math.min(1, ((a[0] - l[0]) * d[0] + (a[1] - l[1]) * d[1] + (a[2] - l[2]) * d[2]) / p)) : 0;
      u = Math.min(u, Math.hypot(l[0] + m * d[0] - a[0], l[1] + m * d[1] - a[1], l[2] + m * d[2] - a[2]));
    }
    return u;
  }, i = [];
  return e.edges.forEach((a, c) => {
    const u = a.points;
    if (!u.length)
      return;
    const f = u[0], l = u[u.length - 1];
    (s(f, t.start) && s(l, t.end) || s(f, t.end) && s(l, t.start)) && (t.middle && r(t.middle, u) > Math.max(o, 0.02 * a.length) || i.push(c));
  }), i.length === 1 ? i[0] : i.length ? v`more than one edge of the replayed body lies where ${"Edge" + t.index} is` : v`${"Edge" + t.index} has no counterpart on the replayed body`;
}
function Sl(e, t, n, o, s = {}) {
  const r = e;
  let i;
  s.progress?.({ phase: "read", done: 0, total: 1 });
  try {
    i = Eu(t, s.limits ?? Su);
  } catch (T) {
    throw T instanceof Tu ? new z("invalid-input", T.message, { cause: T }) : T;
  }
  const a = Qu(i), c = Hr(t), u = { format: "brickwright-cad", version: Kr, units: "mm", id: fe(), title: n.replace(/\.fcstd$/i, ""), nodes: {}, roots: [] }, f = [], l = [], h = [], d = [...a.leftOut], p = [], m = /* @__PURE__ */ new Map(), g = [], b = /* @__PURE__ */ new Map(), M = /* @__PURE__ */ new Map(), x = (T) => {
    if (!T)
      return v("the file holds no shape for it");
    const N = M.get(T);
    if (N)
      return N;
    const C = i.file(T);
    if (!C)
      return v`the file lacks its shape ${T}`;
    try {
      const R = bm(r, C);
      return M.set(T, R), R;
    } catch (R) {
      if (De(R) || !(R instanceof z))
        throw R;
      return R.message.replace(/^The \.brep file/, v("its stored shape"));
    }
  };
  a.parameters.length && (u.parametric = { version: 1, parameters: Object.fromEntries(a.parameters.map((T) => [T.name, { expression: T.unit === "scalar" ? Ye(T.value) : `${Ye(T.value)} ${T.unit}`, unit: T.unit }])), bindings: [] });
  const w = a.bodies.length;
  a.bodies.forEach((T, N) => {
    s.progress?.({ phase: "body", done: N, total: w });
    const C = Ca(T.name), R = T.color ?? mm, O = Bn(Bt(T.placement, T.bodyPlacement));
    let I = [], k = kt;
    const _ = T.steps?.length ? Em(r, T, C, R, o, x, (P) => i.file(P), l, u) : void 0;
    if (_?.current) {
      Object.assign(u.nodes, _.nodes), u.sketches = { ...u.sketches ?? {}, ..._.sketches }, _.bindings.length && (u.parametric ?? (u.parametric = { version: 1, parameters: {}, bindings: [] }), u.parametric.bindings.push(..._.bindings)), h.push(..._.features);
      const P = u.nodes[_.current];
      u.nodes[_.current] = { ...P, name: C, color: R, transform: O }, I = [_.current], _.unbound.length && f.push(v`${C}: these FreeCAD expressions could not be written as CrispCAD parameters and were imported as their values: ${[...new Set(_.unbound)].slice(0, 6).join("; ")}.`);
      for (const F of _.fixedAttachments ?? [])
        f.push(v`${C} › ${F.feature}: its sketch is attached to ${F.attachedTo} and stays where FreeCAD placed it.`);
    } else {
      const P = x(T.shape);
      if (typeof P == "string") {
        d.push({ label: T.name, type: T.object.type, reason: P });
        return;
      }
      if (!P.bodies.length) {
        d.push({ label: T.name, type: T.object.type, reason: P.sheets ? v("its shape is an open surface, not a closed solid") : v("its shape holds no solid") });
        return;
      }
      if (T.primitive && P.bodies.length === 1) {
        const D = $m(e, T, C, R, P.bodies[0].solid, o, u, l);
        if (D) {
          Object.assign(u.nodes, D.nodes), I.push(D.root.id);
          const B = T.primitive;
          k = B.kind === "box" ? { position: [B.size[0] / 2, B.size[1] / 2, B.size[2] / 2], rotation: [0, 0, 0, 1] } : B.kind === "cylinder" ? { position: [0, 0, B.height / 2], rotation: [0, 0, 0, 1] } : kt;
        }
      }
      const F = Bn(T.placement);
      if (!I.length)
        try {
          k = Xu(T.ownPlacement), P.bodies.forEach(({ solid: D }, B) => {
            const H = P.bodies.length > 1 ? `${C} ${B + 1}` : C, V = fe(), G = At(e, D, H);
            if (!El(e, G, H)) {
              u.nodes[V] = { id: V, name: H, color: R, transform: { ...F }, kind: "mesh", positions: [...G.display.positions], indices: [...G.display.indices] }, g.push(H), I.push(V);
              return;
            }
            u.nodes[V] = { id: V, name: H, color: R, transform: { ...F }, kind: "exact-body", bodyVersion: 1, ...G, origin: { file: n.split(/[\\/]/).pop().slice(-255), sha256: c, bytes: t.byteLength, body: N + 1, bodies: Math.max(w, N + 1) } }, I.push(V);
          });
        } catch (D) {
          if (D instanceof z && (D.code === "unsupported" || D.code === "invalid-input")) {
            d.push({ label: T.name, type: T.object.type, reason: D.message });
            for (const B of I)
              delete u.nodes[B];
            return;
          }
          throw D;
        }
      P.sheets && f.push(v`${C}: ${P.sheets} open surfaces of its shape are not imported (only closed solids are).`);
    }
    if (T.faceColorCount && T.faceColorCount > 1 && f.push(v`${C}: has ${T.faceColorCount} face colours; CrispCAD keeps one colour per body (the first is used).`), I.length === 1 && b.set(T.object.name, { rootId: I[0], color: R, ownPlacement: T.ownPlacement, localBase: k }), u.roots.push(...I), T.hidden && p.push(...I), T.groups.length) {
      const P = T.groups.join("\0");
      m.set(P, [...m.get(P) ?? [], ...I]);
    }
  });
  let y = 0;
  for (const T of a.links) {
    const N = b.get(T.target);
    if (!N) {
      d.push({ label: T.name, type: T.object.type, reason: v("its linked object was not imported as a body") });
      continue;
    }
    if (y >= Ei) {
      d.push({ label: T.name, type: T.object.type, reason: v`At most ${Ei} linked instances` });
      continue;
    }
    const C = fe(), R = T.linkTransform ? Bt(T.placement, Bt(T.linkPlacement, N.ownPlacement)) : Bt(T.placement, T.linkPlacement);
    if (u.nodes[C] = { id: C, name: Ca(T.name), color: T.color ?? N.color, transform: Bn(Bt(R, N.localBase)), kind: "instance", instanceVersion: 1, source: N.rootId }, u.roots.push(C), y++, T.hidden && p.push(C), T.groups.length) {
      const O = T.groups.join("\0");
      m.set(O, [...m.get(O) ?? [], C]);
    }
  }
  if (s.progress?.({ phase: "body", done: w, total: w }), !u.roots.length)
    throw new z("unsupported", a.leftOut.length || d.length ? v`The FreeCAD file holds nothing CrispCAD can import as a solid: ${d.slice(0, 4).map((T) => `${T.label} (${T.reason})`).join("; ")}.` : v("The FreeCAD file holds no solid."));
  if (m.size || p.length) {
    const T = [], N = /* @__PURE__ */ new Map();
    for (const [C, R] of m) {
      const O = C.split("\0");
      let I;
      O.forEach((k, _) => {
        const P = O.slice(0, _ + 1).join("\0");
        let F = N.get(P);
        F || (F = fe(), N.set(P, F), T.push({ id: F, name: k.slice(0, 160) || v("FreeCAD part"), members: [], ...I ? { parent: I } : {} })), I = F;
      }), T.find((k) => k.id === I).members.push(...R);
    }
    u.assembly = { version: 1, ...T.length ? { groups: T } : {}, ...p.length ? { suppressed: p } : {} };
  }
  const A = l.filter((T) => T.outcome === "replayed").length, S = l.filter((T) => T.outcome === "tool" || T.outcome === "change").length, $ = l.length - A - S;
  f.unshift(v`Read ${n} (FreeCAD ${i.programVersion || "?"}): ${u.roots.length} bodies, ${a.parameters.length} parameters.`), l.length && f.push(v`PartDesign steps: ${A} replayed as CrispCAD features and matching FreeCAD's stored shapes, ${S} added as FreeCAD's shapes for the step, ${$} taken from the stored shapes or not kept.`);
  for (const T of l) {
    const N = T.difference ? v` (volume ${T.difference.volume.toExponential(1)}, box ${Ye(T.difference.box)} mm, difference ${Number.isNaN(T.difference.mismatch) ? "–" : Ye(T.difference.mismatch)} mm³)` : "";
    f.push(T.outcome === "replayed" ? T.reason ? v`  ${T.body} › ${T.feature}: replayed (${T.reason})${N}.` : v`  ${T.body} › ${T.feature}: replayed${N}.` : T.outcome === "tool" ? v`  ${T.body} › ${T.feature}: FreeCAD's tool shape for this step, as an exact body, joined or cut by a CrispCAD Boolean (${T.reason ?? ""})${N}.` : T.outcome === "change" ? v`  ${T.body} › ${T.feature}: the change FreeCAD made in this step, as exact bodies joined or cut by CrispCAD Booleans (${T.reason ?? ""})${N}.` : T.outcome === "superseded" ? v`  ${T.body} › ${T.feature}: replayed, but not kept: a later step uses FreeCAD's whole shape.` : v`  ${T.body} › ${T.feature}: stored shape used: ${T.reason ?? ""}${N}.`);
  }
  for (const T of a.parameters)
    f.push(v`Parameter ${T.name} = ${Ye(T.value)}${T.unit === "scalar" ? "" : " " + T.unit} (from ${T.source}).`);
  for (const T of a.notes)
    f.push(T);
  const E = /* @__PURE__ */ new Map();
  for (const T of d)
    E.set(T.reason, [...E.get(T.reason) ?? [], T.label]);
  for (const [T, N] of E)
    f.push(N.length <= 4 ? v`Not imported: ${N.join(", ")} (${T}).` : v`Not imported: ${N.length} objects (${T}): ${N.slice(0, 6).join(", ")} …`);
  return a.construction && f.push(v`${a.construction} construction objects, sketches and features inside bodies are part of the bodies above, not bodies of their own.`), g.length && f.push(v`Imported as meshes, not exact bodies (their exact shape does not read back the same once stored, so exact work on them would not be exact): ${g.slice(0, 8).join(", ")}${g.length > 8 ? " …" : ""}.`), i.hasGui || f.push(v("The file was saved without its view settings (GuiDocument.xml), so it has no colours.")), { fragment: u, report: f, steps: l, bodies: u.roots.length, features: h };
}
function $m(e, t, n, o, s, r, i, a) {
  const c = t.primitive, u = {}, f = (m, g) => {
    const b = fe();
    if (m.kind === "boolean") {
      const w = m.operands.map((y, A) => f(y, m.labels[A]).id);
      return u[b] = { id: b, name: g, color: o, transform: Bn(m.placement), kind: "boolean", operation: m.operation, inputs: w };
    }
    const M = m.kind === "box" ? [m.size[0] / 2, m.size[1] / 2, m.size[2] / 2] : m.kind === "cylinder" ? [0, 0, m.height / 2] : [0, 0, 0], x = m.kind === "box" ? { kind: "box", size: [...m.size] } : m.kind === "cylinder" ? { kind: "cylinder", radius: m.radius, height: m.height, segments: 64 } : { kind: "sphere", radius: m.radius, segments: 64 };
    return u[b] = { id: b, name: g, color: o, transform: Bn(Bt(m.placement, { position: M, rotation: [0, 0, 0, 1] })), ...x };
  }, l = f(c, n), h = (m) => [...m.unbound, ...m.kind === "boolean" ? m.operands.flatMap(h) : []], d = (m, g, b) => a.push({ body: n, feature: t.object.label, type: t.object.type, outcome: m, ...g ? { reason: g } : {}, ...b ? { difference: b } : {} }), p = c.kind === "boolean" ? v("Boolean") : c.kind;
  try {
    const m = r.lower({ ...i, nodes: u, roots: [l.id], sketches: {} }, l.id, !1), g = Ot(e, m, s), b = { volume: g.volume, box: g.box, mismatch: g.mismatch };
    if (!g.same) {
      d("stored", v`the ${p} differs from the stored shape`, b);
      return;
    }
    const M = h(c);
    d("replayed", M.length ? v`expressions kept as values: ${M.join("; ")}` : void 0, b);
    const x = { ...l, transform: Bn(Bt(t.placement, c.kind === "boolean" ? c.placement : Bt(c.placement, { position: c.kind === "box" ? [c.size[0] / 2, c.size[1] / 2, c.size[2] / 2] : c.kind === "cylinder" ? [0, 0, c.height / 2] : [0, 0, 0], rotation: [0, 0, 0, 1] }))) };
    return { root: x, nodes: { ...u, [l.id]: x } };
  } catch (m) {
    if (De(m))
      throw m;
    d("stored", v`the kernel could not build the ${p}: ${$s(m)}`);
    return;
  }
}
function Em(e, t, n, o, s, r, i, a, c) {
  const u = t.steps, f = [], l = { nodes: {}, sketches: {}, bindings: [], features: [], unbound: [] }, h = () => ({ ...c, nodes: { ...l.nodes }, sketches: { ...l.sketches }, roots: l.current ? [l.current] : [], ...c.parametric ? { parametric: { ...c.parametric, bindings: [...c.parametric.bindings, ...l.bindings] } } : {} }), d = (w) => {
    const y = r(w);
    return typeof y == "string" ? y : y.bodies.length !== 1 ? y.bodies.length ? v`its stored shape holds ${y.bodies.length} solids` : v("its stored shape holds no solid") : y.bodies[0].solid;
  }, p = (w, y, A) => {
    const S = d(w.shape);
    if (f.push({ body: n, feature: w.object.label, type: w.object.type, outcome: "stored", reason: y, ...A ? { difference: A } : {} }), typeof S == "string")
      return !1;
    const $ = fe(), E = At(e, S, w.object.label);
    return El(e, E, w.object.label) ? (l.nodes = {}, l.sketches = {}, l.bindings = [], l.features = [], l.ends = [], l.fixedAttachments = [], l.nodes[$] = { id: $, name: `${w.object.label}`, color: o, transform: Ke(), kind: "exact-body", bodyVersion: 1, ...E }, l.current = $, !0) : (f[f.length - 1] = { ...f[f.length - 1], reason: v`${y}; its stored shape does not read back exactly, so the body is FreeCAD's result` }, !1);
  }, m = (w, y, A, S) => {
    if (!l.current && y.operation === "subtract")
      return { ok: !1, reason: S };
    const $ = d(y.shape);
    if (typeof $ == "string")
      return { ok: !1, reason: S };
    const E = fe(), T = { ...l.nodes };
    T[E] = { id: E, name: v`${w.object.label} (FreeCAD shape)`, color: o, transform: Ke(), kind: "exact-body", bodyVersion: 1, ...At(e, $, w.object.label) };
    let N = E;
    if (l.current) {
      const R = fe();
      T[R] = { id: R, name: w.object.label, color: o, transform: Ke(), kind: "boolean", operation: y.operation, inputs: [l.current, E] }, N = R;
    }
    const C = { nodes: l.nodes, current: l.current };
    try {
      Object.assign(l, { nodes: T, current: N });
      let R;
      try {
        R = s.lower(h(), N, !1);
      } finally {
        Object.assign(l, C);
      }
      const O = Ot(e, R, A), I = { volume: O.volume, box: O.box, mismatch: O.mismatch };
      return O.same ? { ok: !0, state: { ...l, nodes: T, current: N }, difference: I, reason: S } : { ok: !1, reason: S, difference: I };
    } catch (R) {
      if (De(R))
        throw R;
      return { ok: !1, reason: S };
    }
  }, g = (w, y, A) => {
    if (!l.current)
      return { ok: !1, reason: A };
    let S;
    try {
      S = s.lower(h(), l.current, !1);
    } catch (I) {
      if (De(I))
        throw I;
      return { ok: !1, reason: A };
    }
    const $ = (I) => {
      const k = e.volume(y);
      return e.solidCount(I) ? e.components(I).filter((_) => e.volume(_) > 1e-9 * Math.max(k, 1)) : [];
    };
    let E, T;
    try {
      E = $(e.subtract(y, S)), T = $(e.subtract(S, y));
    } catch (I) {
      if (De(I))
        throw I;
      return { ok: !1, reason: A };
    }
    if (!E.length && !T.length || E.length + T.length > 64)
      return { ok: !1, reason: A };
    const N = { ...l.nodes }, C = (I, k) => {
      const _ = fe();
      return N[_] = { id: _, name: k, color: o, transform: Ke(), kind: "exact-body", bodyVersion: 1, ...At(e, I, k) }, _;
    };
    let R = l.current;
    try {
      if (T.length) {
        const I = T.map((_, P) => C(_, v`${w.object.label}: removed ${P + 1}`)), k = fe();
        N[k] = { id: k, name: w.object.label, color: o, transform: Ke(), kind: "boolean", operation: "subtract", inputs: [R, ...I] }, R = k;
      }
      if (E.length) {
        const I = E.map((_, P) => C(_, v`${w.object.label}: added ${P + 1}`)), k = fe();
        N[k] = { id: k, name: w.object.label, color: o, transform: Ke(), kind: "boolean", operation: "union", inputs: [R, ...I] }, R = k;
      }
    } catch (I) {
      if (I instanceof z && !De(I))
        return { ok: !1, reason: A };
      throw I;
    }
    const O = { nodes: l.nodes, current: l.current };
    try {
      Object.assign(l, { nodes: N, current: R });
      let I;
      try {
        I = s.lower(h(), R, !1);
      } finally {
        Object.assign(l, O);
      }
      const k = Ot(e, I, y), _ = { volume: k.volume, box: k.box, mismatch: k.mismatch };
      return k.same ? { ok: !0, state: { ...l, nodes: N, current: R }, difference: _, reason: A } : { ok: !1, reason: A, difference: _ };
    } catch (I) {
      if (De(I))
        throw I;
      return { ok: !1, reason: A };
    }
  };
  let b = !0;
  for (const w of u) {
    const y = d(w.shape);
    if (typeof y == "string") {
      f.push({ body: n, feature: w.object.label, type: w.object.type, outcome: "stored", reason: y }), b = !1;
      break;
    }
    let A;
    w.kind === "other" ? A = { ok: !1, reason: v`CrispCAD does not replay ${w.object.type.replace(/^PartDesign::/, "")} features yet` } : "problem" in w && w.problem ? A = { ok: !1, reason: w.problem } : A = w.kind === "fillet" || w.kind === "chamfer" ? Tm(e, w, l, h, s, y, o, i) : Sm(e, w, l, h, s, y, o);
    let S = "replayed";
    const $ = "tool" in w ? w.tool : void 0;
    if (!A.ok && $) {
      const E = m(w, $, y, A.reason);
      E.ok && (A = E, S = "tool");
    }
    if (!A.ok && l.current) {
      const E = g(w, y, A.reason);
      E.ok && (A = E, S = "change");
    }
    if (A.ok)
      Object.assign(l, A.state), f.push({ body: n, feature: w.object.label, type: w.object.type, outcome: S, difference: A.difference, ...S !== "replayed" && A.reason ? { reason: A.reason } : {} });
    else if (!p(w, A.reason, A.difference)) {
      b = !1;
      break;
    }
  }
  const M = b ? f.map((w) => w.outcome).lastIndexOf("stored") : f.length, x = f.map((w, y) => y < M && w.outcome !== "stored" ? { ...w, outcome: "superseded" } : w);
  return a.push(...x), b && x.some((w) => w.outcome === "replayed" || w.outcome === "tool" || w.outcome === "change") ? l : void 0;
}
const $s = (e) => e instanceof Error ? e.message : String(e);
function Sm(e, t, n, o, s, r, i) {
  if ("problem" in t.loops)
    return { ok: !1, reason: t.loops.problem };
  if (t.kind === "pocket" && !n.current)
    return { ok: !1, reason: v("a pocket without a body before it") };
  const a = e.bbox(r), c = 2 * Math.hypot(a.max[0] - a.min[0], a.max[1] - a.min[1], a.max[2] - a.min[2]) + 10, u = xm(t, c);
  if (!u.length)
    return { ok: !1, reason: v`CrispCAD does not replay a ${t.kind} of type ${t.type} (up to a face or shape)` };
  const f = Yr(t.plane.rotation, [0, 0, 1]), l = [t.length, t.length2, ...t.planeOffset ? [t.planeOffset] : []].filter((x) => x.unbound).map((x) => x.unbound), h = (x, w) => x[0] * w[0] + x[1] * w[1] + x[2] * w[2], d = h(f, t.plane.position), p = t.planeOffset?.value ?? 0, m = t.attachedTo ? (n.ends ?? []).find((x) => x.feature === t.attachedTo && Math.abs(Math.abs(h(x.normal, f)) - 1) < 1e-9 && Math.abs(h(x.normal, t.plane.position) - (x.value + (h(x.normal, f) > 0 ? p : -p))) < 1e-6 * Math.max(1, Math.abs(x.value), Math.abs(p))) : void 0, g = t.planeOffset?.expression, b = [...n.fixedAttachments ?? [], ...!m && !g && t.attachedLabel ? [{ feature: t.object.label, attachedTo: t.attachedLabel }] : []];
  let M;
  for (const x of u) {
    const w = Yt(x.from), y = Yt(x.to) - w, A = t.plane.position.map((D, B) => D + f[B] * w), S = { ...Bn(t.plane), position: A }, $ = Qs(wm(x.to, x.from)), E = Qs(x.from), T = Gu(t.loops.loops), N = {}, C = { ...n.nodes }, R = [], O = [];
    T.forEach((D, B) => {
      const H = fe(), V = fe();
      N[H] = { version: 1, id: H, name: (t.sketch?.label ?? v("Sketch")) + (T.length > 1 ? ` ${B + 1}` : ""), plane: "XY", profile: Mm(D) }, C[V] = { id: V, name: t.object.label + (T.length > 1 ? ` ${B + 1}` : ""), color: i, transform: { ...S, position: [...A] }, kind: "extrusion", featureVersion: 1, sketchId: H, distance: $ ?? y, symmetric: !1 }, (E || m || g) && ["positionX", "positionY", "positionZ"].forEach((G, q) => {
        const Q = [`${Ye(t.plane.position[q])} mm`];
        E && Math.abs(f[q]) > 1e-12 ? Q.push(`${Ye(f[q])} * (${E})`) : Math.abs(f[q] * w) > 1e-12 && Q.push(`${Ye(f[q] * w)} mm`), m && Math.abs(m.normal[q]) > 1e-12 && Q.push(`${Ye(m.normal[q])} * ((${m.expression}) - ${Ye(m.value)} mm)`), g && Math.abs(f[q]) > 1e-12 && Q.push(`${Ye(f[q])} * ((${g}) - ${Ye(p)} mm)`), Q.length > 1 && R.push({ nodeId: V, property: G, expression: Q.join(" + ") });
      }), O.push(V);
    });
    let I = O[0];
    if (n.current || O.length > 1) {
      const D = fe();
      C[D] = { id: D, name: t.object.label, color: i, transform: Ke(), kind: "boolean", operation: t.kind === "pad" || !n.current ? "union" : "subtract", inputs: n.current ? [n.current, ...O] : O }, I = D;
    }
    const k = m ? `(${m.expression})${h(m.normal, f) < 0 ? " * -1" : ""}` : void 0, _ = k && g ? `(${k}) + (${g})` : k ?? (g ? `${Ye(d - p)} mm + (${g})` : void 0), P = [...n.ends ?? []];
    for (const D of [x.from, x.to]) {
      const B = Qs(D);
      !B && !_ || P.push({ feature: t.object.name, normal: f, value: d + Yt(D), expression: `${_ ?? `${Ye(d)} mm`} + ${B ?? `${Ye(Yt(D))} mm`}` });
    }
    const F = { ...n, nodes: C, sketches: { ...n.sketches, ...N }, bindings: [...n.bindings, ...R], current: I, unbound: [...n.unbound, ...l], ends: P, fixedAttachments: b };
    try {
      const D = { nodes: n.nodes, sketches: n.sketches, bindings: n.bindings, current: n.current };
      Object.assign(n, { nodes: F.nodes, sketches: F.sketches, bindings: F.bindings, current: F.current });
      let B;
      try {
        B = s.lower(o(), I, !1);
      } finally {
        Object.assign(n, D);
      }
      const H = Ot(e, B, r), V = { volume: H.volume, box: H.box, mismatch: H.mismatch };
      if (H.same)
        return { ok: !0, state: F, difference: V };
      M = { ok: !1, reason: v`the replayed ${t.kind} differs from the stored shape (tried: ${u.map((G) => G.label).join(", ")})`, difference: M && !M.ok && M.difference && M.difference.volume < V.volume ? M.difference : V };
    } catch (D) {
      if (De(D))
        throw D;
      M = { ok: !1, reason: v`the kernel could not build the replayed ${t.kind}: ${$s(D)}` };
    }
  }
  return M;
}
function Tm(e, t, n, o, s, r, i, a) {
  if (!n.current)
    return { ok: !1, reason: v`a ${t.kind} without a body before it` };
  if (t.kind === "chamfer" && t.chamferType !== void 0 && !/^(0|Equal distance)$/i.test(t.chamferType))
    return { ok: !1, reason: v`CrispCAD replays chamfers of equal distances only (this one: ${t.chamferType})` };
  if (!(t.size.value > 0))
    return { ok: !1, reason: v`its size is ${Ye(t.size.value)} mm` };
  const c = t.size.unbound ? [t.size.unbound] : [];
  let u;
  if (t.allEdges)
    u = "all";
  else {
    if (!t.edges.length)
      return { ok: !1, reason: v("it names no edges") };
    const p = t.baseShape ? a(t.baseShape) : void 0;
    if (!p)
      return { ok: !1, reason: v("the shape of the feature it rounds is not stored") };
    let m;
    try {
      m = Au(p);
    } catch (y) {
      if (y instanceof Iu)
        return { ok: !1, reason: y.message };
      throw y;
    }
    let g, b;
    try {
      g = s.lower(o(), n.current, !0), b = e.topology(g);
    } catch (y) {
      if (De(y))
        throw y;
      return { ok: !1, reason: v`the kernel could not build the body before it: ${$s(y)}` };
    }
    const M = e.bbox(g), x = Math.max(1, ...[0, 1, 2].map((y) => Math.max(Math.abs(M.min[y]), Math.abs(M.max[y])))), w = [];
    for (const y of t.edges) {
      const A = /^Edge(\d+)$/.exec(y);
      if (!A)
        return { ok: !1, reason: v`it names ${y}, not an edge` };
      const S = m.edges[Number(A[1]) - 1];
      if (!S)
        return { ok: !1, reason: v`${y} does not exist on the stored shape of the feature before it` };
      const $ = vm(b, S, x);
      if (typeof $ == "string")
        return { ok: !1, reason: $ };
      const E = Wr(b, $);
      if (!E.reference)
        return { ok: !1, reason: E.reason === "seam" ? v`${y} is a seam` : v`${y} lies on a face without a stable name (a rounding made before it)` };
      w.push(E.reference);
    }
    u = { references: w };
  }
  const f = fe(), l = { id: f, name: t.object.label, color: i, transform: Ke(), kind: "exact-feature", featureVersion: 1, source: n.current, operation: t.kind, size: t.size.expression ?? t.size.value, edges: u }, h = { ...n, nodes: { ...n.nodes, [f]: l }, current: f, features: [...n.features, f], unbound: [...n.unbound, ...c] }, d = { nodes: n.nodes, current: n.current };
  try {
    Object.assign(n, { nodes: h.nodes, current: f });
    let p;
    try {
      p = s.lower(o(), f, !1);
    } finally {
      Object.assign(n, d);
    }
    const m = Ot(e, p, r), g = { volume: m.volume, box: m.box, mismatch: m.mismatch };
    return m.same ? { ok: !0, state: h, difference: g } : { ok: !1, reason: v`the replayed ${t.kind} differs from the stored shape`, difference: g };
  } catch (p) {
    if (De(p))
      throw p;
    return { ok: !1, reason: v`the kernel could not build the replayed ${t.kind}: ${$s(p)}` };
  }
}
const Or = 1500, Am = 6e4, Oa = 48, Ve = 0.2, Im = "#ccccd0", me = (e, t) => e[0] * t[0] + e[1] * t[1] + e[2] * t[2], pe = (e, t) => [e[0] - t[0], e[1] - t[1], e[2] - t[2]], Mt = (e, t) => [e[0] + t[0], e[1] + t[1], e[2] + t[2]], Ne = (e, t) => [e[0] * t, e[1] * t, e[2] * t], lt = (e, t) => [e[1] * t[2] - e[2] * t[1], e[2] * t[0] - e[0] * t[2], e[0] * t[1] - e[1] * t[0]], Xe = (e) => Math.hypot(e[0], e[1], e[2]), ht = (e) => {
  const t = Xe(e);
  return [e[0] / t, e[1] / t, e[2] / t];
}, ce = (e) => String(Number(e.toPrecision(6)) + 0), lo = (e) => `${ce(e)} mm`, Fa = (e) => Math.abs(e) < 1e-12 ? "0" : e.toExponential(1), Da = (e) => e?.replace(/[\u0000-\u001f\u007f]/g, " ").replace(/\s+/g, " ").trim().slice(0, 120) || "", km = (e) => e && e.length === 3 && e.every((t) => Number.isFinite(t)) ? "#" + e.map((t) => Math.round(Math.min(1, Math.max(0, t)) * 255).toString(16).padStart(2, "0")).join("") : null;
function Tl(e) {
  const t = ht(e);
  for (const n of t)
    if (Math.abs(n) > 1e-9)
      return n < 0 ? Ne(t, -1) : t;
  return t;
}
const St = (e, t, n = 1e-6) => Xe(lt(e, t)) <= n;
function Gn(e) {
  const t = Math.abs(e[0]) < 0.9 ? [1, 0, 0] : [0, 1, 0];
  return ht(lt(e, t));
}
function bi(e, t, n, o) {
  const s = [t[0], n[0], o[0], t[1], n[1], o[1], t[2], n[2], o[2]];
  return { position: [...e], rotation: jr(s), scale: [1, 1, 1] };
}
function ln(e, t, n, o, s, r) {
  const i = [[o[0], s[0], r[0]], [o[1], s[1], r[1]], [o[2], s[2], r[2]]], a = i[0][0] + i[1][1] + i[2][2], c = Math.acos(Math.max(-1, Math.min(1, (a - 1) / 2)));
  let u = t;
  if (c > 1e-12) {
    let f = [i[2][1] - i[1][2], i[0][2] - i[2][0], i[1][0] - i[0][1]];
    if (Xe(f) < 1e-9) {
      const l = [[i[0][0] + 1, i[0][1], i[0][2]], [i[1][0], i[1][1] + 1, i[1][2]], [i[2][0], i[2][1], i[2][2] + 1]], h = [0, 1, 2].map((d) => [l[0][d], l[1][d], l[2][d]]);
      f = h.reduce((d, p) => Xe(p) > Xe(d) ? p : d, h[0]);
    }
    u = e.rotate(t, ht(f), c * 180 / Math.PI, [0, 0, 0]);
  }
  return Xe(n) > 0 ? e.translate(u, n) : u;
}
function Fs(e) {
  if (e.curve === "line")
    return e.points.length >= 2;
  if (e.curve !== "bspline" || e.points.length < 2)
    return !1;
  const t = e.points[0], n = e.points[e.points.length - 1], o = pe(n, t), s = Xe(o);
  if (s < 1e-12)
    return !1;
  const r = Ne(o, 1 / s);
  return e.points.every((i) => Xe(jt(i, t, r)) <= 1e-7 * Math.max(1, s));
}
function Cn(e, t) {
  const n = e.topology(t), o = n.faces.map(() => []);
  for (const i of n.edges)
    for (const a of i.faces)
      o[a]?.push(i.index);
  const s = e.bbox(t), r = Math.max(1, ...[0, 1, 2].map((i) => s.max[i] - s.min[i]));
  return { topology: n, faceEdges: o, span: r, tol: 1e-6 * r + 1e-7 };
}
const Fr = (e, t) => e.faceEdges[t].flatMap((n) => e.topology.edges[n].points);
function Es(e, t, n, o) {
  let s = 1 / 0, r = -1 / 0;
  for (const i of Fr(e, t)) {
    const a = me(pe(i, n), o);
    s = Math.min(s, a), r = Math.max(r, a);
  }
  return [s, r];
}
const jt = (e, t, n) => {
  const o = pe(e, t);
  return pe(o, Ne(n, me(o, n)));
};
function Al(e) {
  if (!e.axis)
    return !1;
  const t = e.axis.origin, n = ht(e.axis.direction);
  return me(e.normal, jt(e.point, t, n)) < 0;
}
function Nm(e, t, n) {
  const o = Gn(n), s = lt(n, o), r = e.map((a) => {
    const c = jt(a, t, n);
    return Xe(c) < 1e-12 ? NaN : Math.atan2(me(c, s), me(c, o));
  }).filter((a) => !Number.isNaN(a)).sort((a, c) => a - c);
  if (r.length < 3)
    return !1;
  let i = r[0] + 2 * Math.PI - r[r.length - 1];
  for (let a = 1; a < r.length; a++)
    i = Math.max(i, r[a] - r[a - 1]);
  return i < 40 * Math.PI / 180;
}
function Pm(e, t, n, o) {
  for (const s of e.faceEdges[t]) {
    const r = e.topology.edges[s];
    if (r.curve === "circle" && r.center && r.radius !== void 0 && Math.abs(me(pe(r.center, n.origin), n.dir) - o) <= e.tol * 10)
      return r.radius;
  }
}
function Il(e) {
  const { topology: t, tol: n } = e, o = t.faces, s = [], r = (c) => {
    const u = Tl(c.axis.direction), f = c.axis.origin;
    return { dir: u, o: f, found: s.find((l) => St(l.dir, u, 1e-6) && Xe(jt(f, l.origin, l.dir)) <= n * 100) };
  }, i = [];
  for (const c of o) {
    if (c.surface !== "cylinder" && c.surface !== "cone" || !c.axis)
      continue;
    if (c.surface === "cone" && Xe(jt(c.point, c.axis.origin, ht(c.axis.direction))) <= n * 10) {
      i.push(c);
      continue;
    }
    if (!Al(c))
      continue;
    const { dir: u, o: f, found: l } = r(c);
    l ? l.faces.push(c.index) : s.push({ origin: pe(f, Ne(u, me(f, u))), dir: u, faces: [c.index] });
  }
  for (const c of i) {
    const u = r(c).found;
    u && e.faceEdges[c.index].some((f) => t.edges[f].faces.some((l) => u.faces.includes(l))) && u.faces.push(c.index);
  }
  const a = [];
  for (const c of s) {
    const u = [];
    for (const h of c.faces) {
      const d = o[h];
      let [p, m] = Es(e, h, c.origin, c.dir);
      if (d.surface === "cone" && m - p <= n * 10) {
        const w = p, y = Pm(e, h, c, w), A = Xe(jt(d.normal, [0, 0, 0], c.dir)), S = Math.abs(me(d.normal, c.dir));
        if (y !== void 0 && S > 1e-9) {
          const $ = me(pe(d.point, c.origin), c.dir), E = w + Math.sign($ - w || 1) * y * A / S;
          p = Math.min(w, E), m = Math.max(w, E);
        }
      }
      const g = (w) => {
        for (const S of e.faceEdges[h]) {
          const $ = t.edges[S];
          if ($.curve === "circle" && $.center && $.radius !== void 0 && Math.abs(me(pe($.center, c.origin), c.dir) - w) <= n * 10)
            return $.radius;
        }
        if (d.surface === "cylinder")
          return d.radius;
        let y = 0, A = 0;
        for (const S of Fr(e, h))
          Math.abs(me(pe(S, c.origin), c.dir) - w) <= n * 10 && (y += Xe(jt(S, c.origin, c.dir)), A++);
        return A ? y / A : 0;
      }, b = d.surface === "cylinder" ? d.radius : g(p), M = d.surface === "cylinder" ? d.radius : g(m), x = u.find((w) => w.kind === d.surface && Math.abs(w.s0 - p) <= n * 10 && Math.abs(w.s1 - m) <= n * 10 && Math.abs(w.r0 - b) <= n * 10 && Math.abs(w.r1 - M) <= n * 10);
      x ? x.faces.push(h) : u.push({ kind: d.surface, faces: [h], s0: p, s1: m, r0: b, r1: M });
    }
    const f = u.filter((h) => Nm(h.faces.flatMap((d) => Fr(e, d)), c.origin, c.dir));
    f.sort((h, d) => h.s0 - d.s0);
    const l = [];
    for (const h of f) {
      const d = l[l.length - 1];
      d && Math.abs(d[d.length - 1].s1 - h.s0) <= n * 10 ? d.push(h) : l.push([h]);
    }
    for (const h of l) {
      const d = h[0], p = h[h.length - 1], m = (P, F, D) => {
        if (P.kind === "cone" && D <= n * 10)
          return "tip";
        for (const B of P.faces)
          for (const H of e.faceEdges[B]) {
            const V = t.edges[H];
            if (!(V.curve !== "circle" || !V.center || Math.abs(me(pe(V.center, c.origin), c.dir) - F) > n * 10))
              for (const G of V.faces) {
                if (P.faces.includes(G))
                  continue;
                const q = o[G];
                if (q.surface === "plane" && St(q.normal, c.dir, 1e-6) && e.faceEdges[G].every((Q) => {
                  const ne = t.edges[Q];
                  return ne.curve === "circle" && ne.center && Xe(jt(ne.center, c.origin, c.dir)) <= n * 10 && Math.abs(me(pe(ne.center, c.origin), c.dir) - F) <= n * 10;
                }))
                  return "floor";
              }
          }
        return "open";
      }, g = m(d, d.s0, d.r0), b = m(p, p.s1, p.r1);
      if (g !== "open" && b !== "open")
        continue;
      const M = g === "open" && (b !== "open" ? !0 : d.r0 > p.r1 + n * 10), x = M ? c.dir : Ne(c.dir, -1), w = M ? d.s0 : p.s1, y = Mt(c.origin, Ne(c.dir, w)), S = (M ? h : [...h].reverse()).map((P) => M ? { kind: P.kind, from: P.s0 - w, to: P.s1 - w, r0: P.r0, r1: P.r1 } : { kind: P.kind, from: w - P.s1, to: w - P.s0, r0: P.r1, r1: P.r0 }), $ = g === "open" && b === "open", E = p.s1 - d.s0, T = g === "tip" || b === "tip", N = [];
      let C = S;
      const R = (P, F, D) => !!F && P.kind === "cone" && F.kind === "cylinder" && Math.abs((D === "in" ? P.r0 - P.r1 : P.r1 - P.r0) - (P.to - P.from)) <= n * 100 && Math.abs((D === "in" ? P.r1 : P.r0) - F.r0) <= n * 100 && P.to - P.from > n * 100;
      R(C[0], C[1], "in") && (N.push({ at: "mouth", size: C[0].to - C[0].from }), C = C.slice(1));
      const O = C[C.length - 1];
      $ && C.length > 1 && R(O, C[C.length - 2], "out") && (N.push({ at: "end", size: O.to - O.from }), C = C.slice(0, -1));
      let I;
      if (C.length >= 2 && C[0].kind === "cone" && C[1].kind === "cylinder" && C[0].r0 > C[0].r1 + n * 10 && C[0].r1 > n * 10 && Math.abs(C[0].r1 - C[1].r0) <= n * 100 && C[0].to - C[0].from > n * 10) {
        const P = C[0], F = P.to - P.from, D = P.r0 * F / (P.r0 - P.r1);
        ($ || D <= E + n * 10) && (I = { radius: P.r0, depth: F, angle: 2 * Math.atan2(P.r0 - P.r1, F) * 180 / Math.PI }, C = C.slice(1));
      }
      let k;
      if (T && C.length >= 2) {
        const P = C[C.length - 1], F = C[C.length - 2];
        if (P.kind === "cone" && F.kind === "cylinder" && P.r1 <= n * 10 && P.r0 > n * 10 && Math.abs(P.r0 - F.r0) <= n * 100 && P.to - P.from > n * 10) {
          const D = P.to - P.from;
          k = { radius: P.r0, depth: D, angle: 2 * Math.atan2(P.r0, D) * 180 / Math.PI, at: P.from }, C = C.slice(0, -1);
        }
      }
      const _ = (!T || !!k) && C.length > 0 && C.every((P) => P.kind === "cylinder") && C.every((P, F) => F === 0 || P.r0 < C[F - 1].r0 - n * 10);
      a.push({ faces: h.flatMap((P) => P.faces), mouth: y, dir: x, segments: S, through: $, length: E, tip: T, plain: _, core: C, rims: N, ...I ? { countersink: I } : {}, ...k ? { drillTip: k } : {} });
    }
  }
  return a;
}
function yi(e, t) {
  const n = Gn(t.dir), o = lt(t.dir, n), s = t.segments.map((r) => {
    const i = r.to - r.from, a = r.kind === "cylinder" ? e.cylinder(r.r0, i) : e.cone(Math.max(r.r0, 0), Math.max(r.r1, 0), i);
    return ln(e, a, Mt(t.mouth, Ne(t.dir, (r.from + r.to) / 2)), n, o, t.dir);
  });
  return s.length > 1 ? e.union(s[0], ...s.slice(1)) : s[0];
}
function kl(e) {
  return e.core.map((t, n) => ({ radius: t.r0, length: Ve + (e.through && n === e.core.length - 1 ? e.length + Ve : t.to) }));
}
function Nl(e, t) {
  const n = Gn(t.dir), o = lt(t.dir, n), s = kl(t).map((r) => ln(e, e.cylinder(r.radius, r.length), Mt(t.mouth, Ne(t.dir, r.length / 2 - Ve)), n, o, t.dir));
  if (t.countersink) {
    const r = t.countersink.radius / Math.tan(t.countersink.angle * Math.PI / 360);
    s.push(ln(e, e.cone(t.countersink.radius, 0, r), Mt(t.mouth, Ne(t.dir, r / 2)), n, o, t.dir)), s.push(ln(e, e.cylinder(t.countersink.radius, Ve), Mt(t.mouth, Ne(t.dir, -Ve / 2)), n, o, t.dir));
  }
  return t.drillTip && s.push(ln(e, e.cone(t.drillTip.radius, 0, t.drillTip.depth), Mt(t.mouth, Ne(t.dir, t.drillTip.at + t.drillTip.depth / 2)), n, o, t.dir)), s.length > 1 ? e.union(s[0], ...s.slice(1)) : s[0];
}
function wi(e, t) {
  const n = Gn(t.dir), o = lt(t.dir, n), s = yi(e, t), r = t.segments[0].r0, i = ln(e, e.cylinder(r, Ve), Mt(t.mouth, Ne(t.dir, -Ve / 2)), n, o, t.dir);
  let a = e.union(s, i);
  if (t.through) {
    const c = t.segments[t.segments.length - 1];
    a = e.union(a, ln(e, e.cylinder(c.r1, Ve), Mt(t.mouth, Ne(t.dir, t.length + Ve / 2)), n, o, t.dir));
  }
  return a;
}
const _m = (e) => `${e.through ? "T" : "B"}|${e.tip ? "P" : ""}|${e.segments.map((t) => `${t.kind[1]}${t.r0.toFixed(4)}/${t.r1.toFixed(4)}@${t.from.toFixed(4)}-${t.to.toFixed(4)}`).join(";")}${e.through ? `|${e.length.toFixed(4)}` : ""}`;
function Ra(e, t, n) {
  const { topology: o } = e, s = e.faceEdges[t].map((a) => o.edges[a]).filter((a) => Fs(a) && St(ht(pe(a.points[a.points.length - 1], a.points[0])), n, 1e-6)), r = /* @__PURE__ */ new Set();
  for (const a of s)
    for (const c of a.faces)
      c !== t && r.add(c);
  const i = [...r];
  if (i.length === 2 && i.every((a) => o.faces[a].surface === "plane"))
    return [i[0], i[1]];
}
function za(e, t, n, o, s) {
  const r = lt(t, o);
  if (Xe(r) < 1e-9)
    return;
  const i = me(t, pe(e, s)), a = me(o, pe(n, s)), c = me(t, o), u = 1 - c * c, f = (i - c * a) / u, l = (a - c * i) / u;
  return Mt(s, Mt(Ne(t, f), Ne(o, l)));
}
function Cm(e, t) {
  const n = e.topology.faces[t], o = e.tol * 10;
  if (n.surface === "cylinder" && n.axis && n.radius) {
    const s = ht(n.axis.direction), r = n.axis.origin, i = n.radius, a = Ra(e, t, s);
    if (!a)
      return;
    const [c, u] = a.map((w) => e.topology.faces[w]), f = me(pe(r, c.point), c.normal), l = me(pe(r, u.point), u.normal);
    if (Math.abs(Math.abs(f) - i) > o || Math.abs(Math.abs(l) - i) > o || !St(lt(c.normal, u.normal), s, 1e-4) && Xe(lt(c.normal, u.normal)) > 1e-9)
      return;
    const h = za(c.point, c.normal, u.point, u.normal, r);
    if (!h)
      return;
    const d = pe(r, Ne(c.normal, f)), p = pe(r, Ne(u.normal, l));
    if (Xe(jt(h, r, s)) < 1e-9)
      return;
    const m = Mt(r, Ne(ht(jt(h, r, s)), i)), [g, b] = Es(e, t, r, s), M = (w) => pe(w, Ne(s, me(pe(w, r), s))), x = M(h);
    return { kind: "fillet", face: t, size: i, corner: x, dir: s, s0: g, s1: b, convex: !Al(n), points: [x, M(d), M(p)], arcMiddle: M(m) };
  }
  if (n.surface === "plane") {
    const s = e.faceEdges[t].map(($) => e.topology.edges[$]).filter(Fs);
    if (s.length !== 4)
      return;
    const r = [...s].sort(($, E) => E.length - $.length), i = ht(pe(r[0].points[r[0].points.length - 1], r[0].points[0])), a = Ra(e, t, i);
    if (!a)
      return;
    const [c, u] = a.map(($) => e.topology.faces[$]);
    if (St(c.normal, n.normal, 1e-6) || St(u.normal, n.normal, 1e-6))
      return;
    const f = r[0].points[0], l = za(c.point, c.normal, u.point, u.normal, f);
    if (!l)
      return;
    const h = ($) => {
      const E = s.find((T) => T.faces.includes($) && St(ht(pe(T.points[T.points.length - 1], T.points[0])), i, 1e-6));
      return E ? E.points[0] : void 0;
    }, d = h(a[0]), p = h(a[1]);
    if (!d || !p)
      return;
    const m = ($) => pe($, Ne(i, me(pe($, f), i))), g = m(l), b = m(d), M = m(p), x = Xe(pe(b, g)), w = Xe(pe(M, g)), y = me(n.normal, pe(g, b)) > 0, [A, S] = Es(e, t, f, i);
    return { kind: "chamfer", face: t, size: Math.min(x, w), ...Math.abs(x - w) > o ? { size2: Math.max(x, w) } : {}, corner: g, dir: i, s0: A, s1: S, convex: y, points: [g, b, M] };
  }
}
function La(e, t) {
  const n = t.points[0], o = t.dir, s = me(lt(pe(t.points[1], n), pe(t.points[2], n)), o), [r, i] = s >= 0 ? [t.points[1], t.points[2]] : [t.points[2], t.points[1]], a = ht(pe(r, n)), c = ht(lt(o, a)), u = (p) => [me(pe(p, n), a), me(pe(p, n), c)], f = u(r), l = u(i), h = t.arcMiddle ? [{ kind: "line", to: f }, { kind: "arc", via: u(t.arcMiddle), to: l }, { kind: "line", to: [0, 0] }] : [{ kind: "line", to: f }, { kind: "line", to: l }, { kind: "line", to: [0, 0] }], d = e.profile.path([0, 0], h);
  return ln(e, e.extrude(d, t.s1 - t.s0), Mt(n, Ne(o, t.s0)), a, c, o);
}
const Jn = (e, t, n) => Math.hypot(e[0] - t[0], e[1] - t[1]) <= n;
function Ss(e) {
  if (e.kind === "circle")
    return Math.PI * e.radius * e.radius;
  let t = 0;
  const n = e.points.length;
  for (let o = 0; o < n; o++) {
    const s = e.points[o], r = e.points[(o + 1) % n], i = e.bulges[o] ?? 0;
    if (t += (s[0] * r[1] - r[0] * s[1]) / 2, i) {
      const a = Math.hypot(r[0] - s[0], r[1] - s[1]), c = 4 * Math.atan(Math.abs(i)), u = a / (2 * Math.sin(c / 2));
      t += Math.sign(i) * u * u / 2 * (c - Math.sin(c));
    }
  }
  return t;
}
function Ds(e) {
  if (e.kind === "circle")
    return e;
  let t = e.points, n = e.bulges;
  if (Ss(e) < 0) {
    const s = t.length;
    t = [...t].reverse(), n = t.map((r, i) => -(e.bulges[(s - 2 - i + s) % s] ?? 0));
  }
  let o = 0;
  return t.forEach((s, r) => {
    const i = t[o];
    (s[0] < i[0] - 1e-7 || Math.abs(s[0] - i[0]) <= 1e-7 && s[1] < i[1]) && (o = r);
  }), { kind: "outline", points: [...t.slice(o), ...t.slice(0, o)], bulges: [...n.slice(o), ...n.slice(0, o)] };
}
function Ko(e, t, n) {
  return e.kind !== t.kind ? !1 : e.kind === "circle" && t.kind === "circle" ? Jn(e.center, t.center, n) && Math.abs(e.radius - t.radius) <= n : e.kind !== "outline" || t.kind !== "outline" || e.points.length !== t.points.length ? !1 : e.points.every((o, s) => Jn(o, t.points[s], n) && Math.abs((e.bulges[s] ?? 0) - (t.bulges[s] ?? 0)) <= 1e-6);
}
function Pl(e) {
  if (e.kind === "circle")
    return Array.from({ length: 64 }, (o, s) => [e.center[0] + e.radius * Math.cos(s * Math.PI / 32), e.center[1] + e.radius * Math.sin(s * Math.PI / 32)]);
  const t = [], n = e.points.length;
  for (let o = 0; o < n; o++) {
    const s = e.points[o], r = e.points[(o + 1) % n], i = e.bulges[o] ?? 0;
    if (t.push(s), !i)
      continue;
    const a = 4 * Math.atan(i), c = Math.hypot(r[0] - s[0], r[1] - s[1]), u = c / (2 * Math.sin(Math.abs(a) / 2)), f = [(s[0] + r[0]) / 2, (s[1] + r[1]) / 2], l = -(r[1] - s[1]) / c, h = (r[0] - s[0]) / c, d = u * Math.cos(Math.abs(a) / 2) * Math.sign(a), p = [f[0] + l * d, f[1] + h * d], m = Math.atan2(s[1] - p[1], s[0] - p[0]);
    for (let g = 1; g < 16; g++) {
      const b = m + a * g / 16;
      t.push([p[0] + u * Math.cos(b), p[1] + u * Math.sin(b)]);
    }
  }
  return t;
}
function Om(e, t) {
  let n = !1;
  for (let o = 0, s = t.length - 1; o < t.length; s = o++) {
    const r = t[o], i = t[s];
    r[1] > e[1] != i[1] > e[1] && e[0] < (i[0] - r[0]) * (e[1] - r[1]) / (i[1] - r[1]) + r[0] && (n = !n);
  }
  return n;
}
function Ba(e, t) {
  if (e.kind === "circle")
    return [...e.center];
  const n = Pl(Ds(e));
  let o = 0, s = -1;
  for (let u = 0; u < n.length; u++) {
    const f = n[u], l = n[(u + 1) % n.length], h = Math.hypot(l[0] - f[0], l[1] - f[1]);
    h > s && (s = h, o = u);
  }
  const r = n[o], i = n[(o + 1) % n.length], a = s, c = Math.max(t * 100, Math.min(a * 0.01, 0.01));
  return [(r[0] + i[0]) / 2 - (i[1] - r[1]) / a * c, (r[1] + i[1]) / 2 + (i[0] - r[0]) / a * c];
}
const Dr = (e, t) => t.kind === "circle" ? Math.hypot(e[0] - t.center[0], e[1] - t.center[1]) < t.radius : Om(e, Pl(t)), Ua = (e, t) => t.some((n) => Dr(e, n.outer) && !n.inner.some((o) => Dr(e, o)));
function _l(e, t, n, o, s) {
  const { topology: r } = e, i = (f) => [me(f, n), me(f, o)], a = [], c = [];
  for (const f of e.faceEdges[t]) {
    const l = r.edges[f], h = l.points;
    if (l.curve === "circle" && l.center && l.radius !== void 0) {
      if (l.closed) {
        c.push({ kind: "circle", center: i(l.center), radius: l.radius });
        continue;
      }
      const d = i(l.center), p = i(h[0]), m = i(h[h.length - 1]), g = i(h[Math.floor(h.length / 2)]), b = (A) => Math.atan2(A[1] - d[1], A[0] - d[0]), M = (A) => (A % (2 * Math.PI) + 2 * Math.PI) % (2 * Math.PI), x = M(b(m) - b(p)), y = M(b(g) - b(p)) < x ? x : -(2 * Math.PI - x);
      a.push({ a: p, b: m, bulge: Math.tan(y / 4) });
    } else if (Fs(l))
      a.push({ a: i(h[0]), b: i(h[h.length - 1]), bulge: 0 });
    else
      throw new Error(v`its section holds a ${l.curve} curve, which an outline cannot hold`);
  }
  const u = /* @__PURE__ */ new Set();
  for (let f = 0; f < a.length; f++) {
    if (u.has(f))
      continue;
    u.add(f);
    const l = [a[f].a], h = [a[f].bulge];
    let d = a[f].b;
    for (let p = 0; p < a.length && !Jn(d, l[0], s * 100); p++) {
      let m = -1, g = !1;
      for (let M = 0; M < a.length && m < 0; M++)
        u.has(M) || (Jn(a[M].a, d, s * 100) ? m = M : Jn(a[M].b, d, s * 100) && (m = M, g = !0));
      if (m < 0)
        throw new Error(v("its section does not close"));
      u.add(m);
      const b = a[m];
      l.push(g ? b.b : b.a), h.push(g ? -b.bulge : b.bulge), d = g ? b.a : b.b;
    }
    if (!Jn(d, l[0], s * 100))
      throw new Error(v("its section does not close"));
    c.push(Ds({ kind: "outline", points: l, bulges: h }));
  }
  return c;
}
function Wo(e, t, n, o, s) {
  let r;
  if (t.kind === "circle")
    r = e.profile.translate(e.profile.circle(t.radius), t.center);
  else {
    const i = Ds(t), a = i.points, c = a.length, u = [];
    for (let f = 0; f < c; f++) {
      const l = a[f], h = a[(f + 1) % c], d = i.bulges[f] ?? 0;
      if (!d) {
        u.push({ kind: "line", to: h });
        continue;
      }
      const p = 4 * Math.atan(d), m = Math.hypot(h[0] - l[0], h[1] - l[1]), g = m / (2 * Math.sin(Math.abs(p) / 2)), b = [(l[0] + h[0]) / 2, (l[1] + h[1]) / 2], M = -(h[1] - l[1]) / m, x = (h[0] - l[0]) / m, w = g * Math.cos(Math.abs(p) / 2) * Math.sign(p), y = [b[0] + M * w, b[1] + x * w], A = Math.atan2(l[1] - y[1], l[0] - y[0]) + p / 2;
      u.push({ kind: "arc", via: [y[0] + g * Math.cos(A), y[1] + g * Math.sin(A)], to: h });
    }
    r = e.profile.path(a[0], u);
  }
  return ln(e, e.extrude(r, s), Ne(n.d, o), n.u, n.v, n.d);
}
function Fm(e, t, n) {
  let o = t;
  const s = [];
  for (let r = 0; r < 12; r++) {
    const i = Cn(e, o), { topology: a, tol: c } = i, u = e.volume(o);
    let f = !1;
    for (const l of a.faces) {
      if (l.surface !== "plane" || Math.abs(me(l.normal, n)) > 1e-6)
        continue;
      const h = ht(l.normal), d = me(l.point, h), p = /* @__PURE__ */ new Set();
      for (const $ of i.faceEdges[l.index])
        for (const E of a.edges[$].faces)
          E !== l.index && p.add(E);
      if (!p.size)
        continue;
      const m = [...p];
      if (!m.every(($) => {
        const E = a.faces[$];
        return E.surface === "plane" ? Math.abs(me(E.normal, h)) < 1e-6 : E.surface === "cylinder" && E.axis ? St(E.axis.direction, h, 1e-6) : !1;
      }))
        continue;
      const b = m.map(($) => Es(i, $, [0, 0, 0], h)), M = b.every(([$, E]) => $ >= d - c * 10 && E > d + c * 10), x = !M && b.every(([$, E]) => E <= d + c * 10 && $ < d - c * 10);
      if (!M && !x)
        continue;
      const { u: w, v: y } = Cl(i, h);
      let A;
      try {
        A = _l(i, l.index, w, y, c);
      } catch {
        continue;
      }
      if (A.length !== 1)
        continue;
      const S = A[0];
      if (M) {
        const $ = Math.min(...b.map(([, T]) => T)), E = $ - d;
        if (!(E > c * 10))
          continue;
        try {
          const T = Wo(e, S, { d: h, u: w, v: y }, d, E), N = Wo(e, S, { d: h, u: w, v: y }, d, E + Ve), C = e.union(o, T);
          if (!Ot(e, e.subtract(C, N), o).same)
            continue;
          o = C, s.push({ kind: "pocket", frame: { d: h, u: w, v: y }, loop: S, from: $, distance: E }), f = !0;
          break;
        } catch (T) {
          if (De(T))
            throw T;
          continue;
        }
      } else {
        const $ = Math.max(...b.map(([N]) => N)), E = d - $;
        if (!(E > c * 10))
          continue;
        let T = 1 / 0;
        for (const N of a.edges)
          for (const C of N.points)
            T = Math.min(T, me(C, h));
        if ($ <= T + c * 10)
          continue;
        try {
          const N = Wo(e, S, { d: h, u: w, v: y }, $, E);
          if (e.volume(N) >= 0.5 * u)
            continue;
          const C = Wo(e, S, { d: h, u: w, v: y }, $, E + Ve), R = e.subtract(o, C);
          if (!Ot(e, e.union(R, N), o).same)
            continue;
          o = R, s.push({ kind: "boss", frame: { d: h, u: w, v: y }, loop: S, from: $, distance: E }), f = !0;
          break;
        } catch (N) {
          if (De(N))
            throw N;
          continue;
        }
      }
    }
    if (!f)
      break;
  }
  return { base: o, features: s };
}
function Dm(e, t, n, o, s, r, i) {
  const [, a] = e.splitByPlane(t, n, r), c = Cn(e, a), { topology: u } = c, f = [];
  for (const l of u.faces) {
    if (l.surface !== "plane" || me(l.normal, n) < 1 - 1e-9 || Math.abs(me(l.point, n) - r) > i * 10)
      continue;
    const h = _l(c, l.index, o, s, i);
    h.length && (h.sort((d, p) => Math.abs(Ss(p)) - Math.abs(Ss(d))), f.push({ outer: h[0], inner: h.slice(1) }));
  }
  return f;
}
function er(e, t, n) {
  return e.topology.faces.map((o) => n.has(o.index) ? "wall" : o.surface === "plane" ? St(o.normal, t, 1e-7) ? "cap" : Math.abs(me(o.normal, t)) < 1e-7 ? "wall" : "blend" : (o.surface === "cylinder" || o.surface === "extrusion") && o.axis && St(o.axis.direction, t, 1e-7) ? "wall" : o.surface === "cylinder" ? "blend" : "other");
}
function Rm(e) {
  const t = [], n = (o) => {
    const s = Tl(o);
    t.some((r) => St(r, s, 1e-7)) || t.push(s);
  };
  for (const o of e.topology.faces)
    o.surface === "plane" && n(o.normal);
  for (const o of e.topology.faces)
    o.surface === "cylinder" && o.axis && n(o.axis.direction);
  return t.slice(0, 24);
}
function Ga(e, t, n) {
  const o = [];
  return e.topology.faces.forEach((s, r) => {
    if (n[r] === "cap") {
      const i = me(s.point, t);
      o.some((a) => Math.abs(a - i) <= e.tol * 10) || o.push(i);
    }
  }), o.sort((s, r) => s - r);
}
function Cl(e, t) {
  const n = [[1, 0, 0], [0, 1, 0], [0, 0, 1]], o = n.findIndex((i) => St(i, t, 1e-9));
  if (o >= 0) {
    const i = n[(o + 1) % 3];
    return { u: i, v: lt(t, i) };
  }
  let s;
  for (const i of e.topology.faces)
    i.surface === "plane" && Math.abs(me(i.normal, t)) < 1e-7 && (!s || i.area > s.area) && (s = i);
  const r = s ? ht(lt(s.normal, t)) : Gn(t);
  return { u: r, v: lt(t, r) };
}
function Ol(e, t) {
  let n = t.slice(0, 36);
  for (let o = 2; e.used.has(n); o++)
    n = `${t.slice(0, 32)}_${o}`;
  return e.used.add(n), n;
}
function un(e, t, n) {
  const o = Ol(e, t);
  return e.parameters[o] = { expression: lo(n), unit: "mm" }, o;
}
function ja(e, t, n) {
  const o = Math.abs(n - Math.round(n * 10) / 10) < 1e-3 ? Math.round(n * 10) / 10 : n, s = Ol(e, t);
  return e.parameters[s] = { expression: `${ce(o)} deg`, unit: "deg" }, s;
}
function zm(e, t) {
  const n = (o) => {
    if (o.kind === "circle")
      return { kind: "circle", id: fe(), center: [o.center[0], t ? -o.center[1] : o.center[1]], radius: o.radius, segments: 64 };
    const s = o.points.map((a) => [a[0], t ? -a[1] : a[1]]), r = o.bulges.map((a) => t ? -a : a), i = Ds({ kind: "outline", points: s, bulges: r });
    return { kind: "outline", id: fe(), points: i.points.map((a) => [a[0], a[1]]), bulges: [...i.bulges] };
  };
  return e.length === 1 ? n(e[0]) : { kind: "region", id: fe(), loops: e.map(n) };
}
function Nn(e, t, n, o, s, r, i, a = !1) {
  const c = fe(), u = fe(), { d: f, u: l, v: h } = s, d = zm(o, a);
  e.sketches[c] = { version: 1, id: c, name: t, plane: "XY", profile: d };
  const p = a ? Ne(f, -1) : f, m = a ? Ne(h, -1) : h;
  return e.nodes[u] = { id: u, name: t, color: n, transform: bi(Ne(f, r), l, m, p), kind: "extrusion", featureVersion: 1, sketchId: c, distance: i, symmetric: !1 }, u;
}
function vn(e, t, n, o, s) {
  if (s.length === 1)
    return s[0];
  const r = fe();
  return e.nodes[r] = { id: r, name: t, color: n, transform: Ke(), kind: "boolean", operation: o, inputs: s }, r;
}
function Lm(e, t, n, o, s, r) {
  const i = fe(), a = fe(), c = Gn(o.dir), u = lt(o.dir, c);
  return e.sketches[i] = { version: 1, id: i, name: t, plane: "XY", profile: { kind: "circle", id: fe(), radius: s, segments: 64 } }, e.nodes[a] = { id: a, name: t, color: n, transform: bi(pe(o.mouth, Ne(o.dir, Ve)), c, u, o.dir), kind: "extrusion", featureVersion: 1, sketchId: i, distance: r, symmetric: !1 }, a;
}
function Va(e, t, n, o, s, r, i, a, c, u, f) {
  const l = s === "tip" ? -0.02 : -0.1;
  let h = s === "tip" ? e.drillTipSketch : e.countersinkSketch;
  h || (h = fe(), e.sketches[h] = { version: 1, id: h, name: s === "tip" ? v("Drill point cone") : v("Countersink cone"), plane: "XZ", profile: { kind: "outline", id: fe(), points: [[0, l], [1, l], [1, 0], [0, 1]], bulges: [0, 0, 0, 0] } }, s === "tip" ? e.drillTipSketch = h : e.countersinkSketch = h);
  const d = fe(), p = Gn(o.dir), m = lt(o.dir, p), g = { ...bi(r, p, m, o.dir), scale: [i, i, a] };
  e.nodes[d] = { id: d, name: t, color: n, transform: g, kind: "revolution", featureVersion: 1, sketchId: h, angle: 360, axisOffset: 0 };
  const b = `(${c} / 2) / (1 mm)`, M = `(${c} / (2 * tan(${u} / 2))) / (1 mm)`;
  return e.bindings.push({ nodeId: d, property: "scaleX", expression: b }, { nodeId: d, property: "scaleY", expression: b }, { nodeId: d, property: "scaleZ", expression: M }), f && ["positionX", "positionY", "positionZ"].forEach((x, w) => {
    Math.abs(o.dir[w]) > 1e-12 && e.bindings.push({ nodeId: d, property: x, expression: `${lo(o.mouth[w])} + ${ce(o.dir[w])} * ${f}` });
  }), d;
}
function en(e) {
  if (e.kind === "circle")
    return v`circle Ø${ce(e.radius * 2)} mm`;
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
      return v`rectangle ${ce(Math.hypot(...o[0]))} × ${ce(Math.hypot(...o[1]))} mm`;
  }
  return n ? v`outline of ${t - n} straight sides and ${n} arcs` : v`outline of ${t} sides`;
}
function Bm(e) {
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
function Um(e, t, n, o, s, r, i) {
  const a = Cn(e, t), c = a.topology.faces.length, u = [], f = (L, j) => {
    const oe = fe();
    return { root: oe, nodes: { [oe]: { id: oe, name: n, color: o, transform: Ke(), kind: "exact-body", bodyVersion: 1, ...At(e, t, n) } }, sketches: {}, parameters: {}, bindings: [], features: [{ body: n, kind: "imported", label: v("the whole body, as imported"), parameters: [], outcome: "imported", reason: L }], body: { name: n, outcome: "imported", faces: c, leftover: c, reason: L, ...j ? { difference: j } : {} }, exactFeatures: [] };
  };
  if (c > Or)
    return f(v`it has ${c} faces; features are recognised in parts of up to ${Or}`);
  const l = (L) => i + L, h = performance.now() + Am, d = [], p = [], m = [];
  for (const L of Il(a))
    try {
      m.push({ hole: L, fill: yi(e, L), cutter: L.plain && !L.rims.length ? Nl(e, L) : wi(e, L) });
    } catch (j) {
      if (De(j))
        throw j;
      p.push({ hole: L, reason: j instanceof Error ? j.message : String(j) });
    }
  const g = (L) => {
    try {
      return Ot(e, e.subtract(e.union(t, ...L.map((j) => j.fill)), ...L.map((j) => j.cutter)), t).same;
    } catch (j) {
      if (De(j))
        throw j;
      return !1;
    }
  };
  if (m.length && g(m))
    d.push(...m);
  else
    for (const L of m) {
      if (performance.now() > h) {
        p.push({ hole: L.hole, reason: v("not checked: the time for recognising this body ran out") });
        continue;
      }
      g([L]) ? d.push(L) : p.push({ hole: L.hole, reason: v("cutting it again does not give the imported shape (something else lies along its line)") });
    }
  let b = t;
  if (d.length)
    try {
      b = e.union(t, ...d.map((L) => L.fill));
    } catch (L) {
      if (De(L))
        throw L;
      d.length = 0, b = t;
    }
  const M = d.length ? Cn(e, b) : a;
  let x, w = v("no flat faces to extrude from"), y = [], A = b, S = [];
  const $ = Rm(M).map((L) => {
    const j = er(M, L, /* @__PURE__ */ new Set());
    return { d: L, roles: j, others: j.filter((oe) => oe === "other").length, blends: j.filter((oe) => oe === "blend").length, levels: Ga(M, L, j).length };
  }).sort((L, j) => L.others - j.others || L.blends - j.blends || L.levels - j.levels);
  for (const L of $.slice(0, 4)) {
    const j = Fm(e, b, L.d), oe = j.features.length ? j.base : b, se = j.features.length ? Cn(e, oe) : M, le = j.features.length ? er(se, L.d, /* @__PURE__ */ new Set()) : L.roles, we = le.filter((ae) => ae === "other").length;
    if (we) {
      w = v`${we} of its faces are neither flat nor cylinders along one direction`;
      continue;
    }
    const Pe = [];
    let We = 0;
    if (le.forEach((ae, Ae) => {
      if (ae !== "blend")
        return;
      const Oe = Cm(se, Ae);
      Oe ? Pe.push(Oe) : We++;
    }), We) {
      w = v`${We} of its faces are curved or sloped in a way not recognised (not a fillet or chamfer of a straight edge between two flat faces)`;
      continue;
    }
    let et = oe;
    if (Pe.length)
      try {
        const ae = Pe.filter((Oe) => Oe.convex).map((Oe) => La(e, Oe)), Ae = Pe.filter((Oe) => !Oe.convex).map((Oe) => La(e, Oe));
        ae.length && (et = e.union(et, ...ae)), Ae.length && (et = e.subtract(et, ...Ae));
      } catch (ae) {
        if (De(ae))
          throw ae;
        w = v`its fillets and chamfers could not be filled to sharp edges: ${ae instanceof Error ? ae.message : String(ae)}`;
        continue;
      }
    const ot = Pe.length ? Cn(e, et) : se, Z = er(ot, L.d, /* @__PURE__ */ new Set()), J = Z.filter((ae) => ae !== "cap" && ae !== "wall").length;
    if (J) {
      w = v`${J} of its faces remain after filling its fillets and chamfers (corners where roundings meet)`;
      continue;
    }
    const ue = Ga(ot, L.d, Z);
    if (ue.length < 2) {
      w = v("it has no flat faces across the direction to extrude along");
      continue;
    }
    if (ue.length - 1 > Oa) {
      w = v`it has ${ue.length - 1} levels; at most ${Oa} are recognised`;
      continue;
    }
    const { u: he, v: Ee } = Cl(ot, L.d);
    try {
      const ae = ue.slice(0, -1).map((Ae, Oe) => Dm(e, et, L.d, he, Ee, (Ae + ue[Oe + 1]) / 2, ot.tol));
      x = { d: L.d, u: he, v: Ee, levels: ue, slabs: ae }, y = Pe, A = et, S = j.features;
      break;
    } catch (ae) {
      if (De(ae))
        throw ae;
      w = ae instanceof Error ? ae.message : String(ae);
    }
  }
  const E = { nodes: {}, sketches: {}, parameters: {}, bindings: [], used: r }, T = Math.max(a.tol * 100, 1e-5);
  let N, C = [];
  if (x)
    try {
      const L = Gm(E, x, n, o, T, l), j = s.lower(Do(E, L.root), L.root, !1), oe = Ot(e, j, A);
      oe.same ? (N = L.root, C = L.features.map((se) => ({ ...se, body: n }))) : w = v`its outlines rebuilt differ from it (volume ${oe.volume.toExponential(1)}, box ${ce(oe.box)} mm)`;
    } catch (L) {
      if (De(L))
        throw L;
      w = L instanceof Error ? L.message : String(L);
    }
  let R = [], O = [];
  if (N && y.length)
    try {
      const L = jm(e, E, N, y, n, o, s, l, T);
      N = L.root, R = L.ids, O = L.features;
    } catch (L) {
      if (De(L))
        throw L;
      w = v`its fillets and chamfers could not be placed on the rebuilt edges: ${L instanceof Error ? L.message : String(L)}`, N = void 0, C = [], R = [];
    }
  if (N && S.length) {
    let L = C.filter((oe) => oe.kind === "boss").length, j = C.filter((oe) => oe.kind === "pocket").length;
    for (let oe = S.length - 1; oe >= 0; oe--) {
      const se = S[oe];
      if (se.kind === "boss") {
        L++;
        const le = un(E, l(`boss${L}_height`), se.distance), we = Nn(E, `${v("Boss")} ${L}`, o, [se.loop], se.frame, se.from, le);
        N = vn(E, v("Base and bosses"), o, "union", [N, we]), C.push({ body: n, kind: "boss", label: v`${en(se.loop)}, ${ce(se.distance)} mm high, from ${ce(se.from)} mm`, parameters: [le], outcome: "rebuilt" });
      } else {
        j++;
        const le = un(E, l(`pocket${j}_depth`), se.distance), we = Nn(E, `${v("Pocket")} ${j}`, o, [se.loop], se.frame, se.from + Ve, `${le} + ${lo(Ve)}`, !0);
        N = vn(E, v("Pockets and cut-outs"), o, "subtract", [N, we]), C.push({ body: n, kind: "pocket", label: v`${en(se.loop)}, ${ce(se.distance)} mm deep, from the side`, parameters: [le], outcome: "rebuilt" });
      }
    }
  }
  const I = fe();
  if (!N) {
    for (const L of Object.keys(E.nodes))
      delete E.nodes[L];
    for (const L of Object.keys(E.sketches))
      delete E.sketches[L];
    for (const L of Object.keys(E.parameters))
      delete E.parameters[L], r.delete(L);
    E.bindings.length = 0, E.drillTipSketch = void 0, E.countersinkSketch = void 0, E.nodes[I] = { id: I, name: d.length ? v`${n} (imported shape, holes filled)` : v`${n} (imported shape)`, color: o, transform: Ke(), kind: "exact-body", bodyVersion: 1, ...At(e, b, n) }, N = I;
  }
  const k = { nodes: new Set(Object.keys(E.nodes)), sketches: new Set(Object.keys(E.sketches)), parameters: new Set(Object.keys(E.parameters)), bindings: E.bindings.length };
  let _ = Rr(e, E, d.map((L) => L.hole), p, n, o, l), P = !1, F = _.cutters.length ? vn(E, n, o, "subtract", [N, ..._.cutters]) : N;
  if (_.rims.length)
    try {
      const L = Fl(e, E, F, _.rims, n, o, s, T);
      F = L.root, R = [...R, ...L.ids];
    } catch (L) {
      if (De(L))
        throw L;
      for (const j of Object.keys(E.nodes))
        k.nodes.has(j) || delete E.nodes[j];
      for (const j of Object.keys(E.sketches))
        k.sketches.has(j) || delete E.sketches[j];
      for (const j of Object.keys(E.parameters))
        k.parameters.has(j) || (delete E.parameters[j], r.delete(j));
      E.bindings.length = k.bindings, E.drillTipSketch = void 0, E.countersinkSketch = void 0, _ = Rr(e, E, d.map((j) => j.hole), p, n, o, l, !0), P = !0, F = _.cutters.length ? vn(E, n, o, "subtract", [N, ..._.cutters]) : N;
    }
  const D = _.features;
  F === N && E.nodes[F] && (E.nodes[F] = { ...E.nodes[F], name: n });
  const B = (L) => Ot(e, s.lower(Do(E, L), L, !1), t);
  let H;
  try {
    H = B(F);
  } catch (L) {
    if (De(L))
      throw L;
    const j = v`the rebuilt part could not be built: ${L instanceof Error ? L.message : String(L)}`;
    return N !== I && d.length ? Xa(e, t, b, n, o, s, r, i, d, p, a, j) : f(j);
  }
  const V = (L) => ({ volume: L.volume, box: L.box, mismatch: L.mismatch });
  if (!H.same)
    return N !== I && d.length ? Xa(e, t, b, n, o, s, r, i, d, p, a, v("the rebuilt outline did not hold together with the holes")) : f(v`the rebuilt part differs from the imported one (volume ${H.volume.toExponential(1)}, box ${ce(H.box)} mm)`, V(H));
  const G = N !== I;
  E.nodes[F] && (E.nodes[F] = { ...E.nodes[F], name: n }), u.push(...G ? C : [{ body: n, kind: "imported", label: v("the body without its holes, as imported"), parameters: [], outcome: "imported", reason: w }], ...O, ...D);
  const q = [...d.map((L) => L.hole).filter((L) => !L.plain || P && L.rims.length), ...p.map((L) => L.hole)], Q = G ? q.reduce((L, j) => L + j.faces.length, 0) : Math.max(0, c - d.reduce((L, j) => L + j.hole.faces.length, 0)), ne = G && !p.length && D.every((L) => L.outcome === "rebuilt") ? "rebuilt" : d.length || G ? "partial" : "imported";
  if (ne === "imported")
    return f(w, V(H));
  const ye = G ? ne === "partial" ? v`holes kept as the imported shape: ${q.length}` : void 0 : w;
  return { root: F, nodes: E.nodes, sketches: E.sketches, parameters: E.parameters, bindings: E.bindings, features: u, body: { name: n, outcome: ne, faces: c, leftover: Q, ...ye ? { reason: ye } : {}, difference: V(H) }, exactFeatures: R };
}
function Xa(e, t, n, o, s, r, i, a, c, u, f, l) {
  const h = { nodes: {}, sketches: {}, parameters: {}, bindings: [], used: i }, d = fe();
  h.nodes[d] = { id: d, name: v`${o} (imported shape, holes filled)`, color: s, transform: Ke(), kind: "exact-body", bodyVersion: 1, ...At(e, n, o) };
  const p = Rr(e, h, c.map((y) => y.hole), u, o, s, (y) => a + y), m = p.cutters, g = [{ body: o, kind: "imported", label: v("the body without its holes, as imported"), parameters: [], outcome: "imported", reason: l }, ...p.features];
  let b = vn(h, o, s, "subtract", [d, ...m]), M = [];
  if (p.rims.length)
    try {
      const y = Fl(e, h, b, p.rims, o, s, r, Math.max(f.tol * 100, 1e-5));
      b = y.root, M = y.ids;
    } catch (y) {
      if (De(y))
        throw y;
    }
  let x;
  try {
    x = Ot(e, r.lower(Do(h, b), b, !1), t);
  } catch (y) {
    if (De(y))
      throw y;
    const A = y instanceof Error ? y.message : String(y);
    l.includes(A) || (l = v`${l}; with its holes cut again: ${A}`);
  }
  const w = f.topology.faces.length;
  if (!x?.same) {
    for (const A of Object.keys(h.parameters))
      i.delete(A);
    const y = fe();
    return { root: y, nodes: { [y]: { id: y, name: o, color: s, transform: Ke(), kind: "exact-body", bodyVersion: 1, ...At(e, t, o) } }, sketches: {}, parameters: {}, bindings: [], features: [{ body: o, kind: "imported", label: v("the whole body, as imported"), parameters: [], outcome: "imported", reason: l }], body: { name: o, outcome: "imported", faces: w, leftover: w, reason: l }, exactFeatures: [] };
  }
  return h.nodes[b] = { ...h.nodes[b], name: o }, { root: b, nodes: h.nodes, sketches: h.sketches, parameters: h.parameters, bindings: h.bindings, features: g, body: { name: o, outcome: "partial", faces: w, leftover: Math.max(0, w - c.reduce((y, A) => y + A.hole.faces.length, 0)), reason: l, difference: { volume: x.volume, box: x.box, mismatch: x.mismatch } }, exactFeatures: M };
}
function Fl(e, t, n, o, s, r, i, a) {
  const c = /* @__PURE__ */ new Map();
  for (const { hole: l, rims: h } of o)
    for (const d of h)
      c.set(d.parameter, [...c.get(d.parameter) ?? [], { hole: l, at: d.at }]);
  let u = n;
  const f = [];
  for (const [l, h] of c) {
    const d = e.topology(i.lower(Do(t, u), u, !0)), p = [];
    for (const { hole: b, at: M } of h) {
      const x = M === "mouth" ? b.mouth : Mt(b.mouth, Ne(b.dir, b.length)), w = M === "mouth" ? b.core[0].r0 : b.core[b.core.length - 1].r0, y = d.edges.filter((A) => A.curve === "circle" && A.center && A.radius !== void 0 && Math.abs(A.radius - w) <= a * 10 && Xe(pe(A.center, x)) <= a * 10);
      if (!y.length)
        throw new Error(v`the edge of a ${"chamfer"} was not found on the rebuilt part`);
      for (const A of y) {
        const S = Wr(d, A.index);
        if (!S.reference)
          throw new Error(v`an edge of a ${"chamfer"} has no stable name on the rebuilt part`);
        p.push(S.reference);
      }
    }
    const m = fe(), g = Number(t.parameters[l].expression.replace(/ mm$/, ""));
    t.nodes[m] = { id: m, name: v`Chamfer ${ce(g)} mm`, color: r, transform: Ke(), kind: "exact-feature", featureVersion: 1, source: u, operation: "chamfer", size: l, edges: { references: p } }, u = m, f.push(m);
  }
  return { root: u, ids: f };
}
function Rr(e, t, n, o, s, r, i, a = !1) {
  const c = /* @__PURE__ */ new Map();
  for (const d of n) {
    const p = _m(d);
    c.set(p, [...c.get(p) ?? [], d]);
  }
  const u = [], f = [], l = [];
  let h = 0;
  for (const d of c.values()) {
    h++;
    const p = d[0], m = Ha(p, d.length);
    if (!p.plain || a && p.rims.length) {
      d.forEach((S, $) => {
        const E = fe(), T = v`Hole ${h}.${$ + 1} (imported shape)`;
        t.nodes[E] = { id: E, name: T, color: r, transform: Ke(), kind: "exact-body", bodyVersion: 1, ...At(e, wi(e, S), T) }, u.push(E);
      }), f.push({ body: s, kind: "hole", label: m, parameters: [], outcome: "imported", reason: p.plain ? v("its rim chamfers could not be placed on the rebuilt part") : p.tip ? v("a drill point is kept as the imported shape") : v("cones (countersinks) and holes that widen inward are kept as the imported shape") });
      continue;
    }
    const g = [], b = p.core.length;
    let M, x;
    p.countersink && (M = un(t, i(`hole${h}_cs_d`), p.countersink.radius * 2), x = ja(t, i(`hole${h}_cs_angle`), p.countersink.angle), g.push(M, x));
    const w = p.core.map((S, $) => {
      const E = b === 1 ? "" : $ === 0 && b === 2 ? "_cb" : b > 2 ? `_${$ + 1}` : "", T = un(t, i(`hole${h}${E}_d`), S.r0 * 2);
      g.push(T);
      const N = $ === b - 1 && p.through ? void 0 : un(t, i(`hole${h}${E}_depth`), S.to);
      return N && g.push(N), { d: T, depth: N };
    });
    let y;
    p.drillTip && (y = ja(t, i(`hole${h}_tip_angle`), p.drillTip.angle), g.push(y)), d.forEach((S, $) => {
      const E = d.length > 1 ? `${v("Hole")} ${h}.${$ + 1}` : `${v("Hole")} ${h}`;
      if (kl(S).forEach((T, N) => {
        const { d: C, depth: R } = w[N];
        u.push(Lm(t, N === 0 && b > 1 ? `${E} ${v("counterbore")}` : E, r, S, `${C} / 2`, R ? `${R} + ${lo(Ve)}` : T.length));
      }), S.countersink && M && x) {
        const T = S.countersink.radius / Math.tan(S.countersink.angle * Math.PI / 360);
        u.push(Va(t, `${E} ${v("countersink")}`, r, S, "countersink", S.mouth, S.countersink.radius, T, M, x));
      }
      if (S.drillTip && y) {
        const T = w[w.length - 1];
        u.push(Va(t, `${E} ${v("drill point")}`, r, S, "tip", Mt(S.mouth, Ne(S.dir, S.drillTip.at)), S.drillTip.radius, S.drillTip.depth, T.d, y, T.depth));
      }
    });
    const A = /* @__PURE__ */ new Map();
    for (const S of p.rims) {
      const $ = S.size.toFixed(5);
      if (!A.has($)) {
        const E = un(t, i(`hole${h}_chamfer${A.size ? `_${A.size + 1}` : ""}`), S.size);
        A.set($, E), g.push(E);
      }
    }
    if (p.rims.length)
      for (const S of d)
        l.push({ hole: S, rims: S.rims.map(($) => ({ ...$, parameter: A.get($.size.toFixed(5)) })) });
    f.push({ body: s, kind: "hole", label: m, parameters: g, outcome: "rebuilt" });
  }
  for (const { hole: d, reason: p } of o)
    f.push({ body: s, kind: "hole", label: Ha(d, 1), parameters: [], outcome: "imported", reason: p });
  return { cutters: u, features: f, rims: l };
}
function Ha(e, t) {
  const n = t > 1 ? `${t} × ` : "", o = e.through ? v("through") : v`${ce(e.drillTip ? e.drillTip.at : e.length)} mm deep`, s = e.rims.length ? v`, rim chamfered ${[...new Set(e.rims.map((c) => ce(c.size)))].join("/")} mm` : "";
  if (e.plain) {
    const c = e.core[e.core.length - 1], u = e.core[0], f = e.countersink ? v`, countersunk Ø${ce(e.countersink.radius * 2)} mm` : "", l = e.drillTip ? v`, with a drill point` : "";
    return e.core.length === 2 ? v`${n}Ø${ce(c.r0 * 2)} mm, ${o}, counterbore Ø${ce(u.r0 * 2)} mm × ${ce(u.to)} mm` + f + s + l : e.core.length === 1 ? v`${n}Ø${ce(c.r0 * 2)} mm, ${o}` + f + s + l : v`${n}stepped hole Ø${e.core.map((h) => ce(h.r0 * 2)).join("/")} mm, ${o}` + f + s + l;
  }
  const r = e.segments[0], i = e.segments.find((c) => c.kind === "cylinder") ?? r, a = e.segments.filter((c) => c.kind === "cylinder");
  if (e.tip && a.length && e.segments.slice(0, -1).every((c) => c.kind === "cylinder")) {
    const c = v`${ce(a[a.length - 1].to)} mm deep`;
    return a.length === 1 ? v`${n}Ø${ce(a[0].r0 * 2)} mm, ${c}, with a drill point` : v`${n}Ø${a.map((u) => ce(u.r0 * 2)).join("/")} mm, ${c}, with a drill point`;
  }
  return r.kind === "cone" ? v`${n}Ø${ce(i.r0 * 2)} mm, ${o}, countersunk Ø${ce(Math.max(r.r0, r.r1) * 2)} mm` : v`${n}stepped hole Ø${e.segments.map((c) => ce(Math.max(c.r0, c.r1) * 2)).join("/")} mm, ${o}`;
}
function Do(e, t) {
  return {
    format: "brickwright-cad",
    version: Kr,
    units: "mm",
    id: "step-features",
    title: "step-features",
    nodes: { ...e.nodes },
    sketches: { ...e.sketches },
    roots: [t],
    ...Object.keys(e.parameters).length ? { parametric: { version: 1, parameters: { ...e.parameters }, bindings: [...e.bindings] } } : {}
  };
}
function Gm(e, t, n, o, s, r) {
  const { slabs: i, levels: a } = t, c = { d: t.d, u: t.u, v: t.v }, u = i.length, f = [];
  let l = 0, h = 0, d = -1;
  i.forEach((k, _) => k.forEach((P, F) => {
    const D = Math.abs(Ss(P.outer));
    D > d && (d = D, l = _, h = F);
  }));
  const p = i[l][h].outer, m = (k) => i[k].some((_) => Ko(_.outer, p, s));
  let g = l, b = l;
  for (; g > 0 && m(g - 1); )
    g--;
  for (; b < u - 1 && m(b + 1); )
    b++;
  const M = a[b + 1] - a[g], x = Nn(e, v("Base"), o, [p], c, a[g], M), w = Bm(p);
  f.push({ body: n, kind: "base", label: w.length ? v`${en(p)}, ${ce(M)} mm, rounded corners R${w.map(ce).join("/")} mm in the sketch` : v`${en(p)}, ${ce(M)} mm`, parameters: [], outcome: "rebuilt" });
  const y = i.map((k, _) => k.map((P) => _ >= g && _ <= b && Ko(P.outer, p, s))), A = [];
  let S = 0;
  i.forEach((k, _) => k.forEach((P, F) => {
    if (y[_][F])
      return;
    let D = _;
    y[_][F] = !0;
    for (let G = _ + 1; G < u; G++) {
      const q = i[G].findIndex((Q, ne) => !y[G][ne] && Ko(Q.outer, P.outer, s));
      if (q < 0)
        break;
      y[G][q] = !0, D = G;
    }
    S++;
    const B = a[D + 1] - a[_], H = un(e, r(`boss${S}_height`), B), V = Nn(e, `${v("Boss")} ${S}`, o, [P.outer], c, a[_], H);
    A.push({ id: V, outer: P.outer, slab: _ }), f.push({ body: n, kind: "boss", label: v`${en(P.outer)}, ${ce(B)} mm high, from ${ce(a[_])} mm`, parameters: [H], outcome: "rebuilt" });
  }));
  const $ = i.map((k) => k.map((_) => _.inner.map(() => !1))), E = [];
  let T = 0, N = 0;
  i.forEach((k, _) => k.forEach((P, F) => P.inner.forEach((D, B) => {
    if ($[_][F][B])
      return;
    $[_][F][B] = !0;
    const H = (se) => {
      for (let le = 0; le < i[se].length; le++) {
        const we = i[se][le].inner.findIndex((Pe, We) => !$[se][le][We] && Ko(Pe, D, s));
        if (we >= 0)
          return [le, we];
      }
    };
    let V = _;
    for (let se = _ + 1; se < u; se++) {
      const le = H(se);
      if (!le)
        break;
      $[se][le[0]][le[1]] = !0, V = se;
    }
    const G = Ba(D, s), q = V === u - 1 || !Ua(G, i[V + 1]), Q = _ === 0 || !Ua(G, i[_ - 1]);
    if (!q && !Q)
      throw new Error(v`a hollow inside it (${en(D)}) opens to no side`);
    const ne = a[_], ye = a[V + 1];
    if (q && Q) {
      N++, E.push({ id: Nn(e, `${v("Cut-out")} ${N}`, o, [D], c, ne - Ve, ye - ne + 2 * Ve), loop: D, slabs: [_, V] }), f.push({ body: n, kind: "cut-out", label: v`${en(D)}, through ${ce(ye - ne)} mm`, parameters: [], outcome: "rebuilt" });
      return;
    }
    T++;
    const L = ye - ne, j = un(e, r(`pocket${T}_depth`), L), oe = q ? Nn(e, `${v("Pocket")} ${T}`, o, [D], c, ye + Ve, `${j} + ${lo(Ve)}`, !0) : Nn(e, `${v("Pocket")} ${T}`, o, [D], c, ne - Ve, `${j} + ${lo(Ve)}`);
    E.push({ id: oe, loop: D, slabs: [_, V] }), f.push({ body: n, kind: "pocket", label: q ? v`${en(D)}, ${ce(L)} mm deep, from the top` : v`${en(D)}, ${ce(L)} mm deep, from the bottom`, parameters: [j], outcome: "rebuilt" });
  })));
  const C = (k) => E.some((_) => k.slab >= _.slabs[0] && k.slab <= _.slabs[1] + 1 && Dr(Ba(k.outer, s), _.loop)), R = A.filter((k) => !C(k)), O = A.filter((k) => C(k));
  let I = vn(e, v("Base and bosses"), o, "union", [x, ...R.map((k) => k.id)]);
  return E.length && (I = vn(e, v("Pockets and cut-outs"), o, "subtract", [I, ...E.map((k) => k.id)])), O.length && (I = vn(e, v("Bosses in pockets"), o, "union", [I, ...O.map((k) => k.id)])), { root: I, features: f };
}
function jm(e, t, n, o, s, r, i, a, c) {
  const u = /* @__PURE__ */ new Map();
  for (const m of o) {
    if (m.size2 !== void 0)
      throw new Error(v`a chamfer of two different distances (${ce(m.size)} and ${ce(m.size2)} mm)`);
    const g = `${m.kind}|${m.size.toFixed(5)}`;
    u.set(g, [...u.get(g) ?? [], m]);
  }
  let f = n;
  const l = [], h = [];
  let d = 0, p = 0;
  for (const m of u.values()) {
    const g = m[0], b = i.lower(Do(t, f), f, !0), M = e.topology(b), x = [];
    for (const S of m) {
      const $ = M.edges.filter((E) => {
        if (!Fs(E))
          return !1;
        const T = E.points[0], N = E.points[E.points.length - 1];
        if (!St(ht(pe(N, T)), S.dir, 1e-6))
          return !1;
        const C = (I) => Xe(jt(I, S.corner, S.dir));
        if (C(T) > c * 10 || C(N) > c * 10)
          return !1;
        const R = me(pe(T, S.corner), S.dir), O = me(pe(N, S.corner), S.dir);
        return Math.min(Math.max(R, O), S.s1) - Math.max(Math.min(R, O), S.s0) > c;
      });
      if (!$.length)
        throw new Error(v`the edge of a ${S.kind} was not found on the rebuilt part`);
      for (const E of $) {
        const T = Wr(M, E.index);
        if (!T.reference)
          throw new Error(v`an edge of a ${S.kind} has no stable name on the rebuilt part`);
        x.some((N) => JSON.stringify(N) === JSON.stringify(T.reference)) || x.push(T.reference);
      }
    }
    const w = g.kind === "fillet" ? ++d : ++p, y = un(t, a(g.kind === "fillet" ? `fillet${w}_r` : `chamfer${w}_d`), g.size), A = fe();
    t.nodes[A] = { id: A, name: g.kind === "fillet" ? v`Fillet R${ce(g.size)}` : v`Chamfer ${ce(g.size)} mm`, color: r, transform: Ke(), kind: "exact-feature", featureVersion: 1, source: f, operation: g.kind, size: y, edges: { references: x } }, f = A, l.push(A), h.push({ body: s, kind: g.kind, label: g.kind === "fillet" ? v`R${ce(g.size)} mm on ${x.length} edges` : v`${ce(g.size)} mm on ${x.length} edges`, parameters: [y], outcome: "rebuilt" });
  }
  return { root: f, ids: l, features: h };
}
function Dl(e, t, n, o, s = {}) {
  if (!(t instanceof Uint8Array) || !t.byteLength)
    throw new z("invalid-input", v("The STEP file is empty."));
  let r;
  s.progress?.({ phase: "read", done: 0, total: 1 });
  try {
    r = e.importStepBodies(t, { maxBodies: Ro });
  } catch (g) {
    throw fi(g);
  }
  const i = n.replace(/\.(step|stp)$/i, "") || "STEP body", a = r.bodies.length, c = new Set(s.usedParameters ?? []), u = { format: "brickwright-cad", version: Kr, units: "mm", id: fe(), title: i, nodes: {}, roots: [], sketches: {} }, f = {}, l = [], h = [], d = [], p = [], m = /* @__PURE__ */ new Set();
  return r.bodies.forEach(({ solid: g, name: b, color: M }, x) => {
    s.progress?.({ phase: "body", done: x, total: a });
    let w = Da(b) || (a > 1 ? `${i} ${x + 1}` : i);
    for (let $ = 2; m.has(w); $++)
      w = `${Da(b) || i} (${$})`;
    m.add(w);
    const y = a > 1 ? `b${x + 1}_` : "", A = km(M) ?? Im;
    let S;
    try {
      S = Um(e, g, w, A, o, c, y);
    } catch ($) {
      if (De($))
        throw $;
      const E = v`recognising its features failed in the kernel: ${$ instanceof Error ? $.message : String($)}`, T = fe(), N = e.topology(g).faces.length;
      S = { root: T, nodes: { [T]: { id: T, name: w, color: A, transform: Ke(), kind: "exact-body", bodyVersion: 1, ...At(e, g, w) } }, sketches: {}, parameters: {}, bindings: [], features: [{ body: w, kind: "imported", label: v("the whole body, as imported"), parameters: [], outcome: "imported", reason: E }], body: { name: w, outcome: "imported", faces: N, leftover: N, reason: E }, exactFeatures: [] };
    }
    Object.assign(u.nodes, S.nodes), Object.assign(u.sketches, S.sketches), Object.assign(f, S.parameters), l.push(...S.bindings), u.roots.push(S.root), h.push(...S.features), d.push(S.body), p.push(...S.exactFeatures);
  }), s.progress?.({ phase: "body", done: a, total: a }), Object.keys(f).length && (u.parametric = { version: 1, parameters: f, bindings: l }), { fragment: u, report: Rl(n, h, d), features: h, bodies: d, exactFeatures: p };
}
function Rl(e, t, n) {
  const o = n.filter((a) => a.outcome === "rebuilt").length, s = n.filter((a) => a.outcome === "partial").length, r = [v`Read ${e} into features: ${n.length} bodies, ${o} rebuilt from features, ${s} in part, ${n.length - o - s} as imported.`], i = { base: v("Base"), hole: v("Hole"), pocket: v("Pocket"), "cut-out": v("Cut-out"), boss: v("Boss"), fillet: v("Fillet"), chamfer: v("Chamfer"), imported: v("Imported shape") };
  for (const a of n) {
    const c = a.difference ? v` (volume ${Fa(a.difference.volume)}, box ${Fa(a.difference.box)} mm, difference ${Number.isNaN(a.difference.mismatch) ? "–" : ce(a.difference.mismatch)} mm³)` : "";
    r.push(a.outcome === "rebuilt" ? v`${a.name}: rebuilt from features, matching the imported solid${c}.` : a.outcome === "partial" ? v`${a.name}: in part; ${a.leftover} of ${a.faces} faces stay the imported shape (${a.reason ?? ""})${c}.` : v`${a.name}: imported as it is (${a.reason ?? ""}).`);
    for (const u of t.filter((f) => f.body === a.name)) {
      if (u.kind === "imported" && a.outcome === "imported")
        continue;
      const f = u.parameters.length ? v` · parameters ${u.parameters.join(", ")}` : "";
      r.push(u.outcome === "rebuilt" ? `  ${i[u.kind]}: ${u.label}${f}` : v`  ${i[u.kind]}: ${u.label}, kept as the imported shape (${u.reason ?? ""})`);
    }
  }
  return r;
}
function Vm(e, t) {
  return Il(Cn(e, t)).map((n) => ({ through: n.through, plain: n.plain, tip: n.tip, segments: n.segments, rims: n.rims, fill: yi(e, n), cutter: n.plain && !n.rims.length ? Nl(e, n) : wi(e, n) }));
}
const Xm = (e) => e && e.length === 3 && e.every((t) => Number.isFinite(t)) ? "#" + e.map((t) => Math.round(Math.min(1, Math.max(0, t)) * 255).toString(16).padStart(2, "0")).join("") : null, Hm = (e) => e?.replace(/[\u0000-\u001f\u007f]/g, " ").replace(/\s+/g, " ").trim().slice(0, 120) || "";
function zr(e, t, n) {
  if (!(t instanceof Uint8Array) || !t.byteLength)
    throw new z("invalid-input", v("The STEP file is empty."));
  if (t.byteLength > ls)
    throw new z("unsupported", v`The STEP file is larger than ${ls / 1048576} MiB.`);
  let o;
  try {
    o = e.importStepBodies(t, { maxBodies: Ro });
  } catch (a) {
    throw fi(a);
  }
  const s = n.replace(/\.(step|stp)$/i, "") || "STEP body", r = o.bodies.map(({ solid: a, name: c, color: u }, f) => {
    var g, b;
    const l = e.topology(a), h = e.bbox(a), d = e.massProperties(a), p = {}, m = {};
    for (const M of l.faces) {
      const x = p[g = M.surface] ?? (p[g] = { count: 0, areaMm2: 0 });
      x.count++, x.areaMm2 += M.area;
    }
    for (const M of l.edges) {
      const x = m[b = M.curve] ?? (m[b] = { count: 0, lengthMm: 0 });
      x.count++, x.lengthMm += M.length;
    }
    return {
      name: Hm(c) || (o.bodies.length > 1 ? `${s} ${f + 1}` : s),
      color: Xm(u),
      valid: e.isValid(a),
      solids: e.solidCount(a),
      volumeMm3: e.volume(a),
      areaMm2: e.area(a),
      bounds: { min: [...h.min], max: [...h.max] },
      centroid: [...d.centroid],
      principalMoments: [...d.principalMoments].sort((M, x) => M - x),
      faces: { total: l.faces.length, bySurface: p, smallestMm2: l.faces.length ? Math.min(...l.faces.map((M) => M.area)) : 0 },
      edges: {
        total: l.edges.length,
        byCurve: m,
        closed: l.edges.filter((M) => M.closed).length,
        free: l.edges.filter((M) => M.faces.length !== 2).length,
        shortestMm: l.edges.length ? Math.min(...l.edges.map((M) => M.length)) : 0
      }
    };
  }), i = new TextDecoder("latin1").decode(t.subarray(0, 64 * 1024));
  return {
    version: Fu,
    file: { name: n, bytes: t.byteLength, sha256: Hr(t), header: Du(i) },
    bodies: r,
    notes: [...o.notes],
    totals: { volumeMm3: r.reduce((a, c) => a + c.volumeMm3, 0), areaMm2: r.reduce((a, c) => a + c.areaMm2, 0), faces: r.reduce((a, c) => a + c.faces.total, 0), edges: r.reduce((a, c) => a + c.edges.total, 0) },
    disclaimer: v("Evidence from the exact kernel’s reading of the file: measures and topology as read, not a certificate of the design or of the exporting system.")
  };
}
const $t = (e, t = "kernel-failure") => {
  throw new z(t, e);
}, Ka = 64;
function zl(e, t, n = {}) {
  return e.scope(() => {
    const o = n.name ?? v("Freeform"), s = performance.now(), r = [], i = t.points.length, a = t.points[0]?.length ?? 0;
    (i < 2 || a < (t.closed ? 3 : 2)) && $t(v("A cage needs at least two rows and two columns of points (a tube three columns)."), "invalid-input");
    const c = sc(t);
    c.length > Ka && $t(v`The cage has ${c.length} pieces between its creases; at most ${Ka} are built.`, "unsupported");
    const u = [];
    let f = 0;
    const l = [0, 1, 2].map((x) => Math.max(...t.points.flat().map((w) => w[x])) - Math.min(...t.points.flat().map((w) => w[x]))), h = Math.max(1, ...l);
    for (const [x, w] of c.entries()) {
      const y = e.sheet.nurbs({ degrees: [3, 3], knots: [w.knots[0], w.knots[1]], points: w.points });
      co(e, `${o} ${x + 1}`, y);
      const A = e.sheet.nurbsOf(y, 0), S = w.knots[0], $ = w.knots[1];
      for (const E of [0, 0.25, 0.5, 0.75, 1])
        for (const T of [0, 0.3, 0.6, 1]) {
          const N = S[0] + (S[S.length - 1] - S[0]) * E, C = $[0] + ($[$.length - 1] - $[0]) * T, R = Si(w, N, C), O = Si({ knots: [A.knots[0], A.knots[1]], points: A.points }, A.knots[0][0] + (A.knots[0][A.knots[0].length - 1] - A.knots[0][0]) * E, A.knots[1][0] + (A.knots[1][A.knots[1].length - 1] - A.knots[1][0]) * T);
          f = Math.max(f, Math.hypot(R[0] - O[0], R[1] - O[1], R[2] - O[2]));
        }
      u.push(y);
    }
    f <= 1e-6 * h || $t(v`${o}: the kernel's surface lies ${f.toPrecision(3)} mm from the cage's. It was not used.`), r.push(v`${c.length} exact NURBS faces; each passes the kernel's checks, and its points lie within ${Math.max(f, 1e-12).toPrecision(2)} mm of the preview's surface.`);
    const d = 1e-4 * h;
    let p = e.sheet.stitch(u, { tolerance: d }), m;
    if (t.closed) {
      if (p.kind !== "sheet")
        return $t(v`${o}: the tube closed without its ends. It was not used.`);
      const x = p.sheet, w = e.sheet.topology(x), y = al(w);
      y.length !== 2 && $t(v`${o}: the surface has ${y.length} open loops where a tube has two (its ends). The cage may cross itself.`);
      const A = y.map((S) => e.sheet.fill([{ body: x, edgeIndices: S }], { tangent: !1 }));
      if (A.forEach((S, $) => {
        try {
          co(e, `${o} ${v("cap")} ${$ + 1}`, S);
        } catch (E) {
          if (!/parallel/i.test(String(E)))
            throw E;
        }
      }), p = e.sheet.stitch([x, ...A], { tolerance: d }), p.kind !== "solid")
        return $t(v`${o}: ${p.report.openEdges} edges stay open after its ends were filled, so it is not a solid. Its cage may cross itself.`);
      m = p.solid, r.push(v`Sewn into one closed solid: ${p.report.sewnEdges} edges sewn, none open, the widest gap ${p.report.maxGap.toPrecision(2)} mm; both ends filled.`);
    } else {
      if (p.kind !== "sheet")
        return $t(v`${o}: the sheet closed on itself. It was not used.`);
      const x = n.thickness ?? 2;
      Math.abs(x) >= 0.2 && Math.abs(x) <= 100 || $t(v("Thicken the sheet by 0.2 to 100 mm."), "invalid-input");
      const w = p.sheet, y = e.sheet.area(w), A = e.sheet.topology(w).edges.reduce((C, R) => C + (R.faces.length === 1 ? R.length : 0), 0);
      let S = !1;
      try {
        m = e.sheet.thicken(w, x);
      } catch (C) {
        if (!(C instanceof z))
          throw C;
        m = Km(e, t, x, o, d), S = !0;
      }
      const $ = e.volume(m), E = (e.area(m) - A * Math.abs(x)) / 2, T = E * Math.abs(x), N = S ? 0.08 : 0.02;
      $ >= 0.5 * y * Math.abs(x) && $ <= 1.5 * y * Math.abs(x) && Math.abs($ - T) <= N * T || $t(v`${o}: a sheet of ${y.toPrecision(6)} mm² thickened by ${Math.abs(x)} mm has ${$.toPrecision(6)} mm³; its surface says ${T.toPrecision(6)} mm³. It was not used.`), r.push(S ? v`Sheet of ${y.toFixed(1)} mm² with creases: the kernel cannot offset it, so the cage was moved by ${Math.abs(x)} mm and the two layers closed by walls (the thickness is close to, not exactly, ${Math.abs(x)} mm): ${$.toFixed(1)} mm³, ${(100 * Math.abs($ - T) / T).toFixed(2)} % from area × thickness.` : v`Sheet of ${y.toFixed(1)} mm² thickened by ${Math.abs(x)} mm (an exact offset): ${$.toFixed(1)} mm³, ${(100 * Math.abs($ - T) / T).toFixed(2)} % from area × thickness.`);
    }
    (!e.isValid(m) || e.solidCount(m) !== 1) && $t(v`${o}: the result is not one valid closed solid. It was not used.`);
    const g = e.volume(m);
    if (Tp(e, o, m, g), r.push(v`One valid solid of ${g.toFixed(1)} mm³, the volume its own fine mesh encloses.`), t.closed) {
      const x = ku(t, 32), w = Math.abs(g - x) / g, y = [0, i - 1].map(($) => {
        const E = t.points[$].map((T) => T[2]);
        return Math.max(...E) - Math.min(...E);
      }), S = 0.01 + Math.max(...y) / Math.max(1e-6, l[2]) * 0.5;
      w <= S || $t(v`${o}: the exact solid has ${g.toFixed(1)} mm³, the preview ${x.toFixed(1)} mm³ (${(w * 100).toFixed(1)} % apart). It was not used.`), r.push(v`The preview with flat ends encloses ${x.toFixed(1)} mm³: ${(w * 100).toFixed(2)} % from the exact volume.`);
    }
    const b = performance.now(), M = Wm(e, m, o);
    return _s(e, M, o).dispose(), r.push(v`Written as STEP (${Math.round(M.brep.text.length / 1024)} KB) and read back with the same volume, area and box; its display mesh is closed.`), { body: M, kind: t.closed ? "tube" : "sheet", pieces: c.length, checks: r, timing: { buildMs: b - s, checkMs: performance.now() - b } };
  });
}
function Km(e, t, n, o, s) {
  const r = Nu(t, n), i = [];
  for (const l of [t, r])
    for (const h of sc(l))
      i.push(e.sheet.nurbs({ degrees: [3, 3], knots: [h.knots[0], h.knots[1]], points: h.points }));
  const a = t.points.length, c = t.points[0].length, u = (l) => ({ start: l.points[0], segments: [{ kind: "nurbs", curve: { degree: 3, knots: l.knots, points: l.points } }] });
  for (const [l, h] of [["row", 0], ["row", a - 1], ["column", 0], ["column", c - 1]]) {
    const d = Ti(t, l, h), p = Ti(r, l, h);
    d.forEach((m, g) => i.push(e.sheet.ruled(u(m), u(p[g]))));
  }
  const f = e.sheet.stitch(i, { tolerance: s });
  return f.kind !== "solid" ? $t(v`${o}: the two layers and their walls leave ${f.report.openEdges} edges open, so it is no solid. Thicken it less.`) : f.solid;
}
function Wm(e, t, n) {
  const o = e.volume(t), s = e.area(t), r = e.bbox(t), i = e.exportStep(t);
  i.length > us && $t(v`${n}: its exact B-rep is larger than ${us / 1048576} MiB as STEP, so it cannot be stored in the model.`, "unsupported");
  const a = an(e, t, n, sr), c = (u) => [u[0], u[1], u[2]];
  return { brep: { format: "step", text: i }, measures: { volume: o, area: s, min: c(r.min), max: c(r.max) }, display: a };
}
const nn = 64, Ll = 64 * 1024 * 1024, as = 5e3, Bl = 4e5;
function Ul(e, t) {
  let n;
  if (t?.length) {
    n = [...new Set(t)];
    for (const o of n) {
      if (!e.roots.includes(o))
        throw new z("invalid-input", v`Unknown object id: ${o}`);
      const s = e.nodes[o];
      if (Cu(e, o))
        throw new z("invalid-input", fs(s));
      if (s.reference)
        throw new z("invalid-input", v`${s.name} is a reference body and is never exported or measured.`);
      if (s.role === "hole")
        throw new z("invalid-input", v`${s.name} is a hole body; combine it with a solid first.`);
    }
  } else
    n = Ou(e).filter((o) => !e.nodes[o].reference && e.nodes[o].role !== "hole");
  if (!n.length)
    throw new z("invalid-input", v("The design has no solid bodies to export"));
  if (n.length > nn)
    throw new z("invalid-input", v`Exact commands are limited to ${nn} bodies.`);
  return n;
}
function dn(e, t) {
  const n = /* @__PURE__ */ new Set(), o = (s) => {
    n.has(s) || (n.add(s), nc(e.nodes[s]).forEach(o));
  };
  return t.forEach(o), [...n].map((s) => e.nodes[s]);
}
const Ym = (e) => [1, 3, 5].map((t) => parseInt(e.slice(t, t + 2), 16) / 255), Zm = { rotation: [[1, 0, 0], [0, 1, 0], [0, 0, 1]], translation: [0, 0, 0] };
function qm(e, t) {
  const n = /* @__PURE__ */ new Map(), o = (s) => [[s[0], s[1], s[2]], [s[3], s[4], s[5]], [s[6], s[7], s[8]]];
  for (const s of t) {
    const r = e.nodes[s];
    if (r?.kind !== "instance" || !t.includes(r.source))
      continue;
    const i = o(rr(e.nodes[r.source].transform.rotation)), a = o(rr(r.transform.rotation)), c = [0, 1, 2].map((h) => [0, 1, 2].map((d) => a[h][0] * i[d][0] + a[h][1] * i[d][1] + a[h][2] * i[d][2])), u = e.nodes[r.source].transform.position, f = r.transform.position, l = [0, 1, 2].map((h) => f[h] - (c[h][0] * u[0] + c[h][1] * u[1] + c[h][2] * u[2]));
    n.set(s, { source: r.source, placement: { rotation: c, translation: l } });
  }
  return n.size ? n : void 0;
}
const Lr = (e) => [0, 1, 2].map((t) => Math.round(e.reduce((n, o) => n + o[t], 0) / e.length * 1e5) / 1e5), Gl = (e, t) => e[0] - t[0] || e[1] - t[1] || e[2] - t[2];
function Wa(e, t) {
  const n = e.edges.map((s, r) => r);
  if (!t.unsteady)
    return n;
  const o = e.edges.map((s) => Lr(s.points));
  return n.sort((s, r) => Gl(o[s], o[r]) || e.edges[s].length - e.edges[r].length);
}
function Jm(e, t) {
  if (!t.unsteady)
    return e.faces;
  const n = e.faces.map(() => []);
  for (const s of e.edges)
    for (const r of s.faces)
      n[r].push(Lr(s.points));
  const o = n.map((s, r) => s.length ? Lr(s) : [...e.faces[r].point]);
  return e.faces.map((s, r) => r).sort((s, r) => Gl(o[s], o[r]) || e.faces[s].area - e.faces[r].area).map((s) => e.faces[s]);
}
const Qm = (e) => e.length > 0 && e.length <= 1e3 && ![...e].some((t) => t.charCodeAt(0) < 32 || t.charCodeAt(0) === 127);
function jl(e, t, n = e.maxMemoryBytes) {
  tl(e, t);
  const o = Object.freeze({ ...kc, smlib: e.version, licence: e.licence }), s = $o(e), r = (a, c) => {
    const u = Sn(a), f = Ul(u, c);
    return s.warm(dn(u, f)), { doc: u, targets: f };
  }, i = ({ doc: a, targets: c }, u = {}) => ({ doc: a, targets: c, solids: c.map((f) => {
    const l = Cs(e, a, f, { ...u, breps: s });
    if (!e.isValid(l))
      throw new z("kernel-failure", v`${a.nodes[f].name}: the exact result is not a valid closed solid.`);
    return l;
  }) });
  return {
    kernel: e,
    info: o,
    ...n ? { memoryCapBytes: n } : {},
    measure(a, c, u) {
      const f = r(a, c);
      return e.scope(() => {
        const { doc: l, targets: h, solids: d } = i(f, u);
        return { kernel: o, bodies: d.map((p, m) => {
          const g = cp(e, p), b = e.massProperties(p), M = e.volume(p);
          return dn(l, [h[m]]).some((x) => x.kind === "exact-feature") && fp(e, l.nodes[h[m]].name, p, M), { id: h[m], name: l.nodes[h[m]].name, volume: M, area: e.area(p), bounds: { min: [...g.min], max: [...g.max] }, centroid: [...b.centroid], solids: e.solidCount(p) };
        }) };
      });
    },
    edges(a, c, u = {}) {
      const f = Sn(a), l = [...new Set(c)];
      if (!l.length)
        throw new z("invalid-input", v("Name or select the bodies whose edges to list."));
      if (l.length > nn)
        throw new z("invalid-input", v`Exact commands are limited to ${nn} bodies.`);
      for (const h of l)
        if (!f.nodes[h] || !f.roots.includes(h) && !Object.values(f.nodes).some((d) => d.kind === "exact-feature" && d.source === h))
          throw new z("invalid-input", v`Unknown object id: ${h}`);
      return s.warm(dn(f, l)), { kernel: o, bodies: l.map((h) => e.scope(() => {
        const d = to(), p = Kt(e, f, h, { named: !0, limits: u.limits, breps: s, notes: d }), m = e.topology(p);
        if (m.edges.length > as)
          throw new z("unsupported", v`${f.nodes[h].name} has ${m.edges.length} edges, more than ${as} can be listed. Fillet every edge or a face instead.`);
        const g = Go(m);
        return { id: h, name: f.nodes[h].name, edges: Wa(m, d).map((b, M) => {
          const x = m.edges[b], w = g[b];
          return { number: M + 1, curve: x.curve, length: x.length, points: x.points.map((y) => [...y]), ...w.reference ? { reference: w.reference } : { unreferable: w.reason } };
        }) };
      })) };
    },
    flatPatterns(a, c, u, f = {}) {
      const { doc: l, targets: h } = r(a, c);
      return { kernel: o, bodies: h.map((d) => e.scope(() => {
        const p = Kt(e, l, d, { named: !0, limits: f.limits, breps: s });
        try {
          return op(e, l, d, p, u);
        } catch (m) {
          if (mn(m))
            throw m;
          const g = Qc(l, d), b = (A) => {
            try {
              return e.scope(() => {
                const S = Kt(e, l, A, { named: !0, limits: f.limits, breps: s });
                e.sheetMetal.flatPattern(S);
              }), !0;
            } catch (S) {
              if (mn(S))
                throw S;
              return !1;
            }
          }, M = g.map(b), x = M.lastIndexOf(!0), w = x >= 0 && x < g.length - 1 ? l.nodes[g[x + 1]] : void 0, y = m instanceof Error ? m.message : String(m);
          throw new z("invalid-input", w ? v`${l.nodes[d].name} cannot be laid flat since ${w.name}: it changes the sheet in a way that has no flat form. Cut sheet metal with a cut-out (sheetmetal cut), straight through the sheet. (${y})` : v`${l.nodes[d].name} cannot be laid flat: it is not a sheet of one thickness with round bends. (${y})`);
        }
      })) };
    },
    edgeNames(a, c, u = {}) {
      const f = Sn(a);
      return s.warm(dn(f, c)), { kernel: o, features: c.map((l) => e.scope(() => {
        const h = f.nodes[l];
        if (h?.kind !== "exact-feature")
          throw new z("invalid-input", v`${l} is not an exact feature`);
        const d = Fn(h, f).edges;
        if (!Xr(d))
          return { id: l };
        try {
          const p = to(), m = Kt(e, f, h.source, { named: !0, limits: u.limits, breps: s, notes: p }), g = d.group ? _u(e.topology(m), d.group, f) : pi(e, f, h, m, d.references, p), b = Go(e.topology(m));
          return { id: l, references: g.map((M) => b[M].reference) };
        } catch (p) {
          if (mn(p))
            throw p;
          return { id: l, problem: p instanceof Error ? p.message : String(p) };
        }
      })) };
    },
    featureDisplays(a, c, u = {}) {
      const f = Sn(a), l = c?.length ? [...new Set(c)] : Pu(f);
      if (l.length > nn)
        throw new z("invalid-input", v`Exact commands are limited to ${nn} bodies.`);
      for (const h of l)
        if (f.nodes[h]?.kind !== "exact-feature" && f.nodes[h]?.kind !== "surface")
          throw new z("invalid-input", v`${h} is not an exact feature`);
      return s.warm(dn(f, l)), { kernel: o, features: l.map((h) => e.scope(() => {
        const d = { ...f, nodes: { ...f.nodes, [h]: { ...f.nodes[h], transform: Ke() } } }, p = kp(e, d, h, { solid: (m) => Kt(e, d, m, { limits: u.limits, breps: s }), cache: /* @__PURE__ */ new Map() });
        return p ? { id: h, name: f.nodes[h].name, display: { ...p.display, sourceKey: p.display.sourceKey }, volume: 0, area: p.area } : { id: h, name: f.nodes[h].name, ...el(e, f, h, { ...u, breps: s }) };
      })) };
    },
    drawing(a, c, u = {}) {
      const { doc: f, targets: l } = r(a, c);
      return { kernel: o, ...fl(e, f, l, { limits: u.limits, breps: s, fatal: mn }) };
    },
    section(a, c, u, f = {}) {
      const { doc: l, targets: h } = r(a, c);
      return { kernel: o, ...pl(e, l, h, u, { limits: f.limits, breps: s, fatal: mn }) };
    },
    faces(a, c, u = {}, f = !1) {
      const l = Sn(a), h = [...new Set(c)];
      if (!h.length)
        throw new z("invalid-input", v("Name or select the bodies whose faces to list."));
      if (h.length > nn)
        throw new z("invalid-input", v`Exact commands are limited to ${nn} bodies.`);
      for (const m of h)
        if (!l.roots.includes(m))
          throw new z("invalid-input", v`Unknown object id: ${m}`);
      s.warm(dn(l, h));
      const d = { triangles: Bl }, p = (m, g, b) => {
        const M = e.bbox(m), x = gi({ min: [...M.min], max: [...M.max] });
        let w = $n(e, m, { tolerance: x, angleDeg: 15, faces: !0 });
        if (w?.bands && w.planarFallbacks && (w = $n(e, m, { tolerance: x, angleDeg: 15, bands: !1, faces: !0 })), !w?.faceOf || w.indices.length / 3 > b.triangles)
          return {};
        b.triangles -= w.indices.length / 3;
        const y = new Map(g.map(($, E) => [$.name, E])), S = e.topology(m).faces.map(($) => $.name ? y.get($.name) ?? -1 : -1);
        return { mesh: { positions: Float32Array.from(w.positions), indices: Uint32Array.from(w.indices), face: Int32Array.from(w.faceOf, ($) => S[$] ?? -1) } };
      };
      return { kernel: o, bodies: h.map((m) => e.scope(() => {
        const g = to(), b = Kt(e, l, m, { named: !0, limits: u.limits, breps: s, notes: g }), M = /* @__PURE__ */ new Map(), x = e.topology(b), w = cl(g);
        let y = 0;
        for (const $ of Jm(x, g)) {
          if (!$.name || !On($.name)) {
            y++;
            continue;
          }
          const E = M.get($.name), T = w($.name), N = { name: $.name, ...T ? { old: T } : {}, surface: $.surface, area: $.area, point: [...$.point], normal: [...$.normal], ...$.radius !== void 0 ? { radius: $.radius } : {}, ...$.axis ? { axis: { origin: [...$.axis.origin], direction: [...$.axis.direction] } } : {} };
          E ? M.set($.name, { ...N.area > E.area ? N : E, area: E.area + N.area }) : M.set($.name, N);
        }
        const A = [...M.values()];
        let S;
        if (x.edges.length <= as) {
          const $ = Go(x), E = Go({ faces: x.faces.map((T) => ({ name: T.name && (w(T.name)?.name ?? T.name) })), edges: x.edges }, !0);
          S = Wa(x, g).flatMap((T, N) => {
            const C = x.edges[T], R = $[T].reference;
            if (!R)
              return [];
            const O = E[T].reference, I = C.faces.map((P) => w(x.faces[P].name)), k = O && I.some(Boolean) ? { name: Ai(O), sure: I.every((P) => !P || P.sure) } : void 0, _ = { name: Ai(R), ...k ? { old: k } : {}, number: N + 1, length: C.length };
            if (C.curve === "line" && C.points.length >= 2) {
              const P = C.points[0], F = C.points[C.points.length - 1], D = [F[0] - P[0], F[1] - P[1], F[2] - P[2]], B = Math.hypot(D[0], D[1], D[2]);
              return B > 1e-12 ? [{ ..._, curve: "line", point: [P[0], P[1], P[2]], direction: [D[0] / B, D[1] / B, D[2] / B] }] : [];
            }
            return C.curve === "circle" && C.center && C.axis && C.radius !== void 0 ? [{ ..._, curve: "circle", point: [...C.center], direction: [...C.axis], radius: C.radius }] : [];
          });
        }
        return { id: m, name: l.nodes[m].name, faces: A, ...S ? { edges: S } : {}, unnamed: y, ...f ? p(b, A, d) : {} };
      })) };
    },
    importStep(a, c, u = {}) {
      const f = u.limits?.maxStepImportBytes;
      if (f !== void 0 && a.byteLength > f)
        throw new z("unsupported", Cr(c) ? v`${c} is ${(a.byteLength / 1048576).toFixed(1)} MiB; this device imports IGES files of up to ${Math.round(f / 1048576)} MiB. Import it on a computer.` : v`${c} is ${(a.byteLength / 1048576).toFixed(1)} MiB; this device imports STEP files of up to ${Math.round(f / 1048576)} MiB. Import it on a computer, or split the assembly.`);
      return Cr(c) ? { kernel: o, ...e.scope(() => $l(e, a, c, u.progress)) } : { kernel: o, ...e.scope(() => sl(e, a, c, u.progress)) };
    },
    importFreecad(a, c, u = {}) {
      const f = u.limits?.maxStepImportBytes;
      if (f !== void 0 && a.byteLength > f)
        throw new z("unsupported", v`${c} is ${(a.byteLength / 1048576).toFixed(1)} MiB; this device imports FreeCAD files of up to ${Math.round(f / 1048576)} MiB. Import it on a computer.`);
      const l = e.scope(() => {
        const d = $o(e, Number.MAX_SAFE_INTEGER);
        return Sl(e, a, c, { lower: (p, m, g) => {
          const b = Sn(p);
          return d.warm(dn(b, [m])), Kt(e, b, m, { named: g, limits: u.limits, breps: d });
        } }, { progress: u.progress });
      });
      let h = l.fragment;
      if (l.features.length)
        try {
          const d = this.featureDisplays(h, l.features, u).features;
          h = { ...h, nodes: { ...h.nodes } };
          for (const p of d) {
            const m = h.nodes[p.id];
            m?.kind === "exact-feature" && (h.nodes[p.id] = { ...m, display: p.display });
          }
        } catch (d) {
          if (mn(d))
            throw d;
        }
      return { kernel: o, fragment: h, report: l.report, steps: l.steps };
    },
    importStepFeatures(a, c, u, f = {}) {
      const l = f.limits?.maxStepImportBytes;
      if (l !== void 0 && a.byteLength > l)
        throw new z("unsupported", v`${c} is ${(a.byteLength / 1048576).toFixed(1)} MiB; this device imports STEP files of up to ${Math.round(l / 1048576)} MiB. Import it on a computer, or split the assembly.`);
      const h = e.scope(() => {
        const p = $o(e, Number.MAX_SAFE_INTEGER);
        return Dl(e, a, c, { lower: (m, g, b) => {
          const M = Sn(m);
          return p.warm(dn(M, [g])), Kt(e, M, g, { named: b, limits: f.limits, breps: p });
        } }, { usedParameters: u, progress: f.progress });
      });
      let d = h.fragment;
      if (h.exactFeatures.length)
        try {
          const p = this.featureDisplays(d, h.exactFeatures, f).features;
          d = { ...d, nodes: { ...d.nodes } };
          for (const m of p) {
            const g = d.nodes[m.id];
            g?.kind === "exact-feature" && (d.nodes[m.id] = { ...g, display: m.display });
          }
        } catch (p) {
          if (mn(p))
            throw p;
        }
      return { kernel: o, fragment: d, report: h.report, features: h.features, bodies: h.bodies };
    },
    stepEvidence(a, c = {}) {
      if ("bytes" in a) {
        const M = c.limits?.maxStepImportBytes;
        if (M !== void 0 && a.bytes.byteLength > M)
          throw new z("unsupported", v`${a.file} is ${(a.bytes.byteLength / 1048576).toFixed(1)} MiB; this device reads STEP files of up to ${Math.round(M / 1048576)} MiB.`);
        return { kernel: o, evidence: e.scope(() => zr(e, a.bytes, a.file)) };
      }
      const u = this.measure(a.doc, a.ids, c), f = u.bodies.map((M) => {
        const x = this.exportStep(a.doc, [M.id], c).step, w = new TextEncoder().encode(x);
        return { id: M.id, bytes: w, evidence: e.scope(() => zr(e, w, M.name + ".step")) };
      });
      for (const M of f)
        if (M.evidence.bodies.length !== 1)
          throw new z("kernel-failure", v`The STEP file read back with ${M.evidence.bodies.length} bodies instead of ${1}.`);
      const l = (a.doc.title.replace(/[\\/:*?"<>|\u0000-\u001f\u007f]/g, "-").trim().slice(0, 230) || "design") + ".step", h = new Uint8Array(f.reduce((M, x) => M + x.bytes.byteLength, 0));
      let d = 0;
      for (const M of f)
        h.set(M.bytes, d), d += M.bytes.byteLength;
      const p = f.map((M) => M.evidence.bodies[0]), m = {
        ...f[0].evidence,
        file: { name: l, bytes: h.byteLength, sha256: Hr(h), header: f[0].evidence.file.header },
        bodies: p,
        notes: f.flatMap((M) => M.evidence.notes),
        totals: { volumeMm3: p.reduce((M, x) => M + x.volumeMm3, 0), areaMm2: p.reduce((M, x) => M + x.areaMm2, 0), faces: p.reduce((M, x) => M + x.faces.total, 0), edges: p.reduce((M, x) => M + x.edges.total, 0) }
      }, g = (M, x) => Math.abs(M - x) / Math.max(Math.abs(M), 1e-12), b = u.bodies.map((M, x) => {
        const w = p[x], y = g(M.volume, w.volumeMm3), A = g(M.area, w.areaMm2);
        return { id: M.id, name: M.name, volumeMm3: M.volume, readVolumeMm3: w.volumeMm3, areaMm2: M.area, readAreaMm2: w.areaMm2, volumeDeviation: y, areaDeviation: A, pass: w.valid && y <= Ls && A <= Ls };
      });
      return { kernel: o, evidence: { ...m, roundTrip: { tolerance: Ls, bodies: b, pass: b.every((M) => M.pass) } } };
    },
    exportStep(a, c, u) {
      const f = r(a, c);
      return e.scope(() => {
        const { doc: l, targets: h, solids: d } = (() => {
          try {
            return i(f, u);
          } catch (b) {
            throw b instanceof ao ? new ao(b.bodyName, b.finding, b.wayOut, v("STEP export was stopped; nothing was written.")) : b;
          }
        })(), p = qm(l, h);
        if (d.length > 1 && !p) {
          const b = d.reduce((x, w) => x + e.solidCount(w), 0), M = ui(e).union(d[0], ...d.slice(1));
          if (e.solidCount(M) !== b) {
            for (let x = 0; x < d.length; x++)
              for (let w = x + 1; w < d.length; w++)
                if (e.solidCount(e.union(d[x], d[w])) < e.solidCount(d[x]) + e.solidCount(d[w]))
                  throw new z("unsupported", v`${l.nodes[h[x]].name} and ${l.nodes[h[w]].name} touch or overlap, so one STEP file would merge them. Export them separately or combine them first.`);
            throw new z("unsupported", v("Selected bodies touch or overlap, so one STEP file would merge them. Export them separately or combine them first."));
          }
        }
        const m = e.exportStep(h.map((b, M) => {
          const x = { name: l.nodes[b].name, color: Ym(l.nodes[b].color) }, w = p?.get(b);
          return p ? w ? { ...x, solid: d[h.indexOf(w.source)], placement: w.placement } : { ...x, solid: d[M], placement: Zm } : { ...x, solid: d[M] };
        }), h.length > 1 && Qm(l.title) ? { product: l.title } : {}), g = new TextEncoder().encode(m).byteLength;
        if (g > Ll)
          throw new z("unsupported", v("The STEP file exceeds 64 MiB."));
        return { kernel: o, bodies: h.map((b) => ({ id: b, name: l.nodes[b].name })), step: m, bytes: g };
      });
    }
  };
}
let Yo;
function Vl(e = {}) {
  const { mesh: t, ...n } = e;
  return Yo ?? (Yo = Promise.all([qh(n), t ?? import("../dist-KNAXRlwX.js").then((o) => o.createGeometryKernel())]).then(([o, s]) => jl(o, s), (o) => {
    throw Yo = void 0, o;
  })), Yo;
}
function mn(e) {
  for (let t = e, n = 0; t && n < 8; t = t.cause, n++) {
    if (typeof WebAssembly < "u" && t instanceof WebAssembly.RuntimeError || t instanceof RangeError && /memory|allocat/i.test(t.message))
      return !0;
    const o = t instanceof Error ? t.message : typeof t == "string" ? t : "";
    if (/\bAborted\(|out of memory|memory access out of bounds|bad_alloc|Cannot enlarge memory|memory may be damaged|kernel crashed/i.test(o))
      return !0;
  }
  return !1;
}
const e0 = (e) => {
  if (!e.section)
    throw new z("invalid-input", v("Give the section axis and up to five cut positions."));
  return e.section;
}, Zo = (e) => {
  const t = e.step?.bytes;
  if (t instanceof Uint8Array)
    return t;
  if (t instanceof ArrayBuffer)
    return new Uint8Array(t);
  throw new z("invalid-input", v("Give the STEP file to import."));
};
function t0(e, t) {
  if (!t.freeform)
    throw new z("invalid-input", v("Give the cage to build."));
  const { cage: n, thickness: o, name: s } = t.freeform, r = zl(e.kernel, n, { ...o !== void 0 ? { thickness: o } : {}, ...s ? { name: s } : {} });
  return { body: r.body, kind: r.kind, pieces: r.pieces, checks: r.checks, buildMs: r.timing.buildMs, checkMs: r.timing.checkMs };
}
function Xl(e, t, n = 0, o = {}) {
  const s = performance.now();
  return { ...t.operation === "measure" ? { operation: "measure", ...e.measure(t.document, t.bodies, o) } : t.operation === "feature-display" ? { operation: "feature-display", ...e.featureDisplays(t.document, t.bodies, o) } : t.operation === "edge-names" ? { operation: "edge-names", ...e.edgeNames(t.document, t.bodies, o) } : t.operation === "flat-pattern" ? { operation: "flat-pattern", ...e.flatPatterns(t.document, t.bodies, t.flat ?? {}, o) } : t.operation === "edges" ? { operation: "edges", ...e.edges(t.document, t.bodies, o) } : t.operation === "drawing" ? { operation: "drawing", ...e.drawing(t.document, t.bodies, o) } : t.operation === "section" ? { operation: "section", ...e.section(t.document, t.bodies, e0(t), o) } : t.operation === "import-step" ? { operation: "import-step", ...e.importStep(Zo(t), t.step.name, o) } : t.operation === "import-freecad" ? { operation: "import-freecad", ...e.importFreecad(Zo(t), t.step.name, o) } : t.operation === "import-step-features" ? { operation: "import-step-features", ...e.importStepFeatures(Zo(t), t.step.name, Object.keys(t.document.parametric?.parameters ?? {}), o) } : t.operation === "faces" ? { operation: "faces", ...e.faces(t.document, t.bodies, o, t.faceMesh === !0) } : t.operation === "freeform" ? { operation: "freeform", kernel: e.info, ...t0(e, t) } : t.operation === "step-evidence" ? { operation: "step-evidence", ...e.stepEvidence(t.step ? { bytes: Zo(t), file: t.step.name } : { doc: t.document, ids: t.bodies }, o) } : { operation: "export-step", ...e.exportStep(t.document, t.bodies, o) }, timing: { loadMs: n, runMs: performance.now() - s, memoryBytes: e.kernel.memory().heap } };
}
function n0(e = {}) {
  const { limits: t, ...n } = e, o = { ...t && typeof t.maxMemoryBytes == "number" && typeof t.requestTimeoutMs == "number" ? Vc(t) : {}, ...n }, s = () => new Error(v("Request cancelled"));
  return {
    async run(r, i) {
      if (i?.aborted)
        throw s();
      const a = performance.now(), c = await Vl(o), u = performance.now();
      if (i?.aborted || (await new Promise((l) => setTimeout(l, 0)), i?.aborted))
        throw s();
      const f = Xl(c, r, u - a, { limits: t });
      if (i?.aborted)
        throw s();
      return f;
    }
  };
}
var i0 = /* @__PURE__ */ Object.freeze({
  __proto__: null,
  CURVED_EDGE_WEIGHT: si,
  CrossCheckError: ao,
  EXACT_KERNEL_ID: Ic,
  EXACT_KERNEL_PACKAGE: Tc,
  EXACT_KERNEL_VERSION: Ac,
  EXACT_LIMITS_DESKTOP: kd,
  EXACT_LIMITS_NONE: Nd,
  EXACT_LIMITS_TABLET: Gc,
  ExactKernelError: z,
  ExactLoweringError: eo,
  IGES_ENTITY_NAMES: wl,
  MANY_LOOPS: zc,
  MAX_DRAWING_EDGES: Tr,
  MAX_DRAWING_FACES: Sr,
  MAX_DRAWING_TRIANGLES: ws,
  MAX_EXACT_BODIES: nn,
  MAX_IGES_BODIES: os,
  MAX_IGES_ENTITIES: kr,
  MAX_IGES_FACES: ss,
  MAX_IGES_IMPORT_BYTES: Ir,
  MAX_IGES_INSTANCES: Nr,
  MAX_IGES_POLES: In,
  MAX_LISTED_EDGES: as,
  MAX_PICK_TRIANGLES: Bl,
  MAX_POLYHEDRON_FACES: br,
  MAX_RECOGNISED_FACES: Or,
  MAX_SECTION_EDGES: Ar,
  MAX_SECTION_PLANES: hl,
  MAX_STEP_BYTES: Ll,
  MIN_EXACT_SEGMENTS: gr,
  buildFreeform: zl,
  cadScript: xd,
  checkExactFeatureCost: Hc,
  checkedKernel: ui,
  compareSolids: Ot,
  compareWithMesh: ol,
  createBrepCache: $o,
  createExactBackend: Vl,
  createExactBackendFromKernel: jl,
  createInThreadExactHost: n0,
  displayMesh: Mr,
  displayTessellation: an,
  drawingMeshTolerance: gi,
  evaluateCadScript: wd,
  exactDrawingBody: ul,
  exactDrawingData: fl,
  exactFeatureCost: Xc,
  exactFeatureDisplay: el,
  exactGuardSeconds: jc,
  exactKernelIdentity: kc,
  exactKernelOptions: Vc,
  exactSectionData: pl,
  exactTargets: Ul,
  faceNotes: to,
  facewiseMesh: $n,
  featureEdges: pi,
  guardKernel: tl,
  igesToStep: Ml,
  importFreecadFile: Sl,
  importIgesBodies: $l,
  importStepBodies: sl,
  importStepFeatures: Dl,
  isFatalExactError: mn,
  isGuarded: ip,
  isIgesFileName: Cr,
  lowerCodeShape: Is,
  lowerDocumentBody: Cs,
  lowerDocumentNode: Kt,
  readIges: gl,
  readStoredBody: _s,
  resolveExactLimits: Pd,
  resolveFeatureEdges: Eo,
  revolveProfile: oi,
  runExactRequest: Xl,
  sectionEdges: dl,
  sketchProfile: wo,
  stepFeatureReport: Rl,
  stepFileEvidence: zr,
  stepHoles: Vm,
  storedBody: At,
  triangulatePolygon: Bc
});
export {
  r0 as a,
  zu as b,
  Bt as c,
  i0 as d,
  Xu as i,
  Qu as p,
  Yr as r,
  Gu as s
};
