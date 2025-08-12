#!/bin/bash

# ByteBark Azure Deployment Script
# Deploys the complete ByteBark solution to Azure

set -e  # Exit on any error

# Colors for output
RED='\033[0;31m'
GREEN='\033[0;32m'
YELLOW='\033[1;33m'
BLUE='\033[0;34m'
CYAN='\033[0;36m'
NC='\033[0m' # No Color

# Function to print colored messages
print_message() {
    local color=$1
    local message=$2
    echo -e "${color}${message}${NC}"
}

# Function to prompt for user input with validation
get_user_input() {
    local prompt=$1
    local default_value=$2
    local validation_pattern=$3
    local input=""
    
    while true; do
        if [ -n "$default_value" ]; then
            echo -n "$prompt [$default_value]: "
            read -r input
            if [ -z "$input" ]; then
                input="$default_value"
            fi
        else
            echo -n "$prompt: "
            read -r input
        fi
        
        if [ -z "$validation_pattern" ] || [[ "$input" =~ $validation_pattern ]]; then
            echo "$input"
            break
        else
            print_message "$RED" "Invalid input. Please try again."
        fi
    done
}

# Function to check if command exists
command_exists() {
    command -v "$1" >/dev/null 2>&1
}

# Display banner
print_message "$CYAN" "
🐺 ByteBark Azure Deployment Script
====================================

This script will deploy the complete ByteBark solution to Azure.
"

# Default values
ENVIRONMENT="dev"
LOCATION="australiaeast"
RESOURCE_PREFIX="bytebark"
SKIP_LOGIN=false

# Parse command line arguments
while [[ $# -gt 0 ]]; do
    case $1 in
        -e|--environment)
            ENVIRONMENT="$2"
            shift 2
            ;;
        -l|--location)
            LOCATION="$2"
            shift 2
            ;;
        -p|--prefix)
            RESOURCE_PREFIX="$2"
            shift 2
            ;;
        --skip-login)
            SKIP_LOGIN=true
            shift
            ;;
        -h|--help)
            echo "Usage: $0 [OPTIONS]"
            echo ""
            echo "Options:"
            echo "  -e, --environment   Environment (dev|staging|prod). Default: dev"
            echo "  -l, --location      Azure region. Default: australiaeast"
            echo "  -p, --prefix        Resource prefix (3-8 chars). Default: bytebark"
            echo "      --skip-login    Skip Azure CLI login"
            echo "  -h, --help          Show this help message"
            echo ""
            echo "Examples:"
            echo "  $0"
            echo "  $0 --environment prod --location australiaeast --prefix mybark"
            exit 0
            ;;
        *)
            print_message "$RED" "Unknown option: $1"
            echo "Use --help for usage information."
            exit 1
            ;;
    esac
done

# Check prerequisites
print_message "$YELLOW" "Checking prerequisites..."

if ! command_exists az; then
    print_message "$RED" "Error: Azure CLI is not installed."
    echo "Please install it from: https://docs.microsoft.com/cli/azure/install-azure-cli"
    exit 1
fi

if ! command_exists jq; then
    print_message "$YELLOW" "Warning: jq is not installed. Some features may not work optimally."
    echo "Consider installing jq for better JSON processing."
fi

# Validate Azure CLI extensions
validate_azure_extensions() {
    print_message "$YELLOW" "Validating Azure CLI extensions..."
    
    # Create a temporary file to capture stderr
    temp_error_file=$(mktemp)
    
    # Run az extension list and capture exit code
    if ! az extension list -o none 2>"$temp_error_file"; then
        error_content=$(cat "$temp_error_file" 2>/dev/null || echo "")
        rm -f "$temp_error_file"
        
        if [[ "$error_content" == *"Access is denied"* ]] || [[ "$error_content" == *"PermissionError"* ]]; then
            print_message "$RED" "Detected inaccessible or corrupted Azure CLI extension cache."
            print_message "$YELLOW" "This commonly occurs when Azure CLI extensions have permission issues."
            print_message "$YELLOW" "You can remove the extensions folder and let Azure CLI reinstall them."
            
            echo -n "Remove the extensions folder now? (y/N): "
            read -r fix_extensions
            
            if [[ "$fix_extensions" =~ ^[Yy]$ ]]; then
                ext_path="$HOME/.azure/cliextensions"
                if [ -d "$ext_path" ]; then
                    if rm -rf "$ext_path"; then
                        print_message "$GREEN" "Extension cache removed. Azure CLI will recreate it on demand."
                    else
                        print_message "$YELLOW" "Could not remove extension cache automatically. Please manually delete:"
                        print_message "$YELLOW" "$ext_path"
                        print_message "$YELLOW" "Then restart this script."
                        exit 1
                    fi
                else
                    print_message "$GREEN" "Extension cache directory not found. Continuing with deployment."
                fi
            else
                print_message "$YELLOW" "Deployment cancelled. To fix manually:"
                print_message "$YELLOW" "1. Delete: ~/.azure/cliextensions"
                print_message "$YELLOW" "2. Restart this script"
                exit 1
            fi
        else
            print_message "$RED" "Azure CLI extension validation failed with unexpected error:"
            print_message "$RED" "$error_content"
            print_message "$YELLOW" "Continuing with deployment..."
        fi
    else
        rm -f "$temp_error_file"
        print_message "$GREEN" "Azure CLI extensions validated successfully."
    fi
}

