# Energy systems

This model follows the five-seat, left-hand-drive, North American 2026 Model Y Premium AWD. The mechanical parts in [Energy.mjs](../Tools/Energy.mjs) are original illustrations. They let the viewer trace energy and heat through the vehicle. They omit service details and cannot establish part fitment or safe isolation.

## What to follow in the cutaway

1. **Driving.** The battery controller monitors voltage, temperature and current. The main contactors connect the battery to a DC bus. Each drive unit has an inverter that converts this DC supply to controlled three-phase current. The motors deliver torque through their own reductions and differentials.
2. **Regeneration.** The road turns the wheels, and the active motor acts as a generator. Its inverter sends power toward the battery. A cold or nearly full pack may accept less power. Friction brakes dissipate energy the battery cannot recover.
3. **AC vs DC charging.** The left rear inlet uses the same two large power contacts for both modes. AC goes through the onboard charger in the power conversion system. For DC charging, conversion takes place in the station and the fast-charge contactor connects a separate path. The orange pair in the drawing ends at the ancillary bay, before the paths diverge.
4. **Heat.** Pumps circulate liquid coolant through the battery and powertrain. The Octovalve can reconfigure the loops. A radiator transfers heat to air. The electric compressor drives a separate refrigerant circuit in the heat pump. The two fluids exchange heat through metal surfaces and remain separate.
5. **Controls.** The low-voltage battery powers wake-up and control electronics. The power conversion system replenishes that supply. The liquid-cooled HW4 car computer interprets camera inputs for supervised driver assistance. The driver remains responsible.

## Follow the gear train

Open **Front motor** or **Rear motor** and press **D**. The numbers on the model match the three cards. Select a card or its number to inspect the part. Close the card to return to the comparison.

![Three labeled shafts in the front drive unit](Reduction.jpg)

1. The small gear on the rotor shaft turns nine times for each turn of the differential carrier.
2. The first gear pair reverses rotation. In this illustration the large intermediate gear turns three times in the opposite direction. Its smaller pinion turns with it.
3. The second gear pair reverses rotation again. The differential carrier turns in the original direction and allows the two wheels to turn at different speeds in a corner.

Hold **W** to compare revolutions per minute. Release it to slow down. A negative value means the shaft turns opposite the rotor. During regeneration the power flow reverses while the vehicle still moves forward. Press **E** to separate the parts and **A** to mesh them again. Press **D** to return to the full drive unit.

