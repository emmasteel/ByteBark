# Byte Bark - Local Development Setup 🐺

## Quick Start Guide

This is the base Byte Bark application for local development and testing.

### Prerequisites
- Node.js (v18 or later)
- Azure OpenAI Service deployed (optional - app works in demo mode without it)

### Environment Setup

1. Copy the environment template:
```bash
cp .env.example .env
```

2. Edit `.env` with your Azure OpenAI configuration (optional):
```env
AZURE_OPENAI_API_KEY=your_azure_openai_api_key_here
AZURE_OPENAI_ENDPOINT=https://your-resource-name.openai.azure.com/
AZURE_OPENAI_DEPLOYMENT_NAME=your_deployment_name_here
AZURE_OPENAI_API_VERSION=2024-02-01
PORT=3001
NODE_ENV=development
```

**Note:** The application works in demo mode even without Azure OpenAI configuration!

### Installation & Running

1. Install dependencies:
```bash
npm install
```

2. Start the development server:
```bash
npm run dev
```

3. Open your browser to: **http://localhost:3001**

The application will start immediately and display the demo data generator interface.

## Demo Mode vs Azure OpenAI Mode

### Demo Mode (Default)
When Azure OpenAI is not configured, the application automatically runs in demo mode:
- ✅ Generates realistic mock data based on your prompts
- ✅ Recognises patterns like "employee", "product", "customer" etc.
- ✅ Perfect for testing the UI and understanding functionality
- ✅ No external dependencies required

### Azure OpenAI Mode  
When properly configured with Azure OpenAI:
- 🤖 Uses real AI to generate custom demo data
- 🎯 More variety and creativity in generated data
- 📊 Follows your exact specifications more precisely
- ☁️ Requires active Azure OpenAI deployment

## Features

The application includes:

- **Clean UI**: Responsive design with mobile-first approach
- **Flexible Input**: Text prompt describing your data needs
- **Count Control**: Generate 1-100 items at once
- **Real-time Generation**: Live updates with loading states
- **JSON Output**: Formatted display of generated data
- **Error Handling**: User-friendly error messages
- **Health Checks**: Monitor service status
- **WCAG Compliance**: Accessibility features built-in

### Project Structure

```
ByteBark/
├── src/
│   ├── server/           # Node.js/Express backend
│   │   ├── server.ts     # Main server file
│   │   ├── routes/       # API routes
│   │   └── services/     # Business logic (OpenAI integration)
│   └── client/
│       └── public/       # Static HTML frontend
│           └── index.html # Single-page application
├── .env.example          # Environment template
├── SETUP.md             # This file
├── nodemon.json         # Development configuration
└── package.json         # Dependencies and scripts
```

### API Endpoints

- `GET /api/health` - Server health check
- `GET /api/demo-data/health` - Demo data service status
- `POST /api/demo-data/generate` - Generate demo data

### Usage Examples

**Employee Data:**
```
Prompt: "Employee records with names, departments, and salaries"
Count: 5
```

**Product Data:**
```  
Prompt: "E-commerce products with names, prices, and categories"
Count: 10
```

**Customer Data:**
```
Prompt: "Customer contact information with names and addresses"
Count: 3
```

**Custom Data:**
```
Prompt: "Restaurant menu items with descriptions and prices"
Count: 8
```

### Development Scripts

```bash
npm run dev          # Start development server with hot reload
npm run build        # Build for production  
npm run start        # Start production server
npm install          # Install dependencies
```

### Troubleshooting

**Server won't start:**
- Check Node.js version (requires v18+)
- Run `npm install` to ensure dependencies are installed
- Check if port 3001 is available

**Demo data not generating:**
- Check browser console for error messages
- Verify the prompt is not empty
- Ensure count is between 1 and 100

**Want to use real AI:**
1. Deploy Azure OpenAI service in Azure Portal
2. Create a model deployment (e.g., gpt-35-turbo or gpt-4)
3. Update `.env` file with your endpoint, API key, and deployment name
4. Restart the server with `npm run dev`

### What's Next?

This base application is ready for enhancement with:
- 🔐 User authentication system
- 💾 Data persistence to Azure Cosmos DB  
- 📤 Export functionality (CSV, JSON, Excel)
- 🎨 Advanced UI theming
- 📊 Analytics dashboard
- 🌐 API integration capabilities
- 👥 Multi-user collaboration features

The current implementation provides a solid foundation for these future features while being fully functional for immediate testing and demonstration purposes.

---

**Happy demo data generation!** 🐺✨