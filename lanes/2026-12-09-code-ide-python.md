# Code IDE language services: Python console

Owner: Codex.
Status: Active.
Base: `cc44183db88f62afac0d1d89e11adcac0fcd7d0f` (integration PR #2609).
Implementation branch: `feat/code-ide-python-dec9`.
Work uses a separate isolated checkout.

## Scope

- Add an on-demand Python/Skulpt provider to the existing IDE-03 boundary:
  completion, hover, signatures, outline and local definitions from the
  packaged Python parser and a verified in-app built-in catalogue.
- Select eligibility through the actual Python run profile. MicroPython,
  boards, guest interpreters and simulator-specific APIs stay separate.
- Preserve Python binding/scope semantics conservatively; imported members,
  type inference and unsupported dynamic constructs receive no guessed answers.
- Own the new `code-language-services/python.js` module, service registry,
  the importer's small `codeLanguageServiceContext` adapter, matching tracked
  GUI mirrors, focused provider/profile/editor tests, browser fixture/script,
  measured GUI-scope declarations and Code IDE plan/contract/history updates.
- Reproduce and correct the IDE-03 controlled-completion test failure observed
  in hosted debugger workflow 48353421382; include editor changes only if the
  failing behavior requires them.

## Boundaries and landing

Keep existing source identity, diagnostic ownership, undo and execution owners.
No runtime/compiler semantics, supplier pins, scheduler, firmware or unrelated
CI repairs. Respect the main-green lane's push freeze: do not push to
`integrate/main-green-20261209`. Publish a separate PR based on that branch;
land after #2609 according to the shared qualification policy.

## Qualification

Use real parser positions and editor transactions. Cover function scopes,
shadowing, comments/strings, parameter signatures and nested arguments,
unsupported bindings, profile gating, delayed loading/replies and edit/undo
invalidation. Check actual keyboard completion/navigation, preserved
breakpoints/Problems/history, loaded-assets offline use and compact German
layout in Chromium. Verify source mirrors and measured dependency scope.
Keep assembled-app, fresh-launch offline and deployment qualification explicit.
