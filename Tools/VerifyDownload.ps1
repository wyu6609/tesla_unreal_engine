# Exercise both download buttons in a fresh proof folder, never the user's Downloads.
[CmdletBinding()]
param(
    [Parameter(Mandatory=$true)][string]$Executable,
    [ValidateRange(1,16384)][int]$Width=1600,
    [ValidateRange(1,16384)][int]$Height=900,
    [ValidateSet('en','yue-Hant','hi-IN','bn-BD','cmn-Hans')][string]$Locale='en',
    [string]$OutputDirectory
)
$ErrorActionPreference='Stop'
$root=Split-Path $PSScriptRoot -Parent
$exe=(Resolve-Path -LiteralPath $Executable).ProviderPath
$windows=Split-Path $exe -Parent
if ($exe.EndsWith('\Flux\Binaries\Win64\Flux.exe',[StringComparison]::OrdinalIgnoreCase)) {
    $windows=$exe.Substring(0,$exe.Length-'\Flux\Binaries\Win64\Flux.exe'.Length)
}
$movie=Join-Path $windows 'Flux\Docs\Model-Y-Juniper.mp4'
if (!(Test-Path -LiteralPath $movie -PathType Leaf) -or !(Get-Item -LiteralPath $movie).Length) {
    throw "Missing or empty packaged movie $movie"
}
$expected=(Get-FileHash -LiteralPath $movie -Algorithm SHA256).Hash
if (!$OutputDirectory) {
    $OutputDirectory=Join-Path $root ('Saved\Download-'+$Locale+'-'+(Get-Date -Format 'yyyyMMdd-HHmmss-fff'))
}
$dir=(New-Item -ItemType Directory -Path $OutputDirectory).FullName
$flags=@('-windowed','-ForceRes',"-ResX=$Width","-ResY=$Height",'-unattended','-NoLiveCoding','-nop4','-nosplash',
    '-nosound','-RenderOffscreen','-NoScreenMessages','-FluxProof','-FluxMovieCheck',"-FluxLocale=$Locale",
    ('-FluxCaptureDir="'+$dir+'"'))
$process=& "$PSScriptRoot\Invoke-FluxQA.ps1" -Executable $exe -GameArguments $flags
$status=Join-Path $dir 'Download.txt'
if ($process.ExitCode -or !(Test-Path -LiteralPath $status) -or (Get-Content -LiteralPath $status -Raw).Trim() -cne 'PASS') {
    throw "Download proof failed. Inspect $dir"
}
if (@(Get-ChildItem -LiteralPath $dir -File -Force -Filter '*.partial').Count -or
    @(Get-ChildItem -LiteralPath $dir -File -Force -Filter '*.mp4').Count -ne 2) {
    throw "Unexpected number of complete or temporary files in $dir"
}
foreach ($name in 'Model-Y-Juniper.mp4','Model-Y-Juniper (1).mp4') {
    if ((Get-FileHash -LiteralPath (Join-Path $dir $name) -Algorithm SHA256).Hash -cne $expected) {
        throw "$name differs from the packaged movie in $dir"
    }
}
Add-Type -AssemblyName System.Drawing
foreach ($index in 0..3) {
    $file=Join-Path $dir ('Download{0:D2}.png' -f $index)
    $image=[Drawing.Image]::FromFile($file)
    try {
        if ($image.Width -ne $Width -or $image.Height -ne $Height -or $image.RawFormat.Guid -ne [Drawing.Imaging.ImageFormat]::Png.Guid) {
            throw "Unexpected proof image size or format at $file"
        }
    } finally { $image.Dispose() }
}
Write-Output "Verified two complete MP4 copies ($expected) and four $Locale download views in $dir"
