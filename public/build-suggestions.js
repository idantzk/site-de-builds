(()=>{
// Names checked against AQW's enhancement reference and AQWorlds Wiki (2026-11-23).
const base=['Adventurer','Fighter','Healer','Hybrid','Lucky','Spellbreaker','Thief','Wizard'];
const data={
 weapon:[...base,'Forge','Grim','Spitfire','One Eyed Gem','Awe Blast','Health Vamp','Mana Vamp','Powerword Die','Spiral Carve','Acheron',"Arcana’s Concerto",'Dauntless','Elysium','Lacerate','Praxis','Ravenous','Smite','Valiance'],
 helm:[...base,'Forge','Anima','Examen','Hearty','Pneuma','Vim'],
 cape:[...base,'Forge','Absolution','Avarice','Lament','Penitence','Vainglory'],armor:[...base],
 tonic:['Body Tonic','Fate Tonic','Mastery Tonic','Might Tonic','Sage Tonic','Wise Tonic','Basic Body Tonic','Basic Fate Tonic','Basic Mastery Tonic','Basic Might Tonic','Basic Sage Tonic','Basic Wise Tonic','Unstable Body Tonic','Unstable Fate Tonic','Unstable Mastery Tonic','Unstable Might Tonic','Unstable Sage Tonic','Unstable Wise Tonic'],
 elixir:['Battle Elixir','Malevolence Elixir','Divine Elixir','Revitalize Elixir','Destruction Elixir','Elusion Elixir','Trueshot Elixir','Velocity Elixir','Keen Elixir','Potent Battle Elixir','Potent Malevolence Elixir','Potent Divine Elixir','Potent Revitalize Elixir','Potent Destruction Elixir','Potent Elusion Elixir','Potent Trueshot Elixir','Potent Velocity Elixir','Potent Keen Elixir','Unstable Battle Elixir','Unstable Malevolence Elixir','Unstable Divine Elixir','Unstable Keen Elixir','Unstable Velocity Elixir'],
 potion:['Honor Potion','Potent Honor Potion','Malice Potion','Potent Malice Potion','Life Potion','Potent Life Potion','Mana Potion','Barrier Potion','Potent Barrier Potion','Vigor Potion','Soul Potion','Felicitous Philtre','Fleet Foot Philtre','Endurance Draught','Clarity Cordial','DragonHeart Philtre','Potion of Evasion','Vigil'],
 scroll:['Scroll of Enrage','Scroll of Life Steal','Scroll of Decay','Scroll of Bane','Scroll of Blinding Light','Scroll of Ethereal Slumber','Scroll of Mystify','Scroll of Pangs','Scroll of Petrify','Scroll of Fireball','Scroll of Ice Shard','Scroll of Nightmares']
};data['potion-purple']=[...data.potion];
const normalize=s=>String(s).normalize('NFD').replace(/[\u0300-\u036f]/g,'').toLowerCase().replace(/arcana[’']s/g,'arcana').replace(/[’']/g,'').replace(/\s/g,'');
function category(input){if(input.matches('#admin-build-form input')&&['weapon','armor','helm','cape'].includes(input.name))return input.name;if(input.matches('[data-consumable-name]'))return document.querySelector('#consumable-type-'+input.dataset.consumableName)?.value;return null}
function matches(type,value){const query=normalize(value.split('/').at(-1).trim());return(data[type]||[]).filter(name=>normalize(name).includes(query))}
window.BuildSuggestions={data,matches};
const panel=document.createElement('div');panel.id='build-suggestions';panel.className='build-suggestions';panel.hidden=true;panel.setAttribute('role','listbox');document.body.append(panel);
let active=null,options=[],index=-1;
function close(){if(active){active.setAttribute('aria-expanded','false');active.removeAttribute('aria-activedescendant')}panel.hidden=true;active=null;index=-1}
function highlight(){[...panel.children].forEach((el,i)=>el.setAttribute('aria-selected',String(i===index)));if(index>=0){active.setAttribute('aria-activedescendant','build-suggestion-'+index);panel.children[index]?.scrollIntoView({block:'nearest'})}else active.removeAttribute('aria-activedescendant')}
function choose(i){if(!active||!options[i])return;const input=active,parts=input.value.split('/');parts[parts.length-1]=(parts.length>1?' ':'')+options[i];input.value=parts.join('/');input.dispatchEvent(new Event('input',{bubbles:true}));close();input.focus()}
function show(input){const type=category(input);if(!type||input.disabled){close();return}if(active&&active!==input)close();active=input;options=matches(type,input.value);index=-1;input.setAttribute('role','combobox');input.setAttribute('aria-autocomplete','list');input.setAttribute('aria-controls',panel.id);input.setAttribute('aria-expanded','true');input.setAttribute('autocomplete','off');panel.replaceChildren();
 for(const [i,name]of options.entries()){const option=document.createElement('div');option.id='build-suggestion-'+i;option.setAttribute('role','option');option.setAttribute('aria-selected','false');option.textContent=name;option.onpointerdown=e=>{e.preventDefault();choose(i)};panel.append(option)}
 if(!options.length){const empty=document.createElement('p');empty.textContent='Nenhuma sugestão. Você pode escrever outro nome.';panel.append(empty)}
 const r=input.getBoundingClientRect();panel.style.left=Math.max(8,r.left)+'px';panel.style.width=Math.min(r.width,innerWidth-16)+'px';const below=innerHeight-r.bottom;panel.style.maxHeight=Math.max(100,Math.min(260,below>=160?below-12:r.top-12))+'px';panel.style.top=(below>=160?r.bottom+4:Math.max(8,r.top-Math.min(260,r.top-12)))+'px';panel.hidden=false;
}
document.addEventListener('focusin',e=>{if(e.target instanceof HTMLInputElement&&category(e.target))show(e.target);else if(!panel.contains(e.target))close()});
document.addEventListener('click',e=>{if(e.target instanceof HTMLInputElement&&category(e.target)&&panel.hidden)show(e.target);else if(e.target!==active&&!panel.contains(e.target))close()});
document.addEventListener('input',e=>{if(e.target instanceof HTMLInputElement&&category(e.target))show(e.target)});
document.addEventListener('change',e=>{if(e.target.matches('[data-consumable-type]'))close()});
document.addEventListener('keydown',e=>{if(e.target!==active)return;if(e.key==='Escape'){e.preventDefault();close()}else if(e.key==='Tab')close();else if(['ArrowDown','ArrowUp'].includes(e.key)){e.preventDefault();if(options.length){index=(index+(e.key==='ArrowDown'?1:-1)+options.length)%options.length;highlight()}}else if(e.key==='Enter'&&index>=0){e.preventDefault();choose(index)}});
addEventListener('resize',close);addEventListener('scroll',e=>{if(!panel.contains(e.target))close()},true);
})();
