/* eslint-disable react/jsx-no-bind, max-len, no-undefined */
import PropTypes from 'prop-types';
import React from 'react';

import coreCatalog from './lessons.json';
import cp1Wave from './lesson-waves/cp1-8.json';
import cardiacWave from './lesson-waves/cardiac-9.json';
import debuggingWave from './lesson-waves/debugging-5.json';
import electricityWave from './lesson-waves/electricity-1.json';
import interactiveWave from './lesson-waves/interactive-4.json';
import languagesWave from './lesson-waves/languages-3.json';
import logikusWave from './lesson-waves/logikus-9.json';
import machinesWave from './lesson-waves/machines-7.json';
import measurementWave from './lesson-waves/measurement-2.json';
import signalsWave from './lesson-waves/signals-6.json';
import styles from './guided-lessons.css';
import {lessonMatchesQuery} from './lesson-search.mjs';

const catalog = {
    lessons: [...coreCatalog.lessons, ...electricityWave.lessons, ...measurementWave.lessons,
        ...languagesWave.lessons, ...interactiveWave.lessons, ...debuggingWave.lessons,
        ...signalsWave.lessons, ...machinesWave.lessons, ...cp1Wave.lessons, ...logikusWave.lessons, ...cardiacWave.lessons]
};

const UI = {
    en: {library: 'Lessons',
        academy: 'Academy · Python trial', academyNote: 'Practise output, expressions, variables, types and strings in Code.',
        collapse: 'Collapse lessons', expand: 'Expand lessons',
        move: 'Move lessons: drag this header or use the arrow keys',
        close: 'Close lessons',
        back: 'All lessons',
        objective: 'Goal',
        search: 'Search lessons',
        allLevels: 'All levels',
        noResults: 'No lessons match these filters.',
        viewAs: 'Concept lens',
        openProject: 'Open lesson project',
        opening: 'Opening project…',
        opened: 'Project opened',
        cancelled: 'Project opening cancelled',
        openFailed: 'Could not open the lesson project.',
        prereqs: 'Builds on',
        hint: 'Show hint',
        hideHint: 'Hide hint',
        previous: 'Previous',
        next: 'Next',
        done: 'Lesson complete',
        reset: 'Reset progress',
        observed: 'Observed',
        progress: 'progress',
        resume: 'Resume',
        start: 'Start',
        manualNote: 'Automatic checks are aids, not tests.',
        benchReady: 'Bench ready — mark this step when you have the reading.'},
    de: {library: 'Lektionen',
        academy: 'Academy · Python-Erprobung', academyNote: 'Übe Ausgabe, Ausdrücke, Variablen, Datentypen und Zeichenketten im Code-Editor.',
        collapse: 'Lektionen einklappen', expand: 'Lektionen ausklappen',
        move: 'Lektionen verschieben: Kopfzeile ziehen oder Pfeiltasten verwenden',
        close: 'Lektionen schließen',
        back: 'Alle Lektionen',
        objective: 'Ziel',
        search: 'Lektionen suchen',
        allLevels: 'Alle Stufen',
        noResults: 'Keine Lektion passt zu diesen Filtern.',
        viewAs: 'Sprachperspektive',
        openProject: 'Lektionsprojekt öffnen',
        opening: 'Projekt wird geöffnet…',
        opened: 'Projekt geöffnet',
        cancelled: 'Das Öffnen des Projekts wurde abgebrochen.',
        openFailed: 'Das Lektionsprojekt konnte nicht geöffnet werden.',
        prereqs: 'Baut auf auf',
        hint: 'Hinweis zeigen',
        hideHint: 'Hinweis ausblenden',
        previous: 'Zurück',
        next: 'Weiter',
        done: 'Lektion abgeschlossen',
        reset: 'Fortschritt zurücksetzen',
        observed: 'Erkannt',
        progress: 'Fortschritt',
        resume: 'Fortsetzen',
        start: 'Starten',
        manualNote: 'Automatische Prüfungen sind Hilfen, keine Tests.',
        benchReady: 'Aufbau bereit — hake diesen Schritt ab, wenn du die Messung hast.'}
};

const DEPTH_LABELS = {
    discover: 'Einstieg',
    foundation: 'Grundlagen',
    practitioner: 'Anwendung',
    advanced: 'Fortgeschritten',
    research: 'Forschung'
};

