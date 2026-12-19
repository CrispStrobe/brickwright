#!/usr/bin/env node
// SPDX-License-Identifier: BSD-3-Clause
/**
 * Read-only local stdio MCP server (`MCP-READONLY`) for CrispWright.
 *
 * Exposes zero-key, offline, read-only tools for external coding assistants to
 * query pinned runtime packages, part profiles, language/device capability
 * matrices, and distribution-channel policies without touching the network.
 */
import {readFileSync, existsSync} from 'node:fs';
import {join, resolve} from 'node:path';
import {fileURLToPath} from 'node:url';
import readline from 'node:readline';
import {checkDrawing, renderSchematicCardSvg} from './lib/check-drawing.mjs';

const ROOT = resolve(fileURLToPath(new URL('..', import.meta.url)));

/**
 * Optional local `bw-board/spice-sim` engine loader (zero network access).
 * Falls back cleanly to `null` when running against an older pinned `bw-board`
 * or when `bw-board` is not installed in the root workspace.
 */
async function loadLocalSpiceEngine () {
    const candidates = [
        'bw-board/spice-sim',
        join(ROOT, 'packages/scratch-gui/node_modules/bw-board/src/spice-sim.js')
    ];
    for (const spec of candidates) {
        try {
            const mod = await import(spec);
            if (mod && typeof mod.simulateSpice === 'function') {
                return mod;
            }
        } catch {
            // Optional local dependency — fall back cleanly.
        }
    }
    return null;
}

const DEFAULT_SPICE_ENGINE = await loadLocalSpiceEngine();

const TOOLS = Object.freeze([
    {
        name: 'list_runtime_packages',
        description: 'List pinned CrispWright runtime/compiler packages (targets, versions, delivery policy, SHA-256 pins).',
        inputSchema: {type: 'object', properties: {}, additionalProperties: false}
    },
    {
        name: 'list_vendor_pins',
        description: 'Return pinned upstream commits from vendor-pins.json.',
        inputSchema: {type: 'object', properties: {}, additionalProperties: false}
    },
    {
        name: 'query_language_device_matrix',
        description: 'Search docs/generated/LANGUAGE-DEVICE-MATRIX.md for a target MCU, board, or language.',
        inputSchema: {
            type: 'object',
            properties: {
                filter: {type: 'string', description: 'Optional case-insensitive substring filter'}
            },
            additionalProperties: false
        }
    },
    {
        name: 'check_distribution_policy',
        description: 'Return effective capabilities for a CrispWright distribution channel (direct, apple-app-store, microsoft-store, google-play).',
        inputSchema: {
            type: 'object',
            properties: {
                channel: {type: 'string', enum: ['direct', 'apple-app-store', 'microsoft-store', 'google-play']}
            },
            required: ['channel'],
            additionalProperties: false
        }
    },
    {
        name: 'spice_validate',
        description: 'Validate a SPICE3 netlist deck for syntax, ground reference, floating nodes, and voltage-source/inductor loops.',
        inputSchema: {
            type: 'object',
            properties: {
                netlist: {type: 'string', description: 'SPICE3 netlist deck text'}
            },
            required: ['netlist'],
            additionalProperties: false
        }
    },
    {
        name: 'spice_simulate',
        description: 'Run local SPICE3 simulation (.op, .dc, .tran, .ac) via bw-board/spice-sim when available.',
        inputSchema: {
            type: 'object',
            properties: {
                netlist: {type: 'string', description: 'SPICE3 netlist deck text'},
                async: {type: 'boolean', description: 'When true, run as a tracked background task and return a taskId'},
                options: {
                    type: 'object',
                    properties: {
                        integrationMethod: {type: 'string', enum: ['trap', 'be', 'gear2']},
                        maxPoints: {type: 'integer', minimum: 1}
                    },
                    additionalProperties: false
                },
                budget: {
                    type: 'object',
                    properties: {
                        maxMemoryMb: {type: 'number', minimum: 1},
                        timeoutMs: {type: 'number', minimum: 1}
                    },
                    additionalProperties: false
                }
            },
            required: ['netlist'],
            additionalProperties: false
        }
    },
    {
        name: 'spice_measure',
        description: 'Evaluate SPICE .measure directives on a netlist deck and return structured measurement JSON.',
        inputSchema: {
            type: 'object',
            properties: {
                netlist: {type: 'string', description: 'SPICE3 netlist deck text'},
                measures: {
                    type: 'array',
                    items: {type: 'string'},
                    description: 'Optional extra .measure directive lines to evaluate alongside any in the deck'
                },
                budget: {
                    type: 'object',
                    properties: {
                        maxMemoryMb: {type: 'number', minimum: 1},
                        timeoutMs: {type: 'number', minimum: 1}
                    },
                    additionalProperties: false
                }
            },
            required: ['netlist'],
            additionalProperties: false
        }
    },
    {
        name: 'check_drawing',
        description: 'Lint a schematic/circuit JSON for layout and wiring defects and optionally return a compact SVG preview card.',
        inputSchema: {
            type: 'object',
            properties: {
                circuit: {type: 'object', description: 'Circuit JSON with parts and wires'},
                includePreview: {type: 'boolean', description: 'When true, attach a compact XSS-safe SVG schematic preview card'},
                title: {type: 'string', description: 'Optional title for the schematic preview card'},
                options: {type: 'object', description: 'Optional linter thresholds/options'}
            },
            required: ['circuit'],
            additionalProperties: false
        }
    },
    {
        name: 'task_status',
        description: 'Query status and progress of a tracked long-running MCP analysis task (or list all tasks when taskId is omitted).',
        inputSchema: {
            type: 'object',
            properties: {
                taskId: {type: 'string', description: 'Optional task ID returned by an async analysis call'}
            },
            additionalProperties: false
        }
    },
    {
        name: 'task_cancel',
        description: 'Cancel a running or queued tracked MCP analysis task by taskId.',
        inputSchema: {
            type: 'object',
            properties: {
                taskId: {type: 'string', description: 'Task ID to cancel'}
            },
            required: ['taskId'],
            additionalProperties: false
        }
    }
]);

