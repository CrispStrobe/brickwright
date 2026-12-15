// SPDX-License-Identifier: BSD-3-Clause
// Copyright (c) 2026 Brickwright contributors
import PropTypes from 'prop-types';
import React, {useLayoutEffect, useMemo, useRef, useState} from 'react';
import {MODEL_LESSONS} from '../../lib/bw-sim/model/example-catalog.js';
import {EXPERIMENTAL_MODEL_DETAILS} from '../../lib/bw-sim/model/experimental-models.js';
import {EXAMPLE_TOPICS, filterModelExamples, visibleExampleModels} from '../../lib/bw-sim/model/example-browser.js';
import {galleryArtworkUrl, loadGalleryArtwork} from '../../lib/gallery-artwork.js';
const EXAMPLE_DETAILS = Object.freeze({...MODEL_LESSONS, ...EXPERIMENTAL_MODEL_DETAILS});
const EXAMPLES_BATCH_SIZE = 24;
const EXAMPLES_PREFETCH_PX = 240;
const FOCUSABLE = 'button:not(:disabled), input:not(:disabled), select:not(:disabled), a[href], [tabindex="0"]';

const isShortcut = event => event.altKey || event.ctrlKey || event.metaKey;
const handledKey = event => event.defaultPrevented || event.nativeEvent?.isComposing || event.isComposing || event.keyCode === 229;

function observeIfAvailable (Observer, targets, callback, options) {
    if (typeof Observer !== 'function' || !targets.length) return null;
    let active = true;
    let observer;
    const disconnect = () => {
        active = false;
        try { observer?.disconnect(); } catch { /* the retired observer cannot publish */ }
    };
    try {
        observer = new Observer(entries => { if (active) callback(entries); }, options);
        for (const target of targets) observer.observe(target);
        return disconnect;
    } catch {
        disconnect();
        return null;
    }
}

export const EXAMPLES_TEXT = {
    en: {title: 'Robot Lab examples', results: 'Example results', search: 'Search models and physics', topics: 'Physics topic', all: 'All topics',
        size: 'Model size', anySize: 'Any piece count', large: 'More than 50 pieces', small: 'Up to 50 pieces',
        close: 'Close examples', cancel: 'Cancel opening and close examples', open: 'Open model', program: 'Open model + program', pieces: 'pieces', motors: 'motors',
        lesson: 'Read lesson', one: '1 model', count: '{n} models', empty: 'No models match these filters.', loading: 'Opening…',
        failed: 'The example could not be opened.', hint: 'Open an example to replace the model and code. Press Run to start.'},
    de: {title: 'Beispiele im Roboter-Labor', results: 'Gefundene Beispiele', search: 'Modelle und Physik suchen', topics: 'Physikthema', all: 'Alle Themen',
        size: 'Modellgröße', anySize: 'Beliebige Teilezahl', large: 'Mehr als 50 Teile', small: 'Bis zu 50 Teile',
        close: 'Beispiele schließen', cancel: 'Öffnen abbrechen und Beispiele schließen', open: 'Modell öffnen', program: 'Modell + Programm öffnen', pieces: 'Teile', motors: 'Motoren',
        lesson: 'Lektion lesen', one: '1 Modell', count: '{n} Modelle', empty: 'Keine Modelle passen zu diesen Filtern.', loading: 'Wird geöffnet…',
        failed: 'Das Beispiel konnte nicht geöffnet werden.', hint: 'Ein Beispiel ersetzt Modell und Code. Mit Start geht es los.'}
};
const button = {minHeight: 40, border: '1px solid #94a3b8', borderRadius: 6, padding: '6px 10px', background: '#fff', color: '#0f172a', cursor: 'pointer'};