validate_azure_extensions

# Enhanced Azure Authentication
authenticate_azure() {
    print_message "$YELLOW" "Validating Azure authentication..."
    
    # Check if Azure CLI is authenticated
    if ! az account show >/dev/null 2>&1; then
        print_message "$YELLOW" "Not authenticated. Initiating Azure login..."
        if ! az login --use-device-code; then
            print_message "$RED" "Azure login failed. Please try again."
            exit 1
        fi
        print_message "$GREEN" "Azure login successful!"
    else
        CURRENT_USER=$(az account show --query "user.name" -o tsv 2>/dev/null)
        SUBSCRIPTION_NAME=$(az account show --query "name" -o tsv 2>/dev/null)
        print_message "$GREEN" "Already authenticated as: $CURRENT_USER"
        print_message "$GREEN" "Using subscription: $SUBSCRIPTION_NAME"
    fi
    
    # Validate token hasn't expired by making a test call
    print_message "$YELLOW" "Validating authentication token..."
    if ! az account list-locations >/dev/null 2>&1; then
        print_message "$YELLOW" "Authentication token expired. Re-authenticating..."
        if ! az login --use-device-code; then
            print_message "$RED" "Re-authentication failed. Please try again."
            exit 1
        fi
        print_message "$GREEN" "Re-authentication successful!"
    fi
    
    # Ensure Microsoft Graph access for Azure AD operations
    print_message "$YELLOW" "Ensuring Microsoft Graph permissions..."
    if ! az account get-access-token --resource-type ms-graph >/dev/null 2>&1; then
        print_message "$YELLOW" "Microsoft Graph permissions required. Requesting consent..."
        if ! az login --scope https://graph.microsoft.com/.default --allow-no-subscriptions; then
            print_message "$RED" "Failed to acquire Microsoft Graph permissions."
            print_message "$YELLOW" "This is required for Azure AD app registration operations."
            exit 1
        fi
        print_message "$GREEN" "Microsoft Graph permissions acquired!"
    fi
    
    # Validate user has required permissions
    print_message "$YELLOW" "Validating deployment permissions..."
    CURRENT_SUBSCRIPTION=$(az account show --query "id" -o tsv)
    USER_ROLES=$(az role assignment list --assignee "$(az account show --query "user.name" -o tsv)" --scope "/subscriptions/$CURRENT_SUBSCRIPTION" --query "[].roleDefinitionName" -o tsv 2>/dev/null || echo "")
    
    if [[ "$USER_ROLES" == *"Owner"* ]] || [[ "$USER_ROLES" == *"Contributor"* ]]; then
        print_message "$GREEN" "Sufficient permissions detected for deployment."
    else
        print_message "$YELLOW" "Warning: Could not verify Owner/Contributor permissions."
        print_message "$YELLOW" "You may encounter permission errors during deployment."
        echo -n "Do you want to continue anyway? (y/N): "
        read -r CONTINUE
        if [[ ! "$CONTINUE" =~ ^[Yy]$ ]]; then
            print_message "$YELLOW" "Deployment cancelled by user."
            exit 0
        fi
    fi
    
    print_message "$GREEN" "Azure authentication validation complete!"
}

# Perform Azure authentication unless explicitly skipped
if [ "$SKIP_LOGIN" = false ]; then
    authenticate_azure
fi

# Get user configuration
print_message "$CYAN" "
Configuration Setup
==================="

# Valid locations
VALID_LOCATIONS="australiaeast australiasoutheast eastus eastus2 westus2 westus3 centralus southcentralus northcentralus westcentralus canadacentral canadaeast brazilsouth northeurope westeurope uksouth ukwest francecentral germanywestcentral switzerlandnorth norwayeast swedencentral southeastasia eastasia japaneast japanwest koreacentral koreasouth southafricanorth uaenorth centralindia southindia westindia"

