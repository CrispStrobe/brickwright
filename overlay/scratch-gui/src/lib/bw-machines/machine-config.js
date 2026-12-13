// Machine Manager — the config schema (Machine Manager design §2, §8 step 1).
//
// A machine is a CONFIG, not a hardcoded flavor. This module is the ONE place
// that decides whether a config is well-formed and what its canonical shape is,
// so the GUI, the CLI and the Node tests all reject a bad config the same way
// (design §2: "Validation lives in one module … reused by GUI + CLI + a Node
// test"). It carries no image bytes — disk/ROM images are references
// (`{url, sha256, geometry?}`) fetched only on activation (design §2, §5).
//
// Framework-free: plain ES module, no React, no DOM. Safe to import in Node.

/** The three lanes are first-class (design §3). The engine already speaks them
 *  (`bw-i8086-execution.js`'s `['auto','functional','wired']`); the config MUST
 *  carry the choice so nobody tries to boot FreeDOS on a wired breadboard. */
export const EXECUTION_MODES = Object.freeze(['functional', 'wired', 'auto']);

/** Target kinds a config may name. Mirrors bw-board's media/target registry
 *  (machine-media.js `SLOTS`, debug-runner `selectDebugTargetKind`). Kept as a
 *  data list, not a hardcoded switch, so a new kind is one entry. */
export const MACHINE_KINDS = Object.freeze([
    'cp1',
    'i8086', 'i8088', 'i80186', 'i80286', 'i80386',
    'z80', 'zx48', 'zx128', 'eater6502', 'gpascal',
    // The RV32 machine. Its media-lab bundle is a Linux kernel (`kernel` slot)
    // plus an initramfs (`initrd` slot) — debug-runner's attachRiscV32Linux.
    'riscv32',
    // The RP2040 (Cortex-M0+). Its media-lab bundle is a pico-sdk `.uf2` in a
    // `flash` slot (PicoBB — BBC BASIC for the Pico) — booted via bw-board's
    // runRp2040Bundle path in debug-runner's attachRp2040jsBundle, with the
    // UART0 console on the debug panel's serial terminal.
    'rp2040js'
]);

/** The x86 family. A functional x86 machine boots a BIOS; the others do not,
 *  which is why the "a functional machine needs a BIOS" rule is x86-only (see
 *  the note on validate below). */
const X86_KINDS = Object.freeze(['i8086', 'i8088', 'i80186', 'i80286', 'i80386']);

/** Default CPU variant for a kind, when a config does not state one. The
 *  variant strings match run-dos.mjs / the i8086 machine presets. */
const DEFAULT_VARIANT = Object.freeze({
    cp1: '8049',
    i8086: '8086', i8088: '8088', i80186: '80186', i80286: '80286', i80386: '80386',
    z80: 'z80', zx48: 'z80', zx128: 'z80', eater6502: '6502', gpascal: '6502',
    riscv32: 'rv32imac', rp2040js: 'cortex-m0plus'
});

/** Slots that the matching debugger backend knows how to boot. */
const XT_BOOT_SLOTS = ['floppy', 'com', 'exe', 'disk', 'rom'];
const BOOT_SLOTS = {
    cp1: ['rom'],
    i8086: XT_BOOT_SLOTS, i8088: XT_BOOT_SLOTS, i80186: XT_BOOT_SLOTS, i80286: XT_BOOT_SLOTS,
    i80386: ['floppy', 'hdd', 'hd', 'disk', 'rom', 'bios'],
    z80: ['com', 'rom', 'cpmsys'],
    zx48: ['rom'], zx128: ['rom0'],
    eater6502: ['rom'], gpascal: ['rom'],
    riscv32: ['kernel'], rp2040js: ['flash']
};
const AT_PRESET_BOOT_SLOTS = {
    'dos-service': ['com', 'exe'],
    'dos-boot': ['disk'],
    'freedos-vga': ['floppy', 'hdd'],
    'xv6-4m': ['hdd']
};
const ROM_ADDRESS_LIMIT = {
    i8086: 0x100000, i8088: 0x100000, i80186: 0x100000,
    z80: 0x10000, eater6502: 0x10000, gpascal: 0x10000
};
const BOOT_PRIORITY = ['floppy', 'hdd', 'hd', 'com', 'exe', 'disk', 'rom', 'rom0', 'kernel', 'flash'];

