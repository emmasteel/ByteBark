# Byte Bark 🐺

[![License: CC0-1.0](https://img.shields.io/badge/License-CC0_1.0-lightgrey.svg)](http://creativecommons.org/publicdomain/zero/1.0/)
[![Azure](https://img.shields.io/badge/Azure-0078D4?style=flat&logo=microsoft-azure&logoColor=white)](https://azure.microsoft.com/)
[![OpenAI](https://img.shields.io/badge/OpenAI-412991?style=flat&logo=openai&logoColor=white)](https://openai.com/)

A UX-driven Node.js web application that demonstrates Azure OpenAI integration for creating and managing demo data. Byte Bark showcases modern development workflows powered by GitHub Copilot and emphasises user experience design principles.

## 🎯 Project Overview

Byte Bark is designed to be an intuitive web application where users can:

- **Generate Demo Data** 📊: Leverage Azure OpenAI models to create realistic dummy data for various use cases
- **Flexible Storage Options** 💾: Save generated data to Azure Cosmos DB or export it for external use  
- **Seamless Azure Integration** ☁️: Utilise Azure App Services, Application Configuration, and other Azure resources
- **Demonstrate AI Integration** 🤖: Showcase practical implementation of Azure OpenAI services in a real-world application

## 🎪 Who Is This For?

- **Solution Engineers & Pre-Sales Professionals** who need compelling demo data and want to demonstrate AI and App design capabilities to clients and stakeholders
- **Developers** learning to integrate Azure OpenAI services into web applications
- **Data Engineers** needing realistic demo data for testing and development

## ✨ Key Features

### Current Roadmap
- 🔐 **User Authentication**: Secure login system for personalised experiences
- 🎨 **Intuitive UI**: Clean, responsive interface with accessibility compliance (WCAG 2.1 AA)
- 🧠 **AI-Powered Generation**: Create various types of demo data using Azure OpenAI
- 📤 **Export Options**: Download generated data in multiple formats
- 🗄️ **Cloud Storage**: Save and manage data sets in Azure Cosmos DB
- 📊 **Data Management**: View, edit, and organise your generated data
- 🌐 **Progressive Web App**: Responsive design with offline capabilities

### Future Enhancements
- 📈 **Analytics Dashboard**: Insights into data generation patterns
- 🔗 **API Integration**: RESTful APIs for programmatic access
- 🎛️ **Advanced Customisation**: Fine-tune data generation parameters
- 👥 **Collaboration Features**: Share and collaborate on data sets

## 🏗️ Technology Stack

Byte Bark is built with modern web technologies and Azure cloud services. For detailed information about our technology choices, see [Technology Stack](docs/TECHNOLOGY_STACK.md).

## 🚀 Getting Started

### Quick Deploy to Azure ☁️

Deploy ByteBark to Azure in just a few commands:

```bash
git clone https://github.com/emmasteel/ByteBark.git
cd ByteBark
./infrastructure/scripts/deploy-bytebark.sh
```

**For detailed deployment instructions, see [DEPLOY.md](DEPLOY.md)**

### Local Development Setup 💻

#### Prerequisites
- Node.js (v18 or later)
- Azure subscription (optional - app works in demo mode without it)
- Git

### Azure Cosmos DB Setup (Optional)

To enable dataset saving functionality, you'll need to provision an Azure Cosmos DB account.

**For automated setup, use our deployment scripts in [DEPLOY.md](DEPLOY.md).**

#### Manual Setup (Advanced Users)

#### 1. Create Cosmos DB Account
```bash
# Using Azure CLI (replace placeholders with your values)
az cosmosdb create \
  --resource-group myResourceGroup \
  --name myCosmosDBAccount \
  --kind GlobalDocumentDB \
  --locations regionName=australiaeast failoverPriority=0 isZoneRedundant=False
```

#### 2. Create Database and Container
```bash
# Create database
az cosmosdb sql database create \
  --account-name myCosmosDBAccount \
  --resource-group myResourceGroup \
  --name bytebark

# Create container with partition key
az cosmosdb sql container create \
  --account-name myCosmosDBAccount \
  --resource-group myResourceGroup \
  --database-name bytebark \
  --name datasets \
  --partition-key-path "/partitionKey" \
  --throughput 400
```

#### 3. Get Connection Details
```bash
# Get the endpoint and key
az cosmosdb show \
  --name myCosmosDBAccount \
  --resource-group myResourceGroup \
  --query "documentEndpoint" -o tsv

az cosmosdb keys list \
  --name myCosmosDBAccount \
  --resource-group myResourceGroup \
  --query "primaryMasterKey" -o tsv
```

**Note:** Without Cosmos DB configuration, the application will still work perfectly for generating demo data, but the save functionality will be disabled.

### Local Installation
```bash
# Clone the repository
git clone https://github.com/emmasteel/ByteBark.git
cd ByteBark

# Install dependencies
npm install

# Set up environment variables
cp .env.example .env
# Edit .env with your Azure configuration
# For full functionality, configure both Azure OpenAI and Cosmos DB

# Start development server
npm run dev
```

The application will work in different modes depending on your configuration:
- **Full Mode**: Both Azure OpenAI and Cosmos DB configured - AI-powered generation with data saving
- **AI Mode**: Only Azure OpenAI configured - AI-powered generation without saving
- **Demo Mode**: Neither configured - Mock data generation only

## 🛠️ Development

For detailed development information including project structure, available scripts, environment setup, and development principles, see [Development Guide](docs/DEVELOPMENT.md).

## 🤝 Contributing

We welcome contributions! Please see our [Contributing Guide](docs/CONTRIBUTING.md) for detailed information on how to get started, coding standards, and development setup.

## 📄 License

This project is released into the public domain under the [CC0 1.0 Universal](LICENSE) license. You can copy, modify, distribute and perform the work, even for commercial purposes, all without asking permission.

## 🐕 About

Learn more about the inspiration behind Byte Bark and our project philosophy in [About Byte Bark](docs/ABOUT.md).

## 📞 Support

- 📚 [Documentation](docs/)
- 🐛 [Issue Tracker](https://github.com/emmasteel/ByteBark/issues)
- 💬 [Discussions](https://github.com/emmasteel/ByteBark/discussions)

---
