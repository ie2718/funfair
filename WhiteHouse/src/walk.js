import * as T from 'three';
import { grade } from './gardens.js';
import { colonnade, eastWing, westWing, plinth } from './layout.js';
import { entranceFor, portals, roomAt, rooms, roomWalls, wallOpenings } from './exhibit-layout.js';
import { advanceDoors, distanceToSegment, doorSegments } from './doors.js';

const radius=.24,eye=1.63;
function barriers() {
  const segments=[];
  function line(ax,az,bx,bz){segments.push([ax,az,bx,bz]);}
  function split(side,gaps){
    let left=-side.length/2;
    const point=t=>[side.x+t*side.dx,side.z+t*side.dz];
    for(const {center,width} of gaps){
      line(...point(left),...point(center-width/2));left=center+width/2;
    }
    line(...point(left),...point(side.length/2));
  }
  for(const r of rooms){
    if(r.suite==='garden')continue;
    for(const side of roomWalls(r))split(side,wallOpenings(r,side).filter(g=>g.type==='door'));
  }
  function shell(x,z,w,d,suite){
    const r={x,z,left:x-w/2,right:x+w/2,back:z-d/2,front:z+d/2,suite,floor:0};
    for(const side of roomWalls(r))split(side,wallOpenings(r,side).filter(g=>g.type==='door'));
  }
  shell(0,0,51.6,25.4,'residence');
  for(const wing of [eastWing,westWing])shell(wing.x,wing.z,wing.width,wing.depth,wing===eastWing?'east':'west');
  const arc=t=>[6.15*Math.sin(t),-12.7-3.98*Math.cos(t)];
  const jamb=Math.asin(.775/6.15);
  for(const sign of [-1,1])for(let i=0;i<24;i++)
    line(...arc(sign*(jamb+(Math.PI/2-jamb)*i/24)),...arc(sign*(jamb+(Math.PI/2-jamb)*(i+1)/24)));
  for(const sign of [-1,1]){
    const a=sign*colonnade.start,b=sign*colonnade.end;
    line(a,colonnade.z+colonnade.depth/2,b,colonnade.z+colonnade.depth/2);
    if(sign<0)line(a,colonnade.z-colonnade.depth/2,b,colonnade.z-colonnade.depth/2);
  }
  // The stone piers leave the garden door approachable under the arcade.
  for(let i=0;i<7;i++){
    const a=-Math.PI/2+i*Math.PI/7,b=a+Math.PI/7;
    const p=[9.9*Math.sin(a),-12.7-7.86*Math.cos(a)],q=[9.9*Math.sin(b),-12.7-7.86*Math.cos(b)];
    const lerp=t=>p.map((n,j)=>n+(q[j]-n)*t);
    line(...p,...lerp(.155));line(...lerp(.845),...q);
  }
  return segments;
}
function floorHeight(x,z) {
  if(Math.abs(x)<25.8&&Math.abs(z)<12.70)return 4.09;
  if(Math.abs(x)<8.91&&z>=12.58&&z<=21.1){
    const steps=Math.abs(x)<7.03?T.MathUtils.clamp(1+Math.floor((15.97-z)/.35),0,8):0;
    return 2.70+steps*.168;
  }
  if(Math.abs(x)<6.15&&z<-12.70&&(x/6.15)**2+((z+12.7)/4.09)**2<1.02)return .13;
  if(Math.abs(x-eastWing.x)<=eastWing.width/2&&Math.abs(z-eastWing.z)<eastWing.depth/2)return 1.36;
  if(x<eastWing.x-eastWing.width/2&&x>eastWing.x-eastWing.width/2-3.62&&Math.abs(z-eastWing.z)<12.53)return 1.29;
  if(Math.abs(x-westWing.x)<=westWing.width/2&&Math.abs(z-westWing.z)<westWing.depth/2)return 1.47;
  if(Math.abs(x-westWing.x)<5.54&&z>10.68&&z<14.40)return 1.47;
  if(x>colonnade.start&&x<colonnade.end&&Math.abs(z-colonnade.z)<colonnade.depth/2+.05)return 1.51;
  return grade(x,z);
}
function fixedLandscape() {
  const circles=[[0,26.55,3.34]];
  for(const x of [-7.91,-2.69,2.69,7.91])circles.push([x,20.29,.78]);
  for(const x of [-7.91,7.91])for(const z of [14.13,17.32])circles.push([x,z,.78]);
  for(const x of [-4.70,-1.56,1.56,4.70])circles.push([westWing.x+x,13.98,.35]);
  for(let i=0;i<7;i++)circles.push([-67.90,eastWing.z-12.05+i*24.1/6,.41]);
  for(let i=0;i<10;i++)circles.push([colonnade.start+.28+(colonnade.end-colonnade.start-.56)*i/9,-4.565,.29]);
  return circles;
}
function labelOutside(x,z){
  if(Math.abs(x)<10&&z>12&&z<22)return '北门廊';
  if(Math.abs(x)<11&&z<-12&&z>-22)return '南侧拱廊';
  if(Math.abs(x-eastWing.x)<15&&Math.abs(z-eastWing.z)<15)return '东翼柱廊';
  if(Math.abs(x-westWing.x)<13&&z>10&&z<15)return '西翼门廊';
  return '庭园';
}

