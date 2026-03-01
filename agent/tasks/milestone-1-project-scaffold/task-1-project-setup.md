# Task 1: Project Setup & Dependencies

**Milestone**: M1 - Project Scaffold & Core Services Bridge
**Estimated Time**: 3 hours
**Dependencies**: None
**Status**: Not Started

## Objective

Initialize the TypeScript project with package.json, tsconfig, build pipeline, and test configuration.

## Steps

### 1. Create package.json

```json
{
  "name": "@prmichaelsen/goodneighbor-mcp",
  "version": "0.1.0",
  "type": "module",
  "exports": {
    ".": { "types": "./dist/server.d.ts", "import": "./dist/server.js" },
    "./factory": { "types": "./dist/server-factory.d.ts", "import": "./dist/server-factory.js" }
  }
}
```

**Dependencies**:
- `@modelcontextprotocol/sdk` — MCP protocol
- `@prmichaelsen/goodneighbor-core` — business logic
- `@prmichaelsen/mcp-auth` — OAuth wrapper
- `@prmichaelsen/firebase-admin-sdk-v8` — Firebase (shared with core)

**Dev Dependencies**:
- typescript, @types/node, @types/jest
- jest, ts-jest
- esbuild
- tsx (dev server)

### 2. Create tsconfig.json

Target ES2022, ESM module, strict mode. Match goodneighbor-core settings.

### 3. Create esbuild.build.js

Two entry points: `src/server.ts` and `src/server-factory.ts`.
External: all dependencies (not bundled).

### 4. Create jest.config.js

ts-jest preset, ESM transform, colocated spec files.

### 5. Create src/ directory structure

```
src/
├── config.ts
├── core-services.ts
├── server.ts
├── server-factory.ts
├── auth.ts
├── tools/
│   └── index.ts
└── types/
    └── index.ts
```

## Verification

- [ ] `npm install` succeeds
- [ ] `npx tsc --noEmit` succeeds (empty files)
- [ ] `npm run build` produces dist/
- [ ] `npm test` runs (0 tests initially)
