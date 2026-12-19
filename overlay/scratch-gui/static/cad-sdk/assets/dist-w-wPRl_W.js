var Uc = Object.defineProperty;
var Jc = (e, t, n) => t in e ? Uc(e, t, { enumerable: !0, configurable: !0, writable: !0, value: n }) : e[t] = n;
var Pe = (e, t, n) => Jc(e, typeof t != "symbol" ? t + "" : t, n);
import { r as Dt, b7 as Vt, $ as cn, t as p, b8 as yt, aJ as ao, ag as ks, b9 as cr, ba as Rr, b1 as on, bb as Cr, bc as ga, bd as Vc, aS as Se, be as qc, bf as Kc, bg as Ws, bh as Eo, bi as Yc, bj as Gs, bk as Lr, bl as Xs, bm as Hs, bn as ya, bo as Zs, bp as Co, bq as Wc, br as pn, bs as Qs, bt as rs, bu as Gc, bv as co, bw as ba, bx as os, by as Xc, bz as ei, bA as wa, bB as Hc, bC as Zc, u as nr, bD as ti, bE as Qc, bF as ss, bG as ni, bH as ri, bI as el, bJ as tl, bK as nl, bL as rl, bM as xa, bN as Ma, bO as In, ao as ol, aa as sl, bP as il, bQ as vs, bR as al, bS as cl, bT as ll, bU as Fr, bV as $a, bW as ka, bX as ul, bY as oi, bZ as fl, b_ as dl, b$ as si, c0 as va, c1 as gn, c2 as ii, c3 as hl, c4 as ai, c5 as Br, c6 as ml, c7 as Sa, c8 as is, c9 as Aa, aB as ft, ca as ci, cb as pl, cc as zr, cd as gl, ce as as, cf as yl, cg as Ir, ch as Ea, ci as bl, cj as li, ck as ui, cl as fi, cm as di, cn as Ca, co as cs, cp as Ia, cq as wl, b6 as hr, as as hi, cr as mi, cs as xl, ct as Ml, cu as $l, cv as kl, cw as vl, cx as pi, cy as gi, cz as Sl, cA as yi, cB as bi, cC as wi, cD as xi, cE as Al, cF as El, cG as Cl, cH as Il, cI as Mi, cJ as jl, cK as $i, cL as ki, cM as Ol, cN as Dl, cO as Nl, cP as Tl, cQ as _l, aX as vi, cR as Pl, cS as Rl, cT as Ll, cU as Fl, cV as Bl, cW as zl, cX as Ul, cY as ja, cZ as Oa, c_ as Jl, c$ as Vl, d0 as ql, d1 as Kl, d2 as Yl, d3 as Wl, d4 as Da, d5 as Na, at as Gl, d6 as Xl, d7 as Hl, d8 as Zl, N as Ss, d9 as Ta, ad as _a, da as Ql, a3 as eu, db as lr, a0 as or, dc as eo, dd as Pa, de as As, df as kr, dg as Si, dh as tu, di as nu, dj as ru, dk as ou, dl as su, dm as Qt, dn as jr, dp as Ra, dq as iu, dr as au, ds as cu, z as lu, dt as La, aR as Es, w as uu, e as fu, du as jn, dv as du, dw as Bt, dx as hu, dy as Ai, dz as Fa, dA as Ba, dB as Ot, dC as mu, dD as wn, dE as ls, dF as pu, dG as gu, dH as Io, dI as Sr, dJ as yu, dK as bu, dL as wu, dM as xu, dN as Mu, o as Ei } from "./geometry.worker-B6CuyHQO.js";
import { aV as Qh, dO as em, aP as tm, dP as nm, aQ as rm, dQ as om, F as sm, dR as im, a as am, c as cm, S as lm, b as um, d as fm, dS as dm, dT as hm, dU as mm, dV as pm, dW as gm, dX as ym, dY as bm, dZ as wm, n as xm, d_ as Mm, d$ as $m, e0 as km, e1 as vm, aU as Sm, aO as Am, e2 as Em, e3 as Cm } from "./geometry.worker-B6CuyHQO.js";
import { D as jm, P as Om, T as Dm, b as Nm, c as Tm } from "./printability-CZsMwFgm.js";
import { t as $u, b as us, a as ku, m as za, S as vu, c as Su, w as Au, n as Eu } from "./mesh-repair-BlikiEc6.js";
import { r as Pm } from "./mesh-repair-BlikiEc6.js";
import { inspectBodies as Ua, massProperties as Ja } from "./inspect-CL-127tq.js";
import { exportMeshIssues as Lm, formatExportMeshIssues as Fm, symmetricEigen as Bm } from "./inspect-CL-127tq.js";
import { MAX_MANUFACTURING_FINDINGS as Um, checkManufacturing as Jm } from "./manufacturing-iaNHvZ3D.js";
import { inspectSurfaceBlends as qm } from "./blends-_Uo1uGHV.js";
import { MAX_OVERLAP_BODIES as Ym, materialMeasures as Wm } from "./materials-CN9CC_pL.js";
import { checkMechanism as Xm } from "./mechanism-CKy30lIE.js";
import { measureDesign as Zm } from "./design-measure-Dsh5Kbf8.js";
import { D as ep, b as tp, r as np } from "./booklet-DtRY-uxl.js";
import { c as op, i as sp, a as ip, p as ap, r as cp, s as lp, b as up } from "./exact/index-Cyf4Xgp1.js";
const Cu = /* @__PURE__ */ new Set(["__proto__", "prototype", "constructor"]), kt = (e) => !!e && typeof e == "object" && !Array.isArray(e) && (Object.getPrototypeOf(e) === Object.prototype || Object.getPrototypeOf(e) === null);
function Be(e) {
  throw new Error(`Invalid session command: ${e}`);
}
const Bn = (e) => typeof e == "string" && /^[a-zA-Z0-9][a-zA-Z0-9_-]{0,95}$/.test(e) && !Cu.has(e);
function Zt(e, t) {
  Object.keys(e).some((n) => !t.includes(n)) && Be("unsupported property");
}
function Ci(e) {
  (!Array.isArray(e) || e.length > 2e3 || !Array.from(e).every(Bn) || new Set(e).size !== e.length) && Be("expected distinct object identifiers");
}
function Iu(e) {
  const t = /* @__PURE__ */ new Set(), n = [];
  function o(r) {
    if (!(r === null || typeof r == "string" || typeof r == "boolean")) {
      if (typeof r == "number") {
        Number.isFinite(r) || Be("numbers must be finite");
        return;
      }
      !Array.isArray(r) && !kt(r) && Be("values must be JSON data"), n.push({ value: r });
    }
  }
  for (o(e); n.length; ) {
    const r = n.pop();
    if (r.exit) {
      t.delete(r.value);
      continue;
    }
    t.has(r.value) && Be("values must not be cyclic"), t.add(r.value), n.push({ value: r.value, exit: !0 });
    for (const s of Array.isArray(r.value) ? r.value : Object.values(r.value))
      o(s);
  }
}
function Ii(e) {
  (!kt(e) || typeof e.present != "boolean") && Be("expected a before/after value"), Zt(e, e.present ? ["present", "value"] : ["present"]), e.present && (Object.hasOwn(e, "value") || Be("missing value"), Iu(e.value));
}
const Va = (e) => typeof e == "string" && /^[a-zA-Z0-9_-]{1,96}$/.test(e);
function ji(e) {
  (!Array.isArray(e) || e.length > 2e3) && Be("expected joint relationships");
  const t = /* @__PURE__ */ new Set();
  for (const n of e)
    kt(n) || Be("expected joint relationship"), Zt(n, ["id", "bodyA", "bodyB"]), (!Va(n.id) || t.has(n.id) || !Bn(n.bodyA) || !Bn(n.bodyB) || n.bodyA === n.bodyB) && Be("invalid joint relationship"), t.add(n.id);
}
const ju = /^[A-Za-z0-9@][A-Za-z0-9@/._+-]{0,127}$/;
function qa(e) {
  kt(e) || Be("expected kernel identity"), Zt(e, ["id", "package", "version"]), [e.id, e.package, e.version].every((t) => typeof t == "string" && ju.test(t)) || Be("invalid kernel identity");
}
function Ou(e) {
  if (kt(e) || Be("expected command context"), Zt(e, ["sketchJoints", "bodyOperations", "kernel"]), e.sketchJoints === void 0 && e.bodyOperations === void 0 && e.kernel === void 0 && Be("expected command read dependencies"), e.kernel !== void 0 && qa(e.kernel), e.sketchJoints !== void 0) {
    (!Array.isArray(e.sketchJoints) || !e.sketchJoints.length || e.sketchJoints.length > 256) && Be("expected sketch joint context");
    const t = /* @__PURE__ */ new Set();
    for (const n of e.sketchJoints)
      kt(n) || Be("expected sketch joint context"), Zt(n, ["sketchId", "joints"]), (!Bn(n.sketchId) || t.has(n.sketchId)) && Be("expected distinct sketch identifiers"), t.add(n.sketchId), ji(n.joints);
  }
  if (e.bodyOperations !== void 0) {
    (!Array.isArray(e.bodyOperations) || !e.bodyOperations.length || e.bodyOperations.length > 2e3) && Be("expected body operation context");
    const t = /* @__PURE__ */ new Set();
    for (const n of e.bodyOperations) {
      kt(n) || Be("expected body operation context"), Zt(n, ["bodyId", "kind", "joints", "tracers"]), (!Bn(n.bodyId) || t.has(n.bodyId) || n.kind !== "mirror" && n.kind !== "pattern") && Be("expected distinct body operation identifiers"), t.add(n.bodyId), ji(n.joints), (!Array.isArray(n.tracers) || n.tracers.length > 32) && Be("expected tracer relationships");
      const o = /* @__PURE__ */ new Set();
      for (const r of n.tracers)
        kt(r) || Be("expected tracer relationship"), Zt(r, ["id", "bodyId"]), (!Va(r.id) || o.has(r.id) || !Bn(r.bodyId)) && Be("invalid tracer relationship"), o.add(r.id);
    }
  }
}
function lo(e) {
  if ((!kt(e) || e.version !== 1) && Be("unsupported command version"), e.kind === "undo" || e.kind === "redo")
    return Zt(e, ["version", "kind"]), { version: 1, kind: e.kind };
  if (e.kind === "select")
    return Zt(e, ["version", "kind", "ids"]), Ci(e.ids), { version: 1, kind: "select", ids: [...e.ids] };
  e.kind !== "apply" && Be("unknown command kind"), Zt(e, ["version", "kind", "projectId", "label", "changes", "selection", "context"]), (!Bn(e.projectId) || typeof e.label != "string") && Be("missing project identity or label"), Ci(e.selection), e.context !== void 0 && Ou(e.context), (!Array.isArray(e.changes) || !e.changes.length) && Be("expected document changes");
  const t = [];
  for (const r of e.changes) {
    kt(r) || Be("expected a property change"), Zt(r, ["path", "before", "after"]);
    const s = r.path;
    (!Array.isArray(s) || !s.length || s.length > 128 || !Array.from(s).every((i) => typeof i == "string")) && Be("invalid property path"), s[0] === "id" && Be("commands must preserve the project identity"), Ii(r.before), Ii(r.after), un(r.before, r.after) && Be("empty property change"), t.push(s);
  }
  const n = t.map((r) => JSON.stringify(r)).sort();
  new Set(n).size !== n.length && Be("duplicate property path");
  const o = new Set(n);
  for (const r of t)
    for (let s = 1; s < r.length; s++)
      o.has(JSON.stringify(r.slice(0, s))) && Be("overlapping property paths");
  return structuredClone(e);
}
function Du(e) {
  const t = lo(e);
  return t.kind === "undo" || t.kind === "redo" ? t.kind : t.kind === "select" ? `select ${JSON.stringify(t.ids)}` : `apply ${JSON.stringify(t)}`;
}
function Nu(e) {
  const t = /^(\S+)(?:\s+([\s\S]*))?$/.exec(e.trim());
  t || Be("expected a command");
  const n = t[1].toLowerCase(), o = t[2];
  if (n === "undo" || n === "redo")
    return o && Be(`${n} does not accept arguments`), { version: 1, kind: n };
  n !== "apply" && n !== "select" && Be("expected apply, select, undo or redo"), o || Be("missing JSON arguments");
  let r;
  try {
    r = JSON.parse(o);
  } catch {
    Be("malformed JSON arguments");
  }
  if (n === "select")
    return lo({ version: 1, kind: "select", ids: r });
  const s = lo(r);
  return s.kind !== "apply" && Be("apply requires a document command"), s;
}
const Ka = (e) => JSON.parse(JSON.stringify(e)), Oi = (e) => e === void 0 ? { present: !1 } : { present: !0, value: Ka(e) };
function un(e, t) {
  if (e === t)
    return !0;
  const n = (a) => typeof a == "number" && !Number.isFinite(a) ? null : a && typeof a == "object" && !Array.isArray(a) && !kt(a) ? Ka(a) : a, o = n(e), r = n(t);
  if (o === r)
    return !0;
  if (Array.isArray(o) || Array.isArray(r)) {
    if (!Array.isArray(o) || !Array.isArray(r) || o.length !== r.length)
      return !1;
    for (let a = 0; a < o.length; a++)
      if (!un(o[a] === void 0 ? null : o[a], r[a] === void 0 ? null : r[a]))
        return !1;
    return !0;
  }
  if (!kt(o) || !kt(r))
    return !1;
  const s = Object.keys(o).filter((a) => o[a] !== void 0), i = Object.keys(r).filter((a) => r[a] !== void 0);
  return s.length === i.length && s.every((a) => Object.hasOwn(r, a) && un(o[a], r[a]));
}
function Ya(e, t) {
  const n = /* @__PURE__ */ new Map();
  function o(r) {
    if (n.has(r))
      return n.get(r);
    const s = e.nodes[r], i = !!s && (s.kind === "extrusion" || s.kind === "revolution" ? s.sketchId === t : Dt(s).some(o));
    return n.set(r, i), i;
  }
  return (e.joints ?? []).filter((r) => o(r.bodyA) || o(r.bodyB)).map(({ id: r, bodyA: s, bodyB: i }) => ({ id: r, bodyA: s, bodyB: i })).sort((r, s) => r.id < s.id ? -1 : r.id > s.id ? 1 : 0);
}
function Wa(e, t) {
  const n = /* @__PURE__ */ new Map();
  function o(s) {
    if (n.has(s))
      return n.get(s);
    const i = s === t || Dt(e.nodes[s]).some(o);
    return n.set(s, i), i;
  }
  const r = (s, i) => s.id < i.id ? -1 : s.id > i.id ? 1 : 0;
  return {
    joints: (e.joints ?? []).filter((s) => o(s.bodyA) || o(s.bodyB)).map(({ id: s, bodyA: i, bodyB: a }) => ({ id: s, bodyA: i, bodyB: a })).sort(r),
    tracers: (e.tracers ?? []).filter((s) => o(s.bodyId)).map(({ id: s, bodyId: i }) => ({ id: s, bodyId: i })).sort(r)
  };
}
function Di(e) {
  if (e?.kind === "mirror")
    return { kind: e.kind, source: e.source, plane: e.plane, offset: e.offset };
  if (e?.kind === "pattern")
    return { kind: e.kind, source: e.source, pattern: e.pattern };
}
function Tu(e, t, n, o, r) {
  e.id !== t.id && Be("commands must preserve the project identity");
  const s = [];
  function i(l, y, w) {
    if (!un(l, y)) {
      if (kt(l) && kt(y) && w.length < 128) {
        for (const k of /* @__PURE__ */ new Set([...Object.keys(l), ...Object.keys(y)]))
          i(Object.hasOwn(l, k) ? l[k] : void 0, Object.hasOwn(y, k) ? y[k] : void 0, [...w, k]);
        return;
      }
      s.push({ path: w, before: Oi(l), after: Oi(y) });
    }
  }
  i(e, t, []);
  const a = Object.entries(e.sketches ?? {}).filter(([l, y]) => !un(y, t.sketches?.[l])).map(([l]) => ({ sketchId: l, joints: Ya(e, l) })), c = Object.values(e.nodes).flatMap((l) => l.kind !== "mirror" && l.kind !== "pattern" || un(Di(l), Di(t.nodes[l.id])) ? [] : [{ bodyId: l.id, kind: l.kind, ...Wa(e, l.id) }]);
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
function Ni(e, t) {
  let n = e;
  for (const o of t.slice(0, -1)) {
    if (!kt(n) || !Object.hasOwn(n, o))
      throw new Error(`Recorded command is stale at ${t.join(".")}`);
    n = n[o];
  }
  if (!kt(n))
    throw new Error(`Recorded command is stale at ${t.join(".")}`);
  return { parent: n, key: t[t.length - 1] };
}
function _u(e, t = {}) {
  const n = e.context?.kernel;
  if (!n)
    return;
  const o = (t.kernels ?? []).find((r) => r.id === n.id && r.package === n.package);
  if (!o)
    throw new Error(`Recorded command was built with the ${n.id} kernel (${n.package} ${n.version}), which this host does not provide`);
  if (o.version !== n.version)
    throw new Error(`Recorded command is stale: it was built with ${n.package} ${n.version}, but this host has ${o.version}`);
}
function Pu(e, t, n = {}) {
  if (t.projectId !== e.id)
    throw new Error("Recorded command belongs to a different project");
  _u(t, n);
  for (const r of t.context?.sketchJoints ?? [])
    if (!e.sketches || !Object.hasOwn(e.sketches, r.sketchId) || !un(Ya(e, r.sketchId), r.joints))
      throw new Error(`Recorded command is stale: joint relationships changed for sketch ${r.sketchId}`);
  for (const r of t.context?.bodyOperations ?? [])
    if (e.nodes[r.bodyId]?.kind !== r.kind || !un(Wa(e, r.bodyId), { joints: r.joints, tracers: r.tracers }))
      throw new Error(`Recorded command is stale: joint or tracer relationships changed for ${r.kind} ${r.bodyId}`);
  for (const r of t.changes) {
    const { parent: s, key: i } = Ni(e, r.path), a = Object.hasOwn(s, i) ? s[i] : void 0;
    if (r.before.present ? a === void 0 || !un(a, r.before.value) : a !== void 0)
      throw new Error(`Recorded command is stale at ${r.path.join(".")}`);
  }
  const o = structuredClone(e);
  for (const r of t.changes) {
    const { parent: s, key: i } = Ni(o, r.path);
    r.after.present ? Object.defineProperty(s, i, { value: structuredClone(r.after.value), enumerable: !0, writable: !0, configurable: !0 }) : delete s[i];
  }
  return o.id !== e.id && Be("commands must preserve the project identity"), (!kt(o.nodes) || !t.selection.every((r) => Object.hasOwn(o.nodes, r))) && Be("selection refers to a missing object"), o;
}
function Ti(e, t) {
  const n = Du(e);
  function o(r) {
    if (!(!r || typeof r != "object" || Object.isFrozen(r))) {
      Object.freeze(r);
      for (const s of Object.values(r))
        o(s);
    }
  }
  return o(e), Object.freeze({ command: e, text: n, summary: t });
}
const jo = /* @__PURE__ */ new WeakMap();
function Cs(e) {
  if (jo.has(e))
    return jo.get(e);
  let t;
  try {
    const n = cn(e);
    t = { loft: n.usesLoft, smooth: n.usesSmoothLoft, pairing: n.usesLoftPairing };
  } catch {
    t = void 0;
  }
  return t !== void 0 && Object.isFrozen(e) && jo.set(e, t), t;
}
function Ga(e) {
  return Cs(e)?.loft;
}
function Xa(e) {
  return Cs(e)?.smooth;
}
function Ha(e) {
  return Cs(e)?.pairing;
}
function Za(e) {
  return e.version === 1 && Ga(e) === !0;
}
function Ru(e, t) {
  let n = !1, o = !1, r = !1;
  for (const [s, i] of Object.entries(t.nodes)) {
    if (i.kind !== "code")
      continue;
    o || (o = Xa(i.program) === !0), r || (r = Ha(i.program) === !0);
    const a = e.nodes[s], c = a?.kind === "code" ? a.program : void 0;
    if (c && (c === i.program || Vt(c, i.program))) {
      n || (n = i.program.version === 2);
      continue;
    }
    let l = i.program.version;
    c && l === 1 && !Za(c) && (l = 2), l === 2 && Ga(i.program) === !1 && (l = 1), l !== i.program.version && (t.nodes[s] = { ...i, program: { ...i.program, version: l } }), n || (n = l === 2);
  }
  n && t.version < 42 && (t.version = 42), o && t.version < 43 && (t.version = 43), r && t.version < 46 && (t.version = 46);
}
function Lu(e) {
  if (e) {
    if (e.kind === "boolean")
      return e.inputs[0];
    if (e.kind === "exact-feature" || e.kind === "mirror" || e.kind === "pattern" || e.kind === "split")
      return e.source;
  }
}
function _i(e, t) {
  const n = [];
  for (let o = t, r = 0; !e.roots.includes(o) && r < 64; r++) {
    const s = Object.values(e.nodes).find((i) => Dt(i).includes(o));
    if (!s)
      break;
    n.push(s.id), o = s.id;
  }
  return n;
}
function Fu(e, t, n, o = 0) {
  const r = structuredClone(e), s = r.nodes[t];
  if (!s)
    throw new Error(p`Step not found: ${t}`);
  const i = s.kind === "boolean" ? s.inputs[o] : Lu(s);
  if (i) {
    const l = n(i);
    return r.nodes[l.id] = l, s.kind === "boolean" ? s.inputs = s.inputs.map((y, w) => w === o ? l.id : y) : (s.kind === "exact-feature" || s.kind === "mirror" || s.kind === "pattern" || s.kind === "split") && (s.source = l.id), { document: r, insertedId: l.id, downstream: [t, ..._i(r, t)] };
  }
  const a = n(t);
  r.nodes[a.id] = a;
  const c = Object.values(r.nodes).find((l) => l.id !== a.id && Dt(l).includes(t));
  return c ? (c.kind === "boolean" ? c.inputs = c.inputs.map((l) => l === t ? a.id : l) : c.kind === "exact-feature" ? (c.source === t && (c.source = a.id), c.others && (c.others = c.others.map((l) => l === t ? a.id : l))) : (c.kind === "mirror" || c.kind === "pattern" || c.kind === "split") && c.source === t && (c.source = a.id), { document: r, insertedId: a.id, downstream: [c.id, ..._i(r, c.id)] }) : (r.roots = r.roots.map((l) => l === t ? a.id : l), { document: r, insertedId: a.id, downstream: [] });
}
function Bu(e, t) {
  const [n, o, r] = e.scale, s = Math.abs(n - o) < 1e-9 && Math.abs(o - r) < 1e-9, i = t.rotation.some((w) => Math.abs(w) > 1e-9);
  if (!s && i)
    throw new Error(p("The feature was stretched after it was made, so it cannot be removed. Reset its scale first."));
  const a = ao(e.rotation), c = ao(t.rotation), l = [0, 1, 2].flatMap((w) => [0, 1, 2].map((k) => a[3 * w] * c[k] + a[3 * w + 1] * c[3 + k] + a[3 * w + 2] * c[6 + k])), y = e.rotation.every((w) => w === 0) ? [...t.rotation] : i ? ks(l) : [...e.rotation];
  return { position: cr(t.position, e), rotation: y, scale: t.scale.map((w, k) => w * e.scale[k]) };
}
function zu(e, t) {
  const n = e.nodes[t];
  if (n?.kind !== "exact-feature")
    throw new Error(p("Select an exact feature"));
  const o = e.nodes[n.source], r = e.roots.indexOf(t), s = (y) => y === t ? o.id : Array.isArray(y) ? y.map(s) : y && typeof y == "object" ? Object.fromEntries(Object.entries(y).map(([w, k]) => [w, s(k)])) : y, { physics: i, role: a, ...c } = o, l = new Set(e.roots.filter((y) => y !== t).map((y) => e.nodes[y].name));
  e.nodes[o.id] = {
    ...c,
    color: n.color,
    transform: Bu(n.transform, o.transform),
    ...n.physics ? { physics: n.physics } : {},
    ...n.role ? { role: n.role } : {},
    ...r >= 0 ? { name: yt(o.name, l) } : {}
  };
  for (const y of Object.values(e.nodes))
    y.id !== t && ("source" in y && y.source === t || Dt(y).includes(t)) && (e.nodes[y.id] = { ...y, ..."source" in y && y.source === t ? { source: o.id } : {}, ..."inputs" in y ? { inputs: y.inputs.map((w) => w === t ? o.id : w) } : {} });
  r >= 0 && (e.roots[r] = o.id), delete e.nodes[t];
  for (const y of n.others ?? [])
    !e.roots.includes(y) && !Object.values(e.nodes).some((w) => Dt(w).includes(y)) && e.roots.splice(r >= 0 ? e.roots.indexOf(o.id) + 1 : e.roots.length, 0, y);
  e.parametric && (e.parametric.bindings = e.parametric.bindings.filter((y) => y.nodeId !== t));
  for (const y of ["assembly", "joints", "tracers", "drawings"])
    e[y] && (e[y] = s(e[y]));
  return o.id;
}
function Qa(e, t, n) {
  const o = [];
  for (const s of e) {
    const i = { ...structuredClone(s), id: Se(), bodyA: t.get(s.bodyA), bodyB: t.get(s.bodyB) };
    i.control && [...n, ...o].some((a) => a.control?.port === i.control.port) && (i.control = { port: va([...n, ...o]) }), o.push(i);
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
    if (pn(e), e.version < 6 && Object.hasOwn(e, "modelSource"))
      throw new Error(p("Legacy modelSource data cannot be overwritten"));
    In(e), e.version = t;
  }
}
function Fn(e, t) {
  if (ss(t).some((n) => al(n.relations)) && ze(e, cl), t.kind === "region" && t.edgeMatches !== void 0)
    ze(e, 38);
  else if (t.kind === "region" && t.placements !== void 0)
    ze(e, Array.isArray(t.placements) && t.placements.some((n) => n?.referenceEdge !== void 0 || n?.targetEdge !== void 0) ? 37 : 36);
  else if (t.kind === "region" && ll(t))
    ze(e, 35);
  else if (t.kind === "outline" && t.relations !== void 0) {
    const n = new Set(t.relations.map((o) => o.kind));
    ze(e, n.has("arc-tangent") ? 34 : n.has("tangent") ? 33 : n.has("radius") ? 32 : 31);
  } else t.kind === "path" ? ze(e, t.segmentConstraints !== void 0 ? 28 : t.anchors !== void 0 || t.vertexIds !== void 0 ? 16 : 15) : e.version < 3 && (e.version = 3);
}
function Pi(e, t, n, o, r) {
  return ze(e, 12), e.nodes[t] = {
    id: t,
    kind: "revolution",
    featureVersion: 1,
    sketchId: n,
    angle: o.angle,
    ...o.axisOffset === void 0 ? {} : { axisOffset: o.axisOffset },
    name: yt(p("Revolution"), new Set(e.roots.map((s) => e.nodes[s].name))),
    color: "#eea52b",
    transform: { ...ft(), position: r }
  }, e.roots.push(t), [t];
}
const ec = (e) => e === "split" ? {
  selection: p("Select one top-level body to split"),
  joints: p("Detach this body’s joints before splitting it"),
  tracers: p("Remove this body’s motion tracers before splitting it")
} : e === "mirror" ? {
  selection: p("Select one top-level body to mirror"),
  joints: p("Detach this body’s joints before mirroring"),
  tracers: p("Remove this body’s motion tracers before mirroring")
} : e === "exact-feature" ? {
  selection: p("Select a top-level body for the exact feature"),
  joints: p("Detach this body’s joints before adding an exact feature"),
  tracers: p("Remove this body’s motion tracers before adding an exact feature")
} : {
  selection: p("Select one top-level body to pattern"),
  joints: p("Detach this body’s joints before patterning"),
  tracers: p("Remove this body’s motion tracers before patterning")
}, fs = (e, t) => e === "thicken" ? p`Thickened ${t}` : e === "join" ? p`Join of ${t}` : e === "split" ? p`${t}, cut` : e === "sheet-fillet" ? p`Fillet of ${t}` : e === "trim" ? p`${t} trimmed` : e === "fillet" ? p`Fillet of ${t}` : e === "chamfer" ? p`Chamfer of ${t}` : e === "shell" ? p`Shell of ${t}` : e === "draft" ? p`Draft of ${t}` : e === "sheet" ? p`Sheet of ${t}` : e === "flange" ? p("Flange") : e === "bend" ? p("Bend") : e === "hem" ? p("Hem") : e === "extrude" ? p`Extrusion on ${t}` : e === "cut" ? p`Cut in ${t}` : p("Cut-out"), ds = (e) => Ia(e) ? Ca : Jl(e) ? Fl : Vl(e) ? Bl : ql(e) ? zl : Kl(e) ? Ul : Yl(e) ? cs : Wl(e) ? os : Da(e) ? ja : Na(e) ? co : Gl(e.edges) ? Oa : 41;
function mr(e, t, n) {
  const { kind: o, source: r } = n, s = e.nodes[r], i = e.roots.indexOf(r), a = ec(o);
  if (i < 0 || !s || s.reference)
    throw new Error(a.selection);
  if (e.joints?.some((y) => y.bodyA === r || y.bodyB === r))
    throw new Error(a.joints);
  if (e.tracers?.some((y) => y.bodyId === r))
    throw new Error(a.tracers);
  ze(e, o === "mirror" ? 13 : o === "pattern" ? 14 : ds(n));
  const c = s.physics, l = o === "mirror" ? p`Mirror of ${s.name}` : o === "pattern" ? p`Pattern of ${s.name}` : fs(n.operation, s.name);
  return e.nodes[t] = {
    ...n,
    id: t,
    name: yt(l, new Set(e.roots.map((y) => e.nodes[y].name))),
    color: s.color,
    transform: ft(),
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
function pr(e, t, n) {
  En(e, t);
  const o = ec(n), r = (s, i = /* @__PURE__ */ new Set()) => s === t ? !0 : i.has(s) ? !1 : (i.add(s), Dt(e.nodes[s]).some((a) => r(a, i)));
  if (e.joints?.some((s) => r(s.bodyA) || r(s.bodyB)))
    throw new Error(o.joints);
  if (e.tracers?.some((s) => r(s.bodyId)))
    throw new Error(o.tracers);
}
const tc = (e, t, n) => t === n || Dt(e.nodes[t]).some((o) => tc(e, o, n));
function Wn(e) {
  return Object.fromEntries(as.filter((t) => e[t] !== void 0).map((t) => [t, structuredClone(e[t])]));
}
const to = (e) => ({
  ...e,
  ...e.provenance !== void 0 ? { provenance: structuredClone(e.provenance) } : {},
  transform: { position: [...e.transform.position], rotation: [...e.transform.rotation], scale: [...e.transform.scale] },
  ...e.kind === "box" ? { size: [...e.size] } : {},
  ...e.kind === "boolean" ? { inputs: [...e.inputs] } : {},
  ...e.kind === "split" ? { normal: [...e.normal] } : {}
}), Uu = (e, t) => e.kind === "mesh" && t.kind === "mesh" ? e.positions !== t.positions && (e.positions.length !== t.positions.length || !e.positions.every((n, o) => n === t.positions[o])) || e.indices !== t.indices && (e.indices.length !== t.indices.length || !e.indices.every((n, o) => n === t.indices[o])) ? !1 : Vt({ ...e, positions: null, indices: null }, { ...t, positions: null, indices: null }) : Vt(e, t);
function Oo(e, t) {
  for (const n of Object.keys(e))
    delete e[n];
  for (const [n, o] of Object.entries(t))
    Object.defineProperty(e, n, { value: o, enumerable: !0, writable: !0, configurable: !0 });
}
function En(e, t) {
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
      return Dt(i).some(r);
    };
    if (r(n.id))
      throw new Error(p`Edit ${n.name} through its shape parameters, or detach its generator first`);
  }
}
function no(e, t) {
  const n = (o) => {
    const r = e.nodes[o];
    return vs(r) ? r.sketchId === t : Dt(r).some(n);
  };
  if (e.joints?.some((o) => n(o.bodyA) || n(o.bodyB)))
    throw new Error(p("Detach joints before editing their sketches"));
}
function gr(e, t, n) {
  const o = e.sketches?.[t];
  if (!o)
    throw new Error(p("Sketch does not exist"));
  no(e, t);
  const r = { ...o, ...structuredClone(n) };
  if (r.profile.id !== o.profile.id || r.profile.kind !== o.profile.kind)
    throw new Error(p("Keep sketch profile identity and kind when editing"));
  n.profile && (Fn(e, r.profile), il(o.profile, r.profile, Se)), r.artworkProfile !== void 0 && e.version < 40 ? e.version = 40 : r.artworkSourceId !== void 0 && e.version < 39 && (e.version = 39), e.sketches[t] = r;
}
function Do(e) {
  const t = [];
  for (const [n, o] of Object.entries(e.sketches ?? {})) {
    if (o.profile?.kind !== "region" || o.profile.placements === void 0)
      continue;
    const r = nl(o.profile, (s) => nr(s, e));
    r !== o.profile && (e.sketches[n] = { ...o, profile: r }, t.push(n));
  }
  return t;
}
function Ur(e, t) {
  return Object.values(t.sketches ?? {}).flatMap((n) => ss(n.profile).flatMap((o) => {
    if (!o.relations?.length)
      return [];
    const r = e.sketches?.[n.id]?.profile, s = r && ss(r).find((w) => w.id === o.id), i = o === s || Vt(o, s);
    if (i && t.parametric === e.parametric)
      return [];
    const a = ni(o, (w) => nr(w, t), (w) => nr(w, t, "deg"));
    if (i && Vt(a, ni(o, (w) => nr(w, e), (w) => nr(w, e, "deg"))))
      return [];
    const c = { points: o.points, constraints: a.filter((w) => !ri(w)) }, l = a.filter(ri), y = wa(c, o.points);
    return y && el(o.points, o.bulges, l) ? [] : [{ sketch: n, profile: o, request: c, curves: l, chordsSatisfied: y }];
  }));
}
function Ri(e, t, n, o, r = !1) {
  const s = new Map(Object.keys(t.nodes).map((y) => [y, Se()]));
  Math.max(e.version, t.version) >= 5 && (pn(e), pn(t)), t.version >= 8 && e.version < 8 && In(e), !e.roots.length && e.simulation === void 0 && t.version >= 8 && t.simulation && (e.simulation = structuredClone(t.simulation)), e.version = Math.max(e.version, t.version);
  const i = new Map((t.version >= 5 ? t.provenance?.records ?? [] : []).map((y) => [y.id, Se()]));
  t.version >= 5 && t.provenance && (e.provenance = { version: 1, records: [...e.provenance?.records ?? [], ...t.provenance.records.map((y) => ({ ...structuredClone(y), id: i.get(y.id) }))] });
  const a = new Map(Object.keys(t.sketches ?? {}).map((y) => [y, Se()]));
  for (const [y, w] of Object.entries(t.sketches ?? {})) {
    e.sketches ?? (e.sketches = {});
    const k = structuredClone(w);
    k.id = a.get(y), k.profile.id = Se(), delete k.artworkSourceId, delete k.artworkProfile, typeof k.plane == "object" && (k.plane = { face: Aa(k.plane.face, (S) => s.get(S)) }), e.sketches[k.id] = k;
  }
  const c = new Set(e.roots.map((y) => e.nodes[y].name));
  for (const [y, w] of Object.entries(t.nodes)) {
    const k = to(w);
    t.version >= 5 && k.provenance && (k.provenance = k.provenance.map((S) => i.get(S))), k.id = s.get(y), vs(k) && (k.sketchId = a.get(k.sketchId)), k.kind === "exact-feature" && k.sketchId && (k.sketchId = a.get(k.sketchId)), k.kind === "boolean" && (k.inputs = k.inputs.map((S) => s.get(S))), (k.kind === "mirror" || k.kind === "split" || k.kind === "pattern" || k.kind === "exact-feature" || k.kind === "instance") && (k.source = s.get(k.source)), k.kind === "exact-feature" && Object.assign(k, is(k, (S) => s.get(S))), t.roots.includes(y) && n(k), e.nodes[k.id] = k;
  }
  t.parametric || Sa(t, e, s);
  const l = t.roots.map((y) => s.get(y));
  e.roots.push(...l);
  for (const y of l)
    e.nodes[y].name = yt(e.nodes[y].name, c), c.add(e.nodes[y].name);
  if (o && Pl(e, t, s, o, a), t.version >= 8 && t.tracers?.length && (e.version < 8 && In(e), e.tracers = [...e.tracers ?? [], ...t.tracers.map((y) => ({ ...structuredClone(y), id: Se(), bodyId: s.get(y.bodyId) }))]), t.joints?.length && (e.joints = [...e.joints ?? [], ...Qa(t.joints, s, e.joints ?? [])]), t.assembly?.groups?.length) {
    const y = new Map(t.assembly.groups.map((S) => [S.id, Se()])), w = e.assembly ?? { version: 1 }, k = (t.assembly.views ?? []).map((S) => ({ ...structuredClone(S), id: Se(), steps: S.steps.map((b) => ({ ...structuredClone(b), id: Se(), ...b.group !== void 0 ? { group: y.get(b.group) } : {}, ...b.bodies ? { bodies: b.bodies.map((B) => s.get(B)) } : {} })) }));
    e.assembly = { ...w, groups: [...w.groups ?? [], ...t.assembly.groups.map((S) => ({ ...structuredClone(S), id: y.get(S.id), members: S.members.map((b) => s.get(b)), ...S.parent !== void 0 ? { parent: y.get(S.parent) } : {} }))], ...k.length ? { views: [...w.views ?? [], ...k] } : {} };
  }
  if (t.assembly?.mates?.length) {
    const y = e.assembly ?? { version: 1 };
    e.assembly = { ...y, mates: [...y.mates ?? [], ...Rl(t.assembly.mates, s, Se)] };
  }
  if (t.instructions && (e.instructions = Ll(e.instructions, t.instructions, s, Se)), r && t.assembly?.suppressed?.length) {
    const y = e.assembly ?? { version: 1 };
    e.assembly = { ...y, suppressed: [...y.suppressed ?? [], ...t.assembly.suppressed.map((w) => s.get(w))] };
  }
  return l;
}
function Ju(e, t) {
  const n = cr(t.position, { ...e, scale: [1, 1, 1] });
  return t.rotation.every((o) => o === 0) ? { position: n, rotation: [...e.rotation], scale: [...t.scale] } : { position: n, rotation: ks(Vu(ao(e.rotation), ao(t.rotation))), scale: [...t.scale] };
}
const Vu = (e, t) => {
  const n = new Array(9).fill(0);
  for (let o = 0; o < 3; o++)
    for (let r = 0; r < 3; r++)
      for (let s = 0; s < 3; s++)
        n[o * 3 + r] += e[o * 3 + s] * t[s * 3 + r];
  return n;
}, Xt = (e) => e.assembly ?? { version: 1 };
function qu(e, t, n) {
  ze(e, 50);
  const o = Xt(e), r = t.map(() => Se()), s = t.map((i, a) => {
    if (i.parent !== void 0 && !(i.parent >= 0 && i.parent < a))
      throw new Error("Import groups must list parents first");
    return { id: r[a], name: i.name.trim().slice(0, 160) || p("STEP assembly"), members: i.members.map((c) => n[c]), ...i.parent !== void 0 ? { parent: r[i.parent] } : {}, ...i.source ? { source: structuredClone(i.source) } : {} };
  });
  e.assembly = { ...o, groups: [...o.groups ?? [], ...s] };
}
function Ku(e, t) {
  if (!e.roots.some((r) => e.nodes[r]?.kind === "instance"))
    return;
  const n = new Set(e.roots), o = (r) => r.transform.scale.every((s) => s === 1);
  for (const r of [...e.roots]) {
    const s = e.nodes[r];
    if (s?.kind !== "instance" || n.has(s.source) && e.nodes[s.source].kind !== "instance")
      continue;
    const i = s.source, a = e.nodes[i];
    if (a) {
      const l = e.roots.filter((k) => Dt(e.nodes[k]).includes(i)), y = l.length === 1 ? e.nodes[l[0]] : void 0;
      if (!!y && o(y) && (y.kind === "exact-feature" || y.kind === "boolean" && y.inputs[0] === i && (y.operation === "subtract" || !!y.useHoleRoles && y.inputs.slice(1).every((k) => e.nodes[k].role === "hole")))) {
        e.nodes[r] = { ...s, source: y.id, transform: rl(s.transform, a.transform) };
        continue;
      }
    }
    const c = xa(e, r, a ? e : t, Se);
    e.assembly?.mates?.length && (e.assembly = { ...e.assembly, mates: Ma(e.assembly.mates, r, (l) => c.get(l)) });
  }
}
const nc = (e) => /\bfit\s*"/.test(e.source), Gn = /* @__PURE__ */ new Map();
function ro(e) {
  if (!nc(e))
    return;
  if (Gn.has(e.source))
    return Gn.get(e.source);
  let t;
  try {
    t = cn({ ...e, parameters: {} }).fits;
  } catch {
    t = void 0;
  }
  return Gn.size > 64 && Gn.delete(Gn.keys().next().value), Gn.set(e.source, t), t;
}
function Yu(e, t) {
  const n = Xl(e), o = n ? ro(t) : void 0;
  if (!(!n || !o))
    for (const [r, s] of Object.entries(o)) {
      const i = ya(s);
      if (!i)
        throw new Error(p`There is no fit “${s}”; printer fits lists them.`);
      const a = t.parameters[r];
      if (a !== void 0 && a.replace(/\s+/g, " ").trim() !== Hl(Zl(n, i).value))
        throw new Error(p`${r} comes from the printer profile ${n.name} (fit “${i.name}”); change it there.`);
    }
}
function go(e = Cr(), t = {}) {
  const n = Object.freeze((t.kernels ?? []).map((d) => (qa(d), Object.freeze({ id: d.id, package: d.package, version: d.version }))));
  let o;
  function r(d, m, g) {
    const h = d.nodes[m];
    if (h?.kind !== "exact-feature" && h?.kind !== "surface")
      throw new Error(p("Select an exact feature"));
    if (!o)
      throw new Error(p("Exact display meshes can only be committed by the exact kernel."));
    if (g.sourceKey !== (h.kind === "surface" ? ol(d, m) : sl(d, m)))
      throw new Error(p("The model changed while the exact kernel was running. Recompute the exact features again."));
    const $ = g.sheet ? { sheet: !0, ...g.openEdges?.length ? { openEdges: g.openEdges.map((G) => Array.from(G)) } : {} } : {}, T = g.fit ? { fit: { maxDistance: g.fit.maxDistance, rmsDistance: g.fit.rmsDistance } } : {}, O = { ...h, display: { sourceKey: g.sourceKey, positions: Array.from(g.positions), indices: Array.from(g.indices), ...$, ...T } };
    h.kind === "exact-feature" && h.operation === "join" && (g.sheet ? O.reference = !0 : delete O.reference), d.nodes[m] = O;
  }
  let s = Rr(on(e)), i = [], a = 0, c = "Opened", l = !1, y = !1;
  const w = [], k = [], S = /* @__PURE__ */ new Set(), b = /* @__PURE__ */ new Set(), B = (d) => {
    for (const m of [...b])
      try {
        m(d);
      } catch {
      }
  }, N = (d, m) => {
    b.size && B(Ti(d, m));
  }, P = () => ({ document: s, selection: Object.freeze([...i]), revision: a, canUndo: !!w.length, canRedo: !!k.length, label: c }), R = () => {
    for (const d of [...S])
      d(P());
  }, J = () => ({ document: s, selection: [...i], label: c });
  function E(d, m, g) {
    const h = { ...s, ...s.version >= 8 && s.tracers ? { tracers: structuredClone(s.tracers) } : {}, roots: [...s.roots], ...s.joints ? { joints: structuredClone(s.joints) } : {}, ...s.parametric ? { parametric: structuredClone(s.parametric) } : {}, ...s.sketches ? { sketches: structuredClone(s.sketches) } : {}, nodes: Object.fromEntries(Object.entries(s.nodes).map(([K, ae]) => [K, to(ae)])) }, $ = m(h);
    Ku(h, s);
    const T = Do(h);
    Gs(h), (h.printers || Object.values(h.nodes).some((K) => K.kind === "code" && nc(K.program) || K.kind === "hole" && !!K.standard.printerFit)) && (h.version < Lr && ze(h, Lr), Xs(h, ro)), h.printers && h.version < Hs && h.printers.profiles.some((K) => Object.keys(K.fits).some((ae) => ya(ae)?.kind === "play")) && ze(h, Hs), h.version < Zs && (h.printers?.profiles.some((K) => Object.keys(K.fits).some(Co)) || Object.values(h.nodes).some((K) => K.kind === "hole" && !!K.standard.printerFit && Co(K.standard.printerFit) || K.kind === "code" && Object.values(ro(K.program) ?? {}).some(Co))) && ze(h, Zs), Ru(s, h), Wc(h), (l || h.version >= 6 && h.modelSource) && (pn(h), h.version = Math.max(6, h.version), h.modelSource = { version: 1, language: "brickwright-design", source: Qs(h.modelSource?.source, h) }), h.version < rs && Gc(h) && ze(h, rs), h.version < co && ba(h) && ze(h, co), h.version < os && Xc(h) && ze(h, os), Eo(h);
    for (const K of T)
      no(h, K);
    if (g && !Vt(h, g))
      throw new Error("Recorded command no longer matches the current model rules");
    for (const [K, ae] of Object.entries(h.nodes)) {
      const ee = s.nodes[K];
      ee && Uu(ae, ee) && (h.nodes[K] = ee);
    }
    const O = (K) => {
      const { nodes: ae, ...ee } = K;
      return ee;
    };
    if (un(O(h), O(s)) && Object.keys(h.nodes).length === Object.keys(s.nodes).length && Object.entries(h.nodes).every(([K, ae]) => s.nodes[K] === ae))
      return;
    const G = Rr(h), V = $ ?? i.filter((K) => !!G.nodes[K]), Q = b.size ? Ti(Tu(s, G, d, V, o), d) : void 0;
    w.push(J()), w.length > 100 && w.shift(), k.length = 0, s = G, i = V, c = d, a++, Q && B(Q), R();
  }
  function j(d, m, g = []) {
    E(d, (h) => {
      const $ = structuredClone(h.printers ?? { profiles: [] });
      if (m($), $.profiles.length > ei)
        throw new Error(p`At most ${ei} printer profiles`);
      if ($.active !== void 0 && !$.profiles.some((T) => T.id === $.active) && delete $.active, $.profiles.length ? h.printers = $ : delete h.printers, g.length) {
        h.version < Lr && ze(h, Lr), Xs(h, ro);
        for (const { id: T, display: O } of g)
          r(h, T, O);
      }
    });
  }
  function Z(d, m = /* @__PURE__ */ new Map(), g = []) {
    E("Edit parameters", (h) => {
      h.version === 1 && (h.version = 2), h.version < ti && d.bindings.some(($) => Qc($.property) !== void 0) && (pn(h), h.version = ti), h.parametric = structuredClone(d);
      for (const [$, T] of m)
        gr(h, $, { profile: T });
      if (g.length) {
        Gs(h);
        for (const { id: $, display: T } of g)
          r(h, $, T);
      }
    });
  }
  function ne(d, m) {
    if (m.throwIfAborted(), y || a !== d)
      throw new Error(p("The model changed while solving outline constraints. Apply again."));
  }
  async function W(d, m, g, h, $) {
    ne($, h);
    const T = /* @__PURE__ */ new Map();
    for (const { sketch: O, profile: G, request: V, curves: Q, chordsSatisfied: K } of Ur(d, m))
      try {
        const ae = K ? G.points : await g(structuredClone(V), h);
        if (ne($, h), !wa(V, ae))
          throw new Error(p("The solved outline did not meet every constraint."));
        const ee = Hc(ae, G.bulges, Q), H = { ...G, points: structuredClone(ae), ...ee ? { bulges: ee } : {} }, te = T.get(O.id) ?? O.profile;
        T.set(O.id, te.kind === "region" ? { ...te, loops: te.loops.map((ye) => ye.id === G.id ? H : ye) } : H);
      } catch (ae) {
        ne($, h);
        const ee = ae instanceof Error ? ae.message : String(ae);
        throw new Error(p`Outline “${O.name}”: ${ee}`);
      }
    for (const O of Object.values(m.sketches ?? {})) {
      const G = T.get(O.id) ?? O.profile;
      if (!(G?.kind !== "region" || G.edgeMatches === void 0))
        try {
          const V = await Zc(G, (Q) => nr(Q, m), async (Q, K) => (ne($, K), g(Q, K)), h);
          ne($, h), V !== G && T.set(O.id, V);
        } catch (V) {
          ne($, h);
          const Q = V instanceof Error ? V.message : String(V);
          throw new Error(p`Outline “${O.name}”: ${Q}`);
        }
    }
    return T;
  }
  const q = /* @__PURE__ */ new WeakSet(), Y = () => {
    if (s.version < 6 && Object.hasOwn(s, "modelSource"))
      throw new Error(p("Legacy modelSource data cannot be overwritten"));
    pn(s);
  };
  function ie(d, m) {
    if (Y(), m.expectedRevision !== void 0 && m.expectedRevision !== a)
      throw new Error(p("The design changed while editing source. Reload or merge your draft."));
    let g = tl(d, s, { regenerate: m.regenerate });
    for (const [T, O] of Object.entries(s.nodes)) {
      const G = g.nodes[T];
      if (G && s.version >= 5 && O.provenance?.some((V) => !G.provenance?.includes(V)))
        throw new Error(p("Keep source attribution on retained geometry"));
    }
    for (const T of Object.values(g.nodes))
      if (T.kind === "boolean" && T.inputs.some((O) => g.nodes[O]?.reference))
        throw new Error(p("Reference helpers cannot be combined into printable solids"));
    const h = [], $ = (T) => {
      const { name: O, color: G, transform: V, physics: Q, provenance: K, generator: ae, ...ee } = T;
      return ee;
    };
    for (const [T, O] of Object.entries(s.nodes)) {
      const G = g.nodes[T];
      if (!O.generator || !G?.generator)
        continue;
      const V = /* @__PURE__ */ new Set(), Q = (K) => {
        if (V.has(K))
          return;
        V.add(K);
        const ae = s.nodes[K];
        Dt(ae).forEach(Q);
      };
      Q(T);
      for (const K of V)
        if (K !== T && !Vt(s.nodes[K], g.nodes[K]))
          throw new Error(p("Edit generated construction through its recipe, or detach the generator"));
      if (!Vt($(O), $(G)))
        throw new Error(p("Edit generated construction through its recipe, or detach the generator"));
      Vt(O.generator, G.generator) || h.push(T);
    }
    for (const [T, O] of Object.entries(g.nodes))
      O.generator && !s.nodes[T]?.generator && h.push(T);
    for (const [T, O] of Object.entries(s.nodes))
      O.generator && g.nodes[T] && !g.nodes[T].generator && g.nodes[T].physics && (g.nodes[T].physics = { ...g.nodes[T].physics, sourcePreset: void 0 });
    if (h.length) {
      if (!m.regenerate)
        throw new Error(p("Generator source edits need the shape reconstruction callback"));
      const T = { ...g };
      delete T.modelSource;
      const O = go(T);
      try {
        for (const G of h)
          O.replaceGenerated(G, m.regenerate(g.nodes[G].generator, g.nodes[G].name));
        g = structuredClone(O.state.document);
      } finally {
        O.dispose();
      }
    }
    return delete g.modelSource, g;
  }
  function le(d, m, g) {
    if (y || a !== g)
      throw new Error(p("The design changed while editing source. Reload or merge your draft."));
    m.modelSource = { version: 1, language: "brickwright-design", source: Qs(d, m) };
    const h = Object.freeze({ document: Rr(on(m)), revision: g });
    return q.add(h), h;
  }
  function ce(d, m = {}) {
    const g = a, h = s, $ = ie(d, m);
    if (Ws($), Ur(h, $).length)
      throw new Error(p("This source edit requires solving its outline constraints."));
    const T = Do($);
    Eo($);
    for (const O of T)
      no($, O);
    return le(d, $, g);
  }
  const ue = {
    get state() {
      return P();
    },
    // Labels describe the actions restored by each undo/redo, without copying geometry.
    get history() {
      return { past: w.map((d, m) => w[m + 1]?.label ?? c), future: [...k].reverse().map((d) => d.label) };
    },
    /** The model as it was `steps` Undo steps ago (1: before the last edit), read-only; undefined
     * past the start of the history. For comparisons (`diff undo <n>`); it changes nothing. */
    pastDocument(d) {
      return Number.isSafeInteger(d) && d >= 1 ? w[w.length - d]?.document : void 0;
    },
    get modelSource() {
      return s.version >= 6 && s.modelSource ? s.modelSource.source : Yc(s);
    },
    enableModelSource() {
      Y(), l = !0;
    },
    /** True after `enableModelSource`: every commit keeps the model source up to date. */
    get modelSourceLive() {
      return l;
    },
    prepareModelSource: ce,
    async prepareModelSourceWithOutlineSolve(d, m, g, h) {
      const $ = a, T = s;
      ne($, h);
      const O = ie(d, m);
      Ws(O);
      const G = await W(T, O, g, h, $);
      ne($, h);
      for (const [Q, K] of G)
        O.sketches[Q] = { ...O.sketches[Q], profile: K };
      const V = Do(O);
      Eo(O);
      for (const Q of /* @__PURE__ */ new Set([...G.keys(), ...V]))
        no(O, Q);
      return le(d, O, $);
    },
    applyPreparedModelSource(d) {
      if (y || !q.has(d) || d.revision !== a)
        throw new Error(p("The design changed while editing source. Reload or merge your draft."));
      const m = a;
      return E("Edit model source", (g) => (Oo(g, structuredClone(d.document)), i.filter((h) => !!g.nodes[h]))), q.delete(d), a !== m;
    },
    applyModelSource(d, m = {}) {
      return ue.applyPreparedModelSource(ce(d, m));
    },
    subscribe(d) {
      return S.add(d), () => {
        S.delete(d);
      };
    },
    /** Stream accepted model actions; this transient journal is not saved in the model. */
    subscribeCommands(d) {
      return b.add(d), () => {
        b.delete(d);
      };
    },
    /** Kernels this session accepts in recorded commands. */
    get kernels() {
      return n;
    },
    /** Commits made while `run` executes contain this kernel's output; their records carry its
     * identity so replay can refuse another kernel version. The kernel must be one of `kernels`. */
    withKernel(d, m) {
      const g = n.find(($) => $.id === d.id && $.package === d.package && $.version === d.version);
      if (!g)
        throw new Error(`This session does not provide the ${d.id} kernel (${d.package} ${d.version})`);
      if (o && o !== g)
        throw new Error("Only one kernel can record an edit");
      const h = o;
      o = g;
      try {
        return m();
      } finally {
        o = h;
      }
    },
    /** Replay data through the same validation and Undo boundary used by the GUI. */
    executeCommand(d) {
      const m = typeof d == "string" ? Nu(d) : lo(d), g = a;
      if (m.kind === "undo")
        return ue.undo(), a !== g;
      if (m.kind === "redo")
        return ue.redo(), a !== g;
      if (m.kind === "select") {
        if (!m.ids.every((O) => Object.hasOwn(s.nodes, O)))
          throw new Error("Select existing objects");
        const T = !Vt(i, m.ids);
        return ue.select(m.ids), T;
      }
      const h = Pu(s, m, { kernels: n }), $ = () => E(m.label, (T) => (Oo(T, structuredClone(h)), [...m.selection]), h);
      return m.context?.kernel ? ue.withKernel(m.context.kernel, $) : $(), a !== g;
    },
    select(d) {
      const m = [...new Set(d)].filter((g) => Object.hasOwn(s.nodes, g));
      Vt(m, i) || (i = m, N({ version: 1, kind: "select", ids: [...i] }, i.length ? `Select ${i.length} object${i.length === 1 ? "" : "s"}` : "Clear selection"), R());
    },
    /** Record reviewed source metadata for existing geometry; no fetching or insertion. */
    attachProvenance(d, m) {
      E("Record model provenance", (g) => {
        if (!d.length || !d.every((T) => Object.hasOwn(g.nodes, T)))
          throw new Error("Select existing objects for model provenance");
        pn(g);
        const h = structuredClone(m), $ = g.provenance?.records.find((T) => T.id === h.id);
        if ($ && JSON.stringify($) !== JSON.stringify(h))
          throw new Error("Source record identity already exists with different metadata");
        g.version = Math.max(g.version, 5), g.provenance = { version: 1, records: [...g.provenance?.records ?? [], ...$ ? [] : [h]] };
        for (const T of d)
          g.nodes[T].provenance = [.../* @__PURE__ */ new Set([...g.nodes[T].provenance ?? [], h.id])];
      });
    },
    rename(d) {
      E("Rename design", (m) => {
        m.title = d;
      });
    },
    /** One atomic assembly edit, preserving project identity and all prior Undo.
     * A fully mutable candidate keeps extension code away from frozen snapshots. */
    editAssembly(d, m, g = {}) {
      if (g.expectedRevision !== void 0 && g.expectedRevision !== a)
        throw new Error(p("The design changed before this edit could be applied."));
      const h = structuredClone(s);
      if (m(h) !== void 0)
        throw new Error("Assembly edits must finish synchronously");
      if (h.id !== s.id)
        throw new Error("Assembly edits must keep the project identity");
      E(d, (T) => {
        Oo(T, h);
      });
    },
    /** Groups top-level bodies under a name, in one Undo step (document version 50). The bodies
     * leave any group they were in. Returns the new group's id. */
    groupBodies(d, m, g = {}) {
      const h = Se();
      return E("Group bodies", ($) => {
        const T = [...new Set(m)];
        if (!T.length || !T.every((Q) => $.roots.includes(Q)))
          throw new Error(p("Select top-level bodies to group"));
        const O = d.trim();
        if (!O || O.length > 160 || /[\u0000-\u001f]/.test(O))
          throw new Error(p("Name the group (at most 160 characters)"));
        ze($, 50);
        const G = Xt($);
        if (g.parent !== void 0 && !G.groups?.some((Q) => Q.id === g.parent))
          throw new Error(p("The parent group does not exist"));
        const V = (G.groups ?? []).map((Q) => ({ ...Q, members: Q.members.filter((K) => !T.includes(K)) }));
        return V.push({ id: h, name: O, members: T, ...g.parent !== void 0 ? { parent: g.parent } : {} }), $.assembly = { ...G, groups: V }, T;
      }), h;
    },
    renameGroup(d, m) {
      E("Rename group", (g) => {
        const h = m.trim();
        if (!h || h.length > 160 || /[\u0000-\u001f]/.test(h))
          throw new Error(p("Name the group (at most 160 characters)"));
        const $ = Xt(g);
        if (!$.groups?.some((T) => T.id === d))
          throw new Error(p("The group does not exist"));
        g.assembly = { ...$, groups: $.groups.map((T) => T.id === d ? { ...T, name: h } : T) };
      });
    },
    /** Linked instances of a top-level body (document version 51), one per placement (rotation and
     * position; an instance of an instance links to its source). One Undo step; returns the ids. */
    addInstances(d, m, g = {}) {
      const h = m.map(() => Se());
      return E("Add linked instances", ($) => {
        const T = $.nodes[d];
        if (!T || !$.roots.includes(d))
          throw new Error(p("Select a top-level body to link"));
        const O = T.kind === "instance" ? $.nodes[T.source] : T;
        if (O.reference || O.role === "hole")
          throw new Error(p("Reference helpers and holes cannot have linked instances"));
        if (!m.length)
          throw new Error(p("Give at least one placement"));
        if (Object.values($.nodes).filter((V) => V.kind === "instance").length + m.length > vi)
          throw new Error(p`At most ${vi} linked instances`);
        ze($, fi);
        const G = new Set($.roots.map((V) => $.nodes[V].name));
        return m.forEach((V, Q) => {
          const K = yt(g.names?.[Q]?.trim() || p`${O.name} instance`, G);
          G.add(K), $.nodes[h[Q]] = { id: h[Q], kind: "instance", instanceVersion: 1, source: O.id, name: K, color: O.color, transform: { position: [...V.position], rotation: [...V.rotation], scale: [1, 1, 1] }, ...O.physics ? { physics: structuredClone(O.physics) } : {} }, $.roots.push(h[Q]);
        }), h;
      }), h;
    },
    /** Makes linked instances independent copies of their source (same shape and place), in one Undo step. */
    unlinkInstances(d) {
      E("Unlink instances", (m) => {
        const g = [...new Set(d)];
        if (!g.length || !g.every((h) => m.nodes[h]?.kind === "instance"))
          throw new Error(p("Select linked instances"));
        for (const h of g) {
          const $ = xa(m, h, m, Se);
          m.assembly?.mates?.length && (m.assembly = { ...m.assembly, mates: Ma(m.assembly.mates, h, (T) => $.get(T)) });
        }
        return g;
      });
    },
    /** Replaces the mates (document version 51) and moves bodies to the placements solved for them,
     * in one Undo step. */
    setMates(d, m, g = []) {
      E(d, (h) => {
        m.length && ze(h, _l(m));
        const $ = Xt(h), T = { ...$ };
        m.length ? T.mates = structuredClone([...m]) : delete T.mates, h.assembly = T;
        for (const { id: O, transform: G } of g) {
          if (!h.roots.includes(O))
            throw new Error(p("Object does not exist"));
          const V = { ...h.nodes[O], transform: structuredClone(G) };
          zr(h, V), h.nodes[O] = V;
        }
      });
    },
    /** Sets the bodies the mates never move (document version 53). With none, each connected set
     * of mated bodies keeps the first body of its first mate in place, as before. Moves nothing. */
    setGroundedBodies(d) {
      E("Ground bodies", (m) => {
        const g = [...new Set(d)];
        if (g.some((T) => !m.roots.includes(T)))
          throw new Error(p("Object does not exist"));
        const h = Xt(m), $ = { ...h };
        g.length ? (ze(m, Tl), $.grounded = g) : delete $.grounded, m.assembly = $;
      });
    },
    /** Dissolves a group: its bodies and subgroups move to its parent (or the top level). */
    ungroup(d) {
      E("Ungroup", (m) => {
        const g = Xt(m), h = g.groups?.find((O) => O.id === d);
        if (!h)
          throw new Error(p("The group does not exist"));
        let $ = g.groups.filter((O) => O.id !== d).map((O) => O.parent === d ? h.parent !== void 0 ? { ...O, parent: h.parent } : (({ parent: G, ...V }) => V)(O) : O);
        h.parent !== void 0 && ($ = $.map((O) => O.id === h.parent ? { ...O, members: [...O.members, ...h.members] } : O));
        const T = g.views?.map((O) => ({ ...O, steps: O.steps.flatMap((G) => {
          if (G.group !== d)
            return [G];
          const V = Nl(g, d);
          return V.length ? [{ id: G.id, bodies: V, direction: G.direction, distance: G.distance }] : [];
        }) }));
        m.assembly = { ...g, groups: $, ...T ? { views: T } : {} };
      });
    },
    /** Adds an exploded view, or replaces the one with the same id. */
    setExplodedView(d) {
      E("Edit exploded view", (m) => {
        ze(m, 50);
        const g = Xt(m), h = g.views ?? [], $ = structuredClone(d);
        m.assembly = { ...g, views: h.some((T) => T.id === d.id) ? h.map((T) => T.id === d.id ? $ : T) : [...h, $] };
      });
    },
    removeExplodedView(d) {
      E("Remove exploded view", (m) => {
        const g = Xt(m);
        if (!g.views?.some((h) => h.id === d))
          throw new Error(p("The exploded view does not exist"));
        m.assembly = { ...g, views: g.views.filter((h) => h.id !== d) };
      });
    },
    /** Leaves top-level bodies out of the model (or puts them back), in one Undo step. */
    setSuppressed(d, m) {
      E(m ? "Suppress bodies" : "Unsuppress bodies", (g) => {
        const h = [...new Set(d)];
        if (!h.length || !h.every((G) => g.roots.includes(G)))
          throw new Error(p("Select top-level bodies"));
        m && ze(g, 50);
        const $ = Xt(g), T = new Set($.suppressed ?? []);
        for (const G of h)
          m ? T.add(G) : T.delete(G);
        if (m && g.roots.every((G) => T.has(G)))
          throw new Error(p("At least one body must stay in the model"));
        const O = { ...$ };
        T.size ? O.suppressed = g.roots.filter((G) => T.has(G)) : delete O.suppressed, g.assembly = O;
      });
    },
    /** Saves the current parameters and suppression as a named configuration (replacing one of
     * that name), and makes it the active one. Returns its id. */
    saveConfiguration(d) {
      let m = Se();
      return E("Save configuration", (g) => {
        ze(g, 50);
        const h = Xt(g), $ = h.configurations?.find((O) => O.name === d.trim());
        $ && (m = $.id);
        const T = Dl(g, d, m);
        if (!$ && (h.configurations?.length ?? 0) >= 64)
          throw new Error(p("At most 64 configurations"));
        g.assembly = { ...h, configurations: $ ? h.configurations.map((O) => O.id === m ? T : O) : [...h.configurations ?? [], T], active: m };
      }), m;
    },
    /** Switches to a configuration: its parameter values and suppressed bodies, in one Undo step. */
    useConfiguration(d) {
      const m = s.assembly?.configurations?.find((g) => g.id === d || g.name === d);
      if (!m)
        throw new Error(p`Unknown configuration: ${d}`);
      if (Ur(s, { ...s, parametric: s.parametric ? { ...s.parametric, parameters: Object.fromEntries(Object.entries(s.parametric.parameters).map(([g, h]) => [g, m.parameters[g] !== void 0 ? { ...h, expression: m.parameters[g] } : h])) } : void 0 }).length)
        throw new Error(p("This configuration changes parameters that drive constrained outlines; apply it from the Parameters panel."));
      E("Use configuration", (g) => {
        Ol(g, m);
      });
    },
    removeConfiguration(d) {
      E("Remove configuration", (m) => {
        const g = Xt(m), h = g.configurations?.find((T) => T.id === d || T.name === d);
        if (!h)
          throw new Error(p`Unknown configuration: ${d}`);
        const $ = { ...g, configurations: g.configurations.filter((T) => T !== h) };
        $.active === h.id && delete $.active, m.assembly = $;
      });
    },
    /** `newSheetId`: the id of a new sheet (a replayed `drawing new`); otherwise a fresh one. */
    saveDrawingSheet(d, m, g) {
      const h = m ?? g ?? Se();
      return E(m ? "Edit drawing sheet" : "Add drawing sheet", ($) => {
        const T = pi(d.source), O = pi(d.source) ? void 0 : gi($, d.source);
        if (T ? !Sl($) : !O)
          throw new Error(p("Choose an available drawing source."));
        const G = $.drawings ?? [];
        if (m && !G.some((D) => D.id === h))
          throw new Error(p("Drawing sheet does not exist."));
        if (!m && G.some((D) => D.id === h))
          throw new Error(p`A drawing sheet with id ${h} exists.`);
        const V = { ...structuredClone(d), id: h }, Q = V.annotations?.filter((D) => [D.from, D.to].some((U) => yi(U) || bi(U))) ?? [], K = Q.filter((D) => D.sketchId === O?.sketch.id), ae = V.dimensionSets?.filter((D) => D.sketchId === O?.sketch.id && [D.origin, ...D.anchors].some(yi)) ?? [];
        if (O && (K.length || ae.length)) {
          const D = wi(O.sketch.profile, Se);
          for (const U of K)
            U.from = D.get(U.from) ?? U.from, U.to && (U.to = D.get(U.to) ?? U.to);
          for (const U of ae)
            U.origin = D.get(U.origin) ?? U.origin, U.anchors = U.anchors.map((xe) => D.get(xe) ?? xe);
        }
        const ee = /* @__PURE__ */ new Map(), H = (Array.isArray(V.distanceDimensions) ? V.distanceDimensions : []).flatMap((D) => [D?.from, D?.to]).flatMap((D) => D && "curve" in D ? [{ bodyId: D.bodyId, source: D.curve }] : []);
        for (const D of [...Array.isArray(V.curveDimensions) ? V.curveDimensions : [], ...H]) {
          const U = D?.source;
          if (!U || U === "cylinder" || xi(U) || !bi(U.anchor))
            continue;
          const xe = gi($, { ...U, featureId: D.bodyId });
          if (!xe)
            continue;
          let z = ee.get(U.sketchId);
          z || (z = wi(xe.sketch.profile, Se), ee.set(U.sketchId, z)), U.anchor = z.get(U.anchor) ?? U.anchor;
        }
        const te = V.annotations?.some((D) => D.kind === "aligned"), ye = V.annotations?.some((D) => D.kind === "radius" || D.kind === "arc-length"), De = V.explode !== void 0 ? 50 : V.exactEdges !== void 0 || V.autoDimensions !== void 0 ? Al : V.titleBlock !== void 0 ? 29 : T ? V.curveDimensions !== void 0 ? 27 : V.section?.additionalJogs !== void 0 ? 26 : V.edgeDimensions !== void 0 ? 25 : V.section?.jog !== void 0 ? 24 : V.section !== void 0 ? 23 : V.partsList === void 0 ? 21 : 22 : ye ? 20 : te ? 19 : Q.length ? 18 : V.section?.jog !== void 0 ? 17 : V.annotations !== void 0 ? 11 : V.section ? 10 : 9, Ve = V.dimensionSets !== void 0 ? El : V.zones !== void 0 ? Cl : V.datums !== void 0 || V.tolerances !== void 0 ? Il : De;
        $.version < Ve && ($.version = Ve), (V.distanceDimensions !== void 0 || Array.isArray(V.edgeDimensions) && V.edgeDimensions.some((D) => D?.faces !== void 0) || Array.isArray(V.curveDimensions) && V.curveDimensions.some((D) => D?.source && xi(D.source))) && $.version < Mi && ($.version = Mi), jl(V) && $.version < $i && ($.version = $i), V.bendTable !== void 0 && $.version < ki && ($.version = ki), $.drawings = m ? G.map((D) => D.id === h ? V : D) : [...G, V];
      }), h;
    },
    removeDrawingSheet(d) {
      E("Remove drawing sheet", (m) => {
        if (!m.drawings?.some((g) => g.id === d))
          throw new Error(p("Drawing sheet does not exist."));
        m.drawings = m.drawings.filter((g) => g.id !== d);
      });
    },
    setParametric(d, m) {
      if (Ur(s, { ...s, parametric: d }).length)
        throw new Error(p("This parameter edit requires solving its outline constraints."));
      Z(d, /* @__PURE__ */ new Map(), m);
    },
    async setParametricWithOutlineSolve(d, m, g) {
      const h = a, $ = structuredClone(d), T = await W(s, { ...s, parametric: $ }, m, g, h);
      ne(h, g), Z($, T);
    },
    detachGenerator(d) {
      E("Detach shape generator", (m) => {
        if (!m.nodes[d]?.generator)
          throw new Error(p("No generator to detach"));
        if (vl(m.nodes[d]))
          throw new Error(p("Cube edges are linked; use a Box for independent dimensions"));
        delete m.nodes[d].generator, m.nodes[d].physics && (m.nodes[d].physics = { ...m.nodes[d].physics, sourcePreset: void 0 });
      });
    },
    replaceGenerated(d, m, g = {}) {
      const h = on(m);
      if (h.roots.length !== 1 || h.joints?.length || h.parametric || h.sketches || h.version >= 5 && h.provenance)
        throw new Error(p("Expected one generated body"));
      E(g.label ?? "Edit shape parameters", ($) => {
        $.version >= 5 && pn(h);
        const T = $.nodes[d];
        if (!T)
          throw new Error(p("Object does not exist"));
        if (g.resetScale && $.parametric?.bindings.some((ee) => ee.nodeId === d && ["scaleX", "scaleY", "scaleZ"].includes(ee.property)))
          throw new Error(p("Detach driving scale expressions before rebuilding"));
        if (g.resetScale) {
          const ee = /* @__PURE__ */ new Set(), H = (te) => {
            if (!ee.has(te)) {
              ee.add(te);
              for (const ye of Object.values($.nodes))
                if (Dt(ye).includes(te)) {
                  if (ye.transform.scale.some((De) => Math.abs(De - 1) > 1e-9))
                    throw new Error(p("Reset parent scaling before rebuilding this body"));
                  H(ye.id);
                }
            }
          };
          H(d);
        }
        const O = /* @__PURE__ */ new Set(), G = (ee) => {
          if (O.has(ee))
            return;
          O.add(ee);
          const H = $.nodes[ee];
          Dt(H).forEach(G);
        };
        if (G(d), $.parametric?.bindings.some((ee) => O.has(ee.nodeId) && ee.nodeId !== d))
          throw new Error(p("Detach driving expressions on the construction operands before regenerating"));
        const V = (ee, H = /* @__PURE__ */ new Set()) => {
          if (ee === d)
            return !0;
          if (H.has(ee))
            return !1;
          H.add(ee);
          const te = $.nodes[ee];
          return Dt(te).some((ye) => V(ye, H));
        };
        if ($.joints?.some((ee) => V(ee.bodyA) || V(ee.bodyB)))
          throw new Error(p("Detach joints before regenerating their bodies"));
        const Q = new Map(Object.keys(h.nodes).map((ee) => [ee, ee === h.roots[0] ? d : Se()]));
        for (const [ee, H] of Object.entries(h.nodes)) {
          const te = to(H);
          te.id = Q.get(ee), te.kind === "boolean" && (te.inputs = te.inputs.map((ye) => Q.get(ye))), (te.kind === "mirror" || te.kind === "split" || te.kind === "pattern" || te.kind === "exact-feature") && (te.source = Q.get(te.source)), te.kind === "exact-feature" && Object.assign(te, is(te, (ye) => Q.get(ye))), $.nodes[te.id] = te;
        }
        const K = $.version >= 5 ? [...new Set([...O].flatMap((ee) => s.nodes[ee]?.provenance ?? []))] : [];
        $.version < 5 && Object.hasOwn(T, "provenance") && ($.nodes[d].provenance = structuredClone(T.provenance));
        const ae = $.nodes[d];
        return K.length && (ae.provenance = K), ae.name = T.name, ae.color = T.color, T.role && (ae.role = T.role), ae.transform = structuredClone(T.transform), g.resetScale && (ae.transform.scale = [1, 1, 1]), T.physics && ae.physics && (ae.physics = { ...ae.physics, densityKgM3: T.physics.densityKgM3, friction: T.physics.friction, restitution: T.physics.restitution, motion: T.physics.motion }), $.version === 1 && ($.version = 2), Br($), [d];
      });
    },
    addCode(d, m = "Code object", g = {}) {
      const h = Se();
      return E("Add code object", ($) => ($.version = Math.max($.version, 4), $.nodes[h] = { id: h, kind: "code", program: structuredClone(d), name: yt(m, new Set($.roots.map((T) => $.nodes[T].name))), color: "#76b7ce", transform: { ...ft(), position: g.position ?? [0, 0, 0] } }, $.roots.push(h), [h])), h;
    },
    /** `above`: exact features built on the object, computed again for the new program, in the same Undo step. */
    updateCode(d, m, g = []) {
      E("Edit code object", (h) => {
        Yu(h, m);
        const $ = h.nodes[d];
        if ($?.kind !== "code")
          throw new Error(p("Select a code object"));
        En(h, d);
        const T = { ...$, program: structuredClone(m) };
        zr(h, T), T.physics && !Vt($.program, m) && (T.physics = { ...T.physics }, delete T.physics.collisionAssembly), h.nodes[d] = T;
        for (const { id: O, display: G } of g)
          r(h, O, G);
      });
    },
    /** Rebuild the revision-1 (triangulated) lofts of these code objects, or of every code object,
     * as ruled surfaces (CAD Script revision 2): one Undo step that changes their geometry. */
    upgradeLofts(d) {
      let m = [];
      return E("Upgrade lofts to ruled surfaces", (g) => {
        const h = d ? [...new Set(d)] : Object.keys(g.nodes);
        if (d && h.some(($) => g.nodes[$]?.kind !== "code"))
          throw new Error(p("Select a code object"));
        if (m = h.filter(($) => {
          const T = g.nodes[$];
          return T.kind === "code" && Za(T.program);
        }), !m.length)
          throw new Error(p("No triangulated lofts to upgrade"));
        for (const $ of m) {
          En(g, $);
          const T = g.nodes[$], O = { ...T, program: { ...structuredClone(T.program), version: 2 } };
          O.physics && (O.physics = { ...O.physics }, delete O.physics.collisionAssembly), g.nodes[$] = O;
        }
      }), m;
    },
    addSketch(d, m = {}) {
      const g = Se();
      return E("Add sketch", (h) => {
        Fn(h, d), h.sketches ?? (h.sketches = {});
        const $ = m.artworkSourceId === void 0 ? {} : { artworkSourceId: m.artworkSourceId };
        m.artworkProfile !== void 0 && h.version < 40 ? h.version = 40 : m.artworkSourceId !== void 0 && h.version < 39 && (h.version = 39), h.sketches[g] = {
          version: 1,
          id: g,
          name: m.name ?? "Sketch",
          plane: m.plane ?? "XY",
          profile: structuredClone(d),
          ...$,
          ...m.artworkProfile === void 0 ? {} : { artworkProfile: structuredClone(m.artworkProfile) }
        };
      }), g;
    },
    extrudeSketch(d, m = {}) {
      const g = Se();
      return E("Extrude sketch", (h) => (h.version = Math.max(h.version, 3), h.nodes[g] = { id: g, kind: "extrusion", featureVersion: 1, sketchId: d, distance: m.distance ?? 10, symmetric: m.symmetric ?? !1, name: yt(p("Extrusion"), new Set(h.roots.map(($) => h.nodes[$].name))), color: "#eea52b", transform: ft() }, h.roots.push(g), [g])), g;
    },
    addSketchExtrusion(d, m = {}) {
      const g = Se(), h = Se();
      return E("Add sketch extrusion", ($) => (Fn($, d), $.sketches ?? ($.sketches = {}), $.sketches[g] = { version: 1, id: g, name: m.name ?? "Sketch", plane: m.plane ?? "XY", profile: structuredClone(d) }, $.nodes[h] = { id: h, kind: "extrusion", featureVersion: 1, sketchId: g, distance: m.distance ?? 10, symmetric: m.symmetric ?? !1, name: yt(p("Extrusion"), new Set($.roots.map((T) => $.nodes[T].name))), color: "#eea52b", transform: { ...ft(), position: m.position ?? [0, 0, 0] } }, $.roots.push(h), [h])), h;
    },
    revolveSketch(d, m) {
      const g = Se();
      return E("Revolve sketch", (h) => Pi(h, g, d, m, m.position ?? [0, 0, 0])), g;
    },
    addSketchRevolution(d, m) {
      const g = Se(), h = Se();
      return E("Revolve sketch", ($) => (Fn($, d), $.sketches ?? ($.sketches = {}), $.sketches[h] = { version: 1, id: h, name: m.name, plane: m.plane, profile: structuredClone(d) }, Pi($, g, h, m, m.position ?? [0, 0, 0]))), g;
    },
    editRevolution(d, m) {
      E("Edit sketch revolution", (g) => {
        const h = g.nodes[d];
        if (h?.kind !== "revolution")
          throw new Error(p("Object is not a revolution"));
        En(g, d), m.sketch && gr(g, h.sketchId, m.sketch), h.angle = m.angle, m.axisOffset === void 0 ? delete h.axisOffset : h.axisOffset = m.axisOffset;
      });
    },
    closeSketchPath(d, m, g) {
      E("Close sketch path", (h) => {
        const $ = h.sketches?.[d];
        if ($?.profile.kind !== "path" || $.profile.id !== m.id)
          throw new Error(p("Select an open sketch path"));
        $l({ ...$, ...g, profile: m }, h);
        const T = kl(m, h);
        h.sketches[d] = { ...$, name: g.name, plane: g.plane, profile: T };
      });
    },
    removeSketchPath(d) {
      E("Delete sketch path", (m) => {
        if (m.sketches?.[d]?.profile.kind !== "path")
          throw new Error(p("Select an open sketch path"));
        delete m.sketches[d];
      });
    },
    updateSketch(d, m) {
      E("Edit sketch", (g) => {
        gr(g, d, m);
      });
    },
    editExtrusion(d, m) {
      E("Edit sketch extrusion", (g) => {
        const h = g.nodes[d];
        if (h?.kind !== "extrusion")
          throw new Error(p("Object is not an extrusion"));
        En(g, d), m.sketch && gr(g, h.sketchId, m.sketch), h.distance = m.distance, h.symmetric = m.symmetric;
      });
    },
    mirrorBody(d, m) {
      const g = Se();
      return E("Mirror body", (h) => mr(h, g, { kind: "mirror", source: d, plane: m.plane, offset: m.offset })), g;
    },
    editMirror(d, m) {
      E("Edit mirror", (g) => {
        const h = g.nodes[d];
        if (h?.kind !== "mirror")
          throw new Error(p("Select a mirrored body"));
        pr(g, d, h.kind), h.plane = m.plane, h.offset = m.offset;
      });
    },
    /** Split a top-level body at the plane `dot(point, n) = offset` (n the normalised `normal`,
     * world millimetres) into split nodes on the same source (document version 49), in one Undo
     * step: `both` (the default) replaces the body with its two sides, `positive` or `negative`
     * keeps one. Returns the new body ids, positive side first. */
    splitBody(d, m) {
      const g = !m.keep || m.keep === "both" ? ["positive", "negative"] : [m.keep], h = g.map(() => Se());
      return E("Split body", ($) => {
        const T = $.nodes[d], O = $.roots.indexOf(d);
        if (O < 0 || !T || T.reference)
          throw new Error(p("Select one top-level body to split"));
        if (T.role === "hole")
          throw new Error(p("Hole cutters cannot be split; split the body they cut"));
        if ($.joints?.some((Q) => Q.bodyA === d || Q.bodyB === d))
          throw new Error(p("Detach this body’s joints before splitting it"));
        if ($.tracers?.some((Q) => Q.bodyId === d))
          throw new Error(p("Remove this body’s motion tracers before splitting it"));
        if (!(Math.hypot(...m.normal) > 1e-9) || !m.normal.every(Number.isFinite))
          throw new Error(p("The split plane needs a non-zero normal"));
        ze($, xl);
        const G = new Set($.roots.map((Q) => $.nodes[Q].name)), V = T.physics;
        return g.forEach((Q, K) => {
          const ae = yt(Ml(T.name, Q), G);
          G.add(ae), $.nodes[h[K]] = {
            id: h[K],
            kind: "split",
            splitVersion: 1,
            source: d,
            normal: [...m.normal],
            offset: m.offset,
            side: Q,
            name: ae,
            color: T.color,
            transform: ft(),
            ...V ? { physics: { version: 1, motion: V.motion, densityKgM3: V.densityKgM3, friction: V.friction, restitution: V.restitution, intent: "rigid", ...V.material ? { material: V.material } : {} } } : {}
          };
        }), $.roots.splice(O, 1, ...h), h;
      }), h;
    },
    /** Move a split's plane. The other side of the same split (a split node on the same source
     * with the same plane) moves with it, so the two halves stay complementary. */
    editSplit(d, m) {
      E("Edit split", (g) => {
        const h = g.nodes[d];
        if (h?.kind !== "split")
          throw new Error(p("Select a split body"));
        if (!(Math.hypot(...m.normal) > 1e-9) || !m.normal.every(Number.isFinite))
          throw new Error(p("The split plane needs a non-zero normal"));
        const $ = (O) => O.kind === "split" && O.source === h.source && O.offset === h.offset && O.normal.every((G, V) => G === h.normal[V]), T = Object.values(g.nodes).filter($);
        for (const O of T) {
          pr(g, O.id, "split");
          const G = g.nodes[O.id];
          G.normal = [...m.normal], G.offset = m.offset;
        }
      });
    },
    patternBody(d, m) {
      const g = Se();
      return E("Pattern body", (h) => mr(h, g, { kind: "pattern", source: d, pattern: structuredClone(m) })), g;
    },
    editPattern(d, m) {
      E("Edit pattern", (g) => {
        const h = g.nodes[d];
        if (h?.kind !== "pattern")
          throw new Error(p("Select a patterned body"));
        pr(g, d, h.kind), h.pattern = structuredClone(m);
      });
    },
    /** Exact fillet, chamfer, shell or draft of top-level bodies, in one Undo step (document version 41).
     * A `display` mesh is accepted only inside `withKernel` and only for the current model. */
    addExactFeatures(d) {
      if (!d.length)
        throw new Error(p("Select a top-level body for the exact feature"));
      const m = d.map(($) => $.id ?? Se()), h = new Set(d.map(($) => $.settings.operation)).size === 1 ? d[0].settings.operation : void 0;
      return E(h === "fillet" ? "Fillet body" : h === "chamfer" ? "Chamfer body" : h === "shell" ? "Shell body" : h === "draft" ? "Draft body" : h === "sheet" ? "Make sheet metal" : h === "flange" ? "Add flange" : h === "bend" ? "Bend sheet" : h === "cutout" ? "Cut sheet" : h === "extrude" ? "Extrude on face" : h === "cut" ? "Cut into face" : "Add exact features", ($) => (d.forEach((T, O) => {
        if (Object.hasOwn($.nodes, m[O]))
          throw new Error(p("Object identity already exists"));
        mr($, m[O], { kind: "exact-feature", featureVersion: 1, source: T.source, ...Wn(T.settings) }), T.display && r($, m[O], T.display);
      }), m)), m;
    },
    /** Insert a new exact feature before `targetId` in one Undo step (P19, no new document version). */
    insertExactFeatureBefore(d, m, g = []) {
      const h = m.id ?? Se();
      let $ = [];
      return E("Insert exact feature before step", (T) => {
        if (Object.hasOwn(T.nodes, h))
          throw new Error(p("Object identity already exists"));
        const O = T.nodes[d];
        if (!O)
          throw new Error(p`Step not found: ${d}`);
        ze(T, ds(m.settings));
        const G = Fu(T, d, (Q) => {
          const K = T.nodes[Q], ae = new Set(Object.values(T.nodes).map((ee) => ee.name));
          return {
            kind: "exact-feature",
            featureVersion: 1,
            id: h,
            source: Q,
            ...Wn(m.settings),
            name: yt(fs(m.settings.operation, K?.name ?? O.name), ae),
            color: K?.color ?? O.color,
            transform: ft()
          };
        });
        T.nodes = G.document.nodes, T.roots = G.document.roots, $ = G.downstream, m.display && r(T, h, m.display);
        for (const Q of g)
          r(T, Q.id, Q.display);
        const V = new Set(g.map((Q) => Q.id));
        for (const Q of $) {
          const K = T.nodes[Q];
          K?.kind === "exact-feature" && !V.has(Q) && delete K.display;
        }
      }), { id: h, downstream: $ };
    },
    /** A plate of sheet metal in one Undo step (document version 61): a closed sketch extruded by the thickness,
     * as a sheet with its bend radius and K-factor. `sketch` is one of the model, or a new outline. */
    addSheetPlate(d) {
      const m = d.id ?? Se(), g = d.plateId ?? Se(), h = typeof d.sketch == "string" ? d.sketch : d.sketchId ?? Se();
      return E("Make sheet metal", ($) => {
        if ([m, g].some((T) => Object.hasOwn($.nodes, T)))
          throw new Error(p("Object identity already exists"));
        return typeof d.sketch != "string" && (Fn($, d.sketch), $.sketches ?? ($.sketches = {}), $.sketches[h] = { version: 1, id: h, name: p("Plate"), plane: "XY", profile: structuredClone(d.sketch) }), $.version = Math.max($.version, 3), $.nodes[g] = { id: g, kind: "extrusion", featureVersion: 1, sketchId: h, distance: d.thickness, symmetric: !1, name: yt(p("Plate"), new Set($.roots.map((T) => $.nodes[T].name))), color: "#9aa7b4", transform: { ...ft(), ...d.position ? { position: [...d.position] } : {} }, ...d.physics ? { physics: structuredClone(d.physics) } : {} }, $.roots.push(g), mr($, m, { kind: "exact-feature", featureVersion: 1, source: g, ...Wn(d.settings) }), $.nodes[m].name = yt(p("Sheet"), new Set($.roots.filter((T) => T !== m).map((T) => $.nodes[T].name))), d.display && r($, m, d.display), [m];
      }), m;
    },
    /** A sketch on a face of a top-level body, extruded from it or cut into it, in one Undo step (document version 62).
     * `sketch` is a sketch of the model that lies on a face of `source`, or a new one. */
    addFaceSketchFeature(d) {
      const m = d.id ?? Se(), g = typeof d.sketch == "string" ? d.sketch : d.sketchId ?? Se();
      if (!Kc(d.settings.operation))
        throw new Error(p("Extrude or cut a sketch on a face."));
      return E(d.settings.operation === "cut" ? "Cut into face" : "Extrude on face", (h) => {
        if (Object.hasOwn(h.nodes, m))
          throw new Error(p("Object identity already exists"));
        if (typeof d.sketch != "string") {
          if (h.sketches?.[g])
            throw new Error(p("Object identity already exists"));
          Fn(h, d.sketch.profile), h.sketches ?? (h.sketches = {}), h.sketches[g] = { version: 1, id: g, name: d.sketch.name ?? p("Sketch on face"), plane: di(d.sketch.plane), profile: structuredClone(d.sketch.profile) };
        }
        return mr(h, m, { kind: "exact-feature", featureVersion: 1, source: d.source, ...Wn({ ...d.settings, sketchId: g }) }), d.display && r(h, m, d.display), [m];
      }), m;
    },
    /** A sheet (document version 63) made from points or curves, as a reference body in one Undo step. */
    addSurface(d) {
      const m = d.id ?? Se();
      return E("Add surface", (g) => {
        if (Object.hasOwn(g.nodes, m))
          throw new Error(p("Object identity already exists"));
        ze(g, cs);
        const h = mi(d.definition, g);
        delete h.distanceValue;
        const $ = yt(d.name?.trim() || p("Surface"), new Set(g.roots.map((T) => g.nodes[T].name)));
        return g.nodes[m] = { id: m, kind: "surface", surfaceVersion: 1, ...h, name: $, color: d.color ?? "#5fa8d3", reference: !0, transform: ft() }, g.roots.push(m), d.display && r(g, m, d.display), [m];
      }), m;
    },
    /** Change what a surface is made from. `above`: what is made of it, computed again, in the same Undo step. */
    editSurface(d, m, g, h = []) {
      E("Edit surface", ($) => {
        const T = $.nodes[d];
        if (T?.kind !== "surface")
          throw new Error(p("Select a surface"));
        En($, d);
        const O = mi(m, $);
        delete O.distanceValue;
        const { id: G, name: V, color: Q, transform: K, reference: ae, provenance: ee, physics: H } = T;
        $.nodes[d] = { id: d, kind: "surface", surfaceVersion: 1, ...O, name: V, color: Q, transform: K, reference: ae, ...ee ? { provenance: ee } : {}, ...H ? { physics: H } : {} }, g && r($, d, g);
        for (const te of h)
          r($, te.id, te.display);
      });
    },
    /** Thicken, join or split with sheets (document version 63), in one Undo step. The bodies an entry uses (`source`, `others`)
     * leave the top level; the new ones take the place of the first. Two cuts may share their source and sheet (both sides). */
    addSurfaceFeatures(d) {
      if (!d.length)
        throw new Error(p("Select a sheet"));
      const m = d.map((h) => h.id ?? Se()), g = d[0].settings.operation;
      return E(g === "thicken" ? "Thicken sheet" : g === "join" ? "Join sheets" : g === "sheet-fillet" ? "Fillet sheets" : g === "trim" ? "Trim sheet" : "Cut with a sheet", (h) => {
        const $ = [...new Set(d.flatMap((V) => [V.source, ...V.others ?? []]))], T = new Set(h.roots.map((V) => h.nodes[V].name));
        for (const V of $) {
          if (!h.roots.includes(V))
            throw new Error(p("Select top-level bodies"));
          if (h.joints?.some((Q) => Q.bodyA === V || Q.bodyB === V))
            throw new Error(p("Detach this body’s joints before adding an exact feature"));
          if (h.tracers?.some((Q) => Q.bodyId === V))
            throw new Error(p("Remove this body’s motion tracers before adding an exact feature"));
          if (h.nodes[V].role === "hole")
            throw new Error(p("Hole cutters cannot be split; split the body they cut"));
        }
        ze(h, d.some((V) => Ia(V.settings)) ? Ca : cs);
        const O = h.roots.indexOf(d[0].source), G = [];
        return d.forEach((V, Q) => {
          const { operation: K } = V.settings, ae = h.nodes[V.source], ee = K === "split" ? V.others ?? [] : K === "trim" ? [V.source] : [V.source, ...V.others ?? []];
          if (!wl(K))
            throw new Error(p("Choose thicken, join or cut"));
          if (Object.hasOwn(h.nodes, m[Q]))
            throw new Error(p("Object identity already exists"));
          for (const ye of ee)
            if (hr(h, ye) === !1)
              throw new Error(p`${h.nodes[ye].name} is a solid, not a sheet. Thicken, join and cut take sheets.`);
          if (K === "split" && (hr(h, V.source) !== !1 || ae.reference))
            throw new Error(hr(h, V.source) ? hi(ae) : p("Reference helpers cannot be combined into printable solids"));
          if (K === "trim") {
            const ye = V.others?.[0] ? h.nodes[V.others[0]] : void 0;
            if (!ye || hr(h, ye.id) !== !1 || ye.reference)
              throw new Error(ye && hr(h, ye.id) ? hi(ye) : p("Reference helpers cannot be combined into printable solids"));
          }
          const H = ae.physics, te = yt(K === "join" && !V.others?.length ? p`${ae.name}, closed` : K === "split" ? V.settings.keep === "below" ? p`${ae.name} below the sheet` : p`${ae.name} above the sheet` : fs(K, ae.name), T);
          T.add(te), h.nodes[m[Q]] = {
            kind: "exact-feature",
            featureVersion: 1,
            source: V.source,
            ...V.others?.length ? { others: [...V.others] } : {},
            ...Wn(V.settings),
            id: m[Q],
            name: te,
            color: K === "thicken" ? "#8fa3b5" : ae.color,
            transform: ft(),
            ...K === "join" || K === "sheet-fillet" || K === "trim" ? { reference: !0 } : {},
            ...H && K === "split" ? { physics: structuredClone(H) } : {}
          }, V.display && r(h, m[Q], V.display), G.push(m[Q]);
        }), h.roots = h.roots.filter((V) => !$.includes(V)), h.roots.splice(Math.min(O, h.roots.length), 0, ...G), m;
      }), m;
    },
    /** Change an exact feature's settings. Without a new display the old mesh is dropped (stale). */
    /** `above`: features made on it, computed again for the new settings, in the same Undo step. `thickness`: of the plate a sheet is made of. */
    editExactFeature(d, m, g, h = [], $, T) {
      E("Edit exact feature", (O) => {
        const G = O.nodes[d];
        if (G?.kind !== "exact-feature")
          throw new Error(p("Select an exact feature"));
        if (T) {
          if (!G.sketchId)
            throw new Error(p("Only an extrusion or cut on a face has a sketch"));
          if (T.plane !== void 0 && typeof T.plane != "object")
            throw new Error(p("Choose another face; the sketch stays on a face."));
          const Q = O.sketches?.[G.sketchId];
          let K = T.plane ? { ...T, plane: di(T.plane) } : { ...T };
          if (K.profile && Q && K.profile.kind !== Q.profile.kind) {
            Fn(O, K.profile), O.sketches[G.sketchId] = { ...Q, profile: { ...structuredClone(K.profile), id: Q.profile.id } };
            const { profile: ae, ...ee } = K;
            K = ee;
          } else K.profile && Q && (K = { ...K, profile: { ...K.profile, id: Q.profile.id } });
          gr(O, G.sketchId, K);
        }
        pr(O, d, G.kind), ze(O, ds(m));
        const V = { ...G };
        delete V.display;
        for (const Q of as)
          delete V[Q];
        if (O.nodes[d] = { ...V, ...Wn(m) }, $ !== void 0) {
          const Q = O.nodes[G.source];
          if (Q.kind !== "extrusion")
            throw new Error(p("Only a plate drawn as a sketch has a thickness to change here. Change the body the sheet was made of."));
          O.nodes[Q.id] = { ...Q, distance: $ };
        }
        g && r(O, d, g);
        for (const Q of h)
          r(O, Q.id, Q.display);
      });
    },
    /** Take an exact feature out again: its source takes its place. `above`: the features made on it, computed again. */
    removeExactFeature(d, m = []) {
      E("Remove exact feature", (g) => {
        if (g.nodes[d]?.kind !== "exact-feature")
          throw new Error(p("Select an exact feature"));
        pr(g, d, "exact-feature");
        const h = g.roots.find((T) => tc(g, T, d)), $ = zu(g, d);
        for (const { id: T, display: O } of m)
          r(g, T, O);
        return [h === void 0 || h === d ? $ : h];
      });
    },
    /** Bodies read from a STEP file by the exact kernel, as `exact-body` nodes in one Undo step
     * (document version 45). Only inside `withKernel`: the B-rep and display are the kernel's. */
    /** With `groups` (a STEP file's product structure), the bodies are grouped as the file
     * assembles them: each group lists the indices of its entries and of its parent group. */
    addExactBodies(d, m = "Import STEP", g = []) {
      if (!d.length)
        throw new Error(p("The STEP file holds no solid to import."));
      if (!o)
        throw new Error(p("Imported exact bodies can only be committed by the exact kernel."));
      d.forEach(($, T) => {
        if ($.copyOf && !(Number.isInteger($.copyOf.source) && $.copyOf.source >= 0 && $.copyOf.source < T && !d[$.copyOf.source].copyOf))
          throw new Error(p("A repeated part must follow the body it repeats."));
      });
      const h = d.map(($) => $.id ?? Se());
      return E(m, ($) => {
        const T = d.some((G) => !G.copyOf && G.body.freeform) ? li : d.some((G) => G.copyOf) ? fi : 45;
        ze($, T);
        const O = new Set($.roots.map((G) => $.nodes[G].name));
        return d.forEach((G, V) => {
          if (Object.hasOwn($.nodes, h[V]))
            throw new Error(p("Object identity already exists"));
          const Q = yt(G.name.trim() || p("STEP body"), O);
          O.add(Q);
          const K = G.color && /^#[0-9a-fA-F]{6}$/.test(G.color) ? G.color : "#9aa7b4";
          if (G.copyOf) {
            const { position: ae, rotation: ee } = G.copyOf.transform;
            $.nodes[h[V]] = { id: h[V], kind: "instance", instanceVersion: 1, source: h[G.copyOf.source], name: Q, color: K, transform: { position: [...ae], rotation: [...ee], scale: [1, 1, 1] } };
          } else
            $.nodes[h[V]] = {
              ...ui(G.body),
              id: h[V],
              name: Q,
              color: K,
              transform: { ...ft(), position: G.position ? [...G.position] : [0, 0, 0] }
            };
          $.roots.push(h[V]);
        }), g.length && qu($, g, h), h;
      }), h;
    },
    /** Replace an existing exact-body's B-rep, display and saved freeform cage in one Undo step (P12d slice 1). */
    updateExactBody(d, m, g = "Edit freeform") {
      if (!o)
        throw new Error(p("Imported exact bodies can only be committed by the exact kernel."));
      E(g, (h) => {
        const $ = h.nodes[d];
        if ($?.kind !== "exact-body")
          throw new Error(p("Select an exact body"));
        m.freeform && ze(h, li);
        const { name: T, color: O, transform: G, reference: V, role: Q, provenance: K, physics: ae } = $;
        h.nodes[d] = { ...ui(m), id: d, name: T, color: O, transform: G, ...V ? { reference: V } : {}, ...Q ? { role: Q } : {}, ...K ? { provenance: K } : {}, ...ae ? { physics: ae } : {} };
      });
    },
    /** Commit display meshes the exact kernel computed for the current model, in one Undo step. */
    /** With `edges`, the feature's edges as they are named now (it was chosen before document version 59). */
    setExactFeatureDisplays(d) {
      d.length && E("Recompute exact features", (m) => {
        for (const { id: g, edges: h } of d)
          if (h) {
            const $ = m.nodes[g];
            if ($?.kind !== "exact-feature")
              throw new Error(p("Select an exact feature"));
            m.nodes[g] = { ...$, edges: bl(h, !0) };
          }
        for (const { id: g, display: h } of d)
          r(m, g, h);
      });
    },
    fragment(d = i) {
      return qc(s, d);
    },
    insert(d, m = [0, 0, 0], g = {}) {
      const h = on(d);
      if (h.parametric && !g.mergeParameters)
        throw new Error(p("Enable parameter namespace merging when inserting a parametric model"));
      const $ = g.replace ?? [];
      E(g.label ?? "Add shape", (T) => {
        if ($.length) {
          if ($.some((O) => !T.roots.includes(O)))
            throw new Error(p("Select a top-level body"));
          T.roots = T.roots.filter((O) => !$.includes(O)), T.joints && (T.joints = Fr(T.joints.filter((O) => T.roots.includes(O.bodyA) && T.roots.includes(O.bodyB)))), Br(T);
        }
        return Ri(T, h, (O) => {
          O.transform.position = O.transform.position.map((G, V) => G + m[V]);
        }, g.mergeParameters ? m : void 0, g.keepSuppressed);
      });
    },
    /** Records where bodies come from and under which licence (document version 56). Exports carry it. */
    recordLicence(d, m) {
      if (!d.length || d.some((g) => !s.roots.includes(g)))
        throw new Error(p("Select top-level bodies, or name them"));
      E("Record source and licence", (g) => {
        pn(g), g.version = Math.max(Ir, g.version);
        const h = new TextEncoder().encode(JSON.stringify(d.map((T) => s.nodes[T]))), $ = Ea(m, { bytes: h, format: "crispcad-body" }, "Recorded for the body as it was in CrispCAD at this time");
        g.provenance = { version: 1, records: [...(g.provenance?.records ?? []).map((T) => structuredClone(T)), $] };
        for (const T of d)
          g.nodes[T] = { ...g.nodes[T], provenance: [...g.nodes[T].provenance ?? [], $.id] };
        return [...d];
      });
    },
    /** Takes back licences the user recorded. Records from a library or an imported file stay. */
    clearRecordedLicence(d) {
      const m = new Set((s.version >= 5 ? s.provenance?.records ?? [] : []).filter((h) => h.asset.licence.review === "declared" && h.selectedFile.format === "crispcad-body").map((h) => h.id)), g = d.filter((h) => s.nodes[h]?.provenance?.some(($) => m.has($)));
      return g.length && E("Remove recorded licence", (h) => {
        for (const $ of g) {
          const { provenance: T, ...O } = h.nodes[$], G = T.filter((V) => !m.has(V));
          h.nodes[$] = { ...O, ...G.length ? { provenance: G } : {} };
        }
        return ci(h), h.provenance?.records.length || delete h.provenance, [...d];
      }), g.length;
    },
    /** Standard parts (fasteners.ts) placed by world transforms, in one Undo step. Each fragment
     * root gets `transform` composed with its own. Returns the new root ids. */
    insertPlaced(d, m = "Insert standard parts") {
      if (!d.length)
        throw new Error(p("Nothing to insert"));
      const g = d.map(($) => on($.fragment));
      if (g.some(($) => $.parametric))
        throw new Error(p("Enable parameter namespace merging when inserting a parametric model"));
      let h = [];
      return E(m, ($) => (h = g.flatMap((T, O) => Ri($, T, (G) => {
        G.transform = Ju(d[O].transform, G.transform);
      })), h)), h;
    },
    /** Standard holes (`hole` nodes, document version 47) in one Undo step. With `target`, the
     * holes cut that top-level body: they join it when it is already a solid/hole union, otherwise
     * the body and the holes become one. Returns the hole ids. */
    addStandardHoles(d, m, g = "Add standard hole") {
      if (!d.length)
        throw new Error(p("Nothing to insert"));
      const h = d.map(() => Se());
      return E(g, ($) => {
        ze($, 47);
        const T = new Set(Object.values($.nodes).map((K) => K.name));
        if (d.forEach((K, ae) => {
          const ee = yt(K.name ?? p`${K.hole.standard.thread} hole`, T);
          T.add(ee), $.nodes[h[ae]] = { ...structuredClone(K.hole), id: h[ae], name: ee, color: "#7d8794", role: "hole", transform: structuredClone(K.transform) };
        }), m === void 0)
          return $.roots.push(...h), h;
        const O = $.nodes[m];
        if (!O || !$.roots.includes(m))
          throw new Error(p("Choose a top-level body for the hole"));
        if (O.reference || O.role === "hole")
          throw new Error(p("Holes cut solid bodies, not reference helpers or other holes"));
        const G = JSON.stringify(O.transform) === JSON.stringify(ft());
        if (O.kind === "boolean" && O.useHoleRoles && G && O.inputs.length + h.length <= 100)
          return O.inputs = [...O.inputs, ...h], h;
        if ($.joints?.some((K) => K.bodyA === m || K.bodyB === m))
          throw new Error(p("Detach the selected bodies’ joints before combining them"));
        const V = Se(), Q = O.physics ?? gn();
        return $.nodes[V] = { id: V, kind: "boolean", operation: "union", inputs: [m, ...h], useHoleRoles: !0, name: O.name, color: O.color, transform: ft(), physics: { ...Q, intent: "rigid", parameters: void 0, sourcePreset: void 0, collisionHint: void 0 } }, O.name = yt(p`${O.name} body`, T), $.roots.splice($.roots.indexOf(m), 1, V), h;
      }), h;
    },
    add(d, m = {}) {
      const g = Se();
      return E(`Add ${d.kind}`, (h) => (h.nodes[g] = { ...structuredClone(d), id: g, name: yt(m.name ?? `${d.kind[0].toUpperCase()}${d.kind.slice(1)}`, new Set(h.roots.map(($) => h.nodes[$].name))), color: m.color ?? "#eea52b", transform: structuredClone(m.transform ?? ft()) }, h.roots.push(g), [g])), g;
    },
    update(d, m) {
      E("Edit object", (g) => {
        if (!g.nodes[d])
          throw new Error(p("Object does not exist"));
        if (En(g, d), g.version >= 5 && "provenance" in m)
          throw new Error("Use attachProvenance to record sources");
        if ("program" in m)
          throw new Error(p("Use updateCode to edit a code program"));
        if ("generator" in m)
          throw new Error(p("Use shape regeneration to change generator inputs"));
        if (g.nodes[d].kind === "exact-body" && ["brep", "display", "measures", "origin", "bodyVersion"].some(($) => $ in m))
          throw new Error(p("An imported exact body keeps its B-rep; import the STEP file again to replace it"));
        if (g.nodes[d].kind === "surface" && ["display", "surfaceVersion", "reference", ...gl].some(($) => $ in m))
          throw new Error(p("A surface is a sheet: it stays a reference body. Change what it is made from with surface edit."));
        if (g.nodes[d].kind === "exact-feature" && ["display", "source", "others", "featureVersion", ...as].some(($) => $ in m))
          throw new Error(p("Edit an exact feature with Edit exact feature, or recompute it with the exact kernel"));
        if (m.id && m.id !== d || m.kind && m.kind !== g.nodes[d].kind)
          throw new Error(p("Cannot change object identity or kind"));
        m.physics?.massOverride !== void 0 && ze(g, ii), m.physics?.collisionMode !== void 0 && ze(g, ai);
        const h = yl(g.nodes[d], { ...g.nodes[d], ...structuredClone(m) });
        zr(g, h), g.nodes[d] = h;
      });
    },
    transform(d) {
      E("Transform selection", (m) => {
        for (const { id: g, transform: h } of d) {
          if (!m.nodes[g])
            throw new Error(p("Object does not exist"));
          En(m, g);
          const $ = { ...m.nodes[g], transform: pl(m.nodes[g], structuredClone(h)) };
          zr(m, $), m.nodes[g] = $;
        }
      });
    },
    setRole(d, m = i) {
      E("Change solid/hole role", (g) => {
        const h = [...new Set(m)];
        if (!h.length || !h.every(($) => g.roots.includes($)))
          throw new Error(p("Select a top-level body"));
        if (h.some(($) => g.nodes[$].reference))
          throw new Error(p("Reference helpers cannot be hole cutters"));
        if (d === "hole" && g.joints?.some(($) => h.includes($.bodyA) || h.includes($.bodyB)))
          throw new Error(p("Detach the selected bodies’ joints before changing them to holes"));
        g.version = Math.max(g.version, 7);
        for (const $ of h)
          g.nodes[$] = { ...g.nodes[$], role: d };
        Br(g);
      });
    },
    combine(d, m = i) {
      const g = [...new Set(m)], h = Se();
      return E(d === "subtract" ? "Subtract (first selected is the base)" : d, ($) => {
        if (g.length < 2 || !g.every((ee) => $.roots.includes(ee)))
          throw new Error(p("Select at least two top-level bodies"));
        if (g.some((ee) => $.nodes[ee].reference))
          throw new Error(p("Reference helpers cannot be combined into printable solids"));
        if ($.joints?.some((ee) => g.includes(ee.bodyA) || g.includes(ee.bodyB)))
          throw new Error(p("Detach the selected bodies’ joints before combining them"));
        const T = d === "union" ? g.filter((ee) => $.nodes[ee].role === "hole") : [], O = g.filter((ee) => !T.includes(ee)), G = T.length > 0, V = O.length ? O : g, Q = V[0], K = $.nodes[Q].physics ?? gn();
        if (V.some((ee) => {
          const H = $.nodes[ee].physics ?? gn();
          return H.densityKgM3 !== K.densityKgM3 || H.friction !== K.friction || H.restitution !== K.restitution || H.motion !== K.motion;
        }))
          throw new Error(p("Combined solids must share density, contact material and motion type. Keep different materials as separate bodies."));
        $.nodes[h] = { id: h, kind: "boolean", operation: d, inputs: g, ...G ? { useHoleRoles: !0, ...O.length ? {} : { role: "hole" } } : {}, name: d[0].toUpperCase() + d.slice(1), color: $.nodes[Q].color, transform: ft(), physics: { ...K, intent: "rigid", parameters: void 0, sourcePreset: void 0, collisionHint: void 0, massOverride: void 0 } }, G && ($.version = Math.max($.version, 7));
        const ae = Math.min(...g.map((ee) => $.roots.indexOf(ee)));
        return $.roots = $.roots.filter((ee) => !g.includes(ee)), $.roots.splice(ae, 0, h), [h];
      }), h;
    },
    separate(d) {
      E("Separate operands", (m) => {
        const g = m.nodes[d];
        if (g?.kind !== "boolean" || !m.roots.includes(d))
          throw new Error(p("Select a top-level operation"));
        if (m.joints?.some((h) => h.bodyA === d || h.bodyB === d))
          throw new Error(p("Detach this body’s joints before separating its operands"));
        if (JSON.stringify(g.transform) !== JSON.stringify(ft()))
          throw new Error(p("Reset the operation transform before separating its operands"));
        if (m.version >= 5 && g.provenance)
          for (const h of g.inputs)
            m.nodes[h].provenance = [.../* @__PURE__ */ new Set([...m.nodes[h].provenance ?? [], ...g.provenance])];
        return m.roots.splice(m.roots.indexOf(d), 1, ...g.inputs), delete m.nodes[d], ci(m), m.parametric && (m.parametric.bindings = m.parametric.bindings.filter((h) => h.nodeId !== d)), [...g.inputs];
      });
    },
    duplicate(d = i) {
      E("Duplicate", (m) => {
        const g = d.filter((G) => m.roots.includes(G));
        if (!g.length)
          throw new Error(p("Select a top-level body"));
        const h = m.parametric?.bindings.slice() ?? [], $ = [], T = /* @__PURE__ */ new Map(), O = /* @__PURE__ */ new Map();
        for (const G of g) {
          const V = /* @__PURE__ */ new Map(), Q = (ee) => {
            if (V.has(ee))
              return V.get(ee);
            const H = Se();
            V.set(ee, H);
            const te = to(m.nodes[ee]);
            if (te.id = H, te.kind === "boolean" && (te.inputs = te.inputs.map(Q)), (te.kind === "mirror" || te.kind === "split" || te.kind === "pattern" || te.kind === "exact-feature") && (te.source = Q(te.source)), te.kind === "exact-feature" && Object.assign(te, is(te, (ye) => V.get(ye))), te.kind === "exact-feature" && te.sketchId && m.sketches?.[te.sketchId]) {
              const ye = structuredClone(m.sketches[te.sketchId]);
              ye.id = Se(), ye.profile.id = Se(), delete ye.artworkSourceId, delete ye.artworkProfile, typeof ye.plane == "object" && (ye.plane = { face: Aa(ye.plane.face, (De) => V.get(De)) }), m.sketches[ye.id] = ye, te.sketchId = ye.id;
            }
            if (vs(te)) {
              let ye = T.get(te.sketchId);
              if (!ye) {
                ye = Se(), T.set(te.sketchId, ye);
                const De = structuredClone(m.sketches[te.sketchId]);
                De.id = ye, De.profile.id = Se(), delete De.artworkSourceId, delete De.artworkProfile, m.sketches[ye] = De;
              }
              te.sketchId = ye;
            }
            return m.nodes[H] = te, H;
          }, K = Q(G), ae = m.nodes[K];
          ae.name = yt(ae.name.replace(/(?: copy| Kopie)(?: \d+)?$/, "") + p(" copy"), new Set(m.roots.map((ee) => m.nodes[ee].name))), ae.transform.position[0] += 10, m.roots.push(K), $.push(K);
          for (const [ee, H] of V)
            O.set(ee, H);
          m.parametric && m.parametric.bindings.push(...h.filter((ee) => V.has(ee.nodeId)).map((ee) => ({ ...ee, nodeId: V.get(ee.nodeId), expression: ee.nodeId === G && ee.property === "positionX" ? ml(ee.expression, m.parametric, 10) : ee.expression })));
        }
        if (Sa(m, m, O), m.version >= 8 && m.tracers) {
          const G = m.tracers.slice();
          m.tracers.push(...G.filter((V) => O.has(V.bodyId)).map((V) => ({ ...structuredClone(V), id: Se(), bodyId: O.get(V.bodyId) })));
        }
        return m.joints && m.joints.push(...Qa(m.joints.filter((G) => g.includes(G.bodyA) && g.includes(G.bodyB)), O, m.joints)), $;
      });
    },
    remove(d = i, m = "Delete") {
      E(m, (g) => {
        if (!d.some((h) => g.roots.includes(h)))
          throw new Error(p("Select a top-level body"));
        return g.roots = g.roots.filter((h) => !d.includes(h)), g.joints && (g.joints = Fr(g.joints.filter((h) => g.roots.includes(h.bodyA) && g.roots.includes(h.bodyB)))), Br(g), [];
      });
    },
    setInitialVelocity(d, m, g) {
      E("Set initial velocity", (h) => {
        if (In(h), !h.roots.includes(d))
          throw new Error(p("Select a top-level body"));
        h.nodes[d].physics = { ...h.nodes[d].physics ?? gn(), initialVelocityMmS: [...m], initialAngularVelocityDps: [...g] };
      });
    },
    setSimulation(d) {
      E("Configure simulation", (m) => {
        In(m), (d.ignoreJointedCollisions !== void 0 || d.collisionExclusions !== void 0) && ze(m, ai), m.simulation = structuredClone(d);
      });
    },
    applyPhysicsMaterial(d, m = i) {
      E("Change physics material", (g) => {
        if (!m.length)
          throw new Error(p("Select a top-level body"));
        for (const h of m) {
          if (!g.roots.includes(h) || g.nodes[h].reference || g.nodes[h].role === "hole")
            throw new Error(p("Select a top-level body"));
          g.nodes[h].physics = hl(g.nodes[h].physics ?? gn(), d);
        }
      });
    },
    /** Set or clear explicit mass, centre-of-mass or inertia overrides (document version 78). */
    setMassOverride(d, m) {
      E(m ? "Set mass override" : "Clear mass override", (g) => {
        if (!g.roots.includes(d) || g.nodes[d].reference || g.nodes[d].role === "hole")
          throw new Error(p("Select a top-level body"));
        const h = g.nodes[d].physics ?? gn();
        if (m === void 0) {
          const T = { ...h };
          delete T.massOverride, g.nodes[d].physics = T;
          return;
        }
        ze(g, ii);
        const $ = {};
        m.massKg !== void 0 && ($.massKg = m.massKg), m.centerOfMassMm !== void 0 && ($.centerOfMassMm = [...m.centerOfMassMm]), m.inertiaKgMm2 !== void 0 && ($.inertiaKgMm2 = [...m.inertiaKgMm2]), g.nodes[d].physics = { ...h, massOverride: $ };
      });
    },
    addJoint(d, m, g, h, $, T = {}) {
      let O = "";
      return E("Add connector", (G) => {
        In(G);
        const V = si(G, d, m, g, h, $, T);
        ["hinge", "slider"].includes(d) && (V.control = { port: va(G.joints ?? []) }), O = V.id, (G.joints ?? (G.joints = [])).push(V);
      }), O;
    },
    moveJoint(d, m, g) {
      E("Move connector", (h) => {
        const $ = h.joints?.find((O) => O.id === d);
        if (!$)
          throw new Error(p("Unknown connector"));
        const T = si(h, $.kind, $.bodyA, $.bodyB, m, g);
        for (const O of ["anchorA", "anchorB", "axisA", "axisB"])
          $[O] = T[O];
      });
    },
    updateJoint(d, m) {
      E("Edit connector", (g) => {
        const h = g.joints?.find(($) => $.id === d);
        if (!h)
          throw new Error(p("Unknown connector"));
        (m.spring !== void 0 || m.drive !== void 0) && ze(g, dl), Object.assign(h, structuredClone(m)), "spring" in m && m.spring === void 0 && delete h.spring, "drive" in m && m.drive === void 0 && delete h.drive;
      });
    },
    /** Printer profiles (document version 69): one Undo step each. The active one sizes every script parameter that names a fit. */
    editPrinters(d, m, g = []) {
      j(d, m, g);
    },
    addPrinterProfile(d, m = !0) {
      const g = d.id ?? Se();
      return j("Add printer profile", (h) => {
        if (h.profiles.some(($) => $.id === g))
          throw new Error(p("That printer profile exists already"));
        h.profiles.push(structuredClone({ ...d, id: g })), m && (h.active = g);
      }), g;
    },
    /** Requirements kept in the model (document version 64): one Undo step each; returns the new one's id. */
    addRequirement(d) {
      const m = d.id ?? Se();
      return E("Add requirement", (g) => {
        ze(g, d.face !== void 0 || d.direction !== void 0 ? oi : fl), g.requirements = [...g.requirements ?? [], structuredClone({ ...d, id: m })];
      }), m;
    },
    updateRequirement(d, m) {
      E("Edit requirement", (g) => {
        const h = g.requirements ?? [], $ = h.findIndex((O) => O.id === d);
        if ($ < 0)
          throw new Error(p("No such requirement"));
        const T = { ...h[$], ...structuredClone(m) };
        for (const O of Object.keys(T))
          T[O] === void 0 && delete T[O];
        (T.face !== void 0 || T.direction !== void 0) && ze(g, oi), g.requirements = h.map((O, G) => G === $ ? T : O);
      });
    },
    /** Building instructions (document version 66): the whole block replaced in one Undo step; undefined removes it. */
    setInstructions(d, m = "Edit building steps") {
      E(m, (g) => {
        if (!d) {
          delete g.instructions;
          return;
        }
        ze(g, d.steps.some((h) => h.view !== void 0) ? $a : ka), g.instructions = structuredClone(d), ul(g);
      });
    },
    removeRequirement(d) {
      E("Remove requirement", (m) => {
        const g = m.requirements ?? [];
        if (!g.some(($) => $.id === d))
          throw new Error(p("No such requirement"));
        const h = g.filter(($) => $.id !== d);
        h.length ? m.requirements = h : delete m.requirements;
      });
    },
    removeJoint(d) {
      E("Remove connector", (m) => {
        m.joints && (m.joints = Fr(m.joints.filter((g) => g.id !== d)));
      });
    },
    /** Couple two hinges as meshing gears: ω(second) = ratio · ω(first), relative to each hinge frame. */
    meshGears(d, m, g) {
      E("Mesh gears", (h) => {
        const $ = h.joints?.find((O) => O.id === d), T = h.joints?.find((O) => O.id === m);
        if ($?.kind !== "hinge" || T?.kind !== "hinge" || $ === T)
          throw new Error(p("Choose two different hinge connectors"));
        if (!Number.isFinite(g) || Math.abs(g) < 1e-3 || Math.abs(g) > 1e3)
          throw new Error(p("Gear ratio must be between 0.001 and 1000 in magnitude"));
        In(h), delete T.gearMesh, $.gearMesh = { joint: T.id, ratio: g };
      });
    },
    unmeshGears(d) {
      E("Unmesh gears", (m) => {
        const g = m.joints?.find((h) => h.id === d);
        if (!g?.gearMesh)
          throw new Error(p("This connector has no gear mesh"));
        delete g.gearMesh;
      });
    },
    addTracer(d, m, g = "#ef8354") {
      let h = "";
      return E("Add motion tracer", ($) => {
        In($), h = Se(), ($.tracers ?? ($.tracers = [])).push({ id: h, bodyId: d, point: [...m], color: g });
      }), h;
    },
    removeTracer(d) {
      E("Remove motion tracer", (m) => {
        m.version >= 8 && (m.tracers = m.tracers?.filter((g) => g.id !== d));
      });
    },
    setMotorPort(d, m) {
      E("Configure motor port", (g) => {
        const h = g.joints?.find(($) => $.id === d);
        if (!h || !["hinge", "slider"].includes(h.kind))
          throw new Error(p("Unknown hinge joint"));
        m === null ? delete h.control : h.control = { port: m };
      });
    },
    detachJoints(d = i) {
      E("Detach joints", (m) => {
        m.joints && (m.joints = Fr(m.joints.filter((g) => !d.includes(g.bodyA) && !d.includes(g.bodyB))));
      });
    },
    undo() {
      const d = w.pop();
      if (!d)
        return;
      const m = c;
      k.push(J()), { document: s, selection: i, label: c } = d, a++, N({ version: 1, kind: "undo" }, `Undo: ${m}`), R();
    },
    redo() {
      const d = k.pop();
      d && (w.push(J()), { document: s, selection: i, label: c } = d, a++, N({ version: 1, kind: "redo" }, `Redo: ${c}`), R());
    },
    /** Takes another state of this project (from a connected agent) as one Undo step. */
    replaceDocument(d, m) {
      const g = on(d);
      if (g.id !== s.id)
        throw new Error(p("The change belongs to another project."));
      E(m, (h) => {
        const $ = h;
        for (const T of Object.keys($))
          delete $[T];
        return Object.assign($, structuredClone(g)), i.filter((T) => g.roots.includes(T));
      });
    },
    load(d) {
      s = Rr(typeof d == "string" ? Vc(d) : on(d)), l = !1, i = [], w.length = 0, k.length = 0, c = "Opened", a++, R();
    },
    serialize() {
      return ga(s);
    },
    dispose() {
      y = !0, S.clear(), b.clear(), w.length = 0, k.length = 0;
    }
  };
  return ue;
}
const Wu = { stl: "sidecar", "3mf": "embedded", obj: "comments", urdf: "comments", mjcf: "comments", step: "comments", ldraw: "comments", dxf: "comments" }, hs = (e, t) => e.roots.includes(t) && !e.nodes[t].reference && e.nodes[t].role !== "hole", rc = (e) => typeof e == "string" && !!e.trim() && e.length <= 4096 && !/[\u0000-\u001f]/.test(e);
function oc(e, t, n) {
  const o = on(e), r = (n?.length ? n : o.roots).filter((w) => hs(o, w)), s = [], i = /* @__PURE__ */ new Set(), a = /* @__PURE__ */ new Set();
  if (o.version >= 5) {
    const w = (k) => {
      if (i.has(k))
        return;
      i.add(k);
      const S = o.nodes[k], b = [...S.provenance ?? []];
      s.push({ id: k, provenanceIds: b }), b.forEach((B) => a.add(B)), _a(S).forEach(w);
    };
    r.forEach(w);
  }
  const c = (o.version >= 5 ? o.provenance?.records ?? [] : []).filter((w) => a.has(w.id)), l = c.length > 0, y = Wu[t];
  return { format: t, rootIds: r, attributed: l, records: c, nodes: s, carrier: y, terms: Ta(c), notesRequired: l && (y === "sidecar" || y === "embedded") };
}
function Gu(e, t, n = {}) {
  const o = oc(e, t, n.rootIds);
  if (o.terms.nonCommercial.length && !n.nonCommercial)
    throw new Ss(o.terms.nonCommercial, "export");
  if (o.notesRequired && !rc(n.modificationNotes))
    throw new Error(p("Describe changes since insertion accurately (modificationNotes), including when unchanged."));
  return o;
}
const sr = { value: -1 / 0, exact: !0 }, uo = { value: 1 / 0, exact: !1 }, Jr = (e, t) => e[0] * t[0] + e[1] * t[1] + e[2] * t[2], Is = (e) => 1e-9 * (1 + Math.abs(e)), Li = /* @__PURE__ */ new WeakMap();
function Xu(e) {
  let t = Li.get(e);
  return t || (t = eu(e), Li.set(e, t)), t;
}
function ms(e) {
  if (!e.length)
    return sr;
  const t = Math.max(...e.map((n) => n.value));
  return { value: t, exact: t === -1 / 0 || e.some((n) => n.exact && n.value >= t - Is(t)) };
}
function sc(e) {
  const [t, ...n] = e;
  return !t || t.value === -1 / 0 ? sr : { value: t.value, exact: t.exact && n.every((o) => o.value < t.value - Is(t.value)) };
}
const ic = (e) => ({ value: e.reduce((t, n) => t + n.value, 0), exact: e.every((t) => t.exact) }), ac = (e) => e.length === 1 ? e[0] : { value: Math.min(...e.map((t) => t.value)), exact: !1 };
function Hu(e) {
  const t = e * Math.PI / 180;
  return [Math.cos(t), -Math.sin(t), Math.sin(t), Math.cos(t)];
}
function Fi(e, t) {
  const n = Math.hypot(...e), [o, r, s] = e.map((y) => y / n), i = t * Math.PI / 180, a = Math.cos(i), c = Math.sin(i), l = 1 - a;
  return [l * o * o + a, l * o * r - c * s, l * o * s + c * r, l * o * r + c * s, l * r * r + a, l * r * s - c * o, l * o * s - c * r, l * r * s + c * o, l * s * s + a];
}
const No = (e, t) => [e[0] * t[0] + e[3] * t[1] + e[6] * t[2], e[1] * t[0] + e[4] * t[1] + e[7] * t[2], e[2] * t[0] + e[5] * t[1] + e[8] * t[2]];
function zt(e, t) {
  const [n, o] = t;
  switch (e.kind) {
    case "empty":
      return sr;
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
      const r = zt(e.profile, t);
      return { value: r.value + n * e.vector[0] + o * e.vector[1], exact: r.exact };
    }
    case "scale":
      return zt(e.profile, [n * e.vector[0], o * e.vector[1]]);
    case "rotate": {
      const [r, s, i, a] = Hu(e.angle);
      return zt(e.profile, [r * n + i * o, s * n + a * o]);
    }
    case "affine": {
      const r = e.matrix, s = zt(e.profile, [r[0] * n + r[3] * o, r[1] * n + r[4] * o]);
      return { value: s.value + n * r[2] + o * r[5], exact: s.exact };
    }
    case "offset": {
      const r = zt(e.profile, t);
      return e.distance >= 0 && e.round ? { value: r.value + e.distance * Math.hypot(n, o), exact: r.exact } : e.distance <= 0 ? { value: r.value, exact: e.distance === 0 && r.exact } : uo;
    }
    case "union":
    case "hull":
      return ms(e.profiles.map((r) => zt(r, t)));
    case "subtract":
      return sc(e.profiles.map((r) => zt(r, t)));
    case "intersect":
      return ac(e.profiles.map((r) => zt(r, t)));
    case "minkowski":
      return ic(e.profiles.map((r) => zt(r, t)));
    default:
      return uo;
  }
}
function _t(e, t) {
  const [n, o, r] = t, s = Math.hypot(n, o);
  switch (e.kind) {
    case "empty":
      return sr;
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
        return { value: Ql(Xu(e.smooth), t), exact: !0 };
      let i = -1 / 0;
      for (const a of e.points)
        i = Math.max(i, Jr(a, t));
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
        return uo;
      const i = zt(e.profile, [n, o]);
      return { value: i.value + Math.max(0, r * e.height), exact: i.exact };
    }
    case "revolve": {
      if (e.angle === 0)
        return sr;
      const i = Math.min(Math.abs(e.angle), 360) * Math.PI / 180, [a, c] = e.angle > 0 ? [0, i] : [-i, 0], l = (N) => n * Math.cos(N) + o * Math.sin(N), y = Math.atan2(o, n), w = (N) => i >= 2 * Math.PI - 1e-12 || [N - 2 * Math.PI, N, N + 2 * Math.PI].some((P) => P >= a && P <= c), k = w(y) ? s : Math.max(l(a), l(c)), S = w(y + Math.PI) ? -s : Math.min(l(a), l(c)), b = ms([zt(e.profile, [k, r]), zt(e.profile, [S, r])]), B = zt(e.profile, [-1, 0]);
      return { value: b.value, exact: b.exact && B.exact && B.value <= Is(0) };
    }
    case "move": {
      const i = _t(e.shape, t);
      return { value: i.value + Jr(t, e.vector), exact: i.exact };
    }
    case "scale":
      return _t(e.shape, [n * e.vector[0], o * e.vector[1], r * e.vector[2]]);
    case "rotate": {
      let i = t;
      for (const [a, c] of [[[0, 0, 1], e.vector[2]], [[0, 1, 0], e.vector[1]], [[1, 0, 0], e.vector[0]]])
        c && (i = No(Fi(a, c), i));
      return _t(e.shape, i);
    }
    case "axisRotate":
      return _t(e.shape, No(Fi(e.vector, e.angle), t));
    case "mirror": {
      const i = Math.hypot(...e.vector);
      if (i < 1e-12)
        return _t(e.shape, t);
      const a = e.vector.map((l) => l / i), c = 2 * Jr(a, t);
      return _t(e.shape, [n - c * a[0], o - c * a[1], r - c * a[2]]);
    }
    case "affine": {
      const i = e.matrix, a = _t(e.shape, No([i[0], i[1], i[2], i[4], i[5], i[6], i[8], i[9], i[10]], t));
      return { value: a.value + n * i[3] + o * i[7] + r * i[11], exact: a.exact };
    }
    case "repeat": {
      if (e.count < 1)
        return sr;
      const i = _t(e.shape, t);
      return { value: i.value + Math.max(0, (e.count - 1) * Jr(t, e.step)), exact: i.exact };
    }
    case "union":
    case "hull":
      return ms(e.shapes.map((i) => _t(i, t)));
    case "subtract":
      return sc(e.shapes.map((i) => _t(i, t)));
    case "intersect":
      return ac(e.shapes.map((i) => _t(i, t)));
    case "minkowski":
      return ic(e.shapes.map((i) => _t(i, t)));
    default:
      return uo;
  }
}
function To(e) {
  const t = [], n = [], o = { min: [], max: [] };
  for (let r = 0; r < 3; r++) {
    const s = [0, 0, 0];
    s[r] = 1;
    const i = _t(e, s);
    s[r] = -1;
    const a = _t(e, s);
    n.push(i.exact && Number.isFinite(i.value) ? i.value : void 0), t.push(a.exact && Number.isFinite(a.value) ? -a.value : void 0), o.max.push(i.value), o.min.push(-a.value);
  }
  return { min: t, max: n, limit: o };
}
async function cc(e, t) {
  const n = on(e);
  if (n.version < 5)
    throw new Error("No recorded library provenance for selected geometry; legacy fields are opaque.");
  if (!["stl", "3mf"].includes(t.format) || typeof t.filename != "string" || !t.filename.trim() || t.filename.length > 240 || /[\u0000-\u001f\u007f/\\]/.test(t.filename) || !(t.format === "stl" ? /\.stl$/i : /\.model$/i).test(t.filename))
    throw new Error("Attribution requires an STL or 3MF model part filename without a path.");
  if (!(t.bytes instanceof Uint8Array) || !t.bytes.byteLength)
    throw new Error("Attribution requires nonempty export bytes.");
  if (!rc(t.modificationNotes))
    throw new Error("Explicit export modification notes are required.");
  const o = [...t.rootIds ?? n.roots.filter((b) => hs(n, b))];
  if (!o.length || new Set(o).size !== o.length || o.some((b) => !hs(n, b)))
    throw new Error("Attribution requires distinct printable document roots.");
  const r = oc(n, t.format, o), s = [...r.records], i = r.nodes.map(({ id: b, provenanceIds: B }) => ({ id: b, provenanceIds: [...B] }));
  if (!s.length)
    throw new Error("No recorded library provenance for selected geometry.");
  const a = t.bytes.slice(), { filename: c, format: l } = t, y = t.modificationNotes, w = new TextEncoder().encode(ga(n)), [k, S] = await Promise.all([lr(a), lr(w)]);
  return {
    format: "brickwright-model-attribution",
    version: 1,
    scope: "recorded-library-provenance",
    geometryBinding: "caller-supplied-export",
    output: { filename: c, format: l, sha256: k, bytes: a.byteLength, units: "mm", modificationNotes: y },
    project: { id: n.id, title: n.title, sha256: S, hashEncoding: "utf8-serializeDocument" },
    rootIds: o,
    nodes: i,
    records: s,
    ...r.terms.nonCommercial.length ? { nonCommercialUseConfirmed: !0 } : {}
  };
}
function Zu(e) {
  const t = [
    `Credits and licences for: ${e.project.title}`,
    "",
    `This model contains ${e.records.length} recorded source${e.records.length === 1 ? "" : "s"}. Keep these credits with the model when you share it.`,
    `Changes before this export: ${e.output.modificationNotes}`,
    ""
  ], n = Ta(e.records);
  n.nonCommercial.length && t.push(`Non-commercial use only: ${n.nonCommercial.join(", ")}. Exported after the user confirmed non-commercial use.`, "");
  for (const { asset: o, selectedFile: r, modificationNotes: s } of e.records)
    t.push(`${o.title} (version ${o.version})`, `  Author: ${o.author}`, `  Licence: ${o.licence.spdx}`, `  Attribution: ${o.licence.attribution}`, `  Source: ${o.sourceUrl}`, `  File: ${r.url ?? r.path} (SHA-256 ${r.sha256})`, `  Changes when inserted: ${s}`, "");
  return t.join(`
`);
}
class Bi {
  constructor(t, n) {
    Pe(this, "source");
    Pe(this, "color");
    this.source = t, this.color = n;
  }
}
class Gt {
  constructor(t, n) {
    Pe(this, "points");
    Pe(this, "source");
    this.points = t, this.source = n ?? `polygon2d([${t.map((o) => "[" + o.join(", ") + "]").join(", ")}])`;
  }
}
class Vr {
  constructor(t) {
    Pe(this, "points");
    this.points = t;
  }
}
let Nn = class {
  constructor(t, n) {
    Pe(this, "node");
    Pe(this, "scope");
    this.node = t, this.scope = n;
  }
}, fn = class {
  constructor(t, n) {
    Pe(this, "path");
    Pe(this, "receiver");
    this.path = t, this.receiver = n;
  }
}, Qu = class {
  constructor(t) {
    Pe(this, "value");
    this.value = t;
  }
}, qr = class {
  constructor(t) {
    Pe(this, "parent");
    Pe(this, "values", /* @__PURE__ */ new Map());
    Pe(this, "constants", /* @__PURE__ */ new Set());
    this.parent = t;
  }
  find(t) {
    return this.values.has(t) ? this : this.parent?.find(t);
  }
};
const _o = Object.freeze({ steps: 2e4, loopIterations: 64, arrayItems: 256, callDepth: 32, astDepth: 128, astNodes: 8192 });
function ef(e, t = {}, n = {}) {
  if (typeof e != "string")
    throw new or(p("Expected source text"), 0, "");
  let o = 0, r = 0, s = 0, i = !1, a = !1;
  const c = (L, D, U = "invalid-source") => {
    throw new or(L, D?.start ?? s, e, U);
  }, l = (L, D) => c(p`Unsupported JSCAD feature “${L}”`, D, "unsupported-feature"), y = (L) => {
    s = L.start, ++o > _o.steps && c(p("JSCAD evaluation budget exceeded"), L, "resource-limit");
  };
  new TextEncoder().encode(e).length > eo.sourceBytes && c(p("Source exceeds 32 KiB"));
  let w;
  try {
    w = Pa(e, { ecmaVersion: 2022, sourceType: "module" });
  } catch (L) {
    return L instanceof RangeError && c(p("JSCAD syntax nesting limit exceeded"), void 0, "resource-limit"), c(p("Invalid JavaScript syntax"), { start: L.pos ?? 0 });
  }
  const k = [{ node: w, depth: 0 }];
  let S = 0;
  for (; k.length; ) {
    const L = k.pop();
    (++S > 8192 || L.depth > 128) && c(p("JSCAD syntax tree limit exceeded"), L.node, "resource-limit");
    for (const D of Object.values(L.node))
      for (const U of Array.isArray(D) ? D : [D])
        U && typeof U == "object" && typeof U.type == "string" && k.push({ node: U, depth: L.depth + 1 });
  }
  const b = (L) => (["__proto__", "prototype", "constructor"].includes(L) && l(L), L), B = () => /* @__PURE__ */ Object.create(null), N = (L) => typeof L == "object" && L !== null && Object.getPrototypeOf(L) === null, P = (L) => ((typeof L != "number" || !Number.isFinite(L) || Math.abs(L) > 1e9) && c(p("Expected a finite JSCAD number")), L), R = (L) => ((!Array.isArray(L) || L.length > _o.arrayItems) && c(p("Expected a bounded JSCAD array")), L), J = (L, D = 3) => {
    const U = R(L);
    return U.length !== D && c(p`Expected a JSCAD vector with ${D} components`), U.map(P);
  }, E = (L) => (L.length > _o.arrayItems && c(p("JSCAD array limit exceeded"), void 0, "resource-limit"), L), j = (L, D) => (L.length > eo.sourceBytes && c(p("JSCAD expanded source limit exceeded"), void 0, "resource-limit"), new Bi(L, D));
  function Z(L) {
    const D = [], U = (xe, z = 0) => {
      if (z > 32 && c(p("JSCAD array nesting limit exceeded"), void 0, "resource-limit"), Array.isArray(xe))
        for (const he of xe)
          U(he, z + 1);
      else xe instanceof Bi ? D.push(xe) : c(p("Expected JSCAD solid geometry"));
      D.length > 256 && c(p("JSCAD array limit exceeded"), void 0, "resource-limit");
    };
    for (const xe of L)
      U(xe);
    return D;
  }
  const ne = (L) => (L.length > eo.sourceBytes && c(p("JSCAD generated profile exceeds source budget"), void 0, "resource-limit"), new Gt([], L)), W = (L, D) => (D.length || c(p("JSCAD construction returned no solids")), D.length === 1 && L !== "hull" ? D[0] : j(`${L}(${D.map((U) => U.source).join(", ")})`)), q = new qr(), Y = B(), ie = B();
  Y.exports = ie, q.values.set("module", Y), q.values.set("exports", ie), q.values.set("require", new fn("require")), q.values.set("Math", new fn("Math")), q.values.set("undefined", void 0);
  function le(L, D) {
    b(D);
    const U = L.find(D);
    return U || c(p`Unknown JSCAD name “${D}”`), U.values.get(D);
  }
  function ce(L, D) {
    if (b(D), L instanceof fn)
      return L.path === "Math" && D === "PI" ? Math.PI : L.path === "Math" && D === "E" ? Math.E : new fn(L.path ? `${L.path}.${D}` : D);
    if (Array.isArray(L)) {
      if (D === "length")
        return L.length;
      if (["push", "concat", "map", "slice"].includes(D))
        return new fn(`array.${D}`, L);
      if (/^\d+$/.test(D))
        return L[Number(D)];
    }
    return N(L) ? L[D] : l(`property ${D}`);
  }
  function ue(L, D) {
    const U = L.computed ? h(L.property, D) : L.property.name;
    return typeof U != "string" && typeof U != "number" && l("computed property", L), b(String(U));
  }
  function d(L, D, U, xe = !1) {
    if (L.type === "Identifier") {
      b(L.name), U.values.set(L.name, D), xe && U.constants.add(L.name);
      return;
    }
    if (L.type === "AssignmentPattern") {
      d(L.left, D === void 0 ? h(L.right, U) : D, U, xe);
      return;
    }
    if (L.type === "ObjectPattern") {
      for (const z of L.properties)
        (z.type !== "Property" || z.computed) && l("destructuring", z), d(z.value, ce(D, String(z.key.name ?? z.key.value)), U, xe);
      return;
    }
    if (L.type === "ArrayPattern") {
      const z = R(D);
      L.elements.forEach((he, ge) => {
        he && d(he, z[ge], U, xe);
      });
      return;
    }
    l(L.type, L);
  }
  function m(L, D, U) {
    if (L.type === "Identifier") {
      const xe = U.find(b(L.name));
      xe || c(p`Unknown JSCAD name “${L.name}”`, L), xe.constants.has(L.name) && l("const reassignment", L), xe.values.set(L.name, D);
      return;
    }
    if (L.type === "MemberExpression") {
      const xe = h(L.object, U), z = ue(L, U);
      if (N(xe)) {
        xe[z] = D;
        return;
      }
      if (Array.isArray(xe) && /^\d+$/.test(z) && Number(z) < 256) {
        xe[Number(z)] = D;
        return;
      }
    }
    l("assignment target", L);
  }
  function g(L, D, U) {
    if (["===", "=="].includes(L))
      return D === U;
    if (["!==", "!="].includes(L))
      return D !== U;
    const xe = P(D), z = P(U);
    switch (L) {
      case "+":
        return P(xe + z);
      case "-":
        return P(xe - z);
      case "*":
        return P(xe * z);
      case "/":
        return P(xe / z);
      case "%":
        return P(xe % z);
      case "**":
        return P(xe ** z);
      case "<":
        return xe < z;
      case "<=":
        return xe <= z;
      case ">":
        return xe > z;
      case ">=":
        return xe >= z;
    }
    return l(L);
  }
  function h(L, D) {
    switch (y(L), L.type) {
      case "Literal":
        return L.value === null || ["boolean", "string", "number"].includes(typeof L.value) ? (typeof L.value == "number" && P(L.value), typeof L.value == "string" && L.value.length > 1024 && l("long string", L), L.value) : l("literal", L);
      case "Identifier":
        return le(D, L.name);
      case "ArrayExpression": {
        const U = [];
        for (const xe of L.elements)
          xe || l("array holes", L), xe.type === "SpreadElement" ? U.push(...R(h(xe.argument, D))) : U.push(h(xe, D)), E(U);
        return U;
      }
      case "ObjectExpression": {
        const U = B();
        for (const xe of L.properties) {
          if (xe.type === "SpreadElement") {
            const z = h(xe.argument, D);
            if (!N(z))
              return l("object spread requires a record", xe);
            for (const [he, ge] of Object.entries(z))
              U[b(he)] = ge;
            continue;
          }
          (xe.type !== "Property" || xe.kind !== "init" || xe.method || xe.computed) && l("object property", xe), U[b(String(xe.key.name ?? xe.key.value))] = h(xe.value, D);
        }
        return U;
      }
      case "MemberExpression":
        return ce(h(L.object, D), ue(L, D));
      case "ArrowFunctionExpression":
      case "FunctionExpression":
        return (L.async || L.generator) && l("async/generator", L), new Nn(L, D);
      case "CallExpression": {
        const U = h(L.callee, D), xe = [];
        for (const z of L.arguments)
          z.type === "SpreadElement" ? xe.push(...R(h(z.argument, D))) : xe.push(h(z, D)), E(xe);
        return s = L.start, O(U, xe);
      }
      case "BinaryExpression":
        return g(L.operator, h(L.left, D), h(L.right, D));
      case "LogicalExpression": {
        const U = h(L.left, D);
        return L.operator === "&&" ? U && h(L.right, D) : L.operator === "||" ? U || h(L.right, D) : U ?? h(L.right, D);
      }
      case "ConditionalExpression":
        return h(h(L.test, D) ? L.consequent : L.alternate, D);
      case "UnaryExpression": {
        const U = h(L.argument, D);
        return L.operator === "!" ? !U : L.operator === "-" ? P(-P(U)) : L.operator === "+" ? P(U) : l(L.operator, L);
      }
      case "AssignmentExpression": {
        const U = L.operator === "=" ? h(L.right, D) : g(L.operator.slice(0, -1), h(L.left, D), h(L.right, D));
        return m(L.left, U, D), U;
      }
      case "UpdateExpression": {
        const U = P(h(L.argument, D)), xe = U + (L.operator === "++" ? 1 : -1);
        return m(L.argument, xe, D), L.prefix ? xe : U;
      }
      default:
        return l(L.type, L);
    }
  }
  function $(L, D) {
    for (const U of L)
      U.type === "FunctionDeclaration" && ((U.async || U.generator) && l("async/generator", U), D.values.set(b(U.id.name), new Nn(U, D)));
    for (const U of L) {
      const xe = T(U, D);
      if (xe)
        return xe;
    }
  }
  function T(L, D) {
    switch (y(L), L.type) {
      case "VariableDeclaration":
        for (const U of L.declarations)
          d(U.id, U.init ? h(U.init, D) : void 0, D, L.kind === "const");
        return;
      case "FunctionDeclaration":
        return;
      case "ExpressionStatement":
        h(L.expression, D);
        return;
      case "ReturnStatement":
        return new Qu(L.argument ? h(L.argument, D) : void 0);
      case "BlockStatement":
        return $(L.body, new qr(D));
      case "EmptyStatement":
        return;
      case "IfStatement":
        return h(L.test, D) ? T(L.consequent, D) : L.alternate ? T(L.alternate, D) : void 0;
      case "ForStatement": {
        const U = new qr(D);
        L.init && (L.init.type === "VariableDeclaration" ? T(L.init, U) : h(L.init, U));
        let xe = 0;
        for (; !L.test || h(L.test, U); ) {
          ++xe > 64 && c(p("JSCAD loop limit exceeded"), L, "resource-limit");
          const z = T(L.body, U);
          if (z)
            return z;
          L.update && h(L.update, U);
        }
        return;
      }
      case "ImportDeclaration":
        if (L.source.value !== "@jscad/modeling")
          return l(`import ${L.source.value}`, L);
        for (const U of L.specifiers)
          d(U.local, U.type === "ImportSpecifier" ? ce(new fn(""), U.imported.name) : new fn(""), D);
        return;
      case "ExportNamedDeclaration":
        if (L.source)
          return l("re-export", L);
        if (L.declaration) {
          T(L.declaration, D);
          const U = Y.exports;
          if (!N(U))
            return l("module exports", L);
          if (L.declaration.type === "VariableDeclaration")
            for (const xe of L.declaration.declarations) {
              if (xe.id.type !== "Identifier")
                return l("export destructuring", xe);
              U[xe.id.name] = le(D, xe.id.name);
            }
          else
            U[L.declaration.id.name] = le(D, L.declaration.id.name);
        } else
          for (const U of L.specifiers) {
            if (!N(Y.exports))
              return l("module exports", L);
            Y.exports[U.exported.name] = le(D, U.local.name);
          }
        return;
      case "ExportDefaultDeclaration": {
        if (!N(Y.exports))
          return l("module exports", L);
        Y.exports.main = L.declaration.type === "FunctionDeclaration" ? new Nn(L.declaration, D) : h(L.declaration, D);
        return;
      }
      default:
        return l(L.type, L);
    }
  }
  function O(L, D) {
    ++r > 32 && c(p("JSCAD call depth exceeded"), void 0, "resource-limit");
    try {
      if (L instanceof Nn) {
        const z = new qr(L.scope);
        return L.node.id && z.values.set(L.node.id.name, L), L.node.params.forEach((he, ge) => d(he, D[ge], z)), L.node.body.type === "BlockStatement" ? $(L.node.body.body, z)?.value : h(L.node.body, z);
      }
      if (!(L instanceof fn))
        return l("call target");
      let U = L.path;
      if (U === "require")
        return D.length !== 1 || D[0] !== "@jscad/modeling" ? l("require outside @jscad/modeling") : new fn("");
      if (/^transforms\.(mirror|scale)[XYZ]$/.test(U)) {
        const z = "XYZ".indexOf(U.at(-1));
        if (U.startsWith("transforms.mirror")) {
          const he = B();
          he.normal = [0, 0, 0].map((ge, me) => me === z ? 1 : 0), D = [he, ...D], U = "transforms.mirror";
        } else {
          const he = P(D[0]);
          if (he <= 0)
            return l("axis scale requires a positive factor");
          D = [[1, 1, 1].map((ge, me) => me === z ? he : 1), ...D.slice(1)], U = "transforms.scale";
        }
      }
      if (U.startsWith("transforms.")) {
        const z = [], he = (ge, me = 0) => {
          me > 32 && c(p("JSCAD array nesting limit exceeded"), void 0, "resource-limit"), Array.isArray(ge) ? ge.forEach((we) => he(we, me + 1)) : (z.push(ge), E(z));
        };
        D.slice(1).forEach((ge) => he(ge)), D = [D[0], ...z];
      }
      if (U.startsWith("Math.")) {
        const he = { sin: Math.sin, cos: Math.cos, tan: Math.tan, asin: Math.asin, acos: Math.acos, atan: Math.atan, atan2: Math.atan2, sqrt: Math.sqrt, abs: Math.abs, floor: Math.floor, ceil: Math.ceil, round: Math.round, min: Math.min, max: Math.max, pow: Math.pow, hypot: Math.hypot }[U.slice(5)];
        return he ? P(he(...D.map(P))) : l(U);
      }
      if (U === "utils.degToRad")
        return P(D[0]) * Math.PI / 180;
      if (U === "utils.radToDeg")
        return P(D[0]) * 180 / Math.PI;
      if (L.receiver) {
        const z = L.receiver;
        switch (U) {
          case "array.push":
            return E([...z, ...D]), z.push(...D), z.length;
          case "array.concat":
            return E(z.concat(...D.map((he) => Array.isArray(he) ? he : [he])));
          case "array.slice":
            return z.slice(D[0] === void 0 ? 0 : P(D[0]), D[1] === void 0 ? void 0 : P(D[1]));
          case "array.map":
            return E(z.map((he, ge) => O(D[0], [he, ge, z])));
        }
        return l(U);
      }
      if (U.startsWith("maths.vec2.")) {
        const z = U.slice(11);
        if (z === "create")
          return [0, 0];
        const he = R(D[0]);
        if (he.length !== 2)
          return l(U);
        let ge;
        if (z === "fromAngleRadians") {
          const me = P(D[1]);
          ge = [Math.cos(me), Math.sin(me)];
        } else if (z === "normal") {
          const me = J(D[1], 2);
          ge = [-me[1], me[0]];
        } else if (z === "scale") {
          const me = J(D[1], 2), we = P(D[2]);
          ge = me.map((Ce) => Ce * we);
        } else
          return l(U);
        return he[0] = P(ge[0]), he[1] = P(ge[1]), he;
      }
      if (["primitives.rectangle", "primitives.circle", "primitives.ellipse"].includes(U)) {
        const z = D[0] === void 0 ? B() : D[0];
        if (!N(z) || D.length > 1)
          return l(`${U} arguments`);
        const he = U === "primitives.rectangle", ge = he ? ["size", "center"] : ["radius", "center", "segments"];
        for (const ve of Object.keys(z))
          if (!ge.includes(ve))
            return l(`${U}.${ve}`);
        const me = J(z.center ?? [0, 0], 2), we = he ? J(z.size ?? [2, 2], 2) : U === "primitives.circle" ? [P(z.radius ?? 1), P(z.radius ?? 1)] : J(z.radius ?? [1, 1], 2);
        if (we.some((ve) => ve <= 0) && c(p("Expected positive JSCAD profile dimensions")), he) {
          const [ve, Ne] = we.map((Re) => Re / 2);
          return new Gt([[-ve, -Ne], [ve, -Ne], [ve, Ne], [-ve, Ne]].map((Re) => Re.map((Ue, Ge) => P(Ue + me[Ge]))));
        }
        const Ce = P(z.segments ?? 32);
        return (!Number.isInteger(Ce) || Ce < 3 || Ce > 256) && c(p("JSCAD profile segments must be an integer from 3 to 256")), new Gt(Array.from({ length: Ce }, (ve, Ne) => {
          const Re = 2 * Math.PI * Ne / Ce;
          return [P(me[0] + we[0] * Math.cos(Re)), P(me[1] + we[1] * Math.sin(Re))];
        }));
      }
      if (U.startsWith("transforms.") && D.slice(1).some((z) => z instanceof Gt)) {
        const z = D.slice(1);
        if (!z.length || !z.every((ve) => ve instanceof Gt))
          return l(`${U} mixed profiles/solids`);
        if (U === "transforms.transform") {
          const ve = R(D[0]).map(P);
          if (ve.length !== 16 || [ve[2], ve[6], ve[14]].some((Re) => Re !== 0) || ve[3] !== 0 || ve[7] !== 0 || ve[11] !== 0 || ve[15] !== 1)
            return l("profile affine matrix");
          const Ne = z.map((Re) => ne(`affine2d(${[ve[0], ve[4], ve[12], ve[1], ve[5], ve[13]].join(",")}, ${Re.source})`));
          return Ne.length === 1 ? Ne[0] : Ne;
        }
        if (U === "transforms.mirror") {
          const ve = D[0];
          if (!N(ve) || Object.keys(ve).some((gt) => !["normal", "origin"].includes(gt)))
            return l(U + " options");
          const Ne = J(ve.normal ?? [0, 0, 1]), Re = J(ve.origin ?? [0, 0, 0]);
          if (Re[2] !== 0 || Ne[2] !== 0 && (Ne[0] !== 0 || Ne[1] !== 0))
            return l("profile mirror outside XY plane");
          if (Ne[2] !== 0)
            return D.length === 2 ? D[1] : D.slice(1);
          const [Ue, Ge] = Ne, _e = Ue * Ue + Ge * Ge;
          _e || c(p("Transform axis must be nonzero"));
          const qe = [1 - 2 * Ue * Ue / _e, -2 * Ue * Ge / _e, 0, -2 * Ue * Ge / _e, 1 - 2 * Ge * Ge / _e, 0];
          qe[2] = Re[0] - qe[0] * Re[0] - qe[1] * Re[1], qe[5] = Re[1] - qe[3] * Re[0] - qe[4] * Re[1];
          const bt = z.map((gt) => ne(`affine2d(${qe.join(",")}, ${gt.source})`));
          return bt.length === 1 ? bt[0] : bt;
        }
        const he = U.slice(11);
        let ge = [0, 0], me = [1, 1], we = 0;
        if (he === "translate") {
          const ve = R(D[0]);
          ve.length === 3 && P(ve[2]) === 0 ? ge = J(ve.slice(0, 2), 2) : ge = J(ve, 2);
        } else if (he === "translateX" || he === "translateY")
          ge[he === "translateX" ? 0 : 1] = P(D[0]);
        else if (he === "scale") {
          const ve = R(D[0]);
          if (ve.length > 3)
            return l("scale factor vector");
          if (me = J([...ve, ...Array(3 - ve.length).fill(1)]).slice(0, 2), me.some((Ne) => Ne === 0))
            return new Gt([]);
        } else if (he === "rotateZ")
          we = P(D[0]);
        else if (he === "rotate") {
          const ve = J(D[0]);
          if (ve[0] !== 0 || ve[1] !== 0)
            return l("profile rotation outside XY plane");
          we = ve[2];
        } else
          return l(U);
        const Ce = z.map((ve) => ne(`move2d(${ge.join(", ")}, rotate2d(${we * 180 / Math.PI}, scale2d(${me.join(", ")}, ${ve.source})))`));
        return Ce.length === 1 ? Ce[0] : Ce;
      }
      if (U === "geometries.geom3.create")
        return D.length ? l("geom3.create with polygons") : j("empty()");
      if (U === "primitives.polyhedron") {
        const z = D[0];
        if (!N(z) || Object.keys(z).some((we) => !["points", "faces", "orientation"].includes(we)) || D.length !== 1)
          return l("polyhedron options");
        const he = R(z.points).map((we) => J(we)), ge = R(z.faces).map((we) => R(we).map(P)), me = z.orientation ?? "outward";
        return ["outward", "inward"].includes(me) ? j(`polyhedron([${he.map((we) => "[" + we.join(",") + "]").join(",")}],[${ge.map((we) => "[" + (me === "inward" ? [...we].reverse() : we).join(",") + "]").join(",")}])`) : l("polyhedron orientation");
      }
      if (U === "primitives.polygon") {
        const z = D[0];
        return !N(z) || Object.keys(z).some((he) => !["points", "closed"].includes(he)) || z.closed === !1 ? l("primitives.polygon options") : new Gt(R(z.points).map((he) => J(he, 2)));
      }
      if (["maths.mat4.create", "maths.mat4.fromTranslation", "maths.mat4.fromScaling"].includes(U)) {
        const z = [1, 0, 0, 0, 0, 1, 0, 0, 0, 0, 1, 0, 0, 0, 0, 1];
        if (U === "maths.mat4.create")
          return D.length ? l(U) : z;
        const he = R(D[0]), ge = J(D[1]);
        if (he.length !== 16 || D.length !== 2)
          return l(U);
        if (U === "maths.mat4.fromTranslation")
          for (let me = 0; me < 3; me++)
            z[12 + me] = ge[me];
        else
          for (let me = 0; me < 3; me++)
            z[me * 5] = ge[me];
        return z.forEach((me, we) => he[we] = me), he;
      }
      if (U === "extrusions.slice.transform") {
        const z = R(D[0]).map(P), he = D[1];
        return D.length !== 2 || !(he instanceof Vr) || z.length !== 16 || z[3] !== 0 || z[7] !== 0 || z[11] !== 0 || z[15] !== 1 ? l("slice affine matrix") : new Vr(he.points.map((ge) => [0, 1, 2].map((me) => P(z[me] * ge[0] + z[4 + me] * ge[1] + z[8 + me] * ge[2] + z[12 + me]))));
      }
      if (U === "extrusions.slice.fromPoints") {
        if (D.length !== 1)
          return l(U);
        const z = R(D[0]).map((he) => {
          const ge = R(he);
          return ge.length === 2 ? [...J(ge, 2), 0] : J(ge);
        });
        return z.length < 3 && c(p("Loft needs matching planar XY sections ordered along Z")), new Vr(z);
      }
      if (U === "extrusions.extrudeFromSlices") {
        const z = D[0];
        if (!N(z) || D.length !== 2 || Object.keys(z).some((we) => !["numberOfSlices", "callback", "capStart", "capEnd", "close", "repair"].includes(we)) || !(z.callback instanceof Nn))
          return l("extrudeFromSlices options/callback");
        if (z.capStart !== void 0 && z.capStart !== !0 || z.capEnd !== void 0 && z.capEnd !== !0 || z.close !== void 0 && z.close !== !1 || z.repair !== void 0 && typeof z.repair != "boolean")
          return l("uncapped or closed slice loft");
        const he = P(z.numberOfSlices ?? 2);
        (!Number.isInteger(he) || he < 2) && c(p("Loft needs matching planar XY sections ordered along Z")), he > 128 && c(p("Loft exceeds the section or vertex budget"), void 0, "resource-limit");
        const ge = [];
        let me = 0;
        for (let we = 0; we < he; we++) {
          const Ce = O(z.callback, [we / (he - 1), we, D[1]]);
          if (Ce === null) {
            if (we === 0 || we === he - 1)
              return l("skipped loft end cap");
            continue;
          }
          if (!(Ce instanceof Vr))
            return l("extrudeFromSlices callback must return a slice or null");
          ge.push(Ce.points), me += Ce.points.length, me > 4096 && c(p("Loft exceeds the section or vertex budget"), void 0, "resource-limit");
        }
        if (ge.length >= 2) {
          const we = ge[0], Ce = we[0];
          if (we.reduce((Ne, Re, Ue) => {
            const Ge = we[(Ue + 1) % we.length];
            return Ne + (Re[0] - Ce[0]) * (Ge[1] - Ce[1]) - (Ge[0] - Ce[0]) * (Re[1] - Ce[1]);
          }, 0) * (ge.at(-1)[0][2] - Ce[2]) < 0)
            return l("inside-out slice loft");
        }
        return j(`loft([${ge.map((we) => "[" + we.map((Ce) => "[" + Ce.join(",") + "]").join(",") + "]").join(",")}])`);
      }
      if (U === "extrusions.extrudeLinear") {
        const z = D[0], he = D[1];
        return !N(z) || !(he instanceof Gt) || Object.keys(z).some((ge) => !["height", "twistAngle", "twistSteps"].includes(ge)) || D.length !== 2 ? l("extrusions.extrudeLinear options/profile") : (P(z.twistAngle ?? 0) !== 0 && (a = !0), j(`extrudeProfile(${P(z.height ?? 1)}, ${he.source}, ${P(z.twistAngle ?? 0) * 180 / Math.PI}, ${P(z.twistSteps ?? 1)})`));
      }
      if (U === "extrusions.extrudeRotate") {
        const z = D[0], he = D[1];
        if (!N(z) || !(he instanceof Gt) || Object.keys(z).some((we) => !["angle", "startAngle", "segments", "overflow"].includes(we)) || D.length !== 2 || z.overflow !== void 0 && z.overflow !== "cap")
          return l("extrusions.extrudeRotate options/profile");
        a = !0;
        const ge = P(z.angle ?? 2 * Math.PI), me = P(z.startAngle ?? 0);
        return ge <= 0 || ge > 2 * Math.PI || me < 0 || me + ge > 2 * Math.PI + 1e-10 ? l("extrudeRotate angle interval") : j(`rotate([0,0,${me * 180 / Math.PI}], revolve(${he.source}, ${ge * 180 / Math.PI}, ${P(z.segments ?? 12)}))`);
      }
      if (U === "geometries.geom2.create")
        return D.length ? l("geom2.create with sides") : ne("union2d()");
      if (["hulls.hull", "hulls.hullChain", "booleans.union", "booleans.subtract", "booleans.intersect"].includes(U)) {
        const z = [], he = (ge) => {
          Array.isArray(ge) ? ge.forEach(he) : z.push(ge);
        };
        if (D.forEach(he), z.some((ge) => ge instanceof Gt)) {
          if (!z.every((we) => we instanceof Gt))
            return l("mixed 2D profiles and 3D solids");
          const ge = z, me = U === "hulls.hull" ? "hull2d" : U === "booleans.subtract" ? "subtract2d" : U === "booleans.intersect" ? "intersect2d" : "union2d";
          return U === "hulls.hullChain" ? ge.length < 2 ? l("hullChain needs two profiles") : ne(`union2d(${ge.slice(1).map((we, Ce) => `hull2d(${ge[Ce].source},${we.source})`).join(",")})`) : ne(`${me}(${ge.map((we) => we.source).join(",")})`);
        }
        if (U === "hulls.hullChain") {
          const ge = Z(D);
          return ge.length < 2 ? l("hullChain needs two solids") : W("union", ge.slice(1).map((me, we) => W("hull", [ge[we], me])));
        }
      }
      if (U === "hulls.hull")
        return W("hull", Z(D));
      const xe = { "booleans.union": "union", "booleans.subtract": "subtract", "booleans.intersect": "intersect" };
      if (xe[U])
        return W(xe[U], Z(D));
      if (U === "colors.colorize") {
        i = !0;
        const z = J(D[0], Array.isArray(D[0]) ? D[0].length : 3);
        if (z.length < 3 || z.length > 4 || z.some((me) => me < 0 || me > 1) || z.length === 4 && z[3] !== 1)
          return l("colorize alpha/color");
        const he = "#" + z.slice(0, 3).map((me) => Math.round(me * 255).toString(16).padStart(2, "0")).join(""), ge = Z(D.slice(1)).map((me) => j(me.source, he));
        return ge.length === 1 ? ge[0] : ge;
      }
      if (U === "primitives.torus") {
        const z = D[0] === void 0 ? B() : D[0];
        if (!N(z) || D.length > 1 || Object.keys(z).some((me) => !["innerRadius", "outerRadius", "innerSegments", "outerSegments", "innerRotation", "outerRotation", "startAngle"].includes(me)))
          return l("torus options");
        const he = P(z.outerRotation ?? 2 * Math.PI), ge = P(z.startAngle ?? 0);
        return he <= 0 || he > 2 * Math.PI || ge < 0 || ge >= 2 * Math.PI ? l("torus angle interval") : j(`torus(${P(z.outerRadius ?? 4)},${P(z.innerRadius ?? 1)},${P(z.innerSegments ?? 32)},${P(z.outerSegments ?? 32)},${P(z.innerRotation ?? 0) * 180 / Math.PI},${he * 180 / Math.PI},${ge * 180 / Math.PI})`);
      }
      if (U === "primitives.ellipsoid" || U === "primitives.roundedCylinder") {
        const z = D[0] === void 0 ? B() : D[0], he = U === "primitives.ellipsoid";
        if (!N(z) || D.length > 1 || Object.keys(z).some((me) => !(he ? ["radius", "center", "segments"] : ["radius", "height", "roundRadius", "center", "segments"]).includes(me)))
          return l(U + " options");
        let ge = he ? `ellipsoid(${J(z.radius ?? [1, 1, 1]).join(",")},${P(z.segments ?? 32)})` : `roundedCylinder(${P(z.radius ?? 1)},${P(z.height ?? 2)},${P(z.roundRadius ?? 0.2)},${P(z.segments ?? 32)})`;
        return !he && z.roundRadius === 0 && (ge = `cylinder(${P(z.radius ?? 1)},${P(z.height ?? 2)},32)`), z.center !== void 0 && (ge = `move([${J(z.center).join(",")}],${ge})`), j(ge);
      }
      if (U.startsWith("primitives.")) {
        const z = D[0] === void 0 ? B() : D[0];
        if (!N(z) || D.length > 1)
          return l(`${U} arguments`);
        const he = U.slice(11), ge = he === "cuboid" ? ["size", "center"] : he === "cube" ? ["size", "center"] : he === "cylinder" ? ["radius", "height", "segments", "center"] : he === "sphere" ? ["radius", "segments", "center"] : he === "cylinderElliptic" ? ["startRadius", "endRadius", "height", "segments", "center", "startAngle", "endAngle"] : [];
        if (!ge.length)
          return l(U);
        for (const Ce of Object.keys(z))
          if (!ge.includes(Ce))
            return l(`${U}.${Ce}`);
        const me = P(z.segments ?? 32);
        let we;
        if (he === "cube") {
          const Ce = P(z.size ?? 2);
          we = `box(${Ce}, ${Ce}, ${Ce})`;
        } else if (he === "cuboid")
          we = `box(${J(z.size ?? [2, 2, 2]).join(", ")})`;
        else if (he === "cylinderElliptic") {
          const Ce = J(z.startRadius ?? [1, 1], 2), ve = J(z.endRadius ?? [1, 1], 2), Ne = z.startAngle !== void 0 || z.endAngle !== void 0;
          if ([Ce, ve].some((Re) => Re.some((Ue) => Ue === 0) && Re.some((Ue) => Ue > 0)))
            return l("cylinderElliptic line end");
          if (Ne || Ce[0] !== Ce[1] || ve[0] !== ve[1]) {
            if (!Number.isInteger(me))
              return l("fractional elliptic tessellation");
            const Re = P(z.startAngle ?? 0), Ue = P(z.endAngle ?? 2 * Math.PI);
            if (Re < 0 || Ue < 0)
              return l(p("Negative elliptical angles are not supported"));
            const Ge = 2 * Math.PI;
            let _e = Ue % Ge - Re % Ge;
            _e <= 0 && (_e += Ge);
            const qe = Math.floor(me * _e / Ge);
            if (qe < 1)
              return l(p("Elliptical sector needs at least one angular segment"));
            we = `ellipticFrustum(${Ce.join(",")},${ve.join(",")},${P(z.height ?? 2)},${me}${Ne ? `,${Re * 180 / Math.PI},${(_e === Ge ? Re : Ue) * 180 / Math.PI},${qe}` : ""})`;
          } else
            we = `frustum(${Ce[0]},${ve[0]},${P(z.height ?? 2)},${me})`;
        } else he === "cylinder" ? we = `cylinder(${P(z.radius ?? 1)}, ${P(z.height ?? 2)}, ${me})` : we = `sphere(${P(z.radius ?? 1)}, ${me})`;
        return z.center !== void 0 && (we = `move([${J(z.center).join(", ")}], ${we})`), j(we);
      }
      if (U === "transforms.transform") {
        const z = R(D[0]).map(P);
        if (z.length !== 16 || z[3] !== 0 || z[7] !== 0 || z[11] !== 0 || z[15] !== 1)
          return l("affine matrix");
        const he = [z[0], z[4], z[8], z[12], z[1], z[5], z[9], z[13], z[2], z[6], z[10], z[14]], ge = Z(D.slice(1)).map((me) => j(`affine([${he.join(",")}],${me.source})`, me.color));
        return ge.length === 1 ? ge[0] : ge;
      }
      if (U === "transforms.mirror") {
        const z = D[0];
        if (!N(z) || Object.keys(z).some((we) => !["normal", "origin"].includes(we)))
          return l(U + " options");
        const he = J(z.normal ?? [0, 0, 1]), ge = J(z.origin ?? [0, 0, 0]), me = Z(D.slice(1)).map((we) => j(`move([${ge.join(",")}],mirror([${he.join(",")}],move([${ge.map((Ce) => -Ce).join(",")}],${we.source})))`, we.color));
        return me.length === 1 ? me[0] : me;
      }
      if (U.startsWith("transforms.")) {
        const z = U.slice(11), he = z.startsWith("translate") ? "move" : z.startsWith("rotate") ? "rotate" : z === "scale" ? "scale" : void 0;
        if (!he)
          return l(U);
        let ge;
        if (z === "scale") {
          const we = R(D[0]);
          if (we.length > 3)
            return l("scale factor vector");
          ge = J([...we, ...Array(3 - we.length).fill(1)]);
        } else if (["translate", "rotate"].includes(z))
          ge = J(D[0]);
        else if (/^(translate|rotate)[XYZ]$/.test(z))
          ge = [0, 0, 0], ge["XYZ".indexOf(z.at(-1))] = P(D[0]);
        else
          return l(U);
        he === "rotate" && (ge = ge.map((we) => we * 180 / Math.PI));
        const me = Z(D.slice(1)).map((we) => j(`${he}([${ge.join(", ")}], ${we.source})`, we.color));
        return me.length === 1 ? me[0] : me;
      }
      return l(U);
    } finally {
      r--;
    }
  }
  $(w.body, q);
  const G = b(n.entryPoint ?? "main"), V = Y.exports, Q = V instanceof Nn && G === "main" ? V : N(V) ? V[G] : void 0;
  Q instanceof Nn || c(p`JSCAD file must export the function “${G}”`);
  const K = B(), ae = {}, ee = /* @__PURE__ */ new Map();
  if (N(V) && V.getParameterDefinitions) {
    const L = R(O(V.getParameterDefinitions, []));
    for (const D of L)
      (!N(D) || typeof D.name != "string") && c(p("Invalid JSCAD parameter definition")), D.type !== "group" && (b(D.name), ["number", "boolean", "string"].includes(typeof D.initial) || c(p("JSCAD parameter needs a scalar initial value")), Object.hasOwn(K, D.name) && c(p("Duplicate JSCAD parameter definition")), ee.set(D.name, D), K[D.name] = D.initial, ae[D.name] = D.initial);
  }
  for (const [L, D] of Object.entries(t)) {
    Object.hasOwn(K, L) || c(p`Unknown JSCAD parameter “${L}”`);
    let U = D;
    typeof K[L] == "number" && typeof D == "string" && /^[+-]?(?:\d+(?:\.\d*)?|\.\d+)(?:e[+-]?\d+)?$/i.test(D.trim()) && (U = Number(D)), typeof K[L] == "boolean" && typeof D == "string" && ["true", "false"].includes(D.trim()) && (U = D.trim() === "true"), typeof U != typeof K[L] && c(p`Invalid JSCAD parameter “${L}”`), typeof U == "number" && P(U), K[L] = U, ae[L] = U;
  }
  for (const [L, D] of ee) {
    const U = K[L];
    typeof U == "number" && (D.type === "int" && !Number.isInteger(U) || typeof D.min == "number" && U < D.min || typeof D.max == "number" && U > D.max) && c(p`JSCAD parameter “${L}” is outside its declared range`), Array.isArray(D.values) && !D.values.includes(U) && c(p`Invalid JSCAD parameter “${L}”`);
  }
  const H = n.arguments ? [...n.arguments] : [K];
  if (n.arguments) {
    H.length > 64 && c(p("JSCAD argument limit exceeded"));
    for (const L of H)
      typeof L == "number" ? P(L) : (typeof L != "string" && typeof L != "boolean" || typeof L == "string" && L.length > 1024) && c(p("Invalid JSCAD entry argument"));
  }
  const te = Z([O(Q, H)]);
  te.length || c(p("JSCAD construction returned no solids"));
  const ye = [p("JSCAD conversion is an evaluated snapshot; keep the original source for parametric edits.")];
  a && ye.push(p("Curved and twisted extrusion meshes use native tessellation; coarse slice counts can differ from JSCAD.")), te.length > 1 && ye.push(p("Multiple JSCAD outputs are combined into one rigid body in the code editor.")), i && ye.push(p("Only whole-output JSCAD colours are retained in conversion metadata; face colours are not converted."));
  const De = ye.map((L, D) => ({ id: D === 0 ? "jscad.parameters.snapshot" : L === p("Curved and twisted extrusion meshes use native tessellation; coarse slice counts can differ from JSCAD.") ? "jscad.extrusion.tessellation" : L === p("Multiple JSCAD outputs are combined into one rigid body in the code editor.") ? "jscad.outputs.combined" : "jscad.appearance.face-colours", message: L })), Ve = (L) => {
    const D = { version: 1, language: "brickwright-cad-script", parameters: {}, source: `// Converted JSCAD snapshot. Units: millimetres; rotations converted to degrees.
${De.map((U) => "// Import notice: " + JSON.stringify(U)).join(`
`)}
return ${L.source.replace(/,\s*(?=(?:box|cylinder|sphere|move|rotate|scale|union|subtract|intersect)\()/g, `,
  `)};
` };
    try {
      cn(D);
    } catch (U) {
      c(p`Converted JSCAD construction: ${U instanceof or ? U.detail : U instanceof Error ? U.message : String(U)}`, Q.node);
    }
    return D;
  };
  return { program: Ve(W("union", te)), outputs: te.map((L) => ({ program: Ve(L), ...L.color ? { color: L.color } : {} })), warnings: ye, notices: De, parameters: ae, evaluatedSnapshot: !0 };
}
const Ar = 60, tf = /* @__PURE__ */ new Set([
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
function nf(e) {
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
      const l = e[t];
      if (l === '"') {
        for (t++; t < e.length && e[t] !== '"'; t++)
          e[t] === "\\" && t++;
        continue;
      }
      if (l === "(" || l === "[")
        c++;
      else if (l === ")" || l === "]") {
        if (!c)
          break;
        c--;
      } else if (l === "," && !c)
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
    return tr(i, a);
  }
  const s = o();
  if (typeof s == "string")
    throw new SyntaxError("Expected a CAD Script call");
  return s;
}
const tr = (e, t) => ({ name: e, args: t, text: `${e}(${t.map((n) => typeof n == "string" ? n : n.text).join(", ")})` });
function oo(e) {
  const t = e.args.map((n) => typeof n == "string" ? n : oo(n));
  if (e.name === "union" && t.length > Ar)
    return oo(tr("union", zi(t).map((n) => n.length === 1 ? n[0] : tr("union", n))));
  if (e.name === "subtract" && t.length > Ar) {
    const [n, ...o] = t;
    return tr("subtract", [n, ...zi(o).map((r) => r.length === 1 ? r[0] : oo(tr("union", r)))]);
  }
  return tr(e.name, t);
}
const zi = (e) => Array.from({ length: Math.ceil(e.length / Ar) }, (t, n) => e.slice(n * Ar, (n + 1) * Ar));
function rf(e) {
  const t = oo(nf(e)), n = /* @__PURE__ */ new Map(), o = (l) => {
    const y = (n.get(l.text) ?? 0) + 1;
    if (n.set(l.text, y), y === 1)
      for (const w of l.args)
        typeof w != "string" && o(w);
  };
  o(t);
  const r = /* @__PURE__ */ new Map(), s = [], i = eo.statements - 1, a = (l) => {
    const y = r.get(l.text);
    if (y)
      return y;
    const w = `${l.name}(${l.args.map((S) => typeof S == "string" ? S : a(S)).join(", ")})`;
    if (l === t || n.get(l.text) < 2 || !tf.has(l.name) || w.length < 24 || s.length >= i)
      return w;
    const k = `part${r.size + 1}`;
    return r.set(l.text, k), s.push(`let ${k} = ${w};`), k;
  }, c = a(t);
  return [...s, `return ${c};`].join(`
`);
}
const ps = 24, of = 0.01, sf = 64, Rt = (e, t) => [e[0] - t[0], e[1] - t[1]], Jn = (e) => Math.hypot(e[0], e[1]), xn = (e) => {
  const t = Jn(e);
  return [e[0] / t, e[1] / t];
};
function js(e, t, n = ps, o = of, r = sf) {
  const s = Math.abs(t), i = Math.ceil(n * s / Math.PI), a = e > o && s > 1e-9 ? Math.ceil(s / (2 * Math.acos(Math.max(-1, 1 - o / e)))) : 2, c = Math.max(2, Math.min(r, Math.max(i, a)));
  return c % 2 === 1 && c < r ? c + 1 : c;
}
function lc(e, t, n, o) {
  const r = Jn(Rt(e, n)), s = Math.atan2(e[1] - n[1], e[0] - n[0]), i = js(r, o), a = Rt(t, n), c = Math.sign(o);
  return { points: Array.from({ length: i }, (l, y) => y === i - 1 ? t : [n[0] + r * Math.cos(s + o * (y + 1) / i), n[1] + r * Math.sin(s + o * (y + 1) / i)]), tangent: xn([-a[1] * c, a[0] * c]) };
}
function Os(e, t, n) {
  const o = Rt(t, e), r = Jn(o), s = xn(o);
  if (Math.abs(n) < 1e-12)
    return { points: [t], tangent: s };
  const i = Math.abs(n), a = (r * r / 4 + i * i) / (2 * i), c = [-s[1], s[0]], l = Math.sign(n), y = [(e[0] + t[0]) / 2, (e[1] + t[1]) / 2], w = [y[0] + c[0] * l * (i - a), y[1] + c[1] * l * (i - a)];
  return lc(e, t, w, -l * 4 * Math.atan(2 * i / r));
}
const af = (e, t, n) => Os(e, t, -n * Jn(Rt(t, e)) / 2);
function cf(e, t, n) {
  const o = Jn(Rt(t, e)) / 2, r = Math.abs(n);
  if (!(o < 1e-9 || r < o - 1e-9))
    return Os(e, t, Math.sign(n) * (r - Math.sqrt(Math.max(0, r * r - o * o))));
}
function lf(e, t, n) {
  const o = xn(n), r = Rt(t, e), s = [-o[1], o[0]], i = s[0] * r[0] + s[1] * r[1], a = o[0] * r[0] + o[1] * r[1];
  if (Math.abs(i) < 1e-9 * Math.max(1, Jn(r)) && a > 0)
    return { points: [t], tangent: o };
  const c = (r[0] * r[0] + r[1] * r[1]) / (2 * i), l = [e[0] + s[0] * c, e[1] + s[1] * c];
  return lc(e, t, l, 2 * Math.atan2(i, a));
}
function uf(e) {
  const n = Array.from({ length: 32 }, (r, s) => {
    let i = e;
    const a = (s + 1) / 32;
    for (; i.length > 1; )
      i = i.slice(1).map((c, l) => [i[l][0] + (c[0] - i[l][0]) * a, i[l][1] + (c[1] - i[l][1]) * a]);
    return i[0];
  });
  n[31] = e.at(-1);
  let o = e.length - 2;
  for (; o > 0 && Jn(Rt(e.at(-1), e[o])) < 1e-12; )
    o--;
  return { points: n, tangent: xn(Rt(e.at(-1), e[o])) };
}
function ff(e, t, n, o, r, s) {
  const i = r * Math.PI / 180, a = Math.cos(i), c = Math.sin(i);
  return Array.from({ length: s }, (l, y) => {
    const w = 2 * Math.PI * y / s, k = n * Math.cos(w), S = o * Math.sin(w);
    return [e + k * a - S * c, t + k * c + S * a];
  });
}
function df(e, t, n, o, r, s, i) {
  const a = r * Math.PI / 180, c = Math.cos(a), l = Math.sin(a), y = (e[0] - t[0]) / 2, w = (e[1] - t[1]) / 2, k = c * y + l * w, S = -l * y + c * w, b = Math.max(1, Math.sqrt(k * k / (n * n) + S * S / (o * o)));
  n *= b, o *= b;
  const B = Math.sqrt(Math.max(0, (n * n * o * o - n * n * S * S - o * o * k * k) / (n * n * S * S + o * o * k * k))) * (s === !i ? -1 : 1), N = B * n * S / o, P = -B * o * k / n, R = [c * N - l * P + (e[0] + t[0]) / 2, l * N + c * P + (e[1] + t[1]) / 2], J = Math.atan2((S - P) / o, (k - N) / n), E = Math.atan2((-S - P) / o, (-k - N) / n);
  let j = E - J;
  i && j > 0 && (j -= 2 * Math.PI), !i && j < 0 && (j += 2 * Math.PI);
  const Z = (ie) => [R[0] + n * Math.cos(ie) * c - o * Math.sin(ie) * l, R[1] + n * Math.cos(ie) * l + o * Math.sin(ie) * c], ne = js(Math.max(n, o), j), W = Math.sign(j), q = -n * Math.sin(E) * W, Y = o * Math.cos(E) * W;
  return { points: Array.from({ length: ne }, (ie, le) => le === ne - 1 ? t : Z(J + j * (le + 1) / ne)), tangent: xn([q * c - Y * l, q * l + Y * c]) };
}
function hf(e, t, n, o, r) {
  const s = r * Math.PI / 180, i = Math.cos(s), a = Math.sin(s), c = n / 2, l = [];
  for (const [y, w] of [[o / 2, -Math.PI / 2], [-o / 2, Math.PI / 2]])
    for (let k = 0; k <= ps; k++) {
      const S = w + Math.PI * k / ps, b = y + c * Math.cos(S), B = c * Math.sin(S);
      l.push([e + b * i - B * a, t + b * a + B * i]);
    }
  return l;
}
const mf = (e) => e.reduce((t, n, o) => {
  const r = e[(o + 1) % e.length];
  return t + n[0] * r[1] - r[0] * n[1];
}, 0) / 2;
function pf(e, t) {
  const n = Math.sign(mf(e)), o = e.length, r = e.map((s, i) => {
    const a = xn(Rt(s, e[(i + o - 1) % o])), c = xn(Rt(e[(i + 1) % o], s)), l = [-a[1] * n, a[0] * n], y = [-c[1] * n, c[0] * n], w = 1 + l[0] * y[0] + l[1] * y[1];
    return w < 1e-6 ? [NaN, NaN] : [s[0] + t * (l[0] + y[0]) / w, s[1] + t * (l[1] + y[1]) / w];
  });
  for (let s = 0; s < o; s++) {
    const i = Rt(e[(s + 1) % o], e[s]), a = Rt(r[(s + 1) % o], r[s]);
    if (!(i[0] * a[0] + i[1] * a[1] > 1e-9))
      return;
  }
  return r;
}
function gf(e, t) {
  const n = t / 2, o = [], r = [];
  for (let s = 0; s < e.length; s++) {
    const i = s ? xn(Rt(e[s], e[s - 1])) : void 0, a = s + 1 < e.length ? xn(Rt(e[s + 1], e[s])) : void 0, c = i ?? a, l = a ?? i, y = 1 + c[0] * l[0] + c[1] * l[1];
    if (y < 2 / 64)
      return;
    const w = [-(c[1] + l[1]) * n / y, (c[0] + l[0]) * n / y];
    o.push([e[s][0] + w[0], e[s][1] + w[1]]), r.unshift([e[s][0] - w[0], e[s][1] - w[1]]);
  }
  return [...o, ...r];
}
const uc = (e, t, n = 1) => [e[0] + n * t[0], e[1] + n * t[1], e[2] + n * t[2]], Ui = (e, t) => [e[1] * t[2] - e[2] * t[1], e[2] * t[0] - e[0] * t[2], e[0] * t[1] - e[1] * t[0]], yf = (e) => Math.hypot(e[0], e[1], e[2]), bf = (e) => {
  const t = yf(e);
  return t > 1e-12 ? e.map((n) => n / t) : [0, 0, 0];
}, nn = (e) => {
  const t = Math.abs(e) < 1e-12 ? 0 : Number(e.toFixed(6));
  return String(Object.is(t, -0) ? 0 : t);
};
function wf(e, t, n) {
  const o = [], r = (a, c, l) => [[e, t][a][0], [e, t][c][1], [e, t][l][2]], s = (a, c, l) => o.push({ owners: [], slot: a, patch: { kind: "segment", a: c, b: l } });
  for (const [a, c] of [[0, 0], [1, 0], [1, 1], [0, 1]])
    s("corner", r(a, c, 0), r(a, c, 1));
  for (const [a, c] of [[1, "top-perimeter"], [0, "bottom-perimeter"]])
    s(c, r(0, 0, a), r(1, 0, a)), s(c, r(1, 0, a), r(1, 1, a)), s(c, r(1, 1, a), r(0, 1, a)), s(c, r(0, 1, a), r(0, 0, a));
  const i = [["left", 0, -1], ["right", 0, 1], ["front", 1, -1], ["back", 1, 1], ["bottom", 2, -1], ["top", 2, 1]].map(([a, c, l]) => {
    const y = [0, 0, 0];
    return y[c] = l, { owners: [], slot: `side:${a}`, patch: { kind: "plane", origin: [...l > 0 ? t : e], normal: y } };
  });
  return { origin: n, labels: [...o, ...i] };
}
function xf({ diameter: e, counterbore: t, countersink: n, tip: o }, r, s, i) {
  const a = (l, y, w) => `move([0, 0, ${nn((y + w) / 2)}], cylinder(${nn(l)}, ${nn(y - w)}))`, c = [a(e / 2, s, -r - i)];
  if (t && c.push(a(t.diameter / 2, s, -t.depth)), n) {
    const { diameter: y, slope: w } = n, k = (y - e) / 2 / w + 0.01;
    c.push(`move([0, 0, ${nn(0.01 - k / 2)}], frustum(${nn(e / 2)}, ${nn(y / 2 + 0.01 * w)}, ${nn(k)}))`);
  }
  return o !== void 0 && c.push(`move([0, 0, ${nn(-r - o / 2)}], frustum(0, ${nn(e / 2)}, ${nn(o)}))`), c;
}
function Mf(e, t, n, o, r, s) {
  const i = e.diameter / 2, a = (k) => uc(n, o, k), c = (k, S) => ({ owners: t, slot: k, patch: S }), l = (k, S, b) => c(k, { kind: "circle", center: a(S), axis: o, radius: b }), y = e.countersink?.diameter ?? e.counterbore?.diameter ?? e.diameter, w = [
    // The far part of a through bore has another name in kernelCAD.
    c("wall", { kind: "cylinder", origin: n, axis: o, radius: i, from: 0, to: s ? 0.75 * r : r }),
    l("entry-rim", 0, y / 2)
  ];
  if (s ? w.push(l("exit-rim", r, i)) : e.tip !== void 0 ? w.push(c("floor", { kind: "cone", origin: n, axis: o, radius: i, from: r - 0.05, to: r + e.tip })) : w.push(c("floor", { kind: "disc", origin: a(r), normal: o, radius: i }), l("floor-rim", r, i)), e.counterbore) {
    const { diameter: k, depth: S } = e.counterbore;
    w.push(c("counterbore-wall", { kind: "cylinder", origin: n, axis: o, radius: k / 2, from: 0, to: S }), c("counterbore-floor", { kind: "disc", origin: a(S), normal: o, radius: k / 2 }));
  }
  return e.countersink && w.push(c("countersink-cone", { kind: "cone", origin: n, axis: o, radius: e.countersink.diameter / 2, from: 0, to: r })), w;
}
function $f(e, t, n, o, r, s, i, a) {
  const c = Math.max(0, ...t.flat().map((l) => Math.hypot(l[0], l[1])));
  return [{ owners: e, slot: "wall", patch: { kind: "prism", origin: n, x: o, y: r, axis: s, from: 1e-3, to: i - 1e-3, outlines: t } }, ...a ? [] : [{ owners: e, slot: "floor", patch: { kind: "disc", origin: uc(n, s, i), normal: s, radius: c } }]];
}
function kf(e) {
  const t = [0, 1, 2].find((o) => Math.abs(e[o]) > 0.999);
  if (t !== void 0)
    return t === 2 ? { u: [1, 0, 0], v: [0, 1, 0] } : t === 0 ? { u: [0, 1, 0], v: [0, 0, 1] } : { u: [1, 0, 0], v: [0, 0, 1] };
  const n = bf(Ui(Math.abs(e[2]) < 0.9 ? [0, 0, 1] : [1, 0, 0], e));
  return { u: n, v: Ui(e, n) };
}
class At {
  constructor(t, n, o = !1) {
    Pe(this, "target");
    Pe(this, "ast");
    Pe(this, "lenient");
    this.target = t, this.ast = n, this.lenient = o;
  }
}
const Ji = ["face", "edge", "vertex", "connector", "part", "solid"];
function vf(e, t) {
  return t.length ? new At(e, { op: "entityFilter", query: t.length === 1 ? t[0].ast : { op: "intersection", queries: t.map((n) => n.ast) }, kind: e }) : new At(e, { op: "everything", kind: e });
}
function Sf(e) {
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
const Tn = /\bkcadFeature_(\d+)\b/, Po = (e) => `kcadFeature_${e}`;
function fc(e, t, n, o = /* @__PURE__ */ new Set()) {
  if (e.includes(t))
    return !0;
  for (const r of e.matchAll(/\bkcadFeature_(\d+)\b/g)) {
    const s = Number(r[1]);
    if (!o.has(s) && (o.add(s), n[s] && fc(n[s].source, t, n, o)))
      return !0;
  }
  return !1;
}
const Cn = (e, t) => Math.hypot(e[0] - t[0], e[1] - t[1]);
function dc(e, t, n, o) {
  let r = t;
  for (; r < n - 1 && e[r + 1] <= o; )
    r++;
  const s = [1], i = [], a = [];
  for (let c = 1; c <= t; c++) {
    i[c] = o - e[r + 1 - c], a[c] = e[r + c] - o;
    let l = 0;
    for (let y = 0; y < c; y++) {
      const w = a[y + 1] + i[c - y], k = w ? s[y] / w : 0;
      s[y] = l + a[y + 1] * k, l = i[c - y] * k;
    }
    s[c] = l;
  }
  return { first: r - t, values: s };
}
function Af(e, t) {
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
function Ro(e, t, n, o, r) {
  const s = e.length + (r ? 2 : 0), i = (y) => {
    const { first: w, values: k } = dc(n, o, s, y), S = Array(s).fill(0);
    return k.forEach((b, B) => {
      S[w + B] = b;
    }), S;
  }, a = t.map(i), c = e.map((y) => [...y]);
  if (r) {
    const y = (S, b) => {
      const B = Array(s).fill(0);
      return B[S] = -1, B[b] = 1, B;
    }, w = n[o + 1] / o, k = (1 - n[n.length - o - 2]) / o;
    a.splice(1, 0, y(0, 1)), c.splice(1, 0, r[0].map((S) => S * w)), a.splice(a.length - 1, 0, y(s - 2, s - 1)), c.splice(c.length - 1, 0, r[1].map((S) => S * k));
  }
  const l = Af(a, c);
  return l && { degree: o, knots: n, points: l };
}
function Ef(e, t, n) {
  const o = e.length, r = e.slice(1).map((l, y) => Cn(l, e[y])), s = r.reduce((l, y) => l + y, 0);
  if (o < 2 || r.some((l) => !(l > 1e-9)))
    return;
  const i = [0];
  for (const l of r)
    i.push(i[i.length - 1] + l / s);
  i[o - 1] = 1;
  const a = (l, y) => [...Array(l + 1).fill(0), ...y, ...Array(l + 1).fill(1)];
  if (t || n) {
    const l = Math.min(3, Math.max(1, o - 1)), y = (b, B, N) => {
      const P = b ?? [N[0] - B[0], N[1] - B[1]], R = Math.hypot(P[0], P[1]);
      return R > 1e-12 ? P.map((J) => J / R * Cn(B, N)) : void 0;
    }, w = y(t, e[0], e[1]), k = y(n, e[o - 2], e[o - 1]);
    if (!w || !k)
      return;
    const S = Array.from({ length: o - l + 1 }, (b, B) => i.slice(B, B + l).reduce((N, P) => N + P, 0) / l);
    return Ro(e, i, a(l, S), l, [w, k]);
  }
  if (o === 2)
    return { degree: 1, knots: [0, 0, 1, 1], points: e };
  if (o === 3) {
    const l = i[1], y = (S) => {
      const b = [0, 1].map((N) => e[0][N] * (2 * S - l - 1) / l + e[1][N] * (2 * S - 1) / (l * (l - 1)) + e[2][N] * (2 * S - l) / (1 - l)), B = Math.hypot(b[0], b[1]);
      return B > 1e-12 ? b.map((N) => N / B * s) : void 0;
    }, w = y(0), k = y(1);
    return w && k && Ro(e, i, a(3, [l]), 3, [w, k]);
  }
  const c = Array.from({ length: o - 4 }, (l, y) => {
    const w = (o - 1) * (y + 1) / (o - 3), k = Math.floor(w);
    return i[k] + (w - k) * ((i[k + 1] ?? 1) - i[k]);
  });
  return Ro(e, i, a(3, c), 3);
}
function Cf(e, t = 3, n, o) {
  const r = e.length;
  if (!Number.isInteger(t) || t < 1 || t > 25 || r < t + 1 || n && (n.length !== r || n.some((i) => !(i > 0))))
    return;
  const s = o ?? [...Array(t + 1).fill(0), ...Array.from({ length: r - t - 1 }, (i, a) => (a + 1) / (r - t)), ...Array(t + 1).fill(1)];
  if (!(s.length !== r + t + 1 || s.some((i, a) => !Number.isFinite(i) || a > 0 && i < s[a - 1]) || !(s[r] > s[t])))
    return { degree: t, knots: s, points: e, ...n ? { weights: n } : {} };
}
const If = (e, t, n, o) => ({ degree: 3, knots: [0, 0, 0, 0, 1, 1, 1, 1], points: [e, t, n, o] });
function Kr({ degree: e, knots: t, points: n, weights: o }, r) {
  const { first: s, values: i } = dc(t, e, n.length, r), a = n[0].map(() => 0);
  let c = 0;
  return i.forEach((l, y) => {
    const w = l * (o?.[s + y] ?? 1);
    c += w, n[s + y].forEach((k, S) => {
      a[S] += w * k;
    });
  }), a.map((l) => l / c);
}
function jf(e, t = 64) {
  const { degree: n, knots: o, points: r } = e, s = o[n], i = o[r.length], a = Kr(e, i), c = Kr(e, s), l = r.reduce((B, N) => Math.max(B, Math.abs((N[0] - c[0]) * (a[1] - c[1]) - (N[1] - c[1]) * (a[0] - c[0])) / (Cn(c, a) || 1)), 0), y = r.reduce((B, N) => Math.max(B, Cn(N, c)), 0);
  if (n === 1 && r.length === 2 || Cn(c, a) > 1e-9 * y && l < 1e-9 * y)
    return [a];
  const w = [...new Set(o.slice(n, r.length + 1))], k = Math.max(3, Math.ceil(t / (w.length - 1))), S = [];
  for (let B = 1; B < w.length; B++)
    for (let N = 1; N <= k; N++)
      S.push(N === k ? Kr(e, w[B]) : Kr(e, w[B - 1] + (w[B] - w[B - 1]) * N / k));
  const b = [c, ...S];
  return S.map((B, N) => {
    if (N === S.length - 1)
      return B;
    const P = b[N], R = S[N + 1], J = Cn(P, B), E = Cn(B, R), j = Cn(P, R);
    if (!(J > 0 && E > 0 && j > 0))
      return B;
    const Z = -(R[1] - P[1]) / j, ne = (R[0] - P[0]) / j, W = (B[0] - P[0]) * Z + (B[1] - P[1]) * ne, q = W * (J * J - J * E + E * E) / (6 * J * E);
    return [B[0] + q * Z, B[1] + q * ne];
  });
}
const Er = 1e-7, Vi = 0.1, St = (e, t) => [e[0] - t[0], e[1] - t[1], e[2] - t[2]], Pt = (e, t) => [e[0] + t[0], e[1] + t[1], e[2] + t[2]], Ct = (e, t) => [e[0] * t, e[1] * t, e[2] * t], $t = (e, t) => e[0] * t[0] + e[1] * t[1] + e[2] * t[2], hc = (e, t) => [e[1] * t[2] - e[2] * t[1], e[2] * t[0] - e[0] * t[2], e[0] * t[1] - e[1] * t[0]], fo = (e) => Math.sqrt($t(e, e)), Ht = (e, t) => fo(St(e, t)), Ds = (e) => Ct(e, 1 / fo(e));
function Of(e, t, n, o) {
  const r = St(e, t), s = Math.cos(o), i = Math.sin(o);
  return Pt(t, Pt(Pt(Ct(r, s), Ct(hc(n, r), i)), Ct(n, $t(n, r) * (1 - s))));
}
function ho(e) {
  let t = 0, n = [0, 0, 0], o = [0, 0, 0];
  for (let r = 0; r < e.length; r++) {
    const s = e[r], i = e[(r + 1) % e.length], a = Ht(s, i);
    t += a, n = Pt(n, Ct(Pt(s, i), a / 2)), o = Pt(o, [(s[1] - i[1]) * (s[2] + i[2]), (s[2] - i[2]) * (s[0] + i[0]), (s[0] - i[0]) * (s[1] + i[1])]);
  }
  return { pos: Ct(n, 1 / t), axis: Ds(o) };
}
function qi(e, t, n) {
  let o = Pt(e, St(n.pos, t.pos)), r = t.axis, s = n.axis;
  const i = Math.acos(Math.max(-1, Math.min(1, $t(r, s))));
  if (i <= 1e-4 || i >= Math.PI - 1e-4)
    return o;
  const a = St(n.pos, t.pos);
  $t(a, r) < -1e-7 && (r = Ct(r, -1)), $t(a, s) < 1e-7 && (s = Ct(s, -1));
  const c = hc(r, s), l = Pt(Ct(s, $t(a, r)), Ct(r, -$t(a, s))), y = $t(l, r), w = $t(l, s), k = y * w > 0 && Math.abs(y) > 1e-4 && Math.abs(w) > 1e-4 ? -1 : 1, S = Math.acos(Math.max(-1, Math.min(1, $t(r, s) / (fo(r) * fo(s)))));
  return o = Of(o, n.pos, Ds(c), S * k), o;
}
function Df(e, t, n, o) {
  const r = St(t, e), s = St(o, n), i = St(e, n), a = $t(r, r), c = $t(r, s), l = $t(s, s), y = $t(r, i), w = $t(s, i), k = a * l - c * c;
  if (!(k <= 1e-24 * a * l))
    return { s: (c * w - l * y) / k, t: (a * w - c * y) / k };
}
function Ki(e, t, n) {
  const o = St(n, t);
  return $t(St(e, t), o) / $t(o, o);
}
function Nf(e, t, n) {
  const o = [1 / 0, 1 / 0, 1 / 0], r = [-1 / 0, -1 / 0, -1 / 0];
  for (const { p: w } of e)
    for (let k = 0; k < 3; k++)
      o[k] = Math.min(o[k], w[k]), r[k] = Math.max(r[k], w[k]);
  const s = Math.hypot(r[0] - o[0], r[1] - o[1], r[2] - o[2]), i = Pt(t, Ct(Ds(St(n, t)), s)), a = [], c = (w) => w > 0 && w < 1;
  for (const w of e)
    for (const k of [t, i])
      a.push({ vertex: w, p: w.p, d: Ht(k, w.p) });
  for (let w = 0; w < e.length; w++) {
    const k = e[w].p, S = e[(w + 1) % e.length].p;
    for (const b of [t, i]) {
      const B = Ki(b, k, S);
      if (c(B)) {
        const N = Pt(k, Ct(St(S, k), B));
        a.push({ edge: w, t: B, p: N, d: Ht(b, N) });
      }
    }
  }
  for (const w of e) {
    const k = Ki(w.p, t, i);
    c(k) && a.push({ vertex: w, p: w.p, d: Ht(w.p, Pt(t, Ct(St(i, t), k))) });
  }
  for (let w = 0; w < e.length; w++) {
    const k = e[w].p, S = e[(w + 1) % e.length].p, b = Df(t, i, k, S);
    if (!b || !c(b.s) || !c(b.t))
      continue;
    const B = Pt(k, Ct(St(S, k), b.t));
    a.push({ edge: w, t: b.t, p: B, d: Ht(B, Pt(t, Ct(St(i, t), b.s))) });
  }
  if (!a.length)
    return;
  const l = Math.min(...a.map((w) => w.d));
  let y;
  for (const w of a)
    w.d <= l + Er && (!y || Ht(n, w.p) < Ht(n, y.p)) && (y = w);
  return y;
}
function Yi(e, t, n, o, r) {
  const s = Nf(e, t, n);
  if (!s)
    return;
  if (s.vertex)
    return s.vertex;
  const i = s.edge, a = e[i], c = e[(i + 1) % e.length], l = s.t;
  let y;
  if (l < Vi ? y = a : 1 - l < Vi && (y = c), y && !o(y))
    return y;
  const w = Ht(a.p, c.p);
  if (l * w < Er || (1 - l) * w < Er)
    return y;
  const k = { id: r(), p: s.p };
  return e.splice(i + 1, 0, k), k;
}
function Wi(e, t = "authored") {
  const n = e.length;
  if (n < 2)
    return e.map((N) => [...N]);
  if (e.every((N) => N.length === e[0].length))
    return t === "closest" ? mc(e) : e.map((N) => [...N]);
  let o = 0;
  const r = () => o++, s = e.map((N) => N.map((P) => ({ id: r(), p: P }))), i = e.map(ho), a = e.reduce((N, P) => N + P.length, 0), c = /* @__PURE__ */ new Map(), l = /* @__PURE__ */ new Set();
  for (let N = n - 1; N > 0; N--) {
    const P = [...s[N]];
    if (P.length > a)
      return;
    for (const R of P) {
      const J = qi(R.p, i[N], i[N - 1]);
      if (Ht(J, i[N - 1].pos) <= Er)
        continue;
      const E = Yi(s[N - 1], i[N - 1].pos, J, (j) => l.has(j.id), r);
      if (!E)
        return;
      c.set(R.id, E.id), l.add(E.id);
    }
  }
  const y = /* @__PURE__ */ new Map();
  for (const [N, P] of c)
    y.has(P) || y.set(P, N);
  const w = /* @__PURE__ */ new Map(), k = /* @__PURE__ */ new Map();
  for (const N of s[0]) {
    const P = [N.id];
    k.set(N.id, N.id);
    let R = N.id;
    for (; P.length < n && y.has(R) && (R = y.get(R), R !== N.id); )
      P.push(R), k.set(R, N.id);
    w.set(N.id, P);
  }
  const S = s[0].length;
  for (let N = 0; N < n - 1; N++) {
    const P = [...s[N]];
    if (P.length > a || P.length > S)
      return;
    for (const R of P) {
      const J = k.get(R.id);
      if (J === void 0)
        return;
      const E = w.get(J), j = new Set(s[N + 1].map((W) => W.id));
      if (E.some((W) => j.has(W)))
        continue;
      const Z = qi(R.p, i[N], i[N + 1]);
      if (Ht(Z, i[N + 1].pos) <= Er)
        continue;
      const ne = Yi(s[N + 1], i[N + 1].pos, Z, (W) => k.has(W.id), r);
      if (!ne)
        return;
      E.push(ne.id), k.set(ne.id, J);
    }
  }
  const b = s[0], B = [b.map((N) => N.p)];
  for (let N = 1; N < n; N++) {
    const P = s[N];
    if (P.length !== b.length)
      return;
    const R = w.get(b[0].id)?.[N], J = w.get(b[1].id)?.[N], E = P.findIndex((W) => W.id === R), j = P.findIndex((W) => W.id === J);
    if (E < 0 || j < 0)
      return;
    const Z = P.length, ne = (E + 1) % Z === j ? 1 : (j + 1) % Z === E ? -1 : 0;
    if (!ne)
      return;
    B.push(Array.from({ length: Z }, (W, q) => P[((E + ne * q) % Z + Z) % Z].p));
  }
  return B;
}
function mc(e) {
  const t = ho(e[0]), n = [[...e[0]]];
  let o = t.pos;
  for (let r = 1; r < e.length; r++) {
    const s = e[r], i = s.length, a = n[r - 1];
    let c = ho(s).pos;
    const l = St(c, o);
    c = St(c, Ct(t.axis, $t(l, t.axis)));
    const y = St(o, c);
    let w = 1 / 0, k = 0, S = !0;
    const b = (B) => {
      let N = 0;
      for (let P = 0; P < i; P++)
        N += Ht(a[P], Pt(s[B(P)], y));
      return N;
    };
    for (let B = 0; B < i; B++) {
      const N = b((R) => (B + R) % i);
      N < w && (w = N, k = B, S = !0);
      const P = b((R) => ((B - R) % i + i) % i);
      P < w && (w = P, k = B, S = !1);
    }
    n.push(Array.from({ length: i }, (B, N) => s[S ? (k + N) % i : ((k - N) % i + i) % i])), o = c;
  }
  return n;
}
const Gi = (e) => ho(e).pos, Ns = [1, 0, 0, 0, 1, 0, 0, 0, 1], pc = () => ({ R: Ns, t: [0, 0, 0] }), vr = (e) => ({ R: Ns, t: [e[0], e[1], e[2]] }), On = (e) => {
  const t = Math.hypot(e[0], e[1], e[2]);
  return t > 1e-12 ? [e[0] / t, e[1] / t, e[2] / t] : [0, 0, 1];
}, Tf = (e, t) => [
  e[0] * t[0] + e[1] * t[3] + e[2] * t[6],
  e[0] * t[1] + e[1] * t[4] + e[2] * t[7],
  e[0] * t[2] + e[1] * t[5] + e[2] * t[8],
  e[3] * t[0] + e[4] * t[3] + e[5] * t[6],
  e[3] * t[1] + e[4] * t[4] + e[5] * t[7],
  e[3] * t[2] + e[4] * t[5] + e[5] * t[8],
  e[6] * t[0] + e[7] * t[3] + e[8] * t[6],
  e[6] * t[1] + e[7] * t[4] + e[8] * t[7],
  e[6] * t[2] + e[7] * t[5] + e[8] * t[8]
], Ts = (e, t) => [
  e[0] * t[0] + e[1] * t[1] + e[2] * t[2],
  e[3] * t[0] + e[4] * t[1] + e[5] * t[2],
  e[6] * t[0] + e[7] * t[1] + e[8] * t[2]
], rr = (e, t) => {
  const n = Ts(e.R, t.t);
  return { R: Tf(e.R, t.R), t: [e.t[0] + n[0], e.t[1] + n[1], e.t[2] + n[2]] };
}, Yr = (e, t) => {
  const n = Ts(e.R, t);
  return [e.t[0] + n[0], e.t[1] + n[1], e.t[2] + n[2]];
}, Lo = (e, t) => On(Ts(e.R, t));
function so(e, t) {
  if (Math.abs(t) < 1e-12)
    return pc();
  const [n, o, r] = On(e), s = t * Math.PI / 180, i = Math.cos(s), a = Math.sin(s), c = 1 - i;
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
function Xi(e, t, n) {
  return rr(rr(so([1, 0, 0], e), so([0, 1, 0], t)), so([0, 0, 1], n));
}
function _f(e) {
  let t = 0;
  for (let y = 0; y < 9; y++)
    t = Math.max(t, Math.abs(e[y] - Ns[y]));
  if (t < 1e-11)
    return;
  const n = Math.max(-1, Math.min(1, (e[0] + e[4] + e[8] - 1) / 2)), o = Math.acos(n), r = o * 180 / Math.PI, s = Math.sin(o);
  if (Math.abs(s) > 1e-8)
    return { axis: On([(e[7] - e[5]) / (2 * s), (e[2] - e[6]) / (2 * s), (e[3] - e[1]) / (2 * s)]), deg: r };
  const i = Math.max(0, (e[0] + 1) / 2), a = Math.max(0, (e[4] + 1) / 2), c = Math.max(0, (e[8] + 1) / 2);
  if (i >= a && i >= c) {
    const y = Math.sqrt(i);
    return { axis: On([y, (e[1] + e[3]) / (4 * y), (e[2] + e[6]) / (4 * y)]), deg: 180 };
  }
  if (a >= c) {
    const y = Math.sqrt(a);
    return { axis: On([(e[1] + e[3]) / (4 * y), y, (e[5] + e[7]) / (4 * y)]), deg: 180 };
  }
  const l = Math.sqrt(c);
  return { axis: On([(e[2] + e[6]) / (4 * l), (e[5] + e[7]) / (4 * l), l]), deg: 180 };
}
function Pf(e, t, n, o) {
  const r = o ? -1 : 1;
  switch (e) {
    case "fastened":
    case "planar":
      return pc();
    case "revolute":
    case "cylindrical":
    case "pin_slot":
      return so(n, r * (typeof t == "number" ? t : 0));
    case "prismatic": {
      const s = On(n), i = r * (typeof t == "number" ? t : 0);
      return vr([s[0] * i, s[1] * i, s[2] * i]);
    }
    case "ball": {
      const s = Array.isArray(t) ? t : [0, 0, 0];
      return o ? Xi(-s[0], -s[1], -s[2]) : Xi(s[0], s[1], s[2]);
    }
  }
}
function Rf(e, t) {
  const n = t.length, o = e.map((r, s) => [...r, t[s]]);
  for (let r = 0; r < n; r++) {
    let s = r;
    for (let a = r + 1; a < n; a++)
      Math.abs(o[a][r]) > Math.abs(o[s][r]) && (s = a);
    if (Math.abs(o[s][r]) < 1e-14)
      return;
    s !== r && ([o[r], o[s]] = [o[s], o[r]]);
    const i = o[r][r];
    for (let a = r; a <= n; a++)
      o[r][a] /= i;
    for (let a = 0; a < n; a++) {
      if (a === r)
        continue;
      const c = o[a][r];
      if (!(Math.abs(c) < 1e-16))
        for (let l = r; l <= n; l++)
          o[a][l] -= c * o[r][l];
    }
  }
  return o.map((r) => r[n]);
}
function Lf(e, t, n, o) {
  const r = new Map(e.map((R) => [R.name, R])), s = /* @__PURE__ */ new Map();
  for (const R of e)
    s.set(R.name, []);
  for (const R of t)
    s.get(R.partA)?.push({ mate: R, neighbor: R.partB, partIsA: !0 }), s.get(R.partB)?.push({ mate: R, neighbor: R.partA, partIsA: !1 });
  const i = [], a = [], c = [], l = /* @__PURE__ */ new Set(), y = /* @__PURE__ */ new Set();
  for (const R of e) {
    if (l.has(R.name))
      continue;
    i.push(R), l.add(R.name);
    const J = [R.name];
    for (let E = 0; E < J.length; E++) {
      const j = J[E], Z = r.get(j);
      for (const ne of s.get(j) ?? []) {
        if (y.has(ne.mate))
          continue;
        y.add(ne.mate);
        const W = ne.partIsA ? ne.mate.connA : ne.mate.connB, q = ne.partIsA ? ne.mate.connB : ne.mate.connA, Y = r.get(ne.neighbor), ie = {
          parent: j,
          child: ne.neighbor,
          mate: ne.mate,
          partIsA: ne.partIsA,
          parentConn: Z.connectors.get(W),
          childConn: Y.connectors.get(q)
        };
        if (l.has(ne.neighbor)) {
          c.push(ie);
          continue;
        }
        l.add(ne.neighbor), a.push(ie), J.push(ne.neighbor);
      }
    }
  }
  const w = (R) => {
    const J = /* @__PURE__ */ new Map();
    for (const E of i)
      J.set(E.name, vr(E.at));
    for (const E of a) {
      const j = J.get(E.parent), Z = R.has(E.mate) ? R.get(E.mate) : E.mate.pose, ne = Pf(E.mate.kind, Z, E.parentConn.axis, !E.partIsA), W = rr(rr(rr(j, vr(E.parentConn.origin)), ne), vr([-E.childConn.origin[0], -E.childConn.origin[1], -E.childConn.origin[2]]));
      J.set(E.child, W);
    }
    return J;
  }, k = (R) => {
    const J = [];
    let E = 0, j;
    for (const Z of c) {
      const ne = Yr(R.get(Z.parent), Z.parentConn.origin), W = Yr(R.get(Z.child), Z.childConn.origin);
      let q = W[0] - ne[0], Y = W[1] - ne[1], ie = W[2] - ne[2];
      if (Z.mate.kind === "prismatic" || Z.mate.kind === "pin_slot") {
        const ce = Lo(R.get(Z.parent), Z.parentConn.axis), ue = q * ce[0] + Y * ce[1] + ie * ce[2];
        let d = 0;
        Z.mate.limitsMm && (ue < Z.mate.limitsMm[0] ? d = ue - Z.mate.limitsMm[0] : ue > Z.mate.limitsMm[1] && (d = ue - Z.mate.limitsMm[1]));
        const m = ue - d;
        q -= m * ce[0], Y -= m * ce[1], ie -= m * ce[2];
      }
      const le = Math.hypot(q, Y, ie);
      le > E && (E = le, j = Z), J.push(q, Y, ie);
    }
    return { vec: J, maxGap: E, worst: j };
  }, S = /* @__PURE__ */ new Map();
  let b = w(S);
  if (c.length) {
    let R = k(b);
    if (R.maxGap > 1e-4) {
      const J = a.filter((ne) => ne.mate.pose === void 0 && (ne.mate.kind === "revolute" || ne.mate.kind === "cylindrical" || ne.mate.kind === "pin_slot" || ne.mate.kind === "prismatic")), E = (ne, W) => ne.mate.kind === "prismatic" && ne.mate.limitsMm ? Math.max(ne.mate.limitsMm[0], Math.min(ne.mate.limitsMm[1], W)) : ne.mate.kind !== "prismatic" && ne.mate.limitsDeg ? Math.max(ne.mate.limitsDeg[0], Math.min(ne.mate.limitsDeg[1], W)) : W, j = (ne) => {
        if (!J.length)
          return;
        const W = J.length, q = J.map((ue) => E(ue, ne)), Y = (ue) => {
          const d = /* @__PURE__ */ new Map();
          for (let m = 0; m < W; m++)
            d.set(J[m].mate, ue[m]);
          return k(w(d));
        };
        let ie = Y(q), le = ie.vec.reduce((ue, d) => ue + d * d, 0), ce = 0.01;
        for (let ue = 0; ue < 80 && ie.maxGap > 1e-6; ue++) {
          const d = ie.vec.length, m = 1e-4, g = Array.from({ length: d }, () => new Array(W).fill(0));
          for (let Q = 0; Q < W; Q++) {
            const K = q.slice();
            K[Q] += m;
            const ae = Y(K).vec;
            for (let ee = 0; ee < d; ee++)
              g[ee][Q] = (ae[ee] - ie.vec[ee]) / m;
          }
          const h = Array.from({ length: W }, (Q, K) => Array.from({ length: W }, (ae, ee) => {
            let H = 0;
            for (let te = 0; te < d; te++)
              H += g[te][K] * g[te][ee];
            return K === ee ? H + ce : H;
          })), $ = Array.from({ length: W }, (Q, K) => {
            let ae = 0;
            for (let ee = 0; ee < d; ee++)
              ae -= g[ee][K] * ie.vec[ee];
            return ae;
          }), T = Rf(h, $);
          if (!T) {
            ce *= 10;
            continue;
          }
          const O = q.map((Q, K) => E(J[K], Q + Math.max(-30, Math.min(30, T[K])))), G = Y(O), V = G.vec.reduce((Q, K) => Q + K * K, 0);
          if (V < le) {
            for (let Q = 0; Q < W; Q++)
              q[Q] = O[Q];
            ie = G, le = V, ce = Math.max(1e-6, ce * 0.3);
          } else
            ce = Math.min(1e6, ce * 5);
        }
        return { vals: q, maxGap: ie.maxGap };
      };
      let Z;
      for (const ne of [0, 15, -15]) {
        const W = j(ne);
        if (W && (!Z || W.maxGap < Z.maxGap) && (Z = W), Z && Z.maxGap <= 1e-5)
          break;
      }
      Z && Z.maxGap <= 1e-3 && (J.forEach((ne, W) => S.set(ne.mate, Z.vals[W])), b = w(S), R = k(b)), R.maxGap > 1e-3 && o(R.worst.mate.name);
    }
  }
  for (const R of e) {
    if (!R.connectParent || s.get(R.name)?.length)
      continue;
    const J = r.get(R.connectParent), E = J ? b.get(J.name) : void 0;
    if (J && E) {
      const j = [R.at[0] - J.at[0], R.at[1] - J.at[1], R.at[2] - J.at[2]];
      b.set(R.name, rr(E, vr(j)));
    }
  }
  const B = [], N = /* @__PURE__ */ new Set(), P = (R, J, E) => `${R < J ? `${R}|${J}` : `${J}|${R}`}|${E}`;
  for (const R of t) {
    const J = r.get(R.partA), E = J?.connectors.get(R.connA), j = b.get(R.partA);
    if (!J || !E || !j)
      continue;
    const Z = R.kind === "revolute" || R.kind === "cylindrical" || R.kind === "pin_slot" ? "hinge" : R.kind === "prismatic" ? "slider" : R.kind === "ball" ? "pivot" : "fixed", ne = Z === "hinge" && R.limitsDeg ? [R.limitsDeg[0] * Math.PI / 180, R.limitsDeg[1] * Math.PI / 180] : Z === "slider" && R.limitsMm ? [R.limitsMm[0], R.limitsMm[1]] : void 0;
    B.push({ name: R.name, kind: Z, partA: R.partA, partB: R.partB, anchor: Yr(j, E.origin), axis: Lo(j, E.axis), ...ne ? { limits: ne } : {} }), N.add(P(R.partA, R.partB, R.name));
  }
  for (const R of n) {
    const J = P(R.partA, R.partB, R.name);
    if (N.has(J))
      continue;
    const E = b.get(R.partA), j = r.get(R.partA), Z = E && j ? Yr(E, [R.anchor[0] - j.at[0], R.anchor[1] - j.at[1], R.anchor[2] - j.at[2]]) : R.anchor, ne = E ? Lo(E, R.axis) : On(R.axis);
    B.push({ name: R.name, kind: "fixed", partA: R.partA, partB: R.partB, anchor: Z, axis: ne }), N.add(J);
  }
  return { transforms: b, joints: B };
}
class Fo {
  constructor(t) {
    Pe(this, "regex");
    this.regex = t;
  }
}
class Bo {
  constructor() {
    Pe(this, "map", /* @__PURE__ */ new Map());
  }
}
class dn {
  constructor(t, n, o, r) {
    Pe(this, "source");
    Pe(this, "color");
    Pe(this, "op");
    Pe(this, "frame");
    this.source = t, this.color = n, this.op = o, this.frame = r;
  }
}
class ct {
  constructor(t, n, o, r = [], s) {
    Pe(this, "contours");
    Pe(this, "circle");
    Pe(this, "expression");
    Pe(this, "labels");
    Pe(this, "ring");
    this.contours = t, this.circle = n, this.expression = o, this.labels = r, this.ring = s;
  }
}
class Hi {
  constructor(t, n) {
    Pe(this, "shape");
    Pe(this, "edges");
    this.shape = t, this.edges = n;
  }
}
class zo {
  constructor() {
    Pe(this, "contours", []);
    /** Per contour, the points at which a drawn line or curve starts. */
    Pe(this, "starts", []);
    /** Direction at the pen, for tangentArc. */
    Pe(this, "tangent");
    /** Named segments. */
    Pe(this, "labels", []);
  }
}
class Xn {
  constructor(t, n, o, r, s) {
    Pe(this, "assembly");
    Pe(this, "partName");
    Pe(this, "connector");
    Pe(this, "worldOrigin");
    Pe(this, "axis");
    this.assembly = t, this.partName = n, this.connector = o, this.worldOrigin = r, this.axis = s;
  }
}
class Wr {
  constructor(t, n) {
    Pe(this, "assembly");
    Pe(this, "entry");
    this.assembly = t, this.entry = n;
  }
}
class yr {
  constructor(t) {
    Pe(this, "name");
    Pe(this, "parts", []);
    Pe(this, "mates", []);
    Pe(this, "connections", []);
    this.name = t;
  }
}
class br {
  constructor(t, n) {
    Pe(this, "node");
    Pe(this, "scope");
    this.node = t, this.scope = n;
  }
}
class lt {
  constructor(t, n) {
    Pe(this, "path");
    Pe(this, "receiver");
    this.path = t, this.receiver = n;
  }
}
class _n {
  constructor(t, n) {
    Pe(this, "lower");
    Pe(this, "upper");
    this.lower = t, this.upper = n;
  }
}
class Uo {
  constructor(t) {
    Pe(this, "value");
    this.value = t;
  }
}
class Sn {
  constructor(t) {
    Pe(this, "parent");
    Pe(this, "values", /* @__PURE__ */ new Map());
    Pe(this, "constants", /* @__PURE__ */ new Set());
    this.parent = t;
  }
  find(t) {
    return this.values.has(t) ? this : this.parent?.find(t);
  }
}
const ot = Object.freeze({ sourceBytes: 65536, expandedBytes: 2 * 1024 * 1024, steps: 4e5, loopIterations: 1024, arrayItems: 4096, callDepth: 64, astNodes: 4e4, arcSegments: 16, defaultSegments: 48 }), Me = (e) => {
  const t = Math.abs(e) < 1e-12 ? 0 : Number(e.toFixed(6));
  return String(Object.is(t, -0) ? 0 : t);
}, st = (e) => `[${e.map(Me).join(", ")}]`, wr = (e) => String(Object.is(e, -0) ? 0 : e);
function Gr(e) {
  const t = `return ${e};`;
  try {
    return cn({ version: kr, language: "brickwright-cad-script", parameters: {}, source: t }), t;
  } catch (n) {
    if (!(n instanceof or) || n.code !== "resource-limit")
      throw n;
    return rf(e);
  }
}
function Ff(e, t = {}, n = {}) {
  if (typeof e != "string")
    throw new or(p("Expected source text"), 0, "");
  let o = 0, r = 0, s = 0, i;
  const a = /* @__PURE__ */ new Set(), c = [], l = [], y = [], w = [], k = { hole: 0, holes: 0, cutout: 0 }, S = (f, u, A = "invalid-source") => {
    throw new or(f, u?.start ?? s, e, A);
  }, b = (f, u) => S(p`Unsupported kernelCAD feature “${f}”`, u, "unsupported-feature"), B = (f) => {
    s = f.start, ++o > ot.steps && S(p("kernelCAD evaluation budget exceeded"), f, "resource-limit");
  };
  new TextEncoder().encode(e).length > ot.sourceBytes && S(p("kernelCAD source exceeds 64 KiB"));
  const N = e.replace(/^export default /m, "return         ");
  let P;
  try {
    P = Pa(N, { ecmaVersion: 2022, sourceType: "script", allowReturnOutsideFunction: !0, allowAwaitOutsideFunction: !0 });
  } catch (f) {
    return f instanceof RangeError && S(p("kernelCAD syntax nesting limit exceeded"), void 0, "resource-limit"), S(p("Invalid JavaScript syntax; strip TypeScript annotations first"), { start: f.pos ?? 0 });
  }
  {
    const f = [P];
    let u = 0;
    for (; f.length; ) {
      const A = f.pop();
      ++u > ot.astNodes && S(p("kernelCAD syntax tree limit exceeded"), A, "resource-limit");
      for (const M of Object.values(A))
        for (const re of Array.isArray(M) ? M : [M])
          re && typeof re == "object" && typeof re.type == "string" && f.push(re);
    }
  }
  const R = (f) => (["__proto__", "prototype", "constructor"].includes(f) && b(f), f), J = () => /* @__PURE__ */ Object.create(null), E = (f) => typeof f == "object" && f !== null && Object.getPrototypeOf(f) === null, j = (f) => (f instanceof _n && b("shape.boundingBox side of a cut, intersected or partially revolved solid whose extreme is not certain"), typeof f == "string" && f.trim() !== "" && Number.isFinite(Number(f)) ? Number(f) : ((typeof f != "number" || !Number.isFinite(f) || Math.abs(f) > 1e9) && S(p("Expected a finite kernelCAD number")), f)), Z = (f) => typeof f == "number" && (f === 1 / 0 || f === -1 / 0) ? f : j(f), ne = (f) => typeof f == "number" && Number.isFinite(f) && Math.abs(f) <= Number.MAX_SAFE_INTEGER ? f : j(f), W = (f) => Array.isArray(f) ? f.map(W) : f !== null && typeof f == "object" ? Object.assign(J(), Object.fromEntries(Object.entries(f).filter(([u, A]) => R(u) && A !== void 0).map(([u, A]) => [u, W(A)]))) : f, q = (f) => ((!Array.isArray(f) || f.length > ot.arrayItems) && S(p("Expected a bounded kernelCAD array")), f), Y = (f, u = 3) => {
    const A = q(f);
    return A.length !== u && S(p`Expected a kernelCAD vector with ${u} components`), A.map(j);
  }, ie = (f) => (f.length > ot.arrayItems && S(p("kernelCAD array limit exceeded"), void 0, "resource-limit"), f), le = (f, u, A, M) => (f.length > ot.expandedBytes && S(p("kernelCAD expanded source limit exceeded"), void 0, "resource-limit"), new dn(f, u, A, M)), ce = (f) => (f instanceof dn || S(p("Expected kernelCAD solid geometry")), f), ue = (f, u, A) => {
    if (f === void 0)
      return J();
    if (!E(f))
      return b(`${A} options`);
    for (const M of Object.keys(f))
      u.includes(M) || b(`${A} option ${M}`);
    return f;
  }, d = (f) => {
    if (f === void 0)
      return ot.defaultSegments;
    const u = Math.round(j(f));
    return (u < 3 || u > 512) && S(p("kernelCAD segment count must be from 3 to 512")), u;
  };
  let m;
  const g = /* @__PURE__ */ Object.create(null), h = new Sn();
  for (const f of ["Math", "Object", "Number", "String", "Array", "meta", "param", "params", "presets", "assembly", "sheetMetal", "box", "cylinder", "sphere", "torus", "path", "helix", "extrudePolygon", "extrudeRect", "extrudeCircle", "extrudeRoundedRect", "filletPolygon", "prismSide", "prismSideY", "prismFront", "prismPlan", "union", "rib", "sketch", "spurGear", "Promise", "dfmSpec", "setCameraTarget", "setCameraDistance", "setRenderEnvironment", "animationView", "selectEdges", "JSON", "spring"])
    h.values.set(f, new lt(f));
  h.values.set("undefined", void 0), h.values.set("q", new lt("q")), h.values.set("kc", new lt("kc")), h.values.set("Infinity", 1 / 0);
  function $(f, u) {
    R(u);
    const A = f.find(u);
    return A || S(p`Unknown kernelCAD name “${u}”`), A.values.get(u);
  }
  function T(f, u, A) {
    if (R(u), f instanceof lt) {
      if (f.path === "Math" && u in { PI: 1, E: 1, SQRT2: 1, SQRT1_2: 1 })
        return Math[u];
      if (f.path === "kc" && u === "q")
        return new lt("q");
      if (f.receiver === void 0)
        return new lt(`${f.path}.${u}`);
    }
    if ((typeof f == "number" || typeof f == "string" || typeof f == "boolean") && u === "value")
      return f;
    if (typeof f == "string") {
      if (u === "length")
        return f.length;
      if (/^\d+$/.test(u))
        return f[Number(u)];
      if (["startsWith", "endsWith", "includes", "toUpperCase", "toLowerCase", "slice", "padStart", "split", "replace", "replaceAll", "trim"].includes(u))
        return new lt(`string.${u}`, f);
    }
    if (typeof f == "number" && ["toFixed", "add", "subtract", "multiply", "divide", "negate", "min", "max", "abs", "clamp"].includes(u))
      return new lt(`number.${u}`, f);
    if (f instanceof Fo && u === "test")
      return new lt("pattern.test", f);
    if (f instanceof Bo) {
      if (u === "size")
        return f.map.size;
      if (["get", "set", "has", "keys", "values", "entries", "forEach"].includes(u))
        return new lt(`map.${u}`, f);
    }
    if (Array.isArray(f)) {
      if (u === "length")
        return f.length;
      if (["push", "concat", "map", "forEach", "slice", "filter", "reduce", "some", "every", "find", "findIndex", "includes", "indexOf", "splice", "join", "flatMap", "flat", "reverse", "fill", "at", "entries", "unshift", "sort"].includes(u))
        return new lt(`array.${u}`, f);
      if (/^\d+$/.test(u))
        return f[Number(u)];
    }
    if (f instanceof At)
      return u === "_kind" ? "kc.query" : u === "target" ? f.target : u === "lenient" ? f.lenient || void 0 : u === "ast" ? W(f.ast) : ["and", "or", "minus", "asLenient", "nth", "toString", "toJSON"].includes(u) ? new lt(`Query.${u}`, f) : b(`query ${u}`, A);
    if (f instanceof dn && u === "id") {
      let re = w.indexOf(f.source);
      return re < 0 && (re = w.push(f.source) - 1), `shape-${re + 1}`;
    }
    if (f instanceof Wr)
      return u === "name" ? f.entry.name : new lt(`PartRef.${u}`, f);
    if (f instanceof Xn)
      return u === "partName" ? f.partName : u === "connector" ? f.connector : u === "origin" ? [...f.worldOrigin] : u === "axis" ? [...f.axis] : b(`connector property ${u}`, A);
    const M = f instanceof dn ? "Shape" : f instanceof ct ? "Sketch" : f instanceof zo ? "PathBuilder" : f instanceof yr ? "Assembly" : void 0;
    return M ? new lt(`${M}.${u}`, f) : E(f) ? f[u] : f == null ? S(p`Cannot read “${u}” of nothing`, A) : b(`property ${u}`, A);
  }
  function O(f, u) {
    const A = f.computed ? K(f.property, u) : f.property.name;
    return typeof A != "string" && typeof A != "number" && b("computed property", f), R(String(A));
  }
  function G(f, u, A, M = !1) {
    if (f.type === "Identifier") {
      R(f.name), A.values.set(f.name, u), M && A.constants.add(f.name);
      return;
    }
    if (f.type === "AssignmentPattern") {
      G(f.left, u === void 0 ? K(f.right, A) : u, A, M);
      return;
    }
    if (f.type === "ObjectPattern") {
      for (const re of f.properties)
        (re.type !== "Property" || re.computed) && b("destructuring", re), G(re.value, T(u, String(re.key.name ?? re.key.value)), A, M);
      return;
    }
    if (f.type === "ArrayPattern") {
      const re = q(u);
      f.elements.forEach((de, x) => {
        de && (de.type === "RestElement" ? G(de.argument, re.slice(x), A, M) : G(de, re[x], A, M));
      });
      return;
    }
    b(f.type, f);
  }
  function V(f, u, A) {
    if (f.type === "Identifier") {
      const M = A.find(R(f.name));
      M || S(p`Unknown kernelCAD name “${f.name}”`, f), M.constants.has(f.name) && b("const reassignment", f), M.values.set(f.name, u);
      return;
    }
    if (f.type === "MemberExpression") {
      const M = K(f.object, A), re = O(f, A);
      if (E(M)) {
        M[re] = u;
        return;
      }
      if (Array.isArray(M) && /^\d+$/.test(re) && Number(re) < ot.arrayItems) {
        M[Number(re)] = u;
        return;
      }
    }
    b("assignment target", f);
  }
  function Q(f, u, A) {
    if (f === "===")
      return u === A;
    if (f === "!==")
      return u !== A;
    if (f === "==")
      return u == A;
    if (f === "!=")
      return u != A;
    if (f === "+" && (typeof u == "string" || typeof A == "string"))
      return String(u) + String(A);
    const M = ["<", "<=", ">", ">="].includes(f), re = M ? Z(u) : ne(u), de = M ? Z(A) : ne(A);
    switch (f) {
      case "+":
        return re + de;
      case "-":
        return re - de;
      case "*":
        return re * de;
      case "/":
        return re / de;
      case "%":
        return re % de;
      case "**":
        return re ** de;
      case "<":
        return re < de;
      case "<=":
        return re <= de;
      case ">":
        return re > de;
      case ">=":
        return re >= de;
    }
    return b(f);
  }
  function K(f, u) {
    switch (B(f), f.type) {
      case "Literal":
        if (f.value === null || ["boolean", "string", "number"].includes(typeof f.value))
          return f.value;
        if (f.regex) {
          const { pattern: A, flags: M } = f.regex;
          return (A.length > 1024 || !/^[gimsu]*$/.test(M)) && b("regular expression", f), new Fo(new RegExp(A, M.replace("g", "")));
        }
        return b("literal", f);
      case "TemplateLiteral":
        return f.quasis.map((A, M) => A.value.cooked + (M < f.expressions.length ? String(K(f.expressions[M], u)) : "")).join("");
      case "Identifier":
        return $(u, f.name);
      case "ArrayExpression": {
        const A = [];
        for (const M of f.elements)
          M || b("array holes", f), M.type === "SpreadElement" ? A.push(...q(K(M.argument, u))) : A.push(K(M, u)), ie(A);
        return A;
      }
      case "ObjectExpression": {
        const A = J();
        for (const M of f.properties) {
          if (M.type === "SpreadElement") {
            const de = K(M.argument, u);
            if (!E(de))
              return b("object spread", M);
            for (const [x, I] of Object.entries(de))
              A[R(x)] = I;
            continue;
          }
          (M.type !== "Property" || M.kind !== "init" || M.method) && b("object property", M);
          const re = M.computed ? String(K(M.key, u)) : String(M.key.name ?? M.key.value);
          A[R(re)] = K(M.value, u);
        }
        return A;
      }
      case "MemberExpression": {
        const A = K(f.object, u);
        return f.optional && A == null ? void 0 : T(A, O(f, u), f);
      }
      case "ChainExpression":
        return K(f.expression, u);
      case "ArrowFunctionExpression":
      case "FunctionExpression":
        return f.generator && b("generator", f), new br(f, u);
      case "CallExpression": {
        const A = K(f.callee, u);
        if (f.optional && A == null)
          return;
        const M = [];
        for (const re of f.arguments)
          re.type === "SpreadElement" ? M.push(...q(K(re.argument, u))) : M.push(K(re, u)), ie(M);
        return s = f.start, pt(A, M);
      }
      case "NewExpression": {
        if (f.callee.type === "Identifier" && f.callee.name === "Array") {
          const M = f.arguments.map((re) => K(re, u));
          return pt(new lt("Array"), M);
        }
        if (f.callee.type !== "Identifier" || f.callee.name !== "Map")
          return b("new", f);
        const A = new Bo();
        if (f.arguments[0])
          for (const M of q(K(f.arguments[0], u))) {
            const [re, de] = q(M);
            typeof re != "string" && typeof re != "number" && b("Map key", f), A.map.set(re, de);
          }
        return A;
      }
      case "BinaryExpression":
        if (f.operator === "in") {
          const A = K(f.left, u), M = K(f.right, u);
          return (typeof A == "string" || typeof A == "number") && E(M) ? Object.hasOwn(M, R(String(A))) : typeof A == "number" && Array.isArray(M) ? Number.isInteger(A) && A >= 0 && A < M.length : b("in", f);
        }
        return f.operator === "instanceof" ? b(f.operator, f) : Q(f.operator, K(f.left, u), K(f.right, u));
      case "LogicalExpression": {
        const A = K(f.left, u);
        return f.operator === "&&" ? A && K(f.right, u) : f.operator === "||" ? A || K(f.right, u) : A ?? K(f.right, u);
      }
      case "ConditionalExpression":
        return K(K(f.test, u) ? f.consequent : f.alternate, u);
      case "UnaryExpression": {
        const A = K(f.argument, u);
        return f.operator === "!" ? !A : f.operator === "void" ? void 0 : f.operator === "-" ? -j(A) : f.operator === "+" ? j(A) : f.operator === "typeof" ? A instanceof br || A instanceof lt ? "function" : A === null ? "object" : typeof A : b(f.operator, f);
      }
      case "AssignmentExpression": {
        if (["&&=", "||=", "??="].includes(f.operator))
          return b(f.operator, f);
        const A = f.operator === "=" ? K(f.right, u) : Q(f.operator.slice(0, -1), K(f.left, u), K(f.right, u));
        return V(f.left, A, u), A;
      }
      case "UpdateExpression": {
        const A = j(K(f.argument, u)), M = A + (f.operator === "++" ? 1 : -1);
        return V(f.argument, M, u), f.prefix ? M : A;
      }
      case "AwaitExpression":
        return K(f.argument, u);
      // every value is already evaluated; await is the identity
      case "SequenceExpression": {
        let A;
        for (const M of f.expressions)
          A = K(M, u);
        return A;
      }
      default:
        return b(f.type, f);
    }
  }
  function ae(f, u) {
    for (const A of f)
      A.type === "FunctionDeclaration" && (A.generator && b("generator", A), u.values.set(R(A.id.name), new br(A, u)));
    for (const A of f) {
      const M = H(A, u);
      if (M)
        return M;
    }
  }
  function ee(f, u) {
    const A = H(f, u);
    if (A !== "continue")
      return A;
  }
  function H(f, u) {
    switch (B(f), f.type) {
      case "VariableDeclaration":
        for (const A of f.declarations)
          G(A.id, A.init ? K(A.init, u) : void 0, u, f.kind === "const");
        return;
      case "FunctionDeclaration":
        return;
      case "ExpressionStatement":
        i = K(f.expression, u);
        return;
      case "ReturnStatement":
        return new Uo(f.argument ? K(f.argument, u) : void 0);
      case "BlockStatement":
        return ae(f.body, new Sn(u));
      case "EmptyStatement":
        return;
      case "BreakStatement":
        return f.label && b("labelled break", f), "break";
      case "ContinueStatement":
        return f.label && b("labelled continue", f), "continue";
      case "IfStatement":
        return K(f.test, u) ? H(f.consequent, u) : f.alternate ? H(f.alternate, u) : void 0;
      case "ForStatement": {
        const A = new Sn(u);
        f.init && (f.init.type === "VariableDeclaration" ? H(f.init, A) : K(f.init, A));
        const M = f.init?.type === "VariableDeclaration" && f.init.kind === "let", re = (I) => {
          if (!M)
            return I;
          const C = new Sn(u);
          for (const [v, F] of I.values)
            C.values.set(v, F);
          return C;
        };
        let de = re(A), x = 0;
        for (; !f.test || K(f.test, de); ) {
          ++x > ot.loopIterations && S(p("kernelCAD loop limit exceeded"), f, "resource-limit");
          const I = ee(f.body, de);
          if (I === "break")
            break;
          if (I)
            return I;
          de = re(de), f.update && K(f.update, de);
        }
        return;
      }
      case "ForOfStatement": {
        const A = K(f.right, u), M = typeof A == "string" ? [...A] : q(A);
        M.length > ot.loopIterations && S(p("kernelCAD loop limit exceeded"), f, "resource-limit");
        for (const re of M) {
          const de = new Sn(u);
          f.left.type !== "VariableDeclaration" && b("for-of target", f), G(f.left.declarations[0].id, re, de, f.left.kind === "const");
          const x = ee(f.body, de);
          if (x === "break")
            break;
          if (x)
            return x;
        }
        return;
      }
      case "WhileStatement": {
        let A = 0;
        for (; K(f.test, u); ) {
          ++A > ot.loopIterations && S(p("kernelCAD loop limit exceeded"), f, "resource-limit");
          const M = ee(f.body, new Sn(u));
          if (M === "break")
            break;
          if (M)
            return M;
        }
        return;
      }
      case "ThrowStatement":
        return S(p("kernelCAD source threw an error"), f);
      case "SwitchStatement": {
        const A = K(f.discriminant, u), M = new Sn(u);
        let re = !1;
        for (const de of f.cases) {
          if (re || (re = de.test === null ? !1 : K(de.test, M) === A), !re)
            continue;
          const x = ae(de.consequent, M);
          if (x === "break")
            return;
          if (x)
            return x;
        }
        if (!re) {
          const de = f.cases.findIndex((x) => x.test === null);
          if (de >= 0)
            for (const x of f.cases.slice(de)) {
              const I = ae(x.consequent, M);
              if (I === "break")
                return;
              if (I)
                return I;
            }
        }
        return;
      }
      default:
        return b(f.type, f);
    }
  }
  const te = (f) => j(f);
  function ye(f, u, A, M) {
    Math.hypot(...u) < 1e-12 && S(p("Transform axis must be nonzero"));
    let re = `axisRotate(${st(u)}, ${Me(A)}, ${f.source})`;
    if (M !== void 0) {
      const de = Y(M);
      re = `move(${st(de)}, axisRotate(${st(u)}, ${Me(A)}, move(${st(de.map((x) => -x))}, ${f.source})))`;
    }
    return le(re, f.color);
  }
  function De(f, u, A) {
    const [M, re] = f, [de, x] = A, [I, C] = u, v = 2 * (M * (x - C) + de * (C - re) + I * (re - x));
    if (Math.abs(v) < 1e-12)
      return [u];
    const F = ((M * M + re * re) * (x - C) + (de * de + x * x) * (C - re) + (I * I + C * C) * (re - x)) / v, _ = ((M * M + re * re) * (I - de) + (de * de + x * x) * (M - I) + (I * I + C * C) * (de - M)) / v, X = Math.hypot(M - F, re - _), oe = (je, Oe) => Math.atan2(Oe - _, je - F), se = oe(M, re), fe = (je) => {
      for (; je < 0; )
        je += 2 * Math.PI;
      for (; je >= 2 * Math.PI; )
        je -= 2 * Math.PI;
      return je;
    }, be = fe(oe(de, x) - se), pe = fe(oe(I, C) - se), $e = be <= pe ? pe : pe - 2 * Math.PI, Ie = js(X, $e, ot.arcSegments);
    return Array.from({ length: Ie }, (je, Oe) => Oe === Ie - 1 ? u : [F + X * Math.cos(se + $e * (Oe + 1) / Ie), _ + X * Math.sin(se + $e * (Oe + 1) / Ie)]);
  }
  const Ve = (f) => `polygonGenerated2d(pointConcat(${Array.from({ length: Math.ceil(f.length / 256) }, (u, A) => `pointConcat(${f.slice(A * 256, A * 256 + 256).map((M) => `point(${Me(M[0])}, ${Me(M[1])})`).join(", ")})`).join(", ")}))`;
  function L(f) {
    if (f.length > 1024)
      return [f];
    let u = 0;
    for (const I of f)
      u = Math.max(u, Math.abs(I[0]), Math.abs(I[1]));
    const A = 1e-9 * Math.max(1, u), M = f.slice();
    for (let I = 0, C = !0; C && I < 64; I++) {
      C = !1;
      for (let v = 0; v < M.length && !C; v++)
        for (let F = 0; F < M.length && !C; F++) {
          const _ = M[F], X = M[(F + 1) % M.length];
          if (v === F || v === (F + 1) % M.length)
            continue;
          const oe = X[0] - _[0], se = X[1] - _[1], fe = oe * oe + se * se;
          if (fe < A * A)
            continue;
          const be = ((M[v][0] - _[0]) * oe + (M[v][1] - _[1]) * se) / fe;
          be <= 1e-9 || be >= 1 - 1e-9 || Math.hypot(_[0] + be * oe - M[v][0], _[1] + be * se - M[v][1]) < A && (M.splice(F + 1, 0, [...M[v]]), C = !0);
        }
    }
    const re = (I) => I.reduce((C, v, F) => {
      const _ = I[(F + 1) % I.length];
      return C + v[0] * _[1] - _[0] * v[1];
    }, 0) / 2, de = (I, C) => {
      const v = I.filter((F, _) => Math.hypot(F[0] - I[(_ + 1) % I.length][0], F[1] - I[(_ + 1) % I.length][1]) >= A);
      if (v.length < 3 || Math.abs(re(v)) < A)
        return [];
      if (C < 64) {
        for (let F = 0; F < v.length; F++)
          for (let _ = F + 2; _ < v.length; _++)
            if (!(F === 0 && _ === v.length - 1) && Math.hypot(v[F][0] - v[_][0], v[F][1] - v[_][1]) < A)
              return [...de(v.slice(F, _), C + 1), ...de([...v.slice(_), ...v.slice(0, F)], C + 1)];
      }
      return [v];
    }, x = de(M, 0);
    return x.length ? x : [f];
  }
  const D = (f) => {
    if (f.expression)
      return f.expression;
    if (!f.circle && f.contours.length === 1) {
      const u = L(f.contours[0]);
      if (u.length > 1 || u[0] !== f.contours[0] && u[0].length !== f.contours[0].length)
        return U(new ct(u));
    }
    return U(f);
  }, U = (f) => f.circle ? `move2d(${Me(f.circle.cx)}, ${Me(f.circle.cy)}, circle2d(${Me(f.circle.r)}))` : f.contours.length === 1 && f.contours[0].length > 256 ? Ve(f.contours[0]) : f.contours.length === 1 ? `polygon2d(${JSON.stringify(f.contours[0].map((u) => u.map((A) => Number(Me(A)))))})` : `polygon2d(${JSON.stringify(f.contours.flat().map((u) => u.map((A) => Number(Me(A)))))}, ${JSON.stringify(f.contours.reduce((u, A) => {
    const M = u.flat().length;
    return u.push(A.map((re, de) => M + de)), u;
  }, []))})`;
  function xe(f, u, A) {
    if (f.length < 3 || u === 0)
      return f;
    const M = [];
    for (let re = 0; re < f.length; re++) {
      const de = f[(re + f.length - 1) % f.length], x = f[re], I = f[(re + 1) % f.length], C = [de[0] - x[0], de[1] - x[1]], v = [I[0] - x[0], I[1] - x[1]], F = Math.hypot(...C), _ = Math.hypot(...v);
      if (F < 1e-12 || _ < 1e-12) {
        M.push(x);
        continue;
      }
      const X = [C[0] / F, C[1] / F], oe = [v[0] / _, v[1] / _], se = Math.max(-1, Math.min(1, X[0] * oe[0] + X[1] * oe[1])), fe = Math.acos(se);
      if (fe < 1e-6 || Math.PI - fe < 1e-6) {
        M.push(x);
        continue;
      }
      let be = u / Math.tan(fe / 2);
      be = Math.min(be, F / 2, _ / 2);
      const pe = be * Math.tan(fe / 2), $e = [x[0] + X[0] * be, x[1] + X[1] * be], Ie = [x[0] + oe[0] * be, x[1] + oe[1] * be], je = [X[0] + oe[0], X[1] + oe[1]], Oe = Math.hypot(...je), Xe = pe / Math.sin(fe / 2), Ke = [x[0] + je[0] / Oe * Xe, x[1] + je[1] / Oe * Xe], He = Math.atan2($e[1] - Ke[1], $e[0] - Ke[0]);
      let Ze = Math.atan2(Ie[1] - Ke[1], Ie[0] - Ke[0]) - He;
      for (; Ze > Math.PI; )
        Ze -= 2 * Math.PI;
      for (; Ze < -Math.PI; )
        Ze += 2 * Math.PI;
      for (let ke = 0; ke <= A; ke++)
        M.push([Ke[0] + pe * Math.cos(He + Ze * ke / A), Ke[1] + pe * Math.sin(He + Ze * ke / A)]);
    }
    return M.length > ot.arrayItems && S(p("kernelCAD array limit exceeded"), void 0, "resource-limit"), M;
  }
  const z = /* @__PURE__ */ new WeakMap(), he = /* @__PURE__ */ new WeakMap(), ge = (f) => f.reduce((u, A, M) => {
    const re = f[(M + 1) % f.length];
    return u + A[0] * re[1] - re[0] * A[1];
  }, 0);
  function me(f, u, A = 6, M = 24) {
    const re = ge(f) < 0 ? f.slice().reverse() : f, de = re.length;
    re.some((_) => u.radius + _[0] <= 0) && S(p("kernelCAD helix sweep profile crosses the helix axis"));
    const x = Math.max(2, Math.ceil(u.turns * M)), I = Math.max(1, Math.min(Math.floor((512 - 2 * de) / (2 * de)), Math.floor((512 - de) / de) - 1)), C = (_) => {
      const X = 2 * Math.PI * u.turns * _ / x, oe = u.start + X, se = Math.cos(oe), fe = Math.sin(oe), be = u.pitch * X / (2 * Math.PI);
      return re.map(([pe, $e]) => [(u.radius + pe) * se, (u.radius + pe) * fe, $e + be]);
    }, v = [], F = [];
    {
      const _ = re.map((fe, be) => be), X = (fe, be, pe) => (be[0] - fe[0]) * (pe[1] - fe[1]) - (be[1] - fe[1]) * (pe[0] - fe[0]), oe = (fe, be, pe, $e) => X(be, pe, fe) >= -1e-12 && X(pe, $e, fe) >= -1e-12 && X($e, be, fe) >= -1e-12;
      let se = _.length * _.length + 4;
      for (; _.length > 3 && se-- > 0; ) {
        let fe = !1;
        for (let be = 0; be < _.length; be++) {
          const pe = _[(be + _.length - 1) % _.length], $e = _[be], Ie = _[(be + 1) % _.length];
          if (!(X(re[pe], re[$e], re[Ie]) <= 1e-12) && !_.some((je) => je !== pe && je !== $e && je !== Ie && oe(re[je], re[pe], re[$e], re[Ie]))) {
            F.push([pe, $e, Ie]), _.splice(be, 1), fe = !0;
            break;
          }
        }
        if (!fe)
          break;
      }
      _.length === 3 && F.push([_[0], _[1], _[2]]);
    }
    for (let _ = 0; _ < x; _ += I) {
      const X = Math.min(x, _ + I), oe = [], se = [];
      for (let pe = _; pe <= X; pe++)
        oe.push(...C(pe));
      for (let pe = 0; pe < X - _; pe++)
        for (let $e = 0; $e < de; $e++) {
          const Ie = ($e + 1) % de, je = pe * de + $e, Oe = pe * de + Ie, Xe = (pe + 1) * de + Ie, Ke = (pe + 1) * de + $e;
          se.push([je, Oe, Xe], [je, Xe, Ke]);
        }
      const fe = (X - _) * de;
      for (const [pe, $e, Ie] of F)
        se.push([Ie, $e, pe], [fe + pe, fe + $e, fe + Ie]);
      let be = 0;
      for (const pe of se)
        for (let $e = 1; $e + 1 < pe.length; $e++) {
          const [Ie, je, Oe] = [oe[pe[0]], oe[pe[$e]], oe[pe[$e + 1]]];
          be += Ie[0] * (je[1] * Oe[2] - je[2] * Oe[1]) - Ie[1] * (je[0] * Oe[2] - je[2] * Oe[0]) + Ie[2] * (je[0] * Oe[1] - je[1] * Oe[0]);
        }
      if (be < 0)
        for (const pe of se)
          pe.reverse();
      v.push(`polyhedron(${JSON.stringify(oe.map((pe) => pe.map(($e) => A === 6 ? Number(Me($e)) : Number($e.toFixed(A)) + 0)))}, ${JSON.stringify(se)})`);
    }
    return v.length === 1 ? v[0] : `union(${v.join(", ")})`;
  }
  function we(f, u) {
    const A = f.reduce((oe, se) => oe + se.length, 0), M = Math.max(6, Math.min(24, Math.floor(190 / (Math.max(1, A) * Math.max(0.5, u.turns)))));
    if (f.length === 1)
      return me(f[0], u, 6, M);
    const re = (oe, se) => {
      let fe = !1;
      for (let be = 0, pe = se.length - 1; be < se.length; pe = be++) {
        const [$e, Ie] = se[be], [je, Oe] = se[pe];
        Ie > oe[1] != Oe > oe[1] && oe[0] < (je - $e) * (oe[1] - Ie) / (Oe - Ie) + $e && (fe = !fe);
      }
      return fe;
    }, de = [], x = [];
    for (let oe = 0; oe < f.length; oe++) {
      let se = 0;
      for (let fe = 0; fe < f.length; fe++)
        oe !== fe && re(f[oe][0], f[fe]) && se++;
      se % 2 === 0 ? de.push(f[oe]) : x.push(f[oe]);
    }
    if (!de.length)
      return me(f[0], u, 6, M);
    const I = de.map((oe) => me(oe, u, 6, M)), C = I.length === 1 ? I[0] : `union(${I.join(", ")})`;
    if (!x.length)
      return C;
    const v = Math.min(5e-3, Math.max(1e-3, u.turns * 2e-3)), F = { radius: u.radius, pitch: u.pitch, turns: u.turns + 2 * v, start: u.start - 2 * Math.PI * v }, _ = x.map((oe) => me(oe.map(([se, fe]) => [se, fe - u.pitch * v]), F, 6, M)), X = _.length === 1 ? _[0] : `union(${_.join(", ")})`;
    return `subtract(${C}, ${X})`;
  }
  function Ce(f, u) {
    const A = 2 * Math.PI, M = (I) => (I % A + A) % A, re = f.map((I, C) => {
      const v = Gi(I), F = ge(I) > 0, _ = (fe) => M(Math.atan2(fe[1] - v[1], fe[0] - v[0])), X = F ? I : I.slice().reverse(), oe = new Set(F ? u[C] : u[C].map((fe) => I.length - 1 - fe)), se = X.map(_);
      return { points: X, corners: oe, angles: se, seen: X.every((fe, be) => {
        const pe = M(se[(be + 1) % X.length] - se[be]);
        return pe > 1e-9 && pe < Math.PI;
      }) };
    });
    if (re.some((I) => !I.seen))
      return;
    const de = [];
    for (const I of re)
      for (const C of I.corners)
        de.some((v) => Math.abs(M(v - I.angles[C] + Math.PI) - Math.PI) < 1e-6) || de.push(I.angles[C]);
    if (de.sort((I, C) => I - C), de.length < 3 || de.length > 256)
      return;
    const x = re.map(({ points: I, corners: C, angles: v }) => {
      const F = [], _ = [], X = [];
      de.forEach((se, fe) => {
        const be = M(de[(fe + 1) % de.length] - se) || A;
        _.push(F.length);
        const pe = v.findIndex(($e) => Math.abs(M($e - se + Math.PI) - Math.PI) < 1e-6);
        if (pe >= 0)
          F.push(I[pe]), X.push(pe);
        else {
          const $e = v.findIndex((ke, Ae) => M(se - ke) < M(v[(Ae + 1) % v.length] - ke)), Ie = I[$e], je = I[($e + 1) % I.length], Oe = [-Math.sin(se), Math.cos(se)], Xe = Gi(I), Ke = (Ie[0] - Xe[0]) * Oe[0] + (Ie[1] - Xe[1]) * Oe[1], He = (je[0] - Xe[0]) * Oe[0] + (je[1] - Xe[1]) * Oe[1], Ze = Ke / (Ke - He);
          F.push(Ie.map((ke, Ae) => ke + (je[Ae] - ke) * Ze)), X.push($e + Ze);
        }
        v.map(($e, Ie) => ({ i: Ie, d: M($e - se) })).filter(($e) => $e.d > 1e-6 && $e.d < be - 1e-6 && !C.has($e.i)).sort(($e, Ie) => $e.d - Ie.d).forEach(($e) => {
          F.push(I[$e.i]), X.push($e.i);
        });
      });
      const oe = I.length;
      return { ring: F, marks: _, at: X.map((se) => se % oe) };
    });
    return { rings: x.map((I) => I.ring), starts: x.map((I) => I.marks), at: x.map((I) => I.at) };
  }
  function ve(f, u, A, M) {
    const re = u.map((v, F) => v.map((_) => [f[F][_][0], f[F][_][1], f[F][_][2]])), de = !A && re[0].length > 2 ? mc(re) : re, x = re[0].length, I = f.map((v, F) => {
      const _ = de[F].map((oe) => re[F].indexOf(oe)), X = (_[1] - _[0] + x) % x === 1;
      return _.map((oe, se) => {
        const fe = u[F][X ? oe : _[(se + 1) % x]], be = u[F][X ? (oe + 1) % x : oe], pe = (be - fe + v.length) % v.length || v.length, $e = Array.from({ length: pe + 1 }, (Ie, je) => {
          const Oe = (fe + je) % v.length;
          return { p: v[Oe], f: je / pe, w: A?.[F][Oe] };
        });
        if (A && pe > 1) {
          const Ie = M[F], je = $e[0].w, Oe = (Ke) => ((Ke - je) % Ie + Ie) % Ie || 0, Xe = Oe($e[pe].w) || Ie;
          for (const Ke of $e.slice(1, -1))
            Ke.f = Oe(Ke.w) / Xe;
        }
        return X ? $e : $e.reverse().map((Ie) => ({ ...Ie, f: 1 - Ie.f }));
      });
    }), C = (v, F) => {
      let _ = 0;
      for (; _ < v.length - 2 && v[_ + 1].f <= F + 1e-12; )
        _++;
      const X = (F - v[_].f) / (v[_ + 1].f - v[_].f);
      return X < 1e-9 ? v[_].p : v[_].p.map((oe, se) => oe + (v[_ + 1].p[se] - oe) * X);
    };
    return I.map((v) => v.flatMap((F, _) => {
      const X = Math.max(...I.map((oe) => oe[_].length - 1));
      return Array.from({ length: X }, (oe, se) => C(F, se / X));
    }));
  }
  function Ne(f, u, A) {
    const M = Wi(f, "closest");
    if (!M)
      return b("loft sections that the polar rule cannot match");
    const re = [], de = [], x = (_) => re.push([..._]) - 1, I = M.map((_) => _.map(x)), C = I[0].length;
    for (let _ = 0; _ + 1 < M.length; _++)
      for (let X = 0; X < C; X++) {
        const oe = (X + 1) % C, se = I[_][X], fe = I[_][oe], be = I[_ + 1][oe], pe = I[_ + 1][X];
        if (nu(re[se], re[fe], re[be], re[pe])) {
          const $e = x([0, 1, 2].map((Ie) => (re[se][Ie] + re[fe][Ie] + re[be][Ie] + re[pe][Ie]) / 4));
          de.push([se, fe, $e], [fe, be, $e], [be, pe, $e], [pe, se, $e]);
        } else
          de.push([se, fe, be], [se, be, pe]);
      }
    const v = (_, X, oe) => {
      const se = x(X ?? [0, 1, 2].map((fe) => _.reduce((be, pe) => be + re[pe][fe], 0) / _.length));
      for (let fe = 0; fe < C; fe++) {
        const be = [_[fe], _[(fe + 1) % C], se];
        de.push(oe ? be.reverse() : be);
      }
    };
    if (v(I[0], u, !0), v(I.at(-1), A, !1), re.length > 512 || de.length > 512)
      return b("loft over the CAD Script polyhedron limits");
    let F = 0;
    for (const [_, X, oe] of de) {
      const [se, fe, be] = [re[_], re[X], re[oe]];
      F += se[0] * (fe[1] * be[2] - fe[2] * be[1]) - se[1] * (fe[0] * be[2] - fe[2] * be[0]) + se[2] * (fe[0] * be[1] - fe[1] * be[0]);
    }
    if (F < 0)
      for (const _ of de)
        _.reverse();
    return `polyhedron(${JSON.stringify(re.map((_) => _.map((X) => Number(Me(X)))))}, ${JSON.stringify(de)})`;
  }
  function Re(f, u, A) {
    const M = () => b("sweep along a rail other than an exact helix");
    if (A.section !== void 0 || A.spine !== void 0 && A.spine !== "polyline" && A.spine !== "smooth" || A.transitionMode !== void 0 && A.transitionMode !== "right" && A.transitionMode !== "round" || !Array.isArray(u))
      return M();
    const re = (Ee, Te, tt = 1) => Ee.map((rt, Qe) => rt + Te[Qe] * tt), de = (Ee, Te) => Ee.reduce((tt, rt, Qe) => tt + rt * Te[Qe], 0), x = (Ee) => Math.hypot(...Ee), I = (Ee) => Ee.map((Te) => Te / x(Ee)), C = (Ee, Te) => [Ee[1] * Te[2] - Ee[2] * Te[1], Ee[2] * Te[0] - Ee[0] * Te[2], Ee[0] * Te[1] - Ee[1] * Te[0]], v = u.map((Ee) => Y(Ee)), F = j(A.bendRadius ?? 0);
    if (v.length < 2 || v.length > 256)
      return M();
    if (A.spine === "smooth" && v.length > 2)
      return b("sweep along a smooth rail");
    if (x(v[0]) > 1e-9)
      return b("sweep along a rail that does not start at the origin");
    const _ = v.slice(1).map((Ee, Te) => re(Ee, v[Te], -1));
    _.some((Ee) => x(Ee) < 1e-9) && S(p("A kernelCAD rail needs distinct points"));
    const X = _.map(I), oe = !f.circle && !f.expression && f.contours.length === 1 && z.has(f.contours[0]) ? f.contours[0] : void 0, se = oe ? Math.hypot(oe[0][0], oe[0][1]) : 0, be = !!oe && se > 0 && oe.every((Ee, Te) => {
      const tt = oe[(Te + 1) % oe.length], rt = Math.abs(Ee[0] * tt[1] - Ee[1] * tt[0]) / se ** 2;
      return Math.abs(Math.hypot(Ee[0], Ee[1]) - se) < 1e-9 * se && rt < Math.sin(Math.PI / 12) && Ee[0] * tt[0] + Ee[1] * tt[1] > 0;
    }) ? se : f.circle && Math.hypot(f.circle.cx, f.circle.cy) < 1e-9 ? f.circle.r : void 0, pe = Math.abs(X[0][2]) > 1 - 1e-12, $e = (Ee) => Math.max(96, Math.min(256, Math.ceil(12 * Math.PI / Ee))), Ie = 0.2, je = (Ee, Te, tt) => {
      const rt = de(Te, tt), Qe = C(Te, tt), wt = x(Qe);
      if (wt < 1e-12)
        return Ee;
      const Tt = Qe.map((Wt) => Wt / wt);
      return re(re(Ee.map((Wt) => Wt * rt), C(Tt, Ee), wt), Tt, de(Tt, Ee) * (1 - rt));
    };
    let Oe = [0, 0];
    if (be === void 0 && !f.ring && !pe) {
      if (f.expression || f.contours.length !== 1)
        return b("sweep of a profile with holes to the side");
      const Ee = f.contours[0], Te = z.get(Ee)?.map((tt) => Ee[tt]) ?? Ee;
      Oe = f.circle ? [f.circle.cx, f.circle.cy] : [0, 1].map((tt) => Te.reduce((rt, Qe) => rt + Qe[tt], 0) / Te.length);
    }
    const Xe = X[0].map((Ee) => -Ee), Ke = (Ee) => pe ? Ee : je(Ee, [0, 0, 1], Xe);
    let He = Ke([1, 0, 0]), Ze = Ke([0, 1, 0]), ke = re([Oe[0], Oe[1], 0], Ke([-Oe[0], -Oe[1], 0]));
    const Ae = de(ke, X[0]);
    ke = re(ke, X[0], -Ae);
    const Le = f.contours[0]?.length && !f.expression ? f.contours.flat() : void 0, Fe = (Ee) => re(re(ke, He, Ee[0]), Ze, Ee[1]), Je = be ?? f.ring?.outer ?? (Le ? Math.max(...Le.map((Ee) => x(Fe(Ee)))) : void 0), it = (Ee, Te, tt, rt, Qe) => `affine([${[0, 1, 2].flatMap((wt) => [Te[wt], tt[wt], rt[wt], Ee[wt]]).map((wt) => wr(Math.abs(wt) < 1e-15 ? 0 : wt)).join(", ")}], ${Qe})`, Yt = (Ee) => {
      const Te = I(C(Ee, Math.abs(Ee[0]) < 0.9 ? [1, 0, 0] : [0, 1, 0]));
      return [Te, C(Ee, Te)];
    }, en = _.map((Ee, Te) => [Te ? 0 : Ae, x(Ee) + (Te === _.length - 1 ? Ae : 0)]), Ao = _.map(() => 0), Nr = _.map(() => []), vn = [], Tr = [], Dn = 4 * ((Je ?? 0) + Math.abs(Ae) + _.reduce((Ee, Te) => Ee + x(Te), 0)), _r = be === void 0 ? D(f) : `circle2d(${Me(be)}, ${ot.defaultSegments})`;
    Tr.push({ x: He, y: Ze, at: ke });
    for (let Ee = 1; Ee < _.length; Ee++) {
      const Te = X[Ee - 1], tt = X[Ee], rt = Math.acos(Math.max(-1, Math.min(1, de(Te, tt)))), Qe = Tr[Ee - 1];
      if (Tr.push({ x: je(Qe.x, Te, tt), y: je(Qe.y, Te, tt), at: je(Qe.at, Te, tt) }), rt < 1e-9)
        continue;
      if (Math.PI - rt < 0.02)
        return b("sweep rail that turns back on itself");
      if (Je === void 0)
        return b("sweep of a combined profile round a corner");
      const wt = I(re(tt, Te, -de(Te, tt))), Tt = wt.map((xt) => -xt), Wt = C(Tt, Te), fr = (xt) => `affine2d(${[de(Qe.x, Tt), de(Qe.y, Tt), xt + de(Qe.at, Tt), de(Qe.x, Wt), de(Qe.y, Wt), de(Qe.at, Wt)].map((tn) => wr(Math.abs(tn) < 1e-15 ? 0 : tn)).join(", ")}, ${_r})`, Yn = be !== void 0;
      if (F > 0 && rt >= 0.08) {
        F <= (Yn ? be : Le ? Math.max(...Le.map((tn) => de(re(re(Qe.at, Qe.x, tn[0]), Qe.y, tn[1]), wt))) : Je) && S(p("The kernelCAD bend radius must be larger than the pipe"));
        const xt = F * Math.tan(rt / 2);
        Ao[Ee - 1] += xt, Ao[Ee] += xt, en[Ee - 1][1] -= xt, en[Ee][0] += xt, vn.push(it(re(re(v[Ee], Te, -xt), wt, F), Tt, Te, Wt, `revolve(${Yn ? `move2d(${Me(F)}, 0, ${_r})` : fr(F)}, ${Me(rt * 180 / Math.PI)}, ${$e(rt)})`));
      } else if (A.transitionMode === "round" && rt >= Ie) {
        if (!Le && be === void 0 && !f.ring)
          return M();
        (Yn || !Le || Le.some((xt) => de(re(re(Qe.at, Qe.x, xt[0]), Qe.y, xt[1]), Tt) > 1e-9)) && vn.push(it(v[Ee], Tt, Te, Wt, `revolve(intersect2d(${Yn ? _r : fr(0)}, move2d(${Me(Dn / 2)}, 0, rectangle2d(${Me(Dn)}, ${Me(2 * Dn)}, true))), ${Me(rt * 180 / Math.PI)}, ${$e(rt)})`));
      } else {
        const xt = I(re(Te, tt)), tn = Je * Math.tan(rt / 2) + Je / 10, Pr = (dr) => {
          const [Bc, zc] = Yt(dr);
          return it(re(v[Ee], dr, Dn / 2), Bc, zc, dr, `box(${Me(Dn)}, ${Me(Dn)}, ${Me(Dn)})`);
        };
        en[Ee - 1][1] += tn, en[Ee][0] -= tn, Nr[Ee - 1].push(Pr(xt)), Nr[Ee].push(Pr(xt.map((dr) => -dr)));
      }
    }
    return _.some((Ee, Te) => Ao[Te] > x(Ee) + 1e-9) && S(p("A leg of the kernelCAD rail is too short for its bends")), _.forEach((Ee, Te) => {
      const [tt, rt] = en[Te], Qe = rt - tt;
      if (Qe < 1e-9)
        return;
      const { x: wt, y: Tt, at: Wt } = Tr[Te], fr = C(wt, Tt), Yn = de(fr, X[Te]) > 0, xt = be !== void 0 ? (() => {
        const [tn, Pr] = Yt(X[Te]);
        return it(re(v[Te], X[Te], (tt + rt) / 2), tn, Pr, X[Te], `cylinder(${Me(be)}, ${Me(Qe)})`);
      })() : it(re(re(v[Te], Wt), X[Te], Yn ? tt : rt), wt, Tt, fr, `extrudeProfile(${Me(Qe)}, ${_r})`);
      vn.push(Nr[Te].length ? `subtract(${xt}, ${Nr[Te].join(", ")})` : xt);
    }), le(vn.length === 1 ? vn[0] : `union(${vn.join(", ")})`, void 0, vn.length === 1 ? void 0 : { kind: "union", items: vn });
  }
  const Ue = { xy: [0, 0, 1], xz: [0, 1, 0], yz: [1, 0, 0] };
  function Ge(f, u) {
    if (typeof f == "string" && Ue[f])
      return { normal: Ue[f], origin: [0, 0, 0] };
    if (E(f) && typeof f.plane == "string" && Ue[f.plane] && Object.keys(f).every((A) => A === "plane" || A === "offset")) {
      const A = Ue[f.plane], M = j(f.offset ?? 0);
      return { normal: A, origin: A.map((re) => re * M) };
    }
    if (u === "mirror" && E(f) && f.normal !== void 0 && Object.keys(f).every((A) => A === "normal" || A === "origin")) {
      const A = Y(f.normal);
      return Math.hypot(...A) < 1e-12 && S(p("Transform axis must be nonzero")), { normal: A, origin: Y(f.origin) };
    }
    return b(`${u} plane`);
  }
  const _e = (f, { normal: u, origin: A }) => A.every((M) => M === 0) ? `mirror(${st(u)}, ${f.source})` : `move(${st(A)}, mirror(${st(u)}, move(${st(A.map((M) => -M))}, ${f.source})))`, qe = (f, u, A, M) => f.expression ? new ct([], void 0, A(f.expression)) : new ct(f.contours.map((re) => {
    const de = re.map(u), x = z.get(re);
    return x && z.set(de, x), de;
  }), f.circle && M?.(f.circle));
  function bt(f, u, A, M) {
    const re = ue(A, M === "extrude" ? ["twistAngle", "taperDeg", "symmetric", "faceLabels"] : ["twistAngle", "faceLabels"], M), de = j(re.twistAngle ?? 0), x = j(re.taperDeg ?? 0), I = re.symmetric === !0;
    if (u <= 0 && S(p("Expected a positive kernelCAD extrusion depth")), (de !== 0 || I) && x !== 0 || de !== 0 && I)
      return b(`${M} with two of twistAngle, taperDeg and symmetric`);
    let C;
    if (x !== 0) {
      Math.abs(x) >= 90 && S(p("Expected a kernelCAD taper between -90 and 90 degrees"));
      const F = u * Math.tan(x * Math.PI / 180);
      if (f.circle) {
        const _ = f.circle.r - F;
        _ <= 0 && S(p("The kernelCAD taper closes the profile")), C = `move(${st([f.circle.cx, f.circle.cy, u / 2])}, frustum(${Me(f.circle.r)}, ${Me(_)}, ${Me(u)}))`;
      } else {
        if (f.expression || f.contours.length !== 1 || f.contours[0].length > 256)
          return b(`${M} taperDeg of a profile with holes`);
        const _ = pf(f.contours[0], F);
        if (!_)
          return S(p("The kernelCAD taper closes the profile"));
        C = `loft([[${f.contours[0].map((X) => st([X[0], X[1], 0])).join(", ")}], [${_.map((X) => st([X[0], X[1], u])).join(", ")}]])`;
      }
    } else
      C = de === 0 ? `extrudeProfile(${Me(u)}, ${D(f)})` : `extrudeProfile(${Me(u)}, ${D(f)}, ${Me(de)}, ${Math.min(4096, Math.max(1, Math.ceil(Math.abs(de))))})`;
    const v = le(I ? `move(${st([0, 0, -u / 2])}, ${C})` : C);
    for (const { name: F, from: _, to: X } of f.labels) {
      const oe = (se, fe) => [0, 1].map((be) => se(_[be], X[be]) + fe);
      y.push({ origin: v.source, name: F, edges: { within: { min: [...oe(Math.min, -1e-3), -1e-3], max: [...oe(Math.max, 1e-3), u + 1e-3] } } });
    }
    return gt(v.source, re.faceLabels), v;
  }
  function gt(f, u) {
    if (u !== void 0) {
      if (!E(u))
        return b("faceLabels");
      for (const [A, M] of Object.entries(u))
        y.push({ origin: f, name: A, face: Lt(M, "faceLabels") });
    }
  }
  function nt(f, u) {
    if (Tn.test(f.source))
      return b(`${u} after a fillet, chamfer, shell or draft`);
    let A;
    try {
      A = cn({ version: kr, language: "brickwright-cad-script", parameters: {}, source: Gr(f.source) }).shape;
    } catch {
      return b(`${u} of a part over the CAD Script limits`);
    }
    const M = To(A);
    return [...M.min, ...M.max].some((re) => re === void 0) ? b(`${u} of a cut or intersected solid whose bounds are not certain`) : { min: M.min, max: M.max };
  }
  const qt = { top: [2, 1, 0, 1], bottom: [2, -1, 0, 1], front: [1, -1, 0, 2], back: [1, 1, 0, 2], left: [0, -1, 1, 2], right: [0, 1, 1, 2] }, Kt = (f, u, A, M) => M ? !1 : n.features ? !0 : b(typeof A == "string" && A in qt ? `shape.${u} on a solid other than a box or cylinder` : `${u} face ${typeof A == "string" ? A : "selector"}`);
  function Mn(f, u) {
    if (typeof u != "string" || !f.frame)
      return;
    const A = y.filter((F) => F.name === u && F.face && fc(f.source, F.origin, c)), M = A.length === 1 ? A[0].face : void 0, re = M && "side" in M ? M.side : u, de = qt[re];
    if (!de)
      return;
    const [x, I, C, v] = de;
    return { frame: f.frame, n: x, sign: I, ua: C, va: v };
  }
  const Or = (f, u, A) => f === 2 ? u > 0 ? A : `axisRotate([1, 0, 0], 180, ${A})` : f === 1 ? `axisRotate([1, 0, 0], ${u > 0 ? -90 : 90}, ${A})` : u > 0 ? `axisRotate([1, 1, 1], 120, ${A})` : `axisRotate([0, 0, 1], 90, axisRotate([1, 0, 0], -90, ${A}))`, $n = (f, u, A, M) => Array.from({ length: M }, (re, de) => [f + A * Math.cos(2 * Math.PI * de / M), u + A * Math.sin(2 * Math.PI * de / M)]), Dc = { X: [1, 0, 0], Y: [0, 1, 0], Z: [0, 0, 1] }, Vn = (f, u) => {
    if (typeof f == "string") {
      const M = /^([+-]?)([xyz])$/i.exec(f);
      return M ? Dc[M[2].toUpperCase()].map((re) => M[1] === "-" ? -re : re) : b(`${u} ${f}`);
    }
    const A = Y(f);
    return Math.hypot(...A) < 1e-12 && S(p("Transform axis must be nonzero")), A;
  }, zs = (f) => {
    const u = ["atX", "atY", "atZ"].map((A) => f[A] === void 0 ? void 0 : j(f[A]));
    return u.some((A) => A !== void 0) ? { at: u } : {};
  }, ur = (f, u) => f[u] === void 0 ? {} : { [u]: j(f[u]) }, Nc = { PLANE: "plane", CYLINDER: "cylinder", CYLINDRE: "cylinder", CONE: "cone", SPHERE: "sphere", TORUS: "torus" };
  function Lt(f, u) {
    if (f instanceof At)
      return f.target !== "face" && f.target !== "any" ? b(`${u} face by a query for ${f.target}s`) : { query: f.ast };
    if (typeof f == "string") {
      if (f in qt)
        return { side: f };
      const x = /^@kc\[([^/\]]+)\/(?:face|edge)\/([^/\]]+)\]$/.exec(f), I = /^([A-Za-z][\w-]*)\.(.+)$/.exec(f);
      return x ? { label: x[2], ...x[1] === "base" ? {} : { owner: x[1] } } : I ? { label: I[2], owner: I[1] } : /^[\w-]+$/.test(f) ? { label: f } : b(`${u} at the named face '${f}'`);
    }
    const A = E(f) ? ue(f, ["atX", "atY", "atZ", "containsPoint", "byNormal", "parallelTo", "parallel", "extreme", "minArea", "maxArea", "ofSurfaceType", "tolerance"], `${u} face`) : b(`${u} face`), M = A.parallelTo ?? A.parallel, re = { XY: [0, 0, 1], XZ: [0, 1, 0], YZ: [1, 0, 0] }, de = A.ofSurfaceType === void 0 ? void 0 : Nc[String(A.ofSurfaceType)] ?? b(`${u} face of type ${String(A.ofSurfaceType)}`);
    return {
      ...zs(A),
      ...A.containsPoint === void 0 ? {} : { contains: Y(A.containsPoint) },
      ...A.byNormal === void 0 ? {} : { normal: Vn(A.byNormal, `${u} face normal`) },
      ...M === void 0 ? {} : { parallel: typeof M == "string" && re[M] || Vn(M, `${u} face`) },
      ...A.extreme === void 0 ? {} : { extreme: Vn(A.extreme, `${u} face`) },
      ...ur(A, "minArea"),
      ...ur(A, "maxArea"),
      ...ur(A, "tolerance"),
      ...de ? { surface: de } : {}
    };
  }
  const Tc = { LINE: "line", CIRCLE: "circle", ELLIPSE: "ellipse" };
  function bo(f, u, A) {
    if (f === void 0)
      return { all: !0 };
    if (f instanceof At)
      return f.target === "edge" ? { query: f.ast } : { faces: [Lt(f, u)] };
    if (f instanceof Hi)
      return A && f.shape.source === A.source ? f.edges : b(`${u} edges selected on another shape`);
    if (typeof f == "string")
      return { faces: [Lt(f, u)] };
    if (!E(f))
      return b(`${u} edges chosen by a query object or an earlier selection`);
    if ("face" in f)
      return ue(f, ["face"], `${u} edges`), { faces: (Array.isArray(f.face) ? f.face : [f.face]).map((v) => Lt(v, u)) };
    const M = ue(f, ["atX", "atY", "atZ", "near", "within", "parallel", "parallelTo", "perpendicular", "perpendicularTo", "convex", "concave", "ofCurveType", "tolerance", "angleTolerance", "ofFace"], `${u} edges`), re = M.parallel ?? M.parallelTo, de = M.perpendicular ?? M.perpendicularTo, x = M.ofCurveType === void 0 ? void 0 : Tc[String(M.ofCurveType)] ?? b(`${u} edges of type ${String(M.ofCurveType)}`);
    for (const v of ["convex", "concave"])
      if (M[v] !== void 0 && typeof M[v] != "boolean")
        return b(`${u} edges option ${v}`);
    const I = M.convex !== void 0 ? M.convex : M.concave !== void 0 ? !M.concave : void 0;
    if (M.convex !== void 0 && M.concave !== void 0 && M.convex === M.concave)
      return b(`${u} edges both convex and concave`);
    let C;
    if (M.within !== void 0) {
      const v = ue(M.within, ["min", "max", "xMin", "xMax", "yMin", "yMax", "zMin", "zMax"], `${u} edges within`), F = (_, X) => v[_] !== void 0 ? Y(v[_]) : ["x", "y", "z"].map((oe) => v[oe + X] === void 0 ? void 0 : j(v[oe + X]));
      C = { min: F("min", "Min"), max: F("max", "Max") };
    }
    return {
      ...zs(M),
      ...re === void 0 ? {} : { parallel: Vn(re, `${u} edges along`) },
      ...de === void 0 ? {} : { perpendicular: Vn(de, `${u} edges across`) },
      ...I === void 0 ? {} : { convex: I },
      ...x ? { curve: x } : {},
      ...ur(M, "tolerance"),
      ...ur(M, "angleTolerance"),
      ...C ? { within: C } : {},
      ...M.ofFace === void 0 ? {} : { ofFace: Lt(M.ofFace, u) }
    };
  }
  function _c(f, u, A) {
    const M = `shape.${u}`, re = e.slice(0, s).split(`
`).length, de = (C) => {
      const v = j(C);
      return v >= 0.01 && v <= 1e4 || S(p("Fillet and chamfer sizes must be between 0.01 and 10000 mm")), v;
    };
    if (u === "draft") {
      const C = ue(A[1], ["face", "neutralPlane", "pullDir"], M), v = j(A[0]);
      if (Math.abs(v) >= 0.01 && Math.abs(v) <= 89 || S(p("The draft angle must be between 0.01 and 89 degrees, or negative to tilt the other way")), C.face === void 0)
        return b(`${M} without a face`);
      c.push({ operation: u, source: f.source, line: re, draft: { angle: v, faces: (Array.isArray(C.face) ? C.face : [C.face]).map((F) => Lt(F, M)), ...C.neutralPlane === void 0 ? {} : { neutral: Lt(C.neutralPlane, M) }, ...C.pullDir === void 0 ? {} : { pull: Vn(C.pullDir, `${M} pull direction`) } } });
    } else if (u === "shell") {
      const C = ue(A[1], ["face", "direction", "closed"], M);
      if (C.direction !== void 0 && C.direction !== "inward" && C.direction !== "outward")
        return b(`${M} direction ${String(C.direction)}`);
      if (C.face === void 0 != (C.closed === !0))
        return b(`${M} without an open face`);
      c.push({ operation: u, source: f.source, wall: de(A[0]), open: C.face === void 0 ? [] : (Array.isArray(C.face) ? C.face : [C.face]).map((v) => Lt(v, M)), ...C.direction === "outward" ? { outward: !0 } : {}, line: re });
    } else if (Array.isArray(A[0])) {
      const C = u === "fillet" ? "radius" : "distance";
      A[0].length || S(p("Expected a bounded kernelCAD array")), c.push({ operation: u, source: f.source, line: re, groups: A[0].map((v) => {
        const F = ue(v, ["edges", C], `${M} group`);
        return { size: de(F[C]), edges: bo(F.edges, M, f) };
      }) });
    } else {
      if (E(A[0]) || u === "fillet" && A.length > 2)
        return b(`${M} with a radius that changes along the edge`);
      let C;
      if (A[2] !== void 0) {
        const v = ue(A[2], ["distance2", "angleDeg", "face"], M);
        if (v.distance2 === void 0 == (v.angleDeg === void 0))
          return b(`${M} without one second leg`);
        const F = v.face ?? (typeof A[1] == "string" ? A[1] : E(A[1]) && Object.keys(A[1]).length === 1 ? A[1].face : void 0);
        if (F === void 0 || Array.isArray(F))
          return b(`${M} with two legs and no face to measure on`);
        C = { ...v.distance2 !== void 0 ? { distance2: de(v.distance2) } : { angle: j(v.angleDeg) }, on: Lt(F, M) };
      }
      c.push({ operation: u, source: f.source, line: re, groups: [{ size: de(A[0]), edges: bo(A[1], M, f) }], ...C ? { leg: C } : {} });
    }
    c.length > 64 && S(p("kernelCAD array limit exceeded"), void 0, "resource-limit");
    const x = c.at(-1).groups, I = u !== "shell" && u !== "draft" && x?.length === 1 && ("all" in x[0].edges || Object.keys(x[0].edges).every((C) => ["parallel", "convex", "tolerance", "angleTolerance"].includes(C)));
    return le(Po(c.length - 1), f.color, void 0, I ? f.frame : void 0);
  }
  function Us(f, u) {
    return c.push({ operation: u.pad ? "pad" : "cut", source: f.source, line: e.slice(0, s).split(`
`).length, place: u }), c.length > 64 && S(p("kernelCAD array limit exceeded"), void 0, "resource-limit"), le(Po(c.length - 1), f.color, void 0, u.pad ? void 0 : f.frame);
  }
  const kn = (f) => f instanceof At ? f : b("query argument");
  function wo(f, u, A) {
    const M = (x) => typeof x == "string" ? x : b(`query ${f} argument`), re = (x) => new At("any", x), de = (x) => x === void 0 ? {} : { kind: Ji.find((I) => I === x) ?? b("query kind") };
    if (A) {
      if (f === "asLenient")
        return new At(A.target, A.ast, !0);
      if (f === "toString")
        return Sf(A);
      if (f === "toJSON")
        return W({ _kind: "kc.query", target: A.target, ast: A.ast, ...A.lenient ? { lenient: !0 } : {} });
      if (f === "nth")
        return new At(A.target, { op: "nthElement", query: A.ast, index: j(u[0]) }, A.lenient);
      const x = kn(u[0]).ast;
      return new At(A.target, f === "minus" ? { op: "subtraction", a: A.ast, b: x } : { op: f === "and" ? "intersection" : "union", queries: [A.ast, x] }, A.lenient);
    }
    if (Ji.some((x) => x === f))
      return vf(f, u.map(kn));
    switch (f) {
      case "nothing":
        return re({ op: "nothing" });
      case "everything": {
        const x = de(u[0]).kind;
        return x ? new At(x, { op: "everything", kind: x }) : b("query kind");
      }
      case "createdBy":
      case "newSince":
      case "derivedFrom":
        return re({ op: f, id: M(u[0]), ...de(u[1]) });
      case "ownedByPart":
        return re({ op: f, query: kn(u[0]).ast });
      case "ownerPart":
        return new At("part", { op: f, query: kn(u[0]).ast });
      case "union":
      case "intersection": {
        const x = u.map(kn);
        return x.length ? new At(x[0].target, { op: f, queries: x.map((I) => I.ast) }) : b(`query ${f} of nothing`);
      }
      case "subtraction": {
        const [x, I] = [kn(u[0]), kn(u[1])];
        return new At(x.target, { op: f, a: x.ast, b: I.ast });
      }
      case "containsPoint":
        return re({ op: f, query: { op: "nothing" }, point: Y(u[0]) });
      case "closestTo":
        return re({ op: f, query: { op: "nothing" }, point: Y(u[0]), ...u[1] === void 0 ? {} : { k: j(u[1]) } });
      case "geometryType":
        return re({ op: f, query: { op: "nothing" }, geomType: M(u[0]) });
      case "withLabel":
        return re({ op: f, query: { op: "nothing" }, label: M(u[0]) });
      case "withFeatureName":
        return re({ op: f, query: { op: "nothing" }, name: M(u[0]) });
      case "nthElement": {
        const x = kn(u[0]);
        return new At(x.target, { op: f, query: x.ast, index: j(u[1]) });
      }
      case "fromString":
        return re({ op: f, ref: M(u[0]) });
      default:
        return b(`query ${f}`);
    }
  }
  const Dr = (f) => f instanceof At ? Dr(wo("toJSON", [], f)) : Array.isArray(f) ? f.map(Dr) : E(f) ? Object.fromEntries(Object.entries(f).map(([u, A]) => [u, Dr(A)])) : f == null || ["number", "string", "boolean"].includes(typeof f) ? f : b("JSON.stringify of a shape"), Js = /* @__PURE__ */ new Map();
  function Pc(f) {
    const u = ue(f[1], ["thickness", "kFactor", "faceLabels"], "sheetMetal");
    if (!(f[0] instanceof ct))
      return b("sheetMetal of something other than a closed profile");
    const A = j(u.kFactor);
    A >= 0 && A <= 1 || S(p("The K-factor must be between 0 (inside) and 1 (outside)."));
    const M = bt(f[0], j(u.thickness), void 0, "sheetMetal");
    return Js.set(M.source, A), M;
  }
  function Rc(f, u) {
    const A = e.slice(0, s).split(`
`).length;
    if (!E(u[0]) || Object.keys(u[0]).length !== 1 || u[0].atX === void 0 && u[0].atY === void 0)
      return b("shape.bend at something other than { atX } or { atY }");
    const M = u[0].atX !== void 0 ? "x" : "y", re = j(u[0].atX ?? u[0].atY), de = j(u[1]), x = j(u[2]);
    let I = f.source, C = !0;
    for (let F = Tn.exec(I); F; F = Tn.exec(I)) {
      const _ = c[Number(F[1])];
      _.bend && (C = !1), I = _.source;
    }
    const v = [...Js].filter(([F]) => I.includes(F));
    return v.length !== 1 ? b("shape.bend of something other than one sheetMetal() blank") : (c.push({ operation: "bend", source: f.source, line: A, bend: { axis: M, at: re, angle: de, radius: x, kFactor: v[0][1], first: C } }), c.length > 64 && S(p("kernelCAD array limit exceeded"), void 0, "resource-limit"), le(Po(c.length - 1), f.color));
  }
  function pt(f, u) {
    ++r > ot.callDepth && S(p("kernelCAD call depth exceeded"), void 0, "resource-limit");
    try {
      if (f instanceof br) {
        const x = new Sn(f.scope);
        if (f.node.id && x.values.set(f.node.id.name, f), f.node.params.forEach((C, v) => {
          C.type === "RestElement" ? G(C.argument, u.slice(v), x) : G(C, u[v], x);
        }), f.node.body.type !== "BlockStatement")
          return K(f.node.body, x);
        const I = ae(f.node.body.body, x);
        return I instanceof Uo ? I.value : void 0;
      }
      if (!(f instanceof lt))
        return b("call target");
      const A = f.path, M = f.receiver;
      if (A.startsWith("Math.")) {
        const I = { sin: Math.sin, cos: Math.cos, tan: Math.tan, asin: Math.asin, acos: Math.acos, atan: Math.atan, atan2: Math.atan2, sqrt: Math.sqrt, cbrt: Math.cbrt, abs: Math.abs, floor: Math.floor, ceil: Math.ceil, round: Math.round, trunc: Math.trunc, sign: Math.sign, min: Math.min, max: Math.max, pow: Math.pow, hypot: Math.hypot, exp: Math.exp, log: Math.log, log2: Math.log2, log10: Math.log10, sinh: Math.sinh, cosh: Math.cosh, tanh: Math.tanh }[A.slice(5)];
        if (!I)
          return b(A);
        if ((A === "Math.min" || A === "Math.max") && u.some((C) => C instanceof _n)) {
          const C = u.filter((X) => !(X instanceof _n)).map(Z), v = u.filter((X) => X instanceof _n), F = A === "Math.min", _ = F ? Math.min(...C) : Math.max(...C);
          return C.length && v.every((X) => F ? X.lower >= _ : X.upper <= _) ? _ : new _n(F ? Math.min(_, ...v.map((X) => X.lower)) : Math.max(_, ...v.map((X) => X.lower)), F ? Math.min(_, ...v.map((X) => X.upper)) : Math.max(_, ...v.map((X) => X.upper)));
        }
        return I(...u.map(Z));
      }
      if (A.startsWith("q."))
        return wo(A.slice(2), u);
      if (A.startsWith("Query."))
        return wo(A.slice(6), u, M);
      switch (A) {
        case "JSON.stringify":
          return u.length !== 1 ? b("JSON.stringify options") : JSON.stringify(Dr(u[0]));
        case "JSON.parse": {
          if (u.length !== 1 || typeof u[0] != "string")
            return b("JSON.parse options");
          let x;
          try {
            x = JSON.parse(u[0]);
          } catch {
            return S(p("kernelCAD source threw an error"));
          }
          return W(x);
        }
        case "spring": {
          const x = ue(u[0], ["length", "coilRadius", "wireRadius", "turns", "axis", "endStyle", "pointsPerTurn"], "spring"), [I, C, v, F] = ["length", "coilRadius", "wireRadius", "turns"].map((He) => j(x[He])), _ = x.axis ?? "Z", X = I / F;
          if (I > 0 && v > 0 && F > 0 && C > v || S(p("Expected a kernelCAD spring with positive sizes and a wire thinner than its coil")), x.endStyle !== void 0 && x.endStyle !== "open" || !["X", "Y", "Z"].includes(_))
            return b("spring option endStyle or axis");
          const oe = Math.atan(X / (2 * Math.PI * C));
          if (X * Math.cos(oe) <= 2 * v)
            return b("spring whose coils touch");
          const se = Math.ceil(F * 3 - 1e-9), fe = F / se, be = Math.max(2, Math.ceil(fe * 24 - 1e-9)), pe = (He) => Math.sqrt(He / Math.sin(He)), $e = pe(2 * Math.PI * fe / be), Ie = v * pe(Math.PI / 10);
          if (se > 400)
            return b("spring with more than 133 turns");
          const je = Array.from({ length: 20 }, (He, Ze) => {
            const ke = 2 * Math.PI * Ze / 20, Ae = C + Ie * Math.cos(ke), Le = -Ie * Math.sin(ke) * Math.sin(oe), Fe = Ie * Math.sin(ke) * Math.cos(oe);
            return [Math.hypot(Ae, Le) * $e - C, Fe - X * Math.atan2(Le, Ae) / (2 * Math.PI)];
          }), Oe = me(je, { radius: C, pitch: X, turns: fe, start: 0 }, 10), Xe = Array.from({ length: se }, (He, Ze) => Ze ? `move([0, 0, ${wr(Ze * fe * X)}], axisRotate([0, 0, 1], ${wr(Ze * fe * 360)}, ${Oe}))` : Oe), Ke = Xe.length === 1 ? Oe : `union(${Xe.join(", ")})`;
          return le(_ === "Z" ? Ke : _ === "X" ? `axisRotate([0, 1, 0], 90, ${Ke})` : `axisRotate([1, 0, 0], -90, ${Ke})`);
        }
        case "selectEdges": {
          if (!n.features)
            return b("selectEdges");
          const x = ce(u[0]);
          return new Hi(x, bo(u[1], "selectEdges", x));
        }
        case "Array": {
          if (u.length !== 1 || typeof u[0] != "number")
            return ie([...u]);
          const x = u[0];
          return (!Number.isInteger(x) || x < 0 || x > ot.arrayItems) && S(p("kernelCAD array limit exceeded"), void 0, "resource-limit"), Array.from({ length: x }, () => {
          });
        }
        case "Number":
          return Number(u[0]);
        case "String":
          return String(u[0]);
        case "Number.isFinite":
          return typeof u[0] == "number" && Number.isFinite(u[0]);
        case "Array.isArray":
          return Array.isArray(u[0]);
        case "Array.from": {
          const x = u[0];
          if (!E(x) || typeof x.length != "number")
            return b("Array.from source");
          const I = j(x.length);
          return (I < 0 || I > ot.arrayItems) && S(p("kernelCAD array limit exceeded"), void 0, "resource-limit"), Array.from({ length: I }, (C, v) => u[1] === void 0 ? void 0 : pt(u[1], [void 0, v]));
        }
        case "Object.entries":
          return E(u[0]) ? Object.entries(u[0]).map(([x, I]) => [x, I]) : b("Object.entries source");
        case "Object.keys":
          return E(u[0]) ? Object.keys(u[0]) : b("Object.keys source");
        case "Object.values":
          return E(u[0]) ? Object.values(u[0]) : b("Object.values source");
        case "meta":
          if (!E(u[0]))
            return b("meta arguments");
          m = u[0];
          return;
        case "presets":
          return;
        case "param": {
          const x = u[0];
          if (typeof x != "string")
            return b("param name");
          const I = Object.hasOwn(t, x) ? t[x] : u[1];
          if (!["number", "string", "boolean"].includes(typeof I))
            return b("param default");
          const C = E(u[2]) ? u[2] : void 0;
          return typeof I == "number" && C && (typeof C.min == "number" && I < C.min || typeof C.max == "number" && I > C.max) && S(p`kernelCAD parameter “${x}” is outside its declared range`), g[x] = I, I;
        }
        case "params": {
          if (!E(u[0]))
            return b("params declaration");
          const x = J();
          for (const [I, C] of Object.entries(u[0])) {
            const v = Object.hasOwn(t, I) ? t[I] : E(C) ? C.default : C;
            if (!["number", "string", "boolean"].includes(typeof v))
              return b("params default");
            g[I] = v, x[I] = v;
          }
          return x;
        }
        case "Promise.all":
          return u[0];
        case "Promise.resolve":
          return u[0];
        case "assembly":
          return new yr(typeof u[0] == "string" ? u[0] : "model");
        case "box": {
          const [x, I, C] = u.slice(0, 3).map(j);
          (x === 0 || I === 0 || C === 0) && S(p("Expected nonzero kernelCAD box dimensions"));
          const v = u[4] === void 0 ? void 0 : ue(u[4], ["faceLabels"], "box").faceLabels, F = `box(${Me(Math.abs(x))}, ${Me(Math.abs(I))}, ${Me(Math.abs(C))})`, _ = [x, I, C], X = u[3] === !0 ? { min: _.map((se) => -Math.abs(se) / 2), max: _.map((se) => Math.abs(se) / 2) } : { min: _.map((se) => Math.min(0, se)), max: _.map((se) => Math.max(0, se)) }, oe = le(u[3] === !0 ? F : `move(${st([x / 2, I / 2, C / 2])}, ${F})`, void 0, void 0, X);
          return l.push(wf(X.min, X.max, oe.source)), gt(oe.source, v), oe;
        }
        case "cylinder": {
          const x = j(u[0]), I = j(u[1]);
          (x <= 0 || I <= 0) && S(p("Expected positive kernelCAD cylinder dimensions")), E(u[2]) && b("cylinder options in the segments argument");
          const C = u[3] === void 0 ? void 0 : ue(u[3], ["faceLabels"], "cylinder").faceLabels, v = le(`move([0, 0, ${Me(x / 2)}], cylinder(${Me(I)}, ${Me(x)}))`, void 0, void 0, { min: [-I, -I, 0], max: [I, I, x] });
          return gt(v.source, C), l.push({ origin: v.source, labels: [["top", x, 1], ["bottom", 0, -1]].map(([F, _, X]) => ({ owners: [], slot: `side:${F}`, patch: { kind: "plane", origin: [0, 0, _], normal: [0, 0, X] } })) }), v;
        }
        case "sphere": {
          const x = j(u[0]);
          return x <= 0 && S(p("Expected a positive kernelCAD sphere radius")), le(`sphere(${Me(x)}, ${ot.defaultSegments})`);
        }
        case "torus": {
          const x = j(u[0]), I = j(u[1]);
          return (x <= I || I <= 0) && S(p("Expected a kernelCAD torus with a positive tube inside its ring")), u[2] === void 0 ? le(`torus(${Me(x)}, ${Me(I)})`) : le(`revolve(${D(new ct([$n(x, 0, I, d(u[2]))]))}, 360)`);
        }
        case "extrudePolygon": {
          const x = q(u[0]).map((C) => Y(C, 2)), I = j(u[1]);
          return bt(new ct([x]), I, u[2], "extrudePolygon");
        }
        case "extrudeRect": {
          const [x, I, C] = u.slice(0, 3).map(j);
          return bt(new ct([], void 0, `rectangle2d(${Me(x)}, ${Me(I)}, true)`), C, u[3], "extrudeRect");
        }
        case "extrudeCircle": {
          const [x, I] = u.slice(0, 2).map(j);
          return bt(new ct([], void 0, `circle2d(${Me(x)}, ${ot.defaultSegments})`), I, u[2], "extrudeCircle");
        }
        case "sheetMetal":
          return Pc(u);
        case "path":
          return new zo();
        case "union": {
          const x = u.flat().map(ce);
          return x.length || S(p("Expected kernelCAD solid geometry")), x.length === 1 ? x[0] : pt(new lt("Shape.union", x[0]), x.slice(1));
        }
        case "dfmSpec":
        case "setCameraTarget":
        case "setCameraDistance":
        case "setRenderEnvironment":
        case "animationView":
          a.add(p`Ignored kernelCAD metadata ${A}()`);
          return;
        case "spurGear": {
          const x = ue(u[0], ["module", "teeth", "faceWidth", "bore", "backlash", "pressureAngle", "faceLabels"], "spurGear"), I = j(x.faceWidth), C = j(x.bore ?? 0), v = `spurGear2d(${Me(j(x.module))}, ${Me(j(x.teeth))}, ${Me(j(x.pressureAngle ?? 20))}, ${Me(j(x.backlash ?? 0.05 * j(x.module)))})`;
          return I > 0 || S(p("Expected a positive kernelCAD extrusion depth")), le(`extrudeProfile(${Me(I)}, ${C > 0 ? `subtract2d(${v}, circle2d(${Me(C / 2)}, ${ot.defaultSegments}))` : v})`);
        }
        case "sketch.text": {
          if (typeof u[0] != "string" || !u[0].trim())
            return b("sketch.text content");
          const x = ue(u[1], ["size", "align", "position", "rotation"], "sketch.text"), I = j(x.size), C = x.align === void 0 ? "left" : String(x.align), [v, F] = x.position === void 0 ? [0, 0] : Y(x.position, 2);
          return (I <= 0 || !["left", "center", "right"].includes(C)) && S(p("Invalid kernelCAD text size or alignment")), a.add(p("Text is drawn in CrispCAD’s own sans font; letter shapes and widths can differ from kernelCAD’s")), new ct([], void 0, `move2d(${Me(v)}, ${Me(F)}, rotate2d(${Me(j(x.rotation ?? 0))}, text2d(${JSON.stringify(u[0])}, ${Me(I)}, "sans", "${C}", "baseline", 1, 8)))`);
        }
        case "rib": {
          const x = ce(u[0]), I = q(u[1]).map((_) => Y(_, 2)), C = ue(u[2], ["thickness", "height", "startZ"], "rib"), v = j(C.startZ ?? 0);
          (I.length < 2 || !(j(C.thickness) > 0 && j(C.height) > 0)) && S(p("Invalid kernelCAD rib"));
          const F = gf(I, j(C.thickness));
          return F ? pt(new lt("Shape.union", x), [le(`move(${st([0, 0, v])}, extrudeProfile(${Me(j(C.height))}, ${D(new ct([F]))}))`)]) : b("rib with a bend too sharp to mitre");
        }
        // helix(): the rail points as the source builds them, remembered as a helix for sweep(rail, {spine:'helix'}).
        case "helix": {
          const x = ue(u[0], ["radius", "pitch", "turns", "axis", "pointsPerTurn", "startAngle"], "helix"), I = j(x.radius), C = j(x.pitch), v = j(x.turns), F = x.pointsPerTurn === void 0 ? 32 : j(x.pointsPerTurn), _ = x.startAngle === void 0 ? 0 : j(x.startAngle), X = x.axis === void 0 ? "Z" : String(x.axis);
          if (I > 0 && C > 0 && v > 0 && F >= 1 || S(p("Expected a kernelCAD helix with positive radius, pitch and turns")), X !== "Z")
            return b("helix axis other than Z");
          const oe = Math.round(v * F) + 1;
          if (oe > 4096)
            return b("helix with more than 4,096 rail points");
          const se = Array.from({ length: oe }, (fe, be) => {
            const pe = 2 * Math.PI * be / F + _;
            return [I * Math.cos(pe), I * Math.sin(pe), C * be / F];
          });
          return he.set(se, { radius: I, pitch: C, turns: v, start: _ }), se;
        }
        case "extrudeRoundedRect": {
          const [x, I, C, v] = u.slice(0, 4).map(j), F = ue(u[4], ["axis", "twistAngle", "faceLabels"], "extrudeRoundedRect"), _ = F.axis === void 0 ? "z" : F.axis;
          if (F.twistAngle !== void 0 && j(F.twistAngle) !== 0 && b("extrudeRoundedRect twistAngle"), _ !== "x" && _ !== "y" && _ !== "z")
            return b(`extrudeRoundedRect axis ${String(_)}`);
          (x <= 0 || I <= 0 || v <= 0 || C < 0) && S(p("Invalid kernelCAD rounded rectangle"));
          const X = Math.min(C, Math.min(x, I) / 2 * 0.9999), oe = X === 0 ? `extrudeProfile(${Me(v)}, rectangle2d(${Me(x)}, ${Me(I)}, true))` : `extrudeProfile(${Me(v)}, offset2d(${Me(X)}, 1, ${ot.defaultSegments}, rectangle2d(${Me(x - 2 * X)}, ${Me(I - 2 * X)}, true)))`;
          return le(_ === "z" ? oe : _ === "x" ? `axisRotate([1, 1, 1], 120, ${oe})` : `axisRotate([1, 0, 0], -90, ${oe})`);
        }
        // Mask prisms: a polygon extruded by the span between two bounds, then turned onto its view.
        case "prismSide":
        case "prismSideY":
        case "prismFront":
        case "prismPlan": {
          const x = q(u[0]).map((X) => Y(X, 2));
          x.length < 3 && S(p("kernelCAD path needs at least three points"));
          const I = A === "prismSide" ? u[1] === void 0 ? 1200 : j(u[1]) : 0, [C, v] = A === "prismSide" ? [-I, I] : [j(u[1]), j(u[2])];
          v - C > 0 || S(p("Expected a positive kernelCAD extrusion depth"));
          const F = le(`extrudeProfile(${Me(v - C)}, ${D(new ct([x]))})`);
          if (A === "prismPlan")
            return le(`move(${st([0, 0, C])}, ${F.source})`);
          const _ = ye(F, [1, 0, 0], 90);
          return le(A === "prismFront" ? `move(${st([C, 0, 0])}, ${ye(_, [0, 0, 1], 90).source})` : `move(${st([0, v, 0])}, ${_.source})`);
        }
        case "filletPolygon": {
          const x = q(u[0]).map((F) => Y(F, 2)), I = j(u[1]), C = ue(u[2], ["segments"], "filletPolygon"), v = C.segments === void 0 ? 8 : Math.max(1, Math.min(64, Math.round(j(C.segments))));
          return I < 0 && S(p("Invalid kernelCAD fillet radius")), xe(x, I, v);
        }
      }
      if (M instanceof zo) {
        const x = M.contours, I = () => {
          const C = x.at(-1);
          return C?.length || S(p("kernelCAD path needs moveTo first")), M.starts.at(-1).push(C.length - 1), C;
        };
        switch (A) {
          case "PathBuilder.moveTo":
            return x.push([[j(u[0]), j(u[1])]]), M.starts.push([]), M.tangent = void 0, M;
          case "PathBuilder.lineTo": {
            const C = I(), v = C.at(-1), F = [j(u[0]), j(u[1])];
            return Math.hypot(F[0] - v[0], F[1] - v[1]) > 1e-12 && (M.tangent = [F[0] - v[0], F[1] - v[1]]), C.push(F), M;
          }
          case "PathBuilder.threePointsArc": {
            const C = I(), v = C.at(-1), F = [j(u[0]), j(u[1])], _ = [j(u[2]), j(u[3])];
            C.push(...De(v, F, _));
            const X = [F[0] - v[0], F[1] - v[1]], oe = [_[0] - v[0], _[1] - v[1]], se = [F[0] - _[0], F[1] - _[1]], fe = Math.atan2(oe[0] * se[1] - oe[1] * se[0], oe[0] * se[0] + oe[1] * se[1]), be = Math.cos(fe), pe = Math.sin(fe);
            return M.tangent = [X[0] * be - X[1] * pe, X[0] * pe + X[1] * be], M;
          }
          case "PathBuilder.spline":
          case "PathBuilder.nurbsSegment":
          case "PathBuilder.smoothSpline": {
            const C = I(), v = C.at(-1), F = A.slice(12), _ = (se) => se === void 0 ? void 0 : Y(se, 2);
            let X, oe;
            if (F === "smoothSpline") {
              const se = ue(u[2], ["startTangent", "endTangent"], F), fe = [j(u[0]), j(u[1])], be = Math.hypot(fe[0] - v[0], fe[1] - v[1]) / 4, pe = (je) => {
                const Oe = Math.hypot(je[0], je[1]);
                return Oe > 1e-9 ? je.map((Xe) => Xe / Oe) : S(p("Transform axis must be nonzero"));
              }, $e = pe(_(se.startTangent) ?? M.tangent ?? [1, 0]), Ie = pe(_(se.endTangent) ?? [1, 0]);
              be < 1e-9 && S(p("A kernelCAD arc needs two different end points")), X = If(v, [v[0] + $e[0] * be, v[1] + $e[1] * be], [fe[0] - Ie[0] * be, fe[1] - Ie[1] * be], fe), oe = Ie;
            } else {
              const se = q(u[0]).map((pe) => Y(pe, 2)), fe = ue(u[1], F === "spline" ? ["startTangent", "endTangent", "tension"] : ["degree", "weights", "knots"], `path.${F}`);
              (!se.length || Math.hypot(se[0][0] - v[0], se[0][1] - v[1]) > 1e-6) && S(p("A kernelCAD spline must start where the path is")), se.length > 512 && S(p("kernelCAD array limit exceeded"), void 0, "resource-limit");
              const be = (pe) => pe === void 0 ? void 0 : q(pe).map(j);
              X = F === "spline" ? Ef(se, _(fe.startTangent), _(fe.endTangent)) : Cf(se, fe.degree === void 0 ? 3 : j(fe.degree), be(fe.weights), be(fe.knots));
            }
            return X ? (C.push(...jf(X)), M.tangent = oe, M) : b(`path.${F} with these points`);
          }
          case "PathBuilder.sagittaArc":
          case "PathBuilder.bulgeArc":
          case "PathBuilder.radiusArc":
          case "PathBuilder.tangentArc":
          case "PathBuilder.bezierTo":
          case "PathBuilder.quadraticTo":
          case "PathBuilder.ellipseArc": {
            const C = I(), v = C.at(-1), F = A.slice(12);
            let _;
            if (F === "bezierTo" || F === "quadraticTo")
              _ = uf([v, ...u.slice(0, F === "bezierTo" ? 3 : 2).map((X) => Y(X, 2))]);
            else {
              const X = [j(u[0]), j(u[1])];
              if (Math.hypot(X[0] - v[0], X[1] - v[1]) < 1e-9 && S(p("A kernelCAD arc needs two different end points")), F === "tangentArc")
                M.tangent || S(p("kernelCAD tangentArc needs a segment before it")), _ = lf(v, X, M.tangent);
              else if (F === "ellipseArc") {
                const oe = ue(u[4], ["rotationDeg", "largeArc", "clockwise"], "ellipseArc"), se = j(u[2]), fe = j(u[3]);
                (se <= 0 || fe <= 0) && S(p("Expected positive kernelCAD ellipse radii")), _ = df(v, X, se, fe, j(oe.rotationDeg ?? 0), oe.largeArc === !0, oe.clockwise === !0);
              } else
                _ = F === "sagittaArc" ? Os(v, X, j(u[2])) : F === "bulgeArc" ? af(v, X, j(u[2])) : cf(v, X, j(u[2]));
              if (!_)
                return S(p("The radius of a kernelCAD radiusArc is smaller than half its chord"));
            }
            return C.push(..._.points), M.tangent = _.tangent, M;
          }
          case "PathBuilder.ellipse": {
            const [C, v, F, _] = u.slice(0, 4).map(j), X = ue(u[4], ["rotationDeg"], "ellipse");
            return (F <= 0 || _ <= 0) && S(p("Expected positive kernelCAD ellipse radii")), new ct([ff(C, v, F, _, j(X.rotationDeg ?? 0), ot.defaultSegments)]);
          }
          case "PathBuilder.slot": {
            const C = ue(u[2], ["width", "centerDistance", "length", "angleDeg"], "slot"), v = j(C.width);
            C.length === void 0 == (C.centerDistance === void 0) && S(p("A kernelCAD slot takes either centerDistance or length"));
            const F = C.length === void 0 ? j(C.centerDistance) : j(C.length) - v;
            return v > 0 && F > 0 || S(p("Expected a kernelCAD slot longer than it is wide")), new ct([hf(j(u[0]), j(u[1]), v, F, j(C.angleDeg ?? 0))]);
          }
          case "PathBuilder.label": {
            const C = x.at(-1), v = M.starts.at(-1)?.at(-1), F = v === void 0 ? void 0 : C?.[v], _ = C?.at(-1);
            return typeof u[0] == "string" && F && _ && M.labels.push({ name: u[0], from: [...F], to: [..._] }), M;
          }
          case "PathBuilder.close": {
            const C = x.map((v, F) => {
              const _ = v.slice(), X = M.starts[F].slice();
              return _.length > 1 && Math.hypot(_[0][0] - _.at(-1)[0], _[0][1] - _.at(-1)[1]) < 1e-9 ? _.pop() : X.push(_.length - 1), _.length < 3 && S(p("kernelCAD path needs at least three points")), X.length < _.length && z.set(_, X), _;
            });
            return C.length || S(p("kernelCAD path needs moveTo first")), new ct(C, void 0, void 0, [...M.labels]);
          }
          case "PathBuilder.circle": {
            const [C, v, F] = u.slice(0, 3).map(j);
            return F <= 0 && S(p("Expected a positive kernelCAD circle radius")), new ct([$n(C, v, F, d(u[3]))], u[3] === void 0 ? { cx: C, cy: v, r: F } : void 0);
          }
        }
        return b(A.replace("PathBuilder.", "path."));
      }
      if (M instanceof ct) {
        switch (A) {
          // A sweep along an exact helix is a screw motion of the section (the source places it, then turns it
          // about Z while it rises pitch per turn). A transverse section (in XY, origin on the axis) is a twisted
          // extrusion; an axial one (x radial from the helix start point, y along the axis) is written as the
          // swept polyhedron, in pieces within the polyhedron limits.
          case "Sketch.sweep": {
            const x = ue(u[1], ["spine", "section", "bendRadius", "transitionMode", "frenet", "faceLabels"], "sweep"), I = Array.isArray(u[0]) ? he.get(u[0]) : void 0;
            if (x.spine !== "helix" || !I)
              return Re(M, u[0], x);
            const C = x.section === void 0 ? "axial" : String(x.section), v = I.pitch * I.turns, F = I.start * 180 / Math.PI;
            if (C === "transverse")
              return le(`axisRotate([0, 0, 1], ${Me(F)}, extrudeProfile(${Me(v)}, ${D(M)}, ${Me(360 * I.turns)}, ${Math.min(4096, Math.max(1, Math.ceil(I.turns * 360)))}))`);
            C !== "axial" && S(p("Expected a kernelCAD sweep section of axial or transverse"));
            const _ = M.ring ? [$n(0, 0, M.ring.outer, 10), $n(0, 0, M.ring.inner, 10)] : M.circle ? [$n(M.circle.cx, M.circle.cy, M.circle.r, 12)] : M.expression ? [] : M.contours;
            return !_.length || _.some((X) => X.length < 3 || X.length > 64) ? b("axial helix sweep of a profile with over 64 points or boolean expression") : le(we(_, I));
          }
          case "Sketch.extrude":
            return bt(M, j(u[0]), u[1], "extrude");
          case "Sketch.translate": {
            const x = j(u[0]), I = j(u[1]);
            return qe(M, (C) => [C[0] + x, C[1] + I], (C) => `move2d(${Me(x)}, ${Me(I)}, ${C})`, (C) => ({ ...C, cx: C.cx + x, cy: C.cy + I }));
          }
          case "Sketch.rotate": {
            const x = j(u[0]), [I, C] = u[1] === void 0 ? [0, 0] : Y(u[1], 2), v = Math.cos(x * Math.PI / 180), F = Math.sin(x * Math.PI / 180), _ = (X, oe) => [I + (X - I) * v - (oe - C) * F, C + (X - I) * F + (oe - C) * v];
            return qe(M, (X) => _(X[0], X[1]), (X) => `move2d(${Me(I)}, ${Me(C)}, rotate2d(${Me(x)}, move2d(${Me(-I)}, ${Me(-C)}, ${X})))`, (X) => {
              const [oe, se] = _(X.cx, X.cy);
              return { ...X, cx: oe, cy: se };
            });
          }
          case "Sketch.scale": {
            const x = j(u[0]), [I, C] = u[1] === void 0 ? [0, 0] : Y(u[1], 2);
            return x <= 0 && S(p("Expected a positive kernelCAD scale")), qe(M, (v) => [I + (v[0] - I) * x, C + (v[1] - C) * x], (v) => `move2d(${Me(I * (1 - x))}, ${Me(C * (1 - x))}, scale2d(${Me(x)}, ${Me(x)}, ${v}))`, (v) => ({ cx: I + (v.cx - I) * x, cy: C + (v.cy - C) * x, r: v.r * x }));
          }
          case "Sketch.reflect": {
            const x = typeof u[0] == "string" ? { axis: u[0], offset: 0 } : E(u[0]) ? u[0] : J(), I = x.axis, C = j(x.offset ?? 0);
            if (I !== "x" && I !== "y")
              return b("sketch.reflect axis");
            const v = I === "y";
            return qe(M, (F) => v ? [2 * C - F[0], F[1]] : [F[0], 2 * C - F[1]], (F) => `move2d(${v ? Me(2 * C) : 0}, ${v ? 0 : Me(2 * C)}, scale2d(${v ? -1 : 1}, ${v ? 1 : -1}, ${F}))`, (F) => v ? { ...F, cx: 2 * C - F.cx } : { ...F, cy: 2 * C - F.cy });
          }
          case "Sketch.offset": {
            const x = j(u[0]), I = ue(u[1], ["corners"], "offset"), C = I.corners === void 0 ? "round" : I.corners;
            if (C !== "round" && C !== "sharp")
              return b("offset corners");
            if (x === 0)
              return M;
            if (M.circle) {
              M.circle.r + x <= 0 && S(p("The kernelCAD offset leaves nothing of the profile"));
              const v = { ...M.circle, r: M.circle.r + x };
              return new ct([$n(v.cx, v.cy, v.r, ot.defaultSegments)], v);
            }
            return new ct([], void 0, `offset2d(${Me(x)}, ${C === "round" ? 1 : 0}, ${ot.defaultSegments}, ${D(M)})`);
          }
          case "Sketch.union":
          case "Sketch.subtract":
          case "Sketch.intersect": {
            const x = u.flat();
            if (!x.length || !x.every((_) => _ instanceof ct))
              return b(`${A.slice(7)} of something other than sketches`);
            const I = (_) => _.circle && Math.hypot(_.circle.cx, _.circle.cy) < 1e-9 ? _.circle.r : 0, [C, v] = [M, x[0]].map(I), F = A === "Sketch.subtract" && x.length === 1 && v > 0 && C > v ? { outer: C, inner: v } : void 0;
            return new ct([], void 0, `${A.slice(7)}2d(${[M, ...x].map(D).join(", ")})`, [], F);
          }
          case "Sketch.revolve": {
            const x = ue(u[0], ["angleDeg", "symmetric", "axis", "faceLabels"], "revolve"), I = x.angleDeg === void 0 ? 360 : j(x.angleDeg), C = `revolve(${D(M)}, ${Me(I)}, ${ot.defaultSegments})`;
            if (x.axis !== void 0) {
              const v = ue(x.axis, ["through", "direction"], "revolve axis"), [F, _] = Y(v.through ?? [0, 0], 2), X = Y(v.direction, 2), oe = Math.hypot(X[0], X[1]);
              if (I !== 360 || oe < 1e-12)
                return b("part turn about a given axis");
              const [se, fe] = [X[0] / oe, X[1] / oe];
              if (M.expression || !M.contours.length)
                return b("revolve of a combined profile about a given axis");
              const be = M.contours.flat().map(([$e, Ie]) => ($e - F) * fe - (Ie - _) * se), pe = Math.min(...be) < -1e-9 ? -1 : 1;
              return pe < 0 && Math.max(...be) > 1e-9 ? b("revolve of a profile that crosses its axis") : le(`affine([${[pe * fe, 0, se, F, -pe * se, 0, fe, _, 0, -pe, 0, 0].map(Me).join(", ")}], revolve(affine2d(${[pe * fe, -pe * se, -pe * (F * fe - _ * se), se, fe, -(F * se + _ * fe)].map(Me).join(", ")}, ${D(M)}), 360, ${ot.defaultSegments}))`);
            }
            return le(x.symmetric === !0 && I !== 360 ? `axisRotate([0, 0, 1], ${Me(-I / 2)}, ${C})` : C);
          }
          case "Sketch.loft": {
            const x = Array.isArray(u[0]) ? u[0] : [u[0]], I = ue(u[1], ["spacing", "planes", "ruled", "startPoint", "endPoint", "twistCenter"], "loft"), C = I.spacing === void 0 ? 10 : j(I.spacing), v = [M, ...x];
            if (v.length === 2 && I.planes === void 0 && I.startPoint === void 0 && I.endPoint === void 0 && v.every((ke) => ke instanceof ct && ke.ring)) {
              const [ke, Ae] = v.map((Fe) => Fe.ring), Le = (Fe, Je) => `frustum(${Me(Fe)}, ${Me(Je)}, ${Me(C)})`;
              return le(`move([0, 0, ${Me(C / 2)}], subtract(${Le(ke.outer, Ae.outer)}, ${Le(ke.inner, Ae.inner)}))`);
            }
            if (!v.every((ke) => ke instanceof ct && ke.contours.length === 1))
              return b("loft sections");
            let F = v.map(() => 0);
            const _ = I.twistCenter === void 0 ? [0, 0] : Y(I.twistCenter, 2), X = ([ke, Ae], Le) => {
              if (!Le)
                return [ke, Ae];
              const Fe = Le * Math.PI / 180, Je = Math.cos(Fe), it = Math.sin(Fe), Yt = ke - _[0], en = Ae - _[1];
              return [_[0] + Yt * Je - en * it, _[1] + Yt * it + en * Je];
            };
            let oe = "XY", se = v.map((ke, Ae) => [0, 0, Ae * C]);
            if (I.planes !== void 0) {
              const ke = q(I.planes).map((Ae) => !E(Ae) || !["XY", "YZ", "XZ"].includes(Ae.plane) || Object.keys(Ae).some((Le) => !["plane", "origin", "rotationDeg"].includes(Le)) ? b("loft plane options") : { plane: Ae.plane, origin: Ae.origin === void 0 ? [0, 0, 0] : Y(Ae.origin), turn: Ae.rotationDeg === void 0 ? 0 : j(Ae.rotationDeg) });
              if (ke.length === v.length ? F = ke.map((Ae) => Ae.turn) : ke.length === v.length - 1 && (F = [0, ...ke.map((Ae) => Ae.turn)]), new Set(ke.map((Ae) => Ae.plane)).size > 1)
                return b("loft through planes of different orientations");
              if (oe = ke[0]?.plane ?? "XY", ke.length === v.length)
                se = ke.map((Ae) => Ae.origin);
              else if (ke.length === v.length - 1)
                se = [[0, 0, 0], ...ke.map((Ae) => Ae.origin)];
              else
                return b("loft plane count");
            }
            const fe = (ke, Ae, [Le, Fe, Je]) => oe === "XY" ? [ke + Le, Ae + Fe, Je] : oe === "YZ" ? [ke + Fe, Ae + Je, Le] : [ke + Le, Ae + Je, -Fe], be = (ke) => oe === "XY" ? ke : oe === "YZ" ? `axisRotate([1, 1, 1], 120, ${ke})` : `axisRotate([1, 0, 0], 90, ${ke})`;
            let pe = v.map((ke, Ae) => ke.contours[0].map((Le) => {
              const [Fe, Je] = X(Le, F[Ae]);
              return fe(Fe, Je, se[Ae]);
            }));
            const $e = v.map((ke) => z.get(ke.contours[0]));
            let Ie = !1;
            const je = v.map((ke) => !!ke.circle);
            if ($e.some(Boolean) || je.some(Boolean) && !je.every(Boolean)) {
              const ke = pe.map((Ae, Le) => je[Le] ? [0] : $e[Le] ?? Ae.map((Fe, Je) => Je));
              if (ke.every((Ae) => Ae.length === ke[0].length))
                ke[0].length > 1 && (pe = ve(pe, ke), Ie = !0);
              else {
                const Ae = Ce(pe, ke);
                Ae && (pe = ve(Ae.rings, Ae.starts, Ae.at, pe.map((Le) => Le.length)), Ie = !0);
              }
            }
            const Oe = I.ruled !== !0 && v.length > 2, Xe = pe.map((ke) => ke[0][2]), Ke = Xe.every((ke, Ae) => Ae === 0 || ke > Xe[Ae - 1]) || Xe.every((ke, Ae) => Ae === 0 || ke < Xe[Ae - 1]);
            if (I.startPoint !== void 0 || I.endPoint !== void 0 || !Ke) {
              if (Oe)
                return b("smooth loft with point ends or sections out of order");
              const ke = [I.startPoint, I.endPoint].map((Ae) => {
                if (Ae === void 0)
                  return;
                const [Le, Fe, Je] = Y(Ae);
                return oe === "XY" ? [Le, Fe, Je] : oe === "YZ" ? [Fe, Je, Le] : [Le, Je, -Fe];
              });
              return le(be(Ne(pe, ke[0], ke[1])));
            }
            if (Ie)
              return le(be(`${Oe ? "smoothLoft" : "loft"}([${pe.map((ke) => `[${ke.map((Ae) => st(Ae)).join(", ")}]`).join(", ")}])`));
            if (new Set(pe.map((ke) => ke.length)).size !== 1) {
              const ke = Wi(pe);
              return ke ? (pe = ke.map((Ae) => Ae.map((Le) => [...Le])), le(be(`${Oe ? "smoothLoft" : "loft"}([${pe.map((Ae) => `[${Ae.map((Le) => st(Le)).join(", ")}]`).join(", ")}])`))) : b("loft sections with different point counts that the polar rule cannot match");
            }
            const He = pe.map((ke) => ke.map((Ae) => Ae.map((Le) => Number(Me(Le))))), Ze = JSON.stringify(Si(pe)) !== JSON.stringify(Si(He));
            return le(be(`${Oe ? "smoothLoft" : "loft"}([${pe.map((ke) => `[${ke.map((Ae) => Ze ? `[${Ae.map(wr).join(", ")}]` : st(Ae)).join(", ")}]`).join(", ")}], {pairing: "closest"})`));
          }
        }
        return b(A.replace("Sketch.", "sketch."));
      }
      if (M instanceof dn) {
        switch (A) {
          case "Shape.translate": {
            const x = Array.isArray(u[0]) ? Y(u[0]) : [0, 1, 2].map((I) => j(u[I] ?? 0));
            return le(`move(${st(x)}, ${M.source})`, M.color, void 0, M.frame && { min: M.frame.min.map((I, C) => I + x[C]), max: M.frame.max.map((I, C) => I + x[C]) });
          }
          case "Shape.rotate":
            return ye(M, Y(u[0]), te(u[1]), u[2]);
          case "Shape.rotateX":
            return ye(M, [1, 0, 0], te(u[0]), u[1]);
          case "Shape.rotateY":
            return ye(M, [0, 1, 0], te(u[0]), u[1]);
          case "Shape.rotateZ":
            return ye(M, [0, 0, 1], te(u[0]), u[1]);
          case "Shape.alongAxis": {
            const x = Y(u[0]), I = Math.hypot(...x);
            I < 1e-12 && S(p("Transform axis must be nonzero"));
            const [C, v, F] = x.map((_) => _ / I);
            return F > 1 - 1e-12 ? M : F < -1 + 1e-12 ? ye(M, [1, 0, 0], 180) : ye(M, [-v, C, 0], Math.acos(F) * 180 / Math.PI);
          }
          case "Shape.scale": {
            const x = Array.isArray(u[0]) ? Y(u[0]) : u.length >= 3 ? u.slice(0, 3).map(j) : Array(3).fill(j(u[0]));
            return x.every((I) => I === 1) ? M : le(`scale(${st(x)}, ${M.source})`, M.color);
          }
          case "Shape.color":
            return typeof u[0] != "string" ? b("color value") : le(M.source, u[0], M.op, M.frame);
          case "Shape.union":
          case "Shape.subtract":
          case "Shape.intersect": {
            const x = u.flat().map(ce);
            if (!x.length)
              return M;
            const I = A.slice(6);
            if (I === "intersect")
              return le(`intersect(${[M, ...x].map((_) => _.source).join(", ")})`, M.color);
            const C = M.op?.kind === I ? M.op.items : [M.source], v = x.flatMap((_) => I === "union" && _.op?.kind === "union" ? _.op.items : [_.source]), F = [...C, ...v];
            return le(`${I}(${F.join(", ")})`, M.color, { kind: I, items: F });
          }
          case "Shape.hole":
          case "Shape.holes":
          case "Shape.threadedHole": {
            const x = A.slice(6), I = Mn(M, u[0]), C = ["diameter", "depth", "name", "counterbore", "countersink", "drillPoint", "thread", "upToFace", "enabled"], v = ue(u[1], A === "Shape.hole" ? ["u", "v", "at", ...C] : A === "Shape.holes" ? ["positions", ...C] : ["u", "v", "spec", "depth", "name", "modeled"], x), F = x === "holes" ? "holes" : "hole", _ = [`${F}${++k[F]}`, ...typeof v.name == "string" ? [v.name] : []];
            if (v.enabled === !1)
              return M;
            if (v.enabled !== void 0 && v.enabled !== !0)
              return b(`${x} option enabled`);
            const X = A === "Shape.holes" ? q(v.positions).map((Fe) => E(Fe) ? [j(Fe.u ?? 0), j(Fe.v ?? 0)] : b("holes position")) : [[j(v.u ?? 0), j(v.v ?? 0)]];
            let oe;
            if (A === "Shape.threadedHole" || v.thread !== void 0 && v.thread !== !1) {
              const Fe = A === "Shape.threadedHole" ? /^M(\d+(?:\.\d+)?)(?:x(\d+(?:\.\d+)?))?$/.exec(String(v.spec)) : null, Je = E(v.thread) ? v.thread : J();
              if (A === "Shape.threadedHole" && !Fe)
                return b(`thread ${String(v.spec)}`);
              if (v.modeled === !0 || Je.modeled === !0)
                return b("modelled thread in a hole");
              oe = Fe ? Number(Fe[1]) : j(v.diameter);
              const it = tu[`M${oe}`]?.pitch, Yt = Fe?.[2] ? Number(Fe[2]) : Je.pitch === void 0 ? it : j(Je.pitch);
              if (!Yt)
                return b(`thread pitch of M${oe}`);
              oe -= 1.0825 * Yt, a.add(p("Tapped holes are drilled to the thread’s minor diameter; the thread itself is not modelled"));
            } else
              oe = j(v.diameter);
            oe > 0 || S(p("Expected a positive kernelCAD hole diameter"));
            const se = v.upToFace === void 0 && (v.depth === void 0 || v.depth === "through"), fe = se || v.upToFace !== void 0 ? void 0 : j(v.depth);
            fe !== void 0 && !(fe > 0) && S(p("Expected a positive kernelCAD hole depth"));
            const be = { diameter: oe };
            if (v.counterbore !== void 0) {
              const Fe = ue(v.counterbore, ["diameter", "depth"], "counterbore"), Je = j(Fe.diameter), it = j(Fe.depth);
              Je > oe && it > 0 || S(p("A kernelCAD counterbore must be wider than its hole")), be.counterbore = { diameter: Je, depth: it };
            }
            if (v.countersink !== void 0) {
              const Fe = ue(v.countersink, ["diameter", "angleDeg"], "countersink"), Je = j(Fe.diameter), it = Math.tan(j(Fe.angleDeg ?? 90) * Math.PI / 360);
              Je > oe && it > 0 || S(p("A kernelCAD countersink must be wider than its hole")), be.countersink = { diameter: Je, slope: it };
            }
            if (v.drillPoint !== void 0 && v.drillPoint !== !1) {
              fe === void 0 && S(p("A kernelCAD drill point needs a numeric depth"));
              const Fe = v.drillPoint === !0 ? J() : ue(v.drillPoint, ["angleDeg"], "drillPoint");
              be.tip = oe / 2 / Math.tan(j(Fe.angleDeg ?? 118) * Math.PI / 360);
            }
            if (Kt(M, x, u[0], !!I && v.at === void 0 && v.upToFace === void 0)) {
              const Fe = v.at === void 0 ? void 0 : E(v.at) ? (() => {
                const Je = ue(v.at, ["angleDeg", "z"], "hole at");
                return { angle: j(Je.angleDeg), z: j(Je.z) };
              })() : Y(v.at);
              return Us(M, { face: Lt(u[0], x), owners: _, hole: be, ...Fe ? { at: Fe } : { positions: X }, ...fe !== void 0 ? { depth: fe } : {}, ...v.upToFace === void 0 ? {} : { upTo: Lt(v.upToFace, x) } });
            }
            const { frame: pe, n: $e, sign: Ie, ua: je, va: Oe } = I, Xe = pe.max[$e] - pe.min[$e], Ke = fe ?? Xe, He = Math.min(Ke, Xe), Ze = xf(be, He, 1, Ke >= Xe ? 1 : 0), ke = [0, 0, 0];
            ke[$e] = -Ie;
            const Ae = X.flatMap(([Fe, Je]) => {
              const it = [0, 0, 0];
              it[je] = (pe.min[je] + pe.max[je]) / 2 + Fe, it[Oe] = (pe.min[Oe] + pe.max[Oe]) / 2 + Je, it[$e] = Ie > 0 ? pe.max[$e] : pe.min[$e], (it[je] < pe.min[je] || it[je] > pe.max[je] || it[Oe] < pe.min[Oe] || it[Oe] > pe.max[Oe]) && S(p("kernelCAD hole centre lies off its face"));
              const Yt = Ze.map((en) => `move(${st(it)}, ${Or($e, Ie, en)})`);
              return l.push({ origin: Yt[0], labels: Mf(be, _, it, ke, He, Ke >= Xe) }), Yt;
            }), Le = [...M.op?.kind === "subtract" ? M.op.items : [M.source], ...Ae];
            return le(`subtract(${Le.join(", ")})`, M.color, { kind: "subtract", items: Le }, pe);
          }
          case "Shape.cutout":
          case "Shape.pad": {
            const x = A === "Shape.pad", I = A.slice(6), C = u[0], v = ue(u[1], ["face", "depth", "name", "enabled", "upToFace"], I);
            if (!(C instanceof ct))
              return b(`${I} of something other than a closed profile`);
            const F = x ? [] : [`cutout${++k.cutout}`, ...typeof v.name == "string" ? [v.name] : []];
            if (v.enabled === !1)
              return M;
            if (v.enabled !== void 0 && v.enabled !== !0)
              return b(`${I} option enabled`);
            const _ = Mn(M, v.face), X = !x && v.upToFace === void 0 && (v.depth === void 0 || v.depth === "through"), oe = X || v.upToFace !== void 0 ? void 0 : j(v.depth);
            if (oe !== void 0 && !(oe > 0) && S(p("Expected a positive kernelCAD hole depth")), Kt(M, I, v.face, !!_ && v.upToFace === void 0))
              return Us(M, { face: Lt(v.face, I), owners: F, profile: D(C), outlines: C.expression ? [] : C.contours, ...x ? { pad: x } : {}, ...oe !== void 0 ? { depth: oe } : {}, ...v.upToFace === void 0 ? {} : { upTo: Lt(v.upToFace, I) } });
            const { frame: se, n: fe, sign: be, ua: pe, va: $e } = _, Ie = se.max[fe] - se.min[fe], je = oe ?? Ie + 1, Oe = [0, 0, 0];
            Oe[pe] = (se.min[pe] + se.max[pe]) / 2, Oe[$e] = (se.min[$e] + se.max[$e]) / 2, Oe[fe] = be > 0 ? se.max[fe] : se.min[fe];
            const Xe = `extrudeProfile(${Me(je + (x ? 0.01 : 1))}, ${D(C)})`, Ke = `move(${st(Oe)}, ${Or(fe, be, `move(${st([0, 0, x ? -0.01 : -je])}, ${Xe})`)})`;
            if (x)
              return le(`union(${[...M.op?.kind === "union" ? M.op.items : [M.source], Ke].join(", ")})`, M.color);
            const He = [0, 0, 0];
            He[fe] = be;
            const { u: Ze } = kf(He), ke = [He[1] * Ze[2] - He[2] * Ze[1], He[2] * Ze[0] - He[0] * Ze[2], He[0] * Ze[1] - He[1] * Ze[0]];
            C.expression || l.push({ origin: Ke, labels: $f(F, C.contours, Oe, Ze, ke, He.map((Le) => -Le), Math.min(je, Ie), je >= Ie) });
            const Ae = [...M.op?.kind === "subtract" ? M.op.items : [M.source], Ke];
            return le(`subtract(${Ae.join(", ")})`, M.color, { kind: "subtract", items: Ae }, se);
          }
          case "Shape.fillet":
          case "Shape.chamfer":
          case "Shape.shell":
          case "Shape.draft":
            return n.features ? _c(M, A.slice(6), u) : b(A.replace("Shape.", "shape."));
          case "Shape.bend":
            return n.features ? Rc(M, u) : b("shape.bend");
          case "Shape.flattenPattern":
            return b("shape.flattenPattern (leave it out: sheetmetal flat unfolds the converted part)");
          case "Shape.finish": {
            const x = E(u[1]) ? u[1] : J();
            return a.add(p`Ignored kernelCAD metadata ${A.slice(6)}()`), typeof x.color == "string" ? le(M.source, x.color, M.op, M.frame) : M;
          }
          case "Shape.mirror":
            return le(`union(${M.source}, ${_e(M, Ge(u[0], "mirror"))})`, M.color);
          case "Shape.reflect":
            return le(_e(M, Ge(u[0], "reflect")), M.color);
          case "Shape.patternLinear":
          case "Shape.patternGrid":
          case "Shape.patternCircular": {
            const x = [], I = (F) => x.push(F.every((_) => _ === 0) ? M.source : `move(${st(F)}, ${M.source})`), C = (F) => {
              const _ = j(F);
              return (!Number.isInteger(_) || _ < 1) && S(p("Expected a whole kernelCAD pattern count")), _;
            }, v = (F) => {
              const _ = ue(F, ["count", "direction", "spacing"], "pattern"), X = Y(_.direction), oe = j(_.spacing);
              return { n: C(_.count), step: X.map((se) => se * oe) };
            };
            if (A === "Shape.patternLinear") {
              const { n: F, step: _ } = v(u[0]);
              for (let X = 0; X < F; X++)
                I(_.map((oe) => oe * X));
            } else if (A === "Shape.patternGrid") {
              const F = ue(u[0], ["x", "y"], "patternGrid"), _ = v(F.x), X = v(F.y);
              for (let oe = 0; oe < _.n; oe++)
                for (let se = 0; se < X.n; se++)
                  I(_.step.map((fe, be) => fe * oe + X.step[be] * se));
            } else {
              const F = ue(u[0], ["count", "axis", "angleDeg", "pivot"], "patternCircular"), _ = C(F.count), X = { X: [1, 0, 0], Y: [0, 1, 0], Z: [0, 0, 1], "-X": [-1, 0, 0], "-Y": [0, -1, 0], "-Z": [0, 0, -1] }, oe = typeof F.axis == "string" ? X[F.axis] ?? b("pattern axis") : Y(F.axis), se = j(F.angleDeg ?? 360);
              for (let fe = 0; fe < _; fe++)
                x.push(fe ? ye(M, oe, se / _ * fe, F.pivot).source : M.source);
            }
            return x.length === 1 ? M : le(`union(${x.join(", ")})`, M.color, { kind: "union", items: x });
          }
          // The half space of a plane as a block far larger than any part within the CAD Script limits.
          case "Shape.splitByPlane": {
            const x = Y(u[0]), I = Math.hypot(...x), C = j(u[1]);
            I < 1e-12 && S(p("Transform axis must be nonzero"));
            const v = x.map((oe) => oe / I), F = 2e4, _ = le(`move([0, 0, ${F / 2}], box(${F}, ${F}, ${F}))`), X = `move(${st(v.map((oe) => oe * C / I))}, ${pt(new lt("Shape.alongAxis", _), [v]).source})`;
            return [le(`intersect(${M.source}, ${X})`, M.color), le(`subtract(${M.source}, ${X})`, M.color)];
          }
          case "Shape.split": {
            const x = ce(u[0]), I = ue(u[1], ["keep"], "split");
            return I.keep === "intersection" ? le(`intersect(${M.source}, ${x.source})`, M.color) : I.keep === "a_only" ? le(`subtract(${M.source}, ${x.source})`, M.color) : I.keep === "b_only" ? le(`subtract(${x.source}, ${M.source})`, x.color) : b("shape.split that keeps all parts");
          }
          case "Shape.recenter": {
            const x = ue(u[0], ["x", "y", "z"], "recenter"), I = nt(M, "shape.recenter");
            return pt(new lt("Shape.translate", M), ["x", "y", "z"].map((C, v) => x[C] === !1 ? 0 : -(I.min[v] + I.max[v]) / 2));
          }
          case "Shape.seatOnFloor": {
            const x = ue(u[0], ["center"], "seatOnFloor"), I = nt(M, "shape.seatOnFloor"), C = x.center !== !1;
            return pt(new lt("Shape.translate", M), [C ? -(I.min[0] + I.max[0]) / 2 : 0, C ? -(I.min[1] + I.max[1]) / 2 : 0, -I.min[2]]);
          }
          case "Shape.boundingBox": {
            if (ue(u[0], ["exact"], "boundingBox").exact !== !0)
              return b("shape.boundingBox without { exact: true } (padded kernel bounds)");
            if (Tn.test(M.source))
              return b("shape.boundingBox after a fillet, chamfer, shell or draft");
            let I;
            try {
              I = cn({ version: kr, language: "brickwright-cad-script", parameters: {}, source: Gr(M.source) }).shape;
            } catch {
              return b("shape.boundingBox of a part over the CAD Script limits");
            }
            const C = To(I), v = (X, oe, se) => X === void 0 ? new _n(oe, se) : Number(Me(X)), F = (X) => C.min.map((oe, se) => oe === void 0 || C.max[se] === void 0 ? new _n(-1 / 0, 1 / 0) : Number(Me(X(oe, C.max[se])))), _ = J();
            return _.min = C.min.map((X, oe) => v(X, C.limit.min[oe], 1 / 0)), _.max = C.max.map((X, oe) => v(X, -1 / 0, C.limit.max[oe])), _.size = F((X, oe) => oe - X), _.center = F((X, oe) => (X + oe) / 2), _;
          }
          case "Shape.name":
          case "Shape.label":
          case "Shape.material":
          case "Shape.tag":
          case "Shape.datum":
          case "Shape.tolerance":
          case "Shape.dimension":
            return a.add(p`Ignored kernelCAD metadata ${A.slice(6)}()`), M;
        }
        return b(A.replace("Shape.", "shape."));
      }
      const re = (x, I) => {
        const C = /^(?:@kc\[[^/\]]+\/face\/)?(top|bottom|front|back|left|right|center)\]?$/i.exec(x.trim());
        if (!C || Tn.test(I.source))
          return;
        let v;
        try {
          v = cn({ version: kr, language: "brickwright-cad-script", parameters: {}, source: Gr(I.source) }).shape;
        } catch {
          return;
        }
        const F = To(v);
        if (F.min.some((be) => be === void 0) || F.max.some((be) => be === void 0))
          return;
        const _ = F.min, X = F.max, oe = (_[0] + X[0]) / 2, se = (_[1] + X[1]) / 2, fe = (_[2] + X[2]) / 2;
        switch (C[1].toLowerCase()) {
          case "top":
            return { origin: [oe, se, X[2]], axis: [0, 0, 1] };
          case "bottom":
            return { origin: [oe, se, _[2]], axis: [0, 0, -1] };
          case "front":
            return { origin: [oe, _[1], fe], axis: [0, -1, 0] };
          case "back":
            return { origin: [oe, X[1], fe], axis: [0, 1, 0] };
          case "left":
            return { origin: [_[0], se, fe], axis: [-1, 0, 0] };
          case "right":
            return { origin: [X[0], se, fe], axis: [1, 0, 0] };
          case "center":
            return { origin: [oe, se, fe], axis: [0, 0, 1] };
        }
      }, de = (x, I) => {
        if (!E(x))
          return b("connector definition");
        const C = x.origin;
        let v, F = [0, 0, 1];
        if (Array.isArray(C))
          v = Y(C);
        else if (E(C) && C.kind === "vec3")
          v = Y(C.value);
        else if (typeof C == "string" || E(C) && C.kind === "topology") {
          const oe = typeof C == "string" ? C : typeof C.ref == "string" ? C.ref : typeof C.id == "string" ? C.id : "", se = oe ? re(oe, I) : void 0;
          if (!se)
            return b("topology connector origin");
          v = se.origin, F = se.axis;
        } else
          v = [0, 0, 0];
        const _ = x.axis ?? x.normal, X = _ !== void 0 ? Y(_) : F;
        return { origin: v, axis: X };
      };
      if (M instanceof Wr) {
        if (A === "PartRef.connector") {
          const x = u[0];
          if (typeof x != "string")
            return b("connector name");
          if (u.length >= 2 && u[1] !== void 0)
            return M.entry.connectors.set(x, de(u[1], M.entry.rawShape)), M;
          const I = M.entry.connectors.get(x);
          if (!I)
            return S(p`Unknown connector “${x}” on part “${M.entry.name}”`);
          const C = [M.entry.at[0] + I.origin[0], M.entry.at[1] + I.origin[1], M.entry.at[2] + I.origin[2]];
          return new Xn(M.assembly, M.entry.name, x, C, I.axis);
        }
        return ["PartRef.part", "PartRef.model", "PartRef.mate", "PartRef.connect", "PartRef.place", "PartRef.coupleMates"].includes(A) ? pt(new lt(`Assembly.${A.slice(8)}`, M.assembly), u) : b(A.replace("PartRef.", "part."));
      }
      if (M instanceof yr) {
        switch (A) {
          case "Assembly.part": {
            const x = u[0];
            if (typeof x != "string")
              return b("part name");
            const I = u[1] instanceof br ? pt(u[1], []) : u[1];
            if (I instanceof yr)
              return b("nested assembly");
            const C = ce(I), v = E(u[2]) ? u[2] : void 0, F = /* @__PURE__ */ new Map();
            if (v && E(v.connectors))
              for (const [se, fe] of Object.entries(v.connectors))
                F.set(se, de(fe, C));
            let _ = [0, 0, 0], X;
            if (v && v.connect !== void 0) {
              if (v.at !== void 0)
                return S(p("assembly.part cannot combine at and connect"));
              if (!E(v.connect) || typeof v.connect.connector != "string" || !(v.connect.to instanceof Xn))
                return b("assembly part option connect");
              const se = v.connect.to;
              if (se.assembly !== M)
                return S(p("Connected parts must belong to the same assembly"));
              const fe = F.get(v.connect.connector);
              if (!fe)
                return S(p`Unknown connector “${v.connect.connector}” on part “${x}”`);
              _ = [se.worldOrigin[0] - fe.origin[0], se.worldOrigin[1] - fe.origin[1], se.worldOrigin[2] - fe.origin[2]], X = se.partName;
              const be = typeof v.connect.name == "string" ? v.connect.name : `${se.partName}.${se.connector}-${x}.${v.connect.connector}`;
              M.connections.push({ name: be, partA: se.partName, partB: x, anchor: se.worldOrigin, axis: se.axis });
            } else v && v.at !== void 0 && (_ = Y(v.at));
            const oe = { name: x, rawShape: C, shape: C, at: _, connectors: F, ...X ? { connectParent: X } : {} };
            return M.parts.push(oe), new Wr(M, oe);
          }
          case "Assembly.model":
            return M;
          case "Assembly.connect": {
            const x = typeof u[0] == "string" ? u[0] : "connect", I = u[1], C = u[2];
            return !(I instanceof Xn) || !(C instanceof Xn) ? b("assembly.connect") : I.assembly !== M || C.assembly !== M ? S(p("Connected parts must belong to the same assembly")) : (M.connections.some((F) => F.partA === I.partName && F.partB === C.partName || F.partA === C.partName && F.partB === I.partName) || M.connections.push({ name: x, partA: I.partName, partB: C.partName, anchor: I.worldOrigin, axis: I.axis }), M);
          }
          case "Assembly.connector":
            return a.add(p`Ignored kernelCAD assembly ${A.slice(9)}(); parts keep their authored placement`), M;
          case "Assembly.mate": {
            const x = (se) => {
              if (se instanceof Xn)
                return { part: se.partName, conn: se.connector };
              if (typeof se == "string") {
                const fe = se.indexOf(".");
                if (fe > 0 && fe < se.length - 1)
                  return { part: se.slice(0, fe), conn: se.slice(fe + 1) };
              }
            }, I = typeof u[0] == "string" ? u[0] : "mate", C = x(u[1]), v = x(u[2]), F = typeof u[3] == "string" ? u[3] : "fastened", _ = u.find(E), X = C ? M.parts.find((se) => se.name === C.part) : void 0, oe = v ? M.parts.find((se) => se.name === v.part) : void 0;
            if (X && oe && C && v && X.connectors.has(C.conn) && oe.connectors.has(v.conn)) {
              if (!["fastened", "planar", "revolute", "prismatic", "cylindrical", "pin_slot", "ball"].includes(F))
                return b(`assembly.mate kind ${F}`);
              const fe = _?.pose === void 0 ? void 0 : Array.isArray(_.pose) ? Y(_.pose) : j(_.pose), be = _?.limitsDeg !== void 0 && Array.isArray(_.limitsDeg) && _.limitsDeg.length === 2 ? [j(_.limitsDeg[0]), j(_.limitsDeg[1])] : void 0, pe = _?.limitsMm !== void 0 && Array.isArray(_.limitsMm) && _.limitsMm.length === 2 ? [j(_.limitsMm[0]), j(_.limitsMm[1])] : void 0;
              return M.mates.push({ name: I, partA: X.name, connA: C.conn, partB: oe.name, connB: v.conn, kind: F, ...fe !== void 0 ? { pose: fe } : {}, ...be ? { limitsDeg: be } : {}, ...pe ? { limitsMm: pe } : {} }), M;
            }
            return _ && _.pose !== void 0 && j(_.pose) !== 0 ? b("assembly.mate with a nonzero pose") : (a.add(p`Ignored kernelCAD assembly mate(); parts keep their authored placement`), M);
          }
          case "Assembly.coupleMates":
            return a.add(p`Ignored kernelCAD assembly ${A.slice(9)}(); parts keep their authored placement`), M;
          case "Assembly.place":
            return a.add(p`Ignored kernelCAD assembly ${A.slice(9)}(); parts keep their authored placement`), M;
        }
        return b(A.replace("Assembly.", "assembly."));
      }
      if (Array.isArray(M)) {
        const x = M, I = u[0];
        switch (A) {
          case "array.push":
            return ie([...x, ...u]), x.push(...u), x.length;
          case "array.concat":
            return ie(x.concat(...u.map((C) => Array.isArray(C) ? C : [C])));
          case "array.slice":
            return x.slice(u[0] === void 0 ? 0 : j(u[0]), u[1] === void 0 ? void 0 : j(u[1]));
          case "array.map":
            return x.map((C, v) => pt(I, [C, v, x]));
          case "array.flatMap":
            return ie(x.flatMap((C, v) => {
              const F = pt(I, [C, v, x]);
              return Array.isArray(F) ? F : [F];
            }));
          case "array.forEach":
            x.forEach((C, v) => pt(I, [C, v, x]));
            return;
          case "array.filter":
            return x.filter((C, v) => pt(I, [C, v, x]));
          case "array.some":
            return x.some((C, v) => pt(I, [C, v, x]));
          case "array.every":
            return x.every((C, v) => pt(I, [C, v, x]));
          case "array.find":
            return x.find((C, v) => pt(I, [C, v, x]));
          case "array.findIndex":
            return x.findIndex((C, v) => pt(I, [C, v, x]));
          case "array.splice": {
            const C = j(u[0]), v = u.length > 1 ? j(u[1]) : x.length;
            return ie([...x, ...u.slice(2)]), x.splice(C, v, ...u.slice(2));
          }
          case "array.reduce": {
            let C = u.length > 1 ? u[1] : x[0];
            for (let v = u.length > 1 ? 0 : 1; v < x.length; v++)
              C = pt(I, [C, x[v], v, x]);
            return C;
          }
          case "array.includes":
            return x.includes(u[0]);
          case "array.indexOf":
            return x.indexOf(u[0]);
          case "array.join":
            return x.map(String).join(u[0] === void 0 ? "," : String(u[0]));
          case "array.flat":
            return ie(x.flat());
          case "array.reverse":
            return x.reverse();
          case "array.at":
            return x.at(j(u[0]));
          case "array.fill":
            return x.fill(u[0]);
          case "array.entries":
            return x.map((C, v) => [v, C]);
          case "array.unshift":
            return ie([...u, ...x]), x.unshift(...u), x.length;
          case "array.sort":
            return I === void 0 ? !x.every((C) => typeof C == "number") && !x.every((C) => typeof C == "string") ? b("sort without comparator") : x.sort() : x.sort((C, v) => j(pt(I, [C, v])));
        }
      }
      if (typeof M == "string") {
        const x = M;
        switch (A) {
          case "string.startsWith":
            return x.startsWith(String(u[0]));
          case "string.endsWith":
            return x.endsWith(String(u[0]));
          case "string.includes":
            return x.includes(String(u[0]));
          case "string.toUpperCase":
            return x.toUpperCase();
          case "string.toLowerCase":
            return x.toLowerCase();
          case "string.trim":
            return x.trim();
          case "string.slice":
            return x.slice(u[0] === void 0 ? 0 : j(u[0]), u[1] === void 0 ? void 0 : j(u[1]));
          case "string.padStart":
            return x.padStart(j(u[0]), u[1] === void 0 ? " " : String(u[1]));
          case "string.split":
            return x.split(String(u[0]));
          case "string.replace":
          case "string.replaceAll":
            return typeof u[0] != "string" || typeof u[1] != "string" ? b(`${A} with a non-string pattern or replacement`) : A === "string.replace" ? x.replace(u[0], u[1]) : x.replaceAll(u[0], u[1]);
        }
      }
      if (A === "number.toFixed")
        return j(M).toFixed(u[0] === void 0 ? 0 : j(u[0]));
      if (typeof M == "number" && A.startsWith("number.")) {
        const x = M, I = () => j(u[0]);
        switch (A) {
          case "number.add":
            return x + I();
          case "number.subtract":
            return x - I();
          case "number.multiply":
            return x * I();
          case "number.divide":
            return x / I();
          case "number.negate":
            return -x;
          case "number.abs":
            return Math.abs(x);
          case "number.min":
            return Math.min(x, I());
          case "number.max":
            return Math.max(x, I());
          case "number.clamp":
            return Math.max(I(), Math.min(j(u[1]), x));
        }
      }
      if (M instanceof Fo && A === "pattern.test") {
        const x = String(u[0]);
        return x.length > 256 ? b("long regular-expression subject") : M.regex.test(x);
      }
      if (M instanceof Bo) {
        const x = M.map, I = (C) => typeof C != "string" && typeof C != "number" ? b("Map key") : C;
        switch (A) {
          case "map.get":
            return x.get(I(u[0]));
          case "map.has":
            return x.has(I(u[0]));
          case "map.set":
            return x.size >= ot.arrayItems && S(p("kernelCAD array limit exceeded"), void 0, "resource-limit"), x.set(I(u[0]), u[1]), M;
          case "map.keys":
            return [...x.keys()];
          case "map.values":
            return [...x.values()];
          case "map.entries":
            return [...x.entries()].map(([C, v]) => [C, v]);
          case "map.forEach":
            x.forEach((C, v) => pt(u[0], [C, v]));
            return;
        }
      }
      return b(A);
    } finally {
      r--;
    }
  }
  const xo = ae(P.body, h), Vs = typeof m?.license == "string" ? m.license : n.ownWork ? "" : "CC-BY-4.0", qn = (f) => typeof f == "string" && f.trim() ? f : void 0, Mo = Vs ? As(Vs, qn(m?.title) ?? qn(m?.name) ?? p("kernelCAD script"), n) : void 0, Lc = P.body.at(-1), Nt = xo instanceof Uo ? xo.value : !xo && Lc?.type === "ExpressionStatement" && i instanceof dn ? i : void 0, Fc = Array.isArray(Nt) && Nt.length && Nt.every((f) => f instanceof dn) ? Nt.map((f, u) => ({ name: `part ${u + 1}`, shape: f })) : E(Nt) && Object.keys(Nt).length && Object.values(Nt).every((f) => f instanceof dn) ? Object.entries(Nt).map(([f, u]) => ({ name: f, shape: u })) : void 0;
  let $o;
  const qs = (f) => {
    const u = Lf(f.parts, f.mates, f.connections, (A) => b(`closed mate loop ${A}`));
    return u.joints.length && ($o = u.joints), f.parts.map((A) => {
      const M = u.transforms.get(A.name);
      if (!M)
        return { name: A.name, shape: A.rawShape };
      const re = _f(M.R);
      let de = re ? ye(A.rawShape, re.axis, re.deg) : A.rawShape;
      return Math.hypot(M.t[0], M.t[1], M.t[2]) > 1e-12 && (de = pt(new lt("Shape.translate", de), [M.t])), { name: A.name, shape: de };
    });
  }, Ks = Fc ?? (Nt instanceof yr ? qs(Nt) : Nt instanceof Wr ? qs(Nt.assembly) : Nt instanceof dn ? [{ name: typeof m?.name == "string" ? m.name : "model", shape: Nt }] : S(p("kernelCAD source must return a shape or an assembly model"))), ko = [], vo = [], Ys = [], So = Ks.some((f) => Tn.test(f.shape.source));
  for (const f of Ks) {
    if (So && Ys.push({ name: f.name, ...f.shape.color ? { color: f.shape.color } : {}, expression: f.shape.source }), Tn.test(f.shape.source))
      continue;
    const u = { version: kr, language: "brickwright-cad-script", parameters: {}, source: Gr(f.shape.source) };
    try {
      cn(u).usesLoft || (u.version = 1), ko.push({ name: f.name, ...f.shape.color ? { color: f.shape.color } : {}, program: u });
    } catch (A) {
      vo.push({ name: f.name, reason: A instanceof Error ? A.message : String(A) });
    }
  }
  !ko.length && !So && S(p`No kernelCAD part fits the CAD Script limits: ${vo[0]?.reason ?? ""}`, void 0, "resource-limit");
  const Kn = (f) => typeof f == "string" ? f : void 0;
  return { ...Kn(m?.name) ? { name: Kn(m?.name) } : {}, ...Kn(m?.title) ? { title: Kn(m?.title) } : {}, ...Kn(m?.description) ? { description: Kn(m?.description) } : {}, license: Mo?.id ?? "", ...Mo ? { terms: Mo } : {}, ...qn(m?.author) ? { author: qn(m?.author) } : {}, .../^https:\/\/\S+$/.test(qn(m?.source) ?? "") ? { sourceUrl: qn(m?.source) } : {}, parts: ko, skippedParts: vo, warnings: [...a], parameters: { ...g }, ...$o ? { joints: $o } : {}, ...So ? { features: c, featureParts: Ys, labels: { births: l, aliases: y, ids: w } } : {} };
}
const Bf = (e) => typeof e == "string" && /^#[0-9a-fA-F]{6}$/.test(e);
function zf(e, t, n = {}) {
  const o = {}, r = new Map(e.params.map((i) => [i.name, i])), s = (i, a) => {
    const c = r.get(i);
    c && (c.type === "number" && typeof a == "number" && Number.isFinite(a) ? o[i] = Math.min(c.max, Math.max(c.min, a)) : c.type === "color" && Bf(a) ? o[i] = a.toLowerCase() : (c.type === "choice" && typeof a == "string" && c.choices.includes(a) || c.type === "boolean" && typeof a == "boolean") && (o[i] = a));
  };
  for (const i of e.params)
    o[i.name] = i.default;
  if (t !== void 0) {
    const i = e.presets[t];
    if (!i)
      throw new Error(p`Unknown preset ${t}`);
    for (const [a, c] of Object.entries(i))
      s(a, c);
  }
  for (const [i, a] of Object.entries(n))
    s(i, a);
  return o;
}
async function Uf(e, t) {
  if (await lr(new TextEncoder().encode(e.script)) !== e.scriptSha256)
    throw new Error(p("Model catalog file does not match its SHA-256"));
  const n = Ff(e.script, t);
  if (n.license !== "CC0-1.0")
    throw new Error(p`kernelCAD content licence ${n.license} is not accepted; only CC0-1.0 and MIT models can be imported`);
  return n;
}
function Jf(e, t, n) {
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
const Zi = "#76b7ce", Qi = (e) => {
  if (!e)
    return Zi;
  const t = /^#([0-9a-f])([0-9a-f])([0-9a-f])$/i.exec(e);
  return t ? `#${t[1]}${t[1]}${t[2]}${t[2]}${t[3]}${t[3]}`.toLowerCase() : /^#[0-9a-f]{6}$/i.test(e) ? e.toLowerCase() : Zi;
};
function Vf(e, t, n = {}) {
  const o = Se(), r = {}, s = [];
  if (e.features && !n.built)
    throw new Error(p("This kernelCAD script uses fillets, chamfers, shells or drafts, which need the exact kernel."));
  let i = n.provenance ? n.provenance.asset.licence.review === "declared" ? Ir : 5 : 4;
  const a = (w) => {
    w.version === 2 && (i = Math.max(i, 42)), Xa(w) && (i = Math.max(i, 43)), Ha(w) && (i = Math.max(i, 46));
  }, c = (w, k) => k === 1 ? t : `${t} · ${w}`, l = /* @__PURE__ */ new Map();
  for (const w of n.built ?? []) {
    i = Math.max(i, Oa, ...Object.values(w.nodes).some((k) => k.kind === "exact-feature" && ru(k.edges)) ? [rs] : [], ...Object.values(w.nodes).some((k) => k.kind === "exact-feature" && Na(k)) || ba({ nodes: w.nodes }) ? [co] : [], ...Object.values(w.nodes).some((k) => k.kind === "exact-feature" && Da(k)) ? [ja] : []);
    for (const [k, S] of Object.entries(w.nodes)) {
      const b = k === w.root, B = { ...S, ...b ? { name: c(w.name, n.built.length), color: Qi(w.color) } : {}, ...n.provenance ? { provenance: [o] } : {} };
      B.kind === "code" && a(B.program), r[k] = B;
    }
    s.push(w.root), l.set(w.name, w.root);
  }
  for (const w of n.built ? [] : e.parts) {
    const k = Se(), S = n.header ? { ...w.program, source: `${n.header}${w.program.source}` } : w.program;
    a(S), r[k] = { id: k, kind: "code", program: S, name: c(w.name, e.parts.length), color: Qi(w.color), transform: ft(), ...n.provenance ? { provenance: [o] } : {} }, s.push(k), l.set(w.name, k);
  }
  const y = [];
  for (const w of e.joints ?? []) {
    const k = l.get(w.partA), S = l.get(w.partB);
    !k || !S || k === S || y.push({ id: Se(), kind: w.kind, bodyA: k, bodyB: S, anchorA: [...w.anchor], anchorB: [...w.anchor], axisA: [...w.axis], axisB: [...w.axis], ...w.limits ? { limits: [...w.limits] } : {} });
  }
  return y.length && (i = Math.max(i, y.some((w) => w.kind === "slider" || w.kind === "pivot") ? 8 : 6)), {
    format: "brickwright-cad",
    id: Se(),
    version: i,
    title: t,
    units: "mm",
    roots: s,
    nodes: r,
    ...y.length ? { joints: y } : {},
    ...n.provenance ? { provenance: { version: 1, records: [{ id: o, ...n.provenance }] } } : {}
  };
}
const gc = 8 * 1024 * 1024, Xr = (e) => !!e && typeof e == "object" && !Array.isArray(e);
function qf(e, t, n = {}) {
  const o = (S) => new Error(p`The credits in this 3MF (Metadata/attribution.json) are damaged: ${S}. Nothing was imported, so that no credit is lost.`);
  if (e.byteLength > gc)
    throw o(p("too large"));
  let r;
  try {
    r = JSON.parse(new TextDecoder("utf-8", { fatal: !0 }).decode(e));
  } catch {
    throw o(p("not readable JSON"));
  }
  if (!Xr(r) || r.format !== "brickwright-model-attribution")
    return;
  if (r.version !== 1 || !Array.isArray(r.records) || !r.records.length || r.records.length > 1e3)
    throw o(p("unknown version or no records"));
  let s;
  try {
    const S = r.records.map((b) => Xr(b) ? b.id : void 0);
    ou({ version: Ir, nodes: { body: { provenance: S } }, provenance: { version: 1, records: r.records } }), s = structuredClone(r.records);
  } catch (S) {
    throw o(S instanceof Error ? S.message.slice(0, 300) : String(S));
  }
  const i = [];
  for (const { asset: S } of s) {
    const b = As(S.licence.spdx, S.title, { nonCommercial: !0 });
    b.nonCommercial && i.push(`${S.title} (${b.id})`), S.licence.review = "declared", S.licence.reviewer = "Stated by the imported 3MF; not verified again";
  }
  if (i.length && !n.nonCommercial)
    throw new Ss([...new Set(i)], "import");
  const a = new Set(s.map((S) => S.id)), c = [...a], l = Xr(r.output) ? r.output : {}, y = l.sha256 !== t, w = /* @__PURE__ */ new Map();
  let k = !y && Array.isArray(r.objects);
  if (k)
    for (const S of r.objects) {
      if (!Xr(S) || !Number.isSafeInteger(S.object) || !Array.isArray(S.provenanceIds) || !S.provenanceIds.every((b) => typeof b == "string" && a.has(b))) {
        k = !1;
        break;
      }
      w.set(String(S.object), [...new Set(S.provenanceIds)]);
    }
  return { records: s, changed: y, recordsOf: (S) => k ? w.get(S) ?? c : c };
}
function Kf(e) {
  e = e.filter((s) => !s.reference && !s.hole);
  const t = e.reduce((s, i) => s + i.indices.length / 3, 0);
  if (!t)
    throw new Error(p("The design has no solid triangles to export"));
  const n = new Uint8Array(84 + t * 50), o = new DataView(n.buffer);
  n.set(new TextEncoder().encode("Brickwright CAD | millimetres")), o.setUint32(80, t, !0);
  let r = 84;
  for (const s of e)
    for (let i = 0; i < s.indices.length; i += 3) {
      const a = [0, 1, 2].map((k) => Array.from(s.positions.subarray(s.indices[i + k] * 3, s.indices[i + k] * 3 + 3))), c = a[1].map((k, S) => k - a[0][S]), l = a[2].map((k, S) => k - a[0][S]), y = [c[1] * l[2] - c[2] * l[1], c[2] * l[0] - c[0] * l[2], c[0] * l[1] - c[1] * l[0]], w = Math.hypot(...y) || 1;
      [...y.map((k) => k / w), ...a.flat()].forEach((k, S) => o.setFloat32(r + S * 4, k, !0)), r += 50;
    }
  return n;
}
function yc(e) {
  if (e.byteLength > 16 * 1024 * 1024)
    throw new Error(p("STL exceeds 16 MiB"));
  const t = new DataView(e.buffer, e.byteOffset, e.byteLength), n = [], o = e.length >= 84 ? t.getUint32(80, !0) : 0;
  if (o && e.length === 84 + o * 50)
    for (let s = 0; s < o; s++)
      for (let i = 0; i < 9; i++)
        n.push(t.getFloat32(84 + s * 50 + 12 + i * 4, !0));
  else {
    const s = new TextDecoder().decode(e);
    if (!/^\s*solid\b/i.test(s) || !/endsolid/i.test(s))
      throw new Error(p("Not a valid binary or ASCII STL"));
    const i = [...s.matchAll(/\bvertex\s+([^\s]+)\s+([^\s]+)\s+([^\s]+)/gi)];
    for (const a of i)
      n.push(Number(a[1]), Number(a[2]), Number(a[3]));
  }
  if (n.length < 36 || n.length % 9 || n.length > 75e4 || n.some((s) => !Number.isFinite(s) || Math.abs(s) > 1e6))
    throw new Error(p("STL has invalid or excessive triangle data"));
  const r = bc(n);
  return { positions: n, indices: Array.from({ length: n.length / 3 }, (s, i) => i), ...r ? { reoriented: r } : {} };
}
function bc(e) {
  const t = e.length / 9, n = (N) => `${e[3 * N]},${e[3 * N + 1]},${e[3 * N + 2]}`, o = /* @__PURE__ */ new Map(), r = (N) => {
    const P = n(N);
    let R = o.get(P);
    return R === void 0 && (R = o.size, o.set(P, R)), R;
  }, s = Array.from({ length: t }, (N, P) => [r(3 * P), r(3 * P + 1), r(3 * P + 2)]), i = Array.from({ length: o.size }, (N, P) => P), a = (N) => {
    for (; i[N] !== N; )
      N = i[N] = i[i[N]];
    return N;
  };
  for (const [N, P, R] of s)
    i[a(P)] = a(N), i[a(R)] = a(N);
  const c = /* @__PURE__ */ new Map();
  if (s.forEach(([N], P) => {
    const R = a(N), J = c.get(R);
    J ? J.push(P) : c.set(R, [P]);
  }), c.size < 2)
    return 0;
  const l = (N, P) => [e[9 * N + 3 * P], e[9 * N + 3 * P + 1], e[9 * N + 3 * P + 2]], y = (N) => {
    const P = /* @__PURE__ */ new Map();
    for (const R of N)
      for (let J = 0; J < 3; J++) {
        const E = s[R][J], j = s[R][(J + 1) % 3], Z = E < j ? `${E}|${j}` : `${j}|${E}`;
        P.set(Z, (P.get(Z) ?? 0) + 1);
      }
    return [...P.values()].every((R) => R === 2);
  }, w = (N) => {
    let P = 0;
    for (const R of N) {
      const [J, E, j] = [0, 1, 2].map((Z) => l(R, Z));
      P += J[0] * (E[1] * j[2] - E[2] * j[1]) - J[1] * (E[0] * j[2] - E[2] * j[0]) + J[2] * (E[0] * j[1] - E[1] * j[0]);
    }
    return P / 6;
  }, k = [0.8017837, 0.5345225, 0.2672612], S = (N, P) => {
    let R = 0;
    for (const J of P) {
      const [E, j, Z] = [0, 1, 2].map((d) => l(J, d)), ne = [j[0] - E[0], j[1] - E[1], j[2] - E[2]], W = [Z[0] - E[0], Z[1] - E[1], Z[2] - E[2]], q = [k[1] * W[2] - k[2] * W[1], k[2] * W[0] - k[0] * W[2], k[0] * W[1] - k[1] * W[0]], Y = ne[0] * q[0] + ne[1] * q[1] + ne[2] * q[2];
      if (Math.abs(Y) < 1e-12)
        continue;
      const ie = [N[0] - E[0], N[1] - E[1], N[2] - E[2]], le = (ie[0] * q[0] + ie[1] * q[1] + ie[2] * q[2]) / Y;
      if (le < 0 || le > 1)
        continue;
      const ce = [ie[1] * ne[2] - ie[2] * ne[1], ie[2] * ne[0] - ie[0] * ne[2], ie[0] * ne[1] - ie[1] * ne[0]], ue = (k[0] * ce[0] + k[1] * ce[1] + k[2] * ce[2]) / Y;
      ue < 0 || le + ue > 1 || (W[0] * ce[0] + W[1] * ce[1] + W[2] * ce[2]) / Y > 1e-9 && R++;
    }
    return R % 2 === 1;
  }, b = [...c.values()].filter(y);
  let B = 0;
  for (const N of b) {
    const P = l(N[0], 0), R = b.filter((J) => J !== N && S(P, J)).length;
    if (w(N) > 0 != (R % 2 === 0)) {
      for (const J of N)
        for (let E = 0; E < 3; E++) {
          const j = 9 * J + 3 + E, Z = 9 * J + 6 + E;
          [e[j], e[Z]] = [e[Z], e[j]];
        }
      B++;
    }
  }
  return B;
}
const ea = (e) => e.replace(/[<>&"']/g, (t) => ({ "<": "&lt;", ">": "&gt;", "&": "&amp;", '"': "&quot;", "'": "&apos;" })[t]), ta = (e) => /^#[0-9a-f]{6}$/i.test(e) ? e.toUpperCase() : "#CCCCCC";
function wc(e, t = []) {
  if (e = e.filter((i) => !i.reference && !i.hole && i.indices.length > 0), !e.some((i) => i.indices.length))
    throw new Error(p("The design has no solid triangles to export"));
  const n = [...new Set(e.map((i) => ta(i.color)))], r = `<basematerials id="1">${n.map((i) => `<base name="${i}" displaycolor="${i}"/>`).join("")}</basematerials>` + e.map((i, a) => `<object id="${a + 2}" type="model" name="${ea(i.name)}" pid="1" pindex="${n.indexOf(ta(i.color))}"><mesh><vertices>${Array.from({ length: i.positions.length / 3 }, (c, l) => `<vertex x="${i.positions[l * 3]}" y="${i.positions[l * 3 + 1]}" z="${i.positions[l * 3 + 2]}"/>`).join("")}</vertices><triangles>${Array.from({ length: i.indices.length / 3 }, (c, l) => `<triangle v1="${i.indices[l * 3]}" v2="${i.indices[l * 3 + 1]}" v3="${i.indices[l * 3 + 2]}"/>`).join("")}</triangles></mesh></object>`).join(""), s = `<?xml version="1.0" encoding="UTF-8"?><model unit="millimeter" xml:lang="en-US" xmlns="http://schemas.microsoft.com/3dmanufacturing/core/2015/02">${t.map(([i, a]) => `<metadata name="${i}">${ea(a)}</metadata>`).join("")}<resources>${r}</resources><build>${e.map((i, a) => `<item objectid="${a + 2}"/>`).join("")}</build></model>`;
  return Qt(s);
}
const gs = '<?xml version="1.0"?>', ys = "http://schemas.openxmlformats.org/package/2006/relationships";
function xc(e, t = "", n = {}) {
  return jr({ "[Content_Types].xml": Qt(`${gs}<Types xmlns="http://schemas.openxmlformats.org/package/2006/content-types"><Default Extension="rels" ContentType="application/vnd.openxmlformats-package.relationships+xml"/><Default Extension="model" ContentType="application/vnd.ms-package.3dmanufacturing-3dmodel+xml"/>${t}</Types>`), "_rels/.rels": Qt(`${gs}<Relationships xmlns="${ys}"><Relationship Target="/3D/3dmodel.model" Id="rel0" Type="http://schemas.microsoft.com/3dmanufacturing/2013/01/3dmodel"/></Relationships>`), "3D/3dmodel.model": e, ...n });
}
function Sh(e) {
  return xc(wc(e));
}
const bs = Object.freeze({ credits: "Metadata/credits.txt", manifest: "Metadata/attribution.json" });
async function Ah(e, t, n, o) {
  const r = [...new Set(n.records.map((k) => k.asset.author))].join("; "), s = [...new Set(n.records.map((k) => k.asset.licence.spdx))].join(", "), i = wc(t, [
    ["Title", e.title],
    ["Application", "CrispCAD"],
    ["Copyright", `Contains sources by: ${r}`],
    ["LicenseTerms", `Contains sources under ${s}. Full credits, licences and changes: ${bs.credits} in this package.`]
  ]), a = await cc(e, { filename: "3dmodel.model", format: "3mf", bytes: i, modificationNotes: o, rootIds: n.rootIds });
  a.objects = t.filter((k) => !k.reference && !k.hole && k.indices.length > 0).map((k, S) => ({ object: S + 2, provenanceIds: su(e, [k.id]).map((b) => b.id) }));
  const c = `${ys}/mustpreserve`, { credits: l, manifest: y } = bs, w = xc(i, '<Default Extension="txt" ContentType="text/plain"/><Default Extension="json" ContentType="application/json"/>', {
    "3D/_rels/3dmodel.model.rels": Qt(`${gs}<Relationships xmlns="${ys}"><Relationship Target="/${l}" Id="credits" Type="${c}"/><Relationship Target="/${y}" Id="attribution" Type="${c}"/></Relationships>`),
    [l]: Qt(Zu(a)),
    [y]: Qt(JSON.stringify(a, null, 2))
  });
  if (w.byteLength > 64 * 1024 * 1024)
    throw new Error(p("The 3MF with its attribution exceeds 64 MiB; no export was delivered."));
  return { bytes: w, sidecar: a };
}
async function Eh(e, t, n, o) {
  const r = Kf(t), s = await cc(e, { filename: n, format: "stl", bytes: r, modificationNotes: o }), i = Qt(JSON.stringify(s, null, 2));
  if (r.byteLength + i.byteLength > 64 * 1024 * 1024)
    throw new Error(p("STL and attribution exceed 64 MiB; no export was delivered."));
  const a = jr({ [n]: r, [`${n}.attribution.json`]: i });
  if (a.byteLength > 64 * 1024 * 1024)
    throw new Error(p("STL and attribution exceed 64 MiB; no export was delivered."));
  return a;
}
const Yf = "brickwright-stl-quality/1", mo = 16 * 1024 * 1024, ir = 83333, Jo = "[+-]?(?:\\d+(?:\\.\\d*)?|\\.\\d+)(?:[eE][+-]?\\d+)?", Wf = new RegExp(`^(${Jo})\\s+(${Jo})\\s+(${Jo})$`);
function Mc(e) {
  const t = new DataView(e.buffer, e.byteOffset, e.byteLength), n = e.length >= 84 ? t.getUint32(80, !0) : 0;
  if (n && e.length === 84 + n * 50) {
    if (n > ir)
      throw new Error("Triangle analysis budget exceeded.");
    const c = [];
    for (let l = 0; l < n; l++)
      for (let y = 0; y < 12; y++) {
        const w = t.getFloat32(84 + l * 50 + y * 4, !0);
        if (!Number.isFinite(w))
          throw new Error("Non-finite STL data.");
        y >= 3 && c.push(w);
      }
    return c;
  }
  const r = new TextDecoder("utf-8", { fatal: !0 }).decode(e).split(/\r?\n/).map((c) => c.trim()).filter(Boolean);
  let s = 0;
  if (!/^solid(?:\s.*)?$/i.test(r[s++] ?? ""))
    throw new Error("Invalid STL header or binary length.");
  const i = [], a = (c) => {
    const l = r[s++] ?? "", y = c.exec(l), w = y && Wf.exec(l.slice(y[0].length));
    if (!w)
      throw new Error("Invalid ASCII STL facet.");
    const k = w.slice(1).map(Number);
    if (!k.every(Number.isFinite))
      throw new Error("Non-finite STL data.");
    return k;
  };
  for (; /^facet\b/i.test(r[s] ?? ""); ) {
    if (i.length / 9 >= ir)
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
async function Gf(e, t) {
  const n = Array.from(t.toMillimetresZUp), o = t.checkedOn, r = t.maxTriangles ?? ir, s = t.maxExtentMm ?? 1e3, i = n[0] * (n[5] * n[10] - n[9] * n[6]) - n[4] * (n[1] * n[10] - n[9] * n[2]) + n[8] * (n[1] * n[6] - n[5] * n[2]);
  if (n.length !== 16 || !n.every(Number.isFinite) || n[3] !== 0 || n[7] !== 0 || n[11] !== 0 || n[15] !== 1 || !Number.isFinite(i) || i === 0)
    throw new Error("An invertible source-to-mm affine conversion is required.");
  if (!Number.isSafeInteger(r) || r < 1 || r > ir || !Number.isFinite(s) || s <= 0)
    throw new Error("Invalid mesh admission limits.");
  if (!/^\d{4}-\d{2}-\d{2}$/.test(o) || !Number.isFinite(Date.parse(o)) || new Date(o).toISOString().slice(0, 10) !== o)
    throw new Error("A valid quality capture date is required.");
  if (e.byteLength > mo)
    throw new Error("STL exceeds the 16 MiB analysis budget.");
  const a = new Uint8Array(e), c = {
    fileSha256: await lr(a),
    toolVersion: Yf,
    checkedOn: o,
    policy: { maxTriangles: r, maxExtentMm: s, toMillimetresZUp: n, maxAnalysisBytes: mo, maxAnalysisTriangles: ir },
    checks: { parseable: "unchecked", closedPositiveVolume: "unchecked", withinSizeLimits: "unchecked", withinTriangleLimits: "unchecked" },
    diagnostics: []
  };
  let l;
  try {
    l = Mc(a);
  } catch (J) {
    const E = J instanceof Error ? J.message : "STL parse failed.";
    return E.includes("budget exceeded") ? c.checks.withinTriangleLimits = "fail" : c.checks.parseable = "fail", c.diagnostics.push(E), c;
  }
  c.checks.parseable = "pass", c.triangles = l.length / 9, c.checks.withinTriangleLimits = c.triangles <= r ? "pass" : "fail";
  const y = [], w = /* @__PURE__ */ new Map(), k = [], S = [1 / 0, 1 / 0, 1 / 0], b = [-1 / 0, -1 / 0, -1 / 0];
  for (let J = 0; J < l.length; J += 3) {
    const [E, j, Z] = l.slice(J, J + 3), ne = [0, 1, 2].map((Y) => n[Y] * E + n[Y + 4] * j + n[Y + 8] * Z + n[Y + 12]);
    if (!ne.every(Number.isFinite))
      return c.checks.withinSizeLimits = "fail", c.diagnostics.push("Conversion exceeds finite coordinate range."), c;
    for (let Y = 0; Y < 3; Y++)
      S[Y] = Math.min(S[Y], ne[Y]), b[Y] = Math.max(b[Y], ne[Y]);
    const W = ne.join(",");
    let q = w.get(W);
    q === void 0 && (q = y.length, w.set(W, q), y.push(ne)), J % 9 === 0 && k.push([]), k[k.length - 1].push(q);
  }
  c.boundsMm = { min: S, max: b }, c.checks.withinSizeLimits = b.every((J, E) => J - S[E] <= s) ? "pass" : "fail";
  const B = /* @__PURE__ */ new Map(), N = y.map(() => /* @__PURE__ */ new Map());
  let P = !0, R = 0;
  for (const J of k) {
    const [E, j, Z] = J.map((q) => y[q].map((Y, ie) => Y - S[ie])), ne = j.map((q, Y) => q - E[Y]), W = Z.map((q, Y) => q - E[Y]);
    Math.hypot(ne[1] * W[2] - ne[2] * W[1], ne[2] * W[0] - ne[0] * W[2], ne[0] * W[1] - ne[1] * W[0]) === 0 && (P = !1), R += (E[0] * (j[1] * Z[2] - j[2] * Z[1]) + E[1] * (j[2] * Z[0] - j[0] * Z[2]) + E[2] * (j[0] * Z[1] - j[1] * Z[0])) / 6;
    for (let q = 0; q < 3; q++) {
      const Y = J[q], ie = J[(q + 1) % 3], le = J[(q + 2) % 3], ce = Y < ie ? `${Y},${ie}` : `${ie},${Y}`, ue = B.get(ce) ?? { count: 0, direction: 0 };
      ue.count++, ue.direction += Y < ie ? 1 : -1, B.set(ce, ue);
      for (const [d, m] of [[ie, le], [le, ie]]) {
        const g = N[Y].get(d) ?? [];
        g.push(m), N[Y].set(d, g);
      }
    }
  }
  [...B.values()].some((J) => J.count !== 2 || J.direction !== 0) && (P = !1);
  for (const J of N) {
    if ([...J.values()].some((Z) => Z.length !== 2)) {
      P = !1;
      break;
    }
    const E = /* @__PURE__ */ new Set(), j = [J.keys().next().value];
    for (; j.length; ) {
      const Z = j.pop();
      E.has(Z) || (E.add(Z), j.push(...J.get(Z)));
    }
    if (E.size !== J.size) {
      P = !1;
      break;
    }
  }
  return c.signedVolumeMm3 = R, c.checks.closedPositiveVolume = P && Number.isFinite(R) && R > 0 ? "pass" : "fail", c.checks.closedPositiveVolume === "fail" && c.diagnostics.push("Mesh must have nondegenerate, consistently oriented closed manifold topology and positive signed volume."), Object.values(c.checks).every((J) => J !== "unchecked") && (c.quality = {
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
async function Ch(e, t, n, o, r) {
  r.signal?.throwIfAborted();
  const s = r.signal, i = e.state, a = Ra(t);
  if (!a.valid)
    throw new Error(`Invalid model library catalogue: ${a.errors.join(" ")}`);
  const c = a.catalogue.assets.find((le) => le.id === n.assetId);
  if (!c)
    throw new Error("Unknown model library asset.");
  const l = n.file, y = l === "original" ? c.original : l && typeof l == "object" && Number.isInteger(l.derivative) && l.derivative >= 0 ? c.derivatives[l.derivative] : void 0;
  if (!y || y.format !== "stl")
    throw new Error("Select one original or derivative STL file.");
  if (y.bytes > mo || o.byteLength > mo)
    throw new Error("STL exceeds the 16 MiB analysis budget.");
  if (o.byteLength !== y.bytes)
    throw new Error("Model library file size or SHA-256 mismatch.");
  const w = c.quality, k = w?.screeningPolicy;
  if (!w || w.fileSha256 !== y.sha256 || !w.parseable || !w.closedPositiveVolume || !w.withinSizeLimits || !w.withinTriangleLimits || !k)
    throw new Error("Selected STL requires passing curated quality and a reproducible screening policy.");
  if (o.byteLength > k.maxAnalysisBytes)
    throw new Error("STL exceeds its curated analysis byte budget.");
  const S = Array.from(r.toMillimetresZUp);
  if (JSON.stringify(S) !== JSON.stringify(k.toMillimetresZUp))
    throw new Error("Selected STL conversion must match its curated screening policy.");
  const b = r.checkedOn, B = r.modificationNotes, N = r.evaluate;
  if (typeof B != "string" || !B.trim() || B.length > 4096 || /[\u0000-\u001f]/.test(B))
    throw new Error("Explicit incorporation modification notes are required.");
  const P = r.maxTriangles ?? Math.min(k.maxTriangles, k.maxAnalysisTriangles, ir), R = r.maxExtentMm ?? k.maxExtentMm;
  if (P > k.maxTriangles || R > k.maxExtentMm)
    throw new Error("Insertion limits cannot relax the curated screening policy.");
  const J = new Uint8Array(o);
  if (await lr(J) !== y.sha256)
    throw new Error("Model library file size or SHA-256 mismatch.");
  const E = await Gf(J, { toMillimetresZUp: S, checkedOn: b, maxTriangles: P, maxExtentMm: R });
  if (!Object.values(E.checks).every((le) => le === "pass"))
    throw new Error(`Selected STL failed fresh quality screening. ${E.diagnostics.join(" ")}`);
  s?.throwIfAborted();
  const j = Mc(J), Z = [];
  for (let le = 0; le < j.length; le += 3) {
    const [ce, ue, d] = j.slice(le, le + 3);
    for (let m = 0; m < 3; m++)
      Z.push(S[m] * ce + S[m + 4] * ue + S[m + 8] * d + S[m + 12]);
  }
  const ne = Se(), W = Se(), q = { format: "brickwright-cad", id: Se(), version: 5, title: c.title, units: "mm", roots: [ne], nodes: {
    [ne]: {
      id: ne,
      kind: "mesh",
      name: c.title,
      color: "#eea52b",
      transform: ft(),
      positions: Z,
      indices: Array.from({ length: Z.length / 3 }, (le, ce) => ce),
      provenance: [W]
    }
  }, provenance: { version: 1, records: [{ id: W, asset: c, selectedFile: y, modificationNotes: B }] } }, Y = go(i.document);
  try {
    Y.insert(q, [0, 0, 0], { label: "Insert library model" });
    const ce = (await N(Y.state.document)).bodies.find((ue) => ue.id === Y.state.selection[0]);
    if (!ce || !Number.isFinite(ce.volume) || ce.volume <= 0 || !ce.indices.length || !ce.positions.every(Number.isFinite))
      throw new Error("Selected STL did not produce a finite positive-volume kernel body.");
  } finally {
    Y.dispose();
  }
  s?.throwIfAborted();
  const ie = e.state;
  if (ie.document !== i.document || ie.revision !== i.revision)
    throw new Error("Project changed during model library insertion; retry against the current revision.");
  return e.insert(q, [0, 0, 0], { label: "Insert library model" }), E;
}
async function Ih(e, t, n, o, r) {
  r.signal?.throwIfAborted();
  const s = e.state, i = r.signal, a = r.evaluate, c = r.modificationNotes;
  if (typeof c != "string" || !c.trim() || c.length > 4096 || /[\u0000-\u001f]/.test(c))
    throw new Error("Explicit incorporation modification notes are required.");
  const l = Ra(t);
  if (!l.valid)
    throw new Error(`Invalid model library catalogue: ${l.errors.join(" ")}`);
  const y = l.catalogue.assets.find((q) => q.id === n.assetId);
  if (!y)
    throw new Error("Unknown model library asset.");
  const w = n.file === "original" ? y.original : n.file === "editableSource" ? y.editableSource : void 0;
  if (!w?.path || !["cad-script", "openscad", "jscad"].includes(w.format))
    throw new Error("Select a local editable CAD Script, supported OpenSCAD or JSCAD source.");
  if (w.bytes > 32768 || o.byteLength !== w.bytes)
    throw new Error("Source exceeds 32 KiB or file size mismatch.");
  if (JSON.stringify(y.conversion.toMillimetresZUp) !== JSON.stringify([1, 0, 0, 0, 0, 1, 0, 0, 0, 0, 1, 0, 0, 0, 0, 1]) || y.conversion.sourceUnits !== "mm" || y.conversion.sourceUpAxis !== "Z")
    throw new Error("Editable source requires millimetres/Z-up identity conversion.");
  const k = o.slice();
  if (await lr(k) !== w.sha256)
    throw new Error("Model library file size or SHA-256 mismatch.");
  const S = new TextDecoder("utf-8", { fatal: !0, ignoreBOM: !0 }).decode(k), b = w.format === "jscad" ? ef(S) : void 0, B = y.sourceBundle, N = B?.dependencies.map((q) => {
    const Y = r.sourceFiles?.get(q.file.path);
    if (!Y || Y.byteLength !== q.file.bytes)
      throw new Error("OpenSCAD dependency is not available offline or its size differs.");
    return { path: q.path, source: new TextDecoder("utf-8", { fatal: !0, ignoreBOM: !0 }).decode(Y.slice()), sha256: q.file.sha256 };
  }), P = B ? await iu({ version: 1, rootPath: B.rootPath, files: [{ path: B.rootPath, source: S, sha256: w.sha256 }, ...N] }) : void 0;
  i?.throwIfAborted();
  const R = P ? P.program : b ? b.program : w.format === "openscad" ? au(S) : { version: 1, language: "brickwright-cad-script", source: S, parameters: {} }, J = w.format === "openscad" ? cu(R) : b?.warnings ?? [], E = c + (w.format === "openscad" ? " OpenSCAD translated to editable CAD Script by the supported subset importer." : b ? ` JSCAD converted by the bounded subset interpreter to an editable CAD Script evaluated snapshot with default parameters ${JSON.stringify(b.parameters)}. Original JavaScript parameter definitions are not retained in the code node; no collision qualification.` : "") + (J.length ? " " + J.join(" ") : "");
  if (E.length > 4096)
    throw new Error("Incorporation modification notes exceed the provenance limit after recording source conversion.");
  cn(R);
  const j = Se(), Z = Se(), ne = { format: "brickwright-cad", id: Se(), version: 5, title: y.title, units: "mm", roots: [j], nodes: {
    [j]: { id: j, kind: "code", program: R, name: y.title, color: "#76b7ce", transform: ft(), provenance: [Z] }
  }, provenance: { version: 1, records: [{ id: Z, asset: y, selectedFile: w, modificationNotes: E }] } }, W = go(s.document);
  try {
    W.insert(ne, [0, 0, 0], { label: "Insert library source" }), i?.throwIfAborted();
    const Y = (await a(W.state.document)).bodies.find((ie) => ie.id === W.state.selection[0]);
    if (!Y || !Number.isFinite(Y.volume) || Y.volume <= 0 || !Y.indices.length || !Y.positions.every(Number.isFinite))
      throw new Error("Selected source did not produce a finite positive-volume kernel body.");
  } finally {
    W.dispose();
  }
  if (i?.throwIfAborted(), e.state.document !== s.document || e.state.revision !== s.revision)
    throw new Error("Project changed during model library insertion; retry against the current revision.");
  e.insert(ne, [0, 0, 0], { label: "Insert library source" });
}
async function Xf(e, t, n, o = {}) {
  if (n.id !== t.id)
    throw new Error(p("Catalog entry and model differ"));
  const r = zf(n, o.preset, o.values), s = await Uf(n, r), i = Jf(e, t, n), a = Object.entries(r).filter(([y, w]) => n.params.find((k) => k.name === y)?.default !== w), c = [
    `Converted at ${a.length ? `parameters ${JSON.stringify(Object.fromEntries(a))}` : "the default parameters"}${o.preset ? ` (preset ${o.preset})` : ""} into ${s.parts.length} CAD Script code bod${s.parts.length === 1 ? "y" : "ies"}.`,
    s.skippedParts.length ? `Parts over CAD Script limits left out: ${s.skippedParts.map((y) => y.name).join(", ")}.` : "",
    o.notes?.trim() ?? ""
  ].filter(Boolean).join(" ").replace(/[\u0000-\u001f]/g, " ").slice(0, 4e3);
  return { fragment: Vf(s, t.title, { provenance: { asset: i, selectedFile: i.original, modificationNotes: c } }), skipped: s.skippedParts, values: r };
}
async function jh(e, t, n, o, r) {
  r.signal?.throwIfAborted();
  const s = e.state, { fragment: i, skipped: a, values: c } = await Xf(t, n, o, r), l = go(s.document);
  try {
    l.insert(i, [0, 0, 0], { label: "Insert catalog model" }), r.signal?.throwIfAborted();
    const y = new Set(l.state.selection), k = (await r.evaluate(l.state.document)).bodies.filter((S) => y.has(S.id));
    if (k.length !== i.roots.length || k.some((S) => !Number.isFinite(S.volume) || S.volume <= 0 || !S.indices.length))
      throw new Error(p("The catalog model did not produce a finite positive-volume body for every part."));
  } finally {
    l.dispose();
  }
  if (r.signal?.throwIfAborted(), e.state.document !== s.document || e.state.revision !== s.revision)
    throw new Error(p("Project changed during model library insertion; retry against the current revision."));
  return e.insert(i, [0, 0, 0], { label: "Insert catalog model" }), { ids: [...e.state.selection], parts: i.roots.length, skipped: a, values: c };
}
const Hf = ["iso", "top", "front", "right", "back", "left", "bottom"], Zf = {
  iso: { eye: [1, -1, 0.8], up: [0, 0, 1] },
  top: { eye: [0, 0, 1], up: [0, 1, 0] },
  bottom: { eye: [0, 0, -1], up: [0, -1, 0] },
  front: { eye: [0, -1, 0], up: [0, 0, 1] },
  back: { eye: [0, 1, 0], up: [0, 0, 1] },
  right: { eye: [1, 0, 0], up: [0, 0, 1] },
  left: { eye: [-1, 0, 0], up: [0, 0, 1] }
}, Hr = (e) => {
  const t = Math.hypot(...e);
  return e.map((n) => n / t);
}, Vo = (e, t) => [e[1] * t[2] - e[2] * t[1], e[2] * t[0] - e[0] * t[2], e[0] * t[1] - e[1] * t[0]], Pn = (e, t) => e[0] * t[0] + e[1] * t[1] + e[2] * t[2];
function Qf(e) {
  const t = /^#?([0-9a-f]{6})$/i.exec(e), n = t ? parseInt(t[1], 16) : 10135476;
  return [n >> 16 & 255, n >> 8 & 255, n & 255];
}
let qo;
function ed(e) {
  qo ?? (qo = Uint32Array.from({ length: 256 }, (n, o) => {
    let r = o;
    for (let s = 0; s < 8; s++)
      r = r & 1 ? 3988292384 ^ r >>> 1 : r >>> 1;
    return r >>> 0;
  }));
  let t = 4294967295;
  for (const n of e)
    t = qo[(t ^ n) & 255] ^ t >>> 8;
  return (t ^ 4294967295) >>> 0;
}
function na(e, t, n) {
  const o = new Uint8Array((e * 4 + 1) * t);
  for (let y = 0; y < t; y++)
    o[y * (e * 4 + 1)] = 0, o.set(n.subarray(y * e * 4, (y + 1) * e * 4), y * (e * 4 + 1) + 1);
  const r = (y, w) => {
    const k = new Uint8Array(12 + w.length), S = new DataView(k.buffer);
    return S.setUint32(0, w.length), k.set(new TextEncoder().encode(y), 4), k.set(w, 8), S.setUint32(8 + w.length, ed(k.subarray(4, 8 + w.length))), k;
  }, s = new Uint8Array(13), i = new DataView(s.buffer);
  i.setUint32(0, e), i.setUint32(4, t), s.set([8, 6, 0, 0, 0], 8);
  const a = [new Uint8Array([137, 80, 78, 71, 13, 10, 26, 10]), r("IHDR", s), r("IDAT", lu(o)), r("IEND", new Uint8Array())], c = new Uint8Array(a.reduce((y, w) => y + w.length, 0));
  let l = 0;
  for (const y of a)
    c.set(y, l), l += y.length;
  return c;
}
function Oh(e, t = "iso", n = 512) {
  if (!Hf.includes(t))
    throw new RangeError("Unknown render view");
  if (!Number.isInteger(n) || n < 64 || n > 1024)
    throw new RangeError("Render size must be an integer from 64 to 1024");
  const { eye: o, up: r } = Zf[t], s = Hr(o), i = Hr(Vo(r, s)), a = Vo(s, i), c = Hr([0.4, -0.6, 1]), l = e.filter((E) => !E.hole && E.indices.length);
  let y = 1 / 0, w = -1 / 0, k = 1 / 0, S = -1 / 0;
  for (const E of l)
    for (let j = 0; j < E.positions.length; j += 3) {
      const Z = [E.positions[j], E.positions[j + 1], E.positions[j + 2]], ne = Pn(Z, i), W = Pn(Z, a);
      y = Math.min(y, ne), w = Math.max(w, ne), k = Math.min(k, W), S = Math.max(S, W);
    }
  const b = new Uint8Array(n * n * 4), B = new Float64Array(n * n).fill(-1 / 0);
  for (let E = 0; E < n * n; E++)
    b.set([238, 242, 247, 255], E * 4);
  if (!l.length)
    return na(n, n, b);
  const N = Math.max(w - y, S - k, 1e-9), P = n * 0.9 / N, R = (y + w) / 2, J = (k + S) / 2;
  for (const E of l) {
    const j = E.reference ? [150, 150, 150] : Qf(E.color), Z = E.positions, ne = E.indices;
    for (let W = 0; W < ne.length; W += 3) {
      const q = [ne[W], ne[W + 1], ne[W + 2]].map(($) => [Z[$ * 3], Z[$ * 3 + 1], Z[$ * 3 + 2]]), Y = Hr(Vo(q[1].map(($, T) => $ - q[0][T]), q[2].map(($, T) => $ - q[0][T])));
      if (!Y.every(Number.isFinite) || Pn(Y, s) <= 0)
        continue;
      const ie = 0.35 + 0.65 * Math.max(0, Pn(Y, c)), le = j.map(($) => Math.min(255, Math.round($ * ie))), ce = q.map(($) => [n / 2 + (Pn($, i) - R) * P, n / 2 - (Pn($, a) - J) * P, Pn($, s)]), ue = Math.max(0, Math.floor(Math.min(ce[0][0], ce[1][0], ce[2][0]))), d = Math.min(n - 1, Math.ceil(Math.max(ce[0][0], ce[1][0], ce[2][0]))), m = Math.max(0, Math.floor(Math.min(ce[0][1], ce[1][1], ce[2][1]))), g = Math.min(n - 1, Math.ceil(Math.max(ce[0][1], ce[1][1], ce[2][1]))), h = (ce[1][0] - ce[0][0]) * (ce[2][1] - ce[0][1]) - (ce[2][0] - ce[0][0]) * (ce[1][1] - ce[0][1]);
      if (!(Math.abs(h) < 1e-12))
        for (let $ = m; $ <= g; $++)
          for (let T = ue; T <= d; T++) {
            const O = T + 0.5, G = $ + 0.5, V = ((ce[1][0] - O) * (ce[2][1] - G) - (ce[2][0] - O) * (ce[1][1] - G)) / h, Q = ((ce[2][0] - O) * (ce[0][1] - G) - (ce[0][0] - O) * (ce[2][1] - G)) / h, K = 1 - V - Q;
            if (V < -1e-9 || Q < -1e-9 || K < -1e-9)
              continue;
            const ae = V * ce[0][2] + Q * ce[1][2] + K * ce[2][2], ee = $ * n + T;
            ae <= B[ee] || (B[ee] = ae, b.set([le[0], le[1], le[2], 255], ee * 4));
          }
    }
  }
  return na(n, n, b);
}
const td = 5e-3;
function nd({ positions: e, indices: t }) {
  const n = /* @__PURE__ */ new Map(), o = new Int32Array(e.length / 3);
  for (let a = 0; a < o.length; a++) {
    const c = `${e[3 * a]},${e[3 * a + 1]},${e[3 * a + 2]}`;
    let l = n.get(c);
    l === void 0 && (l = n.size, n.set(c, l)), o[a] = l;
  }
  const r = Int32Array.from({ length: n.size }, (a, c) => c), s = (a) => {
    for (; r[a] !== a; )
      r[a] = r[r[a]], a = r[a];
    return a;
  };
  for (let a = 0; a < t.length; a += 3) {
    const c = s(o[t[a]]);
    for (const l of [1, 2]) {
      const y = s(o[t[a + l]]);
      c !== y && (r[y] = c);
    }
  }
  const i = /* @__PURE__ */ new Set();
  for (let a = 0; a < t.length; a++)
    i.add(s(o[t[a]]));
  return i.size;
}
const rd = { polygon: "polygon2d", circle: "circle2d", rectangle: "rectangle2d", text: "text2d" };
function ws(e, t, n) {
  const o = rd[e.kind];
  if (o && t.set(o, (t.get(o) ?? 0) + n), "profiles" in e)
    for (const r of e.profiles)
      ws(r, t, n);
  else "profile" in e && ws(e.profile, t, n);
}
function io(e, t = /* @__PURE__ */ new Map(), n = 1) {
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
      ws(e.profile, t, n);
      break;
    case "repeat":
      io(e.shape, t, n * e.count);
      break;
    default:
      if ("shapes" in e)
        for (const r of e.shapes)
          io(r, t, n);
      else "shape" in e && io(e.shape, t, n);
  }
  return t;
}
const ra = (e, t) => {
  const n = e.nodes[t];
  if (n?.kind === "code")
    try {
      return io(cn(n.program).shape);
    } catch {
      return;
    }
};
function Dh(e, t) {
  const n = (l) => new Map(l.bodies.map((y) => [y.id, { volume: y.volume, pieces: nd(y) }])), o = n(e), r = n(t), s = [], i = [], a = /* @__PURE__ */ new Set(), c = (l) => {
    a.has(l) || !t.document.nodes[l] || (a.add(l), _a(t.document.nodes[l]).forEach(c));
  };
  t.document.roots.forEach(c);
  for (const l of e.document.roots) {
    const y = e.document.nodes[l], w = o.get(l);
    if (!y)
      continue;
    const k = w?.volume ?? 0, S = w?.pieces ?? 0;
    if (!t.document.roots.includes(l)) {
      a.has(l) || s.push({ id: l, name: y.name, kind: "body", volumeBefore: k, piecesBefore: S });
      continue;
    }
    const b = r.get(l);
    if (!w || !b)
      continue;
    const B = b.volume < w.volume * (1 - td), N = b.pieces < w.pieces;
    if (b.pieces > w.pieces && i.push({ id: l, name: t.document.nodes[l].name, piecesBefore: w.pieces, piecesAfter: b.pieces }), !B && !N)
      continue;
    const P = ra(e.document, l), R = ra(t.document, l);
    if (P && R) {
      const J = [...P].filter(([E, j]) => (R.get(E) ?? 0) < j).map(([E, j]) => `${E} ${j} → ${R.get(E) ?? 0}`);
      J.length && s.push({ id: l, name: y.name, kind: "part", parts: J, volumeBefore: k, volumeAfter: b.volume, piecesBefore: S, piecesAfter: b.pieces });
    } else N && B && s.push({ id: l, name: y.name, kind: "part", volumeBefore: k, volumeAfter: b.volume, piecesBefore: S, piecesAfter: b.pieces });
  }
  for (const l of t.document.roots)
    if (!e.document.roots.includes(l)) {
      const y = r.get(l);
      y && y.pieces > 1 && i.push({ id: l, name: t.document.nodes[l].name, piecesAfter: y.pieces });
    }
  return { losses: s, pieces: i };
}
function Nh(e) {
  if (e.kind === "body")
    return p`${e.name} (${e.id}) is gone.`;
  const t = e.volumeAfter === void 0 ? "" : p` Volume ${e.volumeBefore.toFixed(1)} → ${e.volumeAfter.toFixed(1)} mm³.`, n = e.piecesAfter !== void 0 && e.piecesAfter !== e.piecesBefore ? p` Separate pieces ${e.piecesBefore} → ${e.piecesAfter}.` : "";
  return (e.parts?.length ? p`${e.name} (${e.id}) has fewer parts: ${e.parts.join(", ")}.` : p`${e.name} (${e.id}) has lost a piece.`) + t + n;
}
function Th(e) {
  return e.piecesBefore === void 0 ? p`${e.name} (${e.id}) consists of ${e.piecesAfter} separate pieces.` : p`${e.name} (${e.id}) now consists of ${e.piecesAfter} separate pieces (before: ${e.piecesBefore}).`;
}
const _h = ["obj", "ply", "3mf"], $c = 16 * 1024 * 1024, Un = 75e4, oa = 256, _s = (e, t, n) => "#" + [e, t, n].map((o) => Math.max(0, Math.min(255, Math.round(o))).toString(16).padStart(2, "0")).join("");
function Ps(e, t) {
  const n = e.filter((r) => r.positions.length >= 9);
  if (!n.length)
    throw new Error(p`The ${t} file has no triangles.`);
  if (n.length > oa)
    throw new Error(p`The ${t} file has more than ${oa} objects.`);
  if (n.reduce((r, s) => r + s.positions.length, 0) > Un || n.some((r) => r.positions.some((s) => !Number.isFinite(s) || Math.abs(s) > 1e6)))
    throw new Error(p`The ${t} file has invalid or excessive triangle data.`);
  return n.map((r) => {
    const s = bc(r.positions);
    return { ...r, indices: Array.from({ length: r.positions.length / 3 }, (i, a) => a), ...s ? { reoriented: s } : {} };
  });
}
const Rs = (e, t) => {
  if (e.byteLength > $c)
    throw new Error(p`The ${t} file exceeds 16 MiB.`);
};
function kc(e, t, n = {}) {
  const o = /\.(obj|ply|3mf)$/i.exec(e)?.[1].toLowerCase();
  return o === "obj" ? ad(t, n.mtl) : o === "ply" ? ud(t) : o === "3mf" ? pd(t) : void 0;
}
function Ph(e, t, n = {}) {
  const o = e.replace(/^.*[\\/]/, "").replace(/\.(stl|obj|ply|3mf)$/i, "");
  let r;
  if (/\.stl$/i.test(e)) {
    if (t.byteLength > $c)
      throw new Error(p`The ${"STL"} file exceeds 16 MiB.`);
    const { positions: w, indices: k, reoriented: S } = yc(t);
    r = [{ name: o, positions: w, indices: k, ...S ? { reoriented: S } : {} }];
  } else
    r = kc(e, t, n);
  if (!r)
    return;
  const s = /\.3mf$/i.test(e) ? od(t, n) : void 0, i = /* @__PURE__ */ new Set(), a = Cr(o), c = /* @__PURE__ */ new Set(), l = [];
  let y = 0;
  for (const w of r) {
    const k = Se(), S = (w.name.trim() || o).slice(0, 150);
    let b = S;
    for (let N = 2; c.has(b); N++)
      b = `${S} ${N}`;
    c.add(b), a.nodes[k] = { positions: w.positions, indices: w.indices, id: k, kind: "mesh", name: b, color: w.color ?? "#eea52b", transform: ft() }, sd(w) || (Object.assign(a.nodes[k], { reference: !0, surface: !0 }), l.push(b), a.version = Math.max(a.version, 30));
    const B = s?.recordsOf(w.objectId ?? "") ?? [];
    B.length && (a.nodes[k].provenance = [...B], B.forEach((N) => i.add(N))), a.roots.push(k), y += w.reoriented ?? 0;
  }
  return i.size && (a.version = Ir, a.provenance = { version: 1, records: s.records.filter((w) => i.has(w.id)) }), { fragment: a, reoriented: y, ...l.length ? { open: l } : {}, ...i.size ? { attribution: { records: i.size, changed: s.changed } } : {} };
}
function od(e, t) {
  const n = bs.manifest.toLowerCase(), o = "3d/3dmodel.model", r = (l) => l.replace(/^\/+/, "").toLowerCase(), s = (l) => {
    if (l > gc)
      throw new Error(p("The credits in this 3MF (Metadata/attribution.json) are too large to read. Nothing was imported, so that no credit is lost."));
    return !0;
  }, i = La(e, { filter: (l) => r(l.name) === o || r(l.name) === n && s(l.originalSize) }), a = (l) => Object.entries(i).find(([y]) => r(y) === l)?.[1], c = a(n);
  return c && qf(c, Es(a(o) ?? new Uint8Array()), t);
}
function sd(e) {
  const t = uu({ positions: new Float32Array(e.positions), indices: new Uint32Array(e.indices) });
  if (!fu(t).watertight)
    return !1;
  const n = t.vertices, o = t.triangles;
  let r = 0;
  for (let s = 0; s < o.length; s += 3) {
    const i = o[s] * 3, a = o[s + 1] * 3, c = o[s + 2] * 3;
    r += n[i] * (n[a + 1] * n[c + 2] - n[a + 2] * n[c + 1]) - n[i + 1] * (n[a] * n[c + 2] - n[a + 2] * n[c]) + n[i + 2] * (n[a] * n[c + 1] - n[a + 1] * n[c]);
  }
  return r > 0;
}
function id(e) {
  const t = /* @__PURE__ */ new Map();
  let n;
  for (const o of e.split(/\r?\n/)) {
    const r = o.trim(), [s, ...i] = r.split(/\s+/);
    if (s === "newmtl")
      n = i.join(" ");
    else if (s === "Kd" && n !== void 0) {
      const [a, c, l] = i.map(Number);
      [a, c, l].every(Number.isFinite) && t.set(n, _s(a * 255, c * 255, l * 255));
    }
  }
  return t;
}
function ad(e, t) {
  Rs(e, "OBJ");
  const n = new TextDecoder().decode(e), o = t ? id(t) : /* @__PURE__ */ new Map(), r = [], s = [], i = [];
  let a, c = "", l, y = !1;
  const w = () => (a || (a = { name: c, positions: [], indices: [] }, l && o.has(l) && (a.color = o.get(l)), i.push(a)), a), k = (S) => {
    const b = Number(S.split("/")[0]), B = b < 0 ? r.length / 3 + b : b - 1;
    if (!Number.isInteger(b) || b === 0 || B < 0 || B >= r.length / 3)
      throw new Error(p("The OBJ file has a face that references a missing vertex."));
    return B;
  };
  for (const S of n.split(/\r?\n/)) {
    const b = S.replace(/#.*/, "").trim();
    if (!b)
      continue;
    const [B, ...N] = b.split(/\s+/);
    if (B === "v") {
      const P = N.map(Number);
      if (P.length < 3 || P.slice(0, 3).some((R) => !Number.isFinite(R)))
        throw new Error(p("The OBJ file has an invalid vertex."));
      if (r.push(P[0], P[1], P[2]), s.push(P.length >= 6 && P.slice(3, 6).every(Number.isFinite) ? P.slice(3, 6) : void 0), r.length > Un * 4)
        throw new Error(p`The ${"OBJ"} file has invalid or excessive triangle data.`);
    } else if (B === "o" || B === "g") {
      const P = N.join(" ").trim();
      a && a.positions.length && (a = void 0), c = P, a && (a.name = P);
    } else if (B === "usemtl")
      l = N.join(" "), a && a.positions.length && o.has(l) && a.color !== o.get(l) ? a = void 0 : a && !a.positions.length && o.has(l) && (a.color = o.get(l));
    else if (B === "f") {
      const P = N.map(k);
      if (P.length < 3)
        continue;
      const R = w();
      y = !0;
      for (let J = 1; J + 1 < P.length; J++)
        for (const E of [P[0], P[J], P[J + 1]]) {
          R.positions.push(r[3 * E], r[3 * E + 1], r[3 * E + 2]);
          const j = s[E];
          j && (R.colorSum ?? (R.colorSum = [0, 0, 0]), R.colorCount = (R.colorCount ?? 0) + 1, j.forEach((Z, ne) => R.colorSum[ne] += Z));
        }
      if (R.positions.length > Un)
        throw new Error(p`The ${"OBJ"} file has invalid or excessive triangle data.`);
    }
  }
  if (!y)
    throw new Error(p`The ${"OBJ"} file has no triangles.`);
  return Ps(i.map(({ colorSum: S, colorCount: b, ...B }) => ({ ...B, ...!B.color && S && b ? { color: _s(...S.map((N) => N / b * 255)) } : {} })), "OBJ");
}
function cd(e, t = "model.mtl") {
  if (e = e.filter((c) => !c.reference && !c.hole && c.indices.length > 0), !e.length)
    throw new Error(p("The design has no solid triangles to export"));
  const n = [...new Set(e.map((c) => (/^#[0-9a-f]{6}$/i.test(c.color) ? c.color : "#cccccc").toLowerCase()))], o = (c) => "color_" + c.slice(1), r = ["# CrispCAD OBJ, millimetres", `mtllib ${t}`];
  let s = 1;
  const i = (c) => String(+c.toPrecision(9));
  for (const c of e) {
    const l = (/^#[0-9a-f]{6}$/i.test(c.color) ? c.color : "#cccccc").toLowerCase();
    r.push(`o ${c.name.replace(/[\r\n]+/g, " ") || "Body"}`, `usemtl ${o(l)}`);
    for (let y = 0; y < c.positions.length; y += 3)
      r.push(`v ${i(c.positions[y])} ${i(c.positions[y + 1])} ${i(c.positions[y + 2])}`);
    for (let y = 0; y < c.indices.length; y += 3)
      r.push(`f ${c.indices[y] + s} ${c.indices[y + 1] + s} ${c.indices[y + 2] + s}`);
    s += c.positions.length / 3;
  }
  const a = ["# CrispCAD materials", ...n.flatMap((c) => {
    const [l, y, w] = [1, 3, 5].map((k) => parseInt(c.slice(k, k + 2), 16) / 255);
    return [`newmtl ${o(c)}`, `Kd ${+l.toFixed(6)} ${+y.toFixed(6)} ${+w.toFixed(6)}`, "Ka 0 0 0", "Ks 0 0 0", "d 1", "illum 1", ""];
  })];
  return { obj: r.join(`
`) + `
`, mtl: a.join(`
`) };
}
function Rh(e, t, n = []) {
  const { obj: o, mtl: r } = cd(e, `${t}.mtl`);
  return jr({ [`${t}.obj`]: Qt(n.map((s) => `# ${s}
`).join("") + o), [`${t}.mtl`]: Qt(r) });
}
const xs = { char: 1, int8: 1, uchar: 1, uint8: 1, short: 2, int16: 2, ushort: 2, uint16: 2, int: 4, int32: 4, uint: 4, uint32: 4, float: 4, float32: 4, double: 8, float64: 8 }, ld = {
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
}, Ko = (e) => Object.hasOwn(xs, e), It = (e) => new Error(p`The PLY file cannot be read: ${e}`);
function ud(e) {
  Rs(e, "PLY");
  const t = new TextDecoder("latin1").decode(e.subarray(0, Math.min(e.length, 1048576))), n = t.search(/^end_header[ \t]*\r?$/m);
  if (!/^﻿?ply\r?\n/.test(t) || n < 0)
    throw It("no ply header");
  const o = t.indexOf(`
`, n) + 1;
  let r;
  const s = [];
  for (const ie of t.slice(0, o).split(/\r?\n/).map((le) => le.trim()).slice(1)) {
    if (!ie || ie === "end_header" || /^(comment|obj_info)\b/.test(ie))
      continue;
    const le = ie.split(/\s+/);
    if (le[0] === "format") {
      if (!["ascii", "binary_little_endian", "binary_big_endian"].includes(le[1]) || le[2] !== "1.0")
        throw It(ie);
      r = le[1];
    } else if (le[0] === "element") {
      const ce = Number(le[2]);
      if (le.length !== 3 || !Number.isSafeInteger(ce) || ce < 0)
        throw It(ie);
      s.push({ name: le[1], count: ce, properties: [] });
    } else if (le[0] === "property") {
      const ce = s.at(-1);
      if (!ce)
        throw It(ie);
      if (le[1] === "list") {
        if (le.length !== 5 || !Ko(le[2]) || !Ko(le[3]))
          throw It(ie);
        ce.properties.push({ kind: "list", countType: le[2], itemType: le[3], name: le[4] });
      } else {
        if (le.length !== 3 || !Ko(le[1]))
          throw It(ie);
        ce.properties.push({ kind: "scalar", type: le[1], name: le[2] });
      }
    } else
      throw It(ie);
  }
  if (!r)
    throw It("no format");
  const i = s.find((ie) => ie.name === "vertex"), a = s.find((ie) => ie.name === "face");
  if (!i?.count || !a?.count)
    throw It(p("it needs vertex and face elements"));
  if (i.count * 3 > Un * 4)
    throw new Error(p`The ${"PLY"} file has invalid or excessive triangle data.`);
  const c = (ie) => i.properties.findIndex((le) => le.kind === "scalar" && le.name === ie), [l, y, w, k, S, b] = ["x", "y", "z", "red", "green", "blue"].map(c);
  if (l < 0 || y < 0 || w < 0)
    throw It(p("vertices need x, y and z"));
  const B = a.properties.findIndex((ie) => ie.kind === "list" && (ie.name === "vertex_indices" || ie.name === "vertex_index"));
  if (B < 0)
    throw It(p("faces need vertex_indices"));
  const N = r === "ascii" ? new TextDecoder().decode(e.subarray(o)).split(/\s+/).filter(Boolean) : void 0, P = new DataView(e.buffer, e.byteOffset, e.byteLength), R = r === "binary_little_endian";
  let J = 0, E = o;
  const j = (ie) => {
    let le;
    if (N) {
      if (J >= N.length)
        throw It(p("the data ends early"));
      le = Number(N[J++]);
    } else {
      if (E + xs[ie] > P.byteLength)
        throw It(p("the data ends early"));
      le = ld[ie](P, E, R), E += xs[ie];
    }
    if (!Number.isFinite(le))
      throw It(p("a value is not a number"));
    return le;
  }, Z = [], ne = new Float64Array(i.count * 3), W = [0, 0, 0];
  let q = 0;
  const Y = k >= 0 && i.properties[k].type.startsWith("float") ? 255 : 1;
  for (const ie of s)
    for (let le = 0; le < ie.count; le++) {
      const ce = [];
      let ue;
      for (const [d, m] of ie.properties.entries()) {
        if (m.kind === "scalar") {
          ce[d] = j(m.type);
          continue;
        }
        const g = j(m.countType);
        if (!Number.isSafeInteger(g) || g < 0 || g > 1e6)
          throw It(p("a list has an invalid length"));
        const h = [];
        for (let $ = 0; $ < g; $++)
          h.push(j(m.itemType));
        ie === a && d === B && (ue = h);
      }
      if (ie === i)
        ne.set([ce[l], ce[y], ce[w]], 3 * le), k >= 0 && S >= 0 && b >= 0 && (W[0] += ce[k] * Y, W[1] += ce[S] * Y, W[2] += ce[b] * Y, q++);
      else if (ie === a && ue) {
        if (ue.some((d) => !Number.isInteger(d) || d < 0 || d >= i.count))
          throw new Error(p("The PLY file has a face that references a missing vertex."));
        for (let d = 1; d + 1 < ue.length; d++)
          for (const m of [ue[0], ue[d], ue[d + 1]])
            Z.push(ne[3 * m], ne[3 * m + 1], ne[3 * m + 2]);
        if (Z.length > Un)
          throw new Error(p`The ${"PLY"} file has invalid or excessive triangle data.`);
      }
    }
  return Ps([{ name: "", positions: Z, indices: [], ...q ? { color: _s(W[0] / q, W[1] / q, W[2] / q) } : {} }], "PLY");
}
const fd = { micron: 1e-3, millimeter: 1, centimeter: 10, inch: 25.4, foot: 304.8, meter: 1e3 }, Rn = `(?:[^<>"']|"[^"<]*"|'[^'<]*')*`;
function dt(e, t) {
  for (const n of e.matchAll(/(?:^|\s)([^\s=]+)\s*=\s*(?:"([^"]*)"|'([^']*)')/g))
    if (n[1] === t)
      return n[2] ?? n[3];
}
const dd = (e) => e.replace(/&lt;/g, "<").replace(/&gt;/g, ">").replace(/&quot;/g, '"').replace(/&apos;/g, "'").replace(/&amp;/g, "&");
function Yo(e) {
  if (e === void 0)
    return [1, 0, 0, 0, 0, 1, 0, 0, 0, 0, 1, 0];
  const t = e.trim().split(/\s+/).map(Number);
  if (t.length !== 12 || t.some((n) => !Number.isFinite(n)))
    throw new Error(p("The 3MF file has an invalid transform."));
  return [t[0], t[3], t[6], t[9], t[1], t[4], t[7], t[10], t[2], t[5], t[8], t[11]];
}
function hd(e, t) {
  const n = new Array(12).fill(0);
  for (let o = 0; o < 3; o++) {
    for (let r = 0; r < 3; r++)
      n[o * 4 + r] = e[o * 4] * t[r] + e[o * 4 + 1] * t[4 + r] + e[o * 4 + 2] * t[8 + r];
    n[o * 4 + 3] = e[o * 4] * t[3] + e[o * 4 + 1] * t[7] + e[o * 4 + 2] * t[11] + e[o * 4 + 3];
  }
  return n;
}
const sa = (e) => e[0] * (e[5] * e[10] - e[6] * e[9]) - e[1] * (e[4] * e[10] - e[6] * e[8]) + e[2] * (e[4] * e[9] - e[5] * e[8]), md = (e) => e && /^#[0-9a-f]{6}([0-9a-f]{2})?$/i.test(e) ? e.slice(0, 7).toLowerCase() : void 0;
function pd(e) {
  Rs(e, "3MF");
  let t;
  try {
    t = La(e);
  } catch {
    throw new Error(p("The 3MF file is not a readable ZIP archive."));
  }
  const n = (b) => `/${b.replace(/^\/+/, "")}`.toLowerCase(), o = new Map(Object.keys(t).map((b) => [n(b), b])), r = (b) => {
    const B = o.get(n(b));
    return B === void 0 ? void 0 : new TextDecoder().decode(t[B]);
  };
  let s;
  const i = r("_rels/.rels");
  if (i)
    for (const b of i.matchAll(/<Relationship\b([^>]*)\/?>/gi)) {
      const B = dt(b[1], "Target");
      if (B && /3dmodel$/.test(dt(b[1], "Type") ?? "") && o.has(n(B))) {
        s = B;
        break;
      }
    }
  if (s ?? (s = o.has(n("3D/3dmodel.model")) ? "3D/3dmodel.model" : void 0), !s || r(s) === void 0)
    throw new Error(p("The 3MF file has no 3D model part."));
  const a = /* @__PURE__ */ new Map(), c = (b) => {
    const B = a.get(n(b));
    if (B)
      return B;
    const N = r(b);
    if (N === void 0)
      throw new Error(p`The 3MF file is missing the model part ${b}.`);
    const P = new RegExp(`<model\\b(${Rn})>`, "i").exec(N)?.[1] ?? "", R = fd[dt(P, "unit") ?? "millimeter"];
    if (R === void 0)
      throw new Error(p("The 3MF file uses an unsupported unit."));
    const J = [...P.matchAll(/(?:^|\s)xmlns:([A-Za-z_][\w.-]*)\s*=\s*"([^"]*)"/g)].find((q) => q[2] === "http://schemas.microsoft.com/3dmanufacturing/production/2015/06")?.[1], E = /* @__PURE__ */ new Map();
    for (const q of N.matchAll(new RegExp(`<(?:[\\w]+:)?(basematerials|colorgroup)\\b(${Rn})>([\\s\\S]*?)</(?:[\\w]+:)?\\1\\s*>`, "gi"))) {
      const Y = dt(q[2], "id");
      Y && E.set(Y, [...q[3].matchAll(new RegExp(`<(?:[\\w]+:)?(?:base|color)\\b(${Rn})/?>`, "gi"))].map((ie) => md(dt(ie[1], "displaycolor") ?? dt(ie[1], "color")) ?? ""));
    }
    const j = (q, Y) => q === void 0 ? void 0 : E.get(q)?.[Number(Y ?? 0)] || void 0, Z = /* @__PURE__ */ new Map();
    for (const q of N.matchAll(new RegExp(`<object\\b(${Rn})>([\\s\\S]*?)</object\\s*>`, "gi"))) {
      const Y = dt(q[1], "id");
      if (!Y)
        continue;
      const ie = { name: dt(q[1], "name") !== void 0 ? dd(dt(q[1], "name")) : void 0, color: j(dt(q[1], "pid"), dt(q[1], "pindex")) }, le = /<mesh\b[^>]*>([\s\S]*?)<\/mesh\s*>/i.exec(q[2])?.[1];
      if (le !== void 0) {
        const ce = [];
        for (const m of le.matchAll(/<vertex\b([^>]*)\/?\s*>/gi))
          ce.push(...["x", "y", "z"].map((g) => Number(dt(m[1], g))));
        if (ce.some((m) => !Number.isFinite(m)))
          throw new Error(p("The 3MF file has invalid vertex coordinates."));
        const ue = [], d = [];
        for (const m of le.matchAll(/<triangle\b([^>]*)\/?\s*>/gi)) {
          const g = ["v1", "v2", "v3"].map((h) => Number(dt(m[1], h)));
          if (g.some((h) => !Number.isInteger(h) || h < 0 || h >= ce.length / 3))
            throw new Error(p("The 3MF file has a triangle that references a missing vertex."));
          if (ue.push(g), d.push(j(dt(m[1], "pid") ?? dt(q[1], "pid"), dt(m[1], "p1"))), ue.length * 9 > Un)
            throw new Error(p`The ${"3MF"} file has invalid or excessive triangle data.`);
        }
        ie.mesh = { vertices: ce, triangles: ue, colors: d };
      } else {
        const ce = /<components\b[^>]*>([\s\S]*?)<\/components\s*>/i.exec(q[2])?.[1] ?? "";
        ie.components = [...ce.matchAll(new RegExp(`<component\\b(${Rn})>`, "gi"))].map((ue) => ({ objectId: dt(ue[1], "objectid") ?? "", ...J && dt(ue[1], `${J}:path`) ? { path: dt(ue[1], `${J}:path`) } : {}, transform: Yo(dt(ue[1], "transform")) }));
      }
      Z.set(Y, ie);
    }
    const ne = new RegExp(`<build\\b${Rn}(?:/\\s*>|>([\\s\\S]*?)</build\\s*>)`, "i").exec(N), W = { unit: R, objects: Z, ...ne ? { build: ne[1] ?? "" } : {}, ...J ? { pathAttribute: `${J}:path` } : {} };
    return a.set(n(b), W), W;
  }, l = c(s), y = [];
  let w = 0;
  const k = (b, B, N, P, R) => {
    if (R > 64)
      throw new Error(p("The 3MF file nests components too deeply."));
    const J = B ? c(B) : l, E = J.objects.get(b);
    if (!E)
      throw new Error(p`The 3MF file references a missing object ${b}.`);
    if (P.color ?? (P.color = E.color), E.components) {
      for (const W of E.components)
        k(W.objectId, W.path ?? B, hd(N, W.transform), P, R + 1);
      return;
    }
    const j = E.mesh, Z = sa(N) < 0, ne = l.unit;
    if (sa(N) === 0)
      throw new Error(p("The 3MF file has an invalid transform."));
    if (P.color ?? (P.color = j.colors.find(Boolean)), w += j.triangles.length, w * 9 > Un)
      throw new Error(p`The ${"3MF"} file has invalid or excessive triangle data.`);
    for (const [W, q, Y] of j.triangles)
      for (const ie of Z ? [W, Y, q] : [W, q, Y]) {
        const le = j.vertices[3 * ie], ce = j.vertices[3 * ie + 1], ue = j.vertices[3 * ie + 2];
        P.positions.push((N[0] * le + N[1] * ce + N[2] * ue + N[3]) * ne, (N[4] * le + N[5] * ce + N[6] * ue + N[7]) * ne, (N[8] * le + N[9] * ce + N[10] * ue + N[11]) * ne);
      }
  }, S = l.build !== void 0 ? [...l.build.matchAll(new RegExp(`<item\\b(${Rn})>`, "gi"))].map((b) => ({ objectId: dt(b[1], "objectid") ?? "", path: l.pathAttribute ? dt(b[1], l.pathAttribute) : void 0, transform: Yo(dt(b[1], "transform")) })) : [...l.objects.keys()].map((b) => ({ objectId: b, path: void 0, transform: Yo(void 0) }));
  for (const b of S) {
    const N = { name: (b.path ? c(b.path) : l).objects.get(b.objectId)?.name?.trim() || p`Object ${b.objectId}`, positions: [], indices: [], ...b.path ? {} : { objectId: b.objectId } };
    k(b.objectId, b.path, b.transform, N, 0), y.push(N);
  }
  return Ps(y, "3MF");
}
const ht = 1e-3, gd = 1e-3, Hn = 1e-6, Wo = 1e-9, Go = 1e-12, yd = 1e-6, Xo = 1e-9, jt = (e) => e.replace(/[<>&"']/g, (t) => ({ "<": "&lt;", ">": "&gt;", "&": "&amp;", '"': "&quot;", "'": "&apos;" })[t]), Zr = (e, t) => {
  const o = e.trim().replace(/[^a-zA-Z0-9_-]+/g, "_").replace(/^_+|_+$/g, "") || t;
  return /^[a-zA-Z_]/.test(o) ? o : `_${o}`;
}, ut = (e) => {
  const t = Math.abs(e) < 1e-12 ? 0 : e;
  return Number(t.toFixed(9)).toString();
}, Ln = (e) => `${ut(e[0])} ${ut(e[1])} ${ut(e[2])}`;
function bd(e) {
  const t = /^#([0-9a-f]{2})([0-9a-f]{2})([0-9a-f]{2})$/i.exec(e.trim());
  return t ? `${ut(parseInt(t[1], 16) / 255)} ${ut(parseInt(t[2], 16) / 255)} ${ut(parseInt(t[3], 16) / 255)} 1` : "0.8 0.8 0.8 1";
}
function wd(e, t) {
  const n = e.indices.length / 3, o = new Uint8Array(84 + n * 50), r = new DataView(o.buffer);
  o.set(new TextEncoder().encode("CrispCAD URDF | metres")), r.setUint32(80, n, !0);
  const s = e.positions, i = e.indices, a = t[0], c = t[1], l = t[2];
  let y = 84;
  for (let w = 0; w < i.length; w += 3) {
    const k = i[w] * 3, S = i[w + 1] * 3, b = i[w + 2] * 3, B = s[k] * ht - a, N = s[k + 1] * ht - c, P = s[k + 2] * ht - l, R = s[S] * ht - a, J = s[S + 1] * ht - c, E = s[S + 2] * ht - l, j = s[b] * ht - a, Z = s[b + 1] * ht - c, ne = s[b + 2] * ht - l, W = R - B, q = J - N, Y = E - P, ie = j - B, le = Z - N, ce = ne - P, ue = q * ce - Y * le, d = Y * ie - W * ce, m = W * le - q * ie, g = Math.hypot(ue, d, m) || 1;
    r.setFloat32(y, ue / g, !0), r.setFloat32(y + 4, d / g, !0), r.setFloat32(y + 8, m / g, !0), r.setFloat32(y + 12, B, !0), r.setFloat32(y + 16, N, !0), r.setFloat32(y + 20, P, !0), r.setFloat32(y + 24, R, !0), r.setFloat32(y + 28, J, !0), r.setFloat32(y + 32, E, !0), r.setFloat32(y + 36, j, !0), r.setFloat32(y + 40, Z, !0), r.setFloat32(y + 44, ne, !0), y += 50;
  }
  return o;
}
const xd = (e) => {
  const t = Math.hypot(e[0], e[1], e[2]);
  return t > 1e-12 ? [e[0] / t, e[1] / t, e[2] / t] : [0, 0, 1];
};
function Md(e, t, n = {}) {
  const o = t.filter((d) => !d.reference && !d.hole && d.indices.length > 0);
  if (!o.length)
    throw new Error(p("The design has no solid triangles to export"));
  const r = Zr(n.name ?? e.title ?? "robot", "robot"), s = (n.meshDir ?? "meshes").replace(/^\/+|\/+$/g, "") || "meshes", i = gn().densityKgM3, a = /* @__PURE__ */ new Set(["world"]), c = /* @__PURE__ */ new Map(), l = /* @__PURE__ */ new Map();
  for (const d of o) {
    l.set(d.id, d);
    const m = Zr(d.name || d.id, "link");
    let g = m, h = 2;
    for (; a.has(g); )
      g = `${m}_${h++}`;
    a.add(g), c.set(d.id, g);
  }
  const y = (e.joints ?? []).filter((d) => l.has(d.bodyA) && l.has(d.bodyB)), w = /* @__PURE__ */ new Map();
  for (const d of o)
    w.set(d.id, []);
  for (const d of y)
    w.get(d.bodyA).push({ joint: d, other: d.bodyB, reversed: !1 }), w.get(d.bodyB).push({ joint: d, other: d.bodyA, reversed: !0 });
  const k = [...o].sort((d, m) => {
    const g = e.nodes[d.id]?.physics?.motion === "static" ? 0 : 1, h = e.nodes[m.id]?.physics?.motion === "static" ? 0 : 1;
    return g - h;
  }).map((d) => d.id), S = /* @__PURE__ */ new Set(), b = [], B = [], N = /* @__PURE__ */ new Set(), P = /* @__PURE__ */ new Map(), R = (d, m) => {
    const g = e.nodes[d.bodyA], h = e.nodes[d.bodyB], $ = m ? h : g, T = m ? d.anchorB : d.anchorA, O = m ? d.axisB : d.axisA, G = $ ? cr(T, $.transform) : T, V = $ ? jn(O, $.transform.rotation) : O, Q = xd(m ? [-V[0], -V[1], -V[2]] : V);
    return {
      anchorM: [G[0] * ht, G[1] * ht, G[2] * ht],
      axisWorld: Q
    };
  };
  for (const d of k) {
    if (S.has(d))
      continue;
    S.add(d), b.push(d), P.set(d, [0, 0, 0]);
    const m = [d];
    for (; m.length; ) {
      const g = m.shift();
      for (const h of w.get(g) ?? []) {
        if (S.has(h.other))
          continue;
        S.add(h.other), N.add(h.joint.id);
        const { anchorM: $, axisWorld: T } = R(h.joint, h.reversed);
        P.set(h.other, $), B.push({
          joint: h.joint,
          parentId: g,
          childId: h.other,
          reversed: h.reversed,
          anchorM: $,
          axisWorld: T
        }), m.push(h.other);
      }
    }
  }
  const J = y.filter((d) => !N.has(d.id)).map((d) => d.id), E = Ua(o), j = new Map(E.map((d) => [d.id, d])), Z = {}, ne = [], W = ['<?xml version="1.0" encoding="UTF-8"?>'];
  if (n.credits?.length)
    for (const d of n.credits)
      W.push(`<!-- ${d.replace(/--/g, "- -")} -->`);
  J.length && W.push(`<!-- Note: URDF is a kinematic tree; closed-loop joints omitted: ${J.map((d) => d.replace(/--/g, "- -")).join(", ")} -->`), W.push(`<robot name="${jt(r)}">`);
  const q = b.length > 1;
  q && W.push('  <link name="world"/>');
  let Y = 0;
  for (const d of o) {
    const m = c.get(d.id), g = P.get(d.id) ?? [0, 0, 0], h = `${s}/${m}.stl`;
    Z[h] = wd(d, g);
    const $ = e.nodes[d.id], T = $?.physics?.densityKgM3 ?? i, O = $?.physics?.massOverride, G = j.get(d.id), V = G ? Ja(G, T) : null, Q = V ? Math.max(Wo, Math.abs(V.massG) * gd) : Wo, K = O?.massKg !== void 0 ? Math.max(Wo, O.massKg) : Q;
    Y += K;
    const ae = O?.centerOfMassMm && $ ? cr(O.centerOfMassMm, $.transform) : V ? V.centroidMm : null, ee = ae ? [
      ae[0] * ht - g[0],
      ae[1] * ht - g[1],
      ae[2] * ht - g[2]
    ] : [0, 0, 0];
    let H = V?.inertiaKgMm2;
    if (O?.inertiaKgMm2 && $) {
      const [xe, z, he] = O.inertiaKgMm2, ge = jn([1, 0, 0], $.transform.rotation), me = jn([0, 1, 0], $.transform.rotation), we = jn([0, 0, 1], $.transform.rotation);
      H = [0, 1, 2].map((Ce) => [0, 1, 2].map((ve) => ge[Ce] * xe * ge[ve] + me[Ce] * z * me[ve] + we[Ce] * he * we[ve]));
    } else if (O?.massKg !== void 0 && H && Q > 0) {
      const xe = K / Q;
      H = H.map((z) => z.map((he) => he * xe));
    }
    const te = Math.max(Go, (H?.[0]?.[0] ?? 0) * Hn), ye = Math.max(Go, (H?.[1]?.[1] ?? 0) * Hn), De = Math.max(Go, (H?.[2]?.[2] ?? 0) * Hn), Ve = (H?.[0]?.[1] ?? 0) * Hn, L = (H?.[0]?.[2] ?? 0) * Hn, D = (H?.[1]?.[2] ?? 0) * Hn;
    W.push(`  <link name="${jt(m)}">`), W.push("    <inertial>"), W.push(`      <origin xyz="${Ln(ee)}" rpy="0 0 0"/>`), W.push(`      <mass value="${ut(K)}"/>`), W.push(`      <inertia ixx="${ut(te)}" ixy="${ut(Ve)}" ixz="${ut(L)}" iyy="${ut(ye)}" iyz="${ut(D)}" izz="${ut(De)}"/>`), W.push("    </inertial>"), W.push("    <visual>"), W.push('      <origin xyz="0 0 0" rpy="0 0 0"/>'), W.push(`      <geometry><mesh filename="${jt(h)}"/></geometry>`), W.push(`      <material name="${jt(m)}_mat"><color rgba="${bd(d.color)}"/></material>`), W.push("    </visual>");
    const U = $?.physics?.collisionMode ?? "compound";
    if (U === "box") {
      const xe = [
        (d.bounds.min[0] + d.bounds.max[0]) * 0.5 * ht - g[0],
        (d.bounds.min[1] + d.bounds.max[1]) * 0.5 * ht - g[1],
        (d.bounds.min[2] + d.bounds.max[2]) * 0.5 * ht - g[2]
      ], z = [
        Math.max(1e-6, (d.bounds.max[0] - d.bounds.min[0]) * ht),
        Math.max(1e-6, (d.bounds.max[1] - d.bounds.min[1]) * ht),
        Math.max(1e-6, (d.bounds.max[2] - d.bounds.min[2]) * ht)
      ];
      W.push("    <collision>"), W.push(`      <origin xyz="${Ln(xe)}" rpy="0 0 0"/>`), W.push(`      <geometry><box size="${Ln(z)}"/></geometry>`), W.push("    </collision>");
    } else U !== "none" && (W.push("    <collision>"), W.push('      <origin xyz="0 0 0" rpy="0 0 0"/>'), W.push(`      <geometry><mesh filename="${jt(h)}"/></geometry>`), W.push("    </collision>"));
    W.push("  </link>"), ne.push({ id: d.id, linkName: m, meshFile: h, massKg: K, originM: g });
  }
  const ie = /* @__PURE__ */ new Set(), le = /* @__PURE__ */ new Map(), ce = /* @__PURE__ */ new Map();
  for (const d of B) {
    const m = Zr(d.joint.id, "joint");
    let g = m, h = 2;
    for (; ie.has(g); )
      g = `${m}_${h++}`;
    ie.add(g), le.set(d.joint.id, g), ce.set(d.joint.id, d.reversed);
  }
  const ue = [];
  if (q)
    for (const d of b) {
      const m = c.get(d), g = Zr(`world_to_${m}`, "world_joint");
      W.push(`  <joint name="${jt(g)}" type="fixed">`), W.push('    <parent link="world"/>'), W.push(`    <child link="${jt(m)}"/>`), W.push('    <origin xyz="0 0 0" rpy="0 0 0"/>'), W.push("  </joint>"), ue.push({ id: g, urdfName: g, type: "fixed", parent: "world", child: m });
    }
  for (const d of B) {
    const { joint: m, parentId: g, childId: h, reversed: $, anchorM: T, axisWorld: O } = d, G = c.get(g), V = c.get(h), Q = P.get(g) ?? [0, 0, 0], K = [
      T[0] - Q[0],
      T[1] - Q[1],
      T[2] - Q[2]
    ], ae = le.get(m.id);
    if (m.kind === "pivot") {
      const te = `${ae}_pivot_x`, ye = `${ae}_pivot_y`;
      for (const D of [te, ye])
        W.push(`  <link name="${jt(D)}">`), W.push("    <inertial>"), W.push('      <origin xyz="0 0 0" rpy="0 0 0"/>'), W.push(`      <mass value="${ut(yd)}"/>`), W.push(`      <inertia ixx="${ut(Xo)}" ixy="0" ixz="0" iyy="${ut(Xo)}" iyz="0" izz="${ut(Xo)}"/>`), W.push("    </inertial>"), W.push("  </link>");
      const De = [
        [`${ae}_rx`, G, te, K, [1, 0, 0]],
        [`${ae}_ry`, te, ye, [0, 0, 0], [0, 1, 0]],
        [`${ae}_rz`, ye, V, [0, 0, 0], [0, 0, 1]]
      ], Ve = m.coneAngle !== void 0, L = Ve ? "revolute" : "continuous";
      for (const [D, U, xe, z, he] of De)
        W.push(`  <joint name="${jt(D)}" type="${L}">`), W.push(`    <parent link="${jt(U)}"/>`), W.push(`    <child link="${jt(xe)}"/>`), W.push(`    <origin xyz="${Ln(z)}" rpy="0 0 0"/>`), W.push(`    <axis xyz="${Ln(he)}"/>`), Ve ? W.push(`    <limit lower="${ut(-m.coneAngle)}" upper="${ut(m.coneAngle)}" effort="10" velocity="6"/>`) : W.push('    <limit effort="10" velocity="6"/>'), W.push("  </joint>");
      ue.push({ id: m.id, urdfName: ae, type: "pivot-3dof", parent: G, child: V });
      continue;
    }
    const ee = m.limits ? $ ? [-m.limits[1], -m.limits[0]] : m.limits : void 0;
    let H;
    if (m.kind === "fixed" ? H = "fixed" : m.kind === "slider" ? H = "prismatic" : H = ee ? "revolute" : "continuous", W.push(`  <joint name="${jt(ae)}" type="${H}">`), W.push(`    <parent link="${jt(G)}"/>`), W.push(`    <child link="${jt(V)}"/>`), W.push(`    <origin xyz="${Ln(K)}" rpy="0 0 0"/>`), H !== "fixed" && W.push(`    <axis xyz="${Ln(O)}"/>`), H === "revolute" && ee)
      W.push(`    <limit lower="${ut(ee[0])}" upper="${ut(ee[1])}" effort="10" velocity="6"/>`);
    else if (H === "continuous")
      W.push('    <limit effort="10" velocity="6"/>');
    else if (H === "prismatic") {
      const te = (ee ? ee[0] : -1e3) * ht, ye = (ee ? ee[1] : 1e3) * ht;
      W.push(`    <limit lower="${ut(te)}" upper="${ut(ye)}" effort="50" velocity="1"/>`);
    }
    if (m.gearMesh && le.has(m.gearMesh.joint)) {
      const te = le.get(m.gearMesh.joint), ye = $ !== !!ce.get(m.gearMesh.joint) ? -1 : 1, De = m.gearMesh.ratio * ye;
      W.push(`    <mimic joint="${jt(te)}" multiplier="${ut(De)}" offset="0"/>`);
    }
    W.push("  </joint>"), ue.push({ id: m.id, urdfName: ae, type: H, parent: G, child: V });
  }
  return W.push("</robot>"), {
    urdf: `${W.join(`
`)}
`,
    meshes: Z,
    report: {
      robotName: r,
      links: ne,
      joints: ue,
      omittedLoopJoints: J,
      totalMassKg: Y
    }
  };
}
function Lh(e, t, n = {}) {
  const { urdf: o, meshes: r, report: s } = Md(e, t, n), i = {
    [`${s.robotName}.urdf`]: Qt(o),
    ...r
  }, a = jr(i);
  if (a.byteLength > 64 * 1024 * 1024)
    throw new Error(p("The URDF archive exceeds 64 MiB; no export was delivered."));
  return { bytes: a, report: s };
}
const mt = 1e-3, $d = 1e-3, Zn = 1e-6, Ho = 1e-9, Zo = 1e-12;
function Ye(e) {
  return e.replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;").replace(/"/g, "&quot;");
}
function xr(e, t) {
  const n = e.trim().replace(/[^a-zA-Z0-9_]+/g, "_").replace(/^_+|_+$/g, "");
  return n ? /^[0-9]/.test(n) ? `_${n}` : n : t;
}
function ia(e, t) {
  let n = e, o = 2;
  for (; t.has(n); )
    n = `${e}_${o++}`;
  return t.add(n), n;
}
function Et(e) {
  return !Number.isFinite(e) || Math.abs(e) < 1e-12 ? "0" : Number(e.toFixed(9)).toString();
}
function An(e) {
  return e.map(Et).join(" ");
}
function kd(e) {
  const t = /^#?([0-9a-f]{6})$/i.exec(e.trim());
  if (!t)
    return "0.7 0.72 0.75 1";
  const n = parseInt(t[1], 16), o = (n >> 16 & 255) / 255, r = (n >> 8 & 255) / 255, s = (n & 255) / 255;
  return `${Et(o)} ${Et(r)} ${Et(s)} 1`;
}
function vd(e) {
  const t = Math.hypot(e[0], e[1], e[2]);
  return t > 1e-12 ? [e[0] / t, e[1] / t, e[2] / t] : [0, 0, 1];
}
function Sd(e, t) {
  const { positions: n, indices: o } = e, r = Math.floor(o.length / 3), s = new ArrayBuffer(84 + r * 50), i = new DataView(s), a = new TextEncoder().encode(`CrispCAD MJCF mesh (m): ${e.name}`.slice(0, 79));
  new Uint8Array(s, 0, a.length).set(a), i.setUint32(80, r, !0);
  let c = 84;
  for (let l = 0; l < o.length; l += 3) {
    const y = o[l] * 3, w = o[l + 1] * 3, k = o[l + 2] * 3, S = n[y] * mt - t[0], b = n[y + 1] * mt - t[1], B = n[y + 2] * mt - t[2], N = n[w] * mt - t[0], P = n[w + 1] * mt - t[1], R = n[w + 2] * mt - t[2], J = n[k] * mt - t[0], E = n[k + 1] * mt - t[1], j = n[k + 2] * mt - t[2], Z = N - S, ne = P - b, W = R - B, q = J - S, Y = E - b, ie = j - B;
    let le = ne * ie - W * Y, ce = W * q - Z * ie, ue = Z * Y - ne * q;
    const d = Math.hypot(le, ce, ue);
    d > 0 ? (le /= d, ce /= d, ue /= d) : (le = 0, ce = 0, ue = 0), i.setFloat32(c, le, !0), c += 4, i.setFloat32(c, ce, !0), c += 4, i.setFloat32(c, ue, !0), c += 4, i.setFloat32(c, S, !0), c += 4, i.setFloat32(c, b, !0), c += 4, i.setFloat32(c, B, !0), c += 4, i.setFloat32(c, N, !0), c += 4, i.setFloat32(c, P, !0), c += 4, i.setFloat32(c, R, !0), c += 4, i.setFloat32(c, J, !0), c += 4, i.setFloat32(c, E, !0), c += 4, i.setFloat32(c, j, !0), c += 4, i.setUint16(c, 0, !0), c += 2;
  }
  return new Uint8Array(s);
}
function Ad(e, t, n = {}) {
  const o = t.filter((O) => !O.reference && !O.hole && O.indices.length > 0);
  if (!o.length)
    throw new Error(p("There are no solid bodies to export"));
  const r = xr(n.name ?? e.title ?? "crispcad_model", "crispcad_model"), s = (n.meshDir ?? "meshes").replace(/^\/+|\/+$/g, "") || "meshes", i = du(e), a = new Map(o.map((O) => [O.id, O])), c = /* @__PURE__ */ new Set(), l = /* @__PURE__ */ new Map();
  for (const O of o)
    l.set(O.id, ia(xr(O.name, `body_${O.id.slice(0, 6)}`), c));
  const y = (e.joints ?? []).filter((O) => a.has(O.bodyA) && a.has(O.bodyB)), w = /* @__PURE__ */ new Map();
  for (const O of o)
    w.set(O.id, []);
  for (const O of y)
    w.get(O.bodyA).push(O), w.get(O.bodyB).push(O);
  const k = /* @__PURE__ */ new Set(), S = /* @__PURE__ */ new Map(), b = /* @__PURE__ */ new Set(), B = [], N = [], P = (O) => e.nodes[O]?.physics?.motion === "static", R = [...o.map((O) => O.id)].sort((O, G) => Number(P(G)) - Number(P(O))), J = (O, G) => {
    const V = G ? O.bodyB : O.bodyA, Q = e.nodes[V], K = G ? O.anchorB : O.anchorA, ae = G ? O.axisB : O.axisA, ee = Q ? cr(K, Q.transform) : K, H = Q ? jn(ae, Q.transform.rotation) : ae, te = vd(G ? [-H[0], -H[1], -H[2]] : H);
    return {
      anchorWorldM: [ee[0] * mt, ee[1] * mt, ee[2] * mt],
      axisWorld: te
    };
  };
  for (const O of R) {
    if (k.has(O))
      continue;
    k.add(O), N.push(O);
    const G = [O];
    for (; G.length; ) {
      const V = G.shift();
      for (const Q of w.get(V) ?? []) {
        if (b.has(Q.id))
          continue;
        const K = Q.bodyA === V ? Q.bodyB : Q.bodyA;
        if (k.has(K))
          continue;
        k.add(K), b.add(Q.id);
        const ae = Q.bodyB === V, { anchorWorldM: ee, axisWorld: H } = J(Q, ae), te = S.get(V) ?? [];
        te.push({ joint: Q, parentId: V, childId: K, flipped: ae, anchorWorldM: ee, axisWorld: H }), S.set(V, te), G.push(K);
      }
    }
  }
  for (const O of y)
    b.has(O.id) || B.push(O);
  const E = /* @__PURE__ */ new Map();
  for (const O of N) {
    E.set(O, [0, 0, 0]);
    const G = [O];
    for (; G.length; ) {
      const V = G.pop();
      for (const Q of S.get(V) ?? [])
        E.set(Q.childId, Q.anchorWorldM), G.push(Q.childId);
    }
  }
  const j = Ua(o), Z = new Map(j.map((O) => [O.id, O])), ne = gn().densityKgM3, W = {}, q = /* @__PURE__ */ new Set(), Y = /* @__PURE__ */ new Map(), ie = [];
  let le = 0;
  const ce = ['<?xml version="1.0" encoding="utf-8"?>'];
  ce.push("<!-- Generated by CrispCAD (MJCF / MuJoCo XML) -->");
  for (const O of n.credits ?? [])
    ce.push(`<!-- ${O.replace(/--/g, "- -")} -->`);
  ce.push(`<mujoco model="${Ye(r)}">`), ce.push(`  <compiler angle="radian" meshdir="${Ye(s)}" autolimits="true"/>`), ce.push(`  <option gravity="${An(i.gravity)}" timestep="0.005"/>`), ce.push("  <asset>");
  for (const O of o) {
    const G = l.get(O.id), V = E.get(O.id) ?? [0, 0, 0], Q = `${G}.stl`;
    W[`${s}/${Q}`] = Sd(O, V), ce.push(`    <mesh name="${Ye(G)}_mesh" file="${Ye(Q)}"/>`);
  }
  ce.push("  </asset>");
  const ue = (O, G, V, Q) => {
    const K = a.get(O), ae = e.nodes[O], ee = l.get(O), H = E.get(O) ?? [0, 0, 0], te = [
      H[0] - G[0],
      H[1] - G[1],
      H[2] - G[2]
    ];
    if (ce.push(`${Q}<body name="${Ye(ee)}" pos="${An(te)}">`), !V)
      P(O) || ce.push(`${Q}  <freejoint name="${Ye(ee)}_free"/>`);
    else if (V.joint.kind !== "fixed") {
      const _e = V.joint, qe = ia(xr(_e.control?.port ? `joint_${_e.control.port}` : `${_e.kind}_${ee}`, `joint_${_e.id.slice(0, 6)}`), q);
      Y.set(_e.id, qe);
      const bt = _e.kind === "hinge" ? "hinge" : _e.kind === "slider" ? "slide" : "ball", gt = [`name="${Ye(qe)}"`, `type="${bt}"`, 'pos="0 0 0"'];
      if (bt !== "ball" && gt.push(`axis="${An(V.axisWorld)}"`), _e.limits && (_e.kind === "hinge" || _e.kind === "slider")) {
        const nt = _e.kind === "slider" ? mt : 1, [qt, Kt] = V.flipped ? [-_e.limits[1] * nt, -_e.limits[0] * nt] : [_e.limits[0] * nt, _e.limits[1] * nt];
        gt.push('limited="true"', `range="${Et(qt)} ${Et(Kt)}"`);
      } else _e.kind === "pivot" && _e.coneAngle !== void 0 && gt.push('limited="true"', `range="0 ${Et(_e.coneAngle)}"`);
      if (_e.spring && (_e.spring.stiffness > 0 && gt.push(`stiffness="${Et(_e.spring.stiffness)}"`), _e.spring.damping > 0 && gt.push(`damping="${Et(_e.spring.damping)}"`), _e.spring.rest !== void 0)) {
        const nt = (_e.kind === "slider" ? _e.spring.rest * mt : _e.spring.rest) * (V.flipped ? -1 : 1);
        gt.push(`springref="${Et(nt)}"`);
      }
      if (ce.push(`${Q}  <joint ${gt.join(" ")}/>`), _e.drive) {
        const nt = Et(_e.drive.maxEffort);
        _e.drive.mode === "position" ? ie.push(`    <position name="${Ye(qe)}_act" joint="${Ye(qe)}" kp="20" forcerange="-${nt} ${nt}"/>`) : _e.drive.mode === "velocity" ? ie.push(`    <velocity name="${Ye(qe)}_act" joint="${Ye(qe)}" kv="5" forcerange="-${nt} ${nt}"/>`) : ie.push(`    <motor name="${Ye(qe)}_act" joint="${Ye(qe)}" ctrlrange="-${nt} ${nt}" forcerange="-${nt} ${nt}"/>`);
      } else if (_e.control?.port) {
        const nt = _e.kind === "slider" ? "10" : "1";
        ie.push(`    <velocity name="${Ye(qe)}_motor" joint="${Ye(qe)}" kv="5" forcerange="-${nt} ${nt}"/>`);
      }
    }
    const ye = ae?.physics?.densityKgM3 ?? ne, De = ae?.physics?.massOverride, Ve = Z.get(O), L = Ve ? Ja(Ve, ye) : null, D = L ? Math.max(Ho, Math.abs(L.massG) * $d) : Ho, U = De?.massKg !== void 0 ? Math.max(Ho, De.massKg) : D;
    le += U;
    const xe = De?.centerOfMassMm && ae ? cr(De.centerOfMassMm, ae.transform) : L ? L.centroidMm : null, z = xe ? [xe[0] * mt - H[0], xe[1] * mt - H[1], xe[2] * mt - H[2]] : [0, 0, 0];
    let he = L?.inertiaKgMm2;
    if (De?.inertiaKgMm2 && ae) {
      const [_e, qe, bt] = De.inertiaKgMm2, gt = jn([1, 0, 0], ae.transform.rotation), nt = jn([0, 1, 0], ae.transform.rotation), qt = jn([0, 0, 1], ae.transform.rotation);
      he = [0, 1, 2].map((Kt) => [0, 1, 2].map((Mn) => gt[Kt] * _e * gt[Mn] + nt[Kt] * qe * nt[Mn] + qt[Kt] * bt * qt[Mn]));
    } else if (De?.massKg !== void 0 && he && D > 0) {
      const _e = U / D;
      he = he.map((qe) => qe.map((bt) => bt * _e));
    }
    const ge = Math.max(Zo, (he?.[0]?.[0] ?? 0) * Zn), me = Math.max(Zo, (he?.[1]?.[1] ?? 0) * Zn), we = Math.max(Zo, (he?.[2]?.[2] ?? 0) * Zn), Ce = (he?.[0]?.[1] ?? 0) * Zn, ve = (he?.[0]?.[2] ?? 0) * Zn, Ne = (he?.[1]?.[2] ?? 0) * Zn;
    ce.push(`${Q}  <inertial pos="${An(z)}" mass="${Et(U)}" fullinertia="${An([ge, me, we, Ce, ve, Ne])}"/>`);
    const Re = ae?.physics?.collisionMode ?? "compound", Ue = ae?.physics?.friction ?? gn().friction, Ge = kd(K.color);
    if (Re === "none")
      ce.push(`${Q}  <geom name="${Ye(ee)}_visual" type="mesh" mesh="${Ye(ee)}_mesh" rgba="${Ge}" contype="0" conaffinity="0"/>`);
    else if (Re === "box") {
      ce.push(`${Q}  <geom name="${Ye(ee)}_visual" type="mesh" mesh="${Ye(ee)}_mesh" rgba="${Ge}" contype="0" conaffinity="0"/>`);
      const _e = [
        (K.bounds.min[0] + K.bounds.max[0]) * 0.5 * mt - H[0],
        (K.bounds.min[1] + K.bounds.max[1]) * 0.5 * mt - H[1],
        (K.bounds.min[2] + K.bounds.max[2]) * 0.5 * mt - H[2]
      ], qe = [
        Math.max(1e-5, (K.bounds.max[0] - K.bounds.min[0]) * 0.5 * mt),
        Math.max(1e-5, (K.bounds.max[1] - K.bounds.min[1]) * 0.5 * mt),
        Math.max(1e-5, (K.bounds.max[2] - K.bounds.min[2]) * 0.5 * mt)
      ];
      ce.push(`${Q}  <geom name="${Ye(ee)}_col" type="box" pos="${An(_e)}" size="${An(qe)}" friction="${Et(Ue)} 0.005 0.0001" rgba="0 0 0 0"/>`);
    } else
      ce.push(`${Q}  <geom name="${Ye(ee)}_geom" type="mesh" mesh="${Ye(ee)}_mesh" rgba="${Ge}" friction="${Et(Ue)} 0.005 0.0001"/>`);
    for (const _e of S.get(O) ?? [])
      ue(_e.childId, H, _e, `${Q}  `);
    ce.push(`${Q}</body>`);
  };
  ce.push("  <worldbody>"), i.ground !== !1 && ce.push(`    <geom name="ground" type="plane" pos="0 0 0" size="2 2 0.01" friction="${Et(i.groundFriction)} 0.005 0.0001" rgba="0.85 0.87 0.9 1"/>`);
  for (const O of N)
    ue(O, [0, 0, 0], void 0, "    ");
  ce.push("  </worldbody>");
  const d = /* @__PURE__ */ new Set(), m = [], g = (O, G) => {
    if (O === G || !l.has(O) || !l.has(G))
      return;
    const V = O < G ? `${O}\0${G}` : `${G}\0${O}`;
    d.has(V) || (d.add(V), m.push(`    <exclude body1="${Ye(l.get(O))}" body2="${Ye(l.get(G))}"/>`));
  };
  for (const [O, G] of i.collisionExclusions ?? [])
    g(O, G);
  for (const O of y)
    (O.collideConnected === !1 || i.ignoreJointedCollisions === !0 && O.collideConnected !== !0) && g(O.bodyA, O.bodyB);
  m.length && (ce.push("  <contact>"), ce.push(...m), ce.push("  </contact>"));
  const h = [], $ = [], T = [];
  for (const O of B) {
    const G = l.get(O.bodyA), V = l.get(O.bodyB), Q = `loop_${xr(O.id, "joint")}`;
    if ($.push(O.id), O.kind === "fixed")
      h.push(`    <weld name="${Ye(Q)}" body1="${Ye(G)}" body2="${Ye(V)}"/>`);
    else {
      const { anchorWorldM: K } = J(O, !1), ae = E.get(O.bodyA) ?? [0, 0, 0], ee = [
        K[0] - ae[0],
        K[1] - ae[1],
        K[2] - ae[2]
      ];
      h.push(`    <connect name="${Ye(Q)}" body1="${Ye(G)}" body2="${Ye(V)}" anchor="${An(ee)}"/>`);
    }
  }
  for (const O of y) {
    if (O.kind !== "hinge" || !O.gearMesh)
      continue;
    const G = Y.get(O.id), V = Y.get(O.gearMesh.joint);
    if (!G || !V)
      continue;
    const Q = `gear_${xr(O.id, "pair")}`;
    T.push(O.id), h.push(`    <joint name="${Ye(Q)}" joint1="${Ye(V)}" joint2="${Ye(G)}" polycoef="0 ${Et(O.gearMesh.ratio)} 0 0 0"/>`);
  }
  return h.length && (ce.push("  <equality>"), ce.push(...h), ce.push("  </equality>")), ie.length && (ce.push("  <actuator>"), ce.push(...ie), ce.push("  </actuator>")), ce.push("</mujoco>"), {
    xml: `${ce.join(`
`)}
`,
    meshes: W,
    report: {
      modelName: r,
      bodyCount: o.length,
      treeJointCount: b.size,
      loopEqualityConstraints: $,
      gearEqualityConstraints: T,
      actuatorCount: ie.length,
      contactExclusionCount: m.length,
      totalMassKg: le
    }
  };
}
function Fh(e, t, n = {}) {
  const { xml: o, meshes: r, report: s } = Ad(e, t, n), i = { [`${s.modelName}.xml`]: Qt(o) };
  for (const [a, c] of Object.entries(r))
    i[a] = c;
  return { bytes: jr(i, { level: 6 }), report: s };
}
const ln = 1048576, Bh = Object.freeze({ maxFileBytes: 16 * ln, maxProjectJsonBytes: 16 * ln, maxEntries: 4096, maxExpandedBytes: 64 * ln, maxEntryBytes: 16 * ln, maxRatio: 1e3, maxNodes: 2e3, maxStates: 5001, maxDepth: 16, maxMeshCoordinates: 75e4 }), vc = Object.freeze({ maxFileBytes: 64 * ln, maxProjectJsonBytes: 64 * ln, maxEntries: 4096, maxExpandedBytes: 256 * ln, maxEntryBytes: 64 * ln, maxRatio: 1e3, maxNodes: 1e4, maxStates: 5001, maxDepth: 32, maxMeshCoordinates: 3e6 }), Ed = ["com.layerling.project", "com.sketchforge.project"], Qo = 4, Ft = (e) => !!e && typeof e == "object" && !Array.isArray(e), rn = (e, t = 512) => typeof e == "string" && e.length > 0 && e.length <= t, We = (e) => {
  throw new Bt(p`The .lyl file is malformed: ${e}.`);
}, Cd = ["x", "z", "elevation", "rotation", "rotationX", "rotationZ"], Id = ["width", "depth", "height"];
function jd(e, t = vc) {
  if (!e.byteLength)
    throw new Bt(p("The .lyl file is empty."));
  if (e.byteLength > t.maxFileBytes)
    throw new Bt(p`The .lyl file is larger than ${Math.floor(t.maxFileBytes / ln)} MiB.`);
  if (e.find((q) => q > 32) === 123)
    throw new Bt(p("This is a plain-JSON layerling prototype file (format version 0). Open it in layerling and save it again to get a current .lyl file."));
  const o = hu(e, t), r = o.get("project.json") ?? We(p("project.json is missing"));
  if (r.size > t.maxProjectJsonBytes)
    throw new Bt(p`project.json in the .lyl file is larger than ${Math.floor(t.maxProjectJsonBytes / ln)} MiB.`);
  let s;
  try {
    s = JSON.parse(new TextDecoder("utf-8", { fatal: !0 }).decode(Ai(e, r)));
  } catch (q) {
    if (q instanceof Bt)
      throw q;
    We(p("project.json is not valid JSON"));
  }
  Ft(s) || We(p("project.json is not an object"));
  const i = s;
  if (!Ed.includes(i.schema))
    throw new Bt(p`The .lyl file is not a layerling project (schema ${String(i.schema).slice(0, 60)}).`);
  const a = i.formatVersion, c = i.minimumReaderVersion ?? a;
  if ((!Number.isInteger(a) || a < 1 || !Number.isInteger(c) || c < 1) && We(p("the format version")), a > Qo || c > Qo)
    throw new Bt(p`The .lyl file needs a reader for format version ${Math.max(a, c)}; CrispCAD reads versions 1 to ${Qo}.`);
  const l = Ft(i.metadata) ? i.metadata : {};
  i.assets !== void 0 && !Array.isArray(i.assets) && We(p("the asset list"));
  const y = /* @__PURE__ */ new Map(), w = /* @__PURE__ */ new Map();
  for (const q of i.assets ?? []) {
    (!Ft(q) || !rn(q.id, 200) || !rn(q.kind, 64) || !rn(q.path, 400) || !Number.isInteger(q.byteLength) || q.byteLength < 0 || typeof q.sha256 != "string" || !/^[0-9a-f]{64}$/.test(q.sha256)) && We(p("an asset record"));
    const Y = q;
    y.has(Y.id) && We(p`asset ${Y.id} is listed twice`), Y.path.startsWith("assets/") || We(p`asset ${Y.id} lies outside assets/`);
    const ie = o.get(Y.path) ?? We(p`asset ${Y.id} is missing`);
    ie.size !== Y.byteLength && We(p`asset ${Y.id} has the wrong length`), Y.kind === "attachment" && a < 3 && We(p("attachments in a package older than version 3")), y.set(Y.id, Y), w.set(Y.id, ie);
  }
  const k = /* @__PURE__ */ new Map();
  for (const [q, Y] of w) {
    const ie = Ai(e, Y);
    Es(ie) !== y.get(q).sha256 && We(p`asset ${q} does not match its SHA-256`), (y.get(q).kind === "derived-mesh" || y.get(q).kind === "source") && k.set(q, ie);
  }
  const S = (q) => k.get(q) ?? We(p`asset ${q} is not geometry`);
  i.attachments !== void 0 && (Array.isArray(i.attachments) || We(p("the attachment list")), a < 3 && i.attachments.length && We(p("attachments in a package older than version 3"))), (!Array.isArray(i.states) || !i.states.length) && We(p("the state list"));
  const b = i.states;
  if (b.length > t.maxStates)
    throw new Bt(p`The .lyl file has more than ${t.maxStates} undo states.`);
  const B = /* @__PURE__ */ new Set();
  for (const q of b)
    (!Ft(q) || !rn(q.id, 200)) && We(p("a state")), B.has(q.id) && We(p("a state is listed twice")), B.add(q.id);
  let N = i.sceneStateId;
  if (N === void 0 && Ft(i.history) && Array.isArray(i.history.entries) && Number.isInteger(i.history.index)) {
    const q = i.history.entries[i.history.index];
    Ft(q) && (N = q.stateId);
  }
  N === void 0 && b.length === 1 && (N = b[0].id), (!rn(N, 200) || !B.has(N)) && We(p("the current state is missing"));
  const P = b.find((q) => q.id === N);
  if ((!Array.isArray(P.nodes) || !Array.isArray(P.rootNodeIds)) && We(p("the current state has no nodes")), P.nodes.length > t.maxNodes)
    throw new Bt(p`The .lyl file has more than ${t.maxNodes} objects.`);
  const R = /* @__PURE__ */ new Map();
  for (const q of P.nodes) {
    (!Ft(q) || !rn(q.nodeId, 1024) || !Ft(q.definition)) && We(p("an object node"));
    const Y = q, ie = Y.definition;
    R.has(Y.nodeId) && We(p`object ${String(Y.nodeId).slice(0, 80)} is listed twice`), rn(ie.kind, 64) || We(p`object ${String(ie.name ?? Y.nodeId).slice(0, 80)} has no kind`);
    for (const ce of Cd)
      ie[ce] !== void 0 && (typeof ie[ce] != "number" || !Number.isFinite(ie[ce]) || Math.abs(ie[ce]) > 1e7) && We(p`object ${String(ie.name ?? Y.nodeId).slice(0, 80)} has an invalid ${ce}`);
    for (const ce of Id)
      (typeof ie[ce] != "number" || !Number.isFinite(ie[ce]) || ie[ce] < 0 || ie[ce] > 1e7) && We(p`object ${String(ie.name ?? Y.nodeId).slice(0, 80)} has an invalid ${ce}`);
    if (Y.importedMesh !== void 0) {
      Ft(Y.importedMesh) || We(p("an imported mesh record"));
      const ce = Y.importedMesh;
      for (const ue of ["meshAssetId", "sourceAssetId"])
        ce[ue] !== void 0 && (!rn(ce[ue], 200) || !y.has(ce[ue])) && We(p`object ${String(ie.name ?? Y.nodeId).slice(0, 80)} refers to a missing asset`);
    }
    const le = Y.groupedShapeNodeIds ?? [];
    (!Array.isArray(le) || le.some((ce) => !rn(ce, 1024))) && We(p("a group member list")), R.set(Y.nodeId, { nodeId: Y.nodeId, objectType: typeof Y.objectType == "string" ? Y.objectType : "native", definition: ie, ...Y.importedMesh ? { importedMesh: Y.importedMesh } : {}, children: le, raw: Y });
  }
  const J = P.rootNodeIds;
  J.some((q) => typeof q != "string" || !R.has(q)) && We(p("a top-level object is missing")), new Set(J).size !== J.length && We(p("a top-level object is listed twice"));
  const E = /* @__PURE__ */ new Map();
  for (const q of R.values())
    for (const Y of q.children)
      R.has(Y) || We(p`group ${String(q.definition.name ?? q.nodeId).slice(0, 80)} has a missing member`), (E.has(Y) || J.includes(Y)) && We(p("an object belongs to two groups")), E.set(Y, q.nodeId);
  const j = (q) => {
    let Y = 0;
    for (let ie = q; ie !== void 0 && !(++Y > t.maxDepth + 1); ie = E.get(ie))
      ;
    return Y;
  };
  for (const q of R.keys())
    if (j(q) > t.maxDepth)
      throw new Bt(p`Groups in the .lyl file nest deeper than ${t.maxDepth} levels (or form a cycle).`);
  const Z = /* @__PURE__ */ new Set(), ne = (q) => {
    if (!Z.has(q)) {
      Z.add(q);
      for (const Y of R.get(q).children)
        ne(Y);
    }
  };
  J.forEach((q) => ne(q));
  for (const q of R.keys())
    Z.has(q) || We(p("an object belongs to no group and is not top-level"));
  const W = (q) => Array.isArray(q) ? q : [];
  return {
    name: rn(l.projectName, 200) ? l.projectName : "",
    formatVersion: a,
    schema: i.schema,
    ...typeof i.createdWithVersion == "string" ? { createdWithVersion: i.createdWithVersion.slice(0, 40) } : {},
    ...typeof l.units == "string" ? { units: l.units } : {},
    roots: J,
    nodes: R,
    assets: y,
    groups: W(i.groups).filter(Ft),
    features: W(i.features).filter(Ft),
    sketches: W(i.sketches).length,
    exactCad: W(i.exactCad).length,
    attachments: W(i.attachments).length,
    states: b.length,
    workplanes: W(i.workplanes).filter((q) => Ft(q) && q.kind !== "base").length,
    editor: Ft(i.editor) ? i.editor : void 0,
    thumbnail: o.has("thumbnail.png"),
    asset: S
  };
}
const Sc = [1, 0, 0, 0, 1, 0, 0, 0, 1], ar = (e, t) => {
  const n = new Array(9).fill(0);
  for (let o = 0; o < 3; o++)
    for (let r = 0; r < 3; r++)
      for (let s = 0; s < 3; s++)
        n[o * 3 + r] += e[o * 3 + s] * t[s * 3 + r];
  return n;
}, po = (e, t) => [e[0] * t[0] + e[1] * t[1] + e[2] * t[2], e[3] * t[0] + e[4] * t[1] + e[5] * t[2], e[6] * t[0] + e[7] * t[1] + e[8] * t[2]], Ac = (e, t) => [e[0] + t[0], e[1] + t[1], e[2] + t[2]], Ec = (e) => [e[0], e[3], e[6], e[1], e[4], e[7], e[2], e[5], e[8]];
function es(e, t) {
  const n = t * Math.PI / 180, o = Math.cos(n), r = Math.sin(n);
  return e === "x" ? [1, 0, 0, 0, o, -r, 0, r, o] : e === "y" ? [o, 0, r, 0, 1, 0, -r, 0, o] : [o, -r, 0, r, o, 0, 0, 0, 1];
}
const Ms = [1, 0, 0, 0, 0, -1, 0, 1, 0], Od = (e) => po(Ms, e), zn = (e) => Math.abs(e) < 1e-9 ? 0 : Number(e.toFixed(9)), Dd = { origin: [0, 0, 0], R: Sc, scale: [1, 1, 1] }, et = (e, t, n = 0) => typeof e[t] == "number" && Number.isFinite(e[t]) ? e[t] : n, Nd = (e) => typeof e.color == "string" && /^#[0-9a-fA-F]{6}$/.test(e.color) ? e.color.toLowerCase() : "#9aa7b4", Td = (e, t) => (typeof e.name == "string" && e.name.trim() ? e.name.trim() : t).replace(/[\u0000-\u001f]/g, " ").slice(0, 150), _d = /* @__PURE__ */ new Set(["id", "name", "kind", "color", "x", "z", "elevation", "size", "width", "depth", "height", "rotation", "rotationX", "rotationZ", "locked", "hidden", "hole", "steps", "segments", "transparent"]), Cc = (e) => e == null || e === !1 || e === 0 || e === "" || Array.isArray(e) && !e.length || typeof e == "object" && e !== null && !Array.isArray(e) && !Object.keys(e).length, Ut = (e, t) => {
  const n = Fa(e);
  return Ba({ ...n, values: { ...n.values, ...t } });
}, hn = 32, Pd = {
  box: { keys: ["radius"], build: (e, t, n, o) => ({ node: { kind: "box", size: [t, o, n] } }) },
  cylinder: { keys: [], build: (e, t, n, o, r) => Math.abs(t - o) < 1e-9 ? { node: { kind: "cylinder", radius: t / 2, height: n, segments: 64 } } : r(Ut("ellipse", { width: t, depth: o, height: n, segments: hn })) },
  ellipse: { keys: [], build: (e, t, n, o, r) => r(Ut("ellipse", { width: t, depth: o, height: n, segments: hn })) },
  sphere: { keys: [], build: (e, t, n, o) => ({ node: { kind: "sphere", radius: t / 2, segments: 48 }, scale: [1, o / t, n / t] }) },
  cone: { keys: ["topRadius", "baseRadius"], build: (e, t, n, o, r) => {
    const s = et(e, "baseRadius", t / 2), i = s > 0 ? et(e, "topRadius", 0) / s * t / 2 : 0, a = i > 1e-9 ? r(Ut("frustum", { bottomDiameter: t, topDiameter: 2 * i, height: n, segments: hn })) : r(Ut("cone", { diameter: t, height: n, segments: hn }));
    return a && { ...a, scale: [1, o / t, 1] };
  } },
  halfSphere: { keys: [], build: (e, t, n, o, r) => {
    const s = r(Ut("hemisphere", { radius: t / 2, profileSegments: 16, segments: hn }));
    return s && { ...s, scale: [1, o / t, n / (t / 2)] };
  } },
  paraboloid: { keys: [], build: (e, t, n, o, r) => {
    const s = r(Ut("paraboloid", { diameter: t, height: n, profileSegments: 16, segments: hn }));
    return s && { ...s, scale: [1, o / t, 1] };
  } },
  torus: { keys: ["torusTubeRatio"], build: (e, t, n, o, r) => {
    const s = n / 2, i = t / 2 - s;
    if (!(i > s * 0.05))
      return;
    const a = r(Ut("torus", { majorRadius: i, tubeRadius: s, segments: hn, tubeSegments: 24 }));
    return a && { ...a, scale: [1, o / t, 1] };
  } },
  tube: { keys: ["bevel"], build: (e, t, n, o, r) => {
    const s = et(e, "bevel", t / 4);
    if (!(s > 0 && s < t / 2))
      return;
    const i = r(Ut("tube", { outerDiameter: t, wallThickness: s, height: n, segments: hn }));
    return i && { ...i, scale: [1, o / t, 1] };
  } },
  polygon: { keys: ["sides", "polygonRoof"], build: (e, t, n, o, r) => {
    const s = Math.round(et(e, "sides", 6));
    if (s < 3 || s > 32)
      return;
    const i = r(Ut("polygon", { diameter: 2, height: n, sides: s }));
    if (!i)
      return;
    const a = Array.from({ length: s }, (w, k) => Math.sin(2 * Math.PI * k / s)), c = Array.from({ length: s }, (w, k) => -Math.cos(2 * Math.PI * k / s)), l = Math.max(...a) - Math.min(...a), y = Math.max(...c) - Math.min(...c);
    return { ...i, scale: [t / l, o / y, 1] };
  } },
  pyramid: { keys: ["sides", "topWidth", "topDepth"], build: (e, t, n, o, r) => {
    const s = Math.round(et(e, "sides", 4)), i = Math.max(0, et(e, "topWidth", 0)), a = Math.max(0, et(e, "topDepth", 0));
    if (!(s < 3 || s > 32))
      return s === 4 && i === 0 && a === 0 ? r(Ut("pyramid", { width: t, depth: o, height: n })) : { node: Ld(t, o, n, s, i, a), mesh: !0 };
  } },
  roundRoof: { keys: [], build: (e, t, n, o) => ({ node: Fd(t, o, n, Math.max(12, Math.min(64, Math.round(et(e, "segments", hn))))), mesh: !0 }) },
  text: { keys: ["text", "font", "bevel"], build: (e, t, n, o, r) => {
    const s = typeof e.text == "string" ? e.text.replace(/[\u0000-\u001f]/g, " ").trim() : "";
    if (!s || [...s].length > 48)
      return;
    const i = String(e.font ?? "").toLowerCase(), a = /serif/.test(i) ? "serif" : /mono/.test(i) ? "mono" : /block/.test(i) && /^[A-Z0-9 .-]{1,24}$/i.test(s) ? "block" : "sans", c = Math.min(40, Math.max(3, o)), l = Math.min(8, Math.max(0.5, n)), y = Fa("text"), w = r(Ba({ ...y, text: s, font: a, values: { ...y.values, textHeight: c, textDepth: l } }));
    return w && { ...w, scale: [1, o / c, n / l] };
  } },
  wedge: { keys: [], build: (e, t, n, o, r) => r(Ut("wedge", { width: t, depth: o, height: n })) },
  // Layerling rounds the upright edges only (topBottomFillet rounds top and bottom, listed if set);
  // CrispCAD's rounded-box rounds every edge, so the body is built as a prism mesh of that outline.
  roundedBox: { keys: ["cornerFillet", "roundedBoxQuality"], build: (e, t, n, o) => ({ node: Rd(t, o, n, Math.min(Math.max(et(e, "cornerFillet", 0), 0), t / 2, o / 2), Math.max(2, Math.min(32, Math.round(et(e, "roundedBoxQuality", 8))))), mesh: !0 }) },
  slot: { keys: ["bevel"], build: (e, t, n, o, r) => t >= o ? r(Ut("capsule", { length: t, width: o, height: n, segments: 24 })) : void 0 }
};
function Rd(e, t, n, o, r) {
  const s = [], i = [[e / 2 - o, t / 2 - o, 0], [-e / 2 + o, t / 2 - o, 90], [-e / 2 + o, -t / 2 + o, 180], [e / 2 - o, -t / 2 + o, 270]];
  for (const [w, k, S] of i)
    for (let b = 0; b <= (o > 0 ? r : 0); b++) {
      const B = (S + 90 * b / r) * Math.PI / 180;
      s.push([w + o * Math.cos(B), k + o * Math.sin(B)]);
    }
  const a = [], c = s.length, l = -n / 2, y = n / 2;
  for (let w = 0; w < c; w++) {
    const [k, S] = s[w], [b, B] = s[(w + 1) % c];
    a.push(0, 0, y, k, S, y, b, B, y, 0, 0, l, b, B, l, k, S, l, k, S, l, b, B, l, b, B, y, k, S, l, b, B, y, k, S, y);
  }
  return { kind: "mesh", positions: a.map(zn), indices: yo(a) };
}
function Ld(e, t, n, o, r, s) {
  const i = (k, S) => {
    if (o === 4)
      return [[-k, -S], [k, -S], [k, S], [-k, S]];
    const b = Array.from({ length: o }, (j, Z) => [Math.sin(2 * Math.PI * Z / o), -Math.cos(2 * Math.PI * Z / o)]), B = b.map((j) => j[0]), N = b.map((j) => j[1]), P = (Math.min(...B) + Math.max(...B)) / 2, R = (Math.min(...N) + Math.max(...N)) / 2, J = (Math.max(...B) - Math.min(...B)) / 2 || 1, E = (Math.max(...N) - Math.min(...N)) / 2 || 1;
    return b.map(([j, Z]) => [(j - P) / J * k, (Z - R) / E * S]);
  }, a = i(e / 2, t / 2), c = -n / 2, l = n / 2, y = [], w = r > 1e-9 && s > 1e-9;
  for (let k = 0; k < o; k++) {
    const [S, b] = a[k], [B, N] = a[(k + 1) % o];
    y.push(0, 0, c, B, N, c, S, b, c);
  }
  if (w) {
    const k = i(r / 2, s / 2);
    for (let S = 0; S < o; S++) {
      const [b, B] = a[S], [N, P] = a[(S + 1) % o], [R, J] = k[S], [E, j] = k[(S + 1) % o];
      y.push(b, B, c, N, P, c, E, j, l, b, B, c, E, j, l, R, J, l), y.push(0, 0, l, R, J, l, E, j, l);
    }
  } else
    for (let k = 0; k < o; k++) {
      const [S, b] = a[k], [B, N] = a[(k + 1) % o];
      y.push(S, b, c, B, N, c, 0, 0, l);
    }
  return { kind: "mesh", positions: y.map(zn), indices: yo(y) };
}
function Fd(e, t, n, o) {
  const r = Array.from({ length: o + 1 }, (b, B) => {
    const N = Math.PI * B / o;
    return [e / 2 * Math.cos(N), -n / 2 + n * Math.sin(N)];
  }), s = -t / 2, i = t / 2, a = 0, c = [], l = (b, B) => {
    for (let E = 0; E < o; E++) {
      const [j, Z] = r[E], [ne, W] = r[E + 1];
      B ? c.push(0, b, a, ne, b, W, j, b, Z) : c.push(0, b, a, j, b, Z, ne, b, W);
    }
    const [N, P] = r[o], [R, J] = r[0];
    B ? c.push(0, b, a, R, b, J, N, b, P) : c.push(0, b, a, N, b, P, R, b, J);
  };
  l(s, !1), l(i, !0);
  for (let b = 0; b < o; b++) {
    const [B, N] = r[b], [P, R] = r[b + 1];
    c.push(B, s, N, B, i, N, P, i, R, B, s, N, P, i, R, P, s, R);
  }
  const [y, w] = r[0], [k, S] = r[o];
  return c.push(k, s, S, y, i, w, y, s, w, k, s, S, k, i, S, y, i, w), { kind: "mesh", positions: c.map(zn), indices: yo(c) };
}
function Bd(e, t) {
  const n = [];
  return e === "box" && et(t, "radius") > 0 && n.push(p("rounded edges")), ["cylinder", "ellipse", "slot"].includes(e) && et(t, "bevel") > 0 && n.push(p("bevelled edges")), e === "roundedBox" && et(t, "topBottomFillet") > 0 && n.push(p("rounded top and bottom")), n;
}
function vt(e, t, n, o = 1) {
  const r = e.get(t) ?? { count: 0, names: [] };
  r.count += o, r.names.length < 5 && n && !r.names.includes(n) && r.names.push(n), e.set(t, r);
}
function zd(e, t) {
  const n = ar(ar(es("x", et(e, "rotationX")), es("y", et(e, "rotation"))), es("z", et(e, "rotationZ"))), o = t.scale, r = Math.abs(o[0] - o[1]) < 1e-9 && Math.abs(o[1] - o[2]) < 1e-9;
  let s = [et(e, "width"), et(e, "height"), et(e, "depth")], i = !0;
  if (r)
    s = [s[0] * o[0], s[1] * o[0], s[2] * o[0]];
  else if (n.every((l) => Math.abs(l) < 1e-9 || Math.abs(Math.abs(l) - 1) < 1e-9)) {
    const l = Ec(n).map(Math.abs), y = po(l, o);
    s = [s[0] * y[0], s[1] * y[1], s[2] * y[2]];
  } else
    i = !1;
  const a = [et(e, "x") * o[0], (et(e, "elevation") + et(e, "height") / 2) * o[1], et(e, "z") * o[2]];
  return { centre: Ac(t.origin, po(t.R, a)), R: ar(t.R, n), size: s, scaled: !r || Math.abs(o[0] - 1) > 1e-9, ok: i };
}
function aa(e, t, n = [1, 1, 1], o = Sc) {
  const r = ks(ar(ar(ar(Ms, t), Ec(Ms)), o));
  return { position: Od(e).map(zn), rotation: r.map(zn), scale: n.map((s) => zn(s)) };
}
function Ud(e) {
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
function Ic(e) {
  const t = [1 / 0, 1 / 0, 1 / 0], n = [-1 / 0, -1 / 0, -1 / 0];
  for (let o = 0; o < e.length; o += 3)
    for (let r = 0; r < 3; r++)
      t[r] = Math.min(t[r], e[o + r]), n[r] = Math.max(n[r], e[o + r]);
  return { min: t, max: n };
}
function Jd(e, t) {
  const n = Ic(e), o = n.min.map((a, c) => (a + n.max[c]) / 2), r = n.min.map((a, c) => n.max[c] - a), s = [t[0], t[2], t[1]], i = r.map((a, c) => a > 1e-12 ? s[c] / a : 1);
  return e.map((a, c) => zn((a - o[c % 3]) * i[c % 3]));
}
const yo = (e) => Array.from({ length: e.length / 3 }, (t, n) => n);
function Vd(e, t) {
  const n = t.importedMesh, o = t.definition, r = typeof n?.meshAssetId == "string" ? n.meshAssetId : void 0, s = typeof n?.sourceAssetId == "string" ? n.sourceAssetId : void 0;
  if (s) {
    const i = e.project.assets.get(s), a = String(i.sourceFormat ?? i.path.split(".").pop() ?? "").toLowerCase(), c = e.project.asset(s);
    if (["stl", "obj", "3mf"].includes(a)) {
      let l;
      try {
        a === "stl" ? l = yc(c).positions : l = (kc(`source.${a}`, c) ?? []).flatMap((y) => y.positions);
      } catch {
        if (!r)
          return { reason: p`${a.toUpperCase()} source that cannot be read` };
        l = [];
      }
      if (l.length) {
        const y = [et(n, "baseWidth", NaN), et(n, "baseDepth", NaN), et(n, "baseHeight", NaN)], w = Ic(l), k = w.min.map((b, B) => w.max[B] - b), S = (b) => y.every((B, N) => !Number.isFinite(B) || Math.abs(B - b[N]) <= 1e-3 * Math.max(1, B));
        if (!S(k) && S([k[0], k[2], k[1]]))
          for (let b = 0; b < l.length; b += 3) {
            const B = l[b + 1];
            l[b + 1] = -l[b + 2], l[b + 2] = B;
          }
        return { positions: l };
      }
    } else if (!r)
      return { reason: p`${a.toUpperCase() || "?"} source (import it on its own)` };
  }
  if (r) {
    const i = Ud(e.project.asset(r));
    if (!i)
      return { reason: p("mesh asset in an unknown layout") };
    const a = new Array(i.length);
    for (let c = 0; c < i.length; c += 3)
      a[c] = i[c], a[c + 1] = -i[c + 2], a[c + 2] = i[c + 1];
    return { positions: a };
  }
  return { reason: p`${String(o.kind)} without geometry` };
}
function Qr(e, t) {
  const n = Se();
  return e.fragment.nodes[n] = { ...t, id: n }, n;
}
function qd(e) {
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
function ca(e, t, n, o) {
  for (const [r, s] of Object.entries(t))
    _d.has(r) || o.includes(r) || r.startsWith("grouped") || r === "groupOperation" || r === "multicolor" || Cc(s) || vt(e.simplified, p`setting ${r}`, n);
}
function $s(e, t, n, o, r) {
  const s = e.project.nodes.get(t), i = s.definition, a = String(i.kind), c = Td(i, a), l = zd(i, n), y = Nd(i), w = i.hole === !0 ? { role: "hole" } : {};
  i.locked === !0 && vt(e.simplified, p("lock"), c), i.hidden === !0 && o && vt(e.simplified, p("hidden state of a group member"), c);
  const k = e.project.features.some((E) => E.outputObjectId === i.id && !["group", "boolean-subtraction", "boolean-intersection", "boolean-union"].includes(String(E.type))), S = s.children.length > 0, b = (E) => {
    const j = Vd(e, s);
    if ("reason" in j)
      return vt(e.skipped, E ?? j.reason, c), [];
    if (!l.ok)
      return vt(e.skipped, p("turned member of a group resized out of proportion"), c), [];
    if (e.coordinates += j.positions.length, e.coordinates > e.limits.maxMeshCoordinates)
      throw new Bt(p`The meshes in the .lyl file have more than ${e.limits.maxMeshCoordinates / 3} vertices.`);
    const Z = Jd(j.positions, l.size);
    return e.meshes++, E && vt(e.simplified, E, c), [Qr(e, { kind: "mesh", positions: Z, indices: yo(Z), name: c, color: y, ...w, transform: aa(l.centre, l.R) })];
  };
  if (S) {
    const E = String(i.groupOperation ?? "group"), j = e.project.groups.find((ue) => ue.objectId === i.id || ue.nodeId === t), Z = String(j?.operation ?? ""), ne = { origin: Ac(l.centre, po(l.R, [0, -l.size[1] / 2, 0])), R: l.R, scale: [1, 1, 1].map((ue, d) => {
      const m = et(i, ["groupedBaseWidth", "groupedBaseHeight", "groupedBaseDepth"][d], NaN), g = [et(i, "width"), et(i, "height"), et(i, "depth")][d];
      return Number.isFinite(m) && m > 1e-12 ? l.size[d] / m : l.size[d] / Math.max(g, 1e-12);
    }) };
    if (E === "bundle" && !o) {
      if (k)
        return b(p("bundle with a baked edge treatment, kept as a mesh"));
      const ue = Se(), d = [];
      e.groupsOut.push({ id: ue, name: c, members: d, ...r ? { parent: r } : {} }), e.bundles++;
      for (const m of s.children)
        d.push(...$s(e, m, ne, !1, ue));
      return i.hidden === !0 && e.suppressed.push(...d), [];
    }
    const W = E === "intersect" || E === "intersection" || Z === "boolean-intersection";
    if (k || !(E === "group" || E === "bundle" || W))
      return b(k ? p("group with a baked edge treatment, kept as a mesh") : p`group operation ${E}, kept as a mesh`);
    const Y = { nodes: new Set(Object.keys(e.fragment.nodes)), skipped: structuredClone([...e.skipped]), simplified: structuredClone([...e.simplified]), counts: [e.editable, e.meshes, e.groups, e.coordinates] }, ie = s.children.flatMap((ue) => $s(e, ue, ne, !0));
    if (ie.length !== s.children.length || E === "bundle" && s.children.some((ue) => e.project.nodes.get(ue).definition.hole === !0)) {
      for (const ue of Object.keys(e.fragment.nodes))
        Y.nodes.has(ue) || delete e.fragment.nodes[ue];
      e.skipped.clear();
      for (const [ue, d] of Y.skipped)
        e.skipped.set(ue, d);
      e.simplified.clear();
      for (const [ue, d] of Y.simplified)
        e.simplified.set(ue, d);
      return [e.editable, e.meshes, e.groups, e.coordinates] = Y.counts, b(p("group with parts that cannot be rebuilt, kept as a mesh"));
    }
    e.groups++;
    const ce = ie.some((ue) => e.fragment.nodes[ue].role === "hole");
    if (W)
      return [Qr(e, { kind: "boolean", operation: "intersect", inputs: ie, name: c, color: y, ...w, transform: { position: [0, 0, 0], rotation: [0, 0, 0], scale: [1, 1, 1] } })];
    if (E === "bundle")
      for (const ue of ie)
        delete e.fragment.nodes[ue].role;
    return [Qr(e, { kind: "boolean", operation: "union", inputs: ie, ...ce ? { useHoleRoles: !0 } : {}, name: c, color: y, ...w, transform: { position: [0, 0, 0], rotation: [0, 0, 0], scale: [1, 1, 1] } })];
  }
  if (s.importedMesh && (s.importedMesh.sourceAssetId || s.importedMesh.meshAssetId) || a === "mesh")
    return ca(e, i, c, []), b(k ? p("baked edge treatment, kept as a mesh") : void 0);
  const B = Pd[a];
  if (!B)
    return vt(e.skipped, p`shape ${a}`, c), [];
  if (!l.ok)
    return vt(e.skipped, p("turned member of a group resized out of proportion"), c), [];
  const [N, P, R] = l.size;
  if (!(N > 0 && P > 0 && R > 0))
    return vt(e.skipped, p`${a} without size`, c), [];
  let J;
  try {
    J = B.build(i, N, P, R, qd(e));
  } catch {
    J = void 0;
  }
  if (!J)
    return vt(e.skipped, e.generated ? p`shape ${a} with these settings` : p`shape ${a} (no shape generator in this host)`, c), [];
  ca(e, i, c, B.keys);
  for (const E of Bd(a, i))
    vt(e.simplified, `${a}: ${E}`, c);
  return J.version && (e.version = Math.max(e.version, J.version)), J.mesh ? (e.meshes++, e.coordinates += J.node.positions.length) : e.editable++, [Qr(e, { ...J.node, name: c, color: y, ...w, transform: aa(l.centre, l.R, J.scale ?? [1, 1, 1], J.local) })];
}
function zh(e, t, n = {}) {
  const o = n.limits ?? vc, r = jd(t, o), s = (r.name || e.replace(/^.*[\\/]/, "").replace(/\.(lyl|skf)$/i, "") || "Layerling").slice(0, 150), i = Cr(s), a = { project: r, limits: o, ...n.generated ? { generated: n.generated } : {}, fragment: i, skipped: /* @__PURE__ */ new Map(), simplified: /* @__PURE__ */ new Map(), coordinates: 0, editable: 0, meshes: 0, groups: 0, bundles: 0, version: 7, groupsOut: [], suppressed: [] };
  for (const w of r.roots) {
    const k = $s(a, w, Dd, !1);
    i.roots.push(...k), r.nodes.get(w).definition.hidden === !0 && a.suppressed.push(...k);
  }
  for (const w of a.groupsOut)
    for (const k of w.members)
      i.roots.includes(k) || i.roots.push(k);
  const c = a.groupsOut.filter((w) => w.members.length || a.groupsOut.some((k) => k.parent === w.id));
  (c.length || a.suppressed.length) && (a.version = Math.max(a.version, 50), i.assembly = { version: 1, ...c.length ? { groups: c.map((w) => ({ id: w.id, name: w.name, members: w.members, ...w.parent ? { parent: w.parent } : {} })) } : {}, ...a.suppressed.length ? { suppressed: [...a.suppressed] } : {} }), i.version = a.version, r.states > 1 && vt(a.skipped, p("undo states"), "", r.states - 1), r.sketches && vt(a.skipped, p("sketch records"), "", r.sketches), r.exactCad && vt(a.skipped, p("exact B-rep records"), "", r.exactCad), r.attachments && vt(a.skipped, p("attachments"), "", r.attachments), r.workplanes && vt(a.skipped, p("offset workplanes"), "", r.workplanes);
  const l = r.editor ?? {};
  for (const w of ["tapeMeasurements", "savedViews", "cornerRulers", "notes"])
    Cc(l[w]) || vt(a.skipped, p`editor state ${w}`, "");
  if (!i.roots.length)
    throw new Bt(p("The .lyl file holds no object CrispCAD can import."));
  const y = (w) => [...w].map(([k, S]) => ({ kind: k, count: S.count, names: S.names }));
  return { fragment: i, report: { project: s, formatVersion: r.formatVersion, ...r.createdWithVersion ? { createdWithVersion: r.createdWithVersion } : {}, bodies: i.roots.length, editable: a.editable, meshes: a.meshes, groups: a.groups, bundles: a.bundles, suppressed: a.suppressed.length, skipped: y(a.skipped), simplified: y(a.simplified) } };
}
function Uh(e) {
  const t = [p`Imported ${e.project} (layerling format ${e.formatVersion}): ${e.bodies} bodies; ${e.editable} editable shapes, ${e.meshes} meshes, ${e.groups} groups rebuilt from their parts, ${e.bundles} bundles as assembly groups.`];
  e.suppressed && t.push(p`${e.suppressed} hidden bodies imported suppressed.`);
  const n = (o) => `${o.kind} (${o.count})${o.names.length ? ": " + o.names.join(", ") : ""}`;
  return e.skipped.length && t.push(p("Not carried over:"), ...e.skipped.map((o) => "  " + n(o))), e.simplified.length && t.push(p("Carried over, but without:"), ...e.simplified.map((o) => "  " + n(o))), t.join(`
`);
}
const Ls = "https://library.ldraw.org", Fs = { "CC BY 4.0": "https://creativecommons.org/licenses/by/4.0/", "CC BY 2.0": "https://creativecommons.org/licenses/by/2.0/" }, jc = "Not affiliated with or endorsed by LDraw.org. LEGO® and Technic are trademarks of the LEGO Group, which does not sponsor, authorize or endorse this project. LDraw™ is a trademark of the Estate of James Jessiman.", Bs = "The LDraw files were combined and converted to a triangle mesh in millimetres (1 LDU = 0.4 mm, Z up) by CrispCAD; vertices were welded, T-junctions split and open loops capped so that each part is a closed solid where possible.", Kd = ["parts/s/", "parts/", "p/48/", "p/8/", "p/", "models/"], la = (e) => {
  const t = Kd.findIndex((n) => e.startsWith(n));
  return t === 1 ? 0 : t === 0 ? 1 : t < 0 ? 9 : t;
}, Yd = (e) => Object.keys(Fs).filter((t) => e?.includes(t)), mn = (e) => e.replace(/[\u0000-\u001f\u007f]/g, " ").replace(/\s+/g, " ").trim();
function ua(e) {
  const t = e.filter((i) => i.source === "library").sort((i, a) => la(i.rel) - la(a.rel) || i.rel.localeCompare(a.rel)).map((i) => ({
    rel: i.rel,
    title: mn(i.header.title),
    author: mn(i.header.author ?? "unknown"),
    editors: i.header.editors.map(mn),
    license: mn(i.header.license ?? "see CAreadme.txt"),
    licenses: Yd(i.header.license),
    url: `${Ls}/library/${/^Unofficial_/i.test(i.header.org ?? "") ? "unofficial" : "official"}/${i.rel}`
  })), n = /* @__PURE__ */ new Map();
  for (const i of t) {
    const a = /^(.*?)\s*\[([^\]]+)\]$/.exec(i.author);
    a && a[1] && n.set(a[2].toLowerCase(), i.author);
  }
  for (const i of t)
    i.editors = [...new Set(i.editors.map((a) => n.get(a.toLowerCase()) ?? a))].filter((a) => a !== i.author);
  const o = e.filter((i) => i.source === "local").map((i) => ({ name: i.name, title: mn(i.header.title), author: i.header.author ? mn(i.header.author) : null, license: i.header.license ? mn(i.header.license) : null })), r = [...new Set(t.flatMap((i) => [i.author, ...i.editors]))].sort((i, a) => i.localeCompare(a)), s = [...new Set(t.flatMap((i) => i.licenses))];
  return { library: t, local: o, authors: r, licenses: s, unlicensed: t.filter((i) => !i.licenses.includes("CC BY 4.0")).map((i) => i.rel) };
}
function Wd(e, { title: t, libraryDate: n = "" }) {
  const o = [`Credits and licences for: ${t}`, ""];
  if (e.library.length) {
    o.push(`This 3D model is an adaptation of ${e.library.length} files of the LDraw.org Parts Library`, `(${Ls}${n ? `, library update ${n}` : ""}), made with CrispCAD.`, "", `Changes: ${Bs}`, "", "The source files are licensed as stated on each file below:", ...e.licenses.map((r) => `  ${r}: ${Fs[r]}`), "  (CC BY 2.0 and CC BY 4.0: parts of the file are under either licence, see CAreadme.txt in the library)", "", `Authors: ${e.authors.join(", ")}`, "", "Files used (path - title - author [later edits] - licence - source):");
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
  return o.push(jc, ""), o.join(`
`);
}
function ts(e, t, n = ", ") {
  let o = "";
  for (let r = 0; r < e.length; r++) {
    const s = e.length - r, i = ` and ${s} more`, a = (o ? o + n : "") + e[r];
    if (a.length + (s > 1 ? ` and ${s - 1} more`.length : 0) > t)
      return o ? o + i : e[0].slice(0, Math.max(0, t - i.length)) + i;
    o = a;
  }
  return o;
}
const Gd = (e = /* @__PURE__ */ new Date()) => e.toISOString().slice(0, 10);
function Xd(e, t, n, o) {
  if (!e.library.length || e.unlicensed.length)
    return null;
  const r = e.library.find((P) => P.rel === t.rel) ?? e.library[0], s = n(r.rel);
  if (!s)
    return null;
  const i = new TextEncoder().encode(s), a = mn(t.title || r.title || r.rel).slice(0, 200) || r.rel, c = o.libraryDate ? `library update ${o.libraryDate}` : "LDraw.org Parts Library", l = e.licenses.includes("CC BY 2.0"), y = `"${a}" (${r.rel}) adapted from ${e.library.length} file${e.library.length === 1 ? "" : "s"} of the LDraw.org Parts Library (${Ls}, ${c}). Licensed under CC BY 4.0 (${Fs["CC BY 4.0"]})${l ? "; some files also under CC BY 2.0 (see CAreadme.txt)" : ""}. Authors: `, w = ". Files: ", k = `. ${jc}`, S = 4e3 - y.length - w.length - k.length, b = ts(e.authors, Math.floor(S * 0.6)), B = ts(e.library.map((P) => P.rel), S - b.length);
  return {
    id: `ldraw-${r.rel.replace(/\.dat$/i, "").replace(/[^a-zA-Z0-9_-]+/g, "-")}`.replace(/-+$/, "").slice(0, 96),
    version: mn(o.libraryDate ? `LDraw.org Parts Library ${o.libraryDate}` : "LDraw.org Parts Library").slice(0, 96),
    title: a,
    author: ts(e.authors, 1e3) || "unknown",
    sourceUrl: r.url,
    licence: {
      spdx: "CC-BY-4.0",
      scope: "asset",
      attribution: y + b + w + B + k,
      evidenceUrl: r.url,
      capturedOn: o.date,
      review: "accepted",
      reviewer: "CrispCAD LDraw import licence gate: every library file used carries a !LICENSE line naming CC BY 4.0"
    },
    // The original is the main library file exactly as it was read.
    original: { url: r.url, format: "ldraw", sha256: Es(i), bytes: i.length },
    derivatives: [],
    modificationNotes: Bs,
    conversion: { sourceUnits: "ldu", unitAssumption: "1 LDU = 0.4 mm (LDraw convention).", sourceUpAxis: "-Y", toMillimetresZUp: [0.4, 0, 0, 0, 0, 0, -0.4, 0, 0, 0.4, 0, 0, 0, 0, 0, 1] }
  };
}
function Hd(e) {
  const t = [...e.matchAll(/\bCC0\b(?:[ -]?1\.0)?|\bCC[ -]BY(?:[ -](?:NC|ND|SA))*[ -]\d\.\d\b/gi)].map((n) => n[0]);
  return t.length ? t : /^redistributable under ccal version 2\.0\b/i.test(e) ? ["CC BY 2.0"] : [e.replace(/\s*:\s*see \S+\s*$/i, "")];
}
const fa = (e) => Number(e.noDerivatives) * 4 + Number(e.nonCommercial) * 2 + Number(e.shareAlike);
function Zd(e, t) {
  const n = e.header.license?.replace(/[\u0000-\u001f\u007f]/g, " ").trim();
  if (!n)
    return { kind: "none" };
  const o = n.length > 120 ? n.slice(0, 119) + "…" : n;
  if (/\bnot\s+redistributable\b|\ball rights reserved\b|\bno redistribution\b/i.test(n))
    throw new Ot(p`${t}: its licence line says “${o}”, so it must not be passed on, and CrispCAD does not import it. Ask its author for another licence, or use another part.`);
  const r = Hd(n), s = r.map(mu);
  if (e.source === "library" && /^(?!Unofficial_)/i.test(e.header.org ?? "Unofficial_") && s.every((c) => c && /^CC-BY-[24]\.0$/.test(c.id)) && s.some((c) => c.id === "CC-BY-4.0"))
    return { kind: "official" };
  const a = r.map((c, l) => ({ id: s[l] ? c : o, terms: s[l] })).sort((c, l) => (l.terms ? fa(l.terms) : 9) - (c.terms ? fa(c.terms) : 9))[0];
  return { kind: "stated", terms: As(a.id, t, { nonCommercial: !0 }) };
}
function Qd(e, t) {
  const n = /* @__PURE__ */ new Map(), o = [];
  for (const { name: r, title: s, origin: i } of e) {
    const a = Zd(i, s);
    n.set(r, a), a.kind === "stated" && a.terms.nonCommercial && o.push(`${s} (${a.terms.id})`);
  }
  if (o.length && !t.nonCommercial) {
    const r = [...new Set(o)];
    throw new Ss(r.length > 20 ? [...r.slice(0, 20), p`${r.length - 20} more`] : r, "import");
  }
  return n;
}
const eh = Object.freeze({ maxModelBytes: 16 * 1048576, maxFiles: 6e3, maxFileBytes: 8 * 1048576, maxTotalBytes: 128 * 1048576, maxTriangles: 15e5, maxParts: 3e3 }), Jh = Object.freeze({ maxModelBytes: 4 * 1048576, maxFiles: 2e3, maxFileBytes: 4 * 1048576, maxTotalBytes: 32 * 1048576, maxTriangles: 4e5, maxParts: 600 });
class da extends Ot {
  constructor(n, o) {
    const r = n.slice(0, 12).join(", ") + (n.length > 12 ? ", …" : "");
    super(o ? p`The LDraw library and the model do not have ${n.length} needed files: ${r}. Nothing was imported.` : p`The model needs LDraw library files (${r}), and no LDraw library is chosen. Nothing was imported.`);
    Pe(this, "missing");
    Pe(this, "hadLibrary");
    this.missing = n, this.hadLibrary = o, this.name = "LdrawMissingError";
  }
}
const ha = /* @__PURE__ */ new WeakMap();
async function th(e) {
  if (!e)
    return /* @__PURE__ */ new Map();
  let t = ha.get(e);
  return t || ha.set(e, t = e.has("ldconfig.ldr") ? yu(await e.read("ldconfig.ldr")) : /* @__PURE__ */ new Map()), t;
}
const Mr = (e) => e.replace(/[\u0000-\u001f\u007f]/g, " ").replace(/^[~_=|]+/, "").replace(/\s+/g, " ").trim(), ns = (e) => {
  const t = Math.round(e * 1e4) / 1e4;
  return t === 0 ? 0 : t;
};
function nh(e) {
  const t = e.trim().replace(/\.dat$/i, "").toLowerCase();
  if (!/^[a-z0-9][a-z0-9_-]{0,63}$/.test(t))
    throw new Ot(p`${e.slice(0, 80)} is not an LDraw part number (for example 3001 or 3062b).`);
  return `${t}.dat`;
}
async function Vh(e, t, n, o = 256) {
  const r = /^\s*0\s+FILE\s/m.test(t) ? ls(t) : null, s = new Set(r ? r.files.keys() : [wn(e)]), i = [], a = /* @__PURE__ */ new Set(), c = Sr(t.split(/\r?\n/));
  for (; c.length; ) {
    const l = c.pop(), y = wn(l);
    if (s.has(y) || a.has(y))
      continue;
    a.add(y);
    const w = await n(l);
    if (w === null)
      continue;
    if (i.length >= o)
      throw new Ot(p`The model uses more than ${o} files beside it.`);
    const k = /^\s*0\s+FILE\s/m.test(w) ? ls(w) : null, S = k ? k.files.get(k.main) : w;
    if (i.push(`0 FILE ${y}
${S}
0 NOFILE`), c.push(...Sr(S.split(/\r?\n/))), k)
      for (const [b, B] of k.files)
        b !== k.main && !s.has(b) && !a.has(b) && (a.add(b), i.push(`0 FILE ${b}
${B}
0 NOFILE`), c.push(...Sr(B.split(/\r?\n/))));
  }
  return i.length ? [r ? t : `0 FILE ${wn(e)}
${t}
0 NOFILE`, ...i].join(`
`) : t;
}
const rh = 5e-3, Qn = "__root__";
async function qh(e, t, n = {}) {
  const o = n.limits ?? eh, r = new Map([...n.local ?? []].map(([H, te]) => [wn(H), te])), s = n.colour ?? ("part" in t ? "71" : "16");
  if (!/^(?:\d{1,5}|0x2[0-9A-Fa-f]{6})$/.test(s))
    throw new Ot(p`${s} is not an LDraw colour code.`);
  if (n.at && !n.at.every((H) => Number.isFinite(H) && Math.abs(H) <= 1e5))
    throw new Ot(p("The position needs three numbers in millimetres."));
  let i, a;
  if ("part" in t) {
    if (a = nh(t.part), i = a.replace(/\.dat$/, ""), !e)
      throw new da([a], !1);
    if (!e.has("parts/" + a))
      throw new Ot(p`Part ${i} is not in the LDraw library (${e.label}).`);
  } else {
    if (new TextEncoder().encode(t.text).length > o.maxModelBytes)
      throw new Ot(p`The LDraw model is larger than ${Math.floor(o.maxModelBytes / 1048576)} MiB.`);
    if (t.text.includes("\0") || !/^\s*[0-5]\s/m.test(t.text))
      throw new Ot(p("This is not an LDraw file: no line starts with an LDraw line type (0 to 5)."));
    i = Mr(t.name.replace(/^.*[\\/]/, "").replace(/\.(ldr|mpd|dat)$/i, "")) || "LDraw", a = Qn;
    const H = /^\s*0\s+FILE\s/m.test(t.text) ? ls(t.text) : null;
    if (H)
      for (const [te, ye] of H.files)
        r.set(te, ye);
    r.set(Qn, H ? H.files.get(H.main) : t.text);
  }
  const c = [`1 ${s} 0 0 0 1 0 0 0 1 0 0 0 1 ${a}`], l = new pu(e, { local: r, ...n.loadLocal ? { loadLocal: n.loadLocal } : {}, limits: o });
  await l.prefetch(c);
  const y = { uncertified: 0, missing: /* @__PURE__ */ new Set(), names: /* @__PURE__ */ new Map([[0, i]]), instances: 0, placements: /* @__PURE__ */ new Map(), containers: /* @__PURE__ */ new Map(), steps: /* @__PURE__ */ new Map() }, w = gu(l, c, y, o);
  if (y.missing.size)
    throw new da([...y.missing], !!e);
  const k = (H) => {
    const te = l.origin.get(H)?.header, ye = Mr(te?.title ?? ""), De = H === Qn ? i : H;
    return ye && ye !== De ? `${ye} (${De})` : De;
  }, S = Qd([...l.origin].map(([H, te]) => ({ name: H, title: k(H), origin: te })), { nonCommercial: n.nonCommercial });
  if (!w.length)
    throw new Ot(p("The LDraw model has no surfaces."));
  const b = $u(w), B = us(b), N = n.at ?? [0, 0, 0], P = [N[0] - (B.min[0] + B.max[0]) / 2, N[1] - (B.min[1] + B.max[1]) / 2, N[2] - B.min[2]];
  for (const { v: H } of b)
    for (let te = 0; te < 9; te++)
      H[te] += P[te % 3];
  const R = ku(b, { names: y.names, base: i, placements: y.placements, shift: P }).filter((H) => H.mesh.faces.length), J = await th(e);
  if (!R.length)
    throw new Ot(p("The LDraw model has no surfaces."));
  const E = (H) => [...H].filter((te) => te !== Qn).flatMap((te) => {
    const ye = l.origin.get(te);
    return ye ? [{ name: te, ...ye }] : [];
  }), j = n.date ?? Gd(), Z = e?.date, ne = new Map([...l.origin.values()].filter((H) => H.source === "library").map((H) => [H.rel, H.text])), W = /* @__PURE__ */ new Map(), q = Cr(i), Y = { version: 1, records: [] }, ie = (H) => Mr(l.origin.get(wn(H.instance ? H.name : a))?.header.title ?? ""), le = /* @__PURE__ */ new Set(), ce = /* @__PURE__ */ new Map();
  for (const [H, te] of y.names)
    H && le.add(wn(te));
  const ue = (H, te) => {
    let ye = W.get(H);
    if (ye)
      return ye;
    const De = te();
    return De ? (ye = Se(), W.set(H, ye), Y.records.push({ ...De, id: ye }), ye) : null;
  }, d = (H) => {
    const te = H.instance ? wn(H.name) : a, ye = H.instance ? y.containers.get(H.instance) ?? [] : [], De = [H.instance ? te : "", ...ye].join(`
`), Ve = ce.get(De);
    if (Ve)
      return Ve;
    const L = [.../* @__PURE__ */ new Set([...l.closure(te, H.instance ? void 0 : le), ...ye])], D = (ge) => S.get(ge), U = [], xe = ua(E(L.filter((ge) => D(ge)?.kind === "official"))), z = l.origin.get(te);
    if (xe.library.length) {
      const ge = D(te)?.kind === "official", me = ue(`official
${ge ? te : ""}
${xe.library.map((we) => we.rel).join(`
`)}`, () => {
        const we = Xd(xe, { title: ge ? ie(H) || i : "", ...ge ? { rel: z.rel } : {} }, (Ce) => ne.get(Ce), { date: j, ...Z ? { libraryDate: Z } : {} });
        return we && { asset: we, selectedFile: { ...we.original }, modificationNotes: we.modificationNotes };
      });
      me && U.push(me);
    }
    const he = /* @__PURE__ */ new Map();
    for (const ge of L) {
      const me = D(ge);
      if (me?.kind === "stated") {
        const we = he.get(me.terms.id);
        we ? we.push(ge) : he.set(me.terms.id, [ge]);
      }
    }
    for (const [ge, me] of he)
      U.push(ue(`${ge}
${me.slice().sort().join(`
`)}`, () => {
        const we = l.origin.get(me[0]), Ce = [...new Set(me.map((Ne) => Mr(l.origin.get(Ne).header.author ?? "")).filter(Boolean))], ve = S.get(me[0]);
        return Ea({ title: me.length > 1 ? `${k(me[0])} and ${me.length - 1} more files` : k(me[0]), author: Ce.join("; "), licence: ve.terms }, { bytes: new TextEncoder().encode(we.text), format: "ldraw" }, `${Bs} Files: ${me.map((Ne) => Ne === Qn ? i : Ne).join(", ")}`, /* @__PURE__ */ new Date(`${j}T00:00:00Z`));
      }));
    return ce.set(De, U), U;
  }, m = /* @__PURE__ */ new Set(), g = [], h = /* @__PURE__ */ new Map(), $ = {}, T = [], O = (H, te, ye, De) => {
    let Ve = te.slice(0, 150) || i;
    for (let me = 2; m.has(Ve); me++)
      Ve = `${te.slice(0, 140)} ${me}`;
    m.add(Ve);
    const L = [], D = [];
    for (const { mesh: me } of H) {
      const we = L.length;
      for (const Ce of me.verts)
        L.push(Ce);
      for (const [Ce, ve, Ne] of me.faces)
        D.push(Ce + we, ve + we, Ne + we);
    }
    const U = [1 / 0, 1 / 0, 1 / 0], xe = [-1 / 0, -1 / 0, -1 / 0];
    for (const me of L)
      for (let we = 0; we < 3; we++)
        U[we] = Math.min(U[we], me[we]), xe[we] = Math.max(xe[we], me[we]);
    const z = U.map((me, we) => ns((me + xe[we]) / 2)), he = Se(), ge = [...new Set(H.flatMap(d))];
    if (q.nodes[he] = {
      id: he,
      kind: "mesh",
      name: Ve,
      color: `#${Io(J, ye).hex.toLowerCase()}`,
      transform: { ...ft(), position: z },
      positions: L.flatMap((me) => me.map((we, Ce) => ns(we - z[Ce]))),
      indices: D,
      ...De ? { surface: !0 } : {},
      ...De || n.reference ? { reference: !0 } : {},
      ...ge.length ? { provenance: ge } : {}
    }, q.roots.push(he), H.length === 1 && n.split !== "colour") {
      const me = H[0];
      h.set(me.instance, he);
      const we = me.instance ? wn(me.name).replace(/\.dat$/, "") : "", Ce = Io(J, ye), ve = ie(me);
      we && bu.test(we) && wu.test(ye) && ($[he] = { part: we, colour: ye, colourName: Ce.name.slice(0, 64), ...ve ? { title: ve.slice(0, 160) } : {} });
    }
    if (!De) {
      const me = (Ne) => +H.reduce((Re, Ue) => Re + Ne(Ue), 0).toFixed(2), we = H.reduce((Ne, Re) => Ne + Re.report.volume, 0), Ce = H.reduce((Ne, Re) => Ne + Re.doubled * Re.report.volume, 0) / we, ve = { name: Ve, closedSide: H.some((Ne) => Ne.visible.count > 0 || (Ne.repair?.look.unfinished ?? 0) > vu), closedMm2: me((Ne) => Ne.visible.areaMm2), hiddenMm2: me((Ne) => Ne.repair?.unseenMm2 ?? 0), sheetsMm2: me((Ne) => Ne.repair?.sheets.areaMm2 ?? 0), countedTwice: Ce >= rh ? +(Ce * 100).toFixed(1) : 0 };
      (ve.closedSide || ve.hiddenMm2 >= 1 || ve.sheetsMm2 || ve.countedTwice) && T.push(ve);
    }
    De && (g.push({ name: Ve, openEdges: H.reduce((me, we) => me + we.report.boundaryEdges + we.report.nonManifoldEdges, 0), reason: H[0].reason ?? "unclosed" }), q.version = 30);
  }, G = (H) => H.report.watertight && za({ ...H.mesh, verts: H.mesh.verts.map((te) => te.map(ns)) }).watertight, V = (H) => {
    const te = ie(H), ye = H.instance ? H.name.replace(/^.*[\\/]/, "").replace(/\.(dat|ldr)$/i, "") : "";
    return te && ye ? `${te} (${ye})` : ye || i;
  };
  if (n.split === "colour") {
    const H = /* @__PURE__ */ new Map();
    for (const te of R)
      if (G(te)) {
        const ye = H.get(te.colour);
        ye ? ye.push(te) : H.set(te.colour, [te]);
      }
    for (const [te, ye] of H)
      O(ye, `${i} ${Io(J, te).name.replace(/_/g, " ")}`, te, !1);
    for (const te of R)
      G(te) || O([te], V(te), te.colour, !0);
  } else
    for (const H of R)
      O([H], V(H), H.colour, !G(H));
  const Q = n.split === "colour" ? null : sh(y.steps, h, q.roots, (H) => l.get(H) ?? [], l, (H) => Mr(l.origin.get(H)?.header.title ?? "") || H.replace(/\.(ldr|dat|mpd)$/i, ""), a);
  if (Q && (!("part" in t) && Q.steps.length || Object.keys($).length)) {
    const H = "part" in t ? [] : Q.steps, te = H.some((ye) => ye.view !== void 0);
    q.instructions = { version: 1, steps: H, ...Q.subassemblies.length && !("part" in t) ? { subassemblies: Q.subassemblies } : {}, ...Object.keys($).length ? { parts: $ } : {} }, q.version = Math.max(q.version, te ? $a : ka);
  }
  if (Y.records.length) {
    q.provenance = Y;
    const H = Y.records.some((te) => te.asset.licence.review === "declared");
    q.version = Math.max(q.version, H ? Ir : 5);
  }
  const K = l.origin.get(Qn), ae = ua([...E(l.origin.keys()), ...K?.header.license ? [{ name: i, ...K }] : []]), ee = {
    title: i,
    bodies: q.roots.length,
    parts: y.instances,
    triangles: R.reduce((H, te) => H + te.mesh.faces.length, 0),
    sizeMm: B.size.map((H) => +H.toFixed(2)),
    holesCapped: R.reduce((H, te) => H + te.holes.capped, 0),
    surfaces: g,
    approximate: T,
    multicoloured: R.filter((H) => new Set(H.mesh.faces.map((te) => te[3])).size > 1).length,
    uncertifiedFaces: y.uncertified,
    ...e ? { library: e.label } : {},
    filesRead: l.fetched,
    credits: {
      files: ae.library.length,
      authors: ae.authors,
      licences: ae.licenses,
      unlicensed: [...S].filter(([H, te]) => te.kind === "none" && l.origin.get(H).source === "library").map(([H]) => l.origin.get(H).rel),
      own: ae.local.filter((H) => S.get(H.name)?.kind === "none").map((H) => H.name),
      stated: [...S].flatMap(([H, te]) => te.kind === "stated" ? [{ name: k(H), licence: te.terms.id }] : [])
    },
    steps: Q && !("part" in t) ? Q.fileSteps : 0,
    subassemblies: Q && !("part" in t) ? Q.subassemblies.length : 0
  };
  return { fragment: q, report: ee, creditsText: Wd(ae, { title: i, ...Z ? { libraryDate: Z } : {} }) };
}
function oh(e) {
  let t = 0, n = !1;
  for (const o of e)
    Mu(o) ? (n && t++, n = !1) : /^\s*1\s/.test(o) && (n = !0);
  return t + (n ? 1 : 0);
}
function sh(e, t, n, o, r, s, i) {
  const a = /* @__PURE__ */ new Map(), c = (J, E = 0) => {
    const j = a.get(J);
    if (j !== void 0)
      return j;
    if (E > 64)
      return 0;
    let Z = 0;
    for (const ne of Sr(o(J)))
      Z += r.isPart(ne) ? 1 : c(wn(ne), E + 1);
    return a.set(J, Z), Z;
  }, l = /* @__PURE__ */ new Map(), y = /* @__PURE__ */ new Map(), w = (J, E, j) => {
    let Z = y.get(J);
    Z || y.set(J, Z = /* @__PURE__ */ new Map());
    const ne = Z.get(E);
    ne ? ne.push(j) : Z.set(E, [j]);
  }, k = /* @__PURE__ */ new Set();
  for (const [J, E] of [...t].sort((j, Z) => j[0] - Z[0])) {
    const j = (e.get(J) ?? []).filter((q) => q.file !== "");
    if (!j.length) {
      w("", 0, E), k.add(E);
      continue;
    }
    let Z = "", ne = j[0].step, W;
    for (let q = 1; q < j.length && !W; q++) {
      const Y = j[q].file;
      if (r.origin.get(Y)?.source === "local" && Sr(o(j[q - 1].file)).length < 2) {
        ne = j[q].step;
        continue;
      }
      if (r.origin.get(Y)?.source !== "local" || c(Y) < 2)
        continue;
      const ie = `${Z}>${ne}>${Y}`;
      let le = l.get(ie);
      if (le || l.set(ie, le = { key: ie, file: Y, parent: Z, step: ne, uses: [], copies: [], id: Se() }), le.uses.includes(j[q].use) || le.uses.push(j[q].use), j[q].use !== le.uses[0]) {
        W = le;
        break;
      }
      Z = ie, ne = j[q].step;
    }
    W ? W.copies.push(E) : w(Z, ne, E), k.add(E);
  }
  for (const J of n)
    k.has(J) || w("", 0, J);
  const S = /* @__PURE__ */ new Map(), b = (J, E) => {
    let j = S.get(J);
    return j || S.set(J, j = xu(o(J))), j.get(E);
  }, B = [], N = [], P = (J, E, j = 0) => {
    if (j > 64)
      return;
    const Z = y.get(J) ?? /* @__PURE__ */ new Map(), ne = [...l.values()].filter((Y) => Y.parent === J), W = [.../* @__PURE__ */ new Set([...Z.keys(), ...ne.map((Y) => Y.step)])].sort((Y, ie) => Y - ie), q = E ? E.file : i;
    for (const Y of W) {
      const ie = ne.filter((ue) => ue.step === Y);
      for (const ue of ie)
        N.push({ id: ue.id, name: s(ue.file).slice(0, 160), ...ue.uses.length > 1 ? { count: Math.min(ue.uses.length, 999) } : {}, ...ue.copies.length ? { copies: ue.copies } : {} }), P(ue.key, ue, j + 1);
      const le = Z.get(Y) ?? [], ce = b(q, Y);
      (le.length || ie.length) && B.push({ id: Se(), bodies: le, ...E ? { sub: E.id } : {}, ...ie.length ? { add: ie.map((ue) => ue.id) } : {}, ...ce ? { view: ce } : {} });
    }
  };
  P("");
  const R = [...r.origin].some(([J, E]) => E.source === "local" && oh(o(J)) > 1);
  return { steps: B, subassemblies: N, fileSteps: R ? B.length : 0 };
}
function Kh(e) {
  const t = (o, r = 8) => o.slice(0, r).join(", ") + (o.length > r ? ", …" : ""), n = (o, r) => o.length ? [r(t(o))] : [];
  return [
    p`Imported ${e.title} (LDraw): ${e.bodies} bodies from ${e.parts} parts, ${e.triangles} triangles, ${e.sizeMm.join(" × ")} mm.`,
    ...e.surfaces.length ? [p`${e.surfaces.length} parts came in as reference surfaces (shown, not printed or exported).`] : [],
    ...n(e.surfaces.filter((o) => o.reason === "opening").map((o) => o.name), (o) => p`Open, because closing them would cover something one can see: ${o}.`),
    ...n(e.surfaces.filter((o) => o.reason === "unclosed").map((o) => o.name), (o) => p`Open, because their gaps do not bound a surface: ${o}.`),
    ...n(e.approximate.filter((o) => o.closedSide).map((o) => o.closedMm2 ? `${o.name} (${o.closedMm2} mm²)` : o.name), (o) => p`Closed where the file leaves a side open, so the volume is approximate: ${o}.`),
    ...n(e.approximate.filter((o) => o.hiddenMm2 >= 1).map((o) => `${o.name} (${o.hiddenMm2} mm²)`), (o) => p`Closed inside, where nobody sees it, so the volume is approximate: ${o}.`),
    ...n(e.approximate.filter((o) => o.sheetsMm2).map((o) => `${o.name} (${o.sheetsMm2} mm²)`), (o) => p`Sheets without thickness made ${Su} mm thick: ${o}.`),
    ...n(e.approximate.filter((o) => o.countedTwice).map((o) => `${o.name} (${o.countedTwice} %)`), (o) => p`Volume too large by what overlapping shapes count twice: ${o}.`),
    ...e.multicoloured ? [p`${e.multicoloured} parts have several colours; each body has the one with the largest area.`] : [],
    ...e.steps ? [p`Building steps: ${e.steps} in the file${e.subassemblies ? p`, ${e.subassemblies} sub-assemblies` : ""}; steps lists them, the instructions panel makes a booklet.`] : e.subassemblies ? [p`No building steps in the file; ${e.subassemblies} sub-models became sub-assemblies. Order the steps by hand (steps).`] : [],
    ...e.uncertifiedFaces ? [p`${e.uncertifiedFaces} faces came from files without BFC certification (winding as authored).`] : [],
    ...e.library && e.filesRead ? [p`Library: ${e.library}, ${e.filesRead} files read.`] : [],
    ...e.credits.files ? [p`Credits: ${e.credits.files} files of the LDraw.org Parts Library (${e.credits.licences.join(", ")}) by ${t(e.credits.authors, 12)}. Keep the credits with the mesh when you share it; they are saved with the bodies.`] : [],
    ...e.credits.unlicensed.length ? [p`Library files without a licence line, so without recorded credits: ${t(e.credits.unlicensed)}. Check their licence before sharing.`] : [],
    ...e.credits.stated.length ? [p`Licences the files state, recorded with the bodies and not verified: ${t(e.credits.stated.map((o) => `${o.name}: ${o.licence}`))}.`] : []
  ].join(`
`);
}
const ma = 5e5, er = (e, t = 240) => e.replace(/[\u0000-\u001f\u007f\u2028\u2029]+/g, " ").replace(/\s+/g, " ").trim().slice(0, t);
function ih(e) {
  const t = (Math.round(e * 1e4) / 1e4).toFixed(4).replace(/\.?0+$/, "");
  return t === "-0" ? "0" : t;
}
function ah(e) {
  return `${e.replace(/\.dat$/i, "").normalize("NFKD").replace(/[^A-Za-z0-9_-]+/g, "-").replace(/^-+|-+$/g, "").slice(0, 60).toLowerCase() || "part"}.dat`;
}
function ch(e, t = {}) {
  const n = e.filter((b) => b.indices.length);
  if (!n.length)
    throw new Ot(p("There is no solid body to export as an LDraw part."));
  if (n.reduce((b, B) => b + B.indices.length / 3, 0) > ma)
    throw new Ot(p`The bodies have more than ${ma} triangles, the limit for an LDraw part.`);
  const o = t.edgeAngle ?? 30;
  if (!Number.isFinite(o) || o < 0 || o > 180)
    throw new Ot(p("The edge angle must be between 0 and 180 degrees."));
  const r = new Set(n.map((b) => b.color.toLowerCase())).size > 1, s = 1 / Ei, i = n.map((b) => {
    const B = r && /^#[0-9a-f]{6}$/i.test(b.color) ? `0x2${b.color.slice(1).toUpperCase()}` : "16", N = b.positions, P = [];
    for (let R = 0; R < b.indices.length; R += 3) {
      const J = [];
      for (let E = 0; E < 3; E++) {
        const j = b.indices[R + E] * 3;
        J.push(N[j] * s, -N[j + 2] * s, N[j + 1] * s);
      }
      P.push({ c: B, v: J });
    }
    return P;
  }), a = i.flat();
  if ((t.origin ?? "bottom-center") === "bottom-center") {
    const { min: b, max: B } = us(a), N = [-(b[0] + B[0]) / 2, -B[1], -(b[2] + B[2]) / 2];
    for (const { v: P } of a)
      for (let R = 0; R < 9; R++)
        P[R] += N[R % 3];
  }
  const { size: c } = us(a), l = ah(t.name ?? t.title ?? n[0].name), y = [`0 ${er(t.title ?? n[0].name) || "Part"}`, `0 Name: ${l}`, `0 Author: ${er(t.author ?? "") || "CrispCAD user"}`, "0 !LDRAW_ORG Unofficial_Part"];
  t.license && er(t.license) && y.push(`0 !LICENSE ${er(t.license)}`), y.push("", "0 BFC CERTIFY CCW", "", "0 // Exported by CrispCAD");
  for (const b of t.credits ?? [])
    for (const B of b.split(/\r?\n/))
      er(B, 4100) && y.push(`0 // ${er(B, 4100)}`);
  const w = { triangles: 0, edgeLines: 0, conditionalLines: 0, sizeLdu: c.map((b) => +b.toFixed(2)), sizeMm: [c[0], c[2], c[1]].map((b) => +(b * Ei).toFixed(2)), watertight: !0, boundaryEdges: 0, nonManifoldEdges: 0, inconsistentlyOrientedEdges: 0 }, k = [], S = Math.cos(o * Math.PI / 180);
  for (const b of i) {
    const B = Au(b, 1e-3), { verts: N, faces: P } = B, R = (Z) => N[Z].map(ih).join(" "), J = za(B);
    w.triangles += P.length, w.boundaryEdges += J.boundaryEdges, w.nonManifoldEdges += J.nonManifoldEdges, w.inconsistentlyOrientedEdges += J.inconsistentlyOrientedEdges, J.watertight || (w.watertight = !1);
    for (const [Z, ne, W, q] of P)
      y.push(`3 ${q} ${R(Z)} ${R(ne)} ${R(W)}`);
    const E = P.map(([Z, ne, W]) => Eu([...N[Z], ...N[ne], ...N[W]])), j = /* @__PURE__ */ new Map();
    P.forEach(([Z, ne, W], q) => {
      for (const [Y, ie, le] of [[Z, ne, W], [ne, W, Z], [W, Z, ne]]) {
        const ce = Y < ie ? `${Y},${ie}` : `${ie},${Y}`;
        let ue = j.get(ce);
        ue || j.set(ce, ue = { p: Y, q: ie, faces: [] }), ue.faces.push({ f: q, opposite: le });
      }
    });
    for (const Z of j.values()) {
      const ne = E[Z.faces[0].f], W = Z.faces[1] && E[Z.faces[1].f], q = ne && W ? ne[0] * W[0] + ne[1] * W[1] + ne[2] * W[2] : 1;
      Z.faces.length !== 2 || q < S ? (k.push(`2 24 ${R(Z.p)} ${R(Z.q)}`), w.edgeLines++) : t.conditionalLines && q < 0.99999 && (k.push(`5 24 ${R(Z.p)} ${R(Z.q)} ${R(Z.faces[0].opposite)} ${R(Z.faces[1].opposite)}`), w.conditionalLines++);
    }
  }
  return k.length && y.push(""), { name: l, mime: "application/x-ldraw", text: [...y, ...k].join(`\r
`) + `\r
`, report: w };
}
function Yh(e) {
  const t = e.report;
  return [
    p`${e.name}: ${t.triangles} triangles, ${t.edgeLines} edge lines, ${t.conditionalLines} conditional lines, ${t.sizeMm.join(" × ")} mm (${t.sizeLdu.join(" × ")} LDU).`,
    ...t.watertight ? [] : [p`Not a closed solid: ${t.boundaryEdges} open, ${t.nonManifoldEdges} non-manifold edges.`]
  ].join(`
`);
}
function Wh(e, t, n, o = {}) {
  const r = n.length ? t.filter((w) => n.includes(w.id)) : t.filter((w) => !w.reference && !w.hole), s = r.find((w) => w.reference || w.hole);
  if (s)
    throw new Ot(p`${s.name} is a reference body or a hole and cannot be exported as an LDraw part.`);
  const i = Gu(e, "ldraw", { rootIds: r.map((w) => w.id), nonCommercial: o.nonCommercial }).records.flatMap(({ asset: w, modificationNotes: k }) => [
    `Contains "${w.title}" by ${w.author} (${w.sourceUrl}), licence ${w.licence.spdx}.`,
    `Attribution: ${w.licence.attribution}`,
    `Changes: ${k} Exported from a CrispCAD model, possibly edited further.`
  ]), a = o.title ?? (r.length === 1 ? r[0].name : e.title), { keepOrigin: c, nonCommercial: l, ...y } = o;
  return ch(r, { ...y, title: a, ...c ? { origin: "keep" } : {}, credits: i });
}
class yn extends Error {
  constructor(t) {
    super(t), this.name = "KicadError";
  }
}
function lh(e, t = 64) {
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
        throw new yn(p("The KiCad PCB file is nested too deeply."));
      const c = [];
      if (n.length)
        n[n.length - 1].push(c);
      else {
        if (o !== void 0)
          throw new yn(p("The KiCad PCB file has unexpected trailing data."));
        o = c;
      }
      n.push(c), r++;
      continue;
    }
    if (i === ")") {
      if (!n.length)
        throw new yn(p("The KiCad PCB file has an unmatched closing parenthesis."));
      n.pop(), r++;
      continue;
    }
    if (!n.length)
      throw new yn(p("The KiCad PCB file must start with (kicad_pcb ...)."));
    if (i === '"') {
      r++;
      let c = "", l = !1;
      for (; r < s; ) {
        const y = e[r++];
        if (y === "\\" && r < s) {
          const w = e[r++];
          c += w === "n" ? `
` : w === "r" ? "\r" : w === "t" ? "	" : w;
        } else if (y === '"') {
          l = !0;
          break;
        } else
          c += y;
      }
      if (!l)
        throw new yn(p("The KiCad PCB file has an unterminated string."));
      n[n.length - 1].push(c);
      continue;
    }
    const a = r;
    for (; r < s && e[r] > " " && e[r] !== "(" && e[r] !== ")" && e[r] !== '"'; )
      r++;
    n[n.length - 1].push(e.slice(a, r));
  }
  if (n.length || !Array.isArray(o) || o[0] !== "kicad_pcb")
    throw new yn(p("The file is not a valid KiCad PCB (.kicad_pcb)."));
  return o;
}
const Oc = (e) => Array.isArray(e), at = (e, t) => e.find((n) => Array.isArray(n) && n[0] === t), bn = (e, t) => e.filter((n) => Array.isArray(n) && n[0] === t), sn = (e, t) => {
  if (!e || typeof e[t] != "string")
    return;
  const n = Number(e[t]);
  return Number.isFinite(n) ? n : void 0;
}, Jt = (e, t) => e && typeof e[t] == "string" ? e[t] : void 0, Mt = (e) => {
  const t = sn(e, 1), n = sn(e, 2);
  return t !== void 0 && n !== void 0 ? [t, -n] : void 0;
}, an = (e, t) => Math.hypot(e[0] - t[0], e[1] - t[1]);
function $r(e) {
  let t = 0;
  for (let n = 0; n < e.length; n++) {
    const o = e[n], r = e[(n + 1) % e.length];
    t += o[0] * r[1] - r[0] * o[1];
  }
  return t / 2;
}
function uh(e, t, n, o = 16) {
  const r = e[0], s = e[1], i = t[0], a = t[1], c = n[0], l = n[1], y = 2 * (r * (a - l) + i * (l - s) + c * (s - a));
  if (Math.abs(y) < 1e-9)
    return [e, t, n];
  const w = r * r + s * s, k = i * i + a * a, S = c * c + l * l, b = (w * (a - l) + k * (l - s) + S * (s - a)) / y, B = (w * (c - i) + k * (r - c) + S * (i - r)) / y, N = Math.hypot(r - b, s - B), P = Math.atan2(s - B, r - b), R = Math.atan2(a - B, i - b), J = Math.atan2(l - B, c - b), E = (Y) => (Y % (2 * Math.PI) + 2 * Math.PI) % (2 * Math.PI), j = E(R - P), Z = E(J - P), ne = j <= Z ? Z : Z - 2 * Math.PI, W = Math.max(4, Math.min(48, Math.ceil(Math.abs(ne) / (2 * Math.PI) * o * 4))), q = [];
  for (let Y = 0; Y <= W; Y++) {
    const ie = P + ne * Y / W;
    q.push([b + N * Math.cos(ie), B + N * Math.sin(ie)]);
  }
  return q[0] = e, q[q.length - 1] = n, q;
}
function fh(e, t = 0.08) {
  const n = e.map((r) => [...r]), o = [];
  for (; n.length; ) {
    const r = n.shift();
    let s = !0;
    for (; s; ) {
      s = !1;
      const i = r[r.length - 1], a = r[0];
      if (r.length >= 3 && an(a, i) <= t)
        break;
      let c = -1, l = t, y = !1;
      for (let w = 0; w < n.length; w++) {
        const k = n[w], S = an(i, k[0]), b = an(i, k[k.length - 1]);
        S <= l && (l = S, c = w, y = !1), b <= l && (l = b, c = w, y = !0);
      }
      if (c >= 0) {
        const w = n.splice(c, 1)[0];
        y && w.reverse(), r.push(...w.slice(1)), s = !0;
      }
    }
    if (r.length >= 4 && an(r[0], r[r.length - 1]) <= t && r.pop(), r.length >= 3) {
      const i = [];
      for (const a of r)
        (!i.length || an(i[i.length - 1], a) > 1e-4) && i.push(a);
      i.length >= 3 && an(i[0], i[i.length - 1]) <= 1e-4 && i.pop(), i.length >= 3 && o.push(i);
    }
  }
  return o;
}
function dh(e, t, n = 48) {
  const o = [];
  for (let r = 0; r < n; r++) {
    const s = 2 * Math.PI * r / n;
    o.push([e[0] + t * Math.cos(s), e[1] + t * Math.sin(s)]);
  }
  return o;
}
function hh(e, t, n = 24) {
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
function mh(e) {
  for (const t of bn(e, "property")) {
    const n = (Jt(t, 1) ?? "").trim().toLowerCase();
    if (n === "height" || n === "height_mm" || n === "3d_height" || n === "z_height") {
      const o = (Jt(t, 2) ?? "").trim().replace(/\s*mm$/i, ""), r = Number(o);
      if (Number.isFinite(r) && r > 0 && r <= 500)
        return r;
    }
  }
}
function ph(e, t, n, o) {
  const r = t.toLowerCase(), s = e.toUpperCase();
  return /mountinghole|fiducial|testpoint|logo|silkscreen/.test(r) || /^(H|MH|TP|FID)\d/.test(s) ? 0 : /usb|hdmi|rj45|ethernet|jack|barrel|dc_jack|jst|molex|pinheader|pinsocket|terminalblock|din|sma|bnc/.test(r) || /^(J|CN|CON|P)\d/.test(s) ? /usb_c|usb-c/.test(r) ? 3.5 : 8.5 : /sw_|switch|button|tact|push|slide/.test(r) || /^(SW|BTN|S)\d/.test(s) ? 5 : /relay|transformer|buzzer|speaker|battery|holder/.test(r) ? 10 : /cp_radial|electrolytic|to-220|to-92|dip|sip/.test(r) ? 8 : /qfn|qfp|soic|tssop|ssop|bga|sot|ic|esp32|stm32|atmega|mcu/.test(r) || /^(U|IC)\d/.test(s) ? Math.min(4, Math.max(1.2, Math.min(n, o) * 0.25)) : /led|diode|0402|0603|0805|1206/.test(r) || /^(R|C|L|D|LED|FB|Q)\d/.test(s) ? 1.5 : 2.5;
}
function pa(e, t) {
  const n = t * Math.PI / 180, o = Math.cos(n), r = Math.sin(n);
  return [e[0] * o - e[1] * r, e[0] * r + e[1] * o];
}
function gh(e, t) {
  const n = t === "bottom" ? [["B.CrtYd"], ["B.Fab"], ["B.SilkS", "B.Silkscreen"]] : [["F.CrtYd"], ["F.Fab"], ["F.SilkS", "F.Silkscreen"]];
  for (const a of n) {
    let c = 1 / 0, l = -1 / 0, y = 1 / 0, w = -1 / 0;
    const k = (b, B) => {
      b < c && (c = b), b > l && (l = b), B < y && (y = B), B > w && (w = B);
    }, S = (b) => {
      const B = Jt(at(b, "layer"), 1);
      return B !== void 0 && a.includes(B);
    };
    for (const b of e) {
      if (!Oc(b))
        continue;
      const B = b[0];
      if ((B === "fp_line" || B === "fp_rect") && S(b)) {
        const N = Mt(at(b, "start")), P = Mt(at(b, "end"));
        N && k(N[0], N[1]), P && k(P[0], P[1]);
      } else if (B === "fp_circle" && S(b)) {
        const N = Mt(at(b, "center")), P = Mt(at(b, "end"));
        if (N && P) {
          const R = an(N, P);
          k(N[0] - R, N[1] - R), k(N[0] + R, N[1] + R);
        }
      } else if (B === "fp_poly" && S(b)) {
        const N = at(b, "pts");
        if (N)
          for (const P of bn(N, "xy")) {
            const R = Mt(P);
            R && k(R[0], R[1]);
          }
      }
    }
    if (Number.isFinite(c) && l - c > 0.1 && w - y > 0.1)
      return { minX: c, maxX: l, minY: y, maxY: w };
  }
  let o = 1 / 0, r = -1 / 0, s = 1 / 0, i = -1 / 0;
  for (const a of bn(e, "pad")) {
    const c = Mt(at(a, "at")), l = at(a, "size"), y = (sn(l, 1) ?? 0) / 2, w = (sn(l, 2) ?? y * 2) / 2;
    c && (o = Math.min(o, c[0] - y), r = Math.max(r, c[0] + y), s = Math.min(s, c[1] - w), i = Math.max(i, c[1] + w));
  }
  return Number.isFinite(o) && r - o > 0.1 && i - s > 0.1 ? { minX: o, maxX: r, minY: s, maxY: i } : null;
}
function Gh(e, t, n = {}) {
  const o = n.maxBytes ?? 16777216, r = typeof t == "string" ? t : new TextDecoder().decode(t);
  if (r.length > o)
    throw new yn(p`The KiCad PCB file exceeds the ${(o / (1024 * 1024)).toFixed(0)} MiB limit.`);
  const s = lh(r), i = n.minHoleMm ?? 1.2, a = at(s, "general"), c = n.thicknessMm ?? sn(at(a ?? [], "thickness"), 1) ?? 1.6;
  if (!(c >= 0.1 && c <= 50))
    throw new yn(p("The KiCad board thickness must lie between 0.1 and 50 mm."));
  const l = [], y = [];
  for (const ae of s) {
    if (!Oc(ae))
      continue;
    const ee = ae[0];
    if (Jt(at(ae, "layer"), 1) === "Edge.Cuts") {
      if (ee === "gr_rect") {
        const te = Mt(at(ae, "start")), ye = Mt(at(ae, "end"));
        if (te && ye) {
          const De = Math.min(te[0], ye[0]), Ve = Math.max(te[0], ye[0]), L = Math.min(te[1], ye[1]), D = Math.max(te[1], ye[1]);
          Ve - De > 1e-4 && D - L > 1e-4 && l.push([[De, L], [Ve, L], [Ve, D], [De, D]]);
        }
      } else if (ee === "gr_circle") {
        const te = Mt(at(ae, "center")), ye = Mt(at(ae, "end"));
        if (te && ye) {
          const De = an(te, ye);
          De > 1e-4 && l.push(dh(te, De));
        }
      } else if (ee === "gr_poly") {
        const te = at(ae, "pts");
        if (te) {
          const ye = bn(te, "xy").map(Mt).filter((De) => !!De);
          ye.length >= 3 && l.push(ye);
        }
      } else if (ee === "gr_line") {
        const te = Mt(at(ae, "start")), ye = Mt(at(ae, "end"));
        te && ye && an(te, ye) > 1e-5 && y.push([te, ye]);
      } else if (ee === "gr_arc") {
        const te = Mt(at(ae, "start")), ye = Mt(at(ae, "mid")), De = Mt(at(ae, "end"));
        if (te && ye && De)
          y.push(uh(te, ye, De));
        else if (te && De) {
          const Ve = sn(at(ae, "angle"), 1);
          if (Ve !== void 0) {
            const L = an(te, De), D = Math.atan2(De[1] - te[1], De[0] - te[0]), U = -Ve * Math.PI / 180, xe = Math.max(4, Math.min(48, Math.ceil(Math.abs(U) / (2 * Math.PI) * 64))), z = [];
            for (let he = 0; he <= xe; he++) {
              const ge = D + U * he / xe;
              z.push([te[0] + L * Math.cos(ge), te[1] + L * Math.sin(ge)]);
            }
            y.push(z);
          }
        }
      }
    }
  }
  if (l.push(...fh(y)), !l.length)
    throw new yn(p("The KiCad PCB has no closed board outline on Edge.Cuts."));
  l.sort((ae, ee) => Math.abs($r(ee)) - Math.abs($r(ae)));
  const w = l[0], k = l.slice(1), S = w.map((ae) => ae[0]), b = w.map((ae) => ae[1]), B = Math.min(...S), N = Math.max(...S), P = Math.min(...b), R = Math.max(...b), J = (B + N) / 2, E = (P + R) / 2, j = N - B, Z = R - P, ne = (ae) => [Number((ae[0] - J).toFixed(4)), Number((ae[1] - E).toFixed(4))], W = w.map(ne);
  $r(W) < 0 && W.reverse();
  const q = k.map((ae) => {
    const ee = ae.map(ne);
    return $r(ee) > 0 && ee.reverse(), ee;
  }), Y = [...bn(s, "footprint"), ...bn(s, "module")], ie = [], le = [];
  let ce = 0, ue = 0, d = 0;
  for (const ae of Y) {
    const ee = Jt(ae, 1) ?? "", H = at(ae, "at"), te = Mt(H) ?? [0, 0], ye = sn(H, 3) ?? 0, Ve = (Jt(at(ae, "layer"), 1) ?? "F.Cu") === "B.Cu" ? "bottom" : "top";
    let L = "", D = "";
    for (const Ce of bn(ae, "property")) {
      const ve = Jt(Ce, 1), Ne = Jt(Ce, 2) ?? "";
      ve === "Reference" ? L = Ne : ve === "Value" && (D = Ne);
    }
    if (!L || !D)
      for (const Ce of bn(ae, "fp_text")) {
        const ve = Jt(Ce, 1), Ne = Jt(Ce, 2) ?? "";
        ve === "reference" && !L ? L = Ne : ve === "value" && !D && (D = Ne);
      }
    for (const Ce of bn(ae, "pad")) {
      const ve = Jt(Ce, 2);
      if (ve !== "thru_hole" && ve !== "np_thru_hole")
        continue;
      const Ne = at(Ce, "drill");
      if (!Ne)
        continue;
      const Re = Jt(Ne, 1) === "oval", Ue = sn(Ne, Re ? 2 : 1), Ge = Re ? sn(Ne, 3) : void 0;
      if (Ue === void 0 || Ue <= 0)
        continue;
      if (Math.max(Ue, Ge ?? Ue) < i) {
        ce++;
        continue;
      }
      const qe = at(Ce, "at"), bt = Mt(qe) ?? [0, 0], gt = sn(qe, 3) ?? 0, nt = pa(bt, ye), qt = te[0] + nt[0] - J, Kt = te[1] + nt[1] - E;
      if (Re && Ge !== void 0 && Math.abs(Ue - Ge) > 0.05) {
        const Mn = Math.max(Ue, Ge), Or = Math.min(Ue, Ge), $n = gt + (Ge > Ue ? 90 : 0);
        ie.push({
          xMm: Number(qt.toFixed(4)),
          yMm: Number(Kt.toFixed(4)),
          diameterMm: Or,
          slotLengthMm: Mn,
          angleDeg: Number($n.toFixed(3)),
          plated: ve === "thru_hole"
        });
      } else
        ie.push({
          xMm: Number(qt.toFixed(4)),
          yMm: Number(Kt.toFixed(4)),
          diameterMm: Ue,
          plated: ve === "thru_hole"
        });
    }
    const U = gh(ae, Ve);
    if (!U)
      continue;
    const xe = U.maxX - U.minX, z = U.maxY - U.minY, he = mh(ae), ge = he ?? ph(L, ee, xe, z);
    if (!(ge > 0))
      continue;
    he !== void 0 ? ue++ : d++;
    const me = [(U.minX + U.maxX) / 2, (U.minY + U.maxY) / 2], we = pa(me, ye);
    le.push({
      reference: L || ee || "Part",
      value: D,
      footprint: ee,
      side: Ve,
      xMm: Number((te[0] + we[0] - J).toFixed(4)),
      yMm: Number((te[1] + we[1] - E).toFixed(4)),
      widthMm: Number(xe.toFixed(3)),
      depthMm: Number(z.toFixed(3)),
      heightMm: Number(ge.toFixed(3)),
      heightSource: he !== void 0 ? "property" : "estimated"
    });
  }
  const m = e.replace(/\.kicad_pcb$/i, "").trim() || "KiCad board", g = Cr(m);
  g.sketches = {};
  const h = Se(), $ = {
    version: 1,
    id: h,
    name: `${m} outline`,
    plane: "XY",
    profile: { kind: "outline", id: Se(), points: W }
  };
  g.sketches[h] = $;
  const T = Se(), O = {
    id: T,
    kind: "extrusion",
    featureVersion: 1,
    sketchId: h,
    distance: c,
    symmetric: !1,
    name: `${m} PCB`,
    color: "#2d7a47",
    transform: ft(),
    reference: !0
  };
  g.nodes[T] = O;
  let G = T;
  const V = [], Q = c + 1;
  for (const ae of q) {
    const ee = Se(), H = Se(), te = $r(ae) < 0 ? [...ae].reverse() : ae;
    g.sketches[H] = {
      version: 1,
      id: H,
      name: "Board cutout",
      plane: "XY",
      profile: { kind: "outline", id: Se(), points: te }
    }, g.nodes[ee] = {
      id: ee,
      kind: "extrusion",
      featureVersion: 1,
      sketchId: H,
      distance: Q,
      symmetric: !1,
      name: "Board cutout",
      color: "#2d7a47",
      transform: { position: [0, 0, -0.5], rotation: [0, 0, 0], scale: [1, 1, 1] },
      reference: !0
    }, V.push(ee);
  }
  for (const ae of ie) {
    const ee = Se();
    if (ae.slotLengthMm && ae.slotLengthMm > ae.diameterMm) {
      const H = Se();
      g.sketches[H] = {
        version: 1,
        id: H,
        name: "Slot hole",
        plane: "XY",
        profile: { kind: "outline", id: Se(), points: hh(ae.slotLengthMm, ae.diameterMm) }
      }, g.nodes[ee] = {
        id: ee,
        kind: "extrusion",
        featureVersion: 1,
        sketchId: H,
        distance: Q,
        symmetric: !1,
        name: "Slot hole",
        color: "#2d7a47",
        transform: { position: [ae.xMm, ae.yMm, -0.5], rotation: [0, 0, ae.angleDeg ?? 0], scale: [1, 1, 1] },
        reference: !0
      };
    } else
      g.nodes[ee] = {
        id: ee,
        kind: "cylinder",
        radius: ae.diameterMm / 2,
        height: Q,
        segments: 32,
        name: "Board hole",
        color: "#2d7a47",
        transform: { position: [ae.xMm, ae.yMm, c / 2], rotation: [0, 0, 0], scale: [1, 1, 1] },
        reference: !0
      };
    V.push(ee);
  }
  if (V.length) {
    const ae = Se();
    g.nodes[ae] = {
      id: ae,
      kind: "boolean",
      operation: "subtract",
      inputs: [T, ...V],
      name: `${m} PCB`,
      color: "#2d7a47",
      transform: ft(),
      reference: !0
    }, G = ae;
  }
  if (g.roots.push(G), le.length) {
    const ae = [];
    for (const ee of le) {
      const H = Se(), te = ee.side === "top" ? c + ee.heightMm / 2 : -ee.heightMm / 2;
      g.nodes[H] = {
        id: H,
        kind: "box",
        size: [ee.widthMm, ee.depthMm, ee.heightMm],
        name: ee.value ? `${ee.reference} (${ee.value})` : ee.reference,
        color: "#3b4252",
        transform: { position: [ee.xMm, ee.yMm, te], rotation: [0, 0, 0], scale: [1, 1, 1] },
        reference: !0
      }, ae.push(H);
    }
    if (ae.length === 1)
      g.roots.push(ae[0]);
    else {
      const ee = Se();
      g.nodes[ee] = {
        id: ee,
        kind: "boolean",
        operation: "union",
        inputs: ae,
        name: `${m} components`,
        color: "#3b4252",
        transform: ft(),
        reference: !0
      }, g.roots.push(ee);
    }
  }
  return g.version = Math.max(g.version, 16), {
    fragment: on(g),
    report: {
      fileName: e,
      sizeMm: [Number(j.toFixed(3)), Number(Z.toFixed(3)), Number(c.toFixed(3))],
      offsetMm: [Number(J.toFixed(3)), Number(E.toFixed(3))],
      cutoutCount: q.length,
      holeCount: ie.length,
      skippedSmallHoles: ce,
      componentCount: le.length,
      explicitHeightCount: ue,
      estimatedHeightCount: d,
      holes: ie,
      components: le
    }
  };
}
function Xh(e) {
  const [t, n, o] = e.sizeMm;
  return `${[
    p`Imported KiCad board ${e.fileName} as reference: ${t.toFixed(1)} × ${n.toFixed(1)} × ${o.toFixed(2)} mm`,
    p`${String(e.holeCount)} holes${e.cutoutCount ? p`, ${String(e.cutoutCount)} cutouts` : ""}`,
    p`${String(e.componentCount)} components (${String(e.explicitHeightCount)} explicit heights, ${String(e.estimatedHeightCount)} estimated)`
  ].join("; ")}.`;
}
export {
  bs as ATTRIBUTION_3MF_PARTS,
  Qh as BrepFormatError,
  em as DEFAULT_FDM_SLICE_SETTINGS,
  jm as DEFAULT_PRINTABILITY_SETTINGS,
  ep as DEFAULT_VIEW,
  tm as FREECAD_LIMITS_DESKTOP,
  nm as FREECAD_LIMITS_TABLET,
  rm as FreecadError,
  om as GeometryResourceLimitError,
  sm as IDENTITY_PLACEMENT,
  yn as KicadError,
  eh as LDRAW_LIMITS_DESKTOP,
  Jh as LDRAW_LIMITS_TABLET,
  im as LDRAW_MIRROR_URL,
  td as LOST_VOLUME_SHARE,
  vc as LYL_LIMITS_DESKTOP,
  Bh as LYL_LIMITS_TABLET,
  Qo as LYL_READER_VERSION,
  Ed as LYL_SCHEMAS,
  Ot as LdrawError,
  da as LdrawMissingError,
  Bt as LylError,
  Um as MAX_MANUFACTURING_FINDINGS,
  Ym as MAX_OVERLAP_BODIES,
  _h as MESH_IMPORT_FORMATS,
  Yf as MODEL_LIBRARY_MESH_CHECK_VERSION,
  mo as MODEL_LIBRARY_MESH_MAX_BYTES,
  ir as MODEL_LIBRARY_MESH_MAX_TRIANGLES,
  Om as PRINTABILITY_CHECK_VERSION,
  Hf as RENDER_VIEWS,
  am as SLICER_ROLE_INFILL,
  cm as SLICER_ROLE_INNER_WALL,
  lm as SLICER_ROLE_OUTER_WALL,
  um as SLICER_ROLE_SKIN,
  fm as SLICER_ROLE_SKIRT,
  Dm as TriangleBvh,
  dm as assemblyCutJogs,
  hm as blobSource,
  tp as bookletPdf,
  Jm as checkManufacturing,
  Xm as checkMechanism,
  fu as checkMeshTopology,
  Nm as checkMinWall,
  Gf as checkModelLibrarySTL,
  Tm as checkPrintability,
  Dh as compareModelChange,
  op as composePlacements,
  mm as createGeometryKernel,
  Nh as describeLoss,
  Th as describePieces,
  na as encodePNG,
  pm as entriesLdrawLibrary,
  Sh as export3MF,
  Ah as exportAttributed3MF,
  Eh as exportAttributedSTL,
  Wh as exportDocumentLdraw,
  ch as exportLdrawPart,
  Ad as exportMJCF,
  Fh as exportMJCFArchive,
  Lm as exportMeshIssues,
  cd as exportOBJ,
  Rh as exportOBJArchive,
  Kf as exportSTL,
  Md as exportURDF,
  Lh as exportURDFArchive,
  gm as firstMaterial,
  Fm as formatExportMeshIssues,
  Xh as formatKicadReport,
  Yh as formatLdrawExport,
  Kh as formatLdrawReport,
  Uh as formatLylReport,
  ym as getBundledFontData,
  pd as import3MF,
  kc as importMeshFile,
  ad as importOBJ,
  ud as importPLY,
  yc as importSTL,
  jh as insertKcadCatalogModel,
  Ch as insertModelLibrarySTL,
  Ih as insertModelLibrarySource,
  Ua as inspectBodies,
  qm as inspectSurfaceBlends,
  sp as invertPlacement,
  bm as isFreecadFileName,
  ip as isIdentityPlacement,
  Xf as kcadCatalogFragment,
  Gh as kicadImport,
  ah as ldrawFileName,
  qh as ldrawImport,
  wm as ldrawLibraryPath,
  nh as ldrawPartName,
  zh as lylImport,
  Ja as massProperties,
  Wm as materialMeasures,
  Zm as measureDesign,
  Ph as meshFileFragment,
  nd as meshPieces,
  xm as normalizeFdmSettings,
  Mm as openLdrawMirror,
  $m as openZipLdrawLibrary,
  bc as orientShells,
  Vh as packLdrawModel,
  km as packedColor,
  id as parseMTL,
  ap as planFreecadImport,
  vm as probeSections,
  np as rasterize,
  Sm as readBrepTopology,
  Am as readFreecadDocument,
  Ud as readLylMesh,
  jd as readLylProject,
  Oh as renderBodies,
  Pm as repairMesh,
  cp as rotateVector,
  io as scriptParts,
  Em as sectionFrame,
  lp as sketchIslands,
  up as sketchLoops,
  Cm as sliceBodiesForFdm,
  Bm as symmetricEigen
};
