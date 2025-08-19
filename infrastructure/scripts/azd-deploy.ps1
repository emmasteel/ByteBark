# Azure Developer CLI Compatible Deployment Script (PowerShell)
# Deploys ByteBark using azd patterns for faster, incremental deployments

param(
    [string]$Environment = "dev",
    [string]$Location = "australiaeast", 
    [string]$ResourcePrefix = "bytebark",
    [switch]$ProvisionOnly,
    [switch]$DeployOnly,
    [switch]$Help
)

# Color functions
function Write-ColorOutput {
    param(
        [string]$Message,
        [string]$ForegroundColor = "White"
    )
    Write-Host $Message -ForegroundColor $ForegroundColor
}

function Write-Error {
    param([string]$Message)
    Write-ColorOutput $Message "Red"
}

function Write-Success {
    param([string]$Message)
    Write-ColorOutput $Message "Green"
}

function Write-Warning {
    param([string]$Message)
    Write-ColorOutput $Message "Yellow"
}

function Write-Info {
    param([string]$Message)
    Write-ColorOutput $Message "Cyan"
}

# Display help
function Show-Help {
    Write-Host @"
Usage: .\azd-deploy.ps1 [options]

Options:
  -Environment     Environment (dev|staging|production) [default: dev]
  -Location        Azure region [default: australiaeast]
  -ResourcePrefix  Resource prefix [default: bytebark]
  -ProvisionOnly   Only provision infrastructure, skip deployment
  -DeployOnly      Only deploy code, skip provisioning
  -Help           Show this help message

Examples:
  .\azd-deploy.ps1                                       # Deploy with defaults
  .\azd-deploy.ps1 -Environment staging                  # Deploy to staging
  .\azd-deploy.ps1 -ProvisionOnly -Environment prod      # Only provision prod infrastructure
"@
}

if ($Help) {
    Show-Help
    exit 0
}

Write-Info @"

🐺 ByteBark Azure Developer CLI Deployment
============================================
"@

# Function to load environment configuration
function Get-EnvironmentConfig {
    param([string]$EnvName)
    
    $envDir = ".azure\environments\$EnvName"
    
    if (!(Test-Path $envDir)) {
        Write-Error "Environment directory not found: $envDir"
        exit 1
    }
    
    $envFile = "$envDir\.env"
    if (Test-Path $envFile) {
        Get-Content $envFile | ForEach-Object {
            if ($_ -match '^([^=]+)=(.*)$') {
                $name = $matches[1]
                $value = $matches[2]
                [Environment]::SetEnvironmentVariable($name, $value, "Process")
            }
        }
        Write-Success "Loaded environment configuration for: $EnvName"
    } else {
        Write-Warning "No .env file found in $envDir, using defaults"
    }
}

# Function to check if command exists
function Test-CommandExists {
    param([string]$Command)
    $null -ne (Get-Command $Command -ErrorAction SilentlyContinue)
}

# Function to get user input
function Get-UserInput {
    param(
        [string]$Prompt,
        [string]$DefaultValue = "",
        [string]$ValidationPattern = ""
    )
    
    do {
        if ($DefaultValue) {
            $input = Read-Host "$Prompt [$DefaultValue]"
            if ([string]::IsNullOrWhiteSpace($input)) {
                $input = $DefaultValue
            }
        } else {
            $input = Read-Host $Prompt
        }
        
        if ([string]::IsNullOrWhiteSpace($ValidationPattern) -or $input -match $ValidationPattern) {
            return $input
        } else {
            Write-Error "Invalid input. Please try again."
        }
    } while ($true)
}

# Load environment configuration
Get-EnvironmentConfig -EnvName $Environment

# Check prerequisites
Write-Warning "Checking prerequisites..."

if (!(Test-CommandExists "az")) {
    Write-Error "Error: Azure CLI is not installed."
    Write-Host "Please install it from: https://docs.microsoft.com/cli/azure/install-azure-cli"
    exit 1
}

