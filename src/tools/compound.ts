import { resolveService, SERVICE_NAMES } from '../core-services.js';

// --- gn_setup_profile ---

export const setupProfileTool = {
  name: 'gn_setup_profile',
  description: 'Set up a user profile: update profile data and create a default board',
  inputSchema: {
    type: 'object' as const,
    properties: {
      displayName: { type: 'string', description: 'Display name' },
      bio: { type: 'string', description: 'Bio/about text' },
      avatarUrl: { type: 'string', description: 'URL to avatar image' },
      username: { type: 'string', description: 'Username' },
    },
    required: ['displayName'],
  },
};

export interface SetupProfileArgs {
  displayName: string;
  bio?: string;
  avatarUrl?: string;
  username?: string;
}

export async function handleSetupProfile(args: SetupProfileArgs, userId: string): Promise<string> {
  const profileService = resolveService(SERVICE_NAMES.PROFILE);

  // Step 1: Update profile
  const updateResult = await profileService.updatePublicProfile(userId, args);
  if (!updateResult.ok) {
    return JSON.stringify({ error: updateResult.error.constructor.name, message: updateResult.error.message });
  }

  // Step 2: Create default board (tolerate ConflictError — board may already exist)
  const boardResult = await profileService.createDefaultBoard(userId);
  if (!boardResult.ok && boardResult.error.constructor.name !== 'ConflictError') {
    return JSON.stringify({ error: boardResult.error.constructor.name, message: boardResult.error.message });
  }

  return JSON.stringify({
    success: true,
    boardCreated: boardResult.ok,
    boardAlreadyExisted: !boardResult.ok,
  });
}

// --- gn_create_and_submit ---

export const createAndSubmitTool = {
  name: 'gn_create_and_submit',
  description: 'Create a post and immediately submit it to a feed',
  inputSchema: {
    type: 'object' as const,
    properties: {
      title: { type: 'string', description: 'Post title' },
      content: { type: 'string', description: 'Post content/body' },
      feedId: { type: 'string', description: 'Feed ID to submit the post to' },
      tags: { type: 'array', items: { type: 'string' }, description: 'Tags for the post' },
      isPublic: { type: 'boolean', description: 'Whether the post is publicly visible' },
    },
    required: ['title', 'content', 'feedId'],
  },
};

export interface CreateAndSubmitArgs {
  title: string;
  content: string;
  feedId: string;
  tags?: string[];
  isPublic?: boolean;
}

export async function handleCreateAndSubmit(args: CreateAndSubmitArgs, userId: string): Promise<string> {
  const contentService = resolveService(SERVICE_NAMES.CONTENT);
  const feedService = resolveService(SERVICE_NAMES.FEED);

  // Step 1: Create the post
  const postResult = await contentService.createPost(
    { title: args.title, content: args.content, tags: args.tags, isPublic: args.isPublic },
    userId,
  );
  if (!postResult.ok) {
    return JSON.stringify({ error: postResult.error.constructor.name, message: postResult.error.message });
  }

  // Step 2: Submit to feed
  const submitResult = await feedService.submitToFeed(args.feedId, postResult.value.id, userId);
  if (!submitResult.ok) {
    return JSON.stringify({ error: submitResult.error.constructor.name, message: submitResult.error.message });
  }

  return JSON.stringify({ post: postResult.value, submission: submitResult.value });
}

// --- gn_create_feed_and_follow ---

export const createFeedAndFollowTool = {
  name: 'gn_create_feed_and_follow',
  description: 'Create a new feed and automatically follow it',
  inputSchema: {
    type: 'object' as const,
    properties: {
      name: { type: 'string', description: 'Feed name' },
      description: { type: 'string', description: 'Feed description' },
      subtype: {
        type: 'string',
        enum: ['user', 'feed', 'dynamic', 'list', 'board'],
        description: 'Feed subtype',
      },
      tags: { type: 'array', items: { type: 'string' }, description: 'Tags for the feed' },
      isPublic: { type: 'boolean', description: 'Whether the feed is publicly visible' },
    },
    required: ['name', 'description', 'subtype'],
  },
};

export interface CreateFeedAndFollowArgs {
  name: string;
  description: string;
  subtype: 'user' | 'feed' | 'dynamic' | 'list' | 'board';
  tags?: string[];
  isPublic?: boolean;
}

export async function handleCreateFeedAndFollow(args: CreateFeedAndFollowArgs, userId: string): Promise<string> {
  const contentService = resolveService(SERVICE_NAMES.CONTENT);
  const feedService = resolveService(SERVICE_NAMES.FEED);

  // Step 1: Create the feed
  const feedResult = await contentService.createFeed(args, userId);
  if (!feedResult.ok) {
    return JSON.stringify({ error: feedResult.error.constructor.name, message: feedResult.error.message });
  }

  // Step 2: Follow the feed
  const followResult = await feedService.followFeed(feedResult.value.id, userId);
  if (!followResult.ok) {
    return JSON.stringify({ error: followResult.error.constructor.name, message: followResult.error.message });
  }

  return JSON.stringify({ feed: feedResult.value, followed: true });
}
