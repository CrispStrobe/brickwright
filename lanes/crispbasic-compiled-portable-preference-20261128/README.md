# Compile BASIC with preference-only portable generation

This normal merge combines compiler/browser repair
`f65dc5e4c959e02ce587333ec9523a27ad347746` with board preference correction
`a0252e19044eb7e35fd89f65e0900483de9348a7` without source conflicts. It also
retains PR #1868's reviewed ancestry through the board repair.

The same actual public checkbox preserves authored and projected BASIC until
explicit **From blocks**. The compiled profile, authored-source ownership,
on-demand compiler loading, C projection and firmware handoff remain intact.
There is no diff in `packages/crisp-basic` or `crispbasic-compiler.lock.json`
relative to the compiler parent.

Executed combined validation: **186 tests passed, zero failed or skipped**.
`node.tap` records the eight suites listed in the board preference repair plus
`test/crispbasic-compiler.test.mjs`. The actual complete JSX and generated
browser qualification shell parsed through locked Babel; overlay and checked-in
GUI source are byte-identical.

The preceding exact compiler parent f65 also completed its real WASM/Chromium
job successfully: [run 46194161925, job 141131544116](https://github.com/CrispStrobe/brickwright/actions/runs/46194161925/job/141131544116),
with **16/16 browser scenarios passed**, including successful Compile BASIC and
source refusal. `parent-hosted-browser.log` retains the corresponding actual log.
This is explicitly evidence for the parent revision, not the preference repair.

The two original complete-production source-preservation assertions and every
other production scenario remain unchanged. The final composed source still
requires its own successful hosted production job; no queued, skipped or prior
revision result is treated as that pass.
