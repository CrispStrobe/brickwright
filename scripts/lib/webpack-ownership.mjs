const stripLoaders = name => String(name || '').split('!').at(-1).split('?')[0].replace(/\\/g, '/');

const packageOwner = name => {
    const normalized = stripLoaders(name);
    const marker = '/node_modules/';
    const at = normalized.lastIndexOf(marker);
    if (at >= 0) {
        const parts = normalized.slice(at + marker.length).split('/');
        return parts[0]?.startsWith('@') ? parts.slice(0, 2).join('/') : parts[0];
    }
    const src = normalized.match(/(?:^|\/)src\/(lib\/[^/]+|components\/[^/]+|containers|reducers|playground)(?:\/|$)/);
    return src ? `app:${src[1]}` : 'app:other';
};

const moduleLeaves = (modules, inheritedChunks = []) => (modules || []).flatMap(module => {
    const chunks = module.chunks?.length ? module.chunks : inheritedChunks;
    return module.modules?.length ? moduleLeaves(module.modules, chunks) : [{...module, chunks}];
});

const compilationStats = input => {
    if (input.assets?.length && input.chunks?.length) return input;
    return (input.children || []).find(child => child.assets?.length && child.chunks?.length) || input;
};

const compilationModules = stats => stats.modules?.length ? moduleLeaves(stats.modules) :
    (stats.chunks || []).flatMap(chunk => moduleLeaves(chunk.modules, [chunk.id]));

export const attributeNamedWebpackChunk = (input, name) => {
    const stats = compilationStats(input);
    const chunks = stats.chunks || [];
    const matches = chunks.filter(chunk => (chunk.names || []).includes(name));
    if (matches.length !== 1) throw new Error(`expected one ${name} chunk, found ${matches.length}`);
    const chunk = matches[0];
    const id = String(chunk.id);
    const assets = (stats.assets || []).filter(asset =>
        /\.js$/.test(asset.name) && (asset.chunks || []).some(assetId => String(assetId) === id));
    if (assets.length !== 1) throw new Error(`expected one ${name} JavaScript asset, found ${assets.length}`);
    const modules = compilationModules(stats).filter(module =>
        (module.chunks || []).some(moduleId => String(moduleId) === id));
    return {
        name,
        chunkId: chunk.id,
        initial: Boolean(chunk.initial),
        asset: {name: assets[0].name, bytes: Number(assets[0].size)},
        sourceBytes: modules.reduce((sum, module) => sum + (Number(module.size) || 0), 0),
        owners: sumOwners(modules)
    };
};

export const attributeNamedWebpackChunkGroup = (input, name) => {
    const stats = compilationStats(input);
    const group = stats.namedChunkGroups?.[name];
    if (!group) throw new Error(`named chunk group ${name} is missing`);
    const groupIds = (group.chunks || []).map(String);
    if (!groupIds.length || new Set(groupIds).size !== groupIds.length) {
        throw new Error(`named chunk group ${name} has missing or duplicate chunks`);
    }
    const chunkById = new Map((stats.chunks || []).map(chunk => [String(chunk.id), chunk]));
    const missingIds = groupIds.filter(id => !chunkById.has(id));
    if (missingIds.length) throw new Error(`named chunk group ${name} references missing chunks: ${missingIds}`);
    const eagerIds = groupIds.filter(id => chunkById.get(id).initial);
    if (eagerIds.length) throw new Error(`named chunk group ${name} contains initial chunks: ${eagerIds}`);
    const assets = group.assets || [];
    if (!assets.length || new Set(assets.map(asset => asset.name)).size !== assets.length) {
        throw new Error(`named chunk group ${name} has missing or duplicate assets`);
    }
    const compilationAssets = new Map((stats.assets || []).map(asset => [asset.name, asset]));
    const expectedNames = [...new Set((stats.assets || []).filter(asset =>
        /\.js$/.test(asset.name) && (asset.chunks || []).some(id => groupIds.includes(String(id))))
        .map(asset => asset.name))].sort();
    const actualNames = assets.filter(asset => /\.js$/.test(asset.name)).map(asset => asset.name).sort();
    if (JSON.stringify(actualNames) !== JSON.stringify(expectedNames)) {
        throw new Error(`named chunk group ${name} assets do not match its chunks`);
    }
    const emittedAssets = assets.filter(asset => /\.js$/.test(asset.name)).map(asset => {
        const compilationAsset = compilationAssets.get(asset.name);
        const size = Number(asset.size);
        if (!compilationAsset || !Number.isFinite(size) || size <= 0 || Number(compilationAsset.size) !== size) {
            throw new Error(`named chunk group ${name} asset ${asset.name} has invalid or mismatched size`);
        }
        return {name: asset.name, bytes: size};
    });
    return {
        name,
        chunks: (group.chunks || []).slice(),
        assets: emittedAssets,
        emittedBytes: emittedAssets.reduce((sum, asset) => sum + asset.bytes, 0)
    };
};

