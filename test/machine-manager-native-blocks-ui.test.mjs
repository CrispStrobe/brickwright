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
import {runMachineConfig} from '../overlay/scratch-gui/src/lib/bw-machines/run-machine.js';
import {createDebugRunner} from '../overlay/scratch-gui/src/lib/bw-debug/debug-runner.js';
import {Z80Machine} from 'bw-board/z80-machine.js';
import {saveSNA128} from 'bw-board/zx-sna.js';

const root = dirname(fileURLToPath(new URL('../package.json', import.meta.url)));
const guiRequire = createRequire(join(root, 'packages/scratch-gui/package.json'));
const React = guiRequire('react');
const {create, act} = guiRequire('react-test-renderer');
const babel = guiRequire('@babel/core');
let transformedManager;

async function loadManager() {
    const sourceUrl = new URL('../overlay/scratch-gui/src/components/tw-pseudocode/machine-manager.jsx', import.meta.url);
    const tempUrl = new URL(`./machine-manager-test-${randomUUID()}.mjs`, sourceUrl);
    transformedManager ??= readFile(sourceUrl, 'utf8').then(source => {
        const reactUrl = pathToFileURL(guiRequire.resolve('react')).href;
        const rendererSource = source.replace("from 'react'", `from '${reactUrl}'`)
            // This renderer has no Tauri runtime. Keep the native document bridge
            // outside its module graph while exercising the real Machines handlers.
            .replace("import {nativeDocumentsAvailable} from '../../lib/tauri-bridge.js';",
                'const nativeDocumentsAvailable = async () => false;');
        return babel.transformSync(rendererSource, {
            filename: 'machine-manager.jsx', babelrc: false, configFile: false,
            presets: [[guiRequire.resolve('@babel/preset-react'), {runtime: 'classic'}]]
        }).code.replace(/(from ['"][^'"]+guest-downloads\.json['"]);/, "$1 with {type: 'json'};");
    });
    // Keep each module instance fresh while sharing the unchanged JSX transform.
    await writeFile(tempUrl, await transformedManager);
    try { return (await import(tempUrl.href)).default; }
    finally { await unlink(tempUrl); }
}

const config = (machine, title) => newMachineConfig({
    title, machine, executionMode: 'functional',
    ...(machine === 'i80386' ? {bios: {kind: 'bochs-lgpl'}} : {}),
    slots: {[machine === 'i80386' ? 'hdd' : 'disk']: {url: 'disk.img'}}
});

async function withManager (overrides, exercise) {
    const MachineManager = await loadManager();
    let renderer;
    await act(async () => {
        renderer = create(React.createElement(MachineManager, {
            locale: 'en', store: createMemoryMachineStore(), ...overrides
        }));
    });
    try {
        await exercise(renderer.root, id => renderer.root.findByProps({'data-testid': id}).props);
    } finally { renderer.unmount(); }
}

test('80386 separates the wired memory lesson from its functional AT BIOS', async () => {
    const opened = [];
    let closed = 0;
    await withManager({
        preferredMachine: 'i80386',
        onOpenWired386DX: signal => { opened.push(signal); return true; },
        onClose: () => { closed++; }
    }, async (root, props) => {
        const path = props('bw-mm-path-i80386');
        const find = id => root.findAllByProps({'data-testid': id});
        assert.equal(find('bw-mm-at-bios-run').length, 1);
        assert.equal(find('bw-mm-wired-386dx-open').length, 1);

        act(() => path.onChange({target: {value: 'functional'}}));
        assert.equal(find('bw-mm-at-bios-run').length, 1);
        assert.equal(find('bw-mm-wired-386dx-open').length, 0);

        act(() => path.onChange({target: {value: 'circuit'}}));
        assert.equal(find('bw-mm-at-bios-run').length, 0);
        await act(async () => props('bw-mm-wired-386dx-open').onClick());
        assert.equal(opened.length, 1);
        assert.equal(opened[0].aborted, false);
        assert.equal(closed, 1);
    });
});

test('80386 lists the timer interrupt only on the Circuit path and waits for launch acceptance', async () => {
    let finish;
    let closed = 0;
    await withManager({
        preferredMachine: 'i80386',
        onOpenWired386DXIRQ: signal => new Promise(resolve => {
            assert.equal(signal.aborted, false);
            finish = resolve;
        }),
        onClose: () => { closed++; }
    }, async (root, props) => {
        const path = props('bw-mm-path-i80386');
        const find = id => root.findAllByProps({'data-testid': id});
        assert.equal(find('bw-mm-wired-386dx-irq-open').length, 1);
        act(() => path.onChange({target: {value: 'functional'}}));
        assert.equal(find('bw-mm-wired-386dx-irq-open').length, 0);
        act(() => path.onChange({target: {value: 'circuit'}}));
        assert.equal(find('bw-mm-at-bios-run').length, 0);

        let launched;
        await act(async () => { launched = props('bw-mm-wired-386dx-irq-open').onClick(); });
        assert.equal(closed, 0);
        assert.equal(typeof finish, 'function');
        await act(async () => { finish(true); await launched; });
        assert.equal(closed, 1);
    });
});

test('Machines imports its own Export all backup atomically', async () => {
    const machines = [config('i8086', 'Guest A'), config('i80386', 'Guest B')];
    const store = createMemoryMachineStore(machines);
    await withManager({store}, async (root, props) => {
        const exportButton = () => root.findAllByType('button').find(button => button.props.children === 'Export all');
        await act(async () => exportButton().props.onClick());
        const backup = props('bw-mm-import-text').value;
        // Both stores export in ID order. The seed's random UUIDs need not be in that order.
        const expectedIds = machines.map(machine => machine.id).sort();
        assert.deepEqual(JSON.parse(backup).machines.map(machine => machine.id), expectedIds);
        await store.clear();
        await act(async () => props('bw-mm-import').onClick());
        assert.deepEqual((await store.list()).map(machine => machine.id), expectedIds);
        assert.equal(props('bw-mm-import-text').value, '');

        const invalid = {...machines[1], machine: 'unknown'};
        const changed = {...machines[0], title: 'A new title'};
        act(() => props('bw-mm-import-text').onChange({target: {value: JSON.stringify([changed, invalid])}}));
        await act(async () => props('bw-mm-import').onClick());
        assert.match(props('bw-mm-status').children, /Could not import/);
        assert.equal((await store.get(changed.id)).title, machines[0].title);
    });
});

for (const action of ['import', 'export']) {
    test(`replacing the footer through ${action} clears a rejected local DOSBox configuration`, async () => {
        const store = createMemoryMachineStore();
        await withManager({store, preferredMachine: 'i80386', onRun() {}}, async (root, props) => {
            const select = (id, file) => act(() => props(id).onChange({target: {files: [file]}}));
            select('bw-mm-local-disk', {name: 'disk.img', size: 34816});
            // Import can replace an unreadable draft when a previously typed backup remains.
            act(() => props('bw-mm-import-text').onChange({target: {value: JSON.stringify(config('i80386', 'Backup'))}}));
            await act(async () => props('bw-mm-local-conf').onChange({target: {
                files: [{text: async () => { throw new Error('test read failed'); }}]
            }}));
            assert.equal(props('bw-mm-local-run').disabled, true);
            const control = action === 'import' ? props('bw-mm-import') :
                root.findAllByType('button').find(button => button.props.children === 'Export all').props;
            await act(async () => control.onClick());
            assert.equal(props('bw-mm-local-run').disabled, false);
        });
    });
}

test('Machines search finds firmware by its CPU family as well as by row title', async () => {
    const store = createMemoryMachineStore([config('i80386', 'Calculator boot'), config('i8086', 'Guest A')]);
    await withManager({store}, async (root, props) => {
        for (const value of ['80386', 'i80386']) {
            act(() => root.findByProps({type: 'search'}).props.onChange({target: {value}}));
            assert.equal(root.findAllByProps({'data-machine-kind': 'i8086'}).length, 0);
            const group = root.findByProps({'data-machine-kind': 'i80386'});
            assert.ok(group.findAllByType('span').some(span => span.props.children === 'Calculator boot'));
            assert.ok(props('bw-mm-dos-package-run'));
        }
    });
});

test('Machines search recognizes the localized 8086 graphics action', async () => {
    await withManager({locale: 'de', preferredMachine: 'i8086'}, async (root, props) => {
        for (const value of ['Grafiktest', 'Graphics test']) {
            act(() => root.findByProps({type: 'search'}).props.onChange({target: {value}}));
            assert.ok(props('bw-mm-8086-graphics').children.length >= 5);
            assert.ok(props('bw-mm-8086-cga-demo'));
        }
    });
});

test('Escape dismisses Machines and cancels its pending launch', async () => {
    const gate = Promise.withResolvers();
    const store = createMemoryMachineStore([config('i8086', 'Saved DOS')]);
    let signal;
    let closes = 0;
    await withManager({store, preferredMachine: 'i8086', onClose: () => { closes++; },
        onRun: (_config, options) => { signal = options.signal; return gate.promise; }}, async (root, props) => {
        let launch;
        try {
            act(() => { launch = props('bw-mm-run').onClick(); });
            const dialog = root.findByProps({role: 'dialog'});
            const key = value => dialog.props.onKeyDown({key: value, preventDefault() {}, stopPropagation() {}});
            act(() => key('Enter'));
            assert.equal(signal.aborted, false);
            act(() => key('Escape'));
            assert.equal(signal.aborted, true);
            assert.equal(closes, 1);
            await act(async () => { gate.resolve(true); await launch; });
            assert.equal(closes, 1);
        } finally { gate.resolve(false); }
    });
});

test('the saved profile being booted cannot be deleted until its boot settles', async () => {
    const gate = Promise.withResolvers();
    const store = createMemoryMachineStore([config('i8086', 'First guest'), config('i8086', 'Second guest')]);
    await withManager({store, preferredMachine: 'i8086', onRun: () => gate.promise}, async root => {
        const rows = root.findAllByProps({'data-testid': 'bw-mm-row'});
        const buttons = row => row.findAllByType('button').find(button => button.props.children === 'Delete');
        let launch;
        try {
            act(() => { launch = rows[0].findByProps({'data-testid': 'bw-mm-run'}).props.onClick(); });
            assert.equal(buttons(rows[0]).props.disabled, true);
            assert.equal(buttons(rows[1]).props.disabled, false);
            await act(async () => { gate.resolve(false); await launch; });
            assert.equal(buttons(rows[0]).props.disabled, false);
        } finally { gate.resolve(false); }
    });
});

