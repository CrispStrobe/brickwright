// SPDX-License-Identifier: BSD-3-Clause
// Copyright (c) 2026 Brickwright contributors
// Local, declarative trial admission. This validates recorded evidence, not legal ownership or learning outcomes.
import {createHash} from 'node:crypto';

const ALLOWED_LICENSES = new Set(['0BSD', 'MIT', 'ISC', 'BSD-2-Clause', 'BSD-3-Clause',
    'Apache-2.0', 'CC0-1.0', 'CC-BY-4.0', 'PSF-2.0']);
const KNOWN_LICENSES = new Set([...ALLOWED_LICENSES, 'GPL-2.0-only', 'GPL-3.0-only',
    'AGPL-3.0-only', 'LGPL-3.0-only', 'MPL-2.0', 'CC-BY-SA-4.0',
    'CC-BY-NC-4.0', 'CC-BY-NC-SA-4.0', 'CC-BY-ND-4.0']);
const fail = message => { throw new Error(`Academy pack: ${message}`); };
const requireThat = (condition, message) => { if (!condition) fail(message); };
const object = (value, name) => requireThat(value && typeof value === 'object' && !Array.isArray(value),
    `${name} must be an object`);
const string = (value, name) => requireThat(typeof value === 'string' && value.trim().length > 0,
    `${name} must be nonempty text`);
const positive = (value, name) => requireThat(Number.isInteger(value) && value > 0, `${name} must be positive`);
const list = (value, name, min = 1) => requireThat(Array.isArray(value) && value.length >= min && value.length <= 256,
    `${name} must be a bounded array`);
const keys = (value, allowed, name) => {
    object(value, name);
    for (const key of Object.keys(value)) requireThat(allowed.includes(key), `${name}: unsupported field ${key}`);
};
const identifier = (value, name) => requireThat(typeof value === 'string' && /^[a-z][a-z0-9.-]{0,127}$/.test(value),
    `${name} has an invalid stable id`);
const unique = (values, name) => requireThat(new Set(values).size === values.length, `${name} contains duplicate ids`);
const digest = value => createHash('sha256').update(value, 'utf8').digest('hex');
const byteLength = value => Buffer.byteLength(value, 'utf8');

export const safeCurriculumPath = value => {
    requireThat(typeof value === 'string' && value.length <= 240 &&
        /^[A-Za-z0-9_-][A-Za-z0-9_./-]*$/.test(value) &&
        value.split('/').every(part => part && part !== '.' && part !== '..'), `unsafe path ${String(value)}`);
    return value;
};

// Deliberately bounded SPDX subset: known identifiers, parentheses, AND and OR.
// WITH, LicenseRef, '+' and future identifiers require a reviewed policy expansion.
export const parseLicenseExpression = expression => {
    string(expression, 'license expression');
    requireThat(expression.length <= 512, 'license expression is too large');
    const tokens = expression.match(/\(|\)|[A-Za-z0-9.+-]+/g) || [];
    requireThat(tokens.join('') === expression.replace(/\s/g, ''), 'invalid license expression characters');
    let index = 0;
    const primary = () => {
        const token = tokens[index++];
        if (token === '(') {
            const result = or();
            requireThat(tokens[index++] === ')', 'unbalanced license expression');
            return result;
        }
        requireThat(KNOWN_LICENSES.has(token), `unsupported license identifier ${String(token)}`);
        return {id: token};
    };
    const and = () => {
        let left = primary();
        while (tokens[index] === 'AND') { index++; left = {and: [left, primary()]}; }
        return left;
    };
    const or = () => {
        let left = and();
        while (tokens[index] === 'OR') { index++; left = {or: [left, and()]}; }
        return left;
    };
    const tree = or();
    requireThat(index === tokens.length, 'invalid license expression syntax');
    return tree;
};

