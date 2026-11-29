// Declarative scenery recipes use catalogue IDs; geometry remains in generator.js.
export const SCENERY_VERSION='habitat-compositions-2';
export const ECOLOGY=[
 {density:.20,trees:['tree_birch','tree_sapling','tree_oak','tree_rowan_empty'],floor:['grass_tuft','mushrooms_brown','stump_fresh','pebbles_patch']},
 {density:1,trees:['tree_oak','tree_beech_autumn','tree_pine','tree_spruce','tree_larch','tree_dead_snag'],floor:['fern_clump','fallen_log','hollow_log','stump_moss','root_snag','mushrooms_red','mushrooms_brown']},
 {density:.70,trees:['tree_maple_autumn','tree_beech_autumn','tree_larch','tree_oak'],floor:['fallen_log','stump_fresh','mushrooms_red','root_snag']},
 {density:.20,trees:['tree_pine','tree_cypress','tree_dead_snag','tree_sapling'],floor:['rock_granite','rock_limestone','rock_slate','rock_moss','rocks_granite_cluster','rocks_limestone_cluster','pebbles_patch','rock_low_ridge']},
 {density:.24,trees:['tree_willow','tree_birch','tree_rowan_empty'],floor:['reeds_clump','cattails_clump','fern_clump','grass_tuft','driftwood','rock_moss']},
 {density:.28,trees:['tree_birch','tree_oak','tree_sapling'],floor:['grass_tuft','stump_fresh','pebbles_patch','mushrooms_brown']}
];
const HOSTS=['berry_bush_round_empty','berry_bush_spreading_empty','berry_bush_dark_empty','berry_bramble_empty','berry_gooseberry_empty','berry_bush_sparse_empty','berry_tree_round_empty','berry_tree_upright_empty','berry_tree_young_empty','berry_tree_spreading_empty','berry_tree_gnarled_empty','berry_tree_autumn_empty'];
const FRUITS=['currant','blueberry','blackberry','raspberry','gooseberry','gold'];
const CABINS=['cabin_moss_roof','cabin_shingle_roof','cabin_red_roof','cabin_dark_roof'];
export const PLACE_RECIPES={
 cabin:[['$cabin',-40,-30,190],['well_stone',120,75,66],['log_stack',-125,100,82],['fence_gate_wood',60,160,115],['grass_tuft',-150,-90,60]],
 workshop:[['building_toolshed',-50,-25,160],['building_guard_hut',140,-25,135],['crate_stack',65,105,75],['supply_sticks',-130,115,55],['drone_landing_pad',130,140,85]],
 campsite:[['tent_small',-90,-65,135],['tent_small',110,-25,115],['campfire_unlit',0,65,60],['fallen_log',-70,125,90],['crate_stack',135,100,55]],
 ruins:[['cabin_ruined',-65,-40,190],['wall_ruined',110,65,155],['well_stone',-100,135,70],['root_snag',100,-90,105],['fern_clump',-140,-120,70]],
 stoneGarden:[['rock_natural_arch',0,-55,170],['rock_granite',-125,100,95],['rocks_limestone_cluster',130,85,115],['rock_slate',145,-95,95],['pebbles_patch',-30,120,75]],
 farm:[['building_barn',-55,-35,220],['building_greenhouse',155,-15,160],['fence_gate_wood',20,145,120],['crate_stack',-150,105,75],['well_stone',135,130,70]],
 grove:[['berry_tree_gnarled_empty',0,-55,145],['hollow_log',130,100,110],['stump_moss',-110,95,70],['mushrooms_red',70,-120,40],['fern_clump',-120,-100,80]],
 marshRetreat:[['cabin_dark_roof',-70,-40,170],['driftwood',110,80,110],['reeds_clump',-130,110,95],['cattails_clump',125,-110,95],['fern_clump',15,145,80]]
};
const PLACE_POOLS={riverlands:['cabin','ruins','campsite','grove','workshop'],lakes:['campsite','cabin','grove','stoneGarden','workshop'],marsh:['marshRetreat','grove','ruins','campsite'],highlands:['stoneGarden','ruins','cabin','workshop'],orchards:['farm','cabin','workshop','grove'],amber:['grove','campsite','ruins','cabin']};
export function populatePalette(w,r,h){
 const {isLand,wetAt,protectedAt,nearRoad,nearLine,zoneAt,profileFor,organic}=h;
 const profile=profileFor(w),pick=a=>a[Math.floor(r()*a.length)],q=n=>Math.round(n*10)/10;
 w.paletteVersion='berry-palette-v1';w.sceneryVersion=SCENERY_VERSION;w.places=[];w.trails=[];
 // Persistent seeded woodland districts. These broad lobes give tree placement
 // a habitat shape, while openings remain available around routes and places.
 w.forestPatches=Array.from({length:28+Math.floor(r()*14)},(_,i)=>({id:i,x:q(180+r()*9640),y:q(160+r()*2680),rx:q(420+r()*900),ry:q(270+r()*620),strength:.55+r()*.45,phase:r()*6.28}));
 let serial=0;
 const road=(x,y,margin)=>nearRoad(w,x,y,margin)||w.trails.some(t=>nearLine(x,y,t.points,margin));
 const dry=(x,y,rad)=>{if(!isLand(w,x,y)||wetAt(w,x,y))return false;for(let i=0;i<8;i++){const a=i*Math.PI/4;if(!isLand(w,x+Math.cos(a)*rad,y+Math.sin(a)*rad)||wetAt(w,x+Math.cos(a)*rad,y+Math.sin(a)*rad))return false;}return true;};
 const clear=(x,y,rad,buffer=40)=>x>rad+20&&x<9980-rad&&y>rad+20&&y<2980-rad&&dry(x,y,rad)&&!protectedAt(w,x,y,rad)&&!road(x,y,rad+buffer);
 const add=(assetId,x,y,size,kind='detail',extra={})=>{const o={id:`${kind}${serial++}`,assetId,x:q(x),y:q(y),size:q(size),angle:q((r()-.5)*.5),block:0,kind,...extra};w.objects.push(o);return o;};
 const reachable=(x,y)=>!!h.reachable[Math.floor(y/25)*400+Math.floor(x/25)];
 const berryRoom=(x,y,gap)=>reachable(x,y)&&!w.objects.some(o=>Math.hypot(x-o.x,y-o.y)<Math.max(gap,(o.block||0)+45));
 const berry=(x,y,tree=false)=>{
   const state=pick(['empty','green','ripe','ripe']),fruit=pick(FRUITS),host=pick(tree?HOSTS.slice(6):HOSTS.slice(0,6));
   return add(host,x,y,tree?105+r()*40:65+r()*25,'berries',{angle:0,capacity:Math.floor(150+r()*400),berryState:state,fruit,overlay:state==='empty'?null:`berries_${fruit}_${state}`,clusters:2+Math.floor(r()*4)});
 };
 // Compose places first, then keep ordinary forest outside their clearings.
 const kinds=PLACE_POOLS[profile.id],target=10+Math.floor(r()*5);
 for(let attempt=0;attempt<600&&w.places.length<target;attempt++){
   const x=350+r()*9300,y=300+r()*2400;
   if(w.fields.some(f=>Math.hypot(f.x-x,f.y-y)<Math.max(f.rx,f.ry)+225)||!reachable(x,y)||!clear(x,y,190,0)||w.places.some(p=>Math.hypot(x-p.x,y-p.y)<570))continue;
   const kind=pick(kinds),turn=Math.floor(r()*4),entrance=turn===1?[q(x-175),q(y)]:turn===2?[q(x),q(y-175)]:turn===3?[q(x+175),q(y)]:[q(x),q(y+175)],place={id:`place${w.places.length}`,x:q(x),y:q(y),kind,r:225,turn,importance:w.places.length===0?2.1:(kind==='farm'||kind==='ruins'?1.35:1),entrance,points:organic(x,y,230,190,r,r()*6)};
   const firstObject=w.objects.length;
   w.places.push(place);
   for(const [raw,dx0,dy0,size0] of PLACE_RECIPES[kind]){
     const [dx,dy]=turn===1?[-dy0,dx0]:turn===2?[-dx0,-dy0]:turn===3?[dy0,-dx0]:[dx0,dy0],size=size0;
     const id=raw==='$cabin'?pick(CABINS):raw,px=x+dx,py=y+dy;
     if(!clear(px,py,size*.42,30))continue;
     add(id,px,py,size,'landmark',{placeId:place.id,block:id.startsWith('cabin')||id.startsWith('building_')?Math.min(65,size*.30):0,angle:0});
   }
   if(!w.objects.slice(firstObject).some(o=>o.placeId===place.id)){w.places.pop();continue;}
   // A narrow, dry approach makes the composition part of the landscape.
   let nearest=null,dist=Infinity;
   for(const path of w.paths)for(const point of path.points){const d=Math.hypot(entrance[0]-point[0],entrance[1]-point[1]);if(d<dist){dist=d;nearest=point;}}
   if(nearest&&dist<850){const a=[x+(entrance[0]-x)*.55,y+(entrance[1]-y)*.55],samples=Array.from({length:30},(_,i)=>[a[0]+(nearest[0]-a[0])*i/29,a[1]+(nearest[1]-a[1])*i/29]);if(samples.every(p=>dry(...p,15)&&!protectedAt(w,...p,15)))w.trails.push({points:[a,nearest],width:18});}
 }
 // Starting circles stay clear. Berry sites now sit outside the 110px reservation.
 for(const node of w.starts){
   let count=0;
   for(let attempt=0;attempt<100&&count<4;attempt++){
     const a=r()*Math.PI*2,d=180+r()*130,x=node.x+Math.cos(a)*d,y=node.y+Math.sin(a)*d;
     if(!clear(x,y,35,20)||!berryRoom(x,y,85))continue;
     berry(x,y);count++;
   }
   for(let j=0;j<2;j++)w.piles.push({id:`p${w.piles.length}`,x:q(node.x+(j?64:-64)),y:q(node.y+55),type:j?'sticks':'stones',assetId:j?'supply_sticks':'supply_stones',stock:j?6:24,refillSeconds:60});
 }
 // Wild berry groves make harvesting relevant away from spawn circles too.
 for(let i=0;i<90;i++){const x=100+r()*9800,y=100+r()*2800;if(clear(x,y,45,35)&&!w.places.some(p=>Math.hypot(x-p.x,y-p.y)<220)&&berryRoom(x,y,95))berry(x,y,r()<.4);}
 for(const field of w.fields){let row=0;for(let y=-field.ry+45;y<field.ry;y+=95){row++;for(let x=-field.rx+45;x<field.rx;x+=105){if((x/field.rx)**2+(y/field.ry)**2>.78)continue;const px=field.x+x*Math.cos(field.angle)-y*Math.sin(field.angle),py=field.y+x*Math.sin(field.angle)+y*Math.cos(field.angle);if(clear(px,py,35,10)&&berryRoom(px,py,65)){const o=berry(px,py,true);o.size=85;o.row=row;}}}}
 const resourceNear=(x,y)=>w.objects.some(o=>o.capacity&&Math.hypot(o.x-x,o.y-y)<85)||w.piles.some(o=>Math.hypot(o.x-x,o.y-y)<65);
 const forestInfluence=(x,y)=>{let value=0;for(const p of w.forestPatches){const d=((x-p.x)/p.rx)**2+((y-p.y)/p.ry)**2;if(d<1.35)value=Math.max(value,p.strength*(1.15-.65*d)+.08*Math.sin(d*18+p.phase));}return Math.max(0,Math.min(1,value));};
 const forestBudget=7600+Math.floor(r()*1400),forestScale=.88+r()*.24;
 for(let i=0;i<forestBudget;i++){
   const x=q(40+r()*9920),y=q(40+r()*2920);
   if(x<80||x>9920||y<80||y>2920)continue;
   const biome=zoneAt(w,x,y).biome,ecology=ECOLOGY[biome];
   const habitat=forestInfluence(x,y),district=biome===1||biome===2?Math.max(.55,habitat):habitat;
   if(r()>ecology.density*forestScale*district||!clear(x,y,28,22)||resourceNear(x,y)||w.places.some(p=>Math.hypot(x-p.x,y-p.y)<p.r)||w.fields.some(f=>((x-f.x)/f.rx)**2+((y-f.y)/f.ry)**2<1.2)||w.objects.some(o=>o.kind==='tree'&&Math.hypot(x-o.x,y-o.y)<39))continue;
   if(w.bridges.some(b=>nearLine(x,y,b.points,135))||w.trails.some(t=>nearLine(x,y,t.points,90)))continue;const id=pick(ecology.trees),size=id.includes('sapling')?75+r()*40:id.includes('dead_snag')?115+r()*35:155+r()*75;
   add(id,x,y,size,'tree',{biome,block:id.includes('sapling')?7:10,canopy:size*.43,footprint:id.includes('sapling')?8:11});
 }
 // Ground objects form small coherent patches, with material choices per biome.
 for(let site=0;site<170;site++){
   const cx=100+r()*9800,cy=100+r()*2800,ecology=ECOLOGY[zoneAt(w,cx,cy).biome],material=pick(ecology.floor);
   for(let j=0;j<2+Math.floor(r()*5);j++){
     const x=cx+(r()-.5)*190,y=cy+(r()-.5)*140;
     if(!clear(x,y,25,15)||resourceNear(x,y)||w.places.some(p=>Math.hypot(x-p.x,y-p.y)<p.r)||w.objects.some(o=>Math.hypot(x-o.x,y-o.y)<42))continue;
     add(material,x,y,material.startsWith('stump')?32+r()*16:material.startsWith('rock')?80+r()*65:40+r()*55,'detail',{biome:zoneAt(w,x,y).biome});
   }
 }
 for(let i=0;i<850;i++){
   const x=40+r()*9920,y=40+r()*2920;if(!dry(x,y,22)||protectedAt(w,x,y,30)||road(x,y,60)||resourceNear(x,y))continue;
   if(![[75,0],[-75,0],[0,75],[0,-75]].some(([dx,dy])=>wetAt(w,x+dx,y+dy)))continue;
   add(pick(profile.id==='highlands'?['rock_slate','pebbles_patch','rock_limestone']:['reeds_clump','cattails_clump','grass_tuft','driftwood']),x,y,55+r()*45,'shore');
 }
 for(let i=0;i<250;i++){const x=r()*10000,y=r()*3000;if(wetAt(w,x,y)&&[[40,0],[-40,0],[0,40],[0,-40]].some(([dx,dy])=>!wetAt(w,x+dx,y+dy)))add(pick(['lilypad_single','lilypad_cluster','waterlily_flower']),x,y,30+r()*30,'waterPlant');}
 for(let i=0;i<1500;i++){const x=q(r()*10000),y=q(r()*3000);if(zoneAt(w,x,y).biome===0&&!wetAt(w,x,y)&&!road(x,y,36)&&forestInfluence(x,y)<.38)w.flowers.push({x,y,kind:Math.floor(r()*4),scale:q(.7+r()*.8)});}
 const bridgePool=profile.id==='highlands'?['bridge_stone_arch','bridge_stone_moss','bridge_logs']:profile.id==='marsh'?['bridge_logs','bridge_wood_short','bridge_rope']:['bridge_wood_short','bridge_wood_long','bridge_rope','bridge_stone_arch','bridge_stone_moss','bridge_logs'];
 for(const b of w.bridges)b.assetId=pick(bridgePool);
 w.landmarks=w.places; // Metadata for inspection; components are ordinary catalogue objects.
}
