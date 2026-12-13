// SPDX-License-Identifier: BSD-3-Clause

const sha256 = async bytes => {
    const digest = new Uint8Array(await globalThis.crypto.subtle.digest('SHA-256', bytes));
    return Array.from(digest, byte => byte.toString(16).padStart(2, '0')).join('');
};

// The game writer already hashes the project graph and the assets it uses.
// Record the complete saved input here, including assets the writer omits.
export async function recordStandaloneGameSource (archive, exportedFiles, authored) {
    const report = JSON.parse(exportedFiles['export-report.json']);
    const usedDigests = new Map(report.source.assets.map(asset => [asset.file, asset.sha256]));
    const entries = await Promise.all(Object.keys(archive.files).sort().map(async path => {
        const bytes = archive.files[path];
        return {path, bytes: bytes.byteLength, sha256: usedDigests.get('assets/' + path) || await sha256(bytes)};
    }));
    report.input = {
        schema: 'brickwright-game-source-v1',
        kind: authored ? 'pseudocode' : 'blocks',
        projectSha256: report.source.projectSha256,
        entries
    };
    if (authored) {
        const path = 'source/main.bw';
        const bytes = new TextEncoder().encode(authored.code);
        report.input.authored = {path, language: 'pseudocode', revision: authored.revision,
            runtime: authored.runtime, sha256: await sha256(bytes)};
        report.input.blockLines = archive.blockLines;
        exportedFiles[path] = bytes;
    }
    exportedFiles['export-report.json'] = JSON.stringify(report, null, 2) + '\n';
}

export function standaloneGameIssues (result, blockLines) {
    return result.report.unsupported.map(({target, opcode, block, detail}) =>
        [blockLines?.[block] && `Line ${blockLines[block]}`, target, opcode, block, detail].filter(Boolean).join(' · '));
}
