// SPDX-License-Identifier: BSD-3-Clause
import assert from 'node:assert/strict';
import test from 'node:test';
import {checkDrawing, renderSchematicCardSvg} from '../scripts/lib/check-drawing.mjs';
import {
    handleMcpRequest,
    parseCliBudgetArgs,
    createTaskTracker
} from '../scripts/crispwright-mcp.mjs';

function makeCleanLedCircuit () {
    return {
        title: 'Clean LED Indicator',
        parts: [
            {id: 'VCC', kind: 'vcc', x: 100, y: 60, terminals: ['vcc']},
            {id: 'R1', kind: 'resistor', x: 220, y: 60, terminals: ['a', 'b']},
            {id: 'D1', kind: 'led', x: 340, y: 60, terminals: ['anode', 'cathode']},
            {id: 'GND', kind: 'gnd', x: 460, y: 60, terminals: ['gnd']}
        ],
        wires: [
            {id: 'w1', from: {part: 'VCC', terminal: 'vcc'}, to: {part: 'R1', terminal: 'a'}, color: 'red'},
            {id: 'w2', from: {part: 'R1', terminal: 'b'}, to: {part: 'D1', terminal: 'anode'}, color: 'orange'},
            {id: 'w3', from: {part: 'D1', terminal: 'cathode'}, to: {part: 'GND', terminal: 'gnd'}, color: 'black'}
        ]
    };
}

// ---------------------------------------------------------------------------
// 1. AGENT-COEDIT-LINT (`scripts/lib/check-drawing.mjs`)
// ---------------------------------------------------------------------------

test('checkDrawing passes a clean schematic with score 100 and zero issues', () => {
    const res = checkDrawing(makeCleanLedCircuit());
    assert.equal(res.ok, true);
    assert.equal(res.score, 100);
    assert.deepEqual(res.issues, []);
    assert.equal(res.summary.errors, 0);
});

test('checkDrawing detects PLACEHOLDER_BOX for generic boxes and unknown part kinds', () => {
    const circuit = makeCleanLedCircuit();
    circuit.parts[1] = {id: 'U_BOX', kind: 'placeholder', x: 220, y: 60, terminals: ['a', 'b']};
    circuit.parts.push({id: 'U_MYSTERY', kind: 'mystery_widget_xyz', x: 220, y: 180, terminals: ['a']});
    circuit.wires[0].to = {part: 'U_BOX', terminal: 'a'};
    circuit.wires[1].from = {part: 'U_BOX', terminal: 'b'};
    circuit.wires.push({id: 'w4', from: {part: 'U_MYSTERY', terminal: 'a'}, to: {part: 'GND', terminal: 'gnd'}});

    const res = checkDrawing(circuit);
    assert.equal(res.ok, false);
    assert.ok(res.score < 100);
    const placeholderIssues = res.issues.filter(i => i.code === 'PLACEHOLDER_BOX');
    assert.equal(placeholderIssues.length, 2);
    assert.deepEqual(placeholderIssues.map(i => i.partIds[0]).sort(), ['U_BOX', 'U_MYSTERY']);
    for (const issue of placeholderIssues) {
        assert.ok(issue.fix && issue.fix.length > 10, 'Expected actionable fix');
    }
});

test('checkDrawing detects OVERLAPPING_PARTS for colliding part coordinates', () => {
    const circuit = makeCleanLedCircuit();
    // Place D1 directly on top of R1
    circuit.parts[2].x = 225;
    circuit.parts[2].y = 62;

    const res = checkDrawing(circuit);
    assert.equal(res.ok, false);
    const overlap = res.issues.find(i => i.code === 'OVERLAPPING_PARTS');
    assert.ok(overlap, 'Expected OVERLAPPING_PARTS issue');
    assert.deepEqual(overlap.partIds, ['R1', 'D1']);
    assert.ok(overlap.fix.includes('Move'));
});

