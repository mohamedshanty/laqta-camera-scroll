# LAQTA X1 camera model

File: `public/models/laqta-x1.glb`

## Source and license

| Field | Value |
| --- | --- |
| Base model | `camera.glb`, supplied by the site owner on 26 Dec 2026 |
| Original author | Unknown |
| Original source URL | Unknown |
| Original license | Unknown, not verified |
| Original markings | Nikon / NIKKOR / D-series badge and "VR" in the color texture |
| Changes made here | All Nikon and NIKKOR markings removed from the texture and replaced with LAQTA / X1. Mesh split into named parts. Added lens glass, 5 lens elements, a 9-blade aperture, reflex mirror, sensor and sensor mount, main board, processor, battery, battery door, LCD panel and screen hinge. Materials rebuilt as PBR. |
| Date | 26 Dec 2026 |

The license of the base geometry is not known. Before a commercial launch, either confirm the
license with whoever made the base model, or swap it for a model with a documented commercial
license. The part names below are the contract the site code depends on, so a replacement model
only needs the same node names.

Attribution: none known. If the original author is identified, credit them here and in the site footer
if their license requires it.

## Weight

| Stage | Size |
| --- | --- |
| Original `camera.glb` (2 meshes, PNG base color only) | 3.50 MB |
| After split + added parts, uncompressed PNG | 8.0 MB |
| Final (Meshopt geometry, WebP textures, 2048 max) | 0.73 MB |

About 74k triangles, 82 meshes, 26 materials. KTX2 was not used because the KTX tools were not
available in the build environment; WebP is used instead. Loading needs three's `MeshoptDecoder`.

## Node names

```
LaqtaX1
  body (shell incl. grip, top plate, prism housing; screenBay inside)
  dialsAndButtons / modeDial, commandDial, powerSwitch, topLcd, buttons, lensRelease
  shutterButton, hotShoe, strapLugs, viewfinder
  screen (frame + screenLcd) / screenHinge
  batteryDoor
  lens / lensBarrel, focusRing, zoomRing, lensElements/lensElement0..4 + lensElementRear,
         apertureBlades/bladePivot0..8, lensGlassFront
  internals / reflexMirror, sensorMount, sensor, mainBoard, processor, battery
```

Body shell, grip, top plate and prism are one closed mesh in the base model, so they move as one
part (`body`).

## Exploded view

Each part that moves carries `extras.explode = [x, y, z]` (model units before the 0.1 root scale)
and optionally `extras.explodeRot = [x, y, z]` in radians. Exploded position = assembled
position + explode × t. `apertureBlades/bladePivotN` rotate around their pivot on Z to open or close
the iris.

## Rebuilding

`tools/model-pipeline/` holds the scripts used: `retex.js` (logo replacement), `split.mjs` (split into
loose parts), `build.js` + `preview.html` (adds parts, names nodes, exports GLB in a browser), then
`gltf-transform optimize --compress meshopt --texture-compress webp --join false --flatten false
--instance false --palette false --simplify false`.
