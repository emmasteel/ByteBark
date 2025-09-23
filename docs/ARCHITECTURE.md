# ByteBark Architecture 🐺

## Overview

ByteBark is a React/Node.js application with Azure integration. Frontend serves from Express backend, featuring demo data generation with Azure OpenAI.

## Project Structure

```
ByteBark/
├── src/
│   ├── client/               # React frontend
│   │   ├── src/             # React application source
│   │   │   ├── components/  # React components
│   │   │   ├── hooks/       # Custom React hooks
│   │   │   ├── services/    # API clients
│   │   │   ├── types/       # TypeScript definitions
│   │   │   └── main.tsx     # React entry point
│   │   ├── css/             # Application styles
│   │   └── index.html       # React HTML template
│   └── server/              # Node.js backend
│       ├── routes/          # API routes
│       ├── services/        # Business logic
│       ├── middleware/      # Express middleware
│       └── server.ts        # Server entry point
├── infrastructure/          # Azure Bicep templates
├── tests/                   # Test files
└── docs/                    # Documentation
```

## Frontend Architecture

### Component Structure

```
src/client/src/
├── components/           # React components
│   ├── App.tsx           # Main app component
│   ├── Header.tsx        # Authentication and site header
│   ├── DataGeneration.tsx    # Demo data generation form
│   ├── DatasetManagement.tsx # Dataset loading and search
│   ├── ExportOptions.tsx     # Format selection and export
│   ├── ResultDisplay.tsx     # Data preview and results
│   ├── ErrorDisplay.tsx      # Reusable error component
│   ├── LoadingSpinner.tsx    # Loading state component
│   └── Footer.tsx            # Site footer
├── hooks/               # Custom React hooks
│   └── useAppContext.tsx     # Global state management
├── services/            # API integration
│   └── api.ts               # API service layer
├── types/               # TypeScript definitions
│   └── index.ts             # Application types
└── main.tsx             # React app entry point
```

### State Management

React Context API manages:
- 🔐 **Authentication**: user login status and profile
- 📊 **Data generation**: generated data and metadata
- 📤 **Export management**: selected format and options
- 📁 **Dataset management**: loaded datasets, search and pagination
- ⏳ **Loading states** and **error handling** per feature

### Key Features

- **Modular components** for clear separation of concerns
- **TypeScript** for type safety
- **Accessibility** (ARIA roles, keyboard navigation)
- **Mobile-first** responsive design

## Technology Stack

### Frontend
- **React 18** with TypeScript
- **Vite** for bundling and dev server
- **Context API** for state management

### Backend
- **Express.js** serving static files and API endpoints
- **Node.js** with TypeScript
- **Azure OpenAI** integration
- **Azure Cosmos DB** for data storage

## Development

### Available Scripts
```bash
npm run dev          # Start both frontend and backend 🚀
npm run server:dev   # Start Node.js backend only (port 3001)
npm run client:dev   # Start React frontend only (port 3000)
npm run build        # Build for production
npm run test         # Run test suite
```

### Development Servers
- **Frontend**: http://localhost:3000 (proxies API to port 3001)
- **Backend**: http://localhost:3001 (API only)
- **Hot Reload**: Enabled for both via Vite and nodemon

### Development Principles
- 🎨 **UX-First**: Always prioritise user experience
- ♿ **Accessibility**: WCAG 2.1 AA compliance
- 📱 **Mobile-First**: Responsive design approach
- ⚡ **Performance**: Optimised for Core Web Vitals

## API Integration

### Key Endpoints
- **POST /api/demo-data/generate** — Generate demo data
- **POST /api/demo-data/export** — Export in various formats
- **POST /api/demo-data/save** — Save to Cosmos DB
- **GET /api/demo-data/datasets** — List saved datasets
- **/auth/*** — Authentication endpoints

## Build Process

1. **Server**: TypeScript compilation using tsc
2. **Client**: Build using Vite
3. **Assets**: Static client files served by Express

## Testing

- **Unit tests** for utilities and business logic
- **Component tests** using React Testing Library
- **Integration tests** for API endpoints
- **E2E tests** for critical user journeys

## Deployment

- **Build**: Produces static files served by Express
- **Target**: Azure App Service
- **Monitoring**: Application Insights and health probes
- **CI/CD**: Automated deployment pipelines

## Environment Requirements

Azure resources needed:
- Azure OpenAI Service instance
- Azure Cosmos DB account
- Azure App Service (production)
- Azure Application Configuration