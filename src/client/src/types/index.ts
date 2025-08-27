export interface User {
  name: string;
  email: string;
}

export interface AuthStatus {
  isEnabled: boolean;
  isAuthenticated: boolean;
  user?: User;
}

export interface DemoDataMetadata {
  prompt: string;
  count: number;
  generatedAt: string;
  source: string;
  model?: string;
  modelVersion?: string;
}

export interface DemoDataResponse {
  data: any[];
  metadata: DemoDataMetadata;
}

export interface Dataset {
  id: string;
  prompt: string;
  count: number;
  createdAt: string;
  data: any[];
}

export interface ExportFormat {
  id: 'json' | 'csv' | 'xml' | 'fixed-width';
  label: string;
}

export type LoadingState = 'idle' | 'loading' | 'success' | 'error';

export interface AppError {
  message: string;
  type?: 'general' | 'export' | 'dataset';
}

// Logical model options exposed in the UI and sent to the server
export type LogicalModel = 'auto' | 'gpt-4o' | 'gpt-4o-mini' | 'o3-mini' | 'gpt-5';

// Configuration interfaces for the modernized config page
export interface ConfigurationState {
  // Model & AI Settings
  selectedModel: LogicalModel;
  maxConcurrency: number;
  maxItemsPerCall: number;
  maxTokensCap: number;
  tokensPerItem: number;
  tokensOverhead: number;
  jsonMode: boolean;
  toolMode: boolean;
  
  // Cosmos DB Settings
  cosmosEndpoint: string;
  cosmosDatabaseId: string;
  cosmosContainerId: string;
  
  // Application Settings
  autosaveDatasets: boolean;
  port: number;
  
  // Authentication Settings
  authenticationEnabled: boolean;
  
  // UI State
  hasUnsavedChanges: boolean;
  isSaving: boolean;
}

export interface ServerConfigResponse {
  openai: {
    isConfigured: boolean;
    hasModelMap: boolean;
    maxConcurrency: number;
    maxItemsPerCall: number;
    maxTokensCap: number;
    tokensPerItem: number;
    tokensOverhead: number;
    jsonMode: boolean;
    toolMode: boolean;
  };
  cosmos: {
    isConfigured: boolean;
    connectionDetails?: {
      endpoint: string;
      databaseId: string;
      containerId: string;
    };
  };
  auth: {
    enabled: boolean;
    configured: boolean;
  };
  server: {
    port: number;
  };
}