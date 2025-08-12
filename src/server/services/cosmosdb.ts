import { CosmosClient, Database, Container } from '@azure/cosmos';
import { randomUUID } from 'crypto';          // ← add

export interface SavedDataset {
  id: string;
  data: any[];
  metadata: {
    prompt: string;
    count: number;
    generatedAt: string;
    model: string;
    savedAt: string;
  };
  partitionKey: string; // Used for efficient querying
}

export interface CosmosDbConnectionDetails {
  endpoint: string;
  databaseId: string;
  containerId: string;
  // Note: We don't expose the key for security reasons
}

export class CosmosDbService {
  private client: CosmosClient | null = null;
  private database: Database | null = null;
  private container: Container | null = null;
  private isConfigured: boolean;
  private endpoint: string;
  private databaseId: string;
  private containerId: string;

  /**
   * Make sure the database and container really exist.
   * Called lazily before every DB operation.
   */
  private async ensureContainer(): Promise<void> {
    if (!this.client) {
      // Cosmos DB not configured – nothing to do
      return;
    }

    // Create-if-missing (idempotent)
    const { database } = await this.client.databases.createIfNotExists({ id: this.databaseId });

    const { container } = await database.containers.createIfNotExists({
      id: this.containerId,
      partitionKey: { paths: ['/partitionKey'] }   // Hash is implicit
    });

    this.database  = database;
    this.container = container;
  }

  constructor() {
    this.endpoint = process.env.COSMOS_DB_ENDPOINT || '';
    const key = process.env.COSMOS_DB_KEY || '';
    this.databaseId = process.env.COSMOS_DB_DATABASE_ID || 'bytebark';
    this.containerId = process.env.COSMOS_DB_CONTAINER_ID || 'datasets';

    this.isConfigured = !!(this.endpoint && key && 
                          this.endpoint !== 'https://your-cosmosdb-account.documents.azure.com:443/' &&
                          key !== 'your_cosmos_db_primary_key_here');

    if (this.isConfigured) {
      try {
        this.client = new CosmosClient({
          endpoint: this.endpoint,
          key: key
        });
        this.database = this.client.database(this.databaseId);
        this.container = this.database.container(this.containerId);
        console.log('✅ Cosmos DB service initialized successfully');
      } catch (error) {
        console.error('❌ Error initializing Cosmos DB service:', error);
        this.isConfigured = false;
      }
    } else {
      console.warn('⚠️  Cosmos DB not configured. Dataset saving disabled.');
    }
  }

  async saveDataset(data: any[], metadata: any): Promise<string> {
    if (!this.isConfigured) {
      throw new Error('Cosmos DB is not configured. Please check your environment variables.');
    }

    await this.ensureContainer();   // guarantees DB & container

    try {
      const datasetId = `dataset_${Date.now()}_${randomUUID().slice(0, 8)}`; // 8-char uuid fragment
      const partitionKey = this.formatPartitionKey(metadata.prompt);

      const dataset: SavedDataset = {
        id: datasetId,
        data,
        metadata: {
          ...metadata,
          savedAt: new Date().toISOString()
        },
        partitionKey
      };

      if (!this.container) {
        throw new Error('Cosmos DB container is not initialized.');
      }
      const { resource } = await this.container.items.create(dataset);
      if (!resource) throw new Error('Failed to save dataset to Cosmos DB');

      console.log(`📊 Dataset saved successfully with ID: ${datasetId}`);
      return datasetId;
    } catch (error) {
      console.error('Error saving dataset to Cosmos DB:', error);
      throw new Error(`Failed to save dataset: ${error instanceof Error ? error.message : 'Unknown error'}`);
    }
  }

  async getDataset(datasetId: string): Promise<SavedDataset | null> {
    if (!this.isConfigured) {
      throw new Error('Cosmos DB is not configured. Please check your environment variables.');
    }

    await this.ensureContainer();

    try {
      if (!this.container) {
        throw new Error('Cosmos DB container is not initialized.');
      }
      
      // Use cross-partition query to find the dataset by ID since we don't know the partition key
      const querySpec = {
        query: 'SELECT * FROM c WHERE c.id = @id',
        parameters: [
          { name: '@id', value: datasetId }
        ]
      };
      
      const { resources } = await this.container.items.query<SavedDataset>(querySpec).fetchAll();
      return resources.length > 0 ? resources[0] : null;
    } catch (error) {
      if (error instanceof Error && error.message.includes('NotFound')) return null;
      console.error('Error retrieving dataset from Cosmos DB:', error);
      throw new Error(`Failed to retrieve dataset: ${error instanceof Error ? error.message : 'Unknown error'}`);
    }
  }

  async listDatasets(limit: number = 50): Promise<SavedDataset[]> {
    if (!this.isConfigured) {
      throw new Error('Cosmos DB is not configured. Please check your environment variables.');
    }

    await this.ensureContainer();

    try {
      const querySpec = {
        query: 'SELECT * FROM c ORDER BY c.metadata.savedAt DESC OFFSET 0 LIMIT @limit',
        parameters: [
          { name: '@limit', value: limit }
        ]
      };

      if (!this.container) {
        throw new Error('Cosmos DB container is not initialized.');
      }
      const { resources } = await this.container.items.query<SavedDataset>(querySpec).fetchAll();
      return resources;
    } catch (error) {
      console.error('Error listing datasets from Cosmos DB:', error);
      throw new Error(`Failed to list datasets: ${error instanceof Error ? error.message : 'Unknown error'}`);
    }
  }

  getConnectionDetails(): CosmosDbConnectionDetails | null {
    if (!this.isConfigured) {
      return null;
    }

    return {
      endpoint: this.endpoint,
      databaseId: this.databaseId,
      containerId: this.containerId
    };
  }

  isConfiguredProperly(): boolean {
    return this.isConfigured;
  }

  private formatPartitionKey(prompt: string): string {
    // Create a partition key based on the first few words of the prompt
    // This helps with efficient querying and load distribution
    const words = prompt.toLowerCase().replace(/[^a-z0-9\s]/g, '').split(/\s+/).slice(0, 3);
    return words.join('_') || 'general';
  }
}