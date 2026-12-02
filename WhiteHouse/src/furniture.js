import * as T from 'three';
import { RoundedBoxGeometry } from 'three/addons/geometries/RoundedBoxGeometry.js';
import { Frame, PI, TAU, ball, cached, cube, rng, tube, turn } from './geometry.js';
import { canvasMap, surface } from './materials.js';

// Each piece is modelled in metres, with its front facing local +Z.
const cushion = new RoundedBoxGeometry(1,1,1,2,.16);
const eased = new RoundedBoxGeometry(1,1,1,1,.055);
const taperLeg = turn([[.50,0],[.57,.028],[.53,.057],[.43,.09],[.51,.145],[.72,.51],[.84,.63],[.9,.67],[.8,.70],[.78,.75],[1,.8],[.89,.84],[.9,1]],14);
const smallVase = turn([[.68,0],[.72,.035],[.68,.08],[.32,.12],[.25,.22],[.64,.31],[.9,.46],[.95,.61],[.85,.70],[.6,.78],[.47,.87],[.51,.92],[.71,.96],[.73,1],[.53,1],[.43,.93]],28);
const crystal = turn([[.045,0],[.46,.16],[.88,.36],[1,.54],[.42,.78],[.22,.92],[.09,1]],7).toNonIndexed();
crystal.computeVertexNormals();
const flameTip = turn([[.16,0],[.76,.12],[1,.31],[.80,.50],[.46,.67],[.23,.83],[.018,1]],12);
for(let i=0;i<flameTip.attributes.position.count;i++){
  const p=flameTip.attributes.position,y=p.getY(i);
  p.setX(i,p.getX(i)+.30*y*y);
}
flameTip.computeVertexNormals();
const candleCup = turn([[.18,0],[.16,.09],[.43,.20],[.69,.31],[.96,.41],[1,.55],[.76,.61],[.35,.63],[.30,.78],[.45,.86],[.48,1]],18);
const stemHarp = tube([[0,.84,-.29],[0,.79,-.20],[0,.75,-.04],[0,.72,.15],[0,.74,.22],[0,.71,.26]],.031,8);
const chandelierArm = tube([[0,-1.07,.07],[0,-1.17,.26],[0,-1.42,.48],[0,-1.47,.66],[0,-1.34,.77],[0,-1.23,.75]],.023,8);
const chandelierScroll = tube([[0,-1.14,.23],[0,-1.03,.32],[0,-1.01,.43],[0,-1.09,.48],[0,-1.16,.42],[0,-1.12,.37]],.015,7);
const chandelierSwag = tube([[0,-.69,.24],[0,-.90,.34],[0,-1.07,.47],[0,-1.22,.64],[0,-1.28,.75]],.008,5);
const sconceArm = tube([[0,-.04,.07],[0,-.16,.12],[0,-.21,.23],[0,-.15,.31],[0,-.035,.315]],.022,8);
const sconceTip = tube([[0,-.095,.12],[0,.023,.19],[0,.03,.24],[0,-.015,.25]],.012,6);
const vaseEar = tube([[0,.69,.55],[0,.76,.91],[0,.65,1.16],[0,.52,1.04],[0,.47,.78]],.060,7);
const stem = new T.CylinderGeometry(.8,1,1,8);
const coin = new T.CircleGeometry(1,60);
const rim = new T.TorusGeometry(1,.047,6,40).rotateX(PI/2);
const roundFoot = turn([[.6,0],[.91,.035],[.98,.095],[.65,.14],[.34,.24],[.31,.40],[.47,.52],[.51,.62],[.36,.72],[.32,.89],[.67,.97],[.7,1]],24);
const shield = (() => {
  const s=new T.Shape(); s.moveTo(-.49,.84);
  s.bezierCurveTo(-.46,1.0,-.16,1.04,0,1.09);s.bezierCurveTo(.16,1.04,.46,1.0,.49,.84);
  s.bezierCurveTo(.55,.55,.37,.12,0,-.01);s.bezierCurveTo(-.37,.12,-.55,.55,-.49,.84);s.closePath();
  const g=new T.ExtrudeGeometry(s,{depth:1,bevelEnabled:false,curveSegments:10});
  const p=g.attributes.position,uv=g.attributes.uv;
  for(let i=0;i<p.count;i++)uv.setXY(i,.5+p.getX(i),p.getY(i)/1.1);
  return g;
})();
const sofaBack = (()=>{
  const s=new T.Shape();s.moveTo(-.5,0);s.lineTo(-.5,.70);s.bezierCurveTo(-.43,.69,-.40,.61,-.34,.62);
  s.bezierCurveTo(-.19,.63,-.16,.94,0,.99);s.bezierCurveTo(.16,.94,.19,.63,.34,.62);
  s.bezierCurveTo(.40,.61,.43,.69,.5,.70);s.lineTo(.5,0);s.closePath();
  const g=new T.ExtrudeGeometry(s,{depth:1,bevelEnabled:false,curveSegments:14});
  const p=g.attributes.position,uv=g.attributes.uv;
  for(let i=0;i<p.count;i++)uv.setXY(i,p.getX(i)+.5,p.getY(i));
  return g;
})();
const branchLeaf = (()=>{
  const p=[0,0,0,-.42,.42,.12,-.29,.72,.04,0,1,.025,.29,.72,.04,.42,.42,.12,0,.46,.20];
  const g=new T.BufferGeometry();
  g.setAttribute('position',new T.Float32BufferAttribute(p,3));
  g.setAttribute('uv',new T.Float32BufferAttribute([.5,0,0,.42,.17,.72,.5,1,.83,.72,1,.42,.5,.48],2));
  g.setIndex([0,5,6,5,4,6,4,3,6,3,2,6,2,1,6,1,0,6]);g.computeVertexNormals();
  return g;
})();
function scaled(f,sx,sy=sx,sz=sx) {
  return new Frame(f.parts,f.matrix.clone().multiply(new T.Matrix4().makeScale(sx,sy,sz)));
}

