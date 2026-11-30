import fs from 'node:fs';import assert from 'node:assert/strict';
const d=JSON.parse(fs.readFileSync('public/classes-catalog.json'));
assert.equal(d.classes.filter(c=>c.origin).length,376);
let verified=0;for(const c of d.classes){const o=c.origin;if(!o.image)continue;verified++;assert(['verified','verified-multiple-locations'].includes(o.status));assert(o.mapName);assert(o.mapSource.startsWith('https://aqwwiki.wikidot.com/'));assert(o.provenance.some(p=>p.source===c.source));assert(o.provenance.some(p=>p.source===o.mapSource));assert(d.assetSources[o.image]);assert(fs.existsSync('public'+o.image));}
assert.equal(verified,302);
for(const [id,map]of Object.entries({'legion-revenant-class':'revenant','archpaladin-ac':'darkthronehub','chrono-shadowhunter':'heromart','lord-of-order-quest':'battleoff','verus-doomknight-class':'terminatemple'}))assert.equal(d.classes.find(c=>c.id===id).origin.mapName,map);
assert(!d.classes.find(c=>c.id==='chronomancer').origin.image);
console.log('Origins: 302 verified maps with class-to-acquisition provenance; no invented map for menu-only classes.');
