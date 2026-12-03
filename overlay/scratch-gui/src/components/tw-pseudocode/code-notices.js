/**
 * A conversion publishes a report independently of its short status. Keep
 * both, plus earlier notices, until dismissed. Busy progress lives in the
 * operation's controls and does not add a history entry.
 */
export const collectCodeNotices = (state, visible) => {
    const status = state.busy && state.status !== state.noticedStatus ? '' : state.status;
    const report = state.conversionReport;
    const warning = (state.basicWarnings || []).join('\n');
    const read = visible && state.showInfo;
    if (status === state.noticedStatus && report === state.noticedReport &&
        warning === (state.noticedBasicWarning || '') &&
        (!read || !state.codeNotices.some(notice => notice.unread))) return null;

    let id = state.codeNoticeId;
    const notices = read ? state.codeNotices.map(notice => ({...notice, unread: false})) : state.codeNotices.slice();
    const merged = Boolean(status && state.emptyTabOffer && report && !report.preserved);
    // noticedStatus suppresses unchanged renders. A new operation may repeat a
    // historical result and must publish it ahead of an intervening error.
    if (status && status !== state.noticedStatus && !merged) {
        notices.unshift({id: ++id, status, offer: state.emptyTabOffer, unread: !read});
    }
    if (warning && warning !== state.noticedBasicWarning) {
        notices.unshift({id: ++id, warning, unread: !read});
    }
    if (report && report !== state.noticedReport &&
        !notices.some(notice => notice.report && JSON.stringify(notice.report) === JSON.stringify(report))) {
        notices.unshift({id: ++id, report, ...(merged && {status, offer: state.emptyTabOffer}), unread: !read});
    }
    return {codeNotices: notices.slice(0, 100), codeNoticeId: id, noticedStatus: status, noticedReport: report, noticedBasicWarning: warning};
};
