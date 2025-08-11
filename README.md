# ByteBark 🐺

ByteBark is a UX-driven Node.js web application that demonstrates Azure OpenAI integration for creating and managing demo data. The application emphasises user experience design principles and showcases GitHub Copilot-powered development workflows with a complete, production-ready codebase.

## 🚀 Quick Start

### Prerequisites
- Node.js (v18 or higher)
- Azure account with OpenAI service enabled
- Azure Cosmos DB instance

### Installation

```bash
# Clone the repository
git clone https://github.com/emmasteel/ByteBark.git
cd ByteBark

# Install dependencies
npm install

# Configure environment variables
cp .env.example .env
# Edit .env with your Azure credentials

# Start the development server (runs both backend and frontend)
npm run dev
```

The application will be available at:
- Frontend: http://localhost:5173
- Backend API: http://localhost:3000/api

## 🎯 Core Technologies

- **Frontend**: React with TypeScript, Vite, and responsive design
- **Backend**: Node.js with Express framework and TypeScript
- **Database**: Azure Cosmos DB with serverless configuration
- **Cloud**: Azure App Services, Azure Application Configuration
- **Infrastructure**: Azure Bicep templates for IaC deployment
- **AI**: Azure OpenAI Service integration (GPT-4)

## 📁 Project Structure

```
ByteBark/
├── src/
│   ├── client/           # React frontend application
│   │   ├── components/   # Reusable UI components
│   │   ├── pages/        # Route components
│   │   ├── services/     # API client services
│   │   └── styles/       # Global styles and CSS
│   ├── server/           # Node.js backend application
│   │   ├── controllers/  # Request handlers
│   │   ├── middleware/   # Express middleware
│   │   ├── routes/       # API route definitions
│   │   ├── services/     # Business logic layer
│   │   └── models/       # Data models and schemas
│   └── types/            # Shared TypeScript types
├── infrastructure/       # Azure Bicep IaC templates
│   ├── modules/          # Reusable Bicep modules
│   ├── parameters/       # Environment-specific parameters
│   └── scripts/          # Deployment automation scripts
└── docs/                 # Comprehensive documentation
```

## 📖 Usage

Once running, ByteBark provides:

- **Demo Management**: Create, edit, and organise demo content with intuitive UI
- **AI Content Generation**: Leverage Azure OpenAI to generate intelligent demo content
- **Real-time Updates**: Seamless data management with Azure Cosmos DB
- **Responsive Design**: Mobile-first approach with modern UX principles
- **Scalable Deployment**: Production-ready Azure infrastructure with monitoring

## 🛠️ Development Commands

```bash
# Development
npm run dev              # Start both client and server in development mode
npm run dev:client       # Start only the frontend development server
npm run dev:server       # Start only the backend development server

# Building
npm run build           # Build both client and server for production
npm run build:client    # Build only the frontend
npm run build:server    # Build only the backend

# Testing & Quality
npm test               # Run tests
npm run lint           # Run ESLint
npm run lint:fix       # Fix linting issues automatically
npm run type-check     # Run TypeScript type checking
npm run format         # Format code with Prettier

# Production
npm start              # Start the production server
```

## 📚 Documentation

For detailed information, please refer to our comprehensive documentation:

- **[Architecture Guide](docs/ARCHITECTURE.md)** - Project structure, development patterns, and design principles
- **[Deployment Guide](docs/DEPLOYMENT.md)** - Azure setup, infrastructure, and deployment instructions  
- **[API Documentation](docs/API.md)** - REST API endpoints and usage examples
- **[Contributing](docs/CONTRIBUTING.md)** - Development setup, testing, and contribution guidelines
- **[Security](docs/SECURITY.md)** - Security best practices and considerations
- **[Performance](docs/PERFORMANCE.md)** - Optimisation guidelines and monitoring
- **[Troubleshooting](docs/TROUBLESHOOTING.md)** - Common issues and solutions

## 🤝 Contributing

We welcome contributions! Please see our [Contributing Guide](docs/CONTRIBUTING.md) for details on how to get started, including:

- Development environment setup
- Code style guidelines
- Testing requirements
- Pull request process

## 📄 License

This project is licensed under the MIT License - see the [LICENSE](LICENSE) file for details.

## 🆘 Support

If you encounter any issues, please check our [Troubleshooting Guide](docs/TROUBLESHOOTING.md) or create an issue on GitHub.

---

*Built with 💙 using Azure OpenAI, React, and modern web technologies.*
