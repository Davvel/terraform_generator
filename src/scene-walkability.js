/** Resolve a world point against the current curated scene surfaces.
 * masks maps scene image filenames to decoded ImageData. Its alpha channel is
 * authoritative; the tint and opacity in the viewer have no effect here.
 */
export function isSceneWalkable(scene,masks,x,y,bridgeStates={},remainingSeconds=0){
  if(!Number.isFinite(x)||!Number.isFinite(y)||x<0||y<0||x>=scene.width||y>=scene.height)return false;
  const onMask=(file,threshold,[left,top,width,height])=>{
    const image=masks.get(file);
    if(!image||x<left||y<top||x>=left+width||y>=top+height)return false;
    const px=Math.floor((x-left)*image.width/width),py=Math.floor((y-top)*image.height/height);
    return image.data[(py*image.width+px)*4+3]>threshold;
  };
  const safe=(scene.objects??[]).find(o=>o.kind==='safe-platform' && o.walkableArea?.shape==='circle' && Math.hypot(x-o.x,y-o.y)<=o.walkableArea.radius);
  if(safe && scene.roundEndLight?.targets==='safe-platform')
    return Number.isFinite(remainingSeconds) && remainingSeconds>0 && remainingSeconds<=scene.roundEndLight.lastSeconds;
  const ground=scene.walkability;
  if(ground&&onMask(ground.image,ground.walkableWhenAlphaAbove,[0,0,scene.width,scene.height]))return true;
  for(const bridge of scene.sceneBridges??(scene.bridge?[scene.bridge]:[])){
    const selected=typeof bridgeStates==='string'?bridgeStates:bridgeStates[bridge.id];
    const state=bridge.states[selected??bridge.defaultState];
    if(state?.walkabilityImage&&onMask(state.walkabilityImage,bridge.walkableWhenAlphaAbove,bridge.worldRect))return true;
  }
  const onObject=o=>o.walkableArea?.shape==='circle'&&Math.hypot(x-o.x,y-o.y)<=o.walkableArea.radius;
  return (scene.objects??[]).some(onObject)||(scene.startPositions??[]).some(onObject);
}
