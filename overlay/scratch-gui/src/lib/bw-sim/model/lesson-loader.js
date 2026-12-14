// SPDX-License-Identifier: BSD-3-Clause
// Copyright (c) 2026 CrispStrobe
// Lessons are local static assets, loaded only when the learner opens one.
export const lessonId = entry => {
    const id = String(entry.id || entry.file || '').replace(/\.ldr$/i, '');
    if (!/^[a-z0-9-]+$/.test(id)) throw new Error('Invalid model lesson identifier');
    return id;
};
export const loadModelLesson = async (entry, locale, {fetcher = fetch, signal} = {}) => {
    const checkAbort = () => {
        if (signal?.aborted) throw signal.reason ?? new DOMException('Lesson loading was cancelled.', 'AbortError');
    };
    const id = lessonId(entry), language = /^de(?:-|$)/i.test(locale || '') ? 'de' : 'en';
    checkAbort();
    const res = await fetcher(`static/sim-lab/lessons/${id}.${language}.json`, {signal});
    checkAbort();
    if (!res.ok) throw new Error(`HTTP ${res.status}`);
    const lesson = await res.json();
    checkAbort();
    if (!lesson || lesson.version !== 1 || lesson.id !== id || lesson.language !== language ||
        !['what', 'why', 'matters', 'question', 'answer'].every(k => typeof lesson[k] === 'string' && lesson[k].trim()) ||
        !['try', 'further'].every(k => Array.isArray(lesson[k]) && lesson[k].length && lesson[k].every(s => typeof s === 'string' && s.trim())) ||
        (lesson.formula !== undefined && typeof lesson.formula !== 'string') ||
        !Array.isArray(lesson.related) || lesson.related.some(key => typeof key !== 'string' || !key.trim())) throw new Error('Incomplete model lesson');
    return lesson;
};
