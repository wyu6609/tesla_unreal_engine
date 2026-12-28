# Capture the actual narrated chapter poses, including the return to the viewer.
[CmdletBinding()]
param([Parameter(Mandatory=$true)][string]$Executable,[string]$OutputDirectory)
$ErrorActionPreference='Stop'
$root=Split-Path $PSScriptRoot -Parent
$exe=(Resolve-Path -LiteralPath $Executable).Path
if (!$OutputDirectory) { $OutputDirectory=Join-Path $root ('Saved\Context-'+(Get-Date -Format 'yyyyMMdd-HHmmss-fff')) }
$dir=(New-Item -ItemType Directory -Path $OutputDirectory).FullName
$flags=@('-windowed','-ForceRes','-ResX=1600','-ResY=900','-unattended','-NoLiveCoding','-nop4','-nosplash',
    '-nosound','-RenderOffscreen','-NoScreenMessages','-FluxProof','-FluxContextProof',('-FluxCaptureDir="'+$dir+'"'))
$process=& "$PSScriptRoot\Invoke-FluxQA.ps1" -Executable $exe -GameArguments $flags
$log=Join-Path (Split-Path $exe -Parent) 'Flux\Saved\Logs\Flux.log'
$rows=@(Get-Content -LiteralPath $log | Where-Object {$_ -match 'Flux Context '})
$rows|Set-Content -LiteralPath "$dir\Context.txt" -Encoding utf8
if ($process.ExitCode -or $rows.Count -ne 23 -or @($rows -match ' PASS$').Count -ne 23) {
    throw "Chapter material, visibility or placement regression. Inspect $dir"
}
foreach ($index in 0..22) {
    $suffix='{0:D2}' -f $index
    $file=Join-Path $dir "Context$suffix.png"
    if (!(Test-Path -LiteralPath $file) -or $rows[$index] -notmatch "Flux Context $suffix ") {throw "Missing frame $suffix"}
}
Write-Output "Checked 22 walkthrough poses and full material restoration in $dir"
