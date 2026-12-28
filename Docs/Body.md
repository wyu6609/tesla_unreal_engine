# Body, cabin and cameras

[Body.mjs](../Tools/Body.mjs) generates an original, left-hand-drive interpretation of the five-seat North American 2026 Model Y Premium AWD, commonly called Juniper. The shell, cabin and sensors provide 61 selectable assemblies. Their surfaces come from editable cross sections, curves and solid primitives. No manufacturer CAD or scan was imported.

See the [Phase 3 comparison](Phase3.md) for the latest export, corner profiles, glazing measurements and matching Unreal views.

## Scale

The generator uses millimetres. The origin lies on the ground midway between axles. Positive X points rearward, Y upward and Z toward the driver's side. [Tesla's US dimensions table](https://www.tesla.com/ownersmanual/modely/en_us/GUID-1E76B638-7B12-4D9A-8767-94B7F1E92A0E.html) lists different values by trim. Use the **Model Y Premium (5-Seater)/(7-Seater)** rows.

| Dimension | Tesla reference, mm | Implementation |
| --- | ---: | --- |
| Overall length | 4,790 | Front and rear contours reach approximately X = -2,334 and +2,456 |
| Width excluding mirrors | 1,920 | Wheel arch trim reaches about Z = ±960 |
| Width including mirrors | 2,129 | Mirror caps reach Z = ±1,064.5 |
| Height | 1,624 | Highest point on the glass roof |
| Wheelbase | 2,890 | Wheel openings centered on X = ±1,445 |
| Front / rear overhang | 889 / 1,011 | Measured from the corresponding wheel center |
| Front / rear track | 1,636 / 1,636 | Wheel centers at Z = ±818 in [Axles.mjs](../Tools/Axles.mjs) |
| Unladen clearance | 167 | Reference height for the pack in [Energy.mjs](../Tools/Energy.mjs) |

The measured exterior mesh rounds to the listed length, height and widths. These checks constrain the vehicle envelope only. Tesla calls its dimensions approximate. The roof profile, wheel openings, seams, lamp optics, panel thickness, seat profiles and component mounting points are visual estimates.

## What to inspect

- **Front lighting.** A central daylight strip and two outer sections sit above separate headlamps. The closed nose, bumper camera, lower grille and outboard air passages follow the [refreshed Model Y overview](https://www.tesla.com/learn/introducing-new-model-y) and [exterior diagram](https://www.tesla.com/ownersmanual/modely/en_us/GUID-6C6C3944-9674-4E81-A0E8-94D60B6D87B9.html).
- **Rear lighting and charging.** The red strip and wider colored panel suggest the [Premium indirect rear lamp](https://www.tesla.com/modely/premium). The surfaces approximate its appearance without simulating optical reflections inside the lamp. The flap at the left rear opens up in exploded view to reveal the separate inlet and cable assembly.
- **Cabin.** The steering wheel, turn stalk, accelerator, brake pedal, landscape screen, console, ambient-light strip, rear screen and two seating rows follow the [interior overview](https://www.tesla.com/ownersmanual/modely/en_us/GUID-A5F2B9D0-E7C8-40F5-9642-58F3657B123E.html). Display graphics are illustrative. The tubs indicate where storage fits around the electric drive units.
- **Cameras.** The [camera diagram and descriptions](https://service.tesla.com/docs/Public/OwnersManual/modely/en_us/GUID-682FF4A7-D083-4C95-925A-5EE3752F4865.html) establish the locations of eight exterior cameras and one cabin camera. Two look through the windshield, one faces forward at bumper height, one sits over the rear plate, and each side has a fender and pillar camera. The inward-facing camera sits above the mirror. Lens angles, fields of view and data routes are illustrative.

## Verification and limits

The assembled model was inspected from front, side and rear angles and with the body hidden. Geometry checks covered finite vertices and normals, the overall envelope, and front and rear wheel clearance. Wheel wells include open sections for suspension travel. The illustrative 409 mm arch radius is concentric with the nominal 356.05 mm tire radius at rest. The difference does not establish real suspension travel or steering clearance.

Exploded offsets separate assemblies for viewing. They do not prescribe removal order, service access, collision behavior, assembly tolerances or safety procedures. Styling surfaces may overlap their substrates, and simplified trim may omit clips, brackets and seals. Consult Tesla service data for a specific production vehicle.
