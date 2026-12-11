// SPDX-License-Identifier: BSD-3-Clause
import {electronAddress, electronSpan} from '../../../src/assembler/bw-board/electron.js';

// Acorn Electron User Guide, BASIC keywords, INKEY, p. 159.
// Latch selected switches between debugger commands. Browser keystrokes
// remain available for editing the program and supplying buffered input.
const switches = [
    ['Shift', -1], ['A', -66], ['Space', -99], ['Ctrl', -2], ['Return', -74], ['Escape', -113],
    ['Delete', -90], ['Copy', -106], ['Caps', -65], ['←', -26], ['↑', -58], ['↓', -42], ['→', -122],
    ['B', -101], ['C', -83], ['D', -51], ['E', -35], ['F', -68], ['G', -84], ['H', -85], ['I', -38],
    ['J', -70], ['K', -71], ['L', -87], ['M', -102], ['N', -86], ['O', -55], ['P', -56], ['Q', -17],
    ['R', -52], ['S', -82], ['T', -36], ['U', -54], ['V', -100], ['W', -34], ['X', -67], ['Y', -69], ['Z', -98],
    ['1', -49], ['2', -50], ['3', -18], ['4', -19], ['5', -20], ['6', -53], ['7', -37], ['8', -22], ['9', -39],
    ['0', -40], ['-', -24], [';', -88], [':', -73], [',', -103], ['.', -104], ['/', -105]
];
const el = id => document.getElementById(id);
const hex = (n, length) => '&' + n.toString(16).toUpperCase().padStart(length, '0');

function draw(canvas, {width, height, pixels}) {
    canvas.width = width;
    canvas.height = height;
    const ctx = canvas.getContext('2d');
    const image = ctx.createImageData(width, height);
    for (let i = 0, p = 0; i < pixels.length; ++i) {
        const rgb = pixels[i];
        image.data[p++] = rgb & 1 ? 255 : 0;
        image.data[p++] = rgb & 2 ? 255 : 0;
        image.data[p++] = rgb & 4 ? 255 : 0;
        image.data[p++] = 255;
    }
    ctx.putImageData(image, 0, 0);
}