function readJson (relPath) {
    return JSON.parse(readFileSync(join(ROOT, relPath), 'utf8'));
}

// ---------------------------------------------------------------------------
// Resource budget guards & in-process async task tracker (`MCP-CARDS-BUDGETS`)
// ---------------------------------------------------------------------------

/**
 * Parse CLI budget flags (`--max-memory <MB>`, `--timeout <ms>`).
 */
export function parseCliBudgetArgs (argv = []) {
    const budget = {};
    for (let i = 0; i < argv.length; i++) {
        const arg = String(argv[i] || '');
        if (arg === '--max-memory' && i + 1 < argv.length) {
            const val = Number(argv[++i]);
            if (Number.isFinite(val) && val > 0) budget.maxMemoryMb = val;
        } else if (arg.startsWith('--max-memory=')) {
            const val = Number(arg.slice('--max-memory='.length));
            if (Number.isFinite(val) && val > 0) budget.maxMemoryMb = val;
        } else if (arg === '--timeout' && i + 1 < argv.length) {
            const val = Number(argv[++i]);
            if (Number.isFinite(val) && val > 0) budget.timeoutMs = val;
        } else if (arg.startsWith('--timeout=')) {
            const val = Number(arg.slice('--timeout='.length));
            if (Number.isFinite(val) && val > 0) budget.timeoutMs = val;
        }
    }
    return budget;
}

function resolveEffectiveBudget (args = {}, opts = {}) {
    const fromOpts = opts.budget && typeof opts.budget === 'object' ? opts.budget : {};
    const fromArgs = args && typeof args.budget === 'object' && args.budget !== null ? args.budget : {};
    const maxMemoryMb = fromArgs.maxMemoryMb ?? opts.maxMemoryMb ?? fromOpts.maxMemoryMb ?? null;
    const timeoutMs = fromArgs.timeoutMs ?? opts.timeoutMs ?? fromOpts.timeoutMs ?? null;
    return {
        maxMemoryMb: Number.isFinite(Number(maxMemoryMb)) && Number(maxMemoryMb) > 0 ? Number(maxMemoryMb) : null,
        timeoutMs: Number.isFinite(Number(timeoutMs)) && Number(timeoutMs) > 0 ? Number(timeoutMs) : null
    };
}

function checkMemoryBudget (budget, toolName, opts = {}) {
    if (!budget.maxMemoryMb) return null;
    const getMemoryMb = typeof opts.getMemoryMb === 'function'
        ? opts.getMemoryMb
        : () => process.memoryUsage().rss / (1024 * 1024);
    const actualMb = Math.round(Number(getMemoryMb()) * 100) / 100;
    if (actualMb > budget.maxMemoryMb) {
        return {
            ok: false,
            code: 'BUDGET_EXCEEDED',
            budget: 'memory',
            tool: toolName,
            limitMb: budget.maxMemoryMb,
            actualMb,
            hint: `Memory usage (${actualMb} MB) exceeded --max-memory limit (${budget.maxMemoryMb} MB). Reduce sweep size, lower maxPoints, or raise --max-memory.`
        };
    }
    return null;
}

