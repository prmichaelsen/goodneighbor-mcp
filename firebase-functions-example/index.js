const functions = require('firebase-functions');
const { GoogleAuth } = require('google-auth-library');
const admin = require('firebase-admin');

// Initialize Firebase Admin
admin.initializeApp();

// Initialize Google Auth with service account
const auth = new GoogleAuth({
  keyFile: './goodneighbor-frontend-chat-key.json',
  scopes: ['https://www.googleapis.com/auth/cloud-platform']
});

const MCP_SERVER_URL = functions.config().goodneighbor?.mcp_url || 'https://your-mcp-server-url';

/**
 * Callable function for frontend chat
 * Authenticates users and proxies requests to Good Neighbor MCP server
 */
exports.chatWithGoodNeighbor = functions.https.onCall(async (data, context) => {
  // Verify user is authenticated
  if (!context.auth) {
    throw new functions.https.HttpsError(
      'unauthenticated', 
      'User must be authenticated to use chat'
    );
  }

  const { tool, arguments: toolArgs, message } = data;

  try {
    // Get service account access token
    const authClient = await auth.getClient();
    const accessToken = await authClient.getAccessToken();

    let mcpRequest;

    // Handle different input formats
    if (message) {
      // Parse chat message for commands
      mcpRequest = parseChatMessage(message);
    } else if (tool && toolArgs) {
      // Direct tool call
      mcpRequest = { tool, arguments: toolArgs };
    } else {
      throw new functions.https.HttpsError(
        'invalid-argument',
        'Either message or tool+arguments must be provided'
      );
    }

    // Call MCP server with service account authentication
    const response = await fetch(`${MCP_SERVER_URL}/mcp/call`, {
      method: 'POST',
      headers: {
        'Authorization': `Bearer ${accessToken.token}`,
        'Content-Type': 'application/json'
      },
      body: JSON.stringify(mcpRequest)
    });

    if (!response.ok) {
      throw new functions.https.HttpsError(
        'internal',
        `MCP server error: ${response.status} ${response.statusText}`
      );
    }

    const result = await response.json();

    // Log usage for monitoring
    console.log(`User ${context.auth.uid} used tool: ${mcpRequest.tool}`);

    return {
      success: true,
      data: result,
      user: context.auth.uid,
      timestamp: admin.firestore.Timestamp.now()
    };

  } catch (error) {
    console.error('Chat function error:', error);
    
    if (error instanceof functions.https.HttpsError) {
      throw error;
    }
    
    throw new functions.https.HttpsError(
      'internal',
      'An error occurred while processing your request'
    );
  }
});

/**
 * Parse chat message for commands
 */
function parseChatMessage(message) {
  const trimmedMessage = message.trim();

  // Search command: /search <query>
  if (trimmedMessage.startsWith('/search ')) {
    const query = trimmedMessage.replace('/search ', '');
    return {
      tool: 'search_posts',
      arguments: { query, hitsPerPage: 5 }
    };
  }

  // Feeds command: /feeds
  if (trimmedMessage === '/feeds') {
    return {
      tool: 'get_feeds',
      arguments: { limit: 10 }
    };
  }

  // Profile command: /profile <username>
  if (trimmedMessage.startsWith('/profile ')) {
    const username = trimmedMessage.replace('/profile ', '');
    return {
      tool: 'get_profile',
      arguments: { username }
    };
  }

  // Help command
  if (trimmedMessage === '/help') {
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
    arguments: { query: trimmedMessage, hitsPerPage: 3 }
  };
}

/**
 * HTTP endpoint for health checks
 */
exports.healthCheck = functions.https.onRequest((req, res) => {
  res.json({
    status: 'healthy',
    timestamp: new Date().toISOString(),
    service: 'goodneighbor-chat-proxy'
  });
});

/**
 * Scheduled function to rotate service account keys (optional)
 */
exports.rotateServiceAccountKey = functions.pubsub
  .schedule('0 0 1 */3 *') // Every 3 months
  .onRun(async (context) => {
    console.log('Service account key rotation reminder');
    // Add key rotation logic here if needed
    return null;
  });
