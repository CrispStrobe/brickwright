# Circuit Check fixes: bw-board, bw-circuit-ui and sb3-creator pin move

Owner: Claude (Circuit Check review requested by CrispStrobe). Status: CLAIMED.

Scope: move vendor-pins.json for bw-circuit-ui (-> b330e9a9, #193), bw-board
(-> the merge of #831 on top of #830) and sb3-creator (-> 64dd9fb7, #284), with
every current-pin position, the regenerated census, firmware sources, reports
and the 18 example files that sync-examples writes. No other source changes.
Supersedes the stale bw-board move in #1940 only by pin order; it does not
touch that lane's ATA content.

Worktree: ~/code/local/bw-pin-circuit-check (branch pin/circuit-check-fixes-20261203).
Base: bf07d873178f2fa5db3e9196ee08cbc9fe79e1ff.
