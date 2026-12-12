#!/usr/bin/env node
// SPDX-License-Identifier: BSD-3-Clause
import {readFile} from 'node:fs/promises';
import {asmPickerExamples} from '../overlay/scratch-gui/src/lib/bw-asm/blink-machines.js';
import {asmTargetForDevice} from '../overlay/scratch-gui/src/lib/bw-asm/assemble-route.js';
import {codeLanguageRoutes, codeProfileLanguages, codeProfileMachines, isSpectrumDevice}
    from '../overlay/scratch-gui/src/lib/bw-matrix/code-languages.js';
import {codeExampleMachines, examplesForCode, groupCodeExamples, matchesCodeExampleScope}
    from '../overlay/scratch-gui/src/lib/code-example-library.js';
import {cowgolEm22BootRoutes, COWGOL_IN_APP_TARGETS, COWGOL_MACHINES}
    from '../overlay/scratch-gui/src/lib/bw-lang/cowgol-compile.js';
import {CRISPBASIC_CPM_PROFILE} from '../overlay/scratch-gui/src/lib/crispbasic-compiler.js';
import {toolsForTarget} from '../overlay/scratch-gui/src/lib/cowgol-wasm/pipeline.js';
import {COWGOL_WASM_PINS} from '../overlay/scratch-gui/src/lib/cowgol-wasm/pins.js';

const catalog = JSON.parse(await readFile(new URL('../overlay/scratch-gui/examples/index.json', import.meta.url), 'utf8'));
const examples = [...examplesForCode, ...(Array.isArray(catalog) ? catalog : catalog.examples)
    .filter(example => example.files?.program)];
const title = example => typeof example.title === 'string' ? example.title : example.title?.en || example.id;
const runnable = new Set(['browser', 'simulator', 'guest', 'hardware', 'conversion']);

function examplesForRoute (language, machine, route) {
    const ackBasic = language === 'basic' && route.id.startsWith('ack:');
    const scope = {
        language: ackBasic ? 'ack-basic' : language, machine: machine || 'stage',
        ...(language === 'basic' && !ackBasic && {
            basicProfile: !machine && route.id === CRISPBASIC_CPM_PROFILE ? 'crispbasic' :
                (route.editorProfile || route.id)
        }),
        ...(route.riscvCompiler && {riscvCompiler: route.riscvCompiler})
    };
    const entries = examples.filter(example => {
        // A lazy edition carries its own runtime. Mapping a regular source
        // profile to an extra compiler action must not advertise that edition
        // as runnable on the compiler target.
        if (example.resource && example.profile && example.profile !== route.id) return false;
        if (!matchesCodeExampleScope(example, scope) &&
            !(scope.basicProfile === 'crispbasic' && route.id === 'crispbasic' &&
                matchesCodeExampleScope(example, {...scope, machine: 'stage'}))) return false;
        if (language === 'cowgol') return example.routes?.includes(route.id);
        if (ackBasic || (language === 'c' && route.id !== 'direct-c') || route.id.startsWith('ack:')) {
            return example.routes?.includes(route.id);
        }
        if (language === 'c') return example.routes?.includes(route.id) || example.runProfile === 'bw-run-direct-c';
        // Pascal-P5 has its own Run action; an example written for ACK routes only is not its case.
        const routes = Array.isArray(example.routes) ? example.routes : [];
        if (routes.length && routes.every(id => id.startsWith('ack:'))) return false;
        return true;
    });
    if (language !== 'asm') return entries;
    // Mirror the picker: it offers the device's starters (with Blink 0 in
    // place of blink) and hides a library copy of a starter on the same machine.
    const starters = asmPickerExamples(machine, asmTargetForDevice, isSpectrumDevice)
        .map(example => ({...example, title: {en: example.label, de: example.labelDe}}));
    const key = example => JSON.stringify([example.source?.trim(), title(example)]);
    const local = new Set(starters.map(key));
    // The picker hides a copy only where every machine it names offers the
    // starter; on the machine at hand, a matching starter is the same lesson.
    return [...starters, ...entries.filter(example => !local.has(key(example)))];
}

