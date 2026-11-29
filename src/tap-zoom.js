// Pointer-only recognition avoids a second zoom from synthesized click events.
export class DoubleTap {
  constructor(){this.reset();}
  reset(){this.active=new Map();this.last=null;}
  down(id,x,y,time,type='touch'){
    this.active.set(id,{x,y,time,type,cancelled:false});
    if(this.active.size>1){this.last=null;for(const tap of this.active.values())tap.cancelled=true;}
  }
  move(id,x,y){
    const tap=this.active.get(id);
    if(tap&&Math.hypot(x-tap.x,y-tap.y)>12){tap.cancelled=true;this.last=null;}
  }
  cancel(id){if(this.active.has(id)){this.active.delete(id);this.last=null;}}
  up(id,x,y,time){
    const tap=this.active.get(id);if(!tap)return false;
    this.move(id,x,y);this.active.delete(id);
    if(tap.cancelled||time-tap.time>260||this.active.size){this.last=null;return false;}
    const last=this.last;
    if(last&&last.type===tap.type&&time-last.time<=320&&Math.hypot(x-last.x,y-last.y)<=32){this.last=null;return true;}
    this.last={x,y,time,type:tap.type};return false;
  }
}
