# Read lane claims without reading evidence directories

Owner: CrispBASIC integration lane. Base:
`b2458db4038c7a07e6857d832bffcc5f49fa4e8a`.

The board prerequisite's hosted unit shard 4 failed while the shared lane
reader tried to read an evidence directory as a claim. The reader now examines
regular files directly under `lanes/`, ignores evidence directories, and
refuses nonregular root entries. Every regular claim still receives the
existing name, calendar-date, content and local-path checks. Nested files keep
their ordinary Build triggers.

Three existing Markdown records move to dated claim filenames. The raw PR
#1868 driver TAP moves under the existing browser-profile evidence directory.
All four moves preserve the complete original file bytes, Git blob identities,
source references and historical outcomes. No recorded measurement is updated.

Scope: `scripts/lib/lanes.mjs`, `test/lanes-claims.test.mjs`, those four paths,
this claim and its bounded qualification receipt. The compiler composition has
one additional claim-only rename, owned by the composing agent.

Local qualification passed all 20 claim/trigger checks and all 65 supplier
policy checks, with zero failures or skips. The regressions cover ordinary and
Markdown-shaped evidence directories; malformed root filenames, dates, empty
claims and local paths; symlinked claims; and nested code/evidence Build
triggers. The [receipt](../docs/receipts/crispbasic-lanes-evidence-layout-20261128.json)
retains source identities, byte-preserving move hashes and complete local logs.

The owning agent will compose this repair into the prerequisite and compiler
lanes. Hosted qualification remains required for those final composed heads.
