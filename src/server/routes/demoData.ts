import { Router, Request, Response } from 'express';
import { OpenAIService, DemoDataRequest } from '../services/openai';
import { FormatConverter, ExportFormat } from '../services/formatConverter';
import { CosmosDbService } from '../services/cosmosdb';

export const demoDataRouter = Router();
const openAIService = new OpenAIService();
const cosmosDbService = new CosmosDbService();

// POST /api/demo-data/generate
demoDataRouter.post('/generate', async (req: Request, res: Response) => {
  try {
    const { prompt, count, saveToCosmosDb }: DemoDataRequest = req.body;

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
    
    let savedDatasetId: string | null = null;
    let cosmosDbDetails = null;

    // Save to Cosmos DB if requested and configured
    if (saveToCosmosDb) {
      if (cosmosDbService.isConfiguredProperly()) {
        try {
          savedDatasetId = await cosmosDbService.saveDataset(result.data, result.metadata);
          cosmosDbDetails = cosmosDbService.getConnectionDetails();
        } catch (saveError) {
          console.error('Failed to save to Cosmos DB:', saveError);
          // Don't fail the entire request if saving fails
          return res.json({
            success: true,
            ...result,
            saveError: 'Failed to save dataset to Cosmos DB. The data generation was successful, but saving failed.'
          });
        }
      } else {
        return res.json({
          success: true,
          ...result,
          saveError: 'Cosmos DB is not configured. Please check your environment variables to enable data saving.'
        });
      }
    }
    
    const response: any = {
      success: true,
      ...result
    };

    if (savedDatasetId) {
      response.savedDatasetId = savedDatasetId;
      response.cosmosDbDetails = cosmosDbDetails;
      response.message = `Dataset generated and saved successfully with ID: ${savedDatasetId}`;
    }

    res.json(response);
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
    const isCosmosConfigured = cosmosDbService.isConfiguredProperly();
    
    if (isConfigured) {
      res.json({
        status: 'healthy',
        service: 'demo-data',
        mode: 'Azure OpenAI',
        cosmosDb: isCosmosConfigured ? 'configured' : 'not-configured',
        timestamp: new Date().toISOString()
      });
    } else {
      res.json({
        status: 'demo-mode',
        service: 'demo-data',
        mode: 'Mock data generation (Azure OpenAI not configured)',
        message: 'Configure Azure OpenAI environment variables for AI-powered generation',
        cosmosDb: isCosmosConfigured ? 'configured' : 'not-configured',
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

// POST /api/demo-data/export
demoDataRouter.post('/export', async (req: Request, res: Response) => {
  try {
    const { data, metadata, format } = req.body as {
      data: any[];
      metadata: any;
      format: ExportFormat;
    };

    // Validation
    if (!Array.isArray(data)) {
      return res.status(400).json({
        error: 'Validation Error',
        message: 'Data is required and must be an array'
      });
    }

    if (!metadata || typeof metadata !== 'object') {
      return res.status(400).json({
        error: 'Validation Error',
        message: 'Metadata is required and must be an object'
      });
    }

    const validFormats: ExportFormat[] = ['json', 'csv', 'xml', 'fixed-width'];
    if (!format || !validFormats.includes(format)) {
      return res.status(400).json({
        error: 'Validation Error',
        message: `Format is required and must be one of: ${validFormats.join(', ')}`
      });
    }

    // Convert data to the requested format
    const exportData = { data, metadata };
    const convertedData = FormatConverter.convert(exportData, format);
    
    // Generate filename
    const timestamp = new Date().toISOString().replace(/[:.]/g, '-');
    const filename = `bytebark-demo-data-${timestamp}.${FormatConverter.getFileExtension(format)}`;
    
    // Set appropriate headers for file download
    res.setHeader('Content-Type', FormatConverter.getMimeType(format));
    res.setHeader('Content-Disposition', `attachment; filename="${filename}"`);
    res.setHeader('Content-Length', Buffer.byteLength(convertedData, 'utf8'));
    
    res.send(convertedData);
  } catch (error) {
    console.error('Export error:', error);
    res.status(500).json({
      error: 'Internal Server Error',
      message: 'Failed to export data. Please try again.'
    });
  }
});

// POST /api/demo-data/save
demoDataRouter.post('/save', async (req: Request, res: Response) => {
  try {
    const { data, metadata } = req.body;


    if (!Array.isArray(data) || data.length === 0) {

    if (!data || !Array.isArray(data) || data.length === 0) {

      return res.status(400).json({
        error: 'Validation Error',
        message: 'Data is required and must be a non-empty array'
      });
    }

    if (!metadata || typeof metadata !== 'object') {
      return res.status(400).json({
        error: 'Validation Error',
        message: 'Metadata is required and must be an object'
      });
    }

    if (!cosmosDbService.isConfiguredProperly()) {
      return res.status(503).json({
        error: 'Service Unavailable',
        message: 'Cosmos DB is not configured. Please check your environment variables.'
      });
    }

    const savedDatasetId = await cosmosDbService.saveDataset(data, metadata);
    const cosmosDbDetails = cosmosDbService.getConnectionDetails();

    res.json({
      success: true,
      savedDatasetId,
      cosmosDbDetails,
      message: `Dataset saved successfully with ID: ${savedDatasetId}`
    });
  } catch (error) {
    console.error('Dataset save error:', error);
    res.status(500).json({
      error: 'Internal Server Error',
      message: 'Failed to save dataset. Please try again.'
    });
  }
});

// GET /api/demo-data/datasets
demoDataRouter.get('/datasets', async (req: Request, res: Response) => {
  try {
    if (!cosmosDbService.isConfiguredProperly()) {
      return res.status(503).json({
        error: 'Service Unavailable',
        message: 'Cosmos DB is not configured. Please check your environment variables.'
      });
    }

    const limit = parseInt(req.query.limit as string) || 50;
    if (limit < 1 || limit > 100) {
      return res.status(400).json({
        error: 'Validation Error',
        message: 'Limit must be between 1 and 100'
      });
    }

    const datasets = await cosmosDbService.listDatasets(limit);
    
    res.json({
      success: true,
      datasets: datasets.map(dataset => ({
        id: dataset.id,
        metadata: dataset.metadata,
        dataCount: dataset.data.length
      })),
      cosmosDbDetails: cosmosDbService.getConnectionDetails(),
      total: datasets.length
    });
  } catch (error) {
    console.error('Datasets list error:', error);
    res.status(500).json({
      error: 'Internal Server Error',
      message: 'Failed to retrieve datasets. Please try again.'
    });
  }
});

// GET /api/demo-data/datasets/:id
demoDataRouter.get('/datasets/:id', async (req: Request, res: Response) => {
  try {
    const { id } = req.params;

    if (!id || typeof id !== 'string') {
      return res.status(400).json({
        error: 'Validation Error',
        message: 'Dataset ID is required'
      });
    }

    if (!cosmosDbService.isConfiguredProperly()) {
      return res.status(503).json({
        error: 'Service Unavailable',
        message: 'Cosmos DB is not configured. Please check your environment variables.'
      });
    }

    const dataset = await cosmosDbService.getDataset(id);
    
    if (!dataset) {
      return res.status(404).json({
        error: 'Not Found',
        message: `Dataset with ID ${id} not found`
      });
    }

    res.json({
      success: true,
      dataset,
      cosmosDbDetails: cosmosDbService.getConnectionDetails()
    });
  } catch (error) {
    console.error('Dataset retrieve error:', error);
    res.status(500).json({
      error: 'Internal Server Error',
      message: 'Failed to retrieve dataset. Please try again.'
    });
  }
});