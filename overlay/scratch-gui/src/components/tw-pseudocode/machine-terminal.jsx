import React from 'react';
import MachineScreenHeader from './machine-screen-header.jsx';
import useMachineExport from './use-machine-export.js';

const LinuxTerminal = React.lazy(() =>
    import(/* webpackChunkName: "bw-xterm" */ './linux-terminal.jsx')
);

export default function MachineTerminal({session, isFullScreen, onToggleFullScreen, locale}) {
    const [transcript, setTranscript] = React.useState(null);
    const text = transcript?.session === session ? transcript.text : '';
    const [line, setLine] = React.useState('');
    const output = React.useRef(null);
    const fileInput = React.useRef(null);
    const {runExport, exportBusy, exportError} = useMachineExport(session);
    React.useLayoutEffect(() => {
        setTranscript(null);
        if (session.raw) return;
        let active = true;
        const unsubscribe = session.subscribe(value => {
            if (active) setTranscript({session, text: value});
        });
        return () => {
            active = false;
            unsubscribe();
        };
    }, [session]);
    React.useLayoutEffect(() => { setLine(''); }, [session]);
    React.useLayoutEffect(() => {
        if (output.current) output.current.scrollTop = output.current.scrollHeight;
    }, [session, text]);
    return (
        <section aria-label={session.title} data-testid="bw-machine-terminal"
            style={{height: '100%', minHeight: 0, display: 'flex', flexDirection: 'column',
                background: '#0d1117', color: '#d0d7de'}}>
            <MachineScreenHeader locale={locale} title={session.title} help={session.help}
                isFullScreen={isFullScreen} onToggleFullScreen={onToggleFullScreen} onReset={session.reset}
                importFileLabel={session.importFileLabel}
                onImportFile={session.importFile && (() => fileInput.current.click())}
                exportFileName={session.exportFileName}
                onExportFiles={session.exportFiles && (() => runExport(session.exportFiles))}
                exportImageLabel={session.exportImageLabel}
                onExportImage={session.exportImage && (() => runExport(session.exportImage))} exportBusy={exportBusy} />
            {session.importFile && (
                <input hidden ref={fileInput} type="file" accept=".bas,.txt,text/plain"
                    aria-label={session.importFileLabel} onChange={event => {
                        const [file] = event.target.files;
                        event.target.value = '';
                        if (file) runExport(async (current, signal) => {
                            await session.importFile(file, signal);
                            if (current()) setLine('');
                        });
                    }} />
            )}
            {exportError && <div role="alert" style={{padding: '4px 8px'}}>{exportError}</div>}
            {session.raw ? (
                <div style={{flex: 1, minHeight: 0, overflow: 'auto'}}>
                    <React.Suspense fallback={<div data-testid="bw-linux-terminal-loading">…</div>}>
                        <LinuxTerminal key={session.raw.id} terminal={session.raw} locale={locale} />
                    </React.Suspense>
                </div>
            ) : (
                <React.Fragment>
                    <pre ref={output} data-testid="bw-serial-console" aria-label={session.title}
                        style={{flex: 1, minHeight: 0, margin: 0, padding: 8, overflow: 'auto',
                            fontSize: 14, whiteSpace: 'pre-wrap', overflowWrap: 'anywhere'}}>{text}</pre>
                    {session.send && (
                        <form onSubmit={event => {
                            event.preventDefault();
                            if (session.send(line)) setLine('');
                        }} style={{display: 'flex', gap: 4, padding: 6}}>
                            <input type="text" data-testid="bw-serial-input" aria-label={session.inputLabel}
                                value={line} onChange={event => setLine(event.target.value)}
                                style={{flex: 1, minWidth: 0, fontFamily: 'monospace'}} />
                            <button type="submit" data-testid="bw-serial-send"
                                aria-label={session.inputLabel} title={session.inputLabel}>↵</button>
                        </form>
                    )}
                </React.Fragment>
            )}
        </section>
    );
}
