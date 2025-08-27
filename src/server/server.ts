import 'dotenv/config';
import express from 'express';
import cors from 'cors';
import path from 'path';
import session from 'express-session';
import { demoDataRouter } from './routes/demoData';
import { authRouter } from './routes/auth';
import { configRouter } from './routes/config';
import { requireAuth, addAuthContext, AuthenticatedRequest } from './middleware/auth';
import { authConfig, isAuthConfigured } from './config/auth';
import './types/session'; // Import session type extensions

const app = express();
const port = process.env.PORT || 3001;
const clientPort = process.env.CLIENT_PORT || process.env.VITE_PORT || 3000; // Added: expected frontend (Vite) port in dev

// Middleware
app.use(cors());
app.use(express.json());

// Session configuration (required for authentication)
app.use(session(authConfig.session));

// Authentication context middleware (add auth status to all requests)
app.use(addAuthContext);

// Serve static files from the appropriate location
// In development: src/client/public, In production: dist/public (after build)
const publicPath = process.env.NODE_ENV === 'production' 
  ? path.join(__dirname, 'public')  // dist/public when built
  : path.join(__dirname, '../client/public');  // src/client/public when in dev

app.use(express.static(publicPath));

// Authentication routes (must come before protected routes)
app.use('/auth', authRouter);

// API routes (protected by authentication)
app.use('/api/demo-data', requireAuth);
app.use('/api/demo-data', demoDataRouter);

// Configuration routes (protected by authentication)
app.use('/api/config', requireAuth);
app.use('/api/config', configRouter);

// Health check endpoint (unprotected)
app.get('/api/health', (req, res) => {
  const startTime = process.hrtime.bigint();
  const uptime = process.uptime();
  const memUsage = process.memoryUsage();
  
  res.json({ 
    status: 'OK', 
    timestamp: new Date().toISOString(),
    uptime: Math.floor(uptime),
    memory: {
      used: memUsage.heapUsed,
      total: memUsage.heapTotal
    },
    nodeVersion: process.version,
    authentication: {
      enabled: authConfig.isEnabled,
      configured: isAuthConfigured()
    }
  });
});

// Serve the main HTML file for all other routes (protected)
// In production: serve the built React app from dist/public/index.html
// In development: this should not be reached as users should access the Vite dev server on port 3000
app.get('*', requireAuth, (req, res) => {
  if (process.env.NODE_ENV === 'production') {
    const htmlPath = path.join(__dirname, 'public', 'index.html');  // dist/public/index.html when built
    res.sendFile(htmlPath);
  } else {
    // In development, users should access the Vite dev server directly on port 3000
    res.status(404).json({
      error: 'Development Mode',
      message: 'In development, please access the React app directly at http://localhost:3000',
      note: 'This server (port 3001) only provides API endpoints in development mode.'
    });
  }
});

// Error handling middleware
app.use((err: any, req: express.Request, res: express.Response, next: express.NextFunction) => {
  console.error('Error:', err);
  res.status(500).json({ 
    error: 'Internal Server Error',
    message: process.env.NODE_ENV === 'development' ? err.message : 'Something went wrong'
  });
});

app.listen(port, () => {
  console.log(`🐺 Byte Bark API server running on http://localhost:${port}`);
  console.log(`Environment: ${process.env.NODE_ENV || 'development'}`);
  if (process.env.NODE_ENV === 'production') {
    console.log('Frontend UI is served from the same origin (production build).');
  } else {
    console.log(`Frontend UI (Vite dev server) expected at http://localhost:${clientPort}`);
  }
  console.log(`Authentication: ${authConfig.isEnabled ? 'ENABLED' : 'DISABLED (debug mode)'}`);
  if (authConfig.isEnabled && !isAuthConfigured()) {
    console.warn('⚠️  Authentication is enabled but not fully configured. Users will see an error when trying to log in.');
    console.warn('   Set ENABLE_AUTHENTICATION=false to disable auth, or configure Azure AD environment variables.');
  }
});