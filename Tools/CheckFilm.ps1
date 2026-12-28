[CmdletBinding()]
param(
    [Parameter(Mandatory=$true)][string]$Movie,
    [string]$FFmpeg='ffmpeg',
    [string]$OutputDirectory
)
$ErrorActionPreference='Stop'
$moviePath=(Resolve-Path -LiteralPath $Movie).Path
$folder=Split-Path $moviePath -Parent
if($OutputDirectory){$folder=[IO.Directory]::CreateDirectory($OutputDirectory).FullName}
$probe=Join-Path $folder 'Decode.log'
$meta=Join-Path $folder 'Readback.ffmeta'
& $FFmpeg -nostdin -y -loglevel error -i $moviePath -f ffmetadata $meta
if($LASTEXITCODE){throw 'Cannot read movie chapters.'}
$expected=Join-Path $folder 'Expected.ffmeta'
& "$PSScriptRoot\Chapters.ps1" -OutputFile $expected
$actualText=(Get-Content -LiteralPath $meta -Raw -Encoding UTF8).Replace("`r","")
$expectedText=(Get-Content -LiteralPath $expected -Raw -Encoding UTF8).Replace("`r","")
$chapterText=$expectedText.Substring($expectedText.IndexOf('[CHAPTER]')).Trim()
if(!$actualText.Trim().EndsWith($chapterText) -or ([regex]::Matches($actualText,'\[CHAPTER\]')).Count -ne 10) {
    throw 'Movie chapter count, name or timing differs from the script.'
}
# Verify both tracks decode end to end, then sample each of the 30 caption beats.
$old=$ErrorActionPreference
try {
    $ErrorActionPreference='Continue'
    & $FFmpeg -nostdin -hide_banner -loglevel error -xerror -i $moviePath -map 0:v:0 -map 0:a:0 -progress $probe -nostats -f null - 2>&1 | Out-Host
    if($LASTEXITCODE -ne 0){ throw 'Audio or video failed to decode.' }
} finally { $ErrorActionPreference=$old }
$progress=Get-Content $probe
$frames=($progress|Where-Object {$_ -like 'frame=*'}|Select-Object -Last 1).Split('=')[1]
$length=($progress|Where-Object {$_ -like 'out_time_us=*'}|Select-Object -Last 1).Split('=')[1]
if([int]$frames -ne 4320 -or [Math]::Abs([double]$length/1000000-180) -gt .075) {
    throw "Unexpected frame count or duration in $moviePath"
}
$sheet=Join-Path $folder 'Chapters.jpg'
& $FFmpeg -y -loglevel error -i $moviePath -an -vf "select='eq(mod(n,144),72)',scale=384:216,tile=3x10:padding=2" -frames:v 1 -q:v 2 $sheet
if($LASTEXITCODE -ne 0){throw 'Unable to generate the visual check.'}
Write-Output "Verified $frames frames plus audio, 10 chapters, 180 seconds. Review $sheet"
