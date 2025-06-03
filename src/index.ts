#!/usr/bin/env node

import { Server } from '@modelcontextprotocol/sdk/server/index.js';
import { StdioServerTransport } from '@modelcontextprotocol/sdk/server/stdio.js';
import {
  CallToolRequestSchema,
  ListToolsRequestSchema,
} from '@modelcontextprotocol/sdk/types.js';
import axios from 'axios';

const DEBUG_API_KEY = process.env.DEBUG_API_KEY;
const GOODNEIGHBOR_BASE_URL = process.env.GOODNEIGHBOR_BASE_URL || 'http://localhost:3001';

if (!DEBUG_API_KEY) {
  console.error('DEBUG_API_KEY environment variable is required');
  process.exit(1);
}

// TypeScript assertion since we've checked for existence above
const API_KEY: string = DEBUG_API_KEY;

const server = new Server(
  {
    name: 'goodneighbor-mcp',
    version: '1.0.0',
  },
  {
    capabilities: {
      tools: {},
    },
  }
);

// List available tools
server.setRequestHandler(ListToolsRequestSchema, async () => {
  return {
    tools: [
      {
        name: 'goodneighbor_api_call',
        description: 'Make API calls to Good Neighbor endpoints',
        inputSchema: {
          type: 'object',
          properties: {
            endpoint: {
              type: 'string',
              description: 'API endpoint path (e.g., "search/proxy", "posts/create")',
            },
            method: {
              type: 'string',
              enum: ['GET', 'POST', 'PUT', 'DELETE', 'PATCH'],
              description: 'HTTP method',
            },
            data: {
              type: 'object',
              description: 'Request body data (for POST, PUT, PATCH)',
            },
            params: {
              type: 'object',
              description: 'Query parameters',
            },
          },
          required: ['endpoint', 'method'],
        },
      },
      {
        name: 'search_posts',
        description: 'Search posts using Algolia proxy',
        inputSchema: {
          type: 'object',
          properties: {
            query: {
              type: 'string',
              description: 'Search query string',
            },
            filters: {
              type: 'string',
              description: 'Algolia filters (e.g., "type:post")',
            },
            hitsPerPage: {
              type: 'number',
              description: 'Number of results per page (default: 20)',
            },
            page: {
              type: 'number',
              description: 'Page number (default: 0)',
            },
          },
          required: ['query'],
        },
      },
      {
        name: 'create_post',
        description: 'Create a new post',
        inputSchema: {
          type: 'object',
          properties: {
            title: {
              type: 'string',
              description: 'Post title',
            },
            content: {
              type: 'string',
              description: 'Post content (markdown supported)',
            },
            tags: {
              type: 'array',
              items: { type: 'string' },
              description: 'Post tags/hashtags',
            },
            feedIds: {
              type: 'array',
              items: { type: 'string' },
              description: 'Feed IDs to submit to',
            },
          },
          required: ['title', 'content'],
        },
      },
      {
        name: 'get_feeds',
        description: 'Get available feeds',
        inputSchema: {
          type: 'object',
          properties: {
            type: {
              type: 'string',
              enum: ['user', 'geographic', 'role', 'dynamic'],
              description: 'Filter by feed type',
            },
            limit: {
              type: 'number',
              description: 'Limit number of results',
            },
          },
        },
      },
      {
        name: 'create_feed',
        description: 'Create a new feed',
        inputSchema: {
          type: 'object',
          properties: {
            name: {
              type: 'string',
              description: 'Feed name',
            },
            description: {
              type: 'string',
              description: 'Feed description',
            },
            type: {
              type: 'string',
              enum: ['user', 'geographic', 'role', 'dynamic'],
              description: 'Feed type',
            },
            isPublic: {
              type: 'boolean',
              description: 'Whether feed is public',
            },
            autoApproval: {
              type: 'boolean',
              description: 'Whether posts are auto-approved',
            },
          },
          required: ['name', 'type'],
        },
      },
      {
        name: 'get_profile',
        description: 'Get user profile by username',
        inputSchema: {
          type: 'object',
          properties: {
            username: {
              type: 'string',
              description: 'Username to lookup',
            },
          },
          required: ['username'],
        },
      },
      {
        name: 'update_profile',
        description: 'Update user profile (public or private)',
        inputSchema: {
          type: 'object',
          properties: {
            type: {
              type: 'string',
              enum: ['public', 'private'],
              description: 'Profile type to update',
            },
            data: {
              type: 'object',
              description: 'Profile data to update',
            },
          },
          required: ['type', 'data'],
        },
      },
      {
        name: 'get_profile_board',
        description: 'Get profile board for user',
        inputSchema: {
          type: 'object',
          properties: {
            userId: {
              type: 'string',
              description: 'User ID',
            },
          },
          required: ['userId'],
        },
      },
      {
        name: 'create_profile_board',
        description: 'Create profile board for user',
        inputSchema: {
          type: 'object',
          properties: {
            userId: {
              type: 'string',
              description: 'User ID',
            },
            name: {
              type: 'string',
              description: 'Board name',
            },
            widgets: {
              type: 'array',
              description: 'Initial widgets',
            },
          },
          required: ['userId'],
        },
      },
      {
        name: 'test_algolia_search',
        description: 'Test Algolia search functionality',
        inputSchema: {
          type: 'object',
          properties: {
            indexName: {
              type: 'string',
              description: 'Algolia index name (optional)',
            },
            query: {
              type: 'string',
              description: 'Test query',
            },
          },
        },
      },
      {
        name: 'get_chat_sessions_by_username',
        description: 'Fetch chat sessions by username for debugging purposes',
        inputSchema: {
          type: 'object',
          properties: {
            username: {
              type: 'string',
              description: 'Username to fetch chat sessions for',
            },
            includeMessages: {
              type: 'boolean',
              description: 'Whether to include chat messages in the response (default: true)',
            },
          },
          required: ['username'],
        },
      },
    ],
  };
});