test('checkDrawing detects WIRE_THROUGH_PIN when a wire crosses an unrelated pin', () => {
    const circuit = {
        parts: [
            {id: 'VCC', kind: 'vcc', x: 40, y: 100, pins: [{name: 'out', x: 40, y: 100}]},
            {id: 'R1', kind: 'resistor', x: 160, y: 100, pins: [{name: 'a', x: 140, y: 100}, {name: 'b', x: 180, y: 100}]},
            {id: 'GND', kind: 'gnd', x: 300, y: 100, pins: [{name: 'gnd', x: 300, y: 100}]}
        ],
        wires: [
            // Direct horizontal wire from VCC(40,100) to GND(300,100) slices right across R1.a(140,100) & R1.b(180,100)
            {id: 'w_short', points: [{x: 40, y: 100}, {x: 300, y: 100}]}
        ]
    };

    const res = checkDrawing(circuit);
    assert.equal(res.ok, false);
    const shortIssues = res.issues.filter(i => i.code === 'WIRE_THROUGH_PIN');
    assert.ok(shortIssues.length >= 1, 'Expected WIRE_THROUGH_PIN issue');
    assert.deepEqual(shortIssues[0].partIds, ['R1']);
    assert.deepEqual(shortIssues[0].wireIndices, [0]);
    assert.ok(shortIssues[0].fix.toLowerCase().includes('re-route'));
});

test('checkDrawing detects LABEL_ONLY_SPAGHETTI for unconnected parts with zero physical wires', () => {
    const circuit = {
        parts: [
            {id: 'VCC', kind: 'vcc', x: 60, y: 60, terminals: ['vcc']},
            {id: 'R1', kind: 'resistor', x: 160, y: 60, terminals: ['a', 'b']},
            {id: 'D1', kind: 'led', x: 260, y: 60, terminals: ['anode', 'cathode']},
            {id: 'GND', kind: 'gnd', x: 360, y: 60, terminals: ['gnd']},
            {id: 'L1', kind: 'net_label', x: 160, y: 120, terminals: ['in']}
        ],
        wires: [],
        nets: ['VCC', 'LED_A', 'GND']
    };

    const res = checkDrawing(circuit);
    assert.equal(res.ok, false);
    const spaghetti = res.issues.find(i => i.code === 'LABEL_ONLY_SPAGHETTI');
    assert.ok(spaghetti, 'Expected LABEL_ONLY_SPAGHETTI issue');
    assert.ok(spaghetti.partIds.length >= 2);
    assert.ok(spaghetti.fix.toLowerCase().includes('wire'));
});

test('checkDrawing detects FLOATING_WIRE_ENDPOINT for unsnapped coordinates and bad terminal refs', () => {
    const circuit = makeCleanLedCircuit();
    circuit.wires.push({
        id: 'w_float',
        points: [{x: 100, y: 60}, {x: 250, y: 210}] // end (250,210) is floating in mid-air
    });
    circuit.wires.push({
        id: 'w_bad_ref',
        from: {part: 'R1', terminal: 'nonexistent_pin'},
        to: {part: 'GND', terminal: 'gnd'}
    });

    const res = checkDrawing(circuit);
    assert.equal(res.ok, false);
    const floating = res.issues.filter(i => i.code === 'FLOATING_WIRE_ENDPOINT');
    assert.equal(floating.length, 2);
    assert.deepEqual(floating.map(i => i.wireIndices[0]).sort(), [3, 4]);
    assert.ok(floating[0].fix.toLowerCase().includes('snap'));
});

test('checkDrawing detects MISSING_GROUND_REF when active/source parts lack ground', () => {
    const circuit = {
        parts: [
            {id: 'VCC', kind: 'vcc', x: 80, y: 80, terminals: ['vcc']},
            {id: 'R1', kind: 'resistor', x: 200, y: 80, terminals: ['a', 'b']},
            {id: 'D1', kind: 'led', x: 320, y: 80, terminals: ['anode', 'cathode']}
        ],
        wires: [
            {id: 'w1', from: {part: 'VCC', terminal: 'vcc'}, to: {part: 'R1', terminal: 'a'}},
            {id: 'w2', from: {part: 'R1', terminal: 'b'}, to: {part: 'D1', terminal: 'anode'}}
        ]
    };

    const res = checkDrawing(circuit);
    assert.equal(res.ok, false);
    const noGnd = res.issues.find(i => i.code === 'MISSING_GROUND_REF');
    assert.ok(noGnd, 'Expected MISSING_GROUND_REF issue');
    assert.ok(noGnd.partIds.includes('VCC'));
    assert.ok(noGnd.fix.toLowerCase().includes('ground'));
});

