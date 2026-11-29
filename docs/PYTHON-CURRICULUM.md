# Python curriculum — scope, competencies and content production

Status: **planned, not implemented or qualified**, 2026-11-29.
See [Academy architecture](ACADEMY-PLAN.md) and
[licensing and source assessments](CURRICULUM-LICENSING.md).
This is a course blueprint, not a textbook import or a claim that the
current Code tab supports every lesson. Recheck runtime and platform
capabilities at publication. User-facing material must have EN and DE
versions. Hardware-independent core first; other programming languages
reuse the infrastructure.

## 1. Audiences and learning paths

Primary audience: absolute beginners, including learners transitioning from
Scratch/blocks, self-directed adults and school learners. No prior Python,
hardware or mathematical specialty required. Keep age guidance advisory,
not a gate or proxy for difficulty. Use concrete non-specialist problems
as the default; optional mathematical/scientific and hardware variants.
Teachers may use the same material for instructor-led work; optional
teacher notes, misconception cues, solutions and rubrics should not
require teacher accounts.

Paths:
- **Core beginner**: modules 1–14, with suggested prerequisites and
  short projects throughout. Learners can read, reason about, write,
  debug and test small standard Python programs without hardware.
- **Intermediate Python**: modules 15–16 (and optional advanced examples
  in earlier modules). Understand OOP, Python idioms and iteration
  protocols without suggesting that these are required before useful code.
- **Applied paths**: modules 17–18, games/graphics and physical computing,
  using qualified simulator and device profiles only. Separate standard
  Python from MicroPython and board-specific APIs. Optional science and
  data lessons build on modules 7, 8, 10 and 12; optional NumPy/matplotlib/
  SymPy require explicitly qualified packages, not core requirements.
- **Accelerated transfer**: existing programmers can skip basic exercises
  after self-checks, focus on Python semantics/idioms and practice new
  language-specific competencies. Scratch-to-Python comparison starts with
  supported sequence, condition and iteration; no forced round-trip.
- **Reference, practice and review**: search any topic, filter by concept/
  skill/runtime and difficulty, use spaced retrieval and cumulative tasks
  without being forced through a linear course.

## 2. Concrete scope and count budget

Target bands: 100–120 distinct lessons, 350–450 runnable examples,
450–650 tasks, 12–18 projects. The table allocates a concrete 114/400/550/16
planning budget across 18 modules. This is a production estimate, not
existing coverage. A project may use examples/tasks already counted in
their categories. Count each stable ID once; translations, reordering,
trivial parameter variations and generated projections do not add to
unique counts. Substantive different contrasts or practice objectives may.
Do not meet targets by artificial padding. Report core, intermediate and
elective readiness independently.

| # | Module | Lessons | Examples | Tasks | Projects | Exit deliverable |
| --- | --- | ---: | ---: | ---: | ---: | --- |
| 01 | First programs | 6 | 20 | 25 | 0 | Run/edit/trace small sequential scripts; greeting |
| 02 | Values and variables | 7 | 25 | 35 | 1 | Unit converter |
| 03 | Strings and input | 7 | 24 | 35 | 1 | Interactive text/Mad Libs generator |
| 04 | Decisions | 6 | 22 | 30 | 1 | Quiz with boundary cases |
| 05 | Repetition | 8 | 30 | 40 | 1 | Number-guessing game |
| 06 | Functions | 8 | 28 | 40 | 1 | Modular calculator |
| 07 | Lists and tuples | 7 | 25 | 35 | 1 | Inventory manager |
| 08 | Dictionaries and sets | 6 | 21 | 30 | 1 | Word frequency / contacts |
| 09 | Objects and references | 5 | 17 | 25 | 0 | Aliasing and copying experiment |
| 10 | Algorithms | 7 | 26 | 35 | 1 | Leaderboard with search/sort |
| 11 | Debugging and testing | 6 | 20 | 30 | 1 | Repair a broken program |
| 12 | Files and data | 6 | 21 | 30 | 1 | Sensor log analyzer |
| 13 | Errors and exceptions | 5 | 17 | 25 | 1 | Robust data importer |
| 14 | Modules and libraries | 5 | 17 | 25 | 1 | Multi-file application |
| 15 | Classes and objects | 6 | 21 | 30 | 1 | Virtual robot/data model |
| 16 | Python idioms | 7 | 26 | 30 | 1 | Data processing pipeline |
| 17 | Graphics and games | 6 | 20 | 25 | 1 | Playable game |
| 18 | Physical computing | 6 | 20 | 25 | 1 | Simulated rover/control project |
| **Total** | | **114** | **400** | **550** | **16** | |

