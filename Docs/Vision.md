# Cameras and supervised driving

The interactive illustration places cameras on the vehicle and draws paths to a representation of the car computer. It separates observation from control. A camera measures light. The controller still needs estimates of objects and free space before it can choose a path.

## Trace a camera signal

In **Cameras & AI**, select **Left pillar** to keep just that route lit. Choose **Inspect part** to see the lens, **Show system** to restore the signal diagram, then **Close** to compare all feeds. Left and right refer to the vehicle occupants. The two windshield cameras have separate labels so you can select either even when their markers nearly coincide.

Try the [liftgate camera](LiftgateTrace.jpg) next. The map makes room for the open card and keeps the selected signal clear of label boxes. Rotate the vehicle, inspect a lens, then choose **Show system** to return to that viewing angle. Zoom and pan reset on return.

At 2:24 in the walkthrough, the exterior camera paths illustrate the road scene. At 2:35.7, the green path draws attention to the cabin camera as the narration turns to driver monitoring. The emphasis changes with the lesson. It does not imply that the car switches off other cameras or uses every exterior feed for every feature.

The [camera locations](https://www.tesla.com/ownersmanual/modely/en_us/GUID-682FF4A7-D083-4C95-925A-5EE3752F4865.html) and [driver attention explanation](https://www.tesla.com/ownersmanual/modely/en_us/GUID-2CB60804-9CEA-4F4B-8B04-09B991368DC5.html) follow Tesla's US Model Y manual, reviewed December 28, 2026. The front fascia camera is equipment-dependent.

| One exterior signal | Driver attention at 2:38 |
| --- | --- |
| ![Left pillar camera linked to the computer](CameraTrace.jpg) | ![Driver monitor isolated in green during the walkthrough](DriverMonitor.jpg) |

## Inspect the optics

Press **/**, type **cabin camera**, then press **Enter**. The inspection view looks toward the lens at a slight angle, revealing the barrel and retaining rings. Orbit to see the housing. Choose **Show system** to locate the camera in the signal diagram. Repeat with **front bumper camera** or **reversing camera** to compare their orientations.

Each module stores an outward unit vector in the geometry export. The viewer uses it to place the inspection camera. The housings, seals, fasteners, iris, coatings and glass profiles are original illustrative geometry. Their dimensions, optical axes and relative angles are estimates. This visualization does not calculate a calibrated field of view, distortion, visibility or detection range.

The left image shows the original inspection angle facing the back of the housing. The right image shows the revised cabin camera with the inspection view aligned to the glass. Both are cropped from packaged Unreal captures.

![Original and revised cabin camera close-ups](CameraComparison.jpg)

[Full inspection view](CameraDetail.jpg)

## What the sensors observe

| Location | Role in this illustration |
| --- | --- |
| Two cameras near the mirror, facing forward | Road, vehicles, traffic control and lane context |
| Front fascia | Low, close view ahead of the bumper |
| Left and right door pillars | Lateral visibility at crossings |
| Left and right fenders | Side and rearward observations |
| Above the rear plate | Rear visibility |
| Above the mirror, facing inward | Driver attention, separate from outward scene perception |

[Tesla's camera map](https://www.tesla.com/ownersmanual/modely/en_us/GUID-682FF4A7-D083-4C95-925A-5EE3752F4865.html) and [the service drawing for the fascia camera](https://service.tesla.com/docs/ModelY/ServiceManual/2025/en-us/GUID-0405B39B-6BA1-4EBE-AFDE-E324F1FF0CB5.html) guide placement. The diagram uses a front-camera-equipped vehicle. Equipment and how software uses each camera may vary.

## How perception informs motion

1. **Images.** Consecutive images carry clues about motion and depth. A camera cannot directly read the distance or intention of an approaching pedestrian.
2. **Spatial estimates.** [Tesla's AI engineering overview](https://www.tesla.com/SI) describes image segmentation, depth estimation, object detection and combining several camera views into a common top-down representation. A partial view in one camera may line up with the same vehicle in another.
3. **Planning.** Consider a parked van hiding a crossing. Predictions about the visible van alone cannot resolve the occluded space. A planner can account for that uncertainty by reducing speed or leaving more room.
4. **Actuation.** A proposed motion can require a steering angle, reduced motor torque or braking. The motor controller and brake systems supply physical forces. The car computer cannot add tire grip.
5. **Supervision.** Low sun, a dirty lens, unusual road markings and unexpected behavior can invalidate estimates. [Tesla's supervised driving instructions](https://www.tesla.com/ownersmanual/modely/en_us/GUID-2CB60804-9CEA-4F4B-8B04-09B991368DC5.html) require an attentive driver prepared to take control.

The blue links illustrate data direction. The green cabin marker identifies the inward-facing camera. The paths do not trace physical cables, data buses or measured latency. This project runs no Tesla inference software, makes no connection to a car and records no video from the user's device. The steps explain functions at a conceptual level. Actual trained networks, calibration, signal routing and control policies are proprietary.
