@description('Deploys Azure App Configuration instance for ByteBark')
param appConfigName string
param location string
param tags object
param environmentName string
@allowed(['Free','Standard'])
param appConfigSku string = 'Standard'

resource appConfig 'Microsoft.AppConfiguration/configurationStores@2023-05-01' = {
  name: appConfigName
  location: location
  sku: {
    name: appConfigSku
  }
  tags: tags
}

output connectionString string = appConfig.listKeys().primaryConnectionString

