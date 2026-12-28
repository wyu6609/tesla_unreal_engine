# Build the offline master from a 1080p FluxFilm capture with -FluxSoftCaptions.
# The app only copies the finished MP4. FFmpeg is a development dependency.
[CmdletBinding(DefaultParameterSetName='Encode')]
param(
    [Parameter(Mandatory=$true,ParameterSetName='Encode')][string]$Frames,
    [Parameter(Mandatory=$true)][string]$OutputFile,
    [Parameter(Mandatory=$true,ParameterSetName='Verify')][switch]$VerifyOnly,
    [string]$FFmpeg='ffmpeg'
)
$ErrorActionPreference='Stop'
$root=Split-Path $PSScriptRoot -Parent
$data=Join-Path $root 'Content\Flux\Data'
$target=$ExecutionContext.SessionState.Path.GetUnresolvedProviderPathFromPSPath($OutputFile)
if([IO.Path]::GetExtension($target) -ne '.mp4'){throw 'Specify an MP4 destination.'}
if(!(Get-Command $FFmpeg -CommandType Application -ErrorAction SilentlyContinue)){throw 'Pass -FFmpeg with the encoder path.'}
$id=[Guid]::NewGuid().ToString('N')
$work=Join-Path $root "Saved\FilmCheck-$id"
[void][IO.Directory]::CreateDirectory($work)
Write-Host "Film verification output $work"
$chapters=Join-Path $work 'Chapters.ffmeta'
& "$PSScriptRoot\Chapters.ps1" -OutputFile $chapters

# Keep the menu order in FluxLanguages.h. The two Chinese scripts differ.
$tracks=@(
    @{Stem='Tour';       Audio='eng'; Text='eng'; Name='English';              Subtitle='English'}
    @{Stem='Tour.zh';    Audio='yue'; Text='zho'; Name='Cantonese';            Subtitle='Traditional Chinese (Cantonese)'}
    @{Stem='Tour.hi';    Audio='hin'; Text='hin'; Name='Hindi (India)';         Subtitle='Hindi (India)'}
    @{Stem='Tour.bn-BD'; Audio='ben'; Text='ben'; Name='Bangla (Bangladesh)';   Subtitle='Bangla (Bangladesh)'}
    @{Stem='Tour.cmn';   Audio='cmn'; Text='zho'; Name='Mandarin';             Subtitle='Simplified Chinese (Mandarin)'}
)
# Match the actual chapter clock in Car.cpp and CueIndex in Flux.h.
$offsets=0,5800,11700,18000
function Format-CueTime([int]$milliseconds) {
    [TimeSpan]::FromMilliseconds($milliseconds).ToString('hh\:mm\:ss\,fff')
}
$inputs=@()
$audio=@()
$subtitles=@()
$tags=@()
$readback=@()
for($i=0;$i -lt $tracks.Count;$i++){
    $track=$tracks[$i]
    $stem=$track.Stem
    $scriptData=Get-Content -LiteralPath "$data\$stem.json" -Raw -Encoding UTF8 | ConvertFrom-Json
    if($scriptData.Count -ne 10){throw "Invalid script $stem"}
    $lines=for($c=0;$c -lt 10;$c++){
        if($scriptData[$c].Count -ne 4){throw "Invalid chapter $c in $stem"}
        for($k=0;$k -lt 3;$k++){
            $line=[string]$scriptData[$c][$k+1]
            if([string]::IsNullOrWhiteSpace($line)){throw "Blank caption in $stem"}
            $from=Format-CueTime (18000*$c+$offsets[$k])
            $to=Format-CueTime (18000*$c+$offsets[$k+1])
            [string](3*$c+$k+1)
            "$from --> $to"
            $line
            ''
        }
    }
    [IO.File]::WriteAllLines("$work\$stem.srt",[string[]]$lines,[Text.UTF8Encoding]::new($false))
    $inputs+='-i',"$data\$stem.wav",'-i',"$work\$stem.srt"
    $audio+='-map',"$($i*2+2):a:0"
    $subtitles+='-map',"$($i*2+3):s:0"
    $default=if($i -eq 0){'default'}else{'0'}
    $tags+="-metadata:s:a:$i","language=$($track.Audio)","-metadata:s:a:$i","handler_name=$($track.Name)"
    $tags+="-metadata:s:s:$i","language=$($track.Text)","-metadata:s:s:$i","handler_name=$($track.Subtitle)"
    $tags+="-disposition:a:$i",$default,"-disposition:s:$i",$default
    $readback+='-map',"0:s:$i",'-c:s','srt',"$work\$stem-decoded.srt"
}
$movie=$target
if(!$VerifyOnly){
    $dir=(Resolve-Path -LiteralPath $Frames).Path
    $images=@(Get-ChildItem -LiteralPath $dir -File -Filter 'Film????.jpg' | Sort-Object Name)
    if($images.Count -ne 4320){throw "Expected 4320 images in $dir"}
    for($i=0;$i -lt 4320;$i++){
        if($images[$i].Name -cne ('Film{0:D4}.jpg' -f $i) -or $images[$i].Length -lt 2048){throw "Missing or incomplete frame $i"}
    }
    [void][IO.Directory]::CreateDirectory((Split-Path $target -Parent))
    $movie="$target.$id.partial.mp4"
    $source=@('-nostdin','-hide_banner','-loglevel','error','-xerror','-threads','3','-framerate','24','-start_number','0','-i',"$dir\Film%04d.jpg")
    # Budget ~90 MB for 180 seconds at 3200 kb/s plus five stereo AAC tracks.
    # Match the two passes and add a random-access point at each chapter.
    # UE screenshots are full-range JPEG. Convert to limited-range HD video
    # before tagging the matrix so that players agree about the black level.
    $video=@('-filter_threads','3','-vf','scale=in_range=full:out_range=limited:in_color_matrix=bt601:out_color_matrix=bt709',
             '-color_range','tv','-colorspace','bt709','-color_primaries','bt709','-color_trc','bt709',
             '-c:v','libx264','-threads:v','8','-preset','medium','-b:v','3200k','-maxrate','6400k','-bufsize','9600k',
             '-pix_fmt','yuv420p','-force_key_frames','expr:gte(t,n_forced*18)','-passlogfile',"$work\Rate")
    Write-Host 'Analyzing 4320 frames (pass 1/2)'
    & $FFmpeg @source -map 0:v:0 @video -pass 1 -f null -
    if($LASTEXITCODE){throw 'Video analysis failed.'}
    Write-Host 'Encoding 1080p video, five stereo mixes and five selectable captions (pass 2/2)'
    # Leave half a dB of encoding headroom for the English mix. Translated
    # mixes already have headroom. Keep the in-app WAV files untouched.
    & $FFmpeg @source -f ffmetadata -i $chapters @inputs -map 0:v:0 @audio @subtitles -map_metadata 1 -map_chapters 1 @video -pass 2 -c:a aac -b:a 160k -filter:a:0 volume=-0.5dB -c:s mov_text @tags -movflags +faststart $movie
    if($LASTEXITCODE){throw 'Video encoding failed.'}
}
if((Get-Item -LiteralPath $movie).Length -ge 98000000){throw 'MP4 exceeds the repository movie budget.'}
& "$PSScriptRoot\CheckFilm.ps1" -Movie $movie -FFmpeg $FFmpeg -OutputDirectory $work

