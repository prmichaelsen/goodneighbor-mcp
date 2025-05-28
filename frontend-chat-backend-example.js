#!/usr/bin/env node

/**
 * Example Backend Server for Frontend Chat Webapp
 * Uses the created service account to authenticate with Good Neighbor MCP server
 */

const express = require('express');
const cors = require('cors');
const { GoogleAuth } = require('google-auth-library');
const path = require('path');

const app = express();
const PORT = process.env.PORT || 3002;

// Middleware
app.use(cors());
app.use(express.json());

// Initialize Google Auth with service account
const auth = new GoogleAuth({
  keyFile: path.join(__dirname, 'goodneighbor-frontend-chat-key.json'),
  scopes: ['https://www.googleapis.com/auth/cloud-platform']
});

// Good Neighbor MCP server URL (update this with your actual Cloud Run URL)
const MCP_SERVER_URL = process.env.MCP_SERVER_URL || 'https://your-goodneighbor-mcp-url';

/**
 * Get authenticated access token
 */
async function getAccessToken() {
  try {
    const authClient = await auth.getClient();
    const accessToken = await authClient.getAccessToken();
    return accessToken.token;
  } catch (error) {
    console.error('Failed to get access token:', error);
    throw new Error('Authentication failed');
  }
}

/**
 * Make authenticated request to MCP server
 */
async function callMCPServer(tool, arguments) {
  try {
    const accessToken = await getAccessToken();
    
    const response = await fetch(`${MCP_SERVER_URL}/mcp/call`, {
      method: 'POST',
      headers: {
        'Authorization': `Bearer ${accessToken}`,
        'Content-Type': 'application/json'
      },
      body: JSON.stringify({
        tool: tool,
        arguments: arguments
      })
    });

    if (!response.ok) {
      throw new Error(`MCP server responded with ${response.status}: ${response.statusText}`);
    }

    return await response.json();
  } catch (error) {
    console.error('MCP server call failed:', error);
    throw error;
  }
}

// Health check endpoint
app.get('/health', (req, res) => {
  res.json({ status: 'healthy', timestamp: new Date().toISOString() });
});

// Chat endpoint - handles various chat commands
app.post('/api/chat', async (req, res) => {
  try {
    const { message, tool, arguments: toolArgs } = req.body;

    // If message is provided, parse it for commands
    if (message) {
      const result = await handleChatMessage(message);
      res.json(result);
    } 
    // If tool and arguments are provided directly, use them
    else if (tool && toolArgs) {
      const result = await callMCPServer(tool, toolArgs);
      res.json(result);
    } 
    else {
      res.status(400).json({ 
        error: 'Either message or tool+arguments must be provided' 
      });
    }
  } catch (error) {
    console.error('Chat API error:', error);
    res.status(500).json({ 
      error: 'Internal server error',
      message: error.message 
    });
  }
});

// Search posts endpoint
app.post('/api/search', async (req, res) => {
  try {
    const { query, filters, hitsPerPage = 10, page = 0 } = req.body;
    
    if (!query) {
      return res.status(400).json({ error: 'Query is required' });
    }

    const result = await callMCPServer('search_posts', {
      query,
      filters,
      hitsPerPage,
      page
    });

    res.json(result);
  } catch (error) {
    console.error('Search API error:', error);
    res.status(500).json({ 
      error: 'Search failed',
      message: error.message 
    });
  }
});

// Create post endpoint
app.post('/api/posts', async (req, res) => {
  try {
    const { title, content, tags, feedIds } = req.body;
    
    if (!title || !content) {
      return res.status(400).json({ error: 'Title and content are required' });
    }

    const result = await callMCPServer('create_post', {
      title,
      content,
      tags,
      feedIds
    });

    res.json(result);
  } catch (error) {
    console.error('Create post API error:', error);
    res.status(500).json({ 
      error: 'Failed to create post',
      message: error.message 
    });
  }
});

// Get feeds endpoint
app.get('/api/feeds', async (req, res) => {
  try {
    const { type, limit } = req.query;
    
    const result = await callMCPServer('get_feeds', {
      type,
      limit: limit ? parseInt(limit) : undefined
    });

    res.json(result);
  } catch (error) {
    console.error('Get feeds API error:', error);
    res.status(500).json({ 
      error: 'Failed to get feeds',
      message: error.message 
    });
  }
});

// Get profile endpoint
app.get('/api/profile/:username', async (req, res) => {
  try {
    const { username } = req.params;
    
    const result = await callMCPServer('get_profile', {
      username
    });

    res.json(result);
  } catch (error) {
    console.error('Get profile API error:', error);
    res.status(500).json({ 
      error: 'Failed to get profile',
      message: error.message 
    });
  }
});

/**
 * Handle chat messages and parse commands
 */
async function handleChatMessage(message) {
  const trimmedMessage = message.trim();

  // Search command: /search <query>
  if (trimmedMessage.startsWith('/search ')) {
    const query = trimmedMessage.replace('/search ', '');
    return await callMCPServer('search_posts', {
      query,
      hitsPerPage: 5
    });
  }

  // Feeds command: /feeds
  if (trimmedMessage === '/feeds') {
    return await callMCPServer('get_feeds', {
      limit: 10
    });
  }

  // Profile command: /profile <username>
  if (trimmedMessage.startsWith('/profile ')) {
    const username = trimmedMessage.replace('/profile ', '');
    return await callMCPServer('get_profile', {
      username
    });
  }

  // Help command
  if (trimmedMessage === '/help') {
    return {
      message: 'Available commands:',
      commands: [
        '/search <query> - Search posts',
        '/feeds - Get available feeds',
        '/profile <username> - Get user profile',
        '/help - Show this help message'
      ]
    };
  }

  // Default: treat as search query
  return await callMCPServer('search_posts', {
    query: trimmedMessage,
    hitsPerPage: 3
  });
}

// Error handling middleware
app.use((error, req, res, next) => {
  console.error('Unhandled error:', error);
  res.status(500).json({
    error: 'Internal server error',
    message: process.env.NODE_ENV === 'development' ? error.message : 'Something went wrong'
  });
});

// Start server
app.listen(PORT, () => {
  console.log(`Frontend Chat Backend Server running on port ${PORT}`);
  console.log(`Health check: http://localhost:${PORT}/health`);
  console.log(`Chat API: http://localhost:${PORT}/api/chat`);
  console.log(`MCP Server URL: ${MCP_SERVER_URL}`);
});

module.exports = app;
