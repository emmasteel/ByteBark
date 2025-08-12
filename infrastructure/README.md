# ByteBark Infrastructure as Code 🐺

This directory contains Infrastructure as Code (IaC) templates and scripts for deploying the complete ByteBark solution to Microsoft Azure. The deployment is designed to be user-friendly and accessible regardless of technical skill level.

## 🏗️ Architecture Overview

The ByteBark infrastructure consists of the following Azure services:

- **Azure App Service**: Hosts the Node.js web application
- **Azure OpenAI Service**: Provides AI-powered demo data generation
- **Azure Cosmos DB**: Stores generated datasets and user sessions
- **Azure AD App Registration**: Handles user authentication
- **Azure Key Vault**: Securely stores application secrets
- **Azure App Configuration**: Centralised configuration management
- **Application Insights**: Application monitoring and telemetry
- **Log Analytics Workspace**: Centralized logging

## 📁 Directory Structure

```
infrastructure/
├── main.bicep                    # Main orchestration template
├── modules/                      # Reusable Bicep modules
│   ├── appservice.bicep         # Azure App Service and related resources
│   ├── cosmosdb.bicep           # Azure Cosmos DB with containers
│   ├── openai.bicep             # Azure OpenAI Service with model deployment
│   ├── keyvault.bicep           # Azure Key Vault for secrets
│   ├── appconfig.bicep          # Azure App Configuration service
│   └── ad-app.bicep             # Azure AD App Registration helper
├── parameters/                   # Environment-specific parameters
│   ├── dev.parameters.json      # Development environment parameters
│   └── prod.parameters.json     # Production environment parameters
├── scripts/                      # Deployment scripts
│   ├── Deploy-ByteBark.ps1      # PowerShell deployment script (Windows)
│   ├── deploy-bytebark.sh       # Bash deployment script (Linux/Mac)
│   └── deploy-code.sh           # Code deployment script
└── README.md                    # This file
```

## 🚀 Quick Start

### Option 1: Windows (PowerShell)

```powershell
# Clone the repository
git clone https://github.com/emmasteel/ByteBark.git
cd ByteBark

# Run the deployment script
.\infrastructure\scripts\Deploy-ByteBark.ps1
```

### Option 2: Linux/Mac (Bash)

```bash
# Clone the repository
git clone https://github.com/emmasteel/ByteBark.git
cd ByteBark

# Run the deployment script
./infrastructure/scripts/deploy-bytebark.sh
```

### Option 3: Advanced Users (Azure CLI + Bicep)

```bash
# Deploy directly with Azure CLI
az deployment group create \
    --resource-group "rg-bytebark-dev" \
    --template-file "infrastructure/main.bicep" \
    --parameters "infrastructure/parameters/dev.parameters.json"
```

## 🛠️ Prerequisites

### Required Tools

