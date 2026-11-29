import {BIOMES, WORLD_WIDTH, WORLD_HEIGHT, profileFor} from './generator.js?v=0.3.0-r2';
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

  polygon(ctx,points){ctx.beginPath();for(let i=0;i<points.length;i++)i?ctx.lineTo(...points[i]):ctx.moveTo(...points[i]);ctx.closePath();}
  intersects(a,left,right,top,bottom){return a.left<=right&&a.right>=left&&a.top<=bottom&&a.bottom>=top;}
  paintChunk(ix,iy,quality=1){
    const c=document.createElement('canvas');c.width=c.height=(CHUNK+PAD*2)*quality;
    const left=ix*CHUNK-PAD,right=(ix+1)*CHUNK+PAD,top=iy*CHUNK-PAD,bottom=(iy+1)*CHUNK+PAD,w=this.world,p=profileFor(w);
    const ctx=c.getContext('2d');ctx.scale(quality,quality);ctx.translate(-left,-top);
    ctx.fillStyle=p.base;ctx.fillRect(left,top,right-left,bottom-top);
    // Elliptical ecological zones blend in both axes; there are no fixed biome bands.
    for(const z of w.regions){if(Math.abs(z.x-(left+right)/2)>z.rx*1.4+CHUNK||Math.abs(z.y-(top+bottom)/2)>z.ry*1.4+CHUNK)continue;
      ctx.save();ctx.translate(z.x,z.y);ctx.scale(z.rx,z.ry);const g=ctx.createRadialGradient(0,0,.08,0,0,1.3);g.addColorStop(0,BIOMES[z.biome].ground+'80');g.addColorStop(.6,BIOMES[z.biome].ground+'36');g.addColorStop(1,BIOMES[z.biome].ground+'00');ctx.fillStyle=g;ctx.fillRect(-1.3,-1.3,2.6,2.6);ctx.restore();
    }
    for(const a of w.patches){if(a.x+a.rx+a.ry<left||a.x-a.rx-a.ry>right||a.y+a.rx+a.ry<top||a.y-a.rx-a.ry>bottom)continue;ctx.fillStyle=BIOMES[a.biome].patch+'35';ctx.beginPath();ctx.ellipse(a.x,a.y,a.rx,a.ry,a.angle,0,Math.PI*2);ctx.fill();}
    for(const h of w.hills){if(h.x+h.rx*1.4<left||h.x-h.rx*1.4>right||h.y+h.ry*1.4<top||h.y-h.ry*1.4>bottom)continue;this.hill(ctx,h,p);}
    for(const f of w.fields){if(f.x+f.rx+f.ry<left||f.x-f.rx-f.ry>right||f.y+f.rx+f.ry<top||f.y-f.rx-f.ry>bottom)continue;this.field(ctx,f);}
    // Grain and grass are fixed to world coordinates, including across overlap gutters.
    ctx.lineWidth=.8;for(let x=Math.floor((left-25)/33)*33;x<right+25;x+=33)for(let y=Math.floor((top-25)/37)*37;y<bottom+25;y+=37){const t=Math.sin(x*1.73+y*2.13+w.terrain.phase)*.5+.5,px=x+t*22,py=y+t*18;ctx.strokeStyle=t>.65?'#3c56371b':'#ece7bf29';ctx.beginPath();ctx.moveTo(px-2,py+3);ctx.lineTo(px,py-2);ctx.lineTo(px+2,py+3);ctx.stroke();}
    // A combined water fill covers internal bank strokes where basins overlap.
    // A global gradient and one wave pass keep merged lakes visually continuous.
    const waters=w.water.filter(water=>this.intersects(water,left-25,right+25,top-25,bottom+25));
    if(waters.length){ctx.beginPath();for(const water of waters){water.points.forEach((point,i)=>i?ctx.lineTo(...point):ctx.moveTo(...point));ctx.closePath();}
      ctx.strokeStyle='#354f3a32';ctx.lineWidth=29;ctx.stroke();ctx.strokeStyle=p.shore;ctx.lineWidth=17;ctx.stroke();
      const g=ctx.createLinearGradient(0,0,0,WORLD_HEIGHT);g.addColorStop(0,p.water);g.addColorStop(.55,p.deep);g.addColorStop(1,p.water);ctx.fillStyle=g;ctx.fill();
      ctx.save();ctx.clip();for(let x=Math.floor((left-45)/95)*95;x<right+45;x+=95)for(let y=Math.floor((top-25)/80)*80;y<bottom+25;y+=80){const t=Math.sin(x*.037+y*.031+w.terrain.phase);this.line(ctx,[[x-18,y+t*8],[x,y-3+t*8],[x+25,y+t*8]],'#e1f2dc35',1.3);}ctx.restore();
    }
    for(const island of w.islands){if(!this.intersects(island,left-25,right+25,top-25,bottom+25))continue;this.polygon(ctx,island.points);ctx.strokeStyle=p.shore;ctx.lineWidth=18;ctx.stroke();ctx.fillStyle=p.base;ctx.fill();ctx.strokeStyle='#a8b67a';ctx.lineWidth=3;ctx.stroke();}
    for(const l of w.lilies){if(l.x<left-15||l.x>right+15||l.y<top-15||l.y>bottom+15)continue;ctx.fillStyle='#b8c98f85';ctx.beginPath();ctx.arc(l.x,l.y,l.r,l.phase+.15,l.phase+6.05);ctx.lineTo(l.x,l.y);ctx.fill();}
    for(const path of w.paths){if(!this.intersects(path,left,right,top,bottom))continue;this.line(ctx,path.points,'#485d3b25',path.width+12);this.line(ctx,path.points,'#bdb084',path.width+4);this.line(ctx,path.points,p.id==='highlands'?'#d6ceb1':'#e0d1a6',path.width);this.line(ctx,path.points,'#fff0c620',path.width*.38);}
    for(const b of w.bridges){if(this.intersects(b,left,right,top,bottom))this.bridge(ctx,b);}
    for(const platform of w.platforms){ctx.fillStyle=p.patch;ctx.beginPath();ctx.arc(platform.x,platform.y,100,0,Math.PI*2);ctx.fill();ctx.strokeStyle='#6c815444';ctx.lineWidth=1;ctx.stroke();}
    for(const a of w.starts){if(a.x<left-40||a.x>right+40||a.y<top-40||a.y>bottom+40)continue;ctx.beginPath();ctx.arc(a.x,a.y,a.r,0,Math.PI*2);ctx.fillStyle='#e1d7b9';ctx.fill();ctx.strokeStyle='#8e967080';ctx.lineWidth=2;ctx.stroke();ctx.fillStyle='#68735b';ctx.font='600 13px system-ui';ctx.textAlign='center';ctx.textBaseline='middle';ctx.fillText(String(a.id),a.x,a.y);}
    for(const f of w.flowers){if(f.x<left-12||f.x>right+12||f.y<top-12||f.y>bottom+12)continue;ctx.fillStyle=['#f6e6be','#d8cb83','#c8aad1','#f4f0cd'][f.kind];for(let j=0;j<3;j++){ctx.beginPath();ctx.arc(f.x+j*3,f.y+Math.sin(j*2)*4,1.6*f.scale,0,Math.PI*2);ctx.fill();}}
    for(const l of w.landmarks){if(l.x<left-240||l.x>right+240||l.y<top-240||l.y>bottom+240)continue;this.landmark(ctx,l);}
    for(const a of this.objects){if(a.x+a.size<left||a.x-a.size>right||a.y+a.size<top||a.y-a.size>bottom)continue;this.sprite(ctx,a.sprite,a.x,a.y,a.size,a.angle);}
    for(const a of w.platforms){if(a.x>left-100&&a.x<right+100&&a.y>top-100&&a.y<bottom+100)this.platform(ctx,a);}
    if(this.night){ctx.fillStyle='rgba(10,25,53,.55)';ctx.fillRect(left,top,right-left,bottom-top);for(const b of w.bridges){if(b.x<left-100||b.x>right+100||b.y<top-100||b.y>bottom+100)continue;const glow=ctx.createRadialGradient(b.x,b.y,0,b.x,b.y,74);glow.addColorStop(0,'#ffc46845');glow.addColorStop(1,'#ffc46800');ctx.fillStyle=glow;ctx.fillRect(b.x-74,b.y-74,148,148);ctx.beginPath();ctx.arc(b.x,b.y,3,0,Math.PI*2);ctx.fillStyle='#ffe6ad';ctx.fill();}}
    return c;
  }
  hill(ctx,h,p){
    ctx.save();const points=h.points;ctx.save();ctx.translate(8,12);this.polygon(ctx,points);ctx.fillStyle=h.rocky?'#48544225':'#4b62371a';ctx.fill();ctx.restore();this.polygon(ctx,points);ctx.fillStyle=h.rocky?'#c4c0a38c':p.patch+'45';ctx.fill();
    for(const factor of [.92,.74,.56,.36]){const ring=points.map(([x,y])=>[h.x+(x-h.x)*factor,h.y+(y-h.y)*factor]);this.polygon(ctx,ring);ctx.lineWidth=h.rocky?5:2;ctx.strokeStyle=h.rocky?'#80887560':'#8a986b34';ctx.stroke();ctx.translate(0,-.8);}
    // Avoid accumulated transforms affecting subsequent world geometry.
    ctx.restore();
  }
  field(ctx,f){ctx.save();ctx.translate(f.x,f.y);ctx.rotate(f.angle);ctx.beginPath();ctx.ellipse(0,0,f.rx,f.ry,0,0,Math.PI*2);ctx.fillStyle=['#bfb16c','#b8bd75','#c5a771','#c1c390'][f.crop];ctx.fill();ctx.strokeStyle='#8c95645e';ctx.lineWidth=6;ctx.stroke();ctx.clip();for(let y=-f.ry;y<f.ry;y+=17)this.line(ctx,[[-f.rx,y],[0,y+Math.sin(y*.02)*5],[f.rx,y]],f.crop===2?'#e0c17d88':'#e1d59a78',3);ctx.restore();}
  bridge(ctx,b){
    this.line(ctx,b.points,'#4a44365c',b.width+10);this.line(ctx,b.points,'#68543d',b.width);this.line(ctx,b.points,'#b89a69',b.width-10);
    const rails=[[],[]];for(let i=0;i<b.points.length;i++){const a=b.points[Math.max(0,i-1)],z=b.points[Math.min(b.points.length-1,i+1)],l=Math.hypot(z[0]-a[0],z[1]-a[1])||1,nx=-(z[1]-a[1])/l,ny=(z[0]-a[0])/l,p=b.points[i];
      rails[0].push([p[0]+nx*(b.width/2-2),p[1]+ny*(b.width/2-2)]);rails[1].push([p[0]-nx*(b.width/2-2),p[1]-ny*(b.width/2-2)]);
      this.line(ctx,[[p[0]+nx*(b.width/2-7),p[1]+ny*(b.width/2-7)],[p[0]-nx*(b.width/2-7),p[1]-ny*(b.width/2-7)]],'#79623f',1.5);
      if(i%5===0)for(const sign of [-1,1]){ctx.beginPath();ctx.arc(p[0]+sign*nx*b.width/2,p[1]+sign*ny*b.width/2,4,0,Math.PI*2);ctx.fillStyle='#d4b47c';ctx.fill();}
    }for(const rail of rails)this.line(ctx,rail,'#6a523b',4);
  }
  platform(ctx,p){
    ctx.save();ctx.translate(p.x,p.y);ctx.fillStyle='#c9c9b2';ctx.strokeStyle='#6e8777';ctx.lineWidth=3;ctx.beginPath();ctx.arc(0,0,p.r,0,Math.PI*2);ctx.fill();ctx.stroke();
    ctx.strokeStyle='#dbe1cc';ctx.lineWidth=1;ctx.beginPath();ctx.arc(0,0,p.r-7,0,Math.PI*2);ctx.stroke();
    ctx.fillStyle='#91b9b447';ctx.strokeStyle='#9cc8c1';ctx.lineWidth=5;ctx.beginPath();ctx.arc(0,0,p.r+4,0,Math.PI*2);ctx.stroke();
    for(let a=0;a<Math.PI*2;a+=Math.PI/6){ctx.strokeStyle='#4f746c';ctx.lineWidth=2;ctx.beginPath();ctx.moveTo(Math.cos(a)*(p.r-1),Math.sin(a)*(p.r-1));ctx.lineTo(Math.cos(a)*(p.r+7),Math.sin(a)*(p.r+7));ctx.stroke();}
    ctx.strokeStyle='#6b7967';ctx.lineWidth=2.5;ctx.beginPath();ctx.arc(0,-7,6,Math.PI,0);ctx.stroke();ctx.fillStyle='#6b7967';ctx.fillRect(-9,-7,18,15);ctx.fillStyle='#e4e3cf';ctx.beginPath();ctx.arc(0,-1,2,0,Math.PI*2);ctx.fill();ctx.restore();
  }

  landmark(ctx,l){
    ctx.save();ctx.translate(l.x,l.y);ctx.rotate(l.angle||0);
    ctx.fillStyle='#c6c29b70';ctx.beginPath();ctx.ellipse(0,0,155,115,0,0,Math.PI*2);ctx.fill();
    if(l.type===4){ // A tiny farmstead, drawn from reusable vector pieces.
      ctx.fillStyle='#6a664a40';ctx.fillRect(-60,-26,130,95);ctx.fillStyle='#dcc9a0';ctx.fillRect(-68,-36,124,80);ctx.fillStyle='#a56848';ctx.beginPath();ctx.moveTo(-78,-45);ctx.lineTo(56,-45);ctx.lineTo(75,-4);ctx.lineTo(-59,-4);ctx.closePath();ctx.fill();ctx.strokeStyle='#d59d69';ctx.lineWidth=3;ctx.beginPath();ctx.moveTo(-72,-23);ctx.lineTo(66,-23);ctx.stroke();ctx.fillStyle='#706a47';ctx.fillRect(-27,9,22,35);ctx.fillRect(17,10,20,18);ctx.fillStyle='#c5ae82';ctx.fillRect(-75,65,170,5);for(let x=-75;x<100;x+=25)ctx.fillRect(x,53,4,28);
    }else if(l.type===5){for(const [x,y] of [[-65,-20],[55,-5],[-5,55]]){ctx.fillStyle='#a7824f';ctx.beginPath();ctx.moveTo(x,y-38);ctx.lineTo(x+38,y+30);ctx.lineTo(x-38,y+30);ctx.closePath();ctx.fill();ctx.fillStyle='#5e6345';ctx.beginPath();ctx.moveTo(x,y-10);ctx.lineTo(x+16,y+30);ctx.lineTo(x-16,y+30);ctx.closePath();ctx.fill();}ctx.fillStyle='#8b7860';ctx.beginPath();ctx.arc(0,-40,13,0,Math.PI*2);ctx.fill();
    }else if(l.type===6){for(let i=0;i<9;i++){const a=i/9*Math.PI*2;this.sprite(ctx,13,Math.cos(a)*85,Math.sin(a)*65,68,a);}}
    else{for(const [x,y,width] of [[-92,-55,130],[-92,-55,22],[55,28,65]])for(let row=0;row<3;row++)for(let i=0;i<Math.ceil(width/22);i++){ctx.fillStyle=(i+row)%2?'#abae99':'#c2c3ac';ctx.fillRect(x+i*22+(row%2)*5,y+row*15,21,14);ctx.strokeStyle='#788370';ctx.lineWidth=1;ctx.strokeRect(x+i*22+(row%2)*5,y+row*15,21,14);}this.sprite(ctx,13,45,-42,65);this.sprite(ctx,15,12,66,42);}
    ctx.restore();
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
