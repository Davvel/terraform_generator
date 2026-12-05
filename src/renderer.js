import {loadTileImages,paintTileWorld} from './tile-view.js?v=0.16.0';

export class LandscapeRenderer {
  constructor(canvas,camera){
    this.canvas=canvas;
    this.camera=camera;
    this.night=false;
    this.grid=false;
    this.selected=-1;
    this.walkabilityVisible=false;
  }
  async loadAssets(){return this.atlas??=await loadTileImages();}
  setWorld(world){
    this.world=world;
    this.selected=-1;
    this.grid=false;
    this.walkabilityVisible=false;
  }
  setWalkabilityVisible(value){this.walkabilityVisible=value;}
  setNight(value){this.night=value;}
  resize(){
    const stage=this.canvas.parentElement.getBoundingClientRect();
    const dpr=Math.min(window.devicePixelRatio||1,2);
    this.dpr=dpr;
    this.canvas.style.width=`${stage.width}px`;
    const rect=this.canvas.getBoundingClientRect();
    this.canvas.width=Math.round(rect.width*dpr);
    this.canvas.height=Math.round(rect.height*dpr);
    this.camera.resize(rect.width,rect.height);
  }
  draw(){
    if(!this.world)return;
    const ctx=this.canvas.getContext('2d'),cam=this.camera;
    ctx.setTransform(this.dpr,0,0,this.dpr,0,0);
    ctx.fillStyle=this.night?'#15242c':'#283628';
    ctx.fillRect(0,0,cam.width,cam.height);
    ctx.save();
    ctx.translate(cam.width/2,cam.height/2);
    ctx.scale(cam.scale,cam.scale);
    ctx.translate(-cam.x,-cam.y);
    paintTileWorld(ctx,cam,this.world,this.atlas,{
      grid:this.grid,night:this.night,walkability:this.walkabilityVisible,selected:this.selected
    });
    ctx.restore();
  }
}
