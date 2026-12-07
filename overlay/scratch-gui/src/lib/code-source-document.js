// SPDX-License-Identifier: BSD-3-Clause
// Copyright (c) 2026 Brickwright contributors

// One authored source, with disposable generated views. This record travels in
// the existing bw-code-autosave / project-bundle code section. lang/code remain
// the authored text so older readers recover that source, not a derived view.
import {GPASCAL_ACTION} from './bw-machines/gpascal.js';
import {ACK_PASCAL_C89_PROVIDER, ACK_SOURCE_LANGUAGES, ackInAppRoutes, ackAvailableRoutes, ackActionPrefix} from './bw-lang/ack.js';

export const PASCAL_P5_ACTION = 'bw-pascal-p5-run';
export const CODE_DOCUMENT_VERSION = 1;
export const CODE_DOCUMENT_MAX_BYTES = 512 * 1024;
export const OWNED_CONSOLE_EXECUTION = 'owned-console-v1';
export const DOS_SOURCE_LANGUAGES = Object.freeze({sql: 'i80386', logo: 'i8086'});
export const isDosSourceLanguage = lang => Object.hasOwn(DOS_SOURCE_LANGUAGES, lang);
export const CODE_DOCUMENT_LANGUAGES = Object.freeze([
    'pseudocode', 'python', 'javascript', 'c', 'basic', 'asm', 'micropython',
    'nqc', 'fe', 'tcl', 'forth', 'cowgol', ...Object.keys(DOS_SOURCE_LANGUAGES), ...Object.keys(ACK_SOURCE_LANGUAGES)
]);

const languages = new Set(CODE_DOCUMENT_LANGUAGES);
const own = (object, key) => Object.prototype.hasOwnProperty.call(object, key);
const isRecord = value => value !== null && typeof value === 'object' && !Array.isArray(value);
const fail = message => { throw new Error(`Code document: ${message}`); };
const requireLanguage = lang => {
    if (!languages.has(lang)) fail(`unsupported language ${String(lang)}.`);
};
const defaultRuntime = lang => lang === 'javascript' ? 'javascript' :
    (lang === 'python' || lang === 'micropython' ? 'skulpt' : null);
const ownedMarker = source => /^\s*\/\/ owned-console-v1:/m.test(source);
const requireContract = (execution, lang) => {
    if (execution !== null && (execution !== OWNED_CONSOLE_EXECUTION || lang !== 'javascript')) {
        fail('unsupported source execution contract.');
    }
};
const requireJson = (value, depth = 0) => {
    if (depth > 32) fail('metadata is nested too deeply.');
    if (value === null || typeof value === 'string' || typeof value === 'boolean') return;
    if (typeof value === 'number' && Number.isFinite(value)) return;
    if (Array.isArray(value)) {
        value.forEach(item => requireJson(item, depth + 1));
        return;
    }
    if (isRecord(value) && (Object.getPrototypeOf(value) === Object.prototype ||
        Object.getPrototypeOf(value) === null)) {
        Object.values(value).forEach(item => requireJson(item, depth + 1));
        return;
    }
    fail('metadata must contain JSON values.');
};
const copy = value => JSON.parse(JSON.stringify(value));
const requireOptions = options => {
    if (!isRecord(options)) fail('generation options must be an object.');
    requireJson(options);
};
const requireRuntime = runtime => {
    if (runtime !== null && (typeof runtime !== 'string' || !runtime || runtime.length > 128)) {
        fail('runtime must be a short identifier or null.');
    }
};
// Pascal uses the existing machine-specific toolbar action IDs. Store the active
// dialect's text in the usual authored buffer and only inactive dialects here.
const defaultPascal = () => ({engine: 'ack', provider: null, profiles: {}});
const pascalId = id => typeof id === 'string' && /^[a-z0-9][a-z0-9_-]{0,127}$/.test(id);
const pascalProviderId = id => typeof id === 'string' && /^[a-z0-9][a-z0-9._-]{0,127}$/.test(id);
const crcProvider = id => id === 'standalone-pascal' || id === ACK_PASCAL_C89_PROVIDER;
const requirePascalRoute = route => {
    if (!isRecord(route) || (route.provider !== null && !pascalProviderId(route.provider)) ||
        !isRecord(route.profiles) || Object.entries(route.profiles).some(([key, id]) => !pascalId(key) || !pascalId(id))) {
        fail('invalid Pascal provider or machine profile.');
    }
    if (route.providerDrafts !== undefined && (!isRecord(route.providerDrafts) ||
        Object.entries(route.providerDrafts).some(([id, code]) => !crcProvider(id) || id === route.provider ||
            typeof code !== 'string'))) fail('invalid inactive Pascal provider draft.');
};
const requirePascal = selection => {
    requirePascalRoute(selection);
    if (!pascalId(selection.engine)) fail('invalid Pascal engine.');
    if (selection.drafts === undefined) return;
    if (!isRecord(selection.drafts)) fail('Pascal drafts must be an object.');
    for (const [engine, draft] of Object.entries(selection.drafts)) {
        if (!pascalId(engine) || engine === selection.engine || !isRecord(draft) || typeof draft.code !== 'string') {
            fail('invalid inactive Pascal draft.');
        }
        requirePascalRoute(draft);
    }
};

