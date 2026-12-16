var Ra = Object.defineProperty;
var La = (e, t, n) => t in e ? Ra(e, t, { enumerable: !0, configurable: !0, writable: !0, value: n }) : e[t] = n;
var Te = (e, t, n) => La(e, typeof t != "symbol" ? t + "" : t, n);
import { h as Ct, r as Ot, u as Kt, t as d, v as at, x as xr, y as jo, A as gi, B as er, C as qt, E as jr, F as bi, G as Fa, H as Me, J as _a, K as Ba, L as ns, O as zr, P as Ua, Q as za, R as tr, S as rs, T as os, U as yi, V as ss, W as Jr, X as Ja, Y as Wt, Z as is, _ as po, $ as Va, a0 as kr, a1 as wi, a2 as mo, a3 as qa, a4 as as, a5 as xi, a6 as Ya, a7 as Wa, i as $r, a8 as cs, a9 as Za, aa as ls, ab as us, ac as fs, ad as Ka, ae as Xa, af as Ga, ag as Ha, ah as ki, ai as $i, aj as on, ak as Qa, al as ec, am as tc, an as Oo, ao as nc, ap as nr, aq as vi, ar as rc, as as ds, at as oc, au as hs, av as Mi, aw as sc, ax as Pn, ay as rr, az as ic, aA as Si, aB as go, aC as Ei, aD as ot, aE as ps, aF as ac, aG as or, aH as cc, aI as bo, aJ as lc, aK as Zn, aL as Ai, aM as uc, aN as ms, aO as fc, aP as gs, aQ as yo, aR as dc, aS as Vr, aT as hc, aU as bs, aV as pc, aW as mc, aX as gc, aY as bc, aZ as yc, a_ as ys, a$ as ws, b0 as wc, b1 as xs, b2 as ks, b3 as $s, b4 as vs, b5 as xc, b6 as kc, b7 as $c, b8 as vc, b9 as Ms, ba as Mc, bb as Ss, bc as Es, bd as Sc, be as Ec, bf as Ac, bg as Cc, bh as Ic, bi as As, bj as jc, bk as Oc, bl as Dc, bm as Tc, bn as Nc, bo as Pc, bp as Rc, bq as Ci, br as Ii, bs as Lc, bt as Fc, bu as _c, bv as Bc, bw as Uc, bx as zc, by as ji, bz as Oi, bA as Jc, bB as Vc, bC as qc, bD as Yc, N as Do, bE as Di, bF as Ti, bG as Wc, bH as Zc, bI as jn, bJ as En, bK as hr, bL as Ni, bM as To, bN as pr, bO as Cs, bP as Kc, bQ as Xc, bR as Gc, bS as Hc, bT as Qc, bU as Xt, bV as No, bW as Pi, bX as el, bY as tl, bZ as nl, z as rl, b_ as Ri, b$ as Po, w as ol, c as sl, c0 as Et, c1 as il, c2 as Is, c3 as al, c4 as cl, c5 as yt, c6 as ll, c7 as Zt, c8 as wo, c9 as ul, ca as fl, cb as qr, cc as Vn, cd as dl, ce as hl, cf as pl, cg as ml, f as js } from "./geometry.worker-DTWwnw9B.js";
import { ch as hd, ci as pd, cj as md, ck as gd, cl as bd, cm as yd, cn as wd, co as xd, cp as kd, cq as $d, cr as vd, cs as Md, ct as Sd, cu as Ed, cv as Ad, cw as Cd, cx as Id, cy as jd, cz as Od, cA as Dd, cB as Td } from "./geometry.worker-DTWwnw9B.js";
import { D as Pd, P as Rd, T as Ld, b as Fd, c as _d } from "./printability-BxBXdjvB.js";
import { t as gl, b as xo, a as bl, m as Li, S as yl, c as wl, w as xl, n as kl } from "./mesh-repair-B0bIBhcb.js";
import { r as Ud } from "./mesh-repair-B0bIBhcb.js";
import { exportMeshIssues as Jd, formatExportMeshIssues as Vd, inspectBodies as qd, massProperties as Yd, symmetricEigen as Wd } from "./inspect-B4nDKvtW.js";
import { MAX_MANUFACTURING_FINDINGS as Kd, checkManufacturing as Xd } from "./manufacturing-DApSIyNj.js";
import { inspectSurfaceBlends as Hd } from "./blends-B2_2vbGH.js";
import { MAX_OVERLAP_BODIES as eh, materialMeasures as th } from "./materials-CN9CC_pL.js";
import { checkMechanism as rh } from "./mechanism-BQJa7dRg.js";
import { measureDesign as sh } from "./design-measure-Dvo_YMZX.js";
import { D as ah, b as ch, r as lh } from "./booklet-vVx8agA8.js";
import { c as fh, i as dh, p as hh, r as ph, s as mh, a as gh } from "./exact/index-DZPbtVqn.js";
const $l = /* @__PURE__ */ new Set(["__proto__", "prototype", "constructor"]), lt = (e) => !!e && typeof e == "object" && !Array.isArray(e) && (Object.getPrototypeOf(e) === Object.prototype || Object.getPrototypeOf(e) === null);
function Re(e) {
  throw new Error(`Invalid session command: ${e}`);
}
const hn = (e) => typeof e == "string" && /^[a-zA-Z0-9][a-zA-Z0-9_-]{0,95}$/.test(e) && !$l.has(e);
function Rt(e, t) {
  Object.keys(e).some((n) => !t.includes(n)) && Re("unsupported property");
}
function Os(e) {
  (!Array.isArray(e) || e.length > 2e3 || !Array.from(e).every(hn) || new Set(e).size !== e.length) && Re("expected distinct object identifiers");
}
function vl(e) {
  const t = /* @__PURE__ */ new Set(), n = [];
  function o(r) {
    if (!(r === null || typeof r == "string" || typeof r == "boolean")) {
      if (typeof r == "number") {
        Number.isFinite(r) || Re("numbers must be finite");
        return;
      }
      !Array.isArray(r) && !lt(r) && Re("values must be JSON data"), n.push({ value: r });
    }
  }
  for (o(e); n.length; ) {
    const r = n.pop();
    if (r.exit) {
      t.delete(r.value);
      continue;
    }
    t.has(r.value) && Re("values must not be cyclic"), t.add(r.value), n.push({ value: r.value, exit: !0 });
    for (const s of Array.isArray(r.value) ? r.value : Object.values(r.value))
      o(s);
  }
}
function Ds(e) {
  (!lt(e) || typeof e.present != "boolean") && Re("expected a before/after value"), Rt(e, e.present ? ["present", "value"] : ["present"]), e.present && (Object.hasOwn(e, "value") || Re("missing value"), vl(e.value));
}
const Fi = (e) => typeof e == "string" && /^[a-zA-Z0-9_-]{1,96}$/.test(e);
function Ts(e) {
  (!Array.isArray(e) || e.length > 2e3) && Re("expected joint relationships");
  const t = /* @__PURE__ */ new Set();
  for (const n of e)
    lt(n) || Re("expected joint relationship"), Rt(n, ["id", "bodyA", "bodyB"]), (!Fi(n.id) || t.has(n.id) || !hn(n.bodyA) || !hn(n.bodyB) || n.bodyA === n.bodyB) && Re("invalid joint relationship"), t.add(n.id);
}
const Ml = /^[A-Za-z0-9@][A-Za-z0-9@/._+-]{0,127}$/;
function _i(e) {
  lt(e) || Re("expected kernel identity"), Rt(e, ["id", "package", "version"]), [e.id, e.package, e.version].every((t) => typeof t == "string" && Ml.test(t)) || Re("invalid kernel identity");
}
function Sl(e) {
  if (lt(e) || Re("expected command context"), Rt(e, ["sketchJoints", "bodyOperations", "kernel"]), e.sketchJoints === void 0 && e.bodyOperations === void 0 && e.kernel === void 0 && Re("expected command read dependencies"), e.kernel !== void 0 && _i(e.kernel), e.sketchJoints !== void 0) {
    (!Array.isArray(e.sketchJoints) || !e.sketchJoints.length || e.sketchJoints.length > 256) && Re("expected sketch joint context");
    const t = /* @__PURE__ */ new Set();
    for (const n of e.sketchJoints)
      lt(n) || Re("expected sketch joint context"), Rt(n, ["sketchId", "joints"]), (!hn(n.sketchId) || t.has(n.sketchId)) && Re("expected distinct sketch identifiers"), t.add(n.sketchId), Ts(n.joints);
  }
  if (e.bodyOperations !== void 0) {
    (!Array.isArray(e.bodyOperations) || !e.bodyOperations.length || e.bodyOperations.length > 2e3) && Re("expected body operation context");
    const t = /* @__PURE__ */ new Set();
    for (const n of e.bodyOperations) {
      lt(n) || Re("expected body operation context"), Rt(n, ["bodyId", "kind", "joints", "tracers"]), (!hn(n.bodyId) || t.has(n.bodyId) || n.kind !== "mirror" && n.kind !== "pattern") && Re("expected distinct body operation identifiers"), t.add(n.bodyId), Ts(n.joints), (!Array.isArray(n.tracers) || n.tracers.length > 32) && Re("expected tracer relationships");
      const o = /* @__PURE__ */ new Set();
      for (const r of n.tracers)
        lt(r) || Re("expected tracer relationship"), Rt(r, ["id", "bodyId"]), (!Fi(r.id) || o.has(r.id) || !hn(r.bodyId)) && Re("invalid tracer relationship"), o.add(r.id);
    }
  }
}
function vr(e) {
  if ((!lt(e) || e.version !== 1) && Re("unsupported command version"), e.kind === "undo" || e.kind === "redo")
    return Rt(e, ["version", "kind"]), { version: 1, kind: e.kind };
  if (e.kind === "select")
    return Rt(e, ["version", "kind", "ids"]), Os(e.ids), { version: 1, kind: "select", ids: [...e.ids] };
  e.kind !== "apply" && Re("unknown command kind"), Rt(e, ["version", "kind", "projectId", "label", "changes", "selection", "context"]), (!hn(e.projectId) || typeof e.label != "string") && Re("missing project identity or label"), Os(e.selection), e.context !== void 0 && Sl(e.context), (!Array.isArray(e.changes) || !e.changes.length) && Re("expected document changes");
  const t = [];
  for (const r of e.changes) {
    lt(r) || Re("expected a property change"), Rt(r, ["path", "before", "after"]);
    const s = r.path;
    (!Array.isArray(s) || !s.length || s.length > 128 || !Array.from(s).every((i) => typeof i == "string")) && Re("invalid property path"), s[0] === "id" && Re("commands must preserve the project identity"), Ds(r.before), Ds(r.after), zt(r.before, r.after) && Re("empty property change"), t.push(s);
  }
  const n = t.map((r) => JSON.stringify(r)).sort();
  new Set(n).size !== n.length && Re("duplicate property path");
  const o = new Set(n);
  for (const r of t)
    for (let s = 1; s < r.length; s++)
      o.has(JSON.stringify(r.slice(0, s))) && Re("overlapping property paths");
  return structuredClone(e);
}
function El(e) {
  const t = vr(e);
  return t.kind === "undo" || t.kind === "redo" ? t.kind : t.kind === "select" ? `select ${JSON.stringify(t.ids)}` : `apply ${JSON.stringify(t)}`;
}
function Al(e) {
  const t = /^(\S+)(?:\s+([\s\S]*))?$/.exec(e.trim());
  t || Re("expected a command");
  const n = t[1].toLowerCase(), o = t[2];
  if (n === "undo" || n === "redo")
    return o && Re(`${n} does not accept arguments`), { version: 1, kind: n };
  n !== "apply" && n !== "select" && Re("expected apply, select, undo or redo"), o || Re("missing JSON arguments");
  let r;
  try {
    r = JSON.parse(o);
  } catch {
    Re("malformed JSON arguments");
  }
  if (n === "select")
    return vr({ version: 1, kind: "select", ids: r });
  const s = vr(r);
  return s.kind !== "apply" && Re("apply requires a document command"), s;
}
const Bi = (e) => JSON.parse(JSON.stringify(e)), Ns = (e) => e === void 0 ? { present: !1 } : { present: !0, value: Bi(e) };
function zt(e, t) {
  if (e === t)
    return !0;
  const n = (l) => typeof l == "number" && !Number.isFinite(l) ? null : l && typeof l == "object" && !Array.isArray(l) && !lt(l) ? Bi(l) : l, o = n(e), r = n(t);
  if (o === r)
    return !0;
  if (Array.isArray(o) || Array.isArray(r)) {
    if (!Array.isArray(o) || !Array.isArray(r) || o.length !== r.length)
      return !1;
    for (let l = 0; l < o.length; l++)
      if (!zt(o[l] === void 0 ? null : o[l], r[l] === void 0 ? null : r[l]))
        return !1;
    return !0;
  }
  if (!lt(o) || !lt(r))
    return !1;
  const s = Object.keys(o).filter((l) => o[l] !== void 0), i = Object.keys(r).filter((l) => r[l] !== void 0);
  return s.length === i.length && s.every((l) => Object.hasOwn(r, l) && zt(o[l], r[l]));
}
function Ui(e, t) {
  const n = /* @__PURE__ */ new Map();
  function o(r) {
    if (n.has(r))
      return n.get(r);
    const s = e.nodes[r], i = !!s && (s.kind === "extrusion" || s.kind === "revolution" ? s.sketchId === t : Ct(s).some(o));
    return n.set(r, i), i;
  }
  return (e.joints ?? []).filter((r) => o(r.bodyA) || o(r.bodyB)).map(({ id: r, bodyA: s, bodyB: i }) => ({ id: r, bodyA: s, bodyB: i })).sort((r, s) => r.id < s.id ? -1 : r.id > s.id ? 1 : 0);
}
function zi(e, t) {
  const n = /* @__PURE__ */ new Map();
  function o(s) {
    if (n.has(s))
      return n.get(s);
    const i = s === t || Ct(e.nodes[s]).some(o);
    return n.set(s, i), i;
  }
  const r = (s, i) => s.id < i.id ? -1 : s.id > i.id ? 1 : 0;
  return {
    joints: (e.joints ?? []).filter((s) => o(s.bodyA) || o(s.bodyB)).map(({ id: s, bodyA: i, bodyB: l }) => ({ id: s, bodyA: i, bodyB: l })).sort(r),
    tracers: (e.tracers ?? []).filter((s) => o(s.bodyId)).map(({ id: s, bodyId: i }) => ({ id: s, bodyId: i })).sort(r)
  };
}
function Ps(e) {
  if (e?.kind === "mirror")
    return { kind: e.kind, source: e.source, plane: e.plane, offset: e.offset };
  if (e?.kind === "pattern")
    return { kind: e.kind, source: e.source, pattern: e.pattern };
}
function Cl(e, t, n, o, r) {
  e.id !== t.id && Re("commands must preserve the project identity");
  const s = [];
  function i(u, y, $) {
    if (!zt(u, y)) {
      if (lt(u) && lt(y) && $.length < 128) {
        for (const E of /* @__PURE__ */ new Set([...Object.keys(u), ...Object.keys(y)]))
          i(Object.hasOwn(u, E) ? u[E] : void 0, Object.hasOwn(y, E) ? y[E] : void 0, [...$, E]);
        return;
      }
      s.push({ path: $, before: Ns(u), after: Ns(y) });
    }
  }
  i(e, t, []);
  const l = Object.entries(e.sketches ?? {}).filter(([u, y]) => !zt(y, t.sketches?.[u])).map(([u]) => ({ sketchId: u, joints: Ui(e, u) })), h = Object.values(e.nodes).flatMap((u) => u.kind !== "mirror" && u.kind !== "pattern" || zt(Ps(u), Ps(t.nodes[u.id])) ? [] : [{ bodyId: u.id, kind: u.kind, ...zi(e, u.id) }]);
  return {
    version: 1,
    kind: "apply",
    projectId: e.id,
    label: n,
    changes: s,
    selection: [...o],
    ...l.length || h.length || r ? { context: {
      ...l.length ? { sketchJoints: l } : {},
      ...h.length ? { bodyOperations: h } : {},
      ...r ? { kernel: { id: r.id, package: r.package, version: r.version } } : {}
    } } : {}
  };
}
function Rs(e, t) {
  let n = e;
  for (const o of t.slice(0, -1)) {
    if (!lt(n) || !Object.hasOwn(n, o))
      throw new Error(`Recorded command is stale at ${t.join(".")}`);
    n = n[o];
  }
  if (!lt(n))
    throw new Error(`Recorded command is stale at ${t.join(".")}`);
  return { parent: n, key: t[t.length - 1] };
}
function Il(e, t = {}) {
  const n = e.context?.kernel;
  if (!n)
    return;
  const o = (t.kernels ?? []).find((r) => r.id === n.id && r.package === n.package);
  if (!o)
    throw new Error(`Recorded command was built with the ${n.id} kernel (${n.package} ${n.version}), which this host does not provide`);
  if (o.version !== n.version)
    throw new Error(`Recorded command is stale: it was built with ${n.package} ${n.version}, but this host has ${o.version}`);
}
function jl(e, t, n = {}) {
  if (t.projectId !== e.id)
    throw new Error("Recorded command belongs to a different project");
  Il(t, n);
  for (const r of t.context?.sketchJoints ?? [])
    if (!e.sketches || !Object.hasOwn(e.sketches, r.sketchId) || !zt(Ui(e, r.sketchId), r.joints))
      throw new Error(`Recorded command is stale: joint relationships changed for sketch ${r.sketchId}`);
  for (const r of t.context?.bodyOperations ?? [])
    if (e.nodes[r.bodyId]?.kind !== r.kind || !zt(zi(e, r.bodyId), { joints: r.joints, tracers: r.tracers }))
      throw new Error(`Recorded command is stale: joint or tracer relationships changed for ${r.kind} ${r.bodyId}`);
  for (const r of t.changes) {
    const { parent: s, key: i } = Rs(e, r.path), l = Object.hasOwn(s, i) ? s[i] : void 0;
    if (r.before.present ? l === void 0 || !zt(l, r.before.value) : l !== void 0)
      throw new Error(`Recorded command is stale at ${r.path.join(".")}`);
  }
  const o = structuredClone(e);
  for (const r of t.changes) {
    const { parent: s, key: i } = Rs(o, r.path);
    r.after.present ? Object.defineProperty(s, i, { value: structuredClone(r.after.value), enumerable: !0, writable: !0, configurable: !0 }) : delete s[i];
  }
  return o.id !== e.id && Re("commands must preserve the project identity"), (!lt(o.nodes) || !t.selection.every((r) => Object.hasOwn(o.nodes, r))) && Re("selection refers to a missing object"), o;
}
function Ls(e, t) {
  const n = El(e);
  function o(r) {
    if (!(!r || typeof r != "object" || Object.isFrozen(r))) {
      Object.freeze(r);
      for (const s of Object.values(r))
        o(s);
    }
  }
  return o(e), Object.freeze({ command: e, text: n, summary: t });
}
const Yr = /* @__PURE__ */ new WeakMap();
function Ro(e) {
  if (Yr.has(e))
    return Yr.get(e);
  let t;
  try {
    const n = Kt(e);
    t = { loft: n.usesLoft, smooth: n.usesSmoothLoft, pairing: n.usesLoftPairing };
  } catch {
    t = void 0;
  }
  return t !== void 0 && Object.isFrozen(e) && Yr.set(e, t), t;
}
function Ji(e) {
  return Ro(e)?.loft;
}
function Vi(e) {
  return Ro(e)?.smooth;
}
function qi(e) {
  return Ro(e)?.pairing;
}
function Yi(e) {
  return e.version === 1 && Ji(e) === !0;
}
function Ol(e, t) {
  let n = !1, o = !1, r = !1;
  for (const [s, i] of Object.entries(t.nodes)) {
    if (i.kind !== "code")
      continue;
    o || (o = Vi(i.program) === !0), r || (r = qi(i.program) === !0);
    const l = e.nodes[s], h = l?.kind === "code" ? l.program : void 0;
    if (h && (h === i.program || Ot(h, i.program))) {
      n || (n = i.program.version === 2);
      continue;
    }
    let u = i.program.version;
    h && u === 1 && !Yi(h) && (u = 2), u === 2 && Ji(i.program) === !1 && (u = 1), u !== i.program.version && (t.nodes[s] = { ...i, program: { ...i.program, version: u } }), n || (n = u === 2);
  }
  n && t.version < 42 && (t.version = 42), o && t.version < 43 && (t.version = 43), r && t.version < 46 && (t.version = 46);
}
function Dl(e, t) {
  const [n, o, r] = e.scale, s = Math.abs(n - o) < 1e-9 && Math.abs(o - r) < 1e-9, i = t.rotation.some(($) => Math.abs($) > 1e-9);
  if (!s && i)
    throw new Error(d("The feature was stretched after it was made, so it cannot be removed. Reset its scale first."));
  const l = xr(e.rotation), h = xr(t.rotation), u = [0, 1, 2].flatMap(($) => [0, 1, 2].map((E) => l[3 * $] * h[E] + l[3 * $ + 1] * h[3 + E] + l[3 * $ + 2] * h[6 + E])), y = e.rotation.every(($) => $ === 0) ? [...t.rotation] : i ? jo(u) : [...e.rotation];
  return { position: gi(t.position, e), rotation: y, scale: t.scale.map(($, E) => $ * e.scale[E]) };
}
function Tl(e, t) {
  const n = e.nodes[t];
  if (n?.kind !== "exact-feature")
    throw new Error(d("Select an exact feature"));
  const o = e.nodes[n.source], r = e.roots.indexOf(t), s = (y) => y === t ? o.id : Array.isArray(y) ? y.map(s) : y && typeof y == "object" ? Object.fromEntries(Object.entries(y).map(([$, E]) => [$, s(E)])) : y, { physics: i, role: l, ...h } = o, u = new Set(e.roots.filter((y) => y !== t).map((y) => e.nodes[y].name));
  e.nodes[o.id] = {
    ...h,
    color: n.color,
    transform: Dl(n.transform, o.transform),
    ...n.physics ? { physics: n.physics } : {},
    ...n.role ? { role: n.role } : {},
    ...r >= 0 ? { name: at(o.name, u) } : {}
  };
  for (const y of Object.values(e.nodes))
    y.id !== t && ("source" in y && y.source === t || Ct(y).includes(t)) && (e.nodes[y.id] = { ...y, ..."source" in y && y.source === t ? { source: o.id } : {}, ..."inputs" in y ? { inputs: y.inputs.map(($) => $ === t ? o.id : $) } : {} });
  r >= 0 && (e.roots[r] = o.id), delete e.nodes[t];
  for (const y of n.others ?? [])
    !e.roots.includes(y) && !Object.values(e.nodes).some(($) => Ct($).includes(y)) && e.roots.splice(r >= 0 ? e.roots.indexOf(o.id) + 1 : e.roots.length, 0, y);
  e.parametric && (e.parametric.bindings = e.parametric.bindings.filter((y) => y.nodeId !== t));
  for (const y of ["assembly", "joints", "tracers", "drawings"])
    e[y] && (e[y] = s(e[y]));
  return o.id;
}
function Wi(e, t, n) {
  const o = [];
  for (const s of e) {
    const i = { ...structuredClone(s), id: Me(), bodyA: t.get(s.bodyA), bodyB: t.get(s.bodyB) };
    i.control && [...n, ...o].some((l) => l.control?.port === i.control.port) && (i.control = { port: Mi([...n, ...o]) }), o.push(i);
  }
  const r = new Map(e.map((s, i) => [s.id, o[i].id]));
  for (const s of o)
    if (s.gearMesh) {
      const i = r.get(s.gearMesh.joint);
      i ? s.gearMesh = { ...s.gearMesh, joint: i } : delete s.gearMesh;
    }
  return o;
}
function Ve(e, t) {
  if (!(e.version >= t)) {
    if (Wt(e), e.version < 6 && Object.hasOwn(e, "modelSource"))
      throw new Error(d("Legacy modelSource data cannot be overwritten"));
    on(e), e.version = t;
  }
}
function dn(e, t) {
  if (t.kind === "region" && t.edgeMatches !== void 0)
    Ve(e, 38);
  else if (t.kind === "region" && t.placements !== void 0)
    Ve(e, Array.isArray(t.placements) && t.placements.some((n) => n?.referenceEdge !== void 0 || n?.targetEdge !== void 0) ? 37 : 36);
  else if (t.kind === "region" && nc(t))
    Ve(e, 35);
  else if (t.kind === "outline" && t.relations !== void 0) {
    const n = new Set(t.relations.map((o) => o.kind));
    Ve(e, n.has("arc-tangent") ? 34 : n.has("tangent") ? 33 : n.has("radius") ? 32 : 31);
  } else t.kind === "path" ? Ve(e, t.segmentConstraints !== void 0 ? 28 : t.anchors !== void 0 || t.vertexIds !== void 0 ? 16 : 15) : e.version < 3 && (e.version = 3);
}
function Fs(e, t, n, o, r) {
  return Ve(e, 12), e.nodes[t] = {
    id: t,
    kind: "revolution",
    featureVersion: 1,
    sketchId: n,
    angle: o.angle,
    ...o.axisOffset === void 0 ? {} : { axisOffset: o.axisOffset },
    name: at(d("Revolution"), new Set(e.roots.map((s) => e.nodes[s].name))),
    color: "#eea52b",
    transform: { ...ot(), position: r }
  }, e.roots.push(t), [t];
}
const Zi = (e) => e === "split" ? {
  selection: d("Select one top-level body to split"),
  joints: d("Detach this body’s joints before splitting it"),
  tracers: d("Remove this body’s motion tracers before splitting it")
} : e === "mirror" ? {
  selection: d("Select one top-level body to mirror"),
  joints: d("Detach this body’s joints before mirroring"),
  tracers: d("Remove this body’s motion tracers before mirroring")
} : e === "exact-feature" ? {
  selection: d("Select a top-level body for the exact feature"),
  joints: d("Detach this body’s joints before adding an exact feature"),
  tracers: d("Remove this body’s motion tracers before adding an exact feature")
} : {
  selection: d("Select one top-level body to pattern"),
  joints: d("Detach this body’s joints before patterning"),
  tracers: d("Remove this body’s motion tracers before patterning")
}, Ki = (e, t) => e === "thicken" ? d`Thickened ${t}` : e === "join" ? d`Join of ${t}` : e === "split" ? d`${t}, cut` : e === "fillet" ? d`Fillet of ${t}` : e === "chamfer" ? d`Chamfer of ${t}` : e === "shell" ? d`Shell of ${t}` : e === "draft" ? d`Draft of ${t}` : e === "sheet" ? d`Sheet of ${t}` : e === "flange" ? d("Flange") : e === "bend" ? d("Bend") : e === "hem" ? d("Hem") : e === "extrude" ? d`Extrusion on ${t}` : e === "cut" ? d`Cut in ${t}` : d("Cut-out"), Xi = (e) => Lc(e) ? Tc : Fc(e) ? Nc : _c(e) ? Pc : Bc(e) ? Rc : Uc(e) ? yo : zc(e) ? mo : ji(e) ? Ci : Oi(e) ? kr : Jc(e.edges) ? Ii : 41;
function Rn(e, t, n) {
  const { kind: o, source: r } = n, s = e.nodes[r], i = e.roots.indexOf(r), l = Zi(o);
  if (i < 0 || !s || s.reference)
    throw new Error(l.selection);
  if (e.joints?.some((y) => y.bodyA === r || y.bodyB === r))
    throw new Error(l.joints);
  if (e.tracers?.some((y) => y.bodyId === r))
    throw new Error(l.tracers);
  Ve(e, o === "mirror" ? 13 : o === "pattern" ? 14 : Xi(n));
  const h = s.physics, u = o === "mirror" ? d`Mirror of ${s.name}` : o === "pattern" ? d`Pattern of ${s.name}` : Ki(n.operation, s.name);
  return e.nodes[t] = {
    ...n,
    id: t,
    name: at(u, new Set(e.roots.map((y) => e.nodes[y].name))),
    color: s.color,
    transform: ot(),
    ...s.role ? { role: s.role } : {},
    ...h ? { physics: {
      version: 1,
      motion: h.motion,
      densityKgM3: h.densityKgM3,
      friction: h.friction,
      restitution: h.restitution,
      intent: "rigid",
      ...h.material ? { material: h.material } : {}
    } } : {}
  }, e.roots[i] = t, [t];
}
function Ln(e, t, n) {
  nn(e, t);
  const o = Zi(n), r = (s, i = /* @__PURE__ */ new Set()) => s === t ? !0 : i.has(s) ? !1 : (i.add(s), Ct(e.nodes[s]).some((l) => r(l, i)));
  if (e.joints?.some((s) => r(s.bodyA) || r(s.bodyB)))
    throw new Error(o.joints);
  if (e.tracers?.some((s) => r(s.bodyId)))
    throw new Error(o.tracers);
}
const Gi = (e, t, n) => t === n || Ct(e.nodes[t]).some((o) => Gi(e, o, n));
function Fn(e) {
  return Object.fromEntries(bo.filter((t) => e[t] !== void 0).map((t) => [t, structuredClone(e[t])]));
}
const mr = (e) => ({
  ...e,
  ...e.provenance !== void 0 ? { provenance: structuredClone(e.provenance) } : {},
  transform: { position: [...e.transform.position], rotation: [...e.transform.rotation], scale: [...e.transform.scale] },
  ...e.kind === "box" ? { size: [...e.size] } : {},
  ...e.kind === "boolean" ? { inputs: [...e.inputs] } : {},
  ...e.kind === "split" ? { normal: [...e.normal] } : {}
}), Nl = (e, t) => e.kind === "mesh" && t.kind === "mesh" ? e.positions !== t.positions && (e.positions.length !== t.positions.length || !e.positions.every((n, o) => n === t.positions[o])) || e.indices !== t.indices && (e.indices.length !== t.indices.length || !e.indices.every((n, o) => n === t.indices[o])) ? !1 : Ot({ ...e, positions: null, indices: null }, { ...t, positions: null, indices: null }) : Ot(e, t);
function Wr(e, t) {
  for (const n of Object.keys(e))
    delete e[n];
  for (const [n, o] of Object.entries(t))
    Object.defineProperty(e, n, { value: o, enumerable: !0, writable: !0, configurable: !0 });
}
function nn(e, t) {
  for (const n of Object.values(e.nodes)) {
    if (!n.generator || n.id === t)
      continue;
    const o = /* @__PURE__ */ new Set(), r = (s) => {
      if (s === t)
        return !0;
      if (o.has(s))
        return !1;
      o.add(s);
      const i = e.nodes[s];
      return Ct(i).some(r);
    };
    if (r(n.id))
      throw new Error(d`Edit ${n.name} through its shape parameters, or detach its generator first`);
  }
}
function gr(e, t) {
  const n = (o) => {
    const r = e.nodes[o];
    return Oo(r) ? r.sketchId === t : Ct(r).some(n);
  };
  if (e.joints?.some((o) => n(o.bodyA) || n(o.bodyB)))
    throw new Error(d("Detach joints before editing their sketches"));
}
function _n(e, t, n) {
  const o = e.sketches?.[t];
  if (!o)
    throw new Error(d("Sketch does not exist"));
  gr(e, t);
  const r = { ...o, ...structuredClone(n) };
  if (r.profile.id !== o.profile.id || r.profile.kind !== o.profile.kind)
    throw new Error(d("Keep sketch profile identity and kind when editing"));
  n.profile && (dn(e, r.profile), tc(o.profile, r.profile, Me)), r.artworkProfile !== void 0 && e.version < 40 ? e.version = 40 : r.artworkSourceId !== void 0 && e.version < 39 && (e.version = 39), e.sketches[t] = r;
}
function Zr(e) {
  const t = [];
  for (const [n, o] of Object.entries(e.sketches ?? {})) {
    if (o.profile?.kind !== "region" || o.profile.placements === void 0)
      continue;
    const r = Ga(o.profile, (s) => $r(s, e));
    r !== o.profile && (e.sketches[n] = { ...o, profile: r }, t.push(n));
  }
  return t;
}
function sr(e, t) {
  return Object.values(t.sketches ?? {}).flatMap((n) => ls(n.profile).flatMap((o) => {
    if (!o.relations?.length)
      return [];
    const r = e.sketches?.[n.id]?.profile, s = r && ls(r).find(($) => $.id === o.id), i = o === s || Ot(o, s);
    if (i && t.parametric === e.parametric)
      return [];
    const l = us(o, ($) => $r($, t));
    if (i && Ot(l, us(o, ($) => $r($, e))))
      return [];
    const h = { points: o.points, constraints: l.filter(($) => !fs($)) }, u = l.filter(fs), y = xi(h, o.points);
    return y && Ka(o.points, o.bulges, u) ? [] : [{ sketch: n, profile: o, request: h, curves: u, chordsSatisfied: y }];
  }));
}
function _s(e, t, n, o, r = !1) {
  const s = new Map(Object.keys(t.nodes).map((y) => [y, Me()]));
  Math.max(e.version, t.version) >= 5 && (Wt(e), Wt(t)), t.version >= 8 && e.version < 8 && on(e), !e.roots.length && e.simulation === void 0 && t.version >= 8 && t.simulation && (e.simulation = structuredClone(t.simulation)), e.version = Math.max(e.version, t.version);
  const i = new Map((t.version >= 5 ? t.provenance?.records ?? [] : []).map((y) => [y.id, Me()]));
  t.version >= 5 && t.provenance && (e.provenance = { version: 1, records: [...e.provenance?.records ?? [], ...t.provenance.records.map((y) => ({ ...structuredClone(y), id: i.get(y.id) }))] });
  const l = new Map(Object.keys(t.sketches ?? {}).map((y) => [y, Me()]));
  for (const [y, $] of Object.entries(t.sketches ?? {})) {
    e.sketches ?? (e.sketches = {});
    const E = structuredClone($);
    E.id = l.get(y), E.profile.id = Me(), delete E.artworkSourceId, delete E.artworkProfile, typeof E.plane == "object" && (E.plane = { face: Ei(E.plane.face, (C) => s.get(C)) }), e.sketches[E.id] = E;
  }
  const h = new Set(e.roots.map((y) => e.nodes[y].name));
  for (const [y, $] of Object.entries(t.nodes)) {
    const E = mr($);
    t.version >= 5 && E.provenance && (E.provenance = E.provenance.map((C) => i.get(C))), E.id = s.get(y), Oo(E) && (E.sketchId = l.get(E.sketchId)), E.kind === "exact-feature" && E.sketchId && (E.sketchId = l.get(E.sketchId)), E.kind === "boolean" && (E.inputs = E.inputs.map((C) => s.get(C))), (E.kind === "mirror" || E.kind === "split" || E.kind === "pattern" || E.kind === "exact-feature" || E.kind === "instance") && (E.source = s.get(E.source)), E.kind === "exact-feature" && Object.assign(E, go(E, (C) => s.get(C))), t.roots.includes(y) && n(E), e.nodes[E.id] = E;
  }
  t.parametric || Si(t, e, s);
  const u = t.roots.map((y) => s.get(y));
  e.roots.push(...u);
  for (const y of u)
    e.nodes[y].name = at(e.nodes[y].name, h), h.add(e.nodes[y].name);
  if (o && jc(e, t, s, o, l), t.version >= 8 && t.tracers?.length && (e.version < 8 && on(e), e.tracers = [...e.tracers ?? [], ...t.tracers.map((y) => ({ ...structuredClone(y), id: Me(), bodyId: s.get(y.bodyId) }))]), t.joints?.length && (e.joints = [...e.joints ?? [], ...Wi(t.joints, s, e.joints ?? [])]), t.assembly?.groups?.length) {
    const y = new Map(t.assembly.groups.map((C) => [C.id, Me()])), $ = e.assembly ?? { version: 1 }, E = (t.assembly.views ?? []).map((C) => ({ ...structuredClone(C), id: Me(), steps: C.steps.map((x) => ({ ...structuredClone(x), id: Me(), ...x.group !== void 0 ? { group: y.get(x.group) } : {}, ...x.bodies ? { bodies: x.bodies.map((V) => s.get(V)) } : {} })) }));
    e.assembly = { ...$, groups: [...$.groups ?? [], ...t.assembly.groups.map((C) => ({ ...structuredClone(C), id: y.get(C.id), members: C.members.map((x) => s.get(x)), ...C.parent !== void 0 ? { parent: y.get(C.parent) } : {} }))], ...E.length ? { views: [...$.views ?? [], ...E] } : {} };
  }
  if (t.assembly?.mates?.length) {
    const y = e.assembly ?? { version: 1 };
    e.assembly = { ...y, mates: [...y.mates ?? [], ...Oc(t.assembly.mates, s, Me)] };
  }
  if (t.instructions && (e.instructions = Dc(e.instructions, t.instructions, s, Me)), r && t.assembly?.suppressed?.length) {
    const y = e.assembly ?? { version: 1 };
    e.assembly = { ...y, suppressed: [...y.suppressed ?? [], ...t.assembly.suppressed.map(($) => s.get($))] };
  }
  return u;
}
function Pl(e, t) {
  const n = gi(t.position, { ...e, scale: [1, 1, 1] });
  return t.rotation.every((o) => o === 0) ? { position: n, rotation: [...e.rotation], scale: [...t.scale] } : { position: n, rotation: jo(Rl(xr(e.rotation), xr(t.rotation))), scale: [...t.scale] };
}
const Rl = (e, t) => {
  const n = new Array(9).fill(0);
  for (let o = 0; o < 3; o++)
    for (let r = 0; r < 3; r++)
      for (let s = 0; s < 3; s++)
        n[o * 3 + r] += e[o * 3 + s] * t[s * 3 + r];
  return n;
}, Nt = (e) => e.assembly ?? { version: 1 };
function Ll(e, t, n) {
  Ve(e, 50);
  const o = Nt(e), r = t.map(() => Me()), s = t.map((i, l) => {
    if (i.parent !== void 0 && !(i.parent >= 0 && i.parent < l))
      throw new Error("Import groups must list parents first");
    return { id: r[l], name: i.name.trim().slice(0, 160) || d("STEP assembly"), members: i.members.map((h) => n[h]), ...i.parent !== void 0 ? { parent: r[i.parent] } : {}, ...i.source ? { source: structuredClone(i.source) } : {} };
  });
  e.assembly = { ...o, groups: [...o.groups ?? [], ...s] };
}
function Fl(e, t) {
  if (!e.roots.some((r) => e.nodes[r]?.kind === "instance"))
    return;
  const n = new Set(e.roots), o = (r) => r.transform.scale.every((s) => s === 1);
  for (const r of [...e.roots]) {
    const s = e.nodes[r];
    if (s?.kind !== "instance" || n.has(s.source) && e.nodes[s.source].kind !== "instance")
      continue;
    const i = s.source, l = e.nodes[i];
    if (l) {
      const u = e.roots.filter((E) => Ct(e.nodes[E]).includes(i)), y = u.length === 1 ? e.nodes[u[0]] : void 0;
      if (!!y && o(y) && (y.kind === "exact-feature" || y.kind === "boolean" && y.inputs[0] === i && (y.operation === "subtract" || !!y.useHoleRoles && y.inputs.slice(1).every((E) => e.nodes[E].role === "hole")))) {
        e.nodes[r] = { ...s, source: y.id, transform: Ha(s.transform, l.transform) };
        continue;
      }
    }
    const h = ki(e, r, l ? e : t, Me);
    e.assembly?.mates?.length && (e.assembly = { ...e.assembly, mates: $i(e.assembly.mates, r, (u) => h.get(u)) });
  }
}
const Hi = (e) => /\bfit\s*"/.test(e.source), kn = /* @__PURE__ */ new Map();
function br(e) {
  if (!Hi(e))
    return;
  if (kn.has(e.source))
    return kn.get(e.source);
  let t;
  try {
    t = Kt({ ...e, parameters: {} }).fits;
  } catch {
    t = void 0;
  }
  return kn.size > 64 && kn.delete(kn.keys().next().value), kn.set(e.source, t), t;
}
function _l(e, t) {
  const n = Vc(e), o = n ? br(t) : void 0;
  if (!(!n || !o))
    for (const [r, s] of Object.entries(o)) {
      const i = yi(s);
      if (!i)
        throw new Error(d`There is no fit “${s}”; printer fits lists them.`);
      const l = t.parameters[r];
      if (l !== void 0 && l.replace(/\s+/g, " ").trim() !== qc(Yc(n, i).value))
        throw new Error(d`${r} comes from the printer profile ${n.name} (fit “${i.name}”); change it there.`);
    }
}
function Or(e = jr(), t = {}) {
  const n = Object.freeze((t.kernels ?? []).map((g) => (_i(g), Object.freeze({ id: g.id, package: g.package, version: g.version }))));
  let o;
  function r(g, m, b) {
    const f = g.nodes[m];
    if (f?.kind !== "exact-feature" && f?.kind !== "surface")
      throw new Error(d("Select an exact feature"));
    if (!o)
      throw new Error(d("Exact display meshes can only be committed by the exact kernel."));
    if (b.sourceKey !== (f.kind === "surface" ? Qa(g, m) : ec(g, m)))
      throw new Error(d("The model changed while the exact kernel was running. Recompute the exact features again."));
    const k = b.sheet ? { sheet: !0, ...b.openEdges?.length ? { openEdges: b.openEdges.map((G) => Array.from(G)) } : {} } : {}, T = b.fit ? { fit: { maxDistance: b.fit.maxDistance, rmsDistance: b.fit.rmsDistance } } : {}, _ = { ...f, display: { sourceKey: b.sourceKey, positions: Array.from(b.positions), indices: Array.from(b.indices), ...k, ...T } };
    f.kind === "exact-feature" && f.operation === "join" && (b.sheet ? _.reference = !0 : delete _.reference), g.nodes[m] = _;
  }
  let s = er(qt(e)), i = [], l = 0, h = "Opened", u = !1, y = !1;
  const $ = [], E = [], C = /* @__PURE__ */ new Set(), x = /* @__PURE__ */ new Set(), V = (g) => {
    for (const m of [...x])
      try {
        m(g);
      } catch {
      }
  }, N = (g, m) => {
    x.size && V(Ls(g, m));
  }, P = () => ({ document: s, selection: Object.freeze([...i]), revision: l, canUndo: !!$.length, canRedo: !!E.length, label: h }), q = () => {
    for (const g of [...C])
      g(P());
  }, Y = () => ({ document: s, selection: [...i], label: h });
  function j(g, m, b) {
    const f = { ...s, ...s.version >= 8 && s.tracers ? { tracers: structuredClone(s.tracers) } : {}, roots: [...s.roots], ...s.joints ? { joints: structuredClone(s.joints) } : {}, ...s.parametric ? { parametric: structuredClone(s.parametric) } : {}, ...s.sketches ? { sketches: structuredClone(s.sketches) } : {}, nodes: Object.fromEntries(Object.entries(s.nodes).map(([K, ve]) => [K, mr(ve)])) }, k = m(f);
    Fl(f, s);
    const T = Zr(f);
    za(f), (f.printers || Object.values(f.nodes).some((K) => K.kind === "code" && Hi(K.program) || K.kind === "hole" && !!K.standard.printerFit)) && (f.version < tr && Ve(f, tr), rs(f, br)), f.printers && f.version < os && f.printers.profiles.some((K) => Object.keys(K.fits).some((ve) => yi(ve)?.kind === "play")) && Ve(f, os), f.version < ss && (f.printers?.profiles.some((K) => Object.keys(K.fits).some(Jr)) || Object.values(f.nodes).some((K) => K.kind === "hole" && !!K.standard.printerFit && Jr(K.standard.printerFit) || K.kind === "code" && Object.values(br(K.program) ?? {}).some(Jr))) && Ve(f, ss), Ol(s, f), Ja(f), (u || f.version >= 6 && f.modelSource) && (Wt(f), f.version = Math.max(6, f.version), f.modelSource = { version: 1, language: "brickwright-design", source: is(f.modelSource?.source, f) }), f.version < po && Va(f) && Ve(f, po), f.version < kr && wi(f) && Ve(f, kr), f.version < mo && qa(f) && Ve(f, mo), zr(f);
    for (const K of T)
      gr(f, K);
    if (b && !Ot(f, b))
      throw new Error("Recorded command no longer matches the current model rules");
    for (const [K, ve] of Object.entries(f.nodes)) {
      const pe = s.nodes[K];
      pe && Nl(ve, pe) && (f.nodes[K] = pe);
    }
    const _ = (K) => {
      const { nodes: ve, ...pe } = K;
      return pe;
    };
    if (zt(_(f), _(s)) && Object.keys(f.nodes).length === Object.keys(s.nodes).length && Object.entries(f.nodes).every(([K, ve]) => s.nodes[K] === ve))
      return;
    const G = er(f), Z = k ?? i.filter((K) => !!G.nodes[K]), he = x.size ? Ls(Cl(s, G, g, Z, o), g) : void 0;
    $.push(Y()), $.length > 100 && $.shift(), E.length = 0, s = G, i = Z, h = g, l++, he && V(he), q();
  }
  function O(g, m, b = []) {
    j(g, (f) => {
      const k = structuredClone(f.printers ?? { profiles: [] });
      if (m(k), k.profiles.length > as)
        throw new Error(d`At most ${as} printer profiles`);
      if (k.active !== void 0 && !k.profiles.some((T) => T.id === k.active) && delete k.active, k.profiles.length ? f.printers = k : delete f.printers, b.length) {
        f.version < tr && Ve(f, tr), rs(f, br);
        for (const { id: T, display: _ } of b)
          r(f, T, _);
      }
    });
  }
  function Q(g, m = /* @__PURE__ */ new Map()) {
    j("Edit parameters", (b) => {
      b.version === 1 && (b.version = 2), b.version < cs && g.bindings.some((f) => Za(f.property) !== void 0) && (Wt(b), b.version = cs), b.parametric = structuredClone(g);
      for (const [f, k] of m)
        _n(b, f, { profile: k });
    });
  }
  function ie(g, m) {
    if (m.throwIfAborted(), y || l !== g)
      throw new Error(d("The model changed while solving outline constraints. Apply again."));
  }
  async function le(g, m, b, f, k) {
    ie(k, f);
    const T = /* @__PURE__ */ new Map();
    for (const { sketch: _, profile: G, request: Z, curves: he, chordsSatisfied: K } of sr(g, m))
      try {
        const ve = K ? G.points : await b(structuredClone(Z), f);
        if (ie(k, f), !xi(Z, ve))
          throw new Error(d("The solved outline did not meet every constraint."));
        const pe = Ya(ve, G.bulges, he), H = { ...G, points: structuredClone(ve), ...pe ? { bulges: pe } : {} }, te = T.get(_.id) ?? _.profile;
        T.set(_.id, te.kind === "region" ? { ...te, loops: te.loops.map((ye) => ye.id === G.id ? H : ye) } : H);
      } catch (ve) {
        ie(k, f);
        const pe = ve instanceof Error ? ve.message : String(ve);
        throw new Error(d`Outline “${_.name}”: ${pe}`);
      }
    for (const _ of Object.values(m.sketches ?? {})) {
      const G = T.get(_.id) ?? _.profile;
      if (!(G?.kind !== "region" || G.edgeMatches === void 0))
        try {
          const Z = await Wa(G, (he) => $r(he, m), async (he, K) => (ie(k, K), b(he, K)), f);
          ie(k, f), Z !== G && T.set(_.id, Z);
        } catch (Z) {
          ie(k, f);
          const he = Z instanceof Error ? Z.message : String(Z);
          throw new Error(d`Outline “${_.name}”: ${he}`);
        }
    }
    return T;
  }
  const z = /* @__PURE__ */ new WeakSet(), W = () => {
    if (s.version < 6 && Object.hasOwn(s, "modelSource"))
      throw new Error(d("Legacy modelSource data cannot be overwritten"));
    Wt(s);
  };
  function re(g, m) {
    if (W(), m.expectedRevision !== void 0 && m.expectedRevision !== l)
      throw new Error(d("The design changed while editing source. Reload or merge your draft."));
    let b = Xa(g, s, { regenerate: m.regenerate });
    for (const [T, _] of Object.entries(s.nodes)) {
      const G = b.nodes[T];
      if (G && s.version >= 5 && _.provenance?.some((Z) => !G.provenance?.includes(Z)))
        throw new Error(d("Keep source attribution on retained geometry"));
    }
    for (const T of Object.values(b.nodes))
      if (T.kind === "boolean" && T.inputs.some((_) => b.nodes[_]?.reference))
        throw new Error(d("Reference helpers cannot be combined into printable solids"));
    const f = [], k = (T) => {
      const { name: _, color: G, transform: Z, physics: he, provenance: K, generator: ve, ...pe } = T;
      return pe;
    };
    for (const [T, _] of Object.entries(s.nodes)) {
      const G = b.nodes[T];
      if (!_.generator || !G?.generator)
        continue;
      const Z = /* @__PURE__ */ new Set(), he = (K) => {
        if (Z.has(K))
          return;
        Z.add(K);
        const ve = s.nodes[K];
        Ct(ve).forEach(he);
      };
      he(T);
      for (const K of Z)
        if (K !== T && !Ot(s.nodes[K], b.nodes[K]))
          throw new Error(d("Edit generated construction through its recipe, or detach the generator"));
      if (!Ot(k(_), k(G)))
        throw new Error(d("Edit generated construction through its recipe, or detach the generator"));
      Ot(_.generator, G.generator) || f.push(T);
    }
    for (const [T, _] of Object.entries(b.nodes))
      _.generator && !s.nodes[T]?.generator && f.push(T);
    for (const [T, _] of Object.entries(s.nodes))
      _.generator && b.nodes[T] && !b.nodes[T].generator && b.nodes[T].physics && (b.nodes[T].physics = { ...b.nodes[T].physics, sourcePreset: void 0 });
    if (f.length) {
      if (!m.regenerate)
        throw new Error(d("Generator source edits need the shape reconstruction callback"));
      const T = { ...b };
      delete T.modelSource;
      const _ = Or(T);
      try {
        for (const G of f)
          _.replaceGenerated(G, m.regenerate(b.nodes[G].generator, b.nodes[G].name));
        b = structuredClone(_.state.document);
      } finally {
        _.dispose();
      }
    }
    return delete b.modelSource, b;
  }
  function ee(g, m, b) {
    if (y || l !== b)
      throw new Error(d("The design changed while editing source. Reload or merge your draft."));
    m.modelSource = { version: 1, language: "brickwright-design", source: is(g, m) };
    const f = Object.freeze({ document: er(qt(m)), revision: b });
    return z.add(f), f;
  }
  function ae(g, m = {}) {
    const b = l, f = s, k = re(g, m);
    if (ns(k), sr(f, k).length)
      throw new Error(d("This source edit requires solving its outline constraints."));
    const T = Zr(k);
    zr(k);
    for (const _ of T)
      gr(k, _);
    return ee(g, k, b);
  }
  const ce = {
    get state() {
      return P();
    },
    // Labels describe the actions restored by each undo/redo, without copying geometry.
    get history() {
      return { past: $.map((g, m) => $[m + 1]?.label ?? h), future: [...E].reverse().map((g) => g.label) };
    },
    /** The model as it was `steps` Undo steps ago (1: before the last edit), read-only; undefined
     * past the start of the history. For comparisons (`diff undo <n>`); it changes nothing. */
    pastDocument(g) {
      return Number.isSafeInteger(g) && g >= 1 ? $[$.length - g]?.document : void 0;
    },
    get modelSource() {
      return s.version >= 6 && s.modelSource ? s.modelSource.source : Ua(s);
    },
    enableModelSource() {
      W(), u = !0;
    },
    /** True after `enableModelSource`: every commit keeps the model source up to date. */
    get modelSourceLive() {
      return u;
    },
    prepareModelSource: ae,
    async prepareModelSourceWithOutlineSolve(g, m, b, f) {
      const k = l, T = s;
      ie(k, f);
      const _ = re(g, m);
      ns(_);
      const G = await le(T, _, b, f, k);
      ie(k, f);
      for (const [he, K] of G)
        _.sketches[he] = { ..._.sketches[he], profile: K };
      const Z = Zr(_);
      zr(_);
      for (const he of /* @__PURE__ */ new Set([...G.keys(), ...Z]))
        gr(_, he);
      return ee(g, _, k);
    },
    applyPreparedModelSource(g) {
      if (y || !z.has(g) || g.revision !== l)
        throw new Error(d("The design changed while editing source. Reload or merge your draft."));
      const m = l;
      return j("Edit model source", (b) => (Wr(b, structuredClone(g.document)), i.filter((f) => !!b.nodes[f]))), z.delete(g), l !== m;
    },
    applyModelSource(g, m = {}) {
      return ce.applyPreparedModelSource(ae(g, m));
    },
    subscribe(g) {
      return C.add(g), () => {
        C.delete(g);
      };
    },
    /** Stream accepted model actions; this transient journal is not saved in the model. */
    subscribeCommands(g) {
      return x.add(g), () => {
        x.delete(g);
      };
    },
    /** Kernels this session accepts in recorded commands. */
    get kernels() {
      return n;
    },
    /** Commits made while `run` executes contain this kernel's output; their records carry its
     * identity so replay can refuse another kernel version. The kernel must be one of `kernels`. */
    withKernel(g, m) {
      const b = n.find((k) => k.id === g.id && k.package === g.package && k.version === g.version);
      if (!b)
        throw new Error(`This session does not provide the ${g.id} kernel (${g.package} ${g.version})`);
      if (o && o !== b)
        throw new Error("Only one kernel can record an edit");
      const f = o;
      o = b;
      try {
        return m();
      } finally {
        o = f;
      }
    },
    /** Replay data through the same validation and Undo boundary used by the GUI. */
    executeCommand(g) {
      const m = typeof g == "string" ? Al(g) : vr(g), b = l;
      if (m.kind === "undo")
        return ce.undo(), l !== b;
      if (m.kind === "redo")
        return ce.redo(), l !== b;
      if (m.kind === "select") {
        if (!m.ids.every((_) => Object.hasOwn(s.nodes, _)))
          throw new Error("Select existing objects");
        const T = !Ot(i, m.ids);
        return ce.select(m.ids), T;
      }
      const f = jl(s, m, { kernels: n }), k = () => j(m.label, (T) => (Wr(T, structuredClone(f)), [...m.selection]), f);
      return m.context?.kernel ? ce.withKernel(m.context.kernel, k) : k(), l !== b;
    },
    select(g) {
      const m = [...new Set(g)].filter((b) => Object.hasOwn(s.nodes, b));
      Ot(m, i) || (i = m, N({ version: 1, kind: "select", ids: [...i] }, i.length ? `Select ${i.length} object${i.length === 1 ? "" : "s"}` : "Clear selection"), q());
    },
    /** Record reviewed source metadata for existing geometry; no fetching or insertion. */
    attachProvenance(g, m) {
      j("Record model provenance", (b) => {
        if (!g.length || !g.every((T) => Object.hasOwn(b.nodes, T)))
          throw new Error("Select existing objects for model provenance");
        Wt(b);
        const f = structuredClone(m), k = b.provenance?.records.find((T) => T.id === f.id);
        if (k && JSON.stringify(k) !== JSON.stringify(f))
          throw new Error("Source record identity already exists with different metadata");
        b.version = Math.max(b.version, 5), b.provenance = { version: 1, records: [...b.provenance?.records ?? [], ...k ? [] : [f]] };
        for (const T of g)
          b.nodes[T].provenance = [.../* @__PURE__ */ new Set([...b.nodes[T].provenance ?? [], f.id])];
      });
    },
    rename(g) {
      j("Rename design", (m) => {
        m.title = g;
      });
    },
    /** One atomic assembly edit, preserving project identity and all prior Undo.
     * A fully mutable candidate keeps extension code away from frozen snapshots. */
    editAssembly(g, m, b = {}) {
      if (b.expectedRevision !== void 0 && b.expectedRevision !== l)
        throw new Error(d("The design changed before this edit could be applied."));
      const f = structuredClone(s);
      if (m(f) !== void 0)
        throw new Error("Assembly edits must finish synchronously");
      if (f.id !== s.id)
        throw new Error("Assembly edits must keep the project identity");
      j(g, (T) => {
        Wr(T, f);
      });
    },
    /** Groups top-level bodies under a name, in one Undo step (document version 50). The bodies
     * leave any group they were in. Returns the new group's id. */
    groupBodies(g, m, b = {}) {
      const f = Me();
      return j("Group bodies", (k) => {
        const T = [...new Set(m)];
        if (!T.length || !T.every((he) => k.roots.includes(he)))
          throw new Error(d("Select top-level bodies to group"));
        const _ = g.trim();
        if (!_ || _.length > 160 || /[\u0000-\u001f]/.test(_))
          throw new Error(d("Name the group (at most 160 characters)"));
        Ve(k, 50);
        const G = Nt(k);
        if (b.parent !== void 0 && !G.groups?.some((he) => he.id === b.parent))
          throw new Error(d("The parent group does not exist"));
        const Z = (G.groups ?? []).map((he) => ({ ...he, members: he.members.filter((K) => !T.includes(K)) }));
        return Z.push({ id: f, name: _, members: T, ...b.parent !== void 0 ? { parent: b.parent } : {} }), k.assembly = { ...G, groups: Z }, T;
      }), f;
    },
    renameGroup(g, m) {
      j("Rename group", (b) => {
        const f = m.trim();
        if (!f || f.length > 160 || /[\u0000-\u001f]/.test(f))
          throw new Error(d("Name the group (at most 160 characters)"));
        const k = Nt(b);
        if (!k.groups?.some((T) => T.id === g))
          throw new Error(d("The group does not exist"));
        b.assembly = { ...k, groups: k.groups.map((T) => T.id === g ? { ...T, name: f } : T) };
      });
    },
    /** Linked instances of a top-level body (document version 51), one per placement (rotation and
     * position; an instance of an instance links to its source). One Undo step; returns the ids. */
    addInstances(g, m, b = {}) {
      const f = m.map(() => Me());
      return j("Add linked instances", (k) => {
        const T = k.nodes[g];
        if (!T || !k.roots.includes(g))
          throw new Error(d("Select a top-level body to link"));
        const _ = T.kind === "instance" ? k.nodes[T.source] : T;
        if (_.reference || _.role === "hole")
          throw new Error(d("Reference helpers and holes cannot have linked instances"));
        if (!m.length)
          throw new Error(d("Give at least one placement"));
        if (Object.values(k.nodes).filter((Z) => Z.kind === "instance").length + m.length > As)
          throw new Error(d`At most ${As} linked instances`);
        Ve(k, ms);
        const G = new Set(k.roots.map((Z) => k.nodes[Z].name));
        return m.forEach((Z, he) => {
          const K = at(b.names?.[he]?.trim() || d`${_.name} instance`, G);
          G.add(K), k.nodes[f[he]] = { id: f[he], kind: "instance", instanceVersion: 1, source: _.id, name: K, color: _.color, transform: { position: [...Z.position], rotation: [...Z.rotation], scale: [1, 1, 1] }, ..._.physics ? { physics: structuredClone(_.physics) } : {} }, k.roots.push(f[he]);
        }), f;
      }), f;
    },
    /** Makes linked instances independent copies of their source (same shape and place), in one Undo step. */
    unlinkInstances(g) {
      j("Unlink instances", (m) => {
        const b = [...new Set(g)];
        if (!b.length || !b.every((f) => m.nodes[f]?.kind === "instance"))
          throw new Error(d("Select linked instances"));
        for (const f of b) {
          const k = ki(m, f, m, Me);
          m.assembly?.mates?.length && (m.assembly = { ...m.assembly, mates: $i(m.assembly.mates, f, (T) => k.get(T)) });
        }
        return b;
      });
    },
    /** Replaces the mates (document version 51) and moves bodies to the placements solved for them,
     * in one Undo step. */
    setMates(g, m, b = []) {
      j(g, (f) => {
        m.length && Ve(f, Ic(m));
        const k = Nt(f), T = { ...k };
        m.length ? T.mates = structuredClone([...m]) : delete T.mates, f.assembly = T;
        for (const { id: _, transform: G } of b) {
          if (!f.roots.includes(_))
            throw new Error(d("Object does not exist"));
          const Z = { ...f.nodes[_], transform: structuredClone(G) };
          or(f, Z), f.nodes[_] = Z;
        }
      });
    },
    /** Sets the bodies the mates never move (document version 53). With none, each connected set
     * of mated bodies keeps the first body of its first mate in place, as before. Moves nothing. */
    setGroundedBodies(g) {
      j("Ground bodies", (m) => {
        const b = [...new Set(g)];
        if (b.some((T) => !m.roots.includes(T)))
          throw new Error(d("Object does not exist"));
        const f = Nt(m), k = { ...f };
        b.length ? (Ve(m, Cc), k.grounded = b) : delete k.grounded, m.assembly = k;
      });
    },
    /** Dissolves a group: its bodies and subgroups move to its parent (or the top level). */
    ungroup(g) {
      j("Ungroup", (m) => {
        const b = Nt(m), f = b.groups?.find((_) => _.id === g);
        if (!f)
          throw new Error(d("The group does not exist"));
        let k = b.groups.filter((_) => _.id !== g).map((_) => _.parent === g ? f.parent !== void 0 ? { ..._, parent: f.parent } : (({ parent: G, ...Z }) => Z)(_) : _);
        f.parent !== void 0 && (k = k.map((_) => _.id === f.parent ? { ..._, members: [..._.members, ...f.members] } : _));
        const T = b.views?.map((_) => ({ ..._, steps: _.steps.flatMap((G) => {
          if (G.group !== g)
            return [G];
          const Z = Ac(b, g);
          return Z.length ? [{ id: G.id, bodies: Z, direction: G.direction, distance: G.distance }] : [];
        }) }));
        m.assembly = { ...b, groups: k, ...T ? { views: T } : {} };
      });
    },
    /** Adds an exploded view, or replaces the one with the same id. */
    setExplodedView(g) {
      j("Edit exploded view", (m) => {
        Ve(m, 50);
        const b = Nt(m), f = b.views ?? [], k = structuredClone(g);
        m.assembly = { ...b, views: f.some((T) => T.id === g.id) ? f.map((T) => T.id === g.id ? k : T) : [...f, k] };
      });
    },
    removeExplodedView(g) {
      j("Remove exploded view", (m) => {
        const b = Nt(m);
        if (!b.views?.some((f) => f.id === g))
          throw new Error(d("The exploded view does not exist"));
        m.assembly = { ...b, views: b.views.filter((f) => f.id !== g) };
      });
    },
    /** Leaves top-level bodies out of the model (or puts them back), in one Undo step. */
    setSuppressed(g, m) {
      j(m ? "Suppress bodies" : "Unsuppress bodies", (b) => {
        const f = [...new Set(g)];
        if (!f.length || !f.every((G) => b.roots.includes(G)))
          throw new Error(d("Select top-level bodies"));
        m && Ve(b, 50);
        const k = Nt(b), T = new Set(k.suppressed ?? []);
        for (const G of f)
          m ? T.add(G) : T.delete(G);
        if (m && b.roots.every((G) => T.has(G)))
          throw new Error(d("At least one body must stay in the model"));
        const _ = { ...k };
        T.size ? _.suppressed = b.roots.filter((G) => T.has(G)) : delete _.suppressed, b.assembly = _;
      });
    },
    /** Saves the current parameters and suppression as a named configuration (replacing one of
     * that name), and makes it the active one. Returns its id. */
    saveConfiguration(g) {
      let m = Me();
      return j("Save configuration", (b) => {
        Ve(b, 50);
        const f = Nt(b), k = f.configurations?.find((_) => _.name === g.trim());
        k && (m = k.id);
        const T = Ec(b, g, m);
        if (!k && (f.configurations?.length ?? 0) >= 64)
          throw new Error(d("At most 64 configurations"));
        b.assembly = { ...f, configurations: k ? f.configurations.map((_) => _.id === m ? T : _) : [...f.configurations ?? [], T], active: m };
      }), m;
    },
    /** Switches to a configuration: its parameter values and suppressed bodies, in one Undo step. */
    useConfiguration(g) {
      const m = s.assembly?.configurations?.find((b) => b.id === g || b.name === g);
      if (!m)
        throw new Error(d`Unknown configuration: ${g}`);
      if (sr(s, { ...s, parametric: s.parametric ? { ...s.parametric, parameters: Object.fromEntries(Object.entries(s.parametric.parameters).map(([b, f]) => [b, m.parameters[b] !== void 0 ? { ...f, expression: m.parameters[b] } : f])) } : void 0 }).length)
        throw new Error(d("This configuration changes parameters that drive constrained outlines; apply it from the Parameters panel."));
      j("Use configuration", (b) => {
        Sc(b, m);
      });
    },
    removeConfiguration(g) {
      j("Remove configuration", (m) => {
        const b = Nt(m), f = b.configurations?.find((T) => T.id === g || T.name === g);
        if (!f)
          throw new Error(d`Unknown configuration: ${g}`);
        const k = { ...b, configurations: b.configurations.filter((T) => T !== f) };
        k.active === f.id && delete k.active, m.assembly = k;
      });
    },
    /** `newSheetId`: the id of a new sheet (a replayed `drawing new`); otherwise a fresh one. */
    saveDrawingSheet(g, m, b) {
      const f = m ?? b ?? Me();
      return j(m ? "Edit drawing sheet" : "Add drawing sheet", (k) => {
        const T = ys(g.source), _ = ys(g.source) ? void 0 : ws(k, g.source);
        if (T ? !wc(k) : !_)
          throw new Error(d("Choose an available drawing source."));
        const G = k.drawings ?? [];
        if (m && !G.some((I) => I.id === f))
          throw new Error(d("Drawing sheet does not exist."));
        if (!m && G.some((I) => I.id === f))
          throw new Error(d`A drawing sheet with id ${f} exists.`);
        const Z = { ...structuredClone(g), id: f }, he = Z.annotations?.filter((I) => [I.from, I.to].some((B) => xs(B) || ks(B))) ?? [], K = he.filter((I) => I.sketchId === _?.sketch.id), ve = Z.dimensionSets?.filter((I) => I.sketchId === _?.sketch.id && [I.origin, ...I.anchors].some(xs)) ?? [];
        if (_ && (K.length || ve.length)) {
          const I = $s(_.sketch.profile, Me);
          for (const B of K)
            B.from = I.get(B.from) ?? B.from, B.to && (B.to = I.get(B.to) ?? B.to);
          for (const B of ve)
            B.origin = I.get(B.origin) ?? B.origin, B.anchors = B.anchors.map((we) => I.get(we) ?? we);
        }
        const pe = /* @__PURE__ */ new Map(), H = (Array.isArray(Z.distanceDimensions) ? Z.distanceDimensions : []).flatMap((I) => [I?.from, I?.to]).flatMap((I) => I && "curve" in I ? [{ bodyId: I.bodyId, source: I.curve }] : []);
        for (const I of [...Array.isArray(Z.curveDimensions) ? Z.curveDimensions : [], ...H]) {
          const B = I?.source;
          if (!B || B === "cylinder" || vs(B) || !ks(B.anchor))
            continue;
          const we = ws(k, { ...B, featureId: I.bodyId });
          if (!we)
            continue;
          let F = pe.get(B.sketchId);
          F || (F = $s(we.sketch.profile, Me), pe.set(B.sketchId, F)), B.anchor = F.get(B.anchor) ?? B.anchor;
        }
        const te = Z.annotations?.some((I) => I.kind === "aligned"), ye = Z.annotations?.some((I) => I.kind === "radius" || I.kind === "arc-length"), Je = Z.explode !== void 0 ? 50 : Z.exactEdges !== void 0 || Z.autoDimensions !== void 0 ? xc : Z.titleBlock !== void 0 ? 29 : T ? Z.curveDimensions !== void 0 ? 27 : Z.section?.additionalJogs !== void 0 ? 26 : Z.edgeDimensions !== void 0 ? 25 : Z.section?.jog !== void 0 ? 24 : Z.section !== void 0 ? 23 : Z.partsList === void 0 ? 21 : 22 : ye ? 20 : te ? 19 : he.length ? 18 : Z.section?.jog !== void 0 ? 17 : Z.annotations !== void 0 ? 11 : Z.section ? 10 : 9, ut = Z.dimensionSets !== void 0 ? kc : Z.zones !== void 0 ? $c : Z.datums !== void 0 || Z.tolerances !== void 0 ? vc : Je;
        k.version < ut && (k.version = ut), (Z.distanceDimensions !== void 0 || Array.isArray(Z.edgeDimensions) && Z.edgeDimensions.some((I) => I?.faces !== void 0) || Array.isArray(Z.curveDimensions) && Z.curveDimensions.some((I) => I?.source && vs(I.source))) && k.version < Ms && (k.version = Ms), Mc(Z) && k.version < Ss && (k.version = Ss), Z.bendTable !== void 0 && k.version < Es && (k.version = Es), k.drawings = m ? G.map((I) => I.id === f ? Z : I) : [...G, Z];
      }), f;
    },
    removeDrawingSheet(g) {
      j("Remove drawing sheet", (m) => {
        if (!m.drawings?.some((b) => b.id === g))
          throw new Error(d("Drawing sheet does not exist."));
        m.drawings = m.drawings.filter((b) => b.id !== g);
      });
    },
    setParametric(g) {
      if (sr(s, { ...s, parametric: g }).length)
        throw new Error(d("This parameter edit requires solving its outline constraints."));
      Q(g);
    },
    async setParametricWithOutlineSolve(g, m, b) {
      const f = l, k = structuredClone(g), T = await le(s, { ...s, parametric: k }, m, b, f);
      ie(f, b), Q(k, T);
    },
    detachGenerator(g) {
      j("Detach shape generator", (m) => {
        if (!m.nodes[g]?.generator)
          throw new Error(d("No generator to detach"));
        if (yc(m.nodes[g]))
          throw new Error(d("Cube edges are linked; use a Box for independent dimensions"));
        delete m.nodes[g].generator, m.nodes[g].physics && (m.nodes[g].physics = { ...m.nodes[g].physics, sourcePreset: void 0 });
      });
    },
    replaceGenerated(g, m, b = {}) {
      const f = qt(m);
      if (f.roots.length !== 1 || f.joints?.length || f.parametric || f.sketches || f.version >= 5 && f.provenance)
        throw new Error(d("Expected one generated body"));
      j(b.label ?? "Edit shape parameters", (k) => {
        k.version >= 5 && Wt(f);
        const T = k.nodes[g];
        if (!T)
          throw new Error(d("Object does not exist"));
        if (b.resetScale && k.parametric?.bindings.some((pe) => pe.nodeId === g && ["scaleX", "scaleY", "scaleZ"].includes(pe.property)))
          throw new Error(d("Detach driving scale expressions before rebuilding"));
        if (b.resetScale) {
          const pe = /* @__PURE__ */ new Set(), H = (te) => {
            if (!pe.has(te)) {
              pe.add(te);
              for (const ye of Object.values(k.nodes))
                if (Ct(ye).includes(te)) {
                  if (ye.transform.scale.some((Je) => Math.abs(Je - 1) > 1e-9))
                    throw new Error(d("Reset parent scaling before rebuilding this body"));
                  H(ye.id);
                }
            }
          };
          H(g);
        }
        const _ = /* @__PURE__ */ new Set(), G = (pe) => {
          if (_.has(pe))
            return;
          _.add(pe);
          const H = k.nodes[pe];
          Ct(H).forEach(G);
        };
        if (G(g), k.parametric?.bindings.some((pe) => _.has(pe.nodeId) && pe.nodeId !== g))
          throw new Error(d("Detach driving expressions on the construction operands before regenerating"));
        const Z = (pe, H = /* @__PURE__ */ new Set()) => {
          if (pe === g)
            return !0;
          if (H.has(pe))
            return !1;
          H.add(pe);
          const te = k.nodes[pe];
          return Ct(te).some((ye) => Z(ye, H));
        };
        if (k.joints?.some((pe) => Z(pe.bodyA) || Z(pe.bodyB)))
          throw new Error(d("Detach joints before regenerating their bodies"));
        const he = new Map(Object.keys(f.nodes).map((pe) => [pe, pe === f.roots[0] ? g : Me()]));
        for (const [pe, H] of Object.entries(f.nodes)) {
          const te = mr(H);
          te.id = he.get(pe), te.kind === "boolean" && (te.inputs = te.inputs.map((ye) => he.get(ye))), (te.kind === "mirror" || te.kind === "split" || te.kind === "pattern" || te.kind === "exact-feature") && (te.source = he.get(te.source)), te.kind === "exact-feature" && Object.assign(te, go(te, (ye) => he.get(ye))), k.nodes[te.id] = te;
        }
        const K = k.version >= 5 ? [...new Set([..._].flatMap((pe) => s.nodes[pe]?.provenance ?? []))] : [];
        k.version < 5 && Object.hasOwn(T, "provenance") && (k.nodes[g].provenance = structuredClone(T.provenance));
        const ve = k.nodes[g];
        return K.length && (ve.provenance = K), ve.name = T.name, ve.color = T.color, T.role && (ve.role = T.role), ve.transform = structuredClone(T.transform), b.resetScale && (ve.transform.scale = [1, 1, 1]), T.physics && ve.physics && (ve.physics = { ...ve.physics, densityKgM3: T.physics.densityKgM3, friction: T.physics.friction, restitution: T.physics.restitution, motion: T.physics.motion }), k.version === 1 && (k.version = 2), rr(k), [g];
      });
    },
    addCode(g, m = "Code object", b = {}) {
      const f = Me();
      return j("Add code object", (k) => (k.version = Math.max(k.version, 4), k.nodes[f] = { id: f, kind: "code", program: structuredClone(g), name: at(m, new Set(k.roots.map((T) => k.nodes[T].name))), color: "#76b7ce", transform: { ...ot(), position: b.position ?? [0, 0, 0] } }, k.roots.push(f), [f])), f;
    },
    /** `above`: exact features built on the object, computed again for the new program, in the same Undo step. */
    updateCode(g, m, b = []) {
      j("Edit code object", (f) => {
        _l(f, m);
        const k = f.nodes[g];
        if (k?.kind !== "code")
          throw new Error(d("Select a code object"));
        nn(f, g);
        const T = { ...k, program: structuredClone(m) };
        or(f, T), T.physics && !Ot(k.program, m) && (T.physics = { ...T.physics }, delete T.physics.collisionAssembly), f.nodes[g] = T;
        for (const { id: _, display: G } of b)
          r(f, _, G);
      });
    },
    /** Rebuild the revision-1 (triangulated) lofts of these code objects, or of every code object,
     * as ruled surfaces (CAD Script revision 2): one Undo step that changes their geometry. */
    upgradeLofts(g) {
      let m = [];
      return j("Upgrade lofts to ruled surfaces", (b) => {
        const f = g ? [...new Set(g)] : Object.keys(b.nodes);
        if (g && f.some((k) => b.nodes[k]?.kind !== "code"))
          throw new Error(d("Select a code object"));
        if (m = f.filter((k) => {
          const T = b.nodes[k];
          return T.kind === "code" && Yi(T.program);
        }), !m.length)
          throw new Error(d("No triangulated lofts to upgrade"));
        for (const k of m) {
          nn(b, k);
          const T = b.nodes[k], _ = { ...T, program: { ...structuredClone(T.program), version: 2 } };
          _.physics && (_.physics = { ..._.physics }, delete _.physics.collisionAssembly), b.nodes[k] = _;
        }
      }), m;
    },
    addSketch(g, m = {}) {
      const b = Me();
      return j("Add sketch", (f) => {
        dn(f, g), f.sketches ?? (f.sketches = {});
        const k = m.artworkSourceId === void 0 ? {} : { artworkSourceId: m.artworkSourceId };
        m.artworkProfile !== void 0 && f.version < 40 ? f.version = 40 : m.artworkSourceId !== void 0 && f.version < 39 && (f.version = 39), f.sketches[b] = {
          version: 1,
          id: b,
          name: m.name ?? "Sketch",
          plane: m.plane ?? "XY",
          profile: structuredClone(g),
          ...k,
          ...m.artworkProfile === void 0 ? {} : { artworkProfile: structuredClone(m.artworkProfile) }
        };
      }), b;
    },
    extrudeSketch(g, m = {}) {
      const b = Me();
      return j("Extrude sketch", (f) => (f.version = Math.max(f.version, 3), f.nodes[b] = { id: b, kind: "extrusion", featureVersion: 1, sketchId: g, distance: m.distance ?? 10, symmetric: m.symmetric ?? !1, name: at(d("Extrusion"), new Set(f.roots.map((k) => f.nodes[k].name))), color: "#eea52b", transform: ot() }, f.roots.push(b), [b])), b;
    },
    addSketchExtrusion(g, m = {}) {
      const b = Me(), f = Me();
      return j("Add sketch extrusion", (k) => (dn(k, g), k.sketches ?? (k.sketches = {}), k.sketches[b] = { version: 1, id: b, name: m.name ?? "Sketch", plane: m.plane ?? "XY", profile: structuredClone(g) }, k.nodes[f] = { id: f, kind: "extrusion", featureVersion: 1, sketchId: b, distance: m.distance ?? 10, symmetric: m.symmetric ?? !1, name: at(d("Extrusion"), new Set(k.roots.map((T) => k.nodes[T].name))), color: "#eea52b", transform: { ...ot(), position: m.position ?? [0, 0, 0] } }, k.roots.push(f), [f])), f;
    },
    revolveSketch(g, m) {
      const b = Me();
      return j("Revolve sketch", (f) => Fs(f, b, g, m, m.position ?? [0, 0, 0])), b;
    },
    addSketchRevolution(g, m) {
      const b = Me(), f = Me();
      return j("Revolve sketch", (k) => (dn(k, g), k.sketches ?? (k.sketches = {}), k.sketches[f] = { version: 1, id: f, name: m.name, plane: m.plane, profile: structuredClone(g) }, Fs(k, b, f, m, m.position ?? [0, 0, 0]))), b;
    },
    editRevolution(g, m) {
      j("Edit sketch revolution", (b) => {
        const f = b.nodes[g];
        if (f?.kind !== "revolution")
          throw new Error(d("Object is not a revolution"));
        nn(b, g), m.sketch && _n(b, f.sketchId, m.sketch), f.angle = m.angle, m.axisOffset === void 0 ? delete f.axisOffset : f.axisOffset = m.axisOffset;
      });
    },
    closeSketchPath(g, m, b) {
      j("Close sketch path", (f) => {
        const k = f.sketches?.[g];
        if (k?.profile.kind !== "path" || k.profile.id !== m.id)
          throw new Error(d("Select an open sketch path"));
        gc({ ...k, ...b, profile: m }, f);
        const T = bc(m, f);
        f.sketches[g] = { ...k, name: b.name, plane: b.plane, profile: T };
      });
    },
    removeSketchPath(g) {
      j("Delete sketch path", (m) => {
        if (m.sketches?.[g]?.profile.kind !== "path")
          throw new Error(d("Select an open sketch path"));
        delete m.sketches[g];
      });
    },
    updateSketch(g, m) {
      j("Edit sketch", (b) => {
        _n(b, g, m);
      });
    },
    editExtrusion(g, m) {
      j("Edit sketch extrusion", (b) => {
        const f = b.nodes[g];
        if (f?.kind !== "extrusion")
          throw new Error(d("Object is not an extrusion"));
        nn(b, g), m.sketch && _n(b, f.sketchId, m.sketch), f.distance = m.distance, f.symmetric = m.symmetric;
      });
    },
    mirrorBody(g, m) {
      const b = Me();
      return j("Mirror body", (f) => Rn(f, b, { kind: "mirror", source: g, plane: m.plane, offset: m.offset })), b;
    },
    editMirror(g, m) {
      j("Edit mirror", (b) => {
        const f = b.nodes[g];
        if (f?.kind !== "mirror")
          throw new Error(d("Select a mirrored body"));
        Ln(b, g, f.kind), f.plane = m.plane, f.offset = m.offset;
      });
    },
    /** Split a top-level body at the plane `dot(point, n) = offset` (n the normalised `normal`,
     * world millimetres) into split nodes on the same source (document version 49), in one Undo
     * step: `both` (the default) replaces the body with its two sides, `positive` or `negative`
     * keeps one. Returns the new body ids, positive side first. */
    splitBody(g, m) {
      const b = !m.keep || m.keep === "both" ? ["positive", "negative"] : [m.keep], f = b.map(() => Me());
      return j("Split body", (k) => {
        const T = k.nodes[g], _ = k.roots.indexOf(g);
        if (_ < 0 || !T || T.reference)
          throw new Error(d("Select one top-level body to split"));
        if (T.role === "hole")
          throw new Error(d("Hole cutters cannot be split; split the body they cut"));
        if (k.joints?.some((he) => he.bodyA === g || he.bodyB === g))
          throw new Error(d("Detach this body’s joints before splitting it"));
        if (k.tracers?.some((he) => he.bodyId === g))
          throw new Error(d("Remove this body’s motion tracers before splitting it"));
        if (!(Math.hypot(...m.normal) > 1e-9) || !m.normal.every(Number.isFinite))
          throw new Error(d("The split plane needs a non-zero normal"));
        Ve(k, pc);
        const G = new Set(k.roots.map((he) => k.nodes[he].name)), Z = T.physics;
        return b.forEach((he, K) => {
          const ve = at(mc(T.name, he), G);
          G.add(ve), k.nodes[f[K]] = {
            id: f[K],
            kind: "split",
            splitVersion: 1,
            source: g,
            normal: [...m.normal],
            offset: m.offset,
            side: he,
            name: ve,
            color: T.color,
            transform: ot(),
            ...Z ? { physics: { version: 1, motion: Z.motion, densityKgM3: Z.densityKgM3, friction: Z.friction, restitution: Z.restitution, intent: "rigid", ...Z.material ? { material: Z.material } : {} } } : {}
          };
        }), k.roots.splice(_, 1, ...f), f;
      }), f;
    },
    /** Move a split's plane. The other side of the same split (a split node on the same source
     * with the same plane) moves with it, so the two halves stay complementary. */
    editSplit(g, m) {
      j("Edit split", (b) => {
        const f = b.nodes[g];
        if (f?.kind !== "split")
          throw new Error(d("Select a split body"));
        if (!(Math.hypot(...m.normal) > 1e-9) || !m.normal.every(Number.isFinite))
          throw new Error(d("The split plane needs a non-zero normal"));
        const k = (_) => _.kind === "split" && _.source === f.source && _.offset === f.offset && _.normal.every((G, Z) => G === f.normal[Z]), T = Object.values(b.nodes).filter(k);
        for (const _ of T) {
          Ln(b, _.id, "split");
          const G = b.nodes[_.id];
          G.normal = [...m.normal], G.offset = m.offset;
        }
      });
    },
    patternBody(g, m) {
      const b = Me();
      return j("Pattern body", (f) => Rn(f, b, { kind: "pattern", source: g, pattern: structuredClone(m) })), b;
    },
    editPattern(g, m) {
      j("Edit pattern", (b) => {
        const f = b.nodes[g];
        if (f?.kind !== "pattern")
          throw new Error(d("Select a patterned body"));
        Ln(b, g, f.kind), f.pattern = structuredClone(m);
      });
    },
    /** Exact fillet, chamfer, shell or draft of top-level bodies, in one Undo step (document version 41).
     * A `display` mesh is accepted only inside `withKernel` and only for the current model. */
    addExactFeatures(g) {
      if (!g.length)
        throw new Error(d("Select a top-level body for the exact feature"));
      const m = g.map((k) => k.id ?? Me()), f = new Set(g.map((k) => k.settings.operation)).size === 1 ? g[0].settings.operation : void 0;
      return j(f === "fillet" ? "Fillet body" : f === "chamfer" ? "Chamfer body" : f === "shell" ? "Shell body" : f === "draft" ? "Draft body" : f === "sheet" ? "Make sheet metal" : f === "flange" ? "Add flange" : f === "bend" ? "Bend sheet" : f === "cutout" ? "Cut sheet" : f === "extrude" ? "Extrude on face" : f === "cut" ? "Cut into face" : "Add exact features", (k) => (g.forEach((T, _) => {
        if (Object.hasOwn(k.nodes, m[_]))
          throw new Error(d("Object identity already exists"));
        Rn(k, m[_], { kind: "exact-feature", featureVersion: 1, source: T.source, ...Fn(T.settings) }), T.display && r(k, m[_], T.display);
      }), m)), m;
    },
    /** A plate of sheet metal in one Undo step (document version 61): a closed sketch extruded by the thickness,
     * as a sheet with its bend radius and K-factor. `sketch` is one of the model, or a new outline. */
    addSheetPlate(g) {
      const m = g.id ?? Me(), b = g.plateId ?? Me(), f = typeof g.sketch == "string" ? g.sketch : g.sketchId ?? Me();
      return j("Make sheet metal", (k) => {
        if ([m, b].some((T) => Object.hasOwn(k.nodes, T)))
          throw new Error(d("Object identity already exists"));
        return typeof g.sketch != "string" && (dn(k, g.sketch), k.sketches ?? (k.sketches = {}), k.sketches[f] = { version: 1, id: f, name: d("Plate"), plane: "XY", profile: structuredClone(g.sketch) }), k.version = Math.max(k.version, 3), k.nodes[b] = { id: b, kind: "extrusion", featureVersion: 1, sketchId: f, distance: g.thickness, symmetric: !1, name: at(d("Plate"), new Set(k.roots.map((T) => k.nodes[T].name))), color: "#9aa7b4", transform: { ...ot(), ...g.position ? { position: [...g.position] } : {} }, ...g.physics ? { physics: structuredClone(g.physics) } : {} }, k.roots.push(b), Rn(k, m, { kind: "exact-feature", featureVersion: 1, source: b, ...Fn(g.settings) }), k.nodes[m].name = at(d("Sheet"), new Set(k.roots.filter((T) => T !== m).map((T) => k.nodes[T].name))), g.display && r(k, m, g.display), [m];
      }), m;
    },
    /** A sketch on a face of a top-level body, extruded from it or cut into it, in one Undo step (document version 62).
     * `sketch` is a sketch of the model that lies on a face of `source`, or a new one. */
    addFaceSketchFeature(g) {
      const m = g.id ?? Me(), b = typeof g.sketch == "string" ? g.sketch : g.sketchId ?? Me();
      if (!Ba(g.settings.operation))
        throw new Error(d("Extrude or cut a sketch on a face."));
      return j(g.settings.operation === "cut" ? "Cut into face" : "Extrude on face", (f) => {
        if (Object.hasOwn(f.nodes, m))
          throw new Error(d("Object identity already exists"));
        if (typeof g.sketch != "string") {
          if (f.sketches?.[b])
            throw new Error(d("Object identity already exists"));
          dn(f, g.sketch.profile), f.sketches ?? (f.sketches = {}), f.sketches[b] = { version: 1, id: b, name: g.sketch.name ?? d("Sketch on face"), plane: gs(g.sketch.plane), profile: structuredClone(g.sketch.profile) };
        }
        return Rn(f, m, { kind: "exact-feature", featureVersion: 1, source: g.source, ...Fn({ ...g.settings, sketchId: b }) }), g.display && r(f, m, g.display), [m];
      }), m;
    },
    /** A sheet (document version 63) made from points or curves, as a reference body in one Undo step. */
    addSurface(g) {
      const m = g.id ?? Me();
      return j("Add surface", (b) => {
        if (Object.hasOwn(b.nodes, m))
          throw new Error(d("Object identity already exists"));
        Ve(b, yo);
        const f = bs(g.definition, b);
        delete f.distanceValue;
        const k = at(g.name?.trim() || d("Surface"), new Set(b.roots.map((T) => b.nodes[T].name)));
        return b.nodes[m] = { id: m, kind: "surface", surfaceVersion: 1, ...f, name: k, color: g.color ?? "#5fa8d3", reference: !0, transform: ot() }, b.roots.push(m), g.display && r(b, m, g.display), [m];
      }), m;
    },
    /** Change what a surface is made from. `above`: what is made of it, computed again, in the same Undo step. */
    editSurface(g, m, b, f = []) {
      j("Edit surface", (k) => {
        const T = k.nodes[g];
        if (T?.kind !== "surface")
          throw new Error(d("Select a surface"));
        nn(k, g);
        const _ = bs(m, k);
        delete _.distanceValue;
        const { id: G, name: Z, color: he, transform: K, reference: ve, provenance: pe, physics: H } = T;
        k.nodes[g] = { id: g, kind: "surface", surfaceVersion: 1, ..._, name: Z, color: he, transform: K, reference: ve, ...pe ? { provenance: pe } : {}, ...H ? { physics: H } : {} }, b && r(k, g, b);
        for (const te of f)
          r(k, te.id, te.display);
      });
    },
    /** Thicken, join or split with sheets (document version 63), in one Undo step. The bodies an entry uses (`source`, `others`)
     * leave the top level; the new ones take the place of the first. Two cuts may share their source and sheet (both sides). */
    addSurfaceFeatures(g) {
      if (!g.length)
        throw new Error(d("Select a sheet"));
      const m = g.map((f) => f.id ?? Me()), b = g[0].settings.operation;
      return j(b === "thicken" ? "Thicken sheet" : b === "join" ? "Join sheets" : "Cut with a sheet", (f) => {
        const k = [...new Set(g.flatMap((Z) => [Z.source, ...Z.others ?? []]))], T = new Set(f.roots.map((Z) => f.nodes[Z].name));
        for (const Z of k) {
          if (!f.roots.includes(Z))
            throw new Error(d("Select top-level bodies"));
          if (f.joints?.some((he) => he.bodyA === Z || he.bodyB === Z))
            throw new Error(d("Detach this body’s joints before adding an exact feature"));
          if (f.tracers?.some((he) => he.bodyId === Z))
            throw new Error(d("Remove this body’s motion tracers before adding an exact feature"));
          if (f.nodes[Z].role === "hole")
            throw new Error(d("Hole cutters cannot be split; split the body they cut"));
        }
        Ve(f, yo);
        const _ = f.roots.indexOf(g[0].source), G = [];
        return g.forEach((Z, he) => {
          const { operation: K } = Z.settings, ve = f.nodes[Z.source], pe = [...K === "split" ? [] : [Z.source], ...Z.others ?? []];
          if (!dc(K))
            throw new Error(d("Choose thicken, join or cut"));
          if (Object.hasOwn(f.nodes, m[he]))
            throw new Error(d("Object identity already exists"));
          for (const ye of pe)
            if (Vr(f, ye) === !1)
              throw new Error(d`${f.nodes[ye].name} is a solid, not a sheet. Thicken, join and cut take sheets.`);
          if (K === "split" && (Vr(f, Z.source) !== !1 || ve.reference))
            throw new Error(Vr(f, Z.source) ? hc(ve) : d("Reference helpers cannot be combined into printable solids"));
          const H = ve.physics, te = at(K === "join" && !Z.others?.length ? d`${ve.name}, closed` : K === "split" ? Z.settings.keep === "below" ? d`${ve.name} below the sheet` : d`${ve.name} above the sheet` : Ki(K, ve.name), T);
          T.add(te), f.nodes[m[he]] = {
            kind: "exact-feature",
            featureVersion: 1,
            source: Z.source,
            ...Z.others?.length ? { others: [...Z.others] } : {},
            ...Fn(Z.settings),
            id: m[he],
            name: te,
            color: K === "thicken" ? "#8fa3b5" : ve.color,
            transform: ot(),
            ...K === "join" ? { reference: !0 } : {},
            ...H && K === "split" ? { physics: structuredClone(H) } : {}
          }, Z.display && r(f, m[he], Z.display), G.push(m[he]);
        }), f.roots = f.roots.filter((Z) => !k.includes(Z)), f.roots.splice(Math.min(_, f.roots.length), 0, ...G), m;
      }), m;
    },
    /** Change an exact feature's settings. Without a new display the old mesh is dropped (stale). */
    /** `above`: features made on it, computed again for the new settings, in the same Undo step. `thickness`: of the plate a sheet is made of. */
    editExactFeature(g, m, b, f = [], k, T) {
      j("Edit exact feature", (_) => {
        const G = _.nodes[g];
        if (G?.kind !== "exact-feature")
          throw new Error(d("Select an exact feature"));
        if (T) {
          if (!G.sketchId)
            throw new Error(d("Only an extrusion or cut on a face has a sketch"));
          if (T.plane !== void 0 && typeof T.plane != "object")
            throw new Error(d("Choose another face; the sketch stays on a face."));
          const he = _.sketches?.[G.sketchId];
          let K = T.plane ? { ...T, plane: gs(T.plane) } : { ...T };
          if (K.profile && he && K.profile.kind !== he.profile.kind) {
            dn(_, K.profile), _.sketches[G.sketchId] = { ...he, profile: { ...structuredClone(K.profile), id: he.profile.id } };
            const { profile: ve, ...pe } = K;
            K = pe;
          } else K.profile && he && (K = { ...K, profile: { ...K.profile, id: he.profile.id } });
          _n(_, G.sketchId, K);
        }
        Ln(_, g, G.kind), Ve(_, Xi(m));
        const Z = { ...G };
        delete Z.display;
        for (const he of bo)
          delete Z[he];
        if (_.nodes[g] = { ...Z, ...Fn(m) }, k !== void 0) {
          const he = _.nodes[G.source];
          if (he.kind !== "extrusion")
            throw new Error(d("Only a plate drawn as a sketch has a thickness to change here. Change the body the sheet was made of."));
          _.nodes[he.id] = { ...he, distance: k };
        }
        b && r(_, g, b);
        for (const he of f)
          r(_, he.id, he.display);
      });
    },
    /** Take an exact feature out again: its source takes its place. `above`: the features made on it, computed again. */
    removeExactFeature(g, m = []) {
      j("Remove exact feature", (b) => {
        if (b.nodes[g]?.kind !== "exact-feature")
          throw new Error(d("Select an exact feature"));
        Ln(b, g, "exact-feature");
        const f = b.roots.find((T) => Gi(b, T, g)), k = Tl(b, g);
        for (const { id: T, display: _ } of m)
          r(b, T, _);
        return [f === void 0 || f === g ? k : f];
      });
    },
    /** Bodies read from a STEP file by the exact kernel, as `exact-body` nodes in one Undo step
     * (document version 45). Only inside `withKernel`: the B-rep and display are the kernel's. */
    /** With `groups` (a STEP file's product structure), the bodies are grouped as the file
     * assembles them: each group lists the indices of its entries and of its parent group. */
    addExactBodies(g, m = "Import STEP", b = []) {
      if (!g.length)
        throw new Error(d("The STEP file holds no solid to import."));
      if (!o)
        throw new Error(d("Imported exact bodies can only be committed by the exact kernel."));
      g.forEach((k, T) => {
        if (k.copyOf && !(Number.isInteger(k.copyOf.source) && k.copyOf.source >= 0 && k.copyOf.source < T && !g[k.copyOf.source].copyOf))
          throw new Error(d("A repeated part must follow the body it repeats."));
      });
      const f = g.map((k) => k.id ?? Me());
      return j(m, (k) => {
        Ve(k, g.some((_) => _.copyOf) ? ms : 45);
        const T = new Set(k.roots.map((_) => k.nodes[_].name));
        return g.forEach((_, G) => {
          if (Object.hasOwn(k.nodes, f[G]))
            throw new Error(d("Object identity already exists"));
          const Z = at(_.name.trim() || d("STEP body"), T);
          T.add(Z);
          const he = _.color && /^#[0-9a-fA-F]{6}$/.test(_.color) ? _.color : "#9aa7b4";
          if (_.copyOf) {
            const { position: K, rotation: ve } = _.copyOf.transform;
            k.nodes[f[G]] = { id: f[G], kind: "instance", instanceVersion: 1, source: f[_.copyOf.source], name: Z, color: he, transform: { position: [...K], rotation: [...ve], scale: [1, 1, 1] } };
          } else
            k.nodes[f[G]] = {
              ...fc(_.body),
              id: f[G],
              name: Z,
              color: he,
              transform: { ...ot(), position: _.position ? [..._.position] : [0, 0, 0] }
            };
          k.roots.push(f[G]);
        }), b.length && Ll(k, b, f), f;
      }), f;
    },
    /** Commit display meshes the exact kernel computed for the current model, in one Undo step. */
    /** With `edges`, the feature's edges as they are named now (it was chosen before document version 59). */
    setExactFeatureDisplays(g) {
      g.length && j("Recompute exact features", (m) => {
        for (const { id: b, edges: f } of g)
          if (f) {
            const k = m.nodes[b];
            if (k?.kind !== "exact-feature")
              throw new Error(d("Select an exact feature"));
            m.nodes[b] = { ...k, edges: uc(f, !0) };
          }
        for (const { id: b, display: f } of g)
          r(m, b, f);
      });
    },
    fragment(g = i) {
      return _a(s, g);
    },
    insert(g, m = [0, 0, 0], b = {}) {
      const f = qt(g);
      if (f.parametric && !b.mergeParameters)
        throw new Error(d("Enable parameter namespace merging when inserting a parametric model"));
      const k = b.replace ?? [];
      j(b.label ?? "Add shape", (T) => {
        if (k.length) {
          if (k.some((_) => !T.roots.includes(_)))
            throw new Error(d("Select a top-level body"));
          T.roots = T.roots.filter((_) => !k.includes(_)), T.joints && (T.joints = nr(T.joints.filter((_) => T.roots.includes(_.bodyA) && T.roots.includes(_.bodyB)))), rr(T);
        }
        return _s(T, f, (_) => {
          _.transform.position = _.transform.position.map((G, Z) => G + m[Z]);
        }, b.mergeParameters ? m : void 0, b.keepSuppressed);
      });
    },
    /** Records where bodies come from and under which licence (document version 56). Exports carry it. */
    recordLicence(g, m) {
      if (!g.length || g.some((b) => !s.roots.includes(b)))
        throw new Error(d("Select top-level bodies, or name them"));
      j("Record source and licence", (b) => {
        Wt(b), b.version = Math.max(Zn, b.version);
        const f = new TextEncoder().encode(JSON.stringify(g.map((T) => s.nodes[T]))), k = Ai(m, { bytes: f, format: "crispcad-body" }, "Recorded for the body as it was in CrispCAD at this time");
        b.provenance = { version: 1, records: [...(b.provenance?.records ?? []).map((T) => structuredClone(T)), k] };
        for (const T of g)
          b.nodes[T] = { ...b.nodes[T], provenance: [...b.nodes[T].provenance ?? [], k.id] };
        return [...g];
      });
    },
    /** Takes back licences the user recorded. Records from a library or an imported file stay. */
    clearRecordedLicence(g) {
      const m = new Set((s.version >= 5 ? s.provenance?.records ?? [] : []).filter((f) => f.asset.licence.review === "declared" && f.selectedFile.format === "crispcad-body").map((f) => f.id)), b = g.filter((f) => s.nodes[f]?.provenance?.some((k) => m.has(k)));
      return b.length && j("Remove recorded licence", (f) => {
        for (const k of b) {
          const { provenance: T, ..._ } = f.nodes[k], G = T.filter((Z) => !m.has(Z));
          f.nodes[k] = { ..._, ...G.length ? { provenance: G } : {} };
        }
        return ps(f), f.provenance?.records.length || delete f.provenance, [...g];
      }), b.length;
    },
    /** Standard parts (fasteners.ts) placed by world transforms, in one Undo step. Each fragment
     * root gets `transform` composed with its own. Returns the new root ids. */
    insertPlaced(g, m = "Insert standard parts") {
      if (!g.length)
        throw new Error(d("Nothing to insert"));
      const b = g.map((k) => qt(k.fragment));
      if (b.some((k) => k.parametric))
        throw new Error(d("Enable parameter namespace merging when inserting a parametric model"));
      let f = [];
      return j(m, (k) => (f = b.flatMap((T, _) => _s(k, T, (G) => {
        G.transform = Pl(g[_].transform, G.transform);
      })), f)), f;
    },
    /** Standard holes (`hole` nodes, document version 47) in one Undo step. With `target`, the
     * holes cut that top-level body: they join it when it is already a solid/hole union, otherwise
     * the body and the holes become one. Returns the hole ids. */
    addStandardHoles(g, m, b = "Add standard hole") {
      if (!g.length)
        throw new Error(d("Nothing to insert"));
      const f = g.map(() => Me());
      return j(b, (k) => {
        Ve(k, 47);
        const T = new Set(Object.values(k.nodes).map((K) => K.name));
        if (g.forEach((K, ve) => {
          const pe = at(K.name ?? d`${K.hole.standard.thread} hole`, T);
          T.add(pe), k.nodes[f[ve]] = { ...structuredClone(K.hole), id: f[ve], name: pe, color: "#7d8794", role: "hole", transform: structuredClone(K.transform) };
        }), m === void 0)
          return k.roots.push(...f), f;
        const _ = k.nodes[m];
        if (!_ || !k.roots.includes(m))
          throw new Error(d("Choose a top-level body for the hole"));
        if (_.reference || _.role === "hole")
          throw new Error(d("Holes cut solid bodies, not reference helpers or other holes"));
        const G = JSON.stringify(_.transform) === JSON.stringify(ot());
        if (_.kind === "boolean" && _.useHoleRoles && G && _.inputs.length + f.length <= 100)
          return _.inputs = [..._.inputs, ...f], f;
        if (k.joints?.some((K) => K.bodyA === m || K.bodyB === m))
          throw new Error(d("Detach the selected bodies’ joints before combining them"));
        const Z = Me(), he = _.physics ?? Pn();
        return k.nodes[Z] = { id: Z, kind: "boolean", operation: "union", inputs: [m, ...f], useHoleRoles: !0, name: _.name, color: _.color, transform: ot(), physics: { ...he, intent: "rigid", parameters: void 0, sourcePreset: void 0, collisionHint: void 0 } }, _.name = at(d`${_.name} body`, T), k.roots.splice(k.roots.indexOf(m), 1, Z), f;
      }), f;
    },
    add(g, m = {}) {
      const b = Me();
      return j(`Add ${g.kind}`, (f) => (f.nodes[b] = { ...structuredClone(g), id: b, name: at(m.name ?? `${g.kind[0].toUpperCase()}${g.kind.slice(1)}`, new Set(f.roots.map((k) => f.nodes[k].name))), color: m.color ?? "#eea52b", transform: structuredClone(m.transform ?? ot()) }, f.roots.push(b), [b])), b;
    },
    update(g, m) {
      j("Edit object", (b) => {
        if (!b.nodes[g])
          throw new Error(d("Object does not exist"));
        if (nn(b, g), b.version >= 5 && "provenance" in m)
          throw new Error("Use attachProvenance to record sources");
        if ("program" in m)
          throw new Error(d("Use updateCode to edit a code program"));
        if ("generator" in m)
          throw new Error(d("Use shape regeneration to change generator inputs"));
        if (b.nodes[g].kind === "exact-body" && ["brep", "display", "measures", "origin", "bodyVersion"].some((k) => k in m))
          throw new Error(d("An imported exact body keeps its B-rep; import the STEP file again to replace it"));
        if (b.nodes[g].kind === "surface" && ["display", "surfaceVersion", "reference", ...cc].some((k) => k in m))
          throw new Error(d("A surface is a sheet: it stays a reference body. Change what it is made from with surface edit."));
        if (b.nodes[g].kind === "exact-feature" && ["display", "source", "others", "featureVersion", ...bo].some((k) => k in m))
          throw new Error(d("Edit an exact feature with Edit exact feature, or recompute it with the exact kernel"));
        if (m.id && m.id !== g || m.kind && m.kind !== b.nodes[g].kind)
          throw new Error(d("Cannot change object identity or kind"));
        const f = lc(b.nodes[g], { ...b.nodes[g], ...structuredClone(m) });
        or(b, f), b.nodes[g] = f;
      });
    },
    transform(g) {
      j("Transform selection", (m) => {
        for (const { id: b, transform: f } of g) {
          if (!m.nodes[b])
            throw new Error(d("Object does not exist"));
          nn(m, b);
          const k = { ...m.nodes[b], transform: ac(m.nodes[b], structuredClone(f)) };
          or(m, k), m.nodes[b] = k;
        }
      });
    },
    setRole(g, m = i) {
      j("Change solid/hole role", (b) => {
        const f = [...new Set(m)];
        if (!f.length || !f.every((k) => b.roots.includes(k)))
          throw new Error(d("Select a top-level body"));
        if (f.some((k) => b.nodes[k].reference))
          throw new Error(d("Reference helpers cannot be hole cutters"));
        if (g === "hole" && b.joints?.some((k) => f.includes(k.bodyA) || f.includes(k.bodyB)))
          throw new Error(d("Detach the selected bodies’ joints before changing them to holes"));
        b.version = Math.max(b.version, 7);
        for (const k of f)
          b.nodes[k] = { ...b.nodes[k], role: g };
        rr(b);
      });
    },
    combine(g, m = i) {
      const b = [...new Set(m)], f = Me();
      return j(g === "subtract" ? "Subtract (first selected is the base)" : g, (k) => {
        if (b.length < 2 || !b.every((pe) => k.roots.includes(pe)))
          throw new Error(d("Select at least two top-level bodies"));
        if (b.some((pe) => k.nodes[pe].reference))
          throw new Error(d("Reference helpers cannot be combined into printable solids"));
        if (k.joints?.some((pe) => b.includes(pe.bodyA) || b.includes(pe.bodyB)))
          throw new Error(d("Detach the selected bodies’ joints before combining them"));
        const T = g === "union" ? b.filter((pe) => k.nodes[pe].role === "hole") : [], _ = b.filter((pe) => !T.includes(pe)), G = T.length > 0, Z = _.length ? _ : b, he = Z[0], K = k.nodes[he].physics ?? Pn();
        if (Z.some((pe) => {
          const H = k.nodes[pe].physics ?? Pn();
          return H.densityKgM3 !== K.densityKgM3 || H.friction !== K.friction || H.restitution !== K.restitution || H.motion !== K.motion;
        }))
          throw new Error(d("Combined solids must share density, contact material and motion type. Keep different materials as separate bodies."));
        k.nodes[f] = { id: f, kind: "boolean", operation: g, inputs: b, ...G ? { useHoleRoles: !0, ..._.length ? {} : { role: "hole" } } : {}, name: g[0].toUpperCase() + g.slice(1), color: k.nodes[he].color, transform: ot(), physics: { ...K, intent: "rigid", parameters: void 0, sourcePreset: void 0, collisionHint: void 0 } }, G && (k.version = Math.max(k.version, 7));
        const ve = Math.min(...b.map((pe) => k.roots.indexOf(pe)));
        return k.roots = k.roots.filter((pe) => !b.includes(pe)), k.roots.splice(ve, 0, f), [f];
      }), f;
    },
    separate(g) {
      j("Separate operands", (m) => {
        const b = m.nodes[g];
        if (b?.kind !== "boolean" || !m.roots.includes(g))
          throw new Error(d("Select a top-level operation"));
        if (m.joints?.some((f) => f.bodyA === g || f.bodyB === g))
          throw new Error(d("Detach this body’s joints before separating its operands"));
        if (JSON.stringify(b.transform) !== JSON.stringify(ot()))
          throw new Error(d("Reset the operation transform before separating its operands"));
        if (m.version >= 5 && b.provenance)
          for (const f of b.inputs)
            m.nodes[f].provenance = [.../* @__PURE__ */ new Set([...m.nodes[f].provenance ?? [], ...b.provenance])];
        return m.roots.splice(m.roots.indexOf(g), 1, ...b.inputs), delete m.nodes[g], ps(m), m.parametric && (m.parametric.bindings = m.parametric.bindings.filter((f) => f.nodeId !== g)), [...b.inputs];
      });
    },
    duplicate(g = i) {
      j("Duplicate", (m) => {
        const b = g.filter((G) => m.roots.includes(G));
        if (!b.length)
          throw new Error(d("Select a top-level body"));
        const f = m.parametric?.bindings.slice() ?? [], k = [], T = /* @__PURE__ */ new Map(), _ = /* @__PURE__ */ new Map();
        for (const G of b) {
          const Z = /* @__PURE__ */ new Map(), he = (pe) => {
            if (Z.has(pe))
              return Z.get(pe);
            const H = Me();
            Z.set(pe, H);
            const te = mr(m.nodes[pe]);
            if (te.id = H, te.kind === "boolean" && (te.inputs = te.inputs.map(he)), (te.kind === "mirror" || te.kind === "split" || te.kind === "pattern" || te.kind === "exact-feature") && (te.source = he(te.source)), te.kind === "exact-feature" && Object.assign(te, go(te, (ye) => Z.get(ye))), te.kind === "exact-feature" && te.sketchId && m.sketches?.[te.sketchId]) {
              const ye = structuredClone(m.sketches[te.sketchId]);
              ye.id = Me(), ye.profile.id = Me(), delete ye.artworkSourceId, delete ye.artworkProfile, typeof ye.plane == "object" && (ye.plane = { face: Ei(ye.plane.face, (Je) => Z.get(Je)) }), m.sketches[ye.id] = ye, te.sketchId = ye.id;
            }
            if (Oo(te)) {
              let ye = T.get(te.sketchId);
              if (!ye) {
                ye = Me(), T.set(te.sketchId, ye);
                const Je = structuredClone(m.sketches[te.sketchId]);
                Je.id = ye, Je.profile.id = Me(), delete Je.artworkSourceId, delete Je.artworkProfile, m.sketches[ye] = Je;
              }
              te.sketchId = ye;
            }
            return m.nodes[H] = te, H;
          }, K = he(G), ve = m.nodes[K];
          ve.name = at(ve.name.replace(/(?: copy| Kopie)(?: \d+)?$/, "") + d(" copy"), new Set(m.roots.map((pe) => m.nodes[pe].name))), ve.transform.position[0] += 10, m.roots.push(K), k.push(K);
          for (const [pe, H] of Z)
            _.set(pe, H);
          m.parametric && m.parametric.bindings.push(...f.filter((pe) => Z.has(pe.nodeId)).map((pe) => ({ ...pe, nodeId: Z.get(pe.nodeId), expression: pe.nodeId === G && pe.property === "positionX" ? ic(pe.expression, m.parametric, 10) : pe.expression })));
        }
        if (Si(m, m, _), m.version >= 8 && m.tracers) {
          const G = m.tracers.slice();
          m.tracers.push(...G.filter((Z) => _.has(Z.bodyId)).map((Z) => ({ ...structuredClone(Z), id: Me(), bodyId: _.get(Z.bodyId) })));
        }
        return m.joints && m.joints.push(...Wi(m.joints.filter((G) => b.includes(G.bodyA) && b.includes(G.bodyB)), _, m.joints)), k;
      });
    },
    remove(g = i, m = "Delete") {
      j(m, (b) => {
        if (!g.some((f) => b.roots.includes(f)))
          throw new Error(d("Select a top-level body"));
        return b.roots = b.roots.filter((f) => !g.includes(f)), b.joints && (b.joints = nr(b.joints.filter((f) => b.roots.includes(f.bodyA) && b.roots.includes(f.bodyB)))), rr(b), [];
      });
    },
    setInitialVelocity(g, m, b) {
      j("Set initial velocity", (f) => {
        if (on(f), !f.roots.includes(g))
          throw new Error(d("Select a top-level body"));
        f.nodes[g].physics = { ...f.nodes[g].physics ?? Pn(), initialVelocityMmS: [...m], initialAngularVelocityDps: [...b] };
      });
    },
    setSimulation(g) {
      j("Configure simulation", (m) => {
        on(m), m.simulation = structuredClone(g);
      });
    },
    applyPhysicsMaterial(g, m = i) {
      j("Change physics material", (b) => {
        if (!m.length)
          throw new Error(d("Select a top-level body"));
        for (const f of m) {
          if (!b.roots.includes(f) || b.nodes[f].reference || b.nodes[f].role === "hole")
            throw new Error(d("Select a top-level body"));
          b.nodes[f].physics = sc(b.nodes[f].physics ?? Pn(), g);
        }
      });
    },
    addJoint(g, m, b, f, k, T = {}) {
      let _ = "";
      return j("Add connector", (G) => {
        on(G);
        const Z = hs(G, g, m, b, f, k, T);
        ["hinge", "slider"].includes(g) && (Z.control = { port: Mi(G.joints ?? []) }), _ = Z.id, (G.joints ?? (G.joints = [])).push(Z);
      }), _;
    },
    moveJoint(g, m, b) {
      j("Move connector", (f) => {
        const k = f.joints?.find((_) => _.id === g);
        if (!k)
          throw new Error(d("Unknown connector"));
        const T = hs(f, k.kind, k.bodyA, k.bodyB, m, b);
        for (const _ of ["anchorA", "anchorB", "axisA", "axisB"])
          k[_] = T[_];
      });
    },
    updateJoint(g, m) {
      j("Edit connector", (b) => {
        const f = b.joints?.find((k) => k.id === g);
        if (!f)
          throw new Error(d("Unknown connector"));
        Object.assign(f, structuredClone(m));
      });
    },
    /** Printer profiles (document version 69): one Undo step each. The active one sizes every script parameter that names a fit. */
    editPrinters(g, m, b = []) {
      O(g, m, b);
    },
    addPrinterProfile(g, m = !0) {
      const b = g.id ?? Me();
      return O("Add printer profile", (f) => {
        if (f.profiles.some((k) => k.id === b))
          throw new Error(d("That printer profile exists already"));
        f.profiles.push(structuredClone({ ...g, id: b })), m && (f.active = b);
      }), b;
    },
    /** Requirements kept in the model (document version 64): one Undo step each; returns the new one's id. */
    addRequirement(g) {
      const m = g.id ?? Me();
      return j("Add requirement", (b) => {
        Ve(b, g.face !== void 0 || g.direction !== void 0 ? ds : oc), b.requirements = [...b.requirements ?? [], structuredClone({ ...g, id: m })];
      }), m;
    },
    updateRequirement(g, m) {
      j("Edit requirement", (b) => {
        const f = b.requirements ?? [], k = f.findIndex((_) => _.id === g);
        if (k < 0)
          throw new Error(d("No such requirement"));
        const T = { ...f[k], ...structuredClone(m) };
        for (const _ of Object.keys(T))
          T[_] === void 0 && delete T[_];
        (T.face !== void 0 || T.direction !== void 0) && Ve(b, ds), b.requirements = f.map((_, G) => G === k ? T : _);
      });
    },
    /** Building instructions (document version 66): the whole block replaced in one Undo step; undefined removes it. */
    setInstructions(g, m = "Edit building steps") {
      j(m, (b) => {
        if (!g) {
          delete b.instructions;
          return;
        }
        Ve(b, vi), b.instructions = structuredClone(g), rc(b);
      });
    },
    removeRequirement(g) {
      j("Remove requirement", (m) => {
        const b = m.requirements ?? [];
        if (!b.some((k) => k.id === g))
          throw new Error(d("No such requirement"));
        const f = b.filter((k) => k.id !== g);
        f.length ? m.requirements = f : delete m.requirements;
      });
    },
    removeJoint(g) {
      j("Remove connector", (m) => {
        m.joints && (m.joints = nr(m.joints.filter((b) => b.id !== g)));
      });
    },
    /** Couple two hinges as meshing gears: ω(second) = ratio · ω(first), relative to each hinge frame. */
    meshGears(g, m, b) {
      j("Mesh gears", (f) => {
        const k = f.joints?.find((_) => _.id === g), T = f.joints?.find((_) => _.id === m);
        if (k?.kind !== "hinge" || T?.kind !== "hinge" || k === T)
          throw new Error(d("Choose two different hinge connectors"));
        if (!Number.isFinite(b) || Math.abs(b) < 1e-3 || Math.abs(b) > 1e3)
          throw new Error(d("Gear ratio must be between 0.001 and 1000 in magnitude"));
        on(f), delete T.gearMesh, k.gearMesh = { joint: T.id, ratio: b };
      });
    },
    unmeshGears(g) {
      j("Unmesh gears", (m) => {
        const b = m.joints?.find((f) => f.id === g);
        if (!b?.gearMesh)
          throw new Error(d("This connector has no gear mesh"));
        delete b.gearMesh;
      });
    },
    addTracer(g, m, b = "#ef8354") {
      let f = "";
      return j("Add motion tracer", (k) => {
        on(k), f = Me(), (k.tracers ?? (k.tracers = [])).push({ id: f, bodyId: g, point: [...m], color: b });
      }), f;
    },
    removeTracer(g) {
      j("Remove motion tracer", (m) => {
        m.version >= 8 && (m.tracers = m.tracers?.filter((b) => b.id !== g));
      });
    },
    setMotorPort(g, m) {
      j("Configure motor port", (b) => {
        const f = b.joints?.find((k) => k.id === g);
        if (!f || !["hinge", "slider"].includes(f.kind))
          throw new Error(d("Unknown hinge joint"));
        m === null ? delete f.control : f.control = { port: m };
      });
    },
    detachJoints(g = i) {
      j("Detach joints", (m) => {
        m.joints && (m.joints = nr(m.joints.filter((b) => !g.includes(b.bodyA) && !g.includes(b.bodyB))));
      });
    },
    undo() {
      const g = $.pop();
      if (!g)
        return;
      const m = h;
      E.push(Y()), { document: s, selection: i, label: h } = g, l++, N({ version: 1, kind: "undo" }, `Undo: ${m}`), q();
    },
    redo() {
      const g = E.pop();
      g && ($.push(Y()), { document: s, selection: i, label: h } = g, l++, N({ version: 1, kind: "redo" }, `Redo: ${h}`), q());
    },
    /** Takes another state of this project (from a connected agent) as one Undo step. */
    replaceDocument(g, m) {
      const b = qt(g);
      if (b.id !== s.id)
        throw new Error(d("The change belongs to another project."));
      j(m, (f) => {
        const k = f;
        for (const T of Object.keys(k))
          delete k[T];
        return Object.assign(k, structuredClone(b)), i.filter((T) => b.roots.includes(T));
      });
    },
    load(g) {
      s = er(typeof g == "string" ? Fa(g) : qt(g)), u = !1, i = [], $.length = 0, E.length = 0, h = "Opened", l++, q();
    },
    serialize() {
      return bi(s);
    },
    dispose() {
      y = !0, C.clear(), x.clear(), $.length = 0, E.length = 0;
    }
  };
  return ce;
}
const Bl = { stl: "sidecar", "3mf": "embedded", obj: "comments", step: "comments", ldraw: "comments", dxf: "comments" }, ko = (e, t) => e.roots.includes(t) && !e.nodes[t].reference && e.nodes[t].role !== "hole", Qi = (e) => typeof e == "string" && !!e.trim() && e.length <= 4096 && !/[\u0000-\u001f]/.test(e);
function ea(e, t, n) {
  const o = qt(e), r = (n?.length ? n : o.roots).filter(($) => ko(o, $)), s = [], i = /* @__PURE__ */ new Set(), l = /* @__PURE__ */ new Set();
  if (o.version >= 5) {
    const $ = (E) => {
      if (i.has(E))
        return;
      i.add(E);
      const C = o.nodes[E], x = [...C.provenance ?? []];
      s.push({ id: E, provenanceIds: x }), x.forEach((V) => l.add(V)), Ti(C).forEach($);
    };
    r.forEach($);
  }
  const h = (o.version >= 5 ? o.provenance?.records ?? [] : []).filter(($) => l.has($.id)), u = h.length > 0, y = Bl[t];
  return { format: t, rootIds: r, attributed: u, records: h, nodes: s, carrier: y, terms: Di(h), notesRequired: u && (y === "sidecar" || y === "embedded") };
}
function Ul(e, t, n = {}) {
  const o = ea(e, t, n.rootIds);
  if (o.terms.nonCommercial.length && !n.nonCommercial)
    throw new Do(o.terms.nonCommercial, "export");
  if (o.notesRequired && !Qi(n.modificationNotes))
    throw new Error(d("Describe changes since insertion accurately (modificationNotes), including when unchanged."));
  return o;
}
const An = { value: -1 / 0, exact: !0 }, Mr = { value: 1 / 0, exact: !1 }, ir = (e, t) => e[0] * t[0] + e[1] * t[1] + e[2] * t[2], Lo = (e) => 1e-9 * (1 + Math.abs(e)), Bs = /* @__PURE__ */ new WeakMap();
function zl(e) {
  let t = Bs.get(e);
  return t || (t = Zc(e), Bs.set(e, t)), t;
}
function $o(e) {
  if (!e.length)
    return An;
  const t = Math.max(...e.map((n) => n.value));
  return { value: t, exact: t === -1 / 0 || e.some((n) => n.exact && n.value >= t - Lo(t)) };
}
function ta(e) {
  const [t, ...n] = e;
  return !t || t.value === -1 / 0 ? An : { value: t.value, exact: t.exact && n.every((o) => o.value < t.value - Lo(t.value)) };
}
const na = (e) => ({ value: e.reduce((t, n) => t + n.value, 0), exact: e.every((t) => t.exact) }), ra = (e) => e.length === 1 ? e[0] : { value: Math.min(...e.map((t) => t.value)), exact: !1 };
function Jl(e) {
  const t = e * Math.PI / 180;
  return [Math.cos(t), -Math.sin(t), Math.sin(t), Math.cos(t)];
}
function Us(e, t) {
  const n = Math.hypot(...e), [o, r, s] = e.map((y) => y / n), i = t * Math.PI / 180, l = Math.cos(i), h = Math.sin(i), u = 1 - l;
  return [u * o * o + l, u * o * r - h * s, u * o * s + h * r, u * o * r + h * s, u * r * r + l, u * r * s - h * o, u * o * s - h * r, u * r * s + h * o, u * s * s + l];
}
const Kr = (e, t) => [e[0] * t[0] + e[3] * t[1] + e[6] * t[2], e[1] * t[0] + e[4] * t[1] + e[7] * t[2], e[2] * t[0] + e[5] * t[1] + e[8] * t[2]];
function At(e, t) {
  const [n, o] = t;
  switch (e.kind) {
    case "empty":
      return An;
    case "polygon": {
      let r = -1 / 0;
      for (const s of e.contours)
        for (const i of s)
          r = Math.max(r, i[0] * n + i[1] * o);
      return { value: r, exact: !0 };
    }
    case "circle":
      return { value: e.radius * Math.hypot(n, o), exact: !0 };
    case "rectangle":
      return e.center ? { value: Math.abs(n) * e.size[0] / 2 + Math.abs(o) * e.size[1] / 2, exact: !0 } : { value: Math.max(0, n * e.size[0]) + Math.max(0, o * e.size[1]), exact: !0 };
    case "move": {
      const r = At(e.profile, t);
      return { value: r.value + n * e.vector[0] + o * e.vector[1], exact: r.exact };
    }
    case "scale":
      return At(e.profile, [n * e.vector[0], o * e.vector[1]]);
    case "rotate": {
      const [r, s, i, l] = Jl(e.angle);
      return At(e.profile, [r * n + i * o, s * n + l * o]);
    }
    case "affine": {
      const r = e.matrix, s = At(e.profile, [r[0] * n + r[3] * o, r[1] * n + r[4] * o]);
      return { value: s.value + n * r[2] + o * r[5], exact: s.exact };
    }
    case "offset": {
      const r = At(e.profile, t);
      return e.distance >= 0 && e.round ? { value: r.value + e.distance * Math.hypot(n, o), exact: r.exact } : e.distance <= 0 ? { value: r.value, exact: e.distance === 0 && r.exact } : Mr;
    }
    case "union":
    case "hull":
      return $o(e.profiles.map((r) => At(r, t)));
    case "subtract":
      return ta(e.profiles.map((r) => At(r, t)));
    case "intersect":
      return ra(e.profiles.map((r) => At(r, t)));
    case "minkowski":
      return na(e.profiles.map((r) => At(r, t)));
    default:
      return Mr;
  }
}
function kt(e, t) {
  const [n, o, r] = t, s = Math.hypot(n, o);
  switch (e.kind) {
    case "empty":
      return An;
    case "box":
      return { value: Math.abs(n) * e.size[0] / 2 + Math.abs(o) * e.size[1] / 2 + Math.abs(r) * e.size[2] / 2, exact: !0 };
    case "cylinder":
      return { value: e.radius * s + Math.abs(r) * e.height / 2, exact: !0 };
    case "frustum":
      return { value: Math.max(e.bottom * s - r * e.height / 2, e.top * s + r * e.height / 2), exact: !0 };
    case "sphere":
      return { value: e.radius * Math.hypot(n, o, r), exact: !0 };
    case "polyhedron": {
      if (e.smooth)
        return { value: Wc(zl(e.smooth), t), exact: !0 };
      let i = -1 / 0;
      for (const l of e.points)
        i = Math.max(i, ir(l, t));
      return { value: i, exact: !0 };
    }
    case "extrude": {
      let i = -1 / 0;
      for (const l of e.points)
        i = Math.max(i, l[0] * n + l[1] * o);
      return { value: i + Math.max(0, r * e.height), exact: !0 };
    }
    case "profile-extrude": {
      if (e.twist !== 0 || e.scaleTop[0] !== 1 || e.scaleTop[1] !== 1)
        return Mr;
      const i = At(e.profile, [n, o]);
      return { value: i.value + Math.max(0, r * e.height), exact: i.exact };
    }
    case "revolve": {
      if (e.angle === 0)
        return An;
      const i = Math.min(Math.abs(e.angle), 360) * Math.PI / 180, [l, h] = e.angle > 0 ? [0, i] : [-i, 0], u = (N) => n * Math.cos(N) + o * Math.sin(N), y = Math.atan2(o, n), $ = (N) => i >= 2 * Math.PI - 1e-12 || [N - 2 * Math.PI, N, N + 2 * Math.PI].some((P) => P >= l && P <= h), E = $(y) ? s : Math.max(u(l), u(h)), C = $(y + Math.PI) ? -s : Math.min(u(l), u(h)), x = $o([At(e.profile, [E, r]), At(e.profile, [C, r])]), V = At(e.profile, [-1, 0]);
      return { value: x.value, exact: x.exact && V.exact && V.value <= Lo(0) };
    }
    case "move": {
      const i = kt(e.shape, t);
      return { value: i.value + ir(t, e.vector), exact: i.exact };
    }
    case "scale":
      return kt(e.shape, [n * e.vector[0], o * e.vector[1], r * e.vector[2]]);
    case "rotate": {
      let i = t;
      for (const [l, h] of [[[0, 0, 1], e.vector[2]], [[0, 1, 0], e.vector[1]], [[1, 0, 0], e.vector[0]]])
        h && (i = Kr(Us(l, h), i));
      return kt(e.shape, i);
    }
    case "axisRotate":
      return kt(e.shape, Kr(Us(e.vector, e.angle), t));
    case "mirror": {
      const i = Math.hypot(...e.vector);
      if (i < 1e-12)
        return kt(e.shape, t);
      const l = e.vector.map((u) => u / i), h = 2 * ir(l, t);
      return kt(e.shape, [n - h * l[0], o - h * l[1], r - h * l[2]]);
    }
    case "affine": {
      const i = e.matrix, l = kt(e.shape, Kr([i[0], i[1], i[2], i[4], i[5], i[6], i[8], i[9], i[10]], t));
      return { value: l.value + n * i[3] + o * i[7] + r * i[11], exact: l.exact };
    }
    case "repeat": {
      if (e.count < 1)
        return An;
      const i = kt(e.shape, t);
      return { value: i.value + Math.max(0, (e.count - 1) * ir(t, e.step)), exact: i.exact };
    }
    case "union":
    case "hull":
      return $o(e.shapes.map((i) => kt(i, t)));
    case "subtract":
      return ta(e.shapes.map((i) => kt(i, t)));
    case "intersect":
      return ra(e.shapes.map((i) => kt(i, t)));
    case "minkowski":
      return na(e.shapes.map((i) => kt(i, t)));
    default:
      return Mr;
  }
}
function zs(e) {
  const t = [], n = [], o = { min: [], max: [] };
  for (let r = 0; r < 3; r++) {
    const s = [0, 0, 0];
    s[r] = 1;
    const i = kt(e, s);
    s[r] = -1;
    const l = kt(e, s);
    n.push(i.exact && Number.isFinite(i.value) ? i.value : void 0), t.push(l.exact && Number.isFinite(l.value) ? -l.value : void 0), o.max.push(i.value), o.min.push(-l.value);
  }
  return { min: t, max: n, limit: o };
}
async function oa(e, t) {
  const n = qt(e);
  if (n.version < 5)
    throw new Error("No recorded library provenance for selected geometry; legacy fields are opaque.");
  if (!["stl", "3mf"].includes(t.format) || typeof t.filename != "string" || !t.filename.trim() || t.filename.length > 240 || /[\u0000-\u001f\u007f/\\]/.test(t.filename) || !(t.format === "stl" ? /\.stl$/i : /\.model$/i).test(t.filename))
    throw new Error("Attribution requires an STL or 3MF model part filename without a path.");
  if (!(t.bytes instanceof Uint8Array) || !t.bytes.byteLength)
    throw new Error("Attribution requires nonempty export bytes.");
  if (!Qi(t.modificationNotes))
    throw new Error("Explicit export modification notes are required.");
  const o = [...t.rootIds ?? n.roots.filter((x) => ko(n, x))];
  if (!o.length || new Set(o).size !== o.length || o.some((x) => !ko(n, x)))
    throw new Error("Attribution requires distinct printable document roots.");
  const r = ea(n, t.format, o), s = [...r.records], i = r.nodes.map(({ id: x, provenanceIds: V }) => ({ id: x, provenanceIds: [...V] }));
  if (!s.length)
    throw new Error("No recorded library provenance for selected geometry.");
  const l = t.bytes.slice(), { filename: h, format: u } = t, y = t.modificationNotes, $ = new TextEncoder().encode(bi(n)), [E, C] = await Promise.all([jn(l), jn($)]);
  return {
    format: "brickwright-model-attribution",
    version: 1,
    scope: "recorded-library-provenance",
    geometryBinding: "caller-supplied-export",
    output: { filename: h, format: u, sha256: E, bytes: l.byteLength, units: "mm", modificationNotes: y },
    project: { id: n.id, title: n.title, sha256: C, hashEncoding: "utf8-serializeDocument" },
    rootIds: o,
    nodes: i,
    records: s,
    ...r.terms.nonCommercial.length ? { nonCommercialUseConfirmed: !0 } : {}
  };
}
function Vl(e) {
  const t = [
    `Credits and licences for: ${e.project.title}`,
    "",
    `This model contains ${e.records.length} recorded source${e.records.length === 1 ? "" : "s"}. Keep these credits with the model when you share it.`,
    `Changes before this export: ${e.output.modificationNotes}`,
    ""
  ], n = Di(e.records);
  n.nonCommercial.length && t.push(`Non-commercial use only: ${n.nonCommercial.join(", ")}. Exported after the user confirmed non-commercial use.`, "");
  for (const { asset: o, selectedFile: r, modificationNotes: s } of e.records)
    t.push(`${o.title} (version ${o.version})`, `  Author: ${o.author}`, `  Licence: ${o.licence.spdx}`, `  Attribution: ${o.licence.attribution}`, `  Source: ${o.sourceUrl}`, `  File: ${r.url ?? r.path} (SHA-256 ${r.sha256})`, `  Changes when inserted: ${s}`, "");
  return t.join(`
`);
}
class Js {
  constructor(t, n) {
    Te(this, "source");
    Te(this, "color");
    this.source = t, this.color = n;
  }
}
class Tt {
  constructor(t, n) {
    Te(this, "points");
    Te(this, "source");
    this.points = t, this.source = n ?? `polygon2d([${t.map((o) => "[" + o.join(", ") + "]").join(", ")}])`;
  }
}
class ar {
  constructor(t) {
    Te(this, "points");
    this.points = t;
  }
}
let cn = class {
  constructor(t, n) {
    Te(this, "node");
    Te(this, "scope");
    this.node = t, this.scope = n;
  }
}, Jt = class {
  constructor(t, n) {
    Te(this, "path");
    Te(this, "receiver");
    this.path = t, this.receiver = n;
  }
}, ql = class {
  constructor(t) {
    Te(this, "value");
    this.value = t;
  }
}, cr = class {
  constructor(t) {
    Te(this, "parent");
    Te(this, "values", /* @__PURE__ */ new Map());
    Te(this, "constants", /* @__PURE__ */ new Set());
    this.parent = t;
  }
  find(t) {
    return this.values.has(t) ? this : this.parent?.find(t);
  }
};
const Xr = Object.freeze({ steps: 2e4, loopIterations: 64, arrayItems: 256, callDepth: 32, astDepth: 128, astNodes: 8192 });
function Yl(e, t = {}, n = {}) {
  if (typeof e != "string")
    throw new En(d("Expected source text"), 0, "");
  let o = 0, r = 0, s = 0, i = !1, l = !1;
  const h = (R, I, B = "invalid-source") => {
    throw new En(R, I?.start ?? s, e, B);
  }, u = (R, I) => h(d`Unsupported JSCAD feature “${R}”`, I, "unsupported-feature"), y = (R) => {
    s = R.start, ++o > Xr.steps && h(d("JSCAD evaluation budget exceeded"), R, "resource-limit");
  };
  new TextEncoder().encode(e).length > hr.sourceBytes && h(d("Source exceeds 32 KiB"));
  let $;
  try {
    $ = Ni(e, { ecmaVersion: 2022, sourceType: "module" });
  } catch (R) {
    return R instanceof RangeError && h(d("JSCAD syntax nesting limit exceeded"), void 0, "resource-limit"), h(d("Invalid JavaScript syntax"), { start: R.pos ?? 0 });
  }
  const E = [{ node: $, depth: 0 }];
  let C = 0;
  for (; E.length; ) {
    const R = E.pop();
    (++C > 8192 || R.depth > 128) && h(d("JSCAD syntax tree limit exceeded"), R.node, "resource-limit");
    for (const I of Object.values(R.node))
      for (const B of Array.isArray(I) ? I : [I])
        B && typeof B == "object" && typeof B.type == "string" && E.push({ node: B, depth: R.depth + 1 });
  }
  const x = (R) => (["__proto__", "prototype", "constructor"].includes(R) && u(R), R), V = () => /* @__PURE__ */ Object.create(null), N = (R) => typeof R == "object" && R !== null && Object.getPrototypeOf(R) === null, P = (R) => ((typeof R != "number" || !Number.isFinite(R) || Math.abs(R) > 1e9) && h(d("Expected a finite JSCAD number")), R), q = (R) => ((!Array.isArray(R) || R.length > Xr.arrayItems) && h(d("Expected a bounded JSCAD array")), R), Y = (R, I = 3) => {
    const B = q(R);
    return B.length !== I && h(d`Expected a JSCAD vector with ${I} components`), B.map(P);
  }, j = (R) => (R.length > Xr.arrayItems && h(d("JSCAD array limit exceeded"), void 0, "resource-limit"), R), O = (R, I) => (R.length > hr.sourceBytes && h(d("JSCAD expanded source limit exceeded"), void 0, "resource-limit"), new Js(R, I));
  function Q(R) {
    const I = [], B = (we, F = 0) => {
      if (F > 32 && h(d("JSCAD array nesting limit exceeded"), void 0, "resource-limit"), Array.isArray(we))
        for (const ue of we)
          B(ue, F + 1);
      else we instanceof Js ? I.push(we) : h(d("Expected JSCAD solid geometry"));
      I.length > 256 && h(d("JSCAD array limit exceeded"), void 0, "resource-limit");
    };
    for (const we of R)
      B(we);
    return I;
  }
  const ie = (R) => (R.length > hr.sourceBytes && h(d("JSCAD generated profile exceeds source budget"), void 0, "resource-limit"), new Tt([], R)), le = (R, I) => (I.length || h(d("JSCAD construction returned no solids")), I.length === 1 && R !== "hull" ? I[0] : O(`${R}(${I.map((B) => B.source).join(", ")})`)), z = new cr(), W = V(), re = V();
  W.exports = re, z.values.set("module", W), z.values.set("exports", re), z.values.set("require", new Jt("require")), z.values.set("Math", new Jt("Math")), z.values.set("undefined", void 0);
  function ee(R, I) {
    x(I);
    const B = R.find(I);
    return B || h(d`Unknown JSCAD name “${I}”`), B.values.get(I);
  }
  function ae(R, I) {
    if (x(I), R instanceof Jt)
      return R.path === "Math" && I === "PI" ? Math.PI : R.path === "Math" && I === "E" ? Math.E : new Jt(R.path ? `${R.path}.${I}` : I);
    if (Array.isArray(R)) {
      if (I === "length")
        return R.length;
      if (["push", "concat", "map", "slice"].includes(I))
        return new Jt(`array.${I}`, R);
      if (/^\d+$/.test(I))
        return R[Number(I)];
    }
    return N(R) ? R[I] : u(`property ${I}`);
  }
  function ce(R, I) {
    const B = R.computed ? f(R.property, I) : R.property.name;
    return typeof B != "string" && typeof B != "number" && u("computed property", R), x(String(B));
  }
  function g(R, I, B, we = !1) {
    if (R.type === "Identifier") {
      x(R.name), B.values.set(R.name, I), we && B.constants.add(R.name);
      return;
    }
    if (R.type === "AssignmentPattern") {
      g(R.left, I === void 0 ? f(R.right, B) : I, B, we);
      return;
    }
    if (R.type === "ObjectPattern") {
      for (const F of R.properties)
        (F.type !== "Property" || F.computed) && u("destructuring", F), g(F.value, ae(I, String(F.key.name ?? F.key.value)), B, we);
      return;
    }
    if (R.type === "ArrayPattern") {
      const F = q(I);
      R.elements.forEach((ue, se) => {
        ue && g(ue, F[se], B, we);
      });
      return;
    }
    u(R.type, R);
  }
  function m(R, I, B) {
    if (R.type === "Identifier") {
      const we = B.find(x(R.name));
      we || h(d`Unknown JSCAD name “${R.name}”`, R), we.constants.has(R.name) && u("const reassignment", R), we.values.set(R.name, I);
      return;
    }
    if (R.type === "MemberExpression") {
      const we = f(R.object, B), F = ce(R, B);
      if (N(we)) {
        we[F] = I;
        return;
      }
      if (Array.isArray(we) && /^\d+$/.test(F) && Number(F) < 256) {
        we[Number(F)] = I;
        return;
      }
    }
    u("assignment target", R);
  }
  function b(R, I, B) {
    if (["===", "=="].includes(R))
      return I === B;
    if (["!==", "!="].includes(R))
      return I !== B;
    const we = P(I), F = P(B);
    switch (R) {
      case "+":
        return P(we + F);
      case "-":
        return P(we - F);
      case "*":
        return P(we * F);
      case "/":
        return P(we / F);
      case "%":
        return P(we % F);
      case "**":
        return P(we ** F);
      case "<":
        return we < F;
      case "<=":
        return we <= F;
      case ">":
        return we > F;
      case ">=":
        return we >= F;
    }
    return u(R);
  }
  function f(R, I) {
    switch (y(R), R.type) {
      case "Literal":
        return R.value === null || ["boolean", "string", "number"].includes(typeof R.value) ? (typeof R.value == "number" && P(R.value), typeof R.value == "string" && R.value.length > 1024 && u("long string", R), R.value) : u("literal", R);
      case "Identifier":
        return ee(I, R.name);
      case "ArrayExpression": {
        const B = [];
        for (const we of R.elements)
          we || u("array holes", R), we.type === "SpreadElement" ? B.push(...q(f(we.argument, I))) : B.push(f(we, I)), j(B);
        return B;
      }
      case "ObjectExpression": {
        const B = V();
        for (const we of R.properties) {
          if (we.type === "SpreadElement") {
            const F = f(we.argument, I);
            if (!N(F))
              return u("object spread requires a record", we);
            for (const [ue, se] of Object.entries(F))
              B[x(ue)] = se;
            continue;
          }
          (we.type !== "Property" || we.kind !== "init" || we.method || we.computed) && u("object property", we), B[x(String(we.key.name ?? we.key.value))] = f(we.value, I);
        }
        return B;
      }
      case "MemberExpression":
        return ae(f(R.object, I), ce(R, I));
      case "ArrowFunctionExpression":
      case "FunctionExpression":
        return (R.async || R.generator) && u("async/generator", R), new cn(R, I);
      case "CallExpression": {
        const B = f(R.callee, I), we = [];
        for (const F of R.arguments)
          F.type === "SpreadElement" ? we.push(...q(f(F.argument, I))) : we.push(f(F, I)), j(we);
        return s = R.start, _(B, we);
      }
      case "BinaryExpression":
        return b(R.operator, f(R.left, I), f(R.right, I));
      case "LogicalExpression": {
        const B = f(R.left, I);
        return R.operator === "&&" ? B && f(R.right, I) : R.operator === "||" ? B || f(R.right, I) : B ?? f(R.right, I);
      }
      case "ConditionalExpression":
        return f(f(R.test, I) ? R.consequent : R.alternate, I);
      case "UnaryExpression": {
        const B = f(R.argument, I);
        return R.operator === "!" ? !B : R.operator === "-" ? P(-P(B)) : R.operator === "+" ? P(B) : u(R.operator, R);
      }
      case "AssignmentExpression": {
        const B = R.operator === "=" ? f(R.right, I) : b(R.operator.slice(0, -1), f(R.left, I), f(R.right, I));
        return m(R.left, B, I), B;
      }
      case "UpdateExpression": {
        const B = P(f(R.argument, I)), we = B + (R.operator === "++" ? 1 : -1);
        return m(R.argument, we, I), R.prefix ? we : B;
      }
      default:
        return u(R.type, R);
    }
  }
  function k(R, I) {
    for (const B of R)
      B.type === "FunctionDeclaration" && ((B.async || B.generator) && u("async/generator", B), I.values.set(x(B.id.name), new cn(B, I)));
    for (const B of R) {
      const we = T(B, I);
      if (we)
        return we;
    }
  }
  function T(R, I) {
    switch (y(R), R.type) {
      case "VariableDeclaration":
        for (const B of R.declarations)
          g(B.id, B.init ? f(B.init, I) : void 0, I, R.kind === "const");
        return;
      case "FunctionDeclaration":
        return;
      case "ExpressionStatement":
        f(R.expression, I);
        return;
      case "ReturnStatement":
        return new ql(R.argument ? f(R.argument, I) : void 0);
      case "BlockStatement":
        return k(R.body, new cr(I));
      case "EmptyStatement":
        return;
      case "IfStatement":
        return f(R.test, I) ? T(R.consequent, I) : R.alternate ? T(R.alternate, I) : void 0;
      case "ForStatement": {
        const B = new cr(I);
        R.init && (R.init.type === "VariableDeclaration" ? T(R.init, B) : f(R.init, B));
        let we = 0;
        for (; !R.test || f(R.test, B); ) {
          ++we > 64 && h(d("JSCAD loop limit exceeded"), R, "resource-limit");
          const F = T(R.body, B);
          if (F)
            return F;
          R.update && f(R.update, B);
        }
        return;
      }
      case "ImportDeclaration":
        if (R.source.value !== "@jscad/modeling")
          return u(`import ${R.source.value}`, R);
        for (const B of R.specifiers)
          g(B.local, B.type === "ImportSpecifier" ? ae(new Jt(""), B.imported.name) : new Jt(""), I);
        return;
      case "ExportNamedDeclaration":
        if (R.source)
          return u("re-export", R);
        if (R.declaration) {
          T(R.declaration, I);
          const B = W.exports;
          if (!N(B))
            return u("module exports", R);
          if (R.declaration.type === "VariableDeclaration")
            for (const we of R.declaration.declarations) {
              if (we.id.type !== "Identifier")
                return u("export destructuring", we);
              B[we.id.name] = ee(I, we.id.name);
            }
          else
            B[R.declaration.id.name] = ee(I, R.declaration.id.name);
        } else
          for (const B of R.specifiers) {
            if (!N(W.exports))
              return u("module exports", R);
            W.exports[B.exported.name] = ee(I, B.local.name);
          }
        return;
      case "ExportDefaultDeclaration": {
        if (!N(W.exports))
          return u("module exports", R);
        W.exports.main = R.declaration.type === "FunctionDeclaration" ? new cn(R.declaration, I) : f(R.declaration, I);
        return;
      }
      default:
        return u(R.type, R);
    }
  }
  function _(R, I) {
    ++r > 32 && h(d("JSCAD call depth exceeded"), void 0, "resource-limit");
    try {
      if (R instanceof cn) {
        const F = new cr(R.scope);
        return R.node.id && F.values.set(R.node.id.name, R), R.node.params.forEach((ue, se) => g(ue, I[se], F)), R.node.body.type === "BlockStatement" ? k(R.node.body.body, F)?.value : f(R.node.body, F);
      }
      if (!(R instanceof Jt))
        return u("call target");
      let B = R.path;
      if (B === "require")
        return I.length !== 1 || I[0] !== "@jscad/modeling" ? u("require outside @jscad/modeling") : new Jt("");
      if (/^transforms\.(mirror|scale)[XYZ]$/.test(B)) {
        const F = "XYZ".indexOf(B.at(-1));
        if (B.startsWith("transforms.mirror")) {
          const ue = V();
          ue.normal = [0, 0, 0].map((se, oe) => oe === F ? 1 : 0), I = [ue, ...I], B = "transforms.mirror";
        } else {
          const ue = P(I[0]);
          if (ue <= 0)
            return u("axis scale requires a positive factor");
          I = [[1, 1, 1].map((se, oe) => oe === F ? ue : 1), ...I.slice(1)], B = "transforms.scale";
        }
      }
      if (B.startsWith("transforms.")) {
        const F = [], ue = (se, oe = 0) => {
          oe > 32 && h(d("JSCAD array nesting limit exceeded"), void 0, "resource-limit"), Array.isArray(se) ? se.forEach((fe) => ue(fe, oe + 1)) : (F.push(se), j(F));
        };
        I.slice(1).forEach((se) => ue(se)), I = [I[0], ...F];
      }
      if (B.startsWith("Math.")) {
        const ue = { sin: Math.sin, cos: Math.cos, tan: Math.tan, asin: Math.asin, acos: Math.acos, atan: Math.atan, atan2: Math.atan2, sqrt: Math.sqrt, abs: Math.abs, floor: Math.floor, ceil: Math.ceil, round: Math.round, min: Math.min, max: Math.max, pow: Math.pow, hypot: Math.hypot }[B.slice(5)];
        return ue ? P(ue(...I.map(P))) : u(B);
      }
      if (B === "utils.degToRad")
        return P(I[0]) * Math.PI / 180;
      if (B === "utils.radToDeg")
        return P(I[0]) * 180 / Math.PI;
      if (R.receiver) {
        const F = R.receiver;
        switch (B) {
          case "array.push":
            return j([...F, ...I]), F.push(...I), F.length;
          case "array.concat":
            return j(F.concat(...I.map((ue) => Array.isArray(ue) ? ue : [ue])));
          case "array.slice":
            return F.slice(I[0] === void 0 ? 0 : P(I[0]), I[1] === void 0 ? void 0 : P(I[1]));
          case "array.map":
            return j(F.map((ue, se) => _(I[0], [ue, se, F])));
        }
        return u(B);
      }
      if (B.startsWith("maths.vec2.")) {
        const F = B.slice(11);
        if (F === "create")
          return [0, 0];
        const ue = q(I[0]);
        if (ue.length !== 2)
          return u(B);
        let se;
        if (F === "fromAngleRadians") {
          const oe = P(I[1]);
          se = [Math.cos(oe), Math.sin(oe)];
        } else if (F === "normal") {
          const oe = Y(I[1], 2);
          se = [-oe[1], oe[0]];
        } else if (F === "scale") {
          const oe = Y(I[1], 2), fe = P(I[2]);
          se = oe.map((Ce) => Ce * fe);
        } else
          return u(B);
        return ue[0] = P(se[0]), ue[1] = P(se[1]), ue;
      }
      if (["primitives.rectangle", "primitives.circle", "primitives.ellipse"].includes(B)) {
        const F = I[0] === void 0 ? V() : I[0];
        if (!N(F) || I.length > 1)
          return u(`${B} arguments`);
        const ue = B === "primitives.rectangle", se = ue ? ["size", "center"] : ["radius", "center", "segments"];
        for (const Ee of Object.keys(F))
          if (!se.includes(Ee))
            return u(`${B}.${Ee}`);
        const oe = Y(F.center ?? [0, 0], 2), fe = ue ? Y(F.size ?? [2, 2], 2) : B === "primitives.circle" ? [P(F.radius ?? 1), P(F.radius ?? 1)] : Y(F.radius ?? [1, 1], 2);
        if (fe.some((Ee) => Ee <= 0) && h(d("Expected positive JSCAD profile dimensions")), ue) {
          const [Ee, Ne] = fe.map((Le) => Le / 2);
          return new Tt([[-Ee, -Ne], [Ee, -Ne], [Ee, Ne], [-Ee, Ne]].map((Le) => Le.map((He, rt) => P(He + oe[rt]))));
        }
        const Ce = P(F.segments ?? 32);
        return (!Number.isInteger(Ce) || Ce < 3 || Ce > 256) && h(d("JSCAD profile segments must be an integer from 3 to 256")), new Tt(Array.from({ length: Ce }, (Ee, Ne) => {
          const Le = 2 * Math.PI * Ne / Ce;
          return [P(oe[0] + fe[0] * Math.cos(Le)), P(oe[1] + fe[1] * Math.sin(Le))];
        }));
      }
      if (B.startsWith("transforms.") && I.slice(1).some((F) => F instanceof Tt)) {
        const F = I.slice(1);
        if (!F.length || !F.every((Ee) => Ee instanceof Tt))
          return u(`${B} mixed profiles/solids`);
        if (B === "transforms.transform") {
          const Ee = q(I[0]).map(P);
          if (Ee.length !== 16 || [Ee[2], Ee[6], Ee[14]].some((Le) => Le !== 0) || Ee[3] !== 0 || Ee[7] !== 0 || Ee[11] !== 0 || Ee[15] !== 1)
            return u("profile affine matrix");
          const Ne = F.map((Le) => ie(`affine2d(${[Ee[0], Ee[4], Ee[12], Ee[1], Ee[5], Ee[13]].join(",")}, ${Le.source})`));
          return Ne.length === 1 ? Ne[0] : Ne;
        }
        if (B === "transforms.mirror") {
          const Ee = I[0];
          if (!N(Ee) || Object.keys(Ee).some((gn) => !["normal", "origin"].includes(gn)))
            return u(B + " options");
          const Ne = Y(Ee.normal ?? [0, 0, 1]), Le = Y(Ee.origin ?? [0, 0, 0]);
          if (Le[2] !== 0 || Ne[2] !== 0 && (Ne[0] !== 0 || Ne[1] !== 0))
            return u("profile mirror outside XY plane");
          if (Ne[2] !== 0)
            return I.length === 2 ? I[1] : I.slice(1);
          const [He, rt] = Ne, gt = He * He + rt * rt;
          gt || h(d("Transform axis must be nonzero"));
          const ht = [1 - 2 * He * He / gt, -2 * He * rt / gt, 0, -2 * He * rt / gt, 1 - 2 * rt * rt / gt, 0];
          ht[2] = Le[0] - ht[0] * Le[0] - ht[1] * Le[1], ht[5] = Le[1] - ht[3] * Le[0] - ht[4] * Le[1];
          const sn = F.map((gn) => ie(`affine2d(${ht.join(",")}, ${gn.source})`));
          return sn.length === 1 ? sn[0] : sn;
        }
        const ue = B.slice(11);
        let se = [0, 0], oe = [1, 1], fe = 0;
        if (ue === "translate") {
          const Ee = q(I[0]);
          Ee.length === 3 && P(Ee[2]) === 0 ? se = Y(Ee.slice(0, 2), 2) : se = Y(Ee, 2);
        } else if (ue === "translateX" || ue === "translateY")
          se[ue === "translateX" ? 0 : 1] = P(I[0]);
        else if (ue === "scale") {
          const Ee = q(I[0]);
          if (Ee.length > 3)
            return u("scale factor vector");
          if (oe = Y([...Ee, ...Array(3 - Ee.length).fill(1)]).slice(0, 2), oe.some((Ne) => Ne === 0))
            return new Tt([]);
        } else if (ue === "rotateZ")
          fe = P(I[0]);
        else if (ue === "rotate") {
          const Ee = Y(I[0]);
          if (Ee[0] !== 0 || Ee[1] !== 0)
            return u("profile rotation outside XY plane");
          fe = Ee[2];
        } else
          return u(B);
        const Ce = F.map((Ee) => ie(`move2d(${se.join(", ")}, rotate2d(${fe * 180 / Math.PI}, scale2d(${oe.join(", ")}, ${Ee.source})))`));
        return Ce.length === 1 ? Ce[0] : Ce;
      }
      if (B === "geometries.geom3.create")
        return I.length ? u("geom3.create with polygons") : O("empty()");
      if (B === "primitives.polyhedron") {
        const F = I[0];
        if (!N(F) || Object.keys(F).some((fe) => !["points", "faces", "orientation"].includes(fe)) || I.length !== 1)
          return u("polyhedron options");
        const ue = q(F.points).map((fe) => Y(fe)), se = q(F.faces).map((fe) => q(fe).map(P)), oe = F.orientation ?? "outward";
        return ["outward", "inward"].includes(oe) ? O(`polyhedron([${ue.map((fe) => "[" + fe.join(",") + "]").join(",")}],[${se.map((fe) => "[" + (oe === "inward" ? [...fe].reverse() : fe).join(",") + "]").join(",")}])`) : u("polyhedron orientation");
      }
      if (B === "primitives.polygon") {
        const F = I[0];
        return !N(F) || Object.keys(F).some((ue) => !["points", "closed"].includes(ue)) || F.closed === !1 ? u("primitives.polygon options") : new Tt(q(F.points).map((ue) => Y(ue, 2)));
      }
      if (["maths.mat4.create", "maths.mat4.fromTranslation", "maths.mat4.fromScaling"].includes(B)) {
        const F = [1, 0, 0, 0, 0, 1, 0, 0, 0, 0, 1, 0, 0, 0, 0, 1];
        if (B === "maths.mat4.create")
          return I.length ? u(B) : F;
        const ue = q(I[0]), se = Y(I[1]);
        if (ue.length !== 16 || I.length !== 2)
          return u(B);
        if (B === "maths.mat4.fromTranslation")
          for (let oe = 0; oe < 3; oe++)
            F[12 + oe] = se[oe];
        else
          for (let oe = 0; oe < 3; oe++)
            F[oe * 5] = se[oe];
        return F.forEach((oe, fe) => ue[fe] = oe), ue;
      }
      if (B === "extrusions.slice.transform") {
        const F = q(I[0]).map(P), ue = I[1];
        return I.length !== 2 || !(ue instanceof ar) || F.length !== 16 || F[3] !== 0 || F[7] !== 0 || F[11] !== 0 || F[15] !== 1 ? u("slice affine matrix") : new ar(ue.points.map((se) => [0, 1, 2].map((oe) => P(F[oe] * se[0] + F[4 + oe] * se[1] + F[8 + oe] * se[2] + F[12 + oe]))));
      }
      if (B === "extrusions.slice.fromPoints") {
        if (I.length !== 1)
          return u(B);
        const F = q(I[0]).map((ue) => {
          const se = q(ue);
          return se.length === 2 ? [...Y(se, 2), 0] : Y(se);
        });
        return F.length < 3 && h(d("Loft needs matching planar XY sections ordered along Z")), new ar(F);
      }
      if (B === "extrusions.extrudeFromSlices") {
        const F = I[0];
        if (!N(F) || I.length !== 2 || Object.keys(F).some((fe) => !["numberOfSlices", "callback", "capStart", "capEnd", "close", "repair"].includes(fe)) || !(F.callback instanceof cn))
          return u("extrudeFromSlices options/callback");
        if (F.capStart !== void 0 && F.capStart !== !0 || F.capEnd !== void 0 && F.capEnd !== !0 || F.close !== void 0 && F.close !== !1 || F.repair !== void 0 && typeof F.repair != "boolean")
          return u("uncapped or closed slice loft");
        const ue = P(F.numberOfSlices ?? 2);
        (!Number.isInteger(ue) || ue < 2) && h(d("Loft needs matching planar XY sections ordered along Z")), ue > 128 && h(d("Loft exceeds the section or vertex budget"), void 0, "resource-limit");
        const se = [];
        let oe = 0;
        for (let fe = 0; fe < ue; fe++) {
          const Ce = _(F.callback, [fe / (ue - 1), fe, I[1]]);
          if (Ce === null) {
            if (fe === 0 || fe === ue - 1)
              return u("skipped loft end cap");
            continue;
          }
          if (!(Ce instanceof ar))
            return u("extrudeFromSlices callback must return a slice or null");
          se.push(Ce.points), oe += Ce.points.length, oe > 4096 && h(d("Loft exceeds the section or vertex budget"), void 0, "resource-limit");
        }
        if (se.length >= 2) {
          const fe = se[0], Ce = fe[0];
          if (fe.reduce((Ne, Le, He) => {
            const rt = fe[(He + 1) % fe.length];
            return Ne + (Le[0] - Ce[0]) * (rt[1] - Ce[1]) - (rt[0] - Ce[0]) * (Le[1] - Ce[1]);
          }, 0) * (se.at(-1)[0][2] - Ce[2]) < 0)
            return u("inside-out slice loft");
        }
        return O(`loft([${se.map((fe) => "[" + fe.map((Ce) => "[" + Ce.join(",") + "]").join(",") + "]").join(",")}])`);
      }
      if (B === "extrusions.extrudeLinear") {
        const F = I[0], ue = I[1];
        return !N(F) || !(ue instanceof Tt) || Object.keys(F).some((se) => !["height", "twistAngle", "twistSteps"].includes(se)) || I.length !== 2 ? u("extrusions.extrudeLinear options/profile") : (P(F.twistAngle ?? 0) !== 0 && (l = !0), O(`extrudeProfile(${P(F.height ?? 1)}, ${ue.source}, ${P(F.twistAngle ?? 0) * 180 / Math.PI}, ${P(F.twistSteps ?? 1)})`));
      }
      if (B === "extrusions.extrudeRotate") {
        const F = I[0], ue = I[1];
        if (!N(F) || !(ue instanceof Tt) || Object.keys(F).some((fe) => !["angle", "startAngle", "segments", "overflow"].includes(fe)) || I.length !== 2 || F.overflow !== void 0 && F.overflow !== "cap")
          return u("extrusions.extrudeRotate options/profile");
        l = !0;
        const se = P(F.angle ?? 2 * Math.PI), oe = P(F.startAngle ?? 0);
        return se <= 0 || se > 2 * Math.PI || oe < 0 || oe + se > 2 * Math.PI + 1e-10 ? u("extrudeRotate angle interval") : O(`rotate([0,0,${oe * 180 / Math.PI}], revolve(${ue.source}, ${se * 180 / Math.PI}, ${P(F.segments ?? 12)}))`);
      }
      if (B === "geometries.geom2.create")
        return I.length ? u("geom2.create with sides") : ie("union2d()");
      if (["hulls.hull", "hulls.hullChain", "booleans.union", "booleans.subtract", "booleans.intersect"].includes(B)) {
        const F = [], ue = (se) => {
          Array.isArray(se) ? se.forEach(ue) : F.push(se);
        };
        if (I.forEach(ue), F.some((se) => se instanceof Tt)) {
          if (!F.every((fe) => fe instanceof Tt))
            return u("mixed 2D profiles and 3D solids");
          const se = F, oe = B === "hulls.hull" ? "hull2d" : B === "booleans.subtract" ? "subtract2d" : B === "booleans.intersect" ? "intersect2d" : "union2d";
          return B === "hulls.hullChain" ? se.length < 2 ? u("hullChain needs two profiles") : ie(`union2d(${se.slice(1).map((fe, Ce) => `hull2d(${se[Ce].source},${fe.source})`).join(",")})`) : ie(`${oe}(${se.map((fe) => fe.source).join(",")})`);
        }
        if (B === "hulls.hullChain") {
          const se = Q(I);
          return se.length < 2 ? u("hullChain needs two solids") : le("union", se.slice(1).map((oe, fe) => le("hull", [se[fe], oe])));
        }
      }
      if (B === "hulls.hull")
        return le("hull", Q(I));
      const we = { "booleans.union": "union", "booleans.subtract": "subtract", "booleans.intersect": "intersect" };
      if (we[B])
        return le(we[B], Q(I));
      if (B === "colors.colorize") {
        i = !0;
        const F = Y(I[0], Array.isArray(I[0]) ? I[0].length : 3);
        if (F.length < 3 || F.length > 4 || F.some((oe) => oe < 0 || oe > 1) || F.length === 4 && F[3] !== 1)
          return u("colorize alpha/color");
        const ue = "#" + F.slice(0, 3).map((oe) => Math.round(oe * 255).toString(16).padStart(2, "0")).join(""), se = Q(I.slice(1)).map((oe) => O(oe.source, ue));
        return se.length === 1 ? se[0] : se;
      }
      if (B === "primitives.torus") {
        const F = I[0] === void 0 ? V() : I[0];
        if (!N(F) || I.length > 1 || Object.keys(F).some((oe) => !["innerRadius", "outerRadius", "innerSegments", "outerSegments", "innerRotation", "outerRotation", "startAngle"].includes(oe)))
          return u("torus options");
        const ue = P(F.outerRotation ?? 2 * Math.PI), se = P(F.startAngle ?? 0);
        return ue <= 0 || ue > 2 * Math.PI || se < 0 || se >= 2 * Math.PI ? u("torus angle interval") : O(`torus(${P(F.outerRadius ?? 4)},${P(F.innerRadius ?? 1)},${P(F.innerSegments ?? 32)},${P(F.outerSegments ?? 32)},${P(F.innerRotation ?? 0) * 180 / Math.PI},${ue * 180 / Math.PI},${se * 180 / Math.PI})`);
      }
      if (B === "primitives.ellipsoid" || B === "primitives.roundedCylinder") {
        const F = I[0] === void 0 ? V() : I[0], ue = B === "primitives.ellipsoid";
        if (!N(F) || I.length > 1 || Object.keys(F).some((oe) => !(ue ? ["radius", "center", "segments"] : ["radius", "height", "roundRadius", "center", "segments"]).includes(oe)))
          return u(B + " options");
        let se = ue ? `ellipsoid(${Y(F.radius ?? [1, 1, 1]).join(",")},${P(F.segments ?? 32)})` : `roundedCylinder(${P(F.radius ?? 1)},${P(F.height ?? 2)},${P(F.roundRadius ?? 0.2)},${P(F.segments ?? 32)})`;
        return !ue && F.roundRadius === 0 && (se = `cylinder(${P(F.radius ?? 1)},${P(F.height ?? 2)},32)`), F.center !== void 0 && (se = `move([${Y(F.center).join(",")}],${se})`), O(se);
      }
      if (B.startsWith("primitives.")) {
        const F = I[0] === void 0 ? V() : I[0];
        if (!N(F) || I.length > 1)
          return u(`${B} arguments`);
        const ue = B.slice(11), se = ue === "cuboid" ? ["size", "center"] : ue === "cube" ? ["size", "center"] : ue === "cylinder" ? ["radius", "height", "segments", "center"] : ue === "sphere" ? ["radius", "segments", "center"] : ue === "cylinderElliptic" ? ["startRadius", "endRadius", "height", "segments", "center", "startAngle", "endAngle"] : [];
        if (!se.length)
          return u(B);
        for (const Ce of Object.keys(F))
          if (!se.includes(Ce))
            return u(`${B}.${Ce}`);
        const oe = P(F.segments ?? 32);
        let fe;
        if (ue === "cube") {
          const Ce = P(F.size ?? 2);
          fe = `box(${Ce}, ${Ce}, ${Ce})`;
        } else if (ue === "cuboid")
          fe = `box(${Y(F.size ?? [2, 2, 2]).join(", ")})`;
        else if (ue === "cylinderElliptic") {
          const Ce = Y(F.startRadius ?? [1, 1], 2), Ee = Y(F.endRadius ?? [1, 1], 2), Ne = F.startAngle !== void 0 || F.endAngle !== void 0;
          if ([Ce, Ee].some((Le) => Le.some((He) => He === 0) && Le.some((He) => He > 0)))
            return u("cylinderElliptic line end");
          if (Ne || Ce[0] !== Ce[1] || Ee[0] !== Ee[1]) {
            if (!Number.isInteger(oe))
              return u("fractional elliptic tessellation");
            const Le = P(F.startAngle ?? 0), He = P(F.endAngle ?? 2 * Math.PI);
            if (Le < 0 || He < 0)
              return u(d("Negative elliptical angles are not supported"));
            const rt = 2 * Math.PI;
            let gt = He % rt - Le % rt;
            gt <= 0 && (gt += rt);
            const ht = Math.floor(oe * gt / rt);
            if (ht < 1)
              return u(d("Elliptical sector needs at least one angular segment"));
            fe = `ellipticFrustum(${Ce.join(",")},${Ee.join(",")},${P(F.height ?? 2)},${oe}${Ne ? `,${Le * 180 / Math.PI},${(gt === rt ? Le : He) * 180 / Math.PI},${ht}` : ""})`;
          } else
            fe = `frustum(${Ce[0]},${Ee[0]},${P(F.height ?? 2)},${oe})`;
        } else ue === "cylinder" ? fe = `cylinder(${P(F.radius ?? 1)}, ${P(F.height ?? 2)}, ${oe})` : fe = `sphere(${P(F.radius ?? 1)}, ${oe})`;
        return F.center !== void 0 && (fe = `move([${Y(F.center).join(", ")}], ${fe})`), O(fe);
      }
      if (B === "transforms.transform") {
        const F = q(I[0]).map(P);
        if (F.length !== 16 || F[3] !== 0 || F[7] !== 0 || F[11] !== 0 || F[15] !== 1)
          return u("affine matrix");
        const ue = [F[0], F[4], F[8], F[12], F[1], F[5], F[9], F[13], F[2], F[6], F[10], F[14]], se = Q(I.slice(1)).map((oe) => O(`affine([${ue.join(",")}],${oe.source})`, oe.color));
        return se.length === 1 ? se[0] : se;
      }
      if (B === "transforms.mirror") {
        const F = I[0];
        if (!N(F) || Object.keys(F).some((fe) => !["normal", "origin"].includes(fe)))
          return u(B + " options");
        const ue = Y(F.normal ?? [0, 0, 1]), se = Y(F.origin ?? [0, 0, 0]), oe = Q(I.slice(1)).map((fe) => O(`move([${se.join(",")}],mirror([${ue.join(",")}],move([${se.map((Ce) => -Ce).join(",")}],${fe.source})))`, fe.color));
        return oe.length === 1 ? oe[0] : oe;
      }
      if (B.startsWith("transforms.")) {
        const F = B.slice(11), ue = F.startsWith("translate") ? "move" : F.startsWith("rotate") ? "rotate" : F === "scale" ? "scale" : void 0;
        if (!ue)
          return u(B);
        let se;
        if (F === "scale") {
          const fe = q(I[0]);
          if (fe.length > 3)
            return u("scale factor vector");
          se = Y([...fe, ...Array(3 - fe.length).fill(1)]);
        } else if (["translate", "rotate"].includes(F))
          se = Y(I[0]);
        else if (/^(translate|rotate)[XYZ]$/.test(F))
          se = [0, 0, 0], se["XYZ".indexOf(F.at(-1))] = P(I[0]);
        else
          return u(B);
        ue === "rotate" && (se = se.map((fe) => fe * 180 / Math.PI));
        const oe = Q(I.slice(1)).map((fe) => O(`${ue}([${se.join(", ")}], ${fe.source})`, fe.color));
        return oe.length === 1 ? oe[0] : oe;
      }
      return u(B);
    } finally {
      r--;
    }
  }
  k($.body, z);
  const G = x(n.entryPoint ?? "main"), Z = W.exports, he = Z instanceof cn && G === "main" ? Z : N(Z) ? Z[G] : void 0;
  he instanceof cn || h(d`JSCAD file must export the function “${G}”`);
  const K = V(), ve = {}, pe = /* @__PURE__ */ new Map();
  if (N(Z) && Z.getParameterDefinitions) {
    const R = q(_(Z.getParameterDefinitions, []));
    for (const I of R)
      (!N(I) || typeof I.name != "string") && h(d("Invalid JSCAD parameter definition")), I.type !== "group" && (x(I.name), ["number", "boolean", "string"].includes(typeof I.initial) || h(d("JSCAD parameter needs a scalar initial value")), Object.hasOwn(K, I.name) && h(d("Duplicate JSCAD parameter definition")), pe.set(I.name, I), K[I.name] = I.initial, ve[I.name] = I.initial);
  }
  for (const [R, I] of Object.entries(t)) {
    Object.hasOwn(K, R) || h(d`Unknown JSCAD parameter “${R}”`);
    let B = I;
    typeof K[R] == "number" && typeof I == "string" && /^[+-]?(?:\d+(?:\.\d*)?|\.\d+)(?:e[+-]?\d+)?$/i.test(I.trim()) && (B = Number(I)), typeof K[R] == "boolean" && typeof I == "string" && ["true", "false"].includes(I.trim()) && (B = I.trim() === "true"), typeof B != typeof K[R] && h(d`Invalid JSCAD parameter “${R}”`), typeof B == "number" && P(B), K[R] = B, ve[R] = B;
  }
  for (const [R, I] of pe) {
    const B = K[R];
    typeof B == "number" && (I.type === "int" && !Number.isInteger(B) || typeof I.min == "number" && B < I.min || typeof I.max == "number" && B > I.max) && h(d`JSCAD parameter “${R}” is outside its declared range`), Array.isArray(I.values) && !I.values.includes(B) && h(d`Invalid JSCAD parameter “${R}”`);
  }
  const H = n.arguments ? [...n.arguments] : [K];
  if (n.arguments) {
    H.length > 64 && h(d("JSCAD argument limit exceeded"));
    for (const R of H)
      typeof R == "number" ? P(R) : (typeof R != "string" && typeof R != "boolean" || typeof R == "string" && R.length > 1024) && h(d("Invalid JSCAD entry argument"));
  }
  const te = Q([_(he, H)]);
  te.length || h(d("JSCAD construction returned no solids"));
  const ye = [d("JSCAD conversion is an evaluated snapshot; keep the original source for parametric edits.")];
  l && ye.push(d("Curved and twisted extrusion meshes use native tessellation; coarse slice counts can differ from JSCAD.")), te.length > 1 && ye.push(d("Multiple JSCAD outputs are combined into one rigid body in the code editor.")), i && ye.push(d("Only whole-output JSCAD colours are retained in conversion metadata; face colours are not converted."));
  const Je = ye.map((R, I) => ({ id: I === 0 ? "jscad.parameters.snapshot" : R === d("Curved and twisted extrusion meshes use native tessellation; coarse slice counts can differ from JSCAD.") ? "jscad.extrusion.tessellation" : R === d("Multiple JSCAD outputs are combined into one rigid body in the code editor.") ? "jscad.outputs.combined" : "jscad.appearance.face-colours", message: R })), ut = (R) => {
    const I = { version: 1, language: "brickwright-cad-script", parameters: {}, source: `// Converted JSCAD snapshot. Units: millimetres; rotations converted to degrees.
${Je.map((B) => "// Import notice: " + JSON.stringify(B)).join(`
`)}
return ${R.source.replace(/,\s*(?=(?:box|cylinder|sphere|move|rotate|scale|union|subtract|intersect)\()/g, `,
  `)};
` };
    try {
      Kt(I);
    } catch (B) {
      h(d`Converted JSCAD construction: ${B instanceof En ? B.detail : B instanceof Error ? B.message : String(B)}`, he.node);
    }
    return I;
  };
  return { program: ut(le("union", te)), outputs: te.map((R) => ({ program: ut(R), ...R.color ? { color: R.color } : {} })), warnings: ye, notices: Je, parameters: ve, evaluatedSnapshot: !0 };
}
const qn = 60, Wl = /* @__PURE__ */ new Set([
  "box",
  "cylinder",
  "frustum",
  "sphere",
  "torus",
  "ellipsoid",
  "roundedCylinder",
  "ellipticFrustum",
  "extrude",
  "extrudeProfile",
  "revolve",
  "loft",
  "smoothLoft",
  "polyhedron",
  "hull",
  "minkowski",
  "union",
  "subtract",
  "intersect",
  "move",
  "rotate",
  "scale",
  "mirror",
  "axisRotate",
  "resize",
  "affine",
  "repeat"
]);
function Zl(e) {
  let t = 0;
  const n = () => {
    for (; /\s/.test(e[t] ?? ""); )
      t++;
  };
  function o() {
    n();
    const i = t, l = /^[A-Za-z][A-Za-z0-9_]*/.exec(e.slice(t, t + 64))?.[0];
    if (l && e[t + l.length] === "(") {
      const h = r(l);
      if (n(), t >= e.length || e[t] === "," || e[t] === ")")
        return h;
      t = i;
    }
    for (let h = 0; t < e.length; t++) {
      const u = e[t];
      if (u === '"') {
        for (t++; t < e.length && e[t] !== '"'; t++)
          e[t] === "\\" && t++;
        continue;
      }
      if (u === "(" || u === "[")
        h++;
      else if (u === ")" || u === "]") {
        if (!h)
          break;
        h--;
      } else if (u === "," && !h)
        break;
    }
    return e.slice(i, t).trim();
  }
  function r(i) {
    t += i.length + 1;
    const l = [];
    if (n(), e[t] === ")")
      t++;
    else
      for (; ; ) {
        l.push(o()), n();
        const h = e[t++];
        if (h === ")")
          break;
        if (h !== ",")
          throw new SyntaxError("Unexpected end of a CAD Script call");
      }
    return Sn(i, l);
  }
  const s = o();
  if (typeof s == "string")
    throw new SyntaxError("Expected a CAD Script call");
  return s;
}
const Sn = (e, t) => ({ name: e, args: t, text: `${e}(${t.map((n) => typeof n == "string" ? n : n.text).join(", ")})` });
function yr(e) {
  const t = e.args.map((n) => typeof n == "string" ? n : yr(n));
  if (e.name === "union" && t.length > qn)
    return yr(Sn("union", Vs(t).map((n) => n.length === 1 ? n[0] : Sn("union", n))));
  if (e.name === "subtract" && t.length > qn) {
    const [n, ...o] = t;
    return Sn("subtract", [n, ...Vs(o).map((r) => r.length === 1 ? r[0] : yr(Sn("union", r)))]);
  }
  return Sn(e.name, t);
}
const Vs = (e) => Array.from({ length: Math.ceil(e.length / qn) }, (t, n) => e.slice(n * qn, (n + 1) * qn));
function Kl(e) {
  const t = yr(Zl(e)), n = /* @__PURE__ */ new Map(), o = (u) => {
    const y = (n.get(u.text) ?? 0) + 1;
    if (n.set(u.text, y), y === 1)
      for (const $ of u.args)
        typeof $ != "string" && o($);
  };
  o(t);
  const r = /* @__PURE__ */ new Map(), s = [], i = hr.statements - 1, l = (u) => {
    const y = r.get(u.text);
    if (y)
      return y;
    const $ = `${u.name}(${u.args.map((C) => typeof C == "string" ? C : l(C)).join(", ")})`;
    if (u === t || n.get(u.text) < 2 || !Wl.has(u.name) || $.length < 24 || s.length >= i)
      return $;
    const E = `part${r.size + 1}`;
    return r.set(u.text, E), s.push(`let ${E} = ${$};`), E;
  }, h = l(t);
  return [...s, `return ${h};`].join(`
`);
}
const Sr = 24, vt = (e, t) => [e[0] - t[0], e[1] - t[1]], mn = (e) => Math.hypot(e[0], e[1]), Gt = (e) => {
  const t = mn(e);
  return [e[0] / t, e[1] / t];
};
function sa(e, t, n, o) {
  const r = mn(vt(e, n)), s = Math.atan2(e[1] - n[1], e[0] - n[0]), i = Math.max(2, Math.ceil(Sr * Math.abs(o) / Math.PI)), l = vt(t, n), h = Math.sign(o);
  return { points: Array.from({ length: i }, (u, y) => y === i - 1 ? t : [n[0] + r * Math.cos(s + o * (y + 1) / i), n[1] + r * Math.sin(s + o * (y + 1) / i)]), tangent: Gt([-l[1] * h, l[0] * h]) };
}
function Fo(e, t, n) {
  const o = vt(t, e), r = mn(o), s = Gt(o);
  if (Math.abs(n) < 1e-12)
    return { points: [t], tangent: s };
  const i = Math.abs(n), l = (r * r / 4 + i * i) / (2 * i), h = [-s[1], s[0]], u = Math.sign(n), y = [(e[0] + t[0]) / 2, (e[1] + t[1]) / 2], $ = [y[0] + h[0] * u * (i - l), y[1] + h[1] * u * (i - l)];
  return sa(e, t, $, -u * 4 * Math.atan(2 * i / r));
}
const Xl = (e, t, n) => Fo(e, t, -n * mn(vt(t, e)) / 2);
function Gl(e, t, n) {
  const o = mn(vt(t, e)) / 2, r = Math.abs(n);
  if (!(o < 1e-9 || r < o - 1e-9))
    return Fo(e, t, Math.sign(n) * (r - Math.sqrt(Math.max(0, r * r - o * o))));
}
function Hl(e, t, n) {
  const o = Gt(n), r = vt(t, e), s = [-o[1], o[0]], i = s[0] * r[0] + s[1] * r[1], l = o[0] * r[0] + o[1] * r[1];
  if (Math.abs(i) < 1e-9 * Math.max(1, mn(r)) && l > 0)
    return { points: [t], tangent: o };
  const h = (r[0] * r[0] + r[1] * r[1]) / (2 * i), u = [e[0] + s[0] * h, e[1] + s[1] * h];
  return sa(e, t, u, 2 * Math.atan2(i, l));
}
function Ql(e) {
  const n = Array.from({ length: 32 }, (r, s) => {
    let i = e;
    const l = (s + 1) / 32;
    for (; i.length > 1; )
      i = i.slice(1).map((h, u) => [i[u][0] + (h[0] - i[u][0]) * l, i[u][1] + (h[1] - i[u][1]) * l]);
    return i[0];
  });
  n[31] = e.at(-1);
  let o = e.length - 2;
  for (; o > 0 && mn(vt(e.at(-1), e[o])) < 1e-12; )
    o--;
  return { points: n, tangent: Gt(vt(e.at(-1), e[o])) };
}
function eu(e, t, n, o, r, s) {
  const i = r * Math.PI / 180, l = Math.cos(i), h = Math.sin(i);
  return Array.from({ length: s }, (u, y) => {
    const $ = 2 * Math.PI * y / s, E = n * Math.cos($), C = o * Math.sin($);
    return [e + E * l - C * h, t + E * h + C * l];
  });
}
function tu(e, t, n, o, r, s, i) {
  const l = r * Math.PI / 180, h = Math.cos(l), u = Math.sin(l), y = (e[0] - t[0]) / 2, $ = (e[1] - t[1]) / 2, E = h * y + u * $, C = -u * y + h * $, x = Math.max(1, Math.sqrt(E * E / (n * n) + C * C / (o * o)));
  n *= x, o *= x;
  const V = Math.sqrt(Math.max(0, (n * n * o * o - n * n * C * C - o * o * E * E) / (n * n * C * C + o * o * E * E))) * (s === !i ? -1 : 1), N = V * n * C / o, P = -V * o * E / n, q = [h * N - u * P + (e[0] + t[0]) / 2, u * N + h * P + (e[1] + t[1]) / 2], Y = Math.atan2((C - P) / o, (E - N) / n), j = Math.atan2((-C - P) / o, (-E - N) / n);
  let O = j - Y;
  i && O > 0 && (O -= 2 * Math.PI), !i && O < 0 && (O += 2 * Math.PI);
  const Q = (re) => [q[0] + n * Math.cos(re) * h - o * Math.sin(re) * u, q[1] + n * Math.cos(re) * u + o * Math.sin(re) * h], ie = Math.max(2, Math.ceil(Sr * Math.abs(O) / Math.PI)), le = Math.sign(O), z = -n * Math.sin(j) * le, W = o * Math.cos(j) * le;
  return { points: Array.from({ length: ie }, (re, ee) => ee === ie - 1 ? t : Q(Y + O * (ee + 1) / ie)), tangent: Gt([z * h - W * u, z * u + W * h]) };
}
function nu(e, t, n, o, r) {
  const s = r * Math.PI / 180, i = Math.cos(s), l = Math.sin(s), h = n / 2, u = [];
  for (const [y, $] of [[o / 2, -Math.PI / 2], [-o / 2, Math.PI / 2]])
    for (let E = 0; E <= Sr; E++) {
      const C = $ + Math.PI * E / Sr, x = y + h * Math.cos(C), V = h * Math.sin(C);
      u.push([e + x * i - V * l, t + x * l + V * i]);
    }
  return u;
}
const ru = (e) => e.reduce((t, n, o) => {
  const r = e[(o + 1) % e.length];
  return t + n[0] * r[1] - r[0] * n[1];
}, 0) / 2;
function ou(e, t) {
  const n = Math.sign(ru(e)), o = e.length, r = e.map((s, i) => {
    const l = Gt(vt(s, e[(i + o - 1) % o])), h = Gt(vt(e[(i + 1) % o], s)), u = [-l[1] * n, l[0] * n], y = [-h[1] * n, h[0] * n], $ = 1 + u[0] * y[0] + u[1] * y[1];
    return $ < 1e-6 ? [NaN, NaN] : [s[0] + t * (u[0] + y[0]) / $, s[1] + t * (u[1] + y[1]) / $];
  });
  for (let s = 0; s < o; s++) {
    const i = vt(e[(s + 1) % o], e[s]), l = vt(r[(s + 1) % o], r[s]);
    if (!(i[0] * l[0] + i[1] * l[1] > 1e-9))
      return;
  }
  return r;
}
function su(e, t) {
  const n = t / 2, o = [], r = [];
  for (let s = 0; s < e.length; s++) {
    const i = s ? Gt(vt(e[s], e[s - 1])) : void 0, l = s + 1 < e.length ? Gt(vt(e[s + 1], e[s])) : void 0, h = i ?? l, u = l ?? i, y = 1 + h[0] * u[0] + h[1] * u[1];
    if (y < 2 / 64)
      return;
    const $ = [-(h[1] + u[1]) * n / y, (h[0] + u[0]) * n / y];
    o.push([e[s][0] + $[0], e[s][1] + $[1]]), r.unshift([e[s][0] - $[0], e[s][1] - $[1]]);
  }
  return [...o, ...r];
}
const ia = (e, t, n = 1) => [e[0] + n * t[0], e[1] + n * t[1], e[2] + n * t[2]], qs = (e, t) => [e[1] * t[2] - e[2] * t[1], e[2] * t[0] - e[0] * t[2], e[0] * t[1] - e[1] * t[0]], iu = (e) => Math.hypot(e[0], e[1], e[2]), au = (e) => {
  const t = iu(e);
  return t > 1e-12 ? e.map((n) => n / t) : [0, 0, 0];
}, _t = (e) => {
  const t = Math.abs(e) < 1e-12 ? 0 : Number(e.toFixed(6));
  return String(Object.is(t, -0) ? 0 : t);
};
function cu(e, t, n) {
  const o = [], r = (l, h, u) => [[e, t][l][0], [e, t][h][1], [e, t][u][2]], s = (l, h, u) => o.push({ owners: [], slot: l, patch: { kind: "segment", a: h, b: u } });
  for (const [l, h] of [[0, 0], [1, 0], [1, 1], [0, 1]])
    s("corner", r(l, h, 0), r(l, h, 1));
  for (const [l, h] of [[1, "top-perimeter"], [0, "bottom-perimeter"]])
    s(h, r(0, 0, l), r(1, 0, l)), s(h, r(1, 0, l), r(1, 1, l)), s(h, r(1, 1, l), r(0, 1, l)), s(h, r(0, 1, l), r(0, 0, l));
  const i = [["left", 0, -1], ["right", 0, 1], ["front", 1, -1], ["back", 1, 1], ["bottom", 2, -1], ["top", 2, 1]].map(([l, h, u]) => {
    const y = [0, 0, 0];
    return y[h] = u, { owners: [], slot: `side:${l}`, patch: { kind: "plane", origin: [...u > 0 ? t : e], normal: y } };
  });
  return { origin: n, labels: [...o, ...i] };
}
function lu({ diameter: e, counterbore: t, countersink: n, tip: o }, r, s, i) {
  const l = (u, y, $) => `move([0, 0, ${_t((y + $) / 2)}], cylinder(${_t(u)}, ${_t(y - $)}))`, h = [l(e / 2, s, -r - i)];
  if (t && h.push(l(t.diameter / 2, s, -t.depth)), n) {
    const { diameter: y, slope: $ } = n, E = (y - e) / 2 / $ + 0.01;
    h.push(`move([0, 0, ${_t(0.01 - E / 2)}], frustum(${_t(e / 2)}, ${_t(y / 2 + 0.01 * $)}, ${_t(E)}))`);
  }
  return o !== void 0 && h.push(`move([0, 0, ${_t(-r - o / 2)}], frustum(0, ${_t(e / 2)}, ${_t(o)}))`), h;
}
function uu(e, t, n, o, r, s) {
  const i = e.diameter / 2, l = (E) => ia(n, o, E), h = (E, C) => ({ owners: t, slot: E, patch: C }), u = (E, C, x) => h(E, { kind: "circle", center: l(C), axis: o, radius: x }), y = e.countersink?.diameter ?? e.counterbore?.diameter ?? e.diameter, $ = [
    // The far part of a through bore has another name in kernelCAD.
    h("wall", { kind: "cylinder", origin: n, axis: o, radius: i, from: 0, to: s ? 0.75 * r : r }),
    u("entry-rim", 0, y / 2)
  ];
  if (s ? $.push(u("exit-rim", r, i)) : e.tip !== void 0 ? $.push(h("floor", { kind: "cone", origin: n, axis: o, radius: i, from: r - 0.05, to: r + e.tip })) : $.push(h("floor", { kind: "disc", origin: l(r), normal: o, radius: i }), u("floor-rim", r, i)), e.counterbore) {
    const { diameter: E, depth: C } = e.counterbore;
    $.push(h("counterbore-wall", { kind: "cylinder", origin: n, axis: o, radius: E / 2, from: 0, to: C }), h("counterbore-floor", { kind: "disc", origin: l(C), normal: o, radius: E / 2 }));
  }
  return e.countersink && $.push(h("countersink-cone", { kind: "cone", origin: n, axis: o, radius: e.countersink.diameter / 2, from: 0, to: r })), $;
}
function fu(e, t, n, o, r, s, i, l) {
  const h = Math.max(0, ...t.flat().map((u) => Math.hypot(u[0], u[1])));
  return [{ owners: e, slot: "wall", patch: { kind: "prism", origin: n, x: o, y: r, axis: s, from: 1e-3, to: i - 1e-3, outlines: t } }, ...l ? [] : [{ owners: e, slot: "floor", patch: { kind: "disc", origin: ia(n, s, i), normal: s, radius: h } }]];
}
function du(e) {
  const t = [0, 1, 2].find((o) => Math.abs(e[o]) > 0.999);
  if (t !== void 0)
    return t === 2 ? { u: [1, 0, 0], v: [0, 1, 0] } : t === 0 ? { u: [0, 1, 0], v: [0, 0, 1] } : { u: [1, 0, 0], v: [0, 0, 1] };
  const n = au(qs(Math.abs(e[2]) < 0.9 ? [0, 0, 1] : [1, 0, 0], e));
  return { u: n, v: qs(e, n) };
}
class pt {
  constructor(t, n, o = !1) {
    Te(this, "target");
    Te(this, "ast");
    Te(this, "lenient");
    this.target = t, this.ast = n, this.lenient = o;
  }
}
const Ys = ["face", "edge", "vertex", "connector", "part", "solid"];
function hu(e, t) {
  return t.length ? new pt(e, { op: "entityFilter", query: t.length === 1 ? t[0].ast : { op: "intersection", queries: t.map((n) => n.ast) }, kind: e }) : new pt(e, { op: "everything", kind: e });
}
function pu(e) {
  const t = (n) => {
    switch (n.op) {
      case "nothing":
        return "nothing()";
      case "everything":
        return `everything(${n.kind})`;
      case "createdBy":
      case "newSince":
      case "derivedFrom":
        return `${n.op}("${n.id}"${n.kind ? `, ${n.kind}` : ""})`;
      case "containsPoint":
        return `containsPoint([${n.point.join(",")}])`;
      case "closestTo":
        return `closestTo([${n.point.join(",")}]${n.k !== void 0 ? `, ${n.k}` : ""})`;
      case "geometryType":
        return `geometryType(${n.geomType})`;
      case "withLabel":
        return `withLabel("${n.label}")`;
      case "withFeatureName":
        return `withFeatureName("${n.name}")`;
      case "fromString":
        return `fromString("${n.ref}")`;
      case "ownedByPart":
      case "ownerPart":
        return `${n.op}(${t(n.query)})`;
      case "union":
      case "intersection":
        return `${n.op}(${n.queries.map(t).join(", ")})`;
      case "subtraction":
        return `subtraction(${t(n.a)}, ${t(n.b)})`;
      case "nthElement":
        return `nthElement(${t(n.query)}, ${n.index})`;
      case "entityFilter":
        return n.query.op === "intersection" ? `${n.kind}(${n.query.queries.map(t).join(", ")})` : n.query.op === "everything" && n.query.kind === n.kind ? `${n.kind}()` : `${n.kind}(${t(n.query)})`;
    }
  };
  return `@kcq[${t(e.ast)}]`;
}
const $n = /\bkcadFeature_(\d+)\b/, Gr = (e) => `kcadFeature_${e}`;
function aa(e, t, n, o = /* @__PURE__ */ new Set()) {
  if (e.includes(t))
    return !0;
  for (const r of e.matchAll(/\bkcadFeature_(\d+)\b/g)) {
    const s = Number(r[1]);
    if (!o.has(s) && (o.add(s), n[s] && aa(n[s].source, t, n, o)))
      return !0;
  }
  return !1;
}
const rn = (e, t) => Math.hypot(e[0] - t[0], e[1] - t[1]);
function ca(e, t, n, o) {
  let r = t;
  for (; r < n - 1 && e[r + 1] <= o; )
    r++;
  const s = [1], i = [], l = [];
  for (let h = 1; h <= t; h++) {
    i[h] = o - e[r + 1 - h], l[h] = e[r + h] - o;
    let u = 0;
    for (let y = 0; y < h; y++) {
      const $ = l[y + 1] + i[h - y], E = $ ? s[y] / $ : 0;
      s[y] = u + l[y + 1] * E, u = i[h - y] * E;
    }
    s[h] = u;
  }
  return { first: r - t, values: s };
}
function mu(e, t) {
  const n = e.length, o = e.map((r, s) => [...r, ...t[s]]);
  for (let r = 0; r < n; r++) {
    let s = r;
    for (let i = r + 1; i < n; i++)
      Math.abs(o[i][r]) > Math.abs(o[s][r]) && (s = i);
    if (Math.abs(o[s][r]) < 1e-12)
      return;
    [o[r], o[s]] = [o[s], o[r]];
    for (let i = r + 1; i < n; i++) {
      const l = o[i][r] / o[r][r];
      if (l)
        for (let h = r; h < o[i].length; h++)
          o[i][h] -= l * o[r][h];
    }
  }
  for (let r = n - 1; r >= 0; r--)
    for (let s = n; s < o[r].length; s++) {
      for (let i = r + 1; i < n; i++)
        o[r][s] -= o[r][i] * o[i][s];
      o[r][s] /= o[r][r];
    }
  return o.map((r) => r.slice(n));
}
function Hr(e, t, n, o, r) {
  const s = e.length + (r ? 2 : 0), i = (y) => {
    const { first: $, values: E } = ca(n, o, s, y), C = Array(s).fill(0);
    return E.forEach((x, V) => {
      C[$ + V] = x;
    }), C;
  }, l = t.map(i), h = e.map((y) => [...y]);
  if (r) {
    const y = (C, x) => {
      const V = Array(s).fill(0);
      return V[C] = -1, V[x] = 1, V;
    }, $ = n[o + 1] / o, E = (1 - n[n.length - o - 2]) / o;
    l.splice(1, 0, y(0, 1)), h.splice(1, 0, r[0].map((C) => C * $)), l.splice(l.length - 1, 0, y(s - 2, s - 1)), h.splice(h.length - 1, 0, r[1].map((C) => C * E));
  }
  const u = mu(l, h);
  return u && { degree: o, knots: n, points: u };
}
function gu(e, t, n) {
  const o = e.length, r = e.slice(1).map((u, y) => rn(u, e[y])), s = r.reduce((u, y) => u + y, 0);
  if (o < 2 || r.some((u) => !(u > 1e-9)))
    return;
  const i = [0];
  for (const u of r)
    i.push(i[i.length - 1] + u / s);
  i[o - 1] = 1;
  const l = (u, y) => [...Array(u + 1).fill(0), ...y, ...Array(u + 1).fill(1)];
  if (t || n) {
    const u = Math.min(3, Math.max(1, o - 1)), y = (x, V, N) => {
      const P = x ?? [N[0] - V[0], N[1] - V[1]], q = Math.hypot(P[0], P[1]);
      return q > 1e-12 ? P.map((Y) => Y / q * rn(V, N)) : void 0;
    }, $ = y(t, e[0], e[1]), E = y(n, e[o - 2], e[o - 1]);
    if (!$ || !E)
      return;
    const C = Array.from({ length: o - u + 1 }, (x, V) => i.slice(V, V + u).reduce((N, P) => N + P, 0) / u);
    return Hr(e, i, l(u, C), u, [$, E]);
  }
  if (o === 2)
    return { degree: 1, knots: [0, 0, 1, 1], points: e };
  if (o === 3) {
    const u = i[1], y = (C) => {
      const x = [0, 1].map((N) => e[0][N] * (2 * C - u - 1) / u + e[1][N] * (2 * C - 1) / (u * (u - 1)) + e[2][N] * (2 * C - u) / (1 - u)), V = Math.hypot(x[0], x[1]);
      return V > 1e-12 ? x.map((N) => N / V * s) : void 0;
    }, $ = y(0), E = y(1);
    return $ && E && Hr(e, i, l(3, [u]), 3, [$, E]);
  }
  const h = Array.from({ length: o - 4 }, (u, y) => {
    const $ = (o - 1) * (y + 1) / (o - 3), E = Math.floor($);
    return i[E] + ($ - E) * ((i[E + 1] ?? 1) - i[E]);
  });
  return Hr(e, i, l(3, h), 3);
}
function bu(e, t = 3, n, o) {
  const r = e.length;
  if (!Number.isInteger(t) || t < 1 || t > 25 || r < t + 1 || n && (n.length !== r || n.some((i) => !(i > 0))))
    return;
  const s = o ?? [...Array(t + 1).fill(0), ...Array.from({ length: r - t - 1 }, (i, l) => (l + 1) / (r - t)), ...Array(t + 1).fill(1)];
  if (!(s.length !== r + t + 1 || s.some((i, l) => !Number.isFinite(i) || l > 0 && i < s[l - 1]) || !(s[r] > s[t])))
    return { degree: t, knots: s, points: e, ...n ? { weights: n } : {} };
}
const yu = (e, t, n, o) => ({ degree: 3, knots: [0, 0, 0, 0, 1, 1, 1, 1], points: [e, t, n, o] });
function lr({ degree: e, knots: t, points: n, weights: o }, r) {
  const { first: s, values: i } = ca(t, e, n.length, r), l = n[0].map(() => 0);
  let h = 0;
  return i.forEach((u, y) => {
    const $ = u * (o?.[s + y] ?? 1);
    h += $, n[s + y].forEach((E, C) => {
      l[C] += $ * E;
    });
  }), l.map((u) => u / h);
}
function wu(e, t = 64) {
  const { degree: n, knots: o, points: r } = e, s = o[n], i = o[r.length], l = lr(e, i), h = lr(e, s), u = r.reduce((V, N) => Math.max(V, Math.abs((N[0] - h[0]) * (l[1] - h[1]) - (N[1] - h[1]) * (l[0] - h[0])) / (rn(h, l) || 1)), 0), y = r.reduce((V, N) => Math.max(V, rn(N, h)), 0);
  if (n === 1 && r.length === 2 || rn(h, l) > 1e-9 * y && u < 1e-9 * y)
    return [l];
  const $ = [...new Set(o.slice(n, r.length + 1))], E = Math.max(3, Math.ceil(t / ($.length - 1))), C = [];
  for (let V = 1; V < $.length; V++)
    for (let N = 1; N <= E; N++)
      C.push(N === E ? lr(e, $[V]) : lr(e, $[V - 1] + ($[V] - $[V - 1]) * N / E));
  const x = [h, ...C];
  return C.map((V, N) => {
    if (N === C.length - 1)
      return V;
    const P = x[N], q = C[N + 1], Y = rn(P, V), j = rn(V, q), O = rn(P, q);
    if (!(Y > 0 && j > 0 && O > 0))
      return V;
    const Q = -(q[1] - P[1]) / O, ie = (q[0] - P[0]) / O, le = (V[0] - P[0]) * Q + (V[1] - P[1]) * ie, z = le * (Y * Y - Y * j + j * j) / (6 * Y * j);
    return [V[0] + z * Q, V[1] + z * ie];
  });
}
const Wn = 1e-7, Ws = 0.1, dt = (e, t) => [e[0] - t[0], e[1] - t[1], e[2] - t[2]], $t = (e, t) => [e[0] + t[0], e[1] + t[1], e[2] + t[2]], mt = (e, t) => [e[0] * t, e[1] * t, e[2] * t], ct = (e, t) => e[0] * t[0] + e[1] * t[1] + e[2] * t[2], la = (e, t) => [e[1] * t[2] - e[2] * t[1], e[2] * t[0] - e[0] * t[2], e[0] * t[1] - e[1] * t[0]], Er = (e) => Math.sqrt(ct(e, e)), Pt = (e, t) => Er(dt(e, t)), _o = (e) => mt(e, 1 / Er(e));
function xu(e, t, n, o) {
  const r = dt(e, t), s = Math.cos(o), i = Math.sin(o);
  return $t(t, $t($t(mt(r, s), mt(la(n, r), i)), mt(n, ct(n, r) * (1 - s))));
}
function Ar(e) {
  let t = 0, n = [0, 0, 0], o = [0, 0, 0];
  for (let r = 0; r < e.length; r++) {
    const s = e[r], i = e[(r + 1) % e.length], l = Pt(s, i);
    t += l, n = $t(n, mt($t(s, i), l / 2)), o = $t(o, [(s[1] - i[1]) * (s[2] + i[2]), (s[2] - i[2]) * (s[0] + i[0]), (s[0] - i[0]) * (s[1] + i[1])]);
  }
  return { pos: mt(n, 1 / t), axis: _o(o) };
}
function Zs(e, t, n) {
  let o = $t(e, dt(n.pos, t.pos)), r = t.axis, s = n.axis;
  const i = Math.acos(Math.max(-1, Math.min(1, ct(r, s))));
  if (i <= 1e-4 || i >= Math.PI - 1e-4)
    return o;
  const l = dt(n.pos, t.pos);
  ct(l, r) < -1e-7 && (r = mt(r, -1)), ct(l, s) < 1e-7 && (s = mt(s, -1));
  const h = la(r, s), u = $t(mt(s, ct(l, r)), mt(r, -ct(l, s))), y = ct(u, r), $ = ct(u, s), E = y * $ > 0 && Math.abs(y) > 1e-4 && Math.abs($) > 1e-4 ? -1 : 1, C = Math.acos(Math.max(-1, Math.min(1, ct(r, s) / (Er(r) * Er(s)))));
  return o = xu(o, n.pos, _o(h), C * E), o;
}
function ku(e, t, n, o) {
  const r = dt(t, e), s = dt(o, n), i = dt(e, n), l = ct(r, r), h = ct(r, s), u = ct(s, s), y = ct(r, i), $ = ct(s, i), E = l * u - h * h;
  if (!(E <= 1e-24 * l * u))
    return { s: (h * $ - u * y) / E, t: (l * $ - h * y) / E };
}
function Ks(e, t, n) {
  const o = dt(n, t);
  return ct(dt(e, t), o) / ct(o, o);
}
function $u(e, t, n) {
  const o = [1 / 0, 1 / 0, 1 / 0], r = [-1 / 0, -1 / 0, -1 / 0];
  for (const { p: $ } of e)
    for (let E = 0; E < 3; E++)
      o[E] = Math.min(o[E], $[E]), r[E] = Math.max(r[E], $[E]);
  const s = Math.hypot(r[0] - o[0], r[1] - o[1], r[2] - o[2]), i = $t(t, mt(_o(dt(n, t)), s)), l = [], h = ($) => $ > 0 && $ < 1;
  for (const $ of e)
    for (const E of [t, i])
      l.push({ vertex: $, p: $.p, d: Pt(E, $.p) });
  for (let $ = 0; $ < e.length; $++) {
    const E = e[$].p, C = e[($ + 1) % e.length].p;
    for (const x of [t, i]) {
      const V = Ks(x, E, C);
      if (h(V)) {
        const N = $t(E, mt(dt(C, E), V));
        l.push({ edge: $, t: V, p: N, d: Pt(x, N) });
      }
    }
  }
  for (const $ of e) {
    const E = Ks($.p, t, i);
    h(E) && l.push({ vertex: $, p: $.p, d: Pt($.p, $t(t, mt(dt(i, t), E))) });
  }
  for (let $ = 0; $ < e.length; $++) {
    const E = e[$].p, C = e[($ + 1) % e.length].p, x = ku(t, i, E, C);
    if (!x || !h(x.s) || !h(x.t))
      continue;
    const V = $t(E, mt(dt(C, E), x.t));
    l.push({ edge: $, t: x.t, p: V, d: Pt(V, $t(t, mt(dt(i, t), x.s))) });
  }
  if (!l.length)
    return;
  const u = Math.min(...l.map(($) => $.d));
  let y;
  for (const $ of l)
    $.d <= u + Wn && (!y || Pt(n, $.p) < Pt(n, y.p)) && (y = $);
  return y;
}
function Xs(e, t, n, o, r) {
  const s = $u(e, t, n);
  if (!s)
    return;
  if (s.vertex)
    return s.vertex;
  const i = s.edge, l = e[i], h = e[(i + 1) % e.length], u = s.t;
  let y;
  if (u < Ws ? y = l : 1 - u < Ws && (y = h), y && !o(y))
    return y;
  const $ = Pt(l.p, h.p);
  if (u * $ < Wn || (1 - u) * $ < Wn)
    return y;
  const E = { id: r(), p: s.p };
  return e.splice(i + 1, 0, E), E;
}
function Gs(e, t = "authored") {
  const n = e.length;
  if (n < 2)
    return e.map((N) => [...N]);
  if (e.every((N) => N.length === e[0].length))
    return t === "closest" ? ua(e) : e.map((N) => [...N]);
  let o = 0;
  const r = () => o++, s = e.map((N) => N.map((P) => ({ id: r(), p: P }))), i = e.map(Ar), l = e.reduce((N, P) => N + P.length, 0), h = /* @__PURE__ */ new Map(), u = /* @__PURE__ */ new Set();
  for (let N = n - 1; N > 0; N--) {
    const P = [...s[N]];
    if (P.length > l)
      return;
    for (const q of P) {
      const Y = Zs(q.p, i[N], i[N - 1]);
      if (Pt(Y, i[N - 1].pos) <= Wn)
        continue;
      const j = Xs(s[N - 1], i[N - 1].pos, Y, (O) => u.has(O.id), r);
      if (!j)
        return;
      h.set(q.id, j.id), u.add(j.id);
    }
  }
  const y = /* @__PURE__ */ new Map();
  for (const [N, P] of h)
    y.has(P) || y.set(P, N);
  const $ = /* @__PURE__ */ new Map(), E = /* @__PURE__ */ new Map();
  for (const N of s[0]) {
    const P = [N.id];
    E.set(N.id, N.id);
    let q = N.id;
    for (; P.length < n && y.has(q) && (q = y.get(q), q !== N.id); )
      P.push(q), E.set(q, N.id);
    $.set(N.id, P);
  }
  const C = s[0].length;
  for (let N = 0; N < n - 1; N++) {
    const P = [...s[N]];
    if (P.length > l || P.length > C)
      return;
    for (const q of P) {
      const Y = E.get(q.id);
      if (Y === void 0)
        return;
      const j = $.get(Y), O = new Set(s[N + 1].map((le) => le.id));
      if (j.some((le) => O.has(le)))
        continue;
      const Q = Zs(q.p, i[N], i[N + 1]);
      if (Pt(Q, i[N + 1].pos) <= Wn)
        continue;
      const ie = Xs(s[N + 1], i[N + 1].pos, Q, (le) => E.has(le.id), r);
      if (!ie)
        return;
      j.push(ie.id), E.set(ie.id, Y);
    }
  }
  const x = s[0], V = [x.map((N) => N.p)];
  for (let N = 1; N < n; N++) {
    const P = s[N];
    if (P.length !== x.length)
      return;
    const q = $.get(x[0].id)?.[N], Y = $.get(x[1].id)?.[N], j = P.findIndex((le) => le.id === q), O = P.findIndex((le) => le.id === Y);
    if (j < 0 || O < 0)
      return;
    const Q = P.length, ie = (j + 1) % Q === O ? 1 : (O + 1) % Q === j ? -1 : 0;
    if (!ie)
      return;
    V.push(Array.from({ length: Q }, (le, z) => P[((j + ie * z) % Q + Q) % Q].p));
  }
  return V;
}
function ua(e) {
  const t = Ar(e[0]), n = [[...e[0]]];
  let o = t.pos;
  for (let r = 1; r < e.length; r++) {
    const s = e[r], i = s.length, l = n[r - 1];
    let h = Ar(s).pos;
    const u = dt(h, o);
    h = dt(h, mt(t.axis, ct(u, t.axis)));
    const y = dt(o, h);
    let $ = 1 / 0, E = 0, C = !0;
    const x = (V) => {
      let N = 0;
      for (let P = 0; P < i; P++)
        N += Pt(l[P], $t(s[V(P)], y));
      return N;
    };
    for (let V = 0; V < i; V++) {
      const N = x((q) => (V + q) % i);
      N < $ && ($ = N, E = V, C = !0);
      const P = x((q) => ((V - q) % i + i) % i);
      P < $ && ($ = P, E = V, C = !1);
    }
    n.push(Array.from({ length: i }, (V, N) => s[C ? (E + N) % i : ((E - N) % i + i) % i])), o = h;
  }
  return n;
}
const Hs = (e) => Ar(e).pos;
class Qr {
  constructor(t) {
    Te(this, "regex");
    this.regex = t;
  }
}
class eo {
  constructor() {
    Te(this, "map", /* @__PURE__ */ new Map());
  }
}
class Vt {
  constructor(t, n, o, r) {
    Te(this, "source");
    Te(this, "color");
    Te(this, "op");
    Te(this, "frame");
    this.source = t, this.color = n, this.op = o, this.frame = r;
  }
}
class Ge {
  constructor(t, n, o, r = [], s) {
    Te(this, "contours");
    Te(this, "circle");
    Te(this, "expression");
    Te(this, "labels");
    Te(this, "ring");
    this.contours = t, this.circle = n, this.expression = o, this.labels = r, this.ring = s;
  }
}
class Qs {
  constructor(t, n) {
    Te(this, "shape");
    Te(this, "edges");
    this.shape = t, this.edges = n;
  }
}
class to {
  constructor() {
    Te(this, "contours", []);
    /** Per contour, the points at which a drawn line or curve starts. */
    Te(this, "starts", []);
    /** Direction at the pen, for tangentArc. */
    Te(this, "tangent");
    /** Named segments. */
    Te(this, "labels", []);
  }
}
class Bn {
  constructor(t) {
    Te(this, "name");
    Te(this, "parts", []);
    this.name = t;
  }
}
class Un {
  constructor(t, n) {
    Te(this, "node");
    Te(this, "scope");
    this.node = t, this.scope = n;
  }
}
class tt {
  constructor(t, n) {
    Te(this, "path");
    Te(this, "receiver");
    this.path = t, this.receiver = n;
  }
}
class ln {
  constructor(t, n) {
    Te(this, "lower");
    Te(this, "upper");
    this.lower = t, this.upper = n;
  }
}
class no {
  constructor(t) {
    Te(this, "value");
    this.value = t;
  }
}
class en {
  constructor(t) {
    Te(this, "parent");
    Te(this, "values", /* @__PURE__ */ new Map());
    Te(this, "constants", /* @__PURE__ */ new Set());
    this.parent = t;
  }
  find(t) {
    return this.values.has(t) ? this : this.parent?.find(t);
  }
}
const Ke = Object.freeze({ sourceBytes: 65536, expandedBytes: 2 * 1024 * 1024, steps: 4e5, loopIterations: 1024, arrayItems: 4096, callDepth: 64, astNodes: 4e4, arcSegments: 16, defaultSegments: 48 }), be = (e) => {
  const t = Math.abs(e) < 1e-12 ? 0 : Number(e.toFixed(6));
  return String(Object.is(t, -0) ? 0 : t);
}, Xe = (e) => `[${e.map(be).join(", ")}]`, zn = (e) => String(Object.is(e, -0) ? 0 : e);
function ro(e) {
  const t = `return ${e};`;
  try {
    return Kt({ version: pr, language: "brickwright-cad-script", parameters: {}, source: t }), t;
  } catch (n) {
    if (!(n instanceof En) || n.code !== "resource-limit")
      throw n;
    return Kl(e);
  }
}
function vu(e, t = {}, n = {}) {
  if (typeof e != "string")
    throw new En(d("Expected source text"), 0, "");
  let o = 0, r = 0, s = 0, i;
  const l = /* @__PURE__ */ new Set(), h = [], u = [], y = [], $ = [], E = { hole: 0, holes: 0, cutout: 0 }, C = (a, c, v = "invalid-source") => {
    throw new En(a, c?.start ?? s, e, v);
  }, x = (a, c) => C(d`Unsupported kernelCAD feature “${a}”`, c, "unsupported-feature"), V = (a) => {
    s = a.start, ++o > Ke.steps && C(d("kernelCAD evaluation budget exceeded"), a, "resource-limit");
  };
  new TextEncoder().encode(e).length > Ke.sourceBytes && C(d("kernelCAD source exceeds 64 KiB"));
  const N = e.replace(/^export default /m, "return         ");
  let P;
  try {
    P = Ni(N, { ecmaVersion: 2022, sourceType: "script", allowReturnOutsideFunction: !0, allowAwaitOutsideFunction: !0 });
  } catch (a) {
    return a instanceof RangeError && C(d("kernelCAD syntax nesting limit exceeded"), void 0, "resource-limit"), C(d("Invalid JavaScript syntax; strip TypeScript annotations first"), { start: a.pos ?? 0 });
  }
  {
    const a = [P];
    let c = 0;
    for (; a.length; ) {
      const v = a.pop();
      ++c > Ke.astNodes && C(d("kernelCAD syntax tree limit exceeded"), v, "resource-limit");
      for (const w of Object.values(v))
        for (const p of Array.isArray(w) ? w : [w])
          p && typeof p == "object" && typeof p.type == "string" && a.push(p);
    }
  }
  const q = (a) => (["__proto__", "prototype", "constructor"].includes(a) && x(a), a), Y = () => /* @__PURE__ */ Object.create(null), j = (a) => typeof a == "object" && a !== null && Object.getPrototypeOf(a) === null, O = (a) => (a instanceof ln && x("shape.boundingBox side of a cut, intersected or partially revolved solid whose extreme is not certain"), typeof a == "string" && a.trim() !== "" && Number.isFinite(Number(a)) ? Number(a) : ((typeof a != "number" || !Number.isFinite(a) || Math.abs(a) > 1e9) && C(d("Expected a finite kernelCAD number")), a)), Q = (a) => typeof a == "number" && (a === 1 / 0 || a === -1 / 0) ? a : O(a), ie = (a) => typeof a == "number" && Number.isFinite(a) && Math.abs(a) <= Number.MAX_SAFE_INTEGER ? a : O(a), le = (a) => Array.isArray(a) ? a.map(le) : a !== null && typeof a == "object" ? Object.assign(Y(), Object.fromEntries(Object.entries(a).filter(([c, v]) => q(c) && v !== void 0).map(([c, v]) => [c, le(v)]))) : a, z = (a) => ((!Array.isArray(a) || a.length > Ke.arrayItems) && C(d("Expected a bounded kernelCAD array")), a), W = (a, c = 3) => {
    const v = z(a);
    return v.length !== c && C(d`Expected a kernelCAD vector with ${c} components`), v.map(O);
  }, re = (a) => (a.length > Ke.arrayItems && C(d("kernelCAD array limit exceeded"), void 0, "resource-limit"), a), ee = (a, c, v, w) => (a.length > Ke.expandedBytes && C(d("kernelCAD expanded source limit exceeded"), void 0, "resource-limit"), new Vt(a, c, v, w)), ae = (a) => (a instanceof Vt || C(d("Expected kernelCAD solid geometry")), a), ce = (a, c, v) => {
    if (a === void 0)
      return Y();
    if (!j(a))
      return x(`${v} options`);
    for (const w of Object.keys(a))
      c.includes(w) || x(`${v} option ${w}`);
    return a;
  }, g = (a) => {
    if (a === void 0)
      return Ke.defaultSegments;
    const c = Math.round(O(a));
    return (c < 3 || c > 512) && C(d("kernelCAD segment count must be from 3 to 512")), c;
  };
  let m;
  const b = /* @__PURE__ */ Object.create(null), f = new en();
  for (const a of ["Math", "Object", "Number", "String", "Array", "meta", "param", "params", "presets", "assembly", "sheetMetal", "box", "cylinder", "sphere", "torus", "path", "helix", "extrudePolygon", "extrudeRect", "extrudeCircle", "extrudeRoundedRect", "filletPolygon", "prismSide", "prismSideY", "prismFront", "prismPlan", "union", "rib", "sketch", "spurGear", "Promise", "dfmSpec", "setCameraTarget", "setCameraDistance", "setRenderEnvironment", "animationView", "selectEdges", "JSON", "spring"])
    f.values.set(a, new tt(a));
  f.values.set("undefined", void 0), f.values.set("q", new tt("q")), f.values.set("kc", new tt("kc")), f.values.set("Infinity", 1 / 0);
  function k(a, c) {
    q(c);
    const v = a.find(c);
    return v || C(d`Unknown kernelCAD name “${c}”`), v.values.get(c);
  }
  function T(a, c, v) {
    if (q(c), a instanceof tt) {
      if (a.path === "Math" && c in { PI: 1, E: 1, SQRT2: 1, SQRT1_2: 1 })
        return Math[c];
      if (a.path === "kc" && c === "q")
        return new tt("q");
      if (a.receiver === void 0)
        return new tt(`${a.path}.${c}`);
    }
    if ((typeof a == "number" || typeof a == "string" || typeof a == "boolean") && c === "value")
      return a;
    if (typeof a == "string") {
      if (c === "length")
        return a.length;
      if (/^\d+$/.test(c))
        return a[Number(c)];
      if (["startsWith", "endsWith", "includes", "toUpperCase", "toLowerCase", "slice", "padStart", "split", "replace", "replaceAll", "trim"].includes(c))
        return new tt(`string.${c}`, a);
    }
    if (typeof a == "number" && ["toFixed", "add", "subtract", "multiply", "divide", "negate", "min", "max", "abs", "clamp"].includes(c))
      return new tt(`number.${c}`, a);
    if (a instanceof Qr && c === "test")
      return new tt("pattern.test", a);
    if (a instanceof eo) {
      if (c === "size")
        return a.map.size;
      if (["get", "set", "has", "keys", "values", "entries", "forEach"].includes(c))
        return new tt(`map.${c}`, a);
    }
    if (Array.isArray(a)) {
      if (c === "length")
        return a.length;
      if (["push", "concat", "map", "forEach", "slice", "filter", "reduce", "some", "every", "find", "findIndex", "includes", "indexOf", "splice", "join", "flatMap", "flat", "reverse", "fill", "at", "entries", "unshift", "sort"].includes(c))
        return new tt(`array.${c}`, a);
      if (/^\d+$/.test(c))
        return a[Number(c)];
    }
    if (a instanceof pt)
      return c === "_kind" ? "kc.query" : c === "target" ? a.target : c === "lenient" ? a.lenient || void 0 : c === "ast" ? le(a.ast) : ["and", "or", "minus", "asLenient", "nth", "toString", "toJSON"].includes(c) ? new tt(`Query.${c}`, a) : x(`query ${c}`, v);
    if (a instanceof Vt && c === "id") {
      let p = $.indexOf(a.source);
      return p < 0 && (p = $.push(a.source) - 1), `shape-${p + 1}`;
    }
    const w = a instanceof Vt ? "Shape" : a instanceof Ge ? "Sketch" : a instanceof to ? "PathBuilder" : a instanceof Bn ? "Assembly" : void 0;
    return w ? new tt(`${w}.${c}`, a) : j(a) ? a[c] : a == null ? C(d`Cannot read “${c}” of nothing`, v) : x(`property ${c}`, v);
  }
  function _(a, c) {
    const v = a.computed ? K(a.property, c) : a.property.name;
    return typeof v != "string" && typeof v != "number" && x("computed property", a), q(String(v));
  }
  function G(a, c, v, w = !1) {
    if (a.type === "Identifier") {
      q(a.name), v.values.set(a.name, c), w && v.constants.add(a.name);
      return;
    }
    if (a.type === "AssignmentPattern") {
      G(a.left, c === void 0 ? K(a.right, v) : c, v, w);
      return;
    }
    if (a.type === "ObjectPattern") {
      for (const p of a.properties)
        (p.type !== "Property" || p.computed) && x("destructuring", p), G(p.value, T(c, String(p.key.name ?? p.key.value)), v, w);
      return;
    }
    if (a.type === "ArrayPattern") {
      const p = z(c);
      a.elements.forEach((A, S) => {
        A && (A.type === "RestElement" ? G(A.argument, p.slice(S), v, w) : G(A, p[S], v, w));
      });
      return;
    }
    x(a.type, a);
  }
  function Z(a, c, v) {
    if (a.type === "Identifier") {
      const w = v.find(q(a.name));
      w || C(d`Unknown kernelCAD name “${a.name}”`, a), w.constants.has(a.name) && x("const reassignment", a), w.values.set(a.name, c);
      return;
    }
    if (a.type === "MemberExpression") {
      const w = K(a.object, v), p = _(a, v);
      if (j(w)) {
        w[p] = c;
        return;
      }
      if (Array.isArray(w) && /^\d+$/.test(p) && Number(p) < Ke.arrayItems) {
        w[Number(p)] = c;
        return;
      }
    }
    x("assignment target", a);
  }
  function he(a, c, v) {
    if (a === "===")
      return c === v;
    if (a === "!==")
      return c !== v;
    if (a === "==")
      return c == v;
    if (a === "!=")
      return c != v;
    if (a === "+" && (typeof c == "string" || typeof v == "string"))
      return String(c) + String(v);
    const w = ["<", "<=", ">", ">="].includes(a), p = w ? Q(c) : ie(c), A = w ? Q(v) : ie(v);
    switch (a) {
      case "+":
        return p + A;
      case "-":
        return p - A;
      case "*":
        return p * A;
      case "/":
        return p / A;
      case "%":
        return p % A;
      case "**":
        return p ** A;
      case "<":
        return p < A;
      case "<=":
        return p <= A;
      case ">":
        return p > A;
      case ">=":
        return p >= A;
    }
    return x(a);
  }
  function K(a, c) {
    switch (V(a), a.type) {
      case "Literal":
        if (a.value === null || ["boolean", "string", "number"].includes(typeof a.value))
          return a.value;
        if (a.regex) {
          const { pattern: v, flags: w } = a.regex;
          return (v.length > 1024 || !/^[gimsu]*$/.test(w)) && x("regular expression", a), new Qr(new RegExp(v, w.replace("g", "")));
        }
        return x("literal", a);
      case "TemplateLiteral":
        return a.quasis.map((v, w) => v.value.cooked + (w < a.expressions.length ? String(K(a.expressions[w], c)) : "")).join("");
      case "Identifier":
        return k(c, a.name);
      case "ArrayExpression": {
        const v = [];
        for (const w of a.elements)
          w || x("array holes", a), w.type === "SpreadElement" ? v.push(...z(K(w.argument, c))) : v.push(K(w, c)), re(v);
        return v;
      }
      case "ObjectExpression": {
        const v = Y();
        for (const w of a.properties) {
          if (w.type === "SpreadElement") {
            const A = K(w.argument, c);
            if (!j(A))
              return x("object spread", w);
            for (const [S, M] of Object.entries(A))
              v[q(S)] = M;
            continue;
          }
          (w.type !== "Property" || w.kind !== "init" || w.method) && x("object property", w);
          const p = w.computed ? String(K(w.key, c)) : String(w.key.name ?? w.key.value);
          v[q(p)] = K(w.value, c);
        }
        return v;
      }
      case "MemberExpression": {
        const v = K(a.object, c);
        return a.optional && v == null ? void 0 : T(v, _(a, c), a);
      }
      case "ChainExpression":
        return K(a.expression, c);
      case "ArrowFunctionExpression":
      case "FunctionExpression":
        return a.generator && x("generator", a), new Un(a, c);
      case "CallExpression": {
        const v = K(a.callee, c);
        if (a.optional && v == null)
          return;
        const w = [];
        for (const p of a.arguments)
          p.type === "SpreadElement" ? w.push(...z(K(p.argument, c))) : w.push(K(p, c)), re(w);
        return s = a.start, nt(v, w);
      }
      case "NewExpression": {
        if (a.callee.type === "Identifier" && a.callee.name === "Array") {
          const w = a.arguments.map((p) => K(p, c));
          return nt(new tt("Array"), w);
        }
        if (a.callee.type !== "Identifier" || a.callee.name !== "Map")
          return x("new", a);
        const v = new eo();
        if (a.arguments[0])
          for (const w of z(K(a.arguments[0], c))) {
            const [p, A] = z(w);
            typeof p != "string" && typeof p != "number" && x("Map key", a), v.map.set(p, A);
          }
        return v;
      }
      case "BinaryExpression":
        if (a.operator === "in") {
          const v = K(a.left, c), w = K(a.right, c);
          return (typeof v == "string" || typeof v == "number") && j(w) ? Object.hasOwn(w, q(String(v))) : typeof v == "number" && Array.isArray(w) ? Number.isInteger(v) && v >= 0 && v < w.length : x("in", a);
        }
        return a.operator === "instanceof" ? x(a.operator, a) : he(a.operator, K(a.left, c), K(a.right, c));
      case "LogicalExpression": {
        const v = K(a.left, c);
        return a.operator === "&&" ? v && K(a.right, c) : a.operator === "||" ? v || K(a.right, c) : v ?? K(a.right, c);
      }
      case "ConditionalExpression":
        return K(K(a.test, c) ? a.consequent : a.alternate, c);
      case "UnaryExpression": {
        const v = K(a.argument, c);
        return a.operator === "!" ? !v : a.operator === "void" ? void 0 : a.operator === "-" ? -O(v) : a.operator === "+" ? O(v) : a.operator === "typeof" ? v instanceof Un || v instanceof tt ? "function" : v === null ? "object" : typeof v : x(a.operator, a);
      }
      case "AssignmentExpression": {
        if (["&&=", "||=", "??="].includes(a.operator))
          return x(a.operator, a);
        const v = a.operator === "=" ? K(a.right, c) : he(a.operator.slice(0, -1), K(a.left, c), K(a.right, c));
        return Z(a.left, v, c), v;
      }
      case "UpdateExpression": {
        const v = O(K(a.argument, c)), w = v + (a.operator === "++" ? 1 : -1);
        return Z(a.argument, w, c), a.prefix ? w : v;
      }
      case "AwaitExpression":
        return K(a.argument, c);
      // every value is already evaluated; await is the identity
      case "SequenceExpression": {
        let v;
        for (const w of a.expressions)
          v = K(w, c);
        return v;
      }
      default:
        return x(a.type, a);
    }
  }
  function ve(a, c) {
    for (const v of a)
      v.type === "FunctionDeclaration" && (v.generator && x("generator", v), c.values.set(q(v.id.name), new Un(v, c)));
    for (const v of a) {
      const w = H(v, c);
      if (w)
        return w;
    }
  }
  function pe(a, c) {
    const v = H(a, c);
    if (v !== "continue")
      return v;
  }
  function H(a, c) {
    switch (V(a), a.type) {
      case "VariableDeclaration":
        for (const v of a.declarations)
          G(v.id, v.init ? K(v.init, c) : void 0, c, a.kind === "const");
        return;
      case "FunctionDeclaration":
        return;
      case "ExpressionStatement":
        i = K(a.expression, c);
        return;
      case "ReturnStatement":
        return new no(a.argument ? K(a.argument, c) : void 0);
      case "BlockStatement":
        return ve(a.body, new en(c));
      case "EmptyStatement":
        return;
      case "BreakStatement":
        return a.label && x("labelled break", a), "break";
      case "ContinueStatement":
        return a.label && x("labelled continue", a), "continue";
      case "IfStatement":
        return K(a.test, c) ? H(a.consequent, c) : a.alternate ? H(a.alternate, c) : void 0;
      case "ForStatement": {
        const v = new en(c);
        a.init && (a.init.type === "VariableDeclaration" ? H(a.init, v) : K(a.init, v));
        const w = a.init?.type === "VariableDeclaration" && a.init.kind === "let", p = (M) => {
          if (!w)
            return M;
          const L = new en(c);
          for (const [D, U] of M.values)
            L.values.set(D, U);
          return L;
        };
        let A = p(v), S = 0;
        for (; !a.test || K(a.test, A); ) {
          ++S > Ke.loopIterations && C(d("kernelCAD loop limit exceeded"), a, "resource-limit");
          const M = pe(a.body, A);
          if (M === "break")
            break;
          if (M)
            return M;
          A = p(A), a.update && K(a.update, A);
        }
        return;
      }
      case "ForOfStatement": {
        const v = K(a.right, c), w = typeof v == "string" ? [...v] : z(v);
        w.length > Ke.loopIterations && C(d("kernelCAD loop limit exceeded"), a, "resource-limit");
        for (const p of w) {
          const A = new en(c);
          a.left.type !== "VariableDeclaration" && x("for-of target", a), G(a.left.declarations[0].id, p, A, a.left.kind === "const");
          const S = pe(a.body, A);
          if (S === "break")
            break;
          if (S)
            return S;
        }
        return;
      }
      case "WhileStatement": {
        let v = 0;
        for (; K(a.test, c); ) {
          ++v > Ke.loopIterations && C(d("kernelCAD loop limit exceeded"), a, "resource-limit");
          const w = pe(a.body, new en(c));
          if (w === "break")
            break;
          if (w)
            return w;
        }
        return;
      }
      case "ThrowStatement":
        return C(d("kernelCAD source threw an error"), a);
      case "SwitchStatement": {
        const v = K(a.discriminant, c), w = new en(c);
        let p = !1;
        for (const A of a.cases) {
          if (p || (p = A.test === null ? !1 : K(A.test, w) === v), !p)
            continue;
          const S = ve(A.consequent, w);
          if (S === "break")
            return;
          if (S)
            return S;
        }
        if (!p) {
          const A = a.cases.findIndex((S) => S.test === null);
          if (A >= 0)
            for (const S of a.cases.slice(A)) {
              const M = ve(S.consequent, w);
              if (M === "break")
                return;
              if (M)
                return M;
            }
        }
        return;
      }
      default:
        return x(a.type, a);
    }
  }
  const te = (a) => O(a);
  function ye(a, c, v, w) {
    Math.hypot(...c) < 1e-12 && C(d("Transform axis must be nonzero"));
    let p = `axisRotate(${Xe(c)}, ${be(v)}, ${a.source})`;
    if (w !== void 0) {
      const A = W(w);
      p = `move(${Xe(A)}, axisRotate(${Xe(c)}, ${be(v)}, move(${Xe(A.map((S) => -S))}, ${a.source})))`;
    }
    return ee(p, a.color);
  }
  function Je(a, c, v) {
    const [w, p] = a, [A, S] = v, [M, L] = c, D = 2 * (w * (S - L) + A * (L - p) + M * (p - S));
    if (Math.abs(D) < 1e-12)
      return [c];
    const U = ((w * w + p * p) * (S - L) + (A * A + S * S) * (L - p) + (M * M + L * L) * (p - S)) / D, J = ((w * w + p * p) * (M - A) + (A * A + S * S) * (w - M) + (M * M + L * L) * (A - w)) / D, X = Math.hypot(w - U, p - J), de = (Pe, Fe) => Math.atan2(Fe - J, Pe - U), ge = de(w, p), ne = (Pe) => {
      for (; Pe < 0; )
        Pe += 2 * Math.PI;
      for (; Pe >= 2 * Math.PI; )
        Pe -= 2 * Math.PI;
      return Pe;
    }, me = ne(de(A, S) - ge), Ie = ne(de(M, L) - ge), Se = me <= Ie ? Ie : Ie - 2 * Math.PI, Ae = Math.max(2, Math.ceil(Ke.arcSegments * Math.abs(Se) / Math.PI));
    return Array.from({ length: Ae }, (Pe, Fe) => Fe === Ae - 1 ? c : [U + X * Math.cos(ge + Se * (Fe + 1) / Ae), J + X * Math.sin(ge + Se * (Fe + 1) / Ae)]);
  }
  const ut = (a) => `polygonGenerated2d(pointConcat(${Array.from({ length: Math.ceil(a.length / 256) }, (c, v) => `pointConcat(${a.slice(v * 256, v * 256 + 256).map((w) => `point(${be(w[0])}, ${be(w[1])})`).join(", ")})`).join(", ")}))`;
  function R(a) {
    if (a.length > 1024)
      return [a];
    let c = 0;
    for (const M of a)
      c = Math.max(c, Math.abs(M[0]), Math.abs(M[1]));
    const v = 1e-9 * Math.max(1, c), w = a.slice();
    for (let M = 0, L = !0; L && M < 64; M++) {
      L = !1;
      for (let D = 0; D < w.length && !L; D++)
        for (let U = 0; U < w.length && !L; U++) {
          const J = w[U], X = w[(U + 1) % w.length];
          if (D === U || D === (U + 1) % w.length)
            continue;
          const de = X[0] - J[0], ge = X[1] - J[1], ne = de * de + ge * ge;
          if (ne < v * v)
            continue;
          const me = ((w[D][0] - J[0]) * de + (w[D][1] - J[1]) * ge) / ne;
          me <= 1e-9 || me >= 1 - 1e-9 || Math.hypot(J[0] + me * de - w[D][0], J[1] + me * ge - w[D][1]) < v && (w.splice(U + 1, 0, [...w[D]]), L = !0);
        }
    }
    const p = (M) => M.reduce((L, D, U) => {
      const J = M[(U + 1) % M.length];
      return L + D[0] * J[1] - J[0] * D[1];
    }, 0) / 2, A = (M, L) => {
      const D = M.filter((U, J) => Math.hypot(U[0] - M[(J + 1) % M.length][0], U[1] - M[(J + 1) % M.length][1]) >= v);
      if (D.length < 3 || Math.abs(p(D)) < v)
        return [];
      if (L < 64) {
        for (let U = 0; U < D.length; U++)
          for (let J = U + 2; J < D.length; J++)
            if (!(U === 0 && J === D.length - 1) && Math.hypot(D[U][0] - D[J][0], D[U][1] - D[J][1]) < v)
              return [...A(D.slice(U, J), L + 1), ...A([...D.slice(J), ...D.slice(0, U)], L + 1)];
      }
      return [D];
    }, S = A(w, 0);
    return S.length ? S : [a];
  }
  const I = (a) => {
    if (a.expression)
      return a.expression;
    if (!a.circle && a.contours.length === 1) {
      const c = R(a.contours[0]);
      if (c.length > 1 || c[0] !== a.contours[0] && c[0].length !== a.contours[0].length)
        return B(new Ge(c));
    }
    return B(a);
  }, B = (a) => a.circle ? `move2d(${be(a.circle.cx)}, ${be(a.circle.cy)}, circle2d(${be(a.circle.r)}))` : a.contours.length === 1 && a.contours[0].length > 256 ? ut(a.contours[0]) : a.contours.length === 1 ? `polygon2d(${JSON.stringify(a.contours[0].map((c) => c.map((v) => Number(be(v)))))})` : `polygon2d(${JSON.stringify(a.contours.flat().map((c) => c.map((v) => Number(be(v)))))}, ${JSON.stringify(a.contours.reduce((c, v) => {
    const w = c.flat().length;
    return c.push(v.map((p, A) => w + A)), c;
  }, []))})`;
  function we(a, c, v) {
    if (a.length < 3 || c === 0)
      return a;
    const w = [];
    for (let p = 0; p < a.length; p++) {
      const A = a[(p + a.length - 1) % a.length], S = a[p], M = a[(p + 1) % a.length], L = [A[0] - S[0], A[1] - S[1]], D = [M[0] - S[0], M[1] - S[1]], U = Math.hypot(...L), J = Math.hypot(...D);
      if (U < 1e-12 || J < 1e-12) {
        w.push(S);
        continue;
      }
      const X = [L[0] / U, L[1] / U], de = [D[0] / J, D[1] / J], ge = Math.max(-1, Math.min(1, X[0] * de[0] + X[1] * de[1])), ne = Math.acos(ge);
      if (ne < 1e-6 || Math.PI - ne < 1e-6) {
        w.push(S);
        continue;
      }
      let me = c / Math.tan(ne / 2);
      me = Math.min(me, U / 2, J / 2);
      const Ie = me * Math.tan(ne / 2), Se = [S[0] + X[0] * me, S[1] + X[1] * me], Ae = [S[0] + de[0] * me, S[1] + de[1] * me], Pe = [X[0] + de[0], X[1] + de[1]], Fe = Math.hypot(...Pe), Ue = Ie / Math.sin(ne / 2), Be = [S[0] + Pe[0] / Fe * Ue, S[1] + Pe[1] / Fe * Ue], ke = Math.atan2(Se[1] - Be[1], Se[0] - Be[0]);
      let xe = Math.atan2(Ae[1] - Be[1], Ae[0] - Be[0]) - ke;
      for (; xe > Math.PI; )
        xe -= 2 * Math.PI;
      for (; xe < -Math.PI; )
        xe += 2 * Math.PI;
      for (let Oe = 0; Oe <= v; Oe++)
        w.push([Be[0] + Ie * Math.cos(ke + xe * Oe / v), Be[1] + Ie * Math.sin(ke + xe * Oe / v)]);
    }
    return w.length > Ke.arrayItems && C(d("kernelCAD array limit exceeded"), void 0, "resource-limit"), w;
  }
  const F = /* @__PURE__ */ new WeakMap(), ue = /* @__PURE__ */ new WeakMap(), se = (a) => a.reduce((c, v, w) => {
    const p = a[(w + 1) % a.length];
    return c + v[0] * p[1] - p[0] * v[1];
  }, 0);
  function oe(a, c, v = 6) {
    const w = se(a) < 0 ? a.slice().reverse() : a, p = w.length;
    w.some((D) => c.radius + D[0] <= 0) && C(d("kernelCAD helix sweep profile crosses the helix axis"));
    const A = Math.max(2, Math.ceil(c.turns * 24)), S = Math.max(1, Math.min(Math.floor((512 - 2 * p) / (2 * p)), Math.floor((512 - p) / p) - 1)), M = (D) => {
      const U = 2 * Math.PI * c.turns * D / A, J = c.start + U, X = Math.cos(J), de = Math.sin(J), ge = c.pitch * U / (2 * Math.PI);
      return w.map(([ne, me]) => [(c.radius + ne) * X, (c.radius + ne) * de, me + ge]);
    }, L = [];
    for (let D = 0; D < A; D += S) {
      const U = Math.min(A, D + S), J = [], X = [];
      for (let ne = D; ne <= U; ne++)
        J.push(...M(ne));
      for (let ne = 0; ne < U - D; ne++)
        for (let me = 0; me < p; me++) {
          const Ie = (me + 1) % p, Se = ne * p + me, Ae = ne * p + Ie, Pe = (ne + 1) * p + Ie, Fe = (ne + 1) * p + me;
          X.push([Se, Ae, Pe], [Se, Pe, Fe]);
        }
      const de = (U - D) * p;
      X.push(Array.from({ length: p }, (ne, me) => p - 1 - me), Array.from({ length: p }, (ne, me) => de + me));
      let ge = 0;
      for (const ne of X)
        for (let me = 1; me + 1 < ne.length; me++) {
          const [Ie, Se, Ae] = [J[ne[0]], J[ne[me]], J[ne[me + 1]]];
          ge += Ie[0] * (Se[1] * Ae[2] - Se[2] * Ae[1]) - Ie[1] * (Se[0] * Ae[2] - Se[2] * Ae[0]) + Ie[2] * (Se[0] * Ae[1] - Se[1] * Ae[0]);
        }
      if (ge < 0)
        for (const ne of X)
          ne.reverse();
      L.push(`polyhedron(${JSON.stringify(J.map((ne) => ne.map((me) => v === 6 ? Number(be(me)) : Number(me.toFixed(v)) + 0)))}, ${JSON.stringify(X)})`);
    }
    return L.length === 1 ? L[0] : `union(${L.join(", ")})`;
  }
  function fe(a, c) {
    const v = 2 * Math.PI, w = (M) => (M % v + v) % v, p = a.map((M, L) => {
      const D = Hs(M), U = se(M) > 0, J = (ne) => w(Math.atan2(ne[1] - D[1], ne[0] - D[0])), X = U ? M : M.slice().reverse(), de = new Set(U ? c[L] : c[L].map((ne) => M.length - 1 - ne)), ge = X.map(J);
      return { points: X, corners: de, angles: ge, seen: X.every((ne, me) => {
        const Ie = w(ge[(me + 1) % X.length] - ge[me]);
        return Ie > 1e-9 && Ie < Math.PI;
      }) };
    });
    if (p.some((M) => !M.seen))
      return;
    const A = [];
    for (const M of p)
      for (const L of M.corners)
        A.some((D) => Math.abs(w(D - M.angles[L] + Math.PI) - Math.PI) < 1e-6) || A.push(M.angles[L]);
    if (A.sort((M, L) => M - L), A.length < 3 || A.length > 256)
      return;
    const S = p.map(({ points: M, corners: L, angles: D }) => {
      const U = [], J = [], X = [];
      A.forEach((ge, ne) => {
        const me = w(A[(ne + 1) % A.length] - ge) || v;
        J.push(U.length);
        const Ie = D.findIndex((Se) => Math.abs(w(Se - ge + Math.PI) - Math.PI) < 1e-6);
        if (Ie >= 0)
          U.push(M[Ie]), X.push(Ie);
        else {
          const Se = D.findIndex((Oe, De) => w(ge - Oe) < w(D[(De + 1) % D.length] - Oe)), Ae = M[Se], Pe = M[(Se + 1) % M.length], Fe = [-Math.sin(ge), Math.cos(ge)], Ue = Hs(M), Be = (Ae[0] - Ue[0]) * Fe[0] + (Ae[1] - Ue[1]) * Fe[1], ke = (Pe[0] - Ue[0]) * Fe[0] + (Pe[1] - Ue[1]) * Fe[1], xe = Be / (Be - ke);
          U.push(Ae.map((Oe, De) => Oe + (Pe[De] - Oe) * xe)), X.push(Se + xe);
        }
        D.map((Se, Ae) => ({ i: Ae, d: w(Se - ge) })).filter((Se) => Se.d > 1e-6 && Se.d < me - 1e-6 && !L.has(Se.i)).sort((Se, Ae) => Se.d - Ae.d).forEach((Se) => {
          U.push(M[Se.i]), X.push(Se.i);
        });
      });
      const de = M.length;
      return { ring: U, marks: J, at: X.map((ge) => ge % de) };
    });
    return { rings: S.map((M) => M.ring), starts: S.map((M) => M.marks), at: S.map((M) => M.at) };
  }
  function Ce(a, c, v, w) {
    const p = c.map((D, U) => D.map((J) => [a[U][J][0], a[U][J][1], a[U][J][2]])), A = !v && p[0].length > 2 ? ua(p) : p, S = p[0].length, M = a.map((D, U) => {
      const J = A[U].map((de) => p[U].indexOf(de)), X = (J[1] - J[0] + S) % S === 1;
      return J.map((de, ge) => {
        const ne = c[U][X ? de : J[(ge + 1) % S]], me = c[U][X ? (de + 1) % S : de], Ie = (me - ne + D.length) % D.length || D.length, Se = Array.from({ length: Ie + 1 }, (Ae, Pe) => {
          const Fe = (ne + Pe) % D.length;
          return { p: D[Fe], f: Pe / Ie, w: v?.[U][Fe] };
        });
        if (v && Ie > 1) {
          const Ae = w[U], Pe = Se[0].w, Fe = (Be) => ((Be - Pe) % Ae + Ae) % Ae || 0, Ue = Fe(Se[Ie].w) || Ae;
          for (const Be of Se.slice(1, -1))
            Be.f = Fe(Be.w) / Ue;
        }
        return X ? Se : Se.reverse().map((Ae) => ({ ...Ae, f: 1 - Ae.f }));
      });
    }), L = (D, U) => {
      let J = 0;
      for (; J < D.length - 2 && D[J + 1].f <= U + 1e-12; )
        J++;
      const X = (U - D[J].f) / (D[J + 1].f - D[J].f);
      return X < 1e-9 ? D[J].p : D[J].p.map((de, ge) => de + (D[J + 1].p[ge] - de) * X);
    };
    return M.map((D) => D.flatMap((U, J) => {
      const X = Math.max(...M.map((de) => de[J].length - 1));
      return Array.from({ length: X }, (de, ge) => L(U, ge / X));
    }));
  }
  function Ee(a, c, v) {
    const w = Gs(a, "closest");
    if (!w)
      return x("loft sections that the polar rule cannot match");
    const p = [], A = [], S = (J) => p.push([...J]) - 1, M = w.map((J) => J.map(S)), L = M[0].length;
    for (let J = 0; J + 1 < w.length; J++)
      for (let X = 0; X < L; X++) {
        const de = (X + 1) % L, ge = M[J][X], ne = M[J][de], me = M[J + 1][de], Ie = M[J + 1][X];
        if (Xc(p[ge], p[ne], p[me], p[Ie])) {
          const Se = S([0, 1, 2].map((Ae) => (p[ge][Ae] + p[ne][Ae] + p[me][Ae] + p[Ie][Ae]) / 4));
          A.push([ge, ne, Se], [ne, me, Se], [me, Ie, Se], [Ie, ge, Se]);
        } else
          A.push([ge, ne, me], [ge, me, Ie]);
      }
    const D = (J, X, de) => {
      const ge = S(X ?? [0, 1, 2].map((ne) => J.reduce((me, Ie) => me + p[Ie][ne], 0) / J.length));
      for (let ne = 0; ne < L; ne++) {
        const me = [J[ne], J[(ne + 1) % L], ge];
        A.push(de ? me.reverse() : me);
      }
    };
    if (D(M[0], c, !0), D(M.at(-1), v, !1), p.length > 512 || A.length > 512)
      return x("loft over the CAD Script polyhedron limits");
    let U = 0;
    for (const [J, X, de] of A) {
      const [ge, ne, me] = [p[J], p[X], p[de]];
      U += ge[0] * (ne[1] * me[2] - ne[2] * me[1]) - ge[1] * (ne[0] * me[2] - ne[2] * me[0]) + ge[2] * (ne[0] * me[1] - ne[1] * me[0]);
    }
    if (U < 0)
      for (const J of A)
        J.reverse();
    return `polyhedron(${JSON.stringify(p.map((J) => J.map((X) => Number(be(X)))))}, ${JSON.stringify(A)})`;
  }
  function Ne(a, c, v) {
    const w = () => x("sweep along a rail other than an exact helix");
    if (v.section !== void 0 || v.spine !== void 0 && v.spine !== "polyline" && v.spine !== "smooth" || v.transitionMode !== void 0 && v.transitionMode !== "right" && v.transitionMode !== "round" || !Array.isArray(c))
      return w();
    const p = ($e, je, Ye = 1) => $e.map((Ze, qe) => Ze + je[qe] * Ye), A = ($e, je) => $e.reduce((Ye, Ze, qe) => Ye + Ze * je[qe], 0), S = ($e) => Math.hypot(...$e), M = ($e) => $e.map((je) => je / S($e)), L = ($e, je) => [$e[1] * je[2] - $e[2] * je[1], $e[2] * je[0] - $e[0] * je[2], $e[0] * je[1] - $e[1] * je[0]], D = c.map(($e) => W($e)), U = O(v.bendRadius ?? 0);
    if (D.length < 2 || D.length > 256)
      return w();
    if (v.spine === "smooth" && D.length > 2)
      return x("sweep along a smooth rail");
    if (S(D[0]) > 1e-9)
      return x("sweep along a rail that does not start at the origin");
    const J = D.slice(1).map(($e, je) => p($e, D[je], -1));
    J.some(($e) => S($e) < 1e-9) && C(d("A kernelCAD rail needs distinct points"));
    const X = J.map(M), de = !a.circle && !a.expression && a.contours.length === 1 && F.has(a.contours[0]) ? a.contours[0] : void 0, ge = de ? Math.hypot(de[0][0], de[0][1]) : 0, me = !!de && ge > 0 && de.every(($e, je) => {
      const Ye = de[(je + 1) % de.length], Ze = Math.abs($e[0] * Ye[1] - $e[1] * Ye[0]) / ge ** 2;
      return Math.abs(Math.hypot($e[0], $e[1]) - ge) < 1e-9 * ge && Ze < Math.sin(Math.PI / 12) && $e[0] * Ye[0] + $e[1] * Ye[1] > 0;
    }) ? ge : a.circle && Math.hypot(a.circle.cx, a.circle.cy) < 1e-9 ? a.circle.r : void 0, Ie = Math.abs(X[0][2]) > 1 - 1e-12, Se = ($e) => Math.max(96, Math.min(256, Math.ceil(12 * Math.PI / $e))), Ae = 0.2, Pe = ($e, je, Ye) => {
      const Ze = A(je, Ye), qe = L(je, Ye), st = S(qe);
      if (st < 1e-12)
        return $e;
      const xt = qe.map((Dt) => Dt / st);
      return p(p($e.map((Dt) => Dt * Ze), L(xt, $e), st), xt, A(xt, $e) * (1 - Ze));
    };
    let Fe = [0, 0];
    if (me === void 0 && !a.ring && !Ie) {
      if (a.expression || a.contours.length !== 1)
        return x("sweep of a profile with holes to the side");
      const $e = a.contours[0], je = F.get($e)?.map((Ye) => $e[Ye]) ?? $e;
      Fe = a.circle ? [a.circle.cx, a.circle.cy] : [0, 1].map((Ye) => je.reduce((Ze, qe) => Ze + qe[Ye], 0) / je.length);
    }
    const Ue = X[0].map(($e) => -$e), Be = ($e) => Ie ? $e : Pe($e, [0, 0, 1], Ue);
    let ke = Be([1, 0, 0]), xe = Be([0, 1, 0]), Oe = p([Fe[0], Fe[1], 0], Be([-Fe[0], -Fe[1], 0]));
    const De = A(Oe, X[0]);
    Oe = p(Oe, X[0], -De);
    const _e = a.contours[0]?.length && !a.expression ? a.contours.flat() : void 0, et = ($e) => p(p(Oe, ke, $e[0]), xe, $e[1]), wt = me ?? a.ring?.outer ?? (_e ? Math.max(..._e.map(($e) => S(et($e)))) : void 0), Lt = ($e, je, Ye, Ze, qe) => `affine([${[0, 1, 2].flatMap((st) => [je[st], Ye[st], Ze[st], $e[st]]).map((st) => zn(Math.abs(st) < 1e-15 ? 0 : st)).join(", ")}], ${qe})`, ts = ($e) => {
      const je = M(L($e, Math.abs($e[0]) < 0.9 ? [1, 0, 0] : [0, 1, 0]));
      return [je, L($e, je)];
    }, Dn = J.map(($e, je) => [je ? 0 : De, S($e) + (je === J.length - 1 ? De : 0)]), Ur = J.map(() => 0), Xn = J.map(() => []), Qt = [], Gn = [], an = 4 * ((wt ?? 0) + Math.abs(De) + J.reduce(($e, je) => $e + S(je), 0)), Hn = me === void 0 ? I(a) : `circle2d(${be(me)}, ${Ke.defaultSegments})`;
    Gn.push({ x: ke, y: xe, at: Oe });
    for (let $e = 1; $e < J.length; $e++) {
      const je = X[$e - 1], Ye = X[$e], Ze = Math.acos(Math.max(-1, Math.min(1, A(je, Ye)))), qe = Gn[$e - 1];
      if (Gn.push({ x: Pe(qe.x, je, Ye), y: Pe(qe.y, je, Ye), at: Pe(qe.at, je, Ye) }), Ze < 1e-9)
        continue;
      if (Math.PI - Ze < 0.02)
        return x("sweep rail that turns back on itself");
      if (wt === void 0)
        return x("sweep of a combined profile round a corner");
      const st = M(p(Ye, je, -A(je, Ye))), xt = st.map((it) => -it), Dt = L(xt, je), Tn = (it) => `affine2d(${[A(qe.x, xt), A(qe.y, xt), it + A(qe.at, xt), A(qe.x, Dt), A(qe.y, Dt), A(qe.at, Dt)].map((Ft) => zn(Math.abs(Ft) < 1e-15 ? 0 : Ft)).join(", ")}, ${Hn})`, xn = me !== void 0;
      if (U > 0 && Ze >= 0.08) {
        U <= (xn ? me : _e ? Math.max(..._e.map((Ft) => A(p(p(qe.at, qe.x, Ft[0]), qe.y, Ft[1]), st))) : wt) && C(d("The kernelCAD bend radius must be larger than the pipe"));
        const it = U * Math.tan(Ze / 2);
        Ur[$e - 1] += it, Ur[$e] += it, Dn[$e - 1][1] -= it, Dn[$e][0] += it, Qt.push(Lt(p(p(D[$e], je, -it), st, U), xt, je, Dt, `revolve(${xn ? `move2d(${be(U)}, 0, ${Hn})` : Tn(U)}, ${be(Ze * 180 / Math.PI)}, ${Se(Ze)})`));
      } else if (v.transitionMode === "round" && Ze >= Ae) {
        if (!_e && me === void 0 && !a.ring)
          return w();
        (xn || !_e || _e.some((it) => A(p(p(qe.at, qe.x, it[0]), qe.y, it[1]), xt) > 1e-9)) && Qt.push(Lt(D[$e], xt, je, Dt, `revolve(intersect2d(${xn ? Hn : Tn(0)}, move2d(${be(an / 2)}, 0, rectangle2d(${be(an)}, ${be(2 * an)}, true))), ${be(Ze * 180 / Math.PI)}, ${Se(Ze)})`));
      } else {
        const it = M(p(je, Ye)), Ft = wt * Math.tan(Ze / 2) + wt / 10, Qn = (Nn) => {
          const [Na, Pa] = ts(Nn);
          return Lt(p(D[$e], Nn, an / 2), Na, Pa, Nn, `box(${be(an)}, ${be(an)}, ${be(an)})`);
        };
        Dn[$e - 1][1] += Ft, Dn[$e][0] -= Ft, Xn[$e - 1].push(Qn(it)), Xn[$e].push(Qn(it.map((Nn) => -Nn)));
      }
    }
    return J.some(($e, je) => Ur[je] > S($e) + 1e-9) && C(d("A leg of the kernelCAD rail is too short for its bends")), J.forEach(($e, je) => {
      const [Ye, Ze] = Dn[je], qe = Ze - Ye;
      if (qe < 1e-9)
        return;
      const { x: st, y: xt, at: Dt } = Gn[je], Tn = L(st, xt), xn = A(Tn, X[je]) > 0, it = me !== void 0 ? (() => {
        const [Ft, Qn] = ts(X[je]);
        return Lt(p(D[je], X[je], (Ye + Ze) / 2), Ft, Qn, X[je], `cylinder(${be(me)}, ${be(qe)})`);
      })() : Lt(p(p(D[je], Dt), X[je], xn ? Ye : Ze), st, xt, Tn, `extrudeProfile(${be(qe)}, ${Hn})`);
      Qt.push(Xn[je].length ? `subtract(${it}, ${Xn[je].join(", ")})` : it);
    }), ee(Qt.length === 1 ? Qt[0] : `union(${Qt.join(", ")})`, void 0, Qt.length === 1 ? void 0 : { kind: "union", items: Qt });
  }
  const Le = { xy: [0, 0, 1], xz: [0, 1, 0], yz: [1, 0, 0] };
  function He(a, c) {
    if (typeof a == "string" && Le[a])
      return { normal: Le[a], origin: [0, 0, 0] };
    if (j(a) && typeof a.plane == "string" && Le[a.plane] && Object.keys(a).every((v) => v === "plane" || v === "offset")) {
      const v = Le[a.plane], w = O(a.offset ?? 0);
      return { normal: v, origin: v.map((p) => p * w) };
    }
    if (c === "mirror" && j(a) && a.normal !== void 0 && Object.keys(a).every((v) => v === "normal" || v === "origin")) {
      const v = W(a.normal);
      return Math.hypot(...v) < 1e-12 && C(d("Transform axis must be nonzero")), { normal: v, origin: W(a.origin) };
    }
    return x(`${c} plane`);
  }
  const rt = (a, { normal: c, origin: v }) => v.every((w) => w === 0) ? `mirror(${Xe(c)}, ${a.source})` : `move(${Xe(v)}, mirror(${Xe(c)}, move(${Xe(v.map((w) => -w))}, ${a.source})))`, gt = (a, c, v, w) => a.expression ? new Ge([], void 0, v(a.expression)) : new Ge(a.contours.map((p) => {
    const A = p.map(c), S = F.get(p);
    return S && F.set(A, S), A;
  }), a.circle && w?.(a.circle));
  function ht(a, c, v, w) {
    const p = ce(v, w === "extrude" ? ["twistAngle", "taperDeg", "symmetric", "faceLabels"] : ["twistAngle", "faceLabels"], w), A = O(p.twistAngle ?? 0), S = O(p.taperDeg ?? 0), M = p.symmetric === !0;
    if (c <= 0 && C(d("Expected a positive kernelCAD extrusion depth")), (A !== 0 || M) && S !== 0 || A !== 0 && M)
      return x(`${w} with two of twistAngle, taperDeg and symmetric`);
    let L;
    if (S !== 0) {
      Math.abs(S) >= 90 && C(d("Expected a kernelCAD taper between -90 and 90 degrees"));
      const U = c * Math.tan(S * Math.PI / 180);
      if (a.circle) {
        const J = a.circle.r - U;
        J <= 0 && C(d("The kernelCAD taper closes the profile")), L = `move(${Xe([a.circle.cx, a.circle.cy, c / 2])}, frustum(${be(a.circle.r)}, ${be(J)}, ${be(c)}))`;
      } else {
        if (a.expression || a.contours.length !== 1 || a.contours[0].length > 256)
          return x(`${w} taperDeg of a profile with holes`);
        const J = ou(a.contours[0], U);
        if (!J)
          return C(d("The kernelCAD taper closes the profile"));
        L = `loft([[${a.contours[0].map((X) => Xe([X[0], X[1], 0])).join(", ")}], [${J.map((X) => Xe([X[0], X[1], c])).join(", ")}]])`;
      }
    } else
      L = A === 0 ? `extrudeProfile(${be(c)}, ${I(a)})` : `extrudeProfile(${be(c)}, ${I(a)}, ${be(A)}, ${Math.min(4096, Math.max(1, Math.ceil(Math.abs(A))))})`;
    const D = ee(M ? `move(${Xe([0, 0, -c / 2])}, ${L})` : L);
    for (const { name: U, from: J, to: X } of a.labels) {
      const de = (ge, ne) => [0, 1].map((me) => ge(J[me], X[me]) + ne);
      y.push({ origin: D.source, name: U, edges: { within: { min: [...de(Math.min, -1e-3), -1e-3], max: [...de(Math.max, 1e-3), c + 1e-3] } } });
    }
    return sn(D.source, p.faceLabels), D;
  }
  function sn(a, c) {
    if (c !== void 0) {
      if (!j(c))
        return x("faceLabels");
      for (const [v, w] of Object.entries(c))
        y.push({ origin: a, name: v, face: Mt(w, "faceLabels") });
    }
  }
  function gn(a, c) {
    if ($n.test(a.source))
      return x(`${c} after a fillet, chamfer, shell or draft`);
    let v;
    try {
      v = Kt({ version: pr, language: "brickwright-cad-script", parameters: {}, source: ro(a.source) }).shape;
    } catch {
      return x(`${c} of a part over the CAD Script limits`);
    }
    const w = zs(v);
    return [...w.min, ...w.max].some((p) => p === void 0) ? x(`${c} of a cut or intersected solid whose bounds are not certain`) : { min: w.min, max: w.max };
  }
  const Dr = { top: [2, 1, 0, 1], bottom: [2, -1, 0, 1], front: [1, -1, 0, 2], back: [1, 1, 0, 2], left: [0, -1, 1, 2], right: [0, 1, 1, 2] }, Yo = (a, c, v, w) => w ? !1 : n.features ? !0 : x(typeof v == "string" && v in Dr ? `shape.${c} on a solid other than a box or cylinder` : `${c} face ${typeof v == "string" ? v : "selector"}`);
  function Wo(a, c) {
    if (typeof c != "string" || !a.frame)
      return;
    const v = y.filter((U) => U.name === c && U.face && aa(a.source, U.origin, h)), w = v.length === 1 ? v[0].face : void 0, p = w && "side" in w ? w.side : c, A = Dr[p];
    if (!A)
      return;
    const [S, M, L, D] = A;
    return { frame: a.frame, n: S, sign: M, ua: L, va: D };
  }
  const Zo = (a, c, v) => a === 2 ? c > 0 ? v : `axisRotate([1, 0, 0], 180, ${v})` : a === 1 ? `axisRotate([1, 0, 0], ${c > 0 ? -90 : 90}, ${v})` : c > 0 ? `axisRotate([1, 1, 1], 120, ${v})` : `axisRotate([0, 0, 1], 90, axisRotate([1, 0, 0], -90, ${v}))`, Tr = (a, c, v, w) => Array.from({ length: w }, (p, A) => [a + v * Math.cos(2 * Math.PI * A / w), c + v * Math.sin(2 * Math.PI * A / w)]), Aa = { X: [1, 0, 0], Y: [0, 1, 0], Z: [0, 0, 1] }, bn = (a, c) => {
    if (typeof a == "string") {
      const w = /^([+-]?)([xyz])$/i.exec(a);
      return w ? Aa[w[2].toUpperCase()].map((p) => w[1] === "-" ? -p : p) : x(`${c} ${a}`);
    }
    const v = W(a);
    return Math.hypot(...v) < 1e-12 && C(d("Transform axis must be nonzero")), v;
  }, Ko = (a) => {
    const c = ["atX", "atY", "atZ"].map((v) => a[v] === void 0 ? void 0 : O(a[v]));
    return c.some((v) => v !== void 0) ? { at: c } : {};
  }, On = (a, c) => a[c] === void 0 ? {} : { [c]: O(a[c]) }, Ca = { PLANE: "plane", CYLINDER: "cylinder", CYLINDRE: "cylinder", CONE: "cone", SPHERE: "sphere", TORUS: "torus" };
  function Mt(a, c) {
    if (a instanceof pt)
      return a.target !== "face" && a.target !== "any" ? x(`${c} face by a query for ${a.target}s`) : { query: a.ast };
    if (typeof a == "string") {
      if (a in Dr)
        return { side: a };
      const S = /^@kc\[([^/\]]+)\/(?:face|edge)\/([^/\]]+)\]$/.exec(a), M = /^([A-Za-z][\w-]*)\.(.+)$/.exec(a);
      return S ? { label: S[2], ...S[1] === "base" ? {} : { owner: S[1] } } : M ? { label: M[2], owner: M[1] } : /^[\w-]+$/.test(a) ? { label: a } : x(`${c} at the named face '${a}'`);
    }
    const v = j(a) ? ce(a, ["atX", "atY", "atZ", "containsPoint", "byNormal", "parallelTo", "parallel", "extreme", "minArea", "maxArea", "ofSurfaceType", "tolerance"], `${c} face`) : x(`${c} face`), w = v.parallelTo ?? v.parallel, p = { XY: [0, 0, 1], XZ: [0, 1, 0], YZ: [1, 0, 0] }, A = v.ofSurfaceType === void 0 ? void 0 : Ca[String(v.ofSurfaceType)] ?? x(`${c} face of type ${String(v.ofSurfaceType)}`);
    return {
      ...Ko(v),
      ...v.containsPoint === void 0 ? {} : { contains: W(v.containsPoint) },
      ...v.byNormal === void 0 ? {} : { normal: bn(v.byNormal, `${c} face normal`) },
      ...w === void 0 ? {} : { parallel: typeof w == "string" && p[w] || bn(w, `${c} face`) },
      ...v.extreme === void 0 ? {} : { extreme: bn(v.extreme, `${c} face`) },
      ...On(v, "minArea"),
      ...On(v, "maxArea"),
      ...On(v, "tolerance"),
      ...A ? { surface: A } : {}
    };
  }
  const Ia = { LINE: "line", CIRCLE: "circle", ELLIPSE: "ellipse" };
  function Nr(a, c, v) {
    if (a === void 0)
      return { all: !0 };
    if (a instanceof pt)
      return a.target === "edge" ? { query: a.ast } : { faces: [Mt(a, c)] };
    if (a instanceof Qs)
      return v && a.shape.source === v.source ? a.edges : x(`${c} edges selected on another shape`);
    if (typeof a == "string")
      return { faces: [Mt(a, c)] };
    if (!j(a))
      return x(`${c} edges chosen by a query object or an earlier selection`);
    if ("face" in a)
      return ce(a, ["face"], `${c} edges`), { faces: (Array.isArray(a.face) ? a.face : [a.face]).map((D) => Mt(D, c)) };
    const w = ce(a, ["atX", "atY", "atZ", "near", "within", "parallel", "parallelTo", "perpendicular", "perpendicularTo", "convex", "concave", "ofCurveType", "tolerance", "angleTolerance", "ofFace"], `${c} edges`), p = w.parallel ?? w.parallelTo, A = w.perpendicular ?? w.perpendicularTo, S = w.ofCurveType === void 0 ? void 0 : Ia[String(w.ofCurveType)] ?? x(`${c} edges of type ${String(w.ofCurveType)}`);
    for (const D of ["convex", "concave"])
      if (w[D] !== void 0 && typeof w[D] != "boolean")
        return x(`${c} edges option ${D}`);
    const M = w.convex !== void 0 ? w.convex : w.concave !== void 0 ? !w.concave : void 0;
    if (w.convex !== void 0 && w.concave !== void 0 && w.convex === w.concave)
      return x(`${c} edges both convex and concave`);
    let L;
    if (w.within !== void 0) {
      const D = ce(w.within, ["min", "max", "xMin", "xMax", "yMin", "yMax", "zMin", "zMax"], `${c} edges within`), U = (J, X) => D[J] !== void 0 ? W(D[J]) : ["x", "y", "z"].map((de) => D[de + X] === void 0 ? void 0 : O(D[de + X]));
      L = { min: U("min", "Min"), max: U("max", "Max") };
    }
    return {
      ...Ko(w),
      ...p === void 0 ? {} : { parallel: bn(p, `${c} edges along`) },
      ...A === void 0 ? {} : { perpendicular: bn(A, `${c} edges across`) },
      ...M === void 0 ? {} : { convex: M },
      ...S ? { curve: S } : {},
      ...On(w, "tolerance"),
      ...On(w, "angleTolerance"),
      ...L ? { within: L } : {},
      ...w.ofFace === void 0 ? {} : { ofFace: Mt(w.ofFace, c) }
    };
  }
  function ja(a, c, v) {
    const w = `shape.${c}`, p = e.slice(0, s).split(`
`).length, A = (L) => {
      const D = O(L);
      return D >= 0.01 && D <= 1e4 || C(d("Fillet and chamfer sizes must be between 0.01 and 10000 mm")), D;
    };
    if (c === "draft") {
      const L = ce(v[1], ["face", "neutralPlane", "pullDir"], w), D = O(v[0]);
      if (Math.abs(D) >= 0.01 && Math.abs(D) <= 89 || C(d("The draft angle must be between 0.01 and 89 degrees, or negative to tilt the other way")), L.face === void 0)
        return x(`${w} without a face`);
      h.push({ operation: c, source: a.source, line: p, draft: { angle: D, faces: (Array.isArray(L.face) ? L.face : [L.face]).map((U) => Mt(U, w)), ...L.neutralPlane === void 0 ? {} : { neutral: Mt(L.neutralPlane, w) }, ...L.pullDir === void 0 ? {} : { pull: bn(L.pullDir, `${w} pull direction`) } } });
    } else if (c === "shell") {
      const L = ce(v[1], ["face", "direction", "closed"], w);
      if (L.direction !== void 0 && L.direction !== "inward" && L.direction !== "outward")
        return x(`${w} direction ${String(L.direction)}`);
      if (L.face === void 0 != (L.closed === !0))
        return x(`${w} without an open face`);
      h.push({ operation: c, source: a.source, wall: A(v[0]), open: L.face === void 0 ? [] : (Array.isArray(L.face) ? L.face : [L.face]).map((D) => Mt(D, w)), ...L.direction === "outward" ? { outward: !0 } : {}, line: p });
    } else if (Array.isArray(v[0])) {
      const L = c === "fillet" ? "radius" : "distance";
      v[0].length || C(d("Expected a bounded kernelCAD array")), h.push({ operation: c, source: a.source, line: p, groups: v[0].map((D) => {
        const U = ce(D, ["edges", L], `${w} group`);
        return { size: A(U[L]), edges: Nr(U.edges, w, a) };
      }) });
    } else {
      if (j(v[0]) || c === "fillet" && v.length > 2)
        return x(`${w} with a radius that changes along the edge`);
      let L;
      if (v[2] !== void 0) {
        const D = ce(v[2], ["distance2", "angleDeg", "face"], w);
        if (D.distance2 === void 0 == (D.angleDeg === void 0))
          return x(`${w} without one second leg`);
        const U = D.face ?? (typeof v[1] == "string" ? v[1] : j(v[1]) && Object.keys(v[1]).length === 1 ? v[1].face : void 0);
        if (U === void 0 || Array.isArray(U))
          return x(`${w} with two legs and no face to measure on`);
        L = { ...D.distance2 !== void 0 ? { distance2: A(D.distance2) } : { angle: O(D.angleDeg) }, on: Mt(U, w) };
      }
      h.push({ operation: c, source: a.source, line: p, groups: [{ size: A(v[0]), edges: Nr(v[1], w, a) }], ...L ? { leg: L } : {} });
    }
    h.length > 64 && C(d("kernelCAD array limit exceeded"), void 0, "resource-limit");
    const S = h.at(-1).groups, M = c !== "shell" && c !== "draft" && S?.length === 1 && ("all" in S[0].edges || Object.keys(S[0].edges).every((L) => ["parallel", "convex", "tolerance", "angleTolerance"].includes(L)));
    return ee(Gr(h.length - 1), a.color, void 0, M ? a.frame : void 0);
  }
  function Xo(a, c) {
    return h.push({ operation: c.pad ? "pad" : "cut", source: a.source, line: e.slice(0, s).split(`
`).length, place: c }), h.length > 64 && C(d("kernelCAD array limit exceeded"), void 0, "resource-limit"), ee(Gr(h.length - 1), a.color, void 0, c.pad ? void 0 : a.frame);
  }
  const Ht = (a) => a instanceof pt ? a : x("query argument");
  function Pr(a, c, v) {
    const w = (S) => typeof S == "string" ? S : x(`query ${a} argument`), p = (S) => new pt("any", S), A = (S) => S === void 0 ? {} : { kind: Ys.find((M) => M === S) ?? x("query kind") };
    if (v) {
      if (a === "asLenient")
        return new pt(v.target, v.ast, !0);
      if (a === "toString")
        return pu(v);
      if (a === "toJSON")
        return le({ _kind: "kc.query", target: v.target, ast: v.ast, ...v.lenient ? { lenient: !0 } : {} });
      if (a === "nth")
        return new pt(v.target, { op: "nthElement", query: v.ast, index: O(c[0]) }, v.lenient);
      const S = Ht(c[0]).ast;
      return new pt(v.target, a === "minus" ? { op: "subtraction", a: v.ast, b: S } : { op: a === "and" ? "intersection" : "union", queries: [v.ast, S] }, v.lenient);
    }
    if (Ys.some((S) => S === a))
      return hu(a, c.map(Ht));
    switch (a) {
      case "nothing":
        return p({ op: "nothing" });
      case "everything": {
        const S = A(c[0]).kind;
        return S ? new pt(S, { op: "everything", kind: S }) : x("query kind");
      }
      case "createdBy":
      case "newSince":
      case "derivedFrom":
        return p({ op: a, id: w(c[0]), ...A(c[1]) });
      case "ownedByPart":
        return p({ op: a, query: Ht(c[0]).ast });
      case "ownerPart":
        return new pt("part", { op: a, query: Ht(c[0]).ast });
      case "union":
      case "intersection": {
        const S = c.map(Ht);
        return S.length ? new pt(S[0].target, { op: a, queries: S.map((M) => M.ast) }) : x(`query ${a} of nothing`);
      }
      case "subtraction": {
        const [S, M] = [Ht(c[0]), Ht(c[1])];
        return new pt(S.target, { op: a, a: S.ast, b: M.ast });
      }
      case "containsPoint":
        return p({ op: a, query: { op: "nothing" }, point: W(c[0]) });
      case "closestTo":
        return p({ op: a, query: { op: "nothing" }, point: W(c[0]), ...c[1] === void 0 ? {} : { k: O(c[1]) } });
      case "geometryType":
        return p({ op: a, query: { op: "nothing" }, geomType: w(c[0]) });
      case "withLabel":
        return p({ op: a, query: { op: "nothing" }, label: w(c[0]) });
      case "withFeatureName":
        return p({ op: a, query: { op: "nothing" }, name: w(c[0]) });
      case "nthElement": {
        const S = Ht(c[0]);
        return new pt(S.target, { op: a, query: S.ast, index: O(c[1]) });
      }
      case "fromString":
        return p({ op: a, ref: w(c[0]) });
      default:
        return x(`query ${a}`);
    }
  }
  const Kn = (a) => a instanceof pt ? Kn(Pr("toJSON", [], a)) : Array.isArray(a) ? a.map(Kn) : j(a) ? Object.fromEntries(Object.entries(a).map(([c, v]) => [c, Kn(v)])) : a == null || ["number", "string", "boolean"].includes(typeof a) ? a : x("JSON.stringify of a shape"), Go = /* @__PURE__ */ new Map();
  function Oa(a) {
    const c = ce(a[1], ["thickness", "kFactor", "faceLabels"], "sheetMetal");
    if (!(a[0] instanceof Ge))
      return x("sheetMetal of something other than a closed profile");
    const v = O(c.kFactor);
    v >= 0 && v <= 1 || C(d("The K-factor must be between 0 (inside) and 1 (outside)."));
    const w = ht(a[0], O(c.thickness), void 0, "sheetMetal");
    return Go.set(w.source, v), w;
  }
  function Da(a, c) {
    const v = e.slice(0, s).split(`
`).length;
    if (!j(c[0]) || Object.keys(c[0]).length !== 1 || c[0].atX === void 0 && c[0].atY === void 0)
      return x("shape.bend at something other than { atX } or { atY }");
    const w = c[0].atX !== void 0 ? "x" : "y", p = O(c[0].atX ?? c[0].atY), A = O(c[1]), S = O(c[2]);
    let M = a.source, L = !0;
    for (let U = $n.exec(M); U; U = $n.exec(M)) {
      const J = h[Number(U[1])];
      J.bend && (L = !1), M = J.source;
    }
    const D = [...Go].filter(([U]) => M.includes(U));
    return D.length !== 1 ? x("shape.bend of something other than one sheetMetal() blank") : (h.push({ operation: "bend", source: a.source, line: v, bend: { axis: w, at: p, angle: A, radius: S, kFactor: D[0][1], first: L } }), h.length > 64 && C(d("kernelCAD array limit exceeded"), void 0, "resource-limit"), ee(Gr(h.length - 1), a.color));
  }
  function nt(a, c) {
    ++r > Ke.callDepth && C(d("kernelCAD call depth exceeded"), void 0, "resource-limit");
    try {
      if (a instanceof Un) {
        const p = new en(a.scope);
        if (a.node.id && p.values.set(a.node.id.name, a), a.node.params.forEach((S, M) => {
          S.type === "RestElement" ? G(S.argument, c.slice(M), p) : G(S, c[M], p);
        }), a.node.body.type !== "BlockStatement")
          return K(a.node.body, p);
        const A = ve(a.node.body.body, p);
        return A instanceof no ? A.value : void 0;
      }
      if (!(a instanceof tt))
        return x("call target");
      const v = a.path, w = a.receiver;
      if (v.startsWith("Math.")) {
        const A = { sin: Math.sin, cos: Math.cos, tan: Math.tan, asin: Math.asin, acos: Math.acos, atan: Math.atan, atan2: Math.atan2, sqrt: Math.sqrt, cbrt: Math.cbrt, abs: Math.abs, floor: Math.floor, ceil: Math.ceil, round: Math.round, trunc: Math.trunc, sign: Math.sign, min: Math.min, max: Math.max, pow: Math.pow, hypot: Math.hypot, exp: Math.exp, log: Math.log, log2: Math.log2, log10: Math.log10, sinh: Math.sinh, cosh: Math.cosh, tanh: Math.tanh }[v.slice(5)];
        if (!A)
          return x(v);
        if ((v === "Math.min" || v === "Math.max") && c.some((S) => S instanceof ln)) {
          const S = c.filter((U) => !(U instanceof ln)).map(Q), M = c.filter((U) => U instanceof ln), L = v === "Math.min", D = L ? Math.min(...S) : Math.max(...S);
          return S.length && M.every((U) => L ? U.lower >= D : U.upper <= D) ? D : new ln(L ? Math.min(D, ...M.map((U) => U.lower)) : Math.max(D, ...M.map((U) => U.lower)), L ? Math.min(D, ...M.map((U) => U.upper)) : Math.max(D, ...M.map((U) => U.upper)));
        }
        return A(...c.map(Q));
      }
      if (v.startsWith("q."))
        return Pr(v.slice(2), c);
      if (v.startsWith("Query."))
        return Pr(v.slice(6), c, w);
      switch (v) {
        case "JSON.stringify":
          return c.length !== 1 ? x("JSON.stringify options") : JSON.stringify(Kn(c[0]));
        case "JSON.parse": {
          if (c.length !== 1 || typeof c[0] != "string")
            return x("JSON.parse options");
          let p;
          try {
            p = JSON.parse(c[0]);
          } catch {
            return C(d("kernelCAD source threw an error"));
          }
          return le(p);
        }
        case "spring": {
          const p = ce(c[0], ["length", "coilRadius", "wireRadius", "turns", "axis", "endStyle", "pointsPerTurn"], "spring"), [A, S, M, L] = ["length", "coilRadius", "wireRadius", "turns"].map((Ue) => O(p[Ue])), D = p.axis ?? "Z", U = A / L;
          if (A > 0 && M > 0 && L > 0 && S > M || C(d("Expected a kernelCAD spring with positive sizes and a wire thinner than its coil")), p.endStyle !== void 0 && p.endStyle !== "open" || !["X", "Y", "Z"].includes(D))
            return x("spring option endStyle or axis");
          const J = Math.atan(U / (2 * Math.PI * S));
          if (U * Math.cos(J) <= 2 * M)
            return x("spring whose coils touch");
          const X = Math.ceil(L * 3 - 1e-9), de = L / X, ge = Math.max(2, Math.ceil(de * 24 - 1e-9)), ne = (Ue) => Math.sqrt(Ue / Math.sin(Ue)), me = ne(2 * Math.PI * de / ge), Ie = M * ne(Math.PI / 10);
          if (X > 400)
            return x("spring with more than 133 turns");
          const Se = Array.from({ length: 20 }, (Ue, Be) => {
            const ke = 2 * Math.PI * Be / 20, xe = S + Ie * Math.cos(ke), Oe = -Ie * Math.sin(ke) * Math.sin(J), De = Ie * Math.sin(ke) * Math.cos(J);
            return [Math.hypot(xe, Oe) * me - S, De - U * Math.atan2(Oe, xe) / (2 * Math.PI)];
          }), Ae = oe(Se, { radius: S, pitch: U, turns: de, start: 0 }, 10), Pe = Array.from({ length: X }, (Ue, Be) => Be ? `move([0, 0, ${zn(Be * de * U)}], axisRotate([0, 0, 1], ${zn(Be * de * 360)}, ${Ae}))` : Ae), Fe = Pe.length === 1 ? Ae : `union(${Pe.join(", ")})`;
          return ee(D === "Z" ? Fe : D === "X" ? `axisRotate([0, 1, 0], 90, ${Fe})` : `axisRotate([1, 0, 0], -90, ${Fe})`);
        }
        case "selectEdges": {
          if (!n.features)
            return x("selectEdges");
          const p = ae(c[0]);
          return new Qs(p, Nr(c[1], "selectEdges", p));
        }
        case "Array": {
          if (c.length !== 1 || typeof c[0] != "number")
            return re([...c]);
          const p = c[0];
          return (!Number.isInteger(p) || p < 0 || p > Ke.arrayItems) && C(d("kernelCAD array limit exceeded"), void 0, "resource-limit"), Array.from({ length: p }, () => {
          });
        }
        case "Number":
          return Number(c[0]);
        case "String":
          return String(c[0]);
        case "Number.isFinite":
          return typeof c[0] == "number" && Number.isFinite(c[0]);
        case "Array.isArray":
          return Array.isArray(c[0]);
        case "Array.from": {
          const p = c[0];
          if (!j(p) || typeof p.length != "number")
            return x("Array.from source");
          const A = O(p.length);
          return (A < 0 || A > Ke.arrayItems) && C(d("kernelCAD array limit exceeded"), void 0, "resource-limit"), Array.from({ length: A }, (S, M) => c[1] === void 0 ? void 0 : nt(c[1], [void 0, M]));
        }
        case "Object.entries":
          return j(c[0]) ? Object.entries(c[0]).map(([p, A]) => [p, A]) : x("Object.entries source");
        case "Object.keys":
          return j(c[0]) ? Object.keys(c[0]) : x("Object.keys source");
        case "Object.values":
          return j(c[0]) ? Object.values(c[0]) : x("Object.values source");
        case "meta":
          if (!j(c[0]))
            return x("meta arguments");
          m = c[0];
          return;
        case "presets":
          return;
        case "param": {
          const p = c[0];
          if (typeof p != "string")
            return x("param name");
          const A = Object.hasOwn(t, p) ? t[p] : c[1];
          if (!["number", "string", "boolean"].includes(typeof A))
            return x("param default");
          const S = j(c[2]) ? c[2] : void 0;
          return typeof A == "number" && S && (typeof S.min == "number" && A < S.min || typeof S.max == "number" && A > S.max) && C(d`kernelCAD parameter “${p}” is outside its declared range`), b[p] = A, A;
        }
        case "params": {
          if (!j(c[0]))
            return x("params declaration");
          const p = Y();
          for (const [A, S] of Object.entries(c[0])) {
            const M = Object.hasOwn(t, A) ? t[A] : j(S) ? S.default : S;
            if (!["number", "string", "boolean"].includes(typeof M))
              return x("params default");
            b[A] = M, p[A] = M;
          }
          return p;
        }
        case "Promise.all":
          return c[0];
        case "Promise.resolve":
          return c[0];
        case "assembly":
          return new Bn(typeof c[0] == "string" ? c[0] : "model");
        case "box": {
          const [p, A, S] = c.slice(0, 3).map(O);
          (p === 0 || A === 0 || S === 0) && C(d("Expected nonzero kernelCAD box dimensions"));
          const M = c[4] === void 0 ? void 0 : ce(c[4], ["faceLabels"], "box").faceLabels, L = `box(${be(Math.abs(p))}, ${be(Math.abs(A))}, ${be(Math.abs(S))})`, D = [p, A, S], U = c[3] === !0 ? { min: D.map((X) => -Math.abs(X) / 2), max: D.map((X) => Math.abs(X) / 2) } : { min: D.map((X) => Math.min(0, X)), max: D.map((X) => Math.max(0, X)) }, J = ee(c[3] === !0 ? L : `move(${Xe([p / 2, A / 2, S / 2])}, ${L})`, void 0, void 0, U);
          return u.push(cu(U.min, U.max, J.source)), sn(J.source, M), J;
        }
        case "cylinder": {
          const p = O(c[0]), A = O(c[1]);
          (p <= 0 || A <= 0) && C(d("Expected positive kernelCAD cylinder dimensions")), j(c[2]) && x("cylinder options in the segments argument");
          const S = c[3] === void 0 ? void 0 : ce(c[3], ["faceLabels"], "cylinder").faceLabels, M = ee(`move([0, 0, ${be(p / 2)}], cylinder(${be(A)}, ${be(p)}))`, void 0, void 0, { min: [-A, -A, 0], max: [A, A, p] });
          return sn(M.source, S), u.push({ origin: M.source, labels: [["top", p, 1], ["bottom", 0, -1]].map(([L, D, U]) => ({ owners: [], slot: `side:${L}`, patch: { kind: "plane", origin: [0, 0, D], normal: [0, 0, U] } })) }), M;
        }
        case "sphere": {
          const p = O(c[0]);
          return p <= 0 && C(d("Expected a positive kernelCAD sphere radius")), ee(`sphere(${be(p)}, ${Ke.defaultSegments})`);
        }
        case "torus": {
          const p = O(c[0]), A = O(c[1]);
          return (p <= A || A <= 0) && C(d("Expected a kernelCAD torus with a positive tube inside its ring")), c[2] === void 0 ? ee(`torus(${be(p)}, ${be(A)})`) : ee(`revolve(${I(new Ge([Tr(p, 0, A, g(c[2]))]))}, 360)`);
        }
        case "extrudePolygon": {
          const p = z(c[0]).map((S) => W(S, 2)), A = O(c[1]);
          return ht(new Ge([p]), A, c[2], "extrudePolygon");
        }
        case "extrudeRect": {
          const [p, A, S] = c.slice(0, 3).map(O);
          return ht(new Ge([], void 0, `rectangle2d(${be(p)}, ${be(A)}, true)`), S, c[3], "extrudeRect");
        }
        case "extrudeCircle": {
          const [p, A] = c.slice(0, 2).map(O);
          return ht(new Ge([], void 0, `circle2d(${be(p)}, ${Ke.defaultSegments})`), A, c[2], "extrudeCircle");
        }
        case "sheetMetal":
          return Oa(c);
        case "path":
          return new to();
        case "union": {
          const p = c.flat().map(ae);
          return p.length || C(d("Expected kernelCAD solid geometry")), p.length === 1 ? p[0] : nt(new tt("Shape.union", p[0]), p.slice(1));
        }
        case "dfmSpec":
        case "setCameraTarget":
        case "setCameraDistance":
        case "setRenderEnvironment":
        case "animationView":
          l.add(d`Ignored kernelCAD metadata ${v}()`);
          return;
        case "spurGear": {
          const p = ce(c[0], ["module", "teeth", "faceWidth", "bore", "backlash", "pressureAngle", "faceLabels"], "spurGear"), A = O(p.faceWidth), S = O(p.bore ?? 0), M = `spurGear2d(${be(O(p.module))}, ${be(O(p.teeth))}, ${be(O(p.pressureAngle ?? 20))}, ${be(O(p.backlash ?? 0.05 * O(p.module)))})`;
          return A > 0 || C(d("Expected a positive kernelCAD extrusion depth")), ee(`extrudeProfile(${be(A)}, ${S > 0 ? `subtract2d(${M}, circle2d(${be(S / 2)}, ${Ke.defaultSegments}))` : M})`);
        }
        case "sketch.text": {
          if (typeof c[0] != "string" || !c[0].trim())
            return x("sketch.text content");
          const p = ce(c[1], ["size", "align", "position", "rotation"], "sketch.text"), A = O(p.size), S = p.align === void 0 ? "left" : String(p.align), [M, L] = p.position === void 0 ? [0, 0] : W(p.position, 2);
          return (A <= 0 || !["left", "center", "right"].includes(S)) && C(d("Invalid kernelCAD text size or alignment")), l.add(d("Text is drawn in CrispCAD’s own sans font; letter shapes and widths can differ from kernelCAD’s")), new Ge([], void 0, `move2d(${be(M)}, ${be(L)}, rotate2d(${be(O(p.rotation ?? 0))}, text2d(${JSON.stringify(c[0])}, ${be(A)}, "sans", "${S}", "baseline", 1, 8)))`);
        }
        case "rib": {
          const p = ae(c[0]), A = z(c[1]).map((D) => W(D, 2)), S = ce(c[2], ["thickness", "height", "startZ"], "rib"), M = O(S.startZ ?? 0);
          (A.length < 2 || !(O(S.thickness) > 0 && O(S.height) > 0)) && C(d("Invalid kernelCAD rib"));
          const L = su(A, O(S.thickness));
          return L ? nt(new tt("Shape.union", p), [ee(`move(${Xe([0, 0, M])}, extrudeProfile(${be(O(S.height))}, ${I(new Ge([L]))}))`)]) : x("rib with a bend too sharp to mitre");
        }
        // helix(): the rail points as the source builds them, remembered as a helix for sweep(rail, {spine:'helix'}).
        case "helix": {
          const p = ce(c[0], ["radius", "pitch", "turns", "axis", "pointsPerTurn", "startAngle"], "helix"), A = O(p.radius), S = O(p.pitch), M = O(p.turns), L = p.pointsPerTurn === void 0 ? 32 : O(p.pointsPerTurn), D = p.startAngle === void 0 ? 0 : O(p.startAngle), U = p.axis === void 0 ? "Z" : String(p.axis);
          if (A > 0 && S > 0 && M > 0 && L >= 1 || C(d("Expected a kernelCAD helix with positive radius, pitch and turns")), U !== "Z")
            return x("helix axis other than Z");
          const J = Math.round(M * L) + 1;
          if (J > 4096)
            return x("helix with more than 4,096 rail points");
          const X = Array.from({ length: J }, (de, ge) => {
            const ne = 2 * Math.PI * ge / L + D;
            return [A * Math.cos(ne), A * Math.sin(ne), S * ge / L];
          });
          return ue.set(X, { radius: A, pitch: S, turns: M, start: D }), X;
        }
        case "extrudeRoundedRect": {
          const [p, A, S, M] = c.slice(0, 4).map(O), L = ce(c[4], ["axis", "twistAngle", "faceLabels"], "extrudeRoundedRect"), D = L.axis === void 0 ? "z" : L.axis;
          if (L.twistAngle !== void 0 && O(L.twistAngle) !== 0 && x("extrudeRoundedRect twistAngle"), D !== "x" && D !== "y" && D !== "z")
            return x(`extrudeRoundedRect axis ${String(D)}`);
          (p <= 0 || A <= 0 || M <= 0 || S < 0) && C(d("Invalid kernelCAD rounded rectangle"));
          const U = Math.min(S, Math.min(p, A) / 2 * 0.9999), J = U === 0 ? `extrudeProfile(${be(M)}, rectangle2d(${be(p)}, ${be(A)}, true))` : `extrudeProfile(${be(M)}, offset2d(${be(U)}, 1, ${Ke.defaultSegments}, rectangle2d(${be(p - 2 * U)}, ${be(A - 2 * U)}, true)))`;
          return ee(D === "z" ? J : D === "x" ? `axisRotate([1, 1, 1], 120, ${J})` : `axisRotate([1, 0, 0], -90, ${J})`);
        }
        // Mask prisms: a polygon extruded by the span between two bounds, then turned onto its view.
        case "prismSide":
        case "prismSideY":
        case "prismFront":
        case "prismPlan": {
          const p = z(c[0]).map((U) => W(U, 2));
          p.length < 3 && C(d("kernelCAD path needs at least three points"));
          const A = v === "prismSide" ? c[1] === void 0 ? 1200 : O(c[1]) : 0, [S, M] = v === "prismSide" ? [-A, A] : [O(c[1]), O(c[2])];
          M - S > 0 || C(d("Expected a positive kernelCAD extrusion depth"));
          const L = ee(`extrudeProfile(${be(M - S)}, ${I(new Ge([p]))})`);
          if (v === "prismPlan")
            return ee(`move(${Xe([0, 0, S])}, ${L.source})`);
          const D = ye(L, [1, 0, 0], 90);
          return ee(v === "prismFront" ? `move(${Xe([S, 0, 0])}, ${ye(D, [0, 0, 1], 90).source})` : `move(${Xe([0, M, 0])}, ${D.source})`);
        }
        case "filletPolygon": {
          const p = z(c[0]).map((L) => W(L, 2)), A = O(c[1]), S = ce(c[2], ["segments"], "filletPolygon"), M = S.segments === void 0 ? 8 : Math.max(1, Math.min(64, Math.round(O(S.segments))));
          return A < 0 && C(d("Invalid kernelCAD fillet radius")), we(p, A, M);
        }
      }
      if (w instanceof to) {
        const p = w.contours, A = () => {
          const S = p.at(-1);
          return S?.length || C(d("kernelCAD path needs moveTo first")), w.starts.at(-1).push(S.length - 1), S;
        };
        switch (v) {
          case "PathBuilder.moveTo":
            return p.push([[O(c[0]), O(c[1])]]), w.starts.push([]), w.tangent = void 0, w;
          case "PathBuilder.lineTo": {
            const S = A(), M = S.at(-1), L = [O(c[0]), O(c[1])];
            return Math.hypot(L[0] - M[0], L[1] - M[1]) > 1e-12 && (w.tangent = [L[0] - M[0], L[1] - M[1]]), S.push(L), w;
          }
          case "PathBuilder.threePointsArc": {
            const S = A(), M = S.at(-1), L = [O(c[0]), O(c[1])], D = [O(c[2]), O(c[3])];
            S.push(...Je(M, L, D));
            const U = [L[0] - M[0], L[1] - M[1]], J = [D[0] - M[0], D[1] - M[1]], X = [L[0] - D[0], L[1] - D[1]], de = Math.atan2(J[0] * X[1] - J[1] * X[0], J[0] * X[0] + J[1] * X[1]), ge = Math.cos(de), ne = Math.sin(de);
            return w.tangent = [U[0] * ge - U[1] * ne, U[0] * ne + U[1] * ge], w;
          }
          case "PathBuilder.spline":
          case "PathBuilder.nurbsSegment":
          case "PathBuilder.smoothSpline": {
            const S = A(), M = S.at(-1), L = v.slice(12), D = (X) => X === void 0 ? void 0 : W(X, 2);
            let U, J;
            if (L === "smoothSpline") {
              const X = ce(c[2], ["startTangent", "endTangent"], L), de = [O(c[0]), O(c[1])], ge = Math.hypot(de[0] - M[0], de[1] - M[1]) / 4, ne = (Se) => {
                const Ae = Math.hypot(Se[0], Se[1]);
                return Ae > 1e-9 ? Se.map((Pe) => Pe / Ae) : C(d("Transform axis must be nonzero"));
              }, me = ne(D(X.startTangent) ?? w.tangent ?? [1, 0]), Ie = ne(D(X.endTangent) ?? [1, 0]);
              ge < 1e-9 && C(d("A kernelCAD arc needs two different end points")), U = yu(M, [M[0] + me[0] * ge, M[1] + me[1] * ge], [de[0] - Ie[0] * ge, de[1] - Ie[1] * ge], de), J = Ie;
            } else {
              const X = z(c[0]).map((ne) => W(ne, 2)), de = ce(c[1], L === "spline" ? ["startTangent", "endTangent", "tension"] : ["degree", "weights", "knots"], `path.${L}`);
              (!X.length || Math.hypot(X[0][0] - M[0], X[0][1] - M[1]) > 1e-6) && C(d("A kernelCAD spline must start where the path is")), X.length > 512 && C(d("kernelCAD array limit exceeded"), void 0, "resource-limit");
              const ge = (ne) => ne === void 0 ? void 0 : z(ne).map(O);
              U = L === "spline" ? gu(X, D(de.startTangent), D(de.endTangent)) : bu(X, de.degree === void 0 ? 3 : O(de.degree), ge(de.weights), ge(de.knots));
            }
            return U ? (S.push(...wu(U)), w.tangent = J, w) : x(`path.${L} with these points`);
          }
          case "PathBuilder.sagittaArc":
          case "PathBuilder.bulgeArc":
          case "PathBuilder.radiusArc":
          case "PathBuilder.tangentArc":
          case "PathBuilder.bezierTo":
          case "PathBuilder.quadraticTo":
          case "PathBuilder.ellipseArc": {
            const S = A(), M = S.at(-1), L = v.slice(12);
            let D;
            if (L === "bezierTo" || L === "quadraticTo")
              D = Ql([M, ...c.slice(0, L === "bezierTo" ? 3 : 2).map((U) => W(U, 2))]);
            else {
              const U = [O(c[0]), O(c[1])];
              if (Math.hypot(U[0] - M[0], U[1] - M[1]) < 1e-9 && C(d("A kernelCAD arc needs two different end points")), L === "tangentArc")
                w.tangent || C(d("kernelCAD tangentArc needs a segment before it")), D = Hl(M, U, w.tangent);
              else if (L === "ellipseArc") {
                const J = ce(c[4], ["rotationDeg", "largeArc", "clockwise"], "ellipseArc"), X = O(c[2]), de = O(c[3]);
                (X <= 0 || de <= 0) && C(d("Expected positive kernelCAD ellipse radii")), D = tu(M, U, X, de, O(J.rotationDeg ?? 0), J.largeArc === !0, J.clockwise === !0);
              } else
                D = L === "sagittaArc" ? Fo(M, U, O(c[2])) : L === "bulgeArc" ? Xl(M, U, O(c[2])) : Gl(M, U, O(c[2]));
              if (!D)
                return C(d("The radius of a kernelCAD radiusArc is smaller than half its chord"));
            }
            return S.push(...D.points), w.tangent = D.tangent, w;
          }
          case "PathBuilder.ellipse": {
            const [S, M, L, D] = c.slice(0, 4).map(O), U = ce(c[4], ["rotationDeg"], "ellipse");
            return (L <= 0 || D <= 0) && C(d("Expected positive kernelCAD ellipse radii")), new Ge([eu(S, M, L, D, O(U.rotationDeg ?? 0), Ke.defaultSegments)]);
          }
          case "PathBuilder.slot": {
            const S = ce(c[2], ["width", "centerDistance", "length", "angleDeg"], "slot"), M = O(S.width);
            S.length === void 0 == (S.centerDistance === void 0) && C(d("A kernelCAD slot takes either centerDistance or length"));
            const L = S.length === void 0 ? O(S.centerDistance) : O(S.length) - M;
            return M > 0 && L > 0 || C(d("Expected a kernelCAD slot longer than it is wide")), new Ge([nu(O(c[0]), O(c[1]), M, L, O(S.angleDeg ?? 0))]);
          }
          case "PathBuilder.label": {
            const S = p.at(-1), M = w.starts.at(-1)?.at(-1), L = M === void 0 ? void 0 : S?.[M], D = S?.at(-1);
            return typeof c[0] == "string" && L && D && w.labels.push({ name: c[0], from: [...L], to: [...D] }), w;
          }
          case "PathBuilder.close": {
            const S = p.map((M, L) => {
              const D = M.slice(), U = w.starts[L].slice();
              return D.length > 1 && Math.hypot(D[0][0] - D.at(-1)[0], D[0][1] - D.at(-1)[1]) < 1e-9 ? D.pop() : U.push(D.length - 1), D.length < 3 && C(d("kernelCAD path needs at least three points")), U.length < D.length && F.set(D, U), D;
            });
            return S.length || C(d("kernelCAD path needs moveTo first")), new Ge(S, void 0, void 0, [...w.labels]);
          }
          case "PathBuilder.circle": {
            const [S, M, L] = c.slice(0, 3).map(O);
            return L <= 0 && C(d("Expected a positive kernelCAD circle radius")), new Ge([Tr(S, M, L, g(c[3]))], c[3] === void 0 ? { cx: S, cy: M, r: L } : void 0);
          }
        }
        return x(v.replace("PathBuilder.", "path."));
      }
      if (w instanceof Ge) {
        switch (v) {
          // A sweep along an exact helix is a screw motion of the section (the source places it, then turns it
          // about Z while it rises pitch per turn). A transverse section (in XY, origin on the axis) is a twisted
          // extrusion; an axial one (x radial from the helix start point, y along the axis) is written as the
          // swept polyhedron, in pieces within the polyhedron limits.
          case "Sketch.sweep": {
            const p = ce(c[1], ["spine", "section", "bendRadius", "transitionMode", "frenet", "faceLabels"], "sweep"), A = Array.isArray(c[0]) ? ue.get(c[0]) : void 0;
            if (p.spine !== "helix" || !A)
              return Ne(w, c[0], p);
            const S = p.section === void 0 ? "axial" : String(p.section), M = A.pitch * A.turns, L = A.start * 180 / Math.PI;
            return S === "transverse" ? ee(`axisRotate([0, 0, 1], ${be(L)}, extrudeProfile(${be(M)}, ${I(w)}, ${be(360 * A.turns)}, ${Math.min(4096, Math.max(1, Math.ceil(A.turns * 360)))}))`) : (S !== "axial" && C(d("Expected a kernelCAD sweep section of axial or transverse")), w.expression || w.circle || w.contours.length !== 1 || w.contours[0].length > 64 ? x("axial helix sweep of a profile with holes or over 64 points") : ee(oe(w.contours[0], A)));
          }
          case "Sketch.extrude":
            return ht(w, O(c[0]), c[1], "extrude");
          case "Sketch.translate": {
            const p = O(c[0]), A = O(c[1]);
            return gt(w, (S) => [S[0] + p, S[1] + A], (S) => `move2d(${be(p)}, ${be(A)}, ${S})`, (S) => ({ ...S, cx: S.cx + p, cy: S.cy + A }));
          }
          case "Sketch.rotate": {
            const p = O(c[0]), [A, S] = c[1] === void 0 ? [0, 0] : W(c[1], 2), M = Math.cos(p * Math.PI / 180), L = Math.sin(p * Math.PI / 180), D = (U, J) => [A + (U - A) * M - (J - S) * L, S + (U - A) * L + (J - S) * M];
            return gt(w, (U) => D(U[0], U[1]), (U) => `move2d(${be(A)}, ${be(S)}, rotate2d(${be(p)}, move2d(${be(-A)}, ${be(-S)}, ${U})))`, (U) => {
              const [J, X] = D(U.cx, U.cy);
              return { ...U, cx: J, cy: X };
            });
          }
          case "Sketch.scale": {
            const p = O(c[0]), [A, S] = c[1] === void 0 ? [0, 0] : W(c[1], 2);
            return p <= 0 && C(d("Expected a positive kernelCAD scale")), gt(w, (M) => [A + (M[0] - A) * p, S + (M[1] - S) * p], (M) => `move2d(${be(A * (1 - p))}, ${be(S * (1 - p))}, scale2d(${be(p)}, ${be(p)}, ${M}))`, (M) => ({ cx: A + (M.cx - A) * p, cy: S + (M.cy - S) * p, r: M.r * p }));
          }
          case "Sketch.reflect": {
            const p = typeof c[0] == "string" ? { axis: c[0], offset: 0 } : j(c[0]) ? c[0] : Y(), A = p.axis, S = O(p.offset ?? 0);
            if (A !== "x" && A !== "y")
              return x("sketch.reflect axis");
            const M = A === "y";
            return gt(w, (L) => M ? [2 * S - L[0], L[1]] : [L[0], 2 * S - L[1]], (L) => `move2d(${M ? be(2 * S) : 0}, ${M ? 0 : be(2 * S)}, scale2d(${M ? -1 : 1}, ${M ? 1 : -1}, ${L}))`, (L) => M ? { ...L, cx: 2 * S - L.cx } : { ...L, cy: 2 * S - L.cy });
          }
          case "Sketch.offset": {
            const p = O(c[0]), A = ce(c[1], ["corners"], "offset"), S = A.corners === void 0 ? "round" : A.corners;
            if (S !== "round" && S !== "sharp")
              return x("offset corners");
            if (p === 0)
              return w;
            if (w.circle) {
              w.circle.r + p <= 0 && C(d("The kernelCAD offset leaves nothing of the profile"));
              const M = { ...w.circle, r: w.circle.r + p };
              return new Ge([Tr(M.cx, M.cy, M.r, Ke.defaultSegments)], M);
            }
            return new Ge([], void 0, `offset2d(${be(p)}, ${S === "round" ? 1 : 0}, ${Ke.defaultSegments}, ${I(w)})`);
          }
          case "Sketch.union":
          case "Sketch.subtract":
          case "Sketch.intersect": {
            const p = c.flat();
            if (!p.length || !p.every((D) => D instanceof Ge))
              return x(`${v.slice(7)} of something other than sketches`);
            const A = (D) => D.circle && Math.hypot(D.circle.cx, D.circle.cy) < 1e-9 ? D.circle.r : 0, [S, M] = [w, p[0]].map(A), L = v === "Sketch.subtract" && p.length === 1 && M > 0 && S > M ? { outer: S, inner: M } : void 0;
            return new Ge([], void 0, `${v.slice(7)}2d(${[w, ...p].map(I).join(", ")})`, [], L);
          }
          case "Sketch.revolve": {
            const p = ce(c[0], ["angleDeg", "symmetric", "axis", "faceLabels"], "revolve"), A = p.angleDeg === void 0 ? 360 : O(p.angleDeg), S = `revolve(${I(w)}, ${be(A)}, ${Ke.defaultSegments})`;
            if (p.axis !== void 0) {
              const M = ce(p.axis, ["through", "direction"], "revolve axis"), [L, D] = W(M.through ?? [0, 0], 2), U = W(M.direction, 2), J = Math.hypot(U[0], U[1]);
              if (A !== 360 || J < 1e-12)
                return x("part turn about a given axis");
              const [X, de] = [U[0] / J, U[1] / J];
              if (w.expression || !w.contours.length)
                return x("revolve of a combined profile about a given axis");
              const ge = w.contours.flat().map(([me, Ie]) => (me - L) * de - (Ie - D) * X), ne = Math.min(...ge) < -1e-9 ? -1 : 1;
              return ne < 0 && Math.max(...ge) > 1e-9 ? x("revolve of a profile that crosses its axis") : ee(`affine([${[ne * de, 0, X, L, -ne * X, 0, de, D, 0, -ne, 0, 0].map(be).join(", ")}], revolve(affine2d(${[ne * de, -ne * X, -ne * (L * de - D * X), X, de, -(L * X + D * de)].map(be).join(", ")}, ${I(w)}), 360, ${Ke.defaultSegments}))`);
            }
            return ee(p.symmetric === !0 && A !== 360 ? `axisRotate([0, 0, 1], ${be(-A / 2)}, ${S})` : S);
          }
          case "Sketch.loft": {
            const p = Array.isArray(c[0]) ? c[0] : [c[0]], A = ce(c[1], ["spacing", "planes", "ruled", "startPoint", "endPoint", "twistCenter"], "loft"), S = A.spacing === void 0 ? 10 : O(A.spacing), M = [w, ...p];
            if (M.length === 2 && A.planes === void 0 && A.startPoint === void 0 && A.endPoint === void 0 && M.every((ke) => ke instanceof Ge && ke.ring)) {
              const [ke, xe] = M.map((De) => De.ring), Oe = (De, _e) => `frustum(${be(De)}, ${be(_e)}, ${be(S)})`;
              return ee(`move([0, 0, ${be(S / 2)}], subtract(${Oe(ke.outer, xe.outer)}, ${Oe(ke.inner, xe.inner)}))`);
            }
            if (!M.every((ke) => ke instanceof Ge && ke.contours.length === 1))
              return x("loft sections");
            let L = M.map(() => 0);
            const D = A.twistCenter === void 0 ? [0, 0] : W(A.twistCenter, 2), U = ([ke, xe], Oe) => {
              if (!Oe)
                return [ke, xe];
              const De = Oe * Math.PI / 180, _e = Math.cos(De), et = Math.sin(De), wt = ke - D[0], Lt = xe - D[1];
              return [D[0] + wt * _e - Lt * et, D[1] + wt * et + Lt * _e];
            };
            let J = "XY", X = M.map((ke, xe) => [0, 0, xe * S]);
            if (A.planes !== void 0) {
              const ke = z(A.planes).map((xe) => !j(xe) || !["XY", "YZ", "XZ"].includes(xe.plane) || Object.keys(xe).some((Oe) => !["plane", "origin", "rotationDeg"].includes(Oe)) ? x("loft plane options") : { plane: xe.plane, origin: xe.origin === void 0 ? [0, 0, 0] : W(xe.origin), turn: xe.rotationDeg === void 0 ? 0 : O(xe.rotationDeg) });
              if (ke.length === M.length ? L = ke.map((xe) => xe.turn) : ke.length === M.length - 1 && (L = [0, ...ke.map((xe) => xe.turn)]), new Set(ke.map((xe) => xe.plane)).size > 1)
                return x("loft through planes of different orientations");
              if (J = ke[0]?.plane ?? "XY", ke.length === M.length)
                X = ke.map((xe) => xe.origin);
              else if (ke.length === M.length - 1)
                X = [[0, 0, 0], ...ke.map((xe) => xe.origin)];
              else
                return x("loft plane count");
            }
            const de = (ke, xe, [Oe, De, _e]) => J === "XY" ? [ke + Oe, xe + De, _e] : J === "YZ" ? [ke + De, xe + _e, Oe] : [ke + Oe, xe + _e, -De], ge = (ke) => J === "XY" ? ke : J === "YZ" ? `axisRotate([1, 1, 1], 120, ${ke})` : `axisRotate([1, 0, 0], 90, ${ke})`;
            let ne = M.map((ke, xe) => ke.contours[0].map((Oe) => {
              const [De, _e] = U(Oe, L[xe]);
              return de(De, _e, X[xe]);
            }));
            const me = M.map((ke) => F.get(ke.contours[0]));
            let Ie = !1;
            const Se = M.map((ke) => !!ke.circle);
            if (me.some(Boolean) || Se.some(Boolean) && !Se.every(Boolean)) {
              const ke = ne.map((xe, Oe) => Se[Oe] ? [0] : me[Oe] ?? xe.map((De, _e) => _e));
              if (ke.every((xe) => xe.length === ke[0].length))
                ke[0].length > 1 && (ne = Ce(ne, ke), Ie = !0);
              else {
                const xe = fe(ne, ke);
                xe && (ne = Ce(xe.rings, xe.starts, xe.at, ne.map((Oe) => Oe.length)), Ie = !0);
              }
            }
            const Ae = A.ruled !== !0 && M.length > 2, Pe = ne.map((ke) => ke[0][2]), Fe = Pe.every((ke, xe) => xe === 0 || ke > Pe[xe - 1]) || Pe.every((ke, xe) => xe === 0 || ke < Pe[xe - 1]);
            if (A.startPoint !== void 0 || A.endPoint !== void 0 || !Fe) {
              if (Ae)
                return x("smooth loft with point ends or sections out of order");
              const ke = [A.startPoint, A.endPoint].map((xe) => {
                if (xe === void 0)
                  return;
                const [Oe, De, _e] = W(xe);
                return J === "XY" ? [Oe, De, _e] : J === "YZ" ? [De, _e, Oe] : [Oe, _e, -De];
              });
              return ee(ge(Ee(ne, ke[0], ke[1])));
            }
            if (Ie)
              return ee(ge(`${Ae ? "smoothLoft" : "loft"}([${ne.map((ke) => `[${ke.map((xe) => Xe(xe)).join(", ")}]`).join(", ")}])`));
            if (new Set(ne.map((ke) => ke.length)).size !== 1) {
              const ke = Gs(ne);
              return ke ? (ne = ke.map((xe) => xe.map((Oe) => [...Oe])), ee(ge(`${Ae ? "smoothLoft" : "loft"}([${ne.map((xe) => `[${xe.map((Oe) => Xe(Oe)).join(", ")}]`).join(", ")}])`))) : x("loft sections with different point counts that the polar rule cannot match");
            }
            const Ue = ne.map((ke) => ke.map((xe) => xe.map((Oe) => Number(be(Oe))))), Be = JSON.stringify(Cs(ne)) !== JSON.stringify(Cs(Ue));
            return ee(ge(`${Ae ? "smoothLoft" : "loft"}([${ne.map((ke) => `[${ke.map((xe) => Be ? `[${xe.map(zn).join(", ")}]` : Xe(xe)).join(", ")}]`).join(", ")}], {pairing: "closest"})`));
          }
        }
        return x(v.replace("Sketch.", "sketch."));
      }
      if (w instanceof Vt) {
        switch (v) {
          case "Shape.translate": {
            const p = Array.isArray(c[0]) ? W(c[0]) : [0, 1, 2].map((A) => O(c[A] ?? 0));
            return ee(`move(${Xe(p)}, ${w.source})`, w.color, void 0, w.frame && { min: w.frame.min.map((A, S) => A + p[S]), max: w.frame.max.map((A, S) => A + p[S]) });
          }
          case "Shape.rotate":
            return ye(w, W(c[0]), te(c[1]), c[2]);
          case "Shape.rotateX":
            return ye(w, [1, 0, 0], te(c[0]), c[1]);
          case "Shape.rotateY":
            return ye(w, [0, 1, 0], te(c[0]), c[1]);
          case "Shape.rotateZ":
            return ye(w, [0, 0, 1], te(c[0]), c[1]);
          case "Shape.alongAxis": {
            const p = W(c[0]), A = Math.hypot(...p);
            A < 1e-12 && C(d("Transform axis must be nonzero"));
            const [S, M, L] = p.map((D) => D / A);
            return L > 1 - 1e-12 ? w : L < -1 + 1e-12 ? ye(w, [1, 0, 0], 180) : ye(w, [-M, S, 0], Math.acos(L) * 180 / Math.PI);
          }
          case "Shape.scale": {
            const p = Array.isArray(c[0]) ? W(c[0]) : c.length >= 3 ? c.slice(0, 3).map(O) : Array(3).fill(O(c[0]));
            return p.every((A) => A === 1) ? w : ee(`scale(${Xe(p)}, ${w.source})`, w.color);
          }
          case "Shape.color":
            return typeof c[0] != "string" ? x("color value") : ee(w.source, c[0], w.op, w.frame);
          case "Shape.union":
          case "Shape.subtract":
          case "Shape.intersect": {
            const p = c.flat().map(ae);
            if (!p.length)
              return w;
            const A = v.slice(6);
            if (A === "intersect")
              return ee(`intersect(${[w, ...p].map((D) => D.source).join(", ")})`, w.color);
            const S = w.op?.kind === A ? w.op.items : [w.source], M = p.flatMap((D) => A === "union" && D.op?.kind === "union" ? D.op.items : [D.source]), L = [...S, ...M];
            return ee(`${A}(${L.join(", ")})`, w.color, { kind: A, items: L });
          }
          case "Shape.hole":
          case "Shape.holes":
          case "Shape.threadedHole": {
            const p = v.slice(6), A = Wo(w, c[0]), S = ["diameter", "depth", "name", "counterbore", "countersink", "drillPoint", "thread", "upToFace", "enabled"], M = ce(c[1], v === "Shape.hole" ? ["u", "v", "at", ...S] : v === "Shape.holes" ? ["positions", ...S] : ["u", "v", "spec", "depth", "name", "modeled"], p), L = p === "holes" ? "holes" : "hole", D = [`${L}${++E[L]}`, ...typeof M.name == "string" ? [M.name] : []];
            if (M.enabled === !1)
              return w;
            if (M.enabled !== void 0 && M.enabled !== !0)
              return x(`${p} option enabled`);
            const U = v === "Shape.holes" ? z(M.positions).map((De) => j(De) ? [O(De.u ?? 0), O(De.v ?? 0)] : x("holes position")) : [[O(M.u ?? 0), O(M.v ?? 0)]];
            let J;
            if (v === "Shape.threadedHole" || M.thread !== void 0 && M.thread !== !1) {
              const De = v === "Shape.threadedHole" ? /^M(\d+(?:\.\d+)?)(?:x(\d+(?:\.\d+)?))?$/.exec(String(M.spec)) : null, _e = j(M.thread) ? M.thread : Y();
              if (v === "Shape.threadedHole" && !De)
                return x(`thread ${String(M.spec)}`);
              if (M.modeled === !0 || _e.modeled === !0)
                return x("modelled thread in a hole");
              J = De ? Number(De[1]) : O(M.diameter);
              const et = Kc[`M${J}`]?.pitch, wt = De?.[2] ? Number(De[2]) : _e.pitch === void 0 ? et : O(_e.pitch);
              if (!wt)
                return x(`thread pitch of M${J}`);
              J -= 1.0825 * wt, l.add(d("Tapped holes are drilled to the thread’s minor diameter; the thread itself is not modelled"));
            } else
              J = O(M.diameter);
            J > 0 || C(d("Expected a positive kernelCAD hole diameter"));
            const X = M.upToFace === void 0 && (M.depth === void 0 || M.depth === "through"), de = X || M.upToFace !== void 0 ? void 0 : O(M.depth);
            de !== void 0 && !(de > 0) && C(d("Expected a positive kernelCAD hole depth"));
            const ge = { diameter: J };
            if (M.counterbore !== void 0) {
              const De = ce(M.counterbore, ["diameter", "depth"], "counterbore"), _e = O(De.diameter), et = O(De.depth);
              _e > J && et > 0 || C(d("A kernelCAD counterbore must be wider than its hole")), ge.counterbore = { diameter: _e, depth: et };
            }
            if (M.countersink !== void 0) {
              const De = ce(M.countersink, ["diameter", "angleDeg"], "countersink"), _e = O(De.diameter), et = Math.tan(O(De.angleDeg ?? 90) * Math.PI / 360);
              _e > J && et > 0 || C(d("A kernelCAD countersink must be wider than its hole")), ge.countersink = { diameter: _e, slope: et };
            }
            if (M.drillPoint !== void 0 && M.drillPoint !== !1) {
              de === void 0 && C(d("A kernelCAD drill point needs a numeric depth"));
              const De = M.drillPoint === !0 ? Y() : ce(M.drillPoint, ["angleDeg"], "drillPoint");
              ge.tip = J / 2 / Math.tan(O(De.angleDeg ?? 118) * Math.PI / 360);
            }
            if (Yo(w, p, c[0], !!A && M.at === void 0 && M.upToFace === void 0)) {
              const De = M.at === void 0 ? void 0 : j(M.at) ? (() => {
                const _e = ce(M.at, ["angleDeg", "z"], "hole at");
                return { angle: O(_e.angleDeg), z: O(_e.z) };
              })() : W(M.at);
              return Xo(w, { face: Mt(c[0], p), owners: D, hole: ge, ...De ? { at: De } : { positions: U }, ...de !== void 0 ? { depth: de } : {}, ...M.upToFace === void 0 ? {} : { upTo: Mt(M.upToFace, p) } });
            }
            const { frame: ne, n: me, sign: Ie, ua: Se, va: Ae } = A, Pe = ne.max[me] - ne.min[me], Fe = de ?? Pe, Ue = Math.min(Fe, Pe), Be = lu(ge, Ue, 1, Fe >= Pe ? 1 : 0), ke = [0, 0, 0];
            ke[me] = -Ie;
            const xe = U.flatMap(([De, _e]) => {
              const et = [0, 0, 0];
              et[Se] = (ne.min[Se] + ne.max[Se]) / 2 + De, et[Ae] = (ne.min[Ae] + ne.max[Ae]) / 2 + _e, et[me] = Ie > 0 ? ne.max[me] : ne.min[me], (et[Se] < ne.min[Se] || et[Se] > ne.max[Se] || et[Ae] < ne.min[Ae] || et[Ae] > ne.max[Ae]) && C(d("kernelCAD hole centre lies off its face"));
              const wt = Be.map((Lt) => `move(${Xe(et)}, ${Zo(me, Ie, Lt)})`);
              return u.push({ origin: wt[0], labels: uu(ge, D, et, ke, Ue, Fe >= Pe) }), wt;
            }), Oe = [...w.op?.kind === "subtract" ? w.op.items : [w.source], ...xe];
            return ee(`subtract(${Oe.join(", ")})`, w.color, { kind: "subtract", items: Oe }, ne);
          }
          case "Shape.cutout":
          case "Shape.pad": {
            const p = v === "Shape.pad", A = v.slice(6), S = c[0], M = ce(c[1], ["face", "depth", "name", "enabled", "upToFace"], A);
            if (!(S instanceof Ge))
              return x(`${A} of something other than a closed profile`);
            const L = p ? [] : [`cutout${++E.cutout}`, ...typeof M.name == "string" ? [M.name] : []];
            if (M.enabled === !1)
              return w;
            if (M.enabled !== void 0 && M.enabled !== !0)
              return x(`${A} option enabled`);
            const D = Wo(w, M.face), U = !p && M.upToFace === void 0 && (M.depth === void 0 || M.depth === "through"), J = U || M.upToFace !== void 0 ? void 0 : O(M.depth);
            if (J !== void 0 && !(J > 0) && C(d("Expected a positive kernelCAD hole depth")), Yo(w, A, M.face, !!D && M.upToFace === void 0))
              return Xo(w, { face: Mt(M.face, A), owners: L, profile: I(S), outlines: S.expression ? [] : S.contours, ...p ? { pad: p } : {}, ...J !== void 0 ? { depth: J } : {}, ...M.upToFace === void 0 ? {} : { upTo: Mt(M.upToFace, A) } });
            const { frame: X, n: de, sign: ge, ua: ne, va: me } = D, Ie = X.max[de] - X.min[de], Se = J ?? Ie + 1, Ae = [0, 0, 0];
            Ae[ne] = (X.min[ne] + X.max[ne]) / 2, Ae[me] = (X.min[me] + X.max[me]) / 2, Ae[de] = ge > 0 ? X.max[de] : X.min[de];
            const Pe = `extrudeProfile(${be(Se + (p ? 0.01 : 1))}, ${I(S)})`, Fe = `move(${Xe(Ae)}, ${Zo(de, ge, `move(${Xe([0, 0, p ? -0.01 : -Se])}, ${Pe})`)})`;
            if (p)
              return ee(`union(${[...w.op?.kind === "union" ? w.op.items : [w.source], Fe].join(", ")})`, w.color);
            const Ue = [0, 0, 0];
            Ue[de] = ge;
            const { u: Be } = du(Ue), ke = [Ue[1] * Be[2] - Ue[2] * Be[1], Ue[2] * Be[0] - Ue[0] * Be[2], Ue[0] * Be[1] - Ue[1] * Be[0]];
            S.expression || u.push({ origin: Fe, labels: fu(L, S.contours, Ae, Be, ke, Ue.map((Oe) => -Oe), Math.min(Se, Ie), Se >= Ie) });
            const xe = [...w.op?.kind === "subtract" ? w.op.items : [w.source], Fe];
            return ee(`subtract(${xe.join(", ")})`, w.color, { kind: "subtract", items: xe }, X);
          }
          case "Shape.fillet":
          case "Shape.chamfer":
          case "Shape.shell":
          case "Shape.draft":
            return n.features ? ja(w, v.slice(6), c) : x(v.replace("Shape.", "shape."));
          case "Shape.bend":
            return n.features ? Da(w, c) : x("shape.bend");
          case "Shape.flattenPattern":
            return x("shape.flattenPattern (leave it out: sheetmetal flat unfolds the converted part)");
          case "Shape.finish": {
            const p = j(c[1]) ? c[1] : Y();
            return l.add(d`Ignored kernelCAD metadata ${v.slice(6)}()`), typeof p.color == "string" ? ee(w.source, p.color, w.op, w.frame) : w;
          }
          case "Shape.mirror":
            return ee(`union(${w.source}, ${rt(w, He(c[0], "mirror"))})`, w.color);
          case "Shape.reflect":
            return ee(rt(w, He(c[0], "reflect")), w.color);
          case "Shape.patternLinear":
          case "Shape.patternGrid":
          case "Shape.patternCircular": {
            const p = [], A = (L) => p.push(L.every((D) => D === 0) ? w.source : `move(${Xe(L)}, ${w.source})`), S = (L) => {
              const D = O(L);
              return (!Number.isInteger(D) || D < 1) && C(d("Expected a whole kernelCAD pattern count")), D;
            }, M = (L) => {
              const D = ce(L, ["count", "direction", "spacing"], "pattern"), U = W(D.direction), J = O(D.spacing);
              return { n: S(D.count), step: U.map((X) => X * J) };
            };
            if (v === "Shape.patternLinear") {
              const { n: L, step: D } = M(c[0]);
              for (let U = 0; U < L; U++)
                A(D.map((J) => J * U));
            } else if (v === "Shape.patternGrid") {
              const L = ce(c[0], ["x", "y"], "patternGrid"), D = M(L.x), U = M(L.y);
              for (let J = 0; J < D.n; J++)
                for (let X = 0; X < U.n; X++)
                  A(D.step.map((de, ge) => de * J + U.step[ge] * X));
            } else {
              const L = ce(c[0], ["count", "axis", "angleDeg", "pivot"], "patternCircular"), D = S(L.count), U = { X: [1, 0, 0], Y: [0, 1, 0], Z: [0, 0, 1], "-X": [-1, 0, 0], "-Y": [0, -1, 0], "-Z": [0, 0, -1] }, J = typeof L.axis == "string" ? U[L.axis] ?? x("pattern axis") : W(L.axis), X = O(L.angleDeg ?? 360);
              for (let de = 0; de < D; de++)
                p.push(de ? ye(w, J, X / D * de, L.pivot).source : w.source);
            }
            return p.length === 1 ? w : ee(`union(${p.join(", ")})`, w.color, { kind: "union", items: p });
          }
          // The half space of a plane as a block far larger than any part within the CAD Script limits.
          case "Shape.splitByPlane": {
            const p = W(c[0]), A = Math.hypot(...p), S = O(c[1]);
            A < 1e-12 && C(d("Transform axis must be nonzero"));
            const M = p.map((J) => J / A), L = 2e4, D = ee(`move([0, 0, ${L / 2}], box(${L}, ${L}, ${L}))`), U = `move(${Xe(M.map((J) => J * S / A))}, ${nt(new tt("Shape.alongAxis", D), [M]).source})`;
            return [ee(`intersect(${w.source}, ${U})`, w.color), ee(`subtract(${w.source}, ${U})`, w.color)];
          }
          case "Shape.split": {
            const p = ae(c[0]), A = ce(c[1], ["keep"], "split");
            return A.keep === "intersection" ? ee(`intersect(${w.source}, ${p.source})`, w.color) : A.keep === "a_only" ? ee(`subtract(${w.source}, ${p.source})`, w.color) : A.keep === "b_only" ? ee(`subtract(${p.source}, ${w.source})`, p.color) : x("shape.split that keeps all parts");
          }
          case "Shape.recenter": {
            const p = ce(c[0], ["x", "y", "z"], "recenter"), A = gn(w, "shape.recenter");
            return nt(new tt("Shape.translate", w), ["x", "y", "z"].map((S, M) => p[S] === !1 ? 0 : -(A.min[M] + A.max[M]) / 2));
          }
          case "Shape.seatOnFloor": {
            const p = ce(c[0], ["center"], "seatOnFloor"), A = gn(w, "shape.seatOnFloor"), S = p.center !== !1;
            return nt(new tt("Shape.translate", w), [S ? -(A.min[0] + A.max[0]) / 2 : 0, S ? -(A.min[1] + A.max[1]) / 2 : 0, -A.min[2]]);
          }
          case "Shape.boundingBox": {
            if (ce(c[0], ["exact"], "boundingBox").exact !== !0)
              return x("shape.boundingBox without { exact: true } (padded kernel bounds)");
            if ($n.test(w.source))
              return x("shape.boundingBox after a fillet, chamfer, shell or draft");
            let A;
            try {
              A = Kt({ version: pr, language: "brickwright-cad-script", parameters: {}, source: ro(w.source) }).shape;
            } catch {
              return x("shape.boundingBox of a part over the CAD Script limits");
            }
            const S = zs(A), M = (U, J, X) => U === void 0 ? new ln(J, X) : Number(be(U)), L = (U) => S.min.map((J, X) => J === void 0 || S.max[X] === void 0 ? new ln(-1 / 0, 1 / 0) : Number(be(U(J, S.max[X])))), D = Y();
            return D.min = S.min.map((U, J) => M(U, S.limit.min[J], 1 / 0)), D.max = S.max.map((U, J) => M(U, -1 / 0, S.limit.max[J])), D.size = L((U, J) => J - U), D.center = L((U, J) => (U + J) / 2), D;
          }
          case "Shape.name":
          case "Shape.label":
          case "Shape.material":
          case "Shape.tag":
          case "Shape.datum":
          case "Shape.tolerance":
          case "Shape.dimension":
            return l.add(d`Ignored kernelCAD metadata ${v.slice(6)}()`), w;
        }
        return x(v.replace("Shape.", "shape."));
      }
      if (w instanceof Bn) {
        switch (v) {
          case "Assembly.part": {
            const p = c[0];
            if (typeof p != "string")
              return x("part name");
            const A = c[1] instanceof Un ? nt(c[1], []) : c[1];
            if (A instanceof Bn)
              return x("nested assembly");
            if (j(c[2]) && c[2].connect !== void 0)
              return x("assembly part option connect");
            const S = j(c[2]) && c[2].at !== void 0 ? nt(new tt("Shape.translate", ae(A)), [W(c[2].at)]) : ae(A);
            return w.parts.push({ name: p, shape: S }), w;
          }
          case "Assembly.model":
            return w;
          // Connectors only name frames for mates; a mate at pose 0 is the as-built placement, so both
          // leave the converted geometry unchanged. Another pose would move parts and is refused.
          case "Assembly.connector":
            return l.add(d`Ignored kernelCAD assembly ${v.slice(9)}(); parts keep their authored placement`), w;
          case "Assembly.mate": {
            const p = c.find(j);
            if (p && p.pose !== void 0 && O(p.pose) !== 0)
              return x("assembly.mate with a nonzero pose");
          }
          // falls through
          case "Assembly.place":
            return l.add(d`Ignored kernelCAD assembly ${v.slice(9)}(); parts keep their authored placement`), w;
        }
        return x(v.replace("Assembly.", "assembly."));
      }
      if (Array.isArray(w)) {
        const p = w, A = c[0];
        switch (v) {
          case "array.push":
            return re([...p, ...c]), p.push(...c), p.length;
          case "array.concat":
            return re(p.concat(...c.map((S) => Array.isArray(S) ? S : [S])));
          case "array.slice":
            return p.slice(c[0] === void 0 ? 0 : O(c[0]), c[1] === void 0 ? void 0 : O(c[1]));
          case "array.map":
            return p.map((S, M) => nt(A, [S, M, p]));
          case "array.flatMap":
            return re(p.flatMap((S, M) => {
              const L = nt(A, [S, M, p]);
              return Array.isArray(L) ? L : [L];
            }));
          case "array.forEach":
            p.forEach((S, M) => nt(A, [S, M, p]));
            return;
          case "array.filter":
            return p.filter((S, M) => nt(A, [S, M, p]));
          case "array.some":
            return p.some((S, M) => nt(A, [S, M, p]));
          case "array.every":
            return p.every((S, M) => nt(A, [S, M, p]));
          case "array.find":
            return p.find((S, M) => nt(A, [S, M, p]));
          case "array.findIndex":
            return p.findIndex((S, M) => nt(A, [S, M, p]));
          case "array.splice": {
            const S = O(c[0]), M = c.length > 1 ? O(c[1]) : p.length;
            return re([...p, ...c.slice(2)]), p.splice(S, M, ...c.slice(2));
          }
          case "array.reduce": {
            let S = c.length > 1 ? c[1] : p[0];
            for (let M = c.length > 1 ? 0 : 1; M < p.length; M++)
              S = nt(A, [S, p[M], M, p]);
            return S;
          }
          case "array.includes":
            return p.includes(c[0]);
          case "array.indexOf":
            return p.indexOf(c[0]);
          case "array.join":
            return p.map(String).join(c[0] === void 0 ? "," : String(c[0]));
          case "array.flat":
            return re(p.flat());
          case "array.reverse":
            return p.reverse();
          case "array.at":
            return p.at(O(c[0]));
          case "array.fill":
            return p.fill(c[0]);
          case "array.entries":
            return p.map((S, M) => [M, S]);
          case "array.unshift":
            return re([...c, ...p]), p.unshift(...c), p.length;
          case "array.sort":
            return A === void 0 ? !p.every((S) => typeof S == "number") && !p.every((S) => typeof S == "string") ? x("sort without comparator") : p.sort() : p.sort((S, M) => O(nt(A, [S, M])));
        }
      }
      if (typeof w == "string") {
        const p = w;
        switch (v) {
          case "string.startsWith":
            return p.startsWith(String(c[0]));
          case "string.endsWith":
            return p.endsWith(String(c[0]));
          case "string.includes":
            return p.includes(String(c[0]));
          case "string.toUpperCase":
            return p.toUpperCase();
          case "string.toLowerCase":
            return p.toLowerCase();
          case "string.trim":
            return p.trim();
          case "string.slice":
            return p.slice(c[0] === void 0 ? 0 : O(c[0]), c[1] === void 0 ? void 0 : O(c[1]));
          case "string.padStart":
            return p.padStart(O(c[0]), c[1] === void 0 ? " " : String(c[1]));
          case "string.split":
            return p.split(String(c[0]));
          case "string.replace":
          case "string.replaceAll":
            return typeof c[0] != "string" || typeof c[1] != "string" ? x(`${v} with a non-string pattern or replacement`) : v === "string.replace" ? p.replace(c[0], c[1]) : p.replaceAll(c[0], c[1]);
        }
      }
      if (v === "number.toFixed")
        return O(w).toFixed(c[0] === void 0 ? 0 : O(c[0]));
      if (typeof w == "number" && v.startsWith("number.")) {
        const p = w, A = () => O(c[0]);
        switch (v) {
          case "number.add":
            return p + A();
          case "number.subtract":
            return p - A();
          case "number.multiply":
            return p * A();
          case "number.divide":
            return p / A();
          case "number.negate":
            return -p;
          case "number.abs":
            return Math.abs(p);
          case "number.min":
            return Math.min(p, A());
          case "number.max":
            return Math.max(p, A());
          case "number.clamp":
            return Math.max(A(), Math.min(O(c[1]), p));
        }
      }
      if (w instanceof Qr && v === "pattern.test") {
        const p = String(c[0]);
        return p.length > 256 ? x("long regular-expression subject") : w.regex.test(p);
      }
      if (w instanceof eo) {
        const p = w.map, A = (S) => typeof S != "string" && typeof S != "number" ? x("Map key") : S;
        switch (v) {
          case "map.get":
            return p.get(A(c[0]));
          case "map.has":
            return p.has(A(c[0]));
          case "map.set":
            return p.size >= Ke.arrayItems && C(d("kernelCAD array limit exceeded"), void 0, "resource-limit"), p.set(A(c[0]), c[1]), w;
          case "map.keys":
            return [...p.keys()];
          case "map.values":
            return [...p.values()];
          case "map.entries":
            return [...p.entries()].map(([S, M]) => [S, M]);
          case "map.forEach":
            p.forEach((S, M) => nt(c[0], [S, M]));
            return;
        }
      }
      return x(v);
    } finally {
      r--;
    }
  }
  const Rr = ve(P.body, f), Ho = typeof m?.license == "string" ? m.license : n.ownWork ? "" : "CC-BY-4.0", yn = (a) => typeof a == "string" && a.trim() ? a : void 0, Lr = Ho ? To(Ho, yn(m?.title) ?? yn(m?.name) ?? d("kernelCAD script"), n) : void 0, Ta = P.body.at(-1), It = Rr instanceof no ? Rr.value : !Rr && Ta?.type === "ExpressionStatement" && i instanceof Vt ? i : void 0, Qo = (Array.isArray(It) && It.length && It.every((a) => a instanceof Vt) ? It.map((a, c) => ({ name: `part ${c + 1}`, shape: a })) : j(It) && Object.keys(It).length && Object.values(It).every((a) => a instanceof Vt) ? Object.entries(It).map(([a, c]) => ({ name: a, shape: c })) : void 0) ?? (It instanceof Bn ? It.parts : It instanceof Vt ? [{ name: typeof m?.name == "string" ? m.name : "model", shape: It }] : C(d("kernelCAD source must return a shape or an assembly model"))), Fr = [], _r = [], es = [], Br = Qo.some((a) => $n.test(a.shape.source));
  for (const a of Qo) {
    if (Br && es.push({ name: a.name, ...a.shape.color ? { color: a.shape.color } : {}, expression: a.shape.source }), $n.test(a.shape.source))
      continue;
    const c = { version: pr, language: "brickwright-cad-script", parameters: {}, source: ro(a.shape.source) };
    try {
      Kt(c).usesLoft || (c.version = 1), Fr.push({ name: a.name, ...a.shape.color ? { color: a.shape.color } : {}, program: c });
    } catch (v) {
      _r.push({ name: a.name, reason: v instanceof Error ? v.message : String(v) });
    }
  }
  !Fr.length && !Br && C(d`No kernelCAD part fits the CAD Script limits: ${_r[0]?.reason ?? ""}`, void 0, "resource-limit");
  const wn = (a) => typeof a == "string" ? a : void 0;
  return { ...wn(m?.name) ? { name: wn(m?.name) } : {}, ...wn(m?.title) ? { title: wn(m?.title) } : {}, ...wn(m?.description) ? { description: wn(m?.description) } : {}, license: Lr?.id ?? "", ...Lr ? { terms: Lr } : {}, ...yn(m?.author) ? { author: yn(m?.author) } : {}, .../^https:\/\/\S+$/.test(yn(m?.source) ?? "") ? { sourceUrl: yn(m?.source) } : {}, parts: Fr, skippedParts: _r, warnings: [...l], parameters: { ...b }, ...Br ? { features: h, featureParts: es, labels: { births: u, aliases: y, ids: $ } } : {} };
}
const Mu = (e) => typeof e == "string" && /^#[0-9a-fA-F]{6}$/.test(e);
function Su(e, t, n = {}) {
  const o = {}, r = new Map(e.params.map((i) => [i.name, i])), s = (i, l) => {
    const h = r.get(i);
    h && (h.type === "number" && typeof l == "number" && Number.isFinite(l) ? o[i] = Math.min(h.max, Math.max(h.min, l)) : h.type === "color" && Mu(l) ? o[i] = l.toLowerCase() : (h.type === "choice" && typeof l == "string" && h.choices.includes(l) || h.type === "boolean" && typeof l == "boolean") && (o[i] = l));
  };
  for (const i of e.params)
    o[i.name] = i.default;
  if (t !== void 0) {
    const i = e.presets[t];
    if (!i)
      throw new Error(d`Unknown preset ${t}`);
    for (const [l, h] of Object.entries(i))
      s(l, h);
  }
  for (const [i, l] of Object.entries(n))
    s(i, l);
  return o;
}
async function Eu(e, t) {
  if (await jn(new TextEncoder().encode(e.script)) !== e.scriptSha256)
    throw new Error(d("Model catalog file does not match its SHA-256"));
  const n = vu(e.script, t);
  if (n.license !== "CC0-1.0")
    throw new Error(d`kernelCAD content licence ${n.license} is not accepted; only CC0-1.0 and MIT models can be imported`);
  return n;
}
function Au(e, t, n) {
  const { commit: o, committedOn: r, repository: s } = e.source, i = e.kits.find((h) => h.id === t.kit), l = `${s}/blob/${o}/${n.path}`;
  return {
    id: `kcad-${t.kit}-${t.id}`.slice(0, 96),
    version: `${s.split("/").pop()}@${o.slice(0, 12)}`,
    title: t.title,
    author: "CrispCAD kernel lab catalog contributors",
    sourceUrl: l,
    sourceRevision: { repositoryUrl: s, commit: o },
    licence: {
      spdx: "CC0-1.0",
      scope: "asset",
      attribution: `“${t.title}” (${i?.title ?? t.kit} kit) from the CrispCAD kernel lab model catalog, ${n.path} at ${o}. Dedicated to the public domain under CC0-1.0, as declared by the model's meta().`,
      evidenceUrl: l,
      capturedOn: r,
      review: "accepted",
      reviewer: "Catalog build licence gate (scripts/build-kcad-catalog.mjs): the lab index and meta() declare CC0-1.0"
    },
    original: { url: l, format: "kcad-ts", sha256: n.sourceSha256, bytes: n.sourceBytes },
    derivatives: [],
    modificationNotes: "TypeScript annotations and comments stripped when the catalog was built; the script is converted by the bounded interpreter to editable CAD Script (an evaluated snapshot at the chosen parameters), one code body per assembly part.",
    conversion: { sourceUnits: "mm", unitAssumption: "Catalog models are authored in millimetres with Z up.", sourceUpAxis: "Z", toMillimetresZUp: [1, 0, 0, 0, 0, 1, 0, 0, 0, 0, 1, 0, 0, 0, 0, 1] }
  };
}
const ei = "#76b7ce", ti = (e) => {
  if (!e)
    return ei;
  const t = /^#([0-9a-f])([0-9a-f])([0-9a-f])$/i.exec(e);
  return t ? `#${t[1]}${t[1]}${t[2]}${t[2]}${t[3]}${t[3]}`.toLowerCase() : /^#[0-9a-f]{6}$/i.test(e) ? e.toLowerCase() : ei;
};
function Cu(e, t, n = {}) {
  const o = Me(), r = {}, s = [];
  if (e.features && !n.built)
    throw new Error(d("This kernelCAD script uses fillets, chamfers, shells or drafts, which need the exact kernel."));
  let i = n.provenance ? n.provenance.asset.licence.review === "declared" ? Zn : 5 : 4;
  const l = (u) => {
    u.version === 2 && (i = Math.max(i, 42)), Vi(u) && (i = Math.max(i, 43)), qi(u) && (i = Math.max(i, 46));
  }, h = (u, y) => y === 1 ? t : `${t} · ${u}`;
  for (const u of n.built ?? []) {
    i = Math.max(i, Ii, ...Object.values(u.nodes).some((y) => y.kind === "exact-feature" && Gc(y.edges)) ? [po] : [], ...Object.values(u.nodes).some((y) => y.kind === "exact-feature" && Oi(y)) || wi({ nodes: u.nodes }) ? [kr] : [], ...Object.values(u.nodes).some((y) => y.kind === "exact-feature" && ji(y)) ? [Ci] : []);
    for (const [y, $] of Object.entries(u.nodes)) {
      const E = y === u.root, C = { ...$, ...E ? { name: h(u.name, n.built.length), color: ti(u.color) } : {}, ...n.provenance ? { provenance: [o] } : {} };
      C.kind === "code" && l(C.program), r[y] = C;
    }
    s.push(u.root);
  }
  for (const u of n.built ? [] : e.parts) {
    const y = Me(), $ = n.header ? { ...u.program, source: `${n.header}${u.program.source}` } : u.program;
    l($), r[y] = { id: y, kind: "code", program: $, name: h(u.name, e.parts.length), color: ti(u.color), transform: ot(), ...n.provenance ? { provenance: [o] } : {} }, s.push(y);
  }
  return {
    format: "brickwright-cad",
    id: Me(),
    version: i,
    title: t,
    units: "mm",
    roots: s,
    nodes: r,
    ...n.provenance ? { provenance: { version: 1, records: [{ id: o, ...n.provenance }] } } : {}
  };
}
const fa = 8 * 1024 * 1024, ur = (e) => !!e && typeof e == "object" && !Array.isArray(e);
function Iu(e, t, n = {}) {
  const o = (C) => new Error(d`The credits in this 3MF (Metadata/attribution.json) are damaged: ${C}. Nothing was imported, so that no credit is lost.`);
  if (e.byteLength > fa)
    throw o(d("too large"));
  let r;
  try {
    r = JSON.parse(new TextDecoder("utf-8", { fatal: !0 }).decode(e));
  } catch {
    throw o(d("not readable JSON"));
  }
  if (!ur(r) || r.format !== "brickwright-model-attribution")
    return;
  if (r.version !== 1 || !Array.isArray(r.records) || !r.records.length || r.records.length > 1e3)
    throw o(d("unknown version or no records"));
  let s;
  try {
    const C = r.records.map((x) => ur(x) ? x.id : void 0);
    Hc({ version: Zn, nodes: { body: { provenance: C } }, provenance: { version: 1, records: r.records } }), s = structuredClone(r.records);
  } catch (C) {
    throw o(C instanceof Error ? C.message.slice(0, 300) : String(C));
  }
  const i = [];
  for (const { asset: C } of s) {
    const x = To(C.licence.spdx, C.title, { nonCommercial: !0 });
    x.nonCommercial && i.push(`${C.title} (${x.id})`), C.licence.review = "declared", C.licence.reviewer = "Stated by the imported 3MF; not verified again";
  }
  if (i.length && !n.nonCommercial)
    throw new Do([...new Set(i)], "import");
  const l = new Set(s.map((C) => C.id)), h = [...l], u = ur(r.output) ? r.output : {}, y = u.sha256 !== t, $ = /* @__PURE__ */ new Map();
  let E = !y && Array.isArray(r.objects);
  if (E)
    for (const C of r.objects) {
      if (!ur(C) || !Number.isSafeInteger(C.object) || !Array.isArray(C.provenanceIds) || !C.provenanceIds.every((x) => typeof x == "string" && l.has(x))) {
        E = !1;
        break;
      }
      $.set(String(C.object), [...new Set(C.provenanceIds)]);
    }
  return { records: s, changed: y, recordsOf: (C) => E ? $.get(C) ?? h : h };
}
function ju(e) {
  e = e.filter((s) => !s.reference && !s.hole);
  const t = e.reduce((s, i) => s + i.indices.length / 3, 0);
  if (!t)
    throw new Error(d("The design has no solid triangles to export"));
  const n = new Uint8Array(84 + t * 50), o = new DataView(n.buffer);
  n.set(new TextEncoder().encode("Brickwright CAD | millimetres")), o.setUint32(80, t, !0);
  let r = 84;
  for (const s of e)
    for (let i = 0; i < s.indices.length; i += 3) {
      const l = [0, 1, 2].map((E) => Array.from(s.positions.subarray(s.indices[i + E] * 3, s.indices[i + E] * 3 + 3))), h = l[1].map((E, C) => E - l[0][C]), u = l[2].map((E, C) => E - l[0][C]), y = [h[1] * u[2] - h[2] * u[1], h[2] * u[0] - h[0] * u[2], h[0] * u[1] - h[1] * u[0]], $ = Math.hypot(...y) || 1;
      [...y.map((E) => E / $), ...l.flat()].forEach((E, C) => o.setFloat32(r + C * 4, E, !0)), r += 50;
    }
  return n;
}
function da(e) {
  if (e.byteLength > 16 * 1024 * 1024)
    throw new Error(d("STL exceeds 16 MiB"));
  const t = new DataView(e.buffer, e.byteOffset, e.byteLength), n = [], o = e.length >= 84 ? t.getUint32(80, !0) : 0;
  if (o && e.length === 84 + o * 50)
    for (let s = 0; s < o; s++)
      for (let i = 0; i < 9; i++)
        n.push(t.getFloat32(84 + s * 50 + 12 + i * 4, !0));
  else {
    const s = new TextDecoder().decode(e);
    if (!/^\s*solid\b/i.test(s) || !/endsolid/i.test(s))
      throw new Error(d("Not a valid binary or ASCII STL"));
    const i = [...s.matchAll(/\bvertex\s+([^\s]+)\s+([^\s]+)\s+([^\s]+)/gi)];
    for (const l of i)
      n.push(Number(l[1]), Number(l[2]), Number(l[3]));
  }
  if (n.length < 36 || n.length % 9 || n.length > 75e4 || n.some((s) => !Number.isFinite(s) || Math.abs(s) > 1e6))
    throw new Error(d("STL has invalid or excessive triangle data"));
  const r = ha(n);
  return { positions: n, indices: Array.from({ length: n.length / 3 }, (s, i) => i), ...r ? { reoriented: r } : {} };
}
function ha(e) {
  const t = e.length / 9, n = (N) => `${e[3 * N]},${e[3 * N + 1]},${e[3 * N + 2]}`, o = /* @__PURE__ */ new Map(), r = (N) => {
    const P = n(N);
    let q = o.get(P);
    return q === void 0 && (q = o.size, o.set(P, q)), q;
  }, s = Array.from({ length: t }, (N, P) => [r(3 * P), r(3 * P + 1), r(3 * P + 2)]), i = Array.from({ length: o.size }, (N, P) => P), l = (N) => {
    for (; i[N] !== N; )
      N = i[N] = i[i[N]];
    return N;
  };
  for (const [N, P, q] of s)
    i[l(P)] = l(N), i[l(q)] = l(N);
  const h = /* @__PURE__ */ new Map();
  if (s.forEach(([N], P) => {
    const q = l(N), Y = h.get(q);
    Y ? Y.push(P) : h.set(q, [P]);
  }), h.size < 2)
    return 0;
  const u = (N, P) => [e[9 * N + 3 * P], e[9 * N + 3 * P + 1], e[9 * N + 3 * P + 2]], y = (N) => {
    const P = /* @__PURE__ */ new Map();
    for (const q of N)
      for (let Y = 0; Y < 3; Y++) {
        const j = s[q][Y], O = s[q][(Y + 1) % 3], Q = j < O ? `${j}|${O}` : `${O}|${j}`;
        P.set(Q, (P.get(Q) ?? 0) + 1);
      }
    return [...P.values()].every((q) => q === 2);
  }, $ = (N) => {
    let P = 0;
    for (const q of N) {
      const [Y, j, O] = [0, 1, 2].map((Q) => u(q, Q));
      P += Y[0] * (j[1] * O[2] - j[2] * O[1]) - Y[1] * (j[0] * O[2] - j[2] * O[0]) + Y[2] * (j[0] * O[1] - j[1] * O[0]);
    }
    return P / 6;
  }, E = [0.8017837, 0.5345225, 0.2672612], C = (N, P) => {
    let q = 0;
    for (const Y of P) {
      const [j, O, Q] = [0, 1, 2].map((g) => u(Y, g)), ie = [O[0] - j[0], O[1] - j[1], O[2] - j[2]], le = [Q[0] - j[0], Q[1] - j[1], Q[2] - j[2]], z = [E[1] * le[2] - E[2] * le[1], E[2] * le[0] - E[0] * le[2], E[0] * le[1] - E[1] * le[0]], W = ie[0] * z[0] + ie[1] * z[1] + ie[2] * z[2];
      if (Math.abs(W) < 1e-12)
        continue;
      const re = [N[0] - j[0], N[1] - j[1], N[2] - j[2]], ee = (re[0] * z[0] + re[1] * z[1] + re[2] * z[2]) / W;
      if (ee < 0 || ee > 1)
        continue;
      const ae = [re[1] * ie[2] - re[2] * ie[1], re[2] * ie[0] - re[0] * ie[2], re[0] * ie[1] - re[1] * ie[0]], ce = (E[0] * ae[0] + E[1] * ae[1] + E[2] * ae[2]) / W;
      ce < 0 || ee + ce > 1 || (le[0] * ae[0] + le[1] * ae[1] + le[2] * ae[2]) / W > 1e-9 && q++;
    }
    return q % 2 === 1;
  }, x = [...h.values()].filter(y);
  let V = 0;
  for (const N of x) {
    const P = u(N[0], 0), q = x.filter((Y) => Y !== N && C(P, Y)).length;
    if ($(N) > 0 != (q % 2 === 0)) {
      for (const Y of N)
        for (let j = 0; j < 3; j++) {
          const O = 9 * Y + 3 + j, Q = 9 * Y + 6 + j;
          [e[O], e[Q]] = [e[Q], e[O]];
        }
      V++;
    }
  }
  return V;
}
const ni = (e) => e.replace(/[<>&"']/g, (t) => ({ "<": "&lt;", ">": "&gt;", "&": "&amp;", '"': "&quot;", "'": "&apos;" })[t]), ri = (e) => /^#[0-9a-f]{6}$/i.test(e) ? e.toUpperCase() : "#CCCCCC";
function pa(e, t = []) {
  if (e = e.filter((i) => !i.reference && !i.hole && i.indices.length > 0), !e.some((i) => i.indices.length))
    throw new Error(d("The design has no solid triangles to export"));
  const n = [...new Set(e.map((i) => ri(i.color)))], r = `<basematerials id="1">${n.map((i) => `<base name="${i}" displaycolor="${i}"/>`).join("")}</basematerials>` + e.map((i, l) => `<object id="${l + 2}" type="model" name="${ni(i.name)}" pid="1" pindex="${n.indexOf(ri(i.color))}"><mesh><vertices>${Array.from({ length: i.positions.length / 3 }, (h, u) => `<vertex x="${i.positions[u * 3]}" y="${i.positions[u * 3 + 1]}" z="${i.positions[u * 3 + 2]}"/>`).join("")}</vertices><triangles>${Array.from({ length: i.indices.length / 3 }, (h, u) => `<triangle v1="${i.indices[u * 3]}" v2="${i.indices[u * 3 + 1]}" v3="${i.indices[u * 3 + 2]}"/>`).join("")}</triangles></mesh></object>`).join(""), s = `<?xml version="1.0" encoding="UTF-8"?><model unit="millimeter" xml:lang="en-US" xmlns="http://schemas.microsoft.com/3dmanufacturing/core/2015/02">${t.map(([i, l]) => `<metadata name="${i}">${ni(l)}</metadata>`).join("")}<resources>${r}</resources><build>${e.map((i, l) => `<item objectid="${l + 2}"/>`).join("")}</build></model>`;
  return Xt(s);
}
const vo = '<?xml version="1.0"?>', Mo = "http://schemas.openxmlformats.org/package/2006/relationships";
function ma(e, t = "", n = {}) {
  return No({ "[Content_Types].xml": Xt(`${vo}<Types xmlns="http://schemas.openxmlformats.org/package/2006/content-types"><Default Extension="rels" ContentType="application/vnd.openxmlformats-package.relationships+xml"/><Default Extension="model" ContentType="application/vnd.ms-package.3dmanufacturing-3dmodel+xml"/>${t}</Types>`), "_rels/.rels": Xt(`${vo}<Relationships xmlns="${Mo}"><Relationship Target="/3D/3dmodel.model" Id="rel0" Type="http://schemas.microsoft.com/3dmanufacturing/2013/01/3dmodel"/></Relationships>`), "3D/3dmodel.model": e, ...n });
}
function Jf(e) {
  return ma(pa(e));
}
const So = Object.freeze({ credits: "Metadata/credits.txt", manifest: "Metadata/attribution.json" });
async function Vf(e, t, n, o) {
  const r = [...new Set(n.records.map((E) => E.asset.author))].join("; "), s = [...new Set(n.records.map((E) => E.asset.licence.spdx))].join(", "), i = pa(t, [
    ["Title", e.title],
    ["Application", "CrispCAD"],
    ["Copyright", `Contains sources by: ${r}`],
    ["LicenseTerms", `Contains sources under ${s}. Full credits, licences and changes: ${So.credits} in this package.`]
  ]), l = await oa(e, { filename: "3dmodel.model", format: "3mf", bytes: i, modificationNotes: o, rootIds: n.rootIds });
  l.objects = t.filter((E) => !E.reference && !E.hole && E.indices.length > 0).map((E, C) => ({ object: C + 2, provenanceIds: Qc(e, [E.id]).map((x) => x.id) }));
  const h = `${Mo}/mustpreserve`, { credits: u, manifest: y } = So, $ = ma(i, '<Default Extension="txt" ContentType="text/plain"/><Default Extension="json" ContentType="application/json"/>', {
    "3D/_rels/3dmodel.model.rels": Xt(`${vo}<Relationships xmlns="${Mo}"><Relationship Target="/${u}" Id="credits" Type="${h}"/><Relationship Target="/${y}" Id="attribution" Type="${h}"/></Relationships>`),
    [u]: Xt(Vl(l)),
    [y]: Xt(JSON.stringify(l, null, 2))
  });
  if ($.byteLength > 64 * 1024 * 1024)
    throw new Error(d("The 3MF with its attribution exceeds 64 MiB; no export was delivered."));
  return { bytes: $, sidecar: l };
}
async function qf(e, t, n, o) {
  const r = ju(t), s = await oa(e, { filename: n, format: "stl", bytes: r, modificationNotes: o }), i = Xt(JSON.stringify(s, null, 2));
  if (r.byteLength + i.byteLength > 64 * 1024 * 1024)
    throw new Error(d("STL and attribution exceed 64 MiB; no export was delivered."));
  const l = No({ [n]: r, [`${n}.attribution.json`]: i });
  if (l.byteLength > 64 * 1024 * 1024)
    throw new Error(d("STL and attribution exceed 64 MiB; no export was delivered."));
  return l;
}
const Ou = "brickwright-stl-quality/1", Cr = 16 * 1024 * 1024, Cn = 83333, oo = "[+-]?(?:\\d+(?:\\.\\d*)?|\\.\\d+)(?:[eE][+-]?\\d+)?", Du = new RegExp(`^(${oo})\\s+(${oo})\\s+(${oo})$`);
function ga(e) {
  const t = new DataView(e.buffer, e.byteOffset, e.byteLength), n = e.length >= 84 ? t.getUint32(80, !0) : 0;
  if (n && e.length === 84 + n * 50) {
    if (n > Cn)
      throw new Error("Triangle analysis budget exceeded.");
    const h = [];
    for (let u = 0; u < n; u++)
      for (let y = 0; y < 12; y++) {
        const $ = t.getFloat32(84 + u * 50 + y * 4, !0);
        if (!Number.isFinite($))
          throw new Error("Non-finite STL data.");
        y >= 3 && h.push($);
      }
    return h;
  }
  const r = new TextDecoder("utf-8", { fatal: !0 }).decode(e).split(/\r?\n/).map((h) => h.trim()).filter(Boolean);
  let s = 0;
  if (!/^solid(?:\s.*)?$/i.test(r[s++] ?? ""))
    throw new Error("Invalid STL header or binary length.");
  const i = [], l = (h) => {
    const u = r[s++] ?? "", y = h.exec(u), $ = y && Du.exec(u.slice(y[0].length));
    if (!$)
      throw new Error("Invalid ASCII STL facet.");
    const E = $.slice(1).map(Number);
    if (!E.every(Number.isFinite))
      throw new Error("Non-finite STL data.");
    return E;
  };
  for (; /^facet\b/i.test(r[s] ?? ""); ) {
    if (i.length / 9 >= Cn)
      throw new Error("Triangle analysis budget exceeded.");
    if (l(/^facet\s+normal\s+/i), !/^outer\s+loop$/i.test(r[s++] ?? ""))
      throw new Error("Missing STL outer loop.");
    for (let h = 0; h < 3; h++)
      i.push(...l(/^vertex\s+/i));
    if (!/^endloop$/i.test(r[s++] ?? "") || !/^endfacet$/i.test(r[s++] ?? ""))
      throw new Error("Incomplete STL facet.");
  }
  if (!i.length || !/^endsolid(?:\s.*)?$/i.test(r[s++] ?? "") || s !== r.length)
    throw new Error("Incomplete STL or trailing data.");
  return i;
}
async function Tu(e, t) {
  const n = Array.from(t.toMillimetresZUp), o = t.checkedOn, r = t.maxTriangles ?? Cn, s = t.maxExtentMm ?? 1e3, i = n[0] * (n[5] * n[10] - n[9] * n[6]) - n[4] * (n[1] * n[10] - n[9] * n[2]) + n[8] * (n[1] * n[6] - n[5] * n[2]);
  if (n.length !== 16 || !n.every(Number.isFinite) || n[3] !== 0 || n[7] !== 0 || n[11] !== 0 || n[15] !== 1 || !Number.isFinite(i) || i === 0)
    throw new Error("An invertible source-to-mm affine conversion is required.");
  if (!Number.isSafeInteger(r) || r < 1 || r > Cn || !Number.isFinite(s) || s <= 0)
    throw new Error("Invalid mesh admission limits.");
  if (!/^\d{4}-\d{2}-\d{2}$/.test(o) || !Number.isFinite(Date.parse(o)) || new Date(o).toISOString().slice(0, 10) !== o)
    throw new Error("A valid quality capture date is required.");
  if (e.byteLength > Cr)
    throw new Error("STL exceeds the 16 MiB analysis budget.");
  const l = new Uint8Array(e), h = {
    fileSha256: await jn(l),
    toolVersion: Ou,
    checkedOn: o,
    policy: { maxTriangles: r, maxExtentMm: s, toMillimetresZUp: n, maxAnalysisBytes: Cr, maxAnalysisTriangles: Cn },
    checks: { parseable: "unchecked", closedPositiveVolume: "unchecked", withinSizeLimits: "unchecked", withinTriangleLimits: "unchecked" },
    diagnostics: []
  };
  let u;
  try {
    u = ga(l);
  } catch (Y) {
    const j = Y instanceof Error ? Y.message : "STL parse failed.";
    return j.includes("budget exceeded") ? h.checks.withinTriangleLimits = "fail" : h.checks.parseable = "fail", h.diagnostics.push(j), h;
  }
  h.checks.parseable = "pass", h.triangles = u.length / 9, h.checks.withinTriangleLimits = h.triangles <= r ? "pass" : "fail";
  const y = [], $ = /* @__PURE__ */ new Map(), E = [], C = [1 / 0, 1 / 0, 1 / 0], x = [-1 / 0, -1 / 0, -1 / 0];
  for (let Y = 0; Y < u.length; Y += 3) {
    const [j, O, Q] = u.slice(Y, Y + 3), ie = [0, 1, 2].map((W) => n[W] * j + n[W + 4] * O + n[W + 8] * Q + n[W + 12]);
    if (!ie.every(Number.isFinite))
      return h.checks.withinSizeLimits = "fail", h.diagnostics.push("Conversion exceeds finite coordinate range."), h;
    for (let W = 0; W < 3; W++)
      C[W] = Math.min(C[W], ie[W]), x[W] = Math.max(x[W], ie[W]);
    const le = ie.join(",");
    let z = $.get(le);
    z === void 0 && (z = y.length, $.set(le, z), y.push(ie)), Y % 9 === 0 && E.push([]), E[E.length - 1].push(z);
  }
  h.boundsMm = { min: C, max: x }, h.checks.withinSizeLimits = x.every((Y, j) => Y - C[j] <= s) ? "pass" : "fail";
  const V = /* @__PURE__ */ new Map(), N = y.map(() => /* @__PURE__ */ new Map());
  let P = !0, q = 0;
  for (const Y of E) {
    const [j, O, Q] = Y.map((z) => y[z].map((W, re) => W - C[re])), ie = O.map((z, W) => z - j[W]), le = Q.map((z, W) => z - j[W]);
    Math.hypot(ie[1] * le[2] - ie[2] * le[1], ie[2] * le[0] - ie[0] * le[2], ie[0] * le[1] - ie[1] * le[0]) === 0 && (P = !1), q += (j[0] * (O[1] * Q[2] - O[2] * Q[1]) + j[1] * (O[2] * Q[0] - O[0] * Q[2]) + j[2] * (O[0] * Q[1] - O[1] * Q[0])) / 6;
    for (let z = 0; z < 3; z++) {
      const W = Y[z], re = Y[(z + 1) % 3], ee = Y[(z + 2) % 3], ae = W < re ? `${W},${re}` : `${re},${W}`, ce = V.get(ae) ?? { count: 0, direction: 0 };
      ce.count++, ce.direction += W < re ? 1 : -1, V.set(ae, ce);
      for (const [g, m] of [[re, ee], [ee, re]]) {
        const b = N[W].get(g) ?? [];
        b.push(m), N[W].set(g, b);
      }
    }
  }
  [...V.values()].some((Y) => Y.count !== 2 || Y.direction !== 0) && (P = !1);
  for (const Y of N) {
    if ([...Y.values()].some((Q) => Q.length !== 2)) {
      P = !1;
      break;
    }
    const j = /* @__PURE__ */ new Set(), O = [Y.keys().next().value];
    for (; O.length; ) {
      const Q = O.pop();
      j.has(Q) || (j.add(Q), O.push(...Y.get(Q)));
    }
    if (j.size !== Y.size) {
      P = !1;
      break;
    }
  }
  return h.signedVolumeMm3 = q, h.checks.closedPositiveVolume = P && Number.isFinite(q) && q > 0 ? "pass" : "fail", h.checks.closedPositiveVolume === "fail" && h.diagnostics.push("Mesh must have nondegenerate, consistently oriented closed manifold topology and positive signed volume."), Object.values(h.checks).every((Y) => Y !== "unchecked") && (h.quality = {
    fileSha256: h.fileSha256,
    toolVersion: h.toolVersion,
    checkedOn: h.checkedOn,
    screeningPolicy: structuredClone(h.policy),
    parseable: !0,
    closedPositiveVolume: h.checks.closedPositiveVolume === "pass",
    withinSizeLimits: h.checks.withinSizeLimits === "pass",
    withinTriangleLimits: h.checks.withinTriangleLimits === "pass"
  }), h;
}
async function Yf(e, t, n, o, r) {
  r.signal?.throwIfAborted();
  const s = r.signal, i = e.state, l = Pi(t);
  if (!l.valid)
    throw new Error(`Invalid model library catalogue: ${l.errors.join(" ")}`);
  const h = l.catalogue.assets.find((ee) => ee.id === n.assetId);
  if (!h)
    throw new Error("Unknown model library asset.");
  const u = n.file, y = u === "original" ? h.original : u && typeof u == "object" && Number.isInteger(u.derivative) && u.derivative >= 0 ? h.derivatives[u.derivative] : void 0;
  if (!y || y.format !== "stl")
    throw new Error("Select one original or derivative STL file.");
  if (y.bytes > Cr || o.byteLength > Cr)
    throw new Error("STL exceeds the 16 MiB analysis budget.");
  if (o.byteLength !== y.bytes)
    throw new Error("Model library file size or SHA-256 mismatch.");
  const $ = h.quality, E = $?.screeningPolicy;
  if (!$ || $.fileSha256 !== y.sha256 || !$.parseable || !$.closedPositiveVolume || !$.withinSizeLimits || !$.withinTriangleLimits || !E)
    throw new Error("Selected STL requires passing curated quality and a reproducible screening policy.");
  if (o.byteLength > E.maxAnalysisBytes)
    throw new Error("STL exceeds its curated analysis byte budget.");
  const C = Array.from(r.toMillimetresZUp);
  if (JSON.stringify(C) !== JSON.stringify(E.toMillimetresZUp))
    throw new Error("Selected STL conversion must match its curated screening policy.");
  const x = r.checkedOn, V = r.modificationNotes, N = r.evaluate;
  if (typeof V != "string" || !V.trim() || V.length > 4096 || /[\u0000-\u001f]/.test(V))
    throw new Error("Explicit incorporation modification notes are required.");
  const P = r.maxTriangles ?? Math.min(E.maxTriangles, E.maxAnalysisTriangles, Cn), q = r.maxExtentMm ?? E.maxExtentMm;
  if (P > E.maxTriangles || q > E.maxExtentMm)
    throw new Error("Insertion limits cannot relax the curated screening policy.");
  const Y = new Uint8Array(o);
  if (await jn(Y) !== y.sha256)
    throw new Error("Model library file size or SHA-256 mismatch.");
  const j = await Tu(Y, { toMillimetresZUp: C, checkedOn: x, maxTriangles: P, maxExtentMm: q });
  if (!Object.values(j.checks).every((ee) => ee === "pass"))
    throw new Error(`Selected STL failed fresh quality screening. ${j.diagnostics.join(" ")}`);
  s?.throwIfAborted();
  const O = ga(Y), Q = [];
  for (let ee = 0; ee < O.length; ee += 3) {
    const [ae, ce, g] = O.slice(ee, ee + 3);
    for (let m = 0; m < 3; m++)
      Q.push(C[m] * ae + C[m + 4] * ce + C[m + 8] * g + C[m + 12]);
  }
  const ie = Me(), le = Me(), z = { format: "brickwright-cad", id: Me(), version: 5, title: h.title, units: "mm", roots: [ie], nodes: {
    [ie]: {
      id: ie,
      kind: "mesh",
      name: h.title,
      color: "#eea52b",
      transform: ot(),
      positions: Q,
      indices: Array.from({ length: Q.length / 3 }, (ee, ae) => ae),
      provenance: [le]
    }
  }, provenance: { version: 1, records: [{ id: le, asset: h, selectedFile: y, modificationNotes: V }] } }, W = Or(i.document);
  try {
    W.insert(z, [0, 0, 0], { label: "Insert library model" });
    const ae = (await N(W.state.document)).bodies.find((ce) => ce.id === W.state.selection[0]);
    if (!ae || !Number.isFinite(ae.volume) || ae.volume <= 0 || !ae.indices.length || !ae.positions.every(Number.isFinite))
      throw new Error("Selected STL did not produce a finite positive-volume kernel body.");
  } finally {
    W.dispose();
  }
  s?.throwIfAborted();
  const re = e.state;
  if (re.document !== i.document || re.revision !== i.revision)
    throw new Error("Project changed during model library insertion; retry against the current revision.");
  return e.insert(z, [0, 0, 0], { label: "Insert library model" }), j;
}
async function Wf(e, t, n, o, r) {
  r.signal?.throwIfAborted();
  const s = e.state, i = r.signal, l = r.evaluate, h = r.modificationNotes;
  if (typeof h != "string" || !h.trim() || h.length > 4096 || /[\u0000-\u001f]/.test(h))
    throw new Error("Explicit incorporation modification notes are required.");
  const u = Pi(t);
  if (!u.valid)
    throw new Error(`Invalid model library catalogue: ${u.errors.join(" ")}`);
  const y = u.catalogue.assets.find((z) => z.id === n.assetId);
  if (!y)
    throw new Error("Unknown model library asset.");
  const $ = n.file === "original" ? y.original : n.file === "editableSource" ? y.editableSource : void 0;
  if (!$?.path || !["cad-script", "openscad", "jscad"].includes($.format))
    throw new Error("Select a local editable CAD Script, supported OpenSCAD or JSCAD source.");
  if ($.bytes > 32768 || o.byteLength !== $.bytes)
    throw new Error("Source exceeds 32 KiB or file size mismatch.");
  if (JSON.stringify(y.conversion.toMillimetresZUp) !== JSON.stringify([1, 0, 0, 0, 0, 1, 0, 0, 0, 0, 1, 0, 0, 0, 0, 1]) || y.conversion.sourceUnits !== "mm" || y.conversion.sourceUpAxis !== "Z")
    throw new Error("Editable source requires millimetres/Z-up identity conversion.");
  const E = o.slice();
  if (await jn(E) !== $.sha256)
    throw new Error("Model library file size or SHA-256 mismatch.");
  const C = new TextDecoder("utf-8", { fatal: !0, ignoreBOM: !0 }).decode(E), x = $.format === "jscad" ? Yl(C) : void 0, V = y.sourceBundle, N = V?.dependencies.map((z) => {
    const W = r.sourceFiles?.get(z.file.path);
    if (!W || W.byteLength !== z.file.bytes)
      throw new Error("OpenSCAD dependency is not available offline or its size differs.");
    return { path: z.path, source: new TextDecoder("utf-8", { fatal: !0, ignoreBOM: !0 }).decode(W.slice()), sha256: z.file.sha256 };
  }), P = V ? await el({ version: 1, rootPath: V.rootPath, files: [{ path: V.rootPath, source: C, sha256: $.sha256 }, ...N] }) : void 0;
  i?.throwIfAborted();
  const q = P ? P.program : x ? x.program : $.format === "openscad" ? tl(C) : { version: 1, language: "brickwright-cad-script", source: C, parameters: {} }, Y = $.format === "openscad" ? nl(q) : x?.warnings ?? [], j = h + ($.format === "openscad" ? " OpenSCAD translated to editable CAD Script by the supported subset importer." : x ? ` JSCAD converted by the bounded subset interpreter to an editable CAD Script evaluated snapshot with default parameters ${JSON.stringify(x.parameters)}. Original JavaScript parameter definitions are not retained in the code node; no collision qualification.` : "") + (Y.length ? " " + Y.join(" ") : "");
  if (j.length > 4096)
    throw new Error("Incorporation modification notes exceed the provenance limit after recording source conversion.");
  Kt(q);
  const O = Me(), Q = Me(), ie = { format: "brickwright-cad", id: Me(), version: 5, title: y.title, units: "mm", roots: [O], nodes: {
    [O]: { id: O, kind: "code", program: q, name: y.title, color: "#76b7ce", transform: ot(), provenance: [Q] }
  }, provenance: { version: 1, records: [{ id: Q, asset: y, selectedFile: $, modificationNotes: j }] } }, le = Or(s.document);
  try {
    le.insert(ie, [0, 0, 0], { label: "Insert library source" }), i?.throwIfAborted();
    const W = (await l(le.state.document)).bodies.find((re) => re.id === le.state.selection[0]);
    if (!W || !Number.isFinite(W.volume) || W.volume <= 0 || !W.indices.length || !W.positions.every(Number.isFinite))
      throw new Error("Selected source did not produce a finite positive-volume kernel body.");
  } finally {
    le.dispose();
  }
  if (i?.throwIfAborted(), e.state.document !== s.document || e.state.revision !== s.revision)
    throw new Error("Project changed during model library insertion; retry against the current revision.");
  e.insert(ie, [0, 0, 0], { label: "Insert library source" });
}
async function Nu(e, t, n, o = {}) {
  if (n.id !== t.id)
    throw new Error(d("Catalog entry and model differ"));
  const r = Su(n, o.preset, o.values), s = await Eu(n, r), i = Au(e, t, n), l = Object.entries(r).filter(([y, $]) => n.params.find((E) => E.name === y)?.default !== $), h = [
    `Converted at ${l.length ? `parameters ${JSON.stringify(Object.fromEntries(l))}` : "the default parameters"}${o.preset ? ` (preset ${o.preset})` : ""} into ${s.parts.length} CAD Script code bod${s.parts.length === 1 ? "y" : "ies"}.`,
    s.skippedParts.length ? `Parts over CAD Script limits left out: ${s.skippedParts.map((y) => y.name).join(", ")}.` : "",
    o.notes?.trim() ?? ""
  ].filter(Boolean).join(" ").replace(/[\u0000-\u001f]/g, " ").slice(0, 4e3);
  return { fragment: Cu(s, t.title, { provenance: { asset: i, selectedFile: i.original, modificationNotes: h } }), skipped: s.skippedParts, values: r };
}
async function Zf(e, t, n, o, r) {
  r.signal?.throwIfAborted();
  const s = e.state, { fragment: i, skipped: l, values: h } = await Nu(t, n, o, r), u = Or(s.document);
  try {
    u.insert(i, [0, 0, 0], { label: "Insert catalog model" }), r.signal?.throwIfAborted();
    const y = new Set(u.state.selection), E = (await r.evaluate(u.state.document)).bodies.filter((C) => y.has(C.id));
    if (E.length !== i.roots.length || E.some((C) => !Number.isFinite(C.volume) || C.volume <= 0 || !C.indices.length))
      throw new Error(d("The catalog model did not produce a finite positive-volume body for every part."));
  } finally {
    u.dispose();
  }
  if (r.signal?.throwIfAborted(), e.state.document !== s.document || e.state.revision !== s.revision)
    throw new Error(d("Project changed during model library insertion; retry against the current revision."));
  return e.insert(i, [0, 0, 0], { label: "Insert catalog model" }), { ids: [...e.state.selection], parts: i.roots.length, skipped: l, values: h };
}
const Pu = ["iso", "top", "front", "right", "back", "left", "bottom"], Ru = {
  iso: { eye: [1, -1, 0.8], up: [0, 0, 1] },
  top: { eye: [0, 0, 1], up: [0, 1, 0] },
  bottom: { eye: [0, 0, -1], up: [0, -1, 0] },
  front: { eye: [0, -1, 0], up: [0, 0, 1] },
  back: { eye: [0, 1, 0], up: [0, 0, 1] },
  right: { eye: [1, 0, 0], up: [0, 0, 1] },
  left: { eye: [-1, 0, 0], up: [0, 0, 1] }
}, fr = (e) => {
  const t = Math.hypot(...e);
  return e.map((n) => n / t);
}, so = (e, t) => [e[1] * t[2] - e[2] * t[1], e[2] * t[0] - e[0] * t[2], e[0] * t[1] - e[1] * t[0]], un = (e, t) => e[0] * t[0] + e[1] * t[1] + e[2] * t[2];
function Lu(e) {
  const t = /^#?([0-9a-f]{6})$/i.exec(e), n = t ? parseInt(t[1], 16) : 10135476;
  return [n >> 16 & 255, n >> 8 & 255, n & 255];
}
let io;
function Fu(e) {
  io ?? (io = Uint32Array.from({ length: 256 }, (n, o) => {
    let r = o;
    for (let s = 0; s < 8; s++)
      r = r & 1 ? 3988292384 ^ r >>> 1 : r >>> 1;
    return r >>> 0;
  }));
  let t = 4294967295;
  for (const n of e)
    t = io[(t ^ n) & 255] ^ t >>> 8;
  return (t ^ 4294967295) >>> 0;
}
function oi(e, t, n) {
  const o = new Uint8Array((e * 4 + 1) * t);
  for (let y = 0; y < t; y++)
    o[y * (e * 4 + 1)] = 0, o.set(n.subarray(y * e * 4, (y + 1) * e * 4), y * (e * 4 + 1) + 1);
  const r = (y, $) => {
    const E = new Uint8Array(12 + $.length), C = new DataView(E.buffer);
    return C.setUint32(0, $.length), E.set(new TextEncoder().encode(y), 4), E.set($, 8), C.setUint32(8 + $.length, Fu(E.subarray(4, 8 + $.length))), E;
  }, s = new Uint8Array(13), i = new DataView(s.buffer);
  i.setUint32(0, e), i.setUint32(4, t), s.set([8, 6, 0, 0, 0], 8);
  const l = [new Uint8Array([137, 80, 78, 71, 13, 10, 26, 10]), r("IHDR", s), r("IDAT", rl(o)), r("IEND", new Uint8Array())], h = new Uint8Array(l.reduce((y, $) => y + $.length, 0));
  let u = 0;
  for (const y of l)
    h.set(y, u), u += y.length;
  return h;
}
function Kf(e, t = "iso", n = 512) {
  if (!Pu.includes(t))
    throw new RangeError("Unknown render view");
  if (!Number.isInteger(n) || n < 64 || n > 1024)
    throw new RangeError("Render size must be an integer from 64 to 1024");
  const { eye: o, up: r } = Ru[t], s = fr(o), i = fr(so(r, s)), l = so(s, i), h = fr([0.4, -0.6, 1]), u = e.filter((j) => !j.hole && j.indices.length);
  let y = 1 / 0, $ = -1 / 0, E = 1 / 0, C = -1 / 0;
  for (const j of u)
    for (let O = 0; O < j.positions.length; O += 3) {
      const Q = [j.positions[O], j.positions[O + 1], j.positions[O + 2]], ie = un(Q, i), le = un(Q, l);
      y = Math.min(y, ie), $ = Math.max($, ie), E = Math.min(E, le), C = Math.max(C, le);
    }
  const x = new Uint8Array(n * n * 4), V = new Float64Array(n * n).fill(-1 / 0);
  for (let j = 0; j < n * n; j++)
    x.set([238, 242, 247, 255], j * 4);
  if (!u.length)
    return oi(n, n, x);
  const N = Math.max($ - y, C - E, 1e-9), P = n * 0.9 / N, q = (y + $) / 2, Y = (E + C) / 2;
  for (const j of u) {
    const O = j.reference ? [150, 150, 150] : Lu(j.color), Q = j.positions, ie = j.indices;
    for (let le = 0; le < ie.length; le += 3) {
      const z = [ie[le], ie[le + 1], ie[le + 2]].map((k) => [Q[k * 3], Q[k * 3 + 1], Q[k * 3 + 2]]), W = fr(so(z[1].map((k, T) => k - z[0][T]), z[2].map((k, T) => k - z[0][T])));
      if (!W.every(Number.isFinite) || un(W, s) <= 0)
        continue;
      const re = 0.35 + 0.65 * Math.max(0, un(W, h)), ee = O.map((k) => Math.min(255, Math.round(k * re))), ae = z.map((k) => [n / 2 + (un(k, i) - q) * P, n / 2 - (un(k, l) - Y) * P, un(k, s)]), ce = Math.max(0, Math.floor(Math.min(ae[0][0], ae[1][0], ae[2][0]))), g = Math.min(n - 1, Math.ceil(Math.max(ae[0][0], ae[1][0], ae[2][0]))), m = Math.max(0, Math.floor(Math.min(ae[0][1], ae[1][1], ae[2][1]))), b = Math.min(n - 1, Math.ceil(Math.max(ae[0][1], ae[1][1], ae[2][1]))), f = (ae[1][0] - ae[0][0]) * (ae[2][1] - ae[0][1]) - (ae[2][0] - ae[0][0]) * (ae[1][1] - ae[0][1]);
      if (!(Math.abs(f) < 1e-12))
        for (let k = m; k <= b; k++)
          for (let T = ce; T <= g; T++) {
            const _ = T + 0.5, G = k + 0.5, Z = ((ae[1][0] - _) * (ae[2][1] - G) - (ae[2][0] - _) * (ae[1][1] - G)) / f, he = ((ae[2][0] - _) * (ae[0][1] - G) - (ae[0][0] - _) * (ae[2][1] - G)) / f, K = 1 - Z - he;
            if (Z < -1e-9 || he < -1e-9 || K < -1e-9)
              continue;
            const ve = Z * ae[0][2] + he * ae[1][2] + K * ae[2][2], pe = k * n + T;
            ve <= V[pe] || (V[pe] = ve, x.set([ee[0], ee[1], ee[2], 255], pe * 4));
          }
    }
  }
  return oi(n, n, x);
}
const _u = 5e-3;
function Bu({ positions: e, indices: t }) {
  const n = /* @__PURE__ */ new Map(), o = new Int32Array(e.length / 3);
  for (let l = 0; l < o.length; l++) {
    const h = `${e[3 * l]},${e[3 * l + 1]},${e[3 * l + 2]}`;
    let u = n.get(h);
    u === void 0 && (u = n.size, n.set(h, u)), o[l] = u;
  }
  const r = Int32Array.from({ length: n.size }, (l, h) => h), s = (l) => {
    for (; r[l] !== l; )
      r[l] = r[r[l]], l = r[l];
    return l;
  };
  for (let l = 0; l < t.length; l += 3) {
    const h = s(o[t[l]]);
    for (const u of [1, 2]) {
      const y = s(o[t[l + u]]);
      h !== y && (r[y] = h);
    }
  }
  const i = /* @__PURE__ */ new Set();
  for (let l = 0; l < t.length; l++)
    i.add(s(o[t[l]]));
  return i.size;
}
const Uu = { polygon: "polygon2d", circle: "circle2d", rectangle: "rectangle2d", text: "text2d" };
function Eo(e, t, n) {
  const o = Uu[e.kind];
  if (o && t.set(o, (t.get(o) ?? 0) + n), "profiles" in e)
    for (const r of e.profiles)
      Eo(r, t, n);
  else "profile" in e && Eo(e.profile, t, n);
}
function wr(e, t = /* @__PURE__ */ new Map(), n = 1) {
  const o = (r) => t.set(r, (t.get(r) ?? 0) + n);
  switch (e.kind) {
    case "box":
    case "cylinder":
    case "frustum":
    case "sphere":
    case "polyhedron":
    case "extrude":
      o(e.kind);
      break;
    case "profile-extrude":
    case "revolve":
      Eo(e.profile, t, n);
      break;
    case "repeat":
      wr(e.shape, t, n * e.count);
      break;
    default:
      if ("shapes" in e)
        for (const r of e.shapes)
          wr(r, t, n);
      else "shape" in e && wr(e.shape, t, n);
  }
  return t;
}
const si = (e, t) => {
  const n = e.nodes[t];
  if (n?.kind === "code")
    try {
      return wr(Kt(n.program).shape);
    } catch {
      return;
    }
};
function Xf(e, t) {
  const n = (u) => new Map(u.bodies.map((y) => [y.id, { volume: y.volume, pieces: Bu(y) }])), o = n(e), r = n(t), s = [], i = [], l = /* @__PURE__ */ new Set(), h = (u) => {
    l.has(u) || !t.document.nodes[u] || (l.add(u), Ti(t.document.nodes[u]).forEach(h));
  };
  t.document.roots.forEach(h);
  for (const u of e.document.roots) {
    const y = e.document.nodes[u], $ = o.get(u);
    if (!y)
      continue;
    const E = $?.volume ?? 0, C = $?.pieces ?? 0;
    if (!t.document.roots.includes(u)) {
      l.has(u) || s.push({ id: u, name: y.name, kind: "body", volumeBefore: E, piecesBefore: C });
      continue;
    }
    const x = r.get(u);
    if (!$ || !x)
      continue;
    const V = x.volume < $.volume * (1 - _u), N = x.pieces < $.pieces;
    if (x.pieces > $.pieces && i.push({ id: u, name: t.document.nodes[u].name, piecesBefore: $.pieces, piecesAfter: x.pieces }), !V && !N)
      continue;
    const P = si(e.document, u), q = si(t.document, u);
    if (P && q) {
      const Y = [...P].filter(([j, O]) => (q.get(j) ?? 0) < O).map(([j, O]) => `${j} ${O} → ${q.get(j) ?? 0}`);
      Y.length && s.push({ id: u, name: y.name, kind: "part", parts: Y, volumeBefore: E, volumeAfter: x.volume, piecesBefore: C, piecesAfter: x.pieces });
    } else N && V && s.push({ id: u, name: y.name, kind: "part", volumeBefore: E, volumeAfter: x.volume, piecesBefore: C, piecesAfter: x.pieces });
  }
  for (const u of t.document.roots)
    if (!e.document.roots.includes(u)) {
      const y = r.get(u);
      y && y.pieces > 1 && i.push({ id: u, name: t.document.nodes[u].name, piecesAfter: y.pieces });
    }
  return { losses: s, pieces: i };
}
function Gf(e) {
  if (e.kind === "body")
    return d`${e.name} (${e.id}) is gone.`;
  const t = e.volumeAfter === void 0 ? "" : d` Volume ${e.volumeBefore.toFixed(1)} → ${e.volumeAfter.toFixed(1)} mm³.`, n = e.piecesAfter !== void 0 && e.piecesAfter !== e.piecesBefore ? d` Separate pieces ${e.piecesBefore} → ${e.piecesAfter}.` : "";
  return (e.parts?.length ? d`${e.name} (${e.id}) has fewer parts: ${e.parts.join(", ")}.` : d`${e.name} (${e.id}) has lost a piece.`) + t + n;
}
function Hf(e) {
  return e.piecesBefore === void 0 ? d`${e.name} (${e.id}) consists of ${e.piecesAfter} separate pieces.` : d`${e.name} (${e.id}) now consists of ${e.piecesAfter} separate pieces (before: ${e.piecesBefore}).`;
}
const Qf = ["obj", "ply", "3mf"], ba = 16 * 1024 * 1024, pn = 75e4, ii = 256, Bo = (e, t, n) => "#" + [e, t, n].map((o) => Math.max(0, Math.min(255, Math.round(o))).toString(16).padStart(2, "0")).join("");
function Uo(e, t) {
  const n = e.filter((r) => r.positions.length >= 9);
  if (!n.length)
    throw new Error(d`The ${t} file has no triangles.`);
  if (n.length > ii)
    throw new Error(d`The ${t} file has more than ${ii} objects.`);
  if (n.reduce((r, s) => r + s.positions.length, 0) > pn || n.some((r) => r.positions.some((s) => !Number.isFinite(s) || Math.abs(s) > 1e6)))
    throw new Error(d`The ${t} file has invalid or excessive triangle data.`);
  return n.map((r) => {
    const s = ha(r.positions);
    return { ...r, indices: Array.from({ length: r.positions.length / 3 }, (i, l) => l), ...s ? { reoriented: s } : {} };
  });
}
const zo = (e, t) => {
  if (e.byteLength > ba)
    throw new Error(d`The ${t} file exceeds 16 MiB.`);
};
function ya(e, t, n = {}) {
  const o = /\.(obj|ply|3mf)$/i.exec(e)?.[1].toLowerCase();
  return o === "obj" ? qu(t, n.mtl) : o === "ply" ? Zu(t) : o === "3mf" ? Qu(t) : void 0;
}
function ed(e, t, n = {}) {
  const o = e.replace(/^.*[\\/]/, "").replace(/\.(stl|obj|ply|3mf)$/i, "");
  let r;
  if (/\.stl$/i.test(e)) {
    if (t.byteLength > ba)
      throw new Error(d`The ${"STL"} file exceeds 16 MiB.`);
    const { positions: $, indices: E, reoriented: C } = da(t);
    r = [{ name: o, positions: $, indices: E, ...C ? { reoriented: C } : {} }];
  } else
    r = ya(e, t, n);
  if (!r)
    return;
  const s = /\.3mf$/i.test(e) ? zu(t, n) : void 0, i = /* @__PURE__ */ new Set(), l = jr(o), h = /* @__PURE__ */ new Set(), u = [];
  let y = 0;
  for (const $ of r) {
    const E = Me(), C = ($.name.trim() || o).slice(0, 150);
    let x = C;
    for (let N = 2; h.has(x); N++)
      x = `${C} ${N}`;
    h.add(x), l.nodes[E] = { positions: $.positions, indices: $.indices, id: E, kind: "mesh", name: x, color: $.color ?? "#eea52b", transform: ot() }, Ju($) || (Object.assign(l.nodes[E], { reference: !0, surface: !0 }), u.push(x), l.version = Math.max(l.version, 30));
    const V = s?.recordsOf($.objectId ?? "") ?? [];
    V.length && (l.nodes[E].provenance = [...V], V.forEach((N) => i.add(N))), l.roots.push(E), y += $.reoriented ?? 0;
  }
  return i.size && (l.version = Zn, l.provenance = { version: 1, records: s.records.filter(($) => i.has($.id)) }), { fragment: l, reoriented: y, ...u.length ? { open: u } : {}, ...i.size ? { attribution: { records: i.size, changed: s.changed } } : {} };
}
function zu(e, t) {
  const n = So.manifest.toLowerCase(), o = "3d/3dmodel.model", r = (u) => u.replace(/^\/+/, "").toLowerCase(), s = (u) => {
    if (u > fa)
      throw new Error(d("The credits in this 3MF (Metadata/attribution.json) are too large to read. Nothing was imported, so that no credit is lost."));
    return !0;
  }, i = Ri(e, { filter: (u) => r(u.name) === o || r(u.name) === n && s(u.originalSize) }), l = (u) => Object.entries(i).find(([y]) => r(y) === u)?.[1], h = l(n);
  return h && Iu(h, Po(l(o) ?? new Uint8Array()), t);
}
function Ju(e) {
  const t = ol({ positions: new Float32Array(e.positions), indices: new Uint32Array(e.indices) });
  if (!sl(t).watertight)
    return !1;
  const n = t.vertices, o = t.triangles;
  let r = 0;
  for (let s = 0; s < o.length; s += 3) {
    const i = o[s] * 3, l = o[s + 1] * 3, h = o[s + 2] * 3;
    r += n[i] * (n[l + 1] * n[h + 2] - n[l + 2] * n[h + 1]) - n[i + 1] * (n[l] * n[h + 2] - n[l + 2] * n[h]) + n[i + 2] * (n[l] * n[h + 1] - n[l + 1] * n[h]);
  }
  return r > 0;
}
function Vu(e) {
  const t = /* @__PURE__ */ new Map();
  let n;
  for (const o of e.split(/\r?\n/)) {
    const r = o.trim(), [s, ...i] = r.split(/\s+/);
    if (s === "newmtl")
      n = i.join(" ");
    else if (s === "Kd" && n !== void 0) {
      const [l, h, u] = i.map(Number);
      [l, h, u].every(Number.isFinite) && t.set(n, Bo(l * 255, h * 255, u * 255));
    }
  }
  return t;
}
function qu(e, t) {
  zo(e, "OBJ");
  const n = new TextDecoder().decode(e), o = t ? Vu(t) : /* @__PURE__ */ new Map(), r = [], s = [], i = [];
  let l, h = "", u, y = !1;
  const $ = () => (l || (l = { name: h, positions: [], indices: [] }, u && o.has(u) && (l.color = o.get(u)), i.push(l)), l), E = (C) => {
    const x = Number(C.split("/")[0]), V = x < 0 ? r.length / 3 + x : x - 1;
    if (!Number.isInteger(x) || x === 0 || V < 0 || V >= r.length / 3)
      throw new Error(d("The OBJ file has a face that references a missing vertex."));
    return V;
  };
  for (const C of n.split(/\r?\n/)) {
    const x = C.replace(/#.*/, "").trim();
    if (!x)
      continue;
    const [V, ...N] = x.split(/\s+/);
    if (V === "v") {
      const P = N.map(Number);
      if (P.length < 3 || P.slice(0, 3).some((q) => !Number.isFinite(q)))
        throw new Error(d("The OBJ file has an invalid vertex."));
      if (r.push(P[0], P[1], P[2]), s.push(P.length >= 6 && P.slice(3, 6).every(Number.isFinite) ? P.slice(3, 6) : void 0), r.length > pn * 4)
        throw new Error(d`The ${"OBJ"} file has invalid or excessive triangle data.`);
    } else if (V === "o" || V === "g") {
      const P = N.join(" ").trim();
      l && l.positions.length && (l = void 0), h = P, l && (l.name = P);
    } else if (V === "usemtl")
      u = N.join(" "), l && l.positions.length && o.has(u) && l.color !== o.get(u) ? l = void 0 : l && !l.positions.length && o.has(u) && (l.color = o.get(u));
    else if (V === "f") {
      const P = N.map(E);
      if (P.length < 3)
        continue;
      const q = $();
      y = !0;
      for (let Y = 1; Y + 1 < P.length; Y++)
        for (const j of [P[0], P[Y], P[Y + 1]]) {
          q.positions.push(r[3 * j], r[3 * j + 1], r[3 * j + 2]);
          const O = s[j];
          O && (q.colorSum ?? (q.colorSum = [0, 0, 0]), q.colorCount = (q.colorCount ?? 0) + 1, O.forEach((Q, ie) => q.colorSum[ie] += Q));
        }
      if (q.positions.length > pn)
        throw new Error(d`The ${"OBJ"} file has invalid or excessive triangle data.`);
    }
  }
  if (!y)
    throw new Error(d`The ${"OBJ"} file has no triangles.`);
  return Uo(i.map(({ colorSum: C, colorCount: x, ...V }) => ({ ...V, ...!V.color && C && x ? { color: Bo(...C.map((N) => N / x * 255)) } : {} })), "OBJ");
}
function Yu(e, t = "model.mtl") {
  if (e = e.filter((h) => !h.reference && !h.hole && h.indices.length > 0), !e.length)
    throw new Error(d("The design has no solid triangles to export"));
  const n = [...new Set(e.map((h) => (/^#[0-9a-f]{6}$/i.test(h.color) ? h.color : "#cccccc").toLowerCase()))], o = (h) => "color_" + h.slice(1), r = ["# CrispCAD OBJ, millimetres", `mtllib ${t}`];
  let s = 1;
  const i = (h) => String(+h.toPrecision(9));
  for (const h of e) {
    const u = (/^#[0-9a-f]{6}$/i.test(h.color) ? h.color : "#cccccc").toLowerCase();
    r.push(`o ${h.name.replace(/[\r\n]+/g, " ") || "Body"}`, `usemtl ${o(u)}`);
    for (let y = 0; y < h.positions.length; y += 3)
      r.push(`v ${i(h.positions[y])} ${i(h.positions[y + 1])} ${i(h.positions[y + 2])}`);
    for (let y = 0; y < h.indices.length; y += 3)
      r.push(`f ${h.indices[y] + s} ${h.indices[y + 1] + s} ${h.indices[y + 2] + s}`);
    s += h.positions.length / 3;
  }
  const l = ["# CrispCAD materials", ...n.flatMap((h) => {
    const [u, y, $] = [1, 3, 5].map((E) => parseInt(h.slice(E, E + 2), 16) / 255);
    return [`newmtl ${o(h)}`, `Kd ${+u.toFixed(6)} ${+y.toFixed(6)} ${+$.toFixed(6)}`, "Ka 0 0 0", "Ks 0 0 0", "d 1", "illum 1", ""];
  })];
  return { obj: r.join(`
`) + `
`, mtl: l.join(`
`) };
}
function td(e, t, n = []) {
  const { obj: o, mtl: r } = Yu(e, `${t}.mtl`);
  return No({ [`${t}.obj`]: Xt(n.map((s) => `# ${s}
`).join("") + o), [`${t}.mtl`]: Xt(r) });
}
const Ao = { char: 1, int8: 1, uchar: 1, uint8: 1, short: 2, int16: 2, ushort: 2, uint16: 2, int: 4, int32: 4, uint: 4, uint32: 4, float: 4, float32: 4, double: 8, float64: 8 }, Wu = {
  char: (e, t) => e.getInt8(t),
  int8: (e, t) => e.getInt8(t),
  uchar: (e, t) => e.getUint8(t),
  uint8: (e, t) => e.getUint8(t),
  short: (e, t, n) => e.getInt16(t, n),
  int16: (e, t, n) => e.getInt16(t, n),
  ushort: (e, t, n) => e.getUint16(t, n),
  uint16: (e, t, n) => e.getUint16(t, n),
  int: (e, t, n) => e.getInt32(t, n),
  int32: (e, t, n) => e.getInt32(t, n),
  uint: (e, t, n) => e.getUint32(t, n),
  uint32: (e, t, n) => e.getUint32(t, n),
  float: (e, t, n) => e.getFloat32(t, n),
  float32: (e, t, n) => e.getFloat32(t, n),
  double: (e, t, n) => e.getFloat64(t, n),
  float64: (e, t, n) => e.getFloat64(t, n)
}, ao = (e) => Object.hasOwn(Ao, e), bt = (e) => new Error(d`The PLY file cannot be read: ${e}`);
function Zu(e) {
  zo(e, "PLY");
  const t = new TextDecoder("latin1").decode(e.subarray(0, Math.min(e.length, 1048576))), n = t.search(/^end_header[ \t]*\r?$/m);
  if (!/^﻿?ply\r?\n/.test(t) || n < 0)
    throw bt("no ply header");
  const o = t.indexOf(`
`, n) + 1;
  let r;
  const s = [];
  for (const re of t.slice(0, o).split(/\r?\n/).map((ee) => ee.trim()).slice(1)) {
    if (!re || re === "end_header" || /^(comment|obj_info)\b/.test(re))
      continue;
    const ee = re.split(/\s+/);
    if (ee[0] === "format") {
      if (!["ascii", "binary_little_endian", "binary_big_endian"].includes(ee[1]) || ee[2] !== "1.0")
        throw bt(re);
      r = ee[1];
    } else if (ee[0] === "element") {
      const ae = Number(ee[2]);
      if (ee.length !== 3 || !Number.isSafeInteger(ae) || ae < 0)
        throw bt(re);
      s.push({ name: ee[1], count: ae, properties: [] });
    } else if (ee[0] === "property") {
      const ae = s.at(-1);
      if (!ae)
        throw bt(re);
      if (ee[1] === "list") {
        if (ee.length !== 5 || !ao(ee[2]) || !ao(ee[3]))
          throw bt(re);
        ae.properties.push({ kind: "list", countType: ee[2], itemType: ee[3], name: ee[4] });
      } else {
        if (ee.length !== 3 || !ao(ee[1]))
          throw bt(re);
        ae.properties.push({ kind: "scalar", type: ee[1], name: ee[2] });
      }
    } else
      throw bt(re);
  }
  if (!r)
    throw bt("no format");
  const i = s.find((re) => re.name === "vertex"), l = s.find((re) => re.name === "face");
  if (!i?.count || !l?.count)
    throw bt(d("it needs vertex and face elements"));
  if (i.count * 3 > pn * 4)
    throw new Error(d`The ${"PLY"} file has invalid or excessive triangle data.`);
  const h = (re) => i.properties.findIndex((ee) => ee.kind === "scalar" && ee.name === re), [u, y, $, E, C, x] = ["x", "y", "z", "red", "green", "blue"].map(h);
  if (u < 0 || y < 0 || $ < 0)
    throw bt(d("vertices need x, y and z"));
  const V = l.properties.findIndex((re) => re.kind === "list" && (re.name === "vertex_indices" || re.name === "vertex_index"));
  if (V < 0)
    throw bt(d("faces need vertex_indices"));
  const N = r === "ascii" ? new TextDecoder().decode(e.subarray(o)).split(/\s+/).filter(Boolean) : void 0, P = new DataView(e.buffer, e.byteOffset, e.byteLength), q = r === "binary_little_endian";
  let Y = 0, j = o;
  const O = (re) => {
    let ee;
    if (N) {
      if (Y >= N.length)
        throw bt(d("the data ends early"));
      ee = Number(N[Y++]);
    } else {
      if (j + Ao[re] > P.byteLength)
        throw bt(d("the data ends early"));
      ee = Wu[re](P, j, q), j += Ao[re];
    }
    if (!Number.isFinite(ee))
      throw bt(d("a value is not a number"));
    return ee;
  }, Q = [], ie = new Float64Array(i.count * 3), le = [0, 0, 0];
  let z = 0;
  const W = E >= 0 && i.properties[E].type.startsWith("float") ? 255 : 1;
  for (const re of s)
    for (let ee = 0; ee < re.count; ee++) {
      const ae = [];
      let ce;
      for (const [g, m] of re.properties.entries()) {
        if (m.kind === "scalar") {
          ae[g] = O(m.type);
          continue;
        }
        const b = O(m.countType);
        if (!Number.isSafeInteger(b) || b < 0 || b > 1e6)
          throw bt(d("a list has an invalid length"));
        const f = [];
        for (let k = 0; k < b; k++)
          f.push(O(m.itemType));
        re === l && g === V && (ce = f);
      }
      if (re === i)
        ie.set([ae[u], ae[y], ae[$]], 3 * ee), E >= 0 && C >= 0 && x >= 0 && (le[0] += ae[E] * W, le[1] += ae[C] * W, le[2] += ae[x] * W, z++);
      else if (re === l && ce) {
        if (ce.some((g) => !Number.isInteger(g) || g < 0 || g >= i.count))
          throw new Error(d("The PLY file has a face that references a missing vertex."));
        for (let g = 1; g + 1 < ce.length; g++)
          for (const m of [ce[0], ce[g], ce[g + 1]])
            Q.push(ie[3 * m], ie[3 * m + 1], ie[3 * m + 2]);
        if (Q.length > pn)
          throw new Error(d`The ${"PLY"} file has invalid or excessive triangle data.`);
      }
    }
  return Uo([{ name: "", positions: Q, indices: [], ...z ? { color: Bo(le[0] / z, le[1] / z, le[2] / z) } : {} }], "PLY");
}
const Ku = { micron: 1e-3, millimeter: 1, centimeter: 10, inch: 25.4, foot: 304.8, meter: 1e3 }, fn = `(?:[^<>"']|"[^"<]*"|'[^'<]*')*`;
function Qe(e, t) {
  for (const n of e.matchAll(/(?:^|\s)([^\s=]+)\s*=\s*(?:"([^"]*)"|'([^']*)')/g))
    if (n[1] === t)
      return n[2] ?? n[3];
}
const Xu = (e) => e.replace(/&lt;/g, "<").replace(/&gt;/g, ">").replace(/&quot;/g, '"').replace(/&apos;/g, "'").replace(/&amp;/g, "&");
function co(e) {
  if (e === void 0)
    return [1, 0, 0, 0, 0, 1, 0, 0, 0, 0, 1, 0];
  const t = e.trim().split(/\s+/).map(Number);
  if (t.length !== 12 || t.some((n) => !Number.isFinite(n)))
    throw new Error(d("The 3MF file has an invalid transform."));
  return [t[0], t[3], t[6], t[9], t[1], t[4], t[7], t[10], t[2], t[5], t[8], t[11]];
}
function Gu(e, t) {
  const n = new Array(12).fill(0);
  for (let o = 0; o < 3; o++) {
    for (let r = 0; r < 3; r++)
      n[o * 4 + r] = e[o * 4] * t[r] + e[o * 4 + 1] * t[4 + r] + e[o * 4 + 2] * t[8 + r];
    n[o * 4 + 3] = e[o * 4] * t[3] + e[o * 4 + 1] * t[7] + e[o * 4 + 2] * t[11] + e[o * 4 + 3];
  }
  return n;
}
const ai = (e) => e[0] * (e[5] * e[10] - e[6] * e[9]) - e[1] * (e[4] * e[10] - e[6] * e[8]) + e[2] * (e[4] * e[9] - e[5] * e[8]), Hu = (e) => e && /^#[0-9a-f]{6}([0-9a-f]{2})?$/i.test(e) ? e.slice(0, 7).toLowerCase() : void 0;
function Qu(e) {
  zo(e, "3MF");
  let t;
  try {
    t = Ri(e);
  } catch {
    throw new Error(d("The 3MF file is not a readable ZIP archive."));
  }
  const n = (x) => `/${x.replace(/^\/+/, "")}`.toLowerCase(), o = new Map(Object.keys(t).map((x) => [n(x), x])), r = (x) => {
    const V = o.get(n(x));
    return V === void 0 ? void 0 : new TextDecoder().decode(t[V]);
  };
  let s;
  const i = r("_rels/.rels");
  if (i)
    for (const x of i.matchAll(/<Relationship\b([^>]*)\/?>/gi)) {
      const V = Qe(x[1], "Target");
      if (V && /3dmodel$/.test(Qe(x[1], "Type") ?? "") && o.has(n(V))) {
        s = V;
        break;
      }
    }
  if (s ?? (s = o.has(n("3D/3dmodel.model")) ? "3D/3dmodel.model" : void 0), !s || r(s) === void 0)
    throw new Error(d("The 3MF file has no 3D model part."));
  const l = /* @__PURE__ */ new Map(), h = (x) => {
    const V = l.get(n(x));
    if (V)
      return V;
    const N = r(x);
    if (N === void 0)
      throw new Error(d`The 3MF file is missing the model part ${x}.`);
    const P = new RegExp(`<model\\b(${fn})>`, "i").exec(N)?.[1] ?? "", q = Ku[Qe(P, "unit") ?? "millimeter"];
    if (q === void 0)
      throw new Error(d("The 3MF file uses an unsupported unit."));
    const Y = [...P.matchAll(/(?:^|\s)xmlns:([A-Za-z_][\w.-]*)\s*=\s*"([^"]*)"/g)].find((z) => z[2] === "http://schemas.microsoft.com/3dmanufacturing/production/2015/06")?.[1], j = /* @__PURE__ */ new Map();
    for (const z of N.matchAll(new RegExp(`<(?:[\\w]+:)?(basematerials|colorgroup)\\b(${fn})>([\\s\\S]*?)</(?:[\\w]+:)?\\1\\s*>`, "gi"))) {
      const W = Qe(z[2], "id");
      W && j.set(W, [...z[3].matchAll(new RegExp(`<(?:[\\w]+:)?(?:base|color)\\b(${fn})/?>`, "gi"))].map((re) => Hu(Qe(re[1], "displaycolor") ?? Qe(re[1], "color")) ?? ""));
    }
    const O = (z, W) => z === void 0 ? void 0 : j.get(z)?.[Number(W ?? 0)] || void 0, Q = /* @__PURE__ */ new Map();
    for (const z of N.matchAll(new RegExp(`<object\\b(${fn})>([\\s\\S]*?)</object\\s*>`, "gi"))) {
      const W = Qe(z[1], "id");
      if (!W)
        continue;
      const re = { name: Qe(z[1], "name") !== void 0 ? Xu(Qe(z[1], "name")) : void 0, color: O(Qe(z[1], "pid"), Qe(z[1], "pindex")) }, ee = /<mesh\b[^>]*>([\s\S]*?)<\/mesh\s*>/i.exec(z[2])?.[1];
      if (ee !== void 0) {
        const ae = [];
        for (const m of ee.matchAll(/<vertex\b([^>]*)\/?\s*>/gi))
          ae.push(...["x", "y", "z"].map((b) => Number(Qe(m[1], b))));
        if (ae.some((m) => !Number.isFinite(m)))
          throw new Error(d("The 3MF file has invalid vertex coordinates."));
        const ce = [], g = [];
        for (const m of ee.matchAll(/<triangle\b([^>]*)\/?\s*>/gi)) {
          const b = ["v1", "v2", "v3"].map((f) => Number(Qe(m[1], f)));
          if (b.some((f) => !Number.isInteger(f) || f < 0 || f >= ae.length / 3))
            throw new Error(d("The 3MF file has a triangle that references a missing vertex."));
          if (ce.push(b), g.push(O(Qe(m[1], "pid") ?? Qe(z[1], "pid"), Qe(m[1], "p1"))), ce.length * 9 > pn)
            throw new Error(d`The ${"3MF"} file has invalid or excessive triangle data.`);
        }
        re.mesh = { vertices: ae, triangles: ce, colors: g };
      } else {
        const ae = /<components\b[^>]*>([\s\S]*?)<\/components\s*>/i.exec(z[2])?.[1] ?? "";
        re.components = [...ae.matchAll(new RegExp(`<component\\b(${fn})>`, "gi"))].map((ce) => ({ objectId: Qe(ce[1], "objectid") ?? "", ...Y && Qe(ce[1], `${Y}:path`) ? { path: Qe(ce[1], `${Y}:path`) } : {}, transform: co(Qe(ce[1], "transform")) }));
      }
      Q.set(W, re);
    }
    const ie = new RegExp(`<build\\b${fn}(?:/\\s*>|>([\\s\\S]*?)</build\\s*>)`, "i").exec(N), le = { unit: q, objects: Q, ...ie ? { build: ie[1] ?? "" } : {}, ...Y ? { pathAttribute: `${Y}:path` } : {} };
    return l.set(n(x), le), le;
  }, u = h(s), y = [];
  let $ = 0;
  const E = (x, V, N, P, q) => {
    if (q > 64)
      throw new Error(d("The 3MF file nests components too deeply."));
    const Y = V ? h(V) : u, j = Y.objects.get(x);
    if (!j)
      throw new Error(d`The 3MF file references a missing object ${x}.`);
    if (P.color ?? (P.color = j.color), j.components) {
      for (const le of j.components)
        E(le.objectId, le.path ?? V, Gu(N, le.transform), P, q + 1);
      return;
    }
    const O = j.mesh, Q = ai(N) < 0, ie = u.unit;
    if (ai(N) === 0)
      throw new Error(d("The 3MF file has an invalid transform."));
    if (P.color ?? (P.color = O.colors.find(Boolean)), $ += O.triangles.length, $ * 9 > pn)
      throw new Error(d`The ${"3MF"} file has invalid or excessive triangle data.`);
    for (const [le, z, W] of O.triangles)
      for (const re of Q ? [le, W, z] : [le, z, W]) {
        const ee = O.vertices[3 * re], ae = O.vertices[3 * re + 1], ce = O.vertices[3 * re + 2];
        P.positions.push((N[0] * ee + N[1] * ae + N[2] * ce + N[3]) * ie, (N[4] * ee + N[5] * ae + N[6] * ce + N[7]) * ie, (N[8] * ee + N[9] * ae + N[10] * ce + N[11]) * ie);
      }
  }, C = u.build !== void 0 ? [...u.build.matchAll(new RegExp(`<item\\b(${fn})>`, "gi"))].map((x) => ({ objectId: Qe(x[1], "objectid") ?? "", path: u.pathAttribute ? Qe(x[1], u.pathAttribute) : void 0, transform: co(Qe(x[1], "transform")) })) : [...u.objects.keys()].map((x) => ({ objectId: x, path: void 0, transform: co(void 0) }));
  for (const x of C) {
    const N = { name: (x.path ? h(x.path) : u).objects.get(x.objectId)?.name?.trim() || d`Object ${x.objectId}`, positions: [], indices: [], ...x.path ? {} : { objectId: x.objectId } };
    E(x.objectId, x.path, x.transform, N, 0), y.push(N);
  }
  return Uo(y, "3MF");
}
const Ut = 1048576, nd = Object.freeze({ maxFileBytes: 16 * Ut, maxProjectJsonBytes: 16 * Ut, maxEntries: 4096, maxExpandedBytes: 64 * Ut, maxEntryBytes: 16 * Ut, maxRatio: 1e3, maxNodes: 2e3, maxStates: 5001, maxDepth: 16, maxMeshCoordinates: 75e4 }), wa = Object.freeze({ maxFileBytes: 64 * Ut, maxProjectJsonBytes: 64 * Ut, maxEntries: 4096, maxExpandedBytes: 256 * Ut, maxEntryBytes: 64 * Ut, maxRatio: 1e3, maxNodes: 1e4, maxStates: 5001, maxDepth: 32, maxMeshCoordinates: 3e6 }), ef = ["com.layerling.project", "com.sketchforge.project"], lo = 4, St = (e) => !!e && typeof e == "object" && !Array.isArray(e), Bt = (e, t = 512) => typeof e == "string" && e.length > 0 && e.length <= t, ze = (e) => {
  throw new Et(d`The .lyl file is malformed: ${e}.`);
}, tf = ["x", "z", "elevation", "rotation", "rotationX", "rotationZ"], nf = ["width", "depth", "height"];
function rf(e, t = wa) {
  if (!e.byteLength)
    throw new Et(d("The .lyl file is empty."));
  if (e.byteLength > t.maxFileBytes)
    throw new Et(d`The .lyl file is larger than ${Math.floor(t.maxFileBytes / Ut)} MiB.`);
  if (e.find((z) => z > 32) === 123)
    throw new Et(d("This is a plain-JSON layerling prototype file (format version 0). Open it in layerling and save it again to get a current .lyl file."));
  const o = il(e, t), r = o.get("project.json") ?? ze(d("project.json is missing"));
  if (r.size > t.maxProjectJsonBytes)
    throw new Et(d`project.json in the .lyl file is larger than ${Math.floor(t.maxProjectJsonBytes / Ut)} MiB.`);
  let s;
  try {
    s = JSON.parse(new TextDecoder("utf-8", { fatal: !0 }).decode(Is(e, r)));
  } catch (z) {
    if (z instanceof Et)
      throw z;
    ze(d("project.json is not valid JSON"));
  }
  St(s) || ze(d("project.json is not an object"));
  const i = s;
  if (!ef.includes(i.schema))
    throw new Et(d`The .lyl file is not a layerling project (schema ${String(i.schema).slice(0, 60)}).`);
  const l = i.formatVersion, h = i.minimumReaderVersion ?? l;
  if ((!Number.isInteger(l) || l < 1 || !Number.isInteger(h) || h < 1) && ze(d("the format version")), l > lo || h > lo)
    throw new Et(d`The .lyl file needs a reader for format version ${Math.max(l, h)}; CrispCAD reads versions 1 to ${lo}.`);
  const u = St(i.metadata) ? i.metadata : {};
  i.assets !== void 0 && !Array.isArray(i.assets) && ze(d("the asset list"));
  const y = /* @__PURE__ */ new Map(), $ = /* @__PURE__ */ new Map();
  for (const z of i.assets ?? []) {
    (!St(z) || !Bt(z.id, 200) || !Bt(z.kind, 64) || !Bt(z.path, 400) || !Number.isInteger(z.byteLength) || z.byteLength < 0 || typeof z.sha256 != "string" || !/^[0-9a-f]{64}$/.test(z.sha256)) && ze(d("an asset record"));
    const W = z;
    y.has(W.id) && ze(d`asset ${W.id} is listed twice`), W.path.startsWith("assets/") || ze(d`asset ${W.id} lies outside assets/`);
    const re = o.get(W.path) ?? ze(d`asset ${W.id} is missing`);
    re.size !== W.byteLength && ze(d`asset ${W.id} has the wrong length`), W.kind === "attachment" && l < 3 && ze(d("attachments in a package older than version 3")), y.set(W.id, W), $.set(W.id, re);
  }
  const E = /* @__PURE__ */ new Map();
  for (const [z, W] of $) {
    const re = Is(e, W);
    Po(re) !== y.get(z).sha256 && ze(d`asset ${z} does not match its SHA-256`), (y.get(z).kind === "derived-mesh" || y.get(z).kind === "source") && E.set(z, re);
  }
  const C = (z) => E.get(z) ?? ze(d`asset ${z} is not geometry`);
  i.attachments !== void 0 && (Array.isArray(i.attachments) || ze(d("the attachment list")), l < 3 && i.attachments.length && ze(d("attachments in a package older than version 3"))), (!Array.isArray(i.states) || !i.states.length) && ze(d("the state list"));
  const x = i.states;
  if (x.length > t.maxStates)
    throw new Et(d`The .lyl file has more than ${t.maxStates} undo states.`);
  const V = /* @__PURE__ */ new Set();
  for (const z of x)
    (!St(z) || !Bt(z.id, 200)) && ze(d("a state")), V.has(z.id) && ze(d("a state is listed twice")), V.add(z.id);
  let N = i.sceneStateId;
  if (N === void 0 && St(i.history) && Array.isArray(i.history.entries) && Number.isInteger(i.history.index)) {
    const z = i.history.entries[i.history.index];
    St(z) && (N = z.stateId);
  }
  N === void 0 && x.length === 1 && (N = x[0].id), (!Bt(N, 200) || !V.has(N)) && ze(d("the current state is missing"));
  const P = x.find((z) => z.id === N);
  if ((!Array.isArray(P.nodes) || !Array.isArray(P.rootNodeIds)) && ze(d("the current state has no nodes")), P.nodes.length > t.maxNodes)
    throw new Et(d`The .lyl file has more than ${t.maxNodes} objects.`);
  const q = /* @__PURE__ */ new Map();
  for (const z of P.nodes) {
    (!St(z) || !Bt(z.nodeId, 1024) || !St(z.definition)) && ze(d("an object node"));
    const W = z, re = W.definition;
    q.has(W.nodeId) && ze(d`object ${String(W.nodeId).slice(0, 80)} is listed twice`), Bt(re.kind, 64) || ze(d`object ${String(re.name ?? W.nodeId).slice(0, 80)} has no kind`);
    for (const ae of tf)
      re[ae] !== void 0 && (typeof re[ae] != "number" || !Number.isFinite(re[ae]) || Math.abs(re[ae]) > 1e7) && ze(d`object ${String(re.name ?? W.nodeId).slice(0, 80)} has an invalid ${ae}`);
    for (const ae of nf)
      (typeof re[ae] != "number" || !Number.isFinite(re[ae]) || re[ae] < 0 || re[ae] > 1e7) && ze(d`object ${String(re.name ?? W.nodeId).slice(0, 80)} has an invalid ${ae}`);
    if (W.importedMesh !== void 0) {
      St(W.importedMesh) || ze(d("an imported mesh record"));
      const ae = W.importedMesh;
      for (const ce of ["meshAssetId", "sourceAssetId"])
        ae[ce] !== void 0 && (!Bt(ae[ce], 200) || !y.has(ae[ce])) && ze(d`object ${String(re.name ?? W.nodeId).slice(0, 80)} refers to a missing asset`);
    }
    const ee = W.groupedShapeNodeIds ?? [];
    (!Array.isArray(ee) || ee.some((ae) => !Bt(ae, 1024))) && ze(d("a group member list")), q.set(W.nodeId, { nodeId: W.nodeId, objectType: typeof W.objectType == "string" ? W.objectType : "native", definition: re, ...W.importedMesh ? { importedMesh: W.importedMesh } : {}, children: ee, raw: W });
  }
  const Y = P.rootNodeIds;
  Y.some((z) => typeof z != "string" || !q.has(z)) && ze(d("a top-level object is missing")), new Set(Y).size !== Y.length && ze(d("a top-level object is listed twice"));
  const j = /* @__PURE__ */ new Map();
  for (const z of q.values())
    for (const W of z.children)
      q.has(W) || ze(d`group ${String(z.definition.name ?? z.nodeId).slice(0, 80)} has a missing member`), (j.has(W) || Y.includes(W)) && ze(d("an object belongs to two groups")), j.set(W, z.nodeId);
  const O = (z) => {
    let W = 0;
    for (let re = z; re !== void 0 && !(++W > t.maxDepth + 1); re = j.get(re))
      ;
    return W;
  };
  for (const z of q.keys())
    if (O(z) > t.maxDepth)
      throw new Et(d`Groups in the .lyl file nest deeper than ${t.maxDepth} levels (or form a cycle).`);
  const Q = /* @__PURE__ */ new Set(), ie = (z) => {
    if (!Q.has(z)) {
      Q.add(z);
      for (const W of q.get(z).children)
        ie(W);
    }
  };
  Y.forEach((z) => ie(z));
  for (const z of q.keys())
    Q.has(z) || ze(d("an object belongs to no group and is not top-level"));
  const le = (z) => Array.isArray(z) ? z : [];
  return {
    name: Bt(u.projectName, 200) ? u.projectName : "",
    formatVersion: l,
    schema: i.schema,
    ...typeof i.createdWithVersion == "string" ? { createdWithVersion: i.createdWithVersion.slice(0, 40) } : {},
    ...typeof u.units == "string" ? { units: u.units } : {},
    roots: Y,
    nodes: q,
    assets: y,
    groups: le(i.groups).filter(St),
    features: le(i.features).filter(St),
    sketches: le(i.sketches).length,
    exactCad: le(i.exactCad).length,
    attachments: le(i.attachments).length,
    states: x.length,
    workplanes: le(i.workplanes).filter((z) => St(z) && z.kind !== "base").length,
    editor: St(i.editor) ? i.editor : void 0,
    thumbnail: o.has("thumbnail.png"),
    asset: C
  };
}
const xa = [1, 0, 0, 0, 1, 0, 0, 0, 1], In = (e, t) => {
  const n = new Array(9).fill(0);
  for (let o = 0; o < 3; o++)
    for (let r = 0; r < 3; r++)
      for (let s = 0; s < 3; s++)
        n[o * 3 + r] += e[o * 3 + s] * t[s * 3 + r];
  return n;
}, Ir = (e, t) => [e[0] * t[0] + e[1] * t[1] + e[2] * t[2], e[3] * t[0] + e[4] * t[1] + e[5] * t[2], e[6] * t[0] + e[7] * t[1] + e[8] * t[2]], ka = (e, t) => [e[0] + t[0], e[1] + t[1], e[2] + t[2]], $a = (e) => [e[0], e[3], e[6], e[1], e[4], e[7], e[2], e[5], e[8]];
function uo(e, t) {
  const n = t * Math.PI / 180, o = Math.cos(n), r = Math.sin(n);
  return e === "x" ? [1, 0, 0, 0, o, -r, 0, r, o] : e === "y" ? [o, 0, r, 0, 1, 0, -r, 0, o] : [o, -r, 0, r, o, 0, 0, 0, 1];
}
const Co = [1, 0, 0, 0, 0, -1, 0, 1, 0], of = (e) => Ir(Co, e), Yn = (e) => Math.abs(e) < 1e-9 ? 0 : Number(e.toFixed(9)), sf = { origin: [0, 0, 0], R: xa, scale: [1, 1, 1] }, We = (e, t, n = 0) => typeof e[t] == "number" && Number.isFinite(e[t]) ? e[t] : n, af = (e) => typeof e.color == "string" && /^#[0-9a-fA-F]{6}$/.test(e.color) ? e.color.toLowerCase() : "#9aa7b4", cf = (e, t) => (typeof e.name == "string" && e.name.trim() ? e.name.trim() : t).replace(/[\u0000-\u001f]/g, " ").slice(0, 150), lf = /* @__PURE__ */ new Set(["id", "name", "kind", "color", "x", "z", "elevation", "size", "width", "depth", "height", "rotation", "rotationX", "rotationZ", "locked", "hidden", "hole", "steps", "segments", "transparent"]), va = (e) => e == null || e === !1 || e === 0 || e === "" || Array.isArray(e) && !e.length || typeof e == "object" && e !== null && !Array.isArray(e) && !Object.keys(e).length, jt = (e, t) => {
  const n = al(e);
  return cl({ ...n, values: { ...n.values, ...t } });
}, tn = 32, uf = {
  box: { keys: ["radius"], build: (e, t, n, o) => ({ node: { kind: "box", size: [t, o, n] } }) },
  cylinder: { keys: [], build: (e, t, n, o, r) => Math.abs(t - o) < 1e-9 ? { node: { kind: "cylinder", radius: t / 2, height: n, segments: 64 } } : r(jt("ellipse", { width: t, depth: o, height: n, segments: tn })) },
  ellipse: { keys: [], build: (e, t, n, o, r) => r(jt("ellipse", { width: t, depth: o, height: n, segments: tn })) },
  sphere: { keys: [], build: (e, t, n, o) => ({ node: { kind: "sphere", radius: t / 2, segments: 48 }, scale: [1, o / t, n / t] }) },
  cone: { keys: ["topRadius", "baseRadius"], build: (e, t, n, o, r) => {
    const s = We(e, "baseRadius", t / 2), i = s > 0 ? We(e, "topRadius", 0) / s * t / 2 : 0, l = i > 1e-9 ? r(jt("frustum", { bottomDiameter: t, topDiameter: 2 * i, height: n, segments: tn })) : r(jt("cone", { diameter: t, height: n, segments: tn }));
    return l && { ...l, scale: [1, o / t, 1] };
  } },
  halfSphere: { keys: [], build: (e, t, n, o, r) => {
    const s = r(jt("hemisphere", { radius: t / 2, profileSegments: 16, segments: tn }));
    return s && { ...s, scale: [1, o / t, n / (t / 2)] };
  } },
  paraboloid: { keys: [], build: (e, t, n, o, r) => {
    const s = r(jt("paraboloid", { diameter: t, height: n, profileSegments: 16, segments: tn }));
    return s && { ...s, scale: [1, o / t, 1] };
  } },
  torus: { keys: ["torusTubeRatio"], build: (e, t, n, o, r) => {
    const s = n / 2, i = t / 2 - s;
    if (!(i > s * 0.05))
      return;
    const l = r(jt("torus", { majorRadius: i, tubeRadius: s, segments: tn, tubeSegments: 24 }));
    return l && { ...l, scale: [1, o / t, 1] };
  } },
  tube: { keys: ["bevel"], build: (e, t, n, o, r) => {
    const s = We(e, "bevel", t / 4);
    if (!(s > 0 && s < t / 2))
      return;
    const i = r(jt("tube", { outerDiameter: t, wallThickness: s, height: n, segments: tn }));
    return i && { ...i, scale: [1, o / t, 1] };
  } },
  polygon: { keys: ["sides", "polygonRoof"], build: (e, t, n, o, r) => {
    const s = Math.round(We(e, "sides", 6));
    if (s < 3 || s > 32)
      return;
    const i = r(jt("polygon", { diameter: 2, height: n, sides: s }));
    if (!i)
      return;
    const l = Array.from({ length: s }, ($, E) => Math.sin(2 * Math.PI * E / s)), h = Array.from({ length: s }, ($, E) => -Math.cos(2 * Math.PI * E / s)), u = Math.max(...l) - Math.min(...l), y = Math.max(...h) - Math.min(...h);
    return { ...i, scale: [t / u, o / y, 1] };
  } },
  pyramid: { keys: ["sides", "topWidth", "topDepth"], build: (e, t, n, o, r) => Math.round(We(e, "sides", 4)) === 4 && !We(e, "topWidth") && !We(e, "topDepth") ? r(jt("pyramid", { width: t, depth: o, height: n })) : void 0 },
  wedge: { keys: [], build: (e, t, n, o, r) => r(jt("wedge", { width: t, depth: o, height: n })) },
  // Layerling rounds the upright edges only (topBottomFillet rounds top and bottom, listed if set);
  // CrispCAD's rounded-box rounds every edge, so the body is built as a prism mesh of that outline.
  roundedBox: { keys: ["cornerFillet", "roundedBoxQuality"], build: (e, t, n, o) => ({ node: ff(t, o, n, Math.min(Math.max(We(e, "cornerFillet", 0), 0), t / 2, o / 2), Math.max(2, Math.min(32, Math.round(We(e, "roundedBoxQuality", 8))))), mesh: !0 }) },
  slot: { keys: ["bevel"], build: (e, t, n, o, r) => t >= o ? r(jt("capsule", { length: t, width: o, height: n, segments: 24 })) : void 0 }
};
function ff(e, t, n, o, r) {
  const s = [], i = [[e / 2 - o, t / 2 - o, 0], [-e / 2 + o, t / 2 - o, 90], [-e / 2 + o, -t / 2 + o, 180], [e / 2 - o, -t / 2 + o, 270]];
  for (const [$, E, C] of i)
    for (let x = 0; x <= (o > 0 ? r : 0); x++) {
      const V = (C + 90 * x / r) * Math.PI / 180;
      s.push([$ + o * Math.cos(V), E + o * Math.sin(V)]);
    }
  const l = [], h = s.length, u = -n / 2, y = n / 2;
  for (let $ = 0; $ < h; $++) {
    const [E, C] = s[$], [x, V] = s[($ + 1) % h];
    l.push(0, 0, y, E, C, y, x, V, y, 0, 0, u, x, V, u, E, C, u, E, C, u, x, V, u, x, V, y, E, C, u, x, V, y, E, C, y);
  }
  return { kind: "mesh", positions: l.map(Yn), indices: Sa(l) };
}
function df(e, t) {
  const n = [];
  return e === "box" && We(t, "radius") > 0 && n.push(d("rounded edges")), ["cylinder", "ellipse", "slot"].includes(e) && We(t, "bevel") > 0 && n.push(d("bevelled edges")), e === "roundedBox" && We(t, "topBottomFillet") > 0 && n.push(d("rounded top and bottom")), n;
}
function ft(e, t, n, o = 1) {
  const r = e.get(t) ?? { count: 0, names: [] };
  r.count += o, r.names.length < 5 && n && !r.names.includes(n) && r.names.push(n), e.set(t, r);
}
function hf(e, t) {
  const n = In(In(uo("x", We(e, "rotationX")), uo("y", We(e, "rotation"))), uo("z", We(e, "rotationZ"))), o = t.scale, r = Math.abs(o[0] - o[1]) < 1e-9 && Math.abs(o[1] - o[2]) < 1e-9;
  let s = [We(e, "width"), We(e, "height"), We(e, "depth")], i = !0;
  if (r)
    s = [s[0] * o[0], s[1] * o[0], s[2] * o[0]];
  else if (n.every((u) => Math.abs(u) < 1e-9 || Math.abs(Math.abs(u) - 1) < 1e-9)) {
    const u = $a(n).map(Math.abs), y = Ir(u, o);
    s = [s[0] * y[0], s[1] * y[1], s[2] * y[2]];
  } else
    i = !1;
  const l = [We(e, "x") * o[0], (We(e, "elevation") + We(e, "height") / 2) * o[1], We(e, "z") * o[2]];
  return { centre: ka(t.origin, Ir(t.R, l)), R: In(t.R, n), size: s, scaled: !r || Math.abs(o[0] - 1) > 1e-9, ok: i };
}
function ci(e, t, n = [1, 1, 1], o = xa) {
  const r = jo(In(In(In(Co, t), $a(Co)), o));
  return { position: of(e).map(Yn), rotation: r.map(Yn), scale: n.map((s) => Yn(s)) };
}
function pf(e) {
  if (e.length < 16)
    return;
  const t = new TextDecoder().decode(e.subarray(0, 8));
  if (t !== "LYLMSH1\0" && t !== "SKFMSH1\0")
    return;
  const n = new DataView(e.buffer, e.byteOffset, e.byteLength), o = n.getUint32(8, !0), r = n.getUint32(12, !0);
  if (o % 9 || o === 0 || r !== 0 && r !== o || e.length !== 16 + 8 * (o + r))
    return;
  const s = new Array(o);
  for (let i = 0; i < o; i++) {
    const l = n.getFloat64(16 + 8 * i, !0);
    if (!Number.isFinite(l) || Math.abs(l) > 1e7)
      return;
    s[i] = l;
  }
  return s;
}
function Ma(e) {
  const t = [1 / 0, 1 / 0, 1 / 0], n = [-1 / 0, -1 / 0, -1 / 0];
  for (let o = 0; o < e.length; o += 3)
    for (let r = 0; r < 3; r++)
      t[r] = Math.min(t[r], e[o + r]), n[r] = Math.max(n[r], e[o + r]);
  return { min: t, max: n };
}
function mf(e, t) {
  const n = Ma(e), o = n.min.map((l, h) => (l + n.max[h]) / 2), r = n.min.map((l, h) => n.max[h] - l), s = [t[0], t[2], t[1]], i = r.map((l, h) => l > 1e-12 ? s[h] / l : 1);
  return e.map((l, h) => Yn((l - o[h % 3]) * i[h % 3]));
}
const Sa = (e) => Array.from({ length: e.length / 3 }, (t, n) => n);
function gf(e, t) {
  const n = t.importedMesh, o = t.definition, r = typeof n?.meshAssetId == "string" ? n.meshAssetId : void 0, s = typeof n?.sourceAssetId == "string" ? n.sourceAssetId : void 0;
  if (s) {
    const i = e.project.assets.get(s), l = String(i.sourceFormat ?? i.path.split(".").pop() ?? "").toLowerCase(), h = e.project.asset(s);
    if (["stl", "obj", "3mf"].includes(l)) {
      let u;
      try {
        l === "stl" ? u = da(h).positions : u = (ya(`source.${l}`, h) ?? []).flatMap((y) => y.positions);
      } catch {
        if (!r)
          return { reason: d`${l.toUpperCase()} source that cannot be read` };
        u = [];
      }
      if (u.length) {
        const y = [We(n, "baseWidth", NaN), We(n, "baseDepth", NaN), We(n, "baseHeight", NaN)], $ = Ma(u), E = $.min.map((x, V) => $.max[V] - x), C = (x) => y.every((V, N) => !Number.isFinite(V) || Math.abs(V - x[N]) <= 1e-3 * Math.max(1, V));
        if (!C(E) && C([E[0], E[2], E[1]]))
          for (let x = 0; x < u.length; x += 3) {
            const V = u[x + 1];
            u[x + 1] = -u[x + 2], u[x + 2] = V;
          }
        return { positions: u };
      }
    } else if (!r)
      return { reason: d`${l.toUpperCase() || "?"} source (import it on its own)` };
  }
  if (r) {
    const i = pf(e.project.asset(r));
    if (!i)
      return { reason: d("mesh asset in an unknown layout") };
    const l = new Array(i.length);
    for (let h = 0; h < i.length; h += 3)
      l[h] = i[h], l[h + 1] = -i[h + 2], l[h + 2] = i[h + 1];
    return { positions: l };
  }
  return { reason: d`${String(o.kind)} without geometry` };
}
function dr(e, t) {
  const n = Me();
  return e.fragment.nodes[n] = { ...t, id: n }, n;
}
function bf(e) {
  return (t) => {
    if (!e.generated)
      return;
    const n = e.generated(t, t.preset), o = n.nodes[n.roots[0]];
    if (n.roots.length !== 1 || !o)
      return;
    const { id: r, name: s, color: i, transform: l, ...h } = o;
    return { node: h, version: n.version, preset: !0 };
  };
}
function li(e, t, n, o) {
  for (const [r, s] of Object.entries(t))
    lf.has(r) || o.includes(r) || r.startsWith("grouped") || r === "groupOperation" || r === "multicolor" || va(s) || ft(e.simplified, d`setting ${r}`, n);
}
function Io(e, t, n, o, r) {
  const s = e.project.nodes.get(t), i = s.definition, l = String(i.kind), h = cf(i, l), u = hf(i, n), y = af(i), $ = i.hole === !0 ? { role: "hole" } : {};
  i.locked === !0 && ft(e.simplified, d("lock"), h), i.hidden === !0 && o && ft(e.simplified, d("hidden state of a group member"), h);
  const E = e.project.features.some((j) => j.outputObjectId === i.id && !["group", "boolean-subtraction", "boolean-intersection", "boolean-union"].includes(String(j.type))), C = s.children.length > 0, x = (j) => {
    const O = gf(e, s);
    if ("reason" in O)
      return ft(e.skipped, j ?? O.reason, h), [];
    if (!u.ok)
      return ft(e.skipped, d("turned member of a group resized out of proportion"), h), [];
    if (e.coordinates += O.positions.length, e.coordinates > e.limits.maxMeshCoordinates)
      throw new Et(d`The meshes in the .lyl file have more than ${e.limits.maxMeshCoordinates / 3} vertices.`);
    const Q = mf(O.positions, u.size);
    return e.meshes++, j && ft(e.simplified, j, h), [dr(e, { kind: "mesh", positions: Q, indices: Sa(Q), name: h, color: y, ...$, transform: ci(u.centre, u.R) })];
  };
  if (C) {
    const j = String(i.groupOperation ?? "group"), O = e.project.groups.find((ce) => ce.objectId === i.id || ce.nodeId === t), Q = String(O?.operation ?? ""), ie = { origin: ka(u.centre, Ir(u.R, [0, -u.size[1] / 2, 0])), R: u.R, scale: [1, 1, 1].map((ce, g) => {
      const m = We(i, ["groupedBaseWidth", "groupedBaseHeight", "groupedBaseDepth"][g], NaN), b = [We(i, "width"), We(i, "height"), We(i, "depth")][g];
      return Number.isFinite(m) && m > 1e-12 ? u.size[g] / m : u.size[g] / Math.max(b, 1e-12);
    }) };
    if (j === "bundle" && !o) {
      if (E)
        return x(d("bundle with a baked edge treatment, kept as a mesh"));
      const ce = Me(), g = [];
      e.groupsOut.push({ id: ce, name: h, members: g, ...r ? { parent: r } : {} }), e.bundles++;
      for (const m of s.children)
        g.push(...Io(e, m, ie, !1, ce));
      return i.hidden === !0 && e.suppressed.push(...g), [];
    }
    const le = j === "intersect" || j === "intersection" || Q === "boolean-intersection";
    if (E || !(j === "group" || j === "bundle" || le))
      return x(E ? d("group with a baked edge treatment, kept as a mesh") : d`group operation ${j}, kept as a mesh`);
    const W = { nodes: new Set(Object.keys(e.fragment.nodes)), skipped: structuredClone([...e.skipped]), simplified: structuredClone([...e.simplified]), counts: [e.editable, e.meshes, e.groups, e.coordinates] }, re = s.children.flatMap((ce) => Io(e, ce, ie, !0));
    if (re.length !== s.children.length || j === "bundle" && s.children.some((ce) => e.project.nodes.get(ce).definition.hole === !0)) {
      for (const ce of Object.keys(e.fragment.nodes))
        W.nodes.has(ce) || delete e.fragment.nodes[ce];
      e.skipped.clear();
      for (const [ce, g] of W.skipped)
        e.skipped.set(ce, g);
      e.simplified.clear();
      for (const [ce, g] of W.simplified)
        e.simplified.set(ce, g);
      return [e.editable, e.meshes, e.groups, e.coordinates] = W.counts, x(d("group with parts that cannot be rebuilt, kept as a mesh"));
    }
    e.groups++;
    const ae = re.some((ce) => e.fragment.nodes[ce].role === "hole");
    if (le)
      return [dr(e, { kind: "boolean", operation: "intersect", inputs: re, name: h, color: y, ...$, transform: { position: [0, 0, 0], rotation: [0, 0, 0], scale: [1, 1, 1] } })];
    if (j === "bundle")
      for (const ce of re)
        delete e.fragment.nodes[ce].role;
    return [dr(e, { kind: "boolean", operation: "union", inputs: re, ...ae ? { useHoleRoles: !0 } : {}, name: h, color: y, ...$, transform: { position: [0, 0, 0], rotation: [0, 0, 0], scale: [1, 1, 1] } })];
  }
  if (s.importedMesh && (s.importedMesh.sourceAssetId || s.importedMesh.meshAssetId) || l === "mesh")
    return li(e, i, h, []), x(E ? d("baked edge treatment, kept as a mesh") : void 0);
  const V = uf[l];
  if (!V)
    return ft(e.skipped, d`shape ${l}`, h), [];
  if (!u.ok)
    return ft(e.skipped, d("turned member of a group resized out of proportion"), h), [];
  const [N, P, q] = u.size;
  if (!(N > 0 && P > 0 && q > 0))
    return ft(e.skipped, d`${l} without size`, h), [];
  let Y;
  try {
    Y = V.build(i, N, P, q, bf(e));
  } catch {
    Y = void 0;
  }
  if (!Y)
    return ft(e.skipped, e.generated ? d`shape ${l} with these settings` : d`shape ${l} (no shape generator in this host)`, h), [];
  li(e, i, h, V.keys);
  for (const j of df(l, i))
    ft(e.simplified, `${l}: ${j}`, h);
  return Y.version && (e.version = Math.max(e.version, Y.version)), Y.mesh ? (e.meshes++, e.coordinates += Y.node.positions.length) : e.editable++, [dr(e, { ...Y.node, name: h, color: y, ...$, transform: ci(u.centre, u.R, Y.scale ?? [1, 1, 1], Y.local) })];
}
function rd(e, t, n = {}) {
  const o = n.limits ?? wa, r = rf(t, o), s = (r.name || e.replace(/^.*[\\/]/, "").replace(/\.(lyl|skf)$/i, "") || "Layerling").slice(0, 150), i = jr(s), l = { project: r, limits: o, ...n.generated ? { generated: n.generated } : {}, fragment: i, skipped: /* @__PURE__ */ new Map(), simplified: /* @__PURE__ */ new Map(), coordinates: 0, editable: 0, meshes: 0, groups: 0, bundles: 0, version: 7, groupsOut: [], suppressed: [] };
  for (const $ of r.roots) {
    const E = Io(l, $, sf, !1);
    i.roots.push(...E), r.nodes.get($).definition.hidden === !0 && l.suppressed.push(...E);
  }
  for (const $ of l.groupsOut)
    for (const E of $.members)
      i.roots.includes(E) || i.roots.push(E);
  const h = l.groupsOut.filter(($) => $.members.length || l.groupsOut.some((E) => E.parent === $.id));
  (h.length || l.suppressed.length) && (l.version = Math.max(l.version, 50), i.assembly = { version: 1, ...h.length ? { groups: h.map(($) => ({ id: $.id, name: $.name, members: $.members, ...$.parent ? { parent: $.parent } : {} })) } : {}, ...l.suppressed.length ? { suppressed: [...l.suppressed] } : {} }), i.version = l.version, r.states > 1 && ft(l.skipped, d("undo states"), "", r.states - 1), r.sketches && ft(l.skipped, d("sketch records"), "", r.sketches), r.exactCad && ft(l.skipped, d("exact B-rep records"), "", r.exactCad), r.attachments && ft(l.skipped, d("attachments"), "", r.attachments), r.workplanes && ft(l.skipped, d("offset workplanes"), "", r.workplanes);
  const u = r.editor ?? {};
  for (const $ of ["tapeMeasurements", "savedViews", "cornerRulers", "notes"])
    va(u[$]) || ft(l.skipped, d`editor state ${$}`, "");
  if (!i.roots.length)
    throw new Et(d("The .lyl file holds no object CrispCAD can import."));
  const y = ($) => [...$].map(([E, C]) => ({ kind: E, count: C.count, names: C.names }));
  return { fragment: i, report: { project: s, formatVersion: r.formatVersion, ...r.createdWithVersion ? { createdWithVersion: r.createdWithVersion } : {}, bodies: i.roots.length, editable: l.editable, meshes: l.meshes, groups: l.groups, bundles: l.bundles, suppressed: l.suppressed.length, skipped: y(l.skipped), simplified: y(l.simplified) } };
}
function od(e) {
  const t = [d`Imported ${e.project} (layerling format ${e.formatVersion}): ${e.bodies} bodies; ${e.editable} editable shapes, ${e.meshes} meshes, ${e.groups} groups rebuilt from their parts, ${e.bundles} bundles as assembly groups.`];
  e.suppressed && t.push(d`${e.suppressed} hidden bodies imported suppressed.`);
  const n = (o) => `${o.kind} (${o.count})${o.names.length ? ": " + o.names.join(", ") : ""}`;
  return e.skipped.length && t.push(d("Not carried over:"), ...e.skipped.map((o) => "  " + n(o))), e.simplified.length && t.push(d("Carried over, but without:"), ...e.simplified.map((o) => "  " + n(o))), t.join(`
`);
}
const Jo = "https://library.ldraw.org", Vo = { "CC BY 4.0": "https://creativecommons.org/licenses/by/4.0/", "CC BY 2.0": "https://creativecommons.org/licenses/by/2.0/" }, Ea = "Not affiliated with or endorsed by LDraw.org. LEGO® and Technic are trademarks of the LEGO Group, which does not sponsor, authorize or endorse this project. LDraw™ is a trademark of the Estate of James Jessiman.", qo = "The LDraw files were combined and converted to a triangle mesh in millimetres (1 LDU = 0.4 mm, Z up) by CrispCAD; vertices were welded, T-junctions split and open loops capped so that each part is a closed solid where possible.", yf = ["parts/s/", "parts/", "p/48/", "p/8/", "p/", "models/"], ui = (e) => {
  const t = yf.findIndex((n) => e.startsWith(n));
  return t === 1 ? 0 : t === 0 ? 1 : t < 0 ? 9 : t;
}, wf = (e) => Object.keys(Vo).filter((t) => e?.includes(t)), Yt = (e) => e.replace(/[\u0000-\u001f\u007f]/g, " ").replace(/\s+/g, " ").trim();
function fi(e) {
  const t = e.filter((i) => i.source === "library").sort((i, l) => ui(i.rel) - ui(l.rel) || i.rel.localeCompare(l.rel)).map((i) => ({
    rel: i.rel,
    title: Yt(i.header.title),
    author: Yt(i.header.author ?? "unknown"),
    editors: i.header.editors.map(Yt),
    license: Yt(i.header.license ?? "see CAreadme.txt"),
    licenses: wf(i.header.license),
    url: `${Jo}/library/${/^Unofficial_/i.test(i.header.org ?? "") ? "unofficial" : "official"}/${i.rel}`
  })), n = /* @__PURE__ */ new Map();
  for (const i of t) {
    const l = /^(.*?)\s*\[([^\]]+)\]$/.exec(i.author);
    l && l[1] && n.set(l[2].toLowerCase(), i.author);
  }
  for (const i of t)
    i.editors = [...new Set(i.editors.map((l) => n.get(l.toLowerCase()) ?? l))].filter((l) => l !== i.author);
  const o = e.filter((i) => i.source === "local").map((i) => ({ name: i.name, title: Yt(i.header.title), author: i.header.author ? Yt(i.header.author) : null, license: i.header.license ? Yt(i.header.license) : null })), r = [...new Set(t.flatMap((i) => [i.author, ...i.editors]))].sort((i, l) => i.localeCompare(l)), s = [...new Set(t.flatMap((i) => i.licenses))];
  return { library: t, local: o, authors: r, licenses: s, unlicensed: t.filter((i) => !i.licenses.includes("CC BY 4.0")).map((i) => i.rel) };
}
function xf(e, { title: t, libraryDate: n = "" }) {
  const o = [`Credits and licences for: ${t}`, ""];
  if (e.library.length) {
    o.push(`This 3D model is an adaptation of ${e.library.length} files of the LDraw.org Parts Library`, `(${Jo}${n ? `, library update ${n}` : ""}), made with CrispCAD.`, "", `Changes: ${qo}`, "", "The source files are licensed as stated on each file below:", ...e.licenses.map((r) => `  ${r}: ${Vo[r]}`), "  (CC BY 2.0 and CC BY 4.0: parts of the file are under either licence, see CAreadme.txt in the library)", "", `Authors: ${e.authors.join(", ")}`, "", "Files used (path - title - author [later edits] - licence - source):");
    for (const r of e.library)
      o.push(`  ${r.rel} - ${r.title} - ${r.author}${r.editors.length ? ` [edits: ${r.editors.join(", ")}]` : ""} - ${r.license} - ${r.url}`);
    o.push("");
  }
  if (e.local.length) {
    o.push("Files of the model itself (not from the LDraw library; a licence is what the file states):");
    for (const r of e.local)
      o.push(`  ${r.name}${r.title ? ` - ${r.title}` : ""}${r.author ? ` - ${r.author}` : ""}${r.license ? ` - ${r.license}` : ""}`);
    o.push("");
  }
  return o.push(Ea, ""), o.join(`
`);
}
function fo(e, t, n = ", ") {
  let o = "";
  for (let r = 0; r < e.length; r++) {
    const s = e.length - r, i = ` and ${s} more`, l = (o ? o + n : "") + e[r];
    if (l.length + (s > 1 ? ` and ${s - 1} more`.length : 0) > t)
      return o ? o + i : e[0].slice(0, Math.max(0, t - i.length)) + i;
    o = l;
  }
  return o;
}
const kf = (e = /* @__PURE__ */ new Date()) => e.toISOString().slice(0, 10);
function $f(e, t, n, o) {
  if (!e.library.length || e.unlicensed.length)
    return null;
  const r = e.library.find((P) => P.rel === t.rel) ?? e.library[0], s = n(r.rel);
  if (!s)
    return null;
  const i = new TextEncoder().encode(s), l = Yt(t.title || r.title || r.rel).slice(0, 200) || r.rel, h = o.libraryDate ? `library update ${o.libraryDate}` : "LDraw.org Parts Library", u = e.licenses.includes("CC BY 2.0"), y = `"${l}" (${r.rel}) adapted from ${e.library.length} file${e.library.length === 1 ? "" : "s"} of the LDraw.org Parts Library (${Jo}, ${h}). Licensed under CC BY 4.0 (${Vo["CC BY 4.0"]})${u ? "; some files also under CC BY 2.0 (see CAreadme.txt)" : ""}. Authors: `, $ = ". Files: ", E = `. ${Ea}`, C = 4e3 - y.length - $.length - E.length, x = fo(e.authors, Math.floor(C * 0.6)), V = fo(e.library.map((P) => P.rel), C - x.length);
  return {
    id: `ldraw-${r.rel.replace(/\.dat$/i, "").replace(/[^a-zA-Z0-9_-]+/g, "-")}`.replace(/-+$/, "").slice(0, 96),
    version: Yt(o.libraryDate ? `LDraw.org Parts Library ${o.libraryDate}` : "LDraw.org Parts Library").slice(0, 96),
    title: l,
    author: fo(e.authors, 1e3) || "unknown",
    sourceUrl: r.url,
    licence: {
      spdx: "CC-BY-4.0",
      scope: "asset",
      attribution: y + x + $ + V + E,
      evidenceUrl: r.url,
      capturedOn: o.date,
      review: "accepted",
      reviewer: "CrispCAD LDraw import licence gate: every library file used carries a !LICENSE line naming CC BY 4.0"
    },
    // The original is the main library file exactly as it was read.
    original: { url: r.url, format: "ldraw", sha256: Po(i), bytes: i.length },
    derivatives: [],
    modificationNotes: qo,
    conversion: { sourceUnits: "ldu", unitAssumption: "1 LDU = 0.4 mm (LDraw convention).", sourceUpAxis: "-Y", toMillimetresZUp: [0.4, 0, 0, 0, 0, 0, -0.4, 0, 0, 0.4, 0, 0, 0, 0, 0, 1] }
  };
}
function vf(e) {
  const t = [...e.matchAll(/\bCC0\b(?:[ -]?1\.0)?|\bCC[ -]BY(?:[ -](?:NC|ND|SA))*[ -]\d\.\d\b/gi)].map((n) => n[0]);
  return t.length ? t : /^redistributable under ccal version 2\.0\b/i.test(e) ? ["CC BY 2.0"] : [e.replace(/\s*:\s*see \S+\s*$/i, "")];
}
const di = (e) => Number(e.noDerivatives) * 4 + Number(e.nonCommercial) * 2 + Number(e.shareAlike);
function Mf(e, t) {
  const n = e.header.license?.replace(/[\u0000-\u001f\u007f]/g, " ").trim();
  if (!n)
    return { kind: "none" };
  const o = n.length > 120 ? n.slice(0, 119) + "…" : n;
  if (/\bnot\s+redistributable\b|\ball rights reserved\b|\bno redistribution\b/i.test(n))
    throw new yt(d`${t}: its licence line says “${o}”, so it must not be passed on, and CrispCAD does not import it. Ask its author for another licence, or use another part.`);
  const r = vf(n), s = r.map(ll);
  if (e.source === "library" && /^(?!Unofficial_)/i.test(e.header.org ?? "Unofficial_") && s.every((h) => h && /^CC-BY-[24]\.0$/.test(h.id)) && s.some((h) => h.id === "CC-BY-4.0"))
    return { kind: "official" };
  const l = r.map((h, u) => ({ id: s[u] ? h : o, terms: s[u] })).sort((h, u) => (u.terms ? di(u.terms) : 9) - (h.terms ? di(h.terms) : 9))[0];
  return { kind: "stated", terms: To(l.id, t, { nonCommercial: !0 }) };
}
function Sf(e, t) {
  const n = /* @__PURE__ */ new Map(), o = [];
  for (const { name: r, title: s, origin: i } of e) {
    const l = Mf(i, s);
    n.set(r, l), l.kind === "stated" && l.terms.nonCommercial && o.push(`${s} (${l.terms.id})`);
  }
  if (o.length && !t.nonCommercial) {
    const r = [...new Set(o)];
    throw new Do(r.length > 20 ? [...r.slice(0, 20), d`${r.length - 20} more`] : r, "import");
  }
  return n;
}
const Ef = Object.freeze({ maxModelBytes: 16 * 1048576, maxFiles: 6e3, maxFileBytes: 8 * 1048576, maxTotalBytes: 128 * 1048576, maxTriangles: 15e5, maxParts: 3e3 }), sd = Object.freeze({ maxModelBytes: 4 * 1048576, maxFiles: 2e3, maxFileBytes: 4 * 1048576, maxTotalBytes: 32 * 1048576, maxTriangles: 4e5, maxParts: 600 });
class hi extends yt {
  constructor(n, o) {
    const r = n.slice(0, 12).join(", ") + (n.length > 12 ? ", …" : "");
    super(o ? d`The LDraw library and the model do not have ${n.length} needed files: ${r}. Nothing was imported.` : d`The model needs LDraw library files (${r}), and no LDraw library is chosen. Nothing was imported.`);
    Te(this, "missing");
    Te(this, "hadLibrary");
    this.missing = n, this.hadLibrary = o, this.name = "LdrawMissingError";
  }
}
const pi = /* @__PURE__ */ new WeakMap();
async function Af(e) {
  if (!e)
    return /* @__PURE__ */ new Map();
  let t = pi.get(e);
  return t || pi.set(e, t = e.has("ldconfig.ldr") ? dl(await e.read("ldconfig.ldr")) : /* @__PURE__ */ new Map()), t;
}
const Jn = (e) => e.replace(/[\u0000-\u001f\u007f]/g, " ").replace(/^[~_=|]+/, "").replace(/\s+/g, " ").trim(), ho = (e) => {
  const t = Math.round(e * 1e4) / 1e4;
  return t === 0 ? 0 : t;
};
function Cf(e) {
  const t = e.trim().replace(/\.dat$/i, "").toLowerCase();
  if (!/^[a-z0-9][a-z0-9_-]{0,63}$/.test(t))
    throw new yt(d`${e.slice(0, 80)} is not an LDraw part number (for example 3001 or 3062b).`);
  return `${t}.dat`;
}
async function id(e, t, n, o = 256) {
  const r = /^\s*0\s+FILE\s/m.test(t) ? wo(t) : null, s = new Set(r ? r.files.keys() : [Zt(e)]), i = [], l = /* @__PURE__ */ new Set(), h = Vn(t.split(/\r?\n/));
  for (; h.length; ) {
    const u = h.pop(), y = Zt(u);
    if (s.has(y) || l.has(y))
      continue;
    l.add(y);
    const $ = await n(u);
    if ($ === null)
      continue;
    if (i.length >= o)
      throw new yt(d`The model uses more than ${o} files beside it.`);
    const E = /^\s*0\s+FILE\s/m.test($) ? wo($) : null, C = E ? E.files.get(E.main) : $;
    if (i.push(`0 FILE ${y}
${C}
0 NOFILE`), h.push(...Vn(C.split(/\r?\n/))), E)
      for (const [x, V] of E.files)
        x !== E.main && !s.has(x) && !l.has(x) && (l.add(x), i.push(`0 FILE ${x}
${V}
0 NOFILE`), h.push(...Vn(V.split(/\r?\n/))));
  }
  return i.length ? [r ? t : `0 FILE ${Zt(e)}
${t}
0 NOFILE`, ...i].join(`
`) : t;
}
const If = 5e-3, vn = "__root__";
async function ad(e, t, n = {}) {
  const o = n.limits ?? Ef, r = new Map([...n.local ?? []].map(([H, te]) => [Zt(H), te])), s = n.colour ?? ("part" in t ? "71" : "16");
  if (!/^(?:\d{1,5}|0x2[0-9A-Fa-f]{6})$/.test(s))
    throw new yt(d`${s} is not an LDraw colour code.`);
  if (n.at && !n.at.every((H) => Number.isFinite(H) && Math.abs(H) <= 1e5))
    throw new yt(d("The position needs three numbers in millimetres."));
  let i, l;
  if ("part" in t) {
    if (l = Cf(t.part), i = l.replace(/\.dat$/, ""), !e)
      throw new hi([l], !1);
    if (!e.has("parts/" + l))
      throw new yt(d`Part ${i} is not in the LDraw library (${e.label}).`);
  } else {
    if (new TextEncoder().encode(t.text).length > o.maxModelBytes)
      throw new yt(d`The LDraw model is larger than ${Math.floor(o.maxModelBytes / 1048576)} MiB.`);
    if (t.text.includes("\0") || !/^\s*[0-5]\s/m.test(t.text))
      throw new yt(d("This is not an LDraw file: no line starts with an LDraw line type (0 to 5)."));
    i = Jn(t.name.replace(/^.*[\\/]/, "").replace(/\.(ldr|mpd|dat)$/i, "")) || "LDraw", l = vn;
    const H = /^\s*0\s+FILE\s/m.test(t.text) ? wo(t.text) : null;
    if (H)
      for (const [te, ye] of H.files)
        r.set(te, ye);
    r.set(vn, H ? H.files.get(H.main) : t.text);
  }
  const h = [`1 ${s} 0 0 0 1 0 0 0 1 0 0 0 1 ${l}`], u = new ul(e, { local: r, ...n.loadLocal ? { loadLocal: n.loadLocal } : {}, limits: o });
  await u.prefetch(h);
  const y = { uncertified: 0, missing: /* @__PURE__ */ new Set(), names: /* @__PURE__ */ new Map([[0, i]]), instances: 0, placements: /* @__PURE__ */ new Map(), containers: /* @__PURE__ */ new Map(), steps: /* @__PURE__ */ new Map() }, $ = fl(u, h, y, o);
  if (y.missing.size)
    throw new hi([...y.missing], !!e);
  const E = (H) => {
    const te = u.origin.get(H)?.header, ye = Jn(te?.title ?? ""), Je = H === vn ? i : H;
    return ye && ye !== Je ? `${ye} (${Je})` : Je;
  }, C = Sf([...u.origin].map(([H, te]) => ({ name: H, title: E(H), origin: te })), { nonCommercial: n.nonCommercial });
  if (!$.length)
    throw new yt(d("The LDraw model has no surfaces."));
  const x = gl($), V = xo(x), N = n.at ?? [0, 0, 0], P = [N[0] - (V.min[0] + V.max[0]) / 2, N[1] - (V.min[1] + V.max[1]) / 2, N[2] - V.min[2]];
  for (const { v: H } of x)
    for (let te = 0; te < 9; te++)
      H[te] += P[te % 3];
  const q = bl(x, { names: y.names, base: i, placements: y.placements, shift: P }).filter((H) => H.mesh.faces.length), Y = await Af(e);
  if (!q.length)
    throw new yt(d("The LDraw model has no surfaces."));
  const j = (H) => [...H].filter((te) => te !== vn).flatMap((te) => {
    const ye = u.origin.get(te);
    return ye ? [{ name: te, ...ye }] : [];
  }), O = n.date ?? kf(), Q = e?.date, ie = new Map([...u.origin.values()].filter((H) => H.source === "library").map((H) => [H.rel, H.text])), le = /* @__PURE__ */ new Map(), z = jr(i), W = { version: 1, records: [] }, re = (H) => Jn(u.origin.get(Zt(H.instance ? H.name : l))?.header.title ?? ""), ee = /* @__PURE__ */ new Set(), ae = /* @__PURE__ */ new Map();
  for (const [H, te] of y.names)
    H && ee.add(Zt(te));
  const ce = (H, te) => {
    let ye = le.get(H);
    if (ye)
      return ye;
    const Je = te();
    return Je ? (ye = Me(), le.set(H, ye), W.records.push({ ...Je, id: ye }), ye) : null;
  }, g = (H) => {
    const te = H.instance ? Zt(H.name) : l, ye = H.instance ? y.containers.get(H.instance) ?? [] : [], Je = [H.instance ? te : "", ...ye].join(`
`), ut = ae.get(Je);
    if (ut)
      return ut;
    const R = [.../* @__PURE__ */ new Set([...u.closure(te, H.instance ? void 0 : ee), ...ye])], I = (se) => C.get(se), B = [], we = fi(j(R.filter((se) => I(se)?.kind === "official"))), F = u.origin.get(te);
    if (we.library.length) {
      const se = I(te)?.kind === "official", oe = ce(`official
${se ? te : ""}
${we.library.map((fe) => fe.rel).join(`
`)}`, () => {
        const fe = $f(we, { title: se ? re(H) || i : "", ...se ? { rel: F.rel } : {} }, (Ce) => ie.get(Ce), { date: O, ...Q ? { libraryDate: Q } : {} });
        return fe && { asset: fe, selectedFile: { ...fe.original }, modificationNotes: fe.modificationNotes };
      });
      oe && B.push(oe);
    }
    const ue = /* @__PURE__ */ new Map();
    for (const se of R) {
      const oe = I(se);
      if (oe?.kind === "stated") {
        const fe = ue.get(oe.terms.id);
        fe ? fe.push(se) : ue.set(oe.terms.id, [se]);
      }
    }
    for (const [se, oe] of ue)
      B.push(ce(`${se}
${oe.slice().sort().join(`
`)}`, () => {
        const fe = u.origin.get(oe[0]), Ce = [...new Set(oe.map((Ne) => Jn(u.origin.get(Ne).header.author ?? "")).filter(Boolean))], Ee = C.get(oe[0]);
        return Ai({ title: oe.length > 1 ? `${E(oe[0])} and ${oe.length - 1} more files` : E(oe[0]), author: Ce.join("; "), licence: Ee.terms }, { bytes: new TextEncoder().encode(fe.text), format: "ldraw" }, `${qo} Files: ${oe.map((Ne) => Ne === vn ? i : Ne).join(", ")}`, /* @__PURE__ */ new Date(`${O}T00:00:00Z`));
      }));
    return ae.set(Je, B), B;
  }, m = /* @__PURE__ */ new Set(), b = [], f = /* @__PURE__ */ new Map(), k = {}, T = [], _ = (H, te, ye, Je) => {
    let ut = te.slice(0, 150) || i;
    for (let oe = 2; m.has(ut); oe++)
      ut = `${te.slice(0, 140)} ${oe}`;
    m.add(ut);
    const R = [], I = [];
    for (const { mesh: oe } of H) {
      const fe = R.length;
      for (const Ce of oe.verts)
        R.push(Ce);
      for (const [Ce, Ee, Ne] of oe.faces)
        I.push(Ce + fe, Ee + fe, Ne + fe);
    }
    const B = [1 / 0, 1 / 0, 1 / 0], we = [-1 / 0, -1 / 0, -1 / 0];
    for (const oe of R)
      for (let fe = 0; fe < 3; fe++)
        B[fe] = Math.min(B[fe], oe[fe]), we[fe] = Math.max(we[fe], oe[fe]);
    const F = B.map((oe, fe) => ho((oe + we[fe]) / 2)), ue = Me(), se = [...new Set(H.flatMap(g))];
    if (z.nodes[ue] = {
      id: ue,
      kind: "mesh",
      name: ut,
      color: `#${qr(Y, ye).hex.toLowerCase()}`,
      transform: { ...ot(), position: F },
      positions: R.flatMap((oe) => oe.map((fe, Ce) => ho(fe - F[Ce]))),
      indices: I,
      ...Je ? { surface: !0 } : {},
      ...Je || n.reference ? { reference: !0 } : {},
      ...se.length ? { provenance: se } : {}
    }, z.roots.push(ue), H.length === 1 && n.split !== "colour") {
      const oe = H[0];
      f.set(oe.instance, ue);
      const fe = oe.instance ? Zt(oe.name).replace(/\.dat$/, "") : "", Ce = qr(Y, ye), Ee = re(oe);
      fe && hl.test(fe) && pl.test(ye) && (k[ue] = { part: fe, colour: ye, colourName: Ce.name.slice(0, 64), ...Ee ? { title: Ee.slice(0, 160) } : {} });
    }
    if (!Je) {
      const oe = (Ne) => +H.reduce((Le, He) => Le + Ne(He), 0).toFixed(2), fe = H.reduce((Ne, Le) => Ne + Le.report.volume, 0), Ce = H.reduce((Ne, Le) => Ne + Le.doubled * Le.report.volume, 0) / fe, Ee = { name: ut, closedSide: H.some((Ne) => Ne.visible.count > 0 || (Ne.repair?.look.unfinished ?? 0) > yl), closedMm2: oe((Ne) => Ne.visible.areaMm2), hiddenMm2: oe((Ne) => Ne.repair?.unseenMm2 ?? 0), sheetsMm2: oe((Ne) => Ne.repair?.sheets.areaMm2 ?? 0), countedTwice: Ce >= If ? +(Ce * 100).toFixed(1) : 0 };
      (Ee.closedSide || Ee.hiddenMm2 >= 1 || Ee.sheetsMm2 || Ee.countedTwice) && T.push(Ee);
    }
    Je && (b.push({ name: ut, openEdges: H.reduce((oe, fe) => oe + fe.report.boundaryEdges + fe.report.nonManifoldEdges, 0), reason: H[0].reason ?? "unclosed" }), z.version = 30);
  }, G = (H) => H.report.watertight && Li({ ...H.mesh, verts: H.mesh.verts.map((te) => te.map(ho)) }).watertight, Z = (H) => {
    const te = re(H), ye = H.instance ? H.name.replace(/^.*[\\/]/, "").replace(/\.(dat|ldr)$/i, "") : "";
    return te && ye ? `${te} (${ye})` : ye || i;
  };
  if (n.split === "colour") {
    const H = /* @__PURE__ */ new Map();
    for (const te of q)
      if (G(te)) {
        const ye = H.get(te.colour);
        ye ? ye.push(te) : H.set(te.colour, [te]);
      }
    for (const [te, ye] of H)
      _(ye, `${i} ${qr(Y, te).name.replace(/_/g, " ")}`, te, !1);
    for (const te of q)
      G(te) || _([te], Z(te), te.colour, !0);
  } else
    for (const H of q)
      _([H], Z(H), H.colour, !G(H));
  const he = n.split === "colour" ? null : Of(y.steps, f, z.roots, (H) => u.get(H) ?? [], u, (H) => Jn(u.origin.get(H)?.header.title ?? "") || H.replace(/\.(ldr|dat|mpd)$/i, ""));
  if (he && !("part" in t) && (he.steps.length || Object.keys(k).length) && (z.instructions = { version: 1, steps: "part" in t ? [] : he.steps, ...he.subassemblies.length && !("part" in t) ? { subassemblies: he.subassemblies } : {}, ...Object.keys(k).length ? { parts: k } : {} }, z.version = Math.max(z.version, vi)), W.records.length) {
    z.provenance = W;
    const H = W.records.some((te) => te.asset.licence.review === "declared");
    z.version = Math.max(z.version, H ? Zn : 5);
  }
  const K = u.origin.get(vn), ve = fi([...j(u.origin.keys()), ...K?.header.license ? [{ name: i, ...K }] : []]), pe = {
    title: i,
    bodies: z.roots.length,
    parts: y.instances,
    triangles: q.reduce((H, te) => H + te.mesh.faces.length, 0),
    sizeMm: V.size.map((H) => +H.toFixed(2)),
    holesCapped: q.reduce((H, te) => H + te.holes.capped, 0),
    surfaces: b,
    approximate: T,
    multicoloured: q.filter((H) => new Set(H.mesh.faces.map((te) => te[3])).size > 1).length,
    uncertifiedFaces: y.uncertified,
    ...e ? { library: e.label } : {},
    filesRead: u.fetched,
    credits: {
      files: ve.library.length,
      authors: ve.authors,
      licences: ve.licenses,
      unlicensed: [...C].filter(([H, te]) => te.kind === "none" && u.origin.get(H).source === "library").map(([H]) => u.origin.get(H).rel),
      own: ve.local.filter((H) => C.get(H.name)?.kind === "none").map((H) => H.name),
      stated: [...C].flatMap(([H, te]) => te.kind === "stated" ? [{ name: E(H), licence: te.terms.id }] : [])
    },
    steps: he && !("part" in t) ? he.fileSteps : 0,
    subassemblies: he && !("part" in t) ? he.subassemblies.length : 0
  };
  return { fragment: z, report: pe, creditsText: xf(ve, { title: i, ...Q ? { libraryDate: Q } : {} }) };
}
function jf(e) {
  let t = 0, n = !1;
  for (const o of e)
    ml(o) ? (n && t++, n = !1) : /^\s*1\s/.test(o) && (n = !0);
  return t + (n ? 1 : 0);
}
function Of(e, t, n, o, r, s) {
  const i = /* @__PURE__ */ new Map(), l = (N, P = 0) => {
    const q = i.get(N);
    if (q !== void 0)
      return q;
    if (P > 64)
      return 0;
    let Y = 0;
    for (const j of Vn(o(N)))
      Y += r.isPart(j) ? 1 : l(Zt(j), P + 1);
    return i.set(N, Y), Y;
  }, h = /* @__PURE__ */ new Map(), u = /* @__PURE__ */ new Map(), y = (N, P, q) => {
    let Y = u.get(N);
    Y || u.set(N, Y = /* @__PURE__ */ new Map());
    const j = Y.get(P);
    j ? j.push(q) : Y.set(P, [q]);
  }, $ = /* @__PURE__ */ new Set();
  for (const [N, P] of [...t].sort((q, Y) => q[0] - Y[0])) {
    const q = (e.get(N) ?? []).filter((Q) => Q.file !== "");
    if (!q.length) {
      y("", 0, P), $.add(P);
      continue;
    }
    let Y = "", j = q[0].step, O;
    for (let Q = 1; Q < q.length && !O; Q++) {
      const ie = q[Q].file;
      if (r.origin.get(ie)?.source === "local" && Vn(o(q[Q - 1].file)).length < 2) {
        j = q[Q].step;
        continue;
      }
      if (r.origin.get(ie)?.source !== "local" || l(ie) < 2)
        continue;
      const le = `${Y}>${j}>${ie}`;
      let z = h.get(le);
      if (z || h.set(le, z = { key: le, file: ie, parent: Y, step: j, uses: [], copies: [], id: Me() }), z.uses.includes(q[Q].use) || z.uses.push(q[Q].use), q[Q].use !== z.uses[0]) {
        O = z;
        break;
      }
      Y = le, j = q[Q].step;
    }
    O ? O.copies.push(P) : y(Y, j, P), $.add(P);
  }
  for (const N of n)
    $.has(N) || y("", 0, N);
  const E = [], C = [], x = (N, P, q = 0) => {
    if (q > 64)
      return;
    const Y = u.get(N) ?? /* @__PURE__ */ new Map(), j = [...h.values()].filter((Q) => Q.parent === N), O = [.../* @__PURE__ */ new Set([...Y.keys(), ...j.map((Q) => Q.step)])].sort((Q, ie) => Q - ie);
    for (const Q of O) {
      const ie = j.filter((z) => z.step === Q);
      for (const z of ie)
        C.push({ id: z.id, name: s(z.file).slice(0, 160), ...z.uses.length > 1 ? { count: Math.min(z.uses.length, 999) } : {}, ...z.copies.length ? { copies: z.copies } : {} }), x(z.key, z, q + 1);
      const le = Y.get(Q) ?? [];
      (le.length || ie.length) && E.push({ id: Me(), bodies: le, ...P ? { sub: P.id } : {}, ...ie.length ? { add: ie.map((z) => z.id) } : {} });
    }
  };
  x("");
  const V = [...r.origin].some(([N, P]) => P.source === "local" && jf(o(N)) > 1);
  return { steps: E, subassemblies: C, fileSteps: V ? E.length : 0 };
}
function cd(e) {
  const t = (o, r = 8) => o.slice(0, r).join(", ") + (o.length > r ? ", …" : ""), n = (o, r) => o.length ? [r(t(o))] : [];
  return [
    d`Imported ${e.title} (LDraw): ${e.bodies} bodies from ${e.parts} parts, ${e.triangles} triangles, ${e.sizeMm.join(" × ")} mm.`,
    ...e.surfaces.length ? [d`${e.surfaces.length} parts came in as reference surfaces (shown, not printed or exported).`] : [],
    ...n(e.surfaces.filter((o) => o.reason === "opening").map((o) => o.name), (o) => d`Open, because closing them would cover something one can see: ${o}.`),
    ...n(e.surfaces.filter((o) => o.reason === "unclosed").map((o) => o.name), (o) => d`Open, because their gaps do not bound a surface: ${o}.`),
    ...n(e.approximate.filter((o) => o.closedSide).map((o) => o.closedMm2 ? `${o.name} (${o.closedMm2} mm²)` : o.name), (o) => d`Closed where the file leaves a side open, so the volume is approximate: ${o}.`),
    ...n(e.approximate.filter((o) => o.hiddenMm2 >= 1).map((o) => `${o.name} (${o.hiddenMm2} mm²)`), (o) => d`Closed inside, where nobody sees it, so the volume is approximate: ${o}.`),
    ...n(e.approximate.filter((o) => o.sheetsMm2).map((o) => `${o.name} (${o.sheetsMm2} mm²)`), (o) => d`Sheets without thickness made ${wl} mm thick: ${o}.`),
    ...n(e.approximate.filter((o) => o.countedTwice).map((o) => `${o.name} (${o.countedTwice} %)`), (o) => d`Volume too large by what overlapping shapes count twice: ${o}.`),
    ...e.multicoloured ? [d`${e.multicoloured} parts have several colours; each body has the one with the largest area.`] : [],
    ...e.steps ? [d`Building steps: ${e.steps} in the file${e.subassemblies ? d`, ${e.subassemblies} sub-assemblies` : ""}; steps lists them, the instructions panel makes a booklet.`] : e.subassemblies ? [d`No building steps in the file; ${e.subassemblies} sub-models became sub-assemblies. Order the steps by hand (steps).`] : [],
    ...e.uncertifiedFaces ? [d`${e.uncertifiedFaces} faces came from files without BFC certification (winding as authored).`] : [],
    ...e.library && e.filesRead ? [d`Library: ${e.library}, ${e.filesRead} files read.`] : [],
    ...e.credits.files ? [d`Credits: ${e.credits.files} files of the LDraw.org Parts Library (${e.credits.licences.join(", ")}) by ${t(e.credits.authors, 12)}. Keep the credits with the mesh when you share it; they are saved with the bodies.`] : [],
    ...e.credits.unlicensed.length ? [d`Library files without a licence line, so without recorded credits: ${t(e.credits.unlicensed)}. Check their licence before sharing.`] : [],
    ...e.credits.stated.length ? [d`Licences the files state, recorded with the bodies and not verified: ${t(e.credits.stated.map((o) => `${o.name}: ${o.licence}`))}.`] : []
  ].join(`
`);
}
const mi = 5e5, Mn = (e, t = 240) => e.replace(/[\u0000-\u001f\u007f\u2028\u2029]+/g, " ").replace(/\s+/g, " ").trim().slice(0, t);
function Df(e) {
  const t = (Math.round(e * 1e4) / 1e4).toFixed(4).replace(/\.?0+$/, "");
  return t === "-0" ? "0" : t;
}
function Tf(e) {
  return `${e.replace(/\.dat$/i, "").normalize("NFKD").replace(/[^A-Za-z0-9_-]+/g, "-").replace(/^-+|-+$/g, "").slice(0, 60).toLowerCase() || "part"}.dat`;
}
function Nf(e, t = {}) {
  const n = e.filter((x) => x.indices.length);
  if (!n.length)
    throw new yt(d("There is no solid body to export as an LDraw part."));
  if (n.reduce((x, V) => x + V.indices.length / 3, 0) > mi)
    throw new yt(d`The bodies have more than ${mi} triangles, the limit for an LDraw part.`);
  const o = t.edgeAngle ?? 30;
  if (!Number.isFinite(o) || o < 0 || o > 180)
    throw new yt(d("The edge angle must be between 0 and 180 degrees."));
  const r = new Set(n.map((x) => x.color.toLowerCase())).size > 1, s = 1 / js, i = n.map((x) => {
    const V = r && /^#[0-9a-f]{6}$/i.test(x.color) ? `0x2${x.color.slice(1).toUpperCase()}` : "16", N = x.positions, P = [];
    for (let q = 0; q < x.indices.length; q += 3) {
      const Y = [];
      for (let j = 0; j < 3; j++) {
        const O = x.indices[q + j] * 3;
        Y.push(N[O] * s, -N[O + 2] * s, N[O + 1] * s);
      }
      P.push({ c: V, v: Y });
    }
    return P;
  }), l = i.flat();
  if ((t.origin ?? "bottom-center") === "bottom-center") {
    const { min: x, max: V } = xo(l), N = [-(x[0] + V[0]) / 2, -V[1], -(x[2] + V[2]) / 2];
    for (const { v: P } of l)
      for (let q = 0; q < 9; q++)
        P[q] += N[q % 3];
  }
  const { size: h } = xo(l), u = Tf(t.name ?? t.title ?? n[0].name), y = [`0 ${Mn(t.title ?? n[0].name) || "Part"}`, `0 Name: ${u}`, `0 Author: ${Mn(t.author ?? "") || "CrispCAD user"}`, "0 !LDRAW_ORG Unofficial_Part"];
  t.license && Mn(t.license) && y.push(`0 !LICENSE ${Mn(t.license)}`), y.push("", "0 BFC CERTIFY CCW", "", "0 // Exported by CrispCAD");
  for (const x of t.credits ?? [])
    for (const V of x.split(/\r?\n/))
      Mn(V, 4100) && y.push(`0 // ${Mn(V, 4100)}`);
  const $ = { triangles: 0, edgeLines: 0, conditionalLines: 0, sizeLdu: h.map((x) => +x.toFixed(2)), sizeMm: [h[0], h[2], h[1]].map((x) => +(x * js).toFixed(2)), watertight: !0, boundaryEdges: 0, nonManifoldEdges: 0, inconsistentlyOrientedEdges: 0 }, E = [], C = Math.cos(o * Math.PI / 180);
  for (const x of i) {
    const V = xl(x, 1e-3), { verts: N, faces: P } = V, q = (Q) => N[Q].map(Df).join(" "), Y = Li(V);
    $.triangles += P.length, $.boundaryEdges += Y.boundaryEdges, $.nonManifoldEdges += Y.nonManifoldEdges, $.inconsistentlyOrientedEdges += Y.inconsistentlyOrientedEdges, Y.watertight || ($.watertight = !1);
    for (const [Q, ie, le, z] of P)
      y.push(`3 ${z} ${q(Q)} ${q(ie)} ${q(le)}`);
    const j = P.map(([Q, ie, le]) => kl([...N[Q], ...N[ie], ...N[le]])), O = /* @__PURE__ */ new Map();
    P.forEach(([Q, ie, le], z) => {
      for (const [W, re, ee] of [[Q, ie, le], [ie, le, Q], [le, Q, ie]]) {
        const ae = W < re ? `${W},${re}` : `${re},${W}`;
        let ce = O.get(ae);
        ce || O.set(ae, ce = { p: W, q: re, faces: [] }), ce.faces.push({ f: z, opposite: ee });
      }
    });
    for (const Q of O.values()) {
      const ie = j[Q.faces[0].f], le = Q.faces[1] && j[Q.faces[1].f], z = ie && le ? ie[0] * le[0] + ie[1] * le[1] + ie[2] * le[2] : 1;
      Q.faces.length !== 2 || z < C ? (E.push(`2 24 ${q(Q.p)} ${q(Q.q)}`), $.edgeLines++) : t.conditionalLines && z < 0.99999 && (E.push(`5 24 ${q(Q.p)} ${q(Q.q)} ${q(Q.faces[0].opposite)} ${q(Q.faces[1].opposite)}`), $.conditionalLines++);
    }
  }
  return E.length && y.push(""), { name: u, mime: "application/x-ldraw", text: [...y, ...E].join(`\r
`) + `\r
`, report: $ };
}
function ld(e) {
  const t = e.report;
  return [
    d`${e.name}: ${t.triangles} triangles, ${t.edgeLines} edge lines, ${t.conditionalLines} conditional lines, ${t.sizeMm.join(" × ")} mm (${t.sizeLdu.join(" × ")} LDU).`,
    ...t.watertight ? [] : [d`Not a closed solid: ${t.boundaryEdges} open, ${t.nonManifoldEdges} non-manifold edges.`]
  ].join(`
`);
}
function ud(e, t, n, o = {}) {
  const r = n.length ? t.filter(($) => n.includes($.id)) : t.filter(($) => !$.reference && !$.hole), s = r.find(($) => $.reference || $.hole);
  if (s)
    throw new yt(d`${s.name} is a reference body or a hole and cannot be exported as an LDraw part.`);
  const i = Ul(e, "ldraw", { rootIds: r.map(($) => $.id), nonCommercial: o.nonCommercial }).records.flatMap(({ asset: $, modificationNotes: E }) => [
    `Contains "${$.title}" by ${$.author} (${$.sourceUrl}), licence ${$.licence.spdx}.`,
    `Attribution: ${$.licence.attribution}`,
    `Changes: ${E} Exported from a CrispCAD model, possibly edited further.`
  ]), l = o.title ?? (r.length === 1 ? r[0].name : e.title), { keepOrigin: h, nonCommercial: u, ...y } = o;
  return Nf(r, { ...y, title: l, ...h ? { origin: "keep" } : {}, credits: i });
}
export {
  So as ATTRIBUTION_3MF_PARTS,
  hd as BrepFormatError,
  Pd as DEFAULT_PRINTABILITY_SETTINGS,
  ah as DEFAULT_VIEW,
  pd as FREECAD_LIMITS_DESKTOP,
  md as FREECAD_LIMITS_TABLET,
  gd as FreecadError,
  bd as GeometryResourceLimitError,
  Ef as LDRAW_LIMITS_DESKTOP,
  sd as LDRAW_LIMITS_TABLET,
  yd as LDRAW_MIRROR_URL,
  _u as LOST_VOLUME_SHARE,
  wa as LYL_LIMITS_DESKTOP,
  nd as LYL_LIMITS_TABLET,
  lo as LYL_READER_VERSION,
  ef as LYL_SCHEMAS,
  yt as LdrawError,
  hi as LdrawMissingError,
  Et as LylError,
  Kd as MAX_MANUFACTURING_FINDINGS,
  eh as MAX_OVERLAP_BODIES,
  Qf as MESH_IMPORT_FORMATS,
  Ou as MODEL_LIBRARY_MESH_CHECK_VERSION,
  Cr as MODEL_LIBRARY_MESH_MAX_BYTES,
  Cn as MODEL_LIBRARY_MESH_MAX_TRIANGLES,
  Rd as PRINTABILITY_CHECK_VERSION,
  Pu as RENDER_VIEWS,
  Ld as TriangleBvh,
  wd as assemblyCutJogs,
  xd as blobSource,
  ch as bookletPdf,
  Xd as checkManufacturing,
  rh as checkMechanism,
  sl as checkMeshTopology,
  Fd as checkMinWall,
  Tu as checkModelLibrarySTL,
  _d as checkPrintability,
  Xf as compareModelChange,
  fh as composePlacements,
  kd as createGeometryKernel,
  Gf as describeLoss,
  Hf as describePieces,
  oi as encodePNG,
  $d as entriesLdrawLibrary,
  Jf as export3MF,
  Vf as exportAttributed3MF,
  qf as exportAttributedSTL,
  ud as exportDocumentLdraw,
  Nf as exportLdrawPart,
  Jd as exportMeshIssues,
  Yu as exportOBJ,
  td as exportOBJArchive,
  ju as exportSTL,
  vd as firstMaterial,
  Vd as formatExportMeshIssues,
  ld as formatLdrawExport,
  cd as formatLdrawReport,
  od as formatLylReport,
  Md as getBundledFontData,
  Qu as import3MF,
  ya as importMeshFile,
  qu as importOBJ,
  Zu as importPLY,
  da as importSTL,
  Zf as insertKcadCatalogModel,
  Yf as insertModelLibrarySTL,
  Wf as insertModelLibrarySource,
  qd as inspectBodies,
  Hd as inspectSurfaceBlends,
  Sd as isFreecadFileName,
  dh as isIdentityPlacement,
  Nu as kcadCatalogFragment,
  Tf as ldrawFileName,
  ad as ldrawImport,
  Ed as ldrawLibraryPath,
  Cf as ldrawPartName,
  rd as lylImport,
  Yd as massProperties,
  th as materialMeasures,
  sh as measureDesign,
  ed as meshFileFragment,
  Bu as meshPieces,
  Ad as openLdrawMirror,
  Cd as openZipLdrawLibrary,
  ha as orientShells,
  id as packLdrawModel,
  Id as packedColor,
  Vu as parseMTL,
  hh as planFreecadImport,
  jd as probeSections,
  lh as rasterize,
  Od as readBrepTopology,
  Dd as readFreecadDocument,
  pf as readLylMesh,
  rf as readLylProject,
  Kf as renderBodies,
  Ud as repairMesh,
  ph as rotateVector,
  wr as scriptParts,
  Td as sectionFrame,
  mh as sketchIslands,
  gh as sketchLoops,
  Wd as symmetricEigen
};
