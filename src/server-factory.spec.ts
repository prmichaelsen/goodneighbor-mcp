import { createServer } from './server-factory.js';

// Mock core-services
jest.mock('./core-services.js', () => ({
  ensureInitialized: jest.fn(),
}));

// Mock tools registration
const mockRegisterTools = jest.fn();
jest.mock('./tools/index.js', () => ({
  registerTools: (...args: unknown[]) => mockRegisterTools(...args),
}));

describe('createServer', () => {
  beforeEach(() => {
    mockRegisterTools.mockClear();
  });

  it('returns a Server instance', async () => {
    const server = await createServer('test-token', 'user-123');

    expect(server).toBeDefined();
    expect(typeof server.connect).toBe('function');
  });

  it('calls ensureInitialized', async () => {
    const { ensureInitialized } = await import('./core-services.js');

    await createServer('test-token', 'user-123');

    expect(ensureInitialized).toHaveBeenCalled();
  });

  it('registers tools with userId', async () => {
    await createServer('test-token', 'user-456');

    expect(mockRegisterTools).toHaveBeenCalledTimes(1);
    expect(mockRegisterTools).toHaveBeenCalledWith(
      expect.anything(), // Server instance
      'user-456',
    );
  });

  it('creates isolated servers for different users', async () => {
    const server1 = await createServer('token-a', 'user-1');
    const server2 = await createServer('token-b', 'user-2');

    expect(server1).not.toBe(server2);
    expect(mockRegisterTools).toHaveBeenCalledTimes(2);
    expect(mockRegisterTools).toHaveBeenNthCalledWith(1, expect.anything(), 'user-1');
    expect(mockRegisterTools).toHaveBeenNthCalledWith(2, expect.anything(), 'user-2');
  });

  it('accepts empty options', async () => {
    const server = await createServer('token', 'user', {});
    expect(server).toBeDefined();
  });
});
