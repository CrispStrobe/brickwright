import React from 'react';
import PropTypes from 'prop-types';

import {keyToBytes, textToBytes} from '../../lib/bw-debug/terminal-keys.js';
import {confirmAsync} from '../../lib/native-dialog.js';
import {makeT} from '../../lib/bw-i18n.js';

const t = makeT({
    en: {inputBlocked: 'The terminal could not send that input. Try again.'},
    de: {inputBlocked: 'Die Eingabe konnte nicht gesendet werden. Bitte versuche es erneut.'}
});

/**
 * An OSC 8 hyperlink the guest printed was clicked. xterm's default handler does
 * `if (confirm(...)) window.open(...)`, and in the desktop/iOS app `confirm` returns an
 * always-truthy Promise (lib/native-dialog.js), so it opened any link without asking. Same
 * question and the same opener-less window, but the answer is awaited.
 * @param {MouseEvent} event the click
 * @param {string} uri the link target (xterm passes only http: and https: here)
 * @returns {Promise<void>} settles once answered
 */
export const openTerminalLink = async (event, uri) => {
    const go = await confirmAsync(`Do you want to navigate to ${uri}?\n\n` +
        'WARNING: This link could potentially be dangerous');
    if (!go) return;
    const opened = window.open();
    if (!opened) return;
    try {
        opened.opener = null;
    } catch (error) { /* a cross-origin window may refuse; the URL is set either way */ }
    opened.location.href = uri;
};

/**
 * The Linux lesson's console: a real terminal (xterm.js, MIT) on the guest's
 * /dev/ttyS0, in place of the line-at-a-time serial box.
 *
 * KEYS go to the guest as they are pressed — no local echo, no local line
 * editing; the guest's tty does both. Our own table (lib/bw-debug/
 * terminal-keys.js, tested in Node) decides the bytes for every key it knows:
 * Enter → CR, Backspace → DEL, Ctrl-letters → C0 controls (Ctrl-C = 0x03 is
 * the guest's intr), arrows/Home/End as VT100 sequences honouring DECCKM, the
 * editing and function keys as xterm sends them. Keys it leaves alone (dead
 * keys, IME composition, Cmd/Meta, Ctrl-Shift-C/V) go through xterm's own
 * input handling and arrive in `onData` — as do pastes, which xterm hands
 * over with line ends as CR and, if the guest asked for bracketed paste,
 * wrapped in ESC [ 200~ … 201~. Terminal replies (a cursor-position report
 * `vi` asks for) also come back through `onData`, and are sent on.
 *
 * OUTPUT is the UART's raw byte stream, delivered by the runner once per
 * frame (`runner.terminal.subscribe`), replayed from the start if this
 * component mounts late.
 *
 * SIZE is a fixed 80×24: the guest's UART cannot be told a window size, and
 * busybox assumes 80×24 when it is not told (see lib/bw-debug/linux-console.js).
 *
 * xterm.js loads lazily, in its own chunk, only when a Linux terminal shows.
 */
class LinuxTerminal extends React.Component {
    constructor (props) {
        super(props);
        this.host = React.createRef();
        this.term = null;
        this.Terminal = null;
        this.unsubscribe = null;
        this.resizeObserver = null;
        this.disposed = false;
        this.state = {phase: 'loading', error: null, inputBlocked: false};
    }

    componentDidMount () {
        Promise.all([
            import(/* webpackChunkName: "bw-xterm" */ '@xterm/xterm'),
            import(/* webpackChunkName: "bw-xterm" */ '!!raw-loader!@xterm/xterm/css/xterm.css')
        ]).then(([xterm, css]) => {
            if (this.disposed) return;
            installCss(css.default || css);
            this.replaceTerminal(xterm.Terminal);
        }).catch(error => {
            if (this.disposed) return;
            this.reportTerminalError(error);
        });
    }

    shouldComponentUpdate (nextProps, nextState) {
        return nextState.phase !== this.state.phase || nextState.error !== this.state.error ||
            nextState.inputBlocked !== this.state.inputBlocked ||
            nextProps.terminal !== this.props.terminal || nextProps.hint !== this.props.hint ||
            nextProps.locale !== this.props.locale;
    }

    componentDidUpdate (previous) {
        if (previous.terminal !== this.props.terminal && this.Terminal) this.replaceTerminal(this.Terminal);
    }

    reportTerminalError (error) {
        this.closeTerminal();
        this.setState({phase: 'error', error: String(error?.message || error), inputBlocked: false});
    }

    replaceTerminal (Terminal) {
        const host = this.host.current;
        const focused = host?.contains?.(host.ownerDocument?.activeElement);
        this.setState({phase: 'loading', error: null, inputBlocked: false});
        try {
            this.closeTerminal();
            this.open(Terminal);
            if (focused) this.term.focus();
        } catch (error) {
            this.reportTerminalError(error);
        }
    }

    componentWillUnmount () {
        this.disposed = true;
        this.closeTerminal();
    }