function furnitureFinishes(art) {
  const woodMap=canvasMap(256,128,(c,w,h)=>{
    const random=rng(6410);c.fillStyle='#a57050';c.fillRect(0,0,w,h);
    for(let i=0;i<365;i++) {
      const y=random()*h,phase=random()*5,amp=.15+random()*2.7;
      c.strokeStyle=random()>.36?'rgba(64,30,20,.20)':'rgba(226,160,93,.20)';
      c.lineWidth=.20+random()*1.15;c.beginPath();
      for(let x=0;x<=w;x+=4){
        const yy=y+amp*Math.sin(x*.035+phase)+.7*Math.sin(x*.09+y*.04);
        if(x)c.lineTo(x,yy);else c.moveTo(x,yy);
      }
      c.stroke();
    }
  });
  const wood=surface('French-polished figured mahogany','#9c7862',{map:woodMap,roughness:.42});
  const veneer=surface('Satinwood and walnut veneer','#d3b396',{map:woodMap,roughness:.40});
  const blackwood=surface('Ebonised mouldings','#332d2a',{roughness:.49});
  const gold=surface('Gilt bronze mounts','#c7a05e',{metalness:.42,roughness:.30});
  const bright=surface('Polished brass bead','#e3c78b',{metalness:.34,roughness:.27});
  const ivory=surface('Wax candle ivory','#f6e6c1',{roughness:.68});
  const flame=surface('Lit taper','#fff2cc',{emissive:0xffc77e,emissiveIntensity:1.35,roughness:.85});
  const glass=surface('Cut lead crystal','#d8e6eb',{metalness:.15,roughness:.20,emissive:0xa8c7d7,emissiveIntensity:.12,transparent:true,opacity:.75,depthWrite:false});
  const stemware=surface('Clear bell-shaped stemware','#c3dddd',{metalness:.09,roughness:.16,transparent:true,opacity:.47,depthWrite:false,side:T.DoubleSide});
  const porcelain=surface('Ivory hard-paste porcelain','#f7edda',{roughness:.29});
  const cobalt=surface('Cobalt overglaze','#395f78',{roughness:.32});
  const marbleMap=canvasMap(256,192,(c,w,h)=>{
    const random=rng(8934);c.fillStyle='#f1e6ce';c.fillRect(0,0,w,h);
    for(let i=0;i<93;i++){
      let x=random()*(w+h)-h,y=-6;c.beginPath();c.moveTo(x,y);
      const dark=i<12;c.strokeStyle=dark?'rgba(105,92,76,.24)':'rgba(157,143,121,.13)';
      c.lineWidth=dark?.42+random()*.65:.8+random()*2;
      while(y<h+4){const step=4+random()*14;y+=step;x+=step*(.35+random()*.8)+(random()-.5)*5;c.lineTo(x,y);}
      c.stroke();
    }
  });
  const marble=surface('Veined cream mantel marble','#ffffff',{map:marbleMap,roughness:.36});
  const iron=surface('Blue-black cast iron','#303537',{metalness:.24,roughness:.62});
  const brick=surface('Fired hearth brick','#653e33',{roughness:.94});
  const log=surface('Split wood and char','#4a372c',{roughness:.97});
  const ember=surface('Red embers','#a64824',{emissive:0xb04a1f,emissiveIntensity:.53});
  const green=surface('Magnolia foliage','#536c47',{side:T.DoubleSide,roughness:.65});
  const petal=surface('Gardenia petals','#fff0df',{roughness:.76,side:T.DoubleSide});
  const rose=surface('Old garden rose petals','#d8a591',{roughness:.78,side:T.DoubleSide});
  const goldCloth=canvasMap(256,256,(c,w,h)=>{
    c.fillStyle='#bb975e';c.fillRect(0,0,w,h);
    for(let row=-1;row<=5;row++)for(let column=-1;column<=5;column++){
      const x=column*52+row%2*26,y=row*54;c.save();c.translate(x,y);
      for(let n=0;n<4;n++){
        c.save();c.rotate(n*PI/2);c.strokeStyle='#9f7947';c.fillStyle='#ceab72';c.lineWidth=1;
        c.beginPath();c.moveTo(0,1);c.bezierCurveTo(-7,-7,-6,-11,0,-14);c.bezierCurveTo(6,-11,7,-7,0,1);c.fill();c.stroke();
        c.beginPath();c.moveTo(-.3,-2);c.quadraticCurveTo(4,-8,1,-11);c.stroke();c.restore();
      }
      c.fillStyle='#e0c48a';c.beginPath();c.arc(0,0,1.8,0,TAU);c.fill();c.restore();
    }
    c.fillStyle='rgba(248,233,193,.09)';for(let y=1;y<h;y+=2)c.fillRect(0,y,w,.58);
  });
  const upholstery={red:art.silkRed,blue:art.silkBlue,green:art.silkGreen,
    gold:surface('Four-petal gold damask','#fff3d9',{map:goldCloth,roughness:.76})};
  for(const tone of ['red','blue','green']) {
    const cloth=upholstery[tone].clone();
    cloth.name='Silk upholstery and curtains · '+tone;
    cloth.side=T.DoubleSide;upholstery[tone]=cloth;
  }
  upholstery.gold.side=T.DoubleSide;
  return {wood,veneer,blackwood,gold,bright,ivory,flame,glass,stemware,porcelain,cobalt,marble,iron,brick,log,ember,green,petal,rose,upholstery};
}

