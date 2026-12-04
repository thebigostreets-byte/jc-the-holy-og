// Deliberate source-feature corrections backed by dated orthographic evidence.
// These records affect rendered city geometry only; original source meshes and
// their IDs remain intact in the source inventory for audit and rollback.
export const SOURCE_FEATURE_DECISIONS=Object.freeze({
 'NGA14-369233':Object.freeze({
  sourceTile:'C15_R12',
  decision:'exclude-from-rendering',
  reviewedAt:'2026-11-05',
  reason:'The 2014 source extrusion occupies a landscaped island with no building roof in the 2024-05-16 USDA NAIP orthophoto.',
  sourceGeometry:{widthMetres:12.8546,depthMetres:24.2344,heightMetres:16.4435},
  evidence:{
   image:'world/quality-reports/strip-source-model-review/all-links/naip-2024/C15_R12.jpg',
   acquisitionDate:'2024-05-16',
   tileImageSha256:'1a91e5b99c4bf860ff4b6921614dd821da6c7e8e9babd7af50e864e38309d159',
   sourceImageName:'m_3611563_ne_11_060_20240516',
   service:'https://apps.geo.fpac.usda.gov/geo-imagery/rest/services/naip/conus_naip/ImageServer',
   review:'world/quality-reports/strip-source-model-review/route-runtime/NGA14-369233-aerial-check.jpg',
   reviewSha256:'14239313a477aee73a11e8709fc6bb661b913a8291d8197953e25d1367de5602'
  },
  limitation:'Imagery establishes that this source extrusion is not a roofed building at the captured date; it does not identify the parcel owner or infer any business identity.'
 })
});

export function sourceFeatureDecision(id,tileId){
 const decision=SOURCE_FEATURE_DECISIONS[id];
 return decision&&(!tileId||decision.sourceTile===tileId)?decision:null;
}

export function shouldRenderSourceFeature(id,tileId){
 return !sourceFeatureDecision(id,tileId);
}

export function sourceFeatureExclusionCount(tileId){
 return Object.values(SOURCE_FEATURE_DECISIONS).filter(decision=>decision.sourceTile===tileId&&decision.decision==='exclude-from-rendering').length;
}
