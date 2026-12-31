import {bits,flours,pastes,readBake,encodeBake} from './batch.cjs'
const $=id=>document.getElementById(id)
export function bakeMenu(redraw){
 const flour=$('flavour'),spread=$('paste'),tray=$('bits'),buttons=[...document.querySelectorAll('[data-layer]')]
 for(const [element,options] of [[flour,flours],[spread,pastes]]){
  for(const [key,[label]] of Object.entries(options))element.add(new Option(label,key))
 }
 const boxes=[]
 let state,phase,shown
 for(const [id,[label,color]] of Object.entries(bits)){
  const row=document.createElement('label'),box=document.createElement('input')
  box.type='checkbox';box.value=id
  row.style.setProperty('--berry',color)
  row.append(box,label);tray.append(row);boxes.push(box)
  box.onchange=()=>{
   delete state.moves
   state.bits=box.checked?[...state.bits,id]:state.bits.filter(k=>k!==id)
   change('sprinkle')
  }
 }
 function change(layer){
  phase=layer
  redraw()
 }
 flour.onchange=()=>{state.flavour=flour.value;redraw()}
 spread.onchange=()=>{state.paste=spread.value;redraw()}
 $('toss').onclick=()=>{state.toss=((state.toss||0)+1)%1000000;delete state.moves;change('sprinkle')}
 $('clearBits').onclick=()=>{state.bits=[];delete state.moves;change('sprinkle')}
 for(const button of buttons)button.onclick=()=>change(button.dataset.layer)
 return {
  read(params){
   state=readBake(params)
   phase=params.get('layer')==='spread'?'spread':'sprinkle'
  },
  sync(step,reset){
   if(reset)phase=reset
   const fill=step==='fill'
   flour.value=state.flavour;spread.value=state.paste
   $('layers').hidden=!fill
   if(step!==shown)$('filling').open=fill||step==='slice'
   shown=step
   for(const box of boxes){
    box.checked=state.bits.includes(box.value)
    box.disabled=!box.checked&&state.bits.length>=2
   }
   $('countBits').textContent=state.bits.length+' / 2'
   $('toss').disabled=$('clearBits').disabled=!state.bits.length
   $('scatter').hidden=fill&&phase==='spread'
   for(const button of buttons)button.setAttribute('aria-pressed',phase===button.dataset.layer)
   $('combo').textContent=[state.paste!=='none'&&pastes[state.paste][0],...state.bits.map(k=>bits[k][0])].filter(Boolean).join(' · ')||'无馅'
   $('filling').classList.toggle('editing',fill)
  },
  get phase(){return phase},
  get state(){return state},
  get label(){return flours[state.flavour][0]+' · '+$('combo').textContent},
  hash(step){return encodeBake(state)+(step==='fill'&&phase==='spread'?'&layer=spread':'')}
 }
}