function latheLeg(f,m,x,z,height,radius) {
  f.add(taperLeg,m.wood,x,0,z,radius,height,radius);
  f.cyl(m.gold,x,height*.09,z,radius*.59,height*.055);
  f.cyl(m.gold,x,height*.75,z,radius*.86,height*.022);
}
function armChair(f,m,tone,arms=true) {
  const fabric=m.upholstery[tone];
  for(const x of [-.29,.29])for(const z of [-.265,.265])latheLeg(f,m,x,z,.425,.051);
  f.add(eased,m.wood,0,.405,0,.714,.108,.65);
  f.add(eased,m.bright,0,.439,0,.725,.017,.66);
  f.add(cushion,fabric,0,.49,.010,.715,.135,.64);
  for(const side of [-1,1]){
    f.beam(m.wood,[side*.27,.41,-.25],[side*.23,.94,-.322],.052,.064);
    if(arms){
      f.add(taperLeg,m.wood,side*.333,.46,.215,.032,.27,.034);
      f.add(stemHarp,m.veneer,side*.335,0,0);
      f.add(ball,m.gold,side*.333,.722,.226,.033,.026,.041);
    }
  }
  f.add(shield,m.wood,0,.55,-.355,.67,.53,.063);
  f.add(shield,m.veneer,0,.578,-.361,.600,.481,.013);
  f.add(shield,fabric,0,.598,-.369,.543,.439,.014);
  f.add(shield,m.gold,0,.573,-.293,.612,.487,.018);
  f.add(shield,fabric,0,.587,-.276,.557,.459,.035);
  f.add(ball,m.gold,0,1.104,-.294,.061,.029,.027);
}
function settee(f,m,tone) {
  const fabric=m.upholstery[tone];
  for(const x of [-1.05,0,1.05])for(const z of [-.305,.305])latheLeg(f,m,x,z,.34,.068);
  f.add(eased,m.wood,0,.35,0,2.38,.145,.80);
  f.add(eased,m.gold,0,.383,0,2.39,.019,.81);
  f.add(sofaBack,m.wood,0,.39,-.394,2.34,.87,.13);
  f.add(sofaBack,m.gold,0,.442,-.264,2.275,.788,.016);
  f.add(sofaBack,fabric,0,.462,-.250,2.23,.733,.08);
  for(const x of [-.76,0,.76]){
    f.add(cushion,fabric,x,.50,.047,.762,.189,.677);
    for(const off of [-.20,.20])f.add(ball,m.gold,x+off,.80,-.154,.019,.019,.012);
  }
  for(const side of [-1,1]){
    f.add(cushion,fabric,side*1.135,.663,.002,.235,.35,.76);
    f.add(ball,fabric,side*1.135,.815,.017,.135,.095,.40);
    f.add(ball,m.veneer,side*1.14,.723,.37,.113,.124,.034);
    f.add(ball,m.bright,side*1.14,.723,.401,.056,.059,.009);
    f.add(taperLeg,m.veneer,side*1.13,.366,.284,.054,.311,.054);
  }
}

function dinnerCandle(f,m,x,y,z,size=1) {
  const b=scaled(f.child(x,y,z),size);
  b.add(candleCup,m.gold,0,0,0,.095,.10,.095);
  b.cyl(m.ivory,0,.181,0,.026,.20);
  b.add(flameTip,m.flame,0,.282,0,.018,.061,.018);
}
const plateProfile=turn([[.48,.00],[.55,.04],[.65,.01],[.78,.10],[.97,.51],[1,.64],[.98,.77],[.91,.75],[.71,.38],[.61,.30],[.00,.30]],32);
const gobletProfile=turn([[.00,0],[.9,0],[1,.04],[.91,.078],[.25,.108],[.14,.18],[.13,.43],[.25,.49],[.54,.54],[.78,.65],[.88,.78],[.76,.96],[.73,.99],[.63,.99],[.66,.93],[.69,.80]],20);
function placeSetting(f,m) {
  f.add(plateProfile,m.porcelain,0,0,0,.143,.036,.143);
  f.add(rim,m.gold,0,.0226,0,.137,.052,.137);
  f.add(rim,m.cobalt,0,.0143,0,.111,.036,.111);
  f.add(gobletProfile,m.stemware,.162,.002,-.129,.046,.178,.046);
  f.add(rim,m.bright,.162,.174,-.129,.033,.023,.033);
  const fork=f.child(-.184,0,0);
  fork.add(eased,m.gold,0,.010,.046,.018,.014,.104);
  fork.box(m.bright,0,.012,-.021,.012,.01,.045);
  for(let i=0;i<3;i++)fork.box(m.bright,(i-1)*.008,.012,-.059,.004,.008,.046);
  f.add(eased,m.gold,.184,.010,.047,.018,.014,.111);
  f.add(eased,m.bright,.181,.011,-.045,.025,.011,.085);
  f.add(eased,m.ivory,-.006,.024,.20,.188,.035,.092);
  f.add(eased,m.gold,-.006,.031,.20,.031,.031,.096);
}