- **Azure CLI** (v2.50.0 or later)
  - [Installation Guide](https://docs.microsoft.com/cli/azure/install-azure-cli)
- **Active Azure Subscription**
  - With Owner or Contributor permissions
- **Git** (for cloning the repository)

### Recommended Tools

- **jq** (for JSON processing in bash scripts)
  - Linux: `sudo apt-get install jq`
  - Mac: `brew install jq`
  - Windows: Available through chocolatey or manual installation

### Azure Permissions Required

The deployment requires the following Azure permissions:

- **Subscription level**: Contributor or Owner
- **Azure AD**: Application Administrator (for app registration)
- **Resource Groups**: Full access to create and manage resources

## ⚙️ Configuration Options

The deployment scripts will prompt you for the following configuration:

### Required Parameters

| Parameter | Description | Default | Example |
|-----------|-------------|---------|---------|
| **Resource Group** | Name for the resource group | `rg-{prefix}-{env}` | `rg-bytebark-dev` |
| **Location** | Azure region for deployment | `australiaeast` | `australiaeast` |
| **Resource Prefix** | Prefix for resource names (3-8 chars) | `bytebark` | `mybark` |
| **Admin Email** | Administrator email address | - | `admin@company.com` |
| **Environment** | Target environment | `dev` | `dev`, `staging`, `prod` |

### Supported Regions

The template supports deployment to all major Azure regions, with special optimisation for:

- **Australia East** ✅ (Primary recommendation)
- **Australia Southeast** ✅ 
- **East US 2** ✅
- **West Europe** ✅
- **Southeast Asia** ✅

*Note: Ensure your chosen region supports Azure OpenAI Service*

## 🎯 Environment-Specific Configurations

### Development Environment (`dev`)
- **Cosmos DB**: Serverless mode with free tier
- **App Service**: Basic B1 pricing tier
- **OpenAI**: Standard pricing with 10 TPM capacity
- **Key Vault**: No purge protection for easier cleanup
- **Monitoring**: 30-day log retention

### Production Environment (`prod`)
- **Cosmos DB**: Provisioned throughput (1000 RU/s)
- **App Service**: Premium P1v3 with staging slot
- **OpenAI**: Standard pricing with 30 TPM capacity + GPT-4 model
- **Key Vault**: Purge protection enabled
- **Monitoring**: 90-day log retention
- **High Availability**: Zone redundancy where available

## 🔒 Security Features

### Secrets Management
- All sensitive values stored in **Azure Key Vault**
- Web application uses **Managed Identity** for secret access
- **No hardcoded credentials** in application code

### Network Security
- **HTTPS-only** traffic enforced on App Service
- **TLS 1.2** minimum version required
- **Azure AD** integration for user authentication
- **CORS** properly configured for web requests

### Access Control
- **Least privilege** access patterns
- **Managed Identity** for service-to-service authentication
- **Azure AD App Registration** with minimal required permissions

## 📊 Monitoring and Observability

The deployment includes comprehensive monitoring:

- **Application Insights**: Real-time application monitoring
- **Log Analytics**: Centralized log aggregation
- **Health Checks**: Built-in endpoint monitoring
- **Custom Metrics**: Demo data generation metrics
- **Alerts**: Configurable alerts for key metrics

## 🚀 Post-Deployment Steps

After successful infrastructure deployment:

### 1. Deploy Application Code
```bash
# Build and deploy the application code
./infrastructure/scripts/deploy-code.sh <web-app-name> <resource-group>
```

### 2. Configure Azure AD Permissions (Optional)
If your organisation requires additional permissions:
- Navigate to Azure AD > App registrations
- Find your ByteBark app registration
- Configure additional API permissions as needed

### 3. Customise Configuration
Access Azure App Configuration to modify:
- Application settings and feature flags
- UI customisation options
- Rate limiting and capacity settings

### 4. Verify Deployment
- Visit the deployed web application URL
- Test authentication flow
- Generate sample demo data
- Check monitoring dashboards

## 🔧 Troubleshooting

### Common Issues and Solutions

#### Authentication Errors
```
Error: Insufficient privileges to complete the operation
```
**Solution**: Ensure you have Owner/Contributor permissions and Application Administrator role in Azure AD.

#### Region Availability
```
Error: Service not available in specified region
```
**Solution**: Choose a different region that supports all required services, especially Azure OpenAI.

#### Resource Naming Conflicts
```
Error: Resource name already exists
```
**Solution**: Use a different resource prefix or check for existing resources with the same names.

#### Key Vault Access Issues
```
Error: Access denied to Key Vault
```
**Solution**: The deployment script automatically configures access policies. Wait a few minutes and restart the web app.

### Getting Help

1. **Check the deployment logs** in Azure Portal > Resource Group > Deployments
2. **Review Application Insights** for runtime issues
3. **Check Azure Service Health** for regional service issues
4. **Consult the troubleshooting section** in the main README.md

## 🔄 Updates and Maintenance

### Updating the Infrastructure
To update existing infrastructure:
```bash
# Re-run the deployment script
./infrastructure/scripts/deploy-bytebark.sh --environment prod
```

### Updating Application Code
To deploy code changes:
```bash
# Deploy updated application code
./infrastructure/scripts/deploy-code.sh <web-app-name> <resource-group>
```

### Backup and Recovery
- **Cosmos DB**: Automatic backups with configurable retention
- **Key Vault**: Soft delete protection with 90-day retention
- **App Service**: Built-in backup options available
- **Configuration**: Stored in source control and App Configuration service

## 💰 Cost Estimation

### Development Environment (~$50-100/month)
- App Service Basic B1: ~$15/month
- Cosmos DB Serverless: ~$10-20/month (usage-based)
- Azure OpenAI: ~$10-30/month (usage-based)
- Other services: ~$15-30/month

### Production Environment (~$200-500/month)
- App Service Premium P1v3: ~$80/month
- Cosmos DB Provisioned: ~$60-120/month
- Azure OpenAI with GPT-4: ~$50-200/month (usage-based)
- Other services: ~$30-50/month

*Costs vary based on usage patterns and regional pricing*

## 🎉 Success!

Once deployment is complete, you'll have a fully functional ByteBark application with:

✅ **Secure Authentication** via Azure AD  
✅ **AI-Powered Data Generation** via Azure OpenAI  
✅ **Persistent Data Storage** via Cosmos DB  
✅ **Scalable Web Hosting** via App Service  
✅ **Professional Monitoring** via Application Insights  
✅ **Enterprise Security** via Key Vault and Managed Identity  

**Happy demo data generation!** 🐺✨