Modules 1–14: 89 lessons, 313 examples, 440 tasks, 12 projects.
Modules 15–16: 13 lessons, 47 examples, 60 tasks, 2 projects.
Modules 17–18: 12 lessons, 40 examples, 50 tasks, 2 projects.
Core plus intermediate (modules 1–16): 102 lessons, 360 examples,
500 tasks, 14 projects. Report that receipt independently of the elective
gates; claim the full 114/400/550/16 budget only when modules 17–18 also
qualify. The early trial and beta below contribute to these same totals.
Reconcile totals via generated IDs when content is produced; these are budgets
and can be revised with evidence.

## 3. Lesson-level syllabus and review criteria

Each semicolon-separated lesson topic below is a proposed independently
identified lesson. Include objective, prereqs, concrete observable example,
misconception and assessed outcome. Earlier code should not require knowledge
only explained later (explicit preview/scaffold is allowed). Introduce reading,
tracing, decomposition, error recognition and simple testing throughout,
not only in the dedicated modules.

### M01 — First programs (6)

1. What a program does: ordered instructions, editor vs runner, exact source.
2. First output: print, literal strings, one statement at a time.
3. Expressions and results: simple arithmetic, REPL vs script output.
4. Comments, whitespace and case sensitivity; identify code vs explanation.
5. First errors: syntax/NameError examples and readable diagnostic location.
6. Predict, run, modify, make a short sequential script independently.

Exit: predict and produce exact output, distinguish source and runtime,
recover from a simple error and save/reopen work. Use ordinary console,
no Scratch or device dependency. Start with reading and modifying code.

### M02 — Values and variables (7)

1. Values and types: int, float, str, bool; literals and type inspection.
2. Names and assignment: binding, sequence, assignment versus equality.
3. Reassignment and tracing: another name bound to the same object, later
   rebinding of one name, state table.
4. Arithmetic and precedence: parentheses, unary operators, operations.
5. Division, floor division, remainder and exponentiation; negative cases.
6. Numeric conversion and rounding; floating-point approximation.
7. Accumulated state and unit converter project.

Exit: trace name bindings and compute expressions; distinguish integer
and float results, solve boundary and unit conversion tasks. Avoid
"variables are boxes containing values" as a universal Python explanation.

### M03 — Strings and input (7)

1. String literals, quotes, escaping, Unicode and length.
2. Concatenation, repetition, indexing and negative indices.
3. Slicing and immutable strings; endpoints and empty strings.
4. Useful string methods and membership; case/whitespace handling.
5. Standard input: text result, prompts and deterministic test inputs.
6. Conversions, f-strings and formatting; validation preview.
7. Interactive greeting/story project and test transcript.

Exit: transform text, choose correct slice boundaries, parse input,
format output and identify conversion failures. Standard input exercises
require a qualified input capability (no hidden change of API).

### M04 — Decisions (6)

1. Comparisons, equality versus assignment, Boolean values.
2. if/else, indentation and branch tracing.
3. elif, ordering and mutually exclusive branches.
4. Boolean operators, short circuit and truthiness.
5. Nested decisions and boundary testing; below/equal/above.
6. Design a quiz or classification project with several outcomes.

Exit: test all relevant paths and boundary inputs; explain why a branch
runs. Contrast independent ifs versus elif, and/equality misconceptions.

### M05 — Repetition (8)

1. Repeat with for and range; start/stop/step and zero iterations.
2. Iterate through strings/collections (collections preview).
3. Counters, totals, accumulators and initializing state.
4. while, termination and progress toward a condition.
5. Sentinel loops and input validation, break/continue.
6. Nested loops and simple grid/pattern tasks.
7. Off-by-one, infinite loop diagnosis, trace tables and Stop.
8. Seeded guessing-game project and tests of repeat/exit paths.

