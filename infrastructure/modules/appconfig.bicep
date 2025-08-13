@description('Azure App Configuration service deployment for ByteBark')

// Parameters
param appConfigName string
param location string
param tags object
param environmentName string
@description('App Configuration SKU')
@allowed([
  'Free'
  'Standard'
])
param appConfigSku string = 'Standard'

// App Configuration Service
resource appConfiguration 'Microsoft.AppConfiguration/configurationStores@2023-03-01' = {
  name: appConfigName
  location: location
  tags: tags
  sku: {
    name: appConfigSku
  }
  properties: {
    publicNetworkAccess: 'Enabled'
    disableLocalAuth: false
  }
}

// Feature flags (use App Config feature flag schema)
var ffContentType = 'application/vnd.microsoft.appconfig.ff+json;charset=utf-8'

resource featureFlagAuthentication 'Microsoft.AppConfiguration/configurationStores/keyValues@2023-03-01' = {
  parent: appConfiguration
  // Key must be ".appconfig.featureflag/<featureName>"
  name: 'Authentication'
  properties: {
    contentType: ffContentType
    value: string({
      id: 'Authentication'
      enabled: true
      conditions: {
        client_filters: []
      }
    })
  }
}

resource featureFlagDataExport 'Microsoft.AppConfiguration/configurationStores/keyValues@2023-03-01' = {
  parent: appConfiguration
  name: 'DataExport'
  properties: {
    contentType: ffContentType
    value: string({
      id: 'DataExport'
      enabled: true
      conditions: {
        client_filters: []
      }
    })
  }
}

resource featureFlagCosmosDb 'Microsoft.AppConfiguration/configurationStores/keyValues@2023-03-01' = {
  parent: appConfiguration
  name: 'CosmosDB'
  properties: {
    contentType: ffContentType
    value: string({
      id: 'CosmosDB'
      enabled: true
      conditions: {
        client_filters: []
      }
    })
  }
}

// Configuration values for the application
resource appSettingMaxDataGeneration 'Microsoft.AppConfiguration/configurationStores/keyValues@2023-03-01' = {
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

output connectionString string = listKeys(appConfiguration.id, '2023-03-01').value[0].connectionString
output resourceId string = appConfiguration.id

