import {createNativeSession} from '../index.mjs';
import {nativeOptions, target} from './native-test-target.mjs';
import {registerCompilerTargetRegressions} from './compiler-target-regressions.mjs';
registerCompilerTargetRegressions({
    name: 'native', createSession: () => createNativeSession(nativeOptions()),
    saturatingIntegerConversions: target.architecture === 'arm64'
});
