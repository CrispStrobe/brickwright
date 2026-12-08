// Machine Manager — run a machine config in the GUI (design §8 step 2, §4.2).
//
// The "run this machine" action, shared by the manager UI and the quick-picker.
// It adds NO new runner path: it resolves a config's media with activateConfig
// (fetch + sha-verify only on activation) and hands the bytes to the debug
// panel's EXISTING boot path via the `bw-machine-media-load` event — the same
// event the Machine Loader already dispatches. The one thing it adds to that
// event is the config's declared screen `widgets`, so a machine that names a
// `source:'video'` display mirrors its framebuffer into the Widgets pane
// (debug-panel starts the mirror after boot).
//
// Framework-free: the event dispatch and the image fetcher are both injectable,
// so a Node test drives this without a DOM or the network.

import {cpmFileName} from '../bw-debug/cpm-z80.js';
import {GPASCAL_ROM_SHA256} from './gpascal.js';
import {activateConfig, defaultImageFetcher, sha256Hex} from './activate.js';
import {createMachineLaunchControl} from './machine-launch-control.js';
import {picoBasicProfileCommands} from './pico-basic-source.js';
import {ubasicSource} from './ubasic-source.js';
const isCurrentLaunch = ({signal, isCurrent}) =>
    !signal?.aborted && (typeof isCurrent !== 'function' || isCurrent());

export function runCpmCom(config, bytes, opts = {}) {
    if (config?.machine !== 'z80') throw new Error('CP/M executables require a Z80 machine.');
    const url = 'local-media:compiled.com';
    const slots = config.slots || {};
    const primary = config.bootOrder?.find(id => slots[id]);
    const slot = slots.cpmsys && primary !== 'com' ? 'cpmsys' : 'com';
    const compiled = {...config, slots: {...slots, [slot]: {url}}, bootOrder: [slot]};
    if (slot === 'cpmsys') {
        const {cpmLaunch: declaredName, cpmMount} = config.provenance || {};
        const cpmLaunch = typeof declaredName === 'string' && declaredName ? declaredName : 'PROG.COM';
        const primaryNames = new Set([cpmLaunch.toUpperCase(), cpmFileName(cpmLaunch)]);
        const companions = cpmMount && typeof cpmMount === 'object' && !Array.isArray(cpmMount)
            ? Object.fromEntries(Object.entries(cpmMount).filter(([name]) => !primaryNames.has(name.toUpperCase())))
            : cpmMount;
        compiled.provenance = {...config.provenance, cpmLaunch, cpmMount: companions};
    }
    return runMachineConfig(compiled, {
        ...opts,
        fetcher: (ref, options) => ref.url === url ? {bytes} : (opts.fetcher || defaultImageFetcher)(ref, options)
    });
}

/** Boot the reviewed interpreter with the editor worksheet as a CP/M disk file. */
export function runCpmForth(config, source, opts = {}) {
    const provenance = config.provenance;
    const mount = Object.entries(provenance?.cpmMount || {});
    if (config.machine !== 'z80' || typeof provenance?.cpmLaunch !== 'string' ||
        provenance.cpmLaunch.toUpperCase() !== 'FORTH.COM' ||
        !mount.some(([name, ref]) => name.toUpperCase() === 'PROG.FTH' && ref)) {
        throw new Error('This machine does not declare a CP/M Forth worksheet.');
    }
    // CP/M zForth discards CR and reserves byte 0x1A for record padding.
    // Its 128-byte line buffer silently drops bytes on longer lines.
    const normalized = source.replace(/\r\n?/g, '\n');
    if (/[^\t\n\x20-\x7e]/.test(normalized)) throw new Error('CP/M Forth requires ASCII source.');
    const longLine = normalized.split('\n').findIndex(line => line.length > 127);
    if (longLine !== -1) throw new Error(`CP/M Forth line ${longLine + 1} exceeds 127 bytes.`);
    const url = 'local-media:PROG.FTH';
    const cpmMount = Object.fromEntries(mount.filter(([name]) => name.toUpperCase() !== 'PROG.FTH'));
    const worksheet = {...config, provenance: {...provenance, cpmMount: {...cpmMount, 'PROG.FTH': {url}}}};
    const bytes = new TextEncoder().encode(normalized);
    return runMachineConfig(worksheet, {
        ...opts,
        fetcher: (ref, options) => ref.url === url ? {bytes} : (opts.fetcher || defaultImageFetcher)(ref, options)
    });
}

