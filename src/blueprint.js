/** A deliberately small, declarative authoring format. No executable instructions. */
const PROFILES=['riverlands','lakes','marsh','highlands','orchards','amber'];
function fail(message){throw new Error('Invalid landscape JSON: '+message);}
function record(value,label){if(!value||typeof value!=='object'||Array.isArray(value))fail(label+' must be an object.');}
function seed(value,label){if(typeof value!=='string'||!/^\d{1,20}$/.test(value)||BigInt(value)>18446744073709551615n)fail(label+' must be a numeric seed string.');return value.replace(/^0+(?=\d)/,'');}
function point(value,label,radius=false){if(!Array.isArray(value)||value.length!==2||value.some(n=>typeof n!=='number'||!Number.isFinite(n)))fail(label+' must contain two finite numbers.');const [x,y]=value;if(radius?(x<50||x>3500||y<50||y>1300):(x<200||x>9800||y<200||y>2800))fail(label+' is outside the supported range.');}
function keys(value,allowed,label){for(const key of Object.keys(value))if(!allowed.includes(key))fail(`Unknown ${label} field: ${key}.`);}
export function validateBlueprint(value){
 record(value,'blueprint');keys(value,['schemaVersion','revision','id','name','generatorVersion','paletteVersion','detailSeed','profile','size','water','islands','safePlatforms'],'blueprint');
 if(value.schemaVersion!==1)fail('schemaVersion must be 1.');
 if(!Number.isInteger(value.revision)||value.revision<1)fail('revision must be a positive integer.');
 const id=seed(value.id,'id'),detailSeed=seed(value.detailSeed,'detailSeed');
 if(typeof value.name!=='string'||!value.name.trim()||value.name.length>80)fail('name must contain 1–80 characters.');
 if(value.generatorVersion!=='tf-geography-3')fail('unsupported generatorVersion.');
 if(!['woodland-v1','berry-palette-v1'].includes(value.paletteVersion))fail('unsupported paletteVersion.');
 if(!PROFILES.includes(value.profile))fail('unknown profile.');
 if(!Array.isArray(value.size)||value.size[0]!==10000||value.size[1]!==3000||value.size.length!==2)fail('size must be [10000,3000].');
 if(!Array.isArray(value.water)||value.water.length>32)fail('water must be an array with at most 32 lakes.');
 if(!Array.isArray(value.islands)||value.islands.length>16)fail('islands must be an array with at most 16 islands.');
 const waterIds=new Set(),islandIds=new Set();
 for(const lake of value.water){record(lake,'water entry');keys(lake,['id','kind','center','radius'],'water');if(lake.kind!=='lake')fail('water kind must be lake in schema 1.');if(typeof lake.id!=='string'||!/^[-a-zA-Z0-9_]{1,40}$/.test(lake.id)||waterIds.has(lake.id))fail('water IDs must be unique names.');waterIds.add(lake.id);point(lake.center,'lake center');point(lake.radius,'lake radius',true);}
 for(const island of value.islands){record(island,'island');keys(island,['id','in','center','radius'],'island');if(typeof island.id!=='string'||!/^[-a-zA-Z0-9_]{1,40}$/.test(island.id)||islandIds.has(island.id))fail('island IDs must be unique names.');islandIds.add(island.id);if(!waterIds.has(island.in))fail('island references missing water: '+island.in);point(island.center,'island center');point(island.radius,'island radius',true);}
 if(!Array.isArray(value.safePlatforms)||value.safePlatforms.length<1||value.safePlatforms.length>5)fail('safePlatforms must contain 1–5 positions.');
 for(let i=0;i<value.safePlatforms.length;i++){const p=value.safePlatforms[i];point(p,'safe platform');for(const other of value.safePlatforms.slice(0,i))if(Math.hypot(p[0]-other[0],p[1]-other[1])<350)fail('safe platforms need at least 350 pixels of separation.');}
 // Return a plain copy: the caller's document is never mutated by compilation.
 return {...JSON.parse(JSON.stringify(value)),id,detailSeed,name:value.name.trim()};
}
