[CmdletBinding()]
param(
    [string]$EngineRoot = $env:UE_ROOT,
    [string]$Executable,
    [switch]$Film,
    [switch]$DownloadMaster,
    [string]$FFmpeg = 'ffmpeg',
    [int]$Width = 1600,
    [int]$Height = 900
)
$ErrorActionPreference = 'Stop'
$root = Split-Path $PSScriptRoot -Parent
if ($DownloadMaster) {
    $Film = $true
    $Width = 1920
    $Height = 1080
    if (!(Get-Command $FFmpeg -CommandType Application -ErrorAction SilentlyContinue)) {
        throw 'Pass -FFmpeg with the encoder path.'
    }
}
$mode = if ($Film) { 'Film' } else { 'Proof' }
$dir = Join-Path $root ("Saved\"+$mode+'-'+(Get-Date -Format 'yyyyMMdd-HHmmss-fff'))
[void][IO.Directory]::CreateDirectory($dir)
$arguments = @()
if (!$Executable) {
    if (!$EngineRoot) {
        $EngineRoot = Get-ItemPropertyValue -LiteralPath 'HKCU:\Software\Epic Games\Unreal Engine\Builds' -Name '5.9' -ErrorAction SilentlyContinue
    }
    if (!$EngineRoot) { $EngineRoot = "$env:ProgramFiles\Epic Games\UE_5.9" }
    $Executable = Join-Path $EngineRoot 'Engine\Binaries\Win64\UnrealEditor.exe'
    $arguments += @('"' + (Join-Path $root 'Flux.uproject') + '" -game')
}
$arguments += @('-windowed','-ForceRes',"-ResX=$Width","-ResY=$Height",'-unattended','-NoLiveCoding','-nop4','-nosplash','-nosound','-RenderOffscreen','-NoScreenMessages',"-Flux$mode",('-FluxCaptureDir="' + $dir + '"'),'-ini:EditorPerProjectUserSettings:[/Script/ModelContextProtocol.ModelContextProtocolSettings]:bAutoStartServer=False')
if ($DownloadMaster) { $arguments += '-FluxSoftCaptions' }
$process = & "$PSScriptRoot\Invoke-FluxQA.ps1" -Executable $Executable -GameArguments $arguments
if ($process.ExitCode) { throw "$mode exited with $($process.ExitCode)" }
if (!$Film) {
    $views = Get-ChildItem -LiteralPath $dir -Filter 'View??.png'
    if ($views.Count -ne 39 -or (Get-Content -LiteralPath "$dir\Runtime.txt" -Raw).Trim() -ne 'PASS') { throw "Invalid render or runtime test failure in $dir" }
    Write-Host "Verified 39 views and runtime checks in $dir"
    return
}
if ((Get-ChildItem -LiteralPath $dir -Filter 'Film????.jpg').Count -ne 4320) { throw "Incomplete frames in $dir" }
if ($DownloadMaster) {
    & "$PSScriptRoot\MuxFilm.ps1" -Frames $dir -OutputFile "$root\Docs\Model-Y-Juniper.mp4" -FFmpeg $FFmpeg
    return
}
$movie = Join-Path $dir 'Model-Y-Juniper.mp4'
$meta = Join-Path $dir 'Chapters.ffmeta'
& "$PSScriptRoot\Chapters.ps1" -OutputFile $meta
& $FFmpeg -v error -nostdin -framerate 24 -i "$dir\Film%04d.jpg" -i "$root\Content\Flux\Data\Tour.wav" -f ffmetadata -i $meta -map 0:v:0 -map 1:a:0 -map_metadata 2 -map_chapters 2 -c:v libx264 -threads 4 -crf 18 -pix_fmt yuv420p -movflags +faststart -c:a aac -b:a 192k $movie
if ($LASTEXITCODE) { throw "Encoding failed, frames preserved in $dir" }
Write-Host "Movie saved at $movie"
