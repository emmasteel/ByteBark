import { AuthStatus, DemoDataResponse, Dataset } from '../types';

class ApiService {
  private async fetchApi(endpoint: string, options: RequestInit = {}) {
    const response = await fetch(endpoint, {
      headers: {
        'Content-Type': 'application/json',
        ...options.headers,
      },
      ...options,
    });

    if (!response.ok) {
      const error = await response.text();
      throw new Error(error || `HTTP error! status: ${response.status}`);
    }

    return response.json();
  }

  async checkHealth() {
    return this.fetchApi('/api/health');
  }

  async getAuthStatus(): Promise<AuthStatus> {
    return this.fetchApi('/auth/status');
  }

  async logout() {
    return this.fetchApi('/auth/logout', { method: 'POST' });
  }

  async generateDemoData(prompt: string, count: number): Promise<DemoDataResponse> {
    return this.fetchApi('/api/demo-data/generate', {
      method: 'POST',
      body: JSON.stringify({ prompt, count }),
    });
  }

  async exportData(data: any[], metadata: any, format: string) {
    return this.fetchApi('/api/demo-data/export', {
      method: 'POST',
      body: JSON.stringify({ data, metadata, format }),
    });
  }

  async saveToCosmosDb(data: any[], metadata: any) {
    return this.fetchApi('/api/demo-data/save', {
      method: 'POST',
      body: JSON.stringify({ data, metadata }),
    });
  }

  async getDatasets(limit?: number): Promise<{ datasets: Dataset[]; total: number }> {
    const url = limit ? `/api/demo-data/datasets?limit=${limit}` : '/api/demo-data/datasets';
    return this.fetchApi(url);
  }

  async getDataset(id: string): Promise<Dataset> {
    return this.fetchApi(`/api/demo-data/datasets/${id}`);
  }
}

export const apiService = new ApiService();