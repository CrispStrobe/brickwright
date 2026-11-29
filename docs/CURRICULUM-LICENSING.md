# Curriculum licensing, attribution and Python source inventory

Status: **planning inventory / no imported assets admitted**, 2026-11-29.
Companion to [Academy plan](ACADEMY-PLAN.md) and [Python curriculum](PYTHON-CURRICULUM.md).
The owner's curriculum requirement is commercial reuse, modification and
redistribution without NC, ND or copyleft terms. This is a stricter
educational-content intake policy than some existing Brickwright component/
model policies. This survey records candidates, rights evidence links, scope
and editorial assessments; it is not legal clearance of individual assets,
nor a complete census of all Python OER.

## 1. Policy

Separate original Brickwright application code (BSD-3-Clause per
[LICENSE](../LICENSE)) from course prose, illustrations, tasks, examples,
starter files, tests, solutions, notebooks, datasets, media and imported
software. Proposed new original lesson text/tasks/illustrations: CC BY 4.0
(CC0 an alternative for owner decision); original program code:
BSD-3-Clause. Choose and declare those before publishing original course
material. Never relabel a third-party work BSD just because it is in this
repository. A source may be eligible under multiple licenses; record the
actual selected license, scope and evidence. A CC BY adaptation may have a
different license for original contributions, but original material remains
CC BY with its obligations and no additional restrictions on those rights.

