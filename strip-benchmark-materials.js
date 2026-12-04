// One shared material classifier for the two detailed hotels and their far LODs.
// Photo-derived masks approximate glass; they are not measured facade PBR scans.
export function isStripBenchmark(id){
 return id==='NGA14-259847'||id==='NGA14-524433';
}
export const benchmarkMaterialGLSL=`
float jcBenchmarkGlass(vec3 photo){
 float luminance=dot(photo,vec3(0.2126,0.7152,0.0722));
 float warmStone=smoothstep(0.015,0.12,photo.r-photo.b);
 return (1.0-smoothstep(0.045,0.24,luminance))*(1.0-warmStone*0.75);
}
float jcBenchmarkRoughness(vec3 photo){
 return mix(0.82,0.24,jcBenchmarkGlass(photo));
}
`;

// Approximate finish from the existing facade photo, not a measured PBR scan.
// Exclude near-black trim and warm brick/stone from the pane mask. Ordinary
// windows stay subdued; only an already authored mirror finish goes below .58.
export const cityFacadeMaterialGLSL=`
float jcCityFacadeGlass(vec3 photo){
 float luminance=dot(photo,vec3(0.2126,0.7152,0.0722));
 float warmStone=smoothstep(0.015,0.12,photo.r-photo.b);
 float trim=smoothstep(0.008,0.032,luminance);
 return trim*(1.0-smoothstep(0.06,0.28,luminance))*(1.0-warmStone);
}
float jcCityFacadeRoughness(vec3 photo,float authored){
 float pane=authored<0.3?authored:max(authored,0.58);
 return mix(max(authored,0.86),pane,jcCityFacadeGlass(photo));
}
`;