function orderedSlots(slots, requested) {
    const present = Object.keys(slots);
    const preferred = Array.isArray(requested) ? requested.filter(id => present.includes(id)) : [];
    return [...new Set([...preferred, ...BOOT_PRIORITY.filter(id => present.includes(id)), ...present])];
}

/** Common raw PC floppy sizes, shared by local selection and fetched boot media. */
const RAW_FLOPPY_LAYOUTS = new Map([
    [360 * 1024, {cylinders: 40, sectors: 9}],
    [720 * 1024, {cylinders: 80, sectors: 9}],
    [1200 * 1024, {cylinders: 80, sectors: 15}],
    [1440 * 1024, {cylinders: 80, sectors: 18}]
]);

export function rawFloppyGeometry(byteLength) {
    const layout = RAW_FLOPPY_LAYOUTS.get(byteLength);
    return layout ? {...layout, heads: 2, bytesPerSector: 512} : null;
}

const isObj = v => v != null && typeof v === 'object' && !Array.isArray(v);
const isStr = v => typeof v === 'string' && v.length > 0;
const mediaUrl = ref => {
    const url = typeof ref === 'string' ? ref : ref?.url;
    if (typeof url === 'string' && url.trim()) return url;
    return typeof ref?.href === 'string' && ref.href.trim() ? ref.href : null;
};

/** Controller widget types that can receive an RGBA framebuffer via setVgaFrame. */
export const DISPLAY_WIDGET_TYPES = Object.freeze(['simplevga']);

/** Widget types that can STEER a machine (feed its keyboard). A widget whose
 *  `source` is `'keyIn'` is drained and its keys sent to `runner.keyIn`
 *  (design §4.5, the input counterpart of a `source:'video'` screen). */
export const INPUT_WIDGET_TYPES = Object.freeze(['keyboard', 'keypad']);

/** Coerce one panel-widget declaration to canonical shape. A widget names a
 *  `simplevga` (or other display) face the manifest wants placed, and — when
 *  `source: 'video'` — bound to the machine's framebuffer. `config`/`layout`
 *  pass through verbatim to bw-board's `addWidget(name, type, config, layout)`. */
function normalizeWidget(w) {
    if (!isObj(w)) return null;
    const name = isStr(w.name) ? w.name : null;
    const type = isStr(w.type) ? w.type : null;
    if (!name || !type) return null;
    return {
        name,
        type,
        config: isObj(w.config) ? {...w.config} : {},
        layout: isObj(w.layout) ? {...w.layout} : null,
        // 'video' = mirror runner.video() into this widget (the machine screen);
        // 'keyIn' = drain this input widget's keys into the machine (steering);
        // null/absent = a static or program-driven face the manifest just places.
        source: (w.source === 'video' || w.source === 'keyIn') ? w.source : null
    };
}

/** A stable, cheap id. `crypto.randomUUID` exists in browsers and Node ≥ 16.7;
 *  the fallback keeps this module usable in any host without throwing. */
function mintId() {
    const c = globalThis.crypto;
    if (c && typeof c.randomUUID === 'function') return c.randomUUID();
    // Non-cryptographic fallback — only reached where Web Crypto is absent.
    return 'm-' + Date.now().toString(36) + '-' +
        Math.random().toString(36).slice(2, 10);
}

/** Coerce one slot value to the canonical `{url, sha256, geometry}` reference.
 *  A bare string is read as a url (the media-lab manifests carry `{slot:
 *  filename}` — a filename is a relative url), so importers need not pre-shape. */
function normalizeSlot(value) {
    if (typeof value === 'string') return {url: mediaUrl(value), sha256: null, geometry: null};
    if (isObj(value)) {
        return {
            url: mediaUrl(value),
            sha256: isStr(value.sha256) ? value.sha256.toLowerCase() : null,
            geometry: isObj(value.geometry) ? {...value.geometry} : null,
            ...(value.bytes != null ? {bytes: value.bytes} : {}),
            // Keep the explicit ROM load address through repeated normalization
            // (activation and the store both normalize). Zero is meaningful;
            // omission leaves the target's existing default placement intact.
            ...(value.romAt != null ? {romAt: value.romAt} : {})
        };
    }
    return {url: null, sha256: null, geometry: null};
}

/**
 * Fill defaults and canonicalize shape WITHOUT judging validity. Idempotent:
 * `normalize(normalize(x))` deep-equals `normalize(x)`, so a store can round-trip
 * a config through export/import unchanged. Never mints an id (that is
 * `newMachineConfig`'s job) — a normalized config with no id keeps `id: null`.
 *
 * @param {object} cfg a partial or full machine config
 * @returns {object} a new object, keys in a stable order
 */
