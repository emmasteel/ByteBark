# Deployment Guide 🚀

This guide covers deploying ByteBark to Azure using Infrastructure as Code with Bicep templates.

## Prerequisites

- Azure CLI installed and configured
- Azure subscription with appropriate permissions
- Resource Group created
- Azure OpenAI service provisioned

## Environment Setup

### Azure Resources Required

- **Azure App Service**: Hosts the Node.js application
- **Azure Cosmos DB**: NoSQL database for demo data storage
- **Azure OpenAI Service**: AI integration for content generation
- **Azure Application Configuration**: Centralised configuration management
- **Application Insights**: Monitoring and telemetry

## Infrastructure Deployment

### Using Bicep Templates

1. **Navigate to the infrastructure directory**:
   ```bash
   cd infrastructure
   ```

2. **Review and update parameters**:
   ```bash
   # Edit parameters for your environment
   cp parameters/dev.json parameters/myenv.json
   nano parameters/myenv.json
   ```

3. **Deploy the infrastructure**:
   ```bash
   # Deploy to Azure
   az deployment group create \
     --resource-group myResourceGroup \
     --template-file main.bicep \
     --parameters @parameters/myenv.json
   ```

### Manual Azure Portal Setup

If you prefer using the Azure Portal:

1. **Create App Service**:
   - Runtime: Node.js 18 LTS
   - Operating System: Linux
   - Plan: Basic B1 or higher

2. **Create Cosmos DB**:
   - API: Core (SQL)
   - Consistency Level: Session
   - Enable serverless for development

3. **Configure OpenAI Service**:
   - Ensure GPT-4 or GPT-3.5-turbo deployment
   - Note the endpoint and keys

## Application Configuration

### Environment Variables

Configure the following environment variables in your App Service:

```bash
# Database
COSMOS_DB_ENDPOINT=https://your-cosmosdb.documents.azure.com:443/
COSMOS_DB_KEY=your-cosmos-key
COSMOS_DB_DATABASE_ID=bytebark

# Azure OpenAI
OPENAI_API_ENDPOINT=https://your-openai.openai.azure.com/
OPENAI_API_KEY=your-openai-key
OPENAI_DEPLOYMENT_NAME=your-gpt-deployment

# Application
NODE_ENV=production
PORT=8000
APP_NAME=ByteBark
```

### Application Settings

In Azure App Service Configuration:

1. Set `SCM_DO_BUILD_DURING_DEPLOYMENT=true`
2. Configure startup command: `npm start`
3. Enable Application Insights integration

## Deployment Methods

### GitHub Actions (Recommended)

Set up continuous deployment with GitHub Actions:

```yaml
name: Deploy to Azure App Service

on:
  push:
    branches: [ main ]

jobs:
  deploy:
    runs-on: ubuntu-latest
    steps:
    - uses: actions/checkout@v2
    
    - name: Setup Node.js
      uses: actions/setup-node@v2
      with:
        node-version: '18'
        
    - name: Install dependencies
      run: npm ci
      
    - name: Build application
      run: npm run build
      
    - name: Deploy to Azure App Service
      uses: azure/webapps-deploy@v2
      with:
        app-name: your-app-name
        publish-profile: ${{ secrets.AZURE_WEBAPP_PUBLISH_PROFILE }}
```

### Azure CLI Deployment

```bash
# Build the application
npm run build

# Create deployment package
zip -r deployment.zip . -x "node_modules/*" ".git/*"

# Deploy to App Service
az webapp deployment source config-zip \
  --resource-group myResourceGroup \
  --name myAppService \
  --src deployment.zip
```

## Post-Deployment Verification

### Health Checks

1. **Application Health**:
   ```bash
   curl https://your-app.azurewebsites.net/health
   ```

2. **Database Connectivity**:
   - Check Application Insights for connection logs
   - Verify Cosmos DB metrics in Azure Portal

3. **OpenAI Integration**:
   - Test AI endpoints through the application UI
   - Monitor token usage in Azure OpenAI metrics

### Monitoring Setup

- **Application Insights**: Automatic performance and error monitoring
- **Log Stream**: Real-time application logs via Azure Portal
- **Alerts**: Configure alerts for high error rates or performance issues

## Scaling Considerations

### Horizontal Scaling
- Configure auto-scaling rules based on CPU/memory usage
- Consider Azure Functions for event-driven workloads

### Performance Optimisation
- Enable CDN for static assets
- Implement Redis cache for frequently accessed data
- Optimise Cosmos DB queries with proper indexing

## Security Configuration

### Network Security
- Configure App Service to accept HTTPS only
- Set up custom domains with SSL certificates
- Consider VNet integration for enhanced security

### Authentication
- Configure Azure AD integration if required
- Implement API key management for external access
- Use managed identities for Azure service connections

---

← [Architecture Guide](ARCHITECTURE.md) | [Back to README](../README.md) | [Next: API Documentation](API.md) →