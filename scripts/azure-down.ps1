[CmdletBinding()]
param(
    [string]$ResourceGroup = "rg-sleepsense-demo",
    [switch]$NoWait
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

$prev = $ErrorActionPreference
$ErrorActionPreference = "Continue"
try {
    $exists = ((& $azExe group exists --name $ResourceGroup) | Out-String).Trim().ToLowerInvariant()
    $existsCode = $LASTEXITCODE
}
finally {
    $ErrorActionPreference = $prev
}

if ($existsCode -ne 0) {
    throw "Failed to check resource group '$ResourceGroup' (exit $existsCode)."
}

if ($exists -ne "true") {
    Write-Host "Resource group '$ResourceGroup' does not exist — nothing to delete." -ForegroundColor Green
    $prev = $ErrorActionPreference
    $ErrorActionPreference = "Continue"
    try {
        & $azExe group list -o table
    }
    finally {
        $ErrorActionPreference = $prev
    }
    exit 0
}

Write-Host "Deleting resource group '$ResourceGroup' and ALL resources inside it..." -ForegroundColor Yellow
$deleteArgs = @("group", "delete", "--name", $ResourceGroup, "--yes")
if ($NoWait) {
    $deleteArgs += "--no-wait"
}

$prev = $ErrorActionPreference
$ErrorActionPreference = "Continue"
try {
    & $azExe @deleteArgs
    $deleteCode = $LASTEXITCODE
}
finally {
    $ErrorActionPreference = $prev
}

if ($deleteCode -ne 0) {
    throw "Failed to delete resource group '$ResourceGroup' (exit $deleteCode)."
}

Write-Host ""
Write-Host "Resource group '$ResourceGroup' deletion completed$(if ($NoWait) { ' (running asynchronously)' } else { '' })." -ForegroundColor Green
Write-Host "Remaining resource groups in your subscription:" -ForegroundColor Cyan
$prev = $ErrorActionPreference
$ErrorActionPreference = "Continue"
try {
    & $azExe group list -o table
}
finally {
    $ErrorActionPreference = $prev
}
