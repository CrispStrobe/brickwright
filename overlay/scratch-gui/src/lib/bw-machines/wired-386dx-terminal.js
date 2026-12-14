import {useCallback, useLayoutEffect, useMemo, useRef, useState} from 'react';
import {createWired386DXCOM1Terminal} from './wired-386dx.js';

/** The port is published by Circuit Designer. Machines admits the project that may use it. */
export function useWired386DXTerminal (vm, runtime, locale) {
    const provider = useMemo(() => ({vm, runtime}), [vm, runtime]);
    const providerRef = useRef(provider);
    providerRef.current = provider;
    const selectionRef = useRef(null);
    const portRef = useRef(null);
    const [selection, setSelection] = useState(null);
    const [port, setPort] = useState(null);
    const [attachment, setAttachment] = useState(null);
    const retire = useCallback(() => {
        selectionRef.current = null;
        setSelection(null);
    }, []);
    const select = useCallback(owner => {
        selectionRef.current = owner;
        setSelection(owner);
    }, []);
    const publishPort = useCallback(serial => {
        if (providerRef.current !== provider || vm?.runtime !== runtime) return;
        const binding = typeof serial?.onSerial === 'function' && typeof serial.sendSerialBytes === 'function' ?
            {provider, serial} : null;
        portRef.current = binding;
        setPort(binding);
    }, [provider, vm, runtime]);

    const owns = () => selection && selectionRef.current === selection && selection.vm === vm &&
        selection.runtime === runtime && vm.runtime === runtime && runtime.getTargetForStage?.() === selection.stage &&
        providerRef.current === provider && port?.provider === provider && portRef.current === port;
    const german = /^de/i.test(locale);
    useLayoutEffect(() => {
        if (!owns()) {
            setAttachment(null);
            return;
        }
        const terminal = createWired386DXCOM1Terminal(port.serial, {
            title: 'Intel386 DX COM1',
            help: german ? 'Starte die Schaltung und sende eine Zeile. Das Gastprogramm sendet sie über COM1 zurück.' :
                'Run the circuit, then send a line. The guest echoes it through COM1.',
            isCurrent: owns
        });
        setAttachment({selection, port, german, terminal});
        return () => terminal.dispose();
    }, [provider, selection, port, german]);

    const terminal = owns() && attachment?.selection === selection && attachment.port === port &&
        attachment.german === german ? attachment.terminal : null;
    return {select, retire, publishPort, terminal};
}
