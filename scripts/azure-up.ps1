[CmdletBinding()]
param(
    [string]$ResourceGroup = "rg-sleepsense-demo",
    [string]$Location = "",
    [string]$AppName = "sleepsense-demo",
    [string]$EnvName = "cae-sleepsense-demo",
    [ValidateSet("acr", "ghcr")]
    [string]$RegistryMode = "acr",
    [string]$Image = "",
    [string]$AcrName = "",
    [string]$ImageTag = "latest",
    [switch]$ScaleToZero,
    [switch]$SkipBuild
)

$ErrorActionPreference = "Stop"

function Get-AzCliPath {
    $cmd = Get-Command az -ErrorAction SilentlyContinue
    if ($cmd) {
        return $cmd.Source
    }
    $candidates = @(
        "$env:ProgramFiles\Microsoft SDKs\Azure\CLI2\wbin\az.cmd",
        "${env:ProgramFiles(x86)}\Microsoft SDKs\Azure\CLI2\wbin\az.cmd"
    )
    foreach ($candidate in $candidates) {
        if ($candidate -and (Test-Path $candidate)) {
            return $candidate
        }
    }
    throw "Azure CLI (az) was not found. Install it with: winget install -e --id Microsoft.AzureCLI"
}

function Invoke-Az {
    param([string[]]$Arguments)
    $prev = $ErrorActionPreference
    $ErrorActionPreference = "Continue"
    try {
        & $script:AzExe @Arguments
        $code = $LASTEXITCODE
    }
    finally {
        $ErrorActionPreference = $prev
    }
    if ($code -ne 0) {
        throw "Azure CLI command failed (exit $code): az $($Arguments -join ' ')"
    }
}

function Invoke-AzCapture {
    param(
        [string[]]$Arguments,
        [switch]$IgnoreError
    )
    $prev = $ErrorActionPreference
    $ErrorActionPreference = "Continue"
    try {
        if ($IgnoreError) {
            $output = & $script:AzExe @Arguments 2>$null
        }
        else {
            $output = & $script:AzExe @Arguments
        }
        $code = $LASTEXITCODE
    }
    finally {
        $ErrorActionPreference = $prev
    }
    return [PSCustomObject]@{
        ExitCode = $code
        Output   = $output
    }
}

function Ensure-DockerReady {
    $prev = $ErrorActionPreference
    $ErrorActionPreference = "Continue"
    try {
        docker info 1>$null 2>$null
        if ($LASTEXITCODE -eq 0) {
            return
        }

        $candidates = @(
            "$env:LOCALAPPDATA\Programs\DockerDesktop\Docker Desktop.exe",
            "$env:LOCALAPPDATA\Programs\Docker\Docker\Docker Desktop.exe",
            "$env:ProgramFiles\Docker\Docker\Docker Desktop.exe"
        )
        $dockerExe = $candidates | Where-Object { $_ -and (Test-Path $_) } | Select-Object -First 1
        if (-not $dockerExe) {
            throw "Docker Desktop daemon is not running and Docker Desktop.exe was not found. Start Docker Desktop manually and retry."
        }

        Write-Host "Docker daemon is not running. Starting Docker Desktop..." -ForegroundColor Cyan
        Start-Process -FilePath $dockerExe
        for ($i = 1; $i -le 12; $i++) {
            Start-Sleep -Seconds 5
            docker info 1>$null 2>$null
            if ($LASTEXITCODE -eq 0) {
                Write-Host "Docker daemon is ready!" -ForegroundColor Green
                return
            }
        }
        throw "Docker Desktop did not become ready within 60 seconds."
    }
    finally {
        $ErrorActionPreference = $prev
    }
}

function New-RandomHexSecret {
    param([int]$ByteCount = 32)
    $bytes = New-Object byte[] $ByteCount
    $rng = [System.Security.Cryptography.RandomNumberGenerator]::Create()
    try {
        $rng.GetBytes($bytes)
    }
    finally {
        $rng.Dispose()
    }
    return ([System.BitConverter]::ToString($bytes)).Replace("-", "").ToLowerInvariant()
}

function Get-ShortHash {
    param([string]$Text)
    $sha = [System.Security.Cryptography.SHA256]::Create()
    try {
        $bytes = [System.Text.Encoding]::UTF8.GetBytes($Text)
        $hashBytes = $sha.ComputeHash($bytes)
        return ([System.BitConverter]::ToString($hashBytes)).Replace("-", "").ToLowerInvariant().Substring(0, 8)
    }
    finally {
        $sha.Dispose()
    }
}

