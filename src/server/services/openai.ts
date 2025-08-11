import { AzureOpenAI } from 'openai';

export interface DemoDataRequest {
  prompt: string;
  count: number;
}

export interface DemoDataResponse {
  data: any[];
  metadata: {
    prompt: string;
    count: number;
    generatedAt: string;
    model: string;
  };
}

export class OpenAIService {
  private client: AzureOpenAI;
  private deploymentName: string;

  constructor() {
    const endpoint = process.env.AZURE_OPENAI_ENDPOINT;
    const apiKey = process.env.AZURE_OPENAI_API_KEY;
    const deploymentName = process.env.AZURE_OPENAI_DEPLOYMENT_NAME;
    const apiVersion = process.env.AZURE_OPENAI_API_VERSION || '2024-02-01';

    if (!endpoint || !apiKey || !deploymentName) {
      throw new Error('Missing required Azure OpenAI configuration. Please check your environment variables.');
    }

    this.client = new AzureOpenAI({
      endpoint,
      apiKey,
      apiVersion,
    });
    this.deploymentName = deploymentName;
  }

  async generateDemoData(request: DemoDataRequest): Promise<DemoDataResponse> {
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
          model: this.deploymentName
        }
      };
    } catch (error) {
      console.error('Error generating demo data:', error);
      throw new Error(`Failed to generate demo data: ${error instanceof Error ? error.message : 'Unknown error'}`);
    }
  }
}