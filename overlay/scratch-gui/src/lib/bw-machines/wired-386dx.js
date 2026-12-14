import {requestExampleHandoff} from '../example-bench.js';

export const WIRED_386DX_LESSON = 'i80386dx-memory';

export const loadWired386DXBoard = async () => {
    const {createI80386DXMemoryBoard} = await import(
        /* webpackChunkName: "bw-board" */ 'bw-board/experimental/i80386dx-memory-board.js');
    return createI80386DXMemoryBoard;
};

async function loadWired386DXDocument () {
    const [createBoard, {createI80386DXLesson}] = await Promise.all([
        loadWired386DXBoard(),
        import(/* webpackChunkName: "bw-circuit-ui" */ 'bw-circuit-ui/model/i80386dx-wired-lesson.js'),
        // fromJSON resolves the PGA terminal names at load time.
        import(/* webpackChunkName: "bw-circuit-ui" */ 'bw-circuit-ui/model/sidecar-loader.js')
    ]);
    return createI80386DXLesson(createBoard);
}

export async function openWired386DXBench (host, {signal, isCurrent, loadDocument = loadWired386DXDocument} = {}) {
    const current = () => !signal?.aborted && isCurrent?.() !== false;
    if (!current()) return false;
    const data = await loadDocument();
    if (!current()) return false;
    const result = await requestExampleHandoff(host, 'bw-example-bench', {
        data, signal, isCurrent: current, exampleId: WIRED_386DX_LESSON, device: 'i80386'
    });
    if (!current() || result.cancelled) return false;
    if (!result.ok) throw new Error(result.error || 'Could not open the wired 386DX circuit.');
    return true;
}
