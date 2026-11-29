import {describeLevel,BIOMES,GENERATOR_VERSION,zoneAt} from './generator.js?v=0.14.0';
import {Camera} from './camera.js?v=0.14.0';
import {LandscapeRenderer} from './renderer.js?v=0.14.0';
import {readGoogleCredential,makeNonce,loadGoogleLibrary} from './auth.js?v=0.14.0';
import {loadLevel} from './level-loader.js?v=0.14.0';
import {DoubleTap} from './tap-zoom.js?v=0.14.0';
const $=id=>document.getElementById(id);
const APP_VERSION='0.14.0';
$('buildLabel').textContent=`Viewer v${APP_VERSION} · no gameplay`;
const camera=new Camera(), renderer=new LandscapeRenderer($('landscape'),camera);
let session=null,expiryTimer,nonce='',worker=null,requestId=0,busy=false,paused=false,world=null,frame=0,assetsPromise=null,night=false;
const pointers=new Map(),doubleTap=new DoubleTap();let pinch=null;
const clientId=String(window.TERRAFORM_CONFIG?.googleClientId||'').trim();
function setStatus(text){$('status').textContent=text;}
function showError(message){$('seedError').textContent=message;$('seedError').hidden=false;}
function clearError(){$('seedError').hidden=true;}
function controls(){const disabled=!world||world.empty||busy||paused;for(const id of ['zoomIn','zoomOut','detailView','fitHeight','pan','panLeft','panRight','panUp','panDown','theme'])$(id).disabled=disabled;$('walkabilityToggle').disabled=!world?.walkability||busy||paused;$('bridgeToggle').disabled=!world?.bridge||busy||paused;$('generate').disabled=busy;$('seed').disabled=busy;$('examples').disabled=busy;if(world&&!world.empty&&camera.bounds.bottom-camera.bounds.top>=camera.worldHeight-.01)$('panUp').disabled=$('panDown').disabled=true;}
function metrics(){
  if(!world||world.empty)return;
  const b=camera.bounds,zone=world.backdrop?null:zoneAt(world,camera.x,camera.y);
  $('regionIndex').textContent=world.backdrop?world.biome.toUpperCase():'LOCAL BIOME: '+BIOMES[zone.biome].name.toUpperCase();
  $('regionName').textContent=world.name;
  $('sourceLabel').textContent=world.sourceLabel;
  $('safeCount').textContent=`${world.safeCount} safe ${world.safeCount===1?'platform':'platforms'}`;
  $('buildLabel').textContent=`v${APP_VERSION} · Y ${Math.round(b.top).toLocaleString('en-GB')}–${Math.round(b.bottom).toLocaleString('en-GB')} / 3,000`;
  $('position').textContent=`${Math.round(b.left).toLocaleString('en-GB')}–${Math.round(b.right).toLocaleString('en-GB')} / 10,000`;
  $('panUp').disabled=$('panDown').disabled=!canInteract()||camera.bounds.bottom-camera.bounds.top>=camera.worldHeight-.01;
  $('zoomValue').textContent=`${Math.round(camera.scale/camera.minScale*100)}%`;
  $('pan').value=String(Math.round(camera.progress*1000));
  const c=$('landscape');c.dataset.left=String(b.left);c.dataset.right=String(b.right);c.dataset.scale=String(camera.scale);c.dataset.worldWidth='10000';c.dataset.top=String(b.top);c.dataset.bottom=String(b.bottom);c.dataset.worldHeight='3000';c.dataset.checksum=world.checksum;c.dataset.source=world.sourceType;c.dataset.palette=world.paletteVersion||'backdrop-scene-v1';c.dataset.assetVariants=String(new Set(world.objects.map(o=>o.assetId)).size);c.dataset.places=String(world.places.length);
}
setInterval(()=>{if((renderer.preview?.player || renderer.preview?.lights || (night && world?.effects?.length)) && session && !paused && !document.hidden)schedule();},50);
function draw(){
  frame=0;
  if(renderer.preview?.lights && performance.now()/1000-renderer.lightStarted>=world.roundEndLight.lastSeconds){
    renderer.preview.lights=false;
    document.querySelector('[data-preview="lights"]').setAttribute('aria-pressed','false');
    updateLocations();setStatus('Countdown finished. Select Lights & shadows to replay.');
  }
  if(paused||!session||!world)return;renderer.draw();metrics();}