function sourceRoutes (language, machine) {
    const routes = codeLanguageRoutes(language, machine, {usbAvailable: true});
    if (language !== 'cowgol') return routes;
    // In Node the browser worker client is absent. Account for the exact
    // targets whose local tools are packaged in every shipping browser build.
    const bootProfiles = new Set(cowgolEm22BootRoutes().map(({profile}) => profile));
    const targets = machine ? COWGOL_MACHINES[machine]?.targets || [] :
        [...COWGOL_IN_APP_TARGETS, ...bootProfiles];
    const packaged = targets.filter(id => {
        const tools = toolsForTarget(bootProfiles.has(id) ? 'em22' : id);
        return tools.length && tools.every(tool => COWGOL_WASM_PINS.bundled.tools[tool]);
    }).filter(id => !routes.some(route => route.id === id));
    return [...routes, ...packaged.map(id => ({id, kind: 'simulator'}))];
}

const rows = [];
for (const {id: language} of codeProfileLanguages) {
    for (const {id: machine} of codeProfileMachines) {
        for (const route of sourceRoutes(language, machine)) {
            if (route.runnable === false || !runnable.has(route.kind)) continue;
            if (language === 'basic' && route.id.startsWith('ack:')) continue; // Same profile, separate internal editor ID.
            const variants = language === 'c' && route.id === 'shecc' ?
                [{...route, riscvCompiler: 'browser'}, {...route, id: 'shecc', riscvCompiler: 'server'}] : [route];
            for (const variant of variants) {
                const groups = groupCodeExamples(examplesForRoute(language, machine, variant),
                    item => item.label || title(item));
                const count = groups.length;
                // A route this build gates off (owner media, an unconfigured
                // compiler endpoint) is listed so the matrix records it as unavailable.
                rows.push({machine: machine || 'stage', language, profile: variant.riscvCompiler || variant.id,
                    count, missing: Math.max(12 - count, 0), ...(route.available === false && {available: false}),
                    ...(variant.editorProfile && {editorProfile: variant.editorProfile}),
                    ...(variant.runAction && {runAction: variant.runAction}),
                    ...(process.argv.includes('--cases') && {
                        examples: groups.flatMap(group => group.variants.map(example => ({
                            id: example.id, title: group.title, runProfile: example.runProfile || null,
                            program: example.files?.program || null,
                            circuit: example.circuitPath || example.benches?.[machine] || example.files?.circuit || null
                        })))
                    })});
            }
        }
    }
}

// A MicroPython row that offers exactly the Python row's examples on the same
// machine and route is the same journey: the Pico has no separate tab for it.
const ids = row => JSON.stringify(groupCodeExamples(examplesForRoute(row.language, row.machine === 'stage' ? null : row.machine,
    {id: row.profile}), item => item.label || title(item)).flatMap(group => group.variants.map(example => example.id)).sort());
for (let index = rows.length - 1; index >= 0; index--) {
    const row = rows[index];
    if (row.language !== 'micropython') continue;
    const twin = rows.find(other => other.language === 'python' && other.machine === row.machine && other.profile === row.profile);
    if (twin && ids(twin) === ids(row)) rows.splice(index, 1);
}

if (process.argv.includes('--json') || process.argv.includes('--cases')) {
    console.log(JSON.stringify(rows, null, 2));
} else {
    const available = rows.filter(row => row.available !== false);
    const gaps = available.filter(row => row.missing);
    console.log(`${available.length - gaps.length}/${available.length} available source run profiles have at least twelve catalog titles.`);
    if (gaps.length) console.table(gaps.sort((a, b) => b.missing - a.missing));
    const unavailable = rows.length - available.length;
    if (unavailable) console.log(`${unavailable} profiles are unavailable in this inventory environment.`);
}
