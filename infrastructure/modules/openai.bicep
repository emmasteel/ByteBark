@description('Name of the OpenAI resource')
param name string

@description('Location for the OpenAI resource')
param location string = 'East US'

@description('SKU for the OpenAI resource')
param sku string = 'S0'

resource openAI 'Microsoft.CognitiveServices/accounts@2023-05-01' = {
  name: name
  location: location
  sku: {
    name: sku
  }
  kind: 'OpenAI'
  properties: {
    apiProperties: {
      statisticsEnabled: false
    }
  }
}

resource gpt4Deployment 'Microsoft.CognitiveServices/accounts/deployments@2023-05-01' = {
  parent: openAI
  name: 'gpt-4'
  properties: {
    model: {
      format: 'OpenAI'
      name: 'gpt-4'
      version: '0613'
    }
  }
  sku: {
    name: 'Standard'
    capacity: 10
  }
}

output endpoint string = openAI.properties.endpoint
output primaryKey string = openAI.listKeys().key1