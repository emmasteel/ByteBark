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

@description('Enable Azure Cosmos DB Free Tier (not supported on some subscriptions)')
param cosmosFreeTierEnabled bool = false

@description('App Configuration SKU')
@allowed(['Free','Standard'])
param appConfigSku string = 'Standard'

@description('Existing Log Analytics workspace resource ID. Leave empty to create one.')
param logAnalyticsWorkspaceId string = ''

@description('Workspace name used when creating a new Log Analytics workspace (ignored if logAnalyticsWorkspaceId is set).')
param logAnalyticsWorkspaceName string = ''

@description('Resource group name for the Log Analytics workspace when creating it. Defaults to current RG if empty.')
param logAnalyticsWorkspaceResourceGroup string = ''

@description('SKU for the Log Analytics workspace (when creating).')
param logAnalyticsSku string = 'PerGB2018'

@description('Retention in days for the Log Analytics workspace (when creating).')
param logAnalyticsRetentionDays int = 30

// Variables
var uniqueSuffix = substring(uniqueString(resourceGroup().id), 0, 6)
var appServicePlanName = '${resourcePrefix}-asp-${uniqueSuffix}'
var webAppName = '${resourcePrefix}-app-${uniqueSuffix}'
var cosmosDbName = '${resourcePrefix}-cosmos-${uniqueSuffix}'
var openAiName = '${resourcePrefix}-openai-${uniqueSuffix}'
var appConfigName = '${resourcePrefix}-config-${uniqueSuffix}'
var keyVaultName = '${resourcePrefix}-kv-${uniqueSuffix}'
var lawNameEffective = empty(logAnalyticsWorkspaceName) ? '${resourcePrefix}-law-${uniqueSuffix}' : logAnalyticsWorkspaceName
var lawRgEffective = empty(logAnalyticsWorkspaceResourceGroup) ? resourceGroup().name : logAnalyticsWorkspaceResourceGroup

// Optionally deploy a Log Analytics workspace (can be in a different RG if required by policy)
module logAnalytics 'modules/loganalytics.bicep' = if (empty(logAnalyticsWorkspaceId)) {
  name: 'loganalytics-deployment'
  scope: resourceGroup(lawRgEffective)
  params: {
    workspaceName: lawNameEffective
    location: location
    tags: tags
    sku: logAnalyticsSku
    retentionInDays: logAnalyticsRetentionDays
  }
}

// Deploy Azure OpenAI Service
module openAiService 'modules/openai.bicep' = {
  name: 'openai-deployment'
  params: {
    name: openAiName
    location: location
    tags: tags
    environmentName: environmentName

    keyVaultName: keyVaultName

    chatModelVersion: chatModelVersion
    embeddingsModelName: embeddingsModelName
    embeddingsModelVersion: embeddingsModelVersion

  }
  dependsOn: [keyVault]
}

// Deploy Cosmos DB
module cosmosDb 'modules/cosmosdb.bicep' = {
  name: 'cosmosdb-deployment'
  params: {
    accountName: cosmosDbName
    location: location
    tags: tags
    environmentName: environmentName

    keyVaultName: keyVaultName

    enableFreeTier: cosmosFreeTierEnabled

  }
  dependsOn: [keyVault]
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
    appConfigSku: appConfigSku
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
    openAiEndpoint: openAiService.outputs.endpoint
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
output logAnalyticsWorkspaceIdOut string = empty(logAnalyticsWorkspaceId) ? logAnalytics.outputs.workspaceId : logAnalyticsWorkspaceId
output deploymentComplete string = 'ByteBark infrastructure deployed successfully! Visit ${appService.outputs.webAppUrl} to access your application.'

// Add this output at the end of appconfig.bicep
// Output connection string from appconfig module
output connectionString string = appConfig.outputs.connectionString
