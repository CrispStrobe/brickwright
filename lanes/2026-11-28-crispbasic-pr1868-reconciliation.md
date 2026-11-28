# Preserve the alternative production repair's ancestry

PR #1868 head `bae4211087c236162f51de6e5d50b1e5c3af786d` is incorporated as
a normal merge parent of the qualified board-side browser-profile repair.
Its only changed file is `scripts/verify-crispbasic-production.mjs`.
The merge conflict in that file retains the exact bytes of
`312fffa6ccc6fe1c0e553ff4bc666d7a4f6489e3`; no selector, assertion, scenario,
or timeout is removed during reconciliation.

Retained driver SHA-256:
`82675cab10fa7eb5928fab1d264d671ff94e4c103a864f32d3a58e6f5e070d3d`.
The base and alternative each contain fourteen scenario names and 181 assert
sites; the retained profile-qualified driver has the same fourteen names and
183 assert sites (two extra public-profile assertions).

The reviewed alternative changes are covered as follows:

| PR #1868 behavior | Retained driver behavior |
| --- | --- |
| Read status after its toolbar text moved into Info | Read the editor's production `data-code-operation-status`, which exposes the same current operation status independently of Info visibility |
| Keep filename, completion and refusal predicates | Keep the original case-sensitive filename check, Run/Stop conditions, terminal-status expressions, and refusal patterns |
| Open Info to read the conversion report and restore its visibility | Keep the public Info-button helper for the actual report, restoring prior visibility |
| Wait for Blocks after project upload, then return to Circuit | Keep that sequence, preceded by the uploader's actual title/loading-state completion predicate |
| Continue the same scenario bodies and cleanup | Keep all fourteen original scenario names and original assertions, adding the explicit public browser-profile selection |

The existing executable production-driver suite passes **7/7, zero skips**.
It exercises all 64 Run/Stop/status combinations, missing-status refusals,
public profile selection, and upload/navigation negative controls. The exact
driver remains the already tested 312fffa6 source. Its broader board-side
receipt is 92 Node passes and 10 real Pico firmware simulator/protocol passes;
the final complete production browser gate is still required.

This ancestry merge records incorporation of PR #1868. It does not claim
that its historical production run passed: that run passed eight scenarios
and exposed the six missing-BASIC-profile failures corrected separately.
