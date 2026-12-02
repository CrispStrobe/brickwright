# DeSmet C publisher downloads

Owner: Codex. Status: DONE in this candidate.
Worktree: /tmp/bw-desmet-download.6fycfy.
Base: 08ee39dc62c77e7fdc55ac4b699af1de3ce45ca1.

Scope: DeSmet-only native artifact catalog, machine launch and floppy preparation, shared FAT helpers needed for the ELKS media, focused tests and Media Lab roadmap.

Desktop resolves the two original ELKS 0.9.2 images through the existing
native downloader. The browser accepts the two original files locally
because the publisher's asset responses lack CORS headers. A selected
prepared or saved work disk takes precedence in both cases. The app builds
the work floppy in memory with its FAT helpers and verifies the result's
boot sector, startup, and compiler files before entering the guest.

Local proof: 78 focused tests plus 18 fetch-pinning tests passed. The rendered
Machines route with the production PC/XT runner selected both pinned desktop
artifacts, compiled 42, then 48, and rejected bad C without leaving an old
executable. The local-only route accepted both release images, booted the
sample and reopened an edited export with downloads disabled. The desktop
transport was exercised through a stub returning the original verified bytes.