function withTimeoutBudget (promise, budget, toolName) {
    if (!budget.timeoutMs) return promise;
    let timer = null;
    const timeoutPromise = new Promise(resolveTimeout => {
        timer = setTimeout(() => {
            resolveTimeout({
                ok: false,
                code: 'BUDGET_EXCEEDED',
                budget: 'timeout',
                tool: toolName,
                limitMs: budget.timeoutMs,
                hint: `Tool "${toolName}" exceeded --timeout limit (${budget.timeoutMs} ms). Narrow the simulation window, increase step size, or raise --timeout.`
            });
        }, budget.timeoutMs);
        if (typeof timer.unref === 'function') timer.unref();
    });
    return Promise.race([
        promise.finally(() => {
            if (timer !== null) clearTimeout(timer);
        }),
        timeoutPromise
    ]);
}

/**
 * Lightweight in-process async task tracker for long-running MCP analyses.
 */
export function createTaskTracker () {
    let seq = 0;
    const tasks = new Map();

    const snapshot = entry => ({
        id: entry.id,
        label: entry.label,
        status: entry.status,
        progress: entry.progress,
        detail: entry.detail,
        createdAt: entry.createdAt,
        updatedAt: entry.updatedAt,
        result: entry.result,
        error: entry.error
    });

    return {
        start (label, executor) {
            const id = `task-${++seq}`;
            const now = Date.now();
            const controller = new AbortController();
            const entry = {
                id,
                label: String(label || 'analysis'),
                status: 'running',
                progress: 0,
                detail: null,
                createdAt: now,
                updatedAt: now,
                result: null,
                error: null,
                controller
            };
            tasks.set(id, entry);

            const setProgress = (progress, detail = null) => {
                if (entry.status !== 'running') return;
                entry.progress = Math.max(0, Math.min(100, Number(progress) || 0));
                if (detail !== null && detail !== undefined) entry.detail = String(detail);
                entry.updatedAt = Date.now();
            };

            Promise.resolve()
                .then(() => executor({signal: controller.signal, setProgress}))
                .then(res => {
                    if (entry.status === 'cancelled') return;
                    entry.status = 'completed';
                    entry.progress = 100;
                    entry.result = res;
                    entry.updatedAt = Date.now();
                })
                .catch(err => {
                    if (entry.status === 'cancelled') return;
                    entry.status = 'failed';
                    entry.error = err?.message || String(err);
                    entry.updatedAt = Date.now();
                });

            return snapshot(entry);
        },

        get (taskId) {
            const entry = tasks.get(String(taskId || ''));
            if (!entry) {
                return {ok: false, code: 'TASK_NOT_FOUND', taskId: String(taskId || '')};
            }
            return {ok: true, task: snapshot(entry)};
        },

        list () {
            return {
                ok: true,
                tasks: [...tasks.values()].map(snapshot)
            };
        },

        cancel (taskId) {
            const entry = tasks.get(String(taskId || ''));
            if (!entry) {
                return {ok: false, code: 'TASK_NOT_FOUND', taskId: String(taskId || '')};
            }
            if (entry.status !== 'running' && entry.status !== 'queued') {
                return {
                    ok: false,
                    code: 'TASK_NOT_CANCELLABLE',
                    status: entry.status,
                    task: snapshot(entry)
                };
            }
            entry.status = 'cancelled';
            entry.updatedAt = Date.now();
            entry.controller.abort();
            return {ok: true, task: snapshot(entry)};
        }
    };
}

const DEFAULT_TASK_TRACKER = createTaskTracker();

// ---------------------------------------------------------------------------
// SPICE3 fallback validator & helpers (`SPICE-PARITY-UI-MCP`)
// ---------------------------------------------------------------------------

const SPICE_ELEMENT_MIN_NODES = Object.freeze({
    R: 2,
    C: 2,
    L: 2,
    V: 2,
    I: 2,
    D: 2,
    B: 2,
    F: 2,
    H: 2,
    Q: 3,
    J: 3,
    M: 4,
    E: 4,
    G: 4,
    S: 4,
    W: 2,
    T: 4,
    K: 0,
    X: 1
});