Exit: choose a loop and reason about zero/one/many cases and termination.
Teach Python for as iteration over an iterable, not simply a C-style counter.
For the guessing game, provide and explain any `import random` and seeded
target setup as a named scaffold from M14; do not assess imports as an
already-taught skill. A fixed supplied target is also a valid initial
variant. Declare the accepted input domain; integer conversion and robust
handling of malformed input are distinct objectives. Any validation code
using exceptions must be explained as an M13 preview or deferred.

### M06 — Functions (8)

1. Why decompose; define/call simple functions.
2. Parameters, arguments and local bindings.
3. Return values versus print and implicit None.
4. Scope, local/global names, avoid unnecessary global state.
5. Default/keyword arguments; avoid mutable defaults (preview/revisit).
6. Composition and pure functions versus side effects.
7. Docstrings, small tests and function contracts; basic type hints optional.
8. Modular calculator project, alternate implementations.

Exit: create reusable functions, reason about local values, call/return,
test pure functions and distinguish output from return.
Before M07/M09, mutable-default examples need an explicit list/mutation
preview. First assess default/keyword argument behavior with immutable
values; assess the aliasing explanation after the necessary concepts are
taught. Supplied function scaffolds in earlier modules do not establish
that learners can define functions independently.

### M07 — Lists and tuples (7)

1. Lists: creation, length, indexing, negative index.
2. Slicing, update, append/extend/insert and removal.
3. Iteration, membership and simple aggregation.
4. Index-aware iteration and enumerate; avoid accidental off-by-one.
5. Nested lists and table-like data; independent rows vs shared row preview.
6. Tuples, unpacking and immutable sequence semantics.
7. Inventory or to-do list manager project.

Exit: choose and manipulate sequences; test empty/missing/duplicate
items. Contrast in-place mutation methods returning None and functions
returning a new value.

### M08 — Dictionaries and sets (6)

1. Mapping keys to values; create, access and update.
2. Missing keys, get, membership, iterate keys/values/items.
3. Accumulate frequency maps and grouped data.
4. Sets, membership, uniqueness and set operations; order not guaranteed.
5. Choose collections and combine nested records.
6. Word frequency or contact book project.

Exit: use mappings rather than parallel lists when appropriate, handle
missing keys and duplicates, explain hashable-key restrictions at an
introductory level. No dependence on set iteration order.

### M09 — Objects and references (5)

1. Object identity, type and value; == versus is (None check).
2. Names referencing the same mutable object, aliasing.
3. Mutation versus rebinding; list operations and function arguments.
4. Shallow copy, nested sharing and deep copy; mutable default contrast.
5. Trace object graphs and repair accidental sharing.

Exit: predict aliases and mutation; create independent rows/structures;
explain the limits of diagrams (not claims about memory addresses).
Revisit earlier binding model, do not introduce a contradictory model.

### M10 — Algorithms (7)

1. Define inputs, outputs, decomposition and test cases.
2. Linear search and membership; absent/first/last cases.
3. Counting, min/max, aggregations and invariants.
4. Simple sort by hand and in code; sorted vs list.sort, key functions.
5. Nested iterations and approximate cost growth.
6. Recursion with base case and shrinking problem; compare iterative version.
7. Leaderboard project, justify algorithm and edge cases.

Exit: implement and test small algorithms; explain correctness on
examples and compare cost qualitatively; avoid claiming timing proof.
Recursion is introduced gently, not a prerequisite for all loops.

### M11 — Debugging and testing (6)

1. Read tracebacks and reproduce a failure with a small example.
2. Trace values, print debugging; inspect/step only if real trace supported.
3. Assertions and test functions; expected vs actual.
4. Edge, equivalence and failure cases; test before/after repair.
5. Refactor names, duplication, formatting and contracts.
6. Repair a broken game or data tool with regression tests.

Exit: isolate defects, add a reproducing test and fix without changing
intended behavior. Debugging should already be familiar by this point.
If no qualified Python stepper exists, use a trace table or instrumented
example explicitly identified as such.

### M12 — Files and data (6)

1. File paths and virtual filesystem; open/read/close and with.
2. Writing text, append vs overwrite, encoding and newlines.
3. Parse lines and structured records, empty/malformed cases.
4. CSV with stdlib csv, delimiters and quoted fields.
5. JSON with stdlib json; types and serialization round trip.
6. Sensor log analyzer with bundled data and expected results.

