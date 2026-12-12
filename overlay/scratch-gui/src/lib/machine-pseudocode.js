const profiles = {
    z80: {
        id: 'pseudocode-z80-rom', label: 'Z80 ROM · SDCC', testId: 'bw-run-pseudocode-z80',
        runLabel: 'Run Pseudocode on Z80', runLabelDe: 'Pseudocode auf Z80 ausführen'
    },
    riscv32: {
        id: 'pseudocode-riscv-console', label: 'RISC-V console · GCC', testId: 'bw-run-pseudocode-riscv',
        runLabel: 'Run Pseudocode on RISC-V', runLabelDe: 'Pseudocode auf RISC-V ausführen'
    },
    eater6502: {
        id: 'pseudocode-eater6502-rom', label: 'Eater 6502 ROM · cc65', testId: 'bw-run-pseudocode-eater6502',
        runLabel: 'Run Pseudocode on Eater 6502', runLabelDe: 'Pseudocode auf Eater 6502 ausführen'
    }
};
profiles.w65c02 = profiles.eater6502;

export const machinePseudocodeProfileFor = device => Object.hasOwn(profiles, device) ? profiles[device] : null;

export function nativeBenchBlocksDevice (runtime) {
    const device = runtime?.stc?.device;
    if (device !== 'z80' && device !== 'riscv32') return null;
    return runtime.targets?.some(target => target.isOriginal !== false &&
        target.blocks?.getScripts().some(id => target.blocks.getBlock(id)?.opcode === 'event_whenflagclicked')) ? device : null;
}

const sourceError = message => Object.assign(new Error(message), {reason: 'source'});

// Both pickers run the Eater ROM and share its Pseudocode device model.
const sourceDevice = device => device === 'w65c02' ? 'eater6502' : device;

export function lowerMachinePseudocode (SB3Creator, source, device, {z80Ports} = {}) {
    if (!machinePseudocodeProfileFor(device)) throw sourceError('Select a machine with a native Pseudocode profile.');
    const creator = new SB3Creator();
    const text = /^\s*DEVICE\s+/im.test(source) ?
        source.replace(/^([ \t]*DEVICE[ \t]+)W65C02\b/im, '$1EATER6502') :
        'DEVICE ' + sourceDevice(device).toUpperCase() + '\n' + source;
    let project;
    try {
        project = creator.parse(text);
    } catch (error) {
        throw sourceError(error.message);
    }
    if (creator.warnings?.length) throw sourceError(creator.warnings.join('\n'));
    return lowerMachineBlockProject(creator, project, device, {z80Ports});
}

export function lowerMachineBlockProject (creator, project, device, {z80Ports} = {}) {
    if (!machinePseudocodeProfileFor(device)) throw sourceError('Select a machine with a native Pseudocode profile.');
    if (project.stc?.device !== sourceDevice(device)) {
        throw sourceError('The DEVICE declaration must match the selected machine (' + device + ').');
    }
    if (device === 'riscv32') {
        const {c, reasons} = creator.generateRiscvC(project);
        if (!c) throw sourceError(reasons.join('\n'));
        return c;
    }
    if (device === 'eater6502' || device === 'w65c02') {
        const c = creator.generateC(project, {debug: false});
        if (creator._cWarnings?.length) throw sourceError(creator._cWarnings.join('\n'));
        return c;
    }
    const blocks = project.targets.flatMap(target => Object.values(target.blocks));
    if (blocks.filter(block => block.opcode === 'event_whenflagclicked').length !== 1) {
        throw sourceError('Z80 ROM Pseudocode requires one WHEN flag clicked script.');
    }
    if (blocks.some(block => block.opcode === 'stc12_print')) {
        throw sourceError('The Z80 ROM Pseudocode profile has no terminal output.');
    }
    const pins = project.stc.pins || [];
    for (const {name, direction, where} of pins) {
        if (!((direction === 'output' && /^OUT[0-7]$/i.test(where)) ||
            (direction === 'input' && /^IN[0-7]$/i.test(where)))) {
            throw sourceError('Z80 pin "' + name + '" must use OUT0–OUT7 for OUTPUT or IN0–IN7 for INPUT.');
        }
    }
    if (z80Ports && blocks.some(block => block.opcode === 'stc12_read') &&
        !z80Ports.some(port => port.kind === 'buffer' && port.at === 0)) {
        throw sourceError('This program reads a pin and requires a port 0 input buffer.');
    }
    const code = creator.generateC(project, {debug: false});
    if (creator._cWarnings?.length) throw sourceError(creator._cWarnings.join('\n'));
    return code;
}