const SPICE_ELEMENT_MIN_TOKENS = Object.freeze({
    R: 4,
    C: 4,
    L: 4,
    V: 3,
    I: 3,
    D: 4,
    B: 4,
    F: 5,
    H: 5,
    Q: 5,
    J: 5,
    M: 6,
    E: 6,
    G: 6,
    S: 6,
    W: 5,
    T: 5,
    K: 4,
    X: 3
});

function isGroundNode (node) {
    const n = String(node || '').toLowerCase();
    return n === '0' || n === 'gnd' || n === 'gnd!';
}

function normalizeNode (node) {
    return isGroundNode(node) ? '0' : String(node).toLowerCase();
}

function stripInlineComment (line) {
    let inQuote = false;
    for (let i = 0; i < line.length; i++) {
        const ch = line[i];
        if (ch === '"' || ch === '\'') inQuote = !inQuote;
        if (!inQuote && (ch === ';' || (ch === '$' && (i === 0 || /\s/.test(line[i - 1]))))) {
            return line.slice(0, i);
        }
    }
    return line;
}

function joinContinuedSpiceLines (netlist) {
    const rawLines = String(netlist).split(/\r?\n/);
    const logical = [];
    for (let i = 0; i < rawLines.length; i++) {
        const line = rawLines[i];
        const trimmed = line.trim();
        if (!trimmed) continue;
        if (trimmed.startsWith('*')) continue;
        if (trimmed.startsWith('+') && logical.length > 0) {
            logical[logical.length - 1].text += ' ' + trimmed.slice(1).trim();
        } else {
            logical.push({lineNo: i + 1, text: trimmed});
        }
    }
    return logical;
}

function looksLikeSpiceElement (tokens) {
    if (!tokens || tokens.length < 3) return false;
    const prefix = tokens[0][0].toUpperCase();
    return Object.prototype.hasOwnProperty.call(SPICE_ELEMENT_MIN_TOKENS, prefix);
}

/**
 * Built-in offline SPICE3 syntax, ground-reference, floating-node, and
 * voltage-source/inductor DC-loop validator used when `bw-board/spice-sim` is
 * unavailable.
 */
