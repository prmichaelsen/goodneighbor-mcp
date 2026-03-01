import { handleCreateComment, handleListComments } from './comments.js';

const mockCreateComment = jest.fn();
const mockGetComments = jest.fn();

jest.mock('../core-services.js', () => ({
  resolveService: (name: string) => {
    if (name === 'commentService') {
      return {
        createComment: mockCreateComment,
        getComments: mockGetComments,
      };
    }
    throw new Error(`Unknown service: ${name}`);
  },
  SERVICE_NAMES: {
    COMMENT: 'commentService',
  },
}));

describe('comment tools', () => {
  beforeEach(() => {
    jest.clearAllMocks();
  });

  describe('handleCreateComment', () => {
    it('returns comment on success', async () => {
      const comment = { id: 'c1', content: 'Nice post!' };
      mockCreateComment.mockResolvedValue({ ok: true, value: comment });

      const result = JSON.parse(
        await handleCreateComment({ postId: 'post-1', content: 'Nice post!' }, 'user-1'),
      );

      expect(result.comment).toEqual(comment);
      expect(mockCreateComment).toHaveBeenCalledWith('post-1', 'Nice post!', 'user-1');
    });

    it('returns error on failure', async () => {
      mockCreateComment.mockResolvedValue({ ok: false, error: new Error('Post not found') });

      const result = JSON.parse(
        await handleCreateComment({ postId: 'missing', content: 'Hello' }, 'user-1'),
      );

      expect(result.message).toBe('Post not found');
    });
  });

  describe('handleListComments', () => {
    it('returns paginated comments', async () => {
      const paginatedResult = {
        items: [{ id: 'c1' }, { id: 'c2' }],
        total: 10,
        page: 1,
        limit: 20,
        hasNextPage: false,
        hasPreviousPage: false,
      };
      mockGetComments.mockResolvedValue({ ok: true, value: paginatedResult });

      const result = JSON.parse(await handleListComments({ postId: 'post-1' }, 'user-1'));

      expect(result.comments).toEqual(paginatedResult);
      expect(mockGetComments).toHaveBeenCalledWith('post-1', {
        page: undefined,
        limit: undefined,
        sortDirection: undefined,
      });
    });

    it('passes pagination options', async () => {
      mockGetComments.mockResolvedValue({ ok: true, value: { items: [], total: 0 } });

      await handleListComments({ postId: 'post-1', page: 2, limit: 5, sortDirection: 'asc' }, 'user-1');

      expect(mockGetComments).toHaveBeenCalledWith('post-1', {
        page: 2,
        limit: 5,
        sortDirection: 'asc',
      });
    });

    it('returns error on failure', async () => {
      mockGetComments.mockResolvedValue({ ok: false, error: new Error('Service error') });

      const result = JSON.parse(await handleListComments({ postId: 'post-1' }, 'user-1'));

      expect(result.message).toBe('Service error');
    });
  });
});
