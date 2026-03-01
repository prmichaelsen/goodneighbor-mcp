import { resolveService, SERVICE_NAMES } from '../core-services.js';

// --- gn_create_comment ---

export const createCommentTool = {
  name: 'gn_create_comment',
  description: 'Add a comment to a post',
  inputSchema: {
    type: 'object' as const,
    properties: {
      postId: { type: 'string', description: 'The ID of the post to comment on' },
      content: { type: 'string', description: 'Comment text' },
    },
    required: ['postId', 'content'],
  },
};

export interface CreateCommentArgs {
  postId: string;
  content: string;
}

export async function handleCreateComment(args: CreateCommentArgs, userId: string): Promise<string> {
  const commentService = resolveService(SERVICE_NAMES.COMMENT);
  const result = await commentService.createComment(args.postId, args.content, userId);
  if (!result.ok) {
    return JSON.stringify({ error: result.error.constructor.name, message: result.error.message });
  }
  return JSON.stringify({ comment: result.value });
}

// --- gn_list_comments ---

export const listCommentsTool = {
  name: 'gn_list_comments',
  description: 'List comments on a post with pagination',
  inputSchema: {
    type: 'object' as const,
    properties: {
      postId: { type: 'string', description: 'The ID of the post' },
      page: { type: 'number', description: 'Page number (default 1)' },
      limit: { type: 'number', description: 'Results per page (default 20)' },
      sortDirection: {
        type: 'string',
        enum: ['asc', 'desc'],
        description: 'Sort direction (default desc)',
      },
    },
    required: ['postId'],
  },
};

export interface ListCommentsArgs {
  postId: string;
  page?: number;
  limit?: number;
  sortDirection?: 'asc' | 'desc';
}

export async function handleListComments(args: ListCommentsArgs, userId: string): Promise<string> {
  const commentService = resolveService(SERVICE_NAMES.COMMENT);
  const result = await commentService.getComments(args.postId, {
    page: args.page,
    limit: args.limit,
    sortDirection: args.sortDirection,
  });
  if (!result.ok) {
    return JSON.stringify({ error: result.error.constructor.name, message: result.error.message });
  }
  return JSON.stringify({ comments: result.value });
}
