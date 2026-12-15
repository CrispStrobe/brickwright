// SPDX-License-Identifier: BSD-3-Clause
// Copyright (c) 2026 Brickwright contributors
//
// The Robot Lab's icon toolbar (sim-lab-pane.jsx): grouped icon buttons, a tooltip
// on each with its name and shortcut (sim-lab-toolbar-text.js), its name as the
// accessible name, toggles as pressed buttons or switches, and, when the pane is
// narrow, a "More" menu holding whatever does not fit, with full names.
//
// Icons are drawn as inline SVG strokes, the way the app's other Brickwright surfaces
// draw theirs (the Code tab's icon in gui.jsx, the Lab's own compact toolbar before
// this): no icon font, no new dependency, the same picture on every school device.
//
// Every control keeps one test id, `bw-sim-lab-<id>`, wherever it is shown (bar or
// menu), and only one of the two is rendered at a time.

import React from 'react';
import {createPortal} from 'react-dom';
import {createPopupTrigger} from './sim-lab-popup-trigger.js';

/** 24×24 stroke paths; an array entry {d, fill: true} is a filled shape. */
export const ICONS = {
    simulate: ['M12 3a9 9 0 1 0 0 18a9 9 0 1 0 0-18z', {d: 'M10 8.5v7l5.5-3.5z', fill: true}],
    build: 'M3 11h18v9H3zM6 11V7h4v4M14 11V7h4v4',
    instructions: 'M2 5h6a4 4 0 0 1 4 4v11a3 3 0 0 0-3-3H2zM22 5h-6a4 4 0 0 0-4 4v11a3 3 0 0 1 3-3h7z',
    run: [{d: 'M7 4l13 8-13 8z', fill: true}],
    pause: 'M8 5v14M16 5v14',
    reset: 'M3 4v6h6M3.5 15a9 9 0 1 0 2.1-9.4L3 10',
    'mode-move': 'M12 3v18M3 12h18M9 6l3-3 3 3M9 18l3 3 3-3M6 9l-3 3 3 3M18 9l3 3-3 3',
    'mode-rotate': 'M21 12a9 3.5 0 1 1-18 0a9 3.5 0 1 1 18 0zM12 3a3.5 9 0 1 1 0 18a3.5 9 0 1 1 0-18z',
    turn: 'M19 12a7 7 0 1 1-2-4.9M19 4v4h-4',
    'turn-back': 'M5 12a7 7 0 1 0 2-4.9M5 4v4h4',
    tip: 'M4 20h16M6 16L16 6M16 6v6M16 6h-6',
    group: 'M2 2h20v20H2zM6 6h5v5H6zM13 13h5v5h-5z',
    ungroup: 'M3 3h7v7H3zM14 14h7v7h-7zM14 3l3 3M21 10l-3-3M3 21l3-3M10 14l-3 3',
    duplicate: 'M8 8h12v12H8zM4 16V4h12M14 11v6M11 14h6',
    delete: 'M4 7h16M10 11v6M14 11v6M6 7l1 13h10l1-13M9 7V4h6v3',
    cancel: 'M6 6l12 12M18 6L6 18',
    copy: 'M9 9h11v11H9zM5 15H4V4h11v1',
    paste: 'M9 3h6v4H9zM8 5H5v16h14V5h-3',
    'select-all': 'M4 4h3M10 4h4M17 4h3v3M20 10v4M20 17v3h-3M14 20h-4M7 20H4v-3M4 14v-4M4 7V4',
    undo: 'M9 14L4 9l5-5M4 9h10a6 6 0 0 1 0 12h-3',
    redo: 'M15 14l5-5-5-5M20 9H10a6 6 0 0 0 0 12h3',
    'view-home': 'M3 11l9-8 9 8M5 9.5V21h5v-6h4v6h5V9.5',
    'view-fit': 'M4 9V4h5M15 4h5v5M20 15v5h-5M9 20H4v-5M9 9h6v6H9z',
    'view-top': ['M12 3l9 5v8l-9 5-9-5V8z', {d: 'M12 3l9 5-9 5-9-5z', fill: true}],
    'view-front': ['M12 3l9 5v8l-9 5-9-5V8z', {d: 'M3 8l9 5v8l-9-5z', fill: true}],
    'view-side': ['M12 3l9 5v8l-9 5-9-5V8z', {d: 'M21 8l-9 5v8l9-5z', fill: true}],
    grid: 'M3 3h18v18H3zM3 9h18M3 15h18M9 3v18M15 3v18',
    'show-ports': 'M9 2v6M15 2v6M6 8h12v4a6 6 0 0 1-12 0zM12 18v4',
    'show-motion': 'M4 12h9M2 7h8M6 17h8M15 7l5 5-5 5',
    // Simulate: a gauge (speed), a sensor with its beam, a small chart (readings)
    speed: 'M4 17a8 8 0 1 1 16 0M12 17l4-6M3 17h2M19 17h2',
    'show-sensors': 'M3 9h5v6H3zM8 12h3M13 12h2M17 12h2M21 10v4',
    readings: 'M3 3v18h18M7 15l4-5 3 3 5-7',
    'show-stats': 'M3 21h18M6 17v-5M12 17V4M18 17V8',
    // a trophy (challenges)
    challenges: 'M8 21h8M12 17v4M7 4h10v5a5 5 0 0 1-10 0V4zM7 6H4v1a3 3 0 0 0 3 3M17 6h3v1a3 3 0 0 1-3 3',
    'mirror-x': 'M12 3v18M9 7l-6 5 6 5zM15 7l6 5-6 5z',
    'mirror-z': 'M3 12h18M7 9l5-6 5 6zM7 15l5 6 5-6z',
    hide: 'M3 3l18 18M10.6 6.1A10 10 0 0 1 12 6c6 0 10 6 10 6a17 17 0 0 1-3.2 3.7M6.6 6.6A17 17 0 0 0 2 12s4 6 10 6a9.7 9.7 0 0 0 5.4-1.6M9.9 9.9a3 3 0 0 0 4.2 4.2',
    isolate: 'M4 8V4h4M16 4h4v4M20 16v4h-4M8 20H4v-4M12 9a3 3 0 1 0 0 6a3 3 0 1 0 0-6z',
    'show-all': 'M2 12s4-7 10-7 10 7 10 7-4 7-10 7S2 12 2 12zM12 9a3 3 0 1 0 0 6a3 3 0 1 0 0-6z',
    measure: 'M3 17L17 3l4 4L7 21zM7 13l2 2M10 10l2 2M13 7l2 2',
    eyedropper: 'M15 3l6 6-3 3-6-6zM13 7l-9 9v4h4l9-9',
    'parts-toggle': 'M4 4h7v7H4zM13 4h7v7h-7zM4 13h7v7H4zM13 13h7v7h-7z',
    properties: 'M4 6h9M17 6h3M4 12h3M11 12h9M4 18h11M19 18h1M15 4v4M9 10v4M17 16v4',
    shortcuts: 'M2 6h20v12H2zM6 10h.01M10 10h.01M14 10h.01M18 10h.01M7 14h10',
    'file-menu': 'M3 6h6l2 2h10v11H3z',
    open: 'M3 6h6l2 2h10v3M3 6v13h15l3-8H6l-3 8',
    save: 'M12 4v11M7 10l5 5 5-5M4 20h16',
    example: 'M14 3H6v18h12V7zM14 3v4h4M10 12l-2 2 2 2M14 12l2 2-2 2',
    'clean-up': 'M8 4h12M8 9h12M8 14h12M8 19h12M4 4h.01M4 9h.01M4 14h.01M4 19h.01',
    'zoom-in': 'M10 3a7 7 0 1 0 0 14a7 7 0 0 0 0-14zM15 15l6 6M7 10h6M10 7v6',
    'zoom-out': 'M10 3a7 7 0 1 0 0 14a7 7 0 0 0 0-14zM15 15l6 6M7 10h6',
    'add-extension': 'M10 3H5a2 2 0 0 0-2 2v4a3 3 0 0 1 0 6v4a2 2 0 0 0 2 2h5a3 3 0 0 1 6 0h3a2 2 0 0 0 2-2v-4a3 3 0 0 1 0-6V5a2 2 0 0 0-2-2h-3a3 3 0 0 1-6 0z',
    'to-blocks': 'M20 4h-7v16h7zM10 12H3m0 0 4-4m-4 4 4 4',
    'from-blocks': 'M4 4h7v16H4zM14 12h7m0 0-4-4m4 4-4 4',
    debugger: 'M8 9h8v6a4 4 0 0 1-8 0zM9 9V7a3 3 0 0 1 6 0v2M5 10l3 2M4 15h4m-3 5 4-3m10-7-3 2m4 3h-4m3 5-4-3M9 5 7 3m8 2 2-2',
    chip: 'M7 7h10v10H7zM10 3v4m4-4v4m-4 10v4m4-4v4M3 10h4m-4 4h4m10-4h4m-4 4h4',
    link: 'M9 15l6-6m-5 8-2 2a4 4 0 0 1-6-6l5-5a4 4 0 0 1 6 0m-2 8a4 4 0 0 0 6 0l5-5a4 4 0 0 0-6-6l-2 2',
    help: 'M12 3a9 9 0 1 0 0 18a9 9 0 1 0 0-18zM9.5 9.5a2.5 2.5 0 1 1 3.5 2.3c-.6.3-1 .9-1 1.6v.6M12 17h.01',
    more: 'M5 12h.01M12 12h.01M19 12h.01',
    caret: 'M6 9l6 6 6-6',
    chevronLeft: 'M15 6l-6 6 6 6',
    chevronRight: 'M9 6l6 6-6 6'
};

