function frontDepth(cover,x){
  const edge=cover.frontEdge;
  if(!edge?.length)return cover.depthY;
  if(x<=edge[0][0])return edge[0][1];
  for(let i=1;i<edge.length;i++){
    const [right,end]=edge[i];
    if(x<=right){
      const [left,start]=edge[i-1];
      return start+(end-start)*(x-left)/(right-left);
    }
  }
  return edge.at(-1)[1];
}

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
    if(y>=frontDepth(cover,x))continue;
    const image=images.get(cover.image);
    if(image){const [left,top,w,h]=cover.worldRect;layer.drawImage(image,left-x,top-y,w,h);}
  }
  ctx.drawImage(buffer,x-width/2,y-height);
}

export function roundEndLights(scene,remainingSeconds){
  const rule=scene.roundEndLight;
  if(!rule || !Number.isFinite(remainingSeconds) || remainingSeconds<=0 || remainingSeconds>rule.lastSeconds)return [];
  return (scene.objects??[]).filter(o=>o.kind==='safe-platform').map(({id,x,y})=>({...rule,id,x,y}));
}

// Sweep a box containing both boots at every stride phase. Each short segment
// checks its entire bounding box, including the gap between sampled positions.
export function previewRouteFits(scene,readMask){
  const {route,footprint}=scene.playerPreview;
  const {width,height,walkableWhenAlphaAbove}=scene.walkability;
  const sx=width/scene.width,sy=height/scene.height;
  const points=route.map(([x,y])=>[x*sx,y*sy]);
  const half=footprint.halfWidth*sx,up=footprint.above*sy,down=footprint.below*sy;
  const xs=points.map(p=>p[0]),ys=points.map(p=>p[1]);
  const left=Math.floor(Math.min(...xs)-half),right=Math.floor(Math.max(...xs)+half);
  const top=Math.floor(Math.min(...ys)-up),bottom=Math.floor(Math.max(...ys)+down);
  if(left<0||top<0||right>=width||bottom>=height)return false;
  const mask=readMask(left,top,right-left+1,bottom-top+1);
  for(let i=0;i<points.length;i++){
    const [x,y]=points[i],[endX,endY]=points[(i+1)%points.length];
    const dx=endX-x,dy=endY-y,steps=Math.max(1,Math.ceil(Math.max(Math.abs(dx),Math.abs(dy))));
    let prevX=x,prevY=y;
    for(let j=1;j<=steps;j++){
      const nextX=x+dx*j/steps,nextY=y+dy*j/steps;
      const x0=Math.floor(Math.min(prevX,nextX)-half)-left,x1=Math.floor(Math.max(prevX,nextX)+half)-left;
      const y0=Math.floor(Math.min(prevY,nextY)-up)-top,y1=Math.floor(Math.max(prevY,nextY)+down)-top;
      for(let row=y0;row<=y1;row++)for(let col=x0;col<=x1;col++){
        if(mask.data[(row*mask.width+col)*4+3]<=walkableWhenAlphaAbove)return false;
      }
      prevX=nextX;prevY=nextY;
    }
  }
  return true;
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