function Wait-ProviderRegistered {
    param([string]$Namespace)
    $res = Invoke-AzCapture -Arguments @("provider", "show", "--namespace", $Namespace, "--query", "registrationState", "-o", "tsv") -IgnoreError
    if ($res.ExitCode -eq 0 -and (($res.Output | Out-String).Trim() -eq "Registered")) {
        return
    }
    Write-Host "Registering Azure resource provider $Namespace..." -ForegroundColor Cyan
    Invoke-Az @("provider", "register", "--namespace", $Namespace, "--only-show-errors")
    for ($i = 0; $i -lt 30; $i++) {
        Start-Sleep -Seconds 4
        $res = Invoke-AzCapture -Arguments @("provider", "show", "--namespace", $Namespace, "--query", "registrationState", "-o", "tsv") -IgnoreError
        if ($res.ExitCode -eq 0 -and (($res.Output | Out-String).Trim() -eq "Registered")) {
            Write-Host "Provider $Namespace is Registered." -ForegroundColor Green
            return
        }
    }
    throw "Timed out waiting for provider '$Namespace' to register."
}

function Resolve-DeployLocation {
    param([string]$RequestedLocation)
    if ($RequestedLocation -and $RequestedLocation.Trim().Length -gt 0) {
        return $RequestedLocation.Trim().ToLowerInvariant()
    }

    $preferredRegions = @(
        "swedencentral",
        "francecentral",
        "spaincentral",
        "polandcentral",
        "italynorth",
        "eastus2",
        "westus2",
        "centralus",
        "germanywestcentral",
        "uksouth",
        "northeurope",
        "westeurope",
        "eastus",
        "canadaeast",
        "canadacentral",
        "israelcentral",
        "australiaeast",
        "southeastasia",
        "japaneast"
    )

    $allowedRaw = @()
    $res = Invoke-AzCapture -Arguments @("policy", "assignment", "list", "--query", "[].parameters.listOfAllowedLocations.value[]", "-o", "tsv") -IgnoreError
    if ($res.ExitCode -eq 0 -and $res.Output) {
        $allowedRaw = @($res.Output)
    }

    $allowedSet = @()
    foreach ($item in $allowedRaw) {
        if ($item) {
            $norm = $item.ToString().Trim().ToLowerInvariant().Replace(" ", "")
            if ($norm -and ($allowedSet -notcontains $norm)) {
                $allowedSet += $norm
            }
        }
    }

    if ($allowedSet.Count -gt 0) {
        Write-Host "Detected Azure subscription allowed locations: $($allowedSet -join ', ')" -ForegroundColor Yellow
        foreach ($region in $preferredRegions) {
            if ($allowedSet -contains $region) {
                return $region
            }
        }
        return $allowedSet[0]
    }

    return "swedencentral"
}

$script:AzExe = Get-AzCliPath
$repoRoot = Split-Path -Parent $PSScriptRoot

Write-Host "Checking Azure CLI login..." -ForegroundColor Cyan
$acctRes = Invoke-AzCapture -Arguments @("account", "show", "-o", "json") -IgnoreError
if ($acctRes.ExitCode -ne 0 -or -not $acctRes.Output) {
    throw "Not logged into Azure CLI. Run 'az login --use-device-code' first."
}
$account = ($acctRes.Output | Out-String) | ConvertFrom-Json
$subscriptionId = $account.id
Write-Host "Active Subscription: $($account.name) ($subscriptionId)" -ForegroundColor Green

Write-Host "Ensuring 'containerapp' CLI extension is installed..." -ForegroundColor Cyan
$extRes = Invoke-AzCapture -Arguments @("extension", "show", "--name", "containerapp", "-o", "none") -IgnoreError
if ($extRes.ExitCode -ne 0) {
    Invoke-Az @("extension", "add", "--name", "containerapp", "--upgrade", "--only-show-errors")
}

Wait-ProviderRegistered -Namespace "Microsoft.App"
Wait-ProviderRegistered -Namespace "Microsoft.OperationalInsights"
if ($RegistryMode -eq "acr") {
    Wait-ProviderRegistered -Namespace "Microsoft.ContainerRegistry"
}

$Location = Resolve-DeployLocation -RequestedLocation $Location
Write-Host "Deploying to Azure region: $Location" -ForegroundColor Green

Write-Host "Creating resource group '$ResourceGroup'..." -ForegroundColor Cyan
Invoke-Az @("group", "create", "--name", $ResourceGroup, "--location", $Location, "--only-show-errors", "-o", "none")

$fullImage = ""
$acrServer = ""
$acrUser = ""
$acrPassword = ""