export const Icon = ({name, size = 18}) => {
    const spec = [].concat(ICONS[name] || []);
    return (
        <svg aria-hidden="true" focusable="false" width={size} height={size} viewBox="0 0 24 24" fill="none" stroke="currentColor"
            strokeLinecap="round" strokeLinejoin="round" strokeWidth={name === 'more' ? 3.5 : 2} style={{display: 'block', flex: '0 0 auto'}}>
            {spec.map((p, i) => (typeof p === 'string' ?
                <path key={i} d={p} /> :
                <path key={i} d={p.d} fill={p.fill ? 'currentColor' : 'none'} />))}
        </svg>
    );
};

/** The tooltip: the name, the shortcut when there is one, then what it does when that needs saying. */
export const tooltipOf = (T, id, label, help) => {
    const keys = T.keys[id];
    const named = keys ? T.tooltip.replace('{label}', label).replace('{keys}', keys) : label;
    return help ? `${named} · ${help}` : named;
};

/** Colours and sizes shared by every toolbar control. */
export const toolStyles = coarse => {
    const size = coarse ? 40 : 32;
    const base = {display: 'inline-flex', alignItems: 'center', justifyContent: 'center', gap: 5, minWidth: size, height: size,
        padding: '0 7px', boxSizing: 'border-box', borderRadius: 6, border: '1px solid transparent', background: 'transparent',
        color: '#1e293b', cursor: 'pointer', font: 'inherit', fontSize: 12, whiteSpace: 'nowrap', flex: '0 0 auto'};
    return {
        size,
        button: base,
        pressed: {...base, background: '#e0e7ff', borderColor: '#6366f1', color: '#312e81'},
        primary: {...base, background: '#16a34a', borderColor: '#15803d', color: '#fff', padding: '0 10px', fontWeight: 600},
        stop: {...base, background: '#f59e0b', borderColor: '#d97706', color: '#1f2937', padding: '0 10px', fontWeight: 600},
        separator: {width: 1, alignSelf: 'stretch', margin: '4px 3px', background: '#cbd5e1', flex: '0 0 1px'}
    };
};

