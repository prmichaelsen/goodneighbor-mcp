import { Server } from '@modelcontextprotocol/sdk/server/index.js';
import { ensureInitialized } from './core-services.js';
import { registerTools } from './tools/index.js';

export interface ServerOptions {
  // Future: custom config, feature flags, etc.
}

export async function createServer(
  accessToken: string,
  userId: string,
  options: ServerOptions = {},
): Promise<Server> {
  ensureInitialized();

  const server = new Server(
    { name: 'goodneighbor-mcp', version: '0.1.0' },
    { capabilities: { tools: {} } },
  );

  registerTools(server, userId);
  return server;
}
