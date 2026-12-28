# Chassis and drive units

[Axles.mjs](../Tools/Axles.mjs) builds the mechanical illustration for the North American five-seat, left-hand-drive Model Y Premium AWD, 2026 model year. The generator creates its own geometry from dimensions and visual references. The model explains how parts work together. It does not establish VIN-specific fitment, crashworthiness or service clearances.

## What to look for

1. **Trace torque from the orange leads.** Each drive unit has a separate inverter. Its switches create alternating current in three sets of stator windings. The rotating magnetic field acts on two different rotor designs. In the front induction motor the field must move relative to the conductive cage to induce current and produce torque. In the rear motor the magnets rotate in step with the field.
2. **Look along the motor shaft.** A small gear drives the larger gear on the intermediate shaft. A second pinion on that same shaft turns the differential. Together these meshes trade rotational speed for torque. The two axles have separate electric drives, so there is no mechanical propeller shaft running through the battery.
3. **Follow a halfshaft to a hub.** The differential allows the two wheels of an axle to turn at different speeds. Constant velocity joints transmit torque while accommodating wheel movement. The disc and hub turn together. The caliper stays on the upright.
4. **Reverse the energy path during deceleration.** Wheel rotation can drive a motor as a generator. The inverter routes electrical power back toward the battery. Friction brakes dissipate energy as heat when more braking is needed or when the battery cannot accept all the available power. See [Energy systems](Energy.md).
5. **Compare the suspension corners.** The front spring surrounds the damper and the steering tie rod connects to the upright. At the rear the lower aft link carries the spring and has a separate damper attachment. The stabilizer bars couple motion across each axle.

## Trace the steering and compare corners

Open **Chassis & brakes**. Press **1** and follow the numbers from the wheel through the column to the steering gear. The pinion converts rotation to sideways rack travel. The electric motor assists the driver. Tie rods carry that motion to the steering arms on both front uprights. Each upright has a separate **4** marker. Choose either marker to read about that side.

![Steering wheel, column, rack and both uprights](Steering.jpg)

Press **2** to see the left front corner and **3** for the left rear. Look for the front spring around the damper and the separate rear spring on a lower link. The spring supports the vehicle. The damper controls how fast the suspension compresses and rebounds.

| Left front | Left rear |
| --- | --- |
| ![Front wishbone and coilover](FrontCorner.jpg) | ![Rear spring and damper](RearCorner.jpg) |

