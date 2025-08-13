#!/bin/bash

# ByteBark Environment Management Script
# Helps manage different deployment environments

set -e

# Colors for output
RED='\033[0;31m'
GREEN='\033[0;32m'
YELLOW='\033[1;33m'
BLUE='\033[0;34m'
CYAN='\033[0;36m'
NC='\033[0m' # No Color

print_message() {
    local color=$1
    local message=$2
    echo -e "${color}${message}${NC}"
}

show_help() {
    echo "ByteBark Environment Management"
    echo ""
    echo "Usage: $0 <command> [options]"
    echo ""
    echo "Commands:"
    echo "  list                     List all available environments"
    echo "  create <name>            Create a new environment"
    echo "  copy <source> <target>   Copy environment configuration"
    echo "  show <name>              Show environment details"
    echo "  validate <name>          Validate environment configuration"
    echo "  deploy <name>            Deploy to specific environment"
    echo ""
    echo "Examples:"
    echo "  $0 list                  # List all environments"
    echo "  $0 create testing        # Create testing environment"
    echo "  $0 copy dev staging      # Copy dev config to staging"
    echo "  $0 deploy production     # Deploy to production"
}

list_environments() {
    print_message "$CYAN" "Available environments:"
    
    if [ -d ".azure/environments" ]; then
        for env_dir in .azure/environments/*/; do
            if [ -d "$env_dir" ]; then
                env_name=$(basename "$env_dir")
                env_file="$env_dir/.env"
                
                if [ -f "$env_file" ]; then
                    environment=$(grep "^AZURE_ENV_NAME=" "$env_file" | cut -d'=' -f2 | tr -d '"')
                    location=$(grep "^AZURE_LOCATION=" "$env_file" | cut -d'=' -f2 | tr -d '"')
                    echo "  ✅ $env_name (location: ${location:-unknown})"
                else
                    echo "  ⚠️  $env_name (missing .env file)"
                fi
            fi
        done
    else
        print_message "$YELLOW" "No environments directory found. Run 'create' command first."
    fi
}

create_environment() {
    local env_name=$1
    
    if [ -z "$env_name" ]; then
        print_message "$RED" "Environment name is required"
        exit 1
    fi
    
    local env_dir=".azure/environments/$env_name"
    
    if [ -d "$env_dir" ]; then
        print_message "$YELLOW" "Environment '$env_name' already exists"
        exit 1
    fi
    
    print_message "$BLUE" "Creating environment: $env_name"
    
    mkdir -p "$env_dir"
    
    # Create .env file
    cat > "$env_dir/.env" << EOF
# $env_name Environment Configuration
# This file is managed by Azure Developer CLI

# Azure Configuration
AZURE_LOCATION=australiaeast
AZURE_SUBSCRIPTION_ID=

# Resource Configuration  
AZURE_RESOURCE_GROUP=
AZURE_ENV_NAME=$env_name
RESOURCE_PREFIX=bytebark

# Application Configuration
ENVIRONMENT=$env_name
ADMIN_EMAIL=

# Feature Flags
COSMOS_FREE_TIER_ENABLED=false
APP_CONFIG_SKU=Standard
LOG_ANALYTICS_RETENTION_DAYS=30

# OpenAI Configuration  
CHAT_MODEL_VERSION=0125
EMBEDDINGS_MODEL_NAME=text-embedding-3-small
EMBEDDINGS_MODEL_VERSION=1
EOF
    
    # Create config.json file
    cat > "$env_dir/config.json" << EOF
{
  "version": 1,
  "environment": "$env_name",
  "location": "australiaeast",
  "subscription": "",
  "resourceGroup": "",
  "services": {
    "web": {
      "config": {
        "host": "appservice",
        "runtime": "node",
        "version": "18"
      }
    }
  },
  "features": {
    "cosmosFreeTier": false,
    "appConfigStandard": true,
    "logAnalyticsStandard": true
  }
}
EOF
    
    print_message "$GREEN" "Environment '$env_name' created successfully!"
    print_message "$YELLOW" "Please edit $env_dir/.env to configure specific values"
}

copy_environment() {
    local source_env=$1
    local target_env=$2
    
    if [ -z "$source_env" ] || [ -z "$target_env" ]; then
        print_message "$RED" "Both source and target environment names are required"
        exit 1
    fi
    
    local source_dir=".azure/environments/$source_env"
    local target_dir=".azure/environments/$target_env"
    
    if [ ! -d "$source_dir" ]; then
        print_message "$RED" "Source environment '$source_env' does not exist"
        exit 1
    fi
    
    if [ -d "$target_dir" ]; then
        print_message "$YELLOW" "Target environment '$target_env' already exists"
        read -p "Overwrite? (y/N): " -n 1 -r
        echo
        if [[ ! $REPLY =~ ^[Yy]$ ]]; then
            print_message "$YELLOW" "Operation cancelled"
            exit 0
        fi
        rm -rf "$target_dir"
    fi
    
    print_message "$BLUE" "Copying $source_env -> $target_env"
    
    mkdir -p "$target_dir"
    cp -r "$source_dir/"* "$target_dir/"
    
    # Update environment-specific values in .env
    if [ -f "$target_dir/.env" ]; then
        sed -i "s/AZURE_ENV_NAME=$source_env/AZURE_ENV_NAME=$target_env/g" "$target_dir/.env"
        sed -i "s/ENVIRONMENT=$source_env/ENVIRONMENT=$target_env/g" "$target_dir/.env"
    fi
    
    # Update environment-specific values in config.json
    if [ -f "$target_dir/config.json" ]; then
        sed -i "s/\"environment\": \"$source_env\"/\"environment\": \"$target_env\"/g" "$target_dir/config.json"
    fi
    
    print_message "$GREEN" "Environment copied successfully!"
    print_message "$YELLOW" "Please review and update $target_dir/.env as needed"
}

show_environment() {
    local env_name=$1
    
    if [ -z "$env_name" ]; then
        print_message "$RED" "Environment name is required"
        exit 1
    fi
    
    local env_dir=".azure/environments/$env_name"
    
    if [ ! -d "$env_dir" ]; then
        print_message "$RED" "Environment '$env_name' does not exist"
        exit 1
    fi
    
    print_message "$CYAN" "Environment: $env_name"
    print_message "$CYAN" "================================"
    
    if [ -f "$env_dir/.env" ]; then
        print_message "$YELLOW" "Configuration (.env):"
        grep -E "^[^#]" "$env_dir/.env" | while IFS='=' read -r key value; do
            if [ -n "$key" ]; then
                if [[ "$key" == *"EMAIL"* ]] && [ -n "$value" ]; then
                    echo "  $key=***configured***"
                else
                    echo "  $key=${value:-<not set>}"
                fi
            fi
        done
    fi
    
    if [ -f "$env_dir/.azure-deployment-state.json" ]; then
        print_message "$GREEN" "✅ Deployment state found - environment is deployed"
        
        if command -v jq >/dev/null 2>&1; then
            web_app_url=$(jq -r '.webAppUrl.value // "unknown"' "$env_dir/.azure-deployment-state.json" 2>/dev/null)
            if [ "$web_app_url" != "unknown" ] && [ "$web_app_url" != "null" ]; then
                print_message "$BLUE" "🌐 URL: $web_app_url"
            fi
        fi
    else
        print_message "$YELLOW" "⚠️  No deployment state found - environment not deployed"
    fi
}

validate_environment() {
    local env_name=$1
    
    if [ -z "$env_name" ]; then
        print_message "$RED" "Environment name is required"
        exit 1
    fi
    
    local env_dir=".azure/environments/$env_name"
    
    if [ ! -d "$env_dir" ]; then
        print_message "$RED" "Environment '$env_name' does not exist"
        exit 1
    fi
    
    print_message "$BLUE" "Validating environment: $env_name"
    
    local valid=true
    
    # Check required files
    if [ ! -f "$env_dir/.env" ]; then
        print_message "$RED" "❌ Missing .env file"
        valid=false
    else
        print_message "$GREEN" "✅ .env file exists"
        
        # Check required environment variables
        local required_vars=("AZURE_LOCATION" "RESOURCE_PREFIX" "ENVIRONMENT")
        for var in "${required_vars[@]}"; do
            if ! grep -q "^$var=" "$env_dir/.env" || grep -q "^$var=$" "$env_dir/.env"; then
                print_message "$RED" "❌ Missing or empty: $var"
                valid=false
            else
                print_message "$GREEN" "✅ $var is set"
            fi
        done
    fi
    
    if [ ! -f "$env_dir/config.json" ]; then
        print_message "$RED" "❌ Missing config.json file"
        valid=false
    else
        print_message "$GREEN" "✅ config.json file exists"
    fi
    
    if [ "$valid" = true ]; then
        print_message "$GREEN" "✅ Environment '$env_name' is valid"
    else
        print_message "$RED" "❌ Environment '$env_name' has validation errors"
        exit 1
    fi
}

deploy_environment() {
    local env_name=$1
    
    if [ -z "$env_name" ]; then
        print_message "$RED" "Environment name is required"
        exit 1
    fi
    
    validate_environment "$env_name"
    
    print_message "$BLUE" "Deploying to environment: $env_name"
    
    # Use the azd-deploy.sh script
    if [ -f "infrastructure/scripts/azd-deploy.sh" ]; then
        ./infrastructure/scripts/azd-deploy.sh --environment "$env_name"
    else
        print_message "$RED" "Deployment script not found: infrastructure/scripts/azd-deploy.sh"
        exit 1
    fi
}

# Main command processing
case "${1:-}" in
    "list")
        list_environments
        ;;
    "create")
        create_environment "$2"
        ;;
    "copy")
        copy_environment "$2" "$3"
        ;;
    "show")
        show_environment "$2"
        ;;
    "validate")
        validate_environment "$2"
        ;;
    "deploy")
        deploy_environment "$2"
        ;;
    "help"|"-h"|"--help"|"")
        show_help
        ;;
    *)
        print_message "$RED" "Unknown command: $1"
        echo "Use 'help' for usage information."
        exit 1
        ;;
esac