if (!(Test-CommandExists "jq")) {
    Write-Warning "Warning: jq is not installed. Some features may not work optimally."
    Write-Host "Consider installing jq for better JSON processing."
}

# Enhanced Azure Authentication
function Start-AzureAuthentication {
    Write-Warning "Validating Azure authentication..."
    
    try {
        $account = az account show 2>$null | ConvertFrom-Json
        if ($null -eq $account) {
            throw "Not authenticated"
        }
        Write-Success "Already authenticated as: $($account.user.name)"
        Write-Success "Using subscription: $($account.name)"
    } catch {
        Write-Warning "Not authenticated. Initiating Azure login..."
        az login --use-device-code
        if ($LASTEXITCODE -ne 0) {
            Write-Error "Azure login failed. Please try again."
            exit 1
        }
        Write-Success "Azure login successful!"
    }
}

Start-AzureAuthentication

# Get configuration values
$subscriptionId = [Environment]::GetEnvironmentVariable("AZURE_SUBSCRIPTION_ID")
if ([string]::IsNullOrWhiteSpace($subscriptionId)) {
    Write-Warning "Select Azure Subscription:"
    az account list --query "[].{name:name, id:id, isDefault:isDefault}" -o table
    $subscriptionId = Read-Host "Enter subscription ID (or press Enter for default)"
}

if (![string]::IsNullOrWhiteSpace($subscriptionId)) {
    az account set --subscription $subscriptionId
}

# Set up resource group name
$resourceGroupName = [Environment]::GetEnvironmentVariable("AZURE_RESOURCE_GROUP")
if ([string]::IsNullOrWhiteSpace($resourceGroupName)) {
    $resourceGroupName = "rg-$ResourcePrefix-$Environment"
}

# Get admin email
$adminEmail = [Environment]::GetEnvironmentVariable("ADMIN_EMAIL")
if ([string]::IsNullOrWhiteSpace($adminEmail)) {
    $adminEmail = Get-UserInput -Prompt "Enter admin email address" -ValidationPattern "^[^\s@]+@[^\s@]+\.[^\s@]+$"
}

Write-Success @"

Configuration:
- Environment: $Environment
- Location: $Location
- Resource Group: $resourceGroupName
- Resource Prefix: $ResourcePrefix
- Admin Email: $adminEmail
"@

# Create or verify resource group
if ($ProvisionOnly -or !$DeployOnly) {
    Write-Warning "Setting up Resource Group..."
    
    $rgExists = az group show --name $resourceGroupName 2>$null
    if ($null -eq $rgExists) {
        Write-Success "Creating resource group: $resourceGroupName"
        az group create --name $resourceGroupName --location $Location --tags Environment=$Environment Application=ByteBark
    } else {
        Write-Success "Using existing resource group: $resourceGroupName"
    }
}

