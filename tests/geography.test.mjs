import test from 'node:test';import assert from 'node:assert/strict';
import {generateWorld,describeLevel,PROFILES,hash,wetAt,isLand} from '../src/generator.js';
const examples=['13','21','23','11','15','14'];
test('example seeds produce six different geographies with distinct water coverage and road plans',()=>{
 const worlds=examples.map(generateWorld);assert.equal(new Set(worlds.map(w=>w.profile)).size,6);
 assert.deepEqual(worlds.map(w=>w.profile),[0,1,2,3,4,5]);
 const wet=worlds.map(w=>w.waterMask.reduce((a,b)=>a+b,0)/w.waterMask.length);
 assert.ok(Math.max(...wet)-Math.min(...wet)>.14,wet.join(','));
 assert.equal(new Set(worlds.map(w=>hash(JSON.stringify(w.paths)))).size,6);
 for(const w of worlds){assert.ok(w.paths.length>=w.nodes.length-1);assert.ok(w.paths.some(p=>p.points.some((a,i)=>i&&Math.abs(a[0]-p.points[i-1][0])>5&&Math.abs(a[1]-p.points[i-1][1])>5)));}
 assert.ok(worlds[1].islands.length>0);assert.ok(worlds[4].fields.length>5);assert.ok(worlds[3].hills.some(h=>h.rocky));
});
test('safe platform connectors are single dead-end graph branches and all start nodes are linked',()=>{
 for(const seed of examples){const w=generateWorld(seed),seen=new Set([0]);let changed=true;while(changed){changed=false;for(const p of w.paths){if(seen.has(p.from)&&!seen.has(p.to)){seen.add(p.to);changed=true;}if(seen.has(p.to)&&!seen.has(p.from)){seen.add(p.from);changed=true;}}}assert.equal(seen.size,w.nodes.length,seed);for(const n of w.nodes.filter(n=>n.type==='safe'))assert.equal(w.paths.filter(p=>p.from===n.id||p.to===n.id).length,1,seed);}
});
test('same geography type still varies its coastline, bridges and node locations across seeds',()=>{
 const base=describeLevel('11').profile;let second;for(let i=12;i<100;i++)if(describeLevel(String(i)).profile===base){second=String(i);break;}
 const a=generateWorld('11'),b=generateWorld(second);assert.notDeepEqual(a.water,b.water);assert.notDeepEqual(a.paths,b.paths);assert.notDeepEqual(a.starts,b.starts);
});
test('island centres are dry and every water polygon has consistent winding for union rendering',()=>{
 for(const seed of examples){const w=generateWorld(seed);for(const water of w.water){let area=0;for(let i=0;i<water.points.length;i++){const a=water.points[i],b=water.points[(i+1)%water.points.length];area+=a[0]*b[1]-b[0]*a[1];}assert.ok(area>0);}for(const island of w.islands){const x=island.points.reduce((n,p)=>n+p[0],0)/island.points.length,y=island.points.reduce((n,p)=>n+p[1],0)/island.points.length;assert.equal(wetAt(w,x,y),false);}}
});
test('crossings retain wet spans, connect routes and make their center walkable',()=>{
 for(const seed of examples){const w=generateWorld(seed);for(const bridge of w.bridges){assert.ok(bridge.pathIds.length>0);assert.ok(bridge.pathIds.every(id=>w.paths[id]?.bridgeIds.includes(bridge.id)));assert.ok(wetAt(w,...bridge.waterSpan[0]));assert.ok(wetAt(w,...bridge.waterSpan[1]));assert.equal(isLand(w,bridge.x,bridge.y),true);}}
});
test('reviewed wetland and riverland crossings are single straight decks joining dry banks',()=>{
 for(const seed of ['13','100']){const w=generateWorld(seed);assert.equal(w.bridges.length,1);for(const b of w.bridges){assert.equal(b.points.length,2);assert.ok(b.points.every(p=>!wetAt(w,...p)));for(const id of b.pathIds){const p=w.paths[id].points;assert.ok(p.some((a,i)=>i&&b.points.every(end=>[a,p[i-1]].some(q=>q[0]===end[0]&&q[1]===end[1]))));}}}
});
