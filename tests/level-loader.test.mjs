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
 assert.equal(world.sourceType,'backdrop');assert.equal(world.backdrop,'woodland-01/level-1-painted.webp');assert.equal(world.width,10000);assert.equal(world.height,3000);
 assert.deepEqual(world.startPositions.map(p=>p.id),Array.from({length:8},(_,i)=>'base_'+(i+1)));
 assert.ok(world.startPositions.every(p=>!p.walkableArea));assert.ok(world.objects.every(p=>p.baked));
 assert.equal(world.objects.length,5);assert.ok(world.objects.some(o=>o.label==='Safe Zone 1'));assert.equal(world.bridge.label,'Willow Crossing');assert.ok(world.bridge.states.intact.walkabilityImage);assert.ok(world.bridge.states.broken.walkabilityImage);
 assert.equal(world.walkability.image,'woodland-01/level-1-ground.png');assert.equal(world.walkability.width,6000);assert.equal(world.walkability.height,1800);
 for(const o of world.objects){assert.ok(o.label&&o.assetId);assert.ok(assetIds.has(o.assetId));if(o.overlay)assert.ok(assetIds.has(o.overlay));assert.ok(Number.isFinite(o.angleRadians));assert.ok(o.orientation);assert.ok(o.x>=0&&o.x<=10000);assert.ok(o.y>=0&&o.y<=3000);assert.ok(o.size>0);assert.ok(o.walkableArea===null||o.walkableArea.shape);}
 const mask=fs.readFileSync(new URL('../assets/landscapes/woodland-01/level-1-ground.png',import.meta.url));assert.equal(mask.toString('ascii',1,4),'PNG');assert.equal(mask.readUInt32BE(16),6000);assert.equal(mask.readUInt32BE(20),1800);
});

test('seeds 2 through 10 stay empty instead of falling back to legacy procedural maps',async()=>{
 for(let seed=2;seed<=10;seed++){const world=await loadLevel(String(seed),{fetcher,baseURL:base});assert.equal(world.empty,true,String(seed));assert.equal(world.objects.length,0);}
});

test('procedural worlds remain available above the curated seed range',async()=>{
 const world=await loadLevel('11',{fetcher,baseURL:base});assert.equal(world.seed,'11');assert.equal(world.sourceType,'generated');assert.ok(world.objects.length>0);assert.equal(world.backdrop,null);
});

test('Level 1 resolves deck permission independently by crossing ID',async()=>{
 const {isSceneWalkable}=await import('../src/scene-walkability.js');
 const scene=await loadLevel('1',{fetcher,baseURL:base});
 const [timber,stone]=scene.sceneBridges;
 const masks=new Map(scene.sceneBridges.map(b=>[b.states.intact.walkabilityImage,{width:1,height:1,data:[0,0,0,255]}]));
 const middle=b=>[b.worldRect[0]+b.worldRect[2]/2,b.worldRect[1]+b.worldRect[3]/2];
 assert.equal(isSceneWalkable(scene,masks,...middle(timber)),false);
 assert.equal(isSceneWalkable(scene,masks,...middle(stone)),true);
 const states={[timber.id]:'intact',[stone.id]:'broken'};
 assert.equal(isSceneWalkable(scene,masks,...middle(timber),states),true);
 assert.equal(isSceneWalkable(scene,masks,...middle(stone),states),false);
});