// Handle tool calls
server.setRequestHandler(CallToolRequestSchema, async (request) => {
  const { name, arguments: args } = request.params;

  try {
    // Generic API call tool
    if (name === 'goodneighbor_api_call') {
      const { endpoint, method, data, params } = args as {
        endpoint: string;
        method: string;
        data?: any;
        params?: Record<string, any>;
      };

      return await makeApiCall(endpoint, method, data, params);
    }

    // Search posts using Algolia proxy
    if (name === 'search_posts') {
      const { query, filters, hitsPerPage = 20, page = 0 } = args as {
        query: string;
        filters?: string;
        hitsPerPage?: number;
        page?: number;
      };

      const searchParams = {
        query,
        filters,
        hitsPerPage,
        page,
      };

      return await makeApiCall('search/proxy', 'POST', searchParams);
    }

    // Create post
    if (name === 'create_post') {
      const { title, content, tags, feedIds } = args as {
        title: string;
        content: string;
        tags?: string[];
        feedIds?: string[];
      };

      const postData = {
        title,
        content,
        tags: tags || [],
        feedIds: feedIds || [],
      };

      return await makeApiCall('posts/create', 'POST', postData);
    }

    // Get feeds
    if (name === 'get_feeds') {
      const { type, limit } = args as {
        type?: string;
        limit?: number;
      };

      const params: Record<string, any> = {};
      if (type) params.type = type;
      if (limit) params.limit = limit;

      return await makeApiCall('feeds', 'GET', undefined, params);
    }

    // Create feed
    if (name === 'create_feed') {
      const { name: feedName, description, type, isPublic, autoApproval } = args as {
        name: string;
        description?: string;
        type: string;
        isPublic?: boolean;
        autoApproval?: boolean;
      };

      const feedData = {
        name: feedName,
        description,
        type,
        isPublic: isPublic ?? true,
        autoApproval: autoApproval ?? false,
      };

      return await makeApiCall('feeds/create', 'POST', feedData);
    }

    // Get profile
    if (name === 'get_profile') {
      const { username } = args as { username: string };
      return await makeApiCall(`profile/get-by-username/${username}`, 'GET');
    }

    // Update profile
    if (name === 'update_profile') {
      const { type, data } = args as {
        type: 'public' | 'private';
        data: any;
      };

      const endpoint = type === 'public' ? 'profile/update-public' : 'profile/update-private';
      return await makeApiCall(endpoint, 'PUT', data);
    }

    // Get profile board
    if (name === 'get_profile_board') {
      const { userId } = args as { userId: string };
      return await makeApiCall(`profile-board/${userId}`, 'GET');
    }

    // Create profile board
    if (name === 'create_profile_board') {
      const { userId, name: boardName, widgets } = args as {
        userId: string;
        name?: string;
        widgets?: any[];
      };

      const boardData = {
        userId,
        name: boardName,
        widgets: widgets || [],
      };

      return await makeApiCall('profile-board/create', 'POST', boardData);
    }

    // Test Algolia search
    if (name === 'test_algolia_search') {
      const { indexName, query } = args as {
        indexName?: string;
        query?: string;
      };

      const testData = {
        indexName,
        query: query || 'test',
      };

      return await makeApiCall('admin/debug/test-search', 'POST', testData);
    }

    // Get chat sessions by username
    if (name === 'get_chat_sessions_by_username') {
      const { username, includeMessages = true } = args as {
        username: string;
        includeMessages?: boolean;
      };

      // Step 1: Get the user's profile to find their userId
      const profileResponse = await makeApiCall(`profile/get-by-username/${username}`, 'GET');
      
      // Parse the profile response
      const profileResponseText = profileResponse.content[0].text;
      const profileData = JSON.parse(profileResponseText);
      
      if (profileData.status !== 200 || !profileData.data.profile) {
        return {
          content: [
            {
              type: 'text',
              text: JSON.stringify({
                error: 'User not found',
                username,
              }, null, 2),
            },
          ],
          isError: true,
        };
      }
      
      const userId = profileData.data.profile.userId;
      
      // Step 2: Query chat sessions for this user
      // First, get all sessions
      const sessionsResponse = await makeApiCall('chat/sessions', 'GET', undefined, {
        userId,
      });
      
      // Parse the sessions response
      const sessionsResponseText = sessionsResponse.content[0].text;
      const sessionsData = JSON.parse(sessionsResponseText);
      
      // Step 3: If includeMessages is true, get messages for each session
      if (includeMessages && sessionsData.status === 200 && sessionsData.data.sessionId) {
        const messagesResponse = await makeApiCall('chat/messages', 'GET', undefined, {
          sessionId: sessionsData.data.sessionId,
        });
        
        // Parse the messages response
        const messagesResponseText = messagesResponse.content[0].text;
        const messagesData = JSON.parse(messagesResponseText);
        
        // Combine sessions with messages
        return {
          content: [
            {
              type: 'text',
              text: JSON.stringify({
                username,
                userId,
                sessions: {
                  ...sessionsData.data,
                  messages: messagesData.data.messages,
                },
              }, null, 2),
            },
          ],
        };
      }
      
      // Return just the sessions if includeMessages is false
      return {
        content: [
          {
            type: 'text',
            text: JSON.stringify({
              username,
              userId,
              sessions: sessionsData.data,
            }, null, 2),
          },
        ],
      };
    }

    throw new Error(`Unknown tool: ${name}`);
  } catch (error) {
    const errorMessage = error instanceof Error ? error.message : 'Unknown error';
    return {
      content: [
        {
          type: 'text',
          text: JSON.stringify({
            error: 'Tool execution failed',
            message: errorMessage,
            tool: name,
            args,
          }, null, 2),
        },
      ],
      isError: true,
    };
  }
});

