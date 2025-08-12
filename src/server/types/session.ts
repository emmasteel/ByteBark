import 'express-session';

/**
 * Extend the Express Session interface to include our custom properties
 */
declare module 'express-session' {
  interface SessionData {
    user?: {
      id: string;
      name: string;
      email: string;
      tenantId: string;
    };
    isAuthenticated?: boolean;
    returnTo?: string;
  }
}