# Model Y Juniper | Phase 4 engineering review

The US five-seat Premium AWD now has a higher cowl and smoother windshield transition, a clear cabin camera opening and rear anti-roll links seated on the knuckles. The exterior retains the Phase 3 rear taper. The Windows viewer has 204 selectable assemblies across 12 systems.

## Pearl white paint and dark glass

![Matched detail views of both door pairs and the glass roof before and after the material changes](Phase4-Finish.png)

These crops compare the same Phase 4 panels before the finish updates and in the packaged app. A dedicated paint material replaces the inherited surface pattern. The warm white base takes on a cooler tint at grazing angles. The clear coat still shows the studio lights. The panoramic panel and rear glass use a darker tint, separate from the windshield, side windows and lamp lenses. The tint is a visual estimate.

The right rear and front door samples dropped from **487 and 144 dark outliers to zero in both**. The corresponding left samples also finished at zero. [VerifyFinish.ps1](../Tools/VerifyFinish.ps1) samples one 85 by 92 pixel region per door in 1600 by 900 images. It flags pixels more than 13 green-channel levels darker than the average of four nearby pixels. This diagnostic is sensitive to the original speckling. Review the remaining surfaces visually across the 10 fixed views and 24 orbit frames.

## Profile compared with three photographs

The baseline uses the [Phase 3 export](https://github.com/wyu6609/tesla_unreal_engine/commit/5d8f5da). The offline study projects each export against the same wheel locations and photographic landmarks. The table measures the vertical error at the windshield relative to the roof center, in pixels on the 1000-pixel reference images. Positive values place the modeled outline lower in the image.

| NHTSA side view | Phase 3 | Phase 4 |
| --- | ---: | ---: |
| 15534, driver | +16.54 | +2.82 |
| 15534, passenger | +14.89 | +1.79 |
| 15532, driver | +11.41 | -2.16 |
| Mean absolute error | 14.28 | 2.25 |

This is an **84% reduction in one profile error** across three registered photographs. Perspective and the choice of landmarks still affect the results. The front edge of the side glass, lower beltline and rear outline need further comparison with calibrated views.

The model retains the 4790 mm length, 1920 mm body width, 2129 mm width with extended mirrors, 1624 mm height, 2890 mm wheelbase and 1636 mm tracks. The 19-inch Crossflow wheels carry nominal 255/45R19 tires. Body width at X +2200 mm remains 83.9% of the width at the rear axle. This ratio describes the model.

[Left, right and overhead profiles](Phase4-Profiles.jpg) · [Clay surfaces](Phase4-Surface.jpg) · [Front and rear](Phase4-EndViews.jpg) · [Three-quarter studio views](Phase4-Exterior.jpg)

## Assemblies and sightlines

| Area | Change and check |
| --- | --- |
| Cameras | All nine parallel cabin probes now reach the rear seat before any housing. Four perimeter probes still hit the lip. The two forward heads see the windshield first. These tests check obstructions only. |
| Suspension | The old rear meshes had at least 76 mm of separation on each side. The new links seat against the rear knuckles and front damper brackets. Tests check the actual mounting surfaces and sample equal and opposite 15 mm travel. |
| Body | A six-fastener tower brace lifts separately. Front rail covers separate from the rails. The rear casting stays together. Nine identified schematic spans pass, D07 to D09 and D35 to D40. |
| Closures | Revised the quarter tip, door glass, seals, hinges, check straps, liftgate cap and strut seats. A test fixture steps through limited motion and checks the return to the assembled pose. |
| Drive and battery | The illustrated rear 3DU has two access cover fasteners, three sealed projections and three fixed phase connections. The oil hardware stays on the case. Signal leads terminate at seated connectors. The model keeps 4DU-specific parts out of this example. |
| Cabin | Separated the rear display from the vent module, seated the ports below the vents, and updated seat controls and split cargo boards. |

[Interior, underbody and separated components](Phase4-Assembly.jpg) · [Unreal systems and frame](Phase4-Systems.jpg)

![Matched captures from the Phase 3 and Phase 4 Unreal viewers](Phase4-Unreal.jpg)

## Walkthrough and Windows checks

The first 18 seconds of English narration use a new take matched to the male voice in the suspension chapter. The original backing track and caption timing remain in place. The English PCM samples from 0:18 onward are unchanged. Earlier video exports retain their original audio.

| Verification | Result |
| --- | --- |
| Geometry, assembly and regression tests | 58 passed. The five-language component index also passed. |
| Packaged Windows viewer | 104 runtime checks passed across 39 captured views. |
| Live Windows audio | 24 checks passed across five languages, including language changes, pausing and zooming. |
| Finish review | 10 fixed and 24 moving views reviewed. Four door samples passed. |
| Extracted build | All 45 files matched the verified package. The repeated 104 runtime checks passed. |

The export contains 1,579,089 vertices and 2,399,978 triangles across 868 sections. That is about 7.9% more triangles than Phase 3. Frame time still needs a hardware comparison. Run `npm test` for the source checks and `.\Tools\VerifyFinish.ps1` in PowerShell after packaging to repeat the material inspection. The independent audit reads the two exported files and keeps the research photographs and drawings outside the app and this repository.

| Export | SHA-256 |
| --- | --- |
| Car.bin | `c17039f10dac35e2bf7bdbf018e0aca6d8f0de89aa373bee454e0c94344997fb` |
| Car.json (LF) | `c2f76261830b91b28ef308fbc2aaec01cc1c97ab96048813e62d3f948b5042e9` |

## Next verification priorities

Locate the missing endpoints for the remaining 31 structural spans, starting with P06 and P11. Obtain calibrated side views for the glass and beltline. Sweep full steering and suspension travel against the surrounding parts and measure GPU frame times in both assembled and exploded views. The current attachment tests cover selected poses. Mechanism dimensions, camera optics and material values remain illustrative where direct measurements are unavailable.
