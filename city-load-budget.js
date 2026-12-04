const components={SCALAR:1,VEC2:2,VEC3:3,VEC4:4};
const widths={5120:1,5121:1,5122:2,5123:2,5125:4,5126:4};
export function tileLoadCost(g){
 let bytes=0;
 for(const a of g.accessors||[])bytes+=a.count*(components[a.type]||1)*(a.extras?.jcEncoding?4:(widths[a.componentType]||4));
 return {bytes,materials:g.materials?.length||0,objects:(g.nodes?.length||0)+(g.meshes||[]).reduce((n,m)=>n+m.primitives.length,0)};
}
export function cityLoadLimits(mobile,memory){
 const low=mobile||(Number.isFinite(memory)&&memory<=4);
 return {bytes:(low?64:192)*1048576,materials:low?1800:8000,objects:low?4000:18000};
}
export function admitCityTile(used,cost,limits,{forceAll=false}={}){
 // Full-world loading is an explicit player request. Device profiles remain
 // recommendations for streamed detail, not an alternate completion target.
 for(const key of ['bytes','materials','objects'])if(!Number.isFinite(used[key])||used[key]<0||!Number.isFinite(cost[key])||cost[key]<0)throw Error('Invalid detailed city resource accounting.');
 if(forceAll)return;
 if(['bytes','materials','objects'].some(key=>used[key]+cost[key]>limits[key])){
  const error=Error('Detailed city exceeds the recommended device resource budget.');error.code='CITY_MEMORY_BUDGET';throw error;
 }
}
