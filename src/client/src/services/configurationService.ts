import { ServerConfigResponse, ConfigurationState } from '../types';

const API_BASE = '/api';

export class ConfigurationService {
  
  /**
   * Fetch current server configuration
   */
  static async getServerConfig(): Promise<ServerConfigResponse> {
    const response = await fetch(`${API_BASE}/config`);
    if (!response.ok) {
      throw new Error(`Failed to fetch configuration: ${response.statusText}`);
    }
    return response.json();
  }

  /**
   * Test Cosmos DB connection
   */
  static async testCosmosConnection(endpoint: string, databaseId: string, containerId: string): Promise<{success: boolean; message: string}> {
    const response = await fetch(`${API_BASE}/config/test-cosmos`, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
      },
      body: JSON.stringify({ endpoint, databaseId, containerId }),
    });
    
    if (!response.ok) {
      throw new Error(`Failed to test Cosmos connection: ${response.statusText}`);
    }
    
    return response.json();
  }

  /**
   * Save configuration (Note: This would typically require server restart for many settings)
   */
  static async saveConfiguration(config: Partial<ConfigurationState>): Promise<{success: boolean; message: string; requiresRestart?: boolean}> {
    const response = await fetch(`${API_BASE}/config`, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
      },
      body: JSON.stringify(config),
    });
    
    if (!response.ok) {
      throw new Error(`Failed to save configuration: ${response.statusText}`);
    }
    
    return response.json();
  }

  /**
   * Get server health and status information for the fun stats section
   */
  static async getServerStatus(): Promise<{
    status: string;
    uptime: number;
    memory: { used: number; total: number };
    timestamp: string;
    nodeVersion: string;
  }> {
    const response = await fetch(`${API_BASE}/health`);
    if (!response.ok) {
      throw new Error(`Failed to fetch server status: ${response.statusText}`);
    }
    return response.json();
  }
}