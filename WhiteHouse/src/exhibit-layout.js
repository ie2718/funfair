import { PI } from './geometry.js';
import { eastWing, westWing } from './layout.js';

// This is the layout of the invented exhibition inside the architectural model.
// The renderable walls, the door hinges, and the visitor share these dimensions.
const stateFloor=4.09, stateHeight=5.18;
function room(id,name,bounds,tone,suite='residence',floor=stateFloor,height=stateHeight) {
  const [left,right,back,front]=bounds;
  return {id,name,left,right,back,front,tone,suite,floor,height,x:(left+right)/2,z:(back+front)/2};
}
export const rooms=[
  room('foyer','迎宾厅',[-6.02,6.02,1,12.08],'ivory'),
  room('music','蓝色音乐厅',[-6.02,6.02,-12.08,1],'blue'),
  room('salon','赤绸会客厅',[-25.18,-6.02,1,12.08],'red'),
  room('library','绿绸阅览室',[6.02,25.18,1,12.08],'green'),
  room('dining','金色宴会厅',[-25.18,-6.02,-12.08,1],'gold'),
  room('gallery','风景画廊',[6.02,25.18,-12.08,1],'ivory'),
  room('east','花艺展厅',[-64.29,-52.15,-8.87,5.57],'green','east',1.36,3.17),
  room('west','工艺陈列厅',[53.42,68.48,-1.85,10.37],'blue','west',1.47,4.53),
  room('garden','花园小厅',[-5.50,5.50,-16.70,-12.78],'ivory','garden',.13,3.38)
];
export const roomById=Object.fromEntries(rooms.map(r=>[r.id,r]));
function portal(id,name,x,z,yaw,floor,width,height,suite='residence',outside=false) {
  return {id,name,x,z,yaw,floor,width,height,suite,outside};
}
export const portals=[
  portal('north','北门廊正门',0,12.53,0,4.065,2.025,2.78,'residence',true),
  portal('music','音乐厅门',0,1,0,stateFloor,2.45,3.15),
  portal('salon','会客厅门',-6.02,6.32,PI/2,stateFloor,2.18,3.00),
  portal('library','阅览室门',6.02,6.32,-PI/2,stateFloor,2.18,3.00),
  portal('dining','宴会厅门',-6.02,-5.23,PI/2,stateFloor,2.18,3.00),
  portal('gallery','画廊门',6.02,-5.23,-PI/2,stateFloor,2.18,3.00),
  portal('salon_dining','会客厅与宴会厅之间的门',-15.8,1,0,stateFloor,2.18,3.00),
  portal('library_gallery','阅览室与画廊之间的门',15.8,1,0,stateFloor,2.18,3.00),
  portal('east','花艺展厅正门',eastWing.x-eastWing.width/2+.16,eastWing.z,-PI/2,1.35,1.80,2.66,'east',true),
  portal('west','工艺陈列厅正门',westWing.x,westWing.z+westWing.depth/2-.16,0,1.46,1.87,3.29,'west',true),
  portal('garden','花园小厅正门',0,-16.62,PI,.13,1.53,2.62,'garden',true)
];
const side=(x,z,yaw,length)=>({x,z,yaw,length,dx:Math.cos(yaw),dz:-Math.sin(yaw)});
export function roomWalls(r) {
  return [
    side(r.x,r.front,PI,r.right-r.left),side(r.x,r.back,0,r.right-r.left),
    side(r.left,r.z,PI/2,r.front-r.back),side(r.right,r.z,-PI/2,r.front-r.back)
  ];
}
export function wallOpenings(r,s) {
  const holes=[];
  const along=(x,z)=>(x-s.x)*s.dx+(z-s.z)*s.dz;
  function add(center,width,low,height,type){
    if(Math.abs(center)+width/2<s.length/2+.015)holes.push({center,width,low,height,type});
  }
  for(const door of portals){
    if(door.suite!==r.suite)continue;
    const normal=(door.x-s.x)*-s.dz+(door.z-s.z)*s.dx;
    if(Math.abs(normal)<.82 && Math.abs(Math.cos(s.yaw-door.yaw))>.99)
      add(along(door.x,door.z),door.width+.04,0,door.height,'door');
  }
  function row(n,spacing,cx,cz,horizontal,w,base,height,skipMiddle){
    for(let i=0;i<n;i++){
      if(skipMiddle&&i===(n-1)/2)continue;
      const offset=(i-(n-1)/2)*spacing;
      add(along(cx+(horizontal?offset:0),cz+(horizontal?0:offset)),w,base-r.floor,height,'window');
    }
  }
  if(r.suite==='residence'){
    if(Math.abs(s.z)>12)row(11,51.6/11,0,s.z,true,1.67,4.72,3.16,s.z>0);
    if(Math.abs(s.x)>25)row(5,25.4/5,s.x,0,false,1.67,4.72,3.16,false);
  }else if(r.suite==='east'&&s.x===r.left){
    row(9,eastWing.depth/9,s.x,eastWing.z,false,1.21,1.78,2.25,true);
  }else if(r.suite==='west'&&s.z===r.front){
    row(9,westWing.width/9,westWing.x,s.z,true,1.11,1.61,3.19,true);
  }
  return holes.sort((a,b)=>a.center-b.center);
}
export function roomAt(x,z) {
  return rooms.find(r=>x>=r.left&&x<=r.right&&z>=r.back&&z<=r.front&&
    (r.suite!=='garden'||(x/6.05)**2+((z+12.7)/4.02)**2<=1));
}
export function entranceFor(view) {
  const id=({east:'east',west:'west',south:'garden',terrace:'garden'})[view]||'north';
  return portals.find(d=>d.id===id);
}
