# Qualify periodic updates in the Linux Arcade AOT probe

- Owner: Codex.
- Worktree: /mnt/volume1/brickwright-microbit-uart-integration.
- Base: 541d919d.
- Status: Done.
- Scope: NA-03b periodic updates in the existing Linux Arcade AOT probe and focused tests, fixture, and probe documentation. Owns only the probe paths covered by the earlier values lane. Excludes SDK-wide scheduling, full actor lifetime, and product routing.
- Qualification: Advance authored timed state without blocking SDL input, verify bounded native timing and rejection of unsupported callbacks, and compare the compiled game and firmware with pinned PXT.
- Evidence: All 23 focused tests passed. Seven timed SDL frames matched pinned PXT, the SAMD51 firmware compiled, and a delayed native frame fired each timer only once. The normal SDL build responded to a keyboard event under Xvfb while its timers kept running. See [the reproduction steps](../docs/ARCADE-LINUX-AOT-PROBE.md#periodic-updates).
