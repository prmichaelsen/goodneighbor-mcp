import { resolveService, SERVICE_NAMES } from '../core-services.js';

// --- gn_create_post ---

export const createPostTool = {
  name: 'gn_create_post',
  description: 'Create a new post in the Good Neighbor platform',
  inputSchema: {
    type: 'object' as const,
    properties: {
      title: { type: 'string', description: 'Post title' },
      content: { type: 'string', description: 'Post content/body' },
      tags: { type: 'array', items: { type: 'string' }, description: 'Tags for the post' },
      mentions: { type: 'array', items: { type: 'string' }, description: 'User mentions' },
      isPublic: { type: 'boolean', description: 'Whether the post is publicly visible' },
    },
    required: ['title', 'content'],
  },
};

export interface CreatePostArgs {
  title: string;
  content: string;
  tags?: string[];
  mentions?: string[];
  isPublic?: boolean;
}

export async function handleCreatePost(args: CreatePostArgs, userId: string): Promise<string> {
  const contentService = resolveService(SERVICE_NAMES.CONTENT);
  const result = await contentService.createPost(args, userId);
  if (!result.ok) {
    return JSON.stringify({ error: result.error.constructor.name, message: result.error.message });
  }
  return JSON.stringify({ post: result.value });
}

// --- gn_get_post ---

export const getPostTool = {
  name: 'gn_get_post',
  description: 'Get a post by its ID',
  inputSchema: {
    type: 'object' as const,
    properties: {
      postId: { type: 'string', description: 'The ID of the post to retrieve' },
    },
    required: ['postId'],
  },
};

export interface GetPostArgs {
  postId: string;
}

export async function handleGetPost(args: GetPostArgs, userId: string): Promise<string> {
  const contentService = resolveService(SERVICE_NAMES.CONTENT);
  const result = await contentService.getPost(args.postId);
  if (!result.ok) {
    return JSON.stringify({ error: result.error.constructor.name, message: result.error.message });
  }
  return JSON.stringify({ post: result.value });
}

// --- gn_create_feed ---

export const createFeedTool = {
  name: 'gn_create_feed',
  description: 'Create a new feed in the Good Neighbor platform',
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
      rules: { type: 'array', items: { type: 'string' }, description: 'Feed rules' },
      tags: { type: 'array', items: { type: 'string' }, description: 'Tags for the feed' },
      isPublic: { type: 'boolean', description: 'Whether the feed is publicly visible' },
    },
    required: ['name', 'description', 'subtype'],
  },
};

export interface CreateFeedArgs {
  name: string;
  description: string;
  subtype: 'user' | 'feed' | 'dynamic' | 'list' | 'board';
  rules?: string[];
  tags?: string[];
  isPublic?: boolean;
}

export async function handleCreateFeed(args: CreateFeedArgs, userId: string): Promise<string> {
  const contentService = resolveService(SERVICE_NAMES.CONTENT);
  const result = await contentService.createFeed(args, userId);
  if (!result.ok) {
    return JSON.stringify({ error: result.error.constructor.name, message: result.error.message });
  }
  return JSON.stringify({ feed: result.value });
}

// --- gn_get_feed ---

export const getFeedTool = {
  name: 'gn_get_feed',
  description: 'Get a feed by its ID',
  inputSchema: {
    type: 'object' as const,
    properties: {
      feedId: { type: 'string', description: 'The ID of the feed to retrieve' },
    },
    required: ['feedId'],
  },
};

export interface GetFeedArgs {
  feedId: string;
}

export async function handleGetFeed(args: GetFeedArgs, userId: string): Promise<string> {
  const contentService = resolveService(SERVICE_NAMES.CONTENT);
  const result = await contentService.getFeed(args.feedId);
  if (!result.ok) {
    return JSON.stringify({ error: result.error.constructor.name, message: result.error.message });
  }
  return JSON.stringify({ feed: result.value });
}
