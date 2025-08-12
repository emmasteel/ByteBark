// Global test setup
import 'dotenv/config';

// Mock environment variables for testing
process.env.NODE_ENV = 'test';
process.env.PORT = '3001';
process.env.SESSION_SECRET = 'test-secret-key';
process.env.ENABLE_AUTHENTICATION = 'false';

// Mock Azure services by default (tests can override these)
process.env.AZURE_OPENAI_API_KEY = 'mock-key';
process.env.AZURE_OPENAI_ENDPOINT = 'https://mock.openai.azure.com/';
process.env.AZURE_OPENAI_DEPLOYMENT_NAME = 'mock-deployment';
process.env.AZURE_OPENAI_API_VERSION = '2024-02-01';

process.env.COSMOS_DB_ENDPOINT = 'https://mock-cosmosdb.documents.azure.com:443/';
process.env.COSMOS_DB_KEY = 'mock-cosmos-key';
process.env.COSMOS_DB_DATABASE_ID = 'bytebark-test';
process.env.COSMOS_DB_CONTAINER_ID = 'datasets-test';

// Suppress console logs during tests unless debugging
if (!process.env.DEBUG_TESTS) {
  console.log = jest.fn();
  console.warn = jest.fn();
  console.error = jest.fn();
}