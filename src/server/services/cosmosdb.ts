import { CosmosClient, Database, Container } from '@azure/cosmos';
import { setLogLevel } from '@azure/logger';
import { randomUUID } from 'crypto';          // ← add

export interface SavedDataset {
  id: string;
  data: any[];
  metadata: {
    prompt: string;
    count: number;
    generatedAt: string;
    model: string;
  modelVersion: string;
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

    // Optional: enable Azure SDK client logging when AZURE_LOG_LEVEL is provided (info/verbose)
    if (process.env.AZURE_LOG_LEVEL) {
      setLogLevel(process.env.AZURE_LOG_LEVEL as any);
    }

    // Light validation of endpoint/key shapes (without leaking secrets)
    const endpointOk = /^https:\/\/[^\s]+\.documents\.azure\.com(?::443)?\/?.*$/i.test(this.endpoint);
    const keyLooksBase64 = (() => {
      try {
        // Cosmos keys are base64-encoded; this simply verifies decodability without logging the key
        Buffer.from(key, 'base64');
        return true;
      } catch {
        return false;
      }
    })();

    if (!endpointOk) {
      console.warn('⚠️  COSMOS_DB_ENDPOINT does not look like a valid SQL (Core) API endpoint (*.documents.azure.com). Check API type and endpoint.');
    }
    if (!keyLooksBase64) {
      console.warn('⚠️  COSMOS_DB_KEY does not decode as base64. Ensure you are using the account key, not a connection string or AAD token.');
    }

    if (this.isConfigured) {
      try {
        this.client = new CosmosClient({
          endpoint: this.endpoint,
          key: key
        });
        this.database = this.client.database(this.databaseId);
        this.container = this.database.container(this.containerId);
        const host = (() => {
          try { return new URL(this.endpoint).host; } catch { return this.endpoint; }
        })();
        console.log(`✅ Cosmos DB service initialized (host=${host}, db=${this.databaseId}, container=${this.containerId})`);
      } catch (error) {
        this.logCosmosError(error, 'initialize');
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
      this.logCosmosError(error, 'saveDataset');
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
      this.logCosmosError(error, 'getDataset');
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
      this.logCosmosError(error, 'listDatasets');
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

  /**
   * Optional connectivity check: fetches database account info to verify endpoint/key.
   */
  async checkConnection(): Promise<{ ok: boolean; info?: any; error?: string }>
  {
    if (!this.client) return { ok: false, error: 'Client not initialized' };
    try {
      const response = await this.client.getDatabaseAccount();
      // capture a minimal, type-safe subset
      const info = {
        consistencyPolicy: (response as any)?.consistencyPolicy,
        // headers include account region data and activity id
        headers: {
          activityId: (response as any)?.headers?.['x-ms-activity-id'],
          date: (response as any)?.headers?.['x-ms-date'] || (response as any)?.headers?.['date']
        }
      };
      return { ok: true, info };
    } catch (error) {
      this.logCosmosError(error, 'checkConnection');
      return { ok: false, error: error instanceof Error ? error.message : 'Unknown error' };
    }
  }

  /**
   * Centralized Cosmos error logger that prints HTTP code, substatus, activity id, x-ms-date,
   * and warns on potential clock skew.
   */
  private logCosmosError(error: any, where: string) {
    const code = error?.code || error?.statusCode || 'unknown';
    const substatus = error?.substatus || error?.headers?.['x-ms-substatus'] || 'unknown';
    const headers = error?.headers || {};
    const activityId = headers['x-ms-activity-id'];
    const serverDateStr = headers['x-ms-date'] || headers['date'];
    const serverDate = serverDateStr ? new Date(serverDateStr) : null;
    const now = new Date();
    const skewSec = serverDate ? Math.abs((serverDate.getTime() - now.getTime()) / 1000) : null;

    const summary = {
      where,
      code,
      substatus,
      activityId,
      serverDate: serverDateStr,
      skewSeconds: skewSec,
      message: error?.message,
    };
    console.error('❌ Cosmos DB error:', summary);

    if (skewSec !== null && skewSec > 120) {
      console.warn(`⚠️  Detected significant clock skew (~${Math.round(skewSec)}s). Ensure system time is synced (NTP).`);
    }
  }
}