// Route only across selected bank pairs. Grid centres match navigation samples.
export function buildNetwork(w){
 const C=400,R=120,N=C*R,water=w.waterMask,land=new Uint8Array(N),group=new Int32Array(N),queue=new Int32Array(N);
 const pt=i=>[(i%C+.5)*25,(Math.floor(i/C)+.5)*25],cell=([x,y])=>Math.floor(y/25)*C+Math.floor(x/25);
 for(let y=1;y<R-1;y++)for(let x=1;x<C-1;x++){let i=y*C+x;land[i]=![i,i-1,i+1,i-C,i+C].some(j=>water[j]);}
 const dirs=[1,-1,C,-C];let count=0;
 for(let i=0;i<N;i++)if(land[i]&&!group[i]){group[i]=++count;queue[0]=i;let end=1;for(let h=0;h<end;h++)for(const d of dirs){let j=queue[h]+d;if(land[j]&&!group[j]){group[j]=count;queue[end++]=j;}}}
 const candidates=[];
 for(let i=0;i<N;i++)if(land[i])for(const d of [1,C,C+1,C-1]){
  if(land[i+d])continue;let j=i,wet=false;
  for(let k=1;k<145;k++){j+=d;let x=j%C;if(j<0||j>=N||x<1||x>=C-1)break;if(water[j])wet=true;
   if(!land[j])continue;if(wet&&group[i]!==group[j]&&land[i-d]&&land[j+d]){
    const a=i-d,b=j+d,[ax,ay]=pt(a),[bx,by]=pt(b);
    if(!w.platforms.some(p=>Math.min(Math.hypot(p.x-ax,p.y-ay),Math.hypot(p.x-bx,p.y-by))<140))candidates.push({a,b,len:Math.hypot(bx-ax,by-ay)});}
   break;}
 }
 const parent=Array.from({length:count+1},(_,i)=>i),root=i=>parent[i]===i?i:parent[i]=root(parent[i]),edges=[];
 for(const e of candidates.sort((a,b)=>a.len-b.len)){let a=root(group[e.a]),b=root(group[e.b]);if(a!==b){parent[a]=b;edges.push(e);}}
 const required=new Set(w.nodes.map(n=>group[cell([n.x,n.y])]));
 for(let changed=true;changed;){changed=false;let deg=new Map();for(const {a,b} of edges)for(const i of [a,b])deg.set(group[i],1+(deg.get(group[i])||0));for(let k=edges.length-1;k>=0;k--)if([edges[k].a,edges[k].b].some(i=>!required.has(group[i])&&deg.get(group[i])===1)){edges.splice(k,1);changed=true;}}
 const portals=new Map();
 for(const {a,b} of edges){const points=[pt(a),pt(b)],id=w.bridges.length,[x,y]=points[0],[u,v]=points[1];let wet=[];for(let t=0;t<=1;t+=.005){const p=[x+(u-x)*t,y+(v-y)*t];if(water[cell(p)])wet.push(p);}
 w.bridges.push({id,points,x:wet[wet.length>>1][0],y:wet[wet.length>>1][1],width:76,pathIds:[],waterSpan:[wet[0],wet.at(-1)],left:Math.min(x,u)-60,right:Math.max(x,u)+60,top:Math.min(y,v)-60,bottom:Math.max(y,v)+60});portals.set(a,[...(portals.get(a)||[]),[b,id]]);portals.set(b,[...(portals.get(b)||[]),[a,id]]);}
 const route=(a,b,id)=>{
 const start=cell([a.x,a.y]),goal=cell([b.x,b.y]),prev=new Int32Array(N).fill(-1),via=new Int32Array(N).fill(-1);prev[start]=start;queue[0]=start;let tail=1;
 for(let h=0;h<tail&&prev[goal]<0;h++){let i=queue[h];for(const d of dirs){let j=i+d;if(land[j]&&prev[j]<0){prev[j]=i;queue[tail++]=j;}}for(const [j,k] of portals.get(i)||[])if(prev[j]<0){prev[j]=i;via[j]=k;queue[tail++]=j;}}
 if(prev[goal]<0)throw Error('Cannot connect '+a.id+' to '+b.id);
 const seq=[];for(let i=goal;i!==start;i=prev[i])seq.push(i);seq.push(start);seq.reverse();
 const points=[[a.x,a.y]],bridgeIds=[];
 const clear=(p,q)=>{let n=Math.ceil(Math.hypot(q[0]-p[0],q[1]-p[1])/10);for(let t=0;t<=n;t++){let f=t/(n||1);if(!land[cell([p[0]+(q[0]-p[0])*f,p[1]+(q[1]-p[1])*f])])return false;}return true;};
 for(let i=0;i<seq.length;){points.push(pt(seq[i]));if(i+1===seq.length)break;if(via[seq[i+1]]>=0){let k=via[seq[++i]];bridgeIds.push(k);w.bridges[k].pathIds.push(id);continue;}
 let j=i+1;while(j+1<seq.length&&via[seq[j+1]]<0&&clear(pt(seq[i]),pt(seq[j+1])))j++;i=j;}
 points.push([b.x,b.y]);return {points,bridgeIds};};
 route.group=n=>group[cell([n.x,n.y])];return route;
}

// March the combined water mask, including dry islands. Closed contour loops
// share cell-edge vertices, so tributaries never leave internal shoreline seams.
export function shorelines(mask){
 const links=new Map(),xy=k=>[k%804*12.5-12.5,Math.floor(k/804)*12.5-12.5];
 const wet=(x,y)=>x>=0&&x<400&&y>=0&&y<120&&mask[y*400+x];
 for(let y=-1;y<120;y++)for(let x=-1;x<400;x++){
 const bits=[wet(x,y),wet(x+1,y),wet(x+1,y+1),wet(x,y+1)],k=(2*y+2)*804+2*x+2;
 const keys=[k+1,k+806,k+1609,k+804].filter((_,i)=>!!bits[i]!==!!bits[(i+1)%4]);
 for(let i=0;i<keys.length;i+=2){const a=keys[i],b=keys[i+1];for(const [u,v] of [[a,b],[b,a]]){if(!links.has(u))links.set(u,[]);links.get(u).push(v);}}
 }
 const loops=[];while(links.size){let k=links.keys().next().value,pts=[];while(links.has(k)){pts.push(xy(k));let next=links.get(k).find(n=>links.has(n));links.delete(k);k=next;}if(pts.length>2){for(let pass=0;pass<3;pass++){const old=pts;pts=old.map((p,i)=>{const a=old[(i+old.length-2)%old.length],b=old[(i+2)%old.length];return [(a[0]+2*p[0]+b[0])/4,(a[1]+2*p[1]+b[1])/4];});}loops.push(pts);}}
 return loops;
}
