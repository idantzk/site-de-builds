import fs from 'node:fs';import vm from 'node:vm';import assert from 'node:assert/strict';
const context={document:{addEventListener(){},body:{nodeType:0}},MutationObserver:class{observe(){}}};context.window=context;vm.runInNewContext(fs.readFileSync('public/white-background.js','utf8'),context);
const {removeBoundaryWhite}=context.ClassWhiteBackground;
const image=new Uint8ClampedArray(7*7*4).fill(255);
// Dark closed outline surrounding one white detail, like a light eye/armor accent.
for(let y=2;y<=4;y++)for(let x=2;x<=4;x++)if(x===2||x===4||y===2||y===4){const i=(y*7+x)*4;image[i]=20;image[i+1]=20;image[i+2]=20}
const cleaned=removeBoundaryWhite(image,7,7);assert(cleaned);assert.equal(cleaned[3],0);assert.equal(cleaned[(3*7+3)*4+3],255);assert.equal(cleaned[(2*7+2)*4],20);assert.equal(image[3],255);
const dark=new Uint8ClampedArray(7*7*4);for(let n=0;n<49;n++)dark[n*4+3]=255;assert.equal(removeBoundaryWhite(dark,7,7),null);
const transparent=new Uint8ClampedArray(7*7*4);assert.equal(removeBoundaryWhite(transparent,7,7),null);
console.log('White background: edge-only removal, protected white details, untouched originals and non-white/transparent images passed.');
const {refineWhiteGaps,sceneryFor}=context.ClassWhiteBackground;const alpha=new Uint8ClampedArray(image.length).fill(255);alpha[(3*7+3)*4+3]=0;const gaps=refineWhiteGaps(cleaned,alpha);assert.equal(gaps[(3*7+3)*4+3],0);assert.equal(cleaned[(3*7+3)*4+3],255);assert.equal(refineWhiteGaps(cleaned,new Uint8ClampedArray(image.length).fill(255))[(3*7+3)*4+3],255);

const {applyMatte}=context.ClassWhiteBackground;
const original=new Uint8ClampedArray([255,255,255,255,25,120,230,255,255,255,255,128]);
const matte=applyMatte(original,new Uint8Array([255,0,128]));assert.deepEqual([...matte],[255,255,255,255,25,120,230,0,255,255,255,64]);assert.equal(original[7],255);
assert.equal(sceneryFor({origin:{status:'verified',image:'/class-assets/map.png'}}),'/class-assets/map.png');assert.equal(sceneryFor({origin:{status:'verified-multiple-locations',image:'/class-assets/map.png'}}),'/class-assets/map.png');assert.equal(sceneryFor({origin:{status:'unresolved',image:'/class-assets/map.png'}}),null);assert.equal(sceneryFor({origin:{status:'verified',image:'https://evil.example/map.png'}}),null);assert.equal(sceneryFor({}),null);
console.log('Semantic alpha matte preserves original RGB/light details; only verified class-specific maps render.');
