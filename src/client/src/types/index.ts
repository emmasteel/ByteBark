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