Exit: safely transform local test files and report errors; no external
network, real file deletion or cloud service required. Datasets need
provenance and independent permission. No reliance on Skulpt's
unimplemented modules; use qualified profile.
Explain any supplied import, `with` or exception-handling scaffolds and
link their later lessons. Distinguish observing a malformed-file error
from independently implementing the recovery behavior taught in M13.

### M13 — Errors and exceptions (5)

1. Exception classes, traceback and normal vs exceptional behavior.
2. try/except and specific handling; avoid blanket catch.
3. else/finally and resource cleanup.
4. raise, validation contracts and testing error behavior.
5. Robust importer project with malformed and missing cases.

Exit: handle expected errors without hiding unexpected defects;
distinguish validation and exception flow. Earlier lessons can use
minimal try/except as a clearly scoped preview.

### M14 — Modules and libraries (5)

1. Imports and module namespaces; name collisions.
2. Write a module and use an entry point (__name__ guard).
3. Standard library: math, random with seed, selected time/date features.
4. Multi-file layout, packages, version/dependency/environment basics;
   explain package installation without requiring online installation.
5. Multi-file project, documentation, tests, export and independent run.

Exit: organize a program, use documentation, test functions and files,
run a saved artifact independently. Qualify offline dependency and
multi-file paths; no external package manager prerequisite for core.

### M15 — Classes and objects (6; intermediate)

1. Objects, attributes and class versus instance.
2. Constructors, instance methods and self.
3. State, invariants, validation and representation.
4. Composition and relationships between instances.
5. Inheritance and overriding; prefer composition where simpler.
6. Virtual robot model/project (ordinary console fallback).

Exit: model related state and behavior, test independent instances,
distinguish class and instance attributes; not necessary to force OOP for
every problem.

### M16 — Python idioms (7; intermediate)

1. List/dict/set comprehensions, readable filters and transformations.
2. Iterables, iterators, next and exhaustion.
3. Generators and lazy processing, yield.
4. Unpacking, enumerate, zip and multiple assignment.
5. Key functions, lambdas and selected higher-order functions.
6. String patterns and introductory regular expressions; optional decorators
   only with prerequisites and compatible runtime.
7. Data-processing pipeline, memory/usefulness comparison.

Exit: choose readable idioms, explain lazy/eager behavior, handle iterator
exhaustion. Advanced topics (async/concurrency, descriptors/metaclasses,
packaging internals, full scientific libraries) are later extensions, not
required for a complete intro.

### M17 — Graphics and games (6; elective)

1. Coordinates, rendering and explicitly admitted graphics interface.
2. State, input events and event handlers.
3. Animation/ticks, delta time and deterministic simulation.
4. Collision and simple physics or game rules.
5. State machines, scores and testing transitions.
6. Playable game project with qualified run and export route.

Exit: control state and test outcomes. Don't promise pygame/Arcade/Scratch
compatibility from a console interpreter. Gate on actual game adapter and
runtime/asset licensing; no conversion if semantics cannot be preserved.

### M18 — Physical computing (6; elective)

1. CPython vs MicroPython and board capability distinctions.
2. GPIO outputs, pin mapping and safe virtual LED experiment.
3. Read inputs, sensors, sampling and thresholding.
4. PWM, motors and actuators on admitted virtual target.
5. Timing, polling/events, feedback and fail-safe Stop.
6. Simulated rover/control project; optional independently qualified
   physical deployment.

Exit: predict and measure input/output and control behavior; distinguish
language-level simulation, actual firmware emulation and physical
hardware. Reuse existing circuit/robot lessons and real APIs rather than
copy hardware semantics. Hardware optional, no safety or fidelity claim
beyond qualified target.

## 4. Shared concept graph and competency evidence

Keep the concept prerequisite graph separate from lesson ordering and
learning-path recommendations. Use explicit concept references and lesson
references rather than an untyped `requires` list mixing both namespaces.
Validate prerequisite edges for cycles within their graph; teaching,
practice, assessment and review links are different relations. Revisiting
a concept does not introduce a prerequisite cycle or create a second copy
of the lesson. The following candidate IDs are representative; EDU-1
formalizes the taxonomy. Shared programming IDs describe outcomes, not
implementation details. Language-specific refinements are separate nodes.