export function normalizeMachineConfig(cfg) {
    const c = isObj(cfg) ? cfg : {};
    const machine = isStr(c.machine) ? c.machine : null;

    const executionMode = c.executionMode ?? 'functional';

    const cpu = isObj(c.cpu) ? {...c.cpu} : {};
    if (!isStr(cpu.variant) && machine && DEFAULT_VARIANT[machine]) {
        cpu.variant = DEFAULT_VARIANT[machine];
    }

    const slots = Object.fromEntries(Object.entries(isObj(c.slots) ? c.slots : {}).map(([id, value]) =>
        [id, normalizeSlot(value)]));
    if (machine === 'i80386') {
        // A named slot takes precedence over the same ROM declared with the hardware.
        if (!Object.hasOwn(slots, 'bios') && isObj(c.bios) && mediaUrl(c.bios)) slots.bios = normalizeSlot(c.bios);
        if (!Object.hasOwn(slots, 'vga-rom') && isObj(c.video) && mediaUrl(c.video)) slots['vga-rom'] = normalizeSlot(c.video);
    }

    const bootOrder = orderedSlots(slots, c.bootOrder);

    const out = {
        id: isStr(c.id) ? c.id : null,
        title: isStr(c.title) ? c.title : '',
        executionMode,
        machine,
        cpu,
        nativeBlocks: c.nativeBlocks === undefined ? false : c.nativeBlocks,
        ram: isObj(c.ram) ? {...c.ram} : {},
        bios: isObj(c.bios) ? {...c.bios} : null,
        video: isObj(c.video) ? {...c.video} : null,
        slots,
        bootOrder,
        quirks: Array.isArray(c.quirks) ? [...c.quirks] : [],
        // `machineConfig` is the manifest's own machine preset: a STRING name
        // ('PCXT8086') the boot path resolves, or an inline `{regions, chips}`
        // (the Eater 6502 case). Carried verbatim — it is bw-board's language,
        // not ours to rewrite (design §2: "One schema, shared by GUI and CLI").
        machineConfig: c.machineConfig != null ? c.machineConfig : null,
        // Panel widgets the manifest declares (design §4.2 "manifests must
        // define the vga widget if needed"). A `source:'video'` widget is the
        // machine's screen: created on activate and fed runner.video() frames.
        // Dropped entries that lack a name+type (a display face is useless
        // without both) so a malformed one never reaches addWidget.
        widgets: Array.isArray(c.widgets)
            ? c.widgets.map(normalizeWidget).filter(Boolean) : [],
        // wired-only (design §3): where the circuit lives.
        circuit: isObj(c.circuit) ? {...c.circuit} : null,
        tags: Array.isArray(c.tags) ? [...c.tags] : [],
        provenance: isObj(c.provenance) ? {...c.provenance} : {}
    };
    return out;
}

/**
 * Judge a config. Returns collected reasons rather than throwing, so a UI can
 * show every problem at once and a test can assert on them.
 *
 * Per-mode boot essentials (design §8 step 1):
 *   - functional / auto: a known `machine`, a `cpu.variant`, and at least one
 *     bootable `slot` with a url. For an **i80386** additionally a BIOS source
 *     (a `bios` field or a `bios` slot) — bw-board marks the 386 `bios` slot
 *     `required: true` because no 386 BIOS is vendored (freedoom manifest note:
 *     "user-supplied AT+VGA BIOS ROMs"). Non-x86 and i8086 machines are NOT
 *     required to carry a BIOS: the i8086 boot path fetches the XT BIOS itself
 *     and a 6502/Z80 has none. This narrows the doc's blanket "functional:
 *     machine/cpu/bios/slots" to where a BIOS is actually a boot precondition.
 *   - wired: a `circuit.ref`. No slots/BIOS — a wired machine is realized from
 *     the breadboard, not booted from an image (design §3).
 *
 * @param {object} cfg
 * @returns {{ok: boolean, errors: string[]}}
 */
