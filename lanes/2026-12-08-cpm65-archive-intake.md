# CP/M-65 local archive and saved disk intake

- Owner: Codex
- Status: Done (published candidate pending landing)
- Base: f479dc0f8f70fe2bc50d614e8c9737cce1212352
- Worktree: /tmp/bw-cpm65-media.g1BLJ5/app
- Scope: CP/M-65 and Pascal-M archive admission, saved disk ownership, extraction cancellation and focused tests in kim1-cpm65.js. Excludes Code ASM staging, Controller, Machines dialog and board engine changes.

- Verification: 205 passing tests, including 20 archive and timer cases. Eighteen of those cases fail with the prior code and timer shims.
- Media proof: SPI SD, Corsham DSK, and K-1013 each loaded the matching verified development ZIP by download and as a local selection. Each Pascal-M ZIP loaded by local selection and after recompression.
- Guest proof: Corsham DSK and K-1013 booted the Pascal-M sample, printed 42 and 48 from edited Code, refused invalid programs, and ran the saved 48 program after a cold reopen. SPI SD booted the sample and printed both edited results.
