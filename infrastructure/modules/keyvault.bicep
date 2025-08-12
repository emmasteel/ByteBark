@description('Azure Key Vault deployment for ByteBark secrets management')

// Parameters
param keyVaultName string
param location string
param tags object
param adminEmail string

// Variables
var tenantId = subscription().tenantId

// Key Vault
resource keyVault 'Microsoft.KeyVault/vaults@2023-07-01' = {
  name: keyVaultName
  location: location
  tags: tags
  properties: {
    enabledForDeployment: false
    enabledForTemplateDeployment: true
    enabledForDiskEncryption: false
    tenantId: tenantId
    accessPolicies: []  // Access policies will be added by the deployment scripts
    sku: {
      family: 'A'
      name: 'standard'
    }
    networkAcls: {
      defaultAction: 'Allow'
      bypass: 'AzureServices'
    }
    enableSoftDelete: true
    softDeleteRetentionInDays: 90
    enablePurgeProtection: false  // Disabled to allow easier cleanup in dev/staging
  }
}

// Generate a random session secret using deployment timestamp
var sessionSecretValue = uniqueString(resourceGroup().id, deployment().name)

// Store session secret in Key Vault
resource sessionSecret 'Microsoft.KeyVault/vaults/secrets@2023-07-01' = {
  parent: keyVault
  name: 'session-secret'
  properties: {
    value: sessionSecretValue
  }
}

// Placeholder secrets that will be populated by the deployment script
resource openAiKeyPlaceholder 'Microsoft.KeyVault/vaults/secrets@2023-07-01' = {
  parent: keyVault
  name: 'openai-api-key'
  properties: {
    value: 'placeholder-will-be-updated-by-script'
  }
}

resource cosmosDbKeyPlaceholder 'Microsoft.KeyVault/vaults/secrets@2023-07-01' = {
  parent: keyVault
  name: 'cosmos-db-key'
  properties: {
    value: 'placeholder-will-be-updated-by-script'
  }
}

resource azureAdClientIdPlaceholder 'Microsoft.KeyVault/vaults/secrets@2023-07-01' = {
  parent: keyVault
  name: 'azure-ad-client-id'
  properties: {
    value: 'placeholder-will-be-updated-by-script'
  }
}

resource azureAdClientSecretPlaceholder 'Microsoft.KeyVault/vaults/secrets@2023-07-01' = {
  parent: keyVault
  name: 'azure-ad-client-secret'
  properties: {
    value: 'placeholder-will-be-updated-by-script'
  }
}

resource azureAdTenantIdPlaceholder 'Microsoft.KeyVault/vaults/secrets@2023-07-01' = {
  parent: keyVault
  name: 'azure-ad-tenant-id'
  properties: {
    value: 'placeholder-will-be-updated-by-script'
  }
}

// Outputs
output keyVaultName string = keyVault.name
output keyVaultUri string = keyVault.properties.vaultUri
output resourceId string = keyVault.id