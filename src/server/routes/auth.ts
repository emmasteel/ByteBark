import { Router, Request, Response } from 'express';
import { ConfidentialClientApplication, AuthenticationResult } from '@azure/msal-node';
import { getMsalConfig, authConfig } from '../config/auth';
import { AuthenticatedRequest, logout } from '../middleware/auth';

export const authRouter = Router();

// Initialize MSAL instance
let msalInstance: ConfidentialClientApplication | null = null;

try {
  if (authConfig.isEnabled) {
    const msalConfig = getMsalConfig();
    msalInstance = new ConfidentialClientApplication(msalConfig);
    console.log('✅ MSAL authentication configured');
  } else {
    console.log('🔓 Authentication disabled - debug mode');
  }
} catch (error) {
  if (authConfig.isEnabled) {
    console.error('❌ Failed to configure MSAL:', error);
    console.warn('⚠️  Authentication will not work until properly configured');
  }
}

/**
 * GET /auth/login - Initiate login flow
 */
authRouter.get('/login', async (req: Request, res: Response) => {
  // If authentication is disabled, redirect to home
  if (!authConfig.isEnabled) {
    return res.redirect('/');
  }

  // If already authenticated, redirect to home
  if ((req as AuthenticatedRequest).session?.isAuthenticated) {
    return res.redirect('/');
  }

  if (!msalInstance) {
    return res.status(500).send(`
      <html>
        <head><title>Authentication Error</title></head>
        <body style="font-family: Arial, sans-serif; max-width: 600px; margin: 50px auto; padding: 20px;">
          <h1>🐺 Byte Bark - Authentication Error</h1>
          <p>Authentication is not properly configured. Please check your Azure AD settings.</p>
          <p>To use the application without authentication, set <code>ENABLE_AUTHENTICATION=false</code> in your environment variables.</p>
          <a href="/" style="color: #3498db;">← Back to Home</a>
        </body>
      </html>
    `);
  }

  try {
    // Create the authorization URL
    const authCodeUrlParameters = {
      scopes: ['user.read'],
      redirectUri: process.env.AZURE_AD_REDIRECT_URI || 'http://localhost:3001/auth/callback',
    };

    const authUrl = await msalInstance.getAuthCodeUrl(authCodeUrlParameters);
    
    // Store the original URL for redirect after login
    (req as AuthenticatedRequest).session.returnTo = req.query.returnTo as string || '/';
    
    res.redirect(authUrl);
  } catch (error) {
    console.error('Error creating auth URL:', error);
    res.status(500).send(`
      <html>
        <head><title>Authentication Error</title></head>
        <body style="font-family: Arial, sans-serif; max-width: 600px; margin: 50px auto; padding: 20px;">
          <h1>🐺 Byte Bark - Authentication Error</h1>
          <p>Failed to initiate login. Please try again.</p>
          <a href="/" style="color: #3498db;">← Back to Home</a>
        </body>
      </html>
    `);
  }
});

/**
 * GET /auth/callback - Handle authentication callback from Azure AD
 */
authRouter.get('/callback', async (req: AuthenticatedRequest, res: Response) => {
  if (!authConfig.isEnabled || !msalInstance) {
    return res.redirect('/');
  }

  const tokenRequest = {
    code: req.query.code as string,
    scopes: ['user.read'],
    redirectUri: process.env.AZURE_AD_REDIRECT_URI || 'http://localhost:3001/auth/callback',
  };

  try {
    const response: AuthenticationResult = await msalInstance.acquireTokenByCode(tokenRequest);
    
    if (response.account) {
      // Store user information in session
      req.session.isAuthenticated = true;
      req.session.user = {
        id: response.account.homeAccountId,
        name: response.account.name || 'Unknown User',
        email: response.account.username,
        tenantId: response.account.tenantId || 'Unknown'
      };

      console.log(`✅ User authenticated: ${response.account.username}`);
      
      // Redirect to the original destination or home
      const returnTo = req.session.returnTo || '/';
      delete req.session.returnTo;
      
      res.redirect(returnTo);
    } else {
      throw new Error('No account information received from authentication');
    }
  } catch (error) {
    console.error('Authentication callback error:', error);
    res.status(500).send(`
      <html>
        <head><title>Authentication Error</title></head>
        <body style="font-family: Arial, sans-serif; max-width: 600px; margin: 50px auto; padding: 20px;">
          <h1>🐺 Byte Bark - Authentication Failed</h1>
          <p>Authentication failed. Please try logging in again.</p>
          <a href="/auth/login" style="color: #3498db;">Try Again</a> | 
          <a href="/" style="color: #3498db;">Back to Home</a>
        </body>
      </html>
    `);
  }
});

/**
 * GET /auth/logout - Handle user logout
 */
authRouter.get('/logout', logout);

/**
 * POST /auth/logout - Handle AJAX logout requests
 */
authRouter.post('/logout', logout);

/**
 * GET /auth/status - Get authentication status (API endpoint)
 */
authRouter.get('/status', (req: AuthenticatedRequest, res: Response) => {
  res.json({
    isEnabled: authConfig.isEnabled,
    isAuthenticated: authConfig.isEnabled ? (req.session?.isAuthenticated || false) : true,
    user: authConfig.isEnabled ? (req.session?.user || null) : {
      id: 'debug-user',
      name: 'Debug User',
      email: 'debug@localhost',
      tenantId: 'debug'
    }
  });
});