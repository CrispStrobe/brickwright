# Scope serial transcripts to their Controller session

Done. Codex Code and Media Lab session.
Worktree /tmp/bw-terminal-transcript.KTBLUD/app. Base e67d9f049b72c3480ca64a27dc7e884b779b4494.

MACHINE-04. Own the plain serial transcript state in machine-terminal.jsx and its regression test. Preserve the existing raw terminal and machine launch paths.

The rendered serial regression failed on the base commit and passed with the
fix. All 11 serial, pointer and file-operation checks passed without a browser.
The broader pane suite had two identical failures on the unchanged base, in
the Scratch/device portal assertions. Hosted qualification is pending.
