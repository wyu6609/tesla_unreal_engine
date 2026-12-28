[CmdletBinding()]
param([string]$Executable,[string]$InspectDirectory)
$ErrorActionPreference='Stop'
$root=Split-Path $PSScriptRoot -Parent
if (!$InspectDirectory) {
    if (!$Executable) { $Executable=(Get-Content "$root\Saved\Packages\Verified.txt" -Raw).Trim() }
    $InspectDirectory=Join-Path $root ('Saved\Finish-'+(Get-Date -Format 'yyyyMMdd-HHmmss-fff'))
    [void][IO.Directory]::CreateDirectory($InspectDirectory)
    $flags=@('-windowed','-ForceRes','-ResX=1600','-ResY=900','-unattended','-NoLiveCoding','-nop4','-nosplash','-nosound','-RenderOffscreen','-NoScreenMessages','-FluxProof','-FluxPaintProof',('-FluxCaptureDir="'+$InspectDirectory+'"'))
    $app=& "$PSScriptRoot\Invoke-FluxQA.ps1" -Executable $Executable -GameArguments $flags
    if ($app.ExitCode) {throw "Paint inspection failed ($($app.ExitCode))"}
}
Add-Type -AssemblyName System.Drawing
# Inspect uncompressed pixels well inside the shut lines. Registered regions
# contain no handles, lettering, trim or reflected softbox edges. A dark pixel
# relative to its four neighbours is a diagnostic for the former speckling.
function Test-Patch($img,$x,$y,$w,$h) {
    $count=0
    for ($i=$x;$i -lt $x+$w;$i++) {
        for ($j=$y;$j -lt $y+$h;$j++) {
            $g=[int]$img.GetPixel($i,$j).G
            $sum=[int]$img.GetPixel(($i-2),$j).G + [int]$img.GetPixel(($i+2),$j).G +
                 [int]$img.GetPixel($i,($j-2)).G + [int]$img.GetPixel($i,($j+2)).G
            if ($sum-4*$g -gt 4*13) { $count++ }
        }
    }
    return $count
}
$failed=$false
foreach($group in 'Panel','Orbit') {
    $limit=if($group -eq 'Panel'){10}else{24}
    for ($index=0;$index -lt $limit;$index++) {
        $name=$group+$index.ToString('00')+'.png'
        $img=[Drawing.Bitmap]::FromFile((Join-Path $InspectDirectory $name))
        try {
            if($img.Width -ne 1600 -or $img.Height -ne 900) {throw "Unexpected resolution $name"}
            if($name -eq 'Panel00.png' -or $name -eq 'Panel04.png'){
                $rear=if($index -eq 0){830}else{1037}
                $front=if($index -eq 0){1050}else{807}
                $r=Test-Patch $img $rear 448 85 92
                $f=Test-Patch $img $front 454 85 92
                Write-Output "$name dark outliers in rear $r and front $f"
                if($r -gt 25 -or $f -gt 25){$failed=$true}
            }
        }finally{$img.Dispose()}
    }
}
if($failed){throw 'Inspect the painted doors for isolated noise.'}
Write-Output "Verified 10 fixed views and 24 orbit samples in $InspectDirectory"