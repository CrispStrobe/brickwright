// SPDX-License-Identifier: BSD-3-Clause
import {runCompiledNativeGraphics} from './compiled-native-graphics-host.mjs';
import {createNativeSDLGraphics} from './native-sdl-graphics.mjs';

/** Execute one native compiled application with its own verified SDL renderer.
 * SDL options select the runtime pack and renderer environment; execution
 * options are those of runCompiledNativeGraphics, including the shared signal.
 * Both processes are reaped before this promise settles. */
export async function runCompiledNativeSDL(executable, {sdl = {}, ...options} = {}) {
    if (!sdl || typeof sdl !== 'object' || Array.isArray(sdl))
        throw new TypeError('sdl must be an options object');
    if (Object.hasOwn(options, 'provider')) throw new TypeError('runCompiledNativeSDL owns its graphics provider');
    if (Object.hasOwn(sdl, 'signal')) throw new TypeError('Pass one signal to runCompiledNativeSDL, outside sdl');
    const provider = await createNativeSDLGraphics({...sdl, signal: options.signal});
    let failed = false;
    try {
        const result = await runCompiledNativeGraphics(executable, {...options, provider});
        await provider.close();
        // After CHAIN the renderer's interpreter ran the chained program in
        // the same window; its exit status is the application's.
        const chained = provider.chained;
        if (chained) return {...result, exitCode: chained.exitCode, signal: chained.signal, chained, graphics: provider.receipt};
        return {...result, graphics: provider.receipt};
    } catch (error) {
        failed = true;
        throw error;
    } finally {
        try { await provider.dispose(); }
        catch (error) { if (!failed) throw error; }
    }
}
