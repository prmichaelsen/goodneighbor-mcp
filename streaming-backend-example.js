#!/usr/bin/env node

/**
 * Streaming Backend Server for Frontend Chat Webapp
 * Uses Server-Sent Events (SSE) to stream responses from Good Neighbor MCP server
 * Authenticates using the created service account
 */

const express = require('express');
const cors = require('cors');
const { GoogleAuth } = require('google-auth-library');
const path = require('path');

const app = express();
const PORT = process.env.PORT || 3003;

// Middleware
app.use(cors({
  origin: '*',
  credentials: true,
  optionsSuccessStatus: 200
}));
app.use(express.json());

// Initialize Google Auth with service account
const auth = new GoogleAuth({
  keyFile: path.join(__dirname, 'goodneighbor-frontend-chat-key.json'),
  scopes: ['https://www.googleapis.com/auth/cloud-platform']
});

// Good Neighbor MCP server URL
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
 * Parse chat message for commands
 */
function parseChatMessage(message) {
  const trimmed = message.trim();
  
  if (trimmed.startsWith('/search ')) {
    return {
      tool: 'search_posts',
      arguments: { 
        query: trimmed.replace('/search ', ''), 
        hitsPerPage: 10 
      }
    };
  }
  
  if (trimmed === '/feeds') {
    return {
      tool: 'get_feeds',
      arguments: { limit: 10 }
    };
  }
  
  if (trimmed.startsWith('/profile ')) {
    const username = trimmed.replace('/profile ', '');
    return {
      tool: 'get_profile',
      arguments: { username }
    };
  }
  
  if (trimmed === '/help') {
    return {
      tool: 'help',
      arguments: {},
      localResponse: {
        message: 'Available commands:',
        commands: [
          '/search <query> - Search posts',
          '/feeds - Get available feeds',
          '/profile <username> - Get user profile',
          '/help - Show this help message'
        ]
      }
    };
  }
  
  // Default: treat as search query
  return {
    tool: 'search_posts',
    arguments: { query: trimmed, hitsPerPage: 5 }
  };
}

/**
 * Send SSE message
 */
function sendSSE(res, type, data) {
  const message = JSON.stringify({ type, ...data, timestamp: Date.now() });
  res.write(`data: ${message}\n\n`);
}

// Health check endpoint
app.get('/health', (req, res) => {
  res.json({ 
    status: 'healthy', 
    timestamp: new Date().toISOString(),
    service: 'streaming-chat-backend'
  });
});

// Regular chat endpoint (non-streaming)
app.post('/api/chat', async (req, res) => {
  try {
    const { message, tool, arguments: toolArgs } = req.body;
    
    // Determine MCP request
    let mcpRequest;
    if (message) {
      mcpRequest = parseChatMessage(message);
    } else if (tool && toolArgs) {
      mcpRequest = { tool, arguments: toolArgs };
    } else {
      return res.status(400).json({ 
        error: 'Either message or tool+arguments must be provided' 
      });
    }

    // Handle local responses (like help)
    if (mcpRequest.localResponse) {
      return res.json({
        success: true,
        data: mcpRequest.localResponse,
        tool: mcpRequest.tool
      });
    }

    // Get access token and call MCP server
    const accessToken = await getAccessToken();
    
    const mcpResponse = await fetch(`${MCP_SERVER_URL}/mcp/call`, {
      method: 'POST',
      headers: {
        'Authorization': `Bearer ${accessToken}`,
        'Content-Type': 'application/json'
      },
      body: JSON.stringify(mcpRequest)
    });

    if (!mcpResponse.ok) {
      throw new Error(`MCP server responded with ${mcpResponse.status}: ${mcpResponse.statusText}`);
    }

    const result = await mcpResponse.json();
    res.json({
      success: true,
      data: result,
      tool: mcpRequest.tool
    });

  } catch (error) {
    console.error('Chat API error:', error);
    res.status(500).json({ 
      error: 'Internal server error',
      message: error.message 
    });
  }
});

