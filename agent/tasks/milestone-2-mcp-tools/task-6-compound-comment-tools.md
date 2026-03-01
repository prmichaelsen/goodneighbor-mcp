# Task 6: Compound & Comment Tool Handlers

**Milestone**: M2 - MCP Tool Handlers
**Estimated Time**: 3 hours
**Dependencies**: Task 3
**Status**: Not Started

## Objective

Implement 5 MCP tools for compound operations (from web use-cases) and comments.

## Tools

### Compound Tools (3)

| Tool | Service | Method |
|------|---------|--------|
| `gn_setup_profile` | ProfileService | `updatePublicProfile` + `createDefaultBoard` |
| `gn_create_and_submit` | ContentService + FeedService | `createPost` → `submitToFeed` |
| `gn_create_feed_and_follow` | ContentService + FeedService | `createFeed` → `followFeed` |

### Comment Tools (2)

| Tool | Service | Method |
|------|---------|--------|
| `gn_create_comment` | CommentService | `createComment(dto, userId)` |
| `gn_list_comments` | CommentService | `listComments(postId, options?)` |

## Steps

### 1. Create `src/tools/compound.ts`

Compound tools follow the same fail-fast pattern as web use-cases (T40).
They resolve multiple services and chain calls:

```typescript
export async function handleCreateAndSubmit(args, userId) {
  const content = resolveService(SERVICE_NAMES.CONTENT);
  const feed = resolveService(SERVICE_NAMES.FEED);

  const postResult = await content.createPost(args.post, userId);
  if (!postResult.ok) return JSON.stringify({ error: postResult.error.code });

  const submitResult = await feed.submitToFeed(args.feedId, postResult.value.id, userId);
  if (!submitResult.ok) return JSON.stringify({ error: submitResult.error.code });

  return JSON.stringify({ post: postResult.value });
}
```

### 2. Create `src/tools/comments.ts`

### 3. Register tools in `src/tools/index.ts`

### 4. Create `src/tools/compound.spec.ts` and `src/tools/comments.spec.ts`

Test fail-fast behavior: if first call fails, second is not attempted.

## Verification

- [ ] 5 tools listed and functional
- [ ] Compound tools fail fast on intermediate errors
- [ ] gn_setup_profile tolerates ConflictError on board creation
- [ ] Comment tools pass pagination options correctly
- [ ] All tests pass
