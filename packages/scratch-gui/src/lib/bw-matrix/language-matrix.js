import {ACK_BASIC_PROFILE, codeLanguageRoutes, codeProfileLanguages, codeProfileMatrixMachines} from './code-languages.js';

const outputKinds = new Set(['export', 'artifact', 'build']);
const searchText = value => String(value ?? '').normalize('NFKD').replace(/\p{M}/gu, '')
    .toLowerCase().replace(/ß/g, 'ss').replace(/[-_:/]+/g, ' ');

export const matrixMachineFilter = (machines, selected, current) => {
    const wanted = selected ?? (current || 'stage');
    return wanted && machines.some(machine => machine.id === wanted) ? wanted : '';
};

export const languageMatrix = (environment, stageLabel) => {
    const machines = codeProfileMatrixMachines(environment).map(machine => ({
        id: machine.id || 'stage', label: machine.id ? machine.label : stageLabel,
        device: machine.id
    }));
    const languages = codeProfileLanguages.filter(language => language.id !== ACK_BASIC_PROFILE);
    const rows = machines.flatMap(machine => languages.map(language => ({
        machine, language,
        routes: codeLanguageRoutes(language.id, machine.device, environment).map(route => ({
            ...route, available: route.available !== false,
            runnable: route.runnable !== false && !outputKinds.has(route.kind)
        }))
    })));
    return {machines, languages, rows};
};

const matchesStatus = (route, status) => {
    if (status === 'run') return route.available && route.runnable;
    if (status === 'output') return route.available && !route.runnable;
    if (status === 'unavailable') return !route.available;
    return true;
};

export const filterLanguageMatrix = (rows, {machine, language, status, query}, kindLabels) => {
    const terms = searchText(query).trim().split(/\s+/).filter(Boolean);
    const matchesSearch = fields => {
        if (!terms.length) return true;
        const haystack = fields.map(searchText).join(' ');
        return terms.every(term => haystack.includes(term));
    };
    return rows.flatMap(row => {
        if ((machine && row.machine.id !== machine) || (language && row.language.id !== language)) return [];
        const metadata = [row.machine.id, row.machine.label, row.language.id, row.language.label];
        const routes = row.routes.filter(route => matchesStatus(route, status) &&
            matchesSearch([...metadata, route.id, route.label, kindLabels[route.kind], route.requirement]));
        if (routes.length) return [{...row, routes}];
        if (status === 'all' && !row.routes.length && matchesSearch(metadata)) return [row];
        return [];
    });
};

export const exportLanguageMatrix = (rows, filters, environment) => ({
    schema: 1, filters, environment,
    pairs: rows.map(({machine, language, routes}) => ({
        machine: {id: machine.id, label: machine.label},
        language,
        profiles: routes.map(({id, label, kind, available, runnable, requirement}) => ({
            id, label, kind, available, runnable, ...(requirement && {requirement})
        }))
    }))
});
