import { AzureOpenAI } from 'openai';

export interface DemoDataRequest {
  prompt: string;
  count: number;
  saveToCosmosDb?: boolean;
  model?: string; // logical model name (e.g., 'gpt-4o', 'gpt-4o-mini', 'o3-mini', 'gpt-5')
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
  private modelMap: Record<string, string> = {};
  // Soft caps to keep responses parseable for larger counts
  private MAX_TOKENS_CAP = 6000; // safe upper bound across common Azure models
  private TOKENS_PER_ITEM_ESTIMATE = 60; // heuristic average per item
  private TOKENS_OVERHEAD = 120; // prompt/formatting overhead
  private MAX_ITEMS_PER_CALL = 100; // reliable batch size for LLMs
  private MAX_RETRIES_PER_BATCH = 3; // avoid infinite loops when LLM under-delivers
  private MAX_CONCURRENCY = 3; // parallel batches to speed up large requests
  private USE_JSON_MODE = true; // try JSON mode first if supported
  private USE_FUNCTION_TOOLS = true; // try function calling schema if supported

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

    // Performance/config tunables via env vars
    if (process.env.BYTEBARK_AI_MAX_TOKENS_CAP) {
      const v = parseInt(process.env.BYTEBARK_AI_MAX_TOKENS_CAP, 10);
      if (!Number.isNaN(v) && v > 1000) this.MAX_TOKENS_CAP = v;
    }
    if (process.env.BYTEBARK_AI_TOKENS_PER_ITEM) {
      const v = parseInt(process.env.BYTEBARK_AI_TOKENS_PER_ITEM, 10);
      if (!Number.isNaN(v) && v > 10) this.TOKENS_PER_ITEM_ESTIMATE = v;
    }
    if (process.env.BYTEBARK_AI_TOKENS_OVERHEAD) {
      const v = parseInt(process.env.BYTEBARK_AI_TOKENS_OVERHEAD, 10);
      if (!Number.isNaN(v) && v >= 0) this.TOKENS_OVERHEAD = v;
    }
    if (process.env.BYTEBARK_AI_MAX_ITEMS_PER_CALL) {
      const v = parseInt(process.env.BYTEBARK_AI_MAX_ITEMS_PER_CALL, 10);
      if (!Number.isNaN(v) && v >= 10) this.MAX_ITEMS_PER_CALL = v;
    }
    if (process.env.BYTEBARK_AI_MAX_RETRIES_PER_BATCH) {
      const v = parseInt(process.env.BYTEBARK_AI_MAX_RETRIES_PER_BATCH, 10);
      if (!Number.isNaN(v) && v >= 0) this.MAX_RETRIES_PER_BATCH = v;
    }
    if (process.env.BYTEBARK_AI_MAX_CONCURRENCY) {
      const v = parseInt(process.env.BYTEBARK_AI_MAX_CONCURRENCY, 10);
      if (!Number.isNaN(v) && v >= 1) this.MAX_CONCURRENCY = v;
    }
    if (process.env.BYTEBARK_AI_JSON_MODE) {
      this.USE_JSON_MODE = /^true|1|yes$/i.test(process.env.BYTEBARK_AI_JSON_MODE);
    }
    if (process.env.BYTEBARK_AI_TOOL_MODE) {
      this.USE_FUNCTION_TOOLS = /^true|1|yes$/i.test(process.env.BYTEBARK_AI_TOOL_MODE);
    }

