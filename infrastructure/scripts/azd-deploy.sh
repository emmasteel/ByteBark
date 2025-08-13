#!/bin/bash

# Azure Developer CLI Compatible Deployment Script
# Deploys ByteBark using azd patterns for faster, incremental deployments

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

# Function to check if command exists
command_exists() {
    command -v "$1" >/dev/null 2>&1
}

# Function to load environment configuration
load_environment_config() {
    local env_name=$1
    local env_dir=".azure/environments/$env_name"
    
    if [ ! -d "$env_dir" ]; then
        print_message "$RED" "Environment directory not found: $env_dir"
        exit 1
    fi
    
    if [ -f "$env_dir/.env" ]; then
        set -a  # Automatically export all variables
        source "$env_dir/.env"
        set +a
        print_message "$GREEN" "Loaded environment configuration for: $env_name"
    else
        print_message "$YELLOW" "No .env file found in $env_dir, using defaults"
    fi
}

# Function to get user input with validation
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

# Display help
show_help() {
    echo "Usage: $0 [options]"
    echo ""
    echo "Options:"
    echo "  --environment, -e    Environment (dev|staging|production) [default: dev]"
    echo "  --location, -l       Azure region [default: australiaeast]"
    echo "  --prefix, -p         Resource prefix [default: bytebark]"
    echo "  --provision-only     Only provision infrastructure, skip deployment"
    echo "  --deploy-only        Only deploy code, skip provisioning"
    echo "  --help, -h           Show this help message"
    echo ""
    echo "Examples:"
    echo "  $0                                       # Deploy with defaults"
    echo "  $0 --environment staging                 # Deploy to staging"
    echo "  $0 --provision-only --environment prod   # Only provision prod infrastructure"
}

# Parse command line arguments
ENVIRONMENT="dev"
LOCATION="australiaeast"
RESOURCE_PREFIX="bytebark"
PROVISION_ONLY=false
DEPLOY_ONLY=false

while [[ $# -gt 0 ]]; do
    case $1 in
        --environment|-e)
            ENVIRONMENT="$2"
            shift 2
            ;;
        --location|-l)
            LOCATION="$2"
            shift 2
            ;;
        --prefix|-p)
            RESOURCE_PREFIX="$2"
            shift 2
            ;;
        --provision-only)
            PROVISION_ONLY=true
            shift
            ;;
        --deploy-only)
            DEPLOY_ONLY=true
            shift
            ;;
        --help|-h)
            show_help
            exit 0
            ;;
        *)
            print_message "$RED" "Unknown option: $1"
            echo "Use --help for usage information."
            exit 1
            ;;
    esac
done

print_message "$CYAN" "
🐺 ByteBark Azure Developer CLI Deployment
============================================"

# Load environment configuration
load_environment_config "$ENVIRONMENT"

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

# Enhanced Azure Authentication
authenticate_azure() {
    print_message "$YELLOW" "Validating Azure authentication..."
    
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
}

authenticate_azure

# Get configuration values (with fallbacks to environment or prompts)
if [ -z "$AZURE_SUBSCRIPTION_ID" ]; then
    print_message "$YELLOW" "Select Azure Subscription:"
    az account list --query "[].{name:name, id:id, isDefault:isDefault}" -o table
    echo -n "Enter subscription ID (or press Enter for default): "
    read -r AZURE_SUBSCRIPTION_ID
fi

if [ -n "$AZURE_SUBSCRIPTION_ID" ]; then
    az account set --subscription "$AZURE_SUBSCRIPTION_ID"
fi

# Set up resource group name
if [ -z "$AZURE_RESOURCE_GROUP" ]; then
    AZURE_RESOURCE_GROUP="rg-${RESOURCE_PREFIX}-${ENVIRONMENT}"
fi

# Get admin email if not set
if [ -z "$ADMIN_EMAIL" ]; then
    ADMIN_EMAIL=$(get_user_input "Enter admin email address" "" "^[^\s@]+@[^\s@]+\.[^\s@]+$")
fi

print_message "$GREEN" "
Configuration:
- Environment: $ENVIRONMENT
- Location: $LOCATION  
- Resource Group: $AZURE_RESOURCE_GROUP
- Resource Prefix: $RESOURCE_PREFIX
- Admin Email: $ADMIN_EMAIL"

