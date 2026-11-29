import {loadLevel} from './level-loader.js?v=0.11.0';
self.onmessage = async event => {
  const {id,seed} = event.data;
  try {
    self.postMessage({id,type:'progress',message:'Loading the scene definition…',progress:.18});
    await new Promise(resolve=>setTimeout(resolve,0));
    const start=performance.now();
    const world=await loadLevel(seed);
    self.postMessage({id,type:'progress',message:world.empty?'Preparing empty reserved level…':world.backdrop?'Loading backdrop, placements and walkability…':'Paths checked. Preparing the view…',progress:.84});
    self.postMessage({id,type:'complete',world,milliseconds:Math.round(performance.now()-start)});
  } catch(error) {self.postMessage({id,type:'error',message:error.message});}
};
