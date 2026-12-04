# Ground imagery correction

The loader's overview fallback previously intercepted even the eleven aerial JPGs present in the published bundle because their paths were absent from the resource mapping. Registering those local resources restores their actual one-kilometer photographic coverage. Five additional USDA NAIP tiles cover the pyramid, central north Strip, gold towers, blue north tower and observation tower.

The imagery ships locally and requires no imagery request during gameplay for those areas. Source coordinates use the same EPSG:32611 grid as the terrain and building footprints. Existing geometry, terrain heights and ground collision remain unchanged. Assets retain their source JPEG bytes; no photographic ground detail is invented.

Sixteen small terrain meshes retain the exact 21 by 21 source elevation grids before detailed city tiles arrive. Each photograph is decoded sequentially and limited to 512 pixels in performance/mobile mode, or 1024 on desktop. Detailed terrain replaces its lightweight copy during streaming. Edge skirts close gaps at the coarse overview boundary, and a 35 by 35 coverage mask keeps the flat overview from covering lower real terrain.

The surrounding overview now follows elevations extracted from all 1,225 source tiles. Its binary height grid is only 39,778 bytes. Performance/mobile mode uses 9,800 overview triangles and desktop uses 39,200, preserving regional relief while staying within a bounded geometry budget. Shared samples match the photographic terrain to a tenth of a meter. The overview no longer needs a single guessed ground elevation.
