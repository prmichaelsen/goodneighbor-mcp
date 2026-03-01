import { loadMcpConfig, validateConfig, type McpConfig } from './config.js';

describe('loadMcpConfig', () => {
  const originalEnv = process.env;

  beforeEach(() => {
    process.env = { ...originalEnv };
  });

  afterAll(() => {
    process.env = originalEnv;
  });

  it('loads config from environment variables', () => {
    process.env.FIREBASE_PROJECT_ID = 'test-project';
    process.env.ALGOLIA_APPLICATION_ID = 'test-algolia';
    process.env.ALGOLIA_ADMIN_API_KEY = 'admin-key';
    process.env.ALGOLIA_SEARCH_API_KEY = 'search-key';

    const config = loadMcpConfig();

    expect(config.firebase.projectId).toBe('test-project');
    expect(config.algolia.appId).toBe('test-algolia');
    expect(config.algolia.adminApiKey).toBe('admin-key');
    expect(config.algolia.searchApiKey).toBe('search-key');
  });

  it('uses defaults for optional env vars', () => {
    process.env.FIREBASE_PROJECT_ID = 'test-project';
    process.env.ALGOLIA_APPLICATION_ID = 'test-algolia';
    process.env.ALGOLIA_ADMIN_API_KEY = 'admin-key';
    process.env.ALGOLIA_SEARCH_API_KEY = 'search-key';

    const config = loadMcpConfig();

    expect(config.algolia.indexName).toBe('goodneighbor');
    expect(config.auth.sessionCookieName).toBe('session');
    expect(config.app.name).toBe('goodneighbor');
    expect(config.server.port).toBe(3001);
    expect(config.server.logLevel).toBe('info');
  });

  it('throws when FIREBASE_PROJECT_ID is missing', () => {
    delete process.env.FIREBASE_PROJECT_ID;
    process.env.ALGOLIA_APPLICATION_ID = 'test-algolia';
    process.env.ALGOLIA_ADMIN_API_KEY = 'admin-key';
    process.env.ALGOLIA_SEARCH_API_KEY = 'search-key';

    expect(() => loadMcpConfig()).toThrow('FIREBASE_PROJECT_ID');
  });

  it('throws when ALGOLIA_APPLICATION_ID is missing', () => {
    process.env.FIREBASE_PROJECT_ID = 'test-project';
    delete process.env.ALGOLIA_APPLICATION_ID;
    process.env.ALGOLIA_ADMIN_API_KEY = 'admin-key';
    process.env.ALGOLIA_SEARCH_API_KEY = 'search-key';

    expect(() => loadMcpConfig()).toThrow('ALGOLIA_APPLICATION_ID');
  });

  it('reads optional FIREBASE_SERVICE_ACCOUNT_KEY', () => {
    process.env.FIREBASE_PROJECT_ID = 'test-project';
    process.env.ALGOLIA_APPLICATION_ID = 'test-algolia';
    process.env.ALGOLIA_ADMIN_API_KEY = 'admin-key';
    process.env.ALGOLIA_SEARCH_API_KEY = 'search-key';
    process.env.FIREBASE_SERVICE_ACCOUNT_KEY = '{"type":"service_account"}';

    const config = loadMcpConfig();

    expect(config.firebase.serviceAccountKey).toBe('{"type":"service_account"}');
  });

  it('parses PORT as integer', () => {
    process.env.FIREBASE_PROJECT_ID = 'test-project';
    process.env.ALGOLIA_APPLICATION_ID = 'test-algolia';
    process.env.ALGOLIA_ADMIN_API_KEY = 'admin-key';
    process.env.ALGOLIA_SEARCH_API_KEY = 'search-key';
    process.env.PORT = '8080';

    const config = loadMcpConfig();

    expect(config.server.port).toBe(8080);
  });
});

describe('validateConfig', () => {
  const validConfig: McpConfig = {
    firebase: { projectId: 'test-project' },
    algolia: { appId: 'app', adminApiKey: 'admin', searchApiKey: 'search', indexName: 'idx' },
    auth: { sessionCookieName: 'session' },
    app: { name: 'goodneighbor', baseUrl: 'http://localhost:3000' },
    email: { from: 'noreply@test.com', replyTo: 'support@test.com' },
    server: { port: 3001, logLevel: 'info' },
  };

  it('passes with valid config', () => {
    expect(() => validateConfig(validConfig)).not.toThrow();
  });

  it('throws when firebase.projectId is empty', () => {
    const config = { ...validConfig, firebase: { projectId: '' } };
    expect(() => validateConfig(config)).toThrow('FIREBASE_PROJECT_ID');
  });

  it('throws when algolia.appId is empty', () => {
    const config = { ...validConfig, algolia: { ...validConfig.algolia, appId: '' } };
    expect(() => validateConfig(config)).toThrow('ALGOLIA_APPLICATION_ID');
  });

  it('throws listing all missing vars', () => {
    const config = {
      ...validConfig,
      firebase: { projectId: '' },
      algolia: { ...validConfig.algolia, appId: '', adminApiKey: '' },
    };
    expect(() => validateConfig(config)).toThrow(/FIREBASE_PROJECT_ID.*ALGOLIA_APPLICATION_ID.*ALGOLIA_ADMIN_API_KEY/);
  });
});
