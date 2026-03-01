import {
  createServiceContainer,
  SERVICE_NAMES,
} from '@prmichaelsen/goodneighbor-core';
import type {
  ServiceContainer,
  ServiceMap,
  GoodNeighborConfig,
} from '@prmichaelsen/goodneighbor-core';
import { loadMcpConfig, type McpConfig } from './config.js';

let container: ServiceContainer | null = null;

export function ensureInitialized(config?: McpConfig): void {
  if (container) return;
  const mcpConfig = config ?? loadMcpConfig();
  const gnConfig = mapToGoodNeighborConfig(mcpConfig);
  container = createServiceContainer(gnConfig);
}

export function resolveService<K extends keyof ServiceMap>(name: K): ServiceMap[K] {
  if (!container) throw new Error('Services not initialized. Call ensureInitialized() first.');
  return container.resolve(name);
}

export function resetForTesting(): void {
  container = null;
}

export { SERVICE_NAMES };

function mapToGoodNeighborConfig(mcpConfig: McpConfig): GoodNeighborConfig {
  return {
    app: {
      env: (process.env.NODE_ENV as 'development' | 'staging' | 'production') ?? 'development',
      appUrl: mcpConfig.app.baseUrl,
      appName: mcpConfig.app.name,
    },
    firebase: {
      serviceAccountKey: mcpConfig.firebase.serviceAccountKey ?? '',
    },
    algolia: {
      appId: mcpConfig.algolia.appId,
      adminApiKey: mcpConfig.algolia.adminApiKey,
      searchApiKey: mcpConfig.algolia.searchApiKey,
      indexName: mcpConfig.algolia.indexName,
    },
    email: {
      supportEmail: mcpConfig.email.replyTo,
      fromName: mcpConfig.app.name,
    },
    auth: {
      sessionDurationDays: 14,
    },
  };
}
