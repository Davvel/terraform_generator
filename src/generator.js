import {populatePalette,ECOLOGY} from './scenery.js?v=0.6.0';
import {validateBlueprint} from './blueprint.js?v=0.6.0';
/** Deterministic semantic landscape planning. No DOM, network or runtime randomness. */
export const WORLD_WIDTH=10000, WORLD_HEIGHT=3000, CELL=25;
export const GENERATOR_VERSION='tf-geography-4';
const DESCRIPTOR_VERSION='tf-geography-3';
export const BIOMES = [
  { id: 'meadow', name: 'Wildflower meadows', ground: '#a8bd6b', patch: '#b9c97a', path: '#dacc9e', water: '#459d9c' },
  { id: 'oldwood', name: 'Old woodland', ground: '#809c60', patch: '#98ae6a', path: '#cbbf94', water: '#428f91' },
  { id: 'amber', name: 'Amberwood', ground: '#bdaf68', patch: '#d1bd76', path: '#dfcfa0', water: '#469c9c' },
  { id: 'granite', name: 'Granite hollows', ground: '#a5ad8a', patch: '#c2c3a2', path: '#ddd3b5', water: '#518e91' },
  { id: 'reed', name: 'Reedwater', ground: '#8aaa7c', patch: '#a5bc89', path: '#cec9a0', water: '#3a989b' },
  { id: 'orchard', name: 'Old orchard', ground: '#9eb374', patch: '#b4c485', path: '#dfcfa4', water: '#4e9994' }
].map((biome,i)=>({...biome,...ECOLOGY[i]}));
export function hash(text) {
  let h = 2166136261;
  for (let i = 0; i < text.length; i++) h = Math.imul(h ^ text.charCodeAt(i), 16777619);
  h ^= h >>> 16; h = Math.imul(h, 0x7feb352d); h ^= h >>> 15;
  return h >>> 0;
}
export function rngFor(seed, domain) {
  const version=domain==='safe-count:v1'?'tf-strip-1':domain==='world-archetype'?DESCRIPTOR_VERSION:GENERATOR_VERSION;
  let state = hash(`${version}:${seed}:${domain}`);
  return () => { let t = state += 0x6D2B79F5; t = Math.imul(t ^ t >>> 15, t | 1); t ^= t + Math.imul(t ^ t >>> 7, t | 61); return ((t ^ t >>> 14) >>> 0) / 4294967296; };
}
export function normalizeSeed(value) {
  const s = String(value).trim();
  if (!/^\d{1,20}$/.test(s)) throw new Error('Use a whole-number seed with up to 20 digits.');
  if (BigInt(s) > 18446744073709551615n) throw new Error('Use a seed from 0 to 18446744073709551615.');
  return s.replace(/^0+(?=\d)/, '');
}

