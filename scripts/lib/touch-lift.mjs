// SPDX-License-Identifier: BSD-3-Clause
/**
 * End a CDP touch drag the way a finger ends one: hold still, then lift.
 *
 * A `touchEnd` sent right after a large `touchMove` is a flick. Chromium's
 * gesture pipeline turns it into a fling, and the next tap that lands while
 * that fling is active only stops it: the tap's touch and pointer events
 * arrive, but its click is suppressed (tap suppression after fling cancel).
 * On Linux CI the CAD sketch gates tapped Create or Close within ~100 ms of
 * such a flick and the dialog never saw a click (runs 48424758265 and
 * 48475814622; the sketch-dialog trace shows pointerup and touchend on the
 * button and no click). macOS headless does not fling on touchscreen input,
 * so the same gates passed there.
 *
 * Chromium treats a pointer that has not moved for 40 ms before the up event
 * as stopped (velocity_tracker.cc, kAssumePointerMoveStoppedTime), so no
 * fling starts. HOLD_STILL_MS leaves a margin over that.
 */
export const HOLD_STILL_MS = 120;

/** @param {import('playwright').CDPSession} cdp */
export async function liftTouch (cdp) {
    await new Promise(resolve => setTimeout(resolve, HOLD_STILL_MS));
    await cdp.send('Input.dispatchTouchEvent', {type: 'touchEnd', touchPoints: []});
}
