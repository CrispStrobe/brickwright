// SPDX-License-Identifier: BSD-3-Clause
import React from 'react';

/** Keep asynchronous file operations scoped to the console that started them. */
export default function useMachineExport (session) {
    const owner = React.useRef(null);
    const [exportBusy, setExportBusy] = React.useState(false);
    const [exportError, setExportError] = React.useState('');
    React.useLayoutEffect(() => {
        setExportBusy(false);
        setExportError('');
        return () => {
            const request = owner.current;
            owner.current = null;
            request?.abort();
        };
    }, [session]);
    const runExport = async action => {
        if (owner.current) return;
        const request = new AbortController();
        owner.current = request;
        const current = () => owner.current === request;
        setExportBusy(true);
        setExportError('');
        try {
            await action(current, request.signal);
        } catch (error) {
            if (current()) setExportError(error?.message || String(error ?? 'File operation failed.'));
        } finally {
            if (current()) {
                owner.current = null;
                setExportBusy(false);
            }
        }
    };
    return {runExport, exportBusy, exportError};
}
