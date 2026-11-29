# Brickwright Academy trial content

The first trial contains three original English/German lessons. Original
lesson prose, prompts, feedback and support cards are licensed under
**CC BY 4.0**, attributed to Brickwright contributors. Original program
files use the repository's **BSD-3-Clause** grant and exact copyright
notice. These declarations implement the policy selected by the merged
Academy implementation claim; they do not relicense third-party material.

`source-registry.json` records component-specific grants and evidence.
License texts are available locally in `licenses/`. Each Python file
retains its applicable notice in comments, including direct copies.
English and German adaptations keep the same origin metadata. Source
approval is independent of technical, translation and learner review.

One optional reference uses only three code lines from the official Python
3.13.0 documentation at commit
`60403a5409ff2c3f3b07dd2ca91a7a3e096839c7`. It selects the documentation-code
**0BSD** option from the upstream `PSF-2.0 OR 0BSD` grant. The original
licensing evidence and a code-only receipt are in `sources/evidence/`.
Interactive prompts were removed and the final expression was wrapped in
`print()`. Surrounding tutorial prose and other assets are excluded. The
reference is separate from the original lesson count and prerequisites.

Run `node scripts/gen-academy-pack.mjs` from the repository root to validate
and generate the pack and its tracked GUI mirror. Use `--check` to check
reproducibility without writing. The generator reads only explicit local
paths, verifies notice/evidence hashes, and refuses a referenced candidate
source, missing provenance, invalid references or unsupported structure.
It never fetches or executes content. Generated data is not an independent
authoring source; change the manifests or program files and regenerate.

## Use the trial

Open **Settings → Lessons → Academy Python trial**. The trial opens in the
existing Code workspace and asks before replacing a nonempty Code document.
Closing Academy restores that prior document while Academy still owns the
editor. Loading a different project or source ends that ownership; closing
the panel must not overwrite the newer work. This also holds when a project
is accepted but its final save fails: the Academy draft remains recoverable,
and the retired source cannot become the replacement project's autosave.

The three canonical lessons cover output, expressions and assignment. Each
has a prediction, a worked example, a modification task and an independent
task: 12 activities, including six code tasks. English and German share the
same lesson/activity IDs, program assets and expected output. The 23 original
program files include starters, reference solutions, alternate solutions and
plausible wrong controls; they are not 23 separate lessons or exercises.

**Run** executes the current source. **Check output** also records the exact
source/revision, lesson/assessment/translation versions, pack digest,
runtime/grader identity and assistance visible before the attempt. Matching
stdout is evidence of this program's behavior. It does not prove the use of a
particular construct or mastery of a concept. Prediction results and the
self-review questions supply separate evidence. Equivalent programs may
pass. Spaces and line endings matter; only CRLF is normalized to LF.

## Drafts and recovery

Academy progress uses its own versioned local record. It does not migrate
legacy guided-lesson progress or replace the ordinary Code autosave. The UI
reports whether the current record has completed a local save. Saves use
Web Locks and revision comparison; a conflicting tab or unavailable storage
must leave the unsaved draft available for recovery instead of claiming a
save. Editing is debounced, and an unload warning does not guarantee recovery
from a browser crash or storage deletion.

Download code with notices, copy code with notices, and ordinary Code Save
retain the admitted source notices independently of editable comments.
Progress recovery JSON includes drafts, attempts, assistance and full source
attribution. A recovery download is an inspectable backup; importing that
backup through the UI is not part of this trial. Oversized drafts remain in
memory with a persistent warning and can be downloaded before leaving.
The local history retains the last 30 attempts per activity and reports how
many older entries were omitted. Reset affects only the selected activity.

## Qualification boundary

The bounded runtime is **Skulpt 1.2.0**, using the existing owned Python
worker and only stdout activities. Runtime descriptors are admitted against
that exact implemented route. License approval does not qualify execution,
and the authored manifest keeps `trial-pending`; execution receipts establish
only their stated browser/build scope.

`scripts/verify-academy-browser.mjs` runs the assembled UI, all 21 distinct
prediction/reference/alternate/wrong execution fixtures, German tasks,
save/reopen/reload, assistance, downloads, Stop/rerun and legacy lesson access.
Its receipt includes source digests, observed output and actual worker
creation. The ordinary PR build calls the same proof with `--built-app`, using
the completed production build and a confined local HTTP server. The existing
`lightartwork` browser shard also retains its caller, logs and artifacts.
The [composed qualification record](../docs/academy-trial/2026-11-29/composed-qualification.json)
records 416 focused checks and the required final-head hosted journey.
Project ownership uses the original Stage object, which survives ordinary
Stop and locale teardown; a replacement Stage, even with the same saved ID,
cannot inherit the retired Academy workspace.
The [hosted production receipt](../docs/academy-trial/2026-11-29/hosted-production-qualification.json)
records 22/22 browser scenarios, 21 distinct execution fixtures, 32 actual
workers and zero page errors on the Stage repair. The subsequent budget
registration/test-target repair preserves those application bytes; its final
automatic PR qualification remains the landing gate.
The helper tests deliberately refuse stale,
truncated, cancelled, timed-out, unsupported and incorrectly attributed data.

Novice learner observation, proficient human English/German review, native
and offline behavior, and broader CPython compatibility remain separate
gates. This technical trial does not complete EDU-9a's learner review or
authorize scaling the proposed 12-lesson beta or the 114-lesson curriculum.
