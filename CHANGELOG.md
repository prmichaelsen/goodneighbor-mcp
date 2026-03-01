# Changelog

## [0.1.0] - 2026-03-01

### Added
- MCP server wrapping @prmichaelsen/goodneighbor-core
- 16 MCP tools: content, feeds, profiles, search, comments, compound operations
- Server factory pattern for per-user isolation
- Stdio transport for local development / Claude Desktop
- SSE transport via mcp-auth for multi-tenant OAuth
- Firebase JWT validation via mcp-auth JWTAuthProvider
- Core services bridge to goodneighbor-core ServiceContainer
- Subpath exports: `.` (stdio) and `./factory` (mcp-auth)