/**
 * Boot a machine config.
 *
 * @param {object} config a machine config (normalized+validated by activateConfig)
 * @param {object} [opts]
 * @param {(detail: object) => void} [opts.dispatch] emit the media-load event
 *   (default: a `bw-machine-media-load` CustomEvent on the global)
 * @param {(ref: object, options: {signal?: AbortSignal}) => Promise<{bytes: Uint8Array}>} [opts.fetcher] image fetcher
 * @param {() => boolean} [opts.isCurrent] retain ownership through attachment and queued autostart
 * @param {AbortSignal} [opts.signal] cancel a pending launch, including lazy attachment
 * @returns {Promise<object>} `{mode:'wired', activated}` for a wired machine
 *   (realized in the circuit designer, not booted here), else
 *   `{mode:'functional', activated, detail}` where `detail` is the event payload;
 *   `{mode:'cancelled'}` if ownership was revoked before launch, with
 *   `activated` included if media resolution completed.
 */
export async function runMachineConfig(config, opts = {}) {
    const launchSignal = opts.signal;
    if (!isCurrentLaunch(opts)) return {mode: 'cancelled'};
    const dispatch = typeof opts.dispatch === 'function'
        ? opts.dispatch
        : detail => {
            if (typeof globalThis.dispatchEvent !== 'function' ||
                typeof globalThis.CustomEvent !== 'function') {
                throw new Error('no DOM event target to boot the machine on');
            }
            globalThis.dispatchEvent(new globalThis.CustomEvent('bw-machine-media-load', {detail}));
        };

    let activated;
    try {
        activated = await activateConfig(config, {fetcher: opts.fetcher, signal: launchSignal});
    } catch (error) {
        if (!isCurrentLaunch(opts)) return {mode: 'cancelled'};
        throw error;
    }
    // The same owner must survive media resolution, the panel's lazy imports,
    // OS ROM loading, and any queued program launch at the guest's prompt.
    const launchControl = createMachineLaunchControl({isCurrent: opts.isCurrent, signal: launchSignal});
    if (!isCurrentLaunch(opts)) return {mode: 'cancelled', activated};

    // A wired machine is realized on the breadboard/circuit designer, not booted
    // from an image here (design §3). Hand the descriptor back for the caller to
    // route into the designer; nothing to dispatch.
    if (activated.mode === 'wired') {
        return {mode: 'wired', activated};
    }

    let bm = activated.bootMedia;
    if (opts.smallCSource != null) {
        if (activated.targetKind !== 'i8086' || bm.slot !== 'exe' || !bm.dosFiles) {
            throw new Error('Small-C needs an 8086 DOS toolchain.');
        }
        try {
            const {buildSmallC} = await import('../bw-debug/small-c-dos.js');
            if (!isCurrentLaunch(opts)) return {mode: 'cancelled', activated};
            const bytes = await buildSmallC(bm.bytes, bm.dosFiles, opts.smallCSource, launchSignal);
            bm = {...bm, bytes, name: 'PROG.EXE', dosArgs: undefined, dosFiles: undefined};
        } catch (error) {
            if (!isCurrentLaunch(opts)) return {mode: 'cancelled', activated};
            throw error;
        }
    }
    if (!isCurrentLaunch(opts)) return {mode: 'cancelled', activated};
    const detail = {
        slotId: bm.slot,
        bytes: bm.bytes,
        kind: activated.targetKind,
        profile: activated.targetKind === 'i8086' && bm.slot === 'rom'
            ? opts.i8086RomProfile || bm.profile || null : bm.profile || null,
        name: bm.name || null,
        nativeBlocks: bm.nativeBlocks === true,
        machinePreset: activated.machinePreset || null,
        // The declared screen widget rides here so debug-panel mirrors video
        // into the Widgets pane; an empty array simply means no screen (video
        // stays in the Debug instrument).
        widgets: Array.isArray(activated.widgets) ? activated.widgets : []
    };
    if (launchControl) detail.launchControl = launchControl;
    if (opts.codeRoute) detail.codeRoute = opts.codeRoute;
    // A Z80 ROM built by Code's hosted SDCC, or an ACK CP/M or DOS program
    // built with line numbers, may come with its source map.
    if (opts.romDebugInfo && ['z80', 'i8086'].includes(detail.kind)) {
        detail.romDebugInfo = opts.romDebugInfo;
        detail.sourceBreakpoints = Array.isArray(opts.sourceBreakpoints) ? [...opts.sourceBreakpoints] : [];
    }
    if (opts.onGPascalReady) {
        const valid = config.machine === 'gpascal' && detail.profile === 'gpascal' && bm.slot === 'rom' &&
            await sha256Hex(bm.bytes) === GPASCAL_ROM_SHA256;
        if (!isCurrentLaunch(opts)) return {mode: 'cancelled', activated};
        if (!valid) {
            throw new Error('The G-Pascal Code lesson requires the original 32 KiB v4.07 ROM (SHA-256 ' +
                GPASCAL_ROM_SHA256 + ').');
        }
        detail.onGPascalReady = opts.onGPascalReady;
    }
    if (opts.ackDos386 && detail.kind === 'i80386' && detail.machinePreset === 'freedos-vga') {
        detail.ackDos386 = opts.ackDos386;
    }
    if (opts.taliRecovery) {
        if (detail.kind !== 'eater6502' || bm.slot !== 'rom') throw new Error('Tali Forth recovery requires a 65C02 ROM.');
        detail.taliRecovery = opts.taliRecovery;
    }
    if (bm.cpmLaunch) detail.cpmLaunch = bm.cpmLaunch;
    if (bm.cpmFiles) detail.cpmFiles = bm.cpmFiles;
    if (opts.autoLoadOpenSe && (bm.spectrum?.kind !== 'zx48' || !bm.spectrum.entries.tape)) {
        throw new Error('OpenSE BASIC startup requires a Spectrum 48K tape.');
    }
    if (bm.spectrum) detail.spectrum = opts.autoLoadOpenSe
        ? {...bm.spectrum, autoLoadOpenSe: true} : bm.spectrum;
    if (bm.sdImage) detail.sdImage = bm.sdImage;
    if (bm.picoWakeOnPrompt) detail.picoWakeOnPrompt = true;
    if (bm.picoConvertEol) detail.picoConvertEol = true;
    if (bm.picoBasicConsole) detail.picoBasicConsole = bm.picoBasicConsole;
    if (bm.picoFlashStorage) detail.picoFlashStorage = bm.picoFlashStorage;
    if (opts.picoBasicSource != null) {
        if (!bm.picoBasicConsole || detail.kind !== 'rp2040js' || bm.slot !== 'flash') {
            throw new Error('BASIC source needs compatible Pico UART firmware.');
        }
        detail.picoBasicCommands = picoBasicProfileCommands(opts.picoBasicSource,
            {dialect: bm.picoBasicConsole, library: opts.picoBasicLibrary});
    }
    if (bm.dosFastStart) detail.dosFastStart = true;
    if (bm.x86Variant) detail.x86Variant = bm.x86Variant;
    if (bm.dosVariant) detail.dosVariant = bm.dosVariant;
    if (bm.dosArgs) detail.dosArgs = bm.dosArgs;
    if (bm.dosFiles) detail.dosFiles = bm.dosFiles;
    if (opts.dosSource) {
        const {text} = opts.dosSource;
        const name = typeof opts.dosSource.name === 'string' ? opts.dosSource.name.toUpperCase() : null;
        if (activated.targetKind !== 'i8086' || !['com', 'exe'].includes(bm.slot) || !bm.dosFiles?.has(name)) {
            throw new Error('The DOS image does not declare this program file.');
        }
        detail.dosFiles = new Map(bm.dosFiles).set(name, new TextEncoder().encode(ubasicSource(text)));
    }
    if (typeof bm.romAt === 'number') detail.romAt = bm.romAt;
    if (bm.geometry) detail.geometry = {...bm.geometry};
    // A Linux kernel boots WITH its initramfs: both were fetched and
    // sha256-checked by activateConfig; the kernel is `bytes`, this is the rest.
    if (activated.media && activated.media.initrd && activated.media.initrd.bytes) {
        detail.linuxInitrd = activated.media.initrd.bytes;
    }
    // ...and, with a `snapshot` slot, opens at the shell prompt (bw-board
    // restores the snapshot on top of exactly these kernel + initramfs bytes).
    if (activated.media && activated.media.snapshot && activated.media.snapshot.bytes) {
        detail.linuxSnapshot = activated.media.snapshot.bytes;
    }
    if (activated.targetKind === 'i8086' && activated.machinePreset === 'PCXT8086_FIRMWARE') {
        detail.i8086Bios = activated.media.bios.bytes;
    }
    if (activated.targetKind === 'i80386') {
        for (const slot of ['bios', 'vga-rom', 'hdd', 'floppy', 'filesystem']) {
            const bytes = activated.media?.[slot]?.bytes;
            if (bytes) (detail.i80386Media ||= {})[slot] = bytes;
        }
        if (bm.i80386HddGeometry) detail.i80386HddGeometry = bm.i80386HddGeometry;
    }
    // An inline machineConfig ({regions,chips}) — the Eater 6502 case — carries
    // the program's hardware as `chips`; a string preset (PCXT8086) is built by
    // the boot path itself and needs nothing here.
    if (activated.machineConfig && Array.isArray(activated.machineConfig.chips)) {
        detail.chips = activated.machineConfig.chips;
    }
    if (Array.isArray(activated.machineConfig?.regions)) {
        if (activated.targetKind === 'eater6502') detail.machineConfig6502 = activated.machineConfig;
        if (activated.targetKind === 'i8086') detail.machineConfig8086 = activated.machineConfig;
        if (activated.targetKind === 'z80') detail.machineConfigZ80 = activated.machineConfig;
    }

    // DOM event listeners cannot return a Promise to dispatchEvent(). For the
    // browser machine routes below, wait for the panel's actual attach result so a
    // failed ROM/media load remains visible in Machine Manager. Injected
    // dispatchers keep the old synchronous contract unless a test opts in.
    const serialMachine = ['z80', 'rp2040js', 'eater6502', 'riscv32'].includes(activated.targetKind);
    if (serialMachine) detail.machineView = activated.videoWidget || opts.controllerConsole ? 'controller' : 'debugger';
    const xv6 = activated.machinePreset === 'xv6-4m';
    if (xv6 || (activated.targetKind === 'i80386' && activated.videoWidget && opts.controllerConsole)) {
        detail.machineView = 'controller';
    }
    const awaitBoot = (activated.machinePreset === 'freedos-vga' || xv6 || serialMachine ||
        (activated.targetKind === 'i80386' && ['dos-service', 'dos-boot'].includes(activated.machinePreset)) ||
        (activated.targetKind === 'i80386' && ['bios', 'floppy', 'hdd'].includes(bm.slot)) ||
        (activated.targetKind === 'i8086' && ['rom', 'com', 'exe', 'floppy', 'disk'].includes(bm.slot))) &&
        (opts.awaitBoot ?? typeof opts.dispatch !== 'function');
    let completion = null;
    let timer = null;
    let cancelCompletion = null;
    if (awaitBoot) {
        completion = new Promise((resolve, reject) => {
            let settled = false;
            const settle = (error, accepted = true) => {
                if (settled) return;
                settled = true;
                clearTimeout(timer);
                launchSignal?.removeEventListener('abort', cancelCompletion);
                if (!isCurrentLaunch(opts)) {
                    error = null;
                    accepted = false;
                }
                launchControl?.release(Boolean(error) || !accepted, error);
                delete detail.bootCompletion;
                if (error) reject(error);
                else resolve(accepted);
            };
            cancelCompletion = () => settle(null, false);
            detail.bootCompletion = {resolve: () => settle(null), reject: settle, cancel: cancelCompletion};
            timer = setTimeout(() => settle(new Error('timed out waiting for the machine to attach')), 60000);
            if (launchControl) launchControl.onRelease = (cancelled, error) => {
                launchSignal?.removeEventListener('abort', cancelCompletion);
                if (error) settle(error);
                else if (cancelled) cancelCompletion();
            };
            launchSignal?.addEventListener('abort', cancelCompletion, {once: true});
        });
    }
    try {
        dispatch(detail);
    } catch (error) {
        cancelCompletion?.();
        launchControl?.release(true);
        // Dispatch can acknowledge a failure synchronously before throwing its
        // own exception. Observe both paths without leaving a rejected promise.
        await completion?.catch(() => {});
        throw error;
    }
    if (completion && !(await completion)) return {mode: 'cancelled', activated};
    return {mode: 'functional', activated, detail};
}