# Function to deploy infrastructure
function Start-InfrastructureDeployment {
    Write-Warning "Deploying Azure Infrastructure with incremental deployment..."
    
    $deploymentName = "bytebark-azd-$(Get-Date -Format 'yyyyMMdd-HHmmss')"
    
    # Get environment variables with defaults
    $cosmosFreeTier = [Environment]::GetEnvironmentVariable("COSMOS_FREE_TIER_ENABLED") -eq "true"
    $appConfigSku = [Environment]::GetEnvironmentVariable("APP_CONFIG_SKU")
    if ([string]::IsNullOrWhiteSpace($appConfigSku)) { $appConfigSku = "Standard" }
    
    $logRetentionDays = [Environment]::GetEnvironmentVariable("LOG_ANALYTICS_RETENTION_DAYS")
    if ([string]::IsNullOrWhiteSpace($logRetentionDays)) { $logRetentionDays = "30" }
    
    $chatModelVersion = [Environment]::GetEnvironmentVariable("CHAT_MODEL_VERSION")
    if ([string]::IsNullOrWhiteSpace($chatModelVersion)) { $chatModelVersion = "0125" }
    
    $embeddingsModelName = [Environment]::GetEnvironmentVariable("EMBEDDINGS_MODEL_NAME")
    if ([string]::IsNullOrWhiteSpace($embeddingsModelName)) { $embeddingsModelName = "text-embedding-3-small" }
    
    $embeddingsModelVersion = [Environment]::GetEnvironmentVariable("EMBEDDINGS_MODEL_VERSION")
    if ([string]::IsNullOrWhiteSpace($embeddingsModelVersion)) { $embeddingsModelVersion = "1" }
    
    # Create parameters JSON
    $parametersJson = @{
        environmentName = @{ value = $Environment }
        location = @{ value = $Location }
        resourcePrefix = @{ value = $ResourcePrefix }
        adminEmail = @{ value = $adminEmail }
        cosmosFreeTierEnabled = @{ value = $cosmosFreeTier }
        appConfigSku = @{ value = $appConfigSku }
        logAnalyticsRetentionDays = @{ value = [int]$logRetentionDays }
        chatModelVersion = @{ value = $chatModelVersion }
        embeddingsModelName = @{ value = $embeddingsModelName }
        embeddingsModelVersion = @{ value = $embeddingsModelVersion }
    } | ConvertTo-Json -Depth 3
    
    # Validate deployment template
    Write-Info "Validating deployment template..."
    $parametersJson | az deployment group validate --resource-group $resourceGroupName --template-file "infrastructure\main.bicep" --parameters "@-" --output table
    
    if ($LASTEXITCODE -ne 0) {
        Write-Error "Template validation failed"
        exit 1
    }
    
    Write-Success "Template validation successful!"
    Write-Info "Executing incremental deployment..."
    
    # Execute deployment with incremental mode
    $deploymentOutput = $parametersJson | az deployment group create --resource-group $resourceGroupName --template-file "infrastructure\main.bicep" --parameters "@-" --name $deploymentName --mode Incremental --query "properties.outputs" -o json
    
    if ($LASTEXITCODE -ne 0) {
        Write-Error "Infrastructure deployment failed"
        exit 1
    }
    
    # Save deployment state
    $deploymentStateFile = ".azure\environments\$Environment\.azure-deployment-state.json"
    $safeStateFile = ".azure\environments\$Environment\.azure-deployment-state-safe.json"
    
    # Save full state (with sensitive data, ignored by git)
    $deploymentOutput | Out-File -FilePath $deploymentStateFile -Encoding UTF8
    
    # Create sanitized state without sensitive connection strings
    if (Test-CommandExists "jq") {
        $deploymentOutput | jq 'del(.connectionString)' | Out-File -FilePath $safeStateFile -Encoding UTF8
        Write-Success "Deployment state saved to: $deploymentStateFile"
        Write-Success "Sanitized state saved to: $safeStateFile (safe to commit)"
    } else {
        # Fallback if jq is not available - save full state but warn
        $deploymentOutput | Out-File -FilePath $safeStateFile -Encoding UTF8
        Write-Warning "jq not found - sanitized state may contain sensitive data"
        Write-Success "Deployment state saved to: $deploymentStateFile"
    }
    
    # Parse deployment outputs
    if (Test-CommandExists "jq") {
        $webAppName = $deploymentOutput | jq -r '.webAppName.value'
        $webAppUrl = $deploymentOutput | jq -r '.webAppUrl.value'
        Write-Success "Infrastructure deployed successfully!"
        Write-Info "Web App: $webAppName"
        Write-Info "URL: $webAppUrl"
    }
}

