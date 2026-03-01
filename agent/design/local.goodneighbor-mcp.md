# Design: goodneighbor-mcp Architecture

## Overview

goodneighbor-mcp is a thin MCP server wrapping `@prmichaelsen/goodneighbor-core`. It follows the exact architecture of `remember-mcp` wrapping `remember-core`.

## Architecture

```
┌─────────────────────────────────┐
│  Client (Claude Desktop / SSE)  │
└──────────────┬──────────────────┘
               │ MCP Protocol
┌──────────────▼──────────────────┐
│  mcp-auth (OAuth wrapper)       │
│  - JWT validation               │
│  - userId extraction            │
│  - Per-user server creation     │
└──────────────┬──────────────────┘
               │ createServer(token, userId)
┌──────────────▼──────────────────┐
│  goodneighbor-mcp               │
│  ├── server-factory.ts          │
│  ├── core-services.ts           │
│  └── tools/ (16 handlers)       │
└──────────────┬──────────────────┘
               │ ServiceContainer.resolve()
┌──────────────▼──────────────────┐
│  @prmichaelsen/goodneighbor-core│
│  ├── ContentService             │
│  ├── ProfileService             │
│  ├── FeedService                │
│  ├── CommentService             │
│  ├── SearchService              │
│  └── AuthService                │
└──────────────┬──────────────────┘
               │
┌──────────────▼──────────────────┐
│  Infrastructure                 │
│  ├── Firebase (Firestore/Auth)  │
│  └── Algolia (Search)           │
└─────────────────────────────────┘
```

## Key Files

### `src/config.ts`
Environment configuration. Loads Firebase, Algolia, and server settings from env vars. Validates required vars at startup.

### `src/core-services.ts`
Bridge between MCP layer and goodneighbor-core. Creates a `GoodNeighborConfig` from env vars, initializes a global `ServiceContainer`, and exposes `resolveService(name)` for tool handlers.

```typescript
// Pattern: global container, per-call service resolution
let container: ServiceContainer | null = null;

export function ensureInitialized(): void {
  if (container) return;
  const config = buildConfig();
  container = createServiceContainer(config);
}

export function resolveService<K extends keyof ServiceMap>(name: K): ServiceMap[K] {
  ensureInitialized();
  return container!.resolve(name);
}
```

### `src/server-factory.ts`
Creates per-user MCP Server instances. Called by mcp-auth on each connection.

```typescript
export async function createServer(
  accessToken: string,
  userId: string,
): Promise<Server> {
  ensureInitialized();
  const server = new Server({ name: 'goodneighbor-mcp', version: '0.1.0' });
  registerTools(server, userId);
  return server;
}
```

### `src/server.ts`
Standalone stdio transport for local development. Creates a single server instance and connects to StdioServerTransport.

### `src/tools/*.ts`
Each file exports a tool definition (JSON Schema) and handler function. Handlers receive `(args, userId)` and return JSON string.

## Tool Handler Pattern

```typescript
// src/tools/create-post.ts
export const createPostTool = {
  name: 'gn_create_post',
  description: 'Create a new post in the Good Neighbor platform',
  inputSchema: {
    type: 'object' as const,
    properties: {
      title: { type: 'string', description: 'Post title' },
      content: { type: 'string', description: 'Post content/body' },
    },
    required: ['title', 'content'],
  },
};

export async function handleCreatePost(
  args: { title: string; content: string },
  userId: string,
): Promise<string> {
  const content = resolveService(SERVICE_NAMES.CONTENT);
  const result = await content.createPost({ title: args.title, content: args.content }, userId);
  if (!result.ok) {
    return JSON.stringify({ error: result.error.code, message: result.error.message });
  }
  return JSON.stringify({ post: result.value });
}
```

## Config Schema

```typescript
interface GoodNeighborMcpConfig {
  firebase: {
    projectId: string;
    serviceAccountKey?: string;  // JSON string
  };
  algolia: {
    appId: string;
    adminApiKey: string;
    searchApiKey: string;
    indexName: string;
  };
  auth: {
    sessionCookieName?: string;
  };
  server: {
    port: number;
    logLevel: string;
  };
}
```

## Error Handling

Tool handlers catch service errors via Result<T, E> pattern. Never throw — always return JSON error objects that MCP protocol can relay to the client.

## Testing Strategy

- Unit test each tool handler with mocked services (jest.fn())
- Integration test server factory creates valid Server instances
- No E2E tests against real Firebase/Algolia (use goodneighbor-core's test fixtures)
