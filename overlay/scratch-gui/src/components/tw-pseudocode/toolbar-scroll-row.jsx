// SPDX-License-Identifier: BSD-3-Clause
// Copyright (c) 2026 Brickwright contributors
import React from 'react';

/**
 * One toolbar row that never wraps: the controls scroll sideways inside it (as the Robot Lab
 * toolbar does) and the few controls that must always be reachable (`trailing`: the "..." menu,
 * Maximize) stay pinned at the right end. Nothing is measured, so there is no size observer and
 * no layout feedback loop; the browser's own scrolling, focus-into-view and keyboard handling do
 * the work. Anything that opens a pop-up must use a portalled one (`Popup` in sim-lab-toolbar.jsx)
 * because the scroller clips absolutely positioned children.
 *
 * Reusable by the Circuit and FPGA toolbars: pass the controls as children.
 */
const ScrollRow = ({children, trailing = null, testId, label, style = null, scrollerStyle = null, mouseScroll = false}) => {
    const scroller = React.useRef(null);
    const gesture = React.useRef(null);
    const suppressClick = React.useRef(false);
    React.useEffect(() => {
        const box = scroller.current;
        if (!mouseScroll || !box) return undefined;
        const host = box.ownerDocument?.defaultView || globalThis.window;
        const onWheel = event => {
            if (event.defaultPrevented || event.shiftKey || event.altKey || event.ctrlKey || event.metaKey ||
                !event.deltaY || Math.abs(event.deltaX) >= Math.abs(event.deltaY) ||
                event.target?.closest?.('input, textarea, select, [contenteditable]:not([contenteditable="false"]), [role="spinbutton"]')) return;
            const before = box.scrollLeft;
            const unit = event.deltaMode === 1 ? 16 : event.deltaMode === 2 ? box.clientWidth : 1;
            box.scrollLeft += event.deltaY * unit;
            if (box.scrollLeft !== before) event.preventDefault();
        };
        const release = () => { gesture.current = null; };
        const end = event => { if (gesture.current?.id === event.pointerId) release(); };
        const move = event => {
            const drag = gesture.current;
            if (!drag || drag.id !== event.pointerId) return;
            if (event.buttons !== undefined && !(event.buttons & 1)) { release(); return; }
            const distance = event.clientX - drag.startX;
            if (!drag.moved && Math.abs(distance) < 5) return;
            if (!drag.moved) {
                drag.moved = true;
                suppressClick.current = true;
                try { box.setPointerCapture?.(event.pointerId); } catch { /* window still tracks it */ }
            }
            event.preventDefault();
            box.scrollLeft = drag.startScroll - distance;
        };
        const listeners = {pointermove: move, pointerup: end, pointercancel: end,
            lostpointercapture: end, blur: release, pagehide: release};
        for (const [type, handler] of Object.entries(listeners)) host?.addEventListener(type, handler, true);
        box.addEventListener('wheel', onWheel, {passive: false});
        return () => {
            for (const [type, handler] of Object.entries(listeners)) host?.removeEventListener(type, handler, true);
            box.removeEventListener('wheel', onWheel);
            release();
            suppressClick.current = false;
        };
    }, [mouseScroll]);

    const onPointerDown = event => {
        if (gesture.current || event.isPrimary === false) return;
        suppressClick.current = false;
        if (event.pointerType !== 'mouse' || event.button !== 0 || event.defaultPrevented || event.target.closest?.(
            'button, a, label, select, input, textarea, [contenteditable], [role="button"], [role="combobox"]')) return;
        const box = event.currentTarget;
        const boxRect = box.getBoundingClientRect();
        // The native thumb and track own the browser scrollbar gutter.
        if (event.clientY - boxRect.top >= box.clientTop + box.clientHeight) return;
        if (box.scrollWidth > box.clientWidth) {
            gesture.current = {id: event.pointerId, startX: event.clientX, startScroll: box.scrollLeft, moved: false};
        }
    };
    const stopDragClick = event => {
        if (!event.detail || !suppressClick.current) return;
        suppressClick.current = false;
        event.preventDefault();
        event.stopPropagation();
    };
    // Keep the control that took focus fully visible, including one hidden under the pinned end.
    const onFocus = React.useCallback(event => {
        const box = scroller.current;
        if (!box || box.scrollWidth <= box.clientWidth || !box.contains(event.target) ||
            !event.target.getBoundingClientRect) return;
        const left = box.getBoundingClientRect().left + box.clientLeft;
        const right = left + box.clientWidth;
        const rect = event.target.getBoundingClientRect();
        if (rect.left < left || (rect.right > right && rect.right - rect.left >= box.clientWidth)) {
            box.scrollLeft += rect.left - left;
        } else if (rect.right > right) box.scrollLeft += rect.right - right;
    }, []);
    return (
        <div data-testid={testId} style={{display: 'flex', alignItems: 'flex-end', gap: 6, minWidth: 0, flexShrink: 0, ...style}}>
            <div ref={scroller} role="group" aria-label={label} data-bw-scroll-row="true" onFocus={onFocus}
                onPointerDown={mouseScroll ? onPointerDown : undefined}
                onClickCapture={mouseScroll ? stopDragClick : undefined}
                style={{display: 'flex', flexWrap: 'nowrap', alignItems: 'flex-end', gap: 2, flex: '1 1 0', minWidth: 0,
                    overflowX: 'auto', overflowY: 'hidden', scrollbarWidth: 'thin', ...scrollerStyle}}>
                <style>{'[data-bw-scroll-row] > * {flex-shrink: 0 !important;}'}</style>
                {mouseScroll && <span data-bw-scroll-grip aria-hidden="true"
                    style={{cursor: 'grab', alignSelf: 'stretch', display: 'grid', placeItems: 'center',
                        paddingInline: 4, color: '#64748b'}}>⋮</span>}
                {children}
            </div>
            {trailing ? (
                <div data-bw-scroll-row-end="true"
                    style={{display: 'flex', alignItems: 'center', alignSelf: 'center', gap: 6, flex: '0 0 auto'}}>
                    {trailing}
                </div>
            ) : null}
        </div>
    );
};

export default ScrollRow;
