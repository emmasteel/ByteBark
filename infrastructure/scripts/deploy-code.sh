#!/bin/bash

# ByteBark Code Deployment Script
# Builds and deploys the application code to Azure App Service

set -e

# Colors for output
RED='\033[0;31m'
GREEN='\033[0;32m'
YELLOW='\033[1;33m'
CYAN='\033[0;36m'
NC='\033[0m'

print_message() {
    local color=$1
    local message=$2
    echo -e "${color}${message}${NC}"
}

# Check if we have the required parameters
if [ $# -lt 2 ]; then
    print_message "$RED" "Usage: $0 <web-app-name> <resource-group-name>"
    print_message "$YELLOW" "Example: $0 bytebark-app-abc123 rg-bytebark-dev"
    exit 1
fi

WEB_APP_NAME="$1"
RESOURCE_GROUP="$2"

print_message "$CYAN" "
🐺 ByteBark Code Deployment
==========================

Deploying to: $WEB_APP_NAME
Resource Group: $RESOURCE_GROUP
"

# Build the application
print_message "$YELLOW" "Building application..."
npm install
npm run build

# Create deployment package
print_message "$YELLOW" "Creating deployment package..."
rm -f bytebark-app.zip

# Create a temporary directory for deployment files
TEMP_DIR=$(mktemp -d)
cp -r dist/* "$TEMP_DIR/"
cp package.json "$TEMP_DIR/"
cp package-lock.json "$TEMP_DIR/"
cp -r src/client "$TEMP_DIR/"

# Create ZIP file from temp directory
cd "$TEMP_DIR"
zip -r "$OLDPWD/bytebark-app.zip" .
cd "$OLDPWD"

# Cleanup temp directory
rm -rf "$TEMP_DIR"

print_message "$GREEN" "Deployment package created: bytebark-app.zip"

# Deploy to Azure
print_message "$YELLOW" "Deploying to Azure App Service..."
az webapp deployment source config-zip \
    --resource-group "$RESOURCE_GROUP" \
    --name "$WEB_APP_NAME" \
    --src bytebark-app.zip

if [ $? -eq 0 ]; then
    print_message "$GREEN" "
🎉 Deployment successful!

Your application is now available at:
https://$WEB_APP_NAME.azurewebsites.net
    "
else
    print_message "$RED" "Deployment failed!"
    exit 1
fi

# Cleanup
rm -f bytebark-app.zip

print_message "$GREEN" "🐺 Code deployment complete!"