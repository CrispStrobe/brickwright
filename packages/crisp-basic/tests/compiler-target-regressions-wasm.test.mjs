import {createWasmSession} from '../index.mjs';
import {registerCompilerTargetRegressions} from './compiler-target-regressions.mjs';
registerCompilerTargetRegressions({name: 'binary64', numericProfile: 'binary64', createSession: () => createWasmSession()});
