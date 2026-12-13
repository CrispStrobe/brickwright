# Stop sibling media transfers when a machine boot fails

- Owner: Codex
- Status: Active
- Base: a5961e53c285559722c9cb64c159c05070406ec4
- Scope: Activation of boot images and mounted files in activate.js and its tracked mirror. Includes child transfer cancellation, slot-specific diagnostics, and focused tests. Saved-machine storage, library exports, native downloads, and Circuit TFT support are separate.
- Qualification: Reproduce a stranded transfer after a rejected slot on the old loader and verify cancellation, retry, and valid multi-image launches in Node.