test('renderSchematicCardSvg produces compact XSS-safe SVG preview cards', () => {
    const cleanSvg = renderSchematicCardSvg(makeCleanLedCircuit());
    assert.ok(cleanSvg.startsWith('<svg '));
    assert.ok(cleanSvg.endsWith('</svg>'));
    assert.ok(cleanSvg.includes('PASS 100'));

    const xssCircuit = makeCleanLedCircuit();
    const evilId = 'R1<script>alert(1)</script>';
    xssCircuit.parts[1].id = evilId;
    xssCircuit.wires[0].to.part = evilId;
    xssCircuit.wires[1].from.part = evilId;
    xssCircuit.wires[0].color = 'red" onclick="alert(1)';

    const svg = renderSchematicCardSvg(xssCircuit, {title: 'Test <img src=x onerror=alert(1)>'});
    assert.ok(svg.startsWith('<svg '));
    assert.ok(svg.endsWith('</svg>'));
    assert.ok(svg.includes('PASS 100'));
    assert.ok(!svg.includes('<script>'), 'Must escape script tags');
    assert.ok(!svg.includes('<img '), 'Must escape injected HTML tags');
    assert.ok(!svg.includes('onclick='), 'Must sanitize malicious wire color attributes');
    assert.ok(svg.includes('&lt;script&gt;'));
});

// ---------------------------------------------------------------------------
// 2. MCP-CARDS-BUDGETS & check_drawing MCP tool (`scripts/crispwright-mcp.mjs`)
// ---------------------------------------------------------------------------

test('crispwright-mcp advertises check_drawing, task_status, and task_cancel and returns SVG preview cards', () => {
    const list = handleMcpRequest({jsonrpc: '2.0', id: 100, method: 'tools/list'});
    const names = list.result.tools.map(t => t.name);
    for (const expected of ['check_drawing', 'task_status', 'task_cancel']) {
        assert.ok(names.includes(expected), `Missing MCP tool: ${expected}`);
    }

    const call = handleMcpRequest({
        jsonrpc: '2.0',
        id: 101,
        method: 'tools/call',
        params: {
            name: 'check_drawing',
            arguments: {
                circuit: makeCleanLedCircuit(),
                includePreview: true,
                title: 'LED Preview'
            }
        }
    });
    const payload = JSON.parse(call.result.content[0].text);
    assert.equal(payload.ok, true);
    assert.equal(payload.score, 100);
    assert.equal(payload.previewMimeType, 'image/svg+xml');
    assert.ok(payload.previewSvg.startsWith('<svg '));
    assert.ok(payload.previewSvg.includes('LED Preview'));
});

test('MCP resource budget guards parse CLI flags and enforce memory & timeout budgets', async () => {
    assert.deepEqual(
        parseCliBudgetArgs(['--max-memory', '256', '--timeout=1500']),
        {maxMemoryMb: 256, timeoutMs: 1500}
    );

    // Memory budget exceeded -> structured BUDGET_EXCEEDED with hint
    const memRes = await handleMcpRequest(
        {
            jsonrpc: '2.0',
            id: 200,
            method: 'tools/call',
            params: {name: 'list_vendor_pins', arguments: {}}
        },
        {
            budget: {maxMemoryMb: 64},
            getMemoryMb: () => 128.5
        }
    );
    const memPayload = JSON.parse(memRes.result.content[0].text);
    assert.equal(memPayload.ok, false);
    assert.equal(memPayload.code, 'BUDGET_EXCEEDED');
    assert.equal(memPayload.budget, 'memory');
    assert.equal(memPayload.limitMb, 64);
    assert.ok(memPayload.hint.includes('--max-memory'));

    // Timeout budget exceeded -> structured BUDGET_EXCEEDED without hanging
    const slowEngine = {
        validateSpiceNetlist: () => ({valid: true, diagnostics: []}),
        simulateSpice: () => new Promise(resolve => {
            const t = setTimeout(() => resolve({op: {converged: true}}), 5000);
            if (typeof t.unref === 'function') t.unref();
        })
    };

    const start = Date.now();
    const timeoutRes = await handleMcpRequest(
        {
            jsonrpc: '2.0',
            id: 201,
            method: 'tools/call',
            params: {
                name: 'spice_simulate',
                arguments: {
                    netlist: 'Slow\nV1 in 0 5\nR1 in 0 1k\n.op\n.end',
                    budget: {timeoutMs: 30}
                }
            }
        },
        {spiceEngine: slowEngine}
    );
    const elapsed = Date.now() - start;
    const timeoutPayload = JSON.parse(timeoutRes.result.content[0].text);
    assert.equal(timeoutPayload.ok, false);
    assert.equal(timeoutPayload.code, 'BUDGET_EXCEEDED');
    assert.equal(timeoutPayload.budget, 'timeout');
    assert.equal(timeoutPayload.limitMs, 30);
    assert.ok(timeoutPayload.hint.includes('--timeout'));
    assert.ok(elapsed < 1000, `Expected fast timeout abort, took ${elapsed}ms`);
});