function tableModel(f,m,style) {
  if(style==='round') {
    f.add(roundFoot,m.wood,0,0,0,.20,.66,.20);
    f.cyl(m.gold,0,.107,0,.146,.015);
    for(let i=0;i<3;i++){
      const leg=f.child(0,0,0,i*TAU/3);
      leg.add(cached('Federal side table foot',()=>tube([[0,.25,.035],[0,.19,.12],[0,.105,.24],[0,.067,.36],[0,.024,.39]],.032,8)),m.wood);
      leg.add(ball,m.gold,0,.023,.392,.037,.019,.045);
    }
    f.cyl(m.wood,0,.72,0,.545,.095);
    f.cyl(m.gold,0,.756,0,.554,.014);
    f.cyl(m.veneer,0,.773,0,.558,.03);
    f.add(rim,m.bright,0,.789,0,.505,.053,.505);
    return;
  }
  const dining=style==='dining',w=dining?5.4:2.7,d=dining?1.8:.82,y=dining?.78:.84;
  const offsetX=dining?1.72:1.13;
  for(const x of [-offsetX,offsetX])for(const z of [-d*.35,d*.35])latheLeg(f,m,x,z,y-.053,dining?.093:.068);
  f.add(eased,m.wood,0,y-.115,0,w-.22,.173,d-.16);
  f.add(eased,m.gold,0,y-.054,0,w-.065,.019,d-.054);
  f.add(eased,m.veneer,0,y-.017,0,w,.067,d);
  for(const side of [-1,1]){
    f.box(m.bright,0,y+.0165,side*(d/2-.048),w-.13,.002,.010);
    f.box(m.bright,side*(w/2-.061),y+.0165,0,.010,.002,d-.10);
  }
  if(!dining){
    for(const x of [-.81,0,.81]){
      f.box(m.veneer,x,y-.12,d/2-.074,.758,.112,.024);
      f.add(ball,m.gold,x,y-.116,d/2-.052,.042,.031,.018);
      f.add(ball,m.bright,x,y-.13,d/2-.028,.028,.019,.021);
    }
    f.add(eased,m.wood,0,.185,0,w-.34,.063,d-.18);
    for(const x of [-.98,.98]){
      f.add(roundFoot,m.gold,x,y+.017,0,.074,.18,.074);
      dinnerCandle(f,m,x,y+.195,0,.67);
    }
    f.add(plateProfile,m.porcelain,0,y+.017,0,.22,.10,.139);
    f.add(rim,m.cobalt,0,y+.085,0,.211,.065,.134);
    return;
  }
  for(const side of [-1,1]){
    const yaw=side>0?PI:0;
    for(const x of [-1.55,0,1.55]){
      const chair=scaled(f.child(x,0,side*1.18,yaw),.88,1,.90);
      armChair(chair,m,'gold',false);
      placeSetting(f.child(x,y+.020,side*.57,side>0?0:PI),m);
    }
    const elbow=scaled(f.child(side*2.96,0,0,side>0?-PI/2:PI/2),.88,1,.90);
    armChair(elbow,m,'gold',false);
    placeSetting(f.child(side*2.31,y+.020,0,side>0?PI/2:-PI/2),m);
  }
  for(const x of [-.95,.95]){
    f.add(roundFoot,m.gold,x,y+.018,0,.088,.19,.088);
    dinnerCandle(f,m,x,y+.205,0,.85);
    for(const side of [-1,1]){
      const arm=f.child(x,y+.070,0,side*PI/2);
      arm.add(sconceArm,m.gold,0,.17,-.025,.65,.65,.65);
      dinnerCandle(arm,m,0,.145,.18,.66);
    }
  }
  f.add(smallVase,m.porcelain,0,y+.018,0,.152,.195,.152);
  f.add(ball,m.porcelain,0,y+.215,0,.121,.052,.121);
  f.add(ball,m.gold,0,y+.273,0,.027,.035,.027);
}

