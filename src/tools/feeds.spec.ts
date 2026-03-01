import { handleFollowFeed, handleUnfollowFeed, handleSubmitToFeed } from './feeds.js';

const mockFollowFeed = jest.fn();
const mockUnfollowFeed = jest.fn();
const mockSubmitToFeed = jest.fn();

jest.mock('../core-services.js', () => ({
  resolveService: (name: string) => {
    if (name === 'feedService') {
      return {
        followFeed: mockFollowFeed,
        unfollowFeed: mockUnfollowFeed,
        submitToFeed: mockSubmitToFeed,
      };
    }
    throw new Error(`Unknown service: ${name}`);
  },
  SERVICE_NAMES: {
    FEED: 'feedService',
  },
}));

describe('feed tools', () => {
  beforeEach(() => {
    jest.clearAllMocks();
  });

  describe('handleFollowFeed', () => {
    it('returns success on follow', async () => {
      mockFollowFeed.mockResolvedValue({ ok: true, value: undefined });

      const result = JSON.parse(await handleFollowFeed({ feedId: 'feed-1' }, 'user-1'));

      expect(result.success).toBe(true);
      expect(result.feedId).toBe('feed-1');
      expect(mockFollowFeed).toHaveBeenCalledWith('feed-1', 'user-1');
    });

    it('returns error when feed not found', async () => {
      const error = new Error('Feed not found');
      mockFollowFeed.mockResolvedValue({ ok: false, error });

      const result = JSON.parse(await handleFollowFeed({ feedId: 'missing' }, 'user-1'));

      expect(result.message).toBe('Feed not found');
    });
  });

  describe('handleUnfollowFeed', () => {
    it('returns success on unfollow', async () => {
      mockUnfollowFeed.mockResolvedValue({ ok: true, value: undefined });

      const result = JSON.parse(await handleUnfollowFeed({ feedId: 'feed-1' }, 'user-1'));

      expect(result.success).toBe(true);
      expect(result.feedId).toBe('feed-1');
      expect(mockUnfollowFeed).toHaveBeenCalledWith('feed-1', 'user-1');
    });

    it('returns error on failure', async () => {
      const error = new Error('Not found');
      mockUnfollowFeed.mockResolvedValue({ ok: false, error });

      const result = JSON.parse(await handleUnfollowFeed({ feedId: 'missing' }, 'user-1'));

      expect(result.message).toBe('Not found');
    });
  });

  describe('handleSubmitToFeed', () => {
    it('returns submission on success', async () => {
      const submission = { id: 'sub-1', feedId: 'feed-1', postId: 'post-1' };
      mockSubmitToFeed.mockResolvedValue({ ok: true, value: submission });

      const result = JSON.parse(
        await handleSubmitToFeed({ feedId: 'feed-1', postId: 'post-1' }, 'user-1'),
      );

      expect(result.submission).toEqual(submission);
      expect(mockSubmitToFeed).toHaveBeenCalledWith('feed-1', 'post-1', 'user-1');
    });

    it('returns error when forbidden', async () => {
      const error = new Error('Not allowed to submit');
      mockSubmitToFeed.mockResolvedValue({ ok: false, error });

      const result = JSON.parse(
        await handleSubmitToFeed({ feedId: 'feed-1', postId: 'post-1' }, 'user-1'),
      );

      expect(result.message).toBe('Not allowed to submit');
    });
  });
});
