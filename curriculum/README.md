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
