import {previewRouteFits,previewWalker,roundEndLights} from './scene-actors.js?v=0.14.2';
import {BIOMES, WORLD_WIDTH, WORLD_HEIGHT, profileFor} from './generator.js?v=0.14.2';
const CHUNK=512, PAD=32, MAX_CACHE_PIXELS=16*1024*1024;
export class LandscapeRenderer {
  constructor(canvas,camera){this.canvas=canvas;this.camera=camera;this.cache=new Map();this.night=false;this.world=null;this.atlases=new Map();this.catalog=new Map();this.sceneImages=new Map();this.bridgeStates={};this.walkabilityVisible=false;}
  async loadAssets(){
    const base=new URL('../assets/palette/',import.meta.url);
    const response=await fetch(new URL('catalog.json?v=0.14.2',base));
    if(!response.ok)throw new Error('The scenery catalogue could not load. Upload assets/palette and reload.');
    const catalog=await response.json();
    if(catalog.version!=='berry-palette-v1'||catalog.assets.length!==100)throw new Error('The scenery catalogue is not the expected 100-element palette.');
    const loaded=await Promise.all(catalog.atlases.map(async name=>{
      const img=new Image();img.src=new URL(name+'?v=0.14.2',base).href;
      await new Promise((resolve,reject)=>{img.onload=resolve;img.onerror=()=>reject(new Error('A scenery sheet could not load. Check assets/palette and retry.'));});
      return [name,img];
    }));
    this.atlases=new Map(loaded);this.catalog=new Map(catalog.assets.map(a=>[a.id,a]));
  }
  resize(){const stage=this.canvas.parentElement.getBoundingClientRect();this.canvas.style.width=`${Math.min(stage.width,stage.height*(8000/WORLD_HEIGHT))}px`;this.canvas.style.margin='0 auto';const r=this.canvas.getBoundingClientRect();this.dpr=Math.min(window.devicePixelRatio||1,2);this.canvas.width=Math.round(r.width*this.dpr);this.canvas.height=Math.round(r.height*this.dpr);this.camera.resize(r.width,r.height);}
  async loadSceneImages(world){
    const files=new Set();
    for(const cover of world.occluders??[])files.add(cover.image);
    if(world.backdrop)files.add(world.backdrop);
    if(world.walkability?.image)files.add(world.walkability.image);
    for(const bridge of world.sceneBridges??[])for(const state of Object.values(bridge.states)){
      files.add(state.image);
      if(state.walkabilityImage)files.add(state.walkabilityImage);
    }
    return new Map(await Promise.all([...files].map(async file=>{
      const img=new Image();
      await new Promise((resolve,reject)=>{
        img.onload=resolve;
        img.onerror=()=>reject(new Error('Could not load the scene asset: '+file));
        img.src=new URL('../assets/landscapes/'+file+'?v=0.14.2',import.meta.url).href;
      });
      if(file===world.walkability?.image&&(img.naturalWidth!==world.walkability.width||img.naturalHeight!==world.walkability.height))
        throw new Error('The ground mask does not match the scene dimensions.');
      return [file,img];
    })));
  }
  setWorld(world,sceneImages=new Map()){
    this.preview={bases:false,safe:false,lights:false,player:false};this.world=world;this.sceneImages=sceneImages;this.bridgeStates=Object.fromEntries((world?.sceneBridges??[]).map(b=>[b.id,b.defaultState]));
    this.objects=world?[...world.objects,...world.piles.map(p=>({...p,size:50,angle:0}))].sort((a,b)=>a.y-b.y):[];
    this.cache.clear();
  }
  canPreviewWalk(){
    const mask=this.sceneImages.get(this.world.walkability.image);
    if(!mask)return false;
    return previewRouteFits(this.world,(x,y,width,height)=>{
      const canvas=document.createElement('canvas');
      canvas.width=width;canvas.height=height;
      const ctx=canvas.getContext('2d');
      ctx.drawImage(mask,x,y,width,height,0,0,width,height);
      return ctx.getImageData(0,0,width,height);
    });
  }
  setBridgeState(id,value){
    const bridge=this.world?.sceneBridges?.find(b=>b.id===id);
    if(!bridge||!Object.hasOwn(bridge.states,value))return;
    this.bridgeStates[id]=value;
    this.cache.clear();
  }
  setWalkabilityVisible(value){this.walkabilityVisible=!!value;this.cache.clear();}
  setNight(value){this.night=value;this.cache.clear();}
  sprite(ctx,id,x,y,size,angle=0){
    const asset=this.catalog.get(id);if(!asset)return;
    const img=this.atlases.get(asset.atlas);if(!img)return;
    const [sx,sy,sw,sh]=asset.frame,factor=size/Math.max(sw,sh);
    ctx.save();ctx.translate(x,y);ctx.rotate(angle);
    ctx.drawImage(img,sx,sy,sw,sh,-sw*factor/2,-sh*factor/2,sw*factor,sh*factor);ctx.restore();
  }
  object(ctx,a){
    if(!a.baked)this.sprite(ctx,a.assetId,a.x,a.y,a.size,a.angle);
    const overlay=a.berryImages ? a.berryImages[a.berryState] : a.overlay;
    if(overlay){const anchors=[[-.20,-.15],[.19,-.11],[-.05,.14],[.23,.22],[-.25,.20]];
      for(const [dx,dy] of anchors.slice(0,a.clusters))this.sprite(ctx,overlay,a.x+dx*a.size,a.y+dy*a.size,a.size*.17);
    }
  }
  line(ctx,points,color,width,dash=[]){ctx.beginPath();points.forEach(([x,y],i)=>i?ctx.lineTo(x,y):ctx.moveTo(x,y));ctx.lineWidth=width;ctx.strokeStyle=color;ctx.lineJoin='round';ctx.lineCap='round';ctx.setLineDash(dash);ctx.stroke();ctx.setLineDash([]);}

