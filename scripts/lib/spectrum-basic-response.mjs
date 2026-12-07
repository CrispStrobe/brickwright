// SPDX-License-Identifier: BSD-3-Clause

// Source-level debugging can put a #line directive before the target marker.
const spectrumTargetMarker = /^\/\* CrispBASIC C89 target: zx-spectrum-rom \*\//m;

export function isSpectrumBasicCompileResponse (response) {
    if (response.url() !== 'https://stc-compiler.vercel.app/compile') return false;
    const request = response.request();
    if (request.method() !== 'POST') return false;
    let body;
    try { body = request.postDataJSON(); } catch { return false; }
    return body?.target === 'z80' && body.language === 'c' && body.format === 'bin' &&
        body.lines === true && typeof body.code === 'string' && spectrumTargetMarker.test(body.code);
}
