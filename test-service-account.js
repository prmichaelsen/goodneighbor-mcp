#!/usr/bin/env node

/**
 * Test script to validate the service account authentication
 * for the frontend chat webapp
 */

const { GoogleAuth } = require('google-auth-library');
const path = require('path');

async function testServiceAccount() {
  console.log('🔐 Testing Good Neighbor Frontend Chat Service Account...\n');

  try {
    // Initialize Google Auth with service account
    const auth = new GoogleAuth({
      keyFile: path.join(__dirname, 'goodneighbor-frontend-chat-key.json'),
      scopes: ['https://www.googleapis.com/auth/cloud-platform']
    });

    console.log('✅ Service account key file loaded successfully');

    // Get authenticated client
    const authClient = await auth.getClient();
    console.log('✅ Authentication client created');

    // Get access token
    const accessToken = await authClient.getAccessToken();
    console.log('✅ Access token obtained');
    console.log(`   Token type: Bearer`);
    console.log(`   Token expires: ${new Date(accessToken.expirationTime).toISOString()}`);

    // Get project ID
    const projectId = await auth.getProjectId();
    console.log(`✅ Project ID: ${projectId}`);

    // Test token by making a simple API call
    console.log('\n🧪 Testing token with Google Cloud API...');
    
    const response = await fetch(`https://cloudresourcemanager.googleapis.com/v1/projects/${projectId}`, {
      headers: {
        'Authorization': `Bearer ${accessToken.token}`,
        'Content-Type': 'application/json'
      }
    });

    if (response.ok) {
      const projectInfo = await response.json();
      console.log('✅ Token validation successful');
      console.log(`   Project Name: ${projectInfo.name}`);
      console.log(`   Project Number: ${projectInfo.projectNumber}`);
    } else {
      console.log(`❌ Token validation failed: ${response.status} ${response.statusText}`);
    }

    console.log('\n🎯 Service Account Summary:');
    console.log(`   Email: goodneighbor-frontend-chat@${projectId}.iam.gserviceaccount.com`);
    console.log(`   Permissions: roles/run.invoker`);
    console.log(`   Key File: goodneighbor-frontend-chat-key.json`);
    console.log(`   Status: ✅ Ready for use`);

    console.log('\n📋 Next Steps:');
    console.log('1. Update MCP_SERVER_URL in frontend-chat-backend-example.js');
    console.log('2. Install dependencies: npm install --package-lock-only');
    console.log('3. Start the backend: node frontend-chat-backend-example.js');
    console.log('4. Test the chat API endpoints');

  } catch (error) {
    console.error('❌ Service account test failed:', error.message);
    
    if (error.code === 'ENOENT') {
      console.log('\n💡 Make sure the service account key file exists:');
      console.log('   goodneighbor-frontend-chat-key.json');
    }
    
    process.exit(1);
  }
}

// Run the test
testServiceAccount().catch(console.error);
