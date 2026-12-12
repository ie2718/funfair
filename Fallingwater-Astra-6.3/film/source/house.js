import {T,V,C,r,pick,pi,house,land,box,rod,mat,batch,group,wood,metal,glass,glow,plaster,stone} from './core.js'
// Coordinates digitised from the 1024px HABS PA-5346 plan plates. Elevations in metres.
const k=.0522, X=x=>(x-405)*k,Z=z=>(z-420)*k;
const cream=0xffdfb6, lip=0xffe1b5, red=0x913323, bronze=0x462922, walnut=0x75412b;
const palette=[0xb4a28c,0xc2b4a2,0x998f81,0x938774,0xaaa194,0xc6bca8,0xa9987f,0xb1a089,0x82796a,0xccbea4]
const pool=mat('Plunge pool',{roughness:.12,metalness:.19,map:stone.map})
const bronzeFigure=mat('Patinated bronze',{metalness:.34,roughness:.38})
let part;
function block(x,z,x1,z1,y,t,c=cream,m=plaster,edge=0){
 box(X((x+x1)/2),(y+t)/2,Z((z+z1)/2),Math.abs(x1-x)*k,t-y,Math.abs(z1-z)*k,c,m,edge,0,part)
}
// Projecting courses. The exposed split face and the two bedding surfaces are separate.
function wall(x,z,x1,z1,y,t){
 const w=(x1-x)*k,d=(z1-z)*k,b=batch(part,stone)
 block(x+1.4,z+1.4,x1-1.4,z1-1.4,y,t,0x574d41,plaster)
 for(let a=y;a<t-.001;){
 let h=Math.min(pick([.054,.07,.084,.118,.144,.165,.182])*r(.89,1.13),t-a)
 if(t-a-h<.047)h=t-a
 let stratum=r(-.025,.024)+(r()<.21?.065:0)
 for(let j=0;j<4;j++){
 const L=j%2?d:w
 const loc=(v,dist,H)=>V(X(x)+[v,w+dist,w-v,-dist][j],H,Z(z)+[d+dist,d,-dist,v][j]-(j===1?v:0))
 for(let u=0;u<L-.001;){
 let v=Math.min(L,u+r(.18,.87));if(L-v<.21)v=L
 const height=a+h,dx=r(.003,.01),D=stratum+r(-.018,.038),col=C(pick(palette))
 let lt=loc(u+dx,D+r(-.014,.012),a+.004),rt=loc(v-dx,D+r(-.016,.023),a+.004),
 lb=loc(u+dx+r(-.005,.01),D+r(-.022,.018),height-.004),rb=loc(v-dx+r(-.01,.006),D+r(-.022,.02),height-.004)
 let l=loc(u,-.096,a),l2=loc(u,-.096,height),q=loc(v,-.096,a),q2=loc(v,-.096,height)
 const mid=lt.clone().lerp(lb,.62),mid2=rt.clone().lerp(rb,.53)
 mid.add(loc(0,.009,0).sub(loc(0,0,0)))
 mid2.add(loc(0,.016,0).sub(loc(0,0,0)))
 b.quad(lt,rt,mid2,mid,col,.66);b.quad(mid,mid2,rb,lb,col,1.07)
 b.quad(lb,rb,q2,l2,col);b.quad(l,q,rt,lt,col,.69)
 b.quad(l,lt,lb,l2,col,.68);b.quad(rt,q,q2,rb,col,.72)
 u=v
 }}
 a+=h
 }
 block(x,z,x1,z1,t-.014,t+.004,0xa99887,stone)
}
function slab(x,z,x1,z1,y,h=.52){block(x,z,x1,z1,y-h,y-.042,cream,plaster,.029);block(x+.2,z+.2,x1-.2,z1-.2,y-.045,y,0x453c32,stone)}
// Clip each flagstone against the perpendicular bisectors of its neighbours.
function pave(x,z,x1,z1,y){
 const b=batch(part,stone),pts=[],W=x1-x,D=z1-z,n=Math.max(1,Math.round(W/13)),m=Math.max(1,Math.round(D/12))
 for(let i=0;i<n;i++)for(let j=0;j<m;j++)pts.push([x+(i+r(.12,.88))*W/n,z+(j+r(.1,.9))*D/m])
 for(const [a,d] of pts){
 let poly=[[x,z],[x,z1],[x1,z1],[x1,z]]
 for(const [u,v] of pts){
 let A=u-a,B=v-d
 if(A*A+B*B>1800||A*A+B*B===0)continue
 const f=p=>(p[0]-(u+a)/2)*A+(p[1]-(v+d)/2)*B
 const next=[]
 for(let j=0;j<poly.length;j++){
 const p=poly[j],q=poly[(j+1)%poly.length],s=f(p),t=f(q)
 if(s<0)next.push(p)
 if((s<0)!=(t<0))next.push([p[0]+(q[0]-p[0])*s/(s-t),p[1]+(q[1]-p[1])*s/(s-t)])
 }
 poly=next
 }
 const col=C(pick([0x938371,0x938675,0xa19077,0xa1927a,0x887967,0x998d7b,0x9e907c,0x786e64]))
 const h=y+r(.007,.014),pt=poly.map(([u,v])=>V(X(.018*a+.982*u),h,Z(.018*d+.982*v)))
 let first=b.p.length/3
 for(const p of pt)b.vertex(p,V(0,1,0),col,p.x*.33,p.z*.33)
 for(let j=2;j<pt.length;j++)b.i.push(first,first+j-1,first+j)
 for(let j=0;j<pt.length;j++){
 const p=pt[j],q=pt[(j+1)%pt.length]
 b.quad(p.clone().setY(y-.004),q.clone().setY(y-.004),q,p,col,.55)
 }
 }
}
function rail(x,z,x1,z1,y,top=.77,btm=.55){
 block(x,z,x1,z1,y-btm,y+top,cream,plaster,.055)
}
function eave(x,z,x1,z1,y,h=.21){
 block(x,z,x1,z1,y-h,y,lip,plaster,h*.45)
 block(x+1.8,z+1.8,x1-1.8,z1-1.8,y-.015,y+.018,0x544b40,metal,.012)
}
function windowBay(x,z,x1,z1,y,t,n=4,rows=1,doors=false){
 const hor=z===z1,L=Math.hypot(x-x1,z-z1),s=(x1-x)/L,f=(z1-z)/L
 function beam(l,a,len,h,d,c,m){
 box(X(x+l*s),a,Z(z+l*f),hor?len:d,h,hor?d:len,c,m,0,0,part)}
 for(let i=0;i<=n;i++){
 let u=L*i/n
 beam(u,(y+t)/2,doors?.066:.049,t-y,.1,red,metal)
 if(i===n)break
 let cw=L*k/n
 let P=(l,h)=>V(X(x+l*s),h,Z(z+l*f))
 let end=u+L/n
 batch(part,glass).quad(P(u,y),P(end,y),P(end,t),P(u,t),pick([0x293939,0x22322e,0x273334]),.86)
 for(let d of [-1,1]){
 let l=u+L/(2*n)+d*(L/(2*n)-.57)
 beam(l,(t+y)/2,.016,t-y-.04,.068,bronze,metal)
 }
 if(doors){
 if(i%2===0){
 const h=u+L/n-1.34
 beam(h,y+.975,.027,.16,.09,bronze,metal)
 beam(h-.65,y+.99,.10,.018,.136,0xb5854f,metal)
 for(let a of [.24,t-y-.26])beam(u+.5,a+y,.023,.088,.109,bronze,metal)
 }
 beam(u+L/(2*n),y+.085,cw,.12,.065,red,metal)}
 }
 for(let a=0;a<=rows;a++)beam(L/2,y+(t-y)*a/rows,L*k+.033,a===0||a===rows?.076:.043,.107,red,metal)
}
function lamp(x,z,y){
 const v=V(X(x),y,Z(z))
 rod(v,v.clone().add(V(0,-.14,0)),.048,bronze,metal,part)
 rod(v.clone().add(V(0,-.14,0)),v.clone().add(V(0,-.3,0)),.115,0xffcb86,glow,part)
}
function seat(x,z,y,n=3,ang=0){
 const c=Math.cos(ang),s=Math.sin(ang),w=n*.72
 function piece(u,v,h,l,d,b,col,mat,rad=0){
 box(X(x)+u*c+v*s,y+h,Z(z)+v*c-u*s,l,b,d,col,mat,rad,ang,part)}
 piece(0,0,.071,w-.1,.64,.124,bronze,wood,.009);piece(0,0,.2,w+.13,.8,.19,walnut,wood,.025)
 piece(0,-.34,.47,w+.12,.095,.52,walnut,wood)
 for(let i=0;i<n;i++){
 const u=(i+.5-n/2)*.72
 piece(u,.054,.355,.709,.63,.16,0xe9ab65,wood,.05)
 piece(u,-.21,.567,.705,.205,.422,i%3===0?0xb6542d:0xdfaa69,wood,.05)}
}
function table(x,z,y,s=.7){
 block(x-s*16,z-s*8,x+s*16,z+s*8,y+.46,y+.53,0xb26c40,wood,.023)
 for(let i of [-1,1])block(x+i*s*11-1,z-s*6,x+i*s*11+1,z+s*6,y,y+.47,walnut,wood)
}
function planters(x,z,y,w){
 block(x,z,x+w,z+8,y,y+.34,walnut,wood,.023)
 block(x+.5,z+.5,x+w-.5,z+7.5,y+.33,y+.35,0x312d1e,stone)
 const g=new T.IcosahedronGeometry(1,0)
 for(let i=0;i<w*1.6;i++){
 let m=new T.Matrix4().makeRotationY(r(0,6)).scale(V(r(.04,.15),r(.09,.27),r(.08,.19))).setPosition(X(x+r(0,w)),y+r(.35,.58),Z(z+r(0,8)))
 batch(part,wood).mesh(g,m,pick([0x717c38,0x3f5622,0x465831,0x7d873c,0xad452b]))}
}
export function architecture(){
 const F=2.845,G=5.277,R=7.65
 part=group(house,'00 · Foundations and suspended stair')
 wall(307,311,318,433,-3.52,.02);wall(307,420,325,434,-3.52,.02)
 wall(242,232,498,325,-3.38,-.5)
 // Battered, splayed piers on masonry footings, HABS 3, 7 and 10
 for(let x of [387,458,526]){
 wall(x-7,320,x+7,446,-3.59,-2.48)
 const b=batch(part,plaster),a=V(X(x-4.1),-2.48,Z(431)),q=V(X(x+4.1),-2.48,Z(431)),l=V(X(x-7.2),-.495,Z(448)),t=V(X(x+7.2),-.495,Z(448))
 const back=p=>p.clone().setZ(Z(320))
 b.quad(a,q,t,l,0xceb694,.59)
 b.quad(back(a),a,l,back(l),0xc8b290,.55)
 b.quad(q,back(q),back(t),t,0xc8b290,.55)
 b.quad(back(q),back(a),back(l),back(t),cream)
 }
 // Pool with a narrow stone coping and access stair beside the stream
 wall(531,313,560,420,-3.7,-.48)
 wall(560,316,694,360,-3.6,-.49)
 wall(692,349,706,410,-3.69,3.48)
 wall(702,391,773,410,-3.4,.28)
 wall(557,418,705,429,-3.59,-2.26)
 wall(693,409,705,423,-3.55,-2.26)
 block(560,360,693,418,-2.53,-2.43,0x37716a,pool)
 for(let i=0;i<14;i++)block(573+i*5,351,578+i*5,377,-.32-i*.155,-.16-i*.155,0x938370,stone)
 for(let i=0;i<7;i++)block(549,357+i*4.7,574,361.7+i*4.7,-.32-i*.155,-.16-i*.155,0x938370,stone)
 // Local bronze accent on the coping
 const sculpt=(x,y,z,sx,sy,sz,rotation,m=bronzeFigure,c=0x33504b)=>{
 let g=new T.SphereGeometry(1,16,12),M=new T.Matrix4().makeRotationZ(rotation).scale(V(sx,sy,sz)).setPosition(X(x),y,Z(z))
 batch(part,m).mesh(g,M,c)
 }
 block(694,415,705,428,-2.26,-2.14,0x483d2d,metal)
 sculpt(699,-1.93,421,.19,.26,.21,.5);sculpt(699,-1.64,421,.135,.259,.136,-.3)
 sculpt(700,-1.365,421,.093,.126,.102,-.41);sculpt(696,-1.58,421,.115,.18,.124,.56)
 sculpt(694,-1.46,421,.077,.093,.075,.76)
 // Open risers and paired steel suspension strips. Top of landing at -9 ft 3 1/8 in.
 for(let i=0;i<16;i++){
 const x=462+i*5.02,y=-2.822*(i+1)/16
 block(x,458,x+5.25,498,y-.072,y,0xb69e82,stone,.014)
 for(let z of [459.4,496.6]){
 block(x+1.95,z-.38,x+2.75,z+.38,y-.096,-.015,red,metal)
 block(x+1.11,z-.9,x+3.59,z+.9,y-.106,y-.074,bronze,metal)
 }}
 for(let z of [459,497]){
 block(459,z-1,559,z+1,-.093,-.01,red,metal)
 block(556,z-.6,557,z+.6,-2.91,-.063,red,metal)
 }
 block(542,455,570,501,-2.928,-2.822,0xc5b593,stone,.02)
 part=group(house,'01 · Living room, hearth and terraces')
 for(let p of [[236,451,318,543],[318,321,460,543],[306,379,318,451],[460,349,535,458],[535,414,599,458],[460,498,599,543],[532,458,599,498],[242,222,329,323],[329,256,533,321],[460,321,533,349],[178,228,242,276],[533,292,601,349],[533,349,601,351],[601,340,705,351],[535,351,570,414],[570,376,599,414]]){slab(...p,0,.52);pave(...p,0)}
 rail(234,450,238,544,0,.83,.54);rail(234,540,600,544,0,.83,.54);rail(234,450,318,454,0,.83,.54)
 rail(596,414,600,544,0,.83,.54);wall(595,375,600,415,-2.48,.8)
 for(let p of [[307,446,324,460],[449,446,467,460],[317,532,326,540],[448,532,457,540]])wall(...p,0,2.36)
 windowBay(325,538,449,538,.824,2.165,8,1,false)
 windowBay(318,460,318,474,0,2.165,1,1,true)
 windowBay(318,503,318,532,0,2.165,2,1,true)
 windowBay(318,474,305,474,0,2.165,1,1,true)
 windowBay(318,503,305,503,0,2.165,1,1,true)
 windowBay(458,498,458,532,0,2.165,2,1,true)
 windowBay(307,379,307,446,.74,2.17,1,3)
 rail(305,379,310,446,0,.74,.6)
 windowBay(528,410,528,461,0,2.16,3,1,true)
 windowBay(528,461,528,497,.81,2.16,1,3)
 windowBay(458,497,528,497,.81,2.16,1,3)
 block(457,495,529,499,0,.81)
 block(526,460,530,496,0,.81)
 // Glazed sliding cover and semicircular planter outside the projecting window
 for(let i=0;i<=6;i++){
 let x=461+i*8.4
 block(x-.4,459,x+.4,495,.696,.76,red,metal)
 if(i<6)block(x,459,x+8.4,495,.72,.733,0x86a7a5,glass)
 }
 for(let z of [458,495])windowBay(460,z,512,z,0,.72,3)
 windowBay(461,459,461,495,0,.72,2)
 block(512,459,528,496,.032,.77,0xa5957c,stone)
 block(513,460,527,495,.77,.78,0x534431,wood)
 for(let i=0;i<30;i++){
 const a=(i/30-.5)*pi,b=((i+1)/30-.5)*pi
 let p=V(X(528)+.96*Math.cos(a),.815,Z(478)+.96*Math.sin(a)),q=V(X(528)+.96*Math.cos(b),.815,Z(478)+.96*Math.sin(b))
 rod(p,q,.054,lip,plaster,part)
 box((p.x+q.x)*.5,.4,(p.z+q.z)*.5,.133,.815,.12,cream,plaster,0,-(a+b)*.5,part)
 sculpt(519+r(-5,5),.81,462+i, .08,r(.06,.17),.075,r(-.7,.7),wood,pick([0x475626,0x6b7831,0x95a544]))
 }
 // Close the reveal beneath the three-storey corner glazing
 wall(259,306,307,324,-2.56,-.004)
 slab(260,302,307,319,0,.34)
 // Multi-storey sandstone masses and the tightly spaced casements at the west corner
 wall(241,264,252,324,-2.75,F);wall(251,316,261,324,-2.75,8.65)
 wall(241,292,252,324,F,8.65);wall(241,264,252,292,G-.18,G+.01)
 wall(241,264,252,274,G,8.65);wall(241,274,252,292,R-.19,8.65)
 windowBay(246,265,246,292,F,G-.18,2,1,true)
 windowBay(246,274,246,292,G,R-.19,1,1,true)
 slab(212,273,246,300,G,.29)
 rail(212,296,245,300,G,.62,.31);rail(212,273,216,300,G,.62,.31)
 for(let j=0;j<14;j++){
 const y=G-.174*j
 block(217,274-j*4.2,240,278-j*4.2,y-.158,y,cream,plaster,.015)
 }
 rod(V(X(216),G+.71,Z(276)),V(X(216),F+.78,Z(217)),.035,red,metal,part)
 for(let j=0;j<5;j++)rod(V(X(216),G-.585*j,Z(276-14.75*j)),V(X(216),G+.71-.585*j,Z(276-14.75*j)),.021,red,metal,part)
 wall(307,321,331,386,1.34,9.99)
 wall(307,321,316,386,0,1.34);wall(317,321,331,337,0,1.34);wall(317,364,331,386,0,1.34)
 wall(317,293,330,321,0,7.99)
 wall(241,222,253,265,0,8.62);wall(251,222,328,231,0,8.55)
 for(let [a,b] of [[0,2.6],[2.6,5.18],[5.18,7.46]]){
 windowBay(260,318,272,318,a,b,1,6)
 windowBay(272,324,307,324,a,b,1,6)
 windowBay(272,318,272,324,a,b,1,6)
 for(let j=0;j<6;j++){
 let y=a+(b-a)*j/6
 block(260,317,273,319,y-.019,y+.057,red,metal)
 block(270.9,317,273,325,y-.017,y+.055,red,metal)
 }
 }
 for(let z of [326,347,368]){
 block(312,z,326,z+12,9.99,10.063,0x43392d,metal)
 for(let x of [312,325])block(x,z,x+.9,z+12,10.06,10.173,bronze,metal)
 block(311,z-1,327,z+13,10.17,10.208,0x917763,metal)
 }
 wall(328,249,390,258,0,2.36);wall(385,258,395,281,0,2.36);wall(390,270,505,281,0,2.36)
 wall(513,270,534,298,-.6,2.37);wall(507,324,535,337,0,2.36);wall(518,336,535,410,0,2.36)
 wall(449,299,457,336,0,2.36);wall(457,328,472,336,0,2.36)
 wall(547,292,603,306,-.61,2.93);wall(568,340,706,351,-.65,G+.31)
 wall(689,350,706,359,-.65,G+.31);wall(689,359,697,380,-.65,G+.15)
 windowBay(472,333,507,333,.03,2.35,2,1,true)
 windowBay(458,302,513,302,.76,2.36,3,3)
 for(let z of [229,271])wall(182,z,242,z+6,0,2.35)
 windowBay(181,234,181,272,.78,2.35,2,4)
 block(177,231,182,275,0,.79)
 for(let i=0;i<16;i++){
 let x=399+i*3.49,y=.1778*(i+1)
 block(x,282,x+3.49,301,.012,y-.032,0xad8c68,plaster)
 block(x-.36,282,x+3.49,301,y-.04,y,walnut,wood,.012)
 }
 block(393,300,399,308,0,2.15,walnut,wood)
 rod(V(X(397),.79,Z(283)),V(X(452),3.47,Z(283)),.036,red,metal,part)
 // Hearth, bench, built-in furniture and dining area
 block(316,337,319,364,.02,1.346,0x201d1a,metal)
 block(318,337,330,338,.02,1.346,0x342e27,metal)
 block(318,363,330,364,.02,1.346,0x342e27,metal)
 block(325,322,334,385,1.327,1.46,0x542f21,wood,.019)
 block(330,322,334,385,1.475,1.83,lip,plaster)
 for(let y of [1.475,1.81,2.1])block(329,289,335,387,y,y+.038,red,metal)
 block(315,302,527,412,2.138,2.185,0xffedce,plaster,.009)
 block(315,412,527,454,2.138,2.185,0xffedce,plaster,.009)
 block(315,454,461,539,2.138,2.185,0xffedce,plaster,.009)
 // Sunken firebox, grate, naturally exposed hearth and hinged kettle
 block(317,335,335,366,.015,.125,0x605146,stone)
 for(let i=0;i<14;i++)rod(V(X(319),.17,Z(338+i*1.87)),V(X(335),.19,Z(338+i*1.87)),.022,bronze,metal,part)
 for(let i=0;i<3;i++){
 let p=V(X(323+i*3.26),.243,Z(340))
 rod(p,p.clone().add(V(.04,.06,1.07)),.064,0x43322a,wood,part)
 }
 for(let [x,z,w,h,d] of [[336,366,.67,.237,.72],[333,378,.51,.33,.36],[342,368,.39,.09,.48],[345,358,.38,.116,.43],[333,332,.31,.17,.5]]){
 let M=new T.Matrix4().makeRotationY(r(-.4,.4)).scale(V(w,h,d)).setPosition(X(x),-.008,Z(z))
 batch(part,stone).mesh(new T.DodecahedronGeometry(1,0),M,0x978874)
 }
 const kettle=mat('Red kettle',{metalness:.27,roughness:.31})
 sculpt(335,.735,373,.252,.254,.252,0,kettle,0xb53713)
 rod(V(X(335),.955,Z(373)),V(X(335),.999,Z(373)),.122,0x822613,kettle,part)
 sculpt(335,1.026,373,.035,.037,.035,0,metal,0xce8848)
 rod(V(X(339.4),.686,Z(373)),V(X(341),.675,Z(373)),.024,0xc99254,metal,part)
 rod(V(X(341),.675,Z(373)),V(X(341),.614,Z(373)),.025,0xbb753b,metal,part)
 for(let z of [345,354])rod(V(X(331),1.351,Z(z)),V(X(333),1.351,Z(z)),.024,bronze,metal,part)
 for(let j=0;j<3;j++){
 const p=V(X(334),.76+j*.084,Z(328))
 rod(p,p.clone().add(V(0,.04,0)),.101,0xc0873c,metal,part)
 }
 for(let z of [368,378]){
 rod(V(X(335),.729,Z(z)),V(X(335),1.266,Z(z)),.012,red,metal,part)
 rod(V(X(329),1.266,Z(z)),V(X(335),1.266,Z(z)),.014,bronze,metal,part)
 }
 rod(V(X(335),1.26,Z(368)),V(X(335),1.26,Z(378)),.02,red,metal,part)
 for(let i=0;i<12;i++){
 let p=V(X(331),.112+Math.floor(i/4)*.156,Z(315+i%4*3.46))
 let q=p.clone().add(V(r(.46,.59),r(-.025,.025),.01))
 rod(p,q,.088,0x67412a,wood,part)
 rod(q,q.clone().add(V(.005,0,0)),.074,0xb78b52,wood,part)
 }
 // Walnut sideboard and the horizontal shelves above the dining area
 block(334,281,393,293,.028,.783,walnut,wood,.022)
 block(333,280,394,294,.782,.847,0xb7733b,wood,.019)
 for(let i=0;i<6;i++)for(let j=0;j<3;j++){
 const x=335+i*9.5,y=.09+j*.227
 block(x,293,x+9.34,293.6,y,y+.218,0x98542b,wood,.008)
 block(x+3,293.58,x+6,294,y+.127,y+.15,bronze,metal)
 }
 for(let y of [1.27,1.69,2.045])block(332,281,394,289,y,y+.05,walnut,wood,.015)
 for(let i=0;i<32;i++){
 let x=338+i*1.12
 block(x,282,x+1,288,1.32,1.34+r(.213,.335),pick([0x673d21,0xc09064,0x673e2e,0x994421,0xd6ba9a,0x424934]),wood)
 }
 for(let i=0;i<4;i++){
 let x=379+i*3.52
 rod(V(X(x),.846,Z(288)),V(X(x),.924,Z(288)),.071,0xf9e4b8,plaster,part)
 }
 // A glazed bud vase, pottery bowls and the built-in cabinet
 sculpt(353,.974,289,.097,.158,.097,0,bronzeFigure,0x325c5a)
 rod(V(X(353),1.06,Z(289)),V(X(353),1.203,Z(289)),.045,0x3e7773,bronzeFigure,part)
 for(let i=0;i<9;i++){
 const q=V(X(353)+r(-.27,.27),r(1.25,1.53),Z(289)+r(-.11,.12))
 rod(V(X(353),1.17,Z(289)),q,.003,0x414225,wood,part)
 sculpt(q.x/k+405,q.y,q.z/k+420,.018,.046,.026,r(-1,1),wood,0xb6792d)
 }
 for(let x of [349,351,353])block(x,293.4,x+.2,294,.28,.33,bronze,metal)
 // Dining table with trestles and high-backed timber chairs
 block(375,291,393,344,.729,.79,0xb16939,wood,.025)
 for(let z of [301,334]){
 block(378,z,390,z+1.65,.06,.735,walnut,wood)
 block(376,z-1,392,z+3,.013,.085,walnut,wood)
 }
 for(let x of [368,400])for(let z of [312,325,338]){
 const back=x<380?-1:1
 for(let a of [-1,1])for(let i of [-1,1])block(x+a*3.8-.4,z+i*3.8-.4,x+a*3.8+.4,z+i*3.8+.4,.015,a===back?.91:.413,walnut,wood)
 block(x-4.5,z-4.5,x+4.5,z+4.5,.379,.446,walnut,wood,.012)
 block(x-4.2,z-4.2,x+4.2,z+4.2,.443,.492,0xbf682c,wood,.02)
 block(x+back*3.8-.32,z-4.1,x+back*3.8+.32,z+4.1,.57,.911,0x9d5129,wood,.014)
 }
 seat(388,529,0,8,pi);seat(317,413,0,4,pi/2);table(386,503,0,1.35);table(342,412,0,.85)
 seat(509,389,0,3,-pi/2)
 block(308,381,313,446,.726,.771,walnut,wood)
 for(let x of [346,394,435])for(let z of [379,432,508]){
 rod(V(X(x),2.12,Z(z)),V(X(x),2.165,Z(z)),.111,bronze,metal,part)
 rod(V(X(x),2.116,Z(z)),V(X(x),2.12,Z(z)),.089,0xffcf88,glow,part)
 }
 for(let z of [357,451])block(331,z,519,z+1.5,2.106,2.173,0x864325,wood,.008)
 for(let i=0;i<4;i++){
 let h=.554+i*.028
 block(337+i*.35,407,345,414,h-.024,h,pick([0x633424,0x867049,0xab612e]),wood)
 }
 seat(261,461,0,2);table(261,479,0,.6);planters(240,530,0,42);planters(549,417,0,40)
 part=group(house,'02 · Bedrooms, trellis and cantilever')
 for(let p of [[317,415,465,581],[317,302,538,415],[244,223,395,302],[75,201,244,304],[395,249,537,281],[395,281,400,302],[455,281,537,302],[538,394,697,415],[556,343,697,394],[538,299,617,343],[430,121,474,249]]){slab(...p,F,p[1]>=302?.683:.53);pave(...p,F)}
 eave(298,375,320,556,2.37);eave(464,406,539,422,2.37)
 for(let i=0;i<16;i++){
 let y=.1778*(i+1),z=395-i*4
 block(541,z-4,556,z,y-.15,y,0x9a8972,stone,.01)
 }
 for(let x of [540,556])block(x,343,x+1,394,F-.68,F+.02)
 wall(535,344,542,402,0,G-.17)
 for(let j=0;j<5;j++){
 let z=420+24*j
 rod(V(X(301),2.15,Z(z)),V(X(301),2.169,Z(z)),.083,0x6a5031,metal,part)
 rod(V(X(301),2.144,Z(z)),V(X(301),2.153,Z(z)),.047,0xf6cb82,glow,part)
 }
 rail(317,405,321,581,F,.655,.69);rail(317,577,465,581,F,.655,.69);rail(461,413,465,581,F,.655,.69)
 rail(464,412,697,416,F,.655,.69);rail(693,358,697,415,F,.655,.69)
 rail(74,201,78,304,F,.76,.68);rail(74,300,243,304,F,.76,.68);rail(74,201,185,205,F,.76,.68)
 // Eight bays with four glazed skylights over the projecting living room
 for(let i=0;i<9;i++){
 const z=417+i*18.72
 block(464,z,537,z+3.7,F-.67,F-.102,cream,plaster,.025)
 if(i<4){
 block(465,z+3.7,534,z+18.72,F-.196,F-.17,0x92b6c0,glass)
 for(let x of [466,533])block(x,z+3.7,x+.76,z+18.72,F-.31,F-.138,red,metal)
 for(let v of [z+3.7,z+17.86])block(466,v,534,v+.8,F-.298,F-.133,red,metal)
 }
 if(i>4&&i<8){
 block(493,z+4,508,z+18.67,F-.624,F-.19,cream,plaster,.039)
 rod(V(X(500),F-.64,Z(z+11)),V(X(500),F-.617,Z(z+11)),.177,bronze,metal,part)
 rod(V(X(500),F-.649,Z(z+11)),V(X(500),F-.634,Z(z+11)),.12,0xffd893,glow,part)
 }}
 block(534,415,538,582,F-.68,F-.095,cream,plaster,.04)
 block(462,568,538,583,F-.68,F-.074,cream,plaster,.065)
 eave(463,580,538,584,F-.466,.214)
 eave(533,415,539,582,F-.471,.21)
 for(let z=418;z<554;z+=21)rod(V(X(315.7),F-.23,Z(z)),V(X(317),F-.23,Z(z)),.032,bronze,metal,part)
 for(let p of [[321,224,331,267],[331,261,393,269],[367,300,462,311],[419,310,426,407],[426,340,463,349],[461,310,468,414],[484,321,541,334],[532,334,542,343],[476,270,511,279],[388,249,434,258],[534,282,610,297]])wall(...p,F,G-.25)
 windowBay(321,405,334,405,F+.65,G-.26,1,3);windowBay(334,405,418,405,F,G-.26,6,1,true); block(320,401,334,405,F,F+.65)
 windowBay(320,385,320,405,F,G-.24,1,5)
 windowBay(418,413,446,413,F+.63,G-.25,2,3);windowBay(446,413,471,413,F+.63,G-.25,1,3);windowBay(471,413,526,413,F+.63,G-.25,1,3);windowBay(526,413,542,413,F+.63,G-.25,1,3)
 block(418,410,542,415,F,F+.64)
 windowBay(540,402,540,413,F+.61,G-.25,1,3);windowBay(533,300,533,324,F,G-.25,2,1,true)
 windowBay(332,225,389,225,F+.8,G-.23,3,4)
 block(330,222,390,227,F,F+.81)
 windowBay(486,279,533,279,F+.69,G-.2,2,4)
 block(484,275,534,280,F,F+.7)
 for(let [x,z] of [[390,344],[507,354]]){
 block(x-17,z-20,x+17,z+20,F,F+.32,walnut,wood,.07);block(x-17,z-20,x+17,z+20,F+.32,F+.51,0xf1dec1,wood,.063)
 block(x-16,z-19,x+16,z-11,F+.51,F+.63,0xfaf2da,wood,.05);lamp(x,z,G-.28)}
 seat(349,424,F,2);table(349,444,F,.54);seat(350,562,F,2,pi);seat(391,563,F,2,pi);table(370,555,F,.55)
 planters(425,566,F,30);planters(80,289,F,85)
 for(let x of [123,147,171])block(x-1.6,162,x+1.6,202,F-.64,F+.08,lip,plaster,.072)
 for(let x of [490,508,526,543,561,579,597,615,633,651,669,687]){
 const start=160+(x-490)*.39,end=x<=526?250:x<616?293:344
 if(x===579||x===651){
 // A pair of trellis members turn around the retained tree trunks
 const center=end-12
 block(x,start,x+3.6,center-9,F-.38,F+.015,lip,plaster,.023)
 block(x,center+9,x+3.6,end,F-.38,F+.015,lip,plaster,.023)
 for(let i=0;i<18;i++){
 const a=(i+.5)*pi/18
 box(X(x+1.8-8.95*Math.sin(a)),F-.1825,Z(center-8.95*Math.cos(a)),.189,.395,.117,lip,plaster,.008,a-pi*.5,part)
 }
 }else block(x,start,x+3.6,end,F-.38,F+.015,lip,plaster,.04)
 }
 for(let [x,z] of [[492,219],[544,234],[598,255],[634,275],[670,285]]){
 block(x,z,x+18,z+7,F-.365,F+.008,cream,plaster,.022)
 rod(V(X(x+9),F-.38,Z(z+3.5)),V(X(x+9),F-.349,Z(z+3.5)),.113,bronze,metal,part)
 rod(V(X(x+9),F-.384,Z(z+3.5)),V(X(x+9),F-.38,Z(z+3.5)),.079,0xffd497,glow,part)
 }
 part=group(house,'03 · Study, gallery and roof')
 eave(268,375,730,427,G,.234)
 eave(521,342,721,380,G-.012,.225)
 eave(525,251,602,349,G-.027,.208)
 eave(600,303,642,350,G-.035,.213)
 wall(540,294,593,303,F,G+.29)
 for(let x=287;x<725;x+=40){
 rod(V(X(x),G-.25,Z(422)),V(X(x),G-.228,Z(422)),.076,bronze,metal,part)
 rod(V(X(x),G-.256,Z(422)),V(X(x),G-.25,Z(422)),.044,0xffca7c,glow,part)
 }
 for(let p of [[242,221,331,321],[331,254,363,383],[363,284,531,383],[431,254,531,284],[363,254,431,260],[330,224,397,254]]){
 slab(...p,G,.263);pave(...p,G)}
 rail(330,379,531,383,G,.73,.23);rail(527,283,531,382,G,.73,.22)
 windowBay(330,305,431,305,G,R-.2,7,1,true)
 windowBay(431,305,485,305,G+.66,R-.2,1,3)
 block(431,301,485,306,G,G+.66)
 wall(485,277,508,309,G,R-.11);wall(470,252,478,281,G,R-.11)
 wall(357,252,472,260,G,R-.15);wall(341,230,359,281,G,R-.15)
 windowBay(331,280,359,280,G,R-.2,2,5)
 windowBay(359,254,432,254,G+.63,R-.19,4,4)
 block(359,252,432,256,G,G+.65)
 eave(238,214,335,338,R,.21);eave(323,219,408,278,R,.207);eave(321,248,485,324,R,.209)
 block(326,254,472,314,R,R+.25,cream,plaster,.028)
 block(328,256,470,312,R+.25,R+.256,0x867e66,stone)
 block(431,305,463,352,G,G+.17,0x857760,stone,.035)
 for(let x=431;x<462;x+=7.8)for(let z=306;z<351;z+=7.48){
 block(x+.3,z+.3,x+7.7,z+7.35,G+.17,G+.19,0x32281a,wood)
 for(let i=0;i<4;i++)sculpt(x+r(1,7),G+.23,z+r(1,7),.098,r(.08,.19),.084,r(-1,1),wood,pick([0x677431,0x455422,0x8d923b]))
 }
 table(284,290,G,.67);seat(277,260,G,1,pi);seat(353,320,G,2);planters(469,365,G,47)
 for(let x of [282,378,432])lamp(x,287,R-.22)
 // The stair from the second floor opens into the gallery
 for(let i=0;i<14;i++){
 let x=429-i*4.62,y=F+(i+1)*(G-F)/14
 block(x-4.65,260,x,282,y-.159,y,walnut,wood,.008)
 }
 wall(402,278,431,285,G,R-.18)
 block(366,257,432,260,F,G+.9,cream,plaster)
 // Walnut furnishings and fittings
 for(let j=0;j<4;j++){
  const y=G+.46+j*.35
  block(252,233,256,292,y,y+.042,walnut,wood)
  for(let i=0;i<22;i++){
   const z=236+i*2.25
   block(253,z,255.5,z+1.86,y+.043,y+.25+Math.sin(i+j)*.048,[0x61301d,0x6b5332,0x952e1c,0x47422c][(i+j)%4],wood)
  }
 }
 // Recessed window sills and terrace lights
 for(let z=428;z<532;z+=33){
  block(321,z,321.9,z+2,F+.25,F+.38,bronze,metal)
  block(321.9,z+.25,322,z+1.75,F+.28,F+.35,0xffdea0,glow)
 }
 for(let j=0;j<2;j++){
 let x=345+j*8
 rod(V(X(x),F+.53,Z(444)),V(X(x),F+.55,Z(444)),.118,0xffe7ce,plaster,part)
 rod(V(X(x),F+.55,Z(444)),V(X(x),F+.644,Z(444)),.065,0xf6efe5,plaster,part)
 rod(V(X(x),F+.644,Z(444)),V(X(x),F+.646,Z(444)),.058,0x40291e,wood,part)
 }
 // Books, bedside tables and a walnut writing desk in the study
 for(let [x,z] of [[365,327],[413,329],[484,340],[527,339]]){
 block(x-4,z-4,x+4,z+4,F+.01,F+.44,walnut,wood,.016)
 block(x-4.4,z-4.4,x+4.4,z+4.4,F+.44,F+.486,0xb7693d,wood,.008)
 rod(V(X(x),F+.486,Z(z)),V(X(x),F+.76,Z(z)),.021,bronze,metal,part)
 rod(V(X(x),F+.736,Z(z)),V(X(x),F+.893,Z(z)),.11,0xf2ca85,glow,part)
 }
 block(257,233,303,245,G+.732,G+.788,walnut,wood)
 for(let x of [258,299])block(x,233,x+2,245,G,G+.735,walnut,wood)
 // Covered connection to the hillside
 wall(412,111,465,128,1,6.25);rail(430,128,433,248,F,.72,.51);rail(471,161,474,250,F,.72,.51)
 eave(425,121,477,251,G-.13)
 slab(438,140,477,176,F,.23)
 slab(411,61,477,107,G+.1,.28)
 wall(412,62,422,108,1.6,G+.82)
 rail(411,61,474,65,G+.1,.71,.3)
 for(let i=0;i<16;i++){
 let a=(i/16-.5)*pi,b=a+pi/16
 let p=(a,d,h)=>V(X(472)+Math.cos(a)*d,h,Z(125)-Math.sin(a)*d)
 let y=F+i*.166
 let mat=new T.Matrix4().makeRotationY((a+b)/2).setPosition(p((a+b)/2,1.56,y))
 batch(part,stone).mesh(new T.BoxGeometry(1.66,.19,.47),mat,0xa79782)
 const mid=p((a+b)/2,2.4,y+.254)
 box(mid.x,mid.y,mid.z,.184,1.03,.51,cream,plaster,.021,(a+b)/2,part)
 rod(p(a,.76,y+.72),p(b,.76,y+.886),.036,red,metal,part)
 rod(p(a,.76,y-.08),p(a,.76,y+.72),.016,red,metal,part)
 // Broad folded panels span four treads each
 const j=Math.floor(i/4),start=-pi/2+j*pi/4,finish=start+pi/4,H=G+j*.664
 const B=batch(part,plaster)
 const arc=(A,D,h)=>p(A,D,h)
 B.quad(arc(a,.36,H),arc(a,3.16,H),arc(b,3.16,H),arc(b,.36,H),lip)
 B.quad(arc(b,.36,H-.134),arc(b,3.16,H-.134),arc(a,3.16,H-.134),arc(a,.36,H-.134),cream)
 B.quad(arc(b,3.16,H-.134),arc(a,3.16,H-.134),arc(a,3.16,H),arc(b,3.16,H),cream)
 B.quad(arc(a,.36,H-.134),arc(b,.36,H-.134),arc(b,.36,H),arc(a,.36,H),cream)
 if(i%4===0){
 const center=p(start,1.76,H-(j?.39:.064))
 box(center.x,center.y,center.z,2.8,j?.79:.135,.136,cream,plaster,.024,start,part)
 }
 if(i===15) {
 const c=p(finish,1.76,H-.066)
 box(c.x,c.y,c.z,2.8,.133,.146,cream,plaster,.027,finish,part)
 }
 }
 part=group(land,'Bridge')
 slab(807,411,894,601,-.1,.6);pave(807,411,894,601,-.1)
 for(let x of [806,887])wall(x,410,x+7,600,-.68,.3)
 for(let z of [400,579])wall(794,z,910,z+27,-4,-.64)
}