export const pascalRunProfile = (document, target) => {
    const profiles = document?.pascal?.profiles;
    const key = target || 'scratch-stage';
    return profiles && own(profiles, key) ? profiles[key] : null;
};

const pascalRoutes = target => target ? ackAvailableRoutes('pascal', target) : ackInAppRoutes('pascal');
const pascalAction = (route, target) => `${ackActionPrefix(route, target)}-run`;
export const savedPascalRunRoute = (document, target) => {
    const selected = pascalRunProfile(document, target);
    return selected && pascalRoutes(target).find(route => pascalAction(route, target) === selected);
};

export const adoptLegacyPascalProfile = (document, preferred) => {
    if (document.selectedLang !== 'pascal' || (document.pascal && (document.pascal.engine !== 'ack' ||
        document.pascal.provider || pascalRunProfile(document, document.target)))) return document;
    const actions = pascalRoutes(document.target).map(route => pascalAction(route, document.target));
    const profile = actions.includes(preferred) ? preferred : actions[0];
    return profile ? selectPascalRunProfile(document, document.target, profile) :
        (document.pascal ? document : {...document, pascal: defaultPascal()});
};

// Unknown identities remain editable. A saved provider/profile must pass the
// same gate for toolbar Run, green flag, explicit menu actions and binary export.
export const pascalRouteRefusal = (document, target, platform, c89Available = false) => {
    const selection = document?.pascal;
    if (!selection) return null;
    if (selection.engine === 'pascal-p5') {
        if (target || platform) return 'Pascal-P5 requires the Stage P-machine.';
        if (selection.provider && selection.provider !== 'standalone-pascal') {
            return `Pascal-P5 provider “${selection.provider}” is unavailable.`;
        }
        const profile = pascalRunProfile(document, target);
        return profile && profile !== PASCAL_P5_ACTION ? `Pascal profile “${profile}” is unavailable.` : null;
    }
    if (selection.engine === 'gpascal') {
        if (target !== 'eater6502' || platform) return 'G-Pascal requires the 6502 Breadboard resident compiler.';
        if (selection.provider) return 'G-Pascal has no qualified CrispLib provider.';
        const profile = pascalRunProfile(document, target);
        return profile && profile !== GPASCAL_ACTION ? `Pascal profile “${profile}” is unavailable.` : null;
    }
    if (selection.engine !== 'ack') return `Pascal engine “${selection.engine}” is unavailable.`;
    if (selection.provider && !crcProvider(selection.provider)) {
        return `Pascal provider “${selection.provider}” is unavailable.`;
    }
    if (selection.provider === ACK_PASCAL_C89_PROVIDER && !c89Available) {
        return 'The C89 provider requires the installed ACK EM44 Pascal C provider v1.';
    }
    const profile = pascalRunProfile(document, target);
    if (profile && !savedPascalRunRoute(document, target)) return `Pascal profile “${profile}” is unavailable.`;
    if (crcProvider(selection.provider) &&
        (target || (platform && platform !== 'em44') || (!platform && profile !== 'bw-ack-in-app-em44-run'))) {
        return selection.provider === 'standalone-pascal' ? 'The standalone Pascal provider requires the Stage ACK EM44 profile.' :
            'The C89 provider requires the Stage ACK EM44 profile.';
    }
    return null;
};

