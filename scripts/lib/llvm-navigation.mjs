// SPDX-License-Identifier: BSD-3-Clause
// Use an already installed verified compiler on the LLVM consumer test origin.
// No fallback provider. The selector stays off for the published v0.4.0 pack.
import assert from 'node:assert/strict';

export async function verifyLlvmNavigation (page, record) {
    const result = await page.evaluate(async pack => {
        const [route, installation, language, provider] = await Promise.all([
            import('/app/llvm-wasm/llvm-route.js'), import('/app/llvm-wasm/llvm-pack.js'),
            import('/app/code-language-service.js'), import('/app/code-language-services/crispllvm-c.js')
        ]);
        const handle = await installation.createLlvmCompiler({record: pack});
        const clang = provider.createCrispLlvmCProvider({record: () => pack, compiler: () => handle});
        const session = new language.CodeLanguageServiceSession({loadProvider: () => clang});
        try {
            const profile = 'wasm32-freestanding';
            const source = '#include "calc.h"\nint main(void) { /* é 🌍 */ return scale(6); }';
            const inspectionFiles = Object.freeze({'calc.h': 'int scale(int);',
                'calc.c': '#include "calc.h"\n/* 🏁 */ int scale(int n) { return n * 7; }'});
            session.update({language: 'c', runtime: 'crispllvm', profile, source, revision: 1,
                sourceIdentity: 'active', inspectionFiles, llvmManifest: pack.integrity.manifest.sha256,
                llvmNavigation: route.llvmNavigationAvailable(pack)});
            const cursor = {position: source.indexOf('scale')};
            const hover = await session.request('hover', cursor);
            const target = await session.request('definition', cursor);
            const input = route.llvmBuildRequest(source, {profile, packageIdentity: installation.llvmPackIdentity(pack)});
            const build = await handle.compiler.compile({...input, files: {...input.files, ...inspectionFiles},
                units: [...input.units, 'calc.c']});
            if (!build.ok) throw new Error(build.log);
            const {value} = await route.runLlvmExport(build.artifact, 'main').result;
            const {from, to, file} = target.value;
            return {signature: hover.value.signature, declaration: hover.value.text, file,
                token: inspectionFiles[file].slice(from, to), value};
        } finally {
            session.dispose();
            handle.compiler.dispose();
        }
    }, record);
    console.log(JSON.stringify({navigation: result}));
    assert.deepEqual(result, {signature: 'scale · int (int)', declaration: 'FunctionDecl · calc.h:1',
        file: 'calc.c', token: 'scale', value: 42});
}
