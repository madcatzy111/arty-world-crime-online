# ArtyWorld Crime Online — Kheha Bang Phli V4

## Industrial-estate detail pass
Adds details to the existing procedural warehouse rows already defined in src/freshWorld.js.

### New visual details
- Loading-bay canopies and structural braces.
- Roller-shutter panels and side rails on both existing warehouse doors.
- Concrete dock bumpers and yellow safety bollards.
- Rooftop water tanks, ventilation stacks, and HVAC units.
- Thai/English warehouse fascia signs.

### Preservation and performance
- Reuses the exact existing warehouse plot-placement rules and coordinates.
- Does not replace warehouse body/roof meshes, roads, buildings, traffic, pedestrians, collision, physics, animations, player systems or World Builder.
- Repeated props use InstancedMesh; fascia signs share one CanvasTexture.
- The module is created after static batching and can be disabled independently with ?khehaV4=0.
- All objects are decorative and marked worldSolid:false.

## Reference
Game-scale interpretation of the owner-supplied aerial Kheha Bang Phli image and night gameplay style reference, 12 December 2026.