const language = locale => (/^de/i.test(locale || '') ? 'de' : 'en');
const localized = (value, lang) => value[lang] || value.en;
const POSITION_KEY = 'bw-lessons-position';
const savePosition = point => {
    try { localStorage.setItem(POSITION_KEY, JSON.stringify(point)); } catch { /* private mode */ }
};
let nextProjectRequest = 0;

const progressKey = lesson => `bw-lesson-progress:${lesson.id}:v${lesson.version}`;

const loadProgress = lesson => {
    try {
        const saved = JSON.parse(localStorage.getItem(progressKey(lesson)) || '{}')?.completed;
        if (!saved || typeof saved !== 'object' || Array.isArray(saved)) return {};
        return Object.fromEntries(lesson.checkpoints.flatMap(({id}) => {
            const entry = Object.hasOwn(saved, id) && saved[id];
            return ['manual', 'observed'].includes(entry?.method) ? [[id, entry]] : [];
        }));
    } catch {
        return {};
    }
};

const matches = (condition, detail) => {
    if (!condition) return true;
    return Object.keys(condition).every(key => {
        if (key === 'minimumParts') return Number(detail.parts || 0) >= Number(condition[key]);
        return detail[key] === condition[key];
    });
};

const eventNames = {
    'project-run': 'bw-green-flag',
    'project-stop': 'bw-stop-all',
    'circuit-ready': 'bw-circuit-ready',
    'circuit-changed': 'bw-circuit-changed',
    'debug-phase': 'bw-debug-phase',
    'cp1-command': 'bw-cp1-command',
    'cp1-halt': 'bw-cp1-halt',
    'cp1-error': 'bw-cp1-error',
    'hardware-state': 'bw-hardware-state'
};

/**
 * Observables that mean the bench is READY, not that the learner has done
 * anything on it.
 *
 * `bw-circuit-ready` fires exactly once, when the circuit finishes loading —
 * which is after the learner presses Start and before they have measured
 * anything at all. Twenty-eight lessons across four waves hang a MEASURING
 * checkpoint on it ("take the reading at 0.5 tau", "compare the two traces",
 * "verify the map"), and every one of them used to tick itself the moment the
 * example opened. The progress bar filled in on load; nothing it recorded had
 * happened.
 *
 * Wave 1's review found this and filed it as "a structural note that belongs
 * to the whole catalog", and no wave counted it — so the largest defect in the
 * campaign by lessons affected was on nobody's list
 * (`docs/WAVE-OPEN-DEFECTS.md` D1).
 *
 * The fix is not to delete the observable: a learner genuinely wants to know
 * the bench came up, and on a circuit lesson that is the one thing the app can
 * honestly tell them. It ARMS the checkpoint instead — the step says the bench
 * is ready and the "I did it" button stays the thing that completes it. The
 * other four observables are unaffected, because pressing the green flag,
 * editing the circuit, hitting a debug phase and connecting a hub are all
 * things the LEARNER did.
 */
const ARMING_EVENTS = new Set(['circuit-ready']);

