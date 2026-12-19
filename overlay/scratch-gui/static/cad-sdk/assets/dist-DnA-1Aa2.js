var Ac = Object.defineProperty;
var Ec = (e, t, n) => t in e ? Ac(e, t, { enumerable: !0, configurable: !0, writable: !0, value: n }) : e[t] = n;
var De = (e, t, n) => Ec(e, typeof t != "symbol" ? t + "" : t, n);
import { r as At, b7 as _t, $ as Gt, t as h, b8 as ft, aJ as Zr, ag as fs, b9 as ds, ba as Er, b1 as Xt, bb as wr, bc as ra, bd as Cc, aS as $e, be as Ic, bf as jc, bg as Rs, bh as xo, bi as Oc, bj as Ls, bk as Cr, bl as _s, bm as Fs, bn as oa, bo as Bs, bp as Mo, bq as Dc, br as cn, bs as zs, bt as Yo, bu as Tc, bv as Gr, bw as sa, bx as Ko, by as Nc, bz as Us, bA as ia, bB as Pc, bC as Rc, u as qn, bD as Vs, bE as Lc, bF as Wo, bG as Js, bH as qs, bI as _c, bJ as Fc, bK as Bc, bL as zc, bM as aa, bN as ca, bO as wn, ao as Uc, aa as Vc, bP as Jc, bQ as hs, bR as qc, bS as Yc, bT as Kc, bU as Ir, bV as la, bW as ua, bX as Wc, bY as Ys, bZ as Xc, b_ as Ks, b$ as fa, c0 as Hc, c1 as Vn, c2 as jr, c3 as Zc, c4 as da, c5 as Xo, c6 as ha, aB as at, c7 as Ws, c8 as Gc, c9 as Or, ca as Qc, cb as Ho, cc as el, cd as xr, ce as pa, cf as tl, cg as Xs, ch as Hs, ci as Zs, cj as Gs, ck as ma, cl as Zo, cm as ga, cn as nl, b6 as or, as as Qs, co as ei, cp as rl, cq as ol, cr as sl, cs as il, ct as al, cu as ti, cv as ni, cw as cl, cx as ri, cy as oi, cz as si, cA as ii, cB as ll, cC as ul, cD as fl, cE as dl, cF as ai, cG as hl, cH as ci, cI as li, cJ as pl, cK as ml, cL as gl, cM as yl, cN as bl, aX as ui, cO as wl, cP as xl, cQ as Ml, cR as kl, cS as $l, cT as vl, cU as Sl, cV as ya, cW as ba, cX as Al, cY as El, cZ as Cl, c_ as Il, c$ as jl, d0 as Ol, d1 as wa, d2 as xa, at as Dl, d3 as Tl, d4 as Nl, d5 as Pl, N as ps, d6 as Ma, ad as ka, d7 as Rl, a3 as Ll, d8 as Zn, a0 as Kn, d9 as Jr, da as $a, db as ms, dc as pr, dd as fi, de as _l, df as Fl, dg as Bl, dh as zl, di as Ul, dj as en, dk as io, dl as va, dm as Vl, dn as Jl, dp as ql, z as Yl, dq as Sa, aR as gs, w as Kl, e as Wl, dr as Xl, ds as Nt, dt as Hl, du as di, dv as Aa, dw as Ea, dx as St, dy as Zl, dz as fn, dA as Go, dB as Gl, dC as Ql, dD as ko, dE as gr, dF as eu, dG as tu, dH as nu, dI as ru, dJ as ou, o as hi } from "./geometry.worker-BseGk5Fv.js";
import { aV as Ih, dK as jh, aP as Oh, dL as Dh, aQ as Th, dM as Nh, F as Ph, dN as Rh, a as Lh, c as _h, S as Fh, b as Bh, d as zh, dO as Uh, dP as Vh, dQ as Jh, dR as qh, dS as Yh, dT as Kh, dU as Wh, dV as Xh, n as Hh, dW as Zh, dX as Gh, dY as Qh, dZ as ep, aU as tp, aO as np, d_ as rp, d$ as op } from "./geometry.worker-BseGk5Fv.js";
import { D as ip, P as ap, T as cp, b as lp, c as up } from "./printability-DfRWG7JV.js";
import { t as su, b as Qo, a as iu, m as Ca, S as au, c as cu, w as lu, n as uu } from "./mesh-repair-DoYx9ZCs.js";
import { r as dp } from "./mesh-repair-DoYx9ZCs.js";
import { inspectBodies as fu, massProperties as du } from "./inspect-Dcho4RC4.js";
import { exportMeshIssues as pp, formatExportMeshIssues as mp, symmetricEigen as gp } from "./inspect-Dcho4RC4.js";
import { MAX_MANUFACTURING_FINDINGS as bp, checkManufacturing as wp } from "./manufacturing-4rNindFd.js";
import { inspectSurfaceBlends as Mp } from "./blends-Clet9Oer.js";
import { MAX_OVERLAP_BODIES as $p, materialMeasures as vp } from "./materials-CN9CC_pL.js";
import { checkMechanism as Ap } from "./mechanism-8pEwb-3g.js";
import { measureDesign as Cp } from "./design-measure-Cg5Ks6Z2.js";
import { D as jp, b as Op, r as Dp } from "./booklet-CBD8wgfk.js";
import { c as Np, i as Pp, a as Rp, p as Lp, r as _p, s as Fp, b as Bp } from "./exact/index-De7Yq2yl.js";
const hu = /* @__PURE__ */ new Set(["__proto__", "prototype", "constructor"]), gt = (e) => !!e && typeof e == "object" && !Array.isArray(e) && (Object.getPrototypeOf(e) === Object.prototype || Object.getPrototypeOf(e) === null);
function Fe(e) {
  throw new Error(`Invalid session command: ${e}`);
}
const Cn = (e) => typeof e == "string" && /^[a-zA-Z0-9][a-zA-Z0-9_-]{0,95}$/.test(e) && !hu.has(e);
function Jt(e, t) {
  Object.keys(e).some((n) => !t.includes(n)) && Fe("unsupported property");
}
function pi(e) {
  (!Array.isArray(e) || e.length > 2e3 || !Array.from(e).every(Cn) || new Set(e).size !== e.length) && Fe("expected distinct object identifiers");
}
function pu(e) {
  const t = /* @__PURE__ */ new Set(), n = [];
  function o(r) {
    if (!(r === null || typeof r == "string" || typeof r == "boolean")) {
      if (typeof r == "number") {
        Number.isFinite(r) || Fe("numbers must be finite");
        return;
      }
      !Array.isArray(r) && !gt(r) && Fe("values must be JSON data"), n.push({ value: r });
    }
  }
  for (o(e); n.length; ) {
    const r = n.pop();
    if (r.exit) {
      t.delete(r.value);
      continue;
    }
    t.has(r.value) && Fe("values must not be cyclic"), t.add(r.value), n.push({ value: r.value, exit: !0 });
    for (const s of Array.isArray(r.value) ? r.value : Object.values(r.value))
      o(s);
  }
}
function mi(e) {
  (!gt(e) || typeof e.present != "boolean") && Fe("expected a before/after value"), Jt(e, e.present ? ["present", "value"] : ["present"]), e.present && (Object.hasOwn(e, "value") || Fe("missing value"), pu(e.value));
}
const Ia = (e) => typeof e == "string" && /^[a-zA-Z0-9_-]{1,96}$/.test(e);
function gi(e) {
  (!Array.isArray(e) || e.length > 2e3) && Fe("expected joint relationships");
  const t = /* @__PURE__ */ new Set();
  for (const n of e)
    gt(n) || Fe("expected joint relationship"), Jt(n, ["id", "bodyA", "bodyB"]), (!Ia(n.id) || t.has(n.id) || !Cn(n.bodyA) || !Cn(n.bodyB) || n.bodyA === n.bodyB) && Fe("invalid joint relationship"), t.add(n.id);
}
const mu = /^[A-Za-z0-9@][A-Za-z0-9@/._+-]{0,127}$/;
function ja(e) {
  gt(e) || Fe("expected kernel identity"), Jt(e, ["id", "package", "version"]), [e.id, e.package, e.version].every((t) => typeof t == "string" && mu.test(t)) || Fe("invalid kernel identity");
}
function gu(e) {
  if (gt(e) || Fe("expected command context"), Jt(e, ["sketchJoints", "bodyOperations", "kernel"]), e.sketchJoints === void 0 && e.bodyOperations === void 0 && e.kernel === void 0 && Fe("expected command read dependencies"), e.kernel !== void 0 && ja(e.kernel), e.sketchJoints !== void 0) {
    (!Array.isArray(e.sketchJoints) || !e.sketchJoints.length || e.sketchJoints.length > 256) && Fe("expected sketch joint context");
    const t = /* @__PURE__ */ new Set();
    for (const n of e.sketchJoints)
      gt(n) || Fe("expected sketch joint context"), Jt(n, ["sketchId", "joints"]), (!Cn(n.sketchId) || t.has(n.sketchId)) && Fe("expected distinct sketch identifiers"), t.add(n.sketchId), gi(n.joints);
  }
  if (e.bodyOperations !== void 0) {
    (!Array.isArray(e.bodyOperations) || !e.bodyOperations.length || e.bodyOperations.length > 2e3) && Fe("expected body operation context");
    const t = /* @__PURE__ */ new Set();
    for (const n of e.bodyOperations) {
      gt(n) || Fe("expected body operation context"), Jt(n, ["bodyId", "kind", "joints", "tracers"]), (!Cn(n.bodyId) || t.has(n.bodyId) || n.kind !== "mirror" && n.kind !== "pattern") && Fe("expected distinct body operation identifiers"), t.add(n.bodyId), gi(n.joints), (!Array.isArray(n.tracers) || n.tracers.length > 32) && Fe("expected tracer relationships");
      const o = /* @__PURE__ */ new Set();
      for (const r of n.tracers)
        gt(r) || Fe("expected tracer relationship"), Jt(r, ["id", "bodyId"]), (!Ia(r.id) || o.has(r.id) || !Cn(r.bodyId)) && Fe("invalid tracer relationship"), o.add(r.id);
    }
  }
}
function Qr(e) {
  if ((!gt(e) || e.version !== 1) && Fe("unsupported command version"), e.kind === "undo" || e.kind === "redo")
    return Jt(e, ["version", "kind"]), { version: 1, kind: e.kind };
  if (e.kind === "select")
    return Jt(e, ["version", "kind", "ids"]), pi(e.ids), { version: 1, kind: "select", ids: [...e.ids] };
  e.kind !== "apply" && Fe("unknown command kind"), Jt(e, ["version", "kind", "projectId", "label", "changes", "selection", "context"]), (!Cn(e.projectId) || typeof e.label != "string") && Fe("missing project identity or label"), pi(e.selection), e.context !== void 0 && gu(e.context), (!Array.isArray(e.changes) || !e.changes.length) && Fe("expected document changes");
  const t = [];
  for (const r of e.changes) {
    gt(r) || Fe("expected a property change"), Jt(r, ["path", "before", "after"]);
    const s = r.path;
    (!Array.isArray(s) || !s.length || s.length > 128 || !Array.from(s).every((i) => typeof i == "string")) && Fe("invalid property path"), s[0] === "id" && Fe("commands must preserve the project identity"), mi(r.before), mi(r.after), tn(r.before, r.after) && Fe("empty property change"), t.push(s);
  }
  const n = t.map((r) => JSON.stringify(r)).sort();
  new Set(n).size !== n.length && Fe("duplicate property path");
  const o = new Set(n);
  for (const r of t)
    for (let s = 1; s < r.length; s++)
      o.has(JSON.stringify(r.slice(0, s))) && Fe("overlapping property paths");
  return structuredClone(e);
}
function yu(e) {
  const t = Qr(e);
  return t.kind === "undo" || t.kind === "redo" ? t.kind : t.kind === "select" ? `select ${JSON.stringify(t.ids)}` : `apply ${JSON.stringify(t)}`;
}
function bu(e) {
  const t = /^(\S+)(?:\s+([\s\S]*))?$/.exec(e.trim());
  t || Fe("expected a command");
  const n = t[1].toLowerCase(), o = t[2];
  if (n === "undo" || n === "redo")
    return o && Fe(`${n} does not accept arguments`), { version: 1, kind: n };
  n !== "apply" && n !== "select" && Fe("expected apply, select, undo or redo"), o || Fe("missing JSON arguments");
  let r;
  try {
    r = JSON.parse(o);
  } catch {
    Fe("malformed JSON arguments");
  }
  if (n === "select")
    return Qr({ version: 1, kind: "select", ids: r });
  const s = Qr(r);
  return s.kind !== "apply" && Fe("apply requires a document command"), s;
}
const Oa = (e) => JSON.parse(JSON.stringify(e)), yi = (e) => e === void 0 ? { present: !1 } : { present: !0, value: Oa(e) };
function tn(e, t) {
  if (e === t)
    return !0;
  const n = (a) => typeof a == "number" && !Number.isFinite(a) ? null : a && typeof a == "object" && !Array.isArray(a) && !gt(a) ? Oa(a) : a, o = n(e), r = n(t);
  if (o === r)
    return !0;
  if (Array.isArray(o) || Array.isArray(r)) {
    if (!Array.isArray(o) || !Array.isArray(r) || o.length !== r.length)
      return !1;
    for (let a = 0; a < o.length; a++)
      if (!tn(o[a] === void 0 ? null : o[a], r[a] === void 0 ? null : r[a]))
        return !1;
    return !0;
  }
  if (!gt(o) || !gt(r))
    return !1;
  const s = Object.keys(o).filter((a) => o[a] !== void 0), i = Object.keys(r).filter((a) => r[a] !== void 0);
  return s.length === i.length && s.every((a) => Object.hasOwn(r, a) && tn(o[a], r[a]));
}
function Da(e, t) {
  const n = /* @__PURE__ */ new Map();
  function o(r) {
    if (n.has(r))
      return n.get(r);
    const s = e.nodes[r], i = !!s && (s.kind === "extrusion" || s.kind === "revolution" ? s.sketchId === t : At(s).some(o));
    return n.set(r, i), i;
  }
  return (e.joints ?? []).filter((r) => o(r.bodyA) || o(r.bodyB)).map(({ id: r, bodyA: s, bodyB: i }) => ({ id: r, bodyA: s, bodyB: i })).sort((r, s) => r.id < s.id ? -1 : r.id > s.id ? 1 : 0);
}
function Ta(e, t) {
  const n = /* @__PURE__ */ new Map();
  function o(s) {
    if (n.has(s))
      return n.get(s);
    const i = s === t || At(e.nodes[s]).some(o);
    return n.set(s, i), i;
  }
  const r = (s, i) => s.id < i.id ? -1 : s.id > i.id ? 1 : 0;
  return {
    joints: (e.joints ?? []).filter((s) => o(s.bodyA) || o(s.bodyB)).map(({ id: s, bodyA: i, bodyB: a }) => ({ id: s, bodyA: i, bodyB: a })).sort(r),
    tracers: (e.tracers ?? []).filter((s) => o(s.bodyId)).map(({ id: s, bodyId: i }) => ({ id: s, bodyId: i })).sort(r)
  };
}
function bi(e) {
  if (e?.kind === "mirror")
    return { kind: e.kind, source: e.source, plane: e.plane, offset: e.offset };
  if (e?.kind === "pattern")
    return { kind: e.kind, source: e.source, pattern: e.pattern };
}
function wu(e, t, n, o, r) {
  e.id !== t.id && Fe("commands must preserve the project identity");
  const s = [];
  function i(f, b, g) {
    if (!tn(f, b)) {
      if (gt(f) && gt(b) && g.length < 128) {
        for (const M of /* @__PURE__ */ new Set([...Object.keys(f), ...Object.keys(b)]))
          i(Object.hasOwn(f, M) ? f[M] : void 0, Object.hasOwn(b, M) ? b[M] : void 0, [...g, M]);
        return;
      }
      s.push({ path: g, before: yi(f), after: yi(b) });
    }
  }
  i(e, t, []);
  const a = Object.entries(e.sketches ?? {}).filter(([f, b]) => !tn(b, t.sketches?.[f])).map(([f]) => ({ sketchId: f, joints: Da(e, f) })), c = Object.values(e.nodes).flatMap((f) => f.kind !== "mirror" && f.kind !== "pattern" || tn(bi(f), bi(t.nodes[f.id])) ? [] : [{ bodyId: f.id, kind: f.kind, ...Ta(e, f.id) }]);
  return {
    version: 1,
    kind: "apply",
    projectId: e.id,
    label: n,
    changes: s,
    selection: [...o],
    ...a.length || c.length || r ? { context: {
      ...a.length ? { sketchJoints: a } : {},
      ...c.length ? { bodyOperations: c } : {},
      ...r ? { kernel: { id: r.id, package: r.package, version: r.version } } : {}
    } } : {}
  };
}
function wi(e, t) {
  let n = e;
  for (const o of t.slice(0, -1)) {
    if (!gt(n) || !Object.hasOwn(n, o))
      throw new Error(`Recorded command is stale at ${t.join(".")}`);
    n = n[o];
  }
  if (!gt(n))
    throw new Error(`Recorded command is stale at ${t.join(".")}`);
  return { parent: n, key: t[t.length - 1] };
}
function xu(e, t = {}) {
  const n = e.context?.kernel;
  if (!n)
    return;
  const o = (t.kernels ?? []).find((r) => r.id === n.id && r.package === n.package);
  if (!o)
    throw new Error(`Recorded command was built with the ${n.id} kernel (${n.package} ${n.version}), which this host does not provide`);
  if (o.version !== n.version)
    throw new Error(`Recorded command is stale: it was built with ${n.package} ${n.version}, but this host has ${o.version}`);
}
function Mu(e, t, n = {}) {
  if (t.projectId !== e.id)
    throw new Error("Recorded command belongs to a different project");
  xu(t, n);
  for (const r of t.context?.sketchJoints ?? [])
    if (!e.sketches || !Object.hasOwn(e.sketches, r.sketchId) || !tn(Da(e, r.sketchId), r.joints))
      throw new Error(`Recorded command is stale: joint relationships changed for sketch ${r.sketchId}`);
  for (const r of t.context?.bodyOperations ?? [])
    if (e.nodes[r.bodyId]?.kind !== r.kind || !tn(Ta(e, r.bodyId), { joints: r.joints, tracers: r.tracers }))
      throw new Error(`Recorded command is stale: joint or tracer relationships changed for ${r.kind} ${r.bodyId}`);
  for (const r of t.changes) {
    const { parent: s, key: i } = wi(e, r.path), a = Object.hasOwn(s, i) ? s[i] : void 0;
    if (r.before.present ? a === void 0 || !tn(a, r.before.value) : a !== void 0)
      throw new Error(`Recorded command is stale at ${r.path.join(".")}`);
  }
  const o = structuredClone(e);
  for (const r of t.changes) {
    const { parent: s, key: i } = wi(o, r.path);
    r.after.present ? Object.defineProperty(s, i, { value: structuredClone(r.after.value), enumerable: !0, writable: !0, configurable: !0 }) : delete s[i];
  }
  return o.id !== e.id && Fe("commands must preserve the project identity"), (!gt(o.nodes) || !t.selection.every((r) => Object.hasOwn(o.nodes, r))) && Fe("selection refers to a missing object"), o;
}
function xi(e, t) {
  const n = yu(e);
  function o(r) {
    if (!(!r || typeof r != "object" || Object.isFrozen(r))) {
      Object.freeze(r);
      for (const s of Object.values(r))
        o(s);
    }
  }
  return o(e), Object.freeze({ command: e, text: n, summary: t });
}
const $o = /* @__PURE__ */ new WeakMap();
function ys(e) {
  if ($o.has(e))
    return $o.get(e);
  let t;
  try {
    const n = Gt(e);
    t = { loft: n.usesLoft, smooth: n.usesSmoothLoft, pairing: n.usesLoftPairing };
  } catch {
    t = void 0;
  }
  return t !== void 0 && Object.isFrozen(e) && $o.set(e, t), t;
}
function Na(e) {
  return ys(e)?.loft;
}
function Pa(e) {
  return ys(e)?.smooth;
}
function Ra(e) {
  return ys(e)?.pairing;
}
function La(e) {
  return e.version === 1 && Na(e) === !0;
}
function ku(e, t) {
  let n = !1, o = !1, r = !1;
  for (const [s, i] of Object.entries(t.nodes)) {
    if (i.kind !== "code")
      continue;
    o || (o = Pa(i.program) === !0), r || (r = Ra(i.program) === !0);
    const a = e.nodes[s], c = a?.kind === "code" ? a.program : void 0;
    if (c && (c === i.program || _t(c, i.program))) {
      n || (n = i.program.version === 2);
      continue;
    }
    let f = i.program.version;
    c && f === 1 && !La(c) && (f = 2), f === 2 && Na(i.program) === !1 && (f = 1), f !== i.program.version && (t.nodes[s] = { ...i, program: { ...i.program, version: f } }), n || (n = f === 2);
  }
  n && t.version < 42 && (t.version = 42), o && t.version < 43 && (t.version = 43), r && t.version < 46 && (t.version = 46);
}
function $u(e) {
  if (e) {
    if (e.kind === "boolean")
      return e.inputs[0];
    if (e.kind === "exact-feature" || e.kind === "mirror" || e.kind === "pattern" || e.kind === "split")
      return e.source;
  }
}
function Mi(e, t) {
  const n = [];
  for (let o = t, r = 0; !e.roots.includes(o) && r < 64; r++) {
    const s = Object.values(e.nodes).find((i) => At(i).includes(o));
    if (!s)
      break;
    n.push(s.id), o = s.id;
  }
  return n;
}
function vu(e, t, n, o = 0) {
  const r = structuredClone(e), s = r.nodes[t];
  if (!s)
    throw new Error(h`Step not found: ${t}`);
  const i = s.kind === "boolean" ? s.inputs[o] : $u(s);
  if (i) {
    const f = n(i);
    return r.nodes[f.id] = f, s.kind === "boolean" ? s.inputs = s.inputs.map((b, g) => g === o ? f.id : b) : (s.kind === "exact-feature" || s.kind === "mirror" || s.kind === "pattern" || s.kind === "split") && (s.source = f.id), { document: r, insertedId: f.id, downstream: [t, ...Mi(r, t)] };
  }
  const a = n(t);
  r.nodes[a.id] = a;
  const c = Object.values(r.nodes).find((f) => f.id !== a.id && At(f).includes(t));
  return c ? (c.kind === "boolean" ? c.inputs = c.inputs.map((f) => f === t ? a.id : f) : c.kind === "exact-feature" ? (c.source === t && (c.source = a.id), c.others && (c.others = c.others.map((f) => f === t ? a.id : f))) : (c.kind === "mirror" || c.kind === "pattern" || c.kind === "split") && c.source === t && (c.source = a.id), { document: r, insertedId: a.id, downstream: [c.id, ...Mi(r, c.id)] }) : (r.roots = r.roots.map((f) => f === t ? a.id : f), { document: r, insertedId: a.id, downstream: [] });
}
function Su(e, t) {
  const [n, o, r] = e.scale, s = Math.abs(n - o) < 1e-9 && Math.abs(o - r) < 1e-9, i = t.rotation.some((g) => Math.abs(g) > 1e-9);
  if (!s && i)
    throw new Error(h("The feature was stretched after it was made, so it cannot be removed. Reset its scale first."));
  const a = Zr(e.rotation), c = Zr(t.rotation), f = [0, 1, 2].flatMap((g) => [0, 1, 2].map((M) => a[3 * g] * c[M] + a[3 * g + 1] * c[3 + M] + a[3 * g + 2] * c[6 + M])), b = e.rotation.every((g) => g === 0) ? [...t.rotation] : i ? fs(f) : [...e.rotation];
  return { position: ds(t.position, e), rotation: b, scale: t.scale.map((g, M) => g * e.scale[M]) };
}
function Au(e, t) {
  const n = e.nodes[t];
  if (n?.kind !== "exact-feature")
    throw new Error(h("Select an exact feature"));
  const o = e.nodes[n.source], r = e.roots.indexOf(t), s = (b) => b === t ? o.id : Array.isArray(b) ? b.map(s) : b && typeof b == "object" ? Object.fromEntries(Object.entries(b).map(([g, M]) => [g, s(M)])) : b, { physics: i, role: a, ...c } = o, f = new Set(e.roots.filter((b) => b !== t).map((b) => e.nodes[b].name));
  e.nodes[o.id] = {
    ...c,
    color: n.color,
    transform: Su(n.transform, o.transform),
    ...n.physics ? { physics: n.physics } : {},
    ...n.role ? { role: n.role } : {},
    ...r >= 0 ? { name: ft(o.name, f) } : {}
  };
  for (const b of Object.values(e.nodes))
    b.id !== t && ("source" in b && b.source === t || At(b).includes(t)) && (e.nodes[b.id] = { ...b, ..."source" in b && b.source === t ? { source: o.id } : {}, ..."inputs" in b ? { inputs: b.inputs.map((g) => g === t ? o.id : g) } : {} });
  r >= 0 && (e.roots[r] = o.id), delete e.nodes[t];
  for (const b of n.others ?? [])
    !e.roots.includes(b) && !Object.values(e.nodes).some((g) => At(g).includes(b)) && e.roots.splice(r >= 0 ? e.roots.indexOf(o.id) + 1 : e.roots.length, 0, b);
  e.parametric && (e.parametric.bindings = e.parametric.bindings.filter((b) => b.nodeId !== t));
  for (const b of ["assembly", "joints", "tracers", "drawings"])
    e[b] && (e[b] = s(e[b]));
  return o.id;
}
function _a(e, t, n) {
  const o = [];
  for (const s of e) {
    const i = { ...structuredClone(s), id: $e(), bodyA: t.get(s.bodyA), bodyB: t.get(s.bodyB) };
    i.control && [...n, ...o].some((a) => a.control?.port === i.control.port) && (i.control = { port: fa([...n, ...o]) }), o.push(i);
  }
  const r = new Map(e.map((s, i) => [s.id, o[i].id]));
  for (const s of o)
    if (s.gearMesh) {
      const i = r.get(s.gearMesh.joint);
      i ? s.gearMesh = { ...s.gearMesh, joint: i } : delete s.gearMesh;
    }
  return o;
}
function ze(e, t) {
  if (!(e.version >= t)) {
    if (cn(e), e.version < 6 && Object.hasOwn(e, "modelSource"))
      throw new Error(h("Legacy modelSource data cannot be overwritten"));
    wn(e), e.version = t;
  }
}
function En(e, t) {
  if (Wo(t).some((n) => qc(n.relations)) && ze(e, Yc), t.kind === "region" && t.edgeMatches !== void 0)
    ze(e, 38);
  else if (t.kind === "region" && t.placements !== void 0)
    ze(e, Array.isArray(t.placements) && t.placements.some((n) => n?.referenceEdge !== void 0 || n?.targetEdge !== void 0) ? 37 : 36);
  else if (t.kind === "region" && Kc(t))
    ze(e, 35);
  else if (t.kind === "outline" && t.relations !== void 0) {
    const n = new Set(t.relations.map((o) => o.kind));
    ze(e, n.has("arc-tangent") ? 34 : n.has("tangent") ? 33 : n.has("radius") ? 32 : 31);
  } else t.kind === "path" ? ze(e, t.segmentConstraints !== void 0 ? 28 : t.anchors !== void 0 || t.vertexIds !== void 0 ? 16 : 15) : e.version < 3 && (e.version = 3);
}
function ki(e, t, n, o, r) {
  return ze(e, 12), e.nodes[t] = {
    id: t,
    kind: "revolution",
    featureVersion: 1,
    sketchId: n,
    angle: o.angle,
    ...o.axisOffset === void 0 ? {} : { axisOffset: o.axisOffset },
    name: ft(h("Revolution"), new Set(e.roots.map((s) => e.nodes[s].name))),
    color: "#eea52b",
    transform: { ...at(), position: r }
  }, e.roots.push(t), [t];
}
const Fa = (e) => e === "split" ? {
  selection: h("Select one top-level body to split"),
  joints: h("Detach this body’s joints before splitting it"),
  tracers: h("Remove this body’s motion tracers before splitting it")
} : e === "mirror" ? {
  selection: h("Select one top-level body to mirror"),
  joints: h("Detach this body’s joints before mirroring"),
  tracers: h("Remove this body’s motion tracers before mirroring")
} : e === "exact-feature" ? {
  selection: h("Select a top-level body for the exact feature"),
  joints: h("Detach this body’s joints before adding an exact feature"),
  tracers: h("Remove this body’s motion tracers before adding an exact feature")
} : {
  selection: h("Select one top-level body to pattern"),
  joints: h("Detach this body’s joints before patterning"),
  tracers: h("Remove this body’s motion tracers before patterning")
}, es = (e, t) => e === "thicken" ? h`Thickened ${t}` : e === "join" ? h`Join of ${t}` : e === "split" ? h`${t}, cut` : e === "sheet-fillet" ? h`Fillet of ${t}` : e === "trim" ? h`${t} trimmed` : e === "fillet" ? h`Fillet of ${t}` : e === "chamfer" ? h`Chamfer of ${t}` : e === "shell" ? h`Shell of ${t}` : e === "draft" ? h`Draft of ${t}` : e === "sheet" ? h`Sheet of ${t}` : e === "flange" ? h("Flange") : e === "bend" ? h("Bend") : e === "hem" ? h("Hem") : e === "extrude" ? h`Extrusion on ${t}` : e === "cut" ? h`Cut in ${t}` : h("Cut-out"), ts = (e) => ga(e) ? ma : Al(e) ? kl : El(e) ? $l : Cl(e) ? vl : Il(e) ? Sl : jl(e) ? Zo : Ol(e) ? Ko : wa(e) ? ya : xa(e) ? Gr : Dl(e.edges) ? ba : 41;
function sr(e, t, n) {
  const { kind: o, source: r } = n, s = e.nodes[r], i = e.roots.indexOf(r), a = Fa(o);
  if (i < 0 || !s || s.reference)
    throw new Error(a.selection);
  if (e.joints?.some((b) => b.bodyA === r || b.bodyB === r))
    throw new Error(a.joints);
  if (e.tracers?.some((b) => b.bodyId === r))
    throw new Error(a.tracers);
  ze(e, o === "mirror" ? 13 : o === "pattern" ? 14 : ts(n));
  const c = s.physics, f = o === "mirror" ? h`Mirror of ${s.name}` : o === "pattern" ? h`Pattern of ${s.name}` : es(n.operation, s.name);
  return e.nodes[t] = {
    ...n,
    id: t,
    name: ft(f, new Set(e.roots.map((b) => e.nodes[b].name))),
    color: s.color,
    transform: at(),
    ...s.role ? { role: s.role } : {},
    ...c ? { physics: {
      version: 1,
      motion: c.motion,
      densityKgM3: c.densityKgM3,
      friction: c.friction,
      restitution: c.restitution,
      intent: "rigid",
      ...c.material ? { material: c.material } : {}
    } } : {}
  }, e.roots[i] = t, [t];
}
function ir(e, t, n) {
  yn(e, t);
  const o = Fa(n), r = (s, i = /* @__PURE__ */ new Set()) => s === t ? !0 : i.has(s) ? !1 : (i.add(s), At(e.nodes[s]).some((a) => r(a, i)));
  if (e.joints?.some((s) => r(s.bodyA) || r(s.bodyB)))
    throw new Error(o.joints);
  if (e.tracers?.some((s) => r(s.bodyId)))
    throw new Error(o.tracers);
}
const Ba = (e, t, n) => t === n || At(e.nodes[t]).some((o) => Ba(e, o, n));
function Ln(e) {
  return Object.fromEntries(Ho.filter((t) => e[t] !== void 0).map((t) => [t, structuredClone(e[t])]));
}
const qr = (e) => ({
  ...e,
  ...e.provenance !== void 0 ? { provenance: structuredClone(e.provenance) } : {},
  transform: { position: [...e.transform.position], rotation: [...e.transform.rotation], scale: [...e.transform.scale] },
  ...e.kind === "box" ? { size: [...e.size] } : {},
  ...e.kind === "boolean" ? { inputs: [...e.inputs] } : {},
  ...e.kind === "split" ? { normal: [...e.normal] } : {}
}), Eu = (e, t) => e.kind === "mesh" && t.kind === "mesh" ? e.positions !== t.positions && (e.positions.length !== t.positions.length || !e.positions.every((n, o) => n === t.positions[o])) || e.indices !== t.indices && (e.indices.length !== t.indices.length || !e.indices.every((n, o) => n === t.indices[o])) ? !1 : _t({ ...e, positions: null, indices: null }, { ...t, positions: null, indices: null }) : _t(e, t);
function vo(e, t) {
  for (const n of Object.keys(e))
    delete e[n];
  for (const [n, o] of Object.entries(t))
    Object.defineProperty(e, n, { value: o, enumerable: !0, writable: !0, configurable: !0 });
}
function yn(e, t) {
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
      return At(i).some(r);
    };
    if (r(n.id))
      throw new Error(h`Edit ${n.name} through its shape parameters, or detach its generator first`);
  }
}
function Yr(e, t) {
  const n = (o) => {
    const r = e.nodes[o];
    return hs(r) ? r.sketchId === t : At(r).some(n);
  };
  if (e.joints?.some((o) => n(o.bodyA) || n(o.bodyB)))
    throw new Error(h("Detach joints before editing their sketches"));
}
function ar(e, t, n) {
  const o = e.sketches?.[t];
  if (!o)
    throw new Error(h("Sketch does not exist"));
  Yr(e, t);
  const r = { ...o, ...structuredClone(n) };
  if (r.profile.id !== o.profile.id || r.profile.kind !== o.profile.kind)
    throw new Error(h("Keep sketch profile identity and kind when editing"));
  n.profile && (En(e, r.profile), Jc(o.profile, r.profile, $e)), r.artworkProfile !== void 0 && e.version < 40 ? e.version = 40 : r.artworkSourceId !== void 0 && e.version < 39 && (e.version = 39), e.sketches[t] = r;
}
function So(e) {
  const t = [];
  for (const [n, o] of Object.entries(e.sketches ?? {})) {
    if (o.profile?.kind !== "region" || o.profile.placements === void 0)
      continue;
    const r = Bc(o.profile, (s) => qn(s, e));
    r !== o.profile && (e.sketches[n] = { ...o, profile: r }, t.push(n));
  }
  return t;
}
function Dr(e, t) {
  return Object.values(t.sketches ?? {}).flatMap((n) => Wo(n.profile).flatMap((o) => {
    if (!o.relations?.length)
      return [];
    const r = e.sketches?.[n.id]?.profile, s = r && Wo(r).find((g) => g.id === o.id), i = o === s || _t(o, s);
    if (i && t.parametric === e.parametric)
      return [];
    const a = Js(o, (g) => qn(g, t), (g) => qn(g, t, "deg"));
    if (i && _t(a, Js(o, (g) => qn(g, e), (g) => qn(g, e, "deg"))))
      return [];
    const c = { points: o.points, constraints: a.filter((g) => !qs(g)) }, f = a.filter(qs), b = ia(c, o.points);
    return b && _c(o.points, o.bulges, f) ? [] : [{ sketch: n, profile: o, request: c, curves: f, chordsSatisfied: b }];
  }));
}
function $i(e, t, n, o, r = !1) {
  const s = new Map(Object.keys(t.nodes).map((b) => [b, $e()]));
  Math.max(e.version, t.version) >= 5 && (cn(e), cn(t)), t.version >= 8 && e.version < 8 && wn(e), !e.roots.length && e.simulation === void 0 && t.version >= 8 && t.simulation && (e.simulation = structuredClone(t.simulation)), e.version = Math.max(e.version, t.version);
  const i = new Map((t.version >= 5 ? t.provenance?.records ?? [] : []).map((b) => [b.id, $e()]));
  t.version >= 5 && t.provenance && (e.provenance = { version: 1, records: [...e.provenance?.records ?? [], ...t.provenance.records.map((b) => ({ ...structuredClone(b), id: i.get(b.id) }))] });
  const a = new Map(Object.keys(t.sketches ?? {}).map((b) => [b, $e()]));
  for (const [b, g] of Object.entries(t.sketches ?? {})) {
    e.sketches ?? (e.sketches = {});
    const M = structuredClone(g);
    M.id = a.get(b), M.profile.id = $e(), delete M.artworkSourceId, delete M.artworkProfile, typeof M.plane == "object" && (M.plane = { face: ha(M.plane.face, (S) => s.get(S)) }), e.sketches[M.id] = M;
  }
  const c = new Set(e.roots.map((b) => e.nodes[b].name));
  for (const [b, g] of Object.entries(t.nodes)) {
    const M = qr(g);
    t.version >= 5 && M.provenance && (M.provenance = M.provenance.map((S) => i.get(S))), M.id = s.get(b), hs(M) && (M.sketchId = a.get(M.sketchId)), M.kind === "exact-feature" && M.sketchId && (M.sketchId = a.get(M.sketchId)), M.kind === "boolean" && (M.inputs = M.inputs.map((S) => s.get(S))), (M.kind === "mirror" || M.kind === "split" || M.kind === "pattern" || M.kind === "exact-feature" || M.kind === "instance") && (M.source = s.get(M.source)), M.kind === "exact-feature" && Object.assign(M, Xo(M, (S) => s.get(S))), t.roots.includes(b) && n(M), e.nodes[M.id] = M;
  }
  t.parametric || da(t, e, s);
  const f = t.roots.map((b) => s.get(b));
  e.roots.push(...f);
  for (const b of f)
    e.nodes[b].name = ft(e.nodes[b].name, c), c.add(e.nodes[b].name);
  if (o && wl(e, t, s, o, a), t.version >= 8 && t.tracers?.length && (e.version < 8 && wn(e), e.tracers = [...e.tracers ?? [], ...t.tracers.map((b) => ({ ...structuredClone(b), id: $e(), bodyId: s.get(b.bodyId) }))]), t.joints?.length && (e.joints = [...e.joints ?? [], ..._a(t.joints, s, e.joints ?? [])]), t.assembly?.groups?.length) {
    const b = new Map(t.assembly.groups.map((S) => [S.id, $e()])), g = e.assembly ?? { version: 1 }, M = (t.assembly.views ?? []).map((S) => ({ ...structuredClone(S), id: $e(), steps: S.steps.map((w) => ({ ...structuredClone(w), id: $e(), ...w.group !== void 0 ? { group: b.get(w.group) } : {}, ...w.bodies ? { bodies: w.bodies.map((_) => s.get(_)) } : {} })) }));
    e.assembly = { ...g, groups: [...g.groups ?? [], ...t.assembly.groups.map((S) => ({ ...structuredClone(S), id: b.get(S.id), members: S.members.map((w) => s.get(w)), ...S.parent !== void 0 ? { parent: b.get(S.parent) } : {} }))], ...M.length ? { views: [...g.views ?? [], ...M] } : {} };
  }
  if (t.assembly?.mates?.length) {
    const b = e.assembly ?? { version: 1 };
    e.assembly = { ...b, mates: [...b.mates ?? [], ...xl(t.assembly.mates, s, $e)] };
  }
  if (t.instructions && (e.instructions = Ml(e.instructions, t.instructions, s, $e)), r && t.assembly?.suppressed?.length) {
    const b = e.assembly ?? { version: 1 };
    e.assembly = { ...b, suppressed: [...b.suppressed ?? [], ...t.assembly.suppressed.map((g) => s.get(g))] };
  }
  return f;
}
function Cu(e, t) {
  const n = ds(t.position, { ...e, scale: [1, 1, 1] });
  return t.rotation.every((o) => o === 0) ? { position: n, rotation: [...e.rotation], scale: [...t.scale] } : { position: n, rotation: fs(Iu(Zr(e.rotation), Zr(t.rotation))), scale: [...t.scale] };
}
const Iu = (e, t) => {
  const n = new Array(9).fill(0);
  for (let o = 0; o < 3; o++)
    for (let r = 0; r < 3; r++)
      for (let s = 0; s < 3; s++)
        n[o * 3 + r] += e[o * 3 + s] * t[s * 3 + r];
  return n;
}, Ut = (e) => e.assembly ?? { version: 1 };
function ju(e, t, n) {
  ze(e, 50);
  const o = Ut(e), r = t.map(() => $e()), s = t.map((i, a) => {
    if (i.parent !== void 0 && !(i.parent >= 0 && i.parent < a))
      throw new Error("Import groups must list parents first");
    return { id: r[a], name: i.name.trim().slice(0, 160) || h("STEP assembly"), members: i.members.map((c) => n[c]), ...i.parent !== void 0 ? { parent: r[i.parent] } : {}, ...i.source ? { source: structuredClone(i.source) } : {} };
  });
  e.assembly = { ...o, groups: [...o.groups ?? [], ...s] };
}
function Ou(e, t) {
  if (!e.roots.some((r) => e.nodes[r]?.kind === "instance"))
    return;
  const n = new Set(e.roots), o = (r) => r.transform.scale.every((s) => s === 1);
  for (const r of [...e.roots]) {
    const s = e.nodes[r];
    if (s?.kind !== "instance" || n.has(s.source) && e.nodes[s.source].kind !== "instance")
      continue;
    const i = s.source, a = e.nodes[i];
    if (a) {
      const f = e.roots.filter((M) => At(e.nodes[M]).includes(i)), b = f.length === 1 ? e.nodes[f[0]] : void 0;
      if (!!b && o(b) && (b.kind === "exact-feature" || b.kind === "boolean" && b.inputs[0] === i && (b.operation === "subtract" || !!b.useHoleRoles && b.inputs.slice(1).every((M) => e.nodes[M].role === "hole")))) {
        e.nodes[r] = { ...s, source: b.id, transform: zc(s.transform, a.transform) };
        continue;
      }
    }
    const c = aa(e, r, a ? e : t, $e);
    e.assembly?.mates?.length && (e.assembly = { ...e.assembly, mates: ca(e.assembly.mates, r, (f) => c.get(f)) });
  }
}
const za = (e) => /\bfit\s*"/.test(e.source), _n = /* @__PURE__ */ new Map();
function Kr(e) {
  if (!za(e))
    return;
  if (_n.has(e.source))
    return _n.get(e.source);
  let t;
  try {
    t = Gt({ ...e, parameters: {} }).fits;
  } catch {
    t = void 0;
  }
  return _n.size > 64 && _n.delete(_n.keys().next().value), _n.set(e.source, t), t;
}
function Du(e, t) {
  const n = Tl(e), o = n ? Kr(t) : void 0;
  if (!(!n || !o))
    for (const [r, s] of Object.entries(o)) {
      const i = oa(s);
      if (!i)
        throw new Error(h`There is no fit “${s}”; printer fits lists them.`);
      const a = t.parameters[r];
      if (a !== void 0 && a.replace(/\s+/g, " ").trim() !== Nl(Pl(n, i).value))
        throw new Error(h`${r} comes from the printer profile ${n.name} (fit “${i.name}”); change it there.`);
    }
}
function ao(e = wr(), t = {}) {
  const n = Object.freeze((t.kernels ?? []).map((p) => (ja(p), Object.freeze({ id: p.id, package: p.package, version: p.version }))));
  let o;
  function r(p, m, y) {
    const d = p.nodes[m];
    if (d?.kind !== "exact-feature" && d?.kind !== "surface")
      throw new Error(h("Select an exact feature"));
    if (!o)
      throw new Error(h("Exact display meshes can only be committed by the exact kernel."));
    if (y.sourceKey !== (d.kind === "surface" ? Uc(p, m) : Vc(p, m)))
      throw new Error(h("The model changed while the exact kernel was running. Recompute the exact features again."));
    const $ = y.sheet ? { sheet: !0, ...y.openEdges?.length ? { openEdges: y.openEdges.map((Z) => Array.from(Z)) } : {} } : {}, N = y.fit ? { fit: { maxDistance: y.fit.maxDistance, rmsDistance: y.fit.rmsDistance } } : {}, z = { ...d, display: { sourceKey: y.sourceKey, positions: Array.from(y.positions), indices: Array.from(y.indices), ...$, ...N } };
    d.kind === "exact-feature" && d.operation === "join" && (y.sheet ? z.reference = !0 : delete z.reference), p.nodes[m] = z;
  }
  let s = Er(Xt(e)), i = [], a = 0, c = "Opened", f = !1, b = !1;
  const g = [], M = [], S = /* @__PURE__ */ new Set(), w = /* @__PURE__ */ new Set(), _ = (p) => {
    for (const m of [...w])
      try {
        m(p);
      } catch {
      }
  }, D = (p, m) => {
    w.size && _(xi(p, m));
  }, T = () => ({ document: s, selection: Object.freeze([...i]), revision: a, canUndo: !!g.length, canRedo: !!M.length, label: c }), K = () => {
    for (const p of [...S])
      p(T());
  }, J = () => ({ document: s, selection: [...i], label: c });
  function I(p, m, y) {
    const d = { ...s, ...s.version >= 8 && s.tracers ? { tracers: structuredClone(s.tracers) } : {}, roots: [...s.roots], ...s.joints ? { joints: structuredClone(s.joints) } : {}, ...s.parametric ? { parametric: structuredClone(s.parametric) } : {}, ...s.sketches ? { sketches: structuredClone(s.sketches) } : {}, nodes: Object.fromEntries(Object.entries(s.nodes).map(([W, ie]) => [W, qr(ie)])) }, $ = m(d);
    Ou(d, s);
    const N = So(d);
    Ls(d), (d.printers || Object.values(d.nodes).some((W) => W.kind === "code" && za(W.program) || W.kind === "hole" && !!W.standard.printerFit)) && (d.version < Cr && ze(d, Cr), _s(d, Kr)), d.printers && d.version < Fs && d.printers.profiles.some((W) => Object.keys(W.fits).some((ie) => oa(ie)?.kind === "play")) && ze(d, Fs), d.version < Bs && (d.printers?.profiles.some((W) => Object.keys(W.fits).some(Mo)) || Object.values(d.nodes).some((W) => W.kind === "hole" && !!W.standard.printerFit && Mo(W.standard.printerFit) || W.kind === "code" && Object.values(Kr(W.program) ?? {}).some(Mo))) && ze(d, Bs), ku(s, d), Dc(d), (f || d.version >= 6 && d.modelSource) && (cn(d), d.version = Math.max(6, d.version), d.modelSource = { version: 1, language: "brickwright-design", source: zs(d.modelSource?.source, d) }), d.version < Yo && Tc(d) && ze(d, Yo), d.version < Gr && sa(d) && ze(d, Gr), d.version < Ko && Nc(d) && ze(d, Ko), xo(d);
    for (const W of N)
      Yr(d, W);
    if (y && !_t(d, y))
      throw new Error("Recorded command no longer matches the current model rules");
    for (const [W, ie] of Object.entries(d.nodes)) {
      const re = s.nodes[W];
      re && Eu(ie, re) && (d.nodes[W] = re);
    }
    const z = (W) => {
      const { nodes: ie, ...re } = W;
      return re;
    };
    if (tn(z(d), z(s)) && Object.keys(d.nodes).length === Object.keys(s.nodes).length && Object.entries(d.nodes).every(([W, ie]) => s.nodes[W] === ie))
      return;
    const Z = Er(d), q = $ ?? i.filter((W) => !!Z.nodes[W]), ue = w.size ? xi(wu(s, Z, p, q, o), p) : void 0;
    g.push(J()), g.length > 100 && g.shift(), M.length = 0, s = Z, i = q, c = p, a++, ue && _(ue), K();
  }
  function j(p, m, y = []) {
    I(p, (d) => {
      const $ = structuredClone(d.printers ?? { profiles: [] });
      if (m($), $.profiles.length > Us)
        throw new Error(h`At most ${Us} printer profiles`);
      if ($.active !== void 0 && !$.profiles.some((N) => N.id === $.active) && delete $.active, $.profiles.length ? d.printers = $ : delete d.printers, y.length) {
        d.version < Cr && ze(d, Cr), _s(d, Kr);
        for (const { id: N, display: z } of y)
          r(d, N, z);
      }
    });
  }
  function te(p, m = /* @__PURE__ */ new Map(), y = []) {
    I("Edit parameters", (d) => {
      d.version === 1 && (d.version = 2), d.version < Vs && p.bindings.some(($) => Lc($.property) !== void 0) && (cn(d), d.version = Vs), d.parametric = structuredClone(p);
      for (const [$, N] of m)
        ar(d, $, { profile: N });
      if (y.length) {
        Ls(d);
        for (const { id: $, display: N } of y)
          r(d, $, N);
      }
    });
  }
  function le(p, m) {
    if (m.throwIfAborted(), b || a !== p)
      throw new Error(h("The model changed while solving outline constraints. Apply again."));
  }
  async function H(p, m, y, d, $) {
    le($, d);
    const N = /* @__PURE__ */ new Map();
    for (const { sketch: z, profile: Z, request: q, curves: ue, chordsSatisfied: W } of Dr(p, m))
      try {
        const ie = W ? Z.points : await y(structuredClone(q), d);
        if (le($, d), !ia(q, ie))
          throw new Error(h("The solved outline did not meet every constraint."));
        const re = Pc(ie, Z.bulges, ue), Q = { ...Z, points: structuredClone(ie), ...re ? { bulges: re } : {} }, G = N.get(z.id) ?? z.profile;
        N.set(z.id, G.kind === "region" ? { ...G, loops: G.loops.map((he) => he.id === Z.id ? Q : he) } : Q);
      } catch (ie) {
        le($, d);
        const re = ie instanceof Error ? ie.message : String(ie);
        throw new Error(h`Outline “${z.name}”: ${re}`);
      }
    for (const z of Object.values(m.sketches ?? {})) {
      const Z = N.get(z.id) ?? z.profile;
      if (!(Z?.kind !== "region" || Z.edgeMatches === void 0))
        try {
          const q = await Rc(Z, (ue) => qn(ue, m), async (ue, W) => (le($, W), y(ue, W)), d);
          le($, d), q !== Z && N.set(z.id, q);
        } catch (q) {
          le($, d);
          const ue = q instanceof Error ? q.message : String(q);
          throw new Error(h`Outline “${z.name}”: ${ue}`);
        }
    }
    return N;
  }
  const U = /* @__PURE__ */ new WeakSet(), V = () => {
    if (s.version < 6 && Object.hasOwn(s, "modelSource"))
      throw new Error(h("Legacy modelSource data cannot be overwritten"));
    cn(s);
  };
  function oe(p, m) {
    if (V(), m.expectedRevision !== void 0 && m.expectedRevision !== a)
      throw new Error(h("The design changed while editing source. Reload or merge your draft."));
    let y = Fc(p, s, { regenerate: m.regenerate });
    for (const [N, z] of Object.entries(s.nodes)) {
      const Z = y.nodes[N];
      if (Z && s.version >= 5 && z.provenance?.some((q) => !Z.provenance?.includes(q)))
        throw new Error(h("Keep source attribution on retained geometry"));
    }
    for (const N of Object.values(y.nodes))
      if (N.kind === "boolean" && N.inputs.some((z) => y.nodes[z]?.reference))
        throw new Error(h("Reference helpers cannot be combined into printable solids"));
    const d = [], $ = (N) => {
      const { name: z, color: Z, transform: q, physics: ue, provenance: W, generator: ie, ...re } = N;
      return re;
    };
    for (const [N, z] of Object.entries(s.nodes)) {
      const Z = y.nodes[N];
      if (!z.generator || !Z?.generator)
        continue;
      const q = /* @__PURE__ */ new Set(), ue = (W) => {
        if (q.has(W))
          return;
        q.add(W);
        const ie = s.nodes[W];
        At(ie).forEach(ue);
      };
      ue(N);
      for (const W of q)
        if (W !== N && !_t(s.nodes[W], y.nodes[W]))
          throw new Error(h("Edit generated construction through its recipe, or detach the generator"));
      if (!_t($(z), $(Z)))
        throw new Error(h("Edit generated construction through its recipe, or detach the generator"));
      _t(z.generator, Z.generator) || d.push(N);
    }
    for (const [N, z] of Object.entries(y.nodes))
      z.generator && !s.nodes[N]?.generator && d.push(N);
    for (const [N, z] of Object.entries(s.nodes))
      z.generator && y.nodes[N] && !y.nodes[N].generator && y.nodes[N].physics && (y.nodes[N].physics = { ...y.nodes[N].physics, sourcePreset: void 0 });
    if (d.length) {
      if (!m.regenerate)
        throw new Error(h("Generator source edits need the shape reconstruction callback"));
      const N = { ...y };
      delete N.modelSource;
      const z = ao(N);
      try {
        for (const Z of d)
          z.replaceGenerated(Z, m.regenerate(y.nodes[Z].generator, y.nodes[Z].name));
        y = structuredClone(z.state.document);
      } finally {
        z.dispose();
      }
    }
    return delete y.modelSource, y;
  }
  function se(p, m, y) {
    if (b || a !== y)
      throw new Error(h("The design changed while editing source. Reload or merge your draft."));
    m.modelSource = { version: 1, language: "brickwright-design", source: zs(p, m) };
    const d = Object.freeze({ document: Er(Xt(m)), revision: y });
    return U.add(d), d;
  }
  function de(p, m = {}) {
    const y = a, d = s, $ = oe(p, m);
    if (Rs($), Dr(d, $).length)
      throw new Error(h("This source edit requires solving its outline constraints."));
    const N = So($);
    xo($);
    for (const z of N)
      Yr($, z);
    return se(p, $, y);
  }
  const ce = {
    get state() {
      return T();
    },
    // Labels describe the actions restored by each undo/redo, without copying geometry.
    get history() {
      return { past: g.map((p, m) => g[m + 1]?.label ?? c), future: [...M].reverse().map((p) => p.label) };
    },
    /** The model as it was `steps` Undo steps ago (1: before the last edit), read-only; undefined
     * past the start of the history. For comparisons (`diff undo <n>`); it changes nothing. */
    pastDocument(p) {
      return Number.isSafeInteger(p) && p >= 1 ? g[g.length - p]?.document : void 0;
    },
    get modelSource() {
      return s.version >= 6 && s.modelSource ? s.modelSource.source : Oc(s);
    },
    enableModelSource() {
      V(), f = !0;
    },
    /** True after `enableModelSource`: every commit keeps the model source up to date. */
    get modelSourceLive() {
      return f;
    },
    prepareModelSource: de,
    async prepareModelSourceWithOutlineSolve(p, m, y, d) {
      const $ = a, N = s;
      le($, d);
      const z = oe(p, m);
      Rs(z);
      const Z = await H(N, z, y, d, $);
      le($, d);
      for (const [ue, W] of Z)
        z.sketches[ue] = { ...z.sketches[ue], profile: W };
      const q = So(z);
      xo(z);
      for (const ue of /* @__PURE__ */ new Set([...Z.keys(), ...q]))
        Yr(z, ue);
      return se(p, z, $);
    },
    applyPreparedModelSource(p) {
      if (b || !U.has(p) || p.revision !== a)
        throw new Error(h("The design changed while editing source. Reload or merge your draft."));
      const m = a;
      return I("Edit model source", (y) => (vo(y, structuredClone(p.document)), i.filter((d) => !!y.nodes[d]))), U.delete(p), a !== m;
    },
    applyModelSource(p, m = {}) {
      return ce.applyPreparedModelSource(de(p, m));
    },
    subscribe(p) {
      return S.add(p), () => {
        S.delete(p);
      };
    },
    /** Stream accepted model actions; this transient journal is not saved in the model. */
    subscribeCommands(p) {
      return w.add(p), () => {
        w.delete(p);
      };
    },
    /** Kernels this session accepts in recorded commands. */
    get kernels() {
      return n;
    },
    /** Commits made while `run` executes contain this kernel's output; their records carry its
     * identity so replay can refuse another kernel version. The kernel must be one of `kernels`. */
    withKernel(p, m) {
      const y = n.find(($) => $.id === p.id && $.package === p.package && $.version === p.version);
      if (!y)
        throw new Error(`This session does not provide the ${p.id} kernel (${p.package} ${p.version})`);
      if (o && o !== y)
        throw new Error("Only one kernel can record an edit");
      const d = o;
      o = y;
      try {
        return m();
      } finally {
        o = d;
      }
    },
    /** Replay data through the same validation and Undo boundary used by the GUI. */
    executeCommand(p) {
      const m = typeof p == "string" ? bu(p) : Qr(p), y = a;
      if (m.kind === "undo")
        return ce.undo(), a !== y;
      if (m.kind === "redo")
        return ce.redo(), a !== y;
      if (m.kind === "select") {
        if (!m.ids.every((z) => Object.hasOwn(s.nodes, z)))
          throw new Error("Select existing objects");
        const N = !_t(i, m.ids);
        return ce.select(m.ids), N;
      }
      const d = Mu(s, m, { kernels: n }), $ = () => I(m.label, (N) => (vo(N, structuredClone(d)), [...m.selection]), d);
      return m.context?.kernel ? ce.withKernel(m.context.kernel, $) : $(), a !== y;
    },
    select(p) {
      const m = [...new Set(p)].filter((y) => Object.hasOwn(s.nodes, y));
      _t(m, i) || (i = m, D({ version: 1, kind: "select", ids: [...i] }, i.length ? `Select ${i.length} object${i.length === 1 ? "" : "s"}` : "Clear selection"), K());
    },
    /** Record reviewed source metadata for existing geometry; no fetching or insertion. */
    attachProvenance(p, m) {
      I("Record model provenance", (y) => {
        if (!p.length || !p.every((N) => Object.hasOwn(y.nodes, N)))
          throw new Error("Select existing objects for model provenance");
        cn(y);
        const d = structuredClone(m), $ = y.provenance?.records.find((N) => N.id === d.id);
        if ($ && JSON.stringify($) !== JSON.stringify(d))
          throw new Error("Source record identity already exists with different metadata");
        y.version = Math.max(y.version, 5), y.provenance = { version: 1, records: [...y.provenance?.records ?? [], ...$ ? [] : [d]] };
        for (const N of p)
          y.nodes[N].provenance = [.../* @__PURE__ */ new Set([...y.nodes[N].provenance ?? [], d.id])];
      });
    },
    rename(p) {
      I("Rename design", (m) => {
        m.title = p;
      });
    },
    /** One atomic assembly edit, preserving project identity and all prior Undo.
     * A fully mutable candidate keeps extension code away from frozen snapshots. */
    editAssembly(p, m, y = {}) {
      if (y.expectedRevision !== void 0 && y.expectedRevision !== a)
        throw new Error(h("The design changed before this edit could be applied."));
      const d = structuredClone(s);
      if (m(d) !== void 0)
        throw new Error("Assembly edits must finish synchronously");
      if (d.id !== s.id)
        throw new Error("Assembly edits must keep the project identity");
      I(p, (N) => {
        vo(N, d);
      });
    },
    /** Groups top-level bodies under a name, in one Undo step (document version 50). The bodies
     * leave any group they were in. Returns the new group's id. */
    groupBodies(p, m, y = {}) {
      const d = $e();
      return I("Group bodies", ($) => {
        const N = [...new Set(m)];
        if (!N.length || !N.every((ue) => $.roots.includes(ue)))
          throw new Error(h("Select top-level bodies to group"));
        const z = p.trim();
        if (!z || z.length > 160 || /[\u0000-\u001f]/.test(z))
          throw new Error(h("Name the group (at most 160 characters)"));
        ze($, 50);
        const Z = Ut($);
        if (y.parent !== void 0 && !Z.groups?.some((ue) => ue.id === y.parent))
          throw new Error(h("The parent group does not exist"));
        const q = (Z.groups ?? []).map((ue) => ({ ...ue, members: ue.members.filter((W) => !N.includes(W)) }));
        return q.push({ id: d, name: z, members: N, ...y.parent !== void 0 ? { parent: y.parent } : {} }), $.assembly = { ...Z, groups: q }, N;
      }), d;
    },
    renameGroup(p, m) {
      I("Rename group", (y) => {
        const d = m.trim();
        if (!d || d.length > 160 || /[\u0000-\u001f]/.test(d))
          throw new Error(h("Name the group (at most 160 characters)"));
        const $ = Ut(y);
        if (!$.groups?.some((N) => N.id === p))
          throw new Error(h("The group does not exist"));
        y.assembly = { ...$, groups: $.groups.map((N) => N.id === p ? { ...N, name: d } : N) };
      });
    },
    /** Linked instances of a top-level body (document version 51), one per placement (rotation and
     * position; an instance of an instance links to its source). One Undo step; returns the ids. */
    addInstances(p, m, y = {}) {
      const d = m.map(() => $e());
      return I("Add linked instances", ($) => {
        const N = $.nodes[p];
        if (!N || !$.roots.includes(p))
          throw new Error(h("Select a top-level body to link"));
        const z = N.kind === "instance" ? $.nodes[N.source] : N;
        if (z.reference || z.role === "hole")
          throw new Error(h("Reference helpers and holes cannot have linked instances"));
        if (!m.length)
          throw new Error(h("Give at least one placement"));
        if (Object.values($.nodes).filter((q) => q.kind === "instance").length + m.length > ui)
          throw new Error(h`At most ${ui} linked instances`);
        ze($, Zs);
        const Z = new Set($.roots.map((q) => $.nodes[q].name));
        return m.forEach((q, ue) => {
          const W = ft(y.names?.[ue]?.trim() || h`${z.name} instance`, Z);
          Z.add(W), $.nodes[d[ue]] = { id: d[ue], kind: "instance", instanceVersion: 1, source: z.id, name: W, color: z.color, transform: { position: [...q.position], rotation: [...q.rotation], scale: [1, 1, 1] }, ...z.physics ? { physics: structuredClone(z.physics) } : {} }, $.roots.push(d[ue]);
        }), d;
      }), d;
    },
    /** Makes linked instances independent copies of their source (same shape and place), in one Undo step. */
    unlinkInstances(p) {
      I("Unlink instances", (m) => {
        const y = [...new Set(p)];
        if (!y.length || !y.every((d) => m.nodes[d]?.kind === "instance"))
          throw new Error(h("Select linked instances"));
        for (const d of y) {
          const $ = aa(m, d, m, $e);
          m.assembly?.mates?.length && (m.assembly = { ...m.assembly, mates: ca(m.assembly.mates, d, (N) => $.get(N)) });
        }
        return y;
      });
    },
    /** Replaces the mates (document version 51) and moves bodies to the placements solved for them,
     * in one Undo step. */
    setMates(p, m, y = []) {
      I(p, (d) => {
        m.length && ze(d, bl(m));
        const $ = Ut(d), N = { ...$ };
        m.length ? N.mates = structuredClone([...m]) : delete N.mates, d.assembly = N;
        for (const { id: z, transform: Z } of y) {
          if (!d.roots.includes(z))
            throw new Error(h("Object does not exist"));
          const q = { ...d.nodes[z], transform: structuredClone(Z) };
          Or(d, q), d.nodes[z] = q;
        }
      });
    },
    /** Sets the bodies the mates never move (document version 53). With none, each connected set
     * of mated bodies keeps the first body of its first mate in place, as before. Moves nothing. */
    setGroundedBodies(p) {
      I("Ground bodies", (m) => {
        const y = [...new Set(p)];
        if (y.some((N) => !m.roots.includes(N)))
          throw new Error(h("Object does not exist"));
        const d = Ut(m), $ = { ...d };
        y.length ? (ze(m, yl), $.grounded = y) : delete $.grounded, m.assembly = $;
      });
    },
    /** Dissolves a group: its bodies and subgroups move to its parent (or the top level). */
    ungroup(p) {
      I("Ungroup", (m) => {
        const y = Ut(m), d = y.groups?.find((z) => z.id === p);
        if (!d)
          throw new Error(h("The group does not exist"));
        let $ = y.groups.filter((z) => z.id !== p).map((z) => z.parent === p ? d.parent !== void 0 ? { ...z, parent: d.parent } : (({ parent: Z, ...q }) => q)(z) : z);
        d.parent !== void 0 && ($ = $.map((z) => z.id === d.parent ? { ...z, members: [...z.members, ...d.members] } : z));
        const N = y.views?.map((z) => ({ ...z, steps: z.steps.flatMap((Z) => {
          if (Z.group !== p)
            return [Z];
          const q = gl(y, p);
          return q.length ? [{ id: Z.id, bodies: q, direction: Z.direction, distance: Z.distance }] : [];
        }) }));
        m.assembly = { ...y, groups: $, ...N ? { views: N } : {} };
      });
    },
    /** Adds an exploded view, or replaces the one with the same id. */
    setExplodedView(p) {
      I("Edit exploded view", (m) => {
        ze(m, 50);
        const y = Ut(m), d = y.views ?? [], $ = structuredClone(p);
        m.assembly = { ...y, views: d.some((N) => N.id === p.id) ? d.map((N) => N.id === p.id ? $ : N) : [...d, $] };
      });
    },
    removeExplodedView(p) {
      I("Remove exploded view", (m) => {
        const y = Ut(m);
        if (!y.views?.some((d) => d.id === p))
          throw new Error(h("The exploded view does not exist"));
        m.assembly = { ...y, views: y.views.filter((d) => d.id !== p) };
      });
    },
    /** Leaves top-level bodies out of the model (or puts them back), in one Undo step. */
    setSuppressed(p, m) {
      I(m ? "Suppress bodies" : "Unsuppress bodies", (y) => {
        const d = [...new Set(p)];
        if (!d.length || !d.every((Z) => y.roots.includes(Z)))
          throw new Error(h("Select top-level bodies"));
        m && ze(y, 50);
        const $ = Ut(y), N = new Set($.suppressed ?? []);
        for (const Z of d)
          m ? N.add(Z) : N.delete(Z);
        if (m && y.roots.every((Z) => N.has(Z)))
          throw new Error(h("At least one body must stay in the model"));
        const z = { ...$ };
        N.size ? z.suppressed = y.roots.filter((Z) => N.has(Z)) : delete z.suppressed, y.assembly = z;
      });
    },
    /** Saves the current parameters and suppression as a named configuration (replacing one of
     * that name), and makes it the active one. Returns its id. */
    saveConfiguration(p) {
      let m = $e();
      return I("Save configuration", (y) => {
        ze(y, 50);
        const d = Ut(y), $ = d.configurations?.find((z) => z.name === p.trim());
        $ && (m = $.id);
        const N = ml(y, p, m);
        if (!$ && (d.configurations?.length ?? 0) >= 64)
          throw new Error(h("At most 64 configurations"));
        y.assembly = { ...d, configurations: $ ? d.configurations.map((z) => z.id === m ? N : z) : [...d.configurations ?? [], N], active: m };
      }), m;
    },
    /** Switches to a configuration: its parameter values and suppressed bodies, in one Undo step. */
    useConfiguration(p) {
      const m = s.assembly?.configurations?.find((y) => y.id === p || y.name === p);
      if (!m)
        throw new Error(h`Unknown configuration: ${p}`);
      if (Dr(s, { ...s, parametric: s.parametric ? { ...s.parametric, parameters: Object.fromEntries(Object.entries(s.parametric.parameters).map(([y, d]) => [y, m.parameters[y] !== void 0 ? { ...d, expression: m.parameters[y] } : d])) } : void 0 }).length)
        throw new Error(h("This configuration changes parameters that drive constrained outlines; apply it from the Parameters panel."));
      I("Use configuration", (y) => {
        pl(y, m);
      });
    },
    removeConfiguration(p) {
      I("Remove configuration", (m) => {
        const y = Ut(m), d = y.configurations?.find((N) => N.id === p || N.name === p);
        if (!d)
          throw new Error(h`Unknown configuration: ${p}`);
        const $ = { ...y, configurations: y.configurations.filter((N) => N !== d) };
        $.active === d.id && delete $.active, m.assembly = $;
      });
    },
    /** `newSheetId`: the id of a new sheet (a replayed `drawing new`); otherwise a fresh one. */
    saveDrawingSheet(p, m, y) {
      const d = m ?? y ?? $e();
      return I(m ? "Edit drawing sheet" : "Add drawing sheet", ($) => {
        const N = ti(p.source), z = ti(p.source) ? void 0 : ni($, p.source);
        if (N ? !cl($) : !z)
          throw new Error(h("Choose an available drawing source."));
        const Z = $.drawings ?? [];
        if (m && !Z.some((O) => O.id === d))
          throw new Error(h("Drawing sheet does not exist."));
        if (!m && Z.some((O) => O.id === d))
          throw new Error(h`A drawing sheet with id ${d} exists.`);
        const q = { ...structuredClone(p), id: d }, ue = q.annotations?.filter((O) => [O.from, O.to].some((B) => ri(B) || oi(B))) ?? [], W = ue.filter((O) => O.sketchId === z?.sketch.id), ie = q.dimensionSets?.filter((O) => O.sketchId === z?.sketch.id && [O.origin, ...O.anchors].some(ri)) ?? [];
        if (z && (W.length || ie.length)) {
          const O = si(z.sketch.profile, $e);
          for (const B of W)
            B.from = O.get(B.from) ?? B.from, B.to && (B.to = O.get(B.to) ?? B.to);
          for (const B of ie)
            B.origin = O.get(B.origin) ?? B.origin, B.anchors = B.anchors.map((xe) => O.get(xe) ?? xe);
        }
        const re = /* @__PURE__ */ new Map(), Q = (Array.isArray(q.distanceDimensions) ? q.distanceDimensions : []).flatMap((O) => [O?.from, O?.to]).flatMap((O) => O && "curve" in O ? [{ bodyId: O.bodyId, source: O.curve }] : []);
        for (const O of [...Array.isArray(q.curveDimensions) ? q.curveDimensions : [], ...Q]) {
          const B = O?.source;
          if (!B || B === "cylinder" || ii(B) || !oi(B.anchor))
            continue;
          const xe = ni($, { ...B, featureId: O.bodyId });
          if (!xe)
            continue;
          let F = re.get(B.sketchId);
          F || (F = si(xe.sketch.profile, $e), re.set(B.sketchId, F)), B.anchor = F.get(B.anchor) ?? B.anchor;
        }
        const G = q.annotations?.some((O) => O.kind === "aligned"), he = q.annotations?.some((O) => O.kind === "radius" || O.kind === "arc-length"), Te = q.explode !== void 0 ? 50 : q.exactEdges !== void 0 || q.autoDimensions !== void 0 ? ll : q.titleBlock !== void 0 ? 29 : N ? q.curveDimensions !== void 0 ? 27 : q.section?.additionalJogs !== void 0 ? 26 : q.edgeDimensions !== void 0 ? 25 : q.section?.jog !== void 0 ? 24 : q.section !== void 0 ? 23 : q.partsList === void 0 ? 21 : 22 : he ? 20 : G ? 19 : ue.length ? 18 : q.section?.jog !== void 0 ? 17 : q.annotations !== void 0 ? 11 : q.section ? 10 : 9, qe = q.dimensionSets !== void 0 ? ul : q.zones !== void 0 ? fl : q.datums !== void 0 || q.tolerances !== void 0 ? dl : Te;
        $.version < qe && ($.version = qe), (q.distanceDimensions !== void 0 || Array.isArray(q.edgeDimensions) && q.edgeDimensions.some((O) => O?.faces !== void 0) || Array.isArray(q.curveDimensions) && q.curveDimensions.some((O) => O?.source && ii(O.source))) && $.version < ai && ($.version = ai), hl(q) && $.version < ci && ($.version = ci), q.bendTable !== void 0 && $.version < li && ($.version = li), $.drawings = m ? Z.map((O) => O.id === d ? q : O) : [...Z, q];
      }), d;
    },
    removeDrawingSheet(p) {
      I("Remove drawing sheet", (m) => {
        if (!m.drawings?.some((y) => y.id === p))
          throw new Error(h("Drawing sheet does not exist."));
        m.drawings = m.drawings.filter((y) => y.id !== p);
      });
    },
    setParametric(p, m) {
      if (Dr(s, { ...s, parametric: p }).length)
        throw new Error(h("This parameter edit requires solving its outline constraints."));
      te(p, /* @__PURE__ */ new Map(), m);
    },
    async setParametricWithOutlineSolve(p, m, y) {
      const d = a, $ = structuredClone(p), N = await H(s, { ...s, parametric: $ }, m, y, d);
      le(d, y), te($, N);
    },
    detachGenerator(p) {
      I("Detach shape generator", (m) => {
        if (!m.nodes[p]?.generator)
          throw new Error(h("No generator to detach"));
        if (al(m.nodes[p]))
          throw new Error(h("Cube edges are linked; use a Box for independent dimensions"));
        delete m.nodes[p].generator, m.nodes[p].physics && (m.nodes[p].physics = { ...m.nodes[p].physics, sourcePreset: void 0 });
      });
    },
    replaceGenerated(p, m, y = {}) {
      const d = Xt(m);
      if (d.roots.length !== 1 || d.joints?.length || d.parametric || d.sketches || d.version >= 5 && d.provenance)
        throw new Error(h("Expected one generated body"));
      I(y.label ?? "Edit shape parameters", ($) => {
        $.version >= 5 && cn(d);
        const N = $.nodes[p];
        if (!N)
          throw new Error(h("Object does not exist"));
        if (y.resetScale && $.parametric?.bindings.some((re) => re.nodeId === p && ["scaleX", "scaleY", "scaleZ"].includes(re.property)))
          throw new Error(h("Detach driving scale expressions before rebuilding"));
        if (y.resetScale) {
          const re = /* @__PURE__ */ new Set(), Q = (G) => {
            if (!re.has(G)) {
              re.add(G);
              for (const he of Object.values($.nodes))
                if (At(he).includes(G)) {
                  if (he.transform.scale.some((Te) => Math.abs(Te - 1) > 1e-9))
                    throw new Error(h("Reset parent scaling before rebuilding this body"));
                  Q(he.id);
                }
            }
          };
          Q(p);
        }
        const z = /* @__PURE__ */ new Set(), Z = (re) => {
          if (z.has(re))
            return;
          z.add(re);
          const Q = $.nodes[re];
          At(Q).forEach(Z);
        };
        if (Z(p), $.parametric?.bindings.some((re) => z.has(re.nodeId) && re.nodeId !== p))
          throw new Error(h("Detach driving expressions on the construction operands before regenerating"));
        const q = (re, Q = /* @__PURE__ */ new Set()) => {
          if (re === p)
            return !0;
          if (Q.has(re))
            return !1;
          Q.add(re);
          const G = $.nodes[re];
          return At(G).some((he) => q(he, Q));
        };
        if ($.joints?.some((re) => q(re.bodyA) || q(re.bodyB)))
          throw new Error(h("Detach joints before regenerating their bodies"));
        const ue = new Map(Object.keys(d.nodes).map((re) => [re, re === d.roots[0] ? p : $e()]));
        for (const [re, Q] of Object.entries(d.nodes)) {
          const G = qr(Q);
          G.id = ue.get(re), G.kind === "boolean" && (G.inputs = G.inputs.map((he) => ue.get(he))), (G.kind === "mirror" || G.kind === "split" || G.kind === "pattern" || G.kind === "exact-feature") && (G.source = ue.get(G.source)), G.kind === "exact-feature" && Object.assign(G, Xo(G, (he) => ue.get(he))), $.nodes[G.id] = G;
        }
        const W = $.version >= 5 ? [...new Set([...z].flatMap((re) => s.nodes[re]?.provenance ?? []))] : [];
        $.version < 5 && Object.hasOwn(N, "provenance") && ($.nodes[p].provenance = structuredClone(N.provenance));
        const ie = $.nodes[p];
        return W.length && (ie.provenance = W), ie.name = N.name, ie.color = N.color, N.role && (ie.role = N.role), ie.transform = structuredClone(N.transform), y.resetScale && (ie.transform.scale = [1, 1, 1]), N.physics && ie.physics && (ie.physics = { ...ie.physics, densityKgM3: N.physics.densityKgM3, friction: N.physics.friction, restitution: N.physics.restitution, motion: N.physics.motion }), $.version === 1 && ($.version = 2), jr($), [p];
      });
    },
    addCode(p, m = "Code object", y = {}) {
      const d = $e();
      return I("Add code object", ($) => ($.version = Math.max($.version, 4), $.nodes[d] = { id: d, kind: "code", program: structuredClone(p), name: ft(m, new Set($.roots.map((N) => $.nodes[N].name))), color: "#76b7ce", transform: { ...at(), position: y.position ?? [0, 0, 0] } }, $.roots.push(d), [d])), d;
    },
    /** `above`: exact features built on the object, computed again for the new program, in the same Undo step. */
    updateCode(p, m, y = []) {
      I("Edit code object", (d) => {
        Du(d, m);
        const $ = d.nodes[p];
        if ($?.kind !== "code")
          throw new Error(h("Select a code object"));
        yn(d, p);
        const N = { ...$, program: structuredClone(m) };
        Or(d, N), N.physics && !_t($.program, m) && (N.physics = { ...N.physics }, delete N.physics.collisionAssembly), d.nodes[p] = N;
        for (const { id: z, display: Z } of y)
          r(d, z, Z);
      });
    },
    /** Rebuild the revision-1 (triangulated) lofts of these code objects, or of every code object,
     * as ruled surfaces (CAD Script revision 2): one Undo step that changes their geometry. */
    upgradeLofts(p) {
      let m = [];
      return I("Upgrade lofts to ruled surfaces", (y) => {
        const d = p ? [...new Set(p)] : Object.keys(y.nodes);
        if (p && d.some(($) => y.nodes[$]?.kind !== "code"))
          throw new Error(h("Select a code object"));
        if (m = d.filter(($) => {
          const N = y.nodes[$];
          return N.kind === "code" && La(N.program);
        }), !m.length)
          throw new Error(h("No triangulated lofts to upgrade"));
        for (const $ of m) {
          yn(y, $);
          const N = y.nodes[$], z = { ...N, program: { ...structuredClone(N.program), version: 2 } };
          z.physics && (z.physics = { ...z.physics }, delete z.physics.collisionAssembly), y.nodes[$] = z;
        }
      }), m;
    },
    addSketch(p, m = {}) {
      const y = $e();
      return I("Add sketch", (d) => {
        En(d, p), d.sketches ?? (d.sketches = {});
        const $ = m.artworkSourceId === void 0 ? {} : { artworkSourceId: m.artworkSourceId };
        m.artworkProfile !== void 0 && d.version < 40 ? d.version = 40 : m.artworkSourceId !== void 0 && d.version < 39 && (d.version = 39), d.sketches[y] = {
          version: 1,
          id: y,
          name: m.name ?? "Sketch",
          plane: m.plane ?? "XY",
          profile: structuredClone(p),
          ...$,
          ...m.artworkProfile === void 0 ? {} : { artworkProfile: structuredClone(m.artworkProfile) }
        };
      }), y;
    },
    extrudeSketch(p, m = {}) {
      const y = $e();
      return I("Extrude sketch", (d) => (d.version = Math.max(d.version, 3), d.nodes[y] = { id: y, kind: "extrusion", featureVersion: 1, sketchId: p, distance: m.distance ?? 10, symmetric: m.symmetric ?? !1, name: ft(h("Extrusion"), new Set(d.roots.map(($) => d.nodes[$].name))), color: "#eea52b", transform: at() }, d.roots.push(y), [y])), y;
    },
    addSketchExtrusion(p, m = {}) {
      const y = $e(), d = $e();
      return I("Add sketch extrusion", ($) => (En($, p), $.sketches ?? ($.sketches = {}), $.sketches[y] = { version: 1, id: y, name: m.name ?? "Sketch", plane: m.plane ?? "XY", profile: structuredClone(p) }, $.nodes[d] = { id: d, kind: "extrusion", featureVersion: 1, sketchId: y, distance: m.distance ?? 10, symmetric: m.symmetric ?? !1, name: ft(h("Extrusion"), new Set($.roots.map((N) => $.nodes[N].name))), color: "#eea52b", transform: { ...at(), position: m.position ?? [0, 0, 0] } }, $.roots.push(d), [d])), d;
    },
    revolveSketch(p, m) {
      const y = $e();
      return I("Revolve sketch", (d) => ki(d, y, p, m, m.position ?? [0, 0, 0])), y;
    },
    addSketchRevolution(p, m) {
      const y = $e(), d = $e();
      return I("Revolve sketch", ($) => (En($, p), $.sketches ?? ($.sketches = {}), $.sketches[d] = { version: 1, id: d, name: m.name, plane: m.plane, profile: structuredClone(p) }, ki($, y, d, m, m.position ?? [0, 0, 0]))), y;
    },
    editRevolution(p, m) {
      I("Edit sketch revolution", (y) => {
        const d = y.nodes[p];
        if (d?.kind !== "revolution")
          throw new Error(h("Object is not a revolution"));
        yn(y, p), m.sketch && ar(y, d.sketchId, m.sketch), d.angle = m.angle, m.axisOffset === void 0 ? delete d.axisOffset : d.axisOffset = m.axisOffset;
      });
    },
    closeSketchPath(p, m, y) {
      I("Close sketch path", (d) => {
        const $ = d.sketches?.[p];
        if ($?.profile.kind !== "path" || $.profile.id !== m.id)
          throw new Error(h("Select an open sketch path"));
        sl({ ...$, ...y, profile: m }, d);
        const N = il(m, d);
        d.sketches[p] = { ...$, name: y.name, plane: y.plane, profile: N };
      });
    },
    removeSketchPath(p) {
      I("Delete sketch path", (m) => {
        if (m.sketches?.[p]?.profile.kind !== "path")
          throw new Error(h("Select an open sketch path"));
        delete m.sketches[p];
      });
    },
    updateSketch(p, m) {
      I("Edit sketch", (y) => {
        ar(y, p, m);
      });
    },
    editExtrusion(p, m) {
      I("Edit sketch extrusion", (y) => {
        const d = y.nodes[p];
        if (d?.kind !== "extrusion")
          throw new Error(h("Object is not an extrusion"));
        yn(y, p), m.sketch && ar(y, d.sketchId, m.sketch), d.distance = m.distance, d.symmetric = m.symmetric;
      });
    },
    mirrorBody(p, m) {
      const y = $e();
      return I("Mirror body", (d) => sr(d, y, { kind: "mirror", source: p, plane: m.plane, offset: m.offset })), y;
    },
    editMirror(p, m) {
      I("Edit mirror", (y) => {
        const d = y.nodes[p];
        if (d?.kind !== "mirror")
          throw new Error(h("Select a mirrored body"));
        ir(y, p, d.kind), d.plane = m.plane, d.offset = m.offset;
      });
    },
    /** Split a top-level body at the plane `dot(point, n) = offset` (n the normalised `normal`,
     * world millimetres) into split nodes on the same source (document version 49), in one Undo
     * step: `both` (the default) replaces the body with its two sides, `positive` or `negative`
     * keeps one. Returns the new body ids, positive side first. */
    splitBody(p, m) {
      const y = !m.keep || m.keep === "both" ? ["positive", "negative"] : [m.keep], d = y.map(() => $e());
      return I("Split body", ($) => {
        const N = $.nodes[p], z = $.roots.indexOf(p);
        if (z < 0 || !N || N.reference)
          throw new Error(h("Select one top-level body to split"));
        if (N.role === "hole")
          throw new Error(h("Hole cutters cannot be split; split the body they cut"));
        if ($.joints?.some((ue) => ue.bodyA === p || ue.bodyB === p))
          throw new Error(h("Detach this body’s joints before splitting it"));
        if ($.tracers?.some((ue) => ue.bodyId === p))
          throw new Error(h("Remove this body’s motion tracers before splitting it"));
        if (!(Math.hypot(...m.normal) > 1e-9) || !m.normal.every(Number.isFinite))
          throw new Error(h("The split plane needs a non-zero normal"));
        ze($, rl);
        const Z = new Set($.roots.map((ue) => $.nodes[ue].name)), q = N.physics;
        return y.forEach((ue, W) => {
          const ie = ft(ol(N.name, ue), Z);
          Z.add(ie), $.nodes[d[W]] = {
            id: d[W],
            kind: "split",
            splitVersion: 1,
            source: p,
            normal: [...m.normal],
            offset: m.offset,
            side: ue,
            name: ie,
            color: N.color,
            transform: at(),
            ...q ? { physics: { version: 1, motion: q.motion, densityKgM3: q.densityKgM3, friction: q.friction, restitution: q.restitution, intent: "rigid", ...q.material ? { material: q.material } : {} } } : {}
          };
        }), $.roots.splice(z, 1, ...d), d;
      }), d;
    },
    /** Move a split's plane. The other side of the same split (a split node on the same source
     * with the same plane) moves with it, so the two halves stay complementary. */
    editSplit(p, m) {
      I("Edit split", (y) => {
        const d = y.nodes[p];
        if (d?.kind !== "split")
          throw new Error(h("Select a split body"));
        if (!(Math.hypot(...m.normal) > 1e-9) || !m.normal.every(Number.isFinite))
          throw new Error(h("The split plane needs a non-zero normal"));
        const $ = (z) => z.kind === "split" && z.source === d.source && z.offset === d.offset && z.normal.every((Z, q) => Z === d.normal[q]), N = Object.values(y.nodes).filter($);
        for (const z of N) {
          ir(y, z.id, "split");
          const Z = y.nodes[z.id];
          Z.normal = [...m.normal], Z.offset = m.offset;
        }
      });
    },
    patternBody(p, m) {
      const y = $e();
      return I("Pattern body", (d) => sr(d, y, { kind: "pattern", source: p, pattern: structuredClone(m) })), y;
    },
    editPattern(p, m) {
      I("Edit pattern", (y) => {
        const d = y.nodes[p];
        if (d?.kind !== "pattern")
          throw new Error(h("Select a patterned body"));
        ir(y, p, d.kind), d.pattern = structuredClone(m);
      });
    },
    /** Exact fillet, chamfer, shell or draft of top-level bodies, in one Undo step (document version 41).
     * A `display` mesh is accepted only inside `withKernel` and only for the current model. */
    addExactFeatures(p) {
      if (!p.length)
        throw new Error(h("Select a top-level body for the exact feature"));
      const m = p.map(($) => $.id ?? $e()), d = new Set(p.map(($) => $.settings.operation)).size === 1 ? p[0].settings.operation : void 0;
      return I(d === "fillet" ? "Fillet body" : d === "chamfer" ? "Chamfer body" : d === "shell" ? "Shell body" : d === "draft" ? "Draft body" : d === "sheet" ? "Make sheet metal" : d === "flange" ? "Add flange" : d === "bend" ? "Bend sheet" : d === "cutout" ? "Cut sheet" : d === "extrude" ? "Extrude on face" : d === "cut" ? "Cut into face" : "Add exact features", ($) => (p.forEach((N, z) => {
        if (Object.hasOwn($.nodes, m[z]))
          throw new Error(h("Object identity already exists"));
        sr($, m[z], { kind: "exact-feature", featureVersion: 1, source: N.source, ...Ln(N.settings) }), N.display && r($, m[z], N.display);
      }), m)), m;
    },
    /** Insert a new exact feature before `targetId` in one Undo step (P19, no new document version). */
    insertExactFeatureBefore(p, m, y = []) {
      const d = m.id ?? $e();
      let $ = [];
      return I("Insert exact feature before step", (N) => {
        if (Object.hasOwn(N.nodes, d))
          throw new Error(h("Object identity already exists"));
        const z = N.nodes[p];
        if (!z)
          throw new Error(h`Step not found: ${p}`);
        ze(N, ts(m.settings));
        const Z = vu(N, p, (ue) => {
          const W = N.nodes[ue], ie = new Set(Object.values(N.nodes).map((re) => re.name));
          return {
            kind: "exact-feature",
            featureVersion: 1,
            id: d,
            source: ue,
            ...Ln(m.settings),
            name: ft(es(m.settings.operation, W?.name ?? z.name), ie),
            color: W?.color ?? z.color,
            transform: at()
          };
        });
        N.nodes = Z.document.nodes, N.roots = Z.document.roots, $ = Z.downstream, m.display && r(N, d, m.display);
        for (const ue of y)
          r(N, ue.id, ue.display);
        const q = new Set(y.map((ue) => ue.id));
        for (const ue of $) {
          const W = N.nodes[ue];
          W?.kind === "exact-feature" && !q.has(ue) && delete W.display;
        }
      }), { id: d, downstream: $ };
    },
    /** A plate of sheet metal in one Undo step (document version 61): a closed sketch extruded by the thickness,
     * as a sheet with its bend radius and K-factor. `sketch` is one of the model, or a new outline. */
    addSheetPlate(p) {
      const m = p.id ?? $e(), y = p.plateId ?? $e(), d = typeof p.sketch == "string" ? p.sketch : p.sketchId ?? $e();
      return I("Make sheet metal", ($) => {
        if ([m, y].some((N) => Object.hasOwn($.nodes, N)))
          throw new Error(h("Object identity already exists"));
        return typeof p.sketch != "string" && (En($, p.sketch), $.sketches ?? ($.sketches = {}), $.sketches[d] = { version: 1, id: d, name: h("Plate"), plane: "XY", profile: structuredClone(p.sketch) }), $.version = Math.max($.version, 3), $.nodes[y] = { id: y, kind: "extrusion", featureVersion: 1, sketchId: d, distance: p.thickness, symmetric: !1, name: ft(h("Plate"), new Set($.roots.map((N) => $.nodes[N].name))), color: "#9aa7b4", transform: { ...at(), ...p.position ? { position: [...p.position] } : {} }, ...p.physics ? { physics: structuredClone(p.physics) } : {} }, $.roots.push(y), sr($, m, { kind: "exact-feature", featureVersion: 1, source: y, ...Ln(p.settings) }), $.nodes[m].name = ft(h("Sheet"), new Set($.roots.filter((N) => N !== m).map((N) => $.nodes[N].name))), p.display && r($, m, p.display), [m];
      }), m;
    },
    /** A sketch on a face of a top-level body, extruded from it or cut into it, in one Undo step (document version 62).
     * `sketch` is a sketch of the model that lies on a face of `source`, or a new one. */
    addFaceSketchFeature(p) {
      const m = p.id ?? $e(), y = typeof p.sketch == "string" ? p.sketch : p.sketchId ?? $e();
      if (!jc(p.settings.operation))
        throw new Error(h("Extrude or cut a sketch on a face."));
      return I(p.settings.operation === "cut" ? "Cut into face" : "Extrude on face", (d) => {
        if (Object.hasOwn(d.nodes, m))
          throw new Error(h("Object identity already exists"));
        if (typeof p.sketch != "string") {
          if (d.sketches?.[y])
            throw new Error(h("Object identity already exists"));
          En(d, p.sketch.profile), d.sketches ?? (d.sketches = {}), d.sketches[y] = { version: 1, id: y, name: p.sketch.name ?? h("Sketch on face"), plane: Gs(p.sketch.plane), profile: structuredClone(p.sketch.profile) };
        }
        return sr(d, m, { kind: "exact-feature", featureVersion: 1, source: p.source, ...Ln({ ...p.settings, sketchId: y }) }), p.display && r(d, m, p.display), [m];
      }), m;
    },
    /** A sheet (document version 63) made from points or curves, as a reference body in one Undo step. */
    addSurface(p) {
      const m = p.id ?? $e();
      return I("Add surface", (y) => {
        if (Object.hasOwn(y.nodes, m))
          throw new Error(h("Object identity already exists"));
        ze(y, Zo);
        const d = ei(p.definition, y);
        delete d.distanceValue;
        const $ = ft(p.name?.trim() || h("Surface"), new Set(y.roots.map((N) => y.nodes[N].name)));
        return y.nodes[m] = { id: m, kind: "surface", surfaceVersion: 1, ...d, name: $, color: p.color ?? "#5fa8d3", reference: !0, transform: at() }, y.roots.push(m), p.display && r(y, m, p.display), [m];
      }), m;
    },
    /** Change what a surface is made from. `above`: what is made of it, computed again, in the same Undo step. */
    editSurface(p, m, y, d = []) {
      I("Edit surface", ($) => {
        const N = $.nodes[p];
        if (N?.kind !== "surface")
          throw new Error(h("Select a surface"));
        yn($, p);
        const z = ei(m, $);
        delete z.distanceValue;
        const { id: Z, name: q, color: ue, transform: W, reference: ie, provenance: re, physics: Q } = N;
        $.nodes[p] = { id: p, kind: "surface", surfaceVersion: 1, ...z, name: q, color: ue, transform: W, reference: ie, ...re ? { provenance: re } : {}, ...Q ? { physics: Q } : {} }, y && r($, p, y);
        for (const G of d)
          r($, G.id, G.display);
      });
    },
    /** Thicken, join or split with sheets (document version 63), in one Undo step. The bodies an entry uses (`source`, `others`)
     * leave the top level; the new ones take the place of the first. Two cuts may share their source and sheet (both sides). */
    addSurfaceFeatures(p) {
      if (!p.length)
        throw new Error(h("Select a sheet"));
      const m = p.map((d) => d.id ?? $e()), y = p[0].settings.operation;
      return I(y === "thicken" ? "Thicken sheet" : y === "join" ? "Join sheets" : y === "sheet-fillet" ? "Fillet sheets" : y === "trim" ? "Trim sheet" : "Cut with a sheet", (d) => {
        const $ = [...new Set(p.flatMap((q) => [q.source, ...q.others ?? []]))], N = new Set(d.roots.map((q) => d.nodes[q].name));
        for (const q of $) {
          if (!d.roots.includes(q))
            throw new Error(h("Select top-level bodies"));
          if (d.joints?.some((ue) => ue.bodyA === q || ue.bodyB === q))
            throw new Error(h("Detach this body’s joints before adding an exact feature"));
          if (d.tracers?.some((ue) => ue.bodyId === q))
            throw new Error(h("Remove this body’s motion tracers before adding an exact feature"));
          if (d.nodes[q].role === "hole")
            throw new Error(h("Hole cutters cannot be split; split the body they cut"));
        }
        ze(d, p.some((q) => ga(q.settings)) ? ma : Zo);
        const z = d.roots.indexOf(p[0].source), Z = [];
        return p.forEach((q, ue) => {
          const { operation: W } = q.settings, ie = d.nodes[q.source], re = W === "split" ? q.others ?? [] : W === "trim" ? [q.source] : [q.source, ...q.others ?? []];
          if (!nl(W))
            throw new Error(h("Choose thicken, join or cut"));
          if (Object.hasOwn(d.nodes, m[ue]))
            throw new Error(h("Object identity already exists"));
          for (const he of re)
            if (or(d, he) === !1)
              throw new Error(h`${d.nodes[he].name} is a solid, not a sheet. Thicken, join and cut take sheets.`);
          if (W === "split" && (or(d, q.source) !== !1 || ie.reference))
            throw new Error(or(d, q.source) ? Qs(ie) : h("Reference helpers cannot be combined into printable solids"));
          if (W === "trim") {
            const he = q.others?.[0] ? d.nodes[q.others[0]] : void 0;
            if (!he || or(d, he.id) !== !1 || he.reference)
              throw new Error(he && or(d, he.id) ? Qs(he) : h("Reference helpers cannot be combined into printable solids"));
          }
          const Q = ie.physics, G = ft(W === "join" && !q.others?.length ? h`${ie.name}, closed` : W === "split" ? q.settings.keep === "below" ? h`${ie.name} below the sheet` : h`${ie.name} above the sheet` : es(W, ie.name), N);
          N.add(G), d.nodes[m[ue]] = {
            kind: "exact-feature",
            featureVersion: 1,
            source: q.source,
            ...q.others?.length ? { others: [...q.others] } : {},
            ...Ln(q.settings),
            id: m[ue],
            name: G,
            color: W === "thicken" ? "#8fa3b5" : ie.color,
            transform: at(),
            ...W === "join" || W === "sheet-fillet" || W === "trim" ? { reference: !0 } : {},
            ...Q && W === "split" ? { physics: structuredClone(Q) } : {}
          }, q.display && r(d, m[ue], q.display), Z.push(m[ue]);
        }), d.roots = d.roots.filter((q) => !$.includes(q)), d.roots.splice(Math.min(z, d.roots.length), 0, ...Z), m;
      }), m;
    },
    /** Change an exact feature's settings. Without a new display the old mesh is dropped (stale). */
    /** `above`: features made on it, computed again for the new settings, in the same Undo step. `thickness`: of the plate a sheet is made of. */
    editExactFeature(p, m, y, d = [], $, N) {
      I("Edit exact feature", (z) => {
        const Z = z.nodes[p];
        if (Z?.kind !== "exact-feature")
          throw new Error(h("Select an exact feature"));
        if (N) {
          if (!Z.sketchId)
            throw new Error(h("Only an extrusion or cut on a face has a sketch"));
          if (N.plane !== void 0 && typeof N.plane != "object")
            throw new Error(h("Choose another face; the sketch stays on a face."));
          const ue = z.sketches?.[Z.sketchId];
          let W = N.plane ? { ...N, plane: Gs(N.plane) } : { ...N };
          if (W.profile && ue && W.profile.kind !== ue.profile.kind) {
            En(z, W.profile), z.sketches[Z.sketchId] = { ...ue, profile: { ...structuredClone(W.profile), id: ue.profile.id } };
            const { profile: ie, ...re } = W;
            W = re;
          } else W.profile && ue && (W = { ...W, profile: { ...W.profile, id: ue.profile.id } });
          ar(z, Z.sketchId, W);
        }
        ir(z, p, Z.kind), ze(z, ts(m));
        const q = { ...Z };
        delete q.display;
        for (const ue of Ho)
          delete q[ue];
        if (z.nodes[p] = { ...q, ...Ln(m) }, $ !== void 0) {
          const ue = z.nodes[Z.source];
          if (ue.kind !== "extrusion")
            throw new Error(h("Only a plate drawn as a sketch has a thickness to change here. Change the body the sheet was made of."));
          z.nodes[ue.id] = { ...ue, distance: $ };
        }
        y && r(z, p, y);
        for (const ue of d)
          r(z, ue.id, ue.display);
      });
    },
    /** Take an exact feature out again: its source takes its place. `above`: the features made on it, computed again. */
    removeExactFeature(p, m = []) {
      I("Remove exact feature", (y) => {
        if (y.nodes[p]?.kind !== "exact-feature")
          throw new Error(h("Select an exact feature"));
        ir(y, p, "exact-feature");
        const d = y.roots.find((N) => Ba(y, N, p)), $ = Au(y, p);
        for (const { id: N, display: z } of m)
          r(y, N, z);
        return [d === void 0 || d === p ? $ : d];
      });
    },
    /** Bodies read from a STEP file by the exact kernel, as `exact-body` nodes in one Undo step
     * (document version 45). Only inside `withKernel`: the B-rep and display are the kernel's. */
    /** With `groups` (a STEP file's product structure), the bodies are grouped as the file
     * assembles them: each group lists the indices of its entries and of its parent group. */
    addExactBodies(p, m = "Import STEP", y = []) {
      if (!p.length)
        throw new Error(h("The STEP file holds no solid to import."));
      if (!o)
        throw new Error(h("Imported exact bodies can only be committed by the exact kernel."));
      p.forEach(($, N) => {
        if ($.copyOf && !(Number.isInteger($.copyOf.source) && $.copyOf.source >= 0 && $.copyOf.source < N && !p[$.copyOf.source].copyOf))
          throw new Error(h("A repeated part must follow the body it repeats."));
      });
      const d = p.map(($) => $.id ?? $e());
      return I(m, ($) => {
        const N = p.some((Z) => !Z.copyOf && Z.body.freeform) ? Xs : p.some((Z) => Z.copyOf) ? Zs : 45;
        ze($, N);
        const z = new Set($.roots.map((Z) => $.nodes[Z].name));
        return p.forEach((Z, q) => {
          if (Object.hasOwn($.nodes, d[q]))
            throw new Error(h("Object identity already exists"));
          const ue = ft(Z.name.trim() || h("STEP body"), z);
          z.add(ue);
          const W = Z.color && /^#[0-9a-fA-F]{6}$/.test(Z.color) ? Z.color : "#9aa7b4";
          if (Z.copyOf) {
            const { position: ie, rotation: re } = Z.copyOf.transform;
            $.nodes[d[q]] = { id: d[q], kind: "instance", instanceVersion: 1, source: d[Z.copyOf.source], name: ue, color: W, transform: { position: [...ie], rotation: [...re], scale: [1, 1, 1] } };
          } else
            $.nodes[d[q]] = {
              ...Hs(Z.body),
              id: d[q],
              name: ue,
              color: W,
              transform: { ...at(), position: Z.position ? [...Z.position] : [0, 0, 0] }
            };
          $.roots.push(d[q]);
        }), y.length && ju($, y, d), d;
      }), d;
    },
    /** Replace an existing exact-body's B-rep, display and saved freeform cage in one Undo step (P12d slice 1). */
    updateExactBody(p, m, y = "Edit freeform") {
      if (!o)
        throw new Error(h("Imported exact bodies can only be committed by the exact kernel."));
      I(y, (d) => {
        const $ = d.nodes[p];
        if ($?.kind !== "exact-body")
          throw new Error(h("Select an exact body"));
        m.freeform && ze(d, Xs);
        const { name: N, color: z, transform: Z, reference: q, role: ue, provenance: W, physics: ie } = $;
        d.nodes[p] = { ...Hs(m), id: p, name: N, color: z, transform: Z, ...q ? { reference: q } : {}, ...ue ? { role: ue } : {}, ...W ? { provenance: W } : {}, ...ie ? { physics: ie } : {} };
      });
    },
    /** Commit display meshes the exact kernel computed for the current model, in one Undo step. */
    /** With `edges`, the feature's edges as they are named now (it was chosen before document version 59). */
    setExactFeatureDisplays(p) {
      p.length && I("Recompute exact features", (m) => {
        for (const { id: y, edges: d } of p)
          if (d) {
            const $ = m.nodes[y];
            if ($?.kind !== "exact-feature")
              throw new Error(h("Select an exact feature"));
            m.nodes[y] = { ...$, edges: tl(d, !0) };
          }
        for (const { id: y, display: d } of p)
          r(m, y, d);
      });
    },
    fragment(p = i) {
      return Ic(s, p);
    },
    insert(p, m = [0, 0, 0], y = {}) {
      const d = Xt(p);
      if (d.parametric && !y.mergeParameters)
        throw new Error(h("Enable parameter namespace merging when inserting a parametric model"));
      const $ = y.replace ?? [];
      I(y.label ?? "Add shape", (N) => {
        if ($.length) {
          if ($.some((z) => !N.roots.includes(z)))
            throw new Error(h("Select a top-level body"));
          N.roots = N.roots.filter((z) => !$.includes(z)), N.joints && (N.joints = Ir(N.joints.filter((z) => N.roots.includes(z.bodyA) && N.roots.includes(z.bodyB)))), jr(N);
        }
        return $i(N, d, (z) => {
          z.transform.position = z.transform.position.map((Z, q) => Z + m[q]);
        }, y.mergeParameters ? m : void 0, y.keepSuppressed);
      });
    },
    /** Records where bodies come from and under which licence (document version 56). Exports carry it. */
    recordLicence(p, m) {
      if (!p.length || p.some((y) => !s.roots.includes(y)))
        throw new Error(h("Select top-level bodies, or name them"));
      I("Record source and licence", (y) => {
        cn(y), y.version = Math.max(xr, y.version);
        const d = new TextEncoder().encode(JSON.stringify(p.map((N) => s.nodes[N]))), $ = pa(m, { bytes: d, format: "crispcad-body" }, "Recorded for the body as it was in CrispCAD at this time");
        y.provenance = { version: 1, records: [...(y.provenance?.records ?? []).map((N) => structuredClone(N)), $] };
        for (const N of p)
          y.nodes[N] = { ...y.nodes[N], provenance: [...y.nodes[N].provenance ?? [], $.id] };
        return [...p];
      });
    },
    /** Takes back licences the user recorded. Records from a library or an imported file stay. */
    clearRecordedLicence(p) {
      const m = new Set((s.version >= 5 ? s.provenance?.records ?? [] : []).filter((d) => d.asset.licence.review === "declared" && d.selectedFile.format === "crispcad-body").map((d) => d.id)), y = p.filter((d) => s.nodes[d]?.provenance?.some(($) => m.has($)));
      return y.length && I("Remove recorded licence", (d) => {
        for (const $ of y) {
          const { provenance: N, ...z } = d.nodes[$], Z = N.filter((q) => !m.has(q));
          d.nodes[$] = { ...z, ...Z.length ? { provenance: Z } : {} };
        }
        return Ws(d), d.provenance?.records.length || delete d.provenance, [...p];
      }), y.length;
    },
    /** Standard parts (fasteners.ts) placed by world transforms, in one Undo step. Each fragment
     * root gets `transform` composed with its own. Returns the new root ids. */
    insertPlaced(p, m = "Insert standard parts") {
      if (!p.length)
        throw new Error(h("Nothing to insert"));
      const y = p.map(($) => Xt($.fragment));
      if (y.some(($) => $.parametric))
        throw new Error(h("Enable parameter namespace merging when inserting a parametric model"));
      let d = [];
      return I(m, ($) => (d = y.flatMap((N, z) => $i($, N, (Z) => {
        Z.transform = Cu(p[z].transform, Z.transform);
      })), d)), d;
    },
    /** Standard holes (`hole` nodes, document version 47) in one Undo step. With `target`, the
     * holes cut that top-level body: they join it when it is already a solid/hole union, otherwise
     * the body and the holes become one. Returns the hole ids. */
    addStandardHoles(p, m, y = "Add standard hole") {
      if (!p.length)
        throw new Error(h("Nothing to insert"));
      const d = p.map(() => $e());
      return I(y, ($) => {
        ze($, 47);
        const N = new Set(Object.values($.nodes).map((W) => W.name));
        if (p.forEach((W, ie) => {
          const re = ft(W.name ?? h`${W.hole.standard.thread} hole`, N);
          N.add(re), $.nodes[d[ie]] = { ...structuredClone(W.hole), id: d[ie], name: re, color: "#7d8794", role: "hole", transform: structuredClone(W.transform) };
        }), m === void 0)
          return $.roots.push(...d), d;
        const z = $.nodes[m];
        if (!z || !$.roots.includes(m))
          throw new Error(h("Choose a top-level body for the hole"));
        if (z.reference || z.role === "hole")
          throw new Error(h("Holes cut solid bodies, not reference helpers or other holes"));
        const Z = JSON.stringify(z.transform) === JSON.stringify(at());
        if (z.kind === "boolean" && z.useHoleRoles && Z && z.inputs.length + d.length <= 100)
          return z.inputs = [...z.inputs, ...d], d;
        if ($.joints?.some((W) => W.bodyA === m || W.bodyB === m))
          throw new Error(h("Detach the selected bodies’ joints before combining them"));
        const q = $e(), ue = z.physics ?? Vn();
        return $.nodes[q] = { id: q, kind: "boolean", operation: "union", inputs: [m, ...d], useHoleRoles: !0, name: z.name, color: z.color, transform: at(), physics: { ...ue, intent: "rigid", parameters: void 0, sourcePreset: void 0, collisionHint: void 0 } }, z.name = ft(h`${z.name} body`, N), $.roots.splice($.roots.indexOf(m), 1, q), d;
      }), d;
    },
    add(p, m = {}) {
      const y = $e();
      return I(`Add ${p.kind}`, (d) => (d.nodes[y] = { ...structuredClone(p), id: y, name: ft(m.name ?? `${p.kind[0].toUpperCase()}${p.kind.slice(1)}`, new Set(d.roots.map(($) => d.nodes[$].name))), color: m.color ?? "#eea52b", transform: structuredClone(m.transform ?? at()) }, d.roots.push(y), [y])), y;
    },
    update(p, m) {
      I("Edit object", (y) => {
        if (!y.nodes[p])
          throw new Error(h("Object does not exist"));
        if (yn(y, p), y.version >= 5 && "provenance" in m)
          throw new Error("Use attachProvenance to record sources");
        if ("program" in m)
          throw new Error(h("Use updateCode to edit a code program"));
        if ("generator" in m)
          throw new Error(h("Use shape regeneration to change generator inputs"));
        if (y.nodes[p].kind === "exact-body" && ["brep", "display", "measures", "origin", "bodyVersion"].some(($) => $ in m))
          throw new Error(h("An imported exact body keeps its B-rep; import the STEP file again to replace it"));
        if (y.nodes[p].kind === "surface" && ["display", "surfaceVersion", "reference", ...Qc].some(($) => $ in m))
          throw new Error(h("A surface is a sheet: it stays a reference body. Change what it is made from with surface edit."));
        if (y.nodes[p].kind === "exact-feature" && ["display", "source", "others", "featureVersion", ...Ho].some(($) => $ in m))
          throw new Error(h("Edit an exact feature with Edit exact feature, or recompute it with the exact kernel"));
        if (m.id && m.id !== p || m.kind && m.kind !== y.nodes[p].kind)
          throw new Error(h("Cannot change object identity or kind"));
        const d = el(y.nodes[p], { ...y.nodes[p], ...structuredClone(m) });
        Or(y, d), y.nodes[p] = d;
      });
    },
    transform(p) {
      I("Transform selection", (m) => {
        for (const { id: y, transform: d } of p) {
          if (!m.nodes[y])
            throw new Error(h("Object does not exist"));
          yn(m, y);
          const $ = { ...m.nodes[y], transform: Gc(m.nodes[y], structuredClone(d)) };
          Or(m, $), m.nodes[y] = $;
        }
      });
    },
    setRole(p, m = i) {
      I("Change solid/hole role", (y) => {
        const d = [...new Set(m)];
        if (!d.length || !d.every(($) => y.roots.includes($)))
          throw new Error(h("Select a top-level body"));
        if (d.some(($) => y.nodes[$].reference))
          throw new Error(h("Reference helpers cannot be hole cutters"));
        if (p === "hole" && y.joints?.some(($) => d.includes($.bodyA) || d.includes($.bodyB)))
          throw new Error(h("Detach the selected bodies’ joints before changing them to holes"));
        y.version = Math.max(y.version, 7);
        for (const $ of d)
          y.nodes[$] = { ...y.nodes[$], role: p };
        jr(y);
      });
    },
    combine(p, m = i) {
      const y = [...new Set(m)], d = $e();
      return I(p === "subtract" ? "Subtract (first selected is the base)" : p, ($) => {
        if (y.length < 2 || !y.every((re) => $.roots.includes(re)))
          throw new Error(h("Select at least two top-level bodies"));
        if (y.some((re) => $.nodes[re].reference))
          throw new Error(h("Reference helpers cannot be combined into printable solids"));
        if ($.joints?.some((re) => y.includes(re.bodyA) || y.includes(re.bodyB)))
          throw new Error(h("Detach the selected bodies’ joints before combining them"));
        const N = p === "union" ? y.filter((re) => $.nodes[re].role === "hole") : [], z = y.filter((re) => !N.includes(re)), Z = N.length > 0, q = z.length ? z : y, ue = q[0], W = $.nodes[ue].physics ?? Vn();
        if (q.some((re) => {
          const Q = $.nodes[re].physics ?? Vn();
          return Q.densityKgM3 !== W.densityKgM3 || Q.friction !== W.friction || Q.restitution !== W.restitution || Q.motion !== W.motion;
        }))
          throw new Error(h("Combined solids must share density, contact material and motion type. Keep different materials as separate bodies."));
        $.nodes[d] = { id: d, kind: "boolean", operation: p, inputs: y, ...Z ? { useHoleRoles: !0, ...z.length ? {} : { role: "hole" } } : {}, name: p[0].toUpperCase() + p.slice(1), color: $.nodes[ue].color, transform: at(), physics: { ...W, intent: "rigid", parameters: void 0, sourcePreset: void 0, collisionHint: void 0 } }, Z && ($.version = Math.max($.version, 7));
        const ie = Math.min(...y.map((re) => $.roots.indexOf(re)));
        return $.roots = $.roots.filter((re) => !y.includes(re)), $.roots.splice(ie, 0, d), [d];
      }), d;
    },
    separate(p) {
      I("Separate operands", (m) => {
        const y = m.nodes[p];
        if (y?.kind !== "boolean" || !m.roots.includes(p))
          throw new Error(h("Select a top-level operation"));
        if (m.joints?.some((d) => d.bodyA === p || d.bodyB === p))
          throw new Error(h("Detach this body’s joints before separating its operands"));
        if (JSON.stringify(y.transform) !== JSON.stringify(at()))
          throw new Error(h("Reset the operation transform before separating its operands"));
        if (m.version >= 5 && y.provenance)
          for (const d of y.inputs)
            m.nodes[d].provenance = [.../* @__PURE__ */ new Set([...m.nodes[d].provenance ?? [], ...y.provenance])];
        return m.roots.splice(m.roots.indexOf(p), 1, ...y.inputs), delete m.nodes[p], Ws(m), m.parametric && (m.parametric.bindings = m.parametric.bindings.filter((d) => d.nodeId !== p)), [...y.inputs];
      });
    },
    duplicate(p = i) {
      I("Duplicate", (m) => {
        const y = p.filter((Z) => m.roots.includes(Z));
        if (!y.length)
          throw new Error(h("Select a top-level body"));
        const d = m.parametric?.bindings.slice() ?? [], $ = [], N = /* @__PURE__ */ new Map(), z = /* @__PURE__ */ new Map();
        for (const Z of y) {
          const q = /* @__PURE__ */ new Map(), ue = (re) => {
            if (q.has(re))
              return q.get(re);
            const Q = $e();
            q.set(re, Q);
            const G = qr(m.nodes[re]);
            if (G.id = Q, G.kind === "boolean" && (G.inputs = G.inputs.map(ue)), (G.kind === "mirror" || G.kind === "split" || G.kind === "pattern" || G.kind === "exact-feature") && (G.source = ue(G.source)), G.kind === "exact-feature" && Object.assign(G, Xo(G, (he) => q.get(he))), G.kind === "exact-feature" && G.sketchId && m.sketches?.[G.sketchId]) {
              const he = structuredClone(m.sketches[G.sketchId]);
              he.id = $e(), he.profile.id = $e(), delete he.artworkSourceId, delete he.artworkProfile, typeof he.plane == "object" && (he.plane = { face: ha(he.plane.face, (Te) => q.get(Te)) }), m.sketches[he.id] = he, G.sketchId = he.id;
            }
            if (hs(G)) {
              let he = N.get(G.sketchId);
              if (!he) {
                he = $e(), N.set(G.sketchId, he);
                const Te = structuredClone(m.sketches[G.sketchId]);
                Te.id = he, Te.profile.id = $e(), delete Te.artworkSourceId, delete Te.artworkProfile, m.sketches[he] = Te;
              }
              G.sketchId = he;
            }
            return m.nodes[Q] = G, Q;
          }, W = ue(Z), ie = m.nodes[W];
          ie.name = ft(ie.name.replace(/(?: copy| Kopie)(?: \d+)?$/, "") + h(" copy"), new Set(m.roots.map((re) => m.nodes[re].name))), ie.transform.position[0] += 10, m.roots.push(W), $.push(W);
          for (const [re, Q] of q)
            z.set(re, Q);
          m.parametric && m.parametric.bindings.push(...d.filter((re) => q.has(re.nodeId)).map((re) => ({ ...re, nodeId: q.get(re.nodeId), expression: re.nodeId === Z && re.property === "positionX" ? Zc(re.expression, m.parametric, 10) : re.expression })));
        }
        if (da(m, m, z), m.version >= 8 && m.tracers) {
          const Z = m.tracers.slice();
          m.tracers.push(...Z.filter((q) => z.has(q.bodyId)).map((q) => ({ ...structuredClone(q), id: $e(), bodyId: z.get(q.bodyId) })));
        }
        return m.joints && m.joints.push(..._a(m.joints.filter((Z) => y.includes(Z.bodyA) && y.includes(Z.bodyB)), z, m.joints)), $;
      });
    },
    remove(p = i, m = "Delete") {
      I(m, (y) => {
        if (!p.some((d) => y.roots.includes(d)))
          throw new Error(h("Select a top-level body"));
        return y.roots = y.roots.filter((d) => !p.includes(d)), y.joints && (y.joints = Ir(y.joints.filter((d) => y.roots.includes(d.bodyA) && y.roots.includes(d.bodyB)))), jr(y), [];
      });
    },
    setInitialVelocity(p, m, y) {
      I("Set initial velocity", (d) => {
        if (wn(d), !d.roots.includes(p))
          throw new Error(h("Select a top-level body"));
        d.nodes[p].physics = { ...d.nodes[p].physics ?? Vn(), initialVelocityMmS: [...m], initialAngularVelocityDps: [...y] };
      });
    },
    setSimulation(p) {
      I("Configure simulation", (m) => {
        wn(m), m.simulation = structuredClone(p);
      });
    },
    applyPhysicsMaterial(p, m = i) {
      I("Change physics material", (y) => {
        if (!m.length)
          throw new Error(h("Select a top-level body"));
        for (const d of m) {
          if (!y.roots.includes(d) || y.nodes[d].reference || y.nodes[d].role === "hole")
            throw new Error(h("Select a top-level body"));
          y.nodes[d].physics = Hc(y.nodes[d].physics ?? Vn(), p);
        }
      });
    },
    addJoint(p, m, y, d, $, N = {}) {
      let z = "";
      return I("Add connector", (Z) => {
        wn(Z);
        const q = Ks(Z, p, m, y, d, $, N);
        ["hinge", "slider"].includes(p) && (q.control = { port: fa(Z.joints ?? []) }), z = q.id, (Z.joints ?? (Z.joints = [])).push(q);
      }), z;
    },
    moveJoint(p, m, y) {
      I("Move connector", (d) => {
        const $ = d.joints?.find((z) => z.id === p);
        if (!$)
          throw new Error(h("Unknown connector"));
        const N = Ks(d, $.kind, $.bodyA, $.bodyB, m, y);
        for (const z of ["anchorA", "anchorB", "axisA", "axisB"])
          $[z] = N[z];
      });
    },
    updateJoint(p, m) {
      I("Edit connector", (y) => {
        const d = y.joints?.find(($) => $.id === p);
        if (!d)
          throw new Error(h("Unknown connector"));
        Object.assign(d, structuredClone(m));
      });
    },
    /** Printer profiles (document version 69): one Undo step each. The active one sizes every script parameter that names a fit. */
    editPrinters(p, m, y = []) {
      j(p, m, y);
    },
    addPrinterProfile(p, m = !0) {
      const y = p.id ?? $e();
      return j("Add printer profile", (d) => {
        if (d.profiles.some(($) => $.id === y))
          throw new Error(h("That printer profile exists already"));
        d.profiles.push(structuredClone({ ...p, id: y })), m && (d.active = y);
      }), y;
    },
    /** Requirements kept in the model (document version 64): one Undo step each; returns the new one's id. */
    addRequirement(p) {
      const m = p.id ?? $e();
      return I("Add requirement", (y) => {
        ze(y, p.face !== void 0 || p.direction !== void 0 ? Ys : Xc), y.requirements = [...y.requirements ?? [], structuredClone({ ...p, id: m })];
      }), m;
    },
    updateRequirement(p, m) {
      I("Edit requirement", (y) => {
        const d = y.requirements ?? [], $ = d.findIndex((z) => z.id === p);
        if ($ < 0)
          throw new Error(h("No such requirement"));
        const N = { ...d[$], ...structuredClone(m) };
        for (const z of Object.keys(N))
          N[z] === void 0 && delete N[z];
        (N.face !== void 0 || N.direction !== void 0) && ze(y, Ys), y.requirements = d.map((z, Z) => Z === $ ? N : z);
      });
    },
    /** Building instructions (document version 66): the whole block replaced in one Undo step; undefined removes it. */
    setInstructions(p, m = "Edit building steps") {
      I(m, (y) => {
        if (!p) {
          delete y.instructions;
          return;
        }
        ze(y, p.steps.some((d) => d.view !== void 0) ? la : ua), y.instructions = structuredClone(p), Wc(y);
      });
    },
    removeRequirement(p) {
      I("Remove requirement", (m) => {
        const y = m.requirements ?? [];
        if (!y.some(($) => $.id === p))
          throw new Error(h("No such requirement"));
        const d = y.filter(($) => $.id !== p);
        d.length ? m.requirements = d : delete m.requirements;
      });
    },
    removeJoint(p) {
      I("Remove connector", (m) => {
        m.joints && (m.joints = Ir(m.joints.filter((y) => y.id !== p)));
      });
    },
    /** Couple two hinges as meshing gears: ω(second) = ratio · ω(first), relative to each hinge frame. */
    meshGears(p, m, y) {
      I("Mesh gears", (d) => {
        const $ = d.joints?.find((z) => z.id === p), N = d.joints?.find((z) => z.id === m);
        if ($?.kind !== "hinge" || N?.kind !== "hinge" || $ === N)
          throw new Error(h("Choose two different hinge connectors"));
        if (!Number.isFinite(y) || Math.abs(y) < 1e-3 || Math.abs(y) > 1e3)
          throw new Error(h("Gear ratio must be between 0.001 and 1000 in magnitude"));
        wn(d), delete N.gearMesh, $.gearMesh = { joint: N.id, ratio: y };
      });
    },
    unmeshGears(p) {
      I("Unmesh gears", (m) => {
        const y = m.joints?.find((d) => d.id === p);
        if (!y?.gearMesh)
          throw new Error(h("This connector has no gear mesh"));
        delete y.gearMesh;
      });
    },
    addTracer(p, m, y = "#ef8354") {
      let d = "";
      return I("Add motion tracer", ($) => {
        wn($), d = $e(), ($.tracers ?? ($.tracers = [])).push({ id: d, bodyId: p, point: [...m], color: y });
      }), d;
    },
    removeTracer(p) {
      I("Remove motion tracer", (m) => {
        m.version >= 8 && (m.tracers = m.tracers?.filter((y) => y.id !== p));
      });
    },
    setMotorPort(p, m) {
      I("Configure motor port", (y) => {
        const d = y.joints?.find(($) => $.id === p);
        if (!d || !["hinge", "slider"].includes(d.kind))
          throw new Error(h("Unknown hinge joint"));
        m === null ? delete d.control : d.control = { port: m };
      });
    },
    detachJoints(p = i) {
      I("Detach joints", (m) => {
        m.joints && (m.joints = Ir(m.joints.filter((y) => !p.includes(y.bodyA) && !p.includes(y.bodyB))));
      });
    },
    undo() {
      const p = g.pop();
      if (!p)
        return;
      const m = c;
      M.push(J()), { document: s, selection: i, label: c } = p, a++, D({ version: 1, kind: "undo" }, `Undo: ${m}`), K();
    },
    redo() {
      const p = M.pop();
      p && (g.push(J()), { document: s, selection: i, label: c } = p, a++, D({ version: 1, kind: "redo" }, `Redo: ${c}`), K());
    },
    /** Takes another state of this project (from a connected agent) as one Undo step. */
    replaceDocument(p, m) {
      const y = Xt(p);
      if (y.id !== s.id)
        throw new Error(h("The change belongs to another project."));
      I(m, (d) => {
        const $ = d;
        for (const N of Object.keys($))
          delete $[N];
        return Object.assign($, structuredClone(y)), i.filter((N) => y.roots.includes(N));
      });
    },
    load(p) {
      s = Er(typeof p == "string" ? Cc(p) : Xt(p)), f = !1, i = [], g.length = 0, M.length = 0, c = "Opened", a++, K();
    },
    serialize() {
      return ra(s);
    },
    dispose() {
      b = !0, S.clear(), w.clear(), g.length = 0, M.length = 0;
    }
  };
  return ce;
}
const Tu = { stl: "sidecar", "3mf": "embedded", obj: "comments", urdf: "comments", step: "comments", ldraw: "comments", dxf: "comments" }, ns = (e, t) => e.roots.includes(t) && !e.nodes[t].reference && e.nodes[t].role !== "hole", Ua = (e) => typeof e == "string" && !!e.trim() && e.length <= 4096 && !/[\u0000-\u001f]/.test(e);
function Va(e, t, n) {
  const o = Xt(e), r = (n?.length ? n : o.roots).filter((g) => ns(o, g)), s = [], i = /* @__PURE__ */ new Set(), a = /* @__PURE__ */ new Set();
  if (o.version >= 5) {
    const g = (M) => {
      if (i.has(M))
        return;
      i.add(M);
      const S = o.nodes[M], w = [...S.provenance ?? []];
      s.push({ id: M, provenanceIds: w }), w.forEach((_) => a.add(_)), ka(S).forEach(g);
    };
    r.forEach(g);
  }
  const c = (o.version >= 5 ? o.provenance?.records ?? [] : []).filter((g) => a.has(g.id)), f = c.length > 0, b = Tu[t];
  return { format: t, rootIds: r, attributed: f, records: c, nodes: s, carrier: b, terms: Ma(c), notesRequired: f && (b === "sidecar" || b === "embedded") };
}
function Nu(e, t, n = {}) {
  const o = Va(e, t, n.rootIds);
  if (o.terms.nonCommercial.length && !n.nonCommercial)
    throw new ps(o.terms.nonCommercial, "export");
  if (o.notesRequired && !Ua(n.modificationNotes))
    throw new Error(h("Describe changes since insertion accurately (modificationNotes), including when unchanged."));
  return o;
}
const Wn = { value: -1 / 0, exact: !0 }, eo = { value: 1 / 0, exact: !1 }, Tr = (e, t) => e[0] * t[0] + e[1] * t[1] + e[2] * t[2], bs = (e) => 1e-9 * (1 + Math.abs(e)), vi = /* @__PURE__ */ new WeakMap();
function Pu(e) {
  let t = vi.get(e);
  return t || (t = Ll(e), vi.set(e, t)), t;
}
function rs(e) {
  if (!e.length)
    return Wn;
  const t = Math.max(...e.map((n) => n.value));
  return { value: t, exact: t === -1 / 0 || e.some((n) => n.exact && n.value >= t - bs(t)) };
}
function Ja(e) {
  const [t, ...n] = e;
  return !t || t.value === -1 / 0 ? Wn : { value: t.value, exact: t.exact && n.every((o) => o.value < t.value - bs(t.value)) };
}
const qa = (e) => ({ value: e.reduce((t, n) => t + n.value, 0), exact: e.every((t) => t.exact) }), Ya = (e) => e.length === 1 ? e[0] : { value: Math.min(...e.map((t) => t.value)), exact: !1 };
function Ru(e) {
  const t = e * Math.PI / 180;
  return [Math.cos(t), -Math.sin(t), Math.sin(t), Math.cos(t)];
}
function Si(e, t) {
  const n = Math.hypot(...e), [o, r, s] = e.map((b) => b / n), i = t * Math.PI / 180, a = Math.cos(i), c = Math.sin(i), f = 1 - a;
  return [f * o * o + a, f * o * r - c * s, f * o * s + c * r, f * o * r + c * s, f * r * r + a, f * r * s - c * o, f * o * s - c * r, f * r * s + c * o, f * s * s + a];
}
const Ao = (e, t) => [e[0] * t[0] + e[3] * t[1] + e[6] * t[2], e[1] * t[0] + e[4] * t[1] + e[7] * t[2], e[2] * t[0] + e[5] * t[1] + e[8] * t[2]];
function Pt(e, t) {
  const [n, o] = t;
  switch (e.kind) {
    case "empty":
      return Wn;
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
      const r = Pt(e.profile, t);
      return { value: r.value + n * e.vector[0] + o * e.vector[1], exact: r.exact };
    }
    case "scale":
      return Pt(e.profile, [n * e.vector[0], o * e.vector[1]]);
    case "rotate": {
      const [r, s, i, a] = Ru(e.angle);
      return Pt(e.profile, [r * n + i * o, s * n + a * o]);
    }
    case "affine": {
      const r = e.matrix, s = Pt(e.profile, [r[0] * n + r[3] * o, r[1] * n + r[4] * o]);
      return { value: s.value + n * r[2] + o * r[5], exact: s.exact };
    }
    case "offset": {
      const r = Pt(e.profile, t);
      return e.distance >= 0 && e.round ? { value: r.value + e.distance * Math.hypot(n, o), exact: r.exact } : e.distance <= 0 ? { value: r.value, exact: e.distance === 0 && r.exact } : eo;
    }
    case "union":
    case "hull":
      return rs(e.profiles.map((r) => Pt(r, t)));
    case "subtract":
      return Ja(e.profiles.map((r) => Pt(r, t)));
    case "intersect":
      return Ya(e.profiles.map((r) => Pt(r, t)));
    case "minkowski":
      return qa(e.profiles.map((r) => Pt(r, t)));
    default:
      return eo;
  }
}
function It(e, t) {
  const [n, o, r] = t, s = Math.hypot(n, o);
  switch (e.kind) {
    case "empty":
      return Wn;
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
        return { value: Rl(Pu(e.smooth), t), exact: !0 };
      let i = -1 / 0;
      for (const a of e.points)
        i = Math.max(i, Tr(a, t));
      return { value: i, exact: !0 };
    }
    case "extrude": {
      let i = -1 / 0;
      for (const a of e.points)
        i = Math.max(i, a[0] * n + a[1] * o);
      return { value: i + Math.max(0, r * e.height), exact: !0 };
    }
    case "profile-extrude": {
      if (e.twist !== 0 || e.scaleTop[0] !== 1 || e.scaleTop[1] !== 1)
        return eo;
      const i = Pt(e.profile, [n, o]);
      return { value: i.value + Math.max(0, r * e.height), exact: i.exact };
    }
    case "revolve": {
      if (e.angle === 0)
        return Wn;
      const i = Math.min(Math.abs(e.angle), 360) * Math.PI / 180, [a, c] = e.angle > 0 ? [0, i] : [-i, 0], f = (D) => n * Math.cos(D) + o * Math.sin(D), b = Math.atan2(o, n), g = (D) => i >= 2 * Math.PI - 1e-12 || [D - 2 * Math.PI, D, D + 2 * Math.PI].some((T) => T >= a && T <= c), M = g(b) ? s : Math.max(f(a), f(c)), S = g(b + Math.PI) ? -s : Math.min(f(a), f(c)), w = rs([Pt(e.profile, [M, r]), Pt(e.profile, [S, r])]), _ = Pt(e.profile, [-1, 0]);
      return { value: w.value, exact: w.exact && _.exact && _.value <= bs(0) };
    }
    case "move": {
      const i = It(e.shape, t);
      return { value: i.value + Tr(t, e.vector), exact: i.exact };
    }
    case "scale":
      return It(e.shape, [n * e.vector[0], o * e.vector[1], r * e.vector[2]]);
    case "rotate": {
      let i = t;
      for (const [a, c] of [[[0, 0, 1], e.vector[2]], [[0, 1, 0], e.vector[1]], [[1, 0, 0], e.vector[0]]])
        c && (i = Ao(Si(a, c), i));
      return It(e.shape, i);
    }
    case "axisRotate":
      return It(e.shape, Ao(Si(e.vector, e.angle), t));
    case "mirror": {
      const i = Math.hypot(...e.vector);
      if (i < 1e-12)
        return It(e.shape, t);
      const a = e.vector.map((f) => f / i), c = 2 * Tr(a, t);
      return It(e.shape, [n - c * a[0], o - c * a[1], r - c * a[2]]);
    }
    case "affine": {
      const i = e.matrix, a = It(e.shape, Ao([i[0], i[1], i[2], i[4], i[5], i[6], i[8], i[9], i[10]], t));
      return { value: a.value + n * i[3] + o * i[7] + r * i[11], exact: a.exact };
    }
    case "repeat": {
      if (e.count < 1)
        return Wn;
      const i = It(e.shape, t);
      return { value: i.value + Math.max(0, (e.count - 1) * Tr(t, e.step)), exact: i.exact };
    }
    case "union":
    case "hull":
      return rs(e.shapes.map((i) => It(i, t)));
    case "subtract":
      return Ja(e.shapes.map((i) => It(i, t)));
    case "intersect":
      return Ya(e.shapes.map((i) => It(i, t)));
    case "minkowski":
      return qa(e.shapes.map((i) => It(i, t)));
    default:
      return eo;
  }
}
function Eo(e) {
  const t = [], n = [], o = { min: [], max: [] };
  for (let r = 0; r < 3; r++) {
    const s = [0, 0, 0];
    s[r] = 1;
    const i = It(e, s);
    s[r] = -1;
    const a = It(e, s);
    n.push(i.exact && Number.isFinite(i.value) ? i.value : void 0), t.push(a.exact && Number.isFinite(a.value) ? -a.value : void 0), o.max.push(i.value), o.min.push(-a.value);
  }
  return { min: t, max: n, limit: o };
}
async function Ka(e, t) {
  const n = Xt(e);
  if (n.version < 5)
    throw new Error("No recorded library provenance for selected geometry; legacy fields are opaque.");
  if (!["stl", "3mf"].includes(t.format) || typeof t.filename != "string" || !t.filename.trim() || t.filename.length > 240 || /[\u0000-\u001f\u007f/\\]/.test(t.filename) || !(t.format === "stl" ? /\.stl$/i : /\.model$/i).test(t.filename))
    throw new Error("Attribution requires an STL or 3MF model part filename without a path.");
  if (!(t.bytes instanceof Uint8Array) || !t.bytes.byteLength)
    throw new Error("Attribution requires nonempty export bytes.");
  if (!Ua(t.modificationNotes))
    throw new Error("Explicit export modification notes are required.");
  const o = [...t.rootIds ?? n.roots.filter((w) => ns(n, w))];
  if (!o.length || new Set(o).size !== o.length || o.some((w) => !ns(n, w)))
    throw new Error("Attribution requires distinct printable document roots.");
  const r = Va(n, t.format, o), s = [...r.records], i = r.nodes.map(({ id: w, provenanceIds: _ }) => ({ id: w, provenanceIds: [..._] }));
  if (!s.length)
    throw new Error("No recorded library provenance for selected geometry.");
  const a = t.bytes.slice(), { filename: c, format: f } = t, b = t.modificationNotes, g = new TextEncoder().encode(ra(n)), [M, S] = await Promise.all([Zn(a), Zn(g)]);
  return {
    format: "brickwright-model-attribution",
    version: 1,
    scope: "recorded-library-provenance",
    geometryBinding: "caller-supplied-export",
    output: { filename: c, format: f, sha256: M, bytes: a.byteLength, units: "mm", modificationNotes: b },
    project: { id: n.id, title: n.title, sha256: S, hashEncoding: "utf8-serializeDocument" },
    rootIds: o,
    nodes: i,
    records: s,
    ...r.terms.nonCommercial.length ? { nonCommercialUseConfirmed: !0 } : {}
  };
}
function Lu(e) {
  const t = [
    `Credits and licences for: ${e.project.title}`,
    "",
    `This model contains ${e.records.length} recorded source${e.records.length === 1 ? "" : "s"}. Keep these credits with the model when you share it.`,
    `Changes before this export: ${e.output.modificationNotes}`,
    ""
  ], n = Ma(e.records);
  n.nonCommercial.length && t.push(`Non-commercial use only: ${n.nonCommercial.join(", ")}. Exported after the user confirmed non-commercial use.`, "");
  for (const { asset: o, selectedFile: r, modificationNotes: s } of e.records)
    t.push(`${o.title} (version ${o.version})`, `  Author: ${o.author}`, `  Licence: ${o.licence.spdx}`, `  Attribution: ${o.licence.attribution}`, `  Source: ${o.sourceUrl}`, `  File: ${r.url ?? r.path} (SHA-256 ${r.sha256})`, `  Changes when inserted: ${s}`, "");
  return t.join(`
`);
}
class Ai {
  constructor(t, n) {
    De(this, "source");
    De(this, "color");
    this.source = t, this.color = n;
  }
}
class zt {
  constructor(t, n) {
    De(this, "points");
    De(this, "source");
    this.points = t, this.source = n ?? `polygon2d([${t.map((o) => "[" + o.join(", ") + "]").join(", ")}])`;
  }
}
class Nr {
  constructor(t) {
    De(this, "points");
    this.points = t;
  }
}
let kn = class {
  constructor(t, n) {
    De(this, "node");
    De(this, "scope");
    this.node = t, this.scope = n;
  }
}, rn = class {
  constructor(t, n) {
    De(this, "path");
    De(this, "receiver");
    this.path = t, this.receiver = n;
  }
}, _u = class {
  constructor(t) {
    De(this, "value");
    this.value = t;
  }
}, Pr = class {
  constructor(t) {
    De(this, "parent");
    De(this, "values", /* @__PURE__ */ new Map());
    De(this, "constants", /* @__PURE__ */ new Set());
    this.parent = t;
  }
  find(t) {
    return this.values.has(t) ? this : this.parent?.find(t);
  }
};
const Co = Object.freeze({ steps: 2e4, loopIterations: 64, arrayItems: 256, callDepth: 32, astDepth: 128, astNodes: 8192 });
function Fu(e, t = {}, n = {}) {
  if (typeof e != "string")
    throw new Kn(h("Expected source text"), 0, "");
  let o = 0, r = 0, s = 0, i = !1, a = !1;
  const c = (R, O, B = "invalid-source") => {
    throw new Kn(R, O?.start ?? s, e, B);
  }, f = (R, O) => c(h`Unsupported JSCAD feature “${R}”`, O, "unsupported-feature"), b = (R) => {
    s = R.start, ++o > Co.steps && c(h("JSCAD evaluation budget exceeded"), R, "resource-limit");
  };
  new TextEncoder().encode(e).length > Jr.sourceBytes && c(h("Source exceeds 32 KiB"));
  let g;
  try {
    g = $a(e, { ecmaVersion: 2022, sourceType: "module" });
  } catch (R) {
    return R instanceof RangeError && c(h("JSCAD syntax nesting limit exceeded"), void 0, "resource-limit"), c(h("Invalid JavaScript syntax"), { start: R.pos ?? 0 });
  }
  const M = [{ node: g, depth: 0 }];
  let S = 0;
  for (; M.length; ) {
    const R = M.pop();
    (++S > 8192 || R.depth > 128) && c(h("JSCAD syntax tree limit exceeded"), R.node, "resource-limit");
    for (const O of Object.values(R.node))
      for (const B of Array.isArray(O) ? O : [O])
        B && typeof B == "object" && typeof B.type == "string" && M.push({ node: B, depth: R.depth + 1 });
  }
  const w = (R) => (["__proto__", "prototype", "constructor"].includes(R) && f(R), R), _ = () => /* @__PURE__ */ Object.create(null), D = (R) => typeof R == "object" && R !== null && Object.getPrototypeOf(R) === null, T = (R) => ((typeof R != "number" || !Number.isFinite(R) || Math.abs(R) > 1e9) && c(h("Expected a finite JSCAD number")), R), K = (R) => ((!Array.isArray(R) || R.length > Co.arrayItems) && c(h("Expected a bounded JSCAD array")), R), J = (R, O = 3) => {
    const B = K(R);
    return B.length !== O && c(h`Expected a JSCAD vector with ${O} components`), B.map(T);
  }, I = (R) => (R.length > Co.arrayItems && c(h("JSCAD array limit exceeded"), void 0, "resource-limit"), R), j = (R, O) => (R.length > Jr.sourceBytes && c(h("JSCAD expanded source limit exceeded"), void 0, "resource-limit"), new Ai(R, O));
  function te(R) {
    const O = [], B = (xe, F = 0) => {
      if (F > 32 && c(h("JSCAD array nesting limit exceeded"), void 0, "resource-limit"), Array.isArray(xe))
        for (const ge of xe)
          B(ge, F + 1);
      else xe instanceof Ai ? O.push(xe) : c(h("Expected JSCAD solid geometry"));
      O.length > 256 && c(h("JSCAD array limit exceeded"), void 0, "resource-limit");
    };
    for (const xe of R)
      B(xe);
    return O;
  }
  const le = (R) => (R.length > Jr.sourceBytes && c(h("JSCAD generated profile exceeds source budget"), void 0, "resource-limit"), new zt([], R)), H = (R, O) => (O.length || c(h("JSCAD construction returned no solids")), O.length === 1 && R !== "hull" ? O[0] : j(`${R}(${O.map((B) => B.source).join(", ")})`)), U = new Pr(), V = _(), oe = _();
  V.exports = oe, U.values.set("module", V), U.values.set("exports", oe), U.values.set("require", new rn("require")), U.values.set("Math", new rn("Math")), U.values.set("undefined", void 0);
  function se(R, O) {
    w(O);
    const B = R.find(O);
    return B || c(h`Unknown JSCAD name “${O}”`), B.values.get(O);
  }
  function de(R, O) {
    if (w(O), R instanceof rn)
      return R.path === "Math" && O === "PI" ? Math.PI : R.path === "Math" && O === "E" ? Math.E : new rn(R.path ? `${R.path}.${O}` : O);
    if (Array.isArray(R)) {
      if (O === "length")
        return R.length;
      if (["push", "concat", "map", "slice"].includes(O))
        return new rn(`array.${O}`, R);
      if (/^\d+$/.test(O))
        return R[Number(O)];
    }
    return D(R) ? R[O] : f(`property ${O}`);
  }
  function ce(R, O) {
    const B = R.computed ? d(R.property, O) : R.property.name;
    return typeof B != "string" && typeof B != "number" && f("computed property", R), w(String(B));
  }
  function p(R, O, B, xe = !1) {
    if (R.type === "Identifier") {
      w(R.name), B.values.set(R.name, O), xe && B.constants.add(R.name);
      return;
    }
    if (R.type === "AssignmentPattern") {
      p(R.left, O === void 0 ? d(R.right, B) : O, B, xe);
      return;
    }
    if (R.type === "ObjectPattern") {
      for (const F of R.properties)
        (F.type !== "Property" || F.computed) && f("destructuring", F), p(F.value, de(O, String(F.key.name ?? F.key.value)), B, xe);
      return;
    }
    if (R.type === "ArrayPattern") {
      const F = K(O);
      R.elements.forEach((ge, me) => {
        ge && p(ge, F[me], B, xe);
      });
      return;
    }
    f(R.type, R);
  }
  function m(R, O, B) {
    if (R.type === "Identifier") {
      const xe = B.find(w(R.name));
      xe || c(h`Unknown JSCAD name “${R.name}”`, R), xe.constants.has(R.name) && f("const reassignment", R), xe.values.set(R.name, O);
      return;
    }
    if (R.type === "MemberExpression") {
      const xe = d(R.object, B), F = ce(R, B);
      if (D(xe)) {
        xe[F] = O;
        return;
      }
      if (Array.isArray(xe) && /^\d+$/.test(F) && Number(F) < 256) {
        xe[Number(F)] = O;
        return;
      }
    }
    f("assignment target", R);
  }
  function y(R, O, B) {
    if (["===", "=="].includes(R))
      return O === B;
    if (["!==", "!="].includes(R))
      return O !== B;
    const xe = T(O), F = T(B);
    switch (R) {
      case "+":
        return T(xe + F);
      case "-":
        return T(xe - F);
      case "*":
        return T(xe * F);
      case "/":
        return T(xe / F);
      case "%":
        return T(xe % F);
      case "**":
        return T(xe ** F);
      case "<":
        return xe < F;
      case "<=":
        return xe <= F;
      case ">":
        return xe > F;
      case ">=":
        return xe >= F;
    }
    return f(R);
  }
  function d(R, O) {
    switch (b(R), R.type) {
      case "Literal":
        return R.value === null || ["boolean", "string", "number"].includes(typeof R.value) ? (typeof R.value == "number" && T(R.value), typeof R.value == "string" && R.value.length > 1024 && f("long string", R), R.value) : f("literal", R);
      case "Identifier":
        return se(O, R.name);
      case "ArrayExpression": {
        const B = [];
        for (const xe of R.elements)
          xe || f("array holes", R), xe.type === "SpreadElement" ? B.push(...K(d(xe.argument, O))) : B.push(d(xe, O)), I(B);
        return B;
      }
      case "ObjectExpression": {
        const B = _();
        for (const xe of R.properties) {
          if (xe.type === "SpreadElement") {
            const F = d(xe.argument, O);
            if (!D(F))
              return f("object spread requires a record", xe);
            for (const [ge, me] of Object.entries(F))
              B[w(ge)] = me;
            continue;
          }
          (xe.type !== "Property" || xe.kind !== "init" || xe.method || xe.computed) && f("object property", xe), B[w(String(xe.key.name ?? xe.key.value))] = d(xe.value, O);
        }
        return B;
      }
      case "MemberExpression":
        return de(d(R.object, O), ce(R, O));
      case "ArrowFunctionExpression":
      case "FunctionExpression":
        return (R.async || R.generator) && f("async/generator", R), new kn(R, O);
      case "CallExpression": {
        const B = d(R.callee, O), xe = [];
        for (const F of R.arguments)
          F.type === "SpreadElement" ? xe.push(...K(d(F.argument, O))) : xe.push(d(F, O)), I(xe);
        return s = R.start, z(B, xe);
      }
      case "BinaryExpression":
        return y(R.operator, d(R.left, O), d(R.right, O));
      case "LogicalExpression": {
        const B = d(R.left, O);
        return R.operator === "&&" ? B && d(R.right, O) : R.operator === "||" ? B || d(R.right, O) : B ?? d(R.right, O);
      }
      case "ConditionalExpression":
        return d(d(R.test, O) ? R.consequent : R.alternate, O);
      case "UnaryExpression": {
        const B = d(R.argument, O);
        return R.operator === "!" ? !B : R.operator === "-" ? T(-T(B)) : R.operator === "+" ? T(B) : f(R.operator, R);
      }
      case "AssignmentExpression": {
        const B = R.operator === "=" ? d(R.right, O) : y(R.operator.slice(0, -1), d(R.left, O), d(R.right, O));
        return m(R.left, B, O), B;
      }
      case "UpdateExpression": {
        const B = T(d(R.argument, O)), xe = B + (R.operator === "++" ? 1 : -1);
        return m(R.argument, xe, O), R.prefix ? xe : B;
      }
      default:
        return f(R.type, R);
    }
  }
  function $(R, O) {
    for (const B of R)
      B.type === "FunctionDeclaration" && ((B.async || B.generator) && f("async/generator", B), O.values.set(w(B.id.name), new kn(B, O)));
    for (const B of R) {
      const xe = N(B, O);
      if (xe)
        return xe;
    }
  }
  function N(R, O) {
    switch (b(R), R.type) {
      case "VariableDeclaration":
        for (const B of R.declarations)
          p(B.id, B.init ? d(B.init, O) : void 0, O, R.kind === "const");
        return;
      case "FunctionDeclaration":
        return;
      case "ExpressionStatement":
        d(R.expression, O);
        return;
      case "ReturnStatement":
        return new _u(R.argument ? d(R.argument, O) : void 0);
      case "BlockStatement":
        return $(R.body, new Pr(O));
      case "EmptyStatement":
        return;
      case "IfStatement":
        return d(R.test, O) ? N(R.consequent, O) : R.alternate ? N(R.alternate, O) : void 0;
      case "ForStatement": {
        const B = new Pr(O);
        R.init && (R.init.type === "VariableDeclaration" ? N(R.init, B) : d(R.init, B));
        let xe = 0;
        for (; !R.test || d(R.test, B); ) {
          ++xe > 64 && c(h("JSCAD loop limit exceeded"), R, "resource-limit");
          const F = N(R.body, B);
          if (F)
            return F;
          R.update && d(R.update, B);
        }
        return;
      }
      case "ImportDeclaration":
        if (R.source.value !== "@jscad/modeling")
          return f(`import ${R.source.value}`, R);
        for (const B of R.specifiers)
          p(B.local, B.type === "ImportSpecifier" ? de(new rn(""), B.imported.name) : new rn(""), O);
        return;
      case "ExportNamedDeclaration":
        if (R.source)
          return f("re-export", R);
        if (R.declaration) {
          N(R.declaration, O);
          const B = V.exports;
          if (!D(B))
            return f("module exports", R);
          if (R.declaration.type === "VariableDeclaration")
            for (const xe of R.declaration.declarations) {
              if (xe.id.type !== "Identifier")
                return f("export destructuring", xe);
              B[xe.id.name] = se(O, xe.id.name);
            }
          else
            B[R.declaration.id.name] = se(O, R.declaration.id.name);
        } else
          for (const B of R.specifiers) {
            if (!D(V.exports))
              return f("module exports", R);
            V.exports[B.exported.name] = se(O, B.local.name);
          }
        return;
      case "ExportDefaultDeclaration": {
        if (!D(V.exports))
          return f("module exports", R);
        V.exports.main = R.declaration.type === "FunctionDeclaration" ? new kn(R.declaration, O) : d(R.declaration, O);
        return;
      }
      default:
        return f(R.type, R);
    }
  }
  function z(R, O) {
    ++r > 32 && c(h("JSCAD call depth exceeded"), void 0, "resource-limit");
    try {
      if (R instanceof kn) {
        const F = new Pr(R.scope);
        return R.node.id && F.values.set(R.node.id.name, R), R.node.params.forEach((ge, me) => p(ge, O[me], F)), R.node.body.type === "BlockStatement" ? $(R.node.body.body, F)?.value : d(R.node.body, F);
      }
      if (!(R instanceof rn))
        return f("call target");
      let B = R.path;
      if (B === "require")
        return O.length !== 1 || O[0] !== "@jscad/modeling" ? f("require outside @jscad/modeling") : new rn("");
      if (/^transforms\.(mirror|scale)[XYZ]$/.test(B)) {
        const F = "XYZ".indexOf(B.at(-1));
        if (B.startsWith("transforms.mirror")) {
          const ge = _();
          ge.normal = [0, 0, 0].map((me, pe) => pe === F ? 1 : 0), O = [ge, ...O], B = "transforms.mirror";
        } else {
          const ge = T(O[0]);
          if (ge <= 0)
            return f("axis scale requires a positive factor");
          O = [[1, 1, 1].map((me, pe) => pe === F ? ge : 1), ...O.slice(1)], B = "transforms.scale";
        }
      }
      if (B.startsWith("transforms.")) {
        const F = [], ge = (me, pe = 0) => {
          pe > 32 && c(h("JSCAD array nesting limit exceeded"), void 0, "resource-limit"), Array.isArray(me) ? me.forEach((be) => ge(be, pe + 1)) : (F.push(me), I(F));
        };
        O.slice(1).forEach((me) => ge(me)), O = [O[0], ...F];
      }
      if (B.startsWith("Math.")) {
        const ge = { sin: Math.sin, cos: Math.cos, tan: Math.tan, asin: Math.asin, acos: Math.acos, atan: Math.atan, atan2: Math.atan2, sqrt: Math.sqrt, abs: Math.abs, floor: Math.floor, ceil: Math.ceil, round: Math.round, min: Math.min, max: Math.max, pow: Math.pow, hypot: Math.hypot }[B.slice(5)];
        return ge ? T(ge(...O.map(T))) : f(B);
      }
      if (B === "utils.degToRad")
        return T(O[0]) * Math.PI / 180;
      if (B === "utils.radToDeg")
        return T(O[0]) * 180 / Math.PI;
      if (R.receiver) {
        const F = R.receiver;
        switch (B) {
          case "array.push":
            return I([...F, ...O]), F.push(...O), F.length;
          case "array.concat":
            return I(F.concat(...O.map((ge) => Array.isArray(ge) ? ge : [ge])));
          case "array.slice":
            return F.slice(O[0] === void 0 ? 0 : T(O[0]), O[1] === void 0 ? void 0 : T(O[1]));
          case "array.map":
            return I(F.map((ge, me) => z(O[0], [ge, me, F])));
        }
        return f(B);
      }
      if (B.startsWith("maths.vec2.")) {
        const F = B.slice(11);
        if (F === "create")
          return [0, 0];
        const ge = K(O[0]);
        if (ge.length !== 2)
          return f(B);
        let me;
        if (F === "fromAngleRadians") {
          const pe = T(O[1]);
          me = [Math.cos(pe), Math.sin(pe)];
        } else if (F === "normal") {
          const pe = J(O[1], 2);
          me = [-pe[1], pe[0]];
        } else if (F === "scale") {
          const pe = J(O[1], 2), be = T(O[2]);
          me = pe.map((Ee) => Ee * be);
        } else
          return f(B);
        return ge[0] = T(me[0]), ge[1] = T(me[1]), ge;
      }
      if (["primitives.rectangle", "primitives.circle", "primitives.ellipse"].includes(B)) {
        const F = O[0] === void 0 ? _() : O[0];
        if (!D(F) || O.length > 1)
          return f(`${B} arguments`);
        const ge = B === "primitives.rectangle", me = ge ? ["size", "center"] : ["radius", "center", "segments"];
        for (const ve of Object.keys(F))
          if (!me.includes(ve))
            return f(`${B}.${ve}`);
        const pe = J(F.center ?? [0, 0], 2), be = ge ? J(F.size ?? [2, 2], 2) : B === "primitives.circle" ? [T(F.radius ?? 1), T(F.radius ?? 1)] : J(F.radius ?? [1, 1], 2);
        if (be.some((ve) => ve <= 0) && c(h("Expected positive JSCAD profile dimensions")), ge) {
          const [ve, je] = be.map((Re) => Re / 2);
          return new zt([[-ve, -je], [ve, -je], [ve, je], [-ve, je]].map((Re) => Re.map((Ue, Ge) => T(Ue + pe[Ge]))));
        }
        const Ee = T(F.segments ?? 32);
        return (!Number.isInteger(Ee) || Ee < 3 || Ee > 256) && c(h("JSCAD profile segments must be an integer from 3 to 256")), new zt(Array.from({ length: Ee }, (ve, je) => {
          const Re = 2 * Math.PI * je / Ee;
          return [T(pe[0] + be[0] * Math.cos(Re)), T(pe[1] + be[1] * Math.sin(Re))];
        }));
      }
      if (B.startsWith("transforms.") && O.slice(1).some((F) => F instanceof zt)) {
        const F = O.slice(1);
        if (!F.length || !F.every((ve) => ve instanceof zt))
          return f(`${B} mixed profiles/solids`);
        if (B === "transforms.transform") {
          const ve = K(O[0]).map(T);
          if (ve.length !== 16 || [ve[2], ve[6], ve[14]].some((Re) => Re !== 0) || ve[3] !== 0 || ve[7] !== 0 || ve[11] !== 0 || ve[15] !== 1)
            return f("profile affine matrix");
          const je = F.map((Re) => le(`affine2d(${[ve[0], ve[4], ve[12], ve[1], ve[5], ve[13]].join(",")}, ${Re.source})`));
          return je.length === 1 ? je[0] : je;
        }
        if (B === "transforms.mirror") {
          const ve = O[0];
          if (!D(ve) || Object.keys(ve).some((hn) => !["normal", "origin"].includes(hn)))
            return f(B + " options");
          const je = J(ve.normal ?? [0, 0, 1]), Re = J(ve.origin ?? [0, 0, 0]);
          if (Re[2] !== 0 || je[2] !== 0 && (je[0] !== 0 || je[1] !== 0))
            return f("profile mirror outside XY plane");
          if (je[2] !== 0)
            return O.length === 2 ? O[1] : O.slice(1);
          const [Ue, Ge] = je, xt = Ue * Ue + Ge * Ge;
          xt || c(h("Transform axis must be nonzero"));
          const ut = [1 - 2 * Ue * Ue / xt, -2 * Ue * Ge / xt, 0, -2 * Ue * Ge / xt, 1 - 2 * Ge * Ge / xt, 0];
          ut[2] = Re[0] - ut[0] * Re[0] - ut[1] * Re[1], ut[5] = Re[1] - ut[3] * Re[0] - ut[4] * Re[1];
          const nn = F.map((hn) => le(`affine2d(${ut.join(",")}, ${hn.source})`));
          return nn.length === 1 ? nn[0] : nn;
        }
        const ge = B.slice(11);
        let me = [0, 0], pe = [1, 1], be = 0;
        if (ge === "translate") {
          const ve = K(O[0]);
          ve.length === 3 && T(ve[2]) === 0 ? me = J(ve.slice(0, 2), 2) : me = J(ve, 2);
        } else if (ge === "translateX" || ge === "translateY")
          me[ge === "translateX" ? 0 : 1] = T(O[0]);
        else if (ge === "scale") {
          const ve = K(O[0]);
          if (ve.length > 3)
            return f("scale factor vector");
          if (pe = J([...ve, ...Array(3 - ve.length).fill(1)]).slice(0, 2), pe.some((je) => je === 0))
            return new zt([]);
        } else if (ge === "rotateZ")
          be = T(O[0]);
        else if (ge === "rotate") {
          const ve = J(O[0]);
          if (ve[0] !== 0 || ve[1] !== 0)
            return f("profile rotation outside XY plane");
          be = ve[2];
        } else
          return f(B);
        const Ee = F.map((ve) => le(`move2d(${me.join(", ")}, rotate2d(${be * 180 / Math.PI}, scale2d(${pe.join(", ")}, ${ve.source})))`));
        return Ee.length === 1 ? Ee[0] : Ee;
      }
      if (B === "geometries.geom3.create")
        return O.length ? f("geom3.create with polygons") : j("empty()");
      if (B === "primitives.polyhedron") {
        const F = O[0];
        if (!D(F) || Object.keys(F).some((be) => !["points", "faces", "orientation"].includes(be)) || O.length !== 1)
          return f("polyhedron options");
        const ge = K(F.points).map((be) => J(be)), me = K(F.faces).map((be) => K(be).map(T)), pe = F.orientation ?? "outward";
        return ["outward", "inward"].includes(pe) ? j(`polyhedron([${ge.map((be) => "[" + be.join(",") + "]").join(",")}],[${me.map((be) => "[" + (pe === "inward" ? [...be].reverse() : be).join(",") + "]").join(",")}])`) : f("polyhedron orientation");
      }
      if (B === "primitives.polygon") {
        const F = O[0];
        return !D(F) || Object.keys(F).some((ge) => !["points", "closed"].includes(ge)) || F.closed === !1 ? f("primitives.polygon options") : new zt(K(F.points).map((ge) => J(ge, 2)));
      }
      if (["maths.mat4.create", "maths.mat4.fromTranslation", "maths.mat4.fromScaling"].includes(B)) {
        const F = [1, 0, 0, 0, 0, 1, 0, 0, 0, 0, 1, 0, 0, 0, 0, 1];
        if (B === "maths.mat4.create")
          return O.length ? f(B) : F;
        const ge = K(O[0]), me = J(O[1]);
        if (ge.length !== 16 || O.length !== 2)
          return f(B);
        if (B === "maths.mat4.fromTranslation")
          for (let pe = 0; pe < 3; pe++)
            F[12 + pe] = me[pe];
        else
          for (let pe = 0; pe < 3; pe++)
            F[pe * 5] = me[pe];
        return F.forEach((pe, be) => ge[be] = pe), ge;
      }
      if (B === "extrusions.slice.transform") {
        const F = K(O[0]).map(T), ge = O[1];
        return O.length !== 2 || !(ge instanceof Nr) || F.length !== 16 || F[3] !== 0 || F[7] !== 0 || F[11] !== 0 || F[15] !== 1 ? f("slice affine matrix") : new Nr(ge.points.map((me) => [0, 1, 2].map((pe) => T(F[pe] * me[0] + F[4 + pe] * me[1] + F[8 + pe] * me[2] + F[12 + pe]))));
      }
      if (B === "extrusions.slice.fromPoints") {
        if (O.length !== 1)
          return f(B);
        const F = K(O[0]).map((ge) => {
          const me = K(ge);
          return me.length === 2 ? [...J(me, 2), 0] : J(me);
        });
        return F.length < 3 && c(h("Loft needs matching planar XY sections ordered along Z")), new Nr(F);
      }
      if (B === "extrusions.extrudeFromSlices") {
        const F = O[0];
        if (!D(F) || O.length !== 2 || Object.keys(F).some((be) => !["numberOfSlices", "callback", "capStart", "capEnd", "close", "repair"].includes(be)) || !(F.callback instanceof kn))
          return f("extrudeFromSlices options/callback");
        if (F.capStart !== void 0 && F.capStart !== !0 || F.capEnd !== void 0 && F.capEnd !== !0 || F.close !== void 0 && F.close !== !1 || F.repair !== void 0 && typeof F.repair != "boolean")
          return f("uncapped or closed slice loft");
        const ge = T(F.numberOfSlices ?? 2);
        (!Number.isInteger(ge) || ge < 2) && c(h("Loft needs matching planar XY sections ordered along Z")), ge > 128 && c(h("Loft exceeds the section or vertex budget"), void 0, "resource-limit");
        const me = [];
        let pe = 0;
        for (let be = 0; be < ge; be++) {
          const Ee = z(F.callback, [be / (ge - 1), be, O[1]]);
          if (Ee === null) {
            if (be === 0 || be === ge - 1)
              return f("skipped loft end cap");
            continue;
          }
          if (!(Ee instanceof Nr))
            return f("extrudeFromSlices callback must return a slice or null");
          me.push(Ee.points), pe += Ee.points.length, pe > 4096 && c(h("Loft exceeds the section or vertex budget"), void 0, "resource-limit");
        }
        if (me.length >= 2) {
          const be = me[0], Ee = be[0];
          if (be.reduce((je, Re, Ue) => {
            const Ge = be[(Ue + 1) % be.length];
            return je + (Re[0] - Ee[0]) * (Ge[1] - Ee[1]) - (Ge[0] - Ee[0]) * (Re[1] - Ee[1]);
          }, 0) * (me.at(-1)[0][2] - Ee[2]) < 0)
            return f("inside-out slice loft");
        }
        return j(`loft([${me.map((be) => "[" + be.map((Ee) => "[" + Ee.join(",") + "]").join(",") + "]").join(",")}])`);
      }
      if (B === "extrusions.extrudeLinear") {
        const F = O[0], ge = O[1];
        return !D(F) || !(ge instanceof zt) || Object.keys(F).some((me) => !["height", "twistAngle", "twistSteps"].includes(me)) || O.length !== 2 ? f("extrusions.extrudeLinear options/profile") : (T(F.twistAngle ?? 0) !== 0 && (a = !0), j(`extrudeProfile(${T(F.height ?? 1)}, ${ge.source}, ${T(F.twistAngle ?? 0) * 180 / Math.PI}, ${T(F.twistSteps ?? 1)})`));
      }
      if (B === "extrusions.extrudeRotate") {
        const F = O[0], ge = O[1];
        if (!D(F) || !(ge instanceof zt) || Object.keys(F).some((be) => !["angle", "startAngle", "segments", "overflow"].includes(be)) || O.length !== 2 || F.overflow !== void 0 && F.overflow !== "cap")
          return f("extrusions.extrudeRotate options/profile");
        a = !0;
        const me = T(F.angle ?? 2 * Math.PI), pe = T(F.startAngle ?? 0);
        return me <= 0 || me > 2 * Math.PI || pe < 0 || pe + me > 2 * Math.PI + 1e-10 ? f("extrudeRotate angle interval") : j(`rotate([0,0,${pe * 180 / Math.PI}], revolve(${ge.source}, ${me * 180 / Math.PI}, ${T(F.segments ?? 12)}))`);
      }
      if (B === "geometries.geom2.create")
        return O.length ? f("geom2.create with sides") : le("union2d()");
      if (["hulls.hull", "hulls.hullChain", "booleans.union", "booleans.subtract", "booleans.intersect"].includes(B)) {
        const F = [], ge = (me) => {
          Array.isArray(me) ? me.forEach(ge) : F.push(me);
        };
        if (O.forEach(ge), F.some((me) => me instanceof zt)) {
          if (!F.every((be) => be instanceof zt))
            return f("mixed 2D profiles and 3D solids");
          const me = F, pe = B === "hulls.hull" ? "hull2d" : B === "booleans.subtract" ? "subtract2d" : B === "booleans.intersect" ? "intersect2d" : "union2d";
          return B === "hulls.hullChain" ? me.length < 2 ? f("hullChain needs two profiles") : le(`union2d(${me.slice(1).map((be, Ee) => `hull2d(${me[Ee].source},${be.source})`).join(",")})`) : le(`${pe}(${me.map((be) => be.source).join(",")})`);
        }
        if (B === "hulls.hullChain") {
          const me = te(O);
          return me.length < 2 ? f("hullChain needs two solids") : H("union", me.slice(1).map((pe, be) => H("hull", [me[be], pe])));
        }
      }
      if (B === "hulls.hull")
        return H("hull", te(O));
      const xe = { "booleans.union": "union", "booleans.subtract": "subtract", "booleans.intersect": "intersect" };
      if (xe[B])
        return H(xe[B], te(O));
      if (B === "colors.colorize") {
        i = !0;
        const F = J(O[0], Array.isArray(O[0]) ? O[0].length : 3);
        if (F.length < 3 || F.length > 4 || F.some((pe) => pe < 0 || pe > 1) || F.length === 4 && F[3] !== 1)
          return f("colorize alpha/color");
        const ge = "#" + F.slice(0, 3).map((pe) => Math.round(pe * 255).toString(16).padStart(2, "0")).join(""), me = te(O.slice(1)).map((pe) => j(pe.source, ge));
        return me.length === 1 ? me[0] : me;
      }
      if (B === "primitives.torus") {
        const F = O[0] === void 0 ? _() : O[0];
        if (!D(F) || O.length > 1 || Object.keys(F).some((pe) => !["innerRadius", "outerRadius", "innerSegments", "outerSegments", "innerRotation", "outerRotation", "startAngle"].includes(pe)))
          return f("torus options");
        const ge = T(F.outerRotation ?? 2 * Math.PI), me = T(F.startAngle ?? 0);
        return ge <= 0 || ge > 2 * Math.PI || me < 0 || me >= 2 * Math.PI ? f("torus angle interval") : j(`torus(${T(F.outerRadius ?? 4)},${T(F.innerRadius ?? 1)},${T(F.innerSegments ?? 32)},${T(F.outerSegments ?? 32)},${T(F.innerRotation ?? 0) * 180 / Math.PI},${ge * 180 / Math.PI},${me * 180 / Math.PI})`);
      }
      if (B === "primitives.ellipsoid" || B === "primitives.roundedCylinder") {
        const F = O[0] === void 0 ? _() : O[0], ge = B === "primitives.ellipsoid";
        if (!D(F) || O.length > 1 || Object.keys(F).some((pe) => !(ge ? ["radius", "center", "segments"] : ["radius", "height", "roundRadius", "center", "segments"]).includes(pe)))
          return f(B + " options");
        let me = ge ? `ellipsoid(${J(F.radius ?? [1, 1, 1]).join(",")},${T(F.segments ?? 32)})` : `roundedCylinder(${T(F.radius ?? 1)},${T(F.height ?? 2)},${T(F.roundRadius ?? 0.2)},${T(F.segments ?? 32)})`;
        return !ge && F.roundRadius === 0 && (me = `cylinder(${T(F.radius ?? 1)},${T(F.height ?? 2)},32)`), F.center !== void 0 && (me = `move([${J(F.center).join(",")}],${me})`), j(me);
      }
      if (B.startsWith("primitives.")) {
        const F = O[0] === void 0 ? _() : O[0];
        if (!D(F) || O.length > 1)
          return f(`${B} arguments`);
        const ge = B.slice(11), me = ge === "cuboid" ? ["size", "center"] : ge === "cube" ? ["size", "center"] : ge === "cylinder" ? ["radius", "height", "segments", "center"] : ge === "sphere" ? ["radius", "segments", "center"] : ge === "cylinderElliptic" ? ["startRadius", "endRadius", "height", "segments", "center", "startAngle", "endAngle"] : [];
        if (!me.length)
          return f(B);
        for (const Ee of Object.keys(F))
          if (!me.includes(Ee))
            return f(`${B}.${Ee}`);
        const pe = T(F.segments ?? 32);
        let be;
        if (ge === "cube") {
          const Ee = T(F.size ?? 2);
          be = `box(${Ee}, ${Ee}, ${Ee})`;
        } else if (ge === "cuboid")
          be = `box(${J(F.size ?? [2, 2, 2]).join(", ")})`;
        else if (ge === "cylinderElliptic") {
          const Ee = J(F.startRadius ?? [1, 1], 2), ve = J(F.endRadius ?? [1, 1], 2), je = F.startAngle !== void 0 || F.endAngle !== void 0;
          if ([Ee, ve].some((Re) => Re.some((Ue) => Ue === 0) && Re.some((Ue) => Ue > 0)))
            return f("cylinderElliptic line end");
          if (je || Ee[0] !== Ee[1] || ve[0] !== ve[1]) {
            if (!Number.isInteger(pe))
              return f("fractional elliptic tessellation");
            const Re = T(F.startAngle ?? 0), Ue = T(F.endAngle ?? 2 * Math.PI);
            if (Re < 0 || Ue < 0)
              return f(h("Negative elliptical angles are not supported"));
            const Ge = 2 * Math.PI;
            let xt = Ue % Ge - Re % Ge;
            xt <= 0 && (xt += Ge);
            const ut = Math.floor(pe * xt / Ge);
            if (ut < 1)
              return f(h("Elliptical sector needs at least one angular segment"));
            be = `ellipticFrustum(${Ee.join(",")},${ve.join(",")},${T(F.height ?? 2)},${pe}${je ? `,${Re * 180 / Math.PI},${(xt === Ge ? Re : Ue) * 180 / Math.PI},${ut}` : ""})`;
          } else
            be = `frustum(${Ee[0]},${ve[0]},${T(F.height ?? 2)},${pe})`;
        } else ge === "cylinder" ? be = `cylinder(${T(F.radius ?? 1)}, ${T(F.height ?? 2)}, ${pe})` : be = `sphere(${T(F.radius ?? 1)}, ${pe})`;
        return F.center !== void 0 && (be = `move([${J(F.center).join(", ")}], ${be})`), j(be);
      }
      if (B === "transforms.transform") {
        const F = K(O[0]).map(T);
        if (F.length !== 16 || F[3] !== 0 || F[7] !== 0 || F[11] !== 0 || F[15] !== 1)
          return f("affine matrix");
        const ge = [F[0], F[4], F[8], F[12], F[1], F[5], F[9], F[13], F[2], F[6], F[10], F[14]], me = te(O.slice(1)).map((pe) => j(`affine([${ge.join(",")}],${pe.source})`, pe.color));
        return me.length === 1 ? me[0] : me;
      }
      if (B === "transforms.mirror") {
        const F = O[0];
        if (!D(F) || Object.keys(F).some((be) => !["normal", "origin"].includes(be)))
          return f(B + " options");
        const ge = J(F.normal ?? [0, 0, 1]), me = J(F.origin ?? [0, 0, 0]), pe = te(O.slice(1)).map((be) => j(`move([${me.join(",")}],mirror([${ge.join(",")}],move([${me.map((Ee) => -Ee).join(",")}],${be.source})))`, be.color));
        return pe.length === 1 ? pe[0] : pe;
      }
      if (B.startsWith("transforms.")) {
        const F = B.slice(11), ge = F.startsWith("translate") ? "move" : F.startsWith("rotate") ? "rotate" : F === "scale" ? "scale" : void 0;
        if (!ge)
          return f(B);
        let me;
        if (F === "scale") {
          const be = K(O[0]);
          if (be.length > 3)
            return f("scale factor vector");
          me = J([...be, ...Array(3 - be.length).fill(1)]);
        } else if (["translate", "rotate"].includes(F))
          me = J(O[0]);
        else if (/^(translate|rotate)[XYZ]$/.test(F))
          me = [0, 0, 0], me["XYZ".indexOf(F.at(-1))] = T(O[0]);
        else
          return f(B);
        ge === "rotate" && (me = me.map((be) => be * 180 / Math.PI));
        const pe = te(O.slice(1)).map((be) => j(`${ge}([${me.join(", ")}], ${be.source})`, be.color));
        return pe.length === 1 ? pe[0] : pe;
      }
      return f(B);
    } finally {
      r--;
    }
  }
  $(g.body, U);
  const Z = w(n.entryPoint ?? "main"), q = V.exports, ue = q instanceof kn && Z === "main" ? q : D(q) ? q[Z] : void 0;
  ue instanceof kn || c(h`JSCAD file must export the function “${Z}”`);
  const W = _(), ie = {}, re = /* @__PURE__ */ new Map();
  if (D(q) && q.getParameterDefinitions) {
    const R = K(z(q.getParameterDefinitions, []));
    for (const O of R)
      (!D(O) || typeof O.name != "string") && c(h("Invalid JSCAD parameter definition")), O.type !== "group" && (w(O.name), ["number", "boolean", "string"].includes(typeof O.initial) || c(h("JSCAD parameter needs a scalar initial value")), Object.hasOwn(W, O.name) && c(h("Duplicate JSCAD parameter definition")), re.set(O.name, O), W[O.name] = O.initial, ie[O.name] = O.initial);
  }
  for (const [R, O] of Object.entries(t)) {
    Object.hasOwn(W, R) || c(h`Unknown JSCAD parameter “${R}”`);
    let B = O;
    typeof W[R] == "number" && typeof O == "string" && /^[+-]?(?:\d+(?:\.\d*)?|\.\d+)(?:e[+-]?\d+)?$/i.test(O.trim()) && (B = Number(O)), typeof W[R] == "boolean" && typeof O == "string" && ["true", "false"].includes(O.trim()) && (B = O.trim() === "true"), typeof B != typeof W[R] && c(h`Invalid JSCAD parameter “${R}”`), typeof B == "number" && T(B), W[R] = B, ie[R] = B;
  }
  for (const [R, O] of re) {
    const B = W[R];
    typeof B == "number" && (O.type === "int" && !Number.isInteger(B) || typeof O.min == "number" && B < O.min || typeof O.max == "number" && B > O.max) && c(h`JSCAD parameter “${R}” is outside its declared range`), Array.isArray(O.values) && !O.values.includes(B) && c(h`Invalid JSCAD parameter “${R}”`);
  }
  const Q = n.arguments ? [...n.arguments] : [W];
  if (n.arguments) {
    Q.length > 64 && c(h("JSCAD argument limit exceeded"));
    for (const R of Q)
      typeof R == "number" ? T(R) : (typeof R != "string" && typeof R != "boolean" || typeof R == "string" && R.length > 1024) && c(h("Invalid JSCAD entry argument"));
  }
  const G = te([z(ue, Q)]);
  G.length || c(h("JSCAD construction returned no solids"));
  const he = [h("JSCAD conversion is an evaluated snapshot; keep the original source for parametric edits.")];
  a && he.push(h("Curved and twisted extrusion meshes use native tessellation; coarse slice counts can differ from JSCAD.")), G.length > 1 && he.push(h("Multiple JSCAD outputs are combined into one rigid body in the code editor.")), i && he.push(h("Only whole-output JSCAD colours are retained in conversion metadata; face colours are not converted."));
  const Te = he.map((R, O) => ({ id: O === 0 ? "jscad.parameters.snapshot" : R === h("Curved and twisted extrusion meshes use native tessellation; coarse slice counts can differ from JSCAD.") ? "jscad.extrusion.tessellation" : R === h("Multiple JSCAD outputs are combined into one rigid body in the code editor.") ? "jscad.outputs.combined" : "jscad.appearance.face-colours", message: R })), qe = (R) => {
    const O = { version: 1, language: "brickwright-cad-script", parameters: {}, source: `// Converted JSCAD snapshot. Units: millimetres; rotations converted to degrees.
${Te.map((B) => "// Import notice: " + JSON.stringify(B)).join(`
`)}
return ${R.source.replace(/,\s*(?=(?:box|cylinder|sphere|move|rotate|scale|union|subtract|intersect)\()/g, `,
  `)};
` };
    try {
      Gt(O);
    } catch (B) {
      c(h`Converted JSCAD construction: ${B instanceof Kn ? B.detail : B instanceof Error ? B.message : String(B)}`, ue.node);
    }
    return O;
  };
  return { program: qe(H("union", G)), outputs: G.map((R) => ({ program: qe(R), ...R.color ? { color: R.color } : {} })), warnings: he, notices: Te, parameters: ie, evaluatedSnapshot: !0 };
}
const yr = 60, Bu = /* @__PURE__ */ new Set([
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
function zu(e) {
  let t = 0;
  const n = () => {
    for (; /\s/.test(e[t] ?? ""); )
      t++;
  };
  function o() {
    n();
    const i = t, a = /^[A-Za-z][A-Za-z0-9_]*/.exec(e.slice(t, t + 64))?.[0];
    if (a && e[t + a.length] === "(") {
      const c = r(a);
      if (n(), t >= e.length || e[t] === "," || e[t] === ")")
        return c;
      t = i;
    }
    for (let c = 0; t < e.length; t++) {
      const f = e[t];
      if (f === '"') {
        for (t++; t < e.length && e[t] !== '"'; t++)
          e[t] === "\\" && t++;
        continue;
      }
      if (f === "(" || f === "[")
        c++;
      else if (f === ")" || f === "]") {
        if (!c)
          break;
        c--;
      } else if (f === "," && !c)
        break;
    }
    return e.slice(i, t).trim();
  }
  function r(i) {
    t += i.length + 1;
    const a = [];
    if (n(), e[t] === ")")
      t++;
    else
      for (; ; ) {
        a.push(o()), n();
        const c = e[t++];
        if (c === ")")
          break;
        if (c !== ",")
          throw new SyntaxError("Unexpected end of a CAD Script call");
      }
    return Jn(i, a);
  }
  const s = o();
  if (typeof s == "string")
    throw new SyntaxError("Expected a CAD Script call");
  return s;
}
const Jn = (e, t) => ({ name: e, args: t, text: `${e}(${t.map((n) => typeof n == "string" ? n : n.text).join(", ")})` });
function Wr(e) {
  const t = e.args.map((n) => typeof n == "string" ? n : Wr(n));
  if (e.name === "union" && t.length > yr)
    return Wr(Jn("union", Ei(t).map((n) => n.length === 1 ? n[0] : Jn("union", n))));
  if (e.name === "subtract" && t.length > yr) {
    const [n, ...o] = t;
    return Jn("subtract", [n, ...Ei(o).map((r) => r.length === 1 ? r[0] : Wr(Jn("union", r)))]);
  }
  return Jn(e.name, t);
}
const Ei = (e) => Array.from({ length: Math.ceil(e.length / yr) }, (t, n) => e.slice(n * yr, (n + 1) * yr));
function Uu(e) {
  const t = Wr(zu(e)), n = /* @__PURE__ */ new Map(), o = (f) => {
    const b = (n.get(f.text) ?? 0) + 1;
    if (n.set(f.text, b), b === 1)
      for (const g of f.args)
        typeof g != "string" && o(g);
  };
  o(t);
  const r = /* @__PURE__ */ new Map(), s = [], i = Jr.statements - 1, a = (f) => {
    const b = r.get(f.text);
    if (b)
      return b;
    const g = `${f.name}(${f.args.map((S) => typeof S == "string" ? S : a(S)).join(", ")})`;
    if (f === t || n.get(f.text) < 2 || !Bu.has(f.name) || g.length < 24 || s.length >= i)
      return g;
    const M = `part${r.size + 1}`;
    return r.set(f.text, M), s.push(`let ${M} = ${g};`), M;
  }, c = a(t);
  return [...s, `return ${c};`].join(`
`);
}
const to = 24, Ot = (e, t) => [e[0] - t[0], e[1] - t[1]], On = (e) => Math.hypot(e[0], e[1]), dn = (e) => {
  const t = On(e);
  return [e[0] / t, e[1] / t];
};
function Wa(e, t, n, o) {
  const r = On(Ot(e, n)), s = Math.atan2(e[1] - n[1], e[0] - n[0]), i = Math.max(2, Math.ceil(to * Math.abs(o) / Math.PI)), a = Ot(t, n), c = Math.sign(o);
  return { points: Array.from({ length: i }, (f, b) => b === i - 1 ? t : [n[0] + r * Math.cos(s + o * (b + 1) / i), n[1] + r * Math.sin(s + o * (b + 1) / i)]), tangent: dn([-a[1] * c, a[0] * c]) };
}
function ws(e, t, n) {
  const o = Ot(t, e), r = On(o), s = dn(o);
  if (Math.abs(n) < 1e-12)
    return { points: [t], tangent: s };
  const i = Math.abs(n), a = (r * r / 4 + i * i) / (2 * i), c = [-s[1], s[0]], f = Math.sign(n), b = [(e[0] + t[0]) / 2, (e[1] + t[1]) / 2], g = [b[0] + c[0] * f * (i - a), b[1] + c[1] * f * (i - a)];
  return Wa(e, t, g, -f * 4 * Math.atan(2 * i / r));
}
const Vu = (e, t, n) => ws(e, t, -n * On(Ot(t, e)) / 2);
function Ju(e, t, n) {
  const o = On(Ot(t, e)) / 2, r = Math.abs(n);
  if (!(o < 1e-9 || r < o - 1e-9))
    return ws(e, t, Math.sign(n) * (r - Math.sqrt(Math.max(0, r * r - o * o))));
}
function qu(e, t, n) {
  const o = dn(n), r = Ot(t, e), s = [-o[1], o[0]], i = s[0] * r[0] + s[1] * r[1], a = o[0] * r[0] + o[1] * r[1];
  if (Math.abs(i) < 1e-9 * Math.max(1, On(r)) && a > 0)
    return { points: [t], tangent: o };
  const c = (r[0] * r[0] + r[1] * r[1]) / (2 * i), f = [e[0] + s[0] * c, e[1] + s[1] * c];
  return Wa(e, t, f, 2 * Math.atan2(i, a));
}
function Yu(e) {
  const n = Array.from({ length: 32 }, (r, s) => {
    let i = e;
    const a = (s + 1) / 32;
    for (; i.length > 1; )
      i = i.slice(1).map((c, f) => [i[f][0] + (c[0] - i[f][0]) * a, i[f][1] + (c[1] - i[f][1]) * a]);
    return i[0];
  });
  n[31] = e.at(-1);
  let o = e.length - 2;
  for (; o > 0 && On(Ot(e.at(-1), e[o])) < 1e-12; )
    o--;
  return { points: n, tangent: dn(Ot(e.at(-1), e[o])) };
}
function Ku(e, t, n, o, r, s) {
  const i = r * Math.PI / 180, a = Math.cos(i), c = Math.sin(i);
  return Array.from({ length: s }, (f, b) => {
    const g = 2 * Math.PI * b / s, M = n * Math.cos(g), S = o * Math.sin(g);
    return [e + M * a - S * c, t + M * c + S * a];
  });
}
function Wu(e, t, n, o, r, s, i) {
  const a = r * Math.PI / 180, c = Math.cos(a), f = Math.sin(a), b = (e[0] - t[0]) / 2, g = (e[1] - t[1]) / 2, M = c * b + f * g, S = -f * b + c * g, w = Math.max(1, Math.sqrt(M * M / (n * n) + S * S / (o * o)));
  n *= w, o *= w;
  const _ = Math.sqrt(Math.max(0, (n * n * o * o - n * n * S * S - o * o * M * M) / (n * n * S * S + o * o * M * M))) * (s === !i ? -1 : 1), D = _ * n * S / o, T = -_ * o * M / n, K = [c * D - f * T + (e[0] + t[0]) / 2, f * D + c * T + (e[1] + t[1]) / 2], J = Math.atan2((S - T) / o, (M - D) / n), I = Math.atan2((-S - T) / o, (-M - D) / n);
  let j = I - J;
  i && j > 0 && (j -= 2 * Math.PI), !i && j < 0 && (j += 2 * Math.PI);
  const te = (oe) => [K[0] + n * Math.cos(oe) * c - o * Math.sin(oe) * f, K[1] + n * Math.cos(oe) * f + o * Math.sin(oe) * c], le = Math.max(2, Math.ceil(to * Math.abs(j) / Math.PI)), H = Math.sign(j), U = -n * Math.sin(I) * H, V = o * Math.cos(I) * H;
  return { points: Array.from({ length: le }, (oe, se) => se === le - 1 ? t : te(J + j * (se + 1) / le)), tangent: dn([U * c - V * f, U * f + V * c]) };
}
function Xu(e, t, n, o, r) {
  const s = r * Math.PI / 180, i = Math.cos(s), a = Math.sin(s), c = n / 2, f = [];
  for (const [b, g] of [[o / 2, -Math.PI / 2], [-o / 2, Math.PI / 2]])
    for (let M = 0; M <= to; M++) {
      const S = g + Math.PI * M / to, w = b + c * Math.cos(S), _ = c * Math.sin(S);
      f.push([e + w * i - _ * a, t + w * a + _ * i]);
    }
  return f;
}
const Hu = (e) => e.reduce((t, n, o) => {
  const r = e[(o + 1) % e.length];
  return t + n[0] * r[1] - r[0] * n[1];
}, 0) / 2;
function Zu(e, t) {
  const n = Math.sign(Hu(e)), o = e.length, r = e.map((s, i) => {
    const a = dn(Ot(s, e[(i + o - 1) % o])), c = dn(Ot(e[(i + 1) % o], s)), f = [-a[1] * n, a[0] * n], b = [-c[1] * n, c[0] * n], g = 1 + f[0] * b[0] + f[1] * b[1];
    return g < 1e-6 ? [NaN, NaN] : [s[0] + t * (f[0] + b[0]) / g, s[1] + t * (f[1] + b[1]) / g];
  });
  for (let s = 0; s < o; s++) {
    const i = Ot(e[(s + 1) % o], e[s]), a = Ot(r[(s + 1) % o], r[s]);
    if (!(i[0] * a[0] + i[1] * a[1] > 1e-9))
      return;
  }
  return r;
}
function Gu(e, t) {
  const n = t / 2, o = [], r = [];
  for (let s = 0; s < e.length; s++) {
    const i = s ? dn(Ot(e[s], e[s - 1])) : void 0, a = s + 1 < e.length ? dn(Ot(e[s + 1], e[s])) : void 0, c = i ?? a, f = a ?? i, b = 1 + c[0] * f[0] + c[1] * f[1];
    if (b < 2 / 64)
      return;
    const g = [-(c[1] + f[1]) * n / b, (c[0] + f[0]) * n / b];
    o.push([e[s][0] + g[0], e[s][1] + g[1]]), r.unshift([e[s][0] - g[0], e[s][1] - g[1]]);
  }
  return [...o, ...r];
}
const Xa = (e, t, n = 1) => [e[0] + n * t[0], e[1] + n * t[1], e[2] + n * t[2]], Ci = (e, t) => [e[1] * t[2] - e[2] * t[1], e[2] * t[0] - e[0] * t[2], e[0] * t[1] - e[1] * t[0]], Qu = (e) => Math.hypot(e[0], e[1], e[2]), ef = (e) => {
  const t = Qu(e);
  return t > 1e-12 ? e.map((n) => n / t) : [0, 0, 0];
}, Kt = (e) => {
  const t = Math.abs(e) < 1e-12 ? 0 : Number(e.toFixed(6));
  return String(Object.is(t, -0) ? 0 : t);
};
function tf(e, t, n) {
  const o = [], r = (a, c, f) => [[e, t][a][0], [e, t][c][1], [e, t][f][2]], s = (a, c, f) => o.push({ owners: [], slot: a, patch: { kind: "segment", a: c, b: f } });
  for (const [a, c] of [[0, 0], [1, 0], [1, 1], [0, 1]])
    s("corner", r(a, c, 0), r(a, c, 1));
  for (const [a, c] of [[1, "top-perimeter"], [0, "bottom-perimeter"]])
    s(c, r(0, 0, a), r(1, 0, a)), s(c, r(1, 0, a), r(1, 1, a)), s(c, r(1, 1, a), r(0, 1, a)), s(c, r(0, 1, a), r(0, 0, a));
  const i = [["left", 0, -1], ["right", 0, 1], ["front", 1, -1], ["back", 1, 1], ["bottom", 2, -1], ["top", 2, 1]].map(([a, c, f]) => {
    const b = [0, 0, 0];
    return b[c] = f, { owners: [], slot: `side:${a}`, patch: { kind: "plane", origin: [...f > 0 ? t : e], normal: b } };
  });
  return { origin: n, labels: [...o, ...i] };
}
function nf({ diameter: e, counterbore: t, countersink: n, tip: o }, r, s, i) {
  const a = (f, b, g) => `move([0, 0, ${Kt((b + g) / 2)}], cylinder(${Kt(f)}, ${Kt(b - g)}))`, c = [a(e / 2, s, -r - i)];
  if (t && c.push(a(t.diameter / 2, s, -t.depth)), n) {
    const { diameter: b, slope: g } = n, M = (b - e) / 2 / g + 0.01;
    c.push(`move([0, 0, ${Kt(0.01 - M / 2)}], frustum(${Kt(e / 2)}, ${Kt(b / 2 + 0.01 * g)}, ${Kt(M)}))`);
  }
  return o !== void 0 && c.push(`move([0, 0, ${Kt(-r - o / 2)}], frustum(0, ${Kt(e / 2)}, ${Kt(o)}))`), c;
}
function rf(e, t, n, o, r, s) {
  const i = e.diameter / 2, a = (M) => Xa(n, o, M), c = (M, S) => ({ owners: t, slot: M, patch: S }), f = (M, S, w) => c(M, { kind: "circle", center: a(S), axis: o, radius: w }), b = e.countersink?.diameter ?? e.counterbore?.diameter ?? e.diameter, g = [
    // The far part of a through bore has another name in kernelCAD.
    c("wall", { kind: "cylinder", origin: n, axis: o, radius: i, from: 0, to: s ? 0.75 * r : r }),
    f("entry-rim", 0, b / 2)
  ];
  if (s ? g.push(f("exit-rim", r, i)) : e.tip !== void 0 ? g.push(c("floor", { kind: "cone", origin: n, axis: o, radius: i, from: r - 0.05, to: r + e.tip })) : g.push(c("floor", { kind: "disc", origin: a(r), normal: o, radius: i }), f("floor-rim", r, i)), e.counterbore) {
    const { diameter: M, depth: S } = e.counterbore;
    g.push(c("counterbore-wall", { kind: "cylinder", origin: n, axis: o, radius: M / 2, from: 0, to: S }), c("counterbore-floor", { kind: "disc", origin: a(S), normal: o, radius: M / 2 }));
  }
  return e.countersink && g.push(c("countersink-cone", { kind: "cone", origin: n, axis: o, radius: e.countersink.diameter / 2, from: 0, to: r })), g;
}
function of(e, t, n, o, r, s, i, a) {
  const c = Math.max(0, ...t.flat().map((f) => Math.hypot(f[0], f[1])));
  return [{ owners: e, slot: "wall", patch: { kind: "prism", origin: n, x: o, y: r, axis: s, from: 1e-3, to: i - 1e-3, outlines: t } }, ...a ? [] : [{ owners: e, slot: "floor", patch: { kind: "disc", origin: Xa(n, s, i), normal: s, radius: c } }]];
}
function sf(e) {
  const t = [0, 1, 2].find((o) => Math.abs(e[o]) > 0.999);
  if (t !== void 0)
    return t === 2 ? { u: [1, 0, 0], v: [0, 1, 0] } : t === 0 ? { u: [0, 1, 0], v: [0, 0, 1] } : { u: [1, 0, 0], v: [0, 0, 1] };
  const n = ef(Ci(Math.abs(e[2]) < 0.9 ? [0, 0, 1] : [1, 0, 0], e));
  return { u: n, v: Ci(e, n) };
}
class Mt {
  constructor(t, n, o = !1) {
    De(this, "target");
    De(this, "ast");
    De(this, "lenient");
    this.target = t, this.ast = n, this.lenient = o;
  }
}
const Ii = ["face", "edge", "vertex", "connector", "part", "solid"];
function af(e, t) {
  return t.length ? new Mt(e, { op: "entityFilter", query: t.length === 1 ? t[0].ast : { op: "intersection", queries: t.map((n) => n.ast) }, kind: e }) : new Mt(e, { op: "everything", kind: e });
}
function cf(e) {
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
const $n = /\bkcadFeature_(\d+)\b/, Io = (e) => `kcadFeature_${e}`;
function Ha(e, t, n, o = /* @__PURE__ */ new Set()) {
  if (e.includes(t))
    return !0;
  for (const r of e.matchAll(/\bkcadFeature_(\d+)\b/g)) {
    const s = Number(r[1]);
    if (!o.has(s) && (o.add(s), n[s] && Ha(n[s].source, t, n, o)))
      return !0;
  }
  return !1;
}
const bn = (e, t) => Math.hypot(e[0] - t[0], e[1] - t[1]);
function Za(e, t, n, o) {
  let r = t;
  for (; r < n - 1 && e[r + 1] <= o; )
    r++;
  const s = [1], i = [], a = [];
  for (let c = 1; c <= t; c++) {
    i[c] = o - e[r + 1 - c], a[c] = e[r + c] - o;
    let f = 0;
    for (let b = 0; b < c; b++) {
      const g = a[b + 1] + i[c - b], M = g ? s[b] / g : 0;
      s[b] = f + a[b + 1] * M, f = i[c - b] * M;
    }
    s[c] = f;
  }
  return { first: r - t, values: s };
}
function lf(e, t) {
  const n = e.length, o = e.map((r, s) => [...r, ...t[s]]);
  for (let r = 0; r < n; r++) {
    let s = r;
    for (let i = r + 1; i < n; i++)
      Math.abs(o[i][r]) > Math.abs(o[s][r]) && (s = i);
    if (Math.abs(o[s][r]) < 1e-12)
      return;
    [o[r], o[s]] = [o[s], o[r]];
    for (let i = r + 1; i < n; i++) {
      const a = o[i][r] / o[r][r];
      if (a)
        for (let c = r; c < o[i].length; c++)
          o[i][c] -= a * o[r][c];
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
function jo(e, t, n, o, r) {
  const s = e.length + (r ? 2 : 0), i = (b) => {
    const { first: g, values: M } = Za(n, o, s, b), S = Array(s).fill(0);
    return M.forEach((w, _) => {
      S[g + _] = w;
    }), S;
  }, a = t.map(i), c = e.map((b) => [...b]);
  if (r) {
    const b = (S, w) => {
      const _ = Array(s).fill(0);
      return _[S] = -1, _[w] = 1, _;
    }, g = n[o + 1] / o, M = (1 - n[n.length - o - 2]) / o;
    a.splice(1, 0, b(0, 1)), c.splice(1, 0, r[0].map((S) => S * g)), a.splice(a.length - 1, 0, b(s - 2, s - 1)), c.splice(c.length - 1, 0, r[1].map((S) => S * M));
  }
  const f = lf(a, c);
  return f && { degree: o, knots: n, points: f };
}
function uf(e, t, n) {
  const o = e.length, r = e.slice(1).map((f, b) => bn(f, e[b])), s = r.reduce((f, b) => f + b, 0);
  if (o < 2 || r.some((f) => !(f > 1e-9)))
    return;
  const i = [0];
  for (const f of r)
    i.push(i[i.length - 1] + f / s);
  i[o - 1] = 1;
  const a = (f, b) => [...Array(f + 1).fill(0), ...b, ...Array(f + 1).fill(1)];
  if (t || n) {
    const f = Math.min(3, Math.max(1, o - 1)), b = (w, _, D) => {
      const T = w ?? [D[0] - _[0], D[1] - _[1]], K = Math.hypot(T[0], T[1]);
      return K > 1e-12 ? T.map((J) => J / K * bn(_, D)) : void 0;
    }, g = b(t, e[0], e[1]), M = b(n, e[o - 2], e[o - 1]);
    if (!g || !M)
      return;
    const S = Array.from({ length: o - f + 1 }, (w, _) => i.slice(_, _ + f).reduce((D, T) => D + T, 0) / f);
    return jo(e, i, a(f, S), f, [g, M]);
  }
  if (o === 2)
    return { degree: 1, knots: [0, 0, 1, 1], points: e };
  if (o === 3) {
    const f = i[1], b = (S) => {
      const w = [0, 1].map((D) => e[0][D] * (2 * S - f - 1) / f + e[1][D] * (2 * S - 1) / (f * (f - 1)) + e[2][D] * (2 * S - f) / (1 - f)), _ = Math.hypot(w[0], w[1]);
      return _ > 1e-12 ? w.map((D) => D / _ * s) : void 0;
    }, g = b(0), M = b(1);
    return g && M && jo(e, i, a(3, [f]), 3, [g, M]);
  }
  const c = Array.from({ length: o - 4 }, (f, b) => {
    const g = (o - 1) * (b + 1) / (o - 3), M = Math.floor(g);
    return i[M] + (g - M) * ((i[M + 1] ?? 1) - i[M]);
  });
  return jo(e, i, a(3, c), 3);
}
function ff(e, t = 3, n, o) {
  const r = e.length;
  if (!Number.isInteger(t) || t < 1 || t > 25 || r < t + 1 || n && (n.length !== r || n.some((i) => !(i > 0))))
    return;
  const s = o ?? [...Array(t + 1).fill(0), ...Array.from({ length: r - t - 1 }, (i, a) => (a + 1) / (r - t)), ...Array(t + 1).fill(1)];
  if (!(s.length !== r + t + 1 || s.some((i, a) => !Number.isFinite(i) || a > 0 && i < s[a - 1]) || !(s[r] > s[t])))
    return { degree: t, knots: s, points: e, ...n ? { weights: n } : {} };
}
const df = (e, t, n, o) => ({ degree: 3, knots: [0, 0, 0, 0, 1, 1, 1, 1], points: [e, t, n, o] });
function Rr({ degree: e, knots: t, points: n, weights: o }, r) {
  const { first: s, values: i } = Za(t, e, n.length, r), a = n[0].map(() => 0);
  let c = 0;
  return i.forEach((f, b) => {
    const g = f * (o?.[s + b] ?? 1);
    c += g, n[s + b].forEach((M, S) => {
      a[S] += g * M;
    });
  }), a.map((f) => f / c);
}
function hf(e, t = 64) {
  const { degree: n, knots: o, points: r } = e, s = o[n], i = o[r.length], a = Rr(e, i), c = Rr(e, s), f = r.reduce((_, D) => Math.max(_, Math.abs((D[0] - c[0]) * (a[1] - c[1]) - (D[1] - c[1]) * (a[0] - c[0])) / (bn(c, a) || 1)), 0), b = r.reduce((_, D) => Math.max(_, bn(D, c)), 0);
  if (n === 1 && r.length === 2 || bn(c, a) > 1e-9 * b && f < 1e-9 * b)
    return [a];
  const g = [...new Set(o.slice(n, r.length + 1))], M = Math.max(3, Math.ceil(t / (g.length - 1))), S = [];
  for (let _ = 1; _ < g.length; _++)
    for (let D = 1; D <= M; D++)
      S.push(D === M ? Rr(e, g[_]) : Rr(e, g[_ - 1] + (g[_] - g[_ - 1]) * D / M));
  const w = [c, ...S];
  return S.map((_, D) => {
    if (D === S.length - 1)
      return _;
    const T = w[D], K = S[D + 1], J = bn(T, _), I = bn(_, K), j = bn(T, K);
    if (!(J > 0 && I > 0 && j > 0))
      return _;
    const te = -(K[1] - T[1]) / j, le = (K[0] - T[0]) / j, H = (_[0] - T[0]) * te + (_[1] - T[1]) * le, U = H * (J * J - J * I + I * I) / (6 * J * I);
    return [_[0] + U * te, _[1] + U * le];
  });
}
const br = 1e-7, ji = 0.1, wt = (e, t) => [e[0] - t[0], e[1] - t[1], e[2] - t[2]], jt = (e, t) => [e[0] + t[0], e[1] + t[1], e[2] + t[2]], kt = (e, t) => [e[0] * t, e[1] * t, e[2] * t], mt = (e, t) => e[0] * t[0] + e[1] * t[1] + e[2] * t[2], Ga = (e, t) => [e[1] * t[2] - e[2] * t[1], e[2] * t[0] - e[0] * t[2], e[0] * t[1] - e[1] * t[0]], no = (e) => Math.sqrt(mt(e, e)), Vt = (e, t) => no(wt(e, t)), xs = (e) => kt(e, 1 / no(e));
function pf(e, t, n, o) {
  const r = wt(e, t), s = Math.cos(o), i = Math.sin(o);
  return jt(t, jt(jt(kt(r, s), kt(Ga(n, r), i)), kt(n, mt(n, r) * (1 - s))));
}
function ro(e) {
  let t = 0, n = [0, 0, 0], o = [0, 0, 0];
  for (let r = 0; r < e.length; r++) {
    const s = e[r], i = e[(r + 1) % e.length], a = Vt(s, i);
    t += a, n = jt(n, kt(jt(s, i), a / 2)), o = jt(o, [(s[1] - i[1]) * (s[2] + i[2]), (s[2] - i[2]) * (s[0] + i[0]), (s[0] - i[0]) * (s[1] + i[1])]);
  }
  return { pos: kt(n, 1 / t), axis: xs(o) };
}
function Oi(e, t, n) {
  let o = jt(e, wt(n.pos, t.pos)), r = t.axis, s = n.axis;
  const i = Math.acos(Math.max(-1, Math.min(1, mt(r, s))));
  if (i <= 1e-4 || i >= Math.PI - 1e-4)
    return o;
  const a = wt(n.pos, t.pos);
  mt(a, r) < -1e-7 && (r = kt(r, -1)), mt(a, s) < 1e-7 && (s = kt(s, -1));
  const c = Ga(r, s), f = jt(kt(s, mt(a, r)), kt(r, -mt(a, s))), b = mt(f, r), g = mt(f, s), M = b * g > 0 && Math.abs(b) > 1e-4 && Math.abs(g) > 1e-4 ? -1 : 1, S = Math.acos(Math.max(-1, Math.min(1, mt(r, s) / (no(r) * no(s)))));
  return o = pf(o, n.pos, xs(c), S * M), o;
}
function mf(e, t, n, o) {
  const r = wt(t, e), s = wt(o, n), i = wt(e, n), a = mt(r, r), c = mt(r, s), f = mt(s, s), b = mt(r, i), g = mt(s, i), M = a * f - c * c;
  if (!(M <= 1e-24 * a * f))
    return { s: (c * g - f * b) / M, t: (a * g - c * b) / M };
}
function Di(e, t, n) {
  const o = wt(n, t);
  return mt(wt(e, t), o) / mt(o, o);
}
function gf(e, t, n) {
  const o = [1 / 0, 1 / 0, 1 / 0], r = [-1 / 0, -1 / 0, -1 / 0];
  for (const { p: g } of e)
    for (let M = 0; M < 3; M++)
      o[M] = Math.min(o[M], g[M]), r[M] = Math.max(r[M], g[M]);
  const s = Math.hypot(r[0] - o[0], r[1] - o[1], r[2] - o[2]), i = jt(t, kt(xs(wt(n, t)), s)), a = [], c = (g) => g > 0 && g < 1;
  for (const g of e)
    for (const M of [t, i])
      a.push({ vertex: g, p: g.p, d: Vt(M, g.p) });
  for (let g = 0; g < e.length; g++) {
    const M = e[g].p, S = e[(g + 1) % e.length].p;
    for (const w of [t, i]) {
      const _ = Di(w, M, S);
      if (c(_)) {
        const D = jt(M, kt(wt(S, M), _));
        a.push({ edge: g, t: _, p: D, d: Vt(w, D) });
      }
    }
  }
  for (const g of e) {
    const M = Di(g.p, t, i);
    c(M) && a.push({ vertex: g, p: g.p, d: Vt(g.p, jt(t, kt(wt(i, t), M))) });
  }
  for (let g = 0; g < e.length; g++) {
    const M = e[g].p, S = e[(g + 1) % e.length].p, w = mf(t, i, M, S);
    if (!w || !c(w.s) || !c(w.t))
      continue;
    const _ = jt(M, kt(wt(S, M), w.t));
    a.push({ edge: g, t: w.t, p: _, d: Vt(_, jt(t, kt(wt(i, t), w.s))) });
  }
  if (!a.length)
    return;
  const f = Math.min(...a.map((g) => g.d));
  let b;
  for (const g of a)
    g.d <= f + br && (!b || Vt(n, g.p) < Vt(n, b.p)) && (b = g);
  return b;
}
function Ti(e, t, n, o, r) {
  const s = gf(e, t, n);
  if (!s)
    return;
  if (s.vertex)
    return s.vertex;
  const i = s.edge, a = e[i], c = e[(i + 1) % e.length], f = s.t;
  let b;
  if (f < ji ? b = a : 1 - f < ji && (b = c), b && !o(b))
    return b;
  const g = Vt(a.p, c.p);
  if (f * g < br || (1 - f) * g < br)
    return b;
  const M = { id: r(), p: s.p };
  return e.splice(i + 1, 0, M), M;
}
function Ni(e, t = "authored") {
  const n = e.length;
  if (n < 2)
    return e.map((D) => [...D]);
  if (e.every((D) => D.length === e[0].length))
    return t === "closest" ? Qa(e) : e.map((D) => [...D]);
  let o = 0;
  const r = () => o++, s = e.map((D) => D.map((T) => ({ id: r(), p: T }))), i = e.map(ro), a = e.reduce((D, T) => D + T.length, 0), c = /* @__PURE__ */ new Map(), f = /* @__PURE__ */ new Set();
  for (let D = n - 1; D > 0; D--) {
    const T = [...s[D]];
    if (T.length > a)
      return;
    for (const K of T) {
      const J = Oi(K.p, i[D], i[D - 1]);
      if (Vt(J, i[D - 1].pos) <= br)
        continue;
      const I = Ti(s[D - 1], i[D - 1].pos, J, (j) => f.has(j.id), r);
      if (!I)
        return;
      c.set(K.id, I.id), f.add(I.id);
    }
  }
  const b = /* @__PURE__ */ new Map();
  for (const [D, T] of c)
    b.has(T) || b.set(T, D);
  const g = /* @__PURE__ */ new Map(), M = /* @__PURE__ */ new Map();
  for (const D of s[0]) {
    const T = [D.id];
    M.set(D.id, D.id);
    let K = D.id;
    for (; T.length < n && b.has(K) && (K = b.get(K), K !== D.id); )
      T.push(K), M.set(K, D.id);
    g.set(D.id, T);
  }
  const S = s[0].length;
  for (let D = 0; D < n - 1; D++) {
    const T = [...s[D]];
    if (T.length > a || T.length > S)
      return;
    for (const K of T) {
      const J = M.get(K.id);
      if (J === void 0)
        return;
      const I = g.get(J), j = new Set(s[D + 1].map((H) => H.id));
      if (I.some((H) => j.has(H)))
        continue;
      const te = Oi(K.p, i[D], i[D + 1]);
      if (Vt(te, i[D + 1].pos) <= br)
        continue;
      const le = Ti(s[D + 1], i[D + 1].pos, te, (H) => M.has(H.id), r);
      if (!le)
        return;
      I.push(le.id), M.set(le.id, J);
    }
  }
  const w = s[0], _ = [w.map((D) => D.p)];
  for (let D = 1; D < n; D++) {
    const T = s[D];
    if (T.length !== w.length)
      return;
    const K = g.get(w[0].id)?.[D], J = g.get(w[1].id)?.[D], I = T.findIndex((H) => H.id === K), j = T.findIndex((H) => H.id === J);
    if (I < 0 || j < 0)
      return;
    const te = T.length, le = (I + 1) % te === j ? 1 : (j + 1) % te === I ? -1 : 0;
    if (!le)
      return;
    _.push(Array.from({ length: te }, (H, U) => T[((I + le * U) % te + te) % te].p));
  }
  return _;
}
function Qa(e) {
  const t = ro(e[0]), n = [[...e[0]]];
  let o = t.pos;
  for (let r = 1; r < e.length; r++) {
    const s = e[r], i = s.length, a = n[r - 1];
    let c = ro(s).pos;
    const f = wt(c, o);
    c = wt(c, kt(t.axis, mt(f, t.axis)));
    const b = wt(o, c);
    let g = 1 / 0, M = 0, S = !0;
    const w = (_) => {
      let D = 0;
      for (let T = 0; T < i; T++)
        D += Vt(a[T], jt(s[_(T)], b));
      return D;
    };
    for (let _ = 0; _ < i; _++) {
      const D = w((K) => (_ + K) % i);
      D < g && (g = D, M = _, S = !0);
      const T = w((K) => ((_ - K) % i + i) % i);
      T < g && (g = T, M = _, S = !1);
    }
    n.push(Array.from({ length: i }, (_, D) => s[S ? (M + D) % i : ((M - D) % i + i) % i])), o = c;
  }
  return n;
}
const Pi = (e) => ro(e).pos, Ms = [1, 0, 0, 0, 1, 0, 0, 0, 1], ec = () => ({ R: Ms, t: [0, 0, 0] }), mr = (e) => ({ R: Ms, t: [e[0], e[1], e[2]] }), xn = (e) => {
  const t = Math.hypot(e[0], e[1], e[2]);
  return t > 1e-12 ? [e[0] / t, e[1] / t, e[2] / t] : [0, 0, 1];
}, yf = (e, t) => [
  e[0] * t[0] + e[1] * t[3] + e[2] * t[6],
  e[0] * t[1] + e[1] * t[4] + e[2] * t[7],
  e[0] * t[2] + e[1] * t[5] + e[2] * t[8],
  e[3] * t[0] + e[4] * t[3] + e[5] * t[6],
  e[3] * t[1] + e[4] * t[4] + e[5] * t[7],
  e[3] * t[2] + e[4] * t[5] + e[5] * t[8],
  e[6] * t[0] + e[7] * t[3] + e[8] * t[6],
  e[6] * t[1] + e[7] * t[4] + e[8] * t[7],
  e[6] * t[2] + e[7] * t[5] + e[8] * t[8]
], ks = (e, t) => [
  e[0] * t[0] + e[1] * t[1] + e[2] * t[2],
  e[3] * t[0] + e[4] * t[1] + e[5] * t[2],
  e[6] * t[0] + e[7] * t[1] + e[8] * t[2]
], Yn = (e, t) => {
  const n = ks(e.R, t.t);
  return { R: yf(e.R, t.R), t: [e.t[0] + n[0], e.t[1] + n[1], e.t[2] + n[2]] };
}, Lr = (e, t) => {
  const n = ks(e.R, t);
  return [e.t[0] + n[0], e.t[1] + n[1], e.t[2] + n[2]];
}, Ri = (e, t) => xn(ks(e.R, t));
function Xr(e, t) {
  if (Math.abs(t) < 1e-12)
    return ec();
  const [n, o, r] = xn(e), s = t * Math.PI / 180, i = Math.cos(s), a = Math.sin(s), c = 1 - i;
  return { R: [
    i + n * n * c,
    n * o * c - r * a,
    n * r * c + o * a,
    o * n * c + r * a,
    i + o * o * c,
    o * r * c - n * a,
    r * n * c - o * a,
    r * o * c + n * a,
    i + r * r * c
  ], t: [0, 0, 0] };
}
function Li(e, t, n) {
  return Yn(Yn(Xr([1, 0, 0], e), Xr([0, 1, 0], t)), Xr([0, 0, 1], n));
}
function bf(e) {
  let t = 0;
  for (let b = 0; b < 9; b++)
    t = Math.max(t, Math.abs(e[b] - Ms[b]));
  if (t < 1e-11)
    return;
  const n = Math.max(-1, Math.min(1, (e[0] + e[4] + e[8] - 1) / 2)), o = Math.acos(n), r = o * 180 / Math.PI, s = Math.sin(o);
  if (Math.abs(s) > 1e-8)
    return { axis: xn([(e[7] - e[5]) / (2 * s), (e[2] - e[6]) / (2 * s), (e[3] - e[1]) / (2 * s)]), deg: r };
  const i = Math.max(0, (e[0] + 1) / 2), a = Math.max(0, (e[4] + 1) / 2), c = Math.max(0, (e[8] + 1) / 2);
  if (i >= a && i >= c) {
    const b = Math.sqrt(i);
    return { axis: xn([b, (e[1] + e[3]) / (4 * b), (e[2] + e[6]) / (4 * b)]), deg: 180 };
  }
  if (a >= c) {
    const b = Math.sqrt(a);
    return { axis: xn([(e[1] + e[3]) / (4 * b), b, (e[5] + e[7]) / (4 * b)]), deg: 180 };
  }
  const f = Math.sqrt(c);
  return { axis: xn([(e[2] + e[6]) / (4 * f), (e[5] + e[7]) / (4 * f), f]), deg: 180 };
}
function wf(e, t, n, o) {
  const r = o ? -1 : 1;
  switch (e) {
    case "fastened":
    case "planar":
      return ec();
    case "revolute":
    case "cylindrical":
    case "pin_slot":
      return Xr(n, r * (typeof t == "number" ? t : 0));
    case "prismatic": {
      const s = xn(n), i = r * (typeof t == "number" ? t : 0);
      return mr([s[0] * i, s[1] * i, s[2] * i]);
    }
    case "ball": {
      const s = Array.isArray(t) ? t : [0, 0, 0];
      return o ? Li(-s[0], -s[1], -s[2]) : Li(s[0], s[1], s[2]);
    }
  }
}
function xf(e, t, n, o) {
  const r = new Map(e.map((g) => [g.name, g])), s = /* @__PURE__ */ new Map(), i = /* @__PURE__ */ new Map();
  for (const g of e)
    i.set(g.name, []);
  for (const g of t)
    i.get(g.partA)?.push({ mate: g, neighbor: g.partB, partIsA: !0 }), i.get(g.partB)?.push({ mate: g, neighbor: g.partA, partIsA: !1 });
  const a = /* @__PURE__ */ new Set();
  for (const g of e) {
    if (s.has(g.name))
      continue;
    s.set(g.name, mr(g.at));
    const M = [g.name];
    for (let S = 0; S < M.length; S++) {
      const w = M[S], _ = s.get(w), D = r.get(w);
      for (const T of i.get(w) ?? []) {
        if (a.has(T.mate))
          continue;
        a.add(T.mate);
        const K = T.partIsA ? T.mate.connA : T.mate.connB, J = T.partIsA ? T.mate.connB : T.mate.connA, I = r.get(T.neighbor), j = D.connectors.get(K), te = I.connectors.get(J);
        if (s.has(T.neighbor)) {
          const U = Lr(_, j.origin), V = Lr(s.get(T.neighbor), te.origin), oe = Math.hypot(U[0] - V[0], U[1] - V[1], U[2] - V[2]);
          (T.mate.kind !== "fastened" || oe > 1e-4) && o(T.mate.name);
          continue;
        }
        const le = wf(T.mate.kind, T.mate.pose, j.axis, !T.partIsA), H = Yn(Yn(Yn(_, mr(j.origin)), le), mr([-te.origin[0], -te.origin[1], -te.origin[2]]));
        s.set(T.neighbor, H), M.push(T.neighbor);
      }
    }
  }
  for (const g of e) {
    if (!g.connectParent || i.get(g.name)?.length)
      continue;
    const M = r.get(g.connectParent), S = M ? s.get(M.name) : void 0;
    if (M && S) {
      const w = [g.at[0] - M.at[0], g.at[1] - M.at[1], g.at[2] - M.at[2]];
      s.set(g.name, Yn(S, mr(w)));
    }
  }
  const c = [], f = /* @__PURE__ */ new Set(), b = (g, M, S) => `${g < M ? `${g}|${M}` : `${M}|${g}`}|${S}`;
  for (const g of t) {
    const M = r.get(g.partA), S = M?.connectors.get(g.connA), w = s.get(g.partA);
    if (!M || !S || !w)
      continue;
    const _ = g.kind === "revolute" || g.kind === "cylindrical" || g.kind === "pin_slot" ? "hinge" : g.kind === "prismatic" ? "slider" : g.kind === "ball" ? "pivot" : "fixed", D = _ === "hinge" && g.limitsDeg ? [g.limitsDeg[0] * Math.PI / 180, g.limitsDeg[1] * Math.PI / 180] : _ === "slider" && g.limitsMm ? [g.limitsMm[0], g.limitsMm[1]] : void 0;
    c.push({ name: g.name, kind: _, partA: g.partA, partB: g.partB, anchor: Lr(w, S.origin), axis: Ri(w, S.axis), ...D ? { limits: D } : {} }), f.add(b(g.partA, g.partB, g.name));
  }
  for (const g of n) {
    const M = b(g.partA, g.partB, g.name);
    if (f.has(M))
      continue;
    const S = s.get(g.partA), w = r.get(g.partA), _ = S && w ? Lr(S, [g.anchor[0] - w.at[0], g.anchor[1] - w.at[1], g.anchor[2] - w.at[2]]) : g.anchor, D = S ? Ri(S, g.axis) : xn(g.axis);
    c.push({ name: g.name, kind: "fixed", partA: g.partA, partB: g.partB, anchor: _, axis: D }), f.add(M);
  }
  return { transforms: s, joints: c };
}
class Oo {
  constructor(t) {
    De(this, "regex");
    this.regex = t;
  }
}
class Do {
  constructor() {
    De(this, "map", /* @__PURE__ */ new Map());
  }
}
class on {
  constructor(t, n, o, r) {
    De(this, "source");
    De(this, "color");
    De(this, "op");
    De(this, "frame");
    this.source = t, this.color = n, this.op = o, this.frame = r;
  }
}
class ot {
  constructor(t, n, o, r = [], s) {
    De(this, "contours");
    De(this, "circle");
    De(this, "expression");
    De(this, "labels");
    De(this, "ring");
    this.contours = t, this.circle = n, this.expression = o, this.labels = r, this.ring = s;
  }
}
class _i {
  constructor(t, n) {
    De(this, "shape");
    De(this, "edges");
    this.shape = t, this.edges = n;
  }
}
class To {
  constructor() {
    De(this, "contours", []);
    /** Per contour, the points at which a drawn line or curve starts. */
    De(this, "starts", []);
    /** Direction at the pen, for tangentArc. */
    De(this, "tangent");
    /** Named segments. */
    De(this, "labels", []);
  }
}
class Fn {
  constructor(t, n, o, r, s) {
    De(this, "assembly");
    De(this, "partName");
    De(this, "connector");
    De(this, "worldOrigin");
    De(this, "axis");
    this.assembly = t, this.partName = n, this.connector = o, this.worldOrigin = r, this.axis = s;
  }
}
class _r {
  constructor(t, n) {
    De(this, "assembly");
    De(this, "entry");
    this.assembly = t, this.entry = n;
  }
}
class cr {
  constructor(t) {
    De(this, "name");
    De(this, "parts", []);
    De(this, "mates", []);
    De(this, "connections", []);
    this.name = t;
  }
}
class lr {
  constructor(t, n) {
    De(this, "node");
    De(this, "scope");
    this.node = t, this.scope = n;
  }
}
class st {
  constructor(t, n) {
    De(this, "path");
    De(this, "receiver");
    this.path = t, this.receiver = n;
  }
}
class vn {
  constructor(t, n) {
    De(this, "lower");
    De(this, "upper");
    this.lower = t, this.upper = n;
  }
}
class No {
  constructor(t) {
    De(this, "value");
    this.value = t;
  }
}
class gn {
  constructor(t) {
    De(this, "parent");
    De(this, "values", /* @__PURE__ */ new Map());
    De(this, "constants", /* @__PURE__ */ new Set());
    this.parent = t;
  }
  find(t) {
    return this.values.has(t) ? this : this.parent?.find(t);
  }
}
const et = Object.freeze({ sourceBytes: 65536, expandedBytes: 2 * 1024 * 1024, steps: 4e5, loopIterations: 1024, arrayItems: 4096, callDepth: 64, astNodes: 4e4, arcSegments: 16, defaultSegments: 48 }), Me = (e) => {
  const t = Math.abs(e) < 1e-12 ? 0 : Number(e.toFixed(6));
  return String(Object.is(t, -0) ? 0 : t);
}, tt = (e) => `[${e.map(Me).join(", ")}]`, ur = (e) => String(Object.is(e, -0) ? 0 : e);
function Fr(e) {
  const t = `return ${e};`;
  try {
    return Gt({ version: pr, language: "brickwright-cad-script", parameters: {}, source: t }), t;
  } catch (n) {
    if (!(n instanceof Kn) || n.code !== "resource-limit")
      throw n;
    return Uu(e);
  }
}
function Mf(e, t = {}, n = {}) {
  if (typeof e != "string")
    throw new Kn(h("Expected source text"), 0, "");
  let o = 0, r = 0, s = 0, i;
  const a = /* @__PURE__ */ new Set(), c = [], f = [], b = [], g = [], M = { hole: 0, holes: 0, cutout: 0 }, S = (u, l, A = "invalid-source") => {
    throw new Kn(u, l?.start ?? s, e, A);
  }, w = (u, l) => S(h`Unsupported kernelCAD feature “${u}”`, l, "unsupported-feature"), _ = (u) => {
    s = u.start, ++o > et.steps && S(h("kernelCAD evaluation budget exceeded"), u, "resource-limit");
  };
  new TextEncoder().encode(e).length > et.sourceBytes && S(h("kernelCAD source exceeds 64 KiB"));
  const D = e.replace(/^export default /m, "return         ");
  let T;
  try {
    T = $a(D, { ecmaVersion: 2022, sourceType: "script", allowReturnOutsideFunction: !0, allowAwaitOutsideFunction: !0 });
  } catch (u) {
    return u instanceof RangeError && S(h("kernelCAD syntax nesting limit exceeded"), void 0, "resource-limit"), S(h("Invalid JavaScript syntax; strip TypeScript annotations first"), { start: u.pos ?? 0 });
  }
  {
    const u = [T];
    let l = 0;
    for (; u.length; ) {
      const A = u.pop();
      ++l > et.astNodes && S(h("kernelCAD syntax tree limit exceeded"), A, "resource-limit");
      for (const k of Object.values(A))
        for (const X of Array.isArray(k) ? k : [k])
          X && typeof X == "object" && typeof X.type == "string" && u.push(X);
    }
  }
  const K = (u) => (["__proto__", "prototype", "constructor"].includes(u) && w(u), u), J = () => /* @__PURE__ */ Object.create(null), I = (u) => typeof u == "object" && u !== null && Object.getPrototypeOf(u) === null, j = (u) => (u instanceof vn && w("shape.boundingBox side of a cut, intersected or partially revolved solid whose extreme is not certain"), typeof u == "string" && u.trim() !== "" && Number.isFinite(Number(u)) ? Number(u) : ((typeof u != "number" || !Number.isFinite(u) || Math.abs(u) > 1e9) && S(h("Expected a finite kernelCAD number")), u)), te = (u) => typeof u == "number" && (u === 1 / 0 || u === -1 / 0) ? u : j(u), le = (u) => typeof u == "number" && Number.isFinite(u) && Math.abs(u) <= Number.MAX_SAFE_INTEGER ? u : j(u), H = (u) => Array.isArray(u) ? u.map(H) : u !== null && typeof u == "object" ? Object.assign(J(), Object.fromEntries(Object.entries(u).filter(([l, A]) => K(l) && A !== void 0).map(([l, A]) => [l, H(A)]))) : u, U = (u) => ((!Array.isArray(u) || u.length > et.arrayItems) && S(h("Expected a bounded kernelCAD array")), u), V = (u, l = 3) => {
    const A = U(u);
    return A.length !== l && S(h`Expected a kernelCAD vector with ${l} components`), A.map(j);
  }, oe = (u) => (u.length > et.arrayItems && S(h("kernelCAD array limit exceeded"), void 0, "resource-limit"), u), se = (u, l, A, k) => (u.length > et.expandedBytes && S(h("kernelCAD expanded source limit exceeded"), void 0, "resource-limit"), new on(u, l, A, k)), de = (u) => (u instanceof on || S(h("Expected kernelCAD solid geometry")), u), ce = (u, l, A) => {
    if (u === void 0)
      return J();
    if (!I(u))
      return w(`${A} options`);
    for (const k of Object.keys(u))
      l.includes(k) || w(`${A} option ${k}`);
    return u;
  }, p = (u) => {
    if (u === void 0)
      return et.defaultSegments;
    const l = Math.round(j(u));
    return (l < 3 || l > 512) && S(h("kernelCAD segment count must be from 3 to 512")), l;
  };
  let m;
  const y = /* @__PURE__ */ Object.create(null), d = new gn();
  for (const u of ["Math", "Object", "Number", "String", "Array", "meta", "param", "params", "presets", "assembly", "sheetMetal", "box", "cylinder", "sphere", "torus", "path", "helix", "extrudePolygon", "extrudeRect", "extrudeCircle", "extrudeRoundedRect", "filletPolygon", "prismSide", "prismSideY", "prismFront", "prismPlan", "union", "rib", "sketch", "spurGear", "Promise", "dfmSpec", "setCameraTarget", "setCameraDistance", "setRenderEnvironment", "animationView", "selectEdges", "JSON", "spring"])
    d.values.set(u, new st(u));
  d.values.set("undefined", void 0), d.values.set("q", new st("q")), d.values.set("kc", new st("kc")), d.values.set("Infinity", 1 / 0);
  function $(u, l) {
    K(l);
    const A = u.find(l);
    return A || S(h`Unknown kernelCAD name “${l}”`), A.values.get(l);
  }
  function N(u, l, A) {
    if (K(l), u instanceof st) {
      if (u.path === "Math" && l in { PI: 1, E: 1, SQRT2: 1, SQRT1_2: 1 })
        return Math[l];
      if (u.path === "kc" && l === "q")
        return new st("q");
      if (u.receiver === void 0)
        return new st(`${u.path}.${l}`);
    }
    if ((typeof u == "number" || typeof u == "string" || typeof u == "boolean") && l === "value")
      return u;
    if (typeof u == "string") {
      if (l === "length")
        return u.length;
      if (/^\d+$/.test(l))
        return u[Number(l)];
      if (["startsWith", "endsWith", "includes", "toUpperCase", "toLowerCase", "slice", "padStart", "split", "replace", "replaceAll", "trim"].includes(l))
        return new st(`string.${l}`, u);
    }
    if (typeof u == "number" && ["toFixed", "add", "subtract", "multiply", "divide", "negate", "min", "max", "abs", "clamp"].includes(l))
      return new st(`number.${l}`, u);
    if (u instanceof Oo && l === "test")
      return new st("pattern.test", u);
    if (u instanceof Do) {
      if (l === "size")
        return u.map.size;
      if (["get", "set", "has", "keys", "values", "entries", "forEach"].includes(l))
        return new st(`map.${l}`, u);
    }
    if (Array.isArray(u)) {
      if (l === "length")
        return u.length;
      if (["push", "concat", "map", "forEach", "slice", "filter", "reduce", "some", "every", "find", "findIndex", "includes", "indexOf", "splice", "join", "flatMap", "flat", "reverse", "fill", "at", "entries", "unshift", "sort"].includes(l))
        return new st(`array.${l}`, u);
      if (/^\d+$/.test(l))
        return u[Number(l)];
    }
    if (u instanceof Mt)
      return l === "_kind" ? "kc.query" : l === "target" ? u.target : l === "lenient" ? u.lenient || void 0 : l === "ast" ? H(u.ast) : ["and", "or", "minus", "asLenient", "nth", "toString", "toJSON"].includes(l) ? new st(`Query.${l}`, u) : w(`query ${l}`, A);
    if (u instanceof on && l === "id") {
      let X = g.indexOf(u.source);
      return X < 0 && (X = g.push(u.source) - 1), `shape-${X + 1}`;
    }
    if (u instanceof _r)
      return l === "name" ? u.entry.name : new st(`PartRef.${l}`, u);
    if (u instanceof Fn)
      return l === "partName" ? u.partName : l === "connector" ? u.connector : l === "origin" ? [...u.worldOrigin] : l === "axis" ? [...u.axis] : w(`connector property ${l}`, A);
    const k = u instanceof on ? "Shape" : u instanceof ot ? "Sketch" : u instanceof To ? "PathBuilder" : u instanceof cr ? "Assembly" : void 0;
    return k ? new st(`${k}.${l}`, u) : I(u) ? u[l] : u == null ? S(h`Cannot read “${l}” of nothing`, A) : w(`property ${l}`, A);
  }
  function z(u, l) {
    const A = u.computed ? W(u.property, l) : u.property.name;
    return typeof A != "string" && typeof A != "number" && w("computed property", u), K(String(A));
  }
  function Z(u, l, A, k = !1) {
    if (u.type === "Identifier") {
      K(u.name), A.values.set(u.name, l), k && A.constants.add(u.name);
      return;
    }
    if (u.type === "AssignmentPattern") {
      Z(u.left, l === void 0 ? W(u.right, A) : l, A, k);
      return;
    }
    if (u.type === "ObjectPattern") {
      for (const X of u.properties)
        (X.type !== "Property" || X.computed) && w("destructuring", X), Z(X.value, N(l, String(X.key.name ?? X.key.value)), A, k);
      return;
    }
    if (u.type === "ArrayPattern") {
      const X = U(l);
      u.elements.forEach((fe, x) => {
        fe && (fe.type === "RestElement" ? Z(fe.argument, X.slice(x), A, k) : Z(fe, X[x], A, k));
      });
      return;
    }
    w(u.type, u);
  }
  function q(u, l, A) {
    if (u.type === "Identifier") {
      const k = A.find(K(u.name));
      k || S(h`Unknown kernelCAD name “${u.name}”`, u), k.constants.has(u.name) && w("const reassignment", u), k.values.set(u.name, l);
      return;
    }
    if (u.type === "MemberExpression") {
      const k = W(u.object, A), X = z(u, A);
      if (I(k)) {
        k[X] = l;
        return;
      }
      if (Array.isArray(k) && /^\d+$/.test(X) && Number(X) < et.arrayItems) {
        k[Number(X)] = l;
        return;
      }
    }
    w("assignment target", u);
  }
  function ue(u, l, A) {
    if (u === "===")
      return l === A;
    if (u === "!==")
      return l !== A;
    if (u === "==")
      return l == A;
    if (u === "!=")
      return l != A;
    if (u === "+" && (typeof l == "string" || typeof A == "string"))
      return String(l) + String(A);
    const k = ["<", "<=", ">", ">="].includes(u), X = k ? te(l) : le(l), fe = k ? te(A) : le(A);
    switch (u) {
      case "+":
        return X + fe;
      case "-":
        return X - fe;
      case "*":
        return X * fe;
      case "/":
        return X / fe;
      case "%":
        return X % fe;
      case "**":
        return X ** fe;
      case "<":
        return X < fe;
      case "<=":
        return X <= fe;
      case ">":
        return X > fe;
      case ">=":
        return X >= fe;
    }
    return w(u);
  }
  function W(u, l) {
    switch (_(u), u.type) {
      case "Literal":
        if (u.value === null || ["boolean", "string", "number"].includes(typeof u.value))
          return u.value;
        if (u.regex) {
          const { pattern: A, flags: k } = u.regex;
          return (A.length > 1024 || !/^[gimsu]*$/.test(k)) && w("regular expression", u), new Oo(new RegExp(A, k.replace("g", "")));
        }
        return w("literal", u);
      case "TemplateLiteral":
        return u.quasis.map((A, k) => A.value.cooked + (k < u.expressions.length ? String(W(u.expressions[k], l)) : "")).join("");
      case "Identifier":
        return $(l, u.name);
      case "ArrayExpression": {
        const A = [];
        for (const k of u.elements)
          k || w("array holes", u), k.type === "SpreadElement" ? A.push(...U(W(k.argument, l))) : A.push(W(k, l)), oe(A);
        return A;
      }
      case "ObjectExpression": {
        const A = J();
        for (const k of u.properties) {
          if (k.type === "SpreadElement") {
            const fe = W(k.argument, l);
            if (!I(fe))
              return w("object spread", k);
            for (const [x, C] of Object.entries(fe))
              A[K(x)] = C;
            continue;
          }
          (k.type !== "Property" || k.kind !== "init" || k.method) && w("object property", k);
          const X = k.computed ? String(W(k.key, l)) : String(k.key.name ?? k.key.value);
          A[K(X)] = W(k.value, l);
        }
        return A;
      }
      case "MemberExpression": {
        const A = W(u.object, l);
        return u.optional && A == null ? void 0 : N(A, z(u, l), u);
      }
      case "ChainExpression":
        return W(u.expression, l);
      case "ArrowFunctionExpression":
      case "FunctionExpression":
        return u.generator && w("generator", u), new lr(u, l);
      case "CallExpression": {
        const A = W(u.callee, l);
        if (u.optional && A == null)
          return;
        const k = [];
        for (const X of u.arguments)
          X.type === "SpreadElement" ? k.push(...U(W(X.argument, l))) : k.push(W(X, l)), oe(k);
        return s = u.start, lt(A, k);
      }
      case "NewExpression": {
        if (u.callee.type === "Identifier" && u.callee.name === "Array") {
          const k = u.arguments.map((X) => W(X, l));
          return lt(new st("Array"), k);
        }
        if (u.callee.type !== "Identifier" || u.callee.name !== "Map")
          return w("new", u);
        const A = new Do();
        if (u.arguments[0])
          for (const k of U(W(u.arguments[0], l))) {
            const [X, fe] = U(k);
            typeof X != "string" && typeof X != "number" && w("Map key", u), A.map.set(X, fe);
          }
        return A;
      }
      case "BinaryExpression":
        if (u.operator === "in") {
          const A = W(u.left, l), k = W(u.right, l);
          return (typeof A == "string" || typeof A == "number") && I(k) ? Object.hasOwn(k, K(String(A))) : typeof A == "number" && Array.isArray(k) ? Number.isInteger(A) && A >= 0 && A < k.length : w("in", u);
        }
        return u.operator === "instanceof" ? w(u.operator, u) : ue(u.operator, W(u.left, l), W(u.right, l));
      case "LogicalExpression": {
        const A = W(u.left, l);
        return u.operator === "&&" ? A && W(u.right, l) : u.operator === "||" ? A || W(u.right, l) : A ?? W(u.right, l);
      }
      case "ConditionalExpression":
        return W(W(u.test, l) ? u.consequent : u.alternate, l);
      case "UnaryExpression": {
        const A = W(u.argument, l);
        return u.operator === "!" ? !A : u.operator === "void" ? void 0 : u.operator === "-" ? -j(A) : u.operator === "+" ? j(A) : u.operator === "typeof" ? A instanceof lr || A instanceof st ? "function" : A === null ? "object" : typeof A : w(u.operator, u);
      }
      case "AssignmentExpression": {
        if (["&&=", "||=", "??="].includes(u.operator))
          return w(u.operator, u);
        const A = u.operator === "=" ? W(u.right, l) : ue(u.operator.slice(0, -1), W(u.left, l), W(u.right, l));
        return q(u.left, A, l), A;
      }
      case "UpdateExpression": {
        const A = j(W(u.argument, l)), k = A + (u.operator === "++" ? 1 : -1);
        return q(u.argument, k, l), u.prefix ? k : A;
      }
      case "AwaitExpression":
        return W(u.argument, l);
      // every value is already evaluated; await is the identity
      case "SequenceExpression": {
        let A;
        for (const k of u.expressions)
          A = W(k, l);
        return A;
      }
      default:
        return w(u.type, u);
    }
  }
  function ie(u, l) {
    for (const A of u)
      A.type === "FunctionDeclaration" && (A.generator && w("generator", A), l.values.set(K(A.id.name), new lr(A, l)));
    for (const A of u) {
      const k = Q(A, l);
      if (k)
        return k;
    }
  }
  function re(u, l) {
    const A = Q(u, l);
    if (A !== "continue")
      return A;
  }
  function Q(u, l) {
    switch (_(u), u.type) {
      case "VariableDeclaration":
        for (const A of u.declarations)
          Z(A.id, A.init ? W(A.init, l) : void 0, l, u.kind === "const");
        return;
      case "FunctionDeclaration":
        return;
      case "ExpressionStatement":
        i = W(u.expression, l);
        return;
      case "ReturnStatement":
        return new No(u.argument ? W(u.argument, l) : void 0);
      case "BlockStatement":
        return ie(u.body, new gn(l));
      case "EmptyStatement":
        return;
      case "BreakStatement":
        return u.label && w("labelled break", u), "break";
      case "ContinueStatement":
        return u.label && w("labelled continue", u), "continue";
      case "IfStatement":
        return W(u.test, l) ? Q(u.consequent, l) : u.alternate ? Q(u.alternate, l) : void 0;
      case "ForStatement": {
        const A = new gn(l);
        u.init && (u.init.type === "VariableDeclaration" ? Q(u.init, A) : W(u.init, A));
        const k = u.init?.type === "VariableDeclaration" && u.init.kind === "let", X = (C) => {
          if (!k)
            return C;
          const E = new gn(l);
          for (const [v, L] of C.values)
            E.values.set(v, L);
          return E;
        };
        let fe = X(A), x = 0;
        for (; !u.test || W(u.test, fe); ) {
          ++x > et.loopIterations && S(h("kernelCAD loop limit exceeded"), u, "resource-limit");
          const C = re(u.body, fe);
          if (C === "break")
            break;
          if (C)
            return C;
          fe = X(fe), u.update && W(u.update, fe);
        }
        return;
      }
      case "ForOfStatement": {
        const A = W(u.right, l), k = typeof A == "string" ? [...A] : U(A);
        k.length > et.loopIterations && S(h("kernelCAD loop limit exceeded"), u, "resource-limit");
        for (const X of k) {
          const fe = new gn(l);
          u.left.type !== "VariableDeclaration" && w("for-of target", u), Z(u.left.declarations[0].id, X, fe, u.left.kind === "const");
          const x = re(u.body, fe);
          if (x === "break")
            break;
          if (x)
            return x;
        }
        return;
      }
      case "WhileStatement": {
        let A = 0;
        for (; W(u.test, l); ) {
          ++A > et.loopIterations && S(h("kernelCAD loop limit exceeded"), u, "resource-limit");
          const k = re(u.body, new gn(l));
          if (k === "break")
            break;
          if (k)
            return k;
        }
        return;
      }
      case "ThrowStatement":
        return S(h("kernelCAD source threw an error"), u);
      case "SwitchStatement": {
        const A = W(u.discriminant, l), k = new gn(l);
        let X = !1;
        for (const fe of u.cases) {
          if (X || (X = fe.test === null ? !1 : W(fe.test, k) === A), !X)
            continue;
          const x = ie(fe.consequent, k);
          if (x === "break")
            return;
          if (x)
            return x;
        }
        if (!X) {
          const fe = u.cases.findIndex((x) => x.test === null);
          if (fe >= 0)
            for (const x of u.cases.slice(fe)) {
              const C = ie(x.consequent, k);
              if (C === "break")
                return;
              if (C)
                return C;
            }
        }
        return;
      }
      default:
        return w(u.type, u);
    }
  }
  const G = (u) => j(u);
  function he(u, l, A, k) {
    Math.hypot(...l) < 1e-12 && S(h("Transform axis must be nonzero"));
    let X = `axisRotate(${tt(l)}, ${Me(A)}, ${u.source})`;
    if (k !== void 0) {
      const fe = V(k);
      X = `move(${tt(fe)}, axisRotate(${tt(l)}, ${Me(A)}, move(${tt(fe.map((x) => -x))}, ${u.source})))`;
    }
    return se(X, u.color);
  }
  function Te(u, l, A) {
    const [k, X] = u, [fe, x] = A, [C, E] = l, v = 2 * (k * (x - E) + fe * (E - X) + C * (X - x));
    if (Math.abs(v) < 1e-12)
      return [l];
    const L = ((k * k + X * X) * (x - E) + (fe * fe + x * x) * (E - X) + (C * C + E * E) * (X - x)) / v, P = ((k * k + X * X) * (C - fe) + (fe * fe + x * x) * (k - C) + (C * C + E * E) * (fe - k)) / v, Y = Math.hypot(k - L, X - P), ne = (Pe, Ne) => Math.atan2(Ne - P, Pe - L), ee = ne(k, X), ae = (Pe) => {
      for (; Pe < 0; )
        Pe += 2 * Math.PI;
      for (; Pe >= 2 * Math.PI; )
        Pe -= 2 * Math.PI;
      return Pe;
    }, ye = ae(ne(fe, x) - ee), we = ae(ne(C, E) - ee), Ce = ye <= we ? we : we - 2 * Math.PI, Ie = Math.max(2, Math.ceil(et.arcSegments * Math.abs(Ce) / Math.PI));
    return Array.from({ length: Ie }, (Pe, Ne) => Ne === Ie - 1 ? l : [L + Y * Math.cos(ee + Ce * (Ne + 1) / Ie), P + Y * Math.sin(ee + Ce * (Ne + 1) / Ie)]);
  }
  const qe = (u) => `polygonGenerated2d(pointConcat(${Array.from({ length: Math.ceil(u.length / 256) }, (l, A) => `pointConcat(${u.slice(A * 256, A * 256 + 256).map((k) => `point(${Me(k[0])}, ${Me(k[1])})`).join(", ")})`).join(", ")}))`;
  function R(u) {
    if (u.length > 1024)
      return [u];
    let l = 0;
    for (const C of u)
      l = Math.max(l, Math.abs(C[0]), Math.abs(C[1]));
    const A = 1e-9 * Math.max(1, l), k = u.slice();
    for (let C = 0, E = !0; E && C < 64; C++) {
      E = !1;
      for (let v = 0; v < k.length && !E; v++)
        for (let L = 0; L < k.length && !E; L++) {
          const P = k[L], Y = k[(L + 1) % k.length];
          if (v === L || v === (L + 1) % k.length)
            continue;
          const ne = Y[0] - P[0], ee = Y[1] - P[1], ae = ne * ne + ee * ee;
          if (ae < A * A)
            continue;
          const ye = ((k[v][0] - P[0]) * ne + (k[v][1] - P[1]) * ee) / ae;
          ye <= 1e-9 || ye >= 1 - 1e-9 || Math.hypot(P[0] + ye * ne - k[v][0], P[1] + ye * ee - k[v][1]) < A && (k.splice(L + 1, 0, [...k[v]]), E = !0);
        }
    }
    const X = (C) => C.reduce((E, v, L) => {
      const P = C[(L + 1) % C.length];
      return E + v[0] * P[1] - P[0] * v[1];
    }, 0) / 2, fe = (C, E) => {
      const v = C.filter((L, P) => Math.hypot(L[0] - C[(P + 1) % C.length][0], L[1] - C[(P + 1) % C.length][1]) >= A);
      if (v.length < 3 || Math.abs(X(v)) < A)
        return [];
      if (E < 64) {
        for (let L = 0; L < v.length; L++)
          for (let P = L + 2; P < v.length; P++)
            if (!(L === 0 && P === v.length - 1) && Math.hypot(v[L][0] - v[P][0], v[L][1] - v[P][1]) < A)
              return [...fe(v.slice(L, P), E + 1), ...fe([...v.slice(P), ...v.slice(0, L)], E + 1)];
      }
      return [v];
    }, x = fe(k, 0);
    return x.length ? x : [u];
  }
  const O = (u) => {
    if (u.expression)
      return u.expression;
    if (!u.circle && u.contours.length === 1) {
      const l = R(u.contours[0]);
      if (l.length > 1 || l[0] !== u.contours[0] && l[0].length !== u.contours[0].length)
        return B(new ot(l));
    }
    return B(u);
  }, B = (u) => u.circle ? `move2d(${Me(u.circle.cx)}, ${Me(u.circle.cy)}, circle2d(${Me(u.circle.r)}))` : u.contours.length === 1 && u.contours[0].length > 256 ? qe(u.contours[0]) : u.contours.length === 1 ? `polygon2d(${JSON.stringify(u.contours[0].map((l) => l.map((A) => Number(Me(A)))))})` : `polygon2d(${JSON.stringify(u.contours.flat().map((l) => l.map((A) => Number(Me(A)))))}, ${JSON.stringify(u.contours.reduce((l, A) => {
    const k = l.flat().length;
    return l.push(A.map((X, fe) => k + fe)), l;
  }, []))})`;
  function xe(u, l, A) {
    if (u.length < 3 || l === 0)
      return u;
    const k = [];
    for (let X = 0; X < u.length; X++) {
      const fe = u[(X + u.length - 1) % u.length], x = u[X], C = u[(X + 1) % u.length], E = [fe[0] - x[0], fe[1] - x[1]], v = [C[0] - x[0], C[1] - x[1]], L = Math.hypot(...E), P = Math.hypot(...v);
      if (L < 1e-12 || P < 1e-12) {
        k.push(x);
        continue;
      }
      const Y = [E[0] / L, E[1] / L], ne = [v[0] / P, v[1] / P], ee = Math.max(-1, Math.min(1, Y[0] * ne[0] + Y[1] * ne[1])), ae = Math.acos(ee);
      if (ae < 1e-6 || Math.PI - ae < 1e-6) {
        k.push(x);
        continue;
      }
      let ye = l / Math.tan(ae / 2);
      ye = Math.min(ye, L / 2, P / 2);
      const we = ye * Math.tan(ae / 2), Ce = [x[0] + Y[0] * ye, x[1] + Y[1] * ye], Ie = [x[0] + ne[0] * ye, x[1] + ne[1] * ye], Pe = [Y[0] + ne[0], Y[1] + ne[1]], Ne = Math.hypot(...Pe), Ze = we / Math.sin(ae / 2), Je = [x[0] + Pe[0] / Ne * Ze, x[1] + Pe[1] / Ne * Ze], Ye = Math.atan2(Ce[1] - Je[1], Ce[0] - Je[0]);
      let Ke = Math.atan2(Ie[1] - Je[1], Ie[0] - Je[0]) - Ye;
      for (; Ke > Math.PI; )
        Ke -= 2 * Math.PI;
      for (; Ke < -Math.PI; )
        Ke += 2 * Math.PI;
      for (let ke = 0; ke <= A; ke++)
        k.push([Je[0] + we * Math.cos(Ye + Ke * ke / A), Je[1] + we * Math.sin(Ye + Ke * ke / A)]);
    }
    return k.length > et.arrayItems && S(h("kernelCAD array limit exceeded"), void 0, "resource-limit"), k;
  }
  const F = /* @__PURE__ */ new WeakMap(), ge = /* @__PURE__ */ new WeakMap(), me = (u) => u.reduce((l, A, k) => {
    const X = u[(k + 1) % u.length];
    return l + A[0] * X[1] - X[0] * A[1];
  }, 0);
  function pe(u, l, A = 6) {
    const k = me(u) < 0 ? u.slice().reverse() : u, X = k.length;
    k.some((v) => l.radius + v[0] <= 0) && S(h("kernelCAD helix sweep profile crosses the helix axis"));
    const fe = Math.max(2, Math.ceil(l.turns * 24)), x = Math.max(1, Math.min(Math.floor((512 - 2 * X) / (2 * X)), Math.floor((512 - X) / X) - 1)), C = (v) => {
      const L = 2 * Math.PI * l.turns * v / fe, P = l.start + L, Y = Math.cos(P), ne = Math.sin(P), ee = l.pitch * L / (2 * Math.PI);
      return k.map(([ae, ye]) => [(l.radius + ae) * Y, (l.radius + ae) * ne, ye + ee]);
    }, E = [];
    for (let v = 0; v < fe; v += x) {
      const L = Math.min(fe, v + x), P = [], Y = [];
      for (let ae = v; ae <= L; ae++)
        P.push(...C(ae));
      for (let ae = 0; ae < L - v; ae++)
        for (let ye = 0; ye < X; ye++) {
          const we = (ye + 1) % X, Ce = ae * X + ye, Ie = ae * X + we, Pe = (ae + 1) * X + we, Ne = (ae + 1) * X + ye;
          Y.push([Ce, Ie, Pe], [Ce, Pe, Ne]);
        }
      const ne = (L - v) * X;
      Y.push(Array.from({ length: X }, (ae, ye) => X - 1 - ye), Array.from({ length: X }, (ae, ye) => ne + ye));
      let ee = 0;
      for (const ae of Y)
        for (let ye = 1; ye + 1 < ae.length; ye++) {
          const [we, Ce, Ie] = [P[ae[0]], P[ae[ye]], P[ae[ye + 1]]];
          ee += we[0] * (Ce[1] * Ie[2] - Ce[2] * Ie[1]) - we[1] * (Ce[0] * Ie[2] - Ce[2] * Ie[0]) + we[2] * (Ce[0] * Ie[1] - Ce[1] * Ie[0]);
        }
      if (ee < 0)
        for (const ae of Y)
          ae.reverse();
      E.push(`polyhedron(${JSON.stringify(P.map((ae) => ae.map((ye) => A === 6 ? Number(Me(ye)) : Number(ye.toFixed(A)) + 0)))}, ${JSON.stringify(Y)})`);
    }
    return E.length === 1 ? E[0] : `union(${E.join(", ")})`;
  }
  function be(u, l) {
    const A = 2 * Math.PI, k = (C) => (C % A + A) % A, X = u.map((C, E) => {
      const v = Pi(C), L = me(C) > 0, P = (ae) => k(Math.atan2(ae[1] - v[1], ae[0] - v[0])), Y = L ? C : C.slice().reverse(), ne = new Set(L ? l[E] : l[E].map((ae) => C.length - 1 - ae)), ee = Y.map(P);
      return { points: Y, corners: ne, angles: ee, seen: Y.every((ae, ye) => {
        const we = k(ee[(ye + 1) % Y.length] - ee[ye]);
        return we > 1e-9 && we < Math.PI;
      }) };
    });
    if (X.some((C) => !C.seen))
      return;
    const fe = [];
    for (const C of X)
      for (const E of C.corners)
        fe.some((v) => Math.abs(k(v - C.angles[E] + Math.PI) - Math.PI) < 1e-6) || fe.push(C.angles[E]);
    if (fe.sort((C, E) => C - E), fe.length < 3 || fe.length > 256)
      return;
    const x = X.map(({ points: C, corners: E, angles: v }) => {
      const L = [], P = [], Y = [];
      fe.forEach((ee, ae) => {
        const ye = k(fe[(ae + 1) % fe.length] - ee) || A;
        P.push(L.length);
        const we = v.findIndex((Ce) => Math.abs(k(Ce - ee + Math.PI) - Math.PI) < 1e-6);
        if (we >= 0)
          L.push(C[we]), Y.push(we);
        else {
          const Ce = v.findIndex((ke, Se) => k(ee - ke) < k(v[(Se + 1) % v.length] - ke)), Ie = C[Ce], Pe = C[(Ce + 1) % C.length], Ne = [-Math.sin(ee), Math.cos(ee)], Ze = Pi(C), Je = (Ie[0] - Ze[0]) * Ne[0] + (Ie[1] - Ze[1]) * Ne[1], Ye = (Pe[0] - Ze[0]) * Ne[0] + (Pe[1] - Ze[1]) * Ne[1], Ke = Je / (Je - Ye);
          L.push(Ie.map((ke, Se) => ke + (Pe[Se] - ke) * Ke)), Y.push(Ce + Ke);
        }
        v.map((Ce, Ie) => ({ i: Ie, d: k(Ce - ee) })).filter((Ce) => Ce.d > 1e-6 && Ce.d < ye - 1e-6 && !E.has(Ce.i)).sort((Ce, Ie) => Ce.d - Ie.d).forEach((Ce) => {
          L.push(C[Ce.i]), Y.push(Ce.i);
        });
      });
      const ne = C.length;
      return { ring: L, marks: P, at: Y.map((ee) => ee % ne) };
    });
    return { rings: x.map((C) => C.ring), starts: x.map((C) => C.marks), at: x.map((C) => C.at) };
  }
  function Ee(u, l, A, k) {
    const X = l.map((v, L) => v.map((P) => [u[L][P][0], u[L][P][1], u[L][P][2]])), fe = !A && X[0].length > 2 ? Qa(X) : X, x = X[0].length, C = u.map((v, L) => {
      const P = fe[L].map((ne) => X[L].indexOf(ne)), Y = (P[1] - P[0] + x) % x === 1;
      return P.map((ne, ee) => {
        const ae = l[L][Y ? ne : P[(ee + 1) % x]], ye = l[L][Y ? (ne + 1) % x : ne], we = (ye - ae + v.length) % v.length || v.length, Ce = Array.from({ length: we + 1 }, (Ie, Pe) => {
          const Ne = (ae + Pe) % v.length;
          return { p: v[Ne], f: Pe / we, w: A?.[L][Ne] };
        });
        if (A && we > 1) {
          const Ie = k[L], Pe = Ce[0].w, Ne = (Je) => ((Je - Pe) % Ie + Ie) % Ie || 0, Ze = Ne(Ce[we].w) || Ie;
          for (const Je of Ce.slice(1, -1))
            Je.f = Ne(Je.w) / Ze;
        }
        return Y ? Ce : Ce.reverse().map((Ie) => ({ ...Ie, f: 1 - Ie.f }));
      });
    }), E = (v, L) => {
      let P = 0;
      for (; P < v.length - 2 && v[P + 1].f <= L + 1e-12; )
        P++;
      const Y = (L - v[P].f) / (v[P + 1].f - v[P].f);
      return Y < 1e-9 ? v[P].p : v[P].p.map((ne, ee) => ne + (v[P + 1].p[ee] - ne) * Y);
    };
    return C.map((v) => v.flatMap((L, P) => {
      const Y = Math.max(...C.map((ne) => ne[P].length - 1));
      return Array.from({ length: Y }, (ne, ee) => E(L, ee / Y));
    }));
  }
  function ve(u, l, A) {
    const k = Ni(u, "closest");
    if (!k)
      return w("loft sections that the polar rule cannot match");
    const X = [], fe = [], x = (P) => X.push([...P]) - 1, C = k.map((P) => P.map(x)), E = C[0].length;
    for (let P = 0; P + 1 < k.length; P++)
      for (let Y = 0; Y < E; Y++) {
        const ne = (Y + 1) % E, ee = C[P][Y], ae = C[P][ne], ye = C[P + 1][ne], we = C[P + 1][Y];
        if (Fl(X[ee], X[ae], X[ye], X[we])) {
          const Ce = x([0, 1, 2].map((Ie) => (X[ee][Ie] + X[ae][Ie] + X[ye][Ie] + X[we][Ie]) / 4));
          fe.push([ee, ae, Ce], [ae, ye, Ce], [ye, we, Ce], [we, ee, Ce]);
        } else
          fe.push([ee, ae, ye], [ee, ye, we]);
      }
    const v = (P, Y, ne) => {
      const ee = x(Y ?? [0, 1, 2].map((ae) => P.reduce((ye, we) => ye + X[we][ae], 0) / P.length));
      for (let ae = 0; ae < E; ae++) {
        const ye = [P[ae], P[(ae + 1) % E], ee];
        fe.push(ne ? ye.reverse() : ye);
      }
    };
    if (v(C[0], l, !0), v(C.at(-1), A, !1), X.length > 512 || fe.length > 512)
      return w("loft over the CAD Script polyhedron limits");
    let L = 0;
    for (const [P, Y, ne] of fe) {
      const [ee, ae, ye] = [X[P], X[Y], X[ne]];
      L += ee[0] * (ae[1] * ye[2] - ae[2] * ye[1]) - ee[1] * (ae[0] * ye[2] - ae[2] * ye[0]) + ee[2] * (ae[0] * ye[1] - ae[1] * ye[0]);
    }
    if (L < 0)
      for (const P of fe)
        P.reverse();
    return `polyhedron(${JSON.stringify(X.map((P) => P.map((Y) => Number(Me(Y)))))}, ${JSON.stringify(fe)})`;
  }
  function je(u, l, A) {
    const k = () => w("sweep along a rail other than an exact helix");
    if (A.section !== void 0 || A.spine !== void 0 && A.spine !== "polyline" && A.spine !== "smooth" || A.transitionMode !== void 0 && A.transitionMode !== "right" && A.transitionMode !== "round" || !Array.isArray(l))
      return k();
    const X = (Ae, Oe, He = 1) => Ae.map((Qe, We) => Qe + Oe[We] * He), fe = (Ae, Oe) => Ae.reduce((He, Qe, We) => He + Qe * Oe[We], 0), x = (Ae) => Math.hypot(...Ae), C = (Ae) => Ae.map((Oe) => Oe / x(Ae)), E = (Ae, Oe) => [Ae[1] * Oe[2] - Ae[2] * Oe[1], Ae[2] * Oe[0] - Ae[0] * Oe[2], Ae[0] * Oe[1] - Ae[1] * Oe[0]], v = l.map((Ae) => V(Ae)), L = j(A.bendRadius ?? 0);
    if (v.length < 2 || v.length > 256)
      return k();
    if (A.spine === "smooth" && v.length > 2)
      return w("sweep along a smooth rail");
    if (x(v[0]) > 1e-9)
      return w("sweep along a rail that does not start at the origin");
    const P = v.slice(1).map((Ae, Oe) => X(Ae, v[Oe], -1));
    P.some((Ae) => x(Ae) < 1e-9) && S(h("A kernelCAD rail needs distinct points"));
    const Y = P.map(C), ne = !u.circle && !u.expression && u.contours.length === 1 && F.has(u.contours[0]) ? u.contours[0] : void 0, ee = ne ? Math.hypot(ne[0][0], ne[0][1]) : 0, ye = !!ne && ee > 0 && ne.every((Ae, Oe) => {
      const He = ne[(Oe + 1) % ne.length], Qe = Math.abs(Ae[0] * He[1] - Ae[1] * He[0]) / ee ** 2;
      return Math.abs(Math.hypot(Ae[0], Ae[1]) - ee) < 1e-9 * ee && Qe < Math.sin(Math.PI / 12) && Ae[0] * He[0] + Ae[1] * He[1] > 0;
    }) ? ee : u.circle && Math.hypot(u.circle.cx, u.circle.cy) < 1e-9 ? u.circle.r : void 0, we = Math.abs(Y[0][2]) > 1 - 1e-12, Ce = (Ae) => Math.max(96, Math.min(256, Math.ceil(12 * Math.PI / Ae))), Ie = 0.2, Pe = (Ae, Oe, He) => {
      const Qe = fe(Oe, He), We = E(Oe, He), dt = x(We);
      if (dt < 1e-12)
        return Ae;
      const Ct = We.map((Bt) => Bt / dt);
      return X(X(Ae.map((Bt) => Bt * Qe), E(Ct, Ae), dt), Ct, fe(Ct, Ae) * (1 - Qe));
    };
    let Ne = [0, 0];
    if (ye === void 0 && !u.ring && !we) {
      if (u.expression || u.contours.length !== 1)
        return w("sweep of a profile with holes to the side");
      const Ae = u.contours[0], Oe = F.get(Ae)?.map((He) => Ae[He]) ?? Ae;
      Ne = u.circle ? [u.circle.cx, u.circle.cy] : [0, 1].map((He) => Oe.reduce((Qe, We) => Qe + We[He], 0) / Oe.length);
    }
    const Ze = Y[0].map((Ae) => -Ae), Je = (Ae) => we ? Ae : Pe(Ae, [0, 0, 1], Ze);
    let Ye = Je([1, 0, 0]), Ke = Je([0, 1, 0]), ke = X([Ne[0], Ne[1], 0], Je([-Ne[0], -Ne[1], 0]));
    const Se = fe(ke, Y[0]);
    ke = X(ke, Y[0], -Se);
    const Le = u.contours[0]?.length && !u.expression ? u.contours.flat() : void 0, _e = (Ae) => X(X(ke, Ye, Ae[0]), Ke, Ae[1]), Be = ye ?? u.ring?.outer ?? (Le ? Math.max(...Le.map((Ae) => x(_e(Ae)))) : void 0), nt = (Ae, Oe, He, Qe, We) => `affine([${[0, 1, 2].flatMap((dt) => [Oe[dt], He[dt], Qe[dt], Ae[dt]]).map((dt) => ur(Math.abs(dt) < 1e-15 ? 0 : dt)).join(", ")}], ${We})`, Ft = (Ae) => {
      const Oe = C(E(Ae, Math.abs(Ae[0]) < 0.9 ? [1, 0, 0] : [0, 1, 0]));
      return [Oe, E(Ae, Oe)];
    }, qt = P.map((Ae, Oe) => [Oe ? 0 : Se, x(Ae) + (Oe === P.length - 1 ? Se : 0)]), wo = P.map(() => 0), $r = P.map(() => []), mn = [], vr = [], Mn = 4 * ((Be ?? 0) + Math.abs(Se) + P.reduce((Ae, Oe) => Ae + x(Oe), 0)), Sr = ye === void 0 ? O(u) : `circle2d(${Me(ye)}, ${et.defaultSegments})`;
    vr.push({ x: Ye, y: Ke, at: ke });
    for (let Ae = 1; Ae < P.length; Ae++) {
      const Oe = Y[Ae - 1], He = Y[Ae], Qe = Math.acos(Math.max(-1, Math.min(1, fe(Oe, He)))), We = vr[Ae - 1];
      if (vr.push({ x: Pe(We.x, Oe, He), y: Pe(We.y, Oe, He), at: Pe(We.at, Oe, He) }), Qe < 1e-9)
        continue;
      if (Math.PI - Qe < 0.02)
        return w("sweep rail that turns back on itself");
      if (Be === void 0)
        return w("sweep of a combined profile round a corner");
      const dt = C(X(He, Oe, -fe(Oe, He))), Ct = dt.map((ht) => -ht), Bt = E(Ct, Oe), nr = (ht) => `affine2d(${[fe(We.x, Ct), fe(We.y, Ct), ht + fe(We.at, Ct), fe(We.x, Bt), fe(We.y, Bt), fe(We.at, Bt)].map((Yt) => ur(Math.abs(Yt) < 1e-15 ? 0 : Yt)).join(", ")}, ${Sr})`, Rn = ye !== void 0;
      if (L > 0 && Qe >= 0.08) {
        L <= (Rn ? ye : Le ? Math.max(...Le.map((Yt) => fe(X(X(We.at, We.x, Yt[0]), We.y, Yt[1]), dt))) : Be) && S(h("The kernelCAD bend radius must be larger than the pipe"));
        const ht = L * Math.tan(Qe / 2);
        wo[Ae - 1] += ht, wo[Ae] += ht, qt[Ae - 1][1] -= ht, qt[Ae][0] += ht, mn.push(nt(X(X(v[Ae], Oe, -ht), dt, L), Ct, Oe, Bt, `revolve(${Rn ? `move2d(${Me(L)}, 0, ${Sr})` : nr(L)}, ${Me(Qe * 180 / Math.PI)}, ${Ce(Qe)})`));
      } else if (A.transitionMode === "round" && Qe >= Ie) {
        if (!Le && ye === void 0 && !u.ring)
          return k();
        (Rn || !Le || Le.some((ht) => fe(X(X(We.at, We.x, ht[0]), We.y, ht[1]), Ct) > 1e-9)) && mn.push(nt(v[Ae], Ct, Oe, Bt, `revolve(intersect2d(${Rn ? Sr : nr(0)}, move2d(${Me(Mn / 2)}, 0, rectangle2d(${Me(Mn)}, ${Me(2 * Mn)}, true))), ${Me(Qe * 180 / Math.PI)}, ${Ce(Qe)})`));
      } else {
        const ht = C(X(Oe, He)), Yt = Be * Math.tan(Qe / 2) + Be / 10, Ar = (rr) => {
          const [vc, Sc] = Ft(rr);
          return nt(X(v[Ae], rr, Mn / 2), vc, Sc, rr, `box(${Me(Mn)}, ${Me(Mn)}, ${Me(Mn)})`);
        };
        qt[Ae - 1][1] += Yt, qt[Ae][0] -= Yt, $r[Ae - 1].push(Ar(ht)), $r[Ae].push(Ar(ht.map((rr) => -rr)));
      }
    }
    return P.some((Ae, Oe) => wo[Oe] > x(Ae) + 1e-9) && S(h("A leg of the kernelCAD rail is too short for its bends")), P.forEach((Ae, Oe) => {
      const [He, Qe] = qt[Oe], We = Qe - He;
      if (We < 1e-9)
        return;
      const { x: dt, y: Ct, at: Bt } = vr[Oe], nr = E(dt, Ct), Rn = fe(nr, Y[Oe]) > 0, ht = ye !== void 0 ? (() => {
        const [Yt, Ar] = Ft(Y[Oe]);
        return nt(X(v[Oe], Y[Oe], (He + Qe) / 2), Yt, Ar, Y[Oe], `cylinder(${Me(ye)}, ${Me(We)})`);
      })() : nt(X(X(v[Oe], Bt), Y[Oe], Rn ? He : Qe), dt, Ct, nr, `extrudeProfile(${Me(We)}, ${Sr})`);
      mn.push($r[Oe].length ? `subtract(${ht}, ${$r[Oe].join(", ")})` : ht);
    }), se(mn.length === 1 ? mn[0] : `union(${mn.join(", ")})`, void 0, mn.length === 1 ? void 0 : { kind: "union", items: mn });
  }
  const Re = { xy: [0, 0, 1], xz: [0, 1, 0], yz: [1, 0, 0] };
  function Ue(u, l) {
    if (typeof u == "string" && Re[u])
      return { normal: Re[u], origin: [0, 0, 0] };
    if (I(u) && typeof u.plane == "string" && Re[u.plane] && Object.keys(u).every((A) => A === "plane" || A === "offset")) {
      const A = Re[u.plane], k = j(u.offset ?? 0);
      return { normal: A, origin: A.map((X) => X * k) };
    }
    if (l === "mirror" && I(u) && u.normal !== void 0 && Object.keys(u).every((A) => A === "normal" || A === "origin")) {
      const A = V(u.normal);
      return Math.hypot(...A) < 1e-12 && S(h("Transform axis must be nonzero")), { normal: A, origin: V(u.origin) };
    }
    return w(`${l} plane`);
  }
  const Ge = (u, { normal: l, origin: A }) => A.every((k) => k === 0) ? `mirror(${tt(l)}, ${u.source})` : `move(${tt(A)}, mirror(${tt(l)}, move(${tt(A.map((k) => -k))}, ${u.source})))`, xt = (u, l, A, k) => u.expression ? new ot([], void 0, A(u.expression)) : new ot(u.contours.map((X) => {
    const fe = X.map(l), x = F.get(X);
    return x && F.set(fe, x), fe;
  }), u.circle && k?.(u.circle));
  function ut(u, l, A, k) {
    const X = ce(A, k === "extrude" ? ["twistAngle", "taperDeg", "symmetric", "faceLabels"] : ["twistAngle", "faceLabels"], k), fe = j(X.twistAngle ?? 0), x = j(X.taperDeg ?? 0), C = X.symmetric === !0;
    if (l <= 0 && S(h("Expected a positive kernelCAD extrusion depth")), (fe !== 0 || C) && x !== 0 || fe !== 0 && C)
      return w(`${k} with two of twistAngle, taperDeg and symmetric`);
    let E;
    if (x !== 0) {
      Math.abs(x) >= 90 && S(h("Expected a kernelCAD taper between -90 and 90 degrees"));
      const L = l * Math.tan(x * Math.PI / 180);
      if (u.circle) {
        const P = u.circle.r - L;
        P <= 0 && S(h("The kernelCAD taper closes the profile")), E = `move(${tt([u.circle.cx, u.circle.cy, l / 2])}, frustum(${Me(u.circle.r)}, ${Me(P)}, ${Me(l)}))`;
      } else {
        if (u.expression || u.contours.length !== 1 || u.contours[0].length > 256)
          return w(`${k} taperDeg of a profile with holes`);
        const P = Zu(u.contours[0], L);
        if (!P)
          return S(h("The kernelCAD taper closes the profile"));
        E = `loft([[${u.contours[0].map((Y) => tt([Y[0], Y[1], 0])).join(", ")}], [${P.map((Y) => tt([Y[0], Y[1], l])).join(", ")}]])`;
      }
    } else
      E = fe === 0 ? `extrudeProfile(${Me(l)}, ${O(u)})` : `extrudeProfile(${Me(l)}, ${O(u)}, ${Me(fe)}, ${Math.min(4096, Math.max(1, Math.ceil(Math.abs(fe))))})`;
    const v = se(C ? `move(${tt([0, 0, -l / 2])}, ${E})` : E);
    for (const { name: L, from: P, to: Y } of u.labels) {
      const ne = (ee, ae) => [0, 1].map((ye) => ee(P[ye], Y[ye]) + ae);
      b.push({ origin: v.source, name: L, edges: { within: { min: [...ne(Math.min, -1e-3), -1e-3], max: [...ne(Math.max, 1e-3), l + 1e-3] } } });
    }
    return nn(v.source, X.faceLabels), v;
  }
  function nn(u, l) {
    if (l !== void 0) {
      if (!I(l))
        return w("faceLabels");
      for (const [A, k] of Object.entries(l))
        b.push({ origin: u, name: A, face: Dt(k, "faceLabels") });
    }
  }
  function hn(u, l) {
    if ($n.test(u.source))
      return w(`${l} after a fillet, chamfer, shell or draft`);
    let A;
    try {
      A = Gt({ version: pr, language: "brickwright-cad-script", parameters: {}, source: Fr(u.source) }).shape;
    } catch {
      return w(`${l} of a part over the CAD Script limits`);
    }
    const k = Eo(A);
    return [...k.min, ...k.max].some((X) => X === void 0) ? w(`${l} of a cut or intersected solid whose bounds are not certain`) : { min: k.min, max: k.max };
  }
  const Dn = { top: [2, 1, 0, 1], bottom: [2, -1, 0, 1], front: [1, -1, 0, 2], back: [1, 1, 0, 2], left: [0, -1, 1, 2], right: [0, 1, 1, 2] }, Gn = (u, l, A, k) => k ? !1 : n.features ? !0 : w(typeof A == "string" && A in Dn ? `shape.${l} on a solid other than a box or cylinder` : `${l} face ${typeof A == "string" ? A : "selector"}`);
  function Qn(u, l) {
    if (typeof l != "string" || !u.frame)
      return;
    const A = b.filter((L) => L.name === l && L.face && Ha(u.source, L.origin, c)), k = A.length === 1 ? A[0].face : void 0, X = k && "side" in k ? k.side : l, fe = Dn[X];
    if (!fe)
      return;
    const [x, C, E, v] = fe;
    return { frame: u.frame, n: x, sign: C, ua: E, va: v };
  }
  const Mr = (u, l, A) => u === 2 ? l > 0 ? A : `axisRotate([1, 0, 0], 180, ${A})` : u === 1 ? `axisRotate([1, 0, 0], ${l > 0 ? -90 : 90}, ${A})` : l > 0 ? `axisRotate([1, 1, 1], 120, ${A})` : `axisRotate([0, 0, 1], 90, axisRotate([1, 0, 0], -90, ${A}))`, er = (u, l, A, k) => Array.from({ length: k }, (X, fe) => [u + A * Math.cos(2 * Math.PI * fe / k), l + A * Math.sin(2 * Math.PI * fe / k)]), lo = { X: [1, 0, 0], Y: [0, 1, 0], Z: [0, 0, 1] }, Tn = (u, l) => {
    if (typeof u == "string") {
      const k = /^([+-]?)([xyz])$/i.exec(u);
      return k ? lo[k[2].toUpperCase()].map((X) => k[1] === "-" ? -X : X) : w(`${l} ${u}`);
    }
    const A = V(u);
    return Math.hypot(...A) < 1e-12 && S(h("Transform axis must be nonzero")), A;
  }, Is = (u) => {
    const l = ["atX", "atY", "atZ"].map((A) => u[A] === void 0 ? void 0 : j(u[A]));
    return l.some((A) => A !== void 0) ? { at: l } : {};
  }, tr = (u, l) => u[l] === void 0 ? {} : { [l]: j(u[l]) }, yc = { PLANE: "plane", CYLINDER: "cylinder", CYLINDRE: "cylinder", CONE: "cone", SPHERE: "sphere", TORUS: "torus" };
  function Dt(u, l) {
    if (u instanceof Mt)
      return u.target !== "face" && u.target !== "any" ? w(`${l} face by a query for ${u.target}s`) : { query: u.ast };
    if (typeof u == "string") {
      if (u in Dn)
        return { side: u };
      const x = /^@kc\[([^/\]]+)\/(?:face|edge)\/([^/\]]+)\]$/.exec(u), C = /^([A-Za-z][\w-]*)\.(.+)$/.exec(u);
      return x ? { label: x[2], ...x[1] === "base" ? {} : { owner: x[1] } } : C ? { label: C[2], owner: C[1] } : /^[\w-]+$/.test(u) ? { label: u } : w(`${l} at the named face '${u}'`);
    }
    const A = I(u) ? ce(u, ["atX", "atY", "atZ", "containsPoint", "byNormal", "parallelTo", "parallel", "extreme", "minArea", "maxArea", "ofSurfaceType", "tolerance"], `${l} face`) : w(`${l} face`), k = A.parallelTo ?? A.parallel, X = { XY: [0, 0, 1], XZ: [0, 1, 0], YZ: [1, 0, 0] }, fe = A.ofSurfaceType === void 0 ? void 0 : yc[String(A.ofSurfaceType)] ?? w(`${l} face of type ${String(A.ofSurfaceType)}`);
    return {
      ...Is(A),
      ...A.containsPoint === void 0 ? {} : { contains: V(A.containsPoint) },
      ...A.byNormal === void 0 ? {} : { normal: Tn(A.byNormal, `${l} face normal`) },
      ...k === void 0 ? {} : { parallel: typeof k == "string" && X[k] || Tn(k, `${l} face`) },
      ...A.extreme === void 0 ? {} : { extreme: Tn(A.extreme, `${l} face`) },
      ...tr(A, "minArea"),
      ...tr(A, "maxArea"),
      ...tr(A, "tolerance"),
      ...fe ? { surface: fe } : {}
    };
  }
  const bc = { LINE: "line", CIRCLE: "circle", ELLIPSE: "ellipse" };
  function uo(u, l, A) {
    if (u === void 0)
      return { all: !0 };
    if (u instanceof Mt)
      return u.target === "edge" ? { query: u.ast } : { faces: [Dt(u, l)] };
    if (u instanceof _i)
      return A && u.shape.source === A.source ? u.edges : w(`${l} edges selected on another shape`);
    if (typeof u == "string")
      return { faces: [Dt(u, l)] };
    if (!I(u))
      return w(`${l} edges chosen by a query object or an earlier selection`);
    if ("face" in u)
      return ce(u, ["face"], `${l} edges`), { faces: (Array.isArray(u.face) ? u.face : [u.face]).map((v) => Dt(v, l)) };
    const k = ce(u, ["atX", "atY", "atZ", "near", "within", "parallel", "parallelTo", "perpendicular", "perpendicularTo", "convex", "concave", "ofCurveType", "tolerance", "angleTolerance", "ofFace"], `${l} edges`), X = k.parallel ?? k.parallelTo, fe = k.perpendicular ?? k.perpendicularTo, x = k.ofCurveType === void 0 ? void 0 : bc[String(k.ofCurveType)] ?? w(`${l} edges of type ${String(k.ofCurveType)}`);
    for (const v of ["convex", "concave"])
      if (k[v] !== void 0 && typeof k[v] != "boolean")
        return w(`${l} edges option ${v}`);
    const C = k.convex !== void 0 ? k.convex : k.concave !== void 0 ? !k.concave : void 0;
    if (k.convex !== void 0 && k.concave !== void 0 && k.convex === k.concave)
      return w(`${l} edges both convex and concave`);
    let E;
    if (k.within !== void 0) {
      const v = ce(k.within, ["min", "max", "xMin", "xMax", "yMin", "yMax", "zMin", "zMax"], `${l} edges within`), L = (P, Y) => v[P] !== void 0 ? V(v[P]) : ["x", "y", "z"].map((ne) => v[ne + Y] === void 0 ? void 0 : j(v[ne + Y]));
      E = { min: L("min", "Min"), max: L("max", "Max") };
    }
    return {
      ...Is(k),
      ...X === void 0 ? {} : { parallel: Tn(X, `${l} edges along`) },
      ...fe === void 0 ? {} : { perpendicular: Tn(fe, `${l} edges across`) },
      ...C === void 0 ? {} : { convex: C },
      ...x ? { curve: x } : {},
      ...tr(k, "tolerance"),
      ...tr(k, "angleTolerance"),
      ...E ? { within: E } : {},
      ...k.ofFace === void 0 ? {} : { ofFace: Dt(k.ofFace, l) }
    };
  }
  function wc(u, l, A) {
    const k = `shape.${l}`, X = e.slice(0, s).split(`
`).length, fe = (E) => {
      const v = j(E);
      return v >= 0.01 && v <= 1e4 || S(h("Fillet and chamfer sizes must be between 0.01 and 10000 mm")), v;
    };
    if (l === "draft") {
      const E = ce(A[1], ["face", "neutralPlane", "pullDir"], k), v = j(A[0]);
      if (Math.abs(v) >= 0.01 && Math.abs(v) <= 89 || S(h("The draft angle must be between 0.01 and 89 degrees, or negative to tilt the other way")), E.face === void 0)
        return w(`${k} without a face`);
      c.push({ operation: l, source: u.source, line: X, draft: { angle: v, faces: (Array.isArray(E.face) ? E.face : [E.face]).map((L) => Dt(L, k)), ...E.neutralPlane === void 0 ? {} : { neutral: Dt(E.neutralPlane, k) }, ...E.pullDir === void 0 ? {} : { pull: Tn(E.pullDir, `${k} pull direction`) } } });
    } else if (l === "shell") {
      const E = ce(A[1], ["face", "direction", "closed"], k);
      if (E.direction !== void 0 && E.direction !== "inward" && E.direction !== "outward")
        return w(`${k} direction ${String(E.direction)}`);
      if (E.face === void 0 != (E.closed === !0))
        return w(`${k} without an open face`);
      c.push({ operation: l, source: u.source, wall: fe(A[0]), open: E.face === void 0 ? [] : (Array.isArray(E.face) ? E.face : [E.face]).map((v) => Dt(v, k)), ...E.direction === "outward" ? { outward: !0 } : {}, line: X });
    } else if (Array.isArray(A[0])) {
      const E = l === "fillet" ? "radius" : "distance";
      A[0].length || S(h("Expected a bounded kernelCAD array")), c.push({ operation: l, source: u.source, line: X, groups: A[0].map((v) => {
        const L = ce(v, ["edges", E], `${k} group`);
        return { size: fe(L[E]), edges: uo(L.edges, k, u) };
      }) });
    } else {
      if (I(A[0]) || l === "fillet" && A.length > 2)
        return w(`${k} with a radius that changes along the edge`);
      let E;
      if (A[2] !== void 0) {
        const v = ce(A[2], ["distance2", "angleDeg", "face"], k);
        if (v.distance2 === void 0 == (v.angleDeg === void 0))
          return w(`${k} without one second leg`);
        const L = v.face ?? (typeof A[1] == "string" ? A[1] : I(A[1]) && Object.keys(A[1]).length === 1 ? A[1].face : void 0);
        if (L === void 0 || Array.isArray(L))
          return w(`${k} with two legs and no face to measure on`);
        E = { ...v.distance2 !== void 0 ? { distance2: fe(v.distance2) } : { angle: j(v.angleDeg) }, on: Dt(L, k) };
      }
      c.push({ operation: l, source: u.source, line: X, groups: [{ size: fe(A[0]), edges: uo(A[1], k, u) }], ...E ? { leg: E } : {} });
    }
    c.length > 64 && S(h("kernelCAD array limit exceeded"), void 0, "resource-limit");
    const x = c.at(-1).groups, C = l !== "shell" && l !== "draft" && x?.length === 1 && ("all" in x[0].edges || Object.keys(x[0].edges).every((E) => ["parallel", "convex", "tolerance", "angleTolerance"].includes(E)));
    return se(Io(c.length - 1), u.color, void 0, C ? u.frame : void 0);
  }
  function js(u, l) {
    return c.push({ operation: l.pad ? "pad" : "cut", source: u.source, line: e.slice(0, s).split(`
`).length, place: l }), c.length > 64 && S(h("kernelCAD array limit exceeded"), void 0, "resource-limit"), se(Io(c.length - 1), u.color, void 0, l.pad ? void 0 : u.frame);
  }
  const pn = (u) => u instanceof Mt ? u : w("query argument");
  function fo(u, l, A) {
    const k = (x) => typeof x == "string" ? x : w(`query ${u} argument`), X = (x) => new Mt("any", x), fe = (x) => x === void 0 ? {} : { kind: Ii.find((C) => C === x) ?? w("query kind") };
    if (A) {
      if (u === "asLenient")
        return new Mt(A.target, A.ast, !0);
      if (u === "toString")
        return cf(A);
      if (u === "toJSON")
        return H({ _kind: "kc.query", target: A.target, ast: A.ast, ...A.lenient ? { lenient: !0 } : {} });
      if (u === "nth")
        return new Mt(A.target, { op: "nthElement", query: A.ast, index: j(l[0]) }, A.lenient);
      const x = pn(l[0]).ast;
      return new Mt(A.target, u === "minus" ? { op: "subtraction", a: A.ast, b: x } : { op: u === "and" ? "intersection" : "union", queries: [A.ast, x] }, A.lenient);
    }
    if (Ii.some((x) => x === u))
      return af(u, l.map(pn));
    switch (u) {
      case "nothing":
        return X({ op: "nothing" });
      case "everything": {
        const x = fe(l[0]).kind;
        return x ? new Mt(x, { op: "everything", kind: x }) : w("query kind");
      }
      case "createdBy":
      case "newSince":
      case "derivedFrom":
        return X({ op: u, id: k(l[0]), ...fe(l[1]) });
      case "ownedByPart":
        return X({ op: u, query: pn(l[0]).ast });
      case "ownerPart":
        return new Mt("part", { op: u, query: pn(l[0]).ast });
      case "union":
      case "intersection": {
        const x = l.map(pn);
        return x.length ? new Mt(x[0].target, { op: u, queries: x.map((C) => C.ast) }) : w(`query ${u} of nothing`);
      }
      case "subtraction": {
        const [x, C] = [pn(l[0]), pn(l[1])];
        return new Mt(x.target, { op: u, a: x.ast, b: C.ast });
      }
      case "containsPoint":
        return X({ op: u, query: { op: "nothing" }, point: V(l[0]) });
      case "closestTo":
        return X({ op: u, query: { op: "nothing" }, point: V(l[0]), ...l[1] === void 0 ? {} : { k: j(l[1]) } });
      case "geometryType":
        return X({ op: u, query: { op: "nothing" }, geomType: k(l[0]) });
      case "withLabel":
        return X({ op: u, query: { op: "nothing" }, label: k(l[0]) });
      case "withFeatureName":
        return X({ op: u, query: { op: "nothing" }, name: k(l[0]) });
      case "nthElement": {
        const x = pn(l[0]);
        return new Mt(x.target, { op: u, query: x.ast, index: j(l[1]) });
      }
      case "fromString":
        return X({ op: u, ref: k(l[0]) });
      default:
        return w(`query ${u}`);
    }
  }
  const kr = (u) => u instanceof Mt ? kr(fo("toJSON", [], u)) : Array.isArray(u) ? u.map(kr) : I(u) ? Object.fromEntries(Object.entries(u).map(([l, A]) => [l, kr(A)])) : u == null || ["number", "string", "boolean"].includes(typeof u) ? u : w("JSON.stringify of a shape"), Os = /* @__PURE__ */ new Map();
  function xc(u) {
    const l = ce(u[1], ["thickness", "kFactor", "faceLabels"], "sheetMetal");
    if (!(u[0] instanceof ot))
      return w("sheetMetal of something other than a closed profile");
    const A = j(l.kFactor);
    A >= 0 && A <= 1 || S(h("The K-factor must be between 0 (inside) and 1 (outside)."));
    const k = ut(u[0], j(l.thickness), void 0, "sheetMetal");
    return Os.set(k.source, A), k;
  }
  function Mc(u, l) {
    const A = e.slice(0, s).split(`
`).length;
    if (!I(l[0]) || Object.keys(l[0]).length !== 1 || l[0].atX === void 0 && l[0].atY === void 0)
      return w("shape.bend at something other than { atX } or { atY }");
    const k = l[0].atX !== void 0 ? "x" : "y", X = j(l[0].atX ?? l[0].atY), fe = j(l[1]), x = j(l[2]);
    let C = u.source, E = !0;
    for (let L = $n.exec(C); L; L = $n.exec(C)) {
      const P = c[Number(L[1])];
      P.bend && (E = !1), C = P.source;
    }
    const v = [...Os].filter(([L]) => C.includes(L));
    return v.length !== 1 ? w("shape.bend of something other than one sheetMetal() blank") : (c.push({ operation: "bend", source: u.source, line: A, bend: { axis: k, at: X, angle: fe, radius: x, kFactor: v[0][1], first: E } }), c.length > 64 && S(h("kernelCAD array limit exceeded"), void 0, "resource-limit"), se(Io(c.length - 1), u.color));
  }
  function lt(u, l) {
    ++r > et.callDepth && S(h("kernelCAD call depth exceeded"), void 0, "resource-limit");
    try {
      if (u instanceof lr) {
        const x = new gn(u.scope);
        if (u.node.id && x.values.set(u.node.id.name, u), u.node.params.forEach((E, v) => {
          E.type === "RestElement" ? Z(E.argument, l.slice(v), x) : Z(E, l[v], x);
        }), u.node.body.type !== "BlockStatement")
          return W(u.node.body, x);
        const C = ie(u.node.body.body, x);
        return C instanceof No ? C.value : void 0;
      }
      if (!(u instanceof st))
        return w("call target");
      const A = u.path, k = u.receiver;
      if (A.startsWith("Math.")) {
        const C = { sin: Math.sin, cos: Math.cos, tan: Math.tan, asin: Math.asin, acos: Math.acos, atan: Math.atan, atan2: Math.atan2, sqrt: Math.sqrt, cbrt: Math.cbrt, abs: Math.abs, floor: Math.floor, ceil: Math.ceil, round: Math.round, trunc: Math.trunc, sign: Math.sign, min: Math.min, max: Math.max, pow: Math.pow, hypot: Math.hypot, exp: Math.exp, log: Math.log, log2: Math.log2, log10: Math.log10, sinh: Math.sinh, cosh: Math.cosh, tanh: Math.tanh }[A.slice(5)];
        if (!C)
          return w(A);
        if ((A === "Math.min" || A === "Math.max") && l.some((E) => E instanceof vn)) {
          const E = l.filter((Y) => !(Y instanceof vn)).map(te), v = l.filter((Y) => Y instanceof vn), L = A === "Math.min", P = L ? Math.min(...E) : Math.max(...E);
          return E.length && v.every((Y) => L ? Y.lower >= P : Y.upper <= P) ? P : new vn(L ? Math.min(P, ...v.map((Y) => Y.lower)) : Math.max(P, ...v.map((Y) => Y.lower)), L ? Math.min(P, ...v.map((Y) => Y.upper)) : Math.max(P, ...v.map((Y) => Y.upper)));
        }
        return C(...l.map(te));
      }
      if (A.startsWith("q."))
        return fo(A.slice(2), l);
      if (A.startsWith("Query."))
        return fo(A.slice(6), l, k);
      switch (A) {
        case "JSON.stringify":
          return l.length !== 1 ? w("JSON.stringify options") : JSON.stringify(kr(l[0]));
        case "JSON.parse": {
          if (l.length !== 1 || typeof l[0] != "string")
            return w("JSON.parse options");
          let x;
          try {
            x = JSON.parse(l[0]);
          } catch {
            return S(h("kernelCAD source threw an error"));
          }
          return H(x);
        }
        case "spring": {
          const x = ce(l[0], ["length", "coilRadius", "wireRadius", "turns", "axis", "endStyle", "pointsPerTurn"], "spring"), [C, E, v, L] = ["length", "coilRadius", "wireRadius", "turns"].map((Ye) => j(x[Ye])), P = x.axis ?? "Z", Y = C / L;
          if (C > 0 && v > 0 && L > 0 && E > v || S(h("Expected a kernelCAD spring with positive sizes and a wire thinner than its coil")), x.endStyle !== void 0 && x.endStyle !== "open" || !["X", "Y", "Z"].includes(P))
            return w("spring option endStyle or axis");
          const ne = Math.atan(Y / (2 * Math.PI * E));
          if (Y * Math.cos(ne) <= 2 * v)
            return w("spring whose coils touch");
          const ee = Math.ceil(L * 3 - 1e-9), ae = L / ee, ye = Math.max(2, Math.ceil(ae * 24 - 1e-9)), we = (Ye) => Math.sqrt(Ye / Math.sin(Ye)), Ce = we(2 * Math.PI * ae / ye), Ie = v * we(Math.PI / 10);
          if (ee > 400)
            return w("spring with more than 133 turns");
          const Pe = Array.from({ length: 20 }, (Ye, Ke) => {
            const ke = 2 * Math.PI * Ke / 20, Se = E + Ie * Math.cos(ke), Le = -Ie * Math.sin(ke) * Math.sin(ne), _e = Ie * Math.sin(ke) * Math.cos(ne);
            return [Math.hypot(Se, Le) * Ce - E, _e - Y * Math.atan2(Le, Se) / (2 * Math.PI)];
          }), Ne = pe(Pe, { radius: E, pitch: Y, turns: ae, start: 0 }, 10), Ze = Array.from({ length: ee }, (Ye, Ke) => Ke ? `move([0, 0, ${ur(Ke * ae * Y)}], axisRotate([0, 0, 1], ${ur(Ke * ae * 360)}, ${Ne}))` : Ne), Je = Ze.length === 1 ? Ne : `union(${Ze.join(", ")})`;
          return se(P === "Z" ? Je : P === "X" ? `axisRotate([0, 1, 0], 90, ${Je})` : `axisRotate([1, 0, 0], -90, ${Je})`);
        }
        case "selectEdges": {
          if (!n.features)
            return w("selectEdges");
          const x = de(l[0]);
          return new _i(x, uo(l[1], "selectEdges", x));
        }
        case "Array": {
          if (l.length !== 1 || typeof l[0] != "number")
            return oe([...l]);
          const x = l[0];
          return (!Number.isInteger(x) || x < 0 || x > et.arrayItems) && S(h("kernelCAD array limit exceeded"), void 0, "resource-limit"), Array.from({ length: x }, () => {
          });
        }
        case "Number":
          return Number(l[0]);
        case "String":
          return String(l[0]);
        case "Number.isFinite":
          return typeof l[0] == "number" && Number.isFinite(l[0]);
        case "Array.isArray":
          return Array.isArray(l[0]);
        case "Array.from": {
          const x = l[0];
          if (!I(x) || typeof x.length != "number")
            return w("Array.from source");
          const C = j(x.length);
          return (C < 0 || C > et.arrayItems) && S(h("kernelCAD array limit exceeded"), void 0, "resource-limit"), Array.from({ length: C }, (E, v) => l[1] === void 0 ? void 0 : lt(l[1], [void 0, v]));
        }
        case "Object.entries":
          return I(l[0]) ? Object.entries(l[0]).map(([x, C]) => [x, C]) : w("Object.entries source");
        case "Object.keys":
          return I(l[0]) ? Object.keys(l[0]) : w("Object.keys source");
        case "Object.values":
          return I(l[0]) ? Object.values(l[0]) : w("Object.values source");
        case "meta":
          if (!I(l[0]))
            return w("meta arguments");
          m = l[0];
          return;
        case "presets":
          return;
        case "param": {
          const x = l[0];
          if (typeof x != "string")
            return w("param name");
          const C = Object.hasOwn(t, x) ? t[x] : l[1];
          if (!["number", "string", "boolean"].includes(typeof C))
            return w("param default");
          const E = I(l[2]) ? l[2] : void 0;
          return typeof C == "number" && E && (typeof E.min == "number" && C < E.min || typeof E.max == "number" && C > E.max) && S(h`kernelCAD parameter “${x}” is outside its declared range`), y[x] = C, C;
        }
        case "params": {
          if (!I(l[0]))
            return w("params declaration");
          const x = J();
          for (const [C, E] of Object.entries(l[0])) {
            const v = Object.hasOwn(t, C) ? t[C] : I(E) ? E.default : E;
            if (!["number", "string", "boolean"].includes(typeof v))
              return w("params default");
            y[C] = v, x[C] = v;
          }
          return x;
        }
        case "Promise.all":
          return l[0];
        case "Promise.resolve":
          return l[0];
        case "assembly":
          return new cr(typeof l[0] == "string" ? l[0] : "model");
        case "box": {
          const [x, C, E] = l.slice(0, 3).map(j);
          (x === 0 || C === 0 || E === 0) && S(h("Expected nonzero kernelCAD box dimensions"));
          const v = l[4] === void 0 ? void 0 : ce(l[4], ["faceLabels"], "box").faceLabels, L = `box(${Me(Math.abs(x))}, ${Me(Math.abs(C))}, ${Me(Math.abs(E))})`, P = [x, C, E], Y = l[3] === !0 ? { min: P.map((ee) => -Math.abs(ee) / 2), max: P.map((ee) => Math.abs(ee) / 2) } : { min: P.map((ee) => Math.min(0, ee)), max: P.map((ee) => Math.max(0, ee)) }, ne = se(l[3] === !0 ? L : `move(${tt([x / 2, C / 2, E / 2])}, ${L})`, void 0, void 0, Y);
          return f.push(tf(Y.min, Y.max, ne.source)), nn(ne.source, v), ne;
        }
        case "cylinder": {
          const x = j(l[0]), C = j(l[1]);
          (x <= 0 || C <= 0) && S(h("Expected positive kernelCAD cylinder dimensions")), I(l[2]) && w("cylinder options in the segments argument");
          const E = l[3] === void 0 ? void 0 : ce(l[3], ["faceLabels"], "cylinder").faceLabels, v = se(`move([0, 0, ${Me(x / 2)}], cylinder(${Me(C)}, ${Me(x)}))`, void 0, void 0, { min: [-C, -C, 0], max: [C, C, x] });
          return nn(v.source, E), f.push({ origin: v.source, labels: [["top", x, 1], ["bottom", 0, -1]].map(([L, P, Y]) => ({ owners: [], slot: `side:${L}`, patch: { kind: "plane", origin: [0, 0, P], normal: [0, 0, Y] } })) }), v;
        }
        case "sphere": {
          const x = j(l[0]);
          return x <= 0 && S(h("Expected a positive kernelCAD sphere radius")), se(`sphere(${Me(x)}, ${et.defaultSegments})`);
        }
        case "torus": {
          const x = j(l[0]), C = j(l[1]);
          return (x <= C || C <= 0) && S(h("Expected a kernelCAD torus with a positive tube inside its ring")), l[2] === void 0 ? se(`torus(${Me(x)}, ${Me(C)})`) : se(`revolve(${O(new ot([er(x, 0, C, p(l[2]))]))}, 360)`);
        }
        case "extrudePolygon": {
          const x = U(l[0]).map((E) => V(E, 2)), C = j(l[1]);
          return ut(new ot([x]), C, l[2], "extrudePolygon");
        }
        case "extrudeRect": {
          const [x, C, E] = l.slice(0, 3).map(j);
          return ut(new ot([], void 0, `rectangle2d(${Me(x)}, ${Me(C)}, true)`), E, l[3], "extrudeRect");
        }
        case "extrudeCircle": {
          const [x, C] = l.slice(0, 2).map(j);
          return ut(new ot([], void 0, `circle2d(${Me(x)}, ${et.defaultSegments})`), C, l[2], "extrudeCircle");
        }
        case "sheetMetal":
          return xc(l);
        case "path":
          return new To();
        case "union": {
          const x = l.flat().map(de);
          return x.length || S(h("Expected kernelCAD solid geometry")), x.length === 1 ? x[0] : lt(new st("Shape.union", x[0]), x.slice(1));
        }
        case "dfmSpec":
        case "setCameraTarget":
        case "setCameraDistance":
        case "setRenderEnvironment":
        case "animationView":
          a.add(h`Ignored kernelCAD metadata ${A}()`);
          return;
        case "spurGear": {
          const x = ce(l[0], ["module", "teeth", "faceWidth", "bore", "backlash", "pressureAngle", "faceLabels"], "spurGear"), C = j(x.faceWidth), E = j(x.bore ?? 0), v = `spurGear2d(${Me(j(x.module))}, ${Me(j(x.teeth))}, ${Me(j(x.pressureAngle ?? 20))}, ${Me(j(x.backlash ?? 0.05 * j(x.module)))})`;
          return C > 0 || S(h("Expected a positive kernelCAD extrusion depth")), se(`extrudeProfile(${Me(C)}, ${E > 0 ? `subtract2d(${v}, circle2d(${Me(E / 2)}, ${et.defaultSegments}))` : v})`);
        }
        case "sketch.text": {
          if (typeof l[0] != "string" || !l[0].trim())
            return w("sketch.text content");
          const x = ce(l[1], ["size", "align", "position", "rotation"], "sketch.text"), C = j(x.size), E = x.align === void 0 ? "left" : String(x.align), [v, L] = x.position === void 0 ? [0, 0] : V(x.position, 2);
          return (C <= 0 || !["left", "center", "right"].includes(E)) && S(h("Invalid kernelCAD text size or alignment")), a.add(h("Text is drawn in CrispCAD’s own sans font; letter shapes and widths can differ from kernelCAD’s")), new ot([], void 0, `move2d(${Me(v)}, ${Me(L)}, rotate2d(${Me(j(x.rotation ?? 0))}, text2d(${JSON.stringify(l[0])}, ${Me(C)}, "sans", "${E}", "baseline", 1, 8)))`);
        }
        case "rib": {
          const x = de(l[0]), C = U(l[1]).map((P) => V(P, 2)), E = ce(l[2], ["thickness", "height", "startZ"], "rib"), v = j(E.startZ ?? 0);
          (C.length < 2 || !(j(E.thickness) > 0 && j(E.height) > 0)) && S(h("Invalid kernelCAD rib"));
          const L = Gu(C, j(E.thickness));
          return L ? lt(new st("Shape.union", x), [se(`move(${tt([0, 0, v])}, extrudeProfile(${Me(j(E.height))}, ${O(new ot([L]))}))`)]) : w("rib with a bend too sharp to mitre");
        }
        // helix(): the rail points as the source builds them, remembered as a helix for sweep(rail, {spine:'helix'}).
        case "helix": {
          const x = ce(l[0], ["radius", "pitch", "turns", "axis", "pointsPerTurn", "startAngle"], "helix"), C = j(x.radius), E = j(x.pitch), v = j(x.turns), L = x.pointsPerTurn === void 0 ? 32 : j(x.pointsPerTurn), P = x.startAngle === void 0 ? 0 : j(x.startAngle), Y = x.axis === void 0 ? "Z" : String(x.axis);
          if (C > 0 && E > 0 && v > 0 && L >= 1 || S(h("Expected a kernelCAD helix with positive radius, pitch and turns")), Y !== "Z")
            return w("helix axis other than Z");
          const ne = Math.round(v * L) + 1;
          if (ne > 4096)
            return w("helix with more than 4,096 rail points");
          const ee = Array.from({ length: ne }, (ae, ye) => {
            const we = 2 * Math.PI * ye / L + P;
            return [C * Math.cos(we), C * Math.sin(we), E * ye / L];
          });
          return ge.set(ee, { radius: C, pitch: E, turns: v, start: P }), ee;
        }
        case "extrudeRoundedRect": {
          const [x, C, E, v] = l.slice(0, 4).map(j), L = ce(l[4], ["axis", "twistAngle", "faceLabels"], "extrudeRoundedRect"), P = L.axis === void 0 ? "z" : L.axis;
          if (L.twistAngle !== void 0 && j(L.twistAngle) !== 0 && w("extrudeRoundedRect twistAngle"), P !== "x" && P !== "y" && P !== "z")
            return w(`extrudeRoundedRect axis ${String(P)}`);
          (x <= 0 || C <= 0 || v <= 0 || E < 0) && S(h("Invalid kernelCAD rounded rectangle"));
          const Y = Math.min(E, Math.min(x, C) / 2 * 0.9999), ne = Y === 0 ? `extrudeProfile(${Me(v)}, rectangle2d(${Me(x)}, ${Me(C)}, true))` : `extrudeProfile(${Me(v)}, offset2d(${Me(Y)}, 1, ${et.defaultSegments}, rectangle2d(${Me(x - 2 * Y)}, ${Me(C - 2 * Y)}, true)))`;
          return se(P === "z" ? ne : P === "x" ? `axisRotate([1, 1, 1], 120, ${ne})` : `axisRotate([1, 0, 0], -90, ${ne})`);
        }
        // Mask prisms: a polygon extruded by the span between two bounds, then turned onto its view.
        case "prismSide":
        case "prismSideY":
        case "prismFront":
        case "prismPlan": {
          const x = U(l[0]).map((Y) => V(Y, 2));
          x.length < 3 && S(h("kernelCAD path needs at least three points"));
          const C = A === "prismSide" ? l[1] === void 0 ? 1200 : j(l[1]) : 0, [E, v] = A === "prismSide" ? [-C, C] : [j(l[1]), j(l[2])];
          v - E > 0 || S(h("Expected a positive kernelCAD extrusion depth"));
          const L = se(`extrudeProfile(${Me(v - E)}, ${O(new ot([x]))})`);
          if (A === "prismPlan")
            return se(`move(${tt([0, 0, E])}, ${L.source})`);
          const P = he(L, [1, 0, 0], 90);
          return se(A === "prismFront" ? `move(${tt([E, 0, 0])}, ${he(P, [0, 0, 1], 90).source})` : `move(${tt([0, v, 0])}, ${P.source})`);
        }
        case "filletPolygon": {
          const x = U(l[0]).map((L) => V(L, 2)), C = j(l[1]), E = ce(l[2], ["segments"], "filletPolygon"), v = E.segments === void 0 ? 8 : Math.max(1, Math.min(64, Math.round(j(E.segments))));
          return C < 0 && S(h("Invalid kernelCAD fillet radius")), xe(x, C, v);
        }
      }
      if (k instanceof To) {
        const x = k.contours, C = () => {
          const E = x.at(-1);
          return E?.length || S(h("kernelCAD path needs moveTo first")), k.starts.at(-1).push(E.length - 1), E;
        };
        switch (A) {
          case "PathBuilder.moveTo":
            return x.push([[j(l[0]), j(l[1])]]), k.starts.push([]), k.tangent = void 0, k;
          case "PathBuilder.lineTo": {
            const E = C(), v = E.at(-1), L = [j(l[0]), j(l[1])];
            return Math.hypot(L[0] - v[0], L[1] - v[1]) > 1e-12 && (k.tangent = [L[0] - v[0], L[1] - v[1]]), E.push(L), k;
          }
          case "PathBuilder.threePointsArc": {
            const E = C(), v = E.at(-1), L = [j(l[0]), j(l[1])], P = [j(l[2]), j(l[3])];
            E.push(...Te(v, L, P));
            const Y = [L[0] - v[0], L[1] - v[1]], ne = [P[0] - v[0], P[1] - v[1]], ee = [L[0] - P[0], L[1] - P[1]], ae = Math.atan2(ne[0] * ee[1] - ne[1] * ee[0], ne[0] * ee[0] + ne[1] * ee[1]), ye = Math.cos(ae), we = Math.sin(ae);
            return k.tangent = [Y[0] * ye - Y[1] * we, Y[0] * we + Y[1] * ye], k;
          }
          case "PathBuilder.spline":
          case "PathBuilder.nurbsSegment":
          case "PathBuilder.smoothSpline": {
            const E = C(), v = E.at(-1), L = A.slice(12), P = (ee) => ee === void 0 ? void 0 : V(ee, 2);
            let Y, ne;
            if (L === "smoothSpline") {
              const ee = ce(l[2], ["startTangent", "endTangent"], L), ae = [j(l[0]), j(l[1])], ye = Math.hypot(ae[0] - v[0], ae[1] - v[1]) / 4, we = (Pe) => {
                const Ne = Math.hypot(Pe[0], Pe[1]);
                return Ne > 1e-9 ? Pe.map((Ze) => Ze / Ne) : S(h("Transform axis must be nonzero"));
              }, Ce = we(P(ee.startTangent) ?? k.tangent ?? [1, 0]), Ie = we(P(ee.endTangent) ?? [1, 0]);
              ye < 1e-9 && S(h("A kernelCAD arc needs two different end points")), Y = df(v, [v[0] + Ce[0] * ye, v[1] + Ce[1] * ye], [ae[0] - Ie[0] * ye, ae[1] - Ie[1] * ye], ae), ne = Ie;
            } else {
              const ee = U(l[0]).map((we) => V(we, 2)), ae = ce(l[1], L === "spline" ? ["startTangent", "endTangent", "tension"] : ["degree", "weights", "knots"], `path.${L}`);
              (!ee.length || Math.hypot(ee[0][0] - v[0], ee[0][1] - v[1]) > 1e-6) && S(h("A kernelCAD spline must start where the path is")), ee.length > 512 && S(h("kernelCAD array limit exceeded"), void 0, "resource-limit");
              const ye = (we) => we === void 0 ? void 0 : U(we).map(j);
              Y = L === "spline" ? uf(ee, P(ae.startTangent), P(ae.endTangent)) : ff(ee, ae.degree === void 0 ? 3 : j(ae.degree), ye(ae.weights), ye(ae.knots));
            }
            return Y ? (E.push(...hf(Y)), k.tangent = ne, k) : w(`path.${L} with these points`);
          }
          case "PathBuilder.sagittaArc":
          case "PathBuilder.bulgeArc":
          case "PathBuilder.radiusArc":
          case "PathBuilder.tangentArc":
          case "PathBuilder.bezierTo":
          case "PathBuilder.quadraticTo":
          case "PathBuilder.ellipseArc": {
            const E = C(), v = E.at(-1), L = A.slice(12);
            let P;
            if (L === "bezierTo" || L === "quadraticTo")
              P = Yu([v, ...l.slice(0, L === "bezierTo" ? 3 : 2).map((Y) => V(Y, 2))]);
            else {
              const Y = [j(l[0]), j(l[1])];
              if (Math.hypot(Y[0] - v[0], Y[1] - v[1]) < 1e-9 && S(h("A kernelCAD arc needs two different end points")), L === "tangentArc")
                k.tangent || S(h("kernelCAD tangentArc needs a segment before it")), P = qu(v, Y, k.tangent);
              else if (L === "ellipseArc") {
                const ne = ce(l[4], ["rotationDeg", "largeArc", "clockwise"], "ellipseArc"), ee = j(l[2]), ae = j(l[3]);
                (ee <= 0 || ae <= 0) && S(h("Expected positive kernelCAD ellipse radii")), P = Wu(v, Y, ee, ae, j(ne.rotationDeg ?? 0), ne.largeArc === !0, ne.clockwise === !0);
              } else
                P = L === "sagittaArc" ? ws(v, Y, j(l[2])) : L === "bulgeArc" ? Vu(v, Y, j(l[2])) : Ju(v, Y, j(l[2]));
              if (!P)
                return S(h("The radius of a kernelCAD radiusArc is smaller than half its chord"));
            }
            return E.push(...P.points), k.tangent = P.tangent, k;
          }
          case "PathBuilder.ellipse": {
            const [E, v, L, P] = l.slice(0, 4).map(j), Y = ce(l[4], ["rotationDeg"], "ellipse");
            return (L <= 0 || P <= 0) && S(h("Expected positive kernelCAD ellipse radii")), new ot([Ku(E, v, L, P, j(Y.rotationDeg ?? 0), et.defaultSegments)]);
          }
          case "PathBuilder.slot": {
            const E = ce(l[2], ["width", "centerDistance", "length", "angleDeg"], "slot"), v = j(E.width);
            E.length === void 0 == (E.centerDistance === void 0) && S(h("A kernelCAD slot takes either centerDistance or length"));
            const L = E.length === void 0 ? j(E.centerDistance) : j(E.length) - v;
            return v > 0 && L > 0 || S(h("Expected a kernelCAD slot longer than it is wide")), new ot([Xu(j(l[0]), j(l[1]), v, L, j(E.angleDeg ?? 0))]);
          }
          case "PathBuilder.label": {
            const E = x.at(-1), v = k.starts.at(-1)?.at(-1), L = v === void 0 ? void 0 : E?.[v], P = E?.at(-1);
            return typeof l[0] == "string" && L && P && k.labels.push({ name: l[0], from: [...L], to: [...P] }), k;
          }
          case "PathBuilder.close": {
            const E = x.map((v, L) => {
              const P = v.slice(), Y = k.starts[L].slice();
              return P.length > 1 && Math.hypot(P[0][0] - P.at(-1)[0], P[0][1] - P.at(-1)[1]) < 1e-9 ? P.pop() : Y.push(P.length - 1), P.length < 3 && S(h("kernelCAD path needs at least three points")), Y.length < P.length && F.set(P, Y), P;
            });
            return E.length || S(h("kernelCAD path needs moveTo first")), new ot(E, void 0, void 0, [...k.labels]);
          }
          case "PathBuilder.circle": {
            const [E, v, L] = l.slice(0, 3).map(j);
            return L <= 0 && S(h("Expected a positive kernelCAD circle radius")), new ot([er(E, v, L, p(l[3]))], l[3] === void 0 ? { cx: E, cy: v, r: L } : void 0);
          }
        }
        return w(A.replace("PathBuilder.", "path."));
      }
      if (k instanceof ot) {
        switch (A) {
          // A sweep along an exact helix is a screw motion of the section (the source places it, then turns it
          // about Z while it rises pitch per turn). A transverse section (in XY, origin on the axis) is a twisted
          // extrusion; an axial one (x radial from the helix start point, y along the axis) is written as the
          // swept polyhedron, in pieces within the polyhedron limits.
          case "Sketch.sweep": {
            const x = ce(l[1], ["spine", "section", "bendRadius", "transitionMode", "frenet", "faceLabels"], "sweep"), C = Array.isArray(l[0]) ? ge.get(l[0]) : void 0;
            if (x.spine !== "helix" || !C)
              return je(k, l[0], x);
            const E = x.section === void 0 ? "axial" : String(x.section), v = C.pitch * C.turns, L = C.start * 180 / Math.PI;
            return E === "transverse" ? se(`axisRotate([0, 0, 1], ${Me(L)}, extrudeProfile(${Me(v)}, ${O(k)}, ${Me(360 * C.turns)}, ${Math.min(4096, Math.max(1, Math.ceil(C.turns * 360)))}))`) : (E !== "axial" && S(h("Expected a kernelCAD sweep section of axial or transverse")), k.expression || k.circle || k.contours.length !== 1 || k.contours[0].length > 64 ? w("axial helix sweep of a profile with holes or over 64 points") : se(pe(k.contours[0], C)));
          }
          case "Sketch.extrude":
            return ut(k, j(l[0]), l[1], "extrude");
          case "Sketch.translate": {
            const x = j(l[0]), C = j(l[1]);
            return xt(k, (E) => [E[0] + x, E[1] + C], (E) => `move2d(${Me(x)}, ${Me(C)}, ${E})`, (E) => ({ ...E, cx: E.cx + x, cy: E.cy + C }));
          }
          case "Sketch.rotate": {
            const x = j(l[0]), [C, E] = l[1] === void 0 ? [0, 0] : V(l[1], 2), v = Math.cos(x * Math.PI / 180), L = Math.sin(x * Math.PI / 180), P = (Y, ne) => [C + (Y - C) * v - (ne - E) * L, E + (Y - C) * L + (ne - E) * v];
            return xt(k, (Y) => P(Y[0], Y[1]), (Y) => `move2d(${Me(C)}, ${Me(E)}, rotate2d(${Me(x)}, move2d(${Me(-C)}, ${Me(-E)}, ${Y})))`, (Y) => {
              const [ne, ee] = P(Y.cx, Y.cy);
              return { ...Y, cx: ne, cy: ee };
            });
          }
          case "Sketch.scale": {
            const x = j(l[0]), [C, E] = l[1] === void 0 ? [0, 0] : V(l[1], 2);
            return x <= 0 && S(h("Expected a positive kernelCAD scale")), xt(k, (v) => [C + (v[0] - C) * x, E + (v[1] - E) * x], (v) => `move2d(${Me(C * (1 - x))}, ${Me(E * (1 - x))}, scale2d(${Me(x)}, ${Me(x)}, ${v}))`, (v) => ({ cx: C + (v.cx - C) * x, cy: E + (v.cy - E) * x, r: v.r * x }));
          }
          case "Sketch.reflect": {
            const x = typeof l[0] == "string" ? { axis: l[0], offset: 0 } : I(l[0]) ? l[0] : J(), C = x.axis, E = j(x.offset ?? 0);
            if (C !== "x" && C !== "y")
              return w("sketch.reflect axis");
            const v = C === "y";
            return xt(k, (L) => v ? [2 * E - L[0], L[1]] : [L[0], 2 * E - L[1]], (L) => `move2d(${v ? Me(2 * E) : 0}, ${v ? 0 : Me(2 * E)}, scale2d(${v ? -1 : 1}, ${v ? 1 : -1}, ${L}))`, (L) => v ? { ...L, cx: 2 * E - L.cx } : { ...L, cy: 2 * E - L.cy });
          }
          case "Sketch.offset": {
            const x = j(l[0]), C = ce(l[1], ["corners"], "offset"), E = C.corners === void 0 ? "round" : C.corners;
            if (E !== "round" && E !== "sharp")
              return w("offset corners");
            if (x === 0)
              return k;
            if (k.circle) {
              k.circle.r + x <= 0 && S(h("The kernelCAD offset leaves nothing of the profile"));
              const v = { ...k.circle, r: k.circle.r + x };
              return new ot([er(v.cx, v.cy, v.r, et.defaultSegments)], v);
            }
            return new ot([], void 0, `offset2d(${Me(x)}, ${E === "round" ? 1 : 0}, ${et.defaultSegments}, ${O(k)})`);
          }
          case "Sketch.union":
          case "Sketch.subtract":
          case "Sketch.intersect": {
            const x = l.flat();
            if (!x.length || !x.every((P) => P instanceof ot))
              return w(`${A.slice(7)} of something other than sketches`);
            const C = (P) => P.circle && Math.hypot(P.circle.cx, P.circle.cy) < 1e-9 ? P.circle.r : 0, [E, v] = [k, x[0]].map(C), L = A === "Sketch.subtract" && x.length === 1 && v > 0 && E > v ? { outer: E, inner: v } : void 0;
            return new ot([], void 0, `${A.slice(7)}2d(${[k, ...x].map(O).join(", ")})`, [], L);
          }
          case "Sketch.revolve": {
            const x = ce(l[0], ["angleDeg", "symmetric", "axis", "faceLabels"], "revolve"), C = x.angleDeg === void 0 ? 360 : j(x.angleDeg), E = `revolve(${O(k)}, ${Me(C)}, ${et.defaultSegments})`;
            if (x.axis !== void 0) {
              const v = ce(x.axis, ["through", "direction"], "revolve axis"), [L, P] = V(v.through ?? [0, 0], 2), Y = V(v.direction, 2), ne = Math.hypot(Y[0], Y[1]);
              if (C !== 360 || ne < 1e-12)
                return w("part turn about a given axis");
              const [ee, ae] = [Y[0] / ne, Y[1] / ne];
              if (k.expression || !k.contours.length)
                return w("revolve of a combined profile about a given axis");
              const ye = k.contours.flat().map(([Ce, Ie]) => (Ce - L) * ae - (Ie - P) * ee), we = Math.min(...ye) < -1e-9 ? -1 : 1;
              return we < 0 && Math.max(...ye) > 1e-9 ? w("revolve of a profile that crosses its axis") : se(`affine([${[we * ae, 0, ee, L, -we * ee, 0, ae, P, 0, -we, 0, 0].map(Me).join(", ")}], revolve(affine2d(${[we * ae, -we * ee, -we * (L * ae - P * ee), ee, ae, -(L * ee + P * ae)].map(Me).join(", ")}, ${O(k)}), 360, ${et.defaultSegments}))`);
            }
            return se(x.symmetric === !0 && C !== 360 ? `axisRotate([0, 0, 1], ${Me(-C / 2)}, ${E})` : E);
          }
          case "Sketch.loft": {
            const x = Array.isArray(l[0]) ? l[0] : [l[0]], C = ce(l[1], ["spacing", "planes", "ruled", "startPoint", "endPoint", "twistCenter"], "loft"), E = C.spacing === void 0 ? 10 : j(C.spacing), v = [k, ...x];
            if (v.length === 2 && C.planes === void 0 && C.startPoint === void 0 && C.endPoint === void 0 && v.every((ke) => ke instanceof ot && ke.ring)) {
              const [ke, Se] = v.map((_e) => _e.ring), Le = (_e, Be) => `frustum(${Me(_e)}, ${Me(Be)}, ${Me(E)})`;
              return se(`move([0, 0, ${Me(E / 2)}], subtract(${Le(ke.outer, Se.outer)}, ${Le(ke.inner, Se.inner)}))`);
            }
            if (!v.every((ke) => ke instanceof ot && ke.contours.length === 1))
              return w("loft sections");
            let L = v.map(() => 0);
            const P = C.twistCenter === void 0 ? [0, 0] : V(C.twistCenter, 2), Y = ([ke, Se], Le) => {
              if (!Le)
                return [ke, Se];
              const _e = Le * Math.PI / 180, Be = Math.cos(_e), nt = Math.sin(_e), Ft = ke - P[0], qt = Se - P[1];
              return [P[0] + Ft * Be - qt * nt, P[1] + Ft * nt + qt * Be];
            };
            let ne = "XY", ee = v.map((ke, Se) => [0, 0, Se * E]);
            if (C.planes !== void 0) {
              const ke = U(C.planes).map((Se) => !I(Se) || !["XY", "YZ", "XZ"].includes(Se.plane) || Object.keys(Se).some((Le) => !["plane", "origin", "rotationDeg"].includes(Le)) ? w("loft plane options") : { plane: Se.plane, origin: Se.origin === void 0 ? [0, 0, 0] : V(Se.origin), turn: Se.rotationDeg === void 0 ? 0 : j(Se.rotationDeg) });
              if (ke.length === v.length ? L = ke.map((Se) => Se.turn) : ke.length === v.length - 1 && (L = [0, ...ke.map((Se) => Se.turn)]), new Set(ke.map((Se) => Se.plane)).size > 1)
                return w("loft through planes of different orientations");
              if (ne = ke[0]?.plane ?? "XY", ke.length === v.length)
                ee = ke.map((Se) => Se.origin);
              else if (ke.length === v.length - 1)
                ee = [[0, 0, 0], ...ke.map((Se) => Se.origin)];
              else
                return w("loft plane count");
            }
            const ae = (ke, Se, [Le, _e, Be]) => ne === "XY" ? [ke + Le, Se + _e, Be] : ne === "YZ" ? [ke + _e, Se + Be, Le] : [ke + Le, Se + Be, -_e], ye = (ke) => ne === "XY" ? ke : ne === "YZ" ? `axisRotate([1, 1, 1], 120, ${ke})` : `axisRotate([1, 0, 0], 90, ${ke})`;
            let we = v.map((ke, Se) => ke.contours[0].map((Le) => {
              const [_e, Be] = Y(Le, L[Se]);
              return ae(_e, Be, ee[Se]);
            }));
            const Ce = v.map((ke) => F.get(ke.contours[0]));
            let Ie = !1;
            const Pe = v.map((ke) => !!ke.circle);
            if (Ce.some(Boolean) || Pe.some(Boolean) && !Pe.every(Boolean)) {
              const ke = we.map((Se, Le) => Pe[Le] ? [0] : Ce[Le] ?? Se.map((_e, Be) => Be));
              if (ke.every((Se) => Se.length === ke[0].length))
                ke[0].length > 1 && (we = Ee(we, ke), Ie = !0);
              else {
                const Se = be(we, ke);
                Se && (we = Ee(Se.rings, Se.starts, Se.at, we.map((Le) => Le.length)), Ie = !0);
              }
            }
            const Ne = C.ruled !== !0 && v.length > 2, Ze = we.map((ke) => ke[0][2]), Je = Ze.every((ke, Se) => Se === 0 || ke > Ze[Se - 1]) || Ze.every((ke, Se) => Se === 0 || ke < Ze[Se - 1]);
            if (C.startPoint !== void 0 || C.endPoint !== void 0 || !Je) {
              if (Ne)
                return w("smooth loft with point ends or sections out of order");
              const ke = [C.startPoint, C.endPoint].map((Se) => {
                if (Se === void 0)
                  return;
                const [Le, _e, Be] = V(Se);
                return ne === "XY" ? [Le, _e, Be] : ne === "YZ" ? [_e, Be, Le] : [Le, Be, -_e];
              });
              return se(ye(ve(we, ke[0], ke[1])));
            }
            if (Ie)
              return se(ye(`${Ne ? "smoothLoft" : "loft"}([${we.map((ke) => `[${ke.map((Se) => tt(Se)).join(", ")}]`).join(", ")}])`));
            if (new Set(we.map((ke) => ke.length)).size !== 1) {
              const ke = Ni(we);
              return ke ? (we = ke.map((Se) => Se.map((Le) => [...Le])), se(ye(`${Ne ? "smoothLoft" : "loft"}([${we.map((Se) => `[${Se.map((Le) => tt(Le)).join(", ")}]`).join(", ")}])`))) : w("loft sections with different point counts that the polar rule cannot match");
            }
            const Ye = we.map((ke) => ke.map((Se) => Se.map((Le) => Number(Me(Le))))), Ke = JSON.stringify(fi(we)) !== JSON.stringify(fi(Ye));
            return se(ye(`${Ne ? "smoothLoft" : "loft"}([${we.map((ke) => `[${ke.map((Se) => Ke ? `[${Se.map(ur).join(", ")}]` : tt(Se)).join(", ")}]`).join(", ")}], {pairing: "closest"})`));
          }
        }
        return w(A.replace("Sketch.", "sketch."));
      }
      if (k instanceof on) {
        switch (A) {
          case "Shape.translate": {
            const x = Array.isArray(l[0]) ? V(l[0]) : [0, 1, 2].map((C) => j(l[C] ?? 0));
            return se(`move(${tt(x)}, ${k.source})`, k.color, void 0, k.frame && { min: k.frame.min.map((C, E) => C + x[E]), max: k.frame.max.map((C, E) => C + x[E]) });
          }
          case "Shape.rotate":
            return he(k, V(l[0]), G(l[1]), l[2]);
          case "Shape.rotateX":
            return he(k, [1, 0, 0], G(l[0]), l[1]);
          case "Shape.rotateY":
            return he(k, [0, 1, 0], G(l[0]), l[1]);
          case "Shape.rotateZ":
            return he(k, [0, 0, 1], G(l[0]), l[1]);
          case "Shape.alongAxis": {
            const x = V(l[0]), C = Math.hypot(...x);
            C < 1e-12 && S(h("Transform axis must be nonzero"));
            const [E, v, L] = x.map((P) => P / C);
            return L > 1 - 1e-12 ? k : L < -1 + 1e-12 ? he(k, [1, 0, 0], 180) : he(k, [-v, E, 0], Math.acos(L) * 180 / Math.PI);
          }
          case "Shape.scale": {
            const x = Array.isArray(l[0]) ? V(l[0]) : l.length >= 3 ? l.slice(0, 3).map(j) : Array(3).fill(j(l[0]));
            return x.every((C) => C === 1) ? k : se(`scale(${tt(x)}, ${k.source})`, k.color);
          }
          case "Shape.color":
            return typeof l[0] != "string" ? w("color value") : se(k.source, l[0], k.op, k.frame);
          case "Shape.union":
          case "Shape.subtract":
          case "Shape.intersect": {
            const x = l.flat().map(de);
            if (!x.length)
              return k;
            const C = A.slice(6);
            if (C === "intersect")
              return se(`intersect(${[k, ...x].map((P) => P.source).join(", ")})`, k.color);
            const E = k.op?.kind === C ? k.op.items : [k.source], v = x.flatMap((P) => C === "union" && P.op?.kind === "union" ? P.op.items : [P.source]), L = [...E, ...v];
            return se(`${C}(${L.join(", ")})`, k.color, { kind: C, items: L });
          }
          case "Shape.hole":
          case "Shape.holes":
          case "Shape.threadedHole": {
            const x = A.slice(6), C = Qn(k, l[0]), E = ["diameter", "depth", "name", "counterbore", "countersink", "drillPoint", "thread", "upToFace", "enabled"], v = ce(l[1], A === "Shape.hole" ? ["u", "v", "at", ...E] : A === "Shape.holes" ? ["positions", ...E] : ["u", "v", "spec", "depth", "name", "modeled"], x), L = x === "holes" ? "holes" : "hole", P = [`${L}${++M[L]}`, ...typeof v.name == "string" ? [v.name] : []];
            if (v.enabled === !1)
              return k;
            if (v.enabled !== void 0 && v.enabled !== !0)
              return w(`${x} option enabled`);
            const Y = A === "Shape.holes" ? U(v.positions).map((_e) => I(_e) ? [j(_e.u ?? 0), j(_e.v ?? 0)] : w("holes position")) : [[j(v.u ?? 0), j(v.v ?? 0)]];
            let ne;
            if (A === "Shape.threadedHole" || v.thread !== void 0 && v.thread !== !1) {
              const _e = A === "Shape.threadedHole" ? /^M(\d+(?:\.\d+)?)(?:x(\d+(?:\.\d+)?))?$/.exec(String(v.spec)) : null, Be = I(v.thread) ? v.thread : J();
              if (A === "Shape.threadedHole" && !_e)
                return w(`thread ${String(v.spec)}`);
              if (v.modeled === !0 || Be.modeled === !0)
                return w("modelled thread in a hole");
              ne = _e ? Number(_e[1]) : j(v.diameter);
              const nt = _l[`M${ne}`]?.pitch, Ft = _e?.[2] ? Number(_e[2]) : Be.pitch === void 0 ? nt : j(Be.pitch);
              if (!Ft)
                return w(`thread pitch of M${ne}`);
              ne -= 1.0825 * Ft, a.add(h("Tapped holes are drilled to the thread’s minor diameter; the thread itself is not modelled"));
            } else
              ne = j(v.diameter);
            ne > 0 || S(h("Expected a positive kernelCAD hole diameter"));
            const ee = v.upToFace === void 0 && (v.depth === void 0 || v.depth === "through"), ae = ee || v.upToFace !== void 0 ? void 0 : j(v.depth);
            ae !== void 0 && !(ae > 0) && S(h("Expected a positive kernelCAD hole depth"));
            const ye = { diameter: ne };
            if (v.counterbore !== void 0) {
              const _e = ce(v.counterbore, ["diameter", "depth"], "counterbore"), Be = j(_e.diameter), nt = j(_e.depth);
              Be > ne && nt > 0 || S(h("A kernelCAD counterbore must be wider than its hole")), ye.counterbore = { diameter: Be, depth: nt };
            }
            if (v.countersink !== void 0) {
              const _e = ce(v.countersink, ["diameter", "angleDeg"], "countersink"), Be = j(_e.diameter), nt = Math.tan(j(_e.angleDeg ?? 90) * Math.PI / 360);
              Be > ne && nt > 0 || S(h("A kernelCAD countersink must be wider than its hole")), ye.countersink = { diameter: Be, slope: nt };
            }
            if (v.drillPoint !== void 0 && v.drillPoint !== !1) {
              ae === void 0 && S(h("A kernelCAD drill point needs a numeric depth"));
              const _e = v.drillPoint === !0 ? J() : ce(v.drillPoint, ["angleDeg"], "drillPoint");
              ye.tip = ne / 2 / Math.tan(j(_e.angleDeg ?? 118) * Math.PI / 360);
            }
            if (Gn(k, x, l[0], !!C && v.at === void 0 && v.upToFace === void 0)) {
              const _e = v.at === void 0 ? void 0 : I(v.at) ? (() => {
                const Be = ce(v.at, ["angleDeg", "z"], "hole at");
                return { angle: j(Be.angleDeg), z: j(Be.z) };
              })() : V(v.at);
              return js(k, { face: Dt(l[0], x), owners: P, hole: ye, ..._e ? { at: _e } : { positions: Y }, ...ae !== void 0 ? { depth: ae } : {}, ...v.upToFace === void 0 ? {} : { upTo: Dt(v.upToFace, x) } });
            }
            const { frame: we, n: Ce, sign: Ie, ua: Pe, va: Ne } = C, Ze = we.max[Ce] - we.min[Ce], Je = ae ?? Ze, Ye = Math.min(Je, Ze), Ke = nf(ye, Ye, 1, Je >= Ze ? 1 : 0), ke = [0, 0, 0];
            ke[Ce] = -Ie;
            const Se = Y.flatMap(([_e, Be]) => {
              const nt = [0, 0, 0];
              nt[Pe] = (we.min[Pe] + we.max[Pe]) / 2 + _e, nt[Ne] = (we.min[Ne] + we.max[Ne]) / 2 + Be, nt[Ce] = Ie > 0 ? we.max[Ce] : we.min[Ce], (nt[Pe] < we.min[Pe] || nt[Pe] > we.max[Pe] || nt[Ne] < we.min[Ne] || nt[Ne] > we.max[Ne]) && S(h("kernelCAD hole centre lies off its face"));
              const Ft = Ke.map((qt) => `move(${tt(nt)}, ${Mr(Ce, Ie, qt)})`);
              return f.push({ origin: Ft[0], labels: rf(ye, P, nt, ke, Ye, Je >= Ze) }), Ft;
            }), Le = [...k.op?.kind === "subtract" ? k.op.items : [k.source], ...Se];
            return se(`subtract(${Le.join(", ")})`, k.color, { kind: "subtract", items: Le }, we);
          }
          case "Shape.cutout":
          case "Shape.pad": {
            const x = A === "Shape.pad", C = A.slice(6), E = l[0], v = ce(l[1], ["face", "depth", "name", "enabled", "upToFace"], C);
            if (!(E instanceof ot))
              return w(`${C} of something other than a closed profile`);
            const L = x ? [] : [`cutout${++M.cutout}`, ...typeof v.name == "string" ? [v.name] : []];
            if (v.enabled === !1)
              return k;
            if (v.enabled !== void 0 && v.enabled !== !0)
              return w(`${C} option enabled`);
            const P = Qn(k, v.face), Y = !x && v.upToFace === void 0 && (v.depth === void 0 || v.depth === "through"), ne = Y || v.upToFace !== void 0 ? void 0 : j(v.depth);
            if (ne !== void 0 && !(ne > 0) && S(h("Expected a positive kernelCAD hole depth")), Gn(k, C, v.face, !!P && v.upToFace === void 0))
              return js(k, { face: Dt(v.face, C), owners: L, profile: O(E), outlines: E.expression ? [] : E.contours, ...x ? { pad: x } : {}, ...ne !== void 0 ? { depth: ne } : {}, ...v.upToFace === void 0 ? {} : { upTo: Dt(v.upToFace, C) } });
            const { frame: ee, n: ae, sign: ye, ua: we, va: Ce } = P, Ie = ee.max[ae] - ee.min[ae], Pe = ne ?? Ie + 1, Ne = [0, 0, 0];
            Ne[we] = (ee.min[we] + ee.max[we]) / 2, Ne[Ce] = (ee.min[Ce] + ee.max[Ce]) / 2, Ne[ae] = ye > 0 ? ee.max[ae] : ee.min[ae];
            const Ze = `extrudeProfile(${Me(Pe + (x ? 0.01 : 1))}, ${O(E)})`, Je = `move(${tt(Ne)}, ${Mr(ae, ye, `move(${tt([0, 0, x ? -0.01 : -Pe])}, ${Ze})`)})`;
            if (x)
              return se(`union(${[...k.op?.kind === "union" ? k.op.items : [k.source], Je].join(", ")})`, k.color);
            const Ye = [0, 0, 0];
            Ye[ae] = ye;
            const { u: Ke } = sf(Ye), ke = [Ye[1] * Ke[2] - Ye[2] * Ke[1], Ye[2] * Ke[0] - Ye[0] * Ke[2], Ye[0] * Ke[1] - Ye[1] * Ke[0]];
            E.expression || f.push({ origin: Je, labels: of(L, E.contours, Ne, Ke, ke, Ye.map((Le) => -Le), Math.min(Pe, Ie), Pe >= Ie) });
            const Se = [...k.op?.kind === "subtract" ? k.op.items : [k.source], Je];
            return se(`subtract(${Se.join(", ")})`, k.color, { kind: "subtract", items: Se }, ee);
          }
          case "Shape.fillet":
          case "Shape.chamfer":
          case "Shape.shell":
          case "Shape.draft":
            return n.features ? wc(k, A.slice(6), l) : w(A.replace("Shape.", "shape."));
          case "Shape.bend":
            return n.features ? Mc(k, l) : w("shape.bend");
          case "Shape.flattenPattern":
            return w("shape.flattenPattern (leave it out: sheetmetal flat unfolds the converted part)");
          case "Shape.finish": {
            const x = I(l[1]) ? l[1] : J();
            return a.add(h`Ignored kernelCAD metadata ${A.slice(6)}()`), typeof x.color == "string" ? se(k.source, x.color, k.op, k.frame) : k;
          }
          case "Shape.mirror":
            return se(`union(${k.source}, ${Ge(k, Ue(l[0], "mirror"))})`, k.color);
          case "Shape.reflect":
            return se(Ge(k, Ue(l[0], "reflect")), k.color);
          case "Shape.patternLinear":
          case "Shape.patternGrid":
          case "Shape.patternCircular": {
            const x = [], C = (L) => x.push(L.every((P) => P === 0) ? k.source : `move(${tt(L)}, ${k.source})`), E = (L) => {
              const P = j(L);
              return (!Number.isInteger(P) || P < 1) && S(h("Expected a whole kernelCAD pattern count")), P;
            }, v = (L) => {
              const P = ce(L, ["count", "direction", "spacing"], "pattern"), Y = V(P.direction), ne = j(P.spacing);
              return { n: E(P.count), step: Y.map((ee) => ee * ne) };
            };
            if (A === "Shape.patternLinear") {
              const { n: L, step: P } = v(l[0]);
              for (let Y = 0; Y < L; Y++)
                C(P.map((ne) => ne * Y));
            } else if (A === "Shape.patternGrid") {
              const L = ce(l[0], ["x", "y"], "patternGrid"), P = v(L.x), Y = v(L.y);
              for (let ne = 0; ne < P.n; ne++)
                for (let ee = 0; ee < Y.n; ee++)
                  C(P.step.map((ae, ye) => ae * ne + Y.step[ye] * ee));
            } else {
              const L = ce(l[0], ["count", "axis", "angleDeg", "pivot"], "patternCircular"), P = E(L.count), Y = { X: [1, 0, 0], Y: [0, 1, 0], Z: [0, 0, 1], "-X": [-1, 0, 0], "-Y": [0, -1, 0], "-Z": [0, 0, -1] }, ne = typeof L.axis == "string" ? Y[L.axis] ?? w("pattern axis") : V(L.axis), ee = j(L.angleDeg ?? 360);
              for (let ae = 0; ae < P; ae++)
                x.push(ae ? he(k, ne, ee / P * ae, L.pivot).source : k.source);
            }
            return x.length === 1 ? k : se(`union(${x.join(", ")})`, k.color, { kind: "union", items: x });
          }
          // The half space of a plane as a block far larger than any part within the CAD Script limits.
          case "Shape.splitByPlane": {
            const x = V(l[0]), C = Math.hypot(...x), E = j(l[1]);
            C < 1e-12 && S(h("Transform axis must be nonzero"));
            const v = x.map((ne) => ne / C), L = 2e4, P = se(`move([0, 0, ${L / 2}], box(${L}, ${L}, ${L}))`), Y = `move(${tt(v.map((ne) => ne * E / C))}, ${lt(new st("Shape.alongAxis", P), [v]).source})`;
            return [se(`intersect(${k.source}, ${Y})`, k.color), se(`subtract(${k.source}, ${Y})`, k.color)];
          }
          case "Shape.split": {
            const x = de(l[0]), C = ce(l[1], ["keep"], "split");
            return C.keep === "intersection" ? se(`intersect(${k.source}, ${x.source})`, k.color) : C.keep === "a_only" ? se(`subtract(${k.source}, ${x.source})`, k.color) : C.keep === "b_only" ? se(`subtract(${x.source}, ${k.source})`, x.color) : w("shape.split that keeps all parts");
          }
          case "Shape.recenter": {
            const x = ce(l[0], ["x", "y", "z"], "recenter"), C = hn(k, "shape.recenter");
            return lt(new st("Shape.translate", k), ["x", "y", "z"].map((E, v) => x[E] === !1 ? 0 : -(C.min[v] + C.max[v]) / 2));
          }
          case "Shape.seatOnFloor": {
            const x = ce(l[0], ["center"], "seatOnFloor"), C = hn(k, "shape.seatOnFloor"), E = x.center !== !1;
            return lt(new st("Shape.translate", k), [E ? -(C.min[0] + C.max[0]) / 2 : 0, E ? -(C.min[1] + C.max[1]) / 2 : 0, -C.min[2]]);
          }
          case "Shape.boundingBox": {
            if (ce(l[0], ["exact"], "boundingBox").exact !== !0)
              return w("shape.boundingBox without { exact: true } (padded kernel bounds)");
            if ($n.test(k.source))
              return w("shape.boundingBox after a fillet, chamfer, shell or draft");
            let C;
            try {
              C = Gt({ version: pr, language: "brickwright-cad-script", parameters: {}, source: Fr(k.source) }).shape;
            } catch {
              return w("shape.boundingBox of a part over the CAD Script limits");
            }
            const E = Eo(C), v = (Y, ne, ee) => Y === void 0 ? new vn(ne, ee) : Number(Me(Y)), L = (Y) => E.min.map((ne, ee) => ne === void 0 || E.max[ee] === void 0 ? new vn(-1 / 0, 1 / 0) : Number(Me(Y(ne, E.max[ee])))), P = J();
            return P.min = E.min.map((Y, ne) => v(Y, E.limit.min[ne], 1 / 0)), P.max = E.max.map((Y, ne) => v(Y, -1 / 0, E.limit.max[ne])), P.size = L((Y, ne) => ne - Y), P.center = L((Y, ne) => (Y + ne) / 2), P;
          }
          case "Shape.name":
          case "Shape.label":
          case "Shape.material":
          case "Shape.tag":
          case "Shape.datum":
          case "Shape.tolerance":
          case "Shape.dimension":
            return a.add(h`Ignored kernelCAD metadata ${A.slice(6)}()`), k;
        }
        return w(A.replace("Shape.", "shape."));
      }
      const X = (x, C) => {
        const E = /^(?:@kc\[[^/\]]+\/face\/)?(top|bottom|front|back|left|right|center)\]?$/i.exec(x.trim());
        if (!E || $n.test(C.source))
          return;
        let v;
        try {
          v = Gt({ version: pr, language: "brickwright-cad-script", parameters: {}, source: Fr(C.source) }).shape;
        } catch {
          return;
        }
        const L = Eo(v);
        if (L.min.some((ye) => ye === void 0) || L.max.some((ye) => ye === void 0))
          return;
        const P = L.min, Y = L.max, ne = (P[0] + Y[0]) / 2, ee = (P[1] + Y[1]) / 2, ae = (P[2] + Y[2]) / 2;
        switch (E[1].toLowerCase()) {
          case "top":
            return { origin: [ne, ee, Y[2]], axis: [0, 0, 1] };
          case "bottom":
            return { origin: [ne, ee, P[2]], axis: [0, 0, -1] };
          case "front":
            return { origin: [ne, P[1], ae], axis: [0, -1, 0] };
          case "back":
            return { origin: [ne, Y[1], ae], axis: [0, 1, 0] };
          case "left":
            return { origin: [P[0], ee, ae], axis: [-1, 0, 0] };
          case "right":
            return { origin: [Y[0], ee, ae], axis: [1, 0, 0] };
          case "center":
            return { origin: [ne, ee, ae], axis: [0, 0, 1] };
        }
      }, fe = (x, C) => {
        if (!I(x))
          return w("connector definition");
        const E = x.origin;
        let v, L = [0, 0, 1];
        if (Array.isArray(E))
          v = V(E);
        else if (I(E) && E.kind === "vec3")
          v = V(E.value);
        else if (typeof E == "string" || I(E) && E.kind === "topology") {
          const ne = typeof E == "string" ? E : typeof E.ref == "string" ? E.ref : typeof E.id == "string" ? E.id : "", ee = ne ? X(ne, C) : void 0;
          if (!ee)
            return w("topology connector origin");
          v = ee.origin, L = ee.axis;
        } else
          v = [0, 0, 0];
        const P = x.axis ?? x.normal, Y = P !== void 0 ? V(P) : L;
        return { origin: v, axis: Y };
      };
      if (k instanceof _r) {
        if (A === "PartRef.connector") {
          const x = l[0];
          if (typeof x != "string")
            return w("connector name");
          if (l.length >= 2 && l[1] !== void 0)
            return k.entry.connectors.set(x, fe(l[1], k.entry.rawShape)), k;
          const C = k.entry.connectors.get(x);
          if (!C)
            return S(h`Unknown connector “${x}” on part “${k.entry.name}”`);
          const E = [k.entry.at[0] + C.origin[0], k.entry.at[1] + C.origin[1], k.entry.at[2] + C.origin[2]];
          return new Fn(k.assembly, k.entry.name, x, E, C.axis);
        }
        return ["PartRef.part", "PartRef.model", "PartRef.mate", "PartRef.connect", "PartRef.place", "PartRef.coupleMates"].includes(A) ? lt(new st(`Assembly.${A.slice(8)}`, k.assembly), l) : w(A.replace("PartRef.", "part."));
      }
      if (k instanceof cr) {
        switch (A) {
          case "Assembly.part": {
            const x = l[0];
            if (typeof x != "string")
              return w("part name");
            const C = l[1] instanceof lr ? lt(l[1], []) : l[1];
            if (C instanceof cr)
              return w("nested assembly");
            const E = de(C), v = I(l[2]) ? l[2] : void 0, L = /* @__PURE__ */ new Map();
            if (v && I(v.connectors))
              for (const [ee, ae] of Object.entries(v.connectors))
                L.set(ee, fe(ae, E));
            let P = [0, 0, 0], Y;
            if (v && v.connect !== void 0) {
              if (v.at !== void 0)
                return S(h("assembly.part cannot combine at and connect"));
              if (!I(v.connect) || typeof v.connect.connector != "string" || !(v.connect.to instanceof Fn))
                return w("assembly part option connect");
              const ee = v.connect.to;
              if (ee.assembly !== k)
                return S(h("Connected parts must belong to the same assembly"));
              const ae = L.get(v.connect.connector);
              if (!ae)
                return S(h`Unknown connector “${v.connect.connector}” on part “${x}”`);
              P = [ee.worldOrigin[0] - ae.origin[0], ee.worldOrigin[1] - ae.origin[1], ee.worldOrigin[2] - ae.origin[2]], Y = ee.partName;
              const ye = typeof v.connect.name == "string" ? v.connect.name : `${ee.partName}.${ee.connector}-${x}.${v.connect.connector}`;
              k.connections.push({ name: ye, partA: ee.partName, partB: x, anchor: ee.worldOrigin, axis: ee.axis });
            } else v && v.at !== void 0 && (P = V(v.at));
            const ne = { name: x, rawShape: E, shape: E, at: P, connectors: L, ...Y ? { connectParent: Y } : {} };
            return k.parts.push(ne), new _r(k, ne);
          }
          case "Assembly.model":
            return k;
          case "Assembly.connect": {
            const x = typeof l[0] == "string" ? l[0] : "connect", C = l[1], E = l[2];
            return !(C instanceof Fn) || !(E instanceof Fn) ? w("assembly.connect") : C.assembly !== k || E.assembly !== k ? S(h("Connected parts must belong to the same assembly")) : (k.connections.some((L) => L.partA === C.partName && L.partB === E.partName || L.partA === E.partName && L.partB === C.partName) || k.connections.push({ name: x, partA: C.partName, partB: E.partName, anchor: C.worldOrigin, axis: C.axis }), k);
          }
          case "Assembly.connector":
            return a.add(h`Ignored kernelCAD assembly ${A.slice(9)}(); parts keep their authored placement`), k;
          case "Assembly.mate": {
            const x = (ee) => {
              if (ee instanceof Fn)
                return { part: ee.partName, conn: ee.connector };
              if (typeof ee == "string") {
                const ae = ee.indexOf(".");
                if (ae > 0 && ae < ee.length - 1)
                  return { part: ee.slice(0, ae), conn: ee.slice(ae + 1) };
              }
            }, C = typeof l[0] == "string" ? l[0] : "mate", E = x(l[1]), v = x(l[2]), L = typeof l[3] == "string" ? l[3] : "fastened", P = l.find(I), Y = E ? k.parts.find((ee) => ee.name === E.part) : void 0, ne = v ? k.parts.find((ee) => ee.name === v.part) : void 0;
            if (Y && ne && E && v && Y.connectors.has(E.conn) && ne.connectors.has(v.conn)) {
              if (!["fastened", "planar", "revolute", "prismatic", "cylindrical", "pin_slot", "ball"].includes(L))
                return w(`assembly.mate kind ${L}`);
              const ae = P?.pose === void 0 ? void 0 : Array.isArray(P.pose) ? V(P.pose) : j(P.pose), ye = P?.limitsDeg !== void 0 && Array.isArray(P.limitsDeg) && P.limitsDeg.length === 2 ? [j(P.limitsDeg[0]), j(P.limitsDeg[1])] : void 0, we = P?.limitsMm !== void 0 && Array.isArray(P.limitsMm) && P.limitsMm.length === 2 ? [j(P.limitsMm[0]), j(P.limitsMm[1])] : void 0;
              return k.mates.push({ name: C, partA: Y.name, connA: E.conn, partB: ne.name, connB: v.conn, kind: L, ...ae !== void 0 ? { pose: ae } : {}, ...ye ? { limitsDeg: ye } : {}, ...we ? { limitsMm: we } : {} }), k;
            }
            return P && P.pose !== void 0 && j(P.pose) !== 0 ? w("assembly.mate with a nonzero pose") : (a.add(h`Ignored kernelCAD assembly mate(); parts keep their authored placement`), k);
          }
          case "Assembly.coupleMates":
            return a.add(h`Ignored kernelCAD assembly ${A.slice(9)}(); parts keep their authored placement`), k;
          case "Assembly.place":
            return a.add(h`Ignored kernelCAD assembly ${A.slice(9)}(); parts keep their authored placement`), k;
        }
        return w(A.replace("Assembly.", "assembly."));
      }
      if (Array.isArray(k)) {
        const x = k, C = l[0];
        switch (A) {
          case "array.push":
            return oe([...x, ...l]), x.push(...l), x.length;
          case "array.concat":
            return oe(x.concat(...l.map((E) => Array.isArray(E) ? E : [E])));
          case "array.slice":
            return x.slice(l[0] === void 0 ? 0 : j(l[0]), l[1] === void 0 ? void 0 : j(l[1]));
          case "array.map":
            return x.map((E, v) => lt(C, [E, v, x]));
          case "array.flatMap":
            return oe(x.flatMap((E, v) => {
              const L = lt(C, [E, v, x]);
              return Array.isArray(L) ? L : [L];
            }));
          case "array.forEach":
            x.forEach((E, v) => lt(C, [E, v, x]));
            return;
          case "array.filter":
            return x.filter((E, v) => lt(C, [E, v, x]));
          case "array.some":
            return x.some((E, v) => lt(C, [E, v, x]));
          case "array.every":
            return x.every((E, v) => lt(C, [E, v, x]));
          case "array.find":
            return x.find((E, v) => lt(C, [E, v, x]));
          case "array.findIndex":
            return x.findIndex((E, v) => lt(C, [E, v, x]));
          case "array.splice": {
            const E = j(l[0]), v = l.length > 1 ? j(l[1]) : x.length;
            return oe([...x, ...l.slice(2)]), x.splice(E, v, ...l.slice(2));
          }
          case "array.reduce": {
            let E = l.length > 1 ? l[1] : x[0];
            for (let v = l.length > 1 ? 0 : 1; v < x.length; v++)
              E = lt(C, [E, x[v], v, x]);
            return E;
          }
          case "array.includes":
            return x.includes(l[0]);
          case "array.indexOf":
            return x.indexOf(l[0]);
          case "array.join":
            return x.map(String).join(l[0] === void 0 ? "," : String(l[0]));
          case "array.flat":
            return oe(x.flat());
          case "array.reverse":
            return x.reverse();
          case "array.at":
            return x.at(j(l[0]));
          case "array.fill":
            return x.fill(l[0]);
          case "array.entries":
            return x.map((E, v) => [v, E]);
          case "array.unshift":
            return oe([...l, ...x]), x.unshift(...l), x.length;
          case "array.sort":
            return C === void 0 ? !x.every((E) => typeof E == "number") && !x.every((E) => typeof E == "string") ? w("sort without comparator") : x.sort() : x.sort((E, v) => j(lt(C, [E, v])));
        }
      }
      if (typeof k == "string") {
        const x = k;
        switch (A) {
          case "string.startsWith":
            return x.startsWith(String(l[0]));
          case "string.endsWith":
            return x.endsWith(String(l[0]));
          case "string.includes":
            return x.includes(String(l[0]));
          case "string.toUpperCase":
            return x.toUpperCase();
          case "string.toLowerCase":
            return x.toLowerCase();
          case "string.trim":
            return x.trim();
          case "string.slice":
            return x.slice(l[0] === void 0 ? 0 : j(l[0]), l[1] === void 0 ? void 0 : j(l[1]));
          case "string.padStart":
            return x.padStart(j(l[0]), l[1] === void 0 ? " " : String(l[1]));
          case "string.split":
            return x.split(String(l[0]));
          case "string.replace":
          case "string.replaceAll":
            return typeof l[0] != "string" || typeof l[1] != "string" ? w(`${A} with a non-string pattern or replacement`) : A === "string.replace" ? x.replace(l[0], l[1]) : x.replaceAll(l[0], l[1]);
        }
      }
      if (A === "number.toFixed")
        return j(k).toFixed(l[0] === void 0 ? 0 : j(l[0]));
      if (typeof k == "number" && A.startsWith("number.")) {
        const x = k, C = () => j(l[0]);
        switch (A) {
          case "number.add":
            return x + C();
          case "number.subtract":
            return x - C();
          case "number.multiply":
            return x * C();
          case "number.divide":
            return x / C();
          case "number.negate":
            return -x;
          case "number.abs":
            return Math.abs(x);
          case "number.min":
            return Math.min(x, C());
          case "number.max":
            return Math.max(x, C());
          case "number.clamp":
            return Math.max(C(), Math.min(j(l[1]), x));
        }
      }
      if (k instanceof Oo && A === "pattern.test") {
        const x = String(l[0]);
        return x.length > 256 ? w("long regular-expression subject") : k.regex.test(x);
      }
      if (k instanceof Do) {
        const x = k.map, C = (E) => typeof E != "string" && typeof E != "number" ? w("Map key") : E;
        switch (A) {
          case "map.get":
            return x.get(C(l[0]));
          case "map.has":
            return x.has(C(l[0]));
          case "map.set":
            return x.size >= et.arrayItems && S(h("kernelCAD array limit exceeded"), void 0, "resource-limit"), x.set(C(l[0]), l[1]), k;
          case "map.keys":
            return [...x.keys()];
          case "map.values":
            return [...x.values()];
          case "map.entries":
            return [...x.entries()].map(([E, v]) => [E, v]);
          case "map.forEach":
            x.forEach((E, v) => lt(l[0], [E, v]));
            return;
        }
      }
      return w(A);
    } finally {
      r--;
    }
  }
  const ho = ie(T.body, d), Ds = typeof m?.license == "string" ? m.license : n.ownWork ? "" : "CC-BY-4.0", Nn = (u) => typeof u == "string" && u.trim() ? u : void 0, po = Ds ? ms(Ds, Nn(m?.title) ?? Nn(m?.name) ?? h("kernelCAD script"), n) : void 0, kc = T.body.at(-1), Et = ho instanceof No ? ho.value : !ho && kc?.type === "ExpressionStatement" && i instanceof on ? i : void 0, $c = Array.isArray(Et) && Et.length && Et.every((u) => u instanceof on) ? Et.map((u, l) => ({ name: `part ${l + 1}`, shape: u })) : I(Et) && Object.keys(Et).length && Object.values(Et).every((u) => u instanceof on) ? Object.entries(Et).map(([u, l]) => ({ name: u, shape: l })) : void 0;
  let mo;
  const Ts = (u) => {
    const l = xf(u.parts, u.mates, u.connections, (A) => w(`closed mate loop ${A}`));
    return l.joints.length && (mo = l.joints), u.parts.map((A) => {
      const k = l.transforms.get(A.name);
      if (!k)
        return { name: A.name, shape: A.rawShape };
      const X = bf(k.R);
      let fe = X ? he(A.rawShape, X.axis, X.deg) : A.rawShape;
      return Math.hypot(k.t[0], k.t[1], k.t[2]) > 1e-12 && (fe = lt(new st("Shape.translate", fe), [k.t])), { name: A.name, shape: fe };
    });
  }, Ns = $c ?? (Et instanceof cr ? Ts(Et) : Et instanceof _r ? Ts(Et.assembly) : Et instanceof on ? [{ name: typeof m?.name == "string" ? m.name : "model", shape: Et }] : S(h("kernelCAD source must return a shape or an assembly model"))), go = [], yo = [], Ps = [], bo = Ns.some((u) => $n.test(u.shape.source));
  for (const u of Ns) {
    if (bo && Ps.push({ name: u.name, ...u.shape.color ? { color: u.shape.color } : {}, expression: u.shape.source }), $n.test(u.shape.source))
      continue;
    const l = { version: pr, language: "brickwright-cad-script", parameters: {}, source: Fr(u.shape.source) };
    try {
      Gt(l).usesLoft || (l.version = 1), go.push({ name: u.name, ...u.shape.color ? { color: u.shape.color } : {}, program: l });
    } catch (A) {
      yo.push({ name: u.name, reason: A instanceof Error ? A.message : String(A) });
    }
  }
  !go.length && !bo && S(h`No kernelCAD part fits the CAD Script limits: ${yo[0]?.reason ?? ""}`, void 0, "resource-limit");
  const Pn = (u) => typeof u == "string" ? u : void 0;
  return { ...Pn(m?.name) ? { name: Pn(m?.name) } : {}, ...Pn(m?.title) ? { title: Pn(m?.title) } : {}, ...Pn(m?.description) ? { description: Pn(m?.description) } : {}, license: po?.id ?? "", ...po ? { terms: po } : {}, ...Nn(m?.author) ? { author: Nn(m?.author) } : {}, .../^https:\/\/\S+$/.test(Nn(m?.source) ?? "") ? { sourceUrl: Nn(m?.source) } : {}, parts: go, skippedParts: yo, warnings: [...a], parameters: { ...y }, ...mo ? { joints: mo } : {}, ...bo ? { features: c, featureParts: Ps, labels: { births: f, aliases: b, ids: g } } : {} };
}
const kf = (e) => typeof e == "string" && /^#[0-9a-fA-F]{6}$/.test(e);
function $f(e, t, n = {}) {
  const o = {}, r = new Map(e.params.map((i) => [i.name, i])), s = (i, a) => {
    const c = r.get(i);
    c && (c.type === "number" && typeof a == "number" && Number.isFinite(a) ? o[i] = Math.min(c.max, Math.max(c.min, a)) : c.type === "color" && kf(a) ? o[i] = a.toLowerCase() : (c.type === "choice" && typeof a == "string" && c.choices.includes(a) || c.type === "boolean" && typeof a == "boolean") && (o[i] = a));
  };
  for (const i of e.params)
    o[i.name] = i.default;
  if (t !== void 0) {
    const i = e.presets[t];
    if (!i)
      throw new Error(h`Unknown preset ${t}`);
    for (const [a, c] of Object.entries(i))
      s(a, c);
  }
  for (const [i, a] of Object.entries(n))
    s(i, a);
  return o;
}
async function vf(e, t) {
  if (await Zn(new TextEncoder().encode(e.script)) !== e.scriptSha256)
    throw new Error(h("Model catalog file does not match its SHA-256"));
  const n = Mf(e.script, t);
  if (n.license !== "CC0-1.0")
    throw new Error(h`kernelCAD content licence ${n.license} is not accepted; only CC0-1.0 and MIT models can be imported`);
  return n;
}
function Sf(e, t, n) {
  const { commit: o, committedOn: r, repository: s } = e.source, i = e.kits.find((c) => c.id === t.kit), a = `${s}/blob/${o}/${n.path}`;
  return {
    id: `kcad-${t.kit}-${t.id}`.slice(0, 96),
    version: `${s.split("/").pop()}@${o.slice(0, 12)}`,
    title: t.title,
    author: "CrispCAD kernel lab catalog contributors",
    sourceUrl: a,
    sourceRevision: { repositoryUrl: s, commit: o },
    licence: {
      spdx: "CC0-1.0",
      scope: "asset",
      attribution: `“${t.title}” (${i?.title ?? t.kit} kit) from the CrispCAD kernel lab model catalog, ${n.path} at ${o}. Dedicated to the public domain under CC0-1.0, as declared by the model's meta().`,
      evidenceUrl: a,
      capturedOn: r,
      review: "accepted",
      reviewer: "Catalog build licence gate (scripts/build-kcad-catalog.mjs): the lab index and meta() declare CC0-1.0"
    },
    original: { url: a, format: "kcad-ts", sha256: n.sourceSha256, bytes: n.sourceBytes },
    derivatives: [],
    modificationNotes: "TypeScript annotations and comments stripped when the catalog was built; the script is converted by the bounded interpreter to editable CAD Script (an evaluated snapshot at the chosen parameters), one code body per assembly part.",
    conversion: { sourceUnits: "mm", unitAssumption: "Catalog models are authored in millimetres with Z up.", sourceUpAxis: "Z", toMillimetresZUp: [1, 0, 0, 0, 0, 1, 0, 0, 0, 0, 1, 0, 0, 0, 0, 1] }
  };
}
const Fi = "#76b7ce", Bi = (e) => {
  if (!e)
    return Fi;
  const t = /^#([0-9a-f])([0-9a-f])([0-9a-f])$/i.exec(e);
  return t ? `#${t[1]}${t[1]}${t[2]}${t[2]}${t[3]}${t[3]}`.toLowerCase() : /^#[0-9a-f]{6}$/i.test(e) ? e.toLowerCase() : Fi;
};
function Af(e, t, n = {}) {
  const o = $e(), r = {}, s = [];
  if (e.features && !n.built)
    throw new Error(h("This kernelCAD script uses fillets, chamfers, shells or drafts, which need the exact kernel."));
  let i = n.provenance ? n.provenance.asset.licence.review === "declared" ? xr : 5 : 4;
  const a = (g) => {
    g.version === 2 && (i = Math.max(i, 42)), Pa(g) && (i = Math.max(i, 43)), Ra(g) && (i = Math.max(i, 46));
  }, c = (g, M) => M === 1 ? t : `${t} · ${g}`, f = /* @__PURE__ */ new Map();
  for (const g of n.built ?? []) {
    i = Math.max(i, ba, ...Object.values(g.nodes).some((M) => M.kind === "exact-feature" && Bl(M.edges)) ? [Yo] : [], ...Object.values(g.nodes).some((M) => M.kind === "exact-feature" && xa(M)) || sa({ nodes: g.nodes }) ? [Gr] : [], ...Object.values(g.nodes).some((M) => M.kind === "exact-feature" && wa(M)) ? [ya] : []);
    for (const [M, S] of Object.entries(g.nodes)) {
      const w = M === g.root, _ = { ...S, ...w ? { name: c(g.name, n.built.length), color: Bi(g.color) } : {}, ...n.provenance ? { provenance: [o] } : {} };
      _.kind === "code" && a(_.program), r[M] = _;
    }
    s.push(g.root), f.set(g.name, g.root);
  }
  for (const g of n.built ? [] : e.parts) {
    const M = $e(), S = n.header ? { ...g.program, source: `${n.header}${g.program.source}` } : g.program;
    a(S), r[M] = { id: M, kind: "code", program: S, name: c(g.name, e.parts.length), color: Bi(g.color), transform: at(), ...n.provenance ? { provenance: [o] } : {} }, s.push(M), f.set(g.name, M);
  }
  const b = [];
  for (const g of e.joints ?? []) {
    const M = f.get(g.partA), S = f.get(g.partB);
    !M || !S || M === S || b.push({ id: $e(), kind: g.kind, bodyA: M, bodyB: S, anchorA: [...g.anchor], anchorB: [...g.anchor], axisA: [...g.axis], axisB: [...g.axis], ...g.limits ? { limits: [...g.limits] } : {} });
  }
  return b.length && (i = Math.max(i, b.some((g) => g.kind === "slider" || g.kind === "pivot") ? 8 : 6)), {
    format: "brickwright-cad",
    id: $e(),
    version: i,
    title: t,
    units: "mm",
    roots: s,
    nodes: r,
    ...b.length ? { joints: b } : {},
    ...n.provenance ? { provenance: { version: 1, records: [{ id: o, ...n.provenance }] } } : {}
  };
}
const tc = 8 * 1024 * 1024, Br = (e) => !!e && typeof e == "object" && !Array.isArray(e);
function Ef(e, t, n = {}) {
  const o = (S) => new Error(h`The credits in this 3MF (Metadata/attribution.json) are damaged: ${S}. Nothing was imported, so that no credit is lost.`);
  if (e.byteLength > tc)
    throw o(h("too large"));
  let r;
  try {
    r = JSON.parse(new TextDecoder("utf-8", { fatal: !0 }).decode(e));
  } catch {
    throw o(h("not readable JSON"));
  }
  if (!Br(r) || r.format !== "brickwright-model-attribution")
    return;
  if (r.version !== 1 || !Array.isArray(r.records) || !r.records.length || r.records.length > 1e3)
    throw o(h("unknown version or no records"));
  let s;
  try {
    const S = r.records.map((w) => Br(w) ? w.id : void 0);
    zl({ version: xr, nodes: { body: { provenance: S } }, provenance: { version: 1, records: r.records } }), s = structuredClone(r.records);
  } catch (S) {
    throw o(S instanceof Error ? S.message.slice(0, 300) : String(S));
  }
  const i = [];
  for (const { asset: S } of s) {
    const w = ms(S.licence.spdx, S.title, { nonCommercial: !0 });
    w.nonCommercial && i.push(`${S.title} (${w.id})`), S.licence.review = "declared", S.licence.reviewer = "Stated by the imported 3MF; not verified again";
  }
  if (i.length && !n.nonCommercial)
    throw new ps([...new Set(i)], "import");
  const a = new Set(s.map((S) => S.id)), c = [...a], f = Br(r.output) ? r.output : {}, b = f.sha256 !== t, g = /* @__PURE__ */ new Map();
  let M = !b && Array.isArray(r.objects);
  if (M)
    for (const S of r.objects) {
      if (!Br(S) || !Number.isSafeInteger(S.object) || !Array.isArray(S.provenanceIds) || !S.provenanceIds.every((w) => typeof w == "string" && a.has(w))) {
        M = !1;
        break;
      }
      g.set(String(S.object), [...new Set(S.provenanceIds)]);
    }
  return { records: s, changed: b, recordsOf: (S) => M ? g.get(S) ?? c : c };
}
function Cf(e) {
  e = e.filter((s) => !s.reference && !s.hole);
  const t = e.reduce((s, i) => s + i.indices.length / 3, 0);
  if (!t)
    throw new Error(h("The design has no solid triangles to export"));
  const n = new Uint8Array(84 + t * 50), o = new DataView(n.buffer);
  n.set(new TextEncoder().encode("Brickwright CAD | millimetres")), o.setUint32(80, t, !0);
  let r = 84;
  for (const s of e)
    for (let i = 0; i < s.indices.length; i += 3) {
      const a = [0, 1, 2].map((M) => Array.from(s.positions.subarray(s.indices[i + M] * 3, s.indices[i + M] * 3 + 3))), c = a[1].map((M, S) => M - a[0][S]), f = a[2].map((M, S) => M - a[0][S]), b = [c[1] * f[2] - c[2] * f[1], c[2] * f[0] - c[0] * f[2], c[0] * f[1] - c[1] * f[0]], g = Math.hypot(...b) || 1;
      [...b.map((M) => M / g), ...a.flat()].forEach((M, S) => o.setFloat32(r + S * 4, M, !0)), r += 50;
    }
  return n;
}
function nc(e) {
  if (e.byteLength > 16 * 1024 * 1024)
    throw new Error(h("STL exceeds 16 MiB"));
  const t = new DataView(e.buffer, e.byteOffset, e.byteLength), n = [], o = e.length >= 84 ? t.getUint32(80, !0) : 0;
  if (o && e.length === 84 + o * 50)
    for (let s = 0; s < o; s++)
      for (let i = 0; i < 9; i++)
        n.push(t.getFloat32(84 + s * 50 + 12 + i * 4, !0));
  else {
    const s = new TextDecoder().decode(e);
    if (!/^\s*solid\b/i.test(s) || !/endsolid/i.test(s))
      throw new Error(h("Not a valid binary or ASCII STL"));
    const i = [...s.matchAll(/\bvertex\s+([^\s]+)\s+([^\s]+)\s+([^\s]+)/gi)];
    for (const a of i)
      n.push(Number(a[1]), Number(a[2]), Number(a[3]));
  }
  if (n.length < 36 || n.length % 9 || n.length > 75e4 || n.some((s) => !Number.isFinite(s) || Math.abs(s) > 1e6))
    throw new Error(h("STL has invalid or excessive triangle data"));
  const r = rc(n);
  return { positions: n, indices: Array.from({ length: n.length / 3 }, (s, i) => i), ...r ? { reoriented: r } : {} };
}
function rc(e) {
  const t = e.length / 9, n = (D) => `${e[3 * D]},${e[3 * D + 1]},${e[3 * D + 2]}`, o = /* @__PURE__ */ new Map(), r = (D) => {
    const T = n(D);
    let K = o.get(T);
    return K === void 0 && (K = o.size, o.set(T, K)), K;
  }, s = Array.from({ length: t }, (D, T) => [r(3 * T), r(3 * T + 1), r(3 * T + 2)]), i = Array.from({ length: o.size }, (D, T) => T), a = (D) => {
    for (; i[D] !== D; )
      D = i[D] = i[i[D]];
    return D;
  };
  for (const [D, T, K] of s)
    i[a(T)] = a(D), i[a(K)] = a(D);
  const c = /* @__PURE__ */ new Map();
  if (s.forEach(([D], T) => {
    const K = a(D), J = c.get(K);
    J ? J.push(T) : c.set(K, [T]);
  }), c.size < 2)
    return 0;
  const f = (D, T) => [e[9 * D + 3 * T], e[9 * D + 3 * T + 1], e[9 * D + 3 * T + 2]], b = (D) => {
    const T = /* @__PURE__ */ new Map();
    for (const K of D)
      for (let J = 0; J < 3; J++) {
        const I = s[K][J], j = s[K][(J + 1) % 3], te = I < j ? `${I}|${j}` : `${j}|${I}`;
        T.set(te, (T.get(te) ?? 0) + 1);
      }
    return [...T.values()].every((K) => K === 2);
  }, g = (D) => {
    let T = 0;
    for (const K of D) {
      const [J, I, j] = [0, 1, 2].map((te) => f(K, te));
      T += J[0] * (I[1] * j[2] - I[2] * j[1]) - J[1] * (I[0] * j[2] - I[2] * j[0]) + J[2] * (I[0] * j[1] - I[1] * j[0]);
    }
    return T / 6;
  }, M = [0.8017837, 0.5345225, 0.2672612], S = (D, T) => {
    let K = 0;
    for (const J of T) {
      const [I, j, te] = [0, 1, 2].map((p) => f(J, p)), le = [j[0] - I[0], j[1] - I[1], j[2] - I[2]], H = [te[0] - I[0], te[1] - I[1], te[2] - I[2]], U = [M[1] * H[2] - M[2] * H[1], M[2] * H[0] - M[0] * H[2], M[0] * H[1] - M[1] * H[0]], V = le[0] * U[0] + le[1] * U[1] + le[2] * U[2];
      if (Math.abs(V) < 1e-12)
        continue;
      const oe = [D[0] - I[0], D[1] - I[1], D[2] - I[2]], se = (oe[0] * U[0] + oe[1] * U[1] + oe[2] * U[2]) / V;
      if (se < 0 || se > 1)
        continue;
      const de = [oe[1] * le[2] - oe[2] * le[1], oe[2] * le[0] - oe[0] * le[2], oe[0] * le[1] - oe[1] * le[0]], ce = (M[0] * de[0] + M[1] * de[1] + M[2] * de[2]) / V;
      ce < 0 || se + ce > 1 || (H[0] * de[0] + H[1] * de[1] + H[2] * de[2]) / V > 1e-9 && K++;
    }
    return K % 2 === 1;
  }, w = [...c.values()].filter(b);
  let _ = 0;
  for (const D of w) {
    const T = f(D[0], 0), K = w.filter((J) => J !== D && S(T, J)).length;
    if (g(D) > 0 != (K % 2 === 0)) {
      for (const J of D)
        for (let I = 0; I < 3; I++) {
          const j = 9 * J + 3 + I, te = 9 * J + 6 + I;
          [e[j], e[te]] = [e[te], e[j]];
        }
      _++;
    }
  }
  return _;
}
const zi = (e) => e.replace(/[<>&"']/g, (t) => ({ "<": "&lt;", ">": "&gt;", "&": "&amp;", '"': "&quot;", "'": "&apos;" })[t]), Ui = (e) => /^#[0-9a-f]{6}$/i.test(e) ? e.toUpperCase() : "#CCCCCC";
function oc(e, t = []) {
  if (e = e.filter((i) => !i.reference && !i.hole && i.indices.length > 0), !e.some((i) => i.indices.length))
    throw new Error(h("The design has no solid triangles to export"));
  const n = [...new Set(e.map((i) => Ui(i.color)))], r = `<basematerials id="1">${n.map((i) => `<base name="${i}" displaycolor="${i}"/>`).join("")}</basematerials>` + e.map((i, a) => `<object id="${a + 2}" type="model" name="${zi(i.name)}" pid="1" pindex="${n.indexOf(Ui(i.color))}"><mesh><vertices>${Array.from({ length: i.positions.length / 3 }, (c, f) => `<vertex x="${i.positions[f * 3]}" y="${i.positions[f * 3 + 1]}" z="${i.positions[f * 3 + 2]}"/>`).join("")}</vertices><triangles>${Array.from({ length: i.indices.length / 3 }, (c, f) => `<triangle v1="${i.indices[f * 3]}" v2="${i.indices[f * 3 + 1]}" v3="${i.indices[f * 3 + 2]}"/>`).join("")}</triangles></mesh></object>`).join(""), s = `<?xml version="1.0" encoding="UTF-8"?><model unit="millimeter" xml:lang="en-US" xmlns="http://schemas.microsoft.com/3dmanufacturing/core/2015/02">${t.map(([i, a]) => `<metadata name="${i}">${zi(a)}</metadata>`).join("")}<resources>${r}</resources><build>${e.map((i, a) => `<item objectid="${a + 2}"/>`).join("")}</build></model>`;
  return en(s);
}
const os = '<?xml version="1.0"?>', ss = "http://schemas.openxmlformats.org/package/2006/relationships";
function sc(e, t = "", n = {}) {
  return io({ "[Content_Types].xml": en(`${os}<Types xmlns="http://schemas.openxmlformats.org/package/2006/content-types"><Default Extension="rels" ContentType="application/vnd.openxmlformats-package.relationships+xml"/><Default Extension="model" ContentType="application/vnd.ms-package.3dmanufacturing-3dmodel+xml"/>${t}</Types>`), "_rels/.rels": en(`${os}<Relationships xmlns="${ss}"><Relationship Target="/3D/3dmodel.model" Id="rel0" Type="http://schemas.microsoft.com/3dmanufacturing/2013/01/3dmodel"/></Relationships>`), "3D/3dmodel.model": e, ...n });
}
function nh(e) {
  return sc(oc(e));
}
const is = Object.freeze({ credits: "Metadata/credits.txt", manifest: "Metadata/attribution.json" });
async function rh(e, t, n, o) {
  const r = [...new Set(n.records.map((M) => M.asset.author))].join("; "), s = [...new Set(n.records.map((M) => M.asset.licence.spdx))].join(", "), i = oc(t, [
    ["Title", e.title],
    ["Application", "CrispCAD"],
    ["Copyright", `Contains sources by: ${r}`],
    ["LicenseTerms", `Contains sources under ${s}. Full credits, licences and changes: ${is.credits} in this package.`]
  ]), a = await Ka(e, { filename: "3dmodel.model", format: "3mf", bytes: i, modificationNotes: o, rootIds: n.rootIds });
  a.objects = t.filter((M) => !M.reference && !M.hole && M.indices.length > 0).map((M, S) => ({ object: S + 2, provenanceIds: Ul(e, [M.id]).map((w) => w.id) }));
  const c = `${ss}/mustpreserve`, { credits: f, manifest: b } = is, g = sc(i, '<Default Extension="txt" ContentType="text/plain"/><Default Extension="json" ContentType="application/json"/>', {
    "3D/_rels/3dmodel.model.rels": en(`${os}<Relationships xmlns="${ss}"><Relationship Target="/${f}" Id="credits" Type="${c}"/><Relationship Target="/${b}" Id="attribution" Type="${c}"/></Relationships>`),
    [f]: en(Lu(a)),
    [b]: en(JSON.stringify(a, null, 2))
  });
  if (g.byteLength > 64 * 1024 * 1024)
    throw new Error(h("The 3MF with its attribution exceeds 64 MiB; no export was delivered."));
  return { bytes: g, sidecar: a };
}
async function oh(e, t, n, o) {
  const r = Cf(t), s = await Ka(e, { filename: n, format: "stl", bytes: r, modificationNotes: o }), i = en(JSON.stringify(s, null, 2));
  if (r.byteLength + i.byteLength > 64 * 1024 * 1024)
    throw new Error(h("STL and attribution exceed 64 MiB; no export was delivered."));
  const a = io({ [n]: r, [`${n}.attribution.json`]: i });
  if (a.byteLength > 64 * 1024 * 1024)
    throw new Error(h("STL and attribution exceed 64 MiB; no export was delivered."));
  return a;
}
const If = "brickwright-stl-quality/1", oo = 16 * 1024 * 1024, Xn = 83333, Po = "[+-]?(?:\\d+(?:\\.\\d*)?|\\.\\d+)(?:[eE][+-]?\\d+)?", jf = new RegExp(`^(${Po})\\s+(${Po})\\s+(${Po})$`);
function ic(e) {
  const t = new DataView(e.buffer, e.byteOffset, e.byteLength), n = e.length >= 84 ? t.getUint32(80, !0) : 0;
  if (n && e.length === 84 + n * 50) {
    if (n > Xn)
      throw new Error("Triangle analysis budget exceeded.");
    const c = [];
    for (let f = 0; f < n; f++)
      for (let b = 0; b < 12; b++) {
        const g = t.getFloat32(84 + f * 50 + b * 4, !0);
        if (!Number.isFinite(g))
          throw new Error("Non-finite STL data.");
        b >= 3 && c.push(g);
      }
    return c;
  }
  const r = new TextDecoder("utf-8", { fatal: !0 }).decode(e).split(/\r?\n/).map((c) => c.trim()).filter(Boolean);
  let s = 0;
  if (!/^solid(?:\s.*)?$/i.test(r[s++] ?? ""))
    throw new Error("Invalid STL header or binary length.");
  const i = [], a = (c) => {
    const f = r[s++] ?? "", b = c.exec(f), g = b && jf.exec(f.slice(b[0].length));
    if (!g)
      throw new Error("Invalid ASCII STL facet.");
    const M = g.slice(1).map(Number);
    if (!M.every(Number.isFinite))
      throw new Error("Non-finite STL data.");
    return M;
  };
  for (; /^facet\b/i.test(r[s] ?? ""); ) {
    if (i.length / 9 >= Xn)
      throw new Error("Triangle analysis budget exceeded.");
    if (a(/^facet\s+normal\s+/i), !/^outer\s+loop$/i.test(r[s++] ?? ""))
      throw new Error("Missing STL outer loop.");
    for (let c = 0; c < 3; c++)
      i.push(...a(/^vertex\s+/i));
    if (!/^endloop$/i.test(r[s++] ?? "") || !/^endfacet$/i.test(r[s++] ?? ""))
      throw new Error("Incomplete STL facet.");
  }
  if (!i.length || !/^endsolid(?:\s.*)?$/i.test(r[s++] ?? "") || s !== r.length)
    throw new Error("Incomplete STL or trailing data.");
  return i;
}
async function Of(e, t) {
  const n = Array.from(t.toMillimetresZUp), o = t.checkedOn, r = t.maxTriangles ?? Xn, s = t.maxExtentMm ?? 1e3, i = n[0] * (n[5] * n[10] - n[9] * n[6]) - n[4] * (n[1] * n[10] - n[9] * n[2]) + n[8] * (n[1] * n[6] - n[5] * n[2]);
  if (n.length !== 16 || !n.every(Number.isFinite) || n[3] !== 0 || n[7] !== 0 || n[11] !== 0 || n[15] !== 1 || !Number.isFinite(i) || i === 0)
    throw new Error("An invertible source-to-mm affine conversion is required.");
  if (!Number.isSafeInteger(r) || r < 1 || r > Xn || !Number.isFinite(s) || s <= 0)
    throw new Error("Invalid mesh admission limits.");
  if (!/^\d{4}-\d{2}-\d{2}$/.test(o) || !Number.isFinite(Date.parse(o)) || new Date(o).toISOString().slice(0, 10) !== o)
    throw new Error("A valid quality capture date is required.");
  if (e.byteLength > oo)
    throw new Error("STL exceeds the 16 MiB analysis budget.");
  const a = new Uint8Array(e), c = {
    fileSha256: await Zn(a),
    toolVersion: If,
    checkedOn: o,
    policy: { maxTriangles: r, maxExtentMm: s, toMillimetresZUp: n, maxAnalysisBytes: oo, maxAnalysisTriangles: Xn },
    checks: { parseable: "unchecked", closedPositiveVolume: "unchecked", withinSizeLimits: "unchecked", withinTriangleLimits: "unchecked" },
    diagnostics: []
  };
  let f;
  try {
    f = ic(a);
  } catch (J) {
    const I = J instanceof Error ? J.message : "STL parse failed.";
    return I.includes("budget exceeded") ? c.checks.withinTriangleLimits = "fail" : c.checks.parseable = "fail", c.diagnostics.push(I), c;
  }
  c.checks.parseable = "pass", c.triangles = f.length / 9, c.checks.withinTriangleLimits = c.triangles <= r ? "pass" : "fail";
  const b = [], g = /* @__PURE__ */ new Map(), M = [], S = [1 / 0, 1 / 0, 1 / 0], w = [-1 / 0, -1 / 0, -1 / 0];
  for (let J = 0; J < f.length; J += 3) {
    const [I, j, te] = f.slice(J, J + 3), le = [0, 1, 2].map((V) => n[V] * I + n[V + 4] * j + n[V + 8] * te + n[V + 12]);
    if (!le.every(Number.isFinite))
      return c.checks.withinSizeLimits = "fail", c.diagnostics.push("Conversion exceeds finite coordinate range."), c;
    for (let V = 0; V < 3; V++)
      S[V] = Math.min(S[V], le[V]), w[V] = Math.max(w[V], le[V]);
    const H = le.join(",");
    let U = g.get(H);
    U === void 0 && (U = b.length, g.set(H, U), b.push(le)), J % 9 === 0 && M.push([]), M[M.length - 1].push(U);
  }
  c.boundsMm = { min: S, max: w }, c.checks.withinSizeLimits = w.every((J, I) => J - S[I] <= s) ? "pass" : "fail";
  const _ = /* @__PURE__ */ new Map(), D = b.map(() => /* @__PURE__ */ new Map());
  let T = !0, K = 0;
  for (const J of M) {
    const [I, j, te] = J.map((U) => b[U].map((V, oe) => V - S[oe])), le = j.map((U, V) => U - I[V]), H = te.map((U, V) => U - I[V]);
    Math.hypot(le[1] * H[2] - le[2] * H[1], le[2] * H[0] - le[0] * H[2], le[0] * H[1] - le[1] * H[0]) === 0 && (T = !1), K += (I[0] * (j[1] * te[2] - j[2] * te[1]) + I[1] * (j[2] * te[0] - j[0] * te[2]) + I[2] * (j[0] * te[1] - j[1] * te[0])) / 6;
    for (let U = 0; U < 3; U++) {
      const V = J[U], oe = J[(U + 1) % 3], se = J[(U + 2) % 3], de = V < oe ? `${V},${oe}` : `${oe},${V}`, ce = _.get(de) ?? { count: 0, direction: 0 };
      ce.count++, ce.direction += V < oe ? 1 : -1, _.set(de, ce);
      for (const [p, m] of [[oe, se], [se, oe]]) {
        const y = D[V].get(p) ?? [];
        y.push(m), D[V].set(p, y);
      }
    }
  }
  [..._.values()].some((J) => J.count !== 2 || J.direction !== 0) && (T = !1);
  for (const J of D) {
    if ([...J.values()].some((te) => te.length !== 2)) {
      T = !1;
      break;
    }
    const I = /* @__PURE__ */ new Set(), j = [J.keys().next().value];
    for (; j.length; ) {
      const te = j.pop();
      I.has(te) || (I.add(te), j.push(...J.get(te)));
    }
    if (I.size !== J.size) {
      T = !1;
      break;
    }
  }
  return c.signedVolumeMm3 = K, c.checks.closedPositiveVolume = T && Number.isFinite(K) && K > 0 ? "pass" : "fail", c.checks.closedPositiveVolume === "fail" && c.diagnostics.push("Mesh must have nondegenerate, consistently oriented closed manifold topology and positive signed volume."), Object.values(c.checks).every((J) => J !== "unchecked") && (c.quality = {
    fileSha256: c.fileSha256,
    toolVersion: c.toolVersion,
    checkedOn: c.checkedOn,
    screeningPolicy: structuredClone(c.policy),
    parseable: !0,
    closedPositiveVolume: c.checks.closedPositiveVolume === "pass",
    withinSizeLimits: c.checks.withinSizeLimits === "pass",
    withinTriangleLimits: c.checks.withinTriangleLimits === "pass"
  }), c;
}
async function sh(e, t, n, o, r) {
  r.signal?.throwIfAborted();
  const s = r.signal, i = e.state, a = va(t);
  if (!a.valid)
    throw new Error(`Invalid model library catalogue: ${a.errors.join(" ")}`);
  const c = a.catalogue.assets.find((se) => se.id === n.assetId);
  if (!c)
    throw new Error("Unknown model library asset.");
  const f = n.file, b = f === "original" ? c.original : f && typeof f == "object" && Number.isInteger(f.derivative) && f.derivative >= 0 ? c.derivatives[f.derivative] : void 0;
  if (!b || b.format !== "stl")
    throw new Error("Select one original or derivative STL file.");
  if (b.bytes > oo || o.byteLength > oo)
    throw new Error("STL exceeds the 16 MiB analysis budget.");
  if (o.byteLength !== b.bytes)
    throw new Error("Model library file size or SHA-256 mismatch.");
  const g = c.quality, M = g?.screeningPolicy;
  if (!g || g.fileSha256 !== b.sha256 || !g.parseable || !g.closedPositiveVolume || !g.withinSizeLimits || !g.withinTriangleLimits || !M)
    throw new Error("Selected STL requires passing curated quality and a reproducible screening policy.");
  if (o.byteLength > M.maxAnalysisBytes)
    throw new Error("STL exceeds its curated analysis byte budget.");
  const S = Array.from(r.toMillimetresZUp);
  if (JSON.stringify(S) !== JSON.stringify(M.toMillimetresZUp))
    throw new Error("Selected STL conversion must match its curated screening policy.");
  const w = r.checkedOn, _ = r.modificationNotes, D = r.evaluate;
  if (typeof _ != "string" || !_.trim() || _.length > 4096 || /[\u0000-\u001f]/.test(_))
    throw new Error("Explicit incorporation modification notes are required.");
  const T = r.maxTriangles ?? Math.min(M.maxTriangles, M.maxAnalysisTriangles, Xn), K = r.maxExtentMm ?? M.maxExtentMm;
  if (T > M.maxTriangles || K > M.maxExtentMm)
    throw new Error("Insertion limits cannot relax the curated screening policy.");
  const J = new Uint8Array(o);
  if (await Zn(J) !== b.sha256)
    throw new Error("Model library file size or SHA-256 mismatch.");
  const I = await Of(J, { toMillimetresZUp: S, checkedOn: w, maxTriangles: T, maxExtentMm: K });
  if (!Object.values(I.checks).every((se) => se === "pass"))
    throw new Error(`Selected STL failed fresh quality screening. ${I.diagnostics.join(" ")}`);
  s?.throwIfAborted();
  const j = ic(J), te = [];
  for (let se = 0; se < j.length; se += 3) {
    const [de, ce, p] = j.slice(se, se + 3);
    for (let m = 0; m < 3; m++)
      te.push(S[m] * de + S[m + 4] * ce + S[m + 8] * p + S[m + 12]);
  }
  const le = $e(), H = $e(), U = { format: "brickwright-cad", id: $e(), version: 5, title: c.title, units: "mm", roots: [le], nodes: {
    [le]: {
      id: le,
      kind: "mesh",
      name: c.title,
      color: "#eea52b",
      transform: at(),
      positions: te,
      indices: Array.from({ length: te.length / 3 }, (se, de) => de),
      provenance: [H]
    }
  }, provenance: { version: 1, records: [{ id: H, asset: c, selectedFile: b, modificationNotes: _ }] } }, V = ao(i.document);
  try {
    V.insert(U, [0, 0, 0], { label: "Insert library model" });
    const de = (await D(V.state.document)).bodies.find((ce) => ce.id === V.state.selection[0]);
    if (!de || !Number.isFinite(de.volume) || de.volume <= 0 || !de.indices.length || !de.positions.every(Number.isFinite))
      throw new Error("Selected STL did not produce a finite positive-volume kernel body.");
  } finally {
    V.dispose();
  }
  s?.throwIfAborted();
  const oe = e.state;
  if (oe.document !== i.document || oe.revision !== i.revision)
    throw new Error("Project changed during model library insertion; retry against the current revision.");
  return e.insert(U, [0, 0, 0], { label: "Insert library model" }), I;
}
async function ih(e, t, n, o, r) {
  r.signal?.throwIfAborted();
  const s = e.state, i = r.signal, a = r.evaluate, c = r.modificationNotes;
  if (typeof c != "string" || !c.trim() || c.length > 4096 || /[\u0000-\u001f]/.test(c))
    throw new Error("Explicit incorporation modification notes are required.");
  const f = va(t);
  if (!f.valid)
    throw new Error(`Invalid model library catalogue: ${f.errors.join(" ")}`);
  const b = f.catalogue.assets.find((U) => U.id === n.assetId);
  if (!b)
    throw new Error("Unknown model library asset.");
  const g = n.file === "original" ? b.original : n.file === "editableSource" ? b.editableSource : void 0;
  if (!g?.path || !["cad-script", "openscad", "jscad"].includes(g.format))
    throw new Error("Select a local editable CAD Script, supported OpenSCAD or JSCAD source.");
  if (g.bytes > 32768 || o.byteLength !== g.bytes)
    throw new Error("Source exceeds 32 KiB or file size mismatch.");
  if (JSON.stringify(b.conversion.toMillimetresZUp) !== JSON.stringify([1, 0, 0, 0, 0, 1, 0, 0, 0, 0, 1, 0, 0, 0, 0, 1]) || b.conversion.sourceUnits !== "mm" || b.conversion.sourceUpAxis !== "Z")
    throw new Error("Editable source requires millimetres/Z-up identity conversion.");
  const M = o.slice();
  if (await Zn(M) !== g.sha256)
    throw new Error("Model library file size or SHA-256 mismatch.");
  const S = new TextDecoder("utf-8", { fatal: !0, ignoreBOM: !0 }).decode(M), w = g.format === "jscad" ? Fu(S) : void 0, _ = b.sourceBundle, D = _?.dependencies.map((U) => {
    const V = r.sourceFiles?.get(U.file.path);
    if (!V || V.byteLength !== U.file.bytes)
      throw new Error("OpenSCAD dependency is not available offline or its size differs.");
    return { path: U.path, source: new TextDecoder("utf-8", { fatal: !0, ignoreBOM: !0 }).decode(V.slice()), sha256: U.file.sha256 };
  }), T = _ ? await Vl({ version: 1, rootPath: _.rootPath, files: [{ path: _.rootPath, source: S, sha256: g.sha256 }, ...D] }) : void 0;
  i?.throwIfAborted();
  const K = T ? T.program : w ? w.program : g.format === "openscad" ? Jl(S) : { version: 1, language: "brickwright-cad-script", source: S, parameters: {} }, J = g.format === "openscad" ? ql(K) : w?.warnings ?? [], I = c + (g.format === "openscad" ? " OpenSCAD translated to editable CAD Script by the supported subset importer." : w ? ` JSCAD converted by the bounded subset interpreter to an editable CAD Script evaluated snapshot with default parameters ${JSON.stringify(w.parameters)}. Original JavaScript parameter definitions are not retained in the code node; no collision qualification.` : "") + (J.length ? " " + J.join(" ") : "");
  if (I.length > 4096)
    throw new Error("Incorporation modification notes exceed the provenance limit after recording source conversion.");
  Gt(K);
  const j = $e(), te = $e(), le = { format: "brickwright-cad", id: $e(), version: 5, title: b.title, units: "mm", roots: [j], nodes: {
    [j]: { id: j, kind: "code", program: K, name: b.title, color: "#76b7ce", transform: at(), provenance: [te] }
  }, provenance: { version: 1, records: [{ id: te, asset: b, selectedFile: g, modificationNotes: I }] } }, H = ao(s.document);
  try {
    H.insert(le, [0, 0, 0], { label: "Insert library source" }), i?.throwIfAborted();
    const V = (await a(H.state.document)).bodies.find((oe) => oe.id === H.state.selection[0]);
    if (!V || !Number.isFinite(V.volume) || V.volume <= 0 || !V.indices.length || !V.positions.every(Number.isFinite))
      throw new Error("Selected source did not produce a finite positive-volume kernel body.");
  } finally {
    H.dispose();
  }
  if (i?.throwIfAborted(), e.state.document !== s.document || e.state.revision !== s.revision)
    throw new Error("Project changed during model library insertion; retry against the current revision.");
  e.insert(le, [0, 0, 0], { label: "Insert library source" });
}
async function Df(e, t, n, o = {}) {
  if (n.id !== t.id)
    throw new Error(h("Catalog entry and model differ"));
  const r = $f(n, o.preset, o.values), s = await vf(n, r), i = Sf(e, t, n), a = Object.entries(r).filter(([b, g]) => n.params.find((M) => M.name === b)?.default !== g), c = [
    `Converted at ${a.length ? `parameters ${JSON.stringify(Object.fromEntries(a))}` : "the default parameters"}${o.preset ? ` (preset ${o.preset})` : ""} into ${s.parts.length} CAD Script code bod${s.parts.length === 1 ? "y" : "ies"}.`,
    s.skippedParts.length ? `Parts over CAD Script limits left out: ${s.skippedParts.map((b) => b.name).join(", ")}.` : "",
    o.notes?.trim() ?? ""
  ].filter(Boolean).join(" ").replace(/[\u0000-\u001f]/g, " ").slice(0, 4e3);
  return { fragment: Af(s, t.title, { provenance: { asset: i, selectedFile: i.original, modificationNotes: c } }), skipped: s.skippedParts, values: r };
}
async function ah(e, t, n, o, r) {
  r.signal?.throwIfAborted();
  const s = e.state, { fragment: i, skipped: a, values: c } = await Df(t, n, o, r), f = ao(s.document);
  try {
    f.insert(i, [0, 0, 0], { label: "Insert catalog model" }), r.signal?.throwIfAborted();
    const b = new Set(f.state.selection), M = (await r.evaluate(f.state.document)).bodies.filter((S) => b.has(S.id));
    if (M.length !== i.roots.length || M.some((S) => !Number.isFinite(S.volume) || S.volume <= 0 || !S.indices.length))
      throw new Error(h("The catalog model did not produce a finite positive-volume body for every part."));
  } finally {
    f.dispose();
  }
  if (r.signal?.throwIfAborted(), e.state.document !== s.document || e.state.revision !== s.revision)
    throw new Error(h("Project changed during model library insertion; retry against the current revision."));
  return e.insert(i, [0, 0, 0], { label: "Insert catalog model" }), { ids: [...e.state.selection], parts: i.roots.length, skipped: a, values: c };
}
const Tf = ["iso", "top", "front", "right", "back", "left", "bottom"], Nf = {
  iso: { eye: [1, -1, 0.8], up: [0, 0, 1] },
  top: { eye: [0, 0, 1], up: [0, 1, 0] },
  bottom: { eye: [0, 0, -1], up: [0, -1, 0] },
  front: { eye: [0, -1, 0], up: [0, 0, 1] },
  back: { eye: [0, 1, 0], up: [0, 0, 1] },
  right: { eye: [1, 0, 0], up: [0, 0, 1] },
  left: { eye: [-1, 0, 0], up: [0, 0, 1] }
}, zr = (e) => {
  const t = Math.hypot(...e);
  return e.map((n) => n / t);
}, Ro = (e, t) => [e[1] * t[2] - e[2] * t[1], e[2] * t[0] - e[0] * t[2], e[0] * t[1] - e[1] * t[0]], Sn = (e, t) => e[0] * t[0] + e[1] * t[1] + e[2] * t[2];
function Pf(e) {
  const t = /^#?([0-9a-f]{6})$/i.exec(e), n = t ? parseInt(t[1], 16) : 10135476;
  return [n >> 16 & 255, n >> 8 & 255, n & 255];
}
let Lo;
function Rf(e) {
  Lo ?? (Lo = Uint32Array.from({ length: 256 }, (n, o) => {
    let r = o;
    for (let s = 0; s < 8; s++)
      r = r & 1 ? 3988292384 ^ r >>> 1 : r >>> 1;
    return r >>> 0;
  }));
  let t = 4294967295;
  for (const n of e)
    t = Lo[(t ^ n) & 255] ^ t >>> 8;
  return (t ^ 4294967295) >>> 0;
}
function Vi(e, t, n) {
  const o = new Uint8Array((e * 4 + 1) * t);
  for (let b = 0; b < t; b++)
    o[b * (e * 4 + 1)] = 0, o.set(n.subarray(b * e * 4, (b + 1) * e * 4), b * (e * 4 + 1) + 1);
  const r = (b, g) => {
    const M = new Uint8Array(12 + g.length), S = new DataView(M.buffer);
    return S.setUint32(0, g.length), M.set(new TextEncoder().encode(b), 4), M.set(g, 8), S.setUint32(8 + g.length, Rf(M.subarray(4, 8 + g.length))), M;
  }, s = new Uint8Array(13), i = new DataView(s.buffer);
  i.setUint32(0, e), i.setUint32(4, t), s.set([8, 6, 0, 0, 0], 8);
  const a = [new Uint8Array([137, 80, 78, 71, 13, 10, 26, 10]), r("IHDR", s), r("IDAT", Yl(o)), r("IEND", new Uint8Array())], c = new Uint8Array(a.reduce((b, g) => b + g.length, 0));
  let f = 0;
  for (const b of a)
    c.set(b, f), f += b.length;
  return c;
}
function ch(e, t = "iso", n = 512) {
  if (!Tf.includes(t))
    throw new RangeError("Unknown render view");
  if (!Number.isInteger(n) || n < 64 || n > 1024)
    throw new RangeError("Render size must be an integer from 64 to 1024");
  const { eye: o, up: r } = Nf[t], s = zr(o), i = zr(Ro(r, s)), a = Ro(s, i), c = zr([0.4, -0.6, 1]), f = e.filter((I) => !I.hole && I.indices.length);
  let b = 1 / 0, g = -1 / 0, M = 1 / 0, S = -1 / 0;
  for (const I of f)
    for (let j = 0; j < I.positions.length; j += 3) {
      const te = [I.positions[j], I.positions[j + 1], I.positions[j + 2]], le = Sn(te, i), H = Sn(te, a);
      b = Math.min(b, le), g = Math.max(g, le), M = Math.min(M, H), S = Math.max(S, H);
    }
  const w = new Uint8Array(n * n * 4), _ = new Float64Array(n * n).fill(-1 / 0);
  for (let I = 0; I < n * n; I++)
    w.set([238, 242, 247, 255], I * 4);
  if (!f.length)
    return Vi(n, n, w);
  const D = Math.max(g - b, S - M, 1e-9), T = n * 0.9 / D, K = (b + g) / 2, J = (M + S) / 2;
  for (const I of f) {
    const j = I.reference ? [150, 150, 150] : Pf(I.color), te = I.positions, le = I.indices;
    for (let H = 0; H < le.length; H += 3) {
      const U = [le[H], le[H + 1], le[H + 2]].map(($) => [te[$ * 3], te[$ * 3 + 1], te[$ * 3 + 2]]), V = zr(Ro(U[1].map(($, N) => $ - U[0][N]), U[2].map(($, N) => $ - U[0][N])));
      if (!V.every(Number.isFinite) || Sn(V, s) <= 0)
        continue;
      const oe = 0.35 + 0.65 * Math.max(0, Sn(V, c)), se = j.map(($) => Math.min(255, Math.round($ * oe))), de = U.map(($) => [n / 2 + (Sn($, i) - K) * T, n / 2 - (Sn($, a) - J) * T, Sn($, s)]), ce = Math.max(0, Math.floor(Math.min(de[0][0], de[1][0], de[2][0]))), p = Math.min(n - 1, Math.ceil(Math.max(de[0][0], de[1][0], de[2][0]))), m = Math.max(0, Math.floor(Math.min(de[0][1], de[1][1], de[2][1]))), y = Math.min(n - 1, Math.ceil(Math.max(de[0][1], de[1][1], de[2][1]))), d = (de[1][0] - de[0][0]) * (de[2][1] - de[0][1]) - (de[2][0] - de[0][0]) * (de[1][1] - de[0][1]);
      if (!(Math.abs(d) < 1e-12))
        for (let $ = m; $ <= y; $++)
          for (let N = ce; N <= p; N++) {
            const z = N + 0.5, Z = $ + 0.5, q = ((de[1][0] - z) * (de[2][1] - Z) - (de[2][0] - z) * (de[1][1] - Z)) / d, ue = ((de[2][0] - z) * (de[0][1] - Z) - (de[0][0] - z) * (de[2][1] - Z)) / d, W = 1 - q - ue;
            if (q < -1e-9 || ue < -1e-9 || W < -1e-9)
              continue;
            const ie = q * de[0][2] + ue * de[1][2] + W * de[2][2], re = $ * n + N;
            ie <= _[re] || (_[re] = ie, w.set([se[0], se[1], se[2], 255], re * 4));
          }
    }
  }
  return Vi(n, n, w);
}
const Lf = 5e-3;
function _f({ positions: e, indices: t }) {
  const n = /* @__PURE__ */ new Map(), o = new Int32Array(e.length / 3);
  for (let a = 0; a < o.length; a++) {
    const c = `${e[3 * a]},${e[3 * a + 1]},${e[3 * a + 2]}`;
    let f = n.get(c);
    f === void 0 && (f = n.size, n.set(c, f)), o[a] = f;
  }
  const r = Int32Array.from({ length: n.size }, (a, c) => c), s = (a) => {
    for (; r[a] !== a; )
      r[a] = r[r[a]], a = r[a];
    return a;
  };
  for (let a = 0; a < t.length; a += 3) {
    const c = s(o[t[a]]);
    for (const f of [1, 2]) {
      const b = s(o[t[a + f]]);
      c !== b && (r[b] = c);
    }
  }
  const i = /* @__PURE__ */ new Set();
  for (let a = 0; a < t.length; a++)
    i.add(s(o[t[a]]));
  return i.size;
}
const Ff = { polygon: "polygon2d", circle: "circle2d", rectangle: "rectangle2d", text: "text2d" };
function as(e, t, n) {
  const o = Ff[e.kind];
  if (o && t.set(o, (t.get(o) ?? 0) + n), "profiles" in e)
    for (const r of e.profiles)
      as(r, t, n);
  else "profile" in e && as(e.profile, t, n);
}
function Hr(e, t = /* @__PURE__ */ new Map(), n = 1) {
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
      as(e.profile, t, n);
      break;
    case "repeat":
      Hr(e.shape, t, n * e.count);
      break;
    default:
      if ("shapes" in e)
        for (const r of e.shapes)
          Hr(r, t, n);
      else "shape" in e && Hr(e.shape, t, n);
  }
  return t;
}
const Ji = (e, t) => {
  const n = e.nodes[t];
  if (n?.kind === "code")
    try {
      return Hr(Gt(n.program).shape);
    } catch {
      return;
    }
};
function lh(e, t) {
  const n = (f) => new Map(f.bodies.map((b) => [b.id, { volume: b.volume, pieces: _f(b) }])), o = n(e), r = n(t), s = [], i = [], a = /* @__PURE__ */ new Set(), c = (f) => {
    a.has(f) || !t.document.nodes[f] || (a.add(f), ka(t.document.nodes[f]).forEach(c));
  };
  t.document.roots.forEach(c);
  for (const f of e.document.roots) {
    const b = e.document.nodes[f], g = o.get(f);
    if (!b)
      continue;
    const M = g?.volume ?? 0, S = g?.pieces ?? 0;
    if (!t.document.roots.includes(f)) {
      a.has(f) || s.push({ id: f, name: b.name, kind: "body", volumeBefore: M, piecesBefore: S });
      continue;
    }
    const w = r.get(f);
    if (!g || !w)
      continue;
    const _ = w.volume < g.volume * (1 - Lf), D = w.pieces < g.pieces;
    if (w.pieces > g.pieces && i.push({ id: f, name: t.document.nodes[f].name, piecesBefore: g.pieces, piecesAfter: w.pieces }), !_ && !D)
      continue;
    const T = Ji(e.document, f), K = Ji(t.document, f);
    if (T && K) {
      const J = [...T].filter(([I, j]) => (K.get(I) ?? 0) < j).map(([I, j]) => `${I} ${j} → ${K.get(I) ?? 0}`);
      J.length && s.push({ id: f, name: b.name, kind: "part", parts: J, volumeBefore: M, volumeAfter: w.volume, piecesBefore: S, piecesAfter: w.pieces });
    } else D && _ && s.push({ id: f, name: b.name, kind: "part", volumeBefore: M, volumeAfter: w.volume, piecesBefore: S, piecesAfter: w.pieces });
  }
  for (const f of t.document.roots)
    if (!e.document.roots.includes(f)) {
      const b = r.get(f);
      b && b.pieces > 1 && i.push({ id: f, name: t.document.nodes[f].name, piecesAfter: b.pieces });
    }
  return { losses: s, pieces: i };
}
function uh(e) {
  if (e.kind === "body")
    return h`${e.name} (${e.id}) is gone.`;
  const t = e.volumeAfter === void 0 ? "" : h` Volume ${e.volumeBefore.toFixed(1)} → ${e.volumeAfter.toFixed(1)} mm³.`, n = e.piecesAfter !== void 0 && e.piecesAfter !== e.piecesBefore ? h` Separate pieces ${e.piecesBefore} → ${e.piecesAfter}.` : "";
  return (e.parts?.length ? h`${e.name} (${e.id}) has fewer parts: ${e.parts.join(", ")}.` : h`${e.name} (${e.id}) has lost a piece.`) + t + n;
}
function fh(e) {
  return e.piecesBefore === void 0 ? h`${e.name} (${e.id}) consists of ${e.piecesAfter} separate pieces.` : h`${e.name} (${e.id}) now consists of ${e.piecesAfter} separate pieces (before: ${e.piecesBefore}).`;
}
const dh = ["obj", "ply", "3mf"], ac = 16 * 1024 * 1024, jn = 75e4, qi = 256, $s = (e, t, n) => "#" + [e, t, n].map((o) => Math.max(0, Math.min(255, Math.round(o))).toString(16).padStart(2, "0")).join("");
function vs(e, t) {
  const n = e.filter((r) => r.positions.length >= 9);
  if (!n.length)
    throw new Error(h`The ${t} file has no triangles.`);
  if (n.length > qi)
    throw new Error(h`The ${t} file has more than ${qi} objects.`);
  if (n.reduce((r, s) => r + s.positions.length, 0) > jn || n.some((r) => r.positions.some((s) => !Number.isFinite(s) || Math.abs(s) > 1e6)))
    throw new Error(h`The ${t} file has invalid or excessive triangle data.`);
  return n.map((r) => {
    const s = rc(r.positions);
    return { ...r, indices: Array.from({ length: r.positions.length / 3 }, (i, a) => a), ...s ? { reoriented: s } : {} };
  });
}
const Ss = (e, t) => {
  if (e.byteLength > ac)
    throw new Error(h`The ${t} file exceeds 16 MiB.`);
};
function cc(e, t, n = {}) {
  const o = /\.(obj|ply|3mf)$/i.exec(e)?.[1].toLowerCase();
  return o === "obj" ? Vf(t, n.mtl) : o === "ply" ? Yf(t) : o === "3mf" ? Zf(t) : void 0;
}
function hh(e, t, n = {}) {
  const o = e.replace(/^.*[\\/]/, "").replace(/\.(stl|obj|ply|3mf)$/i, "");
  let r;
  if (/\.stl$/i.test(e)) {
    if (t.byteLength > ac)
      throw new Error(h`The ${"STL"} file exceeds 16 MiB.`);
    const { positions: g, indices: M, reoriented: S } = nc(t);
    r = [{ name: o, positions: g, indices: M, ...S ? { reoriented: S } : {} }];
  } else
    r = cc(e, t, n);
  if (!r)
    return;
  const s = /\.3mf$/i.test(e) ? Bf(t, n) : void 0, i = /* @__PURE__ */ new Set(), a = wr(o), c = /* @__PURE__ */ new Set(), f = [];
  let b = 0;
  for (const g of r) {
    const M = $e(), S = (g.name.trim() || o).slice(0, 150);
    let w = S;
    for (let D = 2; c.has(w); D++)
      w = `${S} ${D}`;
    c.add(w), a.nodes[M] = { positions: g.positions, indices: g.indices, id: M, kind: "mesh", name: w, color: g.color ?? "#eea52b", transform: at() }, zf(g) || (Object.assign(a.nodes[M], { reference: !0, surface: !0 }), f.push(w), a.version = Math.max(a.version, 30));
    const _ = s?.recordsOf(g.objectId ?? "") ?? [];
    _.length && (a.nodes[M].provenance = [..._], _.forEach((D) => i.add(D))), a.roots.push(M), b += g.reoriented ?? 0;
  }
  return i.size && (a.version = xr, a.provenance = { version: 1, records: s.records.filter((g) => i.has(g.id)) }), { fragment: a, reoriented: b, ...f.length ? { open: f } : {}, ...i.size ? { attribution: { records: i.size, changed: s.changed } } : {} };
}
function Bf(e, t) {
  const n = is.manifest.toLowerCase(), o = "3d/3dmodel.model", r = (f) => f.replace(/^\/+/, "").toLowerCase(), s = (f) => {
    if (f > tc)
      throw new Error(h("The credits in this 3MF (Metadata/attribution.json) are too large to read. Nothing was imported, so that no credit is lost."));
    return !0;
  }, i = Sa(e, { filter: (f) => r(f.name) === o || r(f.name) === n && s(f.originalSize) }), a = (f) => Object.entries(i).find(([b]) => r(b) === f)?.[1], c = a(n);
  return c && Ef(c, gs(a(o) ?? new Uint8Array()), t);
}
function zf(e) {
  const t = Kl({ positions: new Float32Array(e.positions), indices: new Uint32Array(e.indices) });
  if (!Wl(t).watertight)
    return !1;
  const n = t.vertices, o = t.triangles;
  let r = 0;
  for (let s = 0; s < o.length; s += 3) {
    const i = o[s] * 3, a = o[s + 1] * 3, c = o[s + 2] * 3;
    r += n[i] * (n[a + 1] * n[c + 2] - n[a + 2] * n[c + 1]) - n[i + 1] * (n[a] * n[c + 2] - n[a + 2] * n[c]) + n[i + 2] * (n[a] * n[c + 1] - n[a + 1] * n[c]);
  }
  return r > 0;
}
function Uf(e) {
  const t = /* @__PURE__ */ new Map();
  let n;
  for (const o of e.split(/\r?\n/)) {
    const r = o.trim(), [s, ...i] = r.split(/\s+/);
    if (s === "newmtl")
      n = i.join(" ");
    else if (s === "Kd" && n !== void 0) {
      const [a, c, f] = i.map(Number);
      [a, c, f].every(Number.isFinite) && t.set(n, $s(a * 255, c * 255, f * 255));
    }
  }
  return t;
}
function Vf(e, t) {
  Ss(e, "OBJ");
  const n = new TextDecoder().decode(e), o = t ? Uf(t) : /* @__PURE__ */ new Map(), r = [], s = [], i = [];
  let a, c = "", f, b = !1;
  const g = () => (a || (a = { name: c, positions: [], indices: [] }, f && o.has(f) && (a.color = o.get(f)), i.push(a)), a), M = (S) => {
    const w = Number(S.split("/")[0]), _ = w < 0 ? r.length / 3 + w : w - 1;
    if (!Number.isInteger(w) || w === 0 || _ < 0 || _ >= r.length / 3)
      throw new Error(h("The OBJ file has a face that references a missing vertex."));
    return _;
  };
  for (const S of n.split(/\r?\n/)) {
    const w = S.replace(/#.*/, "").trim();
    if (!w)
      continue;
    const [_, ...D] = w.split(/\s+/);
    if (_ === "v") {
      const T = D.map(Number);
      if (T.length < 3 || T.slice(0, 3).some((K) => !Number.isFinite(K)))
        throw new Error(h("The OBJ file has an invalid vertex."));
      if (r.push(T[0], T[1], T[2]), s.push(T.length >= 6 && T.slice(3, 6).every(Number.isFinite) ? T.slice(3, 6) : void 0), r.length > jn * 4)
        throw new Error(h`The ${"OBJ"} file has invalid or excessive triangle data.`);
    } else if (_ === "o" || _ === "g") {
      const T = D.join(" ").trim();
      a && a.positions.length && (a = void 0), c = T, a && (a.name = T);
    } else if (_ === "usemtl")
      f = D.join(" "), a && a.positions.length && o.has(f) && a.color !== o.get(f) ? a = void 0 : a && !a.positions.length && o.has(f) && (a.color = o.get(f));
    else if (_ === "f") {
      const T = D.map(M);
      if (T.length < 3)
        continue;
      const K = g();
      b = !0;
      for (let J = 1; J + 1 < T.length; J++)
        for (const I of [T[0], T[J], T[J + 1]]) {
          K.positions.push(r[3 * I], r[3 * I + 1], r[3 * I + 2]);
          const j = s[I];
          j && (K.colorSum ?? (K.colorSum = [0, 0, 0]), K.colorCount = (K.colorCount ?? 0) + 1, j.forEach((te, le) => K.colorSum[le] += te));
        }
      if (K.positions.length > jn)
        throw new Error(h`The ${"OBJ"} file has invalid or excessive triangle data.`);
    }
  }
  if (!b)
    throw new Error(h`The ${"OBJ"} file has no triangles.`);
  return vs(i.map(({ colorSum: S, colorCount: w, ..._ }) => ({ ..._, ...!_.color && S && w ? { color: $s(...S.map((D) => D / w * 255)) } : {} })), "OBJ");
}
function Jf(e, t = "model.mtl") {
  if (e = e.filter((c) => !c.reference && !c.hole && c.indices.length > 0), !e.length)
    throw new Error(h("The design has no solid triangles to export"));
  const n = [...new Set(e.map((c) => (/^#[0-9a-f]{6}$/i.test(c.color) ? c.color : "#cccccc").toLowerCase()))], o = (c) => "color_" + c.slice(1), r = ["# CrispCAD OBJ, millimetres", `mtllib ${t}`];
  let s = 1;
  const i = (c) => String(+c.toPrecision(9));
  for (const c of e) {
    const f = (/^#[0-9a-f]{6}$/i.test(c.color) ? c.color : "#cccccc").toLowerCase();
    r.push(`o ${c.name.replace(/[\r\n]+/g, " ") || "Body"}`, `usemtl ${o(f)}`);
    for (let b = 0; b < c.positions.length; b += 3)
      r.push(`v ${i(c.positions[b])} ${i(c.positions[b + 1])} ${i(c.positions[b + 2])}`);
    for (let b = 0; b < c.indices.length; b += 3)
      r.push(`f ${c.indices[b] + s} ${c.indices[b + 1] + s} ${c.indices[b + 2] + s}`);
    s += c.positions.length / 3;
  }
  const a = ["# CrispCAD materials", ...n.flatMap((c) => {
    const [f, b, g] = [1, 3, 5].map((M) => parseInt(c.slice(M, M + 2), 16) / 255);
    return [`newmtl ${o(c)}`, `Kd ${+f.toFixed(6)} ${+b.toFixed(6)} ${+g.toFixed(6)}`, "Ka 0 0 0", "Ks 0 0 0", "d 1", "illum 1", ""];
  })];
  return { obj: r.join(`
`) + `
`, mtl: a.join(`
`) };
}
function ph(e, t, n = []) {
  const { obj: o, mtl: r } = Jf(e, `${t}.mtl`);
  return io({ [`${t}.obj`]: en(n.map((s) => `# ${s}
`).join("") + o), [`${t}.mtl`]: en(r) });
}
const cs = { char: 1, int8: 1, uchar: 1, uint8: 1, short: 2, int16: 2, ushort: 2, uint16: 2, int: 4, int32: 4, uint: 4, uint32: 4, float: 4, float32: 4, double: 8, float64: 8 }, qf = {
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
}, _o = (e) => Object.hasOwn(cs, e), $t = (e) => new Error(h`The PLY file cannot be read: ${e}`);
function Yf(e) {
  Ss(e, "PLY");
  const t = new TextDecoder("latin1").decode(e.subarray(0, Math.min(e.length, 1048576))), n = t.search(/^end_header[ \t]*\r?$/m);
  if (!/^﻿?ply\r?\n/.test(t) || n < 0)
    throw $t("no ply header");
  const o = t.indexOf(`
`, n) + 1;
  let r;
  const s = [];
  for (const oe of t.slice(0, o).split(/\r?\n/).map((se) => se.trim()).slice(1)) {
    if (!oe || oe === "end_header" || /^(comment|obj_info)\b/.test(oe))
      continue;
    const se = oe.split(/\s+/);
    if (se[0] === "format") {
      if (!["ascii", "binary_little_endian", "binary_big_endian"].includes(se[1]) || se[2] !== "1.0")
        throw $t(oe);
      r = se[1];
    } else if (se[0] === "element") {
      const de = Number(se[2]);
      if (se.length !== 3 || !Number.isSafeInteger(de) || de < 0)
        throw $t(oe);
      s.push({ name: se[1], count: de, properties: [] });
    } else if (se[0] === "property") {
      const de = s.at(-1);
      if (!de)
        throw $t(oe);
      if (se[1] === "list") {
        if (se.length !== 5 || !_o(se[2]) || !_o(se[3]))
          throw $t(oe);
        de.properties.push({ kind: "list", countType: se[2], itemType: se[3], name: se[4] });
      } else {
        if (se.length !== 3 || !_o(se[1]))
          throw $t(oe);
        de.properties.push({ kind: "scalar", type: se[1], name: se[2] });
      }
    } else
      throw $t(oe);
  }
  if (!r)
    throw $t("no format");
  const i = s.find((oe) => oe.name === "vertex"), a = s.find((oe) => oe.name === "face");
  if (!i?.count || !a?.count)
    throw $t(h("it needs vertex and face elements"));
  if (i.count * 3 > jn * 4)
    throw new Error(h`The ${"PLY"} file has invalid or excessive triangle data.`);
  const c = (oe) => i.properties.findIndex((se) => se.kind === "scalar" && se.name === oe), [f, b, g, M, S, w] = ["x", "y", "z", "red", "green", "blue"].map(c);
  if (f < 0 || b < 0 || g < 0)
    throw $t(h("vertices need x, y and z"));
  const _ = a.properties.findIndex((oe) => oe.kind === "list" && (oe.name === "vertex_indices" || oe.name === "vertex_index"));
  if (_ < 0)
    throw $t(h("faces need vertex_indices"));
  const D = r === "ascii" ? new TextDecoder().decode(e.subarray(o)).split(/\s+/).filter(Boolean) : void 0, T = new DataView(e.buffer, e.byteOffset, e.byteLength), K = r === "binary_little_endian";
  let J = 0, I = o;
  const j = (oe) => {
    let se;
    if (D) {
      if (J >= D.length)
        throw $t(h("the data ends early"));
      se = Number(D[J++]);
    } else {
      if (I + cs[oe] > T.byteLength)
        throw $t(h("the data ends early"));
      se = qf[oe](T, I, K), I += cs[oe];
    }
    if (!Number.isFinite(se))
      throw $t(h("a value is not a number"));
    return se;
  }, te = [], le = new Float64Array(i.count * 3), H = [0, 0, 0];
  let U = 0;
  const V = M >= 0 && i.properties[M].type.startsWith("float") ? 255 : 1;
  for (const oe of s)
    for (let se = 0; se < oe.count; se++) {
      const de = [];
      let ce;
      for (const [p, m] of oe.properties.entries()) {
        if (m.kind === "scalar") {
          de[p] = j(m.type);
          continue;
        }
        const y = j(m.countType);
        if (!Number.isSafeInteger(y) || y < 0 || y > 1e6)
          throw $t(h("a list has an invalid length"));
        const d = [];
        for (let $ = 0; $ < y; $++)
          d.push(j(m.itemType));
        oe === a && p === _ && (ce = d);
      }
      if (oe === i)
        le.set([de[f], de[b], de[g]], 3 * se), M >= 0 && S >= 0 && w >= 0 && (H[0] += de[M] * V, H[1] += de[S] * V, H[2] += de[w] * V, U++);
      else if (oe === a && ce) {
        if (ce.some((p) => !Number.isInteger(p) || p < 0 || p >= i.count))
          throw new Error(h("The PLY file has a face that references a missing vertex."));
        for (let p = 1; p + 1 < ce.length; p++)
          for (const m of [ce[0], ce[p], ce[p + 1]])
            te.push(le[3 * m], le[3 * m + 1], le[3 * m + 2]);
        if (te.length > jn)
          throw new Error(h`The ${"PLY"} file has invalid or excessive triangle data.`);
      }
    }
  return vs([{ name: "", positions: te, indices: [], ...U ? { color: $s(H[0] / U, H[1] / U, H[2] / U) } : {} }], "PLY");
}
const Kf = { micron: 1e-3, millimeter: 1, centimeter: 10, inch: 25.4, foot: 304.8, meter: 1e3 }, An = `(?:[^<>"']|"[^"<]*"|'[^'<]*')*`;
function ct(e, t) {
  for (const n of e.matchAll(/(?:^|\s)([^\s=]+)\s*=\s*(?:"([^"]*)"|'([^']*)')/g))
    if (n[1] === t)
      return n[2] ?? n[3];
}
const Wf = (e) => e.replace(/&lt;/g, "<").replace(/&gt;/g, ">").replace(/&quot;/g, '"').replace(/&apos;/g, "'").replace(/&amp;/g, "&");
function Fo(e) {
  if (e === void 0)
    return [1, 0, 0, 0, 0, 1, 0, 0, 0, 0, 1, 0];
  const t = e.trim().split(/\s+/).map(Number);
  if (t.length !== 12 || t.some((n) => !Number.isFinite(n)))
    throw new Error(h("The 3MF file has an invalid transform."));
  return [t[0], t[3], t[6], t[9], t[1], t[4], t[7], t[10], t[2], t[5], t[8], t[11]];
}
function Xf(e, t) {
  const n = new Array(12).fill(0);
  for (let o = 0; o < 3; o++) {
    for (let r = 0; r < 3; r++)
      n[o * 4 + r] = e[o * 4] * t[r] + e[o * 4 + 1] * t[4 + r] + e[o * 4 + 2] * t[8 + r];
    n[o * 4 + 3] = e[o * 4] * t[3] + e[o * 4 + 1] * t[7] + e[o * 4 + 2] * t[11] + e[o * 4 + 3];
  }
  return n;
}
const Yi = (e) => e[0] * (e[5] * e[10] - e[6] * e[9]) - e[1] * (e[4] * e[10] - e[6] * e[8]) + e[2] * (e[4] * e[9] - e[5] * e[8]), Hf = (e) => e && /^#[0-9a-f]{6}([0-9a-f]{2})?$/i.test(e) ? e.slice(0, 7).toLowerCase() : void 0;
function Zf(e) {
  Ss(e, "3MF");
  let t;
  try {
    t = Sa(e);
  } catch {
    throw new Error(h("The 3MF file is not a readable ZIP archive."));
  }
  const n = (w) => `/${w.replace(/^\/+/, "")}`.toLowerCase(), o = new Map(Object.keys(t).map((w) => [n(w), w])), r = (w) => {
    const _ = o.get(n(w));
    return _ === void 0 ? void 0 : new TextDecoder().decode(t[_]);
  };
  let s;
  const i = r("_rels/.rels");
  if (i)
    for (const w of i.matchAll(/<Relationship\b([^>]*)\/?>/gi)) {
      const _ = ct(w[1], "Target");
      if (_ && /3dmodel$/.test(ct(w[1], "Type") ?? "") && o.has(n(_))) {
        s = _;
        break;
      }
    }
  if (s ?? (s = o.has(n("3D/3dmodel.model")) ? "3D/3dmodel.model" : void 0), !s || r(s) === void 0)
    throw new Error(h("The 3MF file has no 3D model part."));
  const a = /* @__PURE__ */ new Map(), c = (w) => {
    const _ = a.get(n(w));
    if (_)
      return _;
    const D = r(w);
    if (D === void 0)
      throw new Error(h`The 3MF file is missing the model part ${w}.`);
    const T = new RegExp(`<model\\b(${An})>`, "i").exec(D)?.[1] ?? "", K = Kf[ct(T, "unit") ?? "millimeter"];
    if (K === void 0)
      throw new Error(h("The 3MF file uses an unsupported unit."));
    const J = [...T.matchAll(/(?:^|\s)xmlns:([A-Za-z_][\w.-]*)\s*=\s*"([^"]*)"/g)].find((U) => U[2] === "http://schemas.microsoft.com/3dmanufacturing/production/2015/06")?.[1], I = /* @__PURE__ */ new Map();
    for (const U of D.matchAll(new RegExp(`<(?:[\\w]+:)?(basematerials|colorgroup)\\b(${An})>([\\s\\S]*?)</(?:[\\w]+:)?\\1\\s*>`, "gi"))) {
      const V = ct(U[2], "id");
      V && I.set(V, [...U[3].matchAll(new RegExp(`<(?:[\\w]+:)?(?:base|color)\\b(${An})/?>`, "gi"))].map((oe) => Hf(ct(oe[1], "displaycolor") ?? ct(oe[1], "color")) ?? ""));
    }
    const j = (U, V) => U === void 0 ? void 0 : I.get(U)?.[Number(V ?? 0)] || void 0, te = /* @__PURE__ */ new Map();
    for (const U of D.matchAll(new RegExp(`<object\\b(${An})>([\\s\\S]*?)</object\\s*>`, "gi"))) {
      const V = ct(U[1], "id");
      if (!V)
        continue;
      const oe = { name: ct(U[1], "name") !== void 0 ? Wf(ct(U[1], "name")) : void 0, color: j(ct(U[1], "pid"), ct(U[1], "pindex")) }, se = /<mesh\b[^>]*>([\s\S]*?)<\/mesh\s*>/i.exec(U[2])?.[1];
      if (se !== void 0) {
        const de = [];
        for (const m of se.matchAll(/<vertex\b([^>]*)\/?\s*>/gi))
          de.push(...["x", "y", "z"].map((y) => Number(ct(m[1], y))));
        if (de.some((m) => !Number.isFinite(m)))
          throw new Error(h("The 3MF file has invalid vertex coordinates."));
        const ce = [], p = [];
        for (const m of se.matchAll(/<triangle\b([^>]*)\/?\s*>/gi)) {
          const y = ["v1", "v2", "v3"].map((d) => Number(ct(m[1], d)));
          if (y.some((d) => !Number.isInteger(d) || d < 0 || d >= de.length / 3))
            throw new Error(h("The 3MF file has a triangle that references a missing vertex."));
          if (ce.push(y), p.push(j(ct(m[1], "pid") ?? ct(U[1], "pid"), ct(m[1], "p1"))), ce.length * 9 > jn)
            throw new Error(h`The ${"3MF"} file has invalid or excessive triangle data.`);
        }
        oe.mesh = { vertices: de, triangles: ce, colors: p };
      } else {
        const de = /<components\b[^>]*>([\s\S]*?)<\/components\s*>/i.exec(U[2])?.[1] ?? "";
        oe.components = [...de.matchAll(new RegExp(`<component\\b(${An})>`, "gi"))].map((ce) => ({ objectId: ct(ce[1], "objectid") ?? "", ...J && ct(ce[1], `${J}:path`) ? { path: ct(ce[1], `${J}:path`) } : {}, transform: Fo(ct(ce[1], "transform")) }));
      }
      te.set(V, oe);
    }
    const le = new RegExp(`<build\\b${An}(?:/\\s*>|>([\\s\\S]*?)</build\\s*>)`, "i").exec(D), H = { unit: K, objects: te, ...le ? { build: le[1] ?? "" } : {}, ...J ? { pathAttribute: `${J}:path` } : {} };
    return a.set(n(w), H), H;
  }, f = c(s), b = [];
  let g = 0;
  const M = (w, _, D, T, K) => {
    if (K > 64)
      throw new Error(h("The 3MF file nests components too deeply."));
    const J = _ ? c(_) : f, I = J.objects.get(w);
    if (!I)
      throw new Error(h`The 3MF file references a missing object ${w}.`);
    if (T.color ?? (T.color = I.color), I.components) {
      for (const H of I.components)
        M(H.objectId, H.path ?? _, Xf(D, H.transform), T, K + 1);
      return;
    }
    const j = I.mesh, te = Yi(D) < 0, le = f.unit;
    if (Yi(D) === 0)
      throw new Error(h("The 3MF file has an invalid transform."));
    if (T.color ?? (T.color = j.colors.find(Boolean)), g += j.triangles.length, g * 9 > jn)
      throw new Error(h`The ${"3MF"} file has invalid or excessive triangle data.`);
    for (const [H, U, V] of j.triangles)
      for (const oe of te ? [H, V, U] : [H, U, V]) {
        const se = j.vertices[3 * oe], de = j.vertices[3 * oe + 1], ce = j.vertices[3 * oe + 2];
        T.positions.push((D[0] * se + D[1] * de + D[2] * ce + D[3]) * le, (D[4] * se + D[5] * de + D[6] * ce + D[7]) * le, (D[8] * se + D[9] * de + D[10] * ce + D[11]) * le);
      }
  }, S = f.build !== void 0 ? [...f.build.matchAll(new RegExp(`<item\\b(${An})>`, "gi"))].map((w) => ({ objectId: ct(w[1], "objectid") ?? "", path: f.pathAttribute ? ct(w[1], f.pathAttribute) : void 0, transform: Fo(ct(w[1], "transform")) })) : [...f.objects.keys()].map((w) => ({ objectId: w, path: void 0, transform: Fo(void 0) }));
  for (const w of S) {
    const D = { name: (w.path ? c(w.path) : f).objects.get(w.objectId)?.name?.trim() || h`Object ${w.objectId}`, positions: [], indices: [], ...w.path ? {} : { objectId: w.objectId } };
    M(w.objectId, w.path, w.transform, D, 0), b.push(D);
  }
  return vs(b, "3MF");
}
const bt = 1e-3, Gf = 1e-3, Bn = 1e-6, Ki = 1e-9, Bo = 1e-12, Qf = 1e-6, zo = 1e-9, vt = (e) => e.replace(/[<>&"']/g, (t) => ({ "<": "&lt;", ">": "&gt;", "&": "&amp;", '"': "&quot;", "'": "&apos;" })[t]), Ur = (e, t) => {
  const o = e.trim().replace(/[^a-zA-Z0-9_-]+/g, "_").replace(/^_+|_+$/g, "") || t;
  return /^[a-zA-Z_]/.test(o) ? o : `_${o}`;
}, it = (e) => {
  const t = Math.abs(e) < 1e-12 ? 0 : e;
  return Number(t.toFixed(9)).toString();
}, fr = (e) => `${it(e[0])} ${it(e[1])} ${it(e[2])}`;
function ed(e) {
  const t = /^#([0-9a-f]{2})([0-9a-f]{2})([0-9a-f]{2})$/i.exec(e.trim());
  return t ? `${it(parseInt(t[1], 16) / 255)} ${it(parseInt(t[2], 16) / 255)} ${it(parseInt(t[3], 16) / 255)} 1` : "0.8 0.8 0.8 1";
}
function td(e, t) {
  const n = e.indices.length / 3, o = new Uint8Array(84 + n * 50), r = new DataView(o.buffer);
  o.set(new TextEncoder().encode("CrispCAD URDF | metres")), r.setUint32(80, n, !0);
  const s = e.positions, i = e.indices, a = t[0], c = t[1], f = t[2];
  let b = 84;
  for (let g = 0; g < i.length; g += 3) {
    const M = i[g] * 3, S = i[g + 1] * 3, w = i[g + 2] * 3, _ = s[M] * bt - a, D = s[M + 1] * bt - c, T = s[M + 2] * bt - f, K = s[S] * bt - a, J = s[S + 1] * bt - c, I = s[S + 2] * bt - f, j = s[w] * bt - a, te = s[w + 1] * bt - c, le = s[w + 2] * bt - f, H = K - _, U = J - D, V = I - T, oe = j - _, se = te - D, de = le - T, ce = U * de - V * se, p = V * oe - H * de, m = H * se - U * oe, y = Math.hypot(ce, p, m) || 1;
    r.setFloat32(b, ce / y, !0), r.setFloat32(b + 4, p / y, !0), r.setFloat32(b + 8, m / y, !0), r.setFloat32(b + 12, _, !0), r.setFloat32(b + 16, D, !0), r.setFloat32(b + 20, T, !0), r.setFloat32(b + 24, K, !0), r.setFloat32(b + 28, J, !0), r.setFloat32(b + 32, I, !0), r.setFloat32(b + 36, j, !0), r.setFloat32(b + 40, te, !0), r.setFloat32(b + 44, le, !0), b += 50;
  }
  return o;
}
const nd = (e) => {
  const t = Math.hypot(e[0], e[1], e[2]);
  return t > 1e-12 ? [e[0] / t, e[1] / t, e[2] / t] : [0, 0, 1];
};
function rd(e, t, n = {}) {
  const o = t.filter((p) => !p.reference && !p.hole && p.indices.length > 0);
  if (!o.length)
    throw new Error(h("The design has no solid triangles to export"));
  const r = Ur(n.name ?? e.title ?? "robot", "robot"), s = (n.meshDir ?? "meshes").replace(/^\/+|\/+$/g, "") || "meshes", i = Vn().densityKgM3, a = /* @__PURE__ */ new Set(["world"]), c = /* @__PURE__ */ new Map(), f = /* @__PURE__ */ new Map();
  for (const p of o) {
    f.set(p.id, p);
    const m = Ur(p.name || p.id, "link");
    let y = m, d = 2;
    for (; a.has(y); )
      y = `${m}_${d++}`;
    a.add(y), c.set(p.id, y);
  }
  const b = (e.joints ?? []).filter((p) => f.has(p.bodyA) && f.has(p.bodyB)), g = /* @__PURE__ */ new Map();
  for (const p of o)
    g.set(p.id, []);
  for (const p of b)
    g.get(p.bodyA).push({ joint: p, other: p.bodyB, reversed: !1 }), g.get(p.bodyB).push({ joint: p, other: p.bodyA, reversed: !0 });
  const M = [...o].sort((p, m) => {
    const y = e.nodes[p.id]?.physics?.motion === "static" ? 0 : 1, d = e.nodes[m.id]?.physics?.motion === "static" ? 0 : 1;
    return y - d;
  }).map((p) => p.id), S = /* @__PURE__ */ new Set(), w = [], _ = [], D = /* @__PURE__ */ new Set(), T = /* @__PURE__ */ new Map(), K = (p, m) => {
    const y = e.nodes[p.bodyA], d = e.nodes[p.bodyB], $ = m ? d : y, N = m ? p.anchorB : p.anchorA, z = m ? p.axisB : p.axisA, Z = $ ? ds(N, $.transform) : N, q = $ ? Xl(z, $.transform.rotation) : z, ue = nd(m ? [-q[0], -q[1], -q[2]] : q);
    return {
      anchorM: [Z[0] * bt, Z[1] * bt, Z[2] * bt],
      axisWorld: ue
    };
  };
  for (const p of M) {
    if (S.has(p))
      continue;
    S.add(p), w.push(p), T.set(p, [0, 0, 0]);
    const m = [p];
    for (; m.length; ) {
      const y = m.shift();
      for (const d of g.get(y) ?? []) {
        if (S.has(d.other))
          continue;
        S.add(d.other), D.add(d.joint.id);
        const { anchorM: $, axisWorld: N } = K(d.joint, d.reversed);
        T.set(d.other, $), _.push({
          joint: d.joint,
          parentId: y,
          childId: d.other,
          reversed: d.reversed,
          anchorM: $,
          axisWorld: N
        }), m.push(d.other);
      }
    }
  }
  const J = b.filter((p) => !D.has(p.id)).map((p) => p.id), I = fu(o), j = new Map(I.map((p) => [p.id, p])), te = {}, le = [], H = ['<?xml version="1.0" encoding="UTF-8"?>'];
  if (n.credits?.length)
    for (const p of n.credits)
      H.push(`<!-- ${p.replace(/--/g, "- -")} -->`);
  J.length && H.push(`<!-- Note: URDF is a kinematic tree; closed-loop joints omitted: ${J.map((p) => p.replace(/--/g, "- -")).join(", ")} -->`), H.push(`<robot name="${vt(r)}">`);
  const U = w.length > 1;
  U && H.push('  <link name="world"/>');
  let V = 0;
  for (const p of o) {
    const m = c.get(p.id), y = T.get(p.id) ?? [0, 0, 0], d = `${s}/${m}.stl`;
    te[d] = td(p, y);
    const N = e.nodes[p.id]?.physics?.densityKgM3 ?? i, z = j.get(p.id), Z = z ? du(z, N) : null, q = Z ? Math.max(Ki, Math.abs(Z.massG) * Gf) : Ki;
    V += q;
    const ue = Z ? [
      Z.centroidMm[0] * bt - y[0],
      Z.centroidMm[1] * bt - y[1],
      Z.centroidMm[2] * bt - y[2]
    ] : [0, 0, 0], W = Z?.inertiaKgMm2, ie = Math.max(Bo, (W?.[0]?.[0] ?? 0) * Bn), re = Math.max(Bo, (W?.[1]?.[1] ?? 0) * Bn), Q = Math.max(Bo, (W?.[2]?.[2] ?? 0) * Bn), G = (W?.[0]?.[1] ?? 0) * Bn, he = (W?.[0]?.[2] ?? 0) * Bn, Te = (W?.[1]?.[2] ?? 0) * Bn;
    H.push(`  <link name="${vt(m)}">`), H.push("    <inertial>"), H.push(`      <origin xyz="${fr(ue)}" rpy="0 0 0"/>`), H.push(`      <mass value="${it(q)}"/>`), H.push(`      <inertia ixx="${it(ie)}" ixy="${it(G)}" ixz="${it(he)}" iyy="${it(re)}" iyz="${it(Te)}" izz="${it(Q)}"/>`), H.push("    </inertial>"), H.push("    <visual>"), H.push('      <origin xyz="0 0 0" rpy="0 0 0"/>'), H.push(`      <geometry><mesh filename="${vt(d)}"/></geometry>`), H.push(`      <material name="${vt(m)}_mat"><color rgba="${ed(p.color)}"/></material>`), H.push("    </visual>"), H.push("    <collision>"), H.push('      <origin xyz="0 0 0" rpy="0 0 0"/>'), H.push(`      <geometry><mesh filename="${vt(d)}"/></geometry>`), H.push("    </collision>"), H.push("  </link>"), le.push({ id: p.id, linkName: m, meshFile: d, massKg: q, originM: y });
  }
  const oe = /* @__PURE__ */ new Set(), se = /* @__PURE__ */ new Map(), de = /* @__PURE__ */ new Map();
  for (const p of _) {
    const m = Ur(p.joint.id, "joint");
    let y = m, d = 2;
    for (; oe.has(y); )
      y = `${m}_${d++}`;
    oe.add(y), se.set(p.joint.id, y), de.set(p.joint.id, p.reversed);
  }
  const ce = [];
  if (U)
    for (const p of w) {
      const m = c.get(p), y = Ur(`world_to_${m}`, "world_joint");
      H.push(`  <joint name="${vt(y)}" type="fixed">`), H.push('    <parent link="world"/>'), H.push(`    <child link="${vt(m)}"/>`), H.push('    <origin xyz="0 0 0" rpy="0 0 0"/>'), H.push("  </joint>"), ce.push({ id: y, urdfName: y, type: "fixed", parent: "world", child: m });
    }
  for (const p of _) {
    const { joint: m, parentId: y, childId: d, reversed: $, anchorM: N, axisWorld: z } = p, Z = c.get(y), q = c.get(d), ue = T.get(y) ?? [0, 0, 0], W = [
      N[0] - ue[0],
      N[1] - ue[1],
      N[2] - ue[2]
    ], ie = se.get(m.id);
    if (m.kind === "pivot") {
      const G = `${ie}_pivot_x`, he = `${ie}_pivot_y`;
      for (const O of [G, he])
        H.push(`  <link name="${vt(O)}">`), H.push("    <inertial>"), H.push('      <origin xyz="0 0 0" rpy="0 0 0"/>'), H.push(`      <mass value="${it(Qf)}"/>`), H.push(`      <inertia ixx="${it(zo)}" ixy="0" ixz="0" iyy="${it(zo)}" iyz="0" izz="${it(zo)}"/>`), H.push("    </inertial>"), H.push("  </link>");
      const Te = [
        [`${ie}_rx`, Z, G, W, [1, 0, 0]],
        [`${ie}_ry`, G, he, [0, 0, 0], [0, 1, 0]],
        [`${ie}_rz`, he, q, [0, 0, 0], [0, 0, 1]]
      ], qe = m.coneAngle !== void 0, R = qe ? "revolute" : "continuous";
      for (const [O, B, xe, F, ge] of Te)
        H.push(`  <joint name="${vt(O)}" type="${R}">`), H.push(`    <parent link="${vt(B)}"/>`), H.push(`    <child link="${vt(xe)}"/>`), H.push(`    <origin xyz="${fr(F)}" rpy="0 0 0"/>`), H.push(`    <axis xyz="${fr(ge)}"/>`), qe ? H.push(`    <limit lower="${it(-m.coneAngle)}" upper="${it(m.coneAngle)}" effort="10" velocity="6"/>`) : H.push('    <limit effort="10" velocity="6"/>'), H.push("  </joint>");
      ce.push({ id: m.id, urdfName: ie, type: "pivot-3dof", parent: Z, child: q });
      continue;
    }
    const re = m.limits ? $ ? [-m.limits[1], -m.limits[0]] : m.limits : void 0;
    let Q;
    if (m.kind === "fixed" ? Q = "fixed" : m.kind === "slider" ? Q = "prismatic" : Q = re ? "revolute" : "continuous", H.push(`  <joint name="${vt(ie)}" type="${Q}">`), H.push(`    <parent link="${vt(Z)}"/>`), H.push(`    <child link="${vt(q)}"/>`), H.push(`    <origin xyz="${fr(W)}" rpy="0 0 0"/>`), Q !== "fixed" && H.push(`    <axis xyz="${fr(z)}"/>`), Q === "revolute" && re)
      H.push(`    <limit lower="${it(re[0])}" upper="${it(re[1])}" effort="10" velocity="6"/>`);
    else if (Q === "continuous")
      H.push('    <limit effort="10" velocity="6"/>');
    else if (Q === "prismatic") {
      const G = (re ? re[0] : -1e3) * bt, he = (re ? re[1] : 1e3) * bt;
      H.push(`    <limit lower="${it(G)}" upper="${it(he)}" effort="50" velocity="1"/>`);
    }
    if (m.gearMesh && se.has(m.gearMesh.joint)) {
      const G = se.get(m.gearMesh.joint), he = $ !== !!de.get(m.gearMesh.joint) ? -1 : 1, Te = m.gearMesh.ratio * he;
      H.push(`    <mimic joint="${vt(G)}" multiplier="${it(Te)}" offset="0"/>`);
    }
    H.push("  </joint>"), ce.push({ id: m.id, urdfName: ie, type: Q, parent: Z, child: q });
  }
  return H.push("</robot>"), {
    urdf: `${H.join(`
`)}
`,
    meshes: te,
    report: {
      robotName: r,
      links: le,
      joints: ce,
      omittedLoopJoints: J,
      totalMassKg: V
    }
  };
}
function mh(e, t, n = {}) {
  const { urdf: o, meshes: r, report: s } = rd(e, t, n), i = {
    [`${s.robotName}.urdf`]: en(o),
    ...r
  }, a = io(i);
  if (a.byteLength > 64 * 1024 * 1024)
    throw new Error(h("The URDF archive exceeds 64 MiB; no export was delivered."));
  return { bytes: a, report: s };
}
const Qt = 1048576, gh = Object.freeze({ maxFileBytes: 16 * Qt, maxProjectJsonBytes: 16 * Qt, maxEntries: 4096, maxExpandedBytes: 64 * Qt, maxEntryBytes: 16 * Qt, maxRatio: 1e3, maxNodes: 2e3, maxStates: 5001, maxDepth: 16, maxMeshCoordinates: 75e4 }), lc = Object.freeze({ maxFileBytes: 64 * Qt, maxProjectJsonBytes: 64 * Qt, maxEntries: 4096, maxExpandedBytes: 256 * Qt, maxEntryBytes: 64 * Qt, maxRatio: 1e3, maxNodes: 1e4, maxStates: 5001, maxDepth: 32, maxMeshCoordinates: 3e6 }), od = ["com.layerling.project", "com.sketchforge.project"], Uo = 4, Tt = (e) => !!e && typeof e == "object" && !Array.isArray(e), Wt = (e, t = 512) => typeof e == "string" && e.length > 0 && e.length <= t, Ve = (e) => {
  throw new Nt(h`The .lyl file is malformed: ${e}.`);
}, sd = ["x", "z", "elevation", "rotation", "rotationX", "rotationZ"], id = ["width", "depth", "height"];
function ad(e, t = lc) {
  if (!e.byteLength)
    throw new Nt(h("The .lyl file is empty."));
  if (e.byteLength > t.maxFileBytes)
    throw new Nt(h`The .lyl file is larger than ${Math.floor(t.maxFileBytes / Qt)} MiB.`);
  if (e.find((U) => U > 32) === 123)
    throw new Nt(h("This is a plain-JSON layerling prototype file (format version 0). Open it in layerling and save it again to get a current .lyl file."));
  const o = Hl(e, t), r = o.get("project.json") ?? Ve(h("project.json is missing"));
  if (r.size > t.maxProjectJsonBytes)
    throw new Nt(h`project.json in the .lyl file is larger than ${Math.floor(t.maxProjectJsonBytes / Qt)} MiB.`);
  let s;
  try {
    s = JSON.parse(new TextDecoder("utf-8", { fatal: !0 }).decode(di(e, r)));
  } catch (U) {
    if (U instanceof Nt)
      throw U;
    Ve(h("project.json is not valid JSON"));
  }
  Tt(s) || Ve(h("project.json is not an object"));
  const i = s;
  if (!od.includes(i.schema))
    throw new Nt(h`The .lyl file is not a layerling project (schema ${String(i.schema).slice(0, 60)}).`);
  const a = i.formatVersion, c = i.minimumReaderVersion ?? a;
  if ((!Number.isInteger(a) || a < 1 || !Number.isInteger(c) || c < 1) && Ve(h("the format version")), a > Uo || c > Uo)
    throw new Nt(h`The .lyl file needs a reader for format version ${Math.max(a, c)}; CrispCAD reads versions 1 to ${Uo}.`);
  const f = Tt(i.metadata) ? i.metadata : {};
  i.assets !== void 0 && !Array.isArray(i.assets) && Ve(h("the asset list"));
  const b = /* @__PURE__ */ new Map(), g = /* @__PURE__ */ new Map();
  for (const U of i.assets ?? []) {
    (!Tt(U) || !Wt(U.id, 200) || !Wt(U.kind, 64) || !Wt(U.path, 400) || !Number.isInteger(U.byteLength) || U.byteLength < 0 || typeof U.sha256 != "string" || !/^[0-9a-f]{64}$/.test(U.sha256)) && Ve(h("an asset record"));
    const V = U;
    b.has(V.id) && Ve(h`asset ${V.id} is listed twice`), V.path.startsWith("assets/") || Ve(h`asset ${V.id} lies outside assets/`);
    const oe = o.get(V.path) ?? Ve(h`asset ${V.id} is missing`);
    oe.size !== V.byteLength && Ve(h`asset ${V.id} has the wrong length`), V.kind === "attachment" && a < 3 && Ve(h("attachments in a package older than version 3")), b.set(V.id, V), g.set(V.id, oe);
  }
  const M = /* @__PURE__ */ new Map();
  for (const [U, V] of g) {
    const oe = di(e, V);
    gs(oe) !== b.get(U).sha256 && Ve(h`asset ${U} does not match its SHA-256`), (b.get(U).kind === "derived-mesh" || b.get(U).kind === "source") && M.set(U, oe);
  }
  const S = (U) => M.get(U) ?? Ve(h`asset ${U} is not geometry`);
  i.attachments !== void 0 && (Array.isArray(i.attachments) || Ve(h("the attachment list")), a < 3 && i.attachments.length && Ve(h("attachments in a package older than version 3"))), (!Array.isArray(i.states) || !i.states.length) && Ve(h("the state list"));
  const w = i.states;
  if (w.length > t.maxStates)
    throw new Nt(h`The .lyl file has more than ${t.maxStates} undo states.`);
  const _ = /* @__PURE__ */ new Set();
  for (const U of w)
    (!Tt(U) || !Wt(U.id, 200)) && Ve(h("a state")), _.has(U.id) && Ve(h("a state is listed twice")), _.add(U.id);
  let D = i.sceneStateId;
  if (D === void 0 && Tt(i.history) && Array.isArray(i.history.entries) && Number.isInteger(i.history.index)) {
    const U = i.history.entries[i.history.index];
    Tt(U) && (D = U.stateId);
  }
  D === void 0 && w.length === 1 && (D = w[0].id), (!Wt(D, 200) || !_.has(D)) && Ve(h("the current state is missing"));
  const T = w.find((U) => U.id === D);
  if ((!Array.isArray(T.nodes) || !Array.isArray(T.rootNodeIds)) && Ve(h("the current state has no nodes")), T.nodes.length > t.maxNodes)
    throw new Nt(h`The .lyl file has more than ${t.maxNodes} objects.`);
  const K = /* @__PURE__ */ new Map();
  for (const U of T.nodes) {
    (!Tt(U) || !Wt(U.nodeId, 1024) || !Tt(U.definition)) && Ve(h("an object node"));
    const V = U, oe = V.definition;
    K.has(V.nodeId) && Ve(h`object ${String(V.nodeId).slice(0, 80)} is listed twice`), Wt(oe.kind, 64) || Ve(h`object ${String(oe.name ?? V.nodeId).slice(0, 80)} has no kind`);
    for (const de of sd)
      oe[de] !== void 0 && (typeof oe[de] != "number" || !Number.isFinite(oe[de]) || Math.abs(oe[de]) > 1e7) && Ve(h`object ${String(oe.name ?? V.nodeId).slice(0, 80)} has an invalid ${de}`);
    for (const de of id)
      (typeof oe[de] != "number" || !Number.isFinite(oe[de]) || oe[de] < 0 || oe[de] > 1e7) && Ve(h`object ${String(oe.name ?? V.nodeId).slice(0, 80)} has an invalid ${de}`);
    if (V.importedMesh !== void 0) {
      Tt(V.importedMesh) || Ve(h("an imported mesh record"));
      const de = V.importedMesh;
      for (const ce of ["meshAssetId", "sourceAssetId"])
        de[ce] !== void 0 && (!Wt(de[ce], 200) || !b.has(de[ce])) && Ve(h`object ${String(oe.name ?? V.nodeId).slice(0, 80)} refers to a missing asset`);
    }
    const se = V.groupedShapeNodeIds ?? [];
    (!Array.isArray(se) || se.some((de) => !Wt(de, 1024))) && Ve(h("a group member list")), K.set(V.nodeId, { nodeId: V.nodeId, objectType: typeof V.objectType == "string" ? V.objectType : "native", definition: oe, ...V.importedMesh ? { importedMesh: V.importedMesh } : {}, children: se, raw: V });
  }
  const J = T.rootNodeIds;
  J.some((U) => typeof U != "string" || !K.has(U)) && Ve(h("a top-level object is missing")), new Set(J).size !== J.length && Ve(h("a top-level object is listed twice"));
  const I = /* @__PURE__ */ new Map();
  for (const U of K.values())
    for (const V of U.children)
      K.has(V) || Ve(h`group ${String(U.definition.name ?? U.nodeId).slice(0, 80)} has a missing member`), (I.has(V) || J.includes(V)) && Ve(h("an object belongs to two groups")), I.set(V, U.nodeId);
  const j = (U) => {
    let V = 0;
    for (let oe = U; oe !== void 0 && !(++V > t.maxDepth + 1); oe = I.get(oe))
      ;
    return V;
  };
  for (const U of K.keys())
    if (j(U) > t.maxDepth)
      throw new Nt(h`Groups in the .lyl file nest deeper than ${t.maxDepth} levels (or form a cycle).`);
  const te = /* @__PURE__ */ new Set(), le = (U) => {
    if (!te.has(U)) {
      te.add(U);
      for (const V of K.get(U).children)
        le(V);
    }
  };
  J.forEach((U) => le(U));
  for (const U of K.keys())
    te.has(U) || Ve(h("an object belongs to no group and is not top-level"));
  const H = (U) => Array.isArray(U) ? U : [];
  return {
    name: Wt(f.projectName, 200) ? f.projectName : "",
    formatVersion: a,
    schema: i.schema,
    ...typeof i.createdWithVersion == "string" ? { createdWithVersion: i.createdWithVersion.slice(0, 40) } : {},
    ...typeof f.units == "string" ? { units: f.units } : {},
    roots: J,
    nodes: K,
    assets: b,
    groups: H(i.groups).filter(Tt),
    features: H(i.features).filter(Tt),
    sketches: H(i.sketches).length,
    exactCad: H(i.exactCad).length,
    attachments: H(i.attachments).length,
    states: w.length,
    workplanes: H(i.workplanes).filter((U) => Tt(U) && U.kind !== "base").length,
    editor: Tt(i.editor) ? i.editor : void 0,
    thumbnail: o.has("thumbnail.png"),
    asset: S
  };
}
const uc = [1, 0, 0, 0, 1, 0, 0, 0, 1], Hn = (e, t) => {
  const n = new Array(9).fill(0);
  for (let o = 0; o < 3; o++)
    for (let r = 0; r < 3; r++)
      for (let s = 0; s < 3; s++)
        n[o * 3 + r] += e[o * 3 + s] * t[s * 3 + r];
  return n;
}, so = (e, t) => [e[0] * t[0] + e[1] * t[1] + e[2] * t[2], e[3] * t[0] + e[4] * t[1] + e[5] * t[2], e[6] * t[0] + e[7] * t[1] + e[8] * t[2]], fc = (e, t) => [e[0] + t[0], e[1] + t[1], e[2] + t[2]], dc = (e) => [e[0], e[3], e[6], e[1], e[4], e[7], e[2], e[5], e[8]];
function Vo(e, t) {
  const n = t * Math.PI / 180, o = Math.cos(n), r = Math.sin(n);
  return e === "x" ? [1, 0, 0, 0, o, -r, 0, r, o] : e === "y" ? [o, 0, r, 0, 1, 0, -r, 0, o] : [o, -r, 0, r, o, 0, 0, 0, 1];
}
const ls = [1, 0, 0, 0, 0, -1, 0, 1, 0], cd = (e) => so(ls, e), In = (e) => Math.abs(e) < 1e-9 ? 0 : Number(e.toFixed(9)), ld = { origin: [0, 0, 0], R: uc, scale: [1, 1, 1] }, Xe = (e, t, n = 0) => typeof e[t] == "number" && Number.isFinite(e[t]) ? e[t] : n, ud = (e) => typeof e.color == "string" && /^#[0-9a-fA-F]{6}$/.test(e.color) ? e.color.toLowerCase() : "#9aa7b4", fd = (e, t) => (typeof e.name == "string" && e.name.trim() ? e.name.trim() : t).replace(/[\u0000-\u001f]/g, " ").slice(0, 150), dd = /* @__PURE__ */ new Set(["id", "name", "kind", "color", "x", "z", "elevation", "size", "width", "depth", "height", "rotation", "rotationX", "rotationZ", "locked", "hidden", "hole", "steps", "segments", "transparent"]), hc = (e) => e == null || e === !1 || e === 0 || e === "" || Array.isArray(e) && !e.length || typeof e == "object" && e !== null && !Array.isArray(e) && !Object.keys(e).length, Rt = (e, t) => {
  const n = Aa(e);
  return Ea({ ...n, values: { ...n.values, ...t } });
}, sn = 32, hd = {
  box: { keys: ["radius"], build: (e, t, n, o) => ({ node: { kind: "box", size: [t, o, n] } }) },
  cylinder: { keys: [], build: (e, t, n, o, r) => Math.abs(t - o) < 1e-9 ? { node: { kind: "cylinder", radius: t / 2, height: n, segments: 64 } } : r(Rt("ellipse", { width: t, depth: o, height: n, segments: sn })) },
  ellipse: { keys: [], build: (e, t, n, o, r) => r(Rt("ellipse", { width: t, depth: o, height: n, segments: sn })) },
  sphere: { keys: [], build: (e, t, n, o) => ({ node: { kind: "sphere", radius: t / 2, segments: 48 }, scale: [1, o / t, n / t] }) },
  cone: { keys: ["topRadius", "baseRadius"], build: (e, t, n, o, r) => {
    const s = Xe(e, "baseRadius", t / 2), i = s > 0 ? Xe(e, "topRadius", 0) / s * t / 2 : 0, a = i > 1e-9 ? r(Rt("frustum", { bottomDiameter: t, topDiameter: 2 * i, height: n, segments: sn })) : r(Rt("cone", { diameter: t, height: n, segments: sn }));
    return a && { ...a, scale: [1, o / t, 1] };
  } },
  halfSphere: { keys: [], build: (e, t, n, o, r) => {
    const s = r(Rt("hemisphere", { radius: t / 2, profileSegments: 16, segments: sn }));
    return s && { ...s, scale: [1, o / t, n / (t / 2)] };
  } },
  paraboloid: { keys: [], build: (e, t, n, o, r) => {
    const s = r(Rt("paraboloid", { diameter: t, height: n, profileSegments: 16, segments: sn }));
    return s && { ...s, scale: [1, o / t, 1] };
  } },
  torus: { keys: ["torusTubeRatio"], build: (e, t, n, o, r) => {
    const s = n / 2, i = t / 2 - s;
    if (!(i > s * 0.05))
      return;
    const a = r(Rt("torus", { majorRadius: i, tubeRadius: s, segments: sn, tubeSegments: 24 }));
    return a && { ...a, scale: [1, o / t, 1] };
  } },
  tube: { keys: ["bevel"], build: (e, t, n, o, r) => {
    const s = Xe(e, "bevel", t / 4);
    if (!(s > 0 && s < t / 2))
      return;
    const i = r(Rt("tube", { outerDiameter: t, wallThickness: s, height: n, segments: sn }));
    return i && { ...i, scale: [1, o / t, 1] };
  } },
  polygon: { keys: ["sides", "polygonRoof"], build: (e, t, n, o, r) => {
    const s = Math.round(Xe(e, "sides", 6));
    if (s < 3 || s > 32)
      return;
    const i = r(Rt("polygon", { diameter: 2, height: n, sides: s }));
    if (!i)
      return;
    const a = Array.from({ length: s }, (g, M) => Math.sin(2 * Math.PI * M / s)), c = Array.from({ length: s }, (g, M) => -Math.cos(2 * Math.PI * M / s)), f = Math.max(...a) - Math.min(...a), b = Math.max(...c) - Math.min(...c);
    return { ...i, scale: [t / f, o / b, 1] };
  } },
  pyramid: { keys: ["sides", "topWidth", "topDepth"], build: (e, t, n, o, r) => {
    const s = Math.round(Xe(e, "sides", 4)), i = Math.max(0, Xe(e, "topWidth", 0)), a = Math.max(0, Xe(e, "topDepth", 0));
    if (!(s < 3 || s > 32))
      return s === 4 && i === 0 && a === 0 ? r(Rt("pyramid", { width: t, depth: o, height: n })) : { node: md(t, o, n, s, i, a), mesh: !0 };
  } },
  roundRoof: { keys: [], build: (e, t, n, o) => ({ node: gd(t, o, n, Math.max(12, Math.min(64, Math.round(Xe(e, "segments", sn))))), mesh: !0 }) },
  text: { keys: ["text", "font", "bevel"], build: (e, t, n, o, r) => {
    const s = typeof e.text == "string" ? e.text.replace(/[\u0000-\u001f]/g, " ").trim() : "";
    if (!s || [...s].length > 48)
      return;
    const i = String(e.font ?? "").toLowerCase(), a = /serif/.test(i) ? "serif" : /mono/.test(i) ? "mono" : /block/.test(i) && /^[A-Z0-9 .-]{1,24}$/i.test(s) ? "block" : "sans", c = Math.min(40, Math.max(3, o)), f = Math.min(8, Math.max(0.5, n)), b = Aa("text"), g = r(Ea({ ...b, text: s, font: a, values: { ...b.values, textHeight: c, textDepth: f } }));
    return g && { ...g, scale: [1, o / c, n / f] };
  } },
  wedge: { keys: [], build: (e, t, n, o, r) => r(Rt("wedge", { width: t, depth: o, height: n })) },
  // Layerling rounds the upright edges only (topBottomFillet rounds top and bottom, listed if set);
  // CrispCAD's rounded-box rounds every edge, so the body is built as a prism mesh of that outline.
  roundedBox: { keys: ["cornerFillet", "roundedBoxQuality"], build: (e, t, n, o) => ({ node: pd(t, o, n, Math.min(Math.max(Xe(e, "cornerFillet", 0), 0), t / 2, o / 2), Math.max(2, Math.min(32, Math.round(Xe(e, "roundedBoxQuality", 8))))), mesh: !0 }) },
  slot: { keys: ["bevel"], build: (e, t, n, o, r) => t >= o ? r(Rt("capsule", { length: t, width: o, height: n, segments: 24 })) : void 0 }
};
function pd(e, t, n, o, r) {
  const s = [], i = [[e / 2 - o, t / 2 - o, 0], [-e / 2 + o, t / 2 - o, 90], [-e / 2 + o, -t / 2 + o, 180], [e / 2 - o, -t / 2 + o, 270]];
  for (const [g, M, S] of i)
    for (let w = 0; w <= (o > 0 ? r : 0); w++) {
      const _ = (S + 90 * w / r) * Math.PI / 180;
      s.push([g + o * Math.cos(_), M + o * Math.sin(_)]);
    }
  const a = [], c = s.length, f = -n / 2, b = n / 2;
  for (let g = 0; g < c; g++) {
    const [M, S] = s[g], [w, _] = s[(g + 1) % c];
    a.push(0, 0, b, M, S, b, w, _, b, 0, 0, f, w, _, f, M, S, f, M, S, f, w, _, f, w, _, b, M, S, f, w, _, b, M, S, b);
  }
  return { kind: "mesh", positions: a.map(In), indices: co(a) };
}
function md(e, t, n, o, r, s) {
  const i = (M, S) => {
    if (o === 4)
      return [[-M, -S], [M, -S], [M, S], [-M, S]];
    const w = Array.from({ length: o }, (j, te) => [Math.sin(2 * Math.PI * te / o), -Math.cos(2 * Math.PI * te / o)]), _ = w.map((j) => j[0]), D = w.map((j) => j[1]), T = (Math.min(..._) + Math.max(..._)) / 2, K = (Math.min(...D) + Math.max(...D)) / 2, J = (Math.max(..._) - Math.min(..._)) / 2 || 1, I = (Math.max(...D) - Math.min(...D)) / 2 || 1;
    return w.map(([j, te]) => [(j - T) / J * M, (te - K) / I * S]);
  }, a = i(e / 2, t / 2), c = -n / 2, f = n / 2, b = [], g = r > 1e-9 && s > 1e-9;
  for (let M = 0; M < o; M++) {
    const [S, w] = a[M], [_, D] = a[(M + 1) % o];
    b.push(0, 0, c, _, D, c, S, w, c);
  }
  if (g) {
    const M = i(r / 2, s / 2);
    for (let S = 0; S < o; S++) {
      const [w, _] = a[S], [D, T] = a[(S + 1) % o], [K, J] = M[S], [I, j] = M[(S + 1) % o];
      b.push(w, _, c, D, T, c, I, j, f, w, _, c, I, j, f, K, J, f), b.push(0, 0, f, K, J, f, I, j, f);
    }
  } else
    for (let M = 0; M < o; M++) {
      const [S, w] = a[M], [_, D] = a[(M + 1) % o];
      b.push(S, w, c, _, D, c, 0, 0, f);
    }
  return { kind: "mesh", positions: b.map(In), indices: co(b) };
}
function gd(e, t, n, o) {
  const r = Array.from({ length: o + 1 }, (w, _) => {
    const D = Math.PI * _ / o;
    return [e / 2 * Math.cos(D), -n / 2 + n * Math.sin(D)];
  }), s = -t / 2, i = t / 2, a = 0, c = [], f = (w, _) => {
    for (let I = 0; I < o; I++) {
      const [j, te] = r[I], [le, H] = r[I + 1];
      _ ? c.push(0, w, a, le, w, H, j, w, te) : c.push(0, w, a, j, w, te, le, w, H);
    }
    const [D, T] = r[o], [K, J] = r[0];
    _ ? c.push(0, w, a, K, w, J, D, w, T) : c.push(0, w, a, D, w, T, K, w, J);
  };
  f(s, !1), f(i, !0);
  for (let w = 0; w < o; w++) {
    const [_, D] = r[w], [T, K] = r[w + 1];
    c.push(_, s, D, _, i, D, T, i, K, _, s, D, T, i, K, T, s, K);
  }
  const [b, g] = r[0], [M, S] = r[o];
  return c.push(M, s, S, b, i, g, b, s, g, M, s, S, M, i, S, b, i, g), { kind: "mesh", positions: c.map(In), indices: co(c) };
}
function yd(e, t) {
  const n = [];
  return e === "box" && Xe(t, "radius") > 0 && n.push(h("rounded edges")), ["cylinder", "ellipse", "slot"].includes(e) && Xe(t, "bevel") > 0 && n.push(h("bevelled edges")), e === "roundedBox" && Xe(t, "topBottomFillet") > 0 && n.push(h("rounded top and bottom")), n;
}
function yt(e, t, n, o = 1) {
  const r = e.get(t) ?? { count: 0, names: [] };
  r.count += o, r.names.length < 5 && n && !r.names.includes(n) && r.names.push(n), e.set(t, r);
}
function bd(e, t) {
  const n = Hn(Hn(Vo("x", Xe(e, "rotationX")), Vo("y", Xe(e, "rotation"))), Vo("z", Xe(e, "rotationZ"))), o = t.scale, r = Math.abs(o[0] - o[1]) < 1e-9 && Math.abs(o[1] - o[2]) < 1e-9;
  let s = [Xe(e, "width"), Xe(e, "height"), Xe(e, "depth")], i = !0;
  if (r)
    s = [s[0] * o[0], s[1] * o[0], s[2] * o[0]];
  else if (n.every((f) => Math.abs(f) < 1e-9 || Math.abs(Math.abs(f) - 1) < 1e-9)) {
    const f = dc(n).map(Math.abs), b = so(f, o);
    s = [s[0] * b[0], s[1] * b[1], s[2] * b[2]];
  } else
    i = !1;
  const a = [Xe(e, "x") * o[0], (Xe(e, "elevation") + Xe(e, "height") / 2) * o[1], Xe(e, "z") * o[2]];
  return { centre: fc(t.origin, so(t.R, a)), R: Hn(t.R, n), size: s, scaled: !r || Math.abs(o[0] - 1) > 1e-9, ok: i };
}
function Wi(e, t, n = [1, 1, 1], o = uc) {
  const r = fs(Hn(Hn(Hn(ls, t), dc(ls)), o));
  return { position: cd(e).map(In), rotation: r.map(In), scale: n.map((s) => In(s)) };
}
function wd(e) {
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
    const a = n.getFloat64(16 + 8 * i, !0);
    if (!Number.isFinite(a) || Math.abs(a) > 1e7)
      return;
    s[i] = a;
  }
  return s;
}
function pc(e) {
  const t = [1 / 0, 1 / 0, 1 / 0], n = [-1 / 0, -1 / 0, -1 / 0];
  for (let o = 0; o < e.length; o += 3)
    for (let r = 0; r < 3; r++)
      t[r] = Math.min(t[r], e[o + r]), n[r] = Math.max(n[r], e[o + r]);
  return { min: t, max: n };
}
function xd(e, t) {
  const n = pc(e), o = n.min.map((a, c) => (a + n.max[c]) / 2), r = n.min.map((a, c) => n.max[c] - a), s = [t[0], t[2], t[1]], i = r.map((a, c) => a > 1e-12 ? s[c] / a : 1);
  return e.map((a, c) => In((a - o[c % 3]) * i[c % 3]));
}
const co = (e) => Array.from({ length: e.length / 3 }, (t, n) => n);
function Md(e, t) {
  const n = t.importedMesh, o = t.definition, r = typeof n?.meshAssetId == "string" ? n.meshAssetId : void 0, s = typeof n?.sourceAssetId == "string" ? n.sourceAssetId : void 0;
  if (s) {
    const i = e.project.assets.get(s), a = String(i.sourceFormat ?? i.path.split(".").pop() ?? "").toLowerCase(), c = e.project.asset(s);
    if (["stl", "obj", "3mf"].includes(a)) {
      let f;
      try {
        a === "stl" ? f = nc(c).positions : f = (cc(`source.${a}`, c) ?? []).flatMap((b) => b.positions);
      } catch {
        if (!r)
          return { reason: h`${a.toUpperCase()} source that cannot be read` };
        f = [];
      }
      if (f.length) {
        const b = [Xe(n, "baseWidth", NaN), Xe(n, "baseDepth", NaN), Xe(n, "baseHeight", NaN)], g = pc(f), M = g.min.map((w, _) => g.max[_] - w), S = (w) => b.every((_, D) => !Number.isFinite(_) || Math.abs(_ - w[D]) <= 1e-3 * Math.max(1, _));
        if (!S(M) && S([M[0], M[2], M[1]]))
          for (let w = 0; w < f.length; w += 3) {
            const _ = f[w + 1];
            f[w + 1] = -f[w + 2], f[w + 2] = _;
          }
        return { positions: f };
      }
    } else if (!r)
      return { reason: h`${a.toUpperCase() || "?"} source (import it on its own)` };
  }
  if (r) {
    const i = wd(e.project.asset(r));
    if (!i)
      return { reason: h("mesh asset in an unknown layout") };
    const a = new Array(i.length);
    for (let c = 0; c < i.length; c += 3)
      a[c] = i[c], a[c + 1] = -i[c + 2], a[c + 2] = i[c + 1];
    return { positions: a };
  }
  return { reason: h`${String(o.kind)} without geometry` };
}
function Vr(e, t) {
  const n = $e();
  return e.fragment.nodes[n] = { ...t, id: n }, n;
}
function kd(e) {
  return (t) => {
    if (!e.generated)
      return;
    const n = e.generated(t, t.preset), o = n.nodes[n.roots[0]];
    if (n.roots.length !== 1 || !o)
      return;
    const { id: r, name: s, color: i, transform: a, ...c } = o;
    return { node: c, version: n.version, preset: !0 };
  };
}
function Xi(e, t, n, o) {
  for (const [r, s] of Object.entries(t))
    dd.has(r) || o.includes(r) || r.startsWith("grouped") || r === "groupOperation" || r === "multicolor" || hc(s) || yt(e.simplified, h`setting ${r}`, n);
}
function us(e, t, n, o, r) {
  const s = e.project.nodes.get(t), i = s.definition, a = String(i.kind), c = fd(i, a), f = bd(i, n), b = ud(i), g = i.hole === !0 ? { role: "hole" } : {};
  i.locked === !0 && yt(e.simplified, h("lock"), c), i.hidden === !0 && o && yt(e.simplified, h("hidden state of a group member"), c);
  const M = e.project.features.some((I) => I.outputObjectId === i.id && !["group", "boolean-subtraction", "boolean-intersection", "boolean-union"].includes(String(I.type))), S = s.children.length > 0, w = (I) => {
    const j = Md(e, s);
    if ("reason" in j)
      return yt(e.skipped, I ?? j.reason, c), [];
    if (!f.ok)
      return yt(e.skipped, h("turned member of a group resized out of proportion"), c), [];
    if (e.coordinates += j.positions.length, e.coordinates > e.limits.maxMeshCoordinates)
      throw new Nt(h`The meshes in the .lyl file have more than ${e.limits.maxMeshCoordinates / 3} vertices.`);
    const te = xd(j.positions, f.size);
    return e.meshes++, I && yt(e.simplified, I, c), [Vr(e, { kind: "mesh", positions: te, indices: co(te), name: c, color: b, ...g, transform: Wi(f.centre, f.R) })];
  };
  if (S) {
    const I = String(i.groupOperation ?? "group"), j = e.project.groups.find((ce) => ce.objectId === i.id || ce.nodeId === t), te = String(j?.operation ?? ""), le = { origin: fc(f.centre, so(f.R, [0, -f.size[1] / 2, 0])), R: f.R, scale: [1, 1, 1].map((ce, p) => {
      const m = Xe(i, ["groupedBaseWidth", "groupedBaseHeight", "groupedBaseDepth"][p], NaN), y = [Xe(i, "width"), Xe(i, "height"), Xe(i, "depth")][p];
      return Number.isFinite(m) && m > 1e-12 ? f.size[p] / m : f.size[p] / Math.max(y, 1e-12);
    }) };
    if (I === "bundle" && !o) {
      if (M)
        return w(h("bundle with a baked edge treatment, kept as a mesh"));
      const ce = $e(), p = [];
      e.groupsOut.push({ id: ce, name: c, members: p, ...r ? { parent: r } : {} }), e.bundles++;
      for (const m of s.children)
        p.push(...us(e, m, le, !1, ce));
      return i.hidden === !0 && e.suppressed.push(...p), [];
    }
    const H = I === "intersect" || I === "intersection" || te === "boolean-intersection";
    if (M || !(I === "group" || I === "bundle" || H))
      return w(M ? h("group with a baked edge treatment, kept as a mesh") : h`group operation ${I}, kept as a mesh`);
    const V = { nodes: new Set(Object.keys(e.fragment.nodes)), skipped: structuredClone([...e.skipped]), simplified: structuredClone([...e.simplified]), counts: [e.editable, e.meshes, e.groups, e.coordinates] }, oe = s.children.flatMap((ce) => us(e, ce, le, !0));
    if (oe.length !== s.children.length || I === "bundle" && s.children.some((ce) => e.project.nodes.get(ce).definition.hole === !0)) {
      for (const ce of Object.keys(e.fragment.nodes))
        V.nodes.has(ce) || delete e.fragment.nodes[ce];
      e.skipped.clear();
      for (const [ce, p] of V.skipped)
        e.skipped.set(ce, p);
      e.simplified.clear();
      for (const [ce, p] of V.simplified)
        e.simplified.set(ce, p);
      return [e.editable, e.meshes, e.groups, e.coordinates] = V.counts, w(h("group with parts that cannot be rebuilt, kept as a mesh"));
    }
    e.groups++;
    const de = oe.some((ce) => e.fragment.nodes[ce].role === "hole");
    if (H)
      return [Vr(e, { kind: "boolean", operation: "intersect", inputs: oe, name: c, color: b, ...g, transform: { position: [0, 0, 0], rotation: [0, 0, 0], scale: [1, 1, 1] } })];
    if (I === "bundle")
      for (const ce of oe)
        delete e.fragment.nodes[ce].role;
    return [Vr(e, { kind: "boolean", operation: "union", inputs: oe, ...de ? { useHoleRoles: !0 } : {}, name: c, color: b, ...g, transform: { position: [0, 0, 0], rotation: [0, 0, 0], scale: [1, 1, 1] } })];
  }
  if (s.importedMesh && (s.importedMesh.sourceAssetId || s.importedMesh.meshAssetId) || a === "mesh")
    return Xi(e, i, c, []), w(M ? h("baked edge treatment, kept as a mesh") : void 0);
  const _ = hd[a];
  if (!_)
    return yt(e.skipped, h`shape ${a}`, c), [];
  if (!f.ok)
    return yt(e.skipped, h("turned member of a group resized out of proportion"), c), [];
  const [D, T, K] = f.size;
  if (!(D > 0 && T > 0 && K > 0))
    return yt(e.skipped, h`${a} without size`, c), [];
  let J;
  try {
    J = _.build(i, D, T, K, kd(e));
  } catch {
    J = void 0;
  }
  if (!J)
    return yt(e.skipped, e.generated ? h`shape ${a} with these settings` : h`shape ${a} (no shape generator in this host)`, c), [];
  Xi(e, i, c, _.keys);
  for (const I of yd(a, i))
    yt(e.simplified, `${a}: ${I}`, c);
  return J.version && (e.version = Math.max(e.version, J.version)), J.mesh ? (e.meshes++, e.coordinates += J.node.positions.length) : e.editable++, [Vr(e, { ...J.node, name: c, color: b, ...g, transform: Wi(f.centre, f.R, J.scale ?? [1, 1, 1], J.local) })];
}
function yh(e, t, n = {}) {
  const o = n.limits ?? lc, r = ad(t, o), s = (r.name || e.replace(/^.*[\\/]/, "").replace(/\.(lyl|skf)$/i, "") || "Layerling").slice(0, 150), i = wr(s), a = { project: r, limits: o, ...n.generated ? { generated: n.generated } : {}, fragment: i, skipped: /* @__PURE__ */ new Map(), simplified: /* @__PURE__ */ new Map(), coordinates: 0, editable: 0, meshes: 0, groups: 0, bundles: 0, version: 7, groupsOut: [], suppressed: [] };
  for (const g of r.roots) {
    const M = us(a, g, ld, !1);
    i.roots.push(...M), r.nodes.get(g).definition.hidden === !0 && a.suppressed.push(...M);
  }
  for (const g of a.groupsOut)
    for (const M of g.members)
      i.roots.includes(M) || i.roots.push(M);
  const c = a.groupsOut.filter((g) => g.members.length || a.groupsOut.some((M) => M.parent === g.id));
  (c.length || a.suppressed.length) && (a.version = Math.max(a.version, 50), i.assembly = { version: 1, ...c.length ? { groups: c.map((g) => ({ id: g.id, name: g.name, members: g.members, ...g.parent ? { parent: g.parent } : {} })) } : {}, ...a.suppressed.length ? { suppressed: [...a.suppressed] } : {} }), i.version = a.version, r.states > 1 && yt(a.skipped, h("undo states"), "", r.states - 1), r.sketches && yt(a.skipped, h("sketch records"), "", r.sketches), r.exactCad && yt(a.skipped, h("exact B-rep records"), "", r.exactCad), r.attachments && yt(a.skipped, h("attachments"), "", r.attachments), r.workplanes && yt(a.skipped, h("offset workplanes"), "", r.workplanes);
  const f = r.editor ?? {};
  for (const g of ["tapeMeasurements", "savedViews", "cornerRulers", "notes"])
    hc(f[g]) || yt(a.skipped, h`editor state ${g}`, "");
  if (!i.roots.length)
    throw new Nt(h("The .lyl file holds no object CrispCAD can import."));
  const b = (g) => [...g].map(([M, S]) => ({ kind: M, count: S.count, names: S.names }));
  return { fragment: i, report: { project: s, formatVersion: r.formatVersion, ...r.createdWithVersion ? { createdWithVersion: r.createdWithVersion } : {}, bodies: i.roots.length, editable: a.editable, meshes: a.meshes, groups: a.groups, bundles: a.bundles, suppressed: a.suppressed.length, skipped: b(a.skipped), simplified: b(a.simplified) } };
}
function bh(e) {
  const t = [h`Imported ${e.project} (layerling format ${e.formatVersion}): ${e.bodies} bodies; ${e.editable} editable shapes, ${e.meshes} meshes, ${e.groups} groups rebuilt from their parts, ${e.bundles} bundles as assembly groups.`];
  e.suppressed && t.push(h`${e.suppressed} hidden bodies imported suppressed.`);
  const n = (o) => `${o.kind} (${o.count})${o.names.length ? ": " + o.names.join(", ") : ""}`;
  return e.skipped.length && t.push(h("Not carried over:"), ...e.skipped.map((o) => "  " + n(o))), e.simplified.length && t.push(h("Carried over, but without:"), ...e.simplified.map((o) => "  " + n(o))), t.join(`
`);
}
const As = "https://library.ldraw.org", Es = { "CC BY 4.0": "https://creativecommons.org/licenses/by/4.0/", "CC BY 2.0": "https://creativecommons.org/licenses/by/2.0/" }, mc = "Not affiliated with or endorsed by LDraw.org. LEGO® and Technic are trademarks of the LEGO Group, which does not sponsor, authorize or endorse this project. LDraw™ is a trademark of the Estate of James Jessiman.", Cs = "The LDraw files were combined and converted to a triangle mesh in millimetres (1 LDU = 0.4 mm, Z up) by CrispCAD; vertices were welded, T-junctions split and open loops capped so that each part is a closed solid where possible.", $d = ["parts/s/", "parts/", "p/48/", "p/8/", "p/", "models/"], Hi = (e) => {
  const t = $d.findIndex((n) => e.startsWith(n));
  return t === 1 ? 0 : t === 0 ? 1 : t < 0 ? 9 : t;
}, vd = (e) => Object.keys(Es).filter((t) => e?.includes(t)), an = (e) => e.replace(/[\u0000-\u001f\u007f]/g, " ").replace(/\s+/g, " ").trim();
function Zi(e) {
  const t = e.filter((i) => i.source === "library").sort((i, a) => Hi(i.rel) - Hi(a.rel) || i.rel.localeCompare(a.rel)).map((i) => ({
    rel: i.rel,
    title: an(i.header.title),
    author: an(i.header.author ?? "unknown"),
    editors: i.header.editors.map(an),
    license: an(i.header.license ?? "see CAreadme.txt"),
    licenses: vd(i.header.license),
    url: `${As}/library/${/^Unofficial_/i.test(i.header.org ?? "") ? "unofficial" : "official"}/${i.rel}`
  })), n = /* @__PURE__ */ new Map();
  for (const i of t) {
    const a = /^(.*?)\s*\[([^\]]+)\]$/.exec(i.author);
    a && a[1] && n.set(a[2].toLowerCase(), i.author);
  }
  for (const i of t)
    i.editors = [...new Set(i.editors.map((a) => n.get(a.toLowerCase()) ?? a))].filter((a) => a !== i.author);
  const o = e.filter((i) => i.source === "local").map((i) => ({ name: i.name, title: an(i.header.title), author: i.header.author ? an(i.header.author) : null, license: i.header.license ? an(i.header.license) : null })), r = [...new Set(t.flatMap((i) => [i.author, ...i.editors]))].sort((i, a) => i.localeCompare(a)), s = [...new Set(t.flatMap((i) => i.licenses))];
  return { library: t, local: o, authors: r, licenses: s, unlicensed: t.filter((i) => !i.licenses.includes("CC BY 4.0")).map((i) => i.rel) };
}
function Sd(e, { title: t, libraryDate: n = "" }) {
  const o = [`Credits and licences for: ${t}`, ""];
  if (e.library.length) {
    o.push(`This 3D model is an adaptation of ${e.library.length} files of the LDraw.org Parts Library`, `(${As}${n ? `, library update ${n}` : ""}), made with CrispCAD.`, "", `Changes: ${Cs}`, "", "The source files are licensed as stated on each file below:", ...e.licenses.map((r) => `  ${r}: ${Es[r]}`), "  (CC BY 2.0 and CC BY 4.0: parts of the file are under either licence, see CAreadme.txt in the library)", "", `Authors: ${e.authors.join(", ")}`, "", "Files used (path - title - author [later edits] - licence - source):");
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
  return o.push(mc, ""), o.join(`
`);
}
function Jo(e, t, n = ", ") {
  let o = "";
  for (let r = 0; r < e.length; r++) {
    const s = e.length - r, i = ` and ${s} more`, a = (o ? o + n : "") + e[r];
    if (a.length + (s > 1 ? ` and ${s - 1} more`.length : 0) > t)
      return o ? o + i : e[0].slice(0, Math.max(0, t - i.length)) + i;
    o = a;
  }
  return o;
}
const Ad = (e = /* @__PURE__ */ new Date()) => e.toISOString().slice(0, 10);
function Ed(e, t, n, o) {
  if (!e.library.length || e.unlicensed.length)
    return null;
  const r = e.library.find((T) => T.rel === t.rel) ?? e.library[0], s = n(r.rel);
  if (!s)
    return null;
  const i = new TextEncoder().encode(s), a = an(t.title || r.title || r.rel).slice(0, 200) || r.rel, c = o.libraryDate ? `library update ${o.libraryDate}` : "LDraw.org Parts Library", f = e.licenses.includes("CC BY 2.0"), b = `"${a}" (${r.rel}) adapted from ${e.library.length} file${e.library.length === 1 ? "" : "s"} of the LDraw.org Parts Library (${As}, ${c}). Licensed under CC BY 4.0 (${Es["CC BY 4.0"]})${f ? "; some files also under CC BY 2.0 (see CAreadme.txt)" : ""}. Authors: `, g = ". Files: ", M = `. ${mc}`, S = 4e3 - b.length - g.length - M.length, w = Jo(e.authors, Math.floor(S * 0.6)), _ = Jo(e.library.map((T) => T.rel), S - w.length);
  return {
    id: `ldraw-${r.rel.replace(/\.dat$/i, "").replace(/[^a-zA-Z0-9_-]+/g, "-")}`.replace(/-+$/, "").slice(0, 96),
    version: an(o.libraryDate ? `LDraw.org Parts Library ${o.libraryDate}` : "LDraw.org Parts Library").slice(0, 96),
    title: a,
    author: Jo(e.authors, 1e3) || "unknown",
    sourceUrl: r.url,
    licence: {
      spdx: "CC-BY-4.0",
      scope: "asset",
      attribution: b + w + g + _ + M,
      evidenceUrl: r.url,
      capturedOn: o.date,
      review: "accepted",
      reviewer: "CrispCAD LDraw import licence gate: every library file used carries a !LICENSE line naming CC BY 4.0"
    },
    // The original is the main library file exactly as it was read.
    original: { url: r.url, format: "ldraw", sha256: gs(i), bytes: i.length },
    derivatives: [],
    modificationNotes: Cs,
    conversion: { sourceUnits: "ldu", unitAssumption: "1 LDU = 0.4 mm (LDraw convention).", sourceUpAxis: "-Y", toMillimetresZUp: [0.4, 0, 0, 0, 0, 0, -0.4, 0, 0, 0.4, 0, 0, 0, 0, 0, 1] }
  };
}
function Cd(e) {
  const t = [...e.matchAll(/\bCC0\b(?:[ -]?1\.0)?|\bCC[ -]BY(?:[ -](?:NC|ND|SA))*[ -]\d\.\d\b/gi)].map((n) => n[0]);
  return t.length ? t : /^redistributable under ccal version 2\.0\b/i.test(e) ? ["CC BY 2.0"] : [e.replace(/\s*:\s*see \S+\s*$/i, "")];
}
const Gi = (e) => Number(e.noDerivatives) * 4 + Number(e.nonCommercial) * 2 + Number(e.shareAlike);
function Id(e, t) {
  const n = e.header.license?.replace(/[\u0000-\u001f\u007f]/g, " ").trim();
  if (!n)
    return { kind: "none" };
  const o = n.length > 120 ? n.slice(0, 119) + "…" : n;
  if (/\bnot\s+redistributable\b|\ball rights reserved\b|\bno redistribution\b/i.test(n))
    throw new St(h`${t}: its licence line says “${o}”, so it must not be passed on, and CrispCAD does not import it. Ask its author for another licence, or use another part.`);
  const r = Cd(n), s = r.map(Zl);
  if (e.source === "library" && /^(?!Unofficial_)/i.test(e.header.org ?? "Unofficial_") && s.every((c) => c && /^CC-BY-[24]\.0$/.test(c.id)) && s.some((c) => c.id === "CC-BY-4.0"))
    return { kind: "official" };
  const a = r.map((c, f) => ({ id: s[f] ? c : o, terms: s[f] })).sort((c, f) => (f.terms ? Gi(f.terms) : 9) - (c.terms ? Gi(c.terms) : 9))[0];
  return { kind: "stated", terms: ms(a.id, t, { nonCommercial: !0 }) };
}
function jd(e, t) {
  const n = /* @__PURE__ */ new Map(), o = [];
  for (const { name: r, title: s, origin: i } of e) {
    const a = Id(i, s);
    n.set(r, a), a.kind === "stated" && a.terms.nonCommercial && o.push(`${s} (${a.terms.id})`);
  }
  if (o.length && !t.nonCommercial) {
    const r = [...new Set(o)];
    throw new ps(r.length > 20 ? [...r.slice(0, 20), h`${r.length - 20} more`] : r, "import");
  }
  return n;
}
const Od = Object.freeze({ maxModelBytes: 16 * 1048576, maxFiles: 6e3, maxFileBytes: 8 * 1048576, maxTotalBytes: 128 * 1048576, maxTriangles: 15e5, maxParts: 3e3 }), wh = Object.freeze({ maxModelBytes: 4 * 1048576, maxFiles: 2e3, maxFileBytes: 4 * 1048576, maxTotalBytes: 32 * 1048576, maxTriangles: 4e5, maxParts: 600 });
class Qi extends St {
  constructor(n, o) {
    const r = n.slice(0, 12).join(", ") + (n.length > 12 ? ", …" : "");
    super(o ? h`The LDraw library and the model do not have ${n.length} needed files: ${r}. Nothing was imported.` : h`The model needs LDraw library files (${r}), and no LDraw library is chosen. Nothing was imported.`);
    De(this, "missing");
    De(this, "hadLibrary");
    this.missing = n, this.hadLibrary = o, this.name = "LdrawMissingError";
  }
}
const ea = /* @__PURE__ */ new WeakMap();
async function Dd(e) {
  if (!e)
    return /* @__PURE__ */ new Map();
  let t = ea.get(e);
  return t || ea.set(e, t = e.has("ldconfig.ldr") ? eu(await e.read("ldconfig.ldr")) : /* @__PURE__ */ new Map()), t;
}
const dr = (e) => e.replace(/[\u0000-\u001f\u007f]/g, " ").replace(/^[~_=|]+/, "").replace(/\s+/g, " ").trim(), qo = (e) => {
  const t = Math.round(e * 1e4) / 1e4;
  return t === 0 ? 0 : t;
};
function Td(e) {
  const t = e.trim().replace(/\.dat$/i, "").toLowerCase();
  if (!/^[a-z0-9][a-z0-9_-]{0,63}$/.test(t))
    throw new St(h`${e.slice(0, 80)} is not an LDraw part number (for example 3001 or 3062b).`);
  return `${t}.dat`;
}
async function xh(e, t, n, o = 256) {
  const r = /^\s*0\s+FILE\s/m.test(t) ? Go(t) : null, s = new Set(r ? r.files.keys() : [fn(e)]), i = [], a = /* @__PURE__ */ new Set(), c = gr(t.split(/\r?\n/));
  for (; c.length; ) {
    const f = c.pop(), b = fn(f);
    if (s.has(b) || a.has(b))
      continue;
    a.add(b);
    const g = await n(f);
    if (g === null)
      continue;
    if (i.length >= o)
      throw new St(h`The model uses more than ${o} files beside it.`);
    const M = /^\s*0\s+FILE\s/m.test(g) ? Go(g) : null, S = M ? M.files.get(M.main) : g;
    if (i.push(`0 FILE ${b}
${S}
0 NOFILE`), c.push(...gr(S.split(/\r?\n/))), M)
      for (const [w, _] of M.files)
        w !== M.main && !s.has(w) && !a.has(w) && (a.add(w), i.push(`0 FILE ${w}
${_}
0 NOFILE`), c.push(...gr(_.split(/\r?\n/))));
  }
  return i.length ? [r ? t : `0 FILE ${fn(e)}
${t}
0 NOFILE`, ...i].join(`
`) : t;
}
const Nd = 5e-3, zn = "__root__";
async function Mh(e, t, n = {}) {
  const o = n.limits ?? Od, r = new Map([...n.local ?? []].map(([Q, G]) => [fn(Q), G])), s = n.colour ?? ("part" in t ? "71" : "16");
  if (!/^(?:\d{1,5}|0x2[0-9A-Fa-f]{6})$/.test(s))
    throw new St(h`${s} is not an LDraw colour code.`);
  if (n.at && !n.at.every((Q) => Number.isFinite(Q) && Math.abs(Q) <= 1e5))
    throw new St(h("The position needs three numbers in millimetres."));
  let i, a;
  if ("part" in t) {
    if (a = Td(t.part), i = a.replace(/\.dat$/, ""), !e)
      throw new Qi([a], !1);
    if (!e.has("parts/" + a))
      throw new St(h`Part ${i} is not in the LDraw library (${e.label}).`);
  } else {
    if (new TextEncoder().encode(t.text).length > o.maxModelBytes)
      throw new St(h`The LDraw model is larger than ${Math.floor(o.maxModelBytes / 1048576)} MiB.`);
    if (t.text.includes("\0") || !/^\s*[0-5]\s/m.test(t.text))
      throw new St(h("This is not an LDraw file: no line starts with an LDraw line type (0 to 5)."));
    i = dr(t.name.replace(/^.*[\\/]/, "").replace(/\.(ldr|mpd|dat)$/i, "")) || "LDraw", a = zn;
    const Q = /^\s*0\s+FILE\s/m.test(t.text) ? Go(t.text) : null;
    if (Q)
      for (const [G, he] of Q.files)
        r.set(G, he);
    r.set(zn, Q ? Q.files.get(Q.main) : t.text);
  }
  const c = [`1 ${s} 0 0 0 1 0 0 0 1 0 0 0 1 ${a}`], f = new Gl(e, { local: r, ...n.loadLocal ? { loadLocal: n.loadLocal } : {}, limits: o });
  await f.prefetch(c);
  const b = { uncertified: 0, missing: /* @__PURE__ */ new Set(), names: /* @__PURE__ */ new Map([[0, i]]), instances: 0, placements: /* @__PURE__ */ new Map(), containers: /* @__PURE__ */ new Map(), steps: /* @__PURE__ */ new Map() }, g = Ql(f, c, b, o);
  if (b.missing.size)
    throw new Qi([...b.missing], !!e);
  const M = (Q) => {
    const G = f.origin.get(Q)?.header, he = dr(G?.title ?? ""), Te = Q === zn ? i : Q;
    return he && he !== Te ? `${he} (${Te})` : Te;
  }, S = jd([...f.origin].map(([Q, G]) => ({ name: Q, title: M(Q), origin: G })), { nonCommercial: n.nonCommercial });
  if (!g.length)
    throw new St(h("The LDraw model has no surfaces."));
  const w = su(g), _ = Qo(w), D = n.at ?? [0, 0, 0], T = [D[0] - (_.min[0] + _.max[0]) / 2, D[1] - (_.min[1] + _.max[1]) / 2, D[2] - _.min[2]];
  for (const { v: Q } of w)
    for (let G = 0; G < 9; G++)
      Q[G] += T[G % 3];
  const K = iu(w, { names: b.names, base: i, placements: b.placements, shift: T }).filter((Q) => Q.mesh.faces.length), J = await Dd(e);
  if (!K.length)
    throw new St(h("The LDraw model has no surfaces."));
  const I = (Q) => [...Q].filter((G) => G !== zn).flatMap((G) => {
    const he = f.origin.get(G);
    return he ? [{ name: G, ...he }] : [];
  }), j = n.date ?? Ad(), te = e?.date, le = new Map([...f.origin.values()].filter((Q) => Q.source === "library").map((Q) => [Q.rel, Q.text])), H = /* @__PURE__ */ new Map(), U = wr(i), V = { version: 1, records: [] }, oe = (Q) => dr(f.origin.get(fn(Q.instance ? Q.name : a))?.header.title ?? ""), se = /* @__PURE__ */ new Set(), de = /* @__PURE__ */ new Map();
  for (const [Q, G] of b.names)
    Q && se.add(fn(G));
  const ce = (Q, G) => {
    let he = H.get(Q);
    if (he)
      return he;
    const Te = G();
    return Te ? (he = $e(), H.set(Q, he), V.records.push({ ...Te, id: he }), he) : null;
  }, p = (Q) => {
    const G = Q.instance ? fn(Q.name) : a, he = Q.instance ? b.containers.get(Q.instance) ?? [] : [], Te = [Q.instance ? G : "", ...he].join(`
`), qe = de.get(Te);
    if (qe)
      return qe;
    const R = [.../* @__PURE__ */ new Set([...f.closure(G, Q.instance ? void 0 : se), ...he])], O = (me) => S.get(me), B = [], xe = Zi(I(R.filter((me) => O(me)?.kind === "official"))), F = f.origin.get(G);
    if (xe.library.length) {
      const me = O(G)?.kind === "official", pe = ce(`official
${me ? G : ""}
${xe.library.map((be) => be.rel).join(`
`)}`, () => {
        const be = Ed(xe, { title: me ? oe(Q) || i : "", ...me ? { rel: F.rel } : {} }, (Ee) => le.get(Ee), { date: j, ...te ? { libraryDate: te } : {} });
        return be && { asset: be, selectedFile: { ...be.original }, modificationNotes: be.modificationNotes };
      });
      pe && B.push(pe);
    }
    const ge = /* @__PURE__ */ new Map();
    for (const me of R) {
      const pe = O(me);
      if (pe?.kind === "stated") {
        const be = ge.get(pe.terms.id);
        be ? be.push(me) : ge.set(pe.terms.id, [me]);
      }
    }
    for (const [me, pe] of ge)
      B.push(ce(`${me}
${pe.slice().sort().join(`
`)}`, () => {
        const be = f.origin.get(pe[0]), Ee = [...new Set(pe.map((je) => dr(f.origin.get(je).header.author ?? "")).filter(Boolean))], ve = S.get(pe[0]);
        return pa({ title: pe.length > 1 ? `${M(pe[0])} and ${pe.length - 1} more files` : M(pe[0]), author: Ee.join("; "), licence: ve.terms }, { bytes: new TextEncoder().encode(be.text), format: "ldraw" }, `${Cs} Files: ${pe.map((je) => je === zn ? i : je).join(", ")}`, /* @__PURE__ */ new Date(`${j}T00:00:00Z`));
      }));
    return de.set(Te, B), B;
  }, m = /* @__PURE__ */ new Set(), y = [], d = /* @__PURE__ */ new Map(), $ = {}, N = [], z = (Q, G, he, Te) => {
    let qe = G.slice(0, 150) || i;
    for (let pe = 2; m.has(qe); pe++)
      qe = `${G.slice(0, 140)} ${pe}`;
    m.add(qe);
    const R = [], O = [];
    for (const { mesh: pe } of Q) {
      const be = R.length;
      for (const Ee of pe.verts)
        R.push(Ee);
      for (const [Ee, ve, je] of pe.faces)
        O.push(Ee + be, ve + be, je + be);
    }
    const B = [1 / 0, 1 / 0, 1 / 0], xe = [-1 / 0, -1 / 0, -1 / 0];
    for (const pe of R)
      for (let be = 0; be < 3; be++)
        B[be] = Math.min(B[be], pe[be]), xe[be] = Math.max(xe[be], pe[be]);
    const F = B.map((pe, be) => qo((pe + xe[be]) / 2)), ge = $e(), me = [...new Set(Q.flatMap(p))];
    if (U.nodes[ge] = {
      id: ge,
      kind: "mesh",
      name: qe,
      color: `#${ko(J, he).hex.toLowerCase()}`,
      transform: { ...at(), position: F },
      positions: R.flatMap((pe) => pe.map((be, Ee) => qo(be - F[Ee]))),
      indices: O,
      ...Te ? { surface: !0 } : {},
      ...Te || n.reference ? { reference: !0 } : {},
      ...me.length ? { provenance: me } : {}
    }, U.roots.push(ge), Q.length === 1 && n.split !== "colour") {
      const pe = Q[0];
      d.set(pe.instance, ge);
      const be = pe.instance ? fn(pe.name).replace(/\.dat$/, "") : "", Ee = ko(J, he), ve = oe(pe);
      be && tu.test(be) && nu.test(he) && ($[ge] = { part: be, colour: he, colourName: Ee.name.slice(0, 64), ...ve ? { title: ve.slice(0, 160) } : {} });
    }
    if (!Te) {
      const pe = (je) => +Q.reduce((Re, Ue) => Re + je(Ue), 0).toFixed(2), be = Q.reduce((je, Re) => je + Re.report.volume, 0), Ee = Q.reduce((je, Re) => je + Re.doubled * Re.report.volume, 0) / be, ve = { name: qe, closedSide: Q.some((je) => je.visible.count > 0 || (je.repair?.look.unfinished ?? 0) > au), closedMm2: pe((je) => je.visible.areaMm2), hiddenMm2: pe((je) => je.repair?.unseenMm2 ?? 0), sheetsMm2: pe((je) => je.repair?.sheets.areaMm2 ?? 0), countedTwice: Ee >= Nd ? +(Ee * 100).toFixed(1) : 0 };
      (ve.closedSide || ve.hiddenMm2 >= 1 || ve.sheetsMm2 || ve.countedTwice) && N.push(ve);
    }
    Te && (y.push({ name: qe, openEdges: Q.reduce((pe, be) => pe + be.report.boundaryEdges + be.report.nonManifoldEdges, 0), reason: Q[0].reason ?? "unclosed" }), U.version = 30);
  }, Z = (Q) => Q.report.watertight && Ca({ ...Q.mesh, verts: Q.mesh.verts.map((G) => G.map(qo)) }).watertight, q = (Q) => {
    const G = oe(Q), he = Q.instance ? Q.name.replace(/^.*[\\/]/, "").replace(/\.(dat|ldr)$/i, "") : "";
    return G && he ? `${G} (${he})` : he || i;
  };
  if (n.split === "colour") {
    const Q = /* @__PURE__ */ new Map();
    for (const G of K)
      if (Z(G)) {
        const he = Q.get(G.colour);
        he ? he.push(G) : Q.set(G.colour, [G]);
      }
    for (const [G, he] of Q)
      z(he, `${i} ${ko(J, G).name.replace(/_/g, " ")}`, G, !1);
    for (const G of K)
      Z(G) || z([G], q(G), G.colour, !0);
  } else
    for (const Q of K)
      z([Q], q(Q), Q.colour, !Z(Q));
  const ue = n.split === "colour" ? null : Rd(b.steps, d, U.roots, (Q) => f.get(Q) ?? [], f, (Q) => dr(f.origin.get(Q)?.header.title ?? "") || Q.replace(/\.(ldr|dat|mpd)$/i, ""), a);
  if (ue && (!("part" in t) && ue.steps.length || Object.keys($).length)) {
    const Q = "part" in t ? [] : ue.steps, G = Q.some((he) => he.view !== void 0);
    U.instructions = { version: 1, steps: Q, ...ue.subassemblies.length && !("part" in t) ? { subassemblies: ue.subassemblies } : {}, ...Object.keys($).length ? { parts: $ } : {} }, U.version = Math.max(U.version, G ? la : ua);
  }
  if (V.records.length) {
    U.provenance = V;
    const Q = V.records.some((G) => G.asset.licence.review === "declared");
    U.version = Math.max(U.version, Q ? xr : 5);
  }
  const W = f.origin.get(zn), ie = Zi([...I(f.origin.keys()), ...W?.header.license ? [{ name: i, ...W }] : []]), re = {
    title: i,
    bodies: U.roots.length,
    parts: b.instances,
    triangles: K.reduce((Q, G) => Q + G.mesh.faces.length, 0),
    sizeMm: _.size.map((Q) => +Q.toFixed(2)),
    holesCapped: K.reduce((Q, G) => Q + G.holes.capped, 0),
    surfaces: y,
    approximate: N,
    multicoloured: K.filter((Q) => new Set(Q.mesh.faces.map((G) => G[3])).size > 1).length,
    uncertifiedFaces: b.uncertified,
    ...e ? { library: e.label } : {},
    filesRead: f.fetched,
    credits: {
      files: ie.library.length,
      authors: ie.authors,
      licences: ie.licenses,
      unlicensed: [...S].filter(([Q, G]) => G.kind === "none" && f.origin.get(Q).source === "library").map(([Q]) => f.origin.get(Q).rel),
      own: ie.local.filter((Q) => S.get(Q.name)?.kind === "none").map((Q) => Q.name),
      stated: [...S].flatMap(([Q, G]) => G.kind === "stated" ? [{ name: M(Q), licence: G.terms.id }] : [])
    },
    steps: ue && !("part" in t) ? ue.fileSteps : 0,
    subassemblies: ue && !("part" in t) ? ue.subassemblies.length : 0
  };
  return { fragment: U, report: re, creditsText: Sd(ie, { title: i, ...te ? { libraryDate: te } : {} }) };
}
function Pd(e) {
  let t = 0, n = !1;
  for (const o of e)
    ou(o) ? (n && t++, n = !1) : /^\s*1\s/.test(o) && (n = !0);
  return t + (n ? 1 : 0);
}
function Rd(e, t, n, o, r, s, i) {
  const a = /* @__PURE__ */ new Map(), c = (J, I = 0) => {
    const j = a.get(J);
    if (j !== void 0)
      return j;
    if (I > 64)
      return 0;
    let te = 0;
    for (const le of gr(o(J)))
      te += r.isPart(le) ? 1 : c(fn(le), I + 1);
    return a.set(J, te), te;
  }, f = /* @__PURE__ */ new Map(), b = /* @__PURE__ */ new Map(), g = (J, I, j) => {
    let te = b.get(J);
    te || b.set(J, te = /* @__PURE__ */ new Map());
    const le = te.get(I);
    le ? le.push(j) : te.set(I, [j]);
  }, M = /* @__PURE__ */ new Set();
  for (const [J, I] of [...t].sort((j, te) => j[0] - te[0])) {
    const j = (e.get(J) ?? []).filter((U) => U.file !== "");
    if (!j.length) {
      g("", 0, I), M.add(I);
      continue;
    }
    let te = "", le = j[0].step, H;
    for (let U = 1; U < j.length && !H; U++) {
      const V = j[U].file;
      if (r.origin.get(V)?.source === "local" && gr(o(j[U - 1].file)).length < 2) {
        le = j[U].step;
        continue;
      }
      if (r.origin.get(V)?.source !== "local" || c(V) < 2)
        continue;
      const oe = `${te}>${le}>${V}`;
      let se = f.get(oe);
      if (se || f.set(oe, se = { key: oe, file: V, parent: te, step: le, uses: [], copies: [], id: $e() }), se.uses.includes(j[U].use) || se.uses.push(j[U].use), j[U].use !== se.uses[0]) {
        H = se;
        break;
      }
      te = oe, le = j[U].step;
    }
    H ? H.copies.push(I) : g(te, le, I), M.add(I);
  }
  for (const J of n)
    M.has(J) || g("", 0, J);
  const S = /* @__PURE__ */ new Map(), w = (J, I) => {
    let j = S.get(J);
    return j || S.set(J, j = ru(o(J))), j.get(I);
  }, _ = [], D = [], T = (J, I, j = 0) => {
    if (j > 64)
      return;
    const te = b.get(J) ?? /* @__PURE__ */ new Map(), le = [...f.values()].filter((V) => V.parent === J), H = [.../* @__PURE__ */ new Set([...te.keys(), ...le.map((V) => V.step)])].sort((V, oe) => V - oe), U = I ? I.file : i;
    for (const V of H) {
      const oe = le.filter((ce) => ce.step === V);
      for (const ce of oe)
        D.push({ id: ce.id, name: s(ce.file).slice(0, 160), ...ce.uses.length > 1 ? { count: Math.min(ce.uses.length, 999) } : {}, ...ce.copies.length ? { copies: ce.copies } : {} }), T(ce.key, ce, j + 1);
      const se = te.get(V) ?? [], de = w(U, V);
      (se.length || oe.length) && _.push({ id: $e(), bodies: se, ...I ? { sub: I.id } : {}, ...oe.length ? { add: oe.map((ce) => ce.id) } : {}, ...de ? { view: de } : {} });
    }
  };
  T("");
  const K = [...r.origin].some(([J, I]) => I.source === "local" && Pd(o(J)) > 1);
  return { steps: _, subassemblies: D, fileSteps: K ? _.length : 0 };
}
function kh(e) {
  const t = (o, r = 8) => o.slice(0, r).join(", ") + (o.length > r ? ", …" : ""), n = (o, r) => o.length ? [r(t(o))] : [];
  return [
    h`Imported ${e.title} (LDraw): ${e.bodies} bodies from ${e.parts} parts, ${e.triangles} triangles, ${e.sizeMm.join(" × ")} mm.`,
    ...e.surfaces.length ? [h`${e.surfaces.length} parts came in as reference surfaces (shown, not printed or exported).`] : [],
    ...n(e.surfaces.filter((o) => o.reason === "opening").map((o) => o.name), (o) => h`Open, because closing them would cover something one can see: ${o}.`),
    ...n(e.surfaces.filter((o) => o.reason === "unclosed").map((o) => o.name), (o) => h`Open, because their gaps do not bound a surface: ${o}.`),
    ...n(e.approximate.filter((o) => o.closedSide).map((o) => o.closedMm2 ? `${o.name} (${o.closedMm2} mm²)` : o.name), (o) => h`Closed where the file leaves a side open, so the volume is approximate: ${o}.`),
    ...n(e.approximate.filter((o) => o.hiddenMm2 >= 1).map((o) => `${o.name} (${o.hiddenMm2} mm²)`), (o) => h`Closed inside, where nobody sees it, so the volume is approximate: ${o}.`),
    ...n(e.approximate.filter((o) => o.sheetsMm2).map((o) => `${o.name} (${o.sheetsMm2} mm²)`), (o) => h`Sheets without thickness made ${cu} mm thick: ${o}.`),
    ...n(e.approximate.filter((o) => o.countedTwice).map((o) => `${o.name} (${o.countedTwice} %)`), (o) => h`Volume too large by what overlapping shapes count twice: ${o}.`),
    ...e.multicoloured ? [h`${e.multicoloured} parts have several colours; each body has the one with the largest area.`] : [],
    ...e.steps ? [h`Building steps: ${e.steps} in the file${e.subassemblies ? h`, ${e.subassemblies} sub-assemblies` : ""}; steps lists them, the instructions panel makes a booklet.`] : e.subassemblies ? [h`No building steps in the file; ${e.subassemblies} sub-models became sub-assemblies. Order the steps by hand (steps).`] : [],
    ...e.uncertifiedFaces ? [h`${e.uncertifiedFaces} faces came from files without BFC certification (winding as authored).`] : [],
    ...e.library && e.filesRead ? [h`Library: ${e.library}, ${e.filesRead} files read.`] : [],
    ...e.credits.files ? [h`Credits: ${e.credits.files} files of the LDraw.org Parts Library (${e.credits.licences.join(", ")}) by ${t(e.credits.authors, 12)}. Keep the credits with the mesh when you share it; they are saved with the bodies.`] : [],
    ...e.credits.unlicensed.length ? [h`Library files without a licence line, so without recorded credits: ${t(e.credits.unlicensed)}. Check their licence before sharing.`] : [],
    ...e.credits.stated.length ? [h`Licences the files state, recorded with the bodies and not verified: ${t(e.credits.stated.map((o) => `${o.name}: ${o.licence}`))}.`] : []
  ].join(`
`);
}
const ta = 5e5, Un = (e, t = 240) => e.replace(/[\u0000-\u001f\u007f\u2028\u2029]+/g, " ").replace(/\s+/g, " ").trim().slice(0, t);
function Ld(e) {
  const t = (Math.round(e * 1e4) / 1e4).toFixed(4).replace(/\.?0+$/, "");
  return t === "-0" ? "0" : t;
}
function _d(e) {
  return `${e.replace(/\.dat$/i, "").normalize("NFKD").replace(/[^A-Za-z0-9_-]+/g, "-").replace(/^-+|-+$/g, "").slice(0, 60).toLowerCase() || "part"}.dat`;
}
function Fd(e, t = {}) {
  const n = e.filter((w) => w.indices.length);
  if (!n.length)
    throw new St(h("There is no solid body to export as an LDraw part."));
  if (n.reduce((w, _) => w + _.indices.length / 3, 0) > ta)
    throw new St(h`The bodies have more than ${ta} triangles, the limit for an LDraw part.`);
  const o = t.edgeAngle ?? 30;
  if (!Number.isFinite(o) || o < 0 || o > 180)
    throw new St(h("The edge angle must be between 0 and 180 degrees."));
  const r = new Set(n.map((w) => w.color.toLowerCase())).size > 1, s = 1 / hi, i = n.map((w) => {
    const _ = r && /^#[0-9a-f]{6}$/i.test(w.color) ? `0x2${w.color.slice(1).toUpperCase()}` : "16", D = w.positions, T = [];
    for (let K = 0; K < w.indices.length; K += 3) {
      const J = [];
      for (let I = 0; I < 3; I++) {
        const j = w.indices[K + I] * 3;
        J.push(D[j] * s, -D[j + 2] * s, D[j + 1] * s);
      }
      T.push({ c: _, v: J });
    }
    return T;
  }), a = i.flat();
  if ((t.origin ?? "bottom-center") === "bottom-center") {
    const { min: w, max: _ } = Qo(a), D = [-(w[0] + _[0]) / 2, -_[1], -(w[2] + _[2]) / 2];
    for (const { v: T } of a)
      for (let K = 0; K < 9; K++)
        T[K] += D[K % 3];
  }
  const { size: c } = Qo(a), f = _d(t.name ?? t.title ?? n[0].name), b = [`0 ${Un(t.title ?? n[0].name) || "Part"}`, `0 Name: ${f}`, `0 Author: ${Un(t.author ?? "") || "CrispCAD user"}`, "0 !LDRAW_ORG Unofficial_Part"];
  t.license && Un(t.license) && b.push(`0 !LICENSE ${Un(t.license)}`), b.push("", "0 BFC CERTIFY CCW", "", "0 // Exported by CrispCAD");
  for (const w of t.credits ?? [])
    for (const _ of w.split(/\r?\n/))
      Un(_, 4100) && b.push(`0 // ${Un(_, 4100)}`);
  const g = { triangles: 0, edgeLines: 0, conditionalLines: 0, sizeLdu: c.map((w) => +w.toFixed(2)), sizeMm: [c[0], c[2], c[1]].map((w) => +(w * hi).toFixed(2)), watertight: !0, boundaryEdges: 0, nonManifoldEdges: 0, inconsistentlyOrientedEdges: 0 }, M = [], S = Math.cos(o * Math.PI / 180);
  for (const w of i) {
    const _ = lu(w, 1e-3), { verts: D, faces: T } = _, K = (te) => D[te].map(Ld).join(" "), J = Ca(_);
    g.triangles += T.length, g.boundaryEdges += J.boundaryEdges, g.nonManifoldEdges += J.nonManifoldEdges, g.inconsistentlyOrientedEdges += J.inconsistentlyOrientedEdges, J.watertight || (g.watertight = !1);
    for (const [te, le, H, U] of T)
      b.push(`3 ${U} ${K(te)} ${K(le)} ${K(H)}`);
    const I = T.map(([te, le, H]) => uu([...D[te], ...D[le], ...D[H]])), j = /* @__PURE__ */ new Map();
    T.forEach(([te, le, H], U) => {
      for (const [V, oe, se] of [[te, le, H], [le, H, te], [H, te, le]]) {
        const de = V < oe ? `${V},${oe}` : `${oe},${V}`;
        let ce = j.get(de);
        ce || j.set(de, ce = { p: V, q: oe, faces: [] }), ce.faces.push({ f: U, opposite: se });
      }
    });
    for (const te of j.values()) {
      const le = I[te.faces[0].f], H = te.faces[1] && I[te.faces[1].f], U = le && H ? le[0] * H[0] + le[1] * H[1] + le[2] * H[2] : 1;
      te.faces.length !== 2 || U < S ? (M.push(`2 24 ${K(te.p)} ${K(te.q)}`), g.edgeLines++) : t.conditionalLines && U < 0.99999 && (M.push(`5 24 ${K(te.p)} ${K(te.q)} ${K(te.faces[0].opposite)} ${K(te.faces[1].opposite)}`), g.conditionalLines++);
    }
  }
  return M.length && b.push(""), { name: f, mime: "application/x-ldraw", text: [...b, ...M].join(`\r
`) + `\r
`, report: g };
}
function $h(e) {
  const t = e.report;
  return [
    h`${e.name}: ${t.triangles} triangles, ${t.edgeLines} edge lines, ${t.conditionalLines} conditional lines, ${t.sizeMm.join(" × ")} mm (${t.sizeLdu.join(" × ")} LDU).`,
    ...t.watertight ? [] : [h`Not a closed solid: ${t.boundaryEdges} open, ${t.nonManifoldEdges} non-manifold edges.`]
  ].join(`
`);
}
function vh(e, t, n, o = {}) {
  const r = n.length ? t.filter((g) => n.includes(g.id)) : t.filter((g) => !g.reference && !g.hole), s = r.find((g) => g.reference || g.hole);
  if (s)
    throw new St(h`${s.name} is a reference body or a hole and cannot be exported as an LDraw part.`);
  const i = Nu(e, "ldraw", { rootIds: r.map((g) => g.id), nonCommercial: o.nonCommercial }).records.flatMap(({ asset: g, modificationNotes: M }) => [
    `Contains "${g.title}" by ${g.author} (${g.sourceUrl}), licence ${g.licence.spdx}.`,
    `Attribution: ${g.licence.attribution}`,
    `Changes: ${M} Exported from a CrispCAD model, possibly edited further.`
  ]), a = o.title ?? (r.length === 1 ? r[0].name : e.title), { keepOrigin: c, nonCommercial: f, ...b } = o;
  return Fd(r, { ...b, title: a, ...c ? { origin: "keep" } : {}, credits: i });
}
class ln extends Error {
  constructor(t) {
    super(t), this.name = "KicadError";
  }
}
function Bd(e, t = 64) {
  const n = [];
  let o, r = 0;
  const s = e.length;
  for (; r < s; ) {
    const i = e[r];
    if (i <= " ") {
      r++;
      continue;
    }
    if (i === ";") {
      for (; r < s && e[r] !== `
`; )
        r++;
      continue;
    }
    if (i === "(") {
      if (n.length >= t)
        throw new ln(h("The KiCad PCB file is nested too deeply."));
      const c = [];
      if (n.length)
        n[n.length - 1].push(c);
      else {
        if (o !== void 0)
          throw new ln(h("The KiCad PCB file has unexpected trailing data."));
        o = c;
      }
      n.push(c), r++;
      continue;
    }
    if (i === ")") {
      if (!n.length)
        throw new ln(h("The KiCad PCB file has an unmatched closing parenthesis."));
      n.pop(), r++;
      continue;
    }
    if (!n.length)
      throw new ln(h("The KiCad PCB file must start with (kicad_pcb ...)."));
    if (i === '"') {
      r++;
      let c = "", f = !1;
      for (; r < s; ) {
        const b = e[r++];
        if (b === "\\" && r < s) {
          const g = e[r++];
          c += g === "n" ? `
` : g === "r" ? "\r" : g === "t" ? "	" : g;
        } else if (b === '"') {
          f = !0;
          break;
        } else
          c += b;
      }
      if (!f)
        throw new ln(h("The KiCad PCB file has an unterminated string."));
      n[n.length - 1].push(c);
      continue;
    }
    const a = r;
    for (; r < s && e[r] > " " && e[r] !== "(" && e[r] !== ")" && e[r] !== '"'; )
      r++;
    n[n.length - 1].push(e.slice(a, r));
  }
  if (n.length || !Array.isArray(o) || o[0] !== "kicad_pcb")
    throw new ln(h("The file is not a valid KiCad PCB (.kicad_pcb)."));
  return o;
}
const gc = (e) => Array.isArray(e), rt = (e, t) => e.find((n) => Array.isArray(n) && n[0] === t), un = (e, t) => e.filter((n) => Array.isArray(n) && n[0] === t), Ht = (e, t) => {
  if (!e || typeof e[t] != "string")
    return;
  const n = Number(e[t]);
  return Number.isFinite(n) ? n : void 0;
}, Lt = (e, t) => e && typeof e[t] == "string" ? e[t] : void 0, pt = (e) => {
  const t = Ht(e, 1), n = Ht(e, 2);
  return t !== void 0 && n !== void 0 ? [t, -n] : void 0;
}, Zt = (e, t) => Math.hypot(e[0] - t[0], e[1] - t[1]);
function hr(e) {
  let t = 0;
  for (let n = 0; n < e.length; n++) {
    const o = e[n], r = e[(n + 1) % e.length];
    t += o[0] * r[1] - r[0] * o[1];
  }
  return t / 2;
}
function zd(e, t, n, o = 16) {
  const r = e[0], s = e[1], i = t[0], a = t[1], c = n[0], f = n[1], b = 2 * (r * (a - f) + i * (f - s) + c * (s - a));
  if (Math.abs(b) < 1e-9)
    return [e, t, n];
  const g = r * r + s * s, M = i * i + a * a, S = c * c + f * f, w = (g * (a - f) + M * (f - s) + S * (s - a)) / b, _ = (g * (c - i) + M * (r - c) + S * (i - r)) / b, D = Math.hypot(r - w, s - _), T = Math.atan2(s - _, r - w), K = Math.atan2(a - _, i - w), J = Math.atan2(f - _, c - w), I = (V) => (V % (2 * Math.PI) + 2 * Math.PI) % (2 * Math.PI), j = I(K - T), te = I(J - T), le = j <= te ? te : te - 2 * Math.PI, H = Math.max(4, Math.min(48, Math.ceil(Math.abs(le) / (2 * Math.PI) * o * 4))), U = [];
  for (let V = 0; V <= H; V++) {
    const oe = T + le * V / H;
    U.push([w + D * Math.cos(oe), _ + D * Math.sin(oe)]);
  }
  return U[0] = e, U[U.length - 1] = n, U;
}
function Ud(e, t = 0.08) {
  const n = e.map((r) => [...r]), o = [];
  for (; n.length; ) {
    const r = n.shift();
    let s = !0;
    for (; s; ) {
      s = !1;
      const i = r[r.length - 1], a = r[0];
      if (r.length >= 3 && Zt(a, i) <= t)
        break;
      let c = -1, f = t, b = !1;
      for (let g = 0; g < n.length; g++) {
        const M = n[g], S = Zt(i, M[0]), w = Zt(i, M[M.length - 1]);
        S <= f && (f = S, c = g, b = !1), w <= f && (f = w, c = g, b = !0);
      }
      if (c >= 0) {
        const g = n.splice(c, 1)[0];
        b && g.reverse(), r.push(...g.slice(1)), s = !0;
      }
    }
    if (r.length >= 4 && Zt(r[0], r[r.length - 1]) <= t && r.pop(), r.length >= 3) {
      const i = [];
      for (const a of r)
        (!i.length || Zt(i[i.length - 1], a) > 1e-4) && i.push(a);
      i.length >= 3 && Zt(i[0], i[i.length - 1]) <= 1e-4 && i.pop(), i.length >= 3 && o.push(i);
    }
  }
  return o;
}
function Vd(e, t, n = 48) {
  const o = [];
  for (let r = 0; r < n; r++) {
    const s = 2 * Math.PI * r / n;
    o.push([e[0] + t * Math.cos(s), e[1] + t * Math.sin(s)]);
  }
  return o;
}
function Jd(e, t, n = 24) {
  const o = t / 2, r = Math.max(0, e / 2 - o), s = [], i = Math.max(6, Math.round(n / 2));
  for (let a = 0; a <= i; a++) {
    const c = -Math.PI / 2 + Math.PI * a / i;
    s.push([r + o * Math.cos(c), o * Math.sin(c)]);
  }
  for (let a = 0; a <= i; a++) {
    const c = Math.PI / 2 + Math.PI * a / i;
    s.push([-r + o * Math.cos(c), o * Math.sin(c)]);
  }
  return s;
}
function qd(e) {
  for (const t of un(e, "property")) {
    const n = (Lt(t, 1) ?? "").trim().toLowerCase();
    if (n === "height" || n === "height_mm" || n === "3d_height" || n === "z_height") {
      const o = (Lt(t, 2) ?? "").trim().replace(/\s*mm$/i, ""), r = Number(o);
      if (Number.isFinite(r) && r > 0 && r <= 500)
        return r;
    }
  }
}
function Yd(e, t, n, o) {
  const r = t.toLowerCase(), s = e.toUpperCase();
  return /mountinghole|fiducial|testpoint|logo|silkscreen/.test(r) || /^(H|MH|TP|FID)\d/.test(s) ? 0 : /usb|hdmi|rj45|ethernet|jack|barrel|dc_jack|jst|molex|pinheader|pinsocket|terminalblock|din|sma|bnc/.test(r) || /^(J|CN|CON|P)\d/.test(s) ? /usb_c|usb-c/.test(r) ? 3.5 : 8.5 : /sw_|switch|button|tact|push|slide/.test(r) || /^(SW|BTN|S)\d/.test(s) ? 5 : /relay|transformer|buzzer|speaker|battery|holder/.test(r) ? 10 : /cp_radial|electrolytic|to-220|to-92|dip|sip/.test(r) ? 8 : /qfn|qfp|soic|tssop|ssop|bga|sot|ic|esp32|stm32|atmega|mcu/.test(r) || /^(U|IC)\d/.test(s) ? Math.min(4, Math.max(1.2, Math.min(n, o) * 0.25)) : /led|diode|0402|0603|0805|1206/.test(r) || /^(R|C|L|D|LED|FB|Q)\d/.test(s) ? 1.5 : 2.5;
}
function na(e, t) {
  const n = t * Math.PI / 180, o = Math.cos(n), r = Math.sin(n);
  return [e[0] * o - e[1] * r, e[0] * r + e[1] * o];
}
function Kd(e, t) {
  const n = t === "bottom" ? [["B.CrtYd"], ["B.Fab"], ["B.SilkS", "B.Silkscreen"]] : [["F.CrtYd"], ["F.Fab"], ["F.SilkS", "F.Silkscreen"]];
  for (const a of n) {
    let c = 1 / 0, f = -1 / 0, b = 1 / 0, g = -1 / 0;
    const M = (w, _) => {
      w < c && (c = w), w > f && (f = w), _ < b && (b = _), _ > g && (g = _);
    }, S = (w) => {
      const _ = Lt(rt(w, "layer"), 1);
      return _ !== void 0 && a.includes(_);
    };
    for (const w of e) {
      if (!gc(w))
        continue;
      const _ = w[0];
      if ((_ === "fp_line" || _ === "fp_rect") && S(w)) {
        const D = pt(rt(w, "start")), T = pt(rt(w, "end"));
        D && M(D[0], D[1]), T && M(T[0], T[1]);
      } else if (_ === "fp_circle" && S(w)) {
        const D = pt(rt(w, "center")), T = pt(rt(w, "end"));
        if (D && T) {
          const K = Zt(D, T);
          M(D[0] - K, D[1] - K), M(D[0] + K, D[1] + K);
        }
      } else if (_ === "fp_poly" && S(w)) {
        const D = rt(w, "pts");
        if (D)
          for (const T of un(D, "xy")) {
            const K = pt(T);
            K && M(K[0], K[1]);
          }
      }
    }
    if (Number.isFinite(c) && f - c > 0.1 && g - b > 0.1)
      return { minX: c, maxX: f, minY: b, maxY: g };
  }
  let o = 1 / 0, r = -1 / 0, s = 1 / 0, i = -1 / 0;
  for (const a of un(e, "pad")) {
    const c = pt(rt(a, "at")), f = rt(a, "size"), b = (Ht(f, 1) ?? 0) / 2, g = (Ht(f, 2) ?? b * 2) / 2;
    c && (o = Math.min(o, c[0] - b), r = Math.max(r, c[0] + b), s = Math.min(s, c[1] - g), i = Math.max(i, c[1] + g));
  }
  return Number.isFinite(o) && r - o > 0.1 && i - s > 0.1 ? { minX: o, maxX: r, minY: s, maxY: i } : null;
}
function Sh(e, t, n = {}) {
  const o = n.maxBytes ?? 16777216, r = typeof t == "string" ? t : new TextDecoder().decode(t);
  if (r.length > o)
    throw new ln(h`The KiCad PCB file exceeds the ${(o / (1024 * 1024)).toFixed(0)} MiB limit.`);
  const s = Bd(r), i = n.minHoleMm ?? 1.2, a = rt(s, "general"), c = n.thicknessMm ?? Ht(rt(a ?? [], "thickness"), 1) ?? 1.6;
  if (!(c >= 0.1 && c <= 50))
    throw new ln(h("The KiCad board thickness must lie between 0.1 and 50 mm."));
  const f = [], b = [];
  for (const ie of s) {
    if (!gc(ie))
      continue;
    const re = ie[0];
    if (Lt(rt(ie, "layer"), 1) === "Edge.Cuts") {
      if (re === "gr_rect") {
        const G = pt(rt(ie, "start")), he = pt(rt(ie, "end"));
        if (G && he) {
          const Te = Math.min(G[0], he[0]), qe = Math.max(G[0], he[0]), R = Math.min(G[1], he[1]), O = Math.max(G[1], he[1]);
          qe - Te > 1e-4 && O - R > 1e-4 && f.push([[Te, R], [qe, R], [qe, O], [Te, O]]);
        }
      } else if (re === "gr_circle") {
        const G = pt(rt(ie, "center")), he = pt(rt(ie, "end"));
        if (G && he) {
          const Te = Zt(G, he);
          Te > 1e-4 && f.push(Vd(G, Te));
        }
      } else if (re === "gr_poly") {
        const G = rt(ie, "pts");
        if (G) {
          const he = un(G, "xy").map(pt).filter((Te) => !!Te);
          he.length >= 3 && f.push(he);
        }
      } else if (re === "gr_line") {
        const G = pt(rt(ie, "start")), he = pt(rt(ie, "end"));
        G && he && Zt(G, he) > 1e-5 && b.push([G, he]);
      } else if (re === "gr_arc") {
        const G = pt(rt(ie, "start")), he = pt(rt(ie, "mid")), Te = pt(rt(ie, "end"));
        if (G && he && Te)
          b.push(zd(G, he, Te));
        else if (G && Te) {
          const qe = Ht(rt(ie, "angle"), 1);
          if (qe !== void 0) {
            const R = Zt(G, Te), O = Math.atan2(Te[1] - G[1], Te[0] - G[0]), B = -qe * Math.PI / 180, xe = Math.max(4, Math.min(48, Math.ceil(Math.abs(B) / (2 * Math.PI) * 64))), F = [];
            for (let ge = 0; ge <= xe; ge++) {
              const me = O + B * ge / xe;
              F.push([G[0] + R * Math.cos(me), G[1] + R * Math.sin(me)]);
            }
            b.push(F);
          }
        }
      }
    }
  }
  if (f.push(...Ud(b)), !f.length)
    throw new ln(h("The KiCad PCB has no closed board outline on Edge.Cuts."));
  f.sort((ie, re) => Math.abs(hr(re)) - Math.abs(hr(ie)));
  const g = f[0], M = f.slice(1), S = g.map((ie) => ie[0]), w = g.map((ie) => ie[1]), _ = Math.min(...S), D = Math.max(...S), T = Math.min(...w), K = Math.max(...w), J = (_ + D) / 2, I = (T + K) / 2, j = D - _, te = K - T, le = (ie) => [Number((ie[0] - J).toFixed(4)), Number((ie[1] - I).toFixed(4))], H = g.map(le);
  hr(H) < 0 && H.reverse();
  const U = M.map((ie) => {
    const re = ie.map(le);
    return hr(re) > 0 && re.reverse(), re;
  }), V = [...un(s, "footprint"), ...un(s, "module")], oe = [], se = [];
  let de = 0, ce = 0, p = 0;
  for (const ie of V) {
    const re = Lt(ie, 1) ?? "", Q = rt(ie, "at"), G = pt(Q) ?? [0, 0], he = Ht(Q, 3) ?? 0, qe = (Lt(rt(ie, "layer"), 1) ?? "F.Cu") === "B.Cu" ? "bottom" : "top";
    let R = "", O = "";
    for (const Ee of un(ie, "property")) {
      const ve = Lt(Ee, 1), je = Lt(Ee, 2) ?? "";
      ve === "Reference" ? R = je : ve === "Value" && (O = je);
    }
    if (!R || !O)
      for (const Ee of un(ie, "fp_text")) {
        const ve = Lt(Ee, 1), je = Lt(Ee, 2) ?? "";
        ve === "reference" && !R ? R = je : ve === "value" && !O && (O = je);
      }
    for (const Ee of un(ie, "pad")) {
      const ve = Lt(Ee, 2);
      if (ve !== "thru_hole" && ve !== "np_thru_hole")
        continue;
      const je = rt(Ee, "drill");
      if (!je)
        continue;
      const Re = Lt(je, 1) === "oval", Ue = Ht(je, Re ? 2 : 1), Ge = Re ? Ht(je, 3) : void 0;
      if (Ue === void 0 || Ue <= 0)
        continue;
      if (Math.max(Ue, Ge ?? Ue) < i) {
        de++;
        continue;
      }
      const ut = rt(Ee, "at"), nn = pt(ut) ?? [0, 0], hn = Ht(ut, 3) ?? 0, Dn = na(nn, he), Gn = G[0] + Dn[0] - J, Qn = G[1] + Dn[1] - I;
      if (Re && Ge !== void 0 && Math.abs(Ue - Ge) > 0.05) {
        const Mr = Math.max(Ue, Ge), er = Math.min(Ue, Ge), lo = hn + (Ge > Ue ? 90 : 0);
        oe.push({
          xMm: Number(Gn.toFixed(4)),
          yMm: Number(Qn.toFixed(4)),
          diameterMm: er,
          slotLengthMm: Mr,
          angleDeg: Number(lo.toFixed(3)),
          plated: ve === "thru_hole"
        });
      } else
        oe.push({
          xMm: Number(Gn.toFixed(4)),
          yMm: Number(Qn.toFixed(4)),
          diameterMm: Ue,
          plated: ve === "thru_hole"
        });
    }
    const B = Kd(ie, qe);
    if (!B)
      continue;
    const xe = B.maxX - B.minX, F = B.maxY - B.minY, ge = qd(ie), me = ge ?? Yd(R, re, xe, F);
    if (!(me > 0))
      continue;
    ge !== void 0 ? ce++ : p++;
    const pe = [(B.minX + B.maxX) / 2, (B.minY + B.maxY) / 2], be = na(pe, he);
    se.push({
      reference: R || re || "Part",
      value: O,
      footprint: re,
      side: qe,
      xMm: Number((G[0] + be[0] - J).toFixed(4)),
      yMm: Number((G[1] + be[1] - I).toFixed(4)),
      widthMm: Number(xe.toFixed(3)),
      depthMm: Number(F.toFixed(3)),
      heightMm: Number(me.toFixed(3)),
      heightSource: ge !== void 0 ? "property" : "estimated"
    });
  }
  const m = e.replace(/\.kicad_pcb$/i, "").trim() || "KiCad board", y = wr(m);
  y.sketches = {};
  const d = $e(), $ = {
    version: 1,
    id: d,
    name: `${m} outline`,
    plane: "XY",
    profile: { kind: "outline", id: $e(), points: H }
  };
  y.sketches[d] = $;
  const N = $e(), z = {
    id: N,
    kind: "extrusion",
    featureVersion: 1,
    sketchId: d,
    distance: c,
    symmetric: !1,
    name: `${m} PCB`,
    color: "#2d7a47",
    transform: at(),
    reference: !0
  };
  y.nodes[N] = z;
  let Z = N;
  const q = [], ue = c + 1;
  for (const ie of U) {
    const re = $e(), Q = $e(), G = hr(ie) < 0 ? [...ie].reverse() : ie;
    y.sketches[Q] = {
      version: 1,
      id: Q,
      name: "Board cutout",
      plane: "XY",
      profile: { kind: "outline", id: $e(), points: G }
    }, y.nodes[re] = {
      id: re,
      kind: "extrusion",
      featureVersion: 1,
      sketchId: Q,
      distance: ue,
      symmetric: !1,
      name: "Board cutout",
      color: "#2d7a47",
      transform: { position: [0, 0, -0.5], rotation: [0, 0, 0], scale: [1, 1, 1] },
      reference: !0
    }, q.push(re);
  }
  for (const ie of oe) {
    const re = $e();
    if (ie.slotLengthMm && ie.slotLengthMm > ie.diameterMm) {
      const Q = $e();
      y.sketches[Q] = {
        version: 1,
        id: Q,
        name: "Slot hole",
        plane: "XY",
        profile: { kind: "outline", id: $e(), points: Jd(ie.slotLengthMm, ie.diameterMm) }
      }, y.nodes[re] = {
        id: re,
        kind: "extrusion",
        featureVersion: 1,
        sketchId: Q,
        distance: ue,
        symmetric: !1,
        name: "Slot hole",
        color: "#2d7a47",
        transform: { position: [ie.xMm, ie.yMm, -0.5], rotation: [0, 0, ie.angleDeg ?? 0], scale: [1, 1, 1] },
        reference: !0
      };
    } else
      y.nodes[re] = {
        id: re,
        kind: "cylinder",
        radius: ie.diameterMm / 2,
        height: ue,
        segments: 32,
        name: "Board hole",
        color: "#2d7a47",
        transform: { position: [ie.xMm, ie.yMm, c / 2], rotation: [0, 0, 0], scale: [1, 1, 1] },
        reference: !0
      };
    q.push(re);
  }
  if (q.length) {
    const ie = $e();
    y.nodes[ie] = {
      id: ie,
      kind: "boolean",
      operation: "subtract",
      inputs: [N, ...q],
      name: `${m} PCB`,
      color: "#2d7a47",
      transform: at(),
      reference: !0
    }, Z = ie;
  }
  if (y.roots.push(Z), se.length) {
    const ie = [];
    for (const re of se) {
      const Q = $e(), G = re.side === "top" ? c + re.heightMm / 2 : -re.heightMm / 2;
      y.nodes[Q] = {
        id: Q,
        kind: "box",
        size: [re.widthMm, re.depthMm, re.heightMm],
        name: re.value ? `${re.reference} (${re.value})` : re.reference,
        color: "#3b4252",
        transform: { position: [re.xMm, re.yMm, G], rotation: [0, 0, 0], scale: [1, 1, 1] },
        reference: !0
      }, ie.push(Q);
    }
    if (ie.length === 1)
      y.roots.push(ie[0]);
    else {
      const re = $e();
      y.nodes[re] = {
        id: re,
        kind: "boolean",
        operation: "union",
        inputs: ie,
        name: `${m} components`,
        color: "#3b4252",
        transform: at(),
        reference: !0
      }, y.roots.push(re);
    }
  }
  return y.version = Math.max(y.version, 16), {
    fragment: Xt(y),
    report: {
      fileName: e,
      sizeMm: [Number(j.toFixed(3)), Number(te.toFixed(3)), Number(c.toFixed(3))],
      offsetMm: [Number(J.toFixed(3)), Number(I.toFixed(3))],
      cutoutCount: U.length,
      holeCount: oe.length,
      skippedSmallHoles: de,
      componentCount: se.length,
      explicitHeightCount: ce,
      estimatedHeightCount: p,
      holes: oe,
      components: se
    }
  };
}
function Ah(e) {
  const [t, n, o] = e.sizeMm;
  return `${[
    h`Imported KiCad board ${e.fileName} as reference: ${t.toFixed(1)} × ${n.toFixed(1)} × ${o.toFixed(2)} mm`,
    h`${String(e.holeCount)} holes${e.cutoutCount ? h`, ${String(e.cutoutCount)} cutouts` : ""}`,
    h`${String(e.componentCount)} components (${String(e.explicitHeightCount)} explicit heights, ${String(e.estimatedHeightCount)} estimated)`
  ].join("; ")}.`;
}
export {
  is as ATTRIBUTION_3MF_PARTS,
  Ih as BrepFormatError,
  jh as DEFAULT_FDM_SLICE_SETTINGS,
  ip as DEFAULT_PRINTABILITY_SETTINGS,
  jp as DEFAULT_VIEW,
  Oh as FREECAD_LIMITS_DESKTOP,
  Dh as FREECAD_LIMITS_TABLET,
  Th as FreecadError,
  Nh as GeometryResourceLimitError,
  Ph as IDENTITY_PLACEMENT,
  ln as KicadError,
  Od as LDRAW_LIMITS_DESKTOP,
  wh as LDRAW_LIMITS_TABLET,
  Rh as LDRAW_MIRROR_URL,
  Lf as LOST_VOLUME_SHARE,
  lc as LYL_LIMITS_DESKTOP,
  gh as LYL_LIMITS_TABLET,
  Uo as LYL_READER_VERSION,
  od as LYL_SCHEMAS,
  St as LdrawError,
  Qi as LdrawMissingError,
  Nt as LylError,
  bp as MAX_MANUFACTURING_FINDINGS,
  $p as MAX_OVERLAP_BODIES,
  dh as MESH_IMPORT_FORMATS,
  If as MODEL_LIBRARY_MESH_CHECK_VERSION,
  oo as MODEL_LIBRARY_MESH_MAX_BYTES,
  Xn as MODEL_LIBRARY_MESH_MAX_TRIANGLES,
  ap as PRINTABILITY_CHECK_VERSION,
  Tf as RENDER_VIEWS,
  Lh as SLICER_ROLE_INFILL,
  _h as SLICER_ROLE_INNER_WALL,
  Fh as SLICER_ROLE_OUTER_WALL,
  Bh as SLICER_ROLE_SKIN,
  zh as SLICER_ROLE_SKIRT,
  cp as TriangleBvh,
  Uh as assemblyCutJogs,
  Vh as blobSource,
  Op as bookletPdf,
  wp as checkManufacturing,
  Ap as checkMechanism,
  Wl as checkMeshTopology,
  lp as checkMinWall,
  Of as checkModelLibrarySTL,
  up as checkPrintability,
  lh as compareModelChange,
  Np as composePlacements,
  Jh as createGeometryKernel,
  uh as describeLoss,
  fh as describePieces,
  Vi as encodePNG,
  qh as entriesLdrawLibrary,
  nh as export3MF,
  rh as exportAttributed3MF,
  oh as exportAttributedSTL,
  vh as exportDocumentLdraw,
  Fd as exportLdrawPart,
  pp as exportMeshIssues,
  Jf as exportOBJ,
  ph as exportOBJArchive,
  Cf as exportSTL,
  rd as exportURDF,
  mh as exportURDFArchive,
  Yh as firstMaterial,
  mp as formatExportMeshIssues,
  Ah as formatKicadReport,
  $h as formatLdrawExport,
  kh as formatLdrawReport,
  bh as formatLylReport,
  Kh as getBundledFontData,
  Zf as import3MF,
  cc as importMeshFile,
  Vf as importOBJ,
  Yf as importPLY,
  nc as importSTL,
  ah as insertKcadCatalogModel,
  sh as insertModelLibrarySTL,
  ih as insertModelLibrarySource,
  fu as inspectBodies,
  Mp as inspectSurfaceBlends,
  Pp as invertPlacement,
  Wh as isFreecadFileName,
  Rp as isIdentityPlacement,
  Df as kcadCatalogFragment,
  Sh as kicadImport,
  _d as ldrawFileName,
  Mh as ldrawImport,
  Xh as ldrawLibraryPath,
  Td as ldrawPartName,
  yh as lylImport,
  du as massProperties,
  vp as materialMeasures,
  Cp as measureDesign,
  hh as meshFileFragment,
  _f as meshPieces,
  Hh as normalizeFdmSettings,
  Zh as openLdrawMirror,
  Gh as openZipLdrawLibrary,
  rc as orientShells,
  xh as packLdrawModel,
  Qh as packedColor,
  Uf as parseMTL,
  Lp as planFreecadImport,
  ep as probeSections,
  Dp as rasterize,
  tp as readBrepTopology,
  np as readFreecadDocument,
  wd as readLylMesh,
  ad as readLylProject,
  ch as renderBodies,
  dp as repairMesh,
  _p as rotateVector,
  Hr as scriptParts,
  rp as sectionFrame,
  Fp as sketchIslands,
  Bp as sketchLoops,
  op as sliceBodiesForFdm,
  gp as symmetricEigen
};
