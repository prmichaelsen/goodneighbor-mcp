// Example: Claude Anthropic API + Good Neighbor MCP Server Integration
// This demonstrates how to use Claude's API directly with your GCP-deployed MCP server

import Anthropic from '@anthropic-ai/sdk';
import { GoogleAuth } from 'google-auth-library';
import axios from 'axios';
import dotenv from 'dotenv';

dotenv.config();

class ClaudeMCPClient {
  constructor() {
    this.anthropic = new Anthropic({
      apiKey: process.env.ANTHROPIC_API_KEY,
    });
    
    this.mcpServiceUrl = process.env.MCP_SERVICE_URL;
    this.auth = new GoogleAuth({
      keyFilename: process.env.GOOGLE_APPLICATION_CREDENTIALS,
      scopes: ['https://www.googleapis.com/auth/cloud-platform']
    });
  }

  async getAuthToken() {
    const client = await this.auth.getClient();
    const accessToken = await client.getAccessToken();
    return accessToken.token;
  }

  async callMCPTool(toolName, parameters) {
    try {
      const token = await this.getAuthToken();
      
      const response = await axios.post(`${this.mcpServiceUrl}/mcp/call`, {
        tool: toolName,
        parameters: parameters
      }, {
        headers: {
          'Authorization': `Bearer ${token}`,
          'Content-Type': 'application/json'
        }
      });
      
      return response.data;
    } catch (error) {
      console.error('MCP Tool call failed:', error.response?.data || error.message);
      throw error;
    }
  }

  async chatWithTools(message) {
    try {
      const tools = [
        {
          name: "search_posts",
          description: "Search for posts in Good Neighbor",
          input_schema: {
            type: "object",
            properties: {
              query: { type: "string", description: "Search query" },
              hitsPerPage: { type: "number", description: "Number of results" }
            },
            required: ["query"]
          }
        },
        {
          name: "create_post",
          description: "Create a new post in Good Neighbor",
          input_schema: {
            type: "object",
            properties: {
              title: { type: "string", description: "Post title" },
              content: { type: "string", description: "Post content" },
              tags: { type: "array", items: { type: "string" }, description: "Post tags" }
            },
            required: ["title", "content"]
          }
        },
        {
          name: "get_feeds",
          description: "Get available feeds",
          input_schema: {
            type: "object",
            properties: {
              type: { type: "string", description: "Feed type filter" }
            }
          }
        }
      ];

      const response = await this.anthropic.messages.create({
        model: "claude-3-5-sonnet-20241022",
        max_tokens: 4000,
        messages: [{ role: "user", content: message }],
        tools: tools,
        tool_choice: "auto"
      });

      // Handle tool calls
      if (response.content.some(content => content.type === 'tool_use')) {
        const toolResults = [];
        
        for (const content of response.content) {
          if (content.type === 'tool_use') {
            console.log(`🔧 Calling tool: ${content.name}`);
            console.log(`📝 Parameters:`, content.input);
            
            try {
              const result = await this.callMCPTool(content.name, content.input);
              console.log(`✅ Tool result:`, result);
              
              toolResults.push({
                tool_use_id: content.id,
                type: "tool_result",
                content: JSON.stringify(result)
              });
            } catch (error) {
              console.log(`❌ Tool error:`, error.message);
              toolResults.push({
                tool_use_id: content.id,
                type: "tool_result",
                content: `Error: ${error.message}`,
                is_error: true
              });
            }
          }
        }

        // Continue conversation with tool results
        const followUpResponse = await this.anthropic.messages.create({
          model: "claude-3-5-sonnet-20241022",
          max_tokens: 4000,
          messages: [
            { role: "user", content: message },
            { role: "assistant", content: response.content },
            { role: "user", content: toolResults }
          ]
        });

        return followUpResponse;
      }

      return response;
    } catch (error) {
      console.error('Claude API call failed:', error);
      throw error;
    }
  }
}

// Example usage
async function main() {
  console.log('🚀 Starting Claude + Good Neighbor MCP Integration Example\n');
  
  const client = new ClaudeMCPClient();
  
  try {
    // Example 1: Search for posts
    console.log('📋 Example 1: Searching for posts about "community"');
    const response1 = await client.chatWithTools(
      "Search for posts about 'community' and tell me what you find"
    );
    console.log('🤖 Claude Response:', response1.content[0].text);
    console.log('\n' + '='.repeat(80) + '\n');

    // Example 2: Get feeds
    console.log('📋 Example 2: Getting available feeds');
    const response2 = await client.chatWithTools(
      "Show me all available feeds in the Good Neighbor platform"
    );
    console.log('🤖 Claude Response:', response2.content[0].text);
    console.log('\n' + '='.repeat(80) + '\n');

    // Example 3: Create a post (if you want to test this)
    // console.log('📋 Example 3: Creating a test post');
    // const response3 = await client.chatWithTools(
    //   "Create a new post titled 'Test from Claude API' with content about testing the integration between Claude and Good Neighbor"
    // );
    // console.log('🤖 Claude Response:', response3.content[0].text);

  } catch (error) {
    console.error('❌ Error:', error.message);
  }
}

// Run the example if this file is executed directly
if (import.meta.url === `file://${process.argv[1]}`) {
  main();
}

export default ClaudeMCPClient;
