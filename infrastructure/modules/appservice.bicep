@description('The name of the App Service Plan')
param name string

@description('The location for the App Service Plan')
param location string = resourceGroup().location

@description('The SKU for the App Service Plan')
param sku string = 'B1'

@description('App Service Plan ID (for Web App)')
param appServicePlanId string = ''

@description('Node.js version')
param nodeVersion string = '18-lts'

// App Service Plan
resource appServicePlan 'Microsoft.Web/serverfarms@2022-09-01' = if (appServicePlanId == '') {
  name: name
  location: location
  sku: {
    name: sku
  }
  kind: 'linux'
  properties: {
    reserved: true
  }
}

// Web App
resource webApp 'Microsoft.Web/sites@2022-09-01' = if (appServicePlanId != '') {
  name: name
  location: location
  properties: {
    serverFarmId: appServicePlanId
    siteConfig: {
      linuxFxVersion: 'NODE|${nodeVersion}'
      appSettings: [
        {
          name: 'WEBSITE_NODE_DEFAULT_VERSION'
          value: '~18'
        }
        {
          name: 'SCM_DO_BUILD_DURING_DEPLOYMENT'
          value: 'true'
        }
      ]
    }
    httpsOnly: true
  }
}

// Outputs
output id string = appServicePlanId == '' ? appServicePlan.id : webApp.id
output defaultHostName string = appServicePlanId != '' ? webApp.properties.defaultHostName : ''