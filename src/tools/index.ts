import { Server } from '@modelcontextprotocol/sdk/server/index.js';
import {
  ListToolsRequestSchema,
  CallToolRequestSchema,
} from '@modelcontextprotocol/sdk/types.js';

// Content tools
import { createPostTool, handleCreatePost } from './content.js';
import { getPostTool, handleGetPost } from './content.js';
import { createFeedTool, handleCreateFeed } from './content.js';
import { getFeedTool, handleGetFeed } from './content.js';

// Feed tools
import { followFeedTool, handleFollowFeed } from './feeds.js';
import { unfollowFeedTool, handleUnfollowFeed } from './feeds.js';
import { submitToFeedTool, handleSubmitToFeed } from './feeds.js';

// Profile tools
import { getProfileTool, handleGetProfile } from './profiles.js';
import { updateProfileTool, handleUpdateProfile } from './profiles.js';
import { searchUsersTool, handleSearchUsers } from './profiles.js';

// Search tools
import { searchTool, handleSearch } from './search.js';

// Compound tools
import { setupProfileTool, handleSetupProfile } from './compound.js';
import { createAndSubmitTool, handleCreateAndSubmit } from './compound.js';
import { createFeedAndFollowTool, handleCreateFeedAndFollow } from './compound.js';

// Comment tools
import { createCommentTool, handleCreateComment } from './comments.js';
import { listCommentsTool, handleListComments } from './comments.js';

const ALL_TOOLS = [
  createPostTool,
  getPostTool,
  createFeedTool,
  getFeedTool,
  followFeedTool,
  unfollowFeedTool,
  submitToFeedTool,
  getProfileTool,
  updateProfileTool,
  searchUsersTool,
  searchTool,
  setupProfileTool,
  createAndSubmitTool,
  createFeedAndFollowTool,
  createCommentTool,
  listCommentsTool,
];

const HANDLERS: Record<string, (args: any, userId: string) => Promise<string>> = {
  gn_create_post: handleCreatePost,
  gn_get_post: handleGetPost,
  gn_create_feed: handleCreateFeed,
  gn_get_feed: handleGetFeed,
  gn_follow_feed: handleFollowFeed,
  gn_unfollow_feed: handleUnfollowFeed,
  gn_submit_to_feed: handleSubmitToFeed,
  gn_get_profile: handleGetProfile,
  gn_update_profile: handleUpdateProfile,
  gn_search_users: handleSearchUsers,
  gn_search: handleSearch,
  gn_setup_profile: handleSetupProfile,
  gn_create_and_submit: handleCreateAndSubmit,
  gn_create_feed_and_follow: handleCreateFeedAndFollow,
  gn_create_comment: handleCreateComment,
  gn_list_comments: handleListComments,
};

export function registerTools(server: Server, userId: string): void {
  server.setRequestHandler(ListToolsRequestSchema, async () => ({
    tools: ALL_TOOLS,
  }));

  server.setRequestHandler(CallToolRequestSchema, async (request) => {
    const { name, arguments: args } = request.params;
    const handler = HANDLERS[name];

    if (!handler) {
      throw new Error(`Unknown tool: ${name}`);
    }

    const result = await handler(args ?? {}, userId);
    return { content: [{ type: 'text', text: result }] };
  });
}
