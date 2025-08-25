import { AzureOpenAI } from 'openai';

export interface DemoDataRequest {
  prompt: string;
  count: number;
  saveToCosmosDb?: boolean;
}

export interface DemoDataResponse {
  data: any[];
  metadata: {
    prompt: string;
    count: number;
    generatedAt: string;
  model: string;
  modelVersion: string;
  };
}

export class OpenAIService {
  private client: AzureOpenAI | null = null;
  private deploymentName: string;
  private isConfigured: boolean;
  private apiVersion?: string;

  constructor() {
    const endpoint = process.env.AZURE_OPENAI_ENDPOINT;
    const apiKey = process.env.AZURE_OPENAI_API_KEY;
    const deploymentName = process.env.AZURE_OPENAI_DEPLOYMENT_NAME;
  const apiVersion = process.env.AZURE_OPENAI_API_VERSION || '2024-02-01';

    this.isConfigured = !!(endpoint && apiKey && deploymentName && 
                          endpoint !== 'https://placeholder.openai.azure.com/' &&
                          apiKey !== 'placeholder_key' &&
                          deploymentName !== 'placeholder_deployment');

    if (this.isConfigured) {
      this.client = new AzureOpenAI({
        endpoint,
        apiKey,
        apiVersion,
      });
      this.deploymentName = deploymentName!;
  // Store API version to surface as model version metadata
  this.apiVersion = apiVersion;
    } else {
      this.deploymentName = 'not-configured';
      console.warn('⚠️  Azure OpenAI not configured. Using demo mode.');
    }
  }

  async generateDemoData(request: DemoDataRequest): Promise<DemoDataResponse> {
    if (!this.isConfigured || !this.client) {
      // Return mock data for demo purposes when not configured
      return this.generateMockData(request);
    }

    try {
      // Create a structured prompt for generating demo data
      const systemPrompt = `You are a helpful assistant that generates realistic demo data in JSON format. 
      Generate exactly ${request.count} items based on the user's prompt. 
      Return ONLY a valid JSON array of objects, no additional text or formatting.
      Each object should have relevant fields based on the prompt context.`;

      const userPrompt = `Generate ${request.count} realistic demo data items for: ${request.prompt}`;

      const response = await this.client.chat.completions.create({
        model: this.deploymentName,
        messages: [
          { role: 'system', content: systemPrompt },
          { role: 'user', content: userPrompt }
        ],
        max_tokens: 2000,
        temperature: 0.7,
      });

      const content = response.choices[0]?.message?.content;
      if (!content) {
        throw new Error('No content received from OpenAI API');
      }

      // Try to parse the JSON response
      let parsedData;
      try {
        parsedData = JSON.parse(content);
      } catch (parseError) {
        // If direct parsing fails, try to extract JSON from the response
        const jsonMatch = content.match(/\[[\s\S]*\]/);
        if (jsonMatch) {
          parsedData = JSON.parse(jsonMatch[0]);
        } else {
          throw new Error('Unable to parse JSON from OpenAI response');
        }
      }

      // Ensure we have an array
      const dataArray = Array.isArray(parsedData) ? parsedData : [parsedData];

      return {
        data: dataArray,
        metadata: {
          prompt: request.prompt,
          count: request.count,
          generatedAt: new Date().toISOString(),
          model: this.deploymentName,
          modelVersion: this.apiVersion || 'unknown'
        }
      };
    } catch (error) {
      console.error('Error generating demo data:', error);
      throw new Error(`Failed to generate demo data: ${error instanceof Error ? error.message : 'Unknown error'}`);
    }
  }

  private generateMockData(request: DemoDataRequest): DemoDataResponse {
    // Generate mock data based on common patterns in the prompt
    const prompt = request.prompt.toLowerCase();
    let mockData: any[] = [];

    if (prompt.includes('employee') || prompt.includes('staff') || prompt.includes('worker')) {
      // Employee data
      const names = ['John Smith', 'Sarah Johnson', 'Mike Davis', 'Lisa Chen', 'David Wilson'];
      const departments = ['Engineering', 'Marketing', 'Sales', 'HR', 'Finance'];
      const titles = ['Manager', 'Senior Developer', 'Analyst', 'Coordinator', 'Specialist'];
      
      for (let i = 0; i < request.count; i++) {
        mockData.push({
          id: i + 1,
          name: names[i % names.length],
          department: departments[i % departments.length],
          title: titles[i % titles.length],
          salary: 45000 + (i * 5000),
          email: `${names[i % names.length].toLowerCase().replace(' ', '.')}@company.com`,
          startDate: new Date(2020 + (i % 4), i % 12, 1 + (i % 28)).toISOString().split('T')[0]
        });
      }
    } else if (prompt.includes('product') || prompt.includes('item') || prompt.includes('ecommerce')) {
      // Product data
      const products = ['Laptop', 'Smartphone', 'Tablet', 'Headphones', 'Monitor'];
      const brands = ['TechCorp', 'InnoDevice', 'SmartGadget', 'ElectroMax', 'DigitalPro'];
      const categories = ['Electronics', 'Computing', 'Mobile', 'Audio', 'Accessories'];
      
      for (let i = 0; i < request.count; i++) {
        mockData.push({
          id: i + 1,
          name: `${brands[i % brands.length]} ${products[i % products.length]}`,
          category: categories[i % categories.length],
          price: 199 + (i * 150),
          inStock: i % 3 !== 0,
          rating: 3.5 + (i % 3) * 0.5,
          description: `High-quality ${products[i % products.length].toLowerCase()} from ${brands[i % brands.length]}`
        });
      }
    } else {
      // Generic data
      for (let i = 0; i < request.count; i++) {
        mockData.push({
          id: i + 1,
          title: `Sample Item ${i + 1}`,
          description: `This is a demo data item generated for: ${request.prompt}`,
          value: Math.floor(Math.random() * 1000) + 1,
          created: new Date(Date.now() - Math.random() * 365 * 24 * 60 * 60 * 1000).toISOString(),
          active: i % 2 === 0
        });
      }
    }

    return {
      data: mockData,
      metadata: {
        prompt: request.prompt,
        count: request.count,
        generatedAt: new Date().toISOString(),
  model: 'demo-mode (configure Azure OpenAI for real AI generation)',
  modelVersion: 'demo'
      }
    };
  }

  isConfiguredProperly(): boolean {
    return this.isConfigured;
  }
}