/* eslint-disable react/jsx-no-bind */
// SPDX-License-Identifier: BSD-3-Clause
import React, {useState} from 'react';
import PropTypes from 'prop-types';
import {academyText, academyUI} from '../../lib/academy-ui-text.mjs';
import {academyDisplaySource} from '../../lib/academy-export.mjs';
import styles from './academy-panel.css';

// Content is plain text from the admitted local pack. No Markdown HTML, remote
// scripts or arbitrary source payloads enter the editor through this panel.
const AcademyPanel = ({pack, lesson, activity, locale, record, result, choiceId, running, owned,
    saveStatus, saveError, notice, unsavedDrafts, onLesson, onActivity, onChoice, onPrediction, onRun, onCheck, onStop,
    onHint, onSolution, onClose, onResume, onReset, onExport, onCopy, onRecovery,
    recoveryPreview, recoveryBusy, onImportRecovery, onApplyRecovery, onCancelRecovery}) => {
    const [creditsOpen, setCreditsOpen] = useState(false);
    const text = academyUI(locale);
    const localized = value => academyText(value, locale);
    const assistance = record.assistance[activity.id] || {};
    const hintIds = assistance.hintIds || [];
    const hints = activity.hints || [];
    const nextHint = hints.find(hint => !hintIds.includes(hint.id));
    const sourceIds = new Set([...(pack.sourceIds || []), ...(lesson.sourceIds || []), ...(activity.sourceIds || [])]);
    const asset = id => pack.codeAssets.find(item => item.id === id);
    for (const ref of [activity.exampleRef, activity.starterRef,
        ...(assistance.solutionRevealed ? [activity.solutionRef] : [])]) {
        for (const sourceId of asset(ref)?.sourceIds || []) sourceIds.add(sourceId);
    }
    const sources = (pack.sources || []).filter(source => sourceIds.has(source.id));
    const next = lesson.activities[lesson.activities.findIndex(item => item.id === activity.id) + 1];
    const prediction = activity.kind === 'prediction';
    const attempts = record.attempts[activity.id] || [];
    const importedHistoryCount = attempts.filter(attempt => attempt.kind === 'imported' &&
        attempt.status === 'unverified').length;
    const currentHistoryCount = attempts.length - importedHistoryCount;
    const recoveryDisabled = !owned || running || recoveryBusy;
    const recoveryConflicts = recoveryPreview?.conflictActivityIds || [];
    const recoveryActivityLabel = activityId => {
        for (const item of pack.lessons) {
            const index = item.activities.findIndex(candidate => candidate.id === activityId);
            if (index !== -1) return `${localized(item.title)} · ${index + 1}. ${text[item.activities[index].kind]}`;
        }
        return activityId;
    };
    const resultAssistance = result?.attempt?.assistance || result?.assistance || {};
    const assisted = Boolean(resultAssistance.solutionRevealed || resultAssistance.hintIds?.length ||
        resultAssistance.workedExampleRevealed);
    return (
        <section className={styles.panel} aria-label={text.title} data-testid="bw-academy-panel"
            data-academy-lesson={lesson.id} data-academy-activity={activity.id}
            data-academy-assistance={assistance.solutionRevealed ? 'solution' : hintIds.length ? 'hint' :
                assistance.workedExampleRevealed ? 'example' : 'none'}>
            <header className={styles.header}>
                <h2>{text.title}</h2>
                <div className={styles.headerActions}>
                    <button type="button" aria-label={text.sources} title={text.sources}
                        aria-expanded={creditsOpen} aria-controls="bw-academy-sources"
                        data-testid="bw-academy-credits-toggle" onClick={() => setCreditsOpen(open => !open)}>©</button>
                    <button type="button" onClick={onClose} data-testid="bw-academy-close">{text.close}</button>
                </div>
            </header>
            {creditsOpen ? <div id="bw-academy-sources" className={styles.credits} data-testid="bw-academy-sources">
                {sources.map(source => (
                    <div key={source.id}>
                        <p><a href={source.sourceUrl} target="_blank" rel="noreferrer">{source.title}</a>
                            {` · ${[].concat(source.authors || []).join(', ')} · ${source.selectedLicenseExpression}`}</p>
                        {(source.noticeIds || []).map(id => (
                            <details key={id}>
                                <summary>{`${text.licenseText} · ${id}`}</summary>
                                <pre className={styles.license}>{pack.licenseTexts[id]}</pre>
                            </details>
                        ))}
                    </div>
                ))}
                {(pack.references || []).map(reference => {
                    const code = asset(reference.codeAssetId);
                    const referenceSources = (pack.sources || []).filter(source =>
                        [...(reference.sourceIds || []), ...(code?.sourceIds || [])].includes(source.id));
                    return <details key={reference.id} data-academy-reference={reference.id}>
                        <summary>{`${text.reference}: ${localized(reference.title)}`}</summary>
                        <p>{localized(reference.description)}</p>
                        <pre data-testid="bw-academy-reference-code">{academyDisplaySource(pack, code)}</pre>
                        {referenceSources.map(source => <div key={source.id}>
                            <a href={source.sourceUrl} target="_blank" rel="noreferrer">{source.title}</a>
                            {` · ${source.selectedLicenseExpression}`}
                            {source.noticeIds.map(id => <details key={id}>
                                <summary>{`${text.licenseText} · ${id}`}</summary>
                                <pre className={styles.license}>{pack.licenseTexts[id]}</pre>
                            </details>)}
                        </div>)}
                    </details>;
                })}
            </div> : null}
            <p className={styles.note}>{text.trial}</p>
            {!owned ? (
                <div className={styles.error} role="status" data-testid="bw-academy-detached">
                    <p>{text.detached}</p>
                    <button type="button" onClick={onResume}>{text.resume}</button>
                </div>
            ) : (
                <React.Fragment>
                    <div className={styles.controls}>
                        <label>{text.lesson}
                            <select value={lesson.id} onChange={event => onLesson(event.target.value)} data-testid="bw-academy-lesson">
                                {pack.lessons.map((item, index) => (
                                    <option key={item.id} value={item.id}>{`${index + 1}. ${localized(item.title)}`}</option>
                                ))}
                            </select>
                        </label>
                        <label>{text.activity}
                            <select value={activity.id} onChange={event => onActivity(event.target.value)} data-testid="bw-academy-activity">
                                {lesson.activities.map((item, index) => (
                                    <option key={item.id} value={item.id}>{`${index + 1}. ${text[item.kind]}`}</option>
                                ))}
                            </select>
                        </label>
                    </div>
                    <p>{localized(activity.prompt || activity.explanation)}</p>
                    {prediction ? (
                        <fieldset className={styles.choices}>
                            <legend className={styles.note}>{text.predictFirst}</legend>
                            {activity.choices.map(choice => (
                                <label key={choice.id}>
                                    <input type="radio" name={`academy-choice-${activity.id}`} value={choice.id}
                                        checked={choiceId === choice.id} onChange={() => onChoice(choice.id)} />
                                    <pre>{choice.stdout}</pre>
                                </label>
                            ))}
                        </fieldset>
                    ) : null}
                    <div className={styles.controls}>
                        {prediction ? <button type="button" className={styles.primary} disabled={!choiceId || running}
                            onClick={onPrediction} data-testid="bw-academy-predict">{text.predict}</button> : null}
                        {activity.kind === 'code' ? <button type="button" className={styles.primary} disabled={running}
                            onClick={onCheck} data-testid="bw-academy-check">{text.check}</button> : null}
                        <button type="button" onClick={onRun} disabled={running || (prediction && !result)}
                            data-testid="bw-academy-run">{text.run}</button>
                        {running ? <button type="button" onClick={onStop} data-testid="bw-academy-stop">{text.stop}</button> : null}
                        {next ? <button type="button" onClick={() => onActivity(next.id)}>{text.next}</button> : null}
                    </div>
                    {result ? (
                        <div className={styles.feedback} role="status" aria-live="polite" data-testid="bw-academy-result"
                            data-academy-status={result.status}>
                            <strong>{text[prediction && ['pass', 'fail'].includes(result.status)
                                ? `prediction${result.status === 'pass' ? 'Pass' : 'Fail'}` : result.status] || text.error}</strong>
                            {prediction && result.feedback ? <p>{localized(result.feedback)}</p> : null}
                            {result.status === 'fail' && !prediction ? (
                                <div className={styles.columns}>
                                    <div>{text.expected}<pre>{result.expected}</pre></div>
                                    <div>{text.observed}<pre>{result.observed}</pre></div>
                                </div>
                            ) : null}
                            <p className={styles.note} data-testid="bw-academy-result-assistance"
                                data-assisted={assisted ? 'true' : 'false'}>{assisted ? text.assisted : text.independent}</p>
                        </div>
                    ) : null}
                    <p className={styles.note}>{prediction ? text.predictionOnly : text.outputOnly}</p>
                    {activity.kind === 'code' ? (
                        <React.Fragment>
                            <div className={styles.controls}>
                                {nextHint ? <button type="button" onClick={() => onHint(nextHint.id)}
                                    data-testid="bw-academy-hint">{text.hint}</button> : null}
                                {!assistance.solutionRevealed ? <button type="button" onClick={onSolution}
                                    data-testid="bw-academy-solution">{text.solution}</button> : null}
                            </div>
                            {hints.filter(hint => hintIds.includes(hint.id)).map(hint => <p key={hint.id}>{localized(hint.text)}</p>)}
                            {assistance.solutionRevealed ? (
                                <div data-testid="bw-academy-revealed-solution">
                                    <p>{localized(activity.solutionFeedback)}</p>
                                    <pre>{academyDisplaySource(pack, asset(activity.solutionRef))}</pre>
                                </div>
                            ) : null}
                            <details>
                                <summary>{text.selfReview}</summary>
                                <ul>{(localized(activity.selfReview) || []).map(question => <li key={question}>{question}</li>)}</ul>
                            </details>
                        </React.Fragment>
                    ) : null}
                    <details>
                        <summary>{text.objectives}</summary>
                        <p>{localized(lesson.intro)}</p>
                        <ul>{(localized(lesson.objectives) || []).map(goal => <li key={goal}>{goal}</li>)}</ul>
                        {(lesson.supportCards || []).map(card => <p key={card.id}>{localized(card.text)}</p>)}
                    </details>
                    {currentHistoryCount ? <p className={styles.note}>{`${text.recent}: ${currentHistoryCount}`}
                        {record.historyOmitted?.[activity.id] ? ` · ${text.omitted}: ${record.historyOmitted[activity.id]}` : ''}</p> : null}
                    {importedHistoryCount ? <p className={styles.note} data-testid="bw-academy-imported-history">
                        {`${text.importedHistory}: ${importedHistoryCount}. ${text.importedHistoryHelp}`}</p> : null}
                </React.Fragment>
            )}
            <div className={styles.controls}>
                {owned ? <React.Fragment>
                    <button type="button" onClick={onExport} data-testid="bw-academy-export">{text.exportCode}</button>
                    <button type="button" onClick={onCopy} data-testid="bw-academy-copy">{text.copyCode}</button>
                    <button type="button" onClick={onReset}>{text.reset}</button>
                </React.Fragment> : null}
                <button type="button" onClick={onRecovery} data-testid="bw-academy-recovery">{text.recovery}</button>
            </div>
            <div className={styles.recoveryImport}>
                <label htmlFor="bw-academy-import-recovery">{text.restoreRecovery}</label>
                <input id="bw-academy-import-recovery" data-testid="bw-academy-import-recovery"
                    type="file" accept="application/json,.json" disabled={recoveryDisabled}
                    aria-describedby="bw-academy-recovery-help"
                    onChange={event => {
                        const file = event.currentTarget.files?.[0];
                        event.currentTarget.value = '';
                        if (file) onImportRecovery(file);
                    }} />
                <p id="bw-academy-recovery-help" className={styles.note}>{text.recoveryHelp}</p>
            </div>
            {recoveryBusy ? <p role="status" aria-live="polite" data-testid="bw-academy-recovery-busy">
                {text['recovery-reading']}</p> : null}
            {recoveryPreview ? (
                <section className={styles.recoveryPreview} aria-labelledby="bw-academy-recovery-preview-title"
                    aria-busy={Boolean(recoveryBusy)} data-testid="bw-academy-recovery-preview">
                    <h3 id="bw-academy-recovery-preview-title">{text.recoveryPreviewTitle}</h3>
                    <p>{text.recoveryPreviewHelp}</p>
                    <dl className={styles.recoverySummary}>
                        <dt>{text.recoveryDraftCount}</dt><dd>{recoveryPreview.draftCount || 0}</dd>
                        <dt>{text.recoveryHistoryCount}</dt><dd>{recoveryPreview.importedHistoryCount || 0}</dd>
                        {recoveryPreview.omittedHistoryCount ? <React.Fragment>
                            <dt>{text.recoveryOmittedCount}</dt><dd>{recoveryPreview.omittedHistoryCount}</dd>
                        </React.Fragment> : null}
                        {recoveryPreview.reportedOmittedHistoryCount ? <React.Fragment>
                            <dt>{text.recoveryPreviouslyOmittedCount}</dt><dd>{recoveryPreview.reportedOmittedHistoryCount}</dd>
                        </React.Fragment> : null}
                    </dl>
                    {recoveryConflicts.length ? (
                        <div className={styles.error} data-testid="bw-academy-recovery-conflicts">
                            <p>{text.recoveryConflicts}</p>
                            <ul>{recoveryConflicts.map(id => <li key={id}>{recoveryActivityLabel(id)}</li>)}</ul>
                        </div>
                    ) : <p className={styles.note}>{text.recoveryNoConflicts}</p>}
                    {recoveryPreview.transientDraftCount ? (
                        <p className={styles.error} data-testid="bw-academy-recovery-transient">
                            {`${text.recoveryTransientCount}: ${recoveryPreview.transientDraftCount}. ${text.recoveryTransientHelp}`}
                        </p>
                    ) : null}
                    <p className={styles.note}>{text.recoveryBackupHelp}</p>
                    <div className={styles.controls}>
                        <button type="button" onClick={onRecovery} disabled={recoveryBusy}
                            data-testid="bw-academy-recovery-backup">{text.recoveryBackup}</button>
                        <button type="button" className={styles.primary} onClick={onApplyRecovery}
                            disabled={recoveryDisabled} data-testid="bw-academy-recovery-apply">
                            {recoveryConflicts.length ? text.recoveryReplace : text.recoveryApply}</button>
                        <button type="button" onClick={onCancelRecovery} disabled={recoveryBusy}
                            data-testid="bw-academy-recovery-cancel">{text.recoveryCancel}</button>
                    </div>
                </section>
            ) : null}
            <p className={styles.note} role="status" data-testid="bw-academy-save" data-save-status={saveStatus}>
                {saveError ? text.storageError : text[saveStatus] || text.unsaved}
                {saveError ? ` ${text[saveError] || ''}` : ''}
            </p>
            {unsavedDrafts ? <p className={styles.error} role="status" data-testid="bw-academy-transient-drafts">
                {text.draftLimit}</p> : null}
            {notice ? <p role="status">{text[notice] || notice}</p> : null}
        </section>
    );
};

