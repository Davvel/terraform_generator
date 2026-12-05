import test from 'node:test';
import assert from 'node:assert/strict';
import {makeTileWorld, canTraverse, overlayPosition, pileArtwork} from '../src/tile-world.js';
import {Camera} from '../src/camera.js';

function assertConnectedEdges(world) {
  const {columns, rows, cells} = world;
  for(let y=0;y<rows;y++) for(let x=0;x<columns;x++) {
    const exits=cells[y*columns+x].exits??0;
    for(const [bit,dx,dy,other] of [[1,0,-1,4],[2,1,0,8],[4,0,1,1],[8,-1,0,2]]) {
      if(!(exits&bit))continue;
      assert.ok(x+dx>=0 && x+dx<columns && y+dy>=0 && y+dy<rows);
      assert.ok(cells[(y+dy)*columns+x+dx].exits&other);
    }
  }
}

test('loop uses nine bushes, twelve straights and four rotated corners', () => {
  const world=makeTileWorld('1','sample');
  const ids=world.cells.map(c=>c.base.id);
  assert.equal(ids.filter(i=>i==='BERRY_BUSH').length,9);
  assert.equal(ids.filter(i=>i==='PATH_STRAIGHT').length,12);
  assert.deepEqual(world.cells.filter(c=>c.base.id==='PATH_CORNER').map(c=>c.base.rotation),[270,0,180,90]);
  assertConnectedEdges(world);
});

test('legacy reserved seeds generate deterministic tile boards with reciprocal path edges', () => {
  for(const seed of ['1','2','8827']){
    const world=makeTileWorld(seed);
    assert.equal(world.cells.length,10000);
    assert.deepEqual(world,makeTileWorld(seed));
    assertConnectedEdges(world);
  }
  assert.notDeepEqual(makeTileWorld('1').cells,makeTileWorld('2').cells);
});

test('A7 berry bands and A8 hole state are independent of their base tiles', () => {
  const {cells}=makeTileWorld('8827');
  assert.equal(cells[600].overlays[0].count,180);
  assert.deepEqual([0,1,50,51,250,251].map(pileArtwork),[null,'BERRIES_FEW','BERRIES_FEW','BERRIES_MORE','BERRIES_MORE','BERRIES_MOST']);
  const a8=cells[700],hole=a8.overlays[0];
  assert.deepEqual(overlayPosition(hole),[.5,.5]);
  assert.deepEqual(overlayPosition({...hole,position:[.35,.6]}),[.35,.6]);
  assert.equal(canTraverse(a8),true);
  assert.equal(canTraverse(a8,true),false);
  hole.state='filled';
  assert.equal(canTraverse(a8,true),true);
  assert.equal(a8.base.id,'PATH_CORNER');
});

test('tile overview contains the entire square on resize and can switch back to a strip',()=>{
  const camera=new Camera();
  camera.resize(1000,500);
  camera.setWorldSize(12800,12800,true);
  assert.equal(camera.bounds.top,0);
  assert.ok(camera.bounds.left<=0);
  camera.setWorldSize(10000,3000);
  assert.equal(camera.bounds.top,0);
  assert.ok(camera.bounds.left>0);
});

test('the numbered catalogue resolves all 100 base and overlay entries through the renderer',async()=>{
  const {readFileSync,existsSync}=await import('node:fs');
  const {makeCatalogueWorld}=await import('../src/tile-world.js?v=0.16.0');
  const {paintTileWorld}=await import('../src/tile-view.js?v=0.16.0');
  const folder=new URL('../assets/tiles/',import.meta.url);
  const {assets}=JSON.parse(readFileSync(new URL('catalog.json',folder),'utf8'));
  const ids=JSON.parse(readFileSync(new URL('ids.json',folder),'utf8'));
  assert.deepEqual(assets.map(a=>a.id),ids);
  assert.equal(new Set(ids).size,100);
  assert.equal(new Set(assets.map(a=>a.rect.join(','))).size,100);
  for(const a of assets)assert.ok(existsSync(new URL(a.file,folder)),a.id);
  const atlas={image:{},frames:new Map(assets.map(a=>[a.id,a.rect]))};
  const calls=new Set();
  const ctx={
    drawImage(_image,x,y){calls.add(`${x},${y}`);},
    save(){},restore(){},translate(){},rotate(){},fillRect(){},strokeRect(){},fillText(){}
  };
  const catalogue=makeCatalogueWorld('1',assets);
  const options={grid:false,night:false,walkability:false,selected:-1};
  paintTileWorld(ctx,{scale:1,bounds:{left:0,top:0,right:catalogue.width,bottom:catalogue.height}},catalogue,atlas,options);
  assert.equal(calls.size,100);
  for(const mode of ['sample','tiles']){
    const world=makeTileWorld('2',mode);
    paintTileWorld(ctx,{scale:1,bounds:{left:0,top:0,right:world.width,bottom:world.height}},world,atlas,options);
  }
  assert.ok(!existsSync(new URL('../assets/palette',import.meta.url)));
  assert.ok(!existsSync(new URL('../assets/landscapes',import.meta.url)));
});
