// SPDX-License-Identifier: BSD-3-Clause
import {defaultCowgolLocalCompiler} from '../cowgol-wasm/client.js';
import {withCircuitLogoLibrary} from './circuit-logo.js';

const filesOf = Object.freeze({'ack-basic': 'program.bas', pascal: 'program.p', logo: 'program.c', cowgol: 'program.e'});
const importModule = url => import(/* webpackIgnore: true */ url);

export async function compileCircuitProgram (language, source, {platform = 'em44', signal,
    baseURL = globalThis.document?.baseURI, loadProvider, compileCowgol, timeoutMs = 60000} = {}) {
    if (!Object.hasOwn(filesOf, language) || !['em22', 'em44'].includes(platform) ||
        typeof source !== 'string' || !source.trim()) {
        throw new TypeError('Expected an editable ACK BASIC, Pascal, Logo or Cowgol Circuit program');
    }
    signal?.throwIfAborted();
    const relative = path => new URL(path, baseURL).href;
    const loadFiles = loadProvider || (async () => {
        const response = await fetch(relative('static/ack-circuit/provider.json'), {signal});
        if (!response.ok) throw new Error(`CrispLib Circuit provider HTTP ${response.status}`);
        return response.json();
    });
    const [files, {createCompiler}] = await Promise.all([
        loadFiles(), importModule(relative('static/ack-circuit/compiler.mjs'))
    ]);
    signal?.throwIfAborted();
    const entry = filesOf[language];
    let compilerLanguage = language === 'ack-basic' ? 'basic' : language;
    let program = source;
    const extra = {};
    if (language === 'logo') {
        const {compileLogo} = await importModule(relative('static/ack-circuit/logo/compile-logo.mjs'));
        program = await compileLogo(withCircuitLogoLibrary(source), {profile: 'c89', filename: 'program.lgo', signal});
        if (/\bcl(?:lcd|oled)(?:capture|restore)\b/i.test(source)) {
            program = '#include <stdio.h>\n' +
                'extern int crisp_circuit_fputc(int, FILE *);\n' +
                'extern int crisp_circuit_fputs(const char *, FILE *);\n' +
                '#define fputc crisp_circuit_fputc\n#define fputs crisp_circuit_fputs\n' + program;
        }
        compilerLanguage = 'c';
    }
    if (language === 'cowgol') {
        const compile = compileCowgol || ((request, options) => {
            const local = defaultCowgolLocalCompiler();
            if (!local?.supports(platform)) throw new Error(`Offline Cowgol ${platform.toUpperCase()} compiler unavailable`);
            return local.compile(request, options);
        });
        const result = await compile({language: 'cowgol', code: source, target: platform, format: 'em', circuit: true}, {signal});
        if (!result?.success || result.target !== platform || result.format !== 'em' || typeof result.base64 !== 'string') {
            throw new Error(result?.log || result?.error || 'Cowgol did not produce the requested EM module');
        }
        program = Uint8Array.from(atob(result.base64), value => value.charCodeAt(0));
        compilerLanguage = 'em';
        Object.assign(extra, {model: platform, runtime: 'c'});
    }
    const circuitProvider = {schemaVersion: 1, id: 'crisplib.circuit', model: platform,
        sources: Object.keys(files).filter(name => name.endsWith('.c'))};
    const compiler = createCompiler({baseURL: relative('static/ack-wasm-cpm/'), timeoutMs});
    try {
        const result = await compiler.compile({language: compilerLanguage, target: platform,
            files: {...files, [entry]: program}, entrypoints: [entry], circuitProvider, ...extra}, {signal});
        if (result.exitCode !== 0 || result.circuitProvider?.id !== circuitProvider.id ||
            !(result.artifact instanceof Uint8Array)) {
            throw new Error(result.diagnostics || result.stderr || 'ACK did not link the CrispLib Circuit provider');
        }
        return result.artifact;
    } finally { compiler.dispose(); }
}
