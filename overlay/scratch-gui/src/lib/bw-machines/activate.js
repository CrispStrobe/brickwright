// Machine Manager — activate (design §8 step 2).
//
// One `activateConfig(config)` that maps a machine config onto the inputs the
// EXISTING boot path already takes — it does NOT rewire debug-runner. For a
// functional machine it produces the `{targetKind, machineConfig, bootMedia}`
// that `createDebugRunner({vm, …})` consumes; for a wired machine it returns a
// descriptor pointing at the circuit (design §3: wired edits/boots in the
// circuit designer, not here).
//
// Images are references fetched only on activation (design §2, §5): each boot
// slot's `{url, sha256}` is resolved through an INJECTABLE fetcher, so a test
// passes a stub and production fetches the url and verifies the sha256.
//
// Framework-free: no React, no bundler globals. `defaultImageFetcher` uses the
// host `fetch` + Web Crypto, both present in the browser and Node ≥ 18.

import {grayFramebufferSpec} from './gray-framebuffer.js';
import {PICOBB_FLASH, picoFlashStorageFor} from './pico-basic-flash.js';
import {
    firstBootSlot, normalizeMachineConfig, rawFloppyGeometry, validateMachineConfig, usesWiredCircuit
} from './machine-config.js';
import {remoteMachineImagesAllowed} from '../distribution-policy.js';
import {cpmFileName} from '../bw-debug/cpm-z80.js';

/** Machine kind → debug-runner `targetKind`. Same grouping as debug-runner's
 *  `selectDebugTargetKind` (i8086 covers the whole 8086/286 tier; the 386 is
 *  its own kind, not yet a branch in lite's debug-runner — see the note on
 *  activateConfig). */
const TARGET_KIND = Object.freeze({
    cp1: 'cp1',
    i8086: 'i8086', i8088: 'i8086', i80186: 'i8086', i80286: 'i8086',
    i80386: 'i80386',
    z80: 'z80', zx48: 'z80', zx128: 'z80',
    eater6502: 'eater6502', gpascal: 'eater6502',
    riscv32: 'riscv32',
    rp2040js: 'rp2040js'
});

/** Boot slot → the debug-runner `bootMedia.profile` that selects its branch.
 *  A floppy boots the floppy-OS path; a .com/.exe the DOS bench; a ROM has no
 *  profile (it loads as a ROM image). See debug-runner's attachI8086. */
const SLOT_PROFILE = Object.freeze({
    floppy: 'floppy-os', com: 'dos', exe: 'dos', disk: 'dos',
    // A 'cpmsys' slot boots the REAL CP/M 2.2 (CCP+BDOS on our BIOS, an A>
    // prompt) on the Z80 machine — see debug-runner's attachZ80 cpmSystem
    // branch. The slot's file (if any) is placed on drive A: beside BBC BASIC.
    cpmsys: 'cpm-system',
    // A 'kernel' slot boots Linux on the RV32 machine (debug-runner's
    // attachRiscV32Linux); its `initrd` slot rides along as extra media.
    kernel: 'linux',
    // A 'flash' slot boots a pico-sdk .uf2 on the RP2040 (debug-runner's
    // attachRp2040jsBundle, via bw-board's runRp2040Bundle path). The console
    // is UART0 on the debug panel's serial terminal.
    flash: 'uf2'
});

const SPECTRUM_ROM_SLOTS = {zx48: ['rom'], zx128: ['rom0', 'rom1']};

const isObj = v => v != null && typeof v === 'object' && !Array.isArray(v);
const isStr = v => typeof v === 'string' && v.length > 0;
const hasUrl = url => isStr(url) && url.trim().length > 0;

/** Hex-encode a SHA-256 of the bytes using Web Crypto. */
export async function sha256Hex(bytes) {
    const subtle = globalThis.crypto && globalThis.crypto.subtle;
    if (!subtle) throw new Error('Web Crypto (crypto.subtle) is unavailable; cannot verify sha256');
    const view = bytes instanceof Uint8Array ? bytes : new Uint8Array(bytes);
    // Copy into a fresh ArrayBuffer so a Uint8Array view with a non-zero offset
    // (a subarray) hashes only its own bytes.
    const digest = await subtle.digest('SHA-256', view.slice().buffer);
    return [...new Uint8Array(digest)].map(b => b.toString(16).padStart(2, '0')).join('');
}

class ImageExtentError extends Error {
    constructor(url, expected, actual, overflow = false) {
        super(`${url}: expected ${expected} bytes, got ${overflow ? 'at least ' : ''}${actual}`);
    }
}

