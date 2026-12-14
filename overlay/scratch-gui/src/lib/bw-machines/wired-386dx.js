import {requestExampleHandoff} from '../example-bench.js';

export const WIRED_386DX_LESSON = 'i80386dx-memory';

export const WIRED_386DX_COM1_LESSON = 'i80386dx-com1';
export const WIRED_386DX_IRQ_LESSON = 'i80386dx-timer-irq';

// Keep the Circuit Designer usable while Brickwright's current supplier pins
// predate the optional lessons. Webpack also treats imports inside try as optional.
export async function loadWired386DXBoardModule () {
    try {
        return await import(/* webpackChunkName: "bw-board" */ 'bw-board/experimental/i80386dx-memory-board.js');
    } catch { return {}; }
}

async function loadWired386DXEditorModule () {
    try {
        return await import(/* webpackChunkName: "bw-circuit-ui" */ 'bw-circuit-ui/model/i80386dx-wired-lesson.js');
    } catch { return {}; }
}

export const wired386DXEchoROM = board => Reflect.get(board, 'createI80386DXCOM1EchoROM');

export const hasWired386DXCOM1 = (board, editor) =>
    typeof wired386DXEchoROM(board) === 'function' && typeof Reflect.get(editor, 'WIRED_386DX_COM1') === 'string';

export const wired386DXInterruptROM = board => Reflect.get(board, 'createI80386DXTimerInterruptROM');

export const hasWired386DXIRQ = (board, editor) =>
    typeof wired386DXInterruptROM(board) === 'function' && typeof Reflect.get(editor, 'WIRED_386DX_IRQ') === 'string';

export async function loadWired386DXSupport () {
    const [board, editor] = await Promise.all([loadWired386DXBoardModule(), loadWired386DXEditorModule()]);
    return wired386DXSupport(board, editor);
}

export function wired386DXSupport (board, editor) {
    const memory = typeof board.createI80386DXMemoryBoard === 'function' &&
        typeof editor.createI80386DXLesson === 'function';
    return {memory, com1: memory && hasWired386DXCOM1(board, editor), irq: memory && hasWired386DXIRQ(board, editor)};
}

async function loadWired386DXDocument (lesson) {
    const [board, editor] = await Promise.all([loadWired386DXBoardModule(), loadWired386DXEditorModule()]);
    if (!wired386DXSupport(board, editor).memory) throw new Error('This build does not include the wired 386DX lessons.');
    const options = selectWired386DXProfile(lesson, board, editor);
    // fromJSON resolves the PGA terminal names at load time.
    await import(/* webpackChunkName: "bw-circuit-ui" */ 'bw-circuit-ui/model/sidecar-loader.js');
    return editor.createI80386DXLesson(board.createI80386DXMemoryBoard, options);
}

export function selectWired386DXProfile (lesson, board, editor) {
    if (lesson === WIRED_386DX_LESSON) return undefined;
    if (lesson === WIRED_386DX_COM1_LESSON && hasWired386DXCOM1(board, editor)) {
        return {profile: Reflect.get(editor, 'WIRED_386DX_COM1')};
    }
    if (lesson === WIRED_386DX_IRQ_LESSON && hasWired386DXIRQ(board, editor)) {
        return {profile: Reflect.get(editor, 'WIRED_386DX_IRQ')};
    }
    throw new Error('This build does not include the selected wired 386DX lesson.');
}

export function createWired386DXCOM1Terminal (serial, {title, help, isCurrent = () => true}) {
    const listeners = new Set();
    const decoder = new TextDecoder();
    const encoder = new TextEncoder();
    let text = '';
    let active = true;
    const unsubscribe = serial.onSerial(byte => {
        if (!active || !isCurrent()) return;
        const chunk = decoder.decode(Uint8Array.of(byte), {stream: true});
        if (!chunk) return;
        text = (text + chunk).slice(-65536);
        for (const listener of listeners) {
            if (!active || !isCurrent()) break;
            listener(text);
        }
    });
    return {
        title, help, focusOnOpen: true,
        subscribe (listener) {
            if (!active || !isCurrent()) return () => {};
            listeners.add(listener);
            listener(text);
            return () => listeners.delete(listener);
        },
        send (line) {
            return active && isCurrent() && typeof line === 'string' && !/[\x00\r\n]/.test(line) &&
                serial.sendSerialBytes(encoder.encode(line + '\n'));
        },
        dispose () {
            if (!active) return;
            active = false;
            listeners.clear();
            unsubscribe();
        }
    };
}

export async function openWired386DXBench (host, {signal, isCurrent, lesson = WIRED_386DX_LESSON, loadDocument = loadWired386DXDocument} = {}) {
    const current = () => !signal?.aborted && isCurrent?.() !== false;
    if (!current()) return false;
    const data = await loadDocument(lesson);
    if (!current()) return false;
    const result = await requestExampleHandoff(host, 'bw-example-bench', {
        data, signal, isCurrent: current, exampleId: lesson, device: 'i80386'
    });
    if (!current() || result.cancelled) return false;
    if (!result.ok) throw new Error(result.error || 'Could not open the wired 386DX circuit.');
    return true;
}
