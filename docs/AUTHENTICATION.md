# Authentication Setup Guide

This guide explains how to set up Entra ID (Azure AD) authentication for ByteBark.

## Overview

ByteBark supports optional authentication using Microsoft Entra ID (formerly Azure AD). When enabled, users must authenticate with their Entra ID account before accessing the application.

## Quick Start (Debug Mode)

By default, authentication is **disabled** for easy development and testing. To run ByteBark without authentication:

1. Ensure `ENABLE_AUTHENTICATION=false` in your `.env` file (this is the default)
2. Start the application: `npm run dev`
3. Access the app at `http://localhost:3001`

## Enabling Authentication

To enable Entra ID authentication, you need to:

1. **Create an Azure AD App Registration**
2. **Configure Environment Variables**  
3. **Enable Authentication in ByteBark**

### Step 1: Create Azure AD App Registration

1. Go to the [Azure Portal](https://portal.azure.com)
2. Navigate to **Azure Active Directory** > **App registrations**
3. Click **New registration**
4. Configure the app:
   - **Name**: `ByteBark` (or your preferred name)
   - **Supported account types**: Choose based on your needs
     - Single tenant: Only your organisation
     - Multi-tenant: Any organisation
   - **Redirect URI**: 
     - Platform: **Web**
     - URI: `http://localhost:3001/auth/callback` (for development)
     - URI: `https://yourapp.azurewebsites.net/auth/callback` (for production)

5. Click **Register**

### Step 2: Configure App Registration

After creating the app registration:

1. **Note the Application (client) ID** and **Directory (tenant) ID** from the Overview page
2. Go to **Certificates & secrets** > **Client secrets**
3. Click **New client secret**
4. Add description and expiry, then click **Add**
5. **Copy the secret value** immediately (you won't be able to see it again)

### Step 3: Configure API Permissions

1. Go to **API permissions**
2. Click **Add a permission**
3. Select **Microsoft Graph**
4. Choose **Delegated permissions**
5. Add the following permissions:
   - `User.Read` (basic profile information)
6. Click **Grant admin consent** (if you have admin rights)

### Step 4: Configure Environment Variables

Create or update your `.env` file with the following settings:

```env
# Enable authentication
ENABLE_AUTHENTICATION=true

# Azure AD App Registration Details
AZURE_AD_CLIENT_ID=your_client_id_from_step_2
AZURE_AD_CLIENT_SECRET=your_client_secret_from_step_2
AZURE_AD_TENANT_ID=your_tenant_id_from_step_2

# Redirect URI (should match what you set in Azure AD)
AZURE_AD_REDIRECT_URI=http://localhost:3001/auth/callback

# Session Secret (use a random string in production)
SESSION_SECRET=your_random_session_secret_here
```

### Step 5: Test Authentication

1. Restart your ByteBark server: `npm run dev`
2. You should see: `Authentication: ENABLED` in the startup logs
3. Navigate to `http://localhost:3001`
4. You should be redirected to Microsoft login
5. After successful authentication, you'll be redirected back to the app

## Production Deployment

### Environment Variables for Production

```env
# Enable authentication
ENABLE_AUTHENTICATION=true

# Azure AD Configuration
AZURE_AD_CLIENT_ID=your_production_client_id
AZURE_AD_CLIENT_SECRET=your_production_client_secret
AZURE_AD_TENANT_ID=your_tenant_id

# Use your production domain
AZURE_AD_REDIRECT_URI=https://yourdomain.com/auth/callback

# Use a secure random session secret
SESSION_SECRET=your_secure_production_session_secret

# Production settings
NODE_ENV=production
```

### Update Azure AD App Registration for Production

1. Go to your app registration in Azure Portal
2. Add your production redirect URI to **Authentication** settings:
   - `https://yourdomain.com/auth/callback`
3. Update any CORS or allowed origins as needed

## Security Considerations

### Session Secret
- Use a cryptographically secure random string for `SESSION_SECRET`
- Keep this secret secure and don't commit it to version control
- Rotate the secret periodically in production

### HTTPS in Production
- Always use HTTPS in production
- The authentication cookies are set to `secure: true` in production
- Ensure your Azure AD redirect URI uses HTTPS

### Client Secret Management
- Treat the client secret like a password
- Store it securely (Azure Key Vault, environment variables)
- Rotate client secrets before they expire
- Never commit secrets to version control

## Troubleshooting

### "Authentication not properly configured" Error

Check that all required environment variables are set:
- `AZURE_AD_CLIENT_ID`
- `AZURE_AD_CLIENT_SECRET`
- `AZURE_AD_TENANT_ID`

### Redirect URI Mismatch Error

Ensure the redirect URI in your `.env` file exactly matches what's configured in Azure AD:
- Check for trailing slashes
- Verify HTTP vs HTTPS
- Confirm the port number

### Permission Errors

If users can't sign in:
1. Check API permissions in Azure AD
2. Ensure `User.Read` permission is granted
3. Try granting admin consent for the permissions

### Session Issues

If users are repeatedly asked to log in:
1. Check that `SESSION_SECRET` is set
2. Verify cookies are being sent/received
3. Check browser developer tools for session cookies

## API Endpoints

When authentication is enabled, the following endpoints are available:

- `GET /auth/login` - Initiate login flow
- `GET /auth/logout` - Logout and clear session  
- `GET /auth/callback` - Authentication callback (used by Azure AD)
- `GET /auth/status` - Get current authentication status

## Future: Cosmos DB Integration

The same Entra ID authentication will be used for Cosmos DB access:

1. The authenticated user's token can be used to access Cosmos DB
2. Role-based access control (RBAC) can be configured in Cosmos DB
3. User identity will be passed through to data operations

## Support

For issues with authentication setup:

1. Check the server logs for specific error messages
2. Verify all environment variables are correctly set
3. Test with `ENABLE_AUTHENTICATION=false` to isolate auth issues
4. Check Azure AD app registration configuration

## Reference

- [Azure AD App Registration Documentation](https://docs.microsoft.com/en-us/azure/active-directory/develop/quickstart-register-app)
- [Microsoft Authentication Library (MSAL) for Node.js](https://docs.microsoft.com/en-us/azure/active-directory/develop/msal-node-overview)
- [Microsoft Graph API Permissions](https://docs.microsoft.com/en-us/graph/permissions-reference)