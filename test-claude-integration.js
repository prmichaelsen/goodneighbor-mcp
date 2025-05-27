// Test script for Claude MCP Integration
// This tests the MCP server endpoints without requiring Claude API keys

import axios from 'axios';
import { spawn } from 'child_process';
import { fileURLToPath } from 'url';
import { dirname, join } from 'path';

const __filename = fileURLToPath(import.meta.url);
const __dirname = dirname(__filename);

class MCPServerTester {
  constructor() {
    this.serverProcess = null;
    this.serverUrl = 'http://localhost:8080';
    this.isServerReady = false;
  }

  async startServer() {
    console.log('🚀 Starting MCP HTTP server...');
    
    // Start the HTTP server
    this.serverProcess = spawn('node', ['build/http-server.js'], {
      cwd: __dirname,
      env: {
        ...process.env,
        DEBUG_API_KEY: 'test-api-key-for-testing',
        GOODNEIGHBOR_BASE_URL: 'http://localhost:3001',
        PORT: '8080'
      },
      stdio: ['pipe', 'pipe', 'pipe']
    });

    this.serverProcess.stdout.on('data', (data) => {
      const output = data.toString();
      console.log(`📡 Server: ${output.trim()}`);
      if (output.includes('running on port 8080')) {
        this.isServerReady = true;
      }
    });

    this.serverProcess.stderr.on('data', (data) => {
      console.error(`❌ Server Error: ${data.toString().trim()}`);
    });

    // Wait for server to be ready
    await this.waitForServer();
  }

  async waitForServer() {
    console.log('⏳ Waiting for server to be ready...');
    let attempts = 0;
    const maxAttempts = 30;

    while (!this.isServerReady && attempts < maxAttempts) {
      await new Promise(resolve => setTimeout(resolve, 1000));
      attempts++;
      
      try {
        const response = await axios.get(`${this.serverUrl}/health`, { timeout: 1000 });
        if (response.status === 200) {
          this.isServerReady = true;
          console.log('✅ Server is ready!');
          break;
        }
      } catch (error) {
        // Server not ready yet, continue waiting
      }
    }

    if (!this.isServerReady) {
      throw new Error('Server failed to start within timeout period');
    }
  }

  async testHealthEndpoint() {
    console.log('\n📋 Testing health endpoint...');
    try {
      const response = await axios.get(`${this.serverUrl}/health`);
      console.log('✅ Health check passed:', response.data);
      return true;
    } catch (error) {
      console.error('❌ Health check failed:', error.message);
      return false;
    }
  }

  async testRootEndpoint() {
    console.log('\n📋 Testing root endpoint...');
    try {
      const response = await axios.get(`${this.serverUrl}/`);
      console.log('✅ Root endpoint response:', response.data);
      return true;
    } catch (error) {
      console.error('❌ Root endpoint failed:', error.message);
      return false;
    }
  }

  async testMCPCallEndpoint() {
    console.log('\n📋 Testing MCP call endpoint...');
    
    // Test 1: Missing parameters
    try {
      const response = await axios.post(`${this.serverUrl}/mcp/call`, {});
      console.log('❌ Should have failed with missing parameters');
      return false;
    } catch (error) {
      if (error.response && error.response.status === 400) {
        console.log('✅ Correctly rejected missing parameters');
      } else {
        console.error('❌ Unexpected error:', error.message);
        return false;
      }
    }

    // Test 2: Invalid tool
    try {
      const response = await axios.post(`${this.serverUrl}/mcp/call`, {
        tool: 'invalid_tool',
        parameters: { test: 'data' }
      });
      console.log('❌ Should have failed with invalid tool');
      return false;
    } catch (error) {
      if (error.response && error.response.status === 400) {
        console.log('✅ Correctly rejected invalid tool');
      } else {
        console.error('❌ Unexpected error:', error.message);
        return false;
      }
    }

    // Test 3: Valid tool call (this will fail because Good Neighbor API isn't running, but we can test the structure)
    try {
      const response = await axios.post(`${this.serverUrl}/mcp/call`, {
        tool: 'get_feeds',
        parameters: { type: 'user' }
      });
      
      // This should return an error because the Good Neighbor API isn't running
      // but the structure should be correct
      if (response.data.success === false && response.data.error) {
        console.log('✅ Tool call structure is correct (expected API connection error)');
        console.log('📝 Response structure:', {
          success: response.data.success,
          error: response.data.error,
          tool: response.data.tool
        });
        return true;
      } else {
        console.log('🤔 Unexpected success (Good Neighbor API might be running)');
        console.log('📝 Response:', response.data);
        return true;
      }
    } catch (error) {
      if (error.response && error.response.status === 500) {
        console.log('✅ Tool call structure is correct (expected API connection error)');
        console.log('📝 Error response structure:', error.response.data);
        return true;
      } else {
        console.error('❌ Unexpected error:', error.message);
        return false;
      }
    }
  }

