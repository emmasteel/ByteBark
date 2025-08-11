# API Documentation 📚

ByteBark provides RESTful APIs for managing demo data using Azure OpenAI integration.

## Base URL

```
Production: https://your-app.azurewebsites.net/api
Development: http://localhost:3000/api
```

## Authentication

All API endpoints use API key authentication:

```bash
Authorization: Bearer your-api-key
Content-Type: application/json
```

## Demo Data Endpoints

### Generate Demo Data

Creates new demo data using Azure OpenAI.

```http
POST /api/demo-data/generate
```

**Request Body**:
```json
{
  "prompt": "Create a sample user profile for a software developer",
  "dataType": "user-profile",
  "count": 5,
  "options": {
    "includeAvatar": true,
    "complexity": "detailed"
  }
}
```

**Parameters**:
- `prompt` (string, required): Description of the data to generate
- `dataType` (string, required): Type of demo data (user-profile, product, article, etc.)
- `count` (integer, optional): Number of items to generate (default: 1, max: 20)
- `options` (object, optional): Additional generation options

**Response** (201 Created):
```json
{
  "success": true,
  "data": [
    {
      "id": "demo-123",
      "type": "user-profile",
      "content": {
        "name": "Sarah Johnson",
        "email": "sarah.johnson@example.com",
        "role": "Senior Software Developer",
        "skills": ["JavaScript", "React", "Node.js"],
        "experience": "5 years",
        "bio": "Passionate full-stack developer with expertise in modern web technologies"
      },
      "metadata": {
        "generated_at": "2024-01-15T10:30:00Z",
        "model": "gpt-4",
        "tokens_used": 150
      }
    }
  ],
  "totalItems": 1,
  "tokensUsed": 150
}
```

**Error Response** (400 Bad Request):
```json
{
  "success": false,
  "error": {
    "code": "INVALID_PROMPT",
    "message": "Prompt must be at least 10 characters long",
    "details": "The provided prompt is too short to generate meaningful content"
  }
}
```

### Get Demo Data

Retrieves existing demo data with pagination.

```http
GET /api/demo-data
```

**Query Parameters**:
- `page` (integer, optional): Page number (default: 1)
- `limit` (integer, optional): Items per page (default: 20, max: 100)
- `type` (string, optional): Filter by data type
- `search` (string, optional): Search within generated content

**Example Request**:
```http
GET /api/demo-data?page=1&limit=10&type=user-profile&search=developer
```

**Response** (200 OK):
```json
{
  "success": true,
  "data": [
    {
      "id": "demo-123",
      "type": "user-profile",
      "content": { /* generated content */ },
      "createdAt": "2024-01-15T10:30:00Z",
      "updatedAt": "2024-01-15T10:30:00Z"
    }
  ],
  "pagination": {
    "currentPage": 1,
    "totalPages": 5,
    "totalItems": 42,
    "hasNext": true,
    "hasPrevious": false
  }
}
```

### Get Single Demo Data Item

Retrieves a specific demo data item by ID.

```http
GET /api/demo-data/{id}
```

**Response** (200 OK):
```json
{
  "success": true,
  "data": {
    "id": "demo-123",
    "type": "user-profile",
    "content": { /* generated content */ },
    "metadata": { /* generation metadata */ },
    "createdAt": "2024-01-15T10:30:00Z",
    "updatedAt": "2024-01-15T10:30:00Z"
  }
}
```

**Error Response** (404 Not Found):
```json
{
  "success": false,
  "error": {
    "code": "DEMO_DATA_NOT_FOUND",
    "message": "Demo data item not found",
    "details": "No demo data exists with the provided ID"
  }
}
```

### Update Demo Data

Updates an existing demo data item.

```http
PUT /api/demo-data/{id}
```

**Request Body**:
```json
{
  "content": {
    "name": "Updated Name",
    "email": "updated@example.com"
  }
}
```

**Response** (200 OK):
```json
{
  "success": true,
  "data": {
    "id": "demo-123",
    "type": "user-profile",
    "content": { /* updated content */ },
    "updatedAt": "2024-01-15T11:00:00Z"
  }
}
```

### Delete Demo Data

Deletes a demo data item.

```http
DELETE /api/demo-data/{id}
```

**Response** (204 No Content)

## Data Types

### Supported Demo Data Types

- `user-profile`: User profiles with personal and professional information
- `product`: E-commerce product listings with descriptions
- `article`: Blog articles and news content
- `company`: Company profiles and descriptions
- `event`: Event listings with details
- `testimonial`: Customer testimonials and reviews
- `custom`: Custom data based on specific prompts

## AI Integration Endpoints

### Model Information

Get information about available AI models.

```http
GET /api/ai/models
```

**Response** (200 OK):
```json
{
  "success": true,
  "data": [
    {
      "name": "gpt-4",
      "displayName": "GPT-4",
      "maxTokens": 8192,
      "costPerToken": 0.00003,
      "available": true
    },
    {
      "name": "gpt-3.5-turbo",
      "displayName": "GPT-3.5 Turbo",
      "maxTokens": 4096,
      "costPerToken": 0.000002,
      "available": true
    }
  ]
}
```

### Token Usage

Get current token usage statistics.

```http
GET /api/ai/usage
```

**Response** (200 OK):
```json
{
  "success": true,
  "data": {
    "currentMonth": {
      "tokensUsed": 15420,
      "cost": 0.52,
      "requests": 89
    },
    "quota": {
      "monthlyLimit": 100000,
      "remaining": 84580
    }
  }
}
```

## Error Codes

| Code | Description |
|------|-------------|
| `INVALID_PROMPT` | Prompt validation failed |
| `QUOTA_EXCEEDED` | API usage quota exceeded |
| `MODEL_UNAVAILABLE` | Requested AI model is not available |
| `DEMO_DATA_NOT_FOUND` | Requested demo data item not found |
| `VALIDATION_ERROR` | Request data validation failed |
| `RATE_LIMIT_EXCEEDED` | Too many requests |
| `INTERNAL_ERROR` | Server error occurred |

## Rate Limiting

API endpoints are rate limited to ensure fair usage:

- **Generate Demo Data**: 10 requests per minute
- **Other endpoints**: 100 requests per minute

Rate limit headers are included in all responses:
```
X-RateLimit-Limit: 10
X-RateLimit-Remaining: 8
X-RateLimit-Reset: 1640995200
```

## SDKs and Client Libraries

### JavaScript/Node.js

```javascript
import { ByteBarkClient } from '@bytebark/client';

const client = new ByteBarkClient({
  apiKey: 'your-api-key',
  baseUrl: 'https://your-app.azurewebsites.net/api'
});

// Generate demo data
const result = await client.demoData.generate({
  prompt: 'Create user profiles for a fitness app',
  dataType: 'user-profile',
  count: 5
});
```

### Python

```python
from bytebark import ByteBarkClient

client = ByteBarkClient(
    api_key='your-api-key',
    base_url='https://your-app.azurewebsites.net/api'
)

# Generate demo data
result = client.demo_data.generate(
    prompt='Create user profiles for a fitness app',
    data_type='user-profile',
    count=5
)
```

---

← [Contributing Guide](CONTRIBUTING.md) | [Back to README](../README.md) | [Next: Security](SECURITY.md) →