# Create or verify resource group
if [ "$PROVISION_ONLY" = true ] || [ "$DEPLOY_ONLY" = false ]; then
    print_message "$YELLOW" "Setting up Resource Group..."
    
    if ! az group show --name "$AZURE_RESOURCE_GROUP" >/dev/null 2>&1; then
        print_message "$GREEN" "Creating resource group: $AZURE_RESOURCE_GROUP"
        az group create --name "$AZURE_RESOURCE_GROUP" --location "$LOCATION" --tags Environment="$ENVIRONMENT" Application=ByteBark
    else
        print_message "$GREEN" "Using existing resource group: $AZURE_RESOURCE_GROUP"
    fi
fi

# Function to deploy infrastructure using incremental mode
deploy_infrastructure() {
    print_message "$YELLOW" "Deploying Azure Infrastructure with incremental deployment..."
    
    DEPLOYMENT_NAME="bytebark-azd-$(date +%Y%m%d-%H%M%S)"
    
    # Create parameters JSON from environment variables
    PARAMETERS_JSON=$(cat << EOF
{
    "environmentName": {"value": "$ENVIRONMENT"},
    "location": {"value": "$LOCATION"},
    "resourcePrefix": {"value": "$RESOURCE_PREFIX"},
    "adminEmail": {"value": "$ADMIN_EMAIL"},
    "cosmosFreeTierEnabled": {"value": ${COSMOS_FREE_TIER_ENABLED:-false}},
    "appConfigSku": {"value": "${APP_CONFIG_SKU:-Standard}"},
    "logAnalyticsRetentionDays": {"value": ${LOG_ANALYTICS_RETENTION_DAYS:-30}},
    "chatModelVersion": {"value": "${CHAT_MODEL_VERSION:-0125}"},
    "embeddingsModelName": {"value": "${EMBEDDINGS_MODEL_NAME:-text-embedding-3-small}"},
    "embeddingsModelVersion": {"value": "${EMBEDDINGS_MODEL_VERSION:-1}"}
}
EOF
)
    
    # Execute deployment with incremental mode and validation
    print_message "$BLUE" "Validating deployment template..."
    az deployment group validate \
        --resource-group "$AZURE_RESOURCE_GROUP" \
        --template-file "infrastructure/main.bicep" \
        --parameters "$PARAMETERS_JSON" \
        --output table
    
    if [ $? -ne 0 ]; then
        print_message "$RED" "Template validation failed"
        exit 1
    fi
    
    print_message "$GREEN" "Template validation successful!"
    print_message "$BLUE" "Executing incremental deployment..."
    
    # Use incremental mode for faster deployments
    DEPLOYMENT_OUTPUT=$(az deployment group create \
        --resource-group "$AZURE_RESOURCE_GROUP" \
        --template-file "infrastructure/main.bicep" \
        --parameters "$PARAMETERS_JSON" \
        --name "$DEPLOYMENT_NAME" \
        --mode Incremental \
        --query "properties.outputs" \
        -o json)
    
    if [ $? -ne 0 ]; then
        print_message "$RED" "Infrastructure deployment failed"
        exit 1
    fi
    
    # Save deployment state for future reference
    DEPLOYMENT_STATE_FILE=".azure/environments/$ENVIRONMENT/.azure-deployment-state.json"
    SAFE_STATE_FILE=".azure/environments/$ENVIRONMENT/.azure-deployment-state-safe.json"
    
    # Save full state (with sensitive data, ignored by git)
    echo "$DEPLOYMENT_OUTPUT" > "$DEPLOYMENT_STATE_FILE"
    
    # Create sanitized state without sensitive connection strings
    if command_exists jq; then
        echo "$DEPLOYMENT_OUTPUT" | jq 'del(.connectionString)' > "$SAFE_STATE_FILE"
        print_message "$GREEN" "Deployment state saved to: $DEPLOYMENT_STATE_FILE"
        print_message "$GREEN" "Sanitized state saved to: $SAFE_STATE_FILE (safe to commit)"
    else
        # Fallback if jq is not available - save full state but warn
        echo "$DEPLOYMENT_OUTPUT" > "$SAFE_STATE_FILE"
        print_message "$YELLOW" "jq not found - sanitized state may contain sensitive data"
        print_message "$GREEN" "Deployment state saved to: $DEPLOYMENT_STATE_FILE"
    fi
    
    # Parse deployment outputs
    if command_exists jq; then
        WEB_APP_NAME=$(echo "$DEPLOYMENT_OUTPUT" | jq -r '.webAppName.value')
        WEB_APP_URL=$(echo "$DEPLOYMENT_OUTPUT" | jq -r '.webAppUrl.value')
        print_message "$GREEN" "Infrastructure deployed successfully!"
        print_message "$CYAN" "Web App: $WEB_APP_NAME"
        print_message "$CYAN" "URL: $WEB_APP_URL"
    fi
    
    return 0
}

