# Windows verification and film export

## Reproduce the checks

Use the same Unreal 5.9 installation for compiling the editor and cooking the game. Use an FFmpeg build with libx264 and AAC encoding. Run from the repository root in PowerShell.

```powershell
npm ci
npm test
.\Tools\Package.ps1 -Configuration Development -NoZip
```

Use the time-stamped Windows directory printed by the packaging command. Replace the value in the first line.

```powershell
$windows = '.\Saved\Packages\<stamp>\Development\Windows'
.\Tools\VerifyPackage.ps1 -WindowsFolder $windows
.\Tools\ArchiveVerified.ps1
$zip = Get-ChildItem (Split-Path $windows -Parent) -Filter 'Model-Y-Juniper-*.zip'
.\Tools\TestArchive.ps1 -Archive $zip.FullName
```

VerifyPackage renders 20 views and runs 34 controller checks. The proof must write PASS, finish cleanly and produce a new runtime log without rendering errors. A failed run leaves the previous launcher selection intact. ArchiveVerified reads that selection and excludes runtime logs, saves and debug symbols. It checks the startup files, game binaries and containers, decompresses each entry and writes a SHA256 checksum beside the ZIP. TestArchive checks the checksum and compares each extracted file with the original before running the same tests in a new directory at 1280 x 720. Use it only with your own local builds.

## Capture the documentary

```powershell
$exe = (Get-Content .\Saved\Packages\Verified.txt -Raw).Trim()
.\Tools\Capture.ps1 -Executable $exe -Film -Width 1920 -Height 1080 -FFmpeg ffmpeg
```

Use the MP4 path printed on completion. Replace the stamp in this example with the film directory from the preceding command.

```powershell
$movie = '.\Saved\Film-<stamp>\Model-Y-Juniper.mp4'
.\Tools\CheckFilm.ps1 -Movie $movie -FFmpeg ffmpeg
```

The export advances the Unreal timeline one frame at a time. It draws each caption into the frame and encodes the same master mix the standalone player reads. FFmpeg writes chapter markers from the ten titles in Tour.json. The checker reads back all ten chapter names and boundaries, decodes video and audio through the last frame, checks the duration and produces Chapters.jpg. Review all 30 samples, especially the battery at 0:21, the gears at 2:03 and the assembled car at 2:57.

## What the tests establish

| Check | Scope |
| --- | --- |
| Node | Geometry indices, normal lengths, published envelope, tire and brake dimensions, drive shaft alignment, lens orientation, signal paths, script and PCM mix, label targets and component guide consistency |
| Unreal | Component search, paging, keyboard input, revealing covers, part isolation, simulated drive and lift, braking to a stop, assembly and disassembly, six scene cues, power direction, pausing, seeking, exit and reset |
| Visual inspection | Body, cutaway, exploded assemblies, subsystem views, callouts, captions, final assembly |
| MP4 | Frame count, runtime, track decoding and chapter metadata |

The Windows proof runs offscreen with sound output disabled. It exercises controller state directly. It cannot confirm audio-device behavior, every mouse interaction, driver compatibility on another PC, physical clearances at every intermediate pose or real-world vehicle performance. The exported soundtrack can be reviewed separately. The checked build is a Development package.

## December 28, 2026 checkpoint

On one Windows machine, the packaged game passed 30 controller checks and captured 18 views at 1600 x 900. A fresh extraction matched all 45 archived files by SHA256. The extracted game repeated the checks at 1280 x 720 and exited cleanly. The first revision exposed the closing shot too late and the front inverter obscured the gear train. The revised shot holds the assembled vehicle for the final three seconds and removes the obstructing inverter from the front motor chapter only.

The second film export predates the interactive part finder and camera close-up revision. It passed the complete decode and chapter checks. The H.264 video has 4,320 frames at 1920 x 1080 and 24 fps, with 48 kHz stereo AAC audio. All 30 caption samples were reviewed. The development workstation has a verified copy at `Saved/Movies/Model-Y-Juniper.mp4`. Captures and Windows archives are excluded from version control.

## Camera signal check, December 28 at 03:09 Eastern

The earlier diagram drew lines over existing names, combined both windshield cameras under one target and used identical labels on opposite sides of the car. [The new map](Cameras.jpg) separates the targets. The [selected pillar](CameraTrace.jpg) shows one route. The [driver attention cue](DriverMonitor.jpg) isolates the inward-facing signal.

Development package `20261228-030352-483` passed 34 runtime checks with 20 captures at 1600 x 900. A fresh ZIP extraction matched all 45 files by SHA256 and repeated the checks at 1280 x 720. In the four reference poses, all ten labels fit. The checks counted nine active routes in the overview, eight during the road explanation, one after selecting a pillar and one inward-facing route for driver attention. Ten Node tests passed, including distinct label keys and left/right placement, and the index matched all 177 assemblies.

The default poses were reviewed on one machine. With extreme orbit or zoom, markers can converge or leave the frame and labels may shift to find space. The map shows teaching cues, not measured sensor coverage or Tesla's signal routing.

The local export `Saved/Movies/Model-Y-Juniper-Vision.mp4` preserves the earlier film alongside it. Video and audio decoded end to end with 4,320 frames at 24 fps, 180 seconds and ten chapter markers. Adjacent source frames 3736 and 3737 show the change from exterior routes to the green attention cue on the same frame as the caption change.