export function validateSpiceFallback (netlist) {
    const diagnostics = [];
    if (typeof netlist !== 'string' || !netlist.trim()) {
        diagnostics.push({
            code: 'EMPTY_NETLIST',
            severity: 'error',
            message: 'SPICE netlist must be a non-empty string.',
            nodeIds: [],
            elementIds: []
        });
        return {valid: false, engine: 'fallback', diagnostics};
    }

    const lines = joinContinuedSpiceLines(netlist);
    if (lines.length === 0) {
        diagnostics.push({
            code: 'EMPTY_NETLIST',
            severity: 'error',
            message: 'SPICE netlist contains no elements or directives.',
            nodeIds: [],
            elementIds: []
        });
        return {valid: false, engine: 'fallback', diagnostics};
    }

    const seenElements = new Set();
    const elements = [];
    let subcktDepth = 0;
    let openSubcktName = null;

    for (let idx = 0; idx < lines.length; idx++) {
        const {lineNo, text} = lines[idx];
        const cleaned = stripInlineComment(text).trim();
        if (!cleaned) continue;
        const tokens = cleaned.split(/\s+/);
        const head = tokens[0];
        const lowerHead = head.toLowerCase();

        // SPICE3 line 1 may be a free-form title card if it is neither a directive nor a valid element.
        if (idx === 0 && !head.startsWith('.') && !looksLikeSpiceElement(tokens)) {
            continue;
        }

        if (head.startsWith('.')) {
            if (lowerHead === '.end') break;
            if (lowerHead === '.subckt') {
                subcktDepth++;
                openSubcktName = tokens[1] || `line:${lineNo}`;
            } else if (lowerHead === '.ends') {
                if (subcktDepth === 0) {
                    diagnostics.push({
                        code: 'UNMATCHED_ENDS',
                        severity: 'error',
                        message: `Unexpected .ends on line ${lineNo} without matching .subckt.`,
                        nodeIds: [],
                        elementIds: []
                    });
                } else {
                    subcktDepth--;
                    if (subcktDepth === 0) openSubcktName = null;
                }
            }
            continue;
        }

        // Skip body of .subckt definitions for top-level connectivity checks.
        if (subcktDepth > 0) continue;

        const prefix = head[0].toUpperCase();
        if (!Object.prototype.hasOwnProperty.call(SPICE_ELEMENT_MIN_TOKENS, prefix)) {
            diagnostics.push({
                code: 'SYNTAX_ERROR',
                severity: 'error',
                message: `Unknown SPICE element prefix "${head}" on line ${lineNo}.`,
                nodeIds: [],
                elementIds: [head]
            });
            continue;
        }

        const minTokens = SPICE_ELEMENT_MIN_TOKENS[prefix];
        if (tokens.length < minTokens) {
            diagnostics.push({
                code: 'SYNTAX_ERROR',
                severity: 'error',
                message: `Element "${head}" on line ${lineNo} expects at least ${minTokens} tokens, got ${tokens.length}.`,
                nodeIds: [],
                elementIds: [head]
            });
            continue;
        }

        const key = head.toLowerCase();
        if (seenElements.has(key)) {
            diagnostics.push({
                code: 'DUPLICATE_ELEMENT',
                severity: 'error',
                message: `Duplicate element name "${head}" on line ${lineNo}.`,
                nodeIds: [],
                elementIds: [head]
            });
        }
        seenElements.add(key);

        let nodes = [];
        if (prefix === 'X') {
            // Xname n1 [n2 ...] subcktName [params...]
            const rawArgs = tokens.slice(1).filter(t => !t.includes('='));
            nodes = rawArgs.slice(0, Math.max(0, rawArgs.length - 1));
        } else {
            const nodeCount = SPICE_ELEMENT_MIN_NODES[prefix];
            nodes = tokens.slice(1, 1 + nodeCount);
        }

        elements.push({name: head, prefix, nodes, lineNo});
    }

    if (subcktDepth > 0) {
        diagnostics.push({
            code: 'UNCLOSED_SUBCKT',
            severity: 'error',
            message: `Unclosed .subckt "${openSubcktName}" (missing .ends).`,
            nodeIds: [],
            elementIds: openSubcktName ? [openSubcktName] : []
        });
    }

    if (elements.length === 0 && diagnostics.length === 0) {
        diagnostics.push({
            code: 'NO_ELEMENTS',
            severity: 'error',
            message: 'SPICE netlist contains no top-level circuit elements.',
            nodeIds: [],
            elementIds: []
        });
        return {valid: false, engine: 'fallback', diagnostics};
    }

    // Track node connectivity & ground presence.
    let hasGround = false;
    const nodeElements = new Map();
    for (const el of elements) {
        for (const rawNode of el.nodes) {
            const n = normalizeNode(rawNode);
            if (n === '0') hasGround = true;
            if (!nodeElements.has(n)) nodeElements.set(n, new Set());
            nodeElements.get(n).add(el.name);
        }
    }

    if (elements.length > 0 && !hasGround) {
        diagnostics.push({
            code: 'MISSING_GROUND',
            severity: 'error',
            message: 'Circuit has no reference ground node ("0" or "GND").',
            nodeIds: ['0'],
            elementIds: []
        });
    }

    // Detect voltage-source-only loops and voltage-source/inductor DC loops (KVL violations).
    const makeDisjointSet = () => {
        const parent = new Map();
        const find = x => {
            if (!parent.has(x)) parent.set(x, x);
            let r = x;
            while (parent.get(r) !== r) r = parent.get(r);
            let cur = x;
            while (parent.get(cur) !== r) {
                const next = parent.get(cur);
                parent.set(cur, r);
                cur = next;
            }
            return r;
        };
        const union = (a, b) => {
            const ra = find(a);
            const rb = find(b);
            if (ra === rb) return false;
            parent.set(ra, rb);
            return true;
        };
        return {union};
    };

    const vOnlyDs = makeDisjointSet();
    const vOnlyLoopElems = new Set();
    for (const el of elements) {
        if (el.prefix !== 'V' || el.nodes.length < 2) continue;
        const a = normalizeNode(el.nodes[0]);
        const b = normalizeNode(el.nodes[1]);
        if (!vOnlyDs.union(a, b)) {
            vOnlyLoopElems.add(el.name);
            diagnostics.push({
                code: 'VOLTAGE_SOURCE_LOOP',
                severity: 'error',
                message: `Voltage source "${el.name}" closes a zero-impedance voltage-source loop between nodes "${a}" and "${b}".`,
                nodeIds: a === b ? [a] : [a, b],
                elementIds: [el.name]
            });
        }
    }

    const vlDs = makeDisjointSet();
    for (const el of elements) {
        if ((el.prefix !== 'V' && el.prefix !== 'L') || el.nodes.length < 2) continue;
        const a = normalizeNode(el.nodes[0]);
        const b = normalizeNode(el.nodes[1]);
        if (!vlDs.union(a, b) && !vOnlyLoopElems.has(el.name)) {
            diagnostics.push({
                code: 'INDUCTOR_VOLTAGE_LOOP',
                severity: 'error',
                message: `Element "${el.name}" forms a DC zero-impedance loop of voltage sources/inductors between nodes "${a}" and "${b}".`,
                nodeIds: a === b ? [a] : [a, b],
                elementIds: [el.name]
            });
        }
    }

    // Warn on floating (single-connection) non-ground nodes.
    for (const [node, elSet] of nodeElements.entries()) {
        if (node === '0') continue;
        if (elSet.size < 2) {
            diagnostics.push({
                code: 'FLOATING_NODE',
                severity: 'warning',
                message: `Node "${node}" is only connected to one element (${[...elSet].join(', ')}).`,
                nodeIds: [node],
                elementIds: [...elSet]
            });
        }
    }

    const valid = diagnostics.every(d => d.severity !== 'error');
    return {valid, engine: 'fallback', diagnostics};
}

