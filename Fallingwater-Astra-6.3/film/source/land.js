import {T,V,C,r,pick,pi,TAU,sin,cos,clamp,land,forest,batch,mat,rough,rod,group} from './core.js'
export const bank=mat('Shale and moss',{map:rough,side:T.DoubleSide,bumpMap:rough,bumpScale:.095}),bark=mat('Bark',{map:rough}),leaves=mat('Understory',{side:T.DoubleSide})
export const high=-3.05,low=-8.06
export function stream(u,v,y){
 let t=clamp((-u-1)/10),a=.64-.64*t
 return V(-2.7-u*cos(a)+v*sin(a),y,5.9+u*sin(a)+v*cos(a)-t*1.26)
}
function coords(x,z){let u=-(x+2.7)*.802+(z-5.9)*.597,v=(x+2.7)*.597+(z-5.9)*.802
 if(u<0){let t=clamp((-u-1)/10);v=v*(1-t)+(z-4.64)*t}
 return [u,v]}
function ground(x,z){
 if(x>3&&x<16.3&&z>-5.27&&z<.21)return -3.7
 if(x>3&&x<16.3&&z>-12.3&&z<=-5.27)return .12
 if(x>3&&x<16.3&&z>-15&&z<=-12.3)return 3.3
 if(x< -8.6&&x>-17.6&&z>-12.2&&z<-5.73)return 1.57
 let [u,v]=coords(x,z),bottom=u<-.5?-3.6:u<10?-8.56:-10.3
 const width=(u>0?5.6:4.9)+.65*sin(u*.65)
 let shoulder=clamp((Math.abs(v)-width)/4.85), noise=sin(x*.76+z*.19)*.62+.54*cos(z*1.28)+sin(z*.38+x*.39)*.41
 let level= z<0?Math.min(12,-2.5-z*.41):-.95
 if(x<-5)level+=clamp((-5-x)*.29)*2.5
 if(z>6)level-=Math.min(7,(z-6)*.39)
 if(u>0&&v<0)level-=clamp(u/14)*2
 if(x>-9.4&&x<16&&z>-10.5&&z<3)level=Math.min(level,z< -5?-.4:-1.68)
 if(x>16&&z<-3)level+=2
 if(z<-12)level+=clamp((-z-12)/6)*2
 return bottom+shoulder*(level-bottom+noise)
}
const shale=[0x736658,0x807262,0x685b4e,0x554f46,0x887c66,0x564f44,0x887464]
function rock(x,y,z,w,h,d,moss=.35,wet=0){
 const b=batch(land,bank),a=r(-.55,.55),n=12,tilt=r(-.23,.23),base=C(pick(shale)).multiplyScalar(wet?.49:1),green=C(pick([0x65672f,0x5c652c,0x79803c,0x464f23]))
 let pts=Array.from({length:n},(_,i)=>{let t=TAU*(i+r(-.23,.23))/n;return [Math.sign(cos(t))*Math.pow(Math.abs(cos(t)),.56)*r(.8,1.1)*w,Math.sign(sin(t))*Math.pow(Math.abs(sin(t)),.56)*r(.8,1.1)*d]})
 let top=V(x,y+h,z),prev
 for(let j=0;j<4;j++){
 let ring=pts.map(([u,v])=>{let k=[.79,1,.97,.76][j]*r(.89,1.1)
 return V(x+(cos(a)*u+sin(a)*v)*k,y+h*([-.85,-.24,.57,.9][j]+r(-.115,.115))+tilt*u*.26,z+(cos(a)*v-sin(a)*u)*k)})
 for(let i=0;i<n;i++){let l=(i+1)%n
 if(j)b.quad(prev[l],prev[i],ring[i],ring[l],base.clone().lerp(green,j===3?moss*r(.1,.89):0).multiplyScalar(r(.76,1.23)),j===1?.48:.84)
 if(j===3)b.quad(ring[l],ring[i],top,top,base.clone().lerp(green,moss),.85)}
 prev=ring
 }}
