# Development Guide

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
└── docs/                    # Additional documentation
```

## Available Scripts
```bash
npm run dev          # Start development servers (React + Node.js)
npm run server:dev   # Start Node.js backend only (port 3001)
npm run client:dev   # Start React frontend only (port 3000)
npm run build        # Build for production
npm run test         # Run test suite
npm run lint         # Run ESLint
npm run format       # Format code with Prettier
npm run type-check   # TypeScript type checking
```

## Development Mode

### Frontend Development (React)
- **Port**: 3000
- **URL**: http://localhost:3000
- **Hot Reload**: Enabled via Vite
- **API Proxy**: Automatically forwards `/api` and `/auth` requests to port 3001

### Backend Development (Node.js)
- **Port**: 3001
- **URL**: http://localhost:3001 (API only)
- **Hot Reload**: Enabled via nodemon

### Starting Development
```bash
# Start both frontend and backend
npm run dev

# Or start separately:
npm run server:dev  # Terminal 1
npm run client:dev  # Terminal 2
```

Access the application at http://localhost:3000

## Development Principles
- 🎨 **UX-First**: Always prioritise user experience
- ♿ **Accessibility**: WCAG 2.1 AA compliance
- 📱 **Mobile-First**: Responsive design approach
- ⚡ **Performance**: Optimised for Core Web Vitals
- 🧪 **Test-Driven**: Comprehensive testing strategy

## Environment Configuration
You'll need the following Azure resources:
- Azure OpenAI Service instance
- Azure Cosmos DB account
- Azure App Service (for production)
- Azure Application Configuration