test('MCP task_status and task_cancel track and cancel long-running async tasks cleanly', async () => {
    const tracker = createTaskTracker();
    let aborted = false;

    const slowEngine = {
        validateSpiceNetlist: () => ({valid: true, diagnostics: []}),
        simulateSpice: (_netlist, opts) => new Promise((resolve, reject) => {
            const t = setTimeout(() => resolve({op: {converged: true}}), 5000);
            if (typeof t.unref === 'function') t.unref();
            opts?.signal?.addEventListener('abort', () => {
                aborted = true;
                clearTimeout(t);
                reject(new Error('aborted'));
            });
        })
    };

    // Launch async simulation task
    const launchRes = await handleMcpRequest(
        {
            jsonrpc: '2.0',
            id: 300,
            method: 'tools/call',
            params: {
                name: 'spice_simulate',
                arguments: {
                    netlist: 'Async\nV1 in 0 5\nR1 in 0 1k\n.op\n.end',
                    async: true
                }
            }
        },
        {spiceEngine: slowEngine, taskTracker: tracker}
    );
    const launchPayload = JSON.parse(launchRes.result.content[0].text);
    assert.equal(launchPayload.ok, true);
    assert.equal(launchPayload.status, 'running');
    assert.ok(launchPayload.taskId);

    // Query task_status for specific taskId
    const statusRes = await handleMcpRequest(
        {
            jsonrpc: '2.0',
            id: 301,
            method: 'tools/call',
            params: {name: 'task_status', arguments: {taskId: launchPayload.taskId}}
        },
        {taskTracker: tracker}
    );
    const statusPayload = JSON.parse(statusRes.result.content[0].text);
    assert.equal(statusPayload.ok, true);
    assert.equal(statusPayload.task.id, launchPayload.taskId);
    assert.equal(statusPayload.task.status, 'running');

    // List all tasks via task_status with no taskId
    const listRes = await handleMcpRequest(
        {
            jsonrpc: '2.0',
            id: 302,
            method: 'tools/call',
            params: {name: 'task_status', arguments: {}}
        },
        {taskTracker: tracker}
    );
    const listPayload = JSON.parse(listRes.result.content[0].text);
    assert.equal(listPayload.ok, true);
    assert.equal(listPayload.tasks.length, 1);

    // Cancel running task via task_cancel
    const cancelRes = await handleMcpRequest(
        {
            jsonrpc: '2.0',
            id: 303,
            method: 'tools/call',
            params: {name: 'task_cancel', arguments: {taskId: launchPayload.taskId}}
        },
        {taskTracker: tracker}
    );
    const cancelPayload = JSON.parse(cancelRes.result.content[0].text);
    assert.equal(cancelPayload.ok, true);
    assert.equal(cancelPayload.task.status, 'cancelled');
    assert.equal(aborted, true);

    // Second cancel returns TASK_NOT_CANCELLABLE
    const cancelAgain = await handleMcpRequest(
        {
            jsonrpc: '2.0',
            id: 304,
            method: 'tools/call',
            params: {name: 'task_cancel', arguments: {taskId: launchPayload.taskId}}
        },
        {taskTracker: tracker}
    );
    const cancelAgainPayload = JSON.parse(cancelAgain.result.content[0].text);
    assert.equal(cancelAgainPayload.ok, false);
    assert.equal(cancelAgainPayload.code, 'TASK_NOT_CANCELLABLE');

    // Unknown taskId returns TASK_NOT_FOUND
    const missingRes = await handleMcpRequest(
        {
            jsonrpc: '2.0',
            id: 305,
            method: 'tools/call',
            params: {name: 'task_status', arguments: {taskId: 'task-9999'}}
        },
        {taskTracker: tracker}
    );
    const missingPayload = JSON.parse(missingRes.result.content[0].text);
    assert.equal(missingPayload.ok, false);
    assert.equal(missingPayload.code, 'TASK_NOT_FOUND');
});
