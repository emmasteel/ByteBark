import { OpenAIService, DemoDataRequest } from '../../src/server/services/openai';

describe('OpenAIService', () => {
  let openAIService: OpenAIService;

  beforeEach(() => {
    // Reset environment variables before each test
    delete process.env.AZURE_OPENAI_API_KEY;
    delete process.env.AZURE_OPENAI_ENDPOINT;
    delete process.env.AZURE_OPENAI_DEPLOYMENT_NAME;
    delete process.env.AZURE_OPENAI_API_VERSION;
  });

  describe('constructor', () => {
    it('should initialize in demo mode when Azure OpenAI is not configured', () => {
      openAIService = new OpenAIService();
      expect(openAIService.isConfiguredProperly()).toBe(false);
    });

    it('should initialize with Azure OpenAI when properly configured', () => {
      process.env.AZURE_OPENAI_API_KEY = 'real-key';
      process.env.AZURE_OPENAI_ENDPOINT = 'https://real-endpoint.openai.azure.com/';
      process.env.AZURE_OPENAI_DEPLOYMENT_NAME = 'real-deployment';
      
      openAIService = new OpenAIService();
      expect(openAIService.isConfiguredProperly()).toBe(true);
    });

    it('should not consider placeholder values as valid configuration', () => {
      process.env.AZURE_OPENAI_API_KEY = 'placeholder_key';
      process.env.AZURE_OPENAI_ENDPOINT = 'https://placeholder.openai.azure.com/';
      process.env.AZURE_OPENAI_DEPLOYMENT_NAME = 'placeholder_deployment';
      
      openAIService = new OpenAIService();
      expect(openAIService.isConfiguredProperly()).toBe(false);
    });
  });

  describe('generateDemoData - Demo Mode', () => {
    beforeEach(() => {
      // Ensure demo mode
      openAIService = new OpenAIService();
    });

    it('should generate employee data based on prompt keywords', async () => {
      const request: DemoDataRequest = {
        prompt: 'Generate employee records for our company',
        count: 3
      };

      const result = await openAIService.generateDemoData(request);

      expect(result.data).toHaveLength(3);
      expect(result.metadata.prompt).toBe(request.prompt);
      expect(result.metadata.count).toBe(request.count);
      expect(result.metadata.model).toContain('demo-mode');
      
      // Check employee-specific fields
      expect(result.data[0]).toHaveProperty('name');
      expect(result.data[0]).toHaveProperty('department');
      expect(result.data[0]).toHaveProperty('title');
      expect(result.data[0]).toHaveProperty('salary');
      expect(result.data[0]).toHaveProperty('email');
      expect(result.data[0]).toHaveProperty('startDate');
    });

    it('should generate product data based on prompt keywords', async () => {
      const request: DemoDataRequest = {
        prompt: 'Generate product catalog items for ecommerce',
        count: 2
      };

      const result = await openAIService.generateDemoData(request);

      expect(result.data).toHaveLength(2);
      
      // Check product-specific fields
      expect(result.data[0]).toHaveProperty('name');
      expect(result.data[0]).toHaveProperty('category');
      expect(result.data[0]).toHaveProperty('price');
      expect(result.data[0]).toHaveProperty('inStock');
      expect(result.data[0]).toHaveProperty('rating');
      expect(result.data[0]).toHaveProperty('description');
    });

    it('should generate generic data for unrecognized prompts', async () => {
      const request: DemoDataRequest = {
        prompt: 'Generate random stuff',
        count: 2
      };

      const result = await openAIService.generateDemoData(request);

      expect(result.data).toHaveLength(2);
      
      // Check generic fields
      expect(result.data[0]).toHaveProperty('id');
      expect(result.data[0]).toHaveProperty('title');
      expect(result.data[0]).toHaveProperty('description');
      expect(result.data[0]).toHaveProperty('value');
      expect(result.data[0]).toHaveProperty('created');
      expect(result.data[0]).toHaveProperty('active');
    });

    it('should handle different count values correctly', async () => {
      const request1: DemoDataRequest = {
        prompt: 'Generate employee data',
        count: 1
      };

      const request10: DemoDataRequest = {
        prompt: 'Generate employee data',
        count: 10
      };

      const result1 = await openAIService.generateDemoData(request1);
      const result10 = await openAIService.generateDemoData(request10);

      expect(result1.data).toHaveLength(1);
      expect(result10.data).toHaveLength(10);
    });

    it('should include proper metadata in response', async () => {
      const request: DemoDataRequest = {
        prompt: 'Test prompt',
        count: 1
      };

      const result = await openAIService.generateDemoData(request);

      expect(result.metadata).toMatchObject({
        prompt: 'Test prompt',
        count: 1,
        generatedAt: expect.any(String),
        model: expect.stringContaining('demo-mode')
      });
      // modelVersion should be present in demo or configured modes
      expect(typeof result.metadata.modelVersion).toBe('string');

      // Verify generatedAt is a valid ISO string
      expect(() => new Date(result.metadata.generatedAt)).not.toThrow();
    });
  });

  describe('isConfiguredProperly', () => {
    it('should return false when not configured', () => {
      openAIService = new OpenAIService();
      expect(openAIService.isConfiguredProperly()).toBe(false);
    });

    it('should return true when properly configured', () => {
      process.env.AZURE_OPENAI_API_KEY = 'real-key';
      process.env.AZURE_OPENAI_ENDPOINT = 'https://real-endpoint.openai.azure.com/';
      process.env.AZURE_OPENAI_DEPLOYMENT_NAME = 'real-deployment';
      
      openAIService = new OpenAIService();
      expect(openAIService.isConfiguredProperly()).toBe(true);
    });
  });

  describe('Mock data patterns', () => {
    beforeEach(() => {
      openAIService = new OpenAIService();
    });

    it('should generate consistent employee data structure', async () => {
      const result = await openAIService.generateDemoData({
        prompt: 'employee staff workers',
        count: 5
      });

      // All employee records should have the same structure
      const expectedFields = ['id', 'name', 'department', 'title', 'salary', 'email', 'startDate'];
      result.data.forEach(item => {
        expectedFields.forEach(field => {
          expect(item).toHaveProperty(field);
        });
      });

      // Check that emails are properly formatted
      result.data.forEach(item => {
        expect(item.email).toMatch(/^[^@]+@company\.com$/);
      });

      // Check that salaries are numbers
      result.data.forEach(item => {
        expect(typeof item.salary).toBe('number');
        expect(item.salary).toBeGreaterThan(0);
      });
    });

    it('should generate consistent product data structure', async () => {
      const result = await openAIService.generateDemoData({
        prompt: 'products items ecommerce',
        count: 3
      });

      const expectedFields = ['id', 'name', 'category', 'price', 'inStock', 'rating', 'description'];
      result.data.forEach(item => {
        expectedFields.forEach(field => {
          expect(item).toHaveProperty(field);
        });
      });

      // Check that prices are numbers
      result.data.forEach(item => {
        expect(typeof item.price).toBe('number');
        expect(item.price).toBeGreaterThan(0);
      });

      // Check that ratings are reasonable
      result.data.forEach(item => {
        expect(item.rating).toBeGreaterThanOrEqual(0);
        expect(item.rating).toBeLessThanOrEqual(5);
      });
    });
  });
});