/** Pure, DOM-free, deterministic world data. Independent of renderer and authentication. */
export const WORLD_WIDTH = 10000;
export const WORLD_HEIGHT = 3000;
export const GENERATOR_VERSION = 'tf-field-2';
export const CELL = 25;
export const BIOMES = [
  { id: 'meadow', name: 'Wildflower meadows', ground: '#a8bd6b', patch: '#b9c97a', path: '#dacc9e', water: '#459d9c', trees: [0,2,7], density: 0.45 },
  { id: 'oldwood', name: 'Old woodland', ground: '#809c60', patch: '#98ae6a', path: '#cbbf94', water: '#428f91', trees: [0,1,3,6], density: 1.2 },
  { id: 'amber', name: 'Amberwood', ground: '#bdaf68', patch: '#d1bd76', path: '#dfcfa0', water: '#469c9c', trees: [4,5,2], density: 0.85 },
  { id: 'granite', name: 'Granite hollows', ground: '#a5ad8a', patch: '#c2c3a2', path: '#ddd3b5', water: '#518e91', trees: [1,2,6], density: 0.55 },
  { id: 'reed', name: 'Reedwater', ground: '#8aaa7c', patch: '#a5bc89', path: '#cec9a0', water: '#3a989b', trees: [3,2,0], density: 0.6 },
  { id: 'orchard', name: 'Old orchard', ground: '#9eb374', patch: '#b4c485', path: '#dfcfa4', water: '#4e9994', trees: [0,2,4], density: 0.65 }
];
export function hash(text) {
  let h = 2166136261;
  for (let i = 0; i < text.length; i++) h = Math.imul(h ^ text.charCodeAt(i), 16777619);
  h ^= h >>> 16; h = Math.imul(h, 0x7feb352d); h ^= h >>> 15;
  return h >>> 0;
}
export function rngFor(seed, domain) {
  let state = hash(`${domain==='safe-count:v1'?'tf-strip-1':GENERATOR_VERSION}:${seed}:${domain}`);
  return () => { let t = state += 0x6D2B79F5; t = Math.imul(t ^ t >>> 15, t | 1); t ^= t + Math.imul(t ^ t >>> 7, t | 61); return ((t ^ t >>> 14) >>> 0) / 4294967296; };
}
export function normalizeSeed(value) {
  const s = String(value).trim();
  if (!/^\d{1,20}$/.test(s)) throw new Error('Use a whole-number seed with up to 20 digits.');
  if (BigInt(s) > 18446744073709551615n) throw new Error('Use a seed from 0 to 18446744073709551615.');
  return s.replace(/^0+(?=\d)/, '');
}
export function describeLevel(value) {
  const seed = normalizeSeed(value);
  return { seed, version: GENERATOR_VERSION, width: WORLD_WIDTH, height: WORLD_HEIGHT,
    safeCount: 1 + Math.floor(rngFor(seed, 'safe-count:v1')() * 5) };
}
const q = n => Math.round(n * 10) / 10;
const clamp = (v, a, b) => Math.max(a, Math.min(b, v));
export function riverY(world, x) {
  const p = world.terrain;
  return q(WORLD_HEIGHT/2 + Math.sin(x / p.waveA + p.phase) * 79 + Math.sin(x / p.waveB + p.phase * .7) * 28);
}
export function riverWidth(world, x) { return q(67 + 13 * Math.sin(x / 470 + world.terrain.phase)); }
export function roadY(world, x, side) { return q(riverY(world,x) + side * 650 + Math.sin(x / 380 + world.terrain.phase) * 13); }
export function nearRoad(world, x, y, clearance = 65) {
  if (Math.abs(y - roadY(world, x, -1)) < clearance || Math.abs(y - roadY(world, x, 1)) < clearance) return true;
  return world.platforms.some(p => Math.abs(x-p.x)<clearance && y>Math.min(p.y,roadY(world,p.x,p.side))-clearance && y<Math.max(p.y,roadY(world,p.x,p.side))+clearance) || world.bridges.some(b => Math.abs(x-b.x) < clearance && y > b.y-720 && y < b.y+720);
}
function protectedAt(world,x,y,extra=0) {
  return world.reservations.some(p => Math.hypot(p.x-x,p.y-y) < p.r+extra);
}
export function isLand(world,x,y) {
  if (x < 0 || x > WORLD_WIDTH || y < 0 || y > WORLD_HEIGHT) return false;
  const wet = Math.abs(y-riverY(world,x)) < riverWidth(world,x)/2;
  const bridge = world.bridges.some(b => Math.abs(x-b.x)<b.width/2 && Math.abs(y-b.y)<100);
  if (wet && !bridge) return false;
  if (world.ponds.some(p => ((x-p.x)/p.rx)**2+((y-p.y)/p.ry)**2 < 1)) return false;
  return true;
}
export function isWalkable(world,x,y,{openPlatforms=false, radius=9, collisionObjects=world.objects}={}) {
  if (!isLand(world,x,y)) return false;
  for (const [dx,dy] of [[radius,0],[-radius,0],[0,radius],[0,-radius]]) if (!isLand(world,x+dx,y+dy)) return false;
  if (!openPlatforms && world.platforms.some(p => Math.hypot(p.x-x,p.y-y)<p.r+radius)) return false;
  return !collisionObjects.some(p => p.block && Math.abs(p.x-x)<40 && Math.abs(p.y-y)<40 && Math.hypot(p.x-x,p.y-y)<p.block+radius);
}
export function validateWorld(world) {
  const cols=WORLD_WIDTH/CELL, rows=WORLD_HEIGHT/CELL;
  // Broad-phase collision buckets avoid scanning every tree for each navigation cell.
  const buckets=new Map();
  for(const o of world.objects)if(o.block){const key=`${Math.floor(o.x/100)},${Math.floor(o.y/100)}`;if(!buckets.has(key))buckets.set(key,[]);buckets.get(key).push(o);}
  const check=(x,y)=>{const bx=Math.floor(x/100),by=Math.floor(y/100),near=[];for(let dy=-1;dy<=1;dy++)for(let dx=-1;dx<=1;dx++)near.push(...(buckets.get(`${bx+dx},${by+dy}`)||[]));return isWalkable(world,x,y,{collisionObjects:near});};
  const walk = new Uint8Array(cols*rows);
  for (let y=0;y<rows;y++) for(let x=0;x<cols;x++) walk[y*cols+x]=check(x*CELL+CELL/2,y*CELL+CELL/2)?1:0;
  function nearest(x,y) {
    const cx=clamp(Math.floor(x/CELL),0,cols-1), cy=clamp(Math.floor(y/CELL),0,rows-1);
    for(let r=0;r<=3;r++) for(let dy=-r;dy<=r;dy++) for(let dx=-r;dx<=r;dx++) {
      const nx=cx+dx,ny=cy+dy;
      if(nx>=0&&nx<cols&&ny>=0&&ny<rows&&walk[ny*cols+nx]) return ny*cols+nx;
    }
    return -1;
  }
  const seen=new Uint8Array(cols*rows), queue=new Int32Array(cols*rows);
  let head=0,tail=0;
  const start=nearest(world.starts[0].x,world.starts[0].y);
  if(start>=0) {queue[tail++]=start;seen[start]=1;}
  while(head<tail) {
    const i=queue[head++],x=i%cols;
    for(const n of [x>0?i-1:-1,x<cols-1?i+1:-1,i-cols,i+cols]) if(n>=0&&n<seen.length&&walk[n]&&!seen[n]) {seen[n]=1;queue[tail++]=n;}
  }
  const failures=[];
  for(const p of world.starts) {
    const i=nearest(p.x,p.y); if(!isWalkable(world,p.x,p.y)||i<0||!seen[i]) failures.push(`Starting circle ${p.id} is not reachable.`);
  }
  for(const p of world.platforms) for(const [dx,dy] of [[85,0],[-85,0],[0,85],[0,-85]]) {
    const x=p.x+dx,y=p.y+dy,i=nearest(x,y);
    if(!isWalkable(world,x,y)||i<0||!seen[i]) failures.push(`Safe platform ${p.id} approach is obstructed.`);
  }
  for (const p of world.piles) { const i=nearest(p.x,p.y); if(i<0||!seen[i]) failures.push(`Supply ${p.id} is unreachable.`); }
  return {valid:failures.length===0, failures, reachableCells:tail, checkedStarts:world.starts.length, checkedSafePlatforms:world.platforms.length};
}
export function generateWorld(value) {
  const descriptor=describeLevel(value),{seed}=descriptor;
  const r=rngFor(seed,'terrain'), slots=rngFor(seed,'platform-positions'), scenery=rngFor(seed,'scenery');
  const world={...descriptor,terrain:{phase:q(r()*6.28),waveA:q(650+r()*450),waveB:q(210+r()*220)},regions:[],bridges:[],platforms:[],starts:[],reservations:[],ponds:[],objects:[],piles:[],patches:[],flowers:[],landmarks:[]};
  let previous=-1;
  const rb=rngFor(seed,'biomes');
  for(let i=0;i<10;i++) {let bi=Math.floor(rb()*BIOMES.length); if(bi===previous) bi=(bi+1)%BIOMES.length; previous=bi; world.regions.push({id:i,x:i*1000,width:1000,biome:bi});}
  for(let i=0;i<10;i++){const x=q(460+i*1000+r()*110); world.bridges.push({id:i,x,y:riverY(world,x),width:80});}
  for(let i=0;i<20;i++) {const x=240+i*500,side=i%2?-1:1,y=roadY(world,x,side);world.starts.push({id:i+1,x,y,r:28});world.reservations.push({x,y,r:70});}
  for(let i=0;i<descriptor.safeCount;i++) {
    const x=q(350+(i+.25+slots()*.5)*(9300/descriptor.safeCount)),side=slots()<.5?-1:1;
    const y=q(clamp(riverY(world,x)+side*(850+slots()*360),115,WORLD_HEIGHT-115));
    world.platforms.push({id:i+1,x,y,r:48,side});world.reservations.push({x,y,r:145});
  }
  for(const b of world.bridges)world.reservations.push({x:b.x,y:b.y,r:125});
  // Ponds never cross the two guaranteed land corridors or reserved approaches.
  for(let i=0;i<30;i++) {
    const x=q(150+r()*(WORLD_WIDTH-300)),y=q(80+r()*(WORLD_HEIGHT-160)),rx=q(35+r()*65),ry=q(22+r()*22);
    if(!nearRoad(world,x,y,130)&&!protectedAt(world,x,y,rx))world.ponds.push({x,y,rx,ry});
  }
  for(const region of world.regions) {
    const biome=BIOMES[region.biome], rr=rngFor(seed,`region:${region.id}`);
    for(let j=0;j<18;j++)world.patches.push({x:q(region.x+rr()*1000),y:q(rr()*WORLD_HEIGHT),rx:q(45+rr()*210),ry:q(25+rr()*90),region:region.id,angle:q(rr()*6.28)});
    const clusters=Array.from({length:21},()=>({x:region.x+rr()*1000,y:rr()*WORLD_HEIGHT}));
    const tries=Math.floor(780*biome.density);
    for(let j=0;j<tries;j++) {
      const c=clusters[j%clusters.length];
      const x=q(clamp(c.x+(scenery()-.5)*340,region.x+15,region.x+985)),y=q(clamp(c.y+(scenery()-.5)*420,30,WORLD_HEIGHT-30));
      if(!isLand(world,x,y)||Math.abs(y-riverY(world,x))<riverWidth(world,x)/2+38||nearRoad(world,x,y,72)||protectedAt(world,x,y,30))continue;
      if(world.objects.some(p=>Math.abs(p.x-x)<29&&Math.abs(p.y-y)<29))continue;
      let sprite=biome.trees[Math.floor(scenery()*biome.trees.length)];
      if(biome.id==='granite'&&scenery()<.45)sprite=13;
      if(biome.id==='reed'&&scenery()<.3)sprite=14;
      world.objects.push({id:`o${region.id}-${j}`,x,y,sprite,size:q(sprite===13?60+scenery()*45:75+scenery()*70),angle:q((scenery()-.5)*.7),block:sprite===13?16:10});
    }
    // Harvestable and supply objects use pre-cleared path edges.
    for(let j=0;j<13;j++) {
      const x=q(region.x+90+rr()*820),side=rr()<.5?-1:1,y=q(roadY(world,x,side)+(rr()<.5?-1:1)*(52+rr()*24));
      if(protectedAt(world,x,y,24)||!isLand(world,x,y))continue;
      world.objects.push({id:`b${region.id}-${j}`,x,y,sprite:rr()<.65?8:9,size:q(46+rr()*25),angle:0,block:0,capacity:Math.floor(150+rr()*400)});
    }
    for(let j=0;j<4;j++) {
      const x=q(region.x+120+j*225+rr()*35),side=j%2?1:-1,y=q(roadY(world,x,side)+(j%2?52:-52));
      if(!protectedAt(world,x,y,20))world.piles.push({id:`p${region.id}-${j}`,x,y,type:j%2?'sticks':'stones',sprite:j%2?11:10,stock:j%2?6:24,refillSeconds:60});
    }
    const lx=region.x+720,side=region.id%2?1:-1,ly=clamp(roadY(world,lx,side)+side*110,70,WORLD_HEIGHT-70);
    if(!protectedAt(world,lx,ly,45))world.landmarks.push({x:lx,y:q(ly),type:region.id%4,region:region.id});
    for(let j=0;j<330;j++) {const x=q(region.x+rr()*1000),y=q(rr()*WORLD_HEIGHT);if(isLand(world,x,y)&&!nearRoad(world,x,y,45))world.flowers.push({x,y,kind:Math.floor(rr()*4),scale:q(.6+rr()*.8)});}
  }
  // Decoration never occupies reserved paths/clearings. Remove a rare trunk that blocks a supply point.
  world.objects=world.objects.filter(o=>!o.block||!world.piles.some(p=>Math.hypot(o.x-p.x,o.y-p.y)<50));
  let validation=validateWorld(world);
  if(!validation.valid) {
    // Structural fallback removes collidable scenery/ponds, never adds safe platforms.
    world.objects=world.objects.map(o=>({...o,block:0}));world.ponds=[];
    validation=validateWorld(world);world.repaired=true;
  }
  if(!validation.valid)throw new Error('Terrain validation failed: '+validation.failures[0]);
  world.validation=validation;
  world.checksum=hash(JSON.stringify(world)).toString(16).padStart(8,'0');
  return world;
}