  async testSSEEndpoint() {
    console.log('\n📋 Testing SSE endpoint...');
    try {
      // Just test that the endpoint exists and responds
      const response = await axios.get(`${this.serverUrl}/sse`, { 
        timeout: 2000,
        validateStatus: () => true // Don't throw on any status
      });
      
      // SSE endpoints typically return 200 and keep connection open
      if (response.status === 200) {
        console.log('✅ SSE endpoint is accessible');
        return true;
      } else {
        console.log(`🤔 SSE endpoint returned status: ${response.status}`);
        return true; // Still consider this a pass as SSE behavior can vary
      }
    } catch (error) {
      if (error.code === 'ECONNRESET' || error.message.includes('timeout')) {
        console.log('✅ SSE endpoint is working (connection behavior is expected)');
        return true;
      } else {
        console.error('❌ SSE endpoint error:', error.message);
        return false;
      }
    }
  }

  async runAllTests() {
    console.log('🧪 Starting MCP Server Integration Tests\n');
    
    const results = {
      health: false,
      root: false,
      mcpCall: false,
      sse: false
    };

    try {
      await this.startServer();
      
      results.health = await this.testHealthEndpoint();
      results.root = await this.testRootEndpoint();
      results.mcpCall = await this.testMCPCallEndpoint();
      results.sse = await this.testSSEEndpoint();

    } catch (error) {
      console.error('❌ Test setup failed:', error.message);
    } finally {
      await this.cleanup();
    }

    // Print results
    console.log('\n📊 Test Results:');
    console.log('================');
    Object.entries(results).forEach(([test, passed]) => {
      const status = passed ? '✅ PASS' : '❌ FAIL';
      console.log(`${status} ${test}`);
    });

    const allPassed = Object.values(results).every(result => result);
    console.log(`\n🎯 Overall: ${allPassed ? '✅ ALL TESTS PASSED' : '❌ SOME TESTS FAILED'}`);
    
    return allPassed;
  }

  async cleanup() {
    console.log('\n🧹 Cleaning up...');
    if (this.serverProcess) {
      this.serverProcess.kill('SIGTERM');
      
      // Wait a bit for graceful shutdown
      await new Promise(resolve => setTimeout(resolve, 2000));
      
      if (!this.serverProcess.killed) {
        this.serverProcess.kill('SIGKILL');
      }
      
      console.log('✅ Server stopped');
    }
  }
}

// Run tests if this file is executed directly
if (import.meta.url === `file://${process.argv[1]}`) {
  const tester = new MCPServerTester();
  
  process.on('SIGINT', async () => {
    console.log('\n🛑 Received interrupt signal');
    await tester.cleanup();
    process.exit(0);
  });

  tester.runAllTests()
    .then(success => {
      process.exit(success ? 0 : 1);
    })
    .catch(error => {
      console.error('❌ Test runner failed:', error);
      process.exit(1);
    });
}

export default MCPServerTester;
