# Troubleshooting Guide 🔧

Common issues and solutions for ByteBark development and deployment.

## Quick Diagnostic Commands

### Health Check Commands
```bash
# Check application status
curl https://your-app.azurewebsites.net/health

# Check API endpoints
curl -H "Authorization: Bearer your-api-key" \
     https://your-app.azurewebsites.net/api/demo-data

# Check database connectivity
npm run db:ping

# Check Azure OpenAI connection
npm run ai:test-connection
```

### Log Access
```bash
# Local development logs
npm run logs

# Azure App Service logs
az webapp log tail --name your-app --resource-group your-rg

# Application Insights logs
az monitor app-insights query \
  --app your-app-insights \
  --analytics-query "traces | limit 50"
```

## Development Issues

### Node.js & NPM Issues

**Problem**: `npm install` fails with permission errors
```bash
# Solution: Fix npm permissions (macOS/Linux)
sudo chown -R $(whoami) ~/.npm
npm cache clean --force
rm -rf node_modules package-lock.json
npm install
```

**Problem**: Module not found errors
```bash
# Solution: Clear cache and reinstall
npm cache clean --force
rm -rf node_modules
npm install

# If using TypeScript
npm run build
```

**Problem**: Port already in use
```bash
# Solution: Find and kill process using port
lsof -ti:3000 | xargs kill -9

# Or use different port
PORT=3001 npm run dev
```

### Environment Configuration

**Problem**: Environment variables not loading
```javascript
// Check if .env file exists and is properly formatted
const dotenv = require('dotenv');
const result = dotenv.config();

if (result.error) {
  console.error('Error loading .env file:', result.error);
}

console.log('Loaded environment variables:', Object.keys(process.env));
```

**Problem**: Azure connection strings not working
```bash
# Verify connection string format
echo $COSMOS_DB_ENDPOINT
echo $OPENAI_API_ENDPOINT

# Test connection
node -e "
const { CosmosClient } = require('@azure/cosmos');
const client = new CosmosClient(process.env.COSMOS_CONNECTION_STRING);
client.getDatabaseAccount().then(console.log).catch(console.error);
"
```

### Build Issues

**Problem**: TypeScript compilation errors
```bash
# Clear TypeScript cache
rm -rf dist
rm -rf .tsbuildinfo

# Check TypeScript configuration
npx tsc --showConfig

# Build with verbose output
npx tsc --verbose
```

**Problem**: Webpack build failures
```bash
# Clear webpack cache
rm -rf .cache
rm -rf dist

# Build with detailed error output
npm run build -- --verbose --progress
```

## Deployment Issues

### Azure App Service

**Problem**: Application not starting
```bash
# Check App Service logs
az webapp log tail --name your-app --resource-group your-rg

# Common solutions:
# 1. Check package.json start script
# 2. Verify Node.js version in App Service settings
# 3. Check environment variables are set
# 4. Ensure all dependencies are in dependencies, not devDependencies
```

**Problem**: 502 Bad Gateway errors
```yaml
# Check App Service configuration
app_settings:
  - name: WEBSITE_NODE_DEFAULT_VERSION
    value: "18-lts"
  - name: SCM_DO_BUILD_DURING_DEPLOYMENT
    value: "true"
  - name: WEBSITE_RUN_FROM_PACKAGE
    value: "1"
```

**Problem**: Slow cold starts
```javascript
// Solution: Implement keep-alive ping
setInterval(() => {
  https.get(process.env.WEBSITE_HOSTNAME || 'localhost', (res) => {
    console.log('Keep-alive ping:', res.statusCode);
  });
}, 5 * 60 * 1000); // Every 5 minutes
```

### Azure Cosmos DB

