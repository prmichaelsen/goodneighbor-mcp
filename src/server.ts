import { StdioServerTransport } from '@modelcontextprotocol/sdk/server/stdio.js';
import { createServer } from './server-factory.js';

const userId = process.env.MCP_USER_ID ?? 'local-dev';
const server = await createServer('', userId);
const transport = new StdioServerTransport();
await server.connect(transport);

console.error('goodneighbor-mcp stdio server running');
