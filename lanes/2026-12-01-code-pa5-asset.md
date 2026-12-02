# Give the STM32 PA5 Code example an app-owned asset

Owner: Codex Media Lab continuation. Status: DONE candidate.
Base: da9dc0b5341b5e6cd97acbc79d4b3fcc693c39d8. Isolated worktree: /tmp/bw-code-pa5-asset.4lVwqM.
Implementation branch: fix/code-pa5-asset.

Scope: the STM32 PA5 Code bench file, its loading URL, app mirrors and
focused regression controls. Correct the gallery freshness failure by placing
the built-in Code example asset outside the supplier-owned examples tree.
Keep the circuit data, upstream pin and gallery checker intact.

Claim #2032 landed first. The exact upstream gallery reported one orphan
before the move and zero stale files or orphans afterward. The bench kept
the same SHA-256. Fifty-five focused tests passed, including fetching the
new URL, passing the actual circuit to the editor, and running the STM32
image until PA5 lights the seated LED. The hardware example inventory test
now includes the nine published targets. Hosted qualification is pending.
