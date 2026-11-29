import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import {generateWorld,zoneAt,isWalkable,validateWorld,generateScriptedWorld} from '../src/generator.js';
import {ECOLOGY} from '../src/scenery.js';
const catalog=JSON.parse(fs.readFileSync(new URL('../assets/palette/catalog.json',import.meta.url)));
const ids=new Set(catalog.assets.map(a=>a.id));
const examples=['13','21','23','11','15','14'];
test('new palette contains 100 unique named frames in seven bundled sheets',()=>{
 assert.equal(ids.size,100);assert.equal(catalog.atlases.length,7);
 for(const a of catalog.assets){assert.ok(catalog.atlases.includes(a.atlas));assert.ok(fs.existsSync(new URL('../assets/palette/'+a.atlas,import.meta.url)));assert.equal(a.frame.length,4);assert.ok(a.frame[2]>0&&a.frame[3]>0);}
 const sw=fs.readFileSync(new URL('../sw.js',import.meta.url),'utf8');for(const name of ['catalog.json?v=0.12.0',...catalog.atlases])assert.ok(sw.includes(name));
});
test('each example uses varied assets, woodland districts and composed places',()=>{
 for(const seed of examples){const w=generateWorld(seed),trees=w.objects.filter(o=>o.kind==='tree');assert.equal(w.paletteVersion,'berry-palette-v1');assert.equal(w.sceneryVersion,'habitat-compositions-2');assert.ok(w.forestPatches.length>=28);assert.ok(w.places.length>=10);assert.ok(new Set(w.places.map(p=>p.kind)).size>=3);assert.ok(new Set(w.objects.map(o=>o.assetId)).size>=35);assert.ok(trees.length>=450);assert.ok(trees.length<w.objects.length);assert.ok(trees.every(o=>o.canopy>o.footprint));assert.ok(!w.repaired);}
});
test('tree species obey the local biome and berry sites are reachable',()=>{
 for(const seed of examples){const w=generateWorld(seed);for(const o of w.objects){assert.ok(ids.has(o.assetId),o.assetId);if(o.overlay)assert.ok(ids.has(o.overlay));if(o.kind==='tree'){assert.equal(o.biome,zoneAt(w,o.x,o.y).biome);assert.ok(ECOLOGY[o.biome].trees.includes(o.assetId));}if(o.capacity)assert.equal(isWalkable(w,o.x,o.y),true,seed+' '+o.id);}
  assert.ok(w.objects.filter(o=>o.capacity).length>=80);for(const n of w.starts)assert.ok(w.objects.filter(o=>o.capacity&&Math.hypot(o.x-n.x,o.y-n.y)<330).length>=2);for(const b of w.bridges){assert.ok(ids.has(b.assetId));assert.ok(b.pathIds.length>=1);}
 }
});
test('berry placement excludes disconnected land and occupied building footprints',()=>{
 for(const seed of ['15','32','35','39','79','90']){const w=generateWorld(seed);assert.ok(!w.repaired,seed);assert.equal(validateWorld(w).valid,true);}
});
test('authored JSON retains exact safe positions while receiving the connected palette',()=>{
 const b=JSON.parse(fs.readFileSync(new URL('../levels/8827.v1.json',import.meta.url)));const w=generateScriptedWorld(b);assert.deepEqual(w.platforms.map(o=>[o.x,o.y]),b.safePlatforms);assert.equal(w.paletteVersion,'berry-palette-v1');assert.ok(w.places.length>=10);assert.ok(w.objects.every(o=>ids.has(o.assetId)));assert.equal(w.validation.valid,true);
});