function clockDial() {
  const texture=canvasMap(256,256,(c,w,h)=>{
    c.translate(w/2,h/2);c.fillStyle='#eee0b9';c.fillRect(-w/2,-h/2,w,h);
    for(const r of [119,112,77]){
      c.beginPath();c.strokeStyle=r===77?'#b9a379':'#927445';c.lineWidth=r===77?1:2;c.arc(0,0,r,0,TAU);c.stroke();
    }
    const numerals=['XII','I','II','III','IV','V','VI','VII','VIII','IX','X','XI'];
    for(let i=0;i<60;i++){
      const a=i*TAU/60;c.save();c.rotate(a);c.strokeStyle='#493e31';c.lineWidth=i%5===0?2.5:1.35;
      c.beginPath();c.moveTo(0,-110);c.lineTo(0,i%5===0?-102:-106);c.stroke();c.restore();
    }
    c.fillStyle='#463d30';c.font='600 22px Georgia,serif';c.textAlign='center';c.textBaseline='middle';
    for(let i=0;i<12;i++){
      const a=TAU*i/12;c.fillText(numerals[i],Math.sin(a)*89,-Math.cos(a)*89+1);
    }
    for(const [angle,len,width] of [[-.97,61,8],[1.04,91,5]]){
      c.save();c.rotate(angle);c.fillStyle='#30352e';c.beginPath();c.moveTo(0,-len);
      c.lineTo(width,-len*.57);c.lineTo(width*.48,-len*.35);c.lineTo(width*.49,17);
      c.lineTo(-width*.49,17);c.lineTo(-width*.48,-len*.35);c.lineTo(-width,-len*.57);c.closePath();c.fill();c.restore();
    }
    c.fillStyle='#b08d4e';c.beginPath();c.arc(0,0,6,0,TAU);c.fill();
  });
  return surface('Enamel clock dial with Roman numerals','#ffffff',{map:texture,roughness:.42});
}

function mantelpiece(f,m,dial) {
  // The back of the grate and its brick slips are set behind the returns of the surround.
  f.add(eased,m.blackwood,0,.059,.37,2.99,.118,.77);
  f.add(eased,m.marble,0,.124,.37,3.06,.058,.79);
  f.box(m.iron,0,.783,.085,2.65,1.28,.13);
  f.box(m.iron,0,.78,.19,1.78,1.17,.19);
  for(let row=0;row<7;row++){
    const offset=row%2?.145:0;
    for(let i=-3;i<=3;i++){
      const low=Math.max(-.84,i*.282-.141+offset),high=Math.min(.84,i*.282+.141+offset);
      if(high-low>.035)f.box(m.brick,(low+high)/2,.25+row*.133,.291,high-low-.009,.12,.022);
    }
  }
  for(const side of [-1,1]){
    f.box(m.marble,side*1.14,.805,.34,.42,1.31,.38);
    f.box(m.veneer,side*.881,.739,.406,.053,1.18,.095);
    f.add(eased,m.marble,side*1.13,.265,.387,.57,.209,.51);
    f.add(eased,m.marble,side*1.13,1.364,.389,.55,.14,.50);
    f.box(m.marble,side*1.13,.83,.477,.30,.98,.18);
    for(let j=-1;j<=1;j++)f.box(m.bright,side*1.13+j*.079,.833,.573,.014,.87,.011);
    f.add(ball,m.bright,side*1.13,1.37,.63,.061,.061,.021);
    for(let i=0;i<6;i++){
      const a=TAU*i/6;
      f.add(ball,m.gold,side*1.13+Math.cos(a)*.066,1.37+Math.sin(a)*.066,.631,.031,.026,.012,0,0,a);
    }
  }
  f.box(m.blackwood,0,1.36,.32,1.82,.16,.26);
  f.box(m.marble,0,1.489,.35,2.90,.208,.47);
  f.add(eased,m.bright,0,1.583,.37,2.95,.025,.55);
  f.add(eased,m.marble,0,1.634,.38,3.04,.086,.68);
  f.add(eased,m.marble,0,1.702,.394,3.10,.067,.72);
  for(let i=-6;i<=6;i++){
    const a=(i+6)/12*TAU;
    f.add(ball,m.gold,i*.125,1.495+.022*Math.cos(a*2),.596,.046,.028,.015,0,0,.39*Math.sin(a));
  }
  for(const side of [-1,1]){
    f.add(roundFoot,m.gold,side*.54,.16,.61,.057,.27,.057);
    f.add(ball,m.gold,side*.54,.445,.61,.055,.071,.055);
    f.rod(m.iron,[side*.54,.190,.56],[side*.54,.19,.32],.022,stem);
  }
  f.rod(m.iron,[-.56,.25,.61],[.56,.25,.61],.023,stem);
  for(let i=-3;i<=3;i++)f.rod(m.iron,[i*.13,.24,.61],[i*.13,.20,.39],.017,stem);
  f.rod(m.log,[-.55,.265,.41],[.49,.32,.52],.072,stem);
  f.rod(m.log,[-.43,.30,.55],[.56,.314,.39],.054,stem);
  for(let i=-2;i<=2;i++)f.add(ball,m.ember,i*.16,.224,.56,.047,.022,.035);
  const top=1.735;
  f.add(eased,m.blackwood,0,top+.040,.35,.66,.08,.29);
  f.add(eased,m.gold,0,top+.091,.35,.605,.039,.265);
  f.add(ball,m.veneer,0,top+.272,.345,.242,.227,.132);
  f.add(ball,m.gold,0,top+.284,.407,.192,.190,.083);
  f.add(coin,dial,0,top+.285,.492,.153,.153,1);
  for(const side of [-1,1]){
    f.add(taperLeg,m.gold,side*.228,top+.12,.388,.032,.216,.032);
    f.add(ball,m.bright,side*.23,top+.35,.39,.028,.043,.028);
    f.add(smallVase,m.cobalt,side*1.03,top,.38,.099,.32,.099);
    f.cyl(m.gold,side*1.03,top+.022,.38,.071,.015);
    f.cyl(m.gold,side*1.03,top+.31,.38,.073,.018);
  }
  f.add(ball,m.bright,0,top+.512,.344,.033,.047,.030);
}

