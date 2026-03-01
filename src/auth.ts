import { wrapServer, JWTAuthProvider } from '@prmichaelsen/mcp-auth';
import { createServer } from './server-factory.js';
import { loadMcpConfig } from './config.js';

function requireEnv(name: string): string {
  const value = process.env[name];
  if (!value) throw new Error(`Required environment variable ${name} is not set`);
  return value;
}

export async function startAuthServer(): Promise<void> {
  const config = loadMcpConfig();

  const wrapped = wrapServer({
    serverFactory: createServer,
    authProvider: new JWTAuthProvider({
      jwtSecret: requireEnv('JWT_SECRET'),
    }),
    resourceType: 'goodneighbor',
    transport: { type: 'sse', port: config.server.port },
  });

  await wrapped.start();
  console.error(`goodneighbor-mcp auth server listening on port ${config.server.port}`);
}
