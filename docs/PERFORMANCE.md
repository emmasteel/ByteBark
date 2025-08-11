# Performance Guide ⚡

ByteBark is optimised for performance across all layers, from frontend user experience to backend AI processing and Azure infrastructure.

## Performance Principles

### Core Web Vitals

ByteBark targets excellent Core Web Vitals scores:

- **Largest Contentful Paint (LCP)**: < 2.5 seconds
- **First Input Delay (FID)**: < 100 milliseconds  
- **Cumulative Layout Shift (CLS)**: < 0.1

### Performance Budgets

| Resource Type | Budget | Rationale |
|---------------|--------|-----------|
| **JavaScript** | 300KB | Fast parsing and execution |
| **CSS** | 50KB | Quick rendering |
| **Images** | 500KB total | Fast loading |
| **Fonts** | 100KB | System font fallbacks |
| **Total Page Size** | 1MB | Good mobile performance |

## Frontend Performance

### React Optimisation

**Code Splitting**:
```javascript
// Route-based code splitting
const DemoDataPage = React.lazy(() => import('./pages/DemoDataPage'));
const AnalyticsPage = React.lazy(() => import('./pages/AnalyticsPage'));

// Component-based code splitting
const ExpensiveChart = React.lazy(() => import('./components/ExpensiveChart'));
```

**Memoisation**:
```javascript
// Expensive calculations
const expensiveValue = React.useMemo(() => {
  return processLargeDataset(rawData);
}, [rawData]);

// Expensive components
const OptimisedComponent = React.memo(({ data, onUpdate }) => {
  return <ComplexVisualization data={data} onUpdate={onUpdate} />;
});
```

**Virtualisation for Large Lists**:
```javascript
import { FixedSizeList as List } from 'react-window';

const DemoDataList = ({ items }) => (
  <List
    height={600}
    itemCount={items.length}
    itemSize={80}
    itemData={items}
  >
    {DemoDataRow}
  </List>
);
```

### Asset Optimisation

**Image Optimisation**:
```javascript
// Next.js Image component with optimisation
import Image from 'next/image';

<Image
  src="/demo-avatar.jpg"
  width={64}
  height={64}
  placeholder="blur"
  blurDataURL="data:image/jpeg;base64,..."
  alt="User avatar"
/>
```

**Font Loading**:
```css
/* Preload critical fonts */
@font-face {
  font-family: 'ByteBark Sans';
  src: url('/fonts/bytebark-sans.woff2') format('woff2');
  font-display: swap; /* Prevent invisible text */
}
```

### Caching Strategies

**Service Worker Caching**:
```javascript
// Cache API responses
const CACHE_NAME = 'bytebark-api-v1';

self.addEventListener('fetch', (event) => {
  if (event.request.url.includes('/api/demo-data')) {
    event.respondWith(
      caches.match(event.request).then((response) => {
        return response || fetch(event.request).then((response) => {
          const responseClone = response.clone();
          caches.open(CACHE_NAME).then((cache) => {
            cache.put(event.request, responseClone);
          });
          return response;
        });
      })
    );
  }
});
```

**Browser Caching**:
```javascript
// HTTP cache headers
app.use('/static', express.static('public', {
  maxAge: '1y', // Long cache for static assets
  immutable: true
}));
```

## Backend Performance

### Node.js Optimisation

**Clustering**:
```javascript
// Use all CPU cores
const cluster = require('cluster');
const numCPUs = require('os').cpus().length;

if (cluster.isMaster) {
  for (let i = 0; i < numCPUs; i++) {
    cluster.fork();
  }
} else {
  require('./app.js');
}
```

**Efficient JSON Processing**:
```javascript
// Use streaming for large payloads
const StreamingJsonParser = require('stream-json');
const parser = StreamingJsonParser.withParser();

app.post('/api/bulk-upload', (req, res) => {
  const pipeline = req.pipe(parser);
  pipeline.on('data', processChunk);
  pipeline.on('end', () => res.json({ success: true }));
});
```

**Connection Pooling**:
```javascript
// Database connection pooling
const cosmosClient = new CosmosClient({
  endpoint: process.env.COSMOS_ENDPOINT,
  key: process.env.COSMOS_KEY,
  connectionPolicy: {
    maxPoolSize: 20,
    maxRequestsPerConnection: 10
  }
});
```

### API Performance

**Response Compression**:
```javascript
const compression = require('compression');

app.use(compression({
  filter: (req, res) => {
    if (req.headers['x-no-compression']) {
      return false;
    }
    return compression.filter(req, res);
  }
}));
```

**Request Optimisation**:
```javascript
// Batch multiple operations
app.post('/api/demo-data/batch', async (req, res) => {
  const operations = req.body.operations;
  const batchResults = await Promise.allSettled(
    operations.map(op => processDemoDataOperation(op))
  );
  res.json({ results: batchResults });
});
```

## Azure OpenAI Performance

### Model Selection

**Performance Characteristics**:

| Model | Speed | Quality | Cost | Use Case |
|-------|--------|---------|------|----------|
| **GPT-3.5 Turbo** | Fast | Good | Low | Quick responses |
| **GPT-4** | Slow | Excellent | High | Complex generation |
| **GPT-4 Turbo** | Medium | Excellent | Medium | Balanced approach |

### Request Optimisation

