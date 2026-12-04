Checkpoint 2: live glass reflections

Reflective glass, polished metal and distant facade batches now receive an actual cube capture of the current 3D scene. The capture contains the buildings, sky, vehicles and characters around a probe near the player. PBR Fresnel and roughness determine how the captured scene appears as the camera moves.

The runtime captures one cube face at a time and prefilters the completed cubemap for glass and metal. Mobile and performance modes use 64px faces; higher quality uses 128px. Captures refresh after movement, lighting changes and a bounded time interval. All framebuffer, viewport, scissor, tone mapping, XR and shadow settings are restored after each capture. CPU Canvas2D retains its compatible fallback.

These are scene-rendered environment reflections, not ray tracing or a separate planar mirror on every window. A shared local probe approximates spatial parallax across distant facades. Stats expose actual completed captures, rendered faces, material count and errors.
