# ByteBark Deployment Guide

This document describes how ByteBark is prepared and deployed to Azure App Services.

## Architecture Overview

ByteBark is a full-stack application with:

- **Frontend**: React.js single-page application with TypeScript
- **Backend**: Node.js/Express server with TypeScript
- **Deployment**: Azure App Services via Azure Developer CLI (azd)

## Build Process

### Local Development
For local development, the application runs with:
- Server files served directly from `src/server/` (via ts-node/nodemon)  
- React app served via Vite dev server from `src/client/` with hot reload

### Production Build
For production deployment, the build process:

1. **Compiles TypeScript server code** to `dist/` directory
2. **Builds React application** using Vite from `src/client/` to `dist/public/`
3. **Copies CSS assets** from `src/client/css/` to `dist/public/css/`
4. **Configures server** to serve built React app from the correct location

### Build Scripts

```bash
# Complete build for deployment
npm run build

# Individual build steps  
npm run build:server  # Compile TypeScript server
npm run build:client  # Build React app with Vite
npm run copy:assets   # Copy CSS assets
```

## Deployment Process

### Azure Developer CLI (azd)

The application uses Azure Developer CLI for deployment with the following process:

1. **Pre-deployment** (`azure.yaml` hooks):
   - Install all dependencies (including devDependencies for build)
   - Run the complete build process
   - Verify build artifacts exist

2. **Infrastructure Deployment**:
   - Deploy Azure resources via Bicep templates
   - Configure App Service, Cosmos DB, OpenAI Service, etc.

3. **Application Deployment**:
   - Package and deploy the built application to Azure App Service
   - Application starts with `npm start` pointing to `dist/server.js`

4. **Post-deployment**:
   - Confirmation message

### Manual Deployment Steps

If deploying manually:

```bash
# 1. Install dependencies
npm ci

# 2. Build application
npm run build  

# 3. Deploy dist/ folder contents to Azure App Service
# 4. Set NODE_ENV=production
# 5. Start with: node dist/server.js
```

## File Structure After Build

```
dist/
├── config/           # Compiled auth config
├── middleware/       # Auth middleware
├── routes/           # API routes  
├── services/         # Business logic services
├── types/            # TypeScript declarations
├── public/           # Static frontend assets
│   ├── index.html
│   └── css/
├── server.js         # Main server entry point
```

## Environment Configuration

The server automatically detects the environment and serves files accordingly:

- **Development** (`NODE_ENV !== 'production'`): 
  - Static files from `src/client/public/`
  - Debug authentication disabled
  
- **Production** (`NODE_ENV === 'production'`):
  - Static files from `dist/public/`
  - Proper authentication configuration
  - Optimized error handling

## Key Deployment Features

✅ **Dual Environment Support**: Works seamlessly in both development and production  
✅ **Static Asset Management**: Proper handling of HTML/CSS/JS files  
✅ **TypeScript Compilation**: Server-side TypeScript compiled to JavaScript  
✅ **Azure Integration**: Full integration with Azure services  
✅ **Single Page Application**: Proper SPA routing support  
✅ **Build Verification**: Automated checks ensure successful builds  

## Troubleshooting

### Build Issues
- Ensure all dependencies are installed: `npm ci`  
- Check TypeScript compilation: `npm run build:server`
- Verify static files copied: `ls -la dist/public/`

### Runtime Issues  
- Check environment variables are set correctly
- Verify `dist/server.js` exists and is executable
- Ensure static files are accessible at `/dist/public/`

### Azure Deployment Issues
- Review Azure App Service logs
- Verify infrastructure deployment completed successfully
- Check that all required environment variables are configured