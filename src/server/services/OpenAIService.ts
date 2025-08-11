import { OpenAIApi, Configuration } from '@azure/openai'

export class OpenAIService {
  private openAI: OpenAIApi
  private deploymentName: string

  constructor() {
    const endpoint = process.env.AZURE_OPENAI_ENDPOINT
    const apiKey = process.env.AZURE_OPENAI_API_KEY
    this.deploymentName = process.env.AZURE_OPENAI_DEPLOYMENT_NAME || 'gpt-4'

    if (!endpoint || !apiKey) {
      throw new Error('Azure OpenAI configuration is missing. Please check your environment variables.')
    }

    const configuration = new Configuration({
      apiKey,
      basePath: endpoint,
    })

    this.openAI = new OpenAIApi(configuration)
  }

  async generateContent(prompt: string, maxTokens: number = 500, temperature: number = 0.7): Promise<string> {
    try {
      const response = await this.openAI.createChatCompletion({
        model: this.deploymentName,
        messages: [
          {
            role: 'system',
            content: 'You are a helpful AI assistant for ByteBark, a demo application. Be creative and engaging while staying professional.'
          },
          {
            role: 'user',
            content: prompt
          }
        ],
        max_tokens: maxTokens,
        temperature,
      })

      const content = response.data.choices[0]?.message?.content
      
      if (!content) {
        throw new Error('No content generated from OpenAI')
      }

      return content.trim()
    } catch (error) {
      console.error('Error generating content with Azure OpenAI:', error)
      throw new Error('Failed to generate content. Please try again.')
    }
  }

  async summarizeContent(content: string): Promise<string> {
    const prompt = `Please provide a concise summary of the following content:\n\n${content}`
    return this.generateContent(prompt, 200, 0.3)
  }

  async generateTags(content: string): Promise<string[]> {
    const prompt = `Generate 3-5 relevant tags for the following content. Return only the tags separated by commas:\n\n${content}`
    const response = await this.generateContent(prompt, 100, 0.3)
    
    return response
      .split(',')
      .map(tag => tag.trim().toLowerCase())
      .filter(tag => tag.length > 0)
  }
}