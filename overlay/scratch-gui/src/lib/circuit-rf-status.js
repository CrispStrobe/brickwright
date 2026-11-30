// Reading radioReport can advance the current radio solver through its junction probes.
export function readRfFailure (board) {
    const error = board?.powered === false ? null : board?._radio?.error;
    return typeof error === 'string' && error.length ? error : null;
}

/** Observe the accepted RF failure without advancing the solver for a report. */
export function watchRfFailure (board, onFailureChange) {
    let previous;
    const update = () => {
        const failure = readRfFailure(board);
        if (failure === previous) return;
        previous = failure;
        onFailureChange(failure);
    };
    board?.onChange?.(update);
    update();
    return () => board?.offChange?.(update);
}
