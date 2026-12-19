var Cc = Object.defineProperty;
var Ic = (e, t, n) => t in e ? Cc(e, t, { enumerable: !0, configurable: !0, writable: !0, value: n }) : e[t] = n;
var Ne = (e, t, n) => Ic(e, typeof t != "symbol" ? t + "" : t, n);
import { r as St, b7 as _t, $ as Qt, t as h, b8 as ut, aJ as Zr, ag as fs, b9 as ds, ba as Cr, b1 as Ht, bb as wr, bc as oa, bd as jc, aS as ve, be as Oc, bf as Dc, bg as Ls, bh as wo, bi as Tc, bj as _s, bk as Ir, bl as Fs, bm as Bs, bn as sa, bo as zs, bp as xo, bq as Nc, br as ln, bs as Us, bt as qo, bu as Pc, bv as Qr, bw as ia, bx as Yo, by as Rc, bz as Vs, bA as aa, bB as Lc, bC as _c, u as Yn, bD as Js, bE as Fc, bF as Ko, bG as qs, bH as Ys, bI as Bc, bJ as zc, bK as Uc, bL as Vc, bM as ca, bN as la, bO as xn, ao as Jc, aa as qc, bP as Yc, bQ as hs, bR as Kc, bS as Wc, bT as Xc, bU as jr, bV as ua, bW as fa, bX as Hc, bY as Ks, bZ as Gc, b_ as Ws, b$ as da, c0 as Zc, c1 as Jn, c2 as Or, c3 as Qc, c4 as ha, c5 as Wo, c6 as pa, aB as at, c7 as Xs, c8 as el, c9 as Dr, ca as tl, cb as Xo, cc as nl, cd as xr, ce as ma, cf as rl, cg as Hs, ch as Gs, ci as Zs, cj as Qs, ck as ga, cl as Ho, cm as ya, cn as ol, b6 as or, as as ei, co as ti, cp as sl, cq as il, cr as al, cs as cl, ct as ll, cu as ni, cv as ri, cw as ul, cx as oi, cy as si, cz as ii, cA as ai, cB as fl, cC as dl, cD as hl, cE as pl, cF as ci, cG as ml, cH as li, cI as ui, cJ as gl, cK as yl, cL as bl, cM as wl, cN as xl, aX as fi, cO as Ml, cP as kl, cQ as $l, cR as vl, cS as Sl, cT as Al, cU as El, cV as ba, cW as wa, cX as Cl, cY as Il, cZ as jl, c_ as Ol, c$ as Dl, d0 as Tl, d1 as xa, d2 as Ma, at as Nl, d3 as Pl, d4 as Rl, d5 as Ll, N as ps, d6 as ka, ad as $a, d7 as _l, a3 as Fl, d8 as Zn, a0 as Wn, d9 as qr, da as va, db as ms, dc as pr, dd as di, de as Bl, df as zl, dg as Ul, dh as Vl, di as Jl, dj as tn, dk as io, dl as Sa, dm as ql, dn as Yl, dp as Kl, z as Wl, dq as Aa, aR as gs, w as Xl, e as Hl, dr as Gl, ds as Nt, dt as Zl, du as hi, dv as Ea, dw as Ca, dx as vt, dy as Ql, dz as dn, dA as Go, dB as eu, dC as tu, dD as Mo, dE as gr, dF as nu, dG as ru, dH as ou, dI as su, dJ as iu, o as pi } from "./geometry.worker-CXu7fbYA.js";
import { aV as Th, dK as Nh, aP as Ph, dL as Rh, aQ as Lh, dM as _h, F as Fh, dN as Bh, a as zh, c as Uh, S as Vh, b as Jh, d as qh, dO as Yh, dP as Kh, dQ as Wh, dR as Xh, dS as Hh, dT as Gh, dU as Zh, dV as Qh, n as ep, dW as tp, dX as np, dY as rp, dZ as op, aU as sp, aO as ip, d_ as ap, d$ as cp } from "./geometry.worker-CXu7fbYA.js";
import { D as up, P as fp, T as dp, b as hp, c as pp } from "./printability-DTo7oKO2.js";
import { t as au, b as Zo, a as cu, m as Ia, S as lu, c as uu, w as fu, n as du } from "./mesh-repair-BJc3o1LF.js";
import { r as gp } from "./mesh-repair-BJc3o1LF.js";
import { inspectBodies as hu, massProperties as pu } from "./inspect-CDnnaAjC.js";
import { exportMeshIssues as bp, formatExportMeshIssues as wp, symmetricEigen as xp } from "./inspect-CDnnaAjC.js";
import { MAX_MANUFACTURING_FINDINGS as kp, checkManufacturing as $p } from "./manufacturing-DvneCP4v.js";
import { inspectSurfaceBlends as Sp } from "./blends-DcfUwzI8.js";
import { MAX_OVERLAP_BODIES as Ep, materialMeasures as Cp } from "./materials-CN9CC_pL.js";
import { checkMechanism as jp } from "./mechanism-BjHsYXGA.js";
import { measureDesign as Dp } from "./design-measure-BVrDoio7.js";
import { D as Np, b as Pp, r as Rp } from "./booklet-DIMFebia.js";
import { c as _p, i as Fp, a as Bp, p as zp, r as Up, s as Vp, b as Jp } from "./exact/index-BhP1uYDY.js";
const mu = /* @__PURE__ */ new Set(["__proto__", "prototype", "constructor"]), gt = (e) => !!e && typeof e == "object" && !Array.isArray(e) && (Object.getPrototypeOf(e) === Object.prototype || Object.getPrototypeOf(e) === null);
function Fe(e) {
  throw new Error(`Invalid session command: ${e}`);
}
const In = (e) => typeof e == "string" && /^[a-zA-Z0-9][a-zA-Z0-9_-]{0,95}$/.test(e) && !mu.has(e);
function qt(e, t) {
  Object.keys(e).some((n) => !t.includes(n)) && Fe("unsupported property");
}
function mi(e) {
  (!Array.isArray(e) || e.length > 2e3 || !Array.from(e).every(In) || new Set(e).size !== e.length) && Fe("expected distinct object identifiers");
}
function gu(e) {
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
function gi(e) {
  (!gt(e) || typeof e.present != "boolean") && Fe("expected a before/after value"), qt(e, e.present ? ["present", "value"] : ["present"]), e.present && (Object.hasOwn(e, "value") || Fe("missing value"), gu(e.value));
}
const ja = (e) => typeof e == "string" && /^[a-zA-Z0-9_-]{1,96}$/.test(e);
function yi(e) {
  (!Array.isArray(e) || e.length > 2e3) && Fe("expected joint relationships");
  const t = /* @__PURE__ */ new Set();
  for (const n of e)
    gt(n) || Fe("expected joint relationship"), qt(n, ["id", "bodyA", "bodyB"]), (!ja(n.id) || t.has(n.id) || !In(n.bodyA) || !In(n.bodyB) || n.bodyA === n.bodyB) && Fe("invalid joint relationship"), t.add(n.id);
}
const yu = /^[A-Za-z0-9@][A-Za-z0-9@/._+-]{0,127}$/;
function Oa(e) {
  gt(e) || Fe("expected kernel identity"), qt(e, ["id", "package", "version"]), [e.id, e.package, e.version].every((t) => typeof t == "string" && yu.test(t)) || Fe("invalid kernel identity");
}
function bu(e) {
  if (gt(e) || Fe("expected command context"), qt(e, ["sketchJoints", "bodyOperations", "kernel"]), e.sketchJoints === void 0 && e.bodyOperations === void 0 && e.kernel === void 0 && Fe("expected command read dependencies"), e.kernel !== void 0 && Oa(e.kernel), e.sketchJoints !== void 0) {
    (!Array.isArray(e.sketchJoints) || !e.sketchJoints.length || e.sketchJoints.length > 256) && Fe("expected sketch joint context");
    const t = /* @__PURE__ */ new Set();
    for (const n of e.sketchJoints)
      gt(n) || Fe("expected sketch joint context"), qt(n, ["sketchId", "joints"]), (!In(n.sketchId) || t.has(n.sketchId)) && Fe("expected distinct sketch identifiers"), t.add(n.sketchId), yi(n.joints);
  }
  if (e.bodyOperations !== void 0) {
    (!Array.isArray(e.bodyOperations) || !e.bodyOperations.length || e.bodyOperations.length > 2e3) && Fe("expected body operation context");
    const t = /* @__PURE__ */ new Set();
    for (const n of e.bodyOperations) {
      gt(n) || Fe("expected body operation context"), qt(n, ["bodyId", "kind", "joints", "tracers"]), (!In(n.bodyId) || t.has(n.bodyId) || n.kind !== "mirror" && n.kind !== "pattern") && Fe("expected distinct body operation identifiers"), t.add(n.bodyId), yi(n.joints), (!Array.isArray(n.tracers) || n.tracers.length > 32) && Fe("expected tracer relationships");
      const o = /* @__PURE__ */ new Set();
      for (const r of n.tracers)
        gt(r) || Fe("expected tracer relationship"), qt(r, ["id", "bodyId"]), (!ja(r.id) || o.has(r.id) || !In(r.bodyId)) && Fe("invalid tracer relationship"), o.add(r.id);
    }
  }
}
function eo(e) {
  if ((!gt(e) || e.version !== 1) && Fe("unsupported command version"), e.kind === "undo" || e.kind === "redo")
    return qt(e, ["version", "kind"]), { version: 1, kind: e.kind };
  if (e.kind === "select")
    return qt(e, ["version", "kind", "ids"]), mi(e.ids), { version: 1, kind: "select", ids: [...e.ids] };
  e.kind !== "apply" && Fe("unknown command kind"), qt(e, ["version", "kind", "projectId", "label", "changes", "selection", "context"]), (!In(e.projectId) || typeof e.label != "string") && Fe("missing project identity or label"), mi(e.selection), e.context !== void 0 && bu(e.context), (!Array.isArray(e.changes) || !e.changes.length) && Fe("expected document changes");
  const t = [];
  for (const r of e.changes) {
    gt(r) || Fe("expected a property change"), qt(r, ["path", "before", "after"]);
    const s = r.path;
    (!Array.isArray(s) || !s.length || s.length > 128 || !Array.from(s).every((i) => typeof i == "string")) && Fe("invalid property path"), s[0] === "id" && Fe("commands must preserve the project identity"), gi(r.before), gi(r.after), nn(r.before, r.after) && Fe("empty property change"), t.push(s);
  }
  const n = t.map((r) => JSON.stringify(r)).sort();
  new Set(n).size !== n.length && Fe("duplicate property path");
  const o = new Set(n);
  for (const r of t)
    for (let s = 1; s < r.length; s++)
      o.has(JSON.stringify(r.slice(0, s))) && Fe("overlapping property paths");
  return structuredClone(e);
}
function wu(e) {
  const t = eo(e);
  return t.kind === "undo" || t.kind === "redo" ? t.kind : t.kind === "select" ? `select ${JSON.stringify(t.ids)}` : `apply ${JSON.stringify(t)}`;
}
function xu(e) {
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
    return eo({ version: 1, kind: "select", ids: r });
  const s = eo(r);
  return s.kind !== "apply" && Fe("apply requires a document command"), s;
}
const Da = (e) => JSON.parse(JSON.stringify(e)), bi = (e) => e === void 0 ? { present: !1 } : { present: !0, value: Da(e) };
function nn(e, t) {
  if (e === t)
    return !0;
  const n = (a) => typeof a == "number" && !Number.isFinite(a) ? null : a && typeof a == "object" && !Array.isArray(a) && !gt(a) ? Da(a) : a, o = n(e), r = n(t);
  if (o === r)
    return !0;
  if (Array.isArray(o) || Array.isArray(r)) {
    if (!Array.isArray(o) || !Array.isArray(r) || o.length !== r.length)
      return !1;
    for (let a = 0; a < o.length; a++)
      if (!nn(o[a] === void 0 ? null : o[a], r[a] === void 0 ? null : r[a]))
        return !1;
    return !0;
  }
  if (!gt(o) || !gt(r))
    return !1;
  const s = Object.keys(o).filter((a) => o[a] !== void 0), i = Object.keys(r).filter((a) => r[a] !== void 0);
  return s.length === i.length && s.every((a) => Object.hasOwn(r, a) && nn(o[a], r[a]));
}
function Ta(e, t) {
  const n = /* @__PURE__ */ new Map();
  function o(r) {
    if (n.has(r))
      return n.get(r);
    const s = e.nodes[r], i = !!s && (s.kind === "extrusion" || s.kind === "revolution" ? s.sketchId === t : St(s).some(o));
    return n.set(r, i), i;
  }
  return (e.joints ?? []).filter((r) => o(r.bodyA) || o(r.bodyB)).map(({ id: r, bodyA: s, bodyB: i }) => ({ id: r, bodyA: s, bodyB: i })).sort((r, s) => r.id < s.id ? -1 : r.id > s.id ? 1 : 0);
}
function Na(e, t) {
  const n = /* @__PURE__ */ new Map();
  function o(s) {
    if (n.has(s))
      return n.get(s);
    const i = s === t || St(e.nodes[s]).some(o);
    return n.set(s, i), i;
  }
  const r = (s, i) => s.id < i.id ? -1 : s.id > i.id ? 1 : 0;
  return {
    joints: (e.joints ?? []).filter((s) => o(s.bodyA) || o(s.bodyB)).map(({ id: s, bodyA: i, bodyB: a }) => ({ id: s, bodyA: i, bodyB: a })).sort(r),
    tracers: (e.tracers ?? []).filter((s) => o(s.bodyId)).map(({ id: s, bodyId: i }) => ({ id: s, bodyId: i })).sort(r)
  };
}
function wi(e) {
  if (e?.kind === "mirror")
    return { kind: e.kind, source: e.source, plane: e.plane, offset: e.offset };
  if (e?.kind === "pattern")
    return { kind: e.kind, source: e.source, pattern: e.pattern };
}
function Mu(e, t, n, o, r) {
  e.id !== t.id && Fe("commands must preserve the project identity");
  const s = [];
  function i(f, b, g) {
    if (!nn(f, b)) {
      if (gt(f) && gt(b) && g.length < 128) {
        for (const k of /* @__PURE__ */ new Set([...Object.keys(f), ...Object.keys(b)]))
          i(Object.hasOwn(f, k) ? f[k] : void 0, Object.hasOwn(b, k) ? b[k] : void 0, [...g, k]);
        return;
      }
      s.push({ path: g, before: bi(f), after: bi(b) });
    }
  }
  i(e, t, []);
  const a = Object.entries(e.sketches ?? {}).filter(([f, b]) => !nn(b, t.sketches?.[f])).map(([f]) => ({ sketchId: f, joints: Ta(e, f) })), c = Object.values(e.nodes).flatMap((f) => f.kind !== "mirror" && f.kind !== "pattern" || nn(wi(f), wi(t.nodes[f.id])) ? [] : [{ bodyId: f.id, kind: f.kind, ...Na(e, f.id) }]);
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
function xi(e, t) {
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
function ku(e, t = {}) {
  const n = e.context?.kernel;
  if (!n)
    return;
  const o = (t.kernels ?? []).find((r) => r.id === n.id && r.package === n.package);
  if (!o)
    throw new Error(`Recorded command was built with the ${n.id} kernel (${n.package} ${n.version}), which this host does not provide`);
  if (o.version !== n.version)
    throw new Error(`Recorded command is stale: it was built with ${n.package} ${n.version}, but this host has ${o.version}`);
}
function $u(e, t, n = {}) {
  if (t.projectId !== e.id)
    throw new Error("Recorded command belongs to a different project");
  ku(t, n);
  for (const r of t.context?.sketchJoints ?? [])
    if (!e.sketches || !Object.hasOwn(e.sketches, r.sketchId) || !nn(Ta(e, r.sketchId), r.joints))
      throw new Error(`Recorded command is stale: joint relationships changed for sketch ${r.sketchId}`);
  for (const r of t.context?.bodyOperations ?? [])
    if (e.nodes[r.bodyId]?.kind !== r.kind || !nn(Na(e, r.bodyId), { joints: r.joints, tracers: r.tracers }))
      throw new Error(`Recorded command is stale: joint or tracer relationships changed for ${r.kind} ${r.bodyId}`);
  for (const r of t.changes) {
    const { parent: s, key: i } = xi(e, r.path), a = Object.hasOwn(s, i) ? s[i] : void 0;
    if (r.before.present ? a === void 0 || !nn(a, r.before.value) : a !== void 0)
      throw new Error(`Recorded command is stale at ${r.path.join(".")}`);
  }
  const o = structuredClone(e);
  for (const r of t.changes) {
    const { parent: s, key: i } = xi(o, r.path);
    r.after.present ? Object.defineProperty(s, i, { value: structuredClone(r.after.value), enumerable: !0, writable: !0, configurable: !0 }) : delete s[i];
  }
  return o.id !== e.id && Fe("commands must preserve the project identity"), (!gt(o.nodes) || !t.selection.every((r) => Object.hasOwn(o.nodes, r))) && Fe("selection refers to a missing object"), o;
}
function Mi(e, t) {
  const n = wu(e);
  function o(r) {
    if (!(!r || typeof r != "object" || Object.isFrozen(r))) {
      Object.freeze(r);
      for (const s of Object.values(r))
        o(s);
    }
  }
  return o(e), Object.freeze({ command: e, text: n, summary: t });
}
const ko = /* @__PURE__ */ new WeakMap();
function ys(e) {
  if (ko.has(e))
    return ko.get(e);
  let t;
  try {
    const n = Qt(e);
    t = { loft: n.usesLoft, smooth: n.usesSmoothLoft, pairing: n.usesLoftPairing };
  } catch {
    t = void 0;
  }
  return t !== void 0 && Object.isFrozen(e) && ko.set(e, t), t;
}
function Pa(e) {
  return ys(e)?.loft;
}
function Ra(e) {
  return ys(e)?.smooth;
}
function La(e) {
  return ys(e)?.pairing;
}
function _a(e) {
  return e.version === 1 && Pa(e) === !0;
}
function vu(e, t) {
  let n = !1, o = !1, r = !1;
  for (const [s, i] of Object.entries(t.nodes)) {
    if (i.kind !== "code")
      continue;
    o || (o = Ra(i.program) === !0), r || (r = La(i.program) === !0);
    const a = e.nodes[s], c = a?.kind === "code" ? a.program : void 0;
    if (c && (c === i.program || _t(c, i.program))) {
      n || (n = i.program.version === 2);
      continue;
    }
    let f = i.program.version;
    c && f === 1 && !_a(c) && (f = 2), f === 2 && Pa(i.program) === !1 && (f = 1), f !== i.program.version && (t.nodes[s] = { ...i, program: { ...i.program, version: f } }), n || (n = f === 2);
  }
  n && t.version < 42 && (t.version = 42), o && t.version < 43 && (t.version = 43), r && t.version < 46 && (t.version = 46);
}
function Su(e) {
  if (e) {
    if (e.kind === "boolean")
      return e.inputs[0];
    if (e.kind === "exact-feature" || e.kind === "mirror" || e.kind === "pattern" || e.kind === "split")
      return e.source;
  }
}
function ki(e, t) {
  const n = [];
  for (let o = t, r = 0; !e.roots.includes(o) && r < 64; r++) {
    const s = Object.values(e.nodes).find((i) => St(i).includes(o));
    if (!s)
      break;
    n.push(s.id), o = s.id;
  }
  return n;
}
function Au(e, t, n, o = 0) {
  const r = structuredClone(e), s = r.nodes[t];
  if (!s)
    throw new Error(h`Step not found: ${t}`);
  const i = s.kind === "boolean" ? s.inputs[o] : Su(s);
  if (i) {
    const f = n(i);
    return r.nodes[f.id] = f, s.kind === "boolean" ? s.inputs = s.inputs.map((b, g) => g === o ? f.id : b) : (s.kind === "exact-feature" || s.kind === "mirror" || s.kind === "pattern" || s.kind === "split") && (s.source = f.id), { document: r, insertedId: f.id, downstream: [t, ...ki(r, t)] };
  }
  const a = n(t);
  r.nodes[a.id] = a;
  const c = Object.values(r.nodes).find((f) => f.id !== a.id && St(f).includes(t));
  return c ? (c.kind === "boolean" ? c.inputs = c.inputs.map((f) => f === t ? a.id : f) : c.kind === "exact-feature" ? (c.source === t && (c.source = a.id), c.others && (c.others = c.others.map((f) => f === t ? a.id : f))) : (c.kind === "mirror" || c.kind === "pattern" || c.kind === "split") && c.source === t && (c.source = a.id), { document: r, insertedId: a.id, downstream: [c.id, ...ki(r, c.id)] }) : (r.roots = r.roots.map((f) => f === t ? a.id : f), { document: r, insertedId: a.id, downstream: [] });
}
function Eu(e, t) {
  const [n, o, r] = e.scale, s = Math.abs(n - o) < 1e-9 && Math.abs(o - r) < 1e-9, i = t.rotation.some((g) => Math.abs(g) > 1e-9);
  if (!s && i)
    throw new Error(h("The feature was stretched after it was made, so it cannot be removed. Reset its scale first."));
  const a = Zr(e.rotation), c = Zr(t.rotation), f = [0, 1, 2].flatMap((g) => [0, 1, 2].map((k) => a[3 * g] * c[k] + a[3 * g + 1] * c[3 + k] + a[3 * g + 2] * c[6 + k])), b = e.rotation.every((g) => g === 0) ? [...t.rotation] : i ? fs(f) : [...e.rotation];
  return { position: ds(t.position, e), rotation: b, scale: t.scale.map((g, k) => g * e.scale[k]) };
}
function Cu(e, t) {
  const n = e.nodes[t];
  if (n?.kind !== "exact-feature")
    throw new Error(h("Select an exact feature"));
  const o = e.nodes[n.source], r = e.roots.indexOf(t), s = (b) => b === t ? o.id : Array.isArray(b) ? b.map(s) : b && typeof b == "object" ? Object.fromEntries(Object.entries(b).map(([g, k]) => [g, s(k)])) : b, { physics: i, role: a, ...c } = o, f = new Set(e.roots.filter((b) => b !== t).map((b) => e.nodes[b].name));
  e.nodes[o.id] = {
    ...c,
    color: n.color,
    transform: Eu(n.transform, o.transform),
    ...n.physics ? { physics: n.physics } : {},
    ...n.role ? { role: n.role } : {},
    ...r >= 0 ? { name: ut(o.name, f) } : {}
  };
  for (const b of Object.values(e.nodes))
    b.id !== t && ("source" in b && b.source === t || St(b).includes(t)) && (e.nodes[b.id] = { ...b, ..."source" in b && b.source === t ? { source: o.id } : {}, ..."inputs" in b ? { inputs: b.inputs.map((g) => g === t ? o.id : g) } : {} });
  r >= 0 && (e.roots[r] = o.id), delete e.nodes[t];
  for (const b of n.others ?? [])
    !e.roots.includes(b) && !Object.values(e.nodes).some((g) => St(g).includes(b)) && e.roots.splice(r >= 0 ? e.roots.indexOf(o.id) + 1 : e.roots.length, 0, b);
  e.parametric && (e.parametric.bindings = e.parametric.bindings.filter((b) => b.nodeId !== t));
  for (const b of ["assembly", "joints", "tracers", "drawings"])
    e[b] && (e[b] = s(e[b]));
  return o.id;
}
function Fa(e, t, n) {
  const o = [];
  for (const s of e) {
    const i = { ...structuredClone(s), id: ve(), bodyA: t.get(s.bodyA), bodyB: t.get(s.bodyB) };
    i.control && [...n, ...o].some((a) => a.control?.port === i.control.port) && (i.control = { port: da([...n, ...o]) }), o.push(i);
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
    if (ln(e), e.version < 6 && Object.hasOwn(e, "modelSource"))
      throw new Error(h("Legacy modelSource data cannot be overwritten"));
    xn(e), e.version = t;
  }
}
function Cn(e, t) {
  if (Ko(t).some((n) => Kc(n.relations)) && Ve(e, Wc), t.kind === "region" && t.edgeMatches !== void 0)
    Ve(e, 38);
  else if (t.kind === "region" && t.placements !== void 0)
    Ve(e, Array.isArray(t.placements) && t.placements.some((n) => n?.referenceEdge !== void 0 || n?.targetEdge !== void 0) ? 37 : 36);
  else if (t.kind === "region" && Xc(t))
    Ve(e, 35);
  else if (t.kind === "outline" && t.relations !== void 0) {
    const n = new Set(t.relations.map((o) => o.kind));
    Ve(e, n.has("arc-tangent") ? 34 : n.has("tangent") ? 33 : n.has("radius") ? 32 : 31);
  } else t.kind === "path" ? Ve(e, t.segmentConstraints !== void 0 ? 28 : t.anchors !== void 0 || t.vertexIds !== void 0 ? 16 : 15) : e.version < 3 && (e.version = 3);
}
function $i(e, t, n, o, r) {
  return Ve(e, 12), e.nodes[t] = {
    id: t,
    kind: "revolution",
    featureVersion: 1,
    sketchId: n,
    angle: o.angle,
    ...o.axisOffset === void 0 ? {} : { axisOffset: o.axisOffset },
    name: ut(h("Revolution"), new Set(e.roots.map((s) => e.nodes[s].name))),
    color: "#eea52b",
    transform: { ...at(), position: r }
  }, e.roots.push(t), [t];
}
const Ba = (e) => e === "split" ? {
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
}, Qo = (e, t) => e === "thicken" ? h`Thickened ${t}` : e === "join" ? h`Join of ${t}` : e === "split" ? h`${t}, cut` : e === "sheet-fillet" ? h`Fillet of ${t}` : e === "trim" ? h`${t} trimmed` : e === "fillet" ? h`Fillet of ${t}` : e === "chamfer" ? h`Chamfer of ${t}` : e === "shell" ? h`Shell of ${t}` : e === "draft" ? h`Draft of ${t}` : e === "sheet" ? h`Sheet of ${t}` : e === "flange" ? h("Flange") : e === "bend" ? h("Bend") : e === "hem" ? h("Hem") : e === "extrude" ? h`Extrusion on ${t}` : e === "cut" ? h`Cut in ${t}` : h("Cut-out"), es = (e) => ya(e) ? ga : Cl(e) ? vl : Il(e) ? Sl : jl(e) ? Al : Ol(e) ? El : Dl(e) ? Ho : Tl(e) ? Yo : xa(e) ? ba : Ma(e) ? Qr : Nl(e.edges) ? wa : 41;
function sr(e, t, n) {
  const { kind: o, source: r } = n, s = e.nodes[r], i = e.roots.indexOf(r), a = Ba(o);
  if (i < 0 || !s || s.reference)
    throw new Error(a.selection);
  if (e.joints?.some((b) => b.bodyA === r || b.bodyB === r))
    throw new Error(a.joints);
  if (e.tracers?.some((b) => b.bodyId === r))
    throw new Error(a.tracers);
  Ve(e, o === "mirror" ? 13 : o === "pattern" ? 14 : es(n));
  const c = s.physics, f = o === "mirror" ? h`Mirror of ${s.name}` : o === "pattern" ? h`Pattern of ${s.name}` : Qo(n.operation, s.name);
  return e.nodes[t] = {
    ...n,
    id: t,
    name: ut(f, new Set(e.roots.map((b) => e.nodes[b].name))),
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
  bn(e, t);
  const o = Ba(n), r = (s, i = /* @__PURE__ */ new Set()) => s === t ? !0 : i.has(s) ? !1 : (i.add(s), St(e.nodes[s]).some((a) => r(a, i)));
  if (e.joints?.some((s) => r(s.bodyA) || r(s.bodyB)))
    throw new Error(o.joints);
  if (e.tracers?.some((s) => r(s.bodyId)))
    throw new Error(o.tracers);
}
const za = (e, t, n) => t === n || St(e.nodes[t]).some((o) => za(e, o, n));
function _n(e) {
  return Object.fromEntries(Xo.filter((t) => e[t] !== void 0).map((t) => [t, structuredClone(e[t])]));
}
const Yr = (e) => ({
  ...e,
  ...e.provenance !== void 0 ? { provenance: structuredClone(e.provenance) } : {},
  transform: { position: [...e.transform.position], rotation: [...e.transform.rotation], scale: [...e.transform.scale] },
  ...e.kind === "box" ? { size: [...e.size] } : {},
  ...e.kind === "boolean" ? { inputs: [...e.inputs] } : {},
  ...e.kind === "split" ? { normal: [...e.normal] } : {}
}), Iu = (e, t) => e.kind === "mesh" && t.kind === "mesh" ? e.positions !== t.positions && (e.positions.length !== t.positions.length || !e.positions.every((n, o) => n === t.positions[o])) || e.indices !== t.indices && (e.indices.length !== t.indices.length || !e.indices.every((n, o) => n === t.indices[o])) ? !1 : _t({ ...e, positions: null, indices: null }, { ...t, positions: null, indices: null }) : _t(e, t);
function $o(e, t) {
  for (const n of Object.keys(e))
    delete e[n];
  for (const [n, o] of Object.entries(t))
    Object.defineProperty(e, n, { value: o, enumerable: !0, writable: !0, configurable: !0 });
}
function bn(e, t) {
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
      return St(i).some(r);
    };
    if (r(n.id))
      throw new Error(h`Edit ${n.name} through its shape parameters, or detach its generator first`);
  }
}
function Kr(e, t) {
  const n = (o) => {
    const r = e.nodes[o];
    return hs(r) ? r.sketchId === t : St(r).some(n);
  };
  if (e.joints?.some((o) => n(o.bodyA) || n(o.bodyB)))
    throw new Error(h("Detach joints before editing their sketches"));
}
function ar(e, t, n) {
  const o = e.sketches?.[t];
  if (!o)
    throw new Error(h("Sketch does not exist"));
  Kr(e, t);
  const r = { ...o, ...structuredClone(n) };
  if (r.profile.id !== o.profile.id || r.profile.kind !== o.profile.kind)
    throw new Error(h("Keep sketch profile identity and kind when editing"));
  n.profile && (Cn(e, r.profile), Yc(o.profile, r.profile, ve)), r.artworkProfile !== void 0 && e.version < 40 ? e.version = 40 : r.artworkSourceId !== void 0 && e.version < 39 && (e.version = 39), e.sketches[t] = r;
}
function vo(e) {
  const t = [];
  for (const [n, o] of Object.entries(e.sketches ?? {})) {
    if (o.profile?.kind !== "region" || o.profile.placements === void 0)
      continue;
    const r = Uc(o.profile, (s) => Yn(s, e));
    r !== o.profile && (e.sketches[n] = { ...o, profile: r }, t.push(n));
  }
  return t;
}
function Tr(e, t) {
  return Object.values(t.sketches ?? {}).flatMap((n) => Ko(n.profile).flatMap((o) => {
    if (!o.relations?.length)
      return [];
    const r = e.sketches?.[n.id]?.profile, s = r && Ko(r).find((g) => g.id === o.id), i = o === s || _t(o, s);
    if (i && t.parametric === e.parametric)
      return [];
    const a = qs(o, (g) => Yn(g, t), (g) => Yn(g, t, "deg"));
    if (i && _t(a, qs(o, (g) => Yn(g, e), (g) => Yn(g, e, "deg"))))
      return [];
    const c = { points: o.points, constraints: a.filter((g) => !Ys(g)) }, f = a.filter(Ys), b = aa(c, o.points);
    return b && Bc(o.points, o.bulges, f) ? [] : [{ sketch: n, profile: o, request: c, curves: f, chordsSatisfied: b }];
  }));
}
function vi(e, t, n, o, r = !1) {
  const s = new Map(Object.keys(t.nodes).map((b) => [b, ve()]));
  Math.max(e.version, t.version) >= 5 && (ln(e), ln(t)), t.version >= 8 && e.version < 8 && xn(e), !e.roots.length && e.simulation === void 0 && t.version >= 8 && t.simulation && (e.simulation = structuredClone(t.simulation)), e.version = Math.max(e.version, t.version);
  const i = new Map((t.version >= 5 ? t.provenance?.records ?? [] : []).map((b) => [b.id, ve()]));
  t.version >= 5 && t.provenance && (e.provenance = { version: 1, records: [...e.provenance?.records ?? [], ...t.provenance.records.map((b) => ({ ...structuredClone(b), id: i.get(b.id) }))] });
  const a = new Map(Object.keys(t.sketches ?? {}).map((b) => [b, ve()]));
  for (const [b, g] of Object.entries(t.sketches ?? {})) {
    e.sketches ?? (e.sketches = {});
    const k = structuredClone(g);
    k.id = a.get(b), k.profile.id = ve(), delete k.artworkSourceId, delete k.artworkProfile, typeof k.plane == "object" && (k.plane = { face: pa(k.plane.face, (S) => s.get(S)) }), e.sketches[k.id] = k;
  }
  const c = new Set(e.roots.map((b) => e.nodes[b].name));
  for (const [b, g] of Object.entries(t.nodes)) {
    const k = Yr(g);
    t.version >= 5 && k.provenance && (k.provenance = k.provenance.map((S) => i.get(S))), k.id = s.get(b), hs(k) && (k.sketchId = a.get(k.sketchId)), k.kind === "exact-feature" && k.sketchId && (k.sketchId = a.get(k.sketchId)), k.kind === "boolean" && (k.inputs = k.inputs.map((S) => s.get(S))), (k.kind === "mirror" || k.kind === "split" || k.kind === "pattern" || k.kind === "exact-feature" || k.kind === "instance") && (k.source = s.get(k.source)), k.kind === "exact-feature" && Object.assign(k, Wo(k, (S) => s.get(S))), t.roots.includes(b) && n(k), e.nodes[k.id] = k;
  }
  t.parametric || ha(t, e, s);
  const f = t.roots.map((b) => s.get(b));
  e.roots.push(...f);
  for (const b of f)
    e.nodes[b].name = ut(e.nodes[b].name, c), c.add(e.nodes[b].name);
  if (o && Ml(e, t, s, o, a), t.version >= 8 && t.tracers?.length && (e.version < 8 && xn(e), e.tracers = [...e.tracers ?? [], ...t.tracers.map((b) => ({ ...structuredClone(b), id: ve(), bodyId: s.get(b.bodyId) }))]), t.joints?.length && (e.joints = [...e.joints ?? [], ...Fa(t.joints, s, e.joints ?? [])]), t.assembly?.groups?.length) {
    const b = new Map(t.assembly.groups.map((S) => [S.id, ve()])), g = e.assembly ?? { version: 1 }, k = (t.assembly.views ?? []).map((S) => ({ ...structuredClone(S), id: ve(), steps: S.steps.map((w) => ({ ...structuredClone(w), id: ve(), ...w.group !== void 0 ? { group: b.get(w.group) } : {}, ...w.bodies ? { bodies: w.bodies.map((_) => s.get(_)) } : {} })) }));
    e.assembly = { ...g, groups: [...g.groups ?? [], ...t.assembly.groups.map((S) => ({ ...structuredClone(S), id: b.get(S.id), members: S.members.map((w) => s.get(w)), ...S.parent !== void 0 ? { parent: b.get(S.parent) } : {} }))], ...k.length ? { views: [...g.views ?? [], ...k] } : {} };
  }
  if (t.assembly?.mates?.length) {
    const b = e.assembly ?? { version: 1 };
    e.assembly = { ...b, mates: [...b.mates ?? [], ...kl(t.assembly.mates, s, ve)] };
  }
  if (t.instructions && (e.instructions = $l(e.instructions, t.instructions, s, ve)), r && t.assembly?.suppressed?.length) {
    const b = e.assembly ?? { version: 1 };
    e.assembly = { ...b, suppressed: [...b.suppressed ?? [], ...t.assembly.suppressed.map((g) => s.get(g))] };
  }
  return f;
}
function ju(e, t) {
  const n = ds(t.position, { ...e, scale: [1, 1, 1] });
  return t.rotation.every((o) => o === 0) ? { position: n, rotation: [...e.rotation], scale: [...t.scale] } : { position: n, rotation: fs(Ou(Zr(e.rotation), Zr(t.rotation))), scale: [...t.scale] };
}
const Ou = (e, t) => {
  const n = new Array(9).fill(0);
  for (let o = 0; o < 3; o++)
    for (let r = 0; r < 3; r++)
      for (let s = 0; s < 3; s++)
        n[o * 3 + r] += e[o * 3 + s] * t[s * 3 + r];
  return n;
}, Vt = (e) => e.assembly ?? { version: 1 };
function Du(e, t, n) {
  Ve(e, 50);
  const o = Vt(e), r = t.map(() => ve()), s = t.map((i, a) => {
    if (i.parent !== void 0 && !(i.parent >= 0 && i.parent < a))
      throw new Error("Import groups must list parents first");
    return { id: r[a], name: i.name.trim().slice(0, 160) || h("STEP assembly"), members: i.members.map((c) => n[c]), ...i.parent !== void 0 ? { parent: r[i.parent] } : {}, ...i.source ? { source: structuredClone(i.source) } : {} };
  });
  e.assembly = { ...o, groups: [...o.groups ?? [], ...s] };
}
function Tu(e, t) {
  if (!e.roots.some((r) => e.nodes[r]?.kind === "instance"))
    return;
  const n = new Set(e.roots), o = (r) => r.transform.scale.every((s) => s === 1);
  for (const r of [...e.roots]) {
    const s = e.nodes[r];
    if (s?.kind !== "instance" || n.has(s.source) && e.nodes[s.source].kind !== "instance")
      continue;
    const i = s.source, a = e.nodes[i];
    if (a) {
      const f = e.roots.filter((k) => St(e.nodes[k]).includes(i)), b = f.length === 1 ? e.nodes[f[0]] : void 0;
      if (!!b && o(b) && (b.kind === "exact-feature" || b.kind === "boolean" && b.inputs[0] === i && (b.operation === "subtract" || !!b.useHoleRoles && b.inputs.slice(1).every((k) => e.nodes[k].role === "hole")))) {
        e.nodes[r] = { ...s, source: b.id, transform: Vc(s.transform, a.transform) };
        continue;
      }
    }
    const c = ca(e, r, a ? e : t, ve);
    e.assembly?.mates?.length && (e.assembly = { ...e.assembly, mates: la(e.assembly.mates, r, (f) => c.get(f)) });
  }
}
const Ua = (e) => /\bfit\s*"/.test(e.source), Fn = /* @__PURE__ */ new Map();
function Wr(e) {
  if (!Ua(e))
    return;
  if (Fn.has(e.source))
    return Fn.get(e.source);
  let t;
  try {
    t = Qt({ ...e, parameters: {} }).fits;
  } catch {
    t = void 0;
  }
  return Fn.size > 64 && Fn.delete(Fn.keys().next().value), Fn.set(e.source, t), t;
}
function Nu(e, t) {
  const n = Pl(e), o = n ? Wr(t) : void 0;
  if (!(!n || !o))
    for (const [r, s] of Object.entries(o)) {
      const i = sa(s);
      if (!i)
        throw new Error(h`There is no fit “${s}”; printer fits lists them.`);
      const a = t.parameters[r];
      if (a !== void 0 && a.replace(/\s+/g, " ").trim() !== Rl(Ll(n, i).value))
        throw new Error(h`${r} comes from the printer profile ${n.name} (fit “${i.name}”); change it there.`);
    }
}
function ao(e = wr(), t = {}) {
  const n = Object.freeze((t.kernels ?? []).map((p) => (Oa(p), Object.freeze({ id: p.id, package: p.package, version: p.version }))));
  let o;
  function r(p, m, y) {
    const d = p.nodes[m];
    if (d?.kind !== "exact-feature" && d?.kind !== "surface")
      throw new Error(h("Select an exact feature"));
    if (!o)
      throw new Error(h("Exact display meshes can only be committed by the exact kernel."));
    if (y.sourceKey !== (d.kind === "surface" ? Jc(p, m) : qc(p, m)))
      throw new Error(h("The model changed while the exact kernel was running. Recompute the exact features again."));
    const $ = y.sheet ? { sheet: !0, ...y.openEdges?.length ? { openEdges: y.openEdges.map((Q) => Array.from(Q)) } : {} } : {}, P = y.fit ? { fit: { maxDistance: y.fit.maxDistance, rmsDistance: y.fit.rmsDistance } } : {}, z = { ...d, display: { sourceKey: y.sourceKey, positions: Array.from(y.positions), indices: Array.from(y.indices), ...$, ...P } };
    d.kind === "exact-feature" && d.operation === "join" && (y.sheet ? z.reference = !0 : delete z.reference), p.nodes[m] = z;
  }
  let s = Cr(Ht(e)), i = [], a = 0, c = "Opened", f = !1, b = !1;
  const g = [], k = [], S = /* @__PURE__ */ new Set(), w = /* @__PURE__ */ new Set(), _ = (p) => {
    for (const m of [...w])
      try {
        m(p);
      } catch {
      }
  }, D = (p, m) => {
    w.size && _(Mi(p, m));
  }, N = () => ({ document: s, selection: Object.freeze([...i]), revision: a, canUndo: !!g.length, canRedo: !!k.length, label: c }), K = () => {
    for (const p of [...S])
      p(N());
  }, q = () => ({ document: s, selection: [...i], label: c });
  function I(p, m, y) {
    const d = { ...s, ...s.version >= 8 && s.tracers ? { tracers: structuredClone(s.tracers) } : {}, roots: [...s.roots], ...s.joints ? { joints: structuredClone(s.joints) } : {}, ...s.parametric ? { parametric: structuredClone(s.parametric) } : {}, ...s.sketches ? { sketches: structuredClone(s.sketches) } : {}, nodes: Object.fromEntries(Object.entries(s.nodes).map(([W, ae]) => [W, Yr(ae)])) }, $ = m(d);
    Tu(d, s);
    const P = vo(d);
    _s(d), (d.printers || Object.values(d.nodes).some((W) => W.kind === "code" && Ua(W.program) || W.kind === "hole" && !!W.standard.printerFit)) && (d.version < Ir && Ve(d, Ir), Fs(d, Wr)), d.printers && d.version < Bs && d.printers.profiles.some((W) => Object.keys(W.fits).some((ae) => sa(ae)?.kind === "play")) && Ve(d, Bs), d.version < zs && (d.printers?.profiles.some((W) => Object.keys(W.fits).some(xo)) || Object.values(d.nodes).some((W) => W.kind === "hole" && !!W.standard.printerFit && xo(W.standard.printerFit) || W.kind === "code" && Object.values(Wr(W.program) ?? {}).some(xo))) && Ve(d, zs), vu(s, d), Nc(d), (f || d.version >= 6 && d.modelSource) && (ln(d), d.version = Math.max(6, d.version), d.modelSource = { version: 1, language: "brickwright-design", source: Us(d.modelSource?.source, d) }), d.version < qo && Pc(d) && Ve(d, qo), d.version < Qr && ia(d) && Ve(d, Qr), d.version < Yo && Rc(d) && Ve(d, Yo), wo(d);
    for (const W of P)
      Kr(d, W);
    if (y && !_t(d, y))
      throw new Error("Recorded command no longer matches the current model rules");
    for (const [W, ae] of Object.entries(d.nodes)) {
      const re = s.nodes[W];
      re && Iu(ae, re) && (d.nodes[W] = re);
    }
    const z = (W) => {
      const { nodes: ae, ...re } = W;
      return re;
    };
    if (nn(z(d), z(s)) && Object.keys(d.nodes).length === Object.keys(s.nodes).length && Object.entries(d.nodes).every(([W, ae]) => s.nodes[W] === ae))
      return;
    const Q = Cr(d), Y = $ ?? i.filter((W) => !!Q.nodes[W]), fe = w.size ? Mi(Mu(s, Q, p, Y, o), p) : void 0;
    g.push(q()), g.length > 100 && g.shift(), k.length = 0, s = Q, i = Y, c = p, a++, fe && _(fe), K();
  }
  function j(p, m, y = []) {
    I(p, (d) => {
      const $ = structuredClone(d.printers ?? { profiles: [] });
      if (m($), $.profiles.length > Vs)
        throw new Error(h`At most ${Vs} printer profiles`);
      if ($.active !== void 0 && !$.profiles.some((P) => P.id === $.active) && delete $.active, $.profiles.length ? d.printers = $ : delete d.printers, y.length) {
        d.version < Ir && Ve(d, Ir), Fs(d, Wr);
        for (const { id: P, display: z } of y)
          r(d, P, z);
      }
    });
  }
  function ne(p, m = /* @__PURE__ */ new Map(), y = []) {
    I("Edit parameters", (d) => {
      d.version === 1 && (d.version = 2), d.version < Js && p.bindings.some(($) => Fc($.property) !== void 0) && (ln(d), d.version = Js), d.parametric = structuredClone(p);
      for (const [$, P] of m)
        ar(d, $, { profile: P });
      if (y.length) {
        _s(d);
        for (const { id: $, display: P } of y)
          r(d, $, P);
      }
    });
  }
  function ue(p, m) {
    if (m.throwIfAborted(), b || a !== p)
      throw new Error(h("The model changed while solving outline constraints. Apply again."));
  }
  async function H(p, m, y, d, $) {
    ue($, d);
    const P = /* @__PURE__ */ new Map();
    for (const { sketch: z, profile: Q, request: Y, curves: fe, chordsSatisfied: W } of Tr(p, m))
      try {
        const ae = W ? Q.points : await y(structuredClone(Y), d);
        if (ue($, d), !aa(Y, ae))
          throw new Error(h("The solved outline did not meet every constraint."));
        const re = Lc(ae, Q.bulges, fe), te = { ...Q, points: structuredClone(ae), ...re ? { bulges: re } : {} }, ee = P.get(z.id) ?? z.profile;
        P.set(z.id, ee.kind === "region" ? { ...ee, loops: ee.loops.map((me) => me.id === Q.id ? te : me) } : te);
      } catch (ae) {
        ue($, d);
        const re = ae instanceof Error ? ae.message : String(ae);
        throw new Error(h`Outline “${z.name}”: ${re}`);
      }
    for (const z of Object.values(m.sketches ?? {})) {
      const Q = P.get(z.id) ?? z.profile;
      if (!(Q?.kind !== "region" || Q.edgeMatches === void 0))
        try {
          const Y = await _c(Q, (fe) => Yn(fe, m), async (fe, W) => (ue($, W), y(fe, W)), d);
          ue($, d), Y !== Q && P.set(z.id, Y);
        } catch (Y) {
          ue($, d);
          const fe = Y instanceof Error ? Y.message : String(Y);
          throw new Error(h`Outline “${z.name}”: ${fe}`);
        }
    }
    return P;
  }
  const U = /* @__PURE__ */ new WeakSet(), J = () => {
    if (s.version < 6 && Object.hasOwn(s, "modelSource"))
      throw new Error(h("Legacy modelSource data cannot be overwritten"));
    ln(s);
  };
  function oe(p, m) {
    if (J(), m.expectedRevision !== void 0 && m.expectedRevision !== a)
      throw new Error(h("The design changed while editing source. Reload or merge your draft."));
    let y = zc(p, s, { regenerate: m.regenerate });
    for (const [P, z] of Object.entries(s.nodes)) {
      const Q = y.nodes[P];
      if (Q && s.version >= 5 && z.provenance?.some((Y) => !Q.provenance?.includes(Y)))
        throw new Error(h("Keep source attribution on retained geometry"));
    }
    for (const P of Object.values(y.nodes))
      if (P.kind === "boolean" && P.inputs.some((z) => y.nodes[z]?.reference))
        throw new Error(h("Reference helpers cannot be combined into printable solids"));
    const d = [], $ = (P) => {
      const { name: z, color: Q, transform: Y, physics: fe, provenance: W, generator: ae, ...re } = P;
      return re;
    };
    for (const [P, z] of Object.entries(s.nodes)) {
      const Q = y.nodes[P];
      if (!z.generator || !Q?.generator)
        continue;
      const Y = /* @__PURE__ */ new Set(), fe = (W) => {
        if (Y.has(W))
          return;
        Y.add(W);
        const ae = s.nodes[W];
        St(ae).forEach(fe);
      };
      fe(P);
      for (const W of Y)
        if (W !== P && !_t(s.nodes[W], y.nodes[W]))
          throw new Error(h("Edit generated construction through its recipe, or detach the generator"));
      if (!_t($(z), $(Q)))
        throw new Error(h("Edit generated construction through its recipe, or detach the generator"));
      _t(z.generator, Q.generator) || d.push(P);
    }
    for (const [P, z] of Object.entries(y.nodes))
      z.generator && !s.nodes[P]?.generator && d.push(P);
    for (const [P, z] of Object.entries(s.nodes))
      z.generator && y.nodes[P] && !y.nodes[P].generator && y.nodes[P].physics && (y.nodes[P].physics = { ...y.nodes[P].physics, sourcePreset: void 0 });
    if (d.length) {
      if (!m.regenerate)
        throw new Error(h("Generator source edits need the shape reconstruction callback"));
      const P = { ...y };
      delete P.modelSource;
      const z = ao(P);
      try {
        for (const Q of d)
          z.replaceGenerated(Q, m.regenerate(y.nodes[Q].generator, y.nodes[Q].name));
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
    m.modelSource = { version: 1, language: "brickwright-design", source: Us(p, m) };
    const d = Object.freeze({ document: Cr(Ht(m)), revision: y });
    return U.add(d), d;
  }
  function pe(p, m = {}) {
    const y = a, d = s, $ = oe(p, m);
    if (Ls($), Tr(d, $).length)
      throw new Error(h("This source edit requires solving its outline constraints."));
    const P = vo($);
    wo($);
    for (const z of P)
      Kr($, z);
    return se(p, $, y);
  }
  const le = {
    get state() {
      return N();
    },
    // Labels describe the actions restored by each undo/redo, without copying geometry.
    get history() {
      return { past: g.map((p, m) => g[m + 1]?.label ?? c), future: [...k].reverse().map((p) => p.label) };
    },
    /** The model as it was `steps` Undo steps ago (1: before the last edit), read-only; undefined
     * past the start of the history. For comparisons (`diff undo <n>`); it changes nothing. */
    pastDocument(p) {
      return Number.isSafeInteger(p) && p >= 1 ? g[g.length - p]?.document : void 0;
    },
    get modelSource() {
      return s.version >= 6 && s.modelSource ? s.modelSource.source : Tc(s);
    },
    enableModelSource() {
      J(), f = !0;
    },
    /** True after `enableModelSource`: every commit keeps the model source up to date. */
    get modelSourceLive() {
      return f;
    },
    prepareModelSource: pe,
    async prepareModelSourceWithOutlineSolve(p, m, y, d) {
      const $ = a, P = s;
      ue($, d);
      const z = oe(p, m);
      Ls(z);
      const Q = await H(P, z, y, d, $);
      ue($, d);
      for (const [fe, W] of Q)
        z.sketches[fe] = { ...z.sketches[fe], profile: W };
      const Y = vo(z);
      wo(z);
      for (const fe of /* @__PURE__ */ new Set([...Q.keys(), ...Y]))
        Kr(z, fe);
      return se(p, z, $);
    },
    applyPreparedModelSource(p) {
      if (b || !U.has(p) || p.revision !== a)
        throw new Error(h("The design changed while editing source. Reload or merge your draft."));
      const m = a;
      return I("Edit model source", (y) => ($o(y, structuredClone(p.document)), i.filter((d) => !!y.nodes[d]))), U.delete(p), a !== m;
    },
    applyModelSource(p, m = {}) {
      return le.applyPreparedModelSource(pe(p, m));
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
      const m = typeof p == "string" ? xu(p) : eo(p), y = a;
      if (m.kind === "undo")
        return le.undo(), a !== y;
      if (m.kind === "redo")
        return le.redo(), a !== y;
      if (m.kind === "select") {
        if (!m.ids.every((z) => Object.hasOwn(s.nodes, z)))
          throw new Error("Select existing objects");
        const P = !_t(i, m.ids);
        return le.select(m.ids), P;
      }
      const d = $u(s, m, { kernels: n }), $ = () => I(m.label, (P) => ($o(P, structuredClone(d)), [...m.selection]), d);
      return m.context?.kernel ? le.withKernel(m.context.kernel, $) : $(), a !== y;
    },
    select(p) {
      const m = [...new Set(p)].filter((y) => Object.hasOwn(s.nodes, y));
      _t(m, i) || (i = m, D({ version: 1, kind: "select", ids: [...i] }, i.length ? `Select ${i.length} object${i.length === 1 ? "" : "s"}` : "Clear selection"), K());
    },
    /** Record reviewed source metadata for existing geometry; no fetching or insertion. */
    attachProvenance(p, m) {
      I("Record model provenance", (y) => {
        if (!p.length || !p.every((P) => Object.hasOwn(y.nodes, P)))
          throw new Error("Select existing objects for model provenance");
        ln(y);
        const d = structuredClone(m), $ = y.provenance?.records.find((P) => P.id === d.id);
        if ($ && JSON.stringify($) !== JSON.stringify(d))
          throw new Error("Source record identity already exists with different metadata");
        y.version = Math.max(y.version, 5), y.provenance = { version: 1, records: [...y.provenance?.records ?? [], ...$ ? [] : [d]] };
        for (const P of p)
          y.nodes[P].provenance = [.../* @__PURE__ */ new Set([...y.nodes[P].provenance ?? [], d.id])];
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
      I(p, (P) => {
        $o(P, d);
      });
    },
    /** Groups top-level bodies under a name, in one Undo step (document version 50). The bodies
     * leave any group they were in. Returns the new group's id. */
    groupBodies(p, m, y = {}) {
      const d = ve();
      return I("Group bodies", ($) => {
        const P = [...new Set(m)];
        if (!P.length || !P.every((fe) => $.roots.includes(fe)))
          throw new Error(h("Select top-level bodies to group"));
        const z = p.trim();
        if (!z || z.length > 160 || /[\u0000-\u001f]/.test(z))
          throw new Error(h("Name the group (at most 160 characters)"));
        Ve($, 50);
        const Q = Vt($);
        if (y.parent !== void 0 && !Q.groups?.some((fe) => fe.id === y.parent))
          throw new Error(h("The parent group does not exist"));
        const Y = (Q.groups ?? []).map((fe) => ({ ...fe, members: fe.members.filter((W) => !P.includes(W)) }));
        return Y.push({ id: d, name: z, members: P, ...y.parent !== void 0 ? { parent: y.parent } : {} }), $.assembly = { ...Q, groups: Y }, P;
      }), d;
    },
    renameGroup(p, m) {
      I("Rename group", (y) => {
        const d = m.trim();
        if (!d || d.length > 160 || /[\u0000-\u001f]/.test(d))
          throw new Error(h("Name the group (at most 160 characters)"));
        const $ = Vt(y);
        if (!$.groups?.some((P) => P.id === p))
          throw new Error(h("The group does not exist"));
        y.assembly = { ...$, groups: $.groups.map((P) => P.id === p ? { ...P, name: d } : P) };
      });
    },
    /** Linked instances of a top-level body (document version 51), one per placement (rotation and
     * position; an instance of an instance links to its source). One Undo step; returns the ids. */
    addInstances(p, m, y = {}) {
      const d = m.map(() => ve());
      return I("Add linked instances", ($) => {
        const P = $.nodes[p];
        if (!P || !$.roots.includes(p))
          throw new Error(h("Select a top-level body to link"));
        const z = P.kind === "instance" ? $.nodes[P.source] : P;
        if (z.reference || z.role === "hole")
          throw new Error(h("Reference helpers and holes cannot have linked instances"));
        if (!m.length)
          throw new Error(h("Give at least one placement"));
        if (Object.values($.nodes).filter((Y) => Y.kind === "instance").length + m.length > fi)
          throw new Error(h`At most ${fi} linked instances`);
        Ve($, Zs);
        const Q = new Set($.roots.map((Y) => $.nodes[Y].name));
        return m.forEach((Y, fe) => {
          const W = ut(y.names?.[fe]?.trim() || h`${z.name} instance`, Q);
          Q.add(W), $.nodes[d[fe]] = { id: d[fe], kind: "instance", instanceVersion: 1, source: z.id, name: W, color: z.color, transform: { position: [...Y.position], rotation: [...Y.rotation], scale: [1, 1, 1] }, ...z.physics ? { physics: structuredClone(z.physics) } : {} }, $.roots.push(d[fe]);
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
          const $ = ca(m, d, m, ve);
          m.assembly?.mates?.length && (m.assembly = { ...m.assembly, mates: la(m.assembly.mates, d, (P) => $.get(P)) });
        }
        return y;
      });
    },
    /** Replaces the mates (document version 51) and moves bodies to the placements solved for them,
     * in one Undo step. */
    setMates(p, m, y = []) {
      I(p, (d) => {
        m.length && Ve(d, xl(m));
        const $ = Vt(d), P = { ...$ };
        m.length ? P.mates = structuredClone([...m]) : delete P.mates, d.assembly = P;
        for (const { id: z, transform: Q } of y) {
          if (!d.roots.includes(z))
            throw new Error(h("Object does not exist"));
          const Y = { ...d.nodes[z], transform: structuredClone(Q) };
          Dr(d, Y), d.nodes[z] = Y;
        }
      });
    },
    /** Sets the bodies the mates never move (document version 53). With none, each connected set
     * of mated bodies keeps the first body of its first mate in place, as before. Moves nothing. */
    setGroundedBodies(p) {
      I("Ground bodies", (m) => {
        const y = [...new Set(p)];
        if (y.some((P) => !m.roots.includes(P)))
          throw new Error(h("Object does not exist"));
        const d = Vt(m), $ = { ...d };
        y.length ? (Ve(m, wl), $.grounded = y) : delete $.grounded, m.assembly = $;
      });
    },
    /** Dissolves a group: its bodies and subgroups move to its parent (or the top level). */
    ungroup(p) {
      I("Ungroup", (m) => {
        const y = Vt(m), d = y.groups?.find((z) => z.id === p);
        if (!d)
          throw new Error(h("The group does not exist"));
        let $ = y.groups.filter((z) => z.id !== p).map((z) => z.parent === p ? d.parent !== void 0 ? { ...z, parent: d.parent } : (({ parent: Q, ...Y }) => Y)(z) : z);
        d.parent !== void 0 && ($ = $.map((z) => z.id === d.parent ? { ...z, members: [...z.members, ...d.members] } : z));
        const P = y.views?.map((z) => ({ ...z, steps: z.steps.flatMap((Q) => {
          if (Q.group !== p)
            return [Q];
          const Y = bl(y, p);
          return Y.length ? [{ id: Q.id, bodies: Y, direction: Q.direction, distance: Q.distance }] : [];
        }) }));
        m.assembly = { ...y, groups: $, ...P ? { views: P } : {} };
      });
    },
    /** Adds an exploded view, or replaces the one with the same id. */
    setExplodedView(p) {
      I("Edit exploded view", (m) => {
        Ve(m, 50);
        const y = Vt(m), d = y.views ?? [], $ = structuredClone(p);
        m.assembly = { ...y, views: d.some((P) => P.id === p.id) ? d.map((P) => P.id === p.id ? $ : P) : [...d, $] };
      });
    },
    removeExplodedView(p) {
      I("Remove exploded view", (m) => {
        const y = Vt(m);
        if (!y.views?.some((d) => d.id === p))
          throw new Error(h("The exploded view does not exist"));
        m.assembly = { ...y, views: y.views.filter((d) => d.id !== p) };
      });
    },
    /** Leaves top-level bodies out of the model (or puts them back), in one Undo step. */
    setSuppressed(p, m) {
      I(m ? "Suppress bodies" : "Unsuppress bodies", (y) => {
        const d = [...new Set(p)];
        if (!d.length || !d.every((Q) => y.roots.includes(Q)))
          throw new Error(h("Select top-level bodies"));
        m && Ve(y, 50);
        const $ = Vt(y), P = new Set($.suppressed ?? []);
        for (const Q of d)
          m ? P.add(Q) : P.delete(Q);
        if (m && y.roots.every((Q) => P.has(Q)))
          throw new Error(h("At least one body must stay in the model"));
        const z = { ...$ };
        P.size ? z.suppressed = y.roots.filter((Q) => P.has(Q)) : delete z.suppressed, y.assembly = z;
      });
    },
    /** Saves the current parameters and suppression as a named configuration (replacing one of
     * that name), and makes it the active one. Returns its id. */
    saveConfiguration(p) {
      let m = ve();
      return I("Save configuration", (y) => {
        Ve(y, 50);
        const d = Vt(y), $ = d.configurations?.find((z) => z.name === p.trim());
        $ && (m = $.id);
        const P = yl(y, p, m);
        if (!$ && (d.configurations?.length ?? 0) >= 64)
          throw new Error(h("At most 64 configurations"));
        y.assembly = { ...d, configurations: $ ? d.configurations.map((z) => z.id === m ? P : z) : [...d.configurations ?? [], P], active: m };
      }), m;
    },
    /** Switches to a configuration: its parameter values and suppressed bodies, in one Undo step. */
    useConfiguration(p) {
      const m = s.assembly?.configurations?.find((y) => y.id === p || y.name === p);
      if (!m)
        throw new Error(h`Unknown configuration: ${p}`);
      if (Tr(s, { ...s, parametric: s.parametric ? { ...s.parametric, parameters: Object.fromEntries(Object.entries(s.parametric.parameters).map(([y, d]) => [y, m.parameters[y] !== void 0 ? { ...d, expression: m.parameters[y] } : d])) } : void 0 }).length)
        throw new Error(h("This configuration changes parameters that drive constrained outlines; apply it from the Parameters panel."));
      I("Use configuration", (y) => {
        gl(y, m);
      });
    },
    removeConfiguration(p) {
      I("Remove configuration", (m) => {
        const y = Vt(m), d = y.configurations?.find((P) => P.id === p || P.name === p);
        if (!d)
          throw new Error(h`Unknown configuration: ${p}`);
        const $ = { ...y, configurations: y.configurations.filter((P) => P !== d) };
        $.active === d.id && delete $.active, m.assembly = $;
      });
    },
    /** `newSheetId`: the id of a new sheet (a replayed `drawing new`); otherwise a fresh one. */
    saveDrawingSheet(p, m, y) {
      const d = m ?? y ?? ve();
      return I(m ? "Edit drawing sheet" : "Add drawing sheet", ($) => {
        const P = ni(p.source), z = ni(p.source) ? void 0 : ri($, p.source);
        if (P ? !ul($) : !z)
          throw new Error(h("Choose an available drawing source."));
        const Q = $.drawings ?? [];
        if (m && !Q.some((O) => O.id === d))
          throw new Error(h("Drawing sheet does not exist."));
        if (!m && Q.some((O) => O.id === d))
          throw new Error(h`A drawing sheet with id ${d} exists.`);
        const Y = { ...structuredClone(p), id: d }, fe = Y.annotations?.filter((O) => [O.from, O.to].some((B) => oi(B) || si(B))) ?? [], W = fe.filter((O) => O.sketchId === z?.sketch.id), ae = Y.dimensionSets?.filter((O) => O.sketchId === z?.sketch.id && [O.origin, ...O.anchors].some(oi)) ?? [];
        if (z && (W.length || ae.length)) {
          const O = ii(z.sketch.profile, ve);
          for (const B of W)
            B.from = O.get(B.from) ?? B.from, B.to && (B.to = O.get(B.to) ?? B.to);
          for (const B of ae)
            B.origin = O.get(B.origin) ?? B.origin, B.anchors = B.anchors.map((xe) => O.get(xe) ?? xe);
        }
        const re = /* @__PURE__ */ new Map(), te = (Array.isArray(Y.distanceDimensions) ? Y.distanceDimensions : []).flatMap((O) => [O?.from, O?.to]).flatMap((O) => O && "curve" in O ? [{ bodyId: O.bodyId, source: O.curve }] : []);
        for (const O of [...Array.isArray(Y.curveDimensions) ? Y.curveDimensions : [], ...te]) {
          const B = O?.source;
          if (!B || B === "cylinder" || ai(B) || !si(B.anchor))
            continue;
          const xe = ri($, { ...B, featureId: O.bodyId });
          if (!xe)
            continue;
          let F = re.get(B.sketchId);
          F || (F = ii(xe.sketch.profile, ve), re.set(B.sketchId, F)), B.anchor = F.get(B.anchor) ?? B.anchor;
        }
        const ee = Y.annotations?.some((O) => O.kind === "aligned"), me = Y.annotations?.some((O) => O.kind === "radius" || O.kind === "arc-length"), Pe = Y.explode !== void 0 ? 50 : Y.exactEdges !== void 0 || Y.autoDimensions !== void 0 ? fl : Y.titleBlock !== void 0 ? 29 : P ? Y.curveDimensions !== void 0 ? 27 : Y.section?.additionalJogs !== void 0 ? 26 : Y.edgeDimensions !== void 0 ? 25 : Y.section?.jog !== void 0 ? 24 : Y.section !== void 0 ? 23 : Y.partsList === void 0 ? 21 : 22 : me ? 20 : ee ? 19 : fe.length ? 18 : Y.section?.jog !== void 0 ? 17 : Y.annotations !== void 0 ? 11 : Y.section ? 10 : 9, Ye = Y.dimensionSets !== void 0 ? dl : Y.zones !== void 0 ? hl : Y.datums !== void 0 || Y.tolerances !== void 0 ? pl : Pe;
        $.version < Ye && ($.version = Ye), (Y.distanceDimensions !== void 0 || Array.isArray(Y.edgeDimensions) && Y.edgeDimensions.some((O) => O?.faces !== void 0) || Array.isArray(Y.curveDimensions) && Y.curveDimensions.some((O) => O?.source && ai(O.source))) && $.version < ci && ($.version = ci), ml(Y) && $.version < li && ($.version = li), Y.bendTable !== void 0 && $.version < ui && ($.version = ui), $.drawings = m ? Q.map((O) => O.id === d ? Y : O) : [...Q, Y];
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
      if (Tr(s, { ...s, parametric: p }).length)
        throw new Error(h("This parameter edit requires solving its outline constraints."));
      ne(p, /* @__PURE__ */ new Map(), m);
    },
    async setParametricWithOutlineSolve(p, m, y) {
      const d = a, $ = structuredClone(p), P = await H(s, { ...s, parametric: $ }, m, y, d);
      ue(d, y), ne($, P);
    },
    detachGenerator(p) {
      I("Detach shape generator", (m) => {
        if (!m.nodes[p]?.generator)
          throw new Error(h("No generator to detach"));
        if (ll(m.nodes[p]))
          throw new Error(h("Cube edges are linked; use a Box for independent dimensions"));
        delete m.nodes[p].generator, m.nodes[p].physics && (m.nodes[p].physics = { ...m.nodes[p].physics, sourcePreset: void 0 });
      });
    },
    replaceGenerated(p, m, y = {}) {
      const d = Ht(m);
      if (d.roots.length !== 1 || d.joints?.length || d.parametric || d.sketches || d.version >= 5 && d.provenance)
        throw new Error(h("Expected one generated body"));
      I(y.label ?? "Edit shape parameters", ($) => {
        $.version >= 5 && ln(d);
        const P = $.nodes[p];
        if (!P)
          throw new Error(h("Object does not exist"));
        if (y.resetScale && $.parametric?.bindings.some((re) => re.nodeId === p && ["scaleX", "scaleY", "scaleZ"].includes(re.property)))
          throw new Error(h("Detach driving scale expressions before rebuilding"));
        if (y.resetScale) {
          const re = /* @__PURE__ */ new Set(), te = (ee) => {
            if (!re.has(ee)) {
              re.add(ee);
              for (const me of Object.values($.nodes))
                if (St(me).includes(ee)) {
                  if (me.transform.scale.some((Pe) => Math.abs(Pe - 1) > 1e-9))
                    throw new Error(h("Reset parent scaling before rebuilding this body"));
                  te(me.id);
                }
            }
          };
          te(p);
        }
        const z = /* @__PURE__ */ new Set(), Q = (re) => {
          if (z.has(re))
            return;
          z.add(re);
          const te = $.nodes[re];
          St(te).forEach(Q);
        };
        if (Q(p), $.parametric?.bindings.some((re) => z.has(re.nodeId) && re.nodeId !== p))
          throw new Error(h("Detach driving expressions on the construction operands before regenerating"));
        const Y = (re, te = /* @__PURE__ */ new Set()) => {
          if (re === p)
            return !0;
          if (te.has(re))
            return !1;
          te.add(re);
          const ee = $.nodes[re];
          return St(ee).some((me) => Y(me, te));
        };
        if ($.joints?.some((re) => Y(re.bodyA) || Y(re.bodyB)))
          throw new Error(h("Detach joints before regenerating their bodies"));
        const fe = new Map(Object.keys(d.nodes).map((re) => [re, re === d.roots[0] ? p : ve()]));
        for (const [re, te] of Object.entries(d.nodes)) {
          const ee = Yr(te);
          ee.id = fe.get(re), ee.kind === "boolean" && (ee.inputs = ee.inputs.map((me) => fe.get(me))), (ee.kind === "mirror" || ee.kind === "split" || ee.kind === "pattern" || ee.kind === "exact-feature") && (ee.source = fe.get(ee.source)), ee.kind === "exact-feature" && Object.assign(ee, Wo(ee, (me) => fe.get(me))), $.nodes[ee.id] = ee;
        }
        const W = $.version >= 5 ? [...new Set([...z].flatMap((re) => s.nodes[re]?.provenance ?? []))] : [];
        $.version < 5 && Object.hasOwn(P, "provenance") && ($.nodes[p].provenance = structuredClone(P.provenance));
        const ae = $.nodes[p];
        return W.length && (ae.provenance = W), ae.name = P.name, ae.color = P.color, P.role && (ae.role = P.role), ae.transform = structuredClone(P.transform), y.resetScale && (ae.transform.scale = [1, 1, 1]), P.physics && ae.physics && (ae.physics = { ...ae.physics, densityKgM3: P.physics.densityKgM3, friction: P.physics.friction, restitution: P.physics.restitution, motion: P.physics.motion }), $.version === 1 && ($.version = 2), Or($), [p];
      });
    },
    addCode(p, m = "Code object", y = {}) {
      const d = ve();
      return I("Add code object", ($) => ($.version = Math.max($.version, 4), $.nodes[d] = { id: d, kind: "code", program: structuredClone(p), name: ut(m, new Set($.roots.map((P) => $.nodes[P].name))), color: "#76b7ce", transform: { ...at(), position: y.position ?? [0, 0, 0] } }, $.roots.push(d), [d])), d;
    },
    /** `above`: exact features built on the object, computed again for the new program, in the same Undo step. */
    updateCode(p, m, y = []) {
      I("Edit code object", (d) => {
        Nu(d, m);
        const $ = d.nodes[p];
        if ($?.kind !== "code")
          throw new Error(h("Select a code object"));
        bn(d, p);
        const P = { ...$, program: structuredClone(m) };
        Dr(d, P), P.physics && !_t($.program, m) && (P.physics = { ...P.physics }, delete P.physics.collisionAssembly), d.nodes[p] = P;
        for (const { id: z, display: Q } of y)
          r(d, z, Q);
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
          const P = y.nodes[$];
          return P.kind === "code" && _a(P.program);
        }), !m.length)
          throw new Error(h("No triangulated lofts to upgrade"));
        for (const $ of m) {
          bn(y, $);
          const P = y.nodes[$], z = { ...P, program: { ...structuredClone(P.program), version: 2 } };
          z.physics && (z.physics = { ...z.physics }, delete z.physics.collisionAssembly), y.nodes[$] = z;
        }
      }), m;
    },
    addSketch(p, m = {}) {
      const y = ve();
      return I("Add sketch", (d) => {
        Cn(d, p), d.sketches ?? (d.sketches = {});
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
      const y = ve();
      return I("Extrude sketch", (d) => (d.version = Math.max(d.version, 3), d.nodes[y] = { id: y, kind: "extrusion", featureVersion: 1, sketchId: p, distance: m.distance ?? 10, symmetric: m.symmetric ?? !1, name: ut(h("Extrusion"), new Set(d.roots.map(($) => d.nodes[$].name))), color: "#eea52b", transform: at() }, d.roots.push(y), [y])), y;
    },
    addSketchExtrusion(p, m = {}) {
      const y = ve(), d = ve();
      return I("Add sketch extrusion", ($) => (Cn($, p), $.sketches ?? ($.sketches = {}), $.sketches[y] = { version: 1, id: y, name: m.name ?? "Sketch", plane: m.plane ?? "XY", profile: structuredClone(p) }, $.nodes[d] = { id: d, kind: "extrusion", featureVersion: 1, sketchId: y, distance: m.distance ?? 10, symmetric: m.symmetric ?? !1, name: ut(h("Extrusion"), new Set($.roots.map((P) => $.nodes[P].name))), color: "#eea52b", transform: { ...at(), position: m.position ?? [0, 0, 0] } }, $.roots.push(d), [d])), d;
    },
    revolveSketch(p, m) {
      const y = ve();
      return I("Revolve sketch", (d) => $i(d, y, p, m, m.position ?? [0, 0, 0])), y;
    },
    addSketchRevolution(p, m) {
      const y = ve(), d = ve();
      return I("Revolve sketch", ($) => (Cn($, p), $.sketches ?? ($.sketches = {}), $.sketches[d] = { version: 1, id: d, name: m.name, plane: m.plane, profile: structuredClone(p) }, $i($, y, d, m, m.position ?? [0, 0, 0]))), y;
    },
    editRevolution(p, m) {
      I("Edit sketch revolution", (y) => {
        const d = y.nodes[p];
        if (d?.kind !== "revolution")
          throw new Error(h("Object is not a revolution"));
        bn(y, p), m.sketch && ar(y, d.sketchId, m.sketch), d.angle = m.angle, m.axisOffset === void 0 ? delete d.axisOffset : d.axisOffset = m.axisOffset;
      });
    },
    closeSketchPath(p, m, y) {
      I("Close sketch path", (d) => {
        const $ = d.sketches?.[p];
        if ($?.profile.kind !== "path" || $.profile.id !== m.id)
          throw new Error(h("Select an open sketch path"));
        al({ ...$, ...y, profile: m }, d);
        const P = cl(m, d);
        d.sketches[p] = { ...$, name: y.name, plane: y.plane, profile: P };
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
        bn(y, p), m.sketch && ar(y, d.sketchId, m.sketch), d.distance = m.distance, d.symmetric = m.symmetric;
      });
    },
    mirrorBody(p, m) {
      const y = ve();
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
      const y = !m.keep || m.keep === "both" ? ["positive", "negative"] : [m.keep], d = y.map(() => ve());
      return I("Split body", ($) => {
        const P = $.nodes[p], z = $.roots.indexOf(p);
        if (z < 0 || !P || P.reference)
          throw new Error(h("Select one top-level body to split"));
        if (P.role === "hole")
          throw new Error(h("Hole cutters cannot be split; split the body they cut"));
        if ($.joints?.some((fe) => fe.bodyA === p || fe.bodyB === p))
          throw new Error(h("Detach this body’s joints before splitting it"));
        if ($.tracers?.some((fe) => fe.bodyId === p))
          throw new Error(h("Remove this body’s motion tracers before splitting it"));
        if (!(Math.hypot(...m.normal) > 1e-9) || !m.normal.every(Number.isFinite))
          throw new Error(h("The split plane needs a non-zero normal"));
        Ve($, sl);
        const Q = new Set($.roots.map((fe) => $.nodes[fe].name)), Y = P.physics;
        return y.forEach((fe, W) => {
          const ae = ut(il(P.name, fe), Q);
          Q.add(ae), $.nodes[d[W]] = {
            id: d[W],
            kind: "split",
            splitVersion: 1,
            source: p,
            normal: [...m.normal],
            offset: m.offset,
            side: fe,
            name: ae,
            color: P.color,
            transform: at(),
            ...Y ? { physics: { version: 1, motion: Y.motion, densityKgM3: Y.densityKgM3, friction: Y.friction, restitution: Y.restitution, intent: "rigid", ...Y.material ? { material: Y.material } : {} } } : {}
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
        const $ = (z) => z.kind === "split" && z.source === d.source && z.offset === d.offset && z.normal.every((Q, Y) => Q === d.normal[Y]), P = Object.values(y.nodes).filter($);
        for (const z of P) {
          ir(y, z.id, "split");
          const Q = y.nodes[z.id];
          Q.normal = [...m.normal], Q.offset = m.offset;
        }
      });
    },
    patternBody(p, m) {
      const y = ve();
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
      const m = p.map(($) => $.id ?? ve()), d = new Set(p.map(($) => $.settings.operation)).size === 1 ? p[0].settings.operation : void 0;
      return I(d === "fillet" ? "Fillet body" : d === "chamfer" ? "Chamfer body" : d === "shell" ? "Shell body" : d === "draft" ? "Draft body" : d === "sheet" ? "Make sheet metal" : d === "flange" ? "Add flange" : d === "bend" ? "Bend sheet" : d === "cutout" ? "Cut sheet" : d === "extrude" ? "Extrude on face" : d === "cut" ? "Cut into face" : "Add exact features", ($) => (p.forEach((P, z) => {
        if (Object.hasOwn($.nodes, m[z]))
          throw new Error(h("Object identity already exists"));
        sr($, m[z], { kind: "exact-feature", featureVersion: 1, source: P.source, ..._n(P.settings) }), P.display && r($, m[z], P.display);
      }), m)), m;
    },
    /** Insert a new exact feature before `targetId` in one Undo step (P19, no new document version). */
    insertExactFeatureBefore(p, m, y = []) {
      const d = m.id ?? ve();
      let $ = [];
      return I("Insert exact feature before step", (P) => {
        if (Object.hasOwn(P.nodes, d))
          throw new Error(h("Object identity already exists"));
        const z = P.nodes[p];
        if (!z)
          throw new Error(h`Step not found: ${p}`);
        Ve(P, es(m.settings));
        const Q = Au(P, p, (fe) => {
          const W = P.nodes[fe], ae = new Set(Object.values(P.nodes).map((re) => re.name));
          return {
            kind: "exact-feature",
            featureVersion: 1,
            id: d,
            source: fe,
            ..._n(m.settings),
            name: ut(Qo(m.settings.operation, W?.name ?? z.name), ae),
            color: W?.color ?? z.color,
            transform: at()
          };
        });
        P.nodes = Q.document.nodes, P.roots = Q.document.roots, $ = Q.downstream, m.display && r(P, d, m.display);
        for (const fe of y)
          r(P, fe.id, fe.display);
        const Y = new Set(y.map((fe) => fe.id));
        for (const fe of $) {
          const W = P.nodes[fe];
          W?.kind === "exact-feature" && !Y.has(fe) && delete W.display;
        }
      }), { id: d, downstream: $ };
    },
    /** A plate of sheet metal in one Undo step (document version 61): a closed sketch extruded by the thickness,
     * as a sheet with its bend radius and K-factor. `sketch` is one of the model, or a new outline. */
    addSheetPlate(p) {
      const m = p.id ?? ve(), y = p.plateId ?? ve(), d = typeof p.sketch == "string" ? p.sketch : p.sketchId ?? ve();
      return I("Make sheet metal", ($) => {
        if ([m, y].some((P) => Object.hasOwn($.nodes, P)))
          throw new Error(h("Object identity already exists"));
        return typeof p.sketch != "string" && (Cn($, p.sketch), $.sketches ?? ($.sketches = {}), $.sketches[d] = { version: 1, id: d, name: h("Plate"), plane: "XY", profile: structuredClone(p.sketch) }), $.version = Math.max($.version, 3), $.nodes[y] = { id: y, kind: "extrusion", featureVersion: 1, sketchId: d, distance: p.thickness, symmetric: !1, name: ut(h("Plate"), new Set($.roots.map((P) => $.nodes[P].name))), color: "#9aa7b4", transform: { ...at(), ...p.position ? { position: [...p.position] } : {} }, ...p.physics ? { physics: structuredClone(p.physics) } : {} }, $.roots.push(y), sr($, m, { kind: "exact-feature", featureVersion: 1, source: y, ..._n(p.settings) }), $.nodes[m].name = ut(h("Sheet"), new Set($.roots.filter((P) => P !== m).map((P) => $.nodes[P].name))), p.display && r($, m, p.display), [m];
      }), m;
    },
    /** A sketch on a face of a top-level body, extruded from it or cut into it, in one Undo step (document version 62).
     * `sketch` is a sketch of the model that lies on a face of `source`, or a new one. */
    addFaceSketchFeature(p) {
      const m = p.id ?? ve(), y = typeof p.sketch == "string" ? p.sketch : p.sketchId ?? ve();
      if (!Dc(p.settings.operation))
        throw new Error(h("Extrude or cut a sketch on a face."));
      return I(p.settings.operation === "cut" ? "Cut into face" : "Extrude on face", (d) => {
        if (Object.hasOwn(d.nodes, m))
          throw new Error(h("Object identity already exists"));
        if (typeof p.sketch != "string") {
          if (d.sketches?.[y])
            throw new Error(h("Object identity already exists"));
          Cn(d, p.sketch.profile), d.sketches ?? (d.sketches = {}), d.sketches[y] = { version: 1, id: y, name: p.sketch.name ?? h("Sketch on face"), plane: Qs(p.sketch.plane), profile: structuredClone(p.sketch.profile) };
        }
        return sr(d, m, { kind: "exact-feature", featureVersion: 1, source: p.source, ..._n({ ...p.settings, sketchId: y }) }), p.display && r(d, m, p.display), [m];
      }), m;
    },
    /** A sheet (document version 63) made from points or curves, as a reference body in one Undo step. */
    addSurface(p) {
      const m = p.id ?? ve();
      return I("Add surface", (y) => {
        if (Object.hasOwn(y.nodes, m))
          throw new Error(h("Object identity already exists"));
        Ve(y, Ho);
        const d = ti(p.definition, y);
        delete d.distanceValue;
        const $ = ut(p.name?.trim() || h("Surface"), new Set(y.roots.map((P) => y.nodes[P].name)));
        return y.nodes[m] = { id: m, kind: "surface", surfaceVersion: 1, ...d, name: $, color: p.color ?? "#5fa8d3", reference: !0, transform: at() }, y.roots.push(m), p.display && r(y, m, p.display), [m];
      }), m;
    },
    /** Change what a surface is made from. `above`: what is made of it, computed again, in the same Undo step. */
    editSurface(p, m, y, d = []) {
      I("Edit surface", ($) => {
        const P = $.nodes[p];
        if (P?.kind !== "surface")
          throw new Error(h("Select a surface"));
        bn($, p);
        const z = ti(m, $);
        delete z.distanceValue;
        const { id: Q, name: Y, color: fe, transform: W, reference: ae, provenance: re, physics: te } = P;
        $.nodes[p] = { id: p, kind: "surface", surfaceVersion: 1, ...z, name: Y, color: fe, transform: W, reference: ae, ...re ? { provenance: re } : {}, ...te ? { physics: te } : {} }, y && r($, p, y);
        for (const ee of d)
          r($, ee.id, ee.display);
      });
    },
    /** Thicken, join or split with sheets (document version 63), in one Undo step. The bodies an entry uses (`source`, `others`)
     * leave the top level; the new ones take the place of the first. Two cuts may share their source and sheet (both sides). */
    addSurfaceFeatures(p) {
      if (!p.length)
        throw new Error(h("Select a sheet"));
      const m = p.map((d) => d.id ?? ve()), y = p[0].settings.operation;
      return I(y === "thicken" ? "Thicken sheet" : y === "join" ? "Join sheets" : y === "sheet-fillet" ? "Fillet sheets" : y === "trim" ? "Trim sheet" : "Cut with a sheet", (d) => {
        const $ = [...new Set(p.flatMap((Y) => [Y.source, ...Y.others ?? []]))], P = new Set(d.roots.map((Y) => d.nodes[Y].name));
        for (const Y of $) {
          if (!d.roots.includes(Y))
            throw new Error(h("Select top-level bodies"));
          if (d.joints?.some((fe) => fe.bodyA === Y || fe.bodyB === Y))
            throw new Error(h("Detach this body’s joints before adding an exact feature"));
          if (d.tracers?.some((fe) => fe.bodyId === Y))
            throw new Error(h("Remove this body’s motion tracers before adding an exact feature"));
          if (d.nodes[Y].role === "hole")
            throw new Error(h("Hole cutters cannot be split; split the body they cut"));
        }
        Ve(d, p.some((Y) => ya(Y.settings)) ? ga : Ho);
        const z = d.roots.indexOf(p[0].source), Q = [];
        return p.forEach((Y, fe) => {
          const { operation: W } = Y.settings, ae = d.nodes[Y.source], re = W === "split" ? Y.others ?? [] : W === "trim" ? [Y.source] : [Y.source, ...Y.others ?? []];
          if (!ol(W))
            throw new Error(h("Choose thicken, join or cut"));
          if (Object.hasOwn(d.nodes, m[fe]))
            throw new Error(h("Object identity already exists"));
          for (const me of re)
            if (or(d, me) === !1)
              throw new Error(h`${d.nodes[me].name} is a solid, not a sheet. Thicken, join and cut take sheets.`);
          if (W === "split" && (or(d, Y.source) !== !1 || ae.reference))
            throw new Error(or(d, Y.source) ? ei(ae) : h("Reference helpers cannot be combined into printable solids"));
          if (W === "trim") {
            const me = Y.others?.[0] ? d.nodes[Y.others[0]] : void 0;
            if (!me || or(d, me.id) !== !1 || me.reference)
              throw new Error(me && or(d, me.id) ? ei(me) : h("Reference helpers cannot be combined into printable solids"));
          }
          const te = ae.physics, ee = ut(W === "join" && !Y.others?.length ? h`${ae.name}, closed` : W === "split" ? Y.settings.keep === "below" ? h`${ae.name} below the sheet` : h`${ae.name} above the sheet` : Qo(W, ae.name), P);
          P.add(ee), d.nodes[m[fe]] = {
            kind: "exact-feature",
            featureVersion: 1,
            source: Y.source,
            ...Y.others?.length ? { others: [...Y.others] } : {},
            ..._n(Y.settings),
            id: m[fe],
            name: ee,
            color: W === "thicken" ? "#8fa3b5" : ae.color,
            transform: at(),
            ...W === "join" || W === "sheet-fillet" || W === "trim" ? { reference: !0 } : {},
            ...te && W === "split" ? { physics: structuredClone(te) } : {}
          }, Y.display && r(d, m[fe], Y.display), Q.push(m[fe]);
        }), d.roots = d.roots.filter((Y) => !$.includes(Y)), d.roots.splice(Math.min(z, d.roots.length), 0, ...Q), m;
      }), m;
    },
    /** Change an exact feature's settings. Without a new display the old mesh is dropped (stale). */
    /** `above`: features made on it, computed again for the new settings, in the same Undo step. `thickness`: of the plate a sheet is made of. */
    editExactFeature(p, m, y, d = [], $, P) {
      I("Edit exact feature", (z) => {
        const Q = z.nodes[p];
        if (Q?.kind !== "exact-feature")
          throw new Error(h("Select an exact feature"));
        if (P) {
          if (!Q.sketchId)
            throw new Error(h("Only an extrusion or cut on a face has a sketch"));
          if (P.plane !== void 0 && typeof P.plane != "object")
            throw new Error(h("Choose another face; the sketch stays on a face."));
          const fe = z.sketches?.[Q.sketchId];
          let W = P.plane ? { ...P, plane: Qs(P.plane) } : { ...P };
          if (W.profile && fe && W.profile.kind !== fe.profile.kind) {
            Cn(z, W.profile), z.sketches[Q.sketchId] = { ...fe, profile: { ...structuredClone(W.profile), id: fe.profile.id } };
            const { profile: ae, ...re } = W;
            W = re;
          } else W.profile && fe && (W = { ...W, profile: { ...W.profile, id: fe.profile.id } });
          ar(z, Q.sketchId, W);
        }
        ir(z, p, Q.kind), Ve(z, es(m));
        const Y = { ...Q };
        delete Y.display;
        for (const fe of Xo)
          delete Y[fe];
        if (z.nodes[p] = { ...Y, ..._n(m) }, $ !== void 0) {
          const fe = z.nodes[Q.source];
          if (fe.kind !== "extrusion")
            throw new Error(h("Only a plate drawn as a sketch has a thickness to change here. Change the body the sheet was made of."));
          z.nodes[fe.id] = { ...fe, distance: $ };
        }
        y && r(z, p, y);
        for (const fe of d)
          r(z, fe.id, fe.display);
      });
    },
    /** Take an exact feature out again: its source takes its place. `above`: the features made on it, computed again. */
    removeExactFeature(p, m = []) {
      I("Remove exact feature", (y) => {
        if (y.nodes[p]?.kind !== "exact-feature")
          throw new Error(h("Select an exact feature"));
        ir(y, p, "exact-feature");
        const d = y.roots.find((P) => za(y, P, p)), $ = Cu(y, p);
        for (const { id: P, display: z } of m)
          r(y, P, z);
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
      p.forEach(($, P) => {
        if ($.copyOf && !(Number.isInteger($.copyOf.source) && $.copyOf.source >= 0 && $.copyOf.source < P && !p[$.copyOf.source].copyOf))
          throw new Error(h("A repeated part must follow the body it repeats."));
      });
      const d = p.map(($) => $.id ?? ve());
      return I(m, ($) => {
        const P = p.some((Q) => !Q.copyOf && Q.body.freeform) ? Hs : p.some((Q) => Q.copyOf) ? Zs : 45;
        Ve($, P);
        const z = new Set($.roots.map((Q) => $.nodes[Q].name));
        return p.forEach((Q, Y) => {
          if (Object.hasOwn($.nodes, d[Y]))
            throw new Error(h("Object identity already exists"));
          const fe = ut(Q.name.trim() || h("STEP body"), z);
          z.add(fe);
          const W = Q.color && /^#[0-9a-fA-F]{6}$/.test(Q.color) ? Q.color : "#9aa7b4";
          if (Q.copyOf) {
            const { position: ae, rotation: re } = Q.copyOf.transform;
            $.nodes[d[Y]] = { id: d[Y], kind: "instance", instanceVersion: 1, source: d[Q.copyOf.source], name: fe, color: W, transform: { position: [...ae], rotation: [...re], scale: [1, 1, 1] } };
          } else
            $.nodes[d[Y]] = {
              ...Gs(Q.body),
              id: d[Y],
              name: fe,
              color: W,
              transform: { ...at(), position: Q.position ? [...Q.position] : [0, 0, 0] }
            };
          $.roots.push(d[Y]);
        }), y.length && Du($, y, d), d;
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
        m.freeform && Ve(d, Hs);
        const { name: P, color: z, transform: Q, reference: Y, role: fe, provenance: W, physics: ae } = $;
        d.nodes[p] = { ...Gs(m), id: p, name: P, color: z, transform: Q, ...Y ? { reference: Y } : {}, ...fe ? { role: fe } : {}, ...W ? { provenance: W } : {}, ...ae ? { physics: ae } : {} };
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
            m.nodes[y] = { ...$, edges: rl(d, !0) };
          }
        for (const { id: y, display: d } of p)
          r(m, y, d);
      });
    },
    fragment(p = i) {
      return Oc(s, p);
    },
    insert(p, m = [0, 0, 0], y = {}) {
      const d = Ht(p);
      if (d.parametric && !y.mergeParameters)
        throw new Error(h("Enable parameter namespace merging when inserting a parametric model"));
      const $ = y.replace ?? [];
      I(y.label ?? "Add shape", (P) => {
        if ($.length) {
          if ($.some((z) => !P.roots.includes(z)))
            throw new Error(h("Select a top-level body"));
          P.roots = P.roots.filter((z) => !$.includes(z)), P.joints && (P.joints = jr(P.joints.filter((z) => P.roots.includes(z.bodyA) && P.roots.includes(z.bodyB)))), Or(P);
        }
        return vi(P, d, (z) => {
          z.transform.position = z.transform.position.map((Q, Y) => Q + m[Y]);
        }, y.mergeParameters ? m : void 0, y.keepSuppressed);
      });
    },
    /** Records where bodies come from and under which licence (document version 56). Exports carry it. */
    recordLicence(p, m) {
      if (!p.length || p.some((y) => !s.roots.includes(y)))
        throw new Error(h("Select top-level bodies, or name them"));
      I("Record source and licence", (y) => {
        ln(y), y.version = Math.max(xr, y.version);
        const d = new TextEncoder().encode(JSON.stringify(p.map((P) => s.nodes[P]))), $ = ma(m, { bytes: d, format: "crispcad-body" }, "Recorded for the body as it was in CrispCAD at this time");
        y.provenance = { version: 1, records: [...(y.provenance?.records ?? []).map((P) => structuredClone(P)), $] };
        for (const P of p)
          y.nodes[P] = { ...y.nodes[P], provenance: [...y.nodes[P].provenance ?? [], $.id] };
        return [...p];
      });
    },
    /** Takes back licences the user recorded. Records from a library or an imported file stay. */
    clearRecordedLicence(p) {
      const m = new Set((s.version >= 5 ? s.provenance?.records ?? [] : []).filter((d) => d.asset.licence.review === "declared" && d.selectedFile.format === "crispcad-body").map((d) => d.id)), y = p.filter((d) => s.nodes[d]?.provenance?.some(($) => m.has($)));
      return y.length && I("Remove recorded licence", (d) => {
        for (const $ of y) {
          const { provenance: P, ...z } = d.nodes[$], Q = P.filter((Y) => !m.has(Y));
          d.nodes[$] = { ...z, ...Q.length ? { provenance: Q } : {} };
        }
        return Xs(d), d.provenance?.records.length || delete d.provenance, [...p];
      }), y.length;
    },
    /** Standard parts (fasteners.ts) placed by world transforms, in one Undo step. Each fragment
     * root gets `transform` composed with its own. Returns the new root ids. */
    insertPlaced(p, m = "Insert standard parts") {
      if (!p.length)
        throw new Error(h("Nothing to insert"));
      const y = p.map(($) => Ht($.fragment));
      if (y.some(($) => $.parametric))
        throw new Error(h("Enable parameter namespace merging when inserting a parametric model"));
      let d = [];
      return I(m, ($) => (d = y.flatMap((P, z) => vi($, P, (Q) => {
        Q.transform = ju(p[z].transform, Q.transform);
      })), d)), d;
    },
    /** Standard holes (`hole` nodes, document version 47) in one Undo step. With `target`, the
     * holes cut that top-level body: they join it when it is already a solid/hole union, otherwise
     * the body and the holes become one. Returns the hole ids. */
    addStandardHoles(p, m, y = "Add standard hole") {
      if (!p.length)
        throw new Error(h("Nothing to insert"));
      const d = p.map(() => ve());
      return I(y, ($) => {
        Ve($, 47);
        const P = new Set(Object.values($.nodes).map((W) => W.name));
        if (p.forEach((W, ae) => {
          const re = ut(W.name ?? h`${W.hole.standard.thread} hole`, P);
          P.add(re), $.nodes[d[ae]] = { ...structuredClone(W.hole), id: d[ae], name: re, color: "#7d8794", role: "hole", transform: structuredClone(W.transform) };
        }), m === void 0)
          return $.roots.push(...d), d;
        const z = $.nodes[m];
        if (!z || !$.roots.includes(m))
          throw new Error(h("Choose a top-level body for the hole"));
        if (z.reference || z.role === "hole")
          throw new Error(h("Holes cut solid bodies, not reference helpers or other holes"));
        const Q = JSON.stringify(z.transform) === JSON.stringify(at());
        if (z.kind === "boolean" && z.useHoleRoles && Q && z.inputs.length + d.length <= 100)
          return z.inputs = [...z.inputs, ...d], d;
        if ($.joints?.some((W) => W.bodyA === m || W.bodyB === m))
          throw new Error(h("Detach the selected bodies’ joints before combining them"));
        const Y = ve(), fe = z.physics ?? Jn();
        return $.nodes[Y] = { id: Y, kind: "boolean", operation: "union", inputs: [m, ...d], useHoleRoles: !0, name: z.name, color: z.color, transform: at(), physics: { ...fe, intent: "rigid", parameters: void 0, sourcePreset: void 0, collisionHint: void 0 } }, z.name = ut(h`${z.name} body`, P), $.roots.splice($.roots.indexOf(m), 1, Y), d;
      }), d;
    },
    add(p, m = {}) {
      const y = ve();
      return I(`Add ${p.kind}`, (d) => (d.nodes[y] = { ...structuredClone(p), id: y, name: ut(m.name ?? `${p.kind[0].toUpperCase()}${p.kind.slice(1)}`, new Set(d.roots.map(($) => d.nodes[$].name))), color: m.color ?? "#eea52b", transform: structuredClone(m.transform ?? at()) }, d.roots.push(y), [y])), y;
    },
    update(p, m) {
      I("Edit object", (y) => {
        if (!y.nodes[p])
          throw new Error(h("Object does not exist"));
        if (bn(y, p), y.version >= 5 && "provenance" in m)
          throw new Error("Use attachProvenance to record sources");
        if ("program" in m)
          throw new Error(h("Use updateCode to edit a code program"));
        if ("generator" in m)
          throw new Error(h("Use shape regeneration to change generator inputs"));
        if (y.nodes[p].kind === "exact-body" && ["brep", "display", "measures", "origin", "bodyVersion"].some(($) => $ in m))
          throw new Error(h("An imported exact body keeps its B-rep; import the STEP file again to replace it"));
        if (y.nodes[p].kind === "surface" && ["display", "surfaceVersion", "reference", ...tl].some(($) => $ in m))
          throw new Error(h("A surface is a sheet: it stays a reference body. Change what it is made from with surface edit."));
        if (y.nodes[p].kind === "exact-feature" && ["display", "source", "others", "featureVersion", ...Xo].some(($) => $ in m))
          throw new Error(h("Edit an exact feature with Edit exact feature, or recompute it with the exact kernel"));
        if (m.id && m.id !== p || m.kind && m.kind !== y.nodes[p].kind)
          throw new Error(h("Cannot change object identity or kind"));
        const d = nl(y.nodes[p], { ...y.nodes[p], ...structuredClone(m) });
        Dr(y, d), y.nodes[p] = d;
      });
    },
    transform(p) {
      I("Transform selection", (m) => {
        for (const { id: y, transform: d } of p) {
          if (!m.nodes[y])
            throw new Error(h("Object does not exist"));
          bn(m, y);
          const $ = { ...m.nodes[y], transform: el(m.nodes[y], structuredClone(d)) };
          Dr(m, $), m.nodes[y] = $;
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
        Or(y);
      });
    },
    combine(p, m = i) {
      const y = [...new Set(m)], d = ve();
      return I(p === "subtract" ? "Subtract (first selected is the base)" : p, ($) => {
        if (y.length < 2 || !y.every((re) => $.roots.includes(re)))
          throw new Error(h("Select at least two top-level bodies"));
        if (y.some((re) => $.nodes[re].reference))
          throw new Error(h("Reference helpers cannot be combined into printable solids"));
        if ($.joints?.some((re) => y.includes(re.bodyA) || y.includes(re.bodyB)))
          throw new Error(h("Detach the selected bodies’ joints before combining them"));
        const P = p === "union" ? y.filter((re) => $.nodes[re].role === "hole") : [], z = y.filter((re) => !P.includes(re)), Q = P.length > 0, Y = z.length ? z : y, fe = Y[0], W = $.nodes[fe].physics ?? Jn();
        if (Y.some((re) => {
          const te = $.nodes[re].physics ?? Jn();
          return te.densityKgM3 !== W.densityKgM3 || te.friction !== W.friction || te.restitution !== W.restitution || te.motion !== W.motion;
        }))
          throw new Error(h("Combined solids must share density, contact material and motion type. Keep different materials as separate bodies."));
        $.nodes[d] = { id: d, kind: "boolean", operation: p, inputs: y, ...Q ? { useHoleRoles: !0, ...z.length ? {} : { role: "hole" } } : {}, name: p[0].toUpperCase() + p.slice(1), color: $.nodes[fe].color, transform: at(), physics: { ...W, intent: "rigid", parameters: void 0, sourcePreset: void 0, collisionHint: void 0 } }, Q && ($.version = Math.max($.version, 7));
        const ae = Math.min(...y.map((re) => $.roots.indexOf(re)));
        return $.roots = $.roots.filter((re) => !y.includes(re)), $.roots.splice(ae, 0, d), [d];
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
        return m.roots.splice(m.roots.indexOf(p), 1, ...y.inputs), delete m.nodes[p], Xs(m), m.parametric && (m.parametric.bindings = m.parametric.bindings.filter((d) => d.nodeId !== p)), [...y.inputs];
      });
    },
    duplicate(p = i) {
      I("Duplicate", (m) => {
        const y = p.filter((Q) => m.roots.includes(Q));
        if (!y.length)
          throw new Error(h("Select a top-level body"));
        const d = m.parametric?.bindings.slice() ?? [], $ = [], P = /* @__PURE__ */ new Map(), z = /* @__PURE__ */ new Map();
        for (const Q of y) {
          const Y = /* @__PURE__ */ new Map(), fe = (re) => {
            if (Y.has(re))
              return Y.get(re);
            const te = ve();
            Y.set(re, te);
            const ee = Yr(m.nodes[re]);
            if (ee.id = te, ee.kind === "boolean" && (ee.inputs = ee.inputs.map(fe)), (ee.kind === "mirror" || ee.kind === "split" || ee.kind === "pattern" || ee.kind === "exact-feature") && (ee.source = fe(ee.source)), ee.kind === "exact-feature" && Object.assign(ee, Wo(ee, (me) => Y.get(me))), ee.kind === "exact-feature" && ee.sketchId && m.sketches?.[ee.sketchId]) {
              const me = structuredClone(m.sketches[ee.sketchId]);
              me.id = ve(), me.profile.id = ve(), delete me.artworkSourceId, delete me.artworkProfile, typeof me.plane == "object" && (me.plane = { face: pa(me.plane.face, (Pe) => Y.get(Pe)) }), m.sketches[me.id] = me, ee.sketchId = me.id;
            }
            if (hs(ee)) {
              let me = P.get(ee.sketchId);
              if (!me) {
                me = ve(), P.set(ee.sketchId, me);
                const Pe = structuredClone(m.sketches[ee.sketchId]);
                Pe.id = me, Pe.profile.id = ve(), delete Pe.artworkSourceId, delete Pe.artworkProfile, m.sketches[me] = Pe;
              }
              ee.sketchId = me;
            }
            return m.nodes[te] = ee, te;
          }, W = fe(Q), ae = m.nodes[W];
          ae.name = ut(ae.name.replace(/(?: copy| Kopie)(?: \d+)?$/, "") + h(" copy"), new Set(m.roots.map((re) => m.nodes[re].name))), ae.transform.position[0] += 10, m.roots.push(W), $.push(W);
          for (const [re, te] of Y)
            z.set(re, te);
          m.parametric && m.parametric.bindings.push(...d.filter((re) => Y.has(re.nodeId)).map((re) => ({ ...re, nodeId: Y.get(re.nodeId), expression: re.nodeId === Q && re.property === "positionX" ? Qc(re.expression, m.parametric, 10) : re.expression })));
        }
        if (ha(m, m, z), m.version >= 8 && m.tracers) {
          const Q = m.tracers.slice();
          m.tracers.push(...Q.filter((Y) => z.has(Y.bodyId)).map((Y) => ({ ...structuredClone(Y), id: ve(), bodyId: z.get(Y.bodyId) })));
        }
        return m.joints && m.joints.push(...Fa(m.joints.filter((Q) => y.includes(Q.bodyA) && y.includes(Q.bodyB)), z, m.joints)), $;
      });
    },
    remove(p = i, m = "Delete") {
      I(m, (y) => {
        if (!p.some((d) => y.roots.includes(d)))
          throw new Error(h("Select a top-level body"));
        return y.roots = y.roots.filter((d) => !p.includes(d)), y.joints && (y.joints = jr(y.joints.filter((d) => y.roots.includes(d.bodyA) && y.roots.includes(d.bodyB)))), Or(y), [];
      });
    },
    setInitialVelocity(p, m, y) {
      I("Set initial velocity", (d) => {
        if (xn(d), !d.roots.includes(p))
          throw new Error(h("Select a top-level body"));
        d.nodes[p].physics = { ...d.nodes[p].physics ?? Jn(), initialVelocityMmS: [...m], initialAngularVelocityDps: [...y] };
      });
    },
    setSimulation(p) {
      I("Configure simulation", (m) => {
        xn(m), m.simulation = structuredClone(p);
      });
    },
    applyPhysicsMaterial(p, m = i) {
      I("Change physics material", (y) => {
        if (!m.length)
          throw new Error(h("Select a top-level body"));
        for (const d of m) {
          if (!y.roots.includes(d) || y.nodes[d].reference || y.nodes[d].role === "hole")
            throw new Error(h("Select a top-level body"));
          y.nodes[d].physics = Zc(y.nodes[d].physics ?? Jn(), p);
        }
      });
    },
    addJoint(p, m, y, d, $, P = {}) {
      let z = "";
      return I("Add connector", (Q) => {
        xn(Q);
        const Y = Ws(Q, p, m, y, d, $, P);
        ["hinge", "slider"].includes(p) && (Y.control = { port: da(Q.joints ?? []) }), z = Y.id, (Q.joints ?? (Q.joints = [])).push(Y);
      }), z;
    },
    moveJoint(p, m, y) {
      I("Move connector", (d) => {
        const $ = d.joints?.find((z) => z.id === p);
        if (!$)
          throw new Error(h("Unknown connector"));
        const P = Ws(d, $.kind, $.bodyA, $.bodyB, m, y);
        for (const z of ["anchorA", "anchorB", "axisA", "axisB"])
          $[z] = P[z];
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
      const y = p.id ?? ve();
      return j("Add printer profile", (d) => {
        if (d.profiles.some(($) => $.id === y))
          throw new Error(h("That printer profile exists already"));
        d.profiles.push(structuredClone({ ...p, id: y })), m && (d.active = y);
      }), y;
    },
    /** Requirements kept in the model (document version 64): one Undo step each; returns the new one's id. */
    addRequirement(p) {
      const m = p.id ?? ve();
      return I("Add requirement", (y) => {
        Ve(y, p.face !== void 0 || p.direction !== void 0 ? Ks : Gc), y.requirements = [...y.requirements ?? [], structuredClone({ ...p, id: m })];
      }), m;
    },
    updateRequirement(p, m) {
      I("Edit requirement", (y) => {
        const d = y.requirements ?? [], $ = d.findIndex((z) => z.id === p);
        if ($ < 0)
          throw new Error(h("No such requirement"));
        const P = { ...d[$], ...structuredClone(m) };
        for (const z of Object.keys(P))
          P[z] === void 0 && delete P[z];
        (P.face !== void 0 || P.direction !== void 0) && Ve(y, Ks), y.requirements = d.map((z, Q) => Q === $ ? P : z);
      });
    },
    /** Building instructions (document version 66): the whole block replaced in one Undo step; undefined removes it. */
    setInstructions(p, m = "Edit building steps") {
      I(m, (y) => {
        if (!p) {
          delete y.instructions;
          return;
        }
        Ve(y, p.steps.some((d) => d.view !== void 0) ? ua : fa), y.instructions = structuredClone(p), Hc(y);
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
        m.joints && (m.joints = jr(m.joints.filter((y) => y.id !== p)));
      });
    },
    /** Couple two hinges as meshing gears: ω(second) = ratio · ω(first), relative to each hinge frame. */
    meshGears(p, m, y) {
      I("Mesh gears", (d) => {
        const $ = d.joints?.find((z) => z.id === p), P = d.joints?.find((z) => z.id === m);
        if ($?.kind !== "hinge" || P?.kind !== "hinge" || $ === P)
          throw new Error(h("Choose two different hinge connectors"));
        if (!Number.isFinite(y) || Math.abs(y) < 1e-3 || Math.abs(y) > 1e3)
          throw new Error(h("Gear ratio must be between 0.001 and 1000 in magnitude"));
        xn(d), delete P.gearMesh, $.gearMesh = { joint: P.id, ratio: y };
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
        xn($), d = ve(), ($.tracers ?? ($.tracers = [])).push({ id: d, bodyId: p, point: [...m], color: y });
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
        m.joints && (m.joints = jr(m.joints.filter((y) => !p.includes(y.bodyA) && !p.includes(y.bodyB))));
      });
    },
    undo() {
      const p = g.pop();
      if (!p)
        return;
      const m = c;
      k.push(q()), { document: s, selection: i, label: c } = p, a++, D({ version: 1, kind: "undo" }, `Undo: ${m}`), K();
    },
    redo() {
      const p = k.pop();
      p && (g.push(q()), { document: s, selection: i, label: c } = p, a++, D({ version: 1, kind: "redo" }, `Redo: ${c}`), K());
    },
    /** Takes another state of this project (from a connected agent) as one Undo step. */
    replaceDocument(p, m) {
      const y = Ht(p);
      if (y.id !== s.id)
        throw new Error(h("The change belongs to another project."));
      I(m, (d) => {
        const $ = d;
        for (const P of Object.keys($))
          delete $[P];
        return Object.assign($, structuredClone(y)), i.filter((P) => y.roots.includes(P));
      });
    },
    load(p) {
      s = Cr(typeof p == "string" ? jc(p) : Ht(p)), f = !1, i = [], g.length = 0, k.length = 0, c = "Opened", a++, K();
    },
    serialize() {
      return oa(s);
    },
    dispose() {
      b = !0, S.clear(), w.clear(), g.length = 0, k.length = 0;
    }
  };
  return le;
}
const Pu = { stl: "sidecar", "3mf": "embedded", obj: "comments", urdf: "comments", step: "comments", ldraw: "comments", dxf: "comments" }, ts = (e, t) => e.roots.includes(t) && !e.nodes[t].reference && e.nodes[t].role !== "hole", Va = (e) => typeof e == "string" && !!e.trim() && e.length <= 4096 && !/[\u0000-\u001f]/.test(e);
function Ja(e, t, n) {
  const o = Ht(e), r = (n?.length ? n : o.roots).filter((g) => ts(o, g)), s = [], i = /* @__PURE__ */ new Set(), a = /* @__PURE__ */ new Set();
  if (o.version >= 5) {
    const g = (k) => {
      if (i.has(k))
        return;
      i.add(k);
      const S = o.nodes[k], w = [...S.provenance ?? []];
      s.push({ id: k, provenanceIds: w }), w.forEach((_) => a.add(_)), $a(S).forEach(g);
    };
    r.forEach(g);
  }
  const c = (o.version >= 5 ? o.provenance?.records ?? [] : []).filter((g) => a.has(g.id)), f = c.length > 0, b = Pu[t];
  return { format: t, rootIds: r, attributed: f, records: c, nodes: s, carrier: b, terms: ka(c), notesRequired: f && (b === "sidecar" || b === "embedded") };
}
function Ru(e, t, n = {}) {
  const o = Ja(e, t, n.rootIds);
  if (o.terms.nonCommercial.length && !n.nonCommercial)
    throw new ps(o.terms.nonCommercial, "export");
  if (o.notesRequired && !Va(n.modificationNotes))
    throw new Error(h("Describe changes since insertion accurately (modificationNotes), including when unchanged."));
  return o;
}
const Xn = { value: -1 / 0, exact: !0 }, to = { value: 1 / 0, exact: !1 }, Nr = (e, t) => e[0] * t[0] + e[1] * t[1] + e[2] * t[2], bs = (e) => 1e-9 * (1 + Math.abs(e)), Si = /* @__PURE__ */ new WeakMap();
function Lu(e) {
  let t = Si.get(e);
  return t || (t = Fl(e), Si.set(e, t)), t;
}
function ns(e) {
  if (!e.length)
    return Xn;
  const t = Math.max(...e.map((n) => n.value));
  return { value: t, exact: t === -1 / 0 || e.some((n) => n.exact && n.value >= t - bs(t)) };
}
function qa(e) {
  const [t, ...n] = e;
  return !t || t.value === -1 / 0 ? Xn : { value: t.value, exact: t.exact && n.every((o) => o.value < t.value - bs(t.value)) };
}
const Ya = (e) => ({ value: e.reduce((t, n) => t + n.value, 0), exact: e.every((t) => t.exact) }), Ka = (e) => e.length === 1 ? e[0] : { value: Math.min(...e.map((t) => t.value)), exact: !1 };
function _u(e) {
  const t = e * Math.PI / 180;
  return [Math.cos(t), -Math.sin(t), Math.sin(t), Math.cos(t)];
}
function Ai(e, t) {
  const n = Math.hypot(...e), [o, r, s] = e.map((b) => b / n), i = t * Math.PI / 180, a = Math.cos(i), c = Math.sin(i), f = 1 - a;
  return [f * o * o + a, f * o * r - c * s, f * o * s + c * r, f * o * r + c * s, f * r * r + a, f * r * s - c * o, f * o * s - c * r, f * r * s + c * o, f * s * s + a];
}
const So = (e, t) => [e[0] * t[0] + e[3] * t[1] + e[6] * t[2], e[1] * t[0] + e[4] * t[1] + e[7] * t[2], e[2] * t[0] + e[5] * t[1] + e[8] * t[2]];
function Pt(e, t) {
  const [n, o] = t;
  switch (e.kind) {
    case "empty":
      return Xn;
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
      const [r, s, i, a] = _u(e.angle);
      return Pt(e.profile, [r * n + i * o, s * n + a * o]);
    }
    case "affine": {
      const r = e.matrix, s = Pt(e.profile, [r[0] * n + r[3] * o, r[1] * n + r[4] * o]);
      return { value: s.value + n * r[2] + o * r[5], exact: s.exact };
    }
    case "offset": {
      const r = Pt(e.profile, t);
      return e.distance >= 0 && e.round ? { value: r.value + e.distance * Math.hypot(n, o), exact: r.exact } : e.distance <= 0 ? { value: r.value, exact: e.distance === 0 && r.exact } : to;
    }
    case "union":
    case "hull":
      return ns(e.profiles.map((r) => Pt(r, t)));
    case "subtract":
      return qa(e.profiles.map((r) => Pt(r, t)));
    case "intersect":
      return Ka(e.profiles.map((r) => Pt(r, t)));
    case "minkowski":
      return Ya(e.profiles.map((r) => Pt(r, t)));
    default:
      return to;
  }
}
function It(e, t) {
  const [n, o, r] = t, s = Math.hypot(n, o);
  switch (e.kind) {
    case "empty":
      return Xn;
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
        return { value: _l(Lu(e.smooth), t), exact: !0 };
      let i = -1 / 0;
      for (const a of e.points)
        i = Math.max(i, Nr(a, t));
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
        return to;
      const i = Pt(e.profile, [n, o]);
      return { value: i.value + Math.max(0, r * e.height), exact: i.exact };
    }
    case "revolve": {
      if (e.angle === 0)
        return Xn;
      const i = Math.min(Math.abs(e.angle), 360) * Math.PI / 180, [a, c] = e.angle > 0 ? [0, i] : [-i, 0], f = (D) => n * Math.cos(D) + o * Math.sin(D), b = Math.atan2(o, n), g = (D) => i >= 2 * Math.PI - 1e-12 || [D - 2 * Math.PI, D, D + 2 * Math.PI].some((N) => N >= a && N <= c), k = g(b) ? s : Math.max(f(a), f(c)), S = g(b + Math.PI) ? -s : Math.min(f(a), f(c)), w = ns([Pt(e.profile, [k, r]), Pt(e.profile, [S, r])]), _ = Pt(e.profile, [-1, 0]);
      return { value: w.value, exact: w.exact && _.exact && _.value <= bs(0) };
    }
    case "move": {
      const i = It(e.shape, t);
      return { value: i.value + Nr(t, e.vector), exact: i.exact };
    }
    case "scale":
      return It(e.shape, [n * e.vector[0], o * e.vector[1], r * e.vector[2]]);
    case "rotate": {
      let i = t;
      for (const [a, c] of [[[0, 0, 1], e.vector[2]], [[0, 1, 0], e.vector[1]], [[1, 0, 0], e.vector[0]]])
        c && (i = So(Ai(a, c), i));
      return It(e.shape, i);
    }
    case "axisRotate":
      return It(e.shape, So(Ai(e.vector, e.angle), t));
    case "mirror": {
      const i = Math.hypot(...e.vector);
      if (i < 1e-12)
        return It(e.shape, t);
      const a = e.vector.map((f) => f / i), c = 2 * Nr(a, t);
      return It(e.shape, [n - c * a[0], o - c * a[1], r - c * a[2]]);
    }
    case "affine": {
      const i = e.matrix, a = It(e.shape, So([i[0], i[1], i[2], i[4], i[5], i[6], i[8], i[9], i[10]], t));
      return { value: a.value + n * i[3] + o * i[7] + r * i[11], exact: a.exact };
    }
    case "repeat": {
      if (e.count < 1)
        return Xn;
      const i = It(e.shape, t);
      return { value: i.value + Math.max(0, (e.count - 1) * Nr(t, e.step)), exact: i.exact };
    }
    case "union":
    case "hull":
      return ns(e.shapes.map((i) => It(i, t)));
    case "subtract":
      return qa(e.shapes.map((i) => It(i, t)));
    case "intersect":
      return Ka(e.shapes.map((i) => It(i, t)));
    case "minkowski":
      return Ya(e.shapes.map((i) => It(i, t)));
    default:
      return to;
  }
}
function Ao(e) {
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
async function Wa(e, t) {
  const n = Ht(e);
  if (n.version < 5)
    throw new Error("No recorded library provenance for selected geometry; legacy fields are opaque.");
  if (!["stl", "3mf"].includes(t.format) || typeof t.filename != "string" || !t.filename.trim() || t.filename.length > 240 || /[\u0000-\u001f\u007f/\\]/.test(t.filename) || !(t.format === "stl" ? /\.stl$/i : /\.model$/i).test(t.filename))
    throw new Error("Attribution requires an STL or 3MF model part filename without a path.");
  if (!(t.bytes instanceof Uint8Array) || !t.bytes.byteLength)
    throw new Error("Attribution requires nonempty export bytes.");
  if (!Va(t.modificationNotes))
    throw new Error("Explicit export modification notes are required.");
  const o = [...t.rootIds ?? n.roots.filter((w) => ts(n, w))];
  if (!o.length || new Set(o).size !== o.length || o.some((w) => !ts(n, w)))
    throw new Error("Attribution requires distinct printable document roots.");
  const r = Ja(n, t.format, o), s = [...r.records], i = r.nodes.map(({ id: w, provenanceIds: _ }) => ({ id: w, provenanceIds: [..._] }));
  if (!s.length)
    throw new Error("No recorded library provenance for selected geometry.");
  const a = t.bytes.slice(), { filename: c, format: f } = t, b = t.modificationNotes, g = new TextEncoder().encode(oa(n)), [k, S] = await Promise.all([Zn(a), Zn(g)]);
  return {
    format: "brickwright-model-attribution",
    version: 1,
    scope: "recorded-library-provenance",
    geometryBinding: "caller-supplied-export",
    output: { filename: c, format: f, sha256: k, bytes: a.byteLength, units: "mm", modificationNotes: b },
    project: { id: n.id, title: n.title, sha256: S, hashEncoding: "utf8-serializeDocument" },
    rootIds: o,
    nodes: i,
    records: s,
    ...r.terms.nonCommercial.length ? { nonCommercialUseConfirmed: !0 } : {}
  };
}
function Fu(e) {
  const t = [
    `Credits and licences for: ${e.project.title}`,
    "",
    `This model contains ${e.records.length} recorded source${e.records.length === 1 ? "" : "s"}. Keep these credits with the model when you share it.`,
    `Changes before this export: ${e.output.modificationNotes}`,
    ""
  ], n = ka(e.records);
  n.nonCommercial.length && t.push(`Non-commercial use only: ${n.nonCommercial.join(", ")}. Exported after the user confirmed non-commercial use.`, "");
  for (const { asset: o, selectedFile: r, modificationNotes: s } of e.records)
    t.push(`${o.title} (version ${o.version})`, `  Author: ${o.author}`, `  Licence: ${o.licence.spdx}`, `  Attribution: ${o.licence.attribution}`, `  Source: ${o.sourceUrl}`, `  File: ${r.url ?? r.path} (SHA-256 ${r.sha256})`, `  Changes when inserted: ${s}`, "");
  return t.join(`
`);
}
class Ei {
  constructor(t, n) {
    Ne(this, "source");
    Ne(this, "color");
    this.source = t, this.color = n;
  }
}
class Ut {
  constructor(t, n) {
    Ne(this, "points");
    Ne(this, "source");
    this.points = t, this.source = n ?? `polygon2d([${t.map((o) => "[" + o.join(", ") + "]").join(", ")}])`;
  }
}
class Pr {
  constructor(t) {
    Ne(this, "points");
    this.points = t;
  }
}
let $n = class {
  constructor(t, n) {
    Ne(this, "node");
    Ne(this, "scope");
    this.node = t, this.scope = n;
  }
}, on = class {
  constructor(t, n) {
    Ne(this, "path");
    Ne(this, "receiver");
    this.path = t, this.receiver = n;
  }
}, Bu = class {
  constructor(t) {
    Ne(this, "value");
    this.value = t;
  }
}, Rr = class {
  constructor(t) {
    Ne(this, "parent");
    Ne(this, "values", /* @__PURE__ */ new Map());
    Ne(this, "constants", /* @__PURE__ */ new Set());
    this.parent = t;
  }
  find(t) {
    return this.values.has(t) ? this : this.parent?.find(t);
  }
};
const Eo = Object.freeze({ steps: 2e4, loopIterations: 64, arrayItems: 256, callDepth: 32, astDepth: 128, astNodes: 8192 });
function zu(e, t = {}, n = {}) {
  if (typeof e != "string")
    throw new Wn(h("Expected source text"), 0, "");
  let o = 0, r = 0, s = 0, i = !1, a = !1;
  const c = (R, O, B = "invalid-source") => {
    throw new Wn(R, O?.start ?? s, e, B);
  }, f = (R, O) => c(h`Unsupported JSCAD feature “${R}”`, O, "unsupported-feature"), b = (R) => {
    s = R.start, ++o > Eo.steps && c(h("JSCAD evaluation budget exceeded"), R, "resource-limit");
  };
  new TextEncoder().encode(e).length > qr.sourceBytes && c(h("Source exceeds 32 KiB"));
  let g;
  try {
    g = va(e, { ecmaVersion: 2022, sourceType: "module" });
  } catch (R) {
    return R instanceof RangeError && c(h("JSCAD syntax nesting limit exceeded"), void 0, "resource-limit"), c(h("Invalid JavaScript syntax"), { start: R.pos ?? 0 });
  }
  const k = [{ node: g, depth: 0 }];
  let S = 0;
  for (; k.length; ) {
    const R = k.pop();
    (++S > 8192 || R.depth > 128) && c(h("JSCAD syntax tree limit exceeded"), R.node, "resource-limit");
    for (const O of Object.values(R.node))
      for (const B of Array.isArray(O) ? O : [O])
        B && typeof B == "object" && typeof B.type == "string" && k.push({ node: B, depth: R.depth + 1 });
  }
  const w = (R) => (["__proto__", "prototype", "constructor"].includes(R) && f(R), R), _ = () => /* @__PURE__ */ Object.create(null), D = (R) => typeof R == "object" && R !== null && Object.getPrototypeOf(R) === null, N = (R) => ((typeof R != "number" || !Number.isFinite(R) || Math.abs(R) > 1e9) && c(h("Expected a finite JSCAD number")), R), K = (R) => ((!Array.isArray(R) || R.length > Eo.arrayItems) && c(h("Expected a bounded JSCAD array")), R), q = (R, O = 3) => {
    const B = K(R);
    return B.length !== O && c(h`Expected a JSCAD vector with ${O} components`), B.map(N);
  }, I = (R) => (R.length > Eo.arrayItems && c(h("JSCAD array limit exceeded"), void 0, "resource-limit"), R), j = (R, O) => (R.length > qr.sourceBytes && c(h("JSCAD expanded source limit exceeded"), void 0, "resource-limit"), new Ei(R, O));
  function ne(R) {
    const O = [], B = (xe, F = 0) => {
      if (F > 32 && c(h("JSCAD array nesting limit exceeded"), void 0, "resource-limit"), Array.isArray(xe))
        for (const ye of xe)
          B(ye, F + 1);
      else xe instanceof Ei ? O.push(xe) : c(h("Expected JSCAD solid geometry"));
      O.length > 256 && c(h("JSCAD array limit exceeded"), void 0, "resource-limit");
    };
    for (const xe of R)
      B(xe);
    return O;
  }
  const ue = (R) => (R.length > qr.sourceBytes && c(h("JSCAD generated profile exceeds source budget"), void 0, "resource-limit"), new Ut([], R)), H = (R, O) => (O.length || c(h("JSCAD construction returned no solids")), O.length === 1 && R !== "hull" ? O[0] : j(`${R}(${O.map((B) => B.source).join(", ")})`)), U = new Rr(), J = _(), oe = _();
  J.exports = oe, U.values.set("module", J), U.values.set("exports", oe), U.values.set("require", new on("require")), U.values.set("Math", new on("Math")), U.values.set("undefined", void 0);
  function se(R, O) {
    w(O);
    const B = R.find(O);
    return B || c(h`Unknown JSCAD name “${O}”`), B.values.get(O);
  }
  function pe(R, O) {
    if (w(O), R instanceof on)
      return R.path === "Math" && O === "PI" ? Math.PI : R.path === "Math" && O === "E" ? Math.E : new on(R.path ? `${R.path}.${O}` : O);
    if (Array.isArray(R)) {
      if (O === "length")
        return R.length;
      if (["push", "concat", "map", "slice"].includes(O))
        return new on(`array.${O}`, R);
      if (/^\d+$/.test(O))
        return R[Number(O)];
    }
    return D(R) ? R[O] : f(`property ${O}`);
  }
  function le(R, O) {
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
        (F.type !== "Property" || F.computed) && f("destructuring", F), p(F.value, pe(O, String(F.key.name ?? F.key.value)), B, xe);
      return;
    }
    if (R.type === "ArrayPattern") {
      const F = K(O);
      R.elements.forEach((ye, ge) => {
        ye && p(ye, F[ge], B, xe);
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
      const xe = d(R.object, B), F = le(R, B);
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
    const xe = N(O), F = N(B);
    switch (R) {
      case "+":
        return N(xe + F);
      case "-":
        return N(xe - F);
      case "*":
        return N(xe * F);
      case "/":
        return N(xe / F);
      case "%":
        return N(xe % F);
      case "**":
        return N(xe ** F);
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
        return R.value === null || ["boolean", "string", "number"].includes(typeof R.value) ? (typeof R.value == "number" && N(R.value), typeof R.value == "string" && R.value.length > 1024 && f("long string", R), R.value) : f("literal", R);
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
            for (const [ye, ge] of Object.entries(F))
              B[w(ye)] = ge;
            continue;
          }
          (xe.type !== "Property" || xe.kind !== "init" || xe.method || xe.computed) && f("object property", xe), B[w(String(xe.key.name ?? xe.key.value))] = d(xe.value, O);
        }
        return B;
      }
      case "MemberExpression":
        return pe(d(R.object, O), le(R, O));
      case "ArrowFunctionExpression":
      case "FunctionExpression":
        return (R.async || R.generator) && f("async/generator", R), new $n(R, O);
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
        return R.operator === "!" ? !B : R.operator === "-" ? N(-N(B)) : R.operator === "+" ? N(B) : f(R.operator, R);
      }
      case "AssignmentExpression": {
        const B = R.operator === "=" ? d(R.right, O) : y(R.operator.slice(0, -1), d(R.left, O), d(R.right, O));
        return m(R.left, B, O), B;
      }
      case "UpdateExpression": {
        const B = N(d(R.argument, O)), xe = B + (R.operator === "++" ? 1 : -1);
        return m(R.argument, xe, O), R.prefix ? xe : B;
      }
      default:
        return f(R.type, R);
    }
  }
  function $(R, O) {
    for (const B of R)
      B.type === "FunctionDeclaration" && ((B.async || B.generator) && f("async/generator", B), O.values.set(w(B.id.name), new $n(B, O)));
    for (const B of R) {
      const xe = P(B, O);
      if (xe)
        return xe;
    }
  }
  function P(R, O) {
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
        return new Bu(R.argument ? d(R.argument, O) : void 0);
      case "BlockStatement":
        return $(R.body, new Rr(O));
      case "EmptyStatement":
        return;
      case "IfStatement":
        return d(R.test, O) ? P(R.consequent, O) : R.alternate ? P(R.alternate, O) : void 0;
      case "ForStatement": {
        const B = new Rr(O);
        R.init && (R.init.type === "VariableDeclaration" ? P(R.init, B) : d(R.init, B));
        let xe = 0;
        for (; !R.test || d(R.test, B); ) {
          ++xe > 64 && c(h("JSCAD loop limit exceeded"), R, "resource-limit");
          const F = P(R.body, B);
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
          p(B.local, B.type === "ImportSpecifier" ? pe(new on(""), B.imported.name) : new on(""), O);
        return;
      case "ExportNamedDeclaration":
        if (R.source)
          return f("re-export", R);
        if (R.declaration) {
          P(R.declaration, O);
          const B = J.exports;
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
            if (!D(J.exports))
              return f("module exports", R);
            J.exports[B.exported.name] = se(O, B.local.name);
          }
        return;
      case "ExportDefaultDeclaration": {
        if (!D(J.exports))
          return f("module exports", R);
        J.exports.main = R.declaration.type === "FunctionDeclaration" ? new $n(R.declaration, O) : d(R.declaration, O);
        return;
      }
      default:
        return f(R.type, R);
    }
  }
  function z(R, O) {
    ++r > 32 && c(h("JSCAD call depth exceeded"), void 0, "resource-limit");
    try {
      if (R instanceof $n) {
        const F = new Rr(R.scope);
        return R.node.id && F.values.set(R.node.id.name, R), R.node.params.forEach((ye, ge) => p(ye, O[ge], F)), R.node.body.type === "BlockStatement" ? $(R.node.body.body, F)?.value : d(R.node.body, F);
      }
      if (!(R instanceof on))
        return f("call target");
      let B = R.path;
      if (B === "require")
        return O.length !== 1 || O[0] !== "@jscad/modeling" ? f("require outside @jscad/modeling") : new on("");
      if (/^transforms\.(mirror|scale)[XYZ]$/.test(B)) {
        const F = "XYZ".indexOf(B.at(-1));
        if (B.startsWith("transforms.mirror")) {
          const ye = _();
          ye.normal = [0, 0, 0].map((ge, he) => he === F ? 1 : 0), O = [ye, ...O], B = "transforms.mirror";
        } else {
          const ye = N(O[0]);
          if (ye <= 0)
            return f("axis scale requires a positive factor");
          O = [[1, 1, 1].map((ge, he) => he === F ? ye : 1), ...O.slice(1)], B = "transforms.scale";
        }
      }
      if (B.startsWith("transforms.")) {
        const F = [], ye = (ge, he = 0) => {
          he > 32 && c(h("JSCAD array nesting limit exceeded"), void 0, "resource-limit"), Array.isArray(ge) ? ge.forEach((we) => ye(we, he + 1)) : (F.push(ge), I(F));
        };
        O.slice(1).forEach((ge) => ye(ge)), O = [O[0], ...F];
      }
      if (B.startsWith("Math.")) {
        const ye = { sin: Math.sin, cos: Math.cos, tan: Math.tan, asin: Math.asin, acos: Math.acos, atan: Math.atan, atan2: Math.atan2, sqrt: Math.sqrt, abs: Math.abs, floor: Math.floor, ceil: Math.ceil, round: Math.round, min: Math.min, max: Math.max, pow: Math.pow, hypot: Math.hypot }[B.slice(5)];
        return ye ? N(ye(...O.map(N))) : f(B);
      }
      if (B === "utils.degToRad")
        return N(O[0]) * Math.PI / 180;
      if (B === "utils.radToDeg")
        return N(O[0]) * 180 / Math.PI;
      if (R.receiver) {
        const F = R.receiver;
        switch (B) {
          case "array.push":
            return I([...F, ...O]), F.push(...O), F.length;
          case "array.concat":
            return I(F.concat(...O.map((ye) => Array.isArray(ye) ? ye : [ye])));
          case "array.slice":
            return F.slice(O[0] === void 0 ? 0 : N(O[0]), O[1] === void 0 ? void 0 : N(O[1]));
          case "array.map":
            return I(F.map((ye, ge) => z(O[0], [ye, ge, F])));
        }
        return f(B);
      }
      if (B.startsWith("maths.vec2.")) {
        const F = B.slice(11);
        if (F === "create")
          return [0, 0];
        const ye = K(O[0]);
        if (ye.length !== 2)
          return f(B);
        let ge;
        if (F === "fromAngleRadians") {
          const he = N(O[1]);
          ge = [Math.cos(he), Math.sin(he)];
        } else if (F === "normal") {
          const he = q(O[1], 2);
          ge = [-he[1], he[0]];
        } else if (F === "scale") {
          const he = q(O[1], 2), we = N(O[2]);
          ge = he.map((Ie) => Ie * we);
        } else
          return f(B);
        return ye[0] = N(ge[0]), ye[1] = N(ge[1]), ye;
      }
      if (["primitives.rectangle", "primitives.circle", "primitives.ellipse"].includes(B)) {
        const F = O[0] === void 0 ? _() : O[0];
        if (!D(F) || O.length > 1)
          return f(`${B} arguments`);
        const ye = B === "primitives.rectangle", ge = ye ? ["size", "center"] : ["radius", "center", "segments"];
        for (const Se of Object.keys(F))
          if (!ge.includes(Se))
            return f(`${B}.${Se}`);
        const he = q(F.center ?? [0, 0], 2), we = ye ? q(F.size ?? [2, 2], 2) : B === "primitives.circle" ? [N(F.radius ?? 1), N(F.radius ?? 1)] : q(F.radius ?? [1, 1], 2);
        if (we.some((Se) => Se <= 0) && c(h("Expected positive JSCAD profile dimensions")), ye) {
          const [Se, De] = we.map((_e) => _e / 2);
          return new Ut([[-Se, -De], [Se, -De], [Se, De], [-Se, De]].map((_e) => _e.map((ze, Ze) => N(ze + he[Ze]))));
        }
        const Ie = N(F.segments ?? 32);
        return (!Number.isInteger(Ie) || Ie < 3 || Ie > 256) && c(h("JSCAD profile segments must be an integer from 3 to 256")), new Ut(Array.from({ length: Ie }, (Se, De) => {
          const _e = 2 * Math.PI * De / Ie;
          return [N(he[0] + we[0] * Math.cos(_e)), N(he[1] + we[1] * Math.sin(_e))];
        }));
      }
      if (B.startsWith("transforms.") && O.slice(1).some((F) => F instanceof Ut)) {
        const F = O.slice(1);
        if (!F.length || !F.every((Se) => Se instanceof Ut))
          return f(`${B} mixed profiles/solids`);
        if (B === "transforms.transform") {
          const Se = K(O[0]).map(N);
          if (Se.length !== 16 || [Se[2], Se[6], Se[14]].some((_e) => _e !== 0) || Se[3] !== 0 || Se[7] !== 0 || Se[11] !== 0 || Se[15] !== 1)
            return f("profile affine matrix");
          const De = F.map((_e) => ue(`affine2d(${[Se[0], Se[4], Se[12], Se[1], Se[5], Se[13]].join(",")}, ${_e.source})`));
          return De.length === 1 ? De[0] : De;
        }
        if (B === "transforms.mirror") {
          const Se = O[0];
          if (!D(Se) || Object.keys(Se).some((rn) => !["normal", "origin"].includes(rn)))
            return f(B + " options");
          const De = q(Se.normal ?? [0, 0, 1]), _e = q(Se.origin ?? [0, 0, 0]);
          if (_e[2] !== 0 || De[2] !== 0 && (De[0] !== 0 || De[1] !== 0))
            return f("profile mirror outside XY plane");
          if (De[2] !== 0)
            return O.length === 2 ? O[1] : O.slice(1);
          const [ze, Ze] = De, At = ze * ze + Ze * Ze;
          At || c(h("Transform axis must be nonzero"));
          const ft = [1 - 2 * ze * ze / At, -2 * ze * Ze / At, 0, -2 * ze * Ze / At, 1 - 2 * Ze * Ze / At, 0];
          ft[2] = _e[0] - ft[0] * _e[0] - ft[1] * _e[1], ft[5] = _e[1] - ft[3] * _e[0] - ft[4] * _e[1];
          const Ft = F.map((rn) => ue(`affine2d(${ft.join(",")}, ${rn.source})`));
          return Ft.length === 1 ? Ft[0] : Ft;
        }
        const ye = B.slice(11);
        let ge = [0, 0], he = [1, 1], we = 0;
        if (ye === "translate") {
          const Se = K(O[0]);
          Se.length === 3 && N(Se[2]) === 0 ? ge = q(Se.slice(0, 2), 2) : ge = q(Se, 2);
        } else if (ye === "translateX" || ye === "translateY")
          ge[ye === "translateX" ? 0 : 1] = N(O[0]);
        else if (ye === "scale") {
          const Se = K(O[0]);
          if (Se.length > 3)
            return f("scale factor vector");
          if (he = q([...Se, ...Array(3 - Se.length).fill(1)]).slice(0, 2), he.some((De) => De === 0))
            return new Ut([]);
        } else if (ye === "rotateZ")
          we = N(O[0]);
        else if (ye === "rotate") {
          const Se = q(O[0]);
          if (Se[0] !== 0 || Se[1] !== 0)
            return f("profile rotation outside XY plane");
          we = Se[2];
        } else
          return f(B);
        const Ie = F.map((Se) => ue(`move2d(${ge.join(", ")}, rotate2d(${we * 180 / Math.PI}, scale2d(${he.join(", ")}, ${Se.source})))`));
        return Ie.length === 1 ? Ie[0] : Ie;
      }
      if (B === "geometries.geom3.create")
        return O.length ? f("geom3.create with polygons") : j("empty()");
      if (B === "primitives.polyhedron") {
        const F = O[0];
        if (!D(F) || Object.keys(F).some((we) => !["points", "faces", "orientation"].includes(we)) || O.length !== 1)
          return f("polyhedron options");
        const ye = K(F.points).map((we) => q(we)), ge = K(F.faces).map((we) => K(we).map(N)), he = F.orientation ?? "outward";
        return ["outward", "inward"].includes(he) ? j(`polyhedron([${ye.map((we) => "[" + we.join(",") + "]").join(",")}],[${ge.map((we) => "[" + (he === "inward" ? [...we].reverse() : we).join(",") + "]").join(",")}])`) : f("polyhedron orientation");
      }
      if (B === "primitives.polygon") {
        const F = O[0];
        return !D(F) || Object.keys(F).some((ye) => !["points", "closed"].includes(ye)) || F.closed === !1 ? f("primitives.polygon options") : new Ut(K(F.points).map((ye) => q(ye, 2)));
      }
      if (["maths.mat4.create", "maths.mat4.fromTranslation", "maths.mat4.fromScaling"].includes(B)) {
        const F = [1, 0, 0, 0, 0, 1, 0, 0, 0, 0, 1, 0, 0, 0, 0, 1];
        if (B === "maths.mat4.create")
          return O.length ? f(B) : F;
        const ye = K(O[0]), ge = q(O[1]);
        if (ye.length !== 16 || O.length !== 2)
          return f(B);
        if (B === "maths.mat4.fromTranslation")
          for (let he = 0; he < 3; he++)
            F[12 + he] = ge[he];
        else
          for (let he = 0; he < 3; he++)
            F[he * 5] = ge[he];
        return F.forEach((he, we) => ye[we] = he), ye;
      }
      if (B === "extrusions.slice.transform") {
        const F = K(O[0]).map(N), ye = O[1];
        return O.length !== 2 || !(ye instanceof Pr) || F.length !== 16 || F[3] !== 0 || F[7] !== 0 || F[11] !== 0 || F[15] !== 1 ? f("slice affine matrix") : new Pr(ye.points.map((ge) => [0, 1, 2].map((he) => N(F[he] * ge[0] + F[4 + he] * ge[1] + F[8 + he] * ge[2] + F[12 + he]))));
      }
      if (B === "extrusions.slice.fromPoints") {
        if (O.length !== 1)
          return f(B);
        const F = K(O[0]).map((ye) => {
          const ge = K(ye);
          return ge.length === 2 ? [...q(ge, 2), 0] : q(ge);
        });
        return F.length < 3 && c(h("Loft needs matching planar XY sections ordered along Z")), new Pr(F);
      }
      if (B === "extrusions.extrudeFromSlices") {
        const F = O[0];
        if (!D(F) || O.length !== 2 || Object.keys(F).some((we) => !["numberOfSlices", "callback", "capStart", "capEnd", "close", "repair"].includes(we)) || !(F.callback instanceof $n))
          return f("extrudeFromSlices options/callback");
        if (F.capStart !== void 0 && F.capStart !== !0 || F.capEnd !== void 0 && F.capEnd !== !0 || F.close !== void 0 && F.close !== !1 || F.repair !== void 0 && typeof F.repair != "boolean")
          return f("uncapped or closed slice loft");
        const ye = N(F.numberOfSlices ?? 2);
        (!Number.isInteger(ye) || ye < 2) && c(h("Loft needs matching planar XY sections ordered along Z")), ye > 128 && c(h("Loft exceeds the section or vertex budget"), void 0, "resource-limit");
        const ge = [];
        let he = 0;
        for (let we = 0; we < ye; we++) {
          const Ie = z(F.callback, [we / (ye - 1), we, O[1]]);
          if (Ie === null) {
            if (we === 0 || we === ye - 1)
              return f("skipped loft end cap");
            continue;
          }
          if (!(Ie instanceof Pr))
            return f("extrudeFromSlices callback must return a slice or null");
          ge.push(Ie.points), he += Ie.points.length, he > 4096 && c(h("Loft exceeds the section or vertex budget"), void 0, "resource-limit");
        }
        if (ge.length >= 2) {
          const we = ge[0], Ie = we[0];
          if (we.reduce((De, _e, ze) => {
            const Ze = we[(ze + 1) % we.length];
            return De + (_e[0] - Ie[0]) * (Ze[1] - Ie[1]) - (Ze[0] - Ie[0]) * (_e[1] - Ie[1]);
          }, 0) * (ge.at(-1)[0][2] - Ie[2]) < 0)
            return f("inside-out slice loft");
        }
        return j(`loft([${ge.map((we) => "[" + we.map((Ie) => "[" + Ie.join(",") + "]").join(",") + "]").join(",")}])`);
      }
      if (B === "extrusions.extrudeLinear") {
        const F = O[0], ye = O[1];
        return !D(F) || !(ye instanceof Ut) || Object.keys(F).some((ge) => !["height", "twistAngle", "twistSteps"].includes(ge)) || O.length !== 2 ? f("extrusions.extrudeLinear options/profile") : (N(F.twistAngle ?? 0) !== 0 && (a = !0), j(`extrudeProfile(${N(F.height ?? 1)}, ${ye.source}, ${N(F.twistAngle ?? 0) * 180 / Math.PI}, ${N(F.twistSteps ?? 1)})`));
      }
      if (B === "extrusions.extrudeRotate") {
        const F = O[0], ye = O[1];
        if (!D(F) || !(ye instanceof Ut) || Object.keys(F).some((we) => !["angle", "startAngle", "segments", "overflow"].includes(we)) || O.length !== 2 || F.overflow !== void 0 && F.overflow !== "cap")
          return f("extrusions.extrudeRotate options/profile");
        a = !0;
        const ge = N(F.angle ?? 2 * Math.PI), he = N(F.startAngle ?? 0);
        return ge <= 0 || ge > 2 * Math.PI || he < 0 || he + ge > 2 * Math.PI + 1e-10 ? f("extrudeRotate angle interval") : j(`rotate([0,0,${he * 180 / Math.PI}], revolve(${ye.source}, ${ge * 180 / Math.PI}, ${N(F.segments ?? 12)}))`);
      }
      if (B === "geometries.geom2.create")
        return O.length ? f("geom2.create with sides") : ue("union2d()");
      if (["hulls.hull", "hulls.hullChain", "booleans.union", "booleans.subtract", "booleans.intersect"].includes(B)) {
        const F = [], ye = (ge) => {
          Array.isArray(ge) ? ge.forEach(ye) : F.push(ge);
        };
        if (O.forEach(ye), F.some((ge) => ge instanceof Ut)) {
          if (!F.every((we) => we instanceof Ut))
            return f("mixed 2D profiles and 3D solids");
          const ge = F, he = B === "hulls.hull" ? "hull2d" : B === "booleans.subtract" ? "subtract2d" : B === "booleans.intersect" ? "intersect2d" : "union2d";
          return B === "hulls.hullChain" ? ge.length < 2 ? f("hullChain needs two profiles") : ue(`union2d(${ge.slice(1).map((we, Ie) => `hull2d(${ge[Ie].source},${we.source})`).join(",")})`) : ue(`${he}(${ge.map((we) => we.source).join(",")})`);
        }
        if (B === "hulls.hullChain") {
          const ge = ne(O);
          return ge.length < 2 ? f("hullChain needs two solids") : H("union", ge.slice(1).map((he, we) => H("hull", [ge[we], he])));
        }
      }
      if (B === "hulls.hull")
        return H("hull", ne(O));
      const xe = { "booleans.union": "union", "booleans.subtract": "subtract", "booleans.intersect": "intersect" };
      if (xe[B])
        return H(xe[B], ne(O));
      if (B === "colors.colorize") {
        i = !0;
        const F = q(O[0], Array.isArray(O[0]) ? O[0].length : 3);
        if (F.length < 3 || F.length > 4 || F.some((he) => he < 0 || he > 1) || F.length === 4 && F[3] !== 1)
          return f("colorize alpha/color");
        const ye = "#" + F.slice(0, 3).map((he) => Math.round(he * 255).toString(16).padStart(2, "0")).join(""), ge = ne(O.slice(1)).map((he) => j(he.source, ye));
        return ge.length === 1 ? ge[0] : ge;
      }
      if (B === "primitives.torus") {
        const F = O[0] === void 0 ? _() : O[0];
        if (!D(F) || O.length > 1 || Object.keys(F).some((he) => !["innerRadius", "outerRadius", "innerSegments", "outerSegments", "innerRotation", "outerRotation", "startAngle"].includes(he)))
          return f("torus options");
        const ye = N(F.outerRotation ?? 2 * Math.PI), ge = N(F.startAngle ?? 0);
        return ye <= 0 || ye > 2 * Math.PI || ge < 0 || ge >= 2 * Math.PI ? f("torus angle interval") : j(`torus(${N(F.outerRadius ?? 4)},${N(F.innerRadius ?? 1)},${N(F.innerSegments ?? 32)},${N(F.outerSegments ?? 32)},${N(F.innerRotation ?? 0) * 180 / Math.PI},${ye * 180 / Math.PI},${ge * 180 / Math.PI})`);
      }
      if (B === "primitives.ellipsoid" || B === "primitives.roundedCylinder") {
        const F = O[0] === void 0 ? _() : O[0], ye = B === "primitives.ellipsoid";
        if (!D(F) || O.length > 1 || Object.keys(F).some((he) => !(ye ? ["radius", "center", "segments"] : ["radius", "height", "roundRadius", "center", "segments"]).includes(he)))
          return f(B + " options");
        let ge = ye ? `ellipsoid(${q(F.radius ?? [1, 1, 1]).join(",")},${N(F.segments ?? 32)})` : `roundedCylinder(${N(F.radius ?? 1)},${N(F.height ?? 2)},${N(F.roundRadius ?? 0.2)},${N(F.segments ?? 32)})`;
        return !ye && F.roundRadius === 0 && (ge = `cylinder(${N(F.radius ?? 1)},${N(F.height ?? 2)},32)`), F.center !== void 0 && (ge = `move([${q(F.center).join(",")}],${ge})`), j(ge);
      }
      if (B.startsWith("primitives.")) {
        const F = O[0] === void 0 ? _() : O[0];
        if (!D(F) || O.length > 1)
          return f(`${B} arguments`);
        const ye = B.slice(11), ge = ye === "cuboid" ? ["size", "center"] : ye === "cube" ? ["size", "center"] : ye === "cylinder" ? ["radius", "height", "segments", "center"] : ye === "sphere" ? ["radius", "segments", "center"] : ye === "cylinderElliptic" ? ["startRadius", "endRadius", "height", "segments", "center", "startAngle", "endAngle"] : [];
        if (!ge.length)
          return f(B);
        for (const Ie of Object.keys(F))
          if (!ge.includes(Ie))
            return f(`${B}.${Ie}`);
        const he = N(F.segments ?? 32);
        let we;
        if (ye === "cube") {
          const Ie = N(F.size ?? 2);
          we = `box(${Ie}, ${Ie}, ${Ie})`;
        } else if (ye === "cuboid")
          we = `box(${q(F.size ?? [2, 2, 2]).join(", ")})`;
        else if (ye === "cylinderElliptic") {
          const Ie = q(F.startRadius ?? [1, 1], 2), Se = q(F.endRadius ?? [1, 1], 2), De = F.startAngle !== void 0 || F.endAngle !== void 0;
          if ([Ie, Se].some((_e) => _e.some((ze) => ze === 0) && _e.some((ze) => ze > 0)))
            return f("cylinderElliptic line end");
          if (De || Ie[0] !== Ie[1] || Se[0] !== Se[1]) {
            if (!Number.isInteger(he))
              return f("fractional elliptic tessellation");
            const _e = N(F.startAngle ?? 0), ze = N(F.endAngle ?? 2 * Math.PI);
            if (_e < 0 || ze < 0)
              return f(h("Negative elliptical angles are not supported"));
            const Ze = 2 * Math.PI;
            let At = ze % Ze - _e % Ze;
            At <= 0 && (At += Ze);
            const ft = Math.floor(he * At / Ze);
            if (ft < 1)
              return f(h("Elliptical sector needs at least one angular segment"));
            we = `ellipticFrustum(${Ie.join(",")},${Se.join(",")},${N(F.height ?? 2)},${he}${De ? `,${_e * 180 / Math.PI},${(At === Ze ? _e : ze) * 180 / Math.PI},${ft}` : ""})`;
          } else
            we = `frustum(${Ie[0]},${Se[0]},${N(F.height ?? 2)},${he})`;
        } else ye === "cylinder" ? we = `cylinder(${N(F.radius ?? 1)}, ${N(F.height ?? 2)}, ${he})` : we = `sphere(${N(F.radius ?? 1)}, ${he})`;
        return F.center !== void 0 && (we = `move([${q(F.center).join(", ")}], ${we})`), j(we);
      }
      if (B === "transforms.transform") {
        const F = K(O[0]).map(N);
        if (F.length !== 16 || F[3] !== 0 || F[7] !== 0 || F[11] !== 0 || F[15] !== 1)
          return f("affine matrix");
        const ye = [F[0], F[4], F[8], F[12], F[1], F[5], F[9], F[13], F[2], F[6], F[10], F[14]], ge = ne(O.slice(1)).map((he) => j(`affine([${ye.join(",")}],${he.source})`, he.color));
        return ge.length === 1 ? ge[0] : ge;
      }
      if (B === "transforms.mirror") {
        const F = O[0];
        if (!D(F) || Object.keys(F).some((we) => !["normal", "origin"].includes(we)))
          return f(B + " options");
        const ye = q(F.normal ?? [0, 0, 1]), ge = q(F.origin ?? [0, 0, 0]), he = ne(O.slice(1)).map((we) => j(`move([${ge.join(",")}],mirror([${ye.join(",")}],move([${ge.map((Ie) => -Ie).join(",")}],${we.source})))`, we.color));
        return he.length === 1 ? he[0] : he;
      }
      if (B.startsWith("transforms.")) {
        const F = B.slice(11), ye = F.startsWith("translate") ? "move" : F.startsWith("rotate") ? "rotate" : F === "scale" ? "scale" : void 0;
        if (!ye)
          return f(B);
        let ge;
        if (F === "scale") {
          const we = K(O[0]);
          if (we.length > 3)
            return f("scale factor vector");
          ge = q([...we, ...Array(3 - we.length).fill(1)]);
        } else if (["translate", "rotate"].includes(F))
          ge = q(O[0]);
        else if (/^(translate|rotate)[XYZ]$/.test(F))
          ge = [0, 0, 0], ge["XYZ".indexOf(F.at(-1))] = N(O[0]);
        else
          return f(B);
        ye === "rotate" && (ge = ge.map((we) => we * 180 / Math.PI));
        const he = ne(O.slice(1)).map((we) => j(`${ye}([${ge.join(", ")}], ${we.source})`, we.color));
        return he.length === 1 ? he[0] : he;
      }
      return f(B);
    } finally {
      r--;
    }
  }
  $(g.body, U);
  const Q = w(n.entryPoint ?? "main"), Y = J.exports, fe = Y instanceof $n && Q === "main" ? Y : D(Y) ? Y[Q] : void 0;
  fe instanceof $n || c(h`JSCAD file must export the function “${Q}”`);
  const W = _(), ae = {}, re = /* @__PURE__ */ new Map();
  if (D(Y) && Y.getParameterDefinitions) {
    const R = K(z(Y.getParameterDefinitions, []));
    for (const O of R)
      (!D(O) || typeof O.name != "string") && c(h("Invalid JSCAD parameter definition")), O.type !== "group" && (w(O.name), ["number", "boolean", "string"].includes(typeof O.initial) || c(h("JSCAD parameter needs a scalar initial value")), Object.hasOwn(W, O.name) && c(h("Duplicate JSCAD parameter definition")), re.set(O.name, O), W[O.name] = O.initial, ae[O.name] = O.initial);
  }
  for (const [R, O] of Object.entries(t)) {
    Object.hasOwn(W, R) || c(h`Unknown JSCAD parameter “${R}”`);
    let B = O;
    typeof W[R] == "number" && typeof O == "string" && /^[+-]?(?:\d+(?:\.\d*)?|\.\d+)(?:e[+-]?\d+)?$/i.test(O.trim()) && (B = Number(O)), typeof W[R] == "boolean" && typeof O == "string" && ["true", "false"].includes(O.trim()) && (B = O.trim() === "true"), typeof B != typeof W[R] && c(h`Invalid JSCAD parameter “${R}”`), typeof B == "number" && N(B), W[R] = B, ae[R] = B;
  }
  for (const [R, O] of re) {
    const B = W[R];
    typeof B == "number" && (O.type === "int" && !Number.isInteger(B) || typeof O.min == "number" && B < O.min || typeof O.max == "number" && B > O.max) && c(h`JSCAD parameter “${R}” is outside its declared range`), Array.isArray(O.values) && !O.values.includes(B) && c(h`Invalid JSCAD parameter “${R}”`);
  }
  const te = n.arguments ? [...n.arguments] : [W];
  if (n.arguments) {
    te.length > 64 && c(h("JSCAD argument limit exceeded"));
    for (const R of te)
      typeof R == "number" ? N(R) : (typeof R != "string" && typeof R != "boolean" || typeof R == "string" && R.length > 1024) && c(h("Invalid JSCAD entry argument"));
  }
  const ee = ne([z(fe, te)]);
  ee.length || c(h("JSCAD construction returned no solids"));
  const me = [h("JSCAD conversion is an evaluated snapshot; keep the original source for parametric edits.")];
  a && me.push(h("Curved and twisted extrusion meshes use native tessellation; coarse slice counts can differ from JSCAD.")), ee.length > 1 && me.push(h("Multiple JSCAD outputs are combined into one rigid body in the code editor.")), i && me.push(h("Only whole-output JSCAD colours are retained in conversion metadata; face colours are not converted."));
  const Pe = me.map((R, O) => ({ id: O === 0 ? "jscad.parameters.snapshot" : R === h("Curved and twisted extrusion meshes use native tessellation; coarse slice counts can differ from JSCAD.") ? "jscad.extrusion.tessellation" : R === h("Multiple JSCAD outputs are combined into one rigid body in the code editor.") ? "jscad.outputs.combined" : "jscad.appearance.face-colours", message: R })), Ye = (R) => {
    const O = { version: 1, language: "brickwright-cad-script", parameters: {}, source: `// Converted JSCAD snapshot. Units: millimetres; rotations converted to degrees.
${Pe.map((B) => "// Import notice: " + JSON.stringify(B)).join(`
`)}
return ${R.source.replace(/,\s*(?=(?:box|cylinder|sphere|move|rotate|scale|union|subtract|intersect)\()/g, `,
  `)};
` };
    try {
      Qt(O);
    } catch (B) {
      c(h`Converted JSCAD construction: ${B instanceof Wn ? B.detail : B instanceof Error ? B.message : String(B)}`, fe.node);
    }
    return O;
  };
  return { program: Ye(H("union", ee)), outputs: ee.map((R) => ({ program: Ye(R), ...R.color ? { color: R.color } : {} })), warnings: me, notices: Pe, parameters: ae, evaluatedSnapshot: !0 };
}
const yr = 60, Uu = /* @__PURE__ */ new Set([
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
function Vu(e) {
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
    return qn(i, a);
  }
  const s = o();
  if (typeof s == "string")
    throw new SyntaxError("Expected a CAD Script call");
  return s;
}
const qn = (e, t) => ({ name: e, args: t, text: `${e}(${t.map((n) => typeof n == "string" ? n : n.text).join(", ")})` });
function Xr(e) {
  const t = e.args.map((n) => typeof n == "string" ? n : Xr(n));
  if (e.name === "union" && t.length > yr)
    return Xr(qn("union", Ci(t).map((n) => n.length === 1 ? n[0] : qn("union", n))));
  if (e.name === "subtract" && t.length > yr) {
    const [n, ...o] = t;
    return qn("subtract", [n, ...Ci(o).map((r) => r.length === 1 ? r[0] : Xr(qn("union", r)))]);
  }
  return qn(e.name, t);
}
const Ci = (e) => Array.from({ length: Math.ceil(e.length / yr) }, (t, n) => e.slice(n * yr, (n + 1) * yr));
function Ju(e) {
  const t = Xr(Vu(e)), n = /* @__PURE__ */ new Map(), o = (f) => {
    const b = (n.get(f.text) ?? 0) + 1;
    if (n.set(f.text, b), b === 1)
      for (const g of f.args)
        typeof g != "string" && o(g);
  };
  o(t);
  const r = /* @__PURE__ */ new Map(), s = [], i = qr.statements - 1, a = (f) => {
    const b = r.get(f.text);
    if (b)
      return b;
    const g = `${f.name}(${f.args.map((S) => typeof S == "string" ? S : a(S)).join(", ")})`;
    if (f === t || n.get(f.text) < 2 || !Uu.has(f.name) || g.length < 24 || s.length >= i)
      return g;
    const k = `part${r.size + 1}`;
    return r.set(f.text, k), s.push(`let ${k} = ${g};`), k;
  }, c = a(t);
  return [...s, `return ${c};`].join(`
`);
}
const rs = 24, qu = 0.01, Yu = 64, Ot = (e, t) => [e[0] - t[0], e[1] - t[1]], Dn = (e) => Math.hypot(e[0], e[1]), hn = (e) => {
  const t = Dn(e);
  return [e[0] / t, e[1] / t];
};
function ws(e, t, n = rs, o = qu, r = Yu) {
  const s = Math.abs(t), i = Math.ceil(n * s / Math.PI), a = e > o && s > 1e-9 ? Math.ceil(s / (2 * Math.acos(Math.max(-1, 1 - o / e)))) : 2;
  return Math.max(2, Math.min(r, Math.max(i, a)));
}
function Xa(e, t, n, o) {
  const r = Dn(Ot(e, n)), s = Math.atan2(e[1] - n[1], e[0] - n[0]), i = ws(r, o), a = Ot(t, n), c = Math.sign(o);
  return { points: Array.from({ length: i }, (f, b) => b === i - 1 ? t : [n[0] + r * Math.cos(s + o * (b + 1) / i), n[1] + r * Math.sin(s + o * (b + 1) / i)]), tangent: hn([-a[1] * c, a[0] * c]) };
}
function xs(e, t, n) {
  const o = Ot(t, e), r = Dn(o), s = hn(o);
  if (Math.abs(n) < 1e-12)
    return { points: [t], tangent: s };
  const i = Math.abs(n), a = (r * r / 4 + i * i) / (2 * i), c = [-s[1], s[0]], f = Math.sign(n), b = [(e[0] + t[0]) / 2, (e[1] + t[1]) / 2], g = [b[0] + c[0] * f * (i - a), b[1] + c[1] * f * (i - a)];
  return Xa(e, t, g, -f * 4 * Math.atan(2 * i / r));
}
const Ku = (e, t, n) => xs(e, t, -n * Dn(Ot(t, e)) / 2);
function Wu(e, t, n) {
  const o = Dn(Ot(t, e)) / 2, r = Math.abs(n);
  if (!(o < 1e-9 || r < o - 1e-9))
    return xs(e, t, Math.sign(n) * (r - Math.sqrt(Math.max(0, r * r - o * o))));
}
function Xu(e, t, n) {
  const o = hn(n), r = Ot(t, e), s = [-o[1], o[0]], i = s[0] * r[0] + s[1] * r[1], a = o[0] * r[0] + o[1] * r[1];
  if (Math.abs(i) < 1e-9 * Math.max(1, Dn(r)) && a > 0)
    return { points: [t], tangent: o };
  const c = (r[0] * r[0] + r[1] * r[1]) / (2 * i), f = [e[0] + s[0] * c, e[1] + s[1] * c];
  return Xa(e, t, f, 2 * Math.atan2(i, a));
}
function Hu(e) {
  const n = Array.from({ length: 32 }, (r, s) => {
    let i = e;
    const a = (s + 1) / 32;
    for (; i.length > 1; )
      i = i.slice(1).map((c, f) => [i[f][0] + (c[0] - i[f][0]) * a, i[f][1] + (c[1] - i[f][1]) * a]);
    return i[0];
  });
  n[31] = e.at(-1);
  let o = e.length - 2;
  for (; o > 0 && Dn(Ot(e.at(-1), e[o])) < 1e-12; )
    o--;
  return { points: n, tangent: hn(Ot(e.at(-1), e[o])) };
}
function Gu(e, t, n, o, r, s) {
  const i = r * Math.PI / 180, a = Math.cos(i), c = Math.sin(i);
  return Array.from({ length: s }, (f, b) => {
    const g = 2 * Math.PI * b / s, k = n * Math.cos(g), S = o * Math.sin(g);
    return [e + k * a - S * c, t + k * c + S * a];
  });
}
function Zu(e, t, n, o, r, s, i) {
  const a = r * Math.PI / 180, c = Math.cos(a), f = Math.sin(a), b = (e[0] - t[0]) / 2, g = (e[1] - t[1]) / 2, k = c * b + f * g, S = -f * b + c * g, w = Math.max(1, Math.sqrt(k * k / (n * n) + S * S / (o * o)));
  n *= w, o *= w;
  const _ = Math.sqrt(Math.max(0, (n * n * o * o - n * n * S * S - o * o * k * k) / (n * n * S * S + o * o * k * k))) * (s === !i ? -1 : 1), D = _ * n * S / o, N = -_ * o * k / n, K = [c * D - f * N + (e[0] + t[0]) / 2, f * D + c * N + (e[1] + t[1]) / 2], q = Math.atan2((S - N) / o, (k - D) / n), I = Math.atan2((-S - N) / o, (-k - D) / n);
  let j = I - q;
  i && j > 0 && (j -= 2 * Math.PI), !i && j < 0 && (j += 2 * Math.PI);
  const ne = (oe) => [K[0] + n * Math.cos(oe) * c - o * Math.sin(oe) * f, K[1] + n * Math.cos(oe) * f + o * Math.sin(oe) * c], ue = ws(Math.max(n, o), j), H = Math.sign(j), U = -n * Math.sin(I) * H, J = o * Math.cos(I) * H;
  return { points: Array.from({ length: ue }, (oe, se) => se === ue - 1 ? t : ne(q + j * (se + 1) / ue)), tangent: hn([U * c - J * f, U * f + J * c]) };
}
function Qu(e, t, n, o, r) {
  const s = r * Math.PI / 180, i = Math.cos(s), a = Math.sin(s), c = n / 2, f = [];
  for (const [b, g] of [[o / 2, -Math.PI / 2], [-o / 2, Math.PI / 2]])
    for (let k = 0; k <= rs; k++) {
      const S = g + Math.PI * k / rs, w = b + c * Math.cos(S), _ = c * Math.sin(S);
      f.push([e + w * i - _ * a, t + w * a + _ * i]);
    }
  return f;
}
const ef = (e) => e.reduce((t, n, o) => {
  const r = e[(o + 1) % e.length];
  return t + n[0] * r[1] - r[0] * n[1];
}, 0) / 2;
function tf(e, t) {
  const n = Math.sign(ef(e)), o = e.length, r = e.map((s, i) => {
    const a = hn(Ot(s, e[(i + o - 1) % o])), c = hn(Ot(e[(i + 1) % o], s)), f = [-a[1] * n, a[0] * n], b = [-c[1] * n, c[0] * n], g = 1 + f[0] * b[0] + f[1] * b[1];
    return g < 1e-6 ? [NaN, NaN] : [s[0] + t * (f[0] + b[0]) / g, s[1] + t * (f[1] + b[1]) / g];
  });
  for (let s = 0; s < o; s++) {
    const i = Ot(e[(s + 1) % o], e[s]), a = Ot(r[(s + 1) % o], r[s]);
    if (!(i[0] * a[0] + i[1] * a[1] > 1e-9))
      return;
  }
  return r;
}
function nf(e, t) {
  const n = t / 2, o = [], r = [];
  for (let s = 0; s < e.length; s++) {
    const i = s ? hn(Ot(e[s], e[s - 1])) : void 0, a = s + 1 < e.length ? hn(Ot(e[s + 1], e[s])) : void 0, c = i ?? a, f = a ?? i, b = 1 + c[0] * f[0] + c[1] * f[1];
    if (b < 2 / 64)
      return;
    const g = [-(c[1] + f[1]) * n / b, (c[0] + f[0]) * n / b];
    o.push([e[s][0] + g[0], e[s][1] + g[1]]), r.unshift([e[s][0] - g[0], e[s][1] - g[1]]);
  }
  return [...o, ...r];
}
const Ha = (e, t, n = 1) => [e[0] + n * t[0], e[1] + n * t[1], e[2] + n * t[2]], Ii = (e, t) => [e[1] * t[2] - e[2] * t[1], e[2] * t[0] - e[0] * t[2], e[0] * t[1] - e[1] * t[0]], rf = (e) => Math.hypot(e[0], e[1], e[2]), of = (e) => {
  const t = rf(e);
  return t > 1e-12 ? e.map((n) => n / t) : [0, 0, 0];
}, Wt = (e) => {
  const t = Math.abs(e) < 1e-12 ? 0 : Number(e.toFixed(6));
  return String(Object.is(t, -0) ? 0 : t);
};
function sf(e, t, n) {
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
function af({ diameter: e, counterbore: t, countersink: n, tip: o }, r, s, i) {
  const a = (f, b, g) => `move([0, 0, ${Wt((b + g) / 2)}], cylinder(${Wt(f)}, ${Wt(b - g)}))`, c = [a(e / 2, s, -r - i)];
  if (t && c.push(a(t.diameter / 2, s, -t.depth)), n) {
    const { diameter: b, slope: g } = n, k = (b - e) / 2 / g + 0.01;
    c.push(`move([0, 0, ${Wt(0.01 - k / 2)}], frustum(${Wt(e / 2)}, ${Wt(b / 2 + 0.01 * g)}, ${Wt(k)}))`);
  }
  return o !== void 0 && c.push(`move([0, 0, ${Wt(-r - o / 2)}], frustum(0, ${Wt(e / 2)}, ${Wt(o)}))`), c;
}
function cf(e, t, n, o, r, s) {
  const i = e.diameter / 2, a = (k) => Ha(n, o, k), c = (k, S) => ({ owners: t, slot: k, patch: S }), f = (k, S, w) => c(k, { kind: "circle", center: a(S), axis: o, radius: w }), b = e.countersink?.diameter ?? e.counterbore?.diameter ?? e.diameter, g = [
    // The far part of a through bore has another name in kernelCAD.
    c("wall", { kind: "cylinder", origin: n, axis: o, radius: i, from: 0, to: s ? 0.75 * r : r }),
    f("entry-rim", 0, b / 2)
  ];
  if (s ? g.push(f("exit-rim", r, i)) : e.tip !== void 0 ? g.push(c("floor", { kind: "cone", origin: n, axis: o, radius: i, from: r - 0.05, to: r + e.tip })) : g.push(c("floor", { kind: "disc", origin: a(r), normal: o, radius: i }), f("floor-rim", r, i)), e.counterbore) {
    const { diameter: k, depth: S } = e.counterbore;
    g.push(c("counterbore-wall", { kind: "cylinder", origin: n, axis: o, radius: k / 2, from: 0, to: S }), c("counterbore-floor", { kind: "disc", origin: a(S), normal: o, radius: k / 2 }));
  }
  return e.countersink && g.push(c("countersink-cone", { kind: "cone", origin: n, axis: o, radius: e.countersink.diameter / 2, from: 0, to: r })), g;
}
function lf(e, t, n, o, r, s, i, a) {
  const c = Math.max(0, ...t.flat().map((f) => Math.hypot(f[0], f[1])));
  return [{ owners: e, slot: "wall", patch: { kind: "prism", origin: n, x: o, y: r, axis: s, from: 1e-3, to: i - 1e-3, outlines: t } }, ...a ? [] : [{ owners: e, slot: "floor", patch: { kind: "disc", origin: Ha(n, s, i), normal: s, radius: c } }]];
}
function uf(e) {
  const t = [0, 1, 2].find((o) => Math.abs(e[o]) > 0.999);
  if (t !== void 0)
    return t === 2 ? { u: [1, 0, 0], v: [0, 1, 0] } : t === 0 ? { u: [0, 1, 0], v: [0, 0, 1] } : { u: [1, 0, 0], v: [0, 0, 1] };
  const n = of(Ii(Math.abs(e[2]) < 0.9 ? [0, 0, 1] : [1, 0, 0], e));
  return { u: n, v: Ii(e, n) };
}
class xt {
  constructor(t, n, o = !1) {
    Ne(this, "target");
    Ne(this, "ast");
    Ne(this, "lenient");
    this.target = t, this.ast = n, this.lenient = o;
  }
}
const ji = ["face", "edge", "vertex", "connector", "part", "solid"];
function ff(e, t) {
  return t.length ? new xt(e, { op: "entityFilter", query: t.length === 1 ? t[0].ast : { op: "intersection", queries: t.map((n) => n.ast) }, kind: e }) : new xt(e, { op: "everything", kind: e });
}
function df(e) {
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
const vn = /\bkcadFeature_(\d+)\b/, Co = (e) => `kcadFeature_${e}`;
function Ga(e, t, n, o = /* @__PURE__ */ new Set()) {
  if (e.includes(t))
    return !0;
  for (const r of e.matchAll(/\bkcadFeature_(\d+)\b/g)) {
    const s = Number(r[1]);
    if (!o.has(s) && (o.add(s), n[s] && Ga(n[s].source, t, n, o)))
      return !0;
  }
  return !1;
}
const wn = (e, t) => Math.hypot(e[0] - t[0], e[1] - t[1]);
function Za(e, t, n, o) {
  let r = t;
  for (; r < n - 1 && e[r + 1] <= o; )
    r++;
  const s = [1], i = [], a = [];
  for (let c = 1; c <= t; c++) {
    i[c] = o - e[r + 1 - c], a[c] = e[r + c] - o;
    let f = 0;
    for (let b = 0; b < c; b++) {
      const g = a[b + 1] + i[c - b], k = g ? s[b] / g : 0;
      s[b] = f + a[b + 1] * k, f = i[c - b] * k;
    }
    s[c] = f;
  }
  return { first: r - t, values: s };
}
function hf(e, t) {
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
function Io(e, t, n, o, r) {
  const s = e.length + (r ? 2 : 0), i = (b) => {
    const { first: g, values: k } = Za(n, o, s, b), S = Array(s).fill(0);
    return k.forEach((w, _) => {
      S[g + _] = w;
    }), S;
  }, a = t.map(i), c = e.map((b) => [...b]);
  if (r) {
    const b = (S, w) => {
      const _ = Array(s).fill(0);
      return _[S] = -1, _[w] = 1, _;
    }, g = n[o + 1] / o, k = (1 - n[n.length - o - 2]) / o;
    a.splice(1, 0, b(0, 1)), c.splice(1, 0, r[0].map((S) => S * g)), a.splice(a.length - 1, 0, b(s - 2, s - 1)), c.splice(c.length - 1, 0, r[1].map((S) => S * k));
  }
  const f = hf(a, c);
  return f && { degree: o, knots: n, points: f };
}
function pf(e, t, n) {
  const o = e.length, r = e.slice(1).map((f, b) => wn(f, e[b])), s = r.reduce((f, b) => f + b, 0);
  if (o < 2 || r.some((f) => !(f > 1e-9)))
    return;
  const i = [0];
  for (const f of r)
    i.push(i[i.length - 1] + f / s);
  i[o - 1] = 1;
  const a = (f, b) => [...Array(f + 1).fill(0), ...b, ...Array(f + 1).fill(1)];
  if (t || n) {
    const f = Math.min(3, Math.max(1, o - 1)), b = (w, _, D) => {
      const N = w ?? [D[0] - _[0], D[1] - _[1]], K = Math.hypot(N[0], N[1]);
      return K > 1e-12 ? N.map((q) => q / K * wn(_, D)) : void 0;
    }, g = b(t, e[0], e[1]), k = b(n, e[o - 2], e[o - 1]);
    if (!g || !k)
      return;
    const S = Array.from({ length: o - f + 1 }, (w, _) => i.slice(_, _ + f).reduce((D, N) => D + N, 0) / f);
    return Io(e, i, a(f, S), f, [g, k]);
  }
  if (o === 2)
    return { degree: 1, knots: [0, 0, 1, 1], points: e };
  if (o === 3) {
    const f = i[1], b = (S) => {
      const w = [0, 1].map((D) => e[0][D] * (2 * S - f - 1) / f + e[1][D] * (2 * S - 1) / (f * (f - 1)) + e[2][D] * (2 * S - f) / (1 - f)), _ = Math.hypot(w[0], w[1]);
      return _ > 1e-12 ? w.map((D) => D / _ * s) : void 0;
    }, g = b(0), k = b(1);
    return g && k && Io(e, i, a(3, [f]), 3, [g, k]);
  }
  const c = Array.from({ length: o - 4 }, (f, b) => {
    const g = (o - 1) * (b + 1) / (o - 3), k = Math.floor(g);
    return i[k] + (g - k) * ((i[k + 1] ?? 1) - i[k]);
  });
  return Io(e, i, a(3, c), 3);
}
function mf(e, t = 3, n, o) {
  const r = e.length;
  if (!Number.isInteger(t) || t < 1 || t > 25 || r < t + 1 || n && (n.length !== r || n.some((i) => !(i > 0))))
    return;
  const s = o ?? [...Array(t + 1).fill(0), ...Array.from({ length: r - t - 1 }, (i, a) => (a + 1) / (r - t)), ...Array(t + 1).fill(1)];
  if (!(s.length !== r + t + 1 || s.some((i, a) => !Number.isFinite(i) || a > 0 && i < s[a - 1]) || !(s[r] > s[t])))
    return { degree: t, knots: s, points: e, ...n ? { weights: n } : {} };
}
const gf = (e, t, n, o) => ({ degree: 3, knots: [0, 0, 0, 0, 1, 1, 1, 1], points: [e, t, n, o] });
function Lr({ degree: e, knots: t, points: n, weights: o }, r) {
  const { first: s, values: i } = Za(t, e, n.length, r), a = n[0].map(() => 0);
  let c = 0;
  return i.forEach((f, b) => {
    const g = f * (o?.[s + b] ?? 1);
    c += g, n[s + b].forEach((k, S) => {
      a[S] += g * k;
    });
  }), a.map((f) => f / c);
}
function yf(e, t = 64) {
  const { degree: n, knots: o, points: r } = e, s = o[n], i = o[r.length], a = Lr(e, i), c = Lr(e, s), f = r.reduce((_, D) => Math.max(_, Math.abs((D[0] - c[0]) * (a[1] - c[1]) - (D[1] - c[1]) * (a[0] - c[0])) / (wn(c, a) || 1)), 0), b = r.reduce((_, D) => Math.max(_, wn(D, c)), 0);
  if (n === 1 && r.length === 2 || wn(c, a) > 1e-9 * b && f < 1e-9 * b)
    return [a];
  const g = [...new Set(o.slice(n, r.length + 1))], k = Math.max(3, Math.ceil(t / (g.length - 1))), S = [];
  for (let _ = 1; _ < g.length; _++)
    for (let D = 1; D <= k; D++)
      S.push(D === k ? Lr(e, g[_]) : Lr(e, g[_ - 1] + (g[_] - g[_ - 1]) * D / k));
  const w = [c, ...S];
  return S.map((_, D) => {
    if (D === S.length - 1)
      return _;
    const N = w[D], K = S[D + 1], q = wn(N, _), I = wn(_, K), j = wn(N, K);
    if (!(q > 0 && I > 0 && j > 0))
      return _;
    const ne = -(K[1] - N[1]) / j, ue = (K[0] - N[0]) / j, H = (_[0] - N[0]) * ne + (_[1] - N[1]) * ue, U = H * (q * q - q * I + I * I) / (6 * q * I);
    return [_[0] + U * ne, _[1] + U * ue];
  });
}
const br = 1e-7, Oi = 0.1, wt = (e, t) => [e[0] - t[0], e[1] - t[1], e[2] - t[2]], jt = (e, t) => [e[0] + t[0], e[1] + t[1], e[2] + t[2]], Mt = (e, t) => [e[0] * t, e[1] * t, e[2] * t], mt = (e, t) => e[0] * t[0] + e[1] * t[1] + e[2] * t[2], Qa = (e, t) => [e[1] * t[2] - e[2] * t[1], e[2] * t[0] - e[0] * t[2], e[0] * t[1] - e[1] * t[0]], no = (e) => Math.sqrt(mt(e, e)), Jt = (e, t) => no(wt(e, t)), Ms = (e) => Mt(e, 1 / no(e));
function bf(e, t, n, o) {
  const r = wt(e, t), s = Math.cos(o), i = Math.sin(o);
  return jt(t, jt(jt(Mt(r, s), Mt(Qa(n, r), i)), Mt(n, mt(n, r) * (1 - s))));
}
function ro(e) {
  let t = 0, n = [0, 0, 0], o = [0, 0, 0];
  for (let r = 0; r < e.length; r++) {
    const s = e[r], i = e[(r + 1) % e.length], a = Jt(s, i);
    t += a, n = jt(n, Mt(jt(s, i), a / 2)), o = jt(o, [(s[1] - i[1]) * (s[2] + i[2]), (s[2] - i[2]) * (s[0] + i[0]), (s[0] - i[0]) * (s[1] + i[1])]);
  }
  return { pos: Mt(n, 1 / t), axis: Ms(o) };
}
function Di(e, t, n) {
  let o = jt(e, wt(n.pos, t.pos)), r = t.axis, s = n.axis;
  const i = Math.acos(Math.max(-1, Math.min(1, mt(r, s))));
  if (i <= 1e-4 || i >= Math.PI - 1e-4)
    return o;
  const a = wt(n.pos, t.pos);
  mt(a, r) < -1e-7 && (r = Mt(r, -1)), mt(a, s) < 1e-7 && (s = Mt(s, -1));
  const c = Qa(r, s), f = jt(Mt(s, mt(a, r)), Mt(r, -mt(a, s))), b = mt(f, r), g = mt(f, s), k = b * g > 0 && Math.abs(b) > 1e-4 && Math.abs(g) > 1e-4 ? -1 : 1, S = Math.acos(Math.max(-1, Math.min(1, mt(r, s) / (no(r) * no(s)))));
  return o = bf(o, n.pos, Ms(c), S * k), o;
}
function wf(e, t, n, o) {
  const r = wt(t, e), s = wt(o, n), i = wt(e, n), a = mt(r, r), c = mt(r, s), f = mt(s, s), b = mt(r, i), g = mt(s, i), k = a * f - c * c;
  if (!(k <= 1e-24 * a * f))
    return { s: (c * g - f * b) / k, t: (a * g - c * b) / k };
}
function Ti(e, t, n) {
  const o = wt(n, t);
  return mt(wt(e, t), o) / mt(o, o);
}
function xf(e, t, n) {
  const o = [1 / 0, 1 / 0, 1 / 0], r = [-1 / 0, -1 / 0, -1 / 0];
  for (const { p: g } of e)
    for (let k = 0; k < 3; k++)
      o[k] = Math.min(o[k], g[k]), r[k] = Math.max(r[k], g[k]);
  const s = Math.hypot(r[0] - o[0], r[1] - o[1], r[2] - o[2]), i = jt(t, Mt(Ms(wt(n, t)), s)), a = [], c = (g) => g > 0 && g < 1;
  for (const g of e)
    for (const k of [t, i])
      a.push({ vertex: g, p: g.p, d: Jt(k, g.p) });
  for (let g = 0; g < e.length; g++) {
    const k = e[g].p, S = e[(g + 1) % e.length].p;
    for (const w of [t, i]) {
      const _ = Ti(w, k, S);
      if (c(_)) {
        const D = jt(k, Mt(wt(S, k), _));
        a.push({ edge: g, t: _, p: D, d: Jt(w, D) });
      }
    }
  }
  for (const g of e) {
    const k = Ti(g.p, t, i);
    c(k) && a.push({ vertex: g, p: g.p, d: Jt(g.p, jt(t, Mt(wt(i, t), k))) });
  }
  for (let g = 0; g < e.length; g++) {
    const k = e[g].p, S = e[(g + 1) % e.length].p, w = wf(t, i, k, S);
    if (!w || !c(w.s) || !c(w.t))
      continue;
    const _ = jt(k, Mt(wt(S, k), w.t));
    a.push({ edge: g, t: w.t, p: _, d: Jt(_, jt(t, Mt(wt(i, t), w.s))) });
  }
  if (!a.length)
    return;
  const f = Math.min(...a.map((g) => g.d));
  let b;
  for (const g of a)
    g.d <= f + br && (!b || Jt(n, g.p) < Jt(n, b.p)) && (b = g);
  return b;
}
function Ni(e, t, n, o, r) {
  const s = xf(e, t, n);
  if (!s)
    return;
  if (s.vertex)
    return s.vertex;
  const i = s.edge, a = e[i], c = e[(i + 1) % e.length], f = s.t;
  let b;
  if (f < Oi ? b = a : 1 - f < Oi && (b = c), b && !o(b))
    return b;
  const g = Jt(a.p, c.p);
  if (f * g < br || (1 - f) * g < br)
    return b;
  const k = { id: r(), p: s.p };
  return e.splice(i + 1, 0, k), k;
}
function Pi(e, t = "authored") {
  const n = e.length;
  if (n < 2)
    return e.map((D) => [...D]);
  if (e.every((D) => D.length === e[0].length))
    return t === "closest" ? ec(e) : e.map((D) => [...D]);
  let o = 0;
  const r = () => o++, s = e.map((D) => D.map((N) => ({ id: r(), p: N }))), i = e.map(ro), a = e.reduce((D, N) => D + N.length, 0), c = /* @__PURE__ */ new Map(), f = /* @__PURE__ */ new Set();
  for (let D = n - 1; D > 0; D--) {
    const N = [...s[D]];
    if (N.length > a)
      return;
    for (const K of N) {
      const q = Di(K.p, i[D], i[D - 1]);
      if (Jt(q, i[D - 1].pos) <= br)
        continue;
      const I = Ni(s[D - 1], i[D - 1].pos, q, (j) => f.has(j.id), r);
      if (!I)
        return;
      c.set(K.id, I.id), f.add(I.id);
    }
  }
  const b = /* @__PURE__ */ new Map();
  for (const [D, N] of c)
    b.has(N) || b.set(N, D);
  const g = /* @__PURE__ */ new Map(), k = /* @__PURE__ */ new Map();
  for (const D of s[0]) {
    const N = [D.id];
    k.set(D.id, D.id);
    let K = D.id;
    for (; N.length < n && b.has(K) && (K = b.get(K), K !== D.id); )
      N.push(K), k.set(K, D.id);
    g.set(D.id, N);
  }
  const S = s[0].length;
  for (let D = 0; D < n - 1; D++) {
    const N = [...s[D]];
    if (N.length > a || N.length > S)
      return;
    for (const K of N) {
      const q = k.get(K.id);
      if (q === void 0)
        return;
      const I = g.get(q), j = new Set(s[D + 1].map((H) => H.id));
      if (I.some((H) => j.has(H)))
        continue;
      const ne = Di(K.p, i[D], i[D + 1]);
      if (Jt(ne, i[D + 1].pos) <= br)
        continue;
      const ue = Ni(s[D + 1], i[D + 1].pos, ne, (H) => k.has(H.id), r);
      if (!ue)
        return;
      I.push(ue.id), k.set(ue.id, q);
    }
  }
  const w = s[0], _ = [w.map((D) => D.p)];
  for (let D = 1; D < n; D++) {
    const N = s[D];
    if (N.length !== w.length)
      return;
    const K = g.get(w[0].id)?.[D], q = g.get(w[1].id)?.[D], I = N.findIndex((H) => H.id === K), j = N.findIndex((H) => H.id === q);
    if (I < 0 || j < 0)
      return;
    const ne = N.length, ue = (I + 1) % ne === j ? 1 : (j + 1) % ne === I ? -1 : 0;
    if (!ue)
      return;
    _.push(Array.from({ length: ne }, (H, U) => N[((I + ue * U) % ne + ne) % ne].p));
  }
  return _;
}
function ec(e) {
  const t = ro(e[0]), n = [[...e[0]]];
  let o = t.pos;
  for (let r = 1; r < e.length; r++) {
    const s = e[r], i = s.length, a = n[r - 1];
    let c = ro(s).pos;
    const f = wt(c, o);
    c = wt(c, Mt(t.axis, mt(f, t.axis)));
    const b = wt(o, c);
    let g = 1 / 0, k = 0, S = !0;
    const w = (_) => {
      let D = 0;
      for (let N = 0; N < i; N++)
        D += Jt(a[N], jt(s[_(N)], b));
      return D;
    };
    for (let _ = 0; _ < i; _++) {
      const D = w((K) => (_ + K) % i);
      D < g && (g = D, k = _, S = !0);
      const N = w((K) => ((_ - K) % i + i) % i);
      N < g && (g = N, k = _, S = !1);
    }
    n.push(Array.from({ length: i }, (_, D) => s[S ? (k + D) % i : ((k - D) % i + i) % i])), o = c;
  }
  return n;
}
const Ri = (e) => ro(e).pos, ks = [1, 0, 0, 0, 1, 0, 0, 0, 1], tc = () => ({ R: ks, t: [0, 0, 0] }), mr = (e) => ({ R: ks, t: [e[0], e[1], e[2]] }), Mn = (e) => {
  const t = Math.hypot(e[0], e[1], e[2]);
  return t > 1e-12 ? [e[0] / t, e[1] / t, e[2] / t] : [0, 0, 1];
}, Mf = (e, t) => [
  e[0] * t[0] + e[1] * t[3] + e[2] * t[6],
  e[0] * t[1] + e[1] * t[4] + e[2] * t[7],
  e[0] * t[2] + e[1] * t[5] + e[2] * t[8],
  e[3] * t[0] + e[4] * t[3] + e[5] * t[6],
  e[3] * t[1] + e[4] * t[4] + e[5] * t[7],
  e[3] * t[2] + e[4] * t[5] + e[5] * t[8],
  e[6] * t[0] + e[7] * t[3] + e[8] * t[6],
  e[6] * t[1] + e[7] * t[4] + e[8] * t[7],
  e[6] * t[2] + e[7] * t[5] + e[8] * t[8]
], $s = (e, t) => [
  e[0] * t[0] + e[1] * t[1] + e[2] * t[2],
  e[3] * t[0] + e[4] * t[1] + e[5] * t[2],
  e[6] * t[0] + e[7] * t[1] + e[8] * t[2]
], Kn = (e, t) => {
  const n = $s(e.R, t.t);
  return { R: Mf(e.R, t.R), t: [e.t[0] + n[0], e.t[1] + n[1], e.t[2] + n[2]] };
}, _r = (e, t) => {
  const n = $s(e.R, t);
  return [e.t[0] + n[0], e.t[1] + n[1], e.t[2] + n[2]];
}, Li = (e, t) => Mn($s(e.R, t));
function Hr(e, t) {
  if (Math.abs(t) < 1e-12)
    return tc();
  const [n, o, r] = Mn(e), s = t * Math.PI / 180, i = Math.cos(s), a = Math.sin(s), c = 1 - i;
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
function _i(e, t, n) {
  return Kn(Kn(Hr([1, 0, 0], e), Hr([0, 1, 0], t)), Hr([0, 0, 1], n));
}
function kf(e) {
  let t = 0;
  for (let b = 0; b < 9; b++)
    t = Math.max(t, Math.abs(e[b] - ks[b]));
  if (t < 1e-11)
    return;
  const n = Math.max(-1, Math.min(1, (e[0] + e[4] + e[8] - 1) / 2)), o = Math.acos(n), r = o * 180 / Math.PI, s = Math.sin(o);
  if (Math.abs(s) > 1e-8)
    return { axis: Mn([(e[7] - e[5]) / (2 * s), (e[2] - e[6]) / (2 * s), (e[3] - e[1]) / (2 * s)]), deg: r };
  const i = Math.max(0, (e[0] + 1) / 2), a = Math.max(0, (e[4] + 1) / 2), c = Math.max(0, (e[8] + 1) / 2);
  if (i >= a && i >= c) {
    const b = Math.sqrt(i);
    return { axis: Mn([b, (e[1] + e[3]) / (4 * b), (e[2] + e[6]) / (4 * b)]), deg: 180 };
  }
  if (a >= c) {
    const b = Math.sqrt(a);
    return { axis: Mn([(e[1] + e[3]) / (4 * b), b, (e[5] + e[7]) / (4 * b)]), deg: 180 };
  }
  const f = Math.sqrt(c);
  return { axis: Mn([(e[2] + e[6]) / (4 * f), (e[5] + e[7]) / (4 * f), f]), deg: 180 };
}
function $f(e, t, n, o) {
  const r = o ? -1 : 1;
  switch (e) {
    case "fastened":
    case "planar":
      return tc();
    case "revolute":
    case "cylindrical":
    case "pin_slot":
      return Hr(n, r * (typeof t == "number" ? t : 0));
    case "prismatic": {
      const s = Mn(n), i = r * (typeof t == "number" ? t : 0);
      return mr([s[0] * i, s[1] * i, s[2] * i]);
    }
    case "ball": {
      const s = Array.isArray(t) ? t : [0, 0, 0];
      return o ? _i(-s[0], -s[1], -s[2]) : _i(s[0], s[1], s[2]);
    }
  }
}
function vf(e, t, n, o) {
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
    const k = [g.name];
    for (let S = 0; S < k.length; S++) {
      const w = k[S], _ = s.get(w), D = r.get(w);
      for (const N of i.get(w) ?? []) {
        if (a.has(N.mate))
          continue;
        a.add(N.mate);
        const K = N.partIsA ? N.mate.connA : N.mate.connB, q = N.partIsA ? N.mate.connB : N.mate.connA, I = r.get(N.neighbor), j = D.connectors.get(K), ne = I.connectors.get(q);
        if (s.has(N.neighbor)) {
          const U = _r(_, j.origin), J = _r(s.get(N.neighbor), ne.origin), oe = Math.hypot(U[0] - J[0], U[1] - J[1], U[2] - J[2]);
          (N.mate.kind !== "fastened" || oe > 1e-4) && o(N.mate.name);
          continue;
        }
        const ue = $f(N.mate.kind, N.mate.pose, j.axis, !N.partIsA), H = Kn(Kn(Kn(_, mr(j.origin)), ue), mr([-ne.origin[0], -ne.origin[1], -ne.origin[2]]));
        s.set(N.neighbor, H), k.push(N.neighbor);
      }
    }
  }
  for (const g of e) {
    if (!g.connectParent || i.get(g.name)?.length)
      continue;
    const k = r.get(g.connectParent), S = k ? s.get(k.name) : void 0;
    if (k && S) {
      const w = [g.at[0] - k.at[0], g.at[1] - k.at[1], g.at[2] - k.at[2]];
      s.set(g.name, Kn(S, mr(w)));
    }
  }
  const c = [], f = /* @__PURE__ */ new Set(), b = (g, k, S) => `${g < k ? `${g}|${k}` : `${k}|${g}`}|${S}`;
  for (const g of t) {
    const k = r.get(g.partA), S = k?.connectors.get(g.connA), w = s.get(g.partA);
    if (!k || !S || !w)
      continue;
    const _ = g.kind === "revolute" || g.kind === "cylindrical" || g.kind === "pin_slot" ? "hinge" : g.kind === "prismatic" ? "slider" : g.kind === "ball" ? "pivot" : "fixed", D = _ === "hinge" && g.limitsDeg ? [g.limitsDeg[0] * Math.PI / 180, g.limitsDeg[1] * Math.PI / 180] : _ === "slider" && g.limitsMm ? [g.limitsMm[0], g.limitsMm[1]] : void 0;
    c.push({ name: g.name, kind: _, partA: g.partA, partB: g.partB, anchor: _r(w, S.origin), axis: Li(w, S.axis), ...D ? { limits: D } : {} }), f.add(b(g.partA, g.partB, g.name));
  }
  for (const g of n) {
    const k = b(g.partA, g.partB, g.name);
    if (f.has(k))
      continue;
    const S = s.get(g.partA), w = r.get(g.partA), _ = S && w ? _r(S, [g.anchor[0] - w.at[0], g.anchor[1] - w.at[1], g.anchor[2] - w.at[2]]) : g.anchor, D = S ? Li(S, g.axis) : Mn(g.axis);
    c.push({ name: g.name, kind: "fixed", partA: g.partA, partB: g.partB, anchor: _, axis: D }), f.add(k);
  }
  return { transforms: s, joints: c };
}
class jo {
  constructor(t) {
    Ne(this, "regex");
    this.regex = t;
  }
}
class Oo {
  constructor() {
    Ne(this, "map", /* @__PURE__ */ new Map());
  }
}
class sn {
  constructor(t, n, o, r) {
    Ne(this, "source");
    Ne(this, "color");
    Ne(this, "op");
    Ne(this, "frame");
    this.source = t, this.color = n, this.op = o, this.frame = r;
  }
}
class ot {
  constructor(t, n, o, r = [], s) {
    Ne(this, "contours");
    Ne(this, "circle");
    Ne(this, "expression");
    Ne(this, "labels");
    Ne(this, "ring");
    this.contours = t, this.circle = n, this.expression = o, this.labels = r, this.ring = s;
  }
}
class Fi {
  constructor(t, n) {
    Ne(this, "shape");
    Ne(this, "edges");
    this.shape = t, this.edges = n;
  }
}
class Do {
  constructor() {
    Ne(this, "contours", []);
    /** Per contour, the points at which a drawn line or curve starts. */
    Ne(this, "starts", []);
    /** Direction at the pen, for tangentArc. */
    Ne(this, "tangent");
    /** Named segments. */
    Ne(this, "labels", []);
  }
}
class Bn {
  constructor(t, n, o, r, s) {
    Ne(this, "assembly");
    Ne(this, "partName");
    Ne(this, "connector");
    Ne(this, "worldOrigin");
    Ne(this, "axis");
    this.assembly = t, this.partName = n, this.connector = o, this.worldOrigin = r, this.axis = s;
  }
}
class Fr {
  constructor(t, n) {
    Ne(this, "assembly");
    Ne(this, "entry");
    this.assembly = t, this.entry = n;
  }
}
class cr {
  constructor(t) {
    Ne(this, "name");
    Ne(this, "parts", []);
    Ne(this, "mates", []);
    Ne(this, "connections", []);
    this.name = t;
  }
}
class lr {
  constructor(t, n) {
    Ne(this, "node");
    Ne(this, "scope");
    this.node = t, this.scope = n;
  }
}
class st {
  constructor(t, n) {
    Ne(this, "path");
    Ne(this, "receiver");
    this.path = t, this.receiver = n;
  }
}
class Sn {
  constructor(t, n) {
    Ne(this, "lower");
    Ne(this, "upper");
    this.lower = t, this.upper = n;
  }
}
class To {
  constructor(t) {
    Ne(this, "value");
    this.value = t;
  }
}
class yn {
  constructor(t) {
    Ne(this, "parent");
    Ne(this, "values", /* @__PURE__ */ new Map());
    Ne(this, "constants", /* @__PURE__ */ new Set());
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
function Br(e) {
  const t = `return ${e};`;
  try {
    return Qt({ version: pr, language: "brickwright-cad-script", parameters: {}, source: t }), t;
  } catch (n) {
    if (!(n instanceof Wn) || n.code !== "resource-limit")
      throw n;
    return Ju(e);
  }
}
function Sf(e, t = {}, n = {}) {
  if (typeof e != "string")
    throw new Wn(h("Expected source text"), 0, "");
  let o = 0, r = 0, s = 0, i;
  const a = /* @__PURE__ */ new Set(), c = [], f = [], b = [], g = [], k = { hole: 0, holes: 0, cutout: 0 }, S = (u, l, A = "invalid-source") => {
    throw new Wn(u, l?.start ?? s, e, A);
  }, w = (u, l) => S(h`Unsupported kernelCAD feature “${u}”`, l, "unsupported-feature"), _ = (u) => {
    s = u.start, ++o > et.steps && S(h("kernelCAD evaluation budget exceeded"), u, "resource-limit");
  };
  new TextEncoder().encode(e).length > et.sourceBytes && S(h("kernelCAD source exceeds 64 KiB"));
  const D = e.replace(/^export default /m, "return         ");
  let N;
  try {
    N = va(D, { ecmaVersion: 2022, sourceType: "script", allowReturnOutsideFunction: !0, allowAwaitOutsideFunction: !0 });
  } catch (u) {
    return u instanceof RangeError && S(h("kernelCAD syntax nesting limit exceeded"), void 0, "resource-limit"), S(h("Invalid JavaScript syntax; strip TypeScript annotations first"), { start: u.pos ?? 0 });
  }
  {
    const u = [N];
    let l = 0;
    for (; u.length; ) {
      const A = u.pop();
      ++l > et.astNodes && S(h("kernelCAD syntax tree limit exceeded"), A, "resource-limit");
      for (const M of Object.values(A))
        for (const X of Array.isArray(M) ? M : [M])
          X && typeof X == "object" && typeof X.type == "string" && u.push(X);
    }
  }
  const K = (u) => (["__proto__", "prototype", "constructor"].includes(u) && w(u), u), q = () => /* @__PURE__ */ Object.create(null), I = (u) => typeof u == "object" && u !== null && Object.getPrototypeOf(u) === null, j = (u) => (u instanceof Sn && w("shape.boundingBox side of a cut, intersected or partially revolved solid whose extreme is not certain"), typeof u == "string" && u.trim() !== "" && Number.isFinite(Number(u)) ? Number(u) : ((typeof u != "number" || !Number.isFinite(u) || Math.abs(u) > 1e9) && S(h("Expected a finite kernelCAD number")), u)), ne = (u) => typeof u == "number" && (u === 1 / 0 || u === -1 / 0) ? u : j(u), ue = (u) => typeof u == "number" && Number.isFinite(u) && Math.abs(u) <= Number.MAX_SAFE_INTEGER ? u : j(u), H = (u) => Array.isArray(u) ? u.map(H) : u !== null && typeof u == "object" ? Object.assign(q(), Object.fromEntries(Object.entries(u).filter(([l, A]) => K(l) && A !== void 0).map(([l, A]) => [l, H(A)]))) : u, U = (u) => ((!Array.isArray(u) || u.length > et.arrayItems) && S(h("Expected a bounded kernelCAD array")), u), J = (u, l = 3) => {
    const A = U(u);
    return A.length !== l && S(h`Expected a kernelCAD vector with ${l} components`), A.map(j);
  }, oe = (u) => (u.length > et.arrayItems && S(h("kernelCAD array limit exceeded"), void 0, "resource-limit"), u), se = (u, l, A, M) => (u.length > et.expandedBytes && S(h("kernelCAD expanded source limit exceeded"), void 0, "resource-limit"), new sn(u, l, A, M)), pe = (u) => (u instanceof sn || S(h("Expected kernelCAD solid geometry")), u), le = (u, l, A) => {
    if (u === void 0)
      return q();
    if (!I(u))
      return w(`${A} options`);
    for (const M of Object.keys(u))
      l.includes(M) || w(`${A} option ${M}`);
    return u;
  }, p = (u) => {
    if (u === void 0)
      return et.defaultSegments;
    const l = Math.round(j(u));
    return (l < 3 || l > 512) && S(h("kernelCAD segment count must be from 3 to 512")), l;
  };
  let m;
  const y = /* @__PURE__ */ Object.create(null), d = new yn();
  for (const u of ["Math", "Object", "Number", "String", "Array", "meta", "param", "params", "presets", "assembly", "sheetMetal", "box", "cylinder", "sphere", "torus", "path", "helix", "extrudePolygon", "extrudeRect", "extrudeCircle", "extrudeRoundedRect", "filletPolygon", "prismSide", "prismSideY", "prismFront", "prismPlan", "union", "rib", "sketch", "spurGear", "Promise", "dfmSpec", "setCameraTarget", "setCameraDistance", "setRenderEnvironment", "animationView", "selectEdges", "JSON", "spring"])
    d.values.set(u, new st(u));
  d.values.set("undefined", void 0), d.values.set("q", new st("q")), d.values.set("kc", new st("kc")), d.values.set("Infinity", 1 / 0);
  function $(u, l) {
    K(l);
    const A = u.find(l);
    return A || S(h`Unknown kernelCAD name “${l}”`), A.values.get(l);
  }
  function P(u, l, A) {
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
    if (u instanceof jo && l === "test")
      return new st("pattern.test", u);
    if (u instanceof Oo) {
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
    if (u instanceof xt)
      return l === "_kind" ? "kc.query" : l === "target" ? u.target : l === "lenient" ? u.lenient || void 0 : l === "ast" ? H(u.ast) : ["and", "or", "minus", "asLenient", "nth", "toString", "toJSON"].includes(l) ? new st(`Query.${l}`, u) : w(`query ${l}`, A);
    if (u instanceof sn && l === "id") {
      let X = g.indexOf(u.source);
      return X < 0 && (X = g.push(u.source) - 1), `shape-${X + 1}`;
    }
    if (u instanceof Fr)
      return l === "name" ? u.entry.name : new st(`PartRef.${l}`, u);
    if (u instanceof Bn)
      return l === "partName" ? u.partName : l === "connector" ? u.connector : l === "origin" ? [...u.worldOrigin] : l === "axis" ? [...u.axis] : w(`connector property ${l}`, A);
    const M = u instanceof sn ? "Shape" : u instanceof ot ? "Sketch" : u instanceof Do ? "PathBuilder" : u instanceof cr ? "Assembly" : void 0;
    return M ? new st(`${M}.${l}`, u) : I(u) ? u[l] : u == null ? S(h`Cannot read “${l}” of nothing`, A) : w(`property ${l}`, A);
  }
  function z(u, l) {
    const A = u.computed ? W(u.property, l) : u.property.name;
    return typeof A != "string" && typeof A != "number" && w("computed property", u), K(String(A));
  }
  function Q(u, l, A, M = !1) {
    if (u.type === "Identifier") {
      K(u.name), A.values.set(u.name, l), M && A.constants.add(u.name);
      return;
    }
    if (u.type === "AssignmentPattern") {
      Q(u.left, l === void 0 ? W(u.right, A) : l, A, M);
      return;
    }
    if (u.type === "ObjectPattern") {
      for (const X of u.properties)
        (X.type !== "Property" || X.computed) && w("destructuring", X), Q(X.value, P(l, String(X.key.name ?? X.key.value)), A, M);
      return;
    }
    if (u.type === "ArrayPattern") {
      const X = U(l);
      u.elements.forEach((ce, x) => {
        ce && (ce.type === "RestElement" ? Q(ce.argument, X.slice(x), A, M) : Q(ce, X[x], A, M));
      });
      return;
    }
    w(u.type, u);
  }
  function Y(u, l, A) {
    if (u.type === "Identifier") {
      const M = A.find(K(u.name));
      M || S(h`Unknown kernelCAD name “${u.name}”`, u), M.constants.has(u.name) && w("const reassignment", u), M.values.set(u.name, l);
      return;
    }
    if (u.type === "MemberExpression") {
      const M = W(u.object, A), X = z(u, A);
      if (I(M)) {
        M[X] = l;
        return;
      }
      if (Array.isArray(M) && /^\d+$/.test(X) && Number(X) < et.arrayItems) {
        M[Number(X)] = l;
        return;
      }
    }
    w("assignment target", u);
  }
  function fe(u, l, A) {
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
    const M = ["<", "<=", ">", ">="].includes(u), X = M ? ne(l) : ue(l), ce = M ? ne(A) : ue(A);
    switch (u) {
      case "+":
        return X + ce;
      case "-":
        return X - ce;
      case "*":
        return X * ce;
      case "/":
        return X / ce;
      case "%":
        return X % ce;
      case "**":
        return X ** ce;
      case "<":
        return X < ce;
      case "<=":
        return X <= ce;
      case ">":
        return X > ce;
      case ">=":
        return X >= ce;
    }
    return w(u);
  }
  function W(u, l) {
    switch (_(u), u.type) {
      case "Literal":
        if (u.value === null || ["boolean", "string", "number"].includes(typeof u.value))
          return u.value;
        if (u.regex) {
          const { pattern: A, flags: M } = u.regex;
          return (A.length > 1024 || !/^[gimsu]*$/.test(M)) && w("regular expression", u), new jo(new RegExp(A, M.replace("g", "")));
        }
        return w("literal", u);
      case "TemplateLiteral":
        return u.quasis.map((A, M) => A.value.cooked + (M < u.expressions.length ? String(W(u.expressions[M], l)) : "")).join("");
      case "Identifier":
        return $(l, u.name);
      case "ArrayExpression": {
        const A = [];
        for (const M of u.elements)
          M || w("array holes", u), M.type === "SpreadElement" ? A.push(...U(W(M.argument, l))) : A.push(W(M, l)), oe(A);
        return A;
      }
      case "ObjectExpression": {
        const A = q();
        for (const M of u.properties) {
          if (M.type === "SpreadElement") {
            const ce = W(M.argument, l);
            if (!I(ce))
              return w("object spread", M);
            for (const [x, C] of Object.entries(ce))
              A[K(x)] = C;
            continue;
          }
          (M.type !== "Property" || M.kind !== "init" || M.method) && w("object property", M);
          const X = M.computed ? String(W(M.key, l)) : String(M.key.name ?? M.key.value);
          A[K(X)] = W(M.value, l);
        }
        return A;
      }
      case "MemberExpression": {
        const A = W(u.object, l);
        return u.optional && A == null ? void 0 : P(A, z(u, l), u);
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
        const M = [];
        for (const X of u.arguments)
          X.type === "SpreadElement" ? M.push(...U(W(X.argument, l))) : M.push(W(X, l)), oe(M);
        return s = u.start, lt(A, M);
      }
      case "NewExpression": {
        if (u.callee.type === "Identifier" && u.callee.name === "Array") {
          const M = u.arguments.map((X) => W(X, l));
          return lt(new st("Array"), M);
        }
        if (u.callee.type !== "Identifier" || u.callee.name !== "Map")
          return w("new", u);
        const A = new Oo();
        if (u.arguments[0])
          for (const M of U(W(u.arguments[0], l))) {
            const [X, ce] = U(M);
            typeof X != "string" && typeof X != "number" && w("Map key", u), A.map.set(X, ce);
          }
        return A;
      }
      case "BinaryExpression":
        if (u.operator === "in") {
          const A = W(u.left, l), M = W(u.right, l);
          return (typeof A == "string" || typeof A == "number") && I(M) ? Object.hasOwn(M, K(String(A))) : typeof A == "number" && Array.isArray(M) ? Number.isInteger(A) && A >= 0 && A < M.length : w("in", u);
        }
        return u.operator === "instanceof" ? w(u.operator, u) : fe(u.operator, W(u.left, l), W(u.right, l));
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
        const A = u.operator === "=" ? W(u.right, l) : fe(u.operator.slice(0, -1), W(u.left, l), W(u.right, l));
        return Y(u.left, A, l), A;
      }
      case "UpdateExpression": {
        const A = j(W(u.argument, l)), M = A + (u.operator === "++" ? 1 : -1);
        return Y(u.argument, M, l), u.prefix ? M : A;
      }
      case "AwaitExpression":
        return W(u.argument, l);
      // every value is already evaluated; await is the identity
      case "SequenceExpression": {
        let A;
        for (const M of u.expressions)
          A = W(M, l);
        return A;
      }
      default:
        return w(u.type, u);
    }
  }
  function ae(u, l) {
    for (const A of u)
      A.type === "FunctionDeclaration" && (A.generator && w("generator", A), l.values.set(K(A.id.name), new lr(A, l)));
    for (const A of u) {
      const M = te(A, l);
      if (M)
        return M;
    }
  }
  function re(u, l) {
    const A = te(u, l);
    if (A !== "continue")
      return A;
  }
  function te(u, l) {
    switch (_(u), u.type) {
      case "VariableDeclaration":
        for (const A of u.declarations)
          Q(A.id, A.init ? W(A.init, l) : void 0, l, u.kind === "const");
        return;
      case "FunctionDeclaration":
        return;
      case "ExpressionStatement":
        i = W(u.expression, l);
        return;
      case "ReturnStatement":
        return new To(u.argument ? W(u.argument, l) : void 0);
      case "BlockStatement":
        return ae(u.body, new yn(l));
      case "EmptyStatement":
        return;
      case "BreakStatement":
        return u.label && w("labelled break", u), "break";
      case "ContinueStatement":
        return u.label && w("labelled continue", u), "continue";
      case "IfStatement":
        return W(u.test, l) ? te(u.consequent, l) : u.alternate ? te(u.alternate, l) : void 0;
      case "ForStatement": {
        const A = new yn(l);
        u.init && (u.init.type === "VariableDeclaration" ? te(u.init, A) : W(u.init, A));
        const M = u.init?.type === "VariableDeclaration" && u.init.kind === "let", X = (C) => {
          if (!M)
            return C;
          const E = new yn(l);
          for (const [v, L] of C.values)
            E.values.set(v, L);
          return E;
        };
        let ce = X(A), x = 0;
        for (; !u.test || W(u.test, ce); ) {
          ++x > et.loopIterations && S(h("kernelCAD loop limit exceeded"), u, "resource-limit");
          const C = re(u.body, ce);
          if (C === "break")
            break;
          if (C)
            return C;
          ce = X(ce), u.update && W(u.update, ce);
        }
        return;
      }
      case "ForOfStatement": {
        const A = W(u.right, l), M = typeof A == "string" ? [...A] : U(A);
        M.length > et.loopIterations && S(h("kernelCAD loop limit exceeded"), u, "resource-limit");
        for (const X of M) {
          const ce = new yn(l);
          u.left.type !== "VariableDeclaration" && w("for-of target", u), Q(u.left.declarations[0].id, X, ce, u.left.kind === "const");
          const x = re(u.body, ce);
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
          const M = re(u.body, new yn(l));
          if (M === "break")
            break;
          if (M)
            return M;
        }
        return;
      }
      case "ThrowStatement":
        return S(h("kernelCAD source threw an error"), u);
      case "SwitchStatement": {
        const A = W(u.discriminant, l), M = new yn(l);
        let X = !1;
        for (const ce of u.cases) {
          if (X || (X = ce.test === null ? !1 : W(ce.test, M) === A), !X)
            continue;
          const x = ae(ce.consequent, M);
          if (x === "break")
            return;
          if (x)
            return x;
        }
        if (!X) {
          const ce = u.cases.findIndex((x) => x.test === null);
          if (ce >= 0)
            for (const x of u.cases.slice(ce)) {
              const C = ae(x.consequent, M);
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
  const ee = (u) => j(u);
  function me(u, l, A, M) {
    Math.hypot(...l) < 1e-12 && S(h("Transform axis must be nonzero"));
    let X = `axisRotate(${tt(l)}, ${Me(A)}, ${u.source})`;
    if (M !== void 0) {
      const ce = J(M);
      X = `move(${tt(ce)}, axisRotate(${tt(l)}, ${Me(A)}, move(${tt(ce.map((x) => -x))}, ${u.source})))`;
    }
    return se(X, u.color);
  }
  function Pe(u, l, A) {
    const [M, X] = u, [ce, x] = A, [C, E] = l, v = 2 * (M * (x - E) + ce * (E - X) + C * (X - x));
    if (Math.abs(v) < 1e-12)
      return [l];
    const L = ((M * M + X * X) * (x - E) + (ce * ce + x * x) * (E - X) + (C * C + E * E) * (X - x)) / v, T = ((M * M + X * X) * (C - ce) + (ce * ce + x * x) * (M - C) + (C * C + E * E) * (ce - M)) / v, V = Math.hypot(M - L, X - T), G = (je, Oe) => Math.atan2(Oe - T, je - L), Z = G(M, X), ie = (je) => {
      for (; je < 0; )
        je += 2 * Math.PI;
      for (; je >= 2 * Math.PI; )
        je -= 2 * Math.PI;
      return je;
    }, be = ie(G(ce, x) - Z), de = ie(G(C, E) - Z), ke = be <= de ? de : de - 2 * Math.PI, Ce = ws(V, ke, et.arcSegments);
    return Array.from({ length: Ce }, (je, Oe) => Oe === Ce - 1 ? l : [L + V * Math.cos(Z + ke * (Oe + 1) / Ce), T + V * Math.sin(Z + ke * (Oe + 1) / Ce)]);
  }
  const Ye = (u) => `polygonGenerated2d(pointConcat(${Array.from({ length: Math.ceil(u.length / 256) }, (l, A) => `pointConcat(${u.slice(A * 256, A * 256 + 256).map((M) => `point(${Me(M[0])}, ${Me(M[1])})`).join(", ")})`).join(", ")}))`;
  function R(u) {
    if (u.length > 1024)
      return [u];
    let l = 0;
    for (const C of u)
      l = Math.max(l, Math.abs(C[0]), Math.abs(C[1]));
    const A = 1e-9 * Math.max(1, l), M = u.slice();
    for (let C = 0, E = !0; E && C < 64; C++) {
      E = !1;
      for (let v = 0; v < M.length && !E; v++)
        for (let L = 0; L < M.length && !E; L++) {
          const T = M[L], V = M[(L + 1) % M.length];
          if (v === L || v === (L + 1) % M.length)
            continue;
          const G = V[0] - T[0], Z = V[1] - T[1], ie = G * G + Z * Z;
          if (ie < A * A)
            continue;
          const be = ((M[v][0] - T[0]) * G + (M[v][1] - T[1]) * Z) / ie;
          be <= 1e-9 || be >= 1 - 1e-9 || Math.hypot(T[0] + be * G - M[v][0], T[1] + be * Z - M[v][1]) < A && (M.splice(L + 1, 0, [...M[v]]), E = !0);
        }
    }
    const X = (C) => C.reduce((E, v, L) => {
      const T = C[(L + 1) % C.length];
      return E + v[0] * T[1] - T[0] * v[1];
    }, 0) / 2, ce = (C, E) => {
      const v = C.filter((L, T) => Math.hypot(L[0] - C[(T + 1) % C.length][0], L[1] - C[(T + 1) % C.length][1]) >= A);
      if (v.length < 3 || Math.abs(X(v)) < A)
        return [];
      if (E < 64) {
        for (let L = 0; L < v.length; L++)
          for (let T = L + 2; T < v.length; T++)
            if (!(L === 0 && T === v.length - 1) && Math.hypot(v[L][0] - v[T][0], v[L][1] - v[T][1]) < A)
              return [...ce(v.slice(L, T), E + 1), ...ce([...v.slice(T), ...v.slice(0, L)], E + 1)];
      }
      return [v];
    }, x = ce(M, 0);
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
  }, B = (u) => u.circle ? `move2d(${Me(u.circle.cx)}, ${Me(u.circle.cy)}, circle2d(${Me(u.circle.r)}))` : u.contours.length === 1 && u.contours[0].length > 256 ? Ye(u.contours[0]) : u.contours.length === 1 ? `polygon2d(${JSON.stringify(u.contours[0].map((l) => l.map((A) => Number(Me(A)))))})` : `polygon2d(${JSON.stringify(u.contours.flat().map((l) => l.map((A) => Number(Me(A)))))}, ${JSON.stringify(u.contours.reduce((l, A) => {
    const M = l.flat().length;
    return l.push(A.map((X, ce) => M + ce)), l;
  }, []))})`;
  function xe(u, l, A) {
    if (u.length < 3 || l === 0)
      return u;
    const M = [];
    for (let X = 0; X < u.length; X++) {
      const ce = u[(X + u.length - 1) % u.length], x = u[X], C = u[(X + 1) % u.length], E = [ce[0] - x[0], ce[1] - x[1]], v = [C[0] - x[0], C[1] - x[1]], L = Math.hypot(...E), T = Math.hypot(...v);
      if (L < 1e-12 || T < 1e-12) {
        M.push(x);
        continue;
      }
      const V = [E[0] / L, E[1] / L], G = [v[0] / T, v[1] / T], Z = Math.max(-1, Math.min(1, V[0] * G[0] + V[1] * G[1])), ie = Math.acos(Z);
      if (ie < 1e-6 || Math.PI - ie < 1e-6) {
        M.push(x);
        continue;
      }
      let be = l / Math.tan(ie / 2);
      be = Math.min(be, L / 2, T / 2);
      const de = be * Math.tan(ie / 2), ke = [x[0] + V[0] * be, x[1] + V[1] * be], Ce = [x[0] + G[0] * be, x[1] + G[1] * be], je = [V[0] + G[0], V[1] + G[1]], Oe = Math.hypot(...je), qe = de / Math.sin(ie / 2), Ue = [x[0] + je[0] / Oe * qe, x[1] + je[1] / Oe * qe], Ke = Math.atan2(ke[1] - Ue[1], ke[0] - Ue[0]);
      let We = Math.atan2(Ce[1] - Ue[1], Ce[0] - Ue[0]) - Ke;
      for (; We > Math.PI; )
        We -= 2 * Math.PI;
      for (; We < -Math.PI; )
        We += 2 * Math.PI;
      for (let $e = 0; $e <= A; $e++)
        M.push([Ue[0] + de * Math.cos(Ke + We * $e / A), Ue[1] + de * Math.sin(Ke + We * $e / A)]);
    }
    return M.length > et.arrayItems && S(h("kernelCAD array limit exceeded"), void 0, "resource-limit"), M;
  }
  const F = /* @__PURE__ */ new WeakMap(), ye = /* @__PURE__ */ new WeakMap(), ge = (u) => u.reduce((l, A, M) => {
    const X = u[(M + 1) % u.length];
    return l + A[0] * X[1] - X[0] * A[1];
  }, 0);
  function he(u, l, A = 6, M = 24) {
    const X = ge(u) < 0 ? u.slice().reverse() : u, ce = X.length;
    X.some((T) => l.radius + T[0] <= 0) && S(h("kernelCAD helix sweep profile crosses the helix axis"));
    const x = Math.max(2, Math.ceil(l.turns * M)), C = Math.max(1, Math.min(Math.floor((512 - 2 * ce) / (2 * ce)), Math.floor((512 - ce) / ce) - 1)), E = (T) => {
      const V = 2 * Math.PI * l.turns * T / x, G = l.start + V, Z = Math.cos(G), ie = Math.sin(G), be = l.pitch * V / (2 * Math.PI);
      return X.map(([de, ke]) => [(l.radius + de) * Z, (l.radius + de) * ie, ke + be]);
    }, v = [], L = [];
    {
      const T = X.map((ie, be) => be), V = (ie, be, de) => (be[0] - ie[0]) * (de[1] - ie[1]) - (be[1] - ie[1]) * (de[0] - ie[0]), G = (ie, be, de, ke) => V(be, de, ie) >= -1e-12 && V(de, ke, ie) >= -1e-12 && V(ke, be, ie) >= -1e-12;
      let Z = T.length * T.length + 4;
      for (; T.length > 3 && Z-- > 0; ) {
        let ie = !1;
        for (let be = 0; be < T.length; be++) {
          const de = T[(be + T.length - 1) % T.length], ke = T[be], Ce = T[(be + 1) % T.length];
          if (!(V(X[de], X[ke], X[Ce]) <= 1e-12) && !T.some((je) => je !== de && je !== ke && je !== Ce && G(X[je], X[de], X[ke], X[Ce]))) {
            L.push([de, ke, Ce]), T.splice(be, 1), ie = !0;
            break;
          }
        }
        if (!ie)
          break;
      }
      T.length === 3 && L.push([T[0], T[1], T[2]]);
    }
    for (let T = 0; T < x; T += C) {
      const V = Math.min(x, T + C), G = [], Z = [];
      for (let de = T; de <= V; de++)
        G.push(...E(de));
      for (let de = 0; de < V - T; de++)
        for (let ke = 0; ke < ce; ke++) {
          const Ce = (ke + 1) % ce, je = de * ce + ke, Oe = de * ce + Ce, qe = (de + 1) * ce + Ce, Ue = (de + 1) * ce + ke;
          Z.push([je, Oe, qe], [je, qe, Ue]);
        }
      const ie = (V - T) * ce;
      for (const [de, ke, Ce] of L)
        Z.push([Ce, ke, de], [ie + de, ie + ke, ie + Ce]);
      let be = 0;
      for (const de of Z)
        for (let ke = 1; ke + 1 < de.length; ke++) {
          const [Ce, je, Oe] = [G[de[0]], G[de[ke]], G[de[ke + 1]]];
          be += Ce[0] * (je[1] * Oe[2] - je[2] * Oe[1]) - Ce[1] * (je[0] * Oe[2] - je[2] * Oe[0]) + Ce[2] * (je[0] * Oe[1] - je[1] * Oe[0]);
        }
      if (be < 0)
        for (const de of Z)
          de.reverse();
      v.push(`polyhedron(${JSON.stringify(G.map((de) => de.map((ke) => A === 6 ? Number(Me(ke)) : Number(ke.toFixed(A)) + 0)))}, ${JSON.stringify(Z)})`);
    }
    return v.length === 1 ? v[0] : `union(${v.join(", ")})`;
  }
  function we(u, l) {
    const A = u.reduce((G, Z) => G + Z.length, 0), M = Math.max(6, Math.min(24, Math.floor(190 / (Math.max(1, A) * Math.max(0.5, l.turns)))));
    if (u.length === 1)
      return he(u[0], l, 6, M);
    const X = (G, Z) => {
      let ie = !1;
      for (let be = 0, de = Z.length - 1; be < Z.length; de = be++) {
        const [ke, Ce] = Z[be], [je, Oe] = Z[de];
        Ce > G[1] != Oe > G[1] && G[0] < (je - ke) * (G[1] - Ce) / (Oe - Ce) + ke && (ie = !ie);
      }
      return ie;
    }, ce = [], x = [];
    for (let G = 0; G < u.length; G++) {
      let Z = 0;
      for (let ie = 0; ie < u.length; ie++)
        G !== ie && X(u[G][0], u[ie]) && Z++;
      Z % 2 === 0 ? ce.push(u[G]) : x.push(u[G]);
    }
    if (!ce.length)
      return he(u[0], l, 6, M);
    const C = ce.map((G) => he(G, l, 6, M)), E = C.length === 1 ? C[0] : `union(${C.join(", ")})`;
    if (!x.length)
      return E;
    const v = Math.min(5e-3, Math.max(1e-3, l.turns * 2e-3)), L = { radius: l.radius, pitch: l.pitch, turns: l.turns + 2 * v, start: l.start - 2 * Math.PI * v }, T = x.map((G) => he(G.map(([Z, ie]) => [Z, ie - l.pitch * v]), L, 6, M)), V = T.length === 1 ? T[0] : `union(${T.join(", ")})`;
    return `subtract(${E}, ${V})`;
  }
  function Ie(u, l) {
    const A = 2 * Math.PI, M = (C) => (C % A + A) % A, X = u.map((C, E) => {
      const v = Ri(C), L = ge(C) > 0, T = (ie) => M(Math.atan2(ie[1] - v[1], ie[0] - v[0])), V = L ? C : C.slice().reverse(), G = new Set(L ? l[E] : l[E].map((ie) => C.length - 1 - ie)), Z = V.map(T);
      return { points: V, corners: G, angles: Z, seen: V.every((ie, be) => {
        const de = M(Z[(be + 1) % V.length] - Z[be]);
        return de > 1e-9 && de < Math.PI;
      }) };
    });
    if (X.some((C) => !C.seen))
      return;
    const ce = [];
    for (const C of X)
      for (const E of C.corners)
        ce.some((v) => Math.abs(M(v - C.angles[E] + Math.PI) - Math.PI) < 1e-6) || ce.push(C.angles[E]);
    if (ce.sort((C, E) => C - E), ce.length < 3 || ce.length > 256)
      return;
    const x = X.map(({ points: C, corners: E, angles: v }) => {
      const L = [], T = [], V = [];
      ce.forEach((Z, ie) => {
        const be = M(ce[(ie + 1) % ce.length] - Z) || A;
        T.push(L.length);
        const de = v.findIndex((ke) => Math.abs(M(ke - Z + Math.PI) - Math.PI) < 1e-6);
        if (de >= 0)
          L.push(C[de]), V.push(de);
        else {
          const ke = v.findIndex(($e, Ae) => M(Z - $e) < M(v[(Ae + 1) % v.length] - $e)), Ce = C[ke], je = C[(ke + 1) % C.length], Oe = [-Math.sin(Z), Math.cos(Z)], qe = Ri(C), Ue = (Ce[0] - qe[0]) * Oe[0] + (Ce[1] - qe[1]) * Oe[1], Ke = (je[0] - qe[0]) * Oe[0] + (je[1] - qe[1]) * Oe[1], We = Ue / (Ue - Ke);
          L.push(Ce.map(($e, Ae) => $e + (je[Ae] - $e) * We)), V.push(ke + We);
        }
        v.map((ke, Ce) => ({ i: Ce, d: M(ke - Z) })).filter((ke) => ke.d > 1e-6 && ke.d < be - 1e-6 && !E.has(ke.i)).sort((ke, Ce) => ke.d - Ce.d).forEach((ke) => {
          L.push(C[ke.i]), V.push(ke.i);
        });
      });
      const G = C.length;
      return { ring: L, marks: T, at: V.map((Z) => Z % G) };
    });
    return { rings: x.map((C) => C.ring), starts: x.map((C) => C.marks), at: x.map((C) => C.at) };
  }
  function Se(u, l, A, M) {
    const X = l.map((v, L) => v.map((T) => [u[L][T][0], u[L][T][1], u[L][T][2]])), ce = !A && X[0].length > 2 ? ec(X) : X, x = X[0].length, C = u.map((v, L) => {
      const T = ce[L].map((G) => X[L].indexOf(G)), V = (T[1] - T[0] + x) % x === 1;
      return T.map((G, Z) => {
        const ie = l[L][V ? G : T[(Z + 1) % x]], be = l[L][V ? (G + 1) % x : G], de = (be - ie + v.length) % v.length || v.length, ke = Array.from({ length: de + 1 }, (Ce, je) => {
          const Oe = (ie + je) % v.length;
          return { p: v[Oe], f: je / de, w: A?.[L][Oe] };
        });
        if (A && de > 1) {
          const Ce = M[L], je = ke[0].w, Oe = (Ue) => ((Ue - je) % Ce + Ce) % Ce || 0, qe = Oe(ke[de].w) || Ce;
          for (const Ue of ke.slice(1, -1))
            Ue.f = Oe(Ue.w) / qe;
        }
        return V ? ke : ke.reverse().map((Ce) => ({ ...Ce, f: 1 - Ce.f }));
      });
    }), E = (v, L) => {
      let T = 0;
      for (; T < v.length - 2 && v[T + 1].f <= L + 1e-12; )
        T++;
      const V = (L - v[T].f) / (v[T + 1].f - v[T].f);
      return V < 1e-9 ? v[T].p : v[T].p.map((G, Z) => G + (v[T + 1].p[Z] - G) * V);
    };
    return C.map((v) => v.flatMap((L, T) => {
      const V = Math.max(...C.map((G) => G[T].length - 1));
      return Array.from({ length: V }, (G, Z) => E(L, Z / V));
    }));
  }
  function De(u, l, A) {
    const M = Pi(u, "closest");
    if (!M)
      return w("loft sections that the polar rule cannot match");
    const X = [], ce = [], x = (T) => X.push([...T]) - 1, C = M.map((T) => T.map(x)), E = C[0].length;
    for (let T = 0; T + 1 < M.length; T++)
      for (let V = 0; V < E; V++) {
        const G = (V + 1) % E, Z = C[T][V], ie = C[T][G], be = C[T + 1][G], de = C[T + 1][V];
        if (zl(X[Z], X[ie], X[be], X[de])) {
          const ke = x([0, 1, 2].map((Ce) => (X[Z][Ce] + X[ie][Ce] + X[be][Ce] + X[de][Ce]) / 4));
          ce.push([Z, ie, ke], [ie, be, ke], [be, de, ke], [de, Z, ke]);
        } else
          ce.push([Z, ie, be], [Z, be, de]);
      }
    const v = (T, V, G) => {
      const Z = x(V ?? [0, 1, 2].map((ie) => T.reduce((be, de) => be + X[de][ie], 0) / T.length));
      for (let ie = 0; ie < E; ie++) {
        const be = [T[ie], T[(ie + 1) % E], Z];
        ce.push(G ? be.reverse() : be);
      }
    };
    if (v(C[0], l, !0), v(C.at(-1), A, !1), X.length > 512 || ce.length > 512)
      return w("loft over the CAD Script polyhedron limits");
    let L = 0;
    for (const [T, V, G] of ce) {
      const [Z, ie, be] = [X[T], X[V], X[G]];
      L += Z[0] * (ie[1] * be[2] - ie[2] * be[1]) - Z[1] * (ie[0] * be[2] - ie[2] * be[0]) + Z[2] * (ie[0] * be[1] - ie[1] * be[0]);
    }
    if (L < 0)
      for (const T of ce)
        T.reverse();
    return `polyhedron(${JSON.stringify(X.map((T) => T.map((V) => Number(Me(V)))))}, ${JSON.stringify(ce)})`;
  }
  function _e(u, l, A) {
    const M = () => w("sweep along a rail other than an exact helix");
    if (A.section !== void 0 || A.spine !== void 0 && A.spine !== "polyline" && A.spine !== "smooth" || A.transitionMode !== void 0 && A.transitionMode !== "right" && A.transitionMode !== "round" || !Array.isArray(l))
      return M();
    const X = (Ee, Te, Ge = 1) => Ee.map((Qe, Xe) => Qe + Te[Xe] * Ge), ce = (Ee, Te) => Ee.reduce((Ge, Qe, Xe) => Ge + Qe * Te[Xe], 0), x = (Ee) => Math.hypot(...Ee), C = (Ee) => Ee.map((Te) => Te / x(Ee)), E = (Ee, Te) => [Ee[1] * Te[2] - Ee[2] * Te[1], Ee[2] * Te[0] - Ee[0] * Te[2], Ee[0] * Te[1] - Ee[1] * Te[0]], v = l.map((Ee) => J(Ee)), L = j(A.bendRadius ?? 0);
    if (v.length < 2 || v.length > 256)
      return M();
    if (A.spine === "smooth" && v.length > 2)
      return w("sweep along a smooth rail");
    if (x(v[0]) > 1e-9)
      return w("sweep along a rail that does not start at the origin");
    const T = v.slice(1).map((Ee, Te) => X(Ee, v[Te], -1));
    T.some((Ee) => x(Ee) < 1e-9) && S(h("A kernelCAD rail needs distinct points"));
    const V = T.map(C), G = !u.circle && !u.expression && u.contours.length === 1 && F.has(u.contours[0]) ? u.contours[0] : void 0, Z = G ? Math.hypot(G[0][0], G[0][1]) : 0, be = !!G && Z > 0 && G.every((Ee, Te) => {
      const Ge = G[(Te + 1) % G.length], Qe = Math.abs(Ee[0] * Ge[1] - Ee[1] * Ge[0]) / Z ** 2;
      return Math.abs(Math.hypot(Ee[0], Ee[1]) - Z) < 1e-9 * Z && Qe < Math.sin(Math.PI / 12) && Ee[0] * Ge[0] + Ee[1] * Ge[1] > 0;
    }) ? Z : u.circle && Math.hypot(u.circle.cx, u.circle.cy) < 1e-9 ? u.circle.r : void 0, de = Math.abs(V[0][2]) > 1 - 1e-12, ke = (Ee) => Math.max(96, Math.min(256, Math.ceil(12 * Math.PI / Ee))), Ce = 0.2, je = (Ee, Te, Ge) => {
      const Qe = ce(Te, Ge), Xe = E(Te, Ge), dt = x(Xe);
      if (dt < 1e-12)
        return Ee;
      const Ct = Xe.map((zt) => zt / dt);
      return X(X(Ee.map((zt) => zt * Qe), E(Ct, Ee), dt), Ct, ce(Ct, Ee) * (1 - Qe));
    };
    let Oe = [0, 0];
    if (be === void 0 && !u.ring && !de) {
      if (u.expression || u.contours.length !== 1)
        return w("sweep of a profile with holes to the side");
      const Ee = u.contours[0], Te = F.get(Ee)?.map((Ge) => Ee[Ge]) ?? Ee;
      Oe = u.circle ? [u.circle.cx, u.circle.cy] : [0, 1].map((Ge) => Te.reduce((Qe, Xe) => Qe + Xe[Ge], 0) / Te.length);
    }
    const qe = V[0].map((Ee) => -Ee), Ue = (Ee) => de ? Ee : je(Ee, [0, 0, 1], qe);
    let Ke = Ue([1, 0, 0]), We = Ue([0, 1, 0]), $e = X([Oe[0], Oe[1], 0], Ue([-Oe[0], -Oe[1], 0]));
    const Ae = ce($e, V[0]);
    $e = X($e, V[0], -Ae);
    const Re = u.contours[0]?.length && !u.expression ? u.contours.flat() : void 0, Le = (Ee) => X(X($e, Ke, Ee[0]), We, Ee[1]), Be = be ?? u.ring?.outer ?? (Re ? Math.max(...Re.map((Ee) => x(Le(Ee)))) : void 0), nt = (Ee, Te, Ge, Qe, Xe) => `affine([${[0, 1, 2].flatMap((dt) => [Te[dt], Ge[dt], Qe[dt], Ee[dt]]).map((dt) => ur(Math.abs(dt) < 1e-15 ? 0 : dt)).join(", ")}], ${Xe})`, Bt = (Ee) => {
      const Te = C(E(Ee, Math.abs(Ee[0]) < 0.9 ? [1, 0, 0] : [0, 1, 0]));
      return [Te, E(Ee, Te)];
    }, Yt = T.map((Ee, Te) => [Te ? 0 : Ae, x(Ee) + (Te === T.length - 1 ? Ae : 0)]), bo = T.map(() => 0), vr = T.map(() => []), gn = [], Sr = [], kn = 4 * ((Be ?? 0) + Math.abs(Ae) + T.reduce((Ee, Te) => Ee + x(Te), 0)), Ar = be === void 0 ? O(u) : `circle2d(${Me(be)}, ${et.defaultSegments})`;
    Sr.push({ x: Ke, y: We, at: $e });
    for (let Ee = 1; Ee < T.length; Ee++) {
      const Te = V[Ee - 1], Ge = V[Ee], Qe = Math.acos(Math.max(-1, Math.min(1, ce(Te, Ge)))), Xe = Sr[Ee - 1];
      if (Sr.push({ x: je(Xe.x, Te, Ge), y: je(Xe.y, Te, Ge), at: je(Xe.at, Te, Ge) }), Qe < 1e-9)
        continue;
      if (Math.PI - Qe < 0.02)
        return w("sweep rail that turns back on itself");
      if (Be === void 0)
        return w("sweep of a combined profile round a corner");
      const dt = C(X(Ge, Te, -ce(Te, Ge))), Ct = dt.map((ht) => -ht), zt = E(Ct, Te), nr = (ht) => `affine2d(${[ce(Xe.x, Ct), ce(Xe.y, Ct), ht + ce(Xe.at, Ct), ce(Xe.x, zt), ce(Xe.y, zt), ce(Xe.at, zt)].map((Kt) => ur(Math.abs(Kt) < 1e-15 ? 0 : Kt)).join(", ")}, ${Ar})`, Ln = be !== void 0;
      if (L > 0 && Qe >= 0.08) {
        L <= (Ln ? be : Re ? Math.max(...Re.map((Kt) => ce(X(X(Xe.at, Xe.x, Kt[0]), Xe.y, Kt[1]), dt))) : Be) && S(h("The kernelCAD bend radius must be larger than the pipe"));
        const ht = L * Math.tan(Qe / 2);
        bo[Ee - 1] += ht, bo[Ee] += ht, Yt[Ee - 1][1] -= ht, Yt[Ee][0] += ht, gn.push(nt(X(X(v[Ee], Te, -ht), dt, L), Ct, Te, zt, `revolve(${Ln ? `move2d(${Me(L)}, 0, ${Ar})` : nr(L)}, ${Me(Qe * 180 / Math.PI)}, ${ke(Qe)})`));
      } else if (A.transitionMode === "round" && Qe >= Ce) {
        if (!Re && be === void 0 && !u.ring)
          return M();
        (Ln || !Re || Re.some((ht) => ce(X(X(Xe.at, Xe.x, ht[0]), Xe.y, ht[1]), Ct) > 1e-9)) && gn.push(nt(v[Ee], Ct, Te, zt, `revolve(intersect2d(${Ln ? Ar : nr(0)}, move2d(${Me(kn / 2)}, 0, rectangle2d(${Me(kn)}, ${Me(2 * kn)}, true))), ${Me(Qe * 180 / Math.PI)}, ${ke(Qe)})`));
      } else {
        const ht = C(X(Te, Ge)), Kt = Be * Math.tan(Qe / 2) + Be / 10, Er = (rr) => {
          const [Ac, Ec] = Bt(rr);
          return nt(X(v[Ee], rr, kn / 2), Ac, Ec, rr, `box(${Me(kn)}, ${Me(kn)}, ${Me(kn)})`);
        };
        Yt[Ee - 1][1] += Kt, Yt[Ee][0] -= Kt, vr[Ee - 1].push(Er(ht)), vr[Ee].push(Er(ht.map((rr) => -rr)));
      }
    }
    return T.some((Ee, Te) => bo[Te] > x(Ee) + 1e-9) && S(h("A leg of the kernelCAD rail is too short for its bends")), T.forEach((Ee, Te) => {
      const [Ge, Qe] = Yt[Te], Xe = Qe - Ge;
      if (Xe < 1e-9)
        return;
      const { x: dt, y: Ct, at: zt } = Sr[Te], nr = E(dt, Ct), Ln = ce(nr, V[Te]) > 0, ht = be !== void 0 ? (() => {
        const [Kt, Er] = Bt(V[Te]);
        return nt(X(v[Te], V[Te], (Ge + Qe) / 2), Kt, Er, V[Te], `cylinder(${Me(be)}, ${Me(Xe)})`);
      })() : nt(X(X(v[Te], zt), V[Te], Ln ? Ge : Qe), dt, Ct, nr, `extrudeProfile(${Me(Xe)}, ${Ar})`);
      gn.push(vr[Te].length ? `subtract(${ht}, ${vr[Te].join(", ")})` : ht);
    }), se(gn.length === 1 ? gn[0] : `union(${gn.join(", ")})`, void 0, gn.length === 1 ? void 0 : { kind: "union", items: gn });
  }
  const ze = { xy: [0, 0, 1], xz: [0, 1, 0], yz: [1, 0, 0] };
  function Ze(u, l) {
    if (typeof u == "string" && ze[u])
      return { normal: ze[u], origin: [0, 0, 0] };
    if (I(u) && typeof u.plane == "string" && ze[u.plane] && Object.keys(u).every((A) => A === "plane" || A === "offset")) {
      const A = ze[u.plane], M = j(u.offset ?? 0);
      return { normal: A, origin: A.map((X) => X * M) };
    }
    if (l === "mirror" && I(u) && u.normal !== void 0 && Object.keys(u).every((A) => A === "normal" || A === "origin")) {
      const A = J(u.normal);
      return Math.hypot(...A) < 1e-12 && S(h("Transform axis must be nonzero")), { normal: A, origin: J(u.origin) };
    }
    return w(`${l} plane`);
  }
  const At = (u, { normal: l, origin: A }) => A.every((M) => M === 0) ? `mirror(${tt(l)}, ${u.source})` : `move(${tt(A)}, mirror(${tt(l)}, move(${tt(A.map((M) => -M))}, ${u.source})))`, ft = (u, l, A, M) => u.expression ? new ot([], void 0, A(u.expression)) : new ot(u.contours.map((X) => {
    const ce = X.map(l), x = F.get(X);
    return x && F.set(ce, x), ce;
  }), u.circle && M?.(u.circle));
  function Ft(u, l, A, M) {
    const X = le(A, M === "extrude" ? ["twistAngle", "taperDeg", "symmetric", "faceLabels"] : ["twistAngle", "faceLabels"], M), ce = j(X.twistAngle ?? 0), x = j(X.taperDeg ?? 0), C = X.symmetric === !0;
    if (l <= 0 && S(h("Expected a positive kernelCAD extrusion depth")), (ce !== 0 || C) && x !== 0 || ce !== 0 && C)
      return w(`${M} with two of twistAngle, taperDeg and symmetric`);
    let E;
    if (x !== 0) {
      Math.abs(x) >= 90 && S(h("Expected a kernelCAD taper between -90 and 90 degrees"));
      const L = l * Math.tan(x * Math.PI / 180);
      if (u.circle) {
        const T = u.circle.r - L;
        T <= 0 && S(h("The kernelCAD taper closes the profile")), E = `move(${tt([u.circle.cx, u.circle.cy, l / 2])}, frustum(${Me(u.circle.r)}, ${Me(T)}, ${Me(l)}))`;
      } else {
        if (u.expression || u.contours.length !== 1 || u.contours[0].length > 256)
          return w(`${M} taperDeg of a profile with holes`);
        const T = tf(u.contours[0], L);
        if (!T)
          return S(h("The kernelCAD taper closes the profile"));
        E = `loft([[${u.contours[0].map((V) => tt([V[0], V[1], 0])).join(", ")}], [${T.map((V) => tt([V[0], V[1], l])).join(", ")}]])`;
      }
    } else
      E = ce === 0 ? `extrudeProfile(${Me(l)}, ${O(u)})` : `extrudeProfile(${Me(l)}, ${O(u)}, ${Me(ce)}, ${Math.min(4096, Math.max(1, Math.ceil(Math.abs(ce))))})`;
    const v = se(C ? `move(${tt([0, 0, -l / 2])}, ${E})` : E);
    for (const { name: L, from: T, to: V } of u.labels) {
      const G = (Z, ie) => [0, 1].map((be) => Z(T[be], V[be]) + ie);
      b.push({ origin: v.source, name: L, edges: { within: { min: [...G(Math.min, -1e-3), -1e-3], max: [...G(Math.max, 1e-3), l + 1e-3] } } });
    }
    return rn(v.source, X.faceLabels), v;
  }
  function rn(u, l) {
    if (l !== void 0) {
      if (!I(l))
        return w("faceLabels");
      for (const [A, M] of Object.entries(l))
        b.push({ origin: u, name: A, face: Dt(M, "faceLabels") });
    }
  }
  function Qn(u, l) {
    if (vn.test(u.source))
      return w(`${l} after a fillet, chamfer, shell or draft`);
    let A;
    try {
      A = Qt({ version: pr, language: "brickwright-cad-script", parameters: {}, source: Br(u.source) }).shape;
    } catch {
      return w(`${l} of a part over the CAD Script limits`);
    }
    const M = Ao(A);
    return [...M.min, ...M.max].some((X) => X === void 0) ? w(`${l} of a cut or intersected solid whose bounds are not certain`) : { min: M.min, max: M.max };
  }
  const Tn = { top: [2, 1, 0, 1], bottom: [2, -1, 0, 1], front: [1, -1, 0, 2], back: [1, 1, 0, 2], left: [0, -1, 1, 2], right: [0, 1, 1, 2] }, er = (u, l, A, M) => M ? !1 : n.features ? !0 : w(typeof A == "string" && A in Tn ? `shape.${l} on a solid other than a box or cylinder` : `${l} face ${typeof A == "string" ? A : "selector"}`);
  function Mr(u, l) {
    if (typeof l != "string" || !u.frame)
      return;
    const A = b.filter((L) => L.name === l && L.face && Ga(u.source, L.origin, c)), M = A.length === 1 ? A[0].face : void 0, X = M && "side" in M ? M.side : l, ce = Tn[X];
    if (!ce)
      return;
    const [x, C, E, v] = ce;
    return { frame: u.frame, n: x, sign: C, ua: E, va: v };
  }
  const kr = (u, l, A) => u === 2 ? l > 0 ? A : `axisRotate([1, 0, 0], 180, ${A})` : u === 1 ? `axisRotate([1, 0, 0], ${l > 0 ? -90 : 90}, ${A})` : l > 0 ? `axisRotate([1, 1, 1], 120, ${A})` : `axisRotate([0, 0, 1], 90, axisRotate([1, 0, 0], -90, ${A}))`, pn = (u, l, A, M) => Array.from({ length: M }, (X, ce) => [u + A * Math.cos(2 * Math.PI * ce / M), l + A * Math.sin(2 * Math.PI * ce / M)]), bc = { X: [1, 0, 0], Y: [0, 1, 0], Z: [0, 0, 1] }, Nn = (u, l) => {
    if (typeof u == "string") {
      const M = /^([+-]?)([xyz])$/i.exec(u);
      return M ? bc[M[2].toUpperCase()].map((X) => M[1] === "-" ? -X : X) : w(`${l} ${u}`);
    }
    const A = J(u);
    return Math.hypot(...A) < 1e-12 && S(h("Transform axis must be nonzero")), A;
  }, js = (u) => {
    const l = ["atX", "atY", "atZ"].map((A) => u[A] === void 0 ? void 0 : j(u[A]));
    return l.some((A) => A !== void 0) ? { at: l } : {};
  }, tr = (u, l) => u[l] === void 0 ? {} : { [l]: j(u[l]) }, wc = { PLANE: "plane", CYLINDER: "cylinder", CYLINDRE: "cylinder", CONE: "cone", SPHERE: "sphere", TORUS: "torus" };
  function Dt(u, l) {
    if (u instanceof xt)
      return u.target !== "face" && u.target !== "any" ? w(`${l} face by a query for ${u.target}s`) : { query: u.ast };
    if (typeof u == "string") {
      if (u in Tn)
        return { side: u };
      const x = /^@kc\[([^/\]]+)\/(?:face|edge)\/([^/\]]+)\]$/.exec(u), C = /^([A-Za-z][\w-]*)\.(.+)$/.exec(u);
      return x ? { label: x[2], ...x[1] === "base" ? {} : { owner: x[1] } } : C ? { label: C[2], owner: C[1] } : /^[\w-]+$/.test(u) ? { label: u } : w(`${l} at the named face '${u}'`);
    }
    const A = I(u) ? le(u, ["atX", "atY", "atZ", "containsPoint", "byNormal", "parallelTo", "parallel", "extreme", "minArea", "maxArea", "ofSurfaceType", "tolerance"], `${l} face`) : w(`${l} face`), M = A.parallelTo ?? A.parallel, X = { XY: [0, 0, 1], XZ: [0, 1, 0], YZ: [1, 0, 0] }, ce = A.ofSurfaceType === void 0 ? void 0 : wc[String(A.ofSurfaceType)] ?? w(`${l} face of type ${String(A.ofSurfaceType)}`);
    return {
      ...js(A),
      ...A.containsPoint === void 0 ? {} : { contains: J(A.containsPoint) },
      ...A.byNormal === void 0 ? {} : { normal: Nn(A.byNormal, `${l} face normal`) },
      ...M === void 0 ? {} : { parallel: typeof M == "string" && X[M] || Nn(M, `${l} face`) },
      ...A.extreme === void 0 ? {} : { extreme: Nn(A.extreme, `${l} face`) },
      ...tr(A, "minArea"),
      ...tr(A, "maxArea"),
      ...tr(A, "tolerance"),
      ...ce ? { surface: ce } : {}
    };
  }
  const xc = { LINE: "line", CIRCLE: "circle", ELLIPSE: "ellipse" };
  function lo(u, l, A) {
    if (u === void 0)
      return { all: !0 };
    if (u instanceof xt)
      return u.target === "edge" ? { query: u.ast } : { faces: [Dt(u, l)] };
    if (u instanceof Fi)
      return A && u.shape.source === A.source ? u.edges : w(`${l} edges selected on another shape`);
    if (typeof u == "string")
      return { faces: [Dt(u, l)] };
    if (!I(u))
      return w(`${l} edges chosen by a query object or an earlier selection`);
    if ("face" in u)
      return le(u, ["face"], `${l} edges`), { faces: (Array.isArray(u.face) ? u.face : [u.face]).map((v) => Dt(v, l)) };
    const M = le(u, ["atX", "atY", "atZ", "near", "within", "parallel", "parallelTo", "perpendicular", "perpendicularTo", "convex", "concave", "ofCurveType", "tolerance", "angleTolerance", "ofFace"], `${l} edges`), X = M.parallel ?? M.parallelTo, ce = M.perpendicular ?? M.perpendicularTo, x = M.ofCurveType === void 0 ? void 0 : xc[String(M.ofCurveType)] ?? w(`${l} edges of type ${String(M.ofCurveType)}`);
    for (const v of ["convex", "concave"])
      if (M[v] !== void 0 && typeof M[v] != "boolean")
        return w(`${l} edges option ${v}`);
    const C = M.convex !== void 0 ? M.convex : M.concave !== void 0 ? !M.concave : void 0;
    if (M.convex !== void 0 && M.concave !== void 0 && M.convex === M.concave)
      return w(`${l} edges both convex and concave`);
    let E;
    if (M.within !== void 0) {
      const v = le(M.within, ["min", "max", "xMin", "xMax", "yMin", "yMax", "zMin", "zMax"], `${l} edges within`), L = (T, V) => v[T] !== void 0 ? J(v[T]) : ["x", "y", "z"].map((G) => v[G + V] === void 0 ? void 0 : j(v[G + V]));
      E = { min: L("min", "Min"), max: L("max", "Max") };
    }
    return {
      ...js(M),
      ...X === void 0 ? {} : { parallel: Nn(X, `${l} edges along`) },
      ...ce === void 0 ? {} : { perpendicular: Nn(ce, `${l} edges across`) },
      ...C === void 0 ? {} : { convex: C },
      ...x ? { curve: x } : {},
      ...tr(M, "tolerance"),
      ...tr(M, "angleTolerance"),
      ...E ? { within: E } : {},
      ...M.ofFace === void 0 ? {} : { ofFace: Dt(M.ofFace, l) }
    };
  }
  function Mc(u, l, A) {
    const M = `shape.${l}`, X = e.slice(0, s).split(`
`).length, ce = (E) => {
      const v = j(E);
      return v >= 0.01 && v <= 1e4 || S(h("Fillet and chamfer sizes must be between 0.01 and 10000 mm")), v;
    };
    if (l === "draft") {
      const E = le(A[1], ["face", "neutralPlane", "pullDir"], M), v = j(A[0]);
      if (Math.abs(v) >= 0.01 && Math.abs(v) <= 89 || S(h("The draft angle must be between 0.01 and 89 degrees, or negative to tilt the other way")), E.face === void 0)
        return w(`${M} without a face`);
      c.push({ operation: l, source: u.source, line: X, draft: { angle: v, faces: (Array.isArray(E.face) ? E.face : [E.face]).map((L) => Dt(L, M)), ...E.neutralPlane === void 0 ? {} : { neutral: Dt(E.neutralPlane, M) }, ...E.pullDir === void 0 ? {} : { pull: Nn(E.pullDir, `${M} pull direction`) } } });
    } else if (l === "shell") {
      const E = le(A[1], ["face", "direction", "closed"], M);
      if (E.direction !== void 0 && E.direction !== "inward" && E.direction !== "outward")
        return w(`${M} direction ${String(E.direction)}`);
      if (E.face === void 0 != (E.closed === !0))
        return w(`${M} without an open face`);
      c.push({ operation: l, source: u.source, wall: ce(A[0]), open: E.face === void 0 ? [] : (Array.isArray(E.face) ? E.face : [E.face]).map((v) => Dt(v, M)), ...E.direction === "outward" ? { outward: !0 } : {}, line: X });
    } else if (Array.isArray(A[0])) {
      const E = l === "fillet" ? "radius" : "distance";
      A[0].length || S(h("Expected a bounded kernelCAD array")), c.push({ operation: l, source: u.source, line: X, groups: A[0].map((v) => {
        const L = le(v, ["edges", E], `${M} group`);
        return { size: ce(L[E]), edges: lo(L.edges, M, u) };
      }) });
    } else {
      if (I(A[0]) || l === "fillet" && A.length > 2)
        return w(`${M} with a radius that changes along the edge`);
      let E;
      if (A[2] !== void 0) {
        const v = le(A[2], ["distance2", "angleDeg", "face"], M);
        if (v.distance2 === void 0 == (v.angleDeg === void 0))
          return w(`${M} without one second leg`);
        const L = v.face ?? (typeof A[1] == "string" ? A[1] : I(A[1]) && Object.keys(A[1]).length === 1 ? A[1].face : void 0);
        if (L === void 0 || Array.isArray(L))
          return w(`${M} with two legs and no face to measure on`);
        E = { ...v.distance2 !== void 0 ? { distance2: ce(v.distance2) } : { angle: j(v.angleDeg) }, on: Dt(L, M) };
      }
      c.push({ operation: l, source: u.source, line: X, groups: [{ size: ce(A[0]), edges: lo(A[1], M, u) }], ...E ? { leg: E } : {} });
    }
    c.length > 64 && S(h("kernelCAD array limit exceeded"), void 0, "resource-limit");
    const x = c.at(-1).groups, C = l !== "shell" && l !== "draft" && x?.length === 1 && ("all" in x[0].edges || Object.keys(x[0].edges).every((E) => ["parallel", "convex", "tolerance", "angleTolerance"].includes(E)));
    return se(Co(c.length - 1), u.color, void 0, C ? u.frame : void 0);
  }
  function Os(u, l) {
    return c.push({ operation: l.pad ? "pad" : "cut", source: u.source, line: e.slice(0, s).split(`
`).length, place: l }), c.length > 64 && S(h("kernelCAD array limit exceeded"), void 0, "resource-limit"), se(Co(c.length - 1), u.color, void 0, l.pad ? void 0 : u.frame);
  }
  const mn = (u) => u instanceof xt ? u : w("query argument");
  function uo(u, l, A) {
    const M = (x) => typeof x == "string" ? x : w(`query ${u} argument`), X = (x) => new xt("any", x), ce = (x) => x === void 0 ? {} : { kind: ji.find((C) => C === x) ?? w("query kind") };
    if (A) {
      if (u === "asLenient")
        return new xt(A.target, A.ast, !0);
      if (u === "toString")
        return df(A);
      if (u === "toJSON")
        return H({ _kind: "kc.query", target: A.target, ast: A.ast, ...A.lenient ? { lenient: !0 } : {} });
      if (u === "nth")
        return new xt(A.target, { op: "nthElement", query: A.ast, index: j(l[0]) }, A.lenient);
      const x = mn(l[0]).ast;
      return new xt(A.target, u === "minus" ? { op: "subtraction", a: A.ast, b: x } : { op: u === "and" ? "intersection" : "union", queries: [A.ast, x] }, A.lenient);
    }
    if (ji.some((x) => x === u))
      return ff(u, l.map(mn));
    switch (u) {
      case "nothing":
        return X({ op: "nothing" });
      case "everything": {
        const x = ce(l[0]).kind;
        return x ? new xt(x, { op: "everything", kind: x }) : w("query kind");
      }
      case "createdBy":
      case "newSince":
      case "derivedFrom":
        return X({ op: u, id: M(l[0]), ...ce(l[1]) });
      case "ownedByPart":
        return X({ op: u, query: mn(l[0]).ast });
      case "ownerPart":
        return new xt("part", { op: u, query: mn(l[0]).ast });
      case "union":
      case "intersection": {
        const x = l.map(mn);
        return x.length ? new xt(x[0].target, { op: u, queries: x.map((C) => C.ast) }) : w(`query ${u} of nothing`);
      }
      case "subtraction": {
        const [x, C] = [mn(l[0]), mn(l[1])];
        return new xt(x.target, { op: u, a: x.ast, b: C.ast });
      }
      case "containsPoint":
        return X({ op: u, query: { op: "nothing" }, point: J(l[0]) });
      case "closestTo":
        return X({ op: u, query: { op: "nothing" }, point: J(l[0]), ...l[1] === void 0 ? {} : { k: j(l[1]) } });
      case "geometryType":
        return X({ op: u, query: { op: "nothing" }, geomType: M(l[0]) });
      case "withLabel":
        return X({ op: u, query: { op: "nothing" }, label: M(l[0]) });
      case "withFeatureName":
        return X({ op: u, query: { op: "nothing" }, name: M(l[0]) });
      case "nthElement": {
        const x = mn(l[0]);
        return new xt(x.target, { op: u, query: x.ast, index: j(l[1]) });
      }
      case "fromString":
        return X({ op: u, ref: M(l[0]) });
      default:
        return w(`query ${u}`);
    }
  }
  const $r = (u) => u instanceof xt ? $r(uo("toJSON", [], u)) : Array.isArray(u) ? u.map($r) : I(u) ? Object.fromEntries(Object.entries(u).map(([l, A]) => [l, $r(A)])) : u == null || ["number", "string", "boolean"].includes(typeof u) ? u : w("JSON.stringify of a shape"), Ds = /* @__PURE__ */ new Map();
  function kc(u) {
    const l = le(u[1], ["thickness", "kFactor", "faceLabels"], "sheetMetal");
    if (!(u[0] instanceof ot))
      return w("sheetMetal of something other than a closed profile");
    const A = j(l.kFactor);
    A >= 0 && A <= 1 || S(h("The K-factor must be between 0 (inside) and 1 (outside)."));
    const M = Ft(u[0], j(l.thickness), void 0, "sheetMetal");
    return Ds.set(M.source, A), M;
  }
  function $c(u, l) {
    const A = e.slice(0, s).split(`
`).length;
    if (!I(l[0]) || Object.keys(l[0]).length !== 1 || l[0].atX === void 0 && l[0].atY === void 0)
      return w("shape.bend at something other than { atX } or { atY }");
    const M = l[0].atX !== void 0 ? "x" : "y", X = j(l[0].atX ?? l[0].atY), ce = j(l[1]), x = j(l[2]);
    let C = u.source, E = !0;
    for (let L = vn.exec(C); L; L = vn.exec(C)) {
      const T = c[Number(L[1])];
      T.bend && (E = !1), C = T.source;
    }
    const v = [...Ds].filter(([L]) => C.includes(L));
    return v.length !== 1 ? w("shape.bend of something other than one sheetMetal() blank") : (c.push({ operation: "bend", source: u.source, line: A, bend: { axis: M, at: X, angle: ce, radius: x, kFactor: v[0][1], first: E } }), c.length > 64 && S(h("kernelCAD array limit exceeded"), void 0, "resource-limit"), se(Co(c.length - 1), u.color));
  }
  function lt(u, l) {
    ++r > et.callDepth && S(h("kernelCAD call depth exceeded"), void 0, "resource-limit");
    try {
      if (u instanceof lr) {
        const x = new yn(u.scope);
        if (u.node.id && x.values.set(u.node.id.name, u), u.node.params.forEach((E, v) => {
          E.type === "RestElement" ? Q(E.argument, l.slice(v), x) : Q(E, l[v], x);
        }), u.node.body.type !== "BlockStatement")
          return W(u.node.body, x);
        const C = ae(u.node.body.body, x);
        return C instanceof To ? C.value : void 0;
      }
      if (!(u instanceof st))
        return w("call target");
      const A = u.path, M = u.receiver;
      if (A.startsWith("Math.")) {
        const C = { sin: Math.sin, cos: Math.cos, tan: Math.tan, asin: Math.asin, acos: Math.acos, atan: Math.atan, atan2: Math.atan2, sqrt: Math.sqrt, cbrt: Math.cbrt, abs: Math.abs, floor: Math.floor, ceil: Math.ceil, round: Math.round, trunc: Math.trunc, sign: Math.sign, min: Math.min, max: Math.max, pow: Math.pow, hypot: Math.hypot, exp: Math.exp, log: Math.log, log2: Math.log2, log10: Math.log10, sinh: Math.sinh, cosh: Math.cosh, tanh: Math.tanh }[A.slice(5)];
        if (!C)
          return w(A);
        if ((A === "Math.min" || A === "Math.max") && l.some((E) => E instanceof Sn)) {
          const E = l.filter((V) => !(V instanceof Sn)).map(ne), v = l.filter((V) => V instanceof Sn), L = A === "Math.min", T = L ? Math.min(...E) : Math.max(...E);
          return E.length && v.every((V) => L ? V.lower >= T : V.upper <= T) ? T : new Sn(L ? Math.min(T, ...v.map((V) => V.lower)) : Math.max(T, ...v.map((V) => V.lower)), L ? Math.min(T, ...v.map((V) => V.upper)) : Math.max(T, ...v.map((V) => V.upper)));
        }
        return C(...l.map(ne));
      }
      if (A.startsWith("q."))
        return uo(A.slice(2), l);
      if (A.startsWith("Query."))
        return uo(A.slice(6), l, M);
      switch (A) {
        case "JSON.stringify":
          return l.length !== 1 ? w("JSON.stringify options") : JSON.stringify($r(l[0]));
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
          const x = le(l[0], ["length", "coilRadius", "wireRadius", "turns", "axis", "endStyle", "pointsPerTurn"], "spring"), [C, E, v, L] = ["length", "coilRadius", "wireRadius", "turns"].map((Ke) => j(x[Ke])), T = x.axis ?? "Z", V = C / L;
          if (C > 0 && v > 0 && L > 0 && E > v || S(h("Expected a kernelCAD spring with positive sizes and a wire thinner than its coil")), x.endStyle !== void 0 && x.endStyle !== "open" || !["X", "Y", "Z"].includes(T))
            return w("spring option endStyle or axis");
          const G = Math.atan(V / (2 * Math.PI * E));
          if (V * Math.cos(G) <= 2 * v)
            return w("spring whose coils touch");
          const Z = Math.ceil(L * 3 - 1e-9), ie = L / Z, be = Math.max(2, Math.ceil(ie * 24 - 1e-9)), de = (Ke) => Math.sqrt(Ke / Math.sin(Ke)), ke = de(2 * Math.PI * ie / be), Ce = v * de(Math.PI / 10);
          if (Z > 400)
            return w("spring with more than 133 turns");
          const je = Array.from({ length: 20 }, (Ke, We) => {
            const $e = 2 * Math.PI * We / 20, Ae = E + Ce * Math.cos($e), Re = -Ce * Math.sin($e) * Math.sin(G), Le = Ce * Math.sin($e) * Math.cos(G);
            return [Math.hypot(Ae, Re) * ke - E, Le - V * Math.atan2(Re, Ae) / (2 * Math.PI)];
          }), Oe = he(je, { radius: E, pitch: V, turns: ie, start: 0 }, 10), qe = Array.from({ length: Z }, (Ke, We) => We ? `move([0, 0, ${ur(We * ie * V)}], axisRotate([0, 0, 1], ${ur(We * ie * 360)}, ${Oe}))` : Oe), Ue = qe.length === 1 ? Oe : `union(${qe.join(", ")})`;
          return se(T === "Z" ? Ue : T === "X" ? `axisRotate([0, 1, 0], 90, ${Ue})` : `axisRotate([1, 0, 0], -90, ${Ue})`);
        }
        case "selectEdges": {
          if (!n.features)
            return w("selectEdges");
          const x = pe(l[0]);
          return new Fi(x, lo(l[1], "selectEdges", x));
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
          const x = q();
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
          const v = l[4] === void 0 ? void 0 : le(l[4], ["faceLabels"], "box").faceLabels, L = `box(${Me(Math.abs(x))}, ${Me(Math.abs(C))}, ${Me(Math.abs(E))})`, T = [x, C, E], V = l[3] === !0 ? { min: T.map((Z) => -Math.abs(Z) / 2), max: T.map((Z) => Math.abs(Z) / 2) } : { min: T.map((Z) => Math.min(0, Z)), max: T.map((Z) => Math.max(0, Z)) }, G = se(l[3] === !0 ? L : `move(${tt([x / 2, C / 2, E / 2])}, ${L})`, void 0, void 0, V);
          return f.push(sf(V.min, V.max, G.source)), rn(G.source, v), G;
        }
        case "cylinder": {
          const x = j(l[0]), C = j(l[1]);
          (x <= 0 || C <= 0) && S(h("Expected positive kernelCAD cylinder dimensions")), I(l[2]) && w("cylinder options in the segments argument");
          const E = l[3] === void 0 ? void 0 : le(l[3], ["faceLabels"], "cylinder").faceLabels, v = se(`move([0, 0, ${Me(x / 2)}], cylinder(${Me(C)}, ${Me(x)}))`, void 0, void 0, { min: [-C, -C, 0], max: [C, C, x] });
          return rn(v.source, E), f.push({ origin: v.source, labels: [["top", x, 1], ["bottom", 0, -1]].map(([L, T, V]) => ({ owners: [], slot: `side:${L}`, patch: { kind: "plane", origin: [0, 0, T], normal: [0, 0, V] } })) }), v;
        }
        case "sphere": {
          const x = j(l[0]);
          return x <= 0 && S(h("Expected a positive kernelCAD sphere radius")), se(`sphere(${Me(x)}, ${et.defaultSegments})`);
        }
        case "torus": {
          const x = j(l[0]), C = j(l[1]);
          return (x <= C || C <= 0) && S(h("Expected a kernelCAD torus with a positive tube inside its ring")), l[2] === void 0 ? se(`torus(${Me(x)}, ${Me(C)})`) : se(`revolve(${O(new ot([pn(x, 0, C, p(l[2]))]))}, 360)`);
        }
        case "extrudePolygon": {
          const x = U(l[0]).map((E) => J(E, 2)), C = j(l[1]);
          return Ft(new ot([x]), C, l[2], "extrudePolygon");
        }
        case "extrudeRect": {
          const [x, C, E] = l.slice(0, 3).map(j);
          return Ft(new ot([], void 0, `rectangle2d(${Me(x)}, ${Me(C)}, true)`), E, l[3], "extrudeRect");
        }
        case "extrudeCircle": {
          const [x, C] = l.slice(0, 2).map(j);
          return Ft(new ot([], void 0, `circle2d(${Me(x)}, ${et.defaultSegments})`), C, l[2], "extrudeCircle");
        }
        case "sheetMetal":
          return kc(l);
        case "path":
          return new Do();
        case "union": {
          const x = l.flat().map(pe);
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
          const x = le(l[0], ["module", "teeth", "faceWidth", "bore", "backlash", "pressureAngle", "faceLabels"], "spurGear"), C = j(x.faceWidth), E = j(x.bore ?? 0), v = `spurGear2d(${Me(j(x.module))}, ${Me(j(x.teeth))}, ${Me(j(x.pressureAngle ?? 20))}, ${Me(j(x.backlash ?? 0.05 * j(x.module)))})`;
          return C > 0 || S(h("Expected a positive kernelCAD extrusion depth")), se(`extrudeProfile(${Me(C)}, ${E > 0 ? `subtract2d(${v}, circle2d(${Me(E / 2)}, ${et.defaultSegments}))` : v})`);
        }
        case "sketch.text": {
          if (typeof l[0] != "string" || !l[0].trim())
            return w("sketch.text content");
          const x = le(l[1], ["size", "align", "position", "rotation"], "sketch.text"), C = j(x.size), E = x.align === void 0 ? "left" : String(x.align), [v, L] = x.position === void 0 ? [0, 0] : J(x.position, 2);
          return (C <= 0 || !["left", "center", "right"].includes(E)) && S(h("Invalid kernelCAD text size or alignment")), a.add(h("Text is drawn in CrispCAD’s own sans font; letter shapes and widths can differ from kernelCAD’s")), new ot([], void 0, `move2d(${Me(v)}, ${Me(L)}, rotate2d(${Me(j(x.rotation ?? 0))}, text2d(${JSON.stringify(l[0])}, ${Me(C)}, "sans", "${E}", "baseline", 1, 8)))`);
        }
        case "rib": {
          const x = pe(l[0]), C = U(l[1]).map((T) => J(T, 2)), E = le(l[2], ["thickness", "height", "startZ"], "rib"), v = j(E.startZ ?? 0);
          (C.length < 2 || !(j(E.thickness) > 0 && j(E.height) > 0)) && S(h("Invalid kernelCAD rib"));
          const L = nf(C, j(E.thickness));
          return L ? lt(new st("Shape.union", x), [se(`move(${tt([0, 0, v])}, extrudeProfile(${Me(j(E.height))}, ${O(new ot([L]))}))`)]) : w("rib with a bend too sharp to mitre");
        }
        // helix(): the rail points as the source builds them, remembered as a helix for sweep(rail, {spine:'helix'}).
        case "helix": {
          const x = le(l[0], ["radius", "pitch", "turns", "axis", "pointsPerTurn", "startAngle"], "helix"), C = j(x.radius), E = j(x.pitch), v = j(x.turns), L = x.pointsPerTurn === void 0 ? 32 : j(x.pointsPerTurn), T = x.startAngle === void 0 ? 0 : j(x.startAngle), V = x.axis === void 0 ? "Z" : String(x.axis);
          if (C > 0 && E > 0 && v > 0 && L >= 1 || S(h("Expected a kernelCAD helix with positive radius, pitch and turns")), V !== "Z")
            return w("helix axis other than Z");
          const G = Math.round(v * L) + 1;
          if (G > 4096)
            return w("helix with more than 4,096 rail points");
          const Z = Array.from({ length: G }, (ie, be) => {
            const de = 2 * Math.PI * be / L + T;
            return [C * Math.cos(de), C * Math.sin(de), E * be / L];
          });
          return ye.set(Z, { radius: C, pitch: E, turns: v, start: T }), Z;
        }
        case "extrudeRoundedRect": {
          const [x, C, E, v] = l.slice(0, 4).map(j), L = le(l[4], ["axis", "twistAngle", "faceLabels"], "extrudeRoundedRect"), T = L.axis === void 0 ? "z" : L.axis;
          if (L.twistAngle !== void 0 && j(L.twistAngle) !== 0 && w("extrudeRoundedRect twistAngle"), T !== "x" && T !== "y" && T !== "z")
            return w(`extrudeRoundedRect axis ${String(T)}`);
          (x <= 0 || C <= 0 || v <= 0 || E < 0) && S(h("Invalid kernelCAD rounded rectangle"));
          const V = Math.min(E, Math.min(x, C) / 2 * 0.9999), G = V === 0 ? `extrudeProfile(${Me(v)}, rectangle2d(${Me(x)}, ${Me(C)}, true))` : `extrudeProfile(${Me(v)}, offset2d(${Me(V)}, 1, ${et.defaultSegments}, rectangle2d(${Me(x - 2 * V)}, ${Me(C - 2 * V)}, true)))`;
          return se(T === "z" ? G : T === "x" ? `axisRotate([1, 1, 1], 120, ${G})` : `axisRotate([1, 0, 0], -90, ${G})`);
        }
        // Mask prisms: a polygon extruded by the span between two bounds, then turned onto its view.
        case "prismSide":
        case "prismSideY":
        case "prismFront":
        case "prismPlan": {
          const x = U(l[0]).map((V) => J(V, 2));
          x.length < 3 && S(h("kernelCAD path needs at least three points"));
          const C = A === "prismSide" ? l[1] === void 0 ? 1200 : j(l[1]) : 0, [E, v] = A === "prismSide" ? [-C, C] : [j(l[1]), j(l[2])];
          v - E > 0 || S(h("Expected a positive kernelCAD extrusion depth"));
          const L = se(`extrudeProfile(${Me(v - E)}, ${O(new ot([x]))})`);
          if (A === "prismPlan")
            return se(`move(${tt([0, 0, E])}, ${L.source})`);
          const T = me(L, [1, 0, 0], 90);
          return se(A === "prismFront" ? `move(${tt([E, 0, 0])}, ${me(T, [0, 0, 1], 90).source})` : `move(${tt([0, v, 0])}, ${T.source})`);
        }
        case "filletPolygon": {
          const x = U(l[0]).map((L) => J(L, 2)), C = j(l[1]), E = le(l[2], ["segments"], "filletPolygon"), v = E.segments === void 0 ? 8 : Math.max(1, Math.min(64, Math.round(j(E.segments))));
          return C < 0 && S(h("Invalid kernelCAD fillet radius")), xe(x, C, v);
        }
      }
      if (M instanceof Do) {
        const x = M.contours, C = () => {
          const E = x.at(-1);
          return E?.length || S(h("kernelCAD path needs moveTo first")), M.starts.at(-1).push(E.length - 1), E;
        };
        switch (A) {
          case "PathBuilder.moveTo":
            return x.push([[j(l[0]), j(l[1])]]), M.starts.push([]), M.tangent = void 0, M;
          case "PathBuilder.lineTo": {
            const E = C(), v = E.at(-1), L = [j(l[0]), j(l[1])];
            return Math.hypot(L[0] - v[0], L[1] - v[1]) > 1e-12 && (M.tangent = [L[0] - v[0], L[1] - v[1]]), E.push(L), M;
          }
          case "PathBuilder.threePointsArc": {
            const E = C(), v = E.at(-1), L = [j(l[0]), j(l[1])], T = [j(l[2]), j(l[3])];
            E.push(...Pe(v, L, T));
            const V = [L[0] - v[0], L[1] - v[1]], G = [T[0] - v[0], T[1] - v[1]], Z = [L[0] - T[0], L[1] - T[1]], ie = Math.atan2(G[0] * Z[1] - G[1] * Z[0], G[0] * Z[0] + G[1] * Z[1]), be = Math.cos(ie), de = Math.sin(ie);
            return M.tangent = [V[0] * be - V[1] * de, V[0] * de + V[1] * be], M;
          }
          case "PathBuilder.spline":
          case "PathBuilder.nurbsSegment":
          case "PathBuilder.smoothSpline": {
            const E = C(), v = E.at(-1), L = A.slice(12), T = (Z) => Z === void 0 ? void 0 : J(Z, 2);
            let V, G;
            if (L === "smoothSpline") {
              const Z = le(l[2], ["startTangent", "endTangent"], L), ie = [j(l[0]), j(l[1])], be = Math.hypot(ie[0] - v[0], ie[1] - v[1]) / 4, de = (je) => {
                const Oe = Math.hypot(je[0], je[1]);
                return Oe > 1e-9 ? je.map((qe) => qe / Oe) : S(h("Transform axis must be nonzero"));
              }, ke = de(T(Z.startTangent) ?? M.tangent ?? [1, 0]), Ce = de(T(Z.endTangent) ?? [1, 0]);
              be < 1e-9 && S(h("A kernelCAD arc needs two different end points")), V = gf(v, [v[0] + ke[0] * be, v[1] + ke[1] * be], [ie[0] - Ce[0] * be, ie[1] - Ce[1] * be], ie), G = Ce;
            } else {
              const Z = U(l[0]).map((de) => J(de, 2)), ie = le(l[1], L === "spline" ? ["startTangent", "endTangent", "tension"] : ["degree", "weights", "knots"], `path.${L}`);
              (!Z.length || Math.hypot(Z[0][0] - v[0], Z[0][1] - v[1]) > 1e-6) && S(h("A kernelCAD spline must start where the path is")), Z.length > 512 && S(h("kernelCAD array limit exceeded"), void 0, "resource-limit");
              const be = (de) => de === void 0 ? void 0 : U(de).map(j);
              V = L === "spline" ? pf(Z, T(ie.startTangent), T(ie.endTangent)) : mf(Z, ie.degree === void 0 ? 3 : j(ie.degree), be(ie.weights), be(ie.knots));
            }
            return V ? (E.push(...yf(V)), M.tangent = G, M) : w(`path.${L} with these points`);
          }
          case "PathBuilder.sagittaArc":
          case "PathBuilder.bulgeArc":
          case "PathBuilder.radiusArc":
          case "PathBuilder.tangentArc":
          case "PathBuilder.bezierTo":
          case "PathBuilder.quadraticTo":
          case "PathBuilder.ellipseArc": {
            const E = C(), v = E.at(-1), L = A.slice(12);
            let T;
            if (L === "bezierTo" || L === "quadraticTo")
              T = Hu([v, ...l.slice(0, L === "bezierTo" ? 3 : 2).map((V) => J(V, 2))]);
            else {
              const V = [j(l[0]), j(l[1])];
              if (Math.hypot(V[0] - v[0], V[1] - v[1]) < 1e-9 && S(h("A kernelCAD arc needs two different end points")), L === "tangentArc")
                M.tangent || S(h("kernelCAD tangentArc needs a segment before it")), T = Xu(v, V, M.tangent);
              else if (L === "ellipseArc") {
                const G = le(l[4], ["rotationDeg", "largeArc", "clockwise"], "ellipseArc"), Z = j(l[2]), ie = j(l[3]);
                (Z <= 0 || ie <= 0) && S(h("Expected positive kernelCAD ellipse radii")), T = Zu(v, V, Z, ie, j(G.rotationDeg ?? 0), G.largeArc === !0, G.clockwise === !0);
              } else
                T = L === "sagittaArc" ? xs(v, V, j(l[2])) : L === "bulgeArc" ? Ku(v, V, j(l[2])) : Wu(v, V, j(l[2]));
              if (!T)
                return S(h("The radius of a kernelCAD radiusArc is smaller than half its chord"));
            }
            return E.push(...T.points), M.tangent = T.tangent, M;
          }
          case "PathBuilder.ellipse": {
            const [E, v, L, T] = l.slice(0, 4).map(j), V = le(l[4], ["rotationDeg"], "ellipse");
            return (L <= 0 || T <= 0) && S(h("Expected positive kernelCAD ellipse radii")), new ot([Gu(E, v, L, T, j(V.rotationDeg ?? 0), et.defaultSegments)]);
          }
          case "PathBuilder.slot": {
            const E = le(l[2], ["width", "centerDistance", "length", "angleDeg"], "slot"), v = j(E.width);
            E.length === void 0 == (E.centerDistance === void 0) && S(h("A kernelCAD slot takes either centerDistance or length"));
            const L = E.length === void 0 ? j(E.centerDistance) : j(E.length) - v;
            return v > 0 && L > 0 || S(h("Expected a kernelCAD slot longer than it is wide")), new ot([Qu(j(l[0]), j(l[1]), v, L, j(E.angleDeg ?? 0))]);
          }
          case "PathBuilder.label": {
            const E = x.at(-1), v = M.starts.at(-1)?.at(-1), L = v === void 0 ? void 0 : E?.[v], T = E?.at(-1);
            return typeof l[0] == "string" && L && T && M.labels.push({ name: l[0], from: [...L], to: [...T] }), M;
          }
          case "PathBuilder.close": {
            const E = x.map((v, L) => {
              const T = v.slice(), V = M.starts[L].slice();
              return T.length > 1 && Math.hypot(T[0][0] - T.at(-1)[0], T[0][1] - T.at(-1)[1]) < 1e-9 ? T.pop() : V.push(T.length - 1), T.length < 3 && S(h("kernelCAD path needs at least three points")), V.length < T.length && F.set(T, V), T;
            });
            return E.length || S(h("kernelCAD path needs moveTo first")), new ot(E, void 0, void 0, [...M.labels]);
          }
          case "PathBuilder.circle": {
            const [E, v, L] = l.slice(0, 3).map(j);
            return L <= 0 && S(h("Expected a positive kernelCAD circle radius")), new ot([pn(E, v, L, p(l[3]))], l[3] === void 0 ? { cx: E, cy: v, r: L } : void 0);
          }
        }
        return w(A.replace("PathBuilder.", "path."));
      }
      if (M instanceof ot) {
        switch (A) {
          // A sweep along an exact helix is a screw motion of the section (the source places it, then turns it
          // about Z while it rises pitch per turn). A transverse section (in XY, origin on the axis) is a twisted
          // extrusion; an axial one (x radial from the helix start point, y along the axis) is written as the
          // swept polyhedron, in pieces within the polyhedron limits.
          case "Sketch.sweep": {
            const x = le(l[1], ["spine", "section", "bendRadius", "transitionMode", "frenet", "faceLabels"], "sweep"), C = Array.isArray(l[0]) ? ye.get(l[0]) : void 0;
            if (x.spine !== "helix" || !C)
              return _e(M, l[0], x);
            const E = x.section === void 0 ? "axial" : String(x.section), v = C.pitch * C.turns, L = C.start * 180 / Math.PI;
            if (E === "transverse")
              return se(`axisRotate([0, 0, 1], ${Me(L)}, extrudeProfile(${Me(v)}, ${O(M)}, ${Me(360 * C.turns)}, ${Math.min(4096, Math.max(1, Math.ceil(C.turns * 360)))}))`);
            E !== "axial" && S(h("Expected a kernelCAD sweep section of axial or transverse"));
            const T = M.ring ? [pn(0, 0, M.ring.outer, 10), pn(0, 0, M.ring.inner, 10)] : M.circle ? [pn(M.circle.cx, M.circle.cy, M.circle.r, 12)] : M.expression ? [] : M.contours;
            return !T.length || T.some((V) => V.length < 3 || V.length > 64) ? w("axial helix sweep of a profile with over 64 points or boolean expression") : se(we(T, C));
          }
          case "Sketch.extrude":
            return Ft(M, j(l[0]), l[1], "extrude");
          case "Sketch.translate": {
            const x = j(l[0]), C = j(l[1]);
            return ft(M, (E) => [E[0] + x, E[1] + C], (E) => `move2d(${Me(x)}, ${Me(C)}, ${E})`, (E) => ({ ...E, cx: E.cx + x, cy: E.cy + C }));
          }
          case "Sketch.rotate": {
            const x = j(l[0]), [C, E] = l[1] === void 0 ? [0, 0] : J(l[1], 2), v = Math.cos(x * Math.PI / 180), L = Math.sin(x * Math.PI / 180), T = (V, G) => [C + (V - C) * v - (G - E) * L, E + (V - C) * L + (G - E) * v];
            return ft(M, (V) => T(V[0], V[1]), (V) => `move2d(${Me(C)}, ${Me(E)}, rotate2d(${Me(x)}, move2d(${Me(-C)}, ${Me(-E)}, ${V})))`, (V) => {
              const [G, Z] = T(V.cx, V.cy);
              return { ...V, cx: G, cy: Z };
            });
          }
          case "Sketch.scale": {
            const x = j(l[0]), [C, E] = l[1] === void 0 ? [0, 0] : J(l[1], 2);
            return x <= 0 && S(h("Expected a positive kernelCAD scale")), ft(M, (v) => [C + (v[0] - C) * x, E + (v[1] - E) * x], (v) => `move2d(${Me(C * (1 - x))}, ${Me(E * (1 - x))}, scale2d(${Me(x)}, ${Me(x)}, ${v}))`, (v) => ({ cx: C + (v.cx - C) * x, cy: E + (v.cy - E) * x, r: v.r * x }));
          }
          case "Sketch.reflect": {
            const x = typeof l[0] == "string" ? { axis: l[0], offset: 0 } : I(l[0]) ? l[0] : q(), C = x.axis, E = j(x.offset ?? 0);
            if (C !== "x" && C !== "y")
              return w("sketch.reflect axis");
            const v = C === "y";
            return ft(M, (L) => v ? [2 * E - L[0], L[1]] : [L[0], 2 * E - L[1]], (L) => `move2d(${v ? Me(2 * E) : 0}, ${v ? 0 : Me(2 * E)}, scale2d(${v ? -1 : 1}, ${v ? 1 : -1}, ${L}))`, (L) => v ? { ...L, cx: 2 * E - L.cx } : { ...L, cy: 2 * E - L.cy });
          }
          case "Sketch.offset": {
            const x = j(l[0]), C = le(l[1], ["corners"], "offset"), E = C.corners === void 0 ? "round" : C.corners;
            if (E !== "round" && E !== "sharp")
              return w("offset corners");
            if (x === 0)
              return M;
            if (M.circle) {
              M.circle.r + x <= 0 && S(h("The kernelCAD offset leaves nothing of the profile"));
              const v = { ...M.circle, r: M.circle.r + x };
              return new ot([pn(v.cx, v.cy, v.r, et.defaultSegments)], v);
            }
            return new ot([], void 0, `offset2d(${Me(x)}, ${E === "round" ? 1 : 0}, ${et.defaultSegments}, ${O(M)})`);
          }
          case "Sketch.union":
          case "Sketch.subtract":
          case "Sketch.intersect": {
            const x = l.flat();
            if (!x.length || !x.every((T) => T instanceof ot))
              return w(`${A.slice(7)} of something other than sketches`);
            const C = (T) => T.circle && Math.hypot(T.circle.cx, T.circle.cy) < 1e-9 ? T.circle.r : 0, [E, v] = [M, x[0]].map(C), L = A === "Sketch.subtract" && x.length === 1 && v > 0 && E > v ? { outer: E, inner: v } : void 0;
            return new ot([], void 0, `${A.slice(7)}2d(${[M, ...x].map(O).join(", ")})`, [], L);
          }
          case "Sketch.revolve": {
            const x = le(l[0], ["angleDeg", "symmetric", "axis", "faceLabels"], "revolve"), C = x.angleDeg === void 0 ? 360 : j(x.angleDeg), E = `revolve(${O(M)}, ${Me(C)}, ${et.defaultSegments})`;
            if (x.axis !== void 0) {
              const v = le(x.axis, ["through", "direction"], "revolve axis"), [L, T] = J(v.through ?? [0, 0], 2), V = J(v.direction, 2), G = Math.hypot(V[0], V[1]);
              if (C !== 360 || G < 1e-12)
                return w("part turn about a given axis");
              const [Z, ie] = [V[0] / G, V[1] / G];
              if (M.expression || !M.contours.length)
                return w("revolve of a combined profile about a given axis");
              const be = M.contours.flat().map(([ke, Ce]) => (ke - L) * ie - (Ce - T) * Z), de = Math.min(...be) < -1e-9 ? -1 : 1;
              return de < 0 && Math.max(...be) > 1e-9 ? w("revolve of a profile that crosses its axis") : se(`affine([${[de * ie, 0, Z, L, -de * Z, 0, ie, T, 0, -de, 0, 0].map(Me).join(", ")}], revolve(affine2d(${[de * ie, -de * Z, -de * (L * ie - T * Z), Z, ie, -(L * Z + T * ie)].map(Me).join(", ")}, ${O(M)}), 360, ${et.defaultSegments}))`);
            }
            return se(x.symmetric === !0 && C !== 360 ? `axisRotate([0, 0, 1], ${Me(-C / 2)}, ${E})` : E);
          }
          case "Sketch.loft": {
            const x = Array.isArray(l[0]) ? l[0] : [l[0]], C = le(l[1], ["spacing", "planes", "ruled", "startPoint", "endPoint", "twistCenter"], "loft"), E = C.spacing === void 0 ? 10 : j(C.spacing), v = [M, ...x];
            if (v.length === 2 && C.planes === void 0 && C.startPoint === void 0 && C.endPoint === void 0 && v.every(($e) => $e instanceof ot && $e.ring)) {
              const [$e, Ae] = v.map((Le) => Le.ring), Re = (Le, Be) => `frustum(${Me(Le)}, ${Me(Be)}, ${Me(E)})`;
              return se(`move([0, 0, ${Me(E / 2)}], subtract(${Re($e.outer, Ae.outer)}, ${Re($e.inner, Ae.inner)}))`);
            }
            if (!v.every(($e) => $e instanceof ot && $e.contours.length === 1))
              return w("loft sections");
            let L = v.map(() => 0);
            const T = C.twistCenter === void 0 ? [0, 0] : J(C.twistCenter, 2), V = ([$e, Ae], Re) => {
              if (!Re)
                return [$e, Ae];
              const Le = Re * Math.PI / 180, Be = Math.cos(Le), nt = Math.sin(Le), Bt = $e - T[0], Yt = Ae - T[1];
              return [T[0] + Bt * Be - Yt * nt, T[1] + Bt * nt + Yt * Be];
            };
            let G = "XY", Z = v.map(($e, Ae) => [0, 0, Ae * E]);
            if (C.planes !== void 0) {
              const $e = U(C.planes).map((Ae) => !I(Ae) || !["XY", "YZ", "XZ"].includes(Ae.plane) || Object.keys(Ae).some((Re) => !["plane", "origin", "rotationDeg"].includes(Re)) ? w("loft plane options") : { plane: Ae.plane, origin: Ae.origin === void 0 ? [0, 0, 0] : J(Ae.origin), turn: Ae.rotationDeg === void 0 ? 0 : j(Ae.rotationDeg) });
              if ($e.length === v.length ? L = $e.map((Ae) => Ae.turn) : $e.length === v.length - 1 && (L = [0, ...$e.map((Ae) => Ae.turn)]), new Set($e.map((Ae) => Ae.plane)).size > 1)
                return w("loft through planes of different orientations");
              if (G = $e[0]?.plane ?? "XY", $e.length === v.length)
                Z = $e.map((Ae) => Ae.origin);
              else if ($e.length === v.length - 1)
                Z = [[0, 0, 0], ...$e.map((Ae) => Ae.origin)];
              else
                return w("loft plane count");
            }
            const ie = ($e, Ae, [Re, Le, Be]) => G === "XY" ? [$e + Re, Ae + Le, Be] : G === "YZ" ? [$e + Le, Ae + Be, Re] : [$e + Re, Ae + Be, -Le], be = ($e) => G === "XY" ? $e : G === "YZ" ? `axisRotate([1, 1, 1], 120, ${$e})` : `axisRotate([1, 0, 0], 90, ${$e})`;
            let de = v.map(($e, Ae) => $e.contours[0].map((Re) => {
              const [Le, Be] = V(Re, L[Ae]);
              return ie(Le, Be, Z[Ae]);
            }));
            const ke = v.map(($e) => F.get($e.contours[0]));
            let Ce = !1;
            const je = v.map(($e) => !!$e.circle);
            if (ke.some(Boolean) || je.some(Boolean) && !je.every(Boolean)) {
              const $e = de.map((Ae, Re) => je[Re] ? [0] : ke[Re] ?? Ae.map((Le, Be) => Be));
              if ($e.every((Ae) => Ae.length === $e[0].length))
                $e[0].length > 1 && (de = Se(de, $e), Ce = !0);
              else {
                const Ae = Ie(de, $e);
                Ae && (de = Se(Ae.rings, Ae.starts, Ae.at, de.map((Re) => Re.length)), Ce = !0);
              }
            }
            const Oe = C.ruled !== !0 && v.length > 2, qe = de.map(($e) => $e[0][2]), Ue = qe.every(($e, Ae) => Ae === 0 || $e > qe[Ae - 1]) || qe.every(($e, Ae) => Ae === 0 || $e < qe[Ae - 1]);
            if (C.startPoint !== void 0 || C.endPoint !== void 0 || !Ue) {
              if (Oe)
                return w("smooth loft with point ends or sections out of order");
              const $e = [C.startPoint, C.endPoint].map((Ae) => {
                if (Ae === void 0)
                  return;
                const [Re, Le, Be] = J(Ae);
                return G === "XY" ? [Re, Le, Be] : G === "YZ" ? [Le, Be, Re] : [Re, Be, -Le];
              });
              return se(be(De(de, $e[0], $e[1])));
            }
            if (Ce)
              return se(be(`${Oe ? "smoothLoft" : "loft"}([${de.map(($e) => `[${$e.map((Ae) => tt(Ae)).join(", ")}]`).join(", ")}])`));
            if (new Set(de.map(($e) => $e.length)).size !== 1) {
              const $e = Pi(de);
              return $e ? (de = $e.map((Ae) => Ae.map((Re) => [...Re])), se(be(`${Oe ? "smoothLoft" : "loft"}([${de.map((Ae) => `[${Ae.map((Re) => tt(Re)).join(", ")}]`).join(", ")}])`))) : w("loft sections with different point counts that the polar rule cannot match");
            }
            const Ke = de.map(($e) => $e.map((Ae) => Ae.map((Re) => Number(Me(Re))))), We = JSON.stringify(di(de)) !== JSON.stringify(di(Ke));
            return se(be(`${Oe ? "smoothLoft" : "loft"}([${de.map(($e) => `[${$e.map((Ae) => We ? `[${Ae.map(ur).join(", ")}]` : tt(Ae)).join(", ")}]`).join(", ")}], {pairing: "closest"})`));
          }
        }
        return w(A.replace("Sketch.", "sketch."));
      }
      if (M instanceof sn) {
        switch (A) {
          case "Shape.translate": {
            const x = Array.isArray(l[0]) ? J(l[0]) : [0, 1, 2].map((C) => j(l[C] ?? 0));
            return se(`move(${tt(x)}, ${M.source})`, M.color, void 0, M.frame && { min: M.frame.min.map((C, E) => C + x[E]), max: M.frame.max.map((C, E) => C + x[E]) });
          }
          case "Shape.rotate":
            return me(M, J(l[0]), ee(l[1]), l[2]);
          case "Shape.rotateX":
            return me(M, [1, 0, 0], ee(l[0]), l[1]);
          case "Shape.rotateY":
            return me(M, [0, 1, 0], ee(l[0]), l[1]);
          case "Shape.rotateZ":
            return me(M, [0, 0, 1], ee(l[0]), l[1]);
          case "Shape.alongAxis": {
            const x = J(l[0]), C = Math.hypot(...x);
            C < 1e-12 && S(h("Transform axis must be nonzero"));
            const [E, v, L] = x.map((T) => T / C);
            return L > 1 - 1e-12 ? M : L < -1 + 1e-12 ? me(M, [1, 0, 0], 180) : me(M, [-v, E, 0], Math.acos(L) * 180 / Math.PI);
          }
          case "Shape.scale": {
            const x = Array.isArray(l[0]) ? J(l[0]) : l.length >= 3 ? l.slice(0, 3).map(j) : Array(3).fill(j(l[0]));
            return x.every((C) => C === 1) ? M : se(`scale(${tt(x)}, ${M.source})`, M.color);
          }
          case "Shape.color":
            return typeof l[0] != "string" ? w("color value") : se(M.source, l[0], M.op, M.frame);
          case "Shape.union":
          case "Shape.subtract":
          case "Shape.intersect": {
            const x = l.flat().map(pe);
            if (!x.length)
              return M;
            const C = A.slice(6);
            if (C === "intersect")
              return se(`intersect(${[M, ...x].map((T) => T.source).join(", ")})`, M.color);
            const E = M.op?.kind === C ? M.op.items : [M.source], v = x.flatMap((T) => C === "union" && T.op?.kind === "union" ? T.op.items : [T.source]), L = [...E, ...v];
            return se(`${C}(${L.join(", ")})`, M.color, { kind: C, items: L });
          }
          case "Shape.hole":
          case "Shape.holes":
          case "Shape.threadedHole": {
            const x = A.slice(6), C = Mr(M, l[0]), E = ["diameter", "depth", "name", "counterbore", "countersink", "drillPoint", "thread", "upToFace", "enabled"], v = le(l[1], A === "Shape.hole" ? ["u", "v", "at", ...E] : A === "Shape.holes" ? ["positions", ...E] : ["u", "v", "spec", "depth", "name", "modeled"], x), L = x === "holes" ? "holes" : "hole", T = [`${L}${++k[L]}`, ...typeof v.name == "string" ? [v.name] : []];
            if (v.enabled === !1)
              return M;
            if (v.enabled !== void 0 && v.enabled !== !0)
              return w(`${x} option enabled`);
            const V = A === "Shape.holes" ? U(v.positions).map((Le) => I(Le) ? [j(Le.u ?? 0), j(Le.v ?? 0)] : w("holes position")) : [[j(v.u ?? 0), j(v.v ?? 0)]];
            let G;
            if (A === "Shape.threadedHole" || v.thread !== void 0 && v.thread !== !1) {
              const Le = A === "Shape.threadedHole" ? /^M(\d+(?:\.\d+)?)(?:x(\d+(?:\.\d+)?))?$/.exec(String(v.spec)) : null, Be = I(v.thread) ? v.thread : q();
              if (A === "Shape.threadedHole" && !Le)
                return w(`thread ${String(v.spec)}`);
              if (v.modeled === !0 || Be.modeled === !0)
                return w("modelled thread in a hole");
              G = Le ? Number(Le[1]) : j(v.diameter);
              const nt = Bl[`M${G}`]?.pitch, Bt = Le?.[2] ? Number(Le[2]) : Be.pitch === void 0 ? nt : j(Be.pitch);
              if (!Bt)
                return w(`thread pitch of M${G}`);
              G -= 1.0825 * Bt, a.add(h("Tapped holes are drilled to the thread’s minor diameter; the thread itself is not modelled"));
            } else
              G = j(v.diameter);
            G > 0 || S(h("Expected a positive kernelCAD hole diameter"));
            const Z = v.upToFace === void 0 && (v.depth === void 0 || v.depth === "through"), ie = Z || v.upToFace !== void 0 ? void 0 : j(v.depth);
            ie !== void 0 && !(ie > 0) && S(h("Expected a positive kernelCAD hole depth"));
            const be = { diameter: G };
            if (v.counterbore !== void 0) {
              const Le = le(v.counterbore, ["diameter", "depth"], "counterbore"), Be = j(Le.diameter), nt = j(Le.depth);
              Be > G && nt > 0 || S(h("A kernelCAD counterbore must be wider than its hole")), be.counterbore = { diameter: Be, depth: nt };
            }
            if (v.countersink !== void 0) {
              const Le = le(v.countersink, ["diameter", "angleDeg"], "countersink"), Be = j(Le.diameter), nt = Math.tan(j(Le.angleDeg ?? 90) * Math.PI / 360);
              Be > G && nt > 0 || S(h("A kernelCAD countersink must be wider than its hole")), be.countersink = { diameter: Be, slope: nt };
            }
            if (v.drillPoint !== void 0 && v.drillPoint !== !1) {
              ie === void 0 && S(h("A kernelCAD drill point needs a numeric depth"));
              const Le = v.drillPoint === !0 ? q() : le(v.drillPoint, ["angleDeg"], "drillPoint");
              be.tip = G / 2 / Math.tan(j(Le.angleDeg ?? 118) * Math.PI / 360);
            }
            if (er(M, x, l[0], !!C && v.at === void 0 && v.upToFace === void 0)) {
              const Le = v.at === void 0 ? void 0 : I(v.at) ? (() => {
                const Be = le(v.at, ["angleDeg", "z"], "hole at");
                return { angle: j(Be.angleDeg), z: j(Be.z) };
              })() : J(v.at);
              return Os(M, { face: Dt(l[0], x), owners: T, hole: be, ...Le ? { at: Le } : { positions: V }, ...ie !== void 0 ? { depth: ie } : {}, ...v.upToFace === void 0 ? {} : { upTo: Dt(v.upToFace, x) } });
            }
            const { frame: de, n: ke, sign: Ce, ua: je, va: Oe } = C, qe = de.max[ke] - de.min[ke], Ue = ie ?? qe, Ke = Math.min(Ue, qe), We = af(be, Ke, 1, Ue >= qe ? 1 : 0), $e = [0, 0, 0];
            $e[ke] = -Ce;
            const Ae = V.flatMap(([Le, Be]) => {
              const nt = [0, 0, 0];
              nt[je] = (de.min[je] + de.max[je]) / 2 + Le, nt[Oe] = (de.min[Oe] + de.max[Oe]) / 2 + Be, nt[ke] = Ce > 0 ? de.max[ke] : de.min[ke], (nt[je] < de.min[je] || nt[je] > de.max[je] || nt[Oe] < de.min[Oe] || nt[Oe] > de.max[Oe]) && S(h("kernelCAD hole centre lies off its face"));
              const Bt = We.map((Yt) => `move(${tt(nt)}, ${kr(ke, Ce, Yt)})`);
              return f.push({ origin: Bt[0], labels: cf(be, T, nt, $e, Ke, Ue >= qe) }), Bt;
            }), Re = [...M.op?.kind === "subtract" ? M.op.items : [M.source], ...Ae];
            return se(`subtract(${Re.join(", ")})`, M.color, { kind: "subtract", items: Re }, de);
          }
          case "Shape.cutout":
          case "Shape.pad": {
            const x = A === "Shape.pad", C = A.slice(6), E = l[0], v = le(l[1], ["face", "depth", "name", "enabled", "upToFace"], C);
            if (!(E instanceof ot))
              return w(`${C} of something other than a closed profile`);
            const L = x ? [] : [`cutout${++k.cutout}`, ...typeof v.name == "string" ? [v.name] : []];
            if (v.enabled === !1)
              return M;
            if (v.enabled !== void 0 && v.enabled !== !0)
              return w(`${C} option enabled`);
            const T = Mr(M, v.face), V = !x && v.upToFace === void 0 && (v.depth === void 0 || v.depth === "through"), G = V || v.upToFace !== void 0 ? void 0 : j(v.depth);
            if (G !== void 0 && !(G > 0) && S(h("Expected a positive kernelCAD hole depth")), er(M, C, v.face, !!T && v.upToFace === void 0))
              return Os(M, { face: Dt(v.face, C), owners: L, profile: O(E), outlines: E.expression ? [] : E.contours, ...x ? { pad: x } : {}, ...G !== void 0 ? { depth: G } : {}, ...v.upToFace === void 0 ? {} : { upTo: Dt(v.upToFace, C) } });
            const { frame: Z, n: ie, sign: be, ua: de, va: ke } = T, Ce = Z.max[ie] - Z.min[ie], je = G ?? Ce + 1, Oe = [0, 0, 0];
            Oe[de] = (Z.min[de] + Z.max[de]) / 2, Oe[ke] = (Z.min[ke] + Z.max[ke]) / 2, Oe[ie] = be > 0 ? Z.max[ie] : Z.min[ie];
            const qe = `extrudeProfile(${Me(je + (x ? 0.01 : 1))}, ${O(E)})`, Ue = `move(${tt(Oe)}, ${kr(ie, be, `move(${tt([0, 0, x ? -0.01 : -je])}, ${qe})`)})`;
            if (x)
              return se(`union(${[...M.op?.kind === "union" ? M.op.items : [M.source], Ue].join(", ")})`, M.color);
            const Ke = [0, 0, 0];
            Ke[ie] = be;
            const { u: We } = uf(Ke), $e = [Ke[1] * We[2] - Ke[2] * We[1], Ke[2] * We[0] - Ke[0] * We[2], Ke[0] * We[1] - Ke[1] * We[0]];
            E.expression || f.push({ origin: Ue, labels: lf(L, E.contours, Oe, We, $e, Ke.map((Re) => -Re), Math.min(je, Ce), je >= Ce) });
            const Ae = [...M.op?.kind === "subtract" ? M.op.items : [M.source], Ue];
            return se(`subtract(${Ae.join(", ")})`, M.color, { kind: "subtract", items: Ae }, Z);
          }
          case "Shape.fillet":
          case "Shape.chamfer":
          case "Shape.shell":
          case "Shape.draft":
            return n.features ? Mc(M, A.slice(6), l) : w(A.replace("Shape.", "shape."));
          case "Shape.bend":
            return n.features ? $c(M, l) : w("shape.bend");
          case "Shape.flattenPattern":
            return w("shape.flattenPattern (leave it out: sheetmetal flat unfolds the converted part)");
          case "Shape.finish": {
            const x = I(l[1]) ? l[1] : q();
            return a.add(h`Ignored kernelCAD metadata ${A.slice(6)}()`), typeof x.color == "string" ? se(M.source, x.color, M.op, M.frame) : M;
          }
          case "Shape.mirror":
            return se(`union(${M.source}, ${At(M, Ze(l[0], "mirror"))})`, M.color);
          case "Shape.reflect":
            return se(At(M, Ze(l[0], "reflect")), M.color);
          case "Shape.patternLinear":
          case "Shape.patternGrid":
          case "Shape.patternCircular": {
            const x = [], C = (L) => x.push(L.every((T) => T === 0) ? M.source : `move(${tt(L)}, ${M.source})`), E = (L) => {
              const T = j(L);
              return (!Number.isInteger(T) || T < 1) && S(h("Expected a whole kernelCAD pattern count")), T;
            }, v = (L) => {
              const T = le(L, ["count", "direction", "spacing"], "pattern"), V = J(T.direction), G = j(T.spacing);
              return { n: E(T.count), step: V.map((Z) => Z * G) };
            };
            if (A === "Shape.patternLinear") {
              const { n: L, step: T } = v(l[0]);
              for (let V = 0; V < L; V++)
                C(T.map((G) => G * V));
            } else if (A === "Shape.patternGrid") {
              const L = le(l[0], ["x", "y"], "patternGrid"), T = v(L.x), V = v(L.y);
              for (let G = 0; G < T.n; G++)
                for (let Z = 0; Z < V.n; Z++)
                  C(T.step.map((ie, be) => ie * G + V.step[be] * Z));
            } else {
              const L = le(l[0], ["count", "axis", "angleDeg", "pivot"], "patternCircular"), T = E(L.count), V = { X: [1, 0, 0], Y: [0, 1, 0], Z: [0, 0, 1], "-X": [-1, 0, 0], "-Y": [0, -1, 0], "-Z": [0, 0, -1] }, G = typeof L.axis == "string" ? V[L.axis] ?? w("pattern axis") : J(L.axis), Z = j(L.angleDeg ?? 360);
              for (let ie = 0; ie < T; ie++)
                x.push(ie ? me(M, G, Z / T * ie, L.pivot).source : M.source);
            }
            return x.length === 1 ? M : se(`union(${x.join(", ")})`, M.color, { kind: "union", items: x });
          }
          // The half space of a plane as a block far larger than any part within the CAD Script limits.
          case "Shape.splitByPlane": {
            const x = J(l[0]), C = Math.hypot(...x), E = j(l[1]);
            C < 1e-12 && S(h("Transform axis must be nonzero"));
            const v = x.map((G) => G / C), L = 2e4, T = se(`move([0, 0, ${L / 2}], box(${L}, ${L}, ${L}))`), V = `move(${tt(v.map((G) => G * E / C))}, ${lt(new st("Shape.alongAxis", T), [v]).source})`;
            return [se(`intersect(${M.source}, ${V})`, M.color), se(`subtract(${M.source}, ${V})`, M.color)];
          }
          case "Shape.split": {
            const x = pe(l[0]), C = le(l[1], ["keep"], "split");
            return C.keep === "intersection" ? se(`intersect(${M.source}, ${x.source})`, M.color) : C.keep === "a_only" ? se(`subtract(${M.source}, ${x.source})`, M.color) : C.keep === "b_only" ? se(`subtract(${x.source}, ${M.source})`, x.color) : w("shape.split that keeps all parts");
          }
          case "Shape.recenter": {
            const x = le(l[0], ["x", "y", "z"], "recenter"), C = Qn(M, "shape.recenter");
            return lt(new st("Shape.translate", M), ["x", "y", "z"].map((E, v) => x[E] === !1 ? 0 : -(C.min[v] + C.max[v]) / 2));
          }
          case "Shape.seatOnFloor": {
            const x = le(l[0], ["center"], "seatOnFloor"), C = Qn(M, "shape.seatOnFloor"), E = x.center !== !1;
            return lt(new st("Shape.translate", M), [E ? -(C.min[0] + C.max[0]) / 2 : 0, E ? -(C.min[1] + C.max[1]) / 2 : 0, -C.min[2]]);
          }
          case "Shape.boundingBox": {
            if (le(l[0], ["exact"], "boundingBox").exact !== !0)
              return w("shape.boundingBox without { exact: true } (padded kernel bounds)");
            if (vn.test(M.source))
              return w("shape.boundingBox after a fillet, chamfer, shell or draft");
            let C;
            try {
              C = Qt({ version: pr, language: "brickwright-cad-script", parameters: {}, source: Br(M.source) }).shape;
            } catch {
              return w("shape.boundingBox of a part over the CAD Script limits");
            }
            const E = Ao(C), v = (V, G, Z) => V === void 0 ? new Sn(G, Z) : Number(Me(V)), L = (V) => E.min.map((G, Z) => G === void 0 || E.max[Z] === void 0 ? new Sn(-1 / 0, 1 / 0) : Number(Me(V(G, E.max[Z])))), T = q();
            return T.min = E.min.map((V, G) => v(V, E.limit.min[G], 1 / 0)), T.max = E.max.map((V, G) => v(V, -1 / 0, E.limit.max[G])), T.size = L((V, G) => G - V), T.center = L((V, G) => (V + G) / 2), T;
          }
          case "Shape.name":
          case "Shape.label":
          case "Shape.material":
          case "Shape.tag":
          case "Shape.datum":
          case "Shape.tolerance":
          case "Shape.dimension":
            return a.add(h`Ignored kernelCAD metadata ${A.slice(6)}()`), M;
        }
        return w(A.replace("Shape.", "shape."));
      }
      const X = (x, C) => {
        const E = /^(?:@kc\[[^/\]]+\/face\/)?(top|bottom|front|back|left|right|center)\]?$/i.exec(x.trim());
        if (!E || vn.test(C.source))
          return;
        let v;
        try {
          v = Qt({ version: pr, language: "brickwright-cad-script", parameters: {}, source: Br(C.source) }).shape;
        } catch {
          return;
        }
        const L = Ao(v);
        if (L.min.some((be) => be === void 0) || L.max.some((be) => be === void 0))
          return;
        const T = L.min, V = L.max, G = (T[0] + V[0]) / 2, Z = (T[1] + V[1]) / 2, ie = (T[2] + V[2]) / 2;
        switch (E[1].toLowerCase()) {
          case "top":
            return { origin: [G, Z, V[2]], axis: [0, 0, 1] };
          case "bottom":
            return { origin: [G, Z, T[2]], axis: [0, 0, -1] };
          case "front":
            return { origin: [G, T[1], ie], axis: [0, -1, 0] };
          case "back":
            return { origin: [G, V[1], ie], axis: [0, 1, 0] };
          case "left":
            return { origin: [T[0], Z, ie], axis: [-1, 0, 0] };
          case "right":
            return { origin: [V[0], Z, ie], axis: [1, 0, 0] };
          case "center":
            return { origin: [G, Z, ie], axis: [0, 0, 1] };
        }
      }, ce = (x, C) => {
        if (!I(x))
          return w("connector definition");
        const E = x.origin;
        let v, L = [0, 0, 1];
        if (Array.isArray(E))
          v = J(E);
        else if (I(E) && E.kind === "vec3")
          v = J(E.value);
        else if (typeof E == "string" || I(E) && E.kind === "topology") {
          const G = typeof E == "string" ? E : typeof E.ref == "string" ? E.ref : typeof E.id == "string" ? E.id : "", Z = G ? X(G, C) : void 0;
          if (!Z)
            return w("topology connector origin");
          v = Z.origin, L = Z.axis;
        } else
          v = [0, 0, 0];
        const T = x.axis ?? x.normal, V = T !== void 0 ? J(T) : L;
        return { origin: v, axis: V };
      };
      if (M instanceof Fr) {
        if (A === "PartRef.connector") {
          const x = l[0];
          if (typeof x != "string")
            return w("connector name");
          if (l.length >= 2 && l[1] !== void 0)
            return M.entry.connectors.set(x, ce(l[1], M.entry.rawShape)), M;
          const C = M.entry.connectors.get(x);
          if (!C)
            return S(h`Unknown connector “${x}” on part “${M.entry.name}”`);
          const E = [M.entry.at[0] + C.origin[0], M.entry.at[1] + C.origin[1], M.entry.at[2] + C.origin[2]];
          return new Bn(M.assembly, M.entry.name, x, E, C.axis);
        }
        return ["PartRef.part", "PartRef.model", "PartRef.mate", "PartRef.connect", "PartRef.place", "PartRef.coupleMates"].includes(A) ? lt(new st(`Assembly.${A.slice(8)}`, M.assembly), l) : w(A.replace("PartRef.", "part."));
      }
      if (M instanceof cr) {
        switch (A) {
          case "Assembly.part": {
            const x = l[0];
            if (typeof x != "string")
              return w("part name");
            const C = l[1] instanceof lr ? lt(l[1], []) : l[1];
            if (C instanceof cr)
              return w("nested assembly");
            const E = pe(C), v = I(l[2]) ? l[2] : void 0, L = /* @__PURE__ */ new Map();
            if (v && I(v.connectors))
              for (const [Z, ie] of Object.entries(v.connectors))
                L.set(Z, ce(ie, E));
            let T = [0, 0, 0], V;
            if (v && v.connect !== void 0) {
              if (v.at !== void 0)
                return S(h("assembly.part cannot combine at and connect"));
              if (!I(v.connect) || typeof v.connect.connector != "string" || !(v.connect.to instanceof Bn))
                return w("assembly part option connect");
              const Z = v.connect.to;
              if (Z.assembly !== M)
                return S(h("Connected parts must belong to the same assembly"));
              const ie = L.get(v.connect.connector);
              if (!ie)
                return S(h`Unknown connector “${v.connect.connector}” on part “${x}”`);
              T = [Z.worldOrigin[0] - ie.origin[0], Z.worldOrigin[1] - ie.origin[1], Z.worldOrigin[2] - ie.origin[2]], V = Z.partName;
              const be = typeof v.connect.name == "string" ? v.connect.name : `${Z.partName}.${Z.connector}-${x}.${v.connect.connector}`;
              M.connections.push({ name: be, partA: Z.partName, partB: x, anchor: Z.worldOrigin, axis: Z.axis });
            } else v && v.at !== void 0 && (T = J(v.at));
            const G = { name: x, rawShape: E, shape: E, at: T, connectors: L, ...V ? { connectParent: V } : {} };
            return M.parts.push(G), new Fr(M, G);
          }
          case "Assembly.model":
            return M;
          case "Assembly.connect": {
            const x = typeof l[0] == "string" ? l[0] : "connect", C = l[1], E = l[2];
            return !(C instanceof Bn) || !(E instanceof Bn) ? w("assembly.connect") : C.assembly !== M || E.assembly !== M ? S(h("Connected parts must belong to the same assembly")) : (M.connections.some((L) => L.partA === C.partName && L.partB === E.partName || L.partA === E.partName && L.partB === C.partName) || M.connections.push({ name: x, partA: C.partName, partB: E.partName, anchor: C.worldOrigin, axis: C.axis }), M);
          }
          case "Assembly.connector":
            return a.add(h`Ignored kernelCAD assembly ${A.slice(9)}(); parts keep their authored placement`), M;
          case "Assembly.mate": {
            const x = (Z) => {
              if (Z instanceof Bn)
                return { part: Z.partName, conn: Z.connector };
              if (typeof Z == "string") {
                const ie = Z.indexOf(".");
                if (ie > 0 && ie < Z.length - 1)
                  return { part: Z.slice(0, ie), conn: Z.slice(ie + 1) };
              }
            }, C = typeof l[0] == "string" ? l[0] : "mate", E = x(l[1]), v = x(l[2]), L = typeof l[3] == "string" ? l[3] : "fastened", T = l.find(I), V = E ? M.parts.find((Z) => Z.name === E.part) : void 0, G = v ? M.parts.find((Z) => Z.name === v.part) : void 0;
            if (V && G && E && v && V.connectors.has(E.conn) && G.connectors.has(v.conn)) {
              if (!["fastened", "planar", "revolute", "prismatic", "cylindrical", "pin_slot", "ball"].includes(L))
                return w(`assembly.mate kind ${L}`);
              const ie = T?.pose === void 0 ? void 0 : Array.isArray(T.pose) ? J(T.pose) : j(T.pose), be = T?.limitsDeg !== void 0 && Array.isArray(T.limitsDeg) && T.limitsDeg.length === 2 ? [j(T.limitsDeg[0]), j(T.limitsDeg[1])] : void 0, de = T?.limitsMm !== void 0 && Array.isArray(T.limitsMm) && T.limitsMm.length === 2 ? [j(T.limitsMm[0]), j(T.limitsMm[1])] : void 0;
              return M.mates.push({ name: C, partA: V.name, connA: E.conn, partB: G.name, connB: v.conn, kind: L, ...ie !== void 0 ? { pose: ie } : {}, ...be ? { limitsDeg: be } : {}, ...de ? { limitsMm: de } : {} }), M;
            }
            return T && T.pose !== void 0 && j(T.pose) !== 0 ? w("assembly.mate with a nonzero pose") : (a.add(h`Ignored kernelCAD assembly mate(); parts keep their authored placement`), M);
          }
          case "Assembly.coupleMates":
            return a.add(h`Ignored kernelCAD assembly ${A.slice(9)}(); parts keep their authored placement`), M;
          case "Assembly.place":
            return a.add(h`Ignored kernelCAD assembly ${A.slice(9)}(); parts keep their authored placement`), M;
        }
        return w(A.replace("Assembly.", "assembly."));
      }
      if (Array.isArray(M)) {
        const x = M, C = l[0];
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
      if (typeof M == "string") {
        const x = M;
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
        return j(M).toFixed(l[0] === void 0 ? 0 : j(l[0]));
      if (typeof M == "number" && A.startsWith("number.")) {
        const x = M, C = () => j(l[0]);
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
      if (M instanceof jo && A === "pattern.test") {
        const x = String(l[0]);
        return x.length > 256 ? w("long regular-expression subject") : M.regex.test(x);
      }
      if (M instanceof Oo) {
        const x = M.map, C = (E) => typeof E != "string" && typeof E != "number" ? w("Map key") : E;
        switch (A) {
          case "map.get":
            return x.get(C(l[0]));
          case "map.has":
            return x.has(C(l[0]));
          case "map.set":
            return x.size >= et.arrayItems && S(h("kernelCAD array limit exceeded"), void 0, "resource-limit"), x.set(C(l[0]), l[1]), M;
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
  const fo = ae(N.body, d), Ts = typeof m?.license == "string" ? m.license : n.ownWork ? "" : "CC-BY-4.0", Pn = (u) => typeof u == "string" && u.trim() ? u : void 0, ho = Ts ? ms(Ts, Pn(m?.title) ?? Pn(m?.name) ?? h("kernelCAD script"), n) : void 0, vc = N.body.at(-1), Et = fo instanceof To ? fo.value : !fo && vc?.type === "ExpressionStatement" && i instanceof sn ? i : void 0, Sc = Array.isArray(Et) && Et.length && Et.every((u) => u instanceof sn) ? Et.map((u, l) => ({ name: `part ${l + 1}`, shape: u })) : I(Et) && Object.keys(Et).length && Object.values(Et).every((u) => u instanceof sn) ? Object.entries(Et).map(([u, l]) => ({ name: u, shape: l })) : void 0;
  let po;
  const Ns = (u) => {
    const l = vf(u.parts, u.mates, u.connections, (A) => w(`closed mate loop ${A}`));
    return l.joints.length && (po = l.joints), u.parts.map((A) => {
      const M = l.transforms.get(A.name);
      if (!M)
        return { name: A.name, shape: A.rawShape };
      const X = kf(M.R);
      let ce = X ? me(A.rawShape, X.axis, X.deg) : A.rawShape;
      return Math.hypot(M.t[0], M.t[1], M.t[2]) > 1e-12 && (ce = lt(new st("Shape.translate", ce), [M.t])), { name: A.name, shape: ce };
    });
  }, Ps = Sc ?? (Et instanceof cr ? Ns(Et) : Et instanceof Fr ? Ns(Et.assembly) : Et instanceof sn ? [{ name: typeof m?.name == "string" ? m.name : "model", shape: Et }] : S(h("kernelCAD source must return a shape or an assembly model"))), mo = [], go = [], Rs = [], yo = Ps.some((u) => vn.test(u.shape.source));
  for (const u of Ps) {
    if (yo && Rs.push({ name: u.name, ...u.shape.color ? { color: u.shape.color } : {}, expression: u.shape.source }), vn.test(u.shape.source))
      continue;
    const l = { version: pr, language: "brickwright-cad-script", parameters: {}, source: Br(u.shape.source) };
    try {
      Qt(l).usesLoft || (l.version = 1), mo.push({ name: u.name, ...u.shape.color ? { color: u.shape.color } : {}, program: l });
    } catch (A) {
      go.push({ name: u.name, reason: A instanceof Error ? A.message : String(A) });
    }
  }
  !mo.length && !yo && S(h`No kernelCAD part fits the CAD Script limits: ${go[0]?.reason ?? ""}`, void 0, "resource-limit");
  const Rn = (u) => typeof u == "string" ? u : void 0;
  return { ...Rn(m?.name) ? { name: Rn(m?.name) } : {}, ...Rn(m?.title) ? { title: Rn(m?.title) } : {}, ...Rn(m?.description) ? { description: Rn(m?.description) } : {}, license: ho?.id ?? "", ...ho ? { terms: ho } : {}, ...Pn(m?.author) ? { author: Pn(m?.author) } : {}, .../^https:\/\/\S+$/.test(Pn(m?.source) ?? "") ? { sourceUrl: Pn(m?.source) } : {}, parts: mo, skippedParts: go, warnings: [...a], parameters: { ...y }, ...po ? { joints: po } : {}, ...yo ? { features: c, featureParts: Rs, labels: { births: f, aliases: b, ids: g } } : {} };
}
const Af = (e) => typeof e == "string" && /^#[0-9a-fA-F]{6}$/.test(e);
function Ef(e, t, n = {}) {
  const o = {}, r = new Map(e.params.map((i) => [i.name, i])), s = (i, a) => {
    const c = r.get(i);
    c && (c.type === "number" && typeof a == "number" && Number.isFinite(a) ? o[i] = Math.min(c.max, Math.max(c.min, a)) : c.type === "color" && Af(a) ? o[i] = a.toLowerCase() : (c.type === "choice" && typeof a == "string" && c.choices.includes(a) || c.type === "boolean" && typeof a == "boolean") && (o[i] = a));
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
async function Cf(e, t) {
  if (await Zn(new TextEncoder().encode(e.script)) !== e.scriptSha256)
    throw new Error(h("Model catalog file does not match its SHA-256"));
  const n = Sf(e.script, t);
  if (n.license !== "CC0-1.0")
    throw new Error(h`kernelCAD content licence ${n.license} is not accepted; only CC0-1.0 and MIT models can be imported`);
  return n;
}
function If(e, t, n) {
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
const Bi = "#76b7ce", zi = (e) => {
  if (!e)
    return Bi;
  const t = /^#([0-9a-f])([0-9a-f])([0-9a-f])$/i.exec(e);
  return t ? `#${t[1]}${t[1]}${t[2]}${t[2]}${t[3]}${t[3]}`.toLowerCase() : /^#[0-9a-f]{6}$/i.test(e) ? e.toLowerCase() : Bi;
};
function jf(e, t, n = {}) {
  const o = ve(), r = {}, s = [];
  if (e.features && !n.built)
    throw new Error(h("This kernelCAD script uses fillets, chamfers, shells or drafts, which need the exact kernel."));
  let i = n.provenance ? n.provenance.asset.licence.review === "declared" ? xr : 5 : 4;
  const a = (g) => {
    g.version === 2 && (i = Math.max(i, 42)), Ra(g) && (i = Math.max(i, 43)), La(g) && (i = Math.max(i, 46));
  }, c = (g, k) => k === 1 ? t : `${t} · ${g}`, f = /* @__PURE__ */ new Map();
  for (const g of n.built ?? []) {
    i = Math.max(i, wa, ...Object.values(g.nodes).some((k) => k.kind === "exact-feature" && Ul(k.edges)) ? [qo] : [], ...Object.values(g.nodes).some((k) => k.kind === "exact-feature" && Ma(k)) || ia({ nodes: g.nodes }) ? [Qr] : [], ...Object.values(g.nodes).some((k) => k.kind === "exact-feature" && xa(k)) ? [ba] : []);
    for (const [k, S] of Object.entries(g.nodes)) {
      const w = k === g.root, _ = { ...S, ...w ? { name: c(g.name, n.built.length), color: zi(g.color) } : {}, ...n.provenance ? { provenance: [o] } : {} };
      _.kind === "code" && a(_.program), r[k] = _;
    }
    s.push(g.root), f.set(g.name, g.root);
  }
  for (const g of n.built ? [] : e.parts) {
    const k = ve(), S = n.header ? { ...g.program, source: `${n.header}${g.program.source}` } : g.program;
    a(S), r[k] = { id: k, kind: "code", program: S, name: c(g.name, e.parts.length), color: zi(g.color), transform: at(), ...n.provenance ? { provenance: [o] } : {} }, s.push(k), f.set(g.name, k);
  }
  const b = [];
  for (const g of e.joints ?? []) {
    const k = f.get(g.partA), S = f.get(g.partB);
    !k || !S || k === S || b.push({ id: ve(), kind: g.kind, bodyA: k, bodyB: S, anchorA: [...g.anchor], anchorB: [...g.anchor], axisA: [...g.axis], axisB: [...g.axis], ...g.limits ? { limits: [...g.limits] } : {} });
  }
  return b.length && (i = Math.max(i, b.some((g) => g.kind === "slider" || g.kind === "pivot") ? 8 : 6)), {
    format: "brickwright-cad",
    id: ve(),
    version: i,
    title: t,
    units: "mm",
    roots: s,
    nodes: r,
    ...b.length ? { joints: b } : {},
    ...n.provenance ? { provenance: { version: 1, records: [{ id: o, ...n.provenance }] } } : {}
  };
}
const nc = 8 * 1024 * 1024, zr = (e) => !!e && typeof e == "object" && !Array.isArray(e);
function Of(e, t, n = {}) {
  const o = (S) => new Error(h`The credits in this 3MF (Metadata/attribution.json) are damaged: ${S}. Nothing was imported, so that no credit is lost.`);
  if (e.byteLength > nc)
    throw o(h("too large"));
  let r;
  try {
    r = JSON.parse(new TextDecoder("utf-8", { fatal: !0 }).decode(e));
  } catch {
    throw o(h("not readable JSON"));
  }
  if (!zr(r) || r.format !== "brickwright-model-attribution")
    return;
  if (r.version !== 1 || !Array.isArray(r.records) || !r.records.length || r.records.length > 1e3)
    throw o(h("unknown version or no records"));
  let s;
  try {
    const S = r.records.map((w) => zr(w) ? w.id : void 0);
    Vl({ version: xr, nodes: { body: { provenance: S } }, provenance: { version: 1, records: r.records } }), s = structuredClone(r.records);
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
  const a = new Set(s.map((S) => S.id)), c = [...a], f = zr(r.output) ? r.output : {}, b = f.sha256 !== t, g = /* @__PURE__ */ new Map();
  let k = !b && Array.isArray(r.objects);
  if (k)
    for (const S of r.objects) {
      if (!zr(S) || !Number.isSafeInteger(S.object) || !Array.isArray(S.provenanceIds) || !S.provenanceIds.every((w) => typeof w == "string" && a.has(w))) {
        k = !1;
        break;
      }
      g.set(String(S.object), [...new Set(S.provenanceIds)]);
    }
  return { records: s, changed: b, recordsOf: (S) => k ? g.get(S) ?? c : c };
}
function Df(e) {
  e = e.filter((s) => !s.reference && !s.hole);
  const t = e.reduce((s, i) => s + i.indices.length / 3, 0);
  if (!t)
    throw new Error(h("The design has no solid triangles to export"));
  const n = new Uint8Array(84 + t * 50), o = new DataView(n.buffer);
  n.set(new TextEncoder().encode("Brickwright CAD | millimetres")), o.setUint32(80, t, !0);
  let r = 84;
  for (const s of e)
    for (let i = 0; i < s.indices.length; i += 3) {
      const a = [0, 1, 2].map((k) => Array.from(s.positions.subarray(s.indices[i + k] * 3, s.indices[i + k] * 3 + 3))), c = a[1].map((k, S) => k - a[0][S]), f = a[2].map((k, S) => k - a[0][S]), b = [c[1] * f[2] - c[2] * f[1], c[2] * f[0] - c[0] * f[2], c[0] * f[1] - c[1] * f[0]], g = Math.hypot(...b) || 1;
      [...b.map((k) => k / g), ...a.flat()].forEach((k, S) => o.setFloat32(r + S * 4, k, !0)), r += 50;
    }
  return n;
}
function rc(e) {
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
  const r = oc(n);
  return { positions: n, indices: Array.from({ length: n.length / 3 }, (s, i) => i), ...r ? { reoriented: r } : {} };
}
function oc(e) {
  const t = e.length / 9, n = (D) => `${e[3 * D]},${e[3 * D + 1]},${e[3 * D + 2]}`, o = /* @__PURE__ */ new Map(), r = (D) => {
    const N = n(D);
    let K = o.get(N);
    return K === void 0 && (K = o.size, o.set(N, K)), K;
  }, s = Array.from({ length: t }, (D, N) => [r(3 * N), r(3 * N + 1), r(3 * N + 2)]), i = Array.from({ length: o.size }, (D, N) => N), a = (D) => {
    for (; i[D] !== D; )
      D = i[D] = i[i[D]];
    return D;
  };
  for (const [D, N, K] of s)
    i[a(N)] = a(D), i[a(K)] = a(D);
  const c = /* @__PURE__ */ new Map();
  if (s.forEach(([D], N) => {
    const K = a(D), q = c.get(K);
    q ? q.push(N) : c.set(K, [N]);
  }), c.size < 2)
    return 0;
  const f = (D, N) => [e[9 * D + 3 * N], e[9 * D + 3 * N + 1], e[9 * D + 3 * N + 2]], b = (D) => {
    const N = /* @__PURE__ */ new Map();
    for (const K of D)
      for (let q = 0; q < 3; q++) {
        const I = s[K][q], j = s[K][(q + 1) % 3], ne = I < j ? `${I}|${j}` : `${j}|${I}`;
        N.set(ne, (N.get(ne) ?? 0) + 1);
      }
    return [...N.values()].every((K) => K === 2);
  }, g = (D) => {
    let N = 0;
    for (const K of D) {
      const [q, I, j] = [0, 1, 2].map((ne) => f(K, ne));
      N += q[0] * (I[1] * j[2] - I[2] * j[1]) - q[1] * (I[0] * j[2] - I[2] * j[0]) + q[2] * (I[0] * j[1] - I[1] * j[0]);
    }
    return N / 6;
  }, k = [0.8017837, 0.5345225, 0.2672612], S = (D, N) => {
    let K = 0;
    for (const q of N) {
      const [I, j, ne] = [0, 1, 2].map((p) => f(q, p)), ue = [j[0] - I[0], j[1] - I[1], j[2] - I[2]], H = [ne[0] - I[0], ne[1] - I[1], ne[2] - I[2]], U = [k[1] * H[2] - k[2] * H[1], k[2] * H[0] - k[0] * H[2], k[0] * H[1] - k[1] * H[0]], J = ue[0] * U[0] + ue[1] * U[1] + ue[2] * U[2];
      if (Math.abs(J) < 1e-12)
        continue;
      const oe = [D[0] - I[0], D[1] - I[1], D[2] - I[2]], se = (oe[0] * U[0] + oe[1] * U[1] + oe[2] * U[2]) / J;
      if (se < 0 || se > 1)
        continue;
      const pe = [oe[1] * ue[2] - oe[2] * ue[1], oe[2] * ue[0] - oe[0] * ue[2], oe[0] * ue[1] - oe[1] * ue[0]], le = (k[0] * pe[0] + k[1] * pe[1] + k[2] * pe[2]) / J;
      le < 0 || se + le > 1 || (H[0] * pe[0] + H[1] * pe[1] + H[2] * pe[2]) / J > 1e-9 && K++;
    }
    return K % 2 === 1;
  }, w = [...c.values()].filter(b);
  let _ = 0;
  for (const D of w) {
    const N = f(D[0], 0), K = w.filter((q) => q !== D && S(N, q)).length;
    if (g(D) > 0 != (K % 2 === 0)) {
      for (const q of D)
        for (let I = 0; I < 3; I++) {
          const j = 9 * q + 3 + I, ne = 9 * q + 6 + I;
          [e[j], e[ne]] = [e[ne], e[j]];
        }
      _++;
    }
  }
  return _;
}
const Ui = (e) => e.replace(/[<>&"']/g, (t) => ({ "<": "&lt;", ">": "&gt;", "&": "&amp;", '"': "&quot;", "'": "&apos;" })[t]), Vi = (e) => /^#[0-9a-f]{6}$/i.test(e) ? e.toUpperCase() : "#CCCCCC";
function sc(e, t = []) {
  if (e = e.filter((i) => !i.reference && !i.hole && i.indices.length > 0), !e.some((i) => i.indices.length))
    throw new Error(h("The design has no solid triangles to export"));
  const n = [...new Set(e.map((i) => Vi(i.color)))], r = `<basematerials id="1">${n.map((i) => `<base name="${i}" displaycolor="${i}"/>`).join("")}</basematerials>` + e.map((i, a) => `<object id="${a + 2}" type="model" name="${Ui(i.name)}" pid="1" pindex="${n.indexOf(Vi(i.color))}"><mesh><vertices>${Array.from({ length: i.positions.length / 3 }, (c, f) => `<vertex x="${i.positions[f * 3]}" y="${i.positions[f * 3 + 1]}" z="${i.positions[f * 3 + 2]}"/>`).join("")}</vertices><triangles>${Array.from({ length: i.indices.length / 3 }, (c, f) => `<triangle v1="${i.indices[f * 3]}" v2="${i.indices[f * 3 + 1]}" v3="${i.indices[f * 3 + 2]}"/>`).join("")}</triangles></mesh></object>`).join(""), s = `<?xml version="1.0" encoding="UTF-8"?><model unit="millimeter" xml:lang="en-US" xmlns="http://schemas.microsoft.com/3dmanufacturing/core/2015/02">${t.map(([i, a]) => `<metadata name="${i}">${Ui(a)}</metadata>`).join("")}<resources>${r}</resources><build>${e.map((i, a) => `<item objectid="${a + 2}"/>`).join("")}</build></model>`;
  return tn(s);
}
const os = '<?xml version="1.0"?>', ss = "http://schemas.openxmlformats.org/package/2006/relationships";
function ic(e, t = "", n = {}) {
  return io({ "[Content_Types].xml": tn(`${os}<Types xmlns="http://schemas.openxmlformats.org/package/2006/content-types"><Default Extension="rels" ContentType="application/vnd.openxmlformats-package.relationships+xml"/><Default Extension="model" ContentType="application/vnd.ms-package.3dmanufacturing-3dmodel+xml"/>${t}</Types>`), "_rels/.rels": tn(`${os}<Relationships xmlns="${ss}"><Relationship Target="/3D/3dmodel.model" Id="rel0" Type="http://schemas.microsoft.com/3dmanufacturing/2013/01/3dmodel"/></Relationships>`), "3D/3dmodel.model": e, ...n });
}
function ih(e) {
  return ic(sc(e));
}
const is = Object.freeze({ credits: "Metadata/credits.txt", manifest: "Metadata/attribution.json" });
async function ah(e, t, n, o) {
  const r = [...new Set(n.records.map((k) => k.asset.author))].join("; "), s = [...new Set(n.records.map((k) => k.asset.licence.spdx))].join(", "), i = sc(t, [
    ["Title", e.title],
    ["Application", "CrispCAD"],
    ["Copyright", `Contains sources by: ${r}`],
    ["LicenseTerms", `Contains sources under ${s}. Full credits, licences and changes: ${is.credits} in this package.`]
  ]), a = await Wa(e, { filename: "3dmodel.model", format: "3mf", bytes: i, modificationNotes: o, rootIds: n.rootIds });
  a.objects = t.filter((k) => !k.reference && !k.hole && k.indices.length > 0).map((k, S) => ({ object: S + 2, provenanceIds: Jl(e, [k.id]).map((w) => w.id) }));
  const c = `${ss}/mustpreserve`, { credits: f, manifest: b } = is, g = ic(i, '<Default Extension="txt" ContentType="text/plain"/><Default Extension="json" ContentType="application/json"/>', {
    "3D/_rels/3dmodel.model.rels": tn(`${os}<Relationships xmlns="${ss}"><Relationship Target="/${f}" Id="credits" Type="${c}"/><Relationship Target="/${b}" Id="attribution" Type="${c}"/></Relationships>`),
    [f]: tn(Fu(a)),
    [b]: tn(JSON.stringify(a, null, 2))
  });
  if (g.byteLength > 64 * 1024 * 1024)
    throw new Error(h("The 3MF with its attribution exceeds 64 MiB; no export was delivered."));
  return { bytes: g, sidecar: a };
}
async function ch(e, t, n, o) {
  const r = Df(t), s = await Wa(e, { filename: n, format: "stl", bytes: r, modificationNotes: o }), i = tn(JSON.stringify(s, null, 2));
  if (r.byteLength + i.byteLength > 64 * 1024 * 1024)
    throw new Error(h("STL and attribution exceed 64 MiB; no export was delivered."));
  const a = io({ [n]: r, [`${n}.attribution.json`]: i });
  if (a.byteLength > 64 * 1024 * 1024)
    throw new Error(h("STL and attribution exceed 64 MiB; no export was delivered."));
  return a;
}
const Tf = "brickwright-stl-quality/1", oo = 16 * 1024 * 1024, Hn = 83333, No = "[+-]?(?:\\d+(?:\\.\\d*)?|\\.\\d+)(?:[eE][+-]?\\d+)?", Nf = new RegExp(`^(${No})\\s+(${No})\\s+(${No})$`);
function ac(e) {
  const t = new DataView(e.buffer, e.byteOffset, e.byteLength), n = e.length >= 84 ? t.getUint32(80, !0) : 0;
  if (n && e.length === 84 + n * 50) {
    if (n > Hn)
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
    const f = r[s++] ?? "", b = c.exec(f), g = b && Nf.exec(f.slice(b[0].length));
    if (!g)
      throw new Error("Invalid ASCII STL facet.");
    const k = g.slice(1).map(Number);
    if (!k.every(Number.isFinite))
      throw new Error("Non-finite STL data.");
    return k;
  };
  for (; /^facet\b/i.test(r[s] ?? ""); ) {
    if (i.length / 9 >= Hn)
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
async function Pf(e, t) {
  const n = Array.from(t.toMillimetresZUp), o = t.checkedOn, r = t.maxTriangles ?? Hn, s = t.maxExtentMm ?? 1e3, i = n[0] * (n[5] * n[10] - n[9] * n[6]) - n[4] * (n[1] * n[10] - n[9] * n[2]) + n[8] * (n[1] * n[6] - n[5] * n[2]);
  if (n.length !== 16 || !n.every(Number.isFinite) || n[3] !== 0 || n[7] !== 0 || n[11] !== 0 || n[15] !== 1 || !Number.isFinite(i) || i === 0)
    throw new Error("An invertible source-to-mm affine conversion is required.");
  if (!Number.isSafeInteger(r) || r < 1 || r > Hn || !Number.isFinite(s) || s <= 0)
    throw new Error("Invalid mesh admission limits.");
  if (!/^\d{4}-\d{2}-\d{2}$/.test(o) || !Number.isFinite(Date.parse(o)) || new Date(o).toISOString().slice(0, 10) !== o)
    throw new Error("A valid quality capture date is required.");
  if (e.byteLength > oo)
    throw new Error("STL exceeds the 16 MiB analysis budget.");
  const a = new Uint8Array(e), c = {
    fileSha256: await Zn(a),
    toolVersion: Tf,
    checkedOn: o,
    policy: { maxTriangles: r, maxExtentMm: s, toMillimetresZUp: n, maxAnalysisBytes: oo, maxAnalysisTriangles: Hn },
    checks: { parseable: "unchecked", closedPositiveVolume: "unchecked", withinSizeLimits: "unchecked", withinTriangleLimits: "unchecked" },
    diagnostics: []
  };
  let f;
  try {
    f = ac(a);
  } catch (q) {
    const I = q instanceof Error ? q.message : "STL parse failed.";
    return I.includes("budget exceeded") ? c.checks.withinTriangleLimits = "fail" : c.checks.parseable = "fail", c.diagnostics.push(I), c;
  }
  c.checks.parseable = "pass", c.triangles = f.length / 9, c.checks.withinTriangleLimits = c.triangles <= r ? "pass" : "fail";
  const b = [], g = /* @__PURE__ */ new Map(), k = [], S = [1 / 0, 1 / 0, 1 / 0], w = [-1 / 0, -1 / 0, -1 / 0];
  for (let q = 0; q < f.length; q += 3) {
    const [I, j, ne] = f.slice(q, q + 3), ue = [0, 1, 2].map((J) => n[J] * I + n[J + 4] * j + n[J + 8] * ne + n[J + 12]);
    if (!ue.every(Number.isFinite))
      return c.checks.withinSizeLimits = "fail", c.diagnostics.push("Conversion exceeds finite coordinate range."), c;
    for (let J = 0; J < 3; J++)
      S[J] = Math.min(S[J], ue[J]), w[J] = Math.max(w[J], ue[J]);
    const H = ue.join(",");
    let U = g.get(H);
    U === void 0 && (U = b.length, g.set(H, U), b.push(ue)), q % 9 === 0 && k.push([]), k[k.length - 1].push(U);
  }
  c.boundsMm = { min: S, max: w }, c.checks.withinSizeLimits = w.every((q, I) => q - S[I] <= s) ? "pass" : "fail";
  const _ = /* @__PURE__ */ new Map(), D = b.map(() => /* @__PURE__ */ new Map());
  let N = !0, K = 0;
  for (const q of k) {
    const [I, j, ne] = q.map((U) => b[U].map((J, oe) => J - S[oe])), ue = j.map((U, J) => U - I[J]), H = ne.map((U, J) => U - I[J]);
    Math.hypot(ue[1] * H[2] - ue[2] * H[1], ue[2] * H[0] - ue[0] * H[2], ue[0] * H[1] - ue[1] * H[0]) === 0 && (N = !1), K += (I[0] * (j[1] * ne[2] - j[2] * ne[1]) + I[1] * (j[2] * ne[0] - j[0] * ne[2]) + I[2] * (j[0] * ne[1] - j[1] * ne[0])) / 6;
    for (let U = 0; U < 3; U++) {
      const J = q[U], oe = q[(U + 1) % 3], se = q[(U + 2) % 3], pe = J < oe ? `${J},${oe}` : `${oe},${J}`, le = _.get(pe) ?? { count: 0, direction: 0 };
      le.count++, le.direction += J < oe ? 1 : -1, _.set(pe, le);
      for (const [p, m] of [[oe, se], [se, oe]]) {
        const y = D[J].get(p) ?? [];
        y.push(m), D[J].set(p, y);
      }
    }
  }
  [..._.values()].some((q) => q.count !== 2 || q.direction !== 0) && (N = !1);
  for (const q of D) {
    if ([...q.values()].some((ne) => ne.length !== 2)) {
      N = !1;
      break;
    }
    const I = /* @__PURE__ */ new Set(), j = [q.keys().next().value];
    for (; j.length; ) {
      const ne = j.pop();
      I.has(ne) || (I.add(ne), j.push(...q.get(ne)));
    }
    if (I.size !== q.size) {
      N = !1;
      break;
    }
  }
  return c.signedVolumeMm3 = K, c.checks.closedPositiveVolume = N && Number.isFinite(K) && K > 0 ? "pass" : "fail", c.checks.closedPositiveVolume === "fail" && c.diagnostics.push("Mesh must have nondegenerate, consistently oriented closed manifold topology and positive signed volume."), Object.values(c.checks).every((q) => q !== "unchecked") && (c.quality = {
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
async function lh(e, t, n, o, r) {
  r.signal?.throwIfAborted();
  const s = r.signal, i = e.state, a = Sa(t);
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
  const g = c.quality, k = g?.screeningPolicy;
  if (!g || g.fileSha256 !== b.sha256 || !g.parseable || !g.closedPositiveVolume || !g.withinSizeLimits || !g.withinTriangleLimits || !k)
    throw new Error("Selected STL requires passing curated quality and a reproducible screening policy.");
  if (o.byteLength > k.maxAnalysisBytes)
    throw new Error("STL exceeds its curated analysis byte budget.");
  const S = Array.from(r.toMillimetresZUp);
  if (JSON.stringify(S) !== JSON.stringify(k.toMillimetresZUp))
    throw new Error("Selected STL conversion must match its curated screening policy.");
  const w = r.checkedOn, _ = r.modificationNotes, D = r.evaluate;
  if (typeof _ != "string" || !_.trim() || _.length > 4096 || /[\u0000-\u001f]/.test(_))
    throw new Error("Explicit incorporation modification notes are required.");
  const N = r.maxTriangles ?? Math.min(k.maxTriangles, k.maxAnalysisTriangles, Hn), K = r.maxExtentMm ?? k.maxExtentMm;
  if (N > k.maxTriangles || K > k.maxExtentMm)
    throw new Error("Insertion limits cannot relax the curated screening policy.");
  const q = new Uint8Array(o);
  if (await Zn(q) !== b.sha256)
    throw new Error("Model library file size or SHA-256 mismatch.");
  const I = await Pf(q, { toMillimetresZUp: S, checkedOn: w, maxTriangles: N, maxExtentMm: K });
  if (!Object.values(I.checks).every((se) => se === "pass"))
    throw new Error(`Selected STL failed fresh quality screening. ${I.diagnostics.join(" ")}`);
  s?.throwIfAborted();
  const j = ac(q), ne = [];
  for (let se = 0; se < j.length; se += 3) {
    const [pe, le, p] = j.slice(se, se + 3);
    for (let m = 0; m < 3; m++)
      ne.push(S[m] * pe + S[m + 4] * le + S[m + 8] * p + S[m + 12]);
  }
  const ue = ve(), H = ve(), U = { format: "brickwright-cad", id: ve(), version: 5, title: c.title, units: "mm", roots: [ue], nodes: {
    [ue]: {
      id: ue,
      kind: "mesh",
      name: c.title,
      color: "#eea52b",
      transform: at(),
      positions: ne,
      indices: Array.from({ length: ne.length / 3 }, (se, pe) => pe),
      provenance: [H]
    }
  }, provenance: { version: 1, records: [{ id: H, asset: c, selectedFile: b, modificationNotes: _ }] } }, J = ao(i.document);
  try {
    J.insert(U, [0, 0, 0], { label: "Insert library model" });
    const pe = (await D(J.state.document)).bodies.find((le) => le.id === J.state.selection[0]);
    if (!pe || !Number.isFinite(pe.volume) || pe.volume <= 0 || !pe.indices.length || !pe.positions.every(Number.isFinite))
      throw new Error("Selected STL did not produce a finite positive-volume kernel body.");
  } finally {
    J.dispose();
  }
  s?.throwIfAborted();
  const oe = e.state;
  if (oe.document !== i.document || oe.revision !== i.revision)
    throw new Error("Project changed during model library insertion; retry against the current revision.");
  return e.insert(U, [0, 0, 0], { label: "Insert library model" }), I;
}
async function uh(e, t, n, o, r) {
  r.signal?.throwIfAborted();
  const s = e.state, i = r.signal, a = r.evaluate, c = r.modificationNotes;
  if (typeof c != "string" || !c.trim() || c.length > 4096 || /[\u0000-\u001f]/.test(c))
    throw new Error("Explicit incorporation modification notes are required.");
  const f = Sa(t);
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
  const k = o.slice();
  if (await Zn(k) !== g.sha256)
    throw new Error("Model library file size or SHA-256 mismatch.");
  const S = new TextDecoder("utf-8", { fatal: !0, ignoreBOM: !0 }).decode(k), w = g.format === "jscad" ? zu(S) : void 0, _ = b.sourceBundle, D = _?.dependencies.map((U) => {
    const J = r.sourceFiles?.get(U.file.path);
    if (!J || J.byteLength !== U.file.bytes)
      throw new Error("OpenSCAD dependency is not available offline or its size differs.");
    return { path: U.path, source: new TextDecoder("utf-8", { fatal: !0, ignoreBOM: !0 }).decode(J.slice()), sha256: U.file.sha256 };
  }), N = _ ? await ql({ version: 1, rootPath: _.rootPath, files: [{ path: _.rootPath, source: S, sha256: g.sha256 }, ...D] }) : void 0;
  i?.throwIfAborted();
  const K = N ? N.program : w ? w.program : g.format === "openscad" ? Yl(S) : { version: 1, language: "brickwright-cad-script", source: S, parameters: {} }, q = g.format === "openscad" ? Kl(K) : w?.warnings ?? [], I = c + (g.format === "openscad" ? " OpenSCAD translated to editable CAD Script by the supported subset importer." : w ? ` JSCAD converted by the bounded subset interpreter to an editable CAD Script evaluated snapshot with default parameters ${JSON.stringify(w.parameters)}. Original JavaScript parameter definitions are not retained in the code node; no collision qualification.` : "") + (q.length ? " " + q.join(" ") : "");
  if (I.length > 4096)
    throw new Error("Incorporation modification notes exceed the provenance limit after recording source conversion.");
  Qt(K);
  const j = ve(), ne = ve(), ue = { format: "brickwright-cad", id: ve(), version: 5, title: b.title, units: "mm", roots: [j], nodes: {
    [j]: { id: j, kind: "code", program: K, name: b.title, color: "#76b7ce", transform: at(), provenance: [ne] }
  }, provenance: { version: 1, records: [{ id: ne, asset: b, selectedFile: g, modificationNotes: I }] } }, H = ao(s.document);
  try {
    H.insert(ue, [0, 0, 0], { label: "Insert library source" }), i?.throwIfAborted();
    const J = (await a(H.state.document)).bodies.find((oe) => oe.id === H.state.selection[0]);
    if (!J || !Number.isFinite(J.volume) || J.volume <= 0 || !J.indices.length || !J.positions.every(Number.isFinite))
      throw new Error("Selected source did not produce a finite positive-volume kernel body.");
  } finally {
    H.dispose();
  }
  if (i?.throwIfAborted(), e.state.document !== s.document || e.state.revision !== s.revision)
    throw new Error("Project changed during model library insertion; retry against the current revision.");
  e.insert(ue, [0, 0, 0], { label: "Insert library source" });
}
async function Rf(e, t, n, o = {}) {
  if (n.id !== t.id)
    throw new Error(h("Catalog entry and model differ"));
  const r = Ef(n, o.preset, o.values), s = await Cf(n, r), i = If(e, t, n), a = Object.entries(r).filter(([b, g]) => n.params.find((k) => k.name === b)?.default !== g), c = [
    `Converted at ${a.length ? `parameters ${JSON.stringify(Object.fromEntries(a))}` : "the default parameters"}${o.preset ? ` (preset ${o.preset})` : ""} into ${s.parts.length} CAD Script code bod${s.parts.length === 1 ? "y" : "ies"}.`,
    s.skippedParts.length ? `Parts over CAD Script limits left out: ${s.skippedParts.map((b) => b.name).join(", ")}.` : "",
    o.notes?.trim() ?? ""
  ].filter(Boolean).join(" ").replace(/[\u0000-\u001f]/g, " ").slice(0, 4e3);
  return { fragment: jf(s, t.title, { provenance: { asset: i, selectedFile: i.original, modificationNotes: c } }), skipped: s.skippedParts, values: r };
}
async function fh(e, t, n, o, r) {
  r.signal?.throwIfAborted();
  const s = e.state, { fragment: i, skipped: a, values: c } = await Rf(t, n, o, r), f = ao(s.document);
  try {
    f.insert(i, [0, 0, 0], { label: "Insert catalog model" }), r.signal?.throwIfAborted();
    const b = new Set(f.state.selection), k = (await r.evaluate(f.state.document)).bodies.filter((S) => b.has(S.id));
    if (k.length !== i.roots.length || k.some((S) => !Number.isFinite(S.volume) || S.volume <= 0 || !S.indices.length))
      throw new Error(h("The catalog model did not produce a finite positive-volume body for every part."));
  } finally {
    f.dispose();
  }
  if (r.signal?.throwIfAborted(), e.state.document !== s.document || e.state.revision !== s.revision)
    throw new Error(h("Project changed during model library insertion; retry against the current revision."));
  return e.insert(i, [0, 0, 0], { label: "Insert catalog model" }), { ids: [...e.state.selection], parts: i.roots.length, skipped: a, values: c };
}
const Lf = ["iso", "top", "front", "right", "back", "left", "bottom"], _f = {
  iso: { eye: [1, -1, 0.8], up: [0, 0, 1] },
  top: { eye: [0, 0, 1], up: [0, 1, 0] },
  bottom: { eye: [0, 0, -1], up: [0, -1, 0] },
  front: { eye: [0, -1, 0], up: [0, 0, 1] },
  back: { eye: [0, 1, 0], up: [0, 0, 1] },
  right: { eye: [1, 0, 0], up: [0, 0, 1] },
  left: { eye: [-1, 0, 0], up: [0, 0, 1] }
}, Ur = (e) => {
  const t = Math.hypot(...e);
  return e.map((n) => n / t);
}, Po = (e, t) => [e[1] * t[2] - e[2] * t[1], e[2] * t[0] - e[0] * t[2], e[0] * t[1] - e[1] * t[0]], An = (e, t) => e[0] * t[0] + e[1] * t[1] + e[2] * t[2];
function Ff(e) {
  const t = /^#?([0-9a-f]{6})$/i.exec(e), n = t ? parseInt(t[1], 16) : 10135476;
  return [n >> 16 & 255, n >> 8 & 255, n & 255];
}
let Ro;
function Bf(e) {
  Ro ?? (Ro = Uint32Array.from({ length: 256 }, (n, o) => {
    let r = o;
    for (let s = 0; s < 8; s++)
      r = r & 1 ? 3988292384 ^ r >>> 1 : r >>> 1;
    return r >>> 0;
  }));
  let t = 4294967295;
  for (const n of e)
    t = Ro[(t ^ n) & 255] ^ t >>> 8;
  return (t ^ 4294967295) >>> 0;
}
function Ji(e, t, n) {
  const o = new Uint8Array((e * 4 + 1) * t);
  for (let b = 0; b < t; b++)
    o[b * (e * 4 + 1)] = 0, o.set(n.subarray(b * e * 4, (b + 1) * e * 4), b * (e * 4 + 1) + 1);
  const r = (b, g) => {
    const k = new Uint8Array(12 + g.length), S = new DataView(k.buffer);
    return S.setUint32(0, g.length), k.set(new TextEncoder().encode(b), 4), k.set(g, 8), S.setUint32(8 + g.length, Bf(k.subarray(4, 8 + g.length))), k;
  }, s = new Uint8Array(13), i = new DataView(s.buffer);
  i.setUint32(0, e), i.setUint32(4, t), s.set([8, 6, 0, 0, 0], 8);
  const a = [new Uint8Array([137, 80, 78, 71, 13, 10, 26, 10]), r("IHDR", s), r("IDAT", Wl(o)), r("IEND", new Uint8Array())], c = new Uint8Array(a.reduce((b, g) => b + g.length, 0));
  let f = 0;
  for (const b of a)
    c.set(b, f), f += b.length;
  return c;
}
function dh(e, t = "iso", n = 512) {
  if (!Lf.includes(t))
    throw new RangeError("Unknown render view");
  if (!Number.isInteger(n) || n < 64 || n > 1024)
    throw new RangeError("Render size must be an integer from 64 to 1024");
  const { eye: o, up: r } = _f[t], s = Ur(o), i = Ur(Po(r, s)), a = Po(s, i), c = Ur([0.4, -0.6, 1]), f = e.filter((I) => !I.hole && I.indices.length);
  let b = 1 / 0, g = -1 / 0, k = 1 / 0, S = -1 / 0;
  for (const I of f)
    for (let j = 0; j < I.positions.length; j += 3) {
      const ne = [I.positions[j], I.positions[j + 1], I.positions[j + 2]], ue = An(ne, i), H = An(ne, a);
      b = Math.min(b, ue), g = Math.max(g, ue), k = Math.min(k, H), S = Math.max(S, H);
    }
  const w = new Uint8Array(n * n * 4), _ = new Float64Array(n * n).fill(-1 / 0);
  for (let I = 0; I < n * n; I++)
    w.set([238, 242, 247, 255], I * 4);
  if (!f.length)
    return Ji(n, n, w);
  const D = Math.max(g - b, S - k, 1e-9), N = n * 0.9 / D, K = (b + g) / 2, q = (k + S) / 2;
  for (const I of f) {
    const j = I.reference ? [150, 150, 150] : Ff(I.color), ne = I.positions, ue = I.indices;
    for (let H = 0; H < ue.length; H += 3) {
      const U = [ue[H], ue[H + 1], ue[H + 2]].map(($) => [ne[$ * 3], ne[$ * 3 + 1], ne[$ * 3 + 2]]), J = Ur(Po(U[1].map(($, P) => $ - U[0][P]), U[2].map(($, P) => $ - U[0][P])));
      if (!J.every(Number.isFinite) || An(J, s) <= 0)
        continue;
      const oe = 0.35 + 0.65 * Math.max(0, An(J, c)), se = j.map(($) => Math.min(255, Math.round($ * oe))), pe = U.map(($) => [n / 2 + (An($, i) - K) * N, n / 2 - (An($, a) - q) * N, An($, s)]), le = Math.max(0, Math.floor(Math.min(pe[0][0], pe[1][0], pe[2][0]))), p = Math.min(n - 1, Math.ceil(Math.max(pe[0][0], pe[1][0], pe[2][0]))), m = Math.max(0, Math.floor(Math.min(pe[0][1], pe[1][1], pe[2][1]))), y = Math.min(n - 1, Math.ceil(Math.max(pe[0][1], pe[1][1], pe[2][1]))), d = (pe[1][0] - pe[0][0]) * (pe[2][1] - pe[0][1]) - (pe[2][0] - pe[0][0]) * (pe[1][1] - pe[0][1]);
      if (!(Math.abs(d) < 1e-12))
        for (let $ = m; $ <= y; $++)
          for (let P = le; P <= p; P++) {
            const z = P + 0.5, Q = $ + 0.5, Y = ((pe[1][0] - z) * (pe[2][1] - Q) - (pe[2][0] - z) * (pe[1][1] - Q)) / d, fe = ((pe[2][0] - z) * (pe[0][1] - Q) - (pe[0][0] - z) * (pe[2][1] - Q)) / d, W = 1 - Y - fe;
            if (Y < -1e-9 || fe < -1e-9 || W < -1e-9)
              continue;
            const ae = Y * pe[0][2] + fe * pe[1][2] + W * pe[2][2], re = $ * n + P;
            ae <= _[re] || (_[re] = ae, w.set([se[0], se[1], se[2], 255], re * 4));
          }
    }
  }
  return Ji(n, n, w);
}
const zf = 5e-3;
function Uf({ positions: e, indices: t }) {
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
const Vf = { polygon: "polygon2d", circle: "circle2d", rectangle: "rectangle2d", text: "text2d" };
function as(e, t, n) {
  const o = Vf[e.kind];
  if (o && t.set(o, (t.get(o) ?? 0) + n), "profiles" in e)
    for (const r of e.profiles)
      as(r, t, n);
  else "profile" in e && as(e.profile, t, n);
}
function Gr(e, t = /* @__PURE__ */ new Map(), n = 1) {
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
      Gr(e.shape, t, n * e.count);
      break;
    default:
      if ("shapes" in e)
        for (const r of e.shapes)
          Gr(r, t, n);
      else "shape" in e && Gr(e.shape, t, n);
  }
  return t;
}
const qi = (e, t) => {
  const n = e.nodes[t];
  if (n?.kind === "code")
    try {
      return Gr(Qt(n.program).shape);
    } catch {
      return;
    }
};
function hh(e, t) {
  const n = (f) => new Map(f.bodies.map((b) => [b.id, { volume: b.volume, pieces: Uf(b) }])), o = n(e), r = n(t), s = [], i = [], a = /* @__PURE__ */ new Set(), c = (f) => {
    a.has(f) || !t.document.nodes[f] || (a.add(f), $a(t.document.nodes[f]).forEach(c));
  };
  t.document.roots.forEach(c);
  for (const f of e.document.roots) {
    const b = e.document.nodes[f], g = o.get(f);
    if (!b)
      continue;
    const k = g?.volume ?? 0, S = g?.pieces ?? 0;
    if (!t.document.roots.includes(f)) {
      a.has(f) || s.push({ id: f, name: b.name, kind: "body", volumeBefore: k, piecesBefore: S });
      continue;
    }
    const w = r.get(f);
    if (!g || !w)
      continue;
    const _ = w.volume < g.volume * (1 - zf), D = w.pieces < g.pieces;
    if (w.pieces > g.pieces && i.push({ id: f, name: t.document.nodes[f].name, piecesBefore: g.pieces, piecesAfter: w.pieces }), !_ && !D)
      continue;
    const N = qi(e.document, f), K = qi(t.document, f);
    if (N && K) {
      const q = [...N].filter(([I, j]) => (K.get(I) ?? 0) < j).map(([I, j]) => `${I} ${j} → ${K.get(I) ?? 0}`);
      q.length && s.push({ id: f, name: b.name, kind: "part", parts: q, volumeBefore: k, volumeAfter: w.volume, piecesBefore: S, piecesAfter: w.pieces });
    } else D && _ && s.push({ id: f, name: b.name, kind: "part", volumeBefore: k, volumeAfter: w.volume, piecesBefore: S, piecesAfter: w.pieces });
  }
  for (const f of t.document.roots)
    if (!e.document.roots.includes(f)) {
      const b = r.get(f);
      b && b.pieces > 1 && i.push({ id: f, name: t.document.nodes[f].name, piecesAfter: b.pieces });
    }
  return { losses: s, pieces: i };
}
function ph(e) {
  if (e.kind === "body")
    return h`${e.name} (${e.id}) is gone.`;
  const t = e.volumeAfter === void 0 ? "" : h` Volume ${e.volumeBefore.toFixed(1)} → ${e.volumeAfter.toFixed(1)} mm³.`, n = e.piecesAfter !== void 0 && e.piecesAfter !== e.piecesBefore ? h` Separate pieces ${e.piecesBefore} → ${e.piecesAfter}.` : "";
  return (e.parts?.length ? h`${e.name} (${e.id}) has fewer parts: ${e.parts.join(", ")}.` : h`${e.name} (${e.id}) has lost a piece.`) + t + n;
}
function mh(e) {
  return e.piecesBefore === void 0 ? h`${e.name} (${e.id}) consists of ${e.piecesAfter} separate pieces.` : h`${e.name} (${e.id}) now consists of ${e.piecesAfter} separate pieces (before: ${e.piecesBefore}).`;
}
const gh = ["obj", "ply", "3mf"], cc = 16 * 1024 * 1024, On = 75e4, Yi = 256, vs = (e, t, n) => "#" + [e, t, n].map((o) => Math.max(0, Math.min(255, Math.round(o))).toString(16).padStart(2, "0")).join("");
function Ss(e, t) {
  const n = e.filter((r) => r.positions.length >= 9);
  if (!n.length)
    throw new Error(h`The ${t} file has no triangles.`);
  if (n.length > Yi)
    throw new Error(h`The ${t} file has more than ${Yi} objects.`);
  if (n.reduce((r, s) => r + s.positions.length, 0) > On || n.some((r) => r.positions.some((s) => !Number.isFinite(s) || Math.abs(s) > 1e6)))
    throw new Error(h`The ${t} file has invalid or excessive triangle data.`);
  return n.map((r) => {
    const s = oc(r.positions);
    return { ...r, indices: Array.from({ length: r.positions.length / 3 }, (i, a) => a), ...s ? { reoriented: s } : {} };
  });
}
const As = (e, t) => {
  if (e.byteLength > cc)
    throw new Error(h`The ${t} file exceeds 16 MiB.`);
};
function lc(e, t, n = {}) {
  const o = /\.(obj|ply|3mf)$/i.exec(e)?.[1].toLowerCase();
  return o === "obj" ? Kf(t, n.mtl) : o === "ply" ? Hf(t) : o === "3mf" ? td(t) : void 0;
}
function yh(e, t, n = {}) {
  const o = e.replace(/^.*[\\/]/, "").replace(/\.(stl|obj|ply|3mf)$/i, "");
  let r;
  if (/\.stl$/i.test(e)) {
    if (t.byteLength > cc)
      throw new Error(h`The ${"STL"} file exceeds 16 MiB.`);
    const { positions: g, indices: k, reoriented: S } = rc(t);
    r = [{ name: o, positions: g, indices: k, ...S ? { reoriented: S } : {} }];
  } else
    r = lc(e, t, n);
  if (!r)
    return;
  const s = /\.3mf$/i.test(e) ? Jf(t, n) : void 0, i = /* @__PURE__ */ new Set(), a = wr(o), c = /* @__PURE__ */ new Set(), f = [];
  let b = 0;
  for (const g of r) {
    const k = ve(), S = (g.name.trim() || o).slice(0, 150);
    let w = S;
    for (let D = 2; c.has(w); D++)
      w = `${S} ${D}`;
    c.add(w), a.nodes[k] = { positions: g.positions, indices: g.indices, id: k, kind: "mesh", name: w, color: g.color ?? "#eea52b", transform: at() }, qf(g) || (Object.assign(a.nodes[k], { reference: !0, surface: !0 }), f.push(w), a.version = Math.max(a.version, 30));
    const _ = s?.recordsOf(g.objectId ?? "") ?? [];
    _.length && (a.nodes[k].provenance = [..._], _.forEach((D) => i.add(D))), a.roots.push(k), b += g.reoriented ?? 0;
  }
  return i.size && (a.version = xr, a.provenance = { version: 1, records: s.records.filter((g) => i.has(g.id)) }), { fragment: a, reoriented: b, ...f.length ? { open: f } : {}, ...i.size ? { attribution: { records: i.size, changed: s.changed } } : {} };
}
function Jf(e, t) {
  const n = is.manifest.toLowerCase(), o = "3d/3dmodel.model", r = (f) => f.replace(/^\/+/, "").toLowerCase(), s = (f) => {
    if (f > nc)
      throw new Error(h("The credits in this 3MF (Metadata/attribution.json) are too large to read. Nothing was imported, so that no credit is lost."));
    return !0;
  }, i = Aa(e, { filter: (f) => r(f.name) === o || r(f.name) === n && s(f.originalSize) }), a = (f) => Object.entries(i).find(([b]) => r(b) === f)?.[1], c = a(n);
  return c && Of(c, gs(a(o) ?? new Uint8Array()), t);
}
function qf(e) {
  const t = Xl({ positions: new Float32Array(e.positions), indices: new Uint32Array(e.indices) });
  if (!Hl(t).watertight)
    return !1;
  const n = t.vertices, o = t.triangles;
  let r = 0;
  for (let s = 0; s < o.length; s += 3) {
    const i = o[s] * 3, a = o[s + 1] * 3, c = o[s + 2] * 3;
    r += n[i] * (n[a + 1] * n[c + 2] - n[a + 2] * n[c + 1]) - n[i + 1] * (n[a] * n[c + 2] - n[a + 2] * n[c]) + n[i + 2] * (n[a] * n[c + 1] - n[a + 1] * n[c]);
  }
  return r > 0;
}
function Yf(e) {
  const t = /* @__PURE__ */ new Map();
  let n;
  for (const o of e.split(/\r?\n/)) {
    const r = o.trim(), [s, ...i] = r.split(/\s+/);
    if (s === "newmtl")
      n = i.join(" ");
    else if (s === "Kd" && n !== void 0) {
      const [a, c, f] = i.map(Number);
      [a, c, f].every(Number.isFinite) && t.set(n, vs(a * 255, c * 255, f * 255));
    }
  }
  return t;
}
function Kf(e, t) {
  As(e, "OBJ");
  const n = new TextDecoder().decode(e), o = t ? Yf(t) : /* @__PURE__ */ new Map(), r = [], s = [], i = [];
  let a, c = "", f, b = !1;
  const g = () => (a || (a = { name: c, positions: [], indices: [] }, f && o.has(f) && (a.color = o.get(f)), i.push(a)), a), k = (S) => {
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
      const N = D.map(Number);
      if (N.length < 3 || N.slice(0, 3).some((K) => !Number.isFinite(K)))
        throw new Error(h("The OBJ file has an invalid vertex."));
      if (r.push(N[0], N[1], N[2]), s.push(N.length >= 6 && N.slice(3, 6).every(Number.isFinite) ? N.slice(3, 6) : void 0), r.length > On * 4)
        throw new Error(h`The ${"OBJ"} file has invalid or excessive triangle data.`);
    } else if (_ === "o" || _ === "g") {
      const N = D.join(" ").trim();
      a && a.positions.length && (a = void 0), c = N, a && (a.name = N);
    } else if (_ === "usemtl")
      f = D.join(" "), a && a.positions.length && o.has(f) && a.color !== o.get(f) ? a = void 0 : a && !a.positions.length && o.has(f) && (a.color = o.get(f));
    else if (_ === "f") {
      const N = D.map(k);
      if (N.length < 3)
        continue;
      const K = g();
      b = !0;
      for (let q = 1; q + 1 < N.length; q++)
        for (const I of [N[0], N[q], N[q + 1]]) {
          K.positions.push(r[3 * I], r[3 * I + 1], r[3 * I + 2]);
          const j = s[I];
          j && (K.colorSum ?? (K.colorSum = [0, 0, 0]), K.colorCount = (K.colorCount ?? 0) + 1, j.forEach((ne, ue) => K.colorSum[ue] += ne));
        }
      if (K.positions.length > On)
        throw new Error(h`The ${"OBJ"} file has invalid or excessive triangle data.`);
    }
  }
  if (!b)
    throw new Error(h`The ${"OBJ"} file has no triangles.`);
  return Ss(i.map(({ colorSum: S, colorCount: w, ..._ }) => ({ ..._, ...!_.color && S && w ? { color: vs(...S.map((D) => D / w * 255)) } : {} })), "OBJ");
}
function Wf(e, t = "model.mtl") {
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
    const [f, b, g] = [1, 3, 5].map((k) => parseInt(c.slice(k, k + 2), 16) / 255);
    return [`newmtl ${o(c)}`, `Kd ${+f.toFixed(6)} ${+b.toFixed(6)} ${+g.toFixed(6)}`, "Ka 0 0 0", "Ks 0 0 0", "d 1", "illum 1", ""];
  })];
  return { obj: r.join(`
`) + `
`, mtl: a.join(`
`) };
}
function bh(e, t, n = []) {
  const { obj: o, mtl: r } = Wf(e, `${t}.mtl`);
  return io({ [`${t}.obj`]: tn(n.map((s) => `# ${s}
`).join("") + o), [`${t}.mtl`]: tn(r) });
}
const cs = { char: 1, int8: 1, uchar: 1, uint8: 1, short: 2, int16: 2, ushort: 2, uint16: 2, int: 4, int32: 4, uint: 4, uint32: 4, float: 4, float32: 4, double: 8, float64: 8 }, Xf = {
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
}, Lo = (e) => Object.hasOwn(cs, e), kt = (e) => new Error(h`The PLY file cannot be read: ${e}`);
function Hf(e) {
  As(e, "PLY");
  const t = new TextDecoder("latin1").decode(e.subarray(0, Math.min(e.length, 1048576))), n = t.search(/^end_header[ \t]*\r?$/m);
  if (!/^﻿?ply\r?\n/.test(t) || n < 0)
    throw kt("no ply header");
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
        throw kt(oe);
      r = se[1];
    } else if (se[0] === "element") {
      const pe = Number(se[2]);
      if (se.length !== 3 || !Number.isSafeInteger(pe) || pe < 0)
        throw kt(oe);
      s.push({ name: se[1], count: pe, properties: [] });
    } else if (se[0] === "property") {
      const pe = s.at(-1);
      if (!pe)
        throw kt(oe);
      if (se[1] === "list") {
        if (se.length !== 5 || !Lo(se[2]) || !Lo(se[3]))
          throw kt(oe);
        pe.properties.push({ kind: "list", countType: se[2], itemType: se[3], name: se[4] });
      } else {
        if (se.length !== 3 || !Lo(se[1]))
          throw kt(oe);
        pe.properties.push({ kind: "scalar", type: se[1], name: se[2] });
      }
    } else
      throw kt(oe);
  }
  if (!r)
    throw kt("no format");
  const i = s.find((oe) => oe.name === "vertex"), a = s.find((oe) => oe.name === "face");
  if (!i?.count || !a?.count)
    throw kt(h("it needs vertex and face elements"));
  if (i.count * 3 > On * 4)
    throw new Error(h`The ${"PLY"} file has invalid or excessive triangle data.`);
  const c = (oe) => i.properties.findIndex((se) => se.kind === "scalar" && se.name === oe), [f, b, g, k, S, w] = ["x", "y", "z", "red", "green", "blue"].map(c);
  if (f < 0 || b < 0 || g < 0)
    throw kt(h("vertices need x, y and z"));
  const _ = a.properties.findIndex((oe) => oe.kind === "list" && (oe.name === "vertex_indices" || oe.name === "vertex_index"));
  if (_ < 0)
    throw kt(h("faces need vertex_indices"));
  const D = r === "ascii" ? new TextDecoder().decode(e.subarray(o)).split(/\s+/).filter(Boolean) : void 0, N = new DataView(e.buffer, e.byteOffset, e.byteLength), K = r === "binary_little_endian";
  let q = 0, I = o;
  const j = (oe) => {
    let se;
    if (D) {
      if (q >= D.length)
        throw kt(h("the data ends early"));
      se = Number(D[q++]);
    } else {
      if (I + cs[oe] > N.byteLength)
        throw kt(h("the data ends early"));
      se = Xf[oe](N, I, K), I += cs[oe];
    }
    if (!Number.isFinite(se))
      throw kt(h("a value is not a number"));
    return se;
  }, ne = [], ue = new Float64Array(i.count * 3), H = [0, 0, 0];
  let U = 0;
  const J = k >= 0 && i.properties[k].type.startsWith("float") ? 255 : 1;
  for (const oe of s)
    for (let se = 0; se < oe.count; se++) {
      const pe = [];
      let le;
      for (const [p, m] of oe.properties.entries()) {
        if (m.kind === "scalar") {
          pe[p] = j(m.type);
          continue;
        }
        const y = j(m.countType);
        if (!Number.isSafeInteger(y) || y < 0 || y > 1e6)
          throw kt(h("a list has an invalid length"));
        const d = [];
        for (let $ = 0; $ < y; $++)
          d.push(j(m.itemType));
        oe === a && p === _ && (le = d);
      }
      if (oe === i)
        ue.set([pe[f], pe[b], pe[g]], 3 * se), k >= 0 && S >= 0 && w >= 0 && (H[0] += pe[k] * J, H[1] += pe[S] * J, H[2] += pe[w] * J, U++);
      else if (oe === a && le) {
        if (le.some((p) => !Number.isInteger(p) || p < 0 || p >= i.count))
          throw new Error(h("The PLY file has a face that references a missing vertex."));
        for (let p = 1; p + 1 < le.length; p++)
          for (const m of [le[0], le[p], le[p + 1]])
            ne.push(ue[3 * m], ue[3 * m + 1], ue[3 * m + 2]);
        if (ne.length > On)
          throw new Error(h`The ${"PLY"} file has invalid or excessive triangle data.`);
      }
    }
  return Ss([{ name: "", positions: ne, indices: [], ...U ? { color: vs(H[0] / U, H[1] / U, H[2] / U) } : {} }], "PLY");
}
const Gf = { micron: 1e-3, millimeter: 1, centimeter: 10, inch: 25.4, foot: 304.8, meter: 1e3 }, En = `(?:[^<>"']|"[^"<]*"|'[^'<]*')*`;
function ct(e, t) {
  for (const n of e.matchAll(/(?:^|\s)([^\s=]+)\s*=\s*(?:"([^"]*)"|'([^']*)')/g))
    if (n[1] === t)
      return n[2] ?? n[3];
}
const Zf = (e) => e.replace(/&lt;/g, "<").replace(/&gt;/g, ">").replace(/&quot;/g, '"').replace(/&apos;/g, "'").replace(/&amp;/g, "&");
function _o(e) {
  if (e === void 0)
    return [1, 0, 0, 0, 0, 1, 0, 0, 0, 0, 1, 0];
  const t = e.trim().split(/\s+/).map(Number);
  if (t.length !== 12 || t.some((n) => !Number.isFinite(n)))
    throw new Error(h("The 3MF file has an invalid transform."));
  return [t[0], t[3], t[6], t[9], t[1], t[4], t[7], t[10], t[2], t[5], t[8], t[11]];
}
function Qf(e, t) {
  const n = new Array(12).fill(0);
  for (let o = 0; o < 3; o++) {
    for (let r = 0; r < 3; r++)
      n[o * 4 + r] = e[o * 4] * t[r] + e[o * 4 + 1] * t[4 + r] + e[o * 4 + 2] * t[8 + r];
    n[o * 4 + 3] = e[o * 4] * t[3] + e[o * 4 + 1] * t[7] + e[o * 4 + 2] * t[11] + e[o * 4 + 3];
  }
  return n;
}
const Ki = (e) => e[0] * (e[5] * e[10] - e[6] * e[9]) - e[1] * (e[4] * e[10] - e[6] * e[8]) + e[2] * (e[4] * e[9] - e[5] * e[8]), ed = (e) => e && /^#[0-9a-f]{6}([0-9a-f]{2})?$/i.test(e) ? e.slice(0, 7).toLowerCase() : void 0;
function td(e) {
  As(e, "3MF");
  let t;
  try {
    t = Aa(e);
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
    const N = new RegExp(`<model\\b(${En})>`, "i").exec(D)?.[1] ?? "", K = Gf[ct(N, "unit") ?? "millimeter"];
    if (K === void 0)
      throw new Error(h("The 3MF file uses an unsupported unit."));
    const q = [...N.matchAll(/(?:^|\s)xmlns:([A-Za-z_][\w.-]*)\s*=\s*"([^"]*)"/g)].find((U) => U[2] === "http://schemas.microsoft.com/3dmanufacturing/production/2015/06")?.[1], I = /* @__PURE__ */ new Map();
    for (const U of D.matchAll(new RegExp(`<(?:[\\w]+:)?(basematerials|colorgroup)\\b(${En})>([\\s\\S]*?)</(?:[\\w]+:)?\\1\\s*>`, "gi"))) {
      const J = ct(U[2], "id");
      J && I.set(J, [...U[3].matchAll(new RegExp(`<(?:[\\w]+:)?(?:base|color)\\b(${En})/?>`, "gi"))].map((oe) => ed(ct(oe[1], "displaycolor") ?? ct(oe[1], "color")) ?? ""));
    }
    const j = (U, J) => U === void 0 ? void 0 : I.get(U)?.[Number(J ?? 0)] || void 0, ne = /* @__PURE__ */ new Map();
    for (const U of D.matchAll(new RegExp(`<object\\b(${En})>([\\s\\S]*?)</object\\s*>`, "gi"))) {
      const J = ct(U[1], "id");
      if (!J)
        continue;
      const oe = { name: ct(U[1], "name") !== void 0 ? Zf(ct(U[1], "name")) : void 0, color: j(ct(U[1], "pid"), ct(U[1], "pindex")) }, se = /<mesh\b[^>]*>([\s\S]*?)<\/mesh\s*>/i.exec(U[2])?.[1];
      if (se !== void 0) {
        const pe = [];
        for (const m of se.matchAll(/<vertex\b([^>]*)\/?\s*>/gi))
          pe.push(...["x", "y", "z"].map((y) => Number(ct(m[1], y))));
        if (pe.some((m) => !Number.isFinite(m)))
          throw new Error(h("The 3MF file has invalid vertex coordinates."));
        const le = [], p = [];
        for (const m of se.matchAll(/<triangle\b([^>]*)\/?\s*>/gi)) {
          const y = ["v1", "v2", "v3"].map((d) => Number(ct(m[1], d)));
          if (y.some((d) => !Number.isInteger(d) || d < 0 || d >= pe.length / 3))
            throw new Error(h("The 3MF file has a triangle that references a missing vertex."));
          if (le.push(y), p.push(j(ct(m[1], "pid") ?? ct(U[1], "pid"), ct(m[1], "p1"))), le.length * 9 > On)
            throw new Error(h`The ${"3MF"} file has invalid or excessive triangle data.`);
        }
        oe.mesh = { vertices: pe, triangles: le, colors: p };
      } else {
        const pe = /<components\b[^>]*>([\s\S]*?)<\/components\s*>/i.exec(U[2])?.[1] ?? "";
        oe.components = [...pe.matchAll(new RegExp(`<component\\b(${En})>`, "gi"))].map((le) => ({ objectId: ct(le[1], "objectid") ?? "", ...q && ct(le[1], `${q}:path`) ? { path: ct(le[1], `${q}:path`) } : {}, transform: _o(ct(le[1], "transform")) }));
      }
      ne.set(J, oe);
    }
    const ue = new RegExp(`<build\\b${En}(?:/\\s*>|>([\\s\\S]*?)</build\\s*>)`, "i").exec(D), H = { unit: K, objects: ne, ...ue ? { build: ue[1] ?? "" } : {}, ...q ? { pathAttribute: `${q}:path` } : {} };
    return a.set(n(w), H), H;
  }, f = c(s), b = [];
  let g = 0;
  const k = (w, _, D, N, K) => {
    if (K > 64)
      throw new Error(h("The 3MF file nests components too deeply."));
    const q = _ ? c(_) : f, I = q.objects.get(w);
    if (!I)
      throw new Error(h`The 3MF file references a missing object ${w}.`);
    if (N.color ?? (N.color = I.color), I.components) {
      for (const H of I.components)
        k(H.objectId, H.path ?? _, Qf(D, H.transform), N, K + 1);
      return;
    }
    const j = I.mesh, ne = Ki(D) < 0, ue = f.unit;
    if (Ki(D) === 0)
      throw new Error(h("The 3MF file has an invalid transform."));
    if (N.color ?? (N.color = j.colors.find(Boolean)), g += j.triangles.length, g * 9 > On)
      throw new Error(h`The ${"3MF"} file has invalid or excessive triangle data.`);
    for (const [H, U, J] of j.triangles)
      for (const oe of ne ? [H, J, U] : [H, U, J]) {
        const se = j.vertices[3 * oe], pe = j.vertices[3 * oe + 1], le = j.vertices[3 * oe + 2];
        N.positions.push((D[0] * se + D[1] * pe + D[2] * le + D[3]) * ue, (D[4] * se + D[5] * pe + D[6] * le + D[7]) * ue, (D[8] * se + D[9] * pe + D[10] * le + D[11]) * ue);
      }
  }, S = f.build !== void 0 ? [...f.build.matchAll(new RegExp(`<item\\b(${En})>`, "gi"))].map((w) => ({ objectId: ct(w[1], "objectid") ?? "", path: f.pathAttribute ? ct(w[1], f.pathAttribute) : void 0, transform: _o(ct(w[1], "transform")) })) : [...f.objects.keys()].map((w) => ({ objectId: w, path: void 0, transform: _o(void 0) }));
  for (const w of S) {
    const D = { name: (w.path ? c(w.path) : f).objects.get(w.objectId)?.name?.trim() || h`Object ${w.objectId}`, positions: [], indices: [], ...w.path ? {} : { objectId: w.objectId } };
    k(w.objectId, w.path, w.transform, D, 0), b.push(D);
  }
  return Ss(b, "3MF");
}
const bt = 1e-3, nd = 1e-3, zn = 1e-6, Wi = 1e-9, Fo = 1e-12, rd = 1e-6, Bo = 1e-9, $t = (e) => e.replace(/[<>&"']/g, (t) => ({ "<": "&lt;", ">": "&gt;", "&": "&amp;", '"': "&quot;", "'": "&apos;" })[t]), Vr = (e, t) => {
  const o = e.trim().replace(/[^a-zA-Z0-9_-]+/g, "_").replace(/^_+|_+$/g, "") || t;
  return /^[a-zA-Z_]/.test(o) ? o : `_${o}`;
}, it = (e) => {
  const t = Math.abs(e) < 1e-12 ? 0 : e;
  return Number(t.toFixed(9)).toString();
}, fr = (e) => `${it(e[0])} ${it(e[1])} ${it(e[2])}`;
function od(e) {
  const t = /^#([0-9a-f]{2})([0-9a-f]{2})([0-9a-f]{2})$/i.exec(e.trim());
  return t ? `${it(parseInt(t[1], 16) / 255)} ${it(parseInt(t[2], 16) / 255)} ${it(parseInt(t[3], 16) / 255)} 1` : "0.8 0.8 0.8 1";
}
function sd(e, t) {
  const n = e.indices.length / 3, o = new Uint8Array(84 + n * 50), r = new DataView(o.buffer);
  o.set(new TextEncoder().encode("CrispCAD URDF | metres")), r.setUint32(80, n, !0);
  const s = e.positions, i = e.indices, a = t[0], c = t[1], f = t[2];
  let b = 84;
  for (let g = 0; g < i.length; g += 3) {
    const k = i[g] * 3, S = i[g + 1] * 3, w = i[g + 2] * 3, _ = s[k] * bt - a, D = s[k + 1] * bt - c, N = s[k + 2] * bt - f, K = s[S] * bt - a, q = s[S + 1] * bt - c, I = s[S + 2] * bt - f, j = s[w] * bt - a, ne = s[w + 1] * bt - c, ue = s[w + 2] * bt - f, H = K - _, U = q - D, J = I - N, oe = j - _, se = ne - D, pe = ue - N, le = U * pe - J * se, p = J * oe - H * pe, m = H * se - U * oe, y = Math.hypot(le, p, m) || 1;
    r.setFloat32(b, le / y, !0), r.setFloat32(b + 4, p / y, !0), r.setFloat32(b + 8, m / y, !0), r.setFloat32(b + 12, _, !0), r.setFloat32(b + 16, D, !0), r.setFloat32(b + 20, N, !0), r.setFloat32(b + 24, K, !0), r.setFloat32(b + 28, q, !0), r.setFloat32(b + 32, I, !0), r.setFloat32(b + 36, j, !0), r.setFloat32(b + 40, ne, !0), r.setFloat32(b + 44, ue, !0), b += 50;
  }
  return o;
}
const id = (e) => {
  const t = Math.hypot(e[0], e[1], e[2]);
  return t > 1e-12 ? [e[0] / t, e[1] / t, e[2] / t] : [0, 0, 1];
};
function ad(e, t, n = {}) {
  const o = t.filter((p) => !p.reference && !p.hole && p.indices.length > 0);
  if (!o.length)
    throw new Error(h("The design has no solid triangles to export"));
  const r = Vr(n.name ?? e.title ?? "robot", "robot"), s = (n.meshDir ?? "meshes").replace(/^\/+|\/+$/g, "") || "meshes", i = Jn().densityKgM3, a = /* @__PURE__ */ new Set(["world"]), c = /* @__PURE__ */ new Map(), f = /* @__PURE__ */ new Map();
  for (const p of o) {
    f.set(p.id, p);
    const m = Vr(p.name || p.id, "link");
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
  const k = [...o].sort((p, m) => {
    const y = e.nodes[p.id]?.physics?.motion === "static" ? 0 : 1, d = e.nodes[m.id]?.physics?.motion === "static" ? 0 : 1;
    return y - d;
  }).map((p) => p.id), S = /* @__PURE__ */ new Set(), w = [], _ = [], D = /* @__PURE__ */ new Set(), N = /* @__PURE__ */ new Map(), K = (p, m) => {
    const y = e.nodes[p.bodyA], d = e.nodes[p.bodyB], $ = m ? d : y, P = m ? p.anchorB : p.anchorA, z = m ? p.axisB : p.axisA, Q = $ ? ds(P, $.transform) : P, Y = $ ? Gl(z, $.transform.rotation) : z, fe = id(m ? [-Y[0], -Y[1], -Y[2]] : Y);
    return {
      anchorM: [Q[0] * bt, Q[1] * bt, Q[2] * bt],
      axisWorld: fe
    };
  };
  for (const p of k) {
    if (S.has(p))
      continue;
    S.add(p), w.push(p), N.set(p, [0, 0, 0]);
    const m = [p];
    for (; m.length; ) {
      const y = m.shift();
      for (const d of g.get(y) ?? []) {
        if (S.has(d.other))
          continue;
        S.add(d.other), D.add(d.joint.id);
        const { anchorM: $, axisWorld: P } = K(d.joint, d.reversed);
        N.set(d.other, $), _.push({
          joint: d.joint,
          parentId: y,
          childId: d.other,
          reversed: d.reversed,
          anchorM: $,
          axisWorld: P
        }), m.push(d.other);
      }
    }
  }
  const q = b.filter((p) => !D.has(p.id)).map((p) => p.id), I = hu(o), j = new Map(I.map((p) => [p.id, p])), ne = {}, ue = [], H = ['<?xml version="1.0" encoding="UTF-8"?>'];
  if (n.credits?.length)
    for (const p of n.credits)
      H.push(`<!-- ${p.replace(/--/g, "- -")} -->`);
  q.length && H.push(`<!-- Note: URDF is a kinematic tree; closed-loop joints omitted: ${q.map((p) => p.replace(/--/g, "- -")).join(", ")} -->`), H.push(`<robot name="${$t(r)}">`);
  const U = w.length > 1;
  U && H.push('  <link name="world"/>');
  let J = 0;
  for (const p of o) {
    const m = c.get(p.id), y = N.get(p.id) ?? [0, 0, 0], d = `${s}/${m}.stl`;
    ne[d] = sd(p, y);
    const P = e.nodes[p.id]?.physics?.densityKgM3 ?? i, z = j.get(p.id), Q = z ? pu(z, P) : null, Y = Q ? Math.max(Wi, Math.abs(Q.massG) * nd) : Wi;
    J += Y;
    const fe = Q ? [
      Q.centroidMm[0] * bt - y[0],
      Q.centroidMm[1] * bt - y[1],
      Q.centroidMm[2] * bt - y[2]
    ] : [0, 0, 0], W = Q?.inertiaKgMm2, ae = Math.max(Fo, (W?.[0]?.[0] ?? 0) * zn), re = Math.max(Fo, (W?.[1]?.[1] ?? 0) * zn), te = Math.max(Fo, (W?.[2]?.[2] ?? 0) * zn), ee = (W?.[0]?.[1] ?? 0) * zn, me = (W?.[0]?.[2] ?? 0) * zn, Pe = (W?.[1]?.[2] ?? 0) * zn;
    H.push(`  <link name="${$t(m)}">`), H.push("    <inertial>"), H.push(`      <origin xyz="${fr(fe)}" rpy="0 0 0"/>`), H.push(`      <mass value="${it(Y)}"/>`), H.push(`      <inertia ixx="${it(ae)}" ixy="${it(ee)}" ixz="${it(me)}" iyy="${it(re)}" iyz="${it(Pe)}" izz="${it(te)}"/>`), H.push("    </inertial>"), H.push("    <visual>"), H.push('      <origin xyz="0 0 0" rpy="0 0 0"/>'), H.push(`      <geometry><mesh filename="${$t(d)}"/></geometry>`), H.push(`      <material name="${$t(m)}_mat"><color rgba="${od(p.color)}"/></material>`), H.push("    </visual>"), H.push("    <collision>"), H.push('      <origin xyz="0 0 0" rpy="0 0 0"/>'), H.push(`      <geometry><mesh filename="${$t(d)}"/></geometry>`), H.push("    </collision>"), H.push("  </link>"), ue.push({ id: p.id, linkName: m, meshFile: d, massKg: Y, originM: y });
  }
  const oe = /* @__PURE__ */ new Set(), se = /* @__PURE__ */ new Map(), pe = /* @__PURE__ */ new Map();
  for (const p of _) {
    const m = Vr(p.joint.id, "joint");
    let y = m, d = 2;
    for (; oe.has(y); )
      y = `${m}_${d++}`;
    oe.add(y), se.set(p.joint.id, y), pe.set(p.joint.id, p.reversed);
  }
  const le = [];
  if (U)
    for (const p of w) {
      const m = c.get(p), y = Vr(`world_to_${m}`, "world_joint");
      H.push(`  <joint name="${$t(y)}" type="fixed">`), H.push('    <parent link="world"/>'), H.push(`    <child link="${$t(m)}"/>`), H.push('    <origin xyz="0 0 0" rpy="0 0 0"/>'), H.push("  </joint>"), le.push({ id: y, urdfName: y, type: "fixed", parent: "world", child: m });
    }
  for (const p of _) {
    const { joint: m, parentId: y, childId: d, reversed: $, anchorM: P, axisWorld: z } = p, Q = c.get(y), Y = c.get(d), fe = N.get(y) ?? [0, 0, 0], W = [
      P[0] - fe[0],
      P[1] - fe[1],
      P[2] - fe[2]
    ], ae = se.get(m.id);
    if (m.kind === "pivot") {
      const ee = `${ae}_pivot_x`, me = `${ae}_pivot_y`;
      for (const O of [ee, me])
        H.push(`  <link name="${$t(O)}">`), H.push("    <inertial>"), H.push('      <origin xyz="0 0 0" rpy="0 0 0"/>'), H.push(`      <mass value="${it(rd)}"/>`), H.push(`      <inertia ixx="${it(Bo)}" ixy="0" ixz="0" iyy="${it(Bo)}" iyz="0" izz="${it(Bo)}"/>`), H.push("    </inertial>"), H.push("  </link>");
      const Pe = [
        [`${ae}_rx`, Q, ee, W, [1, 0, 0]],
        [`${ae}_ry`, ee, me, [0, 0, 0], [0, 1, 0]],
        [`${ae}_rz`, me, Y, [0, 0, 0], [0, 0, 1]]
      ], Ye = m.coneAngle !== void 0, R = Ye ? "revolute" : "continuous";
      for (const [O, B, xe, F, ye] of Pe)
        H.push(`  <joint name="${$t(O)}" type="${R}">`), H.push(`    <parent link="${$t(B)}"/>`), H.push(`    <child link="${$t(xe)}"/>`), H.push(`    <origin xyz="${fr(F)}" rpy="0 0 0"/>`), H.push(`    <axis xyz="${fr(ye)}"/>`), Ye ? H.push(`    <limit lower="${it(-m.coneAngle)}" upper="${it(m.coneAngle)}" effort="10" velocity="6"/>`) : H.push('    <limit effort="10" velocity="6"/>'), H.push("  </joint>");
      le.push({ id: m.id, urdfName: ae, type: "pivot-3dof", parent: Q, child: Y });
      continue;
    }
    const re = m.limits ? $ ? [-m.limits[1], -m.limits[0]] : m.limits : void 0;
    let te;
    if (m.kind === "fixed" ? te = "fixed" : m.kind === "slider" ? te = "prismatic" : te = re ? "revolute" : "continuous", H.push(`  <joint name="${$t(ae)}" type="${te}">`), H.push(`    <parent link="${$t(Q)}"/>`), H.push(`    <child link="${$t(Y)}"/>`), H.push(`    <origin xyz="${fr(W)}" rpy="0 0 0"/>`), te !== "fixed" && H.push(`    <axis xyz="${fr(z)}"/>`), te === "revolute" && re)
      H.push(`    <limit lower="${it(re[0])}" upper="${it(re[1])}" effort="10" velocity="6"/>`);
    else if (te === "continuous")
      H.push('    <limit effort="10" velocity="6"/>');
    else if (te === "prismatic") {
      const ee = (re ? re[0] : -1e3) * bt, me = (re ? re[1] : 1e3) * bt;
      H.push(`    <limit lower="${it(ee)}" upper="${it(me)}" effort="50" velocity="1"/>`);
    }
    if (m.gearMesh && se.has(m.gearMesh.joint)) {
      const ee = se.get(m.gearMesh.joint), me = $ !== !!pe.get(m.gearMesh.joint) ? -1 : 1, Pe = m.gearMesh.ratio * me;
      H.push(`    <mimic joint="${$t(ee)}" multiplier="${it(Pe)}" offset="0"/>`);
    }
    H.push("  </joint>"), le.push({ id: m.id, urdfName: ae, type: te, parent: Q, child: Y });
  }
  return H.push("</robot>"), {
    urdf: `${H.join(`
`)}
`,
    meshes: ne,
    report: {
      robotName: r,
      links: ue,
      joints: le,
      omittedLoopJoints: q,
      totalMassKg: J
    }
  };
}
function wh(e, t, n = {}) {
  const { urdf: o, meshes: r, report: s } = ad(e, t, n), i = {
    [`${s.robotName}.urdf`]: tn(o),
    ...r
  }, a = io(i);
  if (a.byteLength > 64 * 1024 * 1024)
    throw new Error(h("The URDF archive exceeds 64 MiB; no export was delivered."));
  return { bytes: a, report: s };
}
const en = 1048576, xh = Object.freeze({ maxFileBytes: 16 * en, maxProjectJsonBytes: 16 * en, maxEntries: 4096, maxExpandedBytes: 64 * en, maxEntryBytes: 16 * en, maxRatio: 1e3, maxNodes: 2e3, maxStates: 5001, maxDepth: 16, maxMeshCoordinates: 75e4 }), uc = Object.freeze({ maxFileBytes: 64 * en, maxProjectJsonBytes: 64 * en, maxEntries: 4096, maxExpandedBytes: 256 * en, maxEntryBytes: 64 * en, maxRatio: 1e3, maxNodes: 1e4, maxStates: 5001, maxDepth: 32, maxMeshCoordinates: 3e6 }), cd = ["com.layerling.project", "com.sketchforge.project"], zo = 4, Tt = (e) => !!e && typeof e == "object" && !Array.isArray(e), Xt = (e, t = 512) => typeof e == "string" && e.length > 0 && e.length <= t, Je = (e) => {
  throw new Nt(h`The .lyl file is malformed: ${e}.`);
}, ld = ["x", "z", "elevation", "rotation", "rotationX", "rotationZ"], ud = ["width", "depth", "height"];
function fd(e, t = uc) {
  if (!e.byteLength)
    throw new Nt(h("The .lyl file is empty."));
  if (e.byteLength > t.maxFileBytes)
    throw new Nt(h`The .lyl file is larger than ${Math.floor(t.maxFileBytes / en)} MiB.`);
  if (e.find((U) => U > 32) === 123)
    throw new Nt(h("This is a plain-JSON layerling prototype file (format version 0). Open it in layerling and save it again to get a current .lyl file."));
  const o = Zl(e, t), r = o.get("project.json") ?? Je(h("project.json is missing"));
  if (r.size > t.maxProjectJsonBytes)
    throw new Nt(h`project.json in the .lyl file is larger than ${Math.floor(t.maxProjectJsonBytes / en)} MiB.`);
  let s;
  try {
    s = JSON.parse(new TextDecoder("utf-8", { fatal: !0 }).decode(hi(e, r)));
  } catch (U) {
    if (U instanceof Nt)
      throw U;
    Je(h("project.json is not valid JSON"));
  }
  Tt(s) || Je(h("project.json is not an object"));
  const i = s;
  if (!cd.includes(i.schema))
    throw new Nt(h`The .lyl file is not a layerling project (schema ${String(i.schema).slice(0, 60)}).`);
  const a = i.formatVersion, c = i.minimumReaderVersion ?? a;
  if ((!Number.isInteger(a) || a < 1 || !Number.isInteger(c) || c < 1) && Je(h("the format version")), a > zo || c > zo)
    throw new Nt(h`The .lyl file needs a reader for format version ${Math.max(a, c)}; CrispCAD reads versions 1 to ${zo}.`);
  const f = Tt(i.metadata) ? i.metadata : {};
  i.assets !== void 0 && !Array.isArray(i.assets) && Je(h("the asset list"));
  const b = /* @__PURE__ */ new Map(), g = /* @__PURE__ */ new Map();
  for (const U of i.assets ?? []) {
    (!Tt(U) || !Xt(U.id, 200) || !Xt(U.kind, 64) || !Xt(U.path, 400) || !Number.isInteger(U.byteLength) || U.byteLength < 0 || typeof U.sha256 != "string" || !/^[0-9a-f]{64}$/.test(U.sha256)) && Je(h("an asset record"));
    const J = U;
    b.has(J.id) && Je(h`asset ${J.id} is listed twice`), J.path.startsWith("assets/") || Je(h`asset ${J.id} lies outside assets/`);
    const oe = o.get(J.path) ?? Je(h`asset ${J.id} is missing`);
    oe.size !== J.byteLength && Je(h`asset ${J.id} has the wrong length`), J.kind === "attachment" && a < 3 && Je(h("attachments in a package older than version 3")), b.set(J.id, J), g.set(J.id, oe);
  }
  const k = /* @__PURE__ */ new Map();
  for (const [U, J] of g) {
    const oe = hi(e, J);
    gs(oe) !== b.get(U).sha256 && Je(h`asset ${U} does not match its SHA-256`), (b.get(U).kind === "derived-mesh" || b.get(U).kind === "source") && k.set(U, oe);
  }
  const S = (U) => k.get(U) ?? Je(h`asset ${U} is not geometry`);
  i.attachments !== void 0 && (Array.isArray(i.attachments) || Je(h("the attachment list")), a < 3 && i.attachments.length && Je(h("attachments in a package older than version 3"))), (!Array.isArray(i.states) || !i.states.length) && Je(h("the state list"));
  const w = i.states;
  if (w.length > t.maxStates)
    throw new Nt(h`The .lyl file has more than ${t.maxStates} undo states.`);
  const _ = /* @__PURE__ */ new Set();
  for (const U of w)
    (!Tt(U) || !Xt(U.id, 200)) && Je(h("a state")), _.has(U.id) && Je(h("a state is listed twice")), _.add(U.id);
  let D = i.sceneStateId;
  if (D === void 0 && Tt(i.history) && Array.isArray(i.history.entries) && Number.isInteger(i.history.index)) {
    const U = i.history.entries[i.history.index];
    Tt(U) && (D = U.stateId);
  }
  D === void 0 && w.length === 1 && (D = w[0].id), (!Xt(D, 200) || !_.has(D)) && Je(h("the current state is missing"));
  const N = w.find((U) => U.id === D);
  if ((!Array.isArray(N.nodes) || !Array.isArray(N.rootNodeIds)) && Je(h("the current state has no nodes")), N.nodes.length > t.maxNodes)
    throw new Nt(h`The .lyl file has more than ${t.maxNodes} objects.`);
  const K = /* @__PURE__ */ new Map();
  for (const U of N.nodes) {
    (!Tt(U) || !Xt(U.nodeId, 1024) || !Tt(U.definition)) && Je(h("an object node"));
    const J = U, oe = J.definition;
    K.has(J.nodeId) && Je(h`object ${String(J.nodeId).slice(0, 80)} is listed twice`), Xt(oe.kind, 64) || Je(h`object ${String(oe.name ?? J.nodeId).slice(0, 80)} has no kind`);
    for (const pe of ld)
      oe[pe] !== void 0 && (typeof oe[pe] != "number" || !Number.isFinite(oe[pe]) || Math.abs(oe[pe]) > 1e7) && Je(h`object ${String(oe.name ?? J.nodeId).slice(0, 80)} has an invalid ${pe}`);
    for (const pe of ud)
      (typeof oe[pe] != "number" || !Number.isFinite(oe[pe]) || oe[pe] < 0 || oe[pe] > 1e7) && Je(h`object ${String(oe.name ?? J.nodeId).slice(0, 80)} has an invalid ${pe}`);
    if (J.importedMesh !== void 0) {
      Tt(J.importedMesh) || Je(h("an imported mesh record"));
      const pe = J.importedMesh;
      for (const le of ["meshAssetId", "sourceAssetId"])
        pe[le] !== void 0 && (!Xt(pe[le], 200) || !b.has(pe[le])) && Je(h`object ${String(oe.name ?? J.nodeId).slice(0, 80)} refers to a missing asset`);
    }
    const se = J.groupedShapeNodeIds ?? [];
    (!Array.isArray(se) || se.some((pe) => !Xt(pe, 1024))) && Je(h("a group member list")), K.set(J.nodeId, { nodeId: J.nodeId, objectType: typeof J.objectType == "string" ? J.objectType : "native", definition: oe, ...J.importedMesh ? { importedMesh: J.importedMesh } : {}, children: se, raw: J });
  }
  const q = N.rootNodeIds;
  q.some((U) => typeof U != "string" || !K.has(U)) && Je(h("a top-level object is missing")), new Set(q).size !== q.length && Je(h("a top-level object is listed twice"));
  const I = /* @__PURE__ */ new Map();
  for (const U of K.values())
    for (const J of U.children)
      K.has(J) || Je(h`group ${String(U.definition.name ?? U.nodeId).slice(0, 80)} has a missing member`), (I.has(J) || q.includes(J)) && Je(h("an object belongs to two groups")), I.set(J, U.nodeId);
  const j = (U) => {
    let J = 0;
    for (let oe = U; oe !== void 0 && !(++J > t.maxDepth + 1); oe = I.get(oe))
      ;
    return J;
  };
  for (const U of K.keys())
    if (j(U) > t.maxDepth)
      throw new Nt(h`Groups in the .lyl file nest deeper than ${t.maxDepth} levels (or form a cycle).`);
  const ne = /* @__PURE__ */ new Set(), ue = (U) => {
    if (!ne.has(U)) {
      ne.add(U);
      for (const J of K.get(U).children)
        ue(J);
    }
  };
  q.forEach((U) => ue(U));
  for (const U of K.keys())
    ne.has(U) || Je(h("an object belongs to no group and is not top-level"));
  const H = (U) => Array.isArray(U) ? U : [];
  return {
    name: Xt(f.projectName, 200) ? f.projectName : "",
    formatVersion: a,
    schema: i.schema,
    ...typeof i.createdWithVersion == "string" ? { createdWithVersion: i.createdWithVersion.slice(0, 40) } : {},
    ...typeof f.units == "string" ? { units: f.units } : {},
    roots: q,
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
const fc = [1, 0, 0, 0, 1, 0, 0, 0, 1], Gn = (e, t) => {
  const n = new Array(9).fill(0);
  for (let o = 0; o < 3; o++)
    for (let r = 0; r < 3; r++)
      for (let s = 0; s < 3; s++)
        n[o * 3 + r] += e[o * 3 + s] * t[s * 3 + r];
  return n;
}, so = (e, t) => [e[0] * t[0] + e[1] * t[1] + e[2] * t[2], e[3] * t[0] + e[4] * t[1] + e[5] * t[2], e[6] * t[0] + e[7] * t[1] + e[8] * t[2]], dc = (e, t) => [e[0] + t[0], e[1] + t[1], e[2] + t[2]], hc = (e) => [e[0], e[3], e[6], e[1], e[4], e[7], e[2], e[5], e[8]];
function Uo(e, t) {
  const n = t * Math.PI / 180, o = Math.cos(n), r = Math.sin(n);
  return e === "x" ? [1, 0, 0, 0, o, -r, 0, r, o] : e === "y" ? [o, 0, r, 0, 1, 0, -r, 0, o] : [o, -r, 0, r, o, 0, 0, 0, 1];
}
const ls = [1, 0, 0, 0, 0, -1, 0, 1, 0], dd = (e) => so(ls, e), jn = (e) => Math.abs(e) < 1e-9 ? 0 : Number(e.toFixed(9)), hd = { origin: [0, 0, 0], R: fc, scale: [1, 1, 1] }, He = (e, t, n = 0) => typeof e[t] == "number" && Number.isFinite(e[t]) ? e[t] : n, pd = (e) => typeof e.color == "string" && /^#[0-9a-fA-F]{6}$/.test(e.color) ? e.color.toLowerCase() : "#9aa7b4", md = (e, t) => (typeof e.name == "string" && e.name.trim() ? e.name.trim() : t).replace(/[\u0000-\u001f]/g, " ").slice(0, 150), gd = /* @__PURE__ */ new Set(["id", "name", "kind", "color", "x", "z", "elevation", "size", "width", "depth", "height", "rotation", "rotationX", "rotationZ", "locked", "hidden", "hole", "steps", "segments", "transparent"]), pc = (e) => e == null || e === !1 || e === 0 || e === "" || Array.isArray(e) && !e.length || typeof e == "object" && e !== null && !Array.isArray(e) && !Object.keys(e).length, Rt = (e, t) => {
  const n = Ea(e);
  return Ca({ ...n, values: { ...n.values, ...t } });
}, an = 32, yd = {
  box: { keys: ["radius"], build: (e, t, n, o) => ({ node: { kind: "box", size: [t, o, n] } }) },
  cylinder: { keys: [], build: (e, t, n, o, r) => Math.abs(t - o) < 1e-9 ? { node: { kind: "cylinder", radius: t / 2, height: n, segments: 64 } } : r(Rt("ellipse", { width: t, depth: o, height: n, segments: an })) },
  ellipse: { keys: [], build: (e, t, n, o, r) => r(Rt("ellipse", { width: t, depth: o, height: n, segments: an })) },
  sphere: { keys: [], build: (e, t, n, o) => ({ node: { kind: "sphere", radius: t / 2, segments: 48 }, scale: [1, o / t, n / t] }) },
  cone: { keys: ["topRadius", "baseRadius"], build: (e, t, n, o, r) => {
    const s = He(e, "baseRadius", t / 2), i = s > 0 ? He(e, "topRadius", 0) / s * t / 2 : 0, a = i > 1e-9 ? r(Rt("frustum", { bottomDiameter: t, topDiameter: 2 * i, height: n, segments: an })) : r(Rt("cone", { diameter: t, height: n, segments: an }));
    return a && { ...a, scale: [1, o / t, 1] };
  } },
  halfSphere: { keys: [], build: (e, t, n, o, r) => {
    const s = r(Rt("hemisphere", { radius: t / 2, profileSegments: 16, segments: an }));
    return s && { ...s, scale: [1, o / t, n / (t / 2)] };
  } },
  paraboloid: { keys: [], build: (e, t, n, o, r) => {
    const s = r(Rt("paraboloid", { diameter: t, height: n, profileSegments: 16, segments: an }));
    return s && { ...s, scale: [1, o / t, 1] };
  } },
  torus: { keys: ["torusTubeRatio"], build: (e, t, n, o, r) => {
    const s = n / 2, i = t / 2 - s;
    if (!(i > s * 0.05))
      return;
    const a = r(Rt("torus", { majorRadius: i, tubeRadius: s, segments: an, tubeSegments: 24 }));
    return a && { ...a, scale: [1, o / t, 1] };
  } },
  tube: { keys: ["bevel"], build: (e, t, n, o, r) => {
    const s = He(e, "bevel", t / 4);
    if (!(s > 0 && s < t / 2))
      return;
    const i = r(Rt("tube", { outerDiameter: t, wallThickness: s, height: n, segments: an }));
    return i && { ...i, scale: [1, o / t, 1] };
  } },
  polygon: { keys: ["sides", "polygonRoof"], build: (e, t, n, o, r) => {
    const s = Math.round(He(e, "sides", 6));
    if (s < 3 || s > 32)
      return;
    const i = r(Rt("polygon", { diameter: 2, height: n, sides: s }));
    if (!i)
      return;
    const a = Array.from({ length: s }, (g, k) => Math.sin(2 * Math.PI * k / s)), c = Array.from({ length: s }, (g, k) => -Math.cos(2 * Math.PI * k / s)), f = Math.max(...a) - Math.min(...a), b = Math.max(...c) - Math.min(...c);
    return { ...i, scale: [t / f, o / b, 1] };
  } },
  pyramid: { keys: ["sides", "topWidth", "topDepth"], build: (e, t, n, o, r) => {
    const s = Math.round(He(e, "sides", 4)), i = Math.max(0, He(e, "topWidth", 0)), a = Math.max(0, He(e, "topDepth", 0));
    if (!(s < 3 || s > 32))
      return s === 4 && i === 0 && a === 0 ? r(Rt("pyramid", { width: t, depth: o, height: n })) : { node: wd(t, o, n, s, i, a), mesh: !0 };
  } },
  roundRoof: { keys: [], build: (e, t, n, o) => ({ node: xd(t, o, n, Math.max(12, Math.min(64, Math.round(He(e, "segments", an))))), mesh: !0 }) },
  text: { keys: ["text", "font", "bevel"], build: (e, t, n, o, r) => {
    const s = typeof e.text == "string" ? e.text.replace(/[\u0000-\u001f]/g, " ").trim() : "";
    if (!s || [...s].length > 48)
      return;
    const i = String(e.font ?? "").toLowerCase(), a = /serif/.test(i) ? "serif" : /mono/.test(i) ? "mono" : /block/.test(i) && /^[A-Z0-9 .-]{1,24}$/i.test(s) ? "block" : "sans", c = Math.min(40, Math.max(3, o)), f = Math.min(8, Math.max(0.5, n)), b = Ea("text"), g = r(Ca({ ...b, text: s, font: a, values: { ...b.values, textHeight: c, textDepth: f } }));
    return g && { ...g, scale: [1, o / c, n / f] };
  } },
  wedge: { keys: [], build: (e, t, n, o, r) => r(Rt("wedge", { width: t, depth: o, height: n })) },
  // Layerling rounds the upright edges only (topBottomFillet rounds top and bottom, listed if set);
  // CrispCAD's rounded-box rounds every edge, so the body is built as a prism mesh of that outline.
  roundedBox: { keys: ["cornerFillet", "roundedBoxQuality"], build: (e, t, n, o) => ({ node: bd(t, o, n, Math.min(Math.max(He(e, "cornerFillet", 0), 0), t / 2, o / 2), Math.max(2, Math.min(32, Math.round(He(e, "roundedBoxQuality", 8))))), mesh: !0 }) },
  slot: { keys: ["bevel"], build: (e, t, n, o, r) => t >= o ? r(Rt("capsule", { length: t, width: o, height: n, segments: 24 })) : void 0 }
};
function bd(e, t, n, o, r) {
  const s = [], i = [[e / 2 - o, t / 2 - o, 0], [-e / 2 + o, t / 2 - o, 90], [-e / 2 + o, -t / 2 + o, 180], [e / 2 - o, -t / 2 + o, 270]];
  for (const [g, k, S] of i)
    for (let w = 0; w <= (o > 0 ? r : 0); w++) {
      const _ = (S + 90 * w / r) * Math.PI / 180;
      s.push([g + o * Math.cos(_), k + o * Math.sin(_)]);
    }
  const a = [], c = s.length, f = -n / 2, b = n / 2;
  for (let g = 0; g < c; g++) {
    const [k, S] = s[g], [w, _] = s[(g + 1) % c];
    a.push(0, 0, b, k, S, b, w, _, b, 0, 0, f, w, _, f, k, S, f, k, S, f, w, _, f, w, _, b, k, S, f, w, _, b, k, S, b);
  }
  return { kind: "mesh", positions: a.map(jn), indices: co(a) };
}
function wd(e, t, n, o, r, s) {
  const i = (k, S) => {
    if (o === 4)
      return [[-k, -S], [k, -S], [k, S], [-k, S]];
    const w = Array.from({ length: o }, (j, ne) => [Math.sin(2 * Math.PI * ne / o), -Math.cos(2 * Math.PI * ne / o)]), _ = w.map((j) => j[0]), D = w.map((j) => j[1]), N = (Math.min(..._) + Math.max(..._)) / 2, K = (Math.min(...D) + Math.max(...D)) / 2, q = (Math.max(..._) - Math.min(..._)) / 2 || 1, I = (Math.max(...D) - Math.min(...D)) / 2 || 1;
    return w.map(([j, ne]) => [(j - N) / q * k, (ne - K) / I * S]);
  }, a = i(e / 2, t / 2), c = -n / 2, f = n / 2, b = [], g = r > 1e-9 && s > 1e-9;
  for (let k = 0; k < o; k++) {
    const [S, w] = a[k], [_, D] = a[(k + 1) % o];
    b.push(0, 0, c, _, D, c, S, w, c);
  }
  if (g) {
    const k = i(r / 2, s / 2);
    for (let S = 0; S < o; S++) {
      const [w, _] = a[S], [D, N] = a[(S + 1) % o], [K, q] = k[S], [I, j] = k[(S + 1) % o];
      b.push(w, _, c, D, N, c, I, j, f, w, _, c, I, j, f, K, q, f), b.push(0, 0, f, K, q, f, I, j, f);
    }
  } else
    for (let k = 0; k < o; k++) {
      const [S, w] = a[k], [_, D] = a[(k + 1) % o];
      b.push(S, w, c, _, D, c, 0, 0, f);
    }
  return { kind: "mesh", positions: b.map(jn), indices: co(b) };
}
function xd(e, t, n, o) {
  const r = Array.from({ length: o + 1 }, (w, _) => {
    const D = Math.PI * _ / o;
    return [e / 2 * Math.cos(D), -n / 2 + n * Math.sin(D)];
  }), s = -t / 2, i = t / 2, a = 0, c = [], f = (w, _) => {
    for (let I = 0; I < o; I++) {
      const [j, ne] = r[I], [ue, H] = r[I + 1];
      _ ? c.push(0, w, a, ue, w, H, j, w, ne) : c.push(0, w, a, j, w, ne, ue, w, H);
    }
    const [D, N] = r[o], [K, q] = r[0];
    _ ? c.push(0, w, a, K, w, q, D, w, N) : c.push(0, w, a, D, w, N, K, w, q);
  };
  f(s, !1), f(i, !0);
  for (let w = 0; w < o; w++) {
    const [_, D] = r[w], [N, K] = r[w + 1];
    c.push(_, s, D, _, i, D, N, i, K, _, s, D, N, i, K, N, s, K);
  }
  const [b, g] = r[0], [k, S] = r[o];
  return c.push(k, s, S, b, i, g, b, s, g, k, s, S, k, i, S, b, i, g), { kind: "mesh", positions: c.map(jn), indices: co(c) };
}
function Md(e, t) {
  const n = [];
  return e === "box" && He(t, "radius") > 0 && n.push(h("rounded edges")), ["cylinder", "ellipse", "slot"].includes(e) && He(t, "bevel") > 0 && n.push(h("bevelled edges")), e === "roundedBox" && He(t, "topBottomFillet") > 0 && n.push(h("rounded top and bottom")), n;
}
function yt(e, t, n, o = 1) {
  const r = e.get(t) ?? { count: 0, names: [] };
  r.count += o, r.names.length < 5 && n && !r.names.includes(n) && r.names.push(n), e.set(t, r);
}
function kd(e, t) {
  const n = Gn(Gn(Uo("x", He(e, "rotationX")), Uo("y", He(e, "rotation"))), Uo("z", He(e, "rotationZ"))), o = t.scale, r = Math.abs(o[0] - o[1]) < 1e-9 && Math.abs(o[1] - o[2]) < 1e-9;
  let s = [He(e, "width"), He(e, "height"), He(e, "depth")], i = !0;
  if (r)
    s = [s[0] * o[0], s[1] * o[0], s[2] * o[0]];
  else if (n.every((f) => Math.abs(f) < 1e-9 || Math.abs(Math.abs(f) - 1) < 1e-9)) {
    const f = hc(n).map(Math.abs), b = so(f, o);
    s = [s[0] * b[0], s[1] * b[1], s[2] * b[2]];
  } else
    i = !1;
  const a = [He(e, "x") * o[0], (He(e, "elevation") + He(e, "height") / 2) * o[1], He(e, "z") * o[2]];
  return { centre: dc(t.origin, so(t.R, a)), R: Gn(t.R, n), size: s, scaled: !r || Math.abs(o[0] - 1) > 1e-9, ok: i };
}
function Xi(e, t, n = [1, 1, 1], o = fc) {
  const r = fs(Gn(Gn(Gn(ls, t), hc(ls)), o));
  return { position: dd(e).map(jn), rotation: r.map(jn), scale: n.map((s) => jn(s)) };
}
function $d(e) {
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
function mc(e) {
  const t = [1 / 0, 1 / 0, 1 / 0], n = [-1 / 0, -1 / 0, -1 / 0];
  for (let o = 0; o < e.length; o += 3)
    for (let r = 0; r < 3; r++)
      t[r] = Math.min(t[r], e[o + r]), n[r] = Math.max(n[r], e[o + r]);
  return { min: t, max: n };
}
function vd(e, t) {
  const n = mc(e), o = n.min.map((a, c) => (a + n.max[c]) / 2), r = n.min.map((a, c) => n.max[c] - a), s = [t[0], t[2], t[1]], i = r.map((a, c) => a > 1e-12 ? s[c] / a : 1);
  return e.map((a, c) => jn((a - o[c % 3]) * i[c % 3]));
}
const co = (e) => Array.from({ length: e.length / 3 }, (t, n) => n);
function Sd(e, t) {
  const n = t.importedMesh, o = t.definition, r = typeof n?.meshAssetId == "string" ? n.meshAssetId : void 0, s = typeof n?.sourceAssetId == "string" ? n.sourceAssetId : void 0;
  if (s) {
    const i = e.project.assets.get(s), a = String(i.sourceFormat ?? i.path.split(".").pop() ?? "").toLowerCase(), c = e.project.asset(s);
    if (["stl", "obj", "3mf"].includes(a)) {
      let f;
      try {
        a === "stl" ? f = rc(c).positions : f = (lc(`source.${a}`, c) ?? []).flatMap((b) => b.positions);
      } catch {
        if (!r)
          return { reason: h`${a.toUpperCase()} source that cannot be read` };
        f = [];
      }
      if (f.length) {
        const b = [He(n, "baseWidth", NaN), He(n, "baseDepth", NaN), He(n, "baseHeight", NaN)], g = mc(f), k = g.min.map((w, _) => g.max[_] - w), S = (w) => b.every((_, D) => !Number.isFinite(_) || Math.abs(_ - w[D]) <= 1e-3 * Math.max(1, _));
        if (!S(k) && S([k[0], k[2], k[1]]))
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
    const i = $d(e.project.asset(r));
    if (!i)
      return { reason: h("mesh asset in an unknown layout") };
    const a = new Array(i.length);
    for (let c = 0; c < i.length; c += 3)
      a[c] = i[c], a[c + 1] = -i[c + 2], a[c + 2] = i[c + 1];
    return { positions: a };
  }
  return { reason: h`${String(o.kind)} without geometry` };
}
function Jr(e, t) {
  const n = ve();
  return e.fragment.nodes[n] = { ...t, id: n }, n;
}
function Ad(e) {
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
function Hi(e, t, n, o) {
  for (const [r, s] of Object.entries(t))
    gd.has(r) || o.includes(r) || r.startsWith("grouped") || r === "groupOperation" || r === "multicolor" || pc(s) || yt(e.simplified, h`setting ${r}`, n);
}
function us(e, t, n, o, r) {
  const s = e.project.nodes.get(t), i = s.definition, a = String(i.kind), c = md(i, a), f = kd(i, n), b = pd(i), g = i.hole === !0 ? { role: "hole" } : {};
  i.locked === !0 && yt(e.simplified, h("lock"), c), i.hidden === !0 && o && yt(e.simplified, h("hidden state of a group member"), c);
  const k = e.project.features.some((I) => I.outputObjectId === i.id && !["group", "boolean-subtraction", "boolean-intersection", "boolean-union"].includes(String(I.type))), S = s.children.length > 0, w = (I) => {
    const j = Sd(e, s);
    if ("reason" in j)
      return yt(e.skipped, I ?? j.reason, c), [];
    if (!f.ok)
      return yt(e.skipped, h("turned member of a group resized out of proportion"), c), [];
    if (e.coordinates += j.positions.length, e.coordinates > e.limits.maxMeshCoordinates)
      throw new Nt(h`The meshes in the .lyl file have more than ${e.limits.maxMeshCoordinates / 3} vertices.`);
    const ne = vd(j.positions, f.size);
    return e.meshes++, I && yt(e.simplified, I, c), [Jr(e, { kind: "mesh", positions: ne, indices: co(ne), name: c, color: b, ...g, transform: Xi(f.centre, f.R) })];
  };
  if (S) {
    const I = String(i.groupOperation ?? "group"), j = e.project.groups.find((le) => le.objectId === i.id || le.nodeId === t), ne = String(j?.operation ?? ""), ue = { origin: dc(f.centre, so(f.R, [0, -f.size[1] / 2, 0])), R: f.R, scale: [1, 1, 1].map((le, p) => {
      const m = He(i, ["groupedBaseWidth", "groupedBaseHeight", "groupedBaseDepth"][p], NaN), y = [He(i, "width"), He(i, "height"), He(i, "depth")][p];
      return Number.isFinite(m) && m > 1e-12 ? f.size[p] / m : f.size[p] / Math.max(y, 1e-12);
    }) };
    if (I === "bundle" && !o) {
      if (k)
        return w(h("bundle with a baked edge treatment, kept as a mesh"));
      const le = ve(), p = [];
      e.groupsOut.push({ id: le, name: c, members: p, ...r ? { parent: r } : {} }), e.bundles++;
      for (const m of s.children)
        p.push(...us(e, m, ue, !1, le));
      return i.hidden === !0 && e.suppressed.push(...p), [];
    }
    const H = I === "intersect" || I === "intersection" || ne === "boolean-intersection";
    if (k || !(I === "group" || I === "bundle" || H))
      return w(k ? h("group with a baked edge treatment, kept as a mesh") : h`group operation ${I}, kept as a mesh`);
    const J = { nodes: new Set(Object.keys(e.fragment.nodes)), skipped: structuredClone([...e.skipped]), simplified: structuredClone([...e.simplified]), counts: [e.editable, e.meshes, e.groups, e.coordinates] }, oe = s.children.flatMap((le) => us(e, le, ue, !0));
    if (oe.length !== s.children.length || I === "bundle" && s.children.some((le) => e.project.nodes.get(le).definition.hole === !0)) {
      for (const le of Object.keys(e.fragment.nodes))
        J.nodes.has(le) || delete e.fragment.nodes[le];
      e.skipped.clear();
      for (const [le, p] of J.skipped)
        e.skipped.set(le, p);
      e.simplified.clear();
      for (const [le, p] of J.simplified)
        e.simplified.set(le, p);
      return [e.editable, e.meshes, e.groups, e.coordinates] = J.counts, w(h("group with parts that cannot be rebuilt, kept as a mesh"));
    }
    e.groups++;
    const pe = oe.some((le) => e.fragment.nodes[le].role === "hole");
    if (H)
      return [Jr(e, { kind: "boolean", operation: "intersect", inputs: oe, name: c, color: b, ...g, transform: { position: [0, 0, 0], rotation: [0, 0, 0], scale: [1, 1, 1] } })];
    if (I === "bundle")
      for (const le of oe)
        delete e.fragment.nodes[le].role;
    return [Jr(e, { kind: "boolean", operation: "union", inputs: oe, ...pe ? { useHoleRoles: !0 } : {}, name: c, color: b, ...g, transform: { position: [0, 0, 0], rotation: [0, 0, 0], scale: [1, 1, 1] } })];
  }
  if (s.importedMesh && (s.importedMesh.sourceAssetId || s.importedMesh.meshAssetId) || a === "mesh")
    return Hi(e, i, c, []), w(k ? h("baked edge treatment, kept as a mesh") : void 0);
  const _ = yd[a];
  if (!_)
    return yt(e.skipped, h`shape ${a}`, c), [];
  if (!f.ok)
    return yt(e.skipped, h("turned member of a group resized out of proportion"), c), [];
  const [D, N, K] = f.size;
  if (!(D > 0 && N > 0 && K > 0))
    return yt(e.skipped, h`${a} without size`, c), [];
  let q;
  try {
    q = _.build(i, D, N, K, Ad(e));
  } catch {
    q = void 0;
  }
  if (!q)
    return yt(e.skipped, e.generated ? h`shape ${a} with these settings` : h`shape ${a} (no shape generator in this host)`, c), [];
  Hi(e, i, c, _.keys);
  for (const I of Md(a, i))
    yt(e.simplified, `${a}: ${I}`, c);
  return q.version && (e.version = Math.max(e.version, q.version)), q.mesh ? (e.meshes++, e.coordinates += q.node.positions.length) : e.editable++, [Jr(e, { ...q.node, name: c, color: b, ...g, transform: Xi(f.centre, f.R, q.scale ?? [1, 1, 1], q.local) })];
}
function Mh(e, t, n = {}) {
  const o = n.limits ?? uc, r = fd(t, o), s = (r.name || e.replace(/^.*[\\/]/, "").replace(/\.(lyl|skf)$/i, "") || "Layerling").slice(0, 150), i = wr(s), a = { project: r, limits: o, ...n.generated ? { generated: n.generated } : {}, fragment: i, skipped: /* @__PURE__ */ new Map(), simplified: /* @__PURE__ */ new Map(), coordinates: 0, editable: 0, meshes: 0, groups: 0, bundles: 0, version: 7, groupsOut: [], suppressed: [] };
  for (const g of r.roots) {
    const k = us(a, g, hd, !1);
    i.roots.push(...k), r.nodes.get(g).definition.hidden === !0 && a.suppressed.push(...k);
  }
  for (const g of a.groupsOut)
    for (const k of g.members)
      i.roots.includes(k) || i.roots.push(k);
  const c = a.groupsOut.filter((g) => g.members.length || a.groupsOut.some((k) => k.parent === g.id));
  (c.length || a.suppressed.length) && (a.version = Math.max(a.version, 50), i.assembly = { version: 1, ...c.length ? { groups: c.map((g) => ({ id: g.id, name: g.name, members: g.members, ...g.parent ? { parent: g.parent } : {} })) } : {}, ...a.suppressed.length ? { suppressed: [...a.suppressed] } : {} }), i.version = a.version, r.states > 1 && yt(a.skipped, h("undo states"), "", r.states - 1), r.sketches && yt(a.skipped, h("sketch records"), "", r.sketches), r.exactCad && yt(a.skipped, h("exact B-rep records"), "", r.exactCad), r.attachments && yt(a.skipped, h("attachments"), "", r.attachments), r.workplanes && yt(a.skipped, h("offset workplanes"), "", r.workplanes);
  const f = r.editor ?? {};
  for (const g of ["tapeMeasurements", "savedViews", "cornerRulers", "notes"])
    pc(f[g]) || yt(a.skipped, h`editor state ${g}`, "");
  if (!i.roots.length)
    throw new Nt(h("The .lyl file holds no object CrispCAD can import."));
  const b = (g) => [...g].map(([k, S]) => ({ kind: k, count: S.count, names: S.names }));
  return { fragment: i, report: { project: s, formatVersion: r.formatVersion, ...r.createdWithVersion ? { createdWithVersion: r.createdWithVersion } : {}, bodies: i.roots.length, editable: a.editable, meshes: a.meshes, groups: a.groups, bundles: a.bundles, suppressed: a.suppressed.length, skipped: b(a.skipped), simplified: b(a.simplified) } };
}
function kh(e) {
  const t = [h`Imported ${e.project} (layerling format ${e.formatVersion}): ${e.bodies} bodies; ${e.editable} editable shapes, ${e.meshes} meshes, ${e.groups} groups rebuilt from their parts, ${e.bundles} bundles as assembly groups.`];
  e.suppressed && t.push(h`${e.suppressed} hidden bodies imported suppressed.`);
  const n = (o) => `${o.kind} (${o.count})${o.names.length ? ": " + o.names.join(", ") : ""}`;
  return e.skipped.length && t.push(h("Not carried over:"), ...e.skipped.map((o) => "  " + n(o))), e.simplified.length && t.push(h("Carried over, but without:"), ...e.simplified.map((o) => "  " + n(o))), t.join(`
`);
}
const Es = "https://library.ldraw.org", Cs = { "CC BY 4.0": "https://creativecommons.org/licenses/by/4.0/", "CC BY 2.0": "https://creativecommons.org/licenses/by/2.0/" }, gc = "Not affiliated with or endorsed by LDraw.org. LEGO® and Technic are trademarks of the LEGO Group, which does not sponsor, authorize or endorse this project. LDraw™ is a trademark of the Estate of James Jessiman.", Is = "The LDraw files were combined and converted to a triangle mesh in millimetres (1 LDU = 0.4 mm, Z up) by CrispCAD; vertices were welded, T-junctions split and open loops capped so that each part is a closed solid where possible.", Ed = ["parts/s/", "parts/", "p/48/", "p/8/", "p/", "models/"], Gi = (e) => {
  const t = Ed.findIndex((n) => e.startsWith(n));
  return t === 1 ? 0 : t === 0 ? 1 : t < 0 ? 9 : t;
}, Cd = (e) => Object.keys(Cs).filter((t) => e?.includes(t)), cn = (e) => e.replace(/[\u0000-\u001f\u007f]/g, " ").replace(/\s+/g, " ").trim();
function Zi(e) {
  const t = e.filter((i) => i.source === "library").sort((i, a) => Gi(i.rel) - Gi(a.rel) || i.rel.localeCompare(a.rel)).map((i) => ({
    rel: i.rel,
    title: cn(i.header.title),
    author: cn(i.header.author ?? "unknown"),
    editors: i.header.editors.map(cn),
    license: cn(i.header.license ?? "see CAreadme.txt"),
    licenses: Cd(i.header.license),
    url: `${Es}/library/${/^Unofficial_/i.test(i.header.org ?? "") ? "unofficial" : "official"}/${i.rel}`
  })), n = /* @__PURE__ */ new Map();
  for (const i of t) {
    const a = /^(.*?)\s*\[([^\]]+)\]$/.exec(i.author);
    a && a[1] && n.set(a[2].toLowerCase(), i.author);
  }
  for (const i of t)
    i.editors = [...new Set(i.editors.map((a) => n.get(a.toLowerCase()) ?? a))].filter((a) => a !== i.author);
  const o = e.filter((i) => i.source === "local").map((i) => ({ name: i.name, title: cn(i.header.title), author: i.header.author ? cn(i.header.author) : null, license: i.header.license ? cn(i.header.license) : null })), r = [...new Set(t.flatMap((i) => [i.author, ...i.editors]))].sort((i, a) => i.localeCompare(a)), s = [...new Set(t.flatMap((i) => i.licenses))];
  return { library: t, local: o, authors: r, licenses: s, unlicensed: t.filter((i) => !i.licenses.includes("CC BY 4.0")).map((i) => i.rel) };
}
function Id(e, { title: t, libraryDate: n = "" }) {
  const o = [`Credits and licences for: ${t}`, ""];
  if (e.library.length) {
    o.push(`This 3D model is an adaptation of ${e.library.length} files of the LDraw.org Parts Library`, `(${Es}${n ? `, library update ${n}` : ""}), made with CrispCAD.`, "", `Changes: ${Is}`, "", "The source files are licensed as stated on each file below:", ...e.licenses.map((r) => `  ${r}: ${Cs[r]}`), "  (CC BY 2.0 and CC BY 4.0: parts of the file are under either licence, see CAreadme.txt in the library)", "", `Authors: ${e.authors.join(", ")}`, "", "Files used (path - title - author [later edits] - licence - source):");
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
  return o.push(gc, ""), o.join(`
`);
}
function Vo(e, t, n = ", ") {
  let o = "";
  for (let r = 0; r < e.length; r++) {
    const s = e.length - r, i = ` and ${s} more`, a = (o ? o + n : "") + e[r];
    if (a.length + (s > 1 ? ` and ${s - 1} more`.length : 0) > t)
      return o ? o + i : e[0].slice(0, Math.max(0, t - i.length)) + i;
    o = a;
  }
  return o;
}
const jd = (e = /* @__PURE__ */ new Date()) => e.toISOString().slice(0, 10);
function Od(e, t, n, o) {
  if (!e.library.length || e.unlicensed.length)
    return null;
  const r = e.library.find((N) => N.rel === t.rel) ?? e.library[0], s = n(r.rel);
  if (!s)
    return null;
  const i = new TextEncoder().encode(s), a = cn(t.title || r.title || r.rel).slice(0, 200) || r.rel, c = o.libraryDate ? `library update ${o.libraryDate}` : "LDraw.org Parts Library", f = e.licenses.includes("CC BY 2.0"), b = `"${a}" (${r.rel}) adapted from ${e.library.length} file${e.library.length === 1 ? "" : "s"} of the LDraw.org Parts Library (${Es}, ${c}). Licensed under CC BY 4.0 (${Cs["CC BY 4.0"]})${f ? "; some files also under CC BY 2.0 (see CAreadme.txt)" : ""}. Authors: `, g = ". Files: ", k = `. ${gc}`, S = 4e3 - b.length - g.length - k.length, w = Vo(e.authors, Math.floor(S * 0.6)), _ = Vo(e.library.map((N) => N.rel), S - w.length);
  return {
    id: `ldraw-${r.rel.replace(/\.dat$/i, "").replace(/[^a-zA-Z0-9_-]+/g, "-")}`.replace(/-+$/, "").slice(0, 96),
    version: cn(o.libraryDate ? `LDraw.org Parts Library ${o.libraryDate}` : "LDraw.org Parts Library").slice(0, 96),
    title: a,
    author: Vo(e.authors, 1e3) || "unknown",
    sourceUrl: r.url,
    licence: {
      spdx: "CC-BY-4.0",
      scope: "asset",
      attribution: b + w + g + _ + k,
      evidenceUrl: r.url,
      capturedOn: o.date,
      review: "accepted",
      reviewer: "CrispCAD LDraw import licence gate: every library file used carries a !LICENSE line naming CC BY 4.0"
    },
    // The original is the main library file exactly as it was read.
    original: { url: r.url, format: "ldraw", sha256: gs(i), bytes: i.length },
    derivatives: [],
    modificationNotes: Is,
    conversion: { sourceUnits: "ldu", unitAssumption: "1 LDU = 0.4 mm (LDraw convention).", sourceUpAxis: "-Y", toMillimetresZUp: [0.4, 0, 0, 0, 0, 0, -0.4, 0, 0, 0.4, 0, 0, 0, 0, 0, 1] }
  };
}
function Dd(e) {
  const t = [...e.matchAll(/\bCC0\b(?:[ -]?1\.0)?|\bCC[ -]BY(?:[ -](?:NC|ND|SA))*[ -]\d\.\d\b/gi)].map((n) => n[0]);
  return t.length ? t : /^redistributable under ccal version 2\.0\b/i.test(e) ? ["CC BY 2.0"] : [e.replace(/\s*:\s*see \S+\s*$/i, "")];
}
const Qi = (e) => Number(e.noDerivatives) * 4 + Number(e.nonCommercial) * 2 + Number(e.shareAlike);
function Td(e, t) {
  const n = e.header.license?.replace(/[\u0000-\u001f\u007f]/g, " ").trim();
  if (!n)
    return { kind: "none" };
  const o = n.length > 120 ? n.slice(0, 119) + "…" : n;
  if (/\bnot\s+redistributable\b|\ball rights reserved\b|\bno redistribution\b/i.test(n))
    throw new vt(h`${t}: its licence line says “${o}”, so it must not be passed on, and CrispCAD does not import it. Ask its author for another licence, or use another part.`);
  const r = Dd(n), s = r.map(Ql);
  if (e.source === "library" && /^(?!Unofficial_)/i.test(e.header.org ?? "Unofficial_") && s.every((c) => c && /^CC-BY-[24]\.0$/.test(c.id)) && s.some((c) => c.id === "CC-BY-4.0"))
    return { kind: "official" };
  const a = r.map((c, f) => ({ id: s[f] ? c : o, terms: s[f] })).sort((c, f) => (f.terms ? Qi(f.terms) : 9) - (c.terms ? Qi(c.terms) : 9))[0];
  return { kind: "stated", terms: ms(a.id, t, { nonCommercial: !0 }) };
}
function Nd(e, t) {
  const n = /* @__PURE__ */ new Map(), o = [];
  for (const { name: r, title: s, origin: i } of e) {
    const a = Td(i, s);
    n.set(r, a), a.kind === "stated" && a.terms.nonCommercial && o.push(`${s} (${a.terms.id})`);
  }
  if (o.length && !t.nonCommercial) {
    const r = [...new Set(o)];
    throw new ps(r.length > 20 ? [...r.slice(0, 20), h`${r.length - 20} more`] : r, "import");
  }
  return n;
}
const Pd = Object.freeze({ maxModelBytes: 16 * 1048576, maxFiles: 6e3, maxFileBytes: 8 * 1048576, maxTotalBytes: 128 * 1048576, maxTriangles: 15e5, maxParts: 3e3 }), $h = Object.freeze({ maxModelBytes: 4 * 1048576, maxFiles: 2e3, maxFileBytes: 4 * 1048576, maxTotalBytes: 32 * 1048576, maxTriangles: 4e5, maxParts: 600 });
class ea extends vt {
  constructor(n, o) {
    const r = n.slice(0, 12).join(", ") + (n.length > 12 ? ", …" : "");
    super(o ? h`The LDraw library and the model do not have ${n.length} needed files: ${r}. Nothing was imported.` : h`The model needs LDraw library files (${r}), and no LDraw library is chosen. Nothing was imported.`);
    Ne(this, "missing");
    Ne(this, "hadLibrary");
    this.missing = n, this.hadLibrary = o, this.name = "LdrawMissingError";
  }
}
const ta = /* @__PURE__ */ new WeakMap();
async function Rd(e) {
  if (!e)
    return /* @__PURE__ */ new Map();
  let t = ta.get(e);
  return t || ta.set(e, t = e.has("ldconfig.ldr") ? nu(await e.read("ldconfig.ldr")) : /* @__PURE__ */ new Map()), t;
}
const dr = (e) => e.replace(/[\u0000-\u001f\u007f]/g, " ").replace(/^[~_=|]+/, "").replace(/\s+/g, " ").trim(), Jo = (e) => {
  const t = Math.round(e * 1e4) / 1e4;
  return t === 0 ? 0 : t;
};
function Ld(e) {
  const t = e.trim().replace(/\.dat$/i, "").toLowerCase();
  if (!/^[a-z0-9][a-z0-9_-]{0,63}$/.test(t))
    throw new vt(h`${e.slice(0, 80)} is not an LDraw part number (for example 3001 or 3062b).`);
  return `${t}.dat`;
}
async function vh(e, t, n, o = 256) {
  const r = /^\s*0\s+FILE\s/m.test(t) ? Go(t) : null, s = new Set(r ? r.files.keys() : [dn(e)]), i = [], a = /* @__PURE__ */ new Set(), c = gr(t.split(/\r?\n/));
  for (; c.length; ) {
    const f = c.pop(), b = dn(f);
    if (s.has(b) || a.has(b))
      continue;
    a.add(b);
    const g = await n(f);
    if (g === null)
      continue;
    if (i.length >= o)
      throw new vt(h`The model uses more than ${o} files beside it.`);
    const k = /^\s*0\s+FILE\s/m.test(g) ? Go(g) : null, S = k ? k.files.get(k.main) : g;
    if (i.push(`0 FILE ${b}
${S}
0 NOFILE`), c.push(...gr(S.split(/\r?\n/))), k)
      for (const [w, _] of k.files)
        w !== k.main && !s.has(w) && !a.has(w) && (a.add(w), i.push(`0 FILE ${w}
${_}
0 NOFILE`), c.push(...gr(_.split(/\r?\n/))));
  }
  return i.length ? [r ? t : `0 FILE ${dn(e)}
${t}
0 NOFILE`, ...i].join(`
`) : t;
}
const _d = 5e-3, Un = "__root__";
async function Sh(e, t, n = {}) {
  const o = n.limits ?? Pd, r = new Map([...n.local ?? []].map(([te, ee]) => [dn(te), ee])), s = n.colour ?? ("part" in t ? "71" : "16");
  if (!/^(?:\d{1,5}|0x2[0-9A-Fa-f]{6})$/.test(s))
    throw new vt(h`${s} is not an LDraw colour code.`);
  if (n.at && !n.at.every((te) => Number.isFinite(te) && Math.abs(te) <= 1e5))
    throw new vt(h("The position needs three numbers in millimetres."));
  let i, a;
  if ("part" in t) {
    if (a = Ld(t.part), i = a.replace(/\.dat$/, ""), !e)
      throw new ea([a], !1);
    if (!e.has("parts/" + a))
      throw new vt(h`Part ${i} is not in the LDraw library (${e.label}).`);
  } else {
    if (new TextEncoder().encode(t.text).length > o.maxModelBytes)
      throw new vt(h`The LDraw model is larger than ${Math.floor(o.maxModelBytes / 1048576)} MiB.`);
    if (t.text.includes("\0") || !/^\s*[0-5]\s/m.test(t.text))
      throw new vt(h("This is not an LDraw file: no line starts with an LDraw line type (0 to 5)."));
    i = dr(t.name.replace(/^.*[\\/]/, "").replace(/\.(ldr|mpd|dat)$/i, "")) || "LDraw", a = Un;
    const te = /^\s*0\s+FILE\s/m.test(t.text) ? Go(t.text) : null;
    if (te)
      for (const [ee, me] of te.files)
        r.set(ee, me);
    r.set(Un, te ? te.files.get(te.main) : t.text);
  }
  const c = [`1 ${s} 0 0 0 1 0 0 0 1 0 0 0 1 ${a}`], f = new eu(e, { local: r, ...n.loadLocal ? { loadLocal: n.loadLocal } : {}, limits: o });
  await f.prefetch(c);
  const b = { uncertified: 0, missing: /* @__PURE__ */ new Set(), names: /* @__PURE__ */ new Map([[0, i]]), instances: 0, placements: /* @__PURE__ */ new Map(), containers: /* @__PURE__ */ new Map(), steps: /* @__PURE__ */ new Map() }, g = tu(f, c, b, o);
  if (b.missing.size)
    throw new ea([...b.missing], !!e);
  const k = (te) => {
    const ee = f.origin.get(te)?.header, me = dr(ee?.title ?? ""), Pe = te === Un ? i : te;
    return me && me !== Pe ? `${me} (${Pe})` : Pe;
  }, S = Nd([...f.origin].map(([te, ee]) => ({ name: te, title: k(te), origin: ee })), { nonCommercial: n.nonCommercial });
  if (!g.length)
    throw new vt(h("The LDraw model has no surfaces."));
  const w = au(g), _ = Zo(w), D = n.at ?? [0, 0, 0], N = [D[0] - (_.min[0] + _.max[0]) / 2, D[1] - (_.min[1] + _.max[1]) / 2, D[2] - _.min[2]];
  for (const { v: te } of w)
    for (let ee = 0; ee < 9; ee++)
      te[ee] += N[ee % 3];
  const K = cu(w, { names: b.names, base: i, placements: b.placements, shift: N }).filter((te) => te.mesh.faces.length), q = await Rd(e);
  if (!K.length)
    throw new vt(h("The LDraw model has no surfaces."));
  const I = (te) => [...te].filter((ee) => ee !== Un).flatMap((ee) => {
    const me = f.origin.get(ee);
    return me ? [{ name: ee, ...me }] : [];
  }), j = n.date ?? jd(), ne = e?.date, ue = new Map([...f.origin.values()].filter((te) => te.source === "library").map((te) => [te.rel, te.text])), H = /* @__PURE__ */ new Map(), U = wr(i), J = { version: 1, records: [] }, oe = (te) => dr(f.origin.get(dn(te.instance ? te.name : a))?.header.title ?? ""), se = /* @__PURE__ */ new Set(), pe = /* @__PURE__ */ new Map();
  for (const [te, ee] of b.names)
    te && se.add(dn(ee));
  const le = (te, ee) => {
    let me = H.get(te);
    if (me)
      return me;
    const Pe = ee();
    return Pe ? (me = ve(), H.set(te, me), J.records.push({ ...Pe, id: me }), me) : null;
  }, p = (te) => {
    const ee = te.instance ? dn(te.name) : a, me = te.instance ? b.containers.get(te.instance) ?? [] : [], Pe = [te.instance ? ee : "", ...me].join(`
`), Ye = pe.get(Pe);
    if (Ye)
      return Ye;
    const R = [.../* @__PURE__ */ new Set([...f.closure(ee, te.instance ? void 0 : se), ...me])], O = (ge) => S.get(ge), B = [], xe = Zi(I(R.filter((ge) => O(ge)?.kind === "official"))), F = f.origin.get(ee);
    if (xe.library.length) {
      const ge = O(ee)?.kind === "official", he = le(`official
${ge ? ee : ""}
${xe.library.map((we) => we.rel).join(`
`)}`, () => {
        const we = Od(xe, { title: ge ? oe(te) || i : "", ...ge ? { rel: F.rel } : {} }, (Ie) => ue.get(Ie), { date: j, ...ne ? { libraryDate: ne } : {} });
        return we && { asset: we, selectedFile: { ...we.original }, modificationNotes: we.modificationNotes };
      });
      he && B.push(he);
    }
    const ye = /* @__PURE__ */ new Map();
    for (const ge of R) {
      const he = O(ge);
      if (he?.kind === "stated") {
        const we = ye.get(he.terms.id);
        we ? we.push(ge) : ye.set(he.terms.id, [ge]);
      }
    }
    for (const [ge, he] of ye)
      B.push(le(`${ge}
${he.slice().sort().join(`
`)}`, () => {
        const we = f.origin.get(he[0]), Ie = [...new Set(he.map((De) => dr(f.origin.get(De).header.author ?? "")).filter(Boolean))], Se = S.get(he[0]);
        return ma({ title: he.length > 1 ? `${k(he[0])} and ${he.length - 1} more files` : k(he[0]), author: Ie.join("; "), licence: Se.terms }, { bytes: new TextEncoder().encode(we.text), format: "ldraw" }, `${Is} Files: ${he.map((De) => De === Un ? i : De).join(", ")}`, /* @__PURE__ */ new Date(`${j}T00:00:00Z`));
      }));
    return pe.set(Pe, B), B;
  }, m = /* @__PURE__ */ new Set(), y = [], d = /* @__PURE__ */ new Map(), $ = {}, P = [], z = (te, ee, me, Pe) => {
    let Ye = ee.slice(0, 150) || i;
    for (let he = 2; m.has(Ye); he++)
      Ye = `${ee.slice(0, 140)} ${he}`;
    m.add(Ye);
    const R = [], O = [];
    for (const { mesh: he } of te) {
      const we = R.length;
      for (const Ie of he.verts)
        R.push(Ie);
      for (const [Ie, Se, De] of he.faces)
        O.push(Ie + we, Se + we, De + we);
    }
    const B = [1 / 0, 1 / 0, 1 / 0], xe = [-1 / 0, -1 / 0, -1 / 0];
    for (const he of R)
      for (let we = 0; we < 3; we++)
        B[we] = Math.min(B[we], he[we]), xe[we] = Math.max(xe[we], he[we]);
    const F = B.map((he, we) => Jo((he + xe[we]) / 2)), ye = ve(), ge = [...new Set(te.flatMap(p))];
    if (U.nodes[ye] = {
      id: ye,
      kind: "mesh",
      name: Ye,
      color: `#${Mo(q, me).hex.toLowerCase()}`,
      transform: { ...at(), position: F },
      positions: R.flatMap((he) => he.map((we, Ie) => Jo(we - F[Ie]))),
      indices: O,
      ...Pe ? { surface: !0 } : {},
      ...Pe || n.reference ? { reference: !0 } : {},
      ...ge.length ? { provenance: ge } : {}
    }, U.roots.push(ye), te.length === 1 && n.split !== "colour") {
      const he = te[0];
      d.set(he.instance, ye);
      const we = he.instance ? dn(he.name).replace(/\.dat$/, "") : "", Ie = Mo(q, me), Se = oe(he);
      we && ru.test(we) && ou.test(me) && ($[ye] = { part: we, colour: me, colourName: Ie.name.slice(0, 64), ...Se ? { title: Se.slice(0, 160) } : {} });
    }
    if (!Pe) {
      const he = (De) => +te.reduce((_e, ze) => _e + De(ze), 0).toFixed(2), we = te.reduce((De, _e) => De + _e.report.volume, 0), Ie = te.reduce((De, _e) => De + _e.doubled * _e.report.volume, 0) / we, Se = { name: Ye, closedSide: te.some((De) => De.visible.count > 0 || (De.repair?.look.unfinished ?? 0) > lu), closedMm2: he((De) => De.visible.areaMm2), hiddenMm2: he((De) => De.repair?.unseenMm2 ?? 0), sheetsMm2: he((De) => De.repair?.sheets.areaMm2 ?? 0), countedTwice: Ie >= _d ? +(Ie * 100).toFixed(1) : 0 };
      (Se.closedSide || Se.hiddenMm2 >= 1 || Se.sheetsMm2 || Se.countedTwice) && P.push(Se);
    }
    Pe && (y.push({ name: Ye, openEdges: te.reduce((he, we) => he + we.report.boundaryEdges + we.report.nonManifoldEdges, 0), reason: te[0].reason ?? "unclosed" }), U.version = 30);
  }, Q = (te) => te.report.watertight && Ia({ ...te.mesh, verts: te.mesh.verts.map((ee) => ee.map(Jo)) }).watertight, Y = (te) => {
    const ee = oe(te), me = te.instance ? te.name.replace(/^.*[\\/]/, "").replace(/\.(dat|ldr)$/i, "") : "";
    return ee && me ? `${ee} (${me})` : me || i;
  };
  if (n.split === "colour") {
    const te = /* @__PURE__ */ new Map();
    for (const ee of K)
      if (Q(ee)) {
        const me = te.get(ee.colour);
        me ? me.push(ee) : te.set(ee.colour, [ee]);
      }
    for (const [ee, me] of te)
      z(me, `${i} ${Mo(q, ee).name.replace(/_/g, " ")}`, ee, !1);
    for (const ee of K)
      Q(ee) || z([ee], Y(ee), ee.colour, !0);
  } else
    for (const te of K)
      z([te], Y(te), te.colour, !Q(te));
  const fe = n.split === "colour" ? null : Bd(b.steps, d, U.roots, (te) => f.get(te) ?? [], f, (te) => dr(f.origin.get(te)?.header.title ?? "") || te.replace(/\.(ldr|dat|mpd)$/i, ""), a);
  if (fe && (!("part" in t) && fe.steps.length || Object.keys($).length)) {
    const te = "part" in t ? [] : fe.steps, ee = te.some((me) => me.view !== void 0);
    U.instructions = { version: 1, steps: te, ...fe.subassemblies.length && !("part" in t) ? { subassemblies: fe.subassemblies } : {}, ...Object.keys($).length ? { parts: $ } : {} }, U.version = Math.max(U.version, ee ? ua : fa);
  }
  if (J.records.length) {
    U.provenance = J;
    const te = J.records.some((ee) => ee.asset.licence.review === "declared");
    U.version = Math.max(U.version, te ? xr : 5);
  }
  const W = f.origin.get(Un), ae = Zi([...I(f.origin.keys()), ...W?.header.license ? [{ name: i, ...W }] : []]), re = {
    title: i,
    bodies: U.roots.length,
    parts: b.instances,
    triangles: K.reduce((te, ee) => te + ee.mesh.faces.length, 0),
    sizeMm: _.size.map((te) => +te.toFixed(2)),
    holesCapped: K.reduce((te, ee) => te + ee.holes.capped, 0),
    surfaces: y,
    approximate: P,
    multicoloured: K.filter((te) => new Set(te.mesh.faces.map((ee) => ee[3])).size > 1).length,
    uncertifiedFaces: b.uncertified,
    ...e ? { library: e.label } : {},
    filesRead: f.fetched,
    credits: {
      files: ae.library.length,
      authors: ae.authors,
      licences: ae.licenses,
      unlicensed: [...S].filter(([te, ee]) => ee.kind === "none" && f.origin.get(te).source === "library").map(([te]) => f.origin.get(te).rel),
      own: ae.local.filter((te) => S.get(te.name)?.kind === "none").map((te) => te.name),
      stated: [...S].flatMap(([te, ee]) => ee.kind === "stated" ? [{ name: k(te), licence: ee.terms.id }] : [])
    },
    steps: fe && !("part" in t) ? fe.fileSteps : 0,
    subassemblies: fe && !("part" in t) ? fe.subassemblies.length : 0
  };
  return { fragment: U, report: re, creditsText: Id(ae, { title: i, ...ne ? { libraryDate: ne } : {} }) };
}
function Fd(e) {
  let t = 0, n = !1;
  for (const o of e)
    iu(o) ? (n && t++, n = !1) : /^\s*1\s/.test(o) && (n = !0);
  return t + (n ? 1 : 0);
}
function Bd(e, t, n, o, r, s, i) {
  const a = /* @__PURE__ */ new Map(), c = (q, I = 0) => {
    const j = a.get(q);
    if (j !== void 0)
      return j;
    if (I > 64)
      return 0;
    let ne = 0;
    for (const ue of gr(o(q)))
      ne += r.isPart(ue) ? 1 : c(dn(ue), I + 1);
    return a.set(q, ne), ne;
  }, f = /* @__PURE__ */ new Map(), b = /* @__PURE__ */ new Map(), g = (q, I, j) => {
    let ne = b.get(q);
    ne || b.set(q, ne = /* @__PURE__ */ new Map());
    const ue = ne.get(I);
    ue ? ue.push(j) : ne.set(I, [j]);
  }, k = /* @__PURE__ */ new Set();
  for (const [q, I] of [...t].sort((j, ne) => j[0] - ne[0])) {
    const j = (e.get(q) ?? []).filter((U) => U.file !== "");
    if (!j.length) {
      g("", 0, I), k.add(I);
      continue;
    }
    let ne = "", ue = j[0].step, H;
    for (let U = 1; U < j.length && !H; U++) {
      const J = j[U].file;
      if (r.origin.get(J)?.source === "local" && gr(o(j[U - 1].file)).length < 2) {
        ue = j[U].step;
        continue;
      }
      if (r.origin.get(J)?.source !== "local" || c(J) < 2)
        continue;
      const oe = `${ne}>${ue}>${J}`;
      let se = f.get(oe);
      if (se || f.set(oe, se = { key: oe, file: J, parent: ne, step: ue, uses: [], copies: [], id: ve() }), se.uses.includes(j[U].use) || se.uses.push(j[U].use), j[U].use !== se.uses[0]) {
        H = se;
        break;
      }
      ne = oe, ue = j[U].step;
    }
    H ? H.copies.push(I) : g(ne, ue, I), k.add(I);
  }
  for (const q of n)
    k.has(q) || g("", 0, q);
  const S = /* @__PURE__ */ new Map(), w = (q, I) => {
    let j = S.get(q);
    return j || S.set(q, j = su(o(q))), j.get(I);
  }, _ = [], D = [], N = (q, I, j = 0) => {
    if (j > 64)
      return;
    const ne = b.get(q) ?? /* @__PURE__ */ new Map(), ue = [...f.values()].filter((J) => J.parent === q), H = [.../* @__PURE__ */ new Set([...ne.keys(), ...ue.map((J) => J.step)])].sort((J, oe) => J - oe), U = I ? I.file : i;
    for (const J of H) {
      const oe = ue.filter((le) => le.step === J);
      for (const le of oe)
        D.push({ id: le.id, name: s(le.file).slice(0, 160), ...le.uses.length > 1 ? { count: Math.min(le.uses.length, 999) } : {}, ...le.copies.length ? { copies: le.copies } : {} }), N(le.key, le, j + 1);
      const se = ne.get(J) ?? [], pe = w(U, J);
      (se.length || oe.length) && _.push({ id: ve(), bodies: se, ...I ? { sub: I.id } : {}, ...oe.length ? { add: oe.map((le) => le.id) } : {}, ...pe ? { view: pe } : {} });
    }
  };
  N("");
  const K = [...r.origin].some(([q, I]) => I.source === "local" && Fd(o(q)) > 1);
  return { steps: _, subassemblies: D, fileSteps: K ? _.length : 0 };
}
function Ah(e) {
  const t = (o, r = 8) => o.slice(0, r).join(", ") + (o.length > r ? ", …" : ""), n = (o, r) => o.length ? [r(t(o))] : [];
  return [
    h`Imported ${e.title} (LDraw): ${e.bodies} bodies from ${e.parts} parts, ${e.triangles} triangles, ${e.sizeMm.join(" × ")} mm.`,
    ...e.surfaces.length ? [h`${e.surfaces.length} parts came in as reference surfaces (shown, not printed or exported).`] : [],
    ...n(e.surfaces.filter((o) => o.reason === "opening").map((o) => o.name), (o) => h`Open, because closing them would cover something one can see: ${o}.`),
    ...n(e.surfaces.filter((o) => o.reason === "unclosed").map((o) => o.name), (o) => h`Open, because their gaps do not bound a surface: ${o}.`),
    ...n(e.approximate.filter((o) => o.closedSide).map((o) => o.closedMm2 ? `${o.name} (${o.closedMm2} mm²)` : o.name), (o) => h`Closed where the file leaves a side open, so the volume is approximate: ${o}.`),
    ...n(e.approximate.filter((o) => o.hiddenMm2 >= 1).map((o) => `${o.name} (${o.hiddenMm2} mm²)`), (o) => h`Closed inside, where nobody sees it, so the volume is approximate: ${o}.`),
    ...n(e.approximate.filter((o) => o.sheetsMm2).map((o) => `${o.name} (${o.sheetsMm2} mm²)`), (o) => h`Sheets without thickness made ${uu} mm thick: ${o}.`),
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
const na = 5e5, Vn = (e, t = 240) => e.replace(/[\u0000-\u001f\u007f\u2028\u2029]+/g, " ").replace(/\s+/g, " ").trim().slice(0, t);
function zd(e) {
  const t = (Math.round(e * 1e4) / 1e4).toFixed(4).replace(/\.?0+$/, "");
  return t === "-0" ? "0" : t;
}
function Ud(e) {
  return `${e.replace(/\.dat$/i, "").normalize("NFKD").replace(/[^A-Za-z0-9_-]+/g, "-").replace(/^-+|-+$/g, "").slice(0, 60).toLowerCase() || "part"}.dat`;
}
function Vd(e, t = {}) {
  const n = e.filter((w) => w.indices.length);
  if (!n.length)
    throw new vt(h("There is no solid body to export as an LDraw part."));
  if (n.reduce((w, _) => w + _.indices.length / 3, 0) > na)
    throw new vt(h`The bodies have more than ${na} triangles, the limit for an LDraw part.`);
  const o = t.edgeAngle ?? 30;
  if (!Number.isFinite(o) || o < 0 || o > 180)
    throw new vt(h("The edge angle must be between 0 and 180 degrees."));
  const r = new Set(n.map((w) => w.color.toLowerCase())).size > 1, s = 1 / pi, i = n.map((w) => {
    const _ = r && /^#[0-9a-f]{6}$/i.test(w.color) ? `0x2${w.color.slice(1).toUpperCase()}` : "16", D = w.positions, N = [];
    for (let K = 0; K < w.indices.length; K += 3) {
      const q = [];
      for (let I = 0; I < 3; I++) {
        const j = w.indices[K + I] * 3;
        q.push(D[j] * s, -D[j + 2] * s, D[j + 1] * s);
      }
      N.push({ c: _, v: q });
    }
    return N;
  }), a = i.flat();
  if ((t.origin ?? "bottom-center") === "bottom-center") {
    const { min: w, max: _ } = Zo(a), D = [-(w[0] + _[0]) / 2, -_[1], -(w[2] + _[2]) / 2];
    for (const { v: N } of a)
      for (let K = 0; K < 9; K++)
        N[K] += D[K % 3];
  }
  const { size: c } = Zo(a), f = Ud(t.name ?? t.title ?? n[0].name), b = [`0 ${Vn(t.title ?? n[0].name) || "Part"}`, `0 Name: ${f}`, `0 Author: ${Vn(t.author ?? "") || "CrispCAD user"}`, "0 !LDRAW_ORG Unofficial_Part"];
  t.license && Vn(t.license) && b.push(`0 !LICENSE ${Vn(t.license)}`), b.push("", "0 BFC CERTIFY CCW", "", "0 // Exported by CrispCAD");
  for (const w of t.credits ?? [])
    for (const _ of w.split(/\r?\n/))
      Vn(_, 4100) && b.push(`0 // ${Vn(_, 4100)}`);
  const g = { triangles: 0, edgeLines: 0, conditionalLines: 0, sizeLdu: c.map((w) => +w.toFixed(2)), sizeMm: [c[0], c[2], c[1]].map((w) => +(w * pi).toFixed(2)), watertight: !0, boundaryEdges: 0, nonManifoldEdges: 0, inconsistentlyOrientedEdges: 0 }, k = [], S = Math.cos(o * Math.PI / 180);
  for (const w of i) {
    const _ = fu(w, 1e-3), { verts: D, faces: N } = _, K = (ne) => D[ne].map(zd).join(" "), q = Ia(_);
    g.triangles += N.length, g.boundaryEdges += q.boundaryEdges, g.nonManifoldEdges += q.nonManifoldEdges, g.inconsistentlyOrientedEdges += q.inconsistentlyOrientedEdges, q.watertight || (g.watertight = !1);
    for (const [ne, ue, H, U] of N)
      b.push(`3 ${U} ${K(ne)} ${K(ue)} ${K(H)}`);
    const I = N.map(([ne, ue, H]) => du([...D[ne], ...D[ue], ...D[H]])), j = /* @__PURE__ */ new Map();
    N.forEach(([ne, ue, H], U) => {
      for (const [J, oe, se] of [[ne, ue, H], [ue, H, ne], [H, ne, ue]]) {
        const pe = J < oe ? `${J},${oe}` : `${oe},${J}`;
        let le = j.get(pe);
        le || j.set(pe, le = { p: J, q: oe, faces: [] }), le.faces.push({ f: U, opposite: se });
      }
    });
    for (const ne of j.values()) {
      const ue = I[ne.faces[0].f], H = ne.faces[1] && I[ne.faces[1].f], U = ue && H ? ue[0] * H[0] + ue[1] * H[1] + ue[2] * H[2] : 1;
      ne.faces.length !== 2 || U < S ? (k.push(`2 24 ${K(ne.p)} ${K(ne.q)}`), g.edgeLines++) : t.conditionalLines && U < 0.99999 && (k.push(`5 24 ${K(ne.p)} ${K(ne.q)} ${K(ne.faces[0].opposite)} ${K(ne.faces[1].opposite)}`), g.conditionalLines++);
    }
  }
  return k.length && b.push(""), { name: f, mime: "application/x-ldraw", text: [...b, ...k].join(`\r
`) + `\r
`, report: g };
}
function Eh(e) {
  const t = e.report;
  return [
    h`${e.name}: ${t.triangles} triangles, ${t.edgeLines} edge lines, ${t.conditionalLines} conditional lines, ${t.sizeMm.join(" × ")} mm (${t.sizeLdu.join(" × ")} LDU).`,
    ...t.watertight ? [] : [h`Not a closed solid: ${t.boundaryEdges} open, ${t.nonManifoldEdges} non-manifold edges.`]
  ].join(`
`);
}
function Ch(e, t, n, o = {}) {
  const r = n.length ? t.filter((g) => n.includes(g.id)) : t.filter((g) => !g.reference && !g.hole), s = r.find((g) => g.reference || g.hole);
  if (s)
    throw new vt(h`${s.name} is a reference body or a hole and cannot be exported as an LDraw part.`);
  const i = Ru(e, "ldraw", { rootIds: r.map((g) => g.id), nonCommercial: o.nonCommercial }).records.flatMap(({ asset: g, modificationNotes: k }) => [
    `Contains "${g.title}" by ${g.author} (${g.sourceUrl}), licence ${g.licence.spdx}.`,
    `Attribution: ${g.licence.attribution}`,
    `Changes: ${k} Exported from a CrispCAD model, possibly edited further.`
  ]), a = o.title ?? (r.length === 1 ? r[0].name : e.title), { keepOrigin: c, nonCommercial: f, ...b } = o;
  return Vd(r, { ...b, title: a, ...c ? { origin: "keep" } : {}, credits: i });
}
class un extends Error {
  constructor(t) {
    super(t), this.name = "KicadError";
  }
}
function Jd(e, t = 64) {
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
        throw new un(h("The KiCad PCB file is nested too deeply."));
      const c = [];
      if (n.length)
        n[n.length - 1].push(c);
      else {
        if (o !== void 0)
          throw new un(h("The KiCad PCB file has unexpected trailing data."));
        o = c;
      }
      n.push(c), r++;
      continue;
    }
    if (i === ")") {
      if (!n.length)
        throw new un(h("The KiCad PCB file has an unmatched closing parenthesis."));
      n.pop(), r++;
      continue;
    }
    if (!n.length)
      throw new un(h("The KiCad PCB file must start with (kicad_pcb ...)."));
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
        throw new un(h("The KiCad PCB file has an unterminated string."));
      n[n.length - 1].push(c);
      continue;
    }
    const a = r;
    for (; r < s && e[r] > " " && e[r] !== "(" && e[r] !== ")" && e[r] !== '"'; )
      r++;
    n[n.length - 1].push(e.slice(a, r));
  }
  if (n.length || !Array.isArray(o) || o[0] !== "kicad_pcb")
    throw new un(h("The file is not a valid KiCad PCB (.kicad_pcb)."));
  return o;
}
const yc = (e) => Array.isArray(e), rt = (e, t) => e.find((n) => Array.isArray(n) && n[0] === t), fn = (e, t) => e.filter((n) => Array.isArray(n) && n[0] === t), Gt = (e, t) => {
  if (!e || typeof e[t] != "string")
    return;
  const n = Number(e[t]);
  return Number.isFinite(n) ? n : void 0;
}, Lt = (e, t) => e && typeof e[t] == "string" ? e[t] : void 0, pt = (e) => {
  const t = Gt(e, 1), n = Gt(e, 2);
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
function qd(e, t, n, o = 16) {
  const r = e[0], s = e[1], i = t[0], a = t[1], c = n[0], f = n[1], b = 2 * (r * (a - f) + i * (f - s) + c * (s - a));
  if (Math.abs(b) < 1e-9)
    return [e, t, n];
  const g = r * r + s * s, k = i * i + a * a, S = c * c + f * f, w = (g * (a - f) + k * (f - s) + S * (s - a)) / b, _ = (g * (c - i) + k * (r - c) + S * (i - r)) / b, D = Math.hypot(r - w, s - _), N = Math.atan2(s - _, r - w), K = Math.atan2(a - _, i - w), q = Math.atan2(f - _, c - w), I = (J) => (J % (2 * Math.PI) + 2 * Math.PI) % (2 * Math.PI), j = I(K - N), ne = I(q - N), ue = j <= ne ? ne : ne - 2 * Math.PI, H = Math.max(4, Math.min(48, Math.ceil(Math.abs(ue) / (2 * Math.PI) * o * 4))), U = [];
  for (let J = 0; J <= H; J++) {
    const oe = N + ue * J / H;
    U.push([w + D * Math.cos(oe), _ + D * Math.sin(oe)]);
  }
  return U[0] = e, U[U.length - 1] = n, U;
}
function Yd(e, t = 0.08) {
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
        const k = n[g], S = Zt(i, k[0]), w = Zt(i, k[k.length - 1]);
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
function Kd(e, t, n = 48) {
  const o = [];
  for (let r = 0; r < n; r++) {
    const s = 2 * Math.PI * r / n;
    o.push([e[0] + t * Math.cos(s), e[1] + t * Math.sin(s)]);
  }
  return o;
}
function Wd(e, t, n = 24) {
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
function Xd(e) {
  for (const t of fn(e, "property")) {
    const n = (Lt(t, 1) ?? "").trim().toLowerCase();
    if (n === "height" || n === "height_mm" || n === "3d_height" || n === "z_height") {
      const o = (Lt(t, 2) ?? "").trim().replace(/\s*mm$/i, ""), r = Number(o);
      if (Number.isFinite(r) && r > 0 && r <= 500)
        return r;
    }
  }
}
function Hd(e, t, n, o) {
  const r = t.toLowerCase(), s = e.toUpperCase();
  return /mountinghole|fiducial|testpoint|logo|silkscreen/.test(r) || /^(H|MH|TP|FID)\d/.test(s) ? 0 : /usb|hdmi|rj45|ethernet|jack|barrel|dc_jack|jst|molex|pinheader|pinsocket|terminalblock|din|sma|bnc/.test(r) || /^(J|CN|CON|P)\d/.test(s) ? /usb_c|usb-c/.test(r) ? 3.5 : 8.5 : /sw_|switch|button|tact|push|slide/.test(r) || /^(SW|BTN|S)\d/.test(s) ? 5 : /relay|transformer|buzzer|speaker|battery|holder/.test(r) ? 10 : /cp_radial|electrolytic|to-220|to-92|dip|sip/.test(r) ? 8 : /qfn|qfp|soic|tssop|ssop|bga|sot|ic|esp32|stm32|atmega|mcu/.test(r) || /^(U|IC)\d/.test(s) ? Math.min(4, Math.max(1.2, Math.min(n, o) * 0.25)) : /led|diode|0402|0603|0805|1206/.test(r) || /^(R|C|L|D|LED|FB|Q)\d/.test(s) ? 1.5 : 2.5;
}
function ra(e, t) {
  const n = t * Math.PI / 180, o = Math.cos(n), r = Math.sin(n);
  return [e[0] * o - e[1] * r, e[0] * r + e[1] * o];
}
function Gd(e, t) {
  const n = t === "bottom" ? [["B.CrtYd"], ["B.Fab"], ["B.SilkS", "B.Silkscreen"]] : [["F.CrtYd"], ["F.Fab"], ["F.SilkS", "F.Silkscreen"]];
  for (const a of n) {
    let c = 1 / 0, f = -1 / 0, b = 1 / 0, g = -1 / 0;
    const k = (w, _) => {
      w < c && (c = w), w > f && (f = w), _ < b && (b = _), _ > g && (g = _);
    }, S = (w) => {
      const _ = Lt(rt(w, "layer"), 1);
      return _ !== void 0 && a.includes(_);
    };
    for (const w of e) {
      if (!yc(w))
        continue;
      const _ = w[0];
      if ((_ === "fp_line" || _ === "fp_rect") && S(w)) {
        const D = pt(rt(w, "start")), N = pt(rt(w, "end"));
        D && k(D[0], D[1]), N && k(N[0], N[1]);
      } else if (_ === "fp_circle" && S(w)) {
        const D = pt(rt(w, "center")), N = pt(rt(w, "end"));
        if (D && N) {
          const K = Zt(D, N);
          k(D[0] - K, D[1] - K), k(D[0] + K, D[1] + K);
        }
      } else if (_ === "fp_poly" && S(w)) {
        const D = rt(w, "pts");
        if (D)
          for (const N of fn(D, "xy")) {
            const K = pt(N);
            K && k(K[0], K[1]);
          }
      }
    }
    if (Number.isFinite(c) && f - c > 0.1 && g - b > 0.1)
      return { minX: c, maxX: f, minY: b, maxY: g };
  }
  let o = 1 / 0, r = -1 / 0, s = 1 / 0, i = -1 / 0;
  for (const a of fn(e, "pad")) {
    const c = pt(rt(a, "at")), f = rt(a, "size"), b = (Gt(f, 1) ?? 0) / 2, g = (Gt(f, 2) ?? b * 2) / 2;
    c && (o = Math.min(o, c[0] - b), r = Math.max(r, c[0] + b), s = Math.min(s, c[1] - g), i = Math.max(i, c[1] + g));
  }
  return Number.isFinite(o) && r - o > 0.1 && i - s > 0.1 ? { minX: o, maxX: r, minY: s, maxY: i } : null;
}
function Ih(e, t, n = {}) {
  const o = n.maxBytes ?? 16777216, r = typeof t == "string" ? t : new TextDecoder().decode(t);
  if (r.length > o)
    throw new un(h`The KiCad PCB file exceeds the ${(o / (1024 * 1024)).toFixed(0)} MiB limit.`);
  const s = Jd(r), i = n.minHoleMm ?? 1.2, a = rt(s, "general"), c = n.thicknessMm ?? Gt(rt(a ?? [], "thickness"), 1) ?? 1.6;
  if (!(c >= 0.1 && c <= 50))
    throw new un(h("The KiCad board thickness must lie between 0.1 and 50 mm."));
  const f = [], b = [];
  for (const ae of s) {
    if (!yc(ae))
      continue;
    const re = ae[0];
    if (Lt(rt(ae, "layer"), 1) === "Edge.Cuts") {
      if (re === "gr_rect") {
        const ee = pt(rt(ae, "start")), me = pt(rt(ae, "end"));
        if (ee && me) {
          const Pe = Math.min(ee[0], me[0]), Ye = Math.max(ee[0], me[0]), R = Math.min(ee[1], me[1]), O = Math.max(ee[1], me[1]);
          Ye - Pe > 1e-4 && O - R > 1e-4 && f.push([[Pe, R], [Ye, R], [Ye, O], [Pe, O]]);
        }
      } else if (re === "gr_circle") {
        const ee = pt(rt(ae, "center")), me = pt(rt(ae, "end"));
        if (ee && me) {
          const Pe = Zt(ee, me);
          Pe > 1e-4 && f.push(Kd(ee, Pe));
        }
      } else if (re === "gr_poly") {
        const ee = rt(ae, "pts");
        if (ee) {
          const me = fn(ee, "xy").map(pt).filter((Pe) => !!Pe);
          me.length >= 3 && f.push(me);
        }
      } else if (re === "gr_line") {
        const ee = pt(rt(ae, "start")), me = pt(rt(ae, "end"));
        ee && me && Zt(ee, me) > 1e-5 && b.push([ee, me]);
      } else if (re === "gr_arc") {
        const ee = pt(rt(ae, "start")), me = pt(rt(ae, "mid")), Pe = pt(rt(ae, "end"));
        if (ee && me && Pe)
          b.push(qd(ee, me, Pe));
        else if (ee && Pe) {
          const Ye = Gt(rt(ae, "angle"), 1);
          if (Ye !== void 0) {
            const R = Zt(ee, Pe), O = Math.atan2(Pe[1] - ee[1], Pe[0] - ee[0]), B = -Ye * Math.PI / 180, xe = Math.max(4, Math.min(48, Math.ceil(Math.abs(B) / (2 * Math.PI) * 64))), F = [];
            for (let ye = 0; ye <= xe; ye++) {
              const ge = O + B * ye / xe;
              F.push([ee[0] + R * Math.cos(ge), ee[1] + R * Math.sin(ge)]);
            }
            b.push(F);
          }
        }
      }
    }
  }
  if (f.push(...Yd(b)), !f.length)
    throw new un(h("The KiCad PCB has no closed board outline on Edge.Cuts."));
  f.sort((ae, re) => Math.abs(hr(re)) - Math.abs(hr(ae)));
  const g = f[0], k = f.slice(1), S = g.map((ae) => ae[0]), w = g.map((ae) => ae[1]), _ = Math.min(...S), D = Math.max(...S), N = Math.min(...w), K = Math.max(...w), q = (_ + D) / 2, I = (N + K) / 2, j = D - _, ne = K - N, ue = (ae) => [Number((ae[0] - q).toFixed(4)), Number((ae[1] - I).toFixed(4))], H = g.map(ue);
  hr(H) < 0 && H.reverse();
  const U = k.map((ae) => {
    const re = ae.map(ue);
    return hr(re) > 0 && re.reverse(), re;
  }), J = [...fn(s, "footprint"), ...fn(s, "module")], oe = [], se = [];
  let pe = 0, le = 0, p = 0;
  for (const ae of J) {
    const re = Lt(ae, 1) ?? "", te = rt(ae, "at"), ee = pt(te) ?? [0, 0], me = Gt(te, 3) ?? 0, Ye = (Lt(rt(ae, "layer"), 1) ?? "F.Cu") === "B.Cu" ? "bottom" : "top";
    let R = "", O = "";
    for (const Ie of fn(ae, "property")) {
      const Se = Lt(Ie, 1), De = Lt(Ie, 2) ?? "";
      Se === "Reference" ? R = De : Se === "Value" && (O = De);
    }
    if (!R || !O)
      for (const Ie of fn(ae, "fp_text")) {
        const Se = Lt(Ie, 1), De = Lt(Ie, 2) ?? "";
        Se === "reference" && !R ? R = De : Se === "value" && !O && (O = De);
      }
    for (const Ie of fn(ae, "pad")) {
      const Se = Lt(Ie, 2);
      if (Se !== "thru_hole" && Se !== "np_thru_hole")
        continue;
      const De = rt(Ie, "drill");
      if (!De)
        continue;
      const _e = Lt(De, 1) === "oval", ze = Gt(De, _e ? 2 : 1), Ze = _e ? Gt(De, 3) : void 0;
      if (ze === void 0 || ze <= 0)
        continue;
      if (Math.max(ze, Ze ?? ze) < i) {
        pe++;
        continue;
      }
      const ft = rt(Ie, "at"), Ft = pt(ft) ?? [0, 0], rn = Gt(ft, 3) ?? 0, Qn = ra(Ft, me), Tn = ee[0] + Qn[0] - q, er = ee[1] + Qn[1] - I;
      if (_e && Ze !== void 0 && Math.abs(ze - Ze) > 0.05) {
        const Mr = Math.max(ze, Ze), kr = Math.min(ze, Ze), pn = rn + (Ze > ze ? 90 : 0);
        oe.push({
          xMm: Number(Tn.toFixed(4)),
          yMm: Number(er.toFixed(4)),
          diameterMm: kr,
          slotLengthMm: Mr,
          angleDeg: Number(pn.toFixed(3)),
          plated: Se === "thru_hole"
        });
      } else
        oe.push({
          xMm: Number(Tn.toFixed(4)),
          yMm: Number(er.toFixed(4)),
          diameterMm: ze,
          plated: Se === "thru_hole"
        });
    }
    const B = Gd(ae, Ye);
    if (!B)
      continue;
    const xe = B.maxX - B.minX, F = B.maxY - B.minY, ye = Xd(ae), ge = ye ?? Hd(R, re, xe, F);
    if (!(ge > 0))
      continue;
    ye !== void 0 ? le++ : p++;
    const he = [(B.minX + B.maxX) / 2, (B.minY + B.maxY) / 2], we = ra(he, me);
    se.push({
      reference: R || re || "Part",
      value: O,
      footprint: re,
      side: Ye,
      xMm: Number((ee[0] + we[0] - q).toFixed(4)),
      yMm: Number((ee[1] + we[1] - I).toFixed(4)),
      widthMm: Number(xe.toFixed(3)),
      depthMm: Number(F.toFixed(3)),
      heightMm: Number(ge.toFixed(3)),
      heightSource: ye !== void 0 ? "property" : "estimated"
    });
  }
  const m = e.replace(/\.kicad_pcb$/i, "").trim() || "KiCad board", y = wr(m);
  y.sketches = {};
  const d = ve(), $ = {
    version: 1,
    id: d,
    name: `${m} outline`,
    plane: "XY",
    profile: { kind: "outline", id: ve(), points: H }
  };
  y.sketches[d] = $;
  const P = ve(), z = {
    id: P,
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
  y.nodes[P] = z;
  let Q = P;
  const Y = [], fe = c + 1;
  for (const ae of U) {
    const re = ve(), te = ve(), ee = hr(ae) < 0 ? [...ae].reverse() : ae;
    y.sketches[te] = {
      version: 1,
      id: te,
      name: "Board cutout",
      plane: "XY",
      profile: { kind: "outline", id: ve(), points: ee }
    }, y.nodes[re] = {
      id: re,
      kind: "extrusion",
      featureVersion: 1,
      sketchId: te,
      distance: fe,
      symmetric: !1,
      name: "Board cutout",
      color: "#2d7a47",
      transform: { position: [0, 0, -0.5], rotation: [0, 0, 0], scale: [1, 1, 1] },
      reference: !0
    }, Y.push(re);
  }
  for (const ae of oe) {
    const re = ve();
    if (ae.slotLengthMm && ae.slotLengthMm > ae.diameterMm) {
      const te = ve();
      y.sketches[te] = {
        version: 1,
        id: te,
        name: "Slot hole",
        plane: "XY",
        profile: { kind: "outline", id: ve(), points: Wd(ae.slotLengthMm, ae.diameterMm) }
      }, y.nodes[re] = {
        id: re,
        kind: "extrusion",
        featureVersion: 1,
        sketchId: te,
        distance: fe,
        symmetric: !1,
        name: "Slot hole",
        color: "#2d7a47",
        transform: { position: [ae.xMm, ae.yMm, -0.5], rotation: [0, 0, ae.angleDeg ?? 0], scale: [1, 1, 1] },
        reference: !0
      };
    } else
      y.nodes[re] = {
        id: re,
        kind: "cylinder",
        radius: ae.diameterMm / 2,
        height: fe,
        segments: 32,
        name: "Board hole",
        color: "#2d7a47",
        transform: { position: [ae.xMm, ae.yMm, c / 2], rotation: [0, 0, 0], scale: [1, 1, 1] },
        reference: !0
      };
    Y.push(re);
  }
  if (Y.length) {
    const ae = ve();
    y.nodes[ae] = {
      id: ae,
      kind: "boolean",
      operation: "subtract",
      inputs: [P, ...Y],
      name: `${m} PCB`,
      color: "#2d7a47",
      transform: at(),
      reference: !0
    }, Q = ae;
  }
  if (y.roots.push(Q), se.length) {
    const ae = [];
    for (const re of se) {
      const te = ve(), ee = re.side === "top" ? c + re.heightMm / 2 : -re.heightMm / 2;
      y.nodes[te] = {
        id: te,
        kind: "box",
        size: [re.widthMm, re.depthMm, re.heightMm],
        name: re.value ? `${re.reference} (${re.value})` : re.reference,
        color: "#3b4252",
        transform: { position: [re.xMm, re.yMm, ee], rotation: [0, 0, 0], scale: [1, 1, 1] },
        reference: !0
      }, ae.push(te);
    }
    if (ae.length === 1)
      y.roots.push(ae[0]);
    else {
      const re = ve();
      y.nodes[re] = {
        id: re,
        kind: "boolean",
        operation: "union",
        inputs: ae,
        name: `${m} components`,
        color: "#3b4252",
        transform: at(),
        reference: !0
      }, y.roots.push(re);
    }
  }
  return y.version = Math.max(y.version, 16), {
    fragment: Ht(y),
    report: {
      fileName: e,
      sizeMm: [Number(j.toFixed(3)), Number(ne.toFixed(3)), Number(c.toFixed(3))],
      offsetMm: [Number(q.toFixed(3)), Number(I.toFixed(3))],
      cutoutCount: U.length,
      holeCount: oe.length,
      skippedSmallHoles: pe,
      componentCount: se.length,
      explicitHeightCount: le,
      estimatedHeightCount: p,
      holes: oe,
      components: se
    }
  };
}
function jh(e) {
  const [t, n, o] = e.sizeMm;
  return `${[
    h`Imported KiCad board ${e.fileName} as reference: ${t.toFixed(1)} × ${n.toFixed(1)} × ${o.toFixed(2)} mm`,
    h`${String(e.holeCount)} holes${e.cutoutCount ? h`, ${String(e.cutoutCount)} cutouts` : ""}`,
    h`${String(e.componentCount)} components (${String(e.explicitHeightCount)} explicit heights, ${String(e.estimatedHeightCount)} estimated)`
  ].join("; ")}.`;
}
export {
  is as ATTRIBUTION_3MF_PARTS,
  Th as BrepFormatError,
  Nh as DEFAULT_FDM_SLICE_SETTINGS,
  up as DEFAULT_PRINTABILITY_SETTINGS,
  Np as DEFAULT_VIEW,
  Ph as FREECAD_LIMITS_DESKTOP,
  Rh as FREECAD_LIMITS_TABLET,
  Lh as FreecadError,
  _h as GeometryResourceLimitError,
  Fh as IDENTITY_PLACEMENT,
  un as KicadError,
  Pd as LDRAW_LIMITS_DESKTOP,
  $h as LDRAW_LIMITS_TABLET,
  Bh as LDRAW_MIRROR_URL,
  zf as LOST_VOLUME_SHARE,
  uc as LYL_LIMITS_DESKTOP,
  xh as LYL_LIMITS_TABLET,
  zo as LYL_READER_VERSION,
  cd as LYL_SCHEMAS,
  vt as LdrawError,
  ea as LdrawMissingError,
  Nt as LylError,
  kp as MAX_MANUFACTURING_FINDINGS,
  Ep as MAX_OVERLAP_BODIES,
  gh as MESH_IMPORT_FORMATS,
  Tf as MODEL_LIBRARY_MESH_CHECK_VERSION,
  oo as MODEL_LIBRARY_MESH_MAX_BYTES,
  Hn as MODEL_LIBRARY_MESH_MAX_TRIANGLES,
  fp as PRINTABILITY_CHECK_VERSION,
  Lf as RENDER_VIEWS,
  zh as SLICER_ROLE_INFILL,
  Uh as SLICER_ROLE_INNER_WALL,
  Vh as SLICER_ROLE_OUTER_WALL,
  Jh as SLICER_ROLE_SKIN,
  qh as SLICER_ROLE_SKIRT,
  dp as TriangleBvh,
  Yh as assemblyCutJogs,
  Kh as blobSource,
  Pp as bookletPdf,
  $p as checkManufacturing,
  jp as checkMechanism,
  Hl as checkMeshTopology,
  hp as checkMinWall,
  Pf as checkModelLibrarySTL,
  pp as checkPrintability,
  hh as compareModelChange,
  _p as composePlacements,
  Wh as createGeometryKernel,
  ph as describeLoss,
  mh as describePieces,
  Ji as encodePNG,
  Xh as entriesLdrawLibrary,
  ih as export3MF,
  ah as exportAttributed3MF,
  ch as exportAttributedSTL,
  Ch as exportDocumentLdraw,
  Vd as exportLdrawPart,
  bp as exportMeshIssues,
  Wf as exportOBJ,
  bh as exportOBJArchive,
  Df as exportSTL,
  ad as exportURDF,
  wh as exportURDFArchive,
  Hh as firstMaterial,
  wp as formatExportMeshIssues,
  jh as formatKicadReport,
  Eh as formatLdrawExport,
  Ah as formatLdrawReport,
  kh as formatLylReport,
  Gh as getBundledFontData,
  td as import3MF,
  lc as importMeshFile,
  Kf as importOBJ,
  Hf as importPLY,
  rc as importSTL,
  fh as insertKcadCatalogModel,
  lh as insertModelLibrarySTL,
  uh as insertModelLibrarySource,
  hu as inspectBodies,
  Sp as inspectSurfaceBlends,
  Fp as invertPlacement,
  Zh as isFreecadFileName,
  Bp as isIdentityPlacement,
  Rf as kcadCatalogFragment,
  Ih as kicadImport,
  Ud as ldrawFileName,
  Sh as ldrawImport,
  Qh as ldrawLibraryPath,
  Ld as ldrawPartName,
  Mh as lylImport,
  pu as massProperties,
  Cp as materialMeasures,
  Dp as measureDesign,
  yh as meshFileFragment,
  Uf as meshPieces,
  ep as normalizeFdmSettings,
  tp as openLdrawMirror,
  np as openZipLdrawLibrary,
  oc as orientShells,
  vh as packLdrawModel,
  rp as packedColor,
  Yf as parseMTL,
  zp as planFreecadImport,
  op as probeSections,
  Rp as rasterize,
  sp as readBrepTopology,
  ip as readFreecadDocument,
  $d as readLylMesh,
  fd as readLylProject,
  dh as renderBodies,
  gp as repairMesh,
  Up as rotateVector,
  Gr as scriptParts,
  ap as sectionFrame,
  Vp as sketchIslands,
  Jp as sketchLoops,
  cp as sliceBodiesForFdm,
  xp as symmetricEigen
};
