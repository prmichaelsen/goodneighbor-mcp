#!/usr/bin/env node

/**
 * Direct Anthropic API + Good Neighbor MCP Server Integration
 * 
 * This example bypasses Google Cloud Vertex AI quota issues by using
 * Anthropic's API directly while still leveraging your MCP server.
 */

import Anthropic from '@anthropic-ai/sdk';
import fetch from 'node-fetch';

// Configuration
const config = {
  anthropicApiKey: process.env.ANTHROPIC_API_KEY, // Get from console.anthropic.com
  mcpServerUrl: process.env.MCP_SERVER_URL || 'http://localhost:8080', // Your deployed MCP server
  model: 'claude-3-sonnet-20240229'
};

// Validate configuration
if (!config.anthropicApiKey) {
  console.error('❌ ANTHROPIC_API_KEY environment variable is required');
  console.error('   Get your API key from: https://console.anthropic.com');
  process.exit(1);
}

// Initialize Anthropic client
const anthropic = new Anthropic({
  apiKey: config.anthropicApiKey,
});

// Good Neighbor MCP Tools definitions for Claude
const goodNeighborTools = [
  {
    name: "search_posts",
    description: "Search Good Neighbor posts using Algolia",
    input_schema: {
      type: "object",
      properties: {
        query: { type: "string", description: "Search query string" },
        filters: { type: "string", description: "Algolia filters (e.g., 'type:post')" },
        hitsPerPage: { type: "number", description: "Number of results per page (default: 20)" },
        page: { type: "number", description: "Page number (default: 0)" }
      },
      required: ["query"]
    }
  },
  {
    name: "get_feeds",
    description: "Get available feeds from Good Neighbor",
    input_schema: {
      type: "object",
      properties: {
        type: { 
          type: "string", 
          enum: ["user", "geographic", "role", "dynamic"],
          description: "Filter by feed type" 
        },
        limit: { type: "number", description: "Limit number of results" }
      }
    }
  },
  {
    name: "create_post",
    description: "Create a new post in Good Neighbor",
    input_schema: {
      type: "object",
      properties: {
        title: { type: "string", description: "Post title" },
        content: { type: "string", description: "Post content (markdown supported)" },
        tags: { 
          type: "array", 
          items: { type: "string" },
          description: "Post tags/hashtags" 
        },
        feedIds: { 
          type: "array", 
          items: { type: "string" },
          description: "Feed IDs to submit to" 
        }
      },
      required: ["title", "content"]
    }
  },
  {
    name: "get_profile",
    description: "Get user profile by username",
    input_schema: {
      type: "object",
      properties: {
        username: { type: "string", description: "Username to lookup" }
      },
      required: ["username"]
    }
  }
];

// Function to call MCP server tools
async function callMcpTool(toolName, parameters) {
  try {
    console.log(`🔧 Calling MCP tool: ${toolName}`);
    console.log(`📝 Parameters:`, JSON.stringify(parameters, null, 2));
    
    const response = await fetch(`${config.mcpServerUrl}/mcp/call`, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
      },
      body: JSON.stringify({
        tool: toolName,
        parameters: parameters
      })
    });

    if (!response.ok) {
      throw new Error(`MCP server responded with ${response.status}: ${response.statusText}`);
    }

    const result = await response.json();
    console.log(`✅ MCP tool result:`, JSON.stringify(result, null, 2));
    return result;
  } catch (error) {
    console.error(`❌ Error calling MCP tool ${toolName}:`, error.message);
    return { error: error.message };
  }
}

// Main conversation function
async function chatWithClaude(userMessage) {
  try {
    console.log(`\n🤖 User: ${userMessage}`);
    console.log('=' .repeat(60));

    // Send message to Claude with tool definitions
    const message = await anthropic.messages.create({
      model: config.model,
      max_tokens: 1000,
      tools: goodNeighborTools,
      tool_choice: { type: "auto" },
      messages: [
        {
          role: "user",
          content: userMessage
        }
      ]
    });

    console.log(`\n💭 Claude's response:`);
    
    // Process Claude's response
    const toolResults = [];
    
    for (const block of message.content) {
      if (block.type === 'text') {
        console.log(block.text);
      } else if (block.type === 'tool_use') {
        console.log(`\n🔧 Claude wants to use tool: ${block.name}`);
        
        // Call the MCP server
        const toolResult = await callMcpTool(block.name, block.input);
        
        toolResults.push({
          tool_use_id: block.id,
          content: JSON.stringify(toolResult)
        });
      }
    }

    // If Claude used tools, send the results back for a follow-up response
    if (toolResults.length > 0) {
      console.log(`\n🔄 Sending tool results back to Claude...`);
      
      const followUpMessage = await anthropic.messages.create({
        model: config.model,
        max_tokens: 1000,
        messages: [
          {
            role: "user",
            content: userMessage
          },
          {
            role: "assistant",
            content: message.content
          },
          {
            role: "user",
            content: toolResults
          }
        ]
      });

      console.log(`\n💭 Claude's follow-up response:`);
      for (const block of followUpMessage.content) {
        if (block.type === 'text') {
          console.log(block.text);
        }
      }
    }

  } catch (error) {
    console.error('❌ Error in conversation:', error.message);
    if (error.status === 401) {
      console.error('   Check your ANTHROPIC_API_KEY');
    }
  }
}

// Example usage
async function runExamples() {
  console.log('🚀 Direct Anthropic API + Good Neighbor MCP Integration');
  console.log('======================================================');
  console.log(`📡 MCP Server: ${config.mcpServerUrl}`);
  console.log(`🤖 Claude Model: ${config.model}`);
  console.log('');

  // Example conversations
  const examples = [
    "Search for posts about 'community events' in Good Neighbor",
    "Get the available user feeds",
    "Create a post titled 'Welcome to the Community' with content 'Hello everyone! Excited to be here.'",
    "Look up the profile for username 'john_doe'"
  ];

  for (const example of examples) {
    await chatWithClaude(example);
    console.log('\n' + '='.repeat(80) + '\n');
    
    // Wait a bit between requests
    await new Promise(resolve => setTimeout(resolve, 1000));
  }
}

// Run if called directly
if (import.meta.url === `file://${process.argv[1]}`) {
  runExamples().catch(console.error);
}

export { chatWithClaude, callMcpTool, goodNeighborTools };
