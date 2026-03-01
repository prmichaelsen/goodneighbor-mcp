# Task 2: Config Loader & Core Services Bridge

**Milestone**: M1 - Project Scaffold & Core Services Bridge
**Estimated Time**: 3 hours
**Dependencies**: Task 1
**Status**: Not Started

## Objective

Create the environment config loader and the core-services bridge that wires goodneighbor-core's ServiceContainer for MCP tool handlers.

## Steps

### 1. Create `src/config.ts`

Load config from environment variables:

```typescript
export interface McpConfig {
  firebase: { projectId: string; serviceAccountKey?: string };
  algolia: { appId: string; adminApiKey: string; searchApiKey: string; indexName: string };
  auth: { sessionCookieName: string };
  app: { name: string; baseUrl: string };
  email: { from: string; replyTo: string };
  server: { port: number; logLevel: string };
}

export function loadMcpConfig(): McpConfig { ... }
export function validateConfig(config: McpConfig): void { ... }
```

Fail fast on missing required vars (FIREBASE_PROJECT_ID, ALGOLIA_APPLICATION_ID, etc.).

### 2. Create `src/core-services.ts`

Bridge to goodneighbor-core:

```typescript
import { createServiceContainer, SERVICE_NAMES } from '@prmichaelsen/goodneighbor-core';
import type { ServiceContainer, ServiceMap } from '@prmichaelsen/goodneighbor-core';

let container: ServiceContainer | null = null;

export function ensureInitialized(config?: McpConfig): void {
  if (container) return;
  const mcpConfig = config ?? loadMcpConfig();
  const gnConfig = mapToGoodNeighborConfig(mcpConfig);
  container = createServiceContainer(gnConfig);
}

export function resolveService<K extends keyof ServiceMap>(name: K): ServiceMap[K] {
  if (!container) throw new Error('Services not initialized');
  return container.resolve(name);
}

export function resetForTesting(): void {
  container = null;
}
```

### 3. Create `src/config.spec.ts` and `src/core-services.spec.ts`

Test config validation (missing vars throw) and service resolution.

## Verification

- [ ] `loadMcpConfig()` reads all required env vars
- [ ] `validateConfig()` throws on missing required vars
- [ ] `ensureInitialized()` creates ServiceContainer once
- [ ] `resolveService()` returns typed services
- [ ] `resetForTesting()` allows re-initialization
- [ ] Tests pass
