// Draw one actor on a transparent surface so only its overlapping pixels are hidden.
// x,y are the feet in world coordinates. paint receives a context centred on those feet.
export function drawSceneActor(ctx,scene,images,actor,paint,buffer){
  const {x,y,width,height}=actor;
  buffer.width=Math.ceil(width);buffer.height=Math.ceil(height);
  const layer=buffer.getContext('2d');
  layer.translate(width/2,height);
  paint(layer);
  layer.globalCompositeOperation='destination-out';
  for(const cover of scene.occluders??[]){
    if(y>=cover.depthY)continue;
    const image=images.get(cover.image);
    if(image){const [left,top,w,h]=cover.worldRect;layer.drawImage(image,left-x,top-y,w,h);}
  }
  ctx.drawImage(buffer,x-width/2,y-height);
}

export function roundEndLights(scene,remainingSeconds){
  const rule=scene.roundEndLight;
  if(!rule||remainingSeconds<=0||remainingSeconds>rule.lastSeconds)return [];
  return (scene[rule.targets]??[]).map(({x,y})=>({...rule,x,y}));
}

export function previewWalker(ctx,scene,images,seconds,buffer){
  const {height,route,speed}=scene.playerPreview;
  const lengths=route.map((p,i)=>Math.hypot(p[0]-route[(i+1)%route.length][0],p[1]-route[(i+1)%route.length][1]));
  let distance=(seconds*speed)%lengths.reduce((sum,n)=>sum+n,0),i=0;
  while(i<lengths.length-1 && distance>=lengths[i])distance-=lengths[i++];
  const a=route[i],b=route[(i+1)%route.length],f=distance/lengths[i];
  const x=a[0]+(b[0]-a[0])*f,y=a[1]+(b[1]-a[1])*f;
  drawSceneActor(ctx,scene,images,{x,y,width:height*.65,height},g=>{
    g.scale(height/100,height/100);
    const oval=(x,y,rx,ry,color)=>{g.fillStyle=color;g.beginPath();g.ellipse(x,y,rx,ry,0,0,Math.PI*2);g.fill();};
    const stride=4*Math.sin(seconds*9);
    oval(0,-5,22,5,'#26382555');
    oval(-7,-15+stride,6,10,'#473a32');oval(7,-15-stride,6,10,'#473a32');
    oval(0,-45,17,27,'#275c65');oval(-15,-46-stride,5,15,'#bb804c');oval(15,-46+stride,5,15,'#bb804c');
    oval(0,-74,11,14,'#d9a479');oval(0,-85,13,11,'#96462c');
  },buffer);
}
