export const categories={park:'Parks',bar:'Bars',grocery:'Grocery stores',smoke:'Smoke shops',massage:'Massage studios',sushi:'Sushi'};
const colors={park:'#8ec886',bar:'#e6a575',grocery:'#efcc67',smoke:'#c29fda',massage:'#83c9ce',sushi:'#f19695'};
const cellSize=300;
function cellsIn(x1,z1,x2,z2,visit){
 for(let x=Math.floor(x1/cellSize);x<=Math.floor(x2/cellSize);x++)
  for(let z=Math.floor(z1/cellSize);z<=Math.floor(z2/cellSize);z++)visit(x+':'+z);
}
export function insideRing(x,z,ring){
 let inside=false;
 for(let i=0,j=ring.length-1;i<ring.length;j=i++){
  const [ax,az]=ring[i],[bx,bz]=ring[j];
  if((az>z)!==(bz>z)&&x<(bx-ax)*(z-az)/(bz-az)+ax)inside=!inside;
 }
 return inside;
}
export function indexPlaces(rows,origin){
 const grid=new Map();
 const places=rows.map((row,id)=>{
  const x=row.easting-origin[0],z=origin[1]-row.northing,place={...row,id,x,z};
  let left=x,right=x,top=z,bottom=z;
  for(const poly of row.polygons||[])for(const [px,pz] of poly[0]){
   left=Math.min(left,px);right=Math.max(right,px);top=Math.min(top,pz);bottom=Math.max(bottom,pz);
  }
  cellsIn(left,top,right,bottom,key=>{if(!grid.has(key))grid.set(key,[]);grid.get(key).push(place);});
  return place;
 });
 return {places,near(x,z,radius){
  const found=new Set();cellsIn(x-radius,z-radius,x+radius,z+radius,key=>{for(const item of grid.get(key)||[])found.add(item);});return found;
 }};
}
export function drawPlaces(ctx,index,center,size,range){
 if(!index)return '';
 const scale=size/(2*range),cx=size/2,around=index.near(center.x,center.z,range);
 let here='',nearest=35;
 ctx.save();
 for(const place of around){
  for(const rings of place.polygons||[]){
   ctx.beginPath();
   for(const ring of rings){
    ring.forEach(([x,z],i)=>ctx[i?'lineTo':'moveTo'](cx+(x-center.x)*scale,cx+(z-center.z)*scale));ctx.closePath();
   }
   ctx.fillStyle='rgba(99,167,88,.37)';ctx.fill('evenodd');
   if(!here&&insideRing(center.x,center.z,rings[0])&&!rings.slice(1).some(r=>insideRing(center.x,center.z,r)))here=place.label;
  }
 }
 for(const place of around){
  const dx=place.x-center.x,dz=place.z-center.z,distance=Math.hypot(dx,dz);if(distance>range)continue;
  ctx.fillStyle=colors[place.kind];ctx.fillRect(cx+dx*scale-2,cx+dz*scale-2,4,4);
  if(distance<nearest){nearest=distance;here=place.label;}
 }
 ctx.restore();return here;
}
export function installPlaceFinder(panel,position,origin,allowPlace=()=>true){
 const category=document.createElement('select');category.setAttribute('aria-label','Place category');category.add(new Option('Local places…',''));
 for(const [key,name] of Object.entries(categories))category.add(new Option(name,key));
 const results=document.createElement('div');panel.querySelector('small').after(category,results);
 let index=null,task=null,limit=8,search='';
 const input=document.createElement('input');input.type='search';input.placeholder='Search places';input.setAttribute('aria-label','Search places');input.hidden=true;category.after(input);
 function render(){
  results.replaceChildren();const kind=category.value;input.hidden=!kind;
  if(!kind)return;
  if(!index){results.textContent=task?'Loading places…':'Places unavailable. ';if(!task){const retry=document.createElement('button');retry.textContent='Retry';retry.onclick=load;results.append(retry);}return;}
  const p=position();if(!p)return;
  const matches=index.places.filter(item=>item.kind===kind&&item.label.toLowerCase().includes(search)).map(item=>({item,meters:Math.hypot(p.x-item.x,p.z-item.z)})).sort((a,b)=>a.meters-b.meters);
  for(const {item,meters} of matches.slice(0,limit)){
   const button=document.createElement('button');button.type='button';button.dataset.placeId=item.id;button.dataset.cityTile=item.tile;
   button.textContent=item.label+' · '+(meters<1000?Math.round(meters)+' m':(meters/1000).toFixed(1)+' km');results.append(button);
  }
  if(!matches.length)results.textContent='No matching places.';
  if(matches.length>limit){const more=document.createElement('button');more.textContent='More places';more.onclick=()=>{limit+=8;render();};results.append(more);}
 }
 function load(){
  if(index||task)return;
  task=fetch('./data/vegas-places.json').then(r=>{if(!r.ok)throw Error('Venue map unavailable');return r.json();}).then(rows=>{index=indexPlaces(rows.filter(allowPlace),origin());}).catch(()=>{}).finally(()=>{task=null;render();});render();
 }
 category.onchange=()=>{limit=8;search='';input.value='';load();render();};
 input.oninput=()=>{limit=8;search=input.value.trim().toLowerCase();render();};
 return {load,refresh:render,get index(){return index;}};
}
