import { describe, expect, it, beforeEach } from '@jest/globals';
import request from 'supertest';
import express from 'express';
import { demoDataRouter } from '../../src/server/routes/demoData';

// Mock the Cosmos DB module properly
jest.mock('@azure/cosmos', () => {
  const mockQueryResult = {
    resources: [
      {
        id: 'dataset_1754998655004_1dff65ce',
        data: [
          { id: 1, name: 'John Doe', department: 'Engineering' },
          { id: 2, name: 'Jane Smith', department: 'Marketing' }
        ],
        metadata: {
          prompt: 'Employee data',
          count: 2,
          generatedAt: '2024-01-01T00:00:00.000Z',
          savedAt: '2024-01-01T00:00:00.000Z',
          model: 'gpt-4'
        },
        partitionKey: 'employee_data'
      }
    ]
  };

  const mockContainer = {
    items: {
      query: () => ({
        fetchAll: () => Promise.resolve(mockQueryResult)
      }),
      create: () => Promise.resolve({
        resource: { id: 'new-dataset-id' }
      })
    }
  };

  const mockDatabase = {
    container: () => mockContainer,
    containers: {
      createIfNotExists: () => Promise.resolve({ container: mockContainer })
    }
  };

  const mockClient = {
    database: () => mockDatabase,
    databases: {
      createIfNotExists: () => Promise.resolve({ database: mockDatabase })
    }
  };

  return {
    CosmosClient: jest.fn(() => mockClient)
  };
});

describe('Dataset Loading Issue Fix', () => {
  let app: express.Application;

  beforeEach(() => {
    // Set up environment to make CosmosDB appear configured
    process.env.COSMOS_DB_ENDPOINT = 'https://test-cosmosdb.documents.azure.com:443/';
    process.env.COSMOS_DB_KEY = 'test-key-not-placeholder';
    process.env.COSMOS_DB_DATABASE_ID = 'bytebark-test';
    process.env.COSMOS_DB_CONTAINER_ID = 'datasets-test';

    // Create Express app
    app = express();
    app.use(express.json());
    app.use('/api/demo-data', demoDataRouter);
  });

  afterEach(() => {
    // Clean up environment variables
    delete process.env.COSMOS_DB_ENDPOINT;
    delete process.env.COSMOS_DB_KEY;
    delete process.env.COSMOS_DB_DATABASE_ID;
    delete process.env.COSMOS_DB_CONTAINER_ID;
  });

  it('should successfully load a specific dataset by ID', async () => {
    const response = await request(app)
      .get('/api/demo-data/datasets/dataset_1754998655004_1dff65ce')
      .expect(200);

    expect(response.body.success).toBe(true);
    expect(response.body.dataset).toBeDefined();
    expect(response.body.dataset.id).toBe('dataset_1754998655004_1dff65ce');
    expect(response.body.dataset.data).toHaveLength(2);
    expect(response.body.dataset.data[0].name).toBe('John Doe');
    expect(response.body.dataset.metadata.prompt).toBe('Employee data');
  });
});