import React from 'react';
import MachineScreenHeader from './machine-screen-header.jsx';
import useMachineExport from './use-machine-export.js';
import downloadBlob from '../../lib/download-blob.js';
import {readDosFloppyFiles, XKIM_SHORT_NAME} from '../../lib/bw-machines/kim1-xkim-fat.js';
import {saveDiskImage} from '../../lib/bw-machines/disk-image-download.js';
import {makeT} from '../../lib/bw-i18n.js';
import {keyToBytes} from '../../lib/bw-debug/terminal-keys.js';
import {pcSet1Bytes} from '../../lib/bw-machines/pc-scancodes.js';
import {spectrumKeyboardEvent} from '../../lib/bw-machines/spectrum-keyboard.js';
import {ps2ButtonBit, ps2Delta} from '../../lib/bw-machines/ps2-pointer.js';

const exportHelp = makeT({
    en: {paste: 'Paste plain ASCII text into the screen.', pasteAscii: 'Paste plain ASCII text for this machine.',
        pasteBlocked: 'The machine could not accept all the pasted text.',
        keyBlocked: 'The machine could not accept that keystroke.', openCpm: 'Open disk', cpm: 'Save in CP/M, then choose Save image to download drive A. Opening a disk restarts this machine.', save: 'Save your work in the guest, then use Save image to download a copy of the floppy.',
        snapshot: 'Save snapshot',
        saveMinix: 'Run shutdown -h now and wait for the boot monitor. Save image creates a disk you can open from the MINIX native C entry in Machines.',
        missing: '{name} is missing. Wait for the guest build to finish or check its output.'},
    de: {paste: 'Füge ASCII-Text auf dem Bildschirm ein.', pasteAscii: 'Füge für diesen Rechner reinen ASCII-Text ein.',
        pasteBlocked: 'Der Rechner konnte nicht den gesamten eingefügten Text annehmen.',
        keyBlocked: 'Der Rechner konnte den Tastendruck nicht annehmen.', openCpm: 'Diskette öffnen', cpm: 'Speichere unter CP/M und lade Laufwerk A mit Abbild speichern herunter. Beim Öffnen startet der Rechner neu.', save: 'Speichere deine Arbeit im Gastsystem. Mit Abbild speichern lädst du eine Kopie der Diskette herunter.',
        saveMinix: 'Führe shutdown -h now aus und warte auf den Boot-Monitor. Das gespeicherte Abbild lässt sich unter Maschinen beim nativen MINIX-C-Compiler öffnen.',
        snapshot: 'Snapshot speichern',
        missing: '{name} fehlt. Warte auf den Build im Gastsystem oder prüfe dessen Ausgabe.'}
});

function serialInputError (send, data, locale, refused) {
    try {
        if (send(data) !== false) return '';
    } catch {
        // A guest may go away while its screen still has focus.
    }
    return exportHelp(locale, refused);
}

/** The screen face of a mirrored machine (Spectrum, PC benches, CP/M TMS9918,
 * LabWired displays) in the Widgets pane: the screen-face chrome around the
 * machine's frame. The panel owns frame storage; this face only paints it and
 * sends live input to the active machine runner. */
