import {canTraverse, overlayPosition, pileArtwork} from './tile-world.js?v=0.16.0';

export async function loadTileImages() {
  const base=new URL('../assets/tiles/',import.meta.url);
  const response=await fetch(new URL('catalog.json?v=0.16.0',base));
  if(!response.ok)throw new Error('The tile catalogue could not load.');
  const {assets,tileSize}=await response.json();
  const image=new Image();
  image.src=new URL('atlas.webp?v=0.16.0',base).href;
  await image.decode();
  if (assets.length!==100 || image.naturalWidth!==tileSize*10 || image.naturalHeight!==tileSize*10)
    throw new Error('The tile catalogue and artwork do not match.');
  return {image,assets,frames:new Map(assets.map(asset=>[asset.id,asset.rect]))};
}

function paintSprite(ctx,atlas,id,x,y,size,rotation=0){
  const rect=atlas.frames.get(id);
  if(!rect)throw new Error('Missing tile artwork: '+id);
  if(!rotation){ctx.drawImage(atlas.image,...rect,x,y,size,size);return;}
  ctx.save();
  ctx.translate(x+size/2,y+size/2);
  ctx.rotate(rotation*Math.PI/180);
  ctx.drawImage(atlas.image,...rect,-size/2,-size/2,size,size);
  ctx.restore();
}

function paintOverlay(ctx,atlas,overlay,x,y,size) {
  const [u,v]=overlayPosition(overlay);
  const id=overlay.type==='dropped_berries'?pileArtwork(overlay.count):
    overlay.state==='filled'?'HOLE_FILLED':overlay.id;
  if(id)paintSprite(ctx,atlas,id,x+(u-.5)*size,y+(v-.5)*size,size,overlay.rotation);
}

export function paintTileWorld(ctx,camera,world,atlas,options){
  const {left,right,top,bottom}=camera.bounds, {size,rows,columns,cells}=world;
  const xStart=Math.max(0,Math.floor(left/size)), xEnd=Math.min(columns,Math.ceil(right/size));
  const yStart=Math.max(0,Math.floor(top/size)), yEnd=Math.min(rows,Math.ceil(bottom/size));
  for(let y=yStart;y<yEnd;y++) for(let x=xStart;x<xEnd;x++){
    const cell=cells[y*columns+x], px=x*size, py=y*size;
    paintSprite(ctx,atlas,cell.base.id,px,py,size,cell.base.rotation);
    for(const overlay of cell.overlays??[])paintOverlay(ctx,atlas,overlay,px,py,size);
    if(options.walkability&&!canTraverse(cell,true)){
      ctx.fillStyle=canTraverse(cell)?'#ffc84288':'#b626327a';
      ctx.fillRect(px,py,size,size);
    }
    if(cell.slot || options.grid){
      ctx.lineWidth=1/camera.scale;ctx.strokeStyle='#19251588';ctx.strokeRect(px,py,size,size);
      if(camera.scale*size>=30){
        const column=String.fromCharCode(65+x%26);
        const label=cell.slot??`${x>=26?String.fromCharCode(64+Math.floor(x/26)):''}${column}${y+1}`;
        ctx.font=`bold ${11/camera.scale}px system-ui`;
        ctx.fillStyle='#182a1c';ctx.fillRect(px,py,27/camera.scale,17/camera.scale);
        ctx.fillStyle='#fff8e4';ctx.fillText(label,px+4/camera.scale,py+12/camera.scale);
      }
    }
  }
  if(options.night){
    ctx.fillStyle='#14214a65';ctx.fillRect(0,0,world.width,world.height);
  }
  if(options.selected>=0 && world.sourceType==='catalogue'){
    ctx.lineWidth=3/camera.scale;ctx.strokeStyle='#fff0ac';
    ctx.strokeRect((options.selected%columns)*size,Math.floor(options.selected/columns)*size,size,size);
  }
}
