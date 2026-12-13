// Machine Manager — keyboard steering (design §4.5, the input counterpart of
// video-mirror.js).
//
// A `keyboard` input widget in the Widgets pane captures keys as ASCII into its
// FIFO (bw-board controller.js `pushKeyboardKey`/`readKeyboardKey`). This module
// drains that FIFO or reads the label of each keypad press, then drives the
// machine's real keyboard hardware:
// ASCII → XT set-1 scancode → `runner.keyIn(scancode)` (the same single-scancode
// entry the Debug view's key path uses). So a user can type at a booted DOS/ELKS
// machine from a widget, not only from the Debug instrument.
//
// The XT scancode table is duplicated here only because the pinned bw-board does
// not export one (its InteractiveConsole is newer than the pin); it should
// CONVERGE into bw-board on the next pin bump rather than fork permanently.
//
// Framework-free: injectable scheduler + keyIn, so a Node test drives it.

const SHIFT_MAKE = 0x2a;
const CTRL_MAKE = 0x1d;
const BREAK = 0x80; // OR with a make code to get its break (key-up) code.
const MAX_PENDING_SCANS = 256;

// Unshifted char → XT set-1 make code.
const MAKE = Object.freeze({
    // letters
    q: 0x10, w: 0x11, e: 0x12, r: 0x13, t: 0x14, y: 0x15, u: 0x16, i: 0x17,
    o: 0x18, p: 0x19, a: 0x1e, s: 0x1f, d: 0x20, f: 0x21, g: 0x22, h: 0x23,
    j: 0x24, k: 0x25, l: 0x26, z: 0x2c, x: 0x2d, c: 0x2e, v: 0x2f, b: 0x30,
    n: 0x31, m: 0x32,
    // digits (top row)
    '1': 0x02, '2': 0x03, '3': 0x04, '4': 0x05, '5': 0x06, '6': 0x07,
    '7': 0x08, '8': 0x09, '9': 0x0a, '0': 0x0b,
    // punctuation
    '-': 0x0c, '=': 0x0d, '[': 0x1a, ']': 0x1b, ';': 0x27, '\'': 0x28,
    '`': 0x29, '\\': 0x2b, ',': 0x33, '.': 0x34, '/': 0x35, ' ': 0x39
});

// Shifted char → the base (unshifted) char it is produced from.
const SHIFTED_BASE = Object.freeze({
    '!': '1', '@': '2', '#': '3', '$': '4', '%': '5', '^': '6', '&': '7',
    '*': '8', '(': '9', ')': '0', '_': '-', '+': '=', '{': '[', '}': ']',
    ':': ';', '"': '\'', '~': '`', '|': '\\', '<': ',', '>': '.', '?': '/'
});

// Control chars with their own make codes.
const CONTROL = Object.freeze({
    8: 0x0e,   // Backspace (ASCII BS)
    127: 0x0e, // DEL — treat as Backspace (browsers send 127 for Backspace too)
    9: 0x0f,   // Tab
    10: 0x1c,  // LF  — Enter
    13: 0x1c,  // CR  — Enter
    27: 0x01   // Esc
});

/**
 * Convert one ASCII code to the sequence of scancodes that types it: a make
 * then a break, wrapped in Shift make/break for a shifted character. Unknown
 * codes return an empty array (nothing typed) rather than a wrong key.
 *
 * @param {number} code an ASCII code (as `readKeyboardKey` yields)
 * @returns {number[]} scancodes to feed `keyIn` in order
 */
export function asciiToScancodes(code) {
    const n = Number(code);
    if (!Number.isInteger(n) || n <= 0 || n > 127) return [];
    if (CONTROL[n]) { const m = CONTROL[n]; return [m, m | BREAK]; }
    // The widget FIFO carries ASCII control bytes, including Ctrl+C.
    if (n <= 26) {
        const m = MAKE[String.fromCharCode(96 + n)];
        return [CTRL_MAKE, m, m | BREAK, CTRL_MAKE | BREAK];
    }
    const ch = String.fromCharCode(n);
    // Uppercase letter → shift + its lowercase make.
    if (ch >= 'A' && ch <= 'Z') {
        const m = MAKE[ch.toLowerCase()];
        return m ? [SHIFT_MAKE, m, m | BREAK, SHIFT_MAKE | BREAK] : [];
    }
    // Other shifted characters.
    if (SHIFTED_BASE[ch] != null) {
        const m = MAKE[SHIFTED_BASE[ch]];
        return m ? [SHIFT_MAKE, m, m | BREAK, SHIFT_MAKE | BREAK] : [];
    }
    // Unshifted printable.
    const m = MAKE[ch];
    return m != null ? [m, m | BREAK] : [];
}

function defaultSchedule(cb) {
    if (typeof requestAnimationFrame === 'function') return requestAnimationFrame(cb);
    return setTimeout(() => cb(Date.now()), 16);
}
function defaultCancel(handle) {
    if (typeof cancelAnimationFrame === 'function') {
        try { cancelAnimationFrame(handle); return; } catch { /* not a rAF handle */ }
    }
    clearTimeout(handle);
}