| Allowed candidate license | Obligations / boundaries (summary; read legal text) |
| --- | --- |
| [CC0-1.0](https://creativecommons.org/publicdomain/zero/1.0/legalcode) | Public-domain dedication/fallback; normally no mandatory copyright attribution, but preserve origin and requested courtesy credit; other rights remain |
| [0BSD](https://spdx.org/licenses/0BSD.html) | Minimal permission terms; preserve provenance by policy |
| [CC-BY-4.0](https://creativecommons.org/licenses/by/4.0/legalcode) and verified earlier CC BY versions | Identify creator/designated attribution parties, retain supplied copyright/license/disclaimer notices and source URI where applicable, link/license text, indicate changes (and prior modifications); no endorsement or additional restrictions |
| [MIT](https://spdx.org/licenses/MIT.html), ISC | Preserve exact copyright and permission notice in redistributed copies/substantial portions |
| [BSD-2-Clause](https://spdx.org/licenses/BSD-2-Clause.html), [BSD-3-Clause](https://spdx.org/licenses/BSD-3-Clause.html) | Preserve copyright, conditions and disclaimer; binary notice placement; BSD-3 no endorsement |
| [Apache-2.0](https://www.apache.org/licenses/LICENSE-2.0) | License copy, relevant notices, mark modified files, preserve applicable NOTICE attribution; patent/trademark provisions |
| [PSF-2.0](https://docs.python.org/3/license.html) | Retain applicable PSF agreement/copyright and summary of changes to derivatives; inspect incorporated third-party terms; docs code examples from Python 3.8.6 may instead use 0BSD |
| Verified public domain or explicit permissive grant | Manual evidence/review of exact scope and jurisdiction; no inference from absence of a license |

Use an explicit SPDX allowlist (and parser for AND/OR expressions), not
a substring check. Reject unknown, custom or conflicting terms until
reviewed. NC, ND, CC BY-SA, GFDL, GPL/AGPL/LGPL, MPL and other copyleft
content are excluded from educational material under the owner's request,
even if a specific software component could be distributed under a separate
existing runtime policy. If genuinely dual licensed, select and prove the
permissive grant; all applicable AND terms must be permitted. Follow the
[SPDX expression semantics](https://spdx.github.io/spdx-spec/v2.3/SPDX-license-expressions/):
OR offers a choice, while AND requires simultaneous compliance. Record
`upstreamLicenseExpression` and `selectedLicenseExpression` separately,
bound to the exact asset, evidence and review decision. A verified permitted
OR branch may pass even when an unselected alternative is excluded;
classification alone does not establish that the grant covers the asset.
No implied
permission from free access, GitHub visibility, an MIT badge for a repository
whose prose has a different license, public links, an AI paraphrase, or
an educational exception. The separate LP1 software/runtime package and
firmware policy is not changed here. The existing
[model classifier](../scripts/lib/model-license.mjs) allows some SA and is
not the curriculum admission checker.

Check trademark/logo, image, dataset/database, personality/privacy and
third-party excerpts independently. Copyright permission for a textbook
does not license its code runner, hosted API, video music, platform
branding or every embedded figure. Do not copy proprietary runner code,
screenshots, exam banks or student submissions. Use original neutral
illustrations and datasets when clearance is uncertain.

## 2. Source registry and asset-level provenance

Create an immutable source registry record for each specific version or
edition; a mutable landing page is a discovery link, not a content pin.
Maintain the upstream snapshot or permitted archived evidence, exact
license notice/legal text, author(s), designated attribution party, title,
publisher, date/edition, canonical URL, original file/chapter/cell/section,
Git commit or DOI/version and SHA-256/byte length of acquired assets,
acquisition date, component rights/exceptions, reviewer and review date.
Record extra attribution wording, notices, modified-file requirements,
and rights not granted. Where archival of full source is not permitted,
retain sufficient permitted licensing evidence and do not ingest the work.

Example discovery record (deliberately pending; not valid for publication):

```json
{
  "id": "vanderplas.whirlwind.2016",
  "title": "A Whirlwind Tour of Python",
  "authors": ["Jake VanderPlas"],
  "publisher": "O'Reilly Media",
  "year": 2016,
  "isbn": "978-1-491-96465-1",
  "url": "https://github.com/jakevdp/WhirlwindTourOfPython",
  "upstreamLicenseExpression": "CC0-1.0",
  "selectedLicenseExpression": null,
  "licenseUrl": "https://creativecommons.org/publicdomain/zero/1.0/",
  "evidenceUrl": "https://jakevdp.github.io/WhirlwindTourOfPython/",
  "revision": null,
  "licenseEvidenceDigest": null,
  "status": "pending-review",
  "creditPolicy": "preserve requested attribution"
}
```

Every distributed component has a provenance record: original, verbatim,
adaptation, translation, combined sources, or reference-only (factual
verification, not reused expression). Original records identify author
and selected license; no false "original" status for paraphrased adaptations.
A component derived from multiple inputs has a list of precise source
locators and applicable terms. Record source hash and adapted output hash,
transformation/modification summary, locale/translation provenance,
upstream and Brickwright attribution and licenses, reviewer and approval.
Example lesson with original CC BY explanation, CC0 Whirlwind worked
example, MIT Exercism task and original BSD tests: four distinct provenance
records, not one course-wide license. Separately identify prompts, starter
code, solutions, tests, illustrative diagrams, code comments, datasets
and each language's adapted text. For an imported notebook, preserve cell
locator and rights before splitting Markdown/code; exclude unauthorized
embedded media/HTML/outputs. Preserve provenance through copy, translation,
excerpting, generated language views, editing, adaptation and export.

Keep source, derived-component and release decisions separate:

- Source snapshot: discovered → evidence captured/pinned → rights review
  pending → approved for exact assets and use, or rejected/quarantined.
- Derived component: draft → adapted/translated → technically verified and
  didactically reviewed, with its own rights review and provenance.
- Release: unpublished → publishable once all required gates pass →
  published; withdrawal from future distribution is an explicit decision.

Preserve decision history against immutable source snapshots. Source review
is not whole-course clearance; a new revision or asset requires new review.
Passing tests does not approve rights, and withdrawing internal approval
does not itself revoke a valid upstream license. A source registry should
list excluded works to prevent accidental reimport but must not bundle
their content. Build admission requires approved source and asset scope,
exact notices, explicit modifications and source pin. No publication if
evidence cannot be reproduced.

## 3. Required attribution surfaces

The following is Brickwright's distribution policy. Legal requirements
depend on the selected license, component, medium and applicable
source-specific terms. [CC BY 4.0 §3(a)(2)](https://creativecommons.org/licenses/by/4.0/legalcode.en#s3a)
allows attribution in a reasonable manner for the context, including a
link to the required information where appropriate. MIT/BSD notices must
accompany the relevant redistributed material; CC0/0BSD origin tracking
and courtesy credit are retained by project policy. Keep those distinctions
in metadata so renderers do not present courtesy requests or stricter
product defaults as universal license conditions.

| Surface | Required behavior |
| --- | --- |
| Lesson/section/activity | Contextual source/author, license, adaptation/translation notice and canonical locator; render any source-specific required wording where mandated, not only a global credits page |
| Exercise prompt, hints, solution | Source per reused component; visible credits in context, linked full local notices |
| Example browser and editor | Source and license in example details and per-file metadata; appropriate source header/comments; preserve exact notice when editing |
| Copy/download code | By default include required complete notices, not just SPDX or external link; single-file copy includes full applicable text in comments or another legally adequate attached artifact, multi-file download includes referenced license/NOTICE files; avoid changing execution semantics (shebang, encoding, future imports) |
| Saved/exported project and generated views | Carry origin, license/notice files and adaptation metadata for copied/derived content, independent user edits and original files; export does not silently discard credits; use sidecar if language/file format cannot support comments |
| Printed lesson/PDF, HTML, offline pack | Render required credit on applicable view/page, preserve license and change notices; print layout/pack works offline; no DRM/additional legal restrictions on rights |
| Web/native distribution | Generate course-specific notices and integrate with THIRD-PARTY-NOTICES; install local license copies; pack and app inventories agree |
| Repository | Original notice texts and per-asset records, immutable source evidence, generated manifests and distribution rules; no claim that root LICENSE applies to third-party assets |

Illustrative header for an admitted Exercism-derived file (placeholder
locator and modification; resolve in actual record):
```python
# SPDX-License-Identifier: MIT
# Derived from Exercism Python Track; original copyright (c) 2021 Exercism.
# Source: <exact upstream file and pinned revision>
# Modified by Brickwright contributors: <description>.
# See accompanying full MIT license notice.
```
For a standalone copy/download without the accompanying license file,
include the actual complete required notice, not the placeholder, SPDX
alone or a URL. Never invent copyright years/holders; copy exact upstream
notice. Some exercise prompts may also come from Exercism problem
specifications or other contributors; inspect their provenance and terms.
Preserve existing attribution by default even if a learner changes or translates
the material; exports contain original notices and distinguish learner
contributions. License policy is not an excuse to trap learner drafts or
claim their copyright. If a generated view cannot retain notices in code
without breaking it, preserve them in a sidecar and export together.

Route valid attribution-removal requests through rights review:
[CC BY 4.0 §3(a)(3)](https://creativecommons.org/licenses/by/4.0/legalcode.en#s3a)
requires removal of the information specified in §3(a)(1)(A) on the
licensor's request, to the extent reasonably practicable. Update public
attribution as required and retain permitted evidence of the decision.
This exception does not remove the separate license/change-notice
obligations or authorize stripping notices required by other licenses.

CI should reject missing or invalid expressions, unreviewed terms, and
assets without an explicitly selected, evidenced permitted licensing
choice. Validate every applicable AND obligation, and allow a verified
permitted OR branch under §1. Also reject missing author/required notice/
source pin, unapproved revision/asset, conflicting scope, improperly
stripped source/modified notices, orphan assets and generated outputs that
lose provenance. Add mutation tests removing a notice from
code copy, course HTML/print, task prompt/solution, translated lesson,
project export and offline bundle. Verify notices offline and ensure
deterministic generation from source registry. Build/provenance validation
does not substitute for actual licensing review. Review source-specific
exception wording (e.g. original OpenStax per-page credit) explicitly.

## 4. Assessment method and exhaustiveness of survey

The following inventory carries forward all 28 entries (including separately
listed official HOWTOs and Python tutorial, distinct lesson collections and
partially usable resources) from the preliminary survey. It includes
sources with strong explicit license statements, repository-license
candidates, historical editions and mixed-scope resources; **none has
completed pin/asset admission**. URL links are discovery/evidence, not
immutable pins. License evidence was rechecked where possible on
2026-11-29; some entries only have earlier survey or repository-level
evidence and must be reconfirmed. These are editorial judgments from
available contents/structure and stated audience, not experimentally
measured learner outcomes or chapter-by-chapter verification. Do not
conflate breadth with teaching quality.

Breadth: 5 = comprehensive for the stated audience/domain (not all Python);
4 = broad introductory course/reference; 3 = medium or substantial
subset; 2 = compact tutorial or workshop; 1 = narrowly scoped material.
Didactic scores (1–5, approximate): clarity/mental models, sequencing,
worked examples, practice, feedback, problem-solving, learner independence
and fit to intended audience. A 4.5 scientific or existing-programmer
resource is not equivalent to a 4.5 absolute-beginner textbook.
Lower confidence where only outline/repository was inspected.
Priority A = intake first; B = selective supplement; C = conditional
or low-priority intake. Evidence: E = explicit publisher/author content
grant identified; R = repository-level or code license, scope needs review;
H = historical/mixed/ambiguous version or scope; P = earlier survey claim
requires exact verification. Every candidate still requires asset pin,
third-party clearance and technical/didactic review.

## 5. Textbooks, courses and tutorials (21 candidates)

| ID / source and evidence | License/scope | Breadth / didactic | Audience, strengths, weaknesses and use | Priority |
| --- | --- | --- | --- | --- |
| S01 [Programming Foundations, TU Delft](https://interactivetextbooks.tudelft.nl/programming-foundations/); [3rd ed., 2026, Nikolina Šoštarić & Leander A. Lutze](https://books.open.tudelft.nl/home/catalog/book/290); [2nd ed.](https://books.open.tudelft.nl/home/catalog/book/236); [2024 ed.](https://doi.org/10.59490/tb.102) | E: CC BY 4.0 on current publisher edition; pin specific edition, figures and demos | 4–5 / 4.5 | Designed for no prior coding, natural sciences. Graded exercises, worked examples and practical progression; scientific context and newer AI activities may need adaptation. Main syllabus and differentiated practice. | A |
| S02 [Introductory Python, UC San Diego COGS 18](https://introductorypython.github.io/docs/index.html) (Tom Donoghue, Shannon Ellis and contributors) | E: explicitly CC BY 4.0 on course materials | 4–5 / 4.5 | University beginner notebooks, labs, assignments, algorithmic thinking, debugging/style/testing and projects. Strong practical course structure; adapt Jupyter/course grading assumptions. | A |
| S03 [A Whirlwind Tour of Python, Jake VanderPlas](https://jakevdp.github.io/WhirlwindTourOfPython/); [notebooks](https://github.com/jakevdp/WhirlwindTourOfPython) | E: CC0 1.0; author requests courtesy attribution; 2016 O'Reilly, ISBN 978-1-491-96465-1 | 4 / 4.5 for existing programmers | Excellent concise treatment of names/objects, operators, data structures, functions, iterators, generators, modules and regex. Assumes programming experience, little guided beginner practice and no full class/file curriculum; update version-specific examples. | A |
| S04 [Programming for Computations – Python, Svein Linge & Hans Petter Langtangen](https://doi.org/10.1007/978-3-030-16877-3), 2020 | E: CC BY 4.0 publisher book | 4–5 (scientific) / 4.5 | Gentle scientific problem solving, derivation and verification/test frameworks; Python 3.6-era and mathematical context. Adapt select numerical and testing tasks rather than require mathematics. | A/B |
| S05 [Official Python Tutorial](https://docs.python.org/3/tutorial/); [license](https://docs.python.org/3/license.html) | E: PSF License v2 documentation; code examples/recipes dual PSF/0BSD from 3.8.6, inspect exceptions | 5 language / 3 for novices | Authoritative, extensive syntax/semantics, classes, modules, errors, libraries; assumes general programming knowledge, little scaffolding or assessment. Technical authority and reference, not sole beginner course. Pin actual Python version. | A |
| S06 [Google's Python Class, Nick Parlante / Google](https://developers.google.com/edu/python/) | H/E: class statement CC BY 2.5; site footer CC BY 4.0 and Apache 2.0 code samples except noted; determine which applies to exact asset and keep notice | 2–3 / 4 for existing programmers | Two-day intensive class with written sections, exercises and videos, strings/collections/files/regex. Assumes some programming; modernize version-specific code. Videos/downloads independently review. | B |
| S07 [OpenStax Introduction to Python Programming, original 2024 PDF](https://files.znu.edu.ua/files/Bibliobooks/Inshi83/0062670.pdf), Udayan Das, Aubrey Lawson, Chris Mayfield, Narges Norouzi; [current online book](https://openstax.org/books/introduction-python-programming/pages/1-introduction) | H: earlier survey reported original 2024 CC BY 4.0; exact bytes not yet reproduced/pinned. CURRENT online CC BY-NC-SA 4.0 and AI-use restrictions, excluded. See detailed historical-edition rules below. | 5 / 4.5 | ~414 pages, 15 chapters, professionally developed conventional intro, worked examples, comprehension checks, exercises, answer key, errors, OOP/recursion/files/data. Excellent broad spine if exact original bytes are cleared. Proprietary Wiley runner excluded. | A conditional |
| S08 [Python Self-Study Course, University of Stuttgart](https://www.student.uni-stuttgart.de/en/digital-services/skillup/python-self-study-course/); [German](https://www.student.uni-stuttgart.de/digital-services/skillup/python-selbstlernkurs-fuer-studierende/) | E/P: university explicitly CC BY; earlier survey 4.0, verify exact version and rights from ZOERR asset | 5 / 4.5 | EN/DE, 8 modules, nearly 80 videos and notebooks, 100+ mini-exercises and solutions; strong self-study course through scientific packages/OOP. Verify each video/notebook; access outside university via ZOERR. Excellent bilingual source. | A |
| S09 [futurecoder, Alex Mojaki and contributors](https://futurecoder.io/); [source](https://github.com/alexmojaki/futurecoder) | R: MIT candidate for repo content; verify course-text and translation scope, third-party debugger dependencies separately | 3 / 5 for novices | Outstanding interactive predict/run, incremental hints, Parsons problems, feedback and debugging tools; intentionally focused subset rather than reference. Use activity designs and individually cleared steps, not entire dependency stack. | A |
| S10 [Python Basics, cusy](https://python-basics-tutorial.readthedocs.io/en/latest/) | E: book explicitly BSD-3-Clause | 4 / 4 | Practical introduction and professionally oriented reference including development practices. Less guided active feedback, adapt setup/tools and advanced context to app. | A/B |
| S11 [Introduction to Scientific Programming with Python, Joakim Sundnes](https://sundnes.github.io/python_intro/); [publisher DOI](https://doi.org/10.1007/978-3-030-50356-7); [Simula grant](https://www.simula.no/intro-scientific-programming-python); [source](https://github.com/sundnes/python_intro) | E: 2020 book CC BY 4.0; verify updated/supplemental repo assets | 4 / 4 | Compact ~148 pages plus front matter, example-driven, basics, classes, files, plots, NumPy; mathematically oriented. Useful scientific and data variants; not main path. | B |
| S12 [Scientific Python Lectures](https://lectures.scientific-python.org/); [license/authors](https://lectures.scientific-python.org/about.html); [repo](https://github.com/scipy-lectures/scientific-python-lectures) | E: CC BY 4.0 all code/material per project, preserve authors file and exceptions | 5 scientific / 4 | Modular rigorous scientific stack, basic language through advanced NumPy, debugging, optimization, packages. Dense for complete beginners; optional science track after basics. | B |
| S13 [Programming with Python, Software Carpentry (inflammation)](https://swcarpentry.github.io/python-novice-inflammation/); [license](https://swcarpentry.github.io/python-novice-inflammation/LICENSE.html) | E/P: instructional CC BY 4.0, software MIT unless otherwise noted; confirm pinned lesson/data | 3 / 4.5 | Problem-driven workshop, arrays/data, functions, defensive programming and debugging. Designed for instructor-led workshop; adapt scaffolds to self-study, check data and package requirements. | A/B |
| S14 [Plotting and Programming in Python, Software Carpentry (gapminder)](https://swcarpentry.github.io/python-novice-gapminder/); [license](https://swcarpentry.github.io/python-novice-gapminder/LICENSE.html) | E: instructional CC BY 4.0, code MIT except otherwise noted; dataset separate review | 3 / 4.5 | Motivating real data, plotting and practical tasks; modular workshop, early pandas and notebook assumptions. Use data path and lesson objectives/assessment design. | A/B |
| S15 [Introductory Python, Avans Hogeschool](https://tess.elixir-europe.org/learning_paths/introductory-python), Helena Rasche & Bazante Sanders | E: learning path CC BY 4.0; linked lessons require own license review | 4 / 4 (provisional) | Eight-week modular course, easy to rearrange. Useful organization and data exercises; avoid assuming the aggregator grant licenses every linked asset. | B |
| S16 [Introduction to Python, Galaxy Training Network](https://training.galaxyproject.org/training-material/topics/data-science/tutorials/python-basics/tutorial.html), Maria Christina Maniou, Fotis E. Psomopoulos, Carpentries | E: tutorial content CC BY 4.0 | 2 / 4 | ~5-hour hands-on intro with notebook and questions; strong applied lesson format, limited breadth and platform context. | B |
| S17 [Python for Humanists, Caltech](https://software.library.caltech.edu/python-humanities-lesson/); [license](https://software.library.caltech.edu/python-humanities-lesson/license/) | E: instructional CC BY 4.0, example programs MIT unless noted; adapted Carpentry, retain chain | 2 / 4 | ~3-hour no-prerequisite workshop, CSV, pandas, summaries, plots; non-math context is valuable, limited depth and older examples. Check datasets and network dependencies. | B |
| S18 [Microsoft Python Course, Dmitry Soshnikov](https://github.com/microsoft/python-course); [MIT notice](https://github.com/microsoft/python-course/blob/main/LICENSE) | R: MIT software and associated docs; check notebook/media scope; archived 2026-06-11 | 2–3 / 3.5 (provisional) | Self-driven bootcamp notebooks, functions/conditionals/loops. Useful supplementary examples; assess maintenance/version, gaps and original assets. | B |
| S19 [Python Foundation / IT1009C, Isaac K. Nti](https://github.com/ntious/python_foundation) | E: educational materials CC BY 4.0; code MIT; verify OER_LICENSE and asset terms | 3 / 4 (provisional) | 12 modules, utility-first notebooks, mixed computing/non-computing learners, instructor and assessment guide; promising but not fully worked through. | B |
| S20 [Python for Beginners, Homaira Mohammadi](https://github.com/homaira-mohammadi/python-for-beginners) | E: 2026 course explicitly CC BY 4.0 including lessons, slides, notebooks, exercises and solutions; Python logo excluded | 2–3 / 4 (provisional) | Ten lessons, progressive exercises/solutions and project, predict-output prompts. Newer small repo; review full content, accuracy and media. | B |
| S21 [Introduction to Python, NFDI4Earth, Farzaneh Sadeghi](https://edutrain.nfdi4earth.de/courses/course-v1%3ANFDI4Earth%2B20230827PO%2BSelf-Paced/about) | E: modified content CC BY 4.0, underlying Whirlwind CC0; preserve chain | 4 / 4 | Whirlwind adaptation with classes, syntax, semantics, exceptions, idioms and science tools; intended novice on-ramp. Reconcile with S03 rather than duplicate, check GitLab source and prerequisites. | B |

### OpenStax historical-edition rule (S07)

The earlier survey reported that the linked 2024 digital PDF contains a
copyright page identifying Rice University, CC BY 4.0, digital ISBN
978-1-961584-45-7 and original publication year 2024. The current audit did
not reproduce those bytes: retrieval exceeded the tool's size limit, and
the earlier rendering attempt was unsuccessful. Keep the source conditional
until the complete copyright page, edition, asset exceptions and SHA-256
are captured and reviewed. Preserve that edition, pages and source hash,
and verify the precise text/illustrations actually present in it. The
earlier survey also reported a requirement for the phrase **Access for
free at openstax.org.** on every applicable digital page/view or printed
page when redistributing the textbook or parts; verify the exact notice
and its scope before admission.
Preserve the other required copyright, title, source, license and changes
notices as well. The publisher's current [licensing information](https://help.openstax.org/s/article/Licensing-information-of-OpenStax-textbooks)
and [current preface](https://openstax.org/books/introduction-python-programming/pages/preface)
state NC-SA and the current online book has explicit LLM/AI ingestion
restrictions. Do not ingest, adapt or import that current online version;
do not mix newer text with original edition by assuming identical rights.
An earlier valid CC BY grant is generally irrevocable if conditions are
met ([Creative Commons FAQ](https://creativecommons.org/faq/#what-happens-if-the-author-decides-to-revoke-the-cc-license-to-material-i-am-using)),
but this does not establish that every page/asset has that grant.
Retain original evidence and resolve any issue with publisher/rights
review before publishing. The integrated OpenStax Python Code Runner is
Wiley proprietary; logos and trademarks are not granted. Reimplement
executable activities using Brickwright's own runtime rather than copying
runner/media. If original edition admission fails, use Delft/UCSD and
original material instead; no dependence on OpenStax for release.

## 6. Reusable components, exercise banks and HOWTOs (7 candidates)

| ID / source and evidence | License/scope | Breadth / didactic | Strengths, limitations and planned use | Priority |
| --- | --- | --- | --- | --- |
| S22 [Exercism Python Track](https://github.com/exercism/python); [MIT notice](https://github.com/exercism/python/blob/main/LICENSE) | R/E: MIT track, explicitly acknowledges Python docs PSF/0BSD; review problem specs/test dependencies and exact contributors | 5 exercise bank / 4.5 for practice | Many concept and practice exercises, syllabus tree, instructions, tests and solutions. Excellent behavior-based assessment and alternatives; not a full expository textbook. Review each exercise, modern supported versions and problem-spec chain. | A |
| S23 [Python Koans, Greg Malcolm/contributors](https://github.com/gregmalcolm/python_koans) | R: MIT-LICENSE; port of Ruby Koans, preserve inherited notices | 3–4 / 4 for test-based practice | Fill/repair tests, incremental semantics; powerful for reading and testing but weak independent projects and novice exposition. Check current compatibility. | A/B |
| S24 [Learn Python, Oleksii Trekhleb](https://github.com/trekhleb/learn-python); [MIT notice](https://github.com/trekhleb/learn-python/blob/master/LICENSE) | R: MIT, copyright 2018 Oleksii Trekhleb; check borrowed excerpts/references | 4–5 example bank / 3.5 | Topic-organized runnable annotated scripts, assertions, types/functions/classes/files/stdlib. Good searchable example bank; little structured learner progression/assessment. Validate code rather than assume assertion correctness. | A/B |
| S25 [Microsoft Python for Beginners sample repository](https://github.com/microsoft/python-for-beginners) | R/H: MIT repo; videos separately licensed; archived 2026-06-11; current visible root contains LICENSE and minimal template files, not a verified populated example bank | 1 verified / not rated | Earlier survey identified sample code; current listing does not establish usable examples. Locate and verify historical exact revision or substitute S18/S24. Do not count content without evidence. | C |
| S26 [Python documentation HOWTOs](https://docs.python.org/3/howto/); [license](https://docs.python.org/3/license.html) | E: PSF License v2, code dual PSF/0BSD from 3.8.6, exceptions | 5 reference / 4 for existing programmers | Authoritative focused idioms, recipes and technical depth; not a novice sequence. Use semantic verification, selective explanations and advanced reference. | A/B |
| S27 [Programming Historian lessons](https://programminghistorian.org/en/lessons/); [author guidelines](https://programminghistorian.org/en/author-guidelines), [about](https://programminghistorian.org/en/about) | E: submissions CC BY 4.0 per guidelines; verify exact historical lesson/translation and third-party data/media | 3 topical / 4.5 for applied lessons | Peer-reviewed task-oriented digital humanities, text/data/files/web work. Diverse examples; external services/older APIs and dependencies may need replacement, not a linear language course. | B |
| S28 [Python for Everybody course materials, Charles R. Severance](https://www.py4e.com/materials) | H: site says nearly all course materials CC BY; audio explicitly CC BY 4.0; repo software/content CC or Apache 2.0; textbook CC BY-NC-SA 3.0 with specific additional permissions, excluded unless separate qualifying grant for exact item | 4 course / 4.5 conditional | Strong accessible input/text/data course, slides/recordings/examples and grading infrastructure. Identify exact permissive slide/code/task grants; do not copy textbook, dependent exercises or hosted autograder just because site advertises openness. | B conditional |

The official tutorial and HOWTOs are the same PSF documentation family;
Carpentries and NFDI4Earth have related source chains; do not count
overlapping material as distinct corpus items. S25 is retained for
transparency but not treated as an available example bank.

## 7. Coverage comparison and recommendation

Qualitative coverage matrix (S = substantial, P = partial, – = not focus).
This is a coarse editorial map, not a chapter audit; source contents can
change, pin and re-evaluate. Carpentries groups the two workshops. Correct
the curriculum's gaps with original/admitted complementary material.

| Topic | OpenStax 2024 | Delft | UCSD | Whirlwind | PSF tutorial | Carpentries | Scientific lectures |
| --- | --- | --- | --- | --- | --- | --- | --- |
| Basic syntax / values | S | S | S | S | S | S | S |
| Control flow | S | S | S | S | S | S | S |
| Data structures | S | S | S | S | S | P | S |
| Functions / scope | S | S | S | S | S | S | S |
| Classes / objects | S | P | S | – | S | – | S |
| Files / I/O | S | P | P | – | S | S | S |
| Errors / debugging | S | P | S | P | S | S | S |
| Testing / code quality | P | P | S | – | P | S | S |
| Algorithms / problem solving | S | S | S | – | P | P | P |
| Iterators / advanced idioms | P | P | P | S | S | – | S |
| Scientific computing | P | S | P | P | – | S | S |
| Structured learner practice | S | S | S | – | – | S | P |

Prioritize:
1. Main syllabus: Delft and UCSD, with original OpenStax only if exact
   historic edition cleared. Stuttgart is particularly useful for EN/DE.
2. Conceptual explanations: Whirlwind (CC0, requested credit) and official
   Python docs for technical verification.
3. Scaffolding: futurecoder's prediction/hints/Parsons/trace design,
   Carpentries' objectives and authentic problem-driven lesson structure.
4. Exercise banks: Exercism, Koans, Trekhleb, Delft and UCSD practice;
   evaluate alternate solutions and tests.
5. Practical software design: UCSD/cusy; scientific applications:
   Linge/Langtangen, Sundnes and Scientific Python Lectures.
6. Original Brickwright programs, circuits, robots, games and
   cross-language comparisons to bridge from abstract syntax to visible
   behavior, with exact capability and licensing evidence.

Collectively the candidate sources appear sufficient for virtually all
core topics and substantial intermediate topics; they are not exhaustive
of Python or of the world's OER. The survey is English-focused with some
German materials, not a global search. Additional discovery:
[PSF education resource directory](https://education.python.org/resources/resource/list),
[Open Textbook Library](https://open.umn.edu/opentextbooks),
[OER Commons](https://oercommons.org/), [ELIXIR TeSS](https://tess.elixir-europe.org/),
[OERSI](https://oersi.org/), [FreeTechBooks Python](https://freetechbooks.org/category/programming-scripting/python/),
ZOERR and university repositories. Aggregators are discovery tools, not
licensors. Seek more resources if a concept, audience or translation
gap remains; do not treat this inventory as exhaustive.

## 8. Exclusions and license traps

These are earlier survey exclusions or conflicting-license warnings.
The exact edition matters; do not claim every historical or future
edition is necessarily excluded. Do not copy or adapt material merely
because it appears in the table. Recheck exact item only if an independent
qualifying license grant is found.

| Work / discovery link | Exclusion or review reason |
| --- | --- |
| [Current OpenStax Python online](https://openstax.org/books/introduction-python-programming/pages/preface) | CC BY-NC-SA, separate AI conditions; original 2024 PDF is a distinct candidate |
| [Think Python](https://greenteapress.com/wp/think-python/) | CC BY-NC on relevant modern edition; older editions may differ (e.g. copyleft); no blanket permissive admission |
| [Python for Everybody textbook](https://www.py4e.com/book) | CC BY-NC-SA 3.0 with additional permissions; do not confuse with individually permissive course assets |
| [Helsinki Python Programming MOOC](https://programming-26.mooc.fi/) | CC BY-NC-SA 4.0 in surveyed version; verify any different edition separately |
| [MIT OpenCourseWare introductory Python](https://ocw.mit.edu/) | CC BY-NC-SA generally; course-specific exceptions need independent proof |
| [A Byte of Python](https://python.swaroopch.com/) | CC BY-SA |
| [How to Think Like a Computer Scientist](https://openbookproject.net/thinkcs/python/english3e/) | GFDL/share-alike depending on edition |
| [Foundations of Python Programming, Runestone](https://runestone.academy/ns/books/published/fopp/index.html) | GFDL in surveyed material |
| [Python Like You Mean It](https://www.pythonlikeyoumeanit.com/) | CC BY-SA 4.0 |
| [Wikibooks Python Programming](https://en.wikibooks.org/wiki/Python_Programming) | CC BY-SA 4.0 |
| [Composing Programs, John DeNero](https://www.composingprograms.com/) | CC BY-NC-SA |
| [QuantEcon Python lectures](https://python.quantecon.org/) | CC BY-SA 4.0 in surveyed edition |
| [Introduction to Python for Computational Science and Engineering, Hans Fangohr](https://github.com/fangohr/introduction-to-python-for-computational-science-and-engineering) | CC BY-NC 4.0 text |
| [100 Page Python Intro](https://github.com/learnbyexample/100_page_python_intro) | Text CC BY-NC-SA, examples MIT; only individually verified MIT code candidate, not text |
| Programming with Python, Thomas Weise | Text CC BY-NC-SA, examples GPL-3.0 in survey |
| [Exploring Computer Science, Ian Finlayson](https://ianfinlayson.net/) | Conflicting CC BY and CC BY-NC-SA notices in survey; quarantine until exact version/asset resolved |

## 9. Intake implementation checklist

For each source: capture immutable revision and evidence; record authors and
attribution; inspect separate asset rights and upstream chains; select
exact candidate components; map to syllabus and prerequisites; write a
source/asset approval record; adapt with change record and translate;
test on declared runtime; review language, instructional quality and
licensing; generate credits and pack; verify copy/download/print/offline/
project distribution. No new import of external course content before
EDU-1/7 gates. Build scripts may gather candidate metadata, but never
auto-approve a repository because of license detection.

Initial survey did not execute every example, complete every exercise,
inspect every third-party asset, or measure learning outcomes. Scores
are qualitative editorial assessments. Historical edition checks,
per-asset scope, pinned revisions/digests, all notice text and legal
exceptions remain open. No source material is copied into the shipped
app by this planning document. Treat source licensing and execution
qualification as independent required gates.