function herb(p,s){
 const b=batch(forest,leaves),col=C(pick([0x728738,0x526733,0x4d7335,0x859446,0x688132,0x355c30]))
 if(Math.abs(coords(p.x,p.z)[1])<5.6||p.x>-9&&p.x<16&&p.z>-10&&p.z<2)return
 for(let i=0;i<11;i++){
 let a=r(0,TAU),w=V(cos(a),0,sin(a)).multiplyScalar(s*r(.25,.77)),h=s*r(.29,.9),t=V(-sin(a),.22,cos(a)).multiplyScalar(s*r(.05,.14))
 let q=p.clone().addScaledVector(w,.5);q.y+=h*.88
 let end=p.clone().add(w);end.y+=h*r(.46,1.09)
 let l=q.clone().sub(t),k=q.clone().add(t)
 if(i<6&&p.length()<17){
 let mid=p.clone().addScaledVector(w,.53).add(V(0,h*.7,0))
 for(let j=0;j<7;j++){
 let a=(j+1)/8,frond=p.clone().lerp(mid,2*a*(1-a)).lerp(end,a*a)
 frond.y+=h*.32*Math.sin(a*pi)
 let S=t.clone().multiplyScalar((1-a*.74)*1.26)
 for(let sign of [-1,1]){
 let tip=frond.clone().addScaledVector(S,sign).addScaledVector(w,.15),left=frond.clone().addScaledVector(w,.09)
 b.quad(frond,frond.clone().lerp(tip,.6).addScaledVector(w,-.019),tip,left,col,.53)
 }}
 }else{b.quad(p,l,end,q,col,.49);b.quad(p,q,end,k,col.clone().multiplyScalar(1.23),.5)}
 }}
