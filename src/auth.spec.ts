import { startAuthServer } from './auth.js';

const mockStart = jest.fn();
const mockWrapServer = jest.fn().mockReturnValue({ start: mockStart });

jest.mock('@prmichaelsen/mcp-auth', () => ({
  wrapServer: (...args: unknown[]) => mockWrapServer(...args),
  JWTAuthProvider: jest.fn().mockImplementation((config: any) => ({
    type: 'jwt',
    config,
  })),
}));

jest.mock('./server-factory.js', () => ({
  createServer: jest.fn(),
}));

jest.mock('./config.js', () => ({
  loadMcpConfig: () => ({
    firebase: { projectId: 'test-project' },
    algolia: { appId: 'a', adminApiKey: 'b', searchApiKey: 'c', indexName: 'idx' },
    auth: { sessionCookieName: 'session' },
    app: { name: 'goodneighbor', baseUrl: 'http://localhost:3000' },
    email: { from: 'noreply@test.com', replyTo: 'support@test.com' },
    server: { port: 3001, logLevel: 'info' },
  }),
}));

describe('auth', () => {
  const originalEnv = process.env;

  beforeEach(() => {
    process.env = { ...originalEnv, JWT_SECRET: 'test-secret' };
    mockWrapServer.mockClear();
    mockStart.mockClear();
  });

  afterAll(() => {
    process.env = originalEnv;
  });

  describe('startAuthServer', () => {
    it('calls wrapServer with correct config', async () => {
      await startAuthServer();

      expect(mockWrapServer).toHaveBeenCalledTimes(1);
      expect(mockWrapServer).toHaveBeenCalledWith(
        expect.objectContaining({
          resourceType: 'goodneighbor',
          transport: { type: 'sse', port: 3001 },
        }),
      );
    });

    it('passes createServer as serverFactory', async () => {
      const { createServer } = await import('./server-factory.js');
      await startAuthServer();

      const config = mockWrapServer.mock.calls[0][0];
      expect(config.serverFactory).toBe(createServer);
    });

    it('creates JWTAuthProvider with jwtSecret', async () => {
      await startAuthServer();

      const config = mockWrapServer.mock.calls[0][0];
      expect(config.authProvider).toEqual({
        type: 'jwt',
        config: { jwtSecret: 'test-secret' },
      });
    });

    it('calls start on the wrapped server', async () => {
      await startAuthServer();

      expect(mockStart).toHaveBeenCalledTimes(1);
    });

    it('throws if JWT_SECRET is not set', async () => {
      delete process.env.JWT_SECRET;

      await expect(startAuthServer()).rejects.toThrow('JWT_SECRET');
    });
  });
});