async function readImageBody(response, url, expected, signal) {
    if (!response.body?.getReader || (expected == null && !signal)) {
        const buffer = await response.arrayBuffer();
        if (!(buffer instanceof ArrayBuffer)) throw new TypeError('Expected a binary response.');
        return new Uint8Array(buffer);
    }
    const reader = response.body.getReader();
    const chunks = [];
    let length = 0;
    let complete = false;
    let cancelled = false;
    const cancel = () => {
        if (cancelled) return;
        cancelled = true;
        reader.cancel().catch(() => {});
    };
    signal?.addEventListener('abort', cancel, {once: true});
    try {
        signal?.throwIfAborted();
        while (!complete) {
            const {done, value} = await reader.read();
            signal?.throwIfAborted();
            complete = done;
            if (done) break;
            if (!(value instanceof Uint8Array)) throw new TypeError('Expected a binary chunk.');
            length += value.length;
            if (expected != null && length > expected) throw new ImageExtentError(url, expected, length, true);
            chunks.push(value);
        }
    } finally {
        signal?.removeEventListener('abort', cancel);
        if (!complete) cancel();
        reader.releaseLock();
    }
    if (expected != null && length !== expected) throw new ImageExtentError(url, expected, length);
    const bytes = new Uint8Array(length);
    let offset = 0;
    for (const chunk of chunks) {
        bytes.set(chunk, offset);
        offset += chunk.length;
    }
    return bytes;
}

/**
 * Fetch and verify a machine image. The pin and byte extent belong to the
 * request, and the length refers to decoded bytes, independent of HTTP encoding.
 */
export async function defaultImageFetcher(ref, {signal} = {}) {
    signal?.throwIfAborted();
    if (!hasUrl(ref?.url)) throw new Error('image reference has no url');
    const url = ref.url.trim();
    const {sha256, bytes: expectedBytes} = ref;
    if (sha256 != null && (typeof sha256 !== 'string' || !/^[a-f0-9]{64}$/i.test(sha256))) {
        throw new Error(`${url}: invalid sha256 pin`);
    }
    if (expectedBytes != null && (!Number.isSafeInteger(expectedBytes) || expectedBytes < 0)) {
        throw new Error(`${url}: byte count must be a nonnegative integer`);
    }
    if (!remoteMachineImagesAllowed() && /^https?:/i.test(url)) {
        throw new Error('this restricted build does not download executable machine images; import a local image instead');
    }
    let response;
    try {
        response = await globalThis.fetch(url, signal ? {signal} : undefined);
    } catch (error) {
        signal?.throwIfAborted();
        throw new Error(`Could not download ${url}. Check your connection and whether the server permits browser downloads.`,
            {cause: error});
    }
    if (!response.ok || signal?.aborted) {
        response.body?.cancel().catch(() => {});
        signal?.throwIfAborted();
        throw new Error(`failed to fetch ${url}: HTTP ${response.status}`);
    }
    let bytes;
    try {
        bytes = await readImageBody(response, url, expectedBytes, signal);
    } catch (error) {
        signal?.throwIfAborted();
        if (error instanceof ImageExtentError) throw error;
        throw new Error(`Could not read the downloaded image ${url}. Try downloading it again.`, {cause: error});
    }
    signal?.throwIfAborted();
    if (expectedBytes != null && bytes.length !== expectedBytes) throw new ImageExtentError(url, expectedBytes, bytes.length);
    const hash = await sha256Hex(bytes);
    signal?.throwIfAborted();
    if (sha256 != null && sha256.toLowerCase() !== hash) {
        throw new Error(`sha256 mismatch for ${url}: expected ${sha256}, got ${hash}`);
    }
    return {bytes, sha256: hash};
}

/** Resolve one slot ref through the fetcher and (if a sha was fetched AND the
 *  ref declares one) verify it — a stub fetcher that returns no sha is trusted,
 *  which is what tests want. */
