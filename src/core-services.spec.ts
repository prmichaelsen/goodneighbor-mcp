import { ensureInitialized, resolveService, resetForTesting, SERVICE_NAMES } from './core-services.js';
import type { McpConfig } from './config.js';

// Mock goodneighbor-core
const mockResolve = jest.fn();
const mockContainer = { resolve: mockResolve, has: jest.fn() };
const mockCreateServiceContainer = jest.fn().mockReturnValue(mockContainer);

jest.mock('@prmichaelsen/goodneighbor-core', () => ({
  createServiceContainer: (...args: unknown[]) => mockCreateServiceContainer(...args),
  SERVICE_NAMES: {
    AUTH: 'authService',
    CONTENT: 'contentService',
    SEARCH: 'searchService',
    PROFILE: 'profileService',
    FEED: 'feedService',
    COMMENT: 'commentService',
    NOTIFICATION: 'notificationService',
    I18N: 'i18nService',
  },
}));

const testConfig: McpConfig = {
  firebase: { projectId: 'test-project', serviceAccountKey: '{}' },
  algolia: { appId: 'app', adminApiKey: 'admin', searchApiKey: 'search', indexName: 'idx' },
  auth: { sessionCookieName: 'session' },
  app: { name: 'goodneighbor', baseUrl: 'http://localhost:3000' },
  email: { from: 'noreply@test.com', replyTo: 'support@test.com' },
  server: { port: 3001, logLevel: 'info' },
};

describe('core-services', () => {
  beforeEach(() => {
    resetForTesting();
    mockCreateServiceContainer.mockClear();
    mockResolve.mockClear();
  });

  describe('ensureInitialized', () => {
    it('creates ServiceContainer on first call', () => {
      ensureInitialized(testConfig);

      expect(mockCreateServiceContainer).toHaveBeenCalledTimes(1);
      expect(mockCreateServiceContainer).toHaveBeenCalledWith(
        expect.objectContaining({
          app: expect.objectContaining({ appUrl: 'http://localhost:3000' }),
          firebase: expect.objectContaining({ serviceAccountKey: '{}' }),
          algolia: expect.objectContaining({ appId: 'app' }),
        }),
      );
    });

    it('does not create container on subsequent calls', () => {
      ensureInitialized(testConfig);
      ensureInitialized(testConfig);

      expect(mockCreateServiceContainer).toHaveBeenCalledTimes(1);
    });
  });

  describe('resolveService', () => {
    it('resolves a service by name', () => {
      const mockContentService = { createPost: jest.fn() };
      mockResolve.mockReturnValue(mockContentService);

      ensureInitialized(testConfig);
      const service = resolveService(SERVICE_NAMES.CONTENT);

      expect(mockResolve).toHaveBeenCalledWith(SERVICE_NAMES.CONTENT);
      expect(service).toBe(mockContentService);
    });

    it('throws if not initialized', () => {
      expect(() => resolveService(SERVICE_NAMES.CONTENT)).toThrow('Services not initialized');
    });
  });

  describe('resetForTesting', () => {
    it('allows re-initialization', () => {
      ensureInitialized(testConfig);
      resetForTesting();
      ensureInitialized(testConfig);

      expect(mockCreateServiceContainer).toHaveBeenCalledTimes(2);
    });
  });
});
