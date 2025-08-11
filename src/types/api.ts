export interface ApiResponse<T = any> {
  data?: T
  error?: {
    message: string
    status: number
    stack?: string
  }
}

export interface HealthCheck {
  status: 'healthy' | 'degraded' | 'unhealthy'
  timestamp: string
  service: string
  version: string
  checks?: Record<string, string>
}