export function terrain(){
 let b=batch(land,bank),N=116,rows=[]
 for(let j=0;j<=N;j++){
 const row=[]
 for(let i=0;i<=N;i++){
 let x=(i-N/2)*.82,z=(j-N/2)*.82
 row.push(V(x,ground(x,z)-.16,z))
 if(j&&i){
 let c=C(pick([0x514c29,0x514429,0x5b522c,0x49502b,0x535229])).multiplyScalar(r(.82,1.12))
 b.quad(rows[j-1][i],rows[j-1][i-1],row[i-1],row[i],c)
 }}
 rows.push(row)}
 // Drive from the bridge to the covered loggia and natural stone abutment
 b.quad(V(15.73,-.08,-1),V(26,-.08,-1),V(26,-.08,-6.58),V(15.73,-.08,-6.58),0xb6a58a)
 b.quad(V(6.04,.014,-5.61),V(16.18,.014,-5.61),V(16.18,.014,-11.88),V(6.04,.014,-11.88),0xb6a58a)
 b.quad(V(15.41,.015,-3.04),V(17.3,.015,-3.04),V(17.3,.015,-8.72),V(15.41,.015,-8.72),0xb6a58a)
 for(let j=0;j<11;j++)for(let x=4.5;x<18;x+=2.6)rock(x,j*.389,-12.63+(x-5)*.243,2.12,.38,.93,.17)
 // Stepped cliff, with a dark recess beneath the projecting rock shelf
 for(let v=-5.75;v<=5.9;v+=1.15){
 for(let h=0;h<5;h++){
 let p=stream(-.95+(h===4?-.05:-.55)+r(-.13,.13),v,-7.45+h*.91)
 rock(p.x,p.y,p.z,1.03,.65,1.07,.04,1)}
 }
 for(let i=0;i<550;i++){
 let u=r(-19,28),v=pick([-1,1])*r(4.6,9.6),p=stream(u,v,0)
 p.y=ground(p.x,p.z)
 if(p.z<2.8&&p.x>-8&&p.x<16)continue
 if(Math.abs(u)<1.9&&Math.abs(v)<6.5)continue
 let s=r(.28,1.37)
 rock(p.x,p.y,p.z,s,s*r(.24,.71),s*r(.61,1.13),r(.1,.85),Math.abs(v)<5.5)
 if(r()<.38)herb(p.clone().add(V(0,s*.32,0)),r(.53,1.25))
 }
 for(let i=0;i<157;i++){
 let u=r(.2,25),v=r(-5.9,5.9),s=r(.11,.87),p=stream(u,v,(u>10?-9.58:low)-s*r(.13,.78))
 if(Math.abs(v)<3.6&&r()<.77)continue
 rock(p.x,p.y,p.z,s,s*.65,s*.72,.1,1)}
 // Local sandstone ledges break the fall into separate ribbons
 for(let j=0;j<8;j++)rock(-6.86+r(-.32,.12),-7.57+j*.55,1.32+r(-.37,.3),2.31,.55,2.37,.19,j<5)
 for(let [v,depth,w,h] of [[-4.44,.38,1.12,.19],[-3.2,.18,.84,.02],[-.79,-.08,.38,.04],[2.67,.07,.35,.07],[4.21,.21,1,.24],[5.36,.32,1.52,.53],[6.4,-.06,1.52,.48]]){
 let p=stream(depth,v,high-.29+h)
 rock(p.x,p.y,p.z,w,.42,w*.82,.18,1)
 rock(p.x+.09,p.y-.5,p.z,w*1.08,.48,w*.94,.05,1)
 }
 for(let i=0;i<240;i++){
 const p=stream(r(-18,-1.8),r(2.8,5.08),high-r(.07,.28)),s=r(.083,.425)
 rock(p.x,p.y,p.z,s,s*.56,s*.64,.05,1)
 }
 // Shadows and quartz shelves below the west pier
 for(let i=0;i<11;i++){
 let p=stream(-.37+r(-.32,.09),-4.07+r(-.72,.29),high-.33-i*.414)
 rock(p.x,p.y,p.z,1.39,.39,1.06,.075,1)
 }
 for(let i=0;i<9;i++){
 let p=stream(-.33,4.14+r(-.14,.68),high-.38-i*.528)
 rock(p.x,p.y,p.z,1.01,.48,1.14,.07,1)
 }
 // Backdrop of the east bridge view
 for(let i=0;i<55;i++){
 let x=r(-44,-30),z=r(1,21),y=ground(x,z)
 rock(x,y+1.4,z,r(2,5),r(1.5,4),r(2,5),.68)
 }
 for(let i=0;i<1560;i++){
 const x=r(-28,32),z=r(-28,24),y=ground(x,z)
 if(y< -7.3||(x>-18&&x<16&&z>-12&&z<3)||(x>20&&x<26&&z>0&&z<10)||Math.abs(coords(x,z)[1])<5.2)continue
 if(r()<.32)rock(x,y-.38,z,r(.54,2.02),r(.23,1.14),r(.63,1.67),r(.18,.92))
 else herb(V(x,y-.16,z),r(.32,1.31))
 }
}
function sprayMap(){
 let can=document.createElement('canvas');can.width=can.height=256
 let ctx=can.getContext('2d')
 function sprig(x,y,a,l,depth){
 let x1=x+l*cos(a),y1=y+l*sin(a)
 ctx.strokeStyle='#62583a';ctx.lineWidth=depth*.85;ctx.beginPath();ctx.moveTo(x,y);ctx.lineTo(x1,y1);ctx.stroke()
 if(depth>0)for(let i of [-1,0,1])sprig(x1,y1,a+i*r(.44,1.24),l*r(.49,.81),depth-1)
 else for(let i=0;i<7;i++){
 let v=Math.floor(r(108,256));ctx.fillStyle='rgb('+v+','+v+','+v+')'
 ctx.beginPath();ctx.ellipse(x1+r(-11,11),y1+r(-11,11),r(3,8),r(1.3,4.4),r(-pi,pi),0,TAU);ctx.fill()
 }}
 for(let i=0;i<9;i++)sprig(128,128,i*.698,r(24,40),2)
 let tex=new T.CanvasTexture(can);tex.anisotropy=2;return tex
}
const trunk=new T.CylinderGeometry(.68,1,1,7),limb=new T.CylinderGeometry(.53,1,1,4)
export const observer={value:V(-34,1.55,26)},exportCache={}
export function woods(){
 const canopy=new T.MeshLambertMaterial({name:'Foliage',map:sprayMap(),vertexColors:true,alphaTest:.42,side:T.DoubleSide})
 exportCache.canopy=canopy; for(const material of [canopy,bark])material.onBeforeCompile=shader=>{
 shader.uniforms.observer=observer;
 shader.vertexShader="varying vec3 treePoint;\n"+shader.vertexShader.replace('#include <begin_vertex>','#include <begin_vertex>\n treePoint=position;')
 shader.fragmentShader="uniform vec3 observer; varying vec3 treePoint;\n"+shader.fragmentShader.replace('void main() {',`void main() {
 vec3 aim=vec3(0.,2.,0.)-observer;
 float dist=length(aim);
 if(observer.x < -20. && treePoint.x < -12. && treePoint.z > 6.)discard;
 if(observer.y>5. && observer.z>11. && treePoint.z>10. && abs(treePoint.x)<12.)discard;
 vec3 dp=treePoint-observer;
 float proj=dot(dp,aim/dist);
 if(proj<dist-7. && length(dp-aim*proj/dist)<(proj*.33+2.0))discard;
 `)
 }
 const b=batch(forest,canopy)
 function tuft(p,sz,c){
 for(let j=0;j<6;j++){
 let a=r(0,TAU),q=p.clone().add(V(r(-.48,.48),r(-.29,.29),r(-.48,.48)).multiplyScalar(sz)),u=V(cos(a),r(-.32,.32),sin(a)).multiplyScalar(sz*r(.44,.82)),v=V(-sin(a),r(-.9,.9),cos(a)).multiplyScalar(sz*r(.36,.72))
 let A=q.clone().sub(u).sub(v),B=A.clone().addScaledVector(u,2),D=A.clone().addScaledVector(v,2),E=D.clone().addScaledVector(u,2)
 b.quad(A,B,E,D,c.clone().multiplyScalar(r(.8,1.3)),.65,[0,0,1,0,1,1,0,1],V(0,1,0))
 }}
 function tree(x,z,h,w){
 let p=V(x,ground(x,z)-.48,z),col=pick([0x4b3929,0x4c4435,0x594533,0x443e32,0x38362b]),green=C(pick([0x869536,0x4a6528,0x688336,0x416329,0x61752a,0x415e32,0x737e28,0x9b962e,0x9f6421])),lean=V(r(-.11,.11),1,r(-.11,.11))
 for(let i=0;i<5;i++){
 let q=p.clone().addScaledVector(lean,h*.2);q.x+=r(-.27,.27);q.z+=r(-.27,.27)
 rod(p,q,w*(1-i*.165),col,bark,forest,trunk)
 if(i>0){
 let count=i===1?2:3
 for(let j=0;j<count;j++){
 let a=i*1.37+j*TAU/count+r(-.54,.54),dist=r(.1,.25)*h
 let d=V(cos(a)*dist,h*r(.06,.19),sin(a)*dist),end=p.clone().add(d),mid=p.clone().lerp(end,.54);mid.y-=h*.028
 rod(p,mid,w*.38,col,bark,forest,limb);rod(mid,end,w*.2,col,bark,forest,limb)
 for(let side of [-1,1]){
 let tip=end.clone().add(V(-sin(a)*side*dist*.41,h*r(.04,.13),cos(a)*side*dist*.41))
 rod(mid,tip,w*.11,col,bark,forest,limb)
 tuft(tip,clamp(h*.17,1.18,3.92),green.clone().multiplyScalar(.55+i*.13))
 }
 }}
 p=q
 }}
 for(let i=0;i<231;i++){
 let x=r(-37,40),z=r(-38,27)
 if(x>-19&&x<17&&z>-15&&z<13||x<4&&z>1.2||Math.abs(coords(x,z)[1])<6.6||x>19&&x<27&&z>-6&&z<13)continue
 tree(x,z,r(9,22),r(.13,.44))
 }
 for(let [x,z,h,w] of [[-14,-5,16,.32],[-16,-3,12,.25],[-12,-8,21,.41],[-9,-14,18,.27],[12,10.8,17,.39],[14,10,14,.21],[9,13.6,17,.36],[16,-9,16,.24],[1,-16,17,.22],[-19,-.6,16,.28]])tree(x,z,h,w)
 for(let i=0;i<160;i++){
 let u=r(.3,14),v=pick([-1,1])*r(5.1,8.85),p=stream(u,v,0)
 p.y=ground(p.x,p.z)+r(.43,1.36)
 if(p.y> -7.92)tuft(p,r(.74,2.02),C(pick([0x759145,0x698330,0x3d6b34,0x41591f,0x406128])))
 }
 for(let i=0;i<95;i++)tree(r(-10,25),r(26,43),r(16,29),r(.24,.53))
 for(let i=0;i<66;i++)tree(r(-43,-30),r(1.5,26),r(13,25),r(.13,.33))
 for(let i=0;i<325;i++){
 let u=r(-14,14),v=pick([-1,1])*r(6.4,11.5),p=stream(u,v,0)
 if(p.x>-7.8&&p.x<16&&p.z<2.4)continue
 p.y=ground(p.x,p.z)+r(.4,1.2)
 tuft(p,r(1.22,2.83),C(pick([0x506e32,0x294b1f,0x657c2e,0x83932d,0x637a29])))
 }
 for(let j=0;j<88;j++){
 let x=r(-13.8,-8.6),z=r(-2.4,3.91),p=V(x,ground(x,z)+r(.4,1.22),z)
 tuft(p,r(1.2,2.68),C(pick([0x7e9b37,0x406428,0x385c28,0x849934])))
 }
 for(let i=0;i<265;i++){
 let x=r(-23,27),z=r(-21,21),y=ground(x,z)
 if((x>-8.6&&x<16&&z>-12.2&&z<3.5)||(y< -6.9)||(x<0&&z>4.6)||(x<4&&z>8)||Math.abs(coords(x,z)[1])<6.4)continue
 let p=V(x,y+.48,z),c=C(pick([0x658225,0x334d20,0x768029,0x3a5523]))
 for(let i=0;i<3;i++)tuft(p.clone().add(V(r(-.72,.72),r(-.21,.65),r(-.74,.74))),r(1.1,2.5),c)
 }
}
