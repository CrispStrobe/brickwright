// SPDX-License-Identifier: BSD-3-Clause
// Copyright (c) 2026 CrispStrobe
import React, {useEffect, useLayoutEffect, useRef, useState} from 'react';
import PropTypes from 'prop-types';
import {loadModelLesson} from '../../lib/bw-sim/model/lesson-loader.js';
const TEXT = {
    en: {title: 'Model lesson', content: 'Lesson content', opening: 'Opening…', close: 'Close lesson', loading: 'Loading lesson…', failed: 'The lesson could not be loaded.', retry: 'Try again',
        openFailed: 'The example could not be opened.', retryOpen: 'Try opening again', openErrorFallback: 'No error details were provided.',
        what: 'What you see', try: 'Try this', why: 'What is going on', matters: 'Why it matters', further: 'Go further', predict: 'Predict first',
        answer: 'Show explanation', hide: 'Hide explanation', open: 'Open model + program', only: 'Open model', related: 'Explore next'},
    de: {title: 'Modell-Lektion', content: 'Lektionsinhalt', opening: 'Wird geöffnet…', close: 'Lektion schließen', loading: 'Lektion wird geladen…', failed: 'Die Lektion konnte nicht geladen werden.', retry: 'Erneut versuchen',
        openFailed: 'Das Beispiel konnte nicht geöffnet werden.', retryOpen: 'Erneut öffnen', openErrorFallback: 'Es wurden keine Fehlerdetails gemeldet.',
        what: 'Was du siehst', try: 'Probiere es aus', why: 'Was dahintersteckt', matters: 'Wozu das wichtig ist', further: 'Weiterforschen', predict: 'Erst vorhersagen',
        answer: 'Erklärung zeigen', hide: 'Erklärung ausblenden', open: 'Modell + Programm öffnen', only: 'Modell öffnen', related: 'Als Nächstes erkunden'}
};
const errorDetail = error => (typeof error?.message === 'string' ? error.message : typeof error === 'string' ? error : '').trim();
const button = {minHeight: 40, border: '1px solid #94a3b8', borderRadius: 6, padding: '6px 10px', background: '#fff', cursor: 'pointer', color: '#0f172a'};
const lessonTitle = (entry, lang) => typeof entry.title === 'string' ? entry.title :
    entry.title?.[lang] || entry.title?.en || entry.id || entry.file;

