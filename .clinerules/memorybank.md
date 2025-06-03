# Memory Bank - Good Neighbor MCP Server

## Project Overview
- **Project**: Good Neighbor MCP Server
- **Purpose**: Model Context Protocol server that provides tools to interact with Good Neighbor API routes
- **Language**: TypeScript/Node.js
- **Transport**: Supports both stdio (local) and HTTP/SSE (remote)

## Key Files and Structure
- `src/index.ts` - Main stdio server implementation
- `src/http-server.ts` - HTTP/SSE server for remote deployment
- `package.json` - Project configuration with dual start scripts
- `Dockerfile` - Multi-stage build for Cloud Run deployment
- `deploy-to-cloudrun.sh` - Automated deployment script
- `CLOUD_RUN_DEPLOYMENT.md` - Detailed deployment guide

## Environment Variables
- `DEBUG_API_KEY` - Required API key for Good Neighbor authentication
- `GOODNEIGHBOR_BASE_URL` - Base URL for Good Neighbor API (default: http://localhost:3001)
- `PORT` - Server port (automatically set by Cloud Run to 8080)

## Available MCP Tools
1. `goodneighbor_api_call` - Generic API proxy tool
2. `search_posts` - Algolia search proxy
3. `create_post` - Create new posts
4. `get_feeds` - Retrieve feeds
5. `create_feed` - Create new feeds
6. `get_profile` - Get user profiles
7. `update_profile` - Update user profiles
8. `get_profile_board` - Get profile boards
9. `create_profile_board` - Create profile boards
10. `test_algolia_search` - Test search functionality
11. `get_chat_sessions_by_username` - Fetch chat sessions by username for debugging

## Deployment Options
1. **Local Development**: Uses stdio transport for local MCP clients
2. **Google Cloud Run**: HTTP/SSE transport for remote access

## Google Cloud Run Configuration
- **Port**: 8080 (required by Cloud Run)
- **Health Check**: `/health` endpoint
- **MCP Endpoint**: `/sse` for Server-Sent Events
- **Authentication**: Configurable (unauthenticated for testing, authenticated for production)
- **Scaling**: 0-10 instances, 512Mi memory, 1 CPU

## Key Implementation Details
- Dual transport support (stdio and HTTP/SSE)
- Comprehensive error handling with structured responses
- CORS enabled for cross-origin requests
- Health check endpoint for Cloud Run compatibility
- Automated deployment script with interactive configuration
- Security best practices with Secret Manager integration

## Recent Changes (2025-06-03)
- **Chat Debugging Tool**: Added `get_chat_sessions_by_username` tool for debugging chat sessions
- **Test Script**: Created `test-chat-sessions.js` for testing the new chat debugging tool
- **Documentation**: Updated README.md and memory bank with new tool information

## Previous Changes (2025-05-27)
- **Claude API Integration**: Added `/mcp/call` endpoint for direct Claude API integration
- **Fixed TypeScript Errors**: Resolved all compilation issues in http-server.ts
- **Comprehensive Testing**: Created full test suite with 7/7 tests passing
- **SSE Endpoint**: Fixed Server-Sent Events endpoint for MCP protocol
- **Documentation**: Created complete Claude + GCP integration guides
- **Example Implementation**: Working Claude API client example with all tools

## Claude API Integration (2025-05-27)
- **New Endpoint**: `/mcp/call` - Direct API endpoint for Claude integration
- **Tool Validation**: Proper parameter and tool name validation
- **Error Handling**: Structured error responses for all scenarios
- **Test Coverage**: Comprehensive test suite covering all endpoints
- **Documentation Files**:
  - `claude-api-gcp-integration.md` - Complete integration guide
  - `claude-gcp-setup.md` - Alternative setup instructions
  - `example-claude-integration.js` - Working client example
  - `comprehensive-test.js` - Full test suite (7/7 tests passing)

## Previous Changes (2025-01-27)
- Updated package.json scripts to support both stdio and HTTP servers
- Created comprehensive Cloud Run deployment guide
- Added automated deployment script with interactive prompts
- Updated README with deployment instructions
- Configured proper Cloud Run container runtime contract