# Function to deploy application
function Start-ApplicationDeployment {
    Write-Warning "Building and deploying application code..."
    
    # Build the application (cross-platform)
    Write-Info "Building server (TypeScript)..."
    npm run build:server
    if ($LASTEXITCODE -ne 0) {
        Write-Error "Server build failed"
        exit 1
    }

    Write-Info "Copying client assets to dist/ (cross-platform)..."
    if (!(Test-Path "dist")) { New-Item -ItemType Directory -Path "dist" | Out-Null }
    if (Test-Path "src/client/public") {
        Copy-Item -Path "src/client/public" -Destination "dist" -Recurse -Force
    } else {
        Write-Warning "Client assets not found at src/client/public; skipping copy"
    }
    
    # Deploy application if we have deployment state
    $deploymentStateFile = ".azure\environments\$Environment\.azure-deployment-state.json"
    $safeStateFile = ".azure\environments\$Environment\.azure-deployment-state-safe.json"
    
    # Use full state file if available, otherwise use safe state file
    $stateFileToUse = ""
    if (Test-Path $deploymentStateFile) {
        $stateFileToUse = $deploymentStateFile
        Write-Info "Using full deployment state file"
    } elseif (Test-Path $safeStateFile) {
        $stateFileToUse = $safeStateFile
        Write-Info "Using sanitized deployment state file"
    }
    
    if (![string]::IsNullOrWhiteSpace($stateFileToUse)) {
        # Parse web app name with or without jq
        $webAppName = $null
        if (Test-CommandExists "jq") {
            $webAppName = Get-Content $stateFileToUse | jq -r '.webAppName.value'
        } else {
            try {
                $json = Get-Content $stateFileToUse -Raw | ConvertFrom-Json
                $webAppName = $json.webAppName.value
            } catch {
                Write-Warning "Failed to parse deployment state without jq"
            }
        }

        if ($webAppName -ne "null" -and ![string]::IsNullOrWhiteSpace($webAppName)) {
            Write-Info "Deploying to App Service: $webAppName"
            
            # Create deployment zip
            $zipFile = "bytebark-deploy-$(Get-Date -Format 'yyyyMMdd-HHmmss').zip"
            $itemsToZip = @()
            if (Test-Path "dist") { $itemsToZip += "dist" }
            if (Test-Path "package.json") { $itemsToZip += "package.json" }
            if (Test-Path "package-lock.json") { $itemsToZip += "package-lock.json" }
            if ($itemsToZip.Count -eq 0) {
                Write-Error "No build outputs to package"
                exit 1
            }
            Compress-Archive -Path $itemsToZip -DestinationPath $zipFile -Force

            # Deploy via Azure CLI with async + retry to avoid 504s
            $maxAttempts = 3
            for ($i = 1; $i -le $maxAttempts; $i++) {
                Write-Info "Deploy attempt $i of $maxAttempts..."
                az webapp deploy --resource-group $resourceGroupName --name $webAppName --src-path $zipFile --type zip --restart true --async true
                if ($LASTEXITCODE -eq 0) { break }
                Start-Sleep -Seconds (10 * $i)
            }
            if ($LASTEXITCODE -ne 0) {
                Remove-Item $zipFile -Force
                Write-Error "Application deployment failed after $maxAttempts attempts."
                exit 1
            }

            # Clean up zip file
            Remove-Item $zipFile -Force
            Write-Success "Application deployed successfully!"
        } else {
            Write-Warning "Web app name not found in deployment state. Skipping code deployment."
        }
    } else {
        Write-Warning "No deployment state found. Run with -ProvisionOnly first, then -DeployOnly"
    }
}

# Execute deployment based on options
if ($DeployOnly) {
    Start-ApplicationDeployment
} elseif ($ProvisionOnly) {
    Start-InfrastructureDeployment  
} else {
    # Full deployment: infrastructure + application
    Start-InfrastructureDeployment
    Start-ApplicationDeployment
}

Write-Success @"

🎉 ByteBark deployment completed successfully!

Next steps:
1. Visit your application URL
2. Configure authentication settings
3. Generate demo data using AI features

Use the following commands for future deployments:
- Fast infrastructure update: .\azd-deploy.ps1 -Environment $Environment -ProvisionOnly
- Code-only update: .\azd-deploy.ps1 -Environment $Environment -DeployOnly  
- Full deployment: .\azd-deploy.ps1 -Environment $Environment
"@

Write-Info "🐺 Happy coding with ByteBark! ✨"