const SimLabLesson = ({entry, models, locale, overlay, onLoad, onRelated, onClose}) => {
    const lang = /^de(?:-|$)/i.test(locale || '') ? 'de' : 'en', T = TEXT[lang];
    const key = entry.id || entry.file;
    const {file, example, blocked} = entry;
    const [result, setResult] = useState(null), [retry, setRetry] = useState(0);
    const [revealedLesson, setRevealedLesson] = useState(null), [opening, setOpening] = useState(false);
    const [openError, setOpenError] = useState(null);
    const currentResult = result && result.key === key && result.lang === lang && result.retry === retry ? result : null;
    const lesson = currentResult?.lesson || null, error = currentResult?.error ?? null;
    const revealed = Boolean(lesson && revealedLesson === currentResult);
    const close = useRef(null), content = useRef(null), openButton = useRef(null);
    const mounted = useRef(false), openRequest = useRef(null), lessonRequest = useRef(null);
    const cancelOpen = () => {
        const request = openRequest.current;
        openRequest.current = null;
        request?.abort();
    };
    const cancelLesson = () => {
        const request = lessonRequest.current;
        lessonRequest.current = null;
        request?.abort();
    };
    useLayoutEffect(() => {
        if (content.current) content.current.scrollTop = 0;
    }, [key, lang]);
    useLayoutEffect(() => {
        mounted.current = true;
        setOpening(false);
        setOpenError(null);
        close.current?.focus();
        return () => {
            mounted.current = false;
            cancelOpen();
        };
    }, [key, file, example, blocked]);
    useEffect(() => {
        if (!mounted.current) return;
        const request = lessonRequest.current = new AbortController();
        const current = () => mounted.current && lessonRequest.current === request && !request.signal.aborted;
        loadModelLesson({id: key}, lang, {signal: request.signal}).then(data => {
            if (current()) setResult({key, lang, retry, request, lesson: data});
        }, problem => {
            if (current()) setResult({key, lang, retry, error: errorDetail(problem)});
        });
        return () => {
            if (lessonRequest.current === request) lessonRequest.current = null;
            request.abort();
        };
    }, [key, lang, retry]);
    const open = async event => {
        if (!mounted.current || !lesson || lessonRequest.current !== currentResult.request || openRequest.current || blocked) return;
        const request = openRequest.current = new AbortController();
        const current = () => mounted.current && openRequest.current === request && !request.signal.aborted;
        const release = () => {
            if (openRequest.current !== request) return;
            openRequest.current = null;
            if (mounted.current) setOpening(false);
        };
        request.signal.addEventListener('abort', release, {once: true});
        try {
            const trigger = event.currentTarget;
            if (trigger !== openButton.current && trigger.ownerDocument?.activeElement === trigger) openButton.current?.focus();
            if (!current()) return;
            setOpening(true);
            setOpenError(null);
            await onLoad(key, Boolean(example), request);
        } catch (problem) {
            if (current()) setOpenError(errorDetail(problem));
        } finally {
            request.signal.removeEventListener('abort', release);
            release();
        }
    };
    const closeLesson = () => {
        if (!mounted.current) return;
        mounted.current = false;
        cancelOpen();
        cancelLesson();
        onClose();
    };
    const retryLesson = event => {
        if (!mounted.current) return;
        const trigger = event.currentTarget;
        if (trigger.ownerDocument?.activeElement === trigger) content.current?.focus();
        setRetry(n => n + 1);
    };
    const related = [...new Set(lesson?.related)].filter(id => id !== key)
        .map(id => models.find(model => (model.id || model.file) === id)).filter(Boolean);
    const heading = label => <h3 style={{fontSize: 14, margin: '20px 0 6px'}}>{label}</h3>;
    return (
        <aside aria-label={T.title} data-testid="bw-sim-lesson" data-overlay={overlay ? 'true' : 'false'} data-lesson={lesson?.id || ''}
            onKeyDown={e => {
                if (e.key !== 'Escape' || e.defaultPrevented || e.nativeEvent?.isComposing || e.isComposing ||
                    e.keyCode === 229 || e.altKey || e.ctrlKey || e.metaKey) return;
                e.preventDefault();
                e.stopPropagation();
                closeLesson();
            }}
            style={{...(overlay ? {position: 'absolute', right: 0, top: 0, bottom: 0, zIndex: 12, width: 'min(360px, 100%)', boxShadow: '-3px 0 12px #64748b55'} :
                {width: 330, maxWidth: '40%', flex: '0 0 330px'}), display: 'flex', flexDirection: 'column', minWidth: 0, minHeight: 0,
                border: '1px solid #cbd5e1', borderRadius: 8, background: '#fff', color: '#0f172a', boxSizing: 'border-box'}}>
            <div style={{display: 'flex', alignItems: 'start', gap: 8, padding: 10, borderBottom: '1px solid #e2e8f0'}}>
                <h2 style={{fontSize: 15, margin: 0, flex: 1}}>{lessonTitle(entry, lang)}</h2>
                <button ref={close} type="button" style={button} aria-label={T.close} onClick={closeLesson}>×</button>
            </div>
            <div ref={content} role="region" aria-label={T.content} tabIndex={0} style={{overflowY: 'auto', overscrollBehavior: 'contain', padding: '0 14px 16px', fontSize: 13, lineHeight: 1.55}}>
                {!lesson && error === null && <p role="status">{T.loading}</p>}
                {error !== null && <div role="alert"><p>{T.failed}{error && ` ${error}`}</p>
                    <button type="button" data-testid="bw-sim-lesson-retry" style={button} onClick={retryLesson}>{T.retry}</button></div>}
                {lesson && <>
                    {heading(T.what)}<p>{lesson.what}</p>
                    <button ref={openButton} type="button" data-testid="bw-sim-lesson-open" style={{...button, background: '#ede9fe'}} disabled={entry.blocked} aria-disabled={opening || undefined} onClick={open}>{opening ? T.opening : (entry.example ? T.open : T.only)}</button>
                    {openError !== null && <div role="alert" data-testid="bw-sim-lesson-open-error"><p>{T.openFailed} {openError || T.openErrorFallback}</p>
                        <button type="button" data-testid="bw-sim-lesson-retry-open" style={button} disabled={opening || entry.blocked} onClick={open}>{T.retryOpen}</button></div>}
                    {heading(T.try)}<ol data-testid="bw-sim-lesson-steps" style={{paddingLeft: 20}}>{lesson.try.map(s => <li key={s} style={{marginBottom: 8}}>{s}</li>)}</ol>
                    {heading(T.why)}<p>{lesson.why}</p>
                    {lesson.formula && <p style={{fontFamily: 'monospace', whiteSpace: 'pre-wrap', overflowWrap: 'anywhere', background: '#f1f5f9', padding: 8}}>{lesson.formula}</p>}
                    {heading(T.predict)}<p>{lesson.question}</p>
                    <button type="button" style={button} aria-expanded={revealed} onClick={() => setRevealedLesson(revealed ? null : currentResult)}>{revealed ? T.hide : T.answer}</button>
                    {revealed && <p data-testid="bw-sim-lesson-answer">{lesson.answer}</p>}
                    {heading(T.matters)}<p>{lesson.matters}</p>
                    {heading(T.further)}<ul style={{paddingLeft: 20}}>{lesson.further.map(s => <li key={s}>{s}</li>)}</ul>
                    {related.length > 0 && <>{heading(T.related)}<div style={{display: 'flex', flexWrap: 'wrap', gap: 6}}>{related.map(next => {
                        const id = next.id || next.file;
                        return <button type="button" key={id} data-related-model={id} style={button} disabled={opening}
                            onClick={() => { if (mounted.current && lessonRequest.current === currentResult.request && !openRequest.current) onRelated(id); }}>{lessonTitle(next, lang)}</button>;
                    })}</div></>}
                </>}
            </div>
        </aside>
    );
};
SimLabLesson.propTypes = {entry: PropTypes.object.isRequired, models: PropTypes.array.isRequired, locale: PropTypes.string,
    overlay: PropTypes.bool, onLoad: PropTypes.func.isRequired, onRelated: PropTypes.func.isRequired, onClose: PropTypes.func.isRequired};
export default SimLabLesson;