if ($RegistryMode -eq "acr") {
    if (-not $SkipBuild) {
        Ensure-DockerReady
    }

    if (-not $AcrName -or $AcrName.Trim().Length -eq 0) {
        $suffix = Get-ShortHash -Text $subscriptionId
        $AcrName = "sleepsenseacr$suffix"
    }
    $AcrName = ($AcrName.ToLowerInvariant() -replace "[^a-z0-9]", "")
    if ($AcrName.Length -gt 50) {
        $AcrName = $AcrName.Substring(0, 50)
    }

    $acrCheck = Invoke-AzCapture -Arguments @("acr", "show", "--name", $AcrName, "--resource-group", $ResourceGroup, "-o", "none") -IgnoreError
    if ($acrCheck.ExitCode -ne 0) {
        Write-Host "Creating Azure Container Registry '$AcrName' (Basic SKU)..." -ForegroundColor Cyan
        Invoke-Az @("acr", "create", "--resource-group", $ResourceGroup, "--name", $AcrName, "--sku", "Basic", "--admin-enabled", "true", "--location", $Location, "--only-show-errors", "-o", "none")
    }
    else {
        Write-Host "Reusing existing Azure Container Registry '$AcrName'..." -ForegroundColor Cyan
        Invoke-Az @("acr", "update", "--name", $AcrName, "--resource-group", $ResourceGroup, "--admin-enabled", "true", "--only-show-errors", "-o", "none")
    }

    $acrServerRes = Invoke-AzCapture -Arguments @("acr", "show", "--name", $AcrName, "--resource-group", $ResourceGroup, "--query", "loginServer", "-o", "tsv")
    if ($acrServerRes.ExitCode -ne 0) { throw "Failed to query ACR loginServer." }
    $acrServer = ($acrServerRes.Output | Out-String).Trim()

    $acrUserRes = Invoke-AzCapture -Arguments @("acr", "credential", "show", "--name", $AcrName, "--resource-group", $ResourceGroup, "--query", "username", "-o", "tsv")
    if ($acrUserRes.ExitCode -ne 0) { throw "Failed to query ACR username." }
    $acrUser = ($acrUserRes.Output | Out-String).Trim()

    $acrPassRes = Invoke-AzCapture -Arguments @("acr", "credential", "show", "--name", $AcrName, "--resource-group", $ResourceGroup, "--query", "passwords[0].value", "-o", "tsv")
    if ($acrPassRes.ExitCode -ne 0) { throw "Failed to query ACR password." }
    $acrPassword = ($acrPassRes.Output | Out-String).Trim()

    $fullImage = "$acrServer/sleepsense:$ImageTag"

    if (-not $SkipBuild) {
        $dockerfilePath = Join-Path $repoRoot "Dockerfile.azure"
        Write-Host "Building unified container image '$fullImage' locally (linux/amd64)..." -ForegroundColor Cyan
        $prev = $ErrorActionPreference
        $ErrorActionPreference = "Continue"
        try {
            docker build --platform linux/amd64 -f $dockerfilePath -t $fullImage $repoRoot
            $buildCode = $LASTEXITCODE
        }
        finally {
            $ErrorActionPreference = $prev
        }
        if ($buildCode -ne 0) {
            throw "docker build failed with exit code $buildCode"
        }

        Write-Host "Logging into ACR '$acrServer' and pushing image..." -ForegroundColor Cyan
        $prev = $ErrorActionPreference
        $ErrorActionPreference = "Continue"
        try {
            $acrPassword | docker login $acrServer --username $acrUser --password-stdin
            $loginCode = $LASTEXITCODE
        }
        finally {
            $ErrorActionPreference = $prev
        }
        if ($loginCode -ne 0) {
            throw "docker login to ACR failed with exit code $loginCode"
        }

        $prev = $ErrorActionPreference
        $ErrorActionPreference = "Continue"
        try {
            docker push $fullImage
            $pushCode = $LASTEXITCODE
        }
        finally {
            $ErrorActionPreference = $prev
        }
        if ($pushCode -ne 0) {
            throw "docker push failed with exit code $pushCode"
        }
    }
}
else {
    if (-not $Image -or $Image.Trim().Length -eq 0) {
        throw "When using -RegistryMode ghcr, pass -Image (e.g., ghcr.io/<user>/sleepsense:latest)."
    }
    $fullImage = $Image.Trim()
}

$envCheck = Invoke-AzCapture -Arguments @("containerapp", "env", "show", "--name", $EnvName, "--resource-group", $ResourceGroup, "-o", "none") -IgnoreError
if ($envCheck.ExitCode -ne 0) {
    Write-Host "Creating Container Apps Environment '$EnvName' (Consumption, --logs-destination none)..." -ForegroundColor Cyan
    Invoke-Az @("containerapp", "env", "create", "--name", $EnvName, "--resource-group", $ResourceGroup, "--location", $Location, "--logs-destination", "none", "--only-show-errors", "-o", "none")
}
else {
    Write-Host "Reusing existing Container Apps Environment '$EnvName'..." -ForegroundColor Cyan
}

