# Task 7: Tool Registry & Integration

**Milestone**: M2 - MCP Tool Handlers
**Estimated Time**: 2 hours
**Dependencies**: Tasks 4, 5, 6
**Status**: Not Started

## Objective

Wire all 16 tools into the server via registerTools(), verify end-to-end with the server factory.

## Steps

### 1. Complete `src/tools/index.ts`

```typescript
import { Server } from '@modelcontextprotocol/sdk/server/index.js';
import { ListToolsRequestSchema, CallToolRequestSchema } from '@modelcontextprotocol/sdk/types.js';

// Import all tool definitions and handlers
import { createPostTool, handleCreatePost, ... } from './content.js';
import { followFeedTool, handleFollowFeed, ... } from './feeds.js';
import { getProfileTool, handleGetProfile, ... } from './profiles.js';
import { searchTool, handleSearch } from './search.js';
import { setupProfileTool, handleSetupProfile, ... } from './compound.js';
import { createCommentTool, handleCreateComment, ... } from './comments.js';

const ALL_TOOLS = [
  createPostTool, getPostTool, createFeedTool, getFeedTool,
  followFeedTool, unfollowFeedTool, submitToFeedTool,
  getProfileTool, updateProfileTool, searchUsersTool,
  searchTool,
  setupProfileTool, createAndSubmitTool, createFeedAndFollowTool,
  createCommentTool, listCommentsTool,
];

export function registerTools(server: Server, userId: string): void {
  server.setRequestHandler(ListToolsRequestSchema, async () => ({
    tools: ALL_TOOLS,
  }));

  server.setRequestHandler(CallToolRequestSchema, async (request) => {
    const { name, arguments: args } = request.params;
    let result: string;

    switch (name) {
      case 'gn_create_post': result = await handleCreatePost(args, userId); break;
      // ... all 16 cases
      default: throw new Error(`Unknown tool: ${name}`);
    }

    return { content: [{ type: 'text', text: result }] };
  });
}
```

### 2. Create `src/tools/index.spec.ts`

Test registerTools():
- ListTools returns all 16 tools
- CallTool dispatches to correct handler
- Unknown tool name throws

### 3. Update `src/server-factory.spec.ts`

Integration test: create server, verify ListTools returns 16 tools.

## Verification

- [ ] `registerTools()` registers both ListTools and CallTool handlers
- [ ] All 16 tools in ListTools response
- [ ] CallTool correctly dispatches to handlers
- [ ] Unknown tool returns error
- [ ] Server factory integration test passes
- [ ] All tests pass (target: 40+)
