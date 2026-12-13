const browserDownload = (filename, blob, isCurrent) => {
    // Use special ms version if available to get it working on Edge.
    if (navigator.msSaveOrOpenBlob) {
        navigator.msSaveOrOpenBlob(blob, filename);
        return;
    }

    if ('download' in HTMLAnchorElement.prototype) {
        const downloadLink = document.createElement('a');
        const url = window.URL.createObjectURL(blob);
        const release = () => {
            try {
                downloadLink.remove();
            } finally {
                window.URL.revokeObjectURL(url);
            }
        };
        let scheduled = false;
        try {
            downloadLink.href = url;
            downloadLink.download = filename;
            downloadLink.type = blob.type;
            document.body.appendChild(downloadLink);
            if (!isCurrent()) return;
            downloadLink.click();
            // Safari needs the URL and link during the asynchronous handoff.
            window.setTimeout(release, 1000);
            scheduled = true;
        } finally {
            if (!scheduled) release();
        }
    } else {
        // iOS 12 Safari, open a new page and set href to data-uri
        const popup = window.open('', '_blank');
        if (!popup) return Promise.reject(new Error('The browser blocked the download window.'));
        return new Promise((resolve, reject) => {
            const close = () => {
                if (!popup.closed) popup.close();
            };
            const fail = error => {
                try { close(); } catch { /* preserve the original handoff error */ }
                reject(error);
            };
            try {
                const reader = new FileReader();
                reader.onloadend = () => {
                    try {
                        if (popup.closed || !isCurrent()) {
                            close();
                            resolve();
                        } else if (reader.result) {
                            popup.location.href = reader.result;
                            resolve();
                        } else {
                            fail(reader.error || new Error('The download could not be read.'));
                        }
                    } catch (error) {
                        fail(error);
                    }
                };
                reader.readAsDataURL(blob);
            } catch (error) {
                fail(error);
            }
        });
    }
};

// Brickwright: under Tauri, route "downloads" (project .sb3 export, sprite/costume/
// sound exports) through a native Save dialog instead of a browser download. Falls
// back to the normal browser download everywhere else.
export default (filename, blob, {allowBrowserShare = true, isCurrent = () => true} = {}) => {
    if (!isCurrent()) return;
    const mime = blob.type || 'application/octet-stream';
    const tauri = typeof window !== 'undefined' && window.__TAURI__;
    if (tauri && tauri.core && typeof tauri.core.invoke === 'function') {
        const invoke = tauri.core.invoke;
        // RETURN the promise. It used to be fire-and-forget with a console.error,
        // so a failed native export was invisible to the caller and to the user;
        // sb3-downloader now catches and shows it in the GUI.
        return blob.arrayBuffer()
            .then(async buf => {
                if (!isCurrent()) return;
                const bytes = Array.from(new Uint8Array(buf));
                const mobile = await invoke('is_mobile').catch(() => false);
                if (!isCurrent()) return;
                const path = await invoke('write_temp_project', {filename, bytes});
                if (!isCurrent()) return;
                if (mobile) {
                    await invoke('plugin:share|share_file', {path, mime});
                } else {
                    // macOS uses the native share picker. Other desktops fall back to Save As.
                    const shared = await invoke('share_file_native', {path}).catch(() => false);
                    if (!shared && isCurrent()) await invoke('save_project', {filename, bytes});
                }
            })
            .catch(e => {
                // eslint-disable-next-line no-console
                console.error('[brickwright] native export failed', e);
                throw e;
            });
    }

    const saveInBrowser = () => {
        if (isCurrent()) return browserDownload(filename, blob, isCurrent);
    };
    // Call the share sheet before awaiting anything so it can use the gesture.
    const shareInBrowser = async () => {
        try {
            const shareData = {files: [new File([blob], filename, {type: mime})], title: filename};
            if ((!navigator.canShare || navigator.canShare(shareData)) && isCurrent()) {
                await navigator.share(shareData);
                return;
            }
        } catch (error) {
            if (error?.name === 'AbortError') return;
        }
        return saveInBrowser();
    };
    return allowBrowserShare && typeof navigator.share === 'function' && typeof File === 'function' ?
        shareInBrowser() : saveInBrowser();
};
