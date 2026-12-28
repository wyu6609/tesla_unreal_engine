[CmdletBinding()]
param([Parameter(Mandatory=$true)][string]$Archive)
$ErrorActionPreference='Stop'
$zip=Get-Item -LiteralPath $Archive
$root=Split-Path $PSScriptRoot -Parent
$checksum=((Get-Content -LiteralPath "$($zip.FullName).sha256" -Raw).Trim() -split '\s+')[0]
if((Get-FileHash -LiteralPath $zip.FullName -Algorithm SHA256).Hash -ne $checksum) {
    throw "Unexpected SHA256 for $zip"
}
# Only smoke test the developer's own verified binaries.
$verified=(Resolve-Path -LiteralPath (Get-Content "$root\Saved\Packages\Verified.txt" -Raw).Trim()).Path
$original=Split-Path $verified -Parent
$application=Join-Path $zip.DirectoryName 'Windows\Flux.exe'
if($application -ne $verified){throw 'The ZIP must be beside the currently verified build.'}
$dest=Join-Path $root ('Saved\Unzip-'+(Get-Date -Format 'yyyyMMdd-HHmmss-fff'))
Add-Type -AssemblyName System.IO.Compression.FileSystem
[IO.Compression.ZipFile]::ExtractToDirectory($zip.FullName,$dest)
$files=Get-ChildItem -LiteralPath $dest -File -Recurse -Force
$expected=Get-ChildItem -LiteralPath $original -Recurse -File | Where-Object {
    $_.FullName.Substring($original.Length) -notmatch '\\Saved\\|\.log$|\.pdb$'
}
if($files.Count -ne $expected.Count){throw 'Archive and original file counts differ'}
foreach($file in $files){
    $suffix=$file.FullName.Substring($dest.Length)
    if(!$suffix.StartsWith('\Windows\',[StringComparison]::OrdinalIgnoreCase)){throw 'Unexpected archive layout'}
    $src=$zip.DirectoryName+$suffix
    if((Get-FileHash -LiteralPath $file.FullName).Hash -ne (Get-FileHash -LiteralPath $src).Hash){
        throw "Extracted file differs from build: $suffix"
    }
}
Write-Output "Matched $($files.Count) extracted files against the verified package."
& "$PSScriptRoot\Capture.ps1" -Executable "$dest\Windows\Flux.exe" -Width 1280 -Height 720
$lines=Get-Content "$dest\Windows\Flux\Saved\Logs\Flux.log"
if(($lines -match ': Error:|Fatal error|Flux QA .*FAIL|Failed to create compute pipeline') -or
   !($lines -match 'LogExit: Exiting') -or @($lines -match 'Flux QA .*PASS').Count -lt 84){
   throw "Runtime check failed for $dest"
}
Write-Output "Passed extracted launch and shutdown checks in $dest"
