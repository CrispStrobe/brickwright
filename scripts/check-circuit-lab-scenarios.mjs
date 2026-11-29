// Run sb3-creator's authored scenario tests against the engine and Circuit
// model used by Brickwright. Prove that each test opens the gallery's file
// before treating a supplier result as evidence for the shipped lesson.
import {spawn} from 'node:child_process';
import {readFile} from 'node:fs/promises';
import {join, resolve} from 'node:path';

const scenarios = {
    '1': ['am-detector', 'beats', 'capacitive-level', 'charge-pump'],
    '6': ['lc-oscillator', 'meissner-am'],
    '8': ['metal-detector'],
    fields: ['body-hum', 'electroscope', 'hum-finder', 'mosfet-field', 'motorboat', 'noise-drum',
        'noise-hiss', 'static-detector', 'steam-train', 'touch-paper'],
    r6d: ['common-base'],
    r6e: ['hartley-oscillator'],
    r7b: ['cb-button', 'ce-audio-bias'],
    r7mech: ['cable-tracer', 'pendulum-kick'],
    r9: ['hum-counter'],
    rf: ['am-transmitter', 'broadcast-pickup', 'dawn-radio', 'fm-slope', 'mosfet-regen',
        'regen-receiver', 'shortwave-regen', 'superregen-fm']
};

async function main () {
    const args = process.argv.slice(2);
    if (args.length !== 3) {
        throw new Error('Usage: node scripts/check-circuit-lab-scenarios.mjs SB3_CREATOR BW_BOARD BW_CIRCUIT_UI');
    }
    const [supplier, board, cui] = args.map(path => resolve(path));
    const files = Object.keys(scenarios).map(group => join('test', `lab-circuits-${group}.test.mjs`));
    const ids = Object.values(scenarios).flat().map(name => `lab-${name}`);
    const shipped = resolve(import.meta.dirname, '../overlay/scratch-gui/examples');
    const index = new Map(JSON.parse(await readFile(join(shipped, 'index.json'), 'utf8'))
        .map(entry => [entry.id, entry]));
    await Promise.all(ids.map(async id => {
        const path = `${id}/circuit.json`;
        if (index.get(id)?.files.circuit !== path) throw new Error(`${id}: unexpected gallery circuit path`);
        const [galleryCircuit, supplierCircuit] = await Promise.all([
            readFile(join(shipped, path)),
            readFile(join(supplier, 'examples', path))
        ]);
        if (!galleryCircuit.equals(supplierCircuit)) throw new Error(`${id}: gallery and supplier circuits differ`);
    }));

    const pattern = `(?:${ids.join('|')}):`;
    const child = spawn(process.execPath, [
        '--test', '--test-reporter=tap', '--test-concurrency=4',
        `--test-name-pattern=${pattern}`, ...files
    ], {
        cwd: supplier,
        env: {...process.env, BW_BOARD: board, BW_CIRCUIT_UI: cui, BW_ALLOW_MISSING_SIBLINGS: '0'},
        stdio: ['ignore', 'pipe', 'inherit']
    });
    const finished = new Promise((resolveExit, reject) => {
        child.once('error', reject);
        child.once('close', resolveExit);
    });
    const passed = new Set();
    let pending = '';
    for await (const chunk of child.stdout.setEncoding('utf8')) {
        process.stdout.write(chunk);
        const lines = (pending + chunk).split('\n');
        pending = lines.pop();
        for (const line of lines) {
            const match = /^\s+ok \d+ - (lab-[\w-]+):/.exec(line);
            if (match && !/ # (?:SKIP|TODO)\b/i.test(line)) passed.add(match[1]);
        }
    }
    const exitCode = await finished;
    const missing = ids.filter(id => !passed.has(id));
    if (exitCode !== 0 || missing.length) {
        throw new Error(`Verified ${ids.length - missing.length}/${ids.length} lab scenarios.${
            missing.length ? ` Missing passes: ${missing.join(', ')}.` : ''}`);
    }
    console.log(`Verified ${ids.length} lab scenarios on the shipped circuits.`);
}

try {
    await main();
} catch (error) {
    console.error(error.message);
    process.exitCode = 1;
}
