// SPDX-License-Identifier: BSD-3-Clause
// Source admission for the first compiled-app profile. This module emits C;
// it neither provides a graphical host nor claims a distributable binary.
import {CompileError, compileSource, parseCompilerSource} from './compiler/index.mjs';
import {GRAPHICS_ABI_VERSION, GRAPHICS_OPERATIONS, graphicsOperationRevision} from './graphics-protocol.mjs';
import {CompiledAppError} from './compiled-app-descriptor.mjs';

export const COMPILED_APP_HOSTS = Object.freeze(['native-pipe', 'direct-c-v1']);

const profile = 'bbc-aot-v1';
const unsupportedKeywords = new Set([
    'SYS', 'OSCLI', 'EVAL', 'CHAIN', 'RUN', 'INSTALL', 'LIBRARY', 'CALL', 'USR',
    'PAGE', 'HIMEM', 'LOMEM', 'TOP', 'TIME$', 'OPENIN', 'OPENOUT', 'OPENUP',
    'BGET', 'BPUT', 'CLOSE', 'EOF', 'EXT', 'PTR'
]);
const unsupportedParserCodes = new Set([
    'forbidden-feature', 'unsupported-sys-call', 'unsupported-system-variable',
    'unsupported-memory-profile', 'unsupported-raw-memory', 'unsupported-file-io',
    'unsupported-chain', 'unsupported-install', 'unsupported-library-form',
    'unsupported-os-command', 'unsupported-eval', 'unsupported-assembler',
    'unsupported-call', 'unsupported-indirect-call', 'unsupported-event-handler'
]);
const unsupportedNodes = new Set([
    'event-trap', 'event-value', 'host-value', 'eval', 'chain', 'install',
    'os-command', 'oscli', 'lowercase', 'assembler', 'call-statement',
    'routine-address', 'routine-ref', 'routine-cell', 'indirect-call', 'indirect-procedure',
    'fn-entry', 'struct-value', 'struct-member-address', 'struct-offset', 'struct-repoint'
]);
const boardRoutines = new Set([
    'PROCpinMode', 'PROCdigitalWrite', 'PROCdigitalToggle', 'PROCdelay', 'FNdigitalRead', 'FNmillis'
]);
const capabilityByOperation = new Map([
    [1, 'bbc.vdu'], [2, 'bbc.vdu'], [3, 'bbc.keyboard'], [4, 'bbc.keyboard'],
    [5, 'bbc.mouse'], [6, 'clock'], [7, 'bbc.sound'], [8, 'bbc.sound'],
    [9, 'bbc.sound'], [10, 'bbc.mouse'], [11, 'bbc.mouse'], [12, 'bbc.mouse'],
    [13, 'bbc.vdu'], [14, 'bbc.vdu'], [15, 'bbc.vdu'], [16, 'bbc.vdu']
]);

function routineKey(node) {
    return node.key ?? node.name + ((node.paren ?? (node.kind === 'definition'
        ? node.params.length > 0 : node.args?.length > 0)) ? '(' : '');
}

function admittedInkeyArgument(node) {
    // Parentheses are already removed by the parser. Only unary signs may
    // surround the literal: evaluating arbitrary BASIC expressions here would
    // duplicate its numeric semantics and still not bound dynamic values.
    let sign = 1;
    while (node?.kind === 'unary' && (node.op === '+' || node.op === '-')) {
        if (node.op === '-') sign = -sign;
        node = node.value;
    }
    if (node?.kind !== 'number') return false;
    const value = sign * Number(node.value);
    // Signed-32 conversion happens before the host receives the argument.
    // This range prevents a wide positive literal wrapping to -256, whose
    // console-identity fast path differs from the graphics provider's path.
    return Number.isInteger(value) && value >= -255 && value <= 2147483647;
}

function refusal(message, token, filename, code = 'unsupported-app-feature') {
    return new CompileError(`${profile}: ${message}`, token, filename, code);
}

