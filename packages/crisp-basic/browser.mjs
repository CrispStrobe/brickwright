// Browser-safe entry: the native process adapter is deliberately not imported.
export {VERSION} from './src/capabilities.mjs';
export {WasmSession, createWasmSession} from './src/wasm-session.mjs';
export {WASM_BACKEND, WASM_CAPABILITIES} from './src/wasm-capabilities.mjs';
export {BbcSoundScheduler, envelopeSteps, pitchFrequency, levelGain} from './src/bbc-sound.mjs';
export {createWebAudioSoundPlayer} from './src/web-audio-sound.mjs';
export {prepareSource, SourceError} from './src/source.mjs';
export {createSimulationHost, SimulationHost, SimulationError, SIMULATION_CAPABILITIES} from './src/simulation-host.mjs';
export {listBoardTargets, resolveBoardTarget, createTargetSimulationHost, prepareTargetSimulation, BOARD_TARGET_PROVENANCE} from './src/board-targets.mjs';
export {compileSource, CompileError} from './src/compiler/index.mjs';
export {listCompilerTargets, resolveCompilerTarget} from './src/compiler-target-catalog.mjs';
export {runCompiledWasm, CompiledWasmError} from './src/compiled-wasm.mjs';
export {CompiledWasmSession, createCompiledWasmSession, runCompiledWasmInWorker} from './src/compiled-wasm-session.mjs';
export {createSDLStream, SDLStreamError} from './src/sdl-stream.mjs';
export {GRAPHICS_ABI_VERSION, GRAPHICS_ABI_REVISION, GRAPHICS_OPERATIONS, MAX_GRAPHICS_TEXT_BYTES} from './src/graphics-protocol.mjs';
