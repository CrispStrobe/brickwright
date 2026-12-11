// SPDX-License-Identifier: BSD-3-Clause
import React from 'react';
import PropTypes from 'prop-types';

const LABELS = {
    en: {
        problems: 'Problems', error: 'Error', warning: 'Warning', info: 'Information', hint: 'Hint',
        errors: count => `${count} ${count === 1 ? 'error' : 'errors'}`,
        warnings: count => `${count} ${count === 1 ? 'warning' : 'warnings'}`,
        other: count => `${count} ${count === 1 ? 'note' : 'notes'}`,
        line: 'Line', column: 'column', generated: 'Generated source', build: 'Build',
        producers: {
            'python-to-blocks': 'Python → Blocks conversion',
            'pseudocode-to-blocks': 'Pseudocode → Blocks conversion',
            'crispbasic-compiler': 'CrispBASIC compiler',
            'generated-c': 'Generated C build',
            'to-blocks': 'Conversion to Blocks'
        }
    },
    de: {
        problems: 'Probleme', error: 'Fehler', warning: 'Warnung', info: 'Information', hint: 'Hinweis',
        errors: count => `${count} Fehler`,
        warnings: count => `${count} ${count === 1 ? 'Warnung' : 'Warnungen'}`,
        other: count => `${count} ${count === 1 ? 'Hinweis' : 'Hinweise'}`,
        line: 'Zeile', column: 'Spalte', generated: 'Erzeugter Quelltext', build: 'Erstellen',
        producers: {
            'python-to-blocks': 'Python → Blöcke: Umwandlung',
            'pseudocode-to-blocks': 'Pseudocode → Blöcke: Umwandlung',
            'crispbasic-compiler': 'CrispBASIC-Compiler',
            'generated-c': 'Erstellen des erzeugten C-Codes',
            'to-blocks': 'Umwandlung in Blöcke'
        }
    }
};

const STYLE = `
    .bw-code-problems {flex:0 0 auto; min-width:0; margin-top:5px; border:1px solid rgba(127,140,141,.45);
        border-radius:6px; color:inherit; font-size:12px; overflow:hidden}
    .bw-code-problems h3 {margin:0; font:inherit}
    .bw-code-problems-toggle {display:flex; align-items:center; gap:6px; width:100%; min-height:30px;
        padding:5px 8px; border:0; background:rgba(127,140,141,.08); color:inherit; font:inherit;
        text-align:left; cursor:pointer}
    .bw-code-problems-toggle strong {font-weight:600}
    .bw-code-problems-count {font-size:11px}
    .bw-code-problems-list {list-style:none; margin:0; padding:0; max-height:min(28vh,180px); overflow:auto}
    .bw-code-problems-list[hidden] {display:none}
    .bw-code-problems-list li + li {border-top:1px solid rgba(127,140,141,.25)}
    .bw-code-problem {display:block; box-sizing:border-box; width:100%; padding:6px 9px;
        border:0; background:transparent; color:inherit; text-align:left; font:inherit; line-height:1.4;
        white-space:normal; overflow-wrap:anywhere}
    button.bw-code-problem {cursor:pointer}
    button.bw-code-problem:hover {background:rgba(127,140,141,.12)}
    .bw-code-problems button:focus-visible {outline:2px solid #4c97ff; outline-offset:-2px}
    .bw-code-problem-severity {font-weight:600}
    .bw-code-problem[data-severity="error"] {border-inline-start:3px solid #dc2626}
    .bw-code-problem[data-severity="warning"] {border-inline-start:3px solid #d97706}
    .bw-code-problem[data-severity="info"], .bw-code-problem[data-severity="hint"] {border-inline-start:3px solid #4c97ff}
    .bw-code-problem-meta {display:block; margin-top:2px; font-size:11px; opacity:.8}
`;

let nextListId = 0;
const hasRange = problem => Number.isSafeInteger(problem.from) && Number.isSafeInteger(problem.to) &&
    problem.from >= 0 && problem.to >= problem.from;
const severityOf = problem => ['error', 'warning', 'info', 'hint'].includes(problem.severity) ? problem.severity : 'error';

/** A source-owned result list. Only validated editor ranges are navigation buttons. */
class CodeIdeProblems extends React.Component {
    constructor (props) {
        super(props);
        this.state = {open: true};
        this._listId = `bw-code-problems-list-${++nextListId}`;
    }

    componentDidUpdate (previous) {
        const fresh = this.props.batchId !== undefined
            ? this.props.batchId !== previous.batchId : this.props.problems !== previous.problems;
        if (this.props.problems?.length && (fresh || !previous.problems?.length) && !this.state.open) {
            this.setState({open: true});
        }
    }

    render () {
        const {problems = [], locale, onSelect} = this.props;
        if (!problems.length) return null;
        const t = LABELS[/^de/i.test(locale || '') ? 'de' : 'en'];
        const errors = problems.filter(problem => severityOf(problem) === 'error').length;
        const warnings = problems.filter(problem => severityOf(problem) === 'warning').length;
        const other = problems.length - errors - warnings;
        const summary = [errors && t.errors(errors), warnings && t.warnings(warnings), other && t.other(other)]
            .filter(Boolean).join(' · ');
        return <section className="bw-code-problems" data-testid="bw-code-problems" aria-label={t.problems}>
            <style>{STYLE}</style>
            <h3><button type="button" className="bw-code-problems-toggle" data-testid="bw-code-problems-toggle"
                aria-expanded={this.state.open} aria-controls={this._listId}
                onClick={() => this.setState(state => ({open: !state.open}))}>
                <span aria-hidden="true">{this.state.open ? '▾' : '▸'}</span>
                <strong>{t.problems}</strong>
                <span className="bw-code-problems-count" role="status" aria-live="polite" aria-atomic="true">{summary}</span>
            </button></h3>
            <ul id={this._listId} className="bw-code-problems-list" hidden={!this.state.open}>
                {problems.map((problem, index) => {
                    const severity = severityOf(problem);
                    const location = Number.isSafeInteger(problem.line) && problem.line >= 1 ?
                        `${t.line} ${problem.line}${Number.isSafeInteger(problem.column) && problem.column >= 1
                            ? `, ${t.column} ${problem.column}` : ''}` : '';
                    const meta = [t.producers[problem.producer] || t.build,
                        problem.sourceKind === 'generated' && t.generated, problem.filename, location, problem.code]
                        .filter(Boolean).join(' · ');
                    const content = <>
                        <span className="bw-code-problem-severity">{t[severity]}: </span>{problem.message}
                        {meta && <span className="bw-code-problem-meta">{meta}</span>}
                    </>;
                    return <li key={problem.id || index} data-problem-id={problem.id}>
                        {hasRange(problem) && typeof onSelect === 'function' ?
                            <button type="button" className="bw-code-problem" data-severity={severity}
                                data-testid="bw-code-problem-link" onClick={() => onSelect(problem)}>{content}</button> :
                            <div className="bw-code-problem" data-severity={severity}
                                data-testid="bw-code-problem-message">{content}</div>}
                    </li>;
                })}
            </ul>
        </section>;
    }
}

CodeIdeProblems.propTypes = {
    problems: PropTypes.arrayOf(PropTypes.object),
    locale: PropTypes.string,
    onSelect: PropTypes.func,
    batchId: PropTypes.oneOfType([PropTypes.string, PropTypes.number])
};

export default CodeIdeProblems;
