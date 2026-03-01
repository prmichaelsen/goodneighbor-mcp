# Milestone 3: OAuth, Adapter & Build

## Goal
Wire up mcp-auth for OAuth/JWT multi-tenant transport, add production entry point, finalize build pipeline, and verify everything works end-to-end.

## Deliverables
- `src/auth.ts` — mcp-auth integration with Firebase JWT validation
- `src/index.ts` — production entry point using wrapServer()
- Updated package.json exports (`.` for stdio, `./factory` for mcp-auth)
- esbuild config for dual entry points
- CHANGELOG.md for v0.1.0
- npm publish preparation (files, engines, peerDeps)

## Success Criteria
- `npm start` runs stdio server
- `npm run start:auth` runs SSE server with OAuth
- mcp-auth validates Firebase JWT tokens
- Per-user isolation verified (different userId = different service scope)
- Build produces correct dist/ structure
- Package exports resolve correctly
- Version 0.1.0 ready to publish

## Dependencies
- M1 (scaffold), M2 (tools)

## Estimated Duration
1.5 days (3 tasks)
