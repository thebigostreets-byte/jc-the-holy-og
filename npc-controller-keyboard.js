// A controller-operated keyboard shares the conversation's normal input/submit path.
export const KEY_ROWS = ['1234567890'.split(''), 'qwertyuiop'.split(''), 'asdfghjkl'.split(''), 'zxcvbnm.,?!'.split(''), ['Shift', 'Space', 'Delete', 'Send', 'Retry', 'Close']];
export function createKeyboardCursor() {
  let row=0,col=0,direction='',repeatAt=0;
  return {get position(){return {row,col};},select(r,c){row=r;col=c;},step(input,now){
    const p=input.pressed,h=input.held;
    const x=h[14]?-1:h[15]?1:Math.abs(input.move.x)>.6?Math.sign(input.move.x):0;
    const y=h[12]?-1:h[13]?1:Math.abs(input.move.y)>.6?Math.sign(input.move.y):0;
    const next=x?`x${x}`:y?`y${y}`:'';
    if(!next){direction='';return false;}
    const fresh=next!==direction||p[12]||p[13]||p[14]||p[15];
    if(!fresh&&now<repeatAt)return false;
    direction=next;repeatAt=now+(fresh?350:110);
    if(x)col=(col+x+KEY_ROWS[row].length)%KEY_ROWS[row].length;
    else{row=(row+y+KEY_ROWS.length)%KEY_ROWS.length;col=Math.min(col,KEY_ROWS[row].length-1);}
    return true;
  },reset(){row=col=0;direction='';repeatAt=0;}};
}
export function createNpcControllerKeyboard({panel,input,form,retry,close}) {
  const root=document.createElement('section');root.className='npc-pad-keyboard';root.hidden=true;
  root.setAttribute('aria-label','Controller message keyboard');
  const hint=document.createElement('p');hint.textContent='D-pad / stick: move · A / Cross: type · X / Square: delete · Y / Triangle: space · RB / R1: send · B / Circle: close';
  root.append(hint);const cursor=createKeyboardCursor(),buttons=[];let shifted=false;
  const style=document.createElement('style');style.textContent=`.npc-pad-keyboard[hidden]{display:none}.npc-pad-keyboard{padding:10px 0 0}.npc-pad-keyboard p{font-size:14px;line-height:1.4;margin:0 0 8px;color:#e8dfca}.npc-pad-keyboard .npc-key-row{display:flex;gap:3px;margin:3px 0}.npc-pad-keyboard button{flex:1;min-width:0;padding:4px 1px!important;min-height:36px!important;font-size:16px!important;background:#172331;color:#fff;border:1px solid #63738a;border-radius:5px}.npc-pad-keyboard button[data-selected=true]{background:#f4d58a;color:#111;outline:2px solid white;outline-offset:1px}.npc-pad-keyboard .npc-key-row:last-child button{font-size:14px!important}.npc-conversation:has(.npc-pad-keyboard:not([hidden])) [role=log]{max-height:22vh!important}`;document.head.append(style);
  function mark(){const {row,col}=cursor.position;for(let r=0;r<buttons.length;r++)for(let c=0;c<buttons[r].length;c++)buttons[r][c].dataset.selected=String(r===row&&c===col);buttons[row][col].focus({preventScroll:true});buttons[row][col].scrollIntoView({block:'nearest'});}
  function activate(key){
    if(key==='Close'){close();return;}if(key==='Retry'){if(!retry.disabled)retry.click();return;}
    if(key==='Send'){form.requestSubmit();return;}
    if(key==='Shift'){shifted=!shifted;buttons.flat().forEach(b=>{if(b.dataset.key.length===1)b.textContent=shifted?b.dataset.key.toUpperCase():b.dataset.key;});return;}
    if(input.readOnly||input.disabled)return;
    const start=input.selectionStart??input.value.length,end=input.selectionEnd??start;
    const insertion=key==='Space'?' ':key==='Delete'?'':shifted?key.toUpperCase():key;
    const from=key==='Delete'&&start===end?Math.max(0,start-1):start;
    const value=input.value.slice(0,from)+insertion+input.value.slice(end);
    if(value.length>input.maxLength)return;
    input.value=value;input.setSelectionRange(from+insertion.length,from+insertion.length);input.dispatchEvent(new Event('input',{bubbles:true}));
  }
  KEY_ROWS.forEach((keys,r)=>{const row=document.createElement('div');row.className='npc-key-row';buttons[r]=keys.map((key,c)=>{const button=document.createElement('button');button.type='button';button.textContent=key;button.dataset.key=key;button.addEventListener('click',()=>{cursor.select(r,c);activate(key);if(!root.hidden)mark();});row.append(button);return button;});root.append(row);});panel.append(root);
  return {show(){if(!root.hidden)return;root.hidden=false;cursor.reset();input.setSelectionRange(input.value.length,input.value.length);mark();},hide(){root.hidden=true;cursor.reset();},update(state,now){this.show();if(cursor.step(state,now))mark();const p=state.pressed;if(p[0]){const {row,col}=cursor.position;activate(KEY_ROWS[row][col]);}else if(p[2])activate('Delete');else if(p[3])activate('Space');else if(p[4])activate('Shift');else if(p[5])activate('Send');if(state.look.y)panel.querySelector('[role=log]')?.scrollBy(0,state.look.y*12);},get visible(){return !root.hidden;}};
}
