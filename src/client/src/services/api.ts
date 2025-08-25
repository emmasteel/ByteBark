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

  async generateDemoData(prompt: string, count: number, model?: string): Promise<DemoDataResponse> {
    return this.fetchApi('/api/demo-data/generate', {
      method: 'POST',
      body: JSON.stringify({ prompt, count, model }),
    });
  }

  async exportData(data: any[], metadata: any, format: string) {
    const response = await fetch('/api/demo-data/export', {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
      },
      body: JSON.stringify({ data, metadata, format }),
    });

    if (!response.ok) {
      const error = await response.text();
      throw new Error(error || `HTTP error! status: ${response.status}`);
    }

    // Get filename from Content-Disposition header
    const contentDisposition = response.headers.get('Content-Disposition');
    let filename = `bytebark-demo-data.${format === 'fixed-width' ? 'txt' : format}`;
    
    if (contentDisposition) {
      const filenameMatch = contentDisposition.match(/filename="([^"]+)"/);
      if (filenameMatch) {
        filename = filenameMatch[1];
      }
    }

    // Get MIME type from response
    const mimeType = response.headers.get('Content-Type') || 'text/plain';
    
    // Get the raw content as text
    const content = await response.text();

    return {
      content,
      filename,
      mimeType
    };
  }

  async saveToCosmosDb(data: any[], metadata: any) {
    return this.fetchApi('/api/demo-data/save', {
      method: 'POST',
      body: JSON.stringify({ data, metadata }),
    });
  }

  async getDatasets(limit?: number): Promise<{ datasets: Dataset[]; total: number }> {
    // Server enforces 1..100; clamp on client to avoid needless 400s
    const clamped = typeof limit === 'number' ? Math.min(Math.max(limit, 1), 100) : undefined;
    const url = clamped ? `/api/demo-data/datasets?limit=${clamped}` : '/api/demo-data/datasets';
    return this.fetchApi(url);
  }

  async getDataset(id: string): Promise<Dataset> {
    const res = await this.fetchApi(`/api/demo-data/datasets/${id}`);
    return res.dataset;
  }
}

export const apiService = new ApiService();