export const PROFILES=[
 {id:'riverlands',name:'The winding riverlands',base:'#91ad72',patch:'#b6c987',water:'#468f9b',deep:'#356d80',shore:'#d1c792',biomes:[0,1,4],landmark:'ruins'},
 {id:'lakes',name:'The sapphire lakes',base:'#819f75',patch:'#a3ba86',water:'#469fa8',deep:'#296e83',shore:'#e3d4a6',biomes:[1,4,0],landmark:'camp'},
 {id:'marsh',name:'The reedwater wetlands',base:'#819b79',patch:'#b4ba80',water:'#609f9a',deep:'#427f7f',shore:'#b7b582',biomes:[4,4,0],landmark:'boardwalk'},
 {id:'highlands',name:'The granite highlands',base:'#a5ac80',patch:'#c8c2a0',water:'#7baaa7',deep:'#467f89',shore:'#d6ceb3',biomes:[3,3,1],landmark:'stones'},
 {id:'orchards',name:'The old orchard country',base:'#b1bd76',patch:'#ccd18c',water:'#63a8a4',deep:'#3b8491',shore:'#dfd6aa',biomes:[5,0,5],landmark:'farm'},
 {id:'amber',name:'The amberwood valleys',base:'#a6a568',patch:'#c5b777',water:'#639e9b',deep:'#387a85',shore:'#d8c795',biomes:[2,2,1],landmark:'ruins'}
];
const q=n=>Math.round(n*10)/10;
const clamp=(v,a,b)=>Math.max(a,Math.min(b,v));
const distance=(a,b)=>Math.hypot(a.x-b.x,a.y-b.y);
export function describeLevel(value){const seed=normalizeSeed(value),profile=Math.floor(rngFor(seed,'world-archetype')()*PROFILES.length);return {seed,version:GENERATOR_VERSION,width:WORLD_WIDTH,height:WORLD_HEIGHT,profile,safeCount:1+Math.floor(rngFor(seed,'safe-count:v1')()*5)};}
export function profileFor(world){return PROFILES[world.profile];}
export function zoneAt(world,x,y){let nearest=world.regions[0],score=Infinity;for(const z of world.regions){const d=((x-z.x)/z.rx)**2+((y-z.y)/z.ry)**2;if(d<score){score=d;nearest=z;}}return nearest;}
export function segmentDistance(x,y,a,b){const dx=b[0]-a[0],dy=b[1]-a[1],t=clamp(((x-a[0])*dx+(y-a[1])*dy)/(dx*dx+dy*dy||1),0,1);return Math.hypot(x-a[0]-t*dx,y-a[1]-t*dy);}
export function nearLine(x,y,points,width){for(let i=1;i<points.length;i++){const a=points[i-1],b=points[i];if(x<Math.min(a[0],b[0])-width||x>Math.max(a[0],b[0])+width||y<Math.min(a[1],b[1])-width||y>Math.max(a[1],b[1])+width)continue;if(segmentDistance(x,y,a,b)<width)return true;}return false;}
export function nearRoad(world,x,y,clearance=65){return world.paths.some(p=>nearLine(x,y,p.points,clearance));}
function protectedAt(world,x,y,extra=0){return world.reservations.some(p=>Math.hypot(p.x-x,p.y-y)<p.r+extra);}
function contains(points,x,y){let inside=false;for(let i=0,j=points.length-1;i<points.length;j=i++){const a=points[i],b=points[j];if((a[1]>y)!==(b[1]>y)&&x<(b[0]-a[0])*(y-a[1])/(b[1]-a[1])+a[0])inside=!inside;}return inside;}
function bounds(points,pad=0){return {left:Math.min(...points.map(p=>p[0]))-pad,right:Math.max(...points.map(p=>p[0]))+pad,top:Math.min(...points.map(p=>p[1]))-pad,bottom:Math.max(...points.map(p=>p[1]))+pad};}
export function wetAt(world,x,y){if(x<0||x>=WORLD_WIDTH||y<0||y>=WORLD_HEIGHT)return false;return !!world.waterMask[Math.floor(y/CELL)*(WORLD_WIDTH/CELL)+Math.floor(x/CELL)];}
export function isLand(world,x,y){if(x<10||x>WORLD_WIDTH-10||y<10||y>WORLD_HEIGHT-10)return false;return !wetAt(world,x,y)||world.bridges.some(b=>nearLine(x,y,b.points,b.width/2));}
export function isWalkable(world,x,y,{openPlatforms=false,radius=9,collisionObjects=world.objects}={}){if(!isLand(world,x,y))return false;for(const [dx,dy] of [[radius,0],[-radius,0],[0,radius],[0,-radius]])if(!isLand(world,x+dx,y+dy))return false;if(!openPlatforms&&world.platforms.some(p=>Math.hypot(p.x-x,p.y-y)<p.r+radius))return false;return !collisionObjects.some(p=>p.block&&Math.abs(p.x-x)<p.block+radius&&Math.abs(p.y-y)<p.block+radius&&Math.hypot(p.x-x,p.y-y)<p.block+radius);}
function organic(x,y,rx,ry,r,phase=0){const pts=[];for(let i=0;i<80;i++){const a=i/80*Math.PI*2,k=1+.11*Math.sin(a*3+phase)+.065*Math.cos(a*5+phase*2)+.03*Math.sin(a*7);pts.push([q(x+Math.cos(a)*rx*k),q(y+Math.sin(a)*ry*k)]);}return pts;}
function ribbon(points,width,phase){const upper=[],lower=[];for(let i=0;i<points.length;i++){const a=points[Math.max(0,i-1)],b=points[Math.min(points.length-1,i+1)],dx=b[0]-a[0],dy=b[1]-a[1],l=Math.hypot(dx,dy)||1,w=width*(.85+.2*Math.sin(i*.27+phase));upper.push([q(points[i][0]-dy/l*w/2),q(points[i][1]+dx/l*w/2)]);lower.push([q(points[i][0]+dy/l*w/2),q(points[i][1]-dx/l*w/2)]);}return [...upper,...lower.reverse()];}
function addWater(world,points){let area=0;for(let i=0;i<points.length;i++){const a=points[i],b=points[(i+1)%points.length];area+=a[0]*b[1]-b[0]*a[1];}if(area<0)points.reverse();world.water.push({points,...bounds(points)});}
function channel(world,r,{vertical=false,offset=1500,width=130,amplitude=500,phase=r()*6.28}={}){const pts=[],length=vertical?3400:10400;for(let t=-200;t<=length-200;t+=80){const v=offset+Math.sin(t/770+phase)*amplitude+Math.sin(t/270+phase)*amplitude*.14;pts.push(vertical?[v,t]:[t,v]);}addWater(world,ribbon(pts,width,phase));}
function planWater(w,r){const id=profileFor(w).id;
 if(id==='riverlands'){const vertical=r()<.45;channel(w,r,{vertical,offset:vertical?2500+r()*5000:1000+r()*1000,width:130+r()*130,amplitude:450+r()*300});for(let i=0;i<3;i++)addWater(w,organic(1100+r()*7800,450+r()*2100,180+r()*260,100+r()*120,r,r()*6));}
 if(id==='lakes'){const count=4+Math.floor(r()*3);for(let i=0;i<count;i++)addWater(w,organic(650+i*(8700/count)+r()*500,650+r()*1600,480+r()*760,360+r()*530,r,r()*6));}
 if(id==='marsh'){
   // One dominant, wandering wetland spine, with irregular pools and short
   // branches. Seeded topology changes between maps instead of repeating bands.
   const vertical=r()<.34,phase=r()*6.28,offset=vertical?1800+r()*6200:850+r()*1300,amplitude=vertical?450+r()*350:560+r()*360;
   channel(w,r,{vertical,offset,width:150+r()*110,amplitude,phase});
   const branches=3+Math.floor(r()*3);
   for(let i=0;i<branches;i++){
     const t=.16+r()*.68,along=t*(vertical?3000:10000);
     const reach=480+r()*1050,side=(r()<.5?-1:1)*(210+r()*460),shift=r()*6.28,skew=.22+r()*.32,mainline=offset+Math.sin(along/770+phase)*amplitude+Math.sin(along/270+phase)*amplitude*.14,cx=vertical?mainline:along,cy=vertical?along:mainline;
     const pts=[];
     for(let j=0;j<9;j++){const u=j/8,bend=Math.sin(u*Math.PI)*(skew+Math.sin(u*3.4+shift)*.08);pts.push(vertical?[cx+side*u+bend*reach,cy+u*reach]:[cx+u*reach,cy+side*u+bend*reach]);}
     addWater(w,ribbon(pts,75+r()*90,phase+i));
   }
   for(let i=0;i<15;i++)addWater(w,organic(250+r()*9500,200+r()*2600,100+r()*280,65+r()*185,r,r()*6));
 }
 if(id==='highlands'){channel(w,r,{vertical:true,offset:2500+r()*4500,width:75+r()*65,amplitude:650+r()*500});for(let i=0;i<3;i++)addWater(w,organic(600+r()*8800,400+r()*2200,120+r()*130,80+r()*120,r,r()*6));}
 if(id==='orchards'){for(let i=0;i<3;i++)addWater(w,organic(800+r()*8400,400+r()*2200,110+r()*200,80+r()*150,r,r()*6));if(r()<.6)channel(w,r,{vertical:true,offset:2000+r()*6500,width:60+r()*45,amplitude:250+r()*250});}
 if(id==='amber'){channel(w,r,{offset:1100+r()*700,width:90+r()*110,amplitude:550+r()*300});addWater(w,organic(1500+r()*7000,500+r()*1800,350+r()*350,220+r()*200,r,r()*6));}
 if(id==='lakes'||id==='marsh')for(const lake of w.water){const x=(lake.left+lake.right)/2,y=(lake.top+lake.bottom)/2;if(lake.right-lake.left<700||lake.bottom-lake.top<600)continue;const points=organic(x+(r()-.5)*100,y+(r()-.5)*80,95+r()*90,85+r()*55,r,r()*6);if(points.every(([px,py])=>contains(lake.points,px,py)))w.islands.push({points,...bounds(points)});}
 rasterizeWater(w);
}
function rasterizeWater(w){
 const cols=WORLD_WIDTH/CELL,rows=WORLD_HEIGHT/CELL;w.waterMask=new Uint8Array(cols*rows);
 for(const a of w.water)for(let cy=Math.max(0,Math.floor(a.top/CELL));cy<Math.min(rows,Math.ceil(a.bottom/CELL));cy++)for(let cx=Math.max(0,Math.floor(a.left/CELL));cx<Math.min(cols,Math.ceil(a.right/CELL));cx++)if(contains(a.points,cx*CELL+CELL/2,cy*CELL+CELL/2)&&!w.islands.some(island=>contains(island.points,cx*CELL+CELL/2,cy*CELL+CELL/2)))w.waterMask[cy*cols+cx]=1;
}
function dryCircle(w,x,y,r=100){for(let a=0;a<Math.PI*2;a+=Math.PI/6)if(wetAt(w,x+Math.cos(a)*r,y+Math.sin(a)*r))return false;return !wetAt(w,x,y);}
function makeNodes(w,r,fixedPlatforms=null){if(fixedPlatforms)for(const [x,y] of fixedPlatforms)w.reservations.push({x,y,r:170});for(let i=0;i<20;i++){let n;for(let attempt=0;attempt<5000;attempt++){const x=q(230+r()*9540),y=q(210+r()*2580);if(dryCircle(w,x,y,100)&&!protectedAt(w,x,y,120)&&!w.nodes.some(p=>Math.hypot(x-p.x,y-p.y)<390)){n={id:i,x,y,type:'start'};break;}}if(!n)throw new Error('Could not place clear starting areas.');w.nodes.push(n);w.starts.push({...n,id:i+1,r:27});w.reservations.push({x:n.x,y:n.y,r:110});}
 for(let i=0;i<w.safeCount;i++){let n;if(fixedPlatforms){const [x,y]=fixedPlatforms[i];if(!dryCircle(w,x,y,165))throw new Error(`Scripted safe platform ${i+1} needs 165 pixels of clear dry ground.`);n={id:w.nodes.length,x,y,type:'safe'};}for(let attempt=0;!n&&attempt<5000;attempt++){const x=q(220+r()*9560),y=q(220+r()*2560);if(!dryCircle(w,x,y,165)||protectedAt(w,x,y,190))continue;n={id:w.nodes.length,x,y,type:'safe'};break;}if(!n)throw new Error('Could not place safe platform approaches.');w.nodes.push(n);w.platforms.push({...n,id:i+1,r:48});if(!fixedPlatforms)w.reservations.push({x:n.x,y:n.y,r:170});}
}
// A small binary heap keeps seeded grid routing independent of frame timing.
class Heap{constructor(){this.a=[];}push(v){const a=this.a;a.push(v);let i=a.length-1;while(i){const p=(i-1)>>1;if(a[p].f<=v.f)break;a[i]=a[p];i=p;}a[i]=v;}pop(){const a=this.a,first=a[0],v=a.pop();if(a.length){let i=0;while(i*2+1<a.length){let c=i*2+1;if(c+1<a.length&&a[c+1].f<a[c].f)c++;if(a[c].f>=v.f)break;a[i]=a[c];i=c;}a[i]=v;}return first;}}
function simplify(points,epsilon=28){if(points.length<=2)return points;let far=0,at=0;for(let i=1;i<points.length-1;i++){const d=segmentDistance(...points[i],points[0],points.at(-1));if(d>far){far=d;at=i;}}if(far<=epsilon)return [points[0],points.at(-1)];return [...simplify(points.slice(0,at+1),epsilon).slice(0,-1),...simplify(points.slice(at),epsilon)];}
function soften(points){for(let pass=0;pass<2;pass++){const next=[points[0]];for(let i=1;i<points.length;i++){const a=points[i-1],b=points[i];next.push([q(a[0]*.75+b[0]*.25),q(a[1]*.75+b[1]*.25)],[q(a[0]*.25+b[0]*.75),q(a[1]*.25+b[1]*.75)]);}next.push(points.at(-1));points=next;}return points;}
function route(w,a,b){const step=50,cols=WORLD_WIDTH/step,rows=WORLD_HEIGHT/step,idx=p=>clamp(Math.floor(p.y/step),0,rows-1)*cols+clamp(Math.floor(p.x/step),0,cols-1),start=idx(a),goal=idx(b),heap=new Heap(),score=new Float64Array(cols*rows).fill(Infinity),previous=new Int32Array(cols*rows).fill(-1),done=new Uint8Array(cols*rows);score[start]=0;heap.push({i:start,f:0});const gx=goal%cols,gy=Math.floor(goal/cols);
 while(heap.a.length){const {i}=heap.pop();if(done[i])continue;done[i]=1;if(i===goal)break;const x=i%cols,y=Math.floor(i/cols);for(const [dx,dy] of [[1,0],[-1,0],[0,1],[0,-1],[1,1],[1,-1],[-1,1],[-1,-1]]){const nx=x+dx,ny=y+dy;if(nx<1||nx>=cols-1||ny<1||ny>=rows-1)continue;const ni=ny*cols+nx;if(done[ni])continue;const water=wetAt(w,nx*step+25,ny*step+25),noise=(Math.sin(nx*.09+w.terrain.phase)+Math.cos(ny*.19+w.terrain.phase))*.09;const cost=score[i]+Math.hypot(dx,dy)*(water?12:1.2+noise);if(cost>=score[ni])continue;score[ni]=cost;previous[ni]=i;heap.push({i:ni,f:cost+Math.hypot(nx-gx,ny-gy)});}}
 const points=[[b.x,b.y]];let i=goal,guard=0;while(i!==start&&i>=0&&guard++<cols*rows){points.push([(i%cols)*step+25,Math.floor(i/cols)*step+25]);i=previous[i];}points.push([a.x,a.y]);return soften(simplify(points.reverse()));
}
function traceBridges(w,path){
 const samples=[];for(let i=1;i<path.points.length;i++){const a=path.points[i-1],b=path.points[i],steps=Math.max(1,Math.ceil(Math.hypot(a[0]-b[0],a[1]-b[1])/12));for(let j=0;j<steps;j++)samples.push([a[0]+(b[0]-a[0])*j/steps,a[1]+(b[1]-a[1])*j/steps]);}samples.push(path.points.at(-1));let start=-1;
 for(let i=0;i<=samples.length;i++){const wet=i<samples.length&&wetAt(w,...samples[i]);if(wet&&start<0)start=i;if(!wet&&start>=0){
   let lo=start,dryRun=0;while(lo>0&&dryRun<4){lo--;dryRun=wetAt(w,...samples[lo])?0:dryRun+1;}lo=Math.max(0,lo-3);
   let hi=i;dryRun=0;while(hi<samples.length&&dryRun<4){dryRun=wetAt(w,...samples[hi])?0:dryRun+1;hi++;}hi=Math.min(samples.length,hi+3);
   const pts=samples.slice(lo,hi),mid=samples[Math.floor((start+i-1)/2)]||pts[Math.floor(pts.length/2)],existing=w.bridges.find(b=>Math.hypot(b.x-mid[0],b.y-mid[1])<95);
   if(existing)existing.pathIds.push(path.id);else{const bridge={id:w.bridges.length,pathIds:[path.id],waterSpan:[samples[start],samples[Math.max(start,i-1)]],points:pts,width:64,...bounds(pts,48),x:mid[0],y:mid[1]};w.bridges.push(bridge);}
   start=-1;
 }}
 path.bridgeIds=w.bridges.filter(b=>b.pathIds.includes(path.id)).map(b=>b.id);
}
function planRoads(w,r){const connected=new Set([0]),pairs=[];while(connected.size<20){let best=null;for(const a of connected)for(let b=0;b<20;b++)if(!connected.has(b)){const d=distance(w.nodes[a],w.nodes[b]);if(!best||d<best.d)best={a,b,d};}pairs.push(best);connected.add(best.b);}
 const extras=3+Math.floor(r()*5);for(let j=0;j<extras;j++){const a=Math.floor(r()*20),candidates=w.nodes.slice(0,20).map((n,b)=>({a,b,d:distance(w.nodes[a],n)})).filter(e=>e.b!==a&&!pairs.some(p=>(p.a===e.a&&p.b===e.b)||(p.a===e.b&&p.b===e.a))).sort((a,b)=>a.d-b.d);if(candidates.length)pairs.push(candidates[Math.min(candidates.length-1,Math.floor(r()*3))]);}
 for(let b=20;b<w.nodes.length;b++){let a=0;for(let i=1;i<20;i++)if(distance(w.nodes[i],w.nodes[b])<distance(w.nodes[a],w.nodes[b]))a=i;pairs.push({a,b});}
 for(const edge of pairs){const points=route(w,w.nodes[edge.a],w.nodes[edge.b]);const path={id:w.paths.length,from:edge.a,to:edge.b,points,width:w.nodes[edge.b].type==='safe'?22:24+Math.floor(r()*11),...bounds(points,55)};w.paths.push(path);traceBridges(w,path);}
}
function groundPlans(w,r){const profile=profileFor(w);for(let i=0;i<22;i++){const x=q(100+r()*9800),y=q(100+r()*2800),biome=profile.biomes[Math.floor(r()*profile.biomes.length)];w.regions.push({id:i,x,y,rx:q(500+r()*1100),ry:q(400+r()*900),biome});}
 for(let i=0;i<160;i++){const x=q(r()*10000),y=q(r()*3000),zone=zoneAt(w,x,y);w.patches.push({x,y,rx:q(100+r()*460),ry:q(40+r()*200),angle:q(r()*6.28),biome:zone.biome});}
 const hillCount=profile.id==='highlands'?26:profile.id==='amber'?16:8;for(let i=0;i<hillCount;i++){const x=q(200+r()*9600),y=q(200+r()*2600),rx=150+r()*400,ry=90+r()*230;w.hills.push({x,y,rx,ry,angle:r()*3,phase:r()*6.28,rocky:profile.id==='highlands',points:organic(x,y,rx,ry,r,r()*6)});}
 if(profile.id==='orchards')for(let i=0;i<18;i++){const x=q(350+r()*9300),y=q(300+r()*2400);if(!wetAt(w,x,y))w.fields.push({x,y,rx:150+r()*240,ry:100+r()*150,angle:r()*.9-.45,crop:i%4});}
}
function populate(w,r){populatePalette(w,rngFor(w.detailSeed||w.seed,'habitat-compositions-2'),{isLand,wetAt,protectedAt,nearRoad,nearLine,zoneAt,profileFor,organic,reachable:validateWorld(w,{includeReachability:true}).reachable});}
export function validateWorld(world,{includeReachability=false}={}) {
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
  for(const p of world.objects.filter(o=>o.capacity)){const i=nearest(p.x,p.y);if(!isWalkable(world,p.x,p.y)||i<0||!seen[i])failures.push(`Berry site ${p.id} is unreachable.`);}
  for (const p of world.piles) { const i=nearest(p.x,p.y); if(i<0||!seen[i]) failures.push(`Supply ${p.id} is unreachable.`); }
  return {valid:failures.length===0, failures, reachableCells:tail, checkedStarts:world.starts.length, checkedSafePlatforms:world.platforms.length,...(includeReachability?{reachable:seen}:{})};
}

