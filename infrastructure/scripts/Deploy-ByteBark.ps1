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
            # Check if we already have a valid Graph token
            Write-ColorOutput "Checking Microsoft Graph access..." -Color "Yellow"
            az account get-access-token --scope "https://graph.microsoft.com/.default" -o none 2>$null
            if ($LASTEXITCODE -ne 0) {
                Write-ColorOutput "Microsoft Graph consent required for Azure AD app registration..." -Color "Yellow"
                
                switch ($AuthMode) {
                    'sp' {
                        # Service principal must already have directory permissions granted
                        $hint = "az login --service-principal -u $ClientId -p <secret-or-cert> --tenant $TenantIdParam --allow-no-subscriptions"
                        throw "Graph consent required for service principal. Ensure the service principal has 'Application.ReadWrite.All' and 'Directory.Read.All' permissions with admin consent. Try: $hint"
                    }
                    'managed' {
                        throw "Managed identity lacks Graph permissions required for app registration. Please assign 'Application.ReadWrite.All' and 'Directory.Read.All' permissions to the managed identity."
                    }
                    default {
                        # Interactive login with explicit Graph scope
                        Write-ColorOutput "Initiating interactive login for Microsoft Graph consent..." -Color "Green"
                        Write-ColorOutput "You may be prompted to grant permissions for app registration management." -Color "Cyan"
                        
                        # Retry logic with clearer error messages
                        $maxRetries = 2
                        $retryCount = 0
                        $success = $false
                        
                        while ($retryCount -lt $maxRetries -and -not $success) {
                            $retryCount++
                            Write-ColorOutput "Authentication attempt $retryCount of $maxRetries..." -Color "Yellow"
                            
                            try {
                                # Clear any existing auth state for clean login
                                if ($retryCount -gt 1) {
                                    Write-ColorOutput "Clearing previous authentication state..." -Color "Yellow"
                                    az account clear 2>$null
                                }
                                
                                # Perform login with Graph scope
                                $loginArgs = @("login", "--allow-no-subscriptions", "--scope", "https://graph.microsoft.com/.default")
                                if ($TenantIdParam) { 
                                    $loginArgs += @("--tenant", $TenantIdParam) 
                                }
                                
                                Write-ColorOutput "Running: az $($loginArgs -join ' ')" -Color "Gray"
                                az @loginArgs 2>&1 | Out-Null
                                
                                if ($LASTEXITCODE -eq 0) {
                                    # Verify we can actually get the Graph token
                                    az account get-access-token --scope "https://graph.microsoft.com/.default" -o none 2>$null
                                    if ($LASTEXITCODE -eq 0) {
                                        $success = $true
                                        Write-ColorOutput "Microsoft Graph access acquired successfully!" -Color "Green"
                                    } else {
                                        Write-ColorOutput "Login succeeded but Graph token verification failed. Retrying..." -Color "Yellow"
                                    }
                                } else {
                                    Write-ColorOutput "Login attempt failed. This may be due to conditional access policies or incomplete consent." -Color "Yellow"
                                }
                            }
                            catch {
                                Write-ColorOutput "Login attempt failed with error: $($_.Exception.Message)" -Color "Yellow"
                            }
                        }
                        
                        if (-not $success) {
                            $tenantPart = if ($TenantIdParam) { " --tenant $TenantIdParam" } else { "" }
                            Write-ColorOutput "Failed to acquire Microsoft Graph consent after multiple attempts." -Color "Red"
                            Write-ColorOutput "" -Color "White"
                            Write-ColorOutput "Manual Resolution Steps:" -Color "Cyan"
                            Write-ColorOutput "1. Run this command manually: az login$tenantPart --allow-no-subscriptions --scope https://graph.microsoft.com/.default" -Color "White"
                            Write-ColorOutput "2. Complete the interactive authentication in your browser" -Color "White"
                            Write-ColorOutput "3. Ensure you grant consent for Microsoft Graph permissions when prompted" -Color "White"
                            Write-ColorOutput "4. Re-run this deployment script with --SkipLogin flag" -Color "White"
                            throw "Microsoft Graph authentication required. Please complete manual authentication steps above."
                        }
                    }
                }
            } else {
                Write-ColorOutput "Microsoft Graph access confirmed." -Color "Green"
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
    Write-ColorOutput "`nConfiguring Azure AD App Registration..." -Color "Yellow"
    
    # Ensure we have Microsoft Graph access before any AD operations
    try {
        Ensure-GraphAccess $TenantId
    }
    catch {
        Write-ColorOutput "Failed to acquire Microsoft Graph access required for Azure AD operations." -Color "Red"
        Write-ColorOutput "Error: $($_.Exception.Message)" -Color "Red"
        throw "Azure AD app registration requires Microsoft Graph permissions"
    }

    $appName = "$ResourcePrefix-bytebark-app"
    $webAppUrl = $outputs.webAppUrl.value
    $redirectUri = "$webAppUrl/auth/callback"
    
    Write-ColorOutput "App Name: $appName" -Color "Gray"
    Write-ColorOutput "Redirect URI: $redirectUri" -Color "Gray"
    
    # Check if app already exists
    Write-ColorOutput "Checking for existing Azure AD app registration..." -Color "Yellow"
    $existingApp = $null
    try {
        $existingApp = az ad app list --display-name $appName --query "[0].appId" -o tsv 2>$null
        if ($LASTEXITCODE -ne 0) {
            Write-ColorOutput "Warning: Could not search for existing app registration. Proceeding with creation..." -Color "Yellow"
            $existingApp = $null
        }
    }
    catch {
        Write-ColorOutput "Warning: Error searching for existing app: $($_.Exception.Message)" -Color "Yellow"
        $existingApp = $null
    }
    
    if ([string]::IsNullOrWhiteSpace($existingApp)) {
        Write-ColorOutput "Creating new Azure AD app registration..." -Color "Green"
        
        # Create the app registration with retry logic
        $maxRetries = 3
        $retryCount = 0
        $appId = $null
        
        while ($retryCount -lt $maxRetries -and [string]::IsNullOrWhiteSpace($appId)) {
            $retryCount++
            try {
                Write-ColorOutput "App creation attempt $retryCount of $maxRetries..." -Color "Yellow"
                
                # Re-verify Graph access before retry
                if ($retryCount -gt 1) {
                    Ensure-GraphAccess $TenantId
                }
                
                $appId = az ad app create `
                    --display-name $appName `
                    --web-redirect-uris $redirectUri `
                    --enable-id-token-issuance true `
                    --query "appId" `
                    -o tsv 2>$null

                if ($LASTEXITCODE -ne 0 -or [string]::IsNullOrWhiteSpace($appId)) {
                    $appId = $null
                    Write-ColorOutput "App creation attempt $retryCount failed." -Color "Yellow"
                    if ($retryCount -lt $maxRetries) {
                        Write-ColorOutput "Waiting 5 seconds before retry..." -Color "Yellow"
                        Start-Sleep -Seconds 5
                    }
                } else {
                    Write-ColorOutput "Azure AD app registration created successfully: $appId" -Color "Green"
                }
            }
            catch {
                Write-ColorOutput "App creation attempt $retryCount failed with error: $($_.Exception.Message)" -Color "Yellow"
                $appId = $null
            }
        }

        if ([string]::IsNullOrWhiteSpace($appId)) {
            Write-ColorOutput "Failed to create Azure AD app registration after $maxRetries attempts." -Color "Red"
            Write-ColorOutput "This usually indicates insufficient Microsoft Graph permissions." -Color "Yellow"
            Write-ColorOutput "Please ensure your account has Application.ReadWrite.All permissions." -Color "Yellow"
            throw "Failed to create Azure AD app registration"
        }

        # Create service principal
        Write-ColorOutput "Creating service principal..." -Color "Yellow"
        try {
            az ad sp create --id $appId 2>$null | Out-Null
            if ($LASTEXITCODE -eq 0) {
                Write-ColorOutput "Service principal created successfully." -Color "Green"
            } else {
                Write-ColorOutput "Warning: Service principal creation failed, but this is not critical." -Color "Yellow"
            }
        }
        catch {
            Write-ColorOutput "Warning: Failed to create service principal: $($_.Exception.Message)" -Color "Yellow"
        }

        # Generate client secret
        Write-ColorOutput "Generating client secret..." -Color "Yellow"
        $clientSecret = az ad app credential reset --id $appId --query "password" -o tsv 2>$null
        if ($LASTEXITCODE -ne 0 -or [string]::IsNullOrWhiteSpace($clientSecret)) {
            throw "Failed to generate client secret for Azure AD app registration"
        }
        Write-ColorOutput "Client secret generated successfully." -Color "Green"
    } else {
        Write-ColorOutput "Using existing Azure AD app registration: $existingApp" -Color "Green"
        $appId = $existingApp
        
        # Update redirect URI for existing app
        Write-ColorOutput "Updating redirect URI for existing app..." -Color "Yellow"
        try {
            az ad app update --id $appId --web-redirect-uris $redirectUri 2>$null | Out-Null
            if ($LASTEXITCODE -eq 0) {
                Write-ColorOutput "Redirect URI updated successfully." -Color "Green"
            } else {
                Write-ColorOutput "Warning: Could not update redirect URI." -Color "Yellow"
            }
        }
        catch {
            Write-ColorOutput "Warning: Error updating redirect URI: $($_.Exception.Message)" -Color "Yellow"
        }
        
        # Reset client secret
        Write-ColorOutput "Generating new client secret..." -Color "Yellow"
        $clientSecret = az ad app credential reset --id $appId --query "password" -o tsv 2>$null
        if ($LASTEXITCODE -ne 0 -or [string]::IsNullOrWhiteSpace($clientSecret)) {
            throw "Failed to reset client secret for existing Azure AD app registration"
        }
        Write-ColorOutput "Client secret generated successfully." -Color "Green"
    }

    # Get tenant ID
    $tenantId = az account show --query "tenantId" -o tsv

    # --- ensure KV permissions + robust secret set helpers --------------------
    function Get-CurrentPrincipalInfo {
        try {
            $acct = az account show -o json | ConvertFrom-Json
            $userType = $acct.user.type
            if ($userType -eq "user") {
                $oid = az ad signed-in-user show --query id -o tsv 2>$null
                if ([string]::IsNullOrWhiteSpace($oid)) { throw "Could not resolve signed-in user objectId." }
                return @{ objectId = $oid; principalType = "User" }
            } else {
                # service principal or managed identity
                $spAppId = if ($ClientId) { $ClientId } else { $acct.user.name }
                $spOid = az ad sp list --filter "appId eq '$spAppId'" --query "[0].id" -o tsv 2>$null
                if ([string]::IsNullOrWhiteSpace($spOid)) { throw "Could not resolve service principal objectId for appId $spAppId." }
                return @{ objectId = $spOid; principalType = "ServicePrincipal" }
            }
        } catch {
            throw "Failed to resolve current principal info: $($_.Exception.Message)"
        }
    }

    function Ensure-KeyVaultSecretPermissions {
        param(
            [Parameter(Mandatory=$true)][string]$KeyVaultName,
            [Parameter(Mandatory=$true)][string]$ResourceGroupName
        )
        try {
            $kv = az keyvault show -n $KeyVaultName -g $ResourceGroupName -o json | ConvertFrom-Json
        } catch {
            throw "Unable to query Key Vault '$KeyVaultName' in RG '$ResourceGroupName'."
        }

        $principal = Get-CurrentPrincipalInfo
        $rbacEnabled = $false
        try { $rbacEnabled = [bool]$kv.properties.enableRbacAuthorization } catch { $rbacEnabled = $false }

        if ($rbacEnabled) {
            Write-ColorOutput "Ensuring RBAC: assigning 'Key Vault Secrets Officer' on '$KeyVaultName'..." -Color "Yellow"
            $scope = $kv.id
            # Prefer explicit object-id + type to avoid ambiguous lookups
            $null = az role assignment create `
                --assignee-object-id $principal.objectId `
                --assignee-principal-type $principal.principalType `
                --role "Key Vault Secrets Officer" `
                --scope $scope 2>$null
            if ($LASTEXITCODE -ne 0) {
                # Fallback to old parameter if CLI is older, ignore if already exists
                az role assignment create --assignee $principal.objectId --role "Key Vault Secrets Officer" --scope $scope 2>$null | Out-Null
            }
        } else {
            Write-ColorOutput "Ensuring access policy: granting 'set,get' on secrets in '$KeyVaultName'..." -Color "Yellow"
            az keyvault set-policy --name $KeyVaultName --resource-group $ResourceGroupName --object-id $principal.objectId --secret-permissions get set 2>$null | Out-Null
        }
    }

    function Set-KVSecret {
        param(
            [Parameter(Mandatory=$true)][string]$VaultName,
            [Parameter(Mandatory=$true)][string]$ResourceGroupName,
            [Parameter(Mandatory=$true)][string]$Name,
            [Parameter(Mandatory=$true)][string]$Value
        )
        $maxRetries = 5
        $delaySeconds = 5
        for ($i = 1; $i -le $maxRetries; $i++) {
            az keyvault secret set --vault-name $VaultName --name $Name --value $Value 2>$null | Out-Null
            if ($LASTEXITCODE -eq 0) { return }
            Write-ColorOutput "Secret '$Name' set attempt $i/$maxRetries failed. Ensuring permissions and retrying..." -Color "Yellow"
            Ensure-KeyVaultSecretPermissions -KeyVaultName $VaultName -ResourceGroupName $ResourceGroupName
            Start-Sleep -Seconds $delaySeconds
        }
        throw "Failed to set secret '$Name' in Key Vault '$VaultName' after multiple attempts."
    }
    # -------------------------------------------------------------------------

    # Update Key Vault secrets with actual values
    Write-ColorOutput "`nConfiguring secrets..." -Color "Yellow"
    
    $keyVaultName = $outputs.keyVaultName.value

    # Ensure caller can write secrets, then set with retries (handles propagation)
    Ensure-KeyVaultSecretPermissions -KeyVaultName $keyVaultName -ResourceGroupName $resourceGroupName

    # Set Azure AD secrets
    Set-KVSecret -VaultName $keyVaultName -ResourceGroupName $resourceGroupName -Name "azure-ad-client-id" -Value $appId
    Set-KVSecret -VaultName $keyVaultName -ResourceGroupName $resourceGroupName -Name "azure-ad-client-secret" -Value $clientSecret
    Set-KVSecret -VaultName $keyVaultName -ResourceGroupName $resourceGroupName -Name "azure-ad-tenant-id" -Value $tenantId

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
    Write-ColorOutput '- For Microsoft Graph authentication issues:'                         -Color White
    Write-ColorOutput '  * Run: az login --tenant <TENANT_ID> --allow-no-subscriptions --scope https://graph.microsoft.com/.default' -Color Gray
    Write-ColorOutput '  * Ensure you grant consent when prompted in the browser'           -Color Gray
    Write-ColorOutput '  * Your account needs Application.ReadWrite.All and Directory.Read.All permissions' -Color Gray
    Write-ColorOutput '- If Azure CLI extensions are corrupted, delete %USERPROFILE%\.azure\cliextensions' -Color White
    Write-ColorOutput '- Restart PowerShell or Command Prompt after fixing Azure CLI issues' -Color White
    
    exit 1
}