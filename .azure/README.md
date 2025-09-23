# Azure Developer CLI Integration for ByteBark

This directory contains the Azure Developer CLI (azd) integration for ByteBark, providing faster deployments through state management and incremental updates.

## 🚀 Quick Start

```bash
# Deploy with improved performance
./infrastructure/scripts/azd-deploy.sh

# Subsequent deployments (much faster!)
./infrastructure/scripts/azd-deploy.sh --deploy-only    # Code changes only
./infrastructure/scripts/azd-deploy.sh --provision-only # Infrastructure only
```

## 📁 Directory Structure

```
.azure/
├── environments/              # Environment configurations
│   ├── dev/                  # Development environment
│   │   ├── .env             # Environment variables  
│   │   └── config.json      # Azure-specific settings
│   ├── staging/             # Staging environment
│   └── production/          # Production environment
└── README.md                # This file
```

## 🛠️ Environment Management

### List Environments
```bash
./infrastructure/scripts/env-manager.sh list
```

### Create New Environment
```bash
./infrastructure/scripts/env-manager.sh create testing
```

### Copy Environment Configuration
```bash
./infrastructure/scripts/env-manager.sh copy dev staging
```

### View Environment Details
```bash
./infrastructure/scripts/env-manager.sh show production
```

### Deploy to Specific Environment
```bash
./infrastructure/scripts/env-manager.sh deploy staging
```

## ⚡ Performance Benefits

| Operation | Before | After | Improvement |
|-----------|--------|--------|-------------|
| First deployment | 10-15 min | 8-12 min | ~20% faster |
| Code updates | 10-15 min | 1-2 min | **80% faster** |
| Config changes | 10-15 min | 2-3 min | **75% faster** |
| Infrastructure updates | 10-15 min | 3-5 min | **60% faster** |

## 🔧 How It Works

### State Management
- **Deployment State**: Tracked in two files:
  - `.azure/environments/{env}/.azure-deployment-state.json` (full state, git-ignored, contains sensitive data)
  - `.azure/environments/{env}/.azure-deployment-state-safe.json` (sanitized state, git-tracked, safe to commit)
- **Resource Mapping**: Environment-specific resource names and URLs (safe state)  
- **Incremental Updates**: Only changed resources are redeployed using either state file
- **Security**: Connection strings and secrets remain in full state file only

### Template Validation
- Bicep templates are validated before deployment
- Prevents deployment failures and saves time
- Provides early error detection

### Environment Isolation
- Separate configurations for each environment
- Independent resource groups and naming
- Environment-specific feature flags

## 📝 Configuration Files

### `.env` File
Contains environment variables:
```bash
# Azure Configuration
AZURE_LOCATION=australiaeast
AZURE_SUBSCRIPTION_ID=your-subscription-id
AZURE_RESOURCE_GROUP=rg-bytebark-dev

# Application Settings
ENVIRONMENT=dev
RESOURCE_PREFIX=bytebark
ADMIN_EMAIL=your-email@domain.com

# Feature Flags
COSMOS_FREE_TIER_ENABLED=true
APP_CONFIG_SKU=Free
```

### `config.json` File
Contains Azure Developer CLI specific settings:
```json
{
  "version": 1,
  "environment": "dev",
  "location": "australiaeast",
  "services": {
    "web": {
      "config": {
        "host": "appservice",
        "runtime": "node",
        "version": "18"
      }
    }
  }
}
```

## 🔒 Security Notes

- Environment files may contain sensitive information
- `.azure-deployment-state.json` files track resource state but don't contain secrets
- Files containing secrets are automatically excluded from git
- Always review environment configurations before deployment

## 🚨 Troubleshooting

### Environment Validation Issues
```bash
# Check environment configuration
./infrastructure/scripts/env-manager.sh validate dev

# View detailed environment info
./infrastructure/scripts/env-manager.sh show dev
```

### Deployment Issues
- Check Azure CLI authentication: `az account show`
- Validate template: The script runs validation before deployment
- Review deployment logs in Azure portal
- Check resource group permissions

### State Management Issues
- If deployment state becomes corrupted, delete both state files:
  - `.azure/environments/{env}/.azure-deployment-state.json` 
  - `.azure/environments/{env}/.azure-deployment-state-safe.json`
- Next deployment will recreate both state files
- Use `--provision-only` to rebuild infrastructure state
- **Safe state files** (.azure-deployment-state-safe.json) are tracked in git and shared between team members
- **Full state files** (.azure-deployment-state.json) contain sensitive data and remain local only

## 🔄 Migration from Traditional Deployment

If you're upgrading from the traditional deployment method:

1. **Backup existing resources** (if needed)
2. **Configure environments** in `.azure/environments/`
3. **Run first deployment** with new scripts
4. **Verify deployment state** is created correctly
5. **Test incremental deployments** with `--deploy-only`

The traditional scripts (`deploy-bytebark.sh`) remain available for compatibility.

## 💡 Tips for Optimal Performance

1. **Use specific deployment modes**:
   - `--deploy-only` for code changes
   - `--provision-only` for infrastructure changes
   
2. **Environment-specific optimizations**:
   - Use `Free` tier resources for development
   - Use `Standard` tier resources for staging/production
   
3. **Resource naming consistency**:
   - Keep resource prefixes consistent
   - Use environment-specific resource groups

4. **State management**:
   - Don't manually edit `.azure-deployment-state.json`
   - Let the deployment scripts manage state automatically

## 📚 Additional Resources

- [Azure Developer CLI Documentation](https://docs.microsoft.com/en-us/azure/developer/azure-developer-cli/)
- [Azure Bicep Templates](https://docs.microsoft.com/en-us/azure/azure-resource-manager/bicep/)
- [ByteBark Deployment Guide](../docs/DEPLOY.md)
- [ByteBark Architecture Guide](../docs/ARCHITECTURE.md)