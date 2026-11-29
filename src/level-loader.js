import {normalizeSeed,generateWorld,generateScriptedWorld} from './generator.js?v=0.14.2';
/** Missing registry key means procedural. A broken registered level is an error. */
export async function loadLevel(value,{fetcher=globalThis.fetch,baseURL=new URL('../levels/',import.meta.url)}={}){
 const seed=normalizeSeed(value),base=new URL(baseURL);
 if(Number(seed)>=2&&Number(seed)<=10)return {seed,width:10000,height:3000,name:`Level ${seed} · backdrop pending`,sourceType:'empty',sourceLabel:'Backdrop pending',empty:true,safeCount:0,objects:[],piles:[],places:[],nodes:[],starts:[],platforms:[],regions:[],paths:[],bridges:[],water:[],fields:[],hills:[],patches:[],flowers:[],terrain:{phase:0},checksum:`empty-${seed}`};
 const indexResponse=await fetcher(new URL('index.json',base),{cache:'no-cache'});
 if(!indexResponse.ok)throw new Error('The landscape registry could not load. Check that the levels folder was uploaded.');
 let index;try{index=await indexResponse.json();}catch{throw new Error('The landscape registry is not valid JSON.');}
 if(!index||index.schemaVersion!==1||!index.levels||typeof index.levels!=='object'||Array.isArray(index.levels))throw new Error('The landscape registry format is not supported.');
 if(!Object.hasOwn(index.levels,seed)){const w=generateWorld(seed);return {...w,sourceType:'generated',sourceLabel:'System generated'};}
 const entry=index.levels[seed];
 if(!entry||typeof entry.file!=='string'||!new RegExp('^'+seed+'\\.v[1-9][0-9]*\\.json$').test(entry.file))throw new Error('The scripted landscape registry entry is invalid for seed '+seed+'.');
 const response=await fetcher(new URL(entry.file,base));
 if(!response.ok)throw new Error('Scripted landscape '+seed+' could not load. Check its JSON resource file.');
 let document;try{document=await response.json();}catch{throw new Error('Scripted landscape '+seed+' is not valid JSON.');}
 if(!document||document.id!==seed)throw new Error('The scripted landscape ID does not match seed '+seed+'.');
 if(seed==='1'){
   if(!Array.isArray(document.placements)||!document.walkability||typeof document.backdrop!=='string')throw new Error('Level 1 scene data is incomplete.');
   const sceneBridges=document.bridges??(document.bridge?[document.bridge]:[]);
   const w={seed,width:10000,height:3000,name:document.name,biome:document.biome,backdrop:document.backdrop,walkability:document.walkability,bridge:sceneBridges[0],sceneBridges,cameraFocus:document.cameraFocus,
     objects:document.placements.map(p=>({...p,x:Number(p.x),y:Number(p.y),angle:Number(p.angle)||0,size:Number(p.size)||100})),
     occluders:document.occluders,playerPreview:document.playerPreview,roundEndLight:document.roundEndLight,effects:document.effects||[],startPositions:document.startPositions||[],safeCount:document.placements.filter(p=>p.kind==='safe-platform').length,
     sourceType:'backdrop',sourceLabel:'Curated scene JSON',empty:false,places:[],nodes:[],starts:[],platforms:[],piles:[],regions:[],paths:[],bridges:[],water:[],fields:[],hills:[],patches:[],flowers:[],terrain:{phase:0},checksum:`level-${seed}-r${document.revision||1}`};
   return {...w,sourceFile:entry.file};
 }
 const w=generateScriptedWorld(document);
 return {...w,sourceType:'scripted',sourceLabel:'Scripted JSON',sourceFile:entry.file};
}
