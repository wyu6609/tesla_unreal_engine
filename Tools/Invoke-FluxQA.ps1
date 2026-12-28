[CmdletBinding()]
param(
    [Parameter(Mandatory)][string]$Executable,
    [Parameter(Mandatory)][string[]]$GameArguments
)
$ErrorActionPreference = 'Stop'
# Keep editor captures on the installed editor. A packaged run needs both the
# bootstrap and the actual game executable to have stable absolute paths.
if ([IO.Path]::GetFileName($Executable) -ne 'Flux.exe') {
    return Start-Process -FilePath $Executable -ArgumentList $GameArguments -PassThru -WindowStyle Hidden -Wait
}

function Assert-PlainQAPath([string]$Path) {
    if ((Get-Item -LiteralPath $Path -Force).Attributes -band [IO.FileAttributes]::ReparsePoint) {
        throw "Refusing a link or junction in the QA tree: $Path"
    }
}

function Get-QAPayload([string]$Directory, [switch]$AllFiles) {
    foreach ($item in Get-ChildItem -LiteralPath $Directory -Force) {
        if ($item.Attributes -band [IO.FileAttributes]::ReparsePoint) {
            throw "Unexpected link or junction: $($item.FullName)"
        }
        if ($item.PSIsContainer) {
            if ($AllFiles -or $item.Name -notin 'Saved','Logs') {
                Get-QAPayload $item.FullName -AllFiles:$AllFiles
            }
        } elseif ($AllFiles -or $item.Extension -notin '.log','.pdb') {
            $item
        }
    }
}

$inputExe = (Resolve-Path -LiteralPath $Executable).ProviderPath
$child = 'Flux\Binaries\Win64\Flux.exe'
$launch = if ($inputExe.EndsWith('\'+$child,[StringComparison]::OrdinalIgnoreCase)) { $child } else { 'Flux.exe' }
$source = $inputExe.Substring(0,$inputExe.Length - $launch.Length - 1)
Assert-PlainQAPath $source
foreach ($entry in @('Flux.exe',$child)) {
    if (!(Test-Path -LiteralPath (Join-Path $source $entry) -PathType Leaf)) {
        throw "Expected the complete Windows package in $source"
    }
}

$root = (Resolve-Path -LiteralPath (Split-Path $PSScriptRoot -Parent)).ProviderPath
$saved = Join-Path $root 'Saved'
$cache = Join-Path $saved 'LocalQA'
$stage = Join-Path $cache 'Windows'
foreach ($folder in $saved,$cache) {
    [void][IO.Directory]::CreateDirectory($folder)
    Assert-PlainQAPath $folder
}
if (($source+'\').StartsWith($cache+'\',[StringComparison]::OrdinalIgnoreCase) -or
    ($cache+'\').StartsWith($source+'\',[StringComparison]::OrdinalIgnoreCase)) {
    throw 'The package and QA scratch directory must be separate.'
}
$guard = Join-Path $cache 'run.lock'
if (Test-Path -LiteralPath $guard) { Assert-PlainQAPath $guard }
$lock = [IO.File]::Open($guard,'OpenOrCreate','ReadWrite','None')
$owned = $false
try {
    # Atomic create. Never reuse or remove an existing Windows directory.
    [void](New-Item -Path $cache -Name 'Windows' -ItemType Directory -ErrorAction Stop)
    $owned = $true
    foreach ($file in Get-QAPayload $source) {
        $target = Join-Path $stage $file.FullName.Substring($source.Length+1)
        [void][IO.Directory]::CreateDirectory([IO.Path]::GetDirectoryName($target))
        [IO.File]::Copy($file.FullName,$target,$false)
        if ((Get-FileHash -LiteralPath $file.FullName).Hash -ne (Get-FileHash -LiteralPath $target).Hash) {
            throw "Staged file differs from package: $target"
        }
    }

    $process = Start-Process -FilePath (Join-Path $stage $launch) -WorkingDirectory $stage -ArgumentList $GameArguments -PassThru -WindowStyle Hidden -Wait

    # VerifyPackage and TestArchive inspect the original package's fresh log.
    # The stage starts empty, so a previous successful log cannot be replayed.
    [void](Get-QAPayload $stage -AllFiles)
    $report = Join-Path $stage 'Flux\Saved\Logs\Flux.log'
    if (Test-Path -LiteralPath $report -PathType Leaf) {
        $dest = $source
        foreach ($part in 'Flux','Saved','Logs') {
            $dest = Join-Path $dest $part
            [void][IO.Directory]::CreateDirectory($dest)
            Assert-PlainQAPath $dest
        }
        $log = Join-Path $dest 'Flux.log'
        if (Test-Path -LiteralPath $log) {
            Assert-PlainQAPath $log
            $temporary = Join-Path $dest ('Flux-copy-'+[guid]::NewGuid()+'.log')
            [IO.File]::Copy($report,$temporary,$false)
            [IO.File]::Replace($temporary,$log,(Join-Path $dest ('Flux-backup-'+[guid]::NewGuid()+'.log')))
        } else {
            [IO.File]::Copy($report,$log,$false)
        }
    } elseif ($GameArguments -contains '-FluxProof') {
        throw "No fresh log produced by the packaged proof in $stage"
    }
    return $process
} finally {
    try {
        if ($owned) {
            foreach ($folder in $saved,$cache,$stage) { Assert-PlainQAPath $folder }
            $resolved = (Resolve-Path -LiteralPath $stage).ProviderPath
            if ($resolved -ne (Join-Path $root 'Saved\LocalQA\Windows')) {
                throw "Unexpected staging path: $resolved"
            }
            [void](Get-QAPayload $resolved -AllFiles)
            Remove-Item -LiteralPath $resolved -Recurse -Force
        }
    } finally { $lock.Dispose() }
}