function normalizeSpiceDiagnostics (diagnostics) {
    return (diagnostics || []).map(d => ({
        code: d.code || 'SPICE_DIAGNOSTIC',
        severity: d.severity || 'error',
        message: d.message || '',
        nodeIds: Array.isArray(d.nodeIds) ? d.nodeIds : [],
        elementIds: Array.isArray(d.elementIds) ? d.elementIds : []
    }));
}

function mergeMeasuresIntoNetlist (netlist, extraMeasures) {
    const extras = (Array.isArray(extraMeasures) ? extraMeasures : [])
        .map(m => String(m || '').trim())
        .filter(Boolean)
        .map(m => (/^\.meas(ure)?\b/i.test(m) ? m : `.measure ${m}`));

    if (extras.length === 0) return netlist;

    const lines = String(netlist).split(/\r?\n/);
    const endIdx = lines.findIndex(l => /^\s*\.end\b/i.test(l));
    if (endIdx >= 0) {
        return [...lines.slice(0, endIdx), ...extras, ...lines.slice(endIdx)].join('\n');
    }
    return [...lines, ...extras].join('\n');
}

function extractMeasureDirectives (netlist) {
    return joinContinuedSpiceLines(netlist)
        .map(l => stripInlineComment(l.text).trim())
        .filter(t => /^\.meas(ure)?\b/i.test(t));
}

function truncateTranResult (tran, maxPoints) {
    if (!tran || !Number.isInteger(maxPoints) || maxPoints < 1) return tran;
    if (!Array.isArray(tran.times) || tran.times.length <= maxPoints) return tran;
    const stride = Math.ceil(tran.times.length / maxPoints);
    const indices = [];
    for (let i = 0; i < tran.times.length; i += stride) indices.push(i);
    if (indices[indices.length - 1] !== tran.times.length - 1) {
        indices[indices.length - 1] = tran.times.length - 1;
    }
    const waveforms = {};
    for (const [k, arr] of Object.entries(tran.waveforms || {})) {
        waveforms[k] = indices.map(i => arr[i]);
    }
    return {
        ...tran,
        times: indices.map(i => tran.times[i]),
        waveforms
    };
}

