// SPDX-License-Identifier: BSD-3-Clause
// The CrispLLVM pack in the Toolchains dialog (LLVM-04): whether it is on this
// device and intact, a byte-weighted download that can be stopped, removal, and
// the licence at the moment of download. Shown only when the inventory pins a pack.
import {llvmPackRecord, inspectLlvmPack, installLlvmPack, removeLlvmPack} from './llvm-pack.js';
import {remoteToolchainsAllowed} from '../distribution-policy.js';

const mib = bytes => `${(bytes / 1048576).toFixed(1)} MB`;

/**
 * Render into `section` using the dialog's own element helpers.
 * Returns a repaint function, or null when this build pins no pack.
 */
export function renderLlvmPackSection (section, {el, button, note}, {record = llvmPackRecord(), allowDownload = remoteToolchainsAllowed,
    inspect = inspectLlvmPack, install = installLlvmPack, removePack = removeLlvmPack} = {}) {
    if (!record) return null;
    const mos = record.id === 'crispllvm-mos-eater';
    const id = mos ? 'bw-llvm-mos-pack' : 'bw-llvm-pack';
    section.setAttribute('data-testid', id);
    const changed = () => globalThis.window?.dispatchEvent(new CustomEvent('bw-llvm-pack-changed', {detail: {id: record.id}}));
    let controller = null;
    let removing = false;
    const paint = async () => {
        const state = await inspect({record}).catch(error => ({installed: false, complete: false, error: error.message}));
        section.textContent = '';
        section.appendChild(el('div', 'font-weight:600;', mos ?
            `LLVM-MOS ${record.version} · Eater W65C02` : `Clang ${record.version} · C / C++20 (CrispLLVM)`));
        const line = el('div', 'font-size:13px;', state.complete ?
            `On this device and verified — ${state.record?.files ?? ''} files, ${mib(state.bytes || 0)}.` :
            state.stale ? 'A different version is on this device. Download the pinned version to use it.' :
                state.installed ? `Damaged (${[...(state.missing || []), ...(state.invalid || [])].slice(0, 3).join(', ')}…). Download again to repair it.` :
                    'Not on this device. Install this compiler once to use it offline.');
        line.setAttribute('data-testid', id + '-status');
        section.appendChild(line);
        const actions = el('div', 'display:flex;gap:8px;flex-wrap:wrap;align-items:center;margin-top:8px;');
        if (!state.complete && allowDownload()) actions.appendChild(button(mos ? 'Download LLVM-MOS' : 'Download Clang pack', download, id + '-download'));
        if (state.installed) actions.appendChild(button('Remove from this device', remove, id + '-remove'));
        section.appendChild(actions);
        if (!allowDownload()) section.appendChild(note('This restricted build does not download executable toolchains.'));
        section.appendChild(note((mos ? 'LLVM-MOS and its Eater SDK' : 'Clang and LLD from LLVM') + ', Apache-2.0 WITH LLVM-exception, ' +
            'with Emscripten runtime notices (MIT/NCSA, musl MIT). Every file is checked against the pinned release ' +
            `manifest (SHA-256 ${record.integrity.manifest.sha256.slice(0, 12)}…) before use.`));
        const link = el('a', 'color:#7cc4ff;font-size:12px;', 'github.com/CrispStrobe/CrispLLVM');
        link.href = record.integrity.releaseUrl;
        link.target = '_blank';
        link.rel = 'noreferrer noopener';
        section.appendChild(link);
    };
    const download = async () => {
        if (controller || removing || !allowDownload()) return;
        controller = new AbortController();
        const line = el('div', 'font-size:12px;', 'Preparing…');
        line.setAttribute('data-testid', id + '-progress');
        const barOuter = el('div', 'height:8px;background:#2a323d;border-radius:4px;margin:8px 0;overflow:hidden;');
        const barInner = el('div', 'height:100%;width:0%;background:#7cc4ff;transition:width .2s;');
        barOuter.appendChild(barInner);
        section.appendChild(line);
        section.appendChild(barOuter);
        section.appendChild(button('Stop', () => controller?.abort(), id + '-stop'));
        try {
            await install({record, signal: controller.signal, onProgress: ({file, bytes, totalBytes}) => {
                line.textContent = `Downloading ${file} — ${mib(bytes)} of ${mib(totalBytes)}`;
                barInner.style.width = `${Math.round((bytes / totalBytes) * 100)}%`;
            }});
            changed();
            await paint();
        } catch (error) {
            const stopped = error?.name === 'AbortError';
            await paint();
            section.appendChild(el('div', `font-size:12px;color:${stopped ? '#d7dde4' : '#ff9b9b'};`, stopped ?
                'Stopped. Nothing was changed on this device.' : `Download failed: ${error?.message || error}`));
        } finally {
            controller = null;
        }
    };
    const remove = async () => {
        if (controller || removing) return;
        removing = true;
        try {
            const removed = await removePack({record});
            if (removed !== false) changed();
            await paint();
        } catch (error) {
            await paint();
            section.appendChild(el('div', 'font-size:12px;color:#ff9b9b;', `Removal failed: ${error?.message || error}`));
        } finally {
            removing = false;
        }
    };
    const first = paint();
    return Object.assign(paint, {ready: first, download, remove});
}
