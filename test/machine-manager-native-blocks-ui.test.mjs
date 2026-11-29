import {test} from 'node:test';
import assert from 'node:assert/strict';
import {readFile, writeFile, unlink} from 'node:fs/promises';
import {createRequire} from 'node:module';
import {fileURLToPath, pathToFileURL} from 'node:url';
import {dirname, join} from 'node:path';
import {randomUUID} from 'node:crypto';
import {createMemoryMachineStore} from
    '../overlay/scratch-gui/src/lib/bw-machines/machine-store.js';
import {newMachineConfig} from
    '../overlay/scratch-gui/src/lib/bw-machines/machine-config.js';

const root = dirname(fileURLToPath(new URL('../package.json', import.meta.url)));
const guiRequire = createRequire(join(root, 'packages/scratch-gui/package.json'));
const React = guiRequire('react');
const {create, act} = guiRequire('react-test-renderer');
const babel = guiRequire('@babel/core');

async function nativeAvailabilitySource() {
    // The picker needs only this real capability check, not the bridge's
    // webpack-only project/document imports. Preserve all three actual bindings.
    const source = await readFile(new URL('../overlay/scratch-gui/src/lib/tauri-bridge.js', import.meta.url), 'utf8');
    const {program} = babel.parseSync(source, {babelrc: false, configFile: false, sourceType: 'module'});
    return ['nativeInvoke', 'documentsAvailable', 'nativeDocumentsAvailable'].map(name => {
        const statements = program.body.filter(statement => {
            const declaration = statement.type === 'ExportNamedDeclaration' ? statement.declaration : statement;
            return declaration?.type === 'VariableDeclaration' &&
                declaration.declarations.some(binding => binding.id.name === name);
        });
        assert.equal(statements.length, 1, `one actual native capability binding: ${name}`);
        return source.slice(statements[0].start, statements[0].end);
    }).join('\n');
}

async function loadManager() {
    const sourceUrl = new URL('../overlay/scratch-gui/src/components/tw-pseudocode/machine-manager.jsx', import.meta.url);
    const tempUrl = new URL(`./machine-manager-test-${randomUUID()}.mjs`, sourceUrl);
    const reactUrl = pathToFileURL(guiRequire.resolve('react')).href;
    const nativeImport = "import {nativeDocumentsAvailable} from '../../lib/tauri-bridge.js';";
    const original = await readFile(sourceUrl, 'utf8');
    assert.equal(original.split(nativeImport).length, 2, 'one actual native capability import');
    const nativeUrl = `data:text/javascript,${encodeURIComponent(await nativeAvailabilitySource())}`;
    const source = original.replace("from 'react'", `from '${reactUrl}'`)
        .replace(nativeImport, `import {nativeDocumentsAvailable} from ${JSON.stringify(nativeUrl)};`);
    let transformed = babel.transformSync(source, {
        filename: 'machine-manager.jsx', babelrc: false, configFile: false,
        presets: [[guiRequire.resolve('@babel/preset-react'), {runtime: 'classic'}]]
    }).code;
    // Webpack reads this real manifest directly. Node needs an import attribute;
    // add it after JSX transformation so Babel's application parser is unchanged.
    const manifestImport = "import guestArtifacts from '../../lib/bw-machines/guest-downloads.json';";
    assert.equal(transformed.split(manifestImport).length, 2, 'one actual guest manifest import');
    transformed = transformed.replace(manifestImport,
        "import guestArtifacts from '../../lib/bw-machines/guest-downloads.json' with {type: 'json'};");
    await writeFile(tempUrl, transformed);
    try { return (await import(tempUrl.href)).default; }
    finally { await unlink(tempUrl); }
}

const config = (machine, title) => newMachineConfig({
    title, machine, executionMode: 'functional',
    ...(machine === 'i80386' ? {bios: {kind: 'bochs-lgpl'}} : {}),
    slots: {hdd: {url: 'disk.img'}}
});

test('the native capability fixture executes the real web, desktop, mobile and rejected checks', async () => {
    const source = (await nativeAvailabilitySource()).replace(/^export /gm, '');
    const load = window => new Function('window', `${source}\nreturn nativeDocumentsAvailable;`)(window);
    assert.equal(await load(undefined)(), false);
    assert.equal(await load({__TAURI__: {core: {}}})(), false);
    for (const result of [false, true, new Error('native command failed')]) {
        const commands = [];
        const available = load({__TAURI__: {core: {invoke: async command => {
            commands.push(command);
            if (result instanceof Error) throw result;
            return result;
        }}}});
        assert.equal(await available(), result === false);
        assert.equal(await available(), result === false);
        assert.deepEqual(commands, ['is_mobile'], 'the actual cached capability is retained');
    }
});

