import { Request, Response, NextFunction } from 'express'
import { DemoService } from '../services/DemoService'
import { OpenAIService } from '../services/OpenAIService'
import Joi from 'joi'

const demoService = new DemoService()
const openAIService = new OpenAIService()

const demoSchema = Joi.object({
  title: Joi.string().required().min(1).max(200),
  description: Joi.string().optional().max(1000),
  content: Joi.string().optional(),
  tags: Joi.array().items(Joi.string()).optional().default([]),
  isPublic: Joi.boolean().optional().default(false)
})

export class DemoController {
  getAllDemos = async (req: Request, res: Response, next: NextFunction) => {
    try {
      const { page = 1, limit = 10, tags, search } = req.query
      
      const demos = await demoService.getAllDemos({
        page: Number(page),
        limit: Number(limit),
        tags: typeof tags === 'string' ? tags.split(',') : undefined,
        search: typeof search === 'string' ? search : undefined
      })
      
      res.json(demos)
    } catch (error) {
      next(error)
    }
  }

  getDemoById = async (req: Request, res: Response, next: NextFunction) => {
    try {
      const { id } = req.params
      const demo = await demoService.getDemoById(id)
      
      if (!demo) {
        return res.status(404).json({ error: 'Demo not found' })
      }
      
      res.json(demo)
    } catch (error) {
      next(error)
    }
  }

  createDemo = async (req: Request, res: Response, next: NextFunction) => {
    try {
      const { error, value } = demoSchema.validate(req.body)
      
      if (error) {
        return res.status(400).json({ 
          error: 'Validation failed', 
          details: error.details.map(d => d.message) 
        })
      }
      
      const demo = await demoService.createDemo(value)
      res.status(201).json(demo)
    } catch (error) {
      next(error)
    }
  }

  updateDemo = async (req: Request, res: Response, next: NextFunction) => {
    try {
      const { id } = req.params
      const { error, value } = demoSchema.validate(req.body)
      
      if (error) {
        return res.status(400).json({ 
          error: 'Validation failed', 
          details: error.details.map(d => d.message) 
        })
      }
      
      const demo = await demoService.updateDemo(id, value)
      
      if (!demo) {
        return res.status(404).json({ error: 'Demo not found' })
      }
      
      res.json(demo)
    } catch (error) {
      next(error)
    }
  }

  deleteDemo = async (req: Request, res: Response, next: NextFunction) => {
    try {
      const { id } = req.params
      const success = await demoService.deleteDemo(id)
      
      if (!success) {
        return res.status(404).json({ error: 'Demo not found' })
      }
      
      res.status(204).send()
    } catch (error) {
      next(error)
    }
  }

  generateContent = async (req: Request, res: Response, next: NextFunction) => {
    try {
      const { id } = req.params
      const { prompt, maxTokens = 500 } = req.body
      
      if (!prompt) {
        return res.status(400).json({ error: 'Prompt is required' })
      }
      
      const demo = await demoService.getDemoById(id)
      
      if (!demo) {
        return res.status(404).json({ error: 'Demo not found' })
      }
      
      const generatedContent = await openAIService.generateContent(prompt, maxTokens)
      
      // Optionally update the demo with generated content
      const updatedDemo = await demoService.updateDemo(id, {
        ...demo,
        content: demo.content ? `${demo.content}\n\n${generatedContent}` : generatedContent
      })
      
      res.json({
        generatedContent,
        updatedDemo
      })
    } catch (error) {
      next(error)
    }
  }
}