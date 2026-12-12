// SPDX-License-Identifier: BSD-3-Clause
// These records outlive a single launch. Movement, pending input, game
// physics and open menus belong to a paused machine checkpoint instead.
const flag = [-1, 0];
const score = [0, 0x7fffffff];
const vector = (length, type) => ({shape: [length], type});

// The editor stores the walls in a fixed [x,y] array. Inactive cells can
// contain remnants of a larger maze. Only the active border is significant.
const validMaze = data => {
    const wide = data['mazeWide%'];
    const width = wide ? 30 : 15, height = wide ? 20 : 9;
    const at = (x, y) => data['maze%'][x * 22 + y];
    const point = key => [data['maze' + key + 'X%'], data['maze' + key + 'Y%']];
    const start = point('Start'), end = point('End');
    if ([start, end, point('Cursor')].some(([x, y]) => x > width || y > height) ||
        at(...start) || at(...end) || (start[0] === end[0] && start[1] === end[1])) return false;
    for (let x = 0; x <= width + 1; x++) if (!at(x, 0) || !at(x, height + 1)) return false;
    for (let y = 0; y <= height + 1; y++) if (!at(0, y) || !at(width + 1, y)) return false;
    const rule = data['robotRule$'];
    return (rule === 'BEST' || [...rule].sort().join('') === 'BFLR') &&
        (wide ? data['mazePreset%'] >= 10 : data['mazePreset%'] <= 7);
};

const farewell = words => !words.includes('"') && !/[^ -~À-ÿ]/.test(words);

