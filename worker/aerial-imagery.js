// Las Vegas city tiles use a fixed EPSG:32611 1 km grid. Keeping the source
// extent server-side makes the aerial endpoint deterministic and bounded.
export const LAS_VEGAS_GRID={west:648949.782,south:3983561.814,tileMeters:1000,columns:35,rows:35};
export const AERIAL_IMAGE_SIZE=1536;

export function aerialTileBounds(id){
  const match=/^C(\d{2})_R(\d{2})$/.exec(String(id||''));
  if(!match)return null;
  const column=Number(match[1]),row=Number(match[2]);
  if(column>=LAS_VEGAS_GRID.columns||row>=LAS_VEGAS_GRID.rows)return null;
  const west=LAS_VEGAS_GRID.west+column*LAS_VEGAS_GRID.tileMeters;
  const south=LAS_VEGAS_GRID.south+row*LAS_VEGAS_GRID.tileMeters;
  return [west,south,west+LAS_VEGAS_GRID.tileMeters,south+LAS_VEGAS_GRID.tileMeters];
}

export function aerialServiceUrl(id){
  const bbox=aerialTileBounds(id);
  if(!bbox)return null;
  const url=new URL('https://apps.geo.fpac.usda.gov/geo-imagery/rest/services/naip/conus_naip/ImageServer/exportImage');
  url.search=new URLSearchParams({f:'image',format:'jpg',bbox:bbox.join(','),bboxSR:'32611',imageSR:'32611',size:`${AERIAL_IMAGE_SIZE},${AERIAL_IMAGE_SIZE}`,interpolation:'RSP_BilinearInterpolation'}).toString();
  return url;
}