/**
 * One toolbar action. `item`: {id, label, icon, run, disabled, pressed, kind ('button' | 'switch'), words, style}.
 * On the bar it is an icon (words beside it when `words`); in the More menu it is a row with
 * its name and its shortcut.
 */
export const ToolButton = ({item, T, coarse, inMenu = false}) => {
    const s = toolStyles(coarse);
    const title = tooltipOf(T, item.id, item.label, item.title);
    const isSwitch = item.kind === 'switch';
    const on = Boolean(item.pressed);
    const aria = isSwitch ? {role: 'switch', 'aria-checked': on} : (item.pressed === undefined ? {} : {'aria-pressed': on});
    const keys = T.keys[item.id];
    if (inMenu) {
        return (
            <button type="button" data-overflow-action data-testid={`bw-sim-lab-${item.id}`} disabled={item.disabled} title={title} aria-label={item.label}
                aria-keyshortcuts={keys || undefined} onClick={item.run} {...aria}
                style={{...s.button, justifyContent: 'flex-start', width: '100%', height: coarse ? 40 : 30, padding: '0 8px',
                    ...(on ? {background: '#e0e7ff', color: '#312e81'} : {}), opacity: item.disabled ? 0.45 : 1}}>
                <Icon name={item.icon || item.id} />
                <span style={{flex: '1 1 auto', textAlign: 'left'}}>{item.label}</span>
                {keys ? <kbd style={{fontFamily: 'inherit', fontSize: 11, color: '#64748b'}}>{keys}</kbd> : null}
            </button>
        );
    }
    const style = item.style || (on ? s.pressed : s.button);
    return (
        <button type="button" data-testid={`bw-sim-lab-${item.id}`} disabled={item.disabled} title={title} aria-label={item.label}
            aria-keyshortcuts={keys || undefined} onClick={item.run} {...aria}
            style={{...style, opacity: item.disabled ? 0.4 : 1, cursor: item.disabled ? 'default' : 'pointer'}}>
            <Icon name={item.icon || item.id} />
            {item.words ? <span>{item.words}</span> : null}
        </button>
    );
};