// Helper function to make API calls
async function makeApiCall(
  endpoint: string,
  method: string,
  data?: any,
  params?: Record<string, any>
) {
  try {
    // Construct the full URL
    const url = `${GOODNEIGHBOR_BASE_URL}/api/${endpoint}`;

    // Prepare headers
    const headers: Record<string, string> = {
      'Content-Type': 'application/json',
      'Authorization': `Bearer ${API_KEY}`,
    };

    // Make the API call using axios
    const response = await axios({
      method: method.toLowerCase() as any,
      url,
      headers,
      data: data || undefined,
      params: params || undefined,
      validateStatus: () => true, // Don't throw on HTTP error status codes
    });

    return {
      content: [
        {
          type: 'text',
          text: JSON.stringify({
            status: response.status,
            statusText: response.statusText,
            headers: response.headers,
            data: response.data,
          }, null, 2),
        },
      ],
    };
  } catch (error) {
    const errorMessage = error instanceof Error ? error.message : 'Unknown error';
    return {
      content: [
        {
          type: 'text',
          text: JSON.stringify({
            error: 'Request failed',
            message: errorMessage,
            endpoint,
            method,
          }, null, 2),
        },
      ],
      isError: true,
    };
  }
}

async function main() {
  const transport = new StdioServerTransport();
  await server.connect(transport);
  console.error('Good Neighbor MCP server running on stdio');
}

main().catch((error) => {
  console.error('Server error:', error);
  process.exit(1);
});