const isOptionalCodeMirrorGrammar = name =>
    /\/node_modules\/(?:@codemirror\/lang-(?:cpp|python|javascript)|@lezer\/(?:cpp|python|javascript))\//
        .test(stripLoaders(name));

const isLazyPaintEditorModule = name => {
    const normalized = stripLoaders(name);
    return /\/node_modules\/(?:scratch-paint|@scratch\/paper)\//.test(normalized);
};

export const forbiddenDosModuleReason = name => {
    const normalized = stripLoaders(name);
    if (/(?:^|\/)(?:avr8js|avr-chips|emu8051|rp2040js?|bbc-z80|z80|mos6502|m6502|w65c02|stm32|arm-thumb|riscv|labwired)(?:[-./]|$)/i
        .test(normalized)) return 'unrelated-cpu-family';
    if (/\/bw-board\/(?:index|devices|boards|register-all|stimulus-catalogue)\.js$/i.test(normalized) ||
        /\/bw-board\/devices\//i.test(normalized)) return 'broad-board-or-device-registry';
    if (/\/bw-board\/(?:mna|ac|sweep|analog|circuit|netlist|solver|spice)(?:[-./]|$)/i.test(normalized)) return 'solver';
    return null;
};

const sumOwners = modules => {
    const owners = new Map();
    for (const module of modules) {
        const owner = packageOwner(module.name || module.identifier);
        owners.set(owner, (owners.get(owner) || 0) + (Number(module.size) || 0));
    }
    return [...owners].map(([owner, bytes]) => ({owner, bytes}))
        .sort((a, b) => b.bytes - a.bytes || a.owner.localeCompare(b.owner));
};

export const summarizeWebpackOwnership = input => {
    const stats = compilationStats(input);
    const chunks = stats.chunks || [];
    const assets = stats.assets || [];
    const modules = compilationModules(stats);
    const initialIds = new Set(chunks.filter(chunk => chunk.initial).map(chunk => String(chunk.id)));
    const initialModules = modules.filter(module =>
        (module.chunks || []).some(id => initialIds.has(String(id))));
    const initialAssets = assets.filter(asset =>
        /\.js$/.test(asset.name) && (asset.chunks || []).some(id => initialIds.has(String(id))));
    const dosChunks = chunks.filter(chunk => (chunk.names || []).includes('bw-debug-i8086'));
    const dosIds = new Set(dosChunks.map(chunk => String(chunk.id)));
    const dosModules = modules.filter(module => (module.chunks || []).some(id => dosIds.has(String(id))));
    const dosAssets = assets.filter(asset =>
        /\.js$/.test(asset.name) && (asset.chunks || []).some(id => dosIds.has(String(id))));
    const forbiddenModules = dosModules.map(module => ({
        name: stripLoaders(module.name || module.identifier),
        reason: forbiddenDosModuleReason(module.name || module.identifier)
    })).filter(module => module.reason);
    const optionalGrammarModules = modules.filter(module =>
        isOptionalCodeMirrorGrammar(module.name || module.identifier));
    const optionalGrammarIds = new Set(optionalGrammarModules.flatMap(module => module.chunks || [])
        .map(id => String(id)));
    const optionalGrammarChunks = chunks.filter(chunk => optionalGrammarIds.has(String(chunk.id)));
    const optionalGrammarAssets = assets.filter(asset =>
        /\.js$/.test(asset.name) && (asset.chunks || []).some(id => optionalGrammarIds.has(String(id))));
    const lazyPaintModules = modules.filter(module => isLazyPaintEditorModule(module.name || module.identifier));
    const lazyPaintIds = new Set(lazyPaintModules.flatMap(module => module.chunks || []).map(id => String(id)));
    const lazyPaintChunks = chunks.filter(chunk => lazyPaintIds.has(String(chunk.id)));
    const lazyPaintAssets = assets.filter(asset =>
        /\.js$/.test(asset.name) && (asset.chunks || []).some(id => lazyPaintIds.has(String(id))));
    const namedStage = name => {
        const stageChunks = chunks.filter(chunk => (chunk.names || []).includes(name));
        const stageIds = new Set(stageChunks.map(chunk => String(chunk.id)));
        const stageAssets = assets.filter(asset =>
            /\.js$/.test(asset.name) && (asset.chunks || []).some(id => stageIds.has(String(id))));
        const stageModules = modules.filter(module =>
            (module.chunks || []).some(id => stageIds.has(String(id))));
        return {
            found: stageChunks.length > 0,
            initial: stageChunks.some(chunk => chunk.initial),
            files: [...new Set(stageAssets.map(asset => asset.name))].sort(),
            sourceBytes: stageModules.reduce((sum, module) => sum + (Number(module.size) || 0), 0),
            emittedBytes: stageAssets.reduce((sum, asset) => sum + (Number(asset.size) || 0), 0)
        };
    };

    return {
        schema: 'brickwright/webpack-ownership/v1',
        hash: stats.hash || null,
        initial: {
            bytes: initialAssets.reduce((sum, asset) => sum + (Number(asset.size) || 0), 0),
            assets: initialAssets.map(asset => ({name: asset.name, bytes: Number(asset.size) || 0}))
                .sort((a, b) => b.bytes - a.bytes),
            owners: sumOwners(initialModules)
        },
        largestJavaScriptAssets: assets.filter(asset => /\.js$/.test(asset.name))
            .map(asset => ({name: asset.name, bytes: Number(asset.size) || 0}))
            .sort((a, b) => b.bytes - a.bytes).slice(0, 20),
        dosChunk: {
            found: dosChunks.length > 0,
            initial: dosChunks.some(chunk => chunk.initial),
            files: [...new Set(dosAssets.map(asset => asset.name))].sort(),
            bytes: dosAssets.reduce((sum, asset) => sum + (Number(asset.size) || 0), 0),
            owners: sumOwners(dosModules),
            forbiddenModules
        },
        optionalCodeMirrorGrammars: {
            packages: [...new Set(optionalGrammarModules.map(module =>
                packageOwner(module.name || module.identifier)))].sort(),
            sourceBytes: optionalGrammarModules.reduce((sum, module) => sum + (Number(module.size) || 0), 0),
            initial: optionalGrammarChunks.some(chunk => chunk.initial),
            files: [...new Set(optionalGrammarAssets.map(asset => asset.name))].sort(),
            emittedBytes: optionalGrammarAssets.reduce((sum, asset) => sum + (Number(asset.size) || 0), 0)
        },
        lazyPaintEditor: {
            packages: [...new Set(lazyPaintModules.map(module =>
                packageOwner(module.name || module.identifier)))].sort(),
            sourceBytes: lazyPaintModules.reduce((sum, module) => sum + (Number(module.size) || 0), 0),
            initial: lazyPaintChunks.some(chunk => chunk.initial),
            files: [...new Set(lazyPaintAssets.map(asset => asset.name))].sort(),
            emittedBytes: lazyPaintAssets.reduce((sum, asset) => sum + (Number(asset.size) || 0), 0)
        },
        lazyPaintActivation: {
            reducer: namedStage('paint-reducer'),
            editor: namedStage('paint-editor')
        },
        lazySoundTab: namedStage('sound-tab')
    };
};

export const auditWebpackResourceWindow = (input, resources, {from, to, origin}) => {
    const stats = compilationStats(input);
    const assets = (stats.assets || []).filter(asset => /\.js$/.test(asset.name));
    const modules = compilationModules(stats);
    const scripts = (resources || []).filter(resource => resource.kind === 'script' &&
        resource.at >= from && resource.at < to && (!origin || resource.name.startsWith(origin)));
    const matched = [];
    const unmatchedAssets = [];
    const chunkIds = new Set();
    for (const resource of scripts) {
        const pathname = decodeURIComponent(new URL(resource.name).pathname).replace(/^\//, '');
        const asset = assets.find(candidate => pathname === candidate.name || pathname.endsWith(`/${candidate.name}`));
        if (!asset) unmatchedAssets.push(pathname);
        else {
            matched.push(asset.name);
            for (const id of asset.chunks || []) chunkIds.add(String(id));
        }
    }
    const fetchedModules = modules.filter(module =>
        (module.chunks || []).some(id => chunkIds.has(String(id))));
    const forbiddenModules = fetchedModules.map(module => ({
        name: stripLoaders(module.name || module.identifier),
        reason: forbiddenDosModuleReason(module.name || module.identifier)
    })).filter(module => module.reason);
    const bytes = field => scripts.reduce((sum, resource) => sum + (Number(resource[field]) || 0), 0);
    return {
        from, to,
        scripts: scripts.length,
        transferBytes: bytes('transferSize'),
        encodedBodyBytes: bytes('encodedBodySize'),
        decodedBodyBytes: bytes('decodedBodySize'),
        assets: [...new Set(matched)].sort(),
        unmatchedAssets: [...new Set(unmatchedAssets)].sort(),
        owners: sumOwners(fetchedModules),
        forbiddenModules
    };
};

export const assertDosChunkBoundary = report => {
    const failures = [];
    if (!report.dosChunk.found) failures.push('the bw-debug-i8086 chunk is missing');
    if (report.dosChunk.initial) failures.push('bw-debug-i8086 became an initial chunk');
    if (report.dosChunk.forbiddenModules.length) {
        failures.push(`bw-debug-i8086 contains unrelated modules: ${report.dosChunk.forbiddenModules
            .map(module => `${module.reason}: ${module.name}`).join(', ')}`);
    }
    return failures;
};

export const assertOptionalCodeMirrorGrammarBoundary = report => {
    const grammar = report.optionalCodeMirrorGrammars;
    const failures = [];
    const expected = ['@codemirror/lang-cpp', '@codemirror/lang-javascript', '@codemirror/lang-python'];
    const missing = expected.filter(owner => !grammar.packages.includes(owner));
    if (missing.length) failures.push(`optional CodeMirror grammar packages are missing: ${missing.join(', ')}`);
    if (grammar.initial) failures.push('an optional CodeMirror grammar became initial JavaScript');
    if (grammar.sourceBytes < 250 * 1024) {
        failures.push(`optional CodeMirror grammar ownership fell below 250 KiB: ${grammar.sourceBytes} bytes`);
    }
    if (grammar.emittedBytes < 100 * 1024) {
        failures.push(`optional CodeMirror grammar assets fell below 100 KiB: ${grammar.emittedBytes} bytes`);
    }
    return failures;
};

export const assertLazyPaintEditorBoundary = report => {
    const paint = report.lazyPaintEditor;
    const failures = [];
    const expected = ['@scratch/paper', 'scratch-paint'];
    const missing = expected.filter(owner => !paint.packages.includes(owner));
    if (missing.length) failures.push(`lazy paint packages are missing: ${missing.join(', ')}`);
    if (paint.initial) failures.push('scratch-paint or @scratch/paper became initial JavaScript');
    if (paint.sourceBytes < 600 * 1024) {
        failures.push(`lazy paint ownership fell below 600 KiB: ${paint.sourceBytes} bytes`);
    }
    if (paint.emittedBytes < 200 * 1024) {
        failures.push(`lazy paint assets fell below 200 KiB: ${paint.emittedBytes} bytes`);
    }
    const activation = report.lazyPaintActivation;
    if (!activation?.reducer?.found) failures.push('the named paint-reducer chunk is missing');
    if (!activation?.editor?.found) failures.push('the named paint-editor chunk is missing');
    if (activation?.reducer?.found && !activation.reducer.files.length) {
        failures.push('the named paint-reducer chunk emitted no JavaScript asset');
    }
    if (activation?.editor?.found && !activation.editor.files.length) {
        failures.push('the named paint-editor chunk emitted no JavaScript asset');
    }
    if (activation?.reducer?.initial) failures.push('paint-reducer became an initial chunk');
    if (activation?.editor?.initial) failures.push('paint-editor became an initial chunk');
    if (activation?.reducer?.files?.some(file => activation.editor.files.includes(file))) {
        failures.push('paint reducer and editor resolve to the same emitted JavaScript asset');
    }
    return failures;
};

export const assertLazySoundTabBoundary = report => {
    const sound = report.lazySoundTab;
    const failures = [];
    if (!sound?.found) failures.push('the named sound-tab chunk is missing');
    if (sound?.initial) failures.push('sound-tab became an initial chunk');
    if (sound?.found && !sound.files.length) failures.push('sound-tab emitted no JavaScript asset');
    if ((sound?.sourceBytes || 0) < 150 * 1024) {
        failures.push(`lazy sound-tab ownership fell below 150 KiB: ${sound?.sourceBytes || 0} bytes`);
    }
    if ((sound?.emittedBytes || 0) < 75 * 1024) {
        failures.push(`lazy sound-tab assets fell below 75 KiB: ${sound?.emittedBytes || 0} bytes`);
    }
    const baselineInitialBytes = 4543936; // P17 baseline run 34049223633.
    // +4 KiB (owner decision 2026-10-19, PR #1097): the Robot Lab tab's button, its open-request
    // listener, the parts-panel divider and the robotlab library card stay in the first load;
    // the tab itself and its blocks are lazy (verify-boot-payload holds both out). Main stood
    // 548 bytes under the old limit, so any new tab needed this.
    const robotLabAllowance = 4 * 1024;
    // +5 KiB (owner decision 2026-10-20: +5 KB for the native BLE bridge cancellation and
    // serialised open/close (#1092), which measures +1.3 KB). Main stood 480 bytes under the
    // old limit; the bridge must be installed before anything dials, so it stays initial.
    const nativeBleBridgeAllowance = 5 * 1024;
    // +512 KiB (owner decision 2026-12-09): main stood 4,902,647 bytes against 4,476,352 since
    // 2026-11-24, with no single culprit. The largest first-load owners measured that day:
    // scratch-vm 1.70 MB, scratch-l10n 555 KB, css-tree + mdn-data 573 KB (the upstream SVG
    // sanitizer), the statically imported Circuit tab 243 KB of source. The limit is the
    // measured size plus 2 % headroom (limit 5,000,640); trimming the first load is a separate lane.
    const firstLoadGrowthAllowance = 512 * 1024;
    const limit = baselineInitialBytes - (75 * 1024) + robotLabAllowance + nativeBleBridgeAllowance +
        firstLoadGrowthAllowance;
    if (report.initial.bytes > limit) {
        failures.push(`P17 initial JavaScript ${report.initial.bytes} exceeds ${limit} bytes`);
    }
    return failures;
};
