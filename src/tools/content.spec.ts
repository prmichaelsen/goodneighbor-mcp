import { handleCreatePost, handleGetPost, handleCreateFeed, handleGetFeed } from './content.js';

const mockCreatePost = jest.fn();
const mockGetPost = jest.fn();
const mockCreateFeed = jest.fn();
const mockGetFeed = jest.fn();

jest.mock('../core-services.js', () => ({
  resolveService: (name: string) => {
    if (name === 'contentService') {
      return {
        createPost: mockCreatePost,
        getPost: mockGetPost,
        createFeed: mockCreateFeed,
        getFeed: mockGetFeed,
      };
    }
    throw new Error(`Unknown service: ${name}`);
  },
  SERVICE_NAMES: {
    CONTENT: 'contentService',
  },
}));

describe('content tools', () => {
  beforeEach(() => {
    jest.clearAllMocks();
  });

  describe('handleCreatePost', () => {
    it('returns post on success', async () => {
      const post = { id: 'post-1', properties: { displayName: 'Test' } };
      mockCreatePost.mockResolvedValue({ ok: true, value: post });

      const result = JSON.parse(await handleCreatePost({ title: 'Test', content: 'Body' }, 'user-1'));

      expect(result.post).toEqual(post);
      expect(mockCreatePost).toHaveBeenCalledWith({ title: 'Test', content: 'Body' }, 'user-1');
    });

    it('passes optional fields', async () => {
      mockCreatePost.mockResolvedValue({ ok: true, value: {} });

      await handleCreatePost(
        { title: 'T', content: 'C', tags: ['a'], mentions: ['@b'], isPublic: true },
        'user-1',
      );

      expect(mockCreatePost).toHaveBeenCalledWith(
        { title: 'T', content: 'C', tags: ['a'], mentions: ['@b'], isPublic: true },
        'user-1',
      );
    });

    it('returns error on failure', async () => {
      const error = new Error('Validation failed');
      error.constructor = { name: 'ValidationError' } as any;
      mockCreatePost.mockResolvedValue({ ok: false, error });

      const result = JSON.parse(await handleCreatePost({ title: '', content: '' }, 'user-1'));

      expect(result.error).toBeDefined();
      expect(result.message).toBe('Validation failed');
    });
  });

  describe('handleGetPost', () => {
    it('returns post on success', async () => {
      const post = { id: 'post-1' };
      mockGetPost.mockResolvedValue({ ok: true, value: post });

      const result = JSON.parse(await handleGetPost({ postId: 'post-1' }, 'user-1'));

      expect(result.post).toEqual(post);
      expect(mockGetPost).toHaveBeenCalledWith('post-1');
    });

    it('returns error when not found', async () => {
      const error = new Error('Post not found');
      mockGetPost.mockResolvedValue({ ok: false, error });

      const result = JSON.parse(await handleGetPost({ postId: 'missing' }, 'user-1'));

      expect(result.message).toBe('Post not found');
    });
  });

  describe('handleCreateFeed', () => {
    it('returns feed on success', async () => {
      const feed = { id: 'feed-1' };
      mockCreateFeed.mockResolvedValue({ ok: true, value: feed });

      const result = JSON.parse(
        await handleCreateFeed({ name: 'Test Feed', description: 'Desc', subtype: 'feed' }, 'user-1'),
      );

      expect(result.feed).toEqual(feed);
      expect(mockCreateFeed).toHaveBeenCalledWith(
        { name: 'Test Feed', description: 'Desc', subtype: 'feed' },
        'user-1',
      );
    });

    it('returns error on failure', async () => {
      const error = new Error('Service error');
      mockCreateFeed.mockResolvedValue({ ok: false, error });

      const result = JSON.parse(
        await handleCreateFeed({ name: 'F', description: 'D', subtype: 'board' }, 'user-1'),
      );

      expect(result.message).toBe('Service error');
    });
  });

  describe('handleGetFeed', () => {
    it('returns feed on success', async () => {
      const feed = { id: 'feed-1' };
      mockGetFeed.mockResolvedValue({ ok: true, value: feed });

      const result = JSON.parse(await handleGetFeed({ feedId: 'feed-1' }, 'user-1'));

      expect(result.feed).toEqual(feed);
      expect(mockGetFeed).toHaveBeenCalledWith('feed-1');
    });

    it('returns error when not found', async () => {
      const error = new Error('Feed not found');
      mockGetFeed.mockResolvedValue({ ok: false, error });

      const result = JSON.parse(await handleGetFeed({ feedId: 'missing' }, 'user-1'));

      expect(result.message).toBe('Feed not found');
    });
  });
});
