import fs from 'node:fs';import vm from 'node:vm';import assert from 'node:assert/strict';
const handlers={},nodes={};
class Element{constructor(){this.children=[];this.attrs={};this.style={};this.value='';this.name='';this.dataset={};this.disabled=false;this.hidden=false}setAttribute(k,v){this.attrs[k]=v}removeAttribute(k){delete this.attrs[k]}append(el){this.children.push(el)}replaceChildren(){this.children=[]}contains(el){return this===el||this.children.includes(el)}scrollIntoView(){}focus(){}getBoundingClientRect(){return{left:40,top:200,bottom:240,width:300}}}
class Input extends Element{matches(selector){return selector.includes('admin-build-form')?!!this.name:selector.includes('data-consumable-name')?this.dataset.consumableName!==undefined:false}dispatchEvent(event){handlers.input({target:this})}}
const body=new Element();const document={body,createElement:()=>new Element(),querySelector:s=>nodes[s],addEventListener:(name,fn)=>handlers[name]=fn};
const context={window:{},document,HTMLInputElement:Input,innerWidth:1000,innerHeight:800,Event:class{},addEventListener(){}};
vm.runInNewContext(fs.readFileSync('public/build-suggestions.js','utf8'),context);
const api=context.window.BuildSuggestions,panel=body.children[0];
assert(api.data.weapon.includes('Spiral Carve'));assert(api.data.helm.includes('Examen'));assert(api.data.cape.includes('Absolution'));assert(!api.data.armor.includes('Acheron'));assert(!api.data.cape.includes('Vim'));
assert.deepEqual([...api.matches('weapon','arcana concerto')],["Arcana’s Concerto"]);
const weapon=new Input();weapon.name='weapon';handlers.focusin({target:weapon});assert.equal(panel.hidden,false);assert.equal(panel.children.length,api.data.weapon.length);
weapon.value='Rave';handlers.input({target:weapon});assert.equal(panel.children.length,1);assert.equal(panel.children[0].textContent,'Ravenous');
handlers.keydown({target:weapon,key:'ArrowDown',preventDefault(){}});handlers.keydown({target:weapon,key:'Enter',preventDefault(){}});assert.equal(weapon.value,'Ravenous');assert.equal(panel.hidden,true);
weapon.value='Ravenous / mana';handlers.input({target:weapon});panel.children[0].onpointerdown({preventDefault(){}});assert.equal(weapon.value,'Ravenous / Mana Vamp');
const potion=new Input();potion.dataset.consumableName='0';nodes['#consumable-type-0']={value:'tonic'};handlers.focusin({target:potion});assert(panel.children.some(n=>n.textContent==='Sage Tonic'));assert(!panel.children.some(n=>n.textContent==='Awe Blast'));
potion.value='Nome personalizado';handlers.input({target:potion});handlers.keydown({target:potion,key:'Escape',preventDefault(){}});assert.equal(potion.value,'Nome personalizado');assert.equal(panel.hidden,true);
console.log('Suggestions: slot separation, focus, filtering, keyboard, mouse, alternatives and custom input passed.');