**Problem**: Connection timeouts
```javascript
// Increase timeout and retry settings
const cosmosClient = new CosmosClient({
  endpoint: process.env.COSMOS_ENDPOINT,
  key: process.env.COSMOS_KEY,
  connectionPolicy: {
    requestTimeout: 30000, // 30 seconds
    maxRetryCount: 5,
    maxRetryWaitTime: 60000 // 1 minute
  }
});
```

**Problem**: Request rate too large (429 errors)
```javascript
// Implement exponential backoff
const retryWithBackoff = async (operation, maxRetries = 5) => {
  for (let i = 0; i < maxRetries; i++) {
    try {
      return await operation();
    } catch (error) {
      if (error.code === 429 && i < maxRetries - 1) {
        const delay = Math.pow(2, i) * 1000; // Exponential backoff
        await new Promise(resolve => setTimeout(resolve, delay));
        continue;
      }
      throw error;
    }
  }
};
```

**Problem**: Partition key errors
```javascript
// Verify partition key design
const querySpec = {
  query: "SELECT * FROM c WHERE c.partitionKey = @partitionKey",
  parameters: [
    {
      name: "@partitionKey",
      value: correctPartitionKeyValue
    }
  ]
};

// Cross-partition queries should be avoided
const { resources } = await container.items.query(querySpec).fetchAll();
```

### Azure OpenAI Service

**Problem**: Rate limiting (429 errors)
```javascript
// Implement rate limiting with bottleneck
const Bottleneck = require('bottleneck');

const limiter = new Bottleneck({
  minTime: 100, // Minimum time between requests
  maxConcurrent: 3 // Maximum concurrent requests
});

const rateLimitedOpenAI = limiter.wrap(async (prompt) => {
  return await openai.chat.completions.create({
    model: "gpt-3.5-turbo",
    messages: [{ role: "user", content: prompt }]
  });
});
```

**Problem**: Token limit exceeded
```javascript
// Count tokens before sending request
const { encode } = require('gpt-3-encoder');

const countTokens = (text) => {
  return encode(text).length;
};

const truncateToTokenLimit = (text, maxTokens = 4000) => {
  const tokens = encode(text);
  if (tokens.length <= maxTokens) {
    return text;
  }
  return decode(tokens.slice(0, maxTokens));
};
```

**Problem**: Model deployment not found
```bash
# Verify model deployment in Azure portal
az cognitiveservices account deployment list \
  --name your-openai-service \
  --resource-group your-rg

# Check deployment name matches environment variable
echo $OPENAI_DEPLOYMENT_NAME
```

## Runtime Issues

### Memory Issues

**Problem**: Out of memory errors
```javascript
// Monitor memory usage
const getMemoryUsage = () => {
  const usage = process.memoryUsage();
  console.log({
    rss: Math.round(usage.rss / 1024 / 1024) + ' MB',
    heapTotal: Math.round(usage.heapTotal / 1024 / 1024) + ' MB',
    heapUsed: Math.round(usage.heapUsed / 1024 / 1024) + ' MB',
    external: Math.round(usage.external / 1024 / 1024) + ' MB'
  });
};

// Call periodically
setInterval(getMemoryUsage, 60000);
```

**Problem**: Memory leaks
```javascript
// Use weak references for event listeners
const weakMap = new WeakMap();

// Clean up event listeners
process.on('SIGTERM', () => {
  // Cleanup code
  server.close();
  database.close();
});
```

### Performance Issues

**Problem**: Slow API responses
```javascript
// Add response time logging
const responseTime = require('response-time');

app.use(responseTime((req, res, time) => {
  console.log(`${req.method} ${req.url} - ${time.toFixed(2)}ms`);
  
  // Alert on slow responses
  if (time > 5000) {
    console.warn(`Slow response detected: ${req.url}`);
  }
}));
```

