# Phase 2 | Engineering fit and interface refinement

Target: 2026 U.S. Model Y Premium AWD, five seats, left-hand drive, 19-inch Crossflow. Source pack: `Juniper_2026_Phase_2.zip`, extracted locally outside Git. Read `PHASE_2.md`, `MODELING_GUIDE.md`, `11_Engineering/phase2_metrics.csv`, and the original sections indexed by `13_Sources/phase2_figures.csv` before changing geometry.

## Pass 2A: glass, pack and cabin

The previous windscreen, fixed roof pane and rear pane shared coincident edges, obscured by black trim. The updated mesh uses independent top surfaces, local tangent/normal offsets, edge returns and recessed backing. A painted roof-side lip follows the original rail and moves with its rail assembly. The one-piece panoramic opening remains unobstructed.

| Source section / exported sample | Target gap mm | Measured gap mm | Target flush mm | Measured flush mm |
| --- | ---: | ---: | ---: | ---: |
| E014 windscreen / roof centerline | 3.30 | 3.309 | -1.00 | -0.969 |
| E013 roof / left outer rail, mid-length | 6.25 | 6.246 | +3.40 | +3.401 |
| E013 roof / right outer rail, mid-length | 6.25 | 6.246 | +3.40 | +3.401 |
| E328 roof / liftgate glass centerline | 6.30 | 6.300 | 0.00 | -0.014 |

All sampled gaps and signed steps fall within the respective OEM published ranges. These are the exported reconstruction's local section samples, not production part inspection. The pane edge thickness, rail lip profile, and sealing geometry are illustrative; the source figure's 2.25 mm inner radius is not independently verified. Rear moving window fit and roof rack indexing were subsequently addressed in Pass 2B.

- **Battery pack:** a central longitudinal ski cover with four modeled center fastener heads follows figure 19/02. Width and hole spacing are illustrative, and not the total pack attachment count. The existing eight-per-side model and 167 mm overall clearance remain unchanged. Do not infer the 184/182 mm service-point heights from the clearance. The rear triangular shear plates and forward bracket remain to be matched to actual assembly interfaces.
- **Rear seating:** retain a single cushion over the 60% left / 40% right backrest and underframe. Separate support rails and five / four schematic attachment pads follow figures 20/02, 20/04 and 20/08. Frame dimensions, anchors, and the seat-way split are illustrative; the original selection key and exploded transform remain unchanged. No folding mechanism or seat collision envelope was verified.
- **Regression checks:** all 30 Node tests passed, with 201 assembly keys in 12 groups. The nine existing collar spans remain within ranges; 31 of the 40 body fixture spans remain unverified. The new checks measure actual exported upper-surface vertices and count four ski fastener heads. No timeline, motion key, localization, caption, narration or path changes were made.

## Pass 2B: side glazing and rack indexes

The moving rear glass and fixed quarter pane now have physically separated mesh surfaces, with recessed weatherstrip rather than an overlaid cylinder hiding the quarter seam. At the B-pillar, the rear pane ends at the applique with a local 8 mm target and no assumed step. The source specification is LH; RH is a mirrored reconstruction. The side trim and 201 assembly keys, descriptions, transforms, motion, optics and all tour paths are preserved.

| Junction | Nominal gap / flush mm | Exported gap / flush mm |
| --- | ---: | ---: |
| LH rear raised glass to B-pillar applique | 8 / 0 | 7.999 / +0.104 |
| LH rear raised glass to fixed quarter glass | 8 / 0 | 8.000 / +0.005 |
| RH mirrored applique fit | 8 / 0 (mirrored) | 7.999 / +0.104 |
| RH mirrored quarter fit | 8 / 0 (mirrored) | 8.000 / +0.005 |

The LH sampled magnitudes stay within 6.25-9.75 mm gap and +/-2 mm flush. Four visual roof marks trace the curved glass edge: 227.24 mm from the front and 412.48 mm from the rear on both sides, against targets of 227 and 412 mm. These mark positions do not define mounting hole or bolt geometry. Their color, shape, seal section and the other side glazing dimensions remain illustrative. Measurements are sampled reconstruction checks, not a continuous fit map or actual vehicle inspection. All 34 Node checks pass; 1,185,803 vertices and 1,751,900 triangles.

## Next evidence-driven passes

1. Rear glass: compare the actual seal cross-section, raised/lowered travel and end-to-end clearances; RH exact tolerances, edge return, and hardware remain unverified.
2. Rear casting and wheelhouse: match the actual aperture, ribs and fork geometry; identify fixture landmarks independently, and compare arch heights in the same simulated suspension condition before changing the silhouette.
3. Battery-to-cradle joints: shape the rear shear plates and front support bracket against the installed views; distinguish six visible joints from unknown mounting coordinates. Retain pack/structure/cradle ownership and avoid overclaiming hardware variants.
4. Cabin trim and controls: verify the headliner opening, authentic dash layering and latch/seat frame interfaces. Preserve five-seat baseline and build-dependent variants.

Official references: [Premium roof glass](https://service.tesla.com/docs/ModelY/ServiceManual/2025/en-us/GUID-AA9E86C7-F06F-49A1-BB3E-EDEB65D95071.html), [service manual](https://service.tesla.com/docs/ModelY/ServiceManual/2025/en-us/index.html), [collision dimensional specifications](https://service.tesla.com/docs/BodyRepair/Body_Repair_Procedures/Model_Y_2025/en-us/GUID-C5797770-FD0F-4A21-90C1-FC4E47976C95.html), [original structural audit](StructuralAudit.md). The original source plates and photographs stay in the separate research folder, not in the public repository.