const popupControl = 'button, a[href], input, select, textarea, summary, [contenteditable]:not([contenteditable="false"]), [tabindex]';
const popupControls = panel => Array.from(panel?.querySelectorAll(popupControl) || [])
    .filter(item => item.tabIndex >= 0 && !item.disabled && !item.matches(':disabled') &&
        !item.closest('[aria-disabled="true"], [inert], [hidden]') && item.getClientRects().length > 0);

const popupBounds = (host, rect, panel, width, align) => {
    const viewport = host.visualViewport;
    const x = viewport?.offsetLeft || 0;
    const y = viewport?.offsetTop || 0;
    const viewWidth = viewport?.width ?? host.innerWidth;
    const viewHeight = viewport?.height ?? host.innerHeight;
    if (rect.right <= x || rect.left >= x + viewWidth || rect.bottom <= y || rect.top >= y + viewHeight) return null;
    const margin = Math.min(8, viewWidth / 2);
    const w = Math.max(0, Math.min(width, viewWidth - 2 * margin));
    const left = Math.max(x + margin, Math.min(x + viewWidth - w - margin,
        align === 'right' ? rect.right - w : rect.left));
    const below = Math.max(0, y + viewHeight - rect.bottom - 12);
    const above = Math.max(0, rect.top - y - 12);
    const heightLimit = Math.floor(viewHeight * 0.65);
    const desired = panel?.scrollHeight ? Math.min(heightLimit, panel.scrollHeight + 2) : heightLimit;
    const opensBelow = below >= desired || below >= above;
    const maxHeight = Math.min(heightLimit, opensBelow ? below : above);
    // Anchor the far edge when opening upward so changing menu height
    // cannot cover the trigger.
    const vertical = opensBelow ? {top: rect.bottom + 4} : {bottom: host.innerHeight - rect.top + 4};
    return {left, ...vertical, width: w, maxHeight};
};

