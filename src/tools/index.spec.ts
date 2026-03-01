import { registerTools } from './index.js';
import { Server } from '@modelcontextprotocol/sdk/server/index.js';

// Mock all tool modules
jest.mock('./content.js', () => ({
  createPostTool: { name: 'gn_create_post', description: 'test', inputSchema: { type: 'object', properties: {} } },
  handleCreatePost: jest.fn().mockResolvedValue('{"ok":true}'),
  getPostTool: { name: 'gn_get_post', description: 'test', inputSchema: { type: 'object', properties: {} } },
  handleGetPost: jest.fn().mockResolvedValue('{"ok":true}'),
  createFeedTool: { name: 'gn_create_feed', description: 'test', inputSchema: { type: 'object', properties: {} } },
  handleCreateFeed: jest.fn().mockResolvedValue('{"ok":true}'),
  getFeedTool: { name: 'gn_get_feed', description: 'test', inputSchema: { type: 'object', properties: {} } },
  handleGetFeed: jest.fn().mockResolvedValue('{"ok":true}'),
}));

jest.mock('./feeds.js', () => ({
  followFeedTool: { name: 'gn_follow_feed', description: 'test', inputSchema: { type: 'object', properties: {} } },
  handleFollowFeed: jest.fn().mockResolvedValue('{"ok":true}'),
  unfollowFeedTool: { name: 'gn_unfollow_feed', description: 'test', inputSchema: { type: 'object', properties: {} } },
  handleUnfollowFeed: jest.fn().mockResolvedValue('{"ok":true}'),
  submitToFeedTool: { name: 'gn_submit_to_feed', description: 'test', inputSchema: { type: 'object', properties: {} } },
  handleSubmitToFeed: jest.fn().mockResolvedValue('{"ok":true}'),
}));

jest.mock('./profiles.js', () => ({
  getProfileTool: { name: 'gn_get_profile', description: 'test', inputSchema: { type: 'object', properties: {} } },
  handleGetProfile: jest.fn().mockResolvedValue('{"ok":true}'),
  updateProfileTool: { name: 'gn_update_profile', description: 'test', inputSchema: { type: 'object', properties: {} } },
  handleUpdateProfile: jest.fn().mockResolvedValue('{"ok":true}'),
  searchUsersTool: { name: 'gn_search_users', description: 'test', inputSchema: { type: 'object', properties: {} } },
  handleSearchUsers: jest.fn().mockResolvedValue('{"ok":true}'),
}));

jest.mock('./search.js', () => ({
  searchTool: { name: 'gn_search', description: 'test', inputSchema: { type: 'object', properties: {} } },
  handleSearch: jest.fn().mockResolvedValue('{"ok":true}'),
}));

jest.mock('./compound.js', () => ({
  setupProfileTool: { name: 'gn_setup_profile', description: 'test', inputSchema: { type: 'object', properties: {} } },
  handleSetupProfile: jest.fn().mockResolvedValue('{"ok":true}'),
  createAndSubmitTool: { name: 'gn_create_and_submit', description: 'test', inputSchema: { type: 'object', properties: {} } },
  handleCreateAndSubmit: jest.fn().mockResolvedValue('{"ok":true}'),
  createFeedAndFollowTool: { name: 'gn_create_feed_and_follow', description: 'test', inputSchema: { type: 'object', properties: {} } },
  handleCreateFeedAndFollow: jest.fn().mockResolvedValue('{"ok":true}'),
}));

jest.mock('./comments.js', () => ({
  createCommentTool: { name: 'gn_create_comment', description: 'test', inputSchema: { type: 'object', properties: {} } },
  handleCreateComment: jest.fn().mockResolvedValue('{"ok":true}'),
  listCommentsTool: { name: 'gn_list_comments', description: 'test', inputSchema: { type: 'object', properties: {} } },
  handleListComments: jest.fn().mockResolvedValue('{"ok":true}'),
}));

describe('registerTools', () => {
  let server: Server;
  let handlers: Map<any, Function>;

  beforeEach(() => {
    handlers = new Map();
    server = {
      setRequestHandler: jest.fn((schema: any, handler: Function) => {
        handlers.set(schema, handler);
      }),
    } as any;

    registerTools(server, 'test-user');
  });

  it('registers ListTools and CallTool handlers', () => {
    expect(server.setRequestHandler).toHaveBeenCalledTimes(2);
  });

  it('ListTools returns all 16 tools', async () => {
    const { ListToolsRequestSchema } = await import('@modelcontextprotocol/sdk/types.js');
    const handler = handlers.get(ListToolsRequestSchema)!;
    const result = await handler({});

    expect(result.tools).toHaveLength(16);

    const names = result.tools.map((t: any) => t.name);
    expect(names).toContain('gn_create_post');
    expect(names).toContain('gn_get_post');
    expect(names).toContain('gn_create_feed');
    expect(names).toContain('gn_get_feed');
    expect(names).toContain('gn_follow_feed');
    expect(names).toContain('gn_unfollow_feed');
    expect(names).toContain('gn_submit_to_feed');
    expect(names).toContain('gn_get_profile');
    expect(names).toContain('gn_update_profile');
    expect(names).toContain('gn_search_users');
    expect(names).toContain('gn_search');
    expect(names).toContain('gn_setup_profile');
    expect(names).toContain('gn_create_and_submit');
    expect(names).toContain('gn_create_feed_and_follow');
    expect(names).toContain('gn_create_comment');
    expect(names).toContain('gn_list_comments');
  });

  it('CallTool dispatches to correct handler', async () => {
    const { CallToolRequestSchema } = await import('@modelcontextprotocol/sdk/types.js');
    const handler = handlers.get(CallToolRequestSchema)!;

    const result = await handler({ params: { name: 'gn_create_post', arguments: { title: 'T' } } });

    expect(result.content).toHaveLength(1);
    expect(result.content[0].type).toBe('text');

    const { handleCreatePost } = await import('./content.js');
    expect(handleCreatePost).toHaveBeenCalledWith({ title: 'T' }, 'test-user');
  });

  it('CallTool throws for unknown tool', async () => {
    const { CallToolRequestSchema } = await import('@modelcontextprotocol/sdk/types.js');
    const handler = handlers.get(CallToolRequestSchema)!;

    await expect(
      handler({ params: { name: 'gn_nonexistent', arguments: {} } }),
    ).rejects.toThrow('Unknown tool: gn_nonexistent');
  });

  it('CallTool defaults to empty args when none provided', async () => {
    const { CallToolRequestSchema } = await import('@modelcontextprotocol/sdk/types.js');
    const handler = handlers.get(CallToolRequestSchema)!;

    await handler({ params: { name: 'gn_search' } });

    const { handleSearch } = await import('./search.js');
    expect(handleSearch).toHaveBeenCalledWith({}, 'test-user');
  });
});
