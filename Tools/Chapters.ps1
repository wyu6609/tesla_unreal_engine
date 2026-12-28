[CmdletBinding()]
param([Parameter(Mandatory=$true)][string]$OutputFile)
$ErrorActionPreference='Stop'
$root=Split-Path $PSScriptRoot -Parent
$scriptFile=Join-Path $root 'Content\Flux\Data\Tour.json'
$chapters=Get-Content -LiteralPath $scriptFile -Raw -Encoding UTF8 | ConvertFrom-Json
if($chapters.Count -ne 10){throw 'Expected ten chapters.'}
$text=@(';FFMETADATA1','title=Inside the 2026 Tesla Model Y Juniper','artist=Flux','language=eng')
for($i=0;$i -lt $chapters.Count;$i++){
    $name=[string]$chapters[$i][0]
    if([string]::IsNullOrWhiteSpace($name) -or $name -match '[\r\n]'){throw "Invalid chapter $i"}
    $name=$name.Replace('\','\\').Replace('=','\=').Replace(';','\;').Replace('#','\#')
    $text+=@('[CHAPTER]','TIMEBASE=1/1000',"START=$($i*18000)","END=$(($i+1)*18000)","title=$name")
}
[IO.File]::WriteAllLines($ExecutionContext.SessionState.Path.GetUnresolvedProviderPathFromPSPath($OutputFile),$text,[Text.UTF8Encoding]::new($false))
