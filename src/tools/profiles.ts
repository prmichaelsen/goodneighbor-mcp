import { resolveService, SERVICE_NAMES } from '../core-services.js';

// --- gn_get_profile ---

export const getProfileTool = {
  name: 'gn_get_profile',
  description: 'Get a public profile by user ID',
  inputSchema: {
    type: 'object' as const,
    properties: {
      userId: { type: 'string', description: 'The user ID to look up' },
    },
    required: ['userId'],
  },
};

export interface GetProfileArgs {
  userId: string;
}

export async function handleGetProfile(args: GetProfileArgs, userId: string): Promise<string> {
  const profileService = resolveService(SERVICE_NAMES.PROFILE);
  const result = await profileService.getPublicProfileById(args.userId);
  if (!result.ok) {
    return JSON.stringify({ error: result.error.constructor.name, message: result.error.message });
  }
  return JSON.stringify({ profile: result.value });
}

// --- gn_update_profile ---

export const updateProfileTool = {
  name: 'gn_update_profile',
  description: 'Update the current user\'s public profile',
  inputSchema: {
    type: 'object' as const,
    properties: {
      displayName: { type: 'string', description: 'Display name' },
      bio: { type: 'string', description: 'Bio/about text' },
      avatarUrl: { type: 'string', description: 'URL to avatar image' },
      coverImageUrl: { type: 'string', description: 'URL to cover image' },
      location: { type: 'string', description: 'Location' },
      website: { type: 'string', description: 'Website URL' },
      username: { type: 'string', description: 'Username' },
    },
    required: [],
  },
};

export interface UpdateProfileArgs {
  displayName?: string;
  bio?: string;
  avatarUrl?: string;
  coverImageUrl?: string;
  location?: string;
  website?: string;
  username?: string;
}

export async function handleUpdateProfile(args: UpdateProfileArgs, userId: string): Promise<string> {
  const profileService = resolveService(SERVICE_NAMES.PROFILE);
  const result = await profileService.updatePublicProfile(userId, args);
  if (!result.ok) {
    return JSON.stringify({ error: result.error.constructor.name, message: result.error.message });
  }
  return JSON.stringify({ success: true });
}

// --- gn_search_users ---

export const searchUsersTool = {
  name: 'gn_search_users',
  description: 'Search for users by name, username, or bio',
  inputSchema: {
    type: 'object' as const,
    properties: {
      query: { type: 'string', description: 'Search query' },
      limit: { type: 'number', description: 'Max results to return (default 20)' },
    },
    required: ['query'],
  },
};

export interface SearchUsersArgs {
  query: string;
  limit?: number;
}

export async function handleSearchUsers(args: SearchUsersArgs, userId: string): Promise<string> {
  const profileService = resolveService(SERVICE_NAMES.PROFILE);
  const result = await profileService.searchUsers(args.query, args.limit);
  if (!result.ok) {
    return JSON.stringify({ error: result.error.constructor.name, message: result.error.message });
  }
  return JSON.stringify({ users: result.value });
}
