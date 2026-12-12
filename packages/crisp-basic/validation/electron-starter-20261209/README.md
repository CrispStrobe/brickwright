# Electron-inspired starter qualification — 9 December 2026

The [machine-readable record](qualification.json) identifies the host, runtime
hashes, source hashes and observed results. It records **93 passing collection
checks**, plus repository baseline, native and CI-contract checks. These groups
overlap where the collection tests are also part of a repository gate; their
counts must not be added as independent coverage.

The full SDL checks inject keyboard input into the actual interpreter, read
rendered BMP frames and record samples from its audio mixer. The packaged menu
checks load the generated binary programs through real CHAIN operations; they
do not replace the child programs with stubs. Manual inspection of the newly
generated screenshots also corrected caption clipping, cursor trails, river
labels and route markers. It did not compare those frames with the originals.

The repository compiler census continues to include every new source. Its four
headless profiles produce 72 explicitly reviewed starter refusals. Full SDL
execution is established by its own tests rather than inferred from that census.

For build instructions and repeatable commands, see the
[collection README](../../examples/electron-starter/README.md).
The [provenance record](../../examples/electron-starter/PROVENANCE.md) documents
independent authorship and descriptive references. This runtime evidence does
not qualify an original Electron, establish historical fidelity or prove
browser/Brickwright delivery.

## Later original-screen review

The [visual comparison](../../examples/electron-starter/VISUAL-REVIEW.md) records
the original captures actually inspected after implementation. It identifies
BYE, reconciles nineteen names, and documents the differences and missing
references. The historical count and no-original-screens statements in
`qualification.json` describe the earlier implementation/test stage; they are
superseded for the research record by this review. Its recorded BASIC source
hashes and runtime results are unchanged. Reference image hashes are in
[visual-reference-index.json](visual-reference-index.json); the historical
image files themselves are not checked into or packaged with the project.

After the inventory/documentation update,
`node --test tests/electron-starter-source.test.mjs tests/electron-starter-package.test.mjs`
passed all **23 checks**. This verifies the nineteen-name/eighteen-implementation
distinction and reproducible packaging with the new review document; it is not
a historical-image matching test. All eighteen BASIC sources still match the
earlier qualification hashes, and all seventeen downloaded reference images
match the new visual index.