const bookCount=9;
function bindingAtlas() {
  const cellW=96, cellH=192;
  const colors=['#663a32','#405447','#3b505b','#77513a','#493f4c','#4e654d','#635642','#6f3438','#324851'];
  const titles=[['LETTERS','I'],['BOTANICA','IV'],['POEMS','II'],['ATLAS','V'],['HISTORY','III'],['ESSAYS','I'],['SONNETS','VI'],['ARTS','II'],['TRAVELS','IX']];
  const map=canvasMap(cellW*bookCount,cellH*3,(c,w,h)=>{
    const random=rng(145);c.fillStyle='#beae90';c.fillRect(0,0,w,h);
    colors.forEach((color,i)=>{
      const x=i*cellW;c.save();c.translate(x,0);
      c.fillStyle=color;c.fillRect(0,0,cellW,cellH*2);
      for(let n=0;n<1200;n++) {
        c.fillStyle=n%2?'rgba(254,227,177,.055)':'rgba(19,16,14,.065)';
        c.fillRect(random()*cellW,random()*cellH*2,.55+random()*3,.7+random()*1.6);
      }
      const shade=c.createLinearGradient(0,0,cellW,0);shade.addColorStop(0,'#150d1255');shade.addColorStop(.23,'#ebc7a11c');shade.addColorStop(.85,'#08070a18');shade.addColorStop(1,'#09070855');
      c.fillStyle=shade;c.fillRect(0,0,cellW,cellH);
      c.fillStyle='#24191955';c.fillRect(10,52,76,44);c.strokeStyle='#d4b578';c.lineWidth=1.1;c.strokeRect(14,55,68,38);
      for(const y of [11,17,39,47,100,107,145,153,177,183]){
        c.fillStyle=(y%2?'#d2b680':'#ac8d62');c.fillRect(4,y,cellW-8,y===17||y===145?2.5:1.35);
      }
      c.fillStyle='#edd397';c.textAlign='center';c.textBaseline='middle';c.font='bold 11px Georgia,serif';
      c.fillText(titles[i][0],cellW/2,68,57);c.font='10px Georgia,serif';c.fillText(titles[i][1],cellW/2,82);
      for(const y of [28,126,165]){
        c.beginPath();c.moveTo(48,y-5);c.lineTo(57,y);c.lineTo(48,y+5);c.lineTo(39,y);c.closePath();c.stroke();
        c.fillRect(27,y,7,1);c.fillRect(62,y,7,1);
      }
      c.strokeRect(7,cellH+8,cellW-14,cellH-16);
      c.fillStyle='#cfbd93';c.fillRect(0,2*cellH,cellW,cellH);
      for(let n=0;n<75;n++){
        c.fillStyle=n%3?'rgba(92,79,51,.25)':'rgba(246,229,186,.44)';
        c.fillRect(random()*cellW,2*cellH+2,.4+random(),cellH-4);
      }
      c.restore();
    });
  });
  return surface('Tooled leather, gilt titles and cut edges','#fff8e8',{map,roughness:.59});
}
const books = Array.from({length:bookCount},(_,i)=>{
  const g=cube.clone(),uv=g.attributes.uv;
  for(let j=0;j<uv.count;j++){
    const face=Math.floor(j/4),row=face===4?0:(face===2||face===3?2:1);
    uv.setXY(j,(i+.015+uv.getX(j)*.970)/bookCount,1-(row+.992-.984*uv.getY(j))/3);
  }
  return g;
});
function library(f,m,bindings) {
  const b=2.80,h=3.0,d=.62;
  f.add(eased,m.blackwood,0,.075,d*.50,b+.035,.150,d);
  f.add(eased,m.veneer,0,.167,d*.50,b,.060,d-.01);
  f.box(m.blackwood,0,1.55,.045,b-.09,h-.23,.078);
  f.add(eased,m.wood,0,.43,.30,b-.067,.54,.51);
  for(const x of [-.86,0,.86]){
    f.add(eased,m.veneer,x,.424,.564,.782,.403,.032);
    f.add(eased,m.gold,x,.424,.583,.658,.284,.012);
    f.add(eased,m.wood,x,.424,.592,.638,.265,.011);
    f.add(ball,m.gold,x+.255,.43,.609,.028,.026,.022);
  }
  const dividers=[-1.33,-.444,.444,1.33];
  for(const x of dividers){
    f.box(m.wood,x,1.72,.272,.076,2.23,.47);
    f.box(m.veneer,x,1.73,.518,.101,2.27,.05);
    f.box(m.gold,x,1.71,.547,.012,2.11,.012);
  }
  const position=f.matrix.elements;
  const random=rng(553+Math.round(81*position[12]+131*position[14]));
  for(let row=0;row<5;row++){
    const bottom=.705+.416*row;
    f.box(m.wood,0,bottom,.285,b-.14,.059,.495);
    f.box(m.veneer,0,bottom+.008,.54,b-.095,.042,.040);
    for(let bay=0;bay<3;bay++){
      const center=(dividers[bay]+dividers[bay+1])/2;
      let x=center-.363;
      if(row===2 && bay===2){
        for(let j=0;j<3;j++){
          const width=.46+random()*.13;
          f.add(books[(row+bay+j)%bookCount],bindings,center-.035+j*.011,bottom+.072+j*.082,.306,width,.076,.30,0,j*.025,0);
        }
        continue;
      }
      while(x<center+.27){
        const width=.057+random()*.066,height=.225+random()*.141,depth=.20+random()*.12;
        const index=Math.floor(random()*bookCount);f.add(books[index],bindings,x+width/2,bottom+.034+height/2,.46-depth/2,width,height,depth);
        x+=width+.007+random()*.008;
      }
    }
  }
  f.box(m.wood,0,2.786,.287,b-.034,.146,.55);
  f.add(eased,m.gold,0,2.858,.304,b+.033,.027,.59);
  f.add(eased,m.veneer,0,2.907,.304,b+.10,.077,.643);
  f.add(eased,m.wood,0,2.969,.305,b+.146,.061,.67);
  for(let j=-11;j<=11;j++)f.box(m.veneer,j*.111,2.799,.574,.054,.065,.042);
}

