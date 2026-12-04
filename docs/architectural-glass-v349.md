# Camera-correct architectural glass

The closest visible entrance now receives a planar reflection rendered from a mirrored camera, with oblique clipping at the glass plane. View position and projection determine the reflected perspective. The existing environment probe remains in use across the rest of the city. The nearby door material also uses physical transmission, IOR, thickness and attenuation, exposing actual reception and seating geometry behind the glass.

Only one nearby entrance activates this pass at a time. Balanced uses a 512-square reflection target, HD 1024, and reduced GPU profiles 256. Reduced profiles retain planar reflections without the extra physical transmission pass. CPU rendering retains its supported fallback. Mirror captures hide their own surface and restore framebuffer, viewport, tone mapping, scissor, XR and shadow state. Cube-probe captures hide the active transmissive surface to prevent nested transmission work.

The mirrored-camera and oblique clipping approach follows the official [Three.js r160 Reflector](https://github.com/mrdoob/three.js/blob/r160/examples/jsm/objects/Reflector.js). These are scene-rendered planar reflections and screen-space physical transmission, not ray tracing. Photographic characters remain directional sprites and do not yet have full 3D appearance from every reflected view.
