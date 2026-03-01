import { resolveService, SERVICE_NAMES } from '../core-services.js';

// --- gn_follow_feed ---

export const followFeedTool = {
  name: 'gn_follow_feed',
  description: 'Follow a feed to receive its content in your timeline',
  inputSchema: {
    type: 'object' as const,
    properties: {
      feedId: { type: 'string', description: 'The ID of the feed to follow' },
    },
    required: ['feedId'],
  },
};

export interface FollowFeedArgs {
  feedId: string;
}

export async function handleFollowFeed(args: FollowFeedArgs, userId: string): Promise<string> {
  const feedService = resolveService(SERVICE_NAMES.FEED);
  const result = await feedService.followFeed(args.feedId, userId);
  if (!result.ok) {
    return JSON.stringify({ error: result.error.constructor.name, message: result.error.message });
  }
  return JSON.stringify({ success: true, feedId: args.feedId });
}

// --- gn_unfollow_feed ---

export const unfollowFeedTool = {
  name: 'gn_unfollow_feed',
  description: 'Unfollow a feed to stop receiving its content',
  inputSchema: {
    type: 'object' as const,
    properties: {
      feedId: { type: 'string', description: 'The ID of the feed to unfollow' },
    },
    required: ['feedId'],
  },
};

export interface UnfollowFeedArgs {
  feedId: string;
}

export async function handleUnfollowFeed(args: UnfollowFeedArgs, userId: string): Promise<string> {
  const feedService = resolveService(SERVICE_NAMES.FEED);
  const result = await feedService.unfollowFeed(args.feedId, userId);
  if (!result.ok) {
    return JSON.stringify({ error: result.error.constructor.name, message: result.error.message });
  }
  return JSON.stringify({ success: true, feedId: args.feedId });
}

// --- gn_submit_to_feed ---

export const submitToFeedTool = {
  name: 'gn_submit_to_feed',
  description: 'Submit a post to a feed for inclusion',
  inputSchema: {
    type: 'object' as const,
    properties: {
      feedId: { type: 'string', description: 'The ID of the feed to submit to' },
      postId: { type: 'string', description: 'The ID of the post to submit' },
    },
    required: ['feedId', 'postId'],
  },
};

export interface SubmitToFeedArgs {
  feedId: string;
  postId: string;
}

export async function handleSubmitToFeed(args: SubmitToFeedArgs, userId: string): Promise<string> {
  const feedService = resolveService(SERVICE_NAMES.FEED);
  const result = await feedService.submitToFeed(args.feedId, args.postId, userId);
  if (!result.ok) {
    return JSON.stringify({ error: result.error.constructor.name, message: result.error.message });
  }
  return JSON.stringify({ submission: result.value });
}
