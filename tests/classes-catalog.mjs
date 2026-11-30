import fs from 'node:fs';import assert from 'node:assert/strict';
const data=JSON.parse(fs.readFileSync('public/classes-catalog.json','utf8'));
assert.equal(data.classes.length,376);assert.equal(new Set(data.classes.map(c=>c.id)).size,data.classes.length);
for(const c of data.classes){assert(c.name&&c.source.startsWith('https://aqwwiki.wikidot.com/'));assert(/^\/class-assets\/[a-zA-Z0-9._-]+$/.test(c.image));assert(data.assetSources[c.image]);assert(fs.existsSync('public'+c.image));assert.equal(new Set(c.skills.map(s=>s.slot)).size,c.skills.length);for(const skill of c.skills){assert(Number.isInteger(skill.slot)&&skill.slot>=1&&skill.slot<=5);assert(skill.name&&data.assetSources[skill.icon]);assert(fs.existsSync('public'+skill.icon))}}
for(const url of Object.values(data.assetSources)){const source=new URL(url);assert.equal(source.protocol,'https:');assert(['aqwwiki.wdfiles.com','i.imgur.com','imgur.com'].includes(source.hostname))}
const lr=data.classes.find(c=>c.id==='legion-revenant-class');assert.equal(lr.skills[1].name,'Atramentous Shade');assert.equal(lr.skills[2].name,'Wicked Purgatory');
console.log('Catalog: 376 unique classes, verified art/icons, trusted URLs and actual skill slot mappings passed.');