const GuidedLessons = ({initialEvent, lessonId, locale, onClose, onSelectLesson, onOpenAcademy}) => {
    const lang = language(locale);
    const text = UI[lang];
    const depthLabel = depth => (lang === 'de' ? DEPTH_LABELS[depth] || depth : depth);
    const lesson = catalog.lessons.find(item => item.id === lessonId) || null;
    const [completed, setCompleted] = React.useState(() => (lesson ? loadProgress(lesson) : {}));
    const [step, setStep] = React.useState(0);
    const [hint, setHint] = React.useState(false);
    const [projectStatus, setProjectStatus] = React.useState('');
    // Checkpoints whose bench has come up. Session state, deliberately NOT
    // persisted: "the bench is ready" is true of this sitting, not of the
    // lesson.
    const [armed, setArmed] = React.useState({});
    const [selectedVariant, setSelectedVariant] = React.useState('');
    const [query, setQuery] = React.useState('');
    const [depthFilter, setDepthFilter] = React.useState('');
    const [collapsed, setCollapsed] = React.useState(false);
    const [position, setPosition] = React.useState(() => {
        try {
            const saved = JSON.parse(localStorage.getItem(POSITION_KEY));
            if (saved && Number.isFinite(saved.x) && Number.isFinite(saved.y)) return saved;
        } catch { /* use the initial position */ }
        return {x: 10, y: 52};
    });
    const panel = React.useRef(null);
    const drag = React.useRef(null);
    const currentPosition = React.useRef(position);
    const bounded = React.useCallback((x, y) => {
        const rect = panel.current?.getBoundingClientRect();
        // Keep the entire header reachable even when the drawer body scrolls.
        const header = panel.current?.querySelector('header')?.getBoundingClientRect().height || 48;
        return {x: Math.max(0, Math.min(x, window.innerWidth - (rect?.width || 360))),
            y: Math.max(0, Math.min(y, window.innerHeight - header - 10))};
    }, []);
    const move = React.useCallback((x, y) => {
        const point = bounded(x, y);
        currentPosition.current = point;
        setPosition(point);
        return point;
    }, [bounded]);
    const cancelDrag = React.useCallback(() => {
        if (!drag.current) return;
        const {origin} = drag.current;
        drag.current = null;
        move(origin.x, origin.y);
    }, [move]);
    React.useLayoutEffect(() => {
        const resize = () => {
            cancelDrag();
            const {x, y} = currentPosition.current;
            move(x, y);
        };
        resize();
        const movePointer = event => {
            const active = drag.current;
            if (!active || active.pointerId !== event.pointerId) return;
            move(active.origin.x + event.clientX - active.x, active.origin.y + event.clientY - active.y);
        };
        const release = event => {
            if (drag.current?.pointerId !== event.pointerId) return;
            movePointer(event);
            drag.current = null;
            savePosition(currentPosition.current);
        };
        const cancel = event => {
            if (drag.current?.pointerId === event.pointerId) cancelDrag();
        };
        const visibility = () => { if (window.document.hidden) cancelDrag(); };
        // Window listeners also work when the WebView refuses pointer capture.
        const listeners = {resize, pointermove: movePointer, pointerup: release,
            pointercancel: cancel, lostpointercapture: cancel, blur: cancelDrag, pagehide: cancelDrag};
        for (const [name, handler] of Object.entries(listeners)) window.addEventListener(name, handler, true);
        window.document.addEventListener('visibilitychange', visibility);
        return () => {
            for (const [name, handler] of Object.entries(listeners)) window.removeEventListener(name, handler, true);
            window.document.removeEventListener('visibilitychange', visibility);
            if (drag.current) {
                currentPosition.current = drag.current.origin;
                drag.current = null;
            }
        };
    }, [collapsed, lesson, move, cancelDrag]);

    const headerProps = {
        className: styles.header, tabIndex: 0, title: text.move, 'aria-label': text.move,
        'data-testid': 'bw-lessons-drag-handle',
        onPointerDown: event => {
            if (drag.current || event.defaultPrevented || event.button !== 0 ||
                event.target.closest?.('button, input, select, a, textarea, [contenteditable="true"]')) return;
            event.preventDefault();
            event.currentTarget.focus?.({preventScroll: true});
            drag.current = {pointerId: event.pointerId, x: event.clientX, y: event.clientY,
                origin: currentPosition.current};
            try { event.currentTarget.setPointerCapture?.(event.pointerId); } catch { /* window handlers still track it */ }
        },
        onKeyDown: event => {
            if (drag.current || event.defaultPrevented || event.target !== event.currentTarget ||
                event.ctrlKey || event.metaKey || event.altKey || event.nativeEvent?.isComposing ||
                !/^Arrow(Left|Right|Up|Down)$/.test(event.key)) return;
            event.preventDefault();
            const delta = event.shiftKey ? 40 : 10;
            const {x, y} = currentPosition.current;
            const point = move(x + (event.key === 'ArrowRight' ? delta : event.key === 'ArrowLeft' ? -delta : 0),
                y + (event.key === 'ArrowDown' ? delta : event.key === 'ArrowUp' ? -delta : 0));
            savePosition(point);
        }
    };
    const panelStyle = {left: position.x, top: position.y, bottom: 'auto',
        maxHeight: `calc(100vh - ${position.y}px - 10px)`, maxWidth: 'calc(100vw - 20px)',
        ...(collapsed ? {width: 220} : {})};
    const panelButtons = <div className={styles.headerButtons}>
        <button type="button" aria-label={collapsed ? text.expand : text.collapse}
            title={collapsed ? text.expand : text.collapse} aria-expanded={!collapsed}
            data-testid="bw-lessons-collapse" onClick={() => setCollapsed(value => !value)}>
            {collapsed ? '+' : '−'}
        </button>
        <button type="button" aria-label={text.close} onClick={onClose}>×</button>
    </div>;

    const savedProgress = React.useRef({lesson, completed});
    const pendingProject = React.useRef(null);
    React.useLayoutEffect(() => {
        const progress = lesson ? loadProgress(lesson) : {};
        savedProgress.current = {lesson, completed: progress};
        setCompleted(progress);
        const firstIncomplete = lesson?.checkpoints.findIndex(({id}) => !progress[id]);
        setStep(firstIncomplete === -1 ? lesson.checkpoints.length - 1 : firstIncomplete ?? 0);
        setHint(false);
        setArmed({});
        setProjectStatus('');
        setSelectedVariant(lesson?.languages[0] || '');
        return () => {
            savedProgress.current = {lesson: null, completed: {}};
            const request = pendingProject.current;
            pendingProject.current = null;
            request?.controller.abort();
        };
    }, [lesson]);

    const complete = React.useCallback((checkpointId, method) => {
        const progress = savedProgress.current;
        if (!lesson || progress.lesson !== lesson || progress.completed[checkpointId]) return;
        const next = {...progress.completed, [checkpointId]: {method, at: new Date().toISOString()}};
        savedProgress.current = {lesson, completed: next};
        setCompleted(next);
        try {
            localStorage.setItem(progressKey(lesson), JSON.stringify({
                lessonVersion: lesson.version,
                completed: next
            }));
        } catch { /* local progress is optional in private mode */ }
    }, [lesson]);
    const completeStarter = React.useCallback(() => {
        for (const checkpoint of lesson.checkpoints) {
            if (checkpoint.observe?.event === 'starter-loaded') complete(checkpoint.id, 'observed');
        }
    }, [complete, lesson]);

    React.useLayoutEffect(() => {
        if (!lesson) return undefined;
        const result = event => {
            const detail = event.detail || {};
            const request = pendingProject.current;
            if (!request || detail.journeyId !== request.journeyId) return;
            pendingProject.current = null;
            if (detail.ok) {
                setProjectStatus('opened');
                completeStarter();
            } else {
                setProjectStatus(detail.cancelled ? 'cancelled' : (detail.error || 'openFailed'));
            }
        };
        const editorError = event => {
            const request = pendingProject.current;
            if (!request || lesson.loadMode === 'logikus' || event.detail?.name !== 'Circuit') return;
            result({detail: {journeyId: request.journeyId, error: event.detail.message}});
            request.controller.abort();
        };
        window.addEventListener('bw-lesson-project-result', result);
        window.addEventListener('bw-editor-error', editorError);
        return () => {
            window.removeEventListener('bw-lesson-project-result', result);
            window.removeEventListener('bw-editor-error', editorError);
        };
    }, [completeStarter, lesson]);

    React.useEffect(() => {
        if (!lesson) return undefined;
        const removers = [];
        for (const checkpoint of lesson.checkpoints) {
            if (!checkpoint.observe || checkpoint.observe.event === 'starter-loaded') continue;
            const domName = eventNames[checkpoint.observe.event];
            if (!domName) continue;
            const arming = ARMING_EVENTS.has(checkpoint.observe.event);
            const listener = event => {
                if (!matches(checkpoint.observe.match, event.detail || {})) return;
                if (arming) setArmed(previous => (previous[checkpoint.id] ?
                    previous : {...previous, [checkpoint.id]: true}));
                else complete(checkpoint.id, 'observed');
            };
            window.addEventListener(domName, listener);
            removers.push(() => window.removeEventListener(domName, listener));
        }
        return () => removers.forEach(remove => remove());
    }, [complete, lesson]);

    React.useEffect(() => {
        if (lesson && initialEvent === 'starter-loaded') completeStarter();
    }, [completeStarter, initialEvent, lesson]);

    if (collapsed) {
        return <aside ref={panel} className={styles.drawer} style={panelStyle}
            aria-label={text.library} data-testid="bw-lessons-collapsed">
            <header {...headerProps}><h2>{text.library}</h2>{panelButtons}</header>
        </aside>;
    }
    if (!lesson) {
        const visibleLessons = catalog.lessons.filter(item => {
            if (depthFilter && item.depth !== depthFilter) return false;
            const copy = localized(item.copy, lang);
            return lessonMatchesQuery(item, copy, query);
        });
        return (
            <aside
                className={styles.drawer}
                ref={panel}
                style={panelStyle}
                aria-label={text.library}
                data-testid="bw-lessons-library"
            >
                <header {...headerProps}>
                    <h2>{text.library}</h2>
                    {panelButtons}
                </header>
                <div className={styles.filters}>
                    <input
                        aria-label={text.search}
                        placeholder={text.search}
                        type="search"
                        value={query}
                        onChange={event => setQuery(event.target.value)}
                    />
                    <select
                        aria-label={text.allLevels}
                        value={depthFilter}
                        onChange={event => setDepthFilter(event.target.value)}
                    >
                        <option value="">{text.allLevels}</option>
                        {Object.keys(DEPTH_LABELS).map(depth => (
                            <option
                                key={depth}
                                value={depth}
                            >{depthLabel(depth)}</option>
                        ))}
                    </select>
                </div>
                <div className={styles.catalog}>
                    {onOpenAcademy ? <button type="button" className={styles.lessonCard}
                        data-testid="bw-academy-entry" onClick={() => onOpenAcademy('python.intro.programs.output')}>
                        <span className={styles.lessonTitle}>{text.academy}</span>
                        <span className={styles.lessonObjective}>{text.academyNote}</span>
                    </button> : null}
                    {visibleLessons.map(item => {
                        const copy = localized(item.copy, lang);
                        const saved = loadProgress(item);
                        const count = Object.keys(saved).length;
                        return (
                            <button
                                className={styles.lessonCard}
                                data-lesson-id={item.id}
                                key={item.id}
                                type="button"
                                onClick={() => onSelectLesson(item.id)}
                            >
                                <span className={styles.lessonTitle}>{copy.title}</span>
                                <span className={styles.lessonMeta}>
                                    {`${depthLabel(item.depth)} · ${item.ageGuidance} · ${item.minutes} min`}
                                </span>
                                {item.topic ? (
                                    <span className={styles.lessonTopic}>{item.topic.replace(/-/g, ' ')}</span>
                                ) : null}
                                <span className={styles.lessonObjective}>{copy.objective}</span>
                                <span className={styles.lessonProgress}>
                                    {count ? `${text.resume} · ${count}/${item.checkpoints.length}` : text.start}
                                </span>
                            </button>
                        );
                    })}
                    {visibleLessons.length === 0 ? <p className={styles.noResults}>{text.noResults}</p> : null}
                </div>
            </aside>
        );
    }

    const checkpoint = lesson.checkpoints[Math.min(step, lesson.checkpoints.length - 1)];
    const copy = localized(lesson.copy, lang);
    const checkpointCopy = localized(checkpoint.copy, lang);
    const variantCopy = lesson.variants && lesson.variants[selectedVariant] ?
        localized(lesson.variants[selectedVariant], lang) : '';
    const count = Object.keys(completed).length;
    const isComplete = count === lesson.checkpoints.length;
    const reset = () => {
        try {
            localStorage.removeItem(progressKey(lesson));
        } catch { /* private mode */ }
        savedProgress.current = {lesson, completed: {}};
        setCompleted({});
        setStep(0);
        setHint(false);
    };
    const openProject = () => {
        if (pendingProject.current || savedProgress.current.lesson !== lesson) return;
        const request = {journeyId: `lesson:${lesson.id}:${++nextProjectRequest}`, controller: new AbortController()};
        pendingProject.current = request;
        setProjectStatus('opening');
        const received = !window.dispatchEvent(new CustomEvent('bw-open-lesson-project', {
            cancelable: true, detail: {...lesson, journeyId: request.journeyId, signal: request.controller.signal}
        }));
        if (!received && pendingProject.current === request) {
            pendingProject.current = null;
            setProjectStatus('openFailed');
        }
    };

    return (
        <aside
            className={styles.drawer}
            ref={panel}
            style={panelStyle}
            aria-label={copy.title}
            data-testid="bw-guided-lesson"
        >
            <header {...headerProps}>
                <button
                    type="button"
                    onClick={() => onSelectLesson(null)}
                >{'‹ '}{text.back}</button>
                {panelButtons}
            </header>
            <div className={styles.lessonBody}>
                <div className={styles.badges}>
                    <span>{depthLabel(lesson.depth)}</span><span>{lesson.ageGuidance}</span><span>{`${lesson.minutes} min`}</span>
                </div>
                <h2>{copy.title}</h2>
                <div className={styles.objective}><strong>{`${text.objective}: `}</strong>{copy.objective}</div>
                <button
                    className={styles.openProject}
                    type="button"
                    disabled={projectStatus === 'opening'}
                    onClick={openProject}
                >{text.openProject}</button>
                <span
                    className={styles.projectStatus}
                    aria-live="polite"
                >
                    {['opening', 'opened', 'cancelled', 'openFailed'].includes(projectStatus) ?
                        text[projectStatus] : projectStatus}
                </span>
                {lesson.languages.length ? (
                    <div className={styles.variantPicker}>
                        <strong>{`${text.viewAs}: `}</strong>
                        {lesson.languages.map(item => (
                            <button
                                className={item === selectedVariant ? styles.variantSelected : styles.variant}
                                key={item}
                                type="button"
                                aria-pressed={item === selectedVariant}
                                onClick={() => setSelectedVariant(item)}
                            >{item}</button>
                        ))}
                        {variantCopy ? <p>{variantCopy}</p> : null}
                    </div>
                ) : null}
                <div
                    className={styles.progressBar}
                    role="progressbar"
                    aria-label={text.progress}
                    aria-valuemin={0}
                    aria-valuemax={lesson.checkpoints.length}
                    aria-valuenow={count}
                >
                    <span style={{width: `${100 * count / lesson.checkpoints.length}%`}} />
                </div>
                <div className={styles.stepCount}>{`${step + 1} / ${lesson.checkpoints.length}`}</div>
                <section className={styles.checkpoint}>
                    <h3>{checkpointCopy.action}</h3>
                    <p>{checkpointCopy.explain}</p>
                    {hint ? <div className={styles.hint}>{checkpointCopy.hint}</div> : null}
                    {/* The bench is up. Said plainly, and NOT counted as the
                        measurement — see ARMING_EVENTS above. */}
                    {armed[checkpoint.id] && !completed[checkpoint.id] ?
                        <div className={styles.armed} data-testid="bw-lesson-armed">{text.benchReady}</div> :
                        null}
                    <button
                        className={styles.hintButton}
                        type="button"
                        aria-expanded={hint}
                        onClick={() => setHint(value => !value)}
                    >
                        {hint ? text.hideHint : text.hint}
                    </button>
                    <button
                        className={completed[checkpoint.id] ? styles.completedButton : styles.completeButton}
                        data-testid="bw-lesson-complete"
                        type="button"
                        onClick={() => complete(checkpoint.id, 'manual')}
                    >
                        {completed[checkpoint.id] && completed[checkpoint.id].method === 'observed' ?
                            `✓ ${text.observed}` : completed[checkpoint.id] ? `✓ ${checkpointCopy.manual}` : checkpointCopy.manual}
                    </button>
                    <small>{text.manualNote}</small>
                </section>
                <nav className={styles.navigation}>
                    <button
                        disabled={step === 0}
                        type="button"
                        onClick={() => {
                            setStep(step - 1); setHint(false);
                        }}
                    >{text.previous}</button>
                    <button
                        data-testid="bw-lesson-next"
                        disabled={step >= lesson.checkpoints.length - 1}
                        type="button"
                        onClick={() => {
                            setStep(step + 1); setHint(false);
                        }}
                    >{text.next}</button>
                </nav>
                {isComplete ? <div className={styles.done}>{`✓ ${text.done}`}</div> : null}
                <button
                    className={styles.reset}
                    type="button"
                    onClick={reset}
                >{text.reset}</button>
            </div>
        </aside>
    );
};

GuidedLessons.propTypes = {
    initialEvent: PropTypes.string,
    lessonId: PropTypes.string,
    locale: PropTypes.string,
    onClose: PropTypes.func.isRequired,
    onOpenAcademy: PropTypes.func,
    onSelectLesson: PropTypes.func.isRequired
};

export default GuidedLessons;