export const selectPascalRunProfile = (document, target, profile) => {
    const pascal = document.pascal || defaultPascal();
    return validateCodeDocumentShape({...document, pascal: {...pascal,
        profiles: {...pascal.profiles, [target || 'scratch-stage']: profile}}});
};

const currentPascalText = document => document.lang === 'pascal' ? document.code : document.projections.pascal?.code || '';
const savedProviderDrafts = selection => selection.providerDrafts ? {providerDrafts: selection.providerDrafts} : {};

export function selectPascalCrcProvider (document, provider, initialCode) {
    const current = document.pascal;
    if (document.selectedLang !== 'pascal' || current?.engine !== 'ack' || !crcProvider(current.provider) ||
        !crcProvider(provider) || typeof initialCode !== 'string') fail('invalid Pascal CRC provider selection.');
    if (provider === current.provider) return document;
    const drafts = {...current.providerDrafts, [current.provider]: currentPascalText(document)};
    const next = own(drafts, provider) ? drafts[provider] : initialCode;
    delete drafts[provider];
    const edited = editCodeDocument(document, {lang: 'pascal', code: next});
    return validateCodeDocumentShape({...edited, pascal: {...current, provider, providerDrafts: drafts}});
}

export const selectPascalEngine = (document, engine) => {
    if (document.selectedLang !== 'pascal' || !pascalId(engine)) fail('invalid Pascal engine selection.');
    const current = document.pascal || defaultPascal();
    if (current.engine === engine) return document;
    const drafts = {...current.drafts};
    const next = own(drafts, engine) ? drafts[engine] : engine === 'gpascal' ?
        {code: 'begin writeln(6 * 7) end.', provider: null, profiles: {eater6502: GPASCAL_ACTION}} :
        engine === 'pascal-p5' ? {code: 'program product(output);\nbegin\n  writeln(6 * 7:1)\nend.\n',
            provider: null, profiles: {'scratch-stage': PASCAL_P5_ACTION}} : {code: '', provider: null, profiles: {}};
    delete drafts[engine];
    drafts[current.engine] = {
        code: currentPascalText(document), provider: current.provider, profiles: current.profiles, ...savedProviderDrafts(current)
    };
    const active = document.lang === 'pascal' || document.projections.pascal?.options.inAppDraft ? document :
        addCodeProjection(document, {lang: 'pascal', code: '', sourceRevision: document.revision, options: {inAppDraft: true}});
    const edited = editCodeDocument(active, {lang: 'pascal', code: next.code});
    return validateCodeDocumentShape({...edited, pascal: {engine, provider: next.provider, profiles: next.profiles, ...savedProviderDrafts(next), drafts}});
};

// CodeMirror and textarea expose LF even for an imported CRLF or CR file.
// Retain the separators of untouched lines; inserted lines inherit the local
// convention. File imports and project deserialization keep their actual bytes.
export const pascalEditorText = source => source.replace(/\r\n?/g, '\n');
export const applyPascalEditorText = (source, edited) => {
    if (!source.includes('\r')) return edited;
    const oldLines = pascalEditorText(source).split('\n');
    const newLines = edited.split('\n');
    const endings = source.match(/\r\n|\r|\n/g);
    let prefix = 0;
    while (prefix < oldLines.length && prefix < newLines.length && oldLines[prefix] === newLines[prefix]) prefix++;
    let suffix = 0;
    while (suffix < oldLines.length - prefix && suffix < newLines.length - prefix &&
        oldLines[oldLines.length - 1 - suffix] === newLines[newLines.length - 1 - suffix]) suffix++;
    const delta = newLines.length - oldLines.length;
    return newLines.map((line, index) => {
        if (index === newLines.length - 1) return line;
        const oldIndex = index < prefix ? index : index >= newLines.length - suffix ? index - delta :
            Math.min(index, oldLines.length - suffix - 1);
        return line + endings[Math.max(0, Math.min(oldIndex, endings.length - 1))];
    }).join('');
};

