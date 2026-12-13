# Stop sibling media transfers when a machine boot fails

- Owner: Codex
- Status: Done
- Base: a5961e53c285559722c9cb64c159c05070406ec4
- Scope: Activation of boot images and mounted files in activate.js and its tracked mirror. Includes child transfer cancellation, slot-specific diagnostics, and focused tests. Saved-machine storage, library exports, native downloads, and Circuit TFT support are separate.
- Qualification: Reproduce a stranded transfer after a rejected slot on the old loader and verify cancellation, retry, and valid multi-image launches in Node.
- Evidence: All 13 cancellation regressions failed on the original activation code. All 358 focused checks passed, including the live xv6 filesystem reopen and three pinned ACK DOS programs. A loopback HTTP run observed the disk connection close after its companion BIOS returned 404, then retried under the same owner.
