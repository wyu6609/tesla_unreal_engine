# Juniper Unreal viewer

Model the **2026 US Tesla Model Y Premium AWD (Juniper), five seats, left-hand drive**. Keep both drive units. Check the trim and build before borrowing details from other Model Y versions. Model 3, RWD and Performance illustrations cannot establish Premium AWD geometry.

## Before refining the model

For every geometry, material, exploded-view, component placement or engineering explanation change, read the current reference files from disk. Use the latest files even if an earlier chat described them. This lookup is unnecessary for unrelated UI or tooling work.

```powershell
$ref = $env:JUNIPER_REFERENCE_DIR
if (-not $ref) { $ref = Join-Path $env:USERPROFILE 'Desktop\TeslaModeler\Juniper_2026' }
Get-Content -LiteralPath (Join-Path $ref 'MODELING_GUIDE.md')
Get-Content -LiteralPath (Join-Path $ref '11_Engineering\vehicle.json')
Get-Content -LiteralPath (Join-Path $ref 'PHASE_2.md')
Import-Csv -LiteralPath (Join-Path $ref '11_Engineering\phase2_metrics.csv')
```

Open the relevant original plates and photographs under `$ref` alongside the matching generator and `Docs` notes. Use `START_HERE.html` to browse. The Phase 2 pack adds groups 14 through 21, 55 mapped point IDs, section tolerances and FIT_CHECK.html. Start with E014/E013/E328 and compare the current export, not the older viewer snapshot. Use the source crosswalk in Docs/Phase2.md. Trace each figure to its source via `13_Sources/image_manifest.csv` and `13_Sources/reference_index.csv`.

| Area | Reference folders and files | Editable geometry |
| --- | --- | --- |
| Body structure and apertures | `01_Scale_drawings`, `03_Body_structure`, `11_Engineering/body_checks.csv` | `Tools/Structure.mjs` |
| Exterior, lighting, cabin and cameras | `02_Exterior_photography`, `04_Panels_and_lights`, `05_Cabin_and_restraints`, `10_Cameras_and_computers` | `Tools/Body.mjs` |
| Wheels, brakes and suspension | `06_Wheels_and_suspension`, `11_Engineering/wheels.csv`, `12_Unreal/wheel_centers_UE_cm.csv` | `Tools/Axles.mjs` |
| Motors, battery, charging and cooling | `07_Dual_motor_drive`, `08_Battery_and_charging`, `09_Thermal_management`, `11_Engineering/build_reference.csv`, `11_Engineering/electrical_pages.csv` | `Tools/Energy.mjs` |

If the pack is unavailable, say which evidence is missing. Use the repository's `Docs` and Tesla's [dimensions](https://www.tesla.com/ownersmanual/modely/en_us/GUID-1E76B638-7B12-4D9A-8767-94B7F1E92A0E.html), [wheel specifications](https://www.tesla.com/ownersmanual/modely/en_us/GUID-FDDB10EF-FFA9-46EB-B8CC-03614AE92B6B.html), [body measurements](https://service.tesla.com/docs/BodyRepair/Body_Repair_Procedures/Model_Y_2025/en-us/GUID-C5797770-FD0F-4A21-90C1-FC4E47976C95.html), [body construction](https://service.tesla.com/docs/BodyRepair/Body_Repair_Procedures/Model_Y_2025/en-us/GUID-B4A61C9E-4CE2-4D9A-B9B3-B6D74EEFE038.html), [service manual](https://service.tesla.com/docs/ModelY/ServiceManual/2025/en-us/GUID-1508CEB8-96E9-4C0F-8C4E-E34047977250.html) and [electrical diagrams](https://service.tesla.com/docs/ModelY/ElectricalReference/index.html) as applicable. Keep the reference pack outside Git and the application bundle.

## Measurement and evidence

- Use trim-specific Tesla dimensions for scale, service and collision diagrams for structure, and photos for shape and finishes. Treat the meshes as reconstructions. Identify estimates, conflicting specifications and build-dependent details such as drive unit, battery internals and wiring revisions.
- The generator uses mm with the origin on the ground midway between axles. +X points rearward, +Y up and +Z left. Compare to Unreal gauges in cm using `(-x, -z, y) / 10`. The GLBs in `12_Unreal` are measuring aids only.
- Check 4790 x 1920 x 1624 mm excluding mirrors, 2129 mm across extended mirrors, 2890 mm wheelbase and 1636 mm track at both axles. The default 19-inch Crossflow uses 255/45R19, nominal unloaded diameter 712.1 mm. Keep the optional 20-inch configuration separate.
- For affected body spans D01 through D40, identify both marked landmarks on the plate, measure between corresponding 3D points and compare with the CSV limits. Pixel coordinates locate annotations only. Report missing landmarks as unverified. Ground clearance alone cannot establish the battery mounting height.

## Implement and verify

- Edit the generators and preserve part keys, selection, isolation, assembled and exploded transforms, chapter cues, zoom, narration and localization unless the task changes them. Follow the current viewer timeline. The reference pack storyboards and subtitles are examples.
- After geometry edits run `npm run export`, then `npm test`. Add regression checks for measurable changes. Follow `Docs/Verification.md` for Unreal builds and captures. Compare the same camera before and after in assembled and exploded views. Check for clipping, floating parts and incorrect pivots.
- Report the source ID or figure, measured differences, remaining estimates and checks actually run. Distinguish source changes from a verified Windows package.