function hangingLight(f,m,size) {
  const b=scaled(f,size),link=cached('Oval chandelier chain link',()=>new T.TorusGeometry(1,.20,6,16));
  b.add(candleCup,m.gold,0,-.079,0,.154,.082,.154);
  for(let i=0;i<5;i++)b.add(link,m.gold,0,-.111-i*.070,0,.035,.056,.033,0,i%2*PI/2);
  b.add(crystal,m.glass,0,-.66,0,.093,.226,.093);
  b.add(candleCup,m.gold,0,-.726,0,.247,.089,.247);
  b.cyl(m.bright,0,-.880,0,.027,.31);
  b.add(smallVase,m.glass,0,-1.12,0,.13,.39,.13);
  b.add(candleCup,m.gold,0,-1.27,0,.205,.135,.205);
  b.add(ball,m.gold,0,-1.28,0,.137,.076,.137);
  b.add(crystal,m.glass,0,-1.80,0,.094,.32,.094);
  b.rod(m.bright,[0,-1.5,0],[0,-1.29,0],.010,stem);
  for(let i=0;i<8;i++){
    const arm=b.child(0,0,0,i*TAU/8);
    arm.add(chandelierArm,m.gold);
    arm.add(chandelierScroll,m.bright);
    arm.add(chandelierSwag,m.bright);
    dinnerCandle(arm,m,0,-1.24,.75);
    for(let j=0;j<6;j++){
      const t=(j+.5)/6;
      arm.add(ball,m.glass,0,-.69-.61*t-.066*Math.sin(PI*t),.24+.51*t,.025,.035,.025);
    }
    for(const [z,y,len] of [[.42,-1.15,.14],[.64,-1.46,.205],[.75,-1.21,.11]]){
      arm.add(ball,m.bright,0,y-.026,z,.018,.026,.018);
      arm.add(crystal,m.glass,0,y-len-.037,z,.038,len,.038);
    }
  }
}
function wallLight(f,m) {
  f.add(ball,m.wood,0,0,.023,.115,.215,.033);
  f.add(ball,m.gold,0,0,.054,.101,.199,.032);
  f.add(ball,m.bright,0,0,.083,.078,.155,.024);
  f.add(ball,m.gold,0,-.224,.056,.037,.062,.024);
  for(const s of [-1,1]){
    const arm=f.child(0,0,0,s*.52);
    arm.add(sconceArm,m.gold);arm.add(sconceTip,m.bright);
    dinnerCandle(arm,m,0,-.035,.315,.80);
    arm.add(crystal,m.glass,0,-.31,.205,.029,.112,.029);
  }
}

function flowerUrn(f,m) {
  f.add(eased,m.wood,0,.035,0,.38,.070,.38);
  f.add(eased,m.gold,0,.080,0,.364,.025,.364);
  const pot=f.child(0,.091,0);
  pot.add(smallVase,m.porcelain,0,0,0,.209,.50,.209);
  for(const [y,r] of [[.024,.145],[.193,.170],[.312,.199],[.463,.122],[.487,.143]]){
    pot.cyl(m.cobalt,0,y,0,r,.013);
    pot.cyl(m.bright,0,y+.009,0,r+.001,.006);
  }
  for(let i=0;i<14;i++){
    const b=pot.child(0,0,0,i*TAU/14);
    b.add(branchLeaf,m.cobalt,0,.219,.188,.032,.063,.041,.20,0,-.29);
    b.add(ball,m.cobalt,0,.283,.195,.017,.011,.010);
  }
  for(const side of [-1,1]){
    const ear=pot.child(0,0,0,side*PI/2);ear.add(vaseEar,m.gold,0,0,0,.209,.50,.209);
  }
  const position=f.matrix.elements;
  const random=rng(576+Math.round(position[12]*69+position[14]*141));
  for(let i=0;i<11;i++){
    const a=i*2.39996+.2,b=f.child(0,0,0,a);
    const radius=i===0?.025:.14+.235*random(),height=1.315-radius*.90+random()*.09;
    const foot=[0,.54,.015], joint=[-.018,.76,radius*.46], tip=[.015,height,radius];
    b.rod(m.green,foot,joint,.008,stem);b.rod(m.green,joint,tip,.006,stem);
    for(let j=0;j<3;j++){
      const t=.17+j*.23,q=1-t,sign=j%2?1:-1;
      b.add(branchLeaf,m.green,tip[0]*t+joint[0]*q,height*t+joint[1]*q,radius*t+joint[2]*q,
        .069+j*.010,.136,.065,sign*.52,sign*.2,sign*.79);
    }
    const blossom=b.child(tip[0],height,tip[2]);
    for(let j=0;j<6;j++){
      const petal=blossom.child(0,0,0,j*TAU/6);
      petal.add(ball,i%3===0?m.rose:m.petal,0,0,.037,.033,.017,.048,-.48);
    }
    blossom.add(ball,m.bright,0,.014,0,.024,.021,.024);
  }
}