// Streaming chat endpoint using Server-Sent Events
app.post('/api/chat/stream', async (req, res) => {
  // Set SSE headers
  res.writeHead(200, {
    'Content-Type': 'text/event-stream',
    'Cache-Control': 'no-cache',
    'Connection': 'keep-alive',
    'Access-Control-Allow-Origin': '*',
    'Access-Control-Allow-Headers': 'Content-Type, Authorization',
    'Access-Control-Allow-Methods': 'POST, OPTIONS'
  });

  // Send initial connection confirmation
  sendSSE(res, 'connected', { message: 'Stream connected' });

  try {
    const { message, tool, arguments: toolArgs } = req.body;
    
    // Send processing status
    sendSSE(res, 'status', { message: 'Processing your request...' });

    // Determine MCP request
    let mcpRequest;
    if (message) {
      mcpRequest = parseChatMessage(message);
      sendSSE(res, 'parsed', { 
        command: mcpRequest.tool, 
        message: `Parsed command: ${mcpRequest.tool}` 
      });
    } else if (tool && toolArgs) {
      mcpRequest = { tool, arguments: toolArgs };
      sendSSE(res, 'direct', { 
        tool: mcpRequest.tool, 
        message: `Direct tool call: ${mcpRequest.tool}` 
      });
    } else {
      sendSSE(res, 'error', { message: 'Either message or tool+arguments must be provided' });
      res.end();
      return;
    }

    // Handle local responses (like help)
    if (mcpRequest.localResponse) {
      sendSSE(res, 'result', { data: mcpRequest.localResponse });
      sendSSE(res, 'complete', { message: 'Request completed' });
      res.end();
      return;
    }

    // Get service account token
    sendSSE(res, 'auth', { message: 'Authenticating with service account...' });
    const accessToken = await getAccessToken();
    sendSSE(res, 'auth', { message: 'Authentication successful' });

    // Call MCP server
    sendSSE(res, 'calling', { 
      tool: mcpRequest.tool, 
      message: `Calling Good Neighbor MCP server...` 
    });
    
    const mcpResponse = await fetch(`${MCP_SERVER_URL}/mcp/call`, {
      method: 'POST',
      headers: {
        'Authorization': `Bearer ${accessToken}`,
        'Content-Type': 'application/json'
      },
      body: JSON.stringify(mcpRequest)
    });

    if (!mcpResponse.ok) {
      throw new Error(`MCP server error: ${mcpResponse.status} ${mcpResponse.statusText}`);
    }

    const result = await mcpResponse.json();
    sendSSE(res, 'response', { message: 'Received response from MCP server' });

    // Stream the result based on its structure
    if (result.data) {
      if (Array.isArray(result.data)) {
        // Stream array items one by one
        sendSSE(res, 'streaming', { 
          message: `Streaming ${result.data.length} items...`,
          total: result.data.length 
        });

        for (let i = 0; i < result.data.length; i++) {
          sendSSE(res, 'item', { 
            index: i, 
            total: result.data.length,
            progress: `${i + 1}/${result.data.length}`,
            data: result.data[i] 
          });
          
          // Add small delay for streaming effect
          await new Promise(resolve => setTimeout(resolve, 150));
        }
      } else if (typeof result.data === 'object') {
        // Stream object properties
        const entries = Object.entries(result.data);
        sendSSE(res, 'streaming', { 
          message: `Streaming object with ${entries.length} properties...`,
          total: entries.length 
        });

        for (let i = 0; i < entries.length; i++) {
          const [key, value] = entries[i];
          sendSSE(res, 'property', { 
            index: i, 
            total: entries.length,
            progress: `${i + 1}/${entries.length}`,
            key,
            value 
          });
          
          await new Promise(resolve => setTimeout(resolve, 100));
        }
      } else {
        // Stream single result
        sendSSE(res, 'result', { data: result.data });
      }
    } else {
      // Stream entire result
      sendSSE(res, 'result', { data: result });
    }

    // Send completion
    sendSSE(res, 'complete', { 
      message: 'Stream completed successfully',
      tool: mcpRequest.tool 
    });

  } catch (error) {
    console.error('Streaming error:', error);
    sendSSE(res, 'error', { 
      message: error.message,
      error: error.name 
    });
  } finally {
    res.end();
  }
});

// CORS preflight handler
app.options('/api/chat/stream', (req, res) => {
  res.header('Access-Control-Allow-Origin', '*');
  res.header('Access-Control-Allow-Methods', 'POST, OPTIONS');
  res.header('Access-Control-Allow-Headers', 'Content-Type, Authorization');
  res.sendStatus(200);
});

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
  console.log(`🚀 Streaming Chat Backend Server running on port ${PORT}`);
  console.log(`📡 Health check: http://localhost:${PORT}/health`);
  console.log(`💬 Chat API: http://localhost:${PORT}/api/chat`);
  console.log(`🌊 Streaming API: http://localhost:${PORT}/api/chat/stream`);
  console.log(`🔗 MCP Server URL: ${MCP_SERVER_URL}`);
  console.log(`🔐 Service Account: goodneighbor-frontend-chat@com-f5-parm.iam.gserviceaccount.com`);
});

module.exports = app;