test('Machine Manager checkbox persists and runs the 386 native opt-in', async () => {
    const MachineManager = await loadManager();
    const store = createMemoryMachineStore([
        config('i80386', 'FreeDOS 386'), config('i8086', 'DOS 8086')
    ]);
    let selected = null;
    let renderer;
    await act(async () => {
        renderer = create(React.createElement(MachineManager, {
            store, onRun: cfg => { selected = cfg; }, onClose() {}
        }));
    });

    const checkbox = renderer.root.findAllByProps({'data-testid': 'bw-mm-native-blocks'});
    assert.equal(checkbox.length, 1, 'only the i80386 row offers native blocks');
    assert.equal(checkbox[0].props.checked, false);
    await act(async () => { await checkbox[0].props.onChange({target: {checked: true}}); });
    assert.equal(renderer.root.findByProps({'data-testid': 'bw-mm-native-blocks'}).props.checked, true);

    const stored = (await store.list()).find(m => m.machine === 'i80386');
    assert.equal(stored.nativeBlocks, true);
    const row = renderer.root.findAllByProps({'data-testid': 'bw-mm-row'})
        .find(r => r.findAllByProps({'data-testid': 'bw-mm-native-blocks'}).length === 1);
    assert.ok(row, 'the 386 row remains visible after saving');
    row.findByProps({'data-testid': 'bw-mm-run'}).props.onClick();
    assert.equal(selected.nativeBlocks, true, 'Run receives the persisted setting');
    renderer.unmount();
});

test('local DOSBox disk boot passes its native opt-in to the 386 run', async () => {
    const MachineManager = await loadManager();
    const store = createMemoryMachineStore();
    const runs = [];
    let renderer;
    await act(async () => {
        renderer = create(React.createElement(MachineManager, {
            store, onRun: (cfg, opts) => { runs.push({cfg, opts}); }, onClose() {}
        }));
    });
    const disk = {name: 'disk.img', size: 306 * 4 * 17 * 512,
        arrayBuffer: async () => new ArrayBuffer(512)};
    await act(async () => {
        renderer.root.findByProps({'data-testid': 'bw-mm-local-disk'}).props
            .onChange({target: {files: [disk]}});
    });
    const toggle = renderer.root.findByProps({'data-testid': 'bw-mm-local-native-blocks'});
    assert.equal(toggle.props.checked, false);
    await act(async () => {
        await renderer.root.findByProps({'data-testid': 'bw-mm-local-run'}).props.onClick();
    });
    assert.equal(runs[0].cfg.nativeBlocks, false);
    await act(async () => { toggle.props.onChange({target: {checked: true}}); });
    await act(async () => {
        await renderer.root.findByProps({'data-testid': 'bw-mm-local-run'}).props.onClick();
    });
    assert.equal(runs[1].cfg.nativeBlocks, true);
    assert.equal(typeof runs[1].opts.fetcher, 'function');
    renderer.unmount();
});

test('FreeDOS VGA action selects the named profile and keeps four local files in the run fetcher', async () => {
    const MachineManager = await loadManager();
    const runs = [];
    let renderer;
    await act(async () => {
        renderer = create(React.createElement(MachineManager, {
            store: createMemoryMachineStore(),
            onRun: (cfg, opts) => { runs.push({cfg, opts}); }, onClose() {}
        }));
    });
    const files = {
        floppy: {name: 'boot.img', size: 80 * 2 * 15 * 512, arrayBuffer: async () => Uint8Array.of(1).buffer},
        hdd: {name: 'disk.img', size: 306 * 4 * 17 * 512, arrayBuffer: async () => Uint8Array.of(2).buffer},
        bios: {name: 'bios.rom', size: 65536, arrayBuffer: async () => Uint8Array.of(3).buffer},
        vgaRom: {name: 'vga.rom', size: 38400, arrayBuffer: async () => Uint8Array.of(4).buffer}
    };
    for (const [slot, media] of Object.entries(files)) {
        await act(async () => {
            renderer.root.findByProps({'data-testid': `bw-mm-free386-${slot}`}).props
                .onChange({target: {files: [media]}});
        });
    }
    await act(async () => {
        await renderer.root.findByProps({'data-testid': 'bw-mm-free386-run'}).props.onClick();
    });
    assert.equal(runs.length, 1);
    assert.equal(runs[0].cfg.nativeBlocks, false);
    assert.equal(runs[0].cfg.machineConfig, 'freedos-vga');
    assert.equal(runs[0].cfg.bootOrder[0], 'floppy');
    for (const [slot, value] of [['floppy', 1], ['hdd', 2], ['bios', 3], ['vga-rom', 4]]) {
        const fetched = await runs[0].opts.fetcher({url: `local-media:${slot}`});
        assert.equal(fetched.bytes[0], value);
    }
    const nativeToggle = renderer.root.findByProps({'data-testid': 'bw-mm-free386-native-blocks'});
    assert.equal(nativeToggle.props.checked, false);
    await act(async () => { nativeToggle.props.onChange({target: {checked: true}}); });
    await act(async () => {
        await renderer.root.findByProps({'data-testid': 'bw-mm-free386-run'}).props.onClick();
    });
    assert.equal(runs[1].cfg.nativeBlocks, true);
    assert.equal(runs[1].cfg.machineConfig, 'freedos-vga');
    renderer.unmount();
});

