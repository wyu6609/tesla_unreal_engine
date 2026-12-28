# Windows verification and film export

## Offline MP4

Run these commands from the repository root. For a new master use an Unreal build containing the latest walkthrough. The capture takes the scripted camera path from frame zero with English component labels. It suppresses the caption panel and playback controls. The original single-language `-Film` workflow below still draws captions into the picture.

```powershell
# Rebuild only when the animation, audio or captions change.
.\Tools\Capture.ps1 -Executable $exe -DownloadMaster -FFmpeg ffmpeg
# To reuse all 4,320 clean JPEGs after an interrupted encode
.\Tools\MuxFilm.ps1 -Frames $frames -OutputFile .\Docs\Model-Y-Juniper.mp4 -FFmpeg ffmpeg
# Validate the checked-in master without re-encoding
.\Tools\MuxFilm.ps1 -OutputFile .\Docs\Model-Y-Juniper.mp4 -VerifyOnly -FFmpeg ffmpeg
```

Use one of the first two commands to generate the master. The encoder writes a temporary file, checks the full decode, duration, chapter names, five audio tracks and all 150 timed subtitle cues, then publishes the verified movie. Review the sample sheet in the printed film check directory. Verify that the glass context is present and that no burned caption overlaps the selectable subtitles.

Package after updating the master. The Windows build carries a loose film in `Flux\Docs` and needs no local encoder. Run the checks below with the new package path. They use fresh QA directories and leave Windows Downloads untouched.

```powershell
.\Tools\VerifyDownload.ps1 -Executable $exe
.\Tools\VerifyDownload.ps1 -Executable $exe -Locale hi-IN -Width 1280 -Height 720
```

Check the four screenshots for each language. The proof exercises both buttons, a duplicate click during a save, the completed notice, and a tour paused at 63 seconds with the AC badge visible. Both copies must have the same SHA-256 as the packaged master, and the second must use the numbered filename.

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

VerifyPackage renders 39 views and runs at least 96 runtime checks. The proof must write PASS, finish cleanly and produce a new runtime log without rendering errors. A failed run leaves the previous launcher selection intact. ArchiveVerified reads that selection and excludes runtime logs, saves and debug symbols. It checks the startup files, game binaries and containers, decompresses each entry and writes a SHA256 checksum beside the ZIP. TestArchive checks the checksum and compares each extracted file with the original before running the same tests in a new directory at 1280 x 720. Use it only with your own local builds.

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

## Thermal system check, December 28 at 03:22 Eastern