# Resource Group
RESOURCE_GROUP_NAME=$(get_user_input "Enter Resource Group name" "rg-${RESOURCE_PREFIX}-${ENVIRONMENT}")

# Location validation
while true; do
    LOCATION=$(get_user_input "Enter Azure region" "$LOCATION")
    if echo "$VALID_LOCATIONS" | grep -q "$LOCATION"; then
        break
    else
        print_message "$RED" "Invalid location. Please choose from: $VALID_LOCATIONS"
    fi
done

# Resource prefix validation
RESOURCE_PREFIX=$(get_user_input "Enter resource prefix (3-8 chars, lowercase)" "$RESOURCE_PREFIX" "^[a-z0-9]{3,8}$")

# Admin email validation
ADMIN_EMAIL=$(get_user_input "Enter admin email address" "" "^[^\s@]+@[^\s@]+\.[^\s@]+$")

# Subscription selection
print_message "$YELLOW" "
Select Azure Subscription:"
az account list --query "[].{name:name, id:id, isDefault:isDefault}" -o table

echo -n "Enter subscription ID (or press Enter for default): "
read -r SUBSCRIPTION_ID

if [ -n "$SUBSCRIPTION_ID" ]; then
    az account set --subscription "$SUBSCRIPTION_ID"
fi

# Create or verify resource group
print_message "$YELLOW" "
Setting up Resource Group..."

if ! az group show --name "$RESOURCE_GROUP_NAME" >/dev/null 2>&1; then
    print_message "$GREEN" "Creating resource group: $RESOURCE_GROUP_NAME"
    az group create --name "$RESOURCE_GROUP_NAME" --location "$LOCATION" --tags Environment="$ENVIRONMENT" Application=ByteBark
else
    print_message "$GREEN" "Using existing resource group: $RESOURCE_GROUP_NAME"
fi

# Deploy infrastructure
print_message "$YELLOW" "
Deploying Azure Infrastructure..."
print_message "$YELLOW" "This may take 10-15 minutes..."

DEPLOYMENT_NAME="bytebark-deployment-$(date +%Y%m%d-%H%M%S)"

# Create parameters JSON
PARAMETERS_JSON=$(cat << EOF
{
    "environmentName": {"value": "$ENVIRONMENT"},
    "location": {"value": "$LOCATION"},
    "resourcePrefix": {"value": "$RESOURCE_PREFIX"},
    "adminEmail": {"value": "$ADMIN_EMAIL"}
}
EOF
)

# Execute deployment
DEPLOYMENT_OUTPUT=$(az deployment group create \
    --resource-group "$RESOURCE_GROUP_NAME" \
    --template-file "infrastructure/main.bicep" \
    --parameters "$PARAMETERS_JSON" \
    --name "$DEPLOYMENT_NAME" \
    --query "properties.outputs" \
    -o json)

if [ $? -ne 0 ]; then
    print_message "$RED" "Infrastructure deployment failed"
    exit 1
fi

# Parse deployment outputs
if command_exists jq; then
    WEB_APP_NAME=$(echo "$DEPLOYMENT_OUTPUT" | jq -r '.webAppName.value')
    WEB_APP_URL=$(echo "$DEPLOYMENT_OUTPUT" | jq -r '.webAppUrl.value')
    COSMOS_DB_NAME=$(echo "$DEPLOYMENT_OUTPUT" | jq -r '.cosmosDbAccountName.value')
    OPENAI_SERVICE_NAME=$(echo "$DEPLOYMENT_OUTPUT" | jq -r '.openAiServiceName.value')
    KEY_VAULT_NAME=$(echo "$DEPLOYMENT_OUTPUT" | jq -r '.keyVaultName.value')
    APP_CONFIG_NAME=$(echo "$DEPLOYMENT_OUTPUT" | jq -r '.appConfigName.value')
else
    # Fallback parsing without jq
    WEB_APP_NAME=$(echo "$DEPLOYMENT_OUTPUT" | grep -o '"webAppName":{"value":"[^"]*"' | cut -d'"' -f4)
    WEB_APP_URL=$(echo "$DEPLOYMENT_OUTPUT" | grep -o '"webAppUrl":{"value":"[^"]*"' | cut -d'"' -f4)
    COSMOS_DB_NAME=$(echo "$DEPLOYMENT_OUTPUT" | grep -o '"cosmosDbAccountName":{"value":"[^"]*"' | cut -d'"' -f4)
    OPENAI_SERVICE_NAME=$(echo "$DEPLOYMENT_OUTPUT" | grep -o '"openAiServiceName":{"value":"[^"]*"' | cut -d'"' -f4)
    KEY_VAULT_NAME=$(echo "$DEPLOYMENT_OUTPUT" | grep -o '"keyVaultName":{"value":"[^"]*"' | cut -d'"' -f4)
    APP_CONFIG_NAME=$(echo "$DEPLOYMENT_OUTPUT" | grep -o '"appConfigName":{"value":"[^"]*"' | cut -d'"' -f4)
