// SPDX-License-Identifier: BSD-3-Clause
// Keep panel-owned cleanup and the runner's scheduled step path intact.
export const createCodeDebugAdapter = ({runner, route = null, target, onStop, beforeCommand = () => {}}) => ({
    target,
    route,
    controls: {pause: true, continue: true, stop: true},
    read: () => runner.state(),
    execute (command) {
        beforeCommand();
        if (command === 'pause') return runner.pause();
        if (command === 'continue') return runner.resume();
        if (command === 'stop') return onStop();
        // stepOver/stepOut bypass the runner's scheduling. All granularities
        // use step(kind); the bridge has already checked the live capabilities.
        if (command.startsWith('step:')) return runner.step(command.slice(5));
        return {accepted: false, code: 'unknown-command'};
    },
    inspect () {
        return {registers: runner.inspect()?.regs || null, variables: runner.variables()};
    }
});
