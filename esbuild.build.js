import * as esbuild from 'esbuild';
import { execSync } from 'child_process';

const shared = {
  bundle: true,
  platform: 'node',
  target: 'node20',
  format: 'esm',
  sourcemap: true,
  external: [
    '@prmichaelsen/goodneighbor-core',
    '@prmichaelsen/firebase-admin-sdk-v8',
    '@prmichaelsen/mcp-auth',
    '@modelcontextprotocol/sdk',
    'dotenv',
  ],
  banner: {
    js: "import { createRequire } from 'module'; const require = createRequire(import.meta.url);"
  },
};

// Build standalone stdio server
await esbuild.build({
  ...shared,
  entryPoints: ['src/server.ts'],
  outfile: 'dist/server.js',
});

// Build server factory (for mcp-auth library usage)
await esbuild.build({
  ...shared,
  entryPoints: ['src/server-factory.ts'],
  outfile: 'dist/server-factory.js',
});

// Build auth entry point (production SSE server)
await esbuild.build({
  ...shared,
  entryPoints: ['src/index.ts'],
  outfile: 'dist/index.js',
});

console.log('✓ JavaScript bundles built');

// Generate TypeScript declarations
console.log('Generating TypeScript declarations...');
try {
  execSync('tsc --emitDeclarationOnly --outDir dist', { stdio: 'inherit' });
  console.log('✓ TypeScript declarations generated');
} catch (error) {
  console.error('✗ Failed to generate TypeScript declarations');
  process.exit(1);
}

console.log('✓ Build complete');
