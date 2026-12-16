# Relocated EM22 toolchain on Linux x86-64

CrispBASIC `c8285c3` built the pinned ACK provider
`13eee468bcae3f8374efb3413ed8f4cd4b340a1b` on Ubuntu 24.04 x86-64.
The installed tools and `em_int` were native x86-64 ELF executables.
The provider was staged under a path with spaces. Its 21 checksummed
files include ACK's tools, EM22 descriptors and runtime libraries,
required headers, copyright and runtime notices.

The [corpus receipt](corpus.json) records 22 passing programs and 155
explicit repository refusals. The CLI reproduced the exported text and
the load image in a second directory. The complete EM22, corpus and
package test run passed all 63 cases. Failure controls covered missing
or altered helpers, a wrong ELF machine, a missing runtime archive,
an unexpected header, a mismatched model and an incomplete manifest.
The boundary cases compared real EM22 and EM44 images and verified that
a failed rebuild preserved its previous output.

An [offline replay](offline.json) used the installed Linux x64 SDK and
mounted the relocated provider with the original checkout and ACK
installation absent. The SDK compiled the compact BASIC fixture to EM22
text and a 2-byte-word load image. The packaged `em_int` ran it with the
expected output and status 0. Both the corpus and offline run verified
provider manifest SHA-256
`63ff6985fd0cb580fce09ee4d5e2f130497148cc260da9f2ddb66d3f9d4419bd`.

The installer now keeps ACK's object directory relative to the source
and passes the `JOBS` limit to Ninja. The VPS build used `JOBS=1` in one
offline Bubblewrap sandbox. It selected ACK's `AB_SANDBOX=no` mode inside
that sandbox because the VPS rejected nested mount namespaces.

ACK is an optional toolchain. The installed SDK uses the separately
staged provider, and `em_int` runs the EM22 image. The other desktop
hosts and public release distribution remain open.
