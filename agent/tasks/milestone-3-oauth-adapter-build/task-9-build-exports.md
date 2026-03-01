# Task 9: Build Pipeline & Package Exports

**Milestone**: M3 - OAuth, Adapter & Build
**Estimated Time**: 2 hours
**Dependencies**: Task 8
**Status**: Not Started

## Objective

Finalize the esbuild config, package.json exports, and verify the build produces correct output.

## Steps

### 1. Update `esbuild.build.js`

Three entry points:
- `src/server.ts` — stdio standalone
- `src/server-factory.ts` — factory for mcp-auth
- `src/index.ts` — production auth entry

External all dependencies (not bundled).

### 2. Update `package.json` exports

```json
{
  "exports": {
    ".": { "types": "./dist/server.d.ts", "import": "./dist/server.js" },
    "./factory": { "types": "./dist/server-factory.d.ts", "import": "./dist/server-factory.js" }
  },
  "files": ["dist/", "LICENSE"]
}
```

### 3. Verify build

- `npm run build` — no errors
- `node -e "require.resolve('./dist/server.js')"` — resolves
- `node -e "require.resolve('./dist/server-factory.js')"` — resolves
- TypeScript declarations present in dist/

### 4. Verify all tests pass

Full test suite should have 40+ tests across all modules.

## Verification

- [ ] Build produces dist/ with all entry points
- [ ] TypeScript declarations present
- [ ] Subpath exports resolve correctly
- [ ] All tests pass
- [ ] No unused dependencies
