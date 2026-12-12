// SPDX-License-Identifier: BSD-3-Clause
// Exercise the Code session and Clang provider with one shared Worker.
// The v0.4.0 pack still gates navigation off.
import assert from 'node:assert/strict';

export async function verifyLlvmNavigation (page, record) {
    const result = await page.evaluate(async pin => {
        const [route, installation, language, provider] = await Promise.all([
            import('/app/llvm-wasm/llvm-route.js'), import('/app/llvm-wasm/llvm-pack.js'),
            import('/app/code-language-service.js'), import('/app/code-language-services/crispllvm-c.js')
        ]);
        const pack = installation.llvmPackRecord();
        if (pack.integrity.manifest.sha256 !== pin || !route.llvmNavigationAvailable(pack)) {
            throw new Error('navigation pack differs from the selected inventory');
        }
        const handle = await installation.createLlvmCompiler();
        const clang = provider.createCrispLlvmCProvider({compiler: () => handle});
        const session = new language.CodeLanguageServiceSession({
            loadProvider: () => clang, onError: error => { throw error; }
        });
        const profile = 'wasm32-freestanding';
        const source = '#include "calc.h"\nint main(void) { /* é 🌍 */ return scale(6); }';
        const inspectionFiles = Object.freeze({'calc.h': 'int scale(int);',
            'calc.c': '#include "calc.h"\n/* 🏁 */ int scale(int n) { return n * 7; }'});
        const context = {language: 'c', runtime: 'crispllvm', profile, source, revision: 1,
            sourceIdentity: 'active', inspectionFiles, llvmManifest: pin, llvmNavigation: true};
        try {
            session.update(context);
            const cursor = {position: source.indexOf('scale') + 2};
            const hover = await session.request('hover', cursor);
            const target = await session.request('definition', cursor);
            if (!hover || !target) throw new Error('C hover or definition unavailable');
            const {from, to, file} = target.value;
            const moved = Object.freeze({...inspectionFiles, 'calc.c': '\n' + inspectionFiles['calc.c']});
            session.update({...context, inspectionFiles: moved});
            const stale = session.isCurrent(target) || session.isCurrent(hover);
            const next = await session.request('definition', cursor);
            const relocated = next.value.file === file && next.value.from === from + 1 && next.value.to === to + 1;
            const conflict = Object.freeze({...inspectionFiles, 'other.c': inspectionFiles['calc.c']});
            session.update({...context, inspectionFiles: conflict});
            const ambiguous = await session.request('definition', cursor);
            const cpp = 'double pick(double v){return v;}\nint pick(int v){return v;}\nint main(){ return pick(1); }';
            session.update({...context, profile: 'wasm32-wasi-cxx', revision: 2, source: cpp, inspectionFiles: undefined});
            const call = {position: cpp.lastIndexOf('pick')};
            const overload = await session.request('hover', call);
            const chosen = await session.request('definition', call);
            if (!overload || !chosen) throw new Error('C++ hover or definition unavailable');
            const selected = !chosen.value.file && chosen.value.from === cpp.indexOf('pick(int') &&
                cpp.slice(chosen.value.from, chosen.value.to) === 'pick';
            const input = route.llvmBuildRequest(source, {profile, packageIdentity: installation.llvmPackIdentity(pack)});
            const build = await handle.compiler.compile({...input, files: {...input.files, ...inspectionFiles},
                units: [...input.units, 'calc.c']});
            if (!build.ok) throw new Error(build.log);
            const {value} = await route.runLlvmExport(build.artifact, 'main').result;
            return {signature: hover.value.signature, declaration: hover.value.text, file,
                token: inspectionFiles[file].slice(from, to), value, stale, relocated,
                ambiguous, overload: overload.value.signature, selected};
        } finally {
            session.dispose();
            handle.compiler.dispose();
        }
    }, record.integrity.manifest.sha256);
    console.log(JSON.stringify({navigation: result}));
    assert.deepEqual(result, {signature: 'scale · int (int)', declaration: 'FunctionDecl · calc.h:1',
        file: 'calc.c', token: 'scale', value: 42, stale: false, relocated: true,
        ambiguous: null, overload: 'pick · int (int)', selected: true});
}
