#!/bin/bash

# Vertex AI Claude Quota Checker
# This script helps diagnose quota issues with Claude on Vertex AI

set -e

PROJECT_ID=${PROJECT_ID:-$(gcloud config get-value project)}
if [ -z "$PROJECT_ID" ]; then
    echo "❌ PROJECT_ID not set. Please set it or configure gcloud default project."
    exit 1
fi

echo "🔍 Checking Vertex AI Claude quotas for project: $PROJECT_ID"
echo "=================================================="

# Check if Vertex AI API is enabled
echo "📋 Checking if Vertex AI API is enabled..."
if gcloud services list --enabled --filter="name:aiplatform.googleapis.com" --format="value(name)" | grep -q aiplatform; then
    echo "✅ Vertex AI API is enabled"
else
    echo "❌ Vertex AI API is not enabled. Enable it with:"
    echo "   gcloud services enable aiplatform.googleapis.com"
    exit 1
fi

# Check quotas
echo ""
echo "📊 Checking Vertex AI quotas..."
echo "================================"

# Get all Vertex AI quotas
quotas=$(gcloud alpha services quota list --service=aiplatform.googleapis.com --project=$PROJECT_ID --format="table(metric,limit,usage)" 2>/dev/null || echo "Failed to get quotas")

if [ "$quotas" = "Failed to get quotas" ]; then
    echo "❌ Failed to retrieve quotas. You may need to enable the Service Usage API:"
    echo "   gcloud services enable serviceusage.googleapis.com"
else
    echo "$quotas"
fi

echo ""
echo "🌍 Testing Claude availability in different regions..."
echo "====================================================="

# Available regions for Claude
regions=("us-central1" "us-east4" "europe-west1" "asia-southeast1")

for region in "${regions[@]}"; do
    echo ""
    echo "Testing region: $region"
    echo "----------------------"
    
    # Create a simple test request
    cat > test_request.json << EOF
{
  "contents": [{
    "role": "user",
    "parts": [{"text": "Hello, can you respond with just 'OK'?"}]
  }],
  "generationConfig": {
    "maxOutputTokens": 10,
    "temperature": 0.1
  }
}
EOF

    endpoint="$region-aiplatform.googleapis.com"
    model="claude-3-sonnet@20240229"
    
    echo "Endpoint: https://$endpoint"
    echo "Model: $model"
    
    # Test the request
    response=$(curl -s -X POST \
        -H "Authorization: Bearer $(gcloud auth print-access-token)" \
        -H "Content-Type: application/json; charset=utf-8" \
        -d @test_request.json \
        "https://$endpoint/v1/projects/$PROJECT_ID/locations/$region/publishers/anthropic/models/$model:generateContent" 2>&1)
    
    if echo "$response" | grep -q "RESOURCE_EXHAUSTED"; then
        echo "❌ Quota exceeded in $region"
    elif echo "$response" | grep -q "error"; then
        echo "⚠️  Error in $region: $(echo "$response" | jq -r '.error.message' 2>/dev/null || echo "Unknown error")"
    elif echo "$response" | grep -q "candidates"; then
        echo "✅ Success in $region!"
        echo "Response: $(echo "$response" | jq -r '.candidates[0].content.parts[0].text' 2>/dev/null || echo "Could not parse response")"
    else
        echo "🤔 Unexpected response in $region"
    fi
done

# Clean up
rm -f test_request.json

echo ""
echo "💡 Recommendations:"
echo "==================="
echo "1. If all regions show quota errors, consider using direct Anthropic API"
echo "2. Check the quota dashboard: https://console.cloud.google.com/iam-admin/quotas"
echo "3. Look for 'online_prediction_requests_per_base_model' quota"
echo "4. Consider requesting quota increase if needed"
echo "5. Alternative: Use our MCP server with direct Anthropic API (recommended)"

echo ""
echo "🚀 Next Steps:"
echo "=============="
echo "1. Deploy MCP server: ./deploy-to-cloudrun.sh $PROJECT_ID"
echo "2. Get Anthropic API key: https://console.anthropic.com"
echo "3. Use example-claude-integration.js with direct API"
echo "4. This bypasses Google Cloud quota issues entirely!"
