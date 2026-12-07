import {fileURLToPath} from 'node:url';
import {resolve} from 'node:path';

// Optional compiler reference tests only need the executable path, even on
// hosts where the native console target is not supported.
export const executable = process.env.CRISP_BASIC_TEST_NATIVE_EXECUTABLE ?
    resolve(process.env.CRISP_BASIC_TEST_NATIVE_EXECUTABLE) :
    fileURLToPath(new URL('../.build/crispbasic-native', import.meta.url));
