# Build standalone Win64 archives. -SkipBuild only reuses the editor build.
[CmdletBinding()]
param(
    [string]$EngineRoot = $env:UE_ROOT,
    [ValidateSet('Development','Shipping','Both')][string]$Configuration = 'Both',
    [string]$ArchiveDirectory,
    [switch]$SkipBuild,
    [switch]$NoZip
)
$ErrorActionPreference = 'Stop'
if (!$EngineRoot) {
    $EngineRoot = Get-ItemPropertyValue -LiteralPath 'HKCU:\Software\Epic Games\Unreal Engine\Builds' -Name '5.9' -ErrorAction SilentlyContinue
    if (!$EngineRoot) { $EngineRoot = "$env:ProgramFiles\Epic Games\UE_5.9" }
}
$root = Split-Path $PSScriptRoot -Parent
$project = Join-Path $root 'Flux.uproject'
$guide = Join-Path $root 'Docs\Windows.md'
$uat = Join-Path $EngineRoot 'Engine\Build\BatchFiles\RunUAT.bat'
$redist = 'Engine\Extras\Redist\en-us\vc_redist.x64.exe'
if (!(Test-Path -LiteralPath $uat -PathType Leaf)) { throw 'Supply -EngineRoot with the path to UE_5.9.' }
if (!(Test-Path -LiteralPath $guide -PathType Leaf)) { throw "Missing Windows start guide $guide" }
if (!$ArchiveDirectory) { $ArchiveDirectory = Join-Path $root 'Saved\Packages' }
$stamp = Get-Date -Format 'yyyyMMdd-HHmmss-fff'
$run = (New-Item -ItemType Directory -Path (Join-Path $ArchiveDirectory $stamp)).FullName
Write-Host "Archiving Flux to $run"
if (!$NoZip) { Add-Type -AssemblyName System.IO.Compression.FileSystem }

# Build.ps1 also provisions the Concept Car materials when reusing FluxEditor.
& "$PSScriptRoot\Build.ps1" -EngineRoot $EngineRoot -SkipBuild:$SkipBuild
$variants = if ($Configuration -eq 'Both') { 'Development','Shipping' } else { $Configuration }
foreach ($variant in $variants) {
    $archive = Join-Path $run $variant
    $options = @(
        'BuildCookRun', "-project=$project", '-noP4', '-utf8output', '-unattended',
        '-nocompileeditor', '-skipbuildeditor', '-target=Flux', '-platform=Win64',
        "-clientconfig=$variant", '-build', '-cook', '-map=/Engine/Maps/Entry',
        '-stage', '-pak', '-iostore', '-package', '-archive', "-archivedirectory=$archive",
        '-prereqs', '-nodebuginfo'
    )
    & $uat @options
    if ($LASTEXITCODE) { throw "Win64 $variant packaging failed with code $LASTEXITCODE" }

    $windows = Join-Path $archive 'Windows'
    $launcher = Join-Path $windows 'Flux.exe'
    $game = if ($variant -eq 'Shipping') { 'Flux-Win64-Shipping.exe' } else { 'Flux.exe' }
    $binary = Join-Path $windows "Flux\Binaries\Win64\$game"
    foreach ($exe in @($launcher, $binary)) {
        if (!(Test-Path -LiteralPath $exe -PathType Leaf) -or !(Get-Item -LiteralPath $exe).Length) {
            throw "Missing or empty Windows executable $exe"
        }
    }
    $paks = Join-Path $windows 'Flux\Content\Paks'
    foreach ($extension in @('pak','utoc','ucas')) {
        $files = Get-ChildItem -LiteralPath $paks -Filter "Flux*.$extension" -File | Where-Object { $_.Length -gt 0 }
        if (!$files) { throw "No nonempty Flux .$extension file in $paks" }
    }
    $installer = Join-Path $windows $redist
    if (!(Test-Path -LiteralPath $installer -PathType Leaf)) {
        [void][IO.Directory]::CreateDirectory((Split-Path $installer -Parent))
        Copy-Item -LiteralPath (Join-Path $EngineRoot $redist) -Destination $installer
    }
    Copy-Item -LiteralPath $guide -Destination $windows
    @(
        '@echo off',
        'start "" /D "%~dp0." "%~dp0Flux.exe" -windowed -ForceRes -ResX=1280 -ResY=720 %*'
    ) | Set-Content -LiteralPath (Join-Path $windows 'Windowed.cmd') -Encoding ASCII
    Write-Host "Launch $launcher"
    Write-Host "Game binary $binary"
    if (!$NoZip) {
        $zip = Join-Path $archive "Flux-Win64-$variant-$stamp.zip"
        [IO.Compression.ZipFile]::CreateFromDirectory($windows, $zip, [IO.Compression.CompressionLevel]::Fastest, $true)
        $hash = (Get-FileHash -LiteralPath $zip -Algorithm SHA256).Hash
        "$hash  $([IO.Path]::GetFileName($zip))" | Set-Content -LiteralPath "$zip.sha256" -Encoding ASCII
        Write-Host "ZIP $zip"
        Write-Host "SHA256 $hash"
    }
}
