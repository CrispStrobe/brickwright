import {downloadGuestWebArtifact} from './guest-downloads.js';

export const chip8Title = 'Pulse Panel (CHIP-8)';
export const chip8Width = 64;
export const chip8Height = 32;
const tickMs = 1000 / 60;
const release = '200fc36ed69076b8e367c7f37445e5ff23b17059';
const media = `https://raw.githubusercontent.com/CrispStrobe/brickwright-media-lab/${release}/projects/chip8-octo/`;
export const chip8RuntimeNotices = `https://github.com/CrispStrobe/brickwright-media-lab/tree/${release}/projects/chip8-octo/runtime-notices`;
const runtime = {file: 'chip8-runtime.wasm', size: 14265,
    sha256: '27c3e98f637317c182067a0950871c7065f07c5246dde6deb1b68130a22eaa7c'};
const program = {file: 'pulse-panel.ch8', size: 53,
    sha256: '836485573316bc6917be8d08f06b2e0bf2e33165e942249d8d7b93d455f86a42'};

export async function loadChip8PulsePanel (signal) {
    const [wasm, rom] = await Promise.all([runtime, program].map(async artifact => {
        const blob = await downloadGuestWebArtifact({...artifact, url: media + artifact.file}, signal);
        return new Uint8Array(await blob.arrayBuffer());
    }));
    signal?.throwIfAborted();
    const session = await createChip8Session(wasm, rom);
    signal?.throwIfAborted();
    return session;
}

async function createChip8Session (wasm, rom) {
    if (!rom.length || rom.length > 3584) throw new Error('CHIP-8 ROM size must be 1–3,584 bytes.');
    const {instance} = await WebAssembly.instantiate(wasm, {});
    const guest = instance.exports;
    guest._initialize?.();
    const keys = new Map();
    const releaseAfterStep = new Set();
    const reset = () => {
        keys.clear();
        releaseAfterStep.clear();
        new Uint8Array(guest.memory.buffer, guest.chip8_rom_buffer(), rom.length).set(rom);
        if (!guest.chip8_load(rom.length)) throw new Error('CHIP-8 could not load its ROM.');
    };
    reset();
    return {
        reset,
        step () {
            if (guest.chip8_frame() !== 1) throw new Error('CHIP-8 stopped at an unsupported instruction.');
            // A tap between host animation frames still reaches the guest.
            for (const key of releaseAfterStep) guest.chip8_key(key, 0);
            releaseAfterStep.clear();
        },
        pixels () {
            return new Uint8Array(guest.memory.buffer, guest.chip8_pixels(), chip8Width * chip8Height);
        },
        press (source, key) {
            if (keys.has(source) || !Number.isInteger(key) || key < 0 || key > 15) return;
            keys.set(source, key);
            releaseAfterStep.delete(key);
            guest.chip8_key(key, 1);
        },
        release (source) {
            const key = keys.get(source);
            if (!keys.delete(source) || [...keys.values()].includes(key)) return;
            releaseAfterStep.add(key);
        },
        releaseKeys () {
            for (const key of new Set([...keys.values(), ...releaseAfterStep])) guest.chip8_key(key, 0);
            keys.clear();
            releaseAfterStep.clear();
        }
    };
}

export function startChip8Clock (session, draw, onError, clock = globalThis) {
    let running = true;
    let previous;
    let elapsed = 0;
    let request = null;
    function stop () {
        if (!running) return;
        running = false;
        if (request !== null) clock.cancelAnimationFrame(request);
        request = null;
        session.releaseKeys();
    }

    function frame (time) {
        if (!running) return;
        request = null;
        try {
            elapsed = Math.min(elapsed + (previous === undefined ? tickMs : time - previous), 4 * tickMs);
            previous = time;
            if (elapsed >= tickMs) {
                while (running && elapsed >= tickMs) {
                    session.step();
                    elapsed -= tickMs;
                }
                if (running) draw(session.pixels());
            }
            if (running) request = clock.requestAnimationFrame(frame);
        } catch (error) {
            if (!running) return;
            stop();
            onError(error);
        }
    }
    request = clock.requestAnimationFrame(frame);
    return stop;
}
