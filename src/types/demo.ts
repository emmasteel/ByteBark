export interface Demo {
  id: string
  title: string
  description?: string
  content?: string
  tags: string[]
  isPublic: boolean
  createdAt: string
  updatedAt: string
}

export interface CreateDemoRequest {
  title: string
  description?: string
  content?: string
  tags?: string[]
  isPublic?: boolean
}

export interface UpdateDemoRequest extends Partial<CreateDemoRequest> {}

export interface DemoQueryParams {
  page: number
  limit: number
  tags?: string[]
  search?: string
}

export interface PaginatedResponse<T> {
  data: T[]
  pagination: {
    page: number
    limit: number
    total: number
    totalPages: number
  }
}

export interface OpenAIGenerateRequest {
  prompt: string
  maxTokens?: number
  temperature?: number
}