# Controller file downloads keep their owner through the native handoff

Owner: Codex Media Lab continuation. Worktree: /private/tmp/bw-controller-native-export.aayvIe/app.
Base: 45b6bf45c8b7fec54223ce3e27be465fd6165a69. Branch: fix/controller-native-file-ownership-dec6.
Status: active.

Scope: optional ownership callback on download-blob.js, tracked mirror,
use it when Controller extracts a file, and cover browser fallback and
the asynchronous native save/share handoff. Spectrum snapshot feature
and whole-disk export have separate lanes.