test('FreeDOS file selection survives React 16 clearing a pooled event before state flush', async () => {
    const MachineManager = await loadManager();
    const runs = [];
    let renderer;
    await act(async () => {
        renderer = create(React.createElement(MachineManager, {
            store: createMemoryMachineStore(), onRun: cfg => runs.push(cfg), onClose() {}
        }));
    });
    const floppy = {name: 'boot.img', size: 80 * 2 * 15 * 512,
        arrayBuffer: async () => Uint8Array.of(1).buffer};
    const event = {target: {files: [floppy]}};
    await act(async () => {
        renderer.root.findByProps({'data-testid': 'bw-mm-free386-floppy'}).props.onChange(event);
        event.target = null; // React 16 pooled SyntheticEvent after the handler returns.
    });
    await act(async () => {
        await renderer.root.findByProps({'data-testid': 'bw-mm-free386-run'}).props.onClick();
    });
    assert.equal(runs.length, 1);
    assert.equal(runs[0].slots.floppy.url, 'local-media:floppy');
    renderer.unmount();
});

test('the Build Machine library starts on the selected target and supports showing all targets', async () => {
    const MachineManager = await loadManager();
    const store = createMemoryMachineStore([
        newMachineConfig({title: 'LCD test ROM', machine: 'eater6502', slots: {rom: 'lcd.bin'}}),
        config('i8086', 'DOS 8086')
    ]);
    let renderer;
    await act(async () => {
        renderer = create(React.createElement(MachineManager, {store, preferredMachine: 'eater6502', locale: 'en'}));
    });
    try {
        const filter = renderer.root.findByProps({'aria-label': 'Machine type'});
        assert.equal(filter.props.value, 'eater6502');
        assert.equal(renderer.root.findAllByProps({'data-testid': 'bw-mm-row'}).length, 1);
        await act(async () => filter.props.onChange({target: {value: ''}}));
        assert.equal(renderer.root.findAllByProps({'data-testid': 'bw-mm-row'}).length, 2);
    } finally {
        renderer.unmount();
    }
});

test('an HTTPS media manifest resolves relative ROM paths in the supplied repository', async t => {
    const MachineManager = await loadManager();
    const store = createMemoryMachineStore();
    const manifest = 'https://raw.githubusercontent.com/example/media/0123456789/brickwright-media.json';
    const request = t.mock.method(globalThis, 'fetch', async (url, options) => {
        assert.equal(url.href, manifest);
        assert.equal(options.redirect, 'error');
        return {ok: true, json: async () => ({
            title: 'Open demonstration', machine: 'eater6502', license: 'MIT', slots: {rom: 'hello.rom'}
        })};
    });
    let renderer;
    await act(async () => {
        renderer = create(React.createElement(MachineManager, {store, preferredMachine: 'eater6502', locale: 'en'}));
    });
    try {
        await act(async () => renderer.root.findByProps({'data-testid': 'bw-mm-import-text'})
            .props.onChange({target: {value: manifest}}));
        await act(async () => renderer.root.findByProps({'data-testid': 'bw-mm-import'}).props.onClick());
        assert.equal(request.mock.callCount(), 1);
        const [imported] = await store.list();
        assert.equal(imported.slots.rom.url, new URL('hello.rom', manifest).href);
        assert.equal(imported.provenance.source, manifest);
    } finally {
        renderer.unmount();
    }
});