Record what each activity assumes, teaches, practises and assesses, plus
any supplied scaffold. A scaffold can make a task approachable without
granting evidence that its underlying concept has been learned. The
table's broad dependencies are curriculum guidance, not universal language
laws or automatic access locks: for example, an initial Python `for/range`
activity need not require mastery of branching, while a `while` activity
needs its condition explained. Split coarse nodes when necessary instead
of pretending an abbreviated preview fulfils the whole prerequisite.

| Shared competency | Prereqs | Python-specific refinements | Evidence |
| --- | --- | --- | --- |
| programming.execution | none | python.script, python.print | run and predict a sequence; source/error location |
| programming.values | execution | python.scalar-types | identify type and expression result |
| programming.assignment | values | python.name-binding, python.rebinding | trace assignment; repair a binding error |
| programming.expressions | values | python.operators, python.numeric-semantics | precedence, division/boundary checks |
| programming.text | values | python.str, python.slice, python.format | text transformation |
| programming.input-output | text, execution | python.input, python.print | transcript or function input/output |
| programming.boolean | expressions | python.truthiness, python.short-circuit | predict comparisons and short circuits |
| programming.branching | boolean, assignment | python.indentation, python.if-elif | cover alternatives and boundaries |
| programming.iteration | branching, assignment | python.for-iterable, python.while, python.range | zero/one/many and termination |
| programming.functions | execution, assignment | python.def, python.arguments, python.return, python.scope | function test, local binding trace |
| programming.sequence | values, iteration | python.list, python.tuple, python.enumerate | modify and traverse collections |
| programming.mapping | sequence | python.dict, python.set | counts/lookups and duplicates |
| programming.reference | assignment, sequence | python.identity, python.mutation, python.alias, python.copy | object diagram, independent mutation tests |
| programming.algorithms | iteration, functions, sequence | python.sort-key, python.recursion | algorithm and edge cases |
| programming.testing | expressions, functions | python.assert, python.traceback | reproduce a bug and repair |
| programming.files | text, functions | python.with, python.csv, python.json | transform controlled fixture |
| programming.errors | branching, functions | python.exception, python.raise | success/failure paths |
| programming.modules | functions | python.import, python.namespace | multi-file tests |
| programming.objects | reference, functions | python.class, python.self, python.composition | independent instances |
| programming.lazy-iteration | iteration, functions | python.iterator, python.generator | exhaustion/lazy results |
| programming.events | branching, functions | dialect/host-specific callback and timing | state/event trace |
| programming.control | iteration, events | qualified MicroPython/board API | observed simulator/board input/output |

Shared IDs do not assert identical semantics: assignment in Python binds
names to objects; C has typed storage and assignment; JavaScript has
variable bindings and object references; a Python for consumes iterables,
a C for uses control clauses, JS has several loops. Error handling,
numbers, scope, collections, async and memory are likewise distinct.
Share learning outcomes and exercise specifications where semantically
valid, not raw code or automatic translation. Passing Python tasks can
recommend a shorter JavaScript/C/BASIC path; it cannot grant mastery of
language-specific semantics. Use existing Brickwright concept lenses as
comparative activities, with exact or refused representation conversion.

## 5. Didactic design contract

Each lesson is approximately 5–20 minutes (project sessions longer); estimate
time from pilot learner observations, not word count. Start with a useful
problem and an explicit learner-facing goal, then explain one major concept,
use small runnable examples, show a common misconception, require active
practice and meaningful feedback. A useful sequence is predict → run →
investigate (trace/state) → modify → make, with scaffolds gradually removed.
Use worked examples before independent tasks; interleave small cumulative
retrieval tasks, vary context, revisit misconceptions and use transferable
projects. Do not prescribe this exact sequence for every activity.

