// SPDX-License-Identifier: BSD-3-Clause
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import test from 'node:test';

const boards = ['AVR_BOARD', 'CALLIOPE', 'ESP8266', 'KIM1', 'MICROBIT', 'PYBADGE'];
const bundleSteps = {
    build: 'Build the editor',
    mobile: 'Build web bundle (vendor + integrate + webpack)',
    release: 'Build web bundle (vendor + integrate + webpack)'
};
const releaseWorkflows = ['mobile', 'release'];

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

for (const workflow of releaseWorkflows) {
    test(`${workflow} packages the pinned interpreter before uploading the shared web bundle`, () => {
        const source = readFileSync(new URL(`../.github/workflows/${workflow}.yml`, import.meta.url), 'utf8');
        const job = source.split(/^  build-web:\n/m)[1].split(/^  \S/m)[0];
        const steps = job.split(/^      - /m);
        const setup = steps.findIndex(step => step.includes('bash scripts/setup-crispbasic-emsdk.sh'));
        const bundle = steps.findIndex(step => step.startsWith(`name: ${bundleSteps[workflow]}\n`));
        const upload = steps.findIndex(step => step.includes('actions/upload-artifact@') &&
            step.includes('name: web-build') && step.includes('path: packages/scratch-gui/build'));
        assert.ok(setup >= 0 && setup < bundle && bundle < upload);
        assert.match(steps[setup], />> "\$GITHUB_ENV"/);
        assert.match(steps[bundle], /^          BW_RELEASE_CRISPBASIC: 1$/m);
    });
}

test('release packaging verifies both payloads in the emitted frontend', () => {
    const source = readFileSync(new URL('../scripts/vercel-build.sh', import.meta.url), 'utf8');
    const emitted = source.slice(source.indexOf('npm run build\n'));
    assert.match(emitted, /packageCrispBasic\(\{destination: "packages\/scratch-gui\/build\/static\/crispbasic", check: true\}\)/);
    assert.match(emitted, /package-crispbasic-compiler\.mjs --check --destination packages\/scratch-gui\/build\/static\/crispbasic-compiler/);
});
