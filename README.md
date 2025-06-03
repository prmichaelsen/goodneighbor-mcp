# Good Neighbor MCP Server

A Model Context Protocol (MCP) server that provides tools to interact with the Good Neighbor API routes.

## Overview

This MCP server acts as a proxy to all Good Neighbor API endpoints, allowing you to make authenticated requests to the Good Neighbor application through MCP tools.

## Features

- **API Proxy**: Access any Good Neighbor API route through the `goodneighbor_api_call` tool
- **Specialized Tools**: Purpose-built tools for common operations like searching posts, creating content, and managing profiles
- **Chat Debugging**: Fetch chat sessions by username for debugging purposes
- **Authentication**: Uses DEBUG_API_KEY for secure API access
- **Flexible Requests**: Supports GET, POST, PUT, PATCH, DELETE methods
- **Query Parameters**: Pass URL parameters for search and filtering
- **Request Body**: Send JSON data for POST/PUT/PATCH requests

## Setup

### 1. Build the Server

```bash
npm run build
```

### 2. Configuration

The server uses environment variables for configuration:

- `DEBUG_API_KEY`: API key for authentication (set this to your debug API key)
- `GOODNEIGHBOR_BASE_URL`: Base URL of the Good Neighbor application (default: `http://localhost:3001`)

### 3. MCP Client Configuration

Add to your MCP client configuration:

```json
{
  "mcpServers": {
    "goodneighbor-mcp": {
      "command": "node",
      "args": ["build/index.js"],
      "cwd": "/path/to/goodneighbor-mcp",
      "env": {
        "DEBUG_API_KEY": "YOUR_DEBUG_API_KEY_HERE",
        "GOODNEIGHBOR_BASE_URL": "http://localhost:3001"
      }
    }
  }
}
```

## Usage

### Available Tools

#### `goodneighbor_api_call`

Make requests to any Good Neighbor API endpoint.

**Parameters:**
- `endpoint` (required): API endpoint path (e.g., "search/proxy", "posts/create")
- `method` (required): HTTP method (GET, POST, PUT, PATCH, DELETE)
- `data` (optional): Request body data for POST/PUT/PATCH requests
- `params` (optional): Query parameters as an object

#### `get_chat_sessions_by_username`

Fetch chat sessions by username for debugging purposes.

**Parameters:**
- `username` (required): Username to fetch chat sessions for
- `includeMessages` (optional): Whether to include chat messages in the response (default: true)

### Examples

#### Search for Posts via Algolia Proxy

```javascript
// Using goodneighbor_api_call
{
  "endpoint": "search/proxy",
  "method": "POST",
  "data": {
    "query": "posts",
    "hitsPerPage": 10
  }
}

// Or using search_posts tool
{
  "query": "posts",
  "hitsPerPage": 10
}
```

#### Create a New Post

```javascript
// Using goodneighbor_api_call
{
  "endpoint": "posts/create",
  "method": "POST",
  "data": {
    "title": "Hello Neighbors",
    "content": "This is my first post!",
    "tags": ["introduction", "hello"]
  }
}

// Or using create_post tool
{
  "title": "Hello Neighbors",
  "content": "This is my first post!",
  "tags": ["introduction", "hello"]
}
```

#### Get Feeds

```javascript
// Using goodneighbor_api_call
{
  "endpoint": "feeds",
  "method": "GET"
}

// Or using get_feeds tool
{
  "type": "user",
  "limit": 10
}
```

#### Get Chat Sessions by Username

```javascript
// Using get_chat_sessions_by_username tool
{
  "username": "patricmichaels",
  "includeMessages": true
}
```

## Available API Routes

The server can proxy requests to any Good Neighbor API endpoint, including:

- `search/proxy` - Algolia search proxy
- `posts/create` - Create new posts
- `feeds` - Feed management
- `feeds/{feedId}/follow` - Follow feeds
- `profile/update-public` - Update public profile
- `profile-board/create` - Create profile boards
- And any other API routes in the Good Neighbor application

## Deployment

### Local Development

```bash
# Set environment variables
export DEBUG_API_KEY="your_debug_api_key"
export GOODNEIGHBOR_BASE_URL="http://localhost:3001"

# Run the stdio server (for local MCP clients)
npm run start:stdio

# Or run the HTTP server (for remote access)
npm run dev
```

### Google Cloud Run Deployment

Deploy your MCP server to Google Cloud Run for remote access:

#### Quick Deployment

```bash
# Make sure you have gcloud CLI and Docker installed
./deploy-to-cloudrun.sh YOUR_PROJECT_ID
```

#### Manual Deployment

See [CLOUD_RUN_DEPLOYMENT.md](./CLOUD_RUN_DEPLOYMENT.md) for detailed instructions.

#### HTTP Endpoints (Cloud Run)

When deployed to Cloud Run, the server provides:

- **Health Check**: `https://your-service-url/health`
- **MCP SSE Endpoint**: `https://your-service-url/sse`
- **Service Info**: `https://your-service-url/`

#### MCP Client Configuration (Remote)

For remote MCP servers:

```json
{
  "mcpServers": {
    "goodneighbor": {
      "command": "npx",
      "args": ["-y", "@modelcontextprotocol/server-fetch", "https://your-service-url/sse"]
    }
  }
}
```

## Development

### Running Locally

The server supports both stdio (local) and HTTP/SSE (remote) transports:

```bash
# Build the project
npm run build

# Run stdio server (for local MCP clients)
npm run start:stdio

# Run HTTP server (for remote MCP clients)
npm run start
```

### Testing

- **Local**: The stdio server communicates via the MCP protocol over stdin/stdout
- **Remote**: The HTTP server provides SSE endpoints for remote MCP clients
- Connect to an MCP client to test functionality

## Security

- Never commit API keys to version control
- Use environment variables for sensitive configuration
- The DEBUG_API_KEY should only be used in development environments
- For production Cloud Run deployments, use Google Secret Manager
- Ensure the Good Neighbor application is running and accessible at the configured base URL
