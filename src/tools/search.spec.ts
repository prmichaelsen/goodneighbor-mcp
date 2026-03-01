import { handleSearch } from './search.js';

const mockSearch = jest.fn();

jest.mock('../core-services.js', () => ({
  resolveService: (name: string) => {
    if (name === 'searchService') {
      return { search: mockSearch };
    }
    throw new Error(`Unknown service: ${name}`);
  },
  SERVICE_NAMES: {
    SEARCH: 'searchService',
  },
}));

describe('search tools', () => {
  beforeEach(() => {
    jest.clearAllMocks();
  });

  describe('handleSearch', () => {
    it('returns results on success', async () => {
      const searchResponse = { hits: [{ objectID: '1' }], nbHits: 1, page: 0 };
      mockSearch.mockResolvedValue({ ok: true, value: searchResponse });

      const result = JSON.parse(await handleSearch({ query: 'hello' }, 'user-1'));

      expect(result.results).toEqual(searchResponse);
      expect(mockSearch).toHaveBeenCalledWith(
        { query: 'hello', page: undefined, hitsPerPage: undefined, filters: undefined },
        'user-1',
      );
    });

    it('passes optional parameters', async () => {
      mockSearch.mockResolvedValue({ ok: true, value: { hits: [], nbHits: 0 } });

      await handleSearch({ query: 'test', page: 2, hitsPerPage: 10, filters: 'type:post' }, 'user-1');

      expect(mockSearch).toHaveBeenCalledWith(
        { query: 'test', page: 2, hitsPerPage: 10, filters: 'type:post' },
        'user-1',
      );
    });

    it('returns error on failure', async () => {
      mockSearch.mockResolvedValue({ ok: false, error: new Error('Search unavailable') });

      const result = JSON.parse(await handleSearch({ query: 'q' }, 'user-1'));

      expect(result.message).toBe('Search unavailable');
    });
  });
});
