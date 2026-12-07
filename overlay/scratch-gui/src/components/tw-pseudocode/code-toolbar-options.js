// The overflow and toolbar use the same enabled actions. Their labels never
// determine availability or the remembered selection.
export function collectCodeToolbarActions (tree) {
    const result = {run: [], download: [], stop: []};
    const text = entry => Array.isArray(entry) ? entry.map(text).join('') :
        typeof entry === 'string' ? entry : entry?.props ? text(entry.props.children) : '';
    const visit = entry => {
        if (Array.isArray(entry)) {
            entry.forEach(visit);
            return;
        }
        const props = entry?.props;
        if (!props) return;
        const actions = result[props['data-code-action']];
        if (actions && typeof props.onClick === 'function') {
            const label = (props['aria-label'] || text(props.children)).trim().replace(/^[▶↓⬇]\s*/, '');
            const testId = props['data-testid']?.replace(/-menu$/, '');
            const id = testId || props['data-code-action-id'] || entry.key;
            if (id && !actions.some(action => action.id === id)) {
                actions.push({id, testId, label, action: props.onClick, disabled: Boolean(props.disabled),
                    selectableWhileDisabled: props['data-code-action-selectable-while-disabled'] === true,
                    explicit: props['data-code-explicit-run'] === true});
            }
        }
        visit(props.children);
    };
    visit(tree);
    return result;
}

/** Resolve an action once for Profiles, the split toolbar and the green flag. */
export const selectCodeAction = (options, preferred) =>
    options.find(option => option.id === preferred) || options[0];

export function runCodeActionFromFlag (choice, event, {busy, running, onResolve} = {}) {
    if (!choice) return false;
    event.preventDefault();
    onResolve?.(choice);
    if (!choice.disabled && !choice.explicit && !busy && !running) choice.action(event);
    return true;
}
