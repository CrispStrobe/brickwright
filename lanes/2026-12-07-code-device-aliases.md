# Resolve Pseudocode device aliases in Code

Done in the candidate. Codex Code/Media Lab session used the isolated worktree
/tmp/bw-code-device-aliases.pAnmSS/app at base 01d9f44c7.

Scope covers Code source target resolution, the editor's target access, their
app mirrors and focused tests. Hosted CrispBASIC run 47775874086 lost the BASIC
tab after authoring DEVICE UNO because the editor read the alias as a machine ID.

The Code source-document and language-profile suites passed 34 tests on
Node 22. The Uno regression failed when source alias resolution was removed.
Both edited JSX modules parsed. Hosted qualification is pending.
