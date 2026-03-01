import { handleSetupProfile, handleCreateAndSubmit, handleCreateFeedAndFollow } from './compound.js';

const mockUpdatePublicProfile = jest.fn();
const mockCreateDefaultBoard = jest.fn();
const mockCreatePost = jest.fn();
const mockSubmitToFeed = jest.fn();
const mockCreateFeed = jest.fn();
const mockFollowFeed = jest.fn();

jest.mock('../core-services.js', () => ({
  resolveService: (name: string) => {
    if (name === 'profileService') {
      return {
        updatePublicProfile: mockUpdatePublicProfile,
        createDefaultBoard: mockCreateDefaultBoard,
      };
    }
    if (name === 'contentService') {
      return { createPost: mockCreatePost, createFeed: mockCreateFeed };
    }
    if (name === 'feedService') {
      return { submitToFeed: mockSubmitToFeed, followFeed: mockFollowFeed };
    }
    throw new Error(`Unknown service: ${name}`);
  },
  SERVICE_NAMES: {
    PROFILE: 'profileService',
    CONTENT: 'contentService',
    FEED: 'feedService',
  },
}));

describe('compound tools', () => {
  beforeEach(() => {
    jest.clearAllMocks();
  });

  describe('handleSetupProfile', () => {
    it('updates profile and creates board', async () => {
      mockUpdatePublicProfile.mockResolvedValue({ ok: true, value: undefined });
      mockCreateDefaultBoard.mockResolvedValue({ ok: true, value: { id: 'board-1' } });

      const result = JSON.parse(
        await handleSetupProfile({ displayName: 'Alice' }, 'user-1'),
      );

      expect(result.success).toBe(true);
      expect(result.boardCreated).toBe(true);
      expect(mockUpdatePublicProfile).toHaveBeenCalledWith('user-1', { displayName: 'Alice' });
      expect(mockCreateDefaultBoard).toHaveBeenCalledWith('user-1');
    });

    it('tolerates ConflictError on board creation', async () => {
      mockUpdatePublicProfile.mockResolvedValue({ ok: true, value: undefined });
      const conflictError = new Error('Board exists');
      Object.defineProperty(conflictError, 'constructor', { value: { name: 'ConflictError' } });
      mockCreateDefaultBoard.mockResolvedValue({ ok: false, error: conflictError });

      const result = JSON.parse(
        await handleSetupProfile({ displayName: 'Alice' }, 'user-1'),
      );

      expect(result.success).toBe(true);
      expect(result.boardAlreadyExisted).toBe(true);
    });

    it('fails fast if profile update fails', async () => {
      mockUpdatePublicProfile.mockResolvedValue({ ok: false, error: new Error('Invalid') });

      const result = JSON.parse(
        await handleSetupProfile({ displayName: '' }, 'user-1'),
      );

      expect(result.message).toBe('Invalid');
      expect(mockCreateDefaultBoard).not.toHaveBeenCalled();
    });

    it('returns error for non-conflict board failure', async () => {
      mockUpdatePublicProfile.mockResolvedValue({ ok: true, value: undefined });
      mockCreateDefaultBoard.mockResolvedValue({ ok: false, error: new Error('DB error') });

      const result = JSON.parse(
        await handleSetupProfile({ displayName: 'Alice' }, 'user-1'),
      );

      expect(result.message).toBe('DB error');
    });
  });

  describe('handleCreateAndSubmit', () => {
    it('creates post and submits to feed', async () => {
      const post = { id: 'post-1' };
      const submission = { id: 'sub-1' };
      mockCreatePost.mockResolvedValue({ ok: true, value: post });
      mockSubmitToFeed.mockResolvedValue({ ok: true, value: submission });

      const result = JSON.parse(
        await handleCreateAndSubmit(
          { title: 'T', content: 'C', feedId: 'feed-1' },
          'user-1',
        ),
      );

      expect(result.post).toEqual(post);
      expect(result.submission).toEqual(submission);
      expect(mockSubmitToFeed).toHaveBeenCalledWith('feed-1', 'post-1', 'user-1');
    });

    it('fails fast if post creation fails', async () => {
      mockCreatePost.mockResolvedValue({ ok: false, error: new Error('Bad post') });

      const result = JSON.parse(
        await handleCreateAndSubmit(
          { title: '', content: '', feedId: 'feed-1' },
          'user-1',
        ),
      );

      expect(result.message).toBe('Bad post');
      expect(mockSubmitToFeed).not.toHaveBeenCalled();
    });

    it('returns error if submit fails', async () => {
      mockCreatePost.mockResolvedValue({ ok: true, value: { id: 'post-1' } });
      mockSubmitToFeed.mockResolvedValue({ ok: false, error: new Error('Forbidden') });

      const result = JSON.parse(
        await handleCreateAndSubmit(
          { title: 'T', content: 'C', feedId: 'feed-1' },
          'user-1',
        ),
      );

      expect(result.message).toBe('Forbidden');
    });
  });

  describe('handleCreateFeedAndFollow', () => {
    it('creates feed and follows it', async () => {
      const feed = { id: 'feed-1' };
      mockCreateFeed.mockResolvedValue({ ok: true, value: feed });
      mockFollowFeed.mockResolvedValue({ ok: true, value: undefined });

      const result = JSON.parse(
        await handleCreateFeedAndFollow(
          { name: 'My Feed', description: 'Desc', subtype: 'feed' },
          'user-1',
        ),
      );

      expect(result.feed).toEqual(feed);
      expect(result.followed).toBe(true);
      expect(mockFollowFeed).toHaveBeenCalledWith('feed-1', 'user-1');
    });

    it('fails fast if feed creation fails', async () => {
      mockCreateFeed.mockResolvedValue({ ok: false, error: new Error('Create failed') });

      const result = JSON.parse(
        await handleCreateFeedAndFollow(
          { name: 'F', description: 'D', subtype: 'board' },
          'user-1',
        ),
      );

      expect(result.message).toBe('Create failed');
      expect(mockFollowFeed).not.toHaveBeenCalled();
    });

    it('returns error if follow fails', async () => {
      mockCreateFeed.mockResolvedValue({ ok: true, value: { id: 'feed-1' } });
      mockFollowFeed.mockResolvedValue({ ok: false, error: new Error('Follow error') });

      const result = JSON.parse(
        await handleCreateFeedAndFollow(
          { name: 'F', description: 'D', subtype: 'feed' },
          'user-1',
        ),
      );

      expect(result.message).toBe('Follow error');
    });
  });
});
