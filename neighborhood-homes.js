import {projectToUTM11} from './city-environment.js?v=bp1';
import {pointInRing} from './district-boundaries.js';
// A small, repeatable set of home styles for each two-kilometre neighborhood.
const FACADE_STYLES = ['stucco', 'concrete', 'brick', 'stone'];
const REGION_STYLES={
 resort:['stone','stucco','concrete'],commercial:['stucco','brick','concrete'],urban:['brick','stone','concrete'],
 'desert-tract':['stucco','stone','concrete'],historic:['brick','stone','stucco'],industrial:['concrete','stucco','brick'],
 suburban:['stucco','stone','brick'],'mature-residential':['brick','stone','stucco'],'planned-residential':['stucco','concrete','stone'],
 'roadside-commercial':['stucco','brick','concrete'],'hillside-villa':['stone','stucco','brick'],'modern-residential':['concrete','stone','stucco'],
 'resort-villa':['stone','stucco','concrete']
};

// Match GitHub's jc-building-skins.js kind-to-atlas assignments. Each list is
// the three deterministic facade variants available to that neighborhood.
export function neighborhoodFacadeAtlasVariants(zone){
  if(zone?.kind==='industrial')return [5,3,2];
  if(zone?.kind==='resort'||zone?.kind==='resort-villa')return [7,4,1];
  if(zone?.kind==='historic')return [1,0,3];
  if(zone?.kind==='modern-residential')return [4,3,6];
  if(zone?.kind==='commercial'||zone?.kind==='roadside-commercial')return [2,3,4];
  return [Number.isInteger(zone?.atlas)&&zone.atlas>=0&&zone.atlas<8?zone.atlas:6,0,4];
}

export function projectNeighborhoodZones(config,origin,bounds){
  if(config?.schema!=='jc-neighborhood-skin-zones-v1'||!Array.isArray(config.zones)||!Array.isArray(origin))return [];
  return config.zones.filter(zone=>typeof zone.name==='string'&&Number.isFinite(zone.lat)&&Number.isFinite(zone.lng))
    .map((zone,skinIndex)=>{const [east,north]=projectToUTM11(zone.lng,zone.lat),x=east-origin[0],z=origin[1]-north;
      const inMapBounds=!Array.isArray(bounds)||(east>=bounds[0]&&east<=bounds[2]&&north>=bounds[1]&&north<=bounds[3]);
      return {...zone,x,z,inMapBounds,skinIndex};});
}

export function nearestNeighborhoodZone(zones,x,z){
  if(!Array.isArray(zones)||!zones.length)return null;
  let nearest=null,distance=Infinity;
  for(const zone of zones){const dx=x-zone.x,dz=z-zone.z,d=dx*dx+dz*dz;if(d<distance){distance=d;nearest=zone;}}
  return nearest;
}

// A tile-local point and its equivalent coordinates in the shared scene and UTM grid.
export function tilePointCoordinates(section,origin,localX,localZ){
  if(!section?.bounds||!Array.isArray(origin)||![section.bounds[0],section.bounds[1],origin[0],origin[1],localX,localZ].every(Number.isFinite))return null;
  const easting=section.bounds[0]+localX,northing=section.bounds[1]-localZ;
  return {easting,northing,x:easting-origin[0],z:origin[1]-northing};
}

