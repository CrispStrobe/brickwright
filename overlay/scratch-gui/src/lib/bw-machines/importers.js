// Machine Manager — importers (design §6, §8 step 1).
//
// Every importer is cheap because a config is not an image (design §6): a
// DOSBox profile, a media-lab manifest, or a whole manifest repo becomes one (or
// many) small JSON configs with image references, not fetched bytes.
//
//   - fromDosboxConf(text)       — a `.conf` → a functional config.
//   - fromMediaManifest(manifest)— a brickwright-media.json → a machine.
//   - fromManifestRepo(entries)  — bulk: a repo of manifests → many machines.
//
// Framework-free: pure functions over text/JSON, no DOM, no fs (callers read
// the bytes; these map shapes).

import {EXECUTION_MODES, newMachineConfig, validateMachineConfig} from './machine-config.js';

// ── DOSBox .conf ────────────────────────────────────────────────────────────
//
// Reuses the mapping shape bw-board's run-dos.mjs `importDosboxConf` already
// defines — `{program, preset, variant, cycles, machine}` from the [dosbox]
// machine key, [cpu] cycles/cputype, and the [autoexec] mount+program — but
// reads TEXT (run-dos reads a file path; the GUI has the text in hand).

/** A CGA/Hercules/PCjr/Tandy board is the XT-class tier; svga/vga/ega stay on
 *  the AT-class default (same rule as run-dos.mjs). */
const XT_MACHINE_RE = /^(cga|hercules|herc|pcjr|tandy)/;
const XT_DOS_MACHINES = new Set(['i8086', 'i8088', 'i80186', 'i80286']);
const XT_VARIANTS = new Map([
    ['8086', '8086'], ['8088', '8088'], ['186', '80186'], ['80186', '80186'],
    ['286', '80286'], ['80286', '80286']
]);

function firstDosArgument(command) {
    const match = /^(?:"([^"]+)"|'([^']+)'|((?!["'])\S+))(?=\s|$)/.exec(command);
    return match && {value: match[1] || match[2] || match[3], rest: command.slice(match[0].length).trimStart()};
}

const diskSlot = {a: 'floppy', c: 'hdd', 0: 'floppy', 2: 'hdd'};

function diskGeometry(options) {
    const sizes = [...options.matchAll(/(?:^|\s)-size(?=\s|=|$)/ig)];
    if (!sizes.length) return null;
    const value = options.slice(sizes[0].index + sizes[0][0].length).trim();
    const size = value.match(/^(\d+)\s*,\s*(\d+)\s*,\s*(\d+)\s*,\s*(\d+)(?=\s+-|$)/);
    if (sizes.length !== 1 || !size) {
        throw new Error('DOSBox imgmount -size requires bytes,sectors,heads,cylinders');
    }
    if (Number(size[1]) !== 512) {
        throw new Error('DOSBox imgmount -size supports only 512-byte sectors');
    }
    return {sectors: Number(size[2]), heads: Number(size[3]), cylinders: Number(size[4])};
}

function dosboxBoot(args, slots) {
    let drive = null;
    let image = null;
    while (args) {
        const token = firstDosArgument(args);
        if (!token) throw new Error('DOSBox boot contains an invalid image path');
        args = token.rest;
        if (token.value.toLowerCase() === '-l') {
            const target = firstDosArgument(args);
            if (drive || !target || !/^[ac]$/i.test(target.value)) {
                throw new Error('DOSBox boot supports drive A or C');
            }
            drive = target.value.toLowerCase();
            args = target.rest;
        } else {
            if (token.value.startsWith('-')) throw new Error(`DOSBox boot option ${token.value} is unsupported`);
            if (image) throw new Error('DOSBox boot supports one floppy image');
            image = token.value;
        }
    }
    if (image && slots.floppy?.url !== image) slots.floppy = {url: image, sha256: null, geometry: null};
    drive ??= 'a';
    const slot = diskSlot[drive];
    if (!slots[slot]) throw new Error(`DOSBox boot drive ${drive.toUpperCase()} has no supported image mount`);
    return slot;
}

function dosPath(cwd, path) {
    const relative = path.replace(/\\/g, '/');
    const parts = cwd && !relative.startsWith('/') ? cwd.split('/') : [];
    for (const part of relative.split('/')) {
        if (part === '..') parts.pop();
        else if (part && part !== '.') parts.push(part);
    }
    return parts.join('/');
}

