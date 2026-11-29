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
        const onWheel = event => {
            if (event.ctrlKey || !event.deltaY || Math.abs(event.deltaX) >= Math.abs(event.deltaY)) return;
            const before = box.scrollLeft;
            const unit = event.deltaMode === 1 ? 16 : event.deltaMode === 2 ? box.clientWidth : 1;
            box.scrollLeft += event.deltaY * unit;
            if (box.scrollLeft !== before) event.preventDefault();
        };
        box.addEventListener('wheel', onWheel, {passive: false});
        return () => box.removeEventListener('wheel', onWheel);
    }, [mouseScroll]);

    const onPointerDown = event => {
        suppressClick.current = false;
        if (event.pointerType !== 'mouse' || event.button !== 0 ||
            event.target.closest('button, a, select, input, textarea, [contenteditable]')) return;
        const box = event.currentTarget;
        const boxRect = box.getBoundingClientRect();
        // The native thumb and track own the browser scrollbar gutter.
        if (event.clientY - boxRect.top >= box.clientHeight) return;
        if (box.scrollWidth > box.clientWidth) {
            gesture.current = {id: event.pointerId, startX: event.clientX, startScroll: box.scrollLeft, moved: false};
        }
    };
    const onPointerMove = event => {
        const drag = gesture.current;
        if (drag?.id !== event.pointerId) return;
        const distance = event.clientX - drag.startX;
        if (!drag.moved && Math.abs(distance) < 5) return;
        const box = event.currentTarget;
        if (!drag.moved) {
            drag.moved = true;
            suppressClick.current = true;
            box.setPointerCapture(event.pointerId);
        }
        event.preventDefault();
        box.scrollLeft = drag.startScroll - distance;
    };
    const endDrag = event => {
        if (gesture.current?.id === event.pointerId) gesture.current = null;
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
        if (!box || !box.contains(event.target) || !event.target.getBoundingClientRect) return;
        const edge = box.getBoundingClientRect();
        const rect = event.target.getBoundingClientRect();
        if (rect.left < edge.left) box.scrollLeft -= edge.left - rect.left + 8;
        else if (rect.right > edge.right) box.scrollLeft += rect.right - edge.right + 8;
    }, []);
    return (
        <div data-testid={testId} style={{display: 'flex', alignItems: 'flex-end', gap: 6, minWidth: 0, flexShrink: 0, ...style}}>
            <div ref={scroller} role="group" aria-label={label} data-bw-scroll-row="true" onFocus={onFocus}
                onPointerDown={mouseScroll ? onPointerDown : undefined}
                onPointerMove={mouseScroll ? onPointerMove : undefined}
                onPointerUp={mouseScroll ? endDrag : undefined}
                onPointerCancel={mouseScroll ? endDrag : undefined}
                onPointerLeave={mouseScroll ? endDrag : undefined}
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