async function resolveSlot(ref, fetcher, slotId, signal, allowEmpty = false) {
    signal?.throwIfAborted();
    if (!hasUrl(ref?.url)) throw new Error(`${slotId}: image reference has no url`);
    const expectedBytes = ref.bytes;
    if (expectedBytes != null && (!Number.isSafeInteger(expectedBytes) || expectedBytes < 0)) {
        throw new Error(`${slotId}: byte count must be a nonnegative integer`);
    }
    let resolved;
    try {
        resolved = await fetcher(ref, {signal});
    } catch (error) {
        signal?.throwIfAborted();
        const message = typeof error?.message === 'string' ? error.message : String(error);
        throw new Error(message.startsWith(`${slotId}: `) ? message : `${slotId}: ${message}`, {cause: error});
    }
    signal?.throwIfAborted();
    if (!(resolved?.bytes instanceof Uint8Array)) {
        throw new Error(`${slotId}: fetcher for ${ref.url} returned no bytes`);
    }
    if (expectedBytes != null && resolved.bytes.length !== expectedBytes) {
        throw new Error(`${slotId}: expected ${expectedBytes} bytes, got ${resolved.bytes.length}`);
    }
    if (!allowEmpty && !resolved.bytes.length) throw new Error(`${slotId}: image is empty`);
    if (isStr(ref.sha256) && isStr(resolved.sha256) &&
        ref.sha256.toLowerCase() !== resolved.sha256.toLowerCase()) {
        throw new Error(`${slotId}: sha256 mismatch for ${ref.url}`);
    }
    return resolved;
}

/** Required media share an attempt. A failed transfer releases its siblings. */
async function resolveMediaGroup(items, signal, read) {
    signal?.throwIfAborted();
    if (!items.length) return [];
    const group = items.length > 1 ? new AbortController() : null;
    const readSignal = group?.signal ?? signal;
    let onAbort;
    try {
        const aborted = signal && new Promise((resolve, reject) => {
            onAbort = () => {
                reject(signal.reason);
                group?.abort(signal.reason);
            };
            signal.addEventListener('abort', onAbort, {once: true});
        });
        const reads = Promise.all(items.map(item => read(item, readSignal)));
        const results = await (aborted ? Promise.race([reads, aborted]) : reads);
        signal?.throwIfAborted();
        return results;
    } catch (error) {
        group?.abort(error);
        signal?.throwIfAborted();
        throw error;
    } finally {
        if (onAbort) signal.removeEventListener('abort', onAbort);
    }
}

function mountEntries(mounts, system) {
    if (mounts == null) return [];
    if (!isObj(mounts)) throw new Error(`${system} mounts must be a filename-to-image map`);
    return Object.entries(mounts).map(([name, value]) => {
        if (!/^[a-z0-9_~-]{1,8}(?:\.[a-z0-9_~-]{1,3})?$/i.test(name)) {
            throw new Error(`Invalid ${system} mount filename: ${name}`);
        }
        const ref = typeof value === 'string' ? {url: value} : value;
        const url = hasUrl(ref?.url) ? ref.url : ref?.href;
        if (!hasUrl(url)) throw new Error(`${name}: image reference has no url`);
        return [name.toUpperCase(), {...ref, url}];
    });
}

async function resolveMounts(entries, system, fetcher, signal, primaryName, primaryBytes) {
    const loaded = await resolveMediaGroup(entries, signal, async ([name, ref], readSignal) =>
        [name, (await resolveSlot(ref, fetcher, name, readSignal, true)).bytes]);
    const files = new Map();
    for (const [name, bytes] of loaded) {
        const previous = name === primaryName ? primaryBytes : files.get(name);
        if (previous && (previous.length !== bytes.length || bytes.some((byte, i) => byte !== previous[i]))) {
            throw new Error(`Conflicting ${system} disk files named ${name}`);
        }
        files.set(name, bytes);
    }
    return files;
}

/**
 * Turn a config into the boot path's inputs. Fetches only the images a boot
 * needs (design §2: "fetched only on activation").
 *
 * @param {object} config a machine config (any shape; normalized+validated here)
 * @param {object} [opts]
 * @param {(ref: object, options: {signal?: AbortSignal}) => Promise<{bytes: Uint8Array, sha256?: string}>}
 *   [opts.fetcher=defaultImageFetcher] resolves a slot's `{url, sha256}` → bytes
 * @param {AbortSignal} [opts.signal] cancel boot and companion media downloads
 * @returns {Promise<object>} an activation descriptor:
 *   - wired:      `{mode:'wired', executionMode, machine, circuit}`
 *   - functional: `{mode:'functional', executionMode, machine, targetKind,
 *                   bootMedia, machineConfig, media, debugRunnerOptions, warnings}`
 *     where `debugRunnerOptions` is exactly `{targetKind, machineConfig,
 *     bootMedia}` — the subset of `createDebugRunner`'s options a config decides.
 */
