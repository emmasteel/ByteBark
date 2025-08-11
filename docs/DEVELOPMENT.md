# Development Guide

## Project Structure
```
Byte Bark/
├── src/
│   ├── components/          # Reusable UI components
│   ├── pages/              # Route components
│   ├── services/           # API clients and business logic
│   ├── utils/              # Helper functions
│   └── types/              # TypeScript definitions
├── infrastructure/         # Azure Bicep templates
├── tests/                  # Test files
└── docs/                   # Additional documentation
```

## Available Scripts
```bash
npm run dev          # Start development server
npm run build        # Build for production
npm run test         # Run test suite
npm run lint         # Run ESLint
npm run format       # Format code with Prettier
npm run type-check   # TypeScript type checking
```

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