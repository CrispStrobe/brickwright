# Preserve machine manifest execution mode

- Owner: Codex.
- Worktree: isolated Brickwright checkout on PortableSSD.
- Base: f76cbc71bbf14e3987897bd517de52a7a85bd059.
- Status: DONE.
- Scope: preserve authored execution mode and Circuit example reference through Machines import and launch. Focus on the media manifest importer, the Machines modal and focused checks. No simulator, dependency pin, or Circuit solver changes.

The media importer preserves the declared route and circuit reference, and saved and catalog launches use the same Circuit handoff. The six-file focused run passed 116 checks with eight optional IndexedDB checks skipped. The overlay and tracked mirrors matched.
