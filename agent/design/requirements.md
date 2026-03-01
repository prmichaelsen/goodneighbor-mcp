# Requirements: goodneighbor-mcp

## Problem Statement

The goodneighbor-core library contains all business logic for the Good Neighbor community platform but has no MCP (Model Context Protocol) interface. AI assistants cannot interact with the platform — they can't create posts, manage feeds, search users, or set up profiles through natural language.

## Proposed Solution

Create a thin MCP server (`goodneighbor-mcp`) that wraps `@prmichaelsen/goodneighbor-core` following the exact same architecture as `remember-mcp` wrapping `remember-core`:

1. **Server factory pattern** — `createServer(accessToken, userId)` creates per-user MCP server instances
2. **Core services bridge** — `createCoreServices(userId)` wires goodneighbor-core's ServiceContainer scoped to each user
3. **MCP tool handlers** — thin wrappers mapping tool calls to service methods
4. **OAuth via mcp-auth** — `@prmichaelsen/mcp-auth` handles JWT/OAuth, multi-tenancy, and transport

## Functional Requirements

### MCP Tools (mapped from goodneighbor-core services)

**Content Tools:**
- `gn_create_post` — Create a new post (ContentService.createPost)
- `gn_get_post` — Get post by ID (ContentService.getPost)
- `gn_create_feed` — Create a new feed (ContentService.createFeed)
- `gn_get_feed` — Get feed by ID (ContentService.getFeed)

**Feed Tools:**
- `gn_follow_feed` — Follow a feed (FeedService.followFeed)
- `gn_unfollow_feed` — Unfollow a feed (FeedService.unfollowFeed)
- `gn_submit_to_feed` — Submit post to feed (FeedService.submitToFeed)

**Profile Tools:**
- `gn_get_profile` — Get public profile (ProfileService.getPublicProfileById)
- `gn_update_profile` — Update profile (ProfileService.updatePublicProfile)
- `gn_search_users` — Search/discover users (ProfileService.searchUsers)

**Compound Tools (from web use-cases):**
- `gn_setup_profile` — Update profile + create default board (setupProfile)
- `gn_create_and_submit` — Create post + submit to feed (createAndSubmitToFeed)
- `gn_create_feed_and_follow` — Create feed + auto-follow (createFeedAndFollow)

**Search Tools:**
- `gn_search` — Full-text search across entities (SearchService.search)

**Comment Tools:**
- `gn_create_comment` — Add comment (CommentService.createComment)
- `gn_list_comments` — List comments for post (CommentService.listComments)

### Transport Modes

1. **Stdio** — Local development, Claude Desktop integration
2. **SSE via mcp-auth** — Production multi-tenant with OAuth

### Authentication

- Firebase Auth JWT tokens via `@prmichaelsen/mcp-auth`
- `userId` extracted from JWT `sub` claim
- Per-user ServiceContainer isolation

## Non-Functional Requirements

- Server factory creates isolated instances per user (no shared state)
- Firebase and Algolia initialized once globally (shared infrastructure)
- Structured JSON logging with configurable debug levels
- Error responses follow MCP error format
- All tool handlers must be unit-testable with mocked services

## Constraints

- Must depend on `@prmichaelsen/goodneighbor-core` (not copy code)
- Must follow remember-mcp patterns exactly (server-factory, core-services bridge, tool handler pattern)
- Must use `@modelcontextprotocol/sdk` for MCP protocol
- Must use `@prmichaelsen/mcp-auth` for OAuth wrapping
- TypeScript, ESM, Node 18+

## Success Criteria

- All 16 MCP tools functional and tested
- Stdio transport works with Claude Desktop
- SSE transport works with mcp-auth OAuth
- Zero business logic in MCP layer (all in goodneighbor-core)
- Tests pass with mocked goodneighbor-core services