**Problem**: Database query performance
```javascript
// Enable query metrics
const { CosmosClient } = require('@azure/cosmos');

const client = new CosmosClient({
  endpoint: process.env.COSMOS_ENDPOINT,
  key: process.env.COSMOS_KEY,
  plugins: [
    {
      on: "request",
      plugin: async (context, next) => {
        const start = Date.now();
        const response = await next(context);
        const duration = Date.now() - start;
        
        console.log(`Query executed in ${duration}ms`);
        console.log(`Request charge: ${response.headers['x-ms-request-charge']}`);
        
        return response;
      }
    }
  ]
});
```

## Error Patterns & Solutions

### Common Error Codes

| Error Code | Description | Solution |
|------------|-------------|----------|
| `ECONNREFUSED` | Connection refused | Check service is running, firewall settings |
| `ENOTFOUND` | DNS lookup failed | Verify hostname, check network connectivity |
| `ETIMEDOUT` | Operation timed out | Increase timeout, check network latency |
| `EACCES` | Permission denied | Check file permissions, user privileges |
| `MODULE_NOT_FOUND` | Module not found | Run `npm install`, check import paths |

### Azure-Specific Errors

**Error**: `The specified resource does not exist`
```bash
# Solution: Verify resource names and regions
az resource list --name your-resource-name
az account list-locations --output table
```

**Error**: `Authentication failed`
```bash
# Solution: Check and refresh credentials
az login --tenant your-tenant-id
az account set --subscription your-subscription-id
```

**Error**: `Quota exceeded`
```bash
# Solution: Check current usage and limits
az vm list-usage --location australiaeast --output table
az cognitiveservices account show --name your-openai --resource-group your-rg
```

## Debugging Tools

### Application Debugging

**Node.js Debugging**:
```bash
# Debug with Chrome DevTools
node --inspect-brk=0.0.0.0:9229 app.js

# Debug with VS Code
# Add to launch.json:
{
  "type": "node",
  "request": "launch",
  "program": "${workspaceFolder}/app.js",
  "env": {
    "NODE_ENV": "development"
  }
}
```

**Network Debugging**:
```bash
# Monitor HTTP requests
npm install --global @httptoolkit/httptoolkit

# Check SSL certificates
openssl s_client -connect your-domain.com:443 -servername your-domain.com

# Test DNS resolution
nslookup your-domain.com
dig your-domain.com
```

### Azure Debugging

**Application Insights**:
```javascript
// Custom telemetry for debugging
const appInsights = require('applicationinsights');

appInsights.defaultClient.trackTrace({
  message: 'Debug: Processing demo data request',
  severity: appInsights.Contracts.SeverityLevel.Information,
  properties: {
    userId: req.user.id,
    requestId: req.id,
    timestamp: new Date().toISOString()
  }
});
```

**Kudu Console**:
```bash
# Access via: https://your-app.scm.azurewebsites.net/DebugConsole

# Common diagnostic commands
dir D:\home\site\wwwroot
cat D:\home\LogFiles\application_logs.txt
netstat -an | findstr :80
```

## Support & Escalation

### When to Escalate

- **Performance**: Response time > 5 seconds consistently
- **Errors**: Error rate > 5% for more than 10 minutes
- **Availability**: Service downtime > 15 minutes
- **Security**: Suspected security breach or vulnerability

### Information to Collect

Before requesting support:

1. **Error details**: Full error messages and stack traces
2. **Steps to reproduce**: Detailed reproduction steps
3. **Environment**: Development, staging, or production
4. **Timing**: When did the issue start occurring
5. **Impact**: How many users are affected
6. **Logs**: Relevant application and system logs

### Support Channels

- **GitHub Issues**: Technical bugs and feature requests
- **Email**: security@bytebark.com (security issues)
- **Documentation**: Update this guide with new solutions

---

← [Performance](PERFORMANCE.md) | [Back to README](../README.md)

## Contributing to This Guide

Found a solution to a problem not listed here? Please contribute:

1. Fork the repository
2. Add your solution to this guide
3. Test the solution thoroughly
4. Submit a pull request

Help make ByteBark more reliable for everyone! 🐺