// Filenames in autoexec commands may contain comment markers inside quotes.
// DOS paths use backslashes literally, so they do not escape a closing quote.
function withoutComment(line) {
    let quote = null;
    for (let i = 0; i < line.length; i += 1) {
        const ch = line[i];
        if (quote) {
            if (ch === quote) quote = null;
        } else if ((ch === '"' || ch === "'") && (i === 0 || /[\s=]/.test(line[i - 1]))) {
            quote = ch;
        } else if (ch === '#' || ch === ';') {
            return line.slice(0, i);
        }
    }
    return line;
}

/**
 * @param {string} text the contents of a dosbox.conf
 * @param {object} [opts]
 * @param {string} [opts.title] a title override (a .conf carries none)
 * @returns {object} a normalized machine config with a minted id
 */
export function fromDosboxConf(text, opts = {}) {
    if (typeof text !== 'string') throw new Error('fromDosboxConf expects the conf text');

    let section = null;
    const autoexec = [];
    let machineKey = null, cycles = null, cputype = null, core = null;

    for (const raw of text.split(/\r\n?|\n/)) {
        const input = section === 'autoexec' ? raw.replace(/^\s*@\s*/, '') : raw;
        const line = withoutComment(input).trim();
        if (!line) continue;
        const sec = line.match(/^\[(\w+)\]$/);
        if (sec) { section = sec[1].toLowerCase(); continue; }
        if (section === 'autoexec') { autoexec.push(line); continue; }
        const kv = line.match(/^(\w+)\s*=\s*(.+)$/);
        if (!kv) continue;
        const key = kv[1].toLowerCase();
        const val = kv[2].trim();
        if (section === 'dosbox' && key === 'machine') machineKey = val.toLowerCase();
        if (section === 'cpu' && key === 'cycles') cycles = val.toLowerCase();
        if (section === 'cpu' && key === 'cputype') cputype = val.toLowerCase();
        if (section === 'cpu' && key === 'core') core = val.toLowerCase();
    }

    // Resolve `mount c <dir>` and the first program the autoexec launches. Host
    // directory mounts are recorded as provenance only — no host command runs
    // (design §6; run-dos likewise refuses host-directory mounts).
    const mounts = new Map();           // drive letter -> host dir
    const directories = new Map();      // drive letter -> guest current directory
    const slots = {};
    let program = null, programArgs = null, programDrive = null, activeDrive = 'c', bootSlot = null;
    for (const cmd of autoexec) {
        const unmount = /^(imgmount|mount)\s+-u\s+([a-z02])\s*$/i.exec(cmd);
        if (unmount) {
            const drive = unmount[2].toLowerCase();
            if (unmount[1].toLowerCase() === 'imgmount') delete slots[diskSlot[drive]];
            else mounts.delete(drive);
            directories.delete(drive);
            continue;
        }
        const img = /^imgmount\s+([ac02])\s+(.+)$/i.exec(cmd);
        if (img) {
            const source = firstDosArgument(img[2]);
            if (!source) continue;
            const slot = diskSlot[img[1].toLowerCase()];
            const type = /(?:^|\s)-t\s+(\S+)/i.exec(source.rest)?.[1]?.toLowerCase();
            const fileSystem = /(?:^|\s)-fs\s+(\S+)/i.exec(source.rest)?.[1]?.toLowerCase();
            if ((type && type !== slot) || fileSystem === 'iso' || (!type && /\.(?:iso|cue)$/i.test(source.value))) continue;
            slots[slot] = {url: source.value, sha256: null, geometry: diskGeometry(source.rest)};
            continue;
        }
        const mount = /^mount\s+([a-z])\s+/i.exec(cmd);
        if (mount) {
            const directory = firstDosArgument(cmd.slice(mount[0].length));
            if (directory) mounts.set(mount[1].toLowerCase(), directory.value);
            continue;
        }
        const boot = /^boot\s+(.+)$/i.exec(cmd);
        if (boot) {
            bootSlot = dosboxBoot(boot[1], slots);
            break;
        }
        const drive = /^([a-z]):$/i.exec(cmd);
        if (drive) {
            activeDrive = drive[1].toLowerCase();
            continue;
        }
        const cd = /^(?:cd|chdir)\s+(.+)$/i.exec(cmd);
        if (cd) {
            const directory = firstDosArgument(cd[1]);
            const path = directory && /^(?:([a-z]):)?(.*)$/i.exec(directory.value);
            if (path?.[2]) {
                const letter = path[1]?.toLowerCase() || activeDrive;
                directories.set(letter, dosPath(directories.get(letter), path[2]));
            }
            continue;
        }
        if (!program) {
            const argument = firstDosArgument(cmd.replace(/^call\s+/i, ''));
            const executable = argument && /^(?:([a-z]):)?([^:<>"|?*]+\.(?:com|exe))$/i.exec(argument.value);
            if (executable) {
                programDrive = executable[1]?.toLowerCase() || activeDrive;
                program = dosPath(directories.get(programDrive), executable[2]);
                programArgs = argument.rest;
            }
        }
    }

    // XT-class CPU variants share the 8086 boot path. Later CPUs use the AT.
    const variant = XT_VARIANTS.get(cputype?.split(/[_-]/, 1)[0]);
    const is386 = /^(?:(?:80)?[34]86|pentium)/.test(cputype || '') ||
        (!variant && (Boolean(slots.hdd) || /386|486|pentium/.test(core || '')));
    const machine = is386 ? 'i80386' : 'i8086';
    const preset = machineKey && XT_MACHINE_RE.test(machineKey) ? 'xt' : 'at';

    // The launched program becomes the boot slot: .exe → exe, .com → com.
    const direct386 = is386 && program && !slots.hdd && !slots.floppy;
    if (program) {
        const isExe = /\.exe$/i.test(program);
        slots[isExe ? 'exe' : 'com'] = {url: program, sha256: null, geometry: null};
    }

    return newMachineConfig({
        title: opts.title || (program ? `DOSBox: ${program}` : 'DOSBox profile'),
        executionMode: 'functional',
        machine,
        ...(is386 ? {
            ...(direct386 ? {machineConfig: 'dos-service'} : {bios: {kind: 'bochs-lgpl'}}),
            video: {kind: 'vga', optionRom: 'seavgabios-lgpl'},
            widgets: [{name: 'AT VGA', type: 'simplevga', source: 'video',
                config: {width: 640, height: 480}}],
        } : {}),
        cpu: {variant: is386 ? '80386' : variant || '8086'},
        slots,
        bootOrder: bootSlot ? [bootSlot] : undefined,
        provenance: {
            source: 'dosbox-conf',
            ...(programArgs ? {program: {args: programArgs}} : {}),
            dosbox: {
                machine: machineKey, preset, cycles, cputype: cputype || null, core: core || null,
                mounts: Object.fromEntries(mounts), programDrive,
                ...(bootSlot && {bootSlot})
            }
        }
    });
}

// ── brickwright-media.json ───────────────────────────────────────────────────
//
// A media-lab manifest becomes a machine (design §6: "each projects/*/brick
// wright-media.json becomes a library entry"; §7: "a media-lab bundle is a
// machine config with software attached"). The real manifest shape differs from
// the design doc's illustration in two load-bearing ways, handled here:
//   1. `slots` are `{slotId: filename}` STRINGS, not `{url,sha256,geometry}`
//      objects — a filename is a relative url, and there is no sha in the
//      manifest, so `sha256` stays null.
//   2. floppy geometry + quirks live in a sibling `floppy: {geometry, quirks}`
//      block, not inside the slot — folded onto the floppy slot / config here.
// Media-lab content is OS/software → a FUNCTIONAL machine (design §3).

/**
 * @param {object} manifest a parsed brickwright-media.json
 * @param {object} [opts]
 * @param {string} [opts.source] a provenance tag (e.g. the project path)
 * @param {string} [opts.baseUrl] prefixed onto each slot's filename to make an
 *   absolute url (the manifest's files sit beside it in the project dir)
 * @returns {object} a normalized functional machine config with a minted id
 */
export function fromMediaManifest(manifest, opts = {}) {
    if (manifest == null || typeof manifest !== 'object' || Array.isArray(manifest)) {
        throw new Error('fromMediaManifest expects a parsed manifest object');
    }
    const executionMode = Object.hasOwn(manifest, 'executionMode') ? manifest.executionMode : 'functional';
    if (!EXECUTION_MODES.includes(executionMode)) {
        throw new Error(`executionMode must be one of ${EXECUTION_MODES.join('|')}`);
    }
    const base = opts.baseUrl ? String(opts.baseUrl).replace(/\/$/, '') + '/' : '';
    // A hosted manifest resolves paths on its origin. Pasted manifests can
    // still use application-root paths when they have no hosted base.
    const resolveUrl = url => {
        if (typeof url !== 'string' || !url.trim()) return null;
        if (!base || /^[a-z][a-z0-9+.-]*:/i.test(url)) return url;
        return /^https?:\/\//i.test(base) ? new URL(url, base).href : (url.startsWith('/') ? url : base + url);
    };
    const resolveReference = ref => {
        if (!ref || typeof ref !== 'object' || Array.isArray(ref)) return {url: resolveUrl(ref)};
        const url = typeof ref.url === 'string' && ref.url.trim() ? ref.url : ref.href;
        return {...ref, url: resolveUrl(url)};
    };
    const resolveHardware = spec => spec && typeof spec === 'object'
        ? (typeof spec.url === 'string' || typeof spec.href === 'string' ? resolveReference(spec) : spec)
        : null;
    const slots = Object.fromEntries(Object.entries(manifest.slots || {}).map(([slot, ref]) =>
        [slot, resolveReference(ref)]));
    // Fold the sibling floppy block onto the floppy slot + config quirks.
    const floppyBlock = manifest.floppy;
    if (floppyBlock && typeof floppyBlock === 'object' && slots.floppy) {
        if (floppyBlock.geometry) slots.floppy.geometry = {...floppyBlock.geometry};
        if (slots.floppy.bytes == null && floppyBlock.bytes != null) slots.floppy.bytes = floppyBlock.bytes;
        if (slots.floppy.sha256 == null && typeof floppyBlock.sha256 === 'string') {
            slots.floppy.sha256 = floppyBlock.sha256;
        }
    }
    const quirks = [...new Set([
        ...(Array.isArray(manifest.quirks) ? manifest.quirks : []),
        ...(Array.isArray(floppyBlock?.quirks) ? floppyBlock.quirks : [])
    ])];

    // License/provenance from the components list or a bare license field.
    const components = Array.isArray(manifest.components) ? manifest.components : [];
    const license = manifest.license ||
        (components.length ? components.map(c => c.license).filter(Boolean).join(' + ') : null);

    const xtDos = XT_DOS_MACHINES.has(manifest.machine);
    const dos386 = manifest.machine === 'i80386' && ['dos-service', 'dos-boot'].includes(manifest.machineConfig);
    const dosProgram = (xtDos || dos386) &&
        (manifest.program?.kind === 'dos' || Boolean(slots.com || slots.exe || slots.disk));
    const mounts = Object.entries(manifest.mount || {});
    const cpmSystem = manifest.machine === 'z80' && Boolean(slots.cpmsys);
    const cpmProgram = !cpmSystem && manifest.program?.kind === 'cpm' && manifest.machine === 'z80' &&
        slots.com?.url && mounts.length > 0;
    const mount = (dosProgram || cpmSystem || cpmProgram) ?
        Object.fromEntries(mounts.map(([name, ref]) => [name, resolveReference(ref)])) : null;
    let cpmLaunch;
    if (cpmProgram) {
        const name = manifest.program.name;
        const path = slots.com.url.split(/[?#]/, 1)[0];
        cpmLaunch = typeof name === 'string' && /\.com$/i.test(name) ? name : path.split('/').at(-1);
        slots.cpmsys = slots.com;
        delete slots.com;
    }

    const bootOrder = Array.isArray(manifest.bootOrder) && manifest.bootOrder.length
        ? manifest.bootOrder.map(slot => cpmProgram && slot === 'com' ? 'cpmsys' : slot)
        : ((cpmSystem || cpmProgram) ? ['cpmsys'] : undefined);
    const programVariant = xtDos && manifest.program?.kind === 'dos' && XT_VARIANTS.get(manifest.program.variant);
    return newMachineConfig({
        title: manifest.title || manifest.machine || 'imported machine',
        executionMode,
        circuit: manifest.circuit,
        tags: manifest.tags,
        machine: manifest.machine || null,
        cpu: programVariant ? {...manifest.cpu, variant: programVariant} : manifest.cpu,
        nativeBlocks: manifest.nativeBlocks === undefined ? false : manifest.nativeBlocks,
        // Carry the manifest's own machine preset verbatim — a string preset
        // name ('PCXT8086') or an inline {regions,chips} (the Eater case). The
        // activate/boot path resolves it; the manager does not rewrite it.
        machineConfig: manifest.machineConfig != null ? manifest.machineConfig : null,
        slots,
        bootOrder,
        quirks,
        // Hardware the manifest states: a BIOS source (an i80386 config requires
        // one — the free-386 boots the LGPL Bochs BIOS, `{kind:'bochs-lgpl'}`),
        // an optional video card, and RAM sizing. Carried so an imported 386
        // config validates and activates, not just the 8086 tier.
        bios: resolveHardware(manifest.bios),
        video: resolveHardware(manifest.video),
        ram: (manifest.ram && typeof manifest.ram === 'object') ? manifest.ram : undefined,
        // The manifest declares its own panel widgets (design §4.2: "manifests
        // must define the vga widget if needed"). A `source:'video'` widget is
        // this machine's screen; normalizeMachineConfig drops any malformed one.
        widgets: Array.isArray(manifest.widgets) ? manifest.widgets : [],
        provenance: {
            source: opts.source || 'media-lab',
            license: license || null,
            notes: manifest.notes || null,
            components: components.length ? components : null,
            // Preserve the run/program hints (F83's `program`, freedoom's `run`)
            // so a later increment can wire a host-run bundle without re-reading
            // the manifest.
            program: manifest.program || null,
            ...(dosProgram && mount ? {dosMount: mount} : {}),
            ...((cpmSystem || cpmProgram) && mounts.length ? {cpmMount: mount} : {}),
            ...(cpmProgram ? {cpmLaunch} : {}),
            run: manifest.run || null,
            boot: manifest.boot === true
        }
    });
}

/**
 * Bulk import a repo of manifests (design §6: "A manifest repo → bulk import").
 *
 * Accepts, flexibly:
 *   - an array of manifests,
 *   - an array of `{path, manifest}` (path becomes each config's provenance),
 *   - an object map of `path -> manifest`.
 *
 * Resilient: a malformed entry does not sink the batch — it lands in `errors`
 * with its path, and the rest still import.
 *
 * @param {Array|object} entries
 * @param {object} [opts]
 * @param {string} [opts.baseUrl] a base url passed through to each manifest
 * @returns {{configs: object[], errors: {path: string, error: string}[]}}
 */
export function fromManifestRepo(entries, opts = {}) {
    const list = [];
    if (Array.isArray(entries)) {
        for (const e of entries) {
            if (e && typeof e === 'object' && 'manifest' in e) {
                list.push({path: e.path || null, manifest: e.manifest});
            } else {
                list.push({label: e?.title, manifest: e});
            }
        }
    } else if (entries && typeof entries === 'object') {
        for (const [path, manifest] of Object.entries(entries)) list.push({path, manifest});
    } else {
        throw new Error('fromManifestRepo expects an array or a path->manifest map');
    }

    const configs = [];
    const errors = [];
    for (const {path, label, manifest} of list) {
        try {
            const perBase = opts.baseUrl && path
                // derive a per-project base so relative filenames resolve under
                // the project's own directory when a repo baseUrl is given.
                ? `${String(opts.baseUrl).replace(/\/$/, '')}/${dirOf(path)}`
                : opts.baseUrl;
            const config = fromMediaManifest(manifest, {source: path || label || 'media-lab', baseUrl: perBase});
            const validation = validateMachineConfig(config);
            if (!validation.ok) throw new Error(validation.errors.join('; '));
            configs.push(config);
        } catch (e) {
            errors.push({path: path || label || '(unknown)', error: e.message});
        }
    }
    return {configs, errors};
}

/** The directory of a `projects/foo/brickwright-media.json`-style path. */
function dirOf(path) {
    const s = String(path);
    const i = s.lastIndexOf('/');
    return i >= 0 ? s.slice(0, i) : '';
}
