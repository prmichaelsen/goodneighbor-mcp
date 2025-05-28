# Docker Architecture Fix for Cloud Run

## 🚨 Problem
Your Cloud Run deployment is failing with:
```
terminated: Application failed to start: failed to load /usr/local/bin/docker-entrypoint.sh: exec format error
```

This error occurs when Docker images are built for the wrong CPU architecture.

## 🔍 Root Cause
- **Issue**: Docker image built for ARM64 (Apple Silicon M1/M2) but Cloud Run expects AMD64/x86_64
- **Common on**: MacBooks with M1/M2 chips
- **Solution**: Rebuild with explicit platform targeting

## ✅ Quick Fix

### Option 1: Use the Fix Script (Recommended)
```bash
# Run the automated fix script
./fix-architecture-and-redeploy.sh
```

### Option 2: Manual Fix
```bash
# 1. Enable Docker buildx (if not already enabled)
docker buildx create --use

# 2. Build for correct platform
docker buildx build \
    --platform linux/amd64 \
    -t us-docker.pkg.dev/$(gcloud config get-value project)/gcr.io/goodneighbor-mcp:latest \
    --push \
    .

# 3. Redeploy to Cloud Run
gcloud run deploy goodneighbor-mcp \
    --image us-docker.pkg.dev/$(gcloud config get-value project)/gcr.io/goodneighbor-mcp:latest \
    --region us-central1 \
    --platform managed
```

### Option 3: Use Cloud Build (Safest)
```bash
# Let Google Cloud Build handle the architecture
gcloud builds submit --config cloudbuild.yaml .
```

## 🔧 What Was Fixed

### 1. Updated Dockerfile
```dockerfile
# Before
FROM node:20-alpine AS builder

# After  
FROM --platform=linux/amd64 node:20-alpine AS builder
```

### 2. Cloud Build Already Correct
Your `cloudbuild.yaml` already had the correct platform flag:
```yaml
args: [
  'build',
  '--platform', 'linux/amd64',  # ✅ This was already correct
  '-t', 'us-docker.pkg.dev/$PROJECT_ID/gcr.io/goodneighbor-mcp:$BUILD_ID',
  '.'
]
```

## 🚀 Deployment Commands

### Check Current Architecture
```bash
# Check what architecture your local Docker is using
docker version --format '{{.Server.Arch}}'

# Check deployed image architecture
gcloud run services describe goodneighbor-mcp \
    --region us-central1 \
    --format='value(spec.template.spec.containers[0].image)'
```

### Verify Fix
```bash
# Check deployment status
gcloud run services list --filter="metadata.name=goodneighbor-mcp"

# Test the service
curl https://your-service-url/health

# Check logs for any remaining issues
gcloud logging read 'resource.type=cloud_run_revision AND resource.labels.service_name=goodneighbor-mcp' --limit=10
```

## 🛠️ Prevention for Future Builds

### Always Use Platform Flag
```bash
# For local development
docker build --platform linux/amd64 -t your-image .

# For buildx (multi-platform)
docker buildx build --platform linux/amd64 -t your-image .
```

### Set Default Platform (Optional)
```bash
# Set default platform for Docker
export DOCKER_DEFAULT_PLATFORM=linux/amd64

# Add to your shell profile (.zshrc, .bashrc)
echo 'export DOCKER_DEFAULT_PLATFORM=linux/amd64' >> ~/.zshrc
```

## 📋 Troubleshooting Checklist

- [ ] Dockerfile updated with `--platform=linux/amd64`
- [ ] Docker buildx enabled and used
- [ ] Image pushed to correct registry
- [ ] Cloud Run service redeployed with new image
- [ ] Health endpoint responding
- [ ] Environment variables set correctly

## 🎯 Expected Results

After running the fix:
- ✅ No more "exec format error"
- ✅ Service starts successfully
- ✅ Health endpoint returns 200 OK
- ✅ MCP endpoints accessible
- ✅ Streaming functionality works

## 🔗 Related Files

- `Dockerfile` - Updated with platform targeting
- `cloudbuild.yaml` - Already had correct configuration
- `fix-architecture-and-redeploy.sh` - Automated fix script
- `deploy-to-cloudrun.sh` - Original deployment script

## 📞 If Issues Persist

1. **Check Cloud Run logs**:
   ```bash
   gcloud logging read 'resource.type=cloud_run_revision' --limit=20
   ```

2. **Verify image architecture**:
   ```bash
   docker manifest inspect us-docker.pkg.dev/PROJECT_ID/gcr.io/goodneighbor-mcp:latest
   ```

3. **Try Cloud Build instead**:
   ```bash
   gcloud builds submit --config cloudbuild.yaml .
   ```

The architecture mismatch is now fixed and your Good Neighbor MCP server should deploy successfully to Cloud Run!
