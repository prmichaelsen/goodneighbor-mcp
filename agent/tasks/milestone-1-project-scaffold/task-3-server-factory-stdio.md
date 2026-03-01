# Task 3: Server Factory & Stdio Transport

**Milestone**: M1 - Project Scaffold & Core Services Bridge
**Estimated Time**: 3 hours
**Dependencies**: Task 2
**Status**: Not Started

## Objective

Create the MCP server factory (per-user instances) and standalone stdio server, following the remember-mcp pattern exactly.

## Steps

### 1. Create `src/server-factory.ts`

```typescript
import { Server } from '@modelcontextprotocol/sdk/server/index.js';
import { ensureInitialized } from './core-services.js';
import { registerTools } from './tools/index.js';

export interface ServerOptions {
  // Future: ghost mode, custom config, etc.
}

export async function createServer(
  accessToken: string,
  userId: string,
  options: ServerOptions = {},
): Promise<Server> {
  ensureInitialized();

  const server = new Server(
    { name: 'goodneighbor-mcp', version: '0.1.0' },
    { capabilities: { tools: {} } },
  );

  registerTools(server, userId);
  return server;
}
```

### 2. Create `src/server.ts`

Standalone stdio transport:

```typescript
import { StdioServerTransport } from '@modelcontextprotocol/sdk/server/stdio.js';
import { createServer } from './server-factory.js';

const userId = process.env.MCP_USER_ID ?? 'local-dev';
const server = await createServer('', userId);
const transport = new StdioServerTransport();
await server.connect(transport);
```

### 3. Create `src/tools/index.ts` (stub)

```typescript
import { Server } from '@modelcontextprotocol/sdk/server/index.js';

export function registerTools(server: Server, userId: string): void {
  // Will be populated in M2
}
```

### 4. Create `src/server-factory.spec.ts`

Test that createServer returns a valid Server instance with tools capability.

## Verification

- [ ] `createServer()` returns MCP Server with tools capability
- [ ] `registerTools()` called with userId
- [ ] Stdio server connects to StdioServerTransport
- [ ] Server responds to ListTools request (empty list initially)
- [ ] Tests pass
