# Google Cloud Run Deployment Guide

This guide shows how to deploy your Good Neighbor MCP server to Google Cloud Run following the [official Google Cloud Run MCP hosting documentation](https://cloud.google.com/run/docs/host-mcp-servers).

## Prerequisites

1. **Google Cloud Account**: Sign in to your Google Cloud account or [create one](https://cloud.google.com/free)
2. **Google Cloud Project**: Create or select a Google Cloud project
3. **Billing Enabled**: [Enable billing](https://cloud.google.com/billing/docs/how-to/modify-project) for your project
4. **Cloud Run API**: Enable the Cloud Run API in your project
5. **Docker**: Install Docker on your local machine
6. **Google Cloud CLI**: Install and configure the [gcloud CLI](https://cloud.google.com/sdk/docs/install)

## Environment Variables

Your MCP server requires the following environment variables:

- `DEBUG_API_KEY`: Your Good Neighbor API key (required)
- `GOODNEIGHBOR_BASE_URL`: Base URL for Good Neighbor API (optional, defaults to http://localhost:3001)
- `PORT`: Port number (automatically set by Cloud Run to 8080)

## Deployment Steps

### 1. Build and Push Container Image

```bash
# Set your project ID
export PROJECT_ID="your-project-id"
export SERVICE_NAME="goodneighbor-mcp"
export REGION="us-central1"  # or your preferred region

# Build and tag the image
docker build -t gcr.io/$PROJECT_ID/$SERVICE_NAME .

# Push to Google Container Registry
docker push gcr.io/$PROJECT_ID/$SERVICE_NAME
```

### 2. Deploy to Cloud Run

```bash
# Deploy the service
gcloud run deploy $SERVICE_NAME \
  --image gcr.io/$PROJECT_ID/$SERVICE_NAME \
  --port 8080 \
  --set-env-vars DEBUG_API_KEY="your-api-key-here" \
  --set-env-vars GOODNEIGHBOR_BASE_URL="https://your-goodneighbor-api.com" \
  --allow-unauthenticated \
  --region $REGION \
  --platform managed
```

**Note**: Replace `your-api-key-here` and `https://your-goodneighbor-api.com` with your actual values.

### 3. Alternative: Deploy with Authentication

For production use, you may want to require authentication:

```bash
gcloud run deploy $SERVICE_NAME \
  --image gcr.io/$PROJECT_ID/$SERVICE_NAME \
  --port 8080 \
  --set-env-vars DEBUG_API_KEY="your-api-key-here" \
  --set-env-vars GOODNEIGHBOR_BASE_URL="https://your-goodneighbor-api.com" \
  --no-allow-unauthenticated \
  --region $REGION \
  --platform managed
```

## Service Endpoints

After deployment, your service will have the following endpoints:

- **Health Check**: `https://your-service-url/health`
- **MCP SSE Endpoint**: `https://your-service-url/sse`
- **Service Info**: `https://your-service-url/`

## Connecting MCP Clients

### For Local MCP Clients (with Authentication)

If you deployed with authentication, use Cloud Run proxy to connect:

```bash
# Install Cloud Run proxy
gcloud components install cloud-run-proxy

# Run proxy to expose the service locally
gcloud run services proxy $SERVICE_NAME --port=8080 --region=$REGION
```

Then configure your MCP client to connect to `http://localhost:8080/sse`.

### For Remote MCP Clients

Configure your MCP client to connect directly to:
```
https://your-service-url/sse
```

## MCP Client Configuration

Add this to your MCP client configuration:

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

Or for local development with proxy:

```json
{
  "mcpServers": {
    "goodneighbor": {
      "command": "npx",
      "args": ["-y", "@modelcontextprotocol/server-fetch", "http://localhost:8080/sse"]
    }
  }
}
```

## Environment Management

### Using Secret Manager (Recommended)

For production, store sensitive environment variables in Google Secret Manager:

```bash
# Create secret
echo -n "your-api-key-here" | gcloud secrets create debug-api-key --data-file=-

# Deploy with secret
gcloud run deploy $SERVICE_NAME \
  --image gcr.io/$PROJECT_ID/$SERVICE_NAME \
  --port 8080 \
  --set-secrets DEBUG_API_KEY=debug-api-key:latest \
  --set-env-vars GOODNEIGHBOR_BASE_URL="https://your-goodneighbor-api.com" \
  --region $REGION
```

## Monitoring and Logs

View logs and monitor your service:

```bash
# View logs
gcloud logs read --service=$SERVICE_NAME --region=$REGION

# Get service details
gcloud run services describe $SERVICE_NAME --region=$REGION
```

## Scaling Configuration

Cloud Run automatically scales based on traffic. You can configure scaling:

```bash
gcloud run services update $SERVICE_NAME \
  --min-instances=0 \
  --max-instances=10 \
  --concurrency=80 \
  --region=$REGION
```

## Troubleshooting

### Common Issues

1. **Container fails to start**: Check that your `PORT` environment variable is set to 8080
2. **Health check fails**: Ensure `/health` endpoint returns 200 status
3. **Authentication errors**: Verify your `DEBUG_API_KEY` is correctly set
4. **Connection timeouts**: Check your `GOODNEIGHBOR_BASE_URL` is accessible from Cloud Run

### Debug Commands

```bash
# Check service status
gcloud run services list --region=$REGION

# View detailed service info
gcloud run services describe $SERVICE_NAME --region=$REGION

# Test health endpoint
curl https://your-service-url/health

# Test MCP endpoint
curl https://your-service-url/
```

## Cost Optimization

- Cloud Run charges only for actual usage
- Set appropriate min/max instances based on your needs
- Use Secret Manager for sensitive data
- Monitor usage in Google Cloud Console

## Security Best Practices

1. **Use IAM authentication** for production deployments
2. **Store secrets** in Google Secret Manager
3. **Enable audit logging** for compliance
4. **Use least privilege** IAM roles
5. **Regularly update** container images

## Next Steps

After deployment:

1. Test all MCP tools work correctly
2. Set up monitoring and alerting
3. Configure CI/CD pipeline for automated deployments
4. Set up staging environment for testing
