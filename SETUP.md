# Byte Bark - Local Development Setup

## Quick Start Guide

This is the base Byte Bark application for local development and testing.

### Prerequisites
- Node.js (v18 or later)
- Azure OpenAI Service deployed (manually set up)

### Environment Setup

1. Copy the environment template:
```bash
cp .env.example .env
```

2. Edit `.env` with your Azure OpenAI configuration:
```env
AZURE_OPENAI_API_KEY=your_azure_openai_api_key_here
AZURE_OPENAI_ENDPOINT=https://your-resource-name.openai.azure.com/
AZURE_OPENAI_DEPLOYMENT_NAME=your_deployment_name_here
AZURE_OPENAI_API_VERSION=2024-02-01
PORT=3001
NODE_ENV=development
```

### Installation & Running

1. Install dependencies:
```bash
npm install
```

2. Start the development server:
```bash
npm run dev
```

This will start:
- Backend server on http://localhost:3001
- Frontend development server on http://localhost:3000

### Features

The application includes:

- **Demo Data Generator UI**: Clean, responsive interface
- **Azure OpenAI Integration**: Generate realistic demo data using AI
- **Flexible Input**: Text prompt and count selection
- **JSON Output**: View generated data in formatted JSON
- **Error Handling**: User-friendly error messages
- **Health Checks**: API endpoints to verify service status

### Project Structure

```
ByteBark/
├── src/
│   ├── server/           # Node.js/Express backend
│   │   ├── server.ts     # Main server file
│   │   ├── routes/       # API routes
│   │   └── services/     # Business logic
│   └── client/           # React frontend
│       ├── src/
│       │   ├── components/
│       │   ├── pages/
│       │   └── services/
│       └── public/
├── .env.example          # Environment template
└── package.json          # Dependencies
```

### API Endpoints

- `GET /api/health` - Server health check
- `GET /api/demo-data/health` - OpenAI service health check
- `POST /api/demo-data/generate` - Generate demo data

### Usage

1. Enter a description of what kind of demo data you need
2. Specify how many items (1-100)
3. Click "Generate Demo Data"
4. View the results in the output section

Example prompts:
- "Employee records with names, departments, and salaries"
- "E-commerce products with names, prices, and categories"
- "Customer contact information with addresses"

### Troubleshooting

If you see configuration errors:
1. Check your `.env` file has all required values
2. Verify your Azure OpenAI service is deployed and accessible
3. Ensure the deployment name matches your Azure OpenAI model deployment

### Future Enhancements

This is the foundation for future features including:
- User authentication
- Data persistence to Cosmos DB
- Export functionality
- Advanced customisation options
- Collaboration features