export function generateWorld(value){const d=describeLevel(value),r=rngFor(d.seed,'world-plan');const w={...d,engineVersion:GENERATOR_VERSION,terrain:{phase:r()*6.28},name:PROFILES[d.profile].name,islands:[],lilies:[],water:[],waterMask:null,nodes:[],paths:[],bridges:[],regions:[],platforms:[],starts:[],reservations:[],objects:[],piles:[],patches:[],flowers:[],landmarks:[],hills:[],fields:[]};planWater(w,r);makeNodes(w,r);planRoads(w,r);groundPlans(w,r);populate(w,r);const report=validateWorld(w);if(!report.valid)throw new Error('Landscape connectivity failed: '+report.failures[0]);w.validation=report;w.checksum=hash(JSON.stringify(w)).toString(16).padStart(8,'0');return w;}

/** Compile an authored macro blueprint; small scenery still comes from its detail seed. */
export function generateScriptedWorld(input){
 const b=validateBlueprint(input),profile=PROFILES.findIndex(p=>p.id===b.profile);
 const d={...describeLevel(b.id),profile,safeCount:b.safePlatforms.length};
 const r=rngFor(b.detailSeed,'scripted-details:v1');
 const w={...d,engineVersion:GENERATOR_VERSION,terrain:{phase:r()*6.28},name:b.name,islands:[],lilies:[],water:[],waterMask:null,nodes:[],paths:[],bridges:[],regions:[],platforms:[],starts:[],reservations:[],objects:[],piles:[],patches:[],flowers:[],landmarks:[],hills:[],fields:[],blueprintVersion:b.revision,authoredPaletteVersion:b.paletteVersion,detailSeed:b.detailSeed,macroGeometryVersion:'tf-geography-3'};
 for(const lake of b.water){const points=organic(...lake.center,...lake.radius,r,rngFor(b.detailSeed,'lake:'+lake.id)()*Math.PI*2);addWater(w,points);w.water.at(-1).id=lake.id;}
 for(const island of b.islands){const parent=w.water.find(l=>l.id===island.in),points=organic(...island.center,...island.radius,r,rngFor(b.detailSeed,'island:'+island.id)()*Math.PI*2);if(!points.every(([x,y])=>contains(parent.points,x,y)))throw new Error(`Island ${island.id} must fit inside water ${island.in}.`);w.islands.push({points,...bounds(points)});}
 rasterizeWater(w);makeNodes(w,r,b.safePlatforms);planRoads(w,r);groundPlans(w,r);populate(w,r);
 const report=validateWorld(w);if(!report.valid)throw new Error('Scripted landscape is not playable: '+report.failures[0]);w.validation=report;w.checksum=hash(JSON.stringify(w)).toString(16).padStart(8,'0');return w;
}