/** An example replaces the active source, while drafts of other dialects still belong to this project. */
export const retainPascalExampleDrafts = (document, previous) => {
    const prior = previous?.pascal;
    if (!prior) return document;
    const code = previous.lang === 'pascal' ? previous.code : previous.projections.pascal?.code;
    if (code === undefined) return document;
    if (document.lang !== 'pascal') {
        const draft = addCodeProjection({...document, pascal: prior}, {lang: 'pascal', code,
            sourceRevision: document.revision, options: {inAppDraft: true}});
        return selectCodeDocumentLanguage(draft, document.selectedLang, {runtime: document.runtime});
    }
    const active = document.pascal || defaultPascal();
    const drafts = {...prior.drafts, [prior.engine]: {code, profiles: prior.profiles, provider: prior.provider, ...savedProviderDrafts(prior)}};
    // The user's selected example now owns this engine's active text.
    const previousEngine = drafts[active.engine];
    delete drafts[active.engine];
    const providerDrafts = {...previousEngine?.providerDrafts};
    if (crcProvider(previousEngine?.provider) && previousEngine.provider !== active.provider) {
        providerDrafts[previousEngine.provider] = previousEngine.code;
    }
    delete providerDrafts[active.provider];
    return validateCodeDocumentShape({...document, pascal: {...active, drafts,
        ...(Object.keys(providerDrafts).length && {providerDrafts})}});
};

const normalizeTarget = target => {
    if (target === null) return null;
    if (typeof target !== 'string' || !/^[a-z0-9][a-z0-9_-]{0,127}$/i.test(target)) {
        fail('target must be a device identifier or null.');
    }
    return target.toLowerCase();
};
const checkedJson = record => {
    let text;
    try { text = JSON.stringify(record); } catch (error) { fail('cannot serialize this record.'); }
    if (typeof text !== 'string') fail('record must be an object.');
    if (new TextEncoder().encode(text).byteLength > CODE_DOCUMENT_MAX_BYTES) {
        fail(`exceeds ${CODE_DOCUMENT_MAX_BYTES} bytes; source was not saved.`);
    }
    return text;
};

// Mirror the DEVICE names accepted by the Pseudocode parser. Resolve them for
// routing while accepting older saved documents that contain the alias itself.
const deviceAliases = new Map([
    ['uno', 'arduino-uno'], ['nano', 'arduino-nano'], ['mega', 'arduino-mega'],
    ['8086', 'i8086'], ['8088', 'i8086'], ['i8088', 'i8086'],
    ['riscv', 'riscv32'], ['risc-v', 'riscv32'], ['rv32', 'riscv32'],
    ['circuitplayground', 'cpx'], ['adafruit', 'cpx'], ['circuit_playground_express', 'cpx']
]);

export const resolveCodeTarget = target => deviceAliases.get(target) ?? target;

export const codeTargetFromSource = (lang, source) => {
    if (lang !== 'pseudocode' || typeof source !== 'string') return null;
    const match = /^DEVICE\s+([\w-]+)/im.exec(source);
    return match ? resolveCodeTarget(match[1].toLowerCase()) : null;
};

