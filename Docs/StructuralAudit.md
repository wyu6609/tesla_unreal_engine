# Juniper structural audit | 2026-12-28

Target: U.S. 2026 Model Y Premium AWD, five seats, LHD, 19-inch Crossflow wheels. Root AGENTS.md and the separate engineering pack's MODELING_GUIDE.md, vehicle.json, body_checks.csv, and seven original collision plates were reviewed. Source ID `collision`: [Tesla 2025+ collision dimensional specifications](https://service.tesla.com/docs/BodyRepair/Body_Repair_Procedures/Model_Y_2025/en-us/GUID-C5797770-FD0F-4A21-90C1-FC4E47976C95.html). The source drawings are not copied or packaged. Checkpoint coordinates refer to 3D distances, not converted pixel lengths.

## Measurement audit

**Baseline:** commit e8d8c1f (multilingual build, unchanged pre-refinement geometry). All 40 factory fixture-hole pairs were reviewed. None of the exact production fixture-hole centers were modeled beforehand; unrelated bolt centers or member ends are not substitutes. Numeric baseline proxies below are clearly labeled as such and are not pass/fail results. **After:** 9 pairs now have explicit dimension-constrained schematic collars on structural members; their exported 3D centers are verified by `node --test Tools/DatumCheck.mjs`. 31 pairs remain unverified because corresponding exact fixture-hole centers are absent. The 9 numbers are constraints achieved in our constructed model, not independent evidence of OEM fit, absolute XYZ coordinates, or crash repair tolerances. Left/right descriptions follow the viewed source diagram; the bilateral modeled features mirror about the center plane.

