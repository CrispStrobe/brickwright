# Tali Forth recovery worksheet on the wired 65C02

Owner: Codex. Status: DONE.
Worktree: /tmp/bw-tali-wired-action.TPA85o.
Base: a0f09980bbc980fa12082bb0247a9404b00aec53.

Stacked on #2114. Scope: explicit Tali-only wired worksheet launch from Machines, routed through the existing extracted board and Controller ACIA, circuit ownership, focused tests and tracked mirrors. Ordinary wired firmware loads and Code run controls remain in their current lanes.

Machines now offers **Run worksheet on circuit** for Tali Forth. The worksheet uses the extracted circuit board and stays attached to its topology while commands are being sent.

Ten recovery and framebuffer tests passed against the pinned board engine. A Node DOM probe clicked the rendered Machines action, downloaded the pinned worksheet and ROM, and handed them to the production attachment callback with the shipped breadboard circuit. The runner used the same board object, reported both expected errors, confirmed the dictionary rollback and printed 42. A subsequent ACIA command wrote pixel 0 of the 64×32 framebuffer. The browser regression probe now covers the wired action and awaits execution in a browser environment.
