@description('Deploys Azure App Configuration instance for ByteBark')
param appConfigName string
param location string
param tags object
@allowed(['Free','Standard'])
param appConfigSku string = 'Standard'

resource appConfig 'Microsoft.AppConfiguration/configurationStores@2023-03-01' = {
  name: appConfigName
  location: location
  sku: {
    name: appConfigSku
  }
  tags: tags
}

@secure()
output connectionString string = appConfig.listKeys().value[0].connectionString

