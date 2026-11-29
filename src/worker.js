import {generateWorld} from './generator.js?v=0.3.0-r2';
self.onmessage = async event => {
  const {id,seed} = event.data;
  try {
    self.postMessage({id,type:'progress',message:'Shaping waterways and clearings…',progress:.18});
    await new Promise(resolve=>setTimeout(resolve,0));
    const start=performance.now();
    const world=generateWorld(seed);
    self.postMessage({id,type:'progress',message:'Paths checked. Preparing the view…',progress:.84});
    self.postMessage({id,type:'complete',world,milliseconds:Math.round(performance.now()-start)});
  } catch(error) {self.postMessage({id,type:'error',message:error.message});}
};