[Compare the two packaged captures](Energy.md#follow-the-coolant-lines). The original filter hid the drive and computer ports. Showing only the casings still left an unsupported mounting point. The revised view includes both inverters and covers, both cases, the computer and housing, and the battery tray. The film keeps those connections assembled through the heat chapter.

The first test attempted manual explosion with the tour still active. It failed and the launcher kept the prior build. The revised test exits the tour before checking manual explosion, then samples the assembled chapter at 72, 78, 84 and 89.9 seconds. All 11 Node tests passed. Package `20261228-031844-995` passed all 38 runtime checks with 21 views at 1600 x 900 and again at 1280 x 720 after extraction. The ZIP contained 45 files matching the build by SHA256. Both launches exited cleanly. Unreal logged a CSV profiler tool registration warning. These checks do not measure frame rate.

The matching local film is `Saved/Movies/Model-Y-Juniper-Thermal.mp4`. Audio and video decoded through 180 seconds, with 4,320 frames and ten chapter markers. The visual review covered the coolant pump at 1:21, the valve at 1:27, the driver monitor at 2:35.7 and the fully assembled closing shot. The heat pump partially obscures the battery pump from above. Valve states and the simplified hose routing remain illustrative.

Launch the verified windowed build with `Run.cmd` from the project root. Its archive is `Saved/Packages/20261228-031844-995/Development/Model-Y-Juniper-20261228-031844-995.zip`. SHA256 `F04F737A1BE326F5F3EA14AE7CEC35D735754E25C91C48FA0C42C73D5C0D3548`. Earlier builds and films remain separate.

## Charging comparison, December 28, 2026

The previous arrows ended at the bay in both shots. [Home AC and Fast DC](Energy.md#compare-charging-paths) now trace the selected branch to the cell sample. Reviewed the interactive comparison and the narrated shots at 1:03 and 1:09. Dashed paths illustrate energy transfer. They cannot establish cable geometry, charge rates or actual switch timing.

Package `20261228-040638-389` passed 11 Node checks and 46 Unreal checks with 24 captures at 1600 x 900. All 45 files matched after extracting the ZIP. The extracted app passed the same suite at 1280 x 720 and exited cleanly. The tests cover the mode actions, backward seeking, reassembly and reset. They do not exercise physical mouse or keyboard hardware.

## Brake cutaway, December 28, 2026

The 2:21 pointer used to land on a wheel cover. [The new capture](BrakeCue.jpg) shows the left rear caliper. B in Cutaway reveals the four brakes without moving them. The staged brake example uses the same playback cue for the readout, wheel visibility and caption. Seeking back to the recovery example restores the wheels. This is a teaching cutaway. The animated discs use the existing reduced playback speed. There is no measured friction or recovery split.

Package `20261228-041234-734` passed 12 Node tests including the disc and caliper geometry check, and 51 Unreal checks with 26 captures at 1600 x 900. All 45 files matched after extraction and the full runtime suite passed at 1280 x 720. Both launches exited cleanly. The CSV profiler registration warning remains. No frame rate claim is implied.

Use `Run.cmd` for the verified windowed build. The ZIP is `Saved/Packages/20261228-041234-734/Development/Model-Y-Juniper-20261228-041234-734.zip`. SHA256 `7EBC3C29AA3A3A822EDCC91D42CB2E0AC405CD0D1C4B4F916AA6E37A6801B1A7`.

The local export `Saved/Movies/Model-Y-Juniper-Charging-Brakes.mp4` includes both comparisons. The 1920 x 1080, 24 fps movie passed end-to-end decoding of 4,320 frames plus audio and the ten chapter checks over 180 seconds. Reviewed 30 caption samples and checked the change from regeneration to combined braking on adjacent frames 3304 and 3305. The earlier thermal film remains available.

## Interactive drive units, December 28, 2026

At 76% separation, the motor views hid the second pinion and made the path between shafts hard to follow. Press **D** to [compare three shafts](Energy.md#follow-the-gear-train) in either drive unit. Reviewed the normal motor views and the two new views, one running and one at rest. The cards identify the shafts even when one gear obscures another. The stage ratios and RPM are teaching estimates. The documentary and existing MP4 are unchanged.

Build `20261228-045954-068` passed 12 Node tests and 64 runtime checks, with 28 captures at 1600 x 900. The extracted build matched all 45 files and passed the same checks at 1280 x 720. Both runs exited normally. The CSV profiler warning persists. Tests exercise the selection actions, visibility, mesh rotations and speed calculations, without physical keyboard or mouse input.

Local ZIP `Saved/Packages/20261228-045954-068/Development/Model-Y-Juniper-20261228-045954-068.zip`. SHA256 `F63E7DE3D1B10090082124B9818754FFF1858067C4408A681921B5A39CC31252`.

## Keep selected signals visible, December 28, 2026

The [pillar view](CameraTrace.jpg) previously lost the tail of the silhouette behind the part card. A first correction still allowed names to cover the [liftgate signal](LiftgateTrace.jpg). The camera now reserves panel space and the labels avoid the selected signal. Show system returns to the map angle from before lens inspection. Reviewed the pillar and liftgate views as well as rear motor selection and the cabin lens.

Use `Run.cmd` for verified package `20261228-051025-854`. All 12 Node tests passed. Each Windows run passed 68 runtime checks, produced 29 captures and exited cleanly. The package ran at 1600 x 900 and the extracted copy at 1280 x 720. All 45 files matched. The new checks cover label and route clearance, both selected camera examples and restoring a custom viewing angle. They do not cover every manual orbit or zoom, physical input or frame rate. The CSV profiler registration warning remains.

Local ZIP `Saved/Packages/20261228-051025-854/Development/Model-Y-Juniper-20261228-051025-854.zip`. SHA256 `FD365227511B08226361C16FD9C890C7B4111E62BE02C7D540A00DD7819CDD23`. The prior gear build is retained.

## Steering and suspension, December 28, 2026

The steering wheel was missing from interactive Chassis because it belongs to the cabin. The exported sleeve already met the column after the cabin height adjustment. No geometry moved. Reviewed the full chassis and the [steering and suspension close-ups](Axles.md#trace-the-steering-and-compare-corners). The labels follow the illustrated assemblies. Automatic checks cover both steering arms, isolation, explosion, reset and entering the film.

Package `20261228-060756-879` passed 13 Node tests and 76 runtime checks with 32 captures at 1600 x 900. All 45 files matched after extraction and the same Unreal suite passed at 1280 x 720. Both processes exited normally. ZIP SHA256 `F002B9899D920DA64AE971DED1BA886C269AF373BBBF5251BAED15007A2195FB`. The existing CSV profiler registration warning remains. These checks do not verify physical input, measured steering kinematics or actual suspension travel.

## Lift-off comparison, December 28, 2026

Previously, lifting off in Cutaway always lit the battery return path. [The new comparison](Energy.md#compare-lift-off-braking) demonstrates friction alone when battery recovery is unavailable. Reviewed the drive, recovery, friction and combined views. The runtime checks compare lift deceleration with and without recovery, test discharge, turn off return trails during friction-only braking and prevent energy traces across separated components. Amber rings are qualitative indicators. There is no battery temperature, state of charge or brake force model.

Use `Run.cmd` for the local windowed viewer. Package `20261228-061429-968` passed 13 Node tests and 84 Unreal checks with 35 captures at 1600 x 900. All 45 files matched after extraction and all runtime checks passed again at 1280 x 720. Both launches exited cleanly. The existing CSV profiler warning remains. No physical input, audio playback or performance benchmark was tested in these offscreen runs. The narrated MP4 is unchanged.

Local archive `Saved/Packages/20261228-061429-968/Development/Model-Y-Juniper-20261228-061429-968.zip`. SHA256 `8D2A4D13BCC56ED6766704378BCFF40C2476B7092B29BE1C66108E892C86C450`. The steering package remains available.

## Chapter navigation and final Windows check, December 28, 2026

The original timeline offered only a scrubber and adjacent chapters. Press **K** during the walkthrough to open the [ten chapter choices](Chapters.jpg). The chapter list uses the same cue data as the captions. The tests check all ten hit targets, a jump from playback, jumps while manually paused, cancel, invalid targets and exit.

Double-click `Run.cmd` in the checkout. The verified executable is `Saved/Packages/20261228-070244-668/Development/Windows/Flux.exe`. For a portable copy, extract `Saved/Packages/20261228-070244-668/Development/Model-Y-Juniper-20261228-070244-668.zip` in full and run `Windows/Windowed.cmd`. Archive SHA256 `087D759A5600717A0A81672A2582612605E4EDF74C1C6F68F7E1AE9F680E6947`. Previous build `20261228-061429-968` is retained.

- 13 Node checks passed and the component index matched 177 assemblies.
- 92 runtime checks and 36 captures passed on each of three launches. The packaged executable and project launcher ran at 1600 x 900. The extracted executable ran at 1280 x 720. All 45 files matched and all three launches exited cleanly. Reviewed both chapter layouts and the timeline.
- The existing `Saved/Movies/Model-Y-Juniper-Charging-Brakes.mp4` decoded through 4,320 frames and audio over 180 seconds. The ten chapter names and times matched the script. Reviewed the 30 sampled frames. The new controls are exclusive to the interactive viewer.
- The first header tool attempt failed inside an engine plugin. An unchanged retry compiled and packaged successfully. The CSV profiler registration warning remains. Offscreen testing does not verify physical inputs, audible playback, performance on other PCs or production vehicle accuracy.


## Body-in-white, interface and opening narration, December 28, 2026

- Added 24 original structural assemblies (201 total), a separate body frame mode, formed wheelhouses, roof and pillar reinforcements, dash beam and floor. Expanded the electric steering column detail. The RWD and Model 3 reference images identify assembly layers only; the modeled target remains Premium AWD. See [Structure](Structure.md).
- Reviewed final full vehicle, power cutaway, lower chassis, steering, assembled and exploded body frame, component finder and chapter menu at 1600 x 900. The interface uses an original charcoal navigation system with neutral active controls. The grid remains available, but is off by default. Full vehicle hides the illustrative shell at low separation to avoid exterior clipping.
- The opening narration was intentionally absent in the earlier mix; the first chapter carried music only. Added English narration for the three opening captions, with the subsequent PCM samples preserved exactly from 18 seconds onward. The visual timeline remains 180 seconds. The opening cue energy check guards against weak audio buffers; it is not a speech recognizer. An audio-enabled Windows launch logged the active WASAPI device and FLUX tour mix started (en, frame 0, 180.00 seconds remaining). The actual speaker output and subjective voice quality were not independently auditioned.
- 15 Node tests passed. The packaged build passed 96 Unreal runtime checks and 39 rendered views twice at 1600 x 900. The ZIP matched all 45 extracted files, and the extracted viewer passed the same suite at 1280 x 720. All offscreen runs exited normally. One earlier header-tool attempt crashed; the retry compiled and packaged successfully.
- Verified executable: Saved/Packages/20261228-103456-028/Development/Windows/Flux.exe. Portable ZIP: Saved/Packages/20261228-103456-028/Development/Model-Y-Juniper-20261228-103456-028.zip. SHA256 18BD6573E6427286FE4A6A28D3AAB8BA1A63F90AF8D7B57AD9BC7496CDECF70B. The previous package is retained.
- Existing exported MP4 and GIF predate these refinements; their audio and appearance are not evidence of the current viewer. The new viewer is not dimensioned factory CAD or service data. Exact stamping, production variant, part count, collision clearance, manual input and lower-end performance remain unverified. No public release.

## Five languages and live audio fix, December 28, 2026

- English, Cantonese (yue-Hant), Hindi (hi-IN), Bengali (bn-BD) and Mandarin (cmn-Hans) use the existing 180-second timeline and 30 caption windows per track. Narration, captions, chapter titles, labels, controls and 201 part cards are localized. Press M or use the language selector; language persists. Bengali and Hindi use the supplied open-license shaping fonts. English narration/music is unchanged; the new generated narrations are voice-only, using the previously selected RAV4 voices. Each translated track is 180 seconds, stereo 48 kHz PCM16. Cue-window signal tests verify energy, not pronunciation or exact translated word alignment. Native-speaker and IME testing remain outstanding.
- Mouse wheel zoom does not stall the tour clock or pause the stream. Explicit pause, drag-to-inspect and chapter picker keep their prior semantics.
- Baseline multilingual package 20261228-111856-539: passed 101 Unreal QA checks and 39 captures; archived 45 entries. SHA256 38CAEE38B6134ED39E63E604B6534D9E4CAF40D2487ACD71E53742B3E2711301. Source pushed as e8d8c1f.
- New `Tools/VerifyLiveAudio.ps1` exercises the packaged application using the default Windows audio device (not the silent offscreen renderer). The source build passed all live language changes, the same-stream zoom checks for each language, paused switching, and resume. This checks procedural audio-component playback state, not acoustic output or native-speaker review.

## Juniper engineering reference refinement, December 28, 2026

Reviewed root AGENTS.md, the local Juniper pack's seven dimensional plates and relevant body, pack, rear casting, suspension and cabin sources. See [40 checks and caveats](StructuralAudit.md), [before/after structure](AuditStructure.jpg) and [interfaces](AuditInterfaces.jpg). The full reference pack is intentionally kept outside Git and the package.

- 40 OEM fixture spans were audited. Nine modeled schematic collar spans were constrained and independently measured from the exported mesh, all within the stated reference ranges. 31 remain unverified: missing actual matched fixture-hole centers. No factory CAD or complete measured XYZ coordinates are available. These are not a service tolerance validation.
- 25 Node tests, including 9 exported annulus-center measurements, passed. All 201 assembly IDs, system classifications, original explosion displacement vectors, motion tags, optical directions and signal paths matched baseline e8d8c1f exactly. All 180-second timeline, audio, caption and UI assets stay intact.
- Post-refinement editor proof 20261228-112735-434 produced 39 views and passed the runtime suite. Six matching before/after pairs were reviewed visually, including assembled and exploded body, chassis, battery, cabin and rear suspension. The new roof boundary and open cast bays are visible. Local structural details remain illustrative; full production clearances, suspension kinematics, and native-speaker audio have not been independently verified.

### Final packaged engineering pass
- Verified launcher: Saved/Packages/20261228-113339-497/Development/Windows/Flux.exe (Run.cmd points here).
- Portable archive: Saved/Packages/20261228-113339-497/Development/Model-Y-Juniper-20261228-113339-497.zip; SHA256 1F66308E63FF93571A378C04C39C929FDE00B92A4C8C99B392DBA2DB053CFE4D. Archive verification read all 45 entries.
- Final packaged app passed 101 Unreal checks and 39 views at 1600 x 900 (Saved/Proof-20261228-113711-145). Audio-enabled test passed 24 checks at 1280 x 720 (Saved/AudioProof-20261228-113640-232). Each language opened its own PCM stream; wheel-zoom retained the active stream, switching kept time, pause stayed paused and resume worked. The tests check the live audio component rather than recording hardware output.
- Updated both comparison sheets with the exact final package captures. The 40 audit ID/range pairs match the local reference CSV. No production CAD validation or new MP4 export was performed.
## Phase 2A | Local glass fit and assembly interfaces, December 28, 2026

- Read the updated local reference archive, Phase 2 section plates and service photographs. See [Phase 2 fit audit](Phase2.md) and [before/after views](../Web/Phase2Review.jpg).
- 30 Node checks passed. E014 gap/flush 3.309/-0.969 mm; E013 both sides 6.246/+3.401 mm; E328 6.300/-0.014 mm. 201 assembly identifiers, order, metadata, exploded offsets, motion and optical paths match the previous verified source. The 9 prior structural collar measurements remain in range; the other 31 are unverified.
- Win64 Development package 20261228-115157-740, 101 runtime checks and all 39 views at 1600 x 900, zero reported failures. Reviewed front, rear, exploded, interior and pack comparisons with the prior package. At the default angles the subtle seam differences do not visibly disrupt the overall silhouette. An underside-specific render is still a future check; the four ski fasteners were checked in the exported mesh.
- Verified ZIP Model-Y-Juniper-20261228-115157-740.zip, 45 entries, SHA256 5A2DF8123AEF01E809439B7A89269811EF9E882FF1B7B93A75CFB72A2EC8C67F. All 45 freshly extracted files matched their originals by hash and re-ran 39 views and the runtime suite at 1280 x 720. Run.cmd points to the newly verified package; prior packages are retained.
- No physical input, audio-device playback, new film render, full surface tolerance map or factory XYZ validation was performed in this pass. The public documentation is a source/readme site, not a browser port or service procedure.

## Phase 2B | Raised rear glazing and rack indexes, December 28, 2026

- 34 Node checks passed, including LH and mirrored RH rear glass-to-applique and quarter-glass samples: 7.999/+0.104 mm and 8.000/+0.005 mm, respectively. Front/rear indexes on both roof edges: 227.24/412.48 mm. All 201 assembly keys, original metadata, exploded offsets, motions, optical directions and documentary paths preserved.
- Win64 Development package 20261228-120341-674: 101 runtime checks passed, zero reported failures; 39 views rendered at 1600 x 900 (Saved/Proof-20261228-120507-881). Reviewed assembled front and rear comparisons in Web/Phase2BReview.jpg and all 39 small proof views. No obvious new exterior discontinuity at those angles. Tiny rack marks and true seal profiles are not resolved in the overview captures; sampled geometry tests verify their locations. Existing speckled door reflections remain a visual refinement opportunity.
- Verified portable ZIP Model-Y-Juniper-20261228-120341-674.zip, SHA256 9A02F1C044DE9DB5E250C0C02E6D107A5C81A7AB005AF579C3C969CC3359267F. Matched all 45 extracted files against the verified package and reran 39 views and runtime checks from the extracted executable at 1280 x 720 (Saved/Proof-20261228-120629-762). The local launcher now uses 2B. The prior 2A archive remains available for rollback.
- No new film or hardware audio playback test, seal-travel simulation or full factory tolerance inspection. The 31 unsolved structural datum spans remain explicitly unverified.

## Juniper exterior and guided chapter checks

Run `npm run export` followed by `npm test`. For an extended mesh replay run `node Tools/VerifySeparation.mjs`. This checks sampled Vehicle poses and the current controller paths. It records contacts that persist at the endpoints separately from new transient contacts. These samples do not certify full suspension travel or service clearances.

After building the Development package, use `Tools/VerifyContext.ps1 -Executable "$windows\Flux.exe"`. It captures 22 walkthrough poses and the exit frame. Review both the vehicle and the featured assembly in each chapter. Check that the surrounding transparent parts remain at their installed positions, the camera approaches the narrated parts, and exiting restores the original materials and visibility. Check the same behavior while pausing, zooming and changing languages.

For the exterior comparison, launch the packaged application with `-windowed -ForceRes -ResX=1600 -ResY=900 -unattended -nosound -RenderOffscreen -NoScreenMessages -FluxProof -FluxExteriorProof -FluxCaptureDir="C:\path\to\new\folder"`. Use a second empty directory and append `-FluxLampsOff` for the same 17 optical poses without the upper lamps. The additional lit-only poses cover wheels, door seams, glass, the 18% shell transition and full separation. For the six low and overhead hood views, add `-FluxHoodProof` to the lit run and use a separate empty output directory. Compare head-on and oblique exposures, the bloom-free frames and close-ups of each end. The diffuse receiving surface approximates the indirect rear lamp. Its width and shading are photo estimates.

The optional `-LowDisk` switch on `Tools/Package.ps1` reduces concurrent shader work and build intermediates. `-LocalCache` uses a filesystem cache and a loose cook when the Zen service is unavailable. After a successful Windows loose cook, `-ReuseCookedAssets -LocalCache` can restage changes confined to C++ and `Content/Flux/Data`. Always use a full cook after edits to materials, maps, engine settings or other assets. The normal verification steps and archive layout apply in either case.
