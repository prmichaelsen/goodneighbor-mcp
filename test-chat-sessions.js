#!/usr/bin/env node

const axios = require('axios');
require('dotenv').config();

// Configuration
const API_KEY = process.env.DEBUG_API_KEY;
const BASE_URL = process.env.GOODNEIGHBOR_BASE_URL || 'http://localhost:3001';
const MCP_URL = process.env.MCP_URL || 'http://localhost:8080';

if (!API_KEY) {
  console.error('ERROR: DEBUG_API_KEY environment variable is required');
  process.exit(1);
}

async function testGetChatSessionsByUsername() {
  try {
    console.log('Testing get_chat_sessions_by_username tool...');
    
    // Get the username from command line arguments or use a default
    const username = process.argv[2] || 'patricmichaels';
    
    console.log(`Fetching chat sessions for username: ${username}`);
    
    // Call the MCP tool directly
    const response = await axios.post(`${MCP_URL}/mcp/call`, {
      tool: 'get_chat_sessions_by_username',
      parameters: {
        username,
        includeMessages: true
      }
    }, {
      headers: {
        'Content-Type': 'application/json',
        'Authorization': `Bearer ${API_KEY}`
      }
    });
    
    // Pretty print the response
    console.log('\nResponse:');
    console.log(JSON.stringify(response.data, null, 2));
    
    console.log('\nTest completed successfully!');
  } catch (error) {
    console.error('Error testing get_chat_sessions_by_username tool:');
    if (error.response) {
      console.error('Response status:', error.response.status);
      console.error('Response data:', error.response.data);
    } else {
      console.error(error.message);
    }
    process.exit(1);
  }
}

// Run the test
testGetChatSessionsByUsername();
