# Claude Anthropic API + Google Cloud Platform Integration

This guide shows how to use Claude Anthropic's API directly with your Good Neighbor MCP server deployed on Google Cloud Run, similar to AWS Bedrock's InvokeModel approach.

## Architecture Overview

```
Claude Anthropic API → Your Application → GCP Cloud Run (MCP Server) → Good Neighbor API
```

## Prerequisites

1. **Claude Anthropic API Key**: Get from [Anthropic Console](https://console.anthropic.com/)
2. **Google Cloud Project**: With Cloud Run enabled
3. **Good Neighbor MCP Server**: Deployed on Cloud Run
4. **Programming Environment**: Node.js, Python, or your preferred language

## Step 1: Deploy MCP Server to Cloud Run

First, deploy your MCP server with authentication for secure API access:

```bash
# Set your project variables
export PROJECT_ID="your-gcp-project-id"
export SERVICE_NAME="goodneighbor-mcp"
export REGION="us-central1"
export DEBUG_API_KEY="your-goodneighbor-debug-api-key"
export GOODNEIGHBOR_BASE_URL="https://your-goodneighbor-api.com"

# Deploy with authentication (recommended for API access)
gcloud run deploy $SERVICE_NAME \
  --image gcr.io/$PROJECT_ID/$SERVICE_NAME \
  --port 8080 \
  --set-env-vars DEBUG_API_KEY="$DEBUG_API_KEY" \
  --set-env-vars GOODNEIGHBOR_BASE_URL="$GOODNEIGHBOR_BASE_URL" \
  --no-allow-unauthenticated \
  --region $REGION \
  --platform managed \
  --memory 512Mi \
  --cpu 1 \
  --min-instances 0 \
  --max-instances 10

# Get the service URL
export SERVICE_URL=$(gcloud run services describe $SERVICE_NAME --region=$REGION --format="value(status.url)")
echo "Service URL: $SERVICE_URL"
```

## Step 2: Set Up Authentication for MCP Server Access

### Option A: Service Account (Recommended for Production)

```bash
# Create a service account
gcloud iam service-accounts create claude-mcp-client \
  --display-name="Claude MCP Client"

# Grant Cloud Run Invoker role
gcloud run services add-iam-policy-binding $SERVICE_NAME \
  --member="serviceAccount:claude-mcp-client@$PROJECT_ID.iam.gserviceaccount.com" \
  --role="roles/run.invoker" \
  --region=$REGION

# Create and download service account key
gcloud iam service-accounts keys create claude-mcp-key.json \
  --iam-account=claude-mcp-client@$PROJECT_ID.iam.gserviceaccount.com
```

### Option B: User Authentication (Development)

```bash
# Authenticate with your user account
gcloud auth application-default login
```

## Step 3: Create Claude API Integration

### Node.js Implementation

Create a new Node.js project for your Claude API integration:

```bash
mkdir claude-goodneighbor-integration
cd claude-goodneighbor-integration
npm init -y
npm install @anthropic-ai/sdk @google-cloud/run googleapis axios dotenv
```

Create the integration code:

```javascript
// claude-mcp-client.js
import Anthropic from '@anthropic-ai/sdk';
import { GoogleAuth } from 'google-auth-library';
import axios from 'axios';
import dotenv from 'dotenv';

dotenv.config();

class ClaudeMCPClient {
  constructor() {
    this.anthropic = new Anthropic({
      apiKey: process.env.ANTHROPIC_API_KEY,
    });
    
    this.mcpServiceUrl = process.env.MCP_SERVICE_URL;
    this.auth = new GoogleAuth({
      keyFilename: process.env.GOOGLE_APPLICATION_CREDENTIALS, // Path to service account key
      scopes: ['https://www.googleapis.com/auth/cloud-platform']
    });
  }

  async getAuthToken() {
    const client = await this.auth.getClient();
    const accessToken = await client.getAccessToken();
    return accessToken.token;
  }

  async callMCPTool(toolName, parameters) {
    try {
      const token = await this.getAuthToken();
      
      const response = await axios.post(`${this.mcpServiceUrl}/mcp/call`, {
        tool: toolName,
        parameters: parameters
      }, {
        headers: {
          'Authorization': `Bearer ${token}`,
          'Content-Type': 'application/json'
        }
      });
      
      return response.data;
    } catch (error) {
      console.error('MCP Tool call failed:', error.response?.data || error.message);
      throw error;
    }
  }

  async chatWithTools(message, availableTools = []) {
    try {
      const tools = availableTools.length > 0 ? availableTools : [
        {
          name: "search_posts",
          description: "Search for posts in Good Neighbor",
          input_schema: {
            type: "object",
            properties: {
              query: { type: "string", description: "Search query" },
              hitsPerPage: { type: "number", description: "Number of results" }
            },
            required: ["query"]
          }
        },
        {
          name: "create_post",
          description: "Create a new post in Good Neighbor",
          input_schema: {
            type: "object",
            properties: {
              title: { type: "string", description: "Post title" },
              content: { type: "string", description: "Post content" },
              tags: { type: "array", items: { type: "string" }, description: "Post tags" }
            },
            required: ["title", "content"]
          }
        },
        {
          name: "get_feeds",
          description: "Get available feeds",
          input_schema: {
            type: "object",
            properties: {
              type: { type: "string", description: "Feed type filter" }
            }
          }
        }
      ];

      const response = await this.anthropic.messages.create({
        model: "claude-3-5-sonnet-20241022",
        max_tokens: 4000,
        messages: [{ role: "user", content: message }],
        tools: tools,
        tool_choice: "auto"
      });

      // Handle tool calls
      if (response.content.some(content => content.type === 'tool_use')) {
        const toolResults = [];
        
        for (const content of response.content) {
          if (content.type === 'tool_use') {
            console.log(`Calling tool: ${content.name} with params:`, content.input);
            
            try {
              const result = await this.callMCPTool(content.name, content.input);
              toolResults.push({
                tool_use_id: content.id,
                type: "tool_result",
                content: JSON.stringify(result)
              });
            } catch (error) {
              toolResults.push({
                tool_use_id: content.id,
                type: "tool_result",
                content: `Error: ${error.message}`,
                is_error: true
              });
            }
          }
        }

        // Continue conversation with tool results
        const followUpResponse = await this.anthropic.messages.create({
          model: "claude-3-5-sonnet-20241022",
          max_tokens: 4000,
          messages: [
            { role: "user", content: message },
            { role: "assistant", content: response.content },
            { role: "user", content: toolResults }
          ]
        });

        return followUpResponse;
      }

      return response;
    } catch (error) {
      console.error('Claude API call failed:', error);
      throw error;
    }
  }
}

export default ClaudeMCPClient;
```

Create environment configuration:

```bash
# .env
ANTHROPIC_API_KEY=your_anthropic_api_key_here
MCP_SERVICE_URL=https://your-cloud-run-service-url
GOOGLE_APPLICATION_CREDENTIALS=./claude-mcp-key.json
```

Example usage:

```javascript
// example.js
import ClaudeMCPClient from './claude-mcp-client.js';

async function main() {
  const client = new ClaudeMCPClient();
  
  try {
    // Example 1: Search for posts
    const response1 = await client.chatWithTools(
      "Search for posts about 'community events' and summarize what you find"
    );
    console.log('Response 1:', response1.content[0].text);

    // Example 2: Create a post
    const response2 = await client.chatWithTools(
      "Create a new post titled 'Neighborhood Cleanup Day' with content about organizing a community cleanup event this Saturday"
    );
    console.log('Response 2:', response2.content[0].text);

    // Example 3: Get feeds
    const response3 = await client.chatWithTools(
      "Show me all available feeds in the Good Neighbor platform"
    );
    console.log('Response 3:', response3.content[0].text);

  } catch (error) {
    console.error('Error:', error);
  }
}

main();
```

### Python Implementation

```python
# claude_mcp_client.py
import os
import json
import asyncio
from anthropic import Anthropic
from google.auth.transport.requests import Request
from google.oauth2 import service_account
import aiohttp
from dotenv import load_dotenv

load_dotenv()

class ClaudeMCPClient:
    def __init__(self):
        self.anthropic = Anthropic(api_key=os.getenv('ANTHROPIC_API_KEY'))
        self.mcp_service_url = os.getenv('MCP_SERVICE_URL')
        
        # Load service account credentials
        credentials_path = os.getenv('GOOGLE_APPLICATION_CREDENTIALS')
        self.credentials = service_account.Credentials.from_service_account_file(
            credentials_path,
            scopes=['https://www.googleapis.com/auth/cloud-platform']
        )
    
    def get_auth_token(self):
        self.credentials.refresh(Request())
        return self.credentials.token
    
    async def call_mcp_tool(self, tool_name, parameters):
        token = self.get_auth_token()
        
        async with aiohttp.ClientSession() as session:
            async with session.post(
                f"{self.mcp_service_url}/mcp/call",
                json={"tool": tool_name, "parameters": parameters},
                headers={
                    "Authorization": f"Bearer {token}",
                    "Content-Type": "application/json"
                }
            ) as response:
                if response.status == 200:
                    return await response.json()
                else:
                    raise Exception(f"MCP call failed: {await response.text()}")
    
    async def chat_with_tools(self, message, available_tools=None):
        if available_tools is None:
            available_tools = [
                {
                    "name": "search_posts",
                    "description": "Search for posts in Good Neighbor",
                    "input_schema": {
                        "type": "object",
                        "properties": {
                            "query": {"type": "string", "description": "Search query"},
                            "hitsPerPage": {"type": "number", "description": "Number of results"}
                        },
                        "required": ["query"]
                    }
                },
                {
                    "name": "create_post",
                    "description": "Create a new post in Good Neighbor",
                    "input_schema": {
                        "type": "object",
                        "properties": {
                            "title": {"type": "string", "description": "Post title"},
                            "content": {"type": "string", "description": "Post content"},
                            "tags": {"type": "array", "items": {"type": "string"}, "description": "Post tags"}
                        },
                        "required": ["title", "content"]
                    }
                }
            ]
        
        response = self.anthropic.messages.create(
            model="claude-3-5-sonnet-20241022",
            max_tokens=4000,
            messages=[{"role": "user", "content": message}],
            tools=available_tools,
            tool_choice="auto"
        )
        
        # Handle tool calls
        tool_uses = [content for content in response.content if content.type == 'tool_use']
        
        if tool_uses:
            tool_results = []
            
            for tool_use in tool_uses:
                print(f"Calling tool: {tool_use.name} with params: {tool_use.input}")
                
                try:
                    result = await self.call_mcp_tool(tool_use.name, tool_use.input)
                    tool_results.append({
                        "tool_use_id": tool_use.id,
                        "type": "tool_result",
                        "content": json.dumps(result)
                    })
                except Exception as error:
                    tool_results.append({
                        "tool_use_id": tool_use.id,
                        "type": "tool_result",
                        "content": f"Error: {str(error)}",
                        "is_error": True
                    })
            
            # Continue conversation with tool results
            follow_up_response = self.anthropic.messages.create(
                model="claude-3-5-sonnet-20241022",
                max_tokens=4000,
                messages=[
                    {"role": "user", "content": message},
                    {"role": "assistant", "content": response.content},
                    {"role": "user", "content": tool_results}
                ]
            )
            
            return follow_up_response
        
        return response

# Example usage
async def main():
    client = ClaudeMCPClient()
    
    response = await client.chat_with_tools(
        "Search for posts about 'community events' and create a summary post about upcoming events"
    )
    
    print(response.content[0].text)

if __name__ == "__main__":
    asyncio.run(main())
```

## Step 4: Update MCP Server for API Integration

You'll need to modify your MCP server to handle direct API calls. Add this to your `http-server.ts`:

```typescript
// Add to src/http-server.ts
app.post('/mcp/call', async (req, res) => {
  try {
    const { tool, parameters } = req.body;
    
    // Validate the tool exists
    const availableTools = ['search_posts', 'create_post', 'get_feeds', 'create_feed', 'get_profile', 'update_profile'];
    
    if (!availableTools.includes(tool)) {
      return res.status(400).json({ error: `Unknown tool: ${tool}` });
    }
    
    // Call the appropriate tool function
    let result;
    switch (tool) {
      case 'search_posts':
        result = await handleSearchPosts(parameters);
        break;
      case 'create_post':
        result = await handleCreatePost(parameters);
        break;
      case 'get_feeds':
        result = await handleGetFeeds(parameters);
        break;
      // Add other tool handlers...
      default:
        return res.status(400).json({ error: `Tool not implemented: ${tool}` });
    }
    
    res.json(result);
  } catch (error) {
    console.error('MCP tool call error:', error);
    res.status(500).json({ error: error.message });
  }
});
```

## Step 5: Deploy and Test

```bash
# Rebuild and redeploy your MCP server
npm run build
docker build -t gcr.io/$PROJECT_ID/$SERVICE_NAME .
docker push gcr.io/$PROJECT_ID/$SERVICE_NAME

gcloud run deploy $SERVICE_NAME \
  --image gcr.io/$PROJECT_ID/$SERVICE_NAME \
  --region $REGION

# Test your integration
node example.js
```

## Security Best Practices

1. **Use Service Accounts**: Don't use personal credentials in production
2. **Rotate API Keys**: Regularly rotate both Anthropic and Google Cloud credentials
3. **Network Security**: Consider VPC connectors for internal services
4. **Rate Limiting**: Implement rate limiting on your MCP endpoints
5. **Logging**: Enable comprehensive logging for debugging and monitoring

## Cost Optimization

- **Claude API**: Monitor token usage and implement caching for repeated queries
- **Cloud Run**: Use min-instances=0 for cost-effective scaling
- **Networking**: Keep services in the same region to reduce latency and costs

## Monitoring and Observability

```bash
# Set up logging and monitoring
gcloud logging sinks create claude-mcp-logs \
  bigquery.googleapis.com/projects/$PROJECT_ID/datasets/mcp_logs \
  --log-filter="resource.type=cloud_run_revision AND resource.labels.service_name=$SERVICE_NAME"
```

## Example Use Cases

1. **Automated Content Creation**: Use Claude to generate posts based on community events
2. **Intelligent Search**: Natural language search across Good Neighbor content
3. **Community Insights**: Analyze trends and generate reports
4. **Automated Moderation**: Use Claude to help moderate community content
5. **Personalized Recommendations**: Generate personalized feed recommendations

This setup gives you the power of Claude's AI with direct access to your Good Neighbor platform through the MCP server, similar to how you'd use AWS Bedrock's InvokeModel but with Google Cloud infrastructure.
