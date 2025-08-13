@description('Azure OpenAI Service deployment for ByteBark')

// Parameters
param name string
param location string
param tags object
param environmentName string
param keyVaultName string

// Variables
var skuName = environmentName == 'prod' ? 'S0' : 'S0' // Standard tier for all environments
var deploymentName = 'gpt-35-turbo'
var modelName = 'gpt-35-turbo'
var modelVersion = '0613'
var deploymentCapacity = environmentName == 'prod' ? 30 : 10

// Azure OpenAI Service Account
resource openAiAccount 'Microsoft.CognitiveServices/accounts@2023-05-01' = {
  name: name
  location: location
  tags: tags
  kind: 'OpenAI'
  sku: {
    name: skuName
  }
  properties: {
    customSubDomainName: name
    networkAcls: {
      defaultAction: 'Allow'
      ipRules: []
      virtualNetworkRules: []
    }
    publicNetworkAccess: 'Enabled'
    apiProperties: {
      statisticsEnabled: false
    }
  }
}

// Model Deployment for GPT-3.5 Turbo
resource modelDeployment 'Microsoft.CognitiveServices/accounts/deployments@2023-05-01' = {
  parent: openAiAccount
  name: deploymentName
  properties: {
    model: {
      format: 'OpenAI'
      name: modelName
      version: modelVersion
    }
    raiPolicyName: 'Microsoft.Default'
  }
  sku: {
    name: 'Standard'
    capacity: deploymentCapacity
  }
}

// Optional: Deploy GPT-4 model if in production environment
resource gpt4ModelDeployment 'Microsoft.CognitiveServices/accounts/deployments@2023-05-01' = if (environmentName == 'prod') {
  parent: openAiAccount
  name: 'gpt-4'
  dependsOn: [modelDeployment] // Deploy GPT-4 after GPT-3.5 Turbo
  properties: {
    model: {
      format: 'OpenAI'
      name: 'gpt-4'
      version: '0613'
    }
    raiPolicyName: 'Microsoft.Default'
  }
  sku: {
    name: 'Standard'
    capacity: 10
  }
}

// Reference to existing Key Vault
resource keyVault 'Microsoft.KeyVault/vaults@2023-07-01' existing = {
  name: keyVaultName
}

// Store OpenAI API key in Key Vault
resource openAiKeySecret 'Microsoft.KeyVault/vaults/secrets@2023-07-01' = {
  parent: keyVault
  name: 'openai-api-key'
  properties: {
    value: openAiAccount.listKeys().key1
  }
}

// Outputs
output name string = openAiAccount.name
output endpoint string = openAiAccount.properties.endpoint
output deploymentName string = deploymentName
output gpt4DeploymentName string = environmentName == 'prod' ? 'gpt-4' : ''
output resourceId string = openAiAccount.id