# Milestone 1: Project Scaffold & Core Services Bridge

## Goal
Set up the TypeScript project with all dependencies, config loader, core-services bridge to goodneighbor-core, and the server factory + stdio server.

## Deliverables
- package.json with all dependencies (@modelcontextprotocol/sdk, goodneighbor-core, mcp-auth)
- tsconfig.json, esbuild build pipeline, jest config
- `src/config.ts` — env var loader with validation
- `src/core-services.ts` — ServiceContainer bridge (global init, service resolution)
- `src/server-factory.ts` — per-user MCP server factory
- `src/server.ts` — standalone stdio transport
- Unit tests for config and core-services

## Success Criteria
- `npm run build` succeeds
- `npm test` passes
- Server factory creates valid MCP Server instances
- Core services bridge resolves all 6 services from goodneighbor-core
- Stdio server starts without errors (with valid env vars)

## Dependencies
- None (first milestone)

## Estimated Duration
2 days (3 tasks)