export function validateMachineConfig(cfg) {
    const errors = [];
    if (!isObj(cfg)) return {ok: false, errors: ['config must be an object']};

    if (!EXECUTION_MODES.includes(cfg.executionMode)) {
        errors.push(`executionMode must be one of ${EXECUTION_MODES.join('|')}` +
            ` (got ${JSON.stringify(cfg.executionMode)})`);
    }
    if (cfg.title != null && typeof cfg.title !== 'string') {
        errors.push('title must be a string');
    }
    if (cfg.machineConfig != null && !isStr(cfg.machineConfig) && !isObj(cfg.machineConfig)) {
        errors.push('machineConfig must be a preset name or a memory map object');
    }
    if (cfg.nativeBlocks !== undefined && typeof cfg.nativeBlocks !== 'boolean') {
        errors.push('nativeBlocks must be a boolean');
    } else if (cfg.nativeBlocks === true && cfg.machine !== 'i80386') {
        errors.push('nativeBlocks is available only for i80386 machines');
    }

    // These explicit real-mode profiles supply BIOS services rather than a
    // ROM BIOS. Keep direct program loading separate from actual DOS boot:
    // an arbitrary slot must never waive the full AT BIOS requirement.
    const dosBoot386 = cfg.machineConfig === 'dos-boot';
    const dos386 = cfg.machineConfig === 'dos-service' || dosBoot386;
    if (dos386) {
        const slots = isObj(cfg.slots) ? Object.keys(cfg.slots) : [];
        if (cfg.machine !== 'i80386' || cfg.cpu?.variant !== '80386' || cfg.executionMode !== 'functional') {
            errors.push(`${cfg.machineConfig} requires an explicit functional i80386 / 80386 machine`);
        }
        if (slots.length !== 1 || !(dosBoot386 ? ['disk'] : ['com', 'exe']).includes(slots[0]) || cfg.bios != null) {
            errors.push(`the 386 ${cfg.machineConfig} requires exactly one ${dosBoot386 ? 'disk' : 'COM or EXE'} slot and no BIOS`);
        }
        if (cfg.nativeBlocks === true) errors.push(`the 386 ${cfg.machineConfig} does not support native blocks`);
    }

    const mode = cfg.executionMode;
    if (usesWiredCircuit(cfg)) {
        if (!isObj(cfg.circuit) || !isStr(cfg.circuit.ref)) {
            errors.push('a wired machine requires circuit.ref');
        }
    } else if (mode === 'functional' || mode === 'auto') {
        if (!isStr(cfg.machine)) {
            errors.push('a functional machine requires a machine kind');
        } else if (!MACHINE_KINDS.includes(cfg.machine)) {
            errors.push(`unknown machine kind ${JSON.stringify(cfg.machine)}`);
        }
        if (!isObj(cfg.cpu) || !isStr(cfg.cpu.variant)) {
            errors.push('a functional machine requires cpu.variant');
        }
        const bootSlot = firstBootSlot(cfg);
        if (!bootSlot) {
            errors.push('a functional machine requires a bootable slot with a url');
        }
        const config = cfg.machineConfig;
        if (['eater6502', 'gpascal'].includes(cfg.machine) && cfg.slots?.['sd-image'] &&
            (bootSlot !== 'rom' || !Array.isArray(config?.regions) || !Array.isArray(config?.chips) ||
                !config.chips.some(chip => chip?.kind === 'sdcard'))) {
            errors.push('sd-image: a 65C02 ROM and an SD card in the machine map are required');
        }
        if (cfg.machine === 'i80386' && !dos386 && !hasBiosSource(cfg, bootSlot)) {
            errors.push('an i80386 machine requires a BIOS source ' +
                '(a bios field or a bios slot; no 386 BIOS is vendored)');
        }
        if (cfg.machine === 'i80386' && cfg.bios?.kind === 'supplied' &&
            !mediaUrl(cfg.slots?.bios) && !mediaUrl(cfg.bios)) {
            errors.push('a supplied BIOS requires an image reference');
        }
        if (cfg.machine === 'i80386' && cfg.video?.optionRom === 'supplied' &&
            !mediaUrl(cfg.slots?.['vga-rom']) && !mediaUrl(cfg.video)) {
            errors.push('a supplied VGA option ROM requires an image reference');
        }
    }

    // Slot shape: whatever mode, a declared slot that carries no url is a
    // silent dead reference — name it.
    if (isObj(cfg.slots)) {
        for (const [id, ref] of Object.entries(cfg.slots)) {
            const name = `slot ${JSON.stringify(id)}`;
            if (!mediaUrl(ref)) errors.push(`${name} has no url`);
            if (ref?.bytes != null && (!Number.isSafeInteger(ref.bytes) || ref.bytes < 0)) {
                errors.push(`${name} byte count must be a nonnegative integer`);
            }
            if (ref?.romAt != null && (!Number.isInteger(ref.romAt) || ref.romAt < 0 || ref.romAt > 0xffffffff)) {
                errors.push(`${name} ROM load address must be an unsigned 32-bit integer`);
            } else if (id === 'rom' && ref?.romAt >= ROM_ADDRESS_LIMIT[cfg.machine]) {
                errors.push(`${name} ROM load address is outside the ${cfg.machine} address space`);
            }
        }
    }

    // Widget declarations: each face needs a name and a type, names must be
    // unique (a panel keys widgets by name — a dup silently overwrites), and a
    // widget the manifest binds to the machine's video (`source:'video'`) must
    // be a display face — a joystick cannot show a framebuffer.
    if (cfg.widgets != null) {
        if (!Array.isArray(cfg.widgets)) {
            errors.push('widgets must be an array');
        } else {
            const seen = new Set();
            cfg.widgets.forEach((w, i) => {
                if (!isObj(w) || !isStr(w.name) || !isStr(w.type)) {
                    errors.push(`widget[${i}] needs a name and a type`);
                    return;
                }
                if (seen.has(w.name)) errors.push(`duplicate widget name ${JSON.stringify(w.name)}`);
                seen.add(w.name);
                if (w.source === 'video' && !DISPLAY_WIDGET_TYPES.includes(w.type)) {
                    errors.push(`widget ${JSON.stringify(w.name)} has source:'video'` +
                        ` but type ${JSON.stringify(w.type)} is not a display face that accepts RGBA video`);
                }
                if (w.source === 'keyIn' && !INPUT_WIDGET_TYPES.includes(w.type)) {
                    errors.push(`widget ${JSON.stringify(w.name)} has source:'keyIn'` +
                        ` but type ${JSON.stringify(w.type)} is not an input face`);
                }
            });
        }
    }

    return {ok: errors.length === 0, errors};
}

