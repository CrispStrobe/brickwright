// SPDX-License-Identifier: BSD-3-Clause
import React from 'react';
import {makeT} from '../../lib/bw-i18n.js';

const VduTerminal = React.lazy(() => import(/* webpackChunkName: "bw-vdu-terminal" */ './vdu-terminal.jsx'));
const t = makeT({
    en: {sdl: 'Firmware graphics · SDL in app', canvas: 'Firmware graphics · canvas preview',
        limit: 'The graphics stream reached its 1 MiB capture limit. Run again to start a new screen.'},
    de: {sdl: 'Firmware-Grafik · SDL in der App', canvas: 'Firmware-Grafik · Canvas-Vorschau',
        limit: 'Die Grafikaufzeichnung hat 1 MiB erreicht. Starte das Programm für einen neuen Bildschirm erneut.'}
});

export default function FirmwareVduDisplay ({source, locale}) {
    const sdl = globalThis.crossOriginIsolated && typeof SharedArrayBuffer === 'function' &&
        window.location.origin !== 'null';
    const [epoch, setEpoch] = React.useState(source.epoch);
    const [preview, setPreview] = React.useState('');
    const [overflow, setOverflow] = React.useState(false);
    const bridge = React.useRef(null);
    React.useEffect(() => {
        let seenEpoch = source.epoch;
        let offset = 0;
        let frame;
        const update = () => {
            if (source.epoch !== seenEpoch) {
                seenEpoch = source.epoch;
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
                }
                if (chunk?.overflow) setOverflow(true);
            }
            frame = requestAnimationFrame(update);
        };
        frame = requestAnimationFrame(update);
        return () => {
            cancelAnimationFrame(frame);
            bridge.current?.close();
        };
    }, [source, sdl]);

    const title = t(locale, sdl ? 'sdl' : 'canvas');
    const attach = event => {
        bridge.current?.close();
        const channel = new MessageChannel();
        bridge.current = channel.port1;
        channel.port1.onmessage = ({data}) => {
            if (data?.type !== 'read' || source.epoch !== epoch) return;
            const chunk = source.read(data.offset);
            if (chunk) channel.port1.postMessage(chunk, [chunk.bytes.buffer]);
        };
        event.currentTarget.contentWindow.postMessage({type: 'brickwright-firmware-vdu'}, window.location.origin,
            [channel.port2]);
    };
    return <section aria-label={title} data-testid="bw-firmware-vdu" style={{flex: '1 1 60%', minHeight: 0,
        display: 'flex', flexDirection: 'column', background: '#000'}}>
        <div style={{padding: '3px 8px', fontSize: 11}}>{title}</div>
        {sdl ? <iframe key={epoch} src={new URL('static/crispbasic-sdl/firmware-vdu.html', document.baseURI).href}
            title={title} allow="cross-origin-isolated" onLoad={attach}
            style={{flex: 1, minHeight: 0, width: '100%', border: 0}} /> :
            <div style={{flex: 1, minHeight: 0, containerType: 'size', position: 'relative'}}>
                <React.Suspense fallback={null}><VduTerminal output={preview} resetKey={epoch} fit /></React.Suspense>
            </div>}
        {overflow && <div role="status" style={{padding: '3px 8px', fontSize: 11}}>{t(locale, 'limit')}</div>}
    </section>;
}
