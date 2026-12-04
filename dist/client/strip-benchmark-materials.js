var e=Object.defineProperty;var t=(o,a)=>e(o,"name",{value:a,configurable:!0});export function isStripBenchmark(o){return o==="NGA14-259847"||o==="NGA14-524433"}t(isStripBenchmark,"isStripBenchmark");export const benchmarkMaterialGLSL=`
float jcBenchmarkGlass(vec3 photo){
 float luminance=dot(photo,vec3(0.2126,0.7152,0.0722));
 float warmStone=smoothstep(0.015,0.12,photo.r-photo.b);
 return (1.0-smoothstep(0.045,0.24,luminance))*(1.0-warmStone*0.75);
}
float jcBenchmarkRoughness(vec3 photo){
 return mix(0.82,0.24,jcBenchmarkGlass(photo));
}
`,cityFacadeMaterialGLSL=`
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
