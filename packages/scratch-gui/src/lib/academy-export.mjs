// SPDX-License-Identifier: BSD-3-Clause
// Copyright (c) 2026 Brickwright contributors
// Export notices are rendered from the admitted pack, never from mutable editor text.
export const ACADEMY_EXPORT_MAX_SOURCE_CHARS = 512 * 1024;
const pythonComment = text => text.split('\n').map(line => line ? `# ${line}` : '#').join('\n');

export function academyDisplaySource (pack, asset, source = asset?.source || '') {
    for (const id of asset?.sourceIds || []) {
        const origin = pack.sources.find(item => item.id === id);
        if (!origin) continue;
        const header = `# SPDX-License-Identifier: ${origin.selectedLicenseExpression}\n`;
        for (const noticeId of origin.noticeIds) {
            const notice = pack.licenseTexts[noticeId];
            if (!notice) continue;
            const trailer = `\n${pythonComment(notice.trimEnd())}\n`;
            const start = source.indexOf(trailer);
            if (start < 0) continue;
            // Use the admitted asset to identify the exact attribution block.
            // A learner may have added code or comments after the old footer.
            const originalStart = asset.source.indexOf(trailer);
            if (originalStart < 0) continue;
            const prefix = asset.source.slice(0, originalStart);
            const metadata = prefix.match(/\n# Adapted from [^\n]+\n# Source: [^\n]+\n# Changes: [^\n]+\n# Selected license: [^\n]+\n#$/)?.[0];
            const offset = metadata && source.slice(0, start).endsWith(metadata) ? start - metadata.length : start;
            source = source.slice(0, offset) + source.slice(start + trailer.length);
            if (source.startsWith(header)) source = source.slice(header.length);
        }
    }
    return source;
}

export function academyAttribution (pack) {
    if (!pack?.id || !/^[0-9a-f]{64}$/.test(pack.packDigest) || !Array.isArray(pack.sources) || !pack.sources.length ||
        !Array.isArray(pack.notices) || !pack.notices.length || !pack.licenseTexts) {
        throw new Error('missing-export-provenance');
    }
    for (const origin of pack.sources) {
        if (origin.status !== 'approved' || !Array.isArray(origin.noticeIds) || !origin.noticeIds.length ||
            !Array.isArray(origin.authors) || !origin.authors.length || !origin.sourceUrl ||
            origin.noticeIds.some(id => typeof pack.licenseTexts[id] !== 'string' || !pack.licenseTexts[id].trim()) ||
            !pack.notices.some(notice => notice.sourceId === origin.id &&
                JSON.stringify(notice.noticeIds) === JSON.stringify(origin.noticeIds))) {
            throw new Error('missing-export-provenance');
        }
    }
    return JSON.parse(JSON.stringify({packId: pack.id, contentVersion: pack.contentVersion,
        packDigest: pack.packDigest, sources: pack.sources, notices: pack.notices, licenseTexts: pack.licenseTexts}));
}

export function exportAcademySource (pack, activity, source) {
    if (typeof source !== 'string' || source.length > ACADEMY_EXPORT_MAX_SOURCE_CHARS ||
        !/^[a-z][a-z0-9.-]{0,159}$/.test(activity?.id)) throw new Error('invalid-export-source');
    academyAttribution(pack);
    const refs = [...new Set([activity.starterRef, activity.exampleRef, activity.solutionRef, activity.codeAssetId]
        .filter(Boolean))];
    if (!refs.length) throw new Error('missing-export-provenance');
    const assets = refs.map(id => {
        const asset = pack.codeAssets.find(item => item.id === id);
        if (!asset || !Array.isArray(asset.sourceIds) || !asset.sourceIds.length ||
            !/^[0-9a-f]{64}$/.test(asset.sha256)) throw new Error('missing-export-provenance');
        return asset;
    });
    const sourceIds = [...new Set(assets.flatMap(asset => asset.sourceIds))].sort();
    const sources = sourceIds.map(id => {
        const origin = pack.sources.find(item => item.id === id);
        if (!origin || origin.status !== 'approved' || !origin.allowedKinds.includes('code')) {
            throw new Error('missing-export-provenance');
        }
        return origin;
    });
    const noticeIds = [...new Set(sources.flatMap(origin => origin.noticeIds))].sort();
    const notices = noticeIds.map(id => {
        const notice = pack.licenseTexts[id];
        if (typeof notice !== 'string' || !notice.trim()) throw new Error('missing-export-provenance');
        return notice.trimEnd();
    });
    const metadata = [
        'Brickwright Academy source export',
        `Pack: ${pack.id}; version: ${pack.contentVersion}; digest: ${pack.packDigest}`,
        `Activity: ${activity.id}`,
        'The program above is the current editor draft and may include learner changes.',
        'The notices below describe the supplied material; learner contributions retain their own authorship.',
        '',
        ...assets.flatMap(asset => [
            `Supplied asset: ${asset.id}; sha256: ${asset.sha256}`,
            ...(asset.modifications ? [`Supplied adaptation: ${asset.modifications}`] : [])
        ]),
        '',
        ...sources.flatMap(origin => [origin.title, `Authors: ${origin.authors.join('; ')}`,
            `Source: ${origin.sourceUrl}`, ...(origin.revision ? [`Revision: ${origin.revision}`] : []),
            `Selected license: ${origin.selectedLicenseExpression}`, `Scope: ${origin.scope}`, '']),
        ...notices.flatMap(notice => [notice, ''])
    ].join('\n');
    // Append rather than prepend: shebangs, encoding declarations and Python
    // future imports keep their positions. Deleted starter comments cannot
    // delete the independent notice block.
    return {filename: `${activity.id}.py`,
        text: `${source}${source.endsWith('\n') ? '' : '\n'}\n${pythonComment(metadata)}\n`};
}
