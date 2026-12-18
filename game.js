import * as THREE from 'three';
const canvas=document.querySelector('#view');
let renderer,scene,camera,clock,player,water=100,rescued=0,extinguished=0,active=false,paused=false,elapsed=0;
const keys={},move={forward:false,back:false,left:false,right:false};
let fires=[],civilians=[],spraying=false,quality='High',missionDone=false;
const ui=id=>document.getElementById(id);
function toast(t){ui('toast').textContent=t;ui('toast').style.opacity=1;clearTimeout(toast.timer);toast.timer=setTimeout(()=>ui('toast').style.opacity=0,1600)}
function init(){
 renderer=new THREE.WebGLRenderer({canvas,antialias:true});renderer.setPixelRatio(Math.min(devicePixelRatio,2));renderer.setSize(innerWidth,innerHeight);renderer.shadowMap.enabled=true;renderer.shadowMap.type=THREE.PCFSoftShadowMap;renderer.toneMapping=THREE.ACESFilmicToneMapping;renderer.toneMappingExposure=1.15;
 scene=new THREE.Scene();scene.background=new THREE.Color('#65727b');scene.fog=new THREE.FogExp2('#7b8589',.014);
 camera=new THREE.PerspectiveCamera(62,innerWidth/innerHeight,.1,250);
 const hemi=new THREE.HemisphereLight(0xc7d9ed,0x33302a,2.0);scene.add(hemi);
 const sun=new THREE.DirectionalLight(0xffd2a0,3.2);sun.position.set(-25,38,18);sun.castShadow=true;sun.shadow.mapSize.set(2048,2048);sun.shadow.camera.left=-45;sun.shadow.camera.right=45;sun.shadow.camera.top=45;sun.shadow.camera.bottom=-45;scene.add(sun);
 buildWorld();makePlayer();resetMission();resize();window.addEventListener('resize',resize);clock=new THREE.Clock();renderer.setAnimationLoop(tick);
}
function mat(color,rough=.9){return new THREE.MeshStandardMaterial({color,roughness:rough})}
function box(x,y,z,sx,sy,sz,color){const m=new THREE.Mesh(new THREE.BoxGeometry(sx,sy,sz),mat(color));m.position.set(x,y,z);m.castShadow=true;m.receiveShadow=true;scene.add(m);return m}
function buildWorld(){
 const ground=new THREE.Mesh(new THREE.PlaneGeometry(150,150),mat('#444b4c'));ground.rotation.x=-Math.PI/2;ground.receiveShadow=true;scene.add(ground);
 // asphalt avenues
 const roadmat=mat('#252b30');let road=new THREE.Mesh(new THREE.PlaneGeometry(150,13),roadmat);road.rotation.x=-Math.PI/2;road.position.y=.015;scene.add(road);let cross=new THREE.Mesh(new THREE.PlaneGeometry(13,150),roadmat);cross.rotation.x=-Math.PI/2;cross.position.y=.02;scene.add(cross);
 for(let i=-65;i<=65;i+=8){box(i,.035,0,.12,.025,1.8,'#d0ad66');box(0,.04,i,1.8,.025,.12,'#d0ad66')}
 // city blocks and warehouse shells
 const blocks=[[-23,-23,15,18],[-2,-25,18,15],[25,-23,18,19],[-24,24,17,17],[22,25,19,18],[-4,44,22,13]];
 for(const [x,z,w,d] of blocks){let h=5+Math.random()*5;box(x,h/2,z,w,h,d,['#424b52','#53595c','#3a454c'][Math.floor(Math.random()*3)]);for(let xx=x-w/2+2;xx<x+w/2-1;xx+=4)for(let yy=2;yy<h-1;yy+=2.5){let win=box(xx,yy,z+d/2+.03,1.1,.9,.08,'#b58c58');win.material.emissive=new THREE.Color('#332315');}}
 // rubble, barriers, street lamps
 for(let i=0;i<34;i++){let x=(Math.random()-.5)*105,z=(Math.random()-.5)*105;if(Math.abs(x)<10||Math.abs(z)<10)continue;let r=.4+Math.random()*1.4;box(x,r/2,z,r,r,r,'#4b4b47')}
 for(let i=-3;i<=3;i++){let x=i*15;box(x,2.2,-9,.18,4.4,.18,'#20272b');box(x,4.45,-9,.8,.12,.8,'#e8b36b')}
 // distant skyline
 for(let i=0;i<28;i++){let x=(Math.random()-.5)*130,z=-65-Math.random()*20,h=8+Math.random()*20;box(x,h/2,z,5+Math.random()*8,h,5+Math.random()*8,'#59636a')}
}
function makePerson(color='#d7dedf'){const g=new THREE.Group();const torso=new THREE.Mesh(new THREE.CapsuleGeometry(.32,.65,4,8),mat(color));torso.position.y=1.05;torso.castShadow=true;g.add(torso);const head=new THREE.Mesh(new THREE.SphereGeometry(.23,12,10),mat('#d7aa86'));head.position.y=1.72;g.add(head);const legs=new THREE.Mesh(new THREE.BoxGeometry(.48,.65,.3),mat('#26313b'));legs.position.y=.42;g.add(legs);scene.add(g);return g}
function makePlayer(){player=makePerson('#c63c32');player.position.set(0,0,17);let tank=box(0,1.2,0,.48,.7,.35,'#c58b39');tank.position.set(0,1.2,.28);player.add(tank)}
function makeFire(x,z){const group=new THREE.Group();group.position.set(x,0,z);scene.add(group);const glow=new THREE.PointLight(0xff5b20,3,10);glow.position.y=1.2;group.add(glow);for(let i=0;i<5;i++){let flame=new THREE.Mesh(new THREE.ConeGeometry(.35+Math.random()*.25,1.5+Math.random(),8),new THREE.MeshBasicMaterial({color:i%2?'#ff6a22':'#ffc04a',transparent:true,opacity:.82}));flame.position.set((Math.random()-.5)*.7,.8+Math.random()*.4,(Math.random()-.5)*.7);group.add(flame)}return {group,glow,hp:100,baseY:0}}
function resetMission(){fires.forEach(f=>scene.remove(f.group));civilians.forEach(c=>scene.remove(c.mesh));fires=[makeFire(-18,-18),makeFire(18,-20),makeFire(27,18),makeFire(-22,29)];civilians=[{mesh:makePerson('#e0c08b'),done:false},{mesh:makePerson('#8ab2c8'),done:false},{mesh:makePerson('#d1a2a0'),done:false}];civilians[0].mesh.position.set(-5,0,-26);civilians[1].mesh.position.set(31,0,5);civilians[2].mesh.position.set(-32,0,25);water=100;rescued=0;extinguished=0;elapsed=0;missionDone=false;player.position.set(0,0,17);updateHUD()}
function resize(){if(!renderer)return;renderer.setSize(innerWidth,innerHeight);camera.aspect=innerWidth/innerHeight;camera.updateProjectionMatrix()}
function start(){resetMission();active=true;paused=false;ui('screen').classList.add('hidden');ui('hud').classList.remove('hidden');if(matchMedia('(pointer:coarse)').matches)ui('touchControls').classList.remove('hidden');toast('Crew deployed. Rescue civilians and contain every fire.')}
function showModal(title,body){ui('modalContent').innerHTML=`<h2>${title}</h2>${body}`;ui('modal').classList.remove('hidden')}
function stop(){active=false;ui('hud').classList.add('hidden');ui('touchControls').classList.add('hidden');ui('screen').classList.remove('hidden')}
function updateHUD(){ui('waterText').textContent=Math.round(water)+'%';ui('rescuedText').textContent=rescued+' / 3';ui('firesText').textContent=extinguished+' / 4';ui('progressBar').style.width=((rescued+extinguished)/7*100)+'%';ui('objectiveText').textContent=rescued<3?'Locate and escort civilians to safety':'Contain remaining fires'}
function nearestFire(){let best=null,d=8;for(const f of fires){if(f.hp<=0)continue;let n=f.group.position.distanceTo(player.position);if(n<d){d=n;best=f}}return best}
function interact(){for(const c of civilians){if(c.done)continue;if(c.mesh.position.distanceTo(player.position)<3.1){c.done=true;c.mesh.visible=false;rescued++;toast('Civilian rescued — good work');updateHUD();return}}toast('Move closer to a civilian to assist')}
function finish(){if(missionDone)return;missionDone=true;active=false;ui('hud').classList.add('hidden');ui('touchControls').classList.add('hidden');showModal('MISSION COMPLETE',`<p>Your crew secured the district. Civilians rescued: ${rescued}/3. Fires contained: ${extinguished}/4.</p><button class="action" id="again">DEPLOY AGAIN</button>`);ui('again').onclick=()=>{ui('modal').classList.add('hidden');start()}}
function tick(){let dt=Math.min(clock.getDelta(),.04);if(active&&!paused)update(dt);renderer.render(scene,camera)}
function update(dt){
 elapsed+=dt;let forward=(keys.KeyW||keys.ArrowUp||move.forward?1:0)-(keys.KeyS||keys.ArrowDown||move.back?1:0),side=(keys.KeyD||keys.ArrowRight||move.right?1:0)-(keys.KeyA||keys.ArrowLeft||move.left?1:0);
 const v=new THREE.Vector3(side,0,-forward);if(v.lengthSq()>0){v.normalize();player.position.addScaledVector(v,dt*7);player.rotation.y=Math.atan2(v.x,-v.z)}
 player.position.x=THREE.MathUtils.clamp(player.position.x,-62,62);player.position.z=THREE.MathUtils.clamp(player.position.z,-62,62);
 if(spraying&&water>0){let f=nearestFire();if(f){f.hp-=34*dt;water=Math.max(0,water-10*dt);if(f.hp<=0){f.group.visible=false;extinguished++;toast('Fire contained');updateHUD()}}else water=Math.max(0,water-1.5*dt)}
 else water=Math.min(100,water+3*dt);
 // civilians can be escorted by reaching them; auto rescue radius
 for(const c of civilians){if(!c.done&&c.mesh.position.distanceTo(player.position)<2.2){c.done=true;c.mesh.visible=false;rescued++;toast('Civilian rescued');updateHUD()}}
 const camOffset=new THREE.Vector3(0,7,11).applyAxisAngle(new THREE.Vector3(0,1,0),player.rotation.y);const desired=player.position.clone().add(camOffset);camera.position.lerp(desired,.09);camera.lookAt(player.position.clone().add(new THREE.Vector3(0,1.2,0)));
 fires.forEach(f=>{if(f.hp>0){f.group.children.forEach((o,i)=>{if(o.isMesh&&o.geometry.type==='ConeGeometry')o.scale.y=.85+Math.sin(elapsed*5+i)*.18});f.glow.intensity=2.3+Math.sin(elapsed*8)*.8}});
 updateHUD();if(rescued===3&&extinguished===4)finish();
}
document.addEventListener('keydown',e=>{keys[e.code]=true;if(e.code==='Space'){spraying=true;e.preventDefault()}if(e.code==='KeyE')interact();if(e.code==='Escape')pause()});
document.addEventListener('keyup',e=>{keys[e.code]=false;if(e.code==='Space')spraying=false});
function pause(){if(!active)return;paused=!paused;if(paused)showModal('PAUSED',`<p>Mission paused.</p><div class="setting"><span>Resume mission</span><button class="action" id="resume">RESUME</button></div><div class="setting"><span>Return to main menu</span><button class="action" id="quit">QUIT</button></div>`);else ui('modal').classList.add('hidden');if(ui('resume'))ui('resume').onclick=()=>{paused=false;ui('modal').classList.add('hidden')};if(ui('quit'))ui('quit').onclick=()=>{ui('modal').classList.add('hidden');paused=false;stop()}}
ui('playBtn').onclick=start;ui('pauseBtn').onclick=pause;
ui('briefBtn').onclick=()=>showModal('MISSION BRIEFING','<p>DISASTER ZONE 04 — A fire has spread through the industrial district. Find three civilians and contain four fire hotspots. Your water tank slowly refills when you are not spraying.</p><p><b>Controls:</b> WASD / arrows to move · E to assist · hold SPACE near a fire to spray.</p>');
ui('settingsBtn').onclick=()=>showModal('SETTINGS','<div class="setting"><span>Graphics quality</span><select id="quality"><option>High</option><option>Medium</option><option>Low</option></select></div><div class="setting"><span>Shadows</span><select id="shadows"><option>On</option><option>Off</option></select></div><p>Settings apply to this browser session.</p><button class="action" id="apply">APPLY</button>');
ui('closeModal').onclick=()=>ui('modal').classList.add('hidden');
ui('touchInteract').addEventListener('pointerdown',interact);ui('touchSpray').addEventListener('pointerdown',e=>{e.preventDefault();spraying=true});['pointerup','pointercancel','pointerleave'].forEach(ev=>ui('touchSpray').addEventListener(ev,()=>spraying=false));
document.querySelectorAll('[data-move]').forEach(b=>{let k=b.dataset.move;b.addEventListener('pointerdown',e=>{e.preventDefault();move[k]=true});['pointerup','pointercancel','pointerleave'].forEach(ev=>b.addEventListener(ev,()=>move[k]=false))});
document.addEventListener('click',e=>{if(e.target.id==='apply'){let q=ui('quality').value;renderer.setPixelRatio(Math.min(devicePixelRatio,q==='High'?2:q==='Medium'?1.5:1));renderer.shadowMap.enabled=ui('shadows').value==='On';ui('modal').classList.add('hidden');toast('Settings applied')}})
init();
