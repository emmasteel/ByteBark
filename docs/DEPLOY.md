# 🐺 ByteBark Azure Deployment Guide

Deploy your complete ByteBark solution to Microsoft Azure in just a few steps!

## 🚀 Quick Deploy (Recommended)

Choose your platform and run the automated deployment script:

### Windows (PowerShell)
```powershell
git clone https://github.com/emmasteel/ByteBark.git
cd ByteBark
.\infrastructure\scripts\Deploy-ByteBark.ps1
```

### Linux/Mac (Bash)
```bash
git clone https://github.com/emmasteel/ByteBark.git
cd ByteBark
./infrastructure/scripts/deploy-bytebark.sh
```

**That's it!** The script will guide you through the entire process with friendly prompts.

## 🎯 What Gets Deployed

Your deployment creates a complete, production-ready environment:

- ✅ **Web Application** (Azure App Service)
- ✅ **AI Demo Data Generator** (Azure OpenAI)
- ✅ **Data Storage** (Azure Cosmos DB)
- ✅ **User Authentication** (Azure AD)
- ✅ **Secure Configuration** (Key Vault & App Config)
- ✅ **Monitoring & Logging** (Application Insights)

## 📋 Before You Start

### Required
- **Azure Account** with active subscription
- **Azure CLI** installed ([Get it here](https://docs.microsoft.com/cli/azure/install-azure-cli))
- **5-10 minutes** of your time

### Recommended Permissions
- **Subscription**: Owner or Contributor
- **Azure AD**: Application Administrator (for authentication setup)

## 🌏 Region Support

**Recommended for Australia:**
- `australiaeast` ✅ (Primary choice)
- `australiasoutheast` ✅ (Backup)

**Other Global Options:**
- `eastus2`, `westeurope`, `southeastasia`, `japaneast`

*The deployment script will show you all available regions*

## 💡 During Deployment

The script will ask you for:

1. **Resource Group Name** - Where to put everything (default: `rg-bytebark-dev`)
2. **Azure Region** - Where to host (default: `australiaeast`)
3. **Resource Prefix** - Unique identifier (default: `bytebark`)
4. **Admin Email** - Your contact email
5. **Environment** - `dev`, `staging`, or `prod`

## ✨ After Deployment

You'll receive:
- 🌐 **Live Application URL** - Ready to use immediately
- 🔑 **Authentication Setup** - Azure AD configured
- 📊 **Monitoring Dashboard** - Application Insights enabled
- 🛡️ **Secure Configuration** - All secrets safely stored

## 🎯 Next Steps

1. **Visit Your App** - Click the provided URL
2. **Generate Demo Data** - Try the AI-powered features
3. **Customise Settings** - Update configuration as needed
4. **Share with Team** - Authentication is ready for multiple users

## 🆘 Need Help?

### Common Solutions
- **Not logged in?** Run `az login` first
- **Permission errors?** Contact your Azure admin
- **Region issues?** Try `australiasoutheast` instead
- **Azure CLI extension errors?** Run PowerShell as Administrator and manually delete `%USERPROFILE%\.azure\cliextensions`

### Windows-Specific Issues
- **WinError 5 (Access Denied)**: This occurs when Azure CLI extensions become corrupted
  - The script will attempt automatic cleanup
  - If issues persist, manually delete the extensions folder and restart your terminal
  - Run `az login --use-device-code` for alternative authentication

### Get Support
- 📖 [Detailed Documentation](infrastructure/README.md)
- 🐛 [Report Issues](https://github.com/emmasteel/ByteBark/issues)
- 💬 [Community Discussions](https://github.com/emmasteel/ByteBark/discussions)

---

**Happy deploying!** 🐺✨

*The ByteBark deployment process is designed to be simple and user-friendly. If you encounter any issues, don't hesitate to reach out for help.*