/**
 * Feed the machine from a Controller keyboard or keypad. A keypad sends the
 * printable characters of its label (or its numeric index if unlabelled).
 * Returns `{start, stop, tick, running, keysSent}`.
 * `tick` retries pending scancodes before taking another key from the FIFO.
 *
 * @param {object} opts
 * @param {object} opts.panel a bw-board ControllerPanel
 * @param {string} [opts.widgetName] name of an existing input widget
 * @param {object} [opts.widget] input widget declaration to place if missing
 * @param {boolean} [opts.transient] remove a widget created by this steerer on stop
 * @param {(sc: number) => (boolean|void)} opts.keyIn returns false when the guest queue is full
 * @param {(cb: Function) => any} [opts.schedule]
 * @param {(h: any) => void} [opts.cancel]
 */
export function createKeyboardSteer(opts = {}) {
    const panel = opts.panel;
    const declaration = opts.widget;
    const requestedName = declaration?.name || opts.widgetName;
    const type = declaration?.type || 'keyboard';
    const keyIn = opts.keyIn;
    let widget = requestedName ? panel?.getWidget(requestedName) : null;
    let ownsWidget = false;
    if (declaration && widget?.type !== type) {
        widget = null;
        if (panel && requestedName && typeof keyIn === 'function' && (type === 'keyboard' || type === 'keypad')) {
            let name = requestedName;
            for (let suffix = 2; panel.getWidget(name); suffix++) name = `${requestedName} (${suffix})`;
            widget = panel.addWidget(name, type, declaration.config || {}, declaration.layout || {});
            ownsWidget = opts.transient || name !== requestedName;
        }
    }
    const isKeyboard = widget?.type === 'keyboard';
    const isKeypad = widget?.type === 'keypad';
    const attached = () => widget && panel.getWidget(widget.name) === widget;
    const schedule = typeof opts.schedule === 'function' ? opts.schedule : defaultSchedule;
    const cancel = typeof opts.cancel === 'function' ? opts.cancel : defaultCancel;

    let running = false;
    let handle = null;
    let keysSent = 0;
    let generation = 0;
    let draining = false;
    const pending = [];

    function drainPending() {
        if (draining) return 0;
        draining = true;
        const activeGeneration = generation;
        let sent = 0;
        try {
            // Complete already accepted input after removal, including modifier
            // releases, but never read more input from the removed widget.
            while (pending.length && activeGeneration === generation) {
                try { if (keyIn(pending[0]) === false) break; }
                catch { break; } // the runner can be temporarily unavailable during a reset
                sent++;
                if (activeGeneration !== generation) break;
                pending.shift();
            }
        } finally {
            draining = false;
            if (!running) panel?.removeListener(onWidgetInput);
            keysSent += sent;
        }
        return sent;
    }

    function onWidgetInput(kind, event) {
        if (!running || kind !== 'input' || event?.name !== widget.name || !attached()) return;
        if (isKeyboard) {
            ensureLoop();
            return;
        }
        if (!Number.isInteger(event.index)) return;
        const scans = [];
        const label = widget.config.labels?.[event.index] ?? event.index;
        for (const char of String(label)) {
            scans.push(...asciiToScancodes(char.charCodeAt(0)));
            if (pending.length + scans.length > MAX_PENDING_SCANS) return;
        }
        pending.push(...scans);
        drainPending();
        ensureLoop();
    }

    function tick() {
        if (draining || (!isKeyboard && !isKeypad) || typeof keyIn !== 'function') return 0;
        const activeGeneration = generation;
        let sent = drainPending();
        if (!isKeyboard) return sent;
        for (let guard = 0; guard < 256 && activeGeneration === generation && !pending.length && attached(); guard += 1) {
            const code = panel.readKeyboardKey(widget.name);
            // Zero can also be queued input. Drop it and deliver the next key.
            if (!code && !panel.hasKeyboardInput(widget.name)) break;
            pending.push(...asciiToScancodes(code));
            sent += drainPending();
        }
        return sent;
    }

    function ensureLoop() {
        if (!running || handle != null) return;
        if (!pending.length && !(isKeyboard && attached() && panel.hasKeyboardInput(widget.name))) return;
        const activeGeneration = generation;
        handle = schedule(() => {
            if (activeGeneration !== generation) return;
            handle = null;
            tick();
            ensureLoop();
        });
    }

    const clearWidgetInput = () => {
        if (!isKeyboard || !attached()) return;
        while (panel.hasKeyboardInput(widget.name)) panel.readKeyboardKey(widget.name);
    };

    return {
        get widget() { return (isKeyboard || isKeypad) && attached() ? widget : null; },
        get running() { return running; },
        get keysSent() { return keysSent; },
        tick,
        start({discardQueued = false} = {}) {
            if (running || (!isKeyboard && !isKeypad) || !attached() || typeof keyIn !== 'function') return;
            if (discardQueued) clearWidgetInput();
            running = true;
            panel.addListener(onWidgetInput);
            ensureLoop();
        },
        stop() {
            if (running) clearWidgetInput();
            running = false;
            generation++;
            pending.length = 0;
            if (handle != null) { cancel(handle); handle = null; }
            // The panel iterates its listeners live. If keyIn restarts the
            // steerer, keep this registration in place until the dispatch ends.
            if (!draining) panel?.removeListener(onWidgetInput);
            if (ownsWidget && attached()) panel.removeWidget(widget.name);
        }
    };
}
