import { Router } from 'express'
import { DemoController } from '../controllers/DemoController'

const router = Router()
const demoController = new DemoController()

// Get all demos
router.get('/', demoController.getAllDemos)

// Get a specific demo
router.get('/:id', demoController.getDemoById)

// Create a new demo
router.post('/', demoController.createDemo)

// Update a demo
router.put('/:id', demoController.updateDemo)

// Delete a demo
router.delete('/:id', demoController.deleteDemo)

// Generate content using Azure OpenAI
router.post('/:id/generate', demoController.generateContent)

export default router