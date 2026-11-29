import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import {loadLevel} from '../src/level-loader.js';

const base=new URL('../levels/',import.meta.url);
const catalog=JSON.parse(fs.readFileSync(new URL('../assets/palette/catalog.json',import.meta.url),'utf8'));
const assetIds=new Set(catalog.assets.map(a=>a.id));
const fetcher=async url=>({ok:true,json:async()=>JSON.parse(fs.readFileSync(new URL(url), 'utf8'))});

test('seed 1 loads the existing fixed backdrop with named placements and walkability data',async()=>{
 const world=await loadLevel('1',{fetcher,baseURL:base});
 assert.equal(world.sourceType,'backdrop');assert.equal(world.backdrop,'woodland-01.webp');assert.equal(world.width,10000);assert.equal(world.height,3000);
 assert.equal(world.objects.length,5);assert.ok(world.objects.some(o=>o.label==='Safe Zone 1'));assert.equal(world.bridge.label,'Willow Crossing');assert.ok(world.bridge.states.intact.walkabilityImage);assert.equal(world.bridge.states.broken.walkabilityImage,null);
 assert.equal(world.walkability.image,'woodland-01/ground-walkability.png');assert.equal(world.walkability.width,6000);assert.equal(world.walkability.height,1800);
 for(const o of world.objects){assert.ok(o.label&&o.assetId);assert.ok(assetIds.has(o.assetId));if(o.overlay)assert.ok(assetIds.has(o.overlay));assert.ok(Number.isFinite(o.angleRadians));assert.ok(o.orientation);assert.ok(o.x>=0&&o.x<=10000);assert.ok(o.y>=0&&o.y<=3000);assert.ok(o.size>0);assert.ok(o.walkableArea===null||o.walkableArea.shape);}
 const mask=fs.readFileSync(new URL('../assets/landscapes/woodland-01/ground-walkability.png',import.meta.url));assert.equal(mask.toString('ascii',1,4),'PNG');assert.equal(mask.readUInt32BE(16),6000);assert.equal(mask.readUInt32BE(20),1800);
});

test('seeds 2 through 10 stay empty instead of falling back to legacy procedural maps',async()=>{
 for(let seed=2;seed<=10;seed++){const world=await loadLevel(String(seed),{fetcher,baseURL:base});assert.equal(world.empty,true,String(seed));assert.equal(world.objects.length,0);}
});

test('procedural worlds remain available above the curated seed range',async()=>{
 const world=await loadLevel('11',{fetcher,baseURL:base});assert.equal(world.seed,'11');assert.equal(world.sourceType,'generated');assert.ok(world.objects.length>0);assert.equal(world.backdrop,null);
});