function textileGrid(key,cols,rows,point,reverse=false) {
  return cached(key,()=>{
    const positions=[],uvs=[],indices=[];
    for(let j=0;j<=rows;j++)for(let i=0;i<=cols;i++){
      const u=i/cols,v=j/rows;positions.push(...point(u,v));uvs.push(u,v);
      if(i<cols&&j<rows){
        const a=j*(cols+1)+i,b=a+1,c=a+cols+1,d=c+1;
        if(reverse)indices.push(a,c,b,b,c,d);else indices.push(a,b,c,b,d,c);
      }
    }
    const g=new T.BufferGeometry();
    g.setAttribute('position',new T.Float32BufferAttribute(positions,3));
    g.setAttribute('uv',new T.Float32BufferAttribute(uvs,2));g.setIndex(indices);g.computeVertexNormals();
    return g;
  });
}
function edgeCurve(key,point,radius,n=20) {
  return cached(key,()=>tube(Array.from({length:n+1},(_,i)=>point(i/n)),radius,6));
}
function windowHangings(f,m,w,h,tone) {
  const fabric=m.upholstery[tone],prefix='Federal curtains / '+w.toFixed(5)+' / '+h.toFixed(5);
  const rodY=h+.095;
  f.rod(m.gold,[-w*.68,rodY,.087],[w*.68,rodY,.087],.032);
  for(const side of [-1,1]){
    f.add(ball,m.bright,side*w*.705,rodY,.087,.076,.056,.056);
    const point=(u,v)=>{
      const upper=v>.38,t=upper?(v-.38)/.62:(.38-v)/.38;
      const spread=t*t*(3-2*t);
      const center=.513-(upper?.144:.037)*spread,half=.045+(upper?.155:.110)*spread;
      const x=side*w*(center+half*(1-2*u));
      const fold=TAU*(u*5.2+.19*v+.08*Math.sin(v*6+u*3));
      const z=.119+(.010+.045*spread)*Math.cos(fold)+.023*Math.sin(PI*v);
      const hem=(1-v)**9*(.016*Math.cos(fold)-.014);
      return [x,v*h+hem,z];
    };
    const sideKey=prefix+'/'+side;
    f.add(textileGrid(sideKey,40,24,point,side>0),fabric);
    f.add(edgeCurve(sideKey+'/inside',t=>point(1,t),.009),m.gold);
    f.add(edgeCurve(sideKey+'/hem',t=>point(t,0),.009,28),m.bright);
    const tx=side*w*.514,ty=h*.38;
    f.add(edgeCurve(sideKey+'/braid',t=>[tx+w*.049*Math.cos(TAU*t),ty+.018*Math.sin(TAU*t),.133+.034*Math.sin(TAU*t)],.013,16),m.gold);
    const tip=[tx+side*.073,ty-.218,.201];
    f.add(cached(sideKey+'/cord',()=>tube([[tx,ty,.171],[tx+side*.11,ty-.06,.204],tip],.011,6)),m.bright);
    f.add(ball,m.gold,tip[0],tip[1]-.015,tip[2],.026,.029,.023);
    f.add(smallVase,m.gold,tip[0],tip[1]-.14,tip[2],.04,.11,.039);
  }
  const swag=(u,v)=>{
    const arch=Math.abs(Math.sin(u*TAU))**.88;
    const high=h+.064-.027*h*arch,low=h*(.965-.140*arch);
    const y=low+(high-low)*v;
    return [(u-.5)*w*1.26,y,.235+.053*Math.sin(v*PI*5+arch*1.9)+.025*arch];
  };
  f.add(textileGrid(prefix+'/swag',52,13,swag),fabric);
  f.add(edgeCurve(prefix+'/fringe',t=>swag(t,0),.016,48),m.bright);
  for(let i=0;i<=28;i++){
    const [x,y,z]=swag(i/28,0);
    f.add(ball,m.gold,x,y-.018,z,.008,.026,.009);
  }
  for(const u of [0,.5,1]){
    const [x,y]=swag(u,1);f.add(ball,m.bright,x,y-.010,.249,.040,.039,.022);
  }
}

export function furnishings(art) {
  const m=furnitureFinishes(art),dial=clockDial(),bindings=bindingAtlas();
  return {
    chair:(f,tone='red')=>armChair(f,m,tone),
    sofa:(f,tone='blue')=>settee(f,m,tone),
    table:(f,style='console')=>tableModel(f,m,style),
    fireplace:f=>mantelpiece(f,m,dial),
    bookcase:f=>library(f,m,bindings),
    chandelier:(f,size=1)=>hangingLight(f,m,size),
    sconce:f=>wallLight(f,m),
    urn:f=>flowerUrn(f,m),
    drapes:(f,width,height,tone='blue')=>windowHangings(f,m,width,height,tone)
  };
}
