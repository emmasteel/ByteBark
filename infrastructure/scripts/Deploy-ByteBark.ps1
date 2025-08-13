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

.PARAMETER TenantId
    Optional. Azure tenant ID (GUID). Default: null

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
    [ValidatePattern("^[0-9a-fA-F-]{36}$")]
    [string]$TenantId,
    
    [Parameter()]
    [ValidatePattern("^[0-9a-fA-F-]{36}$")]
    [string]$SubscriptionId,
    
    [Parameter()]
    [switch]$SkipLogin,

    [Parameter()]
    [ValidateSet("browser","sp","managed")]
    [string]$AuthMode = "browser",

    [Parameter()]
    [string]$ClientId,

    [Parameter()]
    [string]$ClientSecret,

    [Parameter()]
    [string]$ClientCertificatePath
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

function Select-Subscription {
    param([string]$TenantIdParam)
    Write-ColorOutput "`nSelect Azure Subscription:" -Color "Yellow"
    $args = @("account","list","-o","json")
    if ($TenantIdParam) { $args += @("--tenant",$TenantIdParam) }
    $json = az @args 2>$null
    if ($LASTEXITCODE -ne 0 -or [string]::IsNullOrWhiteSpace($json)) { return $null }
    $subs = $json | ConvertFrom-Json
    if (-not $subs -or $subs.Count -eq 0) { return $null }
    for ($i = 0; $i -lt $subs.Count; $i++) {
        $isDef = if ($subs[$i].isDefault) { " (default)" } else { "" }
        Write-Host ("[{0}] {1}  {2}{3}" -f ($i+1), $subs[$i].name, $subs[$i].id, $isDef)
    }
    $answer = Read-Host "Enter number, subscription ID, or name [default]"
    if ([string]::IsNullOrWhiteSpace($answer)) {
        $sel = $subs | Where-Object { $_.isDefault } | Select-Object -First 1
        if (-not $sel) { $sel = $subs | Select-Object -First 1 }
        return $sel.id
    }
    if ($answer -as [int]) {
        $idx = [int]$answer
        if ($idx -ge 1 -and $idx -le $subs.Count) { return $subs[$idx-1].id }
    }
    $match = $subs | Where-Object { $_.id -eq $answer -or $_.name -eq $answer } | Select-Object -First 1
    if ($match) { return $match.id }
    Write-ColorOutput "Input not recognised. Please try again." -Color Yellow
    return Select-Subscription -TenantIdParam $TenantIdParam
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

    # --- validate Azure CLI extensions ---------------------------------
    function Validate-AzExtensions {
        Write-ColorOutput "Validating Azure CLI extensions..." -Color Yellow
        
        # Capture both stdout and stderr from az extension list
        $tempErrorFile = [System.IO.Path]::GetTempFileName()
        $result = Start-Process -FilePath "az" -ArgumentList "extension", "list", "-o", "none" -Wait -PassThru -RedirectStandardError $tempErrorFile -NoNewWindow
        
        if ($result.ExitCode -ne 0) {
            $errorContent = Get-Content $tempErrorFile -Raw -ErrorAction SilentlyContinue
            Remove-Item $tempErrorFile -Force -ErrorAction SilentlyContinue
            
            if ($errorContent -match "Access is denied|PermissionError") {
                Write-ColorOutput "Detected inaccessible or corrupted Azure CLI extension cache." -Color Red
                Write-ColorOutput "This commonly occurs when Azure CLI extensions have permission issues." -Color Yellow
                Write-ColorOutput "You can remove the extensions folder and let Azure CLI reinstall them." -Color Yellow
                $fix = Read-Host "Remove the extensions folder now? (y/N)"
                if ($fix -match '^(y|Y)$') {
                    $extPath = Join-Path $env:USERPROFILE ".azure\cliextensions"
                    if (Test-Path $extPath) {
                        try {
                            Remove-Item $extPath -Recurse -Force
                            Write-ColorOutput "Extension cache removed. Azure CLI will recreate it on demand." -Color Green
                        } catch {
                            Write-ColorOutput "Could not remove extension cache automatically. Please manually delete:" -Color Yellow
                            Write-ColorOutput "$extPath" -Color Yellow
                            Write-ColorOutput "Then restart this script." -Color Yellow
                            exit 1
                        }
                    } else {
                        Write-ColorOutput "Extension cache directory not found. Continuing with deployment." -Color Green
                    }
                } else {
                    Write-ColorOutput "Deployment cancelled. To fix manually:" -Color Yellow
                    Write-ColorOutput "1. Close all command prompts and PowerShell windows" -Color Yellow
                    Write-ColorOutput "2. Delete: $env:USERPROFILE\\.azure\\cliextensions" -Color Yellow
                    Write-ColorOutput "3. Restart this script" -Color Yellow
                    exit 1
                }
            } else {
                Write-ColorOutput "Azure CLI extension validation failed with unexpected error:" -Color Red
                Write-ColorOutput $errorContent -Color Red
                Write-ColorOutput "Continuing with deployment..." -Color Yellow
            }
        } else {
            Remove-Item $tempErrorFile -Force -ErrorAction SilentlyContinue
            Write-ColorOutput "Azure CLI extensions validated successfully." -Color Green
        }
    }

    Validate-AzExtensions
    # ------------------------------------------------------------------------

    function Invoke-AzLogin {
        param(
            [string]$Mode,
            [string]$TenantIdParam,
            [string]$SubscriptionParam
        )
        switch ($Mode) {
            'sp' {
                if (-not $ClientId) { throw "ClientId is required for AuthMode=sp" }
                if (-not $TenantIdParam) { throw "TenantId is required for AuthMode=sp" }
                $args = @("login","--service-principal","-u",$ClientId,"--tenant",$TenantIdParam,"--allow-no-subscriptions")
                if ($ClientSecret) { $args += @("-p",$ClientSecret) }
                elseif ($ClientCertificatePath) { $args += @("-p",$ClientCertificatePath) }
                else { throw "Provide ClientSecret or ClientCertificatePath for AuthMode=sp" }
                az @args | Out-Null
            }
            'managed' {
                az login --identity --allow-no-subscriptions | Out-Null
            }
            'browser' {
                $args = @("login","--allow-no-subscriptions")
                if ($TenantIdParam) { $args += @("--tenant",$TenantIdParam) }
                az @args | Out-Null
            }
            default {
                Write-ColorOutput "AuthMode 'devicecode' is not supported here; falling back to browser login..." -Color "Yellow"
                $args = @("login","--allow-no-subscriptions")
                if ($TenantIdParam) { $args += @("--tenant",$TenantIdParam) }
                az @args | Out-Null
            }
        }
        if ($LASTEXITCODE -ne 0) { throw "Azure login failed ($Mode)" }
        if ($SubscriptionParam) {
            az account set --subscription $SubscriptionParam | Out-Null
            if ($LASTEXITCODE -ne 0) { throw "Failed to set subscription" }
        }
    }

    function Ensure-GraphAccess {
        param([string]$TenantIdParam)
        if (-not $script:GraphReady) {
            # Prefer v2 scope flow; some tenants reject resource-type ms-graph
            az account get-access-token --scope "https://graph.microsoft.com/.default" -o none 2>$null
            if ($LASTEXITCODE -ne 0) {
                Write-ColorOutput "Acquiring Microsoft Graph consent..." -Color "Yellow"
                switch ($AuthMode) {
                    'sp' {
                        # SP/Managed must already have directory permissions granted
                        az account get-access-token --scope "https://graph.microsoft.com/.default" -o none 2>$null
                        if ($LASTEXITCODE -ne 0) {
                            $hint = "az login --service-principal -u $ClientId -p <secret-or-cert> --tenant $TenantIdParam --allow-no-subscriptions"
                            throw "Graph consent required for service principal. Ensure required Graph app permissions and admin consent. Try: $hint"
                        }
                    }
                    'managed' {
                        az account get-access-token --scope "https://graph.microsoft.com/.default" -o none 2>$null
                        if ($LASTEXITCODE -ne 0) { throw "Managed identity lacks Graph permissions required for app registration." }
                    }
                    default {
                        $args = @("login","--allow-no-subscriptions","--scope","https://graph.microsoft.com/.default")
                        if ($TenantIdParam) { $args += @("--tenant",$TenantIdParam) }
                        az @args | Out-Null
                        if ($LASTEXITCODE -ne 0) {
                            $tenantPart = if ($TenantIdParam) { "--tenant $TenantIdParam " } else { "" }
                            throw "Graph consent not granted. Please run: az login ${tenantPart}--allow-no-subscriptions --scope https://graph.microsoft.com/.default"
                        }
                        # Verify token now present
                        az account get-access-token --scope "https://graph.microsoft.com/.default" -o none 2>$null
                        if ($LASTEXITCODE -ne 0) { throw "Failed to acquire Microsoft Graph access token after login." }
                    }
                }
            }
            $script:GraphReady = $true
        }
    }

    # Enhanced Azure Authentication Function
    function Initialize-AzureAuthentication($TenantIdParam) {
        Write-ColorOutput "Validating Azure authentication..." -Color "Yellow"
        
        # Check if user is authenticated
        try {
            $account = az account show --query "user.name" -o tsv 2>$null
            if ($LASTEXITCODE -ne 0 -or [string]::IsNullOrWhiteSpace($account)) {
                throw "Not authenticated"
            }
            
            $subscriptionName = az account show --query "name" -o tsv 2>$null
            Write-ColorOutput "Already authenticated as: $account" -Color "Green"
            Write-ColorOutput "Using subscription: $subscriptionName" -Color "Green"
        }
        catch {
            Write-ColorOutput "Not authenticated. Initiating Azure login ($AuthMode)..." -Color "Yellow"
            Invoke-AzLogin -Mode $AuthMode -TenantIdParam $TenantIdParam -SubscriptionParam $SubscriptionId
            Write-ColorOutput "Azure login successful!" -Color "Green"
        }
        
        # Validate token is still valid
        Write-ColorOutput "Validating authentication token..." -Color "Yellow"
        try {
            az account list-locations -o none 2>$null
            if ($LASTEXITCODE -ne 0) { throw "Token expired" }
        }
        catch {
            Write-ColorOutput "Token expired – attempting silent refresh..." -Color "Yellow"
            $tokenArgs = @("--resource", "https://management.azure.com/")
            if ($TenantIdParam) { $tokenArgs += @("--tenant", $TenantIdParam) }
            az account get-access-token @tokenArgs -o none 2>$null
            if ($LASTEXITCODE -ne 0) {
                Write-ColorOutput "Silent refresh failed – re-logging in ($AuthMode)..." -Color Yellow
                Invoke-AzLogin -Mode $AuthMode -TenantIdParam $TenantIdParam -SubscriptionParam $SubscriptionId
            }
        }
        
        # Ensure Microsoft Graph permissions (v2 scope)
        Ensure-GraphAccess $TenantIdParam
        
        # Validate deployment permissions
        Write-ColorOutput "Validating deployment permissions..." -Color "Yellow"
        try {
            $currentSubscription = az account show --query "id" -o tsv
            $currentUser = az account show --query "user.name" -o tsv
            $userRoles = az role assignment list --assignee $currentUser --scope "/subscriptions/$currentSubscription" --query "[].roleDefinitionName" -o tsv 2>$null
            
            if ($userRoles -like "*Owner*" -or $userRoles -like "*Contributor*") {
                Write-ColorOutput "Sufficient permissions detected for deployment." -Color "Green"
            } else {
                Write-ColorOutput "Warning: Could not verify Owner/Contributor permissions." -Color "Yellow"
                Write-ColorOutput "You may encounter permission errors during deployment." -Color "Yellow"
                $continue = Read-Host "Do you want to continue anyway? (y/N)"
                if ($continue -ne "y" -and $continue -ne "Y") {
                    Write-ColorOutput "Deployment cancelled by user." -Color "Yellow"
                    exit 0
                }
            }
        }
        catch {
            Write-ColorOutput "Warning: Could not validate permissions. Proceeding with deployment." -Color "Yellow"
        }
        
        Write-ColorOutput "Azure authentication validation complete!" -Color "Green"
    }

    # Perform Azure authentication unless explicitly skipped
    if (-not $SkipLogin) {
        Initialize-AzureAuthentication $TenantId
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

    # Cosmos DB tier selection (standard/free)
    $cosmosTier = Get-UserInput -Prompt "Cosmos DB tier (standard/free)" -Default "standard" -Validation {
        param($value)
        return @('standard','free') -contains $value.ToLower()
    }
    $cosmosFreeTier = ($cosmosTier.ToLower() -eq 'free')
    $cosmosFreeTierLiteral = if ($cosmosFreeTier) { 'true' } else { 'false' }

    # Subscription selection (skipped when -SubscriptionId supplied)
    if (-not $SubscriptionId) {
        $selectedId = Select-Subscription -TenantIdParam $TenantId
        if ([string]::IsNullOrWhiteSpace($selectedId)) {
            Write-ColorOutput "No subscriptions detected. Please supply one manually." -Color Yellow
            $SubscriptionId = Get-UserInput -Prompt "Enter Azure subscription ID"
        } else {
            $SubscriptionId = $selectedId
        }
    }

    if ($SubscriptionId) {
        az account set --subscription $SubscriptionId
        if ($LASTEXITCODE -ne 0) { throw "Failed to set subscription" }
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
        "adminEmail=$adminEmail",
        "cosmosFreeTierEnabled=$cosmosFreeTierLiteral"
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
    # Ensure Graph token/consent right before Graph operations
    Ensure-GraphAccess $TenantId

    $appName = "$ResourcePrefix-bytebark-app"
    $webAppUrl = $outputs.webAppUrl.value
    $redirectUri = "$webAppUrl/auth/callback"
    
    # Check if app already exists
    Ensure-GraphAccess $TenantId
    $existingApp = az ad app list --display-name $appName --query "[0].appId" -o tsv
    
    if ([string]::IsNullOrWhiteSpace($existingApp)) {
        Write-ColorOutput "Creating new Azure AD app registration..." -Color "Green"
        Ensure-GraphAccess $TenantId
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
        Ensure-GraphAccess $TenantId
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
        Ensure-GraphAccess $TenantId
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

    # Note: OpenAI and Cosmos DB secrets are now automatically stored in Key Vault by the Bicep templates

    # Restart web app to pick up new configuration
    Write-ColorOutput "`nRestarting web application..." -Color "Yellow"
    az webapp restart --name $outputs.webAppName.value --resource-group $resourceGroupName

    # Display deployment results
    Write-ColorOutput "`n🎉 Deployment Completed Successfully!" -Color "Green"
    Write-ColorOutput "=====================================" -Color "Green"
    
    # Success summary
    Write-ColorOutput "`nDeployed Resources:" -Color "Cyan"
    Write-ColorOutput '- Web Application: {0}' -f $outputs.webAppUrl.value -Color White
    Write-ColorOutput '- Resource Group: {0}'  -f $resourceGroupName      -Color White
    Write-ColorOutput '- Cosmos DB: {0}'       -f $outputs.cosmosDbAccountName.value -Color White
    Write-ColorOutput '- OpenAI Service: {0}'  -f $outputs.openAiServiceName.value   -Color White
    Write-ColorOutput '- Key Vault: {0}'       -f $outputs.keyVaultName.value        -Color White
    Write-ColorOutput '- App Config: {0}'      -f $outputs.appConfigName.value       -Color White

    Write-ColorOutput "`nAzure AD Configuration:" -Color "Cyan"
    Write-ColorOutput '- App Registration ID: {0}' -f $appId    -Color White
    Write-ColorOutput '- Tenant ID: {0}'          -f $tenantId -Color White
    Write-ColorOutput '- Redirect URI: {0}'       -f $redirectUri -Color White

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
    
    # Troubleshooting section
    Write-ColorOutput "`nTroubleshooting Tips:" -Color Yellow
    Write-ColorOutput '- Ensure you have the latest Azure CLI installed'                     -Color White
    Write-ColorOutput '- Verify you have Owner or Contributor permissions on the subscription' -Color White
    Write-ColorOutput '- Check that the selected region supports all required services'      -Color White
    Write-ColorOutput '- For authentication issues, run: az login --tenant <TENANT_ID>'      -Color White
    Write-ColorOutput '- If Azure CLI extensions are corrupted, delete %USERPROFILE%\.azure\cliextensions' -Color White
    Write-ColorOutput '- Restart PowerShell or Command Prompt after fixing Azure CLI issues' -Color White
    
    exit 1
}