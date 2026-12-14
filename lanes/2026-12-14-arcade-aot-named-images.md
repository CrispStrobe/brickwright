# Qualify named Arcade image assets on Linux

- Owner: Codex.
- Branch: feat/arcade-aot-named-images.
- Base: 9f79f173. Builds on the qualified Arcade tile-edit topic.
- Status: DONE on topic branch.
- Scope: admit authored constant literal images and MakeCode-style image
  namespaces across existing sprite, scene and tile image APIs in the Linux
  probe. Owns probe lowering, fixtures, focused tests and probe documentation.
  Package, editor and supplier qualification remain in PR #2759.
- Qualification: execute named image assets against pinned PXT, verify
  edited tiles and sprite rendering, and reject mutable, unknown and
  incorrectly sized image assets at the authored location.
- Evidence: All 99 focused tests passed. Nine named-image frames matched
  a fresh pinned PXT replay. Twenty-three tilemap, tile-edit and camera
  regression frames matched previously recorded pinned PXT pixel hashes.
  Xvfb verified the named backdrop, sprite and gate after keyboard input.
  See [the reproduction command](../docs/ARCADE-LINUX-AOT-PROBE.md#named-image-constants).
- Landing: retain this branch with its tile-edit dependency under the
  [native application landing coordination](2026-12-13-native-app-integration-landing.md).