// Editing must retain the current text even when it outgrows the persistence
// budget. Only a read/save boundary applies that budget; schema errors still
// refuse before an in-memory document changes.
const validateCodeDocumentShape = record => {
    if (!isRecord(record) || typeof record.lang !== 'string' || typeof record.code !== 'string') {
        fail('must contain string lang and code.');
    }
    // Legacy bundles intentionally retain their exact old shape. Migration is
    // an editor operation, not a project-archive decoding side effect.
    if (!own(record, 'version')) return record;
    if (record.version !== CODE_DOCUMENT_VERSION) {
        fail(`unsupported version ${String(record.version)}; the current project is preserved.`);
    }
    requireLanguage(record.lang);
    requireLanguage(record.selectedLang);
    if (!Number.isSafeInteger(record.revision) || record.revision < 1) fail('invalid source revision.');
    if (normalizeTarget(record.target) !== record.target) fail('target must be normalized.');
    requireRuntime(record.runtime);
    if (own(record, 'pascal')) requirePascal(record.pascal);
    requireOptions(record.generationOptions);
    requireContract(record.execution, record.lang);
    if (!isRecord(record.projections)) fail('projections must be an object.');
    for (const [lang, projection] of Object.entries(record.projections)) {
        requireLanguage(lang);
        if (lang === record.lang) fail('a projection cannot replace authored source.');
        if (!isRecord(projection) || typeof projection.code !== 'string' ||
            projection.sourceRevision !== record.revision) fail('projection does not belong to this source revision.');
        requireOptions(projection.options);
        requireJson(projection.diagnostics);
        requireContract(projection.execution, lang);
    }
    return record;
};

/** Validate a persisted record without rewriting legacy bytes or metadata. */
export const validateCodeDocumentRecord = record => {
    validateCodeDocumentShape(record);
    checkedJson(record);
    return record;
};

export const createCodeDocument = ({lang = 'pseudocode', code = '', target,
    runtime = defaultRuntime(lang), generationOptions = {}, execution = null, pascal} = {}) => {
    requireLanguage(lang);
    if (typeof code !== 'string') fail('source must be text.');
    requireOptions(generationOptions);
    const document = {
        version: CODE_DOCUMENT_VERSION,
        lang,
        code,
        revision: 1,
        selectedLang: lang,
        target: target === undefined ? codeTargetFromSource(lang, code) : normalizeTarget(target),
        runtime,
        generationOptions: copy(generationOptions),
        execution: lang === 'javascript' && ownedMarker(code) ? OWNED_CONSOLE_EXECUTION : execution,
        projections: {},
        ...(pascal !== undefined && {pascal: copy(pascal)})
    };
    return validateCodeDocumentShape(document);
};

/** Accept a parsed local/bundle record, migrating the old {lang, code} shape. */
export const readCodeDocument = record => {
    validateCodeDocumentRecord(record);
    return own(record, 'version') ? copy(record) : createCodeDocument({lang: record.lang, code: record.code});
};

const sourceExecution = (document, lang, code) => {
    if (lang !== 'javascript') return null;
    if (ownedMarker(code)) return OWNED_CONSOLE_EXECUTION;
    return document.lang === lang ? document.execution : document.projections[lang]?.execution || null;
};

/** An edit is a new authored revision, even when edit/revert restores old text. */
export const editCodeDocument = (document, {lang, code, target, runtime, execution,
    generationOptions = document.generationOptions}) => {
    validateCodeDocumentShape(document);
    requireLanguage(lang);
    if (typeof code !== 'string') fail('source must be text.');
    requireOptions(generationOptions);
    if (document.revision === Number.MAX_SAFE_INTEGER) fail('source revision limit reached.');
    const inheritedExecution = sourceExecution(document, lang, code);
    const revision = document.revision + 1;
    if (document.projections[lang]?.options.inAppDraft) {
        // An independent editor shares persistence and revision ownership, not
        // the primary language's source. Its explicit target still owns the
        // shared document route; only generated views expire on a target change.
        const nextTarget = target === undefined ? document.target : normalizeTarget(target);
        return validateCodeDocumentShape({...document, revision, selectedLang: lang, target: nextTarget,
            runtime: runtime !== undefined ? runtime :
                (lang === document.selectedLang ? document.runtime : defaultRuntime(lang)),
            projections: Object.fromEntries(Object.entries(document.projections)
                .filter(([, projection]) => nextTarget === document.target || projection.options.inAppDraft)
                .map(([id, projection]) =>
                [id, {...projection, sourceRevision: revision, ...(id === lang ?
                    {code, execution: inheritedExecution || execution || null} : {})}]))});
    }
    return validateCodeDocumentShape({
        ...document,
        lang,
        code,
        revision,
        selectedLang: lang,
        target: target !== undefined ? normalizeTarget(target) :
            (lang === 'pseudocode' ? codeTargetFromSource(lang, code) : document.target),
        runtime: runtime !== undefined ? runtime :
            (lang === document.selectedLang ? document.runtime : defaultRuntime(lang)),
        generationOptions: copy(generationOptions),
        // An edit cannot erase the contract merely by deleting its header.
        // Opening a different source creates a new document instead.
        execution: inheritedExecution || execution || null,
        // Independent authored drafts survive a primary edit. Generated views
        // are invalidated; they must never inherit the new source revision.
        projections: {...Object.fromEntries(Object.entries(document.projections)
            .filter(([id, projection]) => id !== lang && projection.options.inAppDraft)
            .map(([id, projection]) => [id, {...projection, sourceRevision: revision}])),
        ...(document.pascal && document.lang === 'pascal' && lang !== 'pascal' && {pascal: {
            code: document.code, sourceRevision: revision, options: {inAppDraft: true}, diagnostics: null, execution: null
        }})}
    });
};

