import test from 'node:test';import assert from 'node:assert/strict';import fs from 'node:fs';
import {loadLevel} from '../src/level-loader.js';import {validateBlueprint} from '../src/blueprint.js';import {generateScriptedWorld,generateWorld,isLand} from '../src/generator.js';
const blueprint=JSON.parse(fs.readFileSync(new URL('../levels/8827.v1.json',import.meta.url),'utf8'));
function mock(index,document=blueprint,status=200){const calls=[];return {calls,fetcher:async url=>{calls.push(String(url));const registry=String(url).endsWith('/index.json');return {ok:registry||status===200,json:async()=>registry?index:document};}};}
const registry={schemaVersion:1,levels:{'8827':{file:'8827.v1.json',name:'Quietwater Refuge'}}};
test('registered seed uses its JSON and canonical seed lookup; unlisted seed uses existing generator',async()=>{
 const a=mock(registry);const scripted=await loadLevel('008827',{fetcher:a.fetcher,baseURL:'https://example.invalid/repo/levels/'});assert.equal(scripted.sourceType,'scripted');assert.equal(scripted.name,'Quietwater Refuge');assert.equal(scripted.safeCount,2);assert.deepEqual(scripted.platforms.map(p=>[p.x,p.y]),blueprint.safePlatforms);assert.equal(scripted.validation.valid,true);assert.equal(a.calls.length,2);
 const b=mock(registry);const generated=await loadLevel('11',{fetcher:b.fetcher,baseURL:'https://example.invalid/repo/levels/'});assert.equal(generated.sourceType,'generated');assert.equal(generated.checksum,generateWorld('11').checksum);assert.equal(b.calls.length,1);
});
test('scripted compilation repeats exactly and leaves the authored document untouched',()=>{const original=JSON.stringify(blueprint);const a=generateScriptedWorld(blueprint),b=generateScriptedWorld(blueprint);assert.deepEqual(a,b);assert.equal(JSON.stringify(blueprint),original);assert.equal(isLand(a,6400,1500),true);assert.ok(a.bridges.length>0);assert.equal(a.piles.every(p=>p.refillSeconds===60),true);});
test('broken registered resources do not silently substitute a different procedural map',async()=>{
 const a=mock(registry,blueprint,404);await assert.rejects(loadLevel('8827',{fetcher:a.fetcher,baseURL:'https://example.invalid/levels/'}),/could not load/);
 const b=mock(registry,{...blueprint,id:'77'});await assert.rejects(loadLevel('8827',{fetcher:b.fetcher,baseURL:'https://example.invalid/levels/'}),/does not match/);
 const c=mock({schemaVersion:1,levels:{'8827':{file:'../secret.json'}}});await assert.rejects(loadLevel('8827',{fetcher:c.fetcher,baseURL:'https://example.invalid/levels/'}),/invalid/);
});
test('blueprint validation rejects unsupported references, coordinates and unsafe geometry',()=>{
 for(const patch of [{paletteVersion:'missing-palette'},{generatorVersion:'unknown'},{profile:'moon'},{size:[1000,1000]},{safePlatforms:[[6400,1500],[6410,1500]]},{islands:[{id:'x',in:'missing',center:[6400,1500],radius:[200,200]}]},{water:[{id:'x',kind:'lake',center:[NaN,500],radius:[100,100]}]}])assert.throws(()=>validateBlueprint({...blueprint,...patch}));
 assert.throws(()=>generateScriptedWorld({...blueprint,islands:[{...blueprint.islands[0],center:[2800,2500]}]}),/must fit/);
});
