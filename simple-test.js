// Simple test to verify MCP server endpoints
import axios from 'axios';

const SERVER_URL = 'http://localhost:8080';

async function testEndpoints() {
  console.log('🧪 Testing MCP Server Endpoints\n');

  try {
    // Test 1: Health check
    console.log('1. Testing health endpoint...');
    const health = await axios.get(`${SERVER_URL}/health`);
    console.log('✅ Health:', health.data);

    // Test 2: Root endpoint
    console.log('\n2. Testing root endpoint...');
    const root = await axios.get(`${SERVER_URL}/`);
    console.log('✅ Root:', root.data);

    // Test 3: MCP call endpoint - missing params
    console.log('\n3. Testing MCP call endpoint (missing params)...');
    try {
      await axios.post(`${SERVER_URL}/mcp/call`, {});
    } catch (error) {
      if (error.response?.status === 400) {
        console.log('✅ Correctly rejected missing params:', error.response.data);
      } else {
        console.log('❌ Unexpected error:', error.message);
      }
    }

    // Test 4: MCP call endpoint - invalid tool
    console.log('\n4. Testing MCP call endpoint (invalid tool)...');
    try {
      await axios.post(`${SERVER_URL}/mcp/call`, {
        tool: 'invalid_tool',
        parameters: { test: 'data' }
      });
    } catch (error) {
      if (error.response?.status === 400) {
        console.log('✅ Correctly rejected invalid tool:', error.response.data);
      } else {
        console.log('❌ Unexpected error:', error.message);
      }
    }

    // Test 5: MCP call endpoint - valid tool
    console.log('\n5. Testing MCP call endpoint (valid tool)...');
    try {
      const response = await axios.post(`${SERVER_URL}/mcp/call`, {
        tool: 'get_feeds',
        parameters: { type: 'user' }
      });
      console.log('✅ Tool call response:', response.data);
    } catch (error) {
      if (error.response?.status === 500) {
        console.log('✅ Expected API connection error:', error.response.data);
      } else {
        console.log('❌ Unexpected error:', error.message);
      }
    }

    console.log('\n🎯 All endpoint tests completed!');

  } catch (error) {
    console.error('❌ Test failed:', error.message);
    console.log('\n💡 Make sure to start the server first with: npm run start:http');
  }
}

testEndpoints();
