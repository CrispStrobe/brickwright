/** Preserve the runtime event arguments when forwarding peripheral events to the GUI. */
export function patchPeripheralEventForwarding (source) {
    for (const name of [
        'PERIPHERAL_LIST_UPDATE', 'USER_PICKED_PERIPHERAL', 'PERIPHERAL_CONNECTED',
        'PERIPHERAL_REQUEST_ERROR', 'PERIPHERAL_DISCONNECTED', 'PERIPHERAL_SCAN_TIMEOUT'
    ]) {
        const event = `Runtime.${name}`;
        const old = name === 'PERIPHERAL_LIST_UPDATE' || name === 'USER_PICKED_PERIPHERAL' ?
            `        this.runtime.on(${event}, info => {\n            this.emit(${event}, info);\n        });` :
            `        this.runtime.on(${event}, () =>\n            this.emit(${event})\n        );`;
        const replacement = `        this.runtime.on(${event}, (...args) => this.emit(${event}, ...args));`;
        if (source.includes(replacement)) continue;
        if (source.split(old).length !== 2) throw new Error(`virtual-machine.js event relay anchor differs: ${name}`);
        source = source.replace(old, replacement);
    }
    const complete = '        this.runtime.on(Runtime.PERIPHERAL_SCAN_COMPLETE, (...args) => this.emit(Runtime.PERIPHERAL_SCAN_COMPLETE, ...args));';
    if (!source.includes(complete)) {
        const timeout = '        this.runtime.on(Runtime.PERIPHERAL_SCAN_TIMEOUT, (...args) => this.emit(Runtime.PERIPHERAL_SCAN_TIMEOUT, ...args));';
        source = source.replace(timeout, `${timeout}\n${complete}`);
    }
    return source;
}

/** Report a completed scan with selectable results separately from an empty scan timeout. */
export function patchPeripheralScanComplete (source) {
    const complete = `    static get PERIPHERAL_SCAN_COMPLETE () {
        return 'PERIPHERAL_SCAN_COMPLETE';
    }`;
    if (source.includes(complete)) return source;
    const timeout = `    static get PERIPHERAL_SCAN_TIMEOUT () {
        return 'PERIPHERAL_SCAN_TIMEOUT';
    }`;
    if (source.split(timeout).length !== 2) throw new Error('runtime.js scan timeout event anchor differs');
    return source.replace(timeout, `${timeout}\n\n${complete}`);
}