    // Model map (logical name -> Azure deployment name)
    // Preferred: BYTEBARK_MODEL_MAP='{"gpt-4o":"my4o","gpt-4o-mini":"my4omini","o3-mini":"myo3","gpt-5":"mygpt5"}'
    if (process.env.BYTEBARK_MODEL_MAP) {
      try {
        const parsed = JSON.parse(process.env.BYTEBARK_MODEL_MAP);
        if (parsed && typeof parsed === 'object') {
          this.modelMap = Object.fromEntries(
            Object.entries(parsed as Record<string, string>)
              .filter(([k, v]) => typeof k === 'string' && typeof v === 'string' && k && v)
          );
        }
      } catch (e) {
        console.warn('BYTEBARK_MODEL_MAP is not valid JSON; ignoring.');
      }
    }
    // Convenience envs if JSON not used
    const shortEnv: Array<[string, string]> = [
      ['gpt-4o', process.env.AZURE_OPENAI_DEPLOYMENT_NAME_4O || ''],
      ['gpt-4o-mini', process.env.AZURE_OPENAI_DEPLOYMENT_NAME_4O_MINI || ''],
      ['o3-mini', process.env.AZURE_OPENAI_DEPLOYMENT_NAME_O3_MINI || ''],
      ['gpt-5', process.env.AZURE_OPENAI_DEPLOYMENT_NAME_GPT5 || ''],
    ];
    for (const [logical, dep] of shortEnv) {
      if (dep) this.modelMap[logical] = dep;
    }
  }

  async generateDemoData(request: DemoDataRequest): Promise<DemoDataResponse> {
    if (!this.isConfigured || !this.client) {
      // Return mock data for demo purposes when not configured
      return this.generateMockData(request);
    }

    try {
      // For large counts, generate in precise batches to avoid under-delivery
  const { deploymentName, modelLabel } = this.resolveModel(request.model);
  if (request.count > this.MAX_ITEMS_PER_CALL) {
        // Build initial batch plan
        const batches: { size: number; startIndex: number; index: number }[] = [];
        for (let i = 0; i < request.count; i += this.MAX_ITEMS_PER_CALL) {
          const size = Math.min(this.MAX_ITEMS_PER_CALL, request.count - i);
          batches.push({ size, startIndex: i + 1, index: batches.length });
        }

        const results: any[][] = new Array(batches.length);
        let cursor = 0;
        const runNext = async () => {
          while (cursor < batches.length) {
            const myIndex = cursor++;
            const { size, startIndex } = batches[myIndex];
            let attempt = 0;
            let batch: any[] = [];
            while (attempt <= this.MAX_RETRIES_PER_BATCH && batch.length === 0) {
              attempt++;
              try {
        batch = await this.generateBatchJSON(request.prompt, size, startIndex, deploymentName);
              } catch (e) {
                // continue retry loop
              }
            }
            results[myIndex] = Array.isArray(batch) ? batch.slice(0, size) : [batch];
          }
        };

        // Launch workers with limited concurrency
        const workers = Array.from({ length: Math.min(this.MAX_CONCURRENCY, batches.length) }, () => runNext());
        await Promise.all(workers);

        // Flatten in order and top-up if needed
        let aggregated = results.flat();
        while (aggregated.length < request.count) {
          const remaining = request.count - aggregated.length;
          const size = Math.min(this.MAX_ITEMS_PER_CALL, remaining);
          const topUp = await this.generateBatchJSON(request.prompt, size, aggregated.length + 1, deploymentName);
          if (!topUp || topUp.length === 0) break; // give up if model refuses
          aggregated = aggregated.concat(topUp.slice(0, size));
        }

        return {
          data: aggregated.slice(0, request.count),
          metadata: {
            prompt: request.prompt,
            count: Math.min(aggregated.length, request.count),
            generatedAt: new Date().toISOString(),
            model: modelLabel,
            modelVersion: this.apiVersion || 'unknown'
          }
        };
      }

      // Single-call path for small/medium counts
      const batch = await this.generateBatchJSON(request.prompt, request.count, 1, deploymentName);
      return {
        data: batch.slice(0, request.count),
        metadata: {
          prompt: request.prompt,
          count: Math.min(batch.length, request.count),
          generatedAt: new Date().toISOString(),
          model: modelLabel,
          modelVersion: this.apiVersion || 'unknown'
        }
      };
    } catch (error) {
      // Log concise diagnostics without leaking full content
      console.error('Error generating demo data:', error instanceof Error ? error.message : error);
      throw new Error(`Failed to generate demo data: ${error instanceof Error ? error.message : 'Unknown error'}`);
    }
  }

  private estimateMaxTokens(count: number): number {
    const estimate = count * this.TOKENS_PER_ITEM_ESTIMATE + this.TOKENS_OVERHEAD;
    // Keep within a reasonable cap that works across common Azure GPT deployments
    return Math.min(Math.max(estimate, 800), this.MAX_TOKENS_CAP);
  }

  private extractJsonArray(content: string): any[] {
    // 1) Strip markdown code fences if present
    let cleaned = content
      .replace(/```json\s*[\r\n]?([\s\S]*?)```/gi, '$1')
      .replace(/```\s*[\r\n]?([\s\S]*?)```/g, '$1')
      .trim();

    // 2) Attempt direct parse
    try {
      const direct = JSON.parse(cleaned);
      if (Array.isArray(direct)) return direct;
      // Support object wrapper: { items: [...] }
      if (direct && typeof direct === 'object' && Array.isArray((direct as any).items)) {
        return (direct as any).items;
      }
      return [direct];
    } catch {}

    // 3) Extract the first top-level JSON array using bracket balancing
    const start = cleaned.indexOf('[');
    if (start !== -1) {
      let depth = 0;
      for (let i = start; i < cleaned.length; i++) {
        const ch = cleaned[i];
        if (ch === '[') depth++;
        else if (ch === ']') depth--;
        if (depth === 0) {
          const candidate = cleaned.slice(start, i + 1);
          // Simple repairs: remove trailing commas
          const repaired = candidate
            .replace(/,\s*]/g, ']')
            .replace(/,\s*}/g, '}');
          try {
            const arr = JSON.parse(repaired);
            return Array.isArray(arr) ? arr : [arr];
          } catch {}
          break;
        }
      }
    }

    // 4) As a last resort, try to find any JSON-like array quickly
    const jsonMatch = cleaned.match(/\[[\s\S]*\]/);
    if (jsonMatch) {
      try {
        const arr = JSON.parse(jsonMatch[0]);
        return Array.isArray(arr) ? arr : [arr];
      } catch {}
    }

    throw new Error('Unable to parse JSON from OpenAI response');
  }

  private async generateBatchJSON(prompt: string, count: number, startIndex: number, deploymentName: string): Promise<any[]> {
  const systemPrompt = `You are a helpful assistant that generates realistic demo data.
Respond STRICTLY with either a JSON object { "items": [...] } or a plain JSON array of objects and NOTHING else.
Do NOT use markdown code fences. Do NOT include explanations, headings, or any surrounding text.
Each object should have relevant fields based on the prompt context.
Keep values succinct; avoid long paragraphs and verbose descriptions.
Generate exactly ${count} items.
If your objects contain an 'id' field, start from ${startIndex} and increment by 1.`;

    const userPrompt = `Generate ${count} realistic demo data items for: ${prompt}`;
    const maxTokens = this.estimateMaxTokens(count);

    // Attempt JSON mode first (supported on many Azure models). If unsupported or disabled, fall back.
    try {
      if (!this.USE_JSON_MODE) throw new Error('JSON mode disabled');
      const jsonMode = await this.client!.chat.completions.create({
        model: deploymentName,
        messages: [
          { role: 'system', content: systemPrompt },
          { role: 'user', content: userPrompt }
        ],
        max_tokens: maxTokens,
        temperature: 0,
        // @ts-ignore: response_format may not be typed for older models but is supported on newer ones
        response_format: { type: 'json_object' },
      } as any);

      const content = jsonMode.choices[0]?.message?.content;
      if (!content) throw new Error('No content received from OpenAI API (json mode)');
      const parsed = JSON.parse(content);
      if (Array.isArray(parsed)) return parsed;
      if (parsed && Array.isArray(parsed.items)) return parsed.items;
      // If object but no items, try extraction fallback
      return this.extractJsonArray(content);
    } catch (e) {
      // Continue to function-calling approach
    }

    // Attempt function-calling to force a schema
    try {
      if (!this.USE_FUNCTION_TOOLS) throw new Error('Function tools disabled');
      const fc = await this.client!.chat.completions.create({
        model: deploymentName,
        messages: [
          { role: 'system', content: systemPrompt },
          { role: 'user', content: userPrompt }
        ],
        max_tokens: maxTokens,
        temperature: 0,
        tools: [
          {
            type: 'function',
            function: {
              name: 'deliver_data',
              description: 'Return the generated items as a JSON array under the items property',
              parameters: {
                type: 'object',
                properties: {
                  items: { type: 'array', items: { type: 'object' } }
                },
                required: ['items']
              }
            }
          }
        ],
        // @ts-ignore
        tool_choice: { type: 'function', function: { name: 'deliver_data' } },
      } as any);

      const toolCalls: any[] | undefined = fc.choices[0]?.message?.tool_calls as any;
      if (toolCalls && toolCalls.length > 0) {
        const argsStr = toolCalls[0]?.function?.arguments;
        if (typeof argsStr === 'string') {
          const obj = JSON.parse(argsStr);
          if (obj && Array.isArray(obj.items)) {
            return obj.items;
          }
        }
      }
      // If tool calling didn’t yield, fall back to content parsing
      const content = fc.choices[0]?.message?.content || '';
      if (content) {
        return this.extractJsonArray(content);
      }
    } catch (e) {
      // Fall back to plain parsing below
    }

    // Final fallback: standard generation + robust extraction
    const plain = await this.client!.chat.completions.create({
      model: deploymentName,
      messages: [
        { role: 'system', content: systemPrompt },
        { role: 'user', content: userPrompt }
      ],
      max_tokens: maxTokens,
      temperature: 0.2,
    });

    const content = plain.choices[0]?.message?.content;
    if (!content) throw new Error('No content received from OpenAI API');
    const parsed = this.extractJsonArray(content);
    return Array.isArray(parsed) ? parsed : [parsed];
  }

  private resolveModel(requested?: string): { deploymentName: string; modelLabel: string } {
    if (!this.isConfigured || !this.client) {
      return { deploymentName: this.deploymentName, modelLabel: 'demo-mode' };
    }
    const normalized = this.normalizeModelName(requested);
    if (normalized && this.modelMap[normalized]) {
      return { deploymentName: this.modelMap[normalized], modelLabel: normalized };
    }
    // If no requested or not found, fall back to default deployment
    return { deploymentName: this.deploymentName, modelLabel: this.deploymentName };
  }

  private normalizeModelName(name?: string): string | undefined {
    if (!name) return undefined;
    const n = name.trim().toLowerCase();
    if (n === '4o-mini') return 'gpt-4o-mini';
    if (n === '4o') return 'gpt-4o';
    if (n === 'gpt4o') return 'gpt-4o';
    if (n === 'gpt4o-mini') return 'gpt-4o-mini';
    if (n === 'gpt5' || n === 'gpt-5.0' || n === 'gpt-5-preview') return 'gpt-5';
    return name;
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

  // Configuration getters for the config API
  isConfiguredService(): boolean {
    return this.isConfigured;
  }

  hasModelMap(): boolean {
    return Object.keys(this.modelMap).length > 0;
  }

  getMaxConcurrency(): number {
    return this.MAX_CONCURRENCY;
  }

  getMaxItemsPerCall(): number {
    return this.MAX_ITEMS_PER_CALL;
  }

  getMaxTokensCap(): number {
    return this.MAX_TOKENS_CAP;
  }

  getTokensPerItem(): number {
    return this.TOKENS_PER_ITEM_ESTIMATE;
  }

  getTokensOverhead(): number {
    return this.TOKENS_OVERHEAD;
  }

  getJsonMode(): boolean {
    return this.USE_JSON_MODE;
  }

  getToolMode(): boolean {
    return this.USE_FUNCTION_TOOLS;
  }
}