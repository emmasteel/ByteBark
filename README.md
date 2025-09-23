# Byte Bark 🐺

[![License: CC0-1.0](https://img.shields.io/badge/License-CC0_1.0-lightgrey.svg)](http://creativecommons.org/publicdomain/zero/1.0/)
[![Azure](https://img.shields.io/badge/Azure-0078D4?style=flat&logo=microsoft-azure&logoColor=white)](https://azure.microsoft.com/)
[![OpenAI](https://img.shields.io/badge/OpenAI-412991?style=flat&logo=openai&logoColor=white)](https://openai.com/)

A UX-driven Node.js web application that demonstrates Azure OpenAI integration for creating and managing demo data. Byte Bark showcases modern development workflows powered by GitHub Copilot and emphasises user experience design principles.

## 🎯 Quick Overview

Byte Bark enables users to:
- **Generate Demo Data** 📊: AI-powered realistic data for various use cases
- **Flexible Storage** 💾: Save to Azure Cosmos DB or export for external use  
- **Azure Integration** ☁️: Seamless cloud deployment and services
- **Modern UX** 🎨: Clean, accessible interface with WCAG 2.1 AA compliance

**Target Audience**: Solution Engineers, Pre-Sales Professionals, Developers, and Data Engineers

[![Byte Bark Screenshot](docs/Screenshot-home.png)](https://github.com/emmasteel/ByteBark)

## 🚀 Getting Started

### ⚡ Fast Deploy to Azure (New!)
```bash
git clone https://github.com/emmasteel/ByteBark.git
cd ByteBark

# New: Fast deployment with state management
./infrastructure/scripts/azd-deploy.sh

# Subsequent deployments (80% faster!)
./infrastructure/scripts/azd-deploy.sh --deploy-only    # Code updates only
```

### Traditional Deploy to Azure  
```bash
# Original deployment method (still supported)
./infrastructure/scripts/deploy-bytebark.sh
```

### Local Development
```bash
git clone https://github.com/emmasteel/ByteBark.git
cd ByteBark
npm install
cp .env.example .env
npm run dev
```

The application works in demo mode without Azure services configured.
To enable AI-powered data generation, add your Azure OpenAI details to the `.env` file before running `npm run dev`.

## 📚 Documentation

### Essential Guides
- **[🚀 Deployment Guide](docs/DEPLOY.md)** - Azure deployment and cloud setup
- **[💻 Local Setup Guide](docs/SETUP.md)** - Development environment and local installation
- **[🏗️ Architecture Guide](docs/ARCHITECTURE.md)** - Project structure, scripts, and development principles

### Additional Resources  
- **[🏗️ Technology Stack](docs/TECHNOLOGY_STACK.md)** - Architecture and technology choices
- **[🤝 Contributing Guide](docs/CONTRIBUTING.md)** - How to contribute and coding standards
- **[🔒 Authentication](docs/AUTHENTICATION.md)** - User authentication setup
- **[📋 API Documentation](docs/API.md)** - API endpoints and usage
- **[🧪 Testing Guide](docs/TESTING.md)** - Testing strategies and setup
- **[🐕 About Byte Bark](docs/ABOUT.md)** - Project philosophy and inspiration

## 📄 License

Released under [CC0 1.0 Universal](LICENSE) license - copy, modify, and distribute freely.

## 📞 Support

- 📚 [Documentation](docs/)
- 🐛 [Issues](https://github.com/emmasteel/ByteBark/issues)
- 💬 [Discussions](https://github.com/emmasteel/ByteBark/discussions)
