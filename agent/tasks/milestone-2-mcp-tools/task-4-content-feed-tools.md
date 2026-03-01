# Task 4: Content & Feed Tool Handlers

**Milestone**: M2 - MCP Tool Handlers
**Estimated Time**: 4 hours
**Dependencies**: Task 3
**Status**: Not Started

## Objective

Implement 7 MCP tools for content and feed operations.

## Tools

### Content Tools (4)

| Tool | Service | Method |
|------|---------|--------|
| `gn_create_post` | ContentService | `createPost(dto, userId)` |
| `gn_get_post` | ContentService | `getPost(id)` |
| `gn_create_feed` | ContentService | `createFeed(dto, userId)` |
| `gn_get_feed` | ContentService | `getFeed(id)` |

### Feed Tools (3)

| Tool | Service | Method |
|------|---------|--------|
| `gn_follow_feed` | FeedService | `followFeed(feedId, userId)` |
| `gn_unfollow_feed` | FeedService | `unfollowFeed(feedId, userId)` |
| `gn_submit_to_feed` | FeedService | `submitToFeed(feedId, postId, userId)` |

## Steps

### 1. Create `src/tools/content.ts`

For each tool: export tool definition (name, description, inputSchema) and handler function.

Handler pattern:
```typescript
export async function handleCreatePost(args, userId) {
  const content = resolveService(SERVICE_NAMES.CONTENT);
  const result = await content.createPost(args, userId);
  if (!result.ok) return JSON.stringify({ error: result.error.code, message: result.error.message });
  return JSON.stringify(result.value);
}
```

### 2. Create `src/tools/feeds.ts`

Same pattern for feed operations.

### 3. Register tools in `src/tools/index.ts`

Add to ListToolsRequestSchema and CallToolRequestSchema handlers.

### 4. Create `src/tools/content.spec.ts` and `src/tools/feeds.spec.ts`

Mock `resolveService` to return mock services. Test success and error paths.

## Verification

- [ ] 7 tools listed in ListTools response
- [ ] Each handler delegates to correct service method
- [ ] Error results return JSON error object (not throw)
- [ ] All tests pass
