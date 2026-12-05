export class Camera {
  constructor(worldWidth=10000,worldHeight=3000){this.worldWidth=worldWidth;this.worldHeight=worldHeight;this.width=1;this.height=1;this.x=worldWidth/2;this.y=worldHeight/2;this.scale=1;}
  setWorldSize(width,height,wholeBoard=false){
    this.worldWidth=width;this.worldHeight=height;this.wholeBoard=wholeBoard;
    this.x=width/2;this.y=height/2;this.resize(this.width,this.height);this.fit();
  }
  resize(width,height){const oldMin=this.minScale||height/this.worldHeight;const factor=this.scale/oldMin;this.width=Math.max(1,width);this.height=Math.max(1,height);this.minScale=this.wholeBoard?Math.min(this.height/this.worldHeight,this.width/this.worldWidth):Math.max(this.height/this.worldHeight,this.width/(this.worldWidth*.8));this.maxScale=Math.max(this.minScale*12,3);this.scale=Math.max(this.minScale,Math.min(this.maxScale,this.minScale*Math.max(1,factor)));this.clamp();}
  clamp(){for(const [axis,size,extent] of [['x',this.width,this.worldWidth],['y',this.height,this.worldHeight]]){const half=size/(2*this.scale);this[axis]=half>=extent/2?extent/2:Math.max(half,Math.min(extent-half,this[axis]));}}
  fit(){this.scale=this.minScale;this.y=this.worldHeight/2;this.clamp();}
  pan(pixelsX,pixelsY=0){this.x-=pixelsX/this.scale;this.y-=pixelsY/this.scale;this.clamp();}
  zoom(factor,screenX=this.width/2,screenY=this.height/2){const before=this.worldPoint(screenX,screenY);this.scale=Math.max(this.minScale,Math.min(this.maxScale,this.scale*factor));this.x=before.x-(screenX-this.width/2)/this.scale;this.y=before.y-(screenY-this.height/2)/this.scale;this.clamp();}
  setProgress(progress,axis='x'){const half=(axis==='x'?this.width:this.height)/(2*this.scale),extent=axis==='x'?this.worldWidth:this.worldHeight;this[axis]=half+Math.max(0,Math.min(1,progress))*Math.max(0,extent-half*2);this.clamp();}
  get progress(){return this.progressFor('x');}
  progressFor(axis){const half=(axis==='x'?this.width:this.height)/(2*this.scale),span=(axis==='x'?this.worldWidth:this.worldHeight)-2*half;return span>1e-8?(this[axis]-half)/span:0.5;}
  get bounds(){return{left:this.x-this.width/(2*this.scale),right:this.x+this.width/(2*this.scale),top:this.y-this.height/(2*this.scale),bottom:this.y+this.height/(2*this.scale)};}
  worldAt(screenX){return this.worldPoint(screenX,this.height/2).x;}
  worldPoint(screenX,screenY){return{x:this.x+(screenX-this.width/2)/this.scale,y:this.y+(screenY-this.height/2)/this.scale};}
}