  polygon(ctx,points){ctx.beginPath();for(let i=0;i<points.length;i++)i?ctx.lineTo(...points[i]):ctx.moveTo(...points[i]);ctx.closePath();}
  intersects(a,left,right,top,bottom){return a.left<=right&&a.right>=left&&a.top<=bottom&&a.bottom>=top;}
  paintChunk(ix,iy,quality=1){
    const c=document.createElement('canvas');c.width=c.height=(CHUNK+PAD*2)*quality;
    const left=ix*CHUNK-PAD,right=(ix+1)*CHUNK+PAD,top=iy*CHUNK-PAD,bottom=(iy+1)*CHUNK+PAD,w=this.world,p=w.backdrop?null:profileFor(w);
    const ctx=c.getContext('2d');ctx.scale(quality,quality);ctx.translate(-left,-top);
    if(w.backdrop){
      ctx.fillStyle='#819b79';ctx.fillRect(left,top,right-left,bottom-top);
      const layer=(file,[x,y,width,height]=[0,0,w.width,w.height])=>{
        const img=this.sceneImages.get(file);if(!img)return;
        const l=Math.max(left,x),t=Math.max(top,y),r=Math.min(right,x+width),b=Math.min(bottom,y+height);
        if(r<=l||b<=t)return;
        const sx=img.width/width,sy=img.height/height;
        ctx.drawImage(img,(l-x)*sx,(t-y)*sy,(r-l)*sx,(b-t)*sy,l,t,r-l,b-t);
      };
      layer(w.backdrop);
      for(const bridge of w.sceneBridges??[])layer(bridge.states[this.bridgeStates[bridge.id]].image,bridge.worldRect);
      if(this.walkabilityVisible){
        ctx.save();ctx.globalAlpha=w.walkability?.displayOpacity??.35;layer(w.walkability?.image);ctx.restore();
      }
      for(const a of this.objects){
        if(a.x+a.size<left||a.x-a.size>right||a.y+a.size<top||a.y-a.size>bottom)continue;
        ctx.save();ctx.globalAlpha=Number.isFinite(a.opacity)?a.opacity:1;
        if(a.lighting==='warm')ctx.filter='sepia(.16) saturate(1.12)';
        else if(a.lighting==='night')ctx.filter='brightness(.72) saturate(.8)';
        this.object(ctx,a);ctx.restore();
      }
      if(this.night){ctx.fillStyle='rgba(10,25,53,.42)';ctx.fillRect(left,top,right-left,bottom-top);}
      if(this.walkabilityVisible){
        for(const a of w.objects){
          if(a.kind==='safe-platform' && w.roundEndLight)continue;
          const area=a.walkableArea;
          if(area?.shape!=='circle'||a.x+area.radius<left||a.x-area.radius>right||a.y+area.radius<top||a.y-area.radius>bottom)continue;
          ctx.beginPath();ctx.arc(a.x,a.y,area.radius,0,Math.PI*2);ctx.fillStyle='#63cbb699';ctx.fill();
        }
        for(const bridge of w.sceneBridges??[]){
          const state=bridge.states[this.bridgeStates[bridge.id]];
          if(!state.walkabilityImage)continue;
          ctx.save();ctx.globalAlpha=bridge.displayOpacity;layer(state.walkabilityImage,bridge.worldRect);ctx.restore();
        }
      }
      return c;
    }
    ctx.fillStyle=p.base;ctx.fillRect(left,top,right-left,bottom-top);
    // Elliptical ecological zones blend in both axes; there are no fixed biome bands.
    for(const z of w.regions){if(Math.abs(z.x-(left+right)/2)>z.rx*1.4+CHUNK||Math.abs(z.y-(top+bottom)/2)>z.ry*1.4+CHUNK)continue;
      ctx.save();ctx.translate(z.x,z.y);ctx.scale(z.rx,z.ry);const g=ctx.createRadialGradient(0,0,.08,0,0,1.3);g.addColorStop(0,BIOMES[z.biome].ground+'80');g.addColorStop(.6,BIOMES[z.biome].ground+'36');g.addColorStop(1,BIOMES[z.biome].ground+'00');ctx.fillStyle=g;ctx.fillRect(-1.3,-1.3,2.6,2.6);ctx.restore();
    }
    for(const patch of w.forestPatches||[]){if(!this.intersects({left:patch.x-patch.rx,right:patch.x+patch.rx,top:patch.y-patch.ry,bottom:patch.y+patch.ry},left,right,top,bottom))continue;
      ctx.save();ctx.translate(patch.x,patch.y);ctx.scale(patch.rx,patch.ry);const shade=ctx.createRadialGradient(0,0,.12,0,0,1);shade.addColorStop(0,'#344b3420');shade.addColorStop(.68,'#3e573316');shade.addColorStop(1,'#455c3500');ctx.fillStyle=shade;ctx.fillRect(-1,-1,2,2);ctx.restore();
    }
    for(const a of w.patches){if(a.x+a.rx+a.ry<left||a.x-a.rx-a.ry>right||a.y+a.rx+a.ry<top||a.y-a.rx-a.ry>bottom)continue;ctx.save();ctx.translate(a.x,a.y);ctx.rotate(a.angle);ctx.scale(a.rx,a.ry);const g=ctx.createRadialGradient(0,0,0,0,0,1);g.addColorStop(0,BIOMES[a.biome].patch+'25');g.addColorStop(1,BIOMES[a.biome].patch+'00');ctx.fillStyle=g;ctx.fillRect(-1,-1,2,2);ctx.restore();}
    for(const place of w.places||[]){if(!this.intersects({left:place.x-300,right:place.x+300,top:place.y-300,bottom:place.y+300},left,right,top,bottom))continue;this.polygon(ctx,place.points);ctx.fillStyle=({ruins:'#b8b29166',stoneGarden:'#b9b7a078',farm:'#c5b57c90',campsite:'#b4a57870',marshRetreat:'#879c7460'})[place.kind]||'#c5c48a50';ctx.fill();}
    for(const h of w.hills){if(h.x+h.rx*1.4<left||h.x-h.rx*1.4>right||h.y+h.ry*1.4<top||h.y-h.ry*1.4>bottom)continue;this.hill(ctx,h,p);}
    for(const f of w.fields){if(f.x+f.rx+f.ry<left||f.x-f.rx-f.ry>right||f.y+f.rx+f.ry<top||f.y-f.rx-f.ry>bottom)continue;this.field(ctx,f);}
    // Grain and grass are fixed to world coordinates, including across overlap gutters.
    ctx.lineWidth=.8;for(let x=Math.floor((left-25)/33)*33;x<right+25;x+=33)for(let y=Math.floor((top-25)/37)*37;y<bottom+25;y+=37){const t=Math.sin(x*1.73+y*2.13+w.terrain.phase)*.5+.5,px=x+t*22,py=y+t*18;ctx.strokeStyle=t>.65?'#3c56371b':'#ece7bf29';ctx.beginPath();ctx.moveTo(px-2,py+3);ctx.lineTo(px,py-2);ctx.lineTo(px+2,py+3);ctx.stroke();}
    // A combined water fill covers internal bank strokes where basins overlap.
    // A global gradient and one wave pass keep merged lakes visually continuous.
    const waters=w.water.filter(water=>this.intersects(water,left-25,right+25,top-25,bottom+25));
    if(waters.length){ctx.beginPath();for(const pts of w.shorelines){let prev=pts.at(-1);ctx.moveTo((prev[0]+pts[0][0])/2,(prev[1]+pts[0][1])/2);for(let i=0;i<pts.length;i++){const p=pts[i],n=pts[(i+1)%pts.length];ctx.quadraticCurveTo(...p,(p[0]+n[0])/2,(p[1]+n[1])/2);}ctx.closePath();}
      ctx.strokeStyle='#354f3a32';ctx.lineWidth=29;ctx.stroke();ctx.strokeStyle=p.shore;ctx.lineWidth=17;ctx.stroke();
      const g=ctx.createLinearGradient(0,0,0,WORLD_HEIGHT);g.addColorStop(0,p.water);g.addColorStop(.55,p.deep);g.addColorStop(1,p.water);ctx.fillStyle=g;ctx.fill('evenodd');
      ctx.save();ctx.clip('evenodd');for(let x=Math.floor((left-45)/95)*95;x<right+45;x+=95)for(let y=Math.floor((top-25)/80)*80;y<bottom+25;y+=80){const t=Math.sin(x*.037+y*.031+w.terrain.phase);this.line(ctx,[[x-18,y+t*8],[x,y-3+t*8],[x+25,y+t*8]],'#e1f2dc35',1.3);}ctx.restore();
    }
    for(const l of w.lilies){if(l.x<left-15||l.x>right+15||l.y<top-15||l.y>bottom+15)continue;ctx.fillStyle='#b8c98f85';ctx.beginPath();ctx.arc(l.x,l.y,l.r,l.phase+.15,l.phase+6.05);ctx.lineTo(l.x,l.y);ctx.fill();}
    for(const path of w.paths){if(!this.intersects(path,left,right,top,bottom))continue;this.line(ctx,path.points,'#485d3b25',path.width+12);this.line(ctx,path.points,'#bdb084',path.width+4);this.line(ctx,path.points,p.id==='highlands'?'#d6ceb1':'#e0d1a6',path.width);this.line(ctx,path.points,'#fff0c620',path.width*.38);}
    for(const trail of w.trails||[])this.line(ctx,trail.points,'#c6b88a',trail.width);
    for(const b of w.bridges){if(this.intersects(b,left,right,top,bottom))this.bridge(ctx,b);}
    for(const platform of w.platforms){ctx.fillStyle=p.patch;ctx.beginPath();ctx.arc(platform.x,platform.y,100,0,Math.PI*2);ctx.fill();ctx.strokeStyle='#6c815444';ctx.lineWidth=1;ctx.stroke();}
    for(const a of w.starts){if(a.x<left-40||a.x>right+40||a.y<top-40||a.y>bottom+40)continue;ctx.beginPath();ctx.arc(a.x,a.y,a.r,0,Math.PI*2);ctx.fillStyle='#e1d7b9';ctx.fill();ctx.strokeStyle='#8e967080';ctx.lineWidth=2;ctx.stroke();ctx.fillStyle='#68735b';ctx.font='600 13px system-ui';ctx.textAlign='center';ctx.textBaseline='middle';ctx.fillText(String(a.id),a.x,a.y);}
    for(const f of w.flowers){if(f.x<left-12||f.x>right+12||f.y<top-12||f.y>bottom+12)continue;ctx.fillStyle=['#f6e6be','#d8cb83','#c8aad1','#f4f0cd'][f.kind];for(let j=0;j<3;j++){ctx.beginPath();ctx.arc(f.x+j*3,f.y+Math.sin(j*2)*4,1.6*f.scale,0,Math.PI*2);ctx.fill();}}
    for(const a of this.objects){if(a.x+a.size<left||a.x-a.size>right||a.y+a.size<top||a.y-a.size>bottom)continue;this.object(ctx,a);}
    for(const a of w.platforms){if(a.x>left-100&&a.x<right+100&&a.y>top-100&&a.y<bottom+100)this.platform(ctx,a);}
    if(this.night){ctx.fillStyle='rgba(10,25,53,.55)';ctx.fillRect(left,top,right-left,bottom-top);for(const b of w.bridges){if(b.x<left-100||b.x>right+100||b.y<top-100||b.y>bottom+100)continue;const glow=ctx.createRadialGradient(b.x,b.y,0,b.x,b.y,74);glow.addColorStop(0,'#ffc46845');glow.addColorStop(1,'#ffc46800');ctx.fillStyle=glow;ctx.fillRect(b.x-74,b.y-74,148,148);ctx.beginPath();ctx.arc(b.x,b.y,3,0,Math.PI*2);ctx.fillStyle='#ffe6ad';ctx.fill();}}
    return c;
  }
  hill(ctx,h,p){
    ctx.save();ctx.translate(h.x,h.y);ctx.scale(h.rx,h.ry);const g=ctx.createRadialGradient(-.2,-.2,.05,0,0,1);g.addColorStop(0,h.rocky?'#bcb89c99':p.patch+'32');g.addColorStop(1,'#bcb89c00');ctx.fillStyle=g;ctx.fillRect(-1,-1,2,2);ctx.restore();
  }
  field(ctx,f){ctx.save();ctx.translate(f.x,f.y);ctx.rotate(f.angle);ctx.beginPath();ctx.ellipse(0,0,f.rx,f.ry,0,0,Math.PI*2);ctx.fillStyle=['#bfb16c','#b8bd75','#c5a771','#c1c390'][f.crop];ctx.fill();ctx.strokeStyle='#8c95645e';ctx.lineWidth=6;ctx.stroke();ctx.clip();for(let y=-f.ry;y<f.ry;y+=17)this.line(ctx,[[-f.rx,y],[0,y+Math.sin(y*.02)*5],[f.rx,y]],f.crop===2?'#e0c17d88':'#e1d59a78',3);ctx.restore();}
  bridge(ctx,b){
    const asset=this.catalog.get(b.assetId);if(!asset)return;
    const img=this.atlases.get(asset.atlas),[sx,sy,sw,sh]=asset.frame;
    const stone=b.assetId.includes('stone');
    const points=b.points,a=points[0],z=points.at(-1),dx=z[0]-a[0],dy=z[1]-a[1],length=Math.hypot(dx,dy),angle=Math.atan2(dy,dx)-Math.PI/2;
    if(!length)return;
    const repeatSourceY=sy+sh*.2,repeatSourceH=sh*.6,repeatLength=repeatSourceH*b.width/sw;
    
    ctx.save();ctx.translate((a[0]+z[0])/2,(a[1]+z[1])/2);ctx.rotate(angle);
    // Keep the deck straight and preserve the atlas texture's native scale.
    ctx.beginPath();ctx.rect(-b.width/2,-length/2,b.width,length);ctx.clip();
    for(let y=-length/2;y<length/2;y+=repeatLength){
      const h=Math.min(repeatLength,length/2-y),sourceH=repeatSourceH*h/repeatLength;
      ctx.drawImage(img,sx,repeatSourceY,sw,sourceH,-b.width/2,y,b.width,h+.5);
    }
    const capLength=b.width*.58;
    ctx.drawImage(img,sx,sy,sw,sh*.2,-b.width/2,-length/2-capLength*.28,b.width,capLength);
    ctx.drawImage(img,sx,sy+sh*.8,sw,sh*.2,-b.width/2,length/2-capLength*.72,b.width,capLength);
    ctx.restore();

  }
  glassRing(ctx,area,height){
    const r=area.walkableArea.radius,segments=12;
    ctx.save();ctx.translate(area.x,area.y);
    ctx.fillStyle='rgba(185,227,233,.18)';ctx.strokeStyle='rgba(223,247,243,.67)';ctx.lineWidth=1.8;
    for(let i=0;i<segments;i++){
      const a=i*Math.PI*2/segments,b=(i+1)*Math.PI*2/segments;
      const x=r*Math.cos(a),y=r*Math.sin(a)*.72,u=r*Math.cos(b),v=r*Math.sin(b)*.72;
      ctx.beginPath();ctx.moveTo(x,y);ctx.lineTo(u,v);ctx.lineTo(u,v-height);ctx.lineTo(x,y-height);ctx.closePath();ctx.fill();ctx.stroke();
    }
    ctx.restore();
  }
  platform(ctx,p){this.sprite(ctx,'safe_platform_locked',p.x,p.y,132);}
  draw(){
    if(!this.world)return;
    const ctx=this.canvas.getContext('2d'),cam=this.camera,b=cam.bounds;
    ctx.setTransform(this.dpr,0,0,this.dpr,0,0);ctx.fillStyle=this.night?'#122b33':'#6e996e';ctx.fillRect(0,0,cam.width,cam.height);
    if(this.world.empty){ctx.fillStyle='#edf0e1';ctx.fillRect(0,0,cam.width,cam.height);ctx.fillStyle='#294638';ctx.textAlign='center';ctx.textBaseline='middle';ctx.font='36px Georgia,serif';ctx.fillText(`Level ${this.world.seed} is reserved for a future backdrop`,cam.width/2,cam.height/2-12);ctx.fillStyle='#7b856f';ctx.font='15px system-ui';ctx.fillText('Procedural generation is disabled for levels 1–10.',cam.width/2,cam.height/2+28);return {cachedChunks:0};}
    ctx.save();ctx.translate(cam.width/2,cam.height/2);ctx.scale(cam.scale,cam.scale);ctx.translate(-cam.x,-cam.y);
    // Lower resolution at overview scale keeps the taller map within a 64 MiB cache.
    const quality=cam.scale*this.dpr<=.35?.25:cam.scale*this.dpr<=.7?.5:1.25;
    const firstX=Math.max(0,Math.floor(b.left/CHUNK)),lastX=Math.min(Math.ceil(WORLD_WIDTH/CHUNK)-1,Math.floor(b.right/CHUNK));
    const firstY=Math.max(0,Math.floor(b.top/CHUNK)),lastY=Math.min(Math.ceil(WORLD_HEIGHT/CHUNK)-1,Math.floor(b.bottom/CHUNK));
    for(let y=firstY;y<=lastY;y++)for(let x=firstX;x<=lastX;x++){
      const key=`${x},${y},${quality}`;
      if(!this.cache.has(key))this.cache.set(key,this.paintChunk(x,y,quality));
      const tile=this.cache.get(key);this.cache.delete(key);this.cache.set(key,tile);
      ctx.drawImage(tile,x*CHUNK-PAD,y*CHUNK-PAD,CHUNK+PAD*2,CHUNK+PAD*2);
    }
    const now=performance.now()/1000;
    if(this.preview.player && this.world.playerPreview){
      this.actorSurface??=document.createElement('canvas');
      previewWalker(ctx,this.world,this.sceneImages,now-this.playerStarted,this.actorSurface);
    }
    const duration=this.world.roundEndLight?.lastSeconds??0;
    const remaining=this.preview.lights ? duration : this.remainingSeconds??0;
    const endLights=roundEndLights(this.world,remaining);
    if(duration){
      for(const area of this.world.objects.filter(o=>o.kind==='safe-platform')){
        const open=endLights.some(light=>light.id===area.id);
        if(open && this.walkabilityVisible){
          ctx.beginPath();ctx.arc(area.x,area.y,area.walkableArea.radius,0,Math.PI*2);
          ctx.fillStyle='#63cbb699';ctx.fill();
        }
        const elapsed=this.preview.lights ? now-this.lightStarted : duration-remaining;
        const height=open ? 32*Math.max(0,1-elapsed/.45) : 32;
        if(height>0)this.glassRing(ctx,area,height);
      }
    }
    if(this.night || endLights.length){
      const pulse=.88+.12*Math.sin(performance.now()/760);
      const lights=this.night ? this.world.effects??[] : [];
      for(const light of [...lights,...endLights]){
        ctx.save();ctx.translate(light.x,light.y);ctx.scale(light.rx,light.ry);
        if(light.kind==='spill'){
          // Project the four window panes onto the grass, leaving the mullion in shadow.
          ctx.transform(1,.12,-.42,.8,0,0);ctx.beginPath();
          for(const x of [-.94,.045])for(const y of [-.94,.045])ctx.rect(x,y,.89,.89);
          ctx.clip();
        }
        const glow=ctx.createRadialGradient(0,0,0,0,0,1);
        glow.addColorStop(0,`rgba(${light.color},${pulse*(light.kind==='spill'?.32:.75)})`);
        glow.addColorStop(1,`rgba(${light.color},0)`);
        ctx.fillStyle=glow;ctx.fillRect(-1,-1,2,2);ctx.restore();
      }
    }
    if(this.preview.bases || this.preview.safe){
      const bases=this.preview.bases ? this.world.startPositions??[] : [];
      const safe=this.preview.safe ? this.world.objects.filter(o=>o.kind==='safe-platform') : [];
      for(const area of safe){
        ctx.beginPath();ctx.arc(area.x,area.y,area.walkableArea.radius,0,Math.PI*2);
        ctx.fillStyle='#49e6cd42';ctx.fill();ctx.strokeStyle='#12604e';ctx.lineWidth=2/cam.scale;ctx.stroke();
      }
      for(const base of [...bases,...safe]){
        ctx.save();ctx.translate(base.x,base.y);ctx.scale(1/cam.scale,1/cam.scale);
        ctx.strokeStyle='#182e25';ctx.lineWidth=4;
        ctx.beginPath();ctx.moveTo(-6,0);ctx.lineTo(6,0);ctx.moveTo(0,-6);ctx.lineTo(0,6);ctx.stroke();
        ctx.strokeStyle='#fff7cf';ctx.lineWidth=2;ctx.stroke();
        ctx.font='bold 13px system-ui';ctx.textAlign='center';
        ctx.lineWidth=3;ctx.strokeStyle='#182e25';ctx.strokeText(base.label,0,-10);
        ctx.fillStyle='#fff7cf';ctx.fillText(base.label,0,-10);ctx.restore();
      }
    }
    let pixels=[...this.cache.values()].reduce((sum,c)=>sum+c.width*c.height,0);
    while(pixels>MAX_CACHE_PIXELS&&this.cache.size>1){const key=this.cache.keys().next().value,c=this.cache.get(key);pixels-=c.width*c.height;c.width=c.height=1;this.cache.delete(key);}
    ctx.restore();
    return {cachedChunks:this.cache.size};
  }
  dispose(){this.cache.clear();}
}