function remapUnsupported(error, filename) {
    if (!(error instanceof CompileError) || !unsupportedParserCodes.has(error.code)) throw error;
    const message = error.diagnostics[0].message;
    const result = refusal(message, error, filename);
    result.compilerCode = error.code;
    throw result;
}

/** Compile source admitted by a normalized bbc-aot-v1 descriptor.
 *
 * Every program requires bbc.vdu, including text-only programs. Operations are
 * a static upper bound across all branches and definitions, not an execution
 * trace. INPUT additionally needs a byte input stream; it does not use GET's
 * typed graphics operation. Ordinary ON ERROR is supported and graphics may
 * then negotiate Escape reporting (operation 21). Platform event traps are
 * outside this first profile. INKEY/INKEY$ accept only integer literals from
 * -255 to 2147483647, with parentheses/unary signs; other forms could query
 * interpreter identity through a spelling-dependent compiler/host route.
 * RND requires clock even with an explicit negative seed: its runtime reads
 * the initial clock before applying that seed.
 *
 * native-pipe retains the existing process-lifetime main/exit contract.
 * direct-c-v1 exports a callable entry accepting one run per process and
 * returns BASIC termination to its C caller through the app host interface.
 * Its optional control entry adds cooperative, non-catchable cancellation;
 * it does not provide renderer shutdown, allocation cleanup or restart.
 * The returned compiler metadata describes that unit, not its eventual host
 * or linked dependency closure. No interpreter fallback is selected here.
 */