export function createWalk({camera,canvas,stage,notes,doors,interiors,roomGroups,onMode}) {
  const el=id=>document.getElementById(id);
  const startButton=el('walk'),hud=el('walk-hud'),action=el('door-action'),roomTitle=el('room-title');
  const pad=el('walk-stick'),thumb=pad.firstElementChild;
  const segments=barriers(),circles=fixedLandscape();
  const blocks=interiors.obstacles.map(o=>({...o,c:Math.cos(o.angle),s:Math.sin(o.angle)}));
  const keys=new Set(),stick=new T.Vector2(),ray=new T.Raycaster();
  const neighbours=doors.map(d=>{
    const dx=Math.sin(d.yaw)*1.10,dz=Math.cos(d.yaw)*1.10;
    return [roomAt(d.x+dx,d.z+dz)?.id,roomAt(d.x-dx,d.z-dz)?.id].filter(Boolean);
  });
  let active=false,yaw=0,pitch=0,drag=null,stickId=null,selected=null;
  let returnView='north',currentRoom=null,groupKey='',actionKey='',needsFrame=false;
  const visitor=camera.position;
  function resetInput(){keys.clear();drag=null;stickId=null;stick.set(0,0);thumb.style.transform='';}
  function orient(){camera.rotation.order='YXZ';camera.rotation.set(pitch,yaw,0,'YXZ');}
  function setRooms(room){
    const show=new Set();
    if(room)show.add(room.id);
    for(let i=0;i<doors.length;i++){
      const d=doors[i];
      if(d.outside&&((active&&Math.hypot(visitor.x-d.x,visitor.z-d.z)<18)||(!active&&d.progress>0)))neighbours[i].forEach(id=>show.add(id));
    }
    if(show.size){
      for(let pass=0;pass<rooms.length;pass++){
        const before=show.size;
        for(let i=0;i<doors.length;i++){
          if(doors[i].progress===0&&doors[i].target===0)continue;
          const adjacent=neighbours[i];
          if(adjacent.some(id=>show.has(id)))adjacent.forEach(id=>show.add(id));
        }
        if(show.size===before)break;
      }
    }
    const key=[...show].sort().join('|');
    if(groupKey===key)return;
    groupKey=key;
    for(const [id,group] of roomGroups)group.visible=show.has(id);
  }
  function nearest(){
    let best=null,score=Infinity;
    for(const d of doors){
      if(Math.abs(visitor.y-eye-d.floor)>1.55)continue;
      const dx=d.x-visitor.x,dz=d.z-visitor.z,dist=Math.hypot(dx,dz);
      if(dist>3.42)continue;
      const dot=(-Math.sin(yaw)*dx-Math.cos(yaw)*dz)/(dist||1);
      if(dist>.60&&dot<.42)continue;
      const value=dist+(1-dot)*1.4;
      if(value<score){best=d;score=value;}
    }
    return best;
  }
  function refresh(){
    currentRoom=roomAt(visitor.x,visitor.z)||null;
    const name=currentRoom?.name||labelOutside(visitor.x,visitor.z);
    if(roomTitle.textContent!==name)roomTitle.textContent=name;
    const roomId=currentRoom?.id||'outside';
    if(stage.dataset.room!==roomId)stage.dataset.room=roomId;
    selected=nearest();
    const key=selected?selected.id+selected.target:'';
    if(key!==actionKey){
      actionKey=key;action.hidden=!selected;
      if(selected){
        const text=selected.target?'关门':'开门';
        el('door-verb').textContent=text;el('door-name').textContent=selected.name;
        action.setAttribute('aria-label',text+'，'+selected.name);
      }
    }
    setRooms(currentRoom);
  }
  function toggle(d=selected){
    if(!d)return;
    if(d.progress===0&&d.target===0){
      const side=(visitor.x-d.x)*Math.sin(d.yaw)+(visitor.z-d.z)*Math.cos(d.yaw);
      d.swingSide=side<0?-1:1;
    }
    d.target=1-d.target;needsFrame=true;refresh();
  }
  function blocked(x,z) {
    if(Math.abs(x)>plinth.width/2-1.9||Math.abs(z)>plinth.depth/2-1.9)return true;
    for(const s of segments){
      if(x<Math.min(s[0],s[2])-radius||x>Math.max(s[0],s[2])+radius||
         z<Math.min(s[1],s[3])-radius||z>Math.max(s[1],s[3])+radius)continue;
      if(distanceToSegment(x,z,s)<radius)return true;
    }
    for(const d of doors){
      if(Math.abs(x-d.x)>2||Math.abs(z-d.z)>2)continue;
      if(doorSegments(d).some(s=>distanceToSegment(x,z,s)<radius+.042))return true;
    }
    for(const o of blocks){
      const dx=x-o.x,dz=z-o.z;
      if(Math.abs(dx)>5||Math.abs(dz)>5)continue;
      const u=Math.max(0,Math.abs(dx*o.c-dz*o.s)-o.width/2);
      const v=Math.max(0,Math.abs(dx*o.s+dz*o.c)-o.depth/2);
      if(u*u+v*v<radius*radius)return true;
    }
    return circles.some(([cx,cz,r])=>(x-cx)**2+(z-cz)**2<(r+radius)**2);
  }
  function enter(view='north'){
    if(active)return;
    returnView=view||'north';
    const door=entranceFor(view),distance=door.id==='east'?2.10:door.id==='garden'?2.48:door.id==='north'?3.18:2.85;
    active=true;resetInput();yaw=door.yaw;pitch=door.id==='north'?.145:.045;
    const x=door.x+Math.sin(yaw)*distance,z=door.z+Math.cos(yaw)*distance;
    onMode(true,view);
    visitor.set(x,floorHeight(x,z)+eye,z);orient();
    hud.hidden=false;stage.dataset.walk='true';startButton.setAttribute('aria-pressed','true');
    startButton.querySelector('span').textContent='退出漫游';
    canvas.setAttribute('aria-label','步行漫游。W A S D 移动，左右方向键转身，E 开关门，Esc 返回外观。');
    needsFrame=true;actionKey='!';refresh();canvas.focus({preventScroll:true});
  }
  const orbitLabel=canvas.getAttribute('aria-label');
  function exit(){
    if(!active)return;
    active=false;resetInput();hud.hidden=true;action.hidden=true;currentRoom=null;selected=null;
    delete stage.dataset.walk;delete stage.dataset.room;
    startButton.setAttribute('aria-pressed','false');startButton.querySelector('span').textContent='步行漫游';
    canvas.setAttribute('aria-label',orbitLabel);setRooms(null);
    onMode(false,returnView);startButton.focus({preventScroll:true});
  }
  startButton.addEventListener('click',()=>active?exit():enter(stage.dataset.view));
  action.addEventListener('click',()=>{toggle();canvas.focus({preventScroll:true});});
  const movement=new Set(['KeyW','KeyA','KeyS','KeyD','ArrowUp','ArrowDown','ArrowLeft','ArrowRight','ShiftLeft','ShiftRight']);
  window.addEventListener('keydown',e=>{
    if(!active||notes.open||e.ctrlKey||e.metaKey||e.altKey)return;
    if(e.code==='Escape'){e.preventDefault();exit();return;}
    if(e.code==='KeyE'){e.preventDefault();if(!e.repeat)toggle();return;}
    if(movement.has(e.code)){e.preventDefault();keys.add(e.code);}
  });
  window.addEventListener('keyup',e=>keys.delete(e.code));
  window.addEventListener('blur',resetInput);
  document.addEventListener('visibilitychange',resetInput);
  canvas.addEventListener('pointerdown',e=>{
    if(!active||drag||e.button!==0)return;
    drag={id:e.pointerId,x:e.clientX,y:e.clientY,travel:0};canvas.setPointerCapture(e.pointerId);
  });
  canvas.addEventListener('pointermove',e=>{
    if(!active||drag?.id!==e.pointerId)return;
    const dx=e.clientX-drag.x,dy=e.clientY-drag.y;drag.x=e.clientX;drag.y=e.clientY;drag.travel+=Math.abs(dx)+Math.abs(dy);
    const sensitivity=e.pointerType==='touch'?.0050:.0040;
    yaw-=dx*sensitivity;pitch=T.MathUtils.clamp(pitch-dy*sensitivity,-1.23,1.23);
    orient();refresh();needsFrame=true;
  });
  canvas.addEventListener('pointerup',e=>{
    if(drag?.id!==e.pointerId)return;
    if(drag.travel<7){
      const rect=canvas.getBoundingClientRect();
      const xy=new T.Vector2(2*(e.clientX-rect.left)/rect.width-1,1-2*(e.clientY-rect.top)/rect.height);
      camera.updateMatrixWorld();ray.setFromCamera(xy,camera);ray.far=3.9;
      const near=doors.filter(d=>Math.hypot(d.x-visitor.x,d.z-visitor.z)<3.7);
      const hit=ray.intersectObjects(near.map(d=>d.assembly),true)[0];
      if(hit){
        let obj=hit.object;while(obj&&!near.some(d=>d.assembly===obj))obj=obj.parent;
        if(obj)toggle(near.find(d=>d.assembly===obj));
      }
    }
    drag=null;
  });
  canvas.addEventListener('lostpointercapture',e=>{if(drag?.id===e.pointerId)drag=null;});
  function stickMove(e){
    if(stickId!==e.pointerId)return;
    const rect=pad.getBoundingClientRect(),limit=rect.width*.34;
    stick.set((e.clientX-rect.left-rect.width/2)/limit,(e.clientY-rect.top-rect.height/2)/limit).clampLength(0,1);
    thumb.style.transform='translate('+stick.x*limit+'px,'+stick.y*limit+'px)';
  }
  pad.addEventListener('pointerdown',e=>{if(stickId!==null)return;stickId=e.pointerId;pad.setPointerCapture(e.pointerId);stickMove(e);});
  pad.addEventListener('pointermove',stickMove);
  pad.addEventListener('lostpointercapture',()=>{stickId=null;stick.set(0,0);thumb.style.transform='';});
  function update(dt){
    let change=needsFrame;needsFrame=false;
    if(active&&notes.open){resetInput();return change;}
    const changedDoor=advanceDoors(doors,dt,active?visitor:null);
    if(!active){if(changedDoor)setRooms(null);return changedDoor;}
    const has=(...codes)=>codes.some(k=>keys.has(k))?1:0;
    const turn=has('ArrowLeft')-has('ArrowRight');
    if(turn){yaw+=turn*dt*1.65;orient();change=true;}
    const forward=has('KeyW','ArrowUp')-has('KeyS','ArrowDown')-stick.y;
    const across=has('KeyD')-has('KeyA')+stick.x;
    const len=Math.hypot(forward,across);
    if(len>.025){
      const speed=(has('ShiftLeft','ShiftRight')?4.6:2.65)*dt/Math.max(1,len);
      const dx=(Math.cos(yaw)*across-Math.sin(yaw)*forward)*speed;
      const dz=(-Math.sin(yaw)*across-Math.cos(yaw)*forward)*speed;
      const steps=Math.max(1,Math.ceil(Math.hypot(dx,dz)/.10));
      for(let i=0;i<steps;i++){
        if(!blocked(visitor.x+dx/steps,visitor.z))visitor.x+=dx/steps;
        if(!blocked(visitor.x,visitor.z+dz/steps))visitor.z+=dz/steps;
      }
      change=true;
    }
    const targetY=floorHeight(visitor.x,visitor.z)+eye;
    if(Math.abs(visitor.y-targetY)>.002){visitor.y=T.MathUtils.lerp(visitor.y,targetY,1-Math.exp(-dt*17));change=true;}
    if(change||changedDoor)refresh();
    return change||changedDoor;
  }
  for(const group of roomGroups.values())group.visible=false;
  return {enter,exit,update,get active(){return active;},get room(){return currentRoom;}};
}
