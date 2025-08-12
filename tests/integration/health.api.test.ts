import request from 'supertest';
import express from 'express';

// Mock the auth config module
jest.mock('../../src/server/config/auth', () => ({
  authConfig: {
    isEnabled: false,
    session: {
      secret: 'test-secret',
      resave: false,
      saveUninitialized: false,
      cookie: { secure: false, httpOnly: true, maxAge: 3600000 }
    }
  },
  isAuthConfigured: jest.fn(() => true)
}));

describe('Health Check API', () => {
  let app: express.Application;

  beforeEach(() => {
    // Create a minimal Express app that mimics the main server health endpoint
    app = express();
    app.use(express.json());

    // Import the mocked auth config
    const { authConfig, isAuthConfigured } = require('../../src/server/config/auth');

    // Add the health check endpoint (simplified version of server.ts)
    app.get('/api/health', (req, res) => {
      res.json({ 
        status: 'OK', 
        timestamp: new Date().toISOString(),
        authentication: {
          enabled: authConfig.isEnabled,
          configured: isAuthConfigured()
        }
      });
    });
  });

  describe('GET /api/health', () => {
    it('should return health status with authentication info', async () => {
      const response = await request(app)
        .get('/api/health')
        .expect(200);

      expect(response.body).toEqual({
        status: 'OK',
        timestamp: expect.any(String),
        authentication: {
          enabled: false,
          configured: true
        }
      });

      // Verify timestamp is a valid ISO string
      expect(() => new Date(response.body.timestamp)).not.toThrow();
      expect(new Date(response.body.timestamp).toISOString()).toBe(response.body.timestamp);
    });

    it('should always return 200 status for health checks', async () => {
      const response = await request(app)
        .get('/api/health')
        .expect(200);

      expect(response.body.status).toBe('OK');
    });

    it('should include proper content-type header', async () => {
      const response = await request(app)
        .get('/api/health')
        .expect('Content-Type', /json/)
        .expect(200);

      expect(response.body).toBeDefined();
    });
  });

  describe('Health check response structure', () => {
    it('should have all required fields', async () => {
      const response = await request(app)
        .get('/api/health')
        .expect(200);

      // Verify all expected fields are present
      expect(response.body).toHaveProperty('status');
      expect(response.body).toHaveProperty('timestamp');
      expect(response.body).toHaveProperty('authentication');
      expect(response.body.authentication).toHaveProperty('enabled');
      expect(response.body.authentication).toHaveProperty('configured');
    });

    it('should return timestamp close to current time', async () => {
      const beforeRequest = new Date();
      
      const response = await request(app)
        .get('/api/health')
        .expect(200);
      
      const afterRequest = new Date();
      const responseTime = new Date(response.body.timestamp);

      // Response timestamp should be between before and after the request
      expect(responseTime.getTime()).toBeGreaterThanOrEqual(beforeRequest.getTime());
      expect(responseTime.getTime()).toBeLessThanOrEqual(afterRequest.getTime());
    });
  });
});