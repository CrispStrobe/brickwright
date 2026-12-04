# Update a Brickwright dependency

Start with the change in its owning repository. Use a reviewed upstream
commit and compare it with the current pin in
[`vendor-pins.json`](../vendor-pins.json). Read the whole range being adopted
so you can spot changes to interfaces, examples, or generated files that
were outside the original fix.

| What is being updated | How Brickwright consumes it |
| --- | --- |
| `bw-board` or `bw-circuit-ui` | npm installs the package at an exact Git commit in both the root and GUI |
| `sb3-creator` | Sync the compiler and shared gallery from the same commit, then review the overlay and its mirrors |
| An ACK, Cowgol, or CrispBASIC compiler bundle | Use that bundle's staging and verification workflow for the exact release input |

For a shared example update, follow [Circuit example authoring](CIRCUIT-EXAMPLE-AUTHORING.md#adopt-the-source-revision).
For compiler bundles, see the [compiler qualification reference](ACK-EXECUTION-QUALIFICATION.md#stage-a-released-compiler-package).

## Move a board or circuit package pin

From the Brickwright root, use Node.js 22. Set `BW_BOARD_SHA` to the reviewed
40-character commit for a board update, then run:

```sh
npm run pin:packages -- --set "bw-board=$BW_BOARD_SHA"
npm run integrate
(cd packages/scratch-gui && npm install --ignore-scripts --legacy-peer-deps --no-audit --no-fund)
```

For a circuit package update, use `bw-circuit-ui` and its commit in the
first command. The pin command updates the root manifest and lockfile.
Integration derives the GUI manifest. The GUI install refreshes that
directory's lockfile and packages. Review both lockfiles for the expected
repository and commit.

## Verify the installed packages

`npm run pin:packages:check` checks the root package metadata. The
`pinned-packages` test also checks the tracked GUI manifest and lockfile.
To compare the installed package files with the pinned Git objects, supply
trusted local Git repositories containing those objects:

```sh
node scripts/pin-packages.mjs --verify-installed \
  --source bw-board=/path/to/bw-board \
  --source bw-circuit-ui=/path/to/bw-circuit-ui \
  --installed-root node_modules \
  --installed-root packages/scratch-gui/node_modules
npm run gen:package-notices
npm run verify:package-notices
```

The verifier also checks that each Circuit UI install resolves its sibling
Board engine. See [package provenance](PACKAGE-PROVENANCE.md) for what the
comparison covers and how to interpret failures.

## Refresh the generated files and run the affected workflow

For a Board update, run the census from a checkout at the new pin. Refresh
the language/device matrix after the census. Check the shipped i8086 ROM
provenance and regenerate it using the listed sync tools when applicable.

```sh
npm run gen:census -- --dir /path/to/bw-board
npm run gen:8086-report
npm run gen:matrix
```

The [vendoring checklist](VENDORING-REGIME.md#what-a-pin-move-strands--the-checklist-measured-2026-09-15)
lists the other pin-linked artifacts and their generators. Review generated
files and tracked mirrors together. Keep the original measured revision in
historical test receipts.

Run the relevant emulator, compiler, or circuit example with the new
dependency. In the PR, give both pins, the changes carried in that range,
the affected route, and the result you verified.