Click a marker to read about a part. Press **F** to isolate it, then **Esc** to close its card. Use **E** to separate the groups, **A** to reassemble, and **0** to restore the full chassis. Press **4** to inspect the [body-in-white and its separate structural assemblies](Structure.md). The views show connections and assembly relationships. They omit neighboring hardware for clarity and do not simulate steering angles, loads or suspension travel. The [steering gear procedure](https://service.tesla.com/docs/ModelY/ServiceManual/2025/en-us/GUID-B853D624-DB89-41F6-8B07-09CDA404229F.html) identifies the column and both tie rods. The node tests check the exported illustration's interface locations in millimetres, independent of Tesla service tolerances.

## Published inputs

| Input | Value used | Tesla reference |
| --- | --- | --- |
| Overall envelope | 4,790 mm long, 1,920 mm wide excluding mirrors, 1,624 mm high. Front and rear overhangs are 889 and 1,011 mm. | [Dimensions, Premium 5-seat and 7-seat table](https://www.tesla.com/ownersmanual/modely/en_us/GUID-1E76B638-7B12-4D9A-8767-94B7F1E92A0E.html) |
| Wheel placement | 2,890 mm wheelbase, 1,636 mm front and rear track. Published unladen clearance is 167 mm. | [Dimensions](https://www.tesla.com/ownersmanual/modely/en_us/GUID-1E76B638-7B12-4D9A-8767-94B7F1E92A0E.html) |
| Wheels and tires | 19 x 9.5J wheels, 45 mm offset, 255/45R19 front and rear. Five spokes and a separate aerodynamic cover. | [Wheel and tire specifications](https://www.tesla.com/ownersmanual/modely/en_us/GUID-FDDB10EF-FFA9-46EB-B8CC-03614AE92B6B.html), [exposed Crossflow rim](https://shop.tesla.com/product/model-y-19_-crossflow-wheel-cap-kit), [detachable cover](https://shop.tesla.com/en_ca/product/model-y-19_-crossflow-wheel-cover) |
| Motor and gearbox | Liquid-cooled AC induction front motor, permanent magnet synchronous rear motor. Single-speed 9:1 fixed reduction. | [Subsystems, motors and transmission](https://www.tesla.com/ownersmanual/modely/en_us/GUID-E414862C-CFA1-4A0B-9548-BE21C32CAA58.html) |
| Brakes | Ventilated front disc 355 mm diameter by 25 mm thick when new. Rear disc 335 mm by 20 mm. Electric parking brake in rear caliper. | [Subsystems, brakes](https://www.tesla.com/ownersmanual/modely/en_us/GUID-E414862C-CFA1-4A0B-9548-BE21C32CAA58.html) |
| Steering and suspension | Electrically assisted rack and pinion. Independent front double wishbone, rear multi-link, coil springs, telescopic dampers and stabilizer bars. | [Subsystems, steering and suspension](https://www.tesla.com/ownersmanual/modely/en_us/GUID-E414862C-CFA1-4A0B-9548-BE21C32CAA58.html) |

## Service illustrations

The following 2025+ Model Y references inform assembly relationships. Tesla's photographs and drawings remain on Tesla's site.

- The [front frame rail](https://service.tesla.com/docs/BodyRepair/Body_Repair_Procedures/Model_Y_2025/en-us/GUID-D785C19F-8E58-4B8B-8832-FB97366AF9F7.html) and [cast rear rail](https://service.tesla.com/docs/BodyRepair/Body_Repair_Procedures/Model_Y_2025/en-us/GUID-9A1F8C82-7F2A-4A12-A39F-A80A3FD9A561.html) illustrate the load paths simplified here as rails, towers, rockers and crossmembers.
- The [front drive unit](https://service.tesla.com/docs/ModelY/ServiceManual/2025/en-us/GUID-17E465FB-B1BF-47D6-8977-D0F256D9A993.html) and [rear drive unit](https://service.tesla.com/docs/ModelY/ServiceManual/2025/en-us/GUID-07FD512A-0BEB-4ABB-925A-1F94FBA15A51.html) show halfshaft interfaces, mountings, inverter connections and coolant plumbing. The rear procedure depicts one high-current 3DU variant. The illustration does not identify a specific vehicle's drive unit code.
- The [steering gear](https://service.tesla.com/docs/ModelY/ServiceManual/2025/en-us/GUID-B853D624-DB89-41F6-8B07-09CDA404229F.html), [upper arm](https://service.tesla.com/docs/ModelY/ServiceManual/2025/en-us/GUID-2919190A-2EA3-48F8-914D-282019299FBA.html) and [rear subframe](https://service.tesla.com/docs/ModelY/ServiceManual/2025/en-us/GUID-39A9EE1C-D3DC-48E0-A6AE-9294231E8BE6.html) show pivot and linkage relationships.
- The [general suspension table](https://service.tesla.com/docs/ModelY/ServiceManual/2025/en-us/GUID-B9007C58-8E32-477A-9C1E-8A6992CAE5B4.html) calls the rear spring and damper coaxial. This model follows the more specific [rear spring photographs and steps 9 through 13](https://service.tesla.com/docs/ModelY/ServiceManual/2025/en-us/GUID-CE51001D-FEAD-4DE7-8C57-C816FD7ADB1F.html) and [rear damper procedure](https://service.tesla.com/docs/ModelY/ServiceManual/2025/en-us/GUID-263F3B76-62DC-46FC-A437-7537F5B2D615.html) showing separate mountings.

## Calculations and limits

- Geometry coordinates use millimetres. The origin lies on the ground midway between axles. Positive X points rearward, Y upward, Z leftward. Wheel centres lie at X = ±1,445 mm and Z = ±818 mm. Their nominal unloaded height is (19 × 25.4) / 2 + 255 × 0.45 = **356.05 mm**. Tire deflection, pressure, wear and the effective rolling radius are outside the model.
- The illustrative gear pairs use 25 driving 75 teeth and 22 driving 66 teeth. The product (75 / 25) × (66 / 22) = **9** matches the published overall ratio. The tooth counts, modules, pressure and helix angles are modeling choices. For a wheel angle θ in straight-line rolling, the carrier turns by θ, the countershaft by −3θ and the motor shaft by 9θ. Pitch radii place the intermediate and motor axes respectively 132 mm and 243 mm beyond the axle centre toward the nearest bumper.
- Red and blue magnet sections indicate alternating polarity. Winding paths, cage bars, magnet layout, bearing details, rotor size, cooling passages, semiconductor layout and DC conductors are schematic. These colors and visible counts do not identify production materials, pole counts or switch counts.
- Wheel styling, hard points, bushings, underbody castings, rail sections, pipe runs and fasteners are visually estimated. Exploded offsets separate components for viewing. Intermediate positions can cross and do not define a disassembly procedure. The animation assumes straight rolling, with no left-to-right wheel speed difference, road-contact solution or suspension dynamics.
