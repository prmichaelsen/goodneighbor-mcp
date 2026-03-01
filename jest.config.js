export default {
  preset: 'ts-jest/presets/default-esm',
  testEnvironment: 'node',
  extensionsToTreatAsEsm: ['.ts'],
  roots: ['<rootDir>/src'],
  testMatch: ['**/*.spec.ts'],
  moduleFileExtensions: ['ts', 'js'],
  collectCoverage: true,
  coverageDirectory: 'coverage',
  coverageReporters: ['text', 'lcov'],
  collectCoverageFrom: [
    'src/**/*.ts',
    '!src/**/*.d.ts',
    '!src/**/*.spec.ts',
    '!src/index.ts',
    '!src/types/**/*.ts',
  ],
  moduleNameMapper: {
    '^(\\.{1,2}/.*)\\.js$': '$1',
    '^@prmichaelsen/goodneighbor-core$': '<rootDir>/node_modules/@prmichaelsen/goodneighbor-core/dist/index.js',
    '^@prmichaelsen/goodneighbor-core/(.*)$': '<rootDir>/node_modules/@prmichaelsen/goodneighbor-core/dist/$1/index.js',
    '^@prmichaelsen/mcp-auth$': '<rootDir>/node_modules/@prmichaelsen/mcp-auth/dist/index.js',
  },
  transformIgnorePatterns: [
    'node_modules/(?!(@prmichaelsen/goodneighbor-core)/)',
  ],
  transform: {
    '^.+\\.ts$': [
      'ts-jest',
      {
        useESM: true,
      },
    ],
    'node_modules/@prmichaelsen/goodneighbor-core/.+\\.js$': [
      'ts-jest',
      {
        useESM: true,
      },
    ],
  },
};
