import test from 'node:test';import assert from 'node:assert/strict';import {Camera} from '../src/camera.js';
function cam(w=844,h=270){const c=new Camera();c.resize(w,h);c.fit();return c;}
test('fit height shows all 1000 units but never the whole width on supported viewports',()=>{
 for(const [w,h] of [[844,270],[1366,650],[640,220],[1600,200]]){const c=cam(w,h);assert.ok(Math.abs(c.bounds.top)<1e-8);assert.ok(Math.abs(c.bounds.bottom-1000)<1e-8);assert.ok(c.bounds.right-c.bounds.left<10000);c.zoom(.001);assert.equal(c.scale,c.minScale);}
});
test('pan clamps both edges and can traverse the whole strip',()=>{const c=cam();c.pan(1e9);assert.equal(c.bounds.left,0);c.pan(-2e9);assert.equal(c.bounds.right,10000);c.setProgress(0);assert.equal(c.progress,0);c.setProgress(1);assert.ok(Math.abs(c.progress-1)<1e-12);});
test('zoom preserves horizontal anchor away from world edges',()=>{const c=cam();const before=c.worldAt(130);c.zoom(1.4,130);assert.ok(Math.abs(before-c.worldAt(130))<1e-8);assert.ok(c.scale<=c.maxScale);});
test('zoom is bounded and resize preserves relative inspection scale',()=>{const c=cam();c.zoom(2);const factor=c.scale/c.minScale;c.resize(1024,400);assert.ok(Math.abs(c.scale/c.minScale-factor)<1e-8);c.zoom(1e9);assert.equal(c.scale,c.maxScale);});
