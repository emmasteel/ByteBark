import { Request, Response, NextFunction } from 'express';
import { authConfig } from '../config/auth';

/**
 * Extended Express Request interface to include user session data
 */
export interface AuthenticatedRequest extends Request {
  session: Request['session'] & {
    user?: {
      id: string;
      name: string;
      email: string;
      tenantId: string;
    };
    isAuthenticated?: boolean;
  };
}

/**
 * Authentication middleware to protect routes
 * 
 * This middleware checks if the user is authenticated when authentication is enabled.
 * If authentication is disabled (debug mode), it allows all requests through.
 */
export function requireAuth(req: AuthenticatedRequest, res: Response, next: NextFunction): void {
  // If authentication is disabled, allow all requests
  if (!authConfig.isEnabled) {
    next();
    return;
  }

  // Check if user is authenticated
  if (req.session?.isAuthenticated && req.session?.user) {
    next();
    return;
  }

  // For API requests, return JSON error (check originalUrl since path might be stripped)
  if (req.originalUrl.startsWith('/api/')) {
    res.status(401).json({
      error: 'Authentication Required',
      message: 'You must be logged in to access this API endpoint',
      loginUrl: '/auth/login'
    });
    return;
  }

  // For web requests, redirect to login
  res.redirect('/auth/login');
}

/**
 * Middleware to add authentication status to all requests
 * This allows us to show different UI based on auth state
 */
export function addAuthContext(req: AuthenticatedRequest, res: Response, next: NextFunction): void {
  // Add auth status to response locals for template rendering
  res.locals.isAuthenticated = authConfig.isEnabled ? (req.session?.isAuthenticated || false) : true;
  res.locals.user = req.session?.user || null;
  res.locals.authEnabled = authConfig.isEnabled;
  
  next();
}

/**
 * Middleware to handle logout
 */
export function logout(req: AuthenticatedRequest, res: Response): void {
  if (req.session) {
    req.session.destroy((err) => {
      if (err) {
        console.error('Error destroying session:', err);
        return res.status(500).json({ error: 'Logout failed' });
      }
      
      // Clear the session cookie
      res.clearCookie('connect.sid');
      
      // For API requests, return JSON response
      if (req.path.startsWith('/api/')) {
        res.json({ 
          success: true, 
          message: 'Logged out successfully',
          redirectUrl: '/'
        });
        return;
      }
      
      // For web requests, redirect to home
      res.redirect('/');
    });
  } else {
    res.redirect('/');
  }
}