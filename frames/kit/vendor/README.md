# Three.js in Sodium Frames

[Three.js r180](https://github.com/mrdoob/three.js/tree/r180) is bundled as one local ES module for offline viewing. The [MIT license](./three-LICENSE.txt) covers Three.js and the included add-ons. The module exports the core, WebGL renderer, RoundedBoxGeometry, GLTFLoader, GLTFExporter, mergeGeometries and mergeVertices.

For TypeScript tooling, use @types/three 0.180.0. The public declaration next to the module points to those types. The browser and renderer use the vendored JavaScript directly.

To reproduce the module, bundle this entry against three 0.180.0 in ES module library mode using Vite 8.4.1 with an ES2022 target.

```js
export * from "three"
export { RoundedBoxGeometry } from "three/addons/geometries/RoundedBoxGeometry.js"
export { GLTFLoader } from "three/addons/loaders/GLTFLoader.js"
export { GLTFExporter } from "three/addons/exporters/GLTFExporter.js"
export { mergeGeometries, mergeVertices } from "three/addons/utils/BufferGeometryUtils.js"
```

## Reuse the rig

`sodium frames init kiln-turn --cast dive-timer --pose Surface --turn 4 --scale 1.2` uses the kit watch as the subject. `--pose` accepts a sample name or normalized time. For a new mesh, replace `--cast` and `--pose` with `--object product.glb`. Use a self-contained GLB with embedded textures. The holder fits its bounding box, adjusts its orientation and scale, and drives its motion.

`sodium frames render dive-timer watch.glb --animate` exports the posed model with transform tracks and a camera. The environment, studio lighting and canvas finishing belong to the rendered movie. Supply lighting in the destination renderer.
