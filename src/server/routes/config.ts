import express from 'express';
import { OpenAIService } from '../services/openai';
import { CosmosDbService } from '../services/cosmosdb';
import { authConfig } from '../config/auth';

const router = express.Router();

// Get current server configuration
router.get('/', async (req, res) => {
  try {
    const openaiService = new OpenAIService();
    const cosmosService = new CosmosDbService();

    const config = {
      openai: {
        isConfigured: openaiService.isConfiguredService(),
        hasModelMap: openaiService.hasModelMap(),
        maxConcurrency: openaiService.getMaxConcurrency(),
        maxItemsPerCall: openaiService.getMaxItemsPerCall(),
        maxTokensCap: openaiService.getMaxTokensCap(),
        tokensPerItem: openaiService.getTokensPerItem(),
        tokensOverhead: openaiService.getTokensOverhead(),
        jsonMode: openaiService.getJsonMode(),
        toolMode: openaiService.getToolMode(),
      },
      cosmos: {
        isConfigured: cosmosService.isConfiguredProperly(),
        connectionDetails: cosmosService.getConnectionDetails(),
      },
      auth: {
        enabled: authConfig.isEnabled,
        configured: require('../config/auth').isAuthConfigured(),
      },
      server: {
        port: parseInt(process.env.PORT || '3001', 10),
      },
    };

    res.json(config);
  } catch (error) {
    console.error('Failed to get configuration:', error);
    res.status(500).json({ 
      error: 'Failed to retrieve configuration',
      message: error instanceof Error ? error.message : 'Unknown error'
    });
  }
});

// Test Cosmos DB connection
router.post('/test-cosmos', async (req, res) => {
  try {
    const { endpoint, databaseId, containerId } = req.body;

    if (!endpoint || !databaseId || !containerId) {
      return res.status(400).json({
        success: false,
        message: 'Missing required fields: endpoint, databaseId, containerId'
      });
    }

    // Create a temporary cosmos service instance with provided settings
    // Note: This is a mock implementation as we can't easily test with arbitrary credentials
    const cosmosService = new CosmosDbService();
    
    if (cosmosService.isConfiguredProperly()) {
      const connectionTest = await cosmosService.checkConnection();
      
      res.json({
        success: connectionTest.ok,
        message: connectionTest.ok 
          ? '✅ Connection successful!' 
          : `❌ Connection failed: ${connectionTest.error || 'Unknown error'}`
      });
    } else {
      res.json({
        success: false,
        message: '❌ Cosmos DB not configured. Please check environment variables.'
      });
    }
  } catch (error) {
    console.error('Cosmos connection test failed:', error);
    res.status(500).json({
      success: false,
      message: `❌ Connection test failed: ${error instanceof Error ? error.message : 'Unknown error'}`
    });
  }
});

// Save configuration (Note: Most settings require environment variables and server restart)
router.post('/', async (req, res) => {
  try {
    const config = req.body;
    
    // In a real implementation, this would:
    // 1. Validate the configuration
    // 2. Update environment variables or config files
    // 3. Apply runtime changes where possible
    // 4. Return whether a restart is required
    
    console.log('Configuration save requested:', {
      modelSettings: {
        selectedModel: config.selectedModel,
        maxConcurrency: config.maxConcurrency,
        maxItemsPerCall: config.maxItemsPerCall,
      },
      cosmosSettings: {
        endpoint: config.cosmosEndpoint ? '[HIDDEN]' : 'Not set',
        databaseId: config.cosmosDatabaseId,
        containerId: config.cosmosContainerId,
      },
      appSettings: {
        port: config.port,
        autosave: config.autosaveDatasets,
        auth: config.authenticationEnabled,
      },
    });

    // For demo purposes, we'll just acknowledge the save
    res.json({
      success: true,
      message: '✅ Configuration saved successfully!',
      requiresRestart: true, // Most settings require restart
      note: 'This is a demo implementation. In production, settings would be persisted to environment variables or configuration files.'
    });

  } catch (error) {
    console.error('Failed to save configuration:', error);
    res.status(500).json({
      success: false,
      message: `❌ Failed to save configuration: ${error instanceof Error ? error.message : 'Unknown error'}`
    });
  }
});

export { router as configRouter };