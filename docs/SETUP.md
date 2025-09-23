# Local Development Setup 🐺

Get ByteBark running locally in under 5 minutes!

## 🚀 Quick Start

```bash
git clone https://github.com/emmasteel/ByteBark.git
cd ByteBark
npm install
cp .env.example .env
npm run dev
```

Open **http://localhost:3001** - that's it!

## 📋 Prerequisites

- **Node.js** (v18 or later) - [Download here](https://nodejs.org/)
- **Git** for cloning the repository

## ⚙️ Configuration (Optional)

ByteBark works immediately in **demo mode**. To enable AI-powered data generation:

1. **Get Azure OpenAI access** (optional)
2. **Update `.env` file**:
```env
AZURE_OPENAI_API_KEY=your_api_key
AZURE_OPENAI_ENDPOINT=https://your-resource.openai.azure.com/
AZURE_OPENAI_DEPLOYMENT_NAME=your_deployment
```

3. **Restart the server**: `npm run dev`

## 🎯 Operating Modes

### Demo Mode (Default)
- ✅ **No configuration required**
- ✅ Generates realistic mock data 
- ✅ Recognizes common patterns (employee, product, customer)
- ✅ Perfect for testing and demos

### Azure OpenAI Mode  
- 🤖 **Real AI-powered generation**
- 🎯 More creative and varied output
- 📊 Follows complex specifications
- ☁️ Requires Azure OpenAI service

## 🛠️ Development Scripts

```bash
npm run dev          # Start with hot reload
npm run build        # Build for production  
npm run start        # Start production server
npm run test         # Run tests
```

## 🔧 Advanced Configuration

Add to your `.env` file for additional features:

```env
# Cosmos DB (for data saving)
COSMOS_DB_ENDPOINT=https://your-cosmos.documents.azure.com:443/
COSMOS_DB_KEY=your_primary_key
COSMOS_DB_DATABASE_ID=bytebark
COSMOS_DB_CONTAINER_ID=datasets

# Custom port
PORT=3001
NODE_ENV=development
```

## 🆘 Troubleshooting

**Server won't start:**
- Check Node.js version: `node --version` (needs v18+)
- Ensure port 3001 is available
- Run `npm install` to reinstall dependencies

**Demo data not generating:**
- Check browser console for errors
- Verify prompt is not empty and count is 1-100

**Want real AI:**
1. Set up Azure OpenAI service in Azure Portal
2. Create a model deployment (gpt-35-turbo or gpt-4)
3. Update `.env` with your credentials
4. Restart server

## 📚 What's Next?

- **[🚀 Deploy to Azure](DEPLOY.md)** - Production deployment
- **[🏗️ Architecture Guide](ARCHITECTURE.md)** - Detailed project info
- **[🤝 Contributing](CONTRIBUTING.md)** - Join the development