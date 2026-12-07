// SPDX-License-Identifier: BSD-3-Clause

// Use the panel's actual file import, which updates its editable draft and
// keeps the simulator state untouched until the panel's normal Run or Load.
export function watchTrainerExamples (root, machine, extension, partId) {
    const load = event => {
        if (event.detail?.machine !== machine || typeof event.detail.source !== 'string' ||
            (partId && event.detail.partId !== partId)) return;
        const input = root.current?.querySelector('input[type="file"]');
        if (!input) return;
        const {id, source} = event.detail;
        const files = new DataTransfer();
        files.items.add(new File([source], `${id || 'example'}.${extension}`, {type: 'text/plain'}));
        input.files = files.files;
        input.dispatchEvent(new Event('change', {bubbles: true}));
    };
    window.addEventListener('bw-trainer-code-example', load);
    return () => window.removeEventListener('bw-trainer-code-example', load);
}