# FFmpeg alone can check stream metadata, decode all five audio streams and
# round-trip each subtitle cue. No ffprobe dependency on the build machine.
$previous=$ErrorActionPreference
try {
    $ErrorActionPreference='Continue'
    $log=& $FFmpeg -nostdin -hide_banner -nostats -xerror -i $movie -map 0:a -f null - @readback 2>&1 | ForEach-Object { $_.ToString() }
    if($LASTEXITCODE){throw "Could not decode the five audio and subtitle tracks. $($log | Select-Object -Last 4)"}
} finally { $ErrorActionPreference=$previous }
$log | Set-Content -LiteralPath "$work\Streams.txt" -Encoding UTF8
$info=(($log -join "`n") -split 'Stream mapping:',2)[0]
$voices=[regex]::Matches($info,'\(([a-z]{3})\): Audio: aac[^\r\n]+')
$texts=[regex]::Matches($info,'\(([a-z]{3})\): Subtitle: mov_text[^\r\n]+')
if($voices.Count -ne 5 -or $texts.Count -ne 5 -or $info -notmatch 'Video: h264[^\r\n]*1920x1080[^\r\n]*24 fps'){
    throw "Unexpected stream layout. See $work\Streams.txt"
}
for($i=0;$i -lt $tracks.Count;$i++){
    $track=$tracks[$i]
    $stem=$track.Stem
    if($voices[$i].Groups[1].Value -ne $track.Audio -or $voices[$i].Value -notmatch '48000 Hz, stereo' -or
       $texts[$i].Groups[1].Value -ne $track.Text -or $texts[$i].Value.Contains('(default)') -ne ($i -eq 0) -or
       $voices[$i].Value.Contains('(default)') -ne ($i -eq 0)){throw "Unexpected language or disposition for $stem"}
    $expected=[IO.File]::ReadAllText("$work\$stem.srt").Replace("`r",'').Trim()
    $actual=[IO.File]::ReadAllText("$work\$stem-decoded.srt").Replace("`r",'').Trim()
    if($expected -cne $actual){throw "Caption text or timing mismatch for $stem"}
}
if(!$VerifyOnly){
    # Publish in the same directory only after a complete decode succeeds.
    if([IO.File]::Exists($target)){[IO.File]::Replace($movie,$target,[NullString]::Value)}
    else{[IO.File]::Move($movie,$target)}
}
Write-Host "Verified 5 audio tracks and 150 subtitle cues in $target"
