import { resolveService, SERVICE_NAMES } from '../core-services.js';

// --- gn_search ---

export const searchTool = {
  name: 'gn_search',
  description: 'Full-text search across posts, feeds, and users',
  inputSchema: {
    type: 'object' as const,
    properties: {
      query: { type: 'string', description: 'Search query text' },
      page: { type: 'number', description: 'Page number (0-based)' },
      hitsPerPage: { type: 'number', description: 'Results per page (default 20)' },
      filters: { type: 'string', description: 'Algolia filter string' },
    },
    required: ['query'],
  },
};

export interface SearchArgs {
  query: string;
  page?: number;
  hitsPerPage?: number;
  filters?: string;
}

export async function handleSearch(args: SearchArgs, userId: string): Promise<string> {
  const searchService = resolveService(SERVICE_NAMES.SEARCH);
  const result = await searchService.search(
    {
      query: args.query,
      page: args.page,
      hitsPerPage: args.hitsPerPage,
      filters: args.filters,
    },
    userId,
  );
  if (!result.ok) {
    return JSON.stringify({ error: result.error.constructor.name, message: result.error.message });
  }
  return JSON.stringify({ results: result.value });
}
