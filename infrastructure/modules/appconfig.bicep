@description('Deploys an Azure App Configuration resource')
param appConfigName string
param location string
param tags object
param environmentName string
@allowed(['Free','Standard'])
param appConfigSku string = 'Standard'

resource appConfig 'Microsoft.AppConfiguration/configurationStores@2022-05-01' = {
  name: appConfigName
  location: location
  sku: {
    name: appConfigSku
  }
  tags: tags
}

output appConfigResourceId string = appConfig.id
output connectionString string = listKeys(appConfig.id, appConfig.apiVersion).primaryConnectionString