fi

# Create Azure AD App Registration
print_message "$YELLOW" "
Creating Azure AD App Registration..."

APP_NAME="${RESOURCE_PREFIX}-bytebark-app"
REDIRECT_URI="${WEB_APP_URL}/auth/callback"

# Check if app already exists
EXISTING_APP=$(az ad app list --display-name "$APP_NAME" --query "[0].appId" -o tsv)

if [ -z "$EXISTING_APP" ] || [ "$EXISTING_APP" = "null" ]; then
    print_message "$GREEN" "Creating new Azure AD app registration..."
    
    # Create the app registration
    APP_ID=$(az ad app create \
        --display-name "$APP_NAME" \
        --web-redirect-uris "$REDIRECT_URI" \
        --enable-id-token-issuance true \
        --query "appId" \
        -o tsv)
    
    # Create service principal
    az ad sp create --id "$APP_ID" >/dev/null 2>&1 || print_message "$YELLOW" "Warning: Failed to create service principal"
    
    # Generate client secret
    CLIENT_SECRET=$(az ad app credential reset --id "$APP_ID" --query "password" -o tsv)
    
else
    print_message "$GREEN" "Using existing Azure AD app registration..."
    APP_ID="$EXISTING_APP"
    
    # Reset client secret
    CLIENT_SECRET=$(az ad app credential reset --id "$APP_ID" --query "password" -o tsv)
fi

# Get tenant ID
TENANT_ID=$(az account show --query "tenantId" -o tsv)

# Update Key Vault secrets with actual values
print_message "$YELLOW" "
Configuring secrets..."

# Set Azure AD secrets
az keyvault secret set --vault-name "$KEY_VAULT_NAME" --name "azure-ad-client-id" --value "$APP_ID" >/dev/null
az keyvault secret set --vault-name "$KEY_VAULT_NAME" --name "azure-ad-client-secret" --value "$CLIENT_SECRET" >/dev/null
az keyvault secret set --vault-name "$KEY_VAULT_NAME" --name "azure-ad-tenant-id" --value "$TENANT_ID" >/dev/null

# Get and set other service secrets
OPENAI_KEY=$(az cognitiveservices account keys list --name "$OPENAI_SERVICE_NAME" --resource-group "$RESOURCE_GROUP_NAME" --query "key1" -o tsv)
az keyvault secret set --vault-name "$KEY_VAULT_NAME" --name "openai-api-key" --value "$OPENAI_KEY" >/dev/null

COSMOS_KEY=$(az cosmosdb keys list --name "$COSMOS_DB_NAME" --resource-group "$RESOURCE_GROUP_NAME" --query "primaryMasterKey" -o tsv)
az keyvault secret set --vault-name "$KEY_VAULT_NAME" --name "cosmos-db-key" --value "$COSMOS_KEY" >/dev/null

# Restart web app to pick up new configuration
print_message "$YELLOW" "
Restarting web application..."
az webapp restart --name "$WEB_APP_NAME" --resource-group "$RESOURCE_GROUP_NAME" >/dev/null

# Display deployment results
print_message "$GREEN" "
🎉 Deployment Completed Successfully!
====================================="

print_message "$CYAN" "
Deployed Resources:"
print_message "$NC" "• Web Application: $WEB_APP_URL"
print_message "$NC" "• Resource Group: $RESOURCE_GROUP_NAME"
print_message "$NC" "• Cosmos DB: $COSMOS_DB_NAME"
print_message "$NC" "• OpenAI Service: $OPENAI_SERVICE_NAME"
print_message "$NC" "• Key Vault: $KEY_VAULT_NAME"
print_message "$NC" "• App Config: $APP_CONFIG_NAME"

print_message "$CYAN" "
Azure AD Configuration:"
print_message "$NC" "• App Registration ID: $APP_ID"
print_message "$NC" "• Tenant ID: $TENANT_ID"
print_message "$NC" "• Redirect URI: $REDIRECT_URI"

print_message "$YELLOW" "
📝 Next Steps:"
print_message "$NC" "1. Visit your application: $WEB_APP_URL"
print_message "$NC" "2. Deploy your code using 'az webapp deployment source config-zip'"
print_message "$NC" "3. Configure any additional Azure AD permissions if needed"
print_message "$NC" "4. Review and customize app configuration settings"

print_message "$GREEN" "
🐺 Happy demo data generation!"

exit 0