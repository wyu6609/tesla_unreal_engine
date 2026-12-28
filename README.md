# Flux | Inside the 2026 Tesla Model Y

Explore the five-seat **Juniper Premium AWD** in Unreal Engine 5.9. Pull the body apart, isolate a component or follow the three-minute walkthrough from the battery to the road and back. The project is an independent educational visualization.

![Model Y in the interactive Unreal viewer](Docs/Overview.jpg)

[Compare Phase 4 with Phase 3](Docs/Phase4.md) in matched Unreal views and orthographic renders. See the [pearl paint and panoramic glass close-ups](Docs/Phase4-Finish.png), the windshield profile measurements and the revised suspension and camera mounts.

## [Explore the Juniper research dashboard](https://wyu6609.github.io/tesla_unreal_engine/)

Browse the engineering drawings, compare body measurements in the [fit checker](https://wyu6609.github.io/tesla_unreal_engine/FIT_CHECK.html), or open the [Unreal viewer guide](https://wyu6609.github.io/tesla_unreal_engine/VIEWER.html). The preview opens the published research dashboard. The Phase 3 and Phase 4 reference packs stay outside the Windows app.

[![Animated tour of the Juniper research dashboard, drawings and measurement tools](Docs/ResearchDashboard.gif)](https://wyu6609.github.io/tesla_unreal_engine/)

## Save the walkthrough

Choose **Download MP4** in the top toolbar or during the walkthrough. The app saves the full three-minute [Model Y film](Docs/Model-Y-Juniper.mp4) to Windows Downloads, even offline. Select **Show in folder** to find the file. Repeated downloads keep the earlier copies.

The film follows the original camera path in 1080p at 24 fps. It includes ten chapters and the music mix under all five narrations. Choose English, Cantonese, Hindi, Bengali or Mandarin and a separate subtitle track in a compatible video player. The labels in the picture are in English.

## Run the viewer

- **Local launcher**. Double-click `Run.cmd` to open the latest verified standalone build in a 1600 × 900 window. It falls back to the source build if there is no local verified package.
- **Windows package**. Launch `Windowed.cmd` from the extracted Windows directory. No editor installation is needed to use the packaged viewer. See [Windows controls](Docs/Windows.md).
- **Source checkout**. Use Windows, Unreal 5.9 with Templates and Feature Packs, Visual Studio C++ build tools and a DirectX 12 SM6 GPU. Double-click `Preview.cmd` to provision the automotive materials, compile the project and launch in a window. The first shader compile can take several minutes.
- **Film**. Select **Play walkthrough** or press Space. Press **M** or select Language to switch English, Cantonese, Mandarin, Bengali and Hindi narration, subtitles, and app labels. The new English opening follows the voice from the suspension chapter and retains the original music bed. The four translated recordings mix the same original stereo score underneath the narration. Mouse-wheel zoom does not pause playback. Each narrated system opens with a glass view of the car, then the camera moves in on the working assembly. The surrounding parts keep their installed positions as the solid assembly separates. Leaving the walkthrough restores the original materials. The introductory chapter and all subsequent captions share the 180-second timeline. Drag to pause and look around, release to continue, or use the timeline to seek. Press T to toggle captions. If you pause with Space first, the camera and chapter controls will leave playback paused until you press Space again.

## Inside the film

![The body opening, battery, motor, regeneration and final assembly in Unreal](Docs/Juniper.gif)

The GIF shows an earlier viewer. The included MP4 uses the current glass walkthrough and opening narration.

During playback, open [Chapters](Docs/Chapters.jpg) with **K**. Click a title or use the up and down arrows and Enter. **Esc** closes the list without seeking. The viewer holds the frame while you choose and keeps a manual pause after a jump. Timeline ticks and the left and right arrows follow the same chapter starts as the MP4. The labels follow the moving assemblies. The camera chapter maps the sensors to the computer.

| Start | Chapter | What to watch |
| --- | --- | --- |
| 0:00 | Beneath the light bar | The roof and body lift away from the floor. |
| 0:18 | Structure and suspension | Look for the battery between the axles, then compare the front wishbones with the rear links. |
| 0:36 | Inside the battery | Follow cells, busbars and contactors from storage to distribution. |
| 0:54 | Two ways to charge | Compare onboard AC conversion with DC fast charging. |
| 1:12 | Moving heat | Trace the plates, pump and valve that move heat through the car. |
| 1:30 | The rear drive unit | Watch the inverter, copper windings and magnetic rotor separate. |
| 1:48 | The front drive unit | Watch the two gear meshes transmit motion to the differential. |
| 2:06 | Driving and regeneration | Watch the arrows reverse during deceleration. |
| 2:24 | How the car sees | Separate the road cameras from the inward-facing driver monitor. |
| 2:42 | From vision to motion | Follow the controls back to the complete vehicle. |

## Explore

Select **Find part** or press **/** in the viewer. Search by function or name, use the arrow keys and press Enter. **Show system** returns to the surrounding assembly. You can also search the [component guide](Docs/Components.md) for any of the 204 selectable assemblies. Each entry explains what the part does and which view to open first.

![Searching for cameras across the Model Y](Docs/Finder.jpg)

| System | What to try |
| --- | --- |
| Overview | Drag the slider or press E to separate the assemblies. A brings them back. |
| Cutaway | Hold W to accelerate. Release it to see the energy direction reverse, then use S to stop. Blue arrows show drive power and green arrows show recovered energy. Press **L** to [compare lift-off without recovery](Docs/Energy.md#compare-lift-off-braking). Press **B** to [reveal the friction brakes](Docs/Energy.md#look-inside-a-wheel). |
| Chassis & brakes | Press 1 to trace steering, 2 and 3 to [compare suspension corners](Docs/Axles.md#trace-the-steering-and-compare-corners), 4 for the [body-in-white](Docs/Structure.md#what-changed) or 0 for the complete chassis. Select any part and press F to isolate it. |
| Battery pack | Compare the sample of cells and busbars with the switches and power electronics. |
| Charging | Press 1 for Home AC or 2 for Fast DC. [Compare the two charging paths](Docs/Energy.md#compare-charging-paths). |
| Thermal system | Trace the hoses to both drive units, the battery tray and the computer. [See cooling details](Docs/Energy.md#follow-the-coolant-lines). |
| Front and rear motors | Press **D** to [trace the 9:1 reduction](Docs/Energy.md#follow-the-gear-train). Hold W to compare shaft speeds or click a numbered part to inspect it. Press D again to restore the complete drive unit. |
| Cameras & AI | Click any camera label to trace its route to the computer. Close the part card to see all routes. The green marker identifies the driver monitor. |
| Interior | Inspect the seats, steering and displays without the bodywork. |

![Exploded assemblies](Docs/Exploded.jpg)

| Powertrain cutaway | Battery layers |
| --- | --- |
| ![Cutaway](Docs/Cutaway.jpg) | ![Battery](Docs/Pack.jpg) |
| **Induction drive** | **Camera signals** |
| ![Drive](Docs/Drive.jpg) | ![Camera paths](Docs/Cameras.jpg) |

## Model and references

All 204 selectable assemblies are generated from editable Three.js geometry in millimetres. Unreal renders the exported buffers in centimetres. The renderer adapts the Pearl studio, procedural materials and audio player. The vehicle, signal diagrams and film are new. There is no dependency on a Pearl checkout.

- [Body, original surfaces and scale](Docs/Body.md)
- [Chassis, motors, gears and brakes](Docs/Axles.md)
- [Body-in-white, wheelhouses and column mounting](Docs/Structure.md)
- [40-point Juniper structural audit](Docs/StructuralAudit.md)
- [Phase 4 finishes, windshield profile, assemblies and verification](Docs/Phase4.md)
- [Phase 3 silhouette, chassis, cooling and verification](Docs/Phase3.md)
- [Phase 2A/2B glazing, rack index, pack and cabin audit](Docs/Phase2.md)
- [Energy storage, charging and cooling](Docs/Energy.md)
- [Camera locations, perception and supervision](Docs/Vision.md)

The envelope follows Tesla's published Premium dimensions. This is a schematic reconstruction. Internal positions, fasteners, styling surfaces, cell layout and moving clearances are estimates. Parts can cross during an explosion. No Tesla CAD, trained networks or proprietary calibration are included. The view cannot guide service or high-voltage work.

### Motion model

Visual rotation runs at 6% of calculated speed to keep the parts legible. The readout uses a nominal 356.05 mm tire radius and 9:1 reduction. The two gear stages illustrate that ratio. In manual mode W applies +3.3 m/s², lift applies -0.76 m/s² and S applies -4.1 m/s², capped at 34 m/s. These are animation choices. The demo does not model real-world acceleration, tire slip, axle torque allocation or battery acceptance limits. The film uses a separate prescribed speed curve with matching wheel and gear rotations. During the second motor chapter the shells and long half shafts are hidden so the two gear meshes are visible. The combined braking indicator is illustrative and does not calculate a measured split. Signal pulses illustrate direction and carry no measured current or latency.

## Develop and verify

The generated mesh, metadata, localized scripts, five stereo PCM narration tracks, translation catalogs and font licenses are checked in. To change geometry, use Node.js 22 and run these commands in the project directory.

```powershell
npm ci
npm run export
npm test
.\Tools\Build.ps1 -Launch
```

Use `Tools\Capture.ps1` after building for 39 offscreen views and runtime checks in a fresh directory under Saved. For a three-minute MP4 with burned captions, supply `-Film -Width 1920 -Height 1080` and an FFmpeg executable via `-FFmpeg`. The renderer writes 4,320 JPEG frames at 24 fps before encoding. Reserve several GB for the intermediate files. To rebuild the multilingual download, use `-DownloadMaster` with a current executable, then package again. See [the offline master workflow](Docs/Verification.md#offline-mp4).

```powershell
.\Tools\Package.ps1 -Configuration Development -NoZip
```

A standalone Windows build goes in a time-stamped directory under Saved/Packages. Run `.\Tools\VerifyPackage.ps1 -WindowsFolder <path-to-Development\Windows>` after packaging to capture the views and promote a build with a clean log. Run `.\Tools\ArchiveVerified.ps1` to create a ZIP and SHA256 checksum from that exact build. Generated engine files and template assets stay local. The source and engineering documentation are public; the verified Windows archive is maintained locally.

See [verification and export](Docs/Verification.md) for the Windows checks, MP4 commands and accuracy limits.