AcademyPanel.propTypes = {
    pack: PropTypes.shape({}).isRequired, lesson: PropTypes.shape({}).isRequired,
    activity: PropTypes.shape({}).isRequired, record: PropTypes.shape({}).isRequired,
    locale: PropTypes.string, result: PropTypes.shape({}), choiceId: PropTypes.string,
    running: PropTypes.bool, owned: PropTypes.bool, unsavedDrafts: PropTypes.number,
    saveStatus: PropTypes.string, saveError: PropTypes.string,
    notice: PropTypes.string, onLesson: PropTypes.func.isRequired, onActivity: PropTypes.func.isRequired,
    onChoice: PropTypes.func.isRequired, onPrediction: PropTypes.func.isRequired, onRun: PropTypes.func.isRequired,
    onCheck: PropTypes.func.isRequired, onStop: PropTypes.func.isRequired, onHint: PropTypes.func.isRequired,
    onSolution: PropTypes.func.isRequired, onClose: PropTypes.func.isRequired, onResume: PropTypes.func.isRequired,
    onReset: PropTypes.func.isRequired, onExport: PropTypes.func.isRequired, onCopy: PropTypes.func.isRequired,
    onRecovery: PropTypes.func.isRequired, recoveryBusy: PropTypes.bool,
    recoveryPreview: PropTypes.shape({
        draftCount: PropTypes.number, conflictActivityIds: PropTypes.arrayOf(PropTypes.string),
        importedHistoryCount: PropTypes.number, omittedHistoryCount: PropTypes.number,
        reportedOmittedHistoryCount: PropTypes.number, transientDraftCount: PropTypes.number,
        selection: PropTypes.shape({lessonId: PropTypes.string, activityId: PropTypes.string})
    }),
    onImportRecovery: PropTypes.func.isRequired, onApplyRecovery: PropTypes.func.isRequired,
    onCancelRecovery: PropTypes.func.isRequired
};

export default AcademyPanel;
