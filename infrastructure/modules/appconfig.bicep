@description('Azure App Configuration service deployment for ByteBark')

// Parameters
param appConfigName string
param location string
param tags object
param environmentName string

// Variables
var sku = environmentName == 'prod' ? 'Standard' : 'Free'

// App Configuration Service
resource appConfiguration 'Microsoft.AppConfiguration/configurationStores@2023-03-01' = {
  name: appConfigName
  location: location
  tags: tags
  sku: {
    name: sku
  }
  properties: {
    enablePurgeProtection: environmentName == 'prod'
    softDeleteRetentionInDays: environmentName == 'prod' ? 7 : 1
    publicNetworkAccess: 'Enabled'
    disableLocalAuth: false
  }
}

// Configuration values for the application
resource featureFlagsConfig 'Microsoft.AppConfiguration/configurationStores/keyValues@2023-03-01' = {
  parent: appConfiguration
  name: 'FeatureFlags:Authentication'
  properties: {
    value: 'true'
    contentType: 'application/json'
  }
}

resource featureFlagsExport 'Microsoft.AppConfiguration/configurationStores/keyValues@2023-03-01' = {
  parent: appConfiguration
  name: 'FeatureFlags:DataExport'
  properties: {
    value: 'true'
    contentType: 'application/json'
  }
}

resource featureFlagsCosmosDb 'Microsoft.AppConfiguration/configurationStores/keyValues@2023-03-01' = {
  parent: appConfiguration
  name: 'FeatureFlags:CosmosDB'
  properties: {
    value: 'true'
    contentType: 'application/json'
  }
}

resource appConfig 'Microsoft.AppConfiguration/configurationStores/keyValues@2023-03-01' = {
  parent: appConfiguration
  name: 'App:MaxDataGenerationCount'
  properties: {
    value: environmentName == 'prod' ? '10000' : '1000'
  }
}

resource rateLimitConfig 'Microsoft.AppConfiguration/configurationStores/keyValues@2023-03-01' = {
  parent: appConfiguration
  name: 'App:RateLimitPerMinute'
  properties: {
    value: environmentName == 'prod' ? '100' : '50'
  }
}

resource loggingConfig 'Microsoft.AppConfiguration/configurationStores/keyValues@2023-03-01' = {
  parent: appConfiguration
  name: 'Logging:Level'
  properties: {
    value: environmentName == 'prod' ? 'Warning' : 'Information'
  }
}

resource uiConfig 'Microsoft.AppConfiguration/configurationStores/keyValues@2023-03-01' = {
  parent: appConfiguration
  name: 'UI:Theme'
  properties: {
    value: 'auto'
  }
}

resource uiTitle 'Microsoft.AppConfiguration/configurationStores/keyValues@2023-03-01' = {
  parent: appConfiguration
  name: 'UI:Title'
  properties: {
    value: 'ByteBark - Demo Data Generator 🐺'
  }
}

// Outputs
output appConfigName string = appConfiguration.name
output endpoint string = appConfiguration.properties.endpoint
@description('App Configuration connection string - used for connecting to centralized configuration')
@secure()
output connectionString string = appConfiguration.listKeys().value[0].connectionString
output resourceId string = appConfiguration.id