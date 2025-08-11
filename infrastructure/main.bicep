@description('The name of the application')
param appName string = 'bytebark'

@description('The environment name (dev, staging, prod)')
param environment string = 'dev'

@description('The location for all resources')
param location string = resourceGroup().location

@description('The SKU for the App Service Plan')
param appServicePlanSku string = 'B1'

@description('The SKU for Cosmos DB')
param cosmosDbSku string = 'Standard'

var uniqueSuffix = substring(uniqueString(resourceGroup().id), 0, 6)
var resourcePrefix = '${appName}-${environment}-${uniqueSuffix}'

// App Service Plan
module appServicePlan 'modules/appservice.bicep' = {
  name: 'appServicePlan'
  params: {
    name: '${resourcePrefix}-asp'
    location: location
    sku: appServicePlanSku
  }
}

// Web App
module webApp 'modules/appservice.bicep' = {
  name: 'webApp'
  params: {
    name: '${resourcePrefix}-app'
    location: location
    appServicePlanId: appServicePlan.outputs.id
    nodeVersion: '18-lts'
  }
}

// Cosmos DB
module cosmosDb 'modules/cosmosdb.bicep' = {
  name: 'cosmosDb'
  params: {
    accountName: '${resourcePrefix}-cosmos'
    location: location
    databaseName: 'bytebark'
    containerName: 'demos'
  }
}

// Azure OpenAI
module openAI 'modules/openai.bicep' = {
  name: 'openAI'
  params: {
    name: '${resourcePrefix}-openai'
    location: 'East US' // Azure OpenAI has limited region availability
    sku: 'S0'
  }
}

// Application Configuration
resource appConfig 'Microsoft.AppConfiguration/configurationStores@2023-03-01' = {
  name: '${resourcePrefix}-appconfig'
  location: location
  sku: {
    name: 'free'
  }
  properties: {
    encryption: {}
    disableLocalAuth: false
  }
}

// Application Insights
resource appInsights 'Microsoft.Insights/components@2020-02-02' = {
  name: '${resourcePrefix}-ai'
  location: location
  kind: 'web'
  properties: {
    Application_Type: 'web'
    Request_Source: 'rest'
  }
}

// Outputs
output webAppUrl string = 'https://${webApp.outputs.defaultHostName}'
output cosmosDbEndpoint string = cosmosDb.outputs.endpoint
output openAIEndpoint string = openAI.outputs.endpoint
output appConfigEndpoint string = appConfig.properties.endpoint
output appInsightsInstrumentationKey string = appInsights.properties.InstrumentationKey