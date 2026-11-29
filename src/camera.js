export class Camera {
  constructor(worldWidth=10000,worldHeight=1000){this.worldWidth=worldWidth;this.worldHeight=worldHeight;this.width=1;this.height=1;this.x=worldWidth/2;this.scale=1;}
  resize(width,height){const oldMin=this.minScale||height/this.worldHeight;const factor=this.scale/oldMin;this.width=Math.max(1,width);this.height=Math.max(1,height);this.minScale=Math.max(this.height/this.worldHeight,this.width/(this.worldWidth*.8));this.maxScale=Math.max(this.minScale*4,1.5);this.scale=Math.max(this.minScale,Math.min(this.maxScale,this.minScale*Math.max(1,factor)));this.clamp();}
  clamp(){const half=this.width/(2*this.scale);this.x=Math.max(half,Math.min(this.worldWidth-half,this.x));}
  fit(){this.scale=this.minScale;this.clamp();}
  pan(pixels){this.x-=pixels/this.scale;this.clamp();}
  zoom(factor,screenX=this.width/2){const before=this.x+(screenX-this.width/2)/this.scale;this.scale=Math.max(this.minScale,Math.min(this.maxScale,this.scale*factor));this.x=before-(screenX-this.width/2)/this.scale;this.clamp();}
  setProgress(progress){const half=this.width/(2*this.scale);this.x=half+Math.max(0,Math.min(1,progress))*(this.worldWidth-half*2);this.clamp();}
  get progress(){const half=this.width/(2*this.scale),span=this.worldWidth-2*half;return span>0?(this.x-half)/span:0;}
  get bounds(){return{left:this.x-this.width/(2*this.scale),right:this.x+this.width/(2*this.scale),top:this.worldHeight/2-this.height/(2*this.scale),bottom:this.worldHeight/2+this.height/(2*this.scale)};}
  worldAt(screenX){return this.x+(screenX-this.width/2)/this.scale;}
}