function callTool (name, args = {}, opts = {}) {
    const spiceEngine = opts.spiceEngine !== undefined ? opts.spiceEngine : DEFAULT_SPICE_ENGINE;
    const taskTracker = opts.taskTracker || DEFAULT_TASK_TRACKER;
    const budget = resolveEffectiveBudget(args, opts);

    const memExceeded = checkMemoryBudget(budget, name, opts);
    if (memExceeded) return memExceeded;

    if (name === 'list_runtime_packages') {
        const inv = readJson('overlay/scratch-gui/src/lib/runtime-package-inventory.json');
        return inv.packages.map(pkg => ({
            id: pkg.id,
            name: pkg.name,
            version: pkg.version,
            kind: pkg.kind,
            targets: pkg.targets,
            delivery: pkg.delivery,
            bundled: pkg.bundled,
            origin: pkg.origin,
            manifestSha256: pkg.integrity?.manifest?.sha256 || null
        }));
    }
    if (name === 'list_vendor_pins') {
        return readJson('vendor-pins.json');
    }
    if (name === 'query_language_device_matrix') {
        const p = join(ROOT, 'docs/generated/LANGUAGE-DEVICE-MATRIX.md');
        if (!existsSync(p)) return {lines: [], note: 'LANGUAGE-DEVICE-MATRIX.md not generated'};
        const lines = readFileSync(p, 'utf8').split(/\r?\n/);
        const needle = String(args.filter || '').trim().toLowerCase();
        const matched = needle ? lines.filter(l => l.toLowerCase().includes(needle)) : lines.slice(0, 80);
        return {totalLines: lines.length, matchedCount: matched.length, lines: matched.slice(0, 80)};
    }
    if (name === 'check_distribution_policy') {
        const channel = String(args.channel || 'direct');
        const deny = channel === 'apple-app-store' || channel === 'google-play';
        return {
            channel,
            remoteExtensions: deny ? 'deny' : 'allow',
            executableToolchains: deny ? 'deny' : 'allow',
            machineImages: deny ? 'deny' : 'allow',
            classicBtRfcomm: channel === 'apple-app-store' ? 'deny' : 'allow',
            iosMfiExternalAccessory: channel === 'apple-app-store' ? 'deny' : 'opt-in'
        };
    }
    if (name === 'spice_validate') {
        if (typeof args.netlist !== 'string') {
            const err = new Error('spice_validate requires a string "netlist" argument');
            err.code = -32602;
            throw err;
        }
        if (spiceEngine && typeof spiceEngine.validateSpiceNetlist === 'function') {
            const res = spiceEngine.validateSpiceNetlist(args.netlist);
            return {
                valid: Boolean(res.valid),
                engine: 'bw-board/spice-sim',
                diagnostics: normalizeSpiceDiagnostics(res.diagnostics)
            };
        }
        return validateSpiceFallback(args.netlist);
    }
    if (name === 'spice_simulate') {
        if (typeof args.netlist !== 'string') {
            const err = new Error('spice_simulate requires a string "netlist" argument');
            err.code = -32602;
            throw err;
        }
        if (!spiceEngine || typeof spiceEngine.simulateSpice !== 'function') {
            return {
                ok: false,
                reason: 'SPICE_ENGINE_UPGRADE_REQUIRED',
                message: 'Local SPICE simulation requires bw-board/spice-sim (not available in the currently pinned bw-board).',
                validation: validateSpiceFallback(args.netlist)
            };
        }
        const simOptions = args.options && typeof args.options === 'object' ? args.options : {};
        const runSim = async (signal = null) => {
            if (typeof spiceEngine.validateSpiceNetlist === 'function') {
                const check = spiceEngine.validateSpiceNetlist(args.netlist);
                if (!check.valid) {
                    return {
                        ok: false,
                        reason: 'VALIDATION_FAILED',
                        diagnostics: normalizeSpiceDiagnostics(check.diagnostics)
                    };
                }
            }
            const res = await spiceEngine.simulateSpice(args.netlist, signal ? {...simOptions, signal} : simOptions);
            return {
                ok: true,
                engine: 'bw-board/spice-sim',
                op: res.op ?? null,
                dc: res.dc ?? null,
                tran: truncateTranResult(res.tran ?? null, simOptions.maxPoints),
                ac: res.ac ?? null,
                measures: res.measures ?? {}
            };
        };

        if (args.async === true) {
            const task = taskTracker.start('spice_simulate', ({signal}) => withTimeoutBudget(runSim(signal), budget, name));
            return {
                ok: true,
                taskId: task.id,
                status: task.status
            };
        }

        return withTimeoutBudget(runSim(), budget, name);
    }
    if (name === 'spice_measure') {
        if (typeof args.netlist !== 'string') {
            const err = new Error('spice_measure requires a string "netlist" argument');
            err.code = -32602;
            throw err;
        }
        const combinedNetlist = mergeMeasuresIntoNetlist(args.netlist, args.measures);
        const requestedMeasures = extractMeasureDirectives(combinedNetlist);
        if (!spiceEngine || typeof spiceEngine.simulateSpice !== 'function') {
            return {
                ok: false,
                reason: 'SPICE_ENGINE_UPGRADE_REQUIRED',
                message: 'Local SPICE .measure evaluation requires bw-board/spice-sim (not available in the currently pinned bw-board).',
                requestedMeasures
            };
        }
        return withTimeoutBudget((async () => {
            if (typeof spiceEngine.validateSpiceNetlist === 'function') {
                const check = spiceEngine.validateSpiceNetlist(combinedNetlist);
                if (!check.valid) {
                    return {
                        ok: false,
                        reason: 'VALIDATION_FAILED',
                        requestedMeasures,
                        diagnostics: normalizeSpiceDiagnostics(check.diagnostics)
                    };
                }
            }
            const res = await spiceEngine.simulateSpice(combinedNetlist, {});
            return {
                ok: true,
                engine: 'bw-board/spice-sim',
                requestedMeasures,
                measures: res.measures ?? {}
            };
        })(), budget, name);
    }
    if (name === 'check_drawing') {
        if (!args.circuit || typeof args.circuit !== 'object') {
            const err = new Error('check_drawing requires an object "circuit" argument');
            err.code = -32602;
            throw err;
        }
        const lintOpts = args.options && typeof args.options === 'object' ? args.options : {};
        const report = checkDrawing(args.circuit, lintOpts);
        if (args.includePreview === true) {
            return {
                ...report,
                previewMimeType: 'image/svg+xml',
                previewSvg: renderSchematicCardSvg(args.circuit, {
                    title: args.title,
                    checkResult: report
                })
            };
        }
        return report;
    }
    if (name === 'task_status') {
        if (args.taskId !== undefined && args.taskId !== null && String(args.taskId).trim() !== '') {
            return taskTracker.get(args.taskId);
        }
        return taskTracker.list();
    }
    if (name === 'task_cancel') {
        if (typeof args.taskId !== 'string' || !args.taskId.trim()) {
            const err = new Error('task_cancel requires a non-empty string "taskId" argument');
            err.code = -32602;
            throw err;
        }
        return taskTracker.cancel(args.taskId);
    }
    const err = new Error(`Unknown MCP tool: ${name}`);
    err.code = -32602;
    throw err;
}