export function compileAppSource(source, descriptor, {host = 'native-pipe'} = {}) {
    if (!COMPILED_APP_HOSTS.includes(host))
        throw new CompiledAppError('unsupported-app-host',
            `Expected one of ${COMPILED_APP_HOSTS.join(', ')}`, {stage: 'options', field: 'host'});
    if (!descriptor || descriptor.profile !== profile || descriptor.target !== 'linux-x64' ||
        descriptor.numericProfile !== 'binary64' || descriptor.encoding !== 'latin1' ||
        typeof descriptor.entry !== 'string' || !Array.isArray(descriptor.capabilities))
        throw new TypeError('compileAppSource requires a normalized bbc-aot-v1 linux-x64 binary64 Latin-1 descriptor');
    const filename = descriptor.entry;
    let parsed;
    try {
        // Admission parsing permits these families only to identify real
        // syntax and its locations. They are refused below, before C emission.
        // No libraries are supplied, and no parsed source is executed.
        parsed = parseCompilerSource(source, {filename, nativeHost: true, allowFileIO: true,
            memoryRefusal: null, sysRefusal: null, chainRefusal: null});
    } catch (error) {
        remapUnsupported(error, filename);
    }
    const {parser, main} = parsed;
    for (const token of parser.tokens) {
        if (token.kind === 'oscommand' || token.kind === 'sysvar' ||
            (token.kind === 'keyword' && unsupportedKeywords.has(token.value)))
            throw refusal(`${token.kind === 'oscommand' ? 'star commands' : token.value} is outside the compiled-app profile`, token, filename);
    }
    if (parser.rawMemoryToken || parser.memoryToken)
        throw refusal('raw memory and interpreter memory layouts are outside the compiled-app profile',
            parser.rawMemoryToken ?? parser.memoryToken, filename);
    const first = parser.tokens.find(token => !['eol', 'eof'].includes(token.kind)) ??
        {line: 1, basicLine: 1, column: 1};
    const needed = new Map([['bbc.vdu', first]]), operations = new Set();
    const requireCapability = (name, token) => {
        if (!needed.has(name)) needed.set(name, token ?? first);
    };
    const requireOperation = (operation, token) => {
        const capability = capabilityByOperation.get(operation);
        if (!capability) throw refusal(`graphics operation ${operation} has no admitted app host contract`, token, filename);
        operations.add(operation);
        requireCapability(capability, token);
    };
    const definitions = new Set(parser.definitions.map(routineKey));
    let input = false;
    const seen = new Set();
    const visit = node => {
        if (!node || typeof node !== 'object' || seen.has(node)) return;
        seen.add(node);
        if (unsupportedNodes.has(node.kind) || /^(?:file-|raw-|sys-|guest-|wasm-)/.test(node.kind ?? ''))
            throw refusal(`${node.t?.value ?? node.kind} is outside the compiled-app profile`, node.t, filename);
        if (['call', 'procedure'].includes(node.kind) && boardRoutines.has(node.name) && !definitions.has(routineKey(node)))
            throw refusal(`${node.name} is a board/simulation extension, not an app host operation`, node.t, filename);
        if (node.kind === 'graphics-value' && node.operation === GRAPHICS_OPERATIONS.INKEY &&
            !admittedInkeyArgument(node.args[0]))
            throw refusal(`${node.name} requires a literal integer from -255 to 2147483647; ` +
                'computed/dynamic operands and interpreter identity queries need a separately qualified host contract', node.t, filename);
        if (['graphics-value', 'graphics-command', 'graphics-bytes'].includes(node.kind)) requireOperation(node.operation, node.t);
        if (node.kind === 'graphics-mouse') requireOperation(GRAPHICS_OPERATIONS.MOUSE, node.t);
        if (node.kind === 'graphics-width') requireOperation(GRAPHICS_OPERATIONS.WIDTH, node.t);
        if (node.kind === 'input') {
            input = true;
            requireCapability('bbc.keyboard', node.t);
        }
        if (node.kind === 'time' || (node.kind === 'constant' && node.value === 'TIME') ||
            (node.kind === 'builtin' && node.name === 'RND'))
            requireCapability('clock', node.t);
        for (const [key, value] of Object.entries(node)) {
            if (key !== 't') visit(value);
        }
    };
    visit(main);
    visit(parser.definitions);
    visit(parser.eventHandlers);
    // Error trapping changes the host request protocol even though it does
    // not register an asynchronous platform event handler.
    if (operations.size && parser.hasErrorTrapping) operations.add(GRAPHICS_OPERATIONS.ESCAPE_REPORT);
    const selected = new Set(descriptor.capabilities);
    for (const [capability, token] of needed) {
        if (!selected.has(capability)) throw refusal(`the descriptor must declare capability ${capability}`,
            token, filename, 'missing-app-capability');
    }
    let compiled;
    try {
        compiled = compileSource(source, {filename, target: 'native', numericProfile: 'binary64',
            allowNativeGraphics: true, allowFileIO: false, nativeApp: host === 'direct-c-v1'});
    } catch (error) {
        remapUnsupported(error, filename);
    }
    // Keep the profile closed if a later compiler lowering introduces a
    // memory/provider dependency that was absent from the source AST.
    if (compiled.metadata.rawMemory || compiled.metadata.memoryProfile || compiled.metadata.sysProvider ||
        compiled.metadata.assembler || compiled.metadata.libraries?.length)
        throw refusal('compiler output requires an undeclared memory, native provider or module contract', first, filename);
    const sortedOperations = [...operations].sort((a, b) => a - b);
    return {...compiled, requirements: {
        capabilities: [...needed.keys()].sort(),
        graphics: {abi: GRAPHICS_ABI_VERSION,
            revision: Math.max(1, ...sortedOperations.map(graphicsOperationRevision)), operations: sortedOperations},
        input: input ? 'byte-stream' : 'none',
        lifecycle: host === 'direct-c-v1' ? 'process-once' : 'process',
        ...(host === 'direct-c-v1' ? {host: {transport: 'direct-c', abi: 1,
            entry: 'crispbasic_app_run', header: 'crispbasic-app-host.h'},
            cancellation: {abi: 1, entry: 'crispbasic_app_run_controlled',
                mode: 'cooperative', cancelledStatus: -3},
            byteInput: {abi: 1, entry: 'crispbasic_app_run_with_input',
                byteStatus: 0, eofStatus: -1, escapeStatus: 17}} : {})
    }};
}
