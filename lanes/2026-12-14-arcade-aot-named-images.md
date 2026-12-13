# Qualify named Arcade image assets on Linux

- Owner: Codex.
- Branch: feat/arcade-aot-named-images.
- Base: 9f79f173. Builds on the qualified Arcade tile-edit topic.
- Status: CLAIMED.
- Scope: admit authored constant literal images and MakeCode-style image
  namespaces across existing sprite, scene and tile image APIs in the Linux
  probe. Owns probe lowering, fixtures, focused tests and probe documentation.
  Package, editor and supplier qualification remain in PR #2759.
- Qualification: execute named image assets against pinned PXT, verify
  edited tiles and sprite rendering, and reject mutable, unknown and
  incorrectly sized image assets at the authored location.
