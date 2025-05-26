# Good Neighbor MCP Server

A Model Context Protocol (MCP) server that provides tools to interact with the Good Neighbor API routes.

## Overview

This MCP server acts as a proxy to all Good Neighbor API endpoints, allowing you to make authenticated requests to the Good Neighbor application through MCP tools.

## Features

- **API Proxy**: Access any Good Neighbor API route through the `goodneighbor_proxy` tool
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

#### `goodneighbor_proxy`

Make requests to any Good Neighbor API endpoint.

**Parameters:**
- `method` (required): HTTP method (GET, POST, PUT, PATCH, DELETE)
- `path` (required): API path (e.g., "search/proxy", "posts/create", "feeds")
- `params` (optional): Query parameters as an object
- `data` (optional): Request body data for POST/PUT/PATCH requests

### Examples

#### Search for Posts via Algolia Proxy

```javascript
{
  "method": "GET",
  "path": "search/proxy",
  "params": {
    "query": "posts",
    "hitsPerPage": 10
  }
}
```

#### Create a New Post

```javascript
{
  "method": "POST",
  "path": "posts/create",
  "data": {
    "title": "Hello Neighbors",
    "content": "This is my first post!",
    "tags": ["introduction", "hello"]
  }
}
```

#### Get Feeds

```javascript
{
  "method": "GET",
  "path": "feeds"
}
```

#### Follow a Feed

```javascript
{
  "method": "POST",
  "path": "feeds/FEED_ID/follow"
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

## Development

### Running the Server

```bash
# Set environment variables
export DEBUG_API_KEY="your_debug_api_key"
export GOODNEIGHBOR_BASE_URL="http://localhost:3001"

# Run the server
node build/index.js
```

### Testing

The server runs on stdio and communicates via the MCP protocol. Connect it to an MCP client to test functionality.

## Security

- Never commit API keys to version control
- Use environment variables for sensitive configuration
- The DEBUG_API_KEY should only be used in development environments
- Ensure the Good Neighbor application is running and accessible at the configured base URL