function schedule(){if(!frame&&!paused)frame=requestAnimationFrame(draw);}
function resize(){if(!session)return;renderer.resize();schedule();}
function isMobile(){return /Android|iPhone|iPad|iPod|Mobile/i.test(navigator.userAgent)||(navigator.maxTouchPoints>1&&matchMedia('(pointer: coarse)').matches);}
function orientation(){
  paused=isMobile()&&innerHeight>=innerWidth;
  $('orientationPause').hidden=!paused;$('viewer').inert=paused;$('login').inert=paused;
  pointers.clear();pinch=null;doubleTap.reset();$('landscape').classList.remove('dragging');
  if(paused&&frame){cancelAnimationFrame(frame);frame=0;}
  controls();if(!paused)resize();
}
function ensureSession(){if(!session)return false;if(Date.now()>=session.expires){signOut('Your session expired. Sign in again to continue.');return false;}return true;}
function canInteract(){return ensureSession()&&!!world&&!world.empty&&!busy&&!paused;}
function assetLoad(){if(!assetsPromise)assetsPromise=renderer.loadAssets().catch(e=>{assetsPromise=null;throw e;});return assetsPromise;}
async function initializeGoogle(){
  $('retryGoogle').hidden=true;$('setup').hidden=true;$('googleButton').replaceChildren();
  if(!clientId.endsWith('.apps.googleusercontent.com')){
    $('signInState').hidden=true;$('setup').hidden=false;$('origin').textContent=location.origin;return;
  }
  $('signInState').hidden=false;$('signInState').textContent='Connecting to Google sign-in…';
  try {
    await loadGoogleLibrary();nonce=makeNonce();
    google.accounts.id.initialize({client_id:clientId,callback:credentialResponse,nonce,auto_select:false,cancel_on_tap_outside:true});
    google.accounts.id.renderButton($('googleButton'),{theme:'outline',size:'large',type:'standard',shape:'rectangular',text:'signin_with',width:Math.min(320,Math.max(200,$('googleButton').parentElement.clientWidth))});
    $('signInState').hidden=true;
  }catch(error){$('signInState').hidden=false;$('signInState').textContent=error.message;$('retryGoogle').hidden=false;}
}
async function credentialResponse(response){
  try {
    session=readGoogleCredential(response.credential,clientId,nonce);
    clearTimeout(expiryTimer);expiryTimer=setTimeout(()=>signOut('Your session expired. Sign in again to continue.'),Math.min(session.expires-Date.now(),2147483647));
    $('login').hidden=true;$('viewer').hidden=false;$('userName').textContent=session.name;
    $('userName').title=`Signed in as ${session.name}`;
    orientation();renderer.resize();camera.fit();controls();
    assetLoad().catch(error=>{if(session)showError(error.message);});
    $('seed').focus({preventScroll:true});
  }catch(error){session=null;$('signInState').hidden=false;$('signInState').textContent=error.message;}
}
function signOut(message){
  clearTimeout(expiryTimer);session=null;busy=false;world=null;requestId++;worker?.terminate();worker=null;renderer.setWorld(null);renderer.dispose();
  if(frame){cancelAnimationFrame(frame);frame=0;}
  pointers.clear();pinch=null;doubleTap.reset();night=false;renderer.setNight(false);document.body.classList.remove('night');
  resetSceneTools();$('viewer').hidden=true;$('login').hidden=false;$('generation').hidden=true;$('empty').hidden=false;$('worldBadge').hidden=true;$('helpTip').hidden=true;
  $('buildLabel').textContent=`Viewer v${APP_VERSION} · no gameplay`;$('theme').textContent='Night view';$('theme').setAttribute('aria-pressed','false');clearError();
  window.google?.accounts?.id.disableAutoSelect();
  initializeGoogle().then(()=>{if(message){$('signInState').hidden=false;$('signInState').textContent=message;}});
  orientation();
}
function progress(message,value){$('generationMessage').textContent=message;$('generationProgress').style.width=`${value*100}%`;}
function runWorker(seed,id){return new Promise((resolve,reject)=>{
  try{worker=new Worker(new URL('./worker.js?v=0.14.0',import.meta.url),{type:'module'});}catch{loadLevel(seed).then(resolve,reject);return;}
  worker.onmessage=e=>{if(id!==requestId)return;const data=e.data;if(data.type==='progress')progress(data.message,data.progress);if(data.type==='complete'){worker.terminate();worker=null;resolve(data.world);}if(data.type==='error'){worker.terminate();worker=null;reject(new Error(data.message));}};
  worker.onerror=()=>{worker?.terminate();worker=null;reject(new Error('The landscape worker could not start. Reload the page and check that all project files were uploaded.'));};
  worker.postMessage({id,seed});
});}
async function generate(event){
  event?.preventDefault();if(!ensureSession()||busy||paused)return;clearError();
  let descriptor;try{descriptor=describeLevel($('seed').value);}catch(error){showError(error.message);return;}
  pointers.clear();pinch=null;doubleTap.reset();
  const id=++requestId,start=performance.now();busy=true;controls();$('generation').hidden=false;progress('Loading the selected landscape…',.08);
  try {
    await assetLoad();if(id!==requestId)return;
    const next=await runWorker(descriptor.seed,id);if(id!==requestId||!session)return;
    const images=await renderer.loadSceneImages(next);if(id!==requestId||!session)return;
    world=next;$('seed').value=world.seed;renderer.setWorld(world,images);
    resetSceneTools();
    $('bridgeTools').hidden=!world.bridge;
    if(world.bridge){
      $('bridgeSelect').replaceChildren(...world.sceneBridges.map(b=>new Option(b.label,b.id)));
      showBridgeState();
    }
    $('empty').hidden=true;$('worldBadge').hidden=!!world.empty;$('helpTip').hidden=!!world.empty;
    $('walkabilityToggle').hidden=!world.walkability;
    if(world.walkability){renderer.setWalkabilityVisible(false);$('walkabilityToggle').setAttribute('aria-pressed','false');$('walkabilityToggle').textContent='Show walkability';}
    else{renderer.setWalkabilityVisible(false);$('walkabilityToggle').setAttribute('aria-pressed','false');$('walkabilityToggle').textContent='Walkability';}
    $('maskLegend').hidden=!world.bridge||!renderer.walkabilityVisible;
    if(world.empty){camera.fit();renderer.draw();$('generation').hidden=true;busy=false;controls();setStatus(`Level ${world.seed} is empty and reserved for a future backdrop.`);return;}
    const focus=(world.places||[]).filter(p=>world.objects.some(o=>o.placeId===p.id)).reduce((best,p)=>{
      const score=(p.importance||1)*10000-Math.hypot(p.x-5000,p.y-1500);
      return !best||score>best.score?{place:p,score}:best;
    },null)?.place||(world.backdrop?{x:5000,y:1500}:world.nodes[0]);
    if(world.cameraFocus){
      camera.fit();camera.zoom(2.3);[camera.x,camera.y]=world.cameraFocus;camera.clamp();
    }else{camera.x=focus.x;camera.y=focus.y;camera.fit();camera.zoom(2.3);}
    $('empty').hidden=true;$('worldBadge').hidden=false;$('helpTip').hidden=false;
    progress('Preparing the first view…',.95);
    await new Promise(resolve=>requestAnimationFrame(resolve));
    if(id!==requestId||!session)return;
    if(!paused){renderer.draw();metrics();}
    $('generation').hidden=true;busy=false;controls();
    setStatus(`Seed ${world.seed} · ${world.sourceLabel} · ${((performance.now()-start)/1000).toFixed(2)}s · ${world.backdrop?'placements and walkability loaded':'paths checked'}`);
    $('landscape').focus({preventScroll:true});
  }catch(error){if(id===requestId){$('generation').hidden=true;busy=false;controls();showError(error.message);setStatus(world?'Previous landscape retained.':'Choose a seed to try again.');}}
}
function move(fn){if(!canInteract())return;fn();schedule();}
$('seedForm').addEventListener('submit',generate);
$('examples').addEventListener('change',()=>{if($('examples').value!==''){$('seed').value=$('examples').value;generate();}});
$('signOut').addEventListener('click',()=>signOut());$('retryGoogle').addEventListener('click',initializeGoogle);
$('detailView').onclick=()=>move(()=>{camera.zoom(3*camera.minScale/camera.scale);});
$('zoomIn').onclick=()=>move(()=>camera.zoom(1.25));$('zoomOut').onclick=()=>move(()=>camera.zoom(.8));$('fitHeight').onclick=()=>move(()=>camera.fit());
$('panLeft').onclick=()=>move(()=>camera.pan(camera.width*.6));$('panRight').onclick=()=>move(()=>camera.pan(-camera.width*.6));
$('panUp').onclick=()=>move(()=>camera.pan(0,camera.height*.6));$('panDown').onclick=()=>move(()=>camera.pan(0,-camera.height*.6));
$('pan').addEventListener('input',()=>move(()=>camera.setProgress(Number($('pan').value)/1000)));
$('walkabilityToggle').onclick=()=>{if(!canInteract()||!world.walkability)return;const visible=$('walkabilityToggle').getAttribute('aria-pressed')!=='true';renderer.setWalkabilityVisible(visible);$('walkabilityToggle').setAttribute('aria-pressed',String(visible));$('walkabilityToggle').textContent=visible?'Hide walkability':'Show walkability';$('maskLegend').hidden=!visible||!world.bridge;schedule();};
const previewButtons=[...document.querySelectorAll('[data-preview]')];
function resetSceneTools(){
  $('sceneTools').hidden=!world?.playerPreview;
  for(const button of previewButtons)button.setAttribute('aria-pressed','false');
  $('inspectPoint').replaceChildren();$('inspectPoint').hidden=true;
}
function focusLocation(point){
  camera.x=point.x;camera.y=point.y;camera.clamp();
}
function locations(kind){
  if(kind==='bases')return world.startPositions;
  if(kind==='safe')return world.objects.filter(o=>o.kind==='safe-platform');
  if(kind==='player')return [world.objects.find(o=>o.kind==='cottage')];
  return world.objects.filter(o=>o.kind==='safe-platform');
}
function updateLocations(){
  const select=$('inspectPoint');select.replaceChildren(new Option('Go to location…',''));
  for(const button of previewButtons){
    const kind=button.dataset.preview;
    if(!renderer.preview[kind])continue;
    const group=document.createElement('optgroup');group.label=button.textContent;
    for(const p of locations(kind))group.append(new Option(p.label,[p.x,p.y].join(',')));
    select.append(group);
  }
  select.hidden=select.options.length<2;
}
for(const button of previewButtons)button.onclick=()=>move(()=>{
  const kind=button.dataset.preview,active=!renderer.preview[kind];
  renderer.preview[kind]=active;button.setAttribute('aria-pressed',String(active));
  updateLocations();
  if(active){
    if(kind==='player'){
      renderer.playerStarted=performance.now()/1000;
      camera.zoom(Math.min(camera.maxScale,Math.max(camera.minScale,Math.min(camera.width/1200,camera.height/900)))/camera.scale);
    }
    if(kind==='lights')renderer.lightStarted=performance.now()/1000;
    focusLocation(locations(kind)[0]);
  }
  if(kind==='lights' && active)setStatus('Final 10 seconds · both safe zones open and flicker.');
});
$('inspectPoint').onchange=()=>move(()=>{
  if(!$('inspectPoint').value)return;
  const [x,y]=$('inspectPoint').value.split(',').map(Number);focusLocation({x,y});
});
function showBridgeState(){
  const intact=renderer.bridgeStates[$('bridgeSelect').value]==='intact';
  $('bridgeToggle').textContent=intact?'Bridge: intact':'Bridge: broken';
  $('bridgeToggle').setAttribute('aria-pressed',String(intact));
  $('bridgeStatus').textContent=intact?'Deck connects the two banks.':'Crossing blocked.';
}
$('bridgeSelect').onchange=()=>move(()=>{
  const b=world.sceneBridges.find(b=>b.id===$('bridgeSelect').value);
  const [x,y,w,h]=b.worldRect;camera.x=x+w/2;camera.y=y+h/2;camera.clamp();showBridgeState();
});
$('bridgeToggle').onclick=()=>move(()=>{
  if(!world.bridge)return;
  const id=$('bridgeSelect').value;
  renderer.setBridgeState(id,renderer.bridgeStates[id]==='intact'?'broken':'intact');
  showBridgeState();
});
$('theme').onclick=()=>move(()=>{night=!night;renderer.setNight(night);document.body.classList.toggle('night',night);$('theme').textContent=night?'Day view':'Night view';$('theme').setAttribute('aria-pressed',String(night));});
const canvas=$('landscape');
const localX=x=>x-canvas.getBoundingClientRect().left;
const localY=y=>y-canvas.getBoundingClientRect().top;
function pinchState(){const p=[...pointers.values()];return p.length>=2?{distance:Math.max(1,Math.hypot(p[0].x-p[1].x,p[0].y-p[1].y)),center:(p[0].x+p[1].x)/2,centerY:(p[0].y+p[1].y)/2}:null;}
canvas.addEventListener('pointerdown',e=>{if(!canInteract()||e.button!==0)return;canvas.setPointerCapture(e.pointerId);doubleTap.down(e.pointerId,e.clientX,e.clientY,e.timeStamp,e.pointerType);pointers.set(e.pointerId,{x:e.clientX,y:e.clientY});pinch=pinchState();canvas.classList.add('dragging');});
canvas.addEventListener('pointermove',e=>{if(!pointers.has(e.pointerId)||!canInteract())return;doubleTap.move(e.pointerId,e.clientX,e.clientY);const previous=pointers.get(e.pointerId);pointers.set(e.pointerId,{x:e.clientX,y:e.clientY});if(pointers.size>=2){const next=pinchState();if(pinch){camera.pan(next.center-pinch.center,next.centerY-pinch.centerY);camera.zoom(next.distance/pinch.distance,localX(next.center),localY(next.centerY));}pinch=next;}else camera.pan(e.clientX-previous.x,e.clientY-previous.y);schedule();});
function endPointer(e){
  if(e.type==='pointerup'&&pointers.has(e.pointerId)){
    if(doubleTap.up(e.pointerId,e.clientX,e.clientY,e.timeStamp)&&canInteract()){camera.zoom(1.6,localX(e.clientX),localY(e.clientY));schedule();}
  }else doubleTap.cancel(e.pointerId);
  pointers.delete(e.pointerId);pinch=pinchState();if(!pointers.size)canvas.classList.remove('dragging');
}
for(const event of ['pointerup','pointercancel','lostpointercapture'])canvas.addEventListener(event,endPointer);
canvas.addEventListener('wheel',e=>{if(!canInteract())return;e.preventDefault();camera.zoom(Math.exp(-Math.max(-200,Math.min(200,e.deltaY))*.002),localX(e.clientX),localY(e.clientY));schedule();},{passive:false});
canvas.addEventListener('keydown',e=>{
  if(!canInteract())return;
  const action={ArrowUp:()=>camera.pan(0,80),ArrowDown:()=>camera.pan(0,-80),w:()=>camera.pan(0,80),s:()=>camera.pan(0,-80),ArrowLeft:()=>camera.pan(80),ArrowRight:()=>camera.pan(-80),a:()=>camera.pan(80),d:()=>camera.pan(-80),'+':()=>camera.zoom(1.2),'=':()=>camera.zoom(1.2),'-':()=>camera.zoom(1/1.2),'0':()=>camera.fit(),Home:()=>camera.setProgress(0),End:()=>camera.setProgress(1)}[e.key];
  if(action&&!e.ctrlKey&&!e.metaKey){e.preventDefault();action();schedule();}
});
window.addEventListener('resize',orientation);screen.orientation?.addEventListener('change',orientation);
window.addEventListener('blur',()=>{pointers.clear();pinch=null;doubleTap.reset();canvas.classList.remove('dragging');});
document.addEventListener('visibilitychange',()=>{if(document.hidden){if(frame)cancelAnimationFrame(frame);frame=0;pointers.clear();pinch=null;doubleTap.reset();}else if(ensureSession()){orientation();schedule();}});
window.addEventListener('pagehide',()=>{pointers.clear();pinch=null;doubleTap.reset();canvas.classList.remove('dragging');});
window.addEventListener('pageshow',()=>{doubleTap.reset();if(session)orientation();});
window.addEventListener('focus',()=>{if(session)ensureSession();});
new ResizeObserver(()=>{if(session&&!paused)resize();}).observe($('stage'));
initializeGoogle();orientation();controls();
// Versioned module/style URLs also work while an older service worker still controls this tab.
if('serviceWorker' in navigator&&['https:','http:'].includes(location.protocol)){
  let pendingWorker=null,applyingUpdate=false;
  navigator.serviceWorker.addEventListener('controllerchange',()=>{if(applyingUpdate)location.reload();});
  $('applyUpdate').onclick=()=>{if(!pendingWorker)return;applyingUpdate=true;$('applyUpdate').disabled=true;$('applyUpdate').textContent='Updating…';pendingWorker.postMessage({type:'ACTIVATE_UPDATE'});};
  navigator.serviceWorker.register(new URL('../sw.js?v=0.14.0',import.meta.url),{scope:new URL('../',import.meta.url).pathname,updateViaCache:'none'}).then(registration=>{
    const offer=()=>{if(registration.waiting){pendingWorker=registration.waiting;$('updateNotice').hidden=false;}};
    offer();registration.addEventListener('updatefound',()=>{const installing=registration.installing;installing?.addEventListener('statechange',()=>{if(installing.state==='installed'&&navigator.serviceWorker.controller)offer();});});
    registration.update().catch(()=>{});
  }).catch(()=>{/* Browser mode remains available if installation is unavailable. */});
}
