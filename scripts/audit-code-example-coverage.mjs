#!/usr/bin/env node
// SPDX-License-Identifier: BSD-3-Clause
import {readFile} from 'node:fs/promises';
import {asmExamplesFor} from '../overlay/scratch-gui/src/lib/bw-asm/examples.js';
import {codeLanguageRoutes, codeProfileLanguages, codeProfileMachines}
    from '../overlay/scratch-gui/src/lib/bw-matrix/code-languages.js';
import {examplesForCode, groupCodeExamples, matchesCodeExampleScope}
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
            basicProfile: !machine && route.id === CRISPBASIC_CPM_PROFILE ? 'crispbasic' : route.id
        }),
        ...(route.riscvCompiler && {riscvCompiler: route.riscvCompiler})
    };
    const entries = examples.filter(example => {
        if (!matchesCodeExampleScope(example, scope) &&
            !(scope.basicProfile === 'crispbasic' && route.id === 'crispbasic' &&
                matchesCodeExampleScope(example, {...scope, machine: 'stage'}))) return false;
        if (language === 'cowgol') return example.routes?.includes(route.id);
        if (ackBasic || (language === 'c' && route.id !== 'direct-c') || route.id.startsWith('ack:')) {
            return example.routes?.includes(route.id);
        }
        if (language === 'c') return example.routes?.includes(route.id) || example.runProfile === 'bw-run-direct-c';
        return true;
    });
    return language === 'asm' ? [...entries, ...asmExamplesFor(machine)] : entries;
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
            if (route.available === false || route.runnable === false || !runnable.has(route.kind)) continue;
            if (language === 'basic' && route.id.startsWith('ack:')) continue; // Same profile, separate internal editor ID.
            const variants = language === 'c' && route.id === 'shecc' ?
                [{...route, riscvCompiler: 'browser'}, {...route, id: 'shecc', riscvCompiler: 'server'}] : [route];
            for (const variant of variants) {
                const groups = groupCodeExamples(examplesForRoute(language, machine, variant),
                    item => item.label || title(item));
                const count = groups.length;
                rows.push({machine: machine || 'stage', language, profile: variant.riscvCompiler || variant.id,
                    count, missing: Math.max(12 - count, 0), ...(process.argv.includes('--cases') && {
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

if (process.argv.includes('--json') || process.argv.includes('--cases')) {
    console.log(JSON.stringify(rows, null, 2));
} else {
    const gaps = rows.filter(row => row.missing);
    console.log(`${rows.length - gaps.length}/${rows.length} available source run profiles have at least twelve catalog titles.`);
    console.table(gaps.sort((a, b) => b.missing - a.missing));
}
