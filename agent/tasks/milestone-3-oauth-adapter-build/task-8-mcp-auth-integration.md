# Task 8: mcp-auth OAuth Integration

**Milestone**: M3 - OAuth, Adapter & Build
**Estimated Time**: 3 hours
**Dependencies**: Task 7
**Status**: Not Started

## Objective

Wire up `@prmichaelsen/mcp-auth` for multi-tenant OAuth/JWT transport, following the remember-mcp pattern.

## Steps

### 1. Create `src/auth.ts`

```typescript
import { wrapServer, JWTAuthProvider } from '@prmichaelsen/mcp-auth';
import { createServer } from './server-factory.js';
import { loadMcpConfig } from './config.js';

export async function startAuthServer(): Promise<void> {
  const config = loadMcpConfig();

  const wrapped = wrapServer({
    serverFactory: createServer,
    authProvider: new JWTAuthProvider({
      // Firebase Auth JWT validation
      issuer: `https://securetoken.google.com/${config.firebase.projectId}`,
      audience: config.firebase.projectId,
    }),
    resourceType: 'goodneighbor',
    transport: { type: 'sse', port: config.server.port },
  });

  await wrapped.start();
  console.log(`goodneighbor-mcp auth server listening on port ${config.server.port}`);
}
```

### 2. Create `src/index.ts` (production entry)

```typescript
import { startAuthServer } from './auth.js';
await startAuthServer();
```

### 3. Add npm scripts

```json
{
  "start": "node dist/server.js",
  "start:auth": "node dist/index.js"
}
```

### 4. Create `src/auth.spec.ts`

Test that wrapServer is called with correct config. Mock mcp-auth.

## Verification

- [ ] `startAuthServer()` creates wrapped server with JWT validation
- [ ] Firebase project ID used as JWT issuer/audience
- [ ] SSE transport configured on correct port
- [ ] `npm run start:auth` starts without errors (with valid env)
- [ ] Tests pass
