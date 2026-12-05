export function normalizeSeed(value){
  const seed=String(value).trim();
  if(!/^\d{1,20}$/.test(seed))throw new Error('Use a whole-number seed with up to 20 digits.');
  if(BigInt(seed)>18446744073709551615n)throw new Error('Use a seed from 0 to 18446744073709551615.');
  return String(BigInt(seed));
}

function rngFor(seed){
  let state=2166136261;
  for(const digit of seed)state=Math.imul(state^digit.charCodeAt(0),16777619);
  return ()=>{
    state=(state+0x6D2B79F5)|0;
    let t=Math.imul(state^state>>>15,state|1);
    t^=t+Math.imul(t^t>>>7,t|61);
    return ((t^t>>>14)>>>0)/4294967296;
  };
}

export const TILE_SIZE = 128;
const directions = [[0,-1],[1,0],[0,1],[-1,0]];
const patterns = [
  ['PATH_END', 8], ['PATH_STRAIGHT', 10], ['PATH_CORNER', 12],
  ['PATH_T_JUNCTION', 14], ['PATH_CROSSROADS', 15]
];

function pathTile(edges) {
  for (const [id, base] of patterns) {
    for (let turn = 0, rotated = base; turn < 4; turn++, rotated = ((rotated << 1) | (rotated >> 3)) & 15) {
      if (rotated === edges) return {id, rotation: turn * 90};
    }
  }
  throw new Error('Invalid path connections');
}

export function pileArtwork(count) {
  if (count <= 0) return null;
  if (count <= 50) return 'BERRIES_FEW';
  if (count <= 250) return 'BERRIES_MORE';
  return 'BERRIES_MOST';
}

export function overlayPosition(overlay) {
  return overlay.position ?? [.5,.5];
}

const BLOCKED_TILES=new Set([
  'TREE_SINGLE','TREE_CLUSTER','LAKE_WATER','POOL_SMALL','BOULDER_CLUSTER','FALLEN_LOG',
  'BRIDGE_WOOD_BROKEN','BRIDGE_STONE_BROKEN','LAKE_SHORE_STRAIGHT',
  'LAKE_SHORE_OUTER_CORNER','LAKE_SHORE_INNER_CORNER','CABIN_WOOD','WELL_STONE'
]);

export function canTraverse(cell, withWheelbarrow = false) {
  if (!cell || BLOCKED_TILES.has(cell.base.id)) return false;
  return !withWheelbarrow || !cell.overlays?.some(o => ['HOLE_01','HOLE_02'].includes(o.id) && o.state !== 'filled');
}

