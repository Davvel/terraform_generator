import {BIOMES, WORLD_WIDTH, WORLD_HEIGHT, riverY, riverWidth, roadY} from './generator.js';
const CHUNK=512, PAD=32, MAX_CACHE_PIXELS=16*1024*1024;
export class LandscapeRenderer {
  constructor(canvas,camera){this.canvas=canvas;this.camera=camera;this.cache=new Map();this.night=false;this.world=null;this.atlas=null;}
  async loadAssets(){
    const img=new Image();img.src=new URL('../assets/woodland-atlas.png',import.meta.url).href;
    await new Promise((resolve,reject)=>{img.onload=resolve;img.onerror=()=>reject(new Error('The woodland artwork could not load. Check your connection and try again.'));});
    this.atlas=img;
  }
  resize(){const stage=this.canvas.parentElement.getBoundingClientRect();this.canvas.style.width=`${Math.min(stage.width,stage.height*(8000/WORLD_HEIGHT))}px`;this.canvas.style.margin='0 auto';const r=this.canvas.getBoundingClientRect();this.dpr=Math.min(window.devicePixelRatio||1,2);this.canvas.width=Math.round(r.width*this.dpr);this.canvas.height=Math.round(r.height*this.dpr);this.camera.resize(r.width,r.height);}
  setWorld(world){this.world=world;this.objects=world?[...world.objects,...world.piles.map(p=>({...p,size:42,angle:0}))].sort((a,b)=>a.y-b.y):[];this.cache.clear();}
  setNight(value){this.night=value;this.cache.clear();}
  sprite(ctx,index,x,y,size,angle=0){
    if(!this.atlas)return;
    const sw=this.atlas.width/4,sh=this.atlas.height/4;
    ctx.save();ctx.translate(x,y);ctx.rotate(angle);
    ctx.drawImage(this.atlas,(index%4)*sw,Math.floor(index/4)*sh,sw,sh,-size/2,-size/2,size,size);
    ctx.restore();
  }
  line(ctx,points,color,width,dash=[]){ctx.beginPath();points.forEach(([x,y],i)=>i?ctx.lineTo(x,y):ctx.moveTo(x,y));ctx.lineWidth=width;ctx.strokeStyle=color;ctx.lineJoin='round';ctx.lineCap='round';ctx.setLineDash(dash);ctx.stroke();ctx.setLineDash([]);}
  paintChunk(ix,iy,quality=1){
    // Opaque gutters overlap neighbouring chunks. Every primitive is drawn in the
    // same world coordinates, preventing transparent sampling seams at any zoom.
    const c=document.createElement('canvas');c.width=c.height=(CHUNK+PAD*2)*quality;
    const left=ix*CHUNK-PAD,right=(ix+1)*CHUNK+PAD,top=iy*CHUNK-PAD,bottom=(iy+1)*CHUNK+PAD,w=this.world;
    const ctx=c.getContext('2d');ctx.scale(quality,quality);ctx.translate(-left,-top);
    ctx.fillStyle='#97b26d';ctx.fillRect(left,top,right-left,bottom-top);
    for(const region of w.regions){
      if(region.x>right+180||region.x+1000<left-180)continue;
      const b=BIOMES[region.biome];
      const g=ctx.createLinearGradient(region.x-150,0,region.x+1000,0);
      g.addColorStop(0,b.ground+'00');g.addColorStop(.18,b.ground);g.addColorStop(.82,b.ground);g.addColorStop(1,b.ground+'00');
      ctx.fillStyle=g;ctx.fillRect(region.x-150,0,1300,WORLD_HEIGHT);
    }
    for(const p of w.patches){if(p.x+p.rx+p.ry<left||p.x-p.rx-p.ry>right)continue;ctx.fillStyle=BIOMES[w.regions[p.region].biome].patch+'70';ctx.beginPath();ctx.ellipse(p.x,p.y,p.rx,p.ry,p.angle,0,Math.PI*2);ctx.fill();}
    // Soft ground grain, keyed by world-space integer coordinates, never runtime randomness.
    ctx.lineWidth=.9;
    for(let x=Math.floor((left-22)/29)*29;x<right+22;x+=29)for(let y=Math.max(18,18+Math.floor((top-40)/31)*31);y<Math.min(WORLD_HEIGHT,bottom+40);y+=31){
      const t=Math.sin(x*1.73+y*2.13+w.terrain.phase)*.5+.5;const px=x+t*20,py=y+t*15;
      ctx.strokeStyle=t>.6?'#445f3828':'#e5e8b22f';ctx.beginPath();ctx.moveTo(px-2,py+3);ctx.lineTo(px,py-2);ctx.lineTo(px+2,py+3);ctx.stroke();
    }
    const river=[],upper=[],lower=[];
    for(let x=0;x<=WORLD_WIDTH;x+=16){river.push([x,riverY(w,x)]);upper.push([x,roadY(w,x,-1)]);lower.push([x,roadY(w,x,1)]);}
    this.line(ctx,river,'#456c5770',101);
    this.line(ctx,river,'#d1c799',92);
    this.line(ctx,river,'#438f91',77);
    this.line(ctx,river,'#65b6b2',57);
    this.line(ctx,river,'#a2d9ca35',27);
    for(let x=Math.floor((left-50)/130)*130;x<right+50;x+=130){const y=riverY(w,x);this.line(ctx,[[x-14,y-8],[x+8,y-9],[x+26,y-6]],'#d0ede18c',1.5);}
    for(const p of w.ponds){if(p.x+p.rx+p.ry<left||p.x-p.rx-p.ry>right)continue;ctx.beginPath();ctx.ellipse(p.x,p.y,p.rx+6,p.ry+6,0,0,Math.PI*2);ctx.fillStyle='#d3cc9e';ctx.fill();ctx.beginPath();ctx.ellipse(p.x,p.y,p.rx,p.ry,0,0,Math.PI*2);ctx.fillStyle='#56a6a1';ctx.fill();ctx.strokeStyle='#bedfca';ctx.lineWidth=2;ctx.stroke();}
    for(const path of [upper,lower]){this.line(ctx,path,'#6c795532',64);this.line(ctx,path,'#c6bb8b',59);this.line(ctx,path,'#ded0a5',49);this.line(ctx,path,'#ebdeb849',22);}
    for(const b of w.bridges){if(b.x<left-100||b.x>right+100)continue;
      for(const side of [-1,1]){const end=roadY(w,b.x,side);this.line(ctx,[[b.x,end],[b.x,b.y+side*40]],'#c5bb8c',64);this.line(ctx,[[b.x,end],[b.x,b.y+side*40]],'#dfd1a8',51);}
      this.bridge(ctx,b);
    }
    for(const p of w.platforms){if(p.x<left-160||p.x>right+160)continue;const py=roadY(w,p.x,p.side);this.line(ctx,[[p.x,py],[p.x,p.y]],'#d7c99d',45);ctx.fillStyle='#b6bf84';ctx.beginPath();ctx.arc(p.x,p.y,91,0,Math.PI*2);ctx.fill();}
    for(const p of w.starts){if(p.x<left-50||p.x>right+50)continue;ctx.beginPath();ctx.arc(p.x,p.y,27,0,Math.PI*2);ctx.fillStyle='#ded1ab';ctx.fill();ctx.strokeStyle='#9c906a';ctx.lineWidth=2;ctx.stroke();ctx.fillStyle='#756a50';ctx.textAlign='center';ctx.textBaseline='middle';ctx.font='600 14px system-ui';ctx.fillText(String(p.id),p.x,p.y);}
    for(const f of w.flowers){if(f.x<left-10||f.x>right+10||Math.abs(f.y-riverY(w,f.x))<55)continue;ctx.fillStyle=['#f1ddb9','#d7cd86','#ae9ec0','#e9e4bc'][f.kind];for(let j=0;j<3;j++){ctx.beginPath();ctx.arc(f.x+j*3,f.y+Math.sin(j*2)*4,1.8*f.scale,0,Math.PI*2);ctx.fill();}}
    for(const l of w.landmarks){if(l.x<left-150||l.x>right+150)continue;this.landmark(ctx,l);}
    const objects=this.objects;
    for(const p of objects){if(p.x+p.size<left||p.x-p.size>right||p.y+p.size<top||p.y-p.size>bottom)continue;this.sprite(ctx,p.sprite,p.x,p.y,p.size,p.angle);}
    for(const p of w.platforms){if(p.x<left-100||p.x>right+100)continue;this.platform(ctx,p);}
    if(this.night){ctx.fillStyle='rgba(11,29,61,.52)';ctx.fillRect(left,top,right-left,bottom-top);for(const b of w.bridges)if(b.x>left-60&&b.x<right+60){ctx.fillStyle='#ffd596';ctx.beginPath();ctx.arc(b.x+44,b.y-53,3,0,Math.PI*2);ctx.fill();}}
    return c;
  }
  bridge(ctx,b){
    ctx.save();ctx.translate(b.x,b.y);ctx.fillStyle='#62533e';ctx.fillRect(-43,-49,86,98);ctx.fillStyle='#b18c59';ctx.fillRect(-38,-48,76,96);
    ctx.strokeStyle='#70583e';ctx.lineWidth=2;for(let y=-45;y<=45;y+=11){ctx.beginPath();ctx.moveTo(-37,y);ctx.lineTo(37,y);ctx.stroke();}
    ctx.fillStyle='#5c4936';ctx.fillRect(-43,-50,5,100);ctx.fillRect(38,-50,5,100);
    for(const x of [-40,40])for(const y of [-48,48]){ctx.beginPath();ctx.arc(x,y,5,0,Math.PI*2);ctx.fillStyle='#bf9b64';ctx.fill();ctx.stroke();}
    ctx.restore();
  }
  platform(ctx,p){
    ctx.save();ctx.translate(p.x,p.y);ctx.fillStyle='#c9c9b2';ctx.strokeStyle='#6e8777';ctx.lineWidth=3;ctx.beginPath();ctx.arc(0,0,p.r,0,Math.PI*2);ctx.fill();ctx.stroke();
    ctx.strokeStyle='#dbe1cc';ctx.lineWidth=1;ctx.beginPath();ctx.arc(0,0,p.r-7,0,Math.PI*2);ctx.stroke();
    ctx.fillStyle='#91b9b447';ctx.strokeStyle='#9cc8c1';ctx.lineWidth=5;ctx.beginPath();ctx.arc(0,0,p.r+4,0,Math.PI*2);ctx.stroke();
    for(let a=0;a<Math.PI*2;a+=Math.PI/6){ctx.strokeStyle='#4f746c';ctx.lineWidth=2;ctx.beginPath();ctx.moveTo(Math.cos(a)*(p.r-1),Math.sin(a)*(p.r-1));ctx.lineTo(Math.cos(a)*(p.r+7),Math.sin(a)*(p.r+7));ctx.stroke();}
    ctx.strokeStyle='#6b7967';ctx.lineWidth=2.5;ctx.beginPath();ctx.arc(0,-7,6,Math.PI,0);ctx.stroke();ctx.fillStyle='#6b7967';ctx.fillRect(-9,-7,18,15);ctx.fillStyle='#e4e3cf';ctx.beginPath();ctx.arc(0,-1,2,0,Math.PI*2);ctx.fill();ctx.restore();
  }
  landmark(ctx,l){
    if(l.type===0){ // a modest abandoned wall, decorative only
      ctx.save();ctx.translate(l.x,l.y);ctx.rotate(.15);ctx.fillStyle='#7a8069';for(let row=0;row<2;row++)for(let i=0;i<5;i++){ctx.fillStyle=(i+row)%2?'#a6a78c':'#b6b69d';ctx.fillRect(i*16-40+(row%2)*6,row*12-12,15,11);ctx.strokeStyle='#777e68';ctx.lineWidth=1;ctx.strokeRect(i*16-40+(row%2)*6,row*12-12,15,11);}ctx.restore();
    }else if(l.type===1)this.sprite(ctx,12,l.x,l.y,128,.2);
    else if(l.type===2){this.sprite(ctx,13,l.x,l.y,115,.1);this.sprite(ctx,15,l.x-40,l.y+22,47);}
    else{this.sprite(ctx,14,l.x-22,l.y,65);this.sprite(ctx,14,l.x+22,l.y+14,59);}
  }
  draw(){
    if(!this.world)return;
    const ctx=this.canvas.getContext('2d'),cam=this.camera,b=cam.bounds;
    ctx.setTransform(this.dpr,0,0,this.dpr,0,0);ctx.fillStyle=this.night?'#122b33':'#6e996e';ctx.fillRect(0,0,cam.width,cam.height);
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
    let pixels=[...this.cache.values()].reduce((sum,c)=>sum+c.width*c.height,0);
    while(pixels>MAX_CACHE_PIXELS&&this.cache.size>1){const key=this.cache.keys().next().value,c=this.cache.get(key);pixels-=c.width*c.height;c.width=c.height=1;this.cache.delete(key);}
    ctx.restore();
    return {cachedChunks:this.cache.size};
  }
  dispose(){this.cache.clear();}
}