function wrapToolResult (id, payload) {
    return {
        jsonrpc: '2.0',
        id,
        result: {
            content: [{type: 'text', text: JSON.stringify(payload, null, 2)}]
        }
    };
}

/** Pure JSON-RPC 2.0 MCP request handler for both stdio serving and unit tests. */
export function handleMcpRequest (req, opts = {}) {
    if (!req || typeof req !== 'object' || req.jsonrpc !== '2.0') {
        return {jsonrpc: '2.0', id: req?.id ?? null, error: {code: -32600, message: 'Invalid JSON-RPC 2.0 request'}};
    }
    const {id, method, params} = req;
    try {
        if (method === 'initialize') {
            return {
                jsonrpc: '2.0',
                id,
                result: {
                    protocolVersion: '2024-11-05',
                    capabilities: {tools: {}},
                    serverInfo: {name: 'crispwright-mcp', version: '0.1.0'}
                }
            };
        }
        if (method === 'notifications/initialized') {
            return null;
        }
        if (method === 'tools/list') {
            return {jsonrpc: '2.0', id, result: {tools: TOOLS}};
        }
        if (method === 'tools/call') {
            const payload = callTool(params?.name, params?.arguments || {}, opts);
            if (payload && typeof payload.then === 'function') {
                return payload.then(
                    resolved => wrapToolResult(id, resolved),
                    error => ({
                        jsonrpc: '2.0',
                        id,
                        error: {code: error.code || -32000, message: error.message || String(error)}
                    })
                );
            }
            return wrapToolResult(id, payload);
        }
        return {jsonrpc: '2.0', id, error: {code: -32601, message: `Method not found: ${method}`}};
    } catch (error) {
        return {
            jsonrpc: '2.0',
            id,
            error: {code: error.code || -32000, message: error.message || String(error)}
        };
    }
}

if (process.argv[1] && resolve(process.argv[1]) === fileURLToPath(import.meta.url)) {
    const cliBudget = parseCliBudgetArgs(process.argv.slice(2));
    const rl = readline.createInterface({input: process.stdin, terminal: false});
    rl.on('line', async line => {
        const trimmed = line.trim();
        if (!trimmed) return;
        let parsed;
        try {
            parsed = JSON.parse(trimmed);
        } catch {
            process.stdout.write(JSON.stringify({jsonrpc: '2.0', id: null, error: {code: -32700, message: 'Parse error'}}) + '\n');
            return;
        }
        const reply = await handleMcpRequest(parsed, {budget: cliBudget});
        if (reply) process.stdout.write(JSON.stringify(reply) + '\n');
    });
}
