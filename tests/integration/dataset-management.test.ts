import { describe, expect, it, beforeEach, jest } from '@jest/globals';
import request from 'supertest';
import express from 'express';
import { demoDataRouter } from '../../src/server/routes/demoData';

// Mock the services
jest.mock('../../src/server/services/openai');
jest.mock('../../src/server/services/cosmosdb');

import { OpenAIService } from '../../src/server/services/openai';
import { CosmosDbService } from '../../src/server/services/cosmosdb';

const MockedOpenAIService = OpenAIService as jest.MockedClass<typeof OpenAIService>;
const MockedCosmosDbService = CosmosDbService as jest.MockedClass<typeof CosmosDbService>;

describe('Dataset Management Integration', () => {
  let app: express.Application;

  beforeEach(() => {
    // Create Express app with the demo data router
    app = express();
    app.use(express.json());
    app.use('/api/demo-data', demoDataRouter);

    // Reset all mocks
    jest.clearAllMocks();
  });

  describe('Dataset Loading and Management', () => {
    it('should handle dataset loading workflow correctly when Cosmos DB is configured', async () => {
      // Mock Cosmos DB as configured
      MockedCosmosDbService.prototype.isConfiguredProperly.mockReturnValue(true);
      
      // Mock sample datasets
      const mockDatasets = [
        {
          id: 'dataset_1',
          metadata: {
            prompt: 'Employee data',
            count: 5,
            generatedAt: '2024-01-01T00:00:00.000Z',
            savedAt: '2024-01-01T00:00:00.000Z',
            model: 'gpt-4'
          },
          dataCount: 5
        },
        {
          id: 'dataset_2', 
          metadata: {
            prompt: 'Product information',
            count: 10,
            generatedAt: '2024-01-02T00:00:00.000Z',
            savedAt: '2024-01-02T00:00:00.000Z',
            model: 'gpt-3.5-turbo'
          },
          dataCount: 10
        }
      ];
      
      MockedCosmosDbService.prototype.listDatasets.mockResolvedValue(mockDatasets);
      MockedCosmosDbService.prototype.getConnectionDetails.mockReturnValue({
        endpoint: 'https://test.documents.azure.com:443/',
        databaseId: 'bytebark',
        containerId: 'datasets'
      });

      // Test listing datasets
      const listResponse = await request(app)
        .get('/api/demo-data/datasets')
        .expect(200);

      expect(listResponse.body.success).toBe(true);
      expect(listResponse.body.datasets).toHaveLength(2);
      expect(listResponse.body.datasets[0].id).toBe('dataset_1');
      expect(listResponse.body.datasets[0].metadata.prompt).toBe('Employee data');
      expect(listResponse.body.total).toBe(2);
    });

    it('should handle individual dataset retrieval', async () => {
      // Mock Cosmos DB as configured
      MockedCosmosDbService.prototype.isConfiguredProperly.mockReturnValue(true);
      
      // Mock specific dataset
      const mockDataset = {
        id: 'dataset_1',
        data: [
          { id: 1, name: 'John Doe', department: 'IT' },
          { id: 2, name: 'Jane Smith', department: 'HR' }
        ],
        metadata: {
          prompt: 'Employee data',
          count: 2,
          generatedAt: '2024-01-01T00:00:00.000Z',
          savedAt: '2024-01-01T00:00:00.000Z',
          model: 'gpt-4'
        },
        partitionKey: 'employee_data'
      };
      
      MockedCosmosDbService.prototype.getDataset.mockResolvedValue(mockDataset);
      MockedCosmosDbService.prototype.getConnectionDetails.mockReturnValue({
        endpoint: 'https://test.documents.azure.com:443/',
        databaseId: 'bytebark',
        containerId: 'datasets'
      });

      // Test retrieving specific dataset
      const getResponse = await request(app)
        .get('/api/demo-data/datasets/dataset_1')
        .expect(200);

      expect(getResponse.body.success).toBe(true);
      expect(getResponse.body.dataset.id).toBe('dataset_1');
      expect(getResponse.body.dataset.data).toHaveLength(2);
      expect(getResponse.body.dataset.data[0].name).toBe('John Doe');
    });

    it('should handle dataset export after loading', async () => {
      // Test exporting a loaded dataset
      const exportData = {
        data: [
          { id: 1, name: 'John Doe', department: 'IT' },
          { id: 2, name: 'Jane Smith', department: 'HR' }
        ],
        metadata: {
          prompt: 'Employee data',
          count: 2,
          generatedAt: '2024-01-01T00:00:00.000Z',
          model: 'gpt-4'
        },
        format: 'csv'
      };

      const exportResponse = await request(app)
        .post('/api/demo-data/export')
        .send(exportData)
        .expect(200);

      // Verify CSV export contains the data
      expect(exportResponse.text).toContain('"id","name","department"');
      expect(exportResponse.text).toContain('John Doe');
      expect(exportResponse.text).toContain('Jane Smith');
      
      // Verify headers are set correctly for download
      expect(exportResponse.headers['content-type']).toContain('text/csv');
      expect(exportResponse.headers['content-disposition']).toContain('attachment');
    });

    it('should handle large dataset lists with pagination support', async () => {
      MockedCosmosDbService.prototype.isConfiguredProperly.mockReturnValue(true);
      
      // Create mock dataset list with more than default limit
      const largeDatasetList = Array.from({ length: 75 }, (_, i) => ({
        id: `dataset_${i + 1}`,
        metadata: {
          prompt: `Test prompt ${i + 1}`,
          count: 5,
          generatedAt: '2024-01-01T00:00:00.000Z',
          savedAt: '2024-01-01T00:00:00.000Z',
          model: 'gpt-4'
        },
        dataCount: 5
      }));
      
      MockedCosmosDbService.prototype.listDatasets.mockResolvedValue(largeDatasetList);

      // Test with custom limit
      const response = await request(app)
        .get('/api/demo-data/datasets?limit=20')
        .expect(200);

      expect(response.body.datasets).toHaveLength(20);
      expect(MockedCosmosDbService.prototype.listDatasets).toHaveBeenCalledWith(20);
    });

    it('should validate limit parameter bounds', async () => {
      MockedCosmosDbService.prototype.isConfiguredProperly.mockReturnValue(true);

      // Test limit too high
      await request(app)
        .get('/api/demo-data/datasets?limit=101')
        .expect(400);

      // Test limit too low
      await request(app)
        .get('/api/demo-data/datasets?limit=0')
        .expect(400);
    });
  });

  describe('Error Handling', () => {
    it('should handle dataset not found errors gracefully', async () => {
      MockedCosmosDbService.prototype.isConfiguredProperly.mockReturnValue(true);
      MockedCosmosDbService.prototype.getDataset.mockResolvedValue(null);

      const response = await request(app)
        .get('/api/demo-data/datasets/nonexistent')
        .expect(404);

      expect(response.body.error).toBe('Not Found');
      expect(response.body.message).toContain('not found');
    });

    it('should handle Cosmos DB service errors', async () => {
      MockedCosmosDbService.prototype.isConfiguredProperly.mockReturnValue(true);
      MockedCosmosDbService.prototype.listDatasets.mockRejectedValue(new Error('Database connection failed'));

      const response = await request(app)
        .get('/api/demo-data/datasets')
        .expect(500);

      expect(response.body.error).toBe('Internal Server Error');
      expect(response.body.message).toBe('Failed to retrieve datasets. Please try again.');
    });
  });
});