# Frontend Chat Webapp Service Account Setup

## Overview
This guide explains how to use the created service account for your frontend chat webapp to authenticate with Google Cloud services and access the Good Neighbor MCP server.

## Service Account Details
- **Service Account Name**: `goodneighbor-frontend-chat`
- **Email**: `goodneighbor-frontend-chat@com-f5-parm.iam.gserviceaccount.com`
- **Key File**: `goodneighbor-frontend-chat-key.json`
- **Permissions**: `roles/run.invoker` (can invoke Cloud Run services)

## Security Considerations

⚠️ **IMPORTANT SECURITY NOTES**:

1. **Never expose service account keys in client-side code** - The JSON key file contains sensitive credentials
2. **Use a backend proxy** - Frontend should call your backend, which then uses the service account
3. **Consider using Identity-Aware Proxy (IAP)** for additional security
4. **Rotate keys regularly** for security best practices

## Recommended Architecture

```
Frontend Chat App → Your Backend API → Good Neighbor MCP Server (Cloud Run)
                                   ↑
                            Uses Service Account Key
```

## Implementation Options

### Option 1: Backend Proxy (Recommended)

Create a backend service that uses the service account key:

```javascript
// backend-server.js
const { GoogleAuth } = require('google-auth-library');
const express = require('express');
const app = express();

// Initialize Google Auth with service account
const auth = new GoogleAuth({
  keyFile: './goodneighbor-frontend-chat-key.json',
  scopes: ['https://www.googleapis.com/auth/cloud-platform']
});

app.post('/api/chat', async (req, res) => {
  try {
    // Get authenticated client
    const authClient = await auth.getClient();
    
    // Get access token
    const accessToken = await authClient.getAccessToken();
    
    // Call Good Neighbor MCP server
    const response = await fetch('https://your-goodneighbor-mcp-url/mcp/call', {
      method: 'POST',
      headers: {
        'Authorization': `Bearer ${accessToken.token}`,
        'Content-Type': 'application/json'
      },
      body: JSON.stringify(req.body)
    });
    
    const data = await response.json();
    res.json(data);
  } catch (error) {
    res.status(500).json({ error: error.message });
  }
});
```

### Option 2: Environment Variables (Server-side only)

For server-side applications, you can use environment variables:

```bash
# Set environment variable
export GOOGLE_APPLICATION_CREDENTIALS="./goodneighbor-frontend-chat-key.json"
```

```javascript
// Your backend code
const { GoogleAuth } = require('google-auth-library');

const auth = new GoogleAuth({
  scopes: ['https://www.googleapis.com/auth/cloud-platform']
});

// The library will automatically use GOOGLE_APPLICATION_CREDENTIALS
```

## Frontend Integration

Your frontend should call your backend API, not directly use the service account:

```javascript
// frontend-chat.js
class ChatService {
  async sendMessage(message) {
    try {
      const response = await fetch('/api/chat', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json'
        },
        body: JSON.stringify({
          tool: 'search_posts',
          arguments: {
            query: message,
            hitsPerPage: 10
          }
        })
      });
      
      return await response.json();
    } catch (error) {
      console.error('Chat service error:', error);
      throw error;
    }
  }
}
```

## Package Dependencies

Add these to your backend's package.json:

```json
{
  "dependencies": {
    "google-auth-library": "^9.0.0",
    "express": "^4.18.0"
  }
}
```

## Testing the Service Account

You can test the service account authentication:

```bash
# Test authentication
gcloud auth activate-service-account --key-file=goodneighbor-frontend-chat-key.json

# Test Cloud Run access (replace with your actual service URL)
curl -H "Authorization: Bearer $(gcloud auth print-access-token)" \
     https://your-goodneighbor-mcp-url/health
```

## Available MCP Tools

Your frontend can access these Good Neighbor MCP tools through your backend:

1. `goodneighbor_api_call` - Generic API proxy
2. `search_posts` - Search posts using Algolia
3. `create_post` - Create new posts
4. `get_feeds` - Get available feeds
5. `create_feed` - Create new feeds
6. `get_profile` - Get user profiles
7. `update_profile` - Update user profiles
8. `get_profile_board` - Get profile boards
9. `create_profile_board` - Create profile boards
10. `test_algolia_search` - Test search functionality

## Example Chat Integration

```javascript
// Example: Search posts in chat
async function handleChatMessage(userMessage) {
  if (userMessage.startsWith('/search ')) {
    const query = userMessage.replace('/search ', '');
    
    const response = await fetch('/api/chat', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        tool: 'search_posts',
        arguments: {
          query: query,
          hitsPerPage: 5
        }
      })
    });
    
    const results = await response.json();
    return formatSearchResults(results);
  }
}
```

## Security Best Practices

1. **Never commit the key file** - It's already added to .gitignore
2. **Use HTTPS only** for all communications
3. **Implement rate limiting** on your backend API
4. **Validate all inputs** before forwarding to MCP server
5. **Log access attempts** for security monitoring
6. **Rotate service account keys** every 90 days

## Key Rotation

To rotate the service account key:

```bash
# Create new key
gcloud iam service-accounts keys create new-key.json \
    --iam-account=goodneighbor-frontend-chat@com-f5-parm.iam.gserviceaccount.com

# Update your application to use new key
# Then delete old key
gcloud iam service-accounts keys delete KEY_ID \
    --iam-account=goodneighbor-frontend-chat@com-f5-parm.iam.gserviceaccount.com
```

## Troubleshooting

### Common Issues:

1. **403 Forbidden**: Check that service account has `roles/run.invoker` permission
2. **Authentication failed**: Verify key file path and format
3. **CORS errors**: Ensure your backend handles CORS properly
4. **Token expired**: Implement token refresh in your backend

### Debug Commands:

```bash
# Check service account permissions
gcloud projects get-iam-policy com-f5-parm \
    --flatten="bindings[].members" \
    --filter="bindings.members:goodneighbor-frontend-chat@com-f5-parm.iam.gserviceaccount.com"

# List service account keys
gcloud iam service-accounts keys list \
    --iam-account=goodneighbor-frontend-chat@com-f5-parm.iam.gserviceaccount.com
```

## Next Steps

1. Set up your backend proxy service
2. Implement authentication flow
3. Test with Good Neighbor MCP endpoints
4. Add error handling and logging
5. Deploy to your hosting platform
6. Monitor usage and performance
