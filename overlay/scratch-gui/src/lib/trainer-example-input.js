// SPDX-License-Identifier: BSD-3-Clause

// Called after the panel mounts and its own file importer is ready.
export function deliverTrainerExample (root, request, {machine, extension, board, part}) {
    if (request?.machine !== machine || request.partId !== part?.id ||
        !request.ownsTarget(board, part)) return;
    const input = root?.querySelector('input[type="file"]');
    if (!input) return;
    try {
        const {id, source} = request;
        const files = new DataTransfer();
        files.items.add(new File([source], `${id || 'example'}.${extension}`, {type: 'text/plain'}));
        input.files = files.files;
        input.dispatchEvent(new Event('change', {bubbles: true}));
        request.complete(true);
    } catch (error) {
        request.complete(false, error);
    }
}