| ID | Two source landmarks | Reference mm | Baseline | After |
| --- | --- | ---: | --- | --- |
| D01 | Frontmost rail nose holes, left/right | 1047-1053 | Unverified | Unverified: exact paired fixture centers absent |
| D02 | Frontmost left rail nose to opposite intermediate rail hole | 965-971 | Unverified | Unverified: exact paired fixture centers absent |
| D03 | Intermediate front rail holes, left/right | 799-805 | Unverified | Unverified: exact paired fixture centers absent |
| D04 | Intermediate left rail hole to opposite rail-to-floor junction | 835-841 | Unverified | Unverified: exact paired fixture centers absent |
| D05 | Inboard front rail-to-floor junction holes, left/right | 647-653 | Unverified | Unverified: exact paired fixture centers absent |
| D06 | Left rail-to-floor junction to opposite sill front hole | 1073-1079 | Unverified | Unverified: exact paired fixture centers absent |
| D07 | Front inner sill cross-car datum pair | 1437-1443 | Unverified; Legacy floor-bolt proxy 1504 (+64 vs midpoint) | 1440.000 mm; midpoint delta 0.000 mm (schematic) |
| D08 | Front left inner sill to rear right inner sill datum | 2099-2105 | Unverified; Legacy -930 to +645 floor-bolt proxy 2177.8 (+75.8) | 2102.000 mm; midpoint delta 0.000 mm (schematic) |
| D09 | Rear inner sill cross-car datum pair | 1437-1443 | Unverified; Legacy floor-bolt proxy 1504 (+64) | 1440.000 mm; midpoint delta 0.000 mm (schematic) |
| D10 | Rear left inner sill to opposite casting-forward side hole | 1359-1365 | Unverified | Unverified: exact paired fixture centers absent |
| D11 | Casting-forward side holes, left/right | 1073-1079 | Unverified | Unverified: exact paired fixture centers absent |
| D12 | Casting-forward left side to opposite aft transition hole | 1108-1114 | Unverified | Unverified: exact paired fixture centers absent |
| D13 | Casting aft transition holes, left/right | 767-773 | Unverified | Unverified: exact paired fixture centers absent |
| D14 | Left aft transition to opposite terminal rail hole | 864-870 | Unverified | Unverified: exact paired fixture centers absent |
| D15 | Terminal rear rail holes, left/right | 723-729 | Unverified | Unverified: exact paired fixture centers absent |
| D16 | Front inner upper hinge-side hole to rear inner lower B-pillar hole | 1201-1207 | Unverified | Unverified: exact paired fixture centers absent |
| D17 | Front outer upper hinge-side hole to rear outer lower B-pillar hole | 1282-1288 | Unverified | Unverified: exact paired fixture centers absent |
| D18 | Front inner lower hinge-side hole to rear inner upper B-pillar hole | 1296-1302 | Unverified | Unverified: exact paired fixture centers absent |
| D19 | Front outer lower hinge-side hole to rear outer upper B-pillar hole | 1323-1329 | Unverified | Unverified: exact paired fixture centers absent |
| D20 | Rear underhood/cowl-adjacent left/right pair | 1093-1099 | Unverified | Unverified: exact paired fixture centers absent |
| D21 | Frontward inner apron hole to opposite cowl-adjacent hole | 966-972 | Unverified | Unverified: exact paired fixture centers absent |
| D22 | Inner apron hole pair | 768-774 | Unverified | Unverified: exact paired fixture centers absent |
| D23 | Outer forward apron hole to opposite inner apron hole | 1022-1028 | Unverified | Unverified: exact paired fixture centers absent |
| D24 | Outer forward apron hole pair | 1240-1246 | Unverified | Unverified: exact paired fixture centers absent |
| D25 | Forward longitudinal rail flange hole pair | 824-830 | Unverified | Unverified: exact paired fixture centers absent |
| D26 | Upper rear hatch aperture side-hole pair | 1217-1223 | Unverified | Unverified: exact paired fixture centers absent |
| D27 | Lower outer aperture left hole to opposite upper inner hole | 916-926 | Unverified | Unverified: exact paired fixture centers absent |
| D28 | Upper inner left aperture hole to opposite lower inner hole | 795-805 | Unverified | Unverified: exact paired fixture centers absent |
| D29 | Rear casting front pair of outer rib holes | 1062-1068 | Unverified | Unverified: exact paired fixture centers absent |
| D30 | Front outer left rib hole to next-row opposite outer hole | 1067-1073 | Unverified | Unverified: exact paired fixture centers absent |
| D31 | Second-row outer rib hole pair | 1056-1062 | Unverified | Unverified: exact paired fixture centers absent |
| D32 | Third-row outer casting rib hole pair | 879-885 | Unverified | Unverified: exact paired fixture centers absent |
| D33 | Third-row inner left hole to opposite terminal rail inner hole | 810-816 | Unverified | Unverified: exact paired fixture centers absent |
| D34 | Terminal casting rail hole pair | 723-729 | Unverified | Unverified: exact paired fixture centers absent |
| D35 | Front panoramic-opening header collar pair | 1157-1163 | Unverified; Legacy front header ends 1398 (+238), not hole centers | 1160.000 mm; midpoint delta 0.000 mm (schematic) |
| D36 | Front left opening header to rear right opening header collar | 1835-1841 | Unverified; No rear opening header in old mesh | 1838.000 mm; midpoint delta 0.000 mm (schematic) |
| D37 | Rear panoramic-opening header collar pair | 799-805 | Unverified; No rear opening header in old mesh | 802.000 mm; midpoint delta 0.000 mm (schematic) |
| D38 | Upper inboard A-pillar/cowl flange hole pair | 1442-1448 | Unverified; Legacy hinge rail center span 1706 (+261), not hole centers | 1445.000 mm; midpoint delta 0.000 mm (schematic) |
| D39 | Lower left inboard A-pillar/cowl hole to upper right | 1469-1475 | Unverified; No corresponding inner flange holes | 1472.000 mm; midpoint delta 0.000 mm (schematic) |
| D40 | Lower inboard A-pillar/cowl flange hole pair | 1446-1452 | Unverified; No corresponding inner flange holes | 1449.000 mm; midpoint delta 0.000 mm (schematic) |

## Geometry decisions

