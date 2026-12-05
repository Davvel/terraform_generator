import {makeTileWorld} from './tile-world.js?v=0.16.0';

self.onmessage=({data:{id,seed,mode}})=>{
  try {
    const world=makeTileWorld(seed,mode);
    self.postMessage({id,type:'complete',world});
  } catch(error) {
    self.postMessage({id,type:'error',message:error.message});
  }
};
