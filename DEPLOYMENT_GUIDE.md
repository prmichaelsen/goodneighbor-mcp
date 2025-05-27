# Good Neighbor MCP Server - GCP Deployment Guide

This guide provides multiple options for hosting your MCP server on Google Cloud Platform.

## Prerequisites

1. **Google Cloud Account**: Set up a GCP account with billing enabled
2. **Google Cloud CLI**: Install and configure `gcloud` CLI
3. **Docker**: Install Docker for local testing
4. **Project Setup**: Create a new GCP project

## Initial Setup

### 1. Install Google Cloud CLI
```bash
# macOS
brew install google-cloud-sdk

# Or download from: https://cloud.google.com/sdk/docs/install
```

### 2. Authenticate and Set Project
```bash
# Login to Google Cloud
gcloud auth login

# Create a new project (replace YOUR_PROJECT_ID)
gcloud projects create YOUR_PROJECT_ID

# Set the project
gcloud config set project YOUR_PROJECT_ID

# Enable required APIs
gcloud services enable cloudbuild.googleapis.com
gcloud services enable run.googleapis.com
gcloud services enable containerregistry.googleapis.com
```

## Deployment Options

### Option 1: Google Cloud Run (Recommended)

**Best for**: Serverless, auto-scaling, cost-effective, pay-per-use

#### Quick Deploy
```bash
cd goodneighbor-mcp

# Build and deploy in one command
gcloud run deploy goodneighbor-mcp \
  --source . \
  --region us-central1 \
  --allow-unauthenticated \
  --set-env-vars DEBUG_API_KEY=your-debug-api-key,GOODNEIGHBOR_BASE_URL=https://your-app.com
```

#### Advanced Deploy with Cloud Build
```bash
# Submit build to Cloud Build
gcloud builds submit --config cloudbuild.yaml \
  --substitutions _DEBUG_API_KEY=your-debug-api-key,_GOODNEIGHBOR_BASE_URL=https://your-app.com

# Your service will be available at:
# https://goodneighbor-mcp-[hash]-uc.a.run.app
```

#### Benefits:
- ✅ Serverless (no server management)
- ✅ Auto-scaling (0 to 1000+ instances)
- ✅ Pay only for requests
- ✅ Built-in HTTPS
- ✅ Global CDN
- ✅ Easy rollbacks

#### Costs:
- Free tier: 2 million requests/month
- $0.40 per million requests after
- $0.00002400 per vCPU-second
- $0.00000250 per GiB-second

### Option 2: Google Kubernetes Engine (GKE)

**Best for**: Complex orchestration, multiple services, advanced networking

#### Setup GKE Cluster
```bash
# Create GKE cluster
gcloud container clusters create goodneighbor-cluster \
  --zone us-central1-a \
  --num-nodes 3 \
  --enable-autoscaling \
  --min-nodes 1 \
  --max-nodes 10

# Get credentials
gcloud container clusters get-credentials goodneighbor-cluster --zone us-central1-a
```

#### Deploy to GKE
```bash
# Build and push image
docker build -t gcr.io/YOUR_PROJECT_ID/goodneighbor-mcp .
docker push gcr.io/YOUR_PROJECT_ID/goodneighbor-mcp

# Apply Kubernetes manifests
kubectl apply -f k8s/
```

#### Benefits:
- ✅ Full Kubernetes features
- ✅ Advanced networking
- ✅ Multi-service orchestration
- ✅ Custom scaling policies

#### Costs:
- $0.10 per cluster per hour
- Plus compute costs for nodes

### Option 3: Compute Engine VM

**Best for**: Full control, custom configurations, persistent storage

#### Create VM Instance
```bash
# Create VM with container-optimized OS
gcloud compute instances create-with-container goodneighbor-mcp-vm \
  --container-image gcr.io/YOUR_PROJECT_ID/goodneighbor-mcp \
  --container-env DEBUG_API_KEY=your-key,GOODNEIGHBOR_BASE_URL=https://your-app.com \
  --zone us-central1-a \
  --machine-type e2-micro \
  --tags http-server,https-server

# Create firewall rule
gcloud compute firewall-rules create allow-mcp-server \
  --allow tcp:8080 \
  --source-ranges 0.0.0.0/0 \
  --target-tags http-server
```

#### Benefits:
- ✅ Full VM control
- ✅ Persistent storage
- ✅ Custom networking
- ✅ SSH access

#### Costs:
- e2-micro: ~$5-10/month
- Includes 1 vCPU, 1GB RAM

## Environment Variables

Set these environment variables for your deployment:

| Variable | Description | Example |
|----------|-------------|---------|
| `DEBUG_API_KEY` | API key for authentication | `your-secret-api-key` |
| `GOODNEIGHBOR_BASE_URL` | Base URL of your Good Neighbor app | `https://goodneighbor.com` |
| `PORT` | Port to run server on | `8080` (auto-set by Cloud Run) |

## Security Configuration

### 1. API Key Management
```bash
# Store API key in Secret Manager
gcloud secrets create debug-api-key --data-file=-
# Enter your API key when prompted

# Grant Cloud Run access to secret
gcloud projects add-iam-policy-binding YOUR_PROJECT_ID \
  --member="serviceAccount:YOUR_PROJECT_NUMBER-compute@developer.gserviceaccount.com" \
  --role="roles/secretmanager.secretAccessor"
```