    closeTerminal () {
        const terminal = this.term;
        this.term = null;
        const unsubscribe = this.unsubscribe;
        this.unsubscribe = null;
        this.resizeObserver?.disconnect();
        this.resizeObserver = null;
        try { unsubscribe?.(); }
        finally { terminal?.dispose(); }
    }

    open (Terminal) {
        const {terminal} = this.props;
        this.Terminal = Terminal;
        const term = new Terminal({
            cols: terminal.cols || 80,
            rows: terminal.rows || 24,
            scrollback: 2000,
            convertEol: terminal.convertEol === true,
            cursorBlink: true,
            fontFamily: 'ui-monospace, SFMono-Regular, Menlo, Consolas, "Liberation Mono", monospace',
            fontSize: 12,
            theme: {background: '#0d1117', foreground: '#d0d7de', cursor: '#2ecc71'},
            linkHandler: {activate: openTerminalLink}
        });
        this.term = term;
        if (terminal.kind === 'pico') {
            // The runner already answered cursor queries, including ones in
            // the replay log. Suppress the duplicate CPR on the visible face.
            term.parser.registerCsiHandler({final: 'n'}, params => params.length === 1 && params[0] === 6);
        }
        let subscribed = false;
        let replayWrites = 0;
        const ready = () => {
            if (this.term === term && subscribed && replayWrites === 0) this.setState({phase: 'ready'});
        };
        const send = bytes => {
            if (this.term !== term || !subscribed || replayWrites) return;
            const blocked = terminal.send(bytes) === false;
            if (this.term !== term) return;
            this.setState(({inputBlocked}) => blocked === inputBlocked ? null : {inputBlocked: blocked});
        };
        term.attachCustomKeyEventHandler(ev => {
            const bytes = keyToBytes(ev, {
                applicationCursor: term.modes.applicationCursorKeysMode,
                applicationKeypad: term.modes.applicationKeypadMode
            });
            if (bytes === null) return true;              // xterm's own input path
            if (ev.type === 'keydown') {
                ev.preventDefault();
                ev.stopPropagation();
                send(bytes);
            }
            return false;                                 // keydown, keypress, keyup: ours
        });
        // Text xterm produced itself: IME/dead-key composition, a paste, a
        // terminal report. JS strings → UTF-8, as the table sends printables.
        term.onData(data => send(textToBytes(data)));
        // onBinary carries byte strings (mouse reports in X10 mode): one char, one byte.
        term.onBinary(data => send(Array.from(data, ch => ch.charCodeAt(0) & 0xff)));
        term.open(this.host.current);
        this.unsubscribe = terminal.subscribe((bytes, replay) => {
            if (this.term !== term) return;
            if (replay) {
                // xterm can answer a query as it parses output. Historical
                // queries redraw the screen without sending a second reply.
                replayWrites++;
                term.write(bytes, () => {
                    replayWrites--;
                    ready();
                });
            } else {
                term.write(bytes);
            }
        });
        const viewport = this.host.current.parentElement?.parentElement;
        if (viewport && typeof ResizeObserver !== 'undefined') {
            this.resizeObserver = new ResizeObserver(([entry]) => {
                if (this.term !== term) return;
                const {width, height} = entry?.contentRect || {};
                if (!(width > 0) || !(height > 0)) return;
                const size = Math.max(10, Math.min(24, Math.floor(Math.min(
                    (width - 12) / (term.cols * 0.61),
                    (height - 12) / (term.rows * 1.25)
                ))));
                if (term.options.fontSize !== size) term.options.fontSize = size;
            });
            this.resizeObserver.observe(viewport);
        }
        subscribed = true;
        ready();
    }

    render () {
        const {phase, error, inputBlocked} = this.state;
        return (
            <div>
                <div
                    data-testid={this.props.terminal.kind === 'pico' ? 'bw-picobb-terminal' : 'bw-linux-terminal'}
                    data-terminal-state={phase}
                    aria-busy={phase === 'loading'}
                    ref={this.host}
                    style={{
                        overflowX: 'auto', background: '#0d1117', padding: 4,
                        borderRadius: 4, minHeight: 60
                    }}
                />
                {(error || this.props.hint) && <div
                    style={{color: error ? '#e74c3c' : '#7f8c8d', fontSize: 11, marginTop: 4}}>
                    {error || this.props.hint}
                </div>}
                {inputBlocked && <div role="status" style={{color: '#f5bc63', fontSize: 11, marginTop: 4}}>
                    {t(this.props.locale, 'inputBlocked')}
                </div>}
            </div>
        );
    }
}

LinuxTerminal.propTypes = {
    terminal: PropTypes.shape({
        kind: PropTypes.string,
        cols: PropTypes.number,
        rows: PropTypes.number,
        subscribe: PropTypes.func.isRequired,
        send: PropTypes.func.isRequired
    }).isRequired,
    hint: PropTypes.string,
    locale: PropTypes.string
};

/** xterm's stylesheet, once per document (its class names are global). */
function installCss (text) {
    if (typeof document === 'undefined' || document.getElementById('bw-xterm-css')) return;
    const style = document.createElement('style');
    style.id = 'bw-xterm-css';
    style.textContent = String(text);
    document.head.appendChild(style);
}

export default LinuxTerminal;
