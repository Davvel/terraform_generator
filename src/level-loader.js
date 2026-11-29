import {normalizeSeed,generateWorld,generateScriptedWorld} from './generator.js?v=0.7.0';
/** Missing registry key means procedural. A broken registered level is an error. */
export async function loadLevel(value,{fetcher=globalThis.fetch,baseURL=new URL('../levels/',import.meta.url)}={}){
 const seed=normalizeSeed(value),base=new URL(baseURL);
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
 const w=generateScriptedWorld(document);
 return {...w,sourceType:'scripted',sourceLabel:'Scripted JSON',sourceFile:entry.file};
}