[Tesla's Model Y manual](https://www.tesla.com/ownersmanual/modely/en_us/GUID-E414862C-CFA1-4A0B-9548-BE21C32CAA58.html) lists a single-speed 9:1 transmission, an induction motor in front and a permanent magnet synchronous motor in back. The two 3:1 stages, tooth counts and component placements in [the model](../Tools/Axles.mjs) are illustrative. The display calculates carrier rpm from straight-line speed in metres per second divided by an assumed tire radius of 0.35605 m, multiplied by 60 / (2 pi). The shafts animate at 6% of the calculated speed for visibility. The demo assumes equal wheel speeds and no tire slip. It does not measure motor torque or the power split between axles.

## Compare lift-off braking

In **Cutaway**, leave the slider at 0% and press **B** to expose the brakes. Hold **W** to accelerate and release it. Press **L** to switch between the first two cases while the wheels turn. For the third case, restore regeneration and hold **S** while moving.

| Example | What the viewer shows |
| --- | --- |
| [Lift with recovery](Lift.jpg) | Green arrows head back toward the battery. |
| [Lift without recovery](NoRecovery.jpg) | Amber rings mark the calipers. The battery receives no energy. |
| [Stronger braking with recovery](Combined.jpg) | Green arrows and amber rings appear together. |

The US [Model Y manual](https://www.tesla.com/ownersmanual/modely/en_us/GUID-3DFFB071-C0F6-474D-8A45-17BE1A006365.html) explains that a cold or full battery can limit recovery and the regular brakes can maintain lift-off deceleration. This comparison holds the same illustrative deceleration in both lift examples. **L** selects a teaching case with zero acceptance. It does not imply that every cold or full battery blocks all regeneration. The rings indicate friction braking and do not estimate temperature, brake pressure or axle distribution. **R** or changing systems restores normal recovery.

## Look inside a wheel

In **Cutaway**, press **B** or choose **Reveal brakes**. Hold **W** to turn the wheels. The discs turn with their hubs while the calipers stay fixed to the uprights. Release **W** to follow energy back to the battery. Press **S** while moving for the stronger braking example. Press **B** again to restore the wheels.

![Brake assemblies in the interactive cutaway](Brakes.jpg)

The walkthrough removes the tires, rims and covers at 2:17.7 so the left rear caliper is visible when the narration introduces friction braking. This is an illustration. The car can use all four friction brakes. The overlay does not calculate torque distribution, pad contact, disc temperature or energy recovered.

Tesla's [Model Y braking explanation](https://www.tesla.com/ownersmanual/modely/en_us/GUID-3DFFB071-C0F6-474D-8A45-17BE1A006365.html), reviewed December 28, 2026, explains that battery conditions can limit regeneration and that conventional brakes can supplement it.

## Compare charging paths

Open **Charging**. Press **1** or **2**, or click a charging mode. Switching modes brings separated parts back together. Close any open part card to see the controls. Reset restores Home AC.

| Home AC | Fast DC |
| --- | --- |
| ![Home AC and the onboard charger](HomeAC.jpg) | ![DC charging through the fast-charge contactor](FastDC.jpg) |
| Blue marks AC supplied to the car. The onboard charger converts it to DC. | The station converts power before it reaches the inlet. A controlled switch connects the DC supply to the battery circuit. |

The solid line follows the center of the two formed busbars from the inlet to the ancillary bay. The dashed arrows show energy transfer to the highlighted part and then to a sample of cells. Green indicates DC on these two paths. The arrows illustrate function only. They omit internal busbar routing, voltage regulation, safety checks and switching sequences. The cell sample represents the pack as a whole.

The film starts at the shared inlet at 0:54, moves to onboard conversion at 0:59.8 and switches to station conversion at 1:05.7. The captions and route use the same playback clock, including when seeking backwards.

Tesla describes [onboard AC conversion](https://www.tesla.com/support/charging/onboard-charger) and lists the [power conversion system and fast-charge contactor for Model Y from model year 2026](https://service.tesla.com/docs/Public/prp/prp_my_01232025_en-us.pdf). Reviewed December 28, 2026. The drawing uses estimated component positions.

## Follow the coolant lines

Choose **Thermal system** and press **A** to assemble the model. In this V2 manifold and 3DU example, both long blue tubes follow the right edge of the pack. The supply runs to the power conversion system, then to the rear inverter and its oil heat exchanger. The return flows through the front inverter and its oil heat exchanger before reaching the manifold. The battery has a separate pump. The two dark hoses above the pack run to the computer housing. The heat spreaders remain visible inside the tray. During **Moving heat** (1:12 to 1:30), the camera orbits the assembled connections. Press **E** outside the film to separate the parts for inspection.

Blue chevrons follow the external drive coolant hoses. Green chevrons trace the separate battery circuit. Dashes mark the long runs behind the tray. Pulsing amber strokes mark heat transfer across the chiller, condenser and motor exchanger plates. The animation stops when you separate the assemblies. The [Phase 3 review](Phase3.md) explains the illustrated drive revision and measurement limits.

| Earlier thermal view | Connected assemblies |
| --- | --- |
| ![Hoses with hidden endpoints](CoolingBefore.jpg) | ![Drive cases, inverters, battery tray and car computer visible](Cooling.jpg) |

[Sections 1830 and 1840](https://service.tesla.com/docs/ModelY/ServiceManual/2025/en-us/index.html) list the powertrain lines, inverter-to-oil-cooler connections, battery plumbing, pumps and manifold. The [front heat exchanger](https://service.tesla.com/docs/ModelY/ServiceManual/2025/en-us/GUID-731C3614-8326-474B-809A-CB98A8EFB0CC.html) and [computer connections](https://service.tesla.com/docs/ModelY/ServiceManual/2025/en-us/GUID-12ACDC91-F022-4AAF-972E-B56BED8C989E.html) informed the receiving hardware. Reviewed December 28, 2026.

The schematic groups the drive-side connections on each cooler to show which units exchange heat. It simplifies the inverter plumbing and omits internal channels and individual valve states. The geometry tests check 12 modeled hose ends against their fittings in millimetres. Four connect to the oil heat exchangers, four to the inverters, two to the power conversion system and two to the computer housing. The positions and radii are design estimates.

## Tesla references

| Source | What it establishes |
| --- | --- |
| [Model Y, 2025+ North American owner's manual, Subsystems](https://www.tesla.com/ownersmanual/modely/en_us/GUID-E414862C-CFA1-4A0B-9548-BE21C32CAA58.html) | Liquid-cooled lithium-ion traction battery, nominal **345 V DC**. Five-seat lithium-ion auxiliary battery, **15.5 V**, **6.9 Ah**. The [service electrical table](https://service.tesla.com/docs/ModelY/ServiceManual/2025/en-us/GUID-1508CEB8-96E9-4C0F-8C4E-E34047977250.html) lists 370 V nominal. The pack variant in this illustration is unverified. |
| [Electric vehicle components](https://www.tesla.com/ownersmanual/modely/en_us/GUID-8FA15856-1720-440F-838B-ACFBA8D7D608.html) | Five-seat layout, heat pump, dual drive units, battery, rear ancillary bay, HV cables, busbars and port. |
| [Model Y 2026+ propulsion-related parts](https://service.tesla.com/docs/Public/prp/prp_my_01232025_en-us.pdf) | Inverters, high-voltage controller, ancillary bay, fast-charge contactor, power conversion system (PCS), coolant hoses, supermanifold, fan and radiator. |
| [Model Y 2025+ service manual](https://service.tesla.com/docs/ModelY/ServiceManual/2025/en-us/) | Battery electrical components including shunt, pyro disconnect, main contactors, module links and busbars. See also section 1840 for the Octovalve, bottle and two coolant pumps, section 2110 for HW4 and the NACS charge-port entry. |
| [Power conversion system](https://service.tesla.com/docs/ModelY/ServiceManual/2025/en-us/GUID-BDE1BE54-57EB-4FBD-934C-DC047B6142F8.html) and [fast-charge cover](https://service.tesla.com/docs/ModelY/ServiceManual/2025/en-us/GUID-F173D5FE-EDA9-4E3B-B6D4-1371263CA0D4.html) | PCS inlet and outlet hoses, charge-port header, DC input and fast-charge busbar connections. |
| [Onboard charger](https://www.tesla.com/support/charging/onboard-charger) and [NACS AC/DC pin-sharing appendix](https://digitalassets.tesla.com/tesla-contents/image/upload/North-American-Charging-Standard-AC-DC-Pin-Sharing-Appendix) | AC conversion, shared power pins and separate DC switching. |
| [LHD HW4 computer](https://service.tesla.com/docs/ModelY/ServiceManual/2025/en-us/GUID-12ACDC91-F022-4AAF-972E-B56BED8C989E.html) and [supervised driving](https://www.tesla.com/support/fsd) | Bulkhead location near the glove box, two coolant connections, driver supervision. |

## Where the drawing is approximate

- **Cell sample.** The cutaway uses four longitudinal modules and a sample of 21 mm diameter, 70 mm tall cylindrical cans. [Tesla's introduction to the refreshed Model Y](https://www.tesla.com/learn/introducing-new-model-y) describes continuity in underlying battery technology. [Earlier Model Y pack comparisons](https://insideevs.com/news/563013/tesla-structural-battery-pack/) and [the vehicle variants in Table 1 of this battery study](https://athene-forschung.waf.rz.unibw-muenchen.de/doc/153584/153584.pdf) provide visual precedent. Multiple pack designs exist. No VIN-specific pack, cell supplier, chemistry subtype, series/parallel count or usable energy is inferred.
- **Coordinates.** All dimensions in the generator use millimetres. The origin is on the ground midway between axles, with X rearward, Y upward and Z toward the vehicle's left. The tray spans about 2,000 by 1,470 mm and starts 167 mm above the ground. That height uses the vehicle's published ground clearance as a modeling reference. [Tesla lists 6.6 in for Premium AWD](https://www.tesla.com/modely/premium). The tray dimensions and location of the lowest point are estimates.
- **Harness routing.** The front drive feed starts at the left rear pack connector. The compressor feed starts at the right rear connector. Both run through the center ski under the pack.
- **Visual conventions.** Orange identifies high voltage. Blue traces help distinguish coolant lines. Copper strips illustrate conductive connections. The exported `paths.front` and `paths.rear` run from battery to inverter, and `paths.charge` runs from inlet to pack. These centerlines follow the visual wiring. They show net energy transfer, independent of individual conductor polarity.
- **Detail limits.** The generated covers, seals, fasteners, cell links, heat spreaders, connector shapes, coolant routing and board components are illustrative. Some internal conductors and passages are omitted. The geometry does not encode torque limits, battery calibration, live voltages, thermal operating modes or AI inference. Tesla identifies high-voltage components as having no user-serviceable parts.
