// Slot zero points up; the visible wheel always reserves eight directions.
export function holdWheelSlot(dx,dy,{deadZone=26,slots=8}={}){
  if(Math.hypot(dx,dy)<deadZone)return null;
  return ((Math.round((Math.atan2(dy,dx)+Math.PI/2)/(Math.PI*2/slots))%slots)+slots)%slots;
}

// A timer opens the wheel while the finger is still down. Short taps and
// pre-hold swipes remain available to the existing screen gesture controls.
export function createHoldWheelGesture({holdMs=380,slop=16,schedule=setTimeout,unschedule=clearTimeout,canOpen=()=>true,onOpen=()=>{},onMove=()=>null,onSelect=()=>{},onClose=()=>{}}={}){
  let press=null,timer=null;
  const swallowed=new Set(),pointers=new Set();
  function clearTimer(){if(timer!==null)unschedule(timer);timer=null;}
  function endPress(){
    clearTimer();const old=press;press=null;
    if(old?.open){swallowed.add(old.id);onClose();}
  }
  function cancel(){endPress();pointers.clear();}
  function down(event){
    if(pointers.size===0)swallowed.clear();
    pointers.add(event.pointerId);
    if(pointers.size>1){
      const wasOpen=!!press?.open;endPress();
      if(wasOpen)for(const id of pointers)swallowed.add(id);
      return swallowed.has(event.pointerId);
    }
    // A new press may arrive after the browser cancelled an old touch without
    // delivering its up event (for example, after switching tabs).
    if(!canOpen())return false;
    const current=press={id:event.pointerId,x:event.clientX,y:event.clientY,open:false,selected:null};
    timer=schedule(()=>{
      timer=null;
      if(press!==current||!canOpen()){if(press===current)press=null;return;}
      current.open=true;
      onOpen({x:current.x,y:current.y});
    },holdMs);
    return false;
  }
  function move(event){
    if(swallowed.has(event.pointerId))return true;
    if(!press||event.pointerId!==press.id)return false;
    const dx=event.clientX-press.x,dy=event.clientY-press.y;
    if(!press.open){if(Math.hypot(dx,dy)>slop)endPress();return false;}
    if(!canOpen()){cancel();return true;}
    press.selected=onMove({dx,dy})??null;
    return true;
  }
  function up(event){
    pointers.delete(event.pointerId);
    if(swallowed.delete(event.pointerId))return true;
    if(!press||event.pointerId!==press.id)return false;
    if(!press.open){clearTimer();press=null;return false;}
    move(event);
    if(!press){swallowed.delete(event.pointerId);return true;}
    const chosen=press.selected;press=null;clearTimer();onClose();
    if(chosen!==null)onSelect(chosen);
    return true;
  }
  function interrupted(event){
    if(event){pointers.delete(event.pointerId);if(press?.id!==event.pointerId&&!swallowed.has(event.pointerId))return false;}
    endPress();if(event)swallowed.delete(event.pointerId);return true;
  }
  return {down,move,up,cancel,interrupted,isOpen:()=>!!press?.open};
}
