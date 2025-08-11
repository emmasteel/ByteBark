# Contributing Guide 🤝

Welcome to ByteBark! We're excited to have you contribute to our UX-driven Azure OpenAI demonstration application.

## Getting Started

### Development Environment Setup

1. **Clone the repository**:
   ```bash
   git clone https://github.com/emmasteel/ByteBark.git
   cd ByteBark
   ```

2. **Install dependencies**:
   ```bash
   npm install
   ```

3. **Environment configuration**:
   ```bash
   cp .env.example .env
   # Edit .env with your development credentials
   ```

4. **Start development server**:
   ```bash
   npm run dev
   ```

### Prerequisites

- Node.js v18 or higher
- Azure account (for OpenAI and Cosmos DB services)
- Git
- Code editor (VS Code recommended)

## Development Workflow

### Branch Strategy

- `main`: Production-ready code
- `develop`: Integration branch for features
- `feature/feature-name`: New feature development
- `fix/issue-description`: Bug fixes
- `docs/documentation-updates`: Documentation changes

### Making Changes

1. **Create a feature branch**:
   ```bash
   git checkout -b feature/your-feature-name
   ```

2. **Make your changes** following our coding standards

3. **Test your changes**:
   ```bash
   npm run test
   npm run lint
   npm run build
   ```

4. **Commit your changes**:
   ```bash
   git add .
   git commit -m "feat: add new feature description"
   ```

5. **Push and create a Pull Request**:
   ```bash
   git push origin feature/your-feature-name
   ```

## Coding Standards

### Code Quality

- **TypeScript**: Use TypeScript for all new code
- **ESLint**: Follow our ESLint configuration
- **Prettier**: Code formatting is automatically handled
- **Modular Architecture**: Favour composition over inheritance

### Commit Messages

We use [Conventional Commits](https://conventionalcommits.org/) format:

```
type(scope): description

[optional body]

[optional footer]
```

**Types**:
- `feat`: New feature
- `fix`: Bug fix
- `docs`: Documentation changes
- `style`: Code style changes
- `refactor`: Code refactoring
- `test`: Test additions or modifications
- `chore`: Build process or auxiliary tool changes

### Code Style

- Use Australian English in comments and documentation
- Follow existing naming conventions
- Include JSDoc comments for public APIs
- Write self-documenting code with clear variable names

## Testing Strategy

### Test Types

1. **Unit Tests**: Test individual functions and components
   ```bash
   npm run test:unit
   ```

2. **Integration Tests**: Test API endpoints and database interactions
   ```bash
   npm run test:integration
   ```

3. **E2E Tests**: Test complete user workflows
   ```bash
   npm run test:e2e
   ```

### Writing Tests

#### Frontend Tests
- Use React Testing Library for component tests
- Test user interactions, not implementation details
- Include accessibility testing
- Mock external dependencies

Example:
```javascript
import { render, screen, fireEvent } from '@testing-library/react';
import { DemoButton } from './DemoButton';

test('should generate demo data when clicked', async () => {
  render(<DemoButton />);
  const button = screen.getByRole('button', { name: /generate demo/i });
  
  fireEvent.click(button);
  
  expect(await screen.findByText(/demo data generated/i)).toBeInTheDocument();
});
```

#### Backend Tests
- Test API endpoints with different scenarios
- Mock external services (Azure OpenAI, Cosmos DB)
- Include error handling tests

Example:
```javascript
describe('POST /api/demo-data', () => {
  it('should create demo data successfully', async () => {
    const mockData = { title: 'Test Demo', content: 'Sample content' };
    
    const response = await request(app)
      .post('/api/demo-data')
      .send(mockData)
      .expect(201);
    
    expect(response.body).toMatchObject(mockData);
  });
});
```

## Documentation

### Documentation Standards

- Use Australian English throughout
- Include clear examples for all APIs
- Keep documentation up-to-date with code changes
- Use markdown for all documentation files

### API Documentation

- Document all REST endpoints
- Include request/response examples
- Specify error codes and messages
- Use OpenAPI/Swagger where possible

## Design Guidelines

### UX Principles

- **User-Centric Design**: Always prioritise user experience
- **Accessibility**: Ensure WCAG 2.1 AA compliance
- **Responsive Design**: Mobile-first approach
- **Performance**: Optimise for Core Web Vitals
- **Wolf Theme**: Features can be "cute" with wolf/bark references while maintaining professionalism

### Component Development

- Follow atomic design principles (atoms, molecules, organisms)
- Use compound component patterns for complex UI
- Implement proper loading states and skeleton screens
- Include comprehensive prop validation

## Pull Request Process

### PR Requirements

- [ ] Code follows style guidelines
- [ ] Tests pass locally
- [ ] New features include tests
- [ ] Documentation is updated
- [ ] PR description clearly explains changes
- [ ] No merge conflicts with target branch

### Review Process

1. **Automatic checks**: CI/CD pipeline runs tests and linting
2. **Peer review**: At least one team member reviews the code
3. **UX review**: UI changes require design team approval
4. **Final review**: Maintainer approves and merges

### PR Template

```markdown
## Description
Brief description of changes

## Type of Change
- [ ] Bug fix
- [ ] New feature
- [ ] Documentation update
- [ ] Refactoring

## Testing
- [ ] Unit tests added/updated
- [ ] Integration tests pass
- [ ] Manual testing completed

## Checklist
- [ ] Code follows style guidelines
- [ ] Self-review completed
- [ ] Documentation updated
```

## Release Process

### Versioning

We use [Semantic Versioning](https://semver.org/):
- **MAJOR**: Breaking changes
- **MINOR**: New features (backwards compatible)
- **PATCH**: Bug fixes

### Release Notes

- Document all user-facing changes
- Include migration guides for breaking changes
- Highlight security updates
- Use Australian English

---

← [Deployment Guide](DEPLOYMENT.md) | [Back to README](../README.md) | [Next: API Documentation](API.md) →