[CmdletBinding()]
param(
    [Parameter(Mandatory=$true)][string]$WindowsFolder,
    [string]$ArchiveDirectory
)
$ErrorActionPreference = 'Stop'
$root=Split-Path $PSScriptRoot -Parent
if (!$ArchiveDirectory) { $ArchiveDirectory=Join-Path $root 'Saved\Packages' }
$folder=(Resolve-Path -LiteralPath $WindowsFolder).Path
$archive=(Resolve-Path -LiteralPath $ArchiveDirectory).Path
if (!$folder.StartsWith($archive.TrimEnd('\')+'\',[StringComparison]::OrdinalIgnoreCase)) {
    throw "Only a package inside the specified archive may be promoted."
}
$exe=Join-Path $folder 'Flux.exe'
$log=Join-Path $folder 'Flux\Saved\Logs\Flux.log'
if (!(Test-Path -LiteralPath $exe -PathType Leaf)) {throw 'Missing packaged executable.'}
$started=[DateTime]::UtcNow
& "$PSScriptRoot\Capture.ps1" -Executable $exe
if (!(Test-Path -LiteralPath $log -PathType Leaf) -or (Get-Item -LiteralPath $log).LastWriteTimeUtc -lt $started) {
    throw 'A fresh Development runtime log is required.'
}
$lines=Get-Content -LiteralPath $log
$errors=@($lines | Where-Object {$_ -match '(: Error:|Fatal error|Failed to create compute pipeline|Flux QA .*FAIL)'})
if ($errors.Count -or !($lines -match 'LogExit: Exiting') -or @($lines -match 'Flux QA .*PASS').Count -lt 38) {
    throw "Runtime log check failed. Review $log"
}
$thePath=Join-Path $archive 'Verified.txt'
[IO.File]::WriteAllText($thePath,$exe,[Text.UTF8Encoding]::new($false))
Write-Output "Verified windowed executable $exe"