Assessment mix: prediction/trace/choice checks, Parsons code ordering,
fill/modify/debug, independent implementation, cumulative review and
project rubrics. Include easy, standard and challenge variants with clear
prereqs. Hints go from conceptual cue to concrete strategy to partial
code/solution; feedback explains the reason, not just wrong/right.
Prefer tests of observable behavior, alternate valid solutions, boundary
and common incorrect cases. Where teaching a construct, explicit structural
requirements may be justified. Manual/observed evidence stays distinct
from assessed pass. Don't reward clicking Run or reading a solution
as understanding. Avoid excessive gamification and rigid gates.

Example assignment sequence:
    a = 10
    b = a
    a = 20
    print(b)
Predict 10, not 20; explain that b still refers to the integer object 10.
Modify a statement so b prints 30, then write a swap program with tested
starting values. Later contrast:
    a = [10, 20]
    b = a
    a.append(30)
    print(b)
Predict [10, 20, 30], trace shared reference, repair with an appropriate copy.
These snippets are proposed original illustrative material, not imported
attributions. Full runnable files, provenance and tested solutions enter
the pack only through the admission pipeline.

Example independent task: implement absolute_value(number). Test -7→7,
0→0, 12→12, additional negatives/positives and alternatives; provide a
negative-control implementation that returns number unchanged. If the
learning goal is conditionals, require the construct explicitly or choose
a task where it matters; otherwise accept abs or other valid solutions.
No claim of mathematical proof from three examples.

Project rubrics: functionality, meaningful test cases, decomposition,
readability and explanation of at least one decision. Offer reference
solutions plus variation ideas; separate automated checks and self/teacher
review. Learners own their drafts and can export them independently.

Record assessment result and assistance independently: a passing attempt
after a hint or solution view remains a pass on those cases, with the
assistance visible. It does not establish independent transfer or mastery.
Include a fresh task with the same objective in a different context and a
short revisit after intervening material. Report the evidence and limits;
do not invent a validated mastery score or infer it from lesson completion.

Pair EN/DE items with the exact source content revision they translate,
their own translation revision and review status. Use a shared terminology
glossary and preserve the same learning objective and task constraints.
Record the displayed locale/prompt revision with an attempt. A typo-only
translation correction can retain evidence; a change to task meaning or
accepted answers requires explicit review and reassessment policy, while
preserving the old attempt. Mark outdated translations for review instead
of silently reporting them as complete. Shared code assets retain the same
IDs; intentionally localized input/output requires locale-specific fixtures
and equivalent assessment. Human EN/DE review remains a publication gate.

## 6. Content sourcing strategy by learning need

Use our own syllabus, selectively adapt sources and keep consistent
terminology/mental models. The complete candidate inventory, license
evidence links, strengths, weaknesses and breadth ratings are in
[CURRICULUM-LICENSING.md](CURRICULUM-LICENSING.md).

| Need | First candidates (not yet admitted) |
| --- | --- |
| Whole-course structure / textbook breadth | TU Delft Programming Foundations (CC BY); UCSD Introductory Python (CC BY); original OpenStax 2024 edition (CC BY only after immutable-edition admission) |
| Beginner sequencing and guided practice | futurecoder (MIT candidate); Stuttgart self-study; Delft; Carpentries |
| Python semantics | CC0 Whirlwind Tour; official Python tutorial/HOWTOs under PSF/0BSD; NFDI4Earth CC BY adaptation |
| Exercises and test suites | Exercism, Python Koans, futurecoder, Delft exercises, UCSD labs/assignments |
| Mathematical problem solving and verification | Linge/Langtangen; Sundnes; Scientific Python Lectures |
| Files, data and practical scenarios | Carpentries, Galaxy/Avans, Caltech, Programming Historian, UCSD |
| Multi-file and software-development practices | UCSD, cusy Python Basics, official docs |
| Cross-language, electronics, games, robotics | Original Brickwright material and already-admitted project assets, with target-specific review |

Do not import modern OpenStax online NC-SA content or other excluded
sources. Source inspiration/verified facts are not a blanket license for
the expressive lesson/task text or its solution. Use exact attribution per
asset, even when translated or combined; see the licensing policy.

## 7. Staged pilot (EDU-9a and EDU-9b)

### 7.1 Early original-content trial (EDU-9a)

Before expanding to the beta, prove the learner journey with three original
canonical lessons: M01.2 first output, M01.3 expressions/script output and
M02.2 name binding. Use the IDs in the table below so this work becomes
part of the beta and eventual course, with no additional count quota.
Provide just enough examples and tasks to exercise prediction, modification,
an independent response, alternate valid answers and plausible wrong answers.