- **Roof and cabin ring:** removed the misplaced mid-opening transverse bar, shifted its stable assembly to the rear panoramic opening boundary, brought the glass seam into alignment, retained the separate rear hatch header, and added inner rail flanges. D35-D37 drive the front and aft schematic collar spans and diagonal. D38-D40 constrain a new inboard cowl-side reinforcement, not the exterior pillar width. Source: collision plates 07/08. Original assembly keys and offsets retained.
- **Chassis:** center underbody plate and ribs now terminate ahead of the forward rear-casting opening, with sill extensions spanning around it. D07-D09 constrain structural collars on the inner sills. Independent body shell, battery and detachable subframe remain distinct.
- **Rear casting:** lower-face reference shows a forward open section, ribbed middle tray and open aft U-shaped bay. Replaced the broad continuous rear slab with shaped side webs, crossmembers, triangulated ribs, and a localized raised central tray. Not a factory casting mesh. D10-D15 and D29-D34 are unverified, since the exact casting-hole shapes and positions have not been reproduced.
- **Pack mounting:** interpreted eight visible side mounting points on the example side-fastener photo as illustrative eight-boss array at each sill, with flange and bolt heads belonging to the removable pack. Distinct lowered protection strips reach 167 mm while the main tray bottom is 175 mm; the service ride-height check points (184/182 mm) are not inferred from overall clearance and actual pack mounting height is still unknown. Internal module/harness anchors and narration preserved.
- **Suspension:** retained front double wishbone and separate rear coil/damper; formed the spring pocket and upper mounting seat on the fixed cast web without changing wheel center, drive shaft or motion keys. No claim of measured pickup coordinates or force model.
- **Cabin:** added seat rail feet, matching structural crossmembers and riser attachments. Five-seat occupant headroom/legroom/shoulder/hip dimensions are not seat geometry measurements; retained the existing cabin packaging as an estimate rather than forcing seat mesh sizes to occupant room figures.

All generator coordinates are millimeters: +X rear, +Y up, +Z left. Unreal cm = (-X,-Z,Y)/10. Reference envelope 4790 x 1920 x 1624; wheelbase 2890, both tracks 1636, nominal 19-inch tire diameter 712.1. Existing automated envelope checks are retained. Rendering and asset staging do not prove actual vehicle cross-sections, clearance, crash behavior, VIN-specific variant or safe servicing.

## Source crosswalk

- `01_Scale_drawings/02_Underbody_points.jpg` through `08_A_pillar_cross_car_points.jpg`: collision source ID, all 40 pairs.
- `03_Body_structure/02_Body_from_above.jpg`, `03_Body_from_below.jpg`, `14_Rear_casting_lower_face.png`: source IDs materials and cast, official [body materials](https://service.tesla.com/docs/BodyRepair/Body_Repair_Procedures/Model_Y_2025/en-us/GUID-B4A61C9E-4CE2-4D9A-B9B3-B6D74EEFE038.html) and [one-piece rear casting](https://service.tesla.com/docs/BodyRepair/Body_Repair_Procedures/Model_Y_2025/en-us/GUID-0ACD3001-0249-402D-84F8-A6076E8E3B09.html).
- `08_Battery_and_charging/03_Pack_side_fasteners.jpg`: source ID hv, example side-fastener array. No actual bolt spacing extracted. `01_Scale_drawings/09_Coil_ride_height_reference_points.png`: source ID alignment, measure separately from overall ground clearance.
- `06_Wheels_and_suspension/16_Spring_pocket_in_lower_arm.jpg`: source ID spring, rear spring support relationship. `05_Cabin_and_restraints/12_Seat_rail_mounting_points.jpg`: source ID frontSeat, seat-to-floor support relationship.

Next step: obtain actual CAD or measured XYZ hole centers from the target production vehicle to verify the remaining 31 spans independently. Do not derive the missing coordinates from the illustration pixels or use this model for physical service.

## Verification

Compare the pre-refinement and post-refinement Unreal captures at matching scripted camera shots. The five-language UI, narration tracks, film timing, part keys and selection interactions are retained. See [Verification](Verification.md) for the exact build and runtime check results.


[Assembled and exploded before/after captures](AuditStructure.jpg) | [Chassis, pack, cabin and suspension before/after captures](AuditInterfaces.jpg)
Baseline: Saved/Proof-20261228-111532-039. Refined final package: Saved/Proof-20261228-113711-145. Both suites passed 39 matching camera views; six paired views were visually reviewed.