export async function activateConfig(config, opts = {}) {
    const {signal} = opts;
    signal?.throwIfAborted();
    const fetcher = opts.fetcher || defaultImageFetcher;
    const cfg = normalizeMachineConfig(config);
    const {ok, errors} = validateMachineConfig(cfg);
    if (!ok) {
        const err = new Error(`cannot activate an invalid config: ${errors.join('; ')}`);
        err.validationErrors = errors;
        throw err;
    }

    // Wired (or an auto config that is wired in effect): no image fetch, just a
    // descriptor pointing at the circuit for the designer board to realize.
    if (usesWiredCircuit(cfg)) {
        return {
            mode: 'wired',
            executionMode: cfg.executionMode,
            machine: cfg.machine,
            circuit: cfg.circuit
        };
    }

    // Functional: pick the boot slot (first present in bootOrder), fetch it,
    // and shape it as debug-runner's bootMedia.
    const targetKind = TARGET_KIND[cfg.machine] || cfg.machine;
    const spectrumRoms = SPECTRUM_ROM_SLOTS[cfg.machine];
    if (spectrumRoms) {
        const missing = spectrumRoms.find(id => !cfg.slots[id]);
        if (missing) throw new Error(`Spectrum requires the ${missing} slot`);
    }
    const bootSlotId = spectrumRoms?.[0] ?? firstBootSlot(cfg);
    if (!bootSlotId) throw new Error('functional config has no boot slot to activate');
    const bootRef = cfg.slots[bootSlotId];

    // machineConfig for createDebugRunner is the wired-extractor {regions,chips}
    // — an INLINE object (the Eater 6502 case) passes straight through; a STRING
    // preset name ('PCXT8086') is bw-board's, resolved inside the boot path (the
    // floppy branch builds PCXT8086 itself), so it is not a machineConfig object
    // and is surfaced separately instead.
    let machineConfig = null;
    let machinePreset = null;
    if (isObj(cfg.machineConfig)) machineConfig = cfg.machineConfig;
    else if (isStr(cfg.machineConfig)) machinePreset = cfg.machineConfig;
    const externalXtBios = cfg.machine === 'i8086' && machinePreset === 'PCXT8086_FIRMWARE';
    if (externalXtBios && (bootSlotId !== 'floppy' || !cfg.slots.bios?.sha256)) {
        throw new Error('The XT firmware profile requires a floppy and a checksum-pinned BIOS.');
    }

    // Additional media a full boot needs beyond the primary image: the 386's
    // BIOS + VGA option ROM (bw-board marks the 386 `bios` slot required). These
    // are resolved here so the caller has every byte a boot needs; the i8086
    // boot path normally supplies its own XT BIOS.
    // A Linux kernel's initramfs is the same kind of companion: a `kernel`
    // boot needs its `initrd` before the first instruction runs — and its
    // `snapshot`, when the config has one, to open at the shell prompt.
    const xv6 = machinePreset === 'xv6-4m';
    if (xv6 && (cfg.machine !== 'i80386' || bootSlotId !== 'hdd' || !cfg.slots.filesystem || cfg.nativeBlocks)) {
        throw new Error('xv6 needs the functional 386 profile with a boot disk and a filesystem disk.');
    }
    const sdRef = TARGET_KIND[cfg.machine] === 'eater6502' && cfg.slots['sd-image'];
    const dos386 = cfg.machine === 'i80386' && ['dos-service', 'dos-boot'].includes(machinePreset);
    const companions = [];
    if (spectrumRoms) companions.push(...spectrumRoms.slice(1), 'tape', 'snapshot');
    if (externalXtBios) companions.push('bios');
    if (targetKind === 'riscv32') companions.push('initrd', 'snapshot');
    if (cfg.machine === 'i80386' && !dos386) {
        companions.push('bios', 'vga-rom');
        if (xv6) companions.push('filesystem');
        if (bootSlotId === 'floppy') companions.push('hdd');
        if (machinePreset === 'freedos-vga' && bootSlotId === 'hdd') companions.push('floppy');
    }
    if (sdRef) companions.push('sd-image');
    const extraSlots = companions.filter(id => id !== bootSlotId && cfg.slots[id]);
    const dosBoot = (TARGET_KIND[cfg.machine] === 'i8086' || dos386) && ['com', 'exe', 'disk'].includes(bootSlotId);
    const {cpmLaunch, cpmMount, dosMount} = cfg.provenance || {};
    const cpmEntries = bootSlotId === 'cpmsys' ? mountEntries(cpmMount, 'CP/M') : [];
    const dosEntries = dosBoot ? mountEntries(dosMount, 'DOS') : [];
    if (bootSlotId === 'cpmsys' && isStr(cpmLaunch) && !/^[A-Z0-9_~-]{1,8}\.COM$/i.test(cpmLaunch)) {
        throw new Error('Invalid CP/M program filename');
    }

    // Validate each image as it arrives so an invalid companion can stop
    // downloads even while the boot image is still in flight.
    let snapshotFormat;
    const [resolved, ...loaded] = await resolveMediaGroup([bootSlotId, ...extraSlots], signal, async (id, readSignal) => {
        const ref = cfg.slots[id];
        const image = await resolveSlot(ref, fetcher, id, readSignal, Boolean(spectrumRoms && id === 'tape'));
        if (id === 'bios' && externalXtBios && image.bytes.length !== 8192) {
            throw new Error('The XT firmware profile requires an 8 KiB BIOS.');
        }
        if (spectrumRoms?.includes(id) && image.bytes.length !== 16384) {
            throw new Error(`Spectrum ${id} must contain 16384 bytes`);
        }
        if (spectrumRoms && (id === 'tape' || id === 'snapshot')) {
            const {spectrumMediaSuffix, validateSpectrumTape, validateSpectrumSnapshot} =
                await import('./spectrum-file-input.js');
            readSignal?.throwIfAborted();
            const suffix = spectrumMediaSuffix(id, ref.url, true);
            if (id === 'tape') validateSpectrumTape(image.bytes, suffix);
            else {
                snapshotFormat = suffix.slice(1) || undefined;
                await validateSpectrumSnapshot(image.bytes, snapshotFormat, cfg.machine, readSignal);
            }
        }
        return image;
    });
    const media = Object.fromEntries(extraSlots.map((id, i) => [id, loaded[i]]));

    const bootMedia = {
        slot: bootSlotId,
        bytes: resolved.bytes,
        name: cfg.title || bootSlotId,
        profile: SLOT_PROFILE[bootSlotId] || null
    };
    if (machinePreset) bootMedia.machinePreset = machinePreset;
    if (targetKind === 'riscv32') {
        if (media.initrd) bootMedia.linuxInitrd = media.initrd.bytes;
        if (media.snapshot) bootMedia.linuxSnapshot = media.snapshot.bytes;
    }
    if (externalXtBios) bootMedia.i8086Bios = media.bios.bytes;
    if (cfg.machine === 'i80386' && extraSlots.length) {
        bootMedia.i80386Media = Object.fromEntries(extraSlots.map(id => [id, media[id].bytes]));
    }
    if (sdRef) {
        const {bytes} = media['sd-image'];
        bootMedia.sdImage = bytes;
    }
    if (spectrumRoms) {
        const entries = Object.fromEntries([...spectrumRoms, 'tape', 'snapshot']
            .filter(id => cfg.slots[id]).map(id => [id, id === bootSlotId ? resolved.bytes : media[id].bytes]));
        bootMedia.spectrum = {kind: cfg.machine, entries, ...(snapshotFormat && {snapshotFormat})};
    }
    if (cfg.machine === 'gpascal') bootMedia.profile = 'gpascal';
    if (bootSlotId === 'cpmsys' && isStr(cfg.provenance?.program?.name)) {
        bootMedia.name = cfg.provenance.program.name;
    }
    if (cfg.machine === 'i80386') {
        bootMedia.nativeBlocks = cfg.nativeBlocks === true;
        if (media.hdd && cfg.slots.hdd.geometry) bootMedia.i80386HddGeometry = {...cfg.slots.hdd.geometry};
    }
    const geometry = bootRef.geometry || (bootSlotId === 'floppy' && rawFloppyGeometry(resolved.bytes.length));
    if (geometry) bootMedia.geometry = {...geometry};
    // A ROM image states its own load address via the config; carry it so the
    // reset vector reads from real bytes (debug-runner's romAt path).
    if (typeof bootRef.romAt === 'number') bootMedia.romAt = bootRef.romAt;

    if (bootSlotId === 'cpmsys' && (isStr(cpmLaunch) || cpmMount)) {
        if (isStr(cpmLaunch)) {
            bootMedia.name = cpmFileName(cpmLaunch.toUpperCase());
            bootMedia.cpmLaunch = bootMedia.name.slice(0, -4);
        }
        // Check against the same primary filename the debugger mounts.
        const files = await resolveMounts(cpmEntries, 'CP/M', fetcher, signal, cpmFileName(bootMedia.name), bootMedia.bytes);
        bootMedia.cpmFiles = Object.fromEntries(files);
    }
    if (TARGET_KIND[cfg.machine] === 'i8086' || dos386) bootMedia.x86Variant = cfg.cpu.variant;
    if (dosBoot) {
        bootMedia.dosVariant = cfg.cpu.variant;
        if (cfg.provenance?.program?.max >= 100_000_000) bootMedia.dosFastStart = true;
        if (typeof cfg.provenance?.program?.args === 'string') bootMedia.dosArgs = cfg.provenance.program.args;
        const files = await resolveMounts(dosEntries, 'DOS', fetcher, signal);
        if (files.size) bootMedia.dosFiles = files;
    }

    if (cfg.machine === 'rp2040js' && bootSlotId === 'flash') {
        if (cfg.provenance?.program?.lineEnding === 'lf') bootMedia.picoConvertEol = true;
        const basicConsole = cfg.provenance?.program?.basicConsole;
        if (basicConsole === 'piccolo' || basicConsole === 'stefan') {
            bootMedia.picoBasicConsole = basicConsole;
            bootMedia.picoFlashStorage = picoFlashStorageFor(cfg.provenance?.program?.flashStorage, bootRef.sha256);
        } else if (cfg.provenance?.program?.startKey === '\r') {
            bootMedia.picoWakeOnPrompt = true;
            bootMedia.picoBasicConsole = 'bbc';
            if (bootRef.sha256?.toLowerCase() === PICOBB_FLASH.sha256) bootMedia.picoFlashStorage = PICOBB_FLASH;
        }
    }
    const warnings = [];

    // The i80386 boot path IS wired into lite's debug-runner now (attachI80386:
    // the fully-free 386 on the vendored LGPL Bochs BIOS + VGABios, booting a
    // FreeDOS floppy or hard disk and mirroring VGA video into the Widgets
    // pane). The pin bump landed bw-board's free-386 core, so activateConfig's
    // {targetKind, bootMedia, media} feed a real boot rather than a stub.

    // The panel widgets the manifest declared, and which one is the machine's
    // screen (the `source:'video'` display fed runner.video()). The host creates
    // these on the ControllerPanel and mirrors video into `videoWidget`; a
    // config that declares none has no screen widget (videoWidget: null), which
    // is correct for a serial-only or headless machine.
    const widgets = Array.isArray(cfg.widgets) ? [...cfg.widgets] : [];
    const addDefaultDisplay = (label, width, height) => {
        if (widgets.some(widget => widget.source === 'video')) return;
        const usedNames = new Set(widgets.map(widget => widget.name));
        let name = label;
        for (let suffix = 2; usedNames.has(name); suffix++) name = `${label} (${suffix})`;
        widgets.push({name, type: 'simplevga', source: 'video', config: {width, height}});
    };
    if (spectrumRoms) addDefaultDisplay(cfg.machine === 'zx128' ? 'ZX Spectrum 128K' : 'ZX Spectrum 48K', 288, 224);
    const program = cfg.provenance?.program;
    if (cfg.machine === 'eater6502' && bootSlotId === 'rom' && program?.framebuffer) {
        const grayFramebuffer = grayFramebufferSpec(machineConfig?.chips, program.framebuffer);
        const {publishAt} = grayFramebuffer;
        if (publishAt !== undefined && !machineConfig.regions?.some(region =>
            region.kind === 'ram' && !region.perm && publishAt >= region.start && publishAt <= region.end)) {
            throw new Error('The 65C02 framebuffer publication address must be in RAM');
        }
        const pacedConsole = machineConfig.chips.find(chip => chip.kind === 'acia' && chip.name === program.console)?.name;
        machineConfig = {...machineConfig, grayFramebuffer, pacedConsole};
        const {width, height} = grayFramebuffer;
        addDefaultDisplay(`${width} × ${height}`, width, height);
    }
    const videoWidgetDecl = widgets.find(w => w && w.source === 'video') || null;

    return {
        mode: 'functional',
        executionMode: cfg.executionMode,
        machine: cfg.machine,
        targetKind,
        bootMedia,
        machineConfig,
        machinePreset,
        quirks: cfg.quirks,
        media,
        widgets,
        videoWidget: videoWidgetDecl ? videoWidgetDecl.name : null,
        warnings,
        // The exact subset of createDebugRunner's options this config decides.
        // A caller merges its own `{vm, onChange}` and calls createDebugRunner.
        debugRunnerOptions: {targetKind, machineConfig, bootMedia}
    };
}