// Nearest style anchors are approximate art direction, constrained to the
// building's actual county community. They are not surveyed facade imagery.
function zoningStyle(feature){
  const zoning=String(feature?.zoning||'').toUpperCase();
  const result=(kind,palette,atlas)=>({name:`North Las Vegas zoning ${zoning}`,kind,palette,atlas,matchProvenance:'official-zoning-polygon',zoning,zoneNo:feature.zoneNo});
  if(/\bM-[123]\b/.test(zoning)||/\bMUD-E\b/.test(zoning))return result('industrial','steel',5);
  if(/\bC\/RC\b/.test(zoning))return result('resort','warm',7);
  if(/\bC-[123P]\b/.test(zoning)||/\bMUD-C\b/.test(zoning))return result('commercial','sand',2);
  if(/\bPSP\b/.test(zoning))return result('urban','stone',3);
  if(/\bR-E\b|\bR-EL\b|\bR-CL\b/.test(zoning))return result('desert-tract','buff',6);
  if(/\bR-4\b|\bR-3\b|\bR-A\b|\bRZ(?:13|25|50)\b|\bMUD-N\b/.test(zoning))return result('urban','stucco',3);
  if(/\bR-1\b|\bR-2\b|\bRZ6\b|\bRZ10\b/.test(zoning))return result('planned-residential','cream',6);
  return null;
}
function createZoningIndex(data,schema,origin,styleFor){
  if(data?.schema!==schema||data.projection!=='JC EPSG:32611 approximate affine'||!Array.isArray(data.origin)||!Array.isArray(origin)||data.origin.slice(0,2).some((v,i)=>!Number.isFinite(v)||!Number.isFinite(origin[i])||Math.abs(v-origin[i])>=0.01)||!Array.isArray(data.features))return null;
  const cellSize=1000,cells=new Map();
  for(const feature of data.features){
    const style=styleFor(feature);if(!style||!Array.isArray(feature.parts))continue;
    for(const part of feature.parts){
      const b=part.bounds;if(!Array.isArray(b)||b.length!==4||!b.every(Number.isFinite)||!Array.isArray(part.outer))continue;
      const item={part,style};
      for(let cx=Math.floor(b[0]/cellSize);cx<=Math.floor(b[2]/cellSize);cx++)for(let cz=Math.floor(b[1]/cellSize);cz<=Math.floor(b[3]/cellSize);cz++){
        const key=`${cx}:${cz}`;let bucket=cells.get(key);if(!bucket)cells.set(key,bucket=[]);bucket.push(item);
      }
    }
  }
  return (x,z)=>{
    const candidates=cells.get(`${Math.floor(x/cellSize)}:${Math.floor(z/cellSize)}`)||[];
    for(const {part,style} of candidates){
      const b=part.bounds;if(x<b[0]||z<b[1]||x>b[2]||z>b[3])continue;
      if(pointInRing(x,z,part.outer)&&!(part.holes||[]).some(ring=>pointInRing(x,z,ring)))return style;
    }
    return null;
  };
}
function createNorthLasVegasZoningIndex(data,origin){return createZoningIndex(data,'jc-nlv-zoning-polygons-v1',origin,zoningStyle);}
function hendersonZoningStyle(feature){
  const zoning=String(feature?.zoneCode||feature?.zoning||'').trim().toUpperCase();
  const result=(kind,palette,atlas)=>({name:`Henderson zoning ${zoning}`,kind,palette,atlas,matchProvenance:'official-zoning-polygon',zoning,zoneNo:feature.zoneNo});
  if(/^(IG|IL|IP)$/.test(zoning))return result('industrial','industrial',5);
  if(/^(CO|CA|CC|CH|CM|CN|CT|DX|MC|MN|MR)$/.test(zoning))return result('commercial','commercial',2);
  if(/^(RM-?\d+|RH-?\d+|RMH)$/.test(zoning))return result('urban','urban',3);
  if(/^(RS-?\d+|DR|PC|DH)$/.test(zoning))return result(zoning==='DH'?'desert-tract':'planned-residential',zoning==='DH'?'buff':'cream',6);
  if(zoning==='PS'||zoning==='DP')return result('urban','stone',3);
  return null;
}
function createHendersonZoningIndex(data,origin){return createZoningIndex(data,'jc-henderson-zoning-polygons-v1',origin,hendersonZoningStyle);}
function paradiseZoningStyle(feature){
  const zoning=String(feature?.zoneCode||feature?.zoning||'').trim().toUpperCase();
  const result=(kind,palette,atlas)=>({name:`Paradise zoning ${zoning}`,kind,palette,atlas,matchProvenance:'official-zoning-polygon',zoning,zoneNo:feature.zoneNo});
  if(/^(IP|IL|IH)$/.test(zoning))return result('industrial','industrial',5);
  if(/^(C-[123]|CG|CC|CR|CP|CU|CN|H-[12])$/.test(zoning))return result('commercial','commercial',2);
  if(/^RM\d+$/.test(zoning))return result('modern-residential','concrete',4);
  if(/^RS\d+(?:\.\d+)?$/.test(zoning))return result('suburban','stone',6);
  if(/^R-/.test(zoning))return result('planned-residential','cream',6);
  if(zoning==='PF')return result('urban','stone',3);
  return null;
}
function createParadiseZoningIndex(data,origin){return createZoningIndex(data,'jc-paradise-zoning-polygons-v1',origin,paradiseZoningStyle);}
function lasVegasZoningStyle(feature){
  const zoning=String(feature?.zoneCode||feature?.zoning||'').trim().toUpperCase();
  const result=(kind,palette,atlas)=>({name:`City of Las Vegas zoning ${zoning}`,kind,palette,atlas,matchProvenance:'official-zoning-polygon',zoning,zoneNo:feature.zoneNo});
  if(zoning==='M'||/^M-/.test(zoning))return result('industrial','steel',5);
  if(/^C-/.test(zoning)||/^T[56]-/.test(zoning)||/^U\((?:M|ML|TC|SC|DR|GC)\)$/.test(zoning))return result('commercial','sand',2);
  if(/^T[34]-/.test(zoning)||/^U\((?:O|PF|PROS|L|PCD)\)$/.test(zoning)||/^P-C$/.test(zoning))return result('urban','stone',3);
  if(/^R-/.test(zoning)||/^PD$/.test(zoning)||/^P-R$/.test(zoning)||/^T3-N/.test(zoning)||/^T4-N/.test(zoning)||/^T4-MS/.test(zoning))return result('planned-residential','cream',6);
  if(zoning==='P-O'||zoning==='N-S')return result('urban','stone',3);
  return null;
}
function createLasVegasZoningIndex(data,origin){return createZoningIndex(data,'jc-las-vegas-zoning-polygons-v1',origin,lasVegasZoningStyle);}
function springValleyZoningStyle(feature){
  const zoning=String(feature?.zoneCode||feature?.zoning||'').trim().toUpperCase();
  const result=(kind,palette,atlas)=>({name:`Spring Valley zoning ${zoning}`,kind,palette,atlas,matchProvenance:'official-zoning-polygon',zoning,zoneNo:feature.zoneNo});
  if(/^(IP|IL|IH|M-[123])$/.test(zoning))return result('industrial','industrial',5);
  if(/^(C-[123P]|CG|CC|CR|CP|CU|CN|H-[12])$/.test(zoning))return result('commercial','commercial',2);
  if(/^RM\d+$/.test(zoning))return result('modern-residential','concrete',4);
  if(/^RS\d+(?:\.\d+)?$/.test(zoning))return result('suburban','stone',6);
  if(/^R-/.test(zoning)||/^P-R$/.test(zoning))return result('planned-residential','cream',6);
  if(zoning==='PF'||zoning==='P-C')return result('urban','stone',3);
  return null;
}
function createSpringValleyZoningIndex(data,origin){return createZoningIndex(data,'jc-spring-valley-zoning-polygons-v1',origin,springValleyZoningStyle);}
function sunriseManorZoningStyle(feature){
  const zoning=String(feature?.zoneCode||feature?.zoning||'').trim().toUpperCase();
  const result=(kind,palette,atlas)=>({name:`Sunrise Manor zoning ${zoning}`,kind,palette,atlas,matchProvenance:'official-zoning-polygon',zoning,zoneNo:feature.zoneNo});
  if(/^(IP|IL|IH|M-[123])$/.test(zoning))return result('industrial','industrial',5);
  if(/^(C-[123P]|CG|CC|CR|CP|CU|CN|H-[12])$/.test(zoning))return result('commercial','commercial',2);
  if(/^RM\d+$/.test(zoning))return result('modern-residential','concrete',4);
  if(/^RS\d+(?:\.\d+)?$/.test(zoning))return result('suburban','stone',6);
  if(/^R-/.test(zoning)||/^P-R$/.test(zoning))return result('planned-residential','cream',6);
  if(zoning==='PF'||zoning==='P-C')return result('urban','stone',3);
  return null;
}
function createSunriseManorZoningIndex(data,origin){return createZoningIndex(data,'jc-sunrise-manor-zoning-polygons-v1',origin,sunriseManorZoningStyle);}
function winchesterZoningStyle(feature){
  const zoning=String(feature?.zoneCode||feature?.zoning||'').trim().toUpperCase();
  const result=(kind,palette,atlas)=>({name:`Winchester zoning ${zoning}`,kind,palette,atlas,matchProvenance:'official-zoning-polygon',zoning,zoneNo:feature.zoneNo});
  if(/^(IP|IL|IH)$/.test(zoning))return result('industrial','industrial',5);
  if(/^(C-[123P]|CG|CC|CR|CP|CU|CN|H-[12])$/.test(zoning))return result('commercial','commercial',2);
  if(/^RM\d+$/.test(zoning))return result('modern-residential','concrete',4);
  if(/^RS\d+(?:\.\d+)?$/.test(zoning))return result('suburban','stone',6);
  if(/^R-/.test(zoning))return result('planned-residential','cream',6);
  if(zoning==='PF'||zoning==='P-C')return result('urban','stone',3);
  return null;
}
function createWinchesterZoningIndex(data,origin){return createZoningIndex(data,'jc-winchester-zoning-polygons-v1',origin,winchesterZoningStyle);}
function enterpriseZoningStyle(feature){
  const zoning=String(feature?.zoneCode||feature?.zoning||'').trim().toUpperCase();
  const result=(kind,palette,atlas)=>({name:`Enterprise zoning ${zoning}`,kind,palette,atlas,matchProvenance:'official-zoning-polygon',zoning,zoneNo:feature.zoneNo});
  if(/^(IP|IL|IH|M-[123])$/.test(zoning))return result('industrial','industrial',5);
  if(/^(C-[123P]|CG|CC|CR|CP|CU|CN|H-[12])$/.test(zoning))return result('commercial','commercial',2);
  if(/^RM\d+$/.test(zoning))return result('modern-residential','concrete',4);
  if(/^RS\d+(?:\.\d+)?$/.test(zoning))return result('suburban','stone',6);
  if(/^R-/.test(zoning)||/^P-R$/.test(zoning))return result('planned-residential','cream',6);
  if(zoning==='PF'||zoning==='P-C')return result('urban','stone',3);
  return null;
}
function createEnterpriseZoningIndex(data,origin){return createZoningIndex(data,'jc-enterprise-zoning-polygons-v1',origin,enterpriseZoningStyle);}
function loneMountainZoningStyle(feature){
  const zoning=String(feature?.zoneCode||feature?.zoning||'').trim().toUpperCase();
  const result=(kind,palette,atlas)=>({name:`Lone Mountain zoning ${zoning}`,kind,palette,atlas,matchProvenance:'official-zoning-polygon',zoning,zoneNo:feature.zoneNo});
  if(/^(IP|IL|IH|M-[123])$/.test(zoning))return result('industrial','industrial',5);
  if(/^(C-[123P]|CG|CC|CR|CP|CU|CN|H-[12])$/.test(zoning))return result('commercial','commercial',2);
  if(/^RM\d+$/.test(zoning))return result('modern-residential','concrete',4);
  if(/^RS\d+(?:\.\d+)?$/.test(zoning))return result('suburban','stone',6);
  if(/^R-/.test(zoning)||/^P-R$/.test(zoning))return result('planned-residential','cream',6);
  if(zoning==='PF'||zoning==='P-C')return result('urban','stone',3);
  return null;
}
function createLoneMountainZoningIndex(data,origin){return createZoningIndex(data,'jc-lone-mountain-zoning-polygons-v1',origin,loneMountainZoningStyle);}
function whitneyZoningStyle(feature){
  const zoning=String(feature?.zoneCode||feature?.zoning||'').trim().toUpperCase();
  const result=(kind,palette,atlas)=>({name:`Whitney zoning ${zoning}`,kind,palette,atlas,matchProvenance:'official-zoning-polygon',zoning,zoneNo:feature.zoneNo});
  if(/^(IP|IL|IH|M-[123])$/.test(zoning))return result('industrial','industrial',5);
  if(/^(C-[123P]|CG|CC|CR|CP|CU|CN|H-[12])$/.test(zoning))return result('commercial','commercial',2);
  if(/^RM\d+$/.test(zoning))return result('modern-residential','concrete',4);
  if(/^RS\d+(?:\.\d+)?$/.test(zoning))return result('suburban','stone',6);
  if(/^R-/.test(zoning)||/^P-R$/.test(zoning))return result('planned-residential','cream',6);
  if(zoning==='PF'||zoning==='P-C')return result('urban','stone',3);
  return null;
}
function createWhitneyZoningIndex(data,origin){return createZoningIndex(data,'jc-whitney-zoning-polygons-v1',origin,whitneyZoningStyle);}function summerlinSouthZoningStyle(feature){
  const zoning=String(feature?.zoneCode||feature?.zoning||'').trim().toUpperCase();
  const result=(kind,palette,atlas)=>({name:`Summerlin South zoning ${zoning}`,kind,palette,atlas,matchProvenance:'official-zoning-polygon',zoning,zoneNo:feature.zoneNo});
  if(/^(IG|IL|IP|IH|M-[123])$/.test(zoning))return result('industrial','industrial',5);
  if(/^(C-[123P]|CG|CC|CR|CP|CU|CN|H-[12])$/.test(zoning))return result('commercial','commercial',2);
  if(/^RM\d+$/.test(zoning))return result('modern-residential','concrete',4);
  if(/^RS\d+(?:\.\d+)?$/.test(zoning))return result('suburban','stone',6);
  if(/^R-|^RZ|^MUD-N/.test(zoning))return result('planned-residential','cream',6);
  if(zoning==='PF'||zoning==='P-F'||zoning==='P-C'||zoning==='CITY'||zoning==='MLZ')return result('urban','stone',3);
  return null;
}
function createSummerlinSouthZoningIndex(data,origin){return createZoningIndex(data,'jc-summerlin-south-zoning-polygons-v1',origin,summerlinSouthZoningStyle);}
function redrockZoningStyle(feature){
  const zoning=String(feature?.zoneCode||feature?.zoning||'').trim().toUpperCase();
  const result=(kind,palette,atlas)=>({name:`Redrock zoning ${zoning}`,kind,palette,atlas,matchProvenance:'official-zoning-polygon',zoning,zoneNo:feature.zoneNo});
  if(/^(IG|IL|IP|IH|M-[123])$/.test(zoning))return result('industrial','industrial',5);
  if(/^(C-[123P]|CG|CC|CR|CP|CU|CN|H-[12])$/.test(zoning))return result('commercial','commercial',2);
  if(/^RM\d+$/.test(zoning))return result('modern-residential','concrete',4);
  if(/^RS\d+(?:\.\d+)?$/.test(zoning))return result('suburban','stone',6);
  if(/^R-|^RZ|^MUD-N/.test(zoning))return result('planned-residential','cream',6);
  if(zoning==='PF'||zoning==='P-F'||zoning==='P-C'||zoning==='OS')return result('urban','stone',3);
  return null;
}
function createRedrockZoningIndex(data,origin){return createZoningIndex(data,'jc-redrock-zoning-polygons-v1',origin,redrockZoningStyle);}
function nellisAfbZoningStyle(feature){
  const zoning=String(feature?.zoneCode||feature?.zoning||'').trim().toUpperCase();
  const result=(kind,palette,atlas)=>({name:`Nellis AFB zoning ${zoning}`,kind,palette,atlas,matchProvenance:'official-zoning-polygon',zoning,zoneNo:feature.zoneNo});
  if(/^(IG|IL|IP|IH|M-[123])$/.test(zoning))return result('industrial','industrial',5);
  if(/^(C-[123P]|CG|CC|CR|CP|CU|CN|H-[12])$/.test(zoning))return result('commercial','commercial',2);
  if(/^RM\d+$/.test(zoning))return result('modern-residential','concrete',4);
  if(/^RS\d+(?:\.\d+)?$/.test(zoning))return result('suburban','stone',6);
  if(/^R-|^RZ|^MUD-N/.test(zoning))return result('planned-residential','cream',6);
  if(zoning==='PF'||zoning==='P-F'||zoning==='P-C'||zoning==='CITY')return result('urban','stone',3);
  return null;
}
function createNellisAfbZoningIndex(data,origin){return createZoningIndex(data,'jc-nellis-afb-zoning-polygons-v1',origin,nellisAfbZoningStyle);}



