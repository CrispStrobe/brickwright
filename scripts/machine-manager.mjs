#!/usr/bin/env node
// Machine Manager — the headless CLI (design §2, §8).
//
// The design promises ONE schema "reused by GUI + CLI", and that "what you build
// in the dialog runs headless, and vice-versa" (§2, §8). This is the CLI half of
// that promise — and the production consumer of the lib/bw-machines/ foundation:
// the schema, store, importers and activate run HERE, not only in the Node tests.
// (The Manager UI is a later increment; a CLI is not UI.)
//
// The CLI uses the checked-in machine modules shared with the GUI.
//
//   machine-manager validate        <config.json>
//   machine-manager normalize       <config.json>
//   machine-manager import-dosbox   <file.conf>
//   machine-manager import-manifest <brickwright-media.json>
//   machine-manager import-repo     <manifest.json …>   (many → a library)
//   machine-manager activate        <config.json>       (a boot plan; no fetch)
//
// Framework-free: plain Node, no React, no DOM.

import {readFileSync} from 'node:fs';
import {fileURLToPath} from 'node:url';
import {basename} from 'node:path';

import {
    validateMachineConfig, normalizeMachineConfig
} from '../overlay/scratch-gui/src/lib/bw-machines/machine-config.js';
import {
    createMemoryMachineStore
} from '../overlay/scratch-gui/src/lib/bw-machines/machine-store.js';
import {
    fromDosboxConf, fromMediaManifest, fromManifestRepo
} from '../overlay/scratch-gui/src/lib/bw-machines/importers.js';
import {
    activateConfig
} from '../overlay/scratch-gui/src/lib/bw-machines/activate.js';

const USAGE = `usage: machine-manager <command> [args]

  validate        <config.json>              print {ok, errors}; exit 1 if invalid
  normalize       <config.json>              print the canonical config
  import-dosbox   <file.conf>                a dosbox.conf -> a machine config
  import-manifest <brickwright-media.json>   a media manifest -> a machine config
  import-repo     <manifest.json> [more…]    many manifests -> a library (a store)
  activate        <config.json>              a boot plan (targetKind/bootMedia; no fetch)
  run-program     <program.com> --target msdos86|cpm [--stdin FILE] [--max-steps N]
                    [--args TEXT] [--mount GUEST=HOST ...] [--extract GUEST=HOST]
`;

const readJson = (io, path) => JSON.parse(io.readFile(path, 'utf8'));

function checkedImport(config) {
    const validation = validateMachineConfig(config);
    if (!validation.ok) throw new Error(validation.errors.join('; '));
    return config;
}

/**
 * Run the CLI. Injectable I/O so a test drives it without spawning a process
 * or touching the real filesystem.
 *
 * @param {string[]} argv args after `node machine-manager.mjs`
 * @param {object} [io]
 * @param {(p: string, enc: string) => string} [io.readFile]
 * @param {(s: string) => void} [io.stdout]
 * @param {(s: string) => void} [io.stderr]
 * @returns {Promise<number>} an exit code
 */
export async function run(argv, io = {}) {
    const readFile = io.readFile || readFileSync;
    const out = io.stdout || (s => process.stdout.write(s));
    const err = io.stderr || (s => process.stderr.write(s));
    const print = obj => out(JSON.stringify(obj, null, 2) + '\n');

    const [cmd, ...rest] = argv;
    try {
        switch (cmd) {
        case 'run-program': {
            const {runMachineProgram} = await import('./lib/run-machine-program.mjs');
            return await runMachineProgram(rest, out, err);
        }
        case 'validate': {
            if (!rest[0]) { err(USAGE); return 2; }
            const {ok, errors} = validateMachineConfig(
                normalizeMachineConfig(readJson({readFile}, rest[0])));
            print({ok, errors});
            return ok ? 0 : 1;
        }
        case 'normalize': {
            if (!rest[0]) { err(USAGE); return 2; }
            print(normalizeMachineConfig(readJson({readFile}, rest[0])));
            return 0;
        }
        case 'import-dosbox': {
            if (!rest[0]) { err(USAGE); return 2; }
            print(checkedImport(fromDosboxConf(readFile(rest[0], 'utf8'),
                {title: `DOSBox: ${basename(rest[0])}`})));
            return 0;
        }
        case 'import-manifest': {
            if (!rest[0]) { err(USAGE); return 2; }
            print(checkedImport(fromMediaManifest(readJson({readFile}, rest[0]), {source: rest[0]})));
            return 0;
        }
        case 'import-repo': {
            if (!rest.length) { err(USAGE); return 2; }
            const entries = [];
            const errors = [];
            for (const path of rest) {
                try { entries.push({path, manifest: readJson({readFile}, path)}); }
                catch (error) { errors.push({path, error: error.message}); }
            }
            const {configs, errors: invalid} = fromManifestRepo(entries);
            errors.push(...invalid);
            // Load the library into an in-memory store so the round-trip the GUI
            // does (import -> store -> export) is exercised on the CLI too.
            const store = createMemoryMachineStore();
            for (const cfg of configs) await store.put(cfg);
            print({imported: configs.length, errors, library: await store.export()});
            return errors.length ? 1 : 0;
        }
        case 'activate': {
            if (!rest[0]) { err(USAGE); return 2; }
            // The plan records references without opening images. A placeholder
            // lets activation validate the shape of the ordinary boot path.
            const fetched = [];
            const planFetcher = async ref => {
                fetched.push(ref.url);
                return {bytes: Uint8Array.of(0)};
            };
            const result = await activateConfig(
                readJson({readFile}, rest[0]), {fetcher: planFetcher});
            const plan = {...result};
            if (plan.bootMedia) {
                const {dosFiles, cpmFiles, sdImage, spectrum, linuxInitrd, linuxSnapshot, i8086Bios,
                    i80386Media, ...bootMedia} = plan.bootMedia;
                plan.bootMedia = {
                    ...bootMedia,
                    bytes: '<unread bytes>',
                    ...(dosFiles && {dosFiles: [...dosFiles.keys()]}),
                    ...(cpmFiles && {cpmFiles: Object.keys(cpmFiles)}),
                    ...(sdImage && {sdImage: '<unread bytes>'}),
                    ...(linuxInitrd && {linuxInitrd: '<unread bytes>'}),
                    ...(linuxSnapshot && {linuxSnapshot: '<unread bytes>'}),
                    ...(i8086Bios && {i8086Bios: '<unread bytes>'}),
                    ...(i80386Media && {i80386Media: Object.fromEntries(Object.keys(i80386Media)
                        .map(slot => [slot, '<unread bytes>']))}),
                    ...(spectrum && {spectrum: {...spectrum, entries: Object.keys(spectrum.entries)}})
                };
                plan.debugRunnerOptions = {...plan.debugRunnerOptions, bootMedia: plan.bootMedia};
            }
            if (plan.media) {
                plan.media = Object.fromEntries(Object.entries(plan.media).map(
                    ([k, v]) => [k, {...v, bytes: '<unread bytes>'}]));
            }
            print({...plan, wouldFetch: fetched});
            return 0;
        }
        default:
            err(USAGE);
            return cmd ? 2 : 1;
        }
    } catch (e) {
        err(`machine-manager: ${e.message}\n`);
        return 1;
    }
}

// Run as a program, but not when imported by a test.
if (process.argv[1] && process.argv[1] === fileURLToPath(import.meta.url)) {
    run(process.argv.slice(2)).then(code => { process.exitCode = code; });
}