export default function MachineConsole({widget, title, displayAspect, keyIn, serialIn, mouseIn, keyboardSet, captureFloppy,
    captureDisk, cpmDrive, captureSpectrumSnapshot, isFullScreen, onToggleFullScreen, headerActions, locale}) {
    const root = React.useRef(null);
    const canvas = React.useRef(null);
    const aspect = displayAspect ?? widget.config.displayAspect;
    const hasDisplayAspect = Number.isFinite(aspect) && aspect > 0;
    const held = React.useRef(new Set());
    const spectrumHeld = React.useRef(new Map());
    const buttons = React.useRef(0);
    const point = React.useRef(null);
    const pointerOwner = React.useRef(null);
    const capture = React.useRef(null);
    const [focused, setFocused] = React.useState(false);
    const [serialError, setSerialError] = React.useState('');
    const fileSession = React.useMemo(() => ({}), [captureSpectrumSnapshot, captureDisk, cpmDrive, captureFloppy]);
    const {runExport, exportBusy, exportError, fileInput, pickerKey, openFilePicker, takeFile} = useMachineExport(fileSession);
    const keyboardHelp = (keyIn || serialIn) && (mouseIn ? 'Click the screen to use the keyboard and mouse.'
        : 'Click the screen to type into the machine.');
    const spectrumHelp = keyboardSet === 'spectrum' && keyIn && (/^de/i.test(locale)
        ? 'Satzzeichen direkt eingeben. Alt ist Symbol Shift, Esc unterbricht das Programm.'
        : 'Type punctuation directly. Alt is Symbol Shift. Esc sends Break.');
    const declaredOutput = widget.config.floppyExportFile;
    const output = captureFloppy && typeof declaredOutput === 'string' && XKIM_SHORT_NAME.test(declaredOutput)
        ? declaredOutput.toUpperCase() : null;
    const diskHelp = captureDisk ? exportHelp(locale, 'saveMinix') : cpmDrive ? exportHelp(locale, 'cpm') :
        captureFloppy && exportHelp(locale, 'save');
    const help = [keyboardHelp, serialIn && exportHelp(locale, 'paste'), spectrumHelp, diskHelp].filter(Boolean).join(' ');
    const {width, height} = widget.config;
    const {rgba, signal, frame} = widget.state;
    const pixels = Array.isArray(rgba) || (ArrayBuffer.isView(rgba) && rgba.BYTES_PER_ELEMENT === 1) ?
        rgba.length : rgba instanceof ArrayBuffer ? rgba.byteLength : 0;
    const hasFrame = signal !== false && Number.isSafeInteger(width) && width > 0 &&
        Number.isSafeInteger(height) && height > 0 && pixels === width * height * 4;
    React.useEffect(() => {
        const el = canvas.current;
        if (!el) return;
        const ctx = el.getContext('2d');
        if (!ctx) return;
        if (!hasFrame) {
            ctx.clearRect(0, 0, el.width, el.height);
            return;
        }
        if (el.width !== width) el.width = width;
        if (el.height !== height) el.height = height;
        ctx.putImageData(new ImageData(new Uint8ClampedArray(rgba), width, height), 0, 0);
    }, [rgba, hasFrame, frame, width, height]);

    const releasePointer = () => {
        const pressed = buttons.current;
        const trackedCapture = capture.current;
        buttons.current = 0;
        point.current = null;
        pointerOwner.current = null;
        capture.current = null;
        if (trackedCapture?.node.hasPointerCapture?.(trackedCapture.id)) {
            try { trackedCapture.node.releasePointerCapture(trackedCapture.id); } catch { /* pointer ended */ }
        }
        if (pressed) mouseIn?.({dx: 0, dy: 0, buttons: 0});
    };
    const endPointer = e => {
        const tracked = pointerOwner.current ?? point.current?.id;
        if (e?.pointerId == null || tracked == null || e.pointerId === tracked) releasePointer();
    };
    const pointerLeave = e => {
        if (!capture.current?.node.hasPointerCapture?.(e.pointerId)) endPointer(e);
    };
    const releaseKeys = () => {
        if (keyboardSet === 'spectrum') {
            if (spectrumHeld.current.size) keyIn?.([]);
            spectrumHeld.current.clear();
        } else {
            for (const code of held.current) {
                for (const byte of pcSet1Bytes(code, false, keyboardSet === 'at-set1')) keyIn?.(byte);
            }
        }
        held.current.clear();
    };
    const release = () => {
        releaseKeys();
        releasePointer();
    };
    React.useLayoutEffect(() => {
        const visibilityChange = () => {
            if (document.visibilityState === 'hidden') release();
        };
        window.addEventListener('blur', release);
        window.addEventListener('pagehide', release);
        document.addEventListener('visibilitychange', visibilityChange);
        return () => {
            window.removeEventListener('blur', release);
            window.removeEventListener('pagehide', release);
            document.removeEventListener('visibilitychange', visibilityChange);
        };
    }, [keyIn, mouseIn, keyboardSet]);
    React.useLayoutEffect(() => () => releasePointer(), [mouseIn]);
    React.useLayoutEffect(() => setSerialError(''), [serialIn]);
    React.useLayoutEffect(() => {
        if (!keyIn && !serialIn) return undefined;
        // Scratch's global keyboard listener can stop propagation before React's
        // delegated onKeyDown reaches this component. Window capture runs first,
        // and only when the console itself has focus.
        const onKey = (e, down) => {
            if (!root.current || document.activeElement !== root.current) return;
            if (down && (e.defaultPrevented || document.visibilityState === 'hidden')) return;
            if (serialIn) {
                if (!down || e.key === 'Tab' || (e.ctrlKey && !e.altKey && /^v$/i.test(e.key))) return;
                const encoded = keyToBytes(e);
                if (!encoded || encoded.length !== 1 || encoded[0] > 0x7f) return;
                e.preventDefault();
                e.stopPropagation();
                const byte = e.key === 'Backspace' ? 0x08 : encoded[0];
                setSerialError(serialInputError(serialIn, byte, locale, 'keyBlocked'));
                return;
            }
            if (down && e.repeat && !(keyboardSet === 'spectrum' ? spectrumHeld : held).current.has(e.code)) return;
            if (keyboardSet === 'spectrum') {
                const names = spectrumKeyboardEvent(spectrumHeld.current, e, down);
                if (names === null) return;
                e.preventDefault();
                e.stopPropagation();
                keyIn(names);
                return;
            }
            if (down && (e.metaKey || e.isComposing || e.keyCode === 229)) return;
            const code = e.code;
            const bytes = pcSet1Bytes(code, down, keyboardSet === 'at-set1');
            if (bytes == null || (!down && !held.current.has(code))) return;
            e.preventDefault(); e.stopPropagation();
            if (down) {
                if (held.current.has(code)) return;
                held.current.add(code);
            } else {
                held.current.delete(code);
            }
            for (const byte of bytes) keyIn(byte);
        };
        const down = e => onKey(e, true);
        const up = e => onKey(e, false);
        window.addEventListener('keydown', down, true);
        window.addEventListener('keyup', up, true);
        return () => {
            window.removeEventListener('keydown', down, true);
            window.removeEventListener('keyup', up, true);
            releaseKeys();
        };
    }, [keyIn, serialIn, keyboardSet, locale]);
    const pasteSerial = e => {
        if (e.defaultPrevented || document.visibilityState === 'hidden' ||
            e.target !== root.current || document.activeElement !== root.current) return;
        const text = e.clipboardData?.getData('text/plain');
        if (!text) return;
        e.preventDefault();
        e.stopPropagation();
        if (/[^\x20-\x7e\r\n\t]/.test(text)) {
            setSerialError(exportHelp(locale, 'pasteAscii'));
            return;
        }
        setSerialError(serialInputError(serialIn, text.replace(/\r?\n/g, '\r'), locale, 'pasteBlocked'));
    };
    const pointerMove = e => {
        if (!mouseIn || document.visibilityState === 'hidden' ||
            (pointerOwner.current != null && e.pointerId !== pointerOwner.current)) return;
        if (!Number.isFinite(e.clientX) || !Number.isFinite(e.clientY)) return;
        const previousButtons = buttons.current;
        // Chord changes arrive on pointermove after the first press.
        if (pointerOwner.current != null && Number.isInteger(e.buttons) && e.buttons >= 0) buttons.current = e.buttons & 7;
        const next = {id: e.pointerId, x: e.clientX, y: e.clientY};
        const prev = point.current?.id === next.id ? point.current : null;
        point.current = next;
        const dx = prev ? ps2Delta(next.x - prev.x) : 0;
        const dy = prev ? ps2Delta(next.y - prev.y) : 0;
        if (dx || dy || buttons.current !== previousButtons) mouseIn({dx, dy, buttons: buttons.current});
        if (previousButtons && !buttons.current) releasePointer();
    };
    const pointerDown = e => {
        if (e.defaultPrevented || document.visibilityState === 'hidden') return;
        const bit = ps2ButtonBit(e.button);
        if (!mouseIn) {
            root.current?.focus();
            return;
        }
        if (!bit || (buttons.current & bit) || (pointerOwner.current != null && e.pointerId !== pointerOwner.current)) return;
        root.current?.focus();
        e.preventDefault();
        if (!capture.current) {
            try {
                e.currentTarget.setPointerCapture(e.pointerId);
                capture.current = {node: e.currentTarget, id: e.pointerId};
            } catch { /* synthetic pointer */ }
        }
        pointerOwner.current = e.pointerId;
        point.current = Number.isFinite(e.clientX) && Number.isFinite(e.clientY)
            ? {id: e.pointerId, x: e.clientX, y: e.clientY} : null;
        buttons.current |= bit;
        mouseIn({dx: 0, dy: 0, buttons: buttons.current});
    };
    const pointerUp = e => {
        if (!mouseIn || (pointerOwner.current != null && e.pointerId !== pointerOwner.current)) return;
        const reported = Number.isInteger(e.buttons) && e.buttons >= 0 ? e.buttons : ~ps2ButtonBit(e.button);
        const remaining = buttons.current & reported;
        if (remaining === buttons.current) return;
        if (!remaining) {
            releasePointer();
            return;
        }
        buttons.current = remaining;
        mouseIn({dx: 0, dy: 0, buttons: remaining});
    };
    const toggleFull = () => {
        release();
        onToggleFullScreen();
        root.current?.focus();
    };
    return (
        <div ref={root} data-testid="bw-machine-console" tabIndex={0}
            onPaste={serialIn ? pasteSerial : undefined}
            onFocus={() => setFocused(true)} onBlur={() => { setFocused(false); release(); }}
            style={{flex: '1 1 0', width: '100%', height: '100%', minHeight: 0, background: '#000',
                display: 'flex', flexDirection: 'column', outline: focused ? '2px solid #60a5fa' : 'none',
                outlineOffset: -2}}>
            <MachineScreenHeader locale={locale} title={title || widget.name}
                help={help} isFullScreen={isFullScreen} onToggleFullScreen={onToggleFullScreen && toggleFull}
                onImportFile={cpmDrive && openFilePicker}
                importFileLabel={exportHelp(locale, 'openCpm')}
                exportFileName={output}
                onExportFiles={output && (() => runExport(async isCurrent => {
                    const files = readDosFloppyFiles(await captureFloppy());
                    if (!isCurrent()) return;
                    const file = files.find(entry => entry.name === output);
                    if (!file?.bytes.length) throw new Error(exportHelp(locale, 'missing', {name: output}));
                    await downloadBlob(file.name, new Blob([file.bytes], {type: 'application/octet-stream'}), {isCurrent});
                }))}
                exportImageLabel={captureSpectrumSnapshot && exportHelp(locale, 'snapshot')}
                onExportImage={captureSpectrumSnapshot ? () => runExport(async isCurrent => {
                    const bytes = await captureSpectrumSnapshot();
                    if (isCurrent()) {
                        await downloadBlob('spectrum-session.z80', new Blob([bytes], {type: 'application/octet-stream'}),
                            {allowBrowserShare: false, isCurrent});
                    }
                }) : (captureDisk || cpmDrive || captureFloppy) && (() => runExport(async isCurrent => {
                    if (cpmDrive) return saveDiskImage('cpm-drive-a.img', cpmDrive.capture(), isCurrent);
                    const bytes = captureDisk ? await captureDisk() : captureFloppy();
                    await saveDiskImage(captureDisk ? widget.config.diskImageFileName : 'freedos-session.img', bytes, isCurrent);
                }))} exportBusy={exportBusy}>
                {headerActions}
            </MachineScreenHeader>
            {cpmDrive && <input hidden key={pickerKey} ref={fileInput} type="file" accept=".img,.dsk,application/octet-stream"
                aria-label={exportHelp(locale, 'openCpm')} onChange={event => {
                    const file = takeFile(event.currentTarget);
                    if (file) runExport((isCurrent, signal) => cpmDrive.open(file, isCurrent, signal));
                }} />}
            {exportError && <div role="alert" style={{padding: '4px 8px', color: '#fecaca'}}>{exportError}</div>}
            {serialIn && serialError && <div role="status" style={{padding: '4px 8px', color: '#f5bc63'}}>{serialError}</div>}
            <div onPointerMove={pointerMove} onPointerDown={pointerDown} onPointerUp={pointerUp}
                onPointerLeave={pointerLeave} onPointerCancel={endPointer} onLostPointerCapture={endPointer}
                onContextMenu={e => { if (mouseIn) e.preventDefault(); }}
                style={{flex: 1, minHeight: 0, display: 'flex', alignItems: 'center', justifyContent: 'center',
                    position: 'relative', overflow: 'hidden', containerType: hasDisplayAspect ? 'size' : undefined}}>
                <canvas ref={canvas} data-testid="bw-machine-canvas"
                    style={{display: 'block', imageRendering: 'pixelated',
                        width: hasDisplayAspect ? `min(100cqw, ${100 * aspect}cqh)` : '100%',
                        height: hasDisplayAspect ? `min(100cqh, ${100 / aspect}cqw)` : '100%',
                        objectFit: hasDisplayAspect ? 'fill' : 'contain'}} />
                {!hasFrame && <span style={{position: 'absolute', color: '#4ade80'}}>NO SIGNAL</span>}
            </div>
        </div>
    );
}
