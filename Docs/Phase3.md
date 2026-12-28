# Model Y Juniper | Phase 3 engineering review

**US Premium AWD, five seats, left-hand drive, 19-inch Crossflow.** The rear shoulder now turns inward behind the wheel instead of carrying near-axle width to the bumper. The table measures this reconstruction. A surveyed body or factory CAD would be needed to certify a production surface.

![Before and after, assembled front and rear and full separation in Unreal](Phase3-Unreal.jpg)

## What changed in plan and profile

The baseline is the exported mesh from [ca74e28](https://github.com/wyu6609/tesla_unreal_engine/commit/ca74e28). Its binary SHA-256 starts with `c9ac0462`. The web publication commit did not change the mesh. Phase 2 already had separate glass panels, rack indexes, side-window reveals, camera axes and nine schematic fixture spans. These were retained and remeasured.

The two overhead photographs in 22/05 and 22/06 (NHTSA 15532 and 15531) show the rear corners turning progressively inward. The rear-left view in 22/02 and side views 22/03, 04 and 12 help locate that change relative to the rear wheel, side glass and lamp. The five-seat rescue drawing in 01/11 is sensitive to registration. At +2200 mm, it reads about 83.2% by bumper ends and 76.4% by axle centers. Neither establishes a production width.

| Station X in mm | Earlier width / rear-axle width | Phase 3 | Fitted half-width in mm |
| ---: | ---: | ---: | ---: |
| +1445 | 100% | 100% | 959.99 |
| +1800 | 98.9% | 97.45% | 935.51 |
| +2000 | 98.4% | 92.92% | 892.06 |
| +2100 | 98.1% | 89.07% | 855.10 |
| +2200 | 97.7% | 83.90% | 805.42 |
| +2260 | 97.5% | 79.95% | 767.50 |

![Left and right orthographic and overhead comparison in neutral clay](Phase3-Profiles.jpg)

At X +700 mm, the sampled half-widths at heights 700, 850 and 1000 mm now read 909.19, 913.78 and 916.06 mm. The spread increased from 1.59 to 6.87 mm. The cowl moves forward and the left side-glass opening at X -800 increases from 17.4 to 65.9 mm. The roof still reaches 1624 mm. The lower door feature rises into the haunch and the rocker rolls under it. Shared side normals keep highlights continuous across adjacent surface grids.

The revised fascia follows the thin upper light, lower lamp carrier, air curtains, grille and camera shown in 22/01, 07, 09, 26 and 28 and 23/02-06. The rear lamp now wraps into the quarter alongside the charging flap. A separate emitter, receiver surface, liftgate seam, bumper return and diffuser follow 22/08, 13, 14 and 23/17, 24-32. The receiver approximates reflected light with a layered material.

![Front and rear orthographic comparison](Phase3-EndViews.jpg)
![Clay surface inspection at both corners](Phase3-Surface.jpg)
![Reflective comparison of both corners and the assembled vehicle](Phase3-Exterior.jpg)

## Scale and interfaces

Coordinates are in millimetres from the ground at the midpoint of the axles. X increases aft, Y upward and Z toward vehicle left. The tire measurements use the nominal unloaded stance. The rear plate sets the most rearward vertex.

| Measurement | Published or nominal | Export |
| --- | ---: | ---: |
| Length excluding front plate bracket | 4790 | 4790.02 |
| Body width | 1920 | 1920.00 |
| Height | 1624 | 1624.00 |
| Extended mirrors | 2129 | 2129.00 |
| Wheelbase | 2890 | 2890.00 |
| Front / rear tracks | 1636 / 1636 | 1636 / 1636 |
| Front / rear overhangs | 889 / 1011 | 889.02 / 1011.00 |
| 255/45R19 diameter / section | 712.1 / 255 | 712.10 / 255.00 |
| Unladen clearance | 167 | 167 at the tray |

| Local section | Gap in mm | Flush step in mm |
| --- | ---: | ---: |
| E014 windshield / roof | 3.306 | -0.979 |
| E328 roof / backlight | 6.300 | -0.025 |
| E013 roof / rail, both sides | 6.250 | +3.384 |
| Raised rear glass / B trim | 7.999 | +0.110 |
| Raised rear glass / fixed quarter | 8.000 | -0.002 |

Rack reference marks measure 227.35 mm from the forward glass edge and 412.61 mm from the rear. Section sources are in 14 and 15. The right side-window fits mirror the left. Glass edge thickness of 4 mm, transmission, flake scale, clearcoat roughness and grain are visual estimates.

The revised frame follows the door and liftgate apertures, wheelhouse forks, spring bowls and casting transitions in 15-19. The three-cell sill uses the 4.5 mm outer-wall example. The pack interfaces, shear plates, arm brackets and joining flanges use illustrative local placements. The first pass exposed roof and windshield supports through the outer skin. Both sides were corrected. The final projection check found no exposed vertices in the sampled structure, cabin, thermal or high-voltage groups. Ten points at the glass seam and wheel openings required oblique rays. This check cannot establish moving clearances.

The [structural audit](StructuralAudit.md) still has nine measurable collar pairs. D07-D09 measure 1440, 2102 and 1440 mm. D35-D40 measure 1160, 1838, 802, 1445, 1472 and 1449 mm. These collars were constructed to the reference spans. **31 pairs still lack confirmed corresponding landmarks.**

![Unreal thermal, cabin and assembled and exploded frame checks](Phase3-Systems.jpg)

## Energy, chassis and cabin

- **Cooling and charging.** The illustrated V2 manifold and 3DU system follows figures 27/01-28. Two separate clipped longitudinal tubes run on vehicle right. Supply reaches the PCS, rear inverter and rear oil exchanger. The return goes to the front inverter, its oil exchanger and the manifold. The alternate 4DU harness and inverter in 26/19 and 26/22 are excluded. A trim badge cannot identify the drive revision.
- **Thermal view.** Blue chevrons trace the powertrain coolant and green chevrons trace the battery coolant on the modeled external runs. Amber strokes show heat exchange at the plate stacks. These are explanatory cues. They do not specify a valve state, instantaneous flow rate or internal fluid passage. Fluid arrows stop at fittings and disappear when parts separate. The compressor, cabin refrigerant lines, chiller and condenser follow 28/05-11 and 29/05-13. Drive oil stays in the corresponding drive assembly.
- **Electrical.** The front inverter and compressor cables share separate lanes of the center ski. The charging overlay samples the formed busbars through the tapered left quarter. The AC view highlights the PCS and the DC view highlights the fast-charge contactor. The sensing boards, module links, shunt, isolation hardware and body harness are examples from 24-26 and 30. The four modules and cell sample do not establish a production cell count. The viewer does not assign all cars a single battery voltage.
- **Cabin and running gear.** Figures 05, 06, 10, 18, 20, 21 and 31 informed the dash vents and trim, column and wheel, door panels, seat controls, rear console and split cargo boards. The cover separates from the wheel. Tire bands and sidewall detail are illustrative. Static wheel centers are preserved. Service alignment poses were not substituted for the standing pose.
- **Controls.** All 201 selection keys, group assignments, motion types and optical axes match the baseline. One separation vector changed. The rear coolant assembly drops down and moves toward vehicle right to clear the pack. A regression checks both tube envelopes at 101 positions against the right sill corner and battery wall. The ten chapters, five language recordings, subtitle timing and controls are unchanged. Navigation and flow checks run against the packaged executable.

![Cabin, underbody and fully separated assemblies](Phase3-Assembly.jpg)

## Verification notes

The comparison sheets above use two methods. Images labeled **Unreal Engine** come directly from the packaged viewer with matching shot presets. The clay and studio sheets use [CompareMesh.mjs](../Tools/CompareMesh.mjs) on both binary exports. This independent orthographic renderer locks scale, target, light and projection across revisions. Glass is opaque for silhouette review. The studio highlights approximate reflections and do not simulate Unreal materials.

The reference folder contained 596 images and 321 indexed sources. The Phase 3 manifest was checked directly against the separate source directory. Figure identifiers use folder number and file prefix. The research files, comparison dashboard and patch source stay outside the application. The [published dashboard](https://wyu6609.github.io/tesla_unreal_engine/) is the earlier snapshot.

To repeat the checks from the repository root, save the baseline Car.bin and Car.json in Saved/Phase3Baseline before generating the new mesh. Use the research folder's `12_Unreal/profile_audit.cjs` and choose the resulting JSON in `PHASE_3.html`. Compare both alignments in Plan, then Profile and Cross section.

```powershell
$ref = Join-Path $env:USERPROFILE "Desktop\TeslaModeler\Juniper_2026"
npm run export
npm test
node Tools/CompareMesh.mjs Saved/Phase3Baseline Saved/Phase3Baseline/Before
node Tools/CompareMesh.mjs Content/Flux/Data Saved/Phase3Baseline/After
$report = node "$ref\12_Unreal\profile_audit.cjs" $PWD
[IO.File]::WriteAllText("$PWD\Saved\Phase3Baseline\candidate.json", $report, [Text.UTF8Encoding]::new($false))
```

The [Windows verification procedure](Verification.md) uses the separate fixed-path QA change in [6115f76](https://github.com/wyu6609/tesla_unreal_engine/commit/6115f76). The runner locks its temporary folder, verifies staged hashes, returns the current log and removes its own staging copy. Firewall settings remain unchanged.

The final mesh has 1,458,289 vertices, 2,223,750 triangles and 781 draw sections. Its binary SHA-256 is `265503df8640053eb446ee3b74bb681293456d606819d57942259e0d1a15e5c5`. The previous mesh contained 1,751,900 triangles in 730 sections. All 49 automated tests and the generated component-index check passed. Eleven paired camera positions in two finishes produced 44 inspection frames. All fit inside the fixed frames. The dashboard loaded the candidate in eight plan, profile and section comparisons.

### Windows Development package

| Check on the development workstation | Result |
| --- | --- |
| Windows build at 1600 × 900 | 104 runtime checks passed and 39 views captured |
| Live Windows audio | 24 checks passed across five languages, including pause, zoom and language switching |
| Fresh extraction at 1280 × 720 | All 45 files matched by SHA-256, 104 runtime checks passed and 39 views captured |
| Archive | `Model-Y-Juniper-20261228-125300-706.zip`, 608,440,642 bytes |
| Archive SHA-256 | `693f3b506ceaf5fcd44757769a890f8f0bcf4b879812e05c7c0ec6ec541aaedd` |

The packaged source is recorded in [5d8f5da](https://github.com/wyu6609/tesla_unreal_engine/commit/5d8f5dacccfc1f668c68341ab58d00c5aa0de2ad). The ZIP and full proof sets stay in the workstation's Saved folder. The earlier film preview predates this geometry.

### Performance sample

Unreal's CSV profiler captured 540 frames per version in the assembled overview at 1600 × 900, offscreen with audio disabled. Excluding the first 120 frames leaves 420 samples each. Mean GPU time was 5.97 ms before and 6.09 ms after. Phase 3 frame time had an 11.24 ms median and a 13.70 ms 95th percentile. These short samples were collected under changing desktop load. They cannot establish an overall speedup, sustained display FPS or worst-case performance in the exploded view. The profiling launcher reported a nonzero exit, while the game recorded all 540 frames and requested exit with status 0. The separate packaged and extracted QA runs exited normally.

## Remaining work and Phase 4 priorities

1. **Register a measured body.** Capture calibrated parallel views or a scan with known camera intrinsics. Resolve the tail width, the relatively abrupt rear lip and the hood-to-fender roll before further surface fitting. The remaining join at the bumper corner needs a closer grazing-light check.
2. **Validate the platform.** Obtain the remaining 31 signed-off landmark pairs and a build-specific parts list. Check the battery, sill, drive unit and manifold revisions against one production vehicle before refining hidden fasteners and internal paths.
3. **Check travel and fit.** Sweep suspension, steering, door and full disassembly motion against triangle-level collision tests. Current checks cover selected interfaces and sampled poses. The teaching view can still show intersections or unsupported parts when other assemblies are isolated.
4. **Budget detail.** Use distance-based simplification for tire blocks, blade fins and hidden fasteners. Profile the exploded view and the full film on lower-end hardware. The cabin trim backs, seat surfaces, inlet and lamp optics would benefit from measured sections.
