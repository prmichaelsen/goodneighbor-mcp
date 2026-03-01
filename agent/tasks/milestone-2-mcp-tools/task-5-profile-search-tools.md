# Task 5: Profile & Search Tool Handlers

**Milestone**: M2 - MCP Tool Handlers
**Estimated Time**: 3 hours
**Dependencies**: Task 3
**Status**: Not Started

## Objective

Implement 4 MCP tools for profile and search operations.

## Tools

### Profile Tools (3)

| Tool | Service | Method |
|------|---------|--------|
| `gn_get_profile` | ProfileService | `getPublicProfileById(uid)` |
| `gn_update_profile` | ProfileService | `updatePublicProfile(userId, data)` |
| `gn_search_users` | ProfileService | `searchUsers(query, limit?)` |

### Search Tools (1)

| Tool | Service | Method |
|------|---------|--------|
| `gn_search` | SearchService | `search(query, filters?)` |

## Steps

### 1. Create `src/tools/profiles.ts`

Three tools with tool definitions and handlers.

### 2. Create `src/tools/search.ts`

Single search tool. Input schema includes query (required) and optional filters/limit.

### 3. Register tools in `src/tools/index.ts`

### 4. Create `src/tools/profiles.spec.ts` and `src/tools/search.spec.ts`

## Verification

- [ ] 4 tools listed and functional
- [ ] Profile tools use userId for auth-scoped operations
- [ ] Search tool passes filters correctly
- [ ] All tests pass