/** A pop-up attached to a toolbar button, portalled above the scrolling row. */
export const Popup = ({id, open, onToggle, onClose, button, children, align = 'left', width = 260, label,
    closeOnPick = true, testId, role = 'group', anchorTestId, keepMounted = false, overflowMenu = false}) => {
    const anchor = React.useRef(null);
    const panel = React.useRef(null);
    const pendingFocus = React.useRef(null);
    const toggle = React.useRef(null);
    const close = React.useRef(onClose);
    const buttonDisabled = Boolean(button.props.disabled || String(button.props['aria-disabled']) === 'true');
    toggle.current = () => { if (!buttonDisabled) { pendingFocus.current = null; onToggle(); } };
    close.current = onClose;
    const trigger = React.useRef(null);
    if (!trigger.current) trigger.current = createPopupTrigger(() => toggle.current());
    const [position, setPosition] = React.useState(null);
    React.useLayoutEffect(() => {
        if (!open) return undefined;
        if (buttonDisabled) {
            pendingFocus.current = null;
            close.current('disabled');
            return undefined;
        }
        const element = anchor.current;
        if (!element) return undefined;
        const host = element.ownerDocument?.defaultView || globalThis.window;
        if (!host) return undefined;
        let active = true;
        let frame = null;
        const place = () => {
            if (!active) return;
            const rect = element.getBoundingClientRect();
            const row = element.closest?.('[data-bw-scroll-row]')?.getBoundingClientRect();
            const clipped = row && (rect.right <= row.left || rect.left >= row.right);
            const next = rect.width && rect.height && !clipped ? popupBounds(host, rect, panel.current, width, align) : null;
            if (!next) {
                active = false;
                pendingFocus.current = null;
                setPosition(null);
                close.current('hidden');
                return;
            }
            setPosition(previous => previous && previous.left === next.left && previous.top === next.top &&
                previous.bottom === next.bottom && previous.width === next.width && previous.maxHeight === next.maxHeight ? previous : next);
        };
        // Coalescing observer, viewport and scroll notifications avoids a
        // ResizeObserver delivery loop when placement changes the panel size.
        const schedule = () => {
            if (!active || frame !== null) return;
            frame = host.requestAnimationFrame(() => { frame = null; place(); });
        };
        place();
        let observer;
        try {
            if (host.ResizeObserver) {
                observer = new host.ResizeObserver(schedule);
                observer.observe(element);
                if (panel.current) observer.observe(panel.current);
            }
        } catch {
            observer?.disconnect();
            observer = null;
        }
        const viewport = host.visualViewport;
        host.addEventListener('resize', schedule);
        host.addEventListener('scroll', schedule, true);
        viewport?.addEventListener('resize', schedule);
        viewport?.addEventListener('scroll', schedule);
        return () => {
            active = false;
            if (frame !== null) host.cancelAnimationFrame(frame);
            observer?.disconnect();
            host.removeEventListener('resize', schedule);
            host.removeEventListener('scroll', schedule, true);
            viewport?.removeEventListener('resize', schedule);
            viewport?.removeEventListener('scroll', schedule);
        };
    }, [open, width, align, buttonDisabled]);
    React.useLayoutEffect(() => {
        if (!open || buttonDisabled || !position || !pendingFocus.current) return;
        const items = popupControls(panel.current);
        (pendingFocus.current === 'last' ? items.at(-1) : items[0])?.focus();
        pendingFocus.current = null;
    }, [open, position, buttonDisabled]);
    React.useEffect(() => {
        if (!open) return undefined;
        const document = anchor.current?.ownerDocument;
        const outside = event => {
            if (!anchor.current?.contains(event.target) && !panel.current?.contains(event.target)) onClose('outside');
        };
        document?.addEventListener('pointerdown', outside, true);
        return () => document?.removeEventListener('pointerdown', outside, true);
    }, [open, onClose]);

    const focusButton = () => anchor.current?.querySelector('button')?.focus({preventScroll: true});
    return <div ref={anchor} data-testid={anchorTestId} data-sim-lab-popup={id} style={{position: 'relative', flex: '0 0 auto'}}
        onBlur={event => {
            const next = event.relatedTarget;
            if (!open || role === 'dialog' || !next) return;
            if (!anchor.current?.contains(next) && !panel.current?.contains(next)) onClose('blur');
        }}
        onKeyDown={event => {
            if (buttonDisabled || event.defaultPrevented || event.isComposing || event.nativeEvent?.isComposing ||
                event.keyCode === 229 || event.metaKey || event.ctrlKey || event.altKey) return;
            const buttonNode = anchor.current?.querySelector('button');
            if (open && event.key === 'Escape') {
                event.preventDefault();
                event.stopPropagation();
                onClose('escape');
                focusButton();
                return;
            }
            const items = open ? popupControls(panel.current) : [];
            const isArrow = event.key === 'ArrowDown' || event.key === 'ArrowUp';
            if (event.target === buttonNode) {
                if (isArrow && role !== 'dialog') {
                    event.preventDefault();
                    const last = event.key === 'ArrowUp';
                    if (open) (last ? items.at(-1) : items[0])?.focus();
                    else { pendingFocus.current = last ? 'last' : 'first'; onToggle(); }
                } else if (event.key === 'Tab' && !event.shiftKey && items.length) {
                    event.preventDefault();
                    items[0].focus();
                }
                return;
            }
            if (!open || !panel.current?.contains(event.target) || !items.length) return;
            const at = items.indexOf(event.target.closest(popupControl));
            const field = event.target.closest('input, select, textarea, [contenteditable]:not([contenteditable="false"])');
            if (!field && role !== 'dialog' && (isArrow || event.key === 'Home' || event.key === 'End')) {
                const end = event.key === 'ArrowUp' || event.key === 'End';
                event.preventDefault();
                if (at < 0 || !isArrow) (end ? items.at(-1) : items[0]).focus();
                else items[(at + (end ? items.length - 1 : 1)) % items.length].focus();
            } else if (event.key === 'Tab' && (event.shiftKey ? at === 0 : at === items.length - 1)) {
                event.preventDefault();
                onClose('tab');
                focusButton();
            }
        }}>
        {React.cloneElement(button, {'aria-haspopup': role === 'dialog' ? 'dialog' : 'true', 'aria-expanded': open, ...trigger.current})}
        {open || keepMounted ? createPortal(
            <div ref={panel} role={role} data-sim-lab-popup={id} data-editor-overflow={overflowMenu || undefined} aria-label={label} data-testid={testId || `bw-sim-lab-${id}-menu`}
                onClick={event => {
                    if (!closeOnPick || event.defaultPrevented || !event.target.closest) return;
                    const pick = event.target.closest('button');
                    if (pick && !pick.disabled && !pick.closest('[aria-expanded], [data-keep-open], [aria-disabled="true"]')) {
                        if (event.detail === 0 && panel.current?.contains(panel.current.ownerDocument?.activeElement)) {
                            focusButton();
                        }
                        onClose();
                    }
                }}
                // Unplaced for the first commit only. Transparent, not visibility: hidden: a hidden panel
                // cannot take focus, and openers focus a field or button inside it in that commit.
                style={{position: 'fixed', ...(position || {left: 8, top: 8}), zIndex: 3000,
                    opacity: position ? undefined : 0, pointerEvents: position ? undefined : 'none',
                    overflowY: 'auto', display: open ? 'flex' : 'none', flexDirection: 'column', alignItems: 'stretch',
                    gap: 2, padding: 6, fontSize: 12, background: '#fff', border: '1px solid #94a3b8', borderRadius: 8,
                    boxShadow: '0 6px 18px rgba(15, 23, 42, 0.25)', boxSizing: 'border-box'}}>
                {children}
            </div>
        , (anchor.current?.ownerDocument || document).body) : null}
    </div>;
};

