// EPSG:32611 (UTM zone 11N). Coordinates are approximate Strip centerline
// anchors used for art direction, not surveyed building footprints.
// Spatial filtering keeps the inpainted Strip facades off adjacent houses.
export const STRIP_SEGMENTS = Object.freeze([
  {name:'Welcome / South Strip', e:664501,n:3994588, radius:320,style:1},
  {name:'Sunvault Bay / Lumen Pyramid',e:664212,n:3995582,radius:470,style:2},
  {name:'South Strip / Liberty District',e:664000,n:3996520,radius:480,style:3},
  {name:'Prism City / Prism Terrace',e:664170,n:3997510,radius:490,style:4},
  {name:'Mirror Shores / Etoile / Marble Crown',e:664169,n:3997911,radius:560,style:0},
  {name:'Neon Gardens / Canal Citadel',e:664500,n:3998690,radius:520,style:5},
  {name:'Canal Citadel / Grand Tower',e:664688,n:3999031,radius:520,style:5},
  {name:'Gilded Horizon',e:665037,n:3999592,radius:510,style:0},
  {name:'Ruby Horizon / Carnival Court',e:665280,n:4000550,radius:520,style:4},
  {name:'Dune Royale / North Strip',e:665906,n:4001273,radius:460,style:3},
  {name:'Skyneedle / North Gateway',e:665895,n:4001828,radius:360,style:1}
]);
// Keep the Strip's skinny, well-lit proxy spine rendered even when gameplay
// streams a far tile or camera-facing cone nowhere near Las Vegas Boulevard.
export function stripCoreTileIds(sections,stepMeters=250){
 const ids=new Set();
 for(let i=0;i<STRIP_SEGMENTS.length-1;i++){
  const a=STRIP_SEGMENTS[i],b=STRIP_SEGMENTS[i+1],length=Math.hypot(b.e-a.e,b.n-a.n),steps=Math.max(1,Math.ceil(length/stepMeters));
  for(let j=0;j<=steps;j++){
   const t=j/steps,e=a.e+(b.e-a.e)*t,n=a.n+(b.n-a.n)*t;
   const section=sections.find(s=>e>=s.bounds[0]&&e<=s.bounds[2]&&n>=s.bounds[1]&&n<=s.bounds[3]);
   if(section)ids.add(section.id);
  }
 }
 return [...ids];
}
// Tile swath needed to see the full resort frontage from a high aerial camera.
// The margin includes service roofs and broad resort compounds so the Strip
// reads continuously rather than as a thin row of landmark centers.
export function stripViewTileIds(sections,stepMeters=125,lateralStepMeters=100,marginMeters=180){
 const ids=new Set();
 for(let i=0;i<STRIP_SEGMENTS.length-1;i++){
  const a=STRIP_SEGMENTS[i],b=STRIP_SEGMENTS[i+1],dx=b.e-a.e,dn=b.n-a.n,length=Math.hypot(dx,dn),steps=Math.max(1,Math.ceil(length/stepMeters)),radius=Math.max(a.radius,b.radius)+marginMeters;
  for(let j=0;j<=steps;j++){
   const t=j/steps,e=a.e+dx*t,n=a.n+dn*t;
   for(let lateral=-radius;lateral<=radius;lateral+=lateralStepMeters){
    const x=e-dn/length*lateral,y=n+dx/length*lateral,section=sections.find(item=>x>=item.bounds[0]&&x<=item.bounds[2]&&y>=item.bounds[1]&&y<=item.bounds[3]);
    if(section)ids.add(section.id);
   }
  }
 }
 return [...ids];
}
// Only apply if coordinates are inside a capped buffer around the road spine.
// No invented buildings: applies to actual GIS-derived building instances only.
export function stripCorridorAt(e,n){
  if(!Number.isFinite(e)||!Number.isFinite(n))return null;
  let best=null,score=Infinity;
  for(let i=0;i<STRIP_SEGMENTS.length-1;i++){
    const a=STRIP_SEGMENTS[i],b=STRIP_SEGMENTS[i+1],dx=b.e-a.e,dy=b.n-a.n;
    const t=Math.max(0,Math.min(1,((e-a.e)*dx+(n-a.n)*dy)/(dx*dx+dy*dy)));
    const cx=a.e+t*dx,cy=a.n+t*dy,radius=a.radius+(b.radius-a.radius)*t;
    const d=Math.hypot(e-cx,n-cy);
    if(d<radius&&d/radius<score){score=d/radius;best={segment:t<.5?a.name:b.name,style:t<.5?a.style:b.style,distance:d};}
  }
  return best;
}

// Stable resort art style assignment. This is an artistic category, not an
// assertion that a building is a particular named resort.
export function stripFacadeVariant(e,n,buildingId='',count=6){
 const region=stripCorridorAt(e,n);
 if(!region||!Number.isInteger(count)||count<1)return null;
 let hash=2166136261;
 for(const c of String(buildingId)){hash^=c.charCodeAt(0);hash=Math.imul(hash,16777619);}
 return (region.style+(hash>>>8))%count;
}
