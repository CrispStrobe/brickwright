// SPDX-License-Identifier: BSD-3-Clause
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import test from 'node:test';

const boards = ['AVR_BOARD', 'CALLIOPE', 'ESP8266', 'MICROBIT', 'PYBADGE'];
const bundleSteps = {
    build: 'Build the editor',
    mobile: 'Build web bundle (vendor + integrate + webpack)',
    release: 'Build web bundle (vendor + integrate + webpack)'
};

for (const [workflow, nameOfStep] of Object.entries(bundleSteps)) {
    test(`${workflow} passes configured board compilers to the GUI build`, () => {
        const source = readFileSync(new URL(`../.github/workflows/${workflow}.yml`, import.meta.url), 'utf8');
        const build = source.split(/^      - /m).find(step => step.startsWith(`name: ${nameOfStep}\n`));
        assert.match(build || '', /^        run: .*\b(?:vercel-build\.sh|npm run build)\b/m);
        const environment = build?.match(/^        env:\n((?: {10}[^\n]+\n)+)/m)?.[1];
        assert.ok(environment, 'GUI build has an environment mapping');
        for (const board of boards) {
            const name = `BW_CRISPBASIC_${board}_ENDPOINT`;
            assert.ok(environment.includes('          ' + name + ': ${{ vars.' + name + ' }}\n'), name);
        }
    });
}