export function usesWiredCircuit(cfg) {
    return cfg.executionMode === 'wired' ||
        (cfg.executionMode === 'auto' && isObj(cfg.circuit) && !firstBootSlot(cfg));
}

export function firstBootSlot(cfg) {
    if (!isObj(cfg.slots)) return null;
    if (!Object.hasOwn(BOOT_SLOTS, cfg.machine)) return null;
    const preset = cfg.machineConfig;
    const allowed = cfg.machine === 'i80386' && typeof preset === 'string' && Object.hasOwn(AT_PRESET_BOOT_SLOTS, preset)
        ? AT_PRESET_BOOT_SLOTS[preset] : BOOT_SLOTS[cfg.machine];
    return orderedSlots(cfg.slots, cfg.bootOrder).find(id => allowed.includes(id) && mediaUrl(cfg.slots[id])) ?? null;
}

function hasBiosSource(cfg, bootSlot) {
    return bootSlot === 'rom' ||
        Boolean(mediaUrl(cfg.slots?.bios) || (isObj(cfg.bios) && (mediaUrl(cfg.bios) || isStr(cfg.bios.kind))));
}

/**
 * Factory: a normalized config with a freshly minted `id`. The one way to
 * create a machine so every machine has a stable local id (design §2).
 *
 * @param {object} [partial] any subset of the schema
 * @returns {object} a normalized config with `id` set
 */
export function newMachineConfig(partial = {}) {
    const normalized = normalizeMachineConfig(partial);
    if (!isStr(normalized.id)) normalized.id = mintId();
    return normalized;
}

export const virtual8086Presets = [
    ['Serial Shell', 'serial-monitor', 'serialshell'], ['Keyboard Echo', 'keyboard-demo', 'kbddemo'],
    ['Timer + Keyboard', 'desk-demo', 'deskdemo'], ['Blink (GPIO)', 'blink-demo', 'blink'],
    ['Timer Tick', 'timer-demo', 'timerdemo']
];

export const graphics8086Presets = [
    ['CGA Text Demo', 'cga-demo', 'cgademo'], ['CGA Graphics', 'cga-gfx-demo', 'cgademo'],
    ['VGA 256-colour', 'vga-demo', 'vgademo'], ['Hercules Mono', 'hercules-demo', 'hercdemo'],
    ['EGA 16-colour', 'ega-demo', 'egademo']
];

export function i8086RomPreset (title, name, profile) {
    return {
        config: newMachineConfig({
            title, machine: 'i8086', executionMode: 'functional',
            slots: {rom: {url: `static/roms/i8086-${name}.bin`}}, bootOrder: ['rom']
        }),
        options: {i8086RomProfile: profile}
    };
}
