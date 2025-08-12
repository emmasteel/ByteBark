# API Endpoints Documentation

## Demo Data Generation and Management

### Generate Demo Data
Generate demo data using Azure OpenAI or mock data generation.

**Endpoint:** `POST /api/demo-data/generate`

**Request Body:**
```json
{
  "prompt": "employee data with names and departments",
  "count": 5,
  "saveToCosmosDb": true  // Optional: save to Cosmos DB if configured
}
```

**Response (Success):**
```json
{
  "success": true,
  "data": [
    {
      "id": 1,
      "name": "John Smith",
      "department": "Engineering",
      "title": "Manager",
      "salary": 45000,
      "email": "john.smith@company.com",
      "startDate": "2020-01-01"
    }
  ],
  "metadata": {
    "prompt": "employee data with names and departments",
    "count": 5,
    "generatedAt": "2025-01-01T00:00:00.000Z",
    "model": "gpt-4"
  },
  "savedDatasetId": "dataset_1703980800000_abc123def",  // Only if saved
  "cosmosDbDetails": {  // Only if saved
    "endpoint": "https://your-account.documents.azure.com:443/",
    "databaseId": "bytebark",
    "containerId": "datasets"
  },
  "message": "Dataset generated and saved successfully with ID: dataset_1703980800000_abc123def"
}
```

### Save Existing Dataset
Save an existing dataset to Cosmos DB.

**Endpoint:** `POST /api/demo-data/save`

**Request Body:**
```json
{
  "data": [
    {"id": 1, "name": "Sample Data"}
  ],
  "metadata": {
    "prompt": "sample data",
    "count": 1,
    "generatedAt": "2025-01-01T00:00:00.000Z",
    "model": "manual"
  }
}
```

**Response:**
```json
{
  "success": true,
  "savedDatasetId": "dataset_1703980800000_xyz456abc",
  "cosmosDbDetails": {
    "endpoint": "https://your-account.documents.azure.com:443/",
    "databaseId": "bytebark",
    "containerId": "datasets"
  },
  "message": "Dataset saved successfully with ID: dataset_1703980800000_xyz456abc"
}
```

### List Saved Datasets
Retrieve a list of all saved datasets from Cosmos DB.

**Endpoint:** `GET /api/demo-data/datasets?limit=50`

**Query Parameters:**
- `limit` (optional): Number of datasets to return (1-100, default: 50)

**Response:**
```json
{
  "success": true,
  "datasets": [
    {
      "id": "dataset_1703980800000_abc123def",
      "metadata": {
        "prompt": "employee data",
        "count": 5,
        "generatedAt": "2025-01-01T00:00:00.000Z",
        "model": "gpt-4",
        "savedAt": "2025-01-01T00:05:00.000Z"
      },
      "dataCount": 5
    }
  ],
  "cosmosDbDetails": {
    "endpoint": "https://your-account.documents.azure.com:443/",
    "databaseId": "bytebark",
    "containerId": "datasets"
  },
  "total": 1
}
```

### Get Specific Dataset
Retrieve a specific dataset by ID from Cosmos DB.

**Endpoint:** `GET /api/demo-data/datasets/:id`

**Response:**
```json
{
  "success": true,
  "dataset": {
    "id": "dataset_1703980800000_abc123def",
    "data": [
      {
        "id": 1,
        "name": "John Smith",
        "department": "Engineering"
      }
    ],
    "metadata": {
      "prompt": "employee data",
      "count": 5,
      "generatedAt": "2025-01-01T00:00:00.000Z",
      "model": "gpt-4",
      "savedAt": "2025-01-01T00:05:00.000Z"
    },
    "partitionKey": "employee_data"
  },
  "cosmosDbDetails": {
    "endpoint": "https://your-account.documents.azure.com:443/",
    "databaseId": "bytebark",
    "containerId": "datasets"
  }
}
```

### Service Health Check
Check the status of demo data generation and Cosmos DB services.

**Endpoint:** `GET /api/demo-data/health`

**Response:**
```json
{
  "status": "healthy",  // or "demo-mode", "unhealthy"
  "service": "demo-data",
  "mode": "Azure OpenAI",  // or "Mock data generation"
  "cosmosDb": "configured",  // or "not-configured"
  "timestamp": "2025-01-01T00:00:00.000Z"
}
```

## Error Responses

All endpoints return appropriate HTTP status codes and error messages:

**400 Bad Request:**
```json
{
  "error": "Validation Error",
  "message": "Prompt is required and must be a non-empty string"
}
```

**404 Not Found:**
```json
{
  "error": "Not Found",
  "message": "Dataset with ID dataset_123 not found"
}
```

**500 Internal Server Error:**
```json
{
  "error": "Internal Server Error",
  "message": "Failed to generate demo data. Please try again."
}
```

**503 Service Unavailable:**
```json
{
  "error": "Service Unavailable",
  "message": "Cosmos DB is not configured. Please check your environment variables."
}
```