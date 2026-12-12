// SPDX-License-Identifier: BSD-3-Clause

import {recordDiagnostic} from './bw-diagnostic-log.js';

// Called after the panel mounts and its own file importer is ready.
export function deliverTrainerExample (root, request, {machine, extension, board, part}) {
    if (request?.machine !== machine) return;
    // A request for this machine that cannot land must say why; the editor
    // otherwise keeps the previous program and the load times out silently.
    const refuse = reason => recordDiagnostic('code', 'trainer example waiting', {machine, id: request.id || null,
        reason, requestedPart: request.partId || null, part: part?.id || null}, 'warn');
    if (request.partId !== part?.id) return refuse('another part is shown');
    if (!request.ownsTarget(board, part)) return refuse('the board or part was replaced after the request');
    const input = root?.querySelector('input[type="file"]');
    if (!input) return refuse('the trainer panel has no file importer yet');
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
