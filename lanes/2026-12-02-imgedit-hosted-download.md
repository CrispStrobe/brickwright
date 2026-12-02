# ImgEdit download in Machines

- Status: DONE in this candidate
- Owner: Codex Media Lab session.
- Base: a45eeb16cf0b4ac5a249a4f3e800769801b39696.
- Worktree: /tmp/bw-imgedit-check.22R0qS/app.
- Scope: ImgEdit-only entries in DOS guest download JS and desktop allowlist, focused downloader tests, the ImgEdit UI probe and ImgEdit roadmap row. Media Lab archive in PR #120.

The Media Lab archive at bc9ae6b01598cce3eef4472a316cce98f7262e01 matches the original FreeDOS ZIP
and retains its source and original notice. All 55 focused tests passed.
A headless launch fetched the media with the production downloader, booted the
pinned 386, painted and saved one pixel, then showed that same pixel after
reboot from the exported floppy. The rendered UI probe covers the no-file
route and still needs a browser run.
