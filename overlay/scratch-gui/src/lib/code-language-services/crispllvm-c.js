// SPDX-License-Identifier: BSD-3-Clause
// LLVM-13: C completion from the installed CrispLLVM pack's own Clang
// (operation 'complete': -code-completion-at with the profile's real target
// flags and runtime headers). Loaded only for a Clang C route; it never
// installs or downloads anything: without an installed pack whose adapter
// implements completion it offers nothing.
import {llvmPackRecord, llvmPackIdentity, openInstallation, createLlvmCompiler} from '../llvm-wasm/llvm-pack.js';
import {LLVM_FILENAME, llvmBuildRequest, llvmProfile} from '../llvm-wasm/llvm-route.js';

export const COMPLETION_ADAPTER = '0.5.0';
const newer = (have, want) => {
    const a = String(have).split('.').map(Number);
    const b = want.split('.').map(Number);
    for (let i = 0; i < 3; i++) if ((a[i] || 0) !== b[i]) return (a[i] || 0) > b[i];
    return true;
};

/** UTF-16 offset -> Clang's 1-based line and UTF-8 byte column. */
export function clangPosition (source, offset) {
    const before = source.slice(0, offset);
    const lineStart = before.lastIndexOf('\n') + 1;
    const line = before.split('\n').length;
    return {line, column: new TextEncoder().encode(before.slice(lineStart)).length + 1};
}

const KIND = {function: 'function', variable: 'variable', macro: 'constant', pattern: 'keyword'};

/** Clang items -> the language-service completion shape. */
export function completionOptions (items) {
    return items.map(item => ({
        label: item.name,
        type: KIND[item.kind] || 'text',
        detail: item.signature && item.signature !== item.name ? item.signature : (item.returnType || ''),
        ...(item.kind === 'pattern' ? {apply: item.signature} : {})
    }));
}

// A full inspection re-reads and hashes every member, including both compiler
// binaries. Avoid doing that on each keystroke. This is an availability hint
// only. createLlvmCompiler verifies the adapter and a new Worker verifies every
// member against the pin before accepting any operation.
export async function completionInstallation ({record, open = openInstallation}) {
    const store = await open(record.cacheName);
    if (!store) return {complete: false};
    try {
        return {complete: store.record?.manifestSha256 === record.integrity.manifest.sha256};
    } finally {
        store.close();
    }
}

let shared = null;
const compilerFor = record => {
    if (!shared || shared.record !== record) {
        shared?.ready.then(({compiler}) => compiler.dispose(), () => {});
        const current = {record, ready: createLlvmCompiler({record})};
        shared = current;
        current.ready.catch(() => { if (shared === current) shared = null; });
    }
    return shared.ready;
};

export function createCrispLlvmCProvider ({record = llvmPackRecord, inspect = completionInstallation, compiler = compilerFor} = {}) {
    return {
        capabilities: ['completion'],
        async completion (context, {position, explicit, signal}) {
            const pack = record();
            const profile = llvmProfile(context.profile);
            if (!pack || !profile || !pack.targets?.includes(profile.target) || signal?.aborted) return null;
            const source = context.source;
            let from = position;
            while (from > 0 && /[A-Za-z0-9_]/.test(source[from - 1])) from--;
            if (explicit === false && position - from < 2) return null;
            const state = await inspect({record: pack});
            if (!state.complete || signal?.aborted) return null;
            const {adapter, compiler: llvm} = await compiler(pack);
            if (signal?.aborted || !newer(adapter.ADAPTER_VERSION, COMPLETION_ADAPTER)) return null;
            const job = llvm.submit({...llvmBuildRequest(source, {profile: profile.id, packageIdentity: llvmPackIdentity(pack)}),
                operation: 'complete', at: {file: LLVM_FILENAME, ...clangPosition(source, position)}});
            const cancel = () => job.cancel();
            signal?.addEventListener('abort', cancel, {once: true});
            try {
                const result = await job.result;
                if (signal?.aborted || !Array.isArray(result.items)) return null;
                // CodeLanguageServiceSession bounds the list to 256 items. Prioritize
                // names that match the typed prefix before macros and builtins fill it.
                const prefix = source.slice(from, position).toLowerCase();
                const options = completionOptions(result.items);
                if (prefix) options.sort((a, b) => Number(b.label.toLowerCase().startsWith(prefix)) -
                    Number(a.label.toLowerCase().startsWith(prefix)));
                return {from, to: position, options};
            } catch {
                return null;
            } finally {
                signal?.removeEventListener('abort', cancel);
            }
        }
    };
}

export default createCrispLlvmCProvider();