export function electronPanel(watchByte) {
    const display = el('display'), zoom = el('zoom'), large = el('largeDisplay');
    const selected = new Set(), keys = [], tone = el('tone');
    let frame, memory, address, audio, note;
    function sync() {
        for (const [button, code] of keys)
            button.setAttribute('aria-pressed', String(selected.has(code)));
        el('allKeys').classList.toggle('held', selected.size > 0);
        el('allKeys').textContent = selected.size ? 'Keys (' + selected.size + ')' : 'Keys';
        el('held').textContent = switches.filter(([, code]) => selected.has(code)).map(([name]) => name).join(' + ');
        el('allKeys').title = el('held').textContent || 'More keys for INKEY and OSBYTE';
    }
    function addKey(container, [name, code]) {
        const key = document.createElement('button');
        key.textContent = name;
        key.title = 'Toggle ' + name + ' · INKEY(' + code + ')';
        if (container === 'keyList') {
            const value = document.createElement('small');
            value.textContent = code;
            key.append(value);
        }
        key.onclick = () => {
            if (!selected.delete(code)) selected.add(code);
            sync();
        };
        el(container).append(key);
        keys.push([key, code]);
    }
    for (const pair of switches.slice(0, 3)) addKey('quickKeys', pair);
    for (const pair of switches) addKey('keyList', pair);
    function release() { selected.clear(); sync(); }
    release();
    el('allKeys').onclick = () => el('keyboard').showModal();
    el('release').onclick = release;

    // A brief opt-in preview of the oscillator at this stop. Debugger pauses
    // can last indefinitely and must never leave a continuous tone running.
    function silence() {
        note?.stop();
        note = null;
    }
    tone.onclick = async () => {
        const source = frame;
        try {
            audio ??= new AudioContext();
            if (audio.state === 'suspended') await audio.resume();
            if (source !== frame) return;
            silence();
            if (frame.sound.hz >= audio.sampleRate / 2) throw new Error('Above the audio sample limit');
            const start = audio.currentTime, gain = audio.createGain();
            note = audio.createOscillator();
            note.type = 'square';
            note.frequency.value = frame.sound.hz;
            gain.gain.setValueAtTime(0, start);
            gain.gain.linearRampToValueAtTime(0.04, start + 0.01);
            gain.gain.setValueAtTime(0.04, start + 0.29);
            gain.gain.linearRampToValueAtTime(0, start + 0.3);
            note.connect(gain).connect(audio.destination);
            note.start(start);
            note.stop(start + 0.31);
        } catch (error) {
            tone.textContent = 'No audio';
            tone.title = error.message;
        }
    };

    function inspect(at) {
        const span = frame && at !== undefined && electronSpan(frame, at);
        if (!span) return false;
        address = at;
        const {x, y, width} = span;
        const left = x & ~7, top = y - y % ([3, 6].includes(frame.mode) ? 10 : 8);
        const ctx = zoom.getContext('2d');
        ctx.imageSmoothingEnabled = false;
        ctx.drawImage(display, left, top, 8, 8, 0, 0, 120, 120);
        ctx.fillStyle = '#314255';
        for (let n = 0; n < 120; n += 15) {
            ctx.fillRect(n, 0, 1, 120);
            ctx.fillRect(0, n, 120, 1);
        }
        ctx.strokeStyle = '#ffbe71';
        ctx.lineWidth = 2;
        ctx.strokeRect((x - left) * 15 + 1, (y - top) * 15 + 1, width * 15 - 2, 13);
        const byte = memory[at];
        el('byte').textContent = hex(at, 4) + ' ' + hex(byte, 2);
        el('byte').title = 'Watch ' + hex(at, 4) + ' · x ' + x + '–' + (x + width - 1) + ', y ' + y;
        el('binary').textContent = byte.toString(2).padStart(8, '0');
        return true;
    }
    el('byte').onclick = () => watchByte(address);
    function pick(e) {
        if (!frame) return;
        const rect = e.currentTarget.getBoundingClientRect();
        const x = Math.floor((e.clientX - rect.left) * frame.width / rect.width);
        const y = Math.floor((e.clientY - rect.top) * frame.height / rect.height);
        const at = electronAddress(frame, x, y);
        if (at === null || !inspect(at)) return;
        el('largeScreen').close();
    }
    display.onclick = large.onclick = pick;
    el('expand').onclick = () => {
        large.width = frame.width;
        large.height = frame.height;
        large.getContext('2d').drawImage(display, 0, 0);
        el('largeTitle').textContent = el('mode').textContent;
        el('largeScreen').showModal();
    };
    function render(active, state, watch) {
        silence();
        el('video').hidden = !active;
        frame = active && state?.electron;
        memory = state?.memory;
        el('expand').disabled = el('byte').disabled = !frame;
        tone.disabled = !frame?.sound?.enabled;
        tone.textContent = tone.disabled ? '♪ Off' : '♪ ' + Math.round(frame.sound.hz) + ' Hz';
        tone.title = tone.disabled ? 'Oscillator disabled' : 'Preview ' + frame.sound.hz.toFixed(2) + ' Hz · 0.3 s';
        if (!frame) {
            address = undefined;
            if (!active) return;
            display.getContext('2d').clearRect(0, 0, display.width, display.height);
            zoom.getContext('2d').clearRect(0, 0, zoom.width, zoom.height);
            el('mode').textContent = 'NMOS 6502';
            el('byte').textContent = 'Watch byte';
            el('binary').textContent = '8 × 8';
            return;
        }
        draw(display, frame);
        el('mode').textContent = 'Mode ' + frame.mode + ' · ' + frame.width + '×' + frame.height;
        // Follow a just-retired store even if another address is being watched.
        // At a BASIC stop, keep the last inspected byte in view.
        const writes = state.event?.step?.writes ?? [];
        if (writes.some(w => w.address === watch) && inspect(watch)) return;
        for (let i = writes.length - 1; i >= 0; --i) if (inspect(writes[i].address)) return;
        if (!inspect(address) && !inspect(watch)) inspect(electronAddress(frame, 0, 0));
    }
    return {render, inspect, release, silence, keys: () => [...selected]};
}
