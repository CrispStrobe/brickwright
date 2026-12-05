# macOS IDE resource-layout design and bounded ZIP support

Baseline: `9d802f3497dc347d0bfa4a6e320c2103281eda3b` (PR #78).
This checkpoint implements internal-link archive/signature handling. The
application mapper, original IDE entry identity and native IDE executions are
separate implementation and qualification steps.

## Layout contract

The exact pinned BBCSDL `src/bbcsdl.c` at
`6c302988ee2a08c5f9a65fa3eb8e76bcacc6079f` initializes `szLibrary` from
`SDL_GetBasePath()` and appends `lib/`. SDLIDE uses `@lib$` for BASIC libraries
and fonts, `@lib$+"../examples/keywords.txt"` for keywords, and
`@lib$+"../bbcsdl"` to execute child programs. Its command-line parser searches
for the literal `SDLIDE.bbc` entry name. The original source bytes are unchanged.

The [pinned SDL2 implementation](https://github.com/libsdl-org/SDL/blob/98d1f3a45aae568ccd6ed5fec179330f47d4d356/src/filesystem/cocoa/SDL_sysfilesystem.m)
uses `NSBundle.mainBundle`, defaults to resource-based lookup and returns
the bundle's resource path. The current [SDL2 API contract](https://wiki.libsdl.org/SDL2/SDL_GetBasePath)
also documents `Contents/Resources` as the default base inside a macOS app.
Consequently, a bundled interpreter needs its BASIC `lib/` and `examples/`
directories directly under `Contents/Resources`; placing them under
`Contents/MacOS` or one extra `runtime/` directory does not satisfy this contract.

The proposed final mapper keeps both Mach-O executables in `Contents/MacOS`,
all BASIC programs, fonts, examples and notices in `Contents/Resources`, and
adds a relative link `Contents/Resources/bbcsdl -> ../MacOS/bbcsdl`. SDLIDE can
then keep both of its original relative paths. Its user preferences and
temporary programs continue to use upstream `@usr$` and `@tmp$`, outside the
read-only app.

[Apple's bundle-content rules](https://developer.apple.com/documentation/bundleresources/placing-content-in-a-bundle)
place Mach-O tools in `Contents/MacOS` and scripts/data in `Contents/Resources`.
[Apple's nonstandard-runtime guidance](https://developer.apple.com/documentation/xcode/embedding-nonstandard-code-structures-in-a-bundle)
explicitly describes internal relative symlinks for preserving resource/code
paths after placing real content in its proper bundle location. This provides
a documented design route. It does not substitute for actual signing,
archive extraction and IDE execution on each Mac architecture.

## Implementation and evidence

`createMacAppZip` accepts only the generated compatibility-link form:
`{path: '<name>.app/Contents/Resources/bbcsdl', symlink: '../MacOS/bbcsdl'}`.
The exact regular executable target must also be in the archive. Arbitrary
links, outside targets, chains, link descendants, duplicate paths and case or
Unicode normalization aliases are refused before staging. Link records cannot
also carry ordinary file bytes or executable flags. The ZIP entry has UNIX
symlink type `0120777` and contains the exact relative target bytes.

The signer creates a real symlink, signs the completed app using its existing
policy, and checks both `lstat` type and exact `readlink` contents after signing
and after extracting the delivered archive. Existing regular input bytes and
the independently signed runtime remain byte-checked. No general user-asset
symlink import is added.

The focused portable run in `portable-tests.log` passed **17 tests**, with no
failures and **one explicit native-macOS skip**. It checks ZIP metadata, 19
invalid-link/path shapes, actual Info-ZIP extraction, moving the whole app and
reading through the preserved relative link. The existing desktop packaging
suite also passes. `source-identities.json` records exact tested file hashes.

The selected native macOS regression compiles and signs a real Mach-O helper,
seals the complete app, extracts it with `ditto`, relocates it, executes the
helper through the link and requires changing the link to break its resource
seal. That test cannot run on this Linux executor. This checkpoint makes no
native macOS, Developer ID, notarization, full SDLIDE or release claim.