export default {
    gomoku: {
        after: 'PROCsetup',
        fields: {
            'skill%': [1, 3], 'palette%': [0, 2], 'dot%': [0, 2], 'ring%': [0, 2],
            'results%': vector(4, score), 'solved%': vector(7, flag), 'completed%': [0, 6]
        },
        valid: data => data['dot%'] !== data['ring%'] && !data['solved%'][0] && !data['results%'][0] &&
            data['completed%'] === data['solved%'].filter(Boolean).length
    },
    bugzap: {
        after: 'PROCsetup',
        fields: {
            'difficulty%': [1, 3], 'best%': score, 'record%': vector(4, score),
            'recordHits%': vector(4, [0, 10]), 'stormBest%': vector(4, score),
            'relayBest%': score, 'relayGuide%': vector(7, [-1, 90]),
            'historyCount%': [0, 1000000000], 'historyRun%': [0, 1000000000],
            'tryRun%': vector(24, score), 'tryMode%': vector(24, [0, 2]), 'tryLevel%': vector(24, [0, 3]),
            'tryNumber%': vector(24, score), 'tryRound%': vector(24, score), 'tryResult%': vector(24, [0, 2]),
            'tryDrop%': vector(24, score), 'tryRunBonus%': vector(24, score), 'tryDodge%': vector(24, score),
            'tryTotal%': vector(24, score)
        }
    },
    marslander: {
        after: 'PROCsetup',
        fields: {
            'best%': score, 'historyCount%': [0, 1000000000], 'historyRun%': [0, 1000000000],
            'flightRun%': vector(12, score), 'flightSite%': vector(12, [0, 4]),
            'flightCourse%': vector(12, [0, 3]), 'flightStatus%': vector(12, [0, 3]),
            'flightPractice%': vector(12, flag), 'flightDown': vector(12, [-2000, 2000, 1000000]),
            'flightDrift': vector(12, [-2000, 2000, 1000000]), 'flightTilt': vector(12, [-65, 65]),
            'flightFuel': vector(12, [0, 100, 1000000]), 'flightGain': vector(12, [0, 100, 1000000]),
            'flightGross%': vector(12, score), 'flightRange': vector(12, [-1, 1280, 1000000]),
            'flightMin': vector(12, [0, 1280]), 'flightAward%': vector(12, score),
            'flightTotal%': vector(12, score), 'flightReason$': vector(12, 40)
        }
    },
    rivergame: {
        after: 'PROCriverReset',
        fields: {
            'learn%': vector(8, [0, 9999]), 'riverPuzzle%': [1, 6],
            'riverStart%': [0, 15], 'riverGoal%': [0, 15], 'riverRules%': [0, 7]
        },
        valid: data => data['learn%'][7] <= 31 && data['learn%'][1] <= data['learn%'][0] &&
            data['learn%'][4] <= data['learn%'][5],
        // Recheck the custom challenge in the original designer. A draft
        // that fails its safety or route check stays in the editor.
        restored: 'IF riverPuzzle%=6 THEN PROCriverDesign:PROCriverDesignKey(" ") ELSE PROCriverPuzzle(riverPuzzle%)'
    },
    message: {
        after: 'PROCdeckReset',
        fields: {'deckDone%': [0, 31], 'deckTask%': [0, 4]}
    },
    greeter: {
        after: 'PROCgreeterInit',
        // The visitor book explicitly promises session-only entries.
        // Keep aggregate learning counts without names, moods or replies.
        fields: {'learn%': vector(8, [0, 9999]), 'greeterStreak%': [0, 9999], 'greeterTurn%': [0, 59]},
        valid: data => data['greeterStreak%'] <= data['learn%'][6]
    },
    biorhythms: {
        // Choose the same graph view after the next pair of dates. Dates
        // are local to this run and the leap-day example remains available.
        adapt: text => text.replace('dateFocus%=0:dateSpan%=15:dateReveal%=FALSE', 'dateReveal%=FALSE')
            .replace('demo%=TRUE:quit%=FALSE', 'demo%=TRUE:quit%=FALSE:dateFocus%=0:dateSpan%=15'),
        after: 'demo%=TRUE:quit%=FALSE:dateFocus%=0:dateSpan%=15',
        fields: {'dateFocus%': [0, 3], 'dateSpan%': [7, 30]},
        valid: data => [7, 15, 30].includes(data['dateSpan%'])
    },
    island: {
        after: 'PROCislandScene',
        fields: {
            'sailBest%': vector(4, [0, 200]), 'sailLevel%': [1, 3],
            'waveTask%': [0, 3], 'waveHeight%': [0, 96], 'waveLength%': [160, 960],
            'wavePeriod%': [80, 640], 'islandWind%': flag, 'islandBoatVisible%': flag, 'islandHold%': [0, 3]
        },
        valid: data => !(data['waveHeight%'] % 12 || data['waveLength%'] % 80 || data['wavePeriod%'] % 40),
        restored: 'PROCsailReset(sailLevel%)'
    },
    planets: {
        after: 'PROCplanetsInit',
        fields: {
            'planetTarget%': [1, 4], 'planetSlant%': [0, 4], 'planetView%': [0, 1],
            'planetSpeedScale%': [1, 4], 'planetTilt%': [0, 40], 'planetGuide%': flag,
            'planetE%': vector(5, [0, 5]), 'planetTick%': [0, 4799], 'planetPaused%': flag
        },
        valid: data => data['planetTilt%'] % 5 === 0
    },
    solver: {
        after: 'PROCmazeInit',
        fields: {
            'mazeWide%': flag, 'mazePreset%': [1, 13],
            'mazeStartX%': [1, 30], 'mazeStartY%': [1, 20],
            'mazeEndX%': [1, 30], 'mazeEndY%': [1, 20],
            'mazeCursorX%': [1, 30], 'mazeCursorY%': [1, 20],
            'maze%': {shape: [32, 22], type: [0, 1]}, 'robotRule$': 4, 'walkPrevious$': 121
        },
        valid: validMaze,
        // Rebuild derived display and queue dimensions for a large maze.
        // PROCmazeInit already established those for a small board.
        restored: 'IF mazeWide% THEN mazeWidth%=30:mazeHeight%=20:mazeCell%=32:mazeLeft%=128:' +
            'mazeStride%=32:mazeCapacity%=704:mazeHalf%=16:mazeUnit%=1:PROCmazeForget'
    },
    bye: {
        adapt: text => text.replace('byeQuit%=FALSE:byeUndo%=FALSE',
            'byeQuit%=FALSE:byeUndo%=FALSE:byeOld$="":byeOldCount%=0:byeOldPitch%=0:byeOldInk%=0'),
        after: 'PROCbyeReset',
        fields: {
            'byeWords$': 22, 'byeCount%': [1, 6], 'byePitch%': [53, 129], 'byeInk%': [1, 3],
            'byeUndo%': flag, 'byeOld$': 22, 'byeOldCount%': [0, 6], 'byeOldPitch%': [0, 129], 'byeOldInk%': [0, 3]
        },
        valid: data => data['byeWords$'] !== '' && farewell(data['byeWords$']) && farewell(data['byeOld$']) &&
            (!data['byeUndo%'] || (data['byeOld$'] !== '' && data['byeOldCount%'] > 0 &&
                data['byeOldPitch%'] >= 53 && data['byeOldInk%'] > 0))
    }
};
