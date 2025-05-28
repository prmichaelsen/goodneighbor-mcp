#!/bin/bash

# Fix Architecture and Redeploy Script
# This script rebuilds the Docker image with the correct platform and redeploys to Cloud Run

set -e

echo "🔧 Fixing Docker architecture issue and redeploying..."

# Get project ID
PROJECT_ID=$(gcloud config get-value project)
if [ -z "$PROJECT_ID" ]; then
    echo "❌ Error: No project ID found. Please run 'gcloud config set project YOUR_PROJECT_ID'"
    exit 1
fi

echo "📋 Project ID: $PROJECT_ID"

# Check if we're on Apple Silicon (M1/M2)
ARCH=$(uname -m)
if [ "$ARCH" = "arm64" ]; then
    echo "🍎 Detected Apple Silicon (M1/M2) - ensuring correct platform targeting"
fi

# Clean up any existing images locally
echo "🧹 Cleaning up local Docker images..."
docker system prune -f || true

# Build with explicit platform targeting
echo "🏗️  Building Docker image for linux/amd64..."
docker buildx build \
    --platform linux/amd64 \
    -t "us-docker.pkg.dev/$PROJECT_ID/gcr.io/goodneighbor-mcp:$(date +%s)" \
    -t "us-docker.pkg.dev/$PROJECT_ID/gcr.io/goodneighbor-mcp:latest" \
    --push \
    .

if [ $? -ne 0 ]; then
    echo "❌ Docker build failed. Trying with Cloud Build instead..."
    
    # Fallback to Cloud Build
    echo "☁️  Using Cloud Build as fallback..."
    gcloud builds submit --config cloudbuild.yaml .
    
    if [ $? -ne 0 ]; then
        echo "❌ Cloud Build also failed. Please check your configuration."
        exit 1
    fi
fi

# Deploy to Cloud Run
echo "🚀 Deploying to Cloud Run..."

# Get the latest image
LATEST_IMAGE="us-docker.pkg.dev/$PROJECT_ID/gcr.io/goodneighbor-mcp:latest"

gcloud run deploy goodneighbor-mcp \
    --image "$LATEST_IMAGE" \
    --region us-central1 \
    --platform managed \
    --allow-unauthenticated \
    --port 8080 \
    --memory 512Mi \
    --cpu 1 \
    --min-instances 0 \
    --max-instances 10 \
    --set-env-vars "DEBUG_API_KEY=${DEBUG_API_KEY:-your-api-key-here}" \
    --set-env-vars "GOODNEIGHBOR_BASE_URL=${GOODNEIGHBOR_BASE_URL:-http://localhost:3001}"

if [ $? -eq 0 ]; then
    echo "✅ Deployment successful!"
    
    # Get the service URL
    SERVICE_URL=$(gcloud run services describe goodneighbor-mcp --region=us-central1 --format='value(status.url)')
    echo "🌐 Service URL: $SERVICE_URL"
    
    # Test the health endpoint
    echo "🏥 Testing health endpoint..."
    curl -f "$SERVICE_URL/health" || echo "⚠️  Health check failed - service may still be starting"
    
    echo ""
    echo "🎉 Architecture fix complete!"
    echo "📝 Your service should now work correctly on Cloud Run"
    echo "🔗 Test your MCP endpoints at: $SERVICE_URL"
    
else
    echo "❌ Deployment failed. Please check the logs:"
    echo "gcloud logging read 'resource.type=cloud_run_revision AND resource.labels.service_name=goodneighbor-mcp' --limit=50 --format='table(timestamp,severity,textPayload)'"
fi
