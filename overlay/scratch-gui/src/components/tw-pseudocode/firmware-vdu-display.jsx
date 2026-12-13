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

function FirmwareVduPreview({source, epoch, locale}) {
    const [preview, setPreview] = React.useState('');
    const [overflow, setOverflow] = React.useState(false);
    React.useEffect(() => {
        let offset = 0;
        let frame = null;
        let active = true;
        const schedule = () => {
            if (active && frame === null && source.epoch === epoch) frame = requestAnimationFrame(update);
        };
        const update = () => {
            frame = null;
            if (!active || source.epoch !== epoch) return;
            const chunk = source.read(offset);
            if (chunk?.bytes.length) {
                offset += chunk.bytes.length;
                const text = chunk.bytes.reduce((value, byte) => value + String.fromCharCode(byte), '');
                setPreview(current => current + text);
                if (!chunk.overflow) schedule();
            }
            if (chunk?.overflow) setOverflow(true);
        };
        const unsubscribe = source.subscribe(schedule);
        schedule();
        return () => {
            active = false;
            unsubscribe();
            if (frame !== null) cancelAnimationFrame(frame);
        };
    }, [source, epoch]);
    return <>
        <div style={{flex: 1, minHeight: 0, containerType: 'size', position: 'relative'}}>
            <React.Suspense fallback={null}><VduTerminal output={preview} fit /></React.Suspense>
        </div>
        {overflow && <div role="status" style={{padding: '3px 8px', fontSize: 11}}>{t(locale, 'limit')}</div>}
    </>;
}

function FirmwareVduSdl({source, epoch, locale, title, onFailure}) {
    const [ready, setReady] = React.useState(false);
    const bridge = React.useRef(null);
    const mounted = React.useRef(false);
    const closeBridge = () => {
        const previous = bridge.current;
        bridge.current = null;
        previous?.connection?.close();
    };
    React.useLayoutEffect(() => {
        mounted.current = true;
        return () => {
            mounted.current = false;
            closeBridge();
        };
    }, []);
    React.useLayoutEffect(() => {
        if (ready) return undefined;
        let active = true;
        const timer = setTimeout(() => {
            if (active && source.epoch === epoch) onFailure();
        }, SDL_START_TIMEOUT_MS);
        return () => {
            active = false;
            clearTimeout(timer);
        };
    }, [source, epoch, ready, onFailure]);

    const attach = event => {
        if (!mounted.current || source.epoch !== epoch) return;
        const frame = event.currentTarget;
        let channel;
        try {
            const document = frame.contentDocument;
            // The iframe can report its initial blank document before navigation commits.
            if (document?.URL === 'about:blank') return;
            closeBridge();
            setReady(false);
            const target = frame.contentWindow;
            if (!target || !document?.documentElement?.hasAttribute('data-bw-firmware-vdu')) {
                onFailure();
                return;
            }
            channel = new MessageChannel();
            const attempt = {connection: null};
            bridge.current = attempt;
            attempt.connection = connectFirmwareVdu(source, channel.port1, {
                onStatus: status => {
                    if (bridge.current !== attempt || source.epoch !== epoch) return;
                    if (status === 'ready') setReady(true);
                    else onFailure();
                }
            });
            target.postMessage({type: 'brickwright-firmware-vdu'}, window.location.origin, [channel.port2]);
        } catch {
            if (bridge.current?.connection) closeBridge();
            else channel?.port1.close();
            channel?.port2.close();
            onFailure();
        }
    };
    return <>
        {!ready && <div role="status" style={{padding: '3px 8px', fontSize: 11}}>{t(locale, 'loading')}</div>}
        <iframe src={new URL('static/crispbasic-sdl/firmware-vdu.html', document.baseURI).href}
            title={title} allow="cross-origin-isolated" onLoad={attach}
            style={{flex: 1, minHeight: 0, width: '100%', border: 0}} />
    </>;
}

function FirmwareVduRun({source, epoch, locale, canUseSdl, useCanvas, onToggle}) {
    const [failed, setFailed] = React.useState(false);
    const onFailure = React.useCallback(() => setFailed(true), []);
    const sdl = canUseSdl && !useCanvas && !failed;
    const title = t(locale, sdl ? 'sdl' : 'canvas');
    return <section aria-label={title} data-testid="bw-firmware-vdu" style={{flex: '1 1 60%', minHeight: 0,
        display: 'flex', flexDirection: 'column', background: '#000'}}>
        <div style={{padding: '3px 8px', fontSize: 11, display: 'flex', alignItems: 'center',
            justifyContent: 'space-between', flexWrap: 'wrap', gap: 4}}>
            <span>{title}</span>
            {canUseSdl && <button type="button" onClick={() => {
                setFailed(false);
                onToggle(sdl);
            }}>{t(locale, sdl ? 'useCanvas' : 'useSdl')}</button>}
        </div>
        {failed && <div role="status" style={{padding: '3px 8px', fontSize: 11}}>{t(locale, 'fallback')}</div>}
        {sdl ? <FirmwareVduSdl source={source} epoch={epoch} locale={locale} title={title} onFailure={onFailure} /> :
            <FirmwareVduPreview source={source} epoch={epoch} locale={locale} />}
    </section>;
}

export default function FirmwareVduDisplay({source, locale}) {
    const origin = globalThis.window?.location?.origin;
    const canUseSdl = globalThis.crossOriginIsolated && typeof SharedArrayBuffer === 'function' &&
        Boolean(origin && origin !== 'null');
    const [frame, setFrame] = React.useState(() => ({source, epoch: source.epoch, revision: 0}));
    const [canvasSource, setCanvasSource] = React.useState(null);
    if (frame.source !== source) setFrame({source, epoch: source.epoch, revision: frame.revision + 1});
    React.useLayoutEffect(() => {
        let active = true;
        let observedEpoch;
        const syncEpoch = () => {
            const epoch = source.epoch;
            if (!active || observedEpoch === epoch) return;
            observedEpoch = epoch;
            setFrame(current => current.source === source && current.epoch !== epoch ?
                {source, epoch, revision: current.revision + 1} : current);
        };
        const unsubscribe = source.subscribe(syncEpoch);
        syncEpoch();
        return () => {
            active = false;
            unsubscribe();
        };
    }, [source]);
    return <FirmwareVduRun key={frame.revision} source={source} epoch={frame.epoch} locale={locale}
        canUseSdl={canUseSdl} useCanvas={canvasSource === source} onToggle={useCanvas => setCanvasSource(useCanvas ? source : null)} />;
}
