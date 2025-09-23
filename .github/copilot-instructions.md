# GitHub Copilot Instructions for Byte Bark 🐺

## Project Overview
Byte Bark is a UX-driven Node.js web application that demonstrates Azure OpenAI integration for creating and managing demo data. The application emphasizes user experience design principles and showcases GitHub Copilot-powered development workflows.

### Core Technologies
- **Frontend**: Modern web frameworks (React preferred) with responsive design
- **Backend**: Node.js framework
- **Database**: Azure Cosmos DB for demo data storage
- **Cloud**: Azure App Services, Azure Application Configuration
- **IaaS**: Azure Bicep templates for infrastructure as code
- **AI**: Azure OpenAI Service integration

## Development Principles

### UX-First Approach 🎨
- **User-Centric Design**: Always prioritize user experience in code suggestions
- **Accessibility**: Ensure WCAG 2.1 AA compliance in all UI components
- **Responsive Design**: Mobile-first approach with progressive enhancement and minimalist design features for web
- **Performance**: Optimize for Core Web Vitals and fast loading times
- **Intuitive Interfaces**: Favor clear, self-explanatory UI patterns over complex implementations

### Code Quality Standards
- **TypeScript**: Use TypeScript for type safety and better developer experience
- **ESLint + Prettier**: Maintain consistent code formatting and quality
- **Modular Architecture**: Favor composition over inheritance, use dependency injection
- **Error Handling**: Implement comprehensive error boundaries and user-friendly error messages
- **Security**: Follow OWASP guidelines, validate all inputs, use secure authentication

## Architecture Guidelines

### Frontend Structure
```
src/
├── components/          # Reusable UI components
│   ├── common/         # Shared components (Button, Modal, etc.)
│   └── features/       # Feature-specific components
├── pages/              # Route components
├── hooks/              # Custom React hooks
├── services/           # API clients and business logic
├── utils/              # Helper functions
├── styles/             # Global styles and themes
└── types/              # TypeScript type definitions
```

### Backend Structure
```
src/
├── controllers/        # Request handlers
├── middleware/         # Custom middleware functions
├── models/            # Data models and schemas
├── routes/            # API route definitions
├── services/          # Business logic layer
├── utils/             # Helper functions
├── config/            # Configuration files
└── types/             # TypeScript type definitions
```

### Infrastructure Structure
```
infrastructure/
├── main.bicep         # Main deployment template
├── modules/           # Reusable Bicep modules
│   ├── appservice.bicep
│   ├── cosmosdb.bicep
│   └── openai.bicep
├── parameters/        # Environment-specific parameters
└── scripts/           # Deployment scripts
```

## Development Patterns

### UI Components
- Use compound component patterns for complex UI elements
- Implement proper loading states and skeleton screens
- Include comprehensive prop validation and documentation
- Follow atomic design principles (atoms, molecules, organisms)
- Features can be "cute" and reference a play on the "bark" and wolf theme of the application, however maintain professionalism

### API Design
- RESTful endpoints with clear resource naming
- Implement proper HTTP status codes and error responses
- Use OpenAPI/Swagger documentation
- Include rate limiting and caching strategies

### State Management
- Use context API or Redux Toolkit for global state
- Implement optimistic updates for better UX
- Handle offline scenarios gracefully
- Maintain clear separation between UI and business logic

### Data Handling
- Implement proper data validation on both client and server
- Use schema-based validation (Joi, Zod, or similar)
- Handle large datasets with pagination and virtualization
- Implement efficient caching strategies

## Azure Integration Best Practices

### OpenAI Service
- Implement proper retry logic and rate limiting
- Use streaming responses for better user experience
- Handle token limits and cost optimization
- Implement fallback mechanisms for service failures

### Cosmos DB
- Use partitioning strategies appropriate for data access patterns
- Implement proper indexing for query performance
- Handle eventual consistency in distributed scenarios
- Use change feed for real-time updates

### App Services
- Configure proper health checks and monitoring
- Implement blue-green deployment strategies
- Use Application Insights for telemetry
- Configure auto-scaling based on demand

### Bicep Templates
- Use modules for reusable infrastructure components
- Implement proper parameter validation
- Use naming conventions consistent with Azure standards
- Include comprehensive resource tagging
- Ensure easily readable and not overly complex for ease of management

## Testing Strategy

### Frontend Testing
- Unit tests for utilities and business logic
- Component testing with React Testing Library
- Integration tests for user workflows
- Visual regression testing for UI consistency

### Backend Testing
- Unit tests for all business logic
- Integration tests for API endpoints
- Database integration tests with test containers
- Performance tests for critical paths

### E2E Testing
- User journey tests covering critical paths
- Cross-browser compatibility testing
- Accessibility testing automation
- Performance monitoring in test environments

## Security Considerations
- Implement proper authentication and authorization
- Use HTTPS everywhere and secure headers
- Validate and sanitize all user inputs
- Implement proper CORS policies
- Use environment variables for sensitive configuration
- Regular dependency updates and vulnerability scanning

## Performance Guidelines
- Implement code splitting and lazy loading
- Use CDN for static assets
- Implement proper caching strategies
- Monitor and optimize bundle sizes
- Use performance monitoring tools
- Implement proper database query optimization

## Documentation Standards
- Include comprehensive README files for all components
- Document API endpoints and requirements with clear examples
- Maintain up-to-date deployment guides
- Include troubleshooting guides for common issues
- Use clear commit messages following conventional commits
- Maintain Release Notes and version history
- New releases should only be noted if they heavily impact user experience or security considerations
- Use Australian English

### Documentation Organization
- **Keep sub-documentation in the docs/ directory** - All detailed documentation should be organized in the docs/ directory rather than scattered at the root level
- **Minimize the root README.md** - The main README should be concise with clear navigation/index linking to detailed documentation in docs/
- **Consistent file naming** - Use clear, descriptive names for documentation files (e.g., DEPLOY.md, SETUP.md, ARCHITECTURE.md)
- **Structured navigation** - Provide clear categorization and linking between related documentation
- **Deployment documentation** - Ensure deployment docs are concise and obvious for both local and cloud deployment options

## Environment Setup
- Use Docker for consistent development environments
- Implement proper CI/CD pipelines
- Use feature flags for controlled rollouts
- Maintain separate environments for dev/staging/prod
- Implement proper secrets management

## Code Style and Conventions
- Follow consistent naming conventions across all files and directories
- Use descriptive variable and function names that clearly indicate purpose
- Implement consistent indentation and formatting (use Prettier configuration)
- Write self-documenting code with clear, concise comments where necessary
- Follow established patterns for file organization and imports

## Error Handling and Logging
- Implement consistent error handling patterns across all services
- Use structured logging with appropriate log levels
- Include contextual information in error messages for debugging
- Implement proper error boundaries in React components
- Handle network failures and API errors gracefully

## Git and Version Control
- Use conventional commit messages (feat:, fix:, docs:, etc.)
- Keep commits atomic and focused on single changes
- Write descriptive pull request descriptions
- Include relevant issue references in commits and PRs
- Maintain a clean git history with meaningful commit messages

When generating code suggestions, always consider the user experience impact and favor solutions that create intuitive, accessible, and performant applications. Prioritize code that is maintainable, testable, and follows the established architectural patterns outlined above.
