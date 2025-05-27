#!/bin/bash

# Google Cloud Run Deployment Script for Good Neighbor MCP Server
# Usage: ./deploy-to-cloudrun.sh [PROJECT_ID] [SERVICE_NAME] [REGION]

set -e

# Default values
DEFAULT_SERVICE_NAME="goodneighbor-mcp"
DEFAULT_REGION="us-central1"

# Parse arguments
PROJECT_ID=${1:-}
SERVICE_NAME=${2:-$DEFAULT_SERVICE_NAME}
REGION=${3:-$DEFAULT_REGION}

# Colors for output
RED='\033[0;31m'
GREEN='\033[0;32m'
YELLOW='\033[1;33m'
BLUE='\033[0;34m'
NC='\033[0m' # No Color

# Helper functions
print_info() {
    echo -e "${BLUE}ℹ️  $1${NC}"
}

print_success() {
    echo -e "${GREEN}✅ $1${NC}"
}

print_warning() {
    echo -e "${YELLOW}⚠️  $1${NC}"
}

print_error() {
    echo -e "${RED}❌ $1${NC}"
}

# Check if PROJECT_ID is provided
if [ -z "$PROJECT_ID" ]; then
    print_error "PROJECT_ID is required!"
    echo "Usage: $0 PROJECT_ID [SERVICE_NAME] [REGION]"
    echo "Example: $0 my-gcp-project goodneighbor-mcp us-central1"
    exit 1
fi

print_info "Starting deployment to Google Cloud Run..."
print_info "Project ID: $PROJECT_ID"
print_info "Service Name: $SERVICE_NAME"
print_info "Region: $REGION"

# Check if gcloud is installed
if ! command -v gcloud &> /dev/null; then
    print_error "gcloud CLI is not installed. Please install it first:"
    echo "https://cloud.google.com/sdk/docs/install"
    exit 1
fi

# Check if docker is installed
if ! command -v docker &> /dev/null; then
    print_error "Docker is not installed. Please install it first:"
    echo "https://docs.docker.com/get-docker/"
    exit 1
fi

# Check if user is authenticated
if ! gcloud auth list --filter=status:ACTIVE --format="value(account)" | grep -q .; then
    print_warning "Not authenticated with gcloud. Running authentication..."
    gcloud auth login
fi

# Set the project
print_info "Setting project to $PROJECT_ID..."
gcloud config set project $PROJECT_ID

# Enable required APIs
print_info "Enabling required APIs..."
gcloud services enable run.googleapis.com
gcloud services enable artifactregistry.googleapis.com

# Build the Docker image
print_info "Building Docker image..."
IMAGE_URL="us-docker.pkg.dev/$PROJECT_ID/gcr.io/$SERVICE_NAME"
docker build --platform linux/amd64 -t $IMAGE_URL .
print_success "Docker image built successfully"

# Push the image to Google Artifact Registry
print_info "Pushing image to Google Artifact Registry..."
docker push $IMAGE_URL
print_success "Image pushed successfully"

# Prompt for environment variables
echo ""
print_info "Environment variable configuration:"

# Get DEBUG_API_KEY
if [ -z "$DEBUG_API_KEY" ]; then
    echo -n "Enter your DEBUG_API_KEY: "
    read -s DEBUG_API_KEY
    echo ""
fi

# Get GOODNEIGHBOR_BASE_URL
if [ -z "$GOODNEIGHBOR_BASE_URL" ]; then
    echo -n "Enter GOODNEIGHBOR_BASE_URL (or press Enter for default): "
    read GOODNEIGHBOR_BASE_URL
    if [ -z "$GOODNEIGHBOR_BASE_URL" ]; then
        GOODNEIGHBOR_BASE_URL="http://localhost:3001"
    fi
fi

# Ask about authentication
echo ""
print_info "Authentication configuration:"
echo "1) Allow unauthenticated access (easier for testing)"
echo "2) Require authentication (recommended for production)"
echo -n "Choose option (1 or 2): "
read AUTH_CHOICE

if [ "$AUTH_CHOICE" = "2" ]; then
    AUTH_FLAG="--no-allow-unauthenticated"
    print_info "Will deploy with authentication required"
else
    AUTH_FLAG="--allow-unauthenticated"
    print_warning "Will deploy with unauthenticated access"
fi

# Deploy to Cloud Run
print_info "Deploying to Cloud Run..."
gcloud run deploy $SERVICE_NAME \
    --image $IMAGE_URL \
    --port 8080 \
    --set-env-vars DEBUG_API_KEY="$DEBUG_API_KEY" \
    --set-env-vars GOODNEIGHBOR_BASE_URL="$GOODNEIGHBOR_BASE_URL" \
    $AUTH_FLAG \
    --region $REGION \
    --platform managed \
    --memory 512Mi \
    --cpu 1 \
    --min-instances 0 \
    --max-instances 10

print_success "Deployment completed!"

# Get the service URL
SERVICE_URL=$(gcloud run services describe $SERVICE_NAME --region=$REGION --format="value(status.url)")

echo ""
print_success "🎉 Your MCP server is now deployed!"
echo ""
print_info "Service URL: $SERVICE_URL"
print_info "Health Check: $SERVICE_URL/health"
print_info "MCP Endpoint: $SERVICE_URL/sse"
echo ""

# Test the health endpoint
print_info "Testing health endpoint..."
if curl -s -f "$SERVICE_URL/health" > /dev/null; then
    print_success "Health check passed!"
else
    print_warning "Health check failed. Check the logs:"
    echo "gcloud logs read --service=$SERVICE_NAME --region=$REGION"
fi

echo ""
print_info "MCP Client Configuration:"
echo "Add this to your MCP client config:"
echo ""
echo "{"
echo "  \"mcpServers\": {"
echo "    \"goodneighbor\": {"
echo "      \"command\": \"npx\","
echo "      \"args\": [\"-y\", \"@modelcontextprotocol/server-fetch\", \"$SERVICE_URL/sse\"]"
echo "    }"
echo "  }"
echo "}"
echo ""

if [ "$AUTH_CHOICE" = "2" ]; then
    print_info "Since you enabled authentication, you may need to use Cloud Run proxy:"
    echo "gcloud run services proxy $SERVICE_NAME --port=8080 --region=$REGION"
    echo "Then use: http://localhost:8080/sse"
fi

print_info "For more details, see CLOUD_RUN_DEPLOYMENT.md"