// Exact official NLV zoning polygons take precedence inside that city. Elsewhere,
// nearest neighborhood art anchors stay constrained to the official community boundary.
export function createCommunitySkinResolver(lookup,zones,origin,zoningData=null){
  const sameOrigin=lookup?.projection==='EPSG:32611'&&Array.isArray(lookup.origin)&&Array.isArray(origin)&&lookup.origin.length>=2&&origin.length>=2&&lookup.origin.slice(0,2).every((v,i)=>Number.isFinite(v)&&Number.isFinite(origin[i])&&Math.abs(v-origin[i])<0.01);
  if(!sameOrigin||typeof lookup.at!=='function'||!Array.isArray(zones))return ()=>null;
  const indexed=zones.filter(z=>Number.isFinite(z.x)&&Number.isFinite(z.z)).map(zone=>({zone,district:lookup.at(zone.x,zone.z)}));
  const zoningAt=createNorthLasVegasZoningIndex(zoningData,origin);
  const hendersonZoningAt=createHendersonZoningIndex(zoningData?.henderson,origin);
  const paradiseZoningAt=createParadiseZoningIndex(zoningData?.paradise,origin);
  const lasVegasZoningAt=createLasVegasZoningIndex(zoningData?.lasVegas,origin);
  const springValleyZoningAt=createSpringValleyZoningIndex(zoningData?.springValley,origin);
  const sunriseManorZoningAt=createSunriseManorZoningIndex(zoningData?.sunriseManor,origin);
  const winchesterZoningAt=createWinchesterZoningIndex(zoningData?.winchester,origin);
  const enterpriseZoningAt=createEnterpriseZoningIndex(zoningData?.enterprise,origin);
  const loneMountainZoningAt=createLoneMountainZoningIndex(zoningData?.loneMountain,origin);
  const whitneyZoningAt=createWhitneyZoningIndex(zoningData?.whitney,origin);
  const summerlinSouthZoningAt=createSummerlinSouthZoningIndex(zoningData?.summerlinSouth,origin);
  const redrockZoningAt=createRedrockZoningIndex(zoningData?.redrock,origin);
  const nellisAfbZoningAt=createNellisAfbZoningIndex(zoningData?.nellisAfb,origin);
  return (x,z,{strip=false}={})=>{
    const district=lookup.at(x,z);if(!district)return null;
    if(district.name==='City of North Las Vegas'){const official=zoningAt?.(x,z);if(official)return official;}
    if(district.name==='City of Henderson'){const official=hendersonZoningAt?.(x,z);if(official)return official;}
    if(district.name==='Paradise'){const official=paradiseZoningAt?.(x,z);if(official)return official;}
    if(district.name==='City of Las Vegas'){const official=lasVegasZoningAt?.(x,z);if(official)return official;}
    if(district.name==='Spring Valley'){const official=springValleyZoningAt?.(x,z);if(official)return official;}
    if(district.name==='Sunrise Manor'){const official=sunriseManorZoningAt?.(x,z);if(official)return official;}
    if(district.name==='Winchester'){const official=winchesterZoningAt?.(x,z);if(official)return official;}
    if(district.name==='Enterprise'){const official=enterpriseZoningAt?.(x,z);if(official)return official;}
    if(district.name==='Lone Mountain'){const official=loneMountainZoningAt?.(x,z);if(official)return official;}
    if(district.name==='Whitney'){const official=whitneyZoningAt?.(x,z);if(official)return official;}
    if(district.name==='Summerlin South'){const official=summerlinSouthZoningAt?.(x,z);if(official)return official;}
    if(district.name==='Redrock'){const official=redrockZoningAt?.(x,z);if(official)return official;}
    if(district.name==='Nellis AFB'){const official=nellisAfbZoningAt?.(x,z);if(official)return official;}
    let best=null,distance=Infinity,fallback=null,fallbackDistance=Infinity;
    for(const item of indexed){
      const isStrip=item.zone.name==='The Las Vegas Strip';
      if(isStrip&&!strip)continue;
      const dx=x-item.zone.x,dz=z-item.zone.z,d=dx*dx+dz*dz;
      if(d<fallbackDistance){fallbackDistance=d;fallback=item.zone;}
      if(item.district===district&&d<distance){distance=d;best=item.zone;}
    }
    return best||(fallback?{...fallback,matchProvenance:'approximate-nearest-outside-community'}:null);
  };
}

export function stableHomeHash(value) {
  let hash = 2166136261;
  for (const character of String(value)) hash = Math.imul(hash ^ character.charCodeAt(0), 16777619);
  return hash >>> 0;
}

export function neighborhoodKey(x, z) {
  const column = Math.floor((x + 17500) / 1000);
  const row = Math.floor((17500 - z) / 1000);
  return `${Math.floor(column / 2)}:${Math.floor(row / 2)}`;
}

export function neighborhoodHomeStyles(key,kind=null) {
  const hash = stableHomeHash(key);
  const regional=REGION_STYLES[kind];
  if(regional)return [...regional];
  const count = 3 + (hash % 2);
  const styles = [...FACADE_STYLES];
  let seed = hash || 1;
  for (let index = styles.length - 1; index > 0; index--) {
    seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0;
    const swap = seed % (index + 1);
    [styles[index], styles[swap]] = [styles[swap], styles[index]];
  }
  return styles.slice(0, count);
}

export function householdHomeStyle(x, z, householdId) {
  const key = neighborhoodKey(x, z), styles = neighborhoodHomeStyles(key);
  return {neighborhood:key, homeStyle:styles[stableHomeHash(householdId) % styles.length]};
}
export function homeStyleForBuilding(neighborhood,buildingId,kind=null) {
  const styles=neighborhoodHomeStyles(neighborhood,kind);
  return styles[stableHomeHash(buildingId)%styles.length];
}
