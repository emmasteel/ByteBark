import { Router, Request, Response } from 'express';
import { OpenAIService, DemoDataRequest } from '../services/openai';

export const demoDataRouter = Router();
const openAIService = new OpenAIService();

// POST /api/demo-data/generate
demoDataRouter.post('/generate', async (req: Request, res: Response) => {
  try {
    const { prompt, count }: DemoDataRequest = req.body;

    // Validation
    if (!prompt || typeof prompt !== 'string' || prompt.trim().length === 0) {
      return res.status(400).json({
        error: 'Validation Error',
        message: 'Prompt is required and must be a non-empty string'
      });
    }

    if (!count || typeof count !== 'number' || count < 1 || count > 100) {
      return res.status(400).json({
        error: 'Validation Error',
        message: 'Count is required and must be a number between 1 and 100'
      });
    }

    // Generate demo data
    const result = await openAIService.generateDemoData({ prompt, count });
    
    res.json({
      success: true,
      ...result
    });
  } catch (error) {
    console.error('Demo data generation error:', error);
    
    if (error instanceof Error) {
      if (error.message.includes('Missing required Azure OpenAI configuration')) {
        return res.status(500).json({
          error: 'Configuration Error',
          message: 'Azure OpenAI service is not properly configured. Please check your environment variables.'
        });
      }
    }

    res.status(500).json({
      error: 'Internal Server Error',
      message: 'Failed to generate demo data. Please try again.'
    });
  }
});

// GET /api/demo-data/health
demoDataRouter.get('/health', (req: Request, res: Response) => {
  try {
    const isConfigured = openAIService.isConfiguredProperly();
    
    if (isConfigured) {
      res.json({
        status: 'healthy',
        service: 'demo-data',
        mode: 'Azure OpenAI',
        timestamp: new Date().toISOString()
      });
    } else {
      res.json({
        status: 'demo-mode',
        service: 'demo-data',
        mode: 'Mock data generation (Azure OpenAI not configured)',
        message: 'Configure Azure OpenAI environment variables for AI-powered generation',
        timestamp: new Date().toISOString()
      });
    }
  } catch (error) {
    res.status(503).json({
      status: 'unhealthy',
      message: 'Service unavailable',
      timestamp: new Date().toISOString()
    });
  }
});