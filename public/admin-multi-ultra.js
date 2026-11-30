(()=>{
function plan(catalog,entry,targets,editing,uuid=()=>crypto.randomUUID()){
 const ids=[...new Set(targets)];if(!ids.length)throw Error('Selecione pelo menos um Ultra.');
 const original=catalog.find(b=>b.id===editing),group=original?.ultraGroupId;
 const members=group?catalog.filter(b=>b.ultraGroupId===group):original?[original]:[],memberIds=new Set(members.map(b=>b.id)),groupId=group||uuid();
 const entries=ids.map((ultraId,index)=>({...structuredClone(entry),id:members.find(b=>b.ultraId===ultraId)?.id||(!editing&&index===0?entry.id:uuid()),ultraId,ultraGroupId:groupId}));
 const destinations=new Set(ids);const remaining=catalog.filter(b=>!memberIds.has(b.id)).map(b=>entry.primary&&destinations.has(b.ultraId)&&b.role===entry.role?{...b,primary:false}:b);
 return {builds:[...remaining,...entries],entries};
}
window.AdminUltraBuilds={plan};
const root=document.querySelector('#build-ultra-options');if(!root)return;
const hidden=document.querySelector('#build-ultra'),summary=document.querySelector('#build-ultra-summary');let choices=[],selected=new Set();
function update(){const valid=choices.filter(u=>selected.has(u.id));hidden.value=selected.has(hidden.value)?hidden.value:valid[0]?.id||'';summary.textContent=valid.length+' '+(valid.length===1?'Ultra selecionado':'Ultras selecionados');root.querySelectorAll('input').forEach(input=>input.checked=selected.has(input.value))}
function draw(){root.replaceChildren();for(const ultra of choices){const label=document.createElement('label'),box=document.createElement('input'),name=document.createElement('span');box.type='checkbox';box.value=ultra.id;box.dataset.ultraTarget=ultra.id;box.checked=selected.has(ultra.id);name.textContent=ultra.name;label.append(box,name);root.append(label)}update()}
root.addEventListener('change',event=>{const box=event.target;if(!box.matches('[data-ultra-target]'))return;box.checked?selected.add(box.value):selected.delete(box.value);update()});
document.querySelector('#select-all-build-ultras').onclick=()=>{selected=new Set(choices.map(u=>u.id));update()};document.querySelector('#clear-build-ultras').onclick=()=>{selected.clear();update()};
window.MultiUltraEditor={set(ultras,build,catalog){choices=ultras;selected=new Set(build.ultraGroupId?catalog.filter(b=>b.ultraGroupId===build.ultraGroupId).map(b=>b.ultraId):[build.ultraId].filter(Boolean));draw()},refresh(ultras){choices=ultras;selected=new Set([...selected].filter(id=>ultras.some(u=>u.id===id)));draw()},get(){return choices.filter(u=>selected.has(u.id)).map(u=>u.id)}};
})();
