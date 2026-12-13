// SPDX-License-Identifier: BSD-3-Clause
import React from 'react';

const fileError = error => error?.message || String(error ?? 'File operation failed.');

/** Keep asynchronous file operations scoped to the console that started them. */
export default function useMachineExport (session) {
    const scope = React.useMemo(() => ({}), [session]);
    const mountedScope = React.useRef(null);
    const owner = React.useRef(null);
    const fileInput = React.useRef(null);
    const picker = React.useRef(null);
    const [pickerView, setPickerView] = React.useState(() => ({session, key: 0}));
    if (!Object.is(pickerView.session, session)) setPickerView({session, key: pickerView.key + 1});
    const [exportBusy, setExportBusy] = React.useState(false);
    const [exportError, setExportError] = React.useState('');
    const revoke = () => {
        const request = owner.current;
        request?.abort();
        owner.current = null;
    };
    React.useLayoutEffect(() => {
        mountedScope.current = scope;
        setExportBusy(false);
        setExportError('');
        return () => {
            mountedScope.current = null;
            picker.current = null;
            revoke();
        };
    }, [scope]);
    const isMounted = () => mountedScope.current === scope;
    const runExport = async action => {
        if (!isMounted() || owner.current) return;
        const request = new AbortController();
        owner.current = request;
        const current = () => isMounted() && owner.current === request && !request.signal.aborted;
        setExportBusy(true);
        setExportError('');
        try {
            await action(current, request.signal);
        } catch (error) {
            if (current()) setExportError(fileError(error));
        } finally {
            if (current()) {
                owner.current = null;
                setExportBusy(false);
            }
        }
    };
    const openFilePicker = () => {
        const input = fileInput.current;
        if (!isMounted() || owner.current || !input) return;
        picker.current = input;
        setExportError('');
        try {
            input.click();
        } catch (error) {
            if (isMounted() && picker.current === input) {
                picker.current = null;
                setExportError(fileError(error));
            }
        }
    };
    const takeFile = input => {
        const file = input.files?.[0];
        input.value = '';
        if (!isMounted() || picker.current !== input || fileInput.current !== input) return null;
        picker.current = null;
        return file;
    };
    const cancelExport = () => {
        if (!isMounted()) return false;
        if (picker.current) {
            picker.current = null;
            // A late change event from this input must keep its old DOM identity.
            setPickerView(view => ({session, key: view.key + 1}));
        }
        revoke();
        setExportBusy(false);
        setExportError('');
        return true;
    };
    return {runExport, cancelExport, exportBusy, exportError, fileInput, pickerKey: pickerView.key, openFilePicker, takeFile};
}