test('a replacement XT floppy cancels the disk still being read and boots the replacement', async () => {
    const gate = Promise.withResolvers();
    const size = 360 * 1024;
    const runs = [];
    await withManager({preferredMachine: 'i8086', onRun: (cfg, options) =>
        runMachineConfig(cfg, {...options, dispatch: data => { runs.push(data); }})}, async (_root, props) => {
        const select = file => act(() => props('bw-mm-local-xt-floppy').onChange({target: {files: [file]}}));
        const boot = () => props('bw-mm-local-xt-run');
        let launch;
        try {
            select({name: 'old.img', size, arrayBuffer: () => gate.promise});
            act(() => { launch = boot().onClick(); });
            assert.equal(boot().disabled, true);
            assert.notEqual(props('bw-mm-local-xt-floppy').disabled, true);
            select({name: 'new.img', size, arrayBuffer: async () => new Uint8Array(size).fill(0x5a).buffer});
            assert.equal(boot().disabled, false);
            await act(async () => boot().onClick());
            await act(async () => { gate.resolve(new ArrayBuffer(size)); await launch; });
            assert.deepEqual(runs.map(data => data.bytes[0]), [0x5a]);
        } finally { gate.resolve(new ArrayBuffer(size)); }
    });
});

test('xKIM waits for an image in FAT mode but accepts a ROM alone in loose-file mode', async () => {
    await withManager({preferredMachine: 'kim1', onRunKim1Tty() {}}, async (root, props) => {
        const control = label => root.findByProps({'aria-label': label}).props;
        const choose = (label, file) => act(() => control(label).onChange({target: {files: [file]}}));
        const kind = value => act(() => control('xKIM storage type').onChange({target: {value}}));
        choose('xKIM ROM', {size: 8192});
        assert.equal(props('bw-mm-xkim-run').disabled, false);
        kind('fat');
        assert.equal(props('bw-mm-xkim-run').disabled, true);
        choose('xKIM FAT image', {size: 1024});
        assert.equal(props('bw-mm-xkim-run').disabled, false);
        kind('files');
        kind('fat');
        assert.equal(props('bw-mm-xkim-run').disabled, true);
    });
});

test('xKIM storage changes cancel a pending ROM read before it opens the guest', async () => {
    const gate = Promise.withResolvers();
    let launched = 0;
    await withManager({preferredMachine: 'kim1', onRunKim1Tty: session => { launched++; session.dispose(); }},
        async (root, props) => {
            const control = label => root.findByProps({'aria-label': label}).props;
            let pending;
            try {
                act(() => control('xKIM ROM').onChange({target: {files: [{size: 8192, arrayBuffer: () => gate.promise}]}}));
                act(() => { pending = props('bw-mm-xkim-run').onClick(); });
                assert.equal(control('xKIM storage type').disabled, false);
                act(() => control('xKIM storage type').onChange({target: {value: 'fat'}}));
                await act(async () => { gate.resolve(new ArrayBuffer(8192)); await pending; });
                assert.equal(launched, 0);
                assert.equal(props('bw-mm-xkim-run').disabled, true);
                assert.equal(props('bw-mm-status').children, '');
            } finally { gate.resolve(new ArrayBuffer(8192)); }
        });
});

test('Machines opens a wired example from a wrapped Circuit catalog', async t => {
    const MachineManager = await loadManager();
    const id = 'eater6502-vdp-hello';
    t.mock.method(globalThis, 'fetch', async url => {
        assert.equal(url, 'examples/index.json');
        return Response.json({examples: [{id, title: {en: 'VDP Hello'}, files: {circuit: 'board.json', rom: 'hello.bin'}}]});
    });
    const opened = [];
    let renderer;
    await act(async () => {
        renderer = create(React.createElement(MachineManager, {
            store: createMemoryMachineStore(), preferredMachine: 'eater6502', locale: 'en',
            onOpenExample: exampleId => { opened.push(exampleId); }
        }));
    });
    try {
        const row = renderer.root.findByProps({'data-machine-example': id});
        await act(async () => row.findByType('button').props.onClick());
        assert.deepEqual(opened, [id]);
    } finally { renderer.unmount(); }
});

test('dismissing Machines aborts its pending Circuit catalog fetch', async t => {
    const MachineManager = await loadManager();
    const response = Promise.withResolvers();
    let signal;
    t.mock.method(globalThis, 'fetch', (url, options) => {
        assert.equal(url, 'examples/index.json');
        signal = options?.signal;
        return response.promise;
    });
    let renderer;
    await act(async () => {
        renderer = create(React.createElement(MachineManager, {
            store: createMemoryMachineStore(), onOpenExample() {}, onClose: () => renderer.unmount()
        }));
    });
    act(() => renderer.root.findByProps({'data-testid': 'bw-mm-close'}).props.onClick());
    await act(async () => { response.resolve(Response.json([])); });
    assert.equal(signal?.aborted, true);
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
    await act(async () => row.findByProps({'data-testid': 'bw-mm-run'}).props.onClick());
    assert.equal(selected.nativeBlocks, true, 'Run receives the persisted setting');
    renderer.unmount();
});