$minReplicas = if ($ScaleToZero) { "0" } else { "1" }
$jwtSecret = New-RandomHexSecret

$appCheck = Invoke-AzCapture -Arguments @("containerapp", "show", "--name", $AppName, "--resource-group", $ResourceGroup, "-o", "none") -IgnoreError
if ($appCheck.ExitCode -ne 0) {
    Write-Host "Creating Container App '$AppName' (minReplicas=$minReplicas, maxReplicas=1)..." -ForegroundColor Cyan
    $createArgs = @(
        "containerapp", "create",
        "--name", $AppName,
        "--resource-group", $ResourceGroup,
        "--environment", $EnvName,
        "--image", $fullImage,
        "--cpu", "0.5",
        "--memory", "1.0Gi",
        "--ingress", "external",
        "--target-port", "8000",
        "--min-replicas", $minReplicas,
        "--max-replicas", "1",
        "--secrets", "jwt-secret=$jwtSecret",
        "--env-vars", "DATABASE_URL=sqlite:////app/data/sleepsense.db", "FRONTEND_DIST_DIR=/app/static", "JWT_SECRET_KEY=secretref:jwt-secret",
        "--only-show-errors",
        "-o", "none"
    )
    if ($RegistryMode -eq "acr") {
        $createArgs += @("--registry-server", $acrServer, "--registry-username", $acrUser, "--registry-password", $acrPassword)
    }
    Invoke-Az $createArgs
}
else {
    Write-Host "Updating existing Container App '$AppName'..." -ForegroundColor Cyan
    if ($RegistryMode -eq "acr") {
        Invoke-Az @("containerapp", "registry", "set", "--name", $AppName, "--resource-group", $ResourceGroup, "--server", $acrServer, "--username", $acrUser, "--password", $acrPassword, "--only-show-errors", "-o", "none")
    }
    Invoke-Az @("containerapp", "secret", "set", "--name", $AppName, "--resource-group", $ResourceGroup, "--secrets", "jwt-secret=$jwtSecret", "--only-show-errors", "-o", "none")
    Invoke-Az @(
        "containerapp", "update",
        "--name", $AppName,
        "--resource-group", $ResourceGroup,
        "--image", $fullImage,
        "--min-replicas", $minReplicas,
        "--max-replicas", "1",
        "--set-env-vars", "DATABASE_URL=sqlite:////app/data/sleepsense.db", "FRONTEND_DIST_DIR=/app/static", "JWT_SECRET_KEY=secretref:jwt-secret",
        "--only-show-errors",
        "-o", "none"
    )
}

$fqdnRes = Invoke-AzCapture -Arguments @("containerapp", "show", "--name", $AppName, "--resource-group", $ResourceGroup, "--query", "properties.configuration.ingress.fqdn", "-o", "tsv")
if ($fqdnRes.ExitCode -ne 0) {
    throw "Could not query Container App FQDN."
}
$fqdn = ($fqdnRes.Output | Out-String).Trim()
if (-not $fqdn) {
    throw "Could not retrieve Container App FQDN."
}

$baseUrl = "https://$fqdn"
$healthUrl = "$baseUrl/api/health"
Write-Host "Waiting for health check at $healthUrl ..." -ForegroundColor Cyan

$healthy = $false
for ($attempt = 1; $attempt -le 30; $attempt++) {
    try {
        $health = Invoke-RestMethod -Uri $healthUrl -Method Get -TimeoutSec 10
        if ($health -and $health.status -eq "ok" -and $health.model_loaded -eq $true) {
            $healthy = $true
            break
        }
    }
    catch {
        # Container still starting
    }
    Start-Sleep -Seconds 5
}

if (-not $healthy) {
    throw "Deployment finished, but health check did not return model_loaded=true in time. Inspect logs with: az containerapp logs show --name $AppName --resource-group $ResourceGroup --follow"
}

Write-Host ""
Write-Host "==========================================================" -ForegroundColor Green
Write-Host " SleepSense is LIVE on Azure Container Apps!" -ForegroundColor Green
Write-Host "==========================================================" -ForegroundColor Green
Write-Host " Live App URL  : $baseUrl"
Write-Host " Swagger Docs  : $baseUrl/docs"
Write-Host " Health Check  : $healthUrl"
Write-Host " Region        : $Location"
Write-Host " Resource Grp  : $ResourceGroup"
Write-Host " Min Replicas  : $minReplicas"
Write-Host ""
Write-Host " IMPORTANT — When done testing or presenting, delete everything:" -ForegroundColor Yellow
Write-Host "   .\scripts\azure-down.ps1 -ResourceGroup $ResourceGroup" -ForegroundColor Yellow
Write-Host "==========================================================" -ForegroundColor Green