**Parallel Processing**:
```javascript
// Process multiple prompts concurrently
const generateDemoData = async (prompts) => {
  const promises = prompts.map(async (prompt, index) => {
    // Stagger requests to avoid rate limiting
    await new Promise(resolve => setTimeout(resolve, index * 100));
    
    return await openai.chat.completions.create({
      model: "gpt-3.5-turbo",
      messages: [{ role: "user", content: prompt }],
      max_tokens: 150
    });
  });
  
  return await Promise.allSettled(promises);
};
```

**Token Optimisation**:
```javascript
// Optimise prompt for fewer tokens
const optimisePrompt = (originalPrompt) => {
  return originalPrompt
    .replace(/\s+/g, ' ') // Remove extra whitespace
    .replace(/[^\w\s]/gi, '') // Remove unnecessary punctuation
    .substring(0, 1000); // Limit length
};
```

**Caching AI Responses**:
```javascript
const crypto = require('crypto');
const redis = require('redis');
const client = redis.createClient();

const getCachedResponse = async (prompt) => {
  const key = crypto.createHash('md5').update(prompt).digest('hex');
  const cached = await client.get(`ai:${key}`);
  
  if (cached) {
    return JSON.parse(cached);
  }
  
  const response = await callOpenAI(prompt);
  await client.setex(`ai:${key}`, 3600, JSON.stringify(response)); // 1 hour cache
  
  return response;
};
```

## Database Performance

### Cosmos DB Optimisation

**Partition Key Strategy**:
```javascript
// Efficient partition key design
const demoData = {
  id: generateId(),
  partitionKey: `${userId}-${dataType}`, // Distribute load evenly
  content: generatedContent,
  timestamp: new Date()
};
```

**Query Optimisation**:
```sql
-- Efficient queries with proper indexing
SELECT * FROM c 
WHERE c.partitionKey = @partitionKey 
  AND c.timestamp >= @startDate 
ORDER BY c.timestamp DESC
```

**Indexing Strategy**:
```javascript
// Custom indexing policy
const indexingPolicy = {
  indexingMode: 'consistent',
  automatic: true,
  includedPaths: [
    { path: '/partitionKey/?' },
    { path: '/timestamp/?' },
    { path: '/dataType/?' }
  ],
  excludedPaths: [
    { path: '/content/?' }, // Large content fields
    { path: '/metadata/?' }
  ]
};
```

## Monitoring & Metrics

### Performance Monitoring

**Application Insights**:
```javascript
const appInsights = require('applicationinsights');

// Custom performance tracking
const startTime = Date.now();
await processAIRequest();
const duration = Date.now() - startTime;

appInsights.defaultClient.trackMetric({
  name: 'AI Request Duration',
  value: duration
});
```

**Real User Monitoring (RUM)**:
```javascript
// Track Core Web Vitals
import { getCLS, getFID, getFCP, getLCP, getTTFB } from 'web-vitals';

getCLS(console.log);
getFID(console.log);
getFCP(console.log);
getLCP(console.log);
getTTFB(console.log);
```

### Performance Budgets

**Webpack Bundle Analyser**:
```bash
# Analyse bundle size
npm run build -- --analyze
```

**Performance CI Checks**:
```yaml
# GitHub Actions performance check
- name: Lighthouse CI
  uses: treosh/lighthouse-ci-action@v9
  with:
    uploadArtifacts: true
    temporaryPublicStorage: true
```

## Optimisation Techniques

### Lazy Loading

**Component Lazy Loading**:
```javascript
// Lazy load heavy components
const AIGenerationPanel = lazy(() => 
  import('./components/AIGenerationPanel')
);

// Usage with Suspense
<Suspense fallback={<LoadingSpinner />}>
  <AIGenerationPanel />
</Suspense>
```

**Data Lazy Loading**:
```javascript
// Infinite scrolling with intersection observer
const useInfiniteScroll = (fetchMore) => {
  const [isFetching, setIsFetching] = useState(false);
  
  useEffect(() => {
    if (!isFetching) return;
    fetchMoreData();
  }, [isFetching]);
  
  const fetchMoreData = async () => {
    await fetchMore();
    setIsFetching(false);
  };
  
  return [isFetching, setIsFetching];
};
```

### Pre-loading Strategies

**Predictive Pre-loading**:
```javascript
// Pre-load likely next pages
const usePredictivePreload = () => {
  useEffect(() => {
    const preloadNextPage = () => {
      const link = document.createElement('link');
      link.rel = 'prefetch';
      link.href = '/api/demo-data?page=' + (currentPage + 1);
      document.head.appendChild(link);
    };
    
    setTimeout(preloadNextPage, 2000); // Pre-load after 2 seconds
  }, [currentPage]);
};
```

## Performance Checklist

### Development

- [ ] Bundle size under budget
- [ ] Code splitting implemented
- [ ] Images optimised and lazy loaded
- [ ] Fonts preloaded with font-display: swap
- [ ] Unused code removed
- [ ] Dependencies audited for size

### Production

- [ ] CDN configured for static assets
- [ ] Gzip/Brotli compression enabled
- [ ] HTTP/2 server push configured
- [ ] Cache headers optimised
- [ ] Database queries optimised
- [ ] Background jobs for heavy processing

### Monitoring

- [ ] Core Web Vitals tracked
- [ ] Performance budgets enforced
- [ ] Lighthouse CI integrated
- [ ] Real user monitoring enabled
- [ ] Performance alerts configured
- [ ] Regular performance reviews scheduled

---

← [Security](SECURITY.md) | [Back to README](../README.md) | [Next: Troubleshooting](TROUBLESHOOTING.md) →