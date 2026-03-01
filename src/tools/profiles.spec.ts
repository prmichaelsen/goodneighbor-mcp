import { handleGetProfile, handleUpdateProfile, handleSearchUsers } from './profiles.js';

const mockGetPublicProfileById = jest.fn();
const mockUpdatePublicProfile = jest.fn();
const mockSearchUsers = jest.fn();

jest.mock('../core-services.js', () => ({
  resolveService: (name: string) => {
    if (name === 'profileService') {
      return {
        getPublicProfileById: mockGetPublicProfileById,
        updatePublicProfile: mockUpdatePublicProfile,
        searchUsers: mockSearchUsers,
      };
    }
    throw new Error(`Unknown service: ${name}`);
  },
  SERVICE_NAMES: {
    PROFILE: 'profileService',
  },
}));

describe('profile tools', () => {
  beforeEach(() => {
    jest.clearAllMocks();
  });

  describe('handleGetProfile', () => {
    it('returns profile on success', async () => {
      const profile = { uid: 'u1', username: 'alice', displayName: 'Alice' };
      mockGetPublicProfileById.mockResolvedValue({ ok: true, value: profile });

      const result = JSON.parse(await handleGetProfile({ userId: 'u1' }, 'caller'));

      expect(result.profile).toEqual(profile);
      expect(mockGetPublicProfileById).toHaveBeenCalledWith('u1');
    });

    it('returns error when not found', async () => {
      mockGetPublicProfileById.mockResolvedValue({ ok: false, error: new Error('Not found') });

      const result = JSON.parse(await handleGetProfile({ userId: 'missing' }, 'caller'));

      expect(result.message).toBe('Not found');
    });
  });

  describe('handleUpdateProfile', () => {
    it('returns success on update', async () => {
      mockUpdatePublicProfile.mockResolvedValue({ ok: true, value: undefined });

      const result = JSON.parse(
        await handleUpdateProfile({ displayName: 'New Name', bio: 'New bio' }, 'user-1'),
      );

      expect(result.success).toBe(true);
      expect(mockUpdatePublicProfile).toHaveBeenCalledWith('user-1', {
        displayName: 'New Name',
        bio: 'New bio',
      });
    });

    it('returns error on validation failure', async () => {
      mockUpdatePublicProfile.mockResolvedValue({ ok: false, error: new Error('Invalid') });

      const result = JSON.parse(await handleUpdateProfile({ username: '' }, 'user-1'));

      expect(result.message).toBe('Invalid');
    });
  });

  describe('handleSearchUsers', () => {
    it('returns users on success', async () => {
      const users = [{ uid: 'u1', username: 'alice' }];
      mockSearchUsers.mockResolvedValue({ ok: true, value: users });

      const result = JSON.parse(await handleSearchUsers({ query: 'alice' }, 'user-1'));

      expect(result.users).toEqual(users);
      expect(mockSearchUsers).toHaveBeenCalledWith('alice', undefined);
    });

    it('passes limit parameter', async () => {
      mockSearchUsers.mockResolvedValue({ ok: true, value: [] });

      await handleSearchUsers({ query: 'test', limit: 5 }, 'user-1');

      expect(mockSearchUsers).toHaveBeenCalledWith('test', 5);
    });

    it('returns error on failure', async () => {
      mockSearchUsers.mockResolvedValue({ ok: false, error: new Error('Search failed') });

      const result = JSON.parse(await handleSearchUsers({ query: 'q' }, 'user-1'));

      expect(result.message).toBe('Search failed');
    });
  });
});
