# Capture a Brickwright diagnostic log

Use the **Debug log** when an action fails to load, select a machine or
profile, or start a run. It records app events and their outcomes while
capture is enabled. A single reproduction is usually enough to show which
step the app reached.

## Capture one reproduction

1. Save your work. Open **Settings → Debug log…**, select **Capture
   diagnostics**, then choose **Clear** to start with an empty log.
2. Close the dialog and repeat the steps that produce the problem. Keep the
   machine, language, and profile that produced the original result.
3. Reopen **Debug log**. Leave **Filter** empty to copy the full log, or
   search for an example ID, machine, or area such as `[examples]` or
   `[code]`. **Copy** copies the visible lines. If clipboard access is
   unavailable, the dialog selects those lines for Ctrl+C or Command+C.
4. Paste the result into a text file or your report. Review the copied
   lines before sharing them, especially any native log messages or local
   identifiers. Turn off **Capture diagnostics** when you are finished.

The log keeps the latest 500 entries in memory. A reload clears the entries
and can retain the capture setting. Copy the log before restarting the app.

## Include the context needed to reproduce it

- Record your app version from **Settings → About Brickwright…** and whether
  you used the web editor or an installed app.
- Include the example title or ID, machine, language, Run profile, and the
  exact action you took. For a machine switch, include both machines.
- Describe what you expected and what appeared in Code, Controller, or
  Circuit. Include the compiler message or guest output when it is relevant.
- When a saved state is needed, attach a shareable project or a smaller
  reproduction. See [Project files](PROJECT-FILES.md) for what an `.sb3` holds.

For example, to report a stale Controller face after switching machines,
capture the original example load, the machine and profile change, and the
first **Run** after the change. Note which face appeared and which board you
expected to see.

## Save other evidence when applicable

Use **Debugger → History → Export session** on a supported target to save
an execution recording with checkpoints. A **Debug log** is for app actions.
A [debugger session](DEBUGGER-WORKFLOWS.md#record-inspect-and-replay) is for
machine execution. For circuit readings or robot motion, see the
[Circuit guide](CIRCUIT-WORKFLOWS.md) or
[Robot Lab measurement guide](ROBOT-LAB-WORKFLOWS.md#record-a-measurement).
For Bluetooth setup and the adapter self-test, use
[Connection diagnostics](HARDWARE-CONNECTIONS.md#diagnose-a-missing-device).
