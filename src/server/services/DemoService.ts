import { CosmosClient, Database, Container } from '@azure/cosmos'
import { Demo, CreateDemoRequest, UpdateDemoRequest, DemoQueryParams, PaginatedResponse } from '../../types/demo'
import { randomUUID } from 'crypto'

export class DemoService {
  private client: CosmosClient
  private database: Database
  private container: Container

  constructor() {
    const endpoint = process.env.COSMOS_DB_ENDPOINT
    const key = process.env.COSMOS_DB_KEY
    const databaseName = process.env.COSMOS_DB_DATABASE_NAME || 'bytebark'
    const containerName = process.env.COSMOS_DB_CONTAINER_NAME || 'demos'

    if (!endpoint || !key) {
      throw new Error('Cosmos DB configuration is missing. Please check your environment variables.')
    }

    this.client = new CosmosClient({ endpoint, key })
    this.database = this.client.database(databaseName)
    this.container = this.database.container(containerName)
  }

  async getAllDemos(params: DemoQueryParams): Promise<PaginatedResponse<Demo>> {
    try {
      let query = 'SELECT * FROM c WHERE 1=1'
      const parameters: any[] = []

      // Add search filter
      if (params.search) {
        query += ' AND (CONTAINS(LOWER(c.title), @search) OR CONTAINS(LOWER(c.description), @search))'
        parameters.push({ name: '@search', value: params.search.toLowerCase() })
      }

      // Add tags filter
      if (params.tags && params.tags.length > 0) {
        query += ' AND ARRAY_LENGTH(ARRAY_INTERSECT(c.tags, @tags)) > 0'
        parameters.push({ name: '@tags', value: params.tags })
      }

      // Add ordering
      query += ' ORDER BY c.updatedAt DESC'

      // Add pagination
      const offset = (params.page - 1) * params.limit
      query += ` OFFSET ${offset} LIMIT ${params.limit}`

      const { resources } = await this.container.items.query({
        query,
        parameters
      }).fetchAll()

      // Get total count for pagination
      let countQuery = 'SELECT VALUE COUNT(1) FROM c WHERE 1=1'
      if (params.search) {
        countQuery += ' AND (CONTAINS(LOWER(c.title), @search) OR CONTAINS(LOWER(c.description), @search))'
      }
      if (params.tags && params.tags.length > 0) {
        countQuery += ' AND ARRAY_LENGTH(ARRAY_INTERSECT(c.tags, @tags)) > 0'
      }

      const { resources: countResult } = await this.container.items.query({
        query: countQuery,
        parameters
      }).fetchAll()

      const total = countResult[0] || 0
      const totalPages = Math.ceil(total / params.limit)

      return {
        data: resources,
        pagination: {
          page: params.page,
          limit: params.limit,
          total,
          totalPages
        }
      }
    } catch (error) {
      console.error('Error fetching demos:', error)
      throw new Error('Failed to fetch demos')
    }
  }

  async getDemoById(id: string): Promise<Demo | null> {
    try {
      const { resource } = await this.container.item(id, id).read()
      return resource || null
    } catch (error: any) {
      if (error.code === 404) {
        return null
      }
      console.error('Error fetching demo by ID:', error)
      throw new Error('Failed to fetch demo')
    }
  }

  async createDemo(demoData: CreateDemoRequest): Promise<Demo> {
    try {
      const now = new Date().toISOString()
      const demo: Demo = {
        id: randomUUID(),
        title: demoData.title,
        description: demoData.description,
        content: demoData.content,
        tags: demoData.tags || [],
        isPublic: demoData.isPublic || false,
        createdAt: now,
        updatedAt: now
      }

      const { resource } = await this.container.items.create(demo)
      return resource
    } catch (error) {
      console.error('Error creating demo:', error)
      throw new Error('Failed to create demo')
    }
  }

  async updateDemo(id: string, updateData: UpdateDemoRequest): Promise<Demo | null> {
    try {
      const existingDemo = await this.getDemoById(id)
      
      if (!existingDemo) {
        return null
      }

      const updatedDemo: Demo = {
        ...existingDemo,
        ...updateData,
        updatedAt: new Date().toISOString()
      }

      const { resource } = await this.container.item(id, id).replace(updatedDemo)
      return resource
    } catch (error: any) {
      if (error.code === 404) {
        return null
      }
      console.error('Error updating demo:', error)
      throw new Error('Failed to update demo')
    }
  }

  async deleteDemo(id: string): Promise<boolean> {
    try {
      await this.container.item(id, id).delete()
      return true
    } catch (error: any) {
      if (error.code === 404) {
        return false
      }
      console.error('Error deleting demo:', error)
      throw new Error('Failed to delete demo')
    }
  }
}