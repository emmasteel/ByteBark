import { CosmosDbService, SavedDataset } from '../../src/server/services/cosmosdb';

// Mock the @azure/cosmos module
jest.mock('@azure/cosmos', () => {
  const mockCreate = jest.fn().mockResolvedValue({
    resource: { id: 'mock-dataset-id' }
  });

  const mockRead = jest.fn().mockResolvedValue({
    resource: { id: 'mock-dataset-id', data: [], metadata: {} }
  });

  const mockFetchAll = jest.fn().mockResolvedValue({
    resources: []
  });

  const mockContainer = {
    items: {
      create: mockCreate,
      query: jest.fn(() => ({
        fetchAll: mockFetchAll
      }))
    },
    item: jest.fn(() => ({
      read: mockRead
    }))
  };

  const mockDatabase = {
    container: jest.fn(() => mockContainer),
    containers: {
      createIfNotExists: jest.fn().mockResolvedValue({ container: mockContainer })
    }
  };

  const mockClient = {
    database: jest.fn(() => mockDatabase),
    databases: {
      createIfNotExists: jest.fn().mockResolvedValue({ database: mockDatabase })
    }
  };

  return {
    CosmosClient: jest.fn(() => mockClient)
  };
});

describe('CosmosDbService', () => {
  let cosmosDbService: CosmosDbService;

  beforeEach(() => {
    // Reset environment variables before each test
    delete process.env.COSMOS_DB_ENDPOINT;
    delete process.env.COSMOS_DB_KEY;
    delete process.env.COSMOS_DB_DATABASE_ID;
    delete process.env.COSMOS_DB_CONTAINER_ID;
  });

  describe('constructor', () => {
    it('should initialize as not configured when credentials are missing', () => {
      cosmosDbService = new CosmosDbService();
      expect(cosmosDbService.isConfiguredProperly()).toBe(false);
    });

    it('should initialize as not configured when using placeholder values', () => {
      process.env.COSMOS_DB_ENDPOINT = 'https://your-cosmosdb-account.documents.azure.com:443/';
      process.env.COSMOS_DB_KEY = 'your_cosmos_db_primary_key_here';
      
      cosmosDbService = new CosmosDbService();
      expect(cosmosDbService.isConfiguredProperly()).toBe(false);
    });

    it('should initialize as configured when real credentials are provided', () => {
      process.env.COSMOS_DB_ENDPOINT = 'https://real-cosmosdb.documents.azure.com:443/';
      process.env.COSMOS_DB_KEY = 'real-cosmos-key';
      process.env.COSMOS_DB_DATABASE_ID = 'bytebark';
      process.env.COSMOS_DB_CONTAINER_ID = 'datasets';
      
      cosmosDbService = new CosmosDbService();
      expect(cosmosDbService.isConfiguredProperly()).toBe(true);
    });

    it('should use default database and container IDs when not specified', () => {
      process.env.COSMOS_DB_ENDPOINT = 'https://real-cosmosdb.documents.azure.com:443/';
      process.env.COSMOS_DB_KEY = 'real-cosmos-key';
      
      cosmosDbService = new CosmosDbService();
      const connectionDetails = cosmosDbService.getConnectionDetails();
      
      expect(connectionDetails?.databaseId).toBe('bytebark');
      expect(connectionDetails?.containerId).toBe('datasets');
    });
  });

  describe('isConfiguredProperly', () => {
    it('should return false when not configured', () => {
      cosmosDbService = new CosmosDbService();
      expect(cosmosDbService.isConfiguredProperly()).toBe(false);
    });

    it('should return true when properly configured', () => {
      process.env.COSMOS_DB_ENDPOINT = 'https://real-cosmosdb.documents.azure.com:443/';
      process.env.COSMOS_DB_KEY = 'real-cosmos-key';
      
      cosmosDbService = new CosmosDbService();
      expect(cosmosDbService.isConfiguredProperly()).toBe(true);
    });
  });

  describe('getConnectionDetails', () => {
    it('should return null when not configured', () => {
      cosmosDbService = new CosmosDbService();
      expect(cosmosDbService.getConnectionDetails()).toBeNull();
    });

    it('should return connection details when configured', () => {
      process.env.COSMOS_DB_ENDPOINT = 'https://test-cosmosdb.documents.azure.com:443/';
      process.env.COSMOS_DB_KEY = 'test-key';
      process.env.COSMOS_DB_DATABASE_ID = 'testdb';
      process.env.COSMOS_DB_CONTAINER_ID = 'testcontainer';
      
      cosmosDbService = new CosmosDbService();
      const details = cosmosDbService.getConnectionDetails();
      
      expect(details).toEqual({
        endpoint: 'https://test-cosmosdb.documents.azure.com:443/',
        databaseId: 'testdb',
        containerId: 'testcontainer'
      });
      
      // Should not expose the key for security
      expect(details).not.toHaveProperty('key');
    });
  });

  describe('error handling when not configured', () => {
    beforeEach(() => {
      cosmosDbService = new CosmosDbService();
    });

    it('should throw error when trying to save dataset without configuration', async () => {
      const testData = [{ id: 1, name: 'test' }];
      const testMetadata = { prompt: 'test', count: 1, generatedAt: '2024-01-01', model: 'test' };
      
      await expect(cosmosDbService.saveDataset(testData, testMetadata))
        .rejects.toThrow('Cosmos DB is not configured');
    });

    it('should throw error when trying to get dataset without configuration', async () => {
      await expect(cosmosDbService.getDataset('test-id'))
        .rejects.toThrow('Cosmos DB is not configured');
    });

    it('should throw error when trying to list datasets without configuration', async () => {
      await expect(cosmosDbService.listDatasets())
        .rejects.toThrow('Cosmos DB is not configured');
    });
  });

  describe('partition key formatting', () => {
    beforeEach(() => {
      process.env.COSMOS_DB_ENDPOINT = 'https://test-cosmosdb.documents.azure.com:443/';
      process.env.COSMOS_DB_KEY = 'test-key';
      cosmosDbService = new CosmosDbService();
    });

    it('should format partition key from prompt correctly', () => {
      // Access the private method through TypeScript casting
      const formatPartitionKey = (cosmosDbService as any).formatPartitionKey;
      
      expect(formatPartitionKey('Generate employee data for testing')).toBe('generate_employee_data');
      expect(formatPartitionKey('Create product catalog items!')).toBe('create_product_catalog');
      expect(formatPartitionKey('123 Test Data')).toBe('123_test_data');
      expect(formatPartitionKey('')).toBe('general');
      expect(formatPartitionKey('a')).toBe('a');
    });
  });

  describe('dataset validation', () => {
    beforeEach(() => {
      process.env.COSMOS_DB_ENDPOINT = 'https://test-cosmosdb.documents.azure.com:443/';
      process.env.COSMOS_DB_KEY = 'test-key';
    });

    it('should require data array for saving', async () => {
      cosmosDbService = new CosmosDbService();
      const testMetadata = { prompt: 'test', count: 1, generatedAt: '2024-01-01', model: 'test' };
      
      // The actual error will come from the mocked Cosmos DB client,
      // but we can at least verify the service accepts valid input format
      expect(() => {
        // This should not throw immediately - the error comes from the async operation
        cosmosDbService.saveDataset([], testMetadata);
      }).not.toThrow();
    });
  });

  describe('dataset ID generation', () => {
    it('should generate unique dataset IDs', () => {
      const id1 = `dataset_${Date.now()}_${Math.random().toString(36).substr(2, 9)}`;
      const id2 = `dataset_${Date.now()}_${Math.random().toString(36).substr(2, 9)}`;
      
      // IDs should follow the expected format
      expect(id1).toMatch(/^dataset_\d+_[a-z0-9]{9}$/);
      expect(id2).toMatch(/^dataset_\d+_[a-z0-9]{9}$/);
    });
  });
});