# Function to deploy application code  
deploy_application() {
    print_message "$YELLOW" "Building and deploying application code..."
    
    # Build the application
    print_message "$BLUE" "Building application..."
    npm run build
    
    if [ $? -ne 0 ]; then
        print_message "$RED" "Application build failed"
        exit 1
    fi
    
    # Deploy application if we have the deployment state
    DEPLOYMENT_STATE_FILE=".azure/environments/$ENVIRONMENT/.azure-deployment-state.json"
    SAFE_STATE_FILE=".azure/environments/$ENVIRONMENT/.azure-deployment-state-safe.json"
    
    # Use full state file if available, otherwise use safe state file
    STATE_FILE_TO_USE=""
    if [ -f "$DEPLOYMENT_STATE_FILE" ]; then
        STATE_FILE_TO_USE="$DEPLOYMENT_STATE_FILE"
        print_message "$BLUE" "Using full deployment state file"
    elif [ -f "$SAFE_STATE_FILE" ]; then
        STATE_FILE_TO_USE="$SAFE_STATE_FILE"
        print_message "$BLUE" "Using sanitized deployment state file"
    fi
    
    if [ -n "$STATE_FILE_TO_USE" ] && command_exists jq; then
        WEB_APP_NAME=$(jq -r '.webAppName.value' "$STATE_FILE_TO_USE")
        
        if [ "$WEB_APP_NAME" != "null" ] && [ -n "$WEB_APP_NAME" ]; then
            print_message "$BLUE" "Deploying to App Service: $WEB_APP_NAME"
            
            # Create deployment zip
            ZIP_FILE="bytebark-deploy-$(date +%Y%m%d-%H%M%S).zip"
            
            # Create zip with application files
            zip -r "$ZIP_FILE" dist package.json package-lock.json -x "*.git*" "node_modules/*" "tests/*"
            
            # Deploy via Azure CLI
            az webapp deploy \
                --resource-group "$AZURE_RESOURCE_GROUP" \
                --name "$WEB_APP_NAME" \
                --src-path "$ZIP_FILE" \
                --type zip
                
            # Clean up zip file
            rm -f "$ZIP_FILE"
            
            print_message "$GREEN" "Application deployed successfully!"
        else
            print_message "$YELLOW" "Web app name not found in deployment state. Skipping code deployment."
        fi
    else
        print_message "$YELLOW" "No deployment state found. Run with --provision-only first, then --deploy-only"
    fi
}

# Execute deployment based on options
if [ "$DEPLOY_ONLY" = true ]; then
    deploy_application
elif [ "$PROVISION_ONLY" = true ]; then
    deploy_infrastructure
else
    # Full deployment: infrastructure + application
    deploy_infrastructure
    deploy_application
fi

print_message "$GREEN" "
🎉 ByteBark deployment completed successfully!

Next steps:
1. Visit your application URL
2. Configure authentication settings  
3. Generate demo data using AI features

Use the following commands for future deployments:
- Fast infrastructure update: $0 --environment $ENVIRONMENT --provision-only
- Code-only update: $0 --environment $ENVIRONMENT --deploy-only
- Full deployment: $0 --environment $ENVIRONMENT
"

print_message "$CYAN" "🐺 Happy coding with ByteBark! ✨"