// SPDX-License-Identifier: BSD-3-Clause
// Copyright (c) 2026 CrispStrobe
// Touch can lack a compatibility click after a canvas gesture. Activate a
// completed tap directly and consume its optional following click.
export const createPopupTrigger = activate => {
    let down = null;
    let consumeClick = false;
    const travelled = event => Math.hypot(event.clientX - down.x, event.clientY - down.y) > 8;
    const cancel = event => {
        if (!down || (event && down.id !== event.pointerId)) return;
        down = null;
        consumeClick = true;
    };
    return {
        onPointerDown (event) {
            if (down || event.defaultPrevented || event.isPrimary === false || event.button > 0) return;
            consumeClick = false;
            if (event.pointerType === 'touch') down = {id: event.pointerId, x: event.clientX, y: event.clientY, moved: false};
        },
        onPointerMove (event) {
            if (down?.id === event.pointerId && travelled(event)) down.moved = true;
        },
        onPointerUp (event) {
            if (event.pointerType !== 'touch') return;
            consumeClick = true;
            if (!down || down.id !== event.pointerId) return;
            const tapped = !down.moved && !event.defaultPrevented && !travelled(event);
            down = null;
            const rect = event.currentTarget?.getBoundingClientRect?.();
            const inside = !rect || (event.clientX >= rect.left && event.clientX <= rect.right &&
                event.clientY >= rect.top && event.clientY <= rect.bottom);
            if (tapped && inside) activate();
        },
        onPointerCancel: cancel,
        onLostPointerCapture: cancel,
        onClick (event) {
            if (consumeClick && event.detail !== 0) { consumeClick = false; return; }
            if (!event.defaultPrevented) activate();
        }
    };
};
