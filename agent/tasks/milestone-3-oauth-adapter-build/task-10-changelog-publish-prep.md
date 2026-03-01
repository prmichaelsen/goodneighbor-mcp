# Task 10: CHANGELOG & Publish Preparation

**Milestone**: M3 - OAuth, Adapter & Build
**Estimated Time**: 1 hour
**Dependencies**: Task 9
**Status**: Not Started

## Objective

Create CHANGELOG.md, verify package metadata, and prepare for npm publish.

## Steps

### 1. Create CHANGELOG.md

```markdown
# Changelog

## [0.1.0] - 2026-03-XX

### Added
- MCP server wrapping @prmichaelsen/goodneighbor-core
- 16 MCP tools: content, feeds, profiles, search, comments, compound operations
- Server factory pattern for per-user isolation
- Stdio transport for local development / Claude Desktop
- SSE transport via mcp-auth for multi-tenant OAuth
- Firebase JWT validation via mcp-auth JWTAuthProvider
- Core services bridge to goodneighbor-core ServiceContainer
- Subpath exports: `.` (stdio) and `./factory` (mcp-auth)
```

### 2. Verify package.json metadata

- name, version, description, author, license
- engines: node >=18
- repository, bugs, homepage URLs
- keywords: mcp, goodneighbor, community, firebase

### 3. Create LICENSE file

MIT license.

### 4. Final full test + build verification

```bash
npm run clean && npm run build && npm test
```

## Verification

- [ ] CHANGELOG.md exists with v0.1.0 entry
- [ ] LICENSE file exists
- [ ] package.json metadata complete
- [ ] `npm run clean && npm run build && npm test` passes
- [ ] Version is 0.1.0
- [ ] Ready to `npm publish`