export const selectCodeDocumentLanguage = (document, lang, {runtime} = {}) => {
    validateCodeDocumentShape(document);
    requireLanguage(lang);
    return validateCodeDocumentShape({
        ...document,
        selectedLang: lang,
        runtime: runtime !== undefined ? runtime :
            (lang === document.selectedLang ? document.runtime : defaultRuntime(lang))
    });
};

/** A stale conversion is a no-op; it must never become a new authored revision. */
export const addCodeProjection = (document, {lang, code, sourceRevision,
    options = document.generationOptions, diagnostics = null, execution = null, runtime}) => {
    validateCodeDocumentShape(document);
    if (sourceRevision !== document.revision) return document;
    requireLanguage(lang);
    if (lang === document.lang) fail('cannot generate over authored source.');
    requireOptions(options);
    requireJson(diagnostics);
    return validateCodeDocumentShape({
        ...document,
        selectedLang: lang,
        runtime: runtime !== undefined ? runtime : defaultRuntime(lang),
        projections: {...document.projections, [lang]: {
            code,
            sourceRevision,
            options: copy(options),
            diagnostics: copy(diagnostics),
            execution: lang === 'javascript' && ownedMarker(code) ? OWNED_CONSOLE_EXECUTION : execution
        }}
    });
};

/**
 * Build fresh buffers from an in-memory document or an already admitted saved
 * record. Call readCodeDocument at external read boundaries before restoring.
 */
export const restoreCodeDocumentState = (document, languageList = CODE_DOCUMENT_LANGUAGES) => {
    validateCodeDocumentShape(document);
    const restored = own(document, 'version') ? copy(document) :
        createCodeDocument({lang: document.lang, code: document.code});
    const buffers = Object.fromEntries(languageList.map(lang => [lang, '']));
    for (const [lang, projection] of Object.entries(restored.projections)) buffers[lang] = projection.code;
    buffers[restored.lang] = restored.code;
    return {lang: restored.selectedLang, buffers, codeDocument: restored,
        codeTarget: restored.target, codeRuntime: restored.runtime};
};

export const serializeCodeDocument = document => {
    validateCodeDocumentRecord(document);
    return checkedJson(document);
};

/** Owned async JS is executable source; the existing reverse reader cannot admit it. */
export const codeDocumentConversionRefusal = (document, fromLang, text) => {
    if (fromLang !== 'javascript') return null;
    const execution = document ? sourceExecution(document, fromLang, text) :
        (ownedMarker(text) ? OWNED_CONSOLE_EXECUTION : null);
    return execution === OWNED_CONSOLE_EXECUTION ?
        'Owned asynchronous JavaScript cannot be converted back to blocks or another language. ' +
        'Return to the preserved source tab, or keep editing and running JavaScript.' : null;
};