const SimLabExamples = ({models, locale, selected, hidden, onChoose, onLesson, onClose}) => {
    const lang = /^de(?:-|$)/i.test(locale || '') ? 'de' : 'en';
    const T = EXAMPLES_TEXT[lang];
    const [query, setQuery] = useState('');
    const [topic, setTopic] = useState('');
    const [size, setSize] = useState('');
    const [includeExperimental, setIncludeExperimental] = useState(false);
    const [limit, setLimit] = useState(EXAMPLES_BATCH_SIZE);
    const [pending, setPending] = useState(null);
    const [error, setError] = useState('');
    const [artwork, setArtwork] = useState({});
    const [missingArtwork, setMissingArtwork] = useState(() => new Set());
    const search = useRef(null);
    const dialog = useRef(null);
    const scrollArea = useRef(null);
    const cardGrid = useRef(null);
    const loadSentinel = useRef(null);
    const mounted = useRef(false);
    const displayed = useRef(false);
    const opening = useRef(null);
    const filterVersion = useRef(0);
    const artworkVersion = useRef(0);
    const keyboardNextCard = useRef(null);
    const lessonReturn = useRef(null);
    const cancelOpening = () => {
        const previous = opening.current;
        opening.current = null;
        previous?.request.abort();
    };
    useLayoutEffect(() => {
        mounted.current = true;
        return () => {
            mounted.current = false;
            cancelOpening();
        };
    }, []);
    // A layout effect, not a passive one: React flushes a pending passive effect when the next input
    // event arrives, and the render it causes puts the old value back into the search field before
    // onChange is considered, so text typed while the gallery opens would be lost.
    useLayoutEffect(() => {
        if (hidden) return;
        const version = ++artworkVersion.current;
        let active = true;
        setMissingArtwork(new Set());
        loadGalleryArtwork('robots').then(index => {
            if (active && displayed.current && artworkVersion.current === version) setArtwork(index || {});
        }, () => {});
        return () => { active = false; };
    }, [hidden]);
    useLayoutEffect(() => {
        displayed.current = !hidden;
        return () => { displayed.current = false; };
    }, [hidden]);
    const choose = async (entry, trigger) => {
        if (!displayed.current || opening.current || entry.blocked) return;
        const key = entry.id || entry.file;
        const request = new AbortController();
        const selection = opening.current = {request, entry, key};
        const current = () => mounted.current && displayed.current && opening.current === selection && !request.signal.aborted;
        const release = () => {
            if (opening.current !== selection) return;
            opening.current = null;
            if (mounted.current) setPending(null);
        };
        request.signal.addEventListener('abort', release, {once: true});
        let opened = false;
        try {
            trigger.focus({preventScroll: true});
            if (!current()) return;
            setPending(key);
            setError('');
            opened = await onChoose(key, Boolean(entry.example), request);
            if (opened && current()) displayed.current = false;
            else opened = false;
        } catch (e) {
            if (current()) {
                const message = typeof e?.message === 'string' ? e.message.trim() : '';
                setError(message || T.failed);
            }
        } finally {
            request.signal.removeEventListener('abort', release);
            release();
        }
        if (opened && mounted.current && !request.signal.aborted) onClose();
    };
    const defaultModels = useMemo(() => visibleExampleModels(models), [models]);
    const hiddenExperimental = models.length - defaultModels.length;
    const visibleModels = includeExperimental ? models : defaultModels;
    const filtered = useMemo(() => filterModelExamples(visibleModels, EXAMPLE_DETAILS, {query, topic, size}),
        [visibleModels, query, topic, size]);
    const visible = filtered.slice(0, limit);
    const hasMore = visible.length < filtered.length;
    const nextLimit = Math.min(limit + EXAMPLES_BATCH_SIZE, filtered.length);

    useLayoutEffect(() => {
        const selection = opening.current;
        if (!selection) return;
        const {entry, key} = selection;
        if (hidden || !filtered.some(model => !model.blocked && (model.id || model.file) === key &&
            model.file === entry.file && model.example === entry.example)) {
            cancelOpening();
            if (!opening.current) setPending(null);
        }
    }, [hidden, filtered]);

    const close = () => {
        if (!displayed.current) return;
        displayed.current = false;
        cancelOpening();
        setPending(null);
        onClose();
    };
    const keyboard = e => {
        if (!displayed.current || handledKey(e) || isShortcut(e)) return;
        if (e.key === 'Escape') {
            e.preventDefault();
            e.stopPropagation();
            close();
            return;
        }
        if (e.key !== 'Tab' || !dialog.current) return;
        const nodes = [...dialog.current.querySelectorAll(FOCUSABLE)];
        const first = nodes[0];
        const last = nodes.at(-1);
        const activeElement = dialog.current.ownerDocument.activeElement;
        if (e.shiftKey && activeElement === first) {
            e.preventDefault();
            last?.focus();
        } else if (!e.shiftKey && activeElement === last) {
            e.preventDefault();
            if (hasMore && !opening.current) {
                const version = filterVersion.current;
                keyboardNextCard.current = visible.length;
                setLimit(count => filterVersion.current === version ? Math.max(count, nextLimit) : count);
            } else {
                first?.focus();
            }
        }
    };

    useLayoutEffect(() => {
        const index = keyboardNextCard.current;
        keyboardNextCard.current = null;
        if (hidden || index === null) return;
        const cards = scrollArea.current?.querySelectorAll('[data-testid="bw-sim-example-card"]') || [];
        for (let i = index; i < cards.length; i++) {
            const action = cards[i].querySelector(FOCUSABLE);
            if (action) {
                action.focus();
                return;
            }
        }
        search.current?.focus({preventScroll: true});
    }, [limit, hidden]);
    useLayoutEffect(() => {
        if (hidden) return;
        const previous = lessonReturn.current;
        lessonReturn.current = null;
        const region = scrollArea.current;
        if (previous && region) region.scrollTop = previous.scrollTop;
        if (previous && region?.contains(previous.button)) {
            previous.button.focus({preventScroll: true});
        } else {
            search.current?.focus({preventScroll: true});
        }
        const restoreKeyboardFocus = event => {
            const panel = dialog.current;
            if (!displayed.current || event.key !== 'Tab' || handledKey(event) || isShortcut(event) ||
                !panel || panel.contains(event.target)) return;
            const target = event.shiftKey ? [...panel.querySelectorAll(FOCUSABLE)].at(-1) : search.current;
            if (!target) return;
            event.preventDefault();
            target.focus({preventScroll: true});
        };
        const owner = dialog.current?.ownerDocument;
        owner?.addEventListener('keydown', restoreKeyboardFocus, true);
        return () => owner?.removeEventListener('keydown', restoreKeyboardFocus, true);
    }, [hidden]);
    useLayoutEffect(() => {
        const root = scrollArea.current;
        if (hidden || !hasMore || !root) return;
        const host = root.ownerDocument?.defaultView || globalThis.window || globalThis;
        let active = true;
        const version = filterVersion.current;
        const append = () => {
            if (!active || !displayed.current || version !== filterVersion.current) return;
            setLimit(count => version === filterVersion.current ? Math.max(count, nextLimit) : count);
        };
        const checkScroll = () => {
            if (root.clientHeight > 0 && root.scrollHeight - root.scrollTop - root.clientHeight <= EXAMPLES_PREFETCH_PX) {
                append();
            }
        };
        const sentinel = loadSentinel.current;
        const stopIntersection = observeIfAvailable(host.IntersectionObserver, sentinel ? [sentinel] : [], entries => {
            if (entries.some(entry => entry.target === sentinel && entry.isIntersecting)) append();
        }, {root, rootMargin: `0px 0px ${EXAMPLES_PREFETCH_PX}px 0px`});
        // Native scrolling still advances the gallery if the observer stops reporting.
        root.addEventListener('scroll', checkScroll, {passive: true});
        host.addEventListener?.('resize', checkScroll);
        const stopResize = observeIfAvailable(host.ResizeObserver, [root, cardGrid.current].filter(Boolean), checkScroll);
        checkScroll();
        return () => {
            active = false;
            stopIntersection?.();
            stopResize?.();
            root.removeEventListener('scroll', checkScroll);
            host.removeEventListener?.('resize', checkScroll);
        };
    }, [hasMore, nextLimit, filtered, hidden]);

    const changeFilter = (setter, previous, value) => {
        if (!displayed.current || previous === value) return;
        const version = ++filterVersion.current;
        cancelOpening();
        if (!displayed.current || version !== filterVersion.current) return;
        if (!opening.current) setPending(null);
        keyboardNextCard.current = null;
        setError('');
        setLimit(EXAMPLES_BATCH_SIZE);
        if (scrollArea.current) scrollArea.current.scrollTop = 0;
        setter(value);
    };
    const displayedArtwork = artworkVersion.current;
    return (
        <div style={{position: 'absolute', inset: 0, zIndex: 30, background: 'rgba(15,23,42,.35)', display: hidden ? 'none' : 'flex', alignItems: 'center', justifyContent: 'center', padding: 8}}>
            <section ref={dialog} role="dialog" aria-modal="true" aria-label={T.title} data-testid="bw-sim-examples" onKeyDown={keyboard}
                style={{width: 'min(1080px, 100%)', maxHeight: '100%', minHeight: 0, background: '#f8fafc', color: '#0f172a', borderRadius: 10,
                    boxShadow: '0 10px 35px #0f172a55', display: 'flex', flexDirection: 'column', overflow: 'hidden'}}>
                <header style={{display: 'flex', alignItems: 'center', gap: 12, padding: 12, borderBottom: '1px solid #cbd5e1'}}>
                    <h2 style={{fontSize: 18, margin: 0, flex: 1}}>{T.title}</h2>
                    <button type="button" style={button} aria-label={pending ? T.cancel : T.close} onClick={close}>×</button>
                </header>
                <div style={{padding: 12, display: 'flex', gap: 8, flexWrap: 'wrap'}}>
                    <input ref={search} type="search" aria-label={T.search} placeholder={T.search} value={query} onChange={e => changeFilter(setQuery, query, e.target.value)}
                        style={{...button, minWidth: 160, flex: '2 1 220px', boxSizing: 'border-box'}} />
                    <select aria-label={T.topics} value={topic} onChange={e => changeFilter(setTopic, topic, e.target.value)} style={{...button, minWidth: 0, flex: '1 1 170px'}}>
                        <option value="">{T.all}</option>
                        {Object.entries(EXAMPLE_TOPICS).map(([id, title]) => <option key={id} value={id}>{title[lang]}</option>)}
                    </select>
                    <select aria-label={T.size} value={size} onChange={e => changeFilter(setSize, size, e.target.value)} style={{...button, minWidth: 0, flex: '1 1 170px'}}>
                        <option value="">{T.anySize}</option><option value="large">{T.large}</option><option value="small">{T.small}</option>
                    </select>
                    {hiddenExperimental > 0 && (
                        <label style={{display: 'flex', alignItems: 'center', gap: 6, fontSize: 12}}>
                            <input type="checkbox" checked={includeExperimental} onChange={e => changeFilter(setIncludeExperimental, includeExperimental, e.target.checked)} />
                            {lang === 'de' ? 'Experimentelle Modelle anzeigen' : 'Include experimental'} ({hiddenExperimental})
                        </label>
                    )}
                </div>
                <p style={{fontSize: 12, color: '#475569', padding: '0 12px', margin: '0 0 10px'}}>{T.hint}</p>
                <div role="status" style={{padding: '0 12px 8px', fontSize: 13}}>
                    {pending ? T.loading : filtered.length === 1 ? T.one : T.count.replace('{n}', filtered.length)}
                </div>
                {error && <div role="alert" style={{padding: 12, color: '#b91c1c'}}>{error}</div>}
                <div ref={scrollArea} data-testid="bw-sim-example-scroll" role="region" aria-label={T.results}
                    tabIndex={visible.length ? 0 : undefined} style={{overflow: 'auto', minHeight: 0, padding: '0 12px 12px'}}>
                    {!filtered.length && <p>{T.empty}</p>}
                    <div ref={cardGrid} style={{display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(min(260px, 100%), 1fr))', gap: 12}}>
                        {visible.map(entry => {
                            const key = entry.id || entry.file;
                            const d = EXAMPLE_DETAILS[key];
                            const title = typeof entry.title === 'string' ? entry.title : entry.title?.[lang] || entry.title?.en || key;
                            const description = typeof d.description === 'string' ?
                                d.description : d.description?.[lang] || d.description?.en;
                            const artworkUrl = galleryArtworkUrl(artwork[entry.file]);
                            const program = Boolean(entry.example);
                            const openingThis = pending === key;
                            const unavailable = Boolean(entry.blocked || (pending && !openingThis));
                            const openLabel = program ? T.program : T.open;
                            return (
                                <article key={key} data-testid="bw-sim-example-card" data-model={key}
                                    style={{background: '#fff', border: `2px solid ${selected === key ? '#7c3aed' : '#e2e8f0'}`, borderRadius: 8, padding: 12,
                                        display: 'flex', flexDirection: 'column', minWidth: 0}}>
                                    {artworkUrl && !missingArtwork.has(artworkUrl) && (
                                        <img src={artworkUrl} alt="" width={384} height={240}
                                            loading="lazy" decoding="async" data-testid="bw-sim-example-artwork"
                                            onError={() => {
                                                if (displayed.current && artworkVersion.current === displayedArtwork) {
                                                    setMissingArtwork(missing => missing.has(artworkUrl) ? missing : new Set(missing).add(artworkUrl));
                                                }
                                            }}
                                            style={{width: '100%', height: 'auto', borderRadius: 5, marginBottom: 8}} />
                                    )}
                                    <h3 style={{fontSize: 15, margin: '0 0 6px'}}>{title}</h3>
                                    {entry.simulationChecked && <strong data-testid="bw-sim-example-checked" style={{fontSize: 12, color: '#166534', marginBottom: 6}}>
                                        {lang === 'de' ? 'Simulation geprüft' : 'Simulation checked'}
                                    </strong>}
                                    {entry.experimental && !entry.simulationChecked && <strong data-testid="bw-sim-example-experimental" style={{fontSize: 12, color: '#92400e', marginBottom: 6}}>
                                        {lang === 'de' ? 'Experimentell · Bewegung ungeprüft' : 'Experimental · motion unchecked'}
                                    </strong>}
                                    <span style={{fontSize: 12, color: '#6d28d9'}}>{EXAMPLE_TOPICS[d.topic]?.[lang]}</span>
                                    {d.mechanism && <span data-testid="bw-sim-example-mechanism" style={{fontSize: 12, marginTop: 4, fontWeight: 600}}>{d.mechanism[lang] || d.mechanism.en}</span>}
                                    <p style={{fontSize: 13, lineHeight: 1.45, flex: 1}}>{description}</p>
                                    <p style={{fontSize: 12, margin: '0 0 8px', color: '#475569'}}>{d.pieces} {entry.experimental ? (lang === 'de' ? 'Platzierungen' : 'placements') : T.pieces} · {d.motors} {T.motors} · {Array.isArray(d.hubs) ? d.hubs.join(', ') : d.hubs}</p>
                                    <small style={{color: '#475569', marginBottom: 10}}>{d.author} · {d.license}</small>
                                    <div style={{display: 'flex', flexWrap: 'wrap', gap: 6}}>
                                        <button type="button" style={button} disabled={Boolean(pending)} onClick={event => {
                                            if (!displayed.current || opening.current) return;
                                            lessonReturn.current = {button: event.currentTarget, scrollTop: scrollArea.current?.scrollTop ?? 0};
                                            displayed.current = false;
                                            onLesson(key);
                                        }} aria-label={`${T.lesson}: ${title}`}>{T.lesson}</button>
                                        <button type="button" style={program ? {...button, background: '#ede9fe'} : button}
                                            aria-disabled={openingThis || undefined} disabled={unavailable}
                                            onClick={event => choose(entry, event.currentTarget)} aria-label={`${program ? T.program : T.open}: ${title}`}>
                                            {openingThis ? T.loading : openLabel}
                                        </button>
                                    </div>
                                </article>
                            );
                        })}
                    </div>
                    {hasMore && <div ref={loadSentinel} aria-hidden="true" style={{height: 1}} />}
                </div>
            </section>
        </div>
    );
};
SimLabExamples.propTypes = {
    models: PropTypes.arrayOf(PropTypes.object).isRequired,
    locale: PropTypes.string,
    selected: PropTypes.string,
    hidden: PropTypes.bool,
    onChoose: PropTypes.func.isRequired,
    onLesson: PropTypes.func.isRequired,
    onClose: PropTypes.func.isRequired
};
export default SimLabExamples;
