import test from 'node:test';
import assert from 'node:assert/strict';
import {DoubleTap} from '../src/tap-zoom.js';
const tap=(g,id,x,y,t,type='touch')=>{g.down(id,x,y,t,type);return g.up(id,x,y,t+40);};
test('two nearby quick taps zoom once; a third starts a new pair',()=>{
  const g=new DoubleTap();assert.equal(tap(g,1,100,100,0),false);assert.equal(tap(g,2,105,104,160),true);assert.equal(tap(g,3,105,104,300),false);
});
test('mouse and pen use the same recognition without mixing input types',()=>{
  for(const type of ['mouse','pen']){const g=new DoubleTap();assert.equal(tap(g,1,100,100,0,type),false);assert.equal(tap(g,1,100,100,100,type),true);}
  const g=new DoubleTap();tap(g,1,100,100,0,'mouse');assert.equal(tap(g,2,100,100,100,'touch'),false);
});
test('slow taps, long holds and far apart taps do not trigger zoom',()=>{
  for(const [x,t] of [[100,500],[200,100]]){const g=new DoubleTap();tap(g,1,100,100,0);assert.equal(tap(g,2,x,100,t),false);}
  const g=new DoubleTap();tap(g,1,100,100,0);g.down(2,100,100,100);assert.equal(g.up(2,100,100,500),false);
});
test('dragging out and back cancels a pending double tap',()=>{
  const g=new DoubleTap();tap(g,1,100,100,0);g.down(2,100,100,100);g.move(2,160,100);g.move(2,100,100);assert.equal(g.up(2,100,100,180),false);assert.equal(tap(g,3,100,100,200),false);
});
test('pinch remains ineligible until both fingers lift',()=>{
  const g=new DoubleTap();tap(g,1,100,100,0);g.down(2,100,100,100);g.down(3,120,100,110);assert.equal(g.up(3,120,100,130),false);assert.equal(g.up(2,100,100,140),false);assert.equal(tap(g,4,100,100,160),false);
});
test('cancel and lifecycle reset discard taps; lost capture after release preserves a valid pair',()=>{
  const g=new DoubleTap();tap(g,1,100,100,0);g.cancel(1);assert.equal(tap(g,2,100,100,100),true);
  tap(g,3,100,100,200);g.down(4,100,100,250);g.cancel(4);assert.equal(tap(g,5,100,100,300),false);g.reset();assert.equal(tap(g,6,100,100,400),false);
});
