import { DemoDataRequest, DemoDataResponse, ApiError } from '../types/api';

const API_BASE_URL = process.env.REACT_APP_API_BASE_URL || '';

class ApiService {
  private async request<T>(
    endpoint: string, 
    options: RequestInit = {}
  ): Promise<T> {
    const url = `${API_BASE_URL}${endpoint}`;
    
    const response = await fetch(url, {
      headers: {
        'Content-Type': 'application/json',
        ...options.headers,
      },
      ...options,
    });

    const data = await response.json();

    if (!response.ok) {
      throw new Error(data.message || `HTTP error! status: ${response.status}`);
    }

    return data;
  }

  async generateDemoData(request: DemoDataRequest): Promise<DemoDataResponse> {
    return this.request<DemoDataResponse>('/api/demo-data/generate', {
      method: 'POST',
      body: JSON.stringify(request),
    });
  }

  async checkHealth(): Promise<{ status: string; timestamp: string }> {
    return this.request<{ status: string; timestamp: string }>('/api/health');
  }

  async checkDemoDataHealth(): Promise<{ status: string; service: string; timestamp: string }> {
    return this.request<{ status: string; service: string; timestamp: string }>('/api/demo-data/health');
  }
}

export const apiService = new ApiService();