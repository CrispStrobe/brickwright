# Brickwright Academy trial content

The expanded trial contains six original English/German lessons. Original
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

The original lessons cover output, expressions and assignment. Their records,
activity IDs and source assets are unchanged. The owner-requested continuation
appends three canonical lessons from the planned syllabus:

| Lesson | Examples and practice |
| --- | --- |
| Values and types / Werte und Datentypen | Integers, floats, strings and booleans; explicitly explained type checks; distinguish a number from numeric text. |
| Which calculation comes first? / Welche Rechnung kommt zuerst? | Multiplication, parentheses and unary minus; compare calculations and compute a budget. |
| Working with text / Mit Text arbeiten | Concatenation, repetition and indexing; observe zero repetitions and positive/negative positions. |

Each added lesson has a prediction, two worked examples, a modification task
and an independent task. The pack now has **6 lessons and 27 activities**:
6 predictions, 9 worked-example activities and 12 code tasks. The new batch
adds six distinct demonstration programs and six tasks, each with a starter,
reference solution, alternate solution and plausible wrong control. There are
53 original Python files plus the optional 0BSD reference. These 54 assets
include solutions and controls; they are not 54 separate exercises. English
and German share lesson/activity IDs, source programs and expected output.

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

The Academy editor and worked examples show the program with its teaching
comments. Open **©** in the Academy header to see authors, sources and full
license texts. Download code with notices, copy code with notices, and ordinary
Code Save carry the admitted source notices independently of the editor.
Progress recovery JSON includes drafts, attempts, assistance and full source
attribution. **Restore a recovery file** accepts a backup from this exact
version of the trial pack. Choose its JSON file, review the draft and history
counts and the list of conflicting drafts, then explicitly restore. The
preview also offers a download of the current work before replacing any
listed draft. Cancel or a refused import preserves the current source.
Local drafts absent from the backup remain available; a backup's selected
activity becomes the selection after restoration.

Only the admitted pack supplies lesson text, expected answers and source
notices. Imported checks are retained as **unverified history** with their
reported evidence, never as current successful feedback. Restore does not
run code or award completion. Check the restored source again for a current
result. Hints, solution exposure and example assistance are combined with
the local record, including assistance recorded in imported history.

Files are limited to 16 MiB, must be valid UTF-8, and must match the supported
schema, canonical activities, revisions and complete current provenance.
Old/new pack migrations and foreign courses are refused. The backup's browser
revision never becomes this browser's save revision. Restore waits for
pending saves and rechecks source, activity, locale, project and record
ownership under the storage lock. A newer edit or conflicting tab wins.
Unavailable/denied/full storage and incompatible existing browser records
are preserved; a successful import requires an acknowledged local write.

The existing per-source recovery limit is 524,288 UTF-16 code units. Drafts
over the normal 65,536-unit local limit restore into memory with a persistent
unsaved warning, survive activity navigation in that session, and remain
downloadable. Their full text is not claimed to survive a browser reload.
The local history retains the last 30 entries per activity. Existing entries
take priority, duplicates are not added, and the preview reports incoming
checks excluded by that cap separately from checks already absent from the
backup. Local omission counts are not inflated by repeated imports. A merge
too large to export within the recovery-file limit is refused. Reset affects
only the selected activity.

### Existing progress after the expansion

Pack content version 2 seals the exact version-1 generated pack under
`python-intro/history/trial-v1.json`. Generation verifies its file hash,
canonical pack digest, runtime and locales, and requires every predecessor
lesson and its referenced source assets to remain unchanged. The generated
compatibility list names only that checked predecessor; it does not inherit
an arbitrary chain of earlier packs.

Existing browser drafts and attempts remain usable after the additive update.
A recovery file downloaded from version 2 can include those older attempts
and restore them as unverified history, retaining their original identity.
This keeps the current export/restore path closed over existing local history.
It does not migrate a previously downloaded version-1 backup: the file's
outer envelope still needs exact current provenance. Unknown packs, changed
lesson identities and unsupported history remain refused. Recheck a restored
program for a current result.

## Qualification boundary

The bounded runtime is **Skulpt 1.2.0**, using the existing owned Python
worker and only stdout activities. Runtime descriptors are admitted against
that exact implemented route. License approval does not qualify execution,
and the authored manifest keeps `trial-pending`; execution receipts establish
only their stated browser/build scope.

`scripts/verify-academy-browser.mjs` runs the assembled UI, all 45 distinct
prediction/example/reference/alternate/wrong execution fixtures, German tasks,
save/reopen/reload, assistance, downloads, Stop/rerun and legacy lesson access.
Its receipt includes source digests, observed output and actual worker
creation. The recovery continuation extends that same journey with actual
file selection, preview/cancellation, restored drafts, fresh checks,
rejected input, reload and German controls. The expansion retains all 25
recovery-continuation scenarios and adds the new content journey, for 43
defined scenarios. It preserves all 21 original execution fixtures and runs
each of the six new worked-example activities through the read-only Run path.
The historical 22-scenario receipts below describe the original trial; the
expanded candidate requires its own hosted result. Focused recovery tests additionally
exercise exact provenance, unverified history, transient drafts, pending
writes, ownership changes and storage refusal. The ordinary PR build calls the same proof with `--built-app`, using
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
automatic qualification remains the landing gate.
The helper tests deliberately refuse stale,
truncated, cancelled, timed-out, unsupported and incorrectly attributed data.

The expansion's local Node 22.23.5 and Node 24.22.3 qualifications each pass
220 checks across the Academy suites and Pico run ownership, with no failures
or skips. This includes
54 actual Skulpt 1.2.0 worker executions of every packaged Python file, exact
stdout checks, all reference/alternate passes and wrong-control refusals.
All 30 new source files also match their declared output under CPython
3.12.14. Another 21 workflow-wiring, budget and timeout checks pass under
Node 22, including failed-process propagation through the actual proof shell.
These results do not establish an assembled Chromium run or a full
repository build. The ordinary final PR's dedicated Academy browser step is
the production-browser gate; the broader browser matrix separately uses the
existing thorough tier. See the [expansion lane](../lanes/2026-11-29-academy-foundations-expansion.md)
for the recorded commands and qualification boundary.

Novice learner observation, proficient human English/German review, native
and offline behavior, and broader CPython compatibility remain separate
gates. The owner authorized this bounded six-lesson continuation; all new
locale review states remain draft. It does not complete EDU-9a's learner
review, the proposed 12-lesson beta, or the 114-lesson curriculum.
