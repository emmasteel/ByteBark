#!/bin/bash

set -e

echo "🐺 ByteBark Deployment Script"
echo "=============================="

# Check if Azure CLI is installed
if ! command -v az &> /dev/null; then
    echo "❌ Azure CLI is not installed. Please install it first."
    exit 1
fi

# Check if user is logged in
if ! az account show &> /dev/null; then
    echo "❌ Please login to Azure CLI first: az login"
    exit 1
fi

# Get parameters
RESOURCE_GROUP=${1:-"bytebark-rg"}
ENVIRONMENT=${2:-"dev"}
LOCATION=${3:-"Australia East"}

echo "📋 Deployment Configuration:"
echo "   Resource Group: $RESOURCE_GROUP"
echo "   Environment: $ENVIRONMENT"
echo "   Location: $LOCATION"

# Create resource group if it doesn't exist
echo "🔍 Checking resource group..."
if ! az group show --name "$RESOURCE_GROUP" &> /dev/null; then
    echo "📦 Creating resource group: $RESOURCE_GROUP"
    az group create --name "$RESOURCE_GROUP" --location "$LOCATION"
else
    echo "✅ Resource group exists: $RESOURCE_GROUP"
fi

# Deploy infrastructure
echo "🚀 Deploying infrastructure..."
az deployment group create \
    --resource-group "$RESOURCE_GROUP" \
    --template-file infrastructure/main.bicep \
    --parameters environment="$ENVIRONMENT" location="$LOCATION"

echo "✅ Deployment completed successfully!"
echo "🌐 Check the Azure portal for your deployed resources."

# Get deployment outputs
echo "📝 Fetching deployment outputs..."
DEPLOYMENT_NAME=$(az deployment group list --resource-group "$RESOURCE_GROUP" --query "[0].name" -o tsv)

if [ ! -z "$DEPLOYMENT_NAME" ]; then
    echo "🔗 Deployment outputs:"
    az deployment group show \
        --resource-group "$RESOURCE_GROUP" \
        --name "$DEPLOYMENT_NAME" \
        --query "properties.outputs" \
        --output table
fi