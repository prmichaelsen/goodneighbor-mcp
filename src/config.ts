import 'dotenv/config';

export interface McpConfig {
  firebase: {
    projectId: string;
    serviceAccountKey?: string;
  };
  algolia: {
    appId: string;
    adminApiKey: string;
    searchApiKey: string;
    indexName: string;
  };
  auth: {
    sessionCookieName: string;
  };
  app: {
    name: string;
    baseUrl: string;
  };
  email: {
    from: string;
    replyTo: string;
  };
  server: {
    port: number;
    logLevel: string;
  };
}

export function loadMcpConfig(): McpConfig {
  return {
    firebase: {
      projectId: requireEnv('FIREBASE_PROJECT_ID'),
      serviceAccountKey: process.env.FIREBASE_SERVICE_ACCOUNT_KEY,
    },
    algolia: {
      appId: requireEnv('ALGOLIA_APPLICATION_ID'),
      adminApiKey: requireEnv('ALGOLIA_ADMIN_API_KEY'),
      searchApiKey: requireEnv('ALGOLIA_SEARCH_API_KEY'),
      indexName: process.env.ALGOLIA_INDEX_NAME ?? 'goodneighbor',
    },
    auth: {
      sessionCookieName: process.env.SESSION_COOKIE_NAME ?? 'session',
    },
    app: {
      name: process.env.APP_NAME ?? 'goodneighbor',
      baseUrl: process.env.APP_BASE_URL ?? 'http://localhost:3000',
    },
    email: {
      from: process.env.EMAIL_FROM ?? 'noreply@goodneighbor.app',
      replyTo: process.env.EMAIL_REPLY_TO ?? 'support@goodneighbor.app',
    },
    server: {
      port: parseInt(process.env.PORT ?? '3001', 10),
      logLevel: process.env.LOG_LEVEL ?? 'info',
    },
  };
}

export function validateConfig(config: McpConfig): void {
  const missing: string[] = [];

  if (!config.firebase.projectId) missing.push('FIREBASE_PROJECT_ID');
  if (!config.algolia.appId) missing.push('ALGOLIA_APPLICATION_ID');
  if (!config.algolia.adminApiKey) missing.push('ALGOLIA_ADMIN_API_KEY');
  if (!config.algolia.searchApiKey) missing.push('ALGOLIA_SEARCH_API_KEY');

  if (missing.length > 0) {
    throw new Error(`Missing required environment variables: ${missing.join(', ')}`);
  }
}

function requireEnv(name: string): string {
  const value = process.env[name];
  if (!value) {
    throw new Error(`Required environment variable ${name} is not set`);
  }
  return value;
}
