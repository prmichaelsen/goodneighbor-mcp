# Milestone 2: MCP Tool Handlers

## Goal
Implement all 16 MCP tool handlers wrapping goodneighbor-core services, with full test coverage.

## Deliverables
- `src/tools/content.ts` — gn_create_post, gn_get_post, gn_create_feed, gn_get_feed (4 tools)
- `src/tools/feeds.ts` — gn_follow_feed, gn_unfollow_feed, gn_submit_to_feed (3 tools)
- `src/tools/profiles.ts` — gn_get_profile, gn_update_profile, gn_search_users (3 tools)
- `src/tools/compound.ts` — gn_setup_profile, gn_create_and_submit, gn_create_feed_and_follow (3 tools)
- `src/tools/search.ts` — gn_search (1 tool)
- `src/tools/comments.ts` — gn_create_comment, gn_list_comments (2 tools)
- `src/tools/index.ts` — tool registry, registerTools() function
- Colocated spec files for each tool module
- Tool registration in server-factory.ts

## Success Criteria
- All 16 tools listed in ListToolsRequestSchema response
- Each tool handler properly delegates to goodneighbor-core service
- Fail-fast error handling (Result.ok check, JSON error response)
- All tests pass with mocked services
- Tools work end-to-end via stdio transport

## Dependencies
- M1 (server factory, core services bridge)

## Estimated Duration
2 days (4 tasks)
