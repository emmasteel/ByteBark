# Contributing to Byte Bark

We welcome contributions! This project is also a demonstration of GitHub Copilot-powered development workflows.

## Getting Started

1. Fork the repository
2. Create a feature branch (`git checkout -b feature/amazing-feature`)
3. Make your changes following our coding standards
4. Add tests for new functionality
5. Ensure all tests pass (`npm test`)
6. Commit your changes (`git commit -m 'Add amazing feature'`)
7. Push to the branch (`git push origin feature/amazing-feature`)
8. Open a Pull Request

## Code Standards

- Use TypeScript for all new code
- Follow existing code formatting (Prettier)
- Include comprehensive tests
- Update documentation as needed
- Use Australian English in documentation

## Development Environment

### Prerequisites
- Node.js (v18 or later)
- Azure subscription
- Git

### Installation
```bash
# Clone the repository
git clone https://github.com/emmasteel/ByteBark.git
cd ByteBark

# Install dependencies
npm install

# Set up environment variables
cp .env.example .env
# Edit .env with your Azure configuration

# Start development server
npm run dev
```

For detailed development information, see [DEVELOPMENT.md](DEVELOPMENT.md).