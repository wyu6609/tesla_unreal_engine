# Build standalone Win64 archives. -SkipBuild only reuses the editor build.
[CmdletBinding()]
param(
    [string]$EngineRoot = $env:UE_ROOT,
    [ValidateSet('Development','Shipping','Both')][string]$Configuration = 'Both',
    [string]$ArchiveDirectory,
    [switch]$SkipBuild,
    [switch]$LowDisk,
    [switch]$LocalCache,
    [switch]$ReuseCookedAssets,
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
$master = Join-Path $root 'Docs\Model-Y-Juniper.mp4'
if (!(Test-Path -LiteralPath $master -PathType Leaf) -or (Get-Item -LiteralPath $master).Length -lt 1024) {
    throw 'Missing offline MP4. Restore Docs/Model-Y-Juniper.mp4 or run Tools/Capture.ps1 -DownloadMaster.'
}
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
    # Optional small-workspace Win64 build. Keep the same configuration,
    # cooked assets, archive layout and verification workflow.
    if ($LowDisk) { $options += '-ubtargs=-NoPCH -NoSharedPCH -NoDebugInfo' }
    # UE 5.9 can cook without a local Zen service on a build worker.
    $cookOptions = @()
    if ($LowDisk) { $cookOptions += '-CoreLimit=7' }
    if ($LocalCache) {
        if (!${env:UE-LocalDataCachePath}) { ${env:UE-LocalDataCachePath} = Join-Path $root 'Saved\LocalDDC' }
        [void][IO.Directory]::CreateDirectory(${env:UE-LocalDataCachePath})
        $options += '-skipzenstore'
        $cookOptions += '-DDC=(EnginePak=InstalledEnginePak,Local) -NoZenAutoLaunch -SkipZenStore'
    }
    if ($cookOptions.Count) { $options += '-AdditionalCookerOptions=' + ($cookOptions -join ' ') }
    # Data files are staged as UFS on every run. Reuse an existing loose
    # cook only for code and Flux/Data changes, never for material edits.
    if ($ReuseCookedAssets) {
        $cook = Join-Path $root 'Saved\Cooked\Windows'
        if (!$LocalCache -or !(Test-Path -LiteralPath "$cook\Flux\Content\Flux\Softboxes4K.uasset") -or
            !(Test-Path -LiteralPath "$cook\Engine\Content\Maps\Entry.umap")) {
            throw 'Run a full -LocalCache package before reusing cooked assets.'
        }
        $options += '-skipcook'
    }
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
    # An incremental build can reuse a receipt from before the master existed.
    $offline = Join-Path $windows 'Flux\Docs\Model-Y-Juniper.mp4'
    if (!(Test-Path -LiteralPath $offline -PathType Leaf)) {
        [void][IO.Directory]::CreateDirectory((Split-Path $offline -Parent))
        Copy-Item -LiteralPath $master -Destination $offline
    }
    if ((Get-FileHash -LiteralPath $master).Hash -ne (Get-FileHash -LiteralPath $offline).Hash) {
        throw 'Packaged MP4 differs from the approved master.'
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
