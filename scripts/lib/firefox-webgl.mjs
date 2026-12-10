// SPDX-License-Identifier: BSD-3-Clause
// Copyright (c) 2026 Brickwright contributors
//
// Firefox with a working WebGL context, for the Robot Lab's Firefox gates
// (verify-robot-lab-{flexible-tubes,measurement-overlay,overlay-buffers,startup-downloads,thumbnail-cache}.mjs).
//
// A Linux runner has no GPU and no X display. HEADLESS Firefox there gives the page no WebGL even with
// `webgl.force-enabled` (CI run 48424758265: all five timed out behind Scratch's "Your Browser Does Not
// Support WebGL" modal, whose ReactModal sets aria-hidden on the app, so the editor tabs leave the
// accessibility tree and getByRole('tab') never resolves). Headed Firefox on an Xvfb display gets Mesa's
// llvmpipe through GLX/EGL; Firefox blocklists llvmpipe, which `webgl.force-enabled` overrides.
// So on Linux without a DISPLAY this starts its own Xvfb (playwright install-deps installs it) and runs
// Firefox headed on it; elsewhere (a desktop, a DISPLAY already set) Firefox runs as before.
import {spawn} from 'node:child_process';
import {firefox} from 'playwright';

export const FIREFOX_GL_PREFS = {'webgl.force-enabled': true, 'webgl.disabled': false};

/** Starts Xvfb on a free display; resolves once the server reports it is ready (-displayfd). */
const startXvfb = () => new Promise((resolve, reject) => {
    const xvfb = spawn('Xvfb', ['-displayfd', '1', '-screen', '0', '1920x1080x24', '-nolisten', 'tcp'],
        {stdio: ['ignore', 'pipe', 'pipe']});
    let out = '';
    let err = '';
    xvfb.stderr.on('data', chunk => { err += chunk; });
    xvfb.once('error', error => reject(new Error(`Xvfb could not start (${error.message}); Firefox would have no WebGL`)));
    xvfb.once('exit', code => reject(new Error(`Xvfb exited (${code}) before reporting a display: ${err.slice(-600)}`)));
    xvfb.stdout.on('data', chunk => {
        out += chunk;
        const match = /^(\d+)\s*\n/.exec(out);
        if (match) resolve({display: `:${match[1]}`, xvfb});
    });
});

/** Launches Firefox whose pages can create a WebGL context, on a GPU-less Linux runner too. */
export const launchFirefoxWithGL = async () => {
    if (process.platform !== 'linux' || process.env.DISPLAY) {
        return firefox.launch({firefoxUserPrefs: FIREFOX_GL_PREFS});
    }
    const {display, xvfb} = await startXvfb();
    const stop = () => { if (xvfb.exitCode === null) xvfb.kill(); };
    process.once('exit', stop);
    try {
        const browser = await firefox.launch({headless: false, firefoxUserPrefs: FIREFOX_GL_PREFS,
            env: {...process.env, DISPLAY: display}});
        browser.once('disconnected', stop);
        console.log(`Firefox headed on Xvfb ${display} for WebGL`);
        return browser;
    } catch (error) {
        stop();
        throw error;
    }
};

/**
 * Waits until the editor has either its Robots tab or the no-WebGL modal, and fails at once, with the
 * context-creation error Firefox gives, if it is the modal (instead of a timeout on a hidden tab).
 */
export const expectWebGL = async page => {
    const tab = page.getByRole('tab', {name: /^(Robots|Roboter)$/});
    const modal = page.getByText(/does not support WebGL/i);
    await tab.or(modal).first().waitFor();
    if (!(await modal.count())) return;
    const gl = await page.evaluate(() => {
        const result = {};
        for (const kind of ['webgl2', 'webgl']) {
            const canvas = document.createElement('canvas');
            let reason = '';
            canvas.addEventListener('webglcontextcreationerror', event => { reason = event.statusMessage; });
            const context = canvas.getContext(kind);
            const info = context?.getExtension('WEBGL_debug_renderer_info');
            result[kind] = context ? (info ? context.getParameter(info.UNMASKED_RENDERER_WEBGL) : 'ok') : `none: ${reason}`;
        }
        return result;
    });
    throw new Error(`Firefox shows the no-WebGL modal; context creation: ${JSON.stringify(gl)}`);
};
