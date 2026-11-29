import test from 'node:test';import assert from 'node:assert/strict';
import {generateWorld,describeLevel,normalizeSeed,validateWorld,isWalkable} from '../src/generator.js';
test('canonical 64-bit seed input preserves precision and rejects invalid seeds',()=>{
 assert.equal(normalizeSeed(' 008827 '),'8827');assert.equal(normalizeSeed('18446744073709551615'),'18446744073709551615');
 for(const bad of ['-1','1.5','abc','', '18446744073709551616'])assert.throws(()=>normalizeSeed(bad));
});
test('curated seeds cannot be sent through the legacy procedural generator',()=>{for(const seed of ['1','2','10'])assert.throws(()=>generateWorld(seed),/reserved for curated backdrops/);});
test('same world repeats exactly, independent of unconnected descriptors',()=>{
 const a=generateWorld('8827');describeLevel('42');const b=generateWorld('008827');assert.deepEqual(a,b);assert.equal(a.safeCount,2);
 assert.equal(a.width,10000);assert.equal(a.height,3000);assert.equal(a.starts.length,20);assert.equal(a.platforms.length,2);
});
test('seed corpus keeps all spawn exits, safe approaches and resource sites connected',()=>{
 for(const seed of ['0','11','12','42','8827','8828','777','2026','999999','4294967296','18446744073709551615']){
  const w=generateWorld(seed),report=validateWorld(w);assert.equal(report.valid,true,seed+': '+report.failures.join(';'));
  assert.equal(w.safeCount,describeLevel(seed).safeCount);assert.equal(w.platforms.length,w.safeCount);
  for(const p of w.starts)assert.equal(isWalkable(w,p.x,p.y),true,seed+' spawn '+p.id);
  assert.ok(w.piles.some(p=>p.type==='stones'));assert.ok(w.piles.some(p=>p.type==='sticks'));
  assert.ok(w.piles.every(p=>p.refillSeconds===60));
 }
});
test('safe interiors are deliberately blocked; validation checks the actual outer approaches',()=>{
 const w=generateWorld('8827');for(const p of w.platforms){assert.equal(isWalkable(w,p.x,p.y),false);assert.equal(isWalkable(w,p.x,p.y,{openPlatforms:true}),true);}
});
test('safe count is seed-defined and does not increase with seed magnitude',()=>{
 const counts=Array.from({length:40},(_,i)=>describeLevel(String(i)).safeCount);
 assert.ok(new Set(counts).size>=4);assert.ok(counts.some((n,i)=>i>0&&n<counts[i-1]));
});

test('taller world has seeded scenery in its upper and lower thirds',()=>{const w=generateWorld('8827');assert.ok(w.objects.some(o=>o.y<600));assert.ok(w.objects.some(o=>o.y>2400));assert.ok(w.patches.some(o=>o.y>2400));});
