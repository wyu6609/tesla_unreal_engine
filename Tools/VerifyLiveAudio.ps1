[CmdletBinding()]
param([Parameter(Mandatory=$true)][string]$Executable)
$ErrorActionPreference='Stop'
$root=Split-Path $PSScriptRoot -Parent
$exe=(Resolve-Path -LiteralPath $Executable).Path
$dir=Join-Path $root ('Saved\AudioProof-'+(Get-Date -Format 'yyyyMMdd-HHmmss-fff'))
[void][IO.Directory]::CreateDirectory($dir)
# Do not use -NoSound, -RenderOffscreen, -FluxProof or -FluxFilm.
# This test briefly plays narration through the live Windows audio device.
$args=@('-windowed','-ForceRes','-ResX=1280','-ResY=720','-unattended','-nosplash','-FluxAudioCheck',('-FluxCaptureDir="'+$dir+'"'))
$process=Start-Process -FilePath $exe -ArgumentList $args -PassThru -WindowStyle Hidden -Wait
if($process.ExitCode -ne 0 -or !(Test-Path "$dir\AudioRuntime.txt") -or (Get-Content "$dir\AudioRuntime.txt" -Raw).Trim() -ne 'PASS'){
  throw "Live audio verification failed; see $dir and the package log."
}
Write-Output "Verified live Windows audio, all five languages and zoom/pause behavior in $dir"
