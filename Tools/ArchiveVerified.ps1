[CmdletBinding()]
param()
# Build a portable local copy from the exact package accepted by VerifyPackage.ps1.
$ErrorActionPreference='Stop'
$root=Split-Path $PSScriptRoot -Parent
$base=(Resolve-Path (Join-Path $root 'Saved\Packages')).Path
$exe=(Resolve-Path -LiteralPath (Get-Content "$base\Verified.txt" -Raw).Trim()).Path
$folder=Split-Path $exe -Parent
if(!$folder.StartsWith($base+'\',[StringComparison]::OrdinalIgnoreCase) -or $exe -notlike '*\Development\Windows\Flux.exe'){
    throw 'Expected the verified local Win64 Development build.'
}
$archive=Split-Path $folder -Parent
$stamp=Split-Path (Split-Path $archive -Parent) -Leaf
$zip=Join-Path $archive "Model-Y-Juniper-$stamp.zip"
if(Test-Path $zip){throw "Archive already exists at $zip"}
Add-Type -AssemblyName System.IO.Compression
Add-Type -AssemblyName System.IO.Compression.FileSystem
$source=Get-ChildItem -LiteralPath $folder -Recurse -File | Where-Object {
    $_.FullName -notmatch '\\Saved\\(?:Logs|Config|Crashes|SaveGames|Screenshots|PersistentDownloadDir)\\' -and
    $_.FullName.Substring($folder.Length) -notmatch '\\Saved\\|\.log$|\.pdb$'
}
$stream=[IO.Compression.ZipFile]::Open($zip,[IO.Compression.ZipArchiveMode]::Create)
try {
    foreach($file in $source){
        $name='Windows/'+$file.FullName.Substring($folder.Length+1).Replace('\','/')
        [void][IO.Compression.ZipFileExtensions]::CreateEntryFromFile($stream,$file.FullName,$name,[IO.Compression.CompressionLevel]::Fastest)
    }
}finally{$stream.Dispose()}
$reader=[IO.Compression.ZipFile]::OpenRead($zip)
try{
    if($reader.Entries.Count -ne $source.Count){throw 'Incomplete archive'}
    foreach($name in @('Windows/Flux.exe','Windows/Flux/Binaries/Win64/Flux.exe','Windows/Windowed.cmd','Windows/Windows.md','Windows/Flux/Docs/Model-Y-Juniper.mp4','Windows/Engine/Extras/Redist/en-us/vc_redist.x64.exe')){
        if(!$reader.GetEntry($name)){throw "Missing $name"}
    }
    foreach($ext in @('pak','utoc','ucas')){
        if(!($reader.Entries.FullName -like "Windows/Flux/Content/Paks/*.$ext")){throw "Missing .$ext"}
    }
    foreach($entry in $reader.Entries){
        $data=$entry.Open()
        try{$data.CopyTo([IO.Stream]::Null)}finally{$data.Dispose()}
    }
}finally{$reader.Dispose()}
$hash=(Get-FileHash -LiteralPath $zip -Algorithm SHA256).Hash
"$hash  $([IO.Path]::GetFileName($zip))" | Set-Content -LiteralPath "$zip.sha256" -Encoding ASCII
Write-Host "Verified $($source.Count) entries in $zip"
Write-Host "SHA256 $hash"
