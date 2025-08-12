import { Configuration, LogLevel } from '@azure/msal-node';
import dotenv from 'dotenv';

// Ensure environment variables are loaded
dotenv.config();

/**
 * Azure AD / Entra ID Authentication Configuration
 * 
 * This configuration is used to set up MSAL (Microsoft Authentication Library)
 * for server-side authentication with Entra ID.
 */

export const authConfig = {
  // Toggle authentication on/off for debug purposes
  isEnabled: process.env.ENABLE_AUTHENTICATION === 'true',
  
  // Session configuration
  session: {
    secret: process.env.SESSION_SECRET || 'your-secret-key-change-in-production',
    resave: false,
    saveUninitialized: false,
    cookie: {
      secure: process.env.NODE_ENV === 'production', // HTTPS in production
      httpOnly: true,
      maxAge: 24 * 60 * 60 * 1000 // 24 hours
    }
  }
};

/**
 * MSAL Configuration for Entra ID Authentication
 */
export function getMsalConfig(): Configuration {
  const clientId = process.env.AZURE_AD_CLIENT_ID;
  const clientSecret = process.env.AZURE_AD_CLIENT_SECRET;
  const tenantId = process.env.AZURE_AD_TENANT_ID;
  const redirectUri = process.env.AZURE_AD_REDIRECT_URI || 'http://localhost:3001/auth/callback';

  if (authConfig.isEnabled && (!clientId || !clientSecret || !tenantId)) {
    throw new Error(
      'Missing required Azure AD configuration. Please set AZURE_AD_CLIENT_ID, AZURE_AD_CLIENT_SECRET, and AZURE_AD_TENANT_ID environment variables.'
    );
  }

  return {
    auth: {
      clientId: clientId || 'not-configured',
      clientSecret: clientSecret || 'not-configured',
      authority: `https://login.microsoftonline.com/${tenantId || 'common'}`
    },
    system: {
      loggerOptions: {
        loggerCallback(loglevel: LogLevel, message: string) {
          if (process.env.NODE_ENV === 'development') {
            console.log(`[MSAL ${LogLevel[loglevel]}] ${message}`);
          }
        },
        piiLoggingEnabled: process.env.NODE_ENV === 'development',
        logLevel: process.env.NODE_ENV === 'development' ? LogLevel.Verbose : LogLevel.Error,
      }
    }
  };
}

/**
 * Check if authentication is properly configured
 */
export function isAuthConfigured(): boolean {
  if (!authConfig.isEnabled) {
    return true; // If auth is disabled, consider it "configured" for bypass
  }
  
  const requiredVars = [
    'AZURE_AD_CLIENT_ID',
    'AZURE_AD_CLIENT_SECRET', 
    'AZURE_AD_TENANT_ID'
  ];
  
  return requiredVars.every(varName => process.env[varName]);
}