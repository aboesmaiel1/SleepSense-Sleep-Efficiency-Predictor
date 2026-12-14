[CmdletBinding()]
param(
    [string]$ResourceGroup = "rg-sleepsense-demo",
    [string]$AppName = "sleepsense-demo"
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

$azExe = Get-AzCliPath

Write-Host "Scaling Container App '$AppName' in '$ResourceGroup' to minReplicas=0..." -ForegroundColor Cyan
$prev = $ErrorActionPreference
$ErrorActionPreference = "Continue"
try {
    & $azExe containerapp update `
        --name $AppName `
        --resource-group $ResourceGroup `
        --min-replicas 0 `
        --max-replicas 1 `
        --only-show-errors `
        -o none
    $code = $LASTEXITCODE
}
finally {
    $ErrorActionPreference = $prev
}

if ($code -ne 0) {
    throw "Failed to scale '$AppName' to zero (exit $code)."
}

Write-Host ""
Write-Host "Container App '$AppName' is now scaled to zero (idle compute cost = `$0.00)." -ForegroundColor Green
Write-Host "NOTE: If this resource group contains an Azure Container Registry (Basic), ACR still charges ~`$0.17/day until deleted." -ForegroundColor Yellow
Write-Host "Run '.\scripts\azure-down.ps1 -ResourceGroup $ResourceGroup' after grading to remove everything." -ForegroundColor Yellow