/** A thin rule between groups (decorative). */
export const Separator = ({coarse}) => <span aria-hidden="true" style={toolStyles(coarse).separator} />;

/**
 * Which of `groups` (in order; each {id, label, items}) stay on the bar when it is `width` px
 * wide and which go to the More menu. Items carry a priority (`pri`: 1 first to stay, then 2, 3);
 * the lowest-priority ones leave first, and if even the first ones do not fit, the last of them
 * leave too. With `width` 0 (not measured) or `wrap`, nothing leaves.
 * @returns {{bar: object[], more: object[]}} groups with their items split
 */
export const splitToolbar = (groups, {width, coarse, reserved = 0, wrap = false}) => {
    if (!width || wrap) return {bar: groups, more: []};
    const s = toolStyles(coarse);
    const GAP = 2;
    const SEPARATOR = 7 + 2 * GAP;
    const itemWidth = item => (item.width || (item.words ? s.size + 8 * String(item.words).length : s.size)) + GAP;
    const total = bar => reserved + s.size + GAP + bar.reduce((sum, g) => sum + (g.items.length ? SEPARATOR + g.items.reduce((n, i) => n + itemWidth(i), 0) : 0), 0);
    const keep = maxPri => groups.map(g => ({...g, items: g.items.filter(i => (i.pri || 3) <= maxPri)}));
    const maxPri = [3, 2, 1].find(p => total(keep(p)) <= width) || 1;
    const bar = keep(maxPri);
    const dropped = new Set(groups.flatMap(g => g.items.filter(i => (i.pri || 3) > maxPri)));
    // Still too wide: the last items on the bar go too, except the pinned ones (`pin`: the
    // compact palette's button, Run, Undo — what a narrow pane cannot work without).
    for (let g = bar.length - 1; g >= 0 && total(bar) > width; g--) {
        for (let k = bar[g].items.length - 1; k >= 0 && total(bar) > width; k--) {
            if (bar[g].items[k].pin) continue;
            dropped.add(bar[g].items[k]);
            bar[g].items.splice(k, 1);
        }
    }
    const more = groups.map(g => ({...g, items: g.items.filter(i => dropped.has(i))})).filter(g => g.items.length);
    return {bar: bar.filter(g => g.items.length), more};
};