const branches = tree => {
    if (tree.id) return [[tree.id]];
    const [a, b] = tree.and || tree.or;
    const left = branches(a);
    const right = branches(b);
    const result = tree.or ? [...left, ...right] : left.flatMap(l => right.map(r => [...new Set([...l, ...r])].sort()));
    requireThat(result.length <= 64, 'license expression has too many choices');
    return result;
};

export const validateLicenseSelection = (upstream, selected) => {
    const options = branches(parseLicenseExpression(upstream));
    const choices = branches(parseLicenseExpression(selected));
    requireThat(choices.length === 1, 'selected license must resolve OR choices');
    const chosen = [...new Set(choices[0])].sort();
    requireThat(chosen.every(id => ALLOWED_LICENSES.has(id)), 'selected license is excluded by curriculum policy');
    requireThat(options.some(option => JSON.stringify([...new Set(option)].sort()) === JSON.stringify(chosen)),
        'selected license does not satisfy an upstream branch');
    return chosen;
};

const localized = (value, name, arrays = false) => {
    keys(value, ['en', 'de', 'sourceIds'], name);
    for (const locale of ['en', 'de']) {
        if (arrays) {
            list(value[locale], `${name}.${locale}`);
            for (const item of value[locale]) string(item, `${name}.${locale}`);
        } else string(value[locale], `${name}.${locale}`);
    }
};
const sourceUrl = (value, name) => {
    string(value, name);
    let url;
    try { url = new URL(value); } catch { fail(`${name} must be an HTTPS URL`); }
    requireThat(url.protocol === 'https:' && !url.username && !url.password, `${name} must be an HTTPS URL`);
};
const normalizedNotice = text => text.split(/\r?\n/).map(line => line.replace(/^# ?/, '')).join('\n').trim();
const canonical = value => Array.isArray(value) ? value.map(canonical) :
    value && typeof value === 'object' ? Object.fromEntries(Object.keys(value).sort().map(key => [key, canonical(value[key])])) : value;
export const serializeAcademyPack = pack => `${JSON.stringify(canonical(pack), null, 2)}\n`;

// History compatibility is deliberately additive: an explicitly pinned earlier
// pack may identify old attempts only for lessons and source assets which still
// have exactly the same meaning. It does not admit old recovery-file envelopes.
const buildCompatibleHistory = (trial, codeAssets, verifyFile) => {
    if (trial.historyPacks === undefined) return [];
    list(trial.historyPacks, 'history packs', 0);
    unique(trial.historyPacks.map(record => record?.path), 'history pack paths');
    const lessonsById = new Map(trial.lessons.map(lesson => [lesson.id, lesson]));
    const assetsById = new Map(codeAssets.map(asset => [asset.id, asset]));
    const histories = trial.historyPacks.map(record => {
        keys(record, ['path', 'sha256', 'bytes'], 'history pack');
        let previous;
        const text = verifyFile(record, 'history pack');
        try { previous = JSON.parse(text); } catch { fail('history pack must be valid JSON'); }
        const fields = ['schemaVersion', 'id', 'contentVersion', 'sourceIds', 'locales', 'runtime', 'lessons',
            'codeAssets', 'licensePolicyVersion', 'references', 'sources', 'licenseTexts', 'notices', 'packDigest'];
        keys(previous, [...fields, 'compatibleHistory'], 'history pack');
        requireThat(fields.every(field => Object.hasOwn(previous, field)) && previous.schemaVersion === 1 &&
            previous.licensePolicyVersion === 1, 'unsupported history pack schema');
        const {packDigest, ...payload} = previous;
        requireThat(typeof packDigest === 'string' && /^[0-9a-f]{64}$/.test(packDigest) &&
            digest(serializeAcademyPack(payload)) === packDigest, 'history pack canonical digest mismatch');
        positive(previous.contentVersion, 'history pack contentVersion');
        requireThat(previous.id === trial.id && previous.contentVersion < trial.contentVersion,
            'history pack must be an older version of the same pack');
        requireThat(serializeAcademyPack(previous.runtime) === serializeAcademyPack(trial.runtime) &&
            serializeAcademyPack(previous.locales) === serializeAcademyPack(trial.locales),
        'history pack runtime or locales changed');
        list(previous.lessons, 'history lessons');
        list(previous.codeAssets, 'history code assets');
        unique(previous.lessons.map(lesson => lesson?.id), 'history lessons');
        unique(previous.codeAssets.map(asset => asset?.id), 'history code assets');
        const previousAssets = new Map(previous.codeAssets.map(asset => [asset?.id, asset]));
        for (const lesson of previous.lessons) {
            identifier(lesson?.id, 'history lesson');
            requireThat(lessonsById.has(lesson.id) &&
                serializeAcademyPack(lesson) === serializeAcademyPack(lessonsById.get(lesson.id)),
            `history lesson changed or removed: ${lesson.id}`);
            const refs = new Set(lesson.activities.flatMap(activity => [activity.exampleRef, activity.starterRef,
                activity.solutionRef, ...(activity.alternateSolutionRefs || []), ...(activity.negativeControlRefs || [])]
                .filter(ref => ref !== undefined)));
            for (const ref of refs) requireThat(previousAssets.has(ref) && assetsById.has(ref) &&
                serializeAcademyPack(previousAssets.get(ref)) === serializeAcademyPack(assetsById.get(ref)),
            `history code asset changed or missing: ${ref}`);
        }
        // Validate this known schema field, but never inherit these entries.
        // An ancestor needs its own explicitly pinned snapshot in historyPacks.
        if (previous.compatibleHistory !== undefined) {
            list(previous.compatibleHistory, 'previous compatible history', 0);
            unique(previous.compatibleHistory.map(entry => entry?.packVersion), 'previous history versions');
            unique(previous.compatibleHistory.map(entry => entry?.packDigest), 'previous history digests');
            for (const entry of previous.compatibleHistory) {
                keys(entry, ['packId', 'packVersion', 'packDigest', 'lessonIds'], 'previous compatible history');
                positive(entry.packVersion, 'previous history version');
                requireThat(entry.packId === previous.id && entry.packVersion < previous.contentVersion &&
                    typeof entry.packDigest === 'string' && /^[0-9a-f]{64}$/.test(entry.packDigest),
                'unsupported previous compatible history');
                list(entry.lessonIds, 'previous history lesson ids');
                unique(entry.lessonIds, 'previous history lesson ids');
                requireThat(entry.lessonIds.every(id => previous.lessons.some(lesson => lesson.id === id)),
                    'unknown previous history lesson');
            }
        }
        return {packId: previous.id, packVersion: previous.contentVersion, packDigest,
            lessonIds: previous.lessons.map(lesson => lesson.id)};
    });
    unique(histories.map(entry => entry.packVersion), 'history pack versions');
    unique(histories.map(entry => entry.packDigest), 'history pack digests');
    return histories;
};

export const validateAndBuildAcademyPack = ({trial, registry, files}) => {
    object(files, 'files');
    keys(trial, ['schemaVersion', 'id', 'contentVersion', 'sourceIds', 'locales', 'runtime', 'lessons', 'codeAssets',
        'historyPacks'], 'trial');
    requireThat(trial.schemaVersion === 1 && registry?.schemaVersion === 1, 'unsupported schema version');
    requireThat(registry.policyVersion === 1, 'unsupported license policy version');
    identifier(trial.id, 'trial');
    positive(trial.contentVersion, 'trial.contentVersion');
    requireThat(JSON.stringify(trial.locales) === JSON.stringify(['en', 'de']), 'trial locales must be en and de');
    keys(trial.runtime, ['id', 'language', 'engine', 'version', 'capabilities', 'qualification'], 'runtime');
    // Schema 1 dispatches the built-in Skulpt trial only. An arbitrary descriptor
    // must not relabel that execution as another interpreter or language.
    // More runtimes/capabilities require an explicit admission/schema change;
    // this generator has no proof mechanism for upgrading qualification.
    for (const [key, expected] of Object.entries({id: 'python3-light-skulpt', language: 'python',
        engine: 'skulpt', version: '1.2.0'})) {
        requireThat(trial.runtime[key] === expected, `unsupported trial runtime.${key}; expected ${expected}`);
    }
    requireThat(trial.runtime.qualification === 'trial-pending',
        'runtime qualification must remain trial-pending without verified qualification evidence');
    list(trial.runtime.capabilities, 'runtime capabilities');
    requireThat(trial.runtime.capabilities.every(value => value === 'stdout'), 'unsupported trial runtime capability');
    unique(trial.runtime.capabilities, 'runtime capabilities');
    const read = path => {
        safeCurriculumPath(path);
        requireThat(Object.hasOwn(files, path) && typeof files[path] === 'string', `missing local file ${path}`);
        requireThat(byteLength(files[path]) <= 262144, `file too large: ${path}`);
        return files[path];
    };
    const verifyFile = (record, name) => {
        const text = read(record.path);
        requireThat(/^[0-9a-f]{64}$/.test(record.sha256) && digest(text) === record.sha256,
            `${name}: digest mismatch for ${record.path}`);
        requireThat(Number.isInteger(record.bytes) && byteLength(text) === record.bytes,
            `${name}: byte length mismatch for ${record.path}`);
        return text;
    };
    requireThat(registry.originalPolicy?.prose === 'CC-BY-4.0' && registry.originalPolicy?.code === 'BSD-3-Clause',
        'original license policy must be declared');
    string(read(registry.originalPolicy.declaration), 'original policy declaration');
    list(registry.licenses, 'license notices');
    list(registry.sources, 'source records');
    unique(registry.licenses.map(item => item.id), 'license notices');
    unique(registry.sources.map(item => item.id), 'source records');
    const licenses = new Map(registry.licenses.map(record => {
        identifier(record.id, 'notice');
        requireThat(ALLOWED_LICENSES.has(record.licenseId), `unsupported notice license ${record.licenseId}`);
        const text = verifyFile(record, 'license notice');
        string(text, 'license notice');
        return [record.id, {...record, text}];
    }));
    const sources = new Map(registry.sources.map(record => [record.id, record]));
    const usedSources = new Set();
    const approvedSource = id => {
        const record = sources.get(id);
        requireThat(record, `unknown source ${id}`);
        identifier(id, 'source');
        requireThat(record.status === 'approved', `source ${id} is not approved`);
        if (usedSources.has(id)) return record;
        requireThat(['original', 'external'].includes(record.kind), `source ${id} has unsupported origin`);
        for (const field of ['title', 'scope']) string(record[field], `source ${id}.${field}`);
        list(record.authors, `source ${id} authors`);
        record.authors.forEach(author => string(author, 'author'));
        sourceUrl(record.sourceUrl, `source ${id}`);
        list(record.allowedKinds, 'source component kinds');
        requireThat(record.allowedKinds.every(kind => ['prose', 'code'].includes(kind)), 'unsupported source component kind');
        const chosen = validateLicenseSelection(record.upstreamLicenseExpression, record.selectedLicenseExpression);
        list(record.noticeIds, `source ${id} notices`);
        unique(record.noticeIds, `source ${id} notices`);
        const noticeLicenses = record.noticeIds.map(noticeId => {
            requireThat(licenses.has(noticeId), `source ${id} has missing notice ${noticeId}`);
            return licenses.get(noticeId).licenseId;
        });
        requireThat(chosen.every(license => noticeLicenses.includes(license)) &&
            noticeLicenses.every(license => chosen.includes(license)), `source ${id}: notices do not match selected license`);
        string(record.review?.by, `source ${id} reviewer`);
        requireThat(/^\d{4}-\d{2}-\d{2}$/.test(record.review?.date), `source ${id} lacks review date`);
        string(record.review?.scope, `source ${id} review scope`);
        if (record.kind === 'external') {
            requireThat(/^[0-9a-f]{40}$/.test(record.revision), `source ${id} lacks an immutable revision`);
            safeCurriculumPath(record.upstream?.path);
            requireThat(/^[0-9a-f]{64}$/.test(record.upstream?.sha256), `source ${id} lacks an upstream digest`);
            positive(record.upstream.bytes, 'upstream byte length');
            positive(record.upstream.startLine, 'source start line');
            positive(record.upstream.endLine, 'source end line');
            requireThat(record.upstream.endLine >= record.upstream.startLine, 'source locator is reversed');
            requireThat(record.sourceUrl.includes(`/${record.revision}/`), `source ${id} URL is not pinned to its revision`);
            list(record.approvedAssets, `source ${id} approved assets`);
            record.approvedAssets.forEach(asset => {
                safeCurriculumPath(asset.path);
                requireThat(/^[0-9a-f]{64}$/.test(asset.sha256), `source ${id} lacks an approved output digest`);
            });
            list(record.evidence, `source ${id} evidence`);
            record.evidence.forEach(evidence => verifyFile(evidence, 'source evidence'));
            const receipts = record.evidence.filter(evidence => evidence.role === 'scope');
            requireThat(receipts.length === 1, `source ${id} needs one scope receipt`);
            let receipt;
            try { receipt = JSON.parse(read(receipts[0].path)); } catch { fail(`source ${id} has an invalid scope receipt`); }
            requireThat(receipt.schemaVersion === 1 && receipt.commit === record.revision &&
                receipt.path === record.upstream.path && receipt.upstreamSha256 === record.upstream.sha256 &&
                receipt.upstreamBytes === record.upstream.bytes && receipt.locator?.startLine === record.upstream.startLine &&
                receipt.locator?.endLine === record.upstream.endLine, `source ${id}: scope receipt disagrees with pin`);
            requireThat(record.evidence.some(evidence => evidence.role === 'license' &&
                evidence.sha256 === receipt.licenseSha256 && evidence.bytes === receipt.licenseBytes),
            `source ${id}: scope receipt lacks matching license evidence`);
        } else {
            requireThat(record.allowedKinds.every(kind => record.selectedLicenseExpression === registry.originalPolicy[kind]),
                `source ${id} disagrees with original policy`);
        }
        usedSources.add(id);
        return record;
    };
    const provenance = (value, kind, name, path) => {
        list(value.sourceIds, `${name} provenance`);
        unique(value.sourceIds, `${name} provenance`);
        return value.sourceIds.map(id => {
            const record = approvedSource(id);
            requireThat(record.allowedKinds.includes(kind), `source ${id} does not cover ${kind}`);
            if (record.kind === 'external') requireThat(record.approvedAssets.some(asset => asset.path === path),
                `source ${id} does not cover ${path}`);
            return record;
        });
    };
    provenance(trial, 'prose', 'trial');
    const globalIds = new Set([trial.id]);
    const addId = (id, label) => {
        identifier(id, label);
        requireThat(!globalIds.has(id), `duplicate id ${id}`);
        globalIds.add(id);
    };
    list(trial.lessons, 'lessons');
    list(trial.codeAssets, 'code assets');
    const references = registry.references || [];
    list(references, 'references', 0);
    const declaredAssets = [...trial.codeAssets, ...references.map(reference => reference.codeAsset)];
    unique(declaredAssets.map(asset => asset.path), 'code asset paths');
    const codeAssets = declaredAssets.map(asset => {
        keys(asset, ['id', 'path', 'sourceIds', 'modifications', 'expectedStdout'], 'code asset');
        addId(asset.id, 'code asset');
        requireThat(asset.path?.endsWith('.py'), 'trial assets must be Python source files');
        const text = read(asset.path);
        const sourceRecords = provenance(asset, 'code', asset.id, asset.path);
        for (const source of sourceRecords.filter(record => record.kind === 'external')) {
            string(asset.modifications, 'external code modifications');
            requireThat(text.includes(source.sourceUrl) && text.includes(`# Changes: ${asset.modifications}`),
                `external code ${asset.id} is missing source or change notice`);
            requireThat(source.approvedAssets.find(approved => approved.path === asset.path).sha256 === digest(text),
                `external code ${asset.id} differs from its approved output digest`);
        }
        for (const source of sourceRecords) for (const noticeId of source.noticeIds) {
            requireThat(normalizedNotice(text).includes(normalizedNotice(licenses.get(noticeId).text)),
                `code asset ${asset.id} is missing complete notice ${noticeId}`);
        }
        return {...asset, source: text, sha256: digest(text), bytes: byteLength(text)};
    });
    const assetsById = new Map(codeAssets.map(asset => [asset.id, asset]));
    const usedAssets = new Set();
    const codeRef = (id, name) => {
        requireThat(assetsById.has(id), `${name}: unresolved code reference ${String(id)}`);
        usedAssets.add(id);
    };
    const localTextItems = (items, name, field) => {
        list(items, name, 0);
        unique(items.map(item => item.id), name);
        for (const item of items) {
            keys(item, ['id', 'sourceIds', field], name);
            identifier(item.id, name);
            provenance(item, 'prose', name);
            localized(item[field], `${name}.${field}`);
        }
    };
    for (const lesson of trial.lessons) {
        keys(lesson, ['id', 'contentVersion', 'semanticRevision', 'localeRevisions', 'title', 'intro', 'objectives',
            'recommendedLessons', 'supportCards', 'activities', 'sourceIds'], 'lesson');
        addId(lesson.id, 'lesson');
        positive(lesson.contentVersion, 'lesson contentVersion');
        positive(lesson.semanticRevision, 'lesson semanticRevision');
        provenance(lesson, 'prose', lesson.id);
        for (const field of ['title', 'intro']) localized(lesson[field], `${lesson.id}.${field}`);
        localized(lesson.objectives, `${lesson.id}.objectives`, true);
        keys(lesson.localeRevisions, ['en', 'de'], 'locale revisions');
        for (const locale of ['en', 'de']) {
            const revision = lesson.localeRevisions[locale];
            keys(revision, ['revision', 'sourceRevision', 'review'], 'locale revision');
            positive(revision.revision, 'locale revision');
            requireThat(revision.sourceRevision === lesson.semanticRevision, `${lesson.id}: stale ${locale} source revision`);
            requireThat(['draft', 'reviewed'].includes(revision.review), 'unsupported locale review state');
        }
        list(lesson.recommendedLessons, 'recommended lessons', 0);
        unique(lesson.recommendedLessons, 'recommended lessons');
        localTextItems(lesson.supportCards, 'support cards', 'text');
        lesson.supportCards.forEach(card => addId(card.id, 'support card'));
        list(lesson.activities, 'activities');
        for (const activity of lesson.activities) {
            keys(activity, ['id', 'kind', 'sourceIds', 'prompt', 'exampleRef', 'choices', 'correctChoiceId', 'explanation',
                'starterRef', 'assessment', 'hints', 'solutionRef', 'alternateSolutionRefs', 'negativeControlRefs',
                'selfReview', 'solutionFeedback'], 'activity');
            addId(activity.id, 'activity');
            provenance(activity, 'prose', activity.id);
            requireThat(['prediction', 'workedExample', 'code'].includes(activity.kind), `unsupported activity kind ${activity.kind}`);
            if (activity.kind === 'workedExample') {
                codeRef(activity.exampleRef, activity.id);
                localized(activity.explanation, 'worked example explanation');
            } else {
                localized(activity.prompt, 'activity prompt');
                if (activity.kind === 'prediction') {
                    codeRef(activity.exampleRef, activity.id);
                    list(activity.choices, 'prediction choices', 2);
                    unique(activity.choices.map(choice => choice.id), 'prediction choices');
                    for (const choice of activity.choices) {
                        keys(choice, ['id', 'sourceIds', 'stdout', 'feedback'], 'choice');
                        identifier(choice.id, 'choice');
                        requireThat(typeof choice.stdout === 'string', 'prediction stdout must be text');
                        provenance(choice, 'prose', 'choice');
                        localized(choice.feedback, 'choice feedback');
                    }
                    requireThat(activity.choices.some(choice => choice.id === activity.correctChoiceId), 'prediction answer is not a choice');
                } else {
                    for (const key of ['starterRef', 'solutionRef']) codeRef(activity[key], activity.id);
                    for (const field of ['alternateSolutionRefs', 'negativeControlRefs']) {
                        list(activity[field], field);
                        unique(activity[field], field);
                        activity[field].forEach(ref => codeRef(ref, activity.id));
                    }
                    keys(activity.assessment, ['version', 'kind', 'expected', 'newlinePolicy'], 'assessment');
                    positive(activity.assessment.version, 'assessment version');
                    requireThat(activity.assessment.kind === 'stdout' && activity.assessment.newlinePolicy === 'normalize-crlf' &&
                        typeof activity.assessment.expected === 'string', 'unsupported assessment contract');
                    localTextItems(activity.hints, 'hints', 'text');
                    provenance(activity.selfReview, 'prose', 'self review');
                    localized(activity.selfReview, 'self review', true);
                    provenance(activity.solutionFeedback, 'prose', 'solution feedback');
                    localized(activity.solutionFeedback, 'solution feedback');
                }
            }
        }
    }
    const lessonsById = new Map(trial.lessons.map(lesson => [lesson.id, lesson]));
    const visiting = new Set();
    const visited = new Set();
    const visit = id => {
        requireThat(lessonsById.has(id), `unresolved recommended lesson ${id}`);
        requireThat(!visiting.has(id), `lesson recommendation cycle at ${id}`);
        if (visited.has(id)) return;
        visiting.add(id);
        lessonsById.get(id).recommendedLessons.forEach(visit);
        visiting.delete(id);
        visited.add(id);
    };
    trial.lessons.forEach(lesson => visit(lesson.id));
    const publicReferences = references.map(reference => {
        keys(reference, ['id', 'sourceIds', 'optional', 'title', 'description', 'codeAssetId', 'codeAsset'], 'reference');
        addId(reference.id, 'reference');
        requireThat(reference.optional === true, 'reference must remain optional');
        provenance(reference, 'prose', 'reference card');
        localized(reference.title, 'reference title');
        localized(reference.description, 'reference description');
        requireThat(reference.codeAssetId === reference.codeAsset.id, 'reference code asset identity mismatch');
        codeRef(reference.codeAssetId, reference.id);
        const {codeAsset, ...publicReference} = reference;
        return publicReference;
    });
    requireThat(codeAssets.every(asset => usedAssets.has(asset.id)), 'orphan code asset');
    const publicSources = [...usedSources].sort().map(id => {
        const source = sources.get(id);
        return {...source};
    });
    const usedNotices = [...new Set(publicSources.flatMap(source => source.noticeIds))].sort();
    const compatibleHistory = buildCompatibleHistory(trial, codeAssets, verifyFile);
    const {historyPacks, ...publicTrial} = trial;
    const pack = {
        ...publicTrial,
        ...(compatibleHistory.length ? {compatibleHistory} : {}),
        licensePolicyVersion: registry.policyVersion,
        codeAssets,
        references: publicReferences,
        sources: publicSources,
        licenseTexts: Object.fromEntries(usedNotices.map(id => [id, licenses.get(id).text])),
        notices: publicSources.map(source => ({sourceId: source.id, title: source.title, authors: source.authors,
            selectedLicenseExpression: source.selectedLicenseExpression, sourceUrl: source.sourceUrl,
            ...(source.revision ? {revision: source.revision} : {}), noticeIds: source.noticeIds, scope: source.scope}))
    };
    const serialized = serializeAcademyPack(pack);
    requireThat(byteLength(serialized) <= 1048576, 'trial pack exceeds 1 MiB');
    return {...pack, packDigest: digest(serialized)};
};