export function makeTileWorld(value, mode = 'tiles') {
  const seed = normalizeSeed(value), sample = mode === 'sample';
  const columns = sample ? 5 : 100, rows = columns, size = TILE_SIZE;
  const rng = rngFor(seed);
  const cells = Array.from({length: rows * columns}, () => ({base: {id:'GRASS_PLAIN', rotation: Math.floor(rng()*4)*90}}));
  const edges = new Uint8Array(cells.length);
  const at = (x,y) => y*columns+x;
  const add = (x,y,id) => {cells[at(x,y)] = {base:{id, rotation:0}};};
  function road(x,y,toX,toY) {
    if (x !== toX && y !== toY) throw new Error('Path segments must be orthogonal');
    const dx = Math.sign(toX-x), dy = Math.sign(toY-y);
    if (!dx && !dy) return;
    const d = directions.findIndex(([a,b]) => a===dx && b===dy);
    while (x!==toX || y!==toY) {
      edges[at(x,y)] |= 1<<d;
      x+=dx; y+=dy;
      edges[at(x,y)] |= 1<<((d+2)%4);
    }
  }
  function orchard(x,y,w,h,dense=false) {
    road(x,y,x+w,y); road(x+w,y,x+w,y+h);
    road(x+w,y+h,x,y+h); road(x,y+h,x,y);
    for(let j=y+1;j<y+h;j++) for(let i=x+1;i<x+w;i++)
      if(dense || rng()<.45){
        add(i,j,'BERRY_BUSH');
        const id=dense?'BUSH_BERRIES_RIPE_MOST':['BUSH_BERRIES_GREEN','BUSH_BERRIES_RIPE_FEW',
          'BUSH_BERRIES_RIPE_MORE','BUSH_BERRIES_RIPE_MOST'][Math.floor(rng()*4)];
        cells[at(i,j)].overlays=[{id}];
      }
  }

  if(sample) orchard(0,0,4,4,true);
  else {
    for(let y=0;y<rows;y++) for(let x=0;x<columns;x++)
      {
        const chance=rng();
        if(chance<.025)add(x,y,'TREE_CLUSTER');
        else if(chance<.13)add(x,y,'TREE_SINGLE');
        else if(chance<.16)add(x,y,'GRASS_FLOWERS');
        else if(chance<.162)add(x,y,'BOULDER_CLUSTER');
        else if(chance<.164)add(x,y,'FALLEN_LOG');
        else if(chance<.166)add(x,y,'POOL_SMALL');
      }
    road(12,46,87,46);
    for (const x of [18,48,78]) {
      const w=5+Math.floor(rng()*5), h=5+Math.floor(rng()*6);
      const north=14+Math.floor(rng()*9), south=65+Math.floor(rng()*9);
      orchard(x,north,w,h); orchard(x,south,w,h);
      road(x,north+h,x,46); road(x,46,x,south);
    }
    for (let y=32;y<=62;y++) for(let x=57;x<=67;x++) add(x,y,'LAKE_WATER');
    const shore=(x,y,id,rotation)=>{
      add(x,y,id);cells[at(x,y)].base.rotation=rotation;
    };
    for(let x=57;x<=67;x++){
      shore(x,31,'LAKE_SHORE_STRAIGHT',0);
      shore(x,63,'LAKE_SHORE_STRAIGHT',180);
      add(x,46,'BRIDGE_WOOD_DECK');
    }
    for(let y=32;y<=62;y++){
      shore(56,y,'LAKE_SHORE_STRAIGHT',270);
      shore(68,y,'LAKE_SHORE_STRAIGHT',90);
    }
    shore(56,46,'BRIDGE_WOOD_APPROACH',0);
    shore(68,46,'BRIDGE_WOOD_APPROACH',180);
    for(const [x,y,id] of [[15,44,'CABIN_WOOD'],[16,47,'CLEARING_FARMYARD'],
      [17,47,'SUPPLY_SHED'],[75,44,'WELL_STONE'],[76,44,'CLEARING_STONE_COURTYARD'],
      [85,47,'CAMP_TENT'],[86,47,'CLEARING_FOREST_POCKET'],[87,47,'CLEARING_LAKESIDE']])add(x,y,id);
    for(const [x,y] of [[12,45],[87,45],[18,33],[78,57]]) add(x,y,'START_PLATFORM_WOOD');
    for(const [x,y] of [[78,33],[48,58],[18,57]]) add(x,y,'SAFE_PLATFORM_STONE');

    // Keep the A7/A8 fixture stable for every seed, with a clearing at C8.
    road(0,5,0,7); road(0,7,2,7);
    add(2,7,'CLEARING_PATH_ENTRY');
    cells[at(0,6)].overlays=[{type:'dropped_berries',count:180}];
    cells[at(0,7)].overlays=[{id:'HOLE_01',rotation:90,state:'open'}];
    for(let y=6;y<10;y++) for(let x=2;x<6;x++)
      if(x!==2 || y!==7) add(x,y,'CLEARING_GRASS_WIDE');
    add(4,8,'CLEARING_DRONE_PAD');
  }
  edges.forEach((value,i)=>{
    const cell = cells[i];
    if(value && !['BRIDGE_WOOD_DECK','BRIDGE_WOOD_APPROACH','CLEARING_PATH_ENTRY'].includes(cell.base.id)) cell.base=pathTile(value);
    if(value) cell.exits=value;
  });

  return {seed, columns, rows, size, cells, width:columns*size,height:rows*size,
    sourceType:'tiles', sourceLabel:sample?'Tile sample':'Seeded tiles',
    name:sample?'Berry loop':'Woodland routes',
    cameraFocus: sample ? null : [2.8*size,8*size],
    checksum:`tile-v2-${mode}-${seed}`, safeCount:sample?0:3};
}

export function makeCatalogueWorld(seed,assets){
  const hostFor=id=>{
    if(id.startsWith('BUSH_BERRIES_'))return 'BERRY_BUSH';
    if(id.startsWith('SAFE_'))return 'SAFE_PLATFORM_STONE';
    if(id.startsWith('START_'))return 'START_PLATFORM_WOOD';
    if(id.startsWith('BERRIES_')||id.startsWith('HOLE_'))return 'PATH_STRAIGHT';
    return 'GRASS_PLAIN';
  };
  const cells=assets.map(asset=>asset.kind==='base'
    ?{slot:asset.slot,base:{id:asset.id,rotation:0}}
    :{slot:asset.slot,base:{id:hostFor(asset.id),rotation:0},overlays:[
      ...(asset.id.startsWith('WHEELBARROW_BERRIES_')?[{id:'WHEELBARROW_EMPTY'}]:[]),
      {id:asset.id}
    ]});
  return {seed,columns:10,rows:10,size:TILE_SIZE,cells,width:10*TILE_SIZE,height:10*TILE_SIZE,
    sourceType:'catalogue',sourceLabel:'100 assets',name:'Tile catalogue',safeCount:0,checksum:'tile-catalogue-v1'};
}
