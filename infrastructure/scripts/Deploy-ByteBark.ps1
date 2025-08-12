#!/usr/bin/env pwsh

<#
.SYNOPSIS
    Deploy ByteBark application to Azure using Infrastructure as Code

.DESCRIPTION
    This script deploys the complete ByteBark solution to Azure, including:
    - Azure App Service for web hosting
    - Azure OpenAI Service for AI-powered data generation
    - Azure Cosmos DB for data storage
    - Azure AD App Registration for authentication
    - Azure Key Vault for secrets management
    - Azure App Configuration for centralized configuration

.PARAMETER Environment
    Target environment (dev, staging, prod). Default: dev

.PARAMETER Location
    Azure region for deployment. Default: australiaeast

.PARAMETER ResourcePrefix
    Prefix for resource names (3-8 characters). Default: bytebark

.PARAMETER SkipLogin
    Skip Azure login if already authenticated

.EXAMPLE
    .\Deploy-ByteBark.ps1
    
.EXAMPLE
    .\Deploy-ByteBark.ps1 -Environment prod -Location australiaeast -ResourcePrefix mybark

#>

param(
    [Parameter()]
    [ValidateSet("dev", "staging", "prod")]
    [string]$Environment = "dev",
    
    [Parameter()]
    [string]$Location = "australiaeast",
    
    [Parameter()]
    [ValidatePattern("^[a-z0-9]{3,8}$")]
    [string]$ResourcePrefix = "bytebark",
    
    [Parameter()]
    [switch]$SkipLogin
)

# Set error action preference
$ErrorActionPreference = "Stop"

# Function to write colored output
function Write-ColorOutput {
    param(
        [string]$Message,
        [string]$Color = "White"
    )
    
    Write-Host $Message -ForegroundColor $Color
}

# Function to prompt for user input with validation
function Get-UserInput {
    param(
        [string]$Prompt,
        [string]$Default = "",
        [scriptblock]$Validation = $null
    )
    
    do {
        if ($Default) {
            $input = Read-Host "$Prompt [$Default]"
            if ([string]::IsNullOrWhiteSpace($input)) {
                $input = $Default
            }
        } else {
            $input = Read-Host $Prompt
        }
        
        if ($Validation) {
            $validationResult = & $Validation $input
            if (-not $validationResult) {
                Write-ColorOutput "Invalid input. Please try again." -Color "Red"
                $input = $null
            }
        }
    } while ([string]::IsNullOrWhiteSpace($input))
    
    return $input
}

# Display banner
Write-ColorOutput @"

🐺 ByteBark Azure Deployment Script
====================================

This script will deploy the complete ByteBark solution to Azure.

"@ -Color "Cyan"

