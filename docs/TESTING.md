# Testing Guide for ByteBark

## Overview

ByteBark includes comprehensive automated tests that validate the core functionality and ensure reliable operation after each feature release. The test suite covers unit tests, integration tests, and end-to-end workflows.

## Test Structure

```
tests/
├── setup.ts                    # Global test configuration
├── fixtures/                   # Test data and mock responses
│   └── sampleData.json         # Sample data for testing
├── unit/                       # Unit tests for individual services
│   ├── formatConverter.test.ts # Data format conversion tests
│   ├── openai.test.ts         # OpenAI service tests
│   └── cosmosdb.test.ts       # Cosmos DB service tests
└── integration/                # Integration and API tests
    ├── demoData.api.test.ts   # Demo data API endpoint tests
    ├── health.api.test.ts     # Health check API tests
    └── e2e.workflow.test.ts   # End-to-end workflow tests
```

## Running Tests

### Basic Commands

```bash
# Run all tests
npm test

# Run tests in watch mode (for development)
npm run test:watch

# Run tests with coverage report
npm run test:coverage

# Run tests for CI/CD (no watch, with coverage)
npm run test:ci

# Run specific test file
npm test -- tests/unit/formatConverter.test.ts

# Run tests matching a pattern
npm test -- --testNamePattern="should generate demo data"
```

### Test Categories

#### Unit Tests (24 tests)
- **FormatConverter**: Tests data conversion to JSON, CSV, XML, and fixed-width formats
- **OpenAIService**: Tests Azure OpenAI integration and demo mode fallback
- **CosmosDbService**: Tests database configuration and error handling

#### Integration Tests (28 tests)
- **API Endpoints**: Tests all REST API endpoints with various input scenarios
- **Error Handling**: Validates proper error responses and status codes
- **Service Integration**: Tests interaction between services and configuration states

#### End-to-End Tests (7 tests)
- **Complete Workflows**: Tests full user workflows from data generation to export/save
- **Format Support**: Validates all export formats work correctly
- **Edge Cases**: Tests handling of special characters, large datasets, and error conditions

## Core Functionality Tested

### ✅ Demo Data Generation
- Mock data generation when Azure OpenAI is not configured
- Different data types based on prompt keywords (employees, products, generic)
- Input validation (prompt required, count limits 1-100)
- Proper metadata generation

### ✅ Data Export
- JSON export with pretty printing
- CSV export with proper header handling and quote escaping
- XML export with special character escaping
- Fixed-width format with column alignment
- Correct MIME types and file extensions

### ✅ Dataset Management
- Save datasets to Cosmos DB when configured
- List saved datasets with metadata
- Retrieve specific datasets by ID
- Proper error handling when Cosmos DB is not configured

### ✅ Health Checks
- Service status reporting
- Configuration state validation
- Proper timestamp generation

### ✅ Error Handling
- Input validation with appropriate error messages
- Service unavailability handling
- Configuration error reporting
- Graceful degradation when services are not configured

## Test Configuration

The tests are configured to run without requiring actual Azure services:

- **Mock Mode**: Uses mock implementations for Azure OpenAI and Cosmos DB
- **Environment Variables**: Test-specific environment variables are set in `tests/setup.ts`
- **No External Dependencies**: Tests run completely offline
- **Fast Execution**: All tests complete in under 2 seconds

## Coverage Goals

The test suite aims for:
- **80%+ Code Coverage**: Core business logic is thoroughly tested
- **100% API Coverage**: All REST endpoints have test cases
- **Error Path Testing**: Both success and failure scenarios are validated
- **Edge Case Handling**: Special characters, limits, and malformed data

## CI/CD Integration

These tests are designed to be run after each feature release:

```bash
# Command for CI/CD pipelines
npm run test:ci
```

This command:
- Runs all tests without interactive mode
- Generates coverage reports
- Returns appropriate exit codes for build systems
- Suppresses console output for cleaner logs

## Test Data

Sample test data is stored in `tests/fixtures/sampleData.json` and includes:
- Employee data examples
- Product data examples
- Metadata structures
- Edge cases with special characters

## Mock Implementation

The test suite uses Jest mocks for external services:

```typescript
// Azure OpenAI is mocked to return predictable demo data
jest.mock('../../src/server/services/openai');

// Cosmos DB client is mocked to avoid requiring real database
jest.mock('@azure/cosmos');
```

## Debugging Tests

To debug failing tests:

1. Enable debug output:
   ```bash
   DEBUG_TESTS=true npm test
   ```

2. Run specific test with verbose output:
   ```bash
   npm test -- --verbose tests/unit/openai.test.ts
   ```

3. Use Jest's debugging features:
   ```bash
   node --inspect-brk node_modules/.bin/jest --runInBand
   ```

## Adding New Tests

When adding new features, ensure tests cover:

1. **Happy Path**: Normal operation with valid inputs
2. **Error Cases**: Invalid inputs and service failures
3. **Edge Cases**: Boundary conditions and special scenarios
4. **Integration**: How the feature works with existing functionality

### Test Naming Convention

```typescript
describe('FeatureName', () => {
  describe('methodName', () => {
    it('should do something when given valid input', () => {
      // Test implementation
    });

    it('should throw error when given invalid input', () => {
      // Error test implementation
    });
  });
});
```

## Performance Expectations

- Full test suite should complete in under 3 seconds
- Individual test files should complete in under 1 second
- Tests should not require external network access
- Memory usage should remain reasonable (< 100MB)

---

This testing infrastructure ensures ByteBark maintains quality and reliability as new features are added while providing fast feedback for developers.