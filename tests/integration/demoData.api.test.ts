import request from 'supertest';
import express from 'express';
import { demoDataRouter } from '../../src/server/routes/demoData';

// Mock the services
jest.mock('../../src/server/services/openai');
jest.mock('../../src/server/services/cosmosdb');

// Import the mocked modules
import { OpenAIService } from '../../src/server/services/openai';
import { CosmosDbService } from '../../src/server/services/cosmosdb';

const MockedOpenAIService = OpenAIService as jest.MockedClass<typeof OpenAIService>;
const MockedCosmosDbService = CosmosDbService as jest.MockedClass<typeof CosmosDbService>;

describe('Demo Data API Routes', () => {
  let app: express.Application;

  beforeEach(() => {
    // Create Express app with the demo data router
    app = express();
    app.use(express.json());
    app.use('/api/demo-data', demoDataRouter);

    // Reset all mocks
    jest.clearAllMocks();
  });

  describe('POST /api/demo-data/generate', () => {
    it('should generate demo data with valid request', async () => {
      // Mock the OpenAI service response
      const mockResponse = {
        data: [
          { id: 1, name: 'John Doe', department: 'Engineering' },
          { id: 2, name: 'Jane Smith', department: 'Marketing' }
        ],
        metadata: {
          prompt: 'Generate employee data',
          count: 2,
          generatedAt: '2024-01-01T00:00:00.000Z',
          model: 'demo-mode'
        }
      };

      MockedOpenAIService.prototype.generateDemoData.mockResolvedValue(mockResponse);

      const response = await request(app)
        .post('/api/demo-data/generate')
        .send({
          prompt: 'Generate employee data',
          count: 2
        })
        .expect(200);

      expect(response.body.success).toBe(true);
      expect(response.body.data).toEqual(mockResponse.data);
      expect(response.body.metadata).toEqual(mockResponse.metadata);
      expect(MockedOpenAIService.prototype.generateDemoData).toHaveBeenCalledWith({
        prompt: 'Generate employee data',
        count: 2
      });
    });

    it('should return 400 for missing prompt', async () => {
      const response = await request(app)
        .post('/api/demo-data/generate')
        .send({
          count: 2
        })
        .expect(400);

      expect(response.body.error).toBe('Validation Error');
      expect(response.body.message).toContain('Prompt is required');
    });

    it('should return 400 for empty prompt', async () => {
      const response = await request(app)
        .post('/api/demo-data/generate')
        .send({
          prompt: '   ',
          count: 2
        })
        .expect(400);

      expect(response.body.error).toBe('Validation Error');
      expect(response.body.message).toContain('Prompt is required');
    });

    it('should return 400 for invalid count', async () => {
      const response = await request(app)
        .post('/api/demo-data/generate')
        .send({
          prompt: 'Generate data',
          count: 0
        })
        .expect(400);

      expect(response.body.error).toBe('Validation Error');
      expect(response.body.message).toContain('Count is required and must be a number between 1 and 10,000');
    });

    it('should return 400 for count over limit', async () => {
      const response = await request(app)
        .post('/api/demo-data/generate')
        .send({
          prompt: 'Generate data',
          count: 10001
        })
        .expect(400);

      expect(response.body.error).toBe('Validation Error');
      expect(response.body.message).toContain('Count is required and must be a number between 1 and 10,000');
    });

    it('should handle service errors gracefully', async () => {
      MockedOpenAIService.prototype.generateDemoData.mockRejectedValue(
        new Error('Service temporarily unavailable')
      );

      const response = await request(app)
        .post('/api/demo-data/generate')
        .send({
          prompt: 'Generate data',
          count: 2
        })
        .expect(500);

      expect(response.body.error).toBe('Internal Server Error');
      expect(response.body.message).toBe('Failed to generate demo data. Please try again.');
    });

    it('should handle Azure OpenAI configuration errors', async () => {
      MockedOpenAIService.prototype.generateDemoData.mockRejectedValue(
        new Error('Missing required Azure OpenAI configuration')
      );

      const response = await request(app)
        .post('/api/demo-data/generate')
        .send({
          prompt: 'Generate data',
          count: 2
        })
        .expect(500);

      expect(response.body.error).toBe('Configuration Error');
      expect(response.body.message).toContain('Azure OpenAI service is not properly configured');
    });
  });

  describe('GET /api/demo-data/health', () => {
    it('should return healthy status when OpenAI is configured', async () => {
      MockedOpenAIService.prototype.isConfiguredProperly.mockReturnValue(true);
      MockedCosmosDbService.prototype.isConfiguredProperly.mockReturnValue(true);

      const response = await request(app)
        .get('/api/demo-data/health')
        .expect(200);

      expect(response.body.status).toBe('healthy');
      expect(response.body.mode).toBe('Azure OpenAI');
      expect(response.body.cosmosDb).toBe('configured');
      expect(response.body.service).toBe('demo-data');
      expect(response.body).toHaveProperty('timestamp');
    });

    it('should return demo-mode status when OpenAI is not configured', async () => {
      MockedOpenAIService.prototype.isConfiguredProperly.mockReturnValue(false);
      MockedCosmosDbService.prototype.isConfiguredProperly.mockReturnValue(false);

      const response = await request(app)
        .get('/api/demo-data/health')
        .expect(200);

      expect(response.body.status).toBe('demo-mode');
      expect(response.body.mode).toContain('Mock data generation');
      expect(response.body.cosmosDb).toBe('not-configured');
      expect(response.body.message).toContain('Configure Azure OpenAI environment variables');
    });

    it('should handle health check errors', async () => {
      MockedOpenAIService.prototype.isConfiguredProperly.mockImplementation(() => {
        throw new Error('Service error');
      });

      const response = await request(app)
        .get('/api/demo-data/health')
        .expect(503);

      expect(response.body.status).toBe('unhealthy');
      expect(response.body.message).toBe('Service unavailable');
    });
  });

  describe('POST /api/demo-data/export', () => {
    const sampleExportData = {
      data: [
        { id: 1, name: 'John Doe', department: 'Engineering' }
      ],
      metadata: {
        prompt: 'Test data',
        count: 1,
        generatedAt: '2024-01-01T00:00:00.000Z',
        model: 'test'
      },
      format: 'json'
    };

    it('should export data in JSON format', async () => {
      const response = await request(app)
        .post('/api/demo-data/export')
        .send(sampleExportData)
        .expect(200);

      expect(response.headers['content-type']).toContain('application/json');
      expect(response.headers['content-disposition']).toContain('attachment');
      expect(response.headers['content-disposition']).toContain('.json');
      
      // The response should be JSON formatted data
      const exportedData = JSON.parse(response.text);
      expect(exportedData.data).toEqual(sampleExportData.data);
      expect(exportedData.metadata).toEqual(sampleExportData.metadata);
    });

    it('should export data in CSV format', async () => {
      const csvData = { ...sampleExportData, format: 'csv' };
      
      const response = await request(app)
        .post('/api/demo-data/export')
        .send(csvData)
        .expect(200);

      expect(response.headers['content-type']).toContain('text/csv');
      expect(response.headers['content-disposition']).toContain('.csv');
      expect(response.text).toContain('"id","name","department"');
      expect(response.text).toContain('"John Doe"');
    });

    it('should return 400 for invalid data', async () => {
      const response = await request(app)
        .post('/api/demo-data/export')
        .send({
          data: 'not-an-array',
          metadata: sampleExportData.metadata,
          format: 'json'
        })
        .expect(400);

      expect(response.body.error).toBe('Validation Error');
      expect(response.body.message).toContain('Data is required and must be an array');
    });

    it('should return 400 for missing metadata', async () => {
      const response = await request(app)
        .post('/api/demo-data/export')
        .send({
          data: sampleExportData.data,
          format: 'json'
        })
        .expect(400);

      expect(response.body.error).toBe('Validation Error');
      expect(response.body.message).toContain('Metadata is required');
    });

    it('should return 400 for invalid format', async () => {
      const response = await request(app)
        .post('/api/demo-data/export')
        .send({
          data: sampleExportData.data,
          metadata: sampleExportData.metadata,
          format: 'invalid-format'
        })
        .expect(400);

      expect(response.body.error).toBe('Validation Error');
      expect(response.body.message).toContain('Format is required and must be one of');
    });
  });

  describe('POST /api/demo-data/save', () => {
    const sampleSaveData = {
      data: [
        { id: 1, name: 'John Doe', department: 'Engineering' }
      ],
      metadata: {
        prompt: 'Test data',
        count: 1,
        generatedAt: '2024-01-01T00:00:00.000Z',
        model: 'test'
      }
    };

    it('should save dataset when Cosmos DB is configured', async () => {
      MockedCosmosDbService.prototype.isConfiguredProperly.mockReturnValue(true);
      MockedCosmosDbService.prototype.saveDataset.mockResolvedValue('dataset_123');
      MockedCosmosDbService.prototype.getConnectionDetails.mockReturnValue({
        endpoint: 'https://test.documents.azure.com',
        databaseId: 'bytebark',
        containerId: 'datasets'
      });

      const response = await request(app)
        .post('/api/demo-data/save')
        .send(sampleSaveData)
        .expect(200);

      expect(response.body.success).toBe(true);
      expect(response.body.savedDatasetId).toBe('dataset_123');
      expect(response.body.cosmosDbDetails).toEqual({
        endpoint: 'https://test.documents.azure.com',
        databaseId: 'bytebark',
        containerId: 'datasets'
      });
    });

    it('should return 503 when Cosmos DB is not configured', async () => {
      MockedCosmosDbService.prototype.isConfiguredProperly.mockReturnValue(false);

      const response = await request(app)
        .post('/api/demo-data/save')
        .send(sampleSaveData)
        .expect(503);

      expect(response.body.error).toBe('Service Unavailable');
      expect(response.body.message).toContain('Cosmos DB is not configured');
    });

    it('should return 400 for empty data array', async () => {
      const response = await request(app)
        .post('/api/demo-data/save')
        .send({
          data: [],
          metadata: sampleSaveData.metadata
        })
        .expect(400);

      expect(response.body.error).toBe('Validation Error');
      expect(response.body.message).toContain('Data is required and must be a non-empty array');
    });
  });

  describe('GET /api/demo-data/datasets', () => {
    it('should list datasets when Cosmos DB is configured', async () => {
      const mockDatasets = [
        {
          id: 'dataset_1',
          data: [{ id: 1, name: 'Test' }],
          metadata: { prompt: 'Test', count: 1, generatedAt: '2024-01-01', model: 'test' },
          partitionKey: 'test'
        }
      ];

      MockedCosmosDbService.prototype.isConfiguredProperly.mockReturnValue(true);
      MockedCosmosDbService.prototype.listDatasets.mockResolvedValue(mockDatasets);
      MockedCosmosDbService.prototype.getConnectionDetails.mockReturnValue({
        endpoint: 'https://test.documents.azure.com',
        databaseId: 'bytebark',
        containerId: 'datasets'
      });

      const response = await request(app)
        .get('/api/demo-data/datasets')
        .expect(200);

      expect(response.body.success).toBe(true);
      expect(response.body.datasets).toHaveLength(1);
      expect(response.body.datasets[0]).toEqual({
        id: 'dataset_1',
        metadata: mockDatasets[0].metadata,
        dataCount: 1
      });
    });

    it('should return 503 when Cosmos DB is not configured', async () => {
      MockedCosmosDbService.prototype.isConfiguredProperly.mockReturnValue(false);

      const response = await request(app)
        .get('/api/demo-data/datasets')
        .expect(503);

      expect(response.body.error).toBe('Service Unavailable');
    });

    it('should validate limit parameter', async () => {
      MockedCosmosDbService.prototype.isConfiguredProperly.mockReturnValue(true);

      const response = await request(app)
        .get('/api/demo-data/datasets?limit=101')
        .expect(400);

      expect(response.body.error).toBe('Validation Error');
      expect(response.body.message).toContain('Limit must be between 1 and 100');
    });
  });

  describe('GET /api/demo-data/datasets/:id', () => {
    it('should retrieve specific dataset', async () => {
      const mockDataset = {
        id: 'dataset_1',
        data: [{ id: 1, name: 'Test' }],
        metadata: { prompt: 'Test', count: 1, generatedAt: '2024-01-01', model: 'test' },
        partitionKey: 'test'
      };

      MockedCosmosDbService.prototype.isConfiguredProperly.mockReturnValue(true);
      MockedCosmosDbService.prototype.getDataset.mockResolvedValue(mockDataset);
      MockedCosmosDbService.prototype.getConnectionDetails.mockReturnValue({
        endpoint: 'https://test.documents.azure.com',
        databaseId: 'bytebark',
        containerId: 'datasets'
      });

      const response = await request(app)
        .get('/api/demo-data/datasets/dataset_1')
        .expect(200);

      expect(response.body.success).toBe(true);
      expect(response.body.dataset).toEqual(mockDataset);
    });

    it('should return 404 for non-existent dataset', async () => {
      MockedCosmosDbService.prototype.isConfiguredProperly.mockReturnValue(true);
      MockedCosmosDbService.prototype.getDataset.mockResolvedValue(null);

      const response = await request(app)
        .get('/api/demo-data/datasets/non-existent')
        .expect(404);

      expect(response.body.error).toBe('Not Found');
      expect(response.body.message).toContain('Dataset with ID non-existent not found');
    });
  });
});