try {
    # Check if Azure CLI is installed
    if (-not (Get-Command "az" -ErrorAction SilentlyContinue)) {
        throw "Azure CLI is not installed. Please install it from https://docs.microsoft.com/cli/azure/install-azure-cli"
    }

    # --- Enhanced: remove corrupted Azure CLI extensions with robust error handling ---
    $problematicExtensions = @("aks-preview", "application-insights", "azure-devops")
    
    foreach ($badExt in $problematicExtensions) {
        try {
            $isInstalled = az extension list --query "[?name=='$badExt'] | length(@)" -o tsv 2>$null
            if ($isInstalled -eq 1) {
                Write-ColorOutput "Removing Azure CLI extension '$badExt'..." -Color "Yellow"
                az extension remove --name $badExt 2>$null
            }
        } catch { 
            Write-ColorOutput "Warning: Could not check/remove extension '$badExt'" -Color "Yellow"
        }
    }

    # Enhanced folder cleanup with Windows permission handling
    $extensionsRoot = "$env:USERPROFILE\.azure\cliextensions"
    if (Test-Path $extensionsRoot) {
        foreach ($badExt in $problematicExtensions) {
            $extFolder = Join-Path $extensionsRoot $badExt
            if (Test-Path $extFolder) {
                Write-ColorOutput "Cleaning extension folder: '$extFolder'..." -Color "Yellow"
                try {
                    # Try standard removal first
                    Remove-Item -Path $extFolder -Recurse -Force -ErrorAction Stop
                } catch {
                    # Use advanced Windows removal for permission issues
                    try {
                        Write-ColorOutput "Using elevated removal for '$extFolder'..." -Color "Yellow"
                        cmd /c "rmdir /s /q `"$extFolder`"" 2>$null
                        
                        # Final attempt with takeown for stubborn permissions
                        if (Test-Path $extFolder) {
                            cmd /c "takeown /f `"$extFolder`" /r /d y >nul 2>&1 && rmdir /s /q `"$extFolder`"" 2>$null
                        }
                    } catch {
                        Write-ColorOutput "Warning: Could not fully clean '$extFolder' - this may cause authentication issues" -Color "Yellow"
                    }
                }
            }
        }
    }
    # ---------------------------------------------------------------------------

    # Check if user is logged in to Azure
    if (-not $SkipLogin) {
        Write-ColorOutput "Checking Azure authentication..." -Color "Yellow"
        
        try {
            $account = az account show --query "user.name" -o tsv 2>$null
            if ($LASTEXITCODE -ne 0 -or [string]::IsNullOrWhiteSpace($account)) {
                throw "Not logged in"
            }
            Write-ColorOutput "Already logged in as: $account" -Color "Green"
        }
        catch {
            Write-ColorOutput "Please log in to Azure..." -Color "Yellow"
            az login
            if ($LASTEXITCODE -ne 0) {
                throw "Azure login failed"
            }
        }
    }

    # Ensure Microsoft Graph access token (needed for az ad commands)
    try {
        az account get-access-token --resource-type ms-graph -o none 2>$null
        if ($LASTEXITCODE -ne 0) { throw "interaction required" }
    } catch {
        # Auto-repair generic “PermissionError in cliextensions” issue
        $errorMessage = $_.Exception.Message
        if ($errorMessage -like "*\.azure\cliextensions*Access is denied*" -or 
            $errorMessage -like "*WinError 5*" -or 
            $errorMessage -like "*PermissionError*") {
            
            Write-ColorOutput "⚙️  Detected Azure CLI extension permission issue - attempting repair..." -Color "Yellow"
            $extRoot = "$env:USERPROFILE\.azure\cliextensions"
            
            if (Test-Path $extRoot) { 
                try {
                    Remove-Item -Path $extRoot -Recurse -Force -ErrorAction Stop
                    Write-ColorOutput "Successfully cleaned extensions directory" -Color "Green"
                } catch {
                    Write-ColorOutput "Using Windows command-line cleanup..." -Color "Yellow"
                    cmd /c "rmdir /s /q `"$extRoot`"" 2>$null
                    
                    # Check if cleanup worked
                    if (-not (Test-Path $extRoot)) {
                        Write-ColorOutput "Extension cleanup successful" -Color "Green"
                    }
                }
            }
            
            # Retry the Microsoft Graph token request
            az account get-access-token --resource-type ms-graph -o none 2>$null
            if ($LASTEXITCODE -eq 0) {
                Write-ColorOutput "Extension issue resolved - continuing deployment" -Color "Green"
            } else {
                Write-ColorOutput "Extension cleanup completed but authentication still requires attention" -Color "Yellow"
            }
        }
        if ($LASTEXITCODE -ne 0) {
            Write-ColorOutput "Requesting Microsoft Graph consent..." -Color "Yellow"
            az login --scope https://graph.microsoft.com/.default --allow-no-subscriptions
            if ($LASTEXITCODE -ne 0) { throw "Failed to acquire Microsoft Graph token" }
        }
    }

    # Get user inputs
    Write-ColorOutput "`nConfiguration Setup" -Color "Cyan"
    Write-ColorOutput "===================" -Color "Cyan"

    # Resource Group
    $resourceGroupName = Get-UserInput -Prompt "Enter Resource Group name" -Default "rg-$ResourcePrefix-$Environment"

    # Location validation
    $validLocations = @(
        "australiaeast", "australiasoutheast", "eastus", "eastus2", "westus2", "westus3",
        "centralus", "southcentralus", "northcentralus", "westcentralus",
        "canadacentral", "canadaeast", "brazilsouth",
        "northeurope", "westeurope", "uksouth", "ukwest", "francecentral",
        "germanywestcentral", "switzerlandnorth", "norwayeast", "swedencentral",
        "southeastasia", "eastasia", "japaneast", "japanwest", "koreacentral", "koreasouth",
        "southafricanorth", "uaenorth", "centralindia", "southindia", "westindia"
    )

    $Location = Get-UserInput -Prompt "Enter Azure region" -Default $Location -Validation {
        param($value)
        return $validLocations -contains $value.ToLower()
    }

    # Resource Prefix validation
    $ResourcePrefix = Get-UserInput -Prompt "Enter resource prefix (3-8 chars, lowercase)" -Default $ResourcePrefix -Validation {
        param($value)
        return $value -match "^[a-z0-9]{3,8}$"
    }

    # Admin Email
    $adminEmail = Get-UserInput -Prompt "Enter admin email address" -Validation {
        param($value)
        return $value -match "^[^\s@]+@[^\s@]+\.[^\s@]+$"
    }

    # Subscription selection
    Write-ColorOutput "`nSelect Azure Subscription:" -Color "Yellow"
    $subscriptions = az account list --query "[].{name:name, id:id, isDefault:isDefault}" -o table
    Write-Output $subscriptions
    
    $subscriptionId = Get-UserInput -Prompt "Enter subscription ID (or press Enter for default)"
    if (-not [string]::IsNullOrWhiteSpace($subscriptionId)) {
        az account set --subscription $subscriptionId
        if ($LASTEXITCODE -ne 0) {
            throw "Failed to set subscription"
        }
    }

    # Create or verify resource group
    Write-ColorOutput "`nSetting up Resource Group..." -Color "Yellow"
    
    $rgExists = az group exists --name $resourceGroupName
    if ($rgExists -eq "false") {
        Write-ColorOutput "Creating resource group: $resourceGroupName" -Color "Green"
        az group create --name $resourceGroupName --location $Location --tags Environment=$Environment Application=ByteBark
        if ($LASTEXITCODE -ne 0) {
            throw "Failed to create resource group"
        }
    } else {
        Write-ColorOutput "Using existing resource group: $resourceGroupName" -Color "Green"
    }

    # Deploy infrastructure
    Write-ColorOutput "`nDeploying Azure Infrastructure..." -Color "Yellow"
    Write-ColorOutput "This may take 10-15 minutes..." -Color "Yellow"

    $deploymentName = "bytebark-deployment-$(Get-Date -Format 'yyyyMMdd-HHmmss')"
    
    # Build parameters
    $parameterList = @(
        "environmentName=$Environment",
        "location=$Location",
        "resourcePrefix=$ResourcePrefix",
        "adminEmail=$adminEmail"
    )

    # Execute deployment
    $deploymentResult = az deployment group create `
        --resource-group $resourceGroupName `
        --template-file "infrastructure/main.bicep" `
        --parameters $parameterList `
        --name $deploymentName `
        --query "properties.outputs" `
        -o json

    if ($LASTEXITCODE -ne 0) {
        throw "Infrastructure deployment failed"
    }

    $outputs = $deploymentResult | ConvertFrom-Json

    # Create Azure AD App Registration
    Write-ColorOutput "`nCreating Azure AD App Registration..." -Color "Yellow"
    
    $appName = "$ResourcePrefix-bytebark-app"
    $webAppUrl = $outputs.webAppUrl.value
    $redirectUri = "$webAppUrl/auth/callback"
    
    # Check if app already exists
    $existingApp = az ad app list --display-name $appName --query "[0].appId" -o tsv
    
    if ([string]::IsNullOrWhiteSpace($existingApp)) {
        Write-ColorOutput "Creating new Azure AD app registration..." -Color "Green"
        
        # Create the app registration
        $appId = az ad app create `
            --display-name $appName `
            --web-redirect-uris $redirectUri `
            --enable-id-token-issuance true `
            --query "appId" `
            -o tsv

        if ($LASTEXITCODE -ne 0) {
            throw "Failed to create Azure AD app registration"
        }

        # Create service principal
        az ad sp create --id $appId
        if ($LASTEXITCODE -ne 0) {
            Write-ColorOutput "Warning: Failed to create service principal" -Color "Yellow"
        }

        # Generate client secret
        $clientSecret = az ad app credential reset --id $appId --query "password" -o tsv
        if ($LASTEXITCODE -ne 0) {
            throw "Failed to generate client secret"
        }
    } else {
        Write-ColorOutput "Using existing Azure AD app registration..." -Color "Green"
        $appId = $existingApp
        
        # Reset client secret
        $clientSecret = az ad app credential reset --id $appId --query "password" -o tsv
        if ($LASTEXITCODE -ne 0) {
            throw "Failed to reset client secret"
        }
    }

    # Get tenant ID
    $tenantId = az account show --query "tenantId" -o tsv

    # Update Key Vault secrets with actual values
    Write-ColorOutput "`nConfiguring secrets..." -Color "Yellow"
    
    $keyVaultName = $outputs.keyVaultName.value
    
    # Set Azure AD secrets
    az keyvault secret set --vault-name $keyVaultName --name "azure-ad-client-id" --value $appId
    az keyvault secret set --vault-name $keyVaultName --name "azure-ad-client-secret" --value $clientSecret
    az keyvault secret set --vault-name $keyVaultName --name "azure-ad-tenant-id" --value $tenantId

    # Get and set other service secrets
    $openAiKey = az cognitiveservices account keys list --name $outputs.openAiServiceName.value --resource-group $resourceGroupName --query "key1" -o tsv
    az keyvault secret set --vault-name $keyVaultName --name "openai-api-key" --value $openAiKey

    $cosmosKeys = az cosmosdb keys list --name $outputs.cosmosDbAccountName.value --resource-group $resourceGroupName
    $cosmosKey = ($cosmosKeys | ConvertFrom-Json).primaryMasterKey
    az keyvault secret set --vault-name $keyVaultName --name "cosmos-db-key" --value $cosmosKey

    # Restart web app to pick up new configuration
    Write-ColorOutput "`nRestarting web application..." -Color "Yellow"
    az webapp restart --name $outputs.webAppName.value --resource-group $resourceGroupName

    # Display deployment results
    Write-ColorOutput "`n🎉 Deployment Completed Successfully!" -Color "Green"
    Write-ColorOutput "=====================================" -Color "Green"
    
    Write-ColorOutput "`nDeployed Resources:" -Color "Cyan"
    Write-ColorOutput "• Web Application: $($outputs.webAppUrl.value)" -Color "White"
    Write-ColorOutput "• Resource Group: $resourceGroupName" -Color "White"
    Write-ColorOutput "• Cosmos DB: $($outputs.cosmosDbAccountName.value)" -Color "White"
    Write-ColorOutput "• OpenAI Service: $($outputs.openAiServiceName.value)" -Color "White"
    Write-ColorOutput "• Key Vault: $($outputs.keyVaultName.value)" -Color "White"
    Write-ColorOutput "• App Config: $($outputs.appConfigName.value)" -Color "White"
    
    Write-ColorOutput "`nAzure AD Configuration:" -Color "Cyan"
    Write-ColorOutput "• App Registration ID: $appId" -Color "White"
    Write-ColorOutput "• Tenant ID: $tenantId" -Color "White"
    Write-ColorOutput "• Redirect URI: $redirectUri" -Color "White"

    Write-ColorOutput "`n📝 Next Steps:" -Color "Yellow"
    Write-ColorOutput "1. Visit your application: $($outputs.webAppUrl.value)" -Color "White"
    Write-ColorOutput "2. Deploy your code using 'az webapp deployment source config-zip'" -Color "White"
    Write-ColorOutput "3. Configure any additional Azure AD permissions if needed" -Color "White"
    Write-ColorOutput "4. Review and customize app configuration settings" -Color "White"

    Write-ColorOutput "`n🐺 Happy demo data generation!" -Color "Green"

} catch {
    Write-ColorOutput "`n❌ Deployment Failed!" -Color "Red"
    Write-ColorOutput "Error: $($_.Exception.Message)" -Color "Red"
    
    if ($_.ScriptStackTrace) {
        Write-ColorOutput "`nStack Trace:" -Color "Yellow"
        Write-ColorOutput $_.ScriptStackTrace -Color "Yellow"
    }
    
    Write-ColorOutput "`n💡 Troubleshooting Tips:" -Color "Yellow"
    Write-ColorOutput "• Ensure you have the latest Azure CLI installed" -Color "White"
    Write-ColorOutput "• Verify you have Owner or Contributor permissions on the subscription" -Color "White"
    Write-ColorOutput "• Check that the selected region supports all required services" -Color "White"
    Write-ColorOutput "• For authentication issues, try 'az login --use-device-code'" -Color "White"
    Write-ColorOutput "• If Azure CLI extensions are corrupted, run as Administrator and delete:" -Color "White"
    Write-ColorOutput "  %USERPROFILE%\.azure\cliextensions" -Color "White"
    Write-ColorOutput "• Restart PowerShell/Command Prompt after Azure CLI issues" -Color "White"
    
    exit 1
}