Explain literal values/types and editor orientation in named support cards;
these previews give no completion credit for M02.1 or M01.1. Require no
input, imports, files, graphics, hardware or imported educational content.
Use an explicitly qualified browser runtime profile and the actual editor
route: open a starter, edit, run, check, stop/reset, save and reopen the exact
learner source. Exercise stale-result rejection and assistance tracking.
Retain original-content provenance and the repository's chosen content
license; original authorship does not bypass packaging or review rules.

This bounded trial may establish schema, presentation and ownership contracts
while other runtime, import and distribution work proceeds. It is evidence
only for the tested browser/profile and activities. Native, offline, full
Python compatibility, external-source intake and the full beta gates stay
open until independently qualified. Do not label the trial a complete course
or promote an unreviewed translation as ready.

#### Owner-requested foundations continuation — 2026-11-29

After recovery import landed, the owner requested additional lessons and
examples. The bounded continuation appends the reserved canonical IDs
`python.intro.values.types`, `python.intro.values.precedence` and
`python.intro.strings.operations` to the original trial. The original three
lesson records and source assets remain unchanged; the trial's append order
does not redefine the proposed beta sequence below.

Each new lesson contains a prediction, two worked examples, a modification
task and an independent task, with graduated hints and reference/alternate/
incorrect-control programs. The additions cover explicit type inspection,
arithmetic grouping and unary minus, and string concatenation, repetition
and indexing. They use the existing stdout-only Skulpt 1.2.0 route and add no
input dependency. Six distinct demonstration programs and six new code tasks
bring the pack to six lessons and 27 activities, including twelve code tasks.
All 30 new Python files match their declared output in both Skulpt 1.2.0 and
CPython 3.12.14; actual browser qualification remains a separate gate.

The [content notes](../curriculum/README.md) distinguish runnable programs,
examples, tasks and execution controls, and describe sealed predecessor
history compatibility. This bounded authoring decision does not imply that
novice observations or proficient human English/German review occurred.
Both locale review states remain draft; EDU-9a's learner gate and EDU-9b's
full acceptance criteria remain open.

### 7.2 Twelve canonical lessons for the beta (EDU-9b)

The 12-lesson accelerated beta is representative of M01–05, rather than
the first 12 chronological syllabus lessons. Each session owns exactly one
canonical lesson below. Reserve these proposed stable IDs when formalizing
EDU-1; the Mxx.n references locate the present syllabus and are not IDs to
renumber after publication. Example, task and scaffold activities also need
stable IDs and are counted once wherever referenced.
Reused activities keep their canonical lesson ownership and IDs across all
three stages (for example, `python.intro.variables.assignment.predict` and
`python.intro.variables.assignment.independent`). A beta session is a
navigation record, never a replacement ID for those activities or a source
of automatic completion for other lessons.

| Session | Canonical lesson / proposed stable ID | Assessed focus | Explicit support or preview; no credit for its parent lesson |
| --- | --- | --- | --- |
| 1 | M01.2 — `python.intro.programs.output` | Literal output, predict/edit/write a short output script | Editor and runner orientation from M01.1 |
| 2 | M01.3 — `python.intro.programs.expressions` | Simple expression results, script output versus REPL | Literal values from M02.1; diagnostic-reading support from M01.5 |
| 3 | M02.1 — `python.intro.values.types` | Scalar literals, types and type inspection | Explain the supplied `type(...)` call; no claim of function-definition skill |
| 4 | M02.2 — `python.intro.variables.assignment` | Bind names, trace assignment, distinguish assignment from equality | A small rebinding contrast previews M02.3; comparison syntax is explained locally |
| 5 | M02.4 — `python.intro.values.precedence` | Arithmetic, parentheses, unary operations and precedence | Restrict required operators to those taught; division variants/rounding belong to M02.5–6 |
| 6 | M03.2 — `python.intro.strings.operations` | Concatenate/repeat strings; positive and negative indexing | Basic quotes/escape notation from M03.1; slicing remains M03.3 |
| 7 | M03.5 — `python.intro.input.text` | Input returns text; prompts and deterministic transcripts | Any supplied `int(...)` conversion is an explained M03.6 preview with an explicit accepted-input domain |
| 8 | M04.1 — `python.intro.decisions.comparisons` | Comparisons, equality and Boolean results | Composite `and`/`or`, truthiness and short-circuit behavior remain M04.4 unless separately taught and assessed |
| 9 | M04.2 — `python.intro.decisions.if-else` | Two-way branch tracing and implementation | Below/equal/above examples preview M04.5 testing; do not claim all boundary-testing objectives completed |
| 10 | M05.1 — `python.intro.loops.for-range` | Range bounds/step, zero/one/many iterations | Counter/accumulator setup from M05.3 is explained scaffold; no collection-mastery claim |
| 11 | M05.4 — `python.intro.loops.while` | Condition, progress and termination | Named trace/Stop support from M05.7; no unexplained `break`, `continue` or exception handling |
| 12 | M05.8 — `python.intro.projects.guessing-game` | Cumulative guessing game, repeated input and exit-path tests | Provide a fixed target or explained seeded setup from M14; declare input constraints and any M05.3/M05.5/M13 scaffolds |

Check the prerequisites of each selected activity before publication.
Opening a preview or executing supplied boilerplate does not fulfil a
concept prerequisite. If a learner must independently use an untaught
concept, teach and assess it explicitly or narrow the task; do not conceal
it inside a scaffold declaration. Borrowed activity evidence attaches to
that activity only, never to every objective in its parent lesson. A later
full lesson is complete only when its own required activities are met;
splitting or expanding objectives must preserve prior attempts without
awarding unearned completion. Existing programmers may use independent
prerequisite checks instead of repeating instruction.

The beta retains the 40 runnable example / 60 exercise planning budget,
mixed activity types and both EN/DE, including the original trial's assets.
It includes at least one properly admitted third-party text adaptation, one
code adaptation and one task (with starter, test and solution provenance);
if admission is blocked, do not publish those assets and mark the mixed-
source gate open. Demonstrate attribution in UI, copied/downloaded
source, standalone export, print and offline course pack. Use actual Code
editor and qualified declared profile, save/reopen, stop/restart and
deterministic assessment; input capability remains a release gate.
Prove legacy lessons and progress unaffected. Run negative assessment,
license, migration, ownership, runtime and browser/native/offline checks.

### 7.3 Learner review and expansion gate

For the early trial and again before expanding the beta, observe novice
learners using the actual journey. State the recruitment scope and number
of participants; preserve privacy and do not imply that a convenience
sample represents all learners. Record successful independent attempts
over attempts observed, assistance/solution use, stopping points,
misconceptions, runtime/UI failures and the fresh transfer/revisit tasks.
Review EN and DE task meaning with proficient reviewers. Do not substitute
an author's successful run for learner observation or invent results when
participants/reviewers are unavailable; those gates remain open.

Before increasing the corpus, resolve blocking navigation/data-loss issues,
false assessment passes and observed misleading explanations; document the
remaining findings, revisions and scope of evidence. Counts, completion
rates and a small pilot do not by themselves establish learning effectiveness.

After pilot: expand per-module by independent bounded content lanes.
Review prerequisite coverage, source admission and unique-count budgets,
verify every example and reference solution on the declared runtime, review
both languages, assess distractors/hints and alternate answers, and exercise
real app navigation. Core modules can ship before elective device/game
modules qualify. Second-language pilot demonstrates shared engine and
taxonomy, without starting a complete new course before foundations work.

## 8. Definition of done and reporting

Course coverage is not measured by pages or raw repository file count.
Publish counts of unique reviewed lessons, examples, exercise variants
with meaningful objectives, projects and source assets; distinguish
candidate vs admitted, core vs optional, and locale complete vs partial.
Produce a coverage map by prerequisite concept, runtime and activity type;
find gaps (e.g. exceptions, recursion, files, testing, data, object
identity), orphan concepts and duplicate tasks. Record browser, native and
offline acceptance independently; do not infer native from browser.
Track error examples, test case denominators, skips/failures, negative
controls, review findings and revisions. The goal is a coherent, complete
introductory course with sound pedagogy, not an exhaustive Python language
reference or empirical guarantee of learning outcomes.