test('firmware browsing filters machine-specific media, searches wired presets and opens on the current board', async () => {
    const MachineManager = await loadManager();
    const store = createMemoryMachineStore();
    let launched = false;
    let renderer;
    await act(async () => {
        renderer = create(React.createElement(MachineManager, {
            store, preferredMachine: 'eater6502', onClose() {},
            wiredPresets: [
                {id: 'basic', title: 'MS BASIC (6502)', run: () => { launched = true; }},
                {id: 'vdp', title: 'VDP Hello', run() {}}
            ]
        }));
    });
    const get = id => renderer.root.findAllByProps({'data-testid': id});
    assert.equal(get('bw-mm-local-386').length, 0);
    assert.equal(get('bw-mm-wired-basic').length, 1);
    assert.equal(get('bw-mm-wired-vdp').length, 1);
    assert.equal(get('bw-mm-group-toggle')[0].props['aria-expanded'], true);
    assert.equal(get('bw-mm-item-description').length, 0);
    const search = renderer.root.findByProps({type: 'search'});
    await act(async () => search.props.onChange({target: {value: 'basic'}}));
    assert.equal(get('bw-mm-wired-vdp').length, 0);
    await act(async () => get('bw-mm-wired-basic')[0].props.onClick());
    assert.equal(launched, true);
    await act(async () => renderer.root.findByProps({'aria-label': 'Machine type'})
        .props.onChange({target: {value: 'i80386'}}));
    assert.equal(get('bw-mm-wired-basic').length, 0);
    assert.equal(get('bw-mm-local-386').length, 0, 'search still filters the newly selected CPU');
    await act(async () => search.props.onChange({target: {value: ''}}));
    assert.equal(get('bw-mm-local-386').length, 1);
    renderer.unmount();
});

test('reviewed media uses an immutable manifest URL and rejects a changed machine or license', async () => {
    const {libraryMedia, openLibraryMedia} = await import('../overlay/scratch-gui/src/lib/bw-machines/library-media.js');
    const item = libraryMedia.find(row => row.id === 'forth-cpm');
    const oldFetch = globalThis.fetch;
    try {
        const manifest = {title: 'zForth', machine: 'z80', slots: {com: 'FORTH.COM'}, license: 'MIT'};
        globalThis.fetch = async url => {
            assert.match(String(url), /\/brickwright-media-lab\/[a-f0-9]{40}\/projects\/forth-cpm\/brickwright-media\.json$/);
            return {ok: true, json: async () => manifest};
        };
        const config = await openLibraryMedia(item);
        assert.equal(config.machine, 'z80');
        assert.match(config.slots.com.url, /\/forth-cpm\/FORTH\.COM$/);
        manifest.license = 'unknown';
        await assert.rejects(openLibraryMedia(item), /reviewed catalog/);
    } finally {
        globalThis.fetch = oldFetch;
    }
});

test('the machine picker launches each reviewed ACK binary with its own hash', async t => {
    const {libraryMedia} = await import('../overlay/scratch-gui/src/lib/bw-machines/library-media.js');
    const MachineManager = await loadManager();
    const store = createMemoryMachineStore();
    const ack = libraryMedia.filter(item => item.project === 'ack');
    assert.deepEqual(ack.map(item => item.id), ['ack-pascal', 'ack-c', 'ack-modula2']);
    const programs = [
        {language: 'pascal', slots: {com: 'sieve.com'}, program: {kind: 'dos'}},
        {language: 'c', slots: {com: 'fact.com'}, program: {kind: 'dos'}},
        {language: 'modula2', slots: {com: 'sievemod.com'}, program: {kind: 'dos'}}
    ];
    t.mock.method(globalThis, 'fetch', async url => {
        assert.match(String(url), /\/brickwright-media-lab\/[a-f0-9]{40}\/projects\/ack\/brickwright-media\.json$/);
        return {ok: true, json: async () => ({machine: 'i8086', programs})};
    });
    const launched = [];
    let renderer;
    await act(async () => {
        renderer = create(React.createElement(MachineManager, {
            store, preferredMachine: 'i8086', locale: 'de',
            onRun: cfg => { launched.push(cfg); }, onClose() {}
        }));
    });
    try {
        for (const item of ack) {
            const row = renderer.root.findByProps({'data-machine-media': item.id});
            const run = row.findAllByType('button').find(button => button.props.children === 'Starten');
            assert.ok(run, item.id);
            await act(async () => run.props.onClick());
            const config = launched.at(-1);
            assert.equal(config.title, item.title);
            assert.equal(config.provenance.license, 'BSD-3-Clause');
            assert.ok(new URL(config.slots.com.url).pathname.endsWith(`/ack/${item.sample.file}`));
            assert.equal(config.slots.com.sha256, item.sample.sha256);
        }
        assert.equal(launched.length, ack.length);
    } finally {
        renderer.unmount();
    }
});
