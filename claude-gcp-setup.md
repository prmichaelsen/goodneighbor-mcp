# Setting Up Claude Anthropic with Google Cloud Platform

This guide shows how to connect Claude Desktop to your Good Neighbor MCP server deployed on Google Cloud Run.

## Prerequisites

1. **Claude Desktop**: Download and install [Claude Desktop](https://claude.ai/download)
2. **Google Cloud Account**: With billing enabled
3. **Good Neighbor MCP Server**: This project, ready for deployment

## Deployment Options

### Option 1: Claude Desktop + Cloud Run (Recommended)

This setup allows Claude Desktop to connect to your MCP server running on Google Cloud Run.

#### Step 1: Deploy MCP Server to Cloud Run

```bash
# Set your project variables
export PROJECT_ID="your-gcp-project-id"
export SERVICE_NAME="goodneighbor-mcp"
export REGION="us-central1"
export DEBUG_API_KEY="your-goodneighbor-debug-api-key"
export GOODNEIGHBOR_BASE_URL="https://your-goodneighbor-api.com"

# Use the automated deployment script
./deploy-to-cloudrun.sh $PROJECT_ID

# Or deploy manually:
# Build and push image
docker build -t gcr.io/$PROJECT_ID/$SERVICE_NAME .
docker push gcr.io/$PROJECT_ID/$SERVICE_NAME

# Deploy to Cloud Run (unauthenticated for Claude Desktop access)
gcloud run deploy $SERVICE_NAME \
  --image gcr.io/$PROJECT_ID/$SERVICE_NAME \
  --port 8080 \
  --set-env-vars DEBUG_API_KEY="$DEBUG_API_KEY" \
  --set-env-vars GOODNEIGHBOR_BASE_URL="$GOODNEIGHBOR_BASE_URL" \
  --allow-unauthenticated \
  --region $REGION \
  --platform managed \
  --memory 512Mi \
  --cpu 1 \
  --min-instances 0 \
  --max-instances 10
```

#### Step 2: Get Your Service URL

```bash
# Get the service URL
gcloud run services describe $SERVICE_NAME --region=$REGION --format="value(status.url)"
```

#### Step 3: Configure Claude Desktop

Create or update your Claude Desktop MCP configuration file:

**macOS**: `~/Library/Application Support/Claude/claude_desktop_config.json`
**Windows**: `%APPDATA%\Claude\claude_desktop_config.json`

```json
{
  "mcpServers": {
    "goodneighbor-mcp": {
      "command": "npx",
      "args": ["-y", "@modelcontextprotocol/server-fetch", "https://YOUR-SERVICE-URL/sse"]
    }
  }
}
```

Replace `YOUR-SERVICE-URL` with the actual URL from Step 2.

#### Step 4: Test the Connection

1. Restart Claude Desktop
2. Start a new conversation
3. You should see the Good Neighbor MCP tools available
4. Test with a simple command like: "Search for posts about 'hello'"

### Option 2: Claude Desktop + Local Development

For local development and testing:

#### Step 1: Run MCP Server Locally

```bash
# Set environment variables
export DEBUG_API_KEY="your-debug-api-key"
export GOODNEIGHBOR_BASE_URL="http://localhost:3001"

# Build and run
npm run build
npm run start:stdio
```

#### Step 2: Configure Claude Desktop (Local)

```json
{
  "mcpServers": {
    "goodneighbor-mcp": {
      "command": "node",
      "args": ["build/index.js"],
      "cwd": "/path/to/goodneighbor-mcp",
      "env": {
        "DEBUG_API_KEY": "your-debug-api-key",
        "GOODNEIGHBOR_BASE_URL": "http://localhost:3001"
      }
    }
  }
}
```

### Option 3: Claude API + Cloud Run (Advanced)

For programmatic access using Claude API:

#### Step 1: Deploy with Authentication

```bash
# Deploy with authentication required
gcloud run deploy $SERVICE_NAME \
  --image gcr.io/$PROJECT_ID/$SERVICE_NAME \
  --port 8080 \
  --set-env-vars DEBUG_API_KEY="$DEBUG_API_KEY" \
  --set-env-vars GOODNEIGHBOR_BASE_URL="$GOODNEIGHBOR_BASE_URL" \
  --no-allow-unauthenticated \
  --region $REGION
```

#### Step 2: Use Cloud Run Proxy

```bash
# Install and run proxy
gcloud components install cloud-run-proxy
gcloud run services proxy $SERVICE_NAME --port=8080 --region=$REGION
```

#### Step 3: Configure MCP Client

```json
{
  "mcpServers": {
    "goodneighbor-mcp": {
      "command": "npx",
      "args": ["-y", "@modelcontextprotocol/server-fetch", "http://localhost:8080/sse"]
    }
  }
}
```

## Security Considerations

### For Production Use

1. **Use Secret Manager** for sensitive environment variables:

```bash
# Store API key in Secret Manager
echo -n "$DEBUG_API_KEY" | gcloud secrets create debug-api-key --data-file=-

# Deploy with secret
gcloud run deploy $SERVICE_NAME \
  --image gcr.io/$PROJECT_ID/$SERVICE_NAME \
  --set-secrets DEBUG_API_KEY=debug-api-key:latest \
  --set-env-vars GOODNEIGHBOR_BASE_URL="$GOODNEIGHBOR_BASE_URL" \
  --no-allow-unauthenticated \
  --region $REGION
```

2. **Enable IAM Authentication** for production deployments
3. **Use HTTPS** for all communications
4. **Monitor access logs** in Google Cloud Console

### For Development/Testing

- Use `--allow-unauthenticated` for easier Claude Desktop integration
- Monitor usage to avoid unexpected costs
- Use Cloud Run's automatic scaling (0 instances when not in use)

## Troubleshooting

### Common Issues

1. **Claude Desktop can't connect**:
   - Verify the service URL is correct and accessible
   - Check that the service is deployed with `--allow-unauthenticated`
   - Test the `/health` endpoint: `curl https://your-service-url/health`

2. **MCP tools not appearing**:
   - Restart Claude Desktop after configuration changes
   - Check the configuration file syntax
   - Verify the SSE endpoint: `curl https://your-service-url/sse`

3. **API authentication errors**:
   - Verify `DEBUG_API_KEY` is correctly set
   - Check that `GOODNEIGHBOR_BASE_URL` is accessible from Cloud Run
   - Review Cloud Run logs: `gcloud logs read --service=$SERVICE_NAME`

### Debug Commands

```bash
# Test health endpoint
curl https://your-service-url/health

# Test MCP endpoint
curl https://your-service-url/

# View logs
gcloud logs read --service=$SERVICE_NAME --region=$REGION --limit=50

# Check service status
gcloud run services describe $SERVICE_NAME --region=$REGION
```

## Cost Optimization

- **Cloud Run Pricing**: Pay only for actual usage
- **Automatic Scaling**: Scales to 0 when not in use
- **Resource Limits**: 512Mi memory, 1 CPU is sufficient for most use cases
- **Regional Deployment**: Choose region closest to your users

## Next Steps

1. Deploy your MCP server to Cloud Run
2. Configure Claude Desktop with your service URL
3. Test the integration with Good Neighbor API calls
4. Set up monitoring and alerting for production use
5. Consider implementing caching for frequently accessed data

## Available MCP Tools

Once connected, Claude will have access to these Good Neighbor tools:

- `goodneighbor_api_call` - Generic API proxy
- `search_posts` - Search posts via Algolia
- `create_post` - Create new posts
- `get_feeds` - Retrieve feeds
- `create_feed` - Create new feeds
- `get_profile` - Get user profiles
- `update_profile` - Update profiles
- `get_profile_board` - Get profile boards
- `create_profile_board` - Create profile boards
- `test_algolia_search` - Test search functionality

## Example Usage

Once configured, you can ask Claude:

- "Search for posts about 'community events'"
- "Create a new post about the neighborhood cleanup"
- "Get the list of available feeds"
- "Update my public profile with new information"
- "Create a profile board for local recommendations"
