import { Router } from 'express'
import { Request, Response } from 'express'

const router = Router()

// Basic health check
router.get('/', (req: Request, res: Response) => {
  res.json({
    status: 'healthy',
    timestamp: new Date().toISOString(),
    service: 'ByteBark API',
    version: '1.0.0'
  })
})

// Detailed health check
router.get('/detailed', async (req: Request, res: Response) => {
  const checks = {
    server: 'healthy',
    azure_openai: 'unknown',
    cosmos_db: 'unknown',
    app_config: 'unknown'
  }

  // In a real app, you'd check actual service connectivity here
  // For now, we'll just check if environment variables are configured
  if (process.env.AZURE_OPENAI_ENDPOINT && process.env.AZURE_OPENAI_API_KEY) {
    checks.azure_openai = 'configured'
  }

  if (process.env.COSMOS_DB_ENDPOINT && process.env.COSMOS_DB_KEY) {
    checks.cosmos_db = 'configured'
  }

  if (process.env.AZURE_APP_CONFIG_CONNECTION_STRING) {
    checks.app_config = 'configured'
  }

  const overallStatus = Object.values(checks).every(status => 
    status === 'healthy' || status === 'configured'
  ) ? 'healthy' : 'degraded'

  res.json({
    status: overallStatus,
    timestamp: new Date().toISOString(),
    service: 'ByteBark API',
    version: '1.0.0',
    checks
  })
})

export default router