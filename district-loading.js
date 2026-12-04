// District names use the project's approximate neighborhood anchors.
// The distant city remains visible while this non-blocking card reports detail loads.
export function districtForSection(section,origin,zones=[]){
 if(!section?.bounds)return {name:'Las Vegas',kind:'city',tile:section?.id||''};
 const x=(section.bounds[0]+section.bounds[2])/2-origin[0],z=origin[1]-(section.bounds[1]+section.bounds[3])/2;
 let nearest=null,distance=Infinity;
 for(const zone of zones){if(zone.inMapBounds===false)continue;const d=(zone.x-x)**2+(zone.z-z)**2;if(d<distance){distance=d;nearest=zone;}}
 const nearby=nearest&&distance<=1_000_000?nearest:null;
 return {name:nearby?.name||'Las Vegas',kind:nearby?.kind||'city',tile:section.id,distanceMetres:nearby?Math.sqrt(distance):null};
}
export function createDistrictProgress(publish){
 let request=-1,current=null;
 return {accept(detail){
  if(!detail||!Number.isInteger(detail.request)||detail.request<request)return false;
  if(detail.phase==='start'){request=detail.request;current={...detail,completed:0};}
  else{if(detail.request!==request||!current)return false;current={...current,...detail};}
  publish({...current});return true;
 },get state(){return current?{...current}:null;}};
}
export function installDistrictLoading(game){
 const card=document.createElement('div');card.id='jcDistrictLoading';card.hidden=true;card.setAttribute('aria-live','polite');card.setAttribute('role','status');
 card.innerHTML='<div class="district-art"></div><div class="district-copy"><span>NEARBY AREA</span><h2></h2><p></p><progress max="1" value="0" aria-label="District detail loading"></progress><small>The whole city remains visible.</small></div>';
 document.body.append(card);
 const title=card.querySelector('h2'),line=card.querySelector('p'),bar=card.querySelector('progress');let timer;
 const progress=createDistrictProgress(state=>{
  clearTimeout(timer);
  const section=game.sections.find(s=>s.id===state.tile),district=districtForSection(section,game.origin,game.neighborhoods);
  title.textContent=`${district.name} · ${district.tile}`;card.dataset.kind=district.kind;
  if(section){card.style.setProperty('--district-x',`${section.column/34*100}%`);card.style.setProperty('--district-y',`${(1-section.row/34)*100}%`);}
  card.hidden=false;bar.max=Math.max(1,state.total||1);bar.value=Math.min(bar.max,state.completed||0);
  if(state.phase==='error'){line.textContent='Detail unavailable. Retrying as you travel.';timer=setTimeout(()=>card.hidden=true,6000);}
  else if(state.phase==='ready'){bar.value=bar.max;line.textContent='District ready';timer=setTimeout(()=>card.hidden=true,1800);}
  else if(state.phase==='cancelled'){card.hidden=true;}
  else line.textContent=`Preparing nearby detail · ${bar.value} / ${bar.max} sections`;
 });
 const listener=event=>progress.accept(event.detail);window.addEventListener('jc:district-loading',listener);
 return {dispose(){clearTimeout(timer);window.removeEventListener('jc:district-loading',listener);card.remove();}};
}