### 2. Update Cloud Run to use Secret
```bash
gcloud run deploy goodneighbor-mcp \
  --image gcr.io/YOUR_PROJECT_ID/goodneighbor-mcp \
  --set-env-vars GOODNEIGHBOR_BASE_URL=https://your-app.com \
  --set-secrets DEBUG_API_KEY=debug-api-key:latest \
  --region us-central1
```

### 3. Restrict Access (Optional)
```bash
# Remove public access
gcloud run services remove-iam-policy-binding goodneighbor-mcp \
  --member="allUsers" \
  --role="roles/run.invoker" \
  --region us-central1

# Add specific users/service accounts
gcloud run services add-iam-policy-binding goodneighbor-mcp \
  --member="user:your-email@domain.com" \
  --role="roles/run.invoker" \
  --region us-central1
```

## Monitoring and Logging

### 1. View Logs
```bash
# Cloud Run logs
gcloud logs read "resource.type=cloud_run_revision AND resource.labels.service_name=goodneighbor-mcp" --limit 50

# Real-time logs
gcloud logs tail "resource.type=cloud_run_revision AND resource.labels.service_name=goodneighbor-mcp"
```

### 2. Set Up Monitoring
```bash
# Enable monitoring API
gcloud services enable monitoring.googleapis.com

# Create uptime check
gcloud alpha monitoring uptime create goodneighbor-mcp-check \
  --hostname=your-service-url.run.app \
  --path=/health
```

## Custom Domain Setup

### 1. Map Custom Domain
```bash
# Map domain to Cloud Run service
gcloud run domain-mappings create \
  --service goodneighbor-mcp \
  --domain mcp.yourdomain.com \
  --region us-central1
```

### 2. Configure DNS
Add the CNAME record shown in the mapping output to your DNS provider.

## CI/CD Pipeline

### 1. GitHub Actions (Recommended)
Create `.github/workflows/deploy.yml`:

```yaml
name: Deploy to Cloud Run

on:
  push:
    branches: [ main ]

jobs:
  deploy:
    runs-on: ubuntu-latest
    steps:
    - uses: actions/checkout@v2
    
    - id: 'auth'
      uses: 'google-github-actions/auth@v1'
      with:
        credentials_json: '${{ secrets.GCP_SA_KEY }}'
    
    - name: 'Set up Cloud SDK'
      uses: 'google-github-actions/setup-gcloud@v1'
    
    - name: 'Deploy to Cloud Run'
      run: |
        gcloud run deploy goodneighbor-mcp \
          --source . \
          --region us-central1 \
          --set-env-vars DEBUG_API_KEY=${{ secrets.DEBUG_API_KEY }},GOODNEIGHBOR_BASE_URL=${{ secrets.GOODNEIGHBOR_BASE_URL }}
```

### 2. Cloud Build Trigger
```bash
# Connect repository and create trigger
gcloud builds triggers create github \
  --repo-name=goodneighbor-mcp \
  --repo-owner=your-username \
  --branch-pattern="^main$" \
  --build-config=cloudbuild.yaml \
  --substitutions _DEBUG_API_KEY=your-key,_GOODNEIGHBOR_BASE_URL=https://your-app.com
```

## Testing Your Deployment

### 1. Health Check
```bash
# Test the deployed service
curl https://your-service-url.run.app/health

# Test MCP functionality (if you add a test endpoint)
curl -X POST https://your-service-url.run.app/test \
  -H "Content-Type: application/json" \
  -d '{"test": true}'
```

### 2. Load Testing
```bash
# Install Apache Bench
brew install httpd

# Run load test
ab -n 1000 -c 10 https://your-service-url.run.app/health
```

## Troubleshooting

### Common Issues

1. **Build Failures**
   ```bash
   # Check build logs
   gcloud builds log [BUILD_ID]
   ```

2. **Service Not Starting**
   ```bash
   # Check service logs
   gcloud run services describe goodneighbor-mcp --region us-central1
   ```

3. **Environment Variables**
   ```bash
   # Update environment variables
   gcloud run services update goodneighbor-mcp \
     --set-env-vars DEBUG_API_KEY=new-key \
     --region us-central1
   ```

4. **Memory/CPU Issues**
   ```bash
   # Increase resources
   gcloud run services update goodneighbor-mcp \
     --memory 1Gi \
     --cpu 1 \
     --region us-central1
   ```

## Cost Optimization

### 1. Cloud Run Optimization
- Set minimum instances to 0 for cost savings
- Use smaller memory allocations if possible
- Set request timeout appropriately
- Enable CPU throttling when not processing requests

### 2. Monitoring Costs
```bash
# Set up billing alerts
gcloud alpha billing budgets create \
  --billing-account=YOUR_BILLING_ACCOUNT \
  --display-name="MCP Server Budget" \
  --budget-amount=10USD
```

## Next Steps

1. **Set up monitoring and alerting**
2. **Configure custom domain**
3. **Implement CI/CD pipeline**
4. **Set up staging environment**
5. **Configure backup and disaster recovery**

## Support

For issues with:
- **GCP Services**: [Google Cloud Support](https://cloud.google.com/support)
- **MCP Server**: Check the application logs and GitHub issues
- **Good Neighbor Integration**: Verify API endpoints and authentication

---

**Recommended Approach**: Start with Cloud Run for simplicity and cost-effectiveness. You can always migrate to GKE or Compute Engine later if you need more control or specific features.
