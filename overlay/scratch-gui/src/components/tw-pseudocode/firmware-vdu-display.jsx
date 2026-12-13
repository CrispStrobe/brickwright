// SPDX-License-Identifier: BSD-3-Clause
import React from 'react';
import {makeT} from '../../lib/bw-i18n.js';
import {connectFirmwareVdu} from '../../lib/bw-debug/firmware-vdu.js';

const VduTerminal = React.lazy(() => import(/* webpackChunkName: "bw-vdu-terminal" */ './vdu-terminal.jsx'));
const SDL_START_TIMEOUT_MS = 30_000;
const t = makeT({
    en: {sdl: 'Firmware graphics · SDL in app', canvas: 'Firmware graphics · canvas preview',
        loading: 'Preparing SDL graphics…', fallback: 'SDL graphics are unavailable. Showing the canvas preview.',
        useCanvas: 'Use canvas preview', useSdl: 'Try SDL graphics',
        limit: 'The graphics stream reached its 1 MiB capture limit. Run again to start a new screen.'},
    de: {sdl: 'Firmware-Grafik · SDL in der App', canvas: 'Firmware-Grafik · Canvas-Vorschau',
        loading: 'SDL-Grafik wird vorbereitet…', fallback: 'SDL-Grafik ist nicht verfügbar. Die Canvas-Vorschau wird angezeigt.',
        useCanvas: 'Canvas-Vorschau verwenden', useSdl: 'SDL-Grafik versuchen',
        limit: 'Die Grafikaufzeichnung hat 1 MiB erreicht. Starte das Programm für einen neuen Bildschirm erneut.'}
});

export default function FirmwareVduDisplay ({source, locale}) {
    const canUseSdl = globalThis.crossOriginIsolated && typeof SharedArrayBuffer === 'function' &&
        window.location.origin !== 'null';
    const [epoch, setEpoch] = React.useState(source.epoch);
    const [preview, setPreview] = React.useState('');
    const [overflow, setOverflow] = React.useState(false);
    const [selection, setSelection] = React.useState(null);
    const [readyView, setReadyView] = React.useState(null);
    const frameView = React.useMemo(() => ({source, epoch}), [source, epoch]);
    const choice = selection?.source === source ? selection.mode : 'sdl';
    const sdl = canUseSdl && choice === 'sdl';
    const ready = readyView === frameView;
    const bridge = React.useRef(null);
    React.useEffect(() => {
        if (!sdl || ready) return;
        const timer = setTimeout(() => setSelection({source, mode: 'fallback'}), SDL_START_TIMEOUT_MS);
        return () => clearTimeout(timer);
    }, [source, frameView, sdl, ready]);
    React.useEffect(() => {
        let seenEpoch = source.epoch;
        let offset = 0;
        let frame = null;
        setPreview('');
        setEpoch(seenEpoch);
        setOverflow(false);
        const update = () => {
            frame = null;
            if (source.epoch !== seenEpoch) {
                seenEpoch = source.epoch;
                bridge.current?.close();
                bridge.current = null;
                offset = 0;
                setPreview('');
                setEpoch(seenEpoch);
                setOverflow(false);
            }
            if (!sdl) {
                const chunk = source.read(offset);
                if (chunk?.bytes.length) {
                    offset += chunk.bytes.length;
                    const text = chunk.bytes.reduce((value, byte) => value + String.fromCharCode(byte), '');
                    setPreview(current => current + text);
                    schedule();
                }
                if (chunk?.overflow) setOverflow(true);
            }
        };
        const schedule = () => {
            if (frame === null) frame = requestAnimationFrame(update);
        };
        const unsubscribe = source.subscribe(() => {
            if (!sdl || source.epoch !== seenEpoch) schedule();
        });
        schedule();
        return () => {
            unsubscribe();
            if (frame !== null) cancelAnimationFrame(frame);
            bridge.current?.close();
            bridge.current = null;
        };
    }, [source, sdl]);

    const title = t(locale, sdl ? 'sdl' : 'canvas');
    const attach = event => {
        if (source.epoch !== epoch) return;
        bridge.current?.close();
        const channel = new MessageChannel();
        const frame = event.currentTarget;
        if (!frame.contentDocument?.documentElement?.hasAttribute('data-bw-firmware-vdu')) {
            channel.port1.close();
            channel.port2.close();
            setSelection({source, mode: 'fallback'});
            return;
        }
        bridge.current = connectFirmwareVdu(source, channel.port1, {
            onStatus: status => {
                if (status === 'ready') setReadyView(frameView);
                else if (status === 'failed') setSelection({source, mode: 'fallback'});
            }
        });
        frame.contentWindow.postMessage({type: 'brickwright-firmware-vdu'}, window.location.origin, [channel.port2]);
    };
    return <section aria-label={title} data-testid="bw-firmware-vdu" style={{flex: '1 1 60%', minHeight: 0,
        display: 'flex', flexDirection: 'column', background: '#000'}}>
        <div style={{padding: '3px 8px', fontSize: 11, display: 'flex', alignItems: 'center',
            justifyContent: 'space-between', flexWrap: 'wrap', gap: 4}}>
            <span>{title}</span>
            {canUseSdl && <button type="button" onClick={() => {
                setReadyView(null);
                setSelection({source, mode: sdl ? 'canvas' : 'sdl'});
            }}>{t(locale, sdl ? 'useCanvas' : 'useSdl')}</button>}
        </div>
        {((sdl && !ready) || choice === 'fallback') && <div role="status" style={{padding: '3px 8px', fontSize: 11}}>
            {t(locale, choice === 'fallback' ? 'fallback' : 'loading')}
        </div>}
        {sdl ? <iframe key={epoch} src={new URL('static/crispbasic-sdl/firmware-vdu.html', document.baseURI).href}
            title={title} allow="cross-origin-isolated" onLoad={attach}
            style={{flex: 1, minHeight: 0, width: '100%', border: 0}} /> :
            <div style={{flex: 1, minHeight: 0, containerType: 'size', position: 'relative'}}>
                <React.Suspense fallback={null}><VduTerminal output={preview} resetKey={epoch} fit /></React.Suspense>
            </div>}
        {overflow && <div role="status" style={{padding: '3px 8px', fontSize: 11}}>{t(locale, 'limit')}</div>}
    </section>;
}