test('closing Machines during a saved machine download prevents boot', async t => {
    const MachineManager = await loadManager();
    const store = createMemoryMachineStore([config('i8086', 'Saved DOS')]);
    let finish;
    let signal;
    t.mock.method(globalThis, 'fetch', (url, opts) => {
        assert.equal(url, 'disk.img');
        signal = opts?.signal;
        return new Promise(resolve => { finish = () => resolve(new Response(Uint8Array.of(0))); });
    });
    let boots = 0;
    let closes = 0;
    let renderer;
    await act(async () => {
        renderer = create(React.createElement(MachineManager, {
            store, locale: 'en', preferredMachine: 'i8086',
            onRun: (cfg, opts) => runMachineConfig(cfg, {...opts, dispatch: () => { boots++; }}),
            onClose: () => { closes++; }
        }));
    });
    try {
        let launch;
        act(() => { launch = renderer.root.findByProps({'data-testid': 'bw-mm-run'}).props.onClick(); });
        act(() => renderer.root.findByProps({'data-testid': 'bw-mm-close'}).props.onClick());
        await act(async () => { finish(); await launch; });
        assert.equal(boots, 0);
        assert.equal(signal?.aborted, true);
        assert.equal(closes, 1);
    } finally {
        renderer.unmount();
    }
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
    const boot = renderer.root.findByProps({'data-testid': 'bw-mm-local-run'});
    assert.equal(boot.props.disabled, true, 'boot requires a disk selection');
    const disk = {name: 'disk.img', size: 306 * 4 * 17 * 512,
        arrayBuffer: async () => new ArrayBuffer(512)};
    await act(async () => {
        renderer.root.findByProps({'data-testid': 'bw-mm-local-disk'}).props
            .onChange({target: {files: [disk]}});
    });
    assert.equal(boot.props.disabled, false);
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

test('replacing a local DOSBox HDD cancels its pending boot', async () => {
    const MachineManager = await loadManager();
    const firstRead = Promise.withResolvers();
    const secondRead = Promise.withResolvers();
    const readStarted = Promise.withResolvers();
    const diskSize = 4 * 17 * 512;
    const firstBytes = new Uint8Array(diskSize).fill(0x11);
    const secondBytes = new Uint8Array(diskSize).fill(0x22);
    const signals = [];
    const boots = [];
    let closes = 0;
    let renderer;
    let firstLaunch;
    let secondLaunch;
    await act(async () => {
        renderer = create(React.createElement(MachineManager, {
            store: createMemoryMachineStore(), locale: 'en', preferredMachine: 'i80386',
            onRun: (cfg, opts) => {
                signals.push(opts.signal);
                return runMachineConfig(cfg, {...opts, dispatch: detail => { boots.push(detail); }});
            },
            onClose: () => { closes++; }
        }));
    });
    try {
        const get = id => renderer.root.findByProps({'data-testid': id});
        const select = file => act(() => get('bw-mm-local-disk').props.onChange({target: {files: [file]}}));
        const boot = () => get('bw-mm-local-run').props;
        select({
            name: 'first.img', size: diskSize, arrayBuffer() {
                readStarted.resolve();
                return firstRead.promise;
            }
        });
        await act(async () => {
            firstLaunch = boot().onClick();
            await readStarted.promise;
        });
        assert.equal(boot().disabled, true);

        select({name: 'second.img', size: diskSize, arrayBuffer: () => secondRead.promise});
        assert.equal(signals[0].aborted, true);
        assert.equal(boot().disabled, false);
        assert.deepEqual(boots, []);

        act(() => { secondLaunch = boot().onClick(); });
        await act(async () => {
            firstRead.resolve(firstBytes.buffer);
            await firstLaunch;
        });
        assert.equal(signals[1].aborted, false);
        assert.equal(boot().disabled, true, 'the replacement still owns the pending boot');
        assert.deepEqual(boots, []);
        assert.equal(closes, 0);

        await act(async () => {
            secondRead.resolve(secondBytes.buffer);
            await secondLaunch;
        });
        assert.equal(boots.length, 1);
        assert.equal(boots[0].bytes[0], 0x22);
        assert.equal(closes, 1);
    } finally {
        firstRead.resolve(firstBytes.buffer);
        secondRead.resolve(secondBytes.buffer);
        await Promise.all([firstLaunch, secondLaunch]);
        renderer.unmount();
    }
});

test('local DOSBox HDD boot waits for the selected configuration file', async () => {
    const MachineManager = await loadManager();
    const runs = [];
    let renderer;
    await act(async () => {
        renderer = create(React.createElement(MachineManager, {
            store: createMemoryMachineStore(), locale: 'en', preferredMachine: 'i80386',
            onRun: cfg => { runs.push(cfg); }
        }));
    });
    try {
        const get = id => renderer.root.findByProps({'data-testid': id});
        const boot = () => get('bw-mm-local-run').props;
        const config = Promise.withResolvers();
        const disk = {name: 'disk.img', size: 4 * 17 * 512};
        act(() => get('bw-mm-local-disk').props.onChange({target: {files: [disk]}}));
        let reading;
        act(() => {
            reading = get('bw-mm-local-conf').props.onChange({target: {files: [{text: () => config.promise}]}});
        });
        assert.equal(boot().disabled, true);
        await act(async () => boot().onClick());
        assert.deepEqual(runs, []);

        await act(async () => {
            config.resolve('[autoexec]\r@imgmount c disk.img -t hdd -size 512,17,2,2');
            await reading;
        });
        assert.equal(boot().disabled, false);
        await act(async () => boot().onClick());
        assert.deepEqual(runs[0].slots.hdd.geometry, {cylinders: 2, heads: 2, sectors: 17});

        const lateConfig = Promise.withResolvers();
        act(() => {
            reading = get('bw-mm-local-conf').props.onChange({target: {files: [{text: () => lateConfig.promise}]}});
        });
        assert.equal(boot().disabled, true);
        act(() => get('bw-mm-import-text').props.onChange({target: {value: ''}}));
        assert.equal(boot().disabled, false, 'editing the footer supersedes the pending file');
        await act(async () => {
            lateConfig.resolve('[cpu]');
            await reading;
        });
        assert.equal(get('bw-mm-import-text').props.value, '');
    } finally { renderer.unmount(); }
});

test('an unreadable DOSBox configuration blocks raw HDD boot until corrected', async () => {
    const MachineManager = await loadManager();
    const runs = [];
    let renderer;
    await act(async () => {
        renderer = create(React.createElement(MachineManager, {
            store: createMemoryMachineStore(), locale: 'en', preferredMachine: 'i80386',
            onRun: cfg => { runs.push(cfg); }
        }));
    });
    try {
        const get = id => renderer.root.findByProps({'data-testid': id});
        const boot = () => get('bw-mm-local-run').props;
        const importField = () => get('bw-mm-import-text').props;
        const oldConfig = '[autoexec]\nimgmount c disk.img -t hdd -size 512,17,4,1';
        const newConfig = '[autoexec]\nimgmount c disk.img -t hdd -size 512,17,2,2';
        const disk = {name: 'disk.img', size: 4 * 17 * 512};
        const unreadable = {text: async () => { throw new Error('test read failed'); }};
        const select = async file => {
            const target = {files: [file], value: 'dosbox.conf'};
            await act(async () => {
                await get('bw-mm-local-conf').props.onChange({target});
            });
            return target;
        };

        act(() => get('bw-mm-local-disk').props.onChange({target: {files: [disk]}}));
        act(() => importField().onChange({target: {value: oldConfig}}));
        const failedInput = await select(unreadable);
        assert.equal(boot().disabled, true, 'the previous draft must not be used after a failed read');
        assert.equal(failedInput.value, '', 'the same file can be selected again');
        assert.equal(importField().value, oldConfig);
        assert.match(get('bw-mm-status').props.children, /test read failed/);
        await act(async () => boot().onClick());
        assert.deepEqual(runs, []);

        await select({text: async () => newConfig});
        assert.equal(boot().disabled, false);
        await act(async () => boot().onClick());
        assert.deepEqual(runs[0].slots.hdd.geometry, {cylinders: 2, heads: 2, sectors: 17});

        await select(unreadable);
        assert.equal(boot().disabled, true);
        act(() => importField().onChange({target: {value: oldConfig}}));
        assert.equal(boot().disabled, false);
        await act(async () => boot().onClick());
        assert.deepEqual(runs[1].slots.hdd.geometry, {cylinders: 1, heads: 4, sectors: 17});
    } finally { renderer.unmount(); }
});

test('local DOSBox configuration selection requires a real profile header', async () => {
    const MachineManager = await loadManager();
    const runs = [];
    let renderer;
    await act(async () => {
        renderer = create(React.createElement(MachineManager, {
            store: createMemoryMachineStore(), locale: 'en', preferredMachine: 'i80386',
            onRun: cfg => { runs.push(cfg); }
        }));
    });
    try {
        const get = id => renderer.root.findByProps({'data-testid': id});
        const footer = () => get('bw-mm-import-text').props;
        const select = text => act(async () => {
            await get('bw-mm-local-conf').props.onChange({target: {files: [{text: async () => text}]}});
        });
        const draft = '[cpu]';
        act(() => footer().onChange({target: {value: draft}}));
        await select('{"title":"Test [cpu]"}');
        assert.equal(footer().value, draft);
        assert.equal(get('bw-mm-local-run').props.disabled, true);
        assert.match(get('bw-mm-status').props.children, /DOSBox configuration/);

        const profile = '  [AutoExec] ; boot profile\r\nimgmount c disk.img -t hdd -size 512,17,2,2';
        await select(profile);
        assert.equal(footer().value, profile);
        const disk = {name: 'disk.img', size: 4 * 17 * 512};
        act(() => get('bw-mm-local-disk').props.onChange({target: {files: [disk]}}));
        await act(async () => get('bw-mm-local-run').props.onClick());
        assert.deepEqual(runs[0].slots.hdd.geometry, {cylinders: 2, heads: 2, sectors: 17});
    } finally { renderer.unmount(); }
});

test('closing Machines during a local XT floppy read prevents boot', async () => {
    const MachineManager = await loadManager();
    const size = 360 * 1024;
    let finishRead;
    const floppy = {name: 'boot.img', size, arrayBuffer: () => new Promise(resolve => {
        finishRead = () => resolve(new ArrayBuffer(size));
    })};
    const boots = [];
    let closes = 0;
    let renderer;
    await act(async () => {
        renderer = create(React.createElement(MachineManager, {
            store: createMemoryMachineStore(), locale: 'en', preferredMachine: 'i8086',
            onRun: (cfg, opts) => runMachineConfig(cfg, {...opts, dispatch: detail => { boots.push(detail); }}),
            onClose: () => { closes++; }
        }));
    });
    try {
        const input = renderer.root.findByProps({'data-testid': 'bw-mm-local-xt-floppy'});
        act(() => input.props.onChange({target: {files: [floppy]}}));
        const run = renderer.root.findByProps({'data-testid': 'bw-mm-local-xt-run'});
        let launch;
        act(() => { launch = run.props.onClick(); });
        act(() => renderer.root.findByProps({'data-testid': 'bw-mm-close'}).props.onClick());
        await act(async () => { finishRead(); await launch; });
        assert.equal(boots.length, 0);
        assert.equal(closes, 1);

        await act(async () => {
            launch = run.props.onClick();
            finishRead();
            await launch;
        });
        assert.equal(boots.length, 1);
        assert.equal(boots[0].slotId, 'floppy');
        assert.deepEqual(boots[0].geometry, {cylinders: 40, heads: 2, sectors: 9, bytesPerSector: 512});
        assert.equal(closes, 2);
    } finally {
        renderer.unmount();
    }
});

// Local media reads check the full declared extent before boot. Touch just the
// marker byte of each zero-initialized image, including the type-1 hard disk.
const mediaBuffer = (size, marker) => {
    const bytes = new Uint8Array(size);
    bytes[0] = marker;
    return bytes.buffer;
};
const mediaFile = (name, size, marker) => ({name, size, arrayBuffer: async () => mediaBuffer(size, marker)});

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
        floppy: mediaFile('boot.img', 80 * 2 * 15 * 512, 1),
        hdd: mediaFile('disk.img', 306 * 4 * 17 * 512, 2),
        bios: mediaFile('bios.rom', 65536, 3),
        vgaRom: mediaFile('vga.rom', 38400, 4)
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
        assert.equal(fetched.bytes.byteLength, files[slot === 'vga-rom' ? 'vgaRom' : slot].size);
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

test('closing Machines during a FreeDOS 386 disk read skips the remaining media', async () => {
    const MachineManager = await loadManager();
    let finishDisk;
    let biosReads = 0;
    let boots = 0;
    let closes = 0;
    const disk = {name: 'disk.img', size: 306 * 4 * 17 * 512, arrayBuffer: () => new Promise(resolve => {
        finishDisk = () => resolve(new ArrayBuffer(disk.size));
    })};
    const bios = {name: 'bios.rom', size: 65536, arrayBuffer: async () => {
        biosReads++;
        return new ArrayBuffer(65536);
    }};
    let renderer;
    await act(async () => {
        renderer = create(React.createElement(MachineManager, {
            store: createMemoryMachineStore(), preferredMachine: 'i80386', locale: 'en',
            onRun: () => { boots++; }, onClose: () => { closes++; }
        }));
    });
    try {
        act(() => {
            for (const [slot, file] of [['hdd', disk], ['bios', bios]]) {
                renderer.root.findByProps({'data-testid': `bw-mm-free386-${slot}`}).props
                    .onChange({target: {files: [file]}});
            }
        });
        let launch;
        act(() => { launch = renderer.root.findByProps({'data-testid': 'bw-mm-free386-run'}).props.onClick(); });
        act(() => renderer.root.findByProps({'data-testid': 'bw-mm-close'}).props.onClick());
        await act(async () => { finishDisk(); await launch; });
        assert.equal(biosReads, 0);
        assert.equal(boots, 0);
        assert.equal(closes, 1);
    } finally {
        renderer.unmount();
    }
});

for (const source of ['local disk read', 'hosted floppy download']) {
    test(`replacing FreeDOS VGA media cancels the pending ${source}`, async t => {
        const MachineManager = await loadManager();
        const previousRead = Promise.withResolvers();
        const replacementRead = Promise.withResolvers();
        const diskSize = 306 * 4 * 17 * 512;
        const hosted = source === 'hosted floppy download';
        const previous = hosted ? new Response(null, {status: 404}) : mediaBuffer(diskSize, 0x11);
        const replacement = mediaBuffer(diskSize, 0x22);
        let downloadSignal;
        if (hosted) {
            t.mock.method(globalThis, 'fetch', (url, opts) => {
                downloadSignal = opts.signal;
                return previousRead.promise;
            });
        }
        let biosReads = 0;
        let closes = 0;
        let renderer;
        let previousLaunch;
        let replacementLaunch;
        const boots = [];
        await act(async () => {
            renderer = create(React.createElement(MachineManager, {
                store: createMemoryMachineStore(), preferredMachine: 'i80386', locale: 'en',
                onRun: async (cfg, opts) => {
                    const {bytes} = await opts.fetcher(cfg.slots.hdd);
                    boots.push({title: cfg.title, firstByte: bytes[0]});
                },
                onClose: () => { closes++; }
            }));
        });
        try {
            const get = id => renderer.root.findByProps({'data-testid': id});
            const select = (slot, file) => act(() => get(`bw-mm-free386-${slot}`).props.onChange({target: {files: [file]}}));
            const boot = () => get('bw-mm-free386-run').props;
            select('bios', {
                name: 'bios.rom', size: 65536, arrayBuffer: async () => {
                    biosReads++;
                    return new ArrayBuffer(65536);
                }
            });
            if (!hosted) {
                select('hdd', {name: 'previous.img', size: diskSize, arrayBuffer: () => previousRead.promise});
            }
            act(() => { previousLaunch = boot().onClick(); });
            assert.equal(boot().disabled, true);

            select('hdd', {name: 'replacement.img', size: diskSize, arrayBuffer: () => replacementRead.promise});
            assert.equal(boot().disabled, false);
            assert.equal(get('bw-mm-status').props.children, '');
            if (hosted) assert.equal(downloadSignal?.aborted, true);

            act(() => { replacementLaunch = boot().onClick(); });
            await act(async () => { previousRead.resolve(previous); await previousLaunch; });
            assert.equal(biosReads, 0, 'the obsolete boot stops before the ROM read');
            assert.equal(boot().disabled, true, 'the replacement still owns the pending boot');
            assert.deepEqual(boots, []);
            assert.equal(closes, 0);

            await act(async () => {
                replacementRead.resolve(replacement);
                await replacementLaunch;
            });
            assert.equal(biosReads, 1);
            assert.deepEqual(boots, [{title: 'replacement.img', firstByte: 0x22}]);
            assert.equal(closes, 1);
        } finally {
            previousRead.resolve(previous);
            replacementRead.resolve(replacement);
            await Promise.all([previousLaunch, replacementLaunch]);
            renderer.unmount();
        }
    });
}

test('FreeDOS VGA with no selected disk attempts only the pinned AT floppy', async t => {
    const MachineManager = await loadManager();
    const fetch = t.mock.method(globalThis, 'fetch', async () => new Response(null, {status: 404}));
    let renderer;
    await act(async () => {
        renderer = create(React.createElement(MachineManager, {
            store: createMemoryMachineStore(), onRun: assert.fail, onClose: assert.fail
        }));
    });
    const boot = renderer.root.findByProps({'data-testid': 'bw-mm-free386-run'});
    assert.equal(boot.props.disabled, false);
    await act(async () => { await boot.props.onClick(); });
    assert.equal(fetch.mock.callCount(), 1);
    assert.match(fetch.mock.calls[0].arguments[0], /[0-9a-f]{40}\/projects\/dos-guest-media\/freedos-1200\.img$/);
    assert.match(renderer.root.findByProps({'data-testid': 'bw-mm-status'}).props.children, /HTTP 404/);
    renderer.unmount();
});

test('closing Machines after a wired lesson downloads cancels its Circuit handoff', async t => {
    const MachineManager = await loadManager();
    const rom = await readFile(new URL('../overlay/scratch-gui/static/roms/z80-acia-echo.bin', import.meta.url));
    t.mock.method(globalThis, 'fetch', async url => {
        if (url === 'examples/index.json') return Response.json([]);
        assert.equal(url, 'static/roms/z80-acia-echo.bin');
        return new Response(rom);
    });
    const handoff = Promise.withResolvers();
    const finish = Promise.withResolvers();
    let boots = 0;
    let closes = 0;
    let renderer;
    await act(async () => {
        renderer = create(React.createElement(MachineManager, {
            store: createMemoryMachineStore(), preferredMachine: 'z80', locale: 'en',
            onOpenExample: async (example, _codeOnly, options) => {
                handoff.resolve({example, options});
                await finish.promise;
                if (options.isCurrent?.() === false) return false;
                boots++;
                return true;
            },
            onClose: () => { closes++; }
        }));
    });
    try {
        const row = renderer.root.findByProps({'data-lesson-id': 'lesson-z80-acia-echo'});
        let launch;
        act(() => { launch = row.findByProps({'data-testid': 'bw-mm-lesson-wired'}).props.onClick(); });
        const {example, options} = await handoff.promise;
        assert.equal(example, 'z80-bench');
        act(() => renderer.root.findByProps({'data-testid': 'bw-mm-close'}).props.onClick());
        await act(async () => { finish.resolve(); await launch; });
        assert.equal(boots, 0);
        assert.equal(closes, 1);
        assert.equal(options.signal?.aborted, true);
    } finally { renderer.unmount(); }
});

test('closing Machines during a wired lesson download leaves the circuit alone', async t => {
    const MachineManager = await loadManager();
    const rom = await readFile(new URL('../overlay/scratch-gui/static/roms/z80-acia-echo.bin', import.meta.url));
    let finishDownload;
    let signal;
    t.mock.method(globalThis, 'fetch', (url, opts) => {
        if (url === 'examples/index.json') return Promise.resolve(Response.json({examples: []}));
        assert.equal(url, 'static/roms/z80-acia-echo.bin');
        signal = opts?.signal;
        return new Promise(resolve => { finishDownload = () => resolve(new Response(rom)); });
    });
    const opened = [];
    let closes = 0;
    let renderer;
    await act(async () => {
        renderer = create(React.createElement(MachineManager, {
            store: createMemoryMachineStore(), preferredMachine: 'z80', locale: 'en',
            onOpenExample: (...args) => { opened.push(args); }, onClose: () => { closes++; }
        }));
    });
    try {
        const row = renderer.root.findByProps({'data-lesson-id': 'lesson-z80-acia-echo'});
        const button = row.findByProps({'data-testid': 'bw-mm-lesson-wired'});
        let launch;
        act(() => { launch = button.props.onClick(); });
        act(() => renderer.root.findByProps({'data-testid': 'bw-mm-close'}).props.onClick());
        await act(async () => { finishDownload(); await launch; });
        assert.equal(opened.length, 0);
        assert.equal(closes, 1);
        assert.equal(signal?.aborted, true);

        await act(async () => {
            launch = button.props.onClick();
            finishDownload();
            await launch;
        });
        assert.equal(opened.length, 1);
        assert.equal(opened[0][0], 'z80-bench');
        assert.deepEqual(opened[0][2].circuitFirmware.bytes, new Uint8Array(rom));
        assert.equal(closes, 2);
    } finally {
        renderer.unmount();
    }
});

test('closing Machines cancels a library guest’s manifest and source downloads', async t => {
    const MachineManager = await loadManager();
    const pending = [];
    t.mock.method(globalThis, 'fetch', (url, opts) => {
        const path = String(url);
        const response = path.endsWith('/brickwright-media.json')
            ? Response.json({machine: 'z80', license: 'BSD-2-Clause', slots: {com: 'sieve.com'}})
            : new Response('int main(void) { return 0; }');
        return new Promise(resolve => {
            pending.push({path, signal: opts?.signal, finish: () => resolve(response)});
        });
    });
    const runs = [];
    let renderer;
    await act(async () => {
        renderer = create(React.createElement(MachineManager, {
            store: createMemoryMachineStore(), preferredMachine: 'z80', locale: 'en',
            onRun: (config, opts) => { runs.push({config, opts}); }, onClose() {}
        }));
    });
    try {
        const row = renderer.root.findByProps({'data-machine-media': 'cpm-software'});
        const run = row.findAllByType('button').find(button => button.props.children === 'Run');
        let launch;
        act(() => { launch = run.props.onClick(); });
        // The whole pinned path: the cpm-software manifest, then its source.
        assert.equal(pending.length, 2);
        assert.match(pending[0].path, /^https:\/\/raw\.githubusercontent\.com\/CrispStrobe\/brickwright-media-lab\/[a-f0-9]{40}\/projects\/cpm-software\/brickwright-media\.json$/);
        assert.match(pending[1].path, /^https:\/\/raw\.githubusercontent\.com\/CrispStrobe\/brickwright-media-lab\/[a-f0-9]{40}\/projects\/cpm-software\/src\/sieve\.c$/);
        act(() => renderer.root.findByProps({'data-testid': 'bw-mm-close'}).props.onClick());
        await act(async () => {
            pending.forEach(request => request.finish());
            await launch;
        });
        assert.equal(runs.length, 0);
        assert.ok(pending.every(request => request.signal?.aborted));

        pending.length = 0;
        await act(async () => {
            launch = run.props.onClick();
            pending.forEach(request => request.finish());
            await launch;
        });
        assert.equal(runs.length, 1);
        assert.equal(runs[0].config.machine, 'z80');
        assert.equal(runs[0].opts.code.text, 'int main(void) { return 0; }');
        assert.equal(runs[0].opts.signal.aborted, false);
    } finally {
        renderer.unmount();
    }
});

test('closing Machines cancels both stages of a wired library download', async t => {
    const MachineManager = await loadManager();
    const manifests = [];
    const roms = [];
    let holdRom = false;
    t.mock.method(globalThis, 'fetch', (url, opts) => {
        const path = String(url);
        if (path === 'examples/index.json') return Promise.resolve(Response.json({examples: []}));
        if (path.endsWith('/brickwright-media.json')) {
            return new Promise(resolve => {
                manifests.push({signal: opts?.signal, finish: () => resolve(Response.json({
                    machine: 'eater6502', license: 'LicenseRef-Public-Domain', slots: {rom: 'tali.bin'}
                }))});
            });
        }
        assert.match(path, /\/tali-forth-65c02\/tali\.bin$/);
        const response = new Response(null, {status: 404});
        if (!holdRom) {
            roms.push({signal: opts?.signal});
            return Promise.resolve(response);
        }
        return new Promise(resolve => {
            roms.push({signal: opts?.signal, finish: () => resolve(response)});
        });
    });
    let opens = 0;
    let renderer;
    await act(async () => {
        renderer = create(React.createElement(MachineManager, {
            store: createMemoryMachineStore(), preferredMachine: 'eater6502', locale: 'en',
            onOpenExample: () => { opens++; }, onClose() {}
        }));
    });
    try {
        const row = renderer.root.findByProps({'data-machine-media': 'tali-forth-65c02'});
        const run = row.findByProps({'data-testid': 'bw-mm-media-wired'});
        const close = renderer.root.findByProps({'data-testid': 'bw-mm-close'});
        let launch;
        act(() => { launch = run.props.onClick(); });
        act(() => close.props.onClick());
        await act(async () => { manifests[0].finish(); await launch; });
        assert.equal(roms.length, 0, 'a late manifest must not start a ROM download');
        assert.equal(manifests[0].signal?.aborted, true);

        holdRom = true;
        act(() => { launch = run.props.onClick(); });
        await act(async () => { manifests[1].finish(); });
        assert.equal(roms.length, 1);
        assert.equal(roms[0].signal, manifests[1].signal);
        act(() => close.props.onClick());
        await act(async () => { roms[0].finish(); await launch; });
        assert.equal(roms[0].signal?.aborted, true);
        assert.equal(opens, 0);
        assert.doesNotMatch(renderer.root.findByProps({'data-testid': 'bw-mm-status'}).props.children, /HTTP 404/);
    } finally {
        renderer.unmount();
    }
});

test('Machines validates the selected CP/M-65 disk before opening the ASM worksheet', async () => {
    const MachineManager = await loadManager();
    let opened = false;
    let renderer;
    await act(async () => {
        renderer = create(React.createElement(MachineManager, {
            store: createMemoryMachineStore(), locale: 'en', preferredMachine: 'kim1',
            onRunKim1Tty() {},
            onOpenKim1Code: () => { opened = true; }
        }));
    });
    try {
        const row = renderer.root.findByProps({'data-testid': 'bw-mm-kim1-cpm65'});
        act(() => row.findByProps({'data-testid': 'bw-mm-item-info'}).props.onClick());
        const select = (label, file) => act(() =>
            row.findByProps({'aria-label': label}).props.onChange({target: {files: [file]}}));
        select('CP/M-65 ZIP', new Blob(['x']));
        select('Saved CP/M-65 disk (.img)', new Blob(['wrong disk size']));
        await act(async () => row.findByProps({'data-testid': 'bw-cpm65-open-code'}).props.onClick());
        assert.equal(opened, false);
        assert.match(renderer.root.findByProps({'data-testid': 'bw-mm-status'}).props.children,
            /correct size for this drive/);
    } finally { renderer.unmount(); }
});

test('closing Machines cancels both KIM-1 tape and disk image requests', async t => {
    const MachineManager = await loadManager();
    const pending = [];
    t.mock.method(globalThis, 'fetch', (url, opts) => {
        if (url === 'examples/index.json') return Promise.resolve(Response.json({examples: []}));
        return new Promise(resolve => {
            pending.push({url, signal: opts?.signal, finish: () => resolve(new Response(null, {status: 404}))});
        });
    });
    let opens = 0;
    let renderer;
    await act(async () => {
        renderer = create(React.createElement(MachineManager, {
            store: createMemoryMachineStore(), preferredMachine: 'kim1', locale: 'en',
            onOpenExample: () => { opens++; }, onClose() {}
        }));
    });
    try {
        const row = renderer.root.findByProps({'data-machine-media': 'kim1-expansion-demos/sd-read'});
        const run = row.findAllByType('button').find(button => button.props.children === 'Run');
        let launch;
        act(() => { launch = run.props.onClick(); });
        assert.equal(pending.length, 2);
        assert.match(pending[0].url, /\/sd-read\.ptp$/);
        assert.match(pending[1].url, /\.img$/);
        act(() => renderer.root.findByProps({'data-testid': 'bw-mm-close'}).props.onClick());
        await act(async () => {
            pending.forEach(request => request.finish());
            await launch;
        });
        assert.equal(pending[0].signal, pending[1].signal);
        assert.equal(pending[0].signal?.aborted, true);
        assert.equal(opens, 0);
        assert.doesNotMatch(renderer.root.findByProps({'data-testid': 'bw-mm-status'}).props.children, /HTTP 404/);
    } finally {
        renderer.unmount();
    }
});

test('closing Machines cancels both ACE KIM firmware downloads', async t => {
    const MachineManager = await loadManager();
    const downloads = [];
    t.mock.method(globalThis, 'fetch', (url, opts) => new Promise(resolve => {
        downloads.push({url, signal: opts?.signal, finish: () => resolve(new Response(null, {status: 404}))});
    }));
    let runs = 0;
    let renderer;
    await act(async () => {
        renderer = create(React.createElement(MachineManager, {
            store: createMemoryMachineStore(), preferredMachine: 'kim1', locale: 'en',
            onRunAceKim: () => { runs++; }, onClose() {}
        }));
    });
    try {
        const row = renderer.root.findByProps({'data-machine-media': 'ace-kim'});
        const run = row.findAllByType('button').find(button => button.props.children === 'Run');
        let launch;
        act(() => { launch = run.props.onClick(); });
        // The whole pinned path: the ACE KIM BIOS, then the monitor ROM.
        assert.equal(downloads.length, 2);
        assert.match(downloads[0].url, /^https:\/\/raw\.githubusercontent\.com\/CrispStrobe\/brickwright-media-lab\/[a-f0-9]{40}\/projects\/ace-kim\/bios\.rom$/);
        assert.match(downloads[1].url, /^https:\/\/raw\.githubusercontent\.com\/CrispStrobe\/brickwright-media-lab\/[a-f0-9]{40}\/projects\/ace-kim\/kc-monitor\.rom$/);
        act(() => renderer.root.findByProps({'data-testid': 'bw-mm-close'}).props.onClick());
        await act(async () => {
            downloads.forEach(download => download.finish());
            await launch;
        });
        assert.ok(downloads.every(({signal}) => signal?.aborted));
        assert.equal(runs, 0);
        assert.doesNotMatch(renderer.root.findByProps({'data-testid': 'bw-mm-status'}).props.children, /HTTP 404/);
    } finally {
        renderer.unmount();
    }
});

test('closing Machines during the xKIM ROM read skips the remaining local files', async () => {
    const MachineManager = await loadManager();
    let finishRom;
    let fileReads = 0;
    let runs = 0;
    const rom = {size: 8192, arrayBuffer: () => new Promise(resolve => {
        finishRom = () => resolve(new ArrayBuffer(8192));
    })};
    const file = {name: 'HELLO.TXT', size: 1, arrayBuffer: async () => {
        fileReads++;
        return Uint8Array.of(65).buffer;
    }};
    let renderer;
    await act(async () => {
        renderer = create(React.createElement(MachineManager, {
            store: createMemoryMachineStore(), preferredMachine: 'kim1', locale: 'en',
            onRunKim1Tty: () => { runs++; }, onClose() {}
        }));
    });
    try {
        const row = renderer.root.findByProps({'data-testid': 'bw-mm-xkim'});
        act(() => {
            row.findByProps({'aria-label': 'xKIM ROM'}).props.onChange({target: {files: [rom]}});
            row.findByProps({'aria-label': 'xKIM Corsham files'}).props.onChange({target: {files: [file]}});
        });
        const run = row.findAllByType('button').find(button => button.props.children === 'Run');
        let launch;
        act(() => { launch = run.props.onClick(); });
        act(() => renderer.root.findByProps({'data-testid': 'bw-mm-close'}).props.onClick());
        await act(async () => { finishRom(); await launch; });
        assert.equal(fileReads, 0);
        assert.equal(runs, 0);
        assert.doesNotMatch(renderer.root.findByProps({'data-testid': 'bw-mm-status'}).props.children, /aborted/i);
    } finally {
        renderer.unmount();
    }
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
    const floppy = mediaFile('boot.img', 80 * 2 * 15 * 512, 1);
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

test('Machines imports JSON titles containing DOSBox section names verbatim', async () => {
    const MachineManager = await loadManager();
    const store = createMemoryMachineStore();
    let renderer;
    await act(async () => {
        renderer = create(React.createElement(MachineManager, {store, locale: 'en'}));
    });
    try {
        const get = id => renderer.root.findByProps({'data-testid': id});
        const title = 'Board with [cpu] notes';
        const manifest = JSON.stringify({title, machine: 'z80', slots: {rom: 'hello.rom'}});
        act(() => get('bw-mm-import-text').props.onChange({target: {value: manifest}}));
        await act(async () => get('bw-mm-import').props.onClick());
        const [machine] = await store.list();
        assert.equal(machine?.title, title);
        assert.equal(machine?.machine, 'z80');
        assert.equal(machine?.slots.rom.url, 'hello.rom');
    } finally { renderer.unmount(); }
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

for (const action of ['close', 'edit']) {
    test(`an HTTPS import is discarded after a Machines ${action}`, async t => {
        const MachineManager = await loadManager();
        const store = createMemoryMachineStore();
        let finish;
        let signal;
        t.mock.method(globalThis, 'fetch', (_url, options) => {
            signal = options.signal;
            return new Promise(resolve => {
                finish = () => resolve(Response.json({machine: 'z80', slots: {rom: 'hello.rom'}}));
            });
        });
        let renderer;
        await act(async () => {
            renderer = create(React.createElement(MachineManager, {store, locale: 'en', onClose() {}}));
        });
        try {
            const input = renderer.root.findByProps({'data-testid': 'bw-mm-import-text'});
            const edit = value => act(() => input.props.onChange({target: {value}}));
            edit('https://example.test/brickwright-media.json');
            let pending;
            act(() => { pending = renderer.root.findByProps({'data-testid': 'bw-mm-import'}).props.onClick(); });
            if (action === 'close') act(() => renderer.root.findByProps({'data-testid': 'bw-mm-close'}).props.onClick());
            else edit('{"title":"Another machine"}');
            await act(async () => { finish(); await pending; });
            assert.equal((await store.list()).length, 0);
            assert.equal(signal?.aborted, true);
            if (action === 'edit') assert.equal(input.props.value, '{"title":"Another machine"}');
        } finally {
            renderer.unmount();
        }
    });
}

for (const source of ['export', 'config file']) {
    test(`a delayed Machines ${source} keeps newer text in the import field`, async () => {
        const MachineManager = await loadManager();
        let finish;
        const delayed = value => new Promise(resolve => {
            finish = () => resolve(value);
        });
        const store = {...createMemoryMachineStore(), export: () => delayed([])};
        let renderer;
        await act(async () => {
            renderer = create(React.createElement(MachineManager, {store, locale: 'en', preferredMachine: 'i80386'}));
        });
        try {
            const input = renderer.root.findByProps({'data-testid': 'bw-mm-import-text'});
            const start = () => {
                if (source === 'export') {
                    const button = renderer.root.findAllByType('button').find(node => node.props.children === 'Export all');
                    return button.props.onClick();
                }
                const chooser = renderer.root.findByProps({'data-testid': 'bw-mm-local-conf'});
                const config = {text: () => delayed('[dosbox]')};
                return chooser.props.onChange({target: {files: [config]}});
            };
            let pending;
            act(() => { pending = start(); });
            act(() => input.props.onChange({target: {value: 'Keep my edits'}}));
            await act(async () => { finish(); await pending; });
            assert.equal(input.props.value, 'Keep my edits');

            await act(async () => {
                pending = start();
                finish();
                await pending;
            });
            assert.equal(input.props.value, source === 'export' ? '[]' : '[dosbox]');
        } finally {
            renderer.unmount();
        }
    });
}

for (const outcome of ['success', 'failure']) {
    test(`an older machine-list ${outcome} leaves the newer import visible`, async () => {
        const MachineManager = await loadManager();
        const memory = createMemoryMachineStore();
        let settleInitial;
        const initial = new Promise((resolve, reject) => {
            settleInitial = () => outcome === 'success' ? resolve([]) : reject(new Error('Old read failed'));
        });
        let reads = 0;
        const store = {...memory, list: () => reads++ === 0 ? initial : memory.list()};
        let renderer;
        await act(async () => {
            renderer = create(React.createElement(MachineManager, {store, locale: 'en', preferredMachine: 'z80'}));
        });
        try {
            const text = JSON.stringify({title: 'Imported Z80', machine: 'z80', slots: {rom: 'hello.rom'}});
            act(() => renderer.root.findByProps({'data-testid': 'bw-mm-import-text'}).props.onChange({target: {value: text}}));
            await act(async () => renderer.root.findByProps({'data-testid': 'bw-mm-import'}).props.onClick());
            const savedRows = () => renderer.root.findAllByProps({'data-testid': 'bw-mm-row'}).length;
            assert.equal(savedRows(), 1);
            await act(async () => { settleInitial(); });
            assert.equal(savedRows(), 1);
            assert.equal(renderer.root.findByProps({'data-testid': 'bw-mm-status'}).props.children, 'Imported.');
        } finally {
            renderer.unmount();
        }
    });
}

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
    await act(async () => renderer.root.findByProps({'aria-label': 'Machine type'}).props.onChange({target: {value: 'i80386'}}));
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
        const manifest = {
            title: 'zForth', machine: 'z80', slots: {com: 'FORTH.COM'}, license: 'MIT',
            program: {kind: 'cpm'}, mount: {'PROG.FTH': 'samples/demo.fth'}
        };
        globalThis.fetch = async url => {
            assert.match(String(url), /\/brickwright-media-lab\/[a-f0-9]{40}\/projects\/forth-cpm\/brickwright-media\.json$/);
            return {ok: true, json: async () => manifest};
        };
        const config = await openLibraryMedia(item);
        assert.equal(config.machine, 'z80');
        assert.match(config.slots.cpmsys.url, /\/forth-cpm\/FORTH\.COM$/);
        assert.equal(config.slots.cpmsys.sha256, item.cpmForth.comSha256);
        assert.equal(config.provenance.cpmMount['PROG.FTH'].sha256, item.cpmForth.sourceSha256);
        manifest.machine = 'i8086';
        await assert.rejects(openLibraryMedia(item), /reviewed catalog/);
        manifest.machine = 'z80';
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

test('Machines search preserves the selected execution path', async t => {
    const MachineManager = await loadManager();
    const id = 'i8086-blink';
    t.mock.method(globalThis, 'fetch', async () => Response.json([
        {id, title: {en: 'Wired Blink'}, files: {circuit: 'blink.json'}}
    ]));
    let renderer;
    await act(async () => {
        renderer = create(React.createElement(MachineManager, {
            store: createMemoryMachineStore(), locale: 'en', preferredMachine: 'i8086',
            onOpenExample: assert.fail, onRun: assert.fail
        }));
    });
    try {
        const path = () => renderer.root.findByProps({'data-testid': 'bw-mm-path-i8086'});
        const choose = value => act(() => path().props.onChange({target: {value}}));
        const search = value => act(() => renderer.root.findByProps({type: 'search'}).props.onChange({target: {value}}));
        const graphics = () => renderer.root.findAllByProps({'data-testid': 'bw-mm-8086-graphics'}).length;
        const wired = () => renderer.root.findAllByProps({'data-machine-example': id}).length;

        choose('circuit');
        search('Graphics test');
        assert.equal(graphics(), 0, 'a search must not restore the unselected functional route');
        assert.equal(path().props.value, 'circuit');
        assert.equal(renderer.root.findAllByProps({children: 'No matching entries for this path.'}).length, 1);

        choose('functional');
        assert.equal(graphics(), 1);
        search('Wired Blink');
        assert.equal(wired(), 0, 'a search must not restore the unselected wired route');
        assert.equal(path().props.value, 'functional');

        choose('');
        assert.equal(wired(), 1);
        search('');
        assert.equal(graphics(), 1);
        assert.equal(wired(), 1);
    } finally { renderer.unmount(); }
});

test('Machines launches the selected 8086 graphics ROM with its matching display', async () => {
    const MachineManager = await loadManager();
    let launch;
    let renderer;
    await act(async () => {
        renderer = create(React.createElement(MachineManager, {
            store: createMemoryMachineStore([]), locale: 'en', preferredMachine: 'i8086',
            onRun: (config, options) => { launch = {config, options}; }, onClose() {}
        }));
    });
    try {
        const selector = renderer.root.findByProps({'data-testid': 'bw-mm-8086-graphics'});
        act(() => selector.props.onChange({target: {value: 'ega-demo'}}));
        assert.equal(selector.props.value, 'ega-demo');
        await act(async () => {
            await renderer.root.findByProps({'data-testid': 'bw-mm-8086-ega-demo'}).props.onClick();
        });
        assert.equal(launch.config.machine, 'i8086');
        assert.equal(launch.config.executionMode, 'functional');
        assert.equal(launch.config.slots.rom.url, 'static/roms/i8086-ega-demo.bin');
        assert.deepEqual(launch.config.bootOrder, ['rom']);
        assert.equal(launch.options.i8086RomProfile, 'egademo');
    } finally {
        renderer.unmount();
    }
});

test('Machines searches individual local 386 media rows and keeps the selected ZIP', async () => {
    const MachineManager = await loadManager();
    let renderer;
    await act(async () => {
        renderer = create(React.createElement(MachineManager, {
            store: createMemoryMachineStore(), locale: 'en', preferredMachine: 'i80386',
            onRun: assert.fail
        }));
    });
    try {
        const get = id => renderer.root.findByProps({'data-testid': id});
        const isVisible = node => {
            for (let ancestor = node; ancestor; ancestor = ancestor.parent) {
                if (ancestor.props.hidden) return false;
            }
            return true;
        };
        const ids = ['bw-mm-local-run', 'bw-mm-dos-package-run', 'bw-mm-free386-run'];
        const search = value => act(() => renderer.root.findByProps({type: 'search'}).props.onChange({target: {value}}));
        const visibleActions = () => ids.filter(id => isVisible(get(id)));
        assert.deepEqual(visibleActions(), ids);

        const zipInput = get('bw-mm-dos-package');
        act(() => zipInput.props.onChange({target: {files: [new File(['test'], 'dos.zip')]}}));
        search('DOS package');
        assert.deepEqual(visibleActions(), [ids[1]]);
        search('DOSBox HDD');
        assert.deepEqual(visibleActions(), [ids[0]]);
        search('FreeDOS VGA');
        assert.deepEqual(visibleActions(), [ids[2]]);
        search('Local 386 media');
        assert.deepEqual(visibleActions(), ids);
        assert.equal(get('bw-mm-dos-package'), zipInput, 'filtering leaves the file input mounted');
        assert.equal(get('bw-mm-dos-package-run').props.disabled, false);
    } finally { renderer.unmount(); }
});

test('MINIX native C exposes its local image picker and rejects an invalid disk without switching machines', async () => {
    const MachineManager = await loadManager();
    let renderer;
    await act(async () => {
        renderer = create(React.createElement(MachineManager, {
            store: createMemoryMachineStore([]), locale: 'en', preferredMachine: 'i80386',
            onRun: assert.fail, onClose: assert.fail
        }));
    });
    try {
        const row = renderer.root.findByProps({'data-machine-media': 'minix-native-cc'});
        const run = () => row.findAllByType('button').find(button => button.props.children === 'Run');
        const picker = row.findByProps({'data-testid': 'bw-mm-freedos-guest-package'});
        assert.equal(picker.props.accept, '.gz,.img');
        assert.equal(run().props.disabled, true);
        act(() => picker.props.onChange({target: {files: [new Blob([Uint8Array.of(1)])]}}));
        assert.equal(run().props.disabled, false);
        await act(async () => run().props.onClick());
        assert.match(JSON.stringify(renderer.toJSON()), /Choose the original MINIX/);
    } finally {
        renderer.unmount();
    }
});

test('unmounting Machines cancels a saved boot and discards late state updates', async t => {
    const MachineManager = await loadManager();
    const completion = Promise.withResolvers();
    const errors = t.mock.method(console, 'error', () => {});
    const store = createMemoryMachineStore([config('i8086', 'Saved DOS')]);
    let signal;
    let renderer;
    await act(async () => {
        renderer = create(React.createElement(MachineManager, {
            store, locale: 'en', preferredMachine: 'i8086',
            onRun: (_config, options) => {
                signal = options.signal;
                return completion.promise;
            },
            onClose: assert.fail
        }));
    });
    let pending;
    act(() => { pending = renderer.root.findByProps({'data-testid': 'bw-mm-run'}).props.onClick(); });
    await act(async () => renderer.unmount());
    assert.equal(signal.aborted, true);
    await act(async () => { completion.resolve(true); await pending; });
    assert.equal(errors.mock.callCount(), 0, 'React received a state update after unmount');
});

for (const outcome of ['success', 'failure', 'cancelled']) {
    test(`dismissing Machines discards a late circuit-open ${outcome}`, async t => {
        const MachineManager = await loadManager();
        const completion = Promise.withResolvers();
        const errors = t.mock.method(console, 'error', () => {});
        const store = createMemoryMachineStore();
        let closes = 0;
        let renderer;
        await act(async () => {
            renderer = create(React.createElement(MachineManager, {
                store, locale: 'en', preferredMachine: 'eater6502',
                wiredPresets: [{id: 'wired-demo', title: 'Wired demo', run: () => completion.promise}],
                onClose: () => { closes++; renderer.unmount(); }
            }));
        });
        let pending;
        const run = renderer.root.findByProps({'data-testid': 'bw-mm-wired-wired-demo'});
        act(() => { pending = run.props.onClick(); });
        await act(async () => renderer.root.findByProps({'data-testid': 'bw-mm-close'}).props.onClick());
        await act(async () => {
            if (outcome === 'failure') completion.reject(new Error('late failure'));
            else completion.resolve(outcome === 'cancelled' ? {mode: 'cancelled'} : true);
            await pending;
        });
        assert.equal(closes, 1, 'a stale result cannot dismiss another view');
        assert.equal(errors.mock.callCount(), 0, 'React received a state update after dismissal');
    });
}

test('a cancelled circuit-open leaves Machines available for another run', async t => {
    const MachineManager = await loadManager();
    const errors = t.mock.method(console, 'error', () => {});
    const store = createMemoryMachineStore();
    let result = {mode: 'cancelled'};
    let closes = 0;
    let renderer;
    await act(async () => {
        renderer = create(React.createElement(MachineManager, {
            store, locale: 'en', preferredMachine: 'eater6502',
            wiredPresets: [{id: 'wired-demo', title: 'Wired demo', run: () => result}],
            onClose: () => { closes++; renderer.unmount(); }
        }));
    });
    const button = () => renderer.root.findByProps({'data-testid': 'bw-mm-wired-wired-demo'});
    await act(async () => button().props.onClick());
    assert.equal(closes, 0);
    assert.equal(button().props.disabled, false);
    result = true;
    await act(async () => button().props.onClick());
    assert.equal(closes, 1);
    assert.equal(errors.mock.callCount(), 0, 'successful dismissal should end state updates');
});

test('Machines lists the offline player under CHIP-8 and cancels its download on close', async t => {
    const MachineManager = await loadManager();
    const store = createMemoryMachineStore([]);
    let finish;
    let signal;
    let closes = 0;
    let renderer;
    const fetch = t.mock.method(globalThis, 'fetch', (url, opts) => {
        assert.match(url, /\/brickwright-media-lab\/[a-f0-9]{40}\/projects\/chip8-octo\/pulse-panel\.html$/);
        signal = opts.signal;
        return new Promise(resolve => { finish = resolve; });
    });
    await act(async () => {
        renderer = create(React.createElement(MachineManager, {
            store, locale: 'en', preferredMachine: 'chip8',
            onRun: () => assert.fail('an offline download must not boot a machine'),
            onClose: () => { closes++; }
        }));
    });
    try {
        const row = renderer.root.findByProps({'data-machine-media': 'chip8-octo'});
        const download = row.findAllByType('button').find(button => button.props.children === 'Download offline player');
        assert.ok(download);
        assert.equal(download.props.disabled, false);
        assert.equal(fetch.mock.callCount(), 0);

        let pending;
        act(() => { pending = download.props.onClick(); });
        assert.ok(signal && !signal.aborted);
        act(() => renderer.root.findByProps({'data-testid': 'bw-mm-close'}).props.onClick());
        assert.equal(signal.aborted, true);
        await act(async () => {
            finish(new Response(new Uint8Array(50465)));
            await pending;
        });
        assert.equal(closes, 1);
        assert.equal(fetch.mock.callCount(), 1);
    } finally {
        renderer.unmount();
    }
});

test('closing Machines cancels both CHIP-8 Controller downloads before attaching', async t => {
    const MachineManager = await loadManager();
    const requests = [];
    t.mock.method(globalThis, 'fetch', (url, opts) => new Promise(resolve => {
        requests.push({url, signal: opts.signal, resolve});
    }));
    let renderer;
    let calls = 0;
    let closes = 0;
    await act(async () => {
        renderer = create(React.createElement(MachineManager, {
            store: createMemoryMachineStore([]), locale: 'en', preferredMachine: 'chip8',
            onRunChip8: () => { calls++; }, onClose: () => { closes++; }
        }));
    });
    try {
        let pending;
        act(() => { pending = renderer.root.findByProps({'data-testid': 'bw-mm-chip8-run'}).props.onClick(); });
        assert.equal(requests.length, 2);
        assert.match(requests[0].url, /^https:\/\/raw\.githubusercontent\.com\/CrispStrobe\/brickwright-media-lab\/[a-f0-9]{40}\/projects\/chip8-octo\/chip8-runtime\.wasm$/);
        assert.match(requests[1].url, /^https:\/\/raw\.githubusercontent\.com\/CrispStrobe\/brickwright-media-lab\/[a-f0-9]{40}\/projects\/chip8-octo\/pulse-panel\.ch8$/);
        assert.equal(requests[0].signal, requests[1].signal);
        act(() => renderer.root.findByProps({'data-testid': 'bw-mm-close'}).props.onClick());
        assert.ok(requests.every(({signal}) => signal.aborted));
        await act(async () => {
            requests.forEach(({resolve}) => resolve(new Response(Uint8Array.of(0))));
            await pending;
        });
        assert.equal(calls, 0);
        assert.equal(closes, 1);
    } finally {
        renderer.unmount();
    }
});

test('restricted Machines can boot a local 128K Spectrum with a TZX and snapshot after replacing an invalid tape', async t => {
    const key = 'BW_REMOTE_MACHINE_IMAGES_POLICY';
    const previous = process.env[key];
    process.env[key] = 'deny';
    t.after(() => {
        if (previous === undefined) delete process.env[key];
        else process.env[key] = previous;
    });
    const MachineManager = await loadManager();
    const boot = [];
    let activated;
    let renderer;
    await act(async () => {
        renderer = create(React.createElement(MachineManager, {
            store: createMemoryMachineStore(), preferredMachine: 'zx128', locale: 'en', onClose() {},
            onRun: async (config, opts) => {
                ({activated} = await runMachineConfig(config, {...opts, dispatch: payload => boot.push(payload)}));
            }
        }));
    });
    try {
        const row = renderer.root.findByProps({'data-machine-media': 'local-zx128'});
        const run = () => row.findAllByType('button').find(button => button.props.children === 'Run');
        const input = slot => row.findByProps({'data-testid': `bw-mm-zx128-${slot}`});
        const choose = (slot, bytes, extension = 'rom') =>
            input(slot).props.onChange({target: {files: [new File([bytes], `${slot}.${extension}`)]}});
        assert.equal(input('tape').props.accept, '.tap,.tzx');
        assert.equal(input('snapshot').props.accept, '.sna,.z80');
        act(() => row.findByProps({'data-testid': 'bw-mm-item-info'}).props.onClick());
        const description = row.findByProps({'data-testid': 'bw-mm-item-description'});
        assert.ok(description.children.some(child =>
            typeof child === 'string' && child.includes('a tape, a snapshot, or both')));
        const editor = new Uint8Array(16384).fill(0x12);
        const basic = new Uint8Array(16384).fill(0x34);
        assert.equal(run().props.disabled, true);
        act(() => choose('rom0', editor));
        assert.equal(run().props.disabled, true);
        act(() => choose('rom1', basic));
        assert.equal(run().props.disabled, false);
        act(() => choose('tape', Uint8Array.of(3, 0, 0xff, 0x42, 0), 'tap'));
        await act(async () => { await run().props.onClick(); });
        assert.deepEqual(boot, []);
        assert.match(renderer.root.findByProps({'data-testid': 'bw-mm-status'}).props.children,
            /TAP block 1.*bad checksum/);
        assert.equal(run().props.disabled, false);

        const tape = Uint8Array.of(...Buffer.from('ZXTape!'), 0x1a, 1, 20, 0x10, 0xe8, 3,
            3, 0, 0xff, 0x42, 0xbd);
        const saved = new Z80Machine({zx128: true});
        saved._setBank(5);
        saved.cpu.pc = 0x8100;
        saved.pages[2].set([0xf3, 0x3e, 2, 0xd3, 0xfe, 0x76], 0x100); // DI, red border, HALT
        act(() => {
            choose('tape', tape, 'TZX');
            choose('snapshot', Uint8Array.of(1, 2, 3), 'SNA');
        });
        await act(async () => { await run().props.onClick(); });
        assert.deepEqual(boot, [], 'invalid snapshot leaves the current machine in place');
        assert.match(renderer.root.findByProps({'data-testid': 'bw-mm-status'}).props.children,
            /unsupported \.SNA snapshot size/i);

        const snapshot = saveSNA128(saved);
        act(() => choose('snapshot', snapshot, 'SNA'));
        await act(async () => { await run().props.onClick(); });
        assert.equal(boot.length, 1);
        assert.equal(boot[0].spectrum.kind, 'zx128');
        assert.equal(boot[0].spectrum.snapshotFormat, 'sna');
        assert.deepEqual(boot[0].spectrum.entries, {rom0: editor, rom1: basic, tape, snapshot});

        const previousWindow = globalThis.window;
        globalThis.window = new EventTarget();
        const runner = createDebugRunner({targetKind: boot[0].kind, bootMedia: activated.bootMedia});
        try {
            await runner.start({paused: true});
            assert.equal(runner.state().phase, 'paused', runner.state().message);
            const target = window.__benchTarget;
            assert.equal(target.regs().pc, 0x8100);
            target.run();
            target.runFor(200_000_000);
            assert.deepEqual([...runner.video().rgba.subarray(0, 4)], [205, 0, 0, 255]);
        } finally {
            runner.destroy();
            if (previousWindow === undefined) delete globalThis.window;
            else globalThis.window = previousWindow;
        }
    } finally { renderer.unmount(); }
});

test('closing Machines cancels a Circuit example open and allows a fresh open', async t => {
    const MachineManager = await loadManager();
    const id = 'eater6502-vdp-hello';
    t.mock.method(globalThis, 'fetch', async url => {
        assert.equal(url, 'examples/index.json');
        return Response.json([{id, title: {en: 'VDP Hello'}, files: {circuit: 'board.json', rom: 'hello.bin'}}]);
    });
    const requests = [];
    const opened = [];
    let closes = 0;
    let renderer;
    await act(async () => {
        renderer = create(React.createElement(MachineManager, {
            store: createMemoryMachineStore(), preferredMachine: 'eater6502', locale: 'en',
            onOpenExample: async (exampleId, codeOnly, options) => {
                const gate = Promise.withResolvers();
                requests.push({...gate, signal: options?.signal});
                await gate.promise;
                if (options?.isCurrent?.() === false) return false;
                opened.push({exampleId, codeOnly});
                return true;
            },
            onClose: () => { closes++; }
        }));
    });
    try {
        const open = () => renderer.root.findByProps({'data-machine-example': id}).findByType('button').props.onClick();
        let pending;
        act(() => { pending = open(); });
        assert.equal(requests.length, 1);
        act(() => renderer.root.findByProps({'data-testid': 'bw-mm-close'}).props.onClick());
        assert.equal(requests[0].signal?.aborted, true);
        await act(async () => { requests[0].resolve(); await pending; });
        assert.deepEqual(opened, []);
        assert.equal(closes, 1);

        await act(async () => {
            pending = open();
            requests[1].resolve();
            await pending;
        });
        assert.deepEqual(opened, [{exampleId: id, codeOnly: undefined}]);
        assert.equal(closes, 2);
    } finally { renderer.unmount(); }
});

test('opening a Circuit example cancels the lesson still booting in Machines', async t => {
    const MachineManager = await loadManager();
    const exampleId = 'z80-pd-bench';
    const lessonId = 'lesson-z80-acia-echo';
    t.mock.method(globalThis, 'fetch', async url => {
        assert.equal(url, 'examples/index.json');
        return Response.json([{id: exampleId, title: {en: 'Wired bench'}, files: {circuit: 'board.json', rom: 'boot.bin'}}]);
    });
    const started = Promise.withResolvers();
    const finishLesson = Promise.withResolvers();
    const finishExample = Promise.withResolvers();
    const boots = [];
    let closes = 0;
    let renderer;
    await act(async () => {
        renderer = create(React.createElement(MachineManager, {
            store: createMemoryMachineStore(), preferredMachine: 'z80', locale: 'en',
            onRun: async (config, {signal}) => {
                started.resolve(signal);
                await finishLesson.promise;
                if (signal.aborted) return false;
                boots.push(config.id);
                return true;
            },
            onOpenExample: async (id, _codeOnly, {isCurrent}) => {
                await finishExample.promise;
                if (!isCurrent()) return false;
                boots.push(id);
                return true;
            },
            onClose: () => { closes++; }
        }));
    });
    try {
        const lesson = () => renderer.root.findByProps({'data-lesson-id': lessonId})
            .findByProps({'data-testid': 'bw-mm-lesson-run'});
        let pendingLesson;
        act(() => { pendingLesson = lesson().props.onClick(); });
        const signal = await started.promise;
        const open = renderer.root.findByProps({'data-machine-example': exampleId}).findByType('button');
        assert.equal(open.props.disabled, false);
        let pendingExample;
        act(() => { pendingExample = open.props.onClick(); });
        await act(async () => { finishLesson.resolve(); await pendingLesson; });
        assert.equal(signal.aborted, true);
        assert.deepEqual(boots, []);
        assert.equal(closes, 0);
        await act(async () => { finishExample.resolve(); await pendingExample; });
        assert.deepEqual(boots, [exampleId]);
        assert.equal(closes, 1);
        assert.equal(lesson().props.disabled, false);
    } finally {
        renderer.unmount();
        finishLesson.resolve();
        finishExample.resolve();
    }
});

for (const [label, slot, size] of [
    ['BIOS ROM', 'bios', 65536],
    ['VGA ROM', 'vgaRom', 4096]
]) {
    test(`replacing the ${label} cancels the pending 386 BIOS-only boot`, async () => {
        const MachineManager = await loadManager();
        const previousRead = Promise.withResolvers();
        const previousReadStarted = Promise.withResolvers();
        const previousBytes = new Uint8Array(size).fill(0x11);
        const replacementBytes = new Uint8Array(size).fill(0x22);
        const signals = [];
        const boots = [];
        let closes = 0;
        let renderer;
        let previousLaunch;
        await act(async () => {
            renderer = create(React.createElement(MachineManager, {
                store: createMemoryMachineStore(), locale: 'en', preferredMachine: 'i80386',
                onRun: (cfg, opts) => {
                    signals.push(opts.signal);
                    return runMachineConfig(cfg, {...opts, dispatch: detail => { boots.push(detail); }});
                },
                onClose: () => { closes++; }
            }));
        });
        try {
            const get = id => renderer.root.findByProps({'data-testid': id});
            const select = (kind, file) => act(() => get(`bw-mm-free386-${kind}`).props.onChange({target: {files: [file]}}));
            const boot = () => get('bw-mm-at-bios-run').props;
            if (slot === 'vgaRom') {
                select('bios', {name: 'bios.rom', size: 65536, arrayBuffer: async () => new ArrayBuffer(65536)});
            }
            select(slot, {
                name: 'previous.rom', size, arrayBuffer() {
                    previousReadStarted.resolve();
                    return previousRead.promise;
                }
            });
            await act(async () => {
                previousLaunch = boot().onClick();
                await previousReadStarted.promise;
            });
            assert.equal(boot().disabled, true);
            select('floppy', {name: 'boot.img', size: 360 * 1024});
            assert.equal(signals[0].aborted, false, 'a disk is irrelevant to a BIOS-only boot');
            assert.equal(boot().disabled, true);

            select(slot, {name: 'replacement.rom', size, arrayBuffer: async () => replacementBytes.buffer});
            assert.equal(signals[0].aborted, true);
            assert.equal(boot().disabled, false);
            await act(async () => boot().onClick());
            await act(async () => {
                previousRead.resolve(previousBytes.buffer);
                await previousLaunch;
            });
            assert.equal(boots.length, 1);
            assert.equal(boots[0].slotId, 'bios');
            const rom = slot === 'bios' ? boots[0].bytes : boots[0].i80386Media['vga-rom'];
            assert.equal(rom[0], 0x22);
            assert.equal(closes, 1);
        } finally {
            previousRead.resolve(previousBytes.buffer);
            await previousLaunch;
            renderer.unmount();
        }
    });
}

test('the AT BIOS launch supersedes a pending DOS package read', async () => {
    const MachineManager = await loadManager();
    const archive = Promise.withResolvers();
    const bios = Promise.withResolvers();
    const starts = [];
    let closes = 0;
    let renderer;
    await act(async () => {
        renderer = create(React.createElement(MachineManager, {
            store: createMemoryMachineStore(), preferredMachine: 'i80386', locale: 'en',
            onRun: async (_config, {signal}) => {
                starts.push(signal);
                await bios.promise;
                return !signal.aborted;
            },
            onClose: () => { closes++; }
        }));
    });
    const control = id => renderer.root.findByProps({'data-testid': `bw-mm-${id}`});
    let packageRun;
    let biosRun;
    const startPackage = () => act(() => { packageRun = control('dos-package-run').props.onClick(); });
    const startBios = () => act(() => { biosRun = control('at-bios-run').props.onClick(); });
    try {
        const file = {name: 'disk.zip', size: 22, arrayBuffer: () => archive.promise};
        act(() => control('dos-package').props.onChange({target: {files: [file]}}));
        startPackage();
        startBios();
        await act(async () => { archive.resolve(new ArrayBuffer(file.size)); await packageRun; });
        assert.equal(control('dos-package-run').props.disabled, false);
        assert.match(control('status').props.children, /cancelled by another action/);
        assert.equal(starts[0].aborted, false);
        await act(async () => { bios.resolve(); await biosRun; });
        assert.equal(closes, 1);
        assert.equal(starts.length, 1);
    } finally {
        renderer.unmount();
        archive.resolve(new ArrayBuffer(22));
        bios.resolve();
    }
});

test('a DOS package and Start 386 cancel each other when taking over Machines', async () => {
    const MachineManager = await loadManager();
    const {default: JSZip} = await import('jszip');
    const zip = new JSZip();
    zip.file('dosbox.conf', '[cpu]\ncputype=386\n[autoexec]\nimgmount c disk.img -t hdd -size 512,17,4,1\nboot -l c\n');
    zip.file('disk.img', new Uint8Array(34816));
    const bytes = await zip.generateAsync({type: 'arraybuffer', compression: 'STORE'});
    const file = {name: 'disk.zip', size: bytes.byteLength, arrayBuffer: async () => bytes};
    const packageStarted = Promise.withResolvers();
    const calls = [];
    const boots = [];
    let closes = 0;
    let renderer;
    await act(async () => {
        renderer = create(React.createElement(MachineManager, {
            store: createMemoryMachineStore(), preferredMachine: 'i80386', locale: 'en',
            onRun: async (config, {signal}) => {
                const gate = Promise.withResolvers();
                const request = {signal, gate, package: Boolean(config.slots.hdd)};
                calls.push(request);
                if (request.package) packageStarted.resolve(request);
                await gate.promise;
                if (signal.aborted) return false;
                boots.push(request);
                return true;
            },
            onClose: () => { closes++; }
        }));
    });
    const action = id => renderer.root.findByProps({'data-testid': id});
    try {
        act(() => action('bw-mm-dos-package').props.onChange({target: {files: [file]}}));
        let first, packageRun, last;
        act(() => { first = action('bw-mm-at-bios-run').props.onClick(); });
        assert.equal(action('bw-mm-dos-package-run').props.disabled, false);
        act(() => { packageRun = action('bw-mm-dos-package-run').props.onClick(); });
        const packageRequest = await packageStarted.promise;
        await act(async () => { calls[0].gate.resolve(); await first; });
        assert.equal(calls[0].signal.aborted, true);
        assert.deepEqual(boots, []);
        assert.equal(action('bw-mm-at-bios-run').props.disabled, false);

        act(() => { last = action('bw-mm-at-bios-run').props.onClick(); });
        await act(async () => { packageRequest.gate.resolve(); await packageRun; });
        assert.equal(packageRequest.signal.aborted, true);
        assert.deepEqual(boots, []);
        await act(async () => { calls[2].gate.resolve(); await last; });
        assert.deepEqual(boots, [calls[2]]);
        assert.equal(closes, 1);
    } finally {
        renderer.unmount();
        calls.forEach(request => request.gate.resolve());
    }
});

test('DOS media regression: Machines fetches the hosted mouse driver for a local Sudoku game and floppy', async t => {
    const previousWindow = globalThis.window;
    globalThis.window = new EventTarget();
    t.after(() => {
        if (previousWindow === undefined) delete globalThis.window;
        else globalThis.window = previousWindow;
    });
    const requested = [];
    t.mock.method(globalThis, 'fetch', async (url, options) => {
        requested.push({url, hasSignal: Boolean(options?.signal)});
        return new Response(null, {status: 404});
    });
    await withManager({preferredMachine: 'i80386', onRun: assert.fail}, async (root, props) => {
        const row = () => root.findByProps({'data-machine-media': 'sudoku86'});
        const run = () => row().findAllByType('button').find(button => button.props.children === 'Run').props;
        const choose = (id, value) => act(() => row().findByProps({'data-testid': id})
            .props.onChange({target: {files: [value]}}));

        assert.equal(run().disabled, true, 'the game archive must be supplied');
        choose('bw-mm-freedos-guest-media', new Blob([new Uint8Array(1200 * 1024)]));
        assert.equal(run().disabled, true);
        choose('bw-mm-freedos-guest-package', new Blob(['selected game']));
        assert.equal(run().disabled, false);
        assert.ok(row().findByProps({'data-testid': 'bw-mm-freedos-guest-package'}));
        await act(async () => run().onClick());
        assert.equal(requested.length, 1);
        assert.match(requested[0].url, /\/cutemouse\.zip$/);
        assert.equal(requested[0].hasSignal, true);
        assert.match(props('bw-mm-status').children, /HTTP 404/);
    });
});

test('DOS media regression: restricted Machines requires each local Sudoku input', async t => {
    const previousPolicy = process.env.BW_REMOTE_MACHINE_IMAGES_POLICY;
    process.env.BW_REMOTE_MACHINE_IMAGES_POLICY = 'deny';
    t.after(() => {
        if (previousPolicy === undefined) delete process.env.BW_REMOTE_MACHINE_IMAGES_POLICY;
        else process.env.BW_REMOTE_MACHINE_IMAGES_POLICY = previousPolicy;
    });
    t.mock.method(globalThis, 'fetch', assert.fail);
    await withManager({preferredMachine: 'i80386', onRun: assert.fail}, async root => {
        const row = () => root.findByProps({'data-machine-media': 'sudoku86'});
        const run = () => row().findAllByType('button').find(button => button.props.children === 'Run').props;
        const choose = (id, value) => act(() => row().findByProps({'data-testid': id})
            .props.onChange({target: {files: [new Blob([value])]}}));
        choose('bw-mm-freedos-guest-media', 'floppy');
        choose('bw-mm-freedos-guest-package', 'game');
        assert.equal(run().disabled, true);
        choose('bw-mm-cutemouse-package', 'mouse driver');
        assert.equal(run().disabled, false);
    });
});

test('PDP-11 Machines only fetches the hosted kit after accepting the license', async t => {
    const {PDP11_DEVICE, PDP11_IMAGE_BYTES, PDP11_IMAGE_SHA256, PDP11_KIT_SHA256, PDP11_KIT_URL}
        = await import('../overlay/scratch-gui/src/lib/bw-lang/ack-pdp11.js');
    const {default: JSZip} = await import('jszip');
    const kit = await new JSZip().file('unix_v7_rl.dsk', new Uint8Array(PDP11_IMAGE_BYTES))
        .generateAsync({type: 'uint8array', compression: 'DEFLATE'});
    t.mock.method(crypto.subtle, 'digest', async (_algorithm, buffer) =>
        Uint8Array.from(Buffer.from(buffer.byteLength === kit.byteLength ? PDP11_KIT_SHA256 : PDP11_IMAGE_SHA256, 'hex')).buffer);
    const fetch = t.mock.method(globalThis, 'fetch', async url => {
        assert.equal(url, PDP11_KIT_URL);
        return new Response(kit);
    });
    let launched;
    await withManager({preferredMachine: PDP11_DEVICE, onRunPdp11: session => {launched = session;}}, async (root, props) => {
        act(() => root.findByProps({type: 'search'}).props.onChange({target: {value: 'PDP-11'}}));
        assert.ok(root.findByProps({'data-machine-kind': PDP11_DEVICE}));
        assert.equal(root.findAllByProps({'data-testid': 'bw-mm-pdp11-accept'}).length, 0);
        act(() => props('bw-mm-pdp11-run').onClick());
        assert.equal(fetch.mock.callCount(), 0);
        await act(async () => props('bw-mm-pdp11-accept').onClick());
        assert.equal(fetch.mock.callCount(), 1);
        assert.equal(launched.title, 'PDP-11 UNIX V7');
        assert.equal(launched.focusOnOpen, true);
        launched.dispose();
    });
});

test('restricted Machines keeps the PDP-11 disk picker and lets users retry a bad disk', async t => {
    const key = 'BW_REMOTE_MACHINE_IMAGES_POLICY';
    const previous = process.env[key];
    process.env[key] = 'deny';
    t.after(() => {
        if (previous === undefined) delete process.env[key];
        else process.env[key] = previous;
    });
    const {PDP11_DEVICE, PDP11_IMAGE_BYTES} = await import('../overlay/scratch-gui/src/lib/bw-lang/ack-pdp11.js');
    t.mock.method(crypto.subtle, 'digest', async () => Uint8Array.from(Buffer.from(
        'e4eae2d0ac57c98d7181e253418ff18a082dafbdc9d240232f095b222fbb1d75', 'hex')).buffer);
    t.mock.method(globalThis, 'fetch', () => assert.fail('Local disk picker fetched a hosted kit'));
    const sessions = [];
    await withManager({preferredMachine: PDP11_DEVICE, onRunPdp11: session => sessions.push(session)}, async (root, props) => {
        assert.equal(root.findAllByProps({'data-testid': 'bw-mm-pdp11-run'}).length, 0);
        const choose = size => props('bw-mm-pdp11-disk').onChange({
            target: {files: [new File([new Uint8Array(size)], 'unix-v7-rl02.dsk')]}
        });
        await act(async () => {
            choose(16);
            await new Promise(resolve => setImmediate(resolve));
        });
        assert.match(props('bw-mm-status').children, /10 MiB UNIX V7 RL02/);
        assert.equal(sessions.length, 0);
        await act(async () => {
            choose(PDP11_IMAGE_BYTES);
            for (let attempt = 0; !sessions.length && attempt < 30; attempt++) {
                await new Promise(resolve => setImmediate(resolve));
            }
        });
        assert.equal(sessions.length, 1);
        sessions[0].dispose();
    });
});
