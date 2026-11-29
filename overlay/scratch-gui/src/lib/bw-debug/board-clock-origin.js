/** Translate adapter pin timestamps from CPU time to the active circuit clock. */
export function boardAtClockOrigin (board) {
    const origin = board.timeNs;
    if (typeof origin !== 'bigint' || origin === 0n) return board;
    const advanceTo = time => board.advanceTo(origin + time);
    return new Proxy(board, {
        get (target, key) {
            if (key === 'advanceTo') return advanceTo;
            const value = Reflect.get(target, key);
            return typeof value === 'function' ? value.bind(target) : value;
        }
    });
}
