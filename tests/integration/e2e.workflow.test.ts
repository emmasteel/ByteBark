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

describe('ByteBark Core User Workflows - End-to-End', () => {
  let app: express.Application;

  beforeEach(() => {
    app = express();
    app.use(express.json());
    app.use('/api/demo-data', demoDataRouter);

    // Add health endpoint for completeness
    app.get('/api/health', (req, res) => {
      res.json({ 
        status: 'OK', 
        timestamp: new Date().toISOString(),
        authentication: { enabled: false, configured: true }
      });
    });

    jest.clearAllMocks();
  });

  describe('Complete Demo Data Generation and Export Workflow', () => {
    it('should support the complete workflow: generate → export → save', async () => {
      // Step 1: Generate demo data
      const mockGeneratedData = {
        data: [
          { id: 1, name: 'John Smith', department: 'Engineering', title: 'Manager', salary: 75000 },
          { id: 2, name: 'Sarah Johnson', department: 'Marketing', title: 'Senior Developer', salary: 80000 },
          { id: 3, name: 'Mike Davis', department: 'Sales', title: 'Analyst', salary: 65000 }
        ],
        metadata: {
          prompt: 'Generate employee data for tech company',
          count: 3,
          generatedAt: '2024-01-01T10:00:00.000Z',
          model: 'demo-mode'
        }
      };

      MockedOpenAIService.prototype.generateDemoData.mockResolvedValue(mockGeneratedData);

      const generateResponse = await request(app)
        .post('/api/demo-data/generate')
        .send({
          prompt: 'Generate employee data for tech company',
          count: 3
        })
        .expect(200);

      expect(generateResponse.body.success).toBe(true);
      expect(generateResponse.body.data).toHaveLength(3);
      expect(generateResponse.body.metadata.prompt).toBe('Generate employee data for tech company');

      // Step 2: Export the generated data in CSV format
      const exportResponse = await request(app)
        .post('/api/demo-data/export')
        .send({
          data: generateResponse.body.data,
          metadata: generateResponse.body.metadata,
          format: 'csv'
        })
        .expect(200);

      expect(exportResponse.headers['content-type']).toContain('text/csv');
      expect(exportResponse.text).toContain('John Smith');
      expect(exportResponse.text).toContain('Engineering');

      // Step 3: Save the dataset to Cosmos DB
      MockedCosmosDbService.prototype.isConfiguredProperly.mockReturnValue(true);
      MockedCosmosDbService.prototype.saveDataset.mockResolvedValue('dataset_12345');
      MockedCosmosDbService.prototype.getConnectionDetails.mockReturnValue({
        endpoint: 'https://bytebark.documents.azure.com',
        databaseId: 'bytebark',
        containerId: 'datasets'
      });

      const saveResponse = await request(app)
        .post('/api/demo-data/save')
        .send({
          data: generateResponse.body.data,
          metadata: generateResponse.body.metadata
        })
        .expect(200);

      expect(saveResponse.body.success).toBe(true);
      expect(saveResponse.body.savedDatasetId).toBe('dataset_12345');
    });

    it('should handle the workflow gracefully when services are not configured', async () => {
      // Configure services to be in demo mode
      MockedOpenAIService.prototype.isConfiguredProperly.mockReturnValue(false);
      MockedCosmosDbService.prototype.isConfiguredProperly.mockReturnValue(false);

      // Mock demo mode data generation
      const mockDemoData = {
        data: [
          { id: 1, title: 'Sample Item 1', description: 'Demo data item', value: 100 },
          { id: 2, title: 'Sample Item 2', description: 'Demo data item', value: 200 }
        ],
        metadata: {
          prompt: 'Generate test data',
          count: 2,
          generatedAt: '2024-01-01T10:00:00.000Z',
          model: 'demo-mode (configure Azure OpenAI for real AI generation)'
        }
      };

      MockedOpenAIService.prototype.generateDemoData.mockResolvedValue(mockDemoData);

      // Step 1: Generate demo data (should work in demo mode)
      const generateResponse = await request(app)
        .post('/api/demo-data/generate')
        .send({
          prompt: 'Generate test data',
          count: 2
        })
        .expect(200);

      expect(generateResponse.body.success).toBe(true);
      expect(generateResponse.body.metadata.model).toContain('demo-mode');

      // Step 2: Export should still work
      const exportResponse = await request(app)
        .post('/api/demo-data/export')
        .send({
          data: generateResponse.body.data,
          metadata: generateResponse.body.metadata,
          format: 'json'
        })
        .expect(200);

      expect(exportResponse.headers['content-type']).toContain('application/json');

      // Step 3: Save should fail gracefully
      const saveResponse = await request(app)
        .post('/api/demo-data/save')
        .send({
          data: generateResponse.body.data,
          metadata: generateResponse.body.metadata
        })
        .expect(503);

      expect(saveResponse.body.error).toBe('Service Unavailable');
      expect(saveResponse.body.message).toContain('Cosmos DB is not configured');
    });
  });

  describe('Data Format Support Validation', () => {
    const testData = {
      data: [
        { id: 1, name: 'Product A', price: 29.99, category: 'Electronics' },
        { id: 2, name: 'Product B', price: 49.99, category: 'Books' }
      ],
      metadata: {
        prompt: 'Generate product data',
        count: 2,
        generatedAt: '2024-01-01T10:00:00.000Z',
        model: 'test-model'
      }
    };

    it('should support all export formats correctly', async () => {
      const formats = ['json', 'csv', 'xml', 'fixed-width'];
      const expectedMimeTypes = {
        json: 'application/json',
        csv: 'text/csv',
        xml: 'application/xml',
        'fixed-width': 'text/plain'
      };
      const expectedExtensions = {
        json: 'json',
        csv: 'csv', 
        xml: 'xml',
        'fixed-width': 'txt'
      };

      for (const format of formats) {
        const response = await request(app)
          .post('/api/demo-data/export')
          .send({ ...testData, format })
          .expect(200);

        expect(response.headers['content-type']).toContain(expectedMimeTypes[format as keyof typeof expectedMimeTypes]);
        expect(response.headers['content-disposition']).toContain(`.${expectedExtensions[format as keyof typeof expectedExtensions]}`);
        
        // Verify content is not empty
        expect(response.text.length).toBeGreaterThan(0);
        
        // Format-specific validations
        switch (format) {
          case 'json':
            expect(() => JSON.parse(response.text)).not.toThrow();
            break;
          case 'csv':
            expect(response.text).toContain('"id","name","price","category"');
            expect(response.text).toContain('Product A');
            break;
          case 'xml':
            expect(response.text).toContain('<?xml');
            expect(response.text).toContain('<data>');
            expect(response.text).toContain('<name>Product A</name>');
            break;
          case 'fixed-width':
            expect(response.text).toContain('id');
            expect(response.text).toContain('Product A');
            expect(response.text).toContain('---'); // separator line
            break;
        }
      }
    });
  });

  describe('Error Handling and Edge Cases', () => {
    it('should handle large data generation requests appropriately', async () => {
      // Mock large dataset
      const largeDataset = Array.from({ length: 100 }, (_, i) => ({
        id: i + 1,
        name: `Employee ${i + 1}`,
        department: ['Engineering', 'Marketing', 'Sales'][i % 3],
        salary: 50000 + (i * 1000)
      }));

      MockedOpenAIService.prototype.generateDemoData.mockResolvedValue({
        data: largeDataset,
        metadata: {
          prompt: 'Generate large employee dataset',
          count: 100,
          generatedAt: '2024-01-01T10:00:00.000Z',
          model: 'demo-mode'
        }
      });

      const response = await request(app)
        .post('/api/demo-data/generate')
        .send({
          prompt: 'Generate large employee dataset',
          count: 100
        })
        .expect(200);

      expect(response.body.data).toHaveLength(100);
      expect(response.body.metadata.count).toBe(100);
    });

    it('should handle malformed export data gracefully', async () => {
      // Test with data containing special characters and edge cases
      const edgeCaseData = {
        data: [
          { 
            id: 1, 
            name: 'John "Johnny" O\'Reilly', 
            description: '<script>alert("xss")</script>',
            notes: 'Line 1\nLine 2\tTabbed',
            unicode: '🚀 Test 中文',
            nullValue: null,
            undefinedValue: undefined,
            emptyString: ''
          }
        ],
        metadata: {
          prompt: 'Test edge cases',
          count: 1,
          generatedAt: '2024-01-01T10:00:00.000Z',
          model: 'test'
        }
      };

      // Test CSV export with special characters
      const csvResponse = await request(app)
        .post('/api/demo-data/export')
        .send({ ...edgeCaseData, format: 'csv' })
        .expect(200);

      expect(csvResponse.text).toContain('"John ""Johnny"" O\'Reilly"'); // Escaped quotes
      expect(csvResponse.text).toContain('"<script>alert(""xss"")</script>"'); // Should be quoted/escaped

      // Test XML export with special characters  
      const xmlResponse = await request(app)
        .post('/api/demo-data/export')
        .send({ ...edgeCaseData, format: 'xml' })
        .expect(200);

      expect(xmlResponse.text).toContain('&lt;script&gt;'); // Should be XML escaped
      expect(xmlResponse.text).toContain('&quot;'); // Quotes should be escaped
    });

    it('should validate input limits and constraints', async () => {
      // Test count validation at boundary conditions
      await request(app)
        .post('/api/demo-data/generate')
        .send({ prompt: 'Test', count: 0 })
        .expect(400);

      await request(app)
        .post('/api/demo-data/generate')
        .send({ prompt: 'Test', count: 10001 })
        .expect(400);

      // Valid boundary values should work
      MockedOpenAIService.prototype.generateDemoData.mockResolvedValue({
        data: [{ id: 1, test: 'value' }],
        metadata: { prompt: 'Test', count: 1, generatedAt: '2024-01-01', model: 'test' }
      });

      await request(app)
        .post('/api/demo-data/generate')
        .send({ prompt: 'Test', count: 1 })
        .expect(200);

      await request(app)
        .post('/api/demo-data/generate')
        .send({ prompt: 'Test', count: 10000 })
        .expect(200);
    });
  });

  describe('Service Integration Status', () => {
    it('should provide accurate service status information', async () => {
      // Test when both services are configured
      MockedOpenAIService.prototype.isConfiguredProperly.mockReturnValue(true);
      MockedCosmosDbService.prototype.isConfiguredProperly.mockReturnValue(true);

      const healthyResponse = await request(app)
        .get('/api/demo-data/health')
        .expect(200);

      expect(healthyResponse.body.status).toBe('healthy');
      expect(healthyResponse.body.mode).toBe('Azure OpenAI');
      expect(healthyResponse.body.cosmosDb).toBe('configured');

      // Test when neither service is configured
      MockedOpenAIService.prototype.isConfiguredProperly.mockReturnValue(false);
      MockedCosmosDbService.prototype.isConfiguredProperly.mockReturnValue(false);

      const demoModeResponse = await request(app)
        .get('/api/demo-data/health')
        .expect(200);

      expect(demoModeResponse.body.status).toBe('demo-mode');
      expect(demoModeResponse.body.mode).toContain('Mock data generation');
      expect(demoModeResponse.body.cosmosDb).toBe('not-configured');
    });
  });
});