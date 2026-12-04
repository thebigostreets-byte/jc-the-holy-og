const HUD_OBSTACLES='#jcHud .jc-top,#jcMinimap,#jcStreetReadout,#jcPeople,#jcHud .jc-ability,#jcFlight,#jcMissionPanel,#jcWantedHud,#jcIncidentStatus,#jcNpcPowerToggle,#jcNpcReadout,#jcGatherButton,#jcStick,#jcLookStick,#jcHud .jc-actions>button,#jcHud .jc-extras,#jcPrayerCard,body>details:has(>audio)';
let layout={width:0,height:0,until:0,rects:[],version:0};
const placements=new Map(),sizes=new WeakMap();

function visibleHudRects(width,height){
 if(typeof document==='undefined')return [];
 const now=globalThis.performance?.now?.()??Date.now();
 const state=document.body?.className+'|'+(document.getElementById('jcHud')?.className||'');
 if(layout.width===width&&layout.height===height&&layout.state===state&&now<layout.until)return layout.rects;
 const rects=[];
 for(const element of document.querySelectorAll(HUD_OBSTACLES)){
  const style=getComputedStyle(element),rect=element.getBoundingClientRect();
  if(style.display==='none'||style.visibility==='hidden'||Number(style.opacity)===0||rect.width<=0||rect.height<=0)continue;
  rects.push({left:rect.left,top:rect.top,right:rect.right,bottom:rect.bottom});
 }
 layout={width,height,state,until:now+200,rects,version:layout.version+1};placements.clear();return rects;
}

function markerSize(element,width){
 if(!element)return {width:144,height:58};
 const text=element.textContent,previous=sizes.get(element);
 if(previous?.text===text&&previous.measured&&previous.viewportWidth===width)return previous;
 let rect=element.getBoundingClientRect();
 if((rect.width<=0||rect.height<=0)&&element.style?.setProperty){
  const style=element.style,properties=['display','visibility'],saved=properties.map(key=>({key,value:style.getPropertyValue(key),priority:style.getPropertyPriority(key)}));
  try{style.setProperty('display','block','important');style.setProperty('visibility','hidden','important');rect=element.getBoundingClientRect();}
  finally{for(const {key,value,priority}of saved){if(value)style.setProperty(key,value,priority);else style.removeProperty(key);}}
 }
 const size={text,width:rect.width||144,height:rect.height||58,measured:rect.width>0&&rect.height>0,viewportWidth:width};sizes.set(element,size);return size;
}

// Expand occupied HUD rectangles by the label footprint. Candidate intersections
// cover every free rectangle, including gaps between touch controls and cards.
export function waypointSafeRegion(width,height,margin,label,obstacles){
 const halfWidth=Math.max(1,label.width/2),halfHeight=Math.max(1,label.height/2);
 const bounds={left:Math.max(margin,halfWidth+12),right:Math.min(width-margin,width-halfWidth-12),top:Math.max(margin,halfHeight+12),bottom:Math.min(height-margin,height-halfHeight-12)};
 const blocked=obstacles.map(rect=>({left:rect.left-halfWidth-8,right:rect.right+halfWidth+8,top:rect.top-halfHeight-8,bottom:rect.bottom+halfHeight+8}));
 const clampX=x=>Math.max(bounds.left,Math.min(bounds.right,x)),clampY=y=>Math.max(bounds.top,Math.min(bounds.bottom,y));
 const valid=(x,y)=>bounds.left<=bounds.right&&bounds.top<=bounds.bottom&&!blocked.some(rect=>x>rect.left&&x<rect.right&&y>rect.top&&y<rect.bottom);
 const xs=new Set([bounds.left,bounds.right,width/2]),ys=new Set([bounds.top,bounds.bottom,height/2]);
 for(const rect of blocked){xs.add(clampX(rect.left));xs.add(clampX(rect.right));ys.add(clampY(rect.top));ys.add(clampY(rect.bottom));}
 const candidates=[];for(const x of xs)for(const y of ys)if(valid(x,y))candidates.push({x,y});
 return {place(x,y){x=clampX(Number.isFinite(x)?x:width/2);y=clampY(Number.isFinite(y)?y:height/2);if(valid(x,y))return {x,y};let best=null,distance=Infinity;const consider=(cx,cy)=>{const d=(cx-x)**2+(cy-y)**2;if(d<distance&&valid(cx,cy)){distance=d;best={x:cx,y:cy};}};for(const cx of xs)consider(cx,y);for(const cy of ys)consider(x,cy);for(const candidate of candidates)consider(candidate.x,candidate.y);return best;}};
}

export function projectWaypoint(camera,target,width=innerWidth,height=innerHeight,margin=74,options={}){
 const point=target.clone().project(camera),centerX=width/2,centerY=height/2;
 let x=(point.x+1)*centerX,y=(1-point.y)*centerY,dx=x-centerX,dy=y-centerY;
 const behind=point.z>1;
 if(behind){dx=-dx;dy=-dy;x=centerX+dx;y=centerY+dy;}
 if(!Number.isFinite(dx)||!Number.isFinite(dy)){dx=0;dy=-centerY;x=centerX;y=0;}
 const inside=!behind&&x>=margin&&x<=width-margin&&y>=margin&&y<=height-margin;
 if(!inside){const scale=Math.min((width/2-margin)/Math.max(1,Math.abs(dx)),(height/2-margin)/Math.max(1,Math.abs(dy)));x=centerX+dx*scale;y=centerY+dy*scale;}
 const obstacles=options.obstacles||visibleHudRects(width,height),label=options.label||markerSize(options.element,width),key=[layout.version,width,height,margin,label.width,label.height].join(':');
 let region=options.obstacles?null:placements.get(key);
 if(!region){region=waypointSafeRegion(width,height,margin,label,obstacles);if(!options.obstacles){if(placements.size>=8)placements.clear();placements.set(key,region);}}
 const safe=region.place(x,y),moved=!!safe&&(Math.abs(safe.x-x)>.01||Math.abs(safe.y-y)>.01);
 return {x:safe?.x??centerX,y:safe?.y??centerY,angle:Math.atan2(dy,dx)+Math.PI/2,edge:!inside||moved,hidden:!safe,distance:Math.hypot(dx,dy)};
}
