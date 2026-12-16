# nRF24L01+ simulator pin qualification

The candidate uses bw-board `6704486e800f6a78f97e4aa08c3b1ad3d8343515`.
It applies the acknowledged retry, dynamic payload and RF24 network
changes to Brickwright's existing engine revision. The supplier diff
changes the nRF24 model and its tests. The Circuit Designer part at
`dc30669e7a91769c2ebe0df4dceebc3088332bd5` exposes the same eight
terminals as the new model.

All 15 nRF24 and AVR SPI tests passed against the candidate. At CrispLib
`893b2e91bcb314a9bfe9773895687f938f58f765`, the compiled ACK C and
Pascal Uno examples exchanged frames on pipes 1 and 2, returned three
ACK bytes, sent a NO_ACK packet and drained a two-packet reply in order.

| Firmware | Serial output |
| --- | --- |
| ACK C initiator | `42 43 44`, `2 21`, `2 22` |
| ACK Pascal responder | `2 14`, `2 15`, `1 16`, `1` |

The root and GUI lock metadata follow the candidate pin. The census,
notices and static-asset provenance were regenerated against the candidate.
The 24 assets in the existing CrispLib Circuit bundle passed its
inventory check. These replays used the wired headless simulator.
Editor and packaged-app runs remain pending.

Brickwright requires full upstream CI evidence at the pinned revision
before release validation. [Exact supplier CI run](https://github.com/CrispStrobe/bw-board/actions/runs/49806784261)
