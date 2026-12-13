// SPDX-License-Identifier: BSD-3-Clause

// The game writer already hashes the project graph and the assets it uses.
// Record the complete saved input here, including assets the writer omits.
export async function recordStandaloneGameSource (archive, exportedFiles) {
    const report = JSON.parse(exportedFiles['export-report.json']);
    const usedDigests = new Map(report.source.assets.map(asset => [asset.file, asset.sha256]));
    const entries = await Promise.all(Object.keys(archive.files).sort().map(async path => {
        const bytes = archive.files[path];
        let sha256 = usedDigests.get('assets/' + path);
        if (!sha256) {
            const digest = new Uint8Array(await globalThis.crypto.subtle.digest('SHA-256', bytes));
            sha256 = Array.from(digest, byte => byte.toString(16).padStart(2, '0')).join('');
        }
        return {path, bytes: bytes.byteLength, sha256};
    }));
    report.input = {
        schema: 'brickwright-game-source-v1',
        kind: 'blocks',
        projectSha256: report.source.projectSha256,
        entries
    };
    exportedFiles['export-report.json'] = JSON.stringify(report, null, 2) + '\n';
}

export function standaloneGameIssues (result) {
    return result.report.unsupported.map(({target, opcode, block, detail}) =>
        [target, opcode, block, detail].filter(Boolean).join(' · '));
}
