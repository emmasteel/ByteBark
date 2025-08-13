@description('Main deployment template for ByteBark application - deploys all Azure resources required for the demo data generation application')

// Parameters
@allowed(['dev', 'staging', 'prod'])
param environmentName string = 'dev'

@description('Location for all resources')
@allowed([
  'australiaeast'
  'australiasoutheast'
  'eastus'
  'eastus2'
  'westus2'
  'westus3'
  'centralus'
  'southcentralus'
  'northcentralus'
  'westcentralus'
  'canadacentral'
  'canadaeast'
  'brazilsouth'
  'northeurope'
  'westeurope'
  'uksouth'
  'ukwest'
  'francecentral'
  'germanywestcentral'
  'switzerlandnorth'
  'norwayeast'
  'swedencentral'
  'southeastasia'
  'eastasia'
  'japaneast'
  'japanwest'
  'koreacentral'
  'koreasouth'
  'southafricanorth'
  'uaenorth'
  'centralindia'
  'southindia'
  'westindia'
])
param location string = 'australiaeast'

@description('Prefix for resource names (3-8 characters, lowercase letters and numbers only)')
@minLength(3)
@maxLength(8)
param resourcePrefix string

@description('Administrator email address for notifications')
param adminEmail string

@description('Tags to apply to all resources')
param tags object = {
  Environment: environmentName
  Application: 'ByteBark'
  Owner: adminEmail
  CreatedBy: 'ByteBark-IaC'
  CostCenter: 'Demo'
}

@description('Version for the gpt-35-turbo deployment (use 1106 or 0125).')
param chatModelVersion string = '0125'

@description('Embeddings model name (v3 family).')
param embeddingsModelName string = 'text-embedding-3-small'

@description('Embeddings model version.')
param embeddingsModelVersion string = '1'

// Variables
var uniqueSuffix = substring(uniqueString(resourceGroup().id), 0, 6)
var appServicePlanName = '${resourcePrefix}-asp-${uniqueSuffix}'
var webAppName = '${resourcePrefix}-app-${uniqueSuffix}'
var cosmosDbName = '${resourcePrefix}-cosmos-${uniqueSuffix}'
var openAiName = '${resourcePrefix}-openai-${uniqueSuffix}'
var appConfigName = '${resourcePrefix}-config-${uniqueSuffix}'
var keyVaultName = '${resourcePrefix}-kv-${uniqueSuffix}'

// Deploy Azure OpenAI Service
module openAiService 'modules/openai.bicep' = {
  name: 'openai-deployment'
  params: {
    name: openAiName
    location: location
    tags: tags
    environmentName: environmentName
    chatModelVersion: chatModelVersion
    embeddingsModelName: embeddingsModelName
    embeddingsModelVersion: embeddingsModelVersion
  }
}

// Deploy Cosmos DB
module cosmosDb 'modules/cosmosdb.bicep' = {
  name: 'cosmosdb-deployment'
  params: {
    accountName: cosmosDbName
    location: location
    tags: tags
    environmentName: environmentName
  }
}

// Deploy Key Vault for storing secrets
module keyVault 'modules/keyvault.bicep' = {
  name: 'keyvault-deployment'
  params: {
    keyVaultName: keyVaultName
    location: location
    tags: tags
    adminEmail: adminEmail
  }
}

// Deploy App Configuration
module appConfig 'modules/appconfig.bicep' = {
  name: 'appconfig-deployment'
  params: {
    appConfigName: appConfigName
    location: location
    tags: tags
    environmentName: environmentName
  }
}

// Deploy App Service
module appService 'modules/appservice.bicep' = {
  name: 'appservice-deployment'
  params: {
    appServicePlanName: appServicePlanName
    webAppName: webAppName
    location: location
    tags: tags
    environmentName: environmentName
    cosmosDbEndpoint: cosmosDb.outputs.endpoint
    cosmosDbKey: cosmosDb.outputs.primaryKey
    openAiEndpoint: openAiService.outputs.endpoint
    openAiKey: openAiService.outputs.key
    appConfigConnectionString: appConfig.outputs.connectionString
    keyVaultName: keyVault.outputs.keyVaultName
  }
}

// Deploy Azure AD App Registration (using existing or create new)
module adAppRegistration 'modules/ad-app.bicep' = {
  name: 'ad-app-deployment'
  params: {
    appName: '${resourcePrefix}-bytebark-${uniqueSuffix}'
    webAppUrl: appService.outputs.webAppUrl
    environmentName: environmentName
  }
}

// Output important values
output resourceGroupName string = resourceGroup().name
output webAppName string = webAppName
output webAppUrl string = appService.outputs.webAppUrl
output cosmosDbAccountName string = cosmosDbName
output openAiServiceName string = openAiName
output appConfigName string = appConfigName
output keyVaultName string = keyVaultName
output azureAdClientId string = adAppRegistration.outputs.clientId
output deploymentComplete string = 'ByteBark infrastructure deployed successfully! Visit ${appService.outputs